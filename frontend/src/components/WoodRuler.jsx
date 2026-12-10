import { motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1];

// Garis ukur mistar: tick kecil tiap 7px, tick mayor tiap 35px.
const RULER = {
  background:
    'repeating-linear-gradient(90deg, rgba(27,19,13,.22) 0 1px, transparent 1px 7px) left bottom / 100% 45% no-repeat,' +
    ' repeating-linear-gradient(90deg, rgba(27,19,13,.3) 0 1px, transparent 1px 35px) left bottom / 100% 75% no-repeat, #ECE2D3',
};
const TOOL_MOTION = { pencil: 'lk-tool-pencil', hammer: 'lk-tool-hammer' };

/**
 * Meteran kayu ala tukang kayu: bilah berisi kayu jati berpernis yang memanjang sampai langkah berjalan,
 * dengan alat kerja di ujungnya. Penanda tiap langkah tepat di tengah kolom labelnya.
 * Gaya (kayu, denyut, gerak alat) ada di index.css: .lk-wood-fill, .lk-tool-head, .lk-tool-pencil, .lk-tool-hammer.
 *
 * items: [{ label, icon, motion?: 'pencil' | 'hammer', sub? }]
 * current: indeks langkah berjalan; items.length = semua selesai (ikon centang); -1 = dibatalkan.
 * onSelect(i): bila ada, label bisa diklik untuk pindah langkah.
 * ringColor: warna latar di belakang kepala alat (supaya terpisah rapi dari mistar).
 */
export default function WoodRuler({ items, current, onSelect, ringColor = '#FFFCF7', ariaLabel = 'Tahap' }) {
  const reduce = useReducedMotion();
  const last = items.length - 1;
  const cancelled = current < 0;
  const allDone = current > last;
  const activeIdx = cancelled ? -1 : Math.min(current, last);
  const at = cancelled ? 0 : (activeIdx / last) * 100;
  const active = activeIdx >= 0 ? items[activeIdx] : null;
  const Icon = allDone ? Check : active?.icon || Check;
  const motionClass = allDone ? '' : TOOL_MOTION[active?.motion] || '';
  const move = { duration: reduce ? 0 : 1.5, ease: EASE, delay: reduce ? 0 : 0.2 };
  const cols = { gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` };

  return (
    <div>
      <div className="relative" style={{ paddingInline: `${50 / items.length}%` }} aria-hidden="true">
        <div className="relative h-3 rounded-md" style={RULER}>
          <motion.div
            className="lk-wood-fill absolute inset-y-0 left-0 overflow-hidden rounded-md"
            initial={reduce ? false : { width: '0%' }}
            animate={{ width: `${at}%` }}
            transition={move}
          />
          {items.map((it, i) => (
            <span
              key={it.label}
              className={`absolute -top-1 -ml-px h-5 w-[2px] rounded-full transition-colors duration-500 ${
                !cancelled && i <= activeIdx ? 'bg-[#1B130D]' : 'bg-[#1B130D]/20'
              }`}
              style={{ left: `${(i / last) * 100}%` }}
            />
          ))}
          {!cancelled && (
            <motion.div
              className={`lk-tool-head absolute top-1/2 z-[2] -ml-[19px] -mt-[19px] grid size-[38px] place-items-center rounded-full bg-[#1B130D] text-[#FAF6F0] ${
                allDone ? 'is-done' : ''
              }`}
              style={{ boxShadow: `0 0 0 4px ${ringColor}, 0 8px 18px -8px rgba(27,19,13,0.6)` }}
              initial={reduce ? false : { left: '0%' }}
              animate={{ left: `${at}%` }}
              transition={move}
            >
              <Icon className={`size-[17px] ${motionClass}`} strokeWidth={2} />
            </motion.div>
          )}
        </div>
      </div>
      <ol className="mt-4 grid text-center" style={cols} aria-label={ariaLabel}>
        {items.map((it, i) => {
          const done = !cancelled && (allDone || i < activeIdx);
          const isActive = !cancelled && !allDone && i === activeIdx;
          const lastDone = allDone && i === last;
          const tone = isActive || lastDone ? 'font-semibold text-[#1B130D]' : done ? 'text-[#1B130D]' : 'text-[#1B130D]/40';
          const body = (
            <>
              <span className="block break-words leading-tight">{it.label}</span>
              {it.sub !== undefined && <span className="mt-0.5 block h-4 text-[11px] font-normal tabular-nums text-[#1B130D]/45">{it.sub}</span>}
            </>
          );
          return (
            <li key={it.label} aria-current={isActive ? 'step' : undefined} className={`min-w-0 px-1 text-[12px] sm:text-[13px] ${tone}`}>
              {onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(i)}
                  aria-label={`Langkah ${i + 1}: ${it.label}`}
                  className="w-full rounded-md px-0.5 py-0.5 transition-colors hover:text-[#1B130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E3F22]"
                >
                  {body}
                </button>
              ) : (
                body
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
