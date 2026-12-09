import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { ArrowRight, Heart } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/format';
import { getProductImages } from '../utils/image';
import useCardTilt from '../hooks/useCardTilt';
import { isPlainClick, navigateWithTransition, productPhotoStyle } from '../utils/viewTransition';

const MAX_PHOTOS = 4;
const HOVER_DELAY_MS = 500; // kursor diam sebentar dulu sebelum foto mulai berganti
const CYCLE_MS = 1300; // lama tiap foto saat berganti otomatis

// Foto memudar halus ke putih, jadi tidak ada garis batas tegas antara foto dan area nama.
const PHOTO_FADE =
  'linear-gradient(to bottom, rgba(255,255,255,0) 0%, rgba(255,255,255,0.5) 42%, rgba(255,255,255,0.9) 72%, #fff 100%)';
// Latar area nama ikut memudar lalu putih penuh, menutup tepi bawah foto agar tidak muncul garis tipis.
const BODY_FADE = 'linear-gradient(to bottom, rgba(255,255,255,0) 0, #fff 20px)';
const STATUS_SHADE = 'radial-gradient(ellipse at top left, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0) 70%)';

/**
 * @param {object} props
 * @param {object} props.product
 * @param {import('framer-motion').MotionValue<number>} [props.reveal]
 *   Opsional, dari katalog: 0 = kartu baru mulai muncul saat scroll, 1 = sudah tampil penuh.
 */
