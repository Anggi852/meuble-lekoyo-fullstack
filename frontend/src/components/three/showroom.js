// Ruang showroom realistis untuk pratinjau 3D furnitur Meuble Le'Koyo.
// Semua tekstur dibuat prosedural di canvas (tanpa unduhan aset) agar tetap ringan & offline.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const TAU = Math.PI * 2;

/* ================================================================== */
/* UTILITAS                                                            */
/* ================================================================== */
export function createRng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(a, b) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Canvas prosedural dibuat sekali per sesi lalu dipakai ulang tiap kali tampilan 3D dibuka.
const CANVAS_CACHE = new Map();
function cachedCanvas(key, build) {
  if (!CANVAS_CACHE.has(key)) CANVAS_CACHE.set(key, build());
  return CANVAS_CACHE.get(key);
}

function canvasTexture(canvas, { srgb = true, repeat = true, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.anisotropy = anisotropy;
  return tex;
}

// Noise halus yang bisa di-tile dengan periode n sel.
function noiseGrid(n, rand) {
  const g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i += 1) g[i] = rand();
  return (x, y) => {
    const xf = Math.floor(x);
    const yf = Math.floor(y);
    let fx = x - xf;
    let fy = y - yf;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const x0 = ((xf % n) + n) % n;
    const y0 = ((yf % n) + n) % n;
    const x1 = (x0 + 1) % n;
    const y1 = (y0 + 1) % n;
    const a = g[y0 * n + x0];
    const b = g[y0 * n + x1];
    const c = g[y1 * n + x0];
    const d = g[y1 * n + x1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

function fbmField(w, h, { base = 4, octaves = 4, seed = 7 } = {}) {
  const rand = createRng(seed);
  const layers = [];
  let norm = 0;
  for (let o = 0; o < octaves; o += 1) {
    const n = base * 2 ** o;
    const amp = 0.5 ** o;
    layers.push({ n, amp, f: noiseGrid(n, rand) });
    norm += amp;
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let v = 0;
      for (let o = 0; o < layers.length; o += 1) {
        const L = layers[o];
        v += L.f((x / w) * L.n, (y / h) * L.n) * L.amp;
      }
      out[y * w + x] = v / norm;
    }
  }
  return out;
}

/* ================================================================== */
/* PROFIL KUALITAS (HP vs DESKTOP)                                     */
/* ================================================================== */
export function getQualityProfile() {
  const hasWindow = typeof window !== 'undefined';
  const coarse = hasWindow && window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
  const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 8;
  const memory = (typeof navigator !== 'undefined' && navigator.deviceMemory) || 8;
  const low = coarse || cores <= 4 || memory <= 4;
  return {
    low,
    // Supersampling: render lebih rapat dari layar agar tepi & serat kayu tajam.
    pixelBoost: low ? 1.25 : 1.6,
    maxPixelRatio: low ? 2.5 : 3,
    maxPixels: low ? 2.4e6 : 5.2e6,
    shadowMapSize: low ? 2048 : 4096,
    ambientOcclusion: !low,
    msaaSamples: low ? 0 : 4,
    floorTexSize: low ? 1024 : 2048,
  };
}

/* ================================================================== */
/* ENVIRONMENT CAHAYA RUANGAN HANGAT (UNTUK PANTULAN REALISTIS)        */
/* ================================================================== */
export function createWarmEnvironment(renderer) {
  const scene = new THREE.Scene();
  const geometry = new THREE.BoxGeometry();
  geometry.deleteAttribute('uv');

  const roomMat = new THREE.MeshStandardMaterial({ color: 0xcdbca3, side: THREE.BackSide, roughness: 1 });
  const room = new THREE.Mesh(geometry, roomMat);
  room.scale.set(30, 16, 30);
  room.position.y = 7;
  scene.add(room);

  const floorMat = new THREE.MeshStandardMaterial({ color: 0xb9a68b, roughness: 1 });
  const floor = new THREE.Mesh(geometry, floorMat);
  floor.scale.set(29.8, 0.1, 29.8);
  floor.position.y = -0.95;
  scene.add(floor);

  const blockMat = new THREE.MeshStandardMaterial({ color: 0x9c7d5c, roughness: 0.9 });
  [
    [-6, 1.2, -9, 4, 3.2, 1.6],
    [8, 0.6, -6, 2.4, 2, 2.4],
    [9, 1.6, 7, 1.6, 4.2, 3],
  ].forEach(([x, y, z, sx, sy, sz]) => {
    const b = new THREE.Mesh(geometry, blockMat);
    b.position.set(x, y, z);
    b.scale.set(sx, sy, sz);
    scene.add(b);
  });

  const mainLight = new THREE.PointLight(0xfff0db, 620, 30, 2);
  mainLight.position.set(0, 12, 0);
  scene.add(mainLight);

  const areaMat = (intensity, color) =>
    new THREE.MeshLambertMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity });

  const panels = [
    // Jendela besar di sisi kiri (-x) — sumber cahaya utama, sama dengan jendela di ruangan.
    [areaMat(34, 0xf3f7ff), [-14.8, 5.5, 1.5], [0.1, 7.5, 10]],
    // Panel plafon hangat
    [areaMat(16, 0xffe4bf), [0, 14.8, 0], [9, 0.1, 9]],
    // Pantulan lembut dari depan & kanan
    [areaMat(9, 0xfff1df), [0, 6, 14.8], [10, 6, 0.1]],
    [areaMat(5, 0xffead2), [14.8, 6, -3], [0.1, 5, 7]],
  ];
  panels.forEach(([mat, pos, scale]) => {
    const m = new THREE.Mesh(geometry, mat);
    m.position.set(...pos);
    m.scale.set(...scale);
    scene.add(m);
  });

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.035);
  pmrem.dispose();

  const disposables = new Set([geometry]);
  scene.traverse((o) => {
    if (o.isMesh) disposables.add(o.material);
  });
  disposables.forEach((d) => d.dispose());

  return { texture: rt.texture, dispose: () => rt.dispose() };
}

/* ================================================================== */
/* LATAR LANGIT / STUDIO (DITAMPILKAN DI LUAR DINDING RUANGAN)         */
/* ================================================================== */
function createGradientTexture(stops) {
  const c = makeCanvas(8, 512);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([p, col]) => g.addColorStop(p, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 8, 512);
  return canvasTexture(c, { repeat: false, anisotropy: 1 });
}

/* ================================================================== */
/* TEKSTUR LANTAI KERAMIK 60x60 MENGILAP                               */
/* ================================================================== */
const TILE_SPAN_M = 2.4; // 4 x 4 keramik @ 60 cm per tekstur

function createTileTextures(size, anisotropy) {
  const { color, rough, bump } = cachedCanvas(`tiles-${size}`, () => paintTileCanvases(size));
  return {
    map: canvasTexture(color, { anisotropy }),
    roughnessMap: canvasTexture(rough, { srgb: false, anisotropy }),
    bumpMap: canvasTexture(bump, { srgb: false, anisotropy }),
  };
}

