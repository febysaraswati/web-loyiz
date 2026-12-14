const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Review = require('../models/Review');
const redis = require('../config/redis');
const { verifyToken, requireRole } = require('../middlewares/auth');

const router = express.Router();

async function clearProductCache() {
  const keys = await redis.keys('products:*');
  if (keys.length > 0) await redis.del(keys);
}

async function computeStoreRating() {
  const [summary, breakdown] = await Promise.all([
    Review.aggregate([
      {
        $group: {
          _id: null,
          average: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
    Review.aggregate([
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const row of breakdown) {
    const star = Number(row._id);
    if (star >= 1 && star <= 5) {
      distribution[star] = row.count;
    }
  }

  const totalReviews = summary[0]?.totalReviews || 0;
  const average = totalReviews > 0 ? Number(Number(summary[0].average).toFixed(1)) : 0;

  return {
    average,
    totalReviews,
    distribution,
  };
}

async function syncProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { productId: new mongoose.Types.ObjectId(productId) } },
    {
      $group: {
        _id: '$productId',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const ratingAvg = stats[0] ? Number(Number(stats[0].avg).toFixed(1)) : 0;
  const ratingCount = stats[0]?.count || 0;

  return Product.findByIdAndUpdate(
    productId,
    { ratingAvg, ratingCount },
    { new: true }
  ).lean();
}

router.get('/store-rating', async (_req, res) => {
  try {
    const cacheKey = 'products:store-rating';
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json({ source: 'redis', ...JSON.parse(cached) });
    }

    const storeRating = await computeStoreRating();
    await redis.set(cacheKey, JSON.stringify(storeRating), 'EX', 60);
    return res.json({ source: 'mongodb', ...storeRating });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/reviews/all', verifyToken, requireRole('admin'), async (_req, res) => {
  try {
    const [storeRating, reviews] = await Promise.all([
      computeStoreRating(),
      Review.find()
        .populate('productId', 'kode_produk nama_produk kategori harga')
        .sort({ createdAt: -1 })
        .limit(200)
        .lean(),
    ]);

    return res.json({ storeRating, reviews });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.delete('/reviews/:reviewId', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const deleted = await Review.findByIdAndDelete(req.params.reviewId);
    if (!deleted) {
      return res.status(404).json({ message: 'Ulasan tidak ditemukan.' });
    }

    await syncProductRating(deleted.productId);
    await clearProductCache();
    const storeRating = await computeStoreRating();

    return res.json({ message: 'Ulasan berhasil dihapus.', storeRating });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const cacheKey = `products:${JSON.stringify(req.query)}`;
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json({ source: 'redis', ...JSON.parse(cached) });
    }

    const { search = '', category = 'Semua', sortBy = 'id_asc', page = 1, limit = 12 } = req.query;
    const filter = {};

    if (category && category !== 'Semua') {
      filter.kategori = category;
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { nama_produk: regex },
        { 'spesifikasi.bahan': regex },
        { 'spesifikasi.fit': regex },
        { 'spesifikasi.warna': regex },
        { 'spesifikasi.ukuran': regex },
      ];
    }

    const sortMap = {
      id_asc: { id_produk: 1 },
      harga_asc: { harga: 1 },
      harga_desc: { harga: -1 },
      rating_desc: { ratingAvg: -1, ratingCount: -1, id_produk: 1 },
    };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 12));
    const totalFiltered = await Product.countDocuments(filter);
    const totalCatalog = await Product.estimatedDocumentCount();
    const categories = await Product.distinct('kategori');

    const items = await Product.find(filter)
      .sort(sortMap[sortBy] || { id_produk: 1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean();

    const payload = {
      items,
      totalFiltered,
      totalCatalog,
      categories: ['Semua', ...categories],
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(totalFiltered / limitNum)),
    };

    await redis.set(cacheKey, JSON.stringify(payload), 'EX', 60);
    return res.json({ source: 'mongodb', ...payload });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/:id/reviews', async (req, res) => {
  try {
    const idParam = req.params.id;
    let product = null;
    if (mongoose.Types.ObjectId.isValid(idParam)) {
      product = await Product.findById(idParam).lean();
    }
    if (!product) {
      product = await Product.findOne({ kode_produk: idParam }).lean();
    }
    if (!product) {
      return res.status(404).json({ message: 'Produk tidak ditemukan.' });
    }

    const reviews = await Review.find({ productId: product._id })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.json({ product, reviews });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/:id/reviews', verifyToken, async (req, res) => {
  try {
    const { rating, komentar } = req.body || {};
    const numRating = Number(rating);

    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ message: 'Rating harus berupa angka 1 sampai 5.' });
    }
    if (!komentar || !String(komentar).trim()) {
      return res.status(400).json({ message: 'Ulasan/komentar wajib diisi.' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Produk tidak ditemukan.' });
    }

    const review = await Review.create({
      productId: product._id,
      userId: req.user.id,
      userName: req.user.nama || req.user.email || 'Pembeli',
      userEmail: req.user.email || '',
      rating: numRating,
      komentar: String(komentar).trim(),
    });

    const updatedProduct = await syncProductRating(product._id);
    await clearProductCache();
    const storeRating = await computeStoreRating();

    return res.status(201).json({
      message: 'Terima kasih! Rating dan ulasan Anda berhasil disimpan.',
      review,
      product: updatedProduct,
      storeRating,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const created = await Product.create(req.body);
    await clearProductCache();
    return res.status(201).json(created);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.put('/:id', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const updated = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ message: 'Produk tidak ditemukan.' });
    await clearProductCache();
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Produk tidak ditemukan.' });
    await Review.deleteMany({ productId: deleted._id });
    await clearProductCache();
    return res.json({ message: 'Produk dihapus.' });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

module.exports = router;
