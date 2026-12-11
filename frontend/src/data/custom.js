// Konfigurasi Custom Studio Meuble Le'Koyo (Satuan, Set, & Interior)
// Aturan bisnis Pak Nanang Suryadi:
// - Bahan utama: Kayu Jati Solid asli
// - Estimasi pembuatan: ± 2 bulan (minimal 60 hari, tidak menerima pesanan mendadak)
export const MIN_DAYS = 60;

export const FINISHES = [
  { key: 'natural', label: 'Natural Jati', color: '#C8995F', grain: '#9E6E3B' },
  { key: 'salak', label: 'Salak Brown', color: '#8A4F2B', grain: '#5C3016' },
  { key: 'walnut', label: 'Walnut Tua', color: '#5E3820', grain: '#3B2010' },
  { key: 'putih', label: 'Putih Duco', color: '#EDE6D6', grain: '#D3C9B4' },
  { key: 'hitam', label: 'Hitam Charcoal', color: '#2F2823', grain: '#1A1512' },
];

export const SHEENS = [
  { key: 'doff', label: 'Doff / Natural' },
  { key: 'glossy', label: 'Glossy Mengkilap' },
];

export const CUSHION_COLORS = [
  { key: 'krem', label: 'Krem', hex: '#EBE0CC' },
  { key: 'cokelat', label: 'Cokelat', hex: '#7A4B31' },
  { key: 'sage', label: 'Hijau Sage', hex: '#738A72' },
  { key: 'abu', label: 'Abu Tua', hex: '#575552' },
];

