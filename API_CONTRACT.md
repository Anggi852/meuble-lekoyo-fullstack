# Kontrak API Lintas Tim — Meuble Le'Koyo (Capstone A26-CS019)

Kesepakatan format request/response antara tim **Full-Stack**, **Gen AI**, dan **Data Science**. Frontend tidak pernah memanggil layanan Gen AI atau Data Science secara langsung: semua lewat backend Express.

```text
Frontend (Axios) ─► Backend Express /api/v1 ─┬─► Layanan Gen AI (FastAPI)     POST /api/v1/chat
                                             └─► API Prediksi DS (FastAPI)    POST /api/v1/predict
```

## 1. Base URL & Format

| | URL |
|---|---|
| Backend produksi | `https://meuble-lekoyo-2026.vercel.app/api/v1` |
| Backend lokal | `http://localhost:4000/api/v1` |
| Swagger (lokal saja) | `http://localhost:4000/api-docs` |
| API prediksi DS | `https://meuble-lekoyo-prediction-api.vercel.app` |

- Sukses: `{ "success": true, "data": ... }`
- Error: `{ "success": false, "code": "ERROR_CODE", "message": "Pesan jelas dalam bahasa Indonesia", "details": [...] }`
- Endpoint yang butuh login memakai header `Authorization: Bearer <token>` dari `POST /api/v1/auth/google`.

## 2. Full-Stack ↔ Gen AI (Asisten Koyo)

Alur: `POST /api/v1/chats` (Express) → `POST ${GENAI_API_URL}/api/v1/chat` (FastAPI) → simpan ke tabel `chat_logs`.

### 2.1 Request backend → Gen AI
Header: `Content-Type: application/json` dan `x-internal-key: ${GENAI_API_KEY}`. Batas waktu: `GENAI_TIMEOUT_MS` (default 12 detik).

```json
{
  "message": "Ada lemari jati yang bisa dicicil?",
  "history": [
    { "role": "user", "content": "Halo Koyo" },
    { "role": "assistant", "content": "Halo! Ada yang bisa Koyo bantu?" }
  ],
  "session_id": "web-guest"
}
```
`history` berisi maksimal 20 pesan terakhir; setiap `content` maksimal 2.000 karakter.

### 2.2 Response Gen AI → backend (`200 OK`)
```json
{
  "reply": "Bisa. Lemari jati bisa dibayar dengan Sistem Tabung ...",
  "intent": "sistem_tabung",
  "is_out_of_scope": false,
  "product_ids": [3, 7],
  "quick_replies": ["Cara sistem tabung", "Pesan custom"],
  "sources": [],
  "whatsapp_action": { "recommended": false, "url": null },
  "cached": false,
  "latency_ms": 840
}
```
- Wajib: `reply` (teks jawaban). Field lain opsional.
- `product_ids` dicocokkan dengan katalog di database backend, lalu maksimal 3 produk ditampilkan sebagai kartu.
- Tombol WhatsApp muncul bila `whatsapp_action.recommended` bernilai `true`, `intent` = `keluhan`, atau `is_out_of_scope` = `true`.
- Nilai `intent` yang dipakai: `sapaan`, `info_produk`, `rekomendasi`, `sistem_tabung`, `custom_order`, `estimasi_waktu`, `pengiriman`, `garansi`, `pemesanan`, `keluhan`, `faq_owner`, `out_of_scope`, `lainnya`.

### 2.3 Penanganan error
Bila layanan Gen AI gagal, backend menjawab dengan mesin cadangan toko (`koyoFallbackEngine.js`) dan menyertakan field `warning` yang ditampilkan di chat:

| Kondisi | `warning` |
|---|---|
| Timeout / 504 | Layanan AI terlalu lama merespons |
| 400 | Format pesan tidak valid untuk AI Service |
| 401 | Autentikasi internal AI Service gagal (cek `x-internal-key`) |
| 429 | Kuota layanan AI sedang penuh |
| 5xx / offline | Layanan AI eksternal sedang tidak tersedia |

Setiap percakapan dicatat di `chat_logs` dengan `source` = `genai-api` (dijawab Gen AI) atau `backend-engine` (dijawab mesin cadangan).

## 3. Full-Stack ↔ Data Science

### 3.1 Estimasi harga & lama produksi
Alur: halaman Custom → `POST /api/v1/estimate` (Express) → `POST ${DS_API_URL}/api/v1/predict` (FastAPI). Backend meneruskan body apa adanya. Batas waktu 15 detik.

**Request**
```json
{
  "kategori_produk": "Lemari Pakaian",
  "nama_produk": "Lemari Pakaian 3 Pintu",
  "jenis_pesanan": "Custom (Nempa)",
  "bahan_kayu": "Kayu Jati Jepara",
  "dimensi": "160 x 60 x 200 cm",
  "sistem_konstruksi": "Paten (Lem & Baut)",
  "penempatan_ruangan": "Lantai 1",
  "lokasi_pengiriman": "Kota Jambi",
  "jumlah_unit": 1
}
```

