import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/format';
import { getProductImages } from '../utils/image';

const MAX_PHOTOS = 4;
const HOVER_DELAY_MS = 500; // kursor diam sebentar dulu sebelum foto mulai berganti
const CYCLE_MS = 1300; // lama tiap foto saat berganti otomatis

function useMatchMedia(query) {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mql = window.matchMedia(query);
    const onChange = (e) => setMatches(e.matches);
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, [query]);
  return matches;
}

export default function ProductCard({ product }) {
  const { wishlist, toggleWishlist, isOwner } = useApp();
  const canHover = useMatchMedia('(hover: hover) and (pointer: fine)');
  const reduceMotion = useMatchMedia('(prefers-reduced-motion: reduce)');

  const isPreOrder = product.stockStatus === 'Terjual';
  const isWishlisted = wishlist.some((item) => item.id === product.id);
  const photos = getProductImages(product).slice(0, MAX_PHOTOS);
  if (photos.length === 0 && product.image) photos.push({ url: product.image, label: 'Tampak Depan' });
  const count = photos.length;

  const [active, setActive] = useState(0);
  const [extraLoaded, setExtraLoaded] = useState(false);
  const timersRef = useRef({ delay: null, interval: null });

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
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-[#C69B3A]/20 bg-[#1B130D] shadow-[0_2px_8px_rgba(27,19,13,0.14)] transition duration-300 ease-out hover:-translate-y-1 hover:border-[#C69B3A]/70 hover:shadow-[0_26px_50px_-22px_rgba(198,155,58,0.45)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      {!isOwner && (
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          className={`absolute right-2.5 top-2.5 z-20 grid h-9 w-9 place-items-center rounded-full bg-[#1B130D]/55 text-[#F3EBDD] ring-1 ring-[#C69B3A]/35 backdrop-blur-md transition duration-300 hover:bg-[#1B130D]/80 hover:text-[#E6C97A] active:scale-90 ${
            isWishlisted || !canHover ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
          }`}
          aria-label={isWishlisted ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          aria-pressed={isWishlisted}
        >
          <Heart size={15} strokeWidth={1.7} className={isWishlisted ? 'fill-[#E6C97A] text-[#E6C97A]' : ''} />
        </button>
      )}

      <Link to={`/product/${product.id}`} className="flex flex-1 flex-col focus-visible:outline-none">
        <div
          className="relative aspect-[4/5] w-full overflow-hidden bg-[#2A1E16]"
          onMouseEnter={handleImageEnter}
          onMouseLeave={handleImageLeave}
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

          {/* Gradasi gelap: foto menyatu halus ke badan kartu */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-1/4 bg-gradient-to-t from-[#1B130D]/90 via-[#1B130D]/30 to-transparent"
          />

          <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#1B130D]/60 px-2.5 py-1 text-[11px] font-medium text-[#F3EBDD] ring-1 ring-white/10 backdrop-blur-md">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${isPreOrder ? 'bg-[#E6C97A]' : 'bg-emerald-400'}`}
            />
            {isPreOrder ? 'Pre-order' : 'Ready'}
          </span>
        </div>

        <div className="flex flex-1 flex-col px-4 pb-4 pt-3 sm:px-[18px] sm:pb-[18px]">
          {product.category && (
            <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#C69B3A]">
              {product.category}
            </p>
          )}
          <h3 className="font-heading mt-1.5 line-clamp-2 text-[15px] font-medium leading-snug text-[#F3EBDD] transition-colors duration-300 group-hover:text-[#E6C97A] sm:text-[17px]">
            {product.name}
          </h3>

          <div className="mt-auto pt-3.5">
            <span
              aria-hidden="true"
              className="mb-3 block h-px w-full bg-gradient-to-r from-[#C69B3A]/60 via-[#C69B3A]/20 to-transparent"
            />
            <div className="flex items-end justify-between gap-2">
              <p className="text-[15px] font-semibold tabular-nums tracking-tight text-[#E6C97A] sm:text-base">
                {formatRupiah(product.price)}
              </p>
              {canHover && (
                <span className="inline-flex shrink-0 -translate-x-1 items-center gap-1 text-xs font-medium text-[#F3EBDD]/70 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:text-[#E6C97A] group-hover:opacity-100">
                  Detail <ArrowRight size={13} strokeWidth={1.8} />
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}