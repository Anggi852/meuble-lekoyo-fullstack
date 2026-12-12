import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  Heart,
  Maximize2,
  Minus,
  Plus,
  Star,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { GoogleLogin } from '@react-oauth/google';
import { toast } from 'sonner';
import OrderModal from '../components/OrderModal';
import ProductCard from '../components/ProductCard';
import CustomPortfolioCard from '../components/CustomPortfolioCard';
import ResponsiveImage from '../components/ResponsiveImage';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/format';
import flyToWishlist from '../utils/flyToWishlist';
import { getProductImages } from '../utils/image';
import { WA_BASE } from '../services/whatsapp';
import { extractApiError } from '../services/api';
import { navigateWithTransition, productPhotoStyle } from '../utils/viewTransition';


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
    testimonials,
    wishlist,
    toggleWishlist,
    user,
    trackView,
    soldOf,
    openKoyoWith,
    isOwner,
    loginWithGoogle,
  } = useApp();

  const isCustomItem = String(id || '').startsWith('custom-');
  const numericId = parseInt(String(id || '').replace(/^custom-/, ''), 10);

  // Karya custom tidak lagi ditampilkan ke pembeli; tautan lama /product/custom-… dianggap tidak ada.
  const customItem = null;
  const product = !isCustomItem ? products.find((p) => p.id === numericId) : null;
  const activeItem = customItem || product;

  const [showOrder, setShowOrder] = useState(false);
  // Memesan wajib masuk dengan Google: tamu melihat tombol masuk di bawah tombol pesan.
  const [loginPrompt, setLoginPrompt] = useState(false);
  const startOrder = () => {
    if (user) {
      setShowOrder(true);
      return;
    }
    setLoginPrompt(true);
    toast.info('Masuk dengan akun Google dulu untuk memesan.');
  };
  const handleGoogleSuccess = async (res) => {
    try {
      const out = await loginWithGoogle(res.credential);
      setLoginPrompt(false);
      if (out?.user?.role === 'owner') {
        toast.success(`Mode Owner aktif — Selamat datang, ${out.user.name}!`);
        return;
      }
      toast.success('Berhasil masuk. Silakan lengkapi pesanan Anda.');
      setShowOrder(true);
    } catch (err) {
      toast.error(extractApiError(err, 'Gagal masuk dengan Google.'));
    }
  };
  const [quickOrderCustom, setQuickOrderCustom] = useState(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [openPanel, setOpenPanel] = useState('story');
  const [heartFlying, setHeartFlying] = useState(false);
  const reduceMotion = useReducedMotion();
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
  const shownLiked = liked || heartFlying;

  // Simpan ke favorit: hati terbang ke ikon Favorit di navbar, lalu jumlah favorit bertambah.
  const handleFavorite = (e) => {
    if (heartFlying) return;
    // Belum login / sudah tersimpan: langsung (tanpa hati terbang), pesan login tetap muncul.
    if (liked || !user?.email) {
      toggleWishlist(product);
      return;
    }
    setHeartFlying(true);
    flyToWishlist(e.currentTarget, () => {
      toggleWishlist(product);
      setHeartFlying(false);
    });
  };

  // Kembali ke halaman sebelumnya (filter & posisi katalog tetap); bila dibuka langsung, ke katalog.
  const goBack = () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigateWithTransition(navigate, '/catalog');
  };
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
  const relatedCustom = [];

  const productWaLink = isCustomItem
    ? `${WA_BASE}?text=${encodeURIComponent(
        `Halo Pak Nanang, saya tertarik memesan model serupa karya custom:\n\n*Model:* ${customItem.name}\n*Jenis:* ${customItem.category}\n*Ukuran referensi:* ${customItem.size}\n*Finishing:* ${customItem.finish}\n\nMohon info estimasi harga dan jadwal pembuatannya (±2 bulan). Terima kasih.`,
      )}`
    : `${WA_BASE}?text=${encodeURIComponent(
        `Halo Pak Nanang, saya ingin bertanya tentang *${product.name}* (${formatRupiah(product.price)}). Apakah bisa dibantu infonya?`,
      )}`;

  const photoKind = isCustomItem ? 'c' : 'p';
  // "Set Kursi Teras Jati (2 Kursi + 1 Meja)" -> judul utama + keterangan dalam kurung di baris kedua
  const titleMatch = String(activeItem.name || '').match(/^(.*?)\s*(\([^()]*\))\s*$/);
  const titleMain = titleMatch && titleMatch[1] ? titleMatch[1] : activeItem.name;
  const titleNote = titleMatch && titleMatch[1] ? titleMatch[2] : '';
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

  const revealItem = {
    hidden: { opacity: 0, y: 14 },
    show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
  };

  const panels = [
    activeItem.description && {
      id: 'story',
      title: isCustomItem ? 'Cerita karya ini' : 'Cerita produk',
      body: (
        <p className="text-[15px] leading-[1.7] text-[#1B130D]/80">{activeItem.description}</p>
      ),
    },
  ].filter(Boolean);

  const linkClass =
    'bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 text-[14px] font-medium text-[#1B130D] transition-[background-size,color] duration-500 hover:bg-[length:100%_1px] hover:text-[#6E3F22]';
  const dot = <span aria-hidden="true" className="text-[#1B130D]/35">·</span>;

  const primaryButton = (label, onClick) => (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex h-12 min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden rounded-lg bg-[#1B130D] px-5 text-[15px] font-medium text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E3F22]"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 -translate-x-full bg-[#6E3F22] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 motion-reduce:transition-none"
      />
      <span className="relative truncate">{label}</span>
      <ArrowRight size={16} className="relative shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
    </button>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8">
      {/* Kembali ke halaman sebelumnya (posisi & filter katalog tetap) */}
      <button
        type="button"
        onClick={goBack}
        className="group inline-flex items-center gap-2 text-[14px] font-medium text-[#1B130D] transition-colors hover:text-[#6E3F22]"
      >
        <ArrowLeft size={17} strokeWidth={1.8} className="transition-transform duration-300 group-hover:-translate-x-1" />
        Kembali
      </button>

      {/* ==================== GALERI + INFO PRODUK ==================== */}
      <div className="mt-6 grid items-start gap-8 md:grid-cols-[1.08fr_1fr] lg:gap-12">
        {/* KIRI: GALERI (min-w-0: deretan thumbnail menggulir, tidak melebarkan kolom di HP) */}
        <div className="min-w-0">
          <div
            data-vt-target
            style={productPhotoStyle(photoKind, activeItem.id)}
            onClick={() => setZoomOpen(true)}
            className="group relative aspect-[5/4] w-full cursor-zoom-in overflow-hidden rounded-2xl bg-[#EFECE6]"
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
                  sizes="(max-width: 767px) 94vw, 56vw"
                  defaultWidth={1080}
                  priority
                  className="h-full w-full object-cover object-center transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] motion-reduce:transition-none"
                />
              </motion.div>
            </AnimatePresence>

            {photoCount > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    prevPhoto();
                  }}
                  aria-label="Foto sebelumnya"
                  className="absolute left-4 top-1/2 z-30 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#1B130D] backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <ChevronLeft size={18} strokeWidth={1.7} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    nextPhoto();
                  }}
                  aria-label="Foto berikutnya"
                  className="absolute right-4 top-1/2 z-30 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#1B130D] backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <ChevronRight size={18} strokeWidth={1.7} />
                </button>
                <span className="pointer-events-none absolute bottom-4 left-4 z-10 rounded-full bg-[#1B130D]/45 px-3 py-1 text-[13px] tabular-nums text-white backdrop-blur-md">
                  {String(safeIdx + 1).padStart(2, '0')} / {String(photoCount).padStart(2, '0')}
                </span>
              </>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoomOpen(true);
              }}
              aria-label="Perbesar foto"
              className="absolute bottom-4 right-4 z-30 grid size-9 place-items-center rounded-full bg-[#1B130D]/45 text-white backdrop-blur-md transition hover:bg-[#1B130D]/70"
            >
              <Maximize2 size={15} strokeWidth={1.7} />
            </button>
          </div>

          {/* Pilihan sudut foto */}
          {photoCount > 1 && (
            <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto p-0.5" role="tablist" aria-label="Pilih sudut foto produk">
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
                    className={`relative h-[5.5rem] w-[7.5rem] shrink-0 overflow-hidden rounded-xl bg-[#EFECE6] transition duration-300 sm:h-[6.5rem] sm:w-[8.5rem] ${
                      isActive ? 'ring-2 ring-[#1B130D]' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <ResponsiveImage src={ph.url} alt="" widths={[240, 480]} sizes="140px" defaultWidth={240} className="h-full w-full object-cover" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* KANAN: PANEL INFO PRODUK */}
        <motion.aside
          key={`info-${itemKey}`}
          initial={reduceMotion ? false : 'hidden'}
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } } }}
          className="min-w-0 rounded-2xl border border-[#E8DFD2] bg-[#F4EEE6]/70 p-6 sm:p-7 md:sticky md:top-24"
        >
          <motion.p
            variants={revealItem}
            className={`inline-flex items-center gap-2 text-[13px] font-medium ${isReady ? 'text-emerald-800' : 'text-[#6E3F22]'}`}
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              {isReady && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
              )}
              <span className={`relative inline-flex h-2 w-2 rounded-full ${isReady ? 'bg-emerald-500' : 'bg-[#6E3F22]'}`} />
            </span>
            {statusLabel}
          </motion.p>

          <motion.h1
            variants={revealItem}
            className="mt-4 text-[30px] font-medium leading-[1.12] tracking-[-0.015em] text-[#1B130D] [text-wrap:balance] sm:text-[36px]"
          >
            {titleMain}
            {titleNote && (
              <span className="mt-1.5 block text-[20px] font-normal tracking-[-0.01em] text-[#1B130D]/55 sm:text-[22px]">{titleNote}</span>
            )}
          </motion.h1>

          <motion.div variants={revealItem} className="mt-6 border-t border-[#1B130D]/12 pt-6">
            <p className="text-[28px] font-semibold tabular-nums tracking-[-0.015em] text-[#1B130D] sm:text-[30px]">
              {isCustomItem
                ? customItem.price > 0
                  ? `Estimasi ${formatRupiah(customItem.price)}`
                  : 'Harga menyesuaikan ukuran'
                : formatRupiah(product.price)}
            </p>
            <p className="mt-1 text-[12.5px] text-[#1B130D]/55">{priceNote}</p>
            {!isCustomItem && (avgRating || sold > 0) && (
              <p className="mt-2 flex items-center gap-2 text-[12.5px] text-[#1B130D]/55">
                {avgRating && (
                  <span className="inline-flex items-center gap-1 font-medium text-[#1B130D]">
                    <Star size={12} fill="currentColor" />
                    {avgRating}
                    <span className="font-normal text-[#1B130D]/50">({productReviews.length} ulasan)</span>
                  </span>
                )}
                {avgRating && sold > 0 && <span aria-hidden="true">·</span>}
                {sold > 0 && <span>Terjual {sold}×</span>}
              </p>
            )}
          </motion.div>

          {/* Tombol aksi */}
          <motion.div variants={revealItem} className="mt-6">
            {isOwner ? (
              <div className="rounded-lg border border-[#1B130D]/12 bg-white/50 p-4">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E3F22]">
                  <Crown size={13} /> Mode Pratinjau Owner
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#1B130D]/60">
                  Akun Owner hanya meninjau halaman produk dan tidak dapat mengajukan pemesanan.
                </p>
                <Link
                  to={isCustomItem ? '/admin/products?tab=custom' : '/admin/products'}
                  className="mt-4 flex h-11 w-full items-center justify-center rounded-lg bg-[#1B130D] px-5 text-[14px] font-medium text-white transition hover:bg-[#6E3F22]"
                >
                  Kelola di Dashboard Owner
                </Link>
              </div>
            ) : isCustomItem ? (
              <>
                <div className="flex gap-3">{primaryButton('Pesan Model Serupa', () => setQuickOrderCustom(customItem))}</div>
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <button type="button" onClick={() => navigate('/custom', { state: { fromPortfolio: customItem } })} className={linkClass}>
                    Ubah ukuran
                  </button>
                  {dot}
                  <a href={productWaLink} target="_blank" rel="noreferrer" className={`${linkClass} inline-flex items-center gap-0.5`}>
                    WhatsApp owner <ArrowUpRight size={14} strokeWidth={1.7} />
                  </a>
                  {dot}
                  <button
                    type="button"
                    onClick={() => openKoyoWith(`Saya mau tanya soal hasil custom ${customItem.name} (${customItem.size})`)}
                    className={linkClass}
                  >
                    Tanya Koyo
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex gap-3">
                  {primaryButton(isReady ? 'Pesan & Antar Sekarang' : 'Pesan Ulang (Pre-Order)', startOrder)}
                  <button
                    type="button"
                    onClick={handleFavorite}
                    aria-pressed={shownLiked}
                    aria-label={shownLiked ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                    title={shownLiked ? 'Tersimpan di favorit' : 'Simpan ke favorit'}
                    className={`grid size-12 shrink-0 place-items-center rounded-lg border transition-colors duration-300 ${
                      shownLiked
                        ? 'border-[#6E3F22]/45 bg-[#6E3F22]/[0.07] text-[#6E3F22]'
                        : 'border-[#1B130D]/80 text-[#1B130D] hover:bg-[#1B130D] hover:text-white'
                    }`}
                  >
                    <motion.span
                      key={shownLiked ? 'on' : 'off'}
                      initial={reduceMotion || !shownLiked ? false : { scale: 0.4 }}
                      animate={{ scale: [null, 1.35, 1] }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className="grid place-items-center"
                    >
                      <Heart size={18} strokeWidth={1.8} className={shownLiked ? 'fill-[#6E3F22]' : ''} />
                    </motion.span>
                  </button>
                </div>
                {loginPrompt && !user && (
                  <div className="mt-3 rounded-lg border border-[#1B130D]/12 bg-white/70 p-4">
                    <p className="text-[13px] text-[#1B130D]/75">
                      Masuk dengan akun Google untuk memesan dan memantau harga final di Pesanan Saya.
                    </p>
                    <div className="mt-3">
                      <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={() => toast.error('Login Google dibatalkan atau gagal.')}
                        shape="pill"
                        text="signin_with"
                        locale="id"
                      />
                    </div>
                  </div>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <button type="button" onClick={() => openKoyoWith(`Mau pesan ${product.name}`, product)} className={linkClass}>
                    Tanya Koyo
                  </button>
                  {dot}
                  <a href={productWaLink} target="_blank" rel="noreferrer" className={`${linkClass} inline-flex items-center gap-0.5`}>
                    WhatsApp owner <ArrowUpRight size={14} strokeWidth={1.7} />
                  </a>
                </div>
              </>
            )}
          </motion.div>

          {/* Cerita produk (buka-tutup) */}
          {panels.length > 0 && (
            <motion.div variants={revealItem} className="mt-6 border-t border-[#1B130D]/12">
              {panels.map((panel) => {
                const isOpen = openPanel === panel.id;
                return (
                  <div key={panel.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`panel-${panel.id}`}
                      onClick={() => setOpenPanel(isOpen ? null : panel.id)}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left text-[15px] font-medium text-[#1B130D] transition hover:text-[#6E3F22]"
                    >
                      {panel.title}
                      {isOpen ? <Minus size={17} strokeWidth={1.7} className="shrink-0" /> : <Plus size={17} strokeWidth={1.7} className="shrink-0" />}
                    </button>
                    <div
                      id={`panel-${panel.id}`}
                      className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                    >
                      <div className="overflow-hidden">
                        <div className="pb-2">{panel.body}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}

          {/* Feedback pemesan untuk karya custom */}
          {isCustomItem && customFeedbackText && (
            <motion.div variants={revealItem} className="mt-6 border-l-2 border-[#C69B3A] pl-4">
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
              <p className="font-heading mt-1.5 text-[15px] leading-relaxed text-[#1B130D]/80">&ldquo;{customFeedbackText}&rdquo;</p>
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