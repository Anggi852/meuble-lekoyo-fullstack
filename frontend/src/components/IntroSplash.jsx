import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

// Ubah ke false jika ingin animasi selalu muncul setiap kali halaman di-refresh (mis. saat demo/presentasi)
const PLAY_ONLY_ONCE_PER_SESSION = true;
const STORAGE_KEY = 'lekoyo_intro_played';
const TOTAL_DURATION_MS = 4300;

// Bingkai belah ketupat bersudut melengkung (C1-smooth), mulai & bertemu tepat di puncak atas
const OUTER_DIAMOND_PATH =
  'M 200 54 Q 208 54 216 62 L 338 184 Q 354 200 338 216 L 216 338 Q 200 354 184 338 L 62 216 Q 46 200 62 184 L 184 62 Q 192 54 200 54 Z';

const INNER_DIAMOND_PATH =
  'M 200 67 Q 193 67 186 74 L 74 186 Q 60 200 74 214 L 186 326 Q 200 340 214 326 L 326 214 Q 340 200 326 186 L 214 74 Q 207 67 200 67 Z';

// Bintang 4 sudut untuk kilau kerlip & komet
const SPARKLE_STAR =
  'M 0 -18 Q 2 -2 18 0 Q 2 2 0 18 Q -2 2 -18 0 Q -2 -2 0 -18 Z';

const TWINKLE_STARS = [
  { x: 146, y: 108, size: 0.72, delay: 2.35, duration: 1.15 },
  { x: 256, y: 112, size: 0.85, delay: 2.55, duration: 1.2 },
  { x: 304, y: 204, size: 0.68, delay: 2.7, duration: 1.05 },
  { x: 196, y: 342, size: 0.8, delay: 2.95, duration: 1.1 },
  { x: 112, y: 268, size: 0.6, delay: 2.8, duration: 1.0 },
  { x: 244, y: 252, size: 0.64, delay: 2.2, duration: 0.95 },
];

const GOLD_DUST = [
  { left: '18%', top: '26%', size: 3, delay: 0.4, dy: -28 },
  { left: '82%', top: '24%', size: 2.5, delay: 0.8, dy: -24 },
  { left: '26%', top: '72%', size: 3.5, delay: 1.1, dy: -34 },
  { left: '74%', top: '68%', size: 3, delay: 0.6, dy: -30 },
  { left: '34%', top: '40%', size: 2, delay: 1.4, dy: -22 },
  { left: '66%', top: '36%', size: 2.5, delay: 1.2, dy: -26 },
  { left: '44%', top: '78%', size: 2.5, delay: 1.5, dy: -32 },
  { left: '58%', top: '20%', size: 2, delay: 0.9, dy: -20 },
  { left: '14%', top: '54%', size: 2.5, delay: 1.6, dy: -24 },
  { left: '86%', top: '52%', size: 3, delay: 1.3, dy: -28 },
  { left: '38%', top: '18%', size: 2, delay: 1.8, dy: -18 },
  { left: '62%', top: '80%', size: 3, delay: 1.0, dy: -30 },
];

function shouldShowIntro(pathname) {
  if (pathname !== '/') return false;
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (PLAY_ONLY_ONCE_PER_SESSION) {
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === '1') return false;
    } catch {
      // Abaikan jika storage dibatasi browser
    }
  }
  return true;
}

