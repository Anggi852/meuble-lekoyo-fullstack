import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowRight, Package } from 'lucide-react';
import { formatRupiah } from '../../utils/format';

const EASE = [0.22, 1, 0.36, 1];

const TONE = {
  wait: { pill: 'bg-amber-100/70 text-amber-900', dot: 'bg-amber-500' },
  action: { pill: 'bg-[#E9D3A8]/70 text-[#6E3F22]', dot: 'bg-[#B5651D]' },
  progress: { pill: 'bg-[#1B130D]/[0.07] text-[#1B130D]', dot: 'bg-[#6E3F22]' },
  done: { pill: 'bg-emerald-100/70 text-emerald-900', dot: 'bg-emerald-600' },
  cancel: { pill: 'bg-red-100/70 text-red-800', dot: 'bg-red-500' },
};

export function StatusPill({ label, tone = 'progress', pulse = false }) {
  const t = TONE[tone] || TONE.progress;
  const reduce = useReducedMotion();
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12.5px] font-medium ${t.pill}`}>
      <span className="relative grid size-1.5 place-items-center">
        {pulse && !reduce && (
          <motion.span
            className={`absolute size-1.5 rounded-full ${t.dot}`}
            animate={{ scale: [1, 2.6], opacity: [0.6, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
          />
        )}
        <span className={`size-1.5 rounded-full ${t.dot}`} />
      </span>
      {label}
    </span>
  );
}

// Dipakai baris ringkas (pesanan selesai / dibatalkan).
export function StatusDot({ status }) {
  const tone = status === 'Selesai' ? 'done' : status === 'Dibatalkan' ? 'cancel' : 'progress';
  return (
    <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#1B130D]/75">
      <span className={`size-1.5 rounded-full ${TONE[tone].dot}`} />
      {status}
    </span>
  );
}

export function OrderThumb({ src, alt, className = '' }) {
  return (
    <div className={`shrink-0 overflow-hidden rounded-xl bg-[#E8DFD2] ${className}`}>
      {src ? (
        <img src={src} alt={alt} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <div className="grid h-full w-full place-items-center text-[#6E3F22]/60">
          <Package size={22} strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
}

const shortDate = (v) => {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '';
};

/**
 * Garis tahap. Setiap tahap satu kolom sama lebar; garis penghubung dimulai tepat di tengah titik
 * dan berakhir di tengah titik berikutnya, jadi selalu lurus dan tersambung.
 * Animasi saat terlihat: titik muncul bergantian, garis terisi satu per satu, tahap aktif berdenyut halus.
 */
export function OrderStepper({ steps, current }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const play = inView || reduce;
  const STEP = reduce ? 0 : 0.38;
  const last = steps.length - 1;

  return (
    <ol ref={ref} className="flex w-full" aria-label="Tahap pesanan">
      {steps.map((s, i) => {
        const cancelled = current < 0;
        const done = !cancelled && i < current;
        const active = !cancelled && i === current;
        const lit = done || active;
        return (
          <li key={s.label} className="relative flex min-w-0 flex-1 flex-col items-center text-center" aria-current={active ? 'step' : undefined}>
            {i < last && (
              <span aria-hidden="true" className="absolute left-1/2 top-[7px] h-[2px] w-full rounded-full bg-[#1B130D]/12">
                <motion.span
                  className="block h-full origin-left rounded-full bg-[#1B130D]"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: play && !cancelled && i < current ? 1 : 0 }}
                  transition={{ duration: reduce ? 0 : 0.5, ease: EASE, delay: 0.15 + (i + 0.5) * STEP }}
                />
              </span>
            )}
            <span className="relative z-10 grid size-4 place-items-center">
              {active && !reduce && (
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[#1B130D]"
                  initial={{ opacity: 0 }}
                  animate={play ? { scale: [1, 2.3], opacity: [0.28, 0] } : {}}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut', delay: 0.4 + i * STEP }}
                />
              )}
              <motion.span
                className={`rounded-full ${
                  active
                    ? 'size-4 bg-[#1B130D] ring-[3px] ring-[#F2ECE3]'
                    : done
                      ? 'size-2.5 bg-[#1B130D]'
                      : 'size-2.5 bg-[#D9CFC2]'
                }`}
                initial={reduce ? false : { scale: 0 }}
                animate={{ scale: play ? 1 : 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 18, delay: 0.1 + i * STEP }}
              />
            </span>
            <motion.span
              className={`mt-2 block max-w-full truncate px-1 text-[12px] sm:text-[13px] ${
                active ? 'font-semibold text-[#1B130D]' : lit ? 'text-[#1B130D]' : 'text-[#1B130D]/45'
              }`}
              initial={reduce ? false : { opacity: 0, y: 4 }}
              animate={play ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.4, ease: EASE, delay: 0.15 + i * STEP }}
            >
              {s.label}
            </motion.span>
            <span className="h-4 text-[11px] text-[#1B130D]/45">{lit && s.date ? shortDate(s.date) : ''}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Baris ringkas untuk pesanan yang sudah selesai / dibatalkan. */
export function CompactOrderRow({ order, thumb, payLabel, price, status, onOpen }) {
  return (
    <div className="flex items-center gap-4 border-b border-[#1B130D]/10 py-4 sm:gap-6">
      <OrderThumb src={thumb} alt={order.product} className="h-[3.25rem] w-[3.25rem]" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium text-[#1B130D]">
          {order.orderCode || `#${order.id}`} · {order.product}
        </p>
        <p className="mt-0.5 truncate text-[13px] text-[#1B130D]/60 sm:hidden">
          {payLabel}
          {price ? ` · ${formatRupiah(price)}` : ''}
        </p>
      </div>
      <p className="hidden shrink-0 text-[13px] text-[#1B130D]/60 md:block">{payLabel}</p>
      <p className="hidden w-32 shrink-0 text-right text-[15px] font-medium text-[#1B130D] sm:block">
        {price ? formatRupiah(price) : '—'}
      </p>
      <div className="hidden w-28 shrink-0 lg:block">
        <StatusDot status={status} />
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="group inline-flex shrink-0 items-center gap-1.5 border-b border-[#1B130D] pb-0.5 text-[13px] font-medium text-[#1B130D]"
      >
        <span className="hidden sm:inline">Lihat Detail</span>
        <span className="sm:hidden">Detail</span>
        <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
      </button>
    </div>
  );
}
