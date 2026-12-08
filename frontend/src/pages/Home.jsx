import { useMemo } from 'react';
import { Link } from 'react-router-dom';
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
import HeroPanorama from '../components/HeroPanorama';
import { WA_BASE } from '../services/whatsapp';
import WhyLeKoyo from '../components/WhyLeKoyo';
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

function SectionKicker({ label }) {
  return (
    <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-dark">
      <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true" />
      {label}
    </span>
  );
}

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

  return (
    <div>
      {/* HERO PANORAMA 4 RUANGAN */}
      <HeroPanorama
        products={safeProducts}
        nextSectionId="koleksi-showroom"
      />
      {/* KENAPA MEMILIH LE'KOYO (3 VIDEO INTERAKTIF + CTA KATALOG) */}
      <WhyLeKoyo />
      {/* KATEGORI FURNITUR JATI */}
      {categoryList.length > 0 && (
        <section className="section">
          <div data-intro-reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <SectionKicker label="Koleksi Ruang" />
              <h2 className="font-heading mt-2 text-3xl font-bold text-[#1B130D] sm:text-4xl">
                Kategori Furnitur Jati
              </h2>
              <p className="mt-2 text-[#6B5E52]">Pilih kategori sesuai kebutuhan ruang rumahmu.</p>
            </div>
            <button
              type="button"
              onClick={() => openKoyoWith('Rekomendasi produk unggulan')}
              className="btn-outline !min-h-[44px] !px-4 text-sm"
            >
              <Sparkles size={15} className="text-gold-dark" /> Minta Koyo Pilihkan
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
                    <div className="pointer-events-none absolute inset-2 rounded-xl border border-white/25 transition-colors duration-200 group-hover:border-gold-light/65" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1B130D]/85 via-[#1B130D]/20 to-transparent" />
                    <span className="absolute right-3 top-3 rounded-full border border-gold/35 bg-[#1B130D]/90 px-2.5 py-0.5 text-[11px] font-semibold text-gold-light">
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

      {/* PRODUK UNGGULAN (Target tombol "Koleksi Asli ↓" dari Hero) */}
      {featured.length > 0 && (
        <section id="koleksi-showroom" className="border-y border-[#E5DAC8] bg-[#F4ECE0]/75">
          <div className="section">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <SectionKicker label="Pilihan Showroom" />
                <h2 className="font-heading mt-2 text-3xl font-bold text-[#1B130D] sm:text-4xl">
                  Produk Unggulan
                </h2>
                <p className="mt-2 text-[#6B5E52]">Koleksi kayu jati solid pilihan dari Meuble Le&apos;Koyo Jambi.</p>
              </div>
              <Link
                to="/catalog"
                className="group inline-flex items-center gap-1.5 rounded-xl border border-[#DFD2BE] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B130D] transition hover:border-[#1B130D] hover:bg-[#1B130D] hover:text-cream"
              >
                Lihat Semua Katalog <ArrowRight size={16} className="text-gold-dark transition-transform group-hover:translate-x-0.5 group-hover:text-gold-light" />
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* JANGKAUAN PENGIRIMAN LUAR DAERAH */}
      <section className="border-b border-[#E5DAC8] bg-white py-7">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <span className="inline-flex shrink-0 items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-dark">
              <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true" />
              Pengiriman Luar Jambi
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {reachCities.map((city) => (
                <span
                  key={city}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DAC7] bg-[#FAF6F0] px-3.5 py-1.5 text-xs font-semibold text-[#1B130D] sm:text-[13px]"
                >
                  <MapPin size={12} className="text-gold-dark" /> {city}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ULASAN PEMBELI LUAR JAMBI */}
      <section className="section">
        <div>
          <SectionKicker label="Kepercayaan Pelanggan" />
          <h2 className="font-heading mt-2 text-3xl font-bold text-[#1B130D] sm:text-4xl">
            Ulasan Pembeli Luar Jambi
          </h2>
          <p className="mt-2 text-[#6B5E52]">Pengalaman nyata pembeli furnitur jati Meuble Le&apos;Koyo dari berbagai kota.</p>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {testimonials
            .filter((t) => t.showOnHome !== false)
            .map((t) => {
              const stars = Math.min(5, Math.max(1, Number(t.rating) || 5));
              return (
                <figure key={t.id} className="card flex h-full flex-col p-6">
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
                      {t.name.split(' ').pop()[0]}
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
            })}
        </div>
      </section>

      {/* PERTANYAAN UMUM (FAQ) */}
      {faqs.length > 0 && (
        <section className="border-t border-[#E5DAC8] bg-[#F4ECE0]/55">
          <div className="section">
            <div className="grid gap-8 lg:grid-cols-[1fr_1.6fr]">
              <div>
                <SectionKicker label="Pusat Informasi" />
                <h2 className="font-heading mt-2 text-3xl font-bold text-[#1B130D] sm:text-4xl">
                  Pertanyaan Umum
                </h2>
                <p className="mt-3 text-[#6B5E52]">
                  Masih ada pertanyaan khusus soal ukuran, sistem tabung, atau ongkos kirim? Tanya Koyo atau hubungi Pak Nanang lewat WhatsApp.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button type="button" onClick={() => openKoyoWith()} className="btn-primary">
                    <Sparkles size={16} className="text-gold-light" /> Tanya Koyo
                  </button>
                  <a href={WA_BASE} target="_blank" rel="noreferrer" className="btn-outline">
                    <MessageCircle size={16} className="text-teak" /> Chat Pak Nanang
                  </a>
                </div>
              </div>
              <FaqList items={faqs.slice(0, 6)} />
            </div>
          </div>
        </section>
      )}

      {/* CTA CUSTOM (Senada Kotak Logo Espresso & Bingkai Emas) */}
      <section className="mx-auto max-w-6xl px-4 pb-4 pt-12 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-gold/35 bg-[#1B130D] px-6 py-12 text-center text-cream shadow-[0_14px_34px_rgba(27,19,13,0.16)] sm:px-14 sm:py-14">
          <div className="pointer-events-none absolute inset-3 rounded-xl border border-gold/25" aria-hidden="true" />
          <div className="relative">
            <div className="flex items-center justify-center gap-3">
              <span className="h-[1px] w-10 bg-gold/60" aria-hidden="true" />
              <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-gold-light">
                Studio Custom Jati
              </span>
              <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true" />
              <span className="h-[1px] w-10 bg-gold/60" aria-hidden="true" />
            </div>

            <h2 className="font-heading mx-auto mt-3 max-w-2xl text-3xl font-bold sm:text-4xl">
              Punya ukuran atau model sendiri? Kami buatkan.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-cream/80">
              Rancang Kitchen Set, Meja, Lemari, Kamar Set, Buffet TV, hingga Pintu dan Partisi sesuai ukuran ruang rumahmu.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/custom" className="btn-gold px-6">
                <Ruler size={18} /> Rancang Furnitur Custom
              </Link>
              <a
                href={WA_BASE}
                target="_blank"
                rel="noreferrer"
                className="btn border border-gold/40 bg-white/[0.04] text-cream hover:border-gold hover:bg-white/10"
              >
                <MessageCircle size={17} className="text-gold-light" /> Chat Pak Nanang
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}