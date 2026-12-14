const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    kode_produk: { type: String, required: true, unique: true, index: true },
    id_produk: { type: Number, required: true, index: true },
    nama_produk: { type: String, required: true, index: true },
    kategori: { type: String, required: true, index: true },
    harga: { type: Number, required: true, min: 0 },
    stok: { type: Number, required: true, min: 0 },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    spesifikasi: {
      bahan: { type: String, default: '-' },
      fit: { type: String, default: '-' },
      warna: { type: String, default: '-' },
      ukuran: { type: String, default: '-' },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