export default function ProductCard({ product, reveal }) {
  const { wishlist, toggleWishlist, isOwner } = useApp();
  const tilt = useCardTilt();
  const navigate = useNavigate();
  const { canHover, reduceMotion } = tilt;

  const isPreOrder = product.stockStatus === 'Terjual';
  const isWishlisted = wishlist.some((item) => item.id === product.id);
  const photos = getProductImages(product).slice(0, MAX_PHOTOS);
  if (photos.length === 0 && product.image) photos.push({ url: product.image, label: 'Tampak Depan' });
  const count = photos.length;

  const [active, setActive] = useState(0);
  const [extraLoaded, setExtraLoaded] = useState(false);
  const timersRef = useRef({ delay: null, interval: null });

  // Saat kartu muncul karena scroll, foto ikut "zoom out" ke ukuran normal.
  const fullyShown = useMotionValue(1);
  const photoScale = useTransform(reveal ?? fullyShown, [0, 1], [1.28, 1]);

  const stopCycle = () => {
    clearTimeout(timersRef.current.delay);
    clearInterval(timersRef.current.interval);
    timersRef.current = { delay: null, interval: null };
  };

  // Bersihkan timer saat kartu hilang (ganti kategori / halaman).
  useEffect(() => {
    const timers = timersRef;
    return () => {
      clearTimeout(timers.current.delay);
      clearInterval(timers.current.interval);
    };
  }, []);

  // Desktop: arahkan kursor ke foto & diam sebentar -> foto berganti otomatis 1 -> 2 -> 3.
  const handleImageEnter = () => {
    if (!canHover || count < 2) return;
    setExtraLoaded(true);
    if (reduceMotion) return;
    stopCycle();
    timersRef.current.delay = setTimeout(() => {
      setActive(1);
      timersRef.current.interval = setInterval(() => {
        setActive((i) => (i + 1) % count);
      }, CYCLE_MS);
    }, HOVER_DELAY_MS);
  };

  const handleImageLeave = () => {
    stopCycle();
    setActive(0);
  };

  const imageSizes = '(max-width: 767px) 48vw, (max-width: 1023px) 32vw, 270px';

  return (
    <motion.article
      {...tilt.handlers}
      style={tilt.cardStyle}
      className="group relative flex h-full flex-col overflow-hidden border border-[#141414]/[0.08] bg-white shadow-[0_1px_2px_rgba(20,20,20,0.04)] transition-shadow duration-500 ease-out hover:shadow-[0_30px_60px_-30px_rgba(27,19,13,0.45)]"
    >
      {!isOwner && (
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          className={`absolute right-0 top-0 z-20 grid h-10 w-10 place-items-center bg-white/85 text-[#141414] backdrop-blur-md transition duration-300 hover:bg-white hover:text-[#6E3F22] active:scale-90 ${
            isWishlisted || !canHover ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
          }`}
          aria-label={isWishlisted ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          aria-pressed={isWishlisted}
        >
          <Heart size={16} strokeWidth={1.7} className={isWishlisted ? 'fill-[#6E3F22] text-[#6E3F22]' : ''} />
        </button>
      )}

      <Link
        to={`/product/${product.id}`}
        onClick={(e) => {
          // Foto kartu "terbang" menjadi foto utama di halaman detail.
          if (!isPlainClick(e)) return;
          e.preventDefault();
          navigateWithTransition(navigate, `/product/${product.id}`);
        }}
        className="flex flex-1 flex-col focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#6E3F22]"
      >
        <div
          className="relative aspect-[4/5] w-full overflow-hidden bg-[#F1EEE8]"
          style={productPhotoStyle('p', product.id)}
          onMouseEnter={handleImageEnter}
          onMouseLeave={handleImageLeave}
        >
          {/* Lapisan foto sedikit lebih besar dari bingkainya agar bisa bergeser saat kartu miring */}
          <motion.div
            className={`absolute ${tilt.enabled ? '-inset-4' : 'inset-0'}`}
            style={{ ...tilt.photoStyle, scale: photoScale }}
          >
            {canHover ? (
              // Desktop: foto bertumpuk, berganti halus dengan efek memudar.
              photos.map((photo, idx) => {
                if (idx > 0 && !extraLoaded) return null;
                const isActive = idx === active;
                return (
                  <div
                    key={`${photo.url}-${idx}`}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 transition-opacity duration-500 ease-out ${
                      isActive ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    <ResponsiveImage
                      src={photo.url}
                      alt={idx === 0 ? product.name : ''}
                      widths={[400, 640, 900]}
                      sizes={imageSizes}
                      defaultWidth={640}
                      {...(idx > 0 ? { loading: 'eager' } : {})}
                      className="h-full w-full object-cover object-center transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                    />
                  </div>
                );
              })
            ) : (
              // HP / layar sentuh: geser foto ke samping.
              <div className="no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain">
                {photos.map((photo, idx) => (
                  <div key={`${photo.url}-${idx}`} className="h-full w-full shrink-0 snap-center">
                    <ResponsiveImage
                      src={photo.url}
                      alt={idx === 0 ? product.name : `${product.name} - ${photo.label || `Foto ${idx + 1}`}`}
                      widths={[400, 640, 900]}
                      sizes={imageSizes}
                      defaultWidth={640}
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Kilau cahaya yang mengikuti kursor */}
          {tilt.enabled && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[4]"
              style={tilt.glareStyle}
            />
          )}

          {/* Foto memudar ke putih sebagai pembatas dengan area nama */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[40%]"
            style={{ backgroundImage: PHOTO_FADE }}
          />

          {/* Bayangan halus di pojok kiri atas agar tulisan status tetap terbaca di foto yang terang */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-[6] h-24 w-44"
            style={{ backgroundImage: STATUS_SHADE }}
          />

          {/* Status stok: tulisan saja (tanpa kotak) dengan titik bulat */}
          <span className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.55)] sm:left-4 sm:top-4">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${
                isPreOrder
                  ? 'bg-[#E6C97A] shadow-[0_0_8px_rgba(230,201,122,0.9)]'
                  : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
              }`}
            />
            {isPreOrder ? 'Pre-order' : 'Ready'}
          </span>
        </div>

        {/* Area nama sedikit naik ke bagian foto yang sudah memudar */}
        <div className="relative z-10 -mt-6 flex min-w-0 flex-1 flex-col px-4 pb-4 sm:-mt-8 sm:px-[18px] sm:pb-[18px]" style={{ backgroundImage: BODY_FADE }}>
          {product.category && (
            <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#6E3F22]">
              {product.category}
            </p>
          )}
          <h3 className="font-heading mt-1.5 line-clamp-2 text-[15px] font-medium leading-snug text-[#141414] transition-colors duration-300 group-hover:text-[#6E3F22] sm:text-[17px]">
            {product.name}
          </h3>

          <div className="mt-auto pt-3.5">
            {/* Garis tipis yang memanjang penuh saat kartu di-hover */}
            <span aria-hidden="true" className="relative mb-3 block h-px w-full bg-[#141414]/10">
              <span className="absolute inset-y-0 left-0 w-1/4 bg-[#141414] transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:w-full motion-reduce:transition-none" />
            </span>
            <div className="flex items-end justify-between gap-2">
              <p className="text-[15px] font-semibold tabular-nums tracking-tight text-[#141414] sm:text-base">
                {formatRupiah(product.price)}
              </p>
              {canHover && (
                <span className="inline-flex shrink-0 -translate-x-1 items-center gap-1 text-xs font-medium text-[#6E3F22] opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100">
                  Detail <ArrowRight size={13} strokeWidth={1.8} />
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
