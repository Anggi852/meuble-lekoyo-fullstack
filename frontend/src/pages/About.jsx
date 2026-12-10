import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  MapPin,
  CheckCircle2,
  Package,
  Phone,
  Clock,
  ExternalLink,
  ZoomIn,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STORE } from '../data/store';
import { WA_BASE } from '../services/whatsapp';
import { getShopStatus } from '../utils/format';

const LANDMARK_PHOTOS = [
  {
    src: '/images/patokan-telkom.jpg',
    title: 'Patokan utama: Gedung Telkom Witel Jambi',
    objectPosition: 'center 62%',
  },
  {
    src: '/images/patokan-jalan.jpg',
    title: 'Akses jalan raya Jl. Sumantri Brojonegoro',
    objectPosition: 'center 60%',
  },
];

function Kicker({ children }) {
  return (
    <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-dark">
      <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true" />
      {children}
    </span>
  );
}

function TestimonialCard({ t }) {
  const stars = Math.min(5, Math.max(1, Number(t.rating) || 5));
  return (
    <figure className="card flex h-full flex-col p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1 text-gold">
          {[...Array(5)].map((_, k) => (
            <Star
              key={k}
              size={15}
              fill={k < stars ? 'currentColor' : 'none'}
              className={k < stars ? 'text-gold' : 'text-line'}
            />
          ))}
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-sage/10 px-2.5 py-0.5 text-[11px] font-semibold text-sage">
          <CheckCircle2 size={12} /> {t.source === 'customer' ? 'Pembeli Asli' : 'Terverifikasi'}
        </span>
      </div>

      {t.productName && (
        <div className="mt-3.5">
          {t.productId ? (
            <Link
              to={`/product/${t.productId}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DAC7] bg-[#FAF6F0] px-3 py-1 text-xs font-semibold text-teak transition hover:border-[#1B130D] hover:text-[#1B130D]"
            >
              <Package size={12} /> {t.productName}
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DAC7] bg-[#FAF6F0] px-3 py-1 text-xs font-semibold text-teak">
              <Package size={12} /> {t.productName}
            </span>
          )}
        </div>
      )}

      <blockquote className="mt-4 flex-1 border-l-2 border-gold/55 pl-3.5 text-[15.5px] leading-relaxed text-[#3A2E27]">
        &ldquo;{t.text}&rdquo;
      </blockquote>

      <figcaption className="mt-5 flex items-center gap-3 border-t border-[#ECE3D6] pt-4">
        <span className="grid h-10 w-10 place-items-center rounded-full border border-gold/35 bg-[#F4ECE0] font-heading text-base font-bold text-[#1B130D]">
          {String(t.name || '?').split(' ').pop()[0]}
        </span>
        <div>
          <span className="block font-semibold text-[#1B130D]">{t.name}</span>
          <span className="flex items-center gap-1 text-xs font-medium text-[#7D6D5D]">
            <MapPin size={12} className="text-gold-dark" /> {t.city}
          </span>
        </div>
      </figcaption>
    </figure>
  );
}

/**
 * Halaman Tentang: cerita singkat bengkel, ulasan pembeli, serta lokasi showroom
 * (peta Google Maps + foto patokan). Dipindahkan dari Beranda & footer agar Beranda ringkas.
 */
export default function About() {
  const { testimonials } = useApp();
  const status = getShopStatus();
  const [zoomPhoto, setZoomPhoto] = useState(null);
  const reviews = (Array.isArray(testimonials) ? testimonials : []).filter((t) => t.showOnHome !== false);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
      {/* CERITA */}
      <section className="grid gap-8 border-b border-[#E5DAC8] pb-12 md:grid-cols-[1.1fr_1fr] md:gap-14">
        <div>
          <Kicker>Tentang kami</Kicker>
          <h1 className="font-heading mt-3 text-[34px] font-semibold leading-[1.08] tracking-tight text-[#1B130D] sm:text-[44px]">
            Bengkel jati solid dari Jambi
          </h1>
        </div>
        <div className="space-y-4 text-[15.5px] leading-relaxed text-[#4D4036] md:pt-9">
          {/* Teks sementara dari deskripsi toko yang sudah ada; ganti dengan cerita asli bengkel. */}
          <p>
            {STORE.name} menyediakan furnitur kayu jati solid pilihan: kursi tamu ukir, meja makan, lemari,
            hingga kitchen set dan pesanan custom.
          </p>
          <p>
            Pesanan custom dikerjakan rapi sekitar 2 bulan, dengan pembayaran tunai maupun sistem tabung, dan
            pengiriman ke dalam maupun luar Jambi.
          </p>
          <p className="flex items-center gap-2 text-sm text-[#7D6D5D]">
            <Phone size={14} className="text-gold-dark" /> {STORE.owner} ·{' '}
            <a href={WA_BASE} target="_blank" rel="noreferrer" className="font-semibold text-teak hover:underline">
              {STORE.phoneDisplay}
            </a>
          </p>
        </div>
      </section>

      {/* ULASAN */}
      {reviews.length > 0 && (
        <section className="border-b border-[#E5DAC8] py-12 sm:py-14">
          <Kicker>Kepercayaan pelanggan</Kicker>
          <h2 className="font-heading mt-2 text-3xl font-bold text-[#1B130D] sm:text-4xl">Ulasan pembeli luar Jambi</h2>
          <p className="mt-2 text-[#6B5E52]">Pengalaman nyata pembeli furnitur jati {STORE.name} dari berbagai kota.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((t) => (
              <TestimonialCard key={t.id} t={t} />
            ))}
          </div>
        </section>
      )}

      {/* LOKASI */}
      <section id="lokasi-showroom" className="py-12 sm:py-14">
        <Kicker>Kunjungi showroom</Kicker>
        <h2 className="font-heading mt-2 text-3xl font-bold text-[#1B130D] sm:text-4xl">Lokasi &amp; patokan</h2>
        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm text-[#4D4036]">
          <p className="flex items-start gap-2">
            <MapPin size={15} className="mt-0.5 shrink-0 text-gold-dark" /> {STORE.address}
          </p>
          <p className="flex items-center gap-2">
            <Clock size={15} className="shrink-0 text-gold-dark" /> {STORE.hoursWeekday} · {STORE.hoursSunday}
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B130D]">
              <span className={`h-2 w-2 rounded-full ${status.open ? 'bg-emerald-500' : 'bg-[#B8AC9C]'}`} />
              {status.label}
            </span>
          </p>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div className="relative min-h-[300px] overflow-hidden border border-[#E5DAC8] bg-[#EFE9DF]">
            <iframe
              title="Peta Lokasi Meuble Le'Koyo Jambi"
              src={STORE.mapsEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0 h-full w-full border-0"
              allowFullScreen
            />
            <a
              href={STORE.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-[#1B130D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#6E3F22]"
            >
              <MapPin size={13} /> Arahkan rute <ExternalLink size={12} />
            </a>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {LANDMARK_PHOTOS.map((ph) => (
              <button
                key={ph.src}
                type="button"
                onClick={() => setZoomPhoto(ph)}
                aria-label={`Perbesar foto ${ph.title}`}
                className="group relative aspect-[16/9] w-full overflow-hidden border border-[#E5DAC8] bg-[#EFE9DF] text-left"
              >
                <img
                  src={ph.src}
                  alt={ph.title}
                  loading="lazy"
                  style={{ objectPosition: ph.objectPosition }}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2.5 pt-8 text-xs font-medium text-white">
                  {ph.title}
                  <ZoomIn size={14} className="shrink-0" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Perbesar foto patokan */}
      {zoomPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/90 p-4"
          onClick={() => setZoomPhoto(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-3xl overflow-hidden bg-cream p-3 text-espresso shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-4 px-1">
              <p className="text-sm font-bold text-espresso">{zoomPhoto.title}</p>
              <button
                type="button"
                onClick={() => setZoomPhoto(null)}
                className="grid h-9 w-9 shrink-0 place-items-center bg-sand text-espresso transition hover:bg-espresso hover:text-gold-light"
                aria-label="Tutup foto"
              >
                <X size={16} />
              </button>
            </div>
            <img src={zoomPhoto.src} alt={zoomPhoto.title} className="max-h-[75vh] w-auto object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
