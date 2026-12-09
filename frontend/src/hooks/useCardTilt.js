import { useEffect, useState } from 'react';
import { useMotionTemplate, useMotionValue, useSpring, useTransform } from 'framer-motion';

// Pegas: cepat mengikuti kursor, lalu sedikit memantul saat kursor pergi (tidak kaku).
const TILT_SPRING = { stiffness: 170, damping: 15, mass: 0.6 };
const MAX_TILT_X = 8; // derajat, miring atas-bawah
const MAX_TILT_Y = 10; // derajat, miring kiri-kanan
const PARALLAX_PX = 12; // foto bergeser berlawanan arah kursor
const LIFT_PX = -6;

export function useMatchMedia(query) {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mql = window.matchMedia(query);
    const onChange = (e) => setMatches(e.matches);
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, [query]);
  return matches;
}

/**
 * Kartu miring 3D mengikuti kursor, dengan kilau cahaya dan foto yang bergeser sedikit.
 * Hanya aktif untuk mouse; di layar sentuh atau saat "kurangi animasi" aktif, kartu diam.
 *
 * Pakai: <motion.article {...tilt.handlers} style={tilt.cardStyle}>,
 * foto di dalam <motion.div style={tilt.photoStyle}> yang sedikit lebih besar dari bingkainya,
 * dan lapisan kilau <motion.div style={tilt.glareStyle}>.
 */
export default function useCardTilt() {
  const canHover = useMatchMedia('(hover: hover) and (pointer: fine)');
  const reduceMotion = useMatchMedia('(prefers-reduced-motion: reduce)');
  const enabled = canHover && !reduceMotion;

  // Posisi kursor di atas kartu: -0.5 (kiri/atas) sampai 0.5 (kanan/bawah).
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, TILT_SPRING);
  const springY = useSpring(pointerY, TILT_SPRING);
  const lift = useSpring(0, TILT_SPRING);
  const glareOpacity = useSpring(0, { stiffness: 220, damping: 30 });

  const rotateX = useTransform(springY, (v) => v * -2 * MAX_TILT_X);
  const rotateY = useTransform(springX, (v) => v * 2 * MAX_TILT_Y);
  const photoX = useTransform(springX, (v) => v * -2 * PARALLAX_PX);
  const photoY = useTransform(springY, (v) => v * -2 * PARALLAX_PX);
  const glareX = useTransform(pointerX, (v) => `${Math.round((v + 0.5) * 100)}%`);
  const glareY = useTransform(pointerY, (v) => `${Math.round((v + 0.5) * 100)}%`);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,246,228,0.42), transparent 58%)`;

  const onPointerEnter = (e) => {
    if (e.pointerType !== 'mouse') return;
    lift.set(LIFT_PX);
    glareOpacity.set(1);
  };
  const onPointerMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    pointerX.set((e.clientX - r.left) / r.width - 0.5);
    pointerY.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onPointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
    lift.set(0);
    glareOpacity.set(0);
  };

  return {
    enabled,
    canHover,
    reduceMotion,
    handlers: enabled ? { onPointerEnter, onPointerMove, onPointerLeave } : {},
    cardStyle: enabled ? { rotateX, rotateY, y: lift, transformPerspective: 900 } : undefined,
    photoStyle: enabled ? { x: photoX, y: photoY } : {},
    glareStyle: { background: glare, opacity: glareOpacity },
  };
}
