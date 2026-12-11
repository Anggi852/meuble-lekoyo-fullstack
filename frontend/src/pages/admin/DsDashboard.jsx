import { useEffect, useMemo, useState } from 'react';
import { Download, ExternalLink, RotateCcw } from 'lucide-react';
import { BENTO_BTN, BENTO_CARD } from '../../components/admin/ui';

// Dasbor "versi kita": isi & rumus sama dengan dasbor Streamlit tim Data Science
// (repo meubel-le-koyo/Data-Science-Meubel-Le-Koyo, dashboard/dashboard.py), hanya desainnya yang berbeda.
// Datanya diambil langsung dari main_data.csv di repo tersebut, jadi ikut berubah bila tim DS memperbaruinya.
const DS_DATA_URL =
  'https://raw.githubusercontent.com/meubel-le-koyo/Data-Science-Meubel-Le-Koyo/HEAD/dashboard/main_data.csv';

const REQUIRED_COLUMNS = [
  'id_transaksi',
  'tanggal',
  'kategori_produk',
  'nama_produk',
  'bahan_kayu',
  'sistem_konstruksi',
  'jumlah_unit',
  'harga_satuan',
  'total_transaksi',
  'metode_pembayaran',
  'lokasi_pengiriman',
  'kanal_penjualan',
];

const C = {
  primary: '#6B3F22',
  soft: '#C3A07E',
  secondary: '#2D6A4F',
  accent: '#B8874D',
  slate: '#4A5568',
  text: '#1A1410',
  muted: '#7D7166',
  grid: '#EFE8DC',
};
const PAYMENT_COLORS = { 'Tunai / Transfer Bank': C.primary, 'Sistem Tabung': C.secondary };
const FALLBACK = [C.accent, C.slate, C.soft];
const REGION = [C.primary, C.accent, C.secondary, C.slate];

// ---------- data ----------
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [head = [], ...body] = rows.filter((r) => r.some((v) => v !== ''));
  const cols = head.map((h) => h.trim());
  return body.map((r) => Object.fromEntries(cols.map((c, i) => [c, r[i] ?? ''])));
}

function prepare(records) {
  return records
    .map((r) => {
      const d = new Date(`${String(r.tanggal).slice(0, 10)}T00:00:00`);
      if (Number.isNaN(d.getTime())) return null;
      const num = (v) => Number(v) || 0;
      return {
        ...r,
        date: d,
        day: String(r.tanggal).slice(0, 10),
        month: String(r.tanggal).slice(0, 7),
        jumlah_unit: num(r.jumlah_unit),
        harga_satuan: num(r.harga_satuan),
        total_transaksi: num(r.total_transaksi),
      };
    })
    .filter(Boolean);
}

let cache = null;
function useDsData() {
  const [state, setState] = useState(() => (cache ? { status: 'ready', rows: cache } : { status: 'loading', rows: [] }));
  useEffect(() => {
    if (cache) return undefined;
    let alive = true;
    fetch(DS_DATA_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        cache = prepare(parseCsv(text));
        if (alive) setState({ status: 'ready', rows: cache });
      })
      .catch((err) => alive && setState({ status: 'error', rows: [], error: String(err.message || err) }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

// ---------- format ----------
const fmtRp = (v) => `Rp ${Math.round(v).toLocaleString('id-ID')}`;
const fmtJt = (millions, d = 1) =>
  `Rp ${millions.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })} Jt`;
const fmtPct = (v) => `${v.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
const fmtDay = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort((a, b) => a.localeCompare(b));
const groupSum = (rows, key, val) => {
  const m = new Map();
  rows.forEach((r) => m.set(r[key], (m.get(r[key]) || 0) + val(r)));
  return m;
};

// ---------- small UI ----------
function Card({ title, caption, children, className = '' }) {
  return (
    <section className={`${BENTO_CARD} p-5 ${className}`}>
      <h3 className="text-base font-semibold tracking-tight text-[#1A1410]">{title}</h3>
      {caption && <p className="mt-0.5 text-sm text-[#7D7166]">{caption}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Insight({ title, children, green = false }) {
  return (
    <div
      className={`rounded-xl border border-[#EAE2D6] bg-[#FAF7F2] px-4 py-3 ${
        green ? 'border-l-4 border-l-[#2D6A4F]' : 'border-l-4 border-l-[#6B3F22]'
      }`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#574C43]">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-[#1A1410]">{children}</p>
    </div>
  );
}

function Kpi({ label, value, sub, focus = false, index = 0 }) {
  return (
    <div
      style={{ '--i': index }}
      className={
        focus
          ? 'admin-rise admin-lift rounded-2xl border border-[#2E241B] bg-gradient-to-br from-[#18120E] to-[#261C14] p-5 text-[#FAF7F2]'
          : `${BENTO_CARD} admin-lift p-5`
      }
    >
      <p className={`text-[11px] font-medium uppercase tracking-wider ${focus ? 'text-[#B6A798]' : 'text-[#7D7166]'}`}>{label}</p>
      <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${focus ? '' : 'text-[#1A1410]'}`}>{value}</p>
      <p className={`mt-1 text-xs ${focus ? 'text-[#B6A798]' : 'text-[#7D7166]'}`}>{sub}</p>
    </div>
  );
}

function Legend({ items }) {
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
      {items.map(([label, color]) => (
        <span key={label} className="inline-flex items-center gap-1.5 text-xs text-[#574C43]">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
          {label}
        </span>
      ))}
    </div>
  );
}

