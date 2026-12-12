import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Copy, Hammer, Package, Pencil, Truck, Wallet } from 'lucide-react';
import WoodRuler from '../WoodRuler';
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
const STEP_TOOL = {
  'Cek harga': { icon: Pencil, motion: 'pencil' },
  Dikerjakan: { icon: Hammer, motion: 'hammer' },
  Dikirim: { icon: Truck },
  Selesai: { icon: Check },
};

/**
 * Meteran tahap pesanan (pensil saat cek harga, dompet saat menunggu bayar, palu saat dikerjakan,
 * truk saat barang disiapkan / dikirim ke rumah, centang saat selesai), dengan tanggal di bawah tahap yang sudah tercatat.
 * `current` = indeks tahap berjalan; steps.length = semua selesai; -1 = dibatalkan.
 */
export function OrderStepper({ steps, current }) {
  const last = steps.length - 1;
  const items = steps.map((s, i) => {
    const reached = current >= 0 && (current > last || i <= current);
    // Diproses: palu bila barang sedang dibuat (custom); barang stok dompet saat menunggu lunas, kotak saat disiapkan.
    const tool =
      s.label === 'Diproses'
        ? s.making
          ? STEP_TOOL.Dikerjakan
          : { icon: s.paid ? Package : Wallet }
        : STEP_TOOL[s.label] || {};
    return { label: s.label, ...tool, sub: reached && s.date ? shortDate(s.date) : '' };
  });
  return <WoodRuler items={items} current={current} ariaLabel="Tahap pesanan" />;
}

/** Cincin sisa hari pelunasan (tunai 7 hari, atau tanggal lunas Tabung yang dipilih pembeli). */
export function DeadlineRing({ daysLeft, total = 7, overdue = false }) {
  const reduce = useReducedMotion();
  const frac = overdue ? 1 : Math.max(0, Math.min(1, daysLeft / Math.max(1, total)));
  return (
    <svg width="42" height="42" viewBox="0 0 42 42" className="shrink-0" aria-hidden="true">
      <circle cx="21" cy="21" r="18" fill="none" stroke="#E4DACB" strokeWidth={2} />
      <motion.circle
        cx="21"
        cy="21"
        r="18"
        fill="none"
        stroke={overdue ? '#B91C1C' : '#6E3F22'}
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
