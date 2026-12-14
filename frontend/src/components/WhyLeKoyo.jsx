import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { useApp } from '../context/AppContext';
import { useMatchMedia } from '../hooks/useCardTilt';
import { getProductImages } from '../utils/image';
import { isPlainClick, navigateWithTransition, productPhotoStyle } from '../utils/viewTransition';
import { ASSETS, LAYOUTS, buildScene, drawScene } from './ranting/branchEngine';

const REASONS = [
  {
    id: 'tahan-rayap',
    title: 'Tahan rayap',
    text: 'Lapisan anti-rayap di setiap sambungan.',
    src: '/videos/01-tahan-rayap.mp4',
  },
  {
    id: 'garansi-seumur-hidup',
    title: 'Garansi seumur hidup',
    text: 'Ada yang longgar atau retak? Kami perbaiki.',
    src: '/videos/02-garansi-seumur-hidup.mp4',
  },
  {
    id: 'jati-asli-jepara',
    title: 'Jati asli Jepara',
    text: 'Kayu jati padat, bukan papan partikel.',
    src: '/videos/03-jati-asli-jepara.mp4',
  },
];

const SLIDE_COUNT = 3;
const CAMERA_MS = 1100; // lama "kamera" turun ke slide berikutnya
const GESTURE_GAP_MS = 180; // jeda antar-gerakan scroll (menyaring sisa inersia trackpad)
const PRODUCT_SLOTS = 4;

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function shortPrice(n) {
  const v = Number(n) || 0;
  if (v >= 1e6) return `Rp ${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  return `Rp ${Math.round(v / 1e3)} rb`;
}

// Produk paling laku (lalu yang Ready); ikut berubah otomatis mengikuti katalog.
function useShowcaseProducts(count) {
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
    return list.slice(0, count);
  }, [products, soldOf, count]);
}

function CatalogButton({ navigate }) {
  return (
    <Link
      to="/catalog"
      onClick={(e) => {
        if (!isPlainClick(e)) return;
        e.preventDefault();
        navigateWithTransition(navigate, '/catalog');
      }}
      className="group relative inline-flex items-center gap-3 overflow-hidden bg-[#141414] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E3F22]"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 -translate-x-full bg-[#6E3F22] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 motion-reduce:transition-none"
      />
      <span className="relative">Lihat koleksi</span>
      <ArrowRight size={14} className="relative transition-transform duration-300 group-hover:translate-x-1" />
    </Link>
  );
}

function ProductThumb({ product, navigate, width }) {
  return (
    <button
      type="button"
      onClick={() => navigateWithTransition(navigate, `/product/${product.id}`)}
      aria-label={`Lihat ${product.name}`}
      className="group/hang block text-left"
      style={{ width }}
    >
      <span
        className="block aspect-[4/5] overflow-hidden border-[3px] border-white bg-[#EFE7D8] shadow-[0_14px_24px_-14px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover/hang:-translate-y-1 group-hover/hang:scale-[1.04]"
        style={productPhotoStyle('p', product.id)}
      >
        <ResponsiveImage
          src={product.url}
          alt=""
          widths={[240, 400]}
          sizes="240px"
          defaultWidth={400}
          className="h-full w-full object-cover"
        />
      </span>
      <span className="mt-1.5 block truncate text-center text-[12px] font-medium leading-snug text-[#141414]">{product.name}</span>
      <span className="block text-center text-[11.5px] text-[#6E3F22]">{shortPrice(product.price)}</span>
    </button>
  );
}

/* ==================== 3 SLIDE PENUH DENGAN RANTING ASLI ==================== */
function BranchDeck({ products }) {
  const navigate = useNavigate();
  const isMobile = useMatchMedia('(max-width: 767px)');
  const layout = isMobile ? LAYOUTS.mobile : LAYOUTS.desktop;
  const { w: FW, h: FH } = layout.frame;
  const scene = useMemo(() => buildScene(layout), [layout]);

  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const videoRefs = useRef([]);
  const assetsRef = useRef({ bark: null, leaves: [] });
  const [slide, setSlide] = useState(0);
  const [inView, setInView] = useState(false);
  const ctrl = useRef({
    slide: 0,
    arrived: [null, null, null],
    cam: 0,
    camFrom: 0,
    camTo: 0,
    camStart: 0,
    busyUntil: 0,
    lastEvent: 0,
    snapping: false,
    touchY: null,
    S: 1,
    OX: 0,
    OY: 0,
    dpr: 1,
  });

  // Gambar kulit kayu & daun asli.
  useEffect(() => {
    const bark = new Image();
    bark.src = ASSETS.bark;
    const leaves = ASSETS.leaves.map((l) => {
      const img = new Image();
      img.src = l.src;
      return img;
    });
    assetsRef.current = { bark, leaves };
  }, []);

  // Saat ganti susunan (laptop <-> HP), mulai ulang dari slide 1.
  useEffect(() => {
    const c = ctrl.current;
    c.arrived = [null, null, null];
    c.cam = 0;
    c.camFrom = 0;
    c.camTo = 0;
    c.slide = 0;
  }, [scene]);

  const goTo = useCallback(
    (n) => {
      const c = ctrl.current;
      const now = performance.now();
      c.camFrom = c.cam;
      c.camTo = n * FH;
      c.camStart = now;
      c.slide = n;
      // Melompat ke slide bawah (mis. masuk dari bawah): bagian batang sebelumnya langsung utuh.
      for (let k = 0; k < n; k += 1) if (c.arrived[k] == null) c.arrived[k] = now - 60000;
      if (c.arrived[n] == null) c.arrived[n] = now + 300;
      // Slide terkunci sampai ranting, daun, dan isinya selesai muncul.
      c.busyUntil = now + Math.max(CAMERA_MS + 100, c.arrived[n] - now + scene.slideEnd[n] * 1000);
      setSlide(n);
    },
    [FH, scene],
  );

  // Ukuran kanvas & skala panggung (konten digeser ke bawah header yang menempel).
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return undefined;
    const c = ctrl.current;
    const measure = () => {
      const w = section.clientWidth;
      const h = section.clientHeight;
      const headerH = document.querySelector('header')?.getBoundingClientRect().height || 0;
      const availH = Math.max(200, h - headerH);
      c.S = Math.min(w / FW, availH / FH);
      c.OX = (w - FW * c.S) / 2;
      c.OY = headerH + (availH - FH * c.S) / 2;
      c.dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * c.dpr);
      canvas.height = Math.round(h * c.dpr);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(section);
    return () => ro.disconnect();
  }, [FW, FH]);

  // Gambar ranting setiap frame selama bagian ini terlihat.
  useEffect(() => {
    if (!inView) return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;
    const c = ctrl.current;
    const overlays = stageRef.current ? [...stageRef.current.querySelectorAll('[data-s]')] : [];
    let raf = 0;
    const frame = (now) => {
      const cp = Math.min(1, (now - c.camStart) / CAMERA_MS);
      c.cam = c.camFrom + (c.camTo - c.camFrom) * easeInOut(cp);
      const timeIn = (s) => (c.arrived[s] == null ? -1 : (now - c.arrived[s]) / 1000);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(c.S * c.dpr, 0, 0, c.S * c.dpr, c.OX * c.dpr, (c.OY - c.cam * c.S) * c.dpr);
      ctx.imageSmoothingQuality = 'high';
      drawScene(ctx, scene, assetsRef.current, now, timeIn);

      if (stageRef.current) {
        stageRef.current.style.transform = `translate(${c.OX}px, ${c.OY - c.cam * c.S}px) scale(${c.S})`;
      }
      overlays.forEach((el) => {
        if (timeIn(+el.dataset.s) >= +el.dataset.t) el.classList.add('is-on');
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [inView, scene]);

  // Video hanya diputar saat slide 2 tampil.
  useEffect(() => {
    videoRefs.current.forEach((v) => {
      if (!v) return;
      if (inView && slide === 1) {
        v.muted = true;
        const p = v.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else {
        v.pause();
      }
    });
  }, [slide, inView]);

  // Kunci scroll: selama bagian ini belum tuntas, SCROLL HALAMAN DIMATIKAN (overflow hidden), jadi browser
  // tidak bisa menggulir sedikit pun dan tidak ada tarik-menarik. Setiap usaha scroll (roda, touchpad, jari,
  // tombol) = pindah satu slide. Turun keluar hanya setelah slide 3 selesai; naik keluar hanya setelah slide 1.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    const c = ctrl.current;
    const root = document.documentElement;
    c.locked = false;
    c.exitDir = 0;
    c.lastStep = 0;
    c.lastY = window.scrollY;
    c.prevTop = section.getBoundingClientRect().top;

    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: [0] });
    io.observe(section);

    const sectionTop = () => section.getBoundingClientRect().top + window.scrollY;
    const finished = () => performance.now() >= c.busyUntil && c.arrived[c.slide] != null;
    const canLeave = (dir) => finished() && (dir > 0 ? c.slide === SLIDE_COUNT - 1 : c.slide === 0);
    const step = (dir) => {
      const now = performance.now();
      if (!finished() || (now - c.lastStep < 450 && dir === c.lastStepDir)) return;
      const next = c.slide + dir;
      if (next < 0 || next >= SLIDE_COUNT) return;
      c.lastStep = now;
      c.lastStepDir = dir;
      goTo(next);
    };
    // Halaman sedang di-zoom (cubit dua jari di HP): jangan ikut campur, biarkan pengguna menggeser bebas.
    const zoomedIn = () => (window.visualViewport?.scale || 1) > 1.02;

    // Scroll saat slide masih bergerak tidak dibuang: diingat, lalu dijalankan begitu slide selesai.
    // Perintah yang sudah terlalu lama (> 2,5 detik) diabaikan, supaya slide tidak bergerak sendiri.
    let pendingTimer = 0;
    const act = (dir, nudge) => {
      if (canLeave(dir)) leave(dir, nudge);
      else step(dir);
    };
    const remember = (dir, nudge) => {
      c.pending = { dir, nudge, at: performance.now() };
      window.clearTimeout(pendingTimer);
      pendingTimer = window.setTimeout(function flush() {
        const p = c.pending;
        if (!p || !c.locked) return;
        if (!finished()) {
          pendingTimer = window.setTimeout(flush, Math.max(30, c.busyUntil - performance.now() + 20));
          return;
        }
        c.pending = null;
        if (performance.now() - p.at < 2500) act(p.dir, p.nudge);
      }, Math.max(30, c.busyUntil - performance.now() + 20));
    };

    // Beri tahu panorama di atas agar tidak "menarik" halaman sesaat (mencegah saling lempar).
    const pauseOtherSnaps = (ms) => {
      window.__lkSnapPauseUntil = Date.now() + ms;
    };
    const lockIn = (dir) => {
      c.locked = true;
      c.exitDir = 0;
      c.gestureUsed = true; // gerakan yang membawa masuk sudah "terpakai": tidak ikut menggeser slide
      pauseOtherSnaps(1200);
      root.style.overflow = 'hidden';
      window.scrollTo({ top: sectionTop(), behavior: 'instant' });
      c.prevTop = 0;
      goTo(dir > 0 ? 0 : SLIDE_COUNT - 1); // dari atas mulai slide 1, dari bawah mulai slide 3
    };
    // Geser halaman sendiri dengan halus (dipicu oleh scroll pengguna, bukan otomatis):
    // selama bergerak, scroll ditahan agar tidak ada tampilan setengah-setengah.
    let animFrame = 0;
    const glideTo = (target, done) => {
      window.cancelAnimationFrame(animFrame);
      c.gliding = true;
      root.style.overflow = 'hidden';
      pauseOtherSnaps(2000);
      const from = window.scrollY;
      const dist = target - from;
      const ms = Math.min(900, Math.max(450, Math.abs(dist) * 0.8));
      const t0 = performance.now();
      const frame = (now) => {
        const t = Math.min(1, (now - t0) / ms);
        const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
        window.scrollTo({ top: from + dist * e, behavior: 'instant' });
        if (t < 1) animFrame = window.requestAnimationFrame(frame);
        else {
          c.gliding = false;
          done();
        }
      };
      animFrame = window.requestAnimationFrame(frame);
    };
    // Dari galeri ruangan (Balkon) turun ke slide 1 dalam satu kali scroll, utuh satu layar.
    const enterFromAbove = () => {
      if (c.gliding) return;
      c.gestureUsed = true;
      glideTo(sectionTop(), () => lockIn(1));
    };
    // Dari footer naik kembali utuh ke slide 3 dalam satu kali scroll.
    const enterFromBelow = () => {
      if (c.gliding) return;
      c.gestureUsed = true;
      glideTo(sectionTop(), () => lockIn(-1));
    };

    const leave = (dir, nudge = 0) => {
      if (dir < 0) {
        // Dari slide 1 naik kembali utuh ke ruangan terakhir galeri (Balkon).
        glideTo(Math.max(0, sectionTop() - window.innerHeight), () => {
          c.locked = false;
          c.exitDir = -1;
          c.swallowRest = true; // sisa gerakan yang sama tidak ikut menggulir galeri ke ruangan lain
          root.style.overflow = '';
          pauseOtherSnaps(1500);
        });
        return;
      }
      // Dari slide 3 turun: meluncur sampai bagian berikutnya (footer di Beranda) terlihat utuh.
      const maxY = document.documentElement.scrollHeight - window.innerHeight;
      const target = Math.min(maxY, sectionTop() + section.offsetHeight);
      if (target > window.scrollY + 4) {
        glideTo(target, () => {
          c.locked = false;
          c.exitDir = 1;
          c.swallowRest = true;
          root.style.overflow = '';
          pauseOtherSnaps(1500);
        });
        return;
      }
      c.locked = false;
      c.exitDir = dir;
      root.style.overflow = '';
      pauseOtherSnaps(1500);
      if (nudge) window.scrollBy({ top: nudge, behavior: 'instant' });
    };

    // Masuk lewat scroll biasa (jari/touchpad/scrollbar): berhenti tepat saat tepi atas bagian ini
    // melewati tepi atas layar. Tidak ada tarikan otomatis sebelum itu.
    const onScroll = () => {
      const y = window.scrollY;
      const moveDir = y > c.lastY ? 1 : y < c.lastY ? -1 : 0;
      c.lastY = y;
      const r = section.getBoundingClientRect();
      const prevTop = c.prevTop ?? r.top;
      c.prevTop = r.top;
      if (c.gliding) return;
      if (c.locked) {
        if (Math.abs(r.top) > 2) window.scrollTo({ top: sectionTop(), behavior: 'instant' });
        return;
      }
      const vh = window.innerHeight;
      if (c.exitDir && (r.top > vh * 0.95 || r.bottom < vh * 0.05)) c.exitDir = 0;
      if (c.exitDir && moveDir === c.exitDir) return;
      if (zoomedIn()) return;
      // Bagian ini mulai muncul dari bawah layar (geser jari / scrollbar): langsung pindah utuh ke slide 1.
      if (moveDir > 0 && r.top > 0 && r.top < vh - 4 && prevTop > r.top) enterFromAbove();
      else if (moveDir > 0 && prevTop > 0 && r.top <= 0) lockIn(1);
      else if (moveDir < 0 && r.top < 0 && r.top > -vh + 4 && prevTop < r.top) enterFromBelow();
      else if (moveDir < 0 && prevTop < 0 && r.top >= 0) lockIn(-1);
    };

    // Panel yang punya scroll sendiri (mis. chat Koyo) tidak ikut ditahan oleh bagian ini.
    const inOwnScroll = (e) => e.target instanceof Element && Boolean(e.target.closest('[data-own-scroll]'));

    const onWheel = (e) => {
      if (inOwnScroll(e)) return;
      // Cubit dua jari di touchpad / Ctrl + scroll = zoom browser: jangan ditahan dan jangan dihitung slide.
      if (e.ctrlKey || zoomedIn()) return;
      if (Math.abs(e.deltaY) < 2) {
        if (c.gliding) e.preventDefault();
        return;
      }
      const dir = e.deltaY > 0 ? 1 : -1;
      const now = performance.now();
      const abs = Math.abs(e.deltaY);
      // Satu gerakan scroll = satu slide. Gerakan baru dimulai bila: ada jeda, arah berbalik,
      // atau dorongan baru di ujung inersia touchpad yang sudah melambat.
      const isNew = now - c.lastEvent > GESTURE_GAP_MS;
      const reversed = !isNew && dir !== c.lastDir;
      const tailKick =
        !isNew &&
        !reversed &&
        now - (c.gestureStart || 0) > 500 &&
        (c.lastAbs || 0) < (c.gesturePeak || 0) * 0.3 &&
        abs > (c.lastAbs || 0) * 3 &&
        abs >= 25;
      const fresh = isNew || reversed || tailKick;
      if (fresh) {
        c.gestureStart = now;
        c.gesturePeak = 0;
        c.gestureUsed = false;
      }
      c.gesturePeak = Math.max(c.gesturePeak || 0, abs);
      c.lastEvent = now;
      c.lastAbs = abs;
      c.lastDir = dir;
      // Halaman sedang bergeser sendiri: tahan scroll, tapi tetap dicatat sebagai bagian gerakan yang sama.
      if (c.gliding) {
        e.preventDefault();
        c.gestureUsed = true;
        return;
      }
      if (!c.locked) {
        if (c.swallowRest) {
          if (!fresh) {
            e.preventDefault();
            return;
          }
          c.swallowRest = false;
        }
        // Roda mouse: kalau gerakan ini akan melewati tepi atas bagian ini, berhenti PAS di tepinya (tanpa kebablasan).
        const top = section.getBoundingClientRect().top;
        // Scroll ke bawah yang akan memunculkan bagian ini: pindah utuh ke slide 1 (tidak berbagi layar).
        if (dir > 0 && top > 0 && top - e.deltaY < window.innerHeight && c.exitDir !== 1) {
          e.preventDefault();
          enterFromAbove();
          return;
        }
        // Scroll ke atas saat bagian ini masih terlihat sebagian (dari footer): kembali utuh ke slide 3.
        if (dir < 0 && top < 0 && top > -window.innerHeight && c.exitDir !== -1) {
          e.preventDefault();
          enterFromBelow();
          return;
        }
        const crossesDown = dir > 0 && top > 0 && top - e.deltaY <= 0 && !(c.exitDir === 1);
        const crossesUp = dir < 0 && top < 0 && top - e.deltaY >= 0 && !(c.exitDir === -1);
        if (crossesDown || crossesUp) {
          e.preventDefault();
          lockIn(dir);
        }
        return;
      }
      e.preventDefault();
      // Sisa gerakan yang sudah dipakai (termasuk inersia touchpad) tidak menggeser slide lagi.
      if (c.gestureUsed) return;
      c.gestureUsed = true;
      if (!finished()) {
        remember(dir, e.deltaY); // scroll baru saat slide masih bergerak: dijalankan begitu slide selesai
        return;
      }
      act(dir, e.deltaY);
    };

    const onKey = (e) => {
      if (!c.locked) return;
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]')) return;
      const down = ['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key);
      const up = ['ArrowUp', 'PageUp', 'Home'].includes(e.key);
      if (!down && !up) return;
      e.preventDefault();
      const dir = down ? 1 : -1;
      if (!finished()) remember(dir, dir * 120);
      else act(dir, dir * 120);
    };

    // Sentuhan dua jari (cubit untuk zoom) tidak ditahan dan tidak dianggap usapan slide.
    const onTouchStart = (e) => {
      if (inOwnScroll(e)) {
        c.touchY = null;
        return;
      }
      if (e.touches.length > 1) c.multiTouch = true;
      c.touchY = e.touches.length === 1 ? e.touches[0].clientY : null;
    };
    const onTouchMove = (e) => {
      if (inOwnScroll(e)) return;
      if (e.touches.length > 1 || c.multiTouch || zoomedIn()) return;
      if (c.locked || c.gliding) e.preventDefault();
    };
    const onTouchEnd = (e) => {
      if (e.touches.length === 0) {
        const wasMulti = c.multiTouch;
        c.multiTouch = false;
        if (wasMulti) {
          c.touchY = null;
          return;
        }
      }
      if (c.touchY == null) return;
      const dy = c.touchY - (e.changedTouches[0]?.clientY ?? c.touchY);
      c.touchY = null;
      if (!c.locked || zoomedIn() || Math.abs(dy) < 40) return;
      const dir = dy > 0 ? 1 : -1;
      const nudge = dir * Math.min(240, Math.abs(dy));
      if (!finished()) remember(dir, nudge);
      else act(dir, nudge);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      io.disconnect();
      window.clearTimeout(pendingTimer);
      window.cancelAnimationFrame(animFrame);
      c.gliding = false;
      if (c.locked) root.style.overflow = '';
      c.locked = false;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [goTo]);

  return (
    <section
      ref={sectionRef}
      aria-label="Kenapa memilih Le'Koyo"
      aria-roledescription="slide"
      className="relative h-[100svh] min-h-[560px] overflow-hidden bg-[#FAF6EE] text-[#141414]"
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />

      {/* Panggung setinggi 3 slide; "kamera" menggesernya ke atas satu slide setiap kali pindah */}
      <div
        ref={stageRef}
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: FW, height: FH * SLIDE_COUNT }}
      >
        {/* Slide 1 */}
        <div data-s="0" data-t="0.5" className="lk-el absolute inset-x-0 px-6 text-center" style={{ top: layout.title.top }}>
          <h2 className="font-heading text-[clamp(40px,6vw,62px)] font-medium leading-[1.05] max-md:text-[38px]">
            Kenapa memilih Le&apos;Koyo?
          </h2>
          <p className="mt-3 text-base text-[#141414]/60 max-md:text-sm">Tiga alasan furnitur jati kami awet dipakai.</p>
        </div>

        {/* Slide 2: tiga video besar selang-seling, muncul saat batang sampai di belakangnya */}
        {layout.videos.map((v, i) => {
          const a = scene.appearAt(v);
          return (
            <div
              key={REASONS[i].id}
              data-s={a.s}
              data-t={a.t.toFixed(2)}
              className="lk-el group absolute z-[3] hover:z-30"
              style={{ left: v.left, top: v.top, width: v.size, height: v.size }}
            >
              {/* Zoom sementara saat kursor di atas video (hanya perangkat dengan mouse); kembali saat kursor pergi */}
              <div className="h-full w-full overflow-hidden bg-[#EFE7D8] shadow-[0_30px_50px_-30px_rgba(27,19,13,0.6)] transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)]:group-hover:scale-[1.35] [@media(hover:hover)]:group-hover:shadow-[0_40px_80px_-30px_rgba(27,19,13,0.7)] motion-reduce:transition-none">
              <video
                ref={(el) => {
                  videoRefs.current[i] = el;
                }}
                src={REASONS[i].src}
                muted
                loop
                playsInline
                preload="metadata"
                aria-label={REASONS[i].title}
                className="h-full w-full object-cover"
              />
              </div>
            </div>
          );
        })}
        {layout.labels.map((l, i) => {
          const a = scene.appearAt(layout.videos[i]);
          return (
            <h3
              key={`label-${REASONS[i].id}`}
              data-s={a.s}
              data-t={(a.t + 0.1).toFixed(2)}
              className="lk-el font-heading absolute text-[28px] font-medium leading-tight text-[#141414] md:whitespace-nowrap max-md:text-[18px]"
              style={{ left: l.left, top: l.top, width: l.width, textAlign: l.align || 'left' }}
            >
              <span className="text-[#C69B3A]">{i + 1}</span> {REASONS[i].title}
            </h3>
          );
        })}

        {/* Slide 3: ajakan + produk tergantung di ranting */}
        <div
          data-s="2"
          data-t="0.4"
          className="lk-el absolute"
          style={{ left: layout.cta.left, top: layout.cta.top, width: layout.cta.width }}
        >
          <h3 className="font-heading text-[40px] font-medium leading-[1.1] max-md:text-[30px]">
            Tertarik melihat karya jati lainnya?
          </h3>
          <p className="mb-5 mt-3 text-[15px] text-[#141414]/65 max-md:text-sm">
            Petik dari ranting, atau lihat seluruh koleksi.
          </p>
          <CatalogButton navigate={navigate} />
        </div>
        {scene.products.map((spot) => {
          const p = products[spot.slot];
          if (!p) return null;
          return (
            <div
              key={`prod-${spot.slot}`}
              data-s={spot.s}
              data-t={spot.t.toFixed(2)}
              className="lk-pr absolute z-[4]"
              style={{ left: spot.x, top: spot.y, marginLeft: -layout.productWidth / 2 }}
            >
              <span aria-hidden="true" className="mx-auto block h-5 w-px bg-[#5B4030]" />
              <ProductThumb product={p} navigate={navigate} width={layout.productWidth} />
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ==================== "KURANGI ANIMASI": TIGA BAGIAN BERURUTAN, TANPA MENAHAN SCROLL ==================== */
function StaticSections({ products }) {
  const navigate = useNavigate();
  return (
    <section aria-label="Kenapa memilih Le'Koyo" className="bg-[#FAF6EE] px-6 py-20 text-[#141414] md:px-10">
      <div className="mx-auto max-w-6xl">
        <h2 className="font-heading text-center text-[clamp(36px,5vw,64px)] font-medium leading-tight">
          Kenapa memilih Le&apos;Koyo?
        </h2>
        <div className="mt-12 grid gap-10 md:grid-cols-3">
          {REASONS.map((r, i) => (
            <article key={r.id}>
              <video
                src={r.src}
                muted
                loop
                playsInline
                controls
                preload="metadata"
                className="aspect-square w-full bg-[#EFE7D8] object-cover"
              />
              <span className="font-heading mt-4 block text-4xl text-[#C69B3A]">{i + 1}</span>
              <h3 className="font-heading text-2xl font-medium">{r.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[#141414]/60">{r.text}</p>
            </article>
          ))}
        </div>
        <div className="mt-16">
          <h3 className="font-heading text-[clamp(30px,3vw,44px)] font-medium leading-tight">
            Tertarik melihat karya jati lainnya?
          </h3>
          <p className="mb-5 mt-3 text-[#141414]/65">Petik dari ranting, atau lihat seluruh koleksi.</p>
          <div className="mb-8 flex flex-wrap gap-4">
            {products.map((p) => (
              <ProductThumb key={p.id} product={p} navigate={navigate} width={110} />
            ))}
          </div>
          <CatalogButton navigate={navigate} />
        </div>
      </div>
    </section>
  );
}

export default function WhyLeKoyo() {
  const products = useShowcaseProducts(PRODUCT_SLOTS);
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return <StaticSections products={products} />;
  return <BranchDeck products={products} />;
}
