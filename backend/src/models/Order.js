const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    kode_produk: String,
    nama_produk: String,
    ukuran: String,
    harga: Number,
    qty: { type: Number, required: true, min: 1 },
    subtotal: Number,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderCode: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [orderItemSchema],
    totalAmount: { type: Number, required: true },
    paymentMethod: { type: String, default: '' },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID', 'EXPIRED', 'FAILED'],
      default: 'PENDING',
    },
    midtransTransactionId: { type: String, default: '' },
    midtransStatusCode: { type: String, default: '' },
    paidAt: { type: Date },
    lastWebhookAt: { type: Date },
    snapToken: { type: String, default: '' },
    redirectUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
