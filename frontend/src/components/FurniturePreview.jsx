import { createContext, useContext, useId } from 'react';
import { motion } from 'framer-motion';
import { CUSHION_COLORS, FINISHES, chairHeights, effectiveTableOpts, getKamarLayout } from '../data/custom';

const CX = 210;
const FLOOR = 246;
const sp = { type: 'spring', stiffness: 220, damping: 26 };

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, v + amt));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('')}`;
}

function R({ x, y, w, h, fill, rx = 0, stroke, sw = 0, dash, opacity }) {
  return (
    <motion.rect
      initial={false}
      animate={{ x, y, width: Math.max(w, 0), height: Math.max(h, 0) }}
      transition={sp}
      rx={rx}
      fill={fill}
      stroke={stroke}
      strokeWidth={sw}
      strokeDasharray={dash}
      strokeLinecap="round"
      opacity={opacity}
    />
  );
}

function E({ cx, cy, rx, ry, fill, stroke, sw = 0, dash, opacity }) {
  return (
    <motion.ellipse
      initial={false}
      animate={{ cx, cy, rx: Math.max(rx, 0), ry: Math.max(ry, 0) }}
      transition={sp}
      fill={fill}
      stroke={stroke}
      strokeWidth={sw}
      strokeDasharray={dash}
      strokeLinecap="round"
      opacity={opacity}
    />
  );
}

function HDim({ x1, x2, y, label }) {
  return (
    <g stroke="#8C7A6B" strokeWidth="1.2" fill="none">
      <line x1={x1} x2={x2} y1={y} y2={y} />
      <line x1={x1} x2={x1} y1={y - 5} y2={y + 5} />
      <line x1={x2} x2={x2} y1={y - 5} y2={y + 5} />
      <text x={(x1 + x2) / 2} y={y + 15} textAnchor="middle" fill="#5E4B3E" stroke="none" fontSize="11.5" fontWeight="700">
        {label}
      </text>
    </g>
  );
}

function VDim({ y1, y2, x, label }) {
  return (
    <g stroke="#8C7A6B" strokeWidth="1.2" fill="none">
      <line x1={x} x2={x} y1={y1} y2={y2} />
      <line x1={x - 5} x2={x + 5} y1={y1} y2={y1} />
      <line x1={x - 5} x2={x + 5} y1={y2} y2={y2} />
      <text x={x + 8} y={(y1 + y2) / 2 + 4} fill="#5E4B3E" stroke="none" fontSize="11.5" fontWeight="700">
        {label}
      </text>
    </g>
  );
}

const Shadow = ({ w }) => <ellipse cx={CX} cy={FLOOR + 2} rx={w / 2 + 14} ry="7.5" fill="rgba(43,33,25,.15)" />;

// Tinggi sosok pembanding (cm), bisa diatur dari halaman Custom.
const HumanHeightContext = createContext(170);

function HumanScale({ scale, x }) {
  const personCm = useContext(HumanHeightContext);
  const h = personCm * scale;
  const top = FLOOR - h;
  const headR = Math.max(4.5, 10.5 * scale);
  const col = 'rgba(122,74,43,0.20)';
  return (
    <g>
      <circle cx={x} cy={top + headR} r={headR} fill={col} />
      <rect x={x - headR * 1.15} y={top + headR * 2.15} width={headR * 2.3} height={h * 0.42} rx={headR * 0.7} fill={col} />
      <rect x={x - headR * 0.95} y={top + headR * 2.15 + h * 0.39} width={headR * 0.8} height={h * 0.48} rx={headR * 0.35} fill={col} />
      <rect x={x + headR * 0.15} y={top + headR * 2.15 + h * 0.39} width={headR * 0.8} height={h * 0.48} rx={headR * 0.35} fill={col} />
      <text x={x} y={top - 5} textAnchor="middle" fill="#7A6A5C" fontSize="9.5" fontWeight="600">
        {personCm} cm
      </text>
    </g>
  );
}

/* ================================================================== */
/* KOMPONEN UKIRAN JEPARA ASLI (SULUR DAUN, BUNGA, MAHKOTA, CABRIOLE) */
/* ================================================================== */

// 1. Pita Ukiran Sulur Daun & Bunga Tengah (untuk apron meja, lis atas lemari/ranjang)
function JeparaScrollBorder({ cx, cy, width, height = 14, dark, light }) {
  const sx = Math.max(0.28, width / 180);
  const sy = Math.max(0.42, height / 20);
  const scrollHalf =
    'M10 0 C18 -9 30 -9 37 -1 C42 4 36 8 31 5 C28 3 30 -2 34 -1 ' +
    'M37 -1 C48 -10 62 -10 72 -1 C78 5 72 9 67 6 ' +
    'M46 2 C54 9 64 8 72 1 M72 -1 C79 -8 86 -6 88 0 C85 5 79 6 74 2';
  const leafHalf =
    'M16 -2 C22 -11 31 -11 35 -4 C29 -5 22 -4 16 -2 Z ' +
    'M48 -3 C55 -11 64 -10 69 -3 C62 -5 55 -4 48 -3 Z';
  const flower =
    'M0 -8 C3 -4 3 -1 0 0 C-3 -1 -3 -4 0 -8 Z ' +
    'M0 8 C3 4 3 1 0 0 C-3 1 -3 4 0 8 Z ' +
    'M-9 0 C-5 -3 -2 -3 0 0 C-2 3 -5 3 -9 0 Z ' +
    'M9 0 C5 -3 2 -3 0 0 C2 3 5 3 9 0 Z';

  return (
    <g transform={`translate(${cx} ${cy}) scale(${sx} ${sy})`}>
      {/* Bayangan pahatan relief */}
      <g transform="translate(0 1.2)" fill="none" stroke={dark} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity=".88">
        <path d={scrollHalf} />
        <g transform="scale(-1 1)"><path d={scrollHalf} /></g>
      </g>
      {/* Daun pahatan & bunga tengah */}
      <g fill={light} stroke={dark} strokeWidth="1" opacity=".92">
        <path d={leafHalf} />
        <g transform="scale(-1 1)"><path d={leafHalf} /></g>
        <path d={flower} fill={light} />
      </g>
      {/* Garis sulur ukel timbul */}
      <g fill="none" stroke={light} strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
        <path d={scrollHalf} />
        <g transform="scale(-1 1)"><path d={scrollHalf} /></g>
      </g>
      <circle cx="0" cy="0" r="2.2" fill={dark} />
    </g>
  );
}

// 2. Mahkota Ukir Jepara / Gunungan (untuk atas lemari, kursi ukir, kepala ranjang, cermin)
function JeparaCrest({ cx, y, width, height = 22, fill, dark, light }) {
  const sx = Math.max(0.25, width / 140);
  const sy = Math.max(0.35, height / 28);
  const body =
    'M-68 0 C-56 -2 -48 -14 -34 -12 C-22 -10 -16 -24 0 -27 ' +
    'C16 -24 22 -10 34 -12 C48 -14 56 -2 68 0 Z';
  const flourish =
    'M6 -6 C14 -16 24 -15 30 -8 C35 -3 42 -9 48 -6 C54 -3 58 -1 62 0 ' +
    'M14 -12 C18 -19 26 -18 27 -12';
  return (
    <g transform={`translate(${cx} ${y}) scale(${sx} ${sy})`}>
      <path d={body} fill={fill} stroke={dark} strokeWidth="1.6" strokeLinejoin="round" />
      <g fill="none" stroke={dark} strokeWidth="2" strokeLinecap="round" transform="translate(0 0.8)">
        <path d={flourish} />
        <g transform="scale(-1 1)"><path d={flourish} /></g>
      </g>
      <g fill="none" stroke={light} strokeWidth="1.35" strokeLinecap="round">
        <path d={flourish} />
        <g transform="scale(-1 1)"><path d={flourish} /></g>
      </g>
      {/* Kuncup bunga teratai puncak mahkota */}
      <path d="M0 -23 C4 -17 4 -11 0 -7 C-4 -11 -4 -17 0 -23 Z" fill={light} stroke={dark} strokeWidth="1" />
      <path d="M-8 -13 C-4 -16 -1 -12 0 -8 C1 -12 4 -16 8 -13 C5 -8 2 -7 0 -7 C-2 -7 -5 -8 -8 -13 Z" fill={light} stroke={dark} strokeWidth="0.9" />
    </g>
  );
}

// 3. Medali Ukiran Panel Tengah + Sulur Sudut (untuk pintu lemari, sandaran kursi, kepala ranjang)
function JeparaPanelMedallion({ cx, cy, w, h, dark, light }) {
  const s = Math.max(0.24, Math.min(w / 62, h / 78));
  const petal =
    'M0 -22 C7 -14 8 -6 0 0 C-8 -6 -7 -14 0 -22 Z ' +
    'M0 22 C7 14 8 6 0 0 C-8 6 -7 14 0 22 Z ' +
    'M-18 0 C-11 -6 -5 -6 0 0 C-5 6 -11 6 -18 0 Z ' +
    'M18 0 C11 -6 5 -6 0 0 C5 6 11 6 18 0 Z';
  const vine =
    'M5 -10 C14 -20 22 -18 22 -8 C22 -2 15 0 12 -4 ' +
    'M5 10 C14 20 22 18 22 8 C22 2 15 0 12 4';
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <g fill="none" stroke={dark} strokeWidth="2.4" strokeLinecap="round" transform="translate(0 1)">
        <path d={vine} />
        <g transform="scale(-1 1)"><path d={vine} /></g>
      </g>
      <g fill="none" stroke={light} strokeWidth="1.5" strokeLinecap="round">
        <path d={vine} />
        <g transform="scale(-1 1)"><path d={vine} /></g>
      </g>
      <path d={petal} fill={light} stroke={dark} strokeWidth="1.2" opacity=".92" />
      <circle cx="0" cy="0" r="3.4" fill={dark} />
      <circle cx="0" cy="0" r="1.4" fill={light} />
    </g>
  );
}

// 4. Ornamen Sudut Ukir Lengkung (untuk sudut bingkai cermin & pintu lemari)
function JeparaCorner({ x, y, sx = 1, sy = 1, size = 16, dark, light }) {
  const sc = size / 24;
  const p =
    'M0 0 L22 0 C17 3 13 6 11 10 C9 6 6 9 10 11 C6 13 3 17 0 22 Z ' +
    'M4 4 C10 4 14 8 15 14 M4 4 C4 10 8 14 14 15';
  return (
    <g transform={`translate(${x} ${y}) scale(${sx * sc} ${sy * sc})`}>
      <path d={p} fill={light} stroke={dark} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity=".92" />
    </g>
  );
}

// 5. Kaki Lengkung Ukir Klasik (Cabriole) untuk meja & kursi ukir
function CarvedCabrioleLeg({ x, y, w, h, flip = false, fill, dark, light }) {
  const cx = x + w / 2;
  const dir = flip ? -1 : 1;
  const p = [
    `M${cx - w * 0.55 * dir} ${y}`,
    `L${cx + w * 0.55 * dir} ${y}`,
    `C${cx + w * 0.72 * dir} ${y + h * 0.22} ${cx + w * 0.12 * dir} ${y + h * 0.62} ${cx + w * 0.36 * dir} ${y + h * 0.92}`,
    `C${cx + w * 0.48 * dir} ${y + h} ${cx + w * 0.05 * dir} ${y + h} ${cx - w * 0.22 * dir} ${y + h}`,
    `C${cx - w * 0.35 * dir} ${y + h * 0.88} ${cx - w * 0.16 * dir} ${y + h * 0.52} ${cx - w * 0.52 * dir} ${y + h * 0.22}`,
    'Z',
  ].join(' ');
  const scroll = `M${cx - w * 0.2 * dir} ${y + h * 0.12} C${cx + w * 0.32 * dir} ${y + h * 0.18} ${cx + w * 0.25 * dir} ${y + h * 0.34} ${cx - w * 0.05 * dir} ${y + h * 0.36}`;
  return (
    <g>
      <path d={p} fill={fill} stroke={dark} strokeWidth="1.2" strokeLinejoin="round" />
      <path d={scroll} fill="none" stroke={light} strokeWidth="1.4" strokeLinecap="round" opacity=".9" />
    </g>
  );
}

function Meja({ dims, o: rawOpts, c, sheen, view, showScale, pid }) {
  const o = effectiveTableOpts(rawOpts);
  const { w = 150, d = 80, h = 75 } = dims;
  const isSide = view === 'side';
  const versi = o.versi || 'Meja Belajar / Kerja';
  const isRias = versi === 'Meja Rias';
  const isTamu = versi === 'Meja Tamu';
  const isBelajar = versi === 'Meja Belajar / Kerja';
  const isMakan = versi === 'Meja Makan';
  const isCarved = o.ukiran === 'Ukiran Jepara';
  const dark = shade(c, -34);
  const light = shade(c, 32);

  /* ================================================================ */
  /* 1. MEJA RIAS 2D (SESUAI FOTO SHOWROOM POLOS & UKIRAN JEPARA)     */
  /* ================================================================ */
  if (isRias) {
    const upperHcm = Math.round(Math.max(84, Math.min(108, h * 1.32)));
    const totalHcm = h + upperHcm;
    const span = isSide ? d : w;
    const s = Math.min(265 / span, 204 / Math.max(totalHcm, 170), 1.32);
    const W = span * s;
    const H = h * s;
    const upperH = upperHcm * s;
    const x0 = CX - W / 2;
    const deskTop = FLOOR - H;
    const totalTop = deskTop - upperH;
    const topT = Math.max(4, 3.6 * s);
    const apronH = Math.max(10, 13 * s);
    const pedHcm = isCarved ? h + 3 : Math.max(46, h - 7);
    const pedH = pedHcm * s;
    const pedTop = FLOOR - pedH;
    const plinthH = Math.max(4, 5 * s);
    const corniceH = Math.max(4, (isCarved ? 6.8 : 3.8) * s);

    if (isSide) {
      const towerD = Math.min(24, d * 0.48) * s;
      const shelfCount = isCarved ? 3 : 2;
      const miniH = isCarved ? 0 : Math.max(9, 12 * s);
      const shelfStartY = pedTop - miniH;
      const openH = Math.max(24, shelfStartY - totalTop - 4);

      return (
        <g>
          {showScale && <HumanScale scale={s} x={Math.max(32, x0 - 38)} />}
          <Shadow w={W + 10} />

          {/* Menara rak kosmetik & cermin tampak samping (sisi belakang) */}
          <R x={x0} y={totalTop} w={towerD} h={Math.max(24, pedTop - totalTop)} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={1.5} />
          <R x={x0 + 3} y={totalTop + 3} w={Math.max(4, towerD - 6)} h={Math.max(18, pedTop - totalTop - 6)} fill="#EFE3CE" stroke={dark} sw={0.8} opacity=".85" />
          {Array.from({ length: shelfCount }).map((_, idx) => {
            const sy = shelfStartY - ((idx + 1) * openH) / (shelfCount + 1);
            return <R key={idx} x={x0 + 2} y={sy} w={Math.max(4, towerD - 4)} h={2.6} fill={`url(#${pid}-wood)`} stroke={dark} sw={0.6} />;
          })}
          {!isCarved && (
            <R x={x0 + 2} y={pedTop - miniH} w={Math.max(4, towerD - 4)} h={miniH} fill={`url(#${pid}-wood)`} stroke={dark} sw={0.9} />
          )}

          {/* Lis mahkota atas */}
          <R x={x0 - 2} y={totalTop - corniceH} w={towerD + 6} h={corniceH} fill={isCarved ? shade(c, -8) : dark} stroke={dark} sw={1} rx={1.5} />

          {/* Bodi meja & kabinet samping */}
          <R x={x0 + 2} y={FLOOR - plinthH} w={W - 4} h={plinthH} fill={dark} />
          <R x={x0} y={pedTop + topT} w={W} h={Math.max(16, pedH - topT - plinthH)} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={1.5} />
          <R x={x0 - 1.5} y={pedTop} w={W + 3} h={topT} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={2} />
          {!isCarved && (
            <line x1={x0} x2={x0 + W} y1={deskTop} y2={deskTop} stroke={dark} strokeWidth="1.2" strokeDasharray="3 2" opacity=".7" />
          )}
          {sheen === 'glossy' && <R x={x0 + 1} y={pedTop + 1} w={W - 2} h={2} fill="#fff" opacity=".35" />}

          <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Lebar ${d} cm`} />
          <VDim y1={totalTop - corniceH} y2={FLOOR} x={x0 + W + 16} label={`T ±${totalHcm} cm`} />
        </g>
      );
    }

    // TAMPAK DEPAN MEJA RIAS ASIMETRIS
    const towerW = Math.max(26 * s, W * 0.36);
    const deskW = Math.max(40, W - towerW);
    const deskX = x0;
    const towerX = x0 + deskW;
    const legW = Math.max(4.5, (isCarved ? 4.4 : 3.6) * s);
    const frameT = Math.max(4.5, (isCarved ? 6.4 : 4.2) * s);

    // Bangku kolong meja
    const stoolW = Math.min(38 * s, Math.max(20, deskW - legW * 2 - 12));
    const stoolH = Math.min(44 * s, Math.max(20, H - apronH - topT - 10));
    const stoolX = deskX + (deskW - stoolW) / 2;
    const stoolTop = FLOOR - stoolH;

    // Menara rak kanan
    const rackH = Math.max(30, pedTop - totalTop);
    const miniH = isCarved ? 0 : Math.max(9, 12 * s);
    const shelfCount = isCarved ? 3 : 2;
    const shelfStartY = pedTop - miniH;
    const openH = Math.max(24, shelfStartY - totalTop - 4);
    const pedBodyH = Math.max(16, pedH - topT - plinthH);

    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(24, x0 - 34)} />}
        <Shadow w={W + 10} />

        {/* Bangku kolong meja rias */}
        <g>
          <R x={stoolX + 2} y={stoolTop + 4} w={3.8} h={stoolH - 4} fill={shade(c, -22)} rx={1} />
          <R x={stoolX + stoolW - 5.8} y={stoolTop + 4} w={3.8} h={stoolH - 4} fill={shade(c, -22)} rx={1} />
          <R x={stoolX + 5} y={stoolTop + 4} w={stoolW - 10} h={6} fill={shade(c, -14)} />
          <R x={stoolX} y={stoolTop} w={stoolW} h={4.5} fill={`url(#${pid}-wood)`} stroke={dark} sw={0.9} rx={1.5} />
        </g>

        {/* Kaki / Panel Meja Kiri */}
        <R x={deskX + 1} y={deskTop + topT} w={legW} h={H - topT} fill={shade(c, -18)} stroke={dark} sw={0.9} rx={1} />
        <R x={deskX + deskW - legW - 1} y={deskTop + topT} w={legW} h={H - topT} fill={shade(c, -18)} stroke={dark} sw={0.9} rx={1} />

        {/* 1 Laci Lebar Meja Kiri */}
        <R
          x={deskX + legW + 1.5}
          y={deskTop + topT + 1}
          w={Math.max(10, deskW - legW * 2 - 3)}
          h={apronH - 2}
          fill={`url(#${pid}-wood)`}
          stroke={dark}
          sw={1.1}
          rx={1.5}
        />
        {isCarved ? (
          <JeparaScrollBorder
            cx={deskX + deskW / 2}
            cy={deskTop + topT + apronH / 2}
            width={Math.max(28, deskW - legW * 2 - 12)}
            height={Math.max(7, apronH * 0.6)}
            dark={dark}
            light={light}
          />
        ) : (
          <R x={deskX + deskW / 2 - 5} y={deskTop + topT + apronH / 2 - 1.5} w={10} h={3} fill={dark} rx={1} />
        )}

        {/* Daun Meja Kiri */}
        <R x={deskX - 1.5} y={deskTop} w={deskW + 2} h={topT} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={2} />

        {/* Kabinet Pedestal Kanan */}
        <R x={towerX + 1} y={FLOOR - plinthH} w={towerW - 2} h={plinthH} fill={dark} />
        <R x={towerX} y={pedTop + topT} w={towerW} h={pedBodyH} fill={shade(c, -8)} stroke={dark} sw={1.2} rx={1.5} />
        {isCarved ? (
          (() => {
            const topDrH = Math.min(14 * s, pedBodyH * 0.25);
            const doorY = pedTop + topT + topDrH + 2;
            const doorH = Math.max(14, pedBodyH - topDrH - 5);
            return (
              <g>
                <R x={towerX + 2.5} y={pedTop + topT + 1.5} w={towerW - 5} h={topDrH - 1.5} fill={`url(#${pid}-wood)`} stroke={dark} sw={1} rx={1.2} />
                <JeparaScrollBorder cx={towerX + towerW / 2} cy={pedTop + topT + topDrH / 2 + 0.5} width={towerW - 10} height={6} dark={dark} light={light} />
                <R x={towerX + 2.5} y={doorY} w={towerW - 5} h={doorH} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={1.5} />
                <JeparaPanelMedallion cx={towerX + towerW / 2} cy={doorY + doorH / 2} w={towerW - 10} h={doorH - 10} dark={dark} light={light} />
                <circle cx={towerX + 7} cy={doorY + doorH * 0.45} r="2.2" fill="#C9A227" />
              </g>
            );
          })()
        ) : (
          [0, 1].map((idx) => {
            const drH = (pedBodyH - 4) / 2;
            const dy = pedTop + topT + 2 + idx * drH;
            return (
              <g key={idx}>
                <R x={towerX + 2.5} y={dy} w={towerW - 5} h={drH - 2} fill={`url(#${pid}-wood)`} stroke={dark} sw={1} rx={1.2} />
                <R x={towerX + towerW / 2 - 4.5} y={dy + drH / 2 - 2} w={9} h={3} fill={dark} rx={1} />
              </g>
            );
          })
        )}
        <R x={towerX - 1} y={pedTop} w={towerW + 3} h={topT} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={2} />

        {/* Cermin Persegi Panjang di Kiri */}
        <R x={deskX} y={totalTop} w={deskW} h={upperH} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={1.5} />
        <R
          x={deskX + frameT}
          y={totalTop + frameT}
          w={Math.max(12, deskW - frameT * 2)}
          h={Math.max(16, upperH - frameT * 2)}
          fill={`url(#${pid}-glass)`}
          stroke={dark}
          sw={1}
        />
        <g stroke="#fff" strokeWidth="2.2" opacity=".62" strokeLinecap="round">
          <line x1={deskX + frameT + 6} x2={deskX + frameT + 20} y1={totalTop + frameT + 22} y2={totalTop + frameT + 8} />
          <line x1={deskX + frameT + 6} x2={deskX + frameT + 28} y1={totalTop + frameT + 38} y2={totalTop + frameT + 16} />
        </g>
        {isCarved && (
          <>
            <JeparaScrollBorder cx={deskX + deskW / 2} cy={totalTop + frameT / 2} width={deskW - 8} height={Math.max(6, frameT * 0.85)} dark={dark} light={light} />
            <JeparaScrollBorder cx={deskX + deskW / 2} cy={deskTop - frameT / 2} width={deskW - 8} height={Math.max(6, frameT * 0.85)} dark={dark} light={light} />
            <JeparaCorner x={deskX + frameT} y={totalTop + frameT} size={11} dark={dark} light={light} />
            <JeparaCorner x={deskX + deskW - frameT} y={totalTop + frameT} sx={-1} size={11} dark={dark} light={light} />
          </>
        )}

        {/* Menara Rak Kosmetik Terbuka di Kanan */}
        <R x={towerX} y={totalTop} w={towerW} h={rackH} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={1} />
        <R x={towerX + 3.5} y={totalTop + 3.5} w={Math.max(8, towerW - 7)} h={Math.max(16, rackH - 6)} fill="#EFE3CE" stroke={dark} sw={0.8} />
        {Array.from({ length: shelfCount }).map((_, idx) => {
          const sy = shelfStartY - ((idx + 1) * openH) / (shelfCount + 1);
          return <R key={idx} x={towerX + 3.5} y={sy} w={Math.max(8, towerW - 7)} h={3} fill={`url(#${pid}-wood)`} stroke={dark} sw={0.7} />;
        })}
        {!isCarved && (
          <g>
            <R x={towerX + 3.5} y={pedTop - miniH} w={Math.max(8, towerW - 7)} h={miniH - 1} fill={`url(#${pid}-wood)`} stroke={dark} sw={0.9} rx={1} />
            <circle cx={towerX + towerW / 2} cy={pedTop - miniH / 2} r="1.8" fill={dark} />
          </g>
        )}

        {/* Mahkota / Lis Cornice Menyatu di Puncak */}
        <R x={x0 - 3} y={totalTop - corniceH} w={W + 6} h={corniceH} fill={isCarved ? `url(#${pid}-wood)` : dark} stroke={dark} sw={1.1} rx={1.5} />
        {isCarved && (
          <JeparaScrollBorder cx={CX} cy={totalTop - corniceH / 2} width={W - 8} height={Math.max(6, corniceH * 0.85)} dark={dark} light={light} />
        )}
        {sheen === 'glossy' && <R x={deskX + 2} y={deskTop + 1} w={deskW - 4} h={1.8} fill="#fff" opacity=".36" />}

        <HDim x1={x0 - 2} x2={x0 + W + 2} y={FLOOR + 14} label={`Panjang ${w} cm (Meja T ${h} cm)`} />
        <VDim y1={totalTop - corniceH} y2={FLOOR} x={x0 + W + 14} label={`T ±${totalHcm} cm`} />
      </g>
    );
  }

  /* ================================================================ */
  /* 2. MEJA TAMU (RENDAH + KACA UKIR), MEJA BELAJAR, & MEJA MAKAN 2D */
  /* ================================================================ */
  const span = isSide ? d : w;
  const maxScaleForHuman = showScale ? 204 / 170 : 2.1;
  const s = Math.min(275 / span, 155 / Math.max(h, 35), maxScaleForHuman);
  const W = span * s;
  const H = h * s;
  const x0 = CX - W / 2;
  const top = FLOOR - H;
  const th = Math.max(6, (isMakan ? 5.8 : isTamu ? 4.4 : 4.8) * s);
  const legH = Math.max(12, H - th);
  const apronH = Math.min((isTamu ? 14.5 : 15) * s, legH * (isTamu ? 0.44 : 0.36));
  const lw = Math.max(6.5, (o.kaki === 'Ukir Klasik' ? 8.5 : isMakan ? 7.2 : isTamu ? 6.8 : 5.8) * s);
  const hasDrawers = !isSide && o.laci === '2 Laci';
  const riserH = isBelajar ? Math.max(8, 12 * s) : 0;

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(28, x0 - 36)} />}
      <Shadow w={W} />

      {/* Mini Pratinjau Tampak Atas Khusus Meja Tamu (Bingkai Kaca + Ukiran Jepara) */}
      {isTamu && !isSide && (
        <g transform="translate(322 12)">
          <rect width="92" height="54" rx="7" fill="#FFFDF8" stroke="#D8C7AE" strokeWidth="1.1" />
          <text x="46" y="12" textAnchor="middle" fill="#7A4A2B" fontSize="6.8" fontWeight="700">
            {isCarved ? 'TOP KACA UKIR' : 'TOP BINGKAI KACA'}
          </text>
          <rect x="11" y="17" width="70" height="30" rx="2.5" fill={`url(#${pid}-wood)`} stroke={dark} strokeWidth="1" />
          <rect x="17" y="22" width="58" height="20" rx="1.5" fill={shade(c, 12)} stroke={dark} strokeWidth="0.7" />
          {isCarved && <JeparaScrollBorder cx={46} cy={32} width={50} height={14} dark={dark} light={light} />}
          <rect x="17" y="22" width="58" height="20" rx="1.5" fill={`url(#${pid}-glass)`} opacity=".48" />
          <line x1="21" x2="31" y1="39" y2="25" stroke="#fff" strokeWidth="1.6" opacity=".7" strokeLinecap="round" />
        </g>
      )}

      {/* Ciri khas Meja Belajar / Kerja: Rak monitor atas + papan belakang */}
      {isBelajar &&
        (isSide ? (
          <>
            <R x={x0 + 3} y={top - riserH} w={Math.min(22 * s, W * 0.34)} h={3.2} fill={`url(#${pid}-wood)`} stroke={dark} sw={0.9} rx={1} />
            <R x={x0 + 4} y={top - riserH + 3} w={3.2} h={riserH - 3} fill={dark} />
            <R x={x0 + 8 + lw} y={top + th + apronH - 2} w={3.5} h={Math.max(10, legH * 0.44)} fill={shade(c, -16)} stroke={dark} sw={0.8} />
          </>
        ) : (
          <>
            {(() => {
              const rW = Math.min(W - 14, W * 0.72);
              const rX = CX - rW / 2;
              return (
                <g>
                  <R x={rX + 2} y={top - riserH + 3} w={3.5} h={riserH - 3} fill={dark} />
                  <R x={rX + rW - 5.5} y={top - riserH + 3} w={3.5} h={riserH - 3} fill={dark} />
                  <R x={rX} y={top - riserH} w={rW} h={3.5} fill={`url(#${pid}-wood)`} stroke={dark} sw={0.9} rx={1} />
                </g>
              );
            })()}
            <R
              x={x0 + 6 + lw}
              y={top + th + apronH - 2}
              w={Math.max(10, W - 12 - 2 * lw)}
              h={Math.max(12, legH * 0.44)}
              fill={shade(c, -16)}
              stroke={dark}
              sw={0.9}
              opacity=".88"
            />
          </>
        ))}

      {/* Model Kaki */}
      {o.kaki === 'Silang (X)' ? (
        <g stroke={shade(c, -22)} strokeWidth={Math.max(6, lw * 1.05)} strokeLinecap="round">
          <line x1={x0 + 12} y1={top + th + 2} x2={x0 + W * 0.34} y2={FLOOR - 2} />
          <line x1={x0 + W * 0.34} y1={top + th + 2} x2={x0 + 12} y2={FLOOR - 2} />
          <line x1={x0 + W - 12} y1={top + th + 2} x2={x0 + W * 0.66} y2={FLOOR - 2} />
          <line x1={x0 + W * 0.66} y1={top + th + 2} x2={x0 + W - 12} y2={FLOOR - 2} />
        </g>
      ) : o.kaki === 'Ukir Klasik' || (isTamu && isCarved) ? (
        <>
          <CarvedCabrioleLeg x={x0 + 6} y={top + th} w={lw} h={legH} fill={shade(c, -16)} dark={dark} light={light} />
          <CarvedCabrioleLeg x={x0 + W - 6 - lw} y={top + th} w={lw} h={legH} flip fill={shade(c, -16)} dark={dark} light={light} />
        </>
      ) : (
        <>
          <R x={x0 + 6} y={top + th} w={lw} h={legH} fill={shade(c, -20)} rx={1.5} />
          <R x={x0 + W - 6 - lw} y={top + th} w={lw} h={legH} fill={shade(c, -20)} rx={1.5} />
        </>
      )}

      {/* Ciri khas Meja Makan: palang penguat H di bagian bawah */}
      {isMakan && o.kaki !== 'Silang (X)' && (
        <R
          x={x0 + 6 + lw}
          y={FLOOR - legH * 0.24}
          w={Math.max(8, W - 12 - 2 * lw)}
          h={Math.max(4.5, 4 * s)}
          fill={dark}
          rx={1}
        />
      )}

      {/* Apron */}
      {isCarved ? (
        <path
          d={`M${x0 + 6 + lw} ${top + th} L${x0 + W - 6 - lw} ${top + th} L${x0 + W - 6 - lw} ${top + th + apronH + 3} Q${CX + W * 0.2} ${top + th + apronH - 2} ${CX} ${top + th + apronH + 7} Q${CX - W * 0.2} ${top + th + apronH - 2} ${x0 + 6 + lw} ${top + th + apronH + 3} Z`}
          fill={shade(c, -10)}
          stroke={dark}
          strokeWidth="1.2"
        />
      ) : (
        <R x={x0 + 6 + lw} y={top + th} w={Math.max(8, W - 12 - 2 * lw)} h={apronH} fill={shade(c, -10)} />
      )}

      {/* Lis ukiran bawah apron khusus Meja Tamu ukiran */}
      {isTamu && isCarved && (
        <JeparaScrollBorder
          cx={CX}
          cy={top + th + apronH + 3}
          width={Math.max(40, W - 20 - 2 * lw)}
          height={7}
          dark={dark}
          light={light}
        />
      )}

      {/* Laci (2 laci) */}
      {hasDrawers &&
        [0, 1].map((i) => {
          const areaW = Math.max(24, W - 20 - 2 * lw);
          const dw = areaW / 2 - 4;
          const dx = x0 + 10 + lw + i * (areaW / 2) + 2;
          return (
            <g key={i}>
              <R x={dx} y={top + th + 2} w={dw} h={Math.max(7, apronH - 4)} fill={shade(c, 8)} stroke={dark} sw={1.1} rx={1.8} />
              <circle cx={dx + dw / 2} cy={top + th + apronH / 2} r="2.4" fill="#C9A227" />
            </g>
          );
        })}

      {isCarved && !hasDrawers && (
        <JeparaScrollBorder
          cx={CX}
          cy={top + th + apronH * 0.56}
          width={Math.max(45, W - 24 - 2 * lw)}
          height={Math.max(9, apronH * 0.7)}
          dark={dark}
          light={light}
        />
      )}

      {o.rakBawah && (
        <R x={x0 + 6 + lw} y={FLOOR - legH * 0.26} w={Math.max(8, W - 12 - 2 * lw)} h={Math.max(4.5, 3 * s)} fill={shade(c, -6)} stroke={dark} sw={1} />
      )}

      {/* Daun Meja (Meja Tamu menampilkan kilau panel kaca di bagian tengah bingkai) */}
      <R x={x0 - 3} y={top} w={W + 6} h={th} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={2.5} />
      {isTamu && (
        <R
          x={x0 + Math.max(8, W * 0.1)}
          y={top + 0.5}
          w={Math.max(12, W * 0.8)}
          h={Math.max(2.2, th * 0.38)}
          fill={`url(#${pid}-glass)`}
          opacity=".85"
          rx={1}
        />
      )}
      {sheen === 'glossy' && <R x={x0} y={top + 1.5} w={W} h={Math.max(2, th * 0.3)} fill="#fff" opacity={0.34} rx={3} />}

      <HDim x1={x0 - 3} x2={x0 + W + 3} y={FLOOR + 14} label={isSide ? `Lebar ${d} cm` : `Panjang ${w} cm`} />
      <VDim y1={top - riserH} y2={FLOOR} x={x0 + W + 16} label={`T ${h} cm`} />
    </g>
  );
}

