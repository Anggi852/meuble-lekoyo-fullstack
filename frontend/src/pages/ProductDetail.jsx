import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  Heart,
  Maximize2,
  Star,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import OrderModal from '../components/OrderModal';
import ProductCard from '../components/ProductCard';
import CustomPortfolioCard from '../components/CustomPortfolioCard';
import ResponsiveImage from '../components/ResponsiveImage';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/format';
import { getProductImages } from '../utils/image';
import { WA_BASE } from '../services/whatsapp';

function normalizeCat(cat) {
  const c = String(cat || '').trim().toLowerCase();
  if (c === 'kursi' || c === 'kursi & sofa') return 'kursi';
  if (c === 'cermin' || c === 'meja rias' || c === 'cermin & rias') return 'cermin-rias';
  if (c === 'tempat tidur' || c === 'kamar set' || c === 'kamar set & dipan') return 'tempat-tidur';
  return c;
}

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    products,
    customPortfolio,
    testimonials,
    wishlist,
    toggleWishlist,
    trackView,
    soldOf,
    openKoyoWith,
    isOwner,
  } = useApp();

  const isCustomItem = String(id || '').startsWith('custom-');
  const numericId = parseInt(String(id || '').replace(/^custom-/, ''), 10);

  const customItem = isCustomItem
    ? customPortfolio.find((c) => c.id === numericId && (c.isPublished !== false || isOwner))
    : null;
  const product = !isCustomItem ? products.find((p) => p.id === numericId) : null;
  const activeItem = customItem || product;

  const [showOrder, setShowOrder] = useState(false);
  const [quickOrderCustom, setQuickOrderCustom] = useState(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const itemKey = activeItem ? `${isCustomItem ? 'c' : 'p'}-${activeItem.id}` : null;

  useEffect(() => {
    setActiveIdx(0);
    setZoomOpen(false);
  }, [itemKey]);

  useEffect(() => {
    if (!product?.id) return;
    try {
      const key = `lekoyo_viewed_${product.id}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* abaikan */
    }
    trackView(product.id);
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const rawPhotos = activeItem ? getProductImages(activeItem) : [];
  const photos =
    rawPhotos.length > 0
      ? rawPhotos
      : activeItem?.image
        ? [{ url: activeItem.image, label: 'Tampak Depan' }]
        : [];
  const photoCount = photos.length;

  useEffect(() => {
    if (!zoomOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setZoomOpen(false);
      if (photoCount > 1 && e.key === 'ArrowLeft') {
        setActiveIdx((i) => (i - 1 + photoCount) % photoCount);
      }
      if (photoCount > 1 && e.key === 'ArrowRight') {
        setActiveIdx((i) => (i + 1) % photoCount);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen, photoCount]);

  if (!activeItem) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-24 text-center">
        <p className="text-lg font-medium tracking-tight text-[#1B130D]">Produk tidak ditemukan.</p>
        <Link
          to="/catalog"
          className="mt-6 inline-flex items-center border border-[#1B130D]/20 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#1B130D] transition hover:border-[#1B130D]"
        >
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const safeIdx = Math.min(activeIdx, Math.max(0, photoCount - 1));
  const activePhoto = photos[safeIdx] || { url: activeItem.image, label: 'Tampak Depan' };

  const prevPhoto = () => setActiveIdx((i) => (i - 1 + photoCount) % photoCount);
  const nextPhoto = () => setActiveIdx((i) => (i + 1) % photoCount);

  const liked = !isCustomItem && wishlist.some((i) => i.id === product.id);
  const sold = !isCustomItem ? soldOf(product.id).total : 0;
  const isPreOrder = !isCustomItem && product.stockStatus === 'Terjual';
  const isReady = !isCustomItem && !isPreOrder;

  const productReviews = !isCustomItem
    ? (testimonials || []).filter((t) => Number(t.productId) === Number(product.id))
    : [];
  const avgRating =
    productReviews.length > 0
      ? (
          productReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) /
          productReviews.length
        ).toFixed(1)
      : null;

  const customReview =
    isCustomItem && customItem.orderId
      ? (testimonials || []).find((t) => Number(t.orderId) === Number(customItem.orderId))
      : null;
  const customFeedbackText =
    isCustomItem && customItem.showFeedback !== false
      ? customItem.customerFeedback || customReview?.text || ''
      : '';
  const customFeedbackRating = isCustomItem
    ? customItem.customerRating || customReview?.rating || null
    : null;
  const customReviewerName = isCustomItem
    ? customItem.customerName || customReview?.name || ''
    : '';

  const currentNormCat = normalizeCat(activeItem.category);
  const relatedProducts = products
    .filter(
      (p) => normalizeCat(p.category) === currentNormCat && (isCustomItem || p.id !== product.id),
    )
    .slice(0, 4);
  const relatedCustom = customPortfolio
    .filter(
      (c) =>
        c.isPublished !== false &&
        normalizeCat(c.category) === currentNormCat &&
        (!isCustomItem || c.id !== customItem.id),
    )
    .slice(0, 4);

  const specs = isCustomItem
    ? [
        ['Dimensi', customItem.size || 'Sesuai permintaan'],
        ['Finishing', customItem.finish || 'Natural Jati'],
        ['Bahan', 'Kayu Jati Solid Asli'],
        ['Estimasi Pembuatan', '±2 bulan (Pre-Order)'],
        ['Pembayaran', 'Tunai atau sistem tabung'],
        [
          'Referensi Pesanan',
          [customItem.city, customItem.year].filter(Boolean).join(' · ') || 'Jambi',
        ],
      ]
    : isReady
      ? [
          ['Bahan', product.material || 'Kayu Jati Solid'],
          ['Pengiriman', 'Antar langsung area Jambi & kirim luar daerah'],
          ['Pembayaran', 'Tunai atau sistem tabung'],
          ['Garansi', 'Perbaikan gratis selama masa garansi'],
        ]
      : [
          ['Estimasi Pembuatan', `±${product.productionTime || '2 bulan'} (dibuatkan baru)`],
          ['Bahan', product.material || 'Kayu Jati Solid'],
          ['Pengiriman', 'Area Jambi & pengiriman ke luar daerah'],
          ['Pembayaran', 'Tunai atau sistem tabung'],
          ['Garansi', 'Perbaikan gratis selama masa garansi'],
        ];

  const productWaLink = isCustomItem
    ? `${WA_BASE}?text=${encodeURIComponent(
        `Halo Pak Nanang, saya tertarik memesan model serupa karya custom:\n\n*Model:* ${customItem.name}\n*Jenis:* ${customItem.category}\n*Ukuran referensi:* ${customItem.size}\n*Finishing:* ${customItem.finish}\n\nMohon info estimasi harga dan jadwal pembuatannya (±2 bulan). Terima kasih.`,
      )}`
    : `${WA_BASE}?text=${encodeURIComponent(
        `Halo Pak Nanang, saya ingin bertanya tentang *${product.name}* (${formatRupiah(product.price)}). Apakah bisa dibantu infonya?`,
      )}`;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Navigasi halaman"
        className="flex items-center gap-2 text-xs text-[#1B130D]/50"
      >
        <Link to="/catalog" className="transition hover:text-[#1B130D]">
          Katalog
        </Link>
        {activeItem.category && (
          <>
            <span aria-hidden="true">/</span>
            <Link
              to={`/catalog?category=${encodeURIComponent(activeItem.category)}`}
              className="text-[#1B130D]/80 transition hover:text-[#1B130D]"
            >
              {activeItem.category}
            </Link>
          </>
        )}
      </nav>

      {/* ==================== KONTEN UTAMA 2 KOLOM ==================== */}
      <div className="mt-6 grid items-start gap-8 md:grid-cols-[1.08fr_0.92fr] lg:gap-14">
        {/* KOLOM KIRI: GALERI FOTO EDITORIAL */}
        <div className="md:sticky md:top-24">
          <div className="group relative overflow-hidden rounded-md bg-[#EFECE6]">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${itemKey}-${safeIdx}`}
                initial={{ opacity: 0.4 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0.4 }}
                transition={{ duration: 0.2 }}
              >
                <ResponsiveImage
                  src={activePhoto.url}
                  alt={`${activeItem.name} — ${activePhoto.label}`}
                  widths={[480, 768, 1080, 1440]}
                  sizes="(max-width: 767px) 94vw, 50vw"
                  defaultWidth={1080}
                  priority
                  onClick={() => setZoomOpen(true)}
                  className="aspect-[4/4.1] w-full cursor-zoom-in object-cover object-center"
                />
              </motion.div>
            </AnimatePresence>

            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Perbesar foto"
              className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-md bg-[#FAF6F0]/85 text-[#1B130D] backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <Maximize2 size={15} strokeWidth={1.6} />
            </button>

            {photoCount > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevPhoto}
                  aria-label="Foto sebelumnya"
                  className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md bg-[#FAF6F0]/85 text-[#1B130D] backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <ChevronLeft size={18} strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  onClick={nextPhoto}
                  aria-label="Foto berikutnya"
                  className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md bg-[#FAF6F0]/85 text-[#1B130D] backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <ChevronRight size={18} strokeWidth={1.6} />
                </button>

                <span className="pointer-events-none absolute bottom-3 right-3 rounded-sm bg-[#1B130D]/70 px-2 py-0.5 text-[11px] font-medium tabular-nums text-[#FAF6F0] backdrop-blur-sm">
                  {safeIdx + 1} / {photoCount}
                </span>
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          {photoCount > 1 && (
            <div
              className="mt-3 flex gap-2.5 overflow-x-auto pb-1"
              role="tablist"
              aria-label="Pilih sudut foto produk"
            >
              {photos.map((ph, idx) => {
                const isActive = idx === safeIdx;
                return (
                  <button
                    key={`${ph.url}-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={ph.label || `Foto ${idx + 1}`}
                    onClick={() => setActiveIdx(idx)}
                    className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-sm bg-[#EFECE6] transition sm:h-[72px] sm:w-[72px] ${
                      isActive
                        ? 'opacity-100 ring-1 ring-[#1B130D] ring-offset-2 ring-offset-[#FAF6F0]'
                        : 'opacity-55 hover:opacity-100'
                    }`}
                  >
                    <ResponsiveImage
                      src={ph.url}
                      alt={ph.label}
                      widths={[240, 360]}
                      sizes="80px"
                      defaultWidth={240}
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* KOLOM KANAN: DETAIL PRODUK MODERN TANPA KOTAK BERLEBIHAN */}
        <div className="flex flex-col">
          {/* Status & Meta */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {isCustomItem ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#6E3F22]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#6E3F22]" aria-hidden="true" />
                Arsip Custom · Pre-Order ±2 bulan
              </span>
            ) : isReady ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                Ready di Toko · Siap Antar
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#6E3F22]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#6E3F22]" aria-hidden="true" />
                Pre-Order ±{product.productionTime || '2 bulan'}
              </span>
            )}

            {!isCustomItem && avgRating && (
              <>
                <span aria-hidden="true" className="text-[#1B130D]/20">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#1B130D]">
                  <Star size={12} fill="currentColor" className="text-[#1B130D]" />
                  {avgRating}
                  <span className="font-normal text-[#1B130D]/50">({productReviews.length})</span>
                </span>
              </>
            )}

            {!isCustomItem && sold > 0 && (
              <>
                <span aria-hidden="true" className="text-[#1B130D]/20">
                  ·
                </span>
                <span className="text-[#1B130D]/55">Terjual {sold}×</span>
              </>
            )}
          </div>

          {/* Judul + Tombol Favorit */}
          <div className="mt-3 flex items-start justify-between gap-4">
            <h1 className="text-2xl font-medium leading-[1.2] tracking-[-0.025em] text-[#1B130D] [text-wrap:balance] sm:text-[30px]">
              {activeItem.name}
            </h1>
            {!isCustomItem && !isOwner && (
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-pressed={liked}
                aria-label={liked ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-md border border-[#1B130D]/12 text-[#1B130D]/65 transition hover:border-[#1B130D] hover:text-[#1B130D]"
              >
                <Heart
                  size={17}
                  strokeWidth={1.6}
                  className={liked ? 'fill-red-500 text-red-500' : ''}
                />
              </button>
            )}
          </div>

          {/* Harga */}
          <div className="mt-4">
            {isCustomItem ? (
              <p className="text-xl font-medium tabular-nums tracking-[-0.015em] text-[#1B130D] sm:text-2xl">
                {customItem.price > 0
                  ? `Estimasi ${formatRupiah(customItem.price)}`
                  : 'Harga menyesuaikan ukuran'}
              </p>
            ) : (
              <p className="text-xl font-medium tabular-nums tracking-[-0.015em] text-[#1B130D] sm:text-2xl">
                {formatRupiah(product.price)}
              </p>
            )}
          </div>

          {/* Deskripsi Ringkas */}
          {activeItem.description && (
            <p className="mt-5 text-[14.5px] leading-[1.75] text-[#1B130D]/70">
              {activeItem.description}
            </p>
          )}

          {/* Tombol Aksi Utama (Clean, Tanpa Kotak Gelap Pembungkus) */}
          {isOwner ? (
            <div className="mt-7 border-y border-[#1B130D]/12 py-5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E3F22]">
                <Crown size={13} /> Mode Pratinjau Owner
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#1B130D]/60">
                Akun Owner hanya meninjau halaman produk dan tidak dapat mengajukan pemesanan.
              </p>
              <Link
                to={isCustomItem ? '/admin/products?tab=custom' : '/admin/products'}
                className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-md bg-[#1B130D] px-5 text-xs font-medium uppercase tracking-[0.14em] text-[#FAF6F0] transition hover:bg-[#332419]"
              >
                Kelola di Dashboard Owner
              </Link>
            </div>
          ) : isCustomItem ? (
            <div className="mt-7 space-y-2.5">
              <button
                type="button"
                onClick={() => setQuickOrderCustom(customItem)}
                className="flex h-12 w-full items-center justify-center rounded-md bg-[#1B130D] px-6 text-[13px] font-medium tracking-wide text-[#FAF6F0] transition hover:bg-[#332419]"
              >
                Pesan Model Serupa
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('/custom', { state: { fromPortfolio: customItem } })}
                  className="flex h-11 items-center justify-center rounded-md border border-[#1B130D]/20 px-4 text-[13px] font-medium text-[#1B130D] transition hover:border-[#1B130D]"
                >
                  Ubah Ukuran
                </button>
                <a
                  href={productWaLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-11 items-center justify-center gap-1 rounded-md border border-[#1B130D]/20 px-4 text-[13px] font-medium text-[#1B130D] transition hover:border-[#1B130D]"
                >
                  WhatsApp <ArrowUpRight size={14} strokeWidth={1.6} />
                </a>
              </div>

              <button
                type="button"
                onClick={() =>
                  openKoyoWith(
                    `Saya mau tanya soal hasil custom ${customItem.name} (${customItem.size})`,
                  )
                }
                className="pt-1 text-xs font-medium text-[#1B130D]/60 underline underline-offset-4 transition hover:text-[#1B130D]"
              >
                Diskusi spesifikasi dengan Koyo
              </button>
            </div>
          ) : (
            <div className="mt-7 space-y-2.5">
              <button
                type="button"
                onClick={() => setShowOrder(true)}
                className="flex h-12 w-full items-center justify-center rounded-md bg-[#1B130D] px-6 text-[13px] font-medium tracking-wide text-[#FAF6F0] transition hover:bg-[#332419]"
              >
                {isReady ? 'Pesan & Antar Sekarang' : 'Pesan Ulang (Pre-Order)'}
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => openKoyoWith(`Mau pesan ${product.name}`, product)}
                  className="flex h-11 items-center justify-center rounded-md border border-[#1B130D]/20 px-4 text-[13px] font-medium text-[#1B130D] transition hover:border-[#1B130D]"
                >
                  Tanya Koyo
                </button>
                <a
                  href={productWaLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-11 items-center justify-center gap-1 rounded-md border border-[#1B130D]/20 px-4 text-[13px] font-medium text-[#1B130D] transition hover:border-[#1B130D]"
                >
                  WhatsApp Owner <ArrowUpRight size={14} strokeWidth={1.6} />
                </a>
              </div>
            </div>
          )}

          {/* Spesifikasi: Daftar Garis Tipis (Tanpa Kotak Bento) */}
          <dl className="mt-8 divide-y divide-[#1B130D]/10 border-y border-[#1B130D]/12">
            {specs.map(([label, value]) => (
              <div
                key={label}
                className="flex items-baseline justify-between gap-6 py-3.5 text-[13.5px]"
              >
                <dt className="shrink-0 text-[#1B130D]/50">{label}</dt>
                <dd className="text-right font-medium text-[#1B130D]">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Catatan Singkat Pre-Order */}
          {!isReady && (
            <p className="mt-4 text-xs leading-relaxed text-[#1B130D]/55">
              {isCustomItem
                ? 'Model ini pernah dikerjakan sebelumnya dan dapat dibuat ulang atau disesuaikan ukurannya di Studio Custom.'
                : `Unit showroom sedang kosong — pesanan dibuatkan baru dengan estimasi pengerjaan ±${product.productionTime || '2 bulan'}.`}
            </p>
          )}

          {/* Feedback Pemesan untuk Karya Custom */}
          {isCustomItem && customFeedbackText && (
            <div className="mt-6 border-l border-[#1B130D]/30 pl-4">
              <div className="flex items-center justify-between gap-2 text-xs text-[#1B130D]/55">
                <span className="font-medium text-[#1B130D]">
                  {customReviewerName || 'Pelanggan'}
                  {customItem.city ? ` · ${customItem.city}` : ''}
                </span>
                {customFeedbackRating && (
                  <span className="flex gap-0.5 text-[#1B130D]">
                    {[...Array(5)].map((_, k) => (
                      <Star
                        key={k}
                        size={11}
                        fill={k < customFeedbackRating ? 'currentColor' : 'none'}
                        className={k < customFeedbackRating ? 'text-[#1B130D]' : 'text-[#1B130D]/20'}
                      />
                    ))}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#1B130D]/75">
                &ldquo;{customFeedbackText}&rdquo;
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ==================== ULASAN PEMBELI PRODUK INI ==================== */}
      {!isCustomItem && (
        <section className="mt-20 border-t border-[#1B130D]/12 pt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-lg font-medium tracking-[-0.015em] text-[#1B130D] sm:text-xl">
              Ulasan Pembeli{' '}
              <span className="ml-1 text-sm font-normal text-[#1B130D]/45">
                ({productReviews.length})
              </span>
            </h2>
            {avgRating && (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B130D]">
                <Star size={14} fill="currentColor" />
                {avgRating} <span className="font-normal text-[#1B130D]/45">/ 5.0</span>
              </span>
            )}
          </div>

          {productReviews.length === 0 ? (
            <p className="mt-4 text-sm text-[#1B130D]/55">
              Belum ada ulasan untuk produk ini. Pelanggan dengan pesanan berstatus{' '}
              <span className="font-medium text-[#1B130D]">Selesai</span> dapat menulis ulasan lewat{' '}
              <Link to="/my-orders" className="font-medium text-[#1B130D] underline underline-offset-4">
                Pesanan Saya
              </Link>
              .
            </p>
          ) : (
            <div className="mt-6 grid gap-x-12 gap-y-8 md:grid-cols-2">
              {productReviews.map((rev) => {
                const stars = Math.min(5, Math.max(1, Number(rev.rating) || 5));
                return (
                  <article key={rev.id} className="border-t border-[#1B130D]/10 pt-5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm">
                        <span className="font-medium text-[#1B130D]">{rev.name}</span>
                        {rev.city && <span className="text-[#1B130D]/45"> · {rev.city}</span>}
                      </div>
                      <div className="flex gap-0.5 text-[#1B130D]">
                        {[...Array(5)].map((_, k) => (
                          <Star
                            key={k}
                            size={11}
                            fill={k < stars ? 'currentColor' : 'none'}
                            className={k < stars ? 'text-[#1B130D]' : 'text-[#1B130D]/20'}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#1B130D]/75">
                      &ldquo;{rev.text}&rdquo;
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ==================== KARYA CUSTOM SERUPA ==================== */}
      {relatedCustom.length > 0 && (
        <section className="mt-20 border-t border-[#1B130D]/12 pt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-medium tracking-[-0.015em] text-[#1B130D] sm:text-xl">
              Karya Custom Serupa
            </h2>
            <Link
              to={`/catalog?category=${encodeURIComponent(activeItem.category)}`}
              className="text-xs font-medium text-[#1B130D]/65 underline underline-offset-4 transition hover:text-[#1B130D]"
            >
              Lihat semua {activeItem.category}
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 lg:grid-cols-4">
            {relatedCustom.map((item) => (
              <CustomPortfolioCard
                key={item.id}
                item={item}
                onUseAsBase={(it) => navigate('/custom', { state: { fromPortfolio: it } })}
                onQuickOrder={(it) => setQuickOrderCustom(it)}
              />
            ))}
          </div>
        </section>
      )}

      {/* ==================== PRODUK LAINNYA DI KATEGORI SAMA ==================== */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 border-t border-[#1B130D]/12 pt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-medium tracking-[-0.015em] text-[#1B130D] sm:text-xl">
              Lainnya di {activeItem.category}
            </h2>
            <Link
              to={`/catalog?category=${encodeURIComponent(activeItem.category)}`}
              className="text-xs font-medium text-[#1B130D]/65 underline underline-offset-4 transition hover:text-[#1B130D]"
            >
              Lihat semua
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* ==================== LIGHTBOX PERBESAR FOTO ==================== */}
      <AnimatePresence>
        {zoomOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomOpen(false)}
            className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-[#1B130D]/92 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label="Pratinjau foto besar"
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Tutup pratinjau"
              className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-md bg-white/10 text-[#FAF6F0] transition hover:bg-white/20"
            >
              <X size={20} />
            </button>
            <div className="relative max-h-[80dvh] max-w-4xl" onClick={(e) => e.stopPropagation()}>
              <img
                src={activePhoto.url}
                alt={`${activeItem.name} — ${activePhoto.label}`}
                className="max-h-[76dvh] w-auto rounded-md object-contain"
              />
              {photoCount > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevPhoto}
                    aria-label="Foto sebelumnya"
                    className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-md bg-[#1B130D]/75 text-[#FAF6F0] transition hover:bg-[#1B130D]"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={nextPhoto}
                    aria-label="Foto berikutnya"
                    className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-md bg-[#1B130D]/75 text-[#FAF6F0] transition hover:bg-[#1B130D]"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>
            <p className="mt-3 text-xs font-medium text-[#FAF6F0]/75">
              {activeItem.name} · {activePhoto.label} ({safeIdx + 1}/{photoCount})
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showOrder && product && !isOwner && (
          <OrderModal product={product} onClose={() => setShowOrder(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {quickOrderCustom && !isOwner && (
          <OrderModal customItem={quickOrderCustom} onClose={() => setQuickOrderCustom(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}