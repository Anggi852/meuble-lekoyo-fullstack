import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Calculator, Check, Hammer, Inbox, Package, Truck, Wallet } from 'lucide-react';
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

// Ikon simpul aktif per tahap. "Selesai" yang masih berjalan (barang stok sedang disiapkan) = truk pengantaran.
const STEP_ICON = { Masuk: Inbox, 'Cek harga': Calculator, Lunas: Wallet, Dikerjakan: Hammer, Selesai: Truck };

// Garis ukur mistar kayu: tick kecil 4px, tick mayor 7px.
const TICKS = {
  backgroundImage:
    'repeating-linear-gradient(90deg, #1B130D 0 1px, transparent 1px 35px), repeating-linear-gradient(90deg, #1B130D 0 1px, transparent 1px 7px)',
  backgroundSize: '100% 7px, 100% 4px',
  backgroundRepeat: 'no-repeat',
};

/**
 * Meteran tahap ala mistar tukang kayu. Simpul ada tepat di tengah kolom label (track mulai 12,5% dan
 * berakhir 87,5% dari lebar), jadi titik, garis, dan label selalu sejajar.
 * Tahap yang sudah lewat = titik espresso kecil; tahap aktif = lingkaran berikon.
 * `current` = indeks tahap berjalan; steps.length = semua selesai; -1 = dibatalkan.
 */
export function OrderStepper({ steps, current }) {
  const reduce = useReducedMotion();
  const last = steps.length - 1;
  const cancelled = current < 0;
  const allDone = current > last;
  const activeIdx = cancelled ? -1 : Math.min(current, last);
  const fillPct = cancelled ? 0 : (activeIdx / last) * 100;

  return (
    <div>
      <div className="relative mx-[12.5%] h-8" aria-hidden="true">
        <span className="absolute inset-x-0 top-[calc(50%-1px)] h-[2px] rounded-full bg-[#E4DACB]" />
        <span className="absolute inset-x-0 top-[calc(50%+4px)] h-[7px] opacity-30" style={TICKS} />
        <motion.span
          className="absolute left-0 top-[calc(50%-1px)] h-[2px] rounded-full bg-[#1B130D]"
          initial={reduce ? false : { width: '0%' }}
          animate={{ width: `${fillPct}%` }}
          transition={{ duration: reduce ? 0 : 0.65, ease: EASE, delay: reduce ? 0 : 0.15 }}
        />
        {steps.map((s, i) => {
          const done = !cancelled && i < activeIdx;
          const active = !cancelled && i === activeIdx;
          const Icon = allDone ? Check : STEP_ICON[s.label] || Check;
          return (
            <span
              key={s.label}
              className="absolute top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center"
              style={{ left: `${(i / last) * 100}%` }}
            >
              {active ? (
                <motion.span
                  key={`${s.label}-${allDone ? 'done' : 'on'}`}
                  className="grid size-8 place-items-center rounded-full bg-[#1B130D] text-[#FAF6F0] ring-4 ring-[#C69B3A]/20"
                  initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 22, delay: reduce ? 0 : 0.55 }}
                >
                  <Icon className="size-3.5" strokeWidth={2.2} />
                </motion.span>
              ) : (
                <span className={`size-2.5 rounded-full transition-colors duration-500 ${done ? 'bg-[#1B130D]' : 'bg-[#D9CFC2]'}`} />
              )}
            </span>
          );
        })}
      </div>
      <ol className="mt-1.5 grid grid-cols-4 text-center" aria-label="Tahap pesanan">
        {steps.map((s, i) => {
          const done = !cancelled && i < activeIdx;
          const active = !cancelled && i === activeIdx;
          return (
            <li
              key={s.label}
              aria-current={active && !allDone ? 'step' : undefined}
              className={`min-w-0 truncate px-1 text-[12px] sm:text-[13px] ${
                active ? 'font-semibold text-[#1B130D]' : done ? 'text-[#1B130D]' : 'text-[#1B130D]/40'
              }`}
            >
              {s.label}
              <span className="block h-4 text-[11px] font-normal text-[#1B130D]/45">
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
