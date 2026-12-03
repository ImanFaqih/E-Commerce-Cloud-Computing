# TokoKu E-Commerce Cloud Platform (Full-Stack)

Aplikasi Web E-Commerce Kuliner & Makanan Full-Stack berbasis **React (Vite + Tailwind CSS)** dan **PHP REST API** dengan database **MySQL (tokoku_db)**.

---

## 🚀 Fitur Utama

1. **Autentikasi & Akun**:
   - Registrasi & Login terhubung ke backend PHP (`/api/auth/register`, `/api/auth/login`).
   - Tombol cepat demo untuk **Admin** dan **Pelanggan**.
   - Halaman **Akun** dinamis: Lacak pesanan aktif secara live, riwayat transaksi berdasarkan status (Dapur, Dimasak, Diantar, Selesai), edit profil, dan manajemen alamat pengantaran.

2. **Katalog & Pemesanan**:
   - **Dashboard**: Flash sale, kategori menu, rekomendasi makanan, dan navigasi mulus.
   - **Explorer**: Filter kategori, pencarian makanan instan, dan detail menu.
   - **Keranjang & Checkout**: Kupon hemat (`MAKANPUAS`), pemilihan metode pembayaran, rincian biaya, dan pencatatan pesanan langsung ke database MySQL.

3. **Panel Admin E-Commerce**:
   - Dashboard statistik pendapatan, total pesanan, jumlah menu, dan total pengguna.
   - Manajemen produk (tambah, edit harga/stok/diskon, hapus).
   - Manajemen pesanan masuk (update status dapur: Baru -> Dimasak -> Diantar -> Selesai).
   - Manajemen pengguna & pelanggan.

4. **Koneksi Dual Mode (Offline & Online)**:
   - Jika backend PHP/MySQL aktif: Data langsung tersinkronisasi ke database MySQL.
   - Jika backend offline: Aplikasi secara otomatis beralih ke cache lokal (LocalStorage) tanpa memicu crash/error.

---

## 🛠️ Persyaratan Sistem

- **Laragon / XAMPP** (dengan layanan Apache/PHP 8.x & MySQL aktif)
- **Node.js** (v18+) & **npm**

---

## ⚡ Cara Menjalankan

### Cara 1: Menggunakan Runner Otomatis (Direkomendasikan)
1. Buka **Laragon** lalu klik **Start All** (pastikan MySQL sudah berjalan di port 3306).
2. Buat database `tokoku_db` di phpMyAdmin / HeidiSQL, lalu import file:
   ```
   database/schema.sql
   ```
3. Klik dua kali file `start-all.bat` di root direktori.
4. Browser akan otomatis siap di: `http://localhost:5173`

### Cara 2: Menjalankan Manual via Terminal

#### 1. Backend PHP API (Port 5000)
```bash
# Dari root direktori D:\E-Commerce-Backend
php -S 127.0.0.1:5000 -t backend backend/index.php
```

#### 2. Frontend React (Port 5173)
```bash
cd frontend
npm run dev
```

---

## 📁 Struktur Direktori

```
D:\E-Commerce-Backend\
├── backend\
│   ├── config\
│   │   └── database.php        # Konfigurasi koneksi MySQL PDO
│   └── index.php               # REST API Server TokoKu
├── database\
│   └── schema.sql              # Struktur tabel & seeder awal MySQL
├── frontend\
│   ├── src\
│   │   ├── admin\              # Komponen & modul Panel Admin
│   │   ├── components\
│   │   │   ├── AdminPanel.jsx  # Wrapper Panel Admin
│   │   │   ├── Akun.jsx        # Halaman Akun, Profil & Lacak Pesanan
│   │   │   ├── Dashboard.jsx   # Beranda E-Commerce TokoKu
│   │   │   ├── Explorer.jsx    # Eksplorasi Menu & Kategori
│   │   │   ├── Keranjang.jsx   # Keranjang Belanja & Checkout
│   │   │   └── Login.jsx       # Autentikasi Masuk & Daftar
│   │   ├── lib\
│   │   │   └── adminApi.js     # API Client & Sinkronisasi Data
│   │   └── App.jsx             # Root Routing & State Management
│   ├── package.json
│   └── vite.config.js          # Proxy Vite ke port 5000
├── run-backend.bat             # Runner server PHP port 5000
├── start-all.bat               # Runner all-in-one (PHP + Vite)
└── README.md
```
