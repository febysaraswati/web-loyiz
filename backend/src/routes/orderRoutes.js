const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { getSnapClient, isMidtransConfigured } = require('../config/midtrans');
const redis = require('../config/redis');
const { verifyToken, requireRole } = require('../middlewares/auth');

const router = express.Router();

router.post('/checkout', verifyToken, requireRole('customer', 'member'), async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const { items, paymentMethod = '' } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Keranjang kosong.' });
    }

    let createdOrder = null;

    await session.withTransaction(async () => {
      const orderItems = [];
      let totalAmount = 0;

      for (const reqItem of items) {
        const qty = Number(reqItem.qty || 0);
        if (qty <= 0) throw new Error('Jumlah item tidak valid.');

        const prod = await Product.findById(reqItem.productId).session(session);
        if (!prod) throw new Error('Produk tidak ditemukan.');
        if (prod.stok < qty) {
          throw new Error(`Stok ${prod.nama_produk} tidak cukup (sisa ${prod.stok}).`);
        }

        prod.stok -= qty;
        await prod.save({ session });

        const subtotal = Number(prod.harga) * qty;
        totalAmount += subtotal;
        orderItems.push({
          productId: prod._id,
          kode_produk: prod.kode_produk,
          nama_produk: prod.nama_produk,
          ukuran: String(reqItem.ukuran || prod.spesifikasi?.ukuran || '-').trim(),
          harga: Number(prod.harga),
          qty,
          subtotal,
        });
      }

      const orderCode = `ORD-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

      let snapToken = '';
      let redirectUrl = '';

      if (isMidtransConfigured()) {
        try {
          const itemDetails = orderItems.map((it) => ({
            id: String(it.kode_produk || it.productId).slice(0, 50),
            price: Number(it.harga),
            quantity: Number(it.qty),
            name: String(`${it.nama_produk} (${it.ukuran})`).slice(0, 50),
          }));

          const tx = await getSnapClient().createTransaction({
            transaction_details: {
              order_id: orderCode,
              gross_amount: totalAmount,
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
          snapToken = tx.token || '';
          redirectUrl = tx.redirect_url || '';
        } catch (midtransErr) {
          const detail =
            midtransErr?.ApiResponse?.error_messages?.[0] || midtransErr.message;
          throw new Error(`Gagal membuat transaksi Midtrans Sandbox: ${detail}`);
        }
      }

      const [orderDoc] = await Order.create(
        [
          {
            orderCode,
            userId: req.user.id,
            items: orderItems,
            totalAmount,
            paymentMethod: String(paymentMethod || '').trim(),
            paymentStatus: 'PENDING',
            snapToken,
            redirectUrl,
          },
        ],
        { session }
      );

      createdOrder = orderDoc;
    });

    const keys = await redis.keys('products:*');
    if (keys.length > 0) await redis.del(keys);

    return res.status(201).json({
      message: isMidtransConfigured()
        ? 'Pesanan & Snap Token Midtrans Sandbox dibuat via MongoDB Transaction.'
        : 'Pesanan dibuat via MongoDB Transaction (Mode Simulasi Lokal).',
      midtransEnabled: isMidtransConfigured(),
      order: createdOrder,
    });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  } finally {
    await session.endSession();
  }
});

router.get('/my', verifyToken, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/report', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const orders = await Order.find().populate('userId', 'nama email').sort({ createdAt: -1 }).lean();
    const totalRevenue = orders
      .filter((o) => o.paymentStatus === 'PAID')
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    return res.json({
      totalOrders: orders.length,
      totalRevenue,
      orders,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

module.exports = router;
