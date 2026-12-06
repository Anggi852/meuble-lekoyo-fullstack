import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, MapPin, MessageCircle } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { WA_BASE } from '../services/whatsapp';
import { STORE } from '../data/store';
import { formatRupiah } from '../utils/format';

const ease = [0.22, 1, 0.36, 1];

export default function Hero({ hero, status }) {
  const reduce = useReducedMotion();

  return (
    <section
      data-enter
      className="border-b border-line bg-cream"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-16">
        {/* Kolom Teks */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
        >
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-bark">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5">
              <span className={`h-2 w-2 shrink-0 rounded-full ${status.open ? 'bg-sage' : 'bg-wood/60'}`} />
              <span>{status.label}</span>
            </span>
            <a
              href={STORE.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-teak transition hover:border-espresso hover:text-espresso"
            >
              <MapPin size={13} /> Telanaipura, Jambi
            </a>
          </div>

          <h1 className="font-heading mt-5 text-[clamp(2.1rem,5.4vw,3.6rem)] font-bold leading-[1.1] text-espresso">
            Furnitur Kayu Jati Solid Asli Jambi
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-bark sm:text-[17px]">
            Meuble Le&apos;Koyo menyediakan kursi tamu ukir, meja makan, lemari, hingga kitchen set dan pesanan custom. Pengerjaan rapi ±2 bulan, tersedia pembayaran tunai maupun sistem tabung, dengan pengiriman ke luar Jambi.
          </p>

          {/* Maksimal 2 tombol utama: kata kerja + objek */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link to="/catalog" className="btn-primary group w-full sm:w-auto sm:px-6">
              Lihat Katalog <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a href={WA_BASE} target="_blank" rel="noreferrer" className="btn-outline w-full sm:w-auto sm:px-6">
              <MessageCircle size={17} /> Hubungi Pak Nanang
            </a>
          </div>

          {/* Fakta inti */}
          <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-line pt-5 text-sm">
            <div>
              <dt className="text-xs font-medium text-muted">Material</dt>
              <dd className="mt-0.5 font-semibold text-espresso">Jati Solid Asli</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted">Estimasi Custom</dt>
              <dd className="mt-0.5 font-semibold text-espresso">±2 Bulan</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted">Pembayaran</dt>
              <dd className="mt-0.5 font-semibold text-espresso">Tunai &amp; Tabung</dd>
            </div>
          </dl>
        </motion.div>

        {/* Kolom Foto Showroom Asli */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease }}
          className="space-y-3"
        >
          <div className="overflow-hidden rounded-2xl border border-line bg-sand">
            <div className="aspect-[4/3] w-full overflow-hidden">
              <img
                src="/images/showroom-lekoyo.jpg"
                alt="Showroom Meuble Le'Koyo di Telanaipura, Jambi"
                fetchPriority="high"
                className="h-full w-full object-cover object-center"
              />
            </div>
          </div>

          {hero && (
            <Link
              to={`/product/${hero.id}`}
              className="card-alive group flex items-center gap-3.5 p-3"
            >
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sand">
                <ResponsiveImage
                  src={hero.image}
                  alt={hero.name}
                  widths={[160, 320]}
                  sizes="64px"
                  defaultWidth={240}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-heading truncate text-base font-bold text-espresso">{hero.name}</p>
                <p className="mt-0.5 text-sm font-bold text-teak">{formatRupiah(hero.price)}</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-xs font-bold uppercase tracking-wider text-espresso">
                Detail <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          )}
        </motion.div>
      </div>
    </section>
  );
}