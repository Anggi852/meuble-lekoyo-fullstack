// Ikon kategori: satu set garis di grid 24×24 yang sama, tebal garis sama (1,5),
// dan isi tiap ikon menempati area yang setara agar terlihat seragam berdampingan.
const CATEGORY_ICON_PATHS = [
  [(k) => k === 'semua', (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" />
    </>
  )],
  [(k) => k.includes('kasir'), (
    <>
      <path d="M2.5 9.5h19" />
      <rect x="3.5" y="9.5" width="17" height="10.5" rx="0.5" />
      <path d="M14 9.5V5h5v4.5M7 13.5h4" />
    </>
  )],
  [(k) => k.includes('gazebo'), (
    <>
      <path d="M2.5 10L12 4l9.5 6z" />
      <path d="M5 10v10M19 10v10M3 20h18M5 15.5h14" />
    </>
  )],
  [(k) => k.includes('rak buku'), (
    <>
      <rect x="5" y="3" width="14" height="18" rx="0.5" />
      <path d="M5 9h14M5 15h14M8 4.5V9M10 4.5V9M13 10.5V15M15.5 10.5V15" />
    </>
  )],
  [(k) => k.includes('dipan'), (
    <>
      <path d="M4 3.5V21M20 3.5V21M4 8h16M4 16h16" />
      <path d="M4 6h16M4 14h16" />
    </>
  )],
  [(k) => k.includes('tangga'), (
    <>
      <path d="M3 20.5h4.5v-4h4v-4h4v-4h5" />
      <path d="M5 15L18 4M18 4v3.5" />
    </>
  )],
  [(k) => k.includes('set meja') || k.includes('teras'), (
    <>
      <path d="M8 11h8M12 11v9M9.5 20h5" />
      <path d="M3.5 7v13M3.5 15H7v5" />
      <path d="M20.5 7v13M20.5 15H17v5" />
    </>
  )],
  [(k) => k.includes('meja makan'), (
    <>
      <path d="M7 10.5h10M8.5 10.5V20M15.5 10.5V20" />
      <path d="M3.5 7v13M3.5 15H6v5" />
      <path d="M20.5 7v13M20.5 15H18v5" />
    </>
  )],
  [(k) => k.includes('meja'), (
    <>
      <rect x="3" y="7" width="18" height="3" rx="0.5" />
      <path d="M5 10v10M19 10v10" />
      <path d="M12 10v4.5h5V10M13.75 12.25h1.5" />
    </>
  )],
  [(k) => k.includes('lemari'), (
    <>
      <rect x="5" y="3" width="14" height="16" rx="1" />
      <path d="M12 3v16M10 10v2.5M14 10v2.5M7 19v2M17 19v2" />
    </>
  )],
  [(k) => k.includes('cermin') || k.includes('rias'), (
    <>
      <rect x="7" y="3" width="10" height="14" rx="5" />
      <path d="M10 8.5l2-2M10 12l4-4" />
      <path d="M12 17v3M8 20.5h8" />
    </>
  )],
  [(k) => k.includes('tempat tidur') || k.includes('dipan') || k.includes('kamar'), (
    <>
      <path d="M3.5 6v14M20.5 11v9" />
      <path d="M3.5 12h17v4.5h-17" />
      <rect x="6" y="8.5" width="5" height="3.5" rx="1" />
    </>
  )],
  [(k) => k.includes('pintu'), (
    <>
      <rect x="6" y="3" width="12" height="18" rx="0.5" />
      <rect x="8.5" y="5.5" width="7" height="5" />
      <rect x="8.5" y="13" width="7" height="5.5" />
      <circle cx="16.4" cy="11.8" r="0.5" fill="currentColor" />
    </>
  )],
  [(k) => k.includes('sketsel') || k.includes('partisi'), (
    <>
      <path d="M3 6.5l6-2v15l-6-2v-11z" />
      <path d="M9 4.5l6 2v11l-6 2v-15z" />
      <path d="M15 6.5l6-2v15l-6-2v-11z" />
    </>
  )],
  [(k) => k.includes('kitchen') || k.includes('dapur'), (
    <>
      <rect x="3" y="3.5" width="18" height="5" rx="0.5" />
      <rect x="3" y="12" width="18" height="8.5" rx="0.5" />
      <path d="M9 3.5v5M15 3.5v5M12 12v8.5M10.25 15v2M13.75 15v2" />
    </>
  )],
  [(k) => k.includes('buffet') || k.includes('bufet') || k.includes('tv'), (
    <>
      <rect x="3" y="7.5" width="18" height="10" rx="0.5" />
      <path d="M9 7.5v10M15 7.5v10M9 12.5h6M6 11.5v2M18 11.5v2M5 17.5v3M19 17.5v3" />
    </>
  )],
  [(k) => k.includes('ruang tamu') || k.includes('sofa') || k.includes('kursi'), (
    <>
      <path d="M6 11V8a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 18 8v3" />
      <path d="M3 11.5a1.5 1.5 0 0 1 3 0V14h12v-2.5a1.5 1.5 0 0 1 3 0V18H3v-6.5z" />
      <path d="M5 18v2.5M19 18v2.5" />
    </>
  )],
  [(k) => k.includes('jam'), (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2" />
    </>
  )],
  [(k) => k.includes('hiasan') || k.includes('dekor') || k.includes('ukir'), (
    <>
      <path d="M9.5 3.5h5M10 3.5v3.2c-3 1.2-5 3.9-5 7.1 0 3.6 3.1 6.7 7 6.7s7-3.1 7-6.7c0-3.2-2-5.9-5-7.1V3.5" />
      <path d="M7.5 13.5c1.5-1 3-1 4.5 0s3 1 4.5 0" />
    </>
  )],
  [(k) => k.includes('bebas') || k.includes('request') || k.includes('custom'), (
    <>
      <path d="M4 20h3.5L18.5 9a2.12 2.12 0 0 0-3-3L4.5 17v3z" />
      <path d="M14 7.5l3 3M12 20h8" />
    </>
  )],
];

const CATEGORY_ICON_FALLBACK = (
  <>
    <rect x="4" y="4.5" width="16" height="15.5" rx="0.5" />
    <path d="M4 10.5h16M12 10.5V20" />
  </>
);

export default function CategoryIcon({ name, className = 'h-6 w-6' }) {
  const key = String(name || '').trim().toLowerCase();
  const match = CATEGORY_ICON_PATHS.find(([test]) => test(key));
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {match ? match[1] : CATEGORY_ICON_FALLBACK}
    </svg>
  );
}