function paintTileCanvases(size) {
  const tiles = 4;
  const T = size / tiles;
  const rand = createRng(4242);
  const color = makeCanvas(size, size);
  const ctx = color.getContext('2d');

  const cloud = makeCanvas(40, 40);
  const cctx = cloud.getContext('2d');
  const paintCloud = () => {
    const img = cctx.createImageData(40, 40);
    for (let i = 0; i < 1600; i += 1) {
      const v = 120 + rand() * 135;
      img.data[i * 4] = v;
      img.data[i * 4 + 1] = v * 0.97;
      img.data[i * 4 + 2] = v * 0.92;
      img.data[i * 4 + 3] = 255;
    }
    cctx.putImageData(img, 0, 0);
  };

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  for (let ty = 0; ty < tiles; ty += 1) {
    for (let tx = 0; tx < tiles; tx += 1) {
      const x = tx * T;
      const y = ty * T;
      const j = (rand() - 0.5) * 7;
      ctx.fillStyle = `rgb(${212 + j}, ${206 + j}, ${196 + j * 0.9})`;
      ctx.fillRect(x, y, T, T);

      // Awan halus khas keramik marmer
      paintCloud();
      ctx.globalAlpha = 0.11;
      ctx.drawImage(cloud, x, y, T, T);
      paintCloud();
      ctx.globalAlpha = 0.07;
      ctx.drawImage(cloud, 0, 0, 20, 20, x, y, T, T);

      // Urat tipis
      ctx.globalAlpha = 1;
      const veins = 2 + Math.floor(rand() * 2);
      for (let v = 0; v < veins; v += 1) {
        ctx.strokeStyle = `rgba(${150 + rand() * 30}, ${135 + rand() * 25}, ${115 + rand() * 20}, ${0.07 + rand() * 0.08})`;
        ctx.lineWidth = (0.6 + rand() * 1.4) * (size / 1024);
        ctx.beginPath();
        let px = x + rand() * T;
        let py = y;
        ctx.moveTo(px, py);
        const steps = 6;
        for (let s = 1; s <= steps; s += 1) {
          const nx = px + (rand() - 0.5) * T * 0.35;
          const ny = y + (T * s) / steps;
          ctx.quadraticCurveTo(px + (rand() - 0.5) * T * 0.3, (py + ny) / 2, nx, ny);
          px = Math.min(x + T, Math.max(x, nx));
          py = ny;
        }
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;

  // Nat keramik (setengah di tiap tepi agar tekstur mulus saat diulang)
  const grout = Math.max(2, Math.round(size / 600));
  ctx.fillStyle = '#9f907b';
  for (let i = 0; i <= tiles; i += 1) {
    const p = i * T;
    ctx.fillRect(p - grout / 2, 0, grout, size);
    ctx.fillRect(0, p - grout / 2, size, grout);
  }

  const R = 1024;
  const k = R / size;
  const rough = makeCanvas(R, R);
  const rctx = rough.getContext('2d');
  rctx.fillStyle = 'rgb(44,44,44)';
  rctx.fillRect(0, 0, R, R);
  const rn = rctx.getImageData(0, 0, R, R);
  for (let i = 0; i < R * R; i += 1) {
    const v = 40 + hash2(i, 7) * 14;
    rn.data[i * 4] = v;
    rn.data[i * 4 + 1] = v;
    rn.data[i * 4 + 2] = v;
  }
  rctx.putImageData(rn, 0, 0);
  rctx.fillStyle = 'rgb(232,232,232)';
  const bump = makeCanvas(R, R);
  const bctx = bump.getContext('2d');
  bctx.fillStyle = '#ffffff';
  bctx.fillRect(0, 0, R, R);
  for (let i = 0; i <= tiles; i += 1) {
    const p = i * T * k;
    rctx.fillRect(p - 3, 0, 6, R);
    rctx.fillRect(0, p - 3, R, 6);
    bctx.fillStyle = '#8a8a8a';
    bctx.fillRect(p - 4, 0, 8, R);
    bctx.fillRect(0, p - 4, R, 8);
    bctx.fillStyle = '#1a1a1a';
    bctx.fillRect(p - 2, 0, 4, R);
    bctx.fillRect(0, p - 2, R, 4);
  }

  return { color, rough, bump };
}

/* ================================================================== */
/* TEKSTUR DINDING PLESTER, RUMPUT, KARPET, LUKISAN, DAUN, JENDELA     */
/* ================================================================== */
function createPlasterTextures(anisotropy) {
  const { color, bump } = cachedCanvas('plaster', paintPlasterCanvases);
  return {
    map: canvasTexture(color, { anisotropy }),
    bumpMap: canvasTexture(bump, { srgb: false, anisotropy }),
  };
}

function paintPlasterCanvases() {
  const S = 512;
  const broad = fbmField(S, S, { base: 4, octaves: 4, seed: 11 });
  const fine = fbmField(S, S, { base: 64, octaves: 2, seed: 23 });
  const color = makeCanvas(S, S);
  const bump = makeCanvas(S, S);
  const ci = color.getContext('2d').createImageData(S, S);
  const bi = bump.getContext('2d').createImageData(S, S);
  for (let i = 0; i < S * S; i += 1) {
    const v = broad[i] * 0.65 + fine[i] * 0.35;
    const c = 246 + (v - 0.5) * 22;
    ci.data[i * 4] = c;
    ci.data[i * 4 + 1] = c;
    ci.data[i * 4 + 2] = c;
    ci.data[i * 4 + 3] = 255;
    const b = 128 + (fine[i] - 0.5) * 150 + (broad[i] - 0.5) * 50;
    bi.data[i * 4] = b;
    bi.data[i * 4 + 1] = b;
    bi.data[i * 4 + 2] = b;
    bi.data[i * 4 + 3] = 255;
  }
  color.getContext('2d').putImageData(ci, 0, 0);
  bump.getContext('2d').putImageData(bi, 0, 0);
  return { color, bump };
}

function createGrassTexture(anisotropy) {
  return canvasTexture(cachedCanvas('grass', paintGrassCanvas), { anisotropy });
}

function paintGrassCanvas() {
  const S = 512;
  const broad = fbmField(S, S, { base: 4, octaves: 4, seed: 51 });
  const fine = fbmField(S, S, { base: 128, octaves: 1, seed: 52 });
  const c = makeCanvas(S, S);
  const img = c.getContext('2d').createImageData(S, S);
  for (let i = 0; i < S * S; i += 1) {
    const t = broad[i];
    const f = fine[i];
    const blade = hash2(i, 3) > 0.82 ? 1 : 0;
    img.data[i * 4] = 60 + t * 30 + f * 16 + blade * 10;
    img.data[i * 4 + 1] = 86 + t * 36 + f * 22 + blade * 16;
    img.data[i * 4 + 2] = 42 + t * 14 + f * 8;
    img.data[i * 4 + 3] = 255;
  }
  c.getContext('2d').putImageData(img, 0, 0);
  return c;
}

function createRugTexture(anisotropy) {
  return canvasTexture(cachedCanvas('rug', paintRugCanvas), { repeat: false, anisotropy });
}

function paintRugCanvas() {
  const W = 1024;
  const H = 768;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const cream = '#e7dcc6';
  const rust = '#9a5a3a';
  const ink = '#3c3833';
  const sand = '#c8b18a';
  const sage = '#8d9a83';

  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, W, H);
  const band = (inset, width, col) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.strokeRect(inset + width / 2, inset + width / 2, W - 2 * inset - width, H - 2 * inset - width);
  };
  band(18, 34, rust);
  band(60, 6, ink);
  band(76, 16, sand);
  band(100, 4, ink);

  // Motif belah ketupat ala tenun di bidang tengah
  ctx.save();
  ctx.beginPath();
  ctx.rect(118, 118, W - 236, H - 236);
  ctx.clip();
  const step = 72;
  for (let y = 118 - step; y < H; y += step) {
    for (let x = 118 - step; x < W; x += step) {
      const odd = ((x + y) / step) % 2 === 0;
      ctx.fillStyle = odd ? sand : sage;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(x + step / 2, y + 10);
      ctx.lineTo(x + step - 10, y + step / 2);
      ctx.lineTo(x + step / 2, y + step - 10);
      ctx.lineTo(x + 10, y + step / 2);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = ink;
      ctx.fillRect(x + step / 2 - 4, y + step / 2 - 4, 8, 8);
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // Medali tengah
  ctx.save();
  ctx.translate(W / 2, H / 2);
  [[150, rust], [118, cream], [96, ink], [70, sand], [36, rust]].forEach(([r, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.8);
    ctx.lineTo(r * 1.25, 0);
    ctx.lineTo(0, r * 0.8);
    ctx.lineTo(-r * 1.25, 0);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();

  // Tekstur bulu wol + jalinan
  const img = ctx.getImageData(0, 0, W, H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4;
      const n = (hash2(x, y) - 0.5) * 26 + ((x + (y >> 1)) % 4 === 0 ? -7 : 0) + (y % 3 === 0 ? 4 : 0);
      img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
      img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n));
      img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n));
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function createArtTexture(anisotropy) {
  return canvasTexture(cachedCanvas('art', paintArtCanvas), { repeat: false, anisotropy });
}

function paintArtCanvas() {
  const W = 880;
  const H = 1280;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#efe5d3';
  ctx.fillRect(0, 0, W, H);

  // Matahari
  ctx.fillStyle = '#c98f3d';
  ctx.beginPath();
  ctx.arc(W * 0.64, H * 0.3, W * 0.2, 0, TAU);
  ctx.fill();

  // Bukit / lengkung hijau tua
  ctx.fillStyle = '#3f5545';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H * 0.62);
  ctx.bezierCurveTo(W * 0.25, H * 0.48, W * 0.5, H * 0.56, W * 0.62, H * 0.7);
  ctx.bezierCurveTo(W * 0.74, H * 0.82, W * 0.9, H * 0.78, W, H * 0.72);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#a4593a';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H * 0.84);
  ctx.bezierCurveTo(W * 0.3, H * 0.74, W * 0.55, H * 0.9, W, H * 0.86);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Garis air
  ctx.strokeStyle = '#2d2924';
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i += 1) {
    const y = H * 0.12 + i * 26;
    ctx.beginPath();
    ctx.moveTo(W * 0.1, y);
    ctx.bezierCurveTo(W * 0.2, y - 14, W * 0.3, y + 14, W * 0.42, y);
    ctx.stroke();
  }

  const img = ctx.getImageData(0, 0, W, H);
  for (let i = 0; i < W * H; i += 1) {
    const n = (hash2(i, 91) - 0.5) * 18;
    img.data[i * 4] += n;
    img.data[i * 4 + 1] += n;
    img.data[i * 4 + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function createLeafTexture(anisotropy) {
  return canvasTexture(cachedCanvas('leaf', paintLeafCanvas), { repeat: false, anisotropy });
}

function paintLeafCanvas() {
  const W = 256;
  const H = 512;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, H, 0, 0);
  g.addColorStop(0, '#2e5530');
  g.addColorStop(1, '#4f7d42');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const side = ctx.createLinearGradient(0, 0, W, 0);
  side.addColorStop(0, 'rgba(20,40,20,0.25)');
  side.addColorStop(0.5, 'rgba(255,255,255,0)');
  side.addColorStop(1, 'rgba(20,40,20,0.25)');
  ctx.fillStyle = side;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(205,225,160,0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(W / 2, H);
  ctx.lineTo(W / 2, 0);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(200,225,160,0.28)';
  for (let y = H - 16; y > 10; y -= 22) {
    [-1, 1].forEach((dir) => {
      ctx.beginPath();
      ctx.moveTo(W / 2, y);
      ctx.quadraticCurveTo(W / 2 + dir * 60, y - 20, W / 2 + dir * 124, y - 52);
      ctx.stroke();
    });
  }
  return c;
}

function createWindowViewTexture() {
  return canvasTexture(cachedCanvas('window-view', paintWindowViewCanvas), { repeat: false, anisotropy: 4 });
}

function paintWindowViewCanvas() {
  // Taman di luar jendela, sengaja buram seperti foto dengan fokus di dalam ruangan.
  const sw = 96;
  const sh = 128;
  const small = makeCanvas(sw, sh);
  const s = small.getContext('2d');
  const sky = s.createLinearGradient(0, 0, 0, sh);
  sky.addColorStop(0, '#bcd6e8');
  sky.addColorStop(0.55, '#e9eee9');
  sky.addColorStop(1, '#d9dccb');
  s.fillStyle = sky;
  s.fillRect(0, 0, sw, sh);
  const rand = createRng(77);
  const greens = ['#5f7f4d', '#6f8f57', '#4c6b40', '#86a066', '#3f5a36'];
  for (let i = 0; i < 46; i += 1) {
    s.fillStyle = greens[i % greens.length];
    s.globalAlpha = 0.55 + rand() * 0.4;
    s.beginPath();
    s.arc(rand() * sw, sh * (0.42 + rand() * 0.5), 7 + rand() * 16, 0, TAU);
    s.fill();
  }
  s.globalAlpha = 0.9;
  s.fillStyle = '#b8b49b';
  s.fillRect(0, sh * 0.9, sw, sh * 0.1);

  const W = 768;
  const H = 1024;
  const big = makeCanvas(W, H);
  const b = big.getContext('2d');
  b.imageSmoothingEnabled = true;
  b.imageSmoothingQuality = 'high';
  b.drawImage(small, 0, 0, W, H);
  return big;
}

function createContactShadowTexture() {
  const S = 256;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  ctx.shadowColor = 'rgba(0,0,0,1)';
  ctx.shadowBlur = 48;
  ctx.shadowOffsetX = S * 4;
  ctx.fillStyle = '#000';
  ctx.fillRect(-S * 4 + 52, 52, S - 104, S - 104);
  return canvasTexture(c, { repeat: false, srgb: false, anisotropy: 1 });
}

/* ================================================================== */
/* OBJEK DEKORASI                                                      */
/* ================================================================== */
function createLeafGeometry(L, W) {
  const geo = new THREE.PlaneGeometry(1, 1, 6, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const u = pos.getX(i) + 0.5;
    const v = pos.getY(i) + 0.5;
    const width = Math.sin(Math.PI * Math.min(0.995, 0.03 + v * 0.97)) ** 0.75;
    const x = (u - 0.5) * W * width;
    const y = v * L;
    const z = Math.abs(u - 0.5) * W * 0.32 * width - v * v * L * 0.26;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createPlant(leafTex) {
  const group = new THREE.Group();
  const rand = createRng(2026);
  const disposables = [];

  const potProfile = [
    [0.0, 0.0],
    [0.13, 0.0],
    [0.145, 0.02],
    [0.168, 0.33],
    [0.178, 0.4],
    [0.176, 0.418],
    [0.162, 0.414],
    [0.152, 0.37],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const potGeo = new THREE.LatheGeometry(potProfile, 56);
  const potMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b3733,
    roughness: 0.48,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
  });
  const pot = new THREE.Mesh(potGeo, potMat);
  pot.castShadow = true;
  pot.receiveShadow = true;
  group.add(pot);

  const soilGeo = new THREE.CircleGeometry(0.153, 40);
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1d, roughness: 1 });
  const soil = new THREE.Mesh(soilGeo, soilMat);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.37;
  group.add(soil);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x55703f, roughness: 0.7 });
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });
  disposables.push(potGeo, potMat, soilGeo, soilMat, stemMat, leafMat);

  const up = new THREE.Vector3(0, 1, 0);
  const count = 11;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * TAU + (rand() - 0.5) * 0.5;
    const height = 0.5 + rand() * 0.75 + (i % 3 === 0 ? 0.15 : 0);
    const reach = 0.12 + rand() * 0.34;
    const start = new THREE.Vector3(Math.cos(angle) * 0.03, 0.37, Math.sin(angle) * 0.03);
    const end = new THREE.Vector3(Math.cos(angle) * reach, 0.37 + height, Math.sin(angle) * reach);
    const ctrl = new THREE.Vector3(Math.cos(angle) * reach * 0.25, 0.37 + height * 0.75, Math.sin(angle) * reach * 0.25);
    const curve = new THREE.QuadraticBezierCurve3(start, ctrl, end);
    const stemGeo = new THREE.TubeGeometry(curve, 14, 0.0065, 6, false);
    disposables.push(stemGeo);
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.castShadow = true;
    group.add(stem);

    const L = 0.34 + rand() * 0.2;
    const W = 0.15 + rand() * 0.1;
    const leafGeo = createLeafGeometry(L, W);
    disposables.push(leafGeo);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const outward = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const dir = curve.getTangent(1).clone().lerp(outward.clone().add(new THREE.Vector3(0, 0.9, 0)).normalize(), 0.55).normalize();
    const zAxis = up.clone().sub(dir.clone().multiplyScalar(up.dot(dir)));
    if (zAxis.lengthSq() < 1e-4) zAxis.set(1, 0, 0);
    zAxis.normalize();
    const xAxis = new THREE.Vector3().crossVectors(dir, zAxis).normalize();
    const basis = new THREE.Matrix4().makeBasis(xAxis, dir, zAxis);
    leaf.quaternion.setFromRotationMatrix(basis);
    leaf.rotateY((rand() - 0.5) * 0.6);
    leaf.position.copy(end);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    group.add(leaf);
  }

  return { group, dispose: () => disposables.forEach((d) => d.dispose()) };
}

