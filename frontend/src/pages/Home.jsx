import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  MapPin,
  CheckCircle2,
  Package,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import FaqList from '../components/FaqList';
import HeroPanorama from '../components/HeroPanorama';
import WhyLeKoyo from '../components/WhyLeKoyo';

function SectionKicker({ label }) {
  return (
    <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-dark">
      <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true" />
      {label}
    </span>
  );
}

export default function Home() {
  const { products, testimonials, faqs } = useApp();

  const safeProducts = useMemo(() => (Array.isArray(products) ? products : []), [products]);

  return (
    <div>
      {/* HERO PANORAMA 4 RUANGAN */}
      <HeroPanorama products={safeProducts} />

      {/* KENAPA MEMILIH LE'KOYO (3 VIDEO INTERAKTIF + CTA KATALOG) */}
      <WhyLeKoyo />

      {/* ULASAN PEMBELI LUAR JAMBI */}
      <section className="section border-t border-[#E5DAC8]">
        <div>
          <SectionKicker label="Kepercayaan Pelanggan" />
          <h2 className="font-heading mt-2 text-3xl font-bold text-[#1B130D] sm:text-4xl">
            Ulasan Pembeli Luar Jambi
          </h2>
          <p className="mt-2 text-[#6B5E52]">
            Pengalaman nyata pembeli furnitur jati Meuble Le&apos;Koyo dari berbagai kota.
          </p>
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

      {/* FAQ */}
      {faqs.length > 0 && (
        <section className="mx-auto max-w-6xl border-t border-[#E5DAC8] px-4 py-12 sm:px-6 sm:py-14">
          <h2 className="font-heading mb-8 text-2xl font-bold tracking-tight text-[#1B130D] sm:text-3xl">
            FAQ
          </h2>
          <FaqList items={faqs.slice(0, 4)} />
        </section>
      )}
    </div>
  );
}
