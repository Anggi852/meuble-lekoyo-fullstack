/*
 * Mesin ranting asli untuk bagian "Kenapa memilih Le'Koyo".
 * Kulit kayu & daun berasal dari foto ranting asli; ranting digambar di <canvas> dengan
 * "melilitkan" pita kulit kayu mengikuti lekuk path, sedikit demi sedikit.
 *
 * Batang utama (root) punya path tetap. Cabang (child) dihitung OTOMATIS dari titik yang tepat
 * berada di batang induknya, sehingga semua sambungan rapat dan cabang baru tumbuh setelah
 * ujung batang induk melewati titik pangkalnya.
 */

export const ASSETS = {
  bark: '/images/ranting/kulit-kayu.webp',
  // Daun asli: titik pangkal tangkai (pecahan gambar) dan arah daun dari tangkai (derajat).
  leaves: [
    { src: '/images/ranting/daun-1.webp', ax: 0.02, ay: 0.38, dir: 32 },
    { src: '/images/ranting/daun-2.webp', ax: 0.52, ay: 0.98, dir: -90 },
    { src: '/images/ranting/daun-3.webp', ax: 0.8, ay: 0.97, dir: -115 },
    { src: '/images/ranting/daun-4.webp', ax: 0.77, ay: 0.97, dir: -108 },
    { src: '/images/ranting/daun-5.webp', ax: 0.18, ay: 0.79, dir: -35 },
    { src: '/images/ranting/daun-6.webp', ax: 0.4, ay: 0.62, dir: -85 },
  ],
};

const BARK_W = 720;
const BARK_H = 56;
const P_TRUNK = 2; // pangkat easing tumbuh batang utama
const P_TWIG = 3; // pangkat easing tumbuh cabang
const LEAF_MS = 650;

/*
 * Keterangan SPEC:
 *   s: slide tempat batang tumbuh; t0/dur: mulai & lama tumbuh (detik setelah slide tiba)
 *   trunk: batang utama (tumbuh lebih tenang); joint: ujung tidak meruncing (disambung batang berikutnya)
 *   parent + (at | atX | atY): titik pangkal di induk; to: titik tujuan, atau dir (derajat) + len
 *   leaf: [nomor daun, skala]; prod: nomor slot produk di ujung; hang: [{ at, slot }] produk tergantung di batang
 */
export const LAYOUTS = {
  desktop: {
    frame: { w: 1000, h: 600 },
    title: { top: 220 },
    // Slide 2: tiga video besar berjejer selang-seling naik-turun; batang melintas di belakangnya.
    videos: [
      { left: 20, top: 636, size: 300, reach: { atX: 170, yMin: 620, yMax: 1000 } },
      { left: 350, top: 694, size: 300, reach: { atX: 500, yMin: 620, yMax: 1000 } },
      { left: 680, top: 636, size: 300, reach: { atX: 830, yMin: 620, yMax: 1000 } },
    ],
    labels: [
      { left: 20, top: 948, width: 300 },
      { left: 350, top: 1006, width: 320 },
      { left: 680, top: 948, width: 300 },
    ],
    cta: { left: 150, top: 1340, width: 340 },
    // Slide 3: foto produk besar dalam dua baris (atas tergantung di batang, bawah di ujung cabang).
    productWidth: 124,
    spec: [
      // Batang utama: SATU path mulus dari slide 1 sampai 3; tumbuh bertahap per slide (stops).
      {
        id: 'TR', trunk: 1, w0: 34, w1: 4,
        d: 'M-340 440 C-110 420 110 390 250 412 S470 470 490 545 S470 640 360 650 S120 690 150 760 S330 900 480 880 S720 760 830 790 S1000 840 990 960 S560 1120 490 1200 S560 1290 640 1300 S770 1280 840 1268 S930 1272 962 1300',
        stops: [{ s: 0, y: 600, dur: 1.5 }, { s: 1, y: 1200, dur: 2.2 }, { s: 2, dur: 1.7 }],
        hang: [{ atX: 700, yMin: 1200, slot: 0 }, { atX: 905, yMin: 1200, slot: 3 }],
      },
      { id: 'T', s: 0, t0: 0.1, dur: 1.4, w0: 24, w1: 6, d: 'M1340 30 C1120 52 990 44 870 86 S690 138 590 116', leaf: [2, 0.48] },
      { parent: 'T', atX: 880, dir: -80, len: 62, bend: -25, w0: 8, w1: 2, leaf: [1, 0.4] },
      { parent: 'T', atX: 710, dir: 105, len: 48, bend: 25, w0: 7, w1: 2, leaf: [3, 0.34] },
      { id: 'A1', parent: 'TR', atX: 110, yMax: 600, dir: -100, len: 150, bend: -12, w0: 15, w1: 4, leaf: [5, 0.5] },
      { parent: 'A1', at: 0.58, dir: -150, len: 48, bend: -15, w0: 6, w1: 2, leaf: [4, 0.34] },
      { parent: 'TR', atX: 390, yMax: 600, dir: -38, len: 80, bend: 14, w0: 7, w1: 2, leaf: [0, 0.4] },

      { parent: 'TR', atX: 335, yMin: 820, yMax: 1000, dir: 70, len: 30, bend: 20, w0: 5, w1: 1.5, leaf: [2, 0.3] },
      { parent: 'TR', atX: 665, yMin: 700, yMax: 860, dir: -70, len: 30, bend: -20, w0: 5, w1: 1.5, leaf: [1, 0.3] },
      { parent: 'TR', atX: 420, yMin: 620, yMax: 690, dir: -120, len: 34, bend: -20, w0: 5, w1: 1.5, leaf: [3, 0.3] },
      { parent: 'TR', atX: 760, yMin: 1040, yMax: 1200, dir: -60, len: 32, bend: 20, w0: 4, w1: 1.5, leaf: [0, 0.28] },

      { id: 'C1', parent: 'TR', atX: 800, yMin: 1200, to: [800, 1500], bend: 8, w0: 11, w1: 3, prod: 1 },
      { parent: 'TR', atX: 600, yMin: 1200, to: [590, 1496], bend: -6, w0: 10, w1: 3, prod: 2 },
      { parent: 'TR', atX: 750, yMin: 1200, dir: -70, len: 40, bend: -20, w0: 5, w1: 1.5, leaf: [1, 0.32] },
      { parent: 'TR', atX: 850, yMin: 1200, dir: -110, len: 36, bend: 15, w0: 5, w1: 1.5, leaf: [5, 0.36] },
      { parent: 'C1', at: 0.55, dir: -20, len: 30, bend: -15, w0: 4, w1: 1.5, leaf: [2, 0.26] },
      { parent: 'TR', atX: 930, yMin: 1200, dir: -75, len: 30, bend: -20, w0: 4, w1: 1.5, leaf: [0, 0.24] },
    ],
  },
  mobile: {
    frame: { w: 400, h: 720 },
    title: { top: 250 },
    videos: [
      { left: 240, top: 760, size: 150, branch: 'v1' },
      { left: 10, top: 955, size: 150, branch: 'v2' },
      { left: 240, top: 1150, size: 150, branch: 'v3' },
    ],
    labels: [
      { left: 8, top: 816, width: 150, align: 'right', branch: 'v1' },
      { left: 248, top: 1008, width: 148, align: 'left', branch: 'v2' },
      { left: 8, top: 1206, width: 150, align: 'right', branch: 'v3' },
    ],
    cta: { left: 24, top: 1466, width: 286 },
    productWidth: 86,
    spec: [
      {
        id: 'TR', trunk: 1, w0: 26, w1: 3,
        d: 'M-220 520 C-60 500 80 470 160 500 S220 600 205 660 S216 830 202 880 S178 970 205 1030 S230 1110 198 1170 S178 1260 200 1300 S206 1400 200 1440 S330 1490 344 1560 S350 1650 300 1690 S200 1716 150 1724 S70 1734 44 1762',
        stops: [{ s: 0, y: 720, dur: 1.5 }, { s: 1, y: 1440, dur: 1.8 }, { s: 2, dur: 1.7 }],
        prod: 3,
      },
      { id: 'T', s: 0, t0: 0.1, dur: 1.3, w0: 20, w1: 5, d: 'M640 70 C520 80 440 70 360 110 S240 160 170 140', leaf: [2, 0.4] },
      { parent: 'T', atX: 340, dir: -85, len: 50, bend: -20, w0: 7, w1: 2, leaf: [1, 0.34] },
      { parent: 'T', atX: 240, dir: 100, len: 40, bend: 20, w0: 6, w1: 2, leaf: [3, 0.3] },
      { id: 'A1', parent: 'TR', atX: 52, dir: -100, len: 72, bend: -12, w0: 12, w1: 3, leaf: [5, 0.42] },
      { parent: 'A1', at: 0.6, dir: -150, len: 38, bend: -15, w0: 5, w1: 1.5, leaf: [4, 0.3] },
      { parent: 'TR', atX: 150, dir: 20, len: 60, bend: 18, w0: 6, w1: 2, leaf: [0, 0.32] },

      { id: 'v1', parent: 'TR', atY: 836, to: [264, 832], bend: -6, w0: 9, w1: 6, joint: 1 },
      { id: 'v2', parent: 'TR', atY: 1032, to: [136, 1028], bend: 6, w0: 9, w1: 6, joint: 1 },
      { id: 'v3', parent: 'TR', atY: 1226, to: [264, 1222], bend: -6, w0: 9, w1: 6, joint: 1 },
      { parent: 'TR', atY: 760, dir: -150, len: 28, bend: -20, w0: 4, w1: 1.5, leaf: [2, 0.26] },
      { parent: 'TR', atY: 930, dir: -35, len: 26, bend: 20, w0: 4, w1: 1.5, leaf: [1, 0.24] },
      { parent: 'TR', atY: 1100, dir: -145, len: 26, bend: -20, w0: 4, w1: 1.5, leaf: [3, 0.24] },
      { parent: 'TR', atY: 1350, dir: -40, len: 26, bend: 20, w0: 4, w1: 1.5, leaf: [0, 0.24] },

      { parent: 'TR', atY: 1690, to: [334, 1756], bend: 8, w0: 8, w1: 3, prod: 0 },
      { id: 'C1', parent: 'TR', atY: 1712, to: [236, 1836], bend: 8, w0: 9, w1: 3, prod: 1 },
      { parent: 'TR', atY: 1722, to: [140, 1880], bend: -8, w0: 9, w1: 3, prod: 2 },
      { parent: 'TR', atY: 1520, dir: -40, len: 30, bend: -15, w0: 4, w1: 1.5, leaf: [1, 0.26] },
      { parent: 'TR', atY: 1745, dir: -150, len: 28, bend: 15, w0: 4, w1: 1.5, leaf: [5, 0.28] },
      { parent: 'C1', at: 0.5, dir: -20, len: 24, bend: -15, w0: 3, w1: 1.2, leaf: [2, 0.22] },
    ],
  },
};

const rad = (d) => (d * Math.PI) / 180;
const growAt = (b, f) => 1 - (1 - f) ** (1 / (b.trunk ? P_TRUNK : P_TWIG));

export function widthAt(b, s) {
  const t = Math.min(1, s / b.L);
  let w = b.w0 + (b.w1 - b.w0) * t ** 0.8;
  const left = b.L - s;
  if (!b.joint && left < 16) w *= Math.max(0.12, (left / 16) ** 0.65);
  return w;
}

// Ubah path (perintah M, C, S absolut) menjadi daftar kurva Bezier kubik.
function parseCubics(d) {
  const tok = d.match(/[MCS]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [];
  const segs = [];
  let i = 0;
  let cur = { x: 0, y: 0 };
  let lastC2 = null;
  let cmd = '';
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[MCS]/i.test(tok[i])) cmd = tok[i++].toUpperCase();
    if (cmd === 'M') {
      cur = { x: num(), y: num() };
      lastC2 = null;
      cmd = 'L?';
    } else if (cmd === 'C') {
      const c1 = { x: num(), y: num() };
      const c2 = { x: num(), y: num() };
      const p3 = { x: num(), y: num() };
      segs.push([cur, c1, c2, p3]);
      lastC2 = c2;
      cur = p3;
    } else if (cmd === 'S') {
      const c1 = lastC2 ? { x: 2 * cur.x - lastC2.x, y: 2 * cur.y - lastC2.y } : cur;
      const c2 = { x: num(), y: num() };
      const p3 = { x: num(), y: num() };
      segs.push([cur, c1, c2, p3]);
      lastC2 = c2;
      cur = p3;
    } else {
      i += 1; // token tak dikenal: lewati
    }
  }
  return segs;
}

const bez = (a, b, c, d, t) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};
const bezD = (a, b, c, d, t) => {
  const u = 1 - t;
  return 3 * u * u * (b - a) + 6 * u * t * (c - b) + 3 * t * t * (d - c);
};

// Ambil titik merata (tiap ~1,1 satuan) sepanjang path dengan rumus Bezier: jauh lebih cepat
// daripada getPointAtLength milik browser (yang lambat untuk path panjang).
function samplePath(b) {
  const segs = parseCubics(b.d);
  const dense = [];
  let acc = 0;
  let prev = null;
  segs.forEach(([p0, p1, p2, p3]) => {
    const approx = Math.hypot(p1.x - p0.x, p1.y - p0.y) + Math.hypot(p2.x - p1.x, p2.y - p1.y) + Math.hypot(p3.x - p2.x, p3.y - p2.y);
    const n = Math.max(8, Math.ceil(approx / 0.6));
    for (let k = prev ? 1 : 0; k <= n; k += 1) {
      const t = k / n;
      const x = bez(p0.x, p1.x, p2.x, p3.x, t);
      const y = bez(p0.y, p1.y, p2.y, p3.y, t);
      if (prev) acc += Math.hypot(x - prev.x, y - prev.y);
      const a = Math.atan2(bezD(p0.y, p1.y, p2.y, p3.y, t), bezD(p0.x, p1.x, p2.x, p3.x, t));
      prev = { x, y, a, s: acc };
      dense.push(prev);
    }
  });
  b.L = acc;
  b.pts = [];
  let j = 0;
  for (let s = 0; s <= acc; s += 1.1) {
    while (j < dense.length - 2 && dense[j + 1].s < s) j += 1;
    const A = dense[j];
    const Bp = dense[j + 1] || A;
    const f = Bp.s > A.s ? (s - A.s) / (Bp.s - A.s) : 0;
    b.pts.push({ x: A.x + (Bp.x - A.x) * f, y: A.y + (Bp.y - A.y) * f, a: A.a, s });
  }
  b.tip = b.pts[b.pts.length - 1];
}

// Indeks titik pada batang: at (pecahan panjang), atX (x terdekat), atau atY (pertama kali mencapai y).
function pointIndex(p, sp) {
  if (sp.atY != null) {
    const i = p.pts.findIndex((q) => q.y >= sp.atY);
    return i < 0 ? p.pts.length - 1 : i;
  }
  if (sp.atX != null) {
    let best = Infinity;
    let idx = 0;
    const yMin = sp.yMin ?? -Infinity;
    const yMax = sp.yMax ?? Infinity;
    p.pts.forEach((q, k) => {
      if (q.y < yMin || q.y > yMax) return;
      const d = Math.abs(q.x - sp.atX);
      if (d < best) {
        best = d;
        idx = k;
      }
    });
    return idx;
  }
  return Math.round(sp.at * (p.pts.length - 1));
}

// Kapan (slide & detik) ujung batang yang sedang tumbuh mencapai panjang s.
function reachTime(b, s) {
  if (b.stops) {
    const st = b.stops.find((x) => s <= x.L1 + 0.01) || b.stops[b.stops.length - 1];
    const f = (s - st.L0) / Math.max(1, st.L1 - st.L0);
    return { s: st.s, t: st.t0 + st.dur * growAt(b, Math.min(1, Math.max(0, f))) };
  }
  return { s: b.s, t: b.t0 + b.dur * growAt(b, s / b.L) };
}

/** Hitung semua batang & cabang, urutan gambar, titik produk, dan waktu selesai tiap slide. */
const sceneCache = new Map();

export function buildScene(layout) {
  // Hasil disimpan: saat kembali ke Beranda tidak dihitung ulang.
  if (sceneCache.has(layout)) return sceneCache.get(layout);
  const byId = {};
  const branches = [];

  layout.spec.forEach((sp) => {
    const b = { ...sp, depth: 0 };
    if (sp.parent) {
      const p = byId[sp.parent];
      b.depth = p.depth + 1;
      b.trunk = 0;
      const i = pointIndex(p, sp);
      const P = p.pts[i];
      b.w0 = Math.min(sp.w0, widthAt(p, P.s) * 0.62);
      const born = reachTime(p, P.s);
      let E;
      let a0;
      if (sp.to) {
        E = { x: sp.to[0], y: sp.to[1] };
        a0 = Math.atan2(E.y - P.y, E.x - P.x);
      } else {
        a0 = rad(sp.dir);
        E = { x: P.x + Math.cos(a0) * sp.len, y: P.y + Math.sin(a0) * sp.len };
      }
      const len = Math.hypot(E.x - P.x, E.y - P.y);
      const bend = rad(sp.bend || 0);
      const a1 = a0 + bend;
      const c1 = { x: P.x + Math.cos(a0 - bend * 0.5) * len * 0.38, y: P.y + Math.sin(a0 - bend * 0.5) * len * 0.38 };
      const c2 = { x: E.x - Math.cos(a1) * len * 0.38, y: E.y - Math.sin(a1) * len * 0.38 };
      b.d = `M${P.x} ${P.y} C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${E.x} ${E.y}`;
      // Cabang mulai tumbuh tepat saat ujung induk melewati titik pangkalnya.
      b.s = born.s;
      b.t0 = born.t + 0.04;
      b.dur = Math.max(0.28, len / 170);
    }
    samplePath(b);
    if (b.stops) {
      // Potong batang per slide; tiap bagian menyambung tepat di ujung bagian sebelumnya.
      let from = 0;
      let prevIdx = 0;
      b.stops = b.stops.map((st, k) => {
        let idx = b.pts.length - 1;
        if (st.y != null && k < b.stops.length - 1) {
          const found = b.pts.findIndex((q, j) => j > prevIdx && q.y >= st.y);
          if (found > 0) idx = found;
        }
        prevIdx = idx;
        const seg = { ...st, t0: st.t0 || 0, L0: from, L1: b.pts[idx].s };
        from = seg.L1;
        return seg;
      });
      b.s = b.stops[0].s;
      b.t0 = 0;
      b.dur = b.stops[0].dur;
    }
    if (b.id) byId[b.id] = b;
    branches.push(b);
  });

  // Cabang digambar dulu, batang terakhir -> pangkal cabang tertutup kulit batang (sambungan rapat).
  const drawOrder = [...branches].sort((a, b) => b.depth - a.depth);

  const products = [];
  branches.forEach((b) => {
    if (b.prod != null) {
      const born = reachTime(b, b.L);
      products.push({ slot: b.prod, s: born.s, x: b.tip.x, y: b.tip.y + widthAt(b, b.L) / 2, t: born.t });
    }
    (b.hang || []).forEach((h) => {
      const pt = b.pts[pointIndex(b, h)];
      const born = reachTime(b, pt.s);
      products.push({ slot: h.slot, s: born.s, x: pt.x, y: pt.y + widthAt(b, pt.s) / 2 - 1, t: born.t });
    });
  });

  const slideEnd = [0, 0, 0];
  branches.forEach((b) => {
    if (b.stops) b.stops.forEach((st) => (slideEnd[st.s] = Math.max(slideEnd[st.s], st.t0 + st.dur)));
    else slideEnd[b.s] = Math.max(slideEnd[b.s], b.t0 + b.dur + (b.leaf ? LEAF_MS / 1000 + 0.1 : 0));
  });
  products.forEach((p) => {
    slideEnd[p.s] = Math.max(slideEnd[p.s], p.t + 1);
  });

  // Waktu muncul kotak video/teks: saat cabangnya hampir masuk ke balik kotak.
  const appearAt = (item) => {
    if (item.branch) {
      const b = byId[item.branch];
      return b ? { s: b.s, t: b.t0 + b.dur * 0.7 } : { s: 1, t: 0 };
    }
    const tr = byId.TR;
    const pt = tr.pts[pointIndex(tr, item.reach)];
    const r = reachTime(tr, pt.s);
    return { s: r.s, t: Math.max(0, r.t - 0.15) };
  };
  const scene = { branches, byId, drawOrder, products, slideEnd, appearAt };
  sceneCache.set(layout, scene);
  return scene;
}

/** Gambar ranting & daun pada waktu tertentu. timeIn(s) = detik sejak slide s tiba (-1 = belum). */
export function drawScene(ctx, scene, assets, now, timeIn) {
  const { branches, drawOrder } = scene;
  branches.forEach((b) => {
    if (b.stops) {
      // Panjang tampak = bagian slide yang sudah tiba, masing-masing tumbuh sesuai waktunya.
      let len = 0;
      b.stops.forEach((st) => {
        const t = timeIn(st.s) - st.t0;
        if (t <= 0) return;
        const g = Math.min(1, t / st.dur);
        len = Math.max(len, st.L0 + (1 - (1 - g) ** P_TRUNK) * (st.L1 - st.L0));
      });
      b.visibleLen = len;
      b.grow = len >= b.L - 0.5 ? 1 : len / b.L;
      return;
    }
    const t = timeIn(b.s) - b.t0;
    b.grow = t <= 0 ? 0 : Math.min(1, t / b.dur);
  });

  const bark = assets.bark;
  if (bark?.complete && bark.naturalWidth) {
    drawOrder.forEach((b) => {
      if (b.grow <= 0) return;
      const len = b.stops ? b.visibleLen : (1 - (1 - b.grow) ** (b.trunk ? P_TRUNK : P_TWIG)) * b.L;
      const k = BARK_H / Math.max(8, b.w0);
      for (const p of b.pts) {
        if (p.s > len) break;
        const w = widthAt(b, p.s);
        let u = (p.s * k) % (BARK_W * 2);
        if (u > BARK_W) u = BARK_W * 2 - u; // pita kulit kayu dipantulkan bolak-balik agar tanpa sambungan
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.drawImage(bark, Math.min(BARK_W - 2, u), 0, 2, BARK_H, -0.4, -w / 2, 2.2, w);
        ctx.restore();
      }
    });
  }

  // Daun mekar SETELAH rantingnya selesai tumbuh, dari pangkal tangkai di ujung ranting.
  branches.forEach((b) => {
    if (!b.leaf || b.grow < 1) return;
    const g = Math.min(1, ((timeIn(b.s) - b.t0 - b.dur) * 1000) / LEAF_MS);
    if (g <= 0) return;
    const [li, sc] = b.leaf;
    const img = assets.leaves[li];
    const meta = ASSETS.leaves[li];
    if (!img?.complete || !img.naturalWidth || !meta) return;
    const e = 1 - (1 - g) ** 3;
    const sway = Math.sin(now / 950 + li * 1.7) * 3 + Math.sin(now / 380 + li) * 1.1;
    ctx.save();
    ctx.translate(b.tip.x, b.tip.y);
    ctx.rotate(rad((b.tip.a * 180) / Math.PI - meta.dir + sway * e));
    const k = sc * (0.15 + 0.85 * e);
    ctx.globalAlpha = Math.min(1, g * 2);
    ctx.drawImage(img, -meta.ax * img.width * k, -meta.ay * img.height * k, img.width * k, img.height * k);
    ctx.restore();
  });
}
