import { useEffect, useId } from 'react';
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1];

// Topeng bergelombang: setengah atas transparan, tepi gelombang di tengah, setengah bawah penuh.
const WAVE = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 400' preserveAspectRatio='none'><path d='M0 200 C27 194 53 194 80 200 S133 206 160 200 V400 H0 Z' fill='black'/></svg>",
)}")`;

// Topeng setinggi 220% bingkai: posisi-y p% menaruh tepi gelombang di ketinggian f = 1,2p - 0,1 dari bawah.
// f dibatasi -0,08..1,08 supaya di kedua ujung gelombangnya keluar bingkai (tidak tersisa pinggiran).
const toPos = (f) => ((Math.min(1.08, Math.max(-0.08, f)) + 0.1) / 1.2) * 100;

const MASK = {
  WebkitMaskImage: WAVE,
  maskImage: WAVE,
  WebkitMaskRepeat: 'repeat-x',
  maskRepeat: 'repeat-x',
  WebkitMaskSize: '160px 220%',
  maskSize: '160px 220%',
};

/**
 * Foto pesanan: sketsa pensil di atas kertas berpetak, lalu warna aslinya naik dari bawah sampai
 * tingkat tahap pesanan (level 0..1; 1 = selesai, berwarna penuh). Tepinya bergelombang pelan seperti
 * pelitur yang sedang dioles, dengan garis kilap tipis. `children` digambar dua kali (sketsa & berwarna).
 */
export default function SketchReveal({ level, children }) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const target = level >= 1 ? 1.08 : level;
  const f = useMotionValue(reduce ? target : -0.08);

  useEffect(() => {
    if (reduce) {
      f.set(target);
      return undefined;
    }
    const controls = animate(f, target, { duration: 1.6, ease: EASE, delay: 0.2 });
    return () => controls.stop();
  }, [target, reduce, f]);

  const colorY = useTransform(f, (v) => `${toPos(v)}%`);
  const bandY = useTransform(f, (v) => `${toPos(v + 0.016)}%`);
  const colorPos = useMotionTemplate`var(--lk-wx, 0px) ${colorY}`;
  const bandPos = useMotionTemplate`calc(var(--lk-wx, 0px) + 40px) ${bandY}`;

  return (
    <div className={`absolute inset-0 overflow-hidden ${reduce ? '' : 'lk-sketch-live'}`}>
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        {/* Foto -> goresan pensil (metode "dodge"): abu-abu, dibalik, dikaburkan, lalu dibagi */}
        <filter id={`pencil-${uid}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0" result="g" />
          <feComponentTransfer in="g" result="inv">
            <feFuncR type="table" tableValues="1 0" />
            <feFuncG type="table" tableValues="1 0" />
            <feFuncB type="table" tableValues="1 0" />
          </feComponentTransfer>
          <feGaussianBlur in="inv" stdDeviation="2.4" result="b" />
          <feBlend in="b" in2="g" mode="color-dodge" result="d" />
          <feComponentTransfer in="d">
            <feFuncR type="gamma" exponent="2.6" />
            <feFuncG type="gamma" exponent="2.7" />
            <feFuncB type="gamma" exponent="2.9" />
          </feComponentTransfer>
        </filter>
      </svg>
      <div aria-hidden="true" className="lk-sketch-paper absolute inset-0" />
      <div aria-hidden="true" className="absolute inset-0 mix-blend-multiply" style={{ filter: `url(#pencil-${uid})` }}>
        {children}
      </div>
      <motion.div aria-hidden="true" className="absolute inset-0 bg-[#FFF1CC]/95" style={{ ...MASK, WebkitMaskPosition: bandPos, maskPosition: bandPos }} />
      <motion.div className="absolute inset-0" style={{ ...MASK, WebkitMaskPosition: colorPos, maskPosition: colorPos }}>
        {children}
      </motion.div>
    </div>
  );
}
