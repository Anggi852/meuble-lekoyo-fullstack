import { Link } from 'react-router-dom';
import {
  Heart,
  Clock,
  ShoppingBag,
  Sparkles,
  ArrowUpRight,
  Images,
  CheckCircle2,
  Truck,
} from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/format';
import { getProductImages } from '../utils/image';

export default function ProductCard({ product }) {
  const { wishlist, toggleWishlist, soldOf, openKoyoWith, isOwner } = useApp();
  const sold = soldOf(product.id).total;
  const isPreOrder = product.stockStatus === 'Terjual';
  const isWishlisted = wishlist.some((item) => item.id === product.id);
  const photos = getProductImages(product);
  const primaryPhoto = photos[0]?.url || product.image;
  const secondaryPhoto = photos[1]?.url || null;

  return (
    <article className="card-alive group relative flex flex-col overflow-hidden">
      {!isOwner && (
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full border border-line bg-white shadow-soft transition hover:border-espresso active:scale-95"
          aria-label={isWishlisted ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          aria-pressed={isWishlisted}
        >
          <Heart size={18} className={isWishlisted ? 'fill-red-500 text-red-500' : 'text-bark/75'} />
        </button>
      )}

      <Link to={`/product/${product.id}`} className="flex flex-1 flex-col">
        <div className="relative aspect-[4/3] overflow-hidden bg-sand">
          <ResponsiveImage
            src={primaryPhoto}
            alt={product.name}
            widths={[400, 640, 900]}
            sizes="(max-width: 639px) 94vw, (max-width: 1023px) 46vw, 24vw"
            defaultWidth={640}
            className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
          {secondaryPhoto && (
            <ResponsiveImage
              src={secondaryPhoto}
              alt={`${product.name} - ${photos[1]?.label || 'Sudut lain'}`}
              widths={[400, 640]}
              sizes="(max-width: 1023px) 46vw, 24vw"
              defaultWidth={640}
              className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover object-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 lg:block"
            />
          )}

          <span className="absolute left-3 top-3 rounded-full bg-espresso px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-cream">
            {product.category}
          </span>

          {photos.length > 1 && (
            <span className="absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-espresso">
              <Images size={11} className="text-teak" /> {photos.length} foto
            </span>
          )}

          {isPreOrder ? (
            <span className="absolute bottom-2.5 left-3 inline-flex items-center gap-1 rounded-full bg-espresso px-2.5 py-1 text-[11px] font-semibold text-cream">
              <Clock size={11} className="text-gold-light" /> PO
            </span>
          ) : (
            <span className="absolute bottom-2.5 left-3 inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white">
              <CheckCircle2 size={11} /> Ready di Toko
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <h3 className="font-heading text-lg font-bold leading-snug text-espresso transition-colors group-hover:text-teak">
            {product.name}
          </h3>
          <p className="mt-1 text-lg font-bold tracking-tight text-teak sm:text-xl">
            {formatRupiah(product.price)}
          </p>
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
            {product.description}
          </p>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
            {isPreOrder ? (
              <span className="flex items-center gap-1.5 font-medium">
                <Clock size={14} className="text-teak" /> PO ±{product.productionTime || '2 bulan'}
              </span>
            ) : (
              <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
                <Truck size={14} /> Siap Antar
              </span>
            )}

            {sold > 0 ? (
              <span className="flex items-center gap-1 rounded-full border border-line bg-sand px-2.5 py-0.5 font-semibold text-espresso">
                <ShoppingBag size={12} /> Terjual {sold}×
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 font-semibold text-espresso transition-transform group-hover:translate-x-0.5">
                Detail <ArrowUpRight size={14} />
              </span>
            )}
          </div>
        </div>
      </Link>

      {!isOwner && (
        <div className="border-t border-line bg-cream px-4 py-2.5 lg:hidden">
          <button
            type="button"
            onClick={() => openKoyoWith(`Mau pesan ${product.name}`, product)}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-xs font-semibold text-espresso active:scale-[0.98]"
          >
            <Sparkles size={13} className="text-teak" /> Tanya / Pesan lewat Koyo
          </button>
        </div>
      )}
    </article>
  );
}