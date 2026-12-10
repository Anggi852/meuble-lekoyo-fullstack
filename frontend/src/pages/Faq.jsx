import { useApp } from '../context/AppContext';
import FaqList from '../components/FaqList';
import { WA_BASE } from '../services/whatsapp';

/**
 * Halaman FAQ: daftar lengkap pertanyaan umum (dikelola owner di Dashboard → FAQ).
 */
export default function Faq() {
  const { faqs } = useApp();
  const items = Array.isArray(faqs) ? faqs : [];

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
      <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-dark">
        <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true" />
        Pertanyaan umum
      </span>
      <h1 className="font-heading mt-3 text-[34px] font-semibold leading-[1.08] tracking-tight text-[#1B130D] sm:text-[44px]">
        FAQ
      </h1>
      <p className="mt-3 max-w-xl text-[15.5px] text-[#6B5E52]">
        Jawaban singkat seputar pemesanan, sistem tabung, custom, dan pengiriman.
      </p>

      <div className="mt-10 border-t border-[#E5DAC8] pt-10">
        {items.length > 0 ? (
          <FaqList items={items} />
        ) : (
          <p className="text-[#6B5E52]">Belum ada pertanyaan yang ditampilkan.</p>
        )}
      </div>

      <p className="mt-12 text-sm text-[#6B5E52]">
        Pertanyaan Anda belum terjawab?{' '}
        <a href={WA_BASE} target="_blank" rel="noreferrer" className="font-semibold text-teak hover:underline">
          Tanya lewat WhatsApp
        </a>
      </p>
    </div>
  );
}
