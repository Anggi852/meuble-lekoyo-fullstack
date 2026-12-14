# Meuble Le'Koyo — Website Galeri & Pemesanan Furnitur Jati

Capstone Asah 2026 · Tim **A26-CS019** · Repositori Full-Stack (frontend + backend)

| | |
|---|---|
| Website | https://lekoyo.vercel.app |
| Dashboard owner | https://lekoyo.vercel.app/admin/login |
| REST API | https://meuble-lekoyo-2026.vercel.app/api/v1 (cek status: `/health`) |
| API prediksi harga (tim DS) | https://meuble-lekoyo-prediction-api.vercel.app |
| Dashboard Streamlit (tim DS) | https://meuble-lekoyo-analytics.streamlit.app |
| Repo Gen AI | https://github.com/meubel-le-koyo/Next-Gen-AI-Engineer-Meubel-Le-Koyo |
| Repo Data Science | https://github.com/meubel-le-koyo/Data-Science-Meubel-Le-Koyo |

---

## Masalah

**Meuble Le'Koyo** adalah UMKM furnitur jati di Kota Jambi milik **Pak Nanang Suryadi**. Sebelum ada website, penjualannya serba manual:

- **Katalog hanya lewat WhatsApp.** Pembeli harus bertanya satu per satu untuk tahu barang yang tersedia dan harganya.
- **Pesanan custom sulit dibayangkan.** Ukuran dan bentuk hanya dijelaskan lewat kata-kata, dan harga baru jelas belakangan.
- **Setoran sistem tabung dicatat di buku.** Pembeli menabung sampai lunas, tetapi catatannya rawan lupa dan salah hitung.

**Pengguna:**
- **Pembeli** di Jambi dan sekitarnya yang ingin membeli furnitur jati siap pakai atau memesan custom.
- **Pemilik toko** yang menetapkan harga, mencatat pembayaran, mengelola katalog, dan memantau penjualan.

## Fitur Utama

1. **Galeri & Katalog.** Ruang pamer interaktif di Beranda (ketuk furnitur pada foto ruangan untuk melihat detailnya). Katalog per kategori berlabel *Ready* atau *Pre-Order*, dengan wishlist.
2. **Studio Custom + estimasi harga ML.** Pembeli memilih jenis furnitur, ukuran, bentuk, dan warna, lalu melihat rancangannya dalam 2D/3D. Estimasi harga dan lama produksi dihitung model machine learning tim Data Science.
3. **Pesanan & Sistem Tabung:**
   - Pemilik toko menetapkan harga final.
   - Pembeli menyetujuinya dan memilih **Tunai** (lunas maksimal 7 hari) atau **Tabung** (target tanggal lunas dipilih pembeli, maksimal 12 bulan).
   - Bukti bayar diunggah dari website, dan kwitansi bisa dicetak atau disimpan sebagai PDF.
   - Barang **hanya bisa dikirim setelah lunas**.
4. **Asisten Koyo (Gen AI).** Chat untuk bertanya soal produk, sistem tabung, pesanan custom, dan pengiriman. Pertanyaan di luar topik toko ditolak.
5. **Dashboard Owner:** ringkasan pekerjaan, lembar kerja pesanan, buku tabungan dengan tanda jatuh tempo, editor produk, ulasan & FAQ, dan analitik penjualan.

## Panduan Pemakaian

### Pembeli
1. Buka https://lekoyo.vercel.app. Lihat barang di **Beranda** atau **Katalog**.
2. Masuk dengan **akun Google** (wajib untuk memesan).
3. Pesan barang dengan salah satu cara:
   - Barang katalog: dari halaman produk, tekan **Pesan & Antar Sekarang**.
   - Barang custom: rancang sendiri di menu **Custom**, tekan **Hitung estimasi harga & waktu**, lalu **Ajukan pesanan**.
4. Buka **Pesanan Saya** dan tunggu harga final dari pemilik toko.
5. Tekan **Setujui & lanjut bayar**, lalu pilih Tunai atau Tabung. Untuk Tabung, pilih target lunas 3, 6, atau 12 bulan, atau tanggal sendiri.
6. Transfer atau setor, unggah fotonya, lalu tekan **Kirim Bukti Pembayaran**. Pemilik toko memverifikasinya, dan kwitansi bisa dibuka dari Pesanan Saya.
7. Barang dikirim setelah lunas. Setelah pesanan selesai, tekan **Beri ulasan**.

### Pemilik toko
1. Buka https://lekoyo.vercel.app/admin/login dan masuk dengan akun Google pemilik toko. Hanya email yang terdaftar di `OWNER_EMAILS` yang bisa masuk.
2. **Pesanan:** buka pesanan baru, periksa tab **Detail & Harga** (barang, pemesan & alamat), lalu isi **Harga Final**.
3. **Pembayaran:** verifikasi bukti bayar yang masuk. Untuk Tabung, pantau target lunas dan tekan **Perpanjang** bila pembeli butuh waktu tambahan.
4. **Status:** ubah ke Diproses, lalu Dikirim, lalu Selesai. Dikirim dan Selesai baru bisa dipilih setelah pesanan lunas.
5. **Katalog & Karya:** klik kartu produk untuk mengubah foto, harga, deskripsi, dan status Ready/Pre-Order. Ikon tong sampah menghapus produk.
6. **Analitik:** lihat omzet, kontribusi per kategori, metode pembayaran, dan rekomendasi arus kas dari dashboard tim Data Science.

## Tech Stack

