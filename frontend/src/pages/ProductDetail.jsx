import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  Heart,
  Layers,
  Maximize2,
  MessageCircle,
  ShoppingBag,
  Sparkles,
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
        <p className="font-heading text-2xl text-[#1B130D]">Produk tidak ditemukan.</p>
        <Link
          to="/catalog"
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#1B130D]/20 px-6 py-2.5 text-sm font-medium text-[#1B130D] transition hover:border-[#1B130D]"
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
        ['Referensi Pesanan', [customItem.city, customItem.year].filter(Boolean).join(' · ') || 'Jambi'],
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
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      {/* Breadcrumb Minimalis */}
      <nav
        aria-label="Navigasi halaman"
        className="flex items-center gap-2.5 text-xs text-[#1B130D]/55"
      >
        <Link to="/catalog" className="transition hover:text-[#6E3F22]">
          Katalog
        </Link>
        {activeItem.category && (
          <>
            <span aria-hidden="true" className="text-[#C69B3A]">/</span>
            <Link
              to={`/catalog?category=${encodeURIComponent(activeItem.category)}`}
              className="font-medium text-[#1B130D]/80 transition hover:text-[#6E3F22]"
            >
              {activeItem.category}
            </Link>
          </>
        )}
      </nav>

      {/* ==================== KONTEN UTAMA 2 KOLOM ==================== */}
      <div className="mt-6 grid items-start gap-8 md:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        {/* KOLOM KIRI: GALERI FOTO BERSIH (STICKY DI DESKTOP) */}
        <div className="md:sticky md:top-24">
          <div className="group relative overflow-hidden rounded-2xl bg-[#2A1E16] shadow-[0_28px_60px_-34px_rgba(27,19,13,0.6)] ring-1 ring-[#C69B3A]/25">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${itemKey}-${safeIdx}`}
                initial={{ opacity: 0.35 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0.35 }}
                transition={{ duration: 0.22 }}
              >
                <ResponsiveImage
                  src={activePhoto.url}
                  alt={`${activeItem.name} — ${activePhoto.label}`}
                  widths={[480, 768, 1080, 1440]}
                  sizes="(max-width: 767px) 94vw, 48vw"
                  defaultWidth={1000}
                  priority
                  onClick={() => setZoomOpen(true)}
                  className="aspect-[4/4] w-full cursor-zoom-in object-cover object-center sm:aspect-[4/4.2]"
                />
              </motion.div>
            </AnimatePresence>

            {/* Tombol Perbesar Minimalis */}
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Perbesar foto"
              className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-[#1B130D]/55 text-[#F3EBDD] ring-1 ring-[#C69B3A]/35 backdrop-blur-md transition hover:bg-[#1B130D]/80 hover:text-[#E6C97A] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <Maximize2 size={15} />
            </button>

            {/* Navigasi Slide (Jika Multi-Foto) */}
            {photoCount > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevPhoto}
                  aria-label="Foto sebelumnya"
                  className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#1B130D]/55 text-[#F3EBDD] ring-1 ring-[#C69B3A]/35 backdrop-blur-md transition hover:bg-[#1B130D]/80 hover:text-[#E6C97A] sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={nextPhoto}
                  aria-label="Foto berikutnya"
                  className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#1B130D]/55 text-[#F3EBDD] ring-1 ring-[#C69B3A]/35 backdrop-blur-md transition hover:bg-[#1B130D]/80 hover:text-[#E6C97A] sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <ChevronRight size={18} />
                </button>

                <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-[#1B130D]/65 px-3 py-1 text-[11px] font-semibold tabular-nums text-[#E6C97A] ring-1 ring-[#C69B3A]/30 backdrop-blur-md">
                  {safeIdx + 1} / {photoCount}
                </span>
              </>
            )}
          </div>

          {/* Thumbnail Sudut Foto */}
          {photoCount > 1 && (
            <div
              className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5"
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
                    className={`overflow-hidden rounded-xl bg-[#2A1E16] transition duration-300 ${
                      isActive
                        ? 'ring-2 ring-[#C69B3A] ring-offset-2 ring-offset-[#FAF6F0]'
                        : 'opacity-55 ring-1 ring-[#1B130D]/10 hover:opacity-100 hover:ring-[#C69B3A]/50'
                    }`}
                  >
                    <div className="aspect-square overflow-hidden">
                      <ResponsiveImage
                        src={ph.url}
                        alt={ph.label}
                        widths={[240, 360]}
                        sizes="20vw"
                        defaultWidth={240}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* KOLOM KANAN: INFO, HARGA, AKSI UTAMA, DESKRIPSI & SPESIFIKASI */}
        <div>
          {/* Baris Meta: Kategori + Satu Status Stok Minimalis */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {activeItem.category && (
              <span className="font-semibold uppercase tracking-[0.18em] text-[#C69B3A]">
                {activeItem.category}
              </span>
            )}
            <span aria-hidden="true" className="text-[#1B130D]/25">
              ·
            </span>
            {isCustomItem ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#6E3F22]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C69B3A]" aria-hidden="true" />
                Arsip Custom · Pre-Order ±2 bulan
              </span>
            ) : isReady ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                Ready di Toko · Siap Antar
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#6E3F22]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C69B3A]" aria-hidden="true" />
                Pre-Order ±{product.productionTime || '2 bulan'}
              </span>
            )}
          </div>

          {/* Judul Produk + Tombol Favorit */}
          <div className="mt-2.5 flex items-start justify-between gap-4">
            <h1 className="font-heading text-[28px] font-semibold leading-[1.15] tracking-tight text-[#1B130D] [font-variant-numeric:lining-nums] [text-wrap:balance] sm:text-[34px]">
              {activeItem.name}
            </h1>
            {!isCustomItem && !isOwner && (
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-pressed={liked}
                aria-label={liked ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                className="mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#C69B3A]/40 text-[#1B130D]/70 transition hover:border-[#C69B3A] hover:bg-[#C69B3A]/10 hover:text-[#6E3F22]"
              >
                <Heart
                  size={18}
                  strokeWidth={1.65}
                  className={liked ? 'fill-[#C69B3A] text-[#C69B3A]' : ''}
                />
              </button>
            )}
          </div>

          {/* Panel Espresso: Harga + Aksi Utama */}
          <div className="relative mt-6 overflow-hidden rounded-2xl border border-[#C69B3A]/25 bg-[#1B130D] p-5 sm:p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[#C69B3A]/15 blur-3xl"
            />
          <div className="relative">
          {/* Harga + Ringkasan Rating / Terjual (Jika Ada) */}
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            {isCustomItem ? (
              <p className="text-[26px] font-semibold tabular-nums tracking-tight text-[#E6C97A]">
                {customItem.price > 0 ? `Ref. ${formatRupiah(customItem.price)}` : 'Harga via Owner'}
              </p>
            ) : (
              <p className="text-[28px] font-semibold tabular-nums tracking-tight text-[#E6C97A] sm:text-[32px]">
                {formatRupiah(product.price)}
              </p>
            )}

            {!isCustomItem && (avgRating || sold > 0) && (
              <div className="flex items-center gap-3 text-xs text-[#F3EBDD]/60">
                {avgRating && (
                  <span className="inline-flex items-center gap-1 font-medium text-[#F3EBDD]">
                    <Star size={13} fill="currentColor" className="text-[#C69B3A]" />
                    {avgRating} ({productReviews.length})
                  </span>
                )}
                {sold > 0 && <span>Terjual {sold}×</span>}
              </div>
            )}
          </div>

          {/* Tombol Aksi Utama (Langsung Terlihat Tanpa Scroll) */}
          {isOwner ? (
            <div className="mt-5 border-t border-[#C69B3A]/20 pt-5 text-[#F3EBDD]">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E6C97A]">
                <Crown size={13} className="text-[#C69B3A]" /> Mode Pratinjau Owner
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#F3EBDD]/70">
                Akun Owner hanya meninjau tampilan halaman produk dan tidak dapat mengajukan pemesanan.
              </p>
              <Link
                to={isCustomItem ? '/admin/products?tab=custom' : '/admin/products'}
                className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-[#C69B3A] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#1B130D] transition hover:bg-[#E6C97A]"
              >
                Kelola di Dashboard Owner
              </Link>
            </div>
          ) : isCustomItem ? (
            <div className="mt-5 space-y-4">
              <div className="flex flex-col gap-2.5 sm:flex-row md:flex-col xl:flex-row">
                <button
                  type="button"
                  onClick={() => setQuickOrderCustom(customItem)}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#C69B3A] px-6 text-sm font-semibold text-[#1B130D] transition hover:bg-[#E6C97A]"
                >
                  <ShoppingBag size={16} /> Pesan Model Serupa
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/custom', { state: { fromPortfolio: customItem } })}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#F3EBDD]/25 px-6 text-sm font-medium text-[#F3EBDD] transition hover:border-[#E6C97A] hover:text-[#E6C97A] flex-1"
                >
                  <Layers size={16} /> Ubah Ukuran
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#C69B3A]/15 pt-4 text-xs font-medium text-[#F3EBDD]/70">
                <a
                  href={productWaLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 underline decoration-[#C69B3A]/50 underline-offset-4 transition hover:text-[#E6C97A]"
                >
                  Tanya harga lewat WhatsApp <ArrowRight size={12} />
                </a>
                <button
                  type="button"
                  onClick={() =>
                    openKoyoWith(
                      `Saya mau tanya soal hasil custom ${customItem.name} (${customItem.size})`,
                    )
                  }
                  className="inline-flex items-center gap-1.5 underline decoration-[#C69B3A]/50 underline-offset-4 transition hover:text-[#E6C97A]"
                >
                  <Sparkles size={13} className="text-[#C69B3A]" /> Diskusi dengan Koyo
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="flex flex-col gap-2.5 sm:flex-row md:flex-col xl:flex-row">
                <button
                  type="button"
                  onClick={() => setShowOrder(true)}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#C69B3A] px-6 text-sm font-semibold text-[#1B130D] transition hover:bg-[#E6C97A]"
                >
                  <MessageCircle size={16} />
                  {isReady ? 'Pesan & Antar Sekarang' : 'Pesan Ulang (Pre-Order)'}
                </button>
                <button
                  type="button"
                  onClick={() => openKoyoWith(`Mau pesan ${product.name}`, product)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#F3EBDD]/25 px-6 text-sm font-medium text-[#F3EBDD] transition hover:border-[#E6C97A] hover:text-[#E6C97A] sm:w-auto"
                >
                  <Sparkles size={15} className="text-[#C69B3A]" /> Tanya Koyo
                </button>
              </div>

              <a
                href={productWaLink}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center gap-1.5 border-t border-[#C69B3A]/15 pt-4 text-xs font-medium text-[#F3EBDD]/70 underline decoration-[#C69B3A]/50 underline-offset-4 transition hover:text-[#E6C97A]"
              >
                Tanya langsung ke Pak Nanang via WhatsApp <ArrowRight size={12} />
              </a>
            </div>
          )}
          </div>
          </div>

          {/* Deskripsi Produk */}
          {activeItem.description && (
            <div className="mt-8">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C69B3A]">
                Tentang produk
              </h2>
              <p className="mt-3 max-w-[65ch] text-base leading-[1.8] text-[#1B130D]/80">
                {activeItem.description}
              </p>
            </div>
          )}

          {/* Spesifikasi Garis Tipis (Tanpa Kotak Putih) */}
          <dl className="mt-7 grid gap-px overflow-hidden rounded-2xl border border-[#C69B3A]/25 bg-[#C69B3A]/20 sm:grid-cols-2">
            {specs.map(([label, value], i) => (
              <div
                key={label}
                className={`bg-[#FFFDF9] px-4 py-3.5 sm:px-5 ${
                  specs.length % 2 === 1 && i === specs.length - 1 ? 'sm:col-span-2' : ''
                }`}
              >
                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#C69B3A]">
                  {label}
                </dt>
                <dd className="mt-1 text-[14px] font-medium leading-snug text-[#1B130D]">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Catatan Singkat Hanya untuk Item Pre-Order */}
          {!isReady && (
            <p className="mt-4 text-[13px] leading-relaxed text-[#1B130D]/60">
              {isCustomItem
                ? 'Model ini pernah dikerjakan sebelumnya dan dapat dibuat ulang atau disesuaikan ukurannya di Studio Custom.'
                : `Unit showroom sedang kosong — pesanan dibuatkan baru dengan estimasi pengerjaan ±${product.productionTime || '2 bulan'}.`}
            </p>
          )}

          {/* Feedback Pemesan untuk Karya Custom */}
          {isCustomItem && customFeedbackText && (
            <div className="mt-6 rounded-2xl border border-[#C69B3A]/25 bg-[#FFFDF9] p-5">
              <div className="flex items-center justify-between gap-2 text-xs text-[#1B130D]/60">
                <span className="font-medium text-[#1B130D]">
                  {customReviewerName || 'Pelanggan'}
                  {customItem.city ? ` · ${customItem.city}` : ''}
                </span>
                {customFeedbackRating && (
                  <span className="flex gap-0.5 text-[#C69B3A]">
                    {[...Array(5)].map((_, k) => (
                      <Star
                        key={k}
                        size={12}
                        fill={k < customFeedbackRating ? 'currentColor' : 'none'}
                        className={k < customFeedbackRating ? 'text-[#C69B3A]' : 'text-[#1B130D]/20'}
                      />
                    ))}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm italic leading-relaxed text-[#1B130D]/80">
                &ldquo;{customFeedbackText}&rdquo;
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ==================== ULASAN PEMBELI PRODUK INI ==================== */}
      {!isCustomItem && (
        <section className="mt-16 border-t border-[#C69B3A]/30 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C69B3A]">Ulasan</p>
            <h2 className="font-heading mt-1 text-[28px] font-semibold text-[#1B130D]">
              Ulasan Pembeli{' '}
              <span className="font-sans text-sm font-normal text-[#1B130D]/50">
                ({productReviews.length})
              </span>
            </h2>
            </div>
            {avgRating && (
              <span className="inline-flex items-center gap-2 rounded-2xl bg-[#1B130D] px-4 py-2.5 text-[#F3EBDD]">
                <Star size={18} fill="currentColor" className="text-[#E6C97A]" />
                <span className="font-heading text-2xl font-semibold text-[#E6C97A] [font-variant-numeric:lining-nums]">
                  {avgRating}
                </span>
                <span className="text-xs text-[#F3EBDD]/60">/ 5.0</span>
              </span>
            )}
          </div>

          {productReviews.length === 0 ? (
            <p className="mt-4 text-sm text-[#1B130D]/55">
              Belum ada ulasan untuk produk ini. Pelanggan dengan pesanan berstatus{' '}
              <span className="font-medium text-[#1B130D]">Selesai</span> dapat menulis ulasan lewat{' '}
              <Link to="/my-orders" className="font-medium text-[#6E3F22] underline underline-offset-4">
                Pesanan Saya
              </Link>
              .
            </p>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {productReviews.map((rev) => {
                const stars = Math.min(5, Math.max(1, Number(rev.rating) || 5));
                return (
                  <article
                    key={rev.id}
                    className="relative overflow-hidden rounded-2xl border border-[#C69B3A]/20 bg-[#FFFDF9] p-5 sm:p-6"
                  >
                    <span
                      aria-hidden="true"
                      className="font-heading pointer-events-none absolute -top-3 right-4 select-none text-[88px] leading-none text-[#C69B3A]/15"
                    >
                      &ldquo;
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm">
                        <span className="font-semibold text-[#1B130D]">{rev.name}</span>
                        {rev.city && <span className="text-[#1B130D]/50"> · {rev.city}</span>}
                      </div>
                      <div className="flex gap-0.5 text-[#C69B3A]">
                        {[...Array(5)].map((_, k) => (
                          <Star
                            key={k}
                            size={12}
                            fill={k < stars ? 'currentColor' : 'none'}
                            className={k < stars ? 'text-[#C69B3A]' : 'text-[#1B130D]/20'}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="relative mt-3 text-[15px] leading-relaxed text-[#1B130D]/80">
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
        <section className="mt-16 border-t border-[#C69B3A]/30 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C69B3A]">
                Inspirasi custom
              </p>
              <h2 className="font-heading mt-1 text-[28px] font-semibold text-[#1B130D]">
                Karya Custom Serupa
              </h2>
            </div>
            <Link
              to={`/catalog?category=${encodeURIComponent(activeItem.category)}`}
              className="text-xs font-medium text-[#6E3F22] underline underline-offset-4 hover:text-[#1B130D]"
            >
              Lihat semua {activeItem.category}
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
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
        <section className="mt-16 border-t border-[#C69B3A]/30 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C69B3A]">
                Koleksi serupa
              </p>
              <h2 className="font-heading mt-1 text-[28px] font-semibold text-[#1B130D]">
                Lainnya di {activeItem.category}
              </h2>
            </div>
            <Link
              to={`/catalog?category=${encodeURIComponent(activeItem.category)}`}
              className="text-xs font-medium text-[#6E3F22] underline underline-offset-4 hover:text-[#1B130D]"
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
              className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-[#FAF6F0] transition hover:bg-white/20"
            >
              <X size={20} />
            </button>
            <div className="relative max-h-[80dvh] max-w-4xl" onClick={(e) => e.stopPropagation()}>
              <img
                src={activePhoto.url}
                alt={`${activeItem.name} — ${activePhoto.label}`}
                className="max-h-[76dvh] w-auto rounded-xl object-contain"
              />
              {photoCount > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevPhoto}
                    aria-label="Foto sebelumnya"
                    className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#1B130D]/75 text-[#FAF6F0] transition hover:bg-[#1B130D]"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={nextPhoto}
                    aria-label="Foto berikutnya"
                    className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#1B130D]/75 text-[#FAF6F0] transition hover:bg-[#1B130D]"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>
            <p className="mt-3 text-xs font-medium text-[#FAF6F0]/80">
              {activeItem.name} · <span className="text-[#E6C97A]">{activePhoto.label}</span> (
              {safeIdx + 1}/{photoCount})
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