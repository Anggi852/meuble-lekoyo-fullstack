import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { useApp } from '../context/AppContext';
import { useMatchMedia } from '../hooks/useCardTilt';
import { getProductImages } from '../utils/image';
import { isPlainClick, navigateWithTransition, productPhotoStyle } from '../utils/viewTransition';

const EASE = [0.22, 1, 0.36, 1];

const REASONS = [
  {
    id: 'tahan-rayap',
    title: 'Tahan rayap',
    text: 'Kayu jati diberi lapisan anti-rayap di setiap sambungan, jadi furnitur tetap utuh bertahun-tahun.',
    src: '/videos/01-tahan-rayap.mp4',
  },
  {
    id: 'garansi-seumur-hidup',
    title: 'Garansi seumur hidup',
    text: 'Ada sambungan yang longgar atau retak? Kami perbaiki, selama furniturnya masih Anda pakai.',
    src: '/videos/02-garansi-seumur-hidup.mp4',
  },
  {
    id: 'jati-asli-jepara',
    title: 'Jati asli Jepara',
    text: 'Kayu jati padat, bukan papan partikel. Kokoh dipakai sehari-hari, dari generasi ke generasi.',
    src: '/videos/03-jati-asli-jepara.mp4',
  },
];

/*
 * Alur scroll (0 → 1) di laptop:
 *   pembuka (judul besar) → alasan 1 → alasan 2 → alasan 3 → penutup (orbit produk + ajakan).
 * KEYS = titik progres scroll; tiap pasangan nilai di bawah = "tahan" lalu "berubah bentuk".
 */
const KEYS = [0, 0.1, 0.18, 0.36, 0.44, 0.6, 0.68, 0.82, 0.9, 1];
// Posisi & ukuran kartu (persen dari panggung) per tahap: pembuka, 1, 2, 3, penutup.
const CARD = {
  left: [60, 50, 56, 46, 63],
  top: [80, 12, 6, 14, 35],
  width: [12, 40, 32, 46, 14],
  height: [16, 76, 88, 72, 30],
};
const BG = ['#FAF6EE', '#F6EFE3', '#EEF0EA', '#F3E8DA', '#FAF6EE'];
const stretch = (stages) => [0, 0, 1, 1, 2, 2, 3, 3, 4, 4].map((i) => stages[i]);
const reasonAt = (p) => (p < 0.4 ? 0 : p < 0.64 ? 1 : 2);

const ORBIT_COUNT = 6;