export default function IntroSplash() {
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(() => shouldShowIntro(pathname));

  const finishIntro = useCallback(() => {
    setVisible(false);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // Abaikan error storage
    }
  }, []);

  useEffect(() => {
    if (!visible) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(finishIntro, TOTAL_DURATION_MS);
    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, finishIntro]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="lekoyo-intro-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.035 }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden select-none"
          style={{
            background:
              'radial-gradient(circle at 50% 46%, #291D0F 0%, #15100A 44%, #0B0805 100%)',
          }}
          role="dialog"
          aria-label="Animasi Pembuka Meuble Le'Koyo"
        >
          {/* Pendaran cahaya emas lembut di pusat layar */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0.25, scale: 0.78 }}
            animate={{ opacity: [0.25, 0.75, 0.55], scale: [0.78, 1.08, 1.0] }}
            transition={{ duration: 3.4, ease: 'easeInOut' }}
            className="pointer-events-none absolute h-[420px] w-[420px] rounded-full blur-3xl sm:h-[560px] sm:w-[560px]"
            style={{
              background:
                'radial-gradient(circle, rgba(232,184,74,0.28) 0%, rgba(182,126,34,0.10) 48%, transparent 72%)',
            }}
          />

          {/* Riak garis belah ketupat konsentris (muncul saat logo terbentuk penuh) */}
          {[0, 1, 2].map((ring) => (
            <motion.div
              key={ring}
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.75, rotate: 45 }}
              animate={{
                opacity: [0, 0.42 - ring * 0.1, 0],
                scale: [0.78, 2.35 + ring * 0.42],
              }}
              transition={{
                duration: 1.75,
                delay: 2.35 + ring * 0.2,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="pointer-events-none absolute h-52 w-52 rounded-[26px] border border-[#E6C165]/55 sm:h-64 sm:w-64"
            />
          ))}

          {/* Partikel debu emas melayang */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {GOLD_DUST.map((p, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 0, y: 0, scale: 0.6 }}
                animate={{
                  opacity: [0, 0.85, 0.35, 0],
                  y: [0, p.dy],
                  scale: [0.6, 1.15, 0.8],
                }}
                transition={{
                  duration: 2.6,
                  delay: p.delay,
                  ease: 'easeOut',
                }}
                className="absolute rounded-full"
                style={{
                  left: p.left,
                  top: p.top,
                  width: p.size,
                  height: p.size,
                  background:
                    'radial-gradient(circle, #FFF5CF 0%, #E6B94D 55%, transparent 100%)',
                  boxShadow: '0 0 8px rgba(242, 200, 92, 0.8)',
                }}
              />
            ))}
          </div>

          {/* Tombol Lewati halus */}
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.75 }}
            whileHover={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.4 }}
            onClick={finishIntro}
            className="safe-pt absolute right-5 top-5 z-20 rounded-full border border-[#E6C165]/30 bg-black/35 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-[#F4D98A] backdrop-blur-sm transition hover:border-[#F4D98A]/70 hover:bg-black/55"
          >
            Lewati →
          </motion.button>

          {/* Panggung Utama SVG Logo */}
          <div className="relative z-10 flex flex-col items-center px-6">
            <svg
              viewBox="0 0 400 400"
              className="h-64 w-64 overflow-visible sm:h-80 sm:w-80"
              aria-hidden="true"
            >
              <defs>
                {/* Gradasi emas metalik untuk bingkai & monogram */}
                <linearGradient id="lekoyo-gold-fill" x1="12%" y1="8%" x2="88%" y2="92%">
                  <stop offset="0%" stopColor="#FFF0B3" />
                  <stop offset="28%" stopColor="#F1C24C" />
                  <stop offset="56%" stopColor="#D39625" />
                  <stop offset="82%" stopColor="#F5D26B" />
                  <stop offset="100%" stopColor="#B87A18" />
                </linearGradient>

                <linearGradient id="lekoyo-frame-stroke" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FCE79D" />
                  <stop offset="45%" stopColor="#E4AE38" />
                  <stop offset="75%" stopColor="#F7D774" />
                  <stop offset="100%" stopColor="#B97B19" />
                </linearGradient>

                {/* Sapuan kilau cahaya diagonal */}
                <linearGradient id="lekoyo-shimmer" x1="0%" y1="0%" x2="100%" y2="25%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                  <stop offset="42%" stopColor="#FFF6D1" stopOpacity="0.18" />
                  <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.95" />
                  <stop offset="58%" stopColor="#FFF6D1" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </linearGradient>

                <radialGradient id="lekoyo-spark-glow">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                  <stop offset="32%" stopColor="#FFE694" stopOpacity="0.88" />
                  <stop offset="70%" stopColor="#E5A930" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#E5A930" stopOpacity="0" />
                </radialGradient>

                <filter id="lekoyo-gold-glow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                {/* ClipPath untuk reveal monogram dari kiri ke kanan */}
                <clipPath id="lekoyo-monogram-reveal">
                  <motion.rect
                    x="108"
                    y="108"
                    height="190"
                    initial={{ width: 0 }}
                    animate={{ width: 205 }}
                    transition={{ duration: 1.25, delay: 1.15, ease: [0.22, 1, 0.36, 1] }}
                  />
                </clipPath>

                {/* Bentuk Monogram K + Ukiran Daun (didefinisikan sekali, dipakai ulang untuk mask shimmer) */}
                <g id="lekoyo-monogram-shape">
                  {/* Monogram K bergaya kaligrafi klasik dengan ekor melengkung ke ornamen daun */}
                  <path d="M 135 158 C 126 156, 125 144, 134 137 C 143 130, 158 131, 174 134 C 170 144, 170 162, 170 192 C 184 176, 198 160, 206 146 C 211 138, 222 138, 225 147 C 228 155, 220 164, 212 162 C 207 161, 207 155, 211 153 C 204 166, 192 182, 181 196 C 198 214, 214 236, 236 244 C 254 250, 272 242, 282 224 C 276 248, 254 262, 228 258 C 204 254, 186 232, 170 209 L 170 238 C 170 248, 174 254, 182 257 C 172 260, 160 258, 152 254 C 143 261, 130 260, 128 250 C 126 241, 134 234, 143 236 C 148 237, 150 242, 146 246 C 143 249, 138 247, 138 243 C 145 245, 152 242, 152 230 L 152 154 C 152 146, 146 142, 140 144 C 135 146, 134 151, 138 153 C 142 155, 141 159, 135 158 Z" />
                  {/* Sulur ukiran utama (kuncup melengkung di sisi kanan K) */}
                  <path d="M 254 232 C 258 214, 266 196, 256 180 C 248 168, 230 168, 224 180 C 220 188, 226 197, 234 196 C 240 195, 243 189, 240 184 C 246 183, 251 190, 249 199 C 246 212, 236 222, 226 228 C 238 232, 248 234, 254 232 Z" />
                  {/* Kelopak daun ukiran Jepara melengkung di kanan */}
                  <path d="M 262 238 C 276 226, 288 208, 290 186 C 282 192, 274 202, 268 214 C 264 222, 260 230, 256 238 Z" />
                  <path d="M 258 220 C 269 205, 276 188, 274 168 C 266 176, 260 188, 256 202 C 254 210, 253 216, 258 220 Z" />
                  <path d="M 218 232 C 216 218, 222 204, 232 198 C 230 210, 226 222, 224 234 Z" />
                  <path d="M 270 234 C 280 226, 290 216, 295 204 C 287 210, 279 218, 271 226 Z" />
                </g>

                {/* Mask agar efek kilau hanya menyapu permukaan emas monogram */}
                <mask id="lekoyo-monogram-mask">
                  <use href="#lekoyo-monogram-shape" fill="#FFFFFF" />
                </mask>
              </defs>

              {/* Pendaran lembut bingkai luar */}
              <motion.path
                d={OUTER_DIAMOND_PATH}
                fill="none"
                stroke="#F2BD4B"
                strokeWidth="9"
                strokeLinecap="round"
                opacity="0.16"
                filter="url(#lekoyo-gold-glow)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.3, delay: 0.1, ease: [0.42, 0, 0.2, 1] }}
              />

              {/* Bingkai Belah Ketupat Luar */}
              <motion.path
                d={OUTER_DIAMOND_PATH}
                fill="none"
                stroke="url(#lekoyo-frame-stroke)"
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#lekoyo-gold-glow)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.3, delay: 0.1, ease: [0.42, 0, 0.2, 1] }}
              />

              {/* Bingkai Belah Ketupat Dalam (berlawanan arah, bertemu di puncak) */}
              <motion.path
                d={INNER_DIAMOND_PATH}
                fill="none"
                stroke="url(#lekoyo-frame-stroke)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.3, delay: 0.16, ease: [0.42, 0, 0.2, 1] }}
              />

              {/* Komet Kilau 1 mengikuti ujung garis luar */}
              <g>
                <animateMotion
                  dur="1.3s"
                  begin="0.1s"
                  fill="freeze"
                  calcMode="spline"
                  keyTimes="0;1"
                  keySplines="0.42 0 0.2 1"
                  path={OUTER_DIAMOND_PATH}
                />
                <motion.g
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: [0, 1, 1, 0], scale: [0.5, 1.05, 1.25, 0] }}
                  transition={{ duration: 1.5, delay: 0.08, times: [0, 0.1, 0.85, 1] }}
                >
                  <circle r="22" fill="url(#lekoyo-spark-glow)" />
                  <path d={SPARKLE_STAR} fill="#FFFDF2" transform="scale(0.85)" />
                </motion.g>
              </g>

              {/* Komet Kilau 2 mengikuti ujung garis dalam */}
              <g>
                <animateMotion
                  dur="1.3s"
                  begin="0.16s"
                  fill="freeze"
                  calcMode="spline"
                  keyTimes="0;1"
                  keySplines="0.42 0 0.2 1"
                  path={INNER_DIAMOND_PATH}
                />
                <motion.g
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: [0, 0.95, 1, 0], scale: [0.45, 0.9, 1.1, 0] }}
                  transition={{ duration: 1.48, delay: 0.14, times: [0, 0.12, 0.86, 1] }}
                >
                  <circle r="18" fill="url(#lekoyo-spark-glow)" />
                  <path d={SPARKLE_STAR} fill="#FFFDF2" transform="scale(0.68)" />
                </motion.g>
              </g>

              {/* Kilau pertemuan di puncak atas saat kedua bingkai menyatu */}
              <motion.g
                transform="translate(200, 59)"
                initial={{ opacity: 0, scale: 0.2 }}
                animate={{ opacity: [0, 1, 0], scale: [0.3, 1.35, 0.2] }}
                transition={{ duration: 0.65, delay: 1.32, ease: 'easeOut' }}
              >
                <circle r="26" fill="url(#lekoyo-spark-glow)" />
                <path d={SPARKLE_STAR} fill="#FFFFFF" />
              </motion.g>

              {/* Monogram K & Ukiran Daun (Reveal dari kiri ke kanan) */}
              <g clipPath="url(#lekoyo-monogram-reveal)" filter="url(#lekoyo-gold-glow)">
                <use
                  href="#lekoyo-monogram-shape"
                  fill="url(#lekoyo-gold-fill)"
                  stroke="#FFF2BD"
                  strokeWidth="0.7"
                  strokeOpacity="0.45"
                />

                {/* Sapuan kilau metalik melintasi permukaan monogram */}
                <g mask="url(#lekoyo-monogram-mask)">
                  <motion.rect
                    y="110"
                    width="95"
                    height="190"
                    fill="url(#lekoyo-shimmer)"
                    transform="skewX(-22)"
                    initial={{ x: 80 }}
                    animate={{ x: 390 }}
                    transition={{ duration: 0.95, delay: 2.05, ease: [0.4, 0, 0.2, 1] }}
                  />
                  <motion.rect
                    y="110"
                    width="75"
                    height="190"
                    fill="url(#lekoyo-shimmer)"
                    transform="skewX(-22)"
                    initial={{ x: 80 }}
                    animate={{ x: 390 }}
                    transition={{ duration: 0.9, delay: 3.0, ease: [0.4, 0, 0.2, 1] }}
                  />
                </g>
              </g>

              {/* Kerlip Bintang 4 Sudut di sekitar bingkai */}
              {TWINKLE_STARS.map((star, idx) => (
                <g key={idx} transform={`translate(${star.x}, ${star.y})`}>
                  <motion.g
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{
                      opacity: [0, 1, 0.2, 0.95, 0],
                      scale: [0.2, star.size * 1.15, star.size * 0.6, star.size, 0],
                      rotate: [0, 12, 0],
                    }}
                    transition={{
                      duration: star.duration,
                      delay: star.delay,
                      ease: 'easeInOut',
                    }}
                  >
                    <circle r="18" fill="url(#lekoyo-spark-glow)" opacity="0.75" />
                    <path d={SPARKLE_STAR} fill="#FFFDF2" />
                  </motion.g>
                </g>
              ))}
            </svg>

            {/* Tipografi Nama Brand di bawah logo */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 2.1, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2 text-center"
            >
              <p className="font-heading text-xl font-bold tracking-[0.22em] text-[#F5D883] sm:text-2xl">
                MEUBLE LE&apos;KOYO
              </p>
              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.75, delay: 2.35, ease: 'easeOut' }}
                className="mx-auto my-2 h-[1px] w-36 origin-center"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(240,196,86,0.85), transparent)',
                }}
              />
              <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-[#D8C39E]/85 sm:text-xs">
                Galeri Furnitur Jati Asli Jambi
              </p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}