/* ================================================================== */
/* 2. KURSI (Tampak Depan & Tampak Samping)                            */
/* ================================================================== */
function Kursi({ dims, o, c, sheen, view, showScale, pid }) {
  const { w = 52 } = dims;
  // tinggi dudukan (kaki) & tinggi sandaran diatur terpisah; h = tinggi total
  const { sh: seatH, total: h } = chairHeights(dims);
  const d = 50;
  const isSide = view === 'side';
  const span = isSide ? d : w;
  const s = Math.min(240 / span, 158 / h, 2.4);
  const W = span * s;
  const H = h * s;
  const x0 = CX - W / 2;
  const topY = FLOOR - H;
  const seatY = FLOOR - seatH * s;
  const th = Math.max(6, 4 * s);
  const pw = Math.max(6, 4.2 * s);
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const backH = 0.78 * (h - seatH) * s;
  const isCarved = o.ukiran === 'Ukiran Jepara';
  const kainHex = CUSHION_COLORS.find((x) => x.key === o.warnaKain)?.hex || '#EBE0CC';

  if (isSide) {
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(36, x0 - 40)} />}
        <Shadow w={W} />
        <R x={x0} y={topY} w={pw} h={H} fill={shade(c, -20)} rx={2} />
        {isCarved ? (
          <CarvedCabrioleLeg x={x0 + W - pw} y={seatY + th} w={pw * 1.15} h={FLOOR - seatY - th} flip fill={shade(c, -16)} dark={dark} light={light} />
        ) : (
          <R x={x0 + W - pw} y={seatY} w={pw} h={FLOOR - seatY} fill={shade(c, -20)} rx={2} />
        )}
        {o.armrest && (
          <>
            <R x={x0 + pw} y={seatY - 21 * s} w={W - pw} h={pw * 0.9} fill={shade(c, 8)} stroke={dark} sw={0.8} rx={3} />
            <R x={x0 + W - pw} y={seatY - 21 * s} w={pw} h={21 * s} fill={shade(c, -20)} rx={2} />
          </>
        )}
        <R x={x0} y={seatY} w={W + 2} h={th} fill={`url(#${pid}-wood)`} stroke={dark} sw={1} rx={2} />
        {o.bantalan === 'Pakai Jok' && (
          <R x={x0 + pw} y={seatY - 6 * s} w={W - pw} h={6 * s} fill={kainHex} stroke={shade(kainHex, -25)} sw={1} rx={5} />
        )}
        <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Kedalaman ±${d} cm`} />
        <VDim y1={topY} y2={FLOOR} x={x0 + W + 14} label={`T ${h} cm`} />
      </g>
    );
  }

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(36, x0 - 40)} />}
      <Shadow w={W} />

      {/* Tiang & Kaki */}
      <R x={x0} y={topY + 4} w={pw} h={seatY - topY} fill={shade(c, -20)} rx={2} />
      <R x={x0 + W - pw} y={topY + 4} w={pw} h={seatY - topY} fill={shade(c, -20)} rx={2} />
      {isCarved ? (
        <>
          <CarvedCabrioleLeg x={x0} y={seatY + th} w={pw * 1.1} h={FLOOR - seatY - th} fill={shade(c, -16)} dark={dark} light={light} />
          <CarvedCabrioleLeg x={x0 + W - pw * 1.1} y={seatY + th} w={pw * 1.1} h={FLOOR - seatY - th} flip fill={shade(c, -16)} dark={dark} light={light} />
        </>
      ) : (
        <>
          <R x={x0} y={seatY + th} w={pw} h={FLOOR - seatY - th} fill={shade(c, -20)} rx={2} />
          <R x={x0 + W - pw} y={seatY + th} w={pw} h={FLOOR - seatY - th} fill={shade(c, -20)} rx={2} />
        </>
      )}

      {/* Mahkota Ukiran Jepara di Puncak Sandaran */}
      {isCarved && (
        <JeparaCrest cx={CX} y={topY + 6} width={W * 0.96} height={Math.max(15, 16 * s * 0.65)} fill={`url(#${pid}-wood)`} dark={dark} light={light} />
      )}

      {/* Sandaran */}
      <R
        x={x0 + pw}
        y={topY + 5}
        w={W - 2 * pw}
        h={backH}
        fill={o.sandaran === 'Anyaman Rotan' ? '#DFC293' : `url(#${pid}-wood)`}
        stroke={dark}
        sw={1.2}
        rx={4}
      />
      {o.sandaran === 'Jeruji' && (
        <g stroke={dark} strokeWidth="1.8">
          {[-2, -1, 0, 1, 2].map((i) => (
            <line key={i} x1={CX + i * W * 0.14} x2={CX + i * W * 0.14} y1={topY + 9} y2={topY + backH} />
          ))}
        </g>
      )}
      {o.sandaran === 'Anyaman Rotan' && (
        <R x={x0 + pw + 4} y={topY + 9} w={W - 2 * pw - 8} h={backH - 8} fill="none" stroke="#9C753C" sw={1.2} dash="3 3" rx={2} />
      )}
      {/* Medali Ukiran Jepara di Tengah Sandaran */}
      {isCarved && (
        <JeparaPanelMedallion
          cx={CX}
          cy={topY + 5 + backH / 2}
          w={W - 2 * pw - 8}
          h={backH - 10}
          dark={dark}
          light={light}
        />
      )}

      {/* Armrest */}
      {o.armrest && (
        <>
          <R x={x0 - pw * 0.45} y={seatY - 20 * s} w={pw * 1.45} h={20 * s} fill={shade(c, -8)} stroke={dark} sw={0.8} rx={3} />
          <R x={x0 + W - pw} y={seatY - 20 * s} w={pw * 1.45} h={20 * s} fill={shade(c, -8)} stroke={dark} sw={0.8} rx={3} />
        </>
      )}

      {/* Dudukan & Apron Ukir */}
      <R x={x0 - 2} y={seatY} w={W + 4} h={th} fill={`url(#${pid}-wood)`} stroke={dark} sw={1} rx={2} />
      {isCarved && (
        <JeparaScrollBorder cx={CX} cy={seatY + th + 6} width={W - 16} height={10} dark={dark} light={light} />
      )}
      {sheen === 'glossy' && <R x={x0} y={seatY + 1} w={W} h={2} fill="#fff" opacity=".34" />}
      {o.bantalan === 'Pakai Jok' && (
        <R x={x0 + 3} y={seatY - 6 * s} w={W - 6} h={6 * s} fill={kainHex} stroke={shade(kainHex, -25)} sw={1.1} rx={6} />
      )}

      <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Lebar ${w} cm`} />
      <VDim y1={topY} y2={FLOOR} x={x0 + W + 14} label={`T ${h} cm`} />
    </g>
  );
}

/* ================================================================== */
/* 3. LEMARI (Tampak Depan & Tata Ruang Dalam)                         */
/* ================================================================== */
function Lemari({ dims, o, c, sheen, view, showScale, pid }) {
  const { w = 155, h = 205, d = 58 } = dims;
  const isSide = view === 'side';
  const isInside = view === 'inside';
  const span = isSide ? d : w;
  const s = Math.min(275 / span, 165 / h, 2.0);
  const W = span * s;
  const H = h * s;
  const x0 = CX - W / 2;
  const top = FLOOR - H;
  const n = Number(o.pintu || 3);
  const plinth = Math.max(6, 6 * s);
  const crownH = Math.max(7, 5 * s);
  const drawerH = o.laci ? Math.min(24 * s, H * 0.2) : 0;
  const bodyH = H - plinth;
  const doorsH = bodyH - drawerH - crownH - 4;
  const doorW = (W - 8) / n;
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const isCarved = o.ukiran === 'Ukiran Jepara';

  // Tampak Samping (menampilkan perubahan Kedalaman d secara nyata)
  if (isSide) {
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(30, x0 - 38)} />}
        <Shadow w={W + 8} />
        <R x={x0 + 2} y={FLOOR - plinth} w={W - 4} h={plinth} fill={dark} />
        <R x={x0} y={top} w={W} h={bodyH} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.4} rx={2} />
        <R x={x0 - 3} y={top - 1} w={W + 6} h={crownH} fill={shade(c, 12)} stroke={dark} sw={1.1} rx={2} />
        <R x={x0 + 5} y={top + crownH + 6} w={Math.max(4, W - 10)} h={Math.max(10, bodyH - crownH - 12)} fill="none" stroke={dark} sw={1} rx={2} opacity=".55" />
        <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Kedalaman ${d} cm`} />
        <VDim y1={top} y2={FLOOR} x={x0 + W + 14} label={`T ${h} cm`} />
      </g>
    );
  }

  // Tata Ruang Dalam
  if (isInside) {
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(30, x0 - 34)} />}
        <Shadow w={W} />
        <R x={x0} y={top} w={W} h={H} fill="#F5ECD9" stroke={dark} sw={2} rx={2} />
        <R x={x0 - 3} y={top - 1} w={W + 6} h={crownH} fill={shade(c, 8)} stroke={dark} sw={1.2} rx={2} />
        {Array.from({ length: n }).map((_, i) => {
          const dx = x0 + 4 + i * doorW;
          const mid = dx + doorW / 2;
          const isHanging = i < Math.ceil(n / 2);
          const hangerW = Math.min(18, Math.max(10, doorW * 0.45));
          return (
            <g key={i}>
              <R x={dx + 1} y={top + crownH + 2} w={doorW - 2} h={doorsH} fill="#FAF4E8" stroke={shade(c, -15)} sw={1.2} />
              {isHanging ? (
                <>
                  <line x1={dx + 5} x2={dx + doorW - 5} y1={top + crownH + 20} y2={top + crownH + 20} stroke="#8C6239" strokeWidth="2.8" strokeLinecap="round" />
                  <path
                    d={`M${mid} ${top + crownH + 20} L${mid} ${top + crownH + 26} L${mid - hangerW / 2} ${top + crownH + 34} L${mid + hangerW / 2} ${top + crownH + 34} Z`}
                    fill="none"
                    stroke="#7A4A2B"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  {doorW >= 34 && (
                    <text x={mid} y={top + crownH + 46} textAnchor="middle" fill="#7A4A2B" fontSize="6.8" fontWeight="700">
                      Gantung
                    </text>
                  )}
                  <line x1={dx + 4} x2={dx + doorW - 4} y1={top + crownH + doorsH * 0.78} y2={top + crownH + doorsH * 0.78} stroke={shade(c, -15)} strokeWidth="2.2" />
                </>
              ) : (
                [0.2, 0.4, 0.6, 0.8].map((r) => (
                  <line key={r} x1={dx + 4} x2={dx + doorW - 4} y1={top + crownH + doorsH * r} y2={top + crownH + doorsH * r} stroke={shade(c, -15)} strokeWidth="2.2" />
                ))
              )}
            </g>
          );
        })}
        {o.laci && (
          <R x={x0 + 5} y={top + bodyH - drawerH} w={W - 10} h={drawerH - 2} fill="#EFE2C6" stroke={shade(c, -15)} sw={1.2} />
        )}
        <text x={CX} y={top - 8} textAnchor="middle" fill="#7A4A2B" fontSize="9.5" fontWeight="700">
          TATA RUANG DALAM (BISA REQUEST SEKAT)
        </text>
        <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`L ${w} cm · Kedalaman ${d} cm`} />
        <VDim y1={top} y2={FLOOR} x={x0 + W + 14} label={`T ${h} cm`} />
      </g>
    );
  }

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(30, x0 - 34)} />}
      <Shadow w={W} />
      <R x={x0 + 3} y={FLOOR - plinth} w={W - 6} h={plinth} fill={dark} />
      <R x={x0} y={top} w={W} h={bodyH} fill={shade(c, -8)} stroke={dark} sw={1.3} rx={2} />

      {isCarved && (
        <JeparaCrest cx={CX} y={top} width={W * 0.92} height={22} fill={`url(#${pid}-wood)`} dark={dark} light={light} />
      )}

      <R x={x0 - (isCarved ? 6 : 2)} y={top - 1} w={W + (isCarved ? 12 : 4)} h={crownH} fill={shade(c, 12)} stroke={dark} sw={1.1} rx={2} />

      {o.mekanisme === 'Geser (Sliding)' && (
        <line x1={x0 + 4} x2={x0 + W - 4} y1={top + crownH + 1} y2={top + crownH + 1} stroke="#3A2518" strokeWidth="2.4" />
      )}

      {Array.from({ length: n }).map((_, i) => {
        const dx = x0 + 4 + i * doorW;
        const dy = top + crownH + 3;
        const isMid = i === Math.floor(n / 2);
        const isMirror = o.cermin && isMid;
        const hx = i % 2 === 0 ? dx + doorW - 7 : dx + 7;

        return (
          <g key={i}>
            <R
              x={dx + 1}
              y={dy}
              w={doorW - 2}
              h={doorsH}
              fill={isMirror ? `url(#${pid}-glass)` : `url(#${pid}-wood)`}
              stroke={dark}
              sw={1.3}
              rx={2}
            />
            {isMirror && (
              <g stroke="#fff" strokeWidth="2.8" opacity=".68" strokeLinecap="round">
                <line x1={dx + doorW * 0.22} x2={dx + doorW * 0.52} y1={dy + doorsH * 0.16} y2={dy + doorsH * 0.06} />
                <line x1={dx + doorW * 0.18} x2={dx + doorW * 0.62} y1={dy + doorsH * 0.34} y2={dy + doorsH * 0.14} />
              </g>
            )}
            {!isMirror && (
              <R x={dx + 5} y={dy + 7} w={doorW - 10} h={doorsH - 14} fill="none" stroke={dark} sw={1} rx={2} opacity=".7" />
            )}
            {!isMirror && isCarved && (
              <>
                <JeparaPanelMedallion cx={dx + doorW / 2} cy={dy + doorsH / 2} w={doorW - 12} h={doorsH * 0.48} dark={dark} light={light} />
                <JeparaCorner x={dx + 6} y={dy + 8} size={11} dark={dark} light={light} />
                <JeparaCorner x={dx + doorW - 6} y={dy + 8} sx={-1} size={11} dark={dark} light={light} />
                <JeparaCorner x={dx + 6} y={dy + doorsH - 8} sy={-1} size={11} dark={dark} light={light} />
                <JeparaCorner x={dx + doorW - 6} y={dy + doorsH - 8} sx={-1} sy={-1} size={11} dark={dark} light={light} />
              </>
            )}
            <rect x={hx - 1.5} y={dy + doorsH * 0.44} width="3" height="16" rx="1.5" fill="#C9A227" />
          </g>
        );
      })}

      {o.laci &&
        [0, 1].map((i) => {
          const dw = (W - 8) / 2;
          const dx = x0 + 4 + i * dw;
          return (
            <g key={i}>
              <R x={dx + 1} y={top + bodyH - drawerH - 1} w={dw - 2} h={drawerH - 2} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={2} />
              {isCarved && (
                <JeparaScrollBorder cx={dx + dw / 2} cy={top + bodyH - drawerH / 2 - 1} width={dw - 14} height={9} dark={dark} light={light} />
              )}
              <circle cx={dx + dw / 2} cy={top + bodyH - drawerH / 2 - 1} r="2.6" fill="#C9A227" />
            </g>
          );
        })}

      {sheen === 'glossy' && <R x={x0 + 4} y={top + crownH + 3} w={W * 0.24} h={doorsH} fill="#fff" opacity=".13" />}

      <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Lebar ${w} cm`} />
      <VDim y1={top} y2={FLOOR} x={x0 + W + 14} label={`T ${h} cm`} />
    </g>
  );
}

/* ================================================================== */
/* 4. CERMIN (Tampak Depan & Tampak Samping)                           */
/* ================================================================== */
function Cermin({ dims, o, c, view, showScale, pid }) {
  const { w = 75, h = 160 } = dims;
  const isStanding = o.pemasangan === 'Berdiri (Standing)';
  const isVanity = o.pemasangan === 'Meja Rias';

  // Untuk Meja Rias: w = lebar meja total, h = tinggi total lantai sampai puncak cermin (sama persis dengan 3D)
  const tableHcm = isVanity ? Math.min(75, Math.max(36, Math.round(h * 0.5))) : 0;
  const mirrorHcm = isVanity ? Math.max(24, h - tableHcm) : h;
  const mirrorWcm = isVanity ? Math.max(28, Math.min(w - 10, Math.round(w * 0.78))) : w;

  const s = Math.min(230 / w, 175 / h, 2.2);
  const fullW = w * s;
  const tableH = tableHcm * s;
  const tableTop = FLOOR - tableH;
  const W = mirrorWcm * s;
  const H = mirrorHcm * s;
  const cy = isStanding ? FLOOR - H / 2 - 2 : isVanity ? tableTop - H / 2 - 2 : 128;
  const ft = Math.max(5.5, (o.ukiran === 'Ukiran Jepara' ? 8 : 5.5) * s * 0.72);
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const isCarved = o.ukiran === 'Ukiran Jepara';

  if (view === 'side') {
    const sideDcm = isStanding ? Math.max(24, Math.round(h * 0.28)) : isVanity ? 46 : 4;
    const sideW = Math.max(10, sideDcm * s);
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(36, CX - sideW / 2 - 42)} />}
        <Shadow w={sideW + 16} />
        {isStanding ? (
          <g>
            <line x1={CX - sideW * 0.2} y1={FLOOR - H} x2={CX - sideW * 0.4} y2={FLOOR} stroke={shade(c, -10)} strokeWidth={Math.max(6, ft * 0.75)} strokeLinecap="round" />
            <line x1={CX - sideW * 0.24} y1={FLOOR - H * 0.76} x2={CX + sideW * 0.45} y2={FLOOR} stroke={dark} strokeWidth="4.2" strokeLinecap="round" />
          </g>
        ) : isVanity ? (
          <g>
            <R x={CX - sideW / 2 + 2} y={tableTop - H} w={Math.max(6, 4.5 * s)} h={H} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={1.5} />
            <R x={CX - sideW / 2} y={tableTop} w={sideW} h={Math.max(6, 4 * s)} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={2} />
            <R x={CX - sideW / 2 + 3} y={tableTop + Math.max(6, 4 * s)} w={5} h={tableH - Math.max(6, 4 * s)} fill={shade(c, -20)} />
            <R x={CX + sideW / 2 - 8} y={tableTop + Math.max(6, 4 * s)} w={5} h={tableH - Math.max(6, 4 * s)} fill={shade(c, -20)} />
          </g>
        ) : (
          <R x={CX - 5} y={cy - H / 2} w={10} h={H} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={2} />
        )}
        <HDim x1={CX - sideW / 2} x2={CX + sideW / 2} y={FLOOR + 14} label={isStanding ? `Penyangga ±${sideDcm} cm` : isVanity ? 'Kedalaman 46 cm' : 'Tebal ±4 cm'} />
        <VDim y1={isVanity ? tableTop - H : cy - H / 2} y2={isVanity || isStanding ? FLOOR : cy + H / 2} x={CX + sideW / 2 + 22} label={`T ${h} cm`} />
      </g>
    );
  }

  const archPath = (x, y, bw, bh) => {
    const rx = bw / 2;
    const ry = Math.min(bw / 2, bh * 0.46);
    return `M${x} ${y + bh} L${x} ${y + ry} A${rx} ${ry} 0 0 1 ${x + bw} ${y + ry} L${x + bw} ${y + bh} Z`;
  };

  const outerHalfW = isVanity ? fullW / 2 : W / 2;

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(36, CX - outerHalfW - 40)} />}
      {(isStanding || isVanity) && <Shadow w={outerHalfW * 1.9} />}

      {o.led && (
        <ellipse cx={CX} cy={cy} rx={W / 2 + 12} ry={H / 2 + 12} fill="#FDE68A" opacity=".5" filter={`url(#${pid}-glow)`} />
      )}

      {isCarved && (
        <JeparaCrest cx={CX} y={cy - H / 2 + 4} width={W * 0.88} height={Math.min(20, H * 0.24)} fill={`url(#${pid}-wood)`} dark={dark} light={light} />
      )}

      {o.bentuk === 'Oval' ? (
        <>
          <E cx={CX} cy={cy} rx={W / 2} ry={H / 2} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.5} />
          <E cx={CX} cy={cy} rx={Math.max(4, W / 2 - ft)} ry={Math.max(4, H / 2 - ft)} fill={`url(#${pid}-glass)`} stroke={dark} sw={1.2} />
          {isCarved && (
            <g transform={`translate(${CX} ${cy + H / 2 - 2}) scale(1 -0.65)`}>
              <JeparaCrest cx={0} y={0} width={W * 0.65} height={Math.min(18, H * 0.2)} fill={`url(#${pid}-wood)`} dark={dark} light={light} />
            </g>
          )}
        </>
      ) : o.bentuk === 'Lengkung (Arch)' ? (
        <>
          <path d={archPath(CX - W / 2, cy - H / 2, W, H)} fill={`url(#${pid}-wood)`} stroke={dark} strokeWidth="1.5" />
          <path d={archPath(CX - W / 2 + ft, cy - H / 2 + ft, Math.max(8, W - 2 * ft), Math.max(8, H - 2 * ft))} fill={`url(#${pid}-glass)`} stroke={dark} strokeWidth="1.2" />
          {isCarved && (
            <>
              <JeparaCorner x={CX - W / 2 + 2} y={cy + H / 2 - 2} sy={-1} size={14} dark={dark} light={light} />
              <JeparaCorner x={CX + W / 2 - 2} y={cy + H / 2 - 2} sx={-1} sy={-1} size={14} dark={dark} light={light} />
            </>
          )}
        </>
      ) : (
        <>
          <R x={CX - W / 2} y={cy - H / 2} w={W} h={H} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.5} rx={4} />
          <R x={CX - W / 2 + ft} y={cy - H / 2 + ft} w={Math.max(8, W - 2 * ft)} h={Math.max(8, H - 2 * ft)} fill={`url(#${pid}-glass)`} stroke={dark} sw={1.2} rx={2} />
          {isCarved && (
            <>
              <JeparaCorner x={CX - W / 2 + 2} y={cy - H / 2 + 2} size={14} dark={dark} light={light} />
              <JeparaCorner x={CX + W / 2 - 2} y={cy - H / 2 + 2} sx={-1} size={14} dark={dark} light={light} />
              <JeparaCorner x={CX - W / 2 + 2} y={cy + H / 2 - 2} sy={-1} size={14} dark={dark} light={light} />
              <JeparaCorner x={CX + W / 2 - 2} y={cy + H / 2 - 2} sx={-1} sy={-1} size={14} dark={dark} light={light} />
            </>
          )}
        </>
      )}

      {/* Meja Rias di Bawah Cermin (menempel rapat tanpa celah) */}
      {isVanity && (
        <g>
          <R x={CX - W / 2 - 4} y={tableTop - 3} w={W + 8} h={3.5} fill={dark} rx={1} />
          <R x={CX - fullW / 2} y={tableTop} w={fullW} h={Math.max(6, 4.5 * s)} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={2} />
          <R x={CX - fullW / 2 + 4} y={tableTop + Math.max(6, 4.5 * s)} w={fullW - 8} h={Math.min(16, tableH * 0.28)} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={1.5} />
          {isCarved && (
            <JeparaScrollBorder cx={CX} cy={tableTop + Math.max(6, 4.5 * s) + Math.min(8, tableH * 0.14)} width={fullW - 14} height={9} dark={dark} light={light} />
          )}
          <circle cx={CX - fullW * 0.22} cy={tableTop + Math.max(6, 4.5 * s) + Math.min(8, tableH * 0.14)} r="2.2" fill="#C9A227" />
          <circle cx={CX + fullW * 0.22} cy={tableTop + Math.max(6, 4.5 * s) + Math.min(8, tableH * 0.14)} r="2.2" fill="#C9A227" />
          <R x={CX - fullW / 2 + 3} y={tableTop + Math.max(6, 4.5 * s)} w={6} h={tableH - Math.max(6, 4.5 * s)} fill={shade(c, -20)} />
          <R x={CX + fullW / 2 - 9} y={tableTop + Math.max(6, 4.5 * s)} w={6} h={tableH - Math.max(6, 4.5 * s)} fill={shade(c, -20)} />
        </g>
      )}

      <HDim x1={CX - outerHalfW} x2={CX + outerHalfW} y={isVanity || isStanding ? FLOOR + 14 : Math.min(FLOOR + 14, cy + H / 2 + 24)} label={`Lebar ${w} cm`} />
      <VDim y1={cy - H / 2} y2={isVanity || isStanding ? FLOOR : cy + H / 2} x={CX + outerHalfW + 16} label={`T ${h} cm`} />
    </g>
  );
}