Nilai yang dikenal model (`GET ${DS_API_URL}/api/v1/model-info`):

| Field | Nilai |
|---|---|
| `kategori_produk` | Bangunan Kayu, Custom / Nempa, Kamar Set, Kursi Tamu, Kursi Teras, Lemari Hias & Bufet, Lemari Pakaian, Meja Kerja & Kantor, Meja Makan |
| `jenis_pesanan` | Custom (Nempa), Standar (Stok Toko) |
| `bahan_kayu` | Kayu Jati Jepara, Kayu Mahoni Jepara |
| `sistem_konstruksi` | Knock-Down (Bongkar Pasang Baut Penuh), Paten (Lem & Baut) |
| `penempatan_ruangan` | Lantai 1, Lantai 2 (Rumah Bertingkat), Ruangan Akses Pintu Sempit |
| `lokasi_pengiriman` | Kota Jambi, Luar Kota Jambi |

Jenis furnitur di halaman Custom yang tidak ada di data latih dipetakan ke kategori terdekat (mis. kitchen set → `Custom / Nempa`, partisi → `Bangunan Kayu`).

**Response (`200 OK`)**
```json
{
  "status": "success",
  "model_version": "mlk-pred-v1.0",
  "prediction": {
    "estimasi_harga_satuan_idr": 5900000,
    "estimasi_total_harga_idr": 5900000,
    "rentang_total_harga_idr": { "min": 4950000, "max": 6850000 },
    "estimasi_lama_produksi_hari": 37,
    "rentang_lama_produksi_hari": { "min": 35, "max": 39 },
    "customer_tier": "Tier 2: Menengah / Set Ruangan (Rp 4 Jt - 12 Jt)",
    "rekomendasi_konstruksi": "Disarankan konstruksi Knock-Down ..."
  },
  "warnings": [],
  "disclaimer": "Hasil ini merupakan estimasi awal berbasis data simulasi historis ..."
}
```

**Error**

| Kondisi | Response backend |
|---|---|
| API prediksi menolak input (4xx) | Status yang sama, `message`: "Input estimasi tidak valid atau layanan prediksi gagal memproses.", `detail` berisi respons asli |
| API prediksi tidak bisa dihubungi / timeout | `503`, `message`: "Layanan estimasi harga sedang tidak dapat dihubungi. Silakan coba lagi." |

### 3.2 Dashboard Streamlit
URL dasbor diisi di `VITE_STREAMLIT_URL` (frontend) atau `STREAMLIT_DASHBOARD_URL` (backend). Dasbor tampil di halaman `/admin/analytics`, berdampingan dengan versi dashboard yang dibangun ulang di website.

### 3.3 Endpoint data untuk analitik DS

| Endpoint | Akses | Isi |
|---|---|---|
| `GET /api/v1/products` | Publik | Katalog produk |
| `GET /api/v1/custom-portfolio` | Publik | Karya custom yang pernah dibuat |
| `GET /api/v1/orders` | Owner | Pesanan, alamat tujuan, metode bayar Tunai/Tabung, riwayat pembayaran |
| `GET /api/v1/sales` | Owner | Penjualan yang dicatat owner |
| `GET /api/v1/chats` | Owner | Riwayat pertanyaan dan intent Koyo |
| `GET /api/v1/analytics/summary` | Owner | Agregasi KPI |

## 4. Endpoint Pemesanan (`POST /api/v1/orders`)

- **Login wajib** (Bearer token Google).
- **Validasi Joi:** `name`, `phone` (format HP Indonesia `^(?:\+?62|0)8[1-9][0-9\s-]{7,15}$`), `address`, `product`, `quantity` (1–50), `payment` (`Tunai` / `Tabung`), `agreedToTerms: true`. Opsional: `productId`, `estimatedPrice`, `latitude`, `longitude`, `custom` (spesifikasi rancangan custom).
- **Status awal:** `Menunggu Harga Owner`.
- **Rate limit:** maksimal 3 pengajuan per 15 menit per IP (HTTP `429` + header `Retry-After`), dan maksimal 3 pesanan yang masih menunggu harga per akun.
- **Persetujuan harga** (`POST /api/v1/orders/:id/agree-price`): pesanan Tabung wajib menyertakan `tabungDueDate` (`YYYY-MM-DD`, setelah hari ini, maksimal 12 bulan).
- **Status `Dikirim` / `Selesai`** (`PATCH /api/v1/orders/:id`) ditolak dengan HTTP `400` bila total pembayaran terverifikasi belum menutup tagihan.
