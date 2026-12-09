import { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  Heart,
  Maximize2,
  Plus,
  Star,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import OrderModal from '../components/OrderModal';
import ProductCard from '../components/ProductCard';
import CustomPortfolioCard from '../components/CustomPortfolioCard';
import ResponsiveImage from '../components/ResponsiveImage';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/format';
import { getProductImages } from '../utils/image';
import { WA_BASE } from '../services/whatsapp';
import { useMatchMedia } from '../hooks/useCardTilt';
import { isPlainClick, navigateWithTransition, productPhotoStyle } from '../utils/viewTransition';

const LENS_SIZE = 150; // px, diameter kaca pembesar
const LENS_ZOOM = 2.4;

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
  const [openPanel, setOpenPanel] = useState('story');
  const photoBoxRef = useRef(null);
  const lensRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const canHover = useMatchMedia('(hover: hover) and (pointer: fine)');
  const lensEnabled = canHover && !reduceMotion;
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

  const photoKind = isCustomItem ? 'c' : 'p';
  const statusLabel = isCustomItem
    ? 'Arsip custom · pre-order ±2 bulan'
    : isReady
      ? 'Ready di toko · siap antar'
      : `Pre-order ±${product.productionTime || '2 bulan'}`;
  const priceNote = isCustomItem
    ? 'Dibuat ulang sesuai ukuranmu · tunai atau sistem tabung'
    : isReady
      ? 'Tunai atau sistem tabung · antar area Jambi'
      : `Dibuatkan baru ±${product.productionTime || '2 bulan'} · tunai atau sistem tabung`;

  // Kaca pembesar: lingkaran yang memperbesar bagian foto di bawah kursor (lihat detail ukiran).
  const moveLens = (e) => {
    const box = photoBoxRef.current;
    const lens = lensRef.current;
    const img = box?.querySelector('img');
    if (!lensEnabled || !box || !lens || !img?.naturalWidth) return;
    const r = box.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    // Ukuran foto seperti tampil (object-cover), lalu diperbesar.
    const cover = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
    const shownW = img.naturalWidth * cover;
    const shownH = img.naturalHeight * cover;
    const offX = (r.width - shownW) / 2;
    const offY = (r.height - shownH) / 2;
    const half = LENS_SIZE / 2;
    lens.style.transform = `translate(${x - half}px, ${y - half}px)`;
    lens.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
    lens.style.backgroundSize = `${shownW * LENS_ZOOM}px ${shownH * LENS_ZOOM}px`;
    lens.style.backgroundPosition = `${-((x - offX) * LENS_ZOOM - half)}px ${-((y - offY) * LENS_ZOOM - half)}px`;
  };

  const revealItem = {
    hidden: { opacity: 0, y: 14 },
    show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
  };

  const panels = [
    activeItem.description && {
      id: 'story',
      title: isCustomItem ? 'Cerita karya ini' : 'Cerita produk',
      body: (
        <p className="text-[14px] leading-[1.75] text-[#141414]/70">{activeItem.description}</p>
      ),
    },
    {
      id: 'specs',
      title: 'Bahan, pengiriman, dan garansi',
      body: (
        <>
          <dl className="divide-y divide-[#141414]/8">
            {specs.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-6 py-2.5 text-[13px]">
                <dt className="shrink-0 text-[#141414]/50">{label}</dt>
                <dd className="text-right font-medium text-[#141414]">{value}</dd>
              </div>
            ))}
          </dl>
          {!isReady && (
            <p className="mt-3 text-xs leading-relaxed text-[#141414]/55">
              {isCustomItem
                ? 'Model ini pernah dikerjakan sebelumnya dan dapat dibuat ulang atau disesuaikan ukurannya di Studio Custom.'
                : `Unit showroom sedang kosong — pesanan dibuatkan baru dengan estimasi pengerjaan ±${product.productionTime || '2 bulan'}.`}
            </p>
          )}
        </>
      ),
    },
  ].filter(Boolean);

  const linkClass =
    'bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 text-[13px] font-medium text-[#141414] transition-[background-size,color] duration-500 hover:bg-[length:100%_1px] hover:text-[#6E3F22]';

  const primaryButton = (label, onClick) => (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex h-12 w-full items-center justify-between overflow-hidden bg-[#141414] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E3F22]"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 -translate-x-full bg-[#6E3F22] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 motion-reduce:transition-none"
      />
      <span className="relative">{label}</span>
      <ArrowRight size={15} className="relative transition-transform duration-300 group-hover:translate-x-1" />
    </button>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8">
      {/* Baris atas: status stok + jejak lokasi */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p
          className={`inline-flex items-center gap-2 text-xs font-medium ${
            isReady ? 'text-emerald-700' : 'text-[#6E3F22]'
          }`}
        >
          <span className="relative flex h-2 w-2" aria-hidden="true">
            {isReady && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${isReady ? 'bg-emerald-500' : 'bg-[#6E3F22]'}`}
            />
          </span>
          {statusLabel}
        </p>

        <nav
          aria-label="Navigasi halaman"
          className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-[#141414]/45"
        >
          <Link
            to="/catalog"
            onClick={(e) => {
              if (!isPlainClick(e)) return;
              e.preventDefault();
              navigateWithTransition(navigate, '/catalog');
            }}
            className="transition hover:text-[#141414]"
          >
            Katalog
          </Link>
          {activeItem.category && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                to={`/catalog?category=${encodeURIComponent(activeItem.category)}`}
                className="text-[#141414]/75 transition hover:text-[#141414]"
              >
                {activeItem.category}
              </Link>
            </>
          )}
        </nav>
      </div>

      {/* Judul besar; baris terakhirnya sedikit menimpa tepi atas foto */}
      <motion.h1
        key={`title-${itemKey}`}
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="font-heading relative z-10 mt-4 max-w-3xl text-[32px] font-medium leading-[1.05] tracking-[-0.01em] text-[#141414] [text-wrap:balance] sm:text-[44px] md:-mb-6 lg:-mb-7 lg:text-[54px]"
      >
        {activeItem.name}
      </motion.h1>

      {/* ==================== GALERI + PANEL INFO BERTUMPUK ==================== */}
      <div className="mt-6 grid items-start gap-6 md:mt-0 md:grid-cols-[1.25fr_0.9fr] md:gap-0">
        {/* KIRI: GALERI */}
        <div>
          <div
            ref={photoBoxRef}
            data-vt-target
            style={productPhotoStyle(photoKind, activeItem.id)}
            onMouseMove={moveLens}
            onClick={() => setZoomOpen(true)}
            className={`group relative aspect-[4/4.3] w-full overflow-hidden bg-[#EFECE6] ${
              lensEnabled ? 'cursor-none' : 'cursor-zoom-in'
            }`}
          >
            <AnimatePresence initial={false}>
              <motion.div
                key={`${itemKey}-${safeIdx}`}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <ResponsiveImage
                  src={activePhoto.url}
                  alt={`${activeItem.name} — ${activePhoto.label}`}
                  widths={[480, 768, 1080, 1440]}
                  sizes="(max-width: 767px) 94vw, 58vw"
                  defaultWidth={1080}
                  priority
                  className="h-full w-full object-cover object-center"
                />
              </motion.div>
            </AnimatePresence>

            {/* Kaca pembesar (hanya mouse) */}
            {lensEnabled && (
              <div
                ref={lensRef}
                aria-hidden="true"
                style={{ width: LENS_SIZE, height: LENS_SIZE }}
                className="pointer-events-none absolute left-0 top-0 z-20 rounded-full bg-no-repeat opacity-0 shadow-[0_14px_34px_rgba(0,0,0,0.35)] ring-2 ring-white transition-opacity duration-300 group-hover:opacity-100"
              />
            )}

            {lensEnabled && (
              <span className="pointer-events-none absolute bottom-3 right-4 z-10 text-[11px] font-medium tracking-wide text-white transition-opacity duration-300 [text-shadow:0_1px_3px_rgba(0,0,0,0.6)] group-hover:opacity-0">
                Arahkan untuk lihat detail ukiran
              </span>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoomOpen(true);
              }}
              aria-label="Perbesar foto"
              className="absolute bottom-0 right-0 z-30 grid h-10 w-10 place-items-center bg-white/85 text-[#141414] backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <Maximize2 size={15} strokeWidth={1.6} />
            </button>

            {photoCount > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    prevPhoto();
                  }}
                  aria-label="Foto sebelumnya"
                  className="absolute left-0 top-1/2 z-30 grid h-10 w-10 -translate-y-1/2 place-items-center bg-white/85 text-[#141414] backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <ChevronLeft size={18} strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    nextPhoto();
                  }}
                  aria-label="Foto berikutnya"
                  className="absolute right-0 top-1/2 z-30 grid h-10 w-10 -translate-y-1/2 place-items-center bg-white/85 text-[#141414] backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <ChevronRight size={18} strokeWidth={1.6} />
                </button>

                <span className="font-heading pointer-events-none absolute bottom-3 left-4 z-10 text-[15px] tabular-nums text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.6)]">
                  {String(safeIdx + 1).padStart(2, '0')} / {String(photoCount).padStart(2, '0')}
                </span>
              </>
            )}
          </div>

          {/* Strip foto: yang dipilih melebar dan menampilkan namanya */}
          {photoCount > 1 && (
            <div
              className="no-scrollbar mt-2 flex h-16 gap-1.5 overflow-x-auto sm:h-20"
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
                    style={{ flexGrow: isActive ? 3.2 : 1 }}
                    className={`relative min-w-[56px] basis-0 overflow-hidden bg-[#EFECE6] transition-[flex-grow,opacity] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive ? 'opacity-100' : 'opacity-55 hover:opacity-90'
                    }`}
                  >
                    <ResponsiveImage
                      src={ph.url}
                      alt=""
                      widths={[240, 480]}
                      sizes="240px"
                      defaultWidth={240}
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/55 to-transparent px-2 pb-1.5 pt-4 text-left text-[11px] font-medium text-white transition-opacity duration-500 ${
                        isActive ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      {ph.label || `Foto ${idx + 1}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* KANAN: PANEL INFO PUTIH, SEDIKIT MENIMPA SISI FOTO */}
        <motion.aside
          key={`info-${itemKey}`}
          initial={reduceMotion ? false : 'hidden'}
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } } }}
          className="relative z-10 bg-white p-6 shadow-[0_30px_60px_-34px_rgba(27,19,13,0.42)] sm:p-7 md:sticky md:top-24 md:-ml-12 md:mt-20 lg:-ml-16"
        >
          <motion.div variants={revealItem} className="flex items-start justify-between gap-4">
            <div>
              <p className="text-2xl font-medium tabular-nums tracking-[-0.015em] text-[#141414] sm:text-[28px]">
                {isCustomItem
                  ? customItem.price > 0
                    ? `Estimasi ${formatRupiah(customItem.price)}`
                    : 'Harga menyesuaikan ukuran'
                  : formatRupiah(product.price)}
              </p>
              <p className="mt-1 text-xs text-[#141414]/55">{priceNote}</p>
            </div>
            {!isCustomItem && !isOwner && (
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-pressed={liked}
                aria-label={liked ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                className="grid h-10 w-10 shrink-0 place-items-center border border-[#141414]/12 text-[#141414]/65 transition hover:border-[#141414] hover:text-[#141414] active:scale-90"
              >
                <Heart size={17} strokeWidth={1.6} className={liked ? 'fill-[#6E3F22] text-[#6E3F22]' : ''} />
              </button>
            )}
          </motion.div>

          {!isCustomItem && (avgRating || sold > 0) && (
            <motion.p variants={revealItem} className="mt-3 flex items-center gap-2 text-xs text-[#141414]/55">
              {avgRating && (
                <span className="inline-flex items-center gap-1 font-medium text-[#141414]">
                  <Star size={12} fill="currentColor" />
                  {avgRating}
                  <span className="font-normal text-[#141414]/50">({productReviews.length} ulasan)</span>
                </span>
              )}
              {avgRating && sold > 0 && <span aria-hidden="true">·</span>}
              {sold > 0 && <span>Terjual {sold}×</span>}
            </motion.p>
          )}

          {/* Tombol aksi */}
          <motion.div variants={revealItem} className="mt-6">
            {isOwner ? (
              <div className="border-y border-[#141414]/12 py-4">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E3F22]">
                  <Crown size={13} /> Mode Pratinjau Owner
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#141414]/60">
                  Akun Owner hanya meninjau halaman produk dan tidak dapat mengajukan pemesanan.
                </p>
                <Link
                  to={isCustomItem ? '/admin/products?tab=custom' : '/admin/products'}
                  className="mt-4 flex h-11 w-full items-center justify-center bg-[#141414] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#6E3F22]"
                >
                  Kelola di Dashboard Owner
                </Link>
              </div>
            ) : isCustomItem ? (
              <>
                {primaryButton('Pesan model serupa', () => setQuickOrderCustom(customItem))}
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <button
                    type="button"
                    onClick={() => navigate('/custom', { state: { fromPortfolio: customItem } })}
                    className={linkClass}
                  >
                    Ubah ukuran
                  </button>
                  <a href={productWaLink} target="_blank" rel="noreferrer" className={`${linkClass} inline-flex items-center gap-0.5`}>
                    WhatsApp <ArrowUpRight size={13} strokeWidth={1.6} />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      openKoyoWith(`Saya mau tanya soal hasil custom ${customItem.name} (${customItem.size})`)
                    }
                    className={linkClass}
                  >
                    Diskusi dengan Koyo
                  </button>
                </div>
              </>
            ) : (
              <>
                {primaryButton(isReady ? 'Pesan & antar sekarang' : 'Pesan ulang (pre-order)', () =>
                  setShowOrder(true),
                )}
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <button
                    type="button"
                    onClick={() => openKoyoWith(`Mau pesan ${product.name}`, product)}
                    className={linkClass}
                  >
                    Tanya Koyo
                  </button>
                  <a href={productWaLink} target="_blank" rel="noreferrer" className={`${linkClass} inline-flex items-center gap-0.5`}>
                    WhatsApp owner <ArrowUpRight size={13} strokeWidth={1.6} />
                  </a>
                </div>
              </>
            )}
          </motion.div>

          {/* Rincian yang bisa dibuka-tutup */}
          <motion.div variants={revealItem} className="mt-6 border-t border-[#141414]/12">
            {panels.map((panel) => {
              const isOpen = openPanel === panel.id;
              return (
                <div key={panel.id} className="border-b border-[#141414]/12">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`panel-${panel.id}`}
                    onClick={() => setOpenPanel(isOpen ? null : panel.id)}
                    className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-[13.5px] font-medium text-[#141414] transition hover:text-[#6E3F22]"
                  >
                    {panel.title}
                    <Plus
                      size={16}
                      strokeWidth={1.6}
                      className={`shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? 'rotate-45' : ''
                      }`}
                    />
                  </button>
                  <div
                    id={`panel-${panel.id}`}
                    className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-4">{panel.body}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </motion.div>

          {/* Feedback Pemesan untuk Karya Custom */}
          {isCustomItem && customFeedbackText && (
            <motion.div variants={revealItem} className="mt-6 border-l-2 border-[#C69B3A] pl-4">
              <div className="flex items-center justify-between gap-2 text-xs text-[#141414]/55">
                <span className="font-medium text-[#141414]">
                  {customReviewerName || 'Pelanggan'}
                  {customItem.city ? ` · ${customItem.city}` : ''}
                </span>
                {customFeedbackRating && (
                  <span className="flex gap-0.5 text-[#141414]">
                    {[...Array(5)].map((_, k) => (
                      <Star
                        key={k}
                        size={11}
                        fill={k < customFeedbackRating ? 'currentColor' : 'none'}
                        className={k < customFeedbackRating ? 'text-[#141414]' : 'text-[#141414]/20'}
                      />
                    ))}
                  </span>
                )}
              </div>
              <p className="font-heading mt-1.5 text-[15px] leading-relaxed text-[#141414]/80">
                &ldquo;{customFeedbackText}&rdquo;
              </p>
            </motion.div>
          )}
        </motion.aside>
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