/* ================================================================== */
/* 5. KAMAR SET (Tampak Depan & Tampak Samping — Skala Proporsional!)  */
/* ================================================================== */
function Kamar({ o, c, view, showScale, pid }) {
  const { bw, headH, items, gap, totalWidth, maxHeight } = getKamarLayout(o);
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const isCarved = o.headboard === 'Ukiran Jepara';

  if (view === 'side') {
    const s = Math.min(255 / 212, 155 / headH, 1.45);
    const L = 212 * s;
    const H = headH * s;
    const x0 = CX - L / 2;
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(36, x0 - 34)} />}
        <Shadow w={L} />
        <text x={CX} y={24} textAnchor="middle" fill="#7A4A2B" fontSize="10" fontWeight="700">
          TAMPAK SAMPING DIPAN (KASUR {bw} × 200 CM)
        </text>
        <R x={x0} y={FLOOR - H} w={10 * s} h={H} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={3} />
        <R x={x0 + 10 * s} y={FLOOR - 34 * s} w={L - 10 * s} h={22 * s} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} />
        {o.laciDipan ? (
          [0, 1, 2].map((i) => (
            <g key={i}>
              <R x={x0 + 16 * s + i * 60 * s} y={FLOOR - 28 * s} w={54 * s} h={14 * s} fill={shade(c, 8)} stroke={dark} sw={1.1} rx={2} />
              <circle cx={x0 + 43 * s + i * 60 * s} cy={FLOOR - 21 * s} r="2.3" fill="#C9A227" />
            </g>
          ))
        ) : (
          <>
            <R x={x0 + 4} y={FLOOR - 14 * s} w={7 * s} h={14 * s} fill={shade(c, -22)} />
            <R x={x0 + L - 10 * s} y={FLOOR - 14 * s} w={7 * s} h={14 * s} fill={shade(c, -22)} />
          </>
        )}
        <R x={x0 + 11 * s} y={FLOOR - 56 * s} w={L - 14 * s} h={22 * s} fill="#F5F1E8" stroke="#CFC6B3" sw={1.2} rx={4} />
        <R x={x0 + 14 * s} y={FLOOR - 66 * s} w={38 * s} h={11 * s} fill="#fff" stroke="#DED6C4" sw={1.1} rx={6} />
        <HDim x1={x0} x2={x0 + L} y={FLOOR + 14} label="Panjang Ranjang ±210 cm (Kasur 200 cm)" />
        <VDim y1={FLOOR - H} y2={FLOOR} x={x0 + L + 12} label={`T ${headH} cm`} />
      </g>
    );
  }

  // Skala TETAP (0.64 px/cm) khusus Kamar Set agar:
  // 1. Ukuran tempat tidur TIDAK mengecil saat Nakas / Lemari / Meja Rias ditambahkan!
  // 2. Mengubah ukuran kasur (120 -> 160 -> 180 -> 200) benar-benar terlihat makin lebar.
  // 3. Total lebar di bawah terus bertambah secara nyata sesuai isi set.
  const s = 0.64;
  const totalPx = totalWidth * s;
  const startX = CX - totalPx / 2;
  let x = startX;

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(12, startX - 22)} />}
      <Shadow w={totalPx} />

      {items.map((it, idx) => {
        const X = x;
        const Wd = it.w * s;
        const midX = X + Wd / 2;
        x += Wd + gap * s;

        if (it.k === 'bed') {
          const mx = X + 7 * s;
          const mw = bw * s;
          const topY = FLOOR - headH * s;
          return (
            <g key={`${it.k}-${idx}`}>
              {/* Label ukuran unit ranjang */}
              <text x={midX} y={topY - (isCarved ? 18 : 8)} textAnchor="middle" fill="#7A4A2B" fontSize="9.5" fontWeight="700">
                Kasur {bw} cm
              </text>
              {isCarved && (
                <JeparaCrest cx={midX} y={topY + 4} width={Wd * 0.92} height={17} fill={`url(#${pid}-wood)`} dark={dark} light={light} />
              )}
              <R x={X} y={topY + (isCarved ? 3 : 0)} w={Wd} h={headH * s - 10 * s} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.3} rx={5} />
              {o.headboard === 'Busa Jok' && (
                <R x={X + 6 * s} y={FLOOR - (headH - 8) * s} w={Wd - 12 * s} h={(headH - 64) * s} fill="#EAE0CE" stroke="#C6B79C" sw={1.1} rx={4} />
              )}
              {isCarved && (
                <JeparaScrollBorder cx={midX} cy={FLOOR - (headH - 28) * s} width={Wd - 14 * s} height={11} dark={dark} light={light} />
              )}
              <R x={mx - 2 * s} y={FLOOR - 30 * s} w={mw + 4 * s} h={16 * s} fill={shade(c, -20)} />
              {o.laciDipan && (
                <g>
                  <R x={mx + 4 * s} y={FLOOR - 26 * s} w={mw * 0.44} h={10 * s} fill={shade(c, 8)} stroke={dark} sw={1} rx={1.5} />
                  <R x={mx + mw * 0.52} y={FLOOR - 26 * s} w={mw * 0.44} h={10 * s} fill={shade(c, 8)} stroke={dark} sw={1} rx={1.5} />
                </g>
              )}
              <R x={mx} y={FLOOR - 52 * s} w={mw} h={22 * s} fill="#F4EFE5" stroke="#CFC6B3" sw={1.1} rx={3.5} />
              <R x={mx} y={FLOOR - 42 * s} w={mw} h={12 * s} fill="#8FA98D" rx={2.5} />
              <R x={mx + mw * 0.08} y={FLOOR - 62 * s} w={mw * 0.4} h={11 * s} fill="#fff" stroke="#E0D9C9" sw={1} rx={5} />
              <R x={mx + mw * 0.52} y={FLOOR - 62 * s} w={mw * 0.4} h={11 * s} fill="#fff" stroke="#E0D9C9" sw={1} rx={5} />
              <R x={X + 2 * s} y={FLOOR - 14 * s} w={5 * s} h={14 * s} fill={shade(c, -22)} />
              <R x={X + Wd - 7 * s} y={FLOOR - 14 * s} w={5 * s} h={14 * s} fill={shade(c, -22)} />
            </g>
          );
        }

        if (it.k === 'nakas') {
          return (
            <g key={`${it.k}-${idx}`}>
              <text x={midX} y={FLOOR - 54 * s - 6} textAnchor="middle" fill="#8C7A6B" fontSize="8.5" fontWeight="600">
                45
              </text>
              <R x={X} y={FLOOR - 54 * s} w={Wd} h={49 * s} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={2} />
              <R x={X + 4 * s} y={FLOOR - 42 * s} w={Wd - 8 * s} h={14 * s} fill={shade(c, 10)} stroke={dark} sw={0.9} rx={1.5} />
              <circle cx={midX} cy={FLOOR - 35 * s} r="1.8" fill="#C9A227" />
              <R x={X + 3 * s} y={FLOOR - 5 * s} w={4 * s} h={5 * s} fill={shade(c, -22)} />
              <R x={X + Wd - 7 * s} y={FLOOR - 5 * s} w={4 * s} h={5 * s} fill={shade(c, -22)} />
            </g>
          );
        }

        if (it.k === 'lemari') {
          const topY = FLOOR - 195 * s;
          return (
            <g key={`${it.k}-${idx}`}>
              <text x={midX} y={topY - (isCarved ? 17 : 7)} textAnchor="middle" fill="#7A4A2B" fontSize="9" fontWeight="700">
                Lemari 120
              </text>
              {isCarved && <JeparaCrest cx={midX} y={topY} width={Wd * 0.9} height={14} fill={`url(#${pid}-wood)`} dark={dark} light={light} />}
              <R x={X} y={topY} w={Wd} h={189 * s} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={2} />
              {[0, 1, 2].map((d) => (
                <R key={d} x={X + 3 * s + (d * (Wd - 6 * s)) / 3 + 1} y={topY + 6 * s} w={(Wd - 6 * s) / 3 - 2} h={172 * s} fill={d === 1 ? `url(#${pid}-glass)` : 'none'} stroke={dark} sw={0.9} rx={1.2} />
              ))}
            </g>
          );
        }

        // Meja Rias (90 cm)
        return (
          <g key={`${it.k}-${idx}`}>
            <text x={midX} y={FLOOR - 152 * s - 5} textAnchor="middle" fill="#7A4A2B" fontSize="9" fontWeight="700">
              Rias 90
            </text>
            <E cx={midX} cy={FLOOR - 115 * s} rx={25 * s} ry={34 * s} fill={`url(#${pid}-glass)`} stroke={dark} sw={2.2} />
            <R x={X} y={FLOOR - 76 * s} w={Wd} h={6 * s} fill={`url(#${pid}-wood)`} stroke={dark} sw={1} rx={2} />
            <R x={X + 3 * s} y={FLOOR - 70 * s} w={4 * s} h={70 * s} fill={shade(c, -22)} />
            <R x={X + Wd - 7 * s} y={FLOOR - 70 * s} w={4 * s} h={70 * s} fill={shade(c, -22)} />
            <R x={X + 8 * s} y={FLOOR - 70 * s} w={Wd - 16 * s} h={12 * s} fill={`url(#${pid}-wood)`} stroke={dark} sw={1} rx={1.5} />
          </g>
        );
      })}

      {/* Dimensi total lebar yang benar-benar bertambah saat item ditambah */}
      <HDim
        x1={startX}
        x2={startX + totalPx}
        y={FLOOR + 14}
        label={
          items.length > 1
            ? `Total bentang ±${totalWidth} cm (${(totalWidth / 100).toFixed(1).replace('.', ',')} m)`
            : `Lebar rangka ±${totalWidth} cm (Kasur ${bw}×200 cm)`
        }
      />
      <VDim y1={FLOOR - maxHeight * s} y2={FLOOR} x={startX + totalPx + 10} label={`T ${maxHeight}`} />
    </g>
  );
}


