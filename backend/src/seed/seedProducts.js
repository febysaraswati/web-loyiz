require('dotenv').config();
const connectDB = require('../config/db');
const Product = require('../models/Product');
const redis = require('../config/redis');

const CATEGORIES = ['Chino', 'Jeans', 'Cargo', 'Jogger', 'Formal', 'Kulot', 'Sport', 'Casual'];
const BAHAN = ['Cotton Twill Stretch', 'Denim 13 oz', 'Ripstop Cotton', 'Baby Terry Fleece', 'Semi Wool', 'Linen Blend', 'Spandex Nylon', 'Flannel Twill'];
const FITS = ['Slim Fit', 'Regular Fit', 'Relaxed Fit', 'Tapered Fit', 'Straight Fit', 'Wide Leg', 'Compression'];
const WARNA = ['Hitam', 'Khaki', 'Navy', 'Abu-abu', 'Olive', 'Coklat', 'Cream', 'Charcoal'];
const UKURAN = ['S', 'M', 'L', 'XL'];

function buildProducts(total = 10000) {
  const list = [];
  for (let i = 1; i <= total; i++) {
    const cat = CATEGORIES[(i - 1) % CATEGORIES.length];
    const bahan = BAHAN[(i * 3) % BAHAN.length];
    const fit = FITS[(i * 5) % FITS.length];
    const warna = WARNA[(i * 7) % WARNA.length];
    const ukuran = UKURAN[(i * 11) % UKURAN.length];
    const varianKe = Math.ceil(i / CATEGORIES.length);
    const idProduk = 100 + i;
    const kodeProduk = `celana-${String(i).padStart(5, '0')}`;

    list.push({
      kode_produk: kodeProduk,
      id_produk: idProduk,
      nama_produk: `Celana ${cat} ${fit} ${warna} (${ukuran}) #${varianKe}`,
      kategori: cat,
      harga: (145 + ((i * 15) % 165)) * 1000,
      stok: 20 + ((i * 9) % 75),
      spesifikasi: { bahan, fit, warna, ukuran },
    });
  }
  return list;
}

async function runSeed() {
  try {
    await connectDB();
    const existingCount = await Product.countDocuments();
    if (existingCount >= 10000) {
      console.log(`Sudah ada ${existingCount} produk di MongoDB. Seed dilewati.`);
      process.exit(0);
    }

    await Product.deleteMany({});
    const docs = buildProducts(10000);
    const CHUNK = 1000;
    for (let i = 0; i < docs.length; i += CHUNK) {
      await Product.insertMany(docs.slice(i, i + CHUNK), { ordered: false });
      console.log(`Inserted ${Math.min(i + CHUNK, docs.length)} / 10000`);
    }

    const keys = await redis.keys('products:*');
    if (keys.length > 0) await redis.del(keys);

    console.log('Selesai seeding 10.000 produk celana ke MongoDB!');
    process.exit(0);
  } catch (err) {
    console.error('Gagal seeding:', err);
    process.exit(1);
  }
}

runSeed();