export const TYPES = {
  /* ===================== SATUAN (1 UNIT) ===================== */
  kursi: {
    label: 'Kursi',
    name: 'Kursi Jati Satuan',
    group: 'Satuan (1 Unit)',
    tagline: 'Kursi satuan kayu jati — tanpa jok atau pakai jok busa, polos hingga ukiran Jepara.',
    // Tinggi dudukan (panjang kaki) & tinggi sandaran (dari dudukan ke puncak sandaran) diatur terpisah.
    dims: [
      ['w', 'Lebar Dudukan', 44, 80, 54],
      ['sh', 'Tinggi Dudukan', 38, 60, 45],
      ['bh', 'Tinggi Sandaran', 30, 75, 50],
    ],
    presets: [
      {
        name: 'Kursi Makan Minimalis',
        dims: { w: 48, sh: 45, bh: 47 },
        opts: { sandaran: 'Jeruji', ukiran: 'Polos', bantalan: 'Pakai Jok', warnaKain: 'krem', armrest: false },
      },
      {
        name: 'Kursi Tamu Ukir Jepara',
        dims: { w: 64, sh: 44, bh: 64 },
        opts: { sandaran: 'Panel Solid', ukiran: 'Ukiran Jepara', bantalan: 'Pakai Jok', warnaKain: 'cokelat', armrest: true },
      },
      {
        name: 'Kursi Teras Kayu Polos',
        dims: { w: 56, sh: 42, bh: 52 },
        opts: { sandaran: 'Anyaman Rotan', ukiran: 'Polos', bantalan: 'Tanpa Jok', warnaKain: 'krem', armrest: true },
      },
    ],
    opts: [
      { key: 'sandaran', label: 'Model Sandaran', kind: 'choice', choices: ['Jeruji', 'Panel Solid', 'Anyaman Rotan'], def: 'Jeruji' },
      { key: 'ukiran', label: 'Gaya Ukiran', kind: 'choice', choices: ['Polos', 'Ukiran Jepara'], def: 'Polos' },
      { key: 'bantalan', label: 'Bantalan / Jok Busa', kind: 'choice', choices: ['Tanpa Jok', 'Pakai Jok'], def: 'Pakai Jok' },
      { key: 'warnaKain', label: 'Warna Kain Jok', kind: 'swatch', choices: CUSHION_COLORS, def: 'krem', showIf: (o) => o.bantalan === 'Pakai Jok' },
      { key: 'armrest', label: 'Pakai sandaran tangan (Armrest)', kind: 'toggle', def: false },
    ],
  },

  sofa: {
    label: 'Sofa',
    name: 'Sofa Jati Satuan',
    group: 'Satuan (1 Unit)',
    tagline: 'Sofa bangku panjang rangka jati solid dengan bantalan busa tebal (2–3 dudukan).',
    // Sama seperti kursi: tinggi dudukan (panjang kaki) & tinggi sandaran (dari dudukan) terpisah.
    dims: [
      ['w', 'Panjang Sofa', 120, 240, 175],
      ['d', 'Kedalaman', 65, 95, 78],
      ['sh', 'Tinggi Dudukan', 38, 55, 45],
      ['bh', 'Tinggi Sandaran', 35, 70, 45],
    ],
    presets: [
      {
        name: 'Sofa 2 Dudukan Minimalis',
        dims: { w: 140, d: 76, sh: 44, bh: 42 },
        opts: { dudukan: '2 Dudukan', ukiran: 'Polos', warnaKain: 'sage', armrest: true },
      },
      {
        name: 'Sofa 3 Dudukan Modern',
        dims: { w: 185, d: 80, sh: 45, bh: 45 },
        opts: { dudukan: '3 Dudukan', ukiran: 'Polos', warnaKain: 'krem', armrest: true },
      },
      {
        name: 'Sofa Ukir Jepara Klasik',
        dims: { w: 195, d: 82, sh: 46, bh: 59 },
        opts: { dudukan: '3 Dudukan', ukiran: 'Ukiran Jepara', warnaKain: 'cokelat', armrest: true },
      },
    ],
    opts: [
      { key: 'dudukan', label: 'Kapasitas Dudukan', kind: 'choice', choices: ['2 Dudukan', '3 Dudukan'], def: '3 Dudukan' },
      { key: 'ukiran', label: 'Gaya Ukiran Rangka', kind: 'choice', choices: ['Polos', 'Ukiran Jepara'], def: 'Polos' },
      { key: 'warnaKain', label: 'Warna Kain Busa', kind: 'swatch', choices: CUSHION_COLORS, def: 'krem' },
      { key: 'armrest', label: 'Pakai sandaran tangan (Armrest)', kind: 'toggle', def: true },
    ],
  },

  meja: {
    label: 'Meja',
    name: 'Meja Jati Satuan',
    group: 'Satuan (1 Unit)',
    tagline: 'Meja satuan jati solid — bisa untuk meja makan, meja tamu, meja belajar/kerja, hingga meja rias.',
    dims: [
      ['w', 'Panjang', 80, 260, 150],
      ['d', 'Lebar', 45, 110, 80],
      ['h', 'Tinggi', 35, 95, 75],
    ],
    presets: [
      {
        name: 'Meja Tamu Ukir Kaca (Rendah)',
        dims: { w: 120, d: 62, h: 44 },
        opts: { versi: 'Meja Tamu', kaki: 'Ukir Klasik', ukiran: 'Ukiran Jepara', laci: 'Tanpa Laci', rakBawah: true },
      },
      {
        name: 'Meja Rias Minimalis + Rak',
        dims: { w: 105, d: 48, h: 75 },
        opts: { versi: 'Meja Rias', kaki: 'Minimalis Kotak', ukiran: 'Polos', laci: '2 Laci', rakBawah: false },
      },
      {
        name: 'Meja Rias Ukir Jepara + Rak',
        dims: { w: 115, d: 48, h: 76 },
        opts: { versi: 'Meja Rias', kaki: 'Ukir Klasik', ukiran: 'Ukiran Jepara', laci: '2 Laci', rakBawah: false },
      },
      {
        name: 'Meja Belajar / Kerja',
        dims: { w: 130, d: 65, h: 75 },
        opts: { versi: 'Meja Belajar / Kerja', kaki: 'Minimalis Kotak', ukiran: 'Polos', laci: '2 Laci', rakBawah: false },
      },
      {
        name: 'Meja Makan Satuan',
        dims: { w: 180, d: 90, h: 76 },
        opts: { versi: 'Meja Makan', kaki: 'Ukir Klasik', ukiran: 'Ukiran Jepara', laci: 'Tanpa Laci', rakBawah: false },
      },
    ],
    opts: [
      { key: 'versi', label: 'Jenis / Versi Meja', kind: 'choice', choices: ['Meja Makan', 'Meja Tamu', 'Meja Belajar / Kerja', 'Meja Rias'], def: 'Meja Belajar / Kerja' },
      { key: 'kaki', label: 'Model Kaki', kind: 'choice', choices: ['Minimalis Kotak', 'Ukir Klasik'], def: 'Minimalis Kotak' },
      { key: 'ukiran', label: 'Gaya Ukiran', kind: 'choice', choices: ['Polos', 'Ukiran Jepara'], def: 'Polos' },
      // Laci hanya untuk meja belajar/kerja (meja rias sudah berlaci); rak bawah hanya untuk meja tamu.
      { key: 'laci', label: 'Laci Meja', kind: 'choice', choices: ['Tanpa Laci', '2 Laci'], def: '2 Laci', showIf: (o) => o.versi === 'Meja Belajar / Kerja' },
      { key: 'rakBawah', label: 'Tambahkan rak bawah (tempat majalah & remote)', kind: 'toggle', def: false, showIf: (o) => o.versi === 'Meja Tamu' },
    ],
  },

  cermin: {
    label: 'Cermin',
    name: 'Cermin Jati',
    group: 'Satuan (1 Unit)',
    tagline: 'Cermin bingkai jati berbagai motif — bisa digantung dinding atau dipasang berdiri (standing) pakai kaki penyangga.',
    dims: [
      ['w', 'Lebar', 45, 140, 72],
      ['h', 'Tinggi', 60, 200, 165],
    ],
    presets: [
      {
        name: 'Cermin Berdiri (Standing)',
        dims: { w: 68, h: 175 },
        opts: { pemasangan: 'Berdiri (Standing)', bentuk: 'Lengkung (Arch)', ukiran: 'Polos Minimalis', led: true },
      },
      {
        name: 'Cermin Dinding Ukir Jepara',
        dims: { w: 85, h: 115 },
        opts: { pemasangan: 'Dinding', bentuk: 'Oval', ukiran: 'Ukiran Jepara', led: false },
      },
      {
        name: 'Cermin + Meja Rias',
        dims: { w: 90, h: 145 },
        opts: { pemasangan: 'Meja Rias', bentuk: 'Lengkung (Arch)', ukiran: 'Ukiran Jepara', led: true },
      },
    ],
    opts: [
      { key: 'pemasangan', label: 'Model Pemasangan', kind: 'choice', choices: ['Dinding', 'Berdiri (Standing)', 'Meja Rias'], def: 'Berdiri (Standing)' },
      { key: 'bentuk', label: 'Bentuk Bingkai', kind: 'choice', choices: ['Persegi', 'Lengkung (Arch)', 'Oval'], def: 'Lengkung (Arch)' },
      { key: 'ukiran', label: 'Motif Bingkai', kind: 'choice', choices: ['Polos Minimalis', 'Ukiran Jepara'], def: 'Ukiran Jepara' },
      { key: 'led', label: 'Lampu LED hangat di belakang cermin', kind: 'toggle', def: false },
    ],
  },

  lemari: {
    label: 'Lemari',
    name: 'Lemari Jati',
    group: 'Satuan (1 Unit)',
    tagline: 'Lemari pakaian 2–4 pintu, pintu sliding atau buka biasa, dengan opsi cermin & laci.',
    dims: [
      ['w', 'Lebar Total', 90, 260, 155],
      ['h', 'Tinggi Total', 160, 240, 205],
      ['d', 'Kedalaman', 45, 70, 58],
    ],
    presets: [
      {
        name: 'Lemari 2 Pintu Minimalis',
        dims: { w: 110, h: 200, d: 55 },
        opts: { pintu: '2', mekanisme: 'Buka Biasa', ukiran: 'Minimalis', cermin: false, laci: true },
      },
      {
        name: 'Lemari 3 Pintu Sliding',
        dims: { w: 180, h: 215, d: 60 },
        opts: { pintu: '3', mekanisme: 'Geser (Sliding)', ukiran: 'Minimalis', cermin: true, laci: false },
      },
      {
        name: 'Lemari 3 Pintu Ukir Jepara',
        dims: { w: 175, h: 220, d: 60 },
        opts: { pintu: '3', mekanisme: 'Buka Biasa', ukiran: 'Ukiran Jepara', cermin: true, laci: true },
      },
    ],
    opts: [
      { key: 'pintu', label: 'Jumlah Pintu', kind: 'choice', choices: ['2', '3', '4'], def: '3', suffix: ' Pintu' },
      { key: 'mekanisme', label: 'Tipe Pintu', kind: 'choice', choices: ['Buka Biasa', 'Geser (Sliding)'], def: 'Buka Biasa' },
      { key: 'ukiran', label: 'Gaya & Ukiran', kind: 'choice', choices: ['Minimalis', 'Ukiran Jepara'], def: 'Minimalis' },
      { key: 'cermin', label: 'Pasang cermin di pintu tengah', kind: 'toggle', def: true },
      { key: 'laci', label: 'Tambahkan laci di bagian bawah', kind: 'toggle', def: true },
    ],
  },

  kamar: {
    label: 'Tempat Tidur',
    name: 'Tempat Tidur / Dipan Jati',
    group: 'Satuan (1 Unit)',
    tagline: 'Ranjang / dipan kayu jati solid satuan. Untuk ranjang + nakas, lemari, atau meja rias, pilih Kamar Set.',
    dims: [],
    presets: [
      {
        name: 'Dipan Queen Minimalis (160)',
        dims: {},
        opts: { kasur: '160', headboard: 'Minimalis', laciDipan: false },
      },
      {
        name: 'Dipan King Ukir Jepara (180)',
        dims: {},
        opts: { kasur: '180', headboard: 'Ukiran Jepara', laciDipan: true },
      },
      {
        name: 'Dipan Busa Jok + Laci',
        dims: {},
        opts: { kasur: '160', headboard: 'Busa Jok', laciDipan: true },
      },
    ],
    opts: [
      // section 'ukuran': ditampilkan di langkah Warna & Ukuran (bagian Ukuran), bukan di Detail Desain.
      { key: 'kasur', label: 'Ukuran Kasur', kind: 'choice', choices: ['120', '160', '180', '200'], def: '160', suffix: ' × 200 cm', section: 'ukuran' },
      { key: 'headboard', label: 'Gaya Kepala Ranjang', kind: 'choice', choices: ['Minimalis', 'Busa Jok', 'Ukiran Jepara'], def: 'Minimalis' },
      { key: 'laciDipan', label: 'Tambahkan laci penyimpanan di bawah dipan', kind: 'toggle', def: false },
    ],
  },

  mimbar: {
    label: 'Podium / Mimbar',
    name: 'Podium / Mimbar Jati',
    group: 'Satuan (1 Unit)',
    tagline: 'Mimbar masjid & podium pidato kayu jati solid — model minimalis hingga ukiran Jepara kaligrafi.',
    dims: [
      ['w', 'Lebar Depan', 65, 160, 110],
      ['d', 'Kedalaman', 55, 130, 95],
      ['h', 'Tinggi Total', 110, 175, 140],
    ],
    presets: [
      {
        name: 'Mimbar Masjid Ukir Jepara',
        dims: { w: 115, d: 95, h: 145 },
        opts: { model: 'Mimbar Masjid', gaya: 'Ukiran Jepara', pijakan: true },
      },
      {
        name: 'Podium Pidato Minimalis',
        dims: { w: 72, d: 60, h: 120 },
        opts: { model: 'Podium Pidato', gaya: 'Minimalis Modern', pijakan: false },
      },
    ],
    opts: [
      { key: 'model', label: 'Jenis Unit', kind: 'choice', choices: ['Mimbar Masjid', 'Podium Pidato'], def: 'Mimbar Masjid' },
      { key: 'gaya', label: 'Gaya Pengerjaan', kind: 'choice', choices: ['Minimalis Modern', 'Klasik Profil', 'Ukiran Jepara'], def: 'Ukiran Jepara' },
      { key: 'pijakan', label: 'Tambahkan pijakan/tangga pembicara', kind: 'toggle', def: true },
    ],
  },

  /* ===================== SET (MULTI-UNIT) ===================== */
  set_tamu: {
    label: 'Ruang Tamu Set',
    name: 'Set Kursi Ruang Tamu Jati',
    group: 'Set (Paket Multi-Unit)',
    tagline: 'Paket lengkap ruang tamu dalam 1 pesanan: sofa panjang + kursi satuan + meja tamu jati.',
    dims: [],
    presets: [
      {
        name: 'Set Tamu 3-1-1 Minimalis',
        dims: {},
        opts: { formasi: '3-1-1 + Meja', ukiran: 'Polos', bantalan: 'Pakai Jok', warnaKain: 'krem' },
      },
      {
        name: 'Set Tamu 3-2-1 Ukir Jepara',
        dims: {},
        opts: { formasi: '3-2-1 + Meja', ukiran: 'Ukiran Jepara', bantalan: 'Pakai Jok', warnaKain: 'cokelat' },
      },
      {
        name: 'Set Tamu 2-1-1 Ringkas',
        dims: {},
        opts: { formasi: '2-1-1 + Meja', ukiran: 'Polos', bantalan: 'Pakai Jok', warnaKain: 'sage' },
      },
    ],
    opts: [
      { key: 'formasi', label: 'Formasi Set', kind: 'choice', choices: ['2-1-1 + Meja', '3-1-1 + Meja', '3-2-1 + Meja'], def: '3-1-1 + Meja' },
      { key: 'ukiran', label: 'Gaya Ukiran', kind: 'choice', choices: ['Polos', 'Ukiran Jepara'], def: 'Ukiran Jepara' },
      { key: 'bantalan', label: 'Bantalan / Jok Busa', kind: 'choice', choices: ['Tanpa Jok', 'Pakai Jok'], def: 'Pakai Jok' },
      { key: 'warnaKain', label: 'Warna Kain Jok', kind: 'swatch', choices: CUSHION_COLORS, def: 'krem', showIf: (o) => o.bantalan === 'Pakai Jok' },
    ],
  },

  set_makan: {
    label: 'Meja Makan Set',
    name: 'Set Meja Makan Jati',
    group: 'Set (Paket Multi-Unit)',
    tagline: 'Paket meja makan + kursi makan senada (pilihan 4, 6, atau 8 kursi) dari kayu jati solid.',
    dims: [],
    presets: [
      {
        name: 'Set Makan 4 Kursi Minimalis',
        dims: {},
        opts: { jumlahKursi: '4', ukiran: 'Polos', bantalan: 'Pakai Jok', warnaKain: 'krem' },
      },
      {
        name: 'Set Makan 6 Kursi Ukir Jepara',
        dims: {},
        opts: { jumlahKursi: '6', ukiran: 'Ukiran Jepara', bantalan: 'Pakai Jok', warnaKain: 'cokelat' },
      },
      {
        name: 'Set Makan 8 Kursi Keluarga Besar',
        dims: {},
        opts: { jumlahKursi: '8', ukiran: 'Ukiran Jepara', bantalan: 'Pakai Jok', warnaKain: 'abu' },
      },
    ],
    opts: [
      { key: 'jumlahKursi', label: 'Jumlah Kursi', kind: 'choice', choices: ['4', '6', '8'], def: '6', suffix: ' Kursi' },
      { key: 'ukiran', label: 'Gaya & Ukiran', kind: 'choice', choices: ['Polos', 'Ukiran Jepara'], def: 'Polos' },
      { key: 'bantalan', label: 'Bantalan Kursi', kind: 'choice', choices: ['Tanpa Jok', 'Pakai Jok'], def: 'Pakai Jok' },
      { key: 'warnaKain', label: 'Warna Kain Jok', kind: 'swatch', choices: CUSHION_COLORS, def: 'krem', showIf: (o) => o.bantalan === 'Pakai Jok' },
    ],
  },

  // Kamar Set: ranjang + perabot kamar senada (nakas, lemari pakaian, meja rias) dalam satu pesanan.
  // Dirender dengan model ranjang yang sama seperti Tempat Tidur (lihat getKamarLayout).
  set_kamar: {
    label: 'Kamar Set',
    name: 'Kamar Set Jati',
    group: 'Set (Paket Multi-Unit)',
    tagline: 'Paket kamar tidur senada: ranjang jati, nakas kanan & kiri, lemari pakaian, dan meja rias sesuai pilihan.',
    dims: [],
    presets: [
      {
        name: 'Kamar Set Minimalis (Ranjang + Nakas + Lemari)',
        dims: {},
        opts: { kasur: '160', headboard: 'Minimalis', laciDipan: false, nakas: true, lemari: true, rias: false },
      },
      {
        name: 'Kamar Set Ukir Jepara Lengkap',
        dims: {},
        opts: { kasur: '180', headboard: 'Ukiran Jepara', laciDipan: true, nakas: true, lemari: true, rias: true },
      },
    ],
    opts: [
      { key: 'kasur', label: 'Ukuran Kasur', kind: 'choice', choices: ['120', '160', '180', '200'], def: '160', suffix: ' × 200 cm', section: 'ukuran' },
      { key: 'headboard', label: 'Gaya Kepala Ranjang', kind: 'choice', choices: ['Minimalis', 'Busa Jok', 'Ukiran Jepara'], def: 'Minimalis' },
      { key: 'laciDipan', label: 'Tambahkan laci penyimpanan di bawah dipan', kind: 'toggle', def: false },
      { key: 'nakas', label: 'Sertakan Nakas kanan & kiri', kind: 'toggle', def: true },
      { key: 'lemari', label: 'Sertakan Lemari Pakaian (±120 cm)', kind: 'toggle', def: true },
      { key: 'rias', label: 'Sertakan Meja Rias (±90 cm)', kind: 'toggle', def: false },
    ],
  },

  /* ===================== INTERIOR & BEBAS REQUEST ===================== */
  kitchen: {
    label: 'Kitchen Set',
    name: 'Kitchen Set Jati',
    group: 'Interior & Bebas Request',
    tagline: 'Kitchen set kayu jati solid tahan lembap — model lurus, sudut L, hingga huruf U.',
    // Elemen ke-6 (opsional): showIf — slider hanya tampil bila syaratnya terpenuhi.
    // Tinggi keseluruhan hanya berarti bila ada kabinet gantung atas.
    dims: [
      ['w', 'Panjang Total', 350, 450, 360],
      ['h', 'Tinggi Keseluruhan', 200, 260, 225, (o) => Boolean(o.kabinetAtas)],
      ['d', 'Kedalaman Meja', 65, 75, 65],
    ],
    presets: [
      {
        name: 'Kitchen Set Lurus 3,6 m',
        dims: { w: 360, h: 220, d: 65 },
        opts: { bentuk: 'Lurus (I)', kabinetAtas: true, gaya: 'Minimalis Modern' },
      },
      {
        name: 'Kitchen Set Sudut (L)',
        dims: { w: 380, h: 235, d: 65 },
        opts: { bentuk: 'Sudut (L)', kabinetAtas: true, gaya: 'Klasik Profil' },
      },
      {
        name: 'Kitchen Set Ukir Klasik',
        dims: { w: 400, h: 240, d: 68 },
        opts: { bentuk: 'Sudut (L)', kabinetAtas: true, gaya: 'Ukiran Jepara' },
      },
    ],
    opts: [
      { key: 'bentuk', label: 'Tata Letak Dapur', kind: 'choice', choices: ['Lurus (I)', 'Sudut (L)', 'Huruf U'], def: 'Lurus (I)' },
      { key: 'gaya', label: 'Gaya Pintu Kabinet', kind: 'choice', choices: ['Minimalis Modern', 'Klasik Profil', 'Ukiran Jepara'], def: 'Minimalis Modern' },
      { key: 'kabinetAtas', label: 'Sertakan kabinet gantung atas', kind: 'toggle', def: true },
    ],
  },

  buffet: {
    label: 'Buffet & Rak TV',
    name: 'Buffet / Backdrop TV Jati',
    group: 'Interior & Bebas Request',
    tagline: 'Meja TV minimalis, backdrop dinding ruang keluarga, hingga buffet pajangan.',
    dims: [
      ['w', 'Panjang Buffet', 120, 300, 180],
      ['h', 'Tinggi Total', 50, 210, 68],
      ['d', 'Kedalaman', 38, 60, 45],
    ],
    presets: [
      {
        name: 'Meja TV Minimalis 180 cm',
        dims: { w: 180, h: 60, d: 45 },
        opts: { model: 'Buffet TV Rendah', ukiran: 'Minimalis', rakPajang: false },
      },
      {
        name: 'Backdrop TV + Kisi Jati',
        dims: { w: 240, h: 200, d: 45 },
        opts: { model: 'Backdrop TV + Rak', ukiran: 'Minimalis', rakPajang: true },
      },
      {
        name: 'Buffet Ukir Jepara Klasik',
        dims: { w: 200, h: 85, d: 50 },
        opts: { model: 'Buffet TV Rendah', ukiran: 'Ukiran Jepara', rakPajang: false },
      },
    ],
    opts: [
      { key: 'model', label: 'Model Buffet', kind: 'choice', choices: ['Buffet TV Rendah', 'Backdrop TV + Rak'], def: 'Buffet TV Rendah' },
      { key: 'ukiran', label: 'Gaya & Ukiran', kind: 'choice', choices: ['Minimalis', 'Ukiran Jepara'], def: 'Minimalis' },
      { key: 'rakPajang', label: 'Tambahkan rak pajangan samping', kind: 'toggle', def: false },
    ],
  },

  partisi: {
    label: 'Pintu',
    name: 'Pintu Jati',
    group: 'Interior & Bebas Request',
    tagline: 'Pintu utama rumah kupu tarung atau pintu kamar, lengkap dengan kusen jati.',
    dims: [
      ['w', 'Lebar Total', 80, 320, 160],
      ['h', 'Tinggi Total', 200, 280, 225],
    ],
    presets: [
      {
        name: 'Pintu Utama 2 Daun Ukir',
        dims: { w: 160, h: 225 },
        opts: { model: 'Pintu 2 Daun', ukiran: 'Ukiran Jepara' },
      },
      {
        name: 'Pintu Kamar Minimalis',
        dims: { w: 90, h: 215 },
        opts: { model: 'Pintu 1 Daun', ukiran: 'Minimalis' },
      },
    ],
    opts: [
      // Partisi penyekat & kisi-kisi tidak lagi ditawarkan (pesanan lama tetap digambar seperti dulu).
      { key: 'model', label: 'Jenis Pintu', kind: 'choice', choices: ['Pintu 2 Daun', 'Pintu 1 Daun'], def: 'Pintu 2 Daun' },
      { key: 'ukiran', label: 'Gaya & Ukiran', kind: 'choice', choices: ['Minimalis', 'Ukiran Jepara'], def: 'Ukiran Jepara' },
    ],
  },

  lainnya: {
    label: 'Bebas Request',
    name: 'Custom Khusus (Apa Saja)',
    group: 'Interior & Bebas Request',
    tagline: 'Gazebo, meja kafe/kasir, rak buku, dipan tingkat, tangga jati, atau model apa saja — pratinjau otomatis menyesuaikan!',
    dims: [
      ['w', 'Panjang / Lebar', 45, 450, 180],
      ['d', 'Kedalaman', 35, 300, 68],
      ['h', 'Tinggi', 50, 320, 110],
    ],
    presets: [
      {
        name: 'Meja Kasir / Bar Kafe',
        dims: { w: 200, d: 50, h: 120 },
        opts: { jenisBebas: 'Meja Kasir / Bar Kafe' },
      },
      {
        name: 'Gazebo Taman Jati',
        dims: { w: 320, d: 320, h: 320 },
        opts: { jenisBebas: 'Gazebo Taman Kayu Jati' },
      },
      {
        name: 'Rak Buku / Display Tinggi',
        dims: { w: 140, d: 42, h: 205 },
        opts: { jenisBebas: 'Rak Buku & Display Jati' },
      },
      {
        name: 'Dipan Tingkat Jati',
        dims: { w: 205, d: 120, h: 210 },
        opts: { jenisBebas: 'Dipan Tingkat / Ranjang Susun Jati' },
      },
      {
        name: 'Tangga & Railing Jati',
        dims: { w: 200, d: 120, h: 160 },
        opts: { jenisBebas: 'Tangga & Railing Kayu Jati' },
      },
    ],
    opts: [
      {
        key: 'jenisBebas',
        label: 'Nama furnitur yang ingin dibuat',
        kind: 'text',
        placeholder: 'Contoh: Gazebo 2x2m, Meja Kasir Kafe, Rak Buku, Dipan Tingkat, Tangga Jati...',
        def: 'Meja Kasir / Bar Kafe',
      },
    ],
  },
  sketsa: {
  label: 'Kirim Sketsa',
  name: 'Custom Bebas (Kirim Sketsa)',
  group: 'Interior & Bebas Request',
  tagline: 'Punya desain unik di luar daftar? Tanpa pratinjau 2D/3D — cukup tuliskan nama furnitur, perkiraan ukuran, lalu unggah foto/sketsa contoh di Langkah 3.',
  dims: [
    ['w', 'Perkiraan Panjang / Lebar', 30, 500, 120],
    ['d', 'Perkiraan Kedalaman', 25, 300, 60],
    ['h', 'Perkiraan Tinggi', 30, 350, 100],
  ],
  presets: [],
  opts: [
    {
      key: 'jenisBebas',
      label: 'Nama / deskripsi furnitur yang ingin dibuat',
      kind: 'text',
      placeholder: 'Contoh: Ayunan Taman Jati, Meja Resepsionis Lengkung, Rak Sepatu Khusus...',
      def: '',
    },
  ],
},
};

