import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Setel ke false selama pengujian agar pembuka selalu diputar tiap refresh.
// Ubah ke true sebelum rilis akhir agar tampil sekali per tab/sesi.
const PLAY_ONLY_ONCE_PER_SESSION = false;

// Halaman tempat pengunjung pertama kali masuk website (dicatat sekali saat aplikasi dimuat).
// Logo pembuka hanya diputar bila pengunjung masuk langsung lewat Beranda; pindah ke Beranda
// dari halaman lain (mis. Custom → Beranda) tidak memutarnya lagi.
const ENTRY_PATH = typeof window !== 'undefined' ? window.location.pathname : '/';

export default function IntroSplash() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    if (pathname !== '/' || ENTRY_PATH !== '/') return undefined;
    if (typeof window === 'undefined') return undefined;
    if (window.__lkIntroLoaded || document.getElementById('lk-intro')) return undefined;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return undefined;

    if (PLAY_ONLY_ONCE_PER_SESSION) {
      try {
        if (window.sessionStorage.getItem('lkIntroSeen')) return undefined;
      } catch {
        // Abaikan jika storage dibatasi
      }
    }

    // Aktifkan tirai gading sebelum paint agar tidak ada kedipan homepage
    document.documentElement.classList.add('lk-intro-on');
    window.__lkIntroLoaded = true;
    window.LEKOYO_INTRO = {
      once: PLAY_ONLY_ONCE_PER_SESSION,
      bg: '#FAF6F0',
      skip: 'Lewati',
    };

    const script = document.createElement('script');
    script.id = 'lekoyo-intro-script';
    script.src = '/lekoyo-intro.js';
    script.async = false;
    script.onerror = () => {
      document.documentElement.classList.remove('lk-intro-on', 'lk-intro-ready');
    };
    document.body.appendChild(script);

    return undefined;
  }, [pathname]);

  return null;
}