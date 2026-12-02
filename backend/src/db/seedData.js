// Seed data awal Meuble Le'Koyo (disinkronkan dengan katalog & FAQ resmi Pak Nanang)

export const seedProducts = [
];

export const categories = ['Semua', 'Meja', 'Kursi', 'Lemari', 'Cermin', 'Kamar Set'];

// Portofolio karya yang pernah dicustom di Meuble Le'Koyo (dikelompokkan per jenis).
// Owner juga dapat menambah, mengubah, atau mengunggah foto hasil custom asli lewat Dashboard > Karya Custom.
export const seedCustomPortfolio = [
];

// Konten awal untuk FAQ dan testimoni. Owner dapat mengubahnya lewat Dashboard.
// Isi FAQ disusun dari hasil wawancara owner (Pak Nanang Suryadi).
export const seedFaqs = [
  { id: 1, title: 'Bahan jati', question: 'Apakah kayu jati yang dipakai asli?', answer: 'Ya. Semua furnitur Meuble Le\'Koyo dibuat dari kayu jati solid asli, dengan kualitas sebagai prioritas utama.' },
  { id: 2, title: 'Lama pembuatan', question: 'Berapa lama pembuatan pesanan?', answer: 'Sekitar 2 bulan. Bahan baku dipesan dari Jakarta dan tiba sekitar 1 minggu, sisanya proses pembuatan. Pesanan mendadak (misalnya 1 minggu atau 1 bulan) tidak dapat kami terima, jadi mohon pesan jauh hari.' },
  { id: 3, title: 'Sistem tabung', question: 'Bagaimana cara kerja sistem tabung?', answer: 'Dengan sistem tabung, pesananmu tetap diproses: bahan langsung dibeli dan barang mulai dibuat. Besar uang muka dan jadwal pembayaran disepakati langsung dengan owner lewat WhatsApp.' },
  { id: 4, title: 'Custom order', question: 'Apakah bisa pesan model atau ukuran khusus?', answer: 'Bisa. Isi formulir pemesanan atau chat owner lewat WhatsApp, lalu ceritakan ukuran dan model yang diinginkan. Harga akhir disepakati bersama owner.' },
  { id: 5, title: 'Stok & model', question: 'Apakah ada barang yang siap dibeli?', answer: 'Ada. Selain pesanan custom, kami juga menyediakan furnitur siap jual di toko. Untuk memastikan stok terbaru, silakan tanyakan ke owner lewat WhatsApp.' },
  { id: 6, title: 'Garansi', question: 'Bagaimana jika ada keluhan atau kerusakan?', answer: 'Silakan hubungi kami lewat WhatsApp atau Instagram. Bila produk masih dalam masa garansi, perbaikan oleh tukang kami tidak dikenakan biaya.' },
  { id: 7, title: 'Pengiriman', question: 'Apakah bisa dikirim ke luar Jambi?', answer: 'Bisa. Isi alamat tujuan di formulir pemesanan, lalu detail pengiriman dikonfirmasi owner lewat WhatsApp.' },
  { id: 8, title: 'Pembayaran', question: 'Metode pembayaran apa saja yang tersedia?', answer: 'Tunai, mobile banking, atau sistem tabung. Detail pembayaran disepakati lewat WhatsApp bersama owner.' },
];

// CONTOH testimoni. Ganti dengan testimoni pelanggan asli lewat Dashboard.
export const seedTestimonials = [
  { id: 1, name: 'Ibu Sari', city: 'Palembang', text: 'Meja makan jati nya bagus banget, pengiriman aman. Puas!' },
  { id: 2, name: 'Bapak Andi', city: 'Padang', text: 'Custom lemari sesuai desain, hasil rapi. Recommended.' },
  { id: 3, name: 'Ibu Rina', city: 'Batam', text: 'Respon owner cepat, barang sesuai foto.' },
  { id: 4, name: 'Bapak Dedi', city: 'Pekanbaru', text: 'Kualitas kayunya terasa beda, finishing halus dan kokoh.' },
  { id: 5, name: 'Ibu Maya', city: 'Medan', text: 'Prosesnya jelas, dikabari terus lewat WhatsApp sampai barang tiba.' },
];
