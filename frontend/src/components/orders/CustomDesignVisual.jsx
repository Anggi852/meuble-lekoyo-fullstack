import { lazy, Suspense } from 'react';
import { sketchOf } from './orderSteps';

// Dimuat terpisah: gambar 2D hanya dibutuhkan bila ada pesanan custom tanpa sketsa.
const FurniturePreview = lazy(() => import('../FurniturePreview'));

/**
 * Gambar pesanan custom: sketsa dari pembeli bila dilampirkan,
 * selain itu gambar 2D (tampak depan) dari rancangan yang dibuat di halaman Custom.
 */
export default function CustomDesignVisual({ custom, alt }) {
  const sketch = sketchOf(custom);
  if (sketch) return <img src={sketch} alt={`Sketsa ${alt}`} className="h-full w-full object-cover" />;
  const d = custom?.design;
  if (!d?.type || !d?.dims) return null;
  return (
    // Gambar ditempel di bawah dan sedikit diperbesar; latar di atasnya sewarna dinding gambar,
    // jadi menyatu tanpa terlihat seperti kotak di dalam kotak. Denah mini di pojok disembunyikan (akan terpotong).
    <div className="relative h-full w-full overflow-hidden bg-[#FCF8F1]">
      <Suspense fallback={null}>
        <div className="absolute bottom-0 left-1/2 w-[130%] -translate-x-1/2 [&_.lk-minimap]:hidden">
          <FurniturePreview
            type={d.type}
            dims={d.dims}
            opts={d.opts || {}}
            finish={d.finish}
            sheen={d.sheen}
            view="front"
            showScale={false}
          />
        </div>
      </Suspense>
    </div>
  );
}
