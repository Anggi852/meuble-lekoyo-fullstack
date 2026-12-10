import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT_EXPO, useCanHover } from './motionUtils';

const LENS = 170; // diameter kaca pembesar (px)
const ZOOM = 2.6;

/**
 * Kartu foto kayu: miring tipis, tegak saat disorot, dengan kaca pembesar yang mengikuti kursor
 * (khusus perangkat berkursor). Foto berganti halus saat slide berubah.
 */
export default function WoodPhotoCard({ photo, caption, className = '' }) {
  const reduce = useReducedMotion();
  const canHover = useCanHover();
  const boxRef = useRef(null);
  const imgRef = useRef(null);
  const [lens, setLens] = useState(null);

  const onMove = (e) => {
    const box = boxRef.current;
    const img = imgRef.current;
    if (!box || !img || !img.naturalWidth) return;
    const r = box.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    // Hitung ukuran foto seperti object-cover agar bagian yang diperbesar tepat.
    const scale = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const ox = (r.width - dw) / 2;
    const oy = (r.height - dh) / 2;
    setLens({
      x,
      y,
      size: `${dw * ZOOM}px ${dh * ZOOM}px`,
      pos: `${-((x - ox) * ZOOM - LENS / 2)}px ${-((y - oy) * ZOOM - LENS / 2)}px`,
    });
  };

  return (
    <motion.div
      ref={boxRef}
      className={`relative aspect-[3/4] overflow-hidden rounded-[1.5rem] bg-[#1B130D] shadow-[0_30px_60px_-30px_rgba(27,19,13,0.6)] ${
        canHover ? 'cursor-none' : ''
      } ${className}`}
      initial={false}
      animate={{ rotate: lens ? 0 : 4 }}
      transition={{ type: 'spring', stiffness: 200, damping: 22 }}
      onMouseMove={canHover && !reduce ? onMove : undefined}
      onMouseLeave={() => setLens(null)}
    >
      <AnimatePresence mode="wait">
        <motion.img
          key={photo}
          ref={imgRef}
          src={photo}
          alt={caption[0]}
          className="absolute inset-0 h-full w-full object-cover"
          initial={reduce ? false : { opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
        />
      </AnimatePresence>

      {lens && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute z-10 rounded-full border-2 border-[#FAF6F0]/90 shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
          style={{
            width: LENS,
            height: LENS,
            left: lens.x - LENS / 2,
            top: lens.y - LENS / 2,
            backgroundImage: `url(${photo})`,
            backgroundRepeat: 'no-repeat',
            backgroundSize: lens.size,
            backgroundPosition: lens.pos,
          }}
        />
      )}

      <div className="absolute inset-x-3 bottom-3 rounded-xl bg-[#1B130D]/55 p-3 text-[#FAF6F0] backdrop-blur-md">
        <p className="text-sm font-medium">{caption[0]}</p>
        <p className="text-xs text-[#FAF6F0]/72">{caption[1]}</p>
      </div>
    </motion.div>
  );
}