function createFramedArt(artTex) {
  const group = new THREE.Group();
  const W = 0.62;
  const H = 0.84;
  const T = 0.032;
  const D = 0.035;
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x3a2617, roughness: 0.42, metalness: 0.02 });
  const matMat = new THREE.MeshStandardMaterial({ color: 0xf3eee4, roughness: 0.95 });
  const artMat = new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.88 });
  const geos = [];
  const add = (geo, mat, x, y, z) => {
    geos.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  add(new THREE.BoxGeometry(W, T, D), frameMat, 0, H / 2 - T / 2, D / 2);
  add(new THREE.BoxGeometry(W, T, D), frameMat, 0, -H / 2 + T / 2, D / 2);
  add(new THREE.BoxGeometry(T, H - 2 * T, D), frameMat, -W / 2 + T / 2, 0, D / 2);
  add(new THREE.BoxGeometry(T, H - 2 * T, D), frameMat, W / 2 - T / 2, 0, D / 2);
  add(new THREE.PlaneGeometry(W - 2 * T, H - 2 * T), matMat, 0, 0, 0.012);
  const art = add(new THREE.PlaneGeometry(W - 0.15, (W - 0.15) * (1280 / 880)), artMat, 0, 0, 0.013);
  art.castShadow = false;
  return {
    group,
    width: W,
    height: H,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      frameMat.dispose();
      matMat.dispose();
      artMat.dispose();
    },
  };
}

function createWindowUnit(viewTex) {
  const group = new THREE.Group();
  const WW = 1.3;
  const WH = 1.85;
  const SILL = 0.6;
  const F = 0.055;
  const geos = [];
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: 0.5 });
  const sillMat = new THREE.MeshStandardMaterial({ color: 0xece6db, roughness: 0.35 });
  const glassMat = new THREE.MeshBasicMaterial({ map: viewTex });
  glassMat.color.setScalar(1.3);
  const curtainMat = new THREE.MeshStandardMaterial({
    color: 0xf6f2ea,
    roughness: 0.95,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x2b2622, roughness: 0.35, metalness: 0.6 });

  const add = (geo, mat, x, y, z, cast = true) => {
    geos.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  const cy = SILL + WH / 2;
  add(new THREE.PlaneGeometry(WW, WH), glassMat, 0, cy, 0.004, false);
  add(new THREE.BoxGeometry(WW + 2 * F, F, 0.1), frameMat, 0, SILL + WH + F / 2, 0.03);
  add(new THREE.BoxGeometry(WW + 2 * F, F, 0.1), frameMat, 0, SILL - F / 2, 0.03);
  add(new THREE.BoxGeometry(F, WH, 0.1), frameMat, -WW / 2 - F / 2, cy, 0.03);
  add(new THREE.BoxGeometry(F, WH, 0.1), frameMat, WW / 2 + F / 2, cy, 0.03);
  add(new THREE.BoxGeometry(0.035, WH, 0.06), frameMat, 0, cy, 0.03);
  add(new THREE.BoxGeometry(WW, 0.035, 0.06), frameMat, 0, SILL + WH * 0.72, 0.03);
  add(new THREE.BoxGeometry(WW + 0.22, 0.035, 0.18), sillMat, 0, SILL - F - 0.017, 0.07);

  // Gorden tipis di satu sisi
  const CW = 0.62;
  const CH = SILL + WH + 0.32;
  const curtainGeo = new THREE.PlaneGeometry(CW, CH, 56, 1);
  const cp = curtainGeo.attributes.position;
  for (let i = 0; i < cp.count; i += 1) {
    const x = cp.getX(i);
    cp.setZ(i, Math.sin((x / CW) * TAU * 4.5) * 0.028 + Math.sin((x / CW) * TAU * 1.3) * 0.01);
  }
  curtainGeo.computeVertexNormals();
  add(curtainGeo, curtainMat, WW / 2 + F + CW / 2 - 0.12, CH / 2 + 0.01, 0.13);
  const rod = add(new THREE.CylinderGeometry(0.011, 0.011, WW + 1.0, 16), rodMat, 0.2, CH + 0.03, 0.13, false);
  rod.rotation.z = Math.PI / 2;

  return {
    group,
    width: WW + 2 * F,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      [frameMat, sillMat, glassMat, curtainMat, rodMat].forEach((m) => m.dispose());
    },
  };
}

/* ================================================================== */
/* RUANG SHOWROOM                                                      */
/* ================================================================== */
/* ================================================================== */
/* HALAMAN DI SEKELILING RUANGAN                                       */
/* ================================================================== */
const LAWN_Y = -0.14; // rumput sedikit lebih rendah dari lantai rumah
const WALL_T = 0.14; // tebal dinding (terlihat dari luar & di tepi atas)
const TERRACE_TOP = -0.015;
const TERRACE_D = 1.6;

