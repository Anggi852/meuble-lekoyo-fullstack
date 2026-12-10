import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useCanHover } from './about/motionUtils';

// Video 5 detik proses merancang di halaman Custom (direkam dari halaman Custom asli).
const STUDIO_VIDEO = '/videos/rancang-custom.mp4';
const STUDIO_VIDEO_WEBM = '/videos/rancang-custom.webm';
const STUDIO_POSTER = '/videos/rancang-custom-poster.jpg';

// Teks muncul satu per satu dengan memudar (tanpa bergeser), seperti animasi "Fade" di PowerPoint:
// judul baris 1, judul baris 2, kalimat penjelas, lalu tombol.
const FADE_SECONDS = 0.7;
const STEP_SECONDS = 0.55;

function FadeLine({ order, as = 'span', className, children }) {
  const reduceMotion = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={reduceMotion ? false : { opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: FADE_SECONDS, delay: order * STEP_SECONDS, ease: 'easeOut' }}
    >
      {children}
    </Tag>
  );
}

const EASE_SOFT = [0.22, 1, 0.36, 1];
const EASE_IN_OUT = [0.65, 0, 0.35, 1];
const TILT_SPRING = { stiffness: 150, damping: 18, mass: 0.6 };

/**
 * Kartu video: terbuka dari tengah saat digulir masuk (sudut membulat, video sedikit "zoom out"),
 * lalu miring lembut mengikuti kursor dan sedikit terangkat saat disorot (khusus perangkat berkursor).
 */
function StudioVideoFrame({ children }) {
  const reduce = useReducedMotion();
  const canHover = useCanHover();
  const tilt = canHover && !reduce;
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-4, 4]), TILT_SPRING);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [3, -3]), TILT_SPRING);
  const glareX = useTransform(mx, [-0.5, 0.5], ['20%', '80%']);
  const glareY = useTransform(my, [-0.5, 0.5], ['20%', '80%']);
  const glare = useTransform([glareX, glareY], ([x, y]) => `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,0.22), transparent 55%)`);

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div className="[perspective:1400px]">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 56, scale: 0.94 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        whileHover={tilt ? { scale: 1.02, y: -6 } : undefined}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 1.3, ease: EASE_SOFT }}
        style={tilt ? { rotateX, rotateY, transformStyle: 'preserve-3d' } : undefined}
        onMouseMove={tilt ? onMove : undefined}
        onMouseLeave={tilt ? onLeave : undefined}
        className="group relative isolate aspect-video w-full transform-gpu overflow-hidden rounded-[1.25rem] bg-[#EFE9DF] shadow-[0_30px_60px_-28px_rgba(27,19,13,0.35),0_8px_20px_-12px_rgba(27,19,13,0.18)] ring-1 ring-[#1B130D]/[0.06] transition-shadow duration-500 sm:rounded-[1.75rem] [@media(hover:hover)]:hover:shadow-[0_45px_80px_-30px_rgba(27,19,13,0.45),0_12px_28px_-14px_rgba(27,19,13,0.22)]"
      >
        <motion.div
          className="absolute inset-0"
          initial={reduce ? false : { clipPath: 'inset(14% 10% 14% 10% round 2rem)', scale: 1.12 }}
          whileInView={{ clipPath: 'inset(0% 0% 0% 0% round 0rem)', scale: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 1.6, ease: EASE_IN_OUT, delay: 0.15 }}
        >
          {children}
        </motion.div>
        {/* Tepi dalam dilembutkan agar video menyatu dengan latar krem */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35),inset_0_0_40px_rgba(239,233,223,0.55)]"
        />
        {tilt && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            style={{ backgroundImage: glare }}
          />
        )}
      </motion.div>
    </div>
  );
}

/**
 * Ajakan ke Mode Custom di bawah katalog: teks di kiri, tempat video proses merancang di kanan.
 */
export default function CustomStudioBanner({ onStart }) {
  const videoRef = useRef(null);

  // Putar otomatis tanpa suara hanya saat terlihat di layar (React tidak selalu memasang atribut muted,
  // sehingga autoplay bisa ditolak browser; di sini dipastikan lewat kode).
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return undefined;
    v.muted = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <section className="mt-20 grid items-center gap-10 md:grid-cols-[1fr_1.1fr] md:gap-14">
      <div>
        <h2 className="font-heading text-[34px] font-medium leading-[1.1] tracking-tight text-[#141414] sm:text-[44px]">
          <FadeLine order={0} className="block">
            Belum ada
          </FadeLine>
          <FadeLine order={1} className="block">
            yang pas?
          </FadeLine>
        </h2>

        <FadeLine as="p" order={2} className="mt-4 block text-[15px] text-[#141414]/65 sm:text-[17px]">
          Atur model dan ukurannya, lihat bentuk 3D-nya.
        </FadeLine>

        <FadeLine as="div" order={3} className="mt-8 block">
          <button
            type="button"
            onClick={onStart}
            className="group relative inline-flex items-center gap-3 overflow-hidden bg-[#141414] px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E3F22]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 -translate-x-full bg-[#6E3F22] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 motion-reduce:transition-none"
            />
            <span className="relative">Mulai rancang</span>
            <ArrowRight size={14} className="relative transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </FadeLine>
      </div>

      <StudioVideoFrame>
        {STUDIO_VIDEO && (
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={STUDIO_POSTER}
            aria-label="Video proses merancang furnitur di Mode Custom"
            className="absolute inset-0 h-full w-full object-cover"
          >
            <source src={STUDIO_VIDEO_WEBM} type="video/webm" />
            <source src={STUDIO_VIDEO} type="video/mp4" />
          </video>
        )}
      </StudioVideoFrame>
    </section>
  );
}
