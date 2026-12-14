const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

// Daftar email admin yang sudah ditentukan (pisahkan dengan koma di .env jika lebih dari satu)
// Contoh di .env: ADMIN_EMAILS=admin@loyiz.id,owner@loyiz.id
const DEFAULT_ADMIN_EMAILS = ['admin@loyiz.id'];

function getAdminEmails() {
  const fromEnv = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  return fromEnv.length > 0 ? fromEnv : DEFAULT_ADMIN_EMAILS;
}

router.post('/register', async (req, res) => {
  try {
    const { nama, email, password } = req.body;
    if (!nama || !email || !password) {
      return res.status(400).json({ message: 'Nama, email, dan password wajib diisi.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({ message: 'Email sudah terdaftar.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const adminEmails = getAdminEmails();
    const assignedRole = adminEmails.includes(normalizedEmail) ? 'admin' : 'customer';

    const user = await User.create({
      nama: String(nama).trim(),
      email: normalizedEmail,
      passwordHash,
      role: assignedRole,
    });

    return res.status(201).json({
      message: 'Registrasi berhasil.',
      user: {
        id: user._id,
        nama: user.nama,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    const valid = await bcrypt.compare(password || '', user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    // Jika email terdaftar di ADMIN_EMAILS namun di DB masih customer, sinkronkan ke admin
    const adminEmails = getAdminEmails();
    if (adminEmails.includes(normalizedEmail) && user.role !== 'admin') {
      user.role = 'admin';
      await user.save();
    }

    const token = jwt.sign(
      {
        id: user._id.toString(),
        nama: user.nama,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.json({
      token,
      user: {
        id: user._id,
        nama: user.nama,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

module.exports = router;