function shortPrice(n) {
  const v = Number(n) || 0;
  if (v >= 1e6) return `Rp ${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  return `Rp ${Math.round(v / 1e3)} rb`;
}

function safePlay(video) {
  if (!video) return;
  video.muted = true;
  const p = video.play();
  if (p && typeof p.catch === 'function') p.catch(() => {});
}

// Produk paling laku (lalu yang Ready) untuk penutup; ikut berubah otomatis mengikuti katalog.
function useShowcaseProducts() {
  const { products, soldOf } = useApp();
  return useMemo(() => {
    const list = (Array.isArray(products) ? products : [])
      .map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        url: getProductImages(p)[0]?.url || p.image,
        sold: soldOf(p.id).total,
        ready: p.stockStatus !== 'Terjual',
      }))
      .filter((p) => p.url);
    list.sort((a, b) => b.sold - a.sold || Number(b.ready) - Number(a.ready));
    return list.slice(0, ORBIT_COUNT);
  }, [products, soldOf]);
}

function CatalogButton({ navigate }) {
  return (
    <Link
      to="/catalog"
      onClick={(e) => {
        // Pindah ke katalog dengan transisi halaman yang halus.
        if (!isPlainClick(e)) return;
        e.preventDefault();
        navigateWithTransition(navigate, '/catalog');
      }}
      className="group relative mt-6 inline-flex items-center gap-3 overflow-hidden bg-[#141414] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E3F22]"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 -translate-x-full bg-[#6E3F22] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 motion-reduce:transition-none"
      />
      <span className="relative">Lihat koleksi furnitur</span>
      <ArrowRight size={14} className="relative transition-transform duration-300 group-hover:translate-x-1" />
    </Link>
  );
}

function ProductThumb({ product, navigate, className = '', style }) {
  return (
    <button
      type="button"
      onClick={() => navigateWithTransition(navigate, `/product/${product.id}`)}
      className={`group/thumb text-left ${className}`}
      style={style}
      aria-label={`Lihat ${product.name}`}
    >
      <span
        className="block aspect-[4/5] overflow-hidden bg-[#EFE7D8] shadow-[0_18px_30px_-20px_rgba(0,0,0,0.55)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/thumb:-translate-y-1.5"
        style={productPhotoStyle('p', product.id)}
      >
        <ResponsiveImage
          src={product.url}
          alt=""
          widths={[240, 400]}
          sizes="140px"
          defaultWidth={240}
          className="h-full w-full object-cover"
        />
      </span>
      <span className="mt-1.5 block truncate text-[11px] leading-snug text-[#141414]">
        {product.name} · <span className="text-[#6E3F22]">{shortPrice(product.price)}</span>
      </span>
    </button>
  );
}

/** Foto produk berputar mengelilingi kartu tengah; berhenti halus saat disentuh kursor. */
function ProductOrbit({ items, running, navigate }) {
  const wrapRef = useRef(null);
  const itemRefs = useRef([]);
  const state = useRef({ angle: 0, speed: 1, target: 1 });

  useEffect(() => {
    if (!running || items.length === 0) return undefined;
    let raf = 0;
    let last = performance.now();
    const frame = (now) => {
      const s = state.current;
      const dt = Math.min(50, now - last);
      last = now;
      s.speed += (s.target - s.speed) * 0.06;
      s.angle += s.speed * dt * 0.00032;
      const wrap = wrapRef.current;
      if (wrap) {
        const W = wrap.clientWidth;
        const H = wrap.clientHeight;
        const rx = W * 0.44;
        const ry = H * 0.27;
        itemRefs.current.forEach((el, i) => {
          if (!el) return;
          const a = s.angle + (i * Math.PI * 2) / items.length;
          const x = Math.cos(a);
          const z = Math.sin(a); // -1 = belakang, 1 = depan
          const scale = 0.72 + 0.28 * ((z + 1) / 2);
          el.style.transform = `translate(${(W / 2 + x * rx - el.offsetWidth / 2).toFixed(1)}px, ${(
            H / 2 + z * ry - el.offsetHeight / 2
          ).toFixed(1)}px) scale(${scale.toFixed(3)}) rotate(${(x * -5).toFixed(1)}deg)`;
          el.style.zIndex = String(z > 0 ? 30 + Math.round(z * 10) : 10 + Math.round((z + 1) * 5));
          el.style.opacity = (0.55 + 0.45 * ((z + 1) / 2)).toFixed(2);
          el.style.filter = z < -0.3 ? `blur(${((-z - 0.3) * 1.6).toFixed(1)}px)` : 'none';
        });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [running, items.length]);

  return (
    <div
      ref={wrapRef}
      className="absolute inset-0"
      onMouseEnter={() => {
        state.current.target = 0;
      }}
      onMouseLeave={() => {
        state.current.target = 1;
      }}
    >
      {items.map((p, i) => (
        <div
          key={p.id}
          ref={(el) => {
            itemRefs.current[i] = el;
          }}
          className="absolute left-0 top-0 w-[100px] will-change-transform lg:w-[112px]"
        >
          <ProductThumb product={p} navigate={navigate} className="w-full" />
        </div>
      ))}
    </div>
  );
}

/* ==================== LAPTOP: PANGGUNG YANG BERUBAH SAAT DI-SCROLL ==================== */
function ScrollStage({ products }) {
  const navigate = useNavigate();
  const sectionRef = useRef(null);
  const videoRefs = useRef([]);
  const [active, setActive] = useState(0);
  const [ended, setEnded] = useState(false);
  const inView = useInView(sectionRef, { margin: '200px 0px' });

  const { scrollYProgress: p } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });

  useMotionValueEvent(p, 'change', (v) => {
    const idx = reasonAt(v);
    setActive((prev) => (prev === idx ? prev : idx));
    const end = v > 0.86;
    setEnded((prev) => (prev === end ? prev : end));
  });

  // Hanya video alasan yang sedang tampil yang diputar.
  useEffect(() => {
    videoRefs.current.forEach((v, i) => {
      if (!v) return;
      if (inView && i === active) safePlay(v);
      else v.pause();
    });
  }, [active, inView]);

  const cardLeft = useTransform(p, KEYS, stretch(CARD.left));
  const cardTop = useTransform(p, KEYS, stretch(CARD.top));
  const cardW = useTransform(p, KEYS, stretch(CARD.width));
  const cardH = useTransform(p, KEYS, stretch(CARD.height));
  const cardLeftPct = useMotionTemplate`${cardLeft}%`;
  const cardTopPct = useMotionTemplate`${cardTop}%`;
  const cardWPct = useMotionTemplate`${cardW}%`;
  const cardHPct = useMotionTemplate`${cardH}%`;
  const cardOpacity = useTransform(p, [0, 0.1, 0.16], [0, 0, 1]);
  const bg = useTransform(p, KEYS, stretch(BG));

  const introOpacity = useTransform(p, [0, 0.08, 0.15], [1, 1, 0]);
  const introScale = useTransform(p, [0, 0.08, 0.16], [1, 1, 0.55]);
  const introY = useTransform(p, [0, 0.08, 0.16], [0, 0, -120]);
  const labelOpacity = useTransform(p, [0.12, 0.18, 0.84, 0.9], [0, 1, 1, 0]);
  const storyOpacity = useTransform(p, [0.14, 0.2, 0.82, 0.88], [0, 1, 1, 0]);
  const storyX = useTransform(p, [0.82, 0.88], [0, -30]);
  const bar1 = useTransform(p, [0.18, 0.4], [0, 1]);
  const bar2 = useTransform(p, [0.44, 0.64], [0, 1]);
  const bar3 = useTransform(p, [0.68, 0.82], [0, 1]);
  const endOpacity = useTransform(p, [0.86, 0.94], [0, 1]);
  const endY = useTransform(p, [0.86, 0.94], [24, 0]);
  const orbitScale = useTransform(p, [0.86, 0.95], [0.8, 1]);
  const tagOpacity = useTransform(p, [0.82, 0.88], [1, 0]);

  return (
    <motion.section
      ref={sectionRef}
      aria-label="Kenapa memilih Le'Koyo"
      style={{ backgroundColor: bg }}
      className="relative h-[460vh] text-[#141414]"
    >
      <div className="sticky top-0 h-screen overflow-hidden">
        <div className="relative mx-auto h-full max-w-6xl px-8 pb-10 pt-28">
          <div className="relative h-full">
            {/* Pembuka: judul besar di tengah */}
            <motion.div
              style={{ opacity: introOpacity, scale: introScale, y: introY }}
              className="pointer-events-none absolute inset-x-0 top-[30%] text-center"
            >
              <h2 className="font-heading text-5xl font-medium tracking-[-0.01em] lg:text-6xl">
                Kenapa memilih Le&apos;Koyo?
              </h2>
              <p className="mt-4 text-[15px] text-[#141414]/60">Tiga alasan furnitur jati kami awet dipakai.</p>
            </motion.div>

            {/* Label kecil yang menempel setelah judul mengecil */}
            <motion.p
              style={{ opacity: labelOpacity }}
              className="font-heading absolute left-0 top-0 text-lg text-[#141414]"
            >
              Kenapa memilih Le&apos;Koyo?
            </motion.p>

            {/* Cerita: angka besar, judul alasan, kalimat, garis progres */}
            <motion.div
              style={{ opacity: storyOpacity, x: storyX }}
              className="absolute left-0 top-1/2 w-[38%] -translate-y-1/2"
            >
              <div className="font-heading h-[88px] overflow-hidden text-[88px] leading-none text-[#C69B3A]">
                <motion.div animate={{ y: -88 * active }} transition={{ duration: 0.6, ease: EASE }}>
                  {REASONS.map((r, i) => (
                    <span key={r.id} className="block h-[88px]">
                      {i + 1}
                    </span>
                  ))}
                </motion.div>
              </div>
              <div className="relative mt-4 h-[150px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.45, ease: EASE }}
                  >
                    <h3 className="font-heading text-[34px] font-medium leading-tight">{REASONS[active].title}</h3>
                    <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-[#141414]/65">{REASONS[active].text}</p>
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="mt-6 flex max-w-sm gap-2" aria-hidden="true">
                {[bar1, bar2, bar3].map((bar, i) => (
                  <span key={i} className="relative h-[2px] flex-1 bg-[#141414]/12">
                    <motion.span style={{ scaleX: bar }} className="absolute inset-0 origin-left bg-[#141414]" />
                  </span>
                ))}
              </div>
            </motion.div>

            {/* Kartu video yang berubah bentuk */}
            <motion.div
              style={{ left: cardLeftPct, top: cardTopPct, width: cardWPct, height: cardHPct, opacity: cardOpacity }}
              className="absolute z-20 overflow-hidden bg-[#EFE7D8] shadow-[0_40px_70px_-40px_rgba(27,19,13,0.6)]"
            >
              {REASONS.map((r, i) => (
                <video
                  key={r.id}
                  ref={(el) => {
                    videoRefs.current[i] = el;
                  }}
                  src={r.src}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-hidden="true"
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                    i === active ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              ))}
              <motion.span
                style={{ opacity: tagOpacity }}
                className="absolute bottom-0 left-0 bg-[#141414]/70 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm"
              >
                {active + 1} · {REASONS[active].title}
              </motion.span>
            </motion.div>

            {/* Penutup: ajakan + produk yang berputar mengelilingi kartu */}
            <motion.div
              style={{ opacity: endOpacity, y: endY }}
              className={`absolute left-0 top-1/2 w-[34%] -translate-y-1/2 ${ended ? '' : 'pointer-events-none'}`}
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A6741D]">
                Koleksi showroom
              </span>
              <h3 className="font-heading mt-2 text-[34px] font-medium leading-tight">
                Tertarik melihat karya jati lainnya?
              </h3>
              <p className="mt-3 text-[15px] leading-relaxed text-[#141414]/65">
                Arahkan kursor untuk menghentikan putaran, klik foto untuk melihat produknya.
              </p>
              <CatalogButton navigate={navigate} />
            </motion.div>

            <motion.div
              style={{ opacity: endOpacity, scale: orbitScale }}
              className={`absolute bottom-0 left-[40%] right-0 top-0 z-30 ${ended ? '' : 'pointer-events-none'}`}
            >
              <ProductOrbit items={products} running={ended && inView} navigate={navigate} />
            </motion.div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

/* ==================== HP / KURANGI ANIMASI: TERSUSUN BIASA ==================== */
function SimpleStack({ products, animate }) {
  const navigate = useNavigate();
  const reveal = animate
    ? {
        initial: { opacity: 0, y: 36, clipPath: 'inset(8% 6%)' },
        whileInView: { opacity: 1, y: 0, clipPath: 'inset(0% 0%)' },
        viewport: { once: true, amount: 0.25 },
        transition: { duration: 0.8, ease: EASE },
      }
    : {};

  return (
    <section aria-label="Kenapa memilih Le'Koyo" className="bg-[#FAF6EE] px-5 py-20 text-[#141414] sm:px-8">
      <div className="mx-auto max-w-3xl">
        <h2 className="font-heading text-center text-[34px] font-medium leading-tight sm:text-5xl">
          Kenapa memilih Le&apos;Koyo?
        </h2>
        <p className="mt-3 text-center text-sm text-[#141414]/60">Tiga alasan furnitur jati kami awet dipakai.</p>

        <div className="mt-12 space-y-14">
          {REASONS.map((r, i) => (
            <motion.article key={r.id} {...reveal}>
              <video
                src={r.src}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden="true"
                className="aspect-square w-full bg-[#EFE7D8] object-cover shadow-[0_30px_50px_-34px_rgba(27,19,13,0.5)]"
              />
              <div className="mt-5 flex items-baseline gap-4">
                <span className="font-heading text-5xl leading-none text-[#C69B3A]">{i + 1}</span>
                <div>
                  <h3 className="font-heading text-2xl font-medium">{r.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#141414]/65">{r.text}</p>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        <motion.div {...reveal} className="mt-16">
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A6741D]">Koleksi showroom</span>
          <h3 className="font-heading mt-2 text-[28px] font-medium leading-tight">Tertarik melihat karya jati lainnya?</h3>
          {products.length > 0 && (
            <div className="no-scrollbar -mx-5 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8">
              {products.map((p) => (
                <ProductThumb key={p.id} product={p} navigate={navigate} className="w-[132px] shrink-0 snap-start" />
              ))}
            </div>
          )}
          <CatalogButton navigate={navigate} />
        </motion.div>
      </div>
    </section>
  );
}

export default function WhyLeKoyo() {
  const products = useShowcaseProducts();
  const reduceMotion = useReducedMotion();
  const isDesktop = useMatchMedia('(min-width: 768px)');

  if (isDesktop && !reduceMotion) return <ScrollStage products={products} />;
  return <SimpleStack products={products} animate={!reduceMotion} />;
}
