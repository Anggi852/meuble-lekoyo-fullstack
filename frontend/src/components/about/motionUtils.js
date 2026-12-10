import { useEffect, useRef, useState } from 'react';
import { useReducedMotion, useScroll, useTransform } from 'framer-motion';

export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1];
export const HOVER_SPRING = { type: 'spring', stiffness: 320, damping: 22 };

const HOVER_QUERY = '(hover: hover) and (pointer: fine) and (min-width: 769px)';

// Efek hover hanya untuk perangkat dengan kursor dan layar lebar (> 768px).
export function useCanHover() {
  const [can, setCan] = useState(() => typeof window !== 'undefined' && window.matchMedia(HOVER_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(HOVER_QUERY);
    const on = () => setCan(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return can;
}

/**
 * Parallax berbasis gulir. Mengembalikan [ref pemicu, nilai transform].
 * range: [awal, akhir], mis. ['0%', '10%'].
 */
export function useScrollParallax(range = ['0%', '10%']) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const value = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : range);
  return [ref, value];
}
