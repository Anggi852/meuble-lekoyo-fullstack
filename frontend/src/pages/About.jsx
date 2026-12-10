import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, ZoomIn } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STORE } from '../data/store';
import { WA_BASE } from '../services/whatsapp';
import Lightbox from '../components/about/Lightbox';
import WoodPhotoCard from '../components/about/WoodPhotoCard';
import { ClipRevealText, Eyebrow, InViewRise } from '../components/about/primitives';
import { EASE_OUT_EXPO, HOVER_SPRING, useCanHover, useScrollParallax } from '../components/about/motionUtils';

// Foto toko asli (folder public). Foto kayu jati: public/images/kayu (sumber & lisensi di KREDIT.txt).
const HERO_PHOTO = '/images/showroom-lekoyo.jpg';

// Kualitas kayu jati: foto HD dari Wikimedia Commons (lihat public/images/kayu/KREDIT.txt).
const SLIDES = [
  {
    ghost: ['SERAT', 'LURUS', 'RAPAT', 'STABIL'],
    title: 'Serat lurus dan rapat',
    text: 'Didapat dari potongan papan yang tegak lurus lingkar tahun. Seratnya rapi, stabil, dan tidak mudah melengkung; cocok untuk daun pintu dan rangka.',
    photo: '/images/kayu/serat-lurus.webp',
    caption: ['Serat Lurus', 'Potongan quarter-sawn'],
  },
  {
    ghost: ['SERAT', 'BUNGA', 'KHAS', 'JATI'],
    title: 'Serat bunga khas jati',
    text: 'Motif lengkung seperti nyala api muncul dari potongan papan biasa. Corak inilah yang membuat permukaan meja dan lemari jati terlihat hidup.',
    photo: '/images/kayu/serat-bunga.webp',
    caption: ['Serat Bunga', 'Corak lengkung alami'],
  },
  {
    ghost: ['TERAS', 'JATI', 'TAHAN', 'RAYAP'],
    title: 'Bagian teras paling kuat',
    text: 'Inti batang (teras) berwarna cokelat keemasan dan mengandung minyak alami yang membuatnya tahan rayap. Bagian luar yang pucat (gubal) lebih lunak.',
    photo: '/images/kayu/teras-gubal.webp',
    caption: ['Teras & Gubal', 'Penampang batang jati'],
  },
  {
    ghost: ['LINGKAR', 'TAHUN', 'RAPAT', 'PADAT'],
    title: 'Lingkar tahun rapat, kayu padat',
    text: 'Jati yang tumbuh lambat memiliki lingkar tahun rapat sehingga kayunya lebih padat, berat, dan awet dipakai bertahun-tahun.',
    photo: '/images/kayu/lingkar-tahun.webp',
    caption: ['Lingkar Tahun', 'Foto: Vengolis, CC BY-SA 4.0'],
  },
];

const PROCESS = [
  {
    title: 'Furnitur Siap Pakai & Custom',
    text: 'Pilihan kursi tamu, meja makan, lemari, hingga kitchen set sesuai ukuran ruangan.',
    to: '/catalog',
  },
  {
    title: 'Waktu Pengerjaan ~2 Bulan',
    text: 'Bahan baku dipesan khusus dan dikerjakan bertahap agar sambungan kuat dan finishing rata.',
    to: '/custom',
  },
  {
    title: 'Tunai atau Sistem Tabung',
    text: 'Besaran uang muka dan jadwal pelunasan dibicarakan terbuka langsung dengan pemilik toko.',
    to: '/faq',
  },
  {
    title: 'Pengiriman Dalam & Luar Jambi',
    text: 'Dikemas rapi dan dikabari berkala lewat WhatsApp hingga furnitur tiba di rumah Anda.',
    href: '#lokasi-showroom',
  },
];

const FACTS = [
  { value: '~2 Bln', label: 'Estimasi pengerjaan pesanan custom' },
  { value: '100%', label: 'Material kayu jati solid pilihan' },
  { value: '2 Opsi', label: 'Pembayaran tunai atau sistem tabung' },
  { value: 'Luar Jambi', label: 'Pengiriman dalam & luar kota Jambi' },
];