export const CUSTOM_TYPE_KEYS = Object.keys(TYPES);

export const CUSTOM_CATEGORIES = [
  'Semua',
  ...CUSTOM_TYPE_KEYS.map((k) => TYPES[k].label),
];

// Tinggi meja dapur (kabinet bawah) kitchen set.
export const KITCHEN_COUNTER_CM = 85;

// Pilihan meja yang berlaku sesuai jenisnya (pilihan yang disembunyikan tetap tersimpan di state):
// meja makan & tamu tanpa laci, meja rias selalu berlaci, laci bebas dipilih untuk meja belajar/kerja,
// dan rak bawah hanya untuk meja tamu.
export const effectiveTableOpts = (opts = {}) => {
  const versi = opts.versi || 'Meja Belajar / Kerja';
  let laci = 'Tanpa Laci';
  if (versi === 'Meja Rias') laci = '2 Laci';
  else if (versi === 'Meja Belajar / Kerja') laci = opts.laci || '2 Laci';
  return { ...opts, versi, laci, rakBawah: versi === 'Meja Tamu' ? Boolean(opts.rakBawah) : false };
};

// Tinggi kursi: tinggi dudukan + tinggi sandaran. Pesanan lama hanya menyimpan tinggi total (h);
// untuk itu dudukan dianggap 45 cm dan sisanya sandaran.
// Dipakai juga untuk sofa (defaultTotal 90 cm).
export const chairHeights = (dims = {}, defaultTotal = 96) => {
  const sh = Number(dims.sh) || 45;
  const bh = Number(dims.bh) || Math.max(30, (Number(dims.h) || defaultTotal) - sh);
  return { sh, bh, total: sh + bh };
};

