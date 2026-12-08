import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

// Video pembuka halaman Katalog: 4 ruangan furnitur jati, 12 detik, tanpa suara, berulang.
// Ganti file .mp4 di public/videos bila nanti ada rekaman asli showroom — komponen tidak perlu diubah.
const SOURCES = {
  desktop: {
    video: '/videos/katalog-pembuka.mp4',
    poster: '/images/katalog-pembuka-poster.jpg',
  },
  hp: {
    video: '/videos/katalog-pembuka-hp.mp4',
    poster: '/images/katalog-pembuka-poster-hp.jpg',
  },
};

function pickVariant() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'desktop';
  return window.matchMedia('(max-width: 639px)').matches ? 'hp' : 'desktop';
}

// Pengguna yang meminta "kurangi animasi" atau mode hemat data cukup melihat gambar diam.
function prefersStillImage() {
  if (typeof window === 'undefined') return false;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const saveData = typeof navigator !== 'undefined' && navigator.connection?.saveData;
  return Boolean(reduceMotion || saveData);
}

export default function CatalogHeroVideo({ readyCount = 0, onExplore }) {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const userPausedRef = useRef(false);
  const [variant] = useState(pickVariant);
  const [still] = useState(prefersStillImage);
  const [playing, setPlaying] = useState(false);
  const source = SOURCES[variant];

  useEffect(() => {
    const video = videoRef.current;
    const section = sectionRef.current;
    if (still || !video || !section) return undefined;

    video.muted = true;
    let visible = false;
    let loaded = false;

    // Muat video setelah gambar poster & produk tampil, supaya halaman tetap terasa cepat.
    const startLoading = () => {
      if (loaded) return;
      loaded = true;
      video.src = source.video;
      video.load();
      if (visible && !userPausedRef.current) video.play().catch(() => {});
    };
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(startLoading, { timeout: 1200 })
      : window.setTimeout(startLoading, 400);

    // Putar hanya saat terlihat di layar (hemat baterai & kuota).
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (!loaded) return;
        if (visible && !userPausedRef.current) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.2 },
    );
    observer.observe(section);

    return () => {
      observer.disconnect();
      if (window.cancelIdleCallback && window.requestIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      video.pause();
    };
  }, [still, source.video]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPausedRef.current = false;
      video.play().catch(() => {});
    } else {
      userPausedRef.current = true;
      video.pause();
    }
  };

  const subtitle =
    readyCount > 0
      ? `${readyCount} furnitur siap antar dari showroom Jambi`
      : 'Furnitur jati solid dari showroom Jambi';

  return (
    <section
      ref={sectionRef}
      aria-label="Katalog furnitur jati"
      className="relative isolate h-[440px] overflow-hidden rounded-2xl bg-[#1B130D] sm:h-[380px] lg:h-[420px]"
    >
      <img
        src={source.poster}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover"
      />

      {!still && (
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          disablePictureInPicture
          disableRemotePlayback
          poster={source.poster}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            playing ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Gelap tipis agar teks terbaca: di HP dari atas, di layar lebar dari bawah-kiri */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#1B130D]/75 via-[#1B130D]/20 to-transparent sm:hidden"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 hidden bg-gradient-to-tr from-[#1B130D]/80 via-[#1B130D]/25 to-transparent sm:block"
      />

      <div className="absolute inset-x-0 top-0 p-5 sm:bottom-0 sm:top-auto sm:max-w-xl sm:p-8 lg:p-10">
        <h1 className="font-heading text-[30px] font-semibold leading-[1.1] text-[#FAF6F0] sm:text-4xl lg:text-[44px]">
          Katalog Furnitur Jati
        </h1>
        <p className="mt-2 text-[15px] text-[#FAF6F0]/85 sm:text-base">{subtitle}</p>
        <button
          type="button"
          onClick={onExplore}
          className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-[#FAF6F0] px-6 text-sm font-semibold text-[#1B130D] transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF6F0]"
        >
          Lihat koleksi
        </button>
      </div>

      {!still && (
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={playing ? 'Jeda video' : 'Putar video'}
          className="absolute bottom-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-[#1B130D]/45 text-[#FAF6F0] backdrop-blur-sm transition hover:bg-[#1B130D]/65"
        >
          {playing ? <Pause size={16} /> : <Play size={16} className="translate-x-px" />}
        </button>
      )}
    </section>
  );
}
