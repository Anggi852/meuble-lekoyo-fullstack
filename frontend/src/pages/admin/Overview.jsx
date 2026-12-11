import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Hammer,
  Plus,
  ShoppingBag,
  Tag,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatRupiah } from '../../utils/format';
import { getProductImages } from '../../utils/image';
import ResponsiveImage from '../../components/ResponsiveImage';

// Tahap pesanan seperti di halaman Pesanan (harga belum ditetapkan dihitung "Belum direspon").
function orderStage(order) {
  const s = order?.status;
  const hasFinal = order?.finalPrice != null && Number(order.finalPrice) > 0;
  const locked =
    Boolean(order?.priceAgreedAt) ||
    (Array.isArray(order?.paymentRecords) &&
      order.paymentRecords.some((r) => r.status === 'Terverifikasi' || r.status === 'Menunggu Verifikasi'));
  if (s === 'Harga Ditetapkan' && !hasFinal && !locked) return 'Belum Direspon';
  if (s === 'Baru' || s === 'Menunggu Konfirmasi WA' || s === 'Menunggu Harga Owner') {
    return hasFinal || locked ? 'Harga Ditetapkan' : 'Belum Direspon';
  }
  return s || 'Belum Direspon';
}

const STAGE_STYLE = {
  'Belum Direspon': 'bg-amber-100 text-amber-900',
  'Harga Ditetapkan': 'bg-sky-100 text-sky-900',
  Diproses: 'bg-violet-100 text-violet-900',
  Selesai: 'bg-emerald-100 text-emerald-800',
  Dibatalkan: 'bg-stone-200 text-stone-700',
};

const greetingByHour = () => {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 19) return 'Selamat sore';
  return 'Selamat malam';
};

const ordersLink = (stage) => `/admin/orders?status=${encodeURIComponent(stage)}`;

