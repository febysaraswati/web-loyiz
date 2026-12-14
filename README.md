# LOYIZ.ID — E-Commerce Katalog Celana

Aplikasi e-commerce celana menggunakan **React + Vite**, **Node.js + Express**, **MongoDB Replica Set (`rs0`)**, **Redis Cache**, dan **Midtrans Sandbox**.

## Prasyarat di Laptop Baru
1. **Node.js** (v18+ / v20+ / v24)
2. **MongoDB** berjalan sebagai Replica Set `rs0` (port `27017`, `27018`, `27019` atau sesuaikan `MONGO_URI`)
3. **Redis** *(opsional; backend otomatis memakai fallback memori bila Redis belum terpasang)*

## Cara Menjalankan Setelah `git clone`

### 1. Setup Backend
```powershell
cd backend
npm install
copy .env.example .env
```
Edit `backend/.env` dan sesuaikan `JWT_SECRET`, `MONGO_URI`, serta key **Midtrans Sandbox** (`MIDTRANS_SERVER_KEY` & `MIDTRANS_CLIENT_KEY`).

Isi data awal 10.000 produk celana ke MongoDB:
```powershell
npm run seed:products
```

Jalankan server backend (`http://localhost:5000`):
```powershell
npm run dev
```

### 2. Setup Frontend
Buka terminal baru:
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```
Buka browser di `http://localhost:5173`.

> **Catatan Akun Admin**: Daftar melalui form Register menggunakan email yang terdaftar di `ADMIN_EMAILS` (default: `admin@loyiz.id`).