// Gazebo (permintaan bebas berisi gazebo/saung/pendopo/bale) punya batas ukuran sendiri:
// panjang & lebar minimal 3 m, tinggi total (lantai sampai puncak atap) 2,8–4,5 m.
const GAZEBO_DIMS = [
  ['w', 'Panjang', 300, 600, 320],
  ['d', 'Lebar', 300, 600, 320],
  ['h', 'Tinggi Total', 280, 450, 320],
];
const RAK_BUKU_DIMS = [
  ['w', 'Panjang', 45, 300, 140],
  ['d', 'Kedalaman', 35, 70, 42],
  ['h', 'Tinggi', 200, 250, 205],
];
const KASIR_DIMS = [
  ['w', 'Panjang', 100, 450, 200],
  ['d', 'Kedalaman', 35, 50, 50],
  ['h', 'Tinggi', 120, 135, 120],
];
const DIPAN_TINGKAT_DIMS = [
  ['w', 'Panjang', 150, 220, 205],
  ['d', 'Kedalaman', 120, 150, 120],
  ['h', 'Tinggi', 200, 250, 210],
];
const TANGGA_DIMS = [
  ['w', 'Panjang', 150, 220, 200],
  ['d', 'Lebar', 100, 150, 120],
  ['h', 'Tinggi', 130, 200, 160],
];
export const isGazeboRequest = (opts) => /(gazebo|saung|pendopo|bale)/i.test(String(opts?.jenisBebas || ''));
// Daftar slider ukuran yang berlaku untuk jenis & pilihan saat ini.
const isDipanTingkatRequest = (opts) => /(tingkat|susun|bunk|ranjang\s?anak)/i.test(String(opts?.jenisBebas || ''));
const isTanggaRequest = (opts) => /(tangga|railing|undak)/i.test(String(opts?.jenisBebas || ''));
const isKasirRequest = (opts) => /(kasir|bar|kafe|cafe|kopi|resepsionis|counter|resepsi)/i.test(String(opts?.jenisBebas || ''));
const isRakBukuRequest = (opts) => /(rak buku|buku|display|perpustakaan)/i.test(String(opts?.jenisBebas || ''));
export const dimsFor = (type, opts) => {
  if (type === 'lainnya' && isGazeboRequest(opts)) return GAZEBO_DIMS;
  if (type === 'lainnya' && isDipanTingkatRequest(opts)) return DIPAN_TINGKAT_DIMS;
  if (type === 'lainnya' && isRakBukuRequest(opts)) return RAK_BUKU_DIMS;
  if (type === 'lainnya' && isKasirRequest(opts)) return KASIR_DIMS;
  if (type === 'lainnya' && isTanggaRequest(opts)) return TANGGA_DIMS;
  return TYPES[type]?.dims || [];
};
// Sesuaikan ukuran ke batas slider yang berlaku (mis. setelah permintaan berubah jadi gazebo).
export const clampDims = (ranges, dims) => {
  const next = { ...dims };
  ranges.forEach(([k, , min, max, def]) => {
    const v = Number(next[k]);
    next[k] = Number.isFinite(v) && next[k] !== '' ? Math.min(max, Math.max(min, v)) : def;
  });
  return next;
};

