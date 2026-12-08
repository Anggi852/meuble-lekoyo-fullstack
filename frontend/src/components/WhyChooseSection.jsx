import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion,
} from 'framer-motion';
import { ArrowRight, Ruler } from 'lucide-react';

// ============================================================================
// KONFIGURASI MOTION & GAYA (mudah disesuaikan)
// ============================================================================
const MOTION_CONFIG = {
  marqueeDurationSec: 28, // Semakin kecil = marquee berjalan lebih cepat
  parallaxRangePx: 20,    // Jarak gerak video saat scroll (-20px s/d +20px)
  glowDurationSec: 18,    // Kecepatan gerak cahaya emas di pojok kanan atas
  ease: [0.22, 1, 0.36, 1],
};

const MARQUEE_TEXT =
  'Jati Solid • Tahan Rayap • Garansi Seumur Hidup • Didatangkan dari Jepara •';

// ============================================================================
// DATA 3 ALASAN UTAMA
// ============================================================================
const REASONS = [
  {
    id: 'tahan-rayap',
    number: '01',
    title: 'Tahan Rayap',
    description:
      'Setiap furnitur dilapisi cairan anti-rayap, sehingga rayap enggan mendekat.',
    footnote: null,
    videoSrc: '/videos/kenapa-memilih/01-tahan-rayap.mp4',
    posterSrc: '/videos/kenapa-memilih/01-tahan-rayap.jpg',
    videoAriaLabel:
      'Video ilustrasi furnitur kayu jati Meuble Le Koyo yang dilapisi cairan anti-rayap',
  },
  {
    id: 'garansi-seumur-hidup',
    number: '02',
    title: 'Garansi Seumur Hidup',
    description:
      'Ada kerusakan? Teknisi kami datang ke rumah Anda di area jangkauan kami.',
    footnote: '*Syarat & ketentuan berlaku.',
    videoSrc: '/videos/kenapa-memilih/02-garansi-seumur-hidup.mp4',
    posterSrc: '/videos/kenapa-memilih/02-garansi-seumur-hidup.jpg',
    videoAriaLabel:
      'Video ilustrasi layanan garansi seumur hidup dan teknisi datang ke rumah Meuble Le Koyo',
  },
  {
    id: 'jati-asli-jepara',
    number: '03',
    title: 'Jati Asli Jepara',
    description:
      'Kayu jati solid pilihan, didatangkan langsung dari Jepara. Padat dan kuat menahan benturan.',
    footnote: null,
    videoSrc: '/videos/kenapa-memilih/03-jati-asli-jepara.mp4',
    posterSrc: '/videos/kenapa-memilih/03-jati-asli-jepara.jpg',
    videoAriaLabel:
      'Video ilustrasi kualitas kayu jati solid asli yang didatangkan langsung dari Jepara',
  },
];

// SVG noise data URI untuk tekstur grain halus (~4% opacity)
const GRAIN_BG = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

function Kicker({ children }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#E6C97A]">
      <span
        className="h-1.5 w-1.5 rotate-45 bg-[#C69B3A]"
        aria-hidden="true"
      />
      {children}
    </span>
  );
}

