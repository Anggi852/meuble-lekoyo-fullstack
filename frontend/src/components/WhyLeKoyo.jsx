import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { isPlainClick, navigateWithTransition } from '../utils/viewTransition';

const ADVANTAGE_VIDEOS = [
  {
    id: 'tahan-rayap',
    label: '01 — Tahan Rayap',
    src: '/videos/01-tahan-rayap.mp4',
    slotClass: 'md:col-start-2 md:row-start-1 md:justify-self-end',
  },
  {
    id: 'garansi-seumur-hidup',
    label: '02 — Garansi Seumur Hidup',
    src: '/videos/02-garansi-seumur-hidup.mp4',
    slotClass: 'md:col-start-1 md:row-start-2 md:-mt-24 lg:-mt-36 md:justify-self-start',
  },
  {
    id: 'jati-asli-jepara',
    label: '03 — Jati Asli Jepara',
    src: '/videos/03-jati-asli-jepara.mp4',
    slotClass: 'md:col-start-2 md:row-start-3 md:-mt-24 lg:-mt-32 md:justify-self-end',
  },
];

function safePlayVideo(video) {
  if (!video || video.dataset.userPaused === 'true') return;
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.loop = true;
  const playPromise = video.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(() => {});
  }
}

export default function WhyLeKoyo() {
  const navigate = useNavigate();
  const sectionRef = useRef(null);
  const videoRefs = useRef([]);
  const isInViewRef = useRef(true);
  const [hoveredIdx, setHoveredIdx] = useState(-1);

  // Putar/jeda 3 video otomatis saat masuk atau keluar area pandang
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const syncAll = (visible) => {
      isInViewRef.current = visible;
      videoRefs.current.forEach((video) => {
        if (!video) return;
        if (visible) {
          safePlayVideo(video);
        } else {
          video.pause();
        }
      });
    };

    const initialRect = section.getBoundingClientRect();
    const initiallyVisible =
      initialRect.top < window.innerHeight + 150 && initialRect.bottom > -150;
    syncAll(initiallyVisible);

    const resumeOnFirstInteract = () => {
      if (isInViewRef.current) {
        videoRefs.current.forEach((v) => safePlayVideo(v));
      }
    };
    window.addEventListener('pointerdown', resumeOnFirstInteract, { once: true, passive: true });
    window.addEventListener('scroll', resumeOnFirstInteract, { once: true, passive: true });

    if (typeof IntersectionObserver === 'undefined') {
      syncAll(true);
      return () => {
        window.removeEventListener('pointerdown', resumeOnFirstInteract);
        window.removeEventListener('scroll', resumeOnFirstInteract);
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => syncAll(entry.isIntersecting),
      { rootMargin: '150px 0px', threshold: 0.01 },
    );

    observer.observe(section);
    return () => {
      observer.disconnect();
      window.removeEventListener('pointerdown', resumeOnFirstInteract);
      window.removeEventListener('scroll', resumeOnFirstInteract);
    };
  }, []);

  const handleTogglePlay = (idx) => {
    const video = videoRefs.current[idx];
    if (!video) return;
    if (video.paused) {
      video.dataset.userPaused = 'false';
      safePlayVideo(video);
    } else {
      video.dataset.userPaused = 'true';
      video.pause();
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Tiga keunggulan Meuble Le'Koyo"
      className="relative overflow-x-clip bg-[#FAF6EE] text-[#1B130D]"
    >
      <div className="relative z-20 mx-auto max-w-5xl px-5 py-20 sm:px-8 sm:py-28 lg:py-32">
        <div className="grid grid-cols-1 gap-y-12 md:grid-cols-2 md:gap-x-12 lg:gap-x-20">
          {ADVANTAGE_VIDEOS.map((item, idx) => {
            const isHovered = hoveredIdx === idx;
            const isDimmed = hoveredIdx !== -1 && hoveredIdx !== idx;

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                aria-label={`${item.label} — klik untuk jeda atau putar`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(-1)}
                onClick={() => handleTogglePlay(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTogglePlay(idx);
                  }
                }}
                className={`group relative aspect-square w-full max-w-[440px] cursor-pointer justify-self-center overflow-hidden rounded-xl bg-[#EFE7D8] shadow-[0_14px_34px_rgba(27,19,13,0.08)] outline-none transition-all duration-300 ease-out ${
                  isHovered ? '-translate-y-1 shadow-[0_22px_44px_rgba(27,19,13,0.14)]' : ''
                } ${isDimmed ? 'opacity-80' : 'opacity-100'} ${item.slotClass}`}
              >
                <video
                  ref={(el) => {
                    videoRefs.current[idx] = el;
                  }}
                  src={item.src}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  onLoadedData={(e) => {
                    if (isInViewRef.current) safePlayVideo(e.currentTarget);
                  }}
                  onCanPlay={(e) => {
                    if (isInViewRef.current) safePlayVideo(e.currentTarget);
                  }}
                  className="block h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </div>
            );
          })}

          {/* Blok CTA Katalog — terkunci di kolom kiri baris 3, sejajar bawah video 03 */}
          <div className="flex flex-col items-center justify-center pt-4 text-center md:col-start-1 md:row-start-3 md:items-start md:justify-end md:pb-6 md:text-left">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A6B2F]">
              Koleksi Showroom
            </span>
            <h3 className="font-heading mt-2 max-w-xs text-2xl font-bold leading-snug text-[#1B130D] sm:text-3xl">
              Tertarik melihat karya jati lainnya?
            </h3>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#6B5A4C]">
              Jelajahi seluruh koleksi siap antar maupun inspirasi pesanan custom Meuble Le&apos;Koyo.
            </p>
            <Link
              to="/catalog"
              onClick={(e) => {
                // Pindah ke katalog dengan transisi halaman yang halus.
                if (!isPlainClick(e)) return;
                e.preventDefault();
                navigateWithTransition(navigate, '/catalog');
              }}
              className="group mt-5 inline-flex items-center gap-3 rounded-xl bg-[#1B130D] px-6 py-3.5 text-sm font-semibold tracking-wide text-[#FAF6EE] shadow-[0_10px_24px_rgba(27,19,13,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9A6B2F]"
            >
              <span>Lihat Koleksi Furnitur</span>
              <ArrowRight
                size={16}
                strokeWidth={2}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}