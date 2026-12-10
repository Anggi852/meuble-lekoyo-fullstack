import { Link, useLocation } from 'react-router-dom';
import { Crown } from 'lucide-react';
import { LogoMark } from './Navbar';
import { WA_BASE } from '../services/whatsapp';
import { STORE } from '../data/store';
import { getShopStatus } from '../utils/format';
import { useApp } from '../context/AppContext';

const LABEL = 'mb-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold-light';
const LINK = 'block w-fit py-0.5 text-sm text-cream/85 transition hover:text-gold-light';

/**
 * Footer ringkas: identitas, alamat showroom, jam buka, dan tautan informasi.
 * Peta, foto patokan, cerita bengkel, dan ulasan ada di halaman Tentang; daftar pertanyaan di FAQ.
 */
export default function Footer() {
  const status = getShopStatus();
  const { isOwner } = useApp();
  const { pathname } = useLocation();

  // Halaman Custom adalah studio layar penuh: tanpa footer.
  if (pathname === '/custom') return null;

  return (
    // Di Beranda footer menempel tepat di bawah slide terakhir; di halaman lain diberi jarak.
    <footer id="lokasi" className={`${pathname === '/' ? '' : 'mt-14 '}border-t border-gold/25 bg-espresso text-cream/85`}>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-9 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.25fr_1.2fr_1fr_0.7fr] lg:gap-10">
        <div className="flex items-center gap-3.5 self-start">
          <LogoMark size={44} />
          <div>
            <p className="font-brand text-xl font-bold tracking-tight text-cream">{STORE.name}</p>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-gold-light">Galeri Jati Solid Jambi</p>
          </div>
        </div>

        <div>
          <p className={LABEL}>Showroom</p>
          <a
            href={STORE.mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="block text-sm leading-relaxed text-cream/85 transition hover:text-gold-light"
          >
            {STORE.addressShort}
          </a>
          <p className="mt-1 text-xs text-cream/60">Seberang Telkom Witel Jambi</p>
        </div>

        <div>
          <p className={LABEL}>Jam buka</p>
          <p className="text-sm text-cream/85">{STORE.hoursWeekday.replace(':', '')}</p>
          <p className="text-sm text-cream/60">{STORE.hoursSunday.replace(':', '')}</p>
          <p className="mt-2 inline-flex items-center gap-2 text-xs font-semibold text-cream">
            <span className={`h-2 w-2 rounded-full ${status.open ? 'bg-emerald-400' : 'bg-cream/45'}`} />
            {status.label}
          </p>
        </div>

        <nav aria-label="Informasi">
          <p className={LABEL}>Info</p>
          <Link to="/tentang" className={LINK}>
            Tentang kami
          </Link>
          <Link to="/faq" className={LINK}>
            FAQ
          </Link>
          <a href={WA_BASE} target="_blank" rel="noreferrer" className={LINK}>
            WhatsApp
          </a>
        </nav>
      </div>

      <div className="safe-pb border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-4 text-center text-xs text-cream/55 sm:flex-row sm:px-6 sm:text-left">
          <p>
            © {new Date().getFullYear()} {STORE.name} · Capstone Project A26-CS019
          </p>
          {isOwner && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3.5 py-1.5 font-semibold text-gold-light transition hover:bg-gold/25"
            >
              <Crown size={12} /> Buka Dashboard Owner
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