const LANDMARKS = [
  {
    src: '/images/patokan-telkom.jpg',
    title: 'Gedung Telkom Witel Jambi',
    note: 'Patokan utama, tepat di seberang showroom',
    position: 'center 62%',
  },
  {
    src: '/images/patokan-jalan.jpg',
    title: 'Jl. Sumantri Brojonegoro',
    note: 'Akses jalan raya menuju showroom',
    position: 'center 60%',
  },
];

/* ============================== SEKSI 1: HERO ============================== */
function HeroSection() {
  const [ref, plateY] = useScrollParallax(['0%', '10%']);
  const canHover = useCanHover();
  return (
    <section
      ref={ref}
      className="relative isolate flex min-h-[34rem] flex-col justify-between overflow-hidden rounded-[1.5rem] bg-[#1B130D] px-6 py-8 text-[#FAF6F0] sm:rounded-[2rem] sm:px-10 sm:py-10 lg:min-h-[calc(100svh-6.5rem)]"
    >
      <motion.div style={{ y: plateY }} className="absolute inset-x-0 -top-[14%] -z-10 h-[128%]" aria-hidden="true">
        <img src={HERO_PHOTO} alt="" className="h-full w-full object-cover object-[50%_42%]" />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to bottom, rgba(27,19,13,0.72), rgba(27,19,13,0.42), rgba(27,19,13,0.86))' }}
        />
      </motion.div>

      <div>
        <Eyebrow light>Tentang Meuble Le&apos;Koyo</Eyebrow>
        <h1 className="mt-5 text-[clamp(2.6rem,7.2vw,6.2rem)] font-medium uppercase leading-[0.9] tracking-[-0.025em]">
          <ClipRevealText lines={['Galeri Jati', 'Solid Jambi']} mode="mount" delay={0.1} />
        </h1>
      </div>

      <div className="mt-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xl font-medium leading-[1.08] text-[#FAF6F0]/90 sm:text-3xl">
            <ClipRevealText lines={['Kayu jati solid,', 'dikerjakan perlahan.']} mode="mount" delay={0.35} />
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#FAF6F0]/72">
            {STORE.name} mengerjakan furnitur jati solid pilihan, dari kursi tamu, meja makan, lemari, hingga kitchen set
            dan pesanan custom.
          </p>
        </div>

        <div className="w-full rounded-2xl border border-[#FAF6F0]/15 bg-[#FAF6F0]/10 p-4 backdrop-blur-md sm:w-[21rem] sm:p-5">
          <p className="text-xs uppercase tracking-[0.18em] text-[#FAF6F0]/60">Pemilik &amp; Galeri</p>
          <p className="mt-2 text-lg font-medium">{STORE.owner}</p>
          <p className="text-sm text-[#FAF6F0]/72">{STORE.phoneDisplay}</p>
          <motion.a
            href={WA_BASE}
            target="_blank"
            rel="noreferrer"
            initial="rest"
            animate="rest"
            whileHover={canHover ? 'hover' : undefined}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#FAF6F0] px-4 py-2.5 text-sm font-medium text-[#1B130D] transition-colors [@media(hover:hover)]:hover:bg-[#E6C97A]"
          >
            Hubungi via WhatsApp
            <motion.span variants={{ rest: { x: 0 }, hover: { x: 5 } }} transition={HOVER_SPRING}>
              <ArrowRight size={15} />
            </motion.span>
          </motion.a>
        </div>
      </div>
    </section>
  );
}