export const defaultsFor = (type) => {
  const opts = Object.fromEntries((TYPES[type]?.opts || []).map((o) => [o.key, o.def]));
  const dims = Object.fromEntries((TYPES[type]?.dims || []).map(([k, , , , def]) => [k, def]));
  // Ukuran awal ikut batas khusus permintaan bawaan (mis. Meja Kasir pada Bebas Request).
  return { dims: type === 'lainnya' ? clampDims(dimsFor(type, opts), dims) : dims, opts };
};

export function getKamarLayout(opts) {
  const bw = Number(opts?.kasur || 160);
  const headH = opts?.headboard === 'Ukiran Jepara' ? 132 : 114;
  const items = [];
  if (opts?.rias) items.push({ k: 'rias', label: 'Rias', w: 90, h: 155 });
  if (opts?.nakas) items.push({ k: 'nakas', label: 'Nakas', w: 45, h: 54 });
  items.push({ k: 'bed', label: 'Ranjang', w: bw + 14, h: headH });
  if (opts?.nakas) items.push({ k: 'nakas', label: 'Nakas', w: 45, h: 54 });
  if (opts?.lemari) items.push({ k: 'lemari', label: 'Lemari', w: 120, h: 195 });
  const gap = 8;
  const totalWidth = items.reduce((sum, it) => sum + it.w, 0) + gap * Math.max(0, items.length - 1);
  const maxHeight = Math.max(...items.map((it) => it.h));
  return { bw, headH, items, gap, totalWidth, maxHeight };
}

