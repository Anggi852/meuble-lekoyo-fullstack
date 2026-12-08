import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { getProductImages } from '../utils/image';

export default function CustomPortfolioCard({ item, onUseAsBase }) {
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
    <article className="group flex h-full flex-col">
      <Link
        to={`/product/custom-${item.id}`}
        className="relative block aspect-[4/5] w-full overflow-hidden rounded-md bg-[#EFECE6]"
      >
        <ResponsiveImage
          src={active.url}
          alt={`${item.name} — ${active.label}`}
          widths={[400, 640, 900]}
          sizes="(max-width: 639px) 48vw, (max-width: 1023px) 32vw, 24vw"
          defaultWidth={640}
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
        />

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Foto sebelumnya"
              className="absolute left-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md bg-[#FAF6F0]/85 text-[#1B130D] backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft size={15} strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Foto berikutnya"
              className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md bg-[#FAF6F0]/85 text-[#1B130D] backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight size={15} strokeWidth={1.6} />
            </button>
            <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-sm bg-[#1B130D]/65 px-2 py-0.5 text-[10.5px] font-medium tabular-nums text-[#FAF6F0] backdrop-blur-sm sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
              {safeIdx + 1}/{photos.length}
            </span>
          </>
        )}
      </Link>

      <div className="mt-3 flex flex-1 flex-col">
        <Link to={`/product/custom-${item.id}`} className="block">
          <h4 className="line-clamp-2 text-[14px] font-medium leading-snug tracking-[-0.01em] text-[#1B130D] transition-colors group-hover:text-[#6E3F22] sm:text-[15px]">
            {item.name}
          </h4>
        </Link>

        {metaLine && (
          <p className="mt-1 truncate text-xs text-[#1B130D]/55">{metaLine}</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#1B130D]/10 pt-3 mt-3">
          {onUseAsBase ? (
            <button
              type="button"
              onClick={() => onUseAsBase(item)}
              className="text-xs font-medium text-[#1B130D] underline underline-offset-4 transition hover:text-[#6E3F22]"
            >
              Pesan serupa
            </button>
          ) : (
            <span className="text-xs text-[#1B130D]/45">Arsip Custom</span>
          )}

          <Link
            to={`/product/custom-${item.id}`}
            className="inline-flex items-center gap-0.5 text-xs text-[#1B130D]/55 transition hover:text-[#1B130D]"
          >
            Detail <ArrowUpRight size={13} strokeWidth={1.6} />
          </Link>
        </div>
      </div>
    </article>
  );
}