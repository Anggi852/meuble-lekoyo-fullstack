import { useEffect } from 'react';
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1];

// Lapisan "belum selesai": monokrom hangat yang lembut, supaya latar showroom yang ramai terlihat tenang.
const MUTED_PHOTO = 'grayscale(85%) sepia(28%) brightness(1.04) contrast(0.92) blur(1px)';
// Gambar 2D rancangan custom tetap tajam (tanpa blur) dan tetap selaras warnanya.
const MUTED_DRAWING = 'grayscale(85%) sepia(28%) brightness(1.04) contrast(0.92)';

// Tingkat 0..1 -> posisi batas dalam persen tinggi bingkai. Di 0 dan 1 batas (beserta gradasinya)
// digeser keluar bingkai, jadi tidak tersisa pinggiran samar di atas atau di bawah.
const toPct = (level) => (level >= 1 ? 112 : level <= 0 ? -12 : level * 100);

/**
 * Foto pesanan yang "terwarnai" sesuai tahap: bagian bawah berwarna asli, sisanya monokrom hangat.
 * Batasnya bergradasi lembut (±28px) dengan satu garis tipis emas yang ikut naik.
 * `children` digambar dua kali (lapisan monokrom & lapisan berwarna).
 */
export default function ProgressVisual({ level, crisp = false, children }) {
  const reduce = useReducedMotion();
  const target = toPct(level);
  const pct = useMotionValue(reduce ? target : toPct(0));

  useEffect(() => {
    if (reduce) {
      pct.set(target);
      return undefined;
    }
    const controls = animate(pct, target, { duration: 0.85, ease: EASE, delay: 0.15 });
    return () => controls.stop();
  }, [target, reduce, pct]);

  const mask = useMotionTemplate`linear-gradient(to top, #000 calc(${pct}% - 14px), transparent calc(${pct}% + 14px))`;
  const lineBottom = useMotionTemplate`${pct}%`;
  const lineOpacity = useTransform(pct, [-12, -1, 1, 99, 101, 112], [0, 0, 1, 1, 0, 0]);

  return (
    <div className="absolute inset-0">
      {/* Diperbesar sedikit agar tepi blur tidak memunculkan bingkai terang */}
      <div aria-hidden="true" className="absolute inset-0 scale-[1.03]" style={{ filter: crisp ? MUTED_DRAWING : MUTED_PHOTO }}>
        {children}
      </div>
      <div aria-hidden="true" className="absolute inset-0 bg-[#F2ECE3]/35" />
      <motion.div className="absolute inset-0" style={{ WebkitMaskImage: mask, maskImage: mask }}>
        {children}
      </motion.div>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 h-px"
        style={{
          bottom: lineBottom,
          opacity: lineOpacity,
          background: 'linear-gradient(90deg, transparent, rgba(198,155,58,0.8), transparent)',
        }}
      />
    </div>
  );
}
