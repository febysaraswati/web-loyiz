const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const redis = require('../config/redis');
const {
  getSnapClient,
  isProductionMode,
  isMidtransConfigured,
  getSnapScriptUrl,
  verifyMidtransSignature,
} = require('../config/midtrans');
const { verifyToken } = require('../middlewares/auth');

const router = express.Router();

function mapMidtransStatus(transactionStatus, fraudStatus) {
  const tx = String(transactionStatus || '').toLowerCase();
  const fraud = String(fraudStatus || '').toLowerCase();

  if (tx === 'capture') {
    return fraud === 'challenge' ? 'PENDING' : 'PAID';
  }
  if (tx === 'settlement') {
    return 'PAID';
  }
  if (tx === 'pending') {
    return 'PENDING';
  }
  if (tx === 'expire') {
    return 'EXPIRED';
  }
  if (tx === 'cancel' || tx === 'deny' || tx === 'failure') {
    return 'FAILED';
  }
  return 'PENDING';
}

async function applyOrderPaymentUpdate({
  orderCode,
  transaction_status,
  fraud_status,
  payment_type,
  transaction_id,
  status_code,
}) {
  const session = await mongoose.startSession();
  let updatedOrder = null;
  let restocked = false;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({ orderCode }).session(session);
      if (!order) {
        return;
      }

      const nextStatus = mapMidtransStatus(transaction_status, fraud_status);
      const prevStatus = order.paymentStatus;

      // Jangan kembalikan order yang sudah PAID ke PENDING bila ada notifikasi telat
      if (prevStatus === 'PAID' && nextStatus === 'PENDING') {
        updatedOrder = order;
        return;
      }

      // Kembalikan stok secara atomik jika order gagal / kedaluwarsa dari status PENDING
      if (prevStatus === 'PENDING' && (nextStatus === 'EXPIRED' || nextStatus === 'FAILED')) {
        for (const item of order.items || []) {
          const prod = await Product.findById(item.productId).session(session);
          if (prod) {
            prod.stok += Number(item.qty) || 0;
            await prod.save({ session });
            restocked = true;
          }
        }
      }

      order.paymentStatus = nextStatus;
      if (payment_type) order.paymentMethod = String(payment_type).toUpperCase();
      if (transaction_id) order.midtransTransactionId = String(transaction_id);
      if (status_code) order.midtransStatusCode = String(status_code);
      if (nextStatus === 'PAID' && !order.paidAt) {
        order.paidAt = new Date();
      }
      order.lastWebhookAt = new Date();

      await order.save({ session });
      updatedOrder = order;
    });

    if (restocked) {
      const keys = await redis.keys('products:*');
      if (keys.length > 0) await redis.del(keys);
    }

    return updatedOrder;
  } finally {
    await session.endSession();
  }
}

// Konfigurasi publik Midtrans untuk frontend (hanya clientKey, tidak pernah membocorkan serverKey)
router.get('/config', (_req, res) => {
  const configured = isMidtransConfigured();
  return res.json({
    isConfigured: configured,
    isProduction: isProductionMode(),
    clientKey: configured ? process.env.MIDTRANS_CLIENT_KEY : '',
    snapScriptUrl: getSnapScriptUrl(),
    webhookEndpoint: '/api/payment/webhook',
  });
});

