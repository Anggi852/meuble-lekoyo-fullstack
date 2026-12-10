import { motion } from 'framer-motion';
import { ArrowRight, Package } from 'lucide-react';
import { formatRupiah } from '../../utils/format';
import { ORDER_STEPS } from './orderSteps';

const STATUS_TONE = {
  'Menunggu Harga Owner': { dot: 'bg-amber-500', text: 'text-amber-800', label: 'Menunggu Harga' },
  'Harga Ditetapkan': { dot: 'bg-[#C69B3A]', text: 'text-[#6E3F22]', label: 'Harga Ditetapkan' },
  Diproses: { dot: 'bg-[#B5651D]', text: 'text-[#8A4A14]', label: 'Sedang Dikerjakan' },
  Selesai: { dot: 'bg-emerald-600', text: 'text-emerald-800', label: 'Selesai' },
  Dibatalkan: { dot: 'bg-red-500', text: 'text-red-700', label: 'Dibatalkan' },
};

export function StatusDot({ status }) {
  const t = STATUS_TONE[status] || { dot: 'bg-[#1B130D]/40', text: 'text-[#1B130D]/70', label: status };
  return (
    <span className={`inline-flex items-center gap-2 text-[13px] font-medium ${t.text}`}>
      <span className={`size-1.5 rounded-full ${t.dot}`} />
      {t.label}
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

/** Garis tahap: titik selesai terisi, tahap sekarang lebih besar, garis terisi sampai tahap sekarang. */
export function OrderStepper({ index, cancelled }) {
  const last = ORDER_STEPS.length - 1;
  const fill = cancelled ? 0 : index / last;
  return (
    <div className="relative" aria-label={`Tahap: ${ORDER_STEPS[index]}`}>
      <div className="absolute left-[12.5%] right-[12.5%] top-[7px] h-[2px] bg-[#1B130D]/12">
        <motion.div
          className="h-full origin-left bg-[#1B130D]"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: fill }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        />
      </div>
      <ol className="relative grid grid-cols-4">
        {ORDER_STEPS.map((label, i) => {
          const done = !cancelled && i <= index;
          const current = !cancelled && i === index && index < last;
          return (
            <li key={label} className="flex flex-col items-center gap-2 text-center">
              <span className="grid h-4 place-items-center">
                <span
                  className={`rounded-full transition-all ${
                    current
                      ? 'size-4 bg-[#1B130D] ring-4 ring-[#1B130D]/10'
                      : done
                        ? 'size-2.5 bg-[#1B130D]'
                        : 'size-2.5 bg-[#D9CFC2]'
                  }`}
                />
              </span>
              <span className={`text-[12px] leading-tight sm:text-[13px] ${done ? 'text-[#1B130D]' : 'text-[#1B130D]/45'}`}>
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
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
