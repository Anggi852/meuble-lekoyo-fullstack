import { motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT_EXPO } from './motionUtils';

/**
 * Teks yang muncul naik dari balik "masker" per baris.
 * lines: array teks (satu baris per item). mode "view" = main saat terlihat, "mount" = main saat dipasang
 * (dipakai carousel dengan key berganti agar animasi diputar ulang).
 */
export function ClipRevealText({ lines, as = 'span', className = '', lineClassName = '', mode = 'view', delay = 0, stagger = 0.11 }) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  // Wadah yang dipantau (bukan teksnya): teks yang masih tersembunyi di balik masker tidak pernah
  // dianggap "terlihat" oleh browser, jadi pemicunya harus di wadah.
  const trigger =
    mode === 'mount'
      ? { animate: 'show' }
      : { whileInView: 'show', viewport: { once: true, amount: 0.4 } };
  return (
    <Tag className={className} initial={reduce ? false : 'hidden'} {...trigger}>
      {lines.map((line, i) => (
        <span key={`${line}-${i}`} className={`block overflow-hidden pb-[0.14em] ${lineClassName}`}>
          <motion.span
            className="block"
            variants={{
              hidden: { y: '115%', opacity: 0 },
              show: { y: '0%', opacity: 1, transition: { duration: 0.9, ease: EASE_OUT_EXPO, delay: delay + i * stagger } },
            }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

// Naik halus sekali saat masuk layar.
export function InViewRise({ children, delay = 0, className = '', as = 'div' }) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ type: 'spring', stiffness: 190, damping: 26, delay }}
    >
      {children}
    </Comp>
  );
}

export function Eyebrow({ children, light = false, className = '' }) {
  return (
    <p
      className={`inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] ${
        light ? 'text-[#FAF6F0]/70' : 'text-[#6B5E52]'
      } ${className}`}
    >
      <span className="size-1.5 rounded-full bg-[#C69B3A]" aria-hidden="true" />
      {children}
    </p>
  );
}