// ---------- charts ----------
function CategoryBars({ rows }) {
  const max = Math.max(...rows.map((r) => r.omzet), 1);
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={r.kategori} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr]">
          <span className="truncate text-right text-[#1A1410]" title={r.kategori}>
            {r.kategori}
          </span>
          <div className="flex items-center gap-2">
            <div className="h-5 rounded-md" style={{ width: `${(r.omzet / max) * 78}%`, background: i === 0 ? C.primary : C.soft }} />
            <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-[#1A1410]">{fmtJt(r.omzet / 1e6)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Donut({ data, total }) {
  const R = 52;
  const L = 2 * Math.PI * R;
  const arcs = data.reduce((acc, [label, count, color]) => {
    const start = acc.length ? acc[acc.length - 1].start + acc[acc.length - 1].len : 0;
    return [...acc, { label, color, start, len: (count / Math.max(total, 1)) * L }];
  }, []);
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 140 140" className="h-44 w-44" role="img" aria-label="Proporsi metode pembayaran">
        <g transform="rotate(-90 70 70)">
          {arcs.map(({ label, color, start, len }) => (
            <circle
              key={label}
              cx="70"
              cy="70"
              r={R}
              fill="none"
              stroke={color}
              strokeWidth="22"
              strokeDasharray={`${Math.max(len - 1.5, 0)} ${L}`}
              strokeDashoffset={-start}
            />
          ))}
        </g>
        <text x="70" y="68" textAnchor="middle" className="fill-[#1A1410] text-[20px] font-semibold">
          {total}
        </text>
        <text x="70" y="86" textAnchor="middle" className="fill-[#7D7166] text-[10px]">
          Transaksi
        </text>
      </svg>
      <ul className="mt-2 w-full space-y-1.5">
        {data.map(([label, count, color]) => (
          <li key={label} className="flex items-center justify-between gap-3 text-sm">
            <span className="inline-flex items-center gap-2 text-[#1A1410]">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
              {label}
            </span>
            <span className="tabular-nums text-[#574C43]">
              {count} · {fmtPct((count / Math.max(total, 1)) * 100)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MonthlyLines({ months, series }) {
  const W = 640;
  const H = 240;
  const P = { l: 34, r: 12, t: 12, b: 44 };
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const x = (i) => P.l + (months.length <= 1 ? 0 : (i * (W - P.l - P.r)) / (months.length - 1));
  const y = (v) => H - P.b - (v / max) * (H - P.t - P.b);
  const ticks = [0, Math.ceil(max / 2), max];
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Tren bulanan metode pembayaran">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke={C.grid} strokeDasharray="4 4" />
            <text x={P.l - 6} y={y(t) + 3} textAnchor="end" className="fill-[#7D7166] text-[10px]">
              {t}
            </text>
          </g>
        ))}
        {series.map((s) => {
          const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
          return (
            <g key={s.label}>
              <polygon points={`${x(0)},${y(0)} ${pts} ${x(s.values.length - 1)},${y(0)}`} fill={s.color} opacity="0.07" />
              <polyline points={pts} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" />
              {s.values.map((v, i) => (
                <circle key={months[i]} cx={x(i)} cy={y(v)} r="3" fill={s.color} />
              ))}
            </g>
          );
        })}
        {months.map((m, i) => (
          <text
            key={m}
            x={x(i)}
            y={H - P.b + 14}
            textAnchor="end"
            transform={`rotate(-35 ${x(i)} ${H - P.b + 14})`}
            className="fill-[#7D7166] text-[9px]"
          >
            {m}
          </text>
        ))}
      </svg>
      <Legend items={series.map((s) => [s.label, s.color])} />
    </div>
  );
}

function ColumnBars({ rows }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="flex h-56 items-end justify-around gap-6 border-b border-[#EFE8DC] px-2">
      {rows.map((r, i) => (
        <div key={r.label} className="flex h-full w-full max-w-[120px] flex-col items-center justify-end">
          <span className="mb-1.5 text-xs font-semibold tabular-nums text-[#1A1410]">{fmtJt(r.value / 1e6, 2)}</span>
          <div className="w-full rounded-t-lg" style={{ height: `${(r.value / max) * 78}%`, background: REGION[i % REGION.length] }} />
          <span className="mt-2 text-center text-xs text-[#574C43]">{r.label}</span>
        </div>
      ))}
    </div>
  );
}