// ============================================================================
// KOMPONEN KARTU ALASAN (Video 1:1 + Teks HTML di bawahnya, tanpa overlay teks)
// ============================================================================
function ReasonCard({
  item,
  index,
  isActive,
  isDesktop,
  prefersReducedMotion,
  cardRef,
  onVisibilityChange,
}) {
  const localCardRef = useRef(null);
  const videoRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  // Gabungkan ref lokal (untuk parallax & observer) dengan ref parent (untuk scroll-to)
  const setRefs = useCallback(
    (node) => {
      localCardRef.current = node;
      if (cardRef) cardRef(node);
    },
    [cardRef]
  );

  // Parallax ringan pada video (-20px <-> +20px terhadap scroll)
  const { scrollYProgress } = useScroll({
    target: localCardRef,
    offset: ['start end', 'end start'],
  });

  const parallaxY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion
      ? [0, 0]
      : [-MOTION_CONFIG.parallaxRangePx, MOTION_CONFIG.parallaxRangePx]
  );

  // IntersectionObserver threshold 0.5 untuk mendeteksi visibilitas video
  useEffect(() => {
    const el = localCardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
        setIsVisible(visible);
        if (onVisibilityChange) {
          onVisibilityChange(index, visible, entry.intersectionRatio);
        }
      },
      { threshold: [0, 0.5, 0.75] }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [index, onVisibilityChange]);

  // Sinkronisasi play/pause video (selalu muted, berhenti total jika prefers-reduced-motion)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const shouldPlay =
      !prefersReducedMotion && (isDesktop ? isActive && isVisible : isVisible);

    if (shouldPlay) {
      video.muted = true;
      video.defaultMuted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    } else {
      video.pause();
    }
  }, [isActive, isVisible, isDesktop, prefersReducedMotion]);

  // Spotlight kursor (mengupdate CSS variable tanpa memicu re-render React)
  const handleMouseMove = (e) => {
    if (prefersReducedMotion || !localCardRef.current) return;
    const rect = localCardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    localCardRef.current.style.setProperty('--spot-x', `${x}px`);
    localCardRef.current.style.setProperty('--spot-y', `${y}px`);
  };

  // Di desktop, kartu aktif tampil penuh; kartu lain sedikit mengecil & meredup
  const desktopCardState = isDesktop
    ? isActive
      ? 'lg:scale-100 lg:opacity-100'
      : 'lg:scale-[0.96] lg:opacity-55'
    : 'scale-100 opacity-100';

  const lineActive = isDesktop ? isActive : isVisible;

  return (
    <li className="w-[82vw] max-w-[360px] shrink-0 snap-center md:w-auto md:max-w-none lg:w-full">
      <motion.article
        ref={setRefs}
        id={`alasan-${item.id}`}
        onMouseMove={handleMouseMove}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{
          duration: 0.65,
          delay: index * 0.08,
          ease: MOTION_CONFIG.ease,
        }}
        className={`group relative overflow-hidden rounded-3xl border border-[#C69B3A]/15 bg-white/[0.03] shadow-[0_20px_50px_rgba(0,0,0,0.28)] backdrop-blur-md transition-[transform,opacity,border-color,box-shadow] duration-500 ease-out lg:hover:-translate-y-1 lg:hover:border-[#C69B3A]/50 lg:hover:shadow-[0_24px_60px_rgba(198,155,58,0.12)] ${desktopCardState}`}
      >
        {/* Spotlight kursor: radial cream 6% mengikuti mouse (nonaktif pada reduced motion) */}
        {!prefersReducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            style={{
              background:
                'radial-gradient(420px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(250, 246, 240, 0.06), transparent 65%)',
            }}
          />
        )}

        {/* Wadah Video 1:1 (tanpa teks menumpuk di atas video) */}
        <div className="relative aspect-square w-full overflow-hidden bg-[#120C08]">
          <motion.div
            style={{ y: parallaxY }}
            className="h-full w-full scale-[1.08] will-change-transform"
          >
            <video
              ref={videoRef}
              src={item.videoSrc}
              poster={item.posterSrc}
              muted
              loop
              playsInline
              preload="none"
              disablePictureInPicture
              aria-label={item.videoAriaLabel}
              className="block h-full w-full object-cover transition-transform duration-500 ease-out lg:group-hover:scale-[1.03]"
            />
          </motion.div>
        </div>

        {/* Konten Teks HTML di bawah video */}
        <div className="relative z-20 p-6 sm:p-7 lg:p-8">
          {/* Garis emas 48px yang menggambar via transform scaleX */}
          <div className="mb-4 flex items-center gap-3">
            <span
              aria-hidden="true"
              className="block h-[2px] w-12 origin-left rounded-full bg-gradient-to-r from-[#C69B3A] to-[#E6C97A] transition-transform duration-500 ease-out"
              style={{
                transform: lineActive ? 'scaleX(1)' : 'scaleX(0)',
              }}
            />
            <span className="font-mono text-xs font-semibold tracking-[0.2em] text-[#E6C97A]">
              {item.number}
            </span>
          </div>

          <h3 className="font-heading text-2xl font-bold tracking-tight text-[#FAF6F0] sm:text-[1.7rem]">
            {item.title}
          </h3>

          <p className="mt-2.5 text-sm leading-relaxed text-[#FAF6F0]/80 sm:text-[15.5px]">
            {item.description}
          </p>

          {item.footnote && (
            <p className="mt-3 text-xs tracking-wide text-[#FAF6F0]/60">
              {item.footnote}
            </p>
          )}
        </div>
      </motion.article>
    </li>
  );
}

