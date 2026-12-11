import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  BarChart2,
  MessagesSquare,
  ExternalLink,
  LogOut,
  CalendarDays,
  Activity,
} from 'lucide-react';
import { toast } from 'sonner';
import { motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { LogoMark } from '../Navbar';
import NotificationBell from './NotificationBell';
import { getShopStatus } from '../../utils/format';

// Menu akun di pojok kanan atas (laptop): identitas owner, riwayat aktivitas, keluar.
function AccountMenu({ user, initials, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Menu akun"
        aria-haspopup="menu"
        aria-expanded={open}
        className="rounded-full transition hover:ring-2 hover:ring-[#D8A85A]/40"
      >
        <span className="grid h-9 w-9 place-items-center rounded-full bg-[#1A1410] text-sm font-semibold text-[#FAF7F2]">
          {initials || 'NS'}
        </span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-lift"
        >
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-semibold text-espresso">{user?.name || 'Owner'}</p>
            {user?.email && <p className="truncate text-xs text-muted">{user.email}</p>}
          </div>
          <Link
            to="/admin/activities"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-4 py-2.5 text-sm text-espresso transition hover:bg-sand/60"
          >
            <Activity size={15} className="text-teak" /> Riwayat aktivitas
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={onLogout}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-700 transition hover:bg-red-50"
          >
            <LogOut size={15} /> Keluar
          </button>
        </div>
      )}
    </div>
  );
}

