export const ROOM_VIEWBOX = { width: 1600, height: 900 };

export const HERO_ROOMS = [
  {
    id: 'ruang-tamu',
    label: 'Ruang Tamu',
    image: '/images/rooms/hero-ruang-tamu.jpg',
    hotspots: [
      {
        id: 'set-sofa-tamu',
        name: 'Set Kursi Sofa & Meja Tamu Ukir',
        category: 'Set Ruang Tamu',
        badge: 'Produk Utama · Ready',
        fallbackPrice: 'Hubungi untuk harga',
        targetType: 'product',
        matchKeywords: ['sofa', 'kursi tamu', 'ruang tamu'],
        polygons: [
          // Kursi tunggal kiri
          '141,389 266,423 275,522 403,540 400,711 304,770 128,763 120,662 96,432',
          // Sofa 3 dudukan
          '419,536 464,407 680,385 888,407 920,536 893,662 845,590 499,590 448,662',
          // Meja tamu kaca
          '512,585 803,585 851,630 832,761 485,761 464,630',
          // Kursi tunggal kanan
          '968,540 1088,524 1091,430 1187,392 1226,423 1200,648 1192,761 1011,770 963,707',
        ],
      },
      {
        id: 'buffet-kerawang',
        name: 'Buffet Jati 3 Pintu Motif Kerawang',
        category: 'Buffet',
        badge: 'Produk Utama · Ready',
        fallbackPrice: 'Hubungi untuk harga',
        targetType: 'product',
        matchKeywords: ['buffet', 'bufet', 'credenza'],
        polygons: [
          '1248,473 1565,497 1568,763 1448,763 1248,664',
        ],
      },
      {
        id: 'cermin-bulat-emas',
        name: 'Cermin Dinding Ukir Bulat Emas',
        category: 'Cermin',
        badge: 'Produk Utama · Ready',
        fallbackPrice: 'Hubungi untuk harga',
        targetType: 'product',
        matchKeywords: ['cermin bulat', 'cermin dinding', 'cermin emas', 'cermin'],
        polygons: [
          '1432,106 1496,162 1533,284 1507,401 1432,448 1373,401 1347,284 1376,167',
        ],
      },
    ],
  },
  {
    id: 'kamar-tidur',
    label: 'Kamar Tidur',
    image: '/images/rooms/hero-kamar-tidur.jpg',
    hotspots: [
      {
        id: 'meja-belajar-rolltop',
        name: 'Meja Belajar Roll-Top Jati Klasik',
        category: 'Meja',
        badge: 'Produk Utama · Ready',
        fallbackPrice: 'Hubungi untuk harga',
        targetType: 'product',
        matchKeywords: ['meja belajar', 'meja kerja', 'roll-top', 'rolltop'],
        polygons: [
          '35,421 323,419 406,527 410,545 400,711 336,738 304,599 253,752 173,797 35,772',
        ],
      },
      {
        id: 'tempat-tidur-ukir',
        name: 'Tempat Tidur (Dipan) Jati Ukir',
        category: 'Kamar Tidur',
        badge: 'Produk Utama · Ready',
        fallbackPrice: 'Hubungi untuk harga',
        targetType: 'product',
        matchKeywords: ['tempat tidur', 'dipan', 'ranjang'],
        polygons: [
          '426,646 440,493 515,482 525,363 541,403 658,376 774,403 789,363 800,486 806,646 774,646 774,614 458,614 458,646',
        ],
      },
      {
        id: 'lemari-4-pintu',
        name: 'Lemari Pakaian Jati 4 Pintu Ukir',
        category: 'Lemari',
        badge: 'Produk Utama · Ready',
        fallbackPrice: 'Hubungi untuk harga',
        targetType: 'product',
        matchKeywords: ['lemari 4 pintu', 'lemari pakaian', 'lemari'],
        polygons: [
          '829,272 912,268 989,225 1069,268 1149,272 1142,592 829,592',
        ],
      },
      {
        id: 'cermin-berdiri-oval',
        name: 'Cermin Berdiri Oval Jati Ukir',
        category: 'Cermin',
        badge: 'Produk Utama · Ready',
        fallbackPrice: 'Hubungi untuk harga',
        targetType: 'product',
        matchKeywords: ['cermin berdiri', 'cermin oval', 'standing mirror'],
        polygons: [
          '1197,302 1232,351 1240,405 1245,635 1190,644 1138,617 1147,405 1158,360',
        ],
      },
      {
        id: 'meja-rias-ukir',
        name: 'Meja Rias Jati Ukir + Kursi',
        category: 'Meja',
        badge: 'Produk Utama · Ready',
        fallbackPrice: 'Hubungi untuk harga',
        targetType: 'product',
        matchKeywords: ['meja rias', 'tolet'],
        polygons: [
          '1243,680 1243,518 1352,524 1360,259 1432,171 1522,221 1528,554 1574,567 1573,803 1437,806 1325,743',
        ],
      },
    ],
  },
  {
    id: 'dapur',
    label: 'Dapur & Makan',
    image: '/images/rooms/hero-dapur.jpg',
    hotspots: [
      {
        id: 'kitchen-set-custom',
        name: 'Kitchen Set Jati Custom',
        category: 'Studio Custom 3D',
        badge: 'Custom Sesuai Ukuran · ±2 Bulan',
        fallbackPrice: 'Atur ukuran di Studio Custom',
        targetType: 'custom',
        customPreset: 'kitchen-set',
        matchKeywords: [],
        polygons: [
          '459,230 1138,230 1138,376 1123,459 1139,473 1139,619 1080,590 459,590',
        ],
      },
      {
        id: 'set-meja-makan-6',
        name: 'Set Meja Makan Oval 6 Kursi Ukir',
        category: 'Meja Makan',
        badge: 'Produk Utama · Ready',
        fallbackPrice: 'Hubungi untuk harga',
        targetType: 'product',
        matchKeywords: ['meja makan', 'kursi makan'],
        polygons: [
          '195,466 277,545 394,479 528,457 659,479 707,457 872,545 954,466 968,567 947,770 819,774 733,833 597,833 515,785 336,830 314,776 189,770 173,558',
        ],
      },
      {
        id: 'sketsel-4-panel',
        name: 'Sketsel Penyekat Ruangan 4 Panel Jati',
        category: 'Sketsel',
        badge: 'Produk Utama · Ready',
        fallbackPrice: 'Hubungi untuk harga',
        targetType: 'product',
        matchKeywords: ['sketsel', 'penyekat', 'partisi'],
        polygons: [
          '1138,259 1530,173 1528,806 1571,826 1480,846 1352,794 1192,725 1112,689 1139,666',
        ],
      },
    ],
  },
  {
    id: 'balkon',
    label: 'Balkon',
    image: '/images/rooms/hero-balkon.jpg',
    hotspots: [
      {
        id: 'pintu-jati-8-panel',
        name: 'Pintu Kayu Jati Solid 8 Panel',
        category: 'Meja & Kursi Custom',
        badge: 'Produk Utama · Ready / Custom',
        fallbackPrice: 'Hubungi untuk harga',
        targetType: 'product',
        matchKeywords: ['pintu jati', 'pintu'],
        polygons: [
          '213,52 450,137 448,698 216,799',
        ],
      },
      {
        id: 'set-kursi-teras',
        name: 'Set Kursi Teras & Meja Kopi Jati',
        category: 'Kursi',
        badge: 'Produk Utama · Ready',
        fallbackPrice: 'Hubungi untuk harga',
        targetType: 'product',
        matchKeywords: ['kursi teras', 'kursi santai', 'balkon'],
        polygons: [
          // Kursi teras kiri
          '701,515 886,515 872,626 874,770 776,794 723,767 717,626',
          // Meja kopi bulat
          '902,617 992,601 1085,617 1072,653 1059,808 925,803 912,653',
          // Kursi teras kanan
          '1120,518 1320,524 1304,644 1299,794 1245,828 1117,797 1114,644',
        ],
      },
    ],
  },
];