import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { getProductImages } from '../utils/image';
import useCardTilt from '../hooks/useCardTilt';
import { isPlainClick, navigateWithTransition, productPhotoStyle } from '../utils/viewTransition';

// Sama dengan kartu produk: foto memudar halus ke putih, tanpa garis batas tegas.
const PHOTO_FADE =
  'linear-gradient(to bottom, rgba(255,255,255,0) 0%, rgba(255,255,255,0.5) 42%, rgba(255,255,255,0.9) 72%, #fff 100%)';
// Latar area nama ikut memudar lalu putih penuh, menutup tepi bawah foto agar tidak muncul garis tipis.
const BODY_FADE = 'linear-gradient(to bottom, rgba(255,255,255,0) 0, #fff 20px)';

export default function CustomPortfolioCard({ item, onUseAsBase }) {
  const tilt = useCardTilt();
  const navigate = useNavigate();
  const photos = getProductImages(item);
  const [idx, setIdx] = useState(0);
  const safeIdx = Math.min(idx, Math.max(0, photos.length - 1));
  const active = photos[safeIdx] || { url: '/toko-mobile.jpg', label: 'Tampak Depan' };

  const prev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIdx((i) => (i - 1 + photos.length) % photos.length);
  };
  const next = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIdx((i) => (i + 1) % photos.length);
  };

  const metaLine = [item.size, item.finish || item.city].filter(Boolean).join(' · ');

  return (
    <motion.article
      {...tilt.handlers}
      style={tilt.cardStyle}
      className="group relative flex h-full flex-col overflow-hidden border border-[#141414]/[0.08] bg-white shadow-[0_1px_2px_rgba(20,20,20,0.04)] transition-shadow duration-500 ease-out hover:shadow-[0_30px_60px_-30px_rgba(27,19,13,0.45)]"
    >
      <Link
        to={`/product/custom-${item.id}`}
        onClick={(e) => {
          if (!isPlainClick(e)) return;
          e.preventDefault();
          navigateWithTransition(navigate, `/product/custom-${item.id}`);
        }}
        style={productPhotoStyle('c', item.id)}
        className="relative block aspect-[4/5] w-full overflow-hidden bg-[#F1EEE8] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#6E3F22]"
      >
        <motion.div
          className={`absolute ${tilt.enabled ? '-inset-4' : 'inset-0'}`}
          style={tilt.photoStyle}
        >
          <ResponsiveImage
            src={active.url}
            alt={`${item.name} — ${active.label}`}
            widths={[400, 640, 900]}
            sizes="(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 24vw"
            defaultWidth={640}
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        </motion.div>

        {tilt.enabled && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[4]"
            style={tilt.glareStyle}
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[40%]"
          style={{ backgroundImage: PHOTO_FADE }}
        />

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Foto sebelumnya"
              className="absolute left-0 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center bg-white/85 text-[#141414] backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft size={15} strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Foto berikutnya"
              className="absolute right-0 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center bg-white/85 text-[#141414] backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight size={15} strokeWidth={1.6} />
            </button>
            <span className="pointer-events-none absolute right-0 top-0 z-10 bg-white/90 px-2.5 py-1.5 text-[10.5px] font-semibold tabular-nums text-[#141414] backdrop-blur-sm sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
              {safeIdx + 1}/{photos.length}
            </span>
          </>
        )}
      </Link>

      {/* Area nama sedikit naik ke bagian foto yang sudah memudar */}
      <div className="relative z-10 -mt-6 flex min-w-0 flex-1 flex-col px-4 pb-4 sm:-mt-8 sm:px-[18px] sm:pb-[18px]" style={{ backgroundImage: BODY_FADE }}>
        <Link to={`/product/custom-${item.id}`} className="block">
          <h4 className="font-heading line-clamp-2 text-[15px] font-medium leading-snug text-[#141414] transition-colors duration-300 group-hover:text-[#6E3F22] sm:text-[17px]">
            {item.name}
          </h4>
        </Link>

        {metaLine && <p className="mt-1 truncate text-xs text-[#141414]/55">{metaLine}</p>}

        <div className="mt-auto pt-3.5">
          <span aria-hidden="true" className="relative mb-3 block h-px w-full bg-[#141414]/10">
            <span className="absolute inset-y-0 left-0 w-1/4 bg-[#141414] transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:w-full motion-reduce:transition-none" />
          </span>
          <div className="flex items-center justify-between gap-2">
            {onUseAsBase ? (
              <button
                type="button"
                onClick={() => onUseAsBase(item)}
                className="text-xs font-medium text-[#141414] underline underline-offset-4 transition hover:text-[#6E3F22]"
              >
                Pesan serupa
              </button>
            ) : (
              <span className="text-xs text-[#141414]/45">Arsip Custom</span>
            )}

            <Link
              to={`/product/custom-${item.id}`}
              className="inline-flex items-center gap-0.5 text-xs font-medium text-[#141414]/60 transition hover:text-[#6E3F22]"
            >
              Detail <ArrowUpRight size={13} strokeWidth={1.6} />
            </Link>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
