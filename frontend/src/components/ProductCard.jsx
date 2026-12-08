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
          className={`absolute right-2.5 top-2.5 z-10 grid h-8 w-8 place-items-center bg-[#FAF6F0]/85 text-[#1B130D]/75 backdrop-blur-sm transition-all duration-300 hover:bg-white hover:text-[#1B130D] active:scale-95 ${
            isWishlisted ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
          aria-label={isWishlisted ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          aria-pressed={isWishlisted}
        >
          <Heart
            size={14}
            strokeWidth={1.6}
            className={isWishlisted ? 'fill-red-500 text-red-500' : ''}
          />
        </button>
      )}

      <Link to={`/product/${product.id}`} className="flex flex-1 flex-col">
        {/* Foto Bersih Tanpa Stiker & Tanpa Sudut Membulat Berlebihan */}
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#EFE7DB]">
          <ResponsiveImage
            src={primaryPhoto}
            alt={product.name}
            widths={[400, 640, 900]}
            sizes="(max-width: 639px) 48vw, (max-width: 1023px) 32vw, 24vw"
            defaultWidth={640}
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
          />
          {secondaryPhoto && (
            <ResponsiveImage
              src={secondaryPhoto}
              alt={`${product.name} - ${photos[1]?.label || 'Sudut lain'}`}
              widths={[400, 640]}
              sizes="(max-width: 1023px) 32vw, 24vw"
              defaultWidth={640}
              className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover object-center opacity-0 transition-all duration-500 ease-out group-hover:scale-[1.05] group-hover:opacity-100 lg:block"
            />
          )}
        </div>

        {/* Info Tipografi Bersih */}
        <div className="mt-3 flex flex-1 flex-col">
          <h3 className="line-clamp-2 text-[13.5px] font-medium leading-snug text-[#1B130D] transition-colors duration-300 group-hover:text-[#6E3F22] sm:text-sm">
            {product.name}
          </h3>

          <div className="mt-auto flex items-baseline justify-between gap-2 pt-2">
            <p className="text-[13.5px] font-semibold text-[#1B130D] sm:text-sm">
              {formatRupiah(product.price)}
            </p>

            {isPreOrder ? (
              <span className="shrink-0 text-[11px] font-normal text-[#7D6D5D]">
                Pre-Order
              </span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                Ready
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}