export default function Overview() {
  const { products, orders, views } = useApp();

  const stages = orders.map(orderStage);
  const pendingPayments = orders.reduce(
    (n, o) => n + (Array.isArray(o.paymentRecords) ? o.paymentRecords.filter((r) => r.status === 'Menunggu Verifikasi').length : 0),
    0,
  );

  const tasks = [
    {
      icon: ShoppingBag,
      count: stages.filter((s) => s === 'Belum Direspon').length,
      label: 'Pesanan belum direspon',
      hint: 'Tetapkan harga',
      to: ordersLink('Belum Direspon'),
    },
    {
      icon: Wallet,
      count: pendingPayments,
      label: 'Pembayaran perlu dicek',
      hint: 'Cek bukti transfer',
      to: '/admin/orders',
    },
    {
      icon: Tag,
      count: stages.filter((s) => s === 'Harga Ditetapkan').length,
      label: 'Menunggu pelanggan',
      hint: 'Harga sudah dikirim',
      to: ordersLink('Harga Ditetapkan'),
    },
    {
      icon: Hammer,
      count: stages.filter((s) => s === 'Diproses').length,
      label: 'Sedang dikerjakan',
      hint: 'Pantau produksi',
      to: ordersLink('Diproses'),
    },
  ];
  const urgent = tasks[0].count + tasks[1].count;


  const popular = products
    .map((p) => ({ ...p, count: views[p.id] || 0 }))
    .filter((p) => p.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const maxViews = popular[0]?.count || 1;

  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Sapaan */}
      <section className="luxury-dark relative overflow-hidden rounded-[1.5rem] border border-gold/35 px-6 py-6 text-cream shadow-lift sm:px-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-teak/40 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-heading text-3xl font-bold text-cream sm:text-[34px]">
              {greetingByHour()}, <span className="italic text-gold-light">Pak Nanang</span>
            </h1>
            <p className="mt-2 text-sm text-cream/80">
              {urgent > 0 ? (
                <>
                  Ada <strong className="text-gold-light">{urgent} hal</strong> yang menunggu Anda hari ini.
                </>
              ) : (
                'Semua pesanan sudah ditangani.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/admin/orders" className="btn-gold !min-h-[44px] !px-4 text-sm">
              <ShoppingBag size={16} /> Lihat pesanan
            </Link>
            <Link
              to="/admin/products"
              className="btn !min-h-[44px] border border-gold/35 bg-white/10 !px-4 text-sm text-cream hover:bg-white/20"
            >
              <Plus size={16} className="text-gold-light" /> Tambah barang
            </Link>
          </div>
        </div>
      </section>

      {/* Perlu dikerjakan */}
      <section>
        <h2 className="font-heading mb-3 text-lg font-bold text-espresso">Perlu dikerjakan</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {tasks.map(({ icon: Icon, count, label, hint, to }) => {
            const active = count > 0;
            return (
              <Link
                key={label}
                to={to}
                className={`group relative flex flex-col gap-3 rounded-2xl border p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift ${
                  active
                    ? 'border-gold/60 bg-gradient-to-br from-[#FFF7E6] to-white shadow-soft'
                    : 'border-line bg-white/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-xl ${
                      active ? 'bg-espresso text-gold-light' : 'bg-sand text-teak/70'
                    }`}
                  >
                    <Icon size={18} />
                  </span>
                  {active ? (
                    <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
                    </span>
                  ) : (
                    <CheckCircle2 size={16} className="text-emerald-600/70" aria-label="Beres" />
                  )}
                </div>
                <div>
                  <p className={`font-heading text-3xl font-bold leading-none ${active ? 'text-espresso' : 'text-espresso/35'}`}>
                    {count}
                  </p>
                  <p className={`mt-1.5 text-sm font-semibold ${active ? 'text-espresso' : 'text-muted'}`}>{label}</p>
                </div>
                <p className="mt-auto flex items-center gap-1 text-xs font-semibold text-teak">
                  {active ? hint : 'Beres'}
                  <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
                </p>
              </Link>
            );
          })}
        </div>
      </section>


      {/* Pesanan terbaru & paling dilihat */}
      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr] lg:gap-6">
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-espresso">Pesanan terbaru</h2>
            <Link to="/admin/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-teak hover:text-espresso">
              Semua pesanan <ArrowRight size={14} />
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="rounded-xl bg-cream p-4 text-sm text-muted">Belum ada pesanan masuk.</p>
          ) : (
            <ul className="divide-y divide-line">
              {recentOrders.map((o) => {
                const stage = orderStage(o);
                return (
                  <li key={o.id}>
                    <Link
                      to={`/admin/orders?orderId=${o.id}&tab=detail`}
                      className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition hover:bg-sand/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-espresso">
                          {o.custom?.title || o.product}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {o.name}
                          {o.total > 0 ? ` · ${formatRupiah(o.total)}` : ''}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          STAGE_STYLE[stage] || 'bg-sand text-teak'
                        }`}
                      >
                        {stage === 'Belum Direspon' ? 'Belum direspon' : stage}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-espresso">Paling sering dilihat</h2>
            <Eye size={16} className="text-teak/60" aria-hidden="true" />
          </div>
          {popular.length === 0 ? (
            <p className="rounded-xl bg-cream p-4 text-sm text-muted">
              Belum ada data. Muncul otomatis saat pembeli membuka detail barang.
            </p>
          ) : (
            <ul className="space-y-3">
              {popular.map((p, i) => {
                const photo = getProductImages(p)[0]?.url || p.image;
                return (
                  <li key={p.id} className="flex items-center gap-3">
                    <span className="w-4 text-center font-heading text-sm font-bold text-gold-dark">{i + 1}</span>
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-sand">
                      <ResponsiveImage
                        src={photo}
                        alt={p.name}
                        widths={[80, 160]}
                        sizes="40px"
                        defaultWidth={80}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-semibold text-espresso">{p.name}</span>
                        <span className="shrink-0 text-xs font-bold text-teak">{p.count}×</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sand">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-teak to-gold"
                          style={{ width: `${(p.count / maxViews) * 100}%` }}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

    </div>
  );
}
