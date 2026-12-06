import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Clock,
  ExternalLink,
  Crown,
  Navigation,
  Camera,
  Map as MapIcon,
  ZoomIn,
  X,
} from 'lucide-react';
import { LogoMark } from './Navbar';
import { WA_BASE } from '../services/whatsapp';
import { STORE } from '../data/store';
import { getShopStatus } from '../utils/format';
import { useApp } from '../context/AppContext';

const landmarkPhotos = [
  {
    src: '/images/patokan-telkom.jpg',
    title: 'Patokan Utama: Gedung Telkom Witel Jambi',
    desc: "Posisi showroom Meuble Le'Koyo berada tepat di seberang kawasan Telkom Witel Jambi.",
    objectPosition: 'center 62%',
  },
  {
    src: '/images/patokan-jalan.jpg',
    title: 'Akses Jalan Raya Jl. Sumantri Brojonegoro',
    desc: 'Jalan utama dua arah yang lebar, mudah dijangkau mobil maupun armada angkut mebel.',
    objectPosition: 'center 60%',
  },
];

export default function Footer() {
  const status = getShopStatus();
  const { isOwner } = useApp();
  const [locationTab, setLocationTab] = useState('map');
  const [zoomLandmark, setZoomLandmark] = useState(null);

  return (
    <footer id="lokasi" className="luxury-dark relative mt-14 border-t border-gold/30 text-cream/85">
      <div className="gold-divider" aria-hidden="true" />

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="grid items-stretch gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
          {/* Kolom Kiri: Identitas, Kontak, Jam Buka & Navigasi */}
          <div className="flex flex-col justify-between gap-7">
            <div>
              <div className="flex items-center gap-3.5">
                <LogoMark size={44} />
                <div>
                  <h3 className="font-heading text-2xl font-bold text-cream">{STORE.name}</h3>
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold-light">
                    Galeri Jati Solid Jambi
                  </p>
                </div>
              </div>

              <p className="mt-4 max-w-lg text-[14.5px] leading-relaxed text-cream/80">
                Furnitur kayu jati solid pilihan asli Jambi. Melayani pembelian siap jual maupun pesanan custom apa saja — mulai dari kitchen set, meja, lemari, kamar set, hingga pintu &amp; partisi — dengan pengiriman luar daerah.
              </p>

              {/* Info Kontak & Jam Operasional */}
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="rounded-2xl border border-gold/20 bg-white/[0.04] p-4">
                  <h4 className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-light">
                    Kontak &amp; Alamat
                  </h4>
                  <ul className="space-y-3 text-sm">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/25 bg-white/10 text-gold-light">
                        <Phone size={14} />
                      </span>
                      <span className="min-w-0">
                        <strong className="block font-semibold text-cream">{STORE.owner}</strong>
                        <a
                          href={WA_BASE}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-cream/85 transition hover:text-gold-light"
                        >
                          {STORE.phoneDisplay}
                        </a>
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/25 bg-white/10 text-gold-light">
                        <MapPin size={14} />
                      </span>
                      <span className="min-w-0 text-xs leading-relaxed text-cream/80">
                        {STORE.address}
                        <span className="mt-1.5 inline-block rounded-md border border-gold/25 bg-gold/10 px-2 py-0.5 text-[11px] font-medium text-gold-light">
                          Patokan: Seberang Telkom Witel Jambi
                        </span>
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-gold/20 bg-white/[0.04] p-4">
                  <div>
                    <h4 className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-light">
                      Jam Operasional
                    </h4>
                    <div className="flex items-start gap-2.5 text-sm">
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/25 bg-white/10 text-gold-light">
                        <Clock size={14} />
                      </span>
                      <div className="text-xs leading-relaxed text-cream/85">
                        <p className="font-semibold text-cream">{STORE.hoursWeekday}</p>
                        <p className="mt-0.5 text-cream/70">{STORE.hoursSunday}</p>
                      </div>
                    </div>

                    <p className="mt-3.5 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/10 px-3 py-1 text-[11.5px] font-semibold text-cream">
                      <span
                        className={`h-2 w-2 rounded-full ${status.open ? 'bg-emerald-400' : 'bg-cream/50'}`}
                      />
                      {status.label}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      href={STORE.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gold/40 bg-gold/15 px-3 py-2 text-xs font-semibold text-gold-light transition hover:bg-gold/25"
                    >
                      <Navigation size={13} /> Google Maps
                    </a>
                    <a
                      href={WA_BASE}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-cream transition hover:border-gold/40 hover:bg-white/10"
                    >
                      <Phone size={13} /> WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigasi Cepat */}
            <nav
              aria-label="Navigasi footer"
              className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-sm font-medium text-cream/80"
            >
              <Link to="/catalog" className="transition hover:text-gold-light">Katalog</Link>
              <Link to="/custom" className="transition hover:text-gold-light">Studio Custom</Link>
              <Link to="/wishlist" className="transition hover:text-gold-light">Favorit</Link>
              <Link to="/my-orders" className="transition hover:text-gold-light">Pesanan Saya</Link>
            </nav>
          </div>

          {/* Kolom Kanan: Peta Google Maps & Patokan Lokasi (2 Foto) */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-gold/30 bg-black/25 shadow-lift">
            <div className="flex items-center gap-1.5 border-b border-gold/20 bg-black/20 p-2">
              <button
                type="button"
                onClick={() => setLocationTab('map')}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:text-[13px] ${
                  locationTab === 'map'
                    ? 'bg-gradient-to-br from-gold-light via-gold to-gold-dark text-espresso shadow-soft'
                    : 'text-cream/75 hover:bg-white/10 hover:text-cream'
                }`}
              >
                <MapIcon size={14} /> Peta Google Maps
              </button>
              <button
                type="button"
                onClick={() => setLocationTab('landmark')}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:text-[13px] ${
                  locationTab === 'landmark'
                    ? 'bg-gradient-to-br from-gold-light via-gold to-gold-dark text-espresso shadow-soft'
                    : 'text-cream/75 hover:bg-white/10 hover:text-cream'
                }`}
              >
                <Camera size={14} /> Patokan Lokasi (2 Foto)
              </button>
            </div>

            {locationTab === 'map' ? (
              <div className="relative min-h-[280px] flex-1 bg-espresso/60 sm:min-h-[320px]">
                <iframe
                  title="Peta Lokasi Meuble Le'Koyo Jambi"
                  src={STORE.mapsEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-full min-h-[280px] w-full border-0 sm:min-h-[320px]"
                  allowFullScreen
                />
                <a
                  href={STORE.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-espresso/90 px-3.5 py-1.5 text-xs font-bold text-gold-light shadow-lift backdrop-blur-md transition hover:bg-gold hover:text-espresso"
                >
                  <MapPin size={13} /> Arahkan Rute <ExternalLink size={12} />
                </a>
              </div>
            ) : (
              <div className="grid flex-1 gap-3 p-3 sm:grid-cols-2 sm:p-4">
                {landmarkPhotos.map((ph) => (
                  <button
                    key={ph.src}
                    type="button"
                    onClick={() => setZoomLandmark(ph)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-gold/20 bg-white/[0.05] text-left transition hover:border-gold/60"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-espresso/60">
                      <img
                        src={ph.src}
                        alt={ph.title}
                        style={{ objectPosition: ph.objectPosition }}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-espresso/85 px-2.5 py-1 text-[11px] font-semibold text-gold-light backdrop-blur-sm">
                        <ZoomIn size={12} /> Perbesar
                      </span>
                    </div>
                    <div className="flex-1 p-3">
                      <p className="text-xs font-bold leading-snug text-cream">{ph.title}</p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-cream/70">{ph.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Baris Copyright Paling Bawah */}
      <div className="safe-pb border-t border-white/15 bg-black/20">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-center text-xs text-cream/70 sm:flex-row sm:px-6 sm:text-left">
          <p>
            © {new Date().getFullYear()} {STORE.name} · Galeri Furnitur Jati Solid Jambi · Capstone Project A26-CS019
          </p>

          {/* Tautan Dashboard HANYA muncul untuk akun Owner yang sudah terverifikasi */}
          {isOwner && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3.5 py-1.5 font-semibold text-gold-light transition hover:bg-gold/25"
            >
              <Crown size={12} /> Buka Dashboard Owner
            </Link>
          )}
        </div>
      </div>

      {/* Lightbox Perbesar Foto Patokan Lokasi */}
      {zoomLandmark && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/85 p-4 backdrop-blur-sm"
          onClick={() => setZoomLandmark(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-3xl overflow-hidden rounded-2xl border border-gold/40 bg-cream p-3 text-espresso shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-4 px-1">
              <div>
                <p className="text-sm font-bold text-espresso">{zoomLandmark.title}</p>
                <p className="text-xs text-muted">{zoomLandmark.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => setZoomLandmark(null)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sand text-espresso transition hover:bg-espresso hover:text-gold-light"
                aria-label="Tutup foto"
              >
                <X size={16} />
              </button>
            </div>
            <img
              src={zoomLandmark.src}
              alt={zoomLandmark.title}
              className="max-h-[75vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </footer>
  );
}