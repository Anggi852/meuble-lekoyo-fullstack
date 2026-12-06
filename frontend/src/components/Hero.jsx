import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, MessageCircle } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { WA_BASE } from '../services/whatsapp';
import { STORE } from '../data/store';
import { formatRupiah } from '../utils/format';

export default function Hero({ hero, status }) {
  return (
    <section className="border-b border-[#E5DAC8] bg-cream">
      <div className="mx-auto grid max-w-6xl items-center gap-9 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14 lg:py-16">
        {/* Kolom Kiri: Editorial & Aksi Utama */}
        <div>
          <div data-intro-reveal className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E6DAC7] bg-white px-3.5 py-1.5 text-bark shadow-[0_2px_8px_rgba(45,28,14,0.04)]">
              <span className={`h-2 w-2 shrink-0 rounded-full ${status.open ? 'bg-sage' : 'bg-[#B9A491]'}`} />
              <span>{status.label}</span>
            </span>
            <a
              href={STORE.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DAC7] bg-[#F3EADD] px-3.5 py-1.5 text-teak transition hover:border-[#1B130D] hover:bg-white hover:text-[#1B130D]"
            >
              <MapPin size={13} className="text-gold-dark" /> Telanaipura, Jambi
            </a>
          </div>

          <h1
            data-intro-reveal="words"
            className="font-heading mt-6 text-[clamp(2.2rem,5.3vw,3.75rem)] font-bold leading-[1.08] tracking-[-0.015em] text-[#1B130D]"
          >
            Furnitur Kayu Jati Solid Asli Jambi
          </h1>

          {/* Ornamen garis & belah ketupat kecil yang meneruskan bahasa visual pembuka */}
          <div data-intro-reveal className="mt-5 flex items-center gap-2.5">
            <span className="h-[1.5px] w-10 bg-gold" aria-hidden="true" />
            <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true" />
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold-dark">
              Showroom &amp; Pesanan Custom
            </span>
          </div>

          <p
            data-intro-reveal
            className="mt-4 max-w-xl text-base leading-relaxed text-[#3A2E27] sm:text-[17.5px] sm:leading-[1.7]"
          >
            Meuble Le&apos;Koyo menyediakan kursi tamu ukir, meja makan, lemari, hingga kitchen set dan pesanan custom. Dikerjakan rapi ±2 bulan, tersedia pembayaran tunai maupun sistem tabung, dengan pengiriman ke luar Jambi.
          </p>

          <div data-intro-reveal className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link to="/catalog" className="btn-primary group w-full sm:w-auto sm:px-7">
              Lihat Katalog <ArrowRight size={17} className="text-gold-light transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a href={WA_BASE} target="_blank" rel="noreferrer" className="btn-outline w-full sm:w-auto sm:px-6">
              <MessageCircle size={17} className="text-teak" /> Hubungi Pak Nanang
            </a>
          </div>

          {/* Fakta Inti dalam Panel Krem Hangat */}
          <dl
            data-intro-reveal
            className="mt-8 grid grid-cols-3 divide-x divide-[#DFD2BE] rounded-2xl border border-[#E5DAC8] bg-[#F4ECE0] px-1.5 py-4 text-left sm:px-2"
          >
            <div className="px-2.5 sm:px-4">
              <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#7D6D5D]">Material</dt>
              <dd className="mt-1 text-sm font-bold text-[#1B130D] sm:text-[15.5px]">Jati Solid Asli</dd>
            </div>
            <div className="px-2.5 sm:px-4">
              <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#7D6D5D]">Custom</dt>
              <dd className="mt-1 text-sm font-bold text-[#1B130D] sm:text-[15.5px]">±2 Bulan</dd>
            </div>
            <div className="px-2.5 sm:px-4">
              <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#7D6D5D]">Bayar</dt>
              <dd className="mt-1 text-sm font-bold text-[#1B130D] sm:text-[15.5px]">Tunai &amp; Tabung</dd>
            </div>
          </dl>
        </div>

        {/* Kolom Kanan: Foto Showroom Berbingkai Galeri + Koleksi Pilihan */}
        <div className="space-y-3.5">
          <div
            data-intro-reveal="clip"
            className="rounded-[20px] border border-[#E2D4BE] bg-white p-2.5 shadow-[0_14px_34px_rgba(45,28,14,0.08)]"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[13px] bg-sand">
              <img
                src="/images/showroom-lekoyo.jpg"
                alt="Showroom Meuble Le'Koyo di Telanaipura, Jambi"
                fetchPriority="high"
                className="h-full w-full object-cover object-center"
              />
              <a
                href={STORE.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-[#1B130D]/90 px-3.5 py-1.5 text-xs font-semibold text-cream transition hover:bg-[#1B130D]"
              >
                <MapPin size={12} className="text-gold-light" /> Lihat Rute Showroom
              </a>
            </div>
          </div>

          {hero && (
            <Link
              data-intro-reveal
              to={`/product/${hero.id}`}
              className="card-alive group flex items-center gap-3.5 border-[#E5D8C3] p-3 sm:p-3.5"
            >
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#EAE0D2] bg-sand sm:h-[72px] sm:w-[72px]">
                <ResponsiveImage
                  src={hero.image}
                  alt={hero.name}
                  widths={[160, 320]}
                  sizes="72px"
                  defaultWidth={240}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-gold-dark">
                  Koleksi Pilihan
                </span>
                <p className="font-heading mt-0.5 truncate text-base font-bold text-[#1B130D] sm:text-[17px]">
                  {hero.name}
                </p>
                <p className="mt-0.5 text-sm font-bold text-teak sm:text-[15.5px]">
                  {formatRupiah(hero.price)}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#E5D9C7] bg-[#FAF6F0] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#1B130D] transition group-hover:border-[#1B130D] group-hover:bg-[#1B130D] group-hover:text-cream">
                Detail <ArrowRight size={13} />
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}