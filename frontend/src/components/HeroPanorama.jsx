import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { HERO_ROOMS, ROOM_VIEWBOX } from '../data/heroPanoramaHotspots';

const PLASTER_GRAIN_SVG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.045'/%3E%3C/svg%3E\")";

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
  });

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

    const maxShift = Math.max(0, track.scrollWidth - panView.clientWidth);
    animState.current.maxShift = maxShift;
    return maxShift;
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

    const tick = () => {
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
      state.targetX = rawProgress * maxShift;
      syncProgressBar(rawProgress);

      const ease = isPortraitMobile ? 0.16 : 0.12;
      state.currentX += (state.targetX - state.currentX) * ease;
      if (Math.abs(state.targetX - state.currentX) < 0.25) {
        state.currentX = state.targetX;
      }

      track.style.transform = `translate3d(${-state.currentX}px, 0, 0)`;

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
    return () => cancelAnimationFrame(rafId);
  }, [isPortraitMobile, recalcBounds, syncProgressBar]);

  const getRoomShiftPx = useCallback(
    (roomIndex) => {
      const panView = panViewportRef.current;
      const roomEl = roomRefs.current[roomIndex];
      const maxShift = recalcBounds();
      if (!panView || !roomEl || maxShift === 0) return 0;

      if (roomIndex === 0) return 0;
      if (roomIndex === HERO_ROOMS.length - 1) return maxShift;

      const roomCenter = roomEl.offsetLeft + roomEl.offsetWidth / 2;
      return Math.min(maxShift, Math.max(0, roomCenter - panView.clientWidth / 2));
    },
    [recalcBounds]
  );

  const scrollToRoom = (roomIndex) => {
    setTouchSelectedId(null);
    const targetShift = getRoomShiftPx(roomIndex);
    const maxShift = animState.current.maxShift;

    if (!wrapperRef.current || !stickyRef.current || maxShift <= 0) return;
    const progress = targetShift / maxShift;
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
      className="relative w-full bg-[#FAF6EE]"
      style={{ height: isPortraitMobile ? '340vh' : '480vh' }}
      aria-label="Galeri Ruangan Meuble Le'Koyo"
    >
      <div
        ref={stickyRef}
        onMouseMove={handleMouseMove}
        onClick={() => isTouch && setTouchSelectedId(null)}
        className={
          isPortraitMobile
            ? 'sticky top-0 flex h-[100dvh] w-full flex-col overflow-hidden select-none bg-[#FAF6EE] pt-16'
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
              ? 'relative h-[36dvh] min-h-[220px] max-h-[300px] w-full shrink-0 overflow-hidden border-y border-[#E5DAC8] bg-[#D2C2A8]'
              : 'relative h-full w-full overflow-hidden'
          }
        >
          <div
            ref={trackRef}
            className="inline-flex h-full w-max items-stretch will-change-transform"
          >
            {resolvedRooms.map((room, roomIdx) => (
              <React.Fragment key={room.id}>
                {/* Panel Ruangan HD */}
                <div
                  ref={(el) => {
                    roomRefs.current[roomIdx] = el;
                  }}
                  className="relative h-full shrink-0"
                >
                  <img
                    src={room.image}
                    alt={`${room.label} Meuble Le'Koyo`}
                    draggable={false}
                    onLoad={recalcBounds}
                    className="block h-full w-auto max-w-none pointer-events-none"
                  />

                  {/* Garis Putih SVG Terkunci Presisi ke Tiap Furnitur */}
                  <svg
                    viewBox={`0 0 ${ROOM_VIEWBOX.width} ${ROOM_VIEWBOX.height}`}
                    preserveAspectRatio="none"
                    className="absolute inset-0 h-full w-full"
                  >
                    <defs>
                      <filter
                        id={`lekoyoGlow-${room.id}`}
                        x="-15%"
                        y="-15%"
                        width="130%"
                        height="130%"
                      >
                        <feGaussianBlur stdDeviation="4" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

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
                          onMouseEnter={() => !isTouch && setHoveredId(spot.id)}
                          onMouseLeave={() => !isTouch && setHoveredId(null)}
                          onFocus={() => setHoveredId(spot.id)}
                          onBlur={() => setHoveredId(null)}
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
                            <polygon
                              key={idx}
                              points={points}
                              fill={
                                isSelected
                                  ? 'rgba(255,255,255,0.14)'
                                  : 'rgba(255,255,255,0.001)'
                              }
                              stroke="#FFFFFF"
                              strokeWidth={isSelected ? (isPortraitMobile ? 7 : 4.5) : 0}
                              strokeLinejoin="round"
                              strokeLinecap="round"
                              filter={
                                isSelected ? `url(#lekoyoGlow-${room.id})` : undefined
                              }
                              style={{
                                strokeOpacity: isSelected ? 0.96 : 0,
                                transition:
                                  'stroke-opacity 180ms ease, stroke-width 180ms ease, fill 180ms ease',
                              }}
                            />
                          ))}
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Sekat Tembok Plester Polos */}
                {roomIdx < resolvedRooms.length - 1 && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none relative z-10 h-full shrink-0 ${
                      isPortraitMobile ? '-mx-6' : '-mx-14'
                    }`}
                    style={{
                      width: isPortraitMobile
                        ? 'clamp(76px, 24vw, 130px)'
                        : 'clamp(260px, 32vw, 520px)',
                      backgroundImage: [
                        PLASTER_GRAIN_SVG,
                        'linear-gradient(90deg, rgba(214,199,174,0.28) 0%, rgba(196,170,130,0.18) 55%, rgba(208,194,172,0.22) 100%)',
                        'linear-gradient(180deg, #CBB187 0%, #D0BA97 28%, #D6C7B1 56%, #D4C8B6 80%, #CCC1AF 100%)',
                      ].join(', '),
                      backgroundBlendMode: 'multiply, normal, normal',
                      WebkitMaskImage:
                        'linear-gradient(to right, transparent 0%, black 22%, black 78%, transparent 100%)',
                      maskImage:
                        'linear-gradient(to right, transparent 0%, black 22%, black 78%, transparent 100%)',
                    }}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* === AREA BAWAH KHUSUS HP POTRET (Info Furnitur + 4 Tab Tanpa Scrollbar + Garis Progres) === */}
        {isPortraitMobile ? (
          <div className="flex flex-1 flex-col justify-between bg-[#FAF6EE]">
            {/* Slot Detail Furnitur (di bawah foto, tidak pernah menutup gambar) */}
            <div className="flex flex-1 items-center px-4 py-3">
              {activeHotspot ? (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full rounded-xl border border-[#E5DAC8] bg-white/90 p-3.5 shadow-sm"
                >
                  <span className="inline-block font-mono text-[10px] uppercase tracking-[0.16em] text-[#9A6B2F]">
                    {activeHotspot.displayBadge}
                  </span>
                  <h3 className="mt-1 text-sm font-semibold leading-snug text-[#1B130D]">
                    {activeHotspot.displayName}
                  </h3>
                  <div className="mt-2.5 flex items-center justify-between gap-3">
                    <p className="text-xs font-bold text-[#5C3A21]">
                      {activeHotspot.displayPrice}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(activeHotspot.targetUrl)}
                      className="shrink-0 rounded-md bg-[#1B130D] px-3.5 py-1.5 text-xs font-medium text-[#FAF6EE]"
                    >
                      {activeHotspot.targetType === 'custom' ? 'Buka Studio' : 'Lihat Detail'} →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="w-full border-l-2 border-[#D9A75A]/60 pl-3.5">
                  <p className="text-xs font-medium text-[#3A2E27]">
                    Ketuk furnitur pada gambar untuk melihat detail.
                  </p>
                  <p className="mt-1 text-[11px] text-[#7D6D5D]">
                    Gulir ke bawah untuk menyusuri keempat ruangan.
                  </p>
                </div>
              )}
            </div>

            {/* Navigasi 4 Ruangan (4 kolom pas tanpa scrollbar) + Garis Progres Penuh */}
            <div className="pb-2.5">
              <div className="grid grid-cols-4 gap-1 pl-4 pr-[4.5rem] pb-3">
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