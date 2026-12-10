import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

// Video proses merancang di Mode Custom. Masih dikosongkan sampai halaman Custom selesai diperbaiki;
// isi dengan path videonya nanti, misalnya '/videos/rancang-custom.mp4' (taruh di folder public/videos).
const STUDIO_VIDEO = '';

// Teks muncul satu per satu dengan memudar (tanpa bergeser), seperti animasi "Fade" di PowerPoint:
// judul baris 1, judul baris 2, kalimat penjelas, lalu tombol.
const FADE_SECONDS = 0.7;
const STEP_SECONDS = 0.55;

function FadeLine({ order, as = 'span', className, children }) {
  const reduceMotion = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={reduceMotion ? false : { opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: FADE_SECONDS, delay: order * STEP_SECONDS, ease: 'easeOut' }}
    >
      {children}
    </Tag>
  );
}

/**
 * Ajakan ke Mode Custom di bawah katalog: teks di kiri, tempat video proses merancang di kanan.
 */
export default function CustomStudioBanner({ onStart }) {
  return (
    <section className="mt-20 grid items-center gap-10 md:grid-cols-[1fr_1.1fr] md:gap-14">
      <div>
        <h2 className="font-heading text-[34px] font-medium leading-[1.1] tracking-tight text-[#141414] sm:text-[44px]">
          <FadeLine order={0} className="block">
            Belum ada
          </FadeLine>
          <FadeLine order={1} className="block">
            yang pas?
          </FadeLine>
        </h2>

        <FadeLine as="p" order={2} className="mt-4 block text-[15px] text-[#141414]/65 sm:text-[17px]">
          Atur model dan ukurannya, lihat bentuk 3D-nya.
        </FadeLine>

        <FadeLine as="div" order={3} className="mt-8 block">
          <button
            type="button"
            onClick={onStart}
            className="group relative inline-flex items-center gap-3 overflow-hidden bg-[#141414] px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E3F22]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 -translate-x-full bg-[#6E3F22] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 motion-reduce:transition-none"
            />
            <span className="relative">Mulai rancang</span>
            <ArrowRight size={14} className="relative transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </FadeLine>
      </div>

      <div className="relative aspect-video w-full overflow-hidden bg-[#EFE9DF]">
        {STUDIO_VIDEO && (
          <video
            src={STUDIO_VIDEO}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-label="Video proses merancang furnitur di Mode Custom"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
      </div>
    </section>
  );
}