/* ================================================================== */
/* 6. KITCHEN SET (Tampak Depan & Tampak Samping)                      */
/* ================================================================== */
function Kitchen({ dims, o, c, sheen, view, showScale, pid }) {
  const { w = 360, d = 65 } = dims;
  // tanpa kabinet gantung, tinggi keseluruhan tidak dipakai (gambar dibuat setinggi meja + backsplash)
  const h = o.kabinetAtas ? dims.h || 225 : 150;
  const isSide = view === 'side';
  const span = isSide ? d + (o.minibar ? 45 : 0) : w;
  const s = Math.min(270 / span, 172 / h, 1.32);
  const W = span * s;
  const H = h * s;
  const x0 = CX - W / 2;
  const top = FLOOR - H;
  const baseH = 85 * s;
  const upperH = 72 * s;
  const baseY = FLOOR - baseH;
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const isCarved = o.gaya === 'Ukiran Jepara';
  const isClassic = o.gaya === 'Klasik Profil' || isCarved;
  const isL = o.bentuk === 'Sudut (L)';
  const isU = o.bentuk === 'Huruf U';

  if (isSide) {
    const baseW = d * s;
    const upperW = d * 0.58 * s;
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(34, x0 - 34)} />}
        <Shadow w={W} />
        <line x1={x0} x2={x0} y1={top - 6} y2={FLOOR} stroke="#C7B299" strokeWidth="3" />
        <R x={x0} y={baseY + 4} w={baseW} h={baseH - 4} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.3} rx={2} />
        <R x={x0 - 1} y={baseY} w={baseW + 5} h={5.5} fill="#E7E0D4" stroke="#B7AA96" sw={1} rx={1.5} />
        {o.kabinetAtas && (
          <R x={x0} y={top} w={upperW} h={upperH} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.3} rx={2} />
        )}
        {o.minibar && (
          <g>
            <R x={x0 + baseW + 16 * s} y={FLOOR - 92 * s} w={36 * s} h={92 * s} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={2} />
            <R x={x0 + baseW + 12 * s} y={FLOOR - 95 * s} w={44 * s} h={5.5} fill="#E7E0D4" stroke="#B7AA96" sw={1} rx={1.5} />
          </g>
        )}
        <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={o.minibar ? `D ${d} cm + Minibar` : `Kedalaman ${d} cm`} />
        <VDim y1={top} y2={FLOOR} x={x0 + W + 16} label={`T ${h} cm`} />
      </g>
    );
  }

  const doors = Math.max(3, Math.min(7, Math.round(w / 52)));
  const doorW = (W - 8) / doors;
  const wingW = Math.max(20, Math.min(30, W * 0.14));

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(20, x0 - (isU ? 42 : 28))} />}
      <Shadow w={W + (isU ? wingW : isL ? wingW * 0.6 : 0)} />

      {/* Backsplash keramik dapur */}
      <R x={x0 + 2} y={top + (o.kabinetAtas ? upperH : 35)} w={W - 4} h={baseY - (top + (o.kabinetAtas ? upperH : 35))} fill="#F4EFE7" stroke="#DFD4C4" sw={1} />

      {/* Kabinet Gantung Atas */}
      {o.kabinetAtas && (
        <g>
          {isCarved && (
            <JeparaCrest cx={CX} y={top + 2} width={W * 0.72} height={15} fill={`url(#${pid}-wood)`} dark={dark} light={light} />
          )}
          <R x={x0} y={top} w={W} h={upperH} fill={shade(c, -6)} stroke={dark} sw={1.3} rx={2} />
          {Array.from({ length: doors }).map((_, i) => {
            const dx = x0 + 4 + i * doorW;
            const isGlass = i === Math.floor(doors / 2);
            return (
              <g key={i}>
                <R
                  x={dx + 1}
                  y={top + 4}
                  w={doorW - 2}
                  h={upperH - 8}
                  fill={isGlass ? `url(#${pid}-glass)` : `url(#${pid}-wood)`}
                  stroke={dark}
                  sw={1.1}
                  rx={1.5}
                />
                {!isGlass && isClassic && (
                  <R x={dx + 4.5} y={top + 8} w={doorW - 9} h={upperH - 16} fill="none" stroke={dark} sw={0.9} rx={1} opacity=".75" />
                )}
                {!isGlass && isCarved && (
                  <JeparaPanelMedallion cx={dx + doorW / 2} cy={top + upperH / 2} w={doorW - 10} h={upperH - 16} dark={dark} light={light} />
                )}
                <rect x={dx + doorW - 6} y={top + upperH - 17} width="2.2" height="9" rx="1" fill="#C9A227" />
              </g>
            );
          })}
        </g>
      )}

      {/* Kabinet Bawah + Top Table Marmer */}
      <R x={x0} y={baseY + 5} w={W} h={baseH - 5} fill={shade(c, -8)} stroke={dark} sw={1.3} rx={2} />
      <R x={x0 - 3} y={baseY} w={W + 6} h={6} fill="#EFE9DE" stroke="#B7AA96" sw={1.1} rx={2} />
      {/* Indikator Kran & Kompor */}
      <path d={`M${x0 + W * 0.22} ${baseY} L${x0 + W * 0.22} ${baseY - 12} Q${x0 + W * 0.22 + 5} ${baseY - 18} ${x0 + W * 0.22 + 10} ${baseY - 11}`} stroke="#8E867E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <R x={x0 + W * 0.64} y={baseY - 2.5} w={Math.min(44, W * 0.22)} h={3} fill="#3A3430" rx={1} />

      {Array.from({ length: doors }).map((_, i) => {
        const dx = x0 + 4 + i * doorW;
        return (
          <g key={i}>
            <R x={dx + 1} y={baseY + 8} w={doorW - 2} h={baseH - 14} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={1.5} />
            {isClassic && (
              <R x={dx + 4.5} y={baseY + 12} w={doorW - 9} h={baseH - 22} fill="none" stroke={dark} sw={0.9} rx={1} opacity=".7" />
            )}
            <rect x={dx + doorW / 2 - 5} y={baseY + 13} width="10" height="2.2" rx="1" fill="#C9A227" />
          </g>
        );
      })}

      {/* Sayap Sudut Kanan (untuk Sudut L & Huruf U) */}
      {(isL || isU) && (
        <g>
          <polygon
            points={`${x0 + W - wingW},${baseY + 5} ${x0 + W},${baseY + 12} ${x0 + W},${FLOOR + 4} ${x0 + W - wingW},${FLOOR}`}
            fill={shade(c, -22)}
            stroke={dark}
            strokeWidth="1.2"
          />
          <polygon
            points={`${x0 + W - wingW - 2},${baseY} ${x0 + W + 3},${baseY + 7} ${x0 + W + 3},${baseY + 13} ${x0 + W - wingW - 2},${baseY + 6}`}
            fill="#E3DACB"
            stroke="#B7AA96"
            strokeWidth="1"
          />
        </g>
      )}

      {/* Sayap Sudut Kiri (khusus Huruf U) */}
      {isU && (
        <g>
          <polygon
            points={`${x0 + wingW},${baseY + 5} ${x0},${baseY + 12} ${x0},${FLOOR + 4} ${x0 + wingW},${FLOOR}`}
            fill={shade(c, -22)}
            stroke={dark}
            strokeWidth="1.2"
          />
          <polygon
            points={`${x0 + wingW + 2},${baseY} ${x0 - 3},${baseY + 7} ${x0 - 3},${baseY + 13} ${x0 + wingW + 2},${baseY + 6}`}
            fill="#E3DACB"
            stroke="#B7AA96"
            strokeWidth="1"
          />
        </g>
      )}

      {/* Denah Mini Tampak Atas (I / L / U) agar langsung terlihat jelas */}
      <g transform="translate(342 14)" className="lk-minimap">
        <rect width="68" height="44" rx="7" fill="#FFFDF8" stroke="#D8C7AE" strokeWidth="1.1" />
        <text x="34" y="12" textAnchor="middle" fill="#7A4A2B" fontSize="7.2" fontWeight="700">
          DENAH ATAS
        </text>
        {/* Sisi utama atas */}
        <rect x="14" y="17" width="40" height="7" rx="1.5" fill={c} stroke={dark} strokeWidth="0.9" />
        {/* Lengan kanan untuk L & U */}
        {(isL || isU) && (
          <rect x="47" y="17" width="7" height="20" rx="1.5" fill={c} stroke={dark} strokeWidth="0.9" />
        )}
        {/* Lengan kiri khusus U */}
        {isU && (
          <rect x="14" y="17" width="7" height="20" rx="1.5" fill={c} stroke={dark} strokeWidth="0.9" />
        )}
      </g>

      {sheen === 'glossy' && <R x={x0 + 4} y={baseY + 8} w={W * 0.24} h={baseH - 14} fill="#fff" opacity=".14" />}

      <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Panjang ${w} cm`} />
      <VDim y1={top} y2={FLOOR} x={x0 + W + 12} label={`T ${h} cm`} />
    </g>
  );
}

/* ================================================================== */
/* 7. BUFFET & RAK TV (Tampak Depan & Tampak Samping)                  */
/* ================================================================== */
function Buffet({ dims, o, c, sheen, view, showScale, pid }) {
  const { w = 180, h = 68, d = 45 } = dims;
  const isBackdrop = o.model === 'Backdrop TV + Rak';
  const effectiveH = h;
  const isSide = view === 'side';
  const span = isSide ? d : w;
  const s = Math.min(280 / span, 170 / effectiveH, 1.8);
  const W = span * s;
  const H = effectiveH * s;
  const credenzaH = Math.min(62, effectiveH * 0.55) * s;
  const x0 = CX - W / 2;
  const top = FLOOR - H;
  const credY = FLOOR - credenzaH;
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const isCarved = o.ukiran === 'Ukiran Jepara';

  if (isSide) {
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(36, x0 - 38)} />}
        <Shadow w={W} />
        {isBackdrop && <R x={x0} y={top} w={8} h={H} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={2} />}
        <R x={x0} y={credY} w={W} h={credenzaH - 6} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.3} rx={2} />
        <R x={x0 + 3} y={FLOOR - 6} w={6} h={6} fill={dark} />
        <R x={x0 + W - 9} y={FLOOR - 6} w={6} h={6} fill={dark} />
        <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Kedalaman ${d} cm`} />
        <VDim y1={top} y2={FLOOR} x={x0 + W + 14} label={`T ${effectiveH} cm`} />
      </g>
    );
  }

  const cols = Math.max(3, Math.min(5, Math.round(w / 52)));
  const cw = (W - 10) / cols;

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(26, x0 - 30)} />}
      <Shadow w={W} />

      {/* Backdrop Kisi-kisi & TV */}
      {isBackdrop && (
        <g>
          <R x={x0 + 4} y={top} w={W - 8} h={credY - top} fill={shade(c, 16)} stroke={dark} sw={1.2} rx={3} />
          {/* Kisi vertikal jati */}
          {Array.from({ length: 14 }).map((_, i) => (
            <line
              key={i}
              x1={x0 + 10 + (i * (W - 20)) / 13}
              x2={x0 + 10 + (i * (W - 20)) / 13}
              y1={top + 4}
              y2={credY - 4}
              stroke={dark}
              strokeWidth="1.2"
              opacity=".45"
            />
          ))}
          {/* Layar TV ilustrasi */}
          <R x={CX - W * 0.28} y={top + (credY - top) * 0.22} w={W * 0.56} h={(credY - top) * 0.54} fill="#22201E" stroke="#47423E" sw={2} rx={3} />
        </g>
      )}

      {/* Rak Pajang Samping */}
      {o.rakPajang && (
        <g>
          <R x={x0 + W - 36} y={isBackdrop ? top : credY - 90} w={32} h={isBackdrop ? credY - top : 90} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={2} />
          {[0.25, 0.5, 0.75].map((r) => {
            const ry = (isBackdrop ? top : credY - 90) + (isBackdrop ? credY - top : 90) * r;
            return <line key={r} x1={x0 + W - 34} x2={x0 + W - 6} y1={ry} y2={ry} stroke={dark} strokeWidth="1.5" />;
          })}
        </g>
      )}

      {/* Badan Buffet Bawah */}
      <R x={x0 + 4} y={FLOOR - 7} w={8} h={7} fill={dark} />
      <R x={x0 + W - 12} y={FLOOR - 7} w={8} h={7} fill={dark} />
      <R x={x0} y={credY} w={W} h={credenzaH - 6} fill={shade(c, -8)} stroke={dark} sw={1.3} rx={3} />
      {Array.from({ length: cols }).map((_, i) => {
        const dx = x0 + 5 + i * cw;
        return (
          <g key={i}>
            <R x={dx + 1} y={credY + 5} w={cw - 2} h={credenzaH - 16} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={2} />
            {isCarved && (
              <JeparaScrollBorder cx={dx + cw / 2} cy={credY + credenzaH / 2 - 2} width={cw - 10} height={9} dark={dark} light={light} />
            )}
            <circle cx={dx + cw / 2} cy={credY + 12} r="2.2" fill="#C9A227" />
          </g>
        );
      })}
      {sheen === 'glossy' && <R x={x0 + 2} y={credY + 1.5} w={W - 4} h={2.5} fill="#fff" opacity=".32" rx={2} />}

      <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Panjang ${w} cm`} />
      <VDim y1={top} y2={FLOOR} x={x0 + W + 12} label={`T ${effectiveH} cm`} />
    </g>
  );
}

/* ================================================================== */
/* 8. PINTU & PARTISI (Tampak Depan & Tampak Samping)                  */
/* ================================================================== */
function Partisi({ dims, o, c, view, showScale, pid }) {
  const { w = 160, h = 225 } = dims;
  const isSide = view === 'side';
  const s = Math.min(260 / w, 175 / h, 1.5);
  const W = isSide ? 16 : w * s;
  const H = h * s;
  const x0 = CX - W / 2;
  const top = FLOOR - H;
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const isCarved = o.ukiran === 'Ukiran Jepara';

  if (isSide) {
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(40, CX - 65)} />}
        <Shadow w={34} />
        <R x={CX - 8} y={top} w={16} h={H} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.3} rx={2} />
        <HDim x1={CX - 14} x2={CX + 14} y={FLOOR + 14} label="Tebal ±4–12 cm" />
        <VDim y1={top} y2={FLOOR} x={CX + 26} label={`T ${h} cm`} />
      </g>
    );
  }

  if (o.model === 'Partisi Penyekat') {
    const slats = Math.max(6, Math.min(18, Math.round(w / 14)));
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(26, x0 - 28)} />}
        <Shadow w={W} />
        <R x={x0} y={top} w={W} h={H} fill="none" stroke={dark} sw={5} rx={2} />
        <R x={x0} y={top} w={W} h={H} fill="none" stroke={c} sw={3} rx={2} />
        {Array.from({ length: slats }).map((_, i) => {
          const sx = x0 + 8 + (i * (W - 16)) / Math.max(1, slats - 1);
          return <line key={i} x1={sx} x2={sx} y1={top + 4} y2={FLOOR - 4} stroke={shade(c, -6)} strokeWidth="4.2" />;
        })}
        {o.kisi && (
          <>
            <R x={x0 + W * 0.22} y={top + H * 0.34} w={W * 0.56} h={7} fill={`url(#${pid}-wood)`} stroke={dark} sw={1} rx={1.5} />
            <R x={x0 + W * 0.22} y={top + H * 0.62} w={W * 0.56} h={7} fill={`url(#${pid}-wood)`} stroke={dark} sw={1} rx={1.5} />
          </>
        )}
        <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Lebar ${w} cm`} />
        <VDim y1={top} y2={FLOOR} x={x0 + W + 12} label={`T ${h} cm`} />
      </g>
    );
  }

  const leaves = o.model === 'Pintu 2 Daun' ? 2 : 1;
  const leafW = (W - 12) / leaves;

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(28, x0 - 30)} />}
      <Shadow w={W} />
      {isCarved && <JeparaCrest cx={CX} y={top + 1} width={W * 0.9} height={18} fill={`url(#${pid}-wood)`} dark={dark} light={light} />}
      {/* Kusen Jati */}
      <R x={x0} y={top} w={W} h={H} fill={shade(c, -18)} stroke={dark} sw={1.5} rx={2} />
      {Array.from({ length: leaves }).map((_, i) => {
        const dx = x0 + 6 + i * leafW;
        return (
          <g key={i}>
            <R x={dx + 1} y={top + 6} w={leafW - 2} h={H - 8} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={1.5} />
            <R x={dx + 8} y={top + 14} w={leafW - 16} h={H * 0.42} fill="none" stroke={dark} sw={1.2} rx={2} />
            <R x={dx + 8} y={top + H * 0.6} w={leafW - 16} h={H * 0.3} fill="none" stroke={dark} sw={1.2} rx={2} />
            {isCarved && (
              <JeparaPanelMedallion cx={dx + leafW / 2} cy={top + 14 + H * 0.21} w={leafW - 22} h={H * 0.36} dark={dark} light={light} />
            )}
            <rect
              x={leaves === 2 ? (i === 0 ? dx + leafW - 7 : dx + 5) : dx + leafW - 9}
              y={top + H * 0.52}
              width="2.6"
              height="16"
              rx="1.2"
              fill="#C9A227"
            />
          </g>
        );
      })}
      <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Lebar ${w} cm`} />
      <VDim y1={top} y2={FLOOR} x={x0 + W + 12} label={`T ${h} cm`} />
    </g>
  );
}

/* ================================================================== */
/* 9. BEBAS REQUEST — REPLIKA NYATA (MIMBAR + ORANG, GAZEBO, KASIR,    */
/*    RAK BUKU, DIPAN TINGKAT, TANGGA, & KABINET CUSTOM SERBAGUNA)     */
/* ================================================================== */

function detectCustomReplica(name = '') {
  const s = String(name).toLowerCase();
  if (/(mimbar|podium|khotbah|khutbah|ceramah|pidato)/.test(s)) return 'mimbar';
  if (/(gazebo|saung|pendopo|bale)/.test(s)) return 'gazebo';
  if (/(kasir|bar|kafe|cafe|kopi|resepsionis|counter|resepsi)/.test(s)) return 'kasir';
  if (/(rak|buku|display|sepatu|pajang|etalase|perpustakaan)/.test(s)) return 'rak';
  if (/(tingkat|susun|bunk|ranjang\s?anak)/.test(s)) return 'dipan_tingkat';
  if (/(tangga|railing|undak)/.test(s)) return 'tangga';
  return 'kabinet';
}

// Figur Pembicara / Orang di Mimbar (berdiri di belakang mimbar/podium)
function MimbarPersonFront({ cx, floorY, scale, stepH = 16 }) {
  const feetY = floorY - stepH;
  const h = 168 * scale;
  const headY = feetY - h + 11 * scale;
  const headR = Math.max(6, 11 * scale);
  const shoulderY = headY + headR + 3 * scale;
  const bodyW = 36 * scale;
  return (
    <g>
      {/* Peci / kopiah rapi */}
      <rect x={cx - headR * 0.92} y={headY - headR * 1.18} width={headR * 1.84} height={headR * 0.72} rx={2.5} fill="#2B211A" />
      {/* Kepala */}
      <circle cx={cx} cy={headY} r={headR} fill="#E7C2A3" stroke="#8C6245" strokeWidth="1" />
      {/* Leher */}
      <rect x={cx - headR * 0.34} y={headY + headR * 0.85} width={headR * 0.68} height={headR * 0.48} fill="#DFB594" />
      {/* Baju koko / jas pembicara */}
      <path
        d={`M${cx - bodyW * 0.55} ${shoulderY + 8 * scale} Q${cx - bodyW * 0.52} ${shoulderY} ${cx - bodyW * 0.28} ${shoulderY} L${cx + bodyW * 0.28} ${shoulderY} Q${cx + bodyW * 0.52} ${shoulderY} ${cx + bodyW * 0.55} ${shoulderY + 8 * scale} L${cx + bodyW * 0.62} ${feetY - 35 * scale} L${cx - bodyW * 0.62} ${feetY - 35 * scale} Z`}
        fill="#F4EFE6"
        stroke="#BFA98E"
        strokeWidth="1.2"
      />
      {/* Plaket kerah koko */}
      <line x1={cx} y1={shoulderY + 2} x2={cx} y2={shoulderY + 24 * scale} stroke="#C69B3A" strokeWidth="1.8" />
      {/* Lengan kiri & kanan memegang tepi mimbar */}
      <ellipse cx={cx - bodyW * 0.52} cy={shoulderY + 34 * scale} rx={5.5 * scale} ry={4 * scale} fill="#E7C2A3" />
      <ellipse cx={cx + bodyW * 0.52} cy={shoulderY + 34 * scale} rx={5.5 * scale} ry={4 * scale} fill="#E7C2A3" />
    </g>
  );
}

function MimbarPersonSide({ x, floorY, scale, stepH = 16 }) {
  const feetY = floorY - stepH;
  const h = 168 * scale;
  const headR = Math.max(5.5, 10.5 * scale);
  const headY = feetY - h + headR;
  const shoulderY = headY + headR + 3 * scale;
  return (
    <g>
      {/* Kaki berdiri di pijakan */}
      <rect x={x - 6 * scale} y={feetY - 72 * scale} width={11 * scale} height={72 * scale} rx={4} fill="#3E342D" />
      {/* Badan menghadap kanan (ke mimbar) */}
      <rect x={x - 10 * scale} y={shoulderY} width={20 * scale} height={68 * scale} rx={7} fill="#F4EFE6" stroke="#BFA98E" strokeWidth="1.2" />
      {/* Lengan mengarah ke papan baca mimbar */}
      <path d={`M${x + 4 * scale} ${shoulderY + 12 * scale} L${x + 28 * scale} ${shoulderY + 30 * scale}`} stroke="#F4EFE6" strokeWidth={8 * scale} strokeLinecap="round" />
      <circle cx={x + 30 * scale} cy={shoulderY + 30 * scale} r={4.2 * scale} fill="#E7C2A3" />
      {/* Kepala + peci */}
      <circle cx={x + 2 * scale} cy={headY} r={headR} fill="#E7C2A3" stroke="#8C6245" strokeWidth="1" />
      <rect x={x - headR * 0.8} y={headY - headR * 1.18} width={headR * 1.9} height={headR * 0.68} rx={2.5} fill="#2B211A" />
    </g>
  );
}

// 9A. REPLIKA MIMBAR / PODIUM JATI + ORANG BERDIRI DI MIMBAR
function MimbarReplica({ dims, o, c, sheen, view, showScale, pid }) {
  const { w = 110, d = 95, h = 145 } = dims;
  const isSide = view === 'side';
  const span = isSide ? d : w;
  const s = Math.min(200 / span, 155 / Math.max(h, 175), 1.18);
  const W = span * s;
  const H = h * s;
  const x0 = CX - W / 2;
  const podiumTop = FLOOR - H;
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const isCarved = o.gaya === 'Ukiran Jepara';
  const isClassic = o.gaya === 'Klasik Profil' || isCarved;
  const stepH = Math.min(16 * s, H * 0.18);

  if (isSide) {
    const bodyW = W * 0.56;
    const bx = x0 + W - bodyW;
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(28, x0 - 38)} />}
        <Shadow w={W + 18} />
        <R x={x0 - 8} y={FLOOR - stepH} w={W - bodyW + 14} h={stepH} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={2} />
        <R x={x0 - 20} y={FLOOR - stepH * 0.52} w={16} h={stepH * 0.52} fill={shade(c, -10)} stroke={dark} sw={1.1} rx={1.5} />
        <MimbarPersonSide x={x0 + (W - bodyW) * 0.45} floorY={FLOOR} scale={s} stepH={stepH} />
        <R x={bx} y={podiumTop + 8} w={bodyW} h={Math.max(20, H - 8)} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.3} rx={2} />
        <line x1={bx + 2} x2={bx + bodyW * 0.45} y1={podiumTop + H * 0.48} y2={podiumTop + H * 0.48} stroke={dark} strokeWidth="2.4" />
        <polygon
          points={`${bx - 8},${podiumTop + 12} ${bx + bodyW + 6},${podiumTop} ${bx + bodyW + 6},${podiumTop + 7} ${bx - 8},${podiumTop + 19}`}
          fill={shade(c, 12)}
          stroke={dark}
          strokeWidth="1.2"
        />
        <path
          d={`M${bx + bodyW * 0.45} ${podiumTop + 6} Q${bx + 4} ${podiumTop - 18} ${bx - 12} ${podiumTop - 10}`}
          fill="none"
          stroke="#262220"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <ellipse cx={bx - 14} cy={podiumTop - 9} rx="3.8" ry="2.6" fill="#262220" />
        <HDim x1={x0 - 16} x2={bx + bodyW} y={FLOOR + 14} label={`Kedalaman ${d} cm`} />
        <VDim y1={podiumTop} y2={FLOOR} x={bx + bodyW + 14} label={`T ${h} cm`} />
      </g>
    );
  }

  const baseW = W + 16;
  const colW = Math.max(7, Math.min(16, W * 0.11));

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(24, x0 - 40)} />}
      <Shadow w={baseW} />
      <MimbarPersonFront cx={CX} floorY={FLOOR} scale={s} stepH={stepH} />

      <R x={x0 - 8} y={FLOOR - 10} w={baseW} h={10} fill={shade(c, -16)} stroke={dark} sw={1.3} rx={2} />
      <R x={x0} y={podiumTop + 8} w={W} h={Math.max(20, H - 18)} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.4} rx={3} />
      <R x={x0 + 2} y={podiumTop + 10} w={colW} h={Math.max(16, H - 22)} fill={shade(c, -8)} stroke={dark} sw={1} rx={1.5} />
      <R x={x0 + W - colW - 2} y={podiumTop + 10} w={colW} h={Math.max(16, H - 22)} fill={shade(c, -8)} stroke={dark} sw={1} rx={1.5} />

      {W - 2 * colW - 12 > 14 && (
        <>
          <R x={x0 + colW + 6} y={podiumTop + 18} w={W - 2 * colW - 12} h={Math.max(12, H - 36)} fill={shade(c, 4)} stroke={dark} sw={1.1} rx={2.5} />
          {isClassic && H > 55 && (
            <path
              d={`M${x0 + colW + 12} ${FLOOR - 22} L${x0 + colW + 12} ${podiumTop + 36} Q${CX} ${podiumTop + 18} ${x0 + W - colW - 12} ${podiumTop + 36} L${x0 + W - colW - 12} ${FLOOR - 22} Z`}
              fill="none"
              stroke={dark}
              strokeWidth="1.2"
              opacity=".8"
            />
          )}
          {isCarved && (
            <>
              <JeparaPanelMedallion cx={CX} cy={podiumTop + H * 0.56} w={W - 2 * colW - 20} h={H * 0.42} dark={dark} light={light} />
              <JeparaCrest cx={CX} y={podiumTop + 11} width={W * 0.84} height={14} fill={`url(#${pid}-wood)`} dark={dark} light={light} />
            </>
          )}
        </>
      )}

      <R x={x0 - 6} y={podiumTop + 3} w={W + 12} h={8} fill={shade(c, 14)} stroke={dark} sw={1.2} rx={2.5} />
      <R x={CX - Math.min(14, W * 0.25)} y={podiumTop - 1} w={Math.min(28, W * 0.5)} h={5} fill="#FFFDF8" stroke="#CBBBA4" sw={0.9} rx={1} />
      <path d={`M${CX + Math.min(18, W * 0.28)} ${podiumTop + 3} Q${CX + Math.min(22, W * 0.34)} ${podiumTop - 18} ${CX + 9} ${podiumTop - 21}`} fill="none" stroke="#262220" strokeWidth="2" strokeLinecap="round" />
      <circle cx={CX + 8} cy={podiumTop - 21} r="3.2" fill="#262220" />
      {sheen === 'glossy' && <R x={x0 - 3} y={podiumTop + 4.5} w={W + 6} h={2.2} fill="#fff" opacity=".38" rx={1} />}

      <HDim x1={x0 - 8} x2={x0 + W + 8} y={FLOOR + 14} label={`Lebar ${w} cm`} />
      <VDim y1={podiumTop} y2={FLOOR} x={x0 + W + 16} label={`T ${h} cm`} />
    </g>
  );
}

