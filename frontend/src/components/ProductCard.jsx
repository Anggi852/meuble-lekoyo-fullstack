import { Link } from 'react-router-dom';
import { ArrowUpRight, Heart } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/format';
import { getProductImages } from '../utils/image';

export default function ProductCard({ product }) {
  const { wishlist, toggleWishlist, isOwner } = useApp();
  const isPreOrder = product.stockStatus === 'Terjual';
  const isWishlisted = wishlist.some((item) => item.id === product.id);
  const photos = getProductImages(product);
  const primaryPhoto = photos[0]?.url || product.image;
  const secondaryPhoto = photos[1]?.url || null;

  return (
    <article className="group relative flex flex-col rounded-2xl border border-transparent p-2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:border-[#C69B3A]/30 hover:bg-white/85 hover:shadow-[0_22px_44px_-18px_rgba(27,19,13,0.16)]">
      {!isOwner && (
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          className="absolute right-4 top-4 z-10 grid h-8 w-8 place-items-center rounded-full bg-[#FAF6F0]/90 text-[#1B130D]/70 shadow-sm backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:bg-white hover:text-[#1B130D] active:scale-95"
          aria-label={isWishlisted ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          aria-pressed={isWishlisted}
        >
          <Heart
            size={14}
            strokeWidth={1.75}
            className={isWishlisted ? 'fill-red-500 text-red-500' : ''}
          />
        </button>
      )}

      <Link to={`/product/${product.id}`} className="flex flex-1 flex-col">
        {/* Foto Produk (4:5) dengan Zoom & Crossfade */}
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#EFE7DB]">
          <ResponsiveImage
            src={primaryPhoto}
            alt={product.name}
            widths={[400, 640, 900]}
            sizes="(max-width: 639px) 48vw, (max-width: 1023px) 32vw, 24vw"
            defaultWidth={640}
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
          />
          {secondaryPhoto && (
            <ResponsiveImage
              src={secondaryPhoto}
              alt={`${product.name} - ${photos[1]?.label || 'Sudut lain'}`}
              widths={[400, 640]}
              sizes="(max-width: 1023px) 32vw, 24vw"
              defaultWidth={640}
              className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover object-center opacity-0 transition-all duration-500 ease-out group-hover:scale-[1.06] group-hover:opacity-100 lg:block"
            />
          )}

          {/* Label Status Minimalis di Pojok Kiri Atas */}
          {isPreOrder ? (
            <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F0]/90 px-2.5 py-0.5 text-[10.5px] font-medium text-[#5C4E43] backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#9A8570]" aria-hidden="true" />
              Pre-Order
            </span>
          ) : (
            <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F0]/95 px-2.5 py-0.5 text-[10.5px] font-medium text-emerald-800 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
              Ready di Toko
            </span>
          )}
        </div>

        {/* Info Produk */}
        <div className="mt-3 flex flex-1 flex-col px-1 pb-1">
          <h3 className="line-clamp-2 text-[14px] font-medium leading-snug tracking-[-0.01em] text-[#1B130D] transition-colors duration-300 group-hover:text-[#6E3F22] sm:text-[15px]">
            {product.name}
          </h3>

          <div className="mt-auto flex items-center justify-between gap-2 pt-3">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#1B130D]/15 px-3 py-1 text-[11px] font-medium text-[#1B130D]/80 transition-all duration-300 group-hover:border-[#1B130D] group-hover:bg-[#1B130D] group-hover:text-[#FAF6F0]">
              <span>Detail</span>
              <ArrowUpRight
                size={12}
                className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </span>
            <p className="shrink-0 text-[13px] font-semibold tracking-[-0.01em] text-[#1B130D] sm:text-sm">
              {formatRupiah(product.price)}
            </p>
          </div>
        </div>
      </Link>
    </article>
  );
}