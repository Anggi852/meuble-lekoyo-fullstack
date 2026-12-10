import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

// Pembesar foto patokan: tutup lewat tombol X, klik area luar, atau tombol Esc.
export default function Lightbox({ photo, onClose }) {
  useEffect(() => {
    if (!photo) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [photo, onClose]);

  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B130D]/80 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={photo.title}
        >
          <motion.figure
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-[1.5rem] bg-[#FAF6F0] p-3"
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
          >
            <img src={photo.src} alt={photo.title} className="max-h-[74vh] w-auto rounded-[1rem] object-contain" />
            <figcaption className="flex items-center justify-between gap-4 px-1 pt-3">
              <span className="text-sm font-medium text-[#1B130D]">{photo.title}</span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup foto"
                className="grid size-10 shrink-0 place-items-center rounded-full border border-[#E2D9CC] text-[#1B130D] transition-transform duration-300 [@media(hover:hover)]:hover:rotate-90"
              >
                <X size={17} />
              </button>
            </figcaption>
          </motion.figure>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