// 9B. REPLIKA GAZEBO TAMAN JATI (4 Tiang Soko, Atap Joglo/Limasan, Pagar, Tangga, & Orang Santai)
function GazeboReplica({ dims, o, c, view, showScale, pid }) {
  // Sama dengan model 3D: umpak batu, lantai panggung 45 cm, tiang sudut, pagar di belakang & samping,
  // tangga di depan, lis atap, dan atap limasan dua susun bermustaka emas.
  const { w = 320, d = 320, h = 320 } = dims;
  const isSide = view === 'side';
  const span = isSide ? d : w;
  const ovhRatio = 0.18; // emper atap di tiap sisi (bagian dari lebar)
  const s = Math.min(250 / (span * (1 + ovhRatio * 2)), 172 / h, 0.92);
  const W = span * s;
  const H = h * s;
  const x0 = CX - W / 2;
  const top = FLOOR - H;
  const overhang = W * ovhRatio;
  // ketinggian lis atap sama dengan perhitungan 3D (meter)
  const hm = h / 100;
  const eaveM = Math.min(Math.max(2.0, hm * 0.62), Math.max(1.65, hm - 0.9));
  const eaveY = FLOOR - eaveM * 100 * s;
  const deckY = FLOOR - 45 * s;
  const deckT = Math.max(4, 12 * s);
  const stoneH = Math.max(5, 14 * s);
  const postW = Math.max(5, 11 * s);
  const railTop = deckY - 48 * s;
  const railBot = deckY - 6 * s;
  const roofH = eaveY - top;
  const fasciaH = Math.max(5, (o.gaya === 'Ukiran Jepara' ? 18 : 12) * s);
  const neckY = eaveY - roofH * 0.56;
  const neckH = Math.max(3, roofH * 0.07);
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const roofFill = '#A0522D';
  const roofEdge = '#5E2A14';
  const roofLine = '#C06A3E';
  const isCarved = o.gaya === 'Ukiran Jepara';
  const stairW = Math.min(66, span * 0.34) * s;
  const stairX = isSide ? x0 + W : CX + W * 0.24 - stairW / 2;

  // pagar: tiang kecil (baluster) di antara rel atas & bawah
  const railing = (xa, xb, faded) => {
    const n = Math.max(4, Math.round((xb - xa) / (18 * s)));
    return (
      <g opacity={faded ? 0.75 : 1}>
        <R x={xa} y={railTop} w={xb - xa} h={Math.max(3, 5.6 * s)} fill={shade(c, 6)} stroke={dark} sw={1} rx={1} />
        <R x={xa} y={railBot - Math.max(2.5, 4.5 * s)} w={xb - xa} h={Math.max(2.5, 4.5 * s)} fill={shade(c, -18)} />
        {Array.from({ length: n - 1 }).map((_, i) => {
          const bx = xa + ((i + 1) * (xb - xa)) / n;
          return <R key={i} x={bx - 1.4} y={railTop + 4} w={2.8} h={railBot - railTop - 4} fill={shade(c, -22)} />;
        })}
      </g>
    );
  };

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(14, x0 - overhang - 22)} />}
      <Shadow w={W + overhang * 1.6} />

      {/* Umpak batu & tiang sudut (dari umpak sampai lis atap) */}
      {[x0 + 2, x0 + W - postW - 2].map((px) => (
        <g key={px}>
          <R x={px - 3} y={FLOOR - stoneH} w={postW + 6} h={stoneH} fill="#9A9184" stroke="#615A52" sw={1} rx={1.5} />
          <R x={px} y={eaveY} w={postW} h={FLOOR - stoneH - eaveY} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={1.2} />
        </g>
      ))}

      {/* Pagar: tampak depan terlihat pagar belakang (depan terbuka untuk tangga); tampak samping pagar samping */}
      {railing(x0 + postW + 2, x0 + W - postW - 2, !isSide)}

      {/* Lantai panggung + balok bawah */}
      <R x={x0} y={deckY} w={W} h={deckT} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.2} rx={1.5} />
      <R x={x0 + 6} y={deckY + deckT} w={W - 12} h={Math.max(3, 9 * s)} fill={dark} opacity={0.85} />

      {/* Tangga masuk */}
      {isSide ? (
        <>
          <R x={stairX} y={FLOOR - 30 * s} w={24 * s} h={30 * s} fill={`url(#${pid}-wood)`} stroke={dark} sw={1} rx={1} />
          <R x={stairX + 24 * s} y={FLOOR - 15 * s} w={24 * s} h={15 * s} fill={shade(c, -14)} stroke={dark} sw={1} rx={1} />
        </>
      ) : (
        <>
          <R x={stairX} y={FLOOR - 30 * s} w={stairW} h={15 * s} fill={`url(#${pid}-wood)`} stroke={dark} sw={1} rx={1} />
          <R x={stairX - 3} y={FLOOR - 15 * s} w={stairW + 6} h={15 * s} fill={shade(c, -14)} stroke={dark} sw={1} rx={1} />
        </>
      )}

      {/* Lis atap */}
      <R x={x0 - 3} y={eaveY} w={W + 6} h={fasciaH} fill={isCarved ? shade(c, -6) : dark} stroke={dark} sw={1} rx={1.2} />
      {isCarved && <JeparaScrollBorder cx={CX} cy={eaveY + fasciaH / 2} width={W - 16} height={fasciaH - 3} dark={dark} light={light} />}

      {/* Atap bawah (limasan), leher, atap atas, mustaka */}
      <polygon
        points={`${x0 - overhang},${eaveY + 1} ${CX - W * 0.26},${neckY} ${CX + W * 0.26},${neckY} ${x0 + W + overhang},${eaveY + 1}`}
        fill={roofFill}
        stroke={roofEdge}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {[0.33, 0.66].map((t) => {
        const y = eaveY + 1 - (eaveY + 1 - neckY) * t;
        const halfAtY = (W / 2 + overhang) - (W / 2 + overhang - W * 0.26) * t;
        return <line key={t} x1={CX - halfAtY + 4} x2={CX + halfAtY - 4} y1={y} y2={y} stroke={roofLine} strokeWidth="1" opacity="0.7" />;
      })}
      <R x={CX - W * 0.2} y={neckY - neckH} w={W * 0.4} h={neckH + 1} fill={dark} />
      <polygon
        points={`${CX - W * 0.33},${neckY - neckH + 1} ${CX},${top + 7} ${CX + W * 0.33},${neckY - neckH + 1}`}
        fill={roofFill}
        stroke={roofEdge}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d={`M${CX - 4} ${top + 8} L${CX} ${top - 4} L${CX + 4} ${top + 8} Z`} fill="#C9A227" stroke="#5A3A10" strokeWidth="1" />

      <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={isSide ? `Lebar ${d} cm` : `Panjang ${w} cm`} />
      <VDim y1={top} y2={FLOOR} x={x0 + W + overhang + 8} label={`T ${h} cm`} />
    </g>
  );
}

