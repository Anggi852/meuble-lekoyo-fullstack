import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Heart,
  User,
  UserCheck,
  LogOut,
  ClipboardList,
  Crown,
  ArrowRight,
  Eye,
  MessageCircle,
  ChevronDown,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { GoogleLogin } from '@react-oauth/google';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { extractApiError } from '../services/api';
import { WA_BASE } from '../services/whatsapp';

const navItems = [
  { name: 'Beranda', path: '/', end: true },
  { name: 'Katalog', path: '/catalog' },
  { name: 'Custom', path: '/custom' },
];

// Menu kedua: tidak sejajar dengan menu utama, dikumpulkan di "Lainnya".
const moreItems = [
  { name: 'Tentang', path: '/tentang' },
  { name: 'FAQ', path: '/faq' },
];

function MoreMenu({ mobile = false }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const activeHere = moreItems.some((it) => it.path === pathname);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`inline-flex items-center gap-1 whitespace-nowrap py-1 transition-colors ${
          mobile ? 'px-1 text-[13px]' : 'text-[12.5px] lg:text-[13px]'
        } ${activeHere ? 'font-semibold text-espresso' : 'text-[#3F3126]/80 hover:text-espresso'}`}
      >
        Lainnya
        <ChevronDown size={14} strokeWidth={1.8} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <motion.div
          role="menu"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className="absolute right-0 z-50 mt-2.5 w-40 border border-[#E5DAC8] bg-[#FAF6EE] py-1.5 shadow-[0_14px_36px_rgba(27,19,13,0.14)]"
        >
          {moreItems.map((it) => (
            <Link
              key={it.path}
              to={it.path}
              role="menuitem"
              onClick={() => setOpen(false)}
              className={`block px-4 py-2 text-[13.5px] transition-colors hover:bg-[#1B130D]/[0.05] ${
                pathname === it.path ? 'font-semibold text-espresso' : 'text-[#3F3126]'
              }`}
            >
              {it.name}
            </Link>
          ))}
        </motion.div>
      )}
    </div>
  );
}

