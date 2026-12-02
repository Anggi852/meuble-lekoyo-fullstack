// Seed data awal Meuble Le'Koyo (disinkronkan dengan katalog & FAQ resmi Pak Nanang)

export const seedProducts = [
];

export const categories = ['Semua', 'Meja', 'Kursi', 'Lemari', 'Cermin', 'Kamar Set'];

// Portofolio karya yang pernah dicustom di Meuble Le'Koyo (dikelompokkan per jenis).
// Owner juga dapat menambah, mengubah, atau mengunggah foto hasil custom asli lewat Dashboard > Karya Custom.
export const seedCustomPortfolio = [
  {
    id: 501,
    name: 'Kitchen Set Jati Huruf L + Minibar',
    typeKey: 'kitchen',
    category: 'Kitchen Set',
    size: 'P 320 × T 235 × D 62 cm',
    finish: 'Natural Jati (Doff)',
    city: 'Telanaipura, Kota Jambi',
    year: '2026',
    description: 'Full kayu jati solid tahan lembap dengan kabinet atas, rak piring tanam, dan meja minibar keluarga.',
    images: [
      { url: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&q=80', label: 'Tampak Depan' },
      { url: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&q=80', label: 'Tampak Samping' },
      { url: 'https://images.unsplash.com/photo-1556909172-54557c7e4fb7?w=800&q=80', label: 'Detail Kabinet' },
    ],
    preset: {
      dims: { w: 320, h: 235, d: 62 },
      opts: { bentuk: 'Sudut (L)', kabinetAtas: true, minibar: true, gaya: 'Klasik Profil' },
      finish: 'natural',
    },
  },
  {
    id: 502,
    name: 'Kitchen Set Lurus Minimalis Dapur Bersih',
    typeKey: 'kitchen',
    category: 'Kitchen Set',
    size: 'P 240 × T 220 × D 60 cm',
    finish: 'Salak Brown (Doff)',
    city: 'Palembang',
    year: '2026',
    description: 'Kitchen set lurus kompak dengan serat jati tua hangat dan rel laci slow-motion.',
    images: [
      { url: 'https://images.unsplash.com/photo-1600585152220-90363fe7e115?w=800&q=80', label: 'Tampak Depan' },
      { url: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&q=80', label: 'Detail Meja' },
    ],
    preset: {
      dims: { w: 240, h: 220, d: 60 },
      opts: { bentuk: 'Lurus (I)', kabinetAtas: true, minibar: false, gaya: 'Minimalis Modern' },
      finish: 'salak',
    },
  },
  {
    id: 503,
    name: 'Meja Makan 8 Orang Ukiran Jepara',
    typeKey: 'meja',
    category: 'Meja',
    size: 'P 220 × L 100 × T 76 cm',
    finish: 'Salak Brown (Glossy)',
    city: 'Padang',
    year: '2025',
    description: 'Daun meja tebal 4 cm kayu jati solid utuh dengan pahatan sulur Jepara dan kaki cabriole klasik.',
    images: [
      { url: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?w=800&q=80', label: 'Tampak Depan' },
      { url: 'https://images.unsplash.com/photo-1604578762246-41134e37f9cc?w=800&q=80', label: 'Tampak Samping' },
    ],
    preset: {
      dims: { w: 220, d: 100, h: 76 },
      opts: { kaki: 'Ukir Klasik', ukiran: 'Ukiran Jepara', laci: 'Tanpa Laci', rakBawah: false },
      finish: 'salak',
    },
  },
  {
    id: 504,
    name: 'Set Kursi Tamu Ukir + Sofa 3 Dudukan',
    typeKey: 'kursi',
    category: 'Kursi & Sofa',
    size: 'L 165 × T 104 cm (3-2-1)',
    finish: 'Walnut Tua (Doff)',
    city: 'Pekanbaru',
    year: '2026',
    description: 'Formasi 3-2-1 dudukan dengan ukiran mahkota Jepara dan jok busa Royal Foam warna krem.',
    images: [
      { url: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80', label: 'Tampak Depan' },
      { url: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800&q=80', label: 'Tampak Samping' },
    ],
    preset: {
      dims: { w: 165, h: 104 },
      opts: { sandaran: 'Panel Solid', ukiran: 'Ukiran Jepara', bantalan: 'Pakai Jok', warnaKain: 'krem', armrest: true },
      finish: 'walnut',
    },
  },
  {
    id: 505,
    name: 'Lemari Pakaian 4 Pintu Sliding Cermin',
    typeKey: 'lemari',
    category: 'Lemari',
    size: 'L 220 × T 225 × D 60 cm',
    finish: 'Natural Jati (Doff)',
    city: 'Batam',
    year: '2026',
    description: 'Lemari besar 4 pintu geser hemat ruang dengan sekat gantungan gamis & laci penyimpanan dalam.',
    images: [
      { url: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?w=800&q=80', label: 'Tampak Depan' },
      { url: 'https://images.unsplash.com/photo-1558997519-83ea9252edf8?w=800&q=80', label: 'Tata Dalam' },
    ],
    preset: {
      dims: { w: 220, h: 225, d: 60 },
      opts: { pintu: '4', mekanisme: 'Geser (Sliding)', ukiran: 'Minimalis', cermin: true, laci: true },
      finish: 'natural',
    },
  },
  {
    id: 506,
    name: 'Kamar Set Utama King Size Ukir Jepara',
    typeKey: 'kamar',
    category: 'Kamar Set',
    size: 'Kasur 180 × 200 cm · Bentang ±490 cm',
    finish: 'Salak Brown (Glossy)',
    city: 'Medan',
    year: '2025',
    description: 'Paket lengkap dipan ukir 180×200 cm dengan laci bawah, 2 nakas, lemari 3 pintu, dan meja rias.',
    images: [
      { url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800&q=80', label: 'Tampak Depan' },
      { url: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800&q=80', label: 'Tampak Samping' },
    ],
    preset: {
      dims: {},
      opts: { kasur: '180', headboard: 'Ukiran Jepara', nakas: true, lemari: true, rias: true, laciDipan: true },
      finish: 'salak',
    },
  },
  {
    id: 507,
    name: 'Backdrop TV Kisi-Kisi Jati + Buffet Laci',
    typeKey: 'buffet',
    category: 'Buffet & Rak TV',
    size: 'P 240 × T 205 × D 45 cm',
    finish: 'Natural Jati (Doff)',
    city: 'Kota Baru, Jambi',
    year: '2026',
    description: 'Backdrop TV ruang keluarga dengan kisi kayu jati vertikal, jalur kabel tersembunyi, dan 4 laci buffet.',
    images: [
      { url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&q=80', label: 'Tampak Depan' },
      { url: 'https://images.unsplash.com/photo-1615873968403-89e068629265?w=800&q=80', label: 'Detail Panel' },
    ],
    preset: {
      dims: { w: 240, h: 205, d: 45 },
      opts: { model: 'Backdrop TV + Rak', ukiran: 'Minimalis', rakPajang: true },
      finish: 'natural',
    },
  },
  {
    id: 508,
    name: 'Pintu Utama Kupu Tarung Ukir Jati Solid',
    typeKey: 'partisi',
    category: 'Pintu & Partisi',
    size: 'L 160 × T 230 cm (Tebal 4,5 cm)',
    finish: 'Walnut Tua (Glossy)',
    city: 'Muaro Jambi',
    year: '2025',
    description: 'Pintu utama 2 daun kayu jati solid pilihan lengkap kusen, ukiran relief dalam, dan finishing tahan cuaca.',
    images: [
      { url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80', label: 'Tampak Depan' },
      { url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&q=80', label: 'Detail Kayu' },
    ],
    preset: {
      dims: { w: 160, h: 230 },
      opts: { model: 'Pintu 2 Daun', ukiran: 'Ukiran Jepara', kisi: false },
      finish: 'walnut',
    },
  },
  {
    id: 509,
    name: 'Cermin Rias Lengkung LED + Meja Laci',
    typeKey: 'cermin',
    category: 'Cermin & Rias',
    size: 'L 95 × T 155 cm',
    finish: 'Natural Jati (Doff)',
    city: 'Bengkulu',
    year: '2026',
    description: 'Meja rias jati dengan cermin arch lengkung dan lampu LED hangat tersembunyi di belakang bingkai.',
    images: [
      { url: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800&q=80', label: 'Tampak Depan' },
      { url: 'https://images.unsplash.com/photo-1618220179428-22790b461013?w=800&q=80', label: 'Detail Bingkai' },
    ],
    preset: {
      dims: { w: 95, h: 155 },
      opts: { pemasangan: 'Meja Rias', bentuk: 'Lengkung (Arch)', ukiran: 'Ukiran Jepara', led: true },
      finish: 'natural',
    },
  },
  {
    id: 510,
    name: 'Meja Bar & Kasir Kafe Kayu Jati Solid',
    typeKey: 'lainnya',
    category: 'Bebas Request',
    size: 'P 220 × L 68 × T 108 cm',
    finish: 'Salak Brown (Doff)',
    city: 'Pasar Jambi, Kota Jambi',
    year: '2026',
    description: 'Pesanan khusus kafe: meja kasir & bar jati solid dengan rak penyimpanan dalam dan aksen kisi depan.',
    images: [
      { url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=800&q=80', label: 'Tampak Depan' },
      { url: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=800&q=80', label: 'Tampak Samping' },
    ],
    preset: {
      dims: { w: 220, d: 68, h: 108 },
      opts: { jenisBebas: 'Meja Kasir / Bar Kafe', gaya: 'Minimalis Modern' },
      finish: 'salak',
    },
  },
  {
    id: 511,
    name: 'Mimbar & Podium Masjid Ukiran Jepara Jati',
    typeKey: 'lainnya',
    category: 'Bebas Request',
    size: 'L 110 × D 95 × T 155 cm',
    finish: 'Salak Brown (Glossy)',
    city: 'Telanaipura, Kota Jambi',
    year: '2026',
    description: 'Mimbar masjid & podium khotbah kayu jati solid lengkap pijakan tangga belakang, rak kitab, dan ukiran Jepara.',
    images: [
      { url: 'https://images.unsplash.com/photo-1615873968403-89e068629265?w=800&q=80', label: 'Tampak Depan' },
      { url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&q=80', label: 'Detail Ukiran' },
    ],
    preset: {
      dims: { w: 110, d: 95, h: 155 },
      opts: { jenisBebas: 'Mimbar Masjid / Podium Jati', gaya: 'Ukiran Jepara' },
      finish: 'salak',
    },
  },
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