// ============================================================================
// KOMPONEN UTAMA: WhyChooseSection
// ============================================================================
export default function WhyChooseSection() {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const carouselRef = useRef(null);
  const cardRefs = useRef([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  // Deteksi breakpoint desktop (>= lg / 1024px)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();

    if (mq.addEventListener) {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  // Progres scroll vertikal untuk garis emas di kolom kiri (desktop)
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start center', 'end center'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });
  const lineScaleY = useTransform(
    prefersReducedMotion ? scrollYProgress : smoothProgress,
    [0, 1],
    [0.08, 1]
  );

  // Tentukan kartu aktif di desktop berdasarkan jarak terdekat ke tengah layar
  useEffect(() => {
    if (!isDesktop) return undefined;

    let rafId = 0;
    const updateActiveByCenter = () => {
      rafId = 0;
      const viewportCenter = window.innerHeight * 0.5;
      let closestIdx = 0;
      let minDist = Infinity;

      cardRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const cardCenter = rect.top + rect.height / 2;
        const dist = Math.abs(cardCenter - viewportCenter);
        if (dist < minDist) {
          minDist = dist;
          closestIdx = idx;
        }
      });

      setActiveIndex((prev) => (prev !== closestIdx ? closestIdx : prev));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateActiveByCenter);
      }
    };

    updateActiveByCenter();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [isDesktop]);

  // Sinkronisasi titik indikator carousel di mobile saat di-geser
  const handleCardVisibility = useCallback(
    (idx, visible) => {
      if (!isDesktop && visible) {
        setActiveIndex(idx);
      }
    },
    [isDesktop]
  );

  // Klik item di daftar kiri (desktop) atau titik indikator (mobile)
  const scrollToCard = (idx) => {
    const target = cardRefs.current[idx];
    if (!target) return;
    setActiveIndex(idx);
    target.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: isDesktop ? 'center' : 'nearest',
      inline: 'center',
    });
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="why-choose-heading"
      className="relative overflow-x-clip bg-[#1B130D] py-20 text-[#FAF6F0] sm:py-24 lg:py-28"
    >
      {/* Keyframes khusus marquee (transform-only, berhenti saat hover & reduced-motion) */}
      <style>{`
        @keyframes lkMarquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .lk-marquee-track {
          animation: lkMarquee ${MOTION_CONFIG.marqueeDurationSec}s linear infinite;
        }
        .lk-marquee-wrap:hover .lk-marquee-track {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .lk-marquee-track {
            animation: none !important;
          }
        }
      `}</style>

      {/* Lapisan Dekoratif Latar (terisolasi dalam overflow-hidden agar sticky tetap bekerja) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Garis rambut emas tepi atas */}
        <div
          className="absolute inset-x-0 top-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(198, 155, 58, 0.5), transparent)',
          }}
        />

        {/* Cahaya radial emas lembut di pojok kanan atas, bergerak sangat pelan */}
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  x: [0, -28, 16, 0],
                  y: [0, 22, -12, 0],
                  scale: [1, 1.06, 0.97, 1],
                }
          }
          transition={{
            duration: MOTION_CONFIG.glowDurationSec,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute -right-24 -top-24 h-[460px] w-[460px] rounded-full opacity-25 blur-3xl will-change-transform sm:h-[580px] sm:w-[580px]"
          style={{
            background:
              'radial-gradient(circle, rgba(198, 155, 58, 0.55) 0%, rgba(148, 111, 29, 0.16) 45%, transparent 72%)',
          }}
        />

        {/* Tekstur grain halus (~4% opacity) */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: GRAIN_BG, backgroundSize: '180px 180px' }}
        />

        {/* Garis rambut emas tepi bawah */}
        <div
          className="absolute inset-x-0 bottom-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(198, 155, 58, 0.5), transparent)',
          }}
        />
      </div>

      {/* Kontainer Utama */}
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <div
          ref={trackRef}
          className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-12"
        >
          {/* KOLOM KIRI: Sticky di Desktop (5/12) */}
          <div className="lg:sticky lg:top-[120px] lg:col-span-5">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.65, ease: MOTION_CONFIG.ease }}
            >
              <Kicker>KENAPA MEMILIH LE&apos;KOYO</Kicker>

              <h2
                id="why-choose-heading"
                className="font-heading mt-4 text-4xl font-bold leading-[1.12] tracking-tight text-[#FAF6F0] sm:text-5xl"
              >
                Furnitur jati yang dibuat untuk awet
              </h2>

              <p className="mt-4 max-w-md text-base leading-relaxed text-[#FAF6F0]/75">
                Tiga alasan pelanggan dari Jambi hingga luar daerah memilih kami.
              </p>

              {/* Pita Marquee tipis di bawah judul section */}
              <div
                className="lk-marquee-wrap mt-6 overflow-hidden border-y border-[#C69B3A]/15 py-2.5"
                style={{
                  maskImage:
                    'linear-gradient(90deg, transparent, black 8%, black 92%, transparent)',
                  WebkitMaskImage:
                    'linear-gradient(90deg, transparent, black 8%, black 92%, transparent)',
                }}
              >
                <div className="lk-marquee-track flex w-max gap-6 whitespace-nowrap will-change-transform">
                  {[0, 1].map((dup) => (
                    <span
                      key={dup}
                      aria-hidden={dup === 1 ? 'true' : undefined}
                      className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#FAF6F0]/50"
                    >
                      {MARQUEE_TEXT}&nbsp;&nbsp;&nbsp;{MARQUEE_TEXT}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Daftar Langkah Vertikal 01–02–03 + Garis Progres Emas (khusus Desktop >= lg) */}
            <motion.nav
              aria-label="Navigasi keunggulan Meuble Le'Koyo"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.65,
                delay: 0.08,
                ease: MOTION_CONFIG.ease,
              }}
              className="relative mt-10 hidden pl-6 lg:block"
            >
              {/* Rel garis progres vertikal */}
              <div
                aria-hidden="true"
                className="absolute bottom-2 left-1 top-2 w-[2px] overflow-hidden rounded-full bg-[#FAF6F0]/12"
              >
                <motion.div
                  style={{ scaleY: lineScaleY }}
                  className="h-full w-full origin-top rounded-full bg-gradient-to-b from-[#E6C97A] via-[#C69B3A] to-[#946F1D] will-change-transform"
                />
              </div>

              <ol className="space-y-5">
                {REASONS.map((item, idx) => {
                  const active = activeIndex === idx;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => scrollToCard(idx)}
                        aria-current={active ? 'step' : undefined}
                        className={`group flex w-full items-center gap-4 rounded-xl px-3 py-2.5 text-left transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C97A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1B130D] ${
                          active
                            ? 'text-[#FAF6F0]'
                            : 'text-[#FAF6F0]/40 hover:text-[#FAF6F0]/75'
                        }`}
                      >
                        {/* Titik indikator emas berdenyut saat aktif */}
                        <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
                          {active && !prefersReducedMotion && (
                            <span
                              aria-hidden="true"
                              className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E6C97A] opacity-75"
                            />
                          )}
                          <span
                            aria-hidden="true"
                            className={`relative inline-flex h-2 w-2 rounded-full transition-colors duration-300 ${
                              active
                                ? 'bg-[#E6C97A]'
                                : 'bg-[#FAF6F0]/25 group-hover:bg-[#C69B3A]/70'
                            }`}
                          />
                        </span>

                        <span className="font-mono text-xs tracking-[0.18em] text-[#E6C97A]">
                          {item.number}
                        </span>
                        <span className="font-heading text-lg font-semibold tracking-tight">
                          {item.title}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </motion.nav>
          </div>

          {/* KOLOM KANAN: Carousel Snap (Mobile), Grid 3 Kolom (Tablet), Stack Lega (Desktop 7/12) */}
          <div className="mt-10 lg:col-span-7 lg:mt-0">
            <ul
              ref={carouselRef}
              className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:flex lg:flex-col lg:gap-24"
            >
              {REASONS.map((item, idx) => (
                <ReasonCard
                  key={item.id}
                  item={item}
                  index={idx}
                  isActive={activeIndex === idx}
                  isDesktop={isDesktop}
                  prefersReducedMotion={prefersReducedMotion}
                  cardRef={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  onVisibilityChange={handleCardVisibility}
                />
              ))}
            </ul>

            {/* Indikator Titik / Progres Khusus Mobile (< md) */}
            <div
              className="mt-5 flex items-center justify-center gap-2.5 md:hidden"
              role="tablist"
              aria-label="Pilih kartu keunggulan"
            >
              {REASONS.map((item, idx) => {
                const active = activeIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`${item.number} — ${item.title}`}
                    onClick={() => scrollToCard(idx)}
                    className="flex h-6 items-center justify-center px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C97A] rounded-full"
                  >
                    <span
                      className={`block h-1.5 w-7 origin-center rounded-full transition-[transform,opacity,background-color] duration-300 ${
                        active
                          ? 'scale-x-100 bg-[#E6C97A] opacity-100'
                          : 'scale-x-[0.35] bg-[#FAF6F0]/40 opacity-60'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* PANEL PENUTUP CTA LEBAR */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: MOTION_CONFIG.ease }}
          className="relative mt-16 overflow-hidden rounded-3xl border border-[#C69B3A]/30 bg-white/[0.03] px-6 py-10 shadow-[0_20px_50px_rgba(0,0,0,0.25)] backdrop-blur-md sm:px-10 sm:py-12 lg:mt-24"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(230, 201, 122, 0.5), transparent)',
            }}
          />

          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <Kicker>KOLEKSI SHOWROOM</Kicker>
              <h3 className="font-heading mt-3 text-3xl font-bold tracking-tight text-[#FAF6F0] sm:text-4xl">
                Tertarik melihat karya jati lainnya?
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#FAF6F0]/75 sm:text-base">
                Jelajahi seluruh koleksi siap antar maupun inspirasi pesanan
                custom Meuble Le&apos;Koyo.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
              <Link
                to="/catalog"
                className="group inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#C69B3A] px-6 py-3.5 text-sm font-semibold tracking-wide text-[#1B130D] shadow-[0_10px_24px_rgba(198,155,58,0.25)] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#E6C97A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C97A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1B130D] sm:w-auto"
              >
                <span>Lihat Koleksi Furnitur</span>
                <ArrowRight
                  size={16}
                  strokeWidth={2}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>

              <Link
                to="/custom"
                className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#C69B3A]/45 bg-transparent px-6 py-3.5 text-sm font-semibold tracking-wide text-[#FAF6F0] transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-[#E6C97A] hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C97A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1B130D] sm:w-auto"
              >
                <Ruler size={16} className="text-[#E6C97A]" />
                <span>Rancang Custom</span>
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}