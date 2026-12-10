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
    // Gambar ditempel di bawah selebar bingkai (tidak diperbesar, jadi label ukuran tidak terpotong);
    // latar di atasnya sewarna dinding gambar sehingga menyatu. Denah mini & cahaya lampu disembunyikan.
    <div className="relative h-full w-full overflow-hidden bg-[#FCF8F1]">
      <Suspense fallback={null}>
        <div className="absolute inset-x-0 bottom-0 [&_.lk-glow]:hidden [&_.lk-minimap]:hidden">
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
