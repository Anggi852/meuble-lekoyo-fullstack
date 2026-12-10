import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Copy, Hammer, Package, Pencil, Truck, Wallet } from 'lucide-react';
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

// Alat di ujung meteran sesuai tahap yang sedang berjalan.
const STEP_TOOL = { 'Cek harga': Pencil, Lunas: Wallet, Dikerjakan: Hammer, Selesai: Truck };
const TOOL_MOTION = { 'Cek harga': 'lk-tool-pencil', Dikerjakan: 'lk-tool-hammer' };

// Garis ukur mistar: tick kecil tiap 7px, tick mayor tiap 35px.
const RULER = {
  background:
    'repeating-linear-gradient(90deg, rgba(27,19,13,.22) 0 1px, transparent 1px 7px) left bottom / 100% 45% no-repeat,' +
    ' repeating-linear-gradient(90deg, rgba(27,19,13,.3) 0 1px, transparent 1px 35px) left bottom / 100% 75% no-repeat, #ECE2D3',
};

/**
 * Meteran tahap ala tukang kayu: bilah berisi kayu jati berpernis yang memanjang sampai tahap berjalan,
 * dengan alat kerja di ujungnya (pensil saat cek harga, dompet saat menunggu bayar, palu saat dikerjakan,
 * truk saat barang disiapkan, centang saat selesai). Penanda tahap tepat di tengah kolom labelnya.
 * `current` = indeks tahap berjalan; steps.length = semua selesai; -1 = dibatalkan.
 */
export function OrderStepper({ steps, current }) {
  const reduce = useReducedMotion();
  const last = steps.length - 1;
  const cancelled = current < 0;
  const allDone = current > last;
  const activeIdx = cancelled ? -1 : Math.min(current, last);
  const at = cancelled ? 0 : (activeIdx / last) * 100;
  const activeLabel = activeIdx >= 0 ? steps[activeIdx].label : '';
  const Tool = allDone ? Check : STEP_TOOL[activeLabel] || Check;
  const motionClass = allDone ? '' : TOOL_MOTION[activeLabel] || '';
  const move = { duration: reduce ? 0 : 1.5, ease: EASE, delay: reduce ? 0 : 0.2 };

  return (
    <div>
      <div className="relative px-[12.5%]" aria-hidden="true">
        <div className="relative h-3 rounded-md" style={RULER}>
          <motion.div
            className="lk-wood-fill absolute inset-y-0 left-0 overflow-hidden rounded-md"
            initial={reduce ? false : { width: '0%' }}
            animate={{ width: `${at}%` }}
            transition={move}
          />
          {steps.map((s, i) => (
            <span
              key={s.label}
              className={`absolute -top-1 -ml-px h-5 w-[2px] rounded-full transition-colors duration-500 ${
                !cancelled && i <= activeIdx ? 'bg-[#1B130D]' : 'bg-[#1B130D]/20'
              }`}
              style={{ left: `${(i / last) * 100}%` }}
            />
          ))}
          {!cancelled && (
            <motion.div
              className={`lk-tool-head absolute top-1/2 z-[2] -ml-[19px] -mt-[19px] grid size-[38px] place-items-center rounded-full bg-[#1B130D] text-[#FAF6F0] shadow-[0_0_0_4px_#FFFCF7,0_8px_18px_-8px_rgba(27,19,13,0.6)] ${
                allDone ? 'is-done' : ''
              }`}
              initial={reduce ? false : { left: '0%' }}
              animate={{ left: `${at}%` }}
              transition={move}
            >
              <Tool className={`size-[17px] ${motionClass}`} strokeWidth={2} />
            </motion.div>
          )}
        </div>
      </div>
      <ol className="mt-4 grid grid-cols-4 text-center" aria-label="Tahap pesanan">
        {steps.map((s, i) => {
          const done = !cancelled && (allDone || i < activeIdx);
          const active = !cancelled && !allDone && i === activeIdx;
          const lastDone = allDone && i === last;
          return (
            <li
              key={s.label}
              aria-current={active ? 'step' : undefined}
              className={`min-w-0 truncate px-1 text-[12.5px] sm:text-[13px] ${
                active || lastDone ? 'font-semibold text-[#1B130D]' : done ? 'text-[#1B130D]' : 'text-[#1B130D]/40'
              }`}
            >
              {s.label}
              <span className="block h-4 text-[11px] font-normal tabular-nums text-[#1B130D]/45">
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
