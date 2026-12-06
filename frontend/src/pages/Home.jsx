import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../components/Reveal';
import Hero from '../components/Hero';
import {
  ArrowRight,
  Star,
  Ruler,
  MessageCircle,
  Clock,
  Sparkles,
  MapPin,
  CheckCircle2,
  Quote,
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

      {/* KATEGORI EDITORIAL (DINAMIS DARI DASHBOARD OWNER) */}
      {categoryList.length > 0 && (
        <section className="section">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="kicker">Koleksi Kayu Jati Solid</span>
              <h2 className="font-heading mt-1.5 text-3xl font-bold text-espresso sm:text-4xl">
                Eksplorasi berdasarkan <span className="italic text-teak">kategori</span>
              </h2>
              <p className="mt-2 text-muted">Temukan karya jati terbaik untuk setiap ruang rumahmu.</p>
            </div>
            <button
              type="button"
              onClick={() => openKoyoWith('Rekomendasi produk unggulan')}
              className="btn-soft !min-h-[42px] !rounded-full !px-4 !py-2 text-sm"
            >
              <Sparkles size={15} className="text-gold-dark" /> Minta Koyo pilihkan
            </button>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {categoryList.map((cat, i) => {
              const list = safeProducts.filter(
                (p) => String(p.category || '').trim().toLowerCase() === cat.toLowerCase(),
              );
              return (
                <Reveal key={cat} delay={i * 0.06}>
                  <Link
                    to={`/catalog?tab=catalog&category=${encodeURIComponent(cat)}`}
                    className="card-alive group relative block overflow-hidden border-gold/25"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-sand sm:aspect-[4/5]">
                      {list[0]?.image && (
                        <ResponsiveImage
                          src={list[0].image}
                          alt={cat}
                          widths={[360, 560, 800]}
                          sizes="(max-width: 767px) 46vw, 20vw"
                          defaultWidth={560}
                          className="h-full w-full object-cover object-center transition duration-700 ease-out group-hover:scale-105 md:group-hover:scale-110"
                        />
                      )}
                      <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-white/25 transition duration-300 group-hover:border-gold-light/65" />
                      <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/20 to-transparent" />
                      <span className="absolute right-3.5 top-3.5 rounded-full border border-gold/40 bg-espresso/80 px-2.5 py-0.5 text-[11px] font-bold text-gold-light backdrop-blur-md">
                        {list.length} item
                      </span>
                      <div className="absolute inset-x-0 bottom-0 p-4 text-cream">
                        <h3 className="font-heading text-xl font-bold">{cat}</h3>
                        <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-gold-light/90 transition group-hover:text-gold-light">
                          Lihat <ArrowRight size={13} className="transition group-hover:translate-x-1" />
                        </p>
                      </div>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* UNGGULAN (DINAMIS DARI DASHBOARD OWNER) */}
      {featured.length > 0 && (
        <section className="section !pt-2">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="kicker">Signature Collection</span>
              <h2 className="font-heading mt-1.5 text-3xl font-bold text-espresso sm:text-4xl">
                Produk <span className="italic text-teak">unggulan</span> kami
              </h2>
              <p className="mt-2 text-muted">Karya jati solid pilihan terbaik dari Meuble Le&apos;Koyo Jambi.</p>
            </div>
            <Link to="/catalog" className="group inline-flex items-center gap-1.5 font-semibold text-teak transition hover:text-espresso">
              Lihat semua katalog <ArrowRight size={17} className="text-gold-dark transition group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product, i) => (
              <Reveal key={product.id} delay={i * 0.08}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* PITA JANGKAUAN LUAR DAERAH JAMBI */}
      <div className="overflow-hidden border-y border-line bg-white/95 py-4">
        <div className="marquee-reverse flex w-max items-center">
          {[0, 1].map((g) => (
            <div key={g} className="flex shrink-0 items-center">
              {reachCities.map((city) => (
                <span
                  key={`${g}-${city}`}
                  className="mx-3 inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-cream px-4 py-1.5 text-sm font-semibold text-espresso shadow-soft"
                >
                  <MapPin size={14} className="text-gold-dark" /> {city}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* TESTIMONI */}
      <section className="section">
        <div>
          <span className="kicker">Dipercaya Pelanggan Nusantara</span>
          <h2 className="font-heading mt-1.5 text-3xl font-bold text-espresso sm:text-4xl">
            Cerita dari <span className="italic text-teak">luar Jambi</span>
          </h2>
          <p className="mt-2 text-muted">Pengalaman nyata pembeli furnitur jati Meuble Le&apos;Koyo dari berbagai kota.</p>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {testimonials
            .filter((t) => t.showOnHome !== false)
            .map((t, i) => {
              const stars = Math.min(5, Math.max(1, Number(t.rating) || 5));
              return (
                <Reveal key={t.id} delay={(i % 3) * 0.08}>
                  <figure className="card-alive relative flex h-full flex-col p-6">
                    <Quote size={36} className="pointer-events-none absolute right-5 top-5 text-gold/25" />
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
                            className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-sand/70 px-3 py-1 text-xs font-semibold text-teak transition hover:border-teak hover:bg-sand"
                          >
                            <Package size={12} /> {t.productName}
                          </Link>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-sand/70 px-3 py-1 text-xs font-semibold text-teak">
                            <Package size={12} /> {t.productName}
                          </span>
                        )}
                      </div>
                    )}

                    <blockquote className="relative mt-3.5 flex-1 text-[16px] leading-relaxed text-bark">
                      "{t.text}"
                    </blockquote>
                    <figcaption className="mt-5 flex items-center justify-between gap-3 border-t border-line/70 pt-4">
                      <div className="flex items-center gap-3">
                        <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/35 bg-gradient-to-br from-sand to-cream font-heading text-lg font-bold text-espresso">
                          {t.name.split(' ').pop()[0]}
                        </span>
                        <div>
                          <span className="block font-semibold text-espresso">{t.name}</span>
                          <span className="flex items-center gap-1 text-xs font-medium text-muted">
                            <MapPin size={12} className="text-gold-dark" /> {t.city}
                          </span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-sage/25 bg-sage/10 px-2.5 py-1 text-[11px] font-semibold text-sage">
                        <CheckCircle2 size={12} /> {t.source === 'customer' ? 'Pembeli Asli' : 'Terverifikasi'}
                      </span>
                    </figcaption>
                  </figure>
                </Reveal>
              );
            })}
        </div>
      </section>

      {/* FAQ */}
      {faqs.length > 0 && (
        <section className="section !pt-2">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <span className="kicker">Pusat Informasi</span>
              <h2 className="font-heading mt-1.5 text-3xl font-bold text-espresso sm:text-4xl">
                Pertanyaan yang sering diajukan
              </h2>
              <p className="mt-3 text-muted">
                Masih ada pertanyaan khusus? Ngobrol langsung dengan Koyo, atau hubungi Pak Nanang lewat WhatsApp.
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <button type="button" onClick={() => openKoyoWith()} className="btn-primary btn-shimmer">
                  <Sparkles size={17} className="text-gold-light" /> Ngobrol dengan Koyo
                </button>
                <a href={WA_BASE} target="_blank" rel="noreferrer" className="btn-outline">
                  <MessageCircle size={17} /> WhatsApp Owner
                </a>
              </div>
            </div>
            <FaqList items={faqs.slice(0, 6)} />
          </div>
        </section>
      )}

      {/* CTA CUSTOM BESPOKE */}
      <section className="mx-auto max-w-6xl px-4 pb-6 pt-4 sm:px-6">
        <div className="luxury-dark relative overflow-hidden rounded-[2rem] border border-gold/40 px-6 py-14 text-center text-cream shadow-lift sm:px-14">
          <div className="pointer-events-none absolute inset-3 rounded-[1.5rem] border border-gold/20" aria-hidden="true" />
          <div className="relative">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-gold/40 bg-gold/15 text-gold-light backdrop-blur-sm">
              <Clock size={26} />
            </span>
            <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.24em] text-gold-light">Bespoke Teak Craftsmanship</p>
            <h2 className="font-heading mx-auto mt-2 max-w-2xl text-3xl font-bold sm:text-4xl">
              Punya ukuran atau model sendiri? <span className="italic text-gold-light">Kami buatkan.</span>
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-cream/75">
              Dari Kitchen Set, Meja, Lemari, Kamar Set, Buffet TV, Pintu/Partisi hingga model khusus lainnya — rancang di Studio Custom atau lihat koleksi yang pernah dicustom di Katalog.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/custom" className="btn-gold !px-6">
                <Ruler size={18} /> Rancang Furniturmu
              </Link>
              <button
                type="button"
                onClick={() => openKoyoWith('Saya mau pesan custom')}
                className="btn border border-gold/45 bg-white/10 text-cream backdrop-blur-sm hover:bg-white/20"
              >
                <Sparkles size={17} className="text-gold-light" /> Diskusi dengan Koyo
              </button>
              <a
                href={WA_BASE}
                target="_blank"
                rel="noreferrer"
                className="btn border border-white/25 text-cream/90 hover:border-gold/50 hover:bg-white/10"
              >
                <MessageCircle size={17} /> Chat Pak Nanang
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}