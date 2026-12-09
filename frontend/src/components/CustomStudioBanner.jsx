import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { WA_BASE } from '../services/whatsapp';

const STEPS = [
  ['Pilih jenis furnitur', 'Lemari, meja, kitchen set, pintu, dan lainnya'],
  ['Atur ukuran sesuai ruangan', 'Panjang, tinggi, model, dan warna kayu'],
  ['Lihat 3D dan estimasi harga', 'Langsung tampil, lalu kirim pesanan'],
];

const WA_LINK = `${WA_BASE}?text=${encodeURIComponent(
  'Halo Pak Nanang, saya ingin tanya dulu soal pesanan furnitur custom.',
)}`;

// Gambar rancangan bergaris (seperti gambar kerja tukang) dengan garis ukuran.
function PlanDrawing() {
  return (
    <svg viewBox="0 0 220 230" className="h-[78%] w-auto" fill="none" aria-hidden="true">
      <g stroke="#6E3F22" strokeWidth="1.3" strokeLinejoin="round">
        <path d="M40 46 L140 24 L184 46 L84 68 Z" />
        <path d="M40 46 V196 L84 218 V68" />
        <path d="M84 218 L184 196 V46" />
        <path d="M134 57 V207" />
        <path d="M118 128 v16 M150 124 v16" strokeWidth="2" />
        <path d="M62 57 V207" strokeDasharray="3 4" opacity="0.6" />
      </g>
      <g stroke="#C69B3A" strokeWidth="1">
        <path d="M14 200 L76 222 M14 195 v10 M76 217 v10" />
        <path d="M200 46 V196 M195 46 h10 M195 196 h10" />
      </g>
      <g fill="#A6741D" fontSize="10" fontFamily="inherit" letterSpacing="0.06em">
        <text x="20" y="228">120 cm</text>
        <text x="206" y="104" transform="rotate(90 206 104)">200 cm</text>
      </g>
    </svg>
  );
}

/**
 * Ajakan ke Mode Custom di bawah katalog: foto karya jadi yang berganti ke gambar rancangan,
 * plus tiga langkah singkat.
 */
export default function CustomStudioBanner({ photo, onStart }) {
  const [showPlan, setShowPlan] = useState(false);

  return (
    <section className="mt-16 grid overflow-hidden border border-[#141414]/10 bg-white md:grid-cols-[1fr_1.05fr]">
      <div
        className="relative min-h-[280px] overflow-hidden bg-[#EFE9DF] sm:min-h-[340px]"
        onMouseEnter={() => setShowPlan(true)}
        onMouseLeave={() => setShowPlan(false)}
      >
        {/* Foto hasil jadi */}
        <div
          className={`absolute inset-0 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            showPlan ? 'scale-[1.04] opacity-0' : 'scale-100 opacity-100'
          }`}
        >
          <ResponsiveImage
            src={photo?.url || '/toko-mobile.jpg'}
            alt={photo?.name ? `Hasil custom: ${photo.name}` : 'Hasil furnitur custom Meuble Le’Koyo'}
            widths={[480, 768, 1080]}
            sizes="(max-width: 767px) 94vw, 520px"
            defaultWidth={768}
            className="h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent"
          />
        </div>

        {/* Gambar rancangan */}
        <div
          aria-hidden={!showPlan}
          className={`absolute inset-0 flex items-center justify-center transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            showPlan ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'
          }`}
        >
          <PlanDrawing />
        </div>

        <p
          className={`absolute bottom-3 left-4 right-24 truncate text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors duration-500 ${
            showPlan ? 'text-[#6E3F22]' : 'text-white'
          }`}
        >
          {showPlan ? 'Rancangan · ukuran sesuai ruangan' : `Hasil jadi${photo?.name ? ` · ${photo.name}` : ''}`}
        </p>

        {/* Penukar Foto / Rancangan (juga untuk layar sentuh) */}
        <div className="absolute right-0 top-0 flex text-[11px] font-medium" role="group" aria-label="Tampilan gambar">
          {[
            ['Foto', false],
            ['Rancangan', true],
          ].map(([label, value]) => (
            <button
              key={label}
              type="button"
              aria-pressed={showPlan === value}
              onClick={() => setShowPlan(value)}
              className={`px-3 py-2 transition-colors ${
                showPlan === value ? 'bg-[#141414] text-white' : 'bg-white/85 text-[#141414] hover:bg-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-10">
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A6741D]">
          Studio Custom Jati
        </span>
        <h2 className="font-heading mt-2 text-2xl font-medium leading-tight text-[#141414] [text-wrap:balance] sm:text-[30px]">
          Belum ada yang pas? Rancang sendiri, lihat 3D-nya sebelum dibuat.
        </h2>

        <ol className="mt-6 border-t border-[#141414]/10">
          {STEPS.map(([title, note], idx) => (
            <li
              key={title}
              className="grid grid-cols-[40px_1fr] items-baseline border-b border-[#141414]/10 py-3"
            >
              <span className="font-heading text-lg text-[#C69B3A]">{String(idx + 1).padStart(2, '0')}</span>
              <span>
                <span className="block text-[14px] font-medium text-[#141414]">{title}</span>
                <span className="mt-0.5 block text-xs text-[#141414]/55">{note}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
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
