import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Copy, Package } from 'lucide-react';
import { formatRupiah } from '../../utils/format';

const EASE = [0.22, 1, 0.36, 1];

// Palet status selaras tema espresso-krem-jati.
const TONE = {
  wait: { pill: 'bg-[#F3E8D8] text-[#7A4B1E]', dot: 'bg-[#C69B3A]' },
  action: { pill: 'bg-[#F3E8D8] text-[#7A4B1E]', dot: 'bg-[#C69B3A]' },
  progress: { pill: 'bg-[#EFE8DF] text-[#4E3624]', dot: 'bg-[#6E3F22]' },
  done: { pill: 'bg-[#E8EFEA] text-[#35523D]', dot: 'bg-[#4A7255]' },
  cancel: { pill: 'bg-[#F4E4DF] text-[#7A2E22]', dot: 'bg-[#A8543F]' },
};

/** Pil status. `pulse`: denyut tipis beberapa kali saat status baru berubah sejak kunjungan terakhir. */
export function StatusPill({ label, tone = 'progress', pulse = false }) {
  const t = TONE[tone] || TONE.progress;
  const reduce = useReducedMotion();
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12.5px] font-medium ${t.pill}`}>
      <span className="relative grid size-1.5 place-items-center">
        {pulse && !reduce && (
          <motion.span
            aria-hidden="true"
            className={`absolute size-1.5 rounded-full ${t.dot}`}
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, 2.8], opacity: [0.55, 0] }}
            transition={{ duration: 1.5, repeat: 3, ease: 'easeOut', delay: 0.6 }}
          />
        )}
        <span className={`size-1.5 rounded-full ${t.dot}`} />
      </span>
      {label}
    </span>
  );
}

/** Kode pesanan tampil sebagai kode (huruf monospace dalam kotak), klik untuk menyalin. */
export function OrderCode({ code, copied = false, onCopy, small = false }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onCopy?.(code);
      }}
      title="Salin kode pesanan"
      aria-label={`Salin kode pesanan ${code}`}
      className={`group/code inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#DDD3C5] bg-[#FAF6F0] font-mono font-semibold uppercase tracking-[0.08em] text-[#1B130D] transition-colors duration-300 hover:border-[#C8B9A6] hover:bg-[#F3ECE2] ${
        small ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[12px]'
      }`}
    >
      {code}
      {copied ? (
        <Check size={small ? 11 : 13} className="text-[#4A7255]" aria-hidden="true" />
      ) : (
        <Copy size={small ? 11 : 13} className="text-[#1B130D]/35 transition-colors group-hover/code:text-[#1B130D]" aria-hidden="true" />
      )}
    </button>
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

/** Foto yang memudar masuk begitu selesai dimuat (tidak muncul tiba-tiba bila koneksi lambat). */
export function FadeImg({ src, alt, className = '' }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      ref={(el) => {
        if (el && el.complete && el.naturalWidth > 0 && !loaded) setLoaded(true);
      }}
      onLoad={() => setLoaded(true)}
      className={`${className} transition-opacity duration-700 ease-out ${loaded ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}

const shortDate = (v) => {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '';
};

/**
 * Progres bersegmen: satu bilah per tahap. Tahap yang sudah lewat terisi penuh (espresso),
 * tahap yang sedang berjalan terisi sebagian (cokelat jati), sisanya kosong. Label rata kiri di bawah bilahnya.
 * `current` = indeks tahap berjalan; steps.length = semua selesai; -1 = dibatalkan.
 */
export function OrderStepper({ steps, current }) {
  const reduce = useReducedMotion();
  const last = steps.length - 1;
  const cancelled = current < 0;
  const allDone = current > last;
  const cols = { gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` };
  const stateOf = (i) => ({
    done: !cancelled && (allDone || i < current),
    active: !cancelled && !allDone && i === current,
  });

  return (
    <div>
      <div className="grid gap-1.5" style={cols} aria-hidden="true">
        {steps.map((s, i) => {
          const { done, active } = stateOf(i);
          const fill = done ? 100 : active ? 42 : 0;
          return (
            <span key={s.label} className="relative h-[5px] overflow-hidden rounded-full bg-[#E9DFD1]">
              <motion.span
                className={`absolute inset-y-0 left-0 rounded-full ${active ? 'bg-[#6E3F22]' : 'bg-[#1B130D]'}`}
                initial={reduce ? false : { width: '0%' }}
                animate={{ width: `${fill}%` }}
                transition={{ duration: reduce ? 0 : 0.6, ease: EASE, delay: reduce ? 0 : 0.35 + i * 0.14 }}
              />
            </span>
          );
        })}
      </div>
      <ol className="mt-2.5 grid gap-1.5" style={cols} aria-label="Tahap pesanan">
        {steps.map((s, i) => {
          const { done, active } = stateOf(i);
          return (
            <li
              key={s.label}
              aria-current={active ? 'step' : undefined}
              className={`min-w-0 text-[12.5px] leading-tight sm:text-[13px] ${
                active ? 'font-semibold text-[#1B130D]' : done ? 'text-[#1B130D]/75' : 'text-[#1B130D]/35'
              }`}
            >
              <span className="block truncate">{s.label}</span>
              <span className="mt-0.5 block h-4 text-[11.5px] font-normal tabular-nums text-[#1B130D]/45">
                {(done || active) && s.date ? shortDate(s.date) : ''}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Cincin sisa hari pelunasan tunai (dari batas 7 hari). */
export function DeadlineRing({ daysLeft, total = 7 }) {
  const reduce = useReducedMotion();
  const frac = Math.max(0, Math.min(1, daysLeft / total));
  return (
    <svg width="42" height="42" viewBox="0 0 42 42" className="shrink-0" aria-hidden="true">
      <circle cx="21" cy="21" r="18" fill="none" stroke="#E4DACB" strokeWidth={2} />
      <motion.circle
        cx="21"
        cy="21"
        r="18"
        fill="none"
        stroke="#6E3F22"
        strokeWidth={2}
        strokeLinecap="round"
        transform="rotate(-90 21 21)"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: frac }}
        transition={{ duration: reduce ? 0 : 0.9, ease: EASE, delay: reduce ? 0 : 0.2 }}
      />
      <text x="21" y="25.5" textAnchor="middle" fontSize="13" fontWeight="600" fill="#1B130D" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {daysLeft}
      </text>
    </svg>
  );
}

/** Baris ringkas untuk pesanan yang sudah selesai / dibatalkan. */
export function CompactOrderRow({ order, thumb, payLabel, price, status, onOpen, copied = false, onCopy }) {
  return (
    <div className="flex items-center gap-4 border-b border-[#1B130D]/10 py-4 sm:gap-6">
      <OrderThumb src={thumb} alt={order.product} className="h-[3.25rem] w-[3.25rem]" />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <OrderCode code={order.orderCode || `#${order.id}`} copied={copied} onCopy={onCopy} small />
          <p className="min-w-0 truncate text-[15px] font-medium text-[#1B130D]">{order.product}</p>
        </div>
        <p className="mt-0.5 truncate text-[13px] text-[#1B130D]/60 sm:hidden">
          {payLabel}
          {price ? ` · ${formatRupiah(price)}` : ''}
        </p>
      </div>
      <p className="hidden shrink-0 text-[13px] text-[#1B130D]/60 md:block">{payLabel}</p>
      <p className="hidden w-32 shrink-0 text-right text-[15px] font-medium tabular-nums text-[#1B130D] sm:block">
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
