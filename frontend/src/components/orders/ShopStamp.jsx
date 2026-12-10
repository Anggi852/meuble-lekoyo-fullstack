import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// Tinta hangat yang menyatu dengan kayu (bukan merah mencolok).
const INK = { lunas: '#8A3B2B', selesai: '#6E4E1F' };
const WORD = { lunas: 'LUNAS', selesai: 'SELESAI' };

const stampDate = (v) => {
  const d = v ? new Date(v) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}·${p(d.getMonth() + 1)}·${d.getFullYear()}`;
};

/**
 * Cap toko bundar di sudut kanan bawah foto: "LUNAS" (terakota) atau "SELESAI" (jati emas tua, bingkai ganda).
 * Muncul dengan ketukan pegas setelah warna foto selesai naik. `date` boleh kosong (tidak dikarang).
 */
export default function ShopStamp({ kind, date, delay = 1 }) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (!INK[kind]) return null;
  const word = WORD[kind];
  const dateText = stampDate(date);

  return (
    <motion.div
      role="img"
      aria-label={`Cap ${word.toLowerCase()}`}
      className="pointer-events-none absolute bottom-3 right-3 z-[2] size-[5.75rem] rounded-full bg-[#FAF6F0]/75 backdrop-blur-[2px]"
      style={{ color: INK[kind] }}
      initial={reduce ? false : { scale: 1.55, opacity: 0, rotate: -18 }}
      animate={{ scale: 1, opacity: 0.92, rotate: -10 }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 22, delay }}
    >
      <svg viewBox="0 0 140 140" className="h-full w-full" aria-hidden="true">
        <defs>
          <path id={`ring-${uid}`} d="M70 70 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0" />
          {/* Tekstur tinta: bintik kosong halus + tepi sedikit tidak rata, seperti cap karet asli */}
          <filter id={`ink-${uid}`} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 2.8" result="holes" />
            <feComposite in="SourceGraphic" in2="holes" operator="in" result="speck" />
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="9" result="w" />
            <feDisplacementMap in="speck" in2="w" scale="1.3" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <g filter={`url(#ink-${uid})`}>
          <circle cx="70" cy="70" r="64" fill="none" stroke="currentColor" strokeWidth={kind === 'selesai' ? 1.6 : 3} />
          {kind === 'selesai' && <circle cx="70" cy="70" r="60.5" fill="none" stroke="currentColor" strokeWidth="1.6" />}
          <circle cx="70" cy="70" r={kind === 'selesai' ? 55 : 57} fill="none" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="70" cy="70" r="35" fill="none" stroke="currentColor" strokeWidth="1.1" />
          <text fontSize="9.6" fontWeight="700" letterSpacing="1.2" fill="currentColor">
            <textPath href={`#ring-${uid}`} textLength="284" lengthAdjust="spacing">
              MEUBLE LE&apos;KOYO • GALERI JATI • JAMBI •
            </textPath>
          </text>
          <text x="70" y={dateText ? 72 : 76} textAnchor="middle" fontSize={kind === 'selesai' ? 14.5 : 16.5} fontWeight="800" letterSpacing="1.2" fill="currentColor">
            {word}
          </text>
          {dateText && (
            <text x="70" y="86" textAnchor="middle" fontSize="8.4" fontWeight="700" letterSpacing="1.3" fill="currentColor">
              {dateText}
            </text>
          )}
        </g>
      </svg>
    </motion.div>
  );
}
