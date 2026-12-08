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
          className="absolute right-2.5 top-2.5 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/85 text-[#1B130D]/70 backdrop-blur-sm transition hover:bg-white hover:text-[#1B130D] active:scale-95"
          aria-label={isWishlisted ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          aria-pressed={isWishlisted}
        >
          <Heart
            size={15}
            strokeWidth={1.75}
            className={isWishlisted ? 'fill-red-500 text-red-500' : ''}
          />
        </button>
      )}

      <Link to={`/product/${product.id}`} className="flex flex-1 flex-col">
        {/* Foto Produk Bersih (4:5 seperti sketsa) */}
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-[#F2ECE3]">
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
        </div>

        {/* Info Minimalis: Judul, Harga & Status Ready */}
        <div className="mt-3 flex flex-1 flex-col gap-1.5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 text-[13.5px] font-medium leading-snug tracking-[-0.01em] text-[#1B130D] transition-colors group-hover:text-[#6E3F22] sm:text-sm">
              {product.name}
            </h3>
            <p className="shrink-0 text-[13.5px] font-semibold tracking-[-0.01em] text-[#1B130D] sm:text-sm">
              {formatRupiah(product.price)}
            </p>
          </div>

          <div className="mt-auto pt-0.5">
            {isPreOrder ? (
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#7D6D5D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#B59E84]" aria-hidden="true" />
                Pre-Order
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50/90 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                Ready di Toko
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}