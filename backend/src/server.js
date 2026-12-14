const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { isMidtransConfigured } = require('./config/midtrans');
const { apiLimiter } = require('./middlewares/rateLimit');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api', apiLimiter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', service: 'ecommerce-celana-backend' });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payment', paymentRoutes);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Backend berjalan di http://localhost:${PORT}`);
      console.log(
        `Midtrans Sandbox: ${isMidtransConfigured() ? 'AKTIF (Snap Ready)' : 'BELUM DIATUR (Simulasi Lokal)'}`
      );
    });
  })
  .catch((err) => {
    console.error('Gagal menjalankan server:', err.message);
    process.exit(1);
  });