import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Ubah ke false saat demo/testing agar pembuka selalu diputar tiap refresh
const PLAY_ONLY_ONCE_PER_SESSION = true;

export default function IntroSplash() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    if (pathname !== '/') return undefined;
    if (typeof window === 'undefined') return undefined;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return undefined;

    if (PLAY_ONLY_ONCE_PER_SESSION) {
      try {
        if (window.sessionStorage.getItem('lkIntroSeen')) return undefined;
      } catch {
        // Abaikan jika storage dibatasi
      }
    }

    // Konfigurasi pembuka sebelum skrip dimuat
    window.LEKOYO_INTRO = {
      once: PLAY_ONLY_ONCE_PER_SESSION,
      bg: '#FAF6F0',
      skip: 'Lewati',
    };

    const existing = document.getElementById('lekoyo-intro-script');
    if (existing) existing.remove();

    const script = document.createElement('script');
    script.id = 'lekoyo-intro-script';
    script.src = '/lekoyo-intro.js';
    script.async = false;
    document.body.appendChild(script);

    return () => {
      script.remove();
    };
  }, [pathname]);

  return null;
}