// Midtrans HTTP Notification Webhook
router.post('/webhook', async (req, res) => {
  try {
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
      payment_type,
      transaction_id,
    } = req.body || {};

    if (!order_id) {
      return res.status(400).json({ message: 'order_id wajib ada.' });
    }

    // Verifikasi SHA-512 signature key jika Midtrans sudah dikonfigurasi
    if (isMidtransConfigured()) {
      const validSig = verifyMidtransSignature({
        order_id,
        status_code,
        gross_amount,
        signature_key,
      });
      if (!validSig) {
        return res.status(403).json({ message: 'Signature webhook Midtrans tidak valid.' });
      }
    }

    // Midtrans Dashboard "Test Notification" mengirim order_id dummy berawalan payment_notif_test
    if (String(order_id).startsWith('payment_notif_test')) {
      return res.json({
        message: 'Test notification Midtrans diterima dengan sukses.',
        orderCode: order_id,
      });
    }

    const updated = await applyOrderPaymentUpdate({
      orderCode: order_id,
      transaction_status,
      fraud_status,
      payment_type,
      transaction_id,
      status_code,
    });

    if (!updated) {
      return res.status(404).json({ message: 'Order tidak ditemukan.' });
    }

    return res.json({
      message: 'Webhook diproses',
      orderCode: order_id,
      paymentStatus: updated.paymentStatus,
      order: updated,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// Cek status transaksi langsung ke Midtrans Sandbox API (berguna saat testing di localhost tanpa ngrok)
router.post('/check-status/:orderCode', verifyToken, async (req, res) => {
  try {
    const order = await Order.findOne({ orderCode: req.params.orderCode });
    if (!order) {
      return res.status(404).json({ message: 'Order tidak ditemukan.' });
    }
    if (order.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    if (!isMidtransConfigured()) {
      return res.json({
        mode: 'simulation',
        message: 'Midtrans Sandbox key belum diatur di backend/.env.',
        order,
      });
    }

    const midtransRes = await getSnapClient().transaction.status(order.orderCode);
    const updated = await applyOrderPaymentUpdate({
      orderCode: order.orderCode,
      transaction_status: midtransRes.transaction_status,
      fraud_status: midtransRes.fraud_status,
      payment_type: midtransRes.payment_type,
      transaction_id: midtransRes.transaction_id,
      status_code: midtransRes.status_code,
    });

    return res.json({
      mode: 'midtrans',
      midtransStatus: midtransRes.transaction_status,
      order: updated || order,
    });
  } catch (err) {
    // Jika transaksi baru dibuat dan belum ada method yang dipilih di Snap, Midtrans mengembalikan 404
    const statusCode = err?.httpStatusCode;
    if (statusCode === '404' || statusCode === 404) {
      return res.status(400).json({
        message: 'Customer belum memilih metode pembayaran di popup Midtrans Snap.',
      });
    }
    return res.status(500).json({ message: err.message });
  }
});

// Simulasi webhook untuk pengujian lokal / sandbox (otomatis nonaktif di production)
router.post('/simulate-webhook', verifyToken, async (req, res) => {
  try {
    if (isProductionMode()) {
      return res.status(403).json({ message: 'Simulasi webhook dinonaktifkan di mode produksi.' });
    }

    const { orderCode, transaction_status = 'settlement', payment_type } = req.body || {};
    if (!orderCode) {
      return res.status(400).json({ message: 'orderCode wajib diisi.' });
    }

    const existing = await Order.findOne({ orderCode });
    if (!existing) {
      return res.status(404).json({ message: 'Order tidak ditemukan.' });
    }
    if (existing.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    const updated = await applyOrderPaymentUpdate({
      orderCode,
      transaction_status,
      fraud_status: 'accept',
      payment_type: payment_type || existing.paymentMethod || 'QRIS',
      transaction_id: existing.midtransTransactionId || `SIM-${Date.now()}`,
      status_code: transaction_status === 'settlement' ? '200' : '202',
    });

    return res.json({
      message: `Simulasi webhook (${transaction_status}) berhasil diproses.`,
      order: updated,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// Membuat Snap Token untuk pesanan PENDING yang belum punya snapToken
router.post('/snap-token/:orderCode', verifyToken, async (req, res) => {
  try {
    if (!isMidtransConfigured()) {
      return res.status(400).json({
        message: 'Midtrans Sandbox key belum diatur di backend/.env.',
      });
    }

    const order = await Order.findOne({ orderCode: req.params.orderCode });
    if (!order) {
      return res.status(404).json({ message: 'Order tidak ditemukan.' });
    }
    if (order.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }
    if (order.paymentStatus !== 'PENDING') {
      return res.status(400).json({
        message: `Pesanan berstatus ${order.paymentStatus}, tidak dapat membuat token baru.`,
      });
    }

    if (order.snapToken) {
      return res.json({ order });
    }

    const itemDetails = (order.items || []).map((it) => ({
      id: String(it.kode_produk || it.productId).slice(0, 50),
      price: Number(it.harga),
      quantity: Number(it.qty),
      name: String(`${it.nama_produk}${it.ukuran ? ` (${it.ukuran})` : ''}`).slice(0, 50),
    }));

    const tx = await getSnapClient().createTransaction({
      transaction_details: {
        order_id: order.orderCode,
        gross_amount: Number(order.totalAmount),
      },
      item_details: itemDetails,
      customer_details: {
        first_name: req.user.nama || 'Customer',
        email: req.user.email,
      },
      credit_card: {
        secure: true,
      },
    });

    order.snapToken = tx.token || '';
    order.redirectUrl = tx.redirect_url || '';
    await order.save();

    return res.json({ order });
  } catch (err) {
    const detail = err?.ApiResponse?.error_messages?.[0] || err.message;
    return res.status(400).json({ message: `Gagal membuat Snap Token Midtrans: ${detail}` });
  }
});

module.exports = router;
module.exports.mapMidtransStatus = mapMidtransStatus;
module.exports.applyOrderPaymentUpdate = applyOrderPaymentUpdate;
