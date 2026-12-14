const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI belum diatur di .env');

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('MongoDB Replica Set terhubung:', mongoose.connection.name);
}

module.exports = connectDB;