export function getKoyoDesignTip({ type, dims, opts, finish }) {
  const finName = FINISHES.find((f) => f.key === finish)?.label ?? 'Natural Jati';

  if (type === 'kursi') {
    return opts.ukiran === 'Ukiran Jepara'
      ? `Kursi satuan ukiran Jepara warna ${finName} cocok untuk ruang tamu maupun kursi makan berkelas!`
      : `Kursi satuan model ${String(opts.sandaran || '').toLowerCase()}${opts.bantalan === 'Pakai Jok' ? ' dengan jok busa empuk' : ' tanpa jok (full kayu jati)'} — klik Tampak 3D untuk cek posisi duduk!`;
  }
  if (type === 'sofa') {
    return `Sofa panjang ${dims.w} cm (${opts.dudukan}) dengan rangka jati solid dan busa tebal — pas buat santai keluarga. Coba klik tombol Duduk di Tampak 3D untuk melihat skalanya!`;
  }
  if (type === 'meja') {
    if (opts.versi === 'Meja Tamu') {
      return `Meja Tamu rendah (${dims.w} × ${dims.d} cm, tinggi ${dims.h} cm di bawah paha) dengan top bingkai kaca${opts.ukiran === 'Ukiran Jepara' ? ' + panel ukiran Jepara' : ''}${opts.rakBawah ? ' & rak bawah untuk majalah' : ''}.`;
    }
    if (opts.versi === 'Meja Rias') {
      return `Meja Rias jati lengkap dengan cermin persegi, rak kosmetik samping, bangku kolong, dan ${opts.ukiran === 'Ukiran Jepara' ? 'kabinet ukir Jepara' : 'laci susun minimalis'} warna ${finName} — klik laci & pintunya di Tampak 3D!`;
    }
    if (opts.versi === 'Meja Belajar / Kerja') {
      return `Meja Kerja / Belajar (${dims.w} × ${dims.d} cm) sudah lengkap dengan papan belakang & rak monitor agar meja tetap rapi saat bekerja.`;
    }
    return `Meja Makan solid (${dims.w} × ${dims.d} cm) dengan palang penguat bawah — kokoh untuk kumpul keluarga besar!`;
  }
  if (type === 'cermin') {
    return opts.pemasangan === 'Berdiri (Standing)'
      ? `Cermin berdiri (standing) dengan penyangga belakang praktis dipindah tanpa bor tembok — cocok cek tinggi badan di Tampak 3D!`
      : `Cermin ${String(opts.bentuk || '').toLowerCase()} warna ${finName}${opts.led ? ' + lampu LED hangat' : ''} bikin ruangan terasa lebih lega dan mewah.`;
  }
  if (type === 'lemari') {
    return opts.mekanisme === 'Geser (Sliding)'
      ? `Pintu geser (sliding) hemat tempat buat kamar yang ringkas! Klik tab "Tata Dalam" untuk cek sekatnya.`
      : `Lemari ${opts.pintu} pintu lebar ${dims.w} cm ini lega buat baju gantung & lipat.`;
  }
  if (type === 'mimbar') {
    return `${opts.model || 'Mimbar'} jati solid tinggi ${dims.h} cm — pas proporsinya untuk pembicara berdiri. Bisa tambah kaligrafi sesuai permintaan!`;
  }
  if (type === 'set_tamu') {
    return `Ruang Tamu Set (${opts.formasi}) sudah termasuk sofa panjang, kursi satuan, dan meja tamu senada warna ${finName} dalam satu pesanan!`;
  }
  if (type === 'set_makan') {
    return `Meja Makan Set ${opts.jumlahKursi} kursi dari jati solid warna ${finName} — kompak satu gaya antara meja dan seluruh kursinya!`;
  }
  if (type === 'kitchen') {
    return `Kitchen set jati solid sepanjang ${dims.w} cm (${opts.bentuk}) tahan rayap & lembap bertahun-tahun!`;
  }
  if (type === 'buffet') {
    return `Buffet panjang ${dims.w} cm warna ${finName} bikin ruang keluarga makin rapi dan berkelas.`;
  }
  if (type === 'partisi') {
    return `${opts.model} jati solid warna ${finName} kuat dan memberi kesan megah di rumah.`;
  }
  if (type === 'sketsa') {
  const nama = (opts.jenisBebas || 'desain khususmu').trim();
  return `Siap! Untuk ${nama}, cukup unggah foto contoh atau sketsa tangan di Langkah 3 agar Pak Nanang bisa langsung hitung detail & harganya.`;
}
  if (type === 'lainnya') {
    const nama = (opts.jenisBebas || 'furnitur khususmu').trim();
    return `Apa pun modelnya—termasuk ${nama}—bisa kami kerjakan dari kayu jati solid! Lampirkan foto contoh agar Pak Nanang bisa hitung detailnya.`;
  }
  const labelKasur = { '120': 'Single', '160': 'Queen', '180': 'King', '200': 'Super King' }[opts.kasur] || '';
  const { totalWidth, items } = getKamarLayout(opts);
  return items.length > 1
    ? `${type === 'set_kamar' ? 'Kamar Set' : 'Tempat tidur'} ${labelKasur} + unit pilihanmu memiliki bentang ±${totalWidth} cm.`
    : `Tempat tidur / dipan satuan ${labelKasur} (kasur ${opts.kasur}×200 cm) warna ${finName} — kokoh dari jati solid!`;
}

