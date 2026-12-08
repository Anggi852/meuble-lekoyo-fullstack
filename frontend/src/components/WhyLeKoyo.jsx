import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { ArrowRight } from 'lucide-react';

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

const VERTEX_SHADER = /* glsl */ `
  uniform float uVelocity;
  uniform float uHover;
  uniform vec2 uMouse;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float bend = sin(uv.x * 3.14159265) * uVelocity;
    pos.y += bend * 0.032;
    pos.z += abs(bend) * 14.0;

    vec2 centered = uv - 0.5;
    pos.z += uHover * (20.0 + dot(centered, uMouse) * 18.0);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uHover;
  uniform float uDim;
  uniform float uVelocity;
  uniform float uReady;
  varying vec2 vUv;

  void main() {
    float zoom = 1.0 + uHover * 0.035;
    vec2 uv = (vUv - 0.5) / zoom + 0.5;

    float shift = clamp(abs(uVelocity) * 0.002, 0.0, 0.004);
    float r = texture2D(uTexture, vec2(uv.x, uv.y + shift)).r;
    float g = texture2D(uTexture, uv).g;
    float b = texture2D(uTexture, vec2(uv.x, uv.y - shift)).b;
    vec3 videoColor = vec3(r, g, b);

    vec3 ivory = vec3(0.980, 0.965, 0.933);
    vec3 color = mix(ivory, videoColor, uReady);
    color = mix(color, ivory, uDim * 0.24);

    gl_FragColor = vec4(color, 1.0);
  }
`;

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
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const slotRefs = useRef([]);
  const videoRefs = useRef([]);

  const hoveredIndexRef = useRef(-1);
  const pointerPosRef = useRef(ADVANTAGE_VIDEOS.map(() => ({ x: 0, y: 0 })));
  const isInViewRef = useRef(true);

  const [webglActive, setWebglActive] = useState(false);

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

    // Cadangan jika browser menahan autoplay sampai interaksi pertama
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

  // Panggung WebGL Three.js DOM-synced (desktop & tanpa reduced-motion)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia?.('(hover: none) and (pointer: coarse)').matches;
    if (reducedMotion || isCoarsePointer || window.innerWidth < 768) {
      setWebglActive(false);
      return undefined;
    }

    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglActive(false);
      return undefined;
    }

    const CAMERA_Z = 600;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 10, 2000);
    camera.position.z = CAMERA_Z;

    const geometry = new THREE.PlaneGeometry(1, 1, 24, 24);
    const entries = ADVANTAGE_VIDEOS.map((_, idx) => {
      const videoEl = videoRefs.current[idx];
      if (!videoEl) return null;

      const texture = new THREE.VideoTexture(videoEl);
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;

      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTexture: { value: texture },
          uVelocity: { value: 0 },
          uHover: { value: 0 },
          uDim: { value: 0 },
          uMouse: { value: new THREE.Vector2(0, 0) },
          uReady: { value: 0 },
        },
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.visible = false;
      scene.add(mesh);
      return { idx, mesh, material, texture, videoEl };
    }).filter(Boolean);

    const syncViewport = () => {
      const w = stage.clientWidth || window.innerWidth;
      const h = stage.clientHeight || window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = (2 * Math.atan(h / 2 / CAMERA_Z) * 180) / Math.PI;
      camera.updateProjectionMatrix();
    };

    syncViewport();
    setWebglActive(true);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncViewport) : null;
    if (ro) ro.observe(stage);
    window.addEventListener('resize', syncViewport);

    let rafId = 0;
    let lastTime = performance.now();
    let lastScrollY = window.scrollY;
    let smoothVelocity = 0;

    const renderFrame = (now) => {
      rafId = requestAnimationFrame(renderFrame);
      if (!isInViewRef.current) {
        lastTime = now;
        lastScrollY = window.scrollY;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const scrollDelta = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      const targetVelocity = Math.max(-1.4, Math.min(1.4, scrollDelta / 34));
      smoothVelocity += (targetVelocity - smoothVelocity) * (1 - Math.exp(-9 * dt));
      if (Math.abs(smoothVelocity) < 0.0005) smoothVelocity = 0;

      const stageRect = stage.getBoundingClientRect();
      const activeHover = hoveredIndexRef.current;
      const lerpHover = 1 - Math.exp(-8 * dt);

      entries.forEach((entry) => {
        const slotEl = slotRefs.current[entry.idx];
        if (!slotEl) return;

        const rect = slotEl.getBoundingClientRect();
        const x = rect.left - stageRect.left + rect.width / 2 - stageRect.width / 2;
        const y = -(rect.top - stageRect.top + rect.height / 2 - stageRect.height / 2);

        entry.mesh.position.set(x, y, 0);
        entry.mesh.scale.set(rect.width, rect.height, 1);

        const isVideoReady =
          entry.videoEl.readyState >= 2 && entry.videoEl.videoWidth > 0;
        entry.mesh.visible = isVideoReady;

        const u = entry.material.uniforms;
        u.uVelocity.value = smoothVelocity;

        const targetHover = activeHover === entry.idx ? 1 : 0;
        const targetDim = activeHover !== -1 && activeHover !== entry.idx ? 1 : 0;
        u.uHover.value += (targetHover - u.uHover.value) * lerpHover;
        u.uDim.value += (targetDim - u.uDim.value) * lerpHover;

        const ptr = pointerPosRef.current[entry.idx];
        u.uMouse.value.x += (ptr.x - u.uMouse.value.x) * lerpHover;
        u.uMouse.value.y += (ptr.y - u.uMouse.value.y) * lerpHover;

        if (isVideoReady) {
          if (!entry.videoEl.paused) {
            entry.texture.needsUpdate = true;
          }
          u.uReady.value += (1 - u.uReady.value) * (1 - Math.exp(-6 * dt));
        }
      });

      try {
        renderer.render(scene, camera);
      } catch {
        cancelAnimationFrame(rafId);
        setWebglActive(false);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', syncViewport);
      entries.forEach(({ material, texture }) => {
        texture.dispose();
        material.dispose();
      });
      geometry.dispose();
      renderer.dispose();
      setWebglActive(false);
    };
  }, []);

  const handlePointerMove = (idx, e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = -((e.clientY - rect.top) / rect.height - 0.5);
    pointerPosRef.current[idx] = { x: nx, y: ny };
  };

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
      {/* Lapisan WebGL Three.js sticky yang sinkron 1:1 dengan 3 slot video */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-500 ${
          webglActive ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div ref={stageRef} className="sticky top-0 h-screen w-full">
          <canvas ref={canvasRef} className="block h-full w-full" />
        </div>
      </div>

      {/* Tata letak asimetris 3 baris bersih tanpa teks pengulangan */}
      <div className="relative z-20 mx-auto max-w-5xl px-5 py-20 sm:px-8 sm:py-28 lg:py-32">
        <div className="grid grid-cols-1 gap-y-12 md:grid-cols-2 md:gap-x-12 lg:gap-x-20">
          {ADVANTAGE_VIDEOS.map((item, idx) => (
            <div
              key={item.id}
              ref={(el) => {
                slotRefs.current[idx] = el;
              }}
              role="button"
              tabIndex={0}
              aria-label={`${item.label} — klik untuk jeda atau putar`}
              onMouseEnter={() => {
                hoveredIndexRef.current = idx;
              }}
              onMouseLeave={() => {
                hoveredIndexRef.current = -1;
                pointerPosRef.current[idx] = { x: 0, y: 0 };
              }}
              onMouseMove={(e) => handlePointerMove(idx, e)}
              onClick={() => handleTogglePlay(idx)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleTogglePlay(idx);
                }
              }}
              className={`relative aspect-square w-full max-w-[440px] cursor-pointer justify-self-center outline-none ${item.slotClass}`}
            >
              <video
                ref={(el) => {
                  videoRefs.current[idx] = el;
                }}
                crossOrigin="anonymous"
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
                className={`block h-full w-full object-cover transition-opacity duration-300 ${
                  webglActive ? 'opacity-[0.004]' : 'opacity-100'
                }`}
              />
            </div>
          ))}

          {/* Tautan Katalog minimalis — terkunci di kolom kiri baris 3, sejajar bawah video 03 */}
          <div className="flex items-center justify-center pt-2 md:col-start-1 md:row-start-3 md:items-end md:justify-start md:pb-6">
            <Link
              to="/catalog"
              className="group inline-flex items-center gap-2.5 border-b border-[#1B130D]/45 pb-1.5 text-sm font-medium tracking-wide text-[#1B130D] transition-colors hover:border-[#9A6B2F] hover:text-[#9A6B2F]"
            >
              <span>Tertarik? Lihat koleksi furnitur lainnya</span>
              <ArrowRight
                size={15}
                strokeWidth={1.6}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}