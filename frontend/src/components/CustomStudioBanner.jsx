import { ArrowRight } from 'lucide-react';
import { WA_BASE } from '../services/whatsapp';

// Video proses merancang di Mode Custom. Masih dikosongkan sampai halaman Custom selesai diperbaiki;
// isi dengan path videonya nanti, misalnya '/videos/rancang-custom.mp4' (taruh di folder public/videos).
const STUDIO_VIDEO = '';

const WA_LINK = `${WA_BASE}?text=${encodeURIComponent(
  'Halo Pak Nanang, saya ingin tanya dulu soal pesanan furnitur custom.',
)}`;

/**
 * Ajakan ke Mode Custom di bawah katalog: tempat video proses merancang + tombol "Mulai rancang".
 * Kotak video ini yang "morph" membesar menjadi halaman Custom saat tombol ditekan.
 */
export default function CustomStudioBanner({ onStart }) {
  return (
    <section className="mt-16 grid overflow-hidden border border-[#141414]/10 bg-white md:grid-cols-[1.15fr_1fr]">
      <div
        className="relative aspect-video w-full overflow-hidden bg-[#EFE9DF] md:aspect-auto md:min-h-[320px]"
        style={{ viewTransitionName: 'lk-studio' }}
      >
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

      <div className="flex flex-col justify-center px-6 py-9 sm:px-10 sm:py-12">
        <h2 className="font-heading text-[26px] font-medium leading-tight text-[#141414] [text-wrap:balance] sm:text-[32px]">
          Belum ada yang pas? Rancang sendiri, lihat 3D-nya sebelum dibuat.
        </h2>

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            onClick={onStart}
            className="group relative inline-flex items-center gap-3 overflow-hidden bg-[#141414] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E3F22]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 -translate-x-full bg-[#6E3F22] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 motion-reduce:transition-none"
            />
            <span className="relative">Mulai rancang</span>
            <ArrowRight size={14} className="relative transition-transform duration-300 group-hover:translate-x-1" />
          </button>
          <a
            href={WA_LINK}
            target="_blank"
            rel="noreferrer"
            className="text-[13px] text-[#141414] underline decoration-[#141414]/30 underline-offset-4 transition hover:decoration-[#141414]"
          >
            atau tanya dulu via WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
