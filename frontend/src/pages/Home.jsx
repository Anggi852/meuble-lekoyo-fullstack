import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import Hero from '../components/Hero';
import {
  ArrowRight,
  Star,
  Ruler,
  MessageCircle,
  Sparkles,
  MapPin,
  CheckCircle2,
  Package,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import ProductCard from '../components/ProductCard';
import ResponsiveImage from '../components/ResponsiveImage';
import FaqList from '../components/FaqList';
import { WA_BASE } from '../services/whatsapp';
import { getShopStatus } from '../utils/format';

const reachCities = [
  'Kota Jambi',
  'Palembang',
  'Padang',
  'Pekanbaru',
  'Batam',
  'Medan',
  'Bengkulu',
  'Bandar Lampung',
  'Bukittinggi',
  'Dumai',
];

export default function Home() {
  const { products, testimonials, faqs, openKoyoWith } = useApp();

  const safeProducts = useMemo(() => (Array.isArray(products) ? products : []), [products]);

  const categoryList = useMemo(() => {
    const preferred = [
      'Set Ruang Tamu',
      'Meja Makan',
      'Lemari',
      'Buffet',
      'Kursi Sofa',
      'Kursi',
      'Meja',
      'Meja & Kursi Custom',
      'Cermin',
      'Jam',
      'Sketsel',
      'Mimbar',
      'Podium',
    ];
    const seen = new Map();
    safeProducts.forEach((p) => {
      const cat = String(p?.category || '').replace(/\s+/g, ' ').trim();
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.set(cat.toLowerCase(), cat);
      }
    });
    return [...seen.values()].sort((a, b) => {
      const ia = preferred.findIndex((x) => x.toLowerCase() === a.toLowerCase());
      const ib = preferred.findIndex((x) => x.toLowerCase() === b.toLowerCase());
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  }, [safeProducts]);

  const featuredOnly = safeProducts.filter((p) => p.featured);
  const featured = (featuredOnly.length > 0 ? featuredOnly : safeProducts).slice(0, 4);
  const hero = featuredOnly[0] || safeProducts[0];
  const status = getShopStatus();

  return (
    <div>
      <Hero hero={hero} status={status} />

      {/* KATEGORI KOLEKSI */}
      {categoryList.length > 0 && (
        <section className="section">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-3xl font-bold text-espresso sm:text-4xl">
                Kategori Furnitur Jati
              </h2>
              <p className="mt-2 text-muted">Pilih kategori sesuai kebutuhan ruang rumahmu.</p>
            </div>
            <button
              type="button"
              onClick={() => openKoyoWith('Rekomendasi produk unggulan')}
              className="btn-outline !min-h-[44px] !px-4 text-sm"
            >
              <Sparkles size={15} /> Minta Koyo Pilihkan
            </button>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categoryList.map((cat) => {
              const list = safeProducts.filter(
                (p) => String(p.category || '').trim().toLowerCase() === cat.toLowerCase(),
              );
              return (
                <Link
                  key={cat}
                  to={`/catalog?tab=catalog&category=${encodeURIComponent(cat)}`}
                  className="card-alive group relative block overflow-hidden"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-sand sm:aspect-[4/5]">
                    {list[0]?.image && (
                      <ResponsiveImage
                        src={list[0].image}
                        alt={cat}
                        widths={[360, 560, 800]}
                        sizes="(max-width: 767px) 46vw, 20vw"
                        defaultWidth={560}
                        className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/20 to-transparent" />
                    <span className="absolute right-3 top-3 rounded-full bg-espresso px-2.5 py-0.5 text-[11px] font-semibold text-cream">
                      {list.length} item
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-4 text-cream">
                      <h3 className="font-heading text-xl font-bold">{cat}</h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-gold-light">
                        Lihat <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* PRODUK UNGGULAN */}
      {featured.length > 0 && (
        <section className="section !pt-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-3xl font-bold text-espresso sm:text-4xl">
                Produk Unggulan
              </h2>
              <p className="mt-2 text-muted">Koleksi jati solid pilihan dari showroom Jambi.</p>
            </div>
            <Link to="/catalog" className="group inline-flex items-center gap-1.5 font-semibold text-espresso transition hover:text-teak">
              Lihat Semua Katalog <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* JANGKAUAN PENGIRIMAN (STATIS, TANPA MARQUEE BERJALAN) */}
      <section className="border-y border-line bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2.5 px-4 sm:px-6">
          <span className="mr-2 text-xs font-bold uppercase tracking-[0.16em] text-muted">
            Jangkauan Kirim:
          </span>
          {reachCities.map((city) => (
            <span
              key={city}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-3.5 py-1.5 text-sm font-medium text-espresso"
            >
              <MapPin size={13} className="text-teak" /> {city}
            </span>
          ))}
        </div>
      </section>

      {/* TESTIMONI PELANGGAN */}
      <section className="section">
        <div>
          <h2 className="font-heading text-3xl font-bold text-espresso sm:text-4xl">
            Ulasan Pembeli Luar Jambi
          </h2>
          <p className="mt-2 text-muted">Pengalaman pembeli furnitur jati Meuble Le&apos;Koyo dari berbagai kota.</p>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {testimonials
            .filter((t) => t.showOnHome !== false)
            .map((t) => {
              const stars = Math.min(5, Math.max(1, Number(t.rating) || 5));
              return (
                <figure key={t.id} className="card flex h-full flex-col p-6">
                  <div className="flex gap-1 text-gold">
                    {[...Array(5)].map((_, k) => (
                      <Star
                        key={k}
                        size={16}
                        fill={k < stars ? 'currentColor' : 'none'}
                        className={k < stars ? 'text-gold' : 'text-line'}
                      />
                    ))}
                  </div>

                  {t.productName && (
                    <div className="mt-3">
                      {t.productId ? (
                        <Link
                          to={`/product/${t.productId}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-3 py-1 text-xs font-semibold text-teak transition hover:border-espresso"
                        >
                          <Package size={12} /> {t.productName}
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-3 py-1 text-xs font-semibold text-teak">
                          <Package size={12} /> {t.productName}
                        </span>
                      )}
                    </div>
                  )}

                  <blockquote className="mt-3.5 flex-1 text-[16px] leading-relaxed text-bark">
                    &ldquo;{t.text}&rdquo;
                  </blockquote>
                  <figcaption className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-full border border-line bg-cream font-heading text-base font-bold text-espresso">
                        {t.name.split(' ').pop()[0]}
                      </span>
                      <div>
                        <span className="block font-semibold text-espresso">{t.name}</span>
                        <span className="flex items-center gap-1 text-xs font-medium text-muted">
                          <MapPin size={12} className="text-teak" /> {t.city}
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-sage/10 px-2.5 py-1 text-[11px] font-semibold text-sage">
                      <CheckCircle2 size={12} /> {t.source === 'customer' ? 'Pembeli Asli' : 'Terverifikasi'}
                    </span>
                  </figcaption>
                </figure>
              );
            })}
        </div>
      </section>

      {/* FAQ */}
      {faqs.length > 0 && (
        <section className="section !pt-4">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <h2 className="font-heading text-3xl font-bold text-espresso sm:text-4xl">
                Pertanyaan Umum
              </h2>
              <p className="mt-3 text-muted">
                Masih ada pertanyaan khusus? Tanya langsung ke Koyo atau hubungi Pak Nanang lewat WhatsApp.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" onClick={() => openKoyoWith()} className="btn-primary">
                  <Sparkles size={16} /> Tanya Koyo
                </button>
                <a href={WA_BASE} target="_blank" rel="noreferrer" className="btn-outline">
                  <MessageCircle size={16} /> Chat Pak Nanang
                </a>
              </div>
            </div>
            <FaqList items={faqs.slice(0, 6)} />
          </div>
        </section>
      )}

      {/* CTA CUSTOM */}
      <section className="mx-auto max-w-6xl px-4 pb-6 pt-4 sm:px-6">
        <div className="rounded-2xl bg-espresso px-6 py-12 text-center text-cream sm:px-14 sm:py-14">
          <h2 className="font-heading mx-auto max-w-2xl text-3xl font-bold sm:text-4xl">
            Punya ukuran atau model sendiri? Kami buatkan.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-cream/80">
            Rancang Kitchen Set, Meja, Lemari, Kamar Set, Buffet TV, hingga Pintu dan Partisi di Studio Custom kami.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/custom" className="btn-gold px-6">
              <Ruler size={18} /> Rancang Furnitur Custom
            </Link>
            <a
              href={WA_BASE}
              target="_blank"
              rel="noreferrer"
              className="btn border border-white/30 text-cream hover:border-white hover:bg-white/10"
            >
              <MessageCircle size={17} /> Chat Pak Nanang
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}