| Kebutuhan | Implementasi |
|---|---|
| Frontend & backend terpisah | `frontend/` dan `backend/` di-deploy terpisah, berkomunikasi lewat HTTP |
| Frontend | React 19, **Vite**, **Tailwind CSS**, framer-motion, lucide-react, Three.js (tampilan 3D), sonner (notifikasi) |
| Networking | **Axios** (`frontend/src/services/api.js`) |
| Backend | Node.js 20 + **Express**, URL berformat `/api/v1/<resource>` |
| Database | **PostgreSQL** bila `DATABASE_URL` diisi (dipakai di produksi). Tanpa itu, data disimpan ke `backend/data/database.json` |
| Validasi | **Joi** di backend (`backend/src/validators/schemas.js`), Yup + react-hook-form di frontend |
| Login | Google Sign-In. Peran owner ditentukan dari `OWNER_EMAILS` |
| Gen AI | Diakses **lewat backend** (`POST /api/v1/chats`). Riwayat percakapan disimpan di tabel `chat_logs` |
| Data Science | Estimasi harga lewat backend (`POST /api/v1/estimate`), dashboard Streamlit di halaman Analitik |
| Dokumentasi API | Swagger di `/api-docs` (saat backend berjalan lokal), kontrak lintas tim di [`API_CONTRACT.md`](API_CONTRACT.md) |
| Deploy | Vercel free tier (frontend & backend) |

### Penanganan error

| Kondisi | Yang dilihat pengguna |
|---|---|
| Input tidak valid | Pesan Joi/Yup dalam bahasa Indonesia, mis. format nomor WhatsApp |
| Layanan Gen AI timeout, kuota habis (429), atau offline | Koyo tetap menjawab memakai mesin cadangan toko, disertai keterangan |
| API prediksi harga tidak bisa dihubungi | Pesan "Layanan estimasi harga sedang tidak dapat dihubungi" (HTTP 503) |
| Proses berjalan, berhasil, atau gagal | Indikator loading dan notifikasi toast di setiap aksi |

## Aturan Pesanan

- Pemesan wajib masuk dengan Google dan mengisi nama serta nomor WhatsApp yang valid.
- Maksimal **3 pengajuan per 15 menit** per perangkat/IP (HTTP 429), dan maksimal **3 pesanan** yang masih menunggu harga per akun.
- Status pesanan: `Menunggu Harga Owner` → `Harga Ditetapkan` → `Diproses` → `Dikirim` → `Selesai` (atau `Dibatalkan`).
- **Tunai:** pesanan otomatis dibatalkan bila belum lunas 7 hari setelah harga disetujui.
- **Tabung:** pembeli memilih target lunas (maksimal 12 bulan). Lewat dari tanggal itu, pesanan ditandai terlambat dan pemilik toko bisa memperpanjang.
- `Dikirim` dan `Selesai` ditolak server (HTTP 400) bila pembayaran terverifikasi belum menutup tagihan.

## Struktur Proyek

```text
meuble-lekoyo-fullstack/
├── frontend/              # React + Vite + Tailwind + Axios
│   └── src/
│       ├── pages/         # halaman pembeli, pages/admin untuk dashboard owner
│       ├── components/
│       └── services/api.js
├── backend/               # Express + Joi + Swagger
│   ├── api/index.js       # entry point Vercel
│   ├── sql/schema.sql     # tabel PostgreSQL
│   └── src/
│       ├── routes/apiV1.js
│       ├── validators/schemas.js
│       ├── services/      # genaiService, koyoFallbackEngine, analyticsService
│       └── docs/openapi.js
├── API_CONTRACT.md        # kontrak API dengan tim Gen AI & Data Science
└── render.yaml            # alternatif deploy backend ke Render
```

## Menjalankan Secara Lokal

Butuh Node.js 20 atau lebih baru. Buka dua terminal.

**Backend**
```powershell
cd backend
Copy-Item .env.example .env
npm install
npm run dev
```
- API: `http://localhost:4000/api/v1`
- Swagger: `http://localhost:4000/api-docs`
- Isi `GOOGLE_CLIENT_ID` dan `OWNER_EMAILS` di `.env` agar login Google berfungsi. `DATABASE_URL` boleh dikosongkan.

**Frontend**
```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```
- Website: `http://localhost:5173`
- `VITE_GOOGLE_CLIENT_ID` harus sama dengan `GOOGLE_CLIENT_ID` di backend.

## Deploy (Free Tier)

1. **Database:** buat database PostgreSQL gratis (mis. [Neon](https://neon.tech)) dan salin connection string-nya. Tabel dari `backend/sql/schema.sql` dibuat otomatis saat backend pertama kali berjalan.
2. **Backend (Vercel):**
   - Root Directory: `backend`. `backend/vercel.json` mengarahkan semua request ke `api/index.js`.
   - Environment variables: `DATABASE_URL`, `CORS_ORIGIN` (URL frontend), `AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `OWNER_EMAILS`, `GENAI_API_URL`, `GENAI_API_KEY`, `DS_API_URL`, `STREAMLIT_DASHBOARD_URL`.
3. **Frontend (Vercel):**
   - Root Directory: `frontend`, Build Command: `npm run build`, Output Directory: `dist`.
   - Environment variables: `VITE_API_BASE_URL` (URL backend + `/api/v1`), `VITE_GOOGLE_CLIENT_ID`, `VITE_STREAMLIT_URL`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`.
   - Routing SPA sudah diatur di `frontend/vercel.json`.

## Kontak Toko

- **Alamat showroom:** 9HQW+WP9, Jl. Sumantri Brojonegoro, Selamat, Kec. Telanaipura, Kota Jambi, Jambi 36124 ([Google Maps](https://maps.app.goo.gl/Vkt8ACs14CzB4i8i6))
- **WhatsApp:** +62 813-661-81400
- **Jam buka:** Senin–Sabtu 08.00–17.00 WIB, Minggu tutup
