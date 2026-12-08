import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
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
    <article className="group relative flex flex-col">
      {!isOwner && (
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          className="absolute right-2.5 top-2.5 z-10 grid h-8 w-8 place-items-center rounded-full bg-[#FAF6F0]/90 text-[#1B130D]/70 backdrop-blur-sm transition hover:bg-white hover:text-[#1B130D] active:scale-95"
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
        {/* Foto Produk Bersih (4:5) */}
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#EFE7DB]">
          <ResponsiveImage
            src={primaryPhoto}
            alt={product.name}
            widths={[400, 640, 900]}
            sizes="(max-width: 639px) 48vw, (max-width: 1023px) 32vw, 24vw"
            defaultWidth={640}
            className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          {secondaryPhoto && (
            <ResponsiveImage
              src={secondaryPhoto}
              alt={`${product.name} - ${photos[1]?.label || 'Sudut lain'}`}
              widths={[400, 640]}
              sizes="(max-width: 1023px) 32vw, 24vw"
              defaultWidth={640}
              className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover object-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 lg:block"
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

        {/* Info Editorial di Bawah Foto */}
        <div className="mt-3.5 flex flex-1 flex-col">
          <h3 className="line-clamp-2 text-[14px] font-medium leading-snug tracking-[-0.01em] text-[#1B130D] transition-colors group-hover:text-[#6E3F22] sm:text-[15px]">
            {product.name}
          </h3>

          <div className="mt-auto flex items-center justify-between gap-2 pt-3">
            <span className="inline-flex items-center rounded-full border border-[#1B130D]/20 px-3 py-1 text-[11px] font-medium text-[#1B130D]/80 transition group-hover:border-[#1B130D] group-hover:bg-[#1B130D] group-hover:text-[#FAF6F0]">
              Lihat Detail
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