// 9C. REPLIKA MEJA KASIR / BAR KAFE + BARISTA BERDIRI DI BELAKANG COUNTER
function KasirReplica({ dims, o, c, sheen, view, showScale, pid }) {
  const { w = 200, d = 68, h = 108 } = dims;
  const isSide = view === 'side';
  const span = isSide ? d + 34 : w;
  const s = Math.min(265 / span, 145 / Math.max(h, 165), 1.32);
  const W = (isSide ? d : w) * s;
  const H = h * s;
  const x0 = CX - W / 2;
  const top = FLOOR - H;
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const isCarved = o.gaya === 'Ukiran Jepara';

  if (isSide) {
    const bx = CX - W * 0.2;
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(24, bx - 64)} />}
        <Shadow w={W + 52} />
        {/* Figur Barista di sisi belakang meja */}
        <MimbarPersonSide x={bx - 22 * s} floorY={FLOOR} scale={s} stepH={0} />
        {/* Badan Counter & Laci Dalam */}
        <R x={bx} y={top + 6} w={W} h={H - 6} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.3} rx={2} />
        <R x={bx - 4} y={top} w={W + 16} h={7} fill="#EFE9DE" stroke="#B7AA96" sw={1.1} rx={2} />
        {/* Monitor POS di atas meja */}
        <R x={bx + W * 0.25} y={top - 16} w={16} h={14} fill="#2A2624" stroke="#4D4642" sw={1.2} rx={2} />
        {/* Kursi Bar Tinggi (Bar Stool) di depan counter */}
        <R x={bx + W + 14} y={FLOOR - 70 * s} w={22 * s} h={5} fill={shade(c, -10)} stroke={dark} sw={1} rx={2} />
        <line x1={bx + W + 17} x2={bx + W + 15} y1={FLOOR - 65 * s} y2={FLOOR} stroke={dark} strokeWidth="2.4" />
        <line x1={bx + W + 14 + 19 * s} x2={bx + W + 14 + 21 * s} y1={FLOOR - 65 * s} y2={FLOOR} stroke={dark} strokeWidth="2.4" />
        <HDim x1={bx} x2={bx + W} y={FLOOR + 14} label={`Kedalaman ${d} cm`} />
        <VDim y1={top} y2={FLOOR} x={bx + W + 40} label={`T ${h} cm`} />
      </g>
    );
  }

  const slats = Math.max(8, Math.min(24, Math.round(w / 11)));
  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(24, x0 - 30)} />}
      <Shadow w={W + 12} />

      {/* Barista / Kasir berdiri di belakang counter */}
      <g>
        <circle cx={CX - W * 0.12} cy={FLOOR - 156 * s} r={Math.max(5.5, 10.5 * s)} fill="#E7C2A3" stroke="#8C6245" strokeWidth="1" />
        <path d={`M${CX - W * 0.12 - 11 * s} ${FLOOR - 160 * s} Q${CX - W * 0.12} ${FLOOR - 172 * s} ${CX - W * 0.12 + 11 * s} ${FLOOR - 160 * s} Z`} fill="#332218" />
        <rect x={CX - W * 0.12 - 17 * s} y={FLOOR - 143 * s} width={34 * s} height={58 * s} rx={8} fill="#4B2813" />
        <rect x={CX - W * 0.12 - 10 * s} y={FLOOR - 134 * s} width={20 * s} height={46 * s} rx={3} fill="#C69B3A" opacity=".82" />
      </g>

      {/* Mesin Kopi & Monitor POS di atas Counter */}
      <R x={x0 + W * 0.12} y={top - 22} w={28} h={22} fill="#36312E" stroke="#1E1B1A" sw={1.2} rx={3} />
      <R x={x0 + W * 0.12 + 5} y={top - 16} w={18} h={6} fill="#C9A227" rx={1} />
      <R x={x0 + W * 0.66} y={top - 19} w={24} h={15} fill="#252220" stroke="#534C48" sw={1.2} rx={2} />
      <R x={x0 + W * 0.66 + 9} y={top - 4} w={6} h={4} fill="#444" />

      {/* Badan Meja Kasir / Bar dengan Kisi-Kisi Kayu Jati */}
      <R x={x0} y={top + 7} w={W} h={H - 7} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.4} rx={2.5} />
      {Array.from({ length: slats }).map((_, i) => {
        const sx = x0 + 6 + (i * (W - 12)) / Math.max(1, slats - 1);
        return <line key={i} x1={sx} x2={sx} y1={top + 11} y2={FLOOR - 6} stroke={dark} strokeWidth="1.5" opacity=".48" />;
      })}
      {/* Plakat depan / Ukiran */}
      {isCarved ? (
        <JeparaScrollBorder cx={CX} cy={top + H * 0.45} width={W * 0.72} height={12} dark={dark} light={light} />
      ) : (
        <R x={CX - Math.min(44, W * 0.25)} y={top + H * 0.34} w={Math.min(88, W * 0.5)} h={20} fill="#FAF4E8" stroke={dark} sw={1} rx={4} />
      )}
      {!isCarved && (
        <text x={CX} y={top + H * 0.34 + 13} textAnchor="middle" fill="#4B2813" fontSize="8.5" fontWeight="700">
          COUNTER JATI
        </text>
      )}
      {/* Top Table Bar */}
      <R x={x0 - 5} y={top} w={W + 10} h={8} fill="#EFE9DE" stroke="#B7AA96" sw={1.1} rx={2.5} />
      {sheen === 'glossy' && <R x={x0 - 2} y={top + 1.5} w={W + 4} h={2} fill="#fff" opacity=".45" />}

      <HDim x1={x0 - 5} x2={x0 + W + 5} y={FLOOR + 14} label={`Panjang ${w} cm`} />
      <VDim y1={top} y2={FLOOR} x={x0 + W + 16} label={`T ${h} cm`} />
    </g>
  );
}

// 9D. REPLIKA RAK BUKU / DISPLAY TINGGI (Ambalan, Buku, Pajangan, & Kabinet Bawah)
function RakBukuReplica({ dims, o, c, sheen, view, showScale, pid }) {
  const { w = 140, d = 42, h = 205 } = dims;
  const isSide = view === 'side';
  const span = isSide ? d : w;
  const s = Math.min(250 / span, 175 / h, 1.45);
  const W = span * s;
  const H = h * s;
  const x0 = CX - W / 2;
  const top = FLOOR - H;
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const isCarved = o.gaya === 'Ukiran Jepara';
  const cabH = H * 0.26;
  const shelfAreaH = H - cabH - 12;
  const shelves = 4;

  if (isSide) {
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(32, x0 - 38)} />}
        <Shadow w={W + 10} />
        <R x={x0} y={top} w={W} h={H} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.3} rx={2} />
        <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Kedalaman ${d} cm`} />
        <VDim y1={top} y2={FLOOR} x={x0 + W + 14} label={`T ${h} cm`} />
      </g>
    );
  }

  const bookColors = ['#8C3B2B', '#3E5C48', '#B8893A', '#4A5B73', '#6E3F22', '#A66B47'];
  const innerX = x0 + 6;
  const innerW = Math.max(8, W - 12);
  const bookCount = innerW < 36 ? 2 : innerW < 58 ? 3 : 5;
  const showVase = innerW >= 54;
  const bw = Math.max(3.5, Math.min(11, (innerW - (showVase ? 22 : 8)) / (bookCount + 0.8)));

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(26, x0 - 32)} />}
      <Shadow w={W + 10} />
      {isCarved && <JeparaCrest cx={CX} y={top + 1} width={W * 0.9} height={18} fill={`url(#${pid}-wood)`} dark={dark} light={light} />}

      <R x={x0} y={top} w={W} h={H} fill={shade(c, -10)} stroke={dark} sw={1.4} rx={2} />
      <R x={innerX} y={top + 8} w={innerW} h={shelfAreaH} fill="#F5ECD9" stroke={dark} sw={1} />

      {Array.from({ length: shelves }).map((_, i) => {
        const sy = top + 8 + ((i + 1) * shelfAreaH) / shelves;
        const rowH = shelfAreaH / shelves;
        return (
          <g key={i}>
            {Array.from({ length: bookCount }).map((__, b) => {
              const bh = rowH * (0.56 + ((b + i) % 3) * 0.11);
              const bx =
                i % 2 === 0
                  ? innerX + 4 + b * (bw + 1.4)
                  : innerX + innerW - 4 - (b + 1) * (bw + 1.4);
              return (
                <rect
                  key={b}
                  x={bx}
                  y={sy - bh - 3}
                  width={bw}
                  height={bh}
                  rx="1"
                  fill={bookColors[(b + i * 2) % bookColors.length]}
                  stroke="rgba(28,19,14,0.25)"
                  strokeWidth="0.6"
                />
              );
            })}
            {showVase && (
              <ellipse
                cx={i % 2 === 0 ? innerX + innerW - 12 : innerX + 12}
                cy={sy - 10}
                rx="5"
                ry="7"
                fill="#D4B895"
                stroke="#8C6D4F"
                strokeWidth="0.9"
              />
            )}
            <R x={x0 + 5} y={sy - 3} w={W - 10} h={4.5} fill={`url(#${pid}-wood)`} stroke={dark} sw={0.9} />
          </g>
        );
      })}

      {[0, 1].map((i) => {
        const dw = innerW / 2;
        const dx = innerX + i * dw;
        return (
          <g key={i}>
            <R x={dx + 1} y={FLOOR - cabH} w={Math.max(2, dw - 2)} h={cabH - 4} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={1.5} />
            {dw >= 14 && <circle cx={i === 0 ? dx + dw - 6 : dx + 6} cy={FLOOR - cabH / 2} r="2.2" fill="#C9A227" />}
          </g>
        );
      })}
      {sheen === 'glossy' && <R x={x0 + 4} y={top + 4} w={W * 0.2} h={H - 8} fill="#fff" opacity=".12" />}

      <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Lebar ${w} cm`} />
      <VDim y1={top} y2={FLOOR} x={x0 + W + 14} label={`T ${h} cm`} />
    </g>
  );
}

// 9E. REPLIKA DIPAN TINGKAT / RANJANG SUSUN JATI
function DipanTingkatReplica({ dims, c, view, showScale, pid }) {
  const { w = 205, d = 120, h = 210 } = dims;
  const isSide = view === 'side';
  const span = isSide ? d : w;
  const s = Math.min(255 / span, 170 / h, 1.25);
  const W = span * s;
  const H = h * s;
  const x0 = CX - W / 2;
  const top = FLOOR - H;
  const postW = Math.max(6.5, 8 * s);
  const dark = shade(c, -34);
  const wood = `url(#${pid}-wood)`;
  // Sama dengan 3D: rangka bawah 27–41 cm, rangka atas berakhir 48 cm di bawah puncak,
  // pagar atas 8 cm di bawah puncak tiang.
  const yAt = (cm) => FLOOR - cm * s;
  const lowerTop = yAt(41);
  const upperTop = yAt(h - 48);
  const guardY = yAt(h - 8);
  const midY = (upperTop + guardY) / 2;
  const frameH = 14 * s;
  const railH = Math.max(3, 5 * s);
  // Tangga (tampak depan) di dekat ujung kanan: rel di 16 & 44 cm dari tepi kanan.
  const ladR = x0 + W - 16 * s;
  const ladL = x0 + W - 44 * s;
  const guardEnd = isSide ? x0 + W - postW : ladL - 2.5;
  const inner = x0 + postW;

  const bunk = (frameTop) => (
    <g>
      <R x={inner} y={frameTop - 16 * s} w={W - 2 * postW} h={16 * s} fill="#F4EFE5" stroke="#CFC6B3" sw={1.1} rx={3} />
      <R x={inner + 6} y={frameTop - 23 * s} w={Math.min(26 * s, W * 0.25)} h={8 * s} fill="#fff" stroke="#DED6C4" sw={0.9} rx={4} />
      <R x={inner} y={frameTop} w={W - 2 * postW} h={frameH} fill={wood} stroke={dark} sw={1.2} />
    </g>
  );

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(24, x0 - 28)} />}
      <Shadow w={W + 10} />
      <R x={x0} y={top} w={postW} h={H} fill={wood} stroke={dark} sw={1.2} rx={2} />
      <R x={x0 + W - postW} y={top} w={postW} h={H} fill={wood} stroke={dark} sw={1.2} rx={2} />

      {bunk(lowerTop)}
      {bunk(upperTop)}

      {/* Pagar atas: menempel dari tiang kiri sampai tiang kanan (samping) atau rel tangga (depan). */}
      <R x={inner} y={guardY - railH / 2} w={guardEnd - inner} h={railH} fill={wood} stroke={dark} sw={1} rx={1.5} />
      <R x={inner} y={midY - railH / 2} w={guardEnd - inner} h={railH} fill={wood} stroke={dark} sw={1} rx={1.5} />

      {!isSide && (
        <g>
          {[ladL, ladR].map((lx) => (
            <R key={lx} x={lx - 2.5} y={guardY - railH / 2} w={5} h={FLOOR - guardY + railH / 2} fill={shade(c, 8)} stroke={dark} sw={1} />
          ))}
          {Array.from({ length: Math.max(3, Math.round((h - 48 - 20) / 30)) }).map((_, i, arr) => {
            const ry = FLOOR - ((i + 1) * (FLOOR - upperTop)) / (arr.length + 1) - 4 * s;
            return <R key={i} x={ladL} y={ry} w={ladR - ladL} h={4.5} fill={shade(c, 12)} stroke={dark} sw={0.9} />;
          })}
        </g>
      )}

      <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={isSide ? `Kedalaman ${d} cm` : `Panjang ${w} cm`} />
      <VDim y1={top} y2={FLOOR} x={x0 + W + 14} label={`T ${h} cm`} />
    </g>
  );
}

// 9F. REPLIKA TANGGA & RAILING KAYU JATI (Tampak Depan vs Tampak Samping)
function TanggaReplica({ dims, c, view, showScale, pid }) {
  const { w = 200, d = 120, h = 160 } = dims;
  const isSide = view === 'side';
  const dark = shade(c, -34);
  const wood = `url(#${pid}-wood)`;
  const steps = Math.min(11, Math.max(7, Math.round(h / 18)));
  const RISE = 90; // pegangan 90 cm di atas anak tangga, sama dengan 3D

  // TAMPAK SAMPING: dilihat dari ujung bawah, tangga menumpuk selebar Lebar, railing di kanan.
  if (isSide) {
    const s = Math.min(220 / d, 175 / (h + RISE + 12), 1.35);
    const W = d * s;
    const x0 = CX - W / 2;
    const stepH = (h / steps) * s;
    const postW = Math.max(5, 8 * s);
    const railX = x0 + W - 5 * s - postW / 2;
    const yAt = (cm) => FLOOR - cm * s;
    const firstTop = h / steps;
    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(28, x0 - 34)} />}
        <Shadow w={W + 18} />
        {Array.from({ length: steps }).map((_, k) => {
          const i = steps - 1 - k;
          const sy = FLOOR - (i + 1) * stepH;
          return (
            <g key={i}>
              <R x={x0} y={sy} w={W} h={stepH} fill={i % 2 === 0 ? shade(c, -6) : shade(c, -12)} stroke={dark} sw={1} />
              <R x={x0 - 1} y={sy - 2} w={W + 2} h={Math.max(3.5, 4.5 * s)} fill={wood} stroke={dark} sw={1} rx={1} />
            </g>
          );
        })}
        {/* Tiang atas (di belakang), pegangan yang naik, dan tiang bawah (paling depan). */}
        <R x={railX - postW / 2} y={yAt(h + RISE + 10)} w={postW} h={(RISE + 10) * s} fill={shade(c, -14)} stroke={dark} sw={1} rx={1.5} />
        <R x={railX - 3 * s} y={yAt(h + RISE)} w={6 * s} h={(h - firstTop) * s} fill={shade(c, 6)} stroke={dark} sw={1} rx={2} />
        <R x={railX - postW / 2} y={yAt(firstTop + RISE + 10)} w={postW} h={(RISE + 10) * s} fill={wood} stroke={dark} sw={1.1} rx={1.5} />
        <R x={railX - postW * 0.65} y={yAt(firstTop + RISE + 13)} w={postW * 1.3} h={3.5 * s} fill={shade(c, 10)} stroke={dark} sw={1} rx={1} />
        <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Lebar ${d} cm`} />
        <VDim y1={yAt(h)} y2={FLOOR} x={x0 + W + 18} label={`T ${h} cm`} />
      </g>
    );
  }

  // TAMPAK DEPAN: profil tangga naik ke kanan + jeruji, tiang utama, dan pegangan miring.
  const s = Math.min(265 / w, 175 / (h + RISE + 12), 1.15);
  const W = w * s;
  const x0 = CX - W / 2;
  const sw = W / steps;
  const sh = (h / steps) * s;
  const cx = (i) => x0 + (i + 0.5) * sw;
  const tTop = (i) => FLOOR - (i + 1) * sh;
  const xa = cx(0);
  const xb = cx(steps - 1);
  const railY = (x) => tTop(0) - RISE * s - ((x - xa) * sh) / sw;
  const postW = Math.max(5, 8 * s);
  const bal = [];
  // Satu jeruji per anak tangga (pertama & terakhir memakai tiang utama), sama dengan 3D.
  for (let i = 1; i < steps - 1; i += 1) {
    const x = cx(i);
    bal.push(<line key={i} x1={x} x2={x} y1={tTop(i)} y2={railY(x)} stroke={shade(c, -12)} strokeWidth={Math.max(1.8, 3.5 * s)} />);
  }

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(24, x0 - 24)} />}
      <Shadow w={W} />
      {Array.from({ length: steps }).map((_, i) => {
        const sx = x0 + i * sw;
        const sy = tTop(i);
        return (
          <g key={i}>
            <R x={sx} y={sy} w={sw + 0.5} h={FLOOR - sy} fill={shade(c, -8)} stroke={dark} sw={1.1} />
            <R x={sx - 3 * s} y={sy - 2} w={sw + 3 * s} h={Math.max(3.5, 4.5 * s)} fill={wood} stroke={dark} sw={1.1} rx={1.2} />
          </g>
        );
      })}
      {bal}
      {[0, steps - 1].map((i) => {
        const x = cx(i);
        const yTop = railY(x) - 10 * s;
        return (
          <g key={`n${i}`}>
            <R x={x - postW / 2} y={yTop} w={postW} h={tTop(i) - yTop} fill={wood} stroke={dark} sw={1.1} rx={1.5} />
            <R x={x - postW * 0.65} y={yTop - 3.5 * s} w={postW * 1.3} h={3.5 * s} fill={shade(c, 10)} stroke={dark} sw={1} rx={1} />
          </g>
        );
      })}
      <line x1={xa} y1={railY(xa)} x2={xb} y2={railY(xb)} stroke={shade(c, 8)} strokeWidth={Math.max(4, 6 * s)} strokeLinecap="round" />
      <line x1={xa} y1={railY(xa) - Math.max(2, 3 * s)} x2={xb} y2={railY(xb) - Math.max(2, 3 * s)} stroke={dark} strokeWidth="0.9" />
      <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={`Panjang ${w} cm`} />
      <VDim y1={FLOOR - h * s} y2={FLOOR} x={x0 + W + 14} label={`T ${h} cm`} />
    </g>
  );
}

// 9G. FALLBACK CERDAS (KABINET / KONSOL JATI CUSTOM — BUKAN KOTAK POLOS!)
function KabinetCustomReplica({ dims, o, c, sheen, view, showScale, pid }) {
  const { w = 160, d = 55, h = 135 } = dims;
  const isSide = view === 'side';
  const span = isSide ? d : w;
  const s = Math.min(255 / span, 165 / h, 1.4);
  const W = span * s;
  const H = h * s;
  const x0 = CX - W / 2;
  const top = FLOOR - H;
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const isCarved = o.gaya === 'Ukiran Jepara';
  const title = (o.jenisBebas || 'Custom Khusus Jati').trim().slice(0, 30);

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(26, x0 - 30)} />}
      <Shadow w={W + 10} />
      {!isSide && isCarved && (
        <JeparaCrest cx={CX} y={top + 1} width={W * 0.84} height={16} fill={`url(#${pid}-wood)`} dark={dark} light={light} />
      )}
      {/* Kaki jati kokoh */}
      <R x={x0 + 5} y={FLOOR - 12} w={9} h={12} fill={dark} rx={1.5} />
      <R x={x0 + W - 14} y={FLOOR - 12} w={9} h={12} fill={dark} rx={1.5} />
      {/* Bodi Utama */}
      <R x={x0} y={top} w={W} h={H - 11} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.4} rx={3} />
      <R x={x0 - 4} y={top} w={W + 8} h={7} fill={shade(c, 14)} stroke={dark} sw={1.1} rx={2} />
      {!isSide && (
        <>
          {/* Ruang rak terbuka atas */}
          <R x={x0 + 8} y={top + 13} w={W - 16} h={H * 0.28} fill="#F5ECD9" stroke={dark} sw={1} rx={1.5} />
          {/* 2 pintu berpanel di bawah */}
          {[0, 1].map((i) => {
            const dw = (W - 16) / 2;
            const dx = x0 + 8 + i * dw;
            return (
              <g key={i}>
                <R x={dx + 1} y={top + 18 + H * 0.28} w={dw - 2} h={H * 0.52 - 14} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={2} />
                <circle cx={i === 0 ? dx + dw - 7 : dx + 7} cy={top + 18 + H * 0.45} r="2.4" fill="#C9A227" />
              </g>
            );
          })}
          <text x={CX} y={top + 13 + H * 0.17} textAnchor="middle" fill="#4B2813" fontSize="9" fontWeight="700">
            {title}
          </text>
        </>
      )}
      {sheen === 'glossy' && <R x={x0 + 4} y={top + 8} w={W * 0.22} h={H - 22} fill="#fff" opacity=".14" />}
      <HDim x1={x0} x2={x0 + W} y={FLOOR + 14} label={isSide ? `Kedalaman ${d} cm` : `Panjang ${w} cm`} />
      <VDim y1={top} y2={FLOOR} x={x0 + W + 14} label={`T ${h} cm`} />
    </g>
  );
}

function Lainnya(props) {
  const replica = detectCustomReplica(props.o?.jenisBebas);
  if (replica === 'mimbar') return <MimbarReplica {...props} />;
  if (replica === 'gazebo') return <GazeboReplica {...props} />;
  if (replica === 'kasir') return <KasirReplica {...props} />;
  if (replica === 'rak') return <RakBukuReplica {...props} />;
  if (replica === 'dipan_tingkat') return <DipanTingkatReplica {...props} />;
  if (replica === 'tangga') return <TanggaReplica {...props} />;
  return <KabinetCustomReplica {...props} />;
}

function SetTamu2D({ o, c, sheen, view, showScale, pid }) {
  const isSide = view === 'side';
  const formasi = o.formasi || '3-1-1 + Meja';
  const is211 = formasi.startsWith('2');
  const is321 = formasi.startsWith('3-2');
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const isCarved = o.ukiran === 'Ukiran Jepara';
  const hasJok = o.bantalan !== 'Tanpa Jok';
  const kainHex = CUSHION_COLORS.find((x) => x.key === o.warnaKain)?.hex || '#EBE0CC';

  // Helper gambar kursi tampak samping (menghadap kiri/kanan)
  const SideChair = ({ x, w, h, seatH, dir = 1 }) => {
    const legW = 4.5;
    const seatY = FLOOR - seatH;
    const topY = FLOOR - h;
    const backX = dir === 1 ? x : x + w - legW;
    const frontX = dir === 1 ? x + w - legW : x;
    return (
      <g>
        {/* Kaki & tiang belakang penuh */}
        <R x={backX} y={topY} w={legW} h={h} fill={shade(c, -18)} stroke={dark} sw={0.8} rx={1.2} />
        {/* Kaki depan */}
        <R x={frontX} y={seatY} w={legW} h={seatH} fill={shade(c, -18)} stroke={dark} sw={0.8} rx={1.2} />
        {/* Rangka dudukan */}
        <R x={x} y={seatY} w={w} h={7} fill={`url(#${pid}-wood)`} stroke={dark} sw={0.9} rx={1.5} />
        {/* Sandaran tangan (armrest) */}
        <R x={x + 1} y={seatY - 14} w={w - 2} h={4} fill={shade(c, 8)} stroke={dark} sw={0.8} rx={1.5} />
        <R x={frontX} y={seatY - 14} w={legW} h={14} fill={shade(c, -14)} stroke={dark} sw={0.8} rx={1} />
        {/* Jok dudukan & sandaran */}
        {hasJok && (
          <>
            <R x={dir === 1 ? x + legW : x + 2} y={seatY - 7} w={w - legW - 2} h={7} fill={kainHex} stroke={shade(kainHex, -25)} sw={0.9} rx={3} />
            <R x={dir === 1 ? x + legW : x + w - legW - 7} y={topY + 5} w={7} h={h - seatH - 12} fill={kainHex} stroke={shade(kainHex, -25)} sw={0.9} rx={3} />
          </>
        )}
      </g>
    );
  };

  if (isSide) {
    const s = 0.72;
    const sofaD = 78 * s;
    const sofaH = 92 * s;
    const seatH = 42 * s;
    const tblD = 60 * s;
    const tblH = 45 * s;
    const chairW = 64 * s;
    const totalW = sofaD + 26 + tblD + 26 + chairW;
    const x0 = CX - totalW / 2;
    const tblX = x0 + sofaD + 26;
    const chX = tblX + tblD + 26;

    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(24, x0 - 26)} />}
        <Shadow w={totalW + 16} />

        {/* Sofa utama tampak samping (menghadap kanan ke meja tamu) */}
        <SideChair x={x0} w={sofaD} h={sofaH} seatH={seatH} dir={1} />
        <text x={x0 + sofaD / 2} y={FLOOR - sofaH - 8} textAnchor="middle" fill="#7A4A2B" fontSize="8.5" fontWeight="700">
          Sofa Utama
        </text>

        {/* Meja tamu di tengah */}
        <R x={tblX} y={FLOOR - tblH} w={tblD} h={5.5} fill={`url(#${pid}-wood)`} stroke={dark} sw={1} rx={1.5} />
        <R x={tblX + 5} y={FLOOR - tblH + 5.5} w={4.5} h={tblH - 5.5} fill={shade(c, -20)} />
        <R x={tblX + tblD - 9.5} y={FLOOR - tblH + 5.5} w={4.5} h={tblH - 5.5} fill={shade(c, -20)} />
        <R x={tblX + 9} y={FLOOR - 12} w={tblD - 18} h={4} fill={shade(c, -8)} stroke={dark} sw={0.8} />
        <text x={tblX + tblD / 2} y={FLOOR - tblH - 8} textAnchor="middle" fill="#7A4A2B" fontSize="8.5" fontWeight="700">
          Meja Tamu
        </text>

        {/* Kursi sisi samping dilihat dari belakang/samping */}
        <SideChair x={chX} w={chairW} h={sofaH} seatH={seatH} dir={-1} />
        <text x={chX + chairW / 2} y={FLOOR - sofaH - 8} textAnchor="middle" fill="#7A4A2B" fontSize="8.5" fontWeight="700">
          Kursi Sisi
        </text>

        <HDim x1={x0} x2={x0 + totalW} y={FLOOR + 14} label="Tampak Samping Set (Kedalaman ±220 cm)" />
        <VDim y1={FLOOR - sofaH} y2={FLOOR} x={x0 + totalW + 14} label="T 92 cm" />
      </g>
    );
  }

  // TAMPAK DEPAN: Sofa Utama di tengah belakang, Kursi kiri & kanan menghadap ke dalam, Meja Tamu di tengah depan
  const s = 0.68;
  const sofaW = (is211 ? 145 : 190) * s;
  const sofaH = 92 * s;
  const seatH = 42 * s;
  const sideD = 62 * s;
  const tblW = 105 * s;
  const tblH = 44 * s;
  const totalW = sofaW + sideD * 2 + 24;
  const x0 = CX - totalW / 2;
  const sofaX = CX - sofaW / 2;
  const sofaY = FLOOR - sofaH;
  const seatY = FLOOR - seatH;
  const segs = is211 ? 2 : 3;

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(18, x0 - 22)} />}
      <Shadow w={totalW + 12} />

      {/* Denah Atas Mini */}
      <g transform="translate(336 14)" className="lk-minimap">
        <rect width="74" height="50" rx="7" fill="#FFFDF8" stroke="#D8C7AE" strokeWidth="1.1" />
        <text x="37" y="12" textAnchor="middle" fill="#7A4A2B" fontSize="7" fontWeight="700">
          FORMASI {formasi.split(' ')[0]}
        </text>
        <rect x="20" y="17" width="34" height="8" rx="2" fill={c} stroke={dark} strokeWidth="0.8" />
        <rect x="10" y="28" width="8" height={is321 ? 16 : 11} rx="1.5" fill={c} stroke={dark} strokeWidth="0.8" />
        <rect x="56" y="28" width="8" height="11" rx="1.5" fill={c} stroke={dark} strokeWidth="0.8" />
        <rect x="27" y="30" width="20" height="10" rx="1.5" fill={shade(c, 14)} stroke={dark} strokeWidth="0.8" />
      </g>

      {/* Sofa Utama di tengah belakang (dengan kaki, armrest, & segmen dudukan) */}
      <R x={sofaX + 4} y={FLOOR - 12} w={5} h={12} fill={shade(c, -22)} />
      <R x={sofaX + sofaW - 9} y={FLOOR - 12} w={5} h={12} fill={shade(c, -22)} />
      {isCarved && (
        <JeparaCrest cx={CX} y={sofaY + 3} width={sofaW * 0.72} height={13} fill={`url(#${pid}-wood)`} dark={dark} light={light} />
      )}
      <R x={sofaX + 6} y={sofaY + 2} w={sofaW - 12} h={sofaH - seatH + 4} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={3} />
      <R x={sofaX} y={seatY} w={sofaW} h={10} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={2} />
      {/* Armrest kiri & kanan sofa */}
      <R x={sofaX} y={seatY - 16} w={7} h={28} fill={shade(c, -6)} stroke={dark} sw={0.9} rx={2} />
      <R x={sofaX + sofaW - 7} y={seatY - 16} w={7} h={28} fill={shade(c, -6)} stroke={dark} sw={0.9} rx={2} />

      {/* Segmen Jok Busa Sofa */}
      {hasJok ? (
        Array.from({ length: segs }).map((_, i) => {
          const sw = (sofaW - 18) / segs;
          const sx = sofaX + 9 + i * sw;
          return (
            <g key={i}>
              <R x={sx + 1} y={sofaY + 8} w={sw - 2} h={sofaH - seatH - 14} fill={kainHex} stroke={shade(kainHex, -24)} sw={0.9} rx={3} />
              <R x={sx + 1} y={seatY - 7} w={sw - 2} h={8} fill={kainHex} stroke={shade(kainHex, -24)} sw={0.9} rx={3} />
            </g>
          );
        })
      ) : (
        <g stroke={dark} strokeWidth="1.5">
          {Array.from({ length: 7 }).map((_, i) => {
            const lx = sofaX + 16 + (i * (sofaW - 32)) / 6;
            return <line key={i} x1={lx} x2={lx} y1={sofaY + 8} y2={seatY - 2} />;
          })}
        </g>
      )}
      {sheen === 'glossy' && <R x={sofaX + 8} y={seatY + 1.5} w={sofaW - 16} h={2} fill="#fff" opacity=".32" />}

      {/* Kursi Sisi Kiri (menghadap ke dalam / kanan) */}
      <SideChair x={x0} w={sideD} h={sofaH} seatH={seatH} dir={1} />
      {/* Kursi Sisi Kanan (menghadap ke dalam / kiri) */}
      <SideChair x={x0 + totalW - sideD} w={sideD} h={sofaH} seatH={seatH} dir={-1} />

      {/* Meja Tamu di depan tengah */}
      <R x={CX - tblW / 2} y={FLOOR - tblH} w={tblW} h={6} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={2} />
      <R x={CX - tblW / 2 + 5} y={FLOOR - tblH + 6} w={5} h={tblH - 6} fill={shade(c, -22)} />
      <R x={CX + tblW / 2 - 10} y={FLOOR - tblH + 6} w={5} h={tblH - 6} fill={shade(c, -22)} />
      <R x={CX - tblW / 2 + 10} y={FLOOR - 11} w={tblW - 20} h={4} fill={shade(c, -8)} stroke={dark} sw={0.8} />

      <HDim x1={x0} x2={x0 + totalW} y={FLOOR + 14} label={`Ruang Tamu Set (${formasi})`} />
      <VDim y1={sofaY} y2={FLOOR} x={x0 + totalW + 12} label="T 92 cm" />
    </g>
  );
}

function SetMakan2D({ o, c, sheen, view, showScale, pid }) {
  const isSide = view === 'side';
  const count = Number(o.jumlahKursi || 6);
  const perSide = count >= 8 ? 3 : 2;
  const dark = shade(c, -34);
  const light = shade(c, 32);
  const isCarved = o.ukiran === 'Ukiran Jepara';
  const hasJok = o.bantalan !== 'Tanpa Jok';
  const kainHex = CUSHION_COLORS.find((x) => x.key === o.warnaKain)?.hex || '#EBE0CC';

  // Helper kursi makan tampak samping (menghadap kiri/kanan ke arah meja)
  const SideDiningChair = ({ x, w, h, seatH, dir = 1 }) => {
    const pw = 4;
    const seatY = FLOOR - seatH;
    const topY = FLOOR - h;
    const backX = dir === 1 ? x : x + w - pw;
    const frontX = dir === 1 ? x + w - pw : x;
    return (
      <g>
        <R x={backX} y={topY} w={pw} h={h} fill={shade(c, -18)} stroke={dark} sw={0.8} rx={1} />
        <R x={frontX} y={seatY} w={pw} h={seatH} fill={shade(c, -18)} stroke={dark} sw={0.8} rx={1} />
        <R x={x} y={seatY} w={w} h={4.5} fill={`url(#${pid}-wood)`} stroke={dark} sw={0.9} rx={1} />
        {hasJok && (
          <R x={dir === 1 ? x + pw : x + 1} y={seatY - 4.5} w={w - pw - 1} h={4.5} fill={kainHex} stroke={shade(kainHex, -25)} sw={0.8} rx={2} />
        )}
      </g>
    );
  };

  if (isSide) {
    const s = 0.86;
    const tblW = 90 * s;
    const tblH = 76 * s;
    const chW = 44 * s;
    const chH = 94 * s;
    const seatH = 45 * s;
    const gap = 8;
    const totalW = tblW + chW * 2 + gap * 2;
    const x0 = CX - totalW / 2;
    const tblX = CX - tblW / 2;
    const tblY = FLOOR - tblH;

    return (
      <g>
        {showScale && <HumanScale scale={s} x={Math.max(24, x0 - 28)} />}
        <Shadow w={totalW + 16} />

        {/* Kursi ujung tengah di belakang meja (khusus 6 atau 8 kursi) */}
        {count >= 6 && (
          <g opacity="0.88">
            <R x={CX - 18} y={FLOOR - chH} w={36} h={chH - seatH} fill={shade(c, -10)} stroke={dark} sw={0.9} rx={2} />
            <R x={CX - 18} y={FLOOR - seatH} w={4} h={seatH} fill={shade(c, -22)} />
            <R x={CX + 14} y={FLOOR - seatH} w={4} h={seatH} fill={shade(c, -22)} />
          </g>
        )}

        {/* Kursi Kiri & Kanan menghadap meja */}
        <SideDiningChair x={x0} w={chW} h={chH} seatH={seatH} dir={1} />
        <SideDiningChair x={tblX + tblW + gap} w={chW} h={chH} seatH={seatH} dir={-1} />

        {/* Meja Makan Tampak Samping (Lebar 90 cm) */}
        <R x={tblX + 5} y={tblY + 6} w={6} h={tblH - 6} fill={shade(c, -20)} />
        <R x={tblX + tblW - 11} y={tblY + 6} w={6} h={tblH - 6} fill={shade(c, -20)} />
        <R x={tblX + 10} y={tblY + 6} w={tblW - 20} h={9} fill={shade(c, -10)} />
        <R x={tblX - 3} y={tblY} w={tblW + 6} h={6.5} fill={`url(#${pid}-wood)`} stroke={dark} sw={1} rx={2} />

        <HDim x1={x0} x2={x0 + totalW} y={FLOOR + 14} label="Tampak Samping (Lebar Meja 90 cm)" />
        <VDim y1={FLOOR - chH} y2={FLOOR} x={x0 + totalW + 14} label="T 94 cm" />
      </g>
    );
  }

  // TAMPAK DEPAN
  const tblWcm = count >= 8 ? 220 : count >= 6 ? 180 : 135;
  const s = count >= 8 ? 0.68 : 0.76;
  const tblW = tblWcm * s;
  const tblH = 76 * s;
  const tblY = FLOOR - tblH;
  const x0 = CX - tblW / 2;
  const chW = 42 * s;
  const chH = 94 * s;
  const seatH = 45 * s;
  const chY = FLOOR - chH;
  const endGap = 6;
  const outerLeft = count >= 6 ? x0 - chW - endGap : x0;
  const outerRight = count >= 6 ? x0 + tblW + chW + endGap : x0 + tblW;

  return (
    <g>
      {showScale && <HumanScale scale={s} x={Math.max(18, outerLeft - 24)} />}
      <Shadow w={outerRight - outerLeft + 14} />

      {/* Denah Atas Mini menunjukkan susunan 4 / 6 / 8 kursi */}
      <g transform="translate(336 14)" className="lk-minimap">
        <rect width="74" height="50" rx="7" fill="#FFFDF8" stroke="#D8C7AE" strokeWidth="1.1" />
        <text x="37" y="12" textAnchor="middle" fill="#7A4A2B" fontSize="7" fontWeight="700">
          DENAH {count} KURSI
        </text>
        <rect x="19" y="23" width="36" height="14" rx="2" fill={c} stroke={dark} strokeWidth="0.8" />
        {Array.from({ length: perSide }).map((_, i) => {
          const cx = 19 + ((i + 0.5) * 36) / perSide - 3.5;
          return (
            <g key={i}>
              <rect x={cx} y="16" width="7" height="5" rx="1" fill={shade(c, 15)} stroke={dark} strokeWidth="0.6" />
              <rect x={cx} y="39" width="7" height="5" rx="1" fill={shade(c, 15)} stroke={dark} strokeWidth="0.6" />
            </g>
          );
        })}
        {count >= 6 && (
          <>
            <rect x="12" y="26.5" width="5" height="7" rx="1" fill={shade(c, 15)} stroke={dark} strokeWidth="0.6" />
            <rect x="57" y="26.5" width="5" height="7" rx="1" fill={shade(c, 15)} stroke={dark} strokeWidth="0.6" />
          </>
        )}
      </g>

      {/* Baris Kursi Belakang (lengkap kaki, jeruji/panel, jok, & mahkota ukir) */}
      {Array.from({ length: perSide }).map((_, i) => {
        const cx = x0 + ((i + 0.5) * tblW) / perSide - chW / 2;
        return (
          <g key={`b-${i}`}>
            {isCarved && (
              <JeparaCrest cx={cx + chW / 2} y={chY + 2} width={chW * 0.9} height={9} fill={`url(#${pid}-wood)`} dark={dark} light={light} />
            )}
            {/* Tiang kiri-kanan penuh ke lantai */}
            <R x={cx} y={chY} w={3.8} h={chH} fill={shade(c, -22)} rx={1} />
            <R x={cx + chW - 3.8} y={chY} w={3.8} h={chH} fill={shade(c, -22)} rx={1} />
            {/* Sandaran */}
            <R x={cx + 3.5} y={chY + 2} w={chW - 7} h={chH - seatH - 5} fill={`url(#${pid}-wood)`} stroke={dark} sw={0.9} rx={1.5} />
            {!isCarved && (
              <g stroke={dark} strokeWidth="1.2">
                {[-1, 0, 1].map((sl) => (
                  <line key={sl} x1={cx + chW / 2 + sl * 5} x2={cx + chW / 2 + sl * 5} y1={chY + 5} y2={FLOOR - seatH - 4} />
                ))}
              </g>
            )}
            {/* Dudukan & Jok */}
            <R x={cx} y={FLOOR - seatH} w={chW} h={4} fill={`url(#${pid}-wood)`} stroke={dark} sw={0.8} />
            {hasJok && <R x={cx + 2} y={FLOOR - seatH - 4} w={chW - 4} h={4} fill={kainHex} stroke={shade(kainHex, -25)} sw={0.8} rx={1.5} />}
          </g>
        );
      })}

      {/* Kursi Ujung Kiri & Kanan (menghadap ke dalam) khusus 6/8 Kursi */}
      {count >= 6 && (
        <>
          <SideDiningChair x={outerLeft} w={chW} h={chH} seatH={seatH} dir={1} />
          <SideDiningChair x={x0 + tblW + endGap} w={chW} h={chH} seatH={seatH} dir={-1} />
        </>
      )}

      {/* Meja Makan Utama di Depan */}
      <R x={x0 + 6} y={tblY + 6} w={6.5} h={tblH - 6} fill={shade(c, -20)} rx={1} />
      <R x={x0 + tblW - 12.5} y={tblY + 6} w={6.5} h={tblH - 6} fill={shade(c, -20)} rx={1} />
      <R x={x0 + 12} y={tblY + 6} w={tblW - 24} h={10} fill={shade(c, -10)} stroke={dark} sw={0.8} />
      {isCarved && <JeparaScrollBorder cx={CX} cy={tblY + 11} width={tblW - 28} height={8} dark={dark} light={light} />}
      <R x={x0 - 3} y={tblY} w={tblW + 6} h={6.5} fill={`url(#${pid}-wood)`} stroke={dark} sw={1.1} rx={2} />
      {sheen === 'glossy' && <R x={x0} y={tblY + 1.5} w={tblW} h={2} fill="#fff" opacity=".32" rx={1} />}

      <HDim x1={x0} x2={x0 + tblW} y={FLOOR + 14} label={`Meja ${tblWcm}×90 cm + ${count} Kursi`} />
      <VDim y1={chY} y2={FLOOR} x={outerRight + 12} label="T 94 cm" />
    </g>
  );
}

export default function FurniturePreview({
  type,
  dims,
  opts,
  finish,
  sheen = 'doff',
  view = 'front',
  showScale = true,
  personHeight = 170,
}) {
  const pid = useId().replace(/:/g, '');
  const finObj = FINISHES.find((f) => f.key === finish) || FINISHES[0];
  const c = finObj.color;
  const common = { dims, o: opts, c, sheen, view, showScale, pid };

  return (
    <HumanHeightContext.Provider value={personHeight}>
    <svg
      viewBox="-10 0 440 286"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Pratinjau furnitur custom Meuble Le'Koyo"
    >
      <defs>
        {/* Serat kayu lurus dari tekstur "Wood Wardrobe" (Javier Martín Hidalgo, CC BY 4.0), diwarnai sesuai pelitur. */}
        <mask id={`${pid}-grain`} maskContentUnits="userSpaceOnUse" x="0" y="0" width="120" height="44">
          <image href="/textures/serat-kayu-2d.png" width="120" height="44" preserveAspectRatio="none" />
        </mask>
        <pattern id={`${pid}-wood`} width="120" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(1.5)">
          <rect width="120" height="44" fill={c} />
          <rect width="120" height="44" fill={finObj.grain} mask={`url(#${pid}-grain)`} opacity="0.3" />
        </pattern>
        <linearGradient id={`${pid}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ECF7FA" />
          <stop offset=".5" stopColor="#CCE3EB" />
          <stop offset="1" stopColor="#F5FBFC" />
        </linearGradient>
        <linearGradient id={`${pid}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FCF8F1" />
          <stop offset="1" stopColor="#EFE3CE" />
        </linearGradient>
        <filter id={`${pid}-glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>

      <rect x="-10" width="440" height={FLOOR} fill={`url(#${pid}-wall)`} />
      <ellipse className="lk-glow" cx={CX} cy="30" rx="140" ry="60" fill="#FFFDF8" opacity=".55" />
      <rect x="-10" y={FLOOR} width="440" height="44" fill="#E6D5BA" />
      <line x1="-10" x2="430" y1={FLOOR} y2={FLOOR} stroke="#D3BE9E" strokeWidth="2" />

      {type === 'kitchen' && <Kitchen {...common} />}
      {type === 'meja' && <Meja {...common} />}
      {type === 'kursi' && <Kursi {...common} />}
      {type === 'sofa' && (
        <Kursi
          {...common}
          dims={{ w: dims.w || 175, sh: chairHeights(dims, 90).sh, bh: chairHeights(dims, 90).bh }}
          o={{ ...opts, sandaran: 'Panel Solid', bantalan: 'Pakai Jok' }}
        />
      )}
      {type === 'lemari' && <Lemari {...common} />}
      {(type === 'kamar' || type === 'set_kamar') && <Kamar {...common} />}
      {type === 'mimbar' && <MimbarReplica {...common} />}
      {type === 'set_tamu' && <SetTamu2D o={opts} c={c} sheen={sheen} view={view} showScale={showScale} pid={pid} />}
      {type === 'set_makan' && <SetMakan2D o={opts} c={c} sheen={sheen} view={view} showScale={showScale} pid={pid} />}
      {type === 'buffet' && <Buffet {...common} />}
      {type === 'partisi' && <Partisi {...common} />}
      {type === 'cermin' && <Cermin {...common} />}
      {type === 'lainnya' && <Lainnya {...common} />}
    </svg>
    </HumanHeightContext.Provider>
  );
}