function StackedRows({ rows, keys }) {
  const colors = [C.primary, C.accent, C.secondary, C.slate];
  return (
    <div>
      <ul className="space-y-4">
        {rows.map((r) => (
          <li key={r.label}>
            <p className="mb-1.5 text-sm text-[#1A1410]">{r.label}</p>
            <div className="flex h-7 overflow-hidden rounded-lg">
              {keys.map((k, i) =>
                r.pct[k] > 0 ? (
                  <div
                    key={k}
                    className="grid place-items-center text-[11px] font-semibold text-white"
                    style={{ width: `${r.pct[k]}%`, background: colors[i % colors.length] }}
                    title={`${k}: ${fmtPct(r.pct[k])}`}
                  >
                    {r.pct[k] >= 12 ? `${Math.round(r.pct[k])}%` : ''}
                  </div>
                ) : null,
              )}
            </div>
          </li>
        ))}
      </ul>
      <Legend items={keys.map((k, i) => [k, colors[i % colors.length]])} />
    </div>
  );
}

// ---------- page ----------
const TABS = ['Kategori & Produk', 'Tunai vs Sistem Tabung', 'Pembeli Luar Daerah', 'Data Transaksi'];

export default function DsDashboard({ streamlitUrl }) {
  const { status, rows, error } = useDsData();
  const [tab, setTab] = useState(TABS[0]);
  // null = memakai nilai bawaan dari data (seperti Reset Filter di Streamlit)
  const [startDay, setStartDay] = useState(null);
  const [endDay, setEndDay] = useState(null);
  const [loc, setLoc] = useState('Semua Wilayah');
  const [pay, setPay] = useState('Semua Metode');
  const [cats, setCats] = useState(null);

  const opts = useMemo(() => {
    const days = rows.map((r) => r.day).sort();
    return {
      minDay: days[0],
      maxDay: days[days.length - 1],
      locations: uniq(rows.map((r) => r.lokasi_pengiriman)),
      payments: uniq(rows.map((r) => r.metode_pembayaran)),
      categories: uniq(rows.map((r) => r.kategori_produk)),
    };
  }, [rows]);

  const start = startDay || opts.minDay;
  const end = endDay || opts.maxDay;
  const activeCats = cats || opts.categories;

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.day >= start &&
          r.day <= end &&
          (loc === 'Semua Wilayah' || r.lokasi_pengiriman === loc) &&
          (pay === 'Semua Metode' || r.metode_pembayaran === pay) &&
          activeCats.includes(r.kategori_produk),
      ),
    [rows, start, end, loc, pay, activeCats],
  );

  const resetFilters = () => {
    setStartDay(null);
    setEndDay(null);
    setLoc('Semua Wilayah');
    setPay('Semua Metode');
    setCats(null);
  };
  const toggleCat = (c) => {
    const next = activeCats.includes(c) ? activeCats.filter((x) => x !== c) : [...activeCats, c];
    setCats(next);
  };

  const m = useMemo(() => {
    const totalOmzet = filtered.reduce((a, r) => a + r.total_transaksi, 0);
    const totalUnit = filtered.reduce((a, r) => a + r.jumlah_unit, 0);
    const totalTrx = filtered.length;
    const aov = totalTrx ? totalOmzet / totalTrx : 0;
    const luar = filtered.filter((r) => r.lokasi_pengiriman === 'Luar Kota Jambi');
    const pctLuar = totalTrx ? (luar.length / totalTrx) * 100 : 0;
    const tabung = filtered.filter((r) => r.metode_pembayaran === 'Sistem Tabung').length;
    const pctTabung = totalTrx ? (tabung / totalTrx) * 100 : 0;

    const catOmzet = groupSum(filtered, 'kategori_produk', (r) => r.total_transaksi);
    const catUnit = groupSum(filtered, 'kategori_produk', (r) => r.jumlah_unit);
    const catRows = [...catOmzet.entries()]
      .map(([kategori, omzet]) => ({ kategori, omzet, unit: catUnit.get(kategori) || 0 }))
      .sort((a, b) => b.omzet - a.omzet);

    const prod = new Map();
    filtered.forEach((r) => {
      const k = `${r.nama_produk}||${r.kategori_produk}`;
      const p = prod.get(k) || { nama: r.nama_produk, kategori: r.kategori_produk, omzet: 0, unit: 0 };
      p.omzet += r.total_transaksi;
      p.unit += r.jumlah_unit;
      prod.set(k, p);
    });
    const topProd = [...prod.values()].sort((a, b) => b.omzet - a.omzet).slice(0, 5);

    const payCounts = [...groupSum(filtered, 'metode_pembayaran', () => 1).entries()].sort((a, b) => b[1] - a[1]);
    const payData = payCounts.map(([label, count], i) => [label, count, PAYMENT_COLORS[label] || FALLBACK[i % FALLBACK.length]]);
    const months = uniq(filtered.map((r) => r.month));
    const series = payCounts
      .map(([label]) => label)
      .sort()
      .map((label, i) => ({
        label,
        color: PAYMENT_COLORS[label] || FALLBACK[i % FALLBACK.length],
        values: months.map((mo) => filtered.filter((r) => r.month === mo && r.metode_pembayaran === label).length),
      }));

    const locs = uniq(filtered.map((r) => r.lokasi_pengiriman));
    const aovRows = locs.map((l) => {
      const rs = filtered.filter((r) => r.lokasi_pengiriman === l);
      return { label: l, value: rs.reduce((a, r) => a + r.total_transaksi, 0) / rs.length };
    });
    const sysKeys = uniq(filtered.map((r) => r.sistem_konstruksi));
    const sysRows = locs.map((l) => {
      const rs = filtered.filter((r) => r.lokasi_pengiriman === l);
      return {
        label: l,
        pct: Object.fromEntries(sysKeys.map((k) => [k, (rs.filter((r) => r.sistem_konstruksi === k).length / rs.length) * 100])),
      };
    });
    const isKd = (r) => /knock-down/i.test(r.sistem_konstruksi || '');
    const aovLuar = luar.length ? luar.reduce((a, r) => a + r.total_transaksi, 0) / luar.length : 0;
    const kdLuar = luar.length ? (luar.filter(isKd).length / luar.length) * 100 : 0;
    const kdAll = totalTrx ? (filtered.filter(isKd).length / totalTrx) * 100 : 0;

    return {
      totalOmzet, totalUnit, totalTrx, aov, luar: luar.length, pctLuar, tabung, pctTabung,
      catRows, topProd, payData, months, series, aovRows, sysKeys, sysRows, aovLuar, kdLuar, kdAll,
    };
  }, [filtered]);

  const downloadCsv = () => {
    const esc = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
    const lines = [REQUIRED_COLUMNS.join(','), ...filtered.map((r) => REQUIRED_COLUMNS.map((c) => esc(c === 'tanggal' ? r.day : r[c])).join(','))];
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transaksi_meubel_lekoyo_filtered.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (status === 'loading') {
    return <div className={`${BENTO_CARD} p-10 text-center text-sm text-[#7D7166]`}>Memuat data dari repo tim Data Science…</div>;
  }
  if (status === 'error') {
    return (
      <div className={`${BENTO_CARD} p-10 text-center`}>
        <p className="font-semibold text-[#1A1410]">Data dasbor belum bisa dimuat</p>
        <p className="mt-1 text-sm text-[#7D7166]">{error}. Coba muat ulang, atau buka versi Streamlit asli.</p>
        {streamlitUrl && (
          <a href={streamlitUrl} target="_blank" rel="noreferrer" className={`${BENTO_BTN} mt-4`}>
            Buka Streamlit <ExternalLink size={13} />
          </a>
        )}
      </div>
    );
  }

  const field = 'h-10 w-full rounded-lg border border-[#DFD5C7] bg-white px-3 text-sm text-[#1A1410] focus:border-[#6B3F22] focus:outline-none';
  const top = m.catRows[0];
  const second = m.catRows[1];
  const share = (v) => (m.totalOmzet ? (v / m.totalOmzet) * 100 : 0);
  const maxProd = Math.max(...m.topProd.map((p) => p.omzet), 1);

  return (
    <div className="space-y-5">
      {/* Kepala: judul, sumber (penanda hubungan dengan Streamlit), periode */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[#1A1410]">Dasbor Analitik Bisnis &amp; Penjualan</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-[#6B3F22] px-2.5 py-1 font-semibold text-white">Dataset Simulasi</span>
            <span className="rounded-full border border-[#E6DDD0] bg-white px-2.5 py-1 tabular-nums text-[#574C43]">
              Periode: {fmtDay(start)} – {fmtDay(end)}
            </span>
            <span className="rounded-full border border-[#E6DDD0] bg-white px-2.5 py-1 tabular-nums text-[#574C43]">
              Menampilkan {m.totalTrx} dari {rows.length} transaksi
            </span>
          </div>
        </div>
        <a
          href={streamlitUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[#E6DDD0] bg-white py-1 pl-1 pr-3 text-xs text-[#574C43] transition hover:border-[#D2C3AE]"
          title="Data & rumus mengikuti dasbor Streamlit tim Data Science"
        >
          <span className="grid h-6 w-6 place-items-center rounded-full bg-[#FF4B4B] text-[10px] font-bold text-white">S</span>
          Sumber: Streamlit tim Data Science · main_data.csv
          <ExternalLink size={12} />
        </a>
      </div>

      {/* Filter (sama dengan panel kiri Streamlit) */}
      <div className={`${BENTO_CARD} grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:items-end`}>
        <label className="text-xs font-medium text-[#574C43]">
          Dari tanggal
          <input type="date" className={`${field} mt-1`} min={opts.minDay} max={end} value={start} onChange={(e) => setStartDay(e.target.value || null)} />
        </label>
        <label className="text-xs font-medium text-[#574C43]">
          Sampai tanggal
          <input type="date" className={`${field} mt-1`} min={start} max={opts.maxDay} value={end} onChange={(e) => setEndDay(e.target.value || null)} />
        </label>
        <label className="text-xs font-medium text-[#574C43]">
          Wilayah pengiriman
          <select className={`${field} mt-1`} value={loc} onChange={(e) => setLoc(e.target.value)}>
            {['Semua Wilayah', ...opts.locations].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-[#574C43]">
          Metode pembayaran
          <select className={`${field} mt-1`} value={pay} onChange={(e) => setPay(e.target.value)}>
            {['Semua Metode', ...opts.payments].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={resetFilters} className={`${BENTO_BTN} h-10 justify-center`}>
          <RotateCcw size={14} /> Reset filter
        </button>
        <div className="sm:col-span-2 lg:col-span-5">
          <p className="mb-1.5 text-xs font-medium text-[#574C43]">Kategori produk</p>
          <div className="flex flex-wrap gap-1.5">
            {opts.categories.map((c) => {
              const on = activeCats.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleCat(c)}
                  aria-pressed={on}
                  className={`rounded-full border px-3 py-1 text-xs transition ${
                    on ? 'border-[#6B3F22] bg-[#6B3F22] text-white' : 'border-[#DFD5C7] bg-white text-[#7D7166] hover:border-[#D2C3AE]'
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {m.totalTrx === 0 ? (
        <div className={`${BENTO_CARD} p-10 text-center text-sm text-[#7D7166]`}>
          Tidak ada transaksi yang sesuai dengan kombinasi filter saat ini. Klik Reset filter.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi focus index={0} label="Total Omzet" value={fmtRp(m.totalOmzet)} sub={`${activeCats.length} kategori aktif`} />
            <Kpi index={1} label="Unit Terjual" value={`${m.totalUnit.toLocaleString('id-ID')} unit`} sub={`${m.totalTrx} transaksi`} />
            <Kpi index={2} label="Rata-rata Order (AOV)" value={fmtRp(m.aov)} sub={`Sistem Tabung ${fmtPct(m.pctTabung)}`} />
            <Kpi index={3} label="Pembeli Luar Jambi" value={fmtPct(m.pctLuar)} sub={`${m.luar} pesanan`} />
          </div>

          {/* Tab analitik */}
          <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-[#E6DDD0]">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                  tab === t ? 'border-[#1A1410] text-[#1A1410]' : 'border-transparent text-[#7D7166] hover:text-[#1A1410]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === TABS[0] && (
            <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
              <Card title="Kontribusi Omzet per Kategori Produk" caption="Perbandingan total nilai transaksi (dalam jutaan rupiah) berdasarkan filter aktif.">
                <CategoryBars rows={m.catRows} />
              </Card>
              <Card title="Top 5 Produk Berdasarkan Omzet" caption="Produk dengan kontribusi pendapatan tertinggi pada periode terpilih.">
                <ul className="divide-y divide-[#EFE8DC]">
                  {m.topProd.map((p) => (
                    <li key={`${p.nama}-${p.kategori}`} className="py-2.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="truncate text-sm font-medium text-[#1A1410]" title={p.nama}>{p.nama}</p>
                        <span className="shrink-0 text-xs tabular-nums text-[#574C43]">{p.unit} unit</span>
                      </div>
                      <p className="text-xs text-[#7D7166]">{p.kategori}</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 rounded-full bg-[#EFE8DC]">
                          <div className="h-full rounded-full bg-[#6B3F22]" style={{ width: `${(p.omzet / maxProd) * 100}%` }} />
                        </div>
                        <span className="text-xs font-semibold tabular-nums text-[#1A1410]">{fmtRp(p.omzet)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-4">
                  <Insight title="Ringkasan Kategori">
                    {second ? (
                      <>
                        Kategori <strong>{top.kategori}</strong> ({fmtPct(share(top.omzet))} omzet) dan <strong>{second.kategori}</strong> ({fmtPct(share(second.omzet))} omzet) menjadi penggerak utama pendapatan, dengan produk penyumbang tertinggi <strong>{m.topProd[0]?.nama}</strong>.
                      </>
                    ) : (
                      <>
                        Kategori <strong>{top.kategori}</strong> mencatatkan omzet sebesar <strong>{fmtRp(top.omzet)}</strong> ({top.unit} unit) dengan produk unggulan <strong>{m.topProd[0]?.nama}</strong>.
                      </>
                    )}
                  </Insight>
                </div>
              </Card>
            </div>
          )}

          {tab === TABS[1] && (
            <div className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
                <Card title="Proporsi Metode Pembayaran" caption="Perbandingan jumlah transaksi tunai dan cicilan Sistem Tabung.">
                  <Donut data={m.payData} total={m.totalTrx} />
                </Card>
                <Card title="Tren Bulanan Metode Pembayaran" caption="Pergerakan volume pesanan per bulan untuk memantau beban antrean tabungan.">
                  <MonthlyLines months={m.months} series={m.series} />
                </Card>
              </div>
              <Insight green title="Rekomendasi Manajemen Arus Kas">
                Sebanyak <strong>{fmtPct(m.pctTabung)} ({m.tabung} transaksi)</strong> pada filter aktif menggunakan skema <strong>Sistem Tabung</strong> tanpa bunga. Untuk menjaga kelancaran modal kerja bahan baku dan mencegah penumpukan barang setengah jadi di bengkel, kuota ideal yang disarankan adalah maksimal <strong>5–7 pesanan tabungan aktif bersamaan per bulan</strong>.
              </Insight>
            </div>
          )}

          {tab === TABS[2] && (
            <div className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-2">
                <Card title="Rata-rata Nilai Order (AOV) per Wilayah" caption="Perbandingan daya beli rata-rata antara pelanggan dalam kota dan luar daerah.">
                  <ColumnBars rows={m.aovRows} />
                </Card>
                <Card title="Preferensi Sistem Konstruksi per Wilayah" caption="Proporsi pemilihan konstruksi bongkar pasang (Knock-Down) vs permanen.">
                  <StackedRows rows={m.sysRows} keys={m.sysKeys} />
                </Card>
              </div>
              {m.luar > 0 ? (
                <Insight title="Profil Pembeli Luar Daerah">
                  Pelanggan dari <strong>Luar Kota Jambi</strong> mencakup <strong>{fmtPct(m.pctLuar)} ({m.luar} pesanan)</strong> dengan rata-rata nilai belanja <strong>{fmtJt(m.aovLuar / 1e6, 2)}</strong>. Sebanyak <strong>{fmtPct(m.kdLuar)}</strong> di antaranya memilih sistem konstruksi <strong>Knock-Down</strong> agar pengiriman lintas daerah lebih ringkas di ekspedisi dan mudah dirakit di lokasi tujuan.
                </Insight>
              ) : (
                <Insight title="Profil Wilayah Terfilter">
                  Pada filter wilayah aktif ({m.totalTrx} pesanan), rata-rata nilai order tercatat sebesar <strong>{fmtRp(m.aov)}</strong> dengan preferensi konstruksi Knock-Down sebesar <strong>{fmtPct(m.kdAll)}</strong>.
                </Insight>
              )}
            </div>
          )}

          {tab === TABS[3] && (
            <section className={`${BENTO_CARD} p-5`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-[#1A1410]">Daftar Transaksi Terfilter</h3>
                  <p className="mt-0.5 text-sm text-[#7D7166]">
                    Menampilkan {m.totalTrx} dari {rows.length} transaksi sesuai filter aktif.
                  </p>
                </div>
                <button type="button" onClick={downloadCsv} className={BENTO_BTN}>
                  <Download size={14} /> Unduh CSV terfilter
                </button>
              </div>
              <div className="mt-4 max-h-[460px] overflow-auto rounded-xl border border-[#EFE8DC]">
                <table className="w-full min-w-[1100px] text-left text-xs">
                  <thead className="sticky top-0 bg-[#FAF7F2] text-[#574C43]">
                    <tr>
                      {['ID', 'Tanggal', 'Kategori', 'Nama Produk', 'Bahan Kayu', 'Konstruksi', 'Unit', 'Harga Satuan', 'Total Transaksi', 'Pembayaran', 'Wilayah', 'Kanal'].map((h) => (
                        <th key={h} className="whitespace-nowrap px-3 py-2 font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE8DC]">
                    {filtered.map((r) => (
                      <tr key={r.id_transaksi} className="transition hover:bg-[#FAF7F2]">
                        <td className="whitespace-nowrap px-3 py-2 font-medium text-[#1A1410]">{r.id_transaksi}</td>
                        <td className="whitespace-nowrap px-3 py-2 tabular-nums">{r.day}</td>
                        <td className="px-3 py-2">{r.kategori_produk}</td>
                        <td className="px-3 py-2">{r.nama_produk}</td>
                        <td className="px-3 py-2">{r.bahan_kayu}</td>
                        <td className="px-3 py-2">{r.sistem_konstruksi}</td>
                        <td className="px-3 py-2 tabular-nums">{r.jumlah_unit}</td>
                        <td className="whitespace-nowrap px-3 py-2 tabular-nums">{fmtRp(r.harga_satuan)}</td>
                        <td className="whitespace-nowrap px-3 py-2 tabular-nums">{fmtRp(r.total_transaksi)}</td>
                        <td className="px-3 py-2">{r.metode_pembayaran}</td>
                        <td className="px-3 py-2">{r.lokasi_pengiriman}</td>
                        <td className="px-3 py-2">{r.kanal_penjualan}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
