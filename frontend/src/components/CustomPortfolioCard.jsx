import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Images, MapPin, Ruler, Sparkles, ArrowUpRight } from 'lucide-react';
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

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#C69B3A]/20 bg-[#1B130D] shadow-[0_2px_8px_rgba(27,19,13,0.14)] transition duration-300 ease-out hover:-translate-y-1 hover:border-[#C69B3A]/70 hover:shadow-[0_26px_50px_-22px_rgba(198,155,58,0.45)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <Link to={`/product/custom-${item.id}`} className="relative block aspect-[16/10] overflow-hidden bg-[#2A1E16] sm:aspect-[4/3]">
        <ResponsiveImage
          src={active.url}
          alt={`${item.name} — ${active.label}`}
          widths={[400, 640, 900]}
          sizes="(max-width: 639px) 94vw, (max-width: 1023px) 46vw, 24vw"
          defaultWidth={640}
          className="h-full w-full object-cover object-center transition duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1B130D]/90 via-[#1B130D]/15 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#C69B3A] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1B130D]">
            Pernah Dicustom
          </span>
          <span className="rounded-full bg-[#1B130D]/60 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E6C97A] ring-1 ring-[#C69B3A]/30 backdrop-blur-md">
            {item.category}
          </span>
        </div>

        <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#1B130D]/60 px-2.5 py-1 text-[11px] font-medium text-[#F3EBDD] ring-1 ring-white/10 backdrop-blur-md">
            {active.label}
          </span>
          {photos.length > 1 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1B130D]/65 px-2.5 py-1 text-[10.5px] font-semibold tabular-nums text-[#E6C97A] ring-1 ring-[#C69B3A]/30 backdrop-blur-md">
              <Images size={10} /> {safeIdx + 1}/{photos.length}
            </span>
          )}
        </div>

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Foto sebelumnya"
              className="absolute left-2.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-[#1B130D]/55 text-[#F3EBDD] ring-1 ring-[#C69B3A]/35 backdrop-blur-md transition hover:bg-[#1B130D]/80 hover:text-[#E6C97A] sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Foto berikutnya"
              className="absolute right-2.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-[#1B130D]/55 text-[#F3EBDD] ring-1 ring-[#C69B3A]/35 backdrop-blur-md transition hover:bg-[#1B130D]/80 hover:text-[#E6C97A] sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <Link to={`/product/custom-${item.id}`} className="group/title">
          <h4 className="font-heading text-[17px] font-medium leading-snug text-[#F3EBDD] transition-colors duration-300 group-hover:text-[#E6C97A]">
            {item.name}
          </h4>
        </Link>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#F3EBDD]/60">
          {item.size && (
            <span className="inline-flex items-center gap-1 font-semibold text-[#E6C97A]">
              <Ruler size={12} /> {item.size}
            </span>
          )}
          {item.city && (
            <span className="inline-flex items-center gap-1">
              <MapPin size={12} className="text-[#C69B3A]" /> {item.city}
            </span>
          )}
        </div>

        {item.finish && (
          <p className="mt-1.5 text-xs text-[#F3EBDD]/60">
            Finishing: <span className="font-semibold text-[#F3EBDD]">{item.finish}</span>
          </p>
        )}

        {item.description && (
          <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[#F3EBDD]/65">{item.description}</p>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-center gap-2 border-t border-[#C69B3A]/20 pt-4">
            <button
              type="button"
              onClick={() => onUseAsBase(item)}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#C69B3A] px-3 text-xs font-semibold text-[#1B130D] transition hover:bg-[#E6C97A]"
            >
              <Sparkles size={13} className="text-[#1B130D]" /> Pesan Serupa
            </button>
            <Link
              to={`/product/custom-${item.id}`}
              className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-full border border-[#F3EBDD]/25 px-3.5 text-xs font-medium text-[#F3EBDD] transition hover:border-[#E6C97A] hover:text-[#E6C97A]"
            >
              Detail <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