export function LogoMark({ size = 36, introTarget = false }) {
  const gradId = useId();

  return (
    <span
      data-intro={introTarget ? 'logo' : undefined}
      style={{ width: size, height: size }}
      className="relative grid shrink-0 place-items-center bg-transparent"
    >
      <svg
        viewBox="51 44 318 318"
        className="block h-full w-full"
        aria-label="Logo Meuble Le'Koyo"
      >
        <defs>
          <linearGradient
            id={gradId}
            gradientUnits="userSpaceOnUse"
            x1="80"
            y1="55"
            x2="345"
            y2="352"
          >
            <stop offset="0" stopColor="#C99632" />
            <stop offset="0.3" stopColor="#A6741D" />
            <stop offset="0.58" stopColor="#8A5C12" />
            <stop offset="0.82" stopColor="#B88324" />
            <stop offset="1" stopColor="#7C510F" />
          </linearGradient>
        </defs>
        <path
          d="M182.35,62.36A39.10,39.10 0 0 1 237.65,62.36L350.64,175.35A39.10,39.10 0 0 1 350.64,230.65L237.65,343.64A39.10,39.10 0 0 1 182.35,343.64L69.36,230.65A39.10,39.10 0 0 1 69.36,175.35Z"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="7.4"
        />
        <path
          d="M186.88,74.24A32.70,32.70 0 0 1 233.12,74.24L338.76,179.88A32.70,32.70 0 0 1 338.76,226.12L233.12,331.76A32.70,32.70 0 0 1 186.88,331.76L81.24,226.12A32.70,32.70 0 0 1 81.24,179.88Z"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="4.0"
        />
        <path
          d="M128.6,141.3 129.7,138.8 132.0,135.3 135.3,132.1 139.1,129.6 140.9,128.7 144.9,127.3 148.3,126.5 154.2,126.0 184.0,125.7 185.7,125.8 186.3,126.0 186.7,126.6 186.7,127.3 186.5,129.3 185.8,130.1 184.2,130.8 183.1,131.7 180.6,134.6 179.5,137.2 178.8,142.0 178.6,205.0 178.6,242.1 178.8,243.1 179.2,244.0 179.8,244.4 189.0,247.6 195.2,250.9 201.0,254.7 215.5,266.2 220.0,269.5 225.9,273.2 229.1,274.7 232.1,276.4 236.4,277.8 237.7,278.3 239.4,278.7 241.3,279.4 246.9,279.7 253.6,279.4 255.2,278.7 257.2,278.3 259.8,277.3 262.3,276.1 267.0,273.1 269.3,270.9 271.2,268.8 273.2,266.0 274.3,263.8 275.3,261.2 276.5,257.2 277.0,251.3 276.4,245.0 275.7,243.0 275.1,240.3 274.2,238.0 273.3,236.2 270.5,231.8 265.3,225.6 264.1,223.9 262.8,221.4 260.3,215.3 259.1,212.7 257.1,208.7 255.2,206.1 254.0,204.9 252.6,203.9 250.4,202.9 248.3,202.5 245.9,202.5 245.3,202.3 245.1,202.1 245.4,201.2 247.4,198.7 249.8,196.6 252.0,195.0 254.1,193.8 256.4,192.8 261.2,191.9 265.0,191.8 269.2,192.4 270.9,192.7 273.5,193.6 275.7,194.7 279.0,196.7 283.1,199.9 286.2,203.2 288.1,205.8 290.3,209.7 292.3,214.5 292.6,216.2 293.4,218.5 294.1,223.4 294.4,229.7 294.5,230.7 294.9,231.0 295.1,230.9 295.8,229.7 296.2,229.2 296.8,229.1 297.1,229.7 297.4,233.9 297.5,239.8 298.0,243.6 298.4,244.1 298.7,244.2 299.1,243.9 300.2,240.2 301.3,231.2 302.4,218.6 303.6,211.1 303.4,210.4 303.2,210.3 302.7,210.6 301.6,212.4 300.3,215.6 299.3,216.5 299.0,216.3 300.2,205.9 300.2,197.1 299.2,190.2 297.4,184.2 296.3,181.3 293.3,175.3 291.2,172.1 288.3,168.6 285.0,166.0 282.6,164.6 279.6,163.7 278.2,163.5 276.8,163.7 276.4,163.9 276.4,164.1 279.4,164.8 282.5,166.4 284.3,168.1 285.2,169.9 286.1,173.3 286.1,174.7 285.3,178.1 284.3,179.9 283.1,181.2 281.1,182.6 279.2,183.5 276.8,183.9 273.7,183.9 270.9,183.5 267.9,182.5 265.5,181.1 262.7,178.5 260.9,175.9 259.6,173.1 259.0,168.9 259.1,166.1 259.8,161.6 260.8,158.7 262.4,155.9 264.4,153.5 266.7,151.4 269.9,149.3 274.2,147.7 277.0,147.2 280.8,147.3 285.0,147.8 288.0,148.6 290.6,149.6 294.6,151.8 297.4,153.9 300.5,156.7 302.4,158.8 304.3,161.3 307.2,166.0 308.3,168.2 310.3,173.8 311.1,177.9 311.4,181.7 311.5,186.6 310.9,194.3 311.0,194.9 311.4,194.7 311.9,194.2 313.4,191.5 315.7,188.8 318.5,186.7 321.1,185.7 324.2,185.5 326.6,186.0 327.8,186.6 328.9,187.5 331.1,190.2 332.4,194.2 332.9,197.7 333.0,200.8 332.2,207.8 331.4,211.5 330.3,214.8 326.7,222.0 323.1,227.6 321.1,230.5 317.3,235.0 311.7,240.9 311.2,241.3 310.6,241.4 310.1,240.6 309.9,237.4 309.7,233.9 310.1,229.4 310.9,225.3 311.7,222.2 312.9,218.6 315.4,212.5 315.4,211.9 315.0,211.9 312.6,216.0 310.7,220.9 310.4,222.3 309.6,223.8 308.7,226.8 306.3,237.4 304.1,244.8 302.2,248.9 300.3,252.2 296.4,257.1 295.9,257.5 295.3,257.3 295.1,256.7 294.6,250.8 293.9,245.2 293.5,243.9 293.1,243.5 292.9,243.5 292.6,244.4 292.3,247.9 291.7,251.0 291.4,254.5 290.3,258.5 288.6,262.3 287.3,265.9 284.4,271.5 280.3,277.2 277.5,280.3 272.6,285.3 267.4,289.4 260.8,293.3 255.9,295.3 252.6,296.3 248.5,297.0 243.6,297.3 238.7,297.1 233.9,296.2 226.4,293.2 219.8,289.4 211.7,283.4 204.6,277.1 202.1,274.7 193.1,266.9 188.1,263.1 184.6,260.9 180.3,258.5 174.5,255.9 169.8,254.8 166.0,254.3 161.4,254.5 159.4,255.0 157.1,255.8 155.2,256.9 153.3,258.3 151.6,260.1 150.7,261.6 150.6,261.8 151.0,262.0 153.7,260.6 155.4,260.2 156.8,260.1 160.7,260.5 163.9,261.7 166.5,263.6 168.5,265.9 169.2,267.1 170.2,269.4 170.9,273.1 170.9,275.2 170.2,279.0 168.3,282.8 166.3,285.1 164.0,286.7 160.1,288.2 158.3,288.5 154.5,288.3 151.5,287.4 149.7,286.4 147.8,284.8 145.9,282.7 144.7,280.6 143.4,277.4 142.8,273.9 142.7,270.4 142.9,268.0 143.6,264.6 144.8,260.9 146.8,257.2 149.7,253.3 151.7,251.4 156.0,248.3 158.1,246.5 159.2,244.7 159.6,243.0 159.8,235.3 159.6,170.9 159.7,145.4 159.4,141.9 158.3,138.2 157.4,136.7 155.9,134.8 154.8,133.9 152.7,132.7 149.2,132.0 147.8,132.0 143.7,132.7 139.7,134.8 137.0,137.0 135.8,138.2 135.5,139.2 135.9,139.5 139.3,137.8 142.1,137.5 145.6,137.8 148.2,138.7 150.2,140.0 152.2,141.9 154.3,145.2 155.2,148.2 155.5,152.0 155.1,155.5 154.4,157.5 152.1,161.0 149.7,163.0 147.3,164.4 144.3,165.3 141.2,165.4 139.4,165.2 137.0,164.6 134.5,163.5 131.7,161.4 130.8,160.3 129.6,158.6 128.7,156.8 127.8,154.1 127.5,152.7 127.6,145.4ZM185.7,200.1 186.2,199.2 186.8,198.8 189.9,198.3 192.4,197.2 194.8,195.7 196.5,194.1 199.3,190.4 201.4,186.0 201.8,184.3 202.4,182.7 203.2,177.2 203.8,163.5 204.7,159.1 205.3,157.5 206.7,152.8 207.8,150.2 208.7,148.7 211.6,144.8 213.9,142.6 215.3,141.6 218.1,140.2 219.7,139.5 223.9,138.8 227.7,139.2 229.4,139.8 231.5,140.9 233.7,142.7 235.3,144.5 236.2,146.0 237.4,148.5 238.3,152.6 238.4,155.4 238.2,157.8 237.2,161.2 236.2,163.5 235.3,164.9 233.0,167.1 231.3,168.2 228.9,169.1 227.6,169.2 224.8,169.2 221.7,168.3 220.2,167.5 218.2,165.6 216.9,163.9 215.7,161.0 215.4,158.6 215.5,155.1 216.1,152.4 216.0,152.2 215.5,152.3 214.2,153.4 212.8,155.4 211.7,157.6 211.3,159.6 210.6,161.6 210.3,172.1 209.3,184.7 208.3,188.7 206.6,192.9 205.5,195.1 205.4,196.0 206.0,196.4 208.7,196.7 210.0,197.3 211.3,197.6 213.5,198.7 215.6,200.0 219.3,203.7 221.3,206.6 222.4,208.8 223.4,211.3 224.7,216.1 225.4,217.7 226.1,220.7 227.3,226.2 227.7,228.9 228.3,231.0 228.6,233.8 229.2,236.1 230.7,246.9 231.6,250.2 232.8,252.7 233.6,253.9 234.1,254.3 235.1,254.7 236.1,254.7 237.1,254.4 237.7,254.0 238.3,253.2 239.0,251.6 239.8,251.2 240.9,251.9 242.3,253.9 242.4,255.0 242.2,256.0 241.1,258.5 240.1,260.0 237.6,262.4 235.8,263.5 233.6,264.5 230.9,265.3 229.5,265.5 226.3,265.5 224.3,265.2 221.0,264.1 218.2,262.6 216.6,261.2 214.7,259.1 213.8,257.7 211.8,253.6 210.7,250.7 209.6,245.5 209.3,242.4 208.6,239.7 208.4,236.5 207.7,233.8 207.4,231.1 206.2,224.2 205.4,220.4 204.7,218.8 204.3,217.1 202.3,211.9 200.0,208.4 197.5,206.0 195.4,204.7 193.2,203.7 189.5,202.8 186.4,202.5 185.7,201.8ZM262.6,273.3 262.3,273.2 262.3,272.6 264.1,268.9 265.3,264.5 266.2,258.9 266.3,255.4 265.6,253.1 265.3,250.7 264.9,250.4 264.5,251.3 264.9,254.0 265.0,256.5 264.4,261.0 263.8,263.7 262.9,266.0 260.8,270.0 260.2,270.9 259.7,270.9 259.6,270.3 259.8,263.6 259.4,258.7 258.5,254.6 257.4,251.7 256.3,249.5 253.4,245.1 249.8,240.4 246.6,237.1 244.9,235.8 242.8,234.7 239.5,233.8 239.3,233.5 239.4,232.9 240.0,232.0 241.6,230.7 243.1,229.7 244.9,228.7 247.2,227.9 250.7,227.3 253.5,227.4 255.9,227.8 258.9,228.8 261.1,229.9 262.6,230.8 264.7,232.6 268.0,236.2 269.4,238.3 271.2,241.7 272.6,245.3 273.6,249.0 273.8,253.9 273.6,257.0 273.4,258.4 272.0,262.4 269.1,267.2 267.4,269.4 265.7,271.2 264.1,272.5ZM274.8,270.1 274.9,269.7 275.7,268.5 277.3,266.7 279.1,263.7 281.2,259.3 283.3,252.7 284.3,247.1 284.4,241.5 284.2,238.4 283.4,233.5 281.2,225.8 280.2,223.2 278.6,220.1 278.6,219.5 278.8,219.4 279.3,219.7 280.4,221.0 280.8,222.3 283.4,227.3 284.1,229.6 286.4,240.2 286.4,245.8 285.2,252.7 284.2,256.4 283.3,259.1 280.3,264.2 276.4,269.0Z"
          fill={`url(#${gradId})`}
        />
      </svg>
    </span>
  );
}