export function describeSpec({ type, dims, opts, finish, sheen = 'doff' }) {
  const t = TYPES[type] || TYPES.meja;
  const finObj = FINISHES.find((f) => f.key === finish);
  const sheenObj = SHEENS.find((s) => s.key === sheen);
  const fin = `${finObj?.label ?? finish} (${sheenObj?.label ?? sheen})`;

  let size = '';
  if (type === 'meja' || type === 'sofa' || type === 'mimbar' || type === 'lainnya' || type === 'sketsa') {
  size = `P ${dims.w} × L ${dims.d} × T ${dims.h} cm`;
}
  if (type === 'sofa') {
    const { sh, total } = chairHeights(dims, 90);
    size = `P ${dims.w} × L ${dims.d} × T ${total} cm (dudukan ${sh} cm)`;
  } else if (type === 'meja' || type === 'mimbar' || type === 'lainnya') {
    size = `P ${dims.w} × L ${dims.d} × T ${dims.h} cm`;
  } else if (type === 'kitchen') {
    // tanpa kabinet gantung, tingginya = tinggi meja dapur (85 cm)
    size = `P ${dims.w} × T ${opts.kabinetAtas ? dims.h : KITCHEN_COUNTER_CM} × D ${dims.d} cm`;
  } else if (type === 'buffet') {
    size = `P ${dims.w} × T ${dims.h} × D ${dims.d} cm`;
  } else if (type === 'kursi') {
    const { sh, total } = chairHeights(dims);
    size = `L ${dims.w} × T ${total} cm (dudukan ${sh} cm)`;
  } else if (type === 'cermin' || type === 'partisi') {
    size = `L ${dims.w} × T ${dims.h} cm`;
  } else if (type === 'lemari') {
    size = `L ${dims.w} × T ${dims.h} × D ${dims.d} cm`;
  } else if (type === 'set_tamu') {
    size = `Formasi ${opts.formasi || '3-1-1 + Meja'}`;
  } else if (type === 'set_makan') {
    const kursiN = Number(opts.jumlahKursi || 6);
    const tblW = kursiN >= 8 ? 220 : kursiN >= 6 ? 180 : 135;
    size = `Meja ${tblW}×90 cm + ${kursiN} Kursi`;
  } else {
    const { totalWidth, items } = getKamarLayout(opts);
    size =
      items.length > 1
        ? `Kasur ${opts.kasur} × 200 cm · Total bentang ±${totalWidth} cm`
        : `Kasur ${opts.kasur} × 200 cm (rangka ±${totalWidth} × 210 cm)`;
  }

  const picks = [];
  t.opts.forEach((o) => {
    if (o.showIf && !o.showIf(opts)) return;
    if (o.kind === 'toggle') {
      if (opts[o.key]) {
        picks.push(
          o.label
            .replace(/^Opsional:\s*Tambah\s+/i, '')
            .replace(/^Sertakan\s+/i, '')
            .replace(/^Tambahkan\s+/i, '')
            .replace(/^Pakai\s+/i, '')
            .replace(/^Pasang\s+/i, ''),
        );
      }
    } else if (o.kind === 'swatch') {
      const sw = o.choices.find((c) => c.key === opts[o.key]);
      if (sw) picks.push(`Jok warna ${sw.label}`);
    } else if (o.kind === 'text') {
      if (opts[o.key]) picks.push(`${opts[o.key]}`);
    } else if (o.key !== 'kasur') {
      picks.push(`${o.label}: ${opts[o.key]}${o.suffix ?? ''}`);
    }
  });

  let title = t.name;
  if ((type === 'lainnya' || type === 'sketsa') && opts.jenisBebas?.trim()) title = opts.jenisBebas.trim();
  if (type === 'lainnya' && opts.jenisBebas?.trim()) title = opts.jenisBebas.trim();
  else if (type === 'meja' && opts.versi) title = `${opts.versi} Jati`;
  else if (type === 'mimbar' && opts.model) title = `${opts.model} Jati`;

  return {
    title,
    categoryLabel: t.label,
    size,
    finish: fin,
    options: picks.length ? picks.join(' · ') : 'Standar',
    detailsList: picks,
  };
}

export const minDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + MIN_DAYS);
  return d.toISOString().slice(0, 10);
};