/* ====================== SEKSI 2: CERITA & GHOST CAROUSEL ====================== */
function StoryCarousel() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const slide = SLIDES[active];
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'end start'] });
  const rowA = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['-3%', '3%']);
  const rowB = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['3%', '-3%']);
  const go = (d) => setActive((i) => (i + d + SLIDES.length) % SLIDES.length);

  const ghostWord = (w, i) => (
    <ClipRevealText
      key={`${active}-${i}`}
      lines={[w]}
      mode="mount"
      delay={i * 0.06}
      className={i === 2 ? 'text-[#1B130D]' : 'text-[#E4DCD0]'}
    />
  );

  return (
    <section ref={sectionRef} className="relative isolate overflow-hidden px-5 py-16 sm:px-10 sm:py-24" aria-roledescription="carousel">
      <Eyebrow className="relative z-20 mb-6">Kenali kualitas kayunya</Eyebrow>
      <div className="relative z-20 flex flex-col items-start justify-between gap-6 sm:flex-row">
        <InViewRise className="flex size-28 shrink-0 flex-col items-center justify-center rounded-full bg-[#F2ECE3] p-3 text-center sm:size-32">
          <span className="text-2xl font-medium text-[#1B130D]">100%</span>
          <span className="mt-1 text-[11px] leading-tight text-[#6B5E52]">Kayu jati solid asli</span>
        </InViewRise>

        <div className="flex max-w-md items-start gap-4 rounded-[1.5rem] bg-[#F2ECE3] p-5 sm:p-6" aria-live="polite">
          <span className="rounded-xl bg-[#FAF6F0] px-3.5 py-2 text-lg font-medium text-[#1B130D]">#0{active + 1}</span>
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
            >
              <p className="font-medium text-[#1B130D]">{slide.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#6B5E52]">{slide.text}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Foto kayu HD di tengah (kaca pembesar saat disorot); di HP tampil di bawah baris atas */}
      <div className="relative z-10 mx-auto mt-10 w-64 sm:absolute sm:left-1/2 sm:top-1/2 sm:mt-0 sm:w-72 sm:-translate-x-1/2 sm:-translate-y-1/2 lg:w-80">
        <WoodPhotoCard photo={slide.photo} caption={slide.caption} />
      </div>

      {/* Teks ghost raksasa */}
      <div
        className="pointer-events-none relative z-0 mx-auto mt-10 max-w-[88rem] select-none text-[clamp(2.4rem,7.8vw,6.8rem)] font-medium uppercase leading-[1.0] tracking-[-0.02em] sm:mt-14"
        aria-hidden="true"
      >
        <motion.div style={{ x: rowA }} className="flex justify-between gap-6">
          {ghostWord(slide.ghost[0], 0)}
          {ghostWord(slide.ghost[1], 1)}
        </motion.div>
        <motion.div style={{ x: rowB }} className="flex justify-between gap-6">
          {ghostWord(slide.ghost[2], 2)}
          {ghostWord(slide.ghost[3], 3)}
        </motion.div>
      </div>

      <div className="relative z-20 mt-10 flex items-center justify-between sm:mt-24">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Cerita sebelumnya"
          className="grid size-12 place-items-center rounded-full border border-[#E2D9CC] text-[#1B130D] transition-colors [@media(hover:hover)]:hover:border-[#1B130D]"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-2">
          {SLIDES.map((s, i) => (
            <button
              key={s.title}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Cerita ${i + 1}`}
              aria-current={i === active}
              className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? 'w-5 bg-[#1B130D]' : 'w-1.5 bg-[#D6CCC0]'}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Cerita berikutnya"
          className="grid size-12 place-items-center rounded-full bg-[#1B130D] text-[#FAF6F0] transition-colors [@media(hover:hover)]:hover:bg-[#6E3F22]"
        >
          <ArrowRight size={18} />
        </button>
      </div>
    </section>
  );
}

/* ============================ SEKSI 3: CARA KERJA ============================ */
function ProcessSection() {
  return (
    <section className="rounded-[1.5rem] bg-[#F2ECE3] px-6 pb-28 pt-20 sm:rounded-[2rem] sm:px-10 sm:pb-32 sm:pt-24">
      <Eyebrow>Cara kami bekerja</Eyebrow>
      <h2 className="mt-3 text-3xl font-medium leading-[0.96] tracking-[-0.02em] text-[#1B130D] sm:text-5xl">
        <ClipRevealText lines={['Dikerjakan rapi,', 'dari kayu sampai rumah']} />
      </h2>

      <ol className="mt-12">
        {PROCESS.map((p, i) => {
          const inner = (
            <>
              <span className="w-8 shrink-0 text-sm tabular-nums text-[#6B5E52] sm:w-12 sm:text-base">0{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-medium text-[#1B130D] sm:text-2xl">{p.title}</span>
                <span className="mt-1 block max-w-2xl text-sm leading-relaxed text-[#6B5E52] sm:text-base">{p.text}</span>
              </span>
              <span className="grid size-10 shrink-0 place-items-center rounded-full border border-[#D8CEBF] text-[#1B130D] transition-colors sm:size-11 [@media(hover:hover)]:group-hover:border-[#1B130D]">
                <ArrowUpRight size={17} className="transition-transform duration-300 [@media(hover:hover)]:group-hover:translate-x-1.5" />
              </span>
            </>
          );
          const cls = 'group flex items-center gap-5 py-6 sm:gap-8 sm:py-7';
          return (
            <InViewRise
              key={p.title}
              as="li"
              delay={i * 0.08}
              className={`border-t border-[#DFD5C7] ${i === PROCESS.length - 1 ? 'border-b' : ''}`}
            >
              {p.to ? (
                <Link to={p.to} className={cls}>
                  {inner}
                </Link>
              ) : (
                <a href={p.href} className={cls}>
                  {inner}
                </a>
              )}
            </InViewRise>
          );
        })}
      </ol>
    </section>
  );
}

/* ======================== SEKSI 4: SHOWROOM & PATOKAN ======================== */
function ShowroomSection({ onZoom }) {
  const canHover = useCanHover();
  return (
    <section
      id="lokasi-showroom"
      className="relative z-10 -mt-10 scroll-mt-28 rounded-[1.5rem] bg-[#FAF6F0] px-6 pb-16 pt-14 sm:rounded-[2rem] sm:px-10 sm:pb-20 sm:pt-16"
    >
      <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <Eyebrow>Showroom</Eyebrow>
          <h2 className="mt-3 text-3xl font-medium leading-[0.96] tracking-[-0.02em] text-[#1B130D] sm:text-5xl">
            <ClipRevealText lines={['Kunjungi galeri', 'di Telanaipura']} />
          </h2>
          <div className="mt-5 space-y-1 text-[15px] leading-relaxed text-[#6B5E52]">
            <p className="text-[#1B130D]">{STORE.addressShort}</p>
            <p>Seberang Telkom Witel Jambi</p>
            <p>Senin sampai Sabtu 08.00 - 17.00 WIB, Minggu tutup</p>
          </div>
          <div className="mt-6 aspect-[16/10] w-full overflow-hidden rounded-[1.25rem] border border-[#E2D9CC] bg-[#F2ECE3]">
            <iframe
              title="Peta Lokasi Meuble Le'Koyo Jambi"
              src={STORE.mapsEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full w-full border-0"
              allowFullScreen
            />
          </div>
          <motion.a
            href={STORE.mapsUrl}
            target="_blank"
            rel="noreferrer"
            initial="rest"
            animate="rest"
            whileHover={canHover ? 'hover' : undefined}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1B130D] px-6 py-3.5 text-sm font-medium text-[#FAF6F0] transition-colors [@media(hover:hover)]:hover:bg-[#6E3F22]"
          >
            Arahkan rute
            <motion.span variants={{ rest: { x: 0 }, hover: { x: 5 } }} transition={HOVER_SPRING}>
              <ArrowRight size={15} />
            </motion.span>
          </motion.a>
        </div>

        <div className="lg:col-span-7">
          <p className="mb-4 text-sm text-[#6B5E52]">Patokan lokasi di sekitar showroom (klik foto untuk memperbesar)</p>
          <div className="grid grid-cols-1 items-end gap-5 sm:grid-cols-2">
            {LANDMARKS.map((ph, i) => (
              <InViewRise key={ph.src} delay={i * 0.1} className={i === 1 ? 'sm:mb-8' : ''}>
                <button
                  type="button"
                  onClick={() => onZoom(ph)}
                  aria-label={`Perbesar foto ${ph.title}`}
                  className="group relative block aspect-[3/4] w-full cursor-zoom-in overflow-hidden rounded-[1.5rem] bg-[#F2ECE3] text-left"
                >
                  <img
                    src={ph.src}
                    alt={ph.title}
                    loading="lazy"
                    style={{ objectPosition: ph.position }}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out [@media(hover:hover)]:group-hover:scale-[1.03]"
                  />
                  <span className="absolute inset-x-3 bottom-3 flex items-start justify-between gap-3 rounded-xl bg-[#1B130D]/55 p-3.5 text-[#FAF6F0] backdrop-blur-md">
                    <span>
                      <span className="block text-sm font-medium">{ph.title}</span>
                      <span className="block text-xs text-[#FAF6F0]/72">{ph.note}</span>
                    </span>
                    <ZoomIn size={15} className="mt-0.5 shrink-0 text-[#FAF6F0]/80" />
                  </span>
                </button>
              </InViewRise>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================ SEKSI 5: PITA FAKTA ============================ */
function FactsBand() {
  return (
    <section className="mt-3 rounded-[1.5rem] bg-[#1B130D] px-6 py-16 text-[#FAF6F0] sm:rounded-[2rem] sm:px-10 sm:py-20">
      <Eyebrow light>Sekilas galeri</Eyebrow>
      <h2 className="mt-3 text-3xl font-medium leading-[0.96] tracking-[-0.02em] sm:text-5xl">
        <ClipRevealText lines={['Transparan sejak', 'awal pemesanan']} />
      </h2>
      <dl className="mt-12 grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-4">
        {FACTS.map((f, i) => (
          <InViewRise key={f.label} delay={i * 0.1} className="border-t border-[#FAF6F0]/20 pt-5">
            <dt className="sr-only">{f.label}</dt>
            <dd className="text-3xl font-medium tracking-[-0.02em] sm:text-4xl">{f.value}</dd>
            <dd className="mt-2 text-sm leading-relaxed text-[#FAF6F0]/72">{f.label}</dd>
          </InViewRise>
        ))}
      </dl>
    </section>
  );
}

/* =========================== SEKSI 6: ULASAN PEMBELI =========================== */
function ReviewsSection({ reviews }) {
  const canHover = useCanHover();
  if (!reviews.length) return null;
  return (
    <section className="px-6 py-16 sm:px-10 sm:py-24">
      <Eyebrow>Cerita pembeli</Eyebrow>
      <h2 className="mt-3 text-3xl font-medium leading-[0.96] tracking-[-0.02em] text-[#1B130D] sm:text-5xl">
        <ClipRevealText lines={['Dipercaya pembeli', 'hingga luar Jambi']} />
      </h2>
      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {reviews.map((r, i) => (
          <InViewRise key={r.id || `${r.name}-${i}`} delay={(i % 3) * 0.08} className="h-full">
            <motion.figure
              whileHover={canHover ? { y: -6 } : undefined}
              transition={HOVER_SPRING}
              className="flex h-full flex-col justify-between rounded-[1.5rem] bg-[#F2ECE3] p-7"
            >
              <div>
                <span className="text-4xl font-medium leading-none text-[#6E3F22]" aria-hidden="true">
                  &ldquo;
                </span>
                <blockquote className="mt-3 text-base leading-relaxed text-[#1B130D] sm:text-lg">{r.text}</blockquote>
                {r.productId && r.productName && (
                  <Link
                    to={`/product/${r.productId}`}
                    className="mt-3 inline-block text-sm text-[#6E3F22] underline-offset-4 [@media(hover:hover)]:hover:underline"
                  >
                    {r.productName}
                  </Link>
                )}
              </div>
              <figcaption className="mt-6 flex items-baseline justify-between gap-3 border-t border-[#DFD5C7] pt-4">
                <span>
                  <span className="font-medium text-[#1B130D]">{r.name}</span>
                  {r.city && <span className="ml-2 text-sm text-[#6B5E52]">{r.city}</span>}
                </span>
                <span className="shrink-0 text-xs text-[#6E3F22]">Pembeli terverifikasi</span>
              </figcaption>
            </motion.figure>
          </InViewRise>
        ))}
      </div>
    </section>
  );
}

/**
 * Halaman Tentang: hero toko, kualitas kayu (carousel), cara kerja, showroom & patokan,
 * pita fakta, dan ulasan pembeli. Semua data asli toko; foto dari folder public.
 */
export default function About() {
  const { testimonials } = useApp();
  const [zoomPhoto, setZoomPhoto] = useState(null);
  const closeZoom = useCallback(() => setZoomPhoto(null), []);
  const reviews = useMemo(
    () => (Array.isArray(testimonials) ? testimonials : []).filter((t) => t && t.text),
    [testimonials],
  );

  return (
    <div className="overflow-x-clip bg-[#FAF6F0] px-2 pb-3 pt-2 sm:px-3 sm:pt-3">
      <HeroSection />
      <StoryCarousel />
      <ProcessSection />
      <ShowroomSection onZoom={setZoomPhoto} />
      <FactsBand />
      <ReviewsSection reviews={reviews} />
      <Lightbox photo={zoomPhoto} onClose={closeZoom} />
    </div>
  );
}