export default function AdminLayout() {
  const { user, isLoggedIn, logoutAdmin, backendOnline, orders } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  // Sorotan hover yang meluncur di antara tombol sidebar (posisi tombol yang sedang disorot).
  const [hoverY, setHoverY] = useState(null);
  if (!isLoggedIn) return <Navigate to="/admin/login" replace />;

  const status = getShopStatus();
  const todayText = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // Hitung hanya pesanan yang benar-benar belum diberi harga / belum ada pembayaran
  const newOrders = orders.filter((o) => {
    const s = o?.status;
    const hasFinal = o?.finalPrice != null && Number(o.finalPrice) > 0;
    const hasPayments =
      Array.isArray(o?.paymentRecords) &&
      o.paymentRecords.some((r) => r.status === 'Terverifikasi' || r.status === 'Menunggu Verifikasi');
    if (hasFinal || hasPayments || o?.priceAgreedAt) return false;
    return (
      s === 'Menunggu Harga Owner' ||
      s === 'Menunggu Konfirmasi WA' ||
      s === 'Baru' ||
      s === 'Harga Ditetapkan'
    );
  }).length;

  const items = [
    { to: '/admin', label: 'Ringkasan', icon: LayoutDashboard, end: true },
    { to: '/admin/orders', label: 'Pesanan', icon: ShoppingBag, badge: newOrders },
    { to: '/admin/products', label: 'Katalog & Karya', icon: Package },
    { to: '/admin/analytics', label: 'Analitik', icon: BarChart2 },
    { to: '/admin/content', label: 'Ulasan & FAQ', icon: MessagesSquare },
  ];

  const activeIndex = items.findIndex((it) => (it.end ? pathname === it.to : pathname.startsWith(it.to)));

  // Riwayat aktivitas dibuka dari menu akun, tidak ada di sidebar.
  const currentItem = pathname.startsWith('/admin/activities')
    ? { label: 'Riwayat Aktivitas' }
    : items.find((it) => (it.end ? pathname === it.to : pathname.startsWith(it.to))) || items[0];

  const ownerInitials = (user?.name || 'NS')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const logout = () => {
    logoutAdmin();
    toast.info('Anda telah keluar dari portal owner.');
    navigate('/admin/login');
  };

  const Brand = (
    <div className="flex items-center gap-3">
      <LogoMark size={40} />
      <div className="leading-tight">
        <p className="font-heading text-lg font-bold text-cream">Meuble Le&apos;Koyo</p>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-light">
          Executive Dashboard
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-cream lg:grid lg:grid-cols-[auto_1fr]">
      {/* Sidebar kaca espresso: penuh (~268px) atau kapsul ringkas (~72px) */}
      <aside className="sticky top-0 z-40 hidden h-screen p-3 lg:block">
        {/* Sidebar kapsul kaca espresso (selalu ringkas) */}
        <div className="flex h-full w-[72px] flex-col items-center rounded-[36px] border border-[#4A3A2D]/45 bg-[#19130F]/[0.92] py-4 shadow-[0_20px_50px_-15px_rgba(20,14,10,0.35)] backdrop-blur-xl">
          <Link to="/admin" aria-label="Ringkasan" className="rounded-full transition hover:scale-105">
            <LogoMark size={40} />
          </Link>

          <div
            className="relative mt-6 flex flex-1 flex-col items-center"
            onMouseLeave={() => setHoverY(null)}
          >
            {/* pil putih menu aktif: meluncur ke menu yang diklik (tiap tombol 44px + jarak 8px) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 z-0 h-11 w-11 rounded-2xl bg-[#FFFFFF] shadow-md transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: `translate(-50%, ${Math.max(activeIndex, 0) * 52}px)`,
                opacity: activeIndex < 0 ? 0 : 1,
              }}
            />
            {/* sorotan yang berpindah halus ke tombol yang disorot */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 h-11 w-11 -translate-x-1/2 rounded-2xl bg-white/[0.08] transition-[transform,opacity] duration-300 ease-out"
              style={{
                transform: `translate(-50%, ${hoverY ?? 0}px)`,
                opacity: hoverY == null ? 0 : 1,
              }}
            />
            <nav className="flex flex-col items-center gap-2" aria-label="Menu admin">
              {items.map((it) => (
                <NavLink
                  key={it.to}
                  to={it.to}
                  end={it.end}
                  aria-label={it.label}
                  className="group relative"
                  onMouseEnter={(e) => setHoverY(e.currentTarget.offsetTop)}
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`relative z-10 grid h-11 w-11 place-items-center rounded-2xl transition-[color,transform] duration-300 group-active:scale-90 ${
                          isActive ? 'text-[#1A1410] delay-100' : 'text-[#B6A798] group-hover:text-[#FAF6F0]'
                        }`}
                      >
                        <it.icon size={19} strokeWidth={1.75} />
                      </span>
                      {it.badge > 0 && (
                        <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#D8A85A] ring-2 ring-[#19130F]" />
                      )}
                      <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#1A1410] px-2.5 py-1 text-xs font-medium text-[#FAF6F0] opacity-0 shadow-lg transition group-hover:opacity-100">
                        {it.label}
                        {it.badge > 0 ? ` (${it.badge})` : ''}
                      </span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>

            <div className="mt-auto flex flex-col items-center">
              <div className="mb-3 h-px w-8 bg-white/10" aria-hidden="true" />
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                aria-label="Lihat Website Galeri"
                onMouseEnter={(e) => setHoverY(e.currentTarget.offsetTop)}
                className="group relative grid h-11 w-11 place-items-center rounded-2xl text-[#B6A798] transition-colors duration-300 hover:text-[#FAF6F0]"
              >
                <ExternalLink size={18} strokeWidth={1.75} />
                <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#1A1410] px-2.5 py-1 text-xs font-medium text-[#FAF6F0] opacity-0 shadow-lg transition group-hover:opacity-100">Lihat Website Galeri</span>
              </a>
            </div>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 hidden items-center justify-between border-b border-[#E6DDD0] bg-[#FAF7F2]/90 px-8 py-3 backdrop-blur-md lg:flex">
          <div className="flex items-center gap-2.5 text-sm">
            <span className="font-heading text-base font-bold text-espresso">
              {currentItem.label}
            </span>
            <span className="text-gold">✦</span>
            <span className="inline-flex items-center gap-1.5 text-muted">
              <CalendarDays size={14} className="text-gold-dark" /> {todayText}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <NotificationBell />
            <span
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium ${
                backendOnline
                  ? 'border-[#E6DDD0] bg-white/70 text-[#574C43]'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${backendOnline ? 'bg-emerald-500' : 'bg-red-500'}`}
              />
              {backendOnline ? 'API Terhubung' : 'API Offline'}
            </span>
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E6DDD0] bg-white/70 px-3 text-xs font-medium text-[#574C43]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${status.open ? 'bg-emerald-500' : 'bg-[#B6A798]'}`}
              />
              {status.label}
            </span>
            <AccountMenu user={user} initials={ownerInitials} onLogout={logout} />
          </div>
        </header>

        <header className="safe-pt sticky top-0 z-30 border-b border-[#4A3A2D]/45 bg-[#19130F]/[0.92] backdrop-blur-xl lg:hidden">
          <div className="flex items-center justify-between px-4 py-3.5">
            {Brand}
            <div className="flex items-center gap-1.5 text-cream/85">
              <NotificationBell compact dark />
              <Link
                to="/admin/activities"
                className="rounded-xl p-2.5 hover:bg-white/10"
                aria-label="Riwayat aktivitas"
              >
                <Activity size={20} className="text-gold-light" />
              </Link>
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="rounded-xl p-2.5 hover:bg-white/10"
                aria-label="Lihat website"
              >
                <ExternalLink size={20} className="text-gold-light" />
              </a>
              <button
                onClick={logout}
                className="rounded-xl p-2.5 hover:bg-white/10"
                aria-label="Keluar"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
          <nav
            className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3.5"
            aria-label="Menu admin"
          >
            {items.map((it) => (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.end}
                className={({ isActive }) =>
                  `flex min-h-[38px] shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-medium transition ${
                    isActive
                      ? 'border-transparent bg-[#FFFFFF] font-semibold text-[#1A1410] shadow-sm'
                      : 'border-transparent text-[#B6A798] hover:bg-white/[0.06] hover:text-[#FAF6F0]'
                  }`
                }
              >
                {it.label}
                {it.badge > 0 && (
                  <span className="rounded-full bg-[#D8A85A] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#19130F]">
                    {it.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </header>

        {/* Katalog & Karya memakai grid kartu, jadi diberi area lebih lebar dari halaman lain */}
        <main
          className={`safe-pb mx-auto w-full flex-1 ${
            pathname.startsWith('/admin/analytics')
              ? 'max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8'
              : `px-4 py-6 sm:px-8 sm:py-8 ${pathname.startsWith('/admin/products') ? 'max-w-[1320px]' : 'max-w-5xl'}`
          }`}
        >
          {/* Isi halaman masuk halus setiap kali pindah menu */}
          <motion.div
            key={pathname}
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}