import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { HERO_ROOMS } from '../data/heroPanoramaHotspots';

const MOBILE_SHORT_LABELS = {
  'ruang-tamu': 'Tamu',
  'kamar-tidur': 'Kamar',
  dapur: 'Dapur',
  balkon: 'Balkon',
};

const formatRupiah = (value) => {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
};

// Gerak kamera seperti video arsitektur: diam di tiap ruangan (1 slide = 1 layar penuh),
// lalu meluncur mulus ke ruangan berikutnya.
const CAMERA_DWELL = 1; // porsi scroll untuk "diam" per ruangan, relatif ke porsi perpindahan (1)
// Kamera mengejar posisi scroll dengan halus, berbasis waktu (sama di monitor 60/120/144 Hz)
const CAMERA_FOLLOW_PER_SEC = 5.5; // makin kecil makin lembut/lambat
const CAMERA_MAX_SPEED = 2.4; // batas kecepatan kamera, dalam "lebar layar per detik"
// Snap halus: kalau scroll berhenti di tengah perpindahan, meluncur ke ruangan terdekat
const SNAP_IDLE_MS = 160;

const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const buildCameraPath = (roomEls, viewW, maxShift, trackEl) => {
  const n = roomEls.length;
  if (n === 0 || maxShift <= 0) return null;
  // posisi pecahan (bukan offsetLeft yang dibulatkan) supaya tidak ada irisan 1px ruangan sebelah
  const trackLeft = trackEl ? trackEl.getBoundingClientRect().left : 0;

  // Saat "diam", kamera hanya boleh berada di dalam satu ruangan: dari tepi kiri ruangan
  // sampai tepi kanannya pas di tepi layar. Panel ruangan minimal selebar layar, jadi
  // ruangan tetangga tidak pernah ikut terlihat. Di layar lebar rentangnya 0 (diam penuh);
  // di HP (foto lebih lebar dari layar) kamera menyusuri ruangan itu dulu.
  const clampX = (x) => Math.min(maxShift, Math.max(0, x));
  const dwell = roomEls.map((el, i) => {
    if (!el) {
      const x = (maxShift * i) / Math.max(1, n - 1);
      return [x, x];
    }
    // panel berikutnya menimpa 1px (-ml-px), jadi kolom terakhir panel ini tidak dihitung
    const overlap = i < n - 1 ? 1 : 0;
    const rect = el.getBoundingClientRect();
    const left = rect.left - trackLeft;
    const start = clampX(left);
    const end = clampX(left + rect.width - overlap - viewW);
    return [start, Math.max(start, end)];
  });

  const segments = [];
  dwell.forEach(([a, b], i) => {
    segments.push({ x0: a, x1: b, w: CAMERA_DWELL, ease: false });
    if (i < n - 1) segments.push({ x0: b, x1: dwell[i + 1][0], w: 1, ease: true });
  });
  const total = segments.reduce((sum, s) => sum + s.w, 0);

  // Rentang progress scroll tempat kamera "diam" di tiap ruangan
  const restRanges = [];
  let acc = 0;
  segments.forEach((seg) => {
    if (!seg.ease) restRanges.push([acc / total, (acc + seg.w) / total]);
    acc += seg.w;
  });

  return {
    // Progress terdekat yang menampilkan 1 ruangan penuh (untuk snap saat scroll berhenti).
    // Condong ke arah scroll: cukup lewat 30% perpindahan untuk lanjut ke ruangan berikutnya.
    nearestRest(progress, direction = 0) {
      for (let i = 0; i < restRanges.length; i++) {
        const [a, b] = restRanges[i];
        if (progress >= a && progress <= b) return progress;
        const next = restRanges[i + 1];
        if (next && progress > b && progress < next[0]) {
          const f = (progress - b) / (next[0] - b);
          const threshold = direction > 0 ? 0.3 : direction < 0 ? 0.7 : 0.5;
          return f >= threshold ? next[0] : b;
        }
      }
      return Math.min(1, Math.max(0, progress));
    },
    xAt(progress) {
      let t = Math.min(1, Math.max(0, progress)) * total;
      for (const seg of segments) {
        if (t <= seg.w) {
          const f = t / seg.w;
          return seg.x0 + (seg.x1 - seg.x0) * (seg.ease ? easeInOutCubic(f) : f);
        }
        t -= seg.w;
      }
      return segments[segments.length - 1].x1;
    },
    progressOfRoom(i) {
      if (i <= 0) return 0;
      if (i >= n - 1) return 1;
      const before = segments.slice(0, 2 * i).reduce((sum, s) => sum + s.w, 0);
      return (before + CAMERA_DWELL / 2) / total;
    },
  };
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const detectTouchDevice = () => {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(hover: none) and (pointer: coarse)').matches;
};

export default function HeroPanorama({ products = [] }) {
  const navigate = useNavigate();

  const wrapperRef = useRef(null);
  const stickyRef = useRef(null);
  const panViewportRef = useRef(null);
  const trackRef = useRef(null);
  const roomRefs = useRef([]);
  const progressFillRef = useRef(null);

  const [isTouch, setIsTouch] = useState(detectTouchDevice);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  // Hanya aktif di HP potret (aman untuk laptop yang di-zoom 150%-200% karena tetap lanskap)
  const isPortraitMobile = viewport.w < 768 && viewport.h > viewport.w;

  const [activeRoomIndex, setActiveRoomIndex] = useState(0);
  const [hoveredId, setHoveredId] = useState(null);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [touchSelectedId, setTouchSelectedId] = useState(null);
  const [showHoverCard, setShowHoverCard] = useState(false);
  const hoverCardTimerRef = useRef(null);

  const animState = useRef({
    currentX: 0,
    targetX: 0,
    maxShift: 0,
    lastTime: 0,
  });
  const [reducedMotion] = useState(prefersReducedMotion);

  useEffect(() => {
    const mq = window.matchMedia('(hover: none) and (pointer: coarse)');
    const onMqChange = () => setIsTouch(mq.matches);
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      setIsTouch(mq.matches);
    };

    if (mq.addEventListener) {
      mq.addEventListener('change', onMqChange);
    } else if (mq.addListener) {
      mq.addListener(onMqChange);
    }
    window.addEventListener('resize', onResize);

    return () => {
      if (mq.removeEventListener) {
        mq.removeEventListener('change', onMqChange);
      } else if (mq.removeListener) {
        mq.removeListener(onMqChange);
      }
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Bersihkan pilihan furnitur HP saat berpindah ruangan
  useEffect(() => {
    setTouchSelectedId(null);
  }, [activeRoomIndex]);

  // Kartu hover desktop otomatis menghilang setelah 3 detik
  useEffect(() => {
    if (hoverCardTimerRef.current) {
      clearTimeout(hoverCardTimerRef.current);
      hoverCardTimerRef.current = null;
    }

    if (!isTouch && hoveredId) {
      setShowHoverCard(true);
      hoverCardTimerRef.current = setTimeout(() => {
        setShowHoverCard(false);
      }, 3000);
    } else {
      setShowHoverCard(false);
    }

    return () => {
      if (hoverCardTimerRef.current) {
        clearTimeout(hoverCardTimerRef.current);
      }
    };
  }, [hoveredId, isTouch]);

  const resolvedRooms = useMemo(() => {
    return HERO_ROOMS.map((room) => ({
      ...room,
      hotspots: room.hotspots.map((spot) => {
        if (spot.targetType === 'custom') {
          return {
            ...spot,
            displayName: spot.name,
            displayPrice: spot.fallbackPrice,
            displayBadge: spot.badge,
            targetUrl: `/custom?type=${spot.customPreset || 'kitchen-set'}`,
          };
        }

        const matched = products.find((p) => {
          const haystack = `${p.name || p.nama || ''} ${p.category || p.kategori || ''} ${p.slug || ''}`.toLowerCase();
          return spot.matchKeywords.some((kw) => haystack.includes(kw.toLowerCase()));
        });

        const rawPrice = matched?.price ?? matched?.harga;
        const formattedPrice = formatRupiah(Number(rawPrice));
        const statusText = matched?.status || matched?.stock_status;

        return {
          ...spot,
          displayName: matched?.name || matched?.nama || spot.name,
          displayPrice: formattedPrice || spot.fallbackPrice,
          displayBadge: statusText ? `${spot.category} · ${statusText}` : spot.badge,
          targetUrl: matched
            ? `/product/${matched.id}`
            : `/catalog?tab=catalog&category=${encodeURIComponent(spot.category)}`,
        };
      }),
    }));
  }, [products]);

  const allHotspots = useMemo(
    () => resolvedRooms.flatMap((room) => room.hotspots),
    [resolvedRooms]
  );

  const activeHotspot = useMemo(() => {
    const id = isTouch ? touchSelectedId : hoveredId;
    return allHotspots.find((item) => item.id === id) || null;
  }, [isTouch, touchSelectedId, hoveredId, allHotspots]);

  const activeRoom = resolvedRooms[activeRoomIndex] || resolvedRooms[0];

  const recalcBounds = useCallback(() => {
    const panView = panViewportRef.current;
    const track = trackRef.current;
    if (!panView || !track) return 0;

    // ukuran pecahan (bukan scrollWidth/clientWidth yang dibulatkan) agar slide pas 1 layar
    const maxShift = Math.max(
      0,
      track.getBoundingClientRect().width - panView.getBoundingClientRect().width
    );
    animState.current.maxShift = maxShift;
    return maxShift;
  }, []);

  // Jalur kamera hanya dihitung ulang saat ukuran berubah (bukan tiap frame) supaya ringan
  const cameraPathCacheRef = useRef({ key: '', path: null });
  const getCameraPath = useCallback((viewW, maxShift) => {
    const key = `${Math.round(viewW * 100)}|${Math.round(maxShift * 100)}`;
    const cache = cameraPathCacheRef.current;
    if (cache.key !== key || !cache.path) {
      cache.key = key;
      cache.path = buildCameraPath(
        roomRefs.current.slice(0, HERO_ROOMS.length),
        viewW,
        maxShift,
        trackRef.current
      );
    }
    return cache.path;
  }, []);

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => recalcBounds());
    if (panViewportRef.current) ro.observe(panViewportRef.current);
    if (trackRef.current) ro.observe(trackRef.current);
    return () => ro.disconnect();
  }, [recalcBounds, isPortraitMobile]);

  const syncProgressBar = useCallback((ratio) => {
    if (!progressFillRef.current) return;
    const clamped = Math.min(1, Math.max(0.015, ratio));
    progressFillRef.current.style.transform = `scaleX(${clamped})`;
  }, []);

  // Sinkronisasi garis progres instan saat scroll (desktop & HP)
  useEffect(() => {
    const onScrollInstant = () => {
      const wrapper = wrapperRef.current;
      const sticky = stickyRef.current;
      if (!wrapper || !sticky) return;

      const rect = wrapper.getBoundingClientRect();
      const scrollable = Math.max(1, wrapper.offsetHeight - sticky.clientHeight);
      const rawProgress = Math.min(1, Math.max(0, -rect.top / scrollable));
      syncProgressBar(rawProgress);
    };

    onScrollInstant();
    window.addEventListener('scroll', onScrollInstant, { passive: true });
    window.addEventListener('resize', onScrollInstant);
    return () => {
      window.removeEventListener('scroll', onScrollInstant);
      window.removeEventListener('resize', onScrollInstant);
    };
  }, [isPortraitMobile, syncProgressBar]);

  // Loop animasi kamera sticky vertical scroll (desktop & HP sama-sama selesaikan 4 ruangan dulu)
  useEffect(() => {
    let rafId;
    const anim = animState.current;
    anim.lastTime = 0;

    const tick = (now) => {
      const wrapper = wrapperRef.current;
      const sticky = stickyRef.current;
      const panView = panViewportRef.current;
      const track = trackRef.current;

      if (!wrapper || !sticky || !panView || !track) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const maxShift = recalcBounds();
      const state = animState.current;

      const rect = wrapper.getBoundingClientRect();
      const scrollable = Math.max(1, wrapper.offsetHeight - sticky.clientHeight);
      const rawProgress = Math.min(1, Math.max(0, -rect.top / scrollable));
      const viewW = panView.getBoundingClientRect().width;
      const path = getCameraPath(viewW, maxShift);
      state.targetX = path ? path.xAt(rawProgress) : rawProgress * maxShift;
      syncProgressBar(rawProgress);

      // Kamera mengejar target berbasis waktu (sama halusnya di monitor 60/120/144 Hz)
      // dengan batas kecepatan, jadi scroll cepat tidak membuat gambar melompat-lompat.
      const dt = state.lastTime ? Math.min(0.05, Math.max(0, (now - state.lastTime) / 1000)) : 1 / 60;
      state.lastTime = now;
      const diff = state.targetX - state.currentX;
      if (Math.abs(diff) < 0.25) {
        state.currentX = state.targetX;
      } else {
        const followRate = isPortraitMobile ? CAMERA_FOLLOW_PER_SEC * 1.3 : CAMERA_FOLLOW_PER_SEC;
        let step = diff * (1 - Math.exp(-followRate * dt));
        const maxStep = CAMERA_MAX_SPEED * viewW * dt;
        if (Math.abs(step) > maxStep) step = Math.sign(step) * maxStep;
        state.currentX += step;
      }

      if (state.renderedX !== state.currentX) {
        track.style.transform = `translate3d(${-state.currentX}px, 0, 0)`;
        state.renderedX = state.currentX;
      }

      if (maxShift > 0) {
        const viewCenter = state.currentX + panView.clientWidth / 2;
        let nearestIdx = 0;
        let minDist = Infinity;

        roomRefs.current.forEach((el, idx) => {
          if (!el) return;
          const center = el.offsetLeft + el.offsetWidth / 2;
          const dist = Math.abs(center - viewCenter);
          if (dist < minDist) {
            minDist = dist;
            nearestIdx = idx;
          }
        });

        setActiveRoomIndex((prev) => (prev !== nearestIdx ? nearestIdx : prev));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      anim.lastTime = 0;
    };
  }, [isPortraitMobile, recalcBounds, syncProgressBar, getCameraPath]);

  // Snap halus: saat scroll berhenti di tengah perpindahan ruangan, halaman meluncur ke
  // ruangan terdekat (condong ke arah scroll), jadi tampilan selalu berakhir di 1 slide penuh.
  useEffect(() => {
    let timer = 0;
    let pressed = false;
    let lastY = window.scrollY;
    let direction = 0;
    let ignoreUntil = 0;
    let pressY = 0;

    const trySnap = () => {
      if (pressed || Date.now() < ignoreUntil) return;
      const wrapper = wrapperRef.current;
      const sticky = stickyRef.current;
      const panView = panViewportRef.current;
      if (!wrapper || !sticky || !panView) return;

      // Sudah masuk ke bagian berikutnya (mis. slide "Kenapa memilih Le'Koyo"): jangan tarik balik.
      if (wrapper.getBoundingClientRect().bottom < window.innerHeight * 0.8) return;
      // Bagian slide di bawah baru saja mengunci/melepas halaman: jangan ikut menarik (mencegah saling lempar).
      if (Date.now() < (window.__lkSnapPauseUntil || 0)) return;

      const scrollable = Math.max(1, wrapper.offsetHeight - sticky.clientHeight);
      const progress = -wrapper.getBoundingClientRect().top / scrollable;
      if (progress <= 0.002 || progress >= 0.998) return;

      const path = getCameraPath(panView.getBoundingClientRect().width, recalcBounds());
      if (!path) return;
      const target = path.nearestRest(progress, direction);
      const deltaPx = (target - progress) * scrollable;
      if (Math.abs(deltaPx) < 2) return;

      window.scrollTo({
        top: window.scrollY + deltaPx,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    };

    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(trySnap, SNAP_IDLE_MS);
    };
    const onResize = () => {
      ignoreUntil = Date.now() + 500;
      window.clearTimeout(timer);
    };
    const onScroll = () => {
      if (Date.now() < ignoreUntil) return;
      const y = window.scrollY;
      if (y !== lastY) direction = y > lastY ? 1 : -1;
      lastY = y;
      schedule();
    };
    const onPress = () => {
      pressed = true;
      pressY = window.scrollY;
      window.clearTimeout(timer);
    };
    const onRelease = () => {
      pressed = false;
      // Ketukan (mis. memilih furnitur) tidak menggulir halaman: jangan ikut men-snap.
      if (Math.abs(window.scrollY - pressY) < 3) return;
      schedule();
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', onPress, { passive: true });
    window.addEventListener('touchend', onRelease, { passive: true });
    window.addEventListener('touchcancel', onRelease, { passive: true });
    window.addEventListener('mousedown', onPress, { passive: true });
    window.addEventListener('mouseup', onRelease, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchstart', onPress);
      window.removeEventListener('touchend', onRelease);
      window.removeEventListener('touchcancel', onRelease);
      window.removeEventListener('mousedown', onPress);
      window.removeEventListener('mouseup', onRelease);
    };
  }, [getCameraPath, recalcBounds, reducedMotion]);

  const scrollToRoom = (roomIndex) => {
    setTouchSelectedId(null);
    const maxShift = recalcBounds();
    const panView = panViewportRef.current;

    if (!wrapperRef.current || !stickyRef.current || !panView || maxShift <= 0) return;
    const path = getCameraPath(panView.getBoundingClientRect().width, maxShift);
    if (!path) return;
    const progress = path.progressOfRoom(roomIndex);
    const wrapperTop =
      wrapperRef.current.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(
      1,
      wrapperRef.current.offsetHeight - stickyRef.current.clientHeight
    );

    window.scrollTo({
      top: wrapperTop + progress * scrollable,
      behavior: 'smooth',
    });
  };

  const handleHotspotClick = (spot) => {
    if (isTouch) {
      if (touchSelectedId === spot.id) {
        navigate(spot.targetUrl);
      } else {
        setTouchSelectedId(spot.id);
      }
      return;
    }
    navigate(spot.targetUrl);
  };

  const handleMouseMove = (e) => {
    if (isTouch) return;
    setCursorPos({ x: e.clientX, y: e.clientY });
  };

  // Skala pengimbang zoom browser (desktop) agar ukuran fisik kartu info selalu konstan
  const cardScale = Math.max(
    0.32,
    Math.min(2.5, Math.min(viewport.h / 720, viewport.w / 1024))
  );
  const baseCardWidth = 224;
  const baseCardHeight = 122;
  const scaledW = baseCardWidth * cardScale;
  const scaledH = baseCardHeight * cardScale;
  const edgePad = 12 * cardScale;
  const cursorGap = 14 * cardScale;

  const rawLeft =
    cursorPos.x + cursorGap + scaledW > viewport.w - edgePad
      ? cursorPos.x - scaledW - cursorGap
      : cursorPos.x + cursorGap;

  const cardLeft = Math.max(edgePad, Math.min(viewport.w - scaledW - edgePad, rawLeft));
  const cardTop = Math.max(
    68 * cardScale,
    Math.min(viewport.h - scaledH - 52 * cardScale, cursorPos.y - 16 * cardScale)
  );

  return (
    <section
      id="hero-panorama"
      ref={wrapperRef}
      className="relative z-0 w-full bg-[#FAF6EE]"
      // Panjang scroll galeri: tiap ruangan dapat jatah scroll lebih panjang (tidak terlalu sensitif)
      style={{ height: isPortraitMobile ? '3200px' : '4800px' }}
      aria-label="Galeri Ruangan Meuble Le'Koyo"
    >
      <div
        ref={stickyRef}
        onMouseMove={handleMouseMove}
        onClick={() => isTouch && setTouchSelectedId(null)}
        className={
          isPortraitMobile
            ? 'sticky top-0 flex h-[100dvh] w-full flex-col overflow-hidden select-none bg-[#FAF6EE] pt-[5.5rem]'
            : 'sticky top-0 h-screen w-full overflow-hidden select-none bg-[#D2C2A8]'
        }
      >
        {/* Header Ruangan Aktif — Khusus HP Potret (di bawah Navbar, agar foto tidak ketabrak) */}
        {isPortraitMobile && (
          <div className="flex items-end justify-between gap-3 px-4 pb-3 pt-3">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#9A6B2F]">
                0{activeRoomIndex + 1} / 0{HERO_ROOMS.length} · Galeri Ruangan
              </span>
              <h1 className="font-heading mt-0.5 text-2xl font-bold leading-tight text-[#1B130D]">
                {activeRoom.label}
              </h1>
            </div>
            <span className="pb-0.5 text-[11px] font-medium text-[#7D6D5D]">
              {activeRoom.hotspots.length} furnitur
            </span>
          </div>
        )}

        {/* Jendela Panorama (Proporsional utuh di HP potret, layar penuh di Desktop) */}
        <div
          ref={panViewportRef}
          className={
            isPortraitMobile
              ? 'relative min-h-[270px] w-full flex-1 overflow-hidden bg-[#D2C2A8]' // foto mengisi sisa layar
              : 'relative h-full w-full overflow-hidden'
          }
          // container: panel ruangan bisa mengukur lebar/tinggi jendela ini (cqw/cqh)
          style={{ containerType: 'size' }}
        >
          <div
            ref={trackRef}
            className="inline-flex h-full w-max items-stretch will-change-transform"
          >
            {resolvedRooms.map((room, roomIdx) => {
              // Foto bisa dicerminkan & dipotong sedikit di tepi agar bertemu
              // dinding/kusen yang cocok dengan ruangan sebelahnya.
              const trimLeft = room.trim?.left || 0;
              const trimRight = room.trim?.right || 0;
              const visibleWidth = room.size.width - trimLeft - trimRight;
              const photoRatio = visibleWidth / room.size.height;

              return (
                <React.Fragment key={room.id}>
                  {/* Panel Ruangan: 1 slide minimal selebar layar, jadi ruangan sebelah
                      tidak pernah ikut terlihat. Di layar lebar foto diperbesar (cover). */}
                  <div
                    ref={(el) => {
                      roomRefs.current[roomIdx] = el;
                    }}
                    className={`relative h-full shrink-0 overflow-hidden ${
                      roomIdx > 0 ? '-ml-px' : ''
                    }`}
                    style={{
                      width: `max(calc(100cqw + 1px), calc(100cqh * ${photoRatio.toFixed(5)}))`,
                    }}
                  >
                    {/* Foto & garis putih: dua SVG "slice" (= object-fit: cover, dikunci ke atas agar plafon utuh) dengan viewBox
                        yang sama (piksel asli foto), jadi garis selalu pas di furnitur. Dipisah
                        supaya animasi garis saat hover tidak menggambar ulang foto (lebih ringan). */}
                    <svg
                      viewBox={`${trimLeft} 0 ${visibleWidth} ${room.size.height}`}
                      preserveAspectRatio="xMidYMin slice"
                      className="pointer-events-none absolute inset-0 block h-full w-full"
                      aria-hidden="true"
                    >
                      <image
                        href={room.image}
                        x="0"
                        y="0"
                        width={room.size.width}
                        height={room.size.height}
                        preserveAspectRatio="none"
                        transform={
                          room.flip ? `translate(${room.size.width} 0) scale(-1 1)` : undefined
                        }
                      />
                    </svg>
                    <svg
                      viewBox={`${trimLeft} 0 ${visibleWidth} ${room.size.height}`}
                      preserveAspectRatio="xMidYMin slice"
                      className="absolute inset-0 block h-full w-full"
                      role="group"
                      aria-label={`${room.label} Meuble Le'Koyo`}
                    >
                      <g
                        transform={
                          room.flip ? `translate(${room.size.width} 0) scale(-1 1)` : undefined
                        }
                      >
                        {room.hotspots.map((spot) => {
                          const isSelected =
                            (isTouch ? touchSelectedId : hoveredId) === spot.id;

                          return (
                            <g
                              key={spot.id}
                              role="button"
                              tabIndex={0}
                              aria-label={`${spot.displayName} — ${spot.displayPrice}`}
                              className="cursor-pointer outline-none"
                              style={{ WebkitTapHighlightColor: 'transparent' }}
                              onMouseEnter={() => !isTouch && setHoveredId(spot.id)}
                              onMouseLeave={() => !isTouch && setHoveredId(null)}
                              onFocus={() => !isTouch && setHoveredId(spot.id)}
                              onBlur={() => !isTouch && setHoveredId(null)}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleHotspotClick(spot);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  navigate(spot.targetUrl);
                                }
                              }}
                            >
                              {spot.polygons.map((points, idx) => (
                                <React.Fragment key={idx}>
                                  {/* Halo lembut di bawah garis (tanpa filter, tebal tetap di layar) */}
                                  <polygon
                                    points={points}
                                    fill="none"
                                    stroke="#FFFFFF"
                                    strokeWidth={isPortraitMobile ? 6 : 7}
                                    strokeLinejoin="round"
                                    vectorEffect="non-scaling-stroke"
                                    pointerEvents="none"
                                    style={{
                                      strokeOpacity: isSelected ? 0.28 : 0,
                                      transition: 'stroke-opacity 180ms ease',
                                    }}
                                  />
                                  <polygon
                                    points={points}
                                    fill={
                                      isSelected
                                        ? 'rgba(255,255,255,0.12)'
                                        : 'rgba(255,255,255,0.001)'
                                    }
                                    stroke="#FFFFFF"
                                    strokeWidth={isPortraitMobile ? 1.75 : 2}
                                    strokeLinejoin="round"
                                    vectorEffect="non-scaling-stroke"
                                    style={{
                                      strokeOpacity: isSelected ? 0.98 : 0,
                                      transition: 'stroke-opacity 180ms ease, fill 180ms ease',
                                    }}
                                  />
                                </React.Fragment>
                              ))}
                            </g>
                          );
                        })}
                      </g>
                    </svg>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* === AREA BAWAH KHUSUS HP POTRET (Info Furnitur + 4 Tab Tanpa Scrollbar + Garis Progres) === */}
        {isPortraitMobile ? (
          <div className="flex shrink-0 flex-col bg-[#FAF6EE]">
            {/* Slot Detail Furnitur — tinggi tetap agar foto tidak ikut berubah ukuran saat kartu muncul */}
            <div className="h-[150px] overflow-hidden px-4 pb-3 pt-3.5">
              {activeHotspot ? (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full rounded-xl border border-[#E5DAC8] bg-white/90 p-3 shadow-sm"
                >
                  <span className="block truncate font-mono text-[10px] uppercase tracking-[0.16em] text-[#9A6B2F]">
                    {activeHotspot.displayBadge}
                  </span>
                  <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-[#1B130D]">
                    {activeHotspot.displayName}
                  </h3>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="text-xs font-bold text-[#5C3A21]">
                      {activeHotspot.displayPrice}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(activeHotspot.targetUrl)}
                      className="shrink-0 rounded-md bg-[#1B130D] px-3 py-1.5 text-xs font-medium text-[#FAF6EE]"
                    >
                      {activeHotspot.targetType === 'custom' ? 'Buka Studio' : 'Lihat Detail'} →
                    </button>
                  </div>
                </div>
              ) : (
                <p className="border-l-2 border-[#D9A75A]/60 pl-3 text-[11.5px] leading-relaxed text-[#7D6D5D]">
                  Ketuk furnitur pada gambar untuk detail, atau gulir ke bawah untuk pindah ruangan.
                </p>
              )}
            </div>

            {/* Navigasi 4 Ruangan + Garis Progres Penuh */}
            <div className="pb-2.5">
              <div className="grid grid-cols-4 gap-1 pb-3 pl-4 pr-[4.5rem]">
                {HERO_ROOMS.map((room, index) => {
                  const active = activeRoomIndex === index;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        scrollToRoom(index);
                      }}
                      className={`text-left transition ${
                        active ? 'text-[#1B130D]' : 'text-[#8C7A68]'
                      }`}
                    >
                      <span className="block font-mono text-[10px] text-[#B48332]">
                        0{index + 1}
                      </span>
                      <span
                        className={`block truncate text-[12px] leading-tight ${
                          active ? 'font-semibold' : 'font-normal'
                        }`}
                      >
                        {MOBILE_SHORT_LABELS[room.id] || room.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="h-[3px] w-full overflow-hidden bg-[#E5DAC8]">
                <div
                  ref={progressFillRef}
                  className="h-full w-full origin-left bg-[#C8943E] will-change-transform"
                  style={{ transform: 'scaleX(0.015)' }}
                />
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* === TAMPILAN DESKTOP / LANSKAP === */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24 bg-gradient-to-t from-[#28180E]/65 via-[#28180E]/20 to-transparent" />

            {/* Kartu Info Melayang Desktop (ukuran tetap meski di-zoom, hilang setelah 3 detik) */}
            {!isTouch && activeHotspot && (
              <div
                className={`pointer-events-none fixed z-40 rounded-xl border border-white/40 bg-[#FBF7EE]/95 px-3 py-2.5 shadow-xl backdrop-blur-md transition-opacity duration-300 ${
                  showHoverCard ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  width: `${baseCardWidth}px`,
                  left: cardLeft,
                  top: cardTop,
                  transform: `scale(${cardScale})`,
                  transformOrigin: 'top left',
                }}
              >
                <span className="inline-block rounded-full bg-[#EFE5D4] px-2 py-0.5 text-[10px] font-medium tracking-wide text-[#5C3A21]">
                  {activeHotspot.displayBadge}
                </span>
                <h3 className="mt-1 text-[12.5px] font-semibold leading-snug text-[#28180E]">
                  {activeHotspot.displayName}
                </h3>
                <p className="mt-0.5 text-[12.5px] font-bold text-[#9A6B2F]">
                  {activeHotspot.displayPrice}
                </p>
                <p className="mt-1.5 text-[10px] font-medium text-[#6B5443]">
                  {activeHotspot.targetType === 'custom'
                    ? 'Klik untuk buka Studio Custom 3D →'
                    : 'Klik untuk lihat detail produk →'}
                </p>
              </div>
            )}

            {/* Kartu Sentuh untuk Tablet / HP Lanskap */}
            {isTouch && activeHotspot && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-16 left-4 z-40 w-[264px] max-w-[calc(100vw-6rem)] rounded-xl border border-[#E6DAC6] bg-[#FBF7EE]/95 p-3 shadow-2xl backdrop-blur-md"
              >
                <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-[#9A6B2F]">
                  {activeHotspot.displayBadge}
                </span>
                <h3 className="mt-0.5 truncate text-[13px] font-semibold text-[#28180E]">
                  {activeHotspot.displayName}
                </h3>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#5C3A21]">
                    {activeHotspot.displayPrice}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate(activeHotspot.targetUrl)}
                    className="shrink-0 rounded-lg bg-[#28180E] px-3 py-1.5 text-[11px] font-semibold text-[#FBF7EE]"
                  >
                    {activeHotspot.targetType === 'custom' ? 'Custom' : 'Lihat'} →
                  </button>
                </div>
              </div>
            )}

            {/* Bilah Bawah Desktop: 4 Tab Ruangan + Garis Progres Instan di Bawah Koyo */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 pb-2.5 sm:pb-3.5">
              <div className="pointer-events-auto px-4 pb-3 pr-20 sm:pb-4 md:px-8 md:pr-24">
                <div className="flex items-center gap-5 md:gap-8">
                  {HERO_ROOMS.map((room, index) => {
                    const active = activeRoomIndex === index;
                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => scrollToRoom(index)}
                        className={`whitespace-nowrap text-xs tracking-wide transition md:text-sm ${
                          active
                            ? 'font-semibold text-[#FBF7EE]'
                            : 'font-normal text-[#FBF7EE]/65 hover:text-[#FBF7EE]/95'
                        }`}
                      >
                        <span className="mr-1.5 font-mono text-[10px] text-[#D9A75A]">
                          0{index + 1}
                        </span>
                        {room.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-[3px] w-full overflow-hidden bg-white/25">
                <div
                  ref={progressFillRef}
                  className="h-full w-full origin-left bg-[#D9A75A] will-change-transform"
                  style={{ transform: 'scaleX(0.015)' }}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}