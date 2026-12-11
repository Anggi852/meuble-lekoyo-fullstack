import { useContext } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminSectionContext } from './sectionContext';

export const AddButton = ({ onClick, children }) => (
  <button onClick={onClick} className="btn-primary btn-shimmer !min-h-[44px] text-sm">
    <Plus size={17} className="text-gold-light" /> {children}
  </button>
);

export function RowActions({ onEdit, onDelete, name }) {
  return (
    <div className="flex gap-2">
      {onEdit && (
        <button
          onClick={onEdit}
          className="btn-soft !min-h-[40px] !px-3.5 !py-2 text-sm"
          aria-label={`Ubah ${name}`}
        >
          <Pencil size={15} /> Ubah
        </button>
      )}
      <button
        onClick={onDelete}
        className="btn !min-h-[40px] border border-red-200 !bg-red-50/90 !px-3.5 !py-2 text-sm text-red-700 hover:!bg-red-100"
        aria-label={`Hapus ${name}`}
      >
        <Trash2 size={15} /> Hapus
      </button>
    </div>
  );
}

export function PageHeader({ title, desc, action, kicker = 'Manajemen Galeri' }) {
  // Di dalam menu bertab (Ulasan & FAQ): nama menu jadi kicker dan tab tampil di bawah judul.
  const section = useContext(AdminSectionContext);
  const head = (
    <>
      <div>
        <span className="kicker">{section?.label || kicker}</span>
        <h1 className="font-heading mt-1 text-3xl font-bold text-espresso">{title}</h1>
        {desc && <p className="mt-1.5 max-w-2xl text-[15px] text-muted">{desc}</p>}
      </div>
      {action}
    </>
  );

  if (!section) {
    return (
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-gold/25 pb-5">
        {head}
      </div>
    );
  }

  return (
    <div className="mb-7 border-b border-gold/25">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4">{head}</div>
      <div role="tablist" aria-label={section.label} className="no-scrollbar -mb-px flex gap-1 overflow-x-auto">
        {section.tabs.map((t) => {
          const active = t.key === section.active;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => section.onSelect(t.key)}
              className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition sm:px-4 ${
                active ? 'border-espresso text-espresso' : 'border-transparent text-muted hover:text-espresso'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function StatCard({ icon: Icon, value, label, small = false, accent = false }) {
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border p-4 sm:p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift ${
        accent
          ? 'luxury-dark border-gold/45 text-cream shadow-lift'
          : 'border-line/90 bg-white/95 text-espresso shadow-soft hover:border-gold/55'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`grid h-11 w-11 place-items-center rounded-xl border ${
            accent
              ? 'border-gold/40 bg-gold/15 text-gold-light'
              : 'border-gold/25 bg-sand/80 text-teak transition group-hover:bg-espresso group-hover:text-gold-light'
          }`}
        >
          <Icon size={21} />
        </span>
      </div>
      <p
        className={`font-heading mt-4 break-words font-bold leading-tight ${
          small ? 'text-lg sm:text-2xl' : 'text-2xl sm:text-3xl'
        } ${accent ? 'text-gold-light' : 'text-espresso'}`}
      >
        {value}
      </p>
      <p className={`mt-1.5 text-sm font-medium ${accent ? 'text-cream/75' : 'text-muted'}`}>{label}</p>
    </div>
  );
}

export const confirmDelete = (label, fn) => {
  if (window.confirm(`Hapus "${label}"? Tindakan ini tidak bisa dibatalkan.`)) {
    fn();
    toast.success('Berhasil dihapus');
  }
};

// ---- Gaya flat bento (halaman Analitik) ----
export const BENTO_CARD = 'admin-rise rounded-2xl border border-[#E6DDD0] bg-white transition hover:border-[#D2C3AE]';

export function KpiCard({ icon: Icon, label, value, focus = false, index = 0 }) {
  if (focus) {
    return (
      <div
        style={{ '--i': index }}
        className="admin-rise admin-lift rounded-2xl border border-[#2E241B] bg-gradient-to-br from-[#18120E] to-[#261C14] p-5 text-[#FAF7F2]"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#B6A798]">{label}</p>
          {Icon && (
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/[0.06] text-[#E2B366]">
              <Icon size={17} strokeWidth={1.75} />
            </span>
          )}
        </div>
        <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      </div>
    );
  }
  return (
    <div style={{ '--i': index }} className={`${BENTO_CARD} admin-lift p-5`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#7D7166]">{label}</p>
        {Icon && (
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#F6F1E9] text-[#6B3F22]">
            <Icon size={17} strokeWidth={1.75} />
          </span>
        )}
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-[#1A1410]">{value}</p>
    </div>
  );
}

export function BentoEmpty({ children }) {
  return (
    <div className="mt-4 flex flex-col items-center justify-center gap-2 rounded-xl border border-[#EAE2D6] bg-[#FAF7F2] py-8 text-center">
      <span className="h-7 w-7 rounded-full border border-[#D9CDBC]" aria-hidden="true" />
      <p className="text-sm text-[#7D7166]">{children}</p>
    </div>
  );
}

export function BentoBars({ rows, empty, max: maxIn }) {
  if (!rows.length) return <BentoEmpty>{empty}</BentoEmpty>;
  const max = maxIn || Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="mt-5 space-y-4">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="truncate font-medium text-[#1A1410]">{r.label}</span>
            <span className="shrink-0 tabular-nums text-[#6E6258]">{r.text ?? r.value}</span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-[#EFE8DC]">
            <div
              className={`h-full rounded-full ${i % 2 ? 'bg-[#B8874D]' : 'bg-[#6B3F22]'}`}
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export const BENTO_BTN =
  'inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DFD5C7] bg-white px-3 text-sm font-medium text-[#1A1410] transition hover:bg-[#F5EFE6] disabled:opacity-60';