export default function Navbar() {
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  const [accountOpen, setAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const accountRef = useRef(null);

  const {
    wishlist,
    user,
    isOwner,
    loginWithGoogle,
    logoutUser,
    myOrders,
  } = useApp();

  useEffect(() => {
    const onScroll = () => {
      if (!isHome) {
        setScrolled(window.scrollY > 24);
        return;
      }

      const heroEl = document.getElementById('hero-panorama');
      if (heroEl) {
        const rect = heroEl.getBoundingClientRect();
        // Tetap menyatu selama masih di 4 slide Hero, solid setelah melewati Balkon
        setScrolled(rect.bottom <= 80);
      } else {
        setScrolled(window.scrollY > window.innerHeight * 3.5);
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [isHome]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const res = await loginWithGoogle(credentialResponse.credential);
      setAccountOpen(false);
      toast.success(
        res?.user?.role === 'owner'
          ? `Mode Owner aktif — Selamat datang, ${res.user.name}!`
          : `Berhasil masuk sebagai ${res?.user?.name || 'Pelanggan'}.`,
      );
    } catch (err) {
      toast.error(extractApiError(err, 'Gagal masuk dengan Google.'));
    }
  };

  const handleLogout = () => {
    logoutUser();
    setAccountOpen(false);
    toast.success('Anda telah keluar dari akun.');
  };

  const isOverlayHero = isHome && !scrolled;

  return (
    <header
      className={`${isHome ? 'fixed inset-x-0 top-0' : 'sticky top-0'} z-50 safe-pt transition-colors duration-300 ${
        isOverlayHero
          ? 'border-b border-[#E5DAC8]/55 bg-[#FAF6EE]/92 backdrop-blur-md sm:border-transparent sm:bg-transparent sm:backdrop-blur-none'
          : 'border-b border-[#E5DAC8]/90 bg-[#FAF6EE]/95 shadow-[0_1px_12px_rgba(27,19,13,0.05)] backdrop-blur-md'
      }`}
    >
      {/* Kabut gradasi lembut di desktop/laptop agar teks tetap jelas di atas foto ruangan */}
      {isOverlayHero && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-28 sm:block"
          style={{
            background:
              'linear-gradient(180deg, rgba(250,246,238,0.82) 0%, rgba(250,246,238,0.46) 44%, rgba(250,246,238,0.14) 76%, rgba(250,246,238,0) 100%)',
          }}
        />
      )}

      {/* Bilah Eksklusif Owner */}
      {isOwner && (
        <div className="border-b border-gold/25 bg-espresso text-gold-light">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3.5 py-1.5 text-xs sm:px-6">
            <span className="inline-flex items-center gap-1.5 font-medium tracking-wide">
              <Crown size={13} strokeWidth={1.7} className="text-gold" />
              <span>
                Mode Pratinjau Owner{' '}
                <span className="hidden text-cream/70 sm:inline">
                  · {user?.name || "Pengelola Meuble Le'Koyo"}
                </span>
              </span>
            </span>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 rounded bg-gold px-2.5 py-0.5 text-[11px] font-semibold text-espresso transition hover:bg-gold-light"
            >
              Dashboard Owner <ArrowRight size={12} strokeWidth={1.8} />
            </Link>
          </div>
        </div>
      )}

      <nav className="mx-auto max-w-6xl px-3 sm:px-5 lg:px-6" aria-label="Navigasi utama">
        {/* BARIS UTAMA: 1 baris penuh di Laptop (termasuk zoom 150%-200%), header ringkas di HP */}
        <div className="flex h-[52px] items-center justify-between gap-2 sm:h-16">
          {/* ZONA KIRI: Identitas Galeri */}
          <Link to="/" className="group flex shrink-0 items-center gap-2 sm:gap-2.5">
            <span className="transition-transform duration-300 group-hover:scale-[1.03]">
              <LogoMark size={32} introTarget />
            </span>
            <span data-intro="brand" className="leading-tight">
              <span className="font-brand block whitespace-nowrap text-[16px] font-bold tracking-tight text-espresso sm:text-[17px] lg:text-[19px]">
                Meuble <span className="text-teak">Le&apos;Koyo</span>
              </span>
              <span className="hidden text-[9.5px] font-semibold uppercase tracking-[0.22em] text-gold-dark md:block">
                Galeri Jati Solid Jambi
              </span>
            </span>
          </Link>

          {/* ZONA TENGAH: Menu Teks Editorial (Desktop / Laptop / Zoom >= 640px) */}
          <div
            data-intro-reveal
            className="hidden items-center gap-3.5 sm:flex md:gap-5 lg:gap-7"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `relative whitespace-nowrap py-1 text-[13px] tracking-[0.02em] transition-colors lg:text-[14px] ${
                    isActive
                      ? 'font-semibold text-espresso'
                      : 'font-normal text-[#3F3126] hover:text-espresso'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {item.name}
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-underline-desktop"
                        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                        className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-gold-dark"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}

            {user && !isOwner && (
              <NavLink
                to="/my-orders"
                className={({ isActive }) =>
                  `relative inline-flex items-center gap-1.5 whitespace-nowrap py-1 text-[13px] tracking-[0.02em] transition-colors lg:text-[14px] ${
                    isActive
                      ? 'font-semibold text-espresso'
                      : 'font-normal text-[#3F3126] hover:text-espresso'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>
                      Pesanan<span className="hidden lg:inline"> Saya</span>
                    </span>
                    {myOrders.length > 0 && (
                      <span className="inline-grid h-4 min-w-4 place-items-center rounded-full bg-teak px-1 text-[10px] font-semibold text-cream">
                        {myOrders.length}
                      </span>
                    )}
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-underline-desktop"
                        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                        className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-gold-dark"
                      />
                    )}
                  </>
                )}
              </NavLink>
            )}
          </div>

          {/* ZONA KANAN: Ikon Favorit + Akun + CTA (Selalu tampil di HP maupun Laptop) */}
          <div
            data-intro-reveal
            className="flex shrink-0 items-center gap-2 sm:gap-3 lg:gap-4"
          >
            <div className="hidden sm:block">
              <MoreMenu />
            </div>
            {!isOwner && (
              <Link
                to="/wishlist"
                aria-label="Favorit"
                title="Favorit"
                className="relative p-1.5 text-[#3F3126] transition-colors hover:text-espresso"
              >
                <Heart size={18} strokeWidth={1.6} className="sm:h-[19px] sm:w-[19px]" />
                {wishlist.length > 0 && (
                  <motion.span
                    key={wishlist.length}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-espresso"
                  >
                    {wishlist.length}
                  </motion.span>
                )}
              </Link>
            )}

            {/* Akun / Login Google */}
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 py-1 text-[12.5px] font-medium transition-colors sm:gap-2 sm:text-[13px] lg:text-[14px] ${
                  isOwner
                    ? 'rounded-md bg-espresso px-2.5 py-1.5 text-xs font-semibold text-gold-light hover:bg-espresso/90 sm:px-3'
                    : 'text-[#3F3126] hover:text-espresso'
                }`}
                aria-expanded={accountOpen}
              >
                {user?.picture ? (
                  <img
                    src={user.picture}
                    alt={user.name}
                    className="h-6 w-6 rounded-full object-cover ring-1 ring-gold/50"
                    referrerPolicy="no-referrer"
                  />
                ) : isOwner ? (
                  <Crown size={14} strokeWidth={1.6} className="text-gold" />
                ) : (
                  <User size={17} strokeWidth={1.6} className="sm:h-[18px] sm:w-[18px]" />
                )}
                <span className="max-w-[52px] truncate sm:max-w-[72px] lg:max-w-[88px]">
                  {user ? user.name?.split(' ')[0] || 'Akun' : 'Masuk'}
                </span>
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-3 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl border border-[#E5DAC8] bg-[#FAF6EE] p-4 shadow-[0_14px_36px_rgba(27,19,13,0.14)]">
                  {user ? (
                    <div className="space-y-3">
                      <div className="border-b border-line pb-3">
                        <div className="flex items-center gap-2.5">
                          {user.picture ? (
                            <img
                              src={user.picture}
                              alt={user.name}
                              className="h-9 w-9 rounded-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="grid h-9 w-9 place-items-center rounded-full bg-sand text-teak">
                              <User size={18} strokeWidth={1.6} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-espresso">{user.name}</p>
                            {user.email && (
                              <p className="truncate text-xs text-muted">{user.email}</p>
                            )}
                          </div>
                        </div>

                        {isOwner ? (
                          <span className="mt-2 inline-flex items-center gap-1 rounded bg-espresso px-2 py-0.5 text-[11px] font-semibold text-gold-light">
                            <Crown size={12} className="text-gold" /> Akses Owner
                          </span>
                        ) : (
                          <span className="mt-2 inline-flex items-center gap-1 rounded bg-sand px-2 py-0.5 text-[11px] font-medium text-teak">
                            Akun Pelanggan
                          </span>
                        )}
                      </div>

                      {isOwner ? (
                        <Link
                          to="/admin"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center justify-between rounded-lg bg-espresso px-3 py-2.5 text-sm font-semibold text-gold-light transition hover:bg-espresso/90"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Crown size={15} className="text-gold" /> Dashboard Owner
                          </span>
                          <ArrowRight size={14} />
                        </Link>
                      ) : (
                        <div className="space-y-0.5">
                          <Link
                            to="/my-orders"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-espresso transition hover:bg-sand"
                          >
                            <ClipboardList size={16} strokeWidth={1.6} className="text-teak" />
                            Pesanan &amp; Aktivitas Saya
                          </Link>
                          <Link
                            to="/profile"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-espresso transition hover:bg-sand"
                          >
                            <UserCheck size={16} strokeWidth={1.6} className="text-teak" />
                            Profil Saya
                          </Link>
                          <Link
                            to="/wishlist"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-espresso transition hover:bg-sand"
                          >
                            <Heart size={16} strokeWidth={1.6} className="text-teak" />
                            Favorit Saya ({wishlist.length})
                          </Link>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50"
                      >
                        <LogOut size={16} strokeWidth={1.6} /> Keluar
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3 text-center">
                      <p className="text-xs leading-relaxed text-muted">
                        Masuk dengan Google untuk menyimpan Favorit, memantau pesanan, dan melihat harga final dari Pak Nanang.
                      </p>
                      <div className="flex justify-center">
                        <GoogleLogin
                          onSuccess={handleGoogleSuccess}
                          onError={() => toast.error('Login Google dibatalkan atau gagal.')}
                          useOneTap={false}
                          shape="rectangular"
                          text="signin_with"
                          locale="id"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {isOwner ? (
              <span className="hidden items-center gap-1.5 text-xs font-medium text-teak sm:inline-flex">
                <Eye size={14} strokeWidth={1.6} className="text-gold-dark" /> Pratinjau
              </span>
            ) : (
              <a
                href={WA_BASE}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#1B130D] px-2.5 py-1.5 text-[11.5px] font-medium tracking-wide text-[#FAF6EE] transition hover:bg-[#332318] sm:px-3 sm:py-1.5 sm:text-xs md:gap-2 md:px-3.5 md:py-2 lg:px-4 lg:text-[13px]"
              >
                <MessageCircle size={14} strokeWidth={1.6} className="text-gold-light sm:h-[15px] sm:w-[15px]" />
                <span>
                  Hubungi<span className="hidden md:inline"> Kami</span>
                </span>
              </a>
            )}
          </div>
        </div>

        {/* BARIS MENU HORIZONTAL KHUSUS HP (< 640px) — Selalu terlihat tanpa tombol hamburger */}
        <div
          data-intro-reveal
          className="flex items-center justify-around gap-2 border-t border-[#E5DAC8]/70 py-1.5 sm:hidden"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `relative whitespace-nowrap px-1 py-1 text-[13px] tracking-[0.02em] transition-colors ${
                  isActive
                    ? 'font-semibold text-espresso'
                    : 'font-normal text-[#4D3D31]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {item.name}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline-mobile"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-gold-dark"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}

          {user && !isOwner && (
            <NavLink
              to="/my-orders"
              className={({ isActive }) =>
                `relative inline-flex items-center gap-1 whitespace-nowrap px-1 py-1 text-[13px] tracking-[0.02em] transition-colors ${
                  isActive
                    ? 'font-semibold text-espresso'
                    : 'font-normal text-[#4D3D31]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  Pesanan
                  {myOrders.length > 0 && (
                    <span className="inline-grid h-4 min-w-4 place-items-center rounded-full bg-teak px-1 text-[10px] font-semibold text-cream">
                      {myOrders.length}
                    </span>
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline-mobile"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-gold-dark"
                    />
                  )}
                </>
              )}
            </NavLink>
          )}
          <MoreMenu mobile />
        </div>
      </nav>
    </header>
  );
}