function paintYardSkyCanvas() {
  // Langit + deretan pohon jauh, dilukis kecil lalu diperbesar agar lembut seperti latar foto.
  const sw = 256;
  const sh = 64;
  const small = makeCanvas(sw, sh);
  const s = small.getContext('2d');
  const sky = s.createLinearGradient(0, 0, 0, sh);
  sky.addColorStop(0, '#8db6d6');
  sky.addColorStop(0.5, '#c9dde8');
  sky.addColorStop(0.74, '#eef1ea');
  s.fillStyle = sky;
  s.fillRect(0, 0, sw, sh);
  const rand = createRng(311);
  s.fillStyle = '#ffffff';
  for (let i = 0; i < 14; i += 1) {
    s.globalAlpha = 0.25 + rand() * 0.3;
    const x = rand() * sw;
    const y = sh * (0.08 + rand() * 0.35);
    const rx = 8 + rand() * 18;
    const ry = 2 + rand() * 3;
    [-sw, 0, sw].forEach((o) => {
      s.beginPath();
      s.ellipse(x + o, y, rx, ry, 0, 0, TAU);
      s.fill();
    });
  }
  const rows = [
    { colors: ['#a3b8a0', '#98af96', '#afc2a8'], y0: 0.7, y1: 0.82, r0: 3, r1: 7, n: 110, a: 0.85 },
    { colors: ['#6f8d60', '#5f7f52', '#7b9868', '#55744a'], y0: 0.8, y1: 0.95, r0: 2.5, r1: 6, n: 170, a: 0.95 },
  ];
  rows.forEach(({ colors, y0, y1, r0, r1, n, a }) => {
    for (let i = 0; i < n; i += 1) {
      s.fillStyle = colors[i % colors.length];
      s.globalAlpha = a * (0.7 + rand() * 0.3);
      const x = rand() * sw;
      const y = sh * (y0 + rand() * (y1 - y0));
      const r = r0 + rand() * (r1 - r0);
      // digambar juga di kiri & kanan kanvas supaya sambungan tekstur tidak terlihat
      [-sw, 0, sw].forEach((o) => {
        s.beginPath();
        s.arc(x + o, y, r, 0, TAU);
        s.fill();
      });
    }
  });
  s.globalAlpha = 1;
  s.fillStyle = '#5c7a4e';
  s.fillRect(0, sh * 0.93, sw, sh * 0.07);

  const big = makeCanvas(2048, 512);
  const b = big.getContext('2d');
  b.imageSmoothingEnabled = true;
  b.imageSmoothingQuality = 'high';
  b.drawImage(small, 0, 0, 2048, 512);
  return big;
}

function paintSoftDotCanvas() {
  const S = 64;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return c;
}

// Gumpalan daun: bola yang permukaannya bergelombang, dengan bercak terang-gelap (warna verteks)
// dan sisi bawah lebih gelap agar tampak berbayang.
function createFoliageGeometry() {
  let geo = new THREE.IcosahedronGeometry(1, 4);
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  const merged = mergeVertices(geo);
  geo.dispose();
  geo = merged;
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const rand = createRng(4242);
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const lump = Math.sin(v.x * 4.1 + 1.3) * Math.sin(v.y * 3.7 + 0.4) * Math.sin(v.z * 4.3 + 2.1);
    v.multiplyScalar(1 + lump * 0.12 + (rand() - 0.5) * 0.12);
    pos.setXYZ(i, v.x, v.y, v.z);
    const shade = (0.74 + rand() * 0.36) * (v.y < 0 ? 0.62 + 0.38 * (1 + v.y) : 1);
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

// Model taman dari Sketchfab (CC BY 4.0, pembuatnya dicantumkan di pratinjau 3D), sudah diperingan:
// - pohon: "Low Poly Tree Scene Free" oleh Nicholas-3D, dua jenis pohon diambil dari scene aslinya (~1 MB);
// - semak: "bush" oleh name213478, daun di dalam tajuk dikurangi (~17 ribu segitiga, ~1,2 MB).
// Dimuat sekali lalu dipakai bersama; selama belum siap, taman memakai pohon & semak bulat buatan sendiri.
const createModelAsset = (url, names) => ({ url, names, status: 'idle', kinds: null, listeners: new Set() });
const TREE_ASSET = createModelAsset('/models/taman/pohon.glb', ['pohonA', 'pohonB']);
const BUSH_ASSET = createModelAsset('/models/taman/semak.glb', ['semak']);
function loadModelAsset(asset, onReady) {
  if (asset.status === 'ready' || asset.status === 'failed') return;
  asset.listeners.add(onReady);
  if (asset.status === 'loading') return;
  asset.status = 'loading';
  new GLTFLoader().load(
    asset.url,
    (gltf) => {
      const kinds = asset.names
        .map((name) => {
          const parts = [];
          gltf.scene.getObjectByName(name)?.traverse((o) => {
            if (o.isMesh) parts.push({ geometry: o.geometry, material: o.material });
          });
          return parts;
        })
        .filter((parts) => parts.length);
      asset.status = kinds.length ? 'ready' : 'failed';
      asset.kinds = kinds;
      if (kinds.length) asset.listeners.forEach((fn) => fn());
      asset.listeners.clear();
    },
    undefined,
    () => {
      asset.status = 'failed';
      asset.listeners.clear();
    },
  );
}
// Tinggi asli pohon A 8,7 m & B 7,5 m; diperkecil agar seukuran pohon halaman rumah.
const TREE_SCALE = [
  [0.5, 0.2],
  [0.58, 0.2],
];

// Ruangan berdiri di tengah taman: rumput, pagar tanaman mengelilingi, pohon di luar pagar, dan langit.
// Bila ada pintu di dinding belakang, di depannya ada teras keramik dan batu pijakan.
function createYard({ grassTex, tileTex, onAssetLoaded, low = false }) {
  const group = new THREE.Group();
  group.visible = false;
  const disposables = [];
  const keep = (d) => {
    disposables.push(d);
    return d;
  };
  const mat = (Kind, params) => keep(new Kind(params));
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const makeInstanced = (geo, material, capacity) => {
    const mesh = new THREE.InstancedMesh(geo, material, capacity);
    mesh.count = 0;
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  const fill = (mesh, items) => {
    const n = Math.min(items.length, mesh.instanceMatrix.count);
    for (let i = 0; i < n; i += 1) {
      const it = items[i];
      q.setFromAxisAngle(up, it.rot || 0);
      mesh.setMatrixAt(i, m4.compose(it.p, q, it.s));
      if (it.c) mesh.setColorAt(i, it.c);
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // Rumput (lingkaran penuh, ukurannya diatur saat ditata)
  const lawnTex = keep(grassTex.clone());
  lawnTex.needsUpdate = true;
  const lawn = new THREE.Mesh(
    keep(new THREE.CircleGeometry(1, 72)),
    mat(THREE.MeshStandardMaterial, { map: lawnTex, roughness: 1, envMapIntensity: 0.3 }),
  );
  lawn.rotation.x = -Math.PI / 2;
  group.add(lawn);

  // Langit & deretan pohon jauh: silinder penuh yang melingkupi taman.
  const skyTex = keep(canvasTexture(cachedCanvas('yard-sky', paintYardSkyCanvas), { repeat: false, anisotropy: 4 }));
  skyTex.wrapS = THREE.RepeatWrapping;
  skyTex.repeat.set(3, 1);
  const skyWall = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(1, 1, 1, 72, 1, true)),
    mat(THREE.MeshBasicMaterial, { map: skyTex, side: THREE.BackSide }),
  );
  group.add(skyWall);

  // Teras keramik di depan pintu, bibirnya batu polos.
  const terraceTex = keep(tileTex.clone());
  terraceTex.needsUpdate = true;
  const edgeMat = mat(THREE.MeshStandardMaterial, { color: 0xb3aa9b, roughness: 0.9 });
  const topMat = mat(THREE.MeshStandardMaterial, { map: terraceTex, color: 0xb9b2a7, roughness: 0.75, envMapIntensity: 0.35 });
  const terrace = new THREE.Mesh(keep(new THREE.BoxGeometry(1, 1, 1)), [edgeMat, edgeMat, topMat, edgeMat, edgeMat, edgeMat]);
  group.add(terrace);

  // Batu pijakan (tepinya tidak bulat sempurna).
  const stoneGeo = keep(new THREE.CylinderGeometry(1, 1, 1, 20));
  const sp = stoneGeo.attributes.position;
  for (let i = 0; i < sp.count; i += 1) {
    const a = Math.atan2(sp.getZ(i), sp.getX(i));
    const k = 1 + Math.sin(a * 3 + 0.8) * 0.06 + Math.sin(a * 5 + 2.1) * 0.04;
    sp.setXYZ(i, sp.getX(i) * k, sp.getY(i), sp.getZ(i) * k);
  }
  stoneGeo.computeVertexNormals();
  const stones = makeInstanced(stoneGeo, mat(THREE.MeshStandardMaterial, { color: 0xc4baa8, roughness: 0.92 }), 8);

  const foliage = makeInstanced(
    keep(createFoliageGeometry()),
    mat(THREE.MeshStandardMaterial, { vertexColors: true, roughness: 0.95, envMapIntensity: 0.35 }),
    1400,
  );
  const trunkGeo = keep(new THREE.CylinderGeometry(0.7, 1, 1, 8));
  trunkGeo.translate(0, 0.5, 0);
  const trunks = makeInstanced(trunkGeo, mat(THREE.MeshStandardMaterial, { color: 0x6a5644, roughness: 0.95 }), 140);
  const dotTex = keep(canvasTexture(cachedCanvas('soft-dot', paintSoftDotCanvas), { repeat: false, srgb: false, anisotropy: 1 }));
  const shadowGeo = keep(new THREE.PlaneGeometry(1, 1));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadows = makeInstanced(
    shadowGeo,
    mat(THREE.MeshBasicMaterial, {
      map: dotTex,
      color: 0x1d2a14,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    700,
  );

  // Pohon & semak dari model: satu InstancedMesh per jenis & per bagian (batang/ranting, daun), dibuat saat model siap.
  const modelMeshes = new Map();
  const meshesFor = (asset, capacity) => {
    if (modelMeshes.has(asset)) return modelMeshes.get(asset);
    const list = [];
    asset.kinds.forEach((parts, kind) => {
      parts.forEach(({ geometry, material }) => {
        const mesh = makeInstanced(geometry, material, capacity);
        disposables.push({ dispose: () => mesh.dispose() });
        list.push({ kind, mesh });
      });
    });
    modelMeshes.set(asset, list);
    return list;
  };
  const fillModel = (asset, capacity, spots) => {
    meshesFor(asset, capacity).forEach(({ kind, mesh }) => {
      fill(
        mesh,
        spots.filter((t) => t.kind === kind).map((t) => ({ p: V(t.x, LAWN_Y, t.z), s: V(t.s, t.s * (t.sy || 1), t.s), rot: t.rot })),
      );
    });
  };
  let lastPlace = null;
  let disposed = false;

  const greens = [0x5a8442, 0x68934c, 0x50783c, 0x77a058, 0x4a7038].map((c) => new THREE.Color(c));
  const crowns = [0x4f7540, 0x5d8447, 0x47693a, 0x66904e].map((c) => new THREE.Color(c));

  // cx, midZ, halfW, halfD: kotak yang harus dikelilingi pagar; reach: jarak terjauh kamera dari pusat orbit;
  // focus: pusat orbit; door: lubang pintu (koordinat dunia) atau null; backZ: bidang dinding belakang.
  // ground=false: rumput memakai lantai showroom (mode luar ruangan), jadi taman dinaikkan ke y=0.
  const place = (args) => {
    lastPlace = args;
    const { cx, midZ, halfW, halfD, reach, focus, door, backZ, ground = true } = args;
    const rand = createRng(1207);
    const modelTrees = TREE_ASSET.status === 'ready';
    const modelBushes = BUSH_ASSET.status === 'ready';
    const treeSpots = [];
    const bushSpots = [];
    lawn.visible = ground;
    group.position.y = ground ? 0 : -LAWN_Y;
    const pick = (list) => list[Math.floor(rand() * list.length)];
    // Pagar tanaman selalu di luar jangkauan kamera, jadi tidak pernah menghalangi pandangan.
    const ex = Math.max(halfW + WALL_T + 4.5, reach + 1.2 + Math.abs(focus.x - cx));
    const ez = Math.max(halfD + WALL_T + 4.5, reach + 1.2 + Math.abs(focus.z - midZ));
    const R = Math.max(30, Math.hypot(ex, ez) + 14);

    lawn.scale.set(R, R, 1);
    lawn.position.set(cx, LAWN_Y, midZ);
    lawnTex.repeat.set((R * 2) / 3.2, (R * 2) / 3.2);
    skyWall.scale.set(R, 16, R);
    skyWall.position.set(cx, LAWN_Y - 0.2 + 8, midZ);

    const blobs = [];
    const shade = [];
    const trunkList = [];
    // Jalan di sepanjang tepi persegi panjang (x0,z0)->(x1,z1) setiap `step` meter.
    const along = (hx, hz, step, fn) => {
      const corners = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
      for (let k = 0; k < 4; k += 1) {
        const [ax, az] = corners[k];
        const [bx, bz] = corners[(k + 1) % 4];
        const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step));
        for (let i = 0; i < n; i += 1) {
          const t = i / n;
          fn(cx + ax + (bx - ax) * t, midZ + az + (bz - az) * t);
        }
      }
    };
    // pagar tanaman rendah (semak model berjajar rapat; di HP lebih jarang agar ringan)
    along(ex, ez, modelBushes ? (low ? 1.6 : 1.25) : 0.7, (x, z) => {
      if (modelBushes) {
        bushSpots.push({ x: x + (rand() - 0.5) * 0.2, z: z + (rand() - 0.5) * 0.2, kind: 0, s: 0.85 + rand() * 0.25, sy: 0.85 + rand() * 0.2, rot: rand() * TAU });
        shade.push({ p: V(x, LAWN_Y + 0.004, z), s: V(1.7, 1, 1.7) });
        return;
      }
      const jx = x + (rand() - 0.5) * 0.15;
      const jz = z + (rand() - 0.5) * 0.15;
      blobs.push({ p: V(jx, LAWN_Y + 0.36, jz), s: V(0.48 + rand() * 0.1, 0.42 + rand() * 0.08, 0.46 + rand() * 0.08), c: pick(greens), rot: rand() * TAU });
      if (rand() > 0.4) blobs.push({ p: V(jx + 0.2, LAWN_Y + 0.62, jz + 0.04), s: V(0.28, 0.24, 0.28), c: pick(greens), rot: rand() * TAU });
      shade.push({ p: V(jx, LAWN_Y + 0.004, jz), s: V(1.4, 1, 1.4) });
    });
    // semak di sudut-sudut dalam pagar
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
      const x = cx + sx * (ex - 1.4);
      const z = midZ + sz * (ez - 1.4);
      if (modelBushes) {
        bushSpots.push({ x, z, kind: 0, s: 1.15 + rand() * 0.3, rot: rand() * TAU });
        shade.push({ p: V(x, LAWN_Y + 0.004, z), s: V(2.6, 1, 2.4) });
        return;
      }
      const r = 0.48 + rand() * 0.12;
      blobs.push({ p: V(x, LAWN_Y + r * 0.8, z), s: V(r, r * 0.85, r), c: pick(greens), rot: rand() * TAU });
      blobs.push({ p: V(x + r * 0.7, LAWN_Y + r * 0.55, z + 0.1), s: V(r * 0.68, r * 0.62, r * 0.68), c: pick(greens), rot: rand() * TAU });
      blobs.push({ p: V(x - r * 0.65, LAWN_Y + r * 0.5, z - 0.08), s: V(r * 0.62, r * 0.58, r * 0.62), c: pick(greens), rot: rand() * TAU });
      shade.push({ p: V(x, LAWN_Y + 0.004, z), s: V(r * 4.2, 1, r * 3.4) });
    });
    // pohon di luar pagar
    along(ex + 4, ez + 4, 4.6, (bx, bz) => {
      const out = 1 + rand() * 3;
      const dx = bx - cx;
      const dz = bz - midZ;
      const len = Math.hypot(dx, dz) || 1;
      const x = bx + (dx / len) * out + (rand() - 0.5) * 1.5;
      const z = bz + (dz / len) * out + (rand() - 0.5) * 1.5;
      if (modelTrees) {
        const kind = rand() < 0.5 ? 0 : 1;
        const [base, spread] = TREE_SCALE[kind] || TREE_SCALE[0];
        treeSpots.push({ x, z, kind, s: base + rand() * spread, rot: rand() * TAU });
        shade.push({ p: V(x + 0.4, LAWN_Y + 0.004, z + 0.3), s: V(4.8, 1, 4.2) });
        return;
      }
      const h = 2.6 + rand() * 0.9;
      const tr = 0.14 + rand() * 0.05;
      trunkList.push({ p: V(x, LAWN_Y, z), s: V(tr, h + 0.4, tr), rot: rand() * TAU });
      const cr = 1.25 + rand() * 0.3;
      blobs.push({ p: V(x, LAWN_Y + h + 0.6, z), s: V(cr, cr * 0.85, cr), c: pick(crowns), rot: rand() * TAU });
      for (let k = 0; k < 7; k += 1) {
        const a = (k / 7) * TAU + rand() * 0.5;
        const r = 0.62 + rand() * 0.28;
        blobs.push({
          p: V(x + Math.cos(a) * 0.95, LAWN_Y + h + 0.1 + rand() * 0.9, z + Math.sin(a) * 0.95),
          s: V(r, r * 0.86, r),
          c: pick(crowns),
          rot: rand() * TAU,
        });
      }
      shade.push({ p: V(x + 0.4, LAWN_Y + 0.004, z + 0.3), s: V(4.4, 1, 3.8) });
    });

    // teras & batu pijakan di depan pintu
    terrace.visible = Boolean(door);
    const stoneList = [];
    if (door) {
      const dcx = (door.x0 + door.x1) / 2;
      const z0 = backZ - WALL_T - 0.004;
      const tw = Math.max(3.4, door.x1 - door.x0 + 1.6);
      const th = TERRACE_TOP - LAWN_Y + 0.02;
      terrace.scale.set(tw, th, TERRACE_D);
      terrace.position.set(dcx, TERRACE_TOP - th / 2, z0 - TERRACE_D / 2);
      terraceTex.repeat.set(tw / TILE_SPAN_M, TERRACE_D / TILE_SPAN_M);
      const n = Math.min(7, Math.floor((z0 - TERRACE_D - (midZ - ez) - 0.9) / 0.64));
      for (let i = 0; i < n; i += 1) {
        stoneList.push({
          p: V(dcx + (i % 2 ? 0.11 : -0.11) + (rand() - 0.5) * 0.08, LAWN_Y + 0.012, z0 - TERRACE_D - 0.38 - i * 0.64),
          s: V(0.3 + rand() * 0.05, 0.05, 0.23 + rand() * 0.04),
          rot: rand() * TAU,
        });
      }
    }
    fill(stones, stoneList);
    fill(foliage, blobs);
    fill(trunks, trunkList);
    if (modelTrees) fillModel(TREE_ASSET, 90, treeSpots);
    if (modelBushes) fillModel(BUSH_ASSET, 220, bushSpots);
    fill(shadows, shade);

  };

  // Begitu model pohon/semak siap, taman ditata ulang dengan model (menggantikan pohon & semak bulat).
  const replant = () => {
    if (disposed || !lastPlace) return;
    place(lastPlace);
    onAssetLoaded?.();
  };
  loadModelAsset(TREE_ASSET, replant);
  loadModelAsset(BUSH_ASSET, replant);

  return {
    group,
    place,
    dispose: () => {
      disposed = true;
      disposables.forEach((d) => d.dispose());
    },
  };
}

// Rumah (tampak luar) di belakang gazebo: dinding plester, atap limasan, pintu & jendela jati,
// teras kecil, dan batu pijakan menuju gazebo. Muka rumah menghadap +z.
const HOUSE_W = 7.6;
const HOUSE_D = 5.2;
const HOUSE_H = 3.0;
const HOUSE_BASE = 0.3;

function createHipRoofGeometry(a, b, h) {
  const r = Math.max(0, a - b);
  const FL = [-a, 0, b];
  const FR = [a, 0, b];
  const BR = [a, 0, -b];
  const BL = [-a, 0, -b];
  const RL = [-r, h, 0];
  const RR = [r, h, 0];
  const tris = [FL, FR, RR, FL, RR, RL, BR, BL, RL, BR, RL, RR, BL, FL, RL, FR, BR, RR, FL, BL, BR, FL, BR, FR];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  geo.computeVertexNormals();
  return geo;
}

function createHouse({ tileTex }) {
  const group = new THREE.Group();
  group.visible = false;
  const disposables = [];
  const keep = (d) => {
    disposables.push(d);
    return d;
  };
  const std = (params) => keep(new THREE.MeshStandardMaterial(params));
  const box = keep(new THREE.BoxGeometry(1, 1, 1));
  const add = (material, sx, sy, sz, x, y, z, geo = box) => {
    const m = new THREE.Mesh(geo, material);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  const wallMat = std({ color: 0xece3d5, roughness: 0.95, envMapIntensity: 0.5 });
  const baseMat = std({ color: 0xa99d8a, roughness: 0.92 });
  const roofMat = std({ color: 0xa8522d, roughness: 0.8, envMapIntensity: 0.4 });
  const fasciaMat = std({ color: 0x5b3a22, roughness: 0.6 });
  const teakMat = std({ color: 0x8f5d31, roughness: 0.55 });
  const glassMat = std({ color: 0x2e3b42, roughness: 0.12, metalness: 0.1, envMapIntensity: 1.2 });
  const goldMat = std({ color: 0xc9a24a, roughness: 0.3, metalness: 0.8 });
  const W = HOUSE_W;
  const D = HOUSE_D;
  const H = HOUSE_H;
  const B = HOUSE_BASE;

  // badan rumah di atas fondasi batu
  add(baseMat, W + 0.16, B, D + 0.16, 0, B / 2 - 0.02, -D / 2);
  add(wallMat, W, H, D, 0, B + H / 2, -D / 2);
  // lisplang & atap limasan
  add(fasciaMat, W + 0.9, 0.16, D + 0.9, 0, B + H + 0.08, -D / 2);
  const roof = new THREE.Mesh(keep(createHipRoofGeometry((W + 1.0) / 2, (D + 1.0) / 2, 1.6)), roofMat);
  roof.position.set(0, B + H + 0.16, -D / 2);
  group.add(roof);

  // pintu jati di tengah
  add(fasciaMat, 1.2, 2.3, 0.08, 0, B + 1.15, 0.03);
  add(teakMat, 1.0, 2.15, 0.06, 0, B + 1.075, 0.06);
  [0.55, 1.55].forEach((y) => add(fasciaMat, 0.72, 0.62, 0.02, 0, B + y, 0.095));
  add(goldMat, 0.03, 0.2, 0.04, 0.36, B + 1.05, 0.11);
  // jendela di kiri & kanan pintu
  [-2.4, 2.4].forEach((x) => {
    const y = B + 1.6;
    add(fasciaMat, 1.42, 1.42, 0.08, x, y, 0.03);
    add(glassMat, 1.22, 1.22, 0.02, x, y, 0.075);
    add(fasciaMat, 0.05, 1.22, 0.03, x, y, 0.09);
    add(fasciaMat, 1.22, 0.05, 0.03, x, y, 0.09);
    add(baseMat, 1.6, 0.06, 0.16, x, y - 0.74, 0.09);
  });

  // teras keramik & satu anak tangga di depan pintu
  const terraceTex = keep(tileTex.clone());
  terraceTex.needsUpdate = true;
  terraceTex.repeat.set(3.4 / TILE_SPAN_M, 1.6 / TILE_SPAN_M);
  const terraceTop = std({ map: terraceTex, color: 0xb9b2a7, roughness: 0.75, envMapIntensity: 0.35 });
  add([baseMat, baseMat, terraceTop, baseMat, baseMat, baseMat], 3.4, B - 0.02, 1.6, 0, (B - 0.02) / 2 - 0.02, 0.8);
  add(baseMat, 1.6, 0.13, 0.42, 0, 0.065 - 0.02, 1.81);

  // batu pijakan dari tangga menuju gazebo
  const stoneGeo = keep(new THREE.CylinderGeometry(1, 1, 1, 18));
  const stoneMat = std({ color: 0xc4baa8, roughness: 0.92 });
  const rand = createRng(77);
  const stones = Array.from({ length: 16 }, () => {
    const m = add(stoneMat, 0.3 + rand() * 0.05, 0.05, 0.23 + rand() * 0.04, 0, 0.012, 0, stoneGeo);
    m.rotation.y = rand() * TAU;
    return m;
  });

  // x, frontZ: posisi muka rumah; target {x, z}: titik (dunia) yang dituju jalur batu dari tangga depan.
  const place = ({ x, frontZ, target }) => {
    group.position.set(x, 0, frontZ);
    const sx = 0;
    const sz = 2.3;
    const dx = target.x - x - sx;
    const dz = target.z - frontZ - sz;
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len;
    const uz = dz / len;
    stones.forEach((m, i) => {
      const d = i * 0.64;
      m.visible = d < len - 0.2;
      const side = i % 2 ? 0.1 : -0.1;
      m.position.set(sx + ux * d - uz * side, 0.012, sz + uz * d + ux * side);
    });
  };

  return { group, place, dispose: () => disposables.forEach((d) => d.dispose()) };
}

// Gazebo kayu di taman samping rumah (pemandangan luar saat melihat furnitur di dalam rumah).
const DECOR_GZ = 3.0;

function createGazeboDecor() {
  const group = new THREE.Group();
  group.visible = false;
  const disposables = [];
  const keep = (d) => {
    disposables.push(d);
    return d;
  };
  const std = (params) => keep(new THREE.MeshStandardMaterial(params));
  const box = keep(new THREE.BoxGeometry(1, 1, 1));
  const add = (material, sx, sy, sz, x, y, z, geo = box) => {
    const m = new THREE.Mesh(geo, material);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  const wood = std({ color: 0xc58d55, roughness: 0.6 });
  const darkWood = std({ color: 0x8a5a30, roughness: 0.55 });
  const stone = std({ color: 0xa99d8a, roughness: 0.92 });
  const roofMat = std({ color: 0xa8522d, roughness: 0.8, envMapIntensity: 0.4 });
  const gold = std({ color: 0xc9a24a, roughness: 0.3, metalness: 0.8 });
  const half = DECOR_GZ / 2;
  const deckTop = 0.5;
  const postH = 2.4;
  const p = half - 0.1;

  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => add(stone, 0.26, 0.3, 0.26, sx * (half - 0.12), 0.15, sz * (half - 0.12))));
  add(wood, DECOR_GZ, 0.1, DECOR_GZ, 0, deckTop - 0.05, 0);
  add(wood, 1.0, 0.17, 0.32, 0, 0.085, half + 0.3);
  add(wood, 1.0, 0.34, 0.3, 0, 0.17, half + 0.05);
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => add(darkWood, 0.14, postH, 0.14, sx * p, deckTop + postH / 2, sz * p)));

  // pagar: belakang, kiri, kanan, dan depan dengan bukaan tangga
  const rails = [
    [0, -p, DECOR_GZ - 0.2, 'x'],
    [-p, 0, DECOR_GZ - 0.2, 'z'],
    [p, 0, DECOR_GZ - 0.2, 'z'],
    [-(0.5 + (p - 0.5) / 2), p, p - 0.5, 'x'],
    [0.5 + (p - 0.5) / 2, p, p - 0.5, 'x'],
  ];
  const balusters = [];
  rails.forEach(([x, z, len, axis]) => {
    [deckTop + 0.12, deckTop + 0.85].forEach((y) => {
      if (axis === 'x') add(darkWood, len, 0.06, 0.07, x, y, z);
      else add(darkWood, 0.07, 0.06, len, x, y, z);
    });
    const n = Math.max(1, Math.round(len / 0.17));
    for (let i = 1; i < n; i += 1) {
      const t = -len / 2 + (i * len) / n;
      balusters.push(axis === 'x' ? [x + t, z] : [x, z + t]);
    }
  });
  const bal = new THREE.InstancedMesh(box, wood, balusters.length);
  const m4 = new THREE.Matrix4();
  balusters.forEach(([x, z], i) => bal.setMatrixAt(i, m4.makeScale(0.035, 0.73, 0.035).setPosition(x, deckTop + 0.485, z)));
  group.add(bal);

  // atap dua susun seperti gazebo jati
  const roofY = deckTop + postH;
  add(darkWood, DECOR_GZ + 0.9, 0.1, DECOR_GZ + 0.9, 0, roofY - 0.03, 0);
  const lower = new THREE.Mesh(keep(createHipRoofGeometry(half + 0.45, half + 0.45, 0.75)), roofMat);
  lower.position.y = roofY;
  group.add(lower);
  const upper = new THREE.Mesh(keep(createHipRoofGeometry(0.9, 0.9, 0.75)), roofMat);
  upper.position.y = roofY + 0.45;
  group.add(upper);
  const finial = new THREE.Mesh(keep(new THREE.ConeGeometry(0.06, 0.28, 10)), gold);
  finial.position.y = roofY + 1.32;
  group.add(finial);

  const bounds = new THREE.Box3();
  // x, z: pusat lantai gazebo; rotY: arah tangga (0 = menghadap +z).
  const place = ({ x, z, rotY }) => {
    group.position.set(x, 0, z);
    group.rotation.y = rotY;
    const r = half + 0.5;
    bounds.min.set(x - r, 0, z - r);
    bounds.max.set(x + r, roofY + 1.5, z + r);
  };

  return { group, place, bounds, dispose: () => disposables.forEach((d) => d.dispose()) };
}

// onAssetLoaded: dipanggil saat model luar (pohon) selesai dimuat, supaya pratinjau digambar ulang.
export function createShowroom({ scene, anisotropy = 8, quality, onAssetLoaded }) {
  const root = new THREE.Group();
  root.name = 'showroom';
  scene.add(root);

  const tiles = createTileTextures(quality.floorTexSize, anisotropy);
  const plaster = createPlasterTextures(anisotropy);
  const grassTex = createGrassTexture(anisotropy);
  const rugTex = createRugTexture(anisotropy);
  const artTex = createArtTexture(anisotropy);
  const leafTex = createLeafTexture(anisotropy);
  const viewTex = createWindowViewTexture();
  const blobTex = createContactShadowTexture();
  const backdropTex = createGradientTexture([
    [0, '#efe8dd'],
    [0.6, '#e2d6c4'],
    [1, '#cdbda6'],
  ]);
  const skyTex = createGradientTexture([
    [0, '#9fc2dc'],
    [0.55, '#d7e6ee'],
    [1, '#eeebe1'],
  ]);

  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  // ---------- LANTAI ----------
  const floorMat = new THREE.MeshStandardMaterial({
    map: tiles.map,
    roughnessMap: tiles.roughnessMap,
    // Keramik semi-poles: tetap berkilau tapi pola & nat terlihat jelas.
    roughness: 1.6,
    bumpMap: tiles.bumpMap,
    bumpScale: 0.6,
    metalness: 0,
    envMapIntensity: 0.45,
  });
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1, envMapIntensity: 0.25 });
  const floor = new THREE.Mesh(unitPlane, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // ---------- KARPET ----------
  const rugMat = new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1, envMapIntensity: 0.35 });
  const rug = new THREE.Mesh(unitBox, rugMat);
  rug.receiveShadow = true;
  rug.visible = false;
  root.add(rug);
  const RUG_T = 0.012;

  // ---------- BAYANGAN KONTAK (AMBIENT OCCLUSION PALSU DI BAWAH FURNITUR) ----------
  const blobMat = new THREE.MeshBasicMaterial({
    map: blobTex,
    color: 0x2a1c10,
    transparent: true,
    opacity: quality.ambientOcclusion ? 0.22 : 0.42,
    depthWrite: false,
    toneMapped: false,
  });
  const blob = new THREE.Mesh(unitPlane, blobMat);
  blob.rotation.x = -Math.PI / 2;
  blob.renderOrder = 1;
  root.add(blob);

  // ---------- DINDING ----------
  const walls = [];
  const wallOuterMat = new THREE.MeshStandardMaterial({ color: 0xe6ddcf, roughness: 0.95, envMapIntensity: 0.45 });
  const wallCapMat = new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.8 });
  // Fondasi di bawah lantai, supaya rumah tampak berdiri di atas rumput (bukan lantai melayang).
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xb7ab98, roughness: 0.92, envMapIntensity: 0.35 });
  const plinth = new THREE.Mesh(unitBox, plinthMat);
  plinth.receiveShadow = true;
  root.add(plinth);

  const makeWall = (key, tint) => {
    const group = new THREE.Group();
    const map = plaster.map.clone();
    const bumpMap = plaster.bumpMap.clone();
    map.needsUpdate = true;
    bumpMap.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({
      color: tint,
      map,
      bumpMap,
      bumpScale: 0.35,
      roughness: 0.92,
      envMapIntensity: 0.55,
    });
    const plane = new THREE.Mesh(unitPlane, mat);
    plane.receiveShadow = true;
    group.add(plane);
    // Tebal dinding di balik permukaan dalam: terlihat dari luar ruangan dan sebagai tepi potongan di atas.
    const shell = new THREE.Mesh(unitBox, wallOuterMat);
    group.add(shell);
    const cap = new THREE.Mesh(unitBox, wallCapMat);
    group.add(cap);

    const skirtMat = new THREE.MeshStandardMaterial({ color: 0x5b3a22, roughness: 0.45 });
    const skirting = new THREE.Mesh(unitBox, skirtMat);
    skirting.receiveShadow = true;
    group.add(skirting);
    // Plint kedua: dipakai bila dinding berlubang pintu (plint terputus di ambang pintu).
    const skirting2 = new THREE.Mesh(unitBox, skirtMat);
    skirting2.receiveShadow = true;
    skirting2.visible = false;
    group.add(skirting2);

    root.add(group);
    const wall = { key, group, plane, shell, cap, mat, skirting, skirting2, skirtMat, holeGeo: null, shellGeo: null, normal: new THREE.Vector3(), length: 1 };
    walls.push(wall);
    return wall;
  };
  const backWall = makeWall('back', 0xe4dbcd);
  const leftWall = makeWall('left', 0xefe8dd);
  const rightWall = makeWall('right', 0xefe8dd);
  const frontWall = makeWall('front', 0xefe8dd);

  // ---------- DEKORASI ----------
  const windowUnit = createWindowUnit(viewTex);
  leftWall.group.add(windowUnit.group);

  const art = createFramedArt(artTex);
  backWall.group.add(art.group);

  const plant = createPlant(leafTex);
  root.add(plant.group);

  // ---------- HALAMAN DI SEKELILING RUANGAN / GAZEBO ----------
  const yard = createYard({ grassTex, tileTex: tiles.map, onAssetLoaded, low: quality.low });
  root.add(yard.group);
  const house = createHouse({ tileTex: tiles.map });
  root.add(house.group);
  const gazebo = createGazeboDecor();
  root.add(gazebo.group);
  const houseBounds = new THREE.Box3();
  // Rumah/gazebo hias disembunyikan bila menghalangi garis pandang kamera ke furnitur.
  const sightRay = new THREE.Ray();
  const sightHit = new THREE.Vector3();
  const blocksView = (camera, bounds, focus) => {
    if (bounds.containsPoint(camera.position)) return true;
    sightRay.origin.copy(camera.position);
    sightRay.direction.copy(focus).sub(camera.position);
    const dist = sightRay.direction.length();
    sightRay.direction.normalize();
    return sightRay.intersectBox(bounds, sightHit) !== null && sightHit.distanceTo(camera.position) < dist;
  };

  // opening (opsional): { x0, x1, top } dalam koordinat lokal dinding (x dari tengah dinding, y dari lantai).
  const placeWall = (wall, { x, z, rotY, length, height, opening = null }) => {
    wall.group.position.set(x, 0, z);
    wall.group.rotation.y = rotY;
    wall.normal.set(Math.sin(rotY), 0, Math.cos(rotY));
    wall.length = length;
    if (wall.holeGeo) {
      wall.holeGeo.dispose();
      wall.holeGeo = null;
    }
    const L2 = length / 2;
    // Cangkang tebal: diperpanjang WALL_T di tiap ujung agar sudut antar-dinding tertutup.
    if (wall.shellGeo) wall.shellGeo.dispose();
    const E = L2 + WALL_T;
    const shellShape = new THREE.Shape();
    shellShape.moveTo(-E, 0);
    if (opening) {
      const sx0 = Math.max(-L2 + 0.05, opening.x0);
      const sx1 = Math.min(L2 - 0.05, opening.x1);
      const stop = Math.min(height - 0.05, opening.top);
      shellShape.lineTo(sx0, 0);
      shellShape.lineTo(sx0, stop);
      shellShape.lineTo(sx1, stop);
      shellShape.lineTo(sx1, 0);
    }
    shellShape.lineTo(E, 0);
    shellShape.lineTo(E, height);
    shellShape.lineTo(-E, height);
    shellShape.closePath();
    wall.shellGeo = new THREE.ExtrudeGeometry(shellShape, { depth: WALL_T, bevelEnabled: false, steps: 1 });
    wall.shellGeo.translate(0, 0, -WALL_T - 0.004);
    wall.shell.geometry = wall.shellGeo;
    wall.cap.scale.set(E * 2, 0.012, WALL_T + 0.004);
    wall.cap.position.set(0, height + 0.006, -(WALL_T + 0.004) / 2);
    if (opening) {
      // Dinding berbentuk "U" terbalik: lubang setinggi pintu menyentuh lantai.
      const x0 = Math.max(-L2 + 0.05, opening.x0);
      const x1 = Math.min(L2 - 0.05, opening.x1);
      const top = Math.min(height - 0.05, opening.top);
      const shape = new THREE.Shape();
      shape.moveTo(-L2, 0);
      shape.lineTo(x0, 0);
      shape.lineTo(x0, top);
      shape.lineTo(x1, top);
      shape.lineTo(x1, 0);
      shape.lineTo(L2, 0);
      shape.lineTo(L2, height);
      shape.lineTo(-L2, height);
      shape.closePath();
      wall.holeGeo = new THREE.ShapeGeometry(shape);
      wall.plane.geometry = wall.holeGeo;
      wall.plane.scale.set(1, 1, 1);
      wall.plane.position.set(0, 0, 0);
      // UV ShapeGeometry dalam meter: satu ubin plester per 1,8 m (sama seperti dinding utuh).
      wall.mat.map.repeat.set(1 / 1.8, 1 / 1.8);
      wall.mat.bumpMap.repeat.set(1 / 1.8, 1 / 1.8);
      wall.skirting.scale.set(x0 + L2, 0.1, 0.018);
      wall.skirting.position.set((x0 - L2) / 2, 0.05, 0.009);
      wall.skirting2.visible = true;
      wall.skirting2.scale.set(L2 - x1, 0.1, 0.018);
      wall.skirting2.position.set((x1 + L2) / 2, 0.05, 0.009);
      return;
    }
    wall.plane.geometry = unitPlane;
    wall.plane.scale.set(length, height, 1);
    wall.plane.position.set(0, height / 2, 0);
    wall.skirting.scale.set(length, 0.1, 0.018);
    wall.skirting.position.set(0, 0.05, 0.009);
    wall.skirting2.visible = false;
    wall.mat.map.repeat.set(length / 1.8, height / 1.8);
    wall.mat.bumpMap.repeat.set(length / 1.8, height / 1.8);
  };

  let outdoor = false;
  let layoutState = null;

  const setOutdoor = (value) => {
    outdoor = value;
    walls.forEach((w) => {
      w.group.visible = !value;
    });
    plant.group.visible = !value;
    floor.material = value ? grassMat : floorMat;
    scene.background = value ? skyTex : backdropTex;
    // Tidak perlu kabut: langit & pepohonan taman menutup cakrawala.
    scene.fog = null;
  };
  setOutdoor(false);

  const layout = ({ furnitureBox, hugWall = false, inWall = false, opening = null, withRug = false, isOutdoor = false, reach = 6 }) => {
    if (isOutdoor !== outdoor) setOutdoor(isOutdoor);

    const size = furnitureBox.getSize(new THREE.Vector3());
    const center = furnitureBox.getCenter(new THREE.Vector3());

    if (outdoor) {
      plinth.visible = false;
      // Gazebo di samping kanan rumah (sama seperti yang terlihat dari dalam rumah),
      // jalur batu dari tangga rumah ke tangga gazebo, pagar tanaman mengelilingi keduanya.
      gazebo.group.visible = false;
      const houseX = furnitureBox.min.x - 3.0 - HOUSE_W / 2;
      const houseFront = center.z - 1.2 + HOUSE_D;
      house.group.visible = true;
      house.place({ x: houseX, frontZ: houseFront, target: { x: center.x, z: furnitureBox.max.z + 0.35 } });
      houseBounds.min.set(houseX - HOUSE_W / 2 - 0.5, 0, houseFront - HOUSE_D - 0.5);
      houseBounds.max.set(houseX + HOUSE_W / 2 + 0.5, HOUSE_BASE + HOUSE_H + 1.8, houseFront + 0.2);
      const uMinX = houseX - HOUSE_W / 2 - 0.5;
      const uMaxX = furnitureBox.max.x;
      const uMinZ = Math.min(furnitureBox.min.z, houseFront - HOUSE_D - 0.5);
      const uMaxZ = Math.max(furnitureBox.max.z, houseFront + 2.4);
      yard.group.visible = true;
      yard.place({
        cx: (uMinX + uMaxX) / 2,
        midZ: (uMinZ + uMaxZ) / 2,
        halfW: (uMaxX - uMinX) / 2,
        halfD: (uMaxZ - uMinZ) / 2,
        reach,
        focus: center,
        door: null,
        backZ: 0,
        ground: false,
      });
      // Tanah rumput luas di bawah taman.
      const md = Math.max(size.x, size.y, size.z, 1.35);
      const span = Math.max(140, md * 40);
      floor.scale.set(span, span, 1);
      floor.position.set(center.x, 0, center.z);
      grassTex.repeat.set(span / 3.2, span / 3.2);
      if (scene.fog) {
        scene.fog.near = md * 3.6;
        scene.fog.far = md * 11;
      }
      rug.visible = false;
      blob.position.set(center.x, 0.002, center.z);
      blob.scale.set(size.x * 1.25 + 0.4, size.z * 1.25 + 0.4, 1);
      layoutState = { outdoor: true, focus: center.clone() };
      return;
    }
    house.group.visible = false;

    const halfW = Math.max(size.x / 2 + 1.2, 2.35);
    const cx = center.x;
    // inWall (pintu): dinding belakang melewati tengah tebal pintu, jadi pintu tampak terpasang di dinding.
    const backZ = inWall
      ? (furnitureBox.min.z + furnitureBox.max.z) / 2
      : furnitureBox.min.z - (hugWall ? 0.012 : 0.85);
    const depth = Math.max(furnitureBox.max.z - backZ + 2.7, 4.8);
    const frontZ = backZ + depth;
    const midZ = backZ + depth / 2;
    const height = Math.max(2.95, size.y + 0.8);
    const minX = cx - halfW;
    const maxX = cx + halfW;

    floor.scale.set(halfW * 2, depth, 1);
    floor.position.set(cx, 0, midZ);
    [tiles.map, tiles.roughnessMap, tiles.bumpMap].forEach((t) => {
      t.repeat.set((halfW * 2) / TILE_SPAN_M, depth / TILE_SPAN_M);
    });

    // Pintu: dinding belakang dilubangi tepat di dalam kusen (opening dalam koordinat dunia),
    // dan di baliknya ada halaman rumah, jadi saat daun pintu dibuka yang terlihat adalah luar rumah.
    const door = inWall && opening ? opening : null;
    placeWall(backWall, {
      x: cx,
      z: backZ,
      rotY: 0,
      length: halfW * 2,
      height,
      opening: door ? { x0: door.x0 - cx, x1: door.x1 - cx, top: door.top } : null,
    });
    plinth.visible = true;
    const plinthH = -0.003 - (LAWN_Y - 0.02);
    plinth.scale.set(halfW * 2 + WALL_T * 2 + 0.02, plinthH, depth + WALL_T * 2 + 0.02);
    plinth.position.set(cx, -0.003 - plinthH / 2, midZ);
    // Gazebo hias di taman samping-belakang kanan rumah: atapnya tampak di atas dinding dari depan,
    // dan tampak di latar saat kamera diputar ke samping. Tangganya menghadap sudut rumah.
    const gzR = DECOR_GZ / 2 + 0.45;
    const gzX = maxX + WALL_T + 1.2 + gzR;
    const gzZ = backZ - WALL_T - 2.2 - gzR;
    gazebo.group.visible = true;
    gazebo.place({ x: gzX, z: gzZ, rotY: -Math.PI / 4 });
    const uMaxX = gazebo.bounds.max.x;
    const uMinX = minX - WALL_T;
    const uMinZ = gazebo.bounds.min.z;
    const uMaxZ = frontZ + WALL_T;
    yard.group.visible = true;
    yard.place({
      cx: (uMinX + uMaxX) / 2,
      midZ: (uMinZ + uMaxZ) / 2,
      halfW: (uMaxX - uMinX) / 2,
      halfD: (uMaxZ - uMinZ) / 2,
      reach,
      focus: center,
      door,
      backZ,
    });
    placeWall(frontWall, { x: cx, z: frontZ, rotY: Math.PI, length: halfW * 2, height });
    placeWall(leftWall, { x: minX, z: midZ, rotY: Math.PI / 2, length: depth, height });
    placeWall(rightWall, { x: maxX, z: midZ, rotY: -Math.PI / 2, length: depth, height });

    // Jendela di dinding kiri, sedikit ke depan furnitur agar cahayanya terasa masuk.
    const windowZ = Math.min(frontZ - 1.1, Math.max(backZ + 1.3, center.z + 0.9));
    windowUnit.group.position.set(-(windowZ - midZ), 0, 0);

    // Lukisan: di atas furnitur rendah, atau di samping furnitur tinggi bila muat.
    const furnTop = furnitureBox.max.y;
    const spaceRight = maxX - furnitureBox.max.x;
    const spaceLeft = furnitureBox.min.x - minX;
    art.group.visible = true;
    if (furnTop < 1.08) {
      art.group.position.set(0, Math.max(1.6, furnTop + 0.78), 0);
    } else if (spaceRight >= 1.0) {
      art.group.position.set(furnitureBox.max.x + spaceRight / 2 - cx, 1.55, 0);
    } else if (spaceLeft >= 1.6) {
      art.group.position.set(furnitureBox.min.x - spaceLeft * 0.62 - cx, 1.6, 0);
    } else {
      art.group.visible = false;
    }
    if (art.group.visible && art.group.position.y + art.height / 2 > height - 0.15) {
      art.group.visible = false;
    }

    // Tanaman di sudut belakang kiri
    plant.group.position.set(minX + 0.42, 0, backZ + 0.42);
    plant.group.rotation.y = 0.6;

    // Karpet untuk set duduk / makan / tidur
    let blobY = 0.0015;
    if (withRug) {
      const rw = Math.min(size.x + 0.8, halfW * 2 - 0.9);
      const rd = Math.min(size.z + (hugWall ? 1.0 : 0.9), depth - 0.8);
      rug.visible = true;
      rug.scale.set(rw, RUG_T, rd);
      rug.position.set(cx, RUG_T / 2, center.z + (hugWall ? 0.38 : 0));
      blobY = RUG_T + 0.0015;
    } else {
      rug.visible = false;
    }

    blob.position.set(center.x, blobY, center.z);
    blob.scale.set(size.x * 1.18 + 0.28, size.z * 1.18 + 0.28, 1);

    layoutState = { outdoor: false, minX, maxX, backZ, frontZ, door, focus: center.clone() };
  };

  const tmp = new THREE.Vector3();
  const updateVisibility = (camera) => {
    if (!layoutState) return;
    if (outdoor) {
      house.group.visible = !blocksView(camera, houseBounds, layoutState.focus);
      return;
    }
    gazebo.group.visible = !blocksView(camera, gazebo.bounds, layoutState.focus);
    walls.forEach((w) => {
      tmp.copy(camera.position).sub(w.group.position);
      w.group.visible = tmp.dot(w.normal) > -0.02;
    });
  };

  const dispose = () => {
    scene.remove(root);
    windowUnit.dispose();
    art.dispose();
    plant.dispose();
    walls.forEach((w) => {
      w.mat.map.dispose();
      w.mat.bumpMap.dispose();
      w.mat.dispose();
      w.skirtMat.dispose();
      if (w.holeGeo) w.holeGeo.dispose();
      if (w.shellGeo) w.shellGeo.dispose();
    });
    [wallOuterMat, wallCapMat, plinthMat].forEach((m) => m.dispose());
    yard.dispose();
    house.dispose();
    gazebo.dispose();
    [floorMat, grassMat, rugMat, blobMat].forEach((m) => m.dispose());
    [
      tiles.map,
      tiles.roughnessMap,
      tiles.bumpMap,
      plaster.map,
      plaster.bumpMap,
      grassTex,
      rugTex,
      artTex,
      leafTex,
      viewTex,
      blobTex,
      backdropTex,
      skyTex,
    ].forEach((t) => t.dispose());
    unitPlane.dispose();
    unitBox.dispose();
    if (scene.fog) scene.fog = null;
  };

  return { root, layout, updateVisibility, dispose };
}
