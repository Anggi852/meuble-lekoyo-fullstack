import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Maximize2, Minimize2 } from 'lucide-react';
import { CUSHION_COLORS, FINISHES, chairHeights, effectiveTableOpts, getKamarLayout } from '../data/custom';
import {
  createRng,
  createShowroom,
  createWarmEnvironment,
  getQualityProfile,
  hash2,
} from './three/showroom';

const SITTABLE_TYPES = new Set(['kursi', 'sofa', 'kamar', 'set_kamar', 'set_tamu', 'set_makan']);

// Jenis furnitur yang wajarnya menempel ke dinding & yang cocok diberi karpet di showroom.
const WALL_HUGGING_TYPES = new Set(['lemari', 'kitchen', 'buffet', 'cermin', 'kamar', 'set_kamar', 'sofa']);
const WALL_HUGGING_KINDS = new Set(['rak', 'kabinet', 'dipan_tingkat', 'tangga']);
const RUG_TYPES = new Set(['sofa', 'set_tamu', 'set_makan', 'meja', 'kursi', 'kamar', 'set_kamar']);

// Anisotropi tekstur diisi sesuai kemampuan GPU saat renderer dibuat.
let TEX_ANISO = 8;

function getFinishObj(finishKey) {
  return FINISHES.find((f) => f.key === finishKey) || FINISHES[0];
}

function getCushionHex(colorKey) {
  const found = CUSHION_COLORS.find((c) => c.key === colorKey);
  return found ? found.hex : '#EBE0CC';
}

function shadeHex(hex, amt) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  const clamp = (v) => Math.max(0, Math.min(255, v + amt));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255]
    .map((v) => clamp(v).toString(16).padStart(2, '0'))
    .join('')}`;
}

function detectLainnyaKind(name = '') {
  const s = String(name).toLowerCase();
  if (/(mimbar|podium|khotbah|khutbah|ceramah|pidato)/.test(s)) return 'mimbar';
  if (/(gazebo|saung|pendopo|bale)/.test(s)) return 'gazebo';
  if (/(kasir|bar|kafe|cafe|kopi|resepsionis|counter|resepsi)/.test(s)) return 'kasir';
  if (/(rak|buku|display|sepatu|pajang|etalase|perpustakaan)/.test(s)) return 'rak';
  if (/(tingkat|susun|bunk|ranjang\s?anak)/.test(s)) return 'dipan_tingkat';
  if (/(tangga|railing|undak)/.test(s)) return 'tangga';
  if (/(kursi|bangku|stool|chair)/.test(s)) return 'kursi';
  return 'kabinet';
}

function isSittableFurniture(type, opts) {
  if (SITTABLE_TYPES.has(type)) return true;
  if (type === 'lainnya') {
    const kind = detectLainnyaKind(opts?.jenisBebas);
    return kind === 'gazebo' || kind === 'kursi';
  }
  return false;
}

// Kotak dengan sudut tumpul/bevel halus (ringan untuk 60fps saat slider digeser)
function rBox(w, h, d, radius = 0.012, segments = 2) {
  const sw = Math.max(0.008, w);
  const sh = Math.max(0.008, h);
  const sd = Math.max(0.008, d);
  const maxR = Math.min(sw, sh, sd) * 0.44;
  const r = Math.max(0.001, Math.min(radius, maxR));
  return new RoundedBoxGeometry(sw, sh, sd, segments, r);
}

function clearGroup(group, sharedMatsSet) {
  while (group.children.length > 0) {
    const child = group.children[0];
    child.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const arr = Array.isArray(obj.material) ? obj.material : [obj.material];
        arr.forEach((m) => {
          if (!sharedMatsSet.has(m)) m.dispose();
        });
      }
    });
    group.remove(child);
  }
}

function registerInteractive(obj, { kind, amount }) {
  obj.userData.interactive = {
    obj,
    kind, // 'hinge' | 'slideX' | 'slideZ'
    amount,
    open: false,
    progress: 0,
    baseRotY: obj.rotation.y,
    baseX: obj.position.x,
    baseZ: obj.position.z,
  };
  return obj;
}

function makeDrawerBox({ w, h, d, frontMat, mats }) {
  const g = new THREE.Group();
  const wallT = 0.014;
  const innerW = Math.max(0.08, w - 0.03);
  const innerH = Math.max(0.05, h - 0.025);
  const innerD = Math.max(0.12, d);

  // Panel depan laci + gagang kuningan
  const front = new THREE.Mesh(rBox(w, h, 0.022, 0.006), frontMat);
  front.position.set(0, 0, 0);
  front.castShadow = true;
  g.add(front);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), mats.gold);
  knob.position.set(0, 0, 0.024);
  g.add(knob);

  // Rongga kotak laci (alas, dinding kiri-kanan, dinding belakang)
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(innerW, wallT, innerD), mats.woodLight);
  bottom.position.set(0, -innerH / 2 + wallT / 2, -innerD / 2 - 0.008);
  g.add(bottom);

  [-1, 1].forEach((side) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, innerH, innerD), mats.dark);
    sideWall.position.set(side * (innerW / 2 - wallT / 2), 0, -innerD / 2 - 0.008);
    g.add(sideWall);
  });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(innerW, innerH, wallT), mats.dark);
  backWall.position.set(0, 0, -innerD - 0.008 + wallT / 2);
  g.add(backWall);

  return g;
}
function makeHollowCabinet({ w, h, d, wallT = 0.026, shelves = 1, dividers = 0, mats }) {
  const g = new THREE.Group();
  const innerW = Math.max(0.08, w - wallT * 2);
  const innerH = Math.max(0.08, h - wallT * 2);
  const innerD = Math.max(0.08, d - wallT);

  // Dinding kiri & kanan
  [-1, 1].forEach((side) => {
    const sideWall = new THREE.Mesh(rBox(wallT, h, d, 0.008), mats.wood);
    sideWall.position.set(side * (w / 2 - wallT / 2), 0, 0);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    g.add(sideWall);
  });

  // Dinding belakang
  const back = new THREE.Mesh(new THREE.BoxGeometry(innerW, h, wallT), mats.dark);
  back.position.set(0, 0, -d / 2 + wallT / 2);
  back.castShadow = true;
  back.receiveShadow = true;
  g.add(back);

  // Alas bawah & tutup atas
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(innerW, wallT, innerD), mats.woodLight);
  bottom.position.set(0, -h / 2 + wallT / 2, wallT / 2);
  bottom.receiveShadow = true;
  g.add(bottom);

  const top = new THREE.Mesh(new THREE.BoxGeometry(innerW, wallT, innerD), mats.woodLight);
  top.position.set(0, h / 2 - wallT / 2, wallT / 2);
  g.add(top);

  // Rak ambalan di dalam rongga
  for (let s = 1; s <= shelves; s += 1) {
    const sy = -innerH / 2 + (s * innerH) / (shelves + 1);
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(innerW, 0.02, innerD - 0.03), mats.woodLight);
    shelf.position.set(0, sy, wallT / 2 - 0.015);
    g.add(shelf);
  }

  // Sekat vertikal antar pintu
  for (let dv = 1; dv <= dividers; dv += 1) {
    const sx = -innerW / 2 + (dv * innerW) / (dividers + 1);
    const sep = new THREE.Mesh(new THREE.BoxGeometry(0.02, innerH, innerD - 0.02), mats.dark);
    sep.position.set(sx, 0, wallT / 2 - 0.01);
    g.add(sep);
  }

  return g;
}
/* ================================================================== */
/* TEKSTUR PROSEDURAL HD (DI-CACHE, HANYA REBUILD SAAT GANTI WARNA)   */
/* ================================================================== */
function hexToRgb(hex) {
  const h = String(hex || '#000000').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16) || 0;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

// Pola serat jati (cincin tumbuh, pori, guratan mineral) dihitung sekali per ukuran,
// lalu tinggal diwarnai ulang setiap kali finishing berubah.
const WOOD_FIELD_CACHE = new Map();

// Serat kayu lurus dari tekstur "Wood Wardrobe" (Javier Martín Hidalgo, Sketchfab, CC BY 4.0), diolah menjadi
// peta serat abu-abu yang bisa diulang (public/textures/serat-kayu.png, serat sepanjang sumbu x).
// Dimuat sekali; selama belum siap dipakai serat buatan, lalu tekstur kayu dibuat ulang.
const WOOD_PHOTO = { status: 'idle', img: null, listeners: new Set() };
function loadWoodPhoto(onReady) {
  if (WOOD_PHOTO.status === 'ready' || WOOD_PHOTO.status === 'failed') return;
  WOOD_PHOTO.listeners.add(onReady);
  if (WOOD_PHOTO.status === 'loading') return;
  WOOD_PHOTO.status = 'loading';
  const img = new Image();
  img.onload = () => {
    WOOD_PHOTO.img = img;
    WOOD_PHOTO.status = 'ready';
    WOOD_FIELD_CACHE.clear();
    TEXTURE_CANVAS_CACHE.clear();
    WOOD_PHOTO.listeners.forEach((fn) => fn());
    WOOD_PHOTO.listeners.clear();
  };
  img.onerror = () => {
    WOOD_PHOTO.status = 'failed';
    WOOD_PHOTO.listeners.clear();
  };
  img.src = '/textures/serat-kayu.png';
}

// Peta serat (0 = kayu terang, 1 = serat gelap) & variasi warna lebar dari foto, seukuran tekstur.
function photoWoodField(w, h) {
  const read = (src, sw, sh) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, sw, sh, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h).data;
  };
  const px = read(WOOD_PHOTO.img, WOOD_PHOTO.img.width, WOOD_PHOTO.img.height);
  // variasi warna lebar: foto diperkecil jadi 6x6 lalu diperbesar halus
  const small = document.createElement('canvas');
  small.width = 6;
  small.height = 6;
  const sctx = small.getContext('2d');
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(WOOD_PHOTO.img, 0, 0, 6, 6);
  const lowPx = read(small, 6, 6);
  const field = new Float32Array(w * h);
  const tone = new Float32Array(w * h);
  let mean = 0;
  for (let i = 0, n = w * h; i < n; i += 1) mean += lowPx[i * 4];
  mean /= w * h;
  for (let i = 0, n = w * h; i < n; i += 1) {
    field[i] = px[i * 4] / 255;
    tone[i] = ((mean - lowPx[i * 4]) / 255) * 0.35;
  }
  return { field, tone };
}

function getWoodField(w, h) {
  const usePhoto = WOOD_PHOTO.status === 'ready';
  const key = `${w}x${h}${usePhoto ? '|foto' : ''}`;
  const cached = WOOD_FIELD_CACHE.get(key);
  if (cached) return cached;
  if (usePhoto) {
    const photo = photoWoodField(w, h);
    WOOD_FIELD_CACHE.set(key, photo);
    return photo;
  }

  const rand = createRng(1103 + w * 7 + h);
  const scale = w / 1024;
  const gw = Math.ceil(w / 16) + 2;
  const gh = Math.ceil(h / 16) + 2;
  const makeGrid = () => {
    const g = new Float32Array(gw * gh);
    for (let i = 0; i < g.length; i += 1) g[i] = rand();
    return g;
  };
  const warpGrid = makeGrid();
  const toneGrid = makeGrid();
  const streakGrid = makeGrid();
  const sample = (g, x, y) => {
    const xi = Math.max(0, Math.min(gw - 2, Math.floor(x)));
    const yi = Math.max(0, Math.min(gh - 2, Math.floor(y)));
    let fx = Math.max(0, Math.min(1, x - xi));
    let fy = Math.max(0, Math.min(1, y - yi));
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const a = g[yi * gw + xi];
    const b = g[yi * gw + xi + 1];
    const c = g[(yi + 1) * gw + xi];
    const d = g[(yi + 1) * gw + xi + 1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };

  // Profil cincin tumbuh: kayu awal terang, kayu akhir menggelap tajam di batas cincin.
  const RS = 4;
  const ring = new Float32Array((h + 260) * RS);
  let pos = 0;
  while (pos < ring.length) {
    const spacing = (8 + rand() * 12) * Math.max(scale, 0.5) * RS * (rand() < 0.12 ? 2.1 : 1);
    const strength = 0.35 + rand() * 0.65;
    const late = 0.22 + rand() * 0.2;
    for (let k = 0; k < spacing && pos + k < ring.length; k += 1) {
      const t = k / spacing;
      ring[pos + k] =
        (t < 1 - late ? (t / (1 - late)) * 0.22 : 0.22 + ((t - (1 - late)) / late) ** 1.6 * 0.78) * strength;
    }
    pos += Math.max(1, Math.floor(spacing));
  }

  const field = new Float32Array(w * h);
  const tone = new Float32Array(w * h);
  const sx = Math.max(scale, 0.25);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const warp =
        (sample(warpGrid, x / 64, y / 24) - 0.5) * 90 * sx + Math.sin((x * 0.0045) / sx + y * 0.011) * 3 * sx;
      const yy = y + warp + 120;
      const ri = Math.max(0, yy * RS);
      const r0 = Math.min(ring.length - 2, ri | 0);
      const rf = ri - r0;
      const r = ring[r0] * (1 - rf) + ring[r0 + 1] * rf;
      const yi = yy | 0;
      const seg = (10 + hash2(yi, 17) * 40) * sx;
      const fib = hash2(Math.floor(x / seg), yi);
      const fiber = fib > 0.72 ? (fib - 0.72) * 2.2 : 0;
      const st = sample(streakGrid, x / 180, yy / 22);
      const streak = st > 0.66 ? (st - 0.66) * 1.6 : 0;
      const i = y * w + x;
      field[i] = Math.min(1, r * 0.8 + fiber * 0.45 + streak);
      tone[i] = sample(toneGrid, x / 220, y / 140) - 0.5;
    }
  }

  const result = { field, tone };
  WOOD_FIELD_CACHE.set(key, result);
  return result;
}

function paintWoodHD(ctx, w, h, baseHex, grainHex, bctx = null) {
  const { field, tone } = getWoodField(w, h);
  const [br, bg, bb] = hexToRgb(baseHex);
  let [gr, gg, gb] = hexToRgb(grainHex);
  if (WOOD_PHOTO.status === 'ready') {
    // Serat foto lebih rapat dari serat buatan: serat hanya sedikit lebih gelap dari dasar
    // (tanpa corak hitam/belang di semua warna & panel).
    const lum = (r, g, bl) => r * 0.299 + g * 0.587 + bl * 0.114;
    const diff = Math.abs(lum(br, bg, bb) - lum(gr, gg, gb));
    const k = diff > 18 ? 18 / diff : 1;
    gr = br + (gr - br) * k;
    gg = bg + (gg - bg) * k;
    gb = bb + (gb - bb) * k;
  }
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const bimg = bctx ? bctx.createImageData(w, h) : null;
  const bd = bimg ? bimg.data : null;
  for (let i = 0, n = w * h; i < n; i += 1) {
    const f = field[i] * 0.92;
    const t = 1 + tone[i] * 0.2;
    const o = i * 4;
    d[o] = (br + (gr - br) * f) * t;
    d[o + 1] = (bg + (gg - bg) * f) * t;
    d[o + 2] = (bb + (gb - bb) * f) * t;
    d[o + 3] = 255;
    if (bd) {
      const v = 168 - field[i] * 110;
      bd[o] = v;
      bd[o + 1] = v;
      bd[o + 2] = v;
      bd[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  if (bctx) bctx.putImageData(bimg, 0, 0);
}

// Gambar tekstur kayu (piksel demi piksel) itu berat: simpan kanvasnya per warna, lalu buat
// tekstur baru dari kanvas yang sama. Pindah warna/kembali ke 3D tidak menggambar ulang.
const TEXTURE_CANVAS_CACHE = new Map();
function cachedTextureSet(key, factory) {
  const hit = TEXTURE_CANVAS_CACHE.get(key);
  if (!hit) {
    const set = factory();
    TEXTURE_CANVAS_CACHE.set(key, set);
    return { map: set.map.clone(), bumpMap: set.bumpMap.clone() };
  }
  return { map: hit.map.clone(), bumpMap: hit.bumpMap.clone() };
}

function createWoodTextureSet(baseHex, grainHex) {
  const size = 1024;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;

  paintWoodHD(cCanvas.getContext('2d'), size, size, baseHex, grainHex, bCanvas.getContext('2d'));

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = TEX_ANISO;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = TEX_ANISO;

  return { map, bumpMap };
}

function createCarvedPanelTextures(baseHex, grainHex) {
  // Ukiran digambar di koordinat logis 512 lalu dirender 2x (1024 px) agar tajam.
  const size = 512;
  const px = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = px;
  colorCanvas.height = px;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = px;
  bumpCanvas.height = px;
  const bctx = bumpCanvas.getContext('2d');

  const darkTone = shadeHex(baseHex, -46);
  const lightTone = shadeHex(baseHex, 34);

  paintWoodHD(ctx, px, px, baseHex, grainHex, bctx);
  ctx.scale(px / size, px / size);
  bctx.scale(px / size, px / size);

  const drawCarving = (targetCtx, strokeDark, strokeLight, fillLeaf, isBump) => {
    targetCtx.save();
    targetCtx.strokeStyle = strokeDark;
    targetCtx.lineWidth = 10;
    targetCtx.strokeRect(26, 26, size - 52, size - 52);
    targetCtx.strokeStyle = strokeLight;
    targetCtx.lineWidth = 4;
    targetCtx.strokeRect(38, 38, size - 76, size - 76);

    const corners = [
      [48, 48, 1, 1],
      [size - 48, 48, -1, 1],
      [48, size - 48, 1, -1],
      [size - 48, size - 48, -1, -1],
    ];
    corners.forEach(([cx, cy, sx, sy]) => {
      targetCtx.save();
      targetCtx.translate(cx, cy);
      targetCtx.scale(sx, sy);
      targetCtx.beginPath();
      targetCtx.moveTo(0, 0);
      targetCtx.lineTo(70, 0);
      targetCtx.quadraticCurveTo(44, 16, 34, 34);
      targetCtx.quadraticCurveTo(16, 44, 0, 70);
      targetCtx.closePath();
      targetCtx.fillStyle = fillLeaf;
      targetCtx.fill();
      targetCtx.strokeStyle = strokeDark;
      targetCtx.lineWidth = 4;
      targetCtx.stroke();
      targetCtx.restore();
    });

    targetCtx.translate(size / 2, size / 2);

    [-1, 1].forEach((dirX) => {
      [-1, 1].forEach((dirY) => {
        targetCtx.save();
        targetCtx.scale(dirX, dirY);
        targetCtx.beginPath();
        targetCtx.moveTo(20, 24);
        targetCtx.bezierCurveTo(68, 92, 136, 84, 136, 36);
        targetCtx.bezierCurveTo(136, 8, 96, 4, 84, 28);
        targetCtx.strokeStyle = strokeDark;
        targetCtx.lineWidth = isBump ? 14 : 11;
        targetCtx.lineCap = 'round';
        targetCtx.stroke();

        targetCtx.strokeStyle = strokeLight;
        targetCtx.lineWidth = isBump ? 8 : 5.5;
        targetCtx.stroke();
        targetCtx.restore();
      });
    });

    for (let i = 0; i < 8; i += 1) {
      targetCtx.save();
      targetCtx.rotate((i * Math.PI) / 4);
      targetCtx.beginPath();
      targetCtx.moveTo(0, -18);
      targetCtx.bezierCurveTo(28, -50, 28, -92, 0, -112);
      targetCtx.bezierCurveTo(-28, -92, -28, -50, 0, -18);
      targetCtx.closePath();
      targetCtx.fillStyle = fillLeaf;
      targetCtx.fill();
      targetCtx.strokeStyle = strokeDark;
      targetCtx.lineWidth = 4.5;
      targetCtx.stroke();
      targetCtx.restore();
    }

    targetCtx.beginPath();
    targetCtx.arc(0, 0, 22, 0, Math.PI * 2);
    targetCtx.fillStyle = strokeDark;
    targetCtx.fill();
    targetCtx.beginPath();
    targetCtx.arc(0, 0, 11, 0, Math.PI * 2);
    targetCtx.fillStyle = strokeLight;
    targetCtx.fill();
    targetCtx.restore();
  };

  drawCarving(ctx, darkTone, lightTone, shadeHex(baseHex, 20), false);
  drawCarving(bctx, '#1c1c1c', '#f5f5f5', '#d8d8d8', true);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = TEX_ANISO;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = TEX_ANISO;
  return { map, bumpMap };
}

function createCarvedBorderTextures(baseHex, grainHex) {
  const w = 512;
  const h = 128;
  const k = 2;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w * k;
  colorCanvas.height = h * k;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w * k;
  bumpCanvas.height = h * k;
  const bctx = bumpCanvas.getContext('2d');

  const darkTone = shadeHex(baseHex, -46);
  const lightTone = shadeHex(baseHex, 34);

  paintWoodHD(ctx, w * k, h * k, baseHex, grainHex, bctx);
  ctx.scale(k, k);
  bctx.scale(k, k);

  const drawScroll = (targetCtx, strokeDark, strokeLight, fillLeaf) => {
    targetCtx.save();
    targetCtx.strokeStyle = strokeDark;
    targetCtx.lineWidth = 4;
    targetCtx.strokeRect(8, 10, w - 16, h - 20);

    targetCtx.translate(w / 2, h / 2);

    [-1, 1].forEach((dir) => {
      targetCtx.save();
      targetCtx.scale(dir, 1);
      targetCtx.beginPath();
      targetCtx.moveTo(22, 0);
      targetCtx.bezierCurveTo(50, -38, 92, -38, 114, -4);
      targetCtx.bezierCurveTo(132, 22, 168, 22, 188, -6);
      targetCtx.bezierCurveTo(204, -26, 228, -22, 234, 0);
      targetCtx.strokeStyle = strokeDark;
      targetCtx.lineWidth = 9;
      targetCtx.lineCap = 'round';
      targetCtx.stroke();

      targetCtx.strokeStyle = strokeLight;
      targetCtx.lineWidth = 4.5;
      targetCtx.stroke();

      [66, 148, 206].forEach((lx, idx) => {
        const ly = idx % 2 === 0 ? -18 : 14;
        targetCtx.beginPath();
        targetCtx.ellipse(lx, ly, 16, 8, idx % 2 === 0 ? -0.45 : 0.45, 0, Math.PI * 2);
        targetCtx.fillStyle = fillLeaf;
        targetCtx.fill();
        targetCtx.strokeStyle = strokeDark;
        targetCtx.lineWidth = 2.5;
        targetCtx.stroke();
      });
      targetCtx.restore();
    });

    for (let i = 0; i < 6; i += 1) {
      targetCtx.save();
      targetCtx.rotate((i * Math.PI) / 3);
      targetCtx.beginPath();
      targetCtx.ellipse(0, -18, 7, 14, 0, 0, Math.PI * 2);
      targetCtx.fillStyle = fillLeaf;
      targetCtx.fill();
      targetCtx.strokeStyle = strokeDark;
      targetCtx.lineWidth = 2.2;
      targetCtx.stroke();
      targetCtx.restore();
    }
    targetCtx.beginPath();
    targetCtx.arc(0, 0, 7, 0, Math.PI * 2);
    targetCtx.fillStyle = strokeDark;
    targetCtx.fill();
    targetCtx.restore();
  };

  drawScroll(ctx, darkTone, lightTone, shadeHex(baseHex, 22));
  drawScroll(bctx, '#1c1c1c', '#f5f5f5', '#d8d8d8');

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = TEX_ANISO;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = TEX_ANISO;
  return { map, bumpMap };
}

function createMirrorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#f5fcfe');
  grad.addColorStop(0.4, '#d9eef5');
  grad.addColorStop(0.72, '#edf7fa');
  grad.addColorStop(1, '#cde3ec');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(84, 0);
  ctx.lineTo(0, 148);
  ctx.lineTo(0, 90);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.moveTo(116, 0);
  ctx.lineTo(144, 0);
  ctx.lineTo(0, 222);
  ctx.lineTo(0, 194);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRattanTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e0c492';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#9c733a';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(72, 44, 18, 0.28)';
  for (let y = 5; y < 256; y += 16) {
    for (let x = 5; x < 256; x += 16) {
      ctx.fillRect(x, y, 6, 6);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFabricTextures(baseHex) {
  // Kain jok anyaman polos 512 px: benang lusi/pakan, slub halus, dan relief untuk bump.
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bctx = bCanvas.getContext('2d');

  const [r, g, b] = hexToRgb(baseHex);
  const img = ctx.createImageData(size, size);
  const bimg = bctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    const slubY = (hash2(y >> 2, 5) - 0.5) * 0.06;
    for (let x = 0; x < size; x += 1) {
      const warp = (((x >> 2) + (y >> 2)) & 1) === 0;
      const prof = warp ? Math.sin((Math.PI * ((y & 3) + 0.5)) / 4) : Math.sin((Math.PI * ((x & 3) + 0.5)) / 4);
      const slub = warp ? slubY : (hash2(x >> 2, 9) - 0.5) * 0.06;
      const shade = 0.88 + prof * 0.15 + slub + (hash2(x >> 1, y >> 1) - 0.5) * 0.05;
      const o = (y * size + x) * 4;
      img.data[o] = r * shade;
      img.data[o + 1] = g * shade;
      img.data[o + 2] = b * shade;
      img.data[o + 3] = 255;
      const bv = 90 + prof * 130;
      bimg.data[o] = bv;
      bimg.data[o + 1] = bv;
      bimg.data[o + 2] = bv;
      bimg.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bimg, 0, 0);

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = TEX_ANISO;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = TEX_ANISO;

  return { map, bumpMap };
}

/* ================================================================== */
/* GEOMETRI KHUSUS: ARCH, OVAL, MAHKOTA UKIRAN KAYU JEPARA 3D         */
/* ================================================================== */
function createArchShape(w, h) {
  const rx = w / 2;
  const ry = Math.min(w / 2, h * 0.46);
  const archCenterY = h / 2 - ry;
  const shape = new THREE.Shape();
  shape.moveTo(-rx, -h / 2);
  shape.lineTo(rx, -h / 2);
  shape.lineTo(rx, archCenterY);
  shape.absellipse(0, archCenterY, rx, ry, 0, Math.PI, false, 0);
  shape.lineTo(-rx, -h / 2);
  return shape;
}

function createOvalShape(w, h) {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, w / 2, h / 2, 0, Math.PI * 2, false, 0);
  return shape;
}

function createRectShape(w, h) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, -h / 2);
  shape.lineTo(w / 2, -h / 2);
  shape.lineTo(w / 2, h / 2);
  shape.lineTo(-w / 2, h / 2);
  shape.closePath();
  return shape;
}

function createJeparaCrestMesh(width, height, depth, mats) {
  const g = new THREE.Group();
  const hw = width / 2;

  const makeCrestShape = (sx, sy) => {
    const s = new THREE.Shape();
    s.moveTo(-hw * sx, 0);
    s.bezierCurveTo(-hw * 0.84 * sx, height * 0.08 * sy, -hw * 0.68 * sx, height * 0.56 * sy, -hw * 0.48 * sx, height * 0.44 * sy);
    s.bezierCurveTo(-hw * 0.28 * sx, height * 0.34 * sy, -hw * 0.2 * sx, height * 0.92 * sy, 0, height * sy);
    s.bezierCurveTo(hw * 0.2 * sx, height * 0.92 * sy, hw * 0.28 * sx, height * 0.34 * sy, hw * 0.48 * sx, height * 0.44 * sy);
    s.bezierCurveTo(hw * 0.68 * sx, height * 0.56 * sy, hw * 0.84 * sx, height * 0.08 * sy, hw * sx, 0);
    s.closePath();
    return s;
  };

  const baseGeo = new THREE.ExtrudeGeometry(makeCrestShape(1, 1), {
    depth,
    bevelEnabled: true,
    bevelThickness: Math.min(0.007, depth * 0.3),
    bevelSize: Math.min(0.007, width * 0.014),
    bevelSegments: 2,
  });
  baseGeo.translate(0, 0, -depth / 2);
  const base = new THREE.Mesh(baseGeo, mats.wood);
  base.castShadow = true;
  g.add(base);

  const innerGeo = new THREE.ExtrudeGeometry(makeCrestShape(0.76, 0.74), {
    depth: depth * 0.4,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 1,
  });
  innerGeo.translate(0, height * 0.06, depth * 0.35);
  const inner = new THREE.Mesh(innerGeo, mats.dark);
  g.add(inner);

  const budShape = new THREE.Shape();
  const bw = Math.min(width * 0.075, height * 0.38);
  const bh = height * 0.52;
  budShape.moveTo(0, 0);
  budShape.bezierCurveTo(bw, bh * 0.35, bw * 0.75, bh * 0.8, 0, bh);
  budShape.bezierCurveTo(-bw * 0.75, bh * 0.8, -bw, bh * 0.35, 0, 0);
  const budGeo = new THREE.ExtrudeGeometry(budShape, {
    depth: depth * 0.28,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.002,
    bevelSegments: 1,
  });
  budGeo.translate(0, height * 0.22, depth * 0.56);
  const bud = new THREE.Mesh(budGeo, mats.woodLight);
  g.add(bud);

  return g;
}

function makeMirrorUnit({ w = 0.72, h = 1.65, bentuk = 'Lengkung (Arch)', ukiran = 'Ukiran Jepara', led = false, mats }) {
  const g = new THREE.Group();
  const isCarved = ukiran === 'Ukiran Jepara';
  const frameThick = Math.min(w * 0.14, isCarved ? 0.068 : 0.048);
  const depth = 0.044;
  const innerW = Math.max(0.14, w - frameThick * 2);
  const innerH = Math.max(0.18, h - frameThick * 2);

  const outerShape =
    bentuk === 'Oval'
      ? createOvalShape(w, h)
      : bentuk === 'Lengkung (Arch)'
        ? createArchShape(w, h)
        : createRectShape(w, h);

  const innerShape =
    bentuk === 'Oval'
      ? createOvalShape(innerW, innerH)
      : bentuk === 'Lengkung (Arch)'
        ? createArchShape(innerW, innerH)
        : createRectShape(innerW, innerH);

  const frameWithHole = outerShape.clone();
  frameWithHole.holes.push(innerShape);
  const frameGeo = new THREE.ExtrudeGeometry(frameWithHole, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
  });
  frameGeo.translate(0, 0, -depth / 2);
  const frameMesh = new THREE.Mesh(frameGeo, mats.wood);
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  g.add(frameMesh);

  const backGeo = new THREE.ExtrudeGeometry(outerShape, { depth: 0.01, bevelEnabled: false });
  backGeo.translate(0, 0, -depth / 2 - 0.012);
  const backMesh = new THREE.Mesh(backGeo, mats.dark);
  backMesh.castShadow = true;
  g.add(backMesh);

  const glassGeo = new THREE.ExtrudeGeometry(innerShape, { depth: 0.008, bevelEnabled: false });
  glassGeo.translate(0, 0, depth * 0.14);
  const pos = glassGeo.attributes.position;
  const uv = glassGeo.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    uv.setXY(i, (pos.getX(i) + innerW / 2) / innerW, (pos.getY(i) + innerH / 2) / innerH);
  }
  uv.needsUpdate = true;
  const glassMesh = new THREE.Mesh(glassGeo, mats.mirror);
  g.add(glassMesh);

  if (isCarved) {
    const crestH = Math.min(0.18, Math.max(0.1, w * 0.22));
    const crestW = bentuk === 'Oval' ? w * 0.64 : bentuk === 'Lengkung (Arch)' ? w * 0.72 : w * 0.92;
    const crest = createJeparaCrestMesh(crestW, crestH, 0.036, mats);
    const crestY = bentuk === 'Persegi' ? h / 2 - 0.008 : h / 2 - crestH * 0.22;
    crest.position.set(0, crestY, 0.004);
    g.add(crest);

    if (bentuk === 'Oval') {
      const botCrest = createJeparaCrestMesh(w * 0.52, crestH * 0.65, 0.03, mats);
      botCrest.scale.y = -1;
      botCrest.position.set(0, -h / 2 + crestH * 0.16, 0.004);
      g.add(botCrest);
    } else {
      [-1, 1].forEach((sx) => {
        const corner = new THREE.Mesh(rBox(0.066, 0.066, 0.016, 0.005), mats.woodLight);
        corner.position.set(sx * (w / 2 - 0.038), -h / 2 + 0.038, depth / 2);
        g.add(corner);
      });
    }
  }

  if (led) {
    const haloShape =
      bentuk === 'Oval'
        ? createOvalShape(w + 0.09, h + 0.09)
        : bentuk === 'Lengkung (Arch)'
          ? createArchShape(w + 0.09, h + 0.09)
          : createRectShape(w + 0.09, h + 0.09);
    const halo = new THREE.Mesh(
      new THREE.ShapeGeometry(haloShape),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.52, side: THREE.DoubleSide }),
    );
    halo.position.z = -depth / 2 - 0.018;
    g.add(halo);
  }

  return g;
}

/* ================================================================== */
/* KOMPONEN MODULAR FURNITUR 3D                                       */
/* ================================================================== */
function makeChairMesh({ w = 0.52, h = 0.96, d = 0.48, seatH = 0.45, opts = {}, mats }) {
  const g = new THREE.Group();
  const seatThick = 0.044;
  const legH = seatH - seatThick;
  const postW = 0.044;
  const hasJok = opts.bantalan !== 'Tanpa Jok';
  const hasArmrest = Boolean(opts.armrest);
  const isCarved = opts.ukiran === 'Ukiran Jepara';
  const sandaran = opts.sandaran || 'Jeruji';

  const legGeo = isCarved
    ? new THREE.CylinderGeometry(postW * 0.54, postW * 0.34, legH, 14)
    : new THREE.CylinderGeometry(postW * 0.48, postW * 0.4, legH, 12);
  // Kaki depan; kaki belakang menyatu dengan tiang sandaran (dibuat di bawah) seperti kursi jati asli.
  [
    [-w / 2 + postW / 2, d / 2 - postW / 2],
    [w / 2 - postW / 2, d / 2 - postW / 2],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.wood);
    leg.position.set(lx, legH / 2, lz);
    leg.castShadow = true;
    leg.receiveShadow = true;
    g.add(leg);
  });

  [-1, 1].forEach((side) => {
    const stretcher = new THREE.Mesh(rBox(0.026, 0.032, d - postW * 1.4, 0.008), mats.dark);
    stretcher.position.set(side * (w / 2 - postW / 2), legH * 0.3, 0);
    stretcher.castShadow = true;
    g.add(stretcher);
  });

  const seat = new THREE.Mesh(rBox(w, seatThick, d, 0.014), mats.wood);
  seat.position.set(0, legH + seatThick / 2, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  const apron = new THREE.Mesh(
    rBox(w - 0.05, 0.058, d - 0.05, 0.01),
    isCarved ? mats.carvedBorder : mats.dark,
  );
  apron.position.set(0, legH - 0.028, 0);
  g.add(apron);

  const cushionH = hasJok ? 0.075 : 0;
  if (hasJok) {
    // jok di depan tiang sandaran (tidak menembus tiang)
    const cushionD = d - postW - 0.03;
    const cushion = new THREE.Mesh(rBox(w - 0.035, cushionH, cushionD, 0.032, 3), mats.cushion);
    cushion.position.set(0, seatH + cushionH / 2 - 0.005, -d / 2 + postW + 0.005 + cushionD / 2);
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    g.add(cushion);
  }

  // Tiang sandaran utuh dari lantai sampai puncak sandaran (sekaligus kaki belakang).
  const postGeo = rBox(postW, h, postW, 0.012);
  [-1, 1].forEach((side) => {
    const post = new THREE.Mesh(postGeo, mats.wood);
    post.position.set(side * (w / 2 - postW / 2), h / 2, -d / 2 + postW / 2);
    post.castShadow = true;
    post.receiveShadow = true;
    g.add(post);
  });

  const topRail = new THREE.Mesh(rBox(w, 0.058, 0.048, 0.015), mats.wood);
  topRail.position.set(0, h - 0.028, -d / 2 + postW / 2);
  topRail.castShadow = true;
  g.add(topRail);

  if (isCarved) {
    const crest = createJeparaCrestMesh(w * 0.88, Math.min(0.14, w * 0.24), 0.036, mats);
    crest.position.set(0, h - 0.008, -d / 2 + postW / 2);
    g.add(crest);
  }

  // Palang bawah sandaran di atas dudukan; jeruji/panel terpasang utuh dari palang bawah ke palang atas.
  const railBottomY = seatH + 0.06;
  const lowerRail = new THREE.Mesh(rBox(w - postW * 2 + 0.01, 0.04, 0.036, 0.01), mats.wood);
  lowerRail.position.set(0, railBottomY, -d / 2 + postW / 2);
  lowerRail.castShadow = true;
  g.add(lowerRail);
  const innerW = Math.max(0.15, w - 2 * postW - 0.02);
  const innerBottom = railBottomY + 0.015;
  const innerTop = h - 0.05;
  const innerH = Math.max(0.12, innerTop - innerBottom);
  const innerY = innerBottom + innerH / 2;
  if (sandaran === 'Jeruji') {
    const count = Math.max(3, Math.min(6, Math.round(w / 0.1)));
    const slatGeo = rBox(0.024, innerH, 0.022, 0.008);
    for (let i = 0; i < count; i += 1) {
      const sx = -innerW / 2 + ((i + 0.5) * innerW) / count;
      const slat = new THREE.Mesh(slatGeo, mats.wood);
      slat.position.set(sx, innerY, -d / 2 + postW / 2);
      slat.castShadow = true;
      g.add(slat);
    }
  } else if (sandaran === 'Anyaman Rotan') {
    const panel = new THREE.Mesh(rBox(innerW, innerH, 0.024, 0.008), mats.rattan);
    panel.position.set(0, innerY, -d / 2 + postW / 2);
    panel.castShadow = true;
    g.add(panel);
  } else {
    const panel = new THREE.Mesh(
      rBox(innerW, innerH, 0.032, 0.01),
      isCarved ? mats.carvedPanel : mats.wood,
    );
    panel.position.set(0, innerY, -d / 2 + postW / 2);
    panel.castShadow = true;
    g.add(panel);
  }

  if (hasArmrest) {
    const armY = seatH + 0.21;
    [-1, 1].forEach((side) => {
      const ax = side * (w / 2 - postW / 2);
      const armTop = new THREE.Mesh(rBox(0.056, 0.038, d - 0.02, 0.015), mats.wood);
      armTop.position.set(ax, armY, 0.01);
      armTop.castShadow = true;
      g.add(armTop);

      const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.21, 12), mats.wood);
      armPost.position.set(ax, seatH + 0.105, d / 2 - 0.045);
      armPost.castShadow = true;
      g.add(armPost);
    });
  }

  return { mesh: g, seatSurfaceY: seatH + Math.max(0, cushionH - 0.008) };
}

function makeSofaMesh({ w = 1.75, h = 0.9, d = 0.78, seatH = 0.45, opts = {}, mats }) {
  const g = new THREE.Group();
  const frameThick = 0.15;
  const hasJok = opts.bantalan !== 'Tanpa Jok';
  const cushionH = hasJok ? 0.16 : 0;
  // tinggi dudukan diatur lewat panjang kaki
  const legH = Math.max(0.05, seatH - frameThick - cushionH);
  const seatSurfaceY = legH + frameThick + cushionH;
  const segments = opts.dudukan === '2 Dudukan' ? 2 : 3;
  const hasArmrest = opts.armrest !== false;
  const isCarved = opts.ukiran === 'Ukiran Jepara';
  const armW = hasArmrest ? 0.11 : 0.045;
  const innerW = Math.max(0.6, w - armW * 2);

  const legGeo = new THREE.CylinderGeometry(0.034, 0.022, legH, 12);
  [
    [-w / 2 + 0.07, -d / 2 + 0.07],
    [w / 2 - 0.07, -d / 2 + 0.07],
    [-w / 2 + 0.07, d / 2 - 0.07],
    [w / 2 - 0.07, d / 2 - 0.07],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.dark);
    leg.position.set(lx, legH / 2, lz);
    leg.castShadow = true;
    g.add(leg);
  });

  const frameBase = new THREE.Mesh(
    rBox(w, frameThick, d, 0.022),
    isCarved ? mats.carvedBorder : mats.wood,
  );
  frameBase.position.set(0, legH + frameThick / 2, 0);
  frameBase.castShadow = true;
  frameBase.receiveShadow = true;
  g.add(frameBase);

  const backFrameH = Math.max(0.45, h - legH - 0.12);
  const backFrame = new THREE.Mesh(rBox(w, backFrameH, 0.075, 0.02), mats.wood);
  backFrame.position.set(0, legH + 0.12 + backFrameH / 2, -d / 2 + 0.038);
  backFrame.castShadow = true;
  g.add(backFrame);

  if (isCarved) {
    const crest = createJeparaCrestMesh(w * 0.62, 0.16, 0.045, mats);
    crest.position.set(0, h - 0.02, -d / 2 + 0.038);
    g.add(crest);
  }

  if (hasArmrest) {
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(rBox(armW, 0.42, d - 0.03, 0.026), mats.wood);
      arm.position.set(side * (w / 2 - armW / 2), legH + 0.28, 0);
      arm.castShadow = true;
      g.add(arm);
    });
  }

  if (hasJok) {
    const segW = innerW / segments - 0.016;
    for (let i = 0; i < segments; i += 1) {
      const sx = -innerW / 2 + ((i + 0.5) * innerW) / segments;
      const seatCush = new THREE.Mesh(rBox(segW, cushionH, d - 0.12, 0.055, 3), mats.cushion);
      seatCush.position.set(sx, seatSurfaceY - cushionH / 2, 0.04);
      seatCush.castShadow = true;
      seatCush.receiveShadow = true;
      g.add(seatCush);

      const backCushH = Math.max(0.32, h - seatSurfaceY - 0.05);
      const backCush = new THREE.Mesh(rBox(segW, backCushH, 0.15, 0.055, 3), mats.cushion);
      backCush.position.set(sx, seatSurfaceY + backCushH / 2 - 0.01, -d / 2 + 0.15);
      backCush.rotation.x = -0.12;
      backCush.castShadow = true;
      g.add(backCush);
    }
  } else {
    const slats = Math.max(5, Math.round(innerW / 0.14));
    for (let i = 0; i < slats; i += 1) {
      const sx = -innerW / 2 + ((i + 0.5) * innerW) / slats;
      const slat = new THREE.Mesh(rBox(0.03, backFrameH - 0.12, 0.025, 0.008), mats.dark);
      slat.position.set(sx, legH + 0.12 + backFrameH / 2, -d / 2 + 0.085);
      g.add(slat);
    }
  }

  return { mesh: g, seatSurfaceY: seatSurfaceY - 0.01 };
}

function makeTableMesh({ w = 1.5, h = 0.75, d = 0.8, opts = {}, mats }) {
  const g = new THREE.Group();
  const versi = opts.versi || 'Standar';
  const isMakan = versi === 'Meja Makan';
  const isTamu = versi === 'Meja Tamu';
  const isBelajar = versi === 'Meja Belajar / Kerja';
  const isRias = versi === 'Meja Rias';
  const isCarved = opts.ukiran === 'Ukiran Jepara';

  /* ================================================================ */
  /* 1. MEJA RIAS (SESUAI FOTO SHOWROOM: MEJA RIAS POLOS & UKIRAN 2)  */
  /* ================================================================ */
  if (isRias) {
    const deskW = w * 0.64;
    const towerW = Math.max(0.28, w - deskW);
    const deskX = -w / 2 + deskW / 2;
    const towerX = w / 2 - towerW / 2;
    const topT = 0.036;
    const apronH = 0.13;
    const pedH = isCarved ? h + 0.03 : Math.max(0.46, h - 0.07);
    const upperH = Math.max(0.84, Math.min(1.08, h * 1.32));
    const topY = h + upperH;

    // -- A. Meja Kiri (daun meja, kaki/panel samping, 1 laci lebar interaktif)
    const deskTop = new THREE.Mesh(rBox(deskW + 0.01, topT, d, 0.01), mats.wood);
    deskTop.position.set(deskX, h - topT / 2, 0);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    g.add(deskTop);

    const deskApronBack = new THREE.Mesh(rBox(deskW - 0.06, apronH, 0.024, 0.005), mats.dark);
    deskApronBack.position.set(deskX, h - topT - apronH / 2, -d / 2 + 0.04);
    g.add(deskApronBack);

    if (isCarved) {
      // Kaki ramping di sisi kiri + sisi kanan kolong (seperti foto meja rias 2)
      [
        [-w / 2 + 0.032, -d / 2 + 0.036],
        [-w / 2 + 0.032, d / 2 - 0.036],
        [-w / 2 + deskW - 0.028, -d / 2 + 0.036],
        [-w / 2 + deskW - 0.028, d / 2 - 0.036],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(rBox(0.044, h - topT, 0.044, 0.008), mats.wood);
        leg.position.set(lx, (h - topT) / 2, lz);
        leg.castShadow = true;
        g.add(leg);
      });
      const leftSideApron = new THREE.Mesh(rBox(0.024, apronH, d - 0.09, 0.005), mats.carvedBorder);
      leftSideApron.position.set(-w / 2 + 0.032, h - topT - apronH / 2, 0);
      g.add(leftSideApron);
    } else {
      // Panel kaki slab polos kiri & kanan kolong (seperti foto meja rias polos)
      [-w / 2 + 0.018, -w / 2 + deskW - 0.018].forEach((px) => {
        const slab = new THREE.Mesh(rBox(0.032, h - topT, d - 0.04, 0.007), mats.wood);
        slab.position.set(px, (h - topT) / 2, 0);
        slab.castShadow = true;
        slab.receiveShadow = true;
        g.add(slab);
      });
    }

    // 1 Laci lebar kolong meja rias (interaktif tarik keluar)
    const deskDrawer = makeDrawerBox({
      w: deskW - 0.09,
      h: apronH - 0.02,
      d: Math.max(0.2, d - 0.12),
      frontMat: isCarved ? mats.carvedBorder : mats.wood,
      mats,
    });
    deskDrawer.position.set(deskX, h - topT - apronH / 2, d / 2 - 0.014);
    registerInteractive(deskDrawer, { kind: 'slideZ', amount: Math.min(0.24, (d - 0.12) * 0.65) });
    g.add(deskDrawer);

    // Bangku / stool kayu kotak di kolong meja (seperti foto meja rias 2)
    const stoolW = Math.min(0.38, Math.max(0.26, deskW - 0.18));
    const stoolH = Math.min(0.44, Math.max(0.32, h - apronH - 0.14));
    const stoolD = Math.min(0.3, Math.max(0.22, d - 0.14));
    const stoolG = new THREE.Group();
    stoolG.position.set(deskX, 0, 0.04);

    const stoolSeat = new THREE.Mesh(rBox(stoolW, 0.032, stoolD, 0.008), mats.wood);
    stoolSeat.position.set(0, stoolH - 0.016, 0);
    stoolSeat.castShadow = true;
    stoolG.add(stoolSeat);

    const sApron = new THREE.Mesh(rBox(stoolW - 0.04, 0.055, stoolD - 0.04, 0.006), mats.dark);
    sApron.position.set(0, stoolH - 0.055, 0);
    stoolG.add(sApron);

    [
      [-stoolW / 2 + 0.024, -stoolD / 2 + 0.024],
      [stoolW / 2 - 0.024, -stoolD / 2 + 0.024],
      [-stoolW / 2 + 0.024, stoolD / 2 - 0.024],
      [stoolW / 2 - 0.024, stoolD / 2 - 0.024],
    ].forEach(([sx, sz]) => {
      const sLeg = new THREE.Mesh(rBox(0.034, stoolH - 0.03, 0.034, 0.006), mats.wood);
      sLeg.position.set(sx, (stoolH - 0.03) / 2, sz);
      sLeg.castShadow = true;
      stoolG.add(sLeg);
    });
    g.add(stoolG);

    // -- B. Kabinet Pedestal Kanan
    const plinthH = 0.05;
    const pedPlinth = new THREE.Mesh(rBox(towerW + 0.01, plinthH, d - 0.02, 0.008), mats.dark);
    pedPlinth.position.set(towerX, plinthH / 2, 0);
    g.add(pedPlinth);

    const pedTop = new THREE.Mesh(rBox(towerW + 0.02, 0.032, d + 0.02, 0.009), mats.wood);
    pedTop.position.set(towerX, pedH - 0.016, 0);
    pedTop.castShadow = true;
    pedTop.receiveShadow = true;
    g.add(pedTop);

    const pedBodyH = Math.max(0.28, pedH - plinthH - 0.032);
    if (isCarved) {
      // Versi Ukiran (meja rias 2): 1 laci atas + 1 pintu kabinet ukir bawah (berongga & bisa dibuka)
      const pedCab = makeHollowCabinet({
        w: towerW,
        h: pedBodyH,
        d: d - 0.02,
        wallT: 0.022,
        shelves: 1,
        dividers: 0,
        mats,
      });
      pedCab.position.set(towerX, plinthH + pedBodyH / 2, 0);
      g.add(pedCab);

      const topDrH = Math.min(0.14, pedBodyH * 0.24);
      const pedDrawer = makeDrawerBox({
        w: towerW - 0.044,
        h: topDrH - 0.016,
        d: Math.max(0.2, d - 0.12),
        frontMat: mats.carvedBorder,
        mats,
      });
      pedDrawer.position.set(towerX, pedH - 0.032 - topDrH / 2, d / 2 - 0.004);
      registerInteractive(pedDrawer, { kind: 'slideZ', amount: Math.min(0.24, (d - 0.12) * 0.65) });
      g.add(pedDrawer);

      const doorH = Math.max(0.18, pedBodyH - topDrH - 0.03);
      const leafW = towerW - 0.044;
      const hingeG = new THREE.Group();
      hingeG.position.set(towerX + leafW / 2, plinthH + doorH / 2 + 0.012, d / 2 + 0.006);

      const doorMesh = new THREE.Mesh(rBox(leafW, doorH, 0.022, 0.006), mats.carvedPanel);
      doorMesh.position.set(-leafW / 2, 0, -0.011);
      doorMesh.castShadow = true;
      hingeG.add(doorMesh);

      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), mats.gold);
      knob.position.set(-leafW + 0.045, 0.02, 0.012);
      hingeG.add(knob);

      registerInteractive(hingeG, { kind: 'hinge', amount: Math.PI * 0.48 });
      g.add(hingeG);
    } else {
      // Versi Polos (meja rias): bodi kotak + 2 laci susun interaktif
      const pedBox = new THREE.Mesh(rBox(towerW, pedBodyH, d - 0.02, 0.008), mats.wood);
      pedBox.position.set(towerX, plinthH + pedBodyH / 2, 0);
      pedBox.castShadow = true;
      pedBox.receiveShadow = true;
      g.add(pedBox);

      const drH = (pedBodyH - 0.04) / 2;
      for (let i = 0; i < 2; i += 1) {
        const dy = plinthH + 0.018 + (i + 0.5) * drH;
        const dr = makeDrawerBox({
          w: towerW - 0.044,
          h: drH - 0.016,
          d: Math.max(0.2, d - 0.12),
          frontMat: mats.wood,
          mats,
        });
        dr.position.set(towerX, dy, d / 2 - 0.004);
        registerInteractive(dr, { kind: 'slideZ', amount: Math.min(0.24, (d - 0.12) * 0.65) });
        g.add(dr);
      }
    }

    // -- C. Cermin Persegi Panjang di Kiri (duduk di atas meja, sejajar menara rak)
    const mirrorW = deskW - 0.01;
    const frameT = isCarved ? 0.068 : 0.045;
    const mirrorD = 0.045;
    const mirrorZ = -d / 2 + 0.055;
    const mirrorCenterY = h + upperH / 2;
    const frameMat = isCarved ? mats.carvedBorder : mats.wood;

    const mBack = new THREE.Mesh(new THREE.BoxGeometry(mirrorW, upperH, 0.014), mats.dark);
    mBack.position.set(deskX, mirrorCenterY, mirrorZ - mirrorD / 2);
    g.add(mBack);

    const innerMW = Math.max(0.18, mirrorW - frameT * 2);
    const innerMH = Math.max(0.24, upperH - frameT * 2);
    const mGlass = new THREE.Mesh(new THREE.BoxGeometry(innerMW, innerMH, 0.01), mats.mirror);
    mGlass.position.set(deskX, mirrorCenterY, mirrorZ);
    g.add(mGlass);

    // 4 sisi bingkai cermin persegi
    [-1, 1].forEach((side) => {
      const vBar = new THREE.Mesh(rBox(frameT, upperH, mirrorD, 0.006), frameMat);
      vBar.position.set(deskX + side * (mirrorW / 2 - frameT / 2), mirrorCenterY, mirrorZ);
      vBar.castShadow = true;
      g.add(vBar);
    });
    [-1, 1].forEach((side) => {
      const hBar = new THREE.Mesh(rBox(innerMW, frameT, mirrorD, 0.006), frameMat);
      hBar.position.set(deskX, mirrorCenterY + side * (upperH / 2 - frameT / 2), mirrorZ);
      hBar.castShadow = true;
      g.add(hBar);
    });

    // Aksen ukiran sudut atas dalam cermin (seperti meja rias 2)
    if (isCarved) {
      [-1, 1].forEach((sx) => {
        const corner = new THREE.Mesh(rBox(0.08, 0.08, 0.022, 0.005), mats.carvedPanel);
        corner.position.set(
          deskX + sx * (innerMW / 2 - 0.04),
          mirrorCenterY + innerMH / 2 - 0.04,
          mirrorZ + 0.012,
        );
        g.add(corner);
      });
    }

    // -- D. Menara Rak Kosmetik Terbuka di Kanan (di atas pedestal kanan)
    const towerH = Math.max(0.6, topY - pedH);
    const towerD = Math.min(0.24, d * 0.48);
    const towerZ = -d / 2 + towerD / 2 + 0.012;
    const towerWallT = 0.024;

    [-1, 1].forEach((side) => {
      const wall = new THREE.Mesh(rBox(towerWallT, towerH, towerD, 0.005), mats.wood);
      wall.position.set(towerX + side * (towerW / 2 - towerWallT / 2), pedH + towerH / 2, towerZ);
      wall.castShadow = true;
      g.add(wall);
    });
    const tBack = new THREE.Mesh(new THREE.BoxGeometry(towerW - towerWallT * 2, towerH, 0.016), mats.dark);
    tBack.position.set(towerX, pedH + towerH / 2, towerZ - towerD / 2 + 0.008);
    g.add(tBack);

    const tTop = new THREE.Mesh(rBox(towerW, towerWallT, towerD, 0.005), mats.wood);
    tTop.position.set(towerX, topY - towerWallT / 2, towerZ);
    g.add(tTop);

    let shelfStartY = pedH + 0.01;
    if (!isCarved) {
      // Versi Polos: 1 laci mini di dasar menara rak + 3 ruang rak di atasnya (seperti foto meja rias)
      const miniH = 0.12;
      const miniShelf = new THREE.Mesh(rBox(towerW - towerWallT * 2, 0.02, towerD - 0.02, 0.004), mats.woodLight);
      miniShelf.position.set(towerX, pedH + miniH + 0.01, towerZ);
      g.add(miniShelf);

      const miniDr = makeDrawerBox({
        w: towerW - towerWallT * 2 - 0.012,
        h: miniH - 0.014,
        d: Math.max(0.12, towerD - 0.05),
        frontMat: mats.wood,
        mats,
      });
      miniDr.position.set(towerX, pedH + miniH / 2 + 0.005, towerZ + towerD / 2 - 0.006);
      registerInteractive(miniDr, { kind: 'slideZ', amount: Math.min(0.14, towerD * 0.55) });
      g.add(miniDr);
      shelfStartY = pedH + miniH + 0.02;
    }

    const shelfCount = isCarved ? 3 : 2;
    const openH = Math.max(0.3, topY - towerWallT - shelfStartY);
    for (let s = 1; s <= shelfCount; s += 1) {
      const sy = shelfStartY + (s * openH) / (shelfCount + 1);
      const shelf = new THREE.Mesh(rBox(towerW - towerWallT * 2, 0.022, towerD - 0.025, 0.004), mats.woodLight);
      shelf.position.set(towerX, sy, towerZ);
      shelf.castShadow = true;
      g.add(shelf);
    }

    // -- E. Mahkota / Lis Atas Menyatu (Cornice) untuk Meja Rias
    const corniceH = isCarved ? 0.068 : 0.036;
    const cornice = new THREE.Mesh(
      rBox(w + 0.05, corniceH, towerD + 0.05, 0.008),
      isCarved ? mats.carvedBorder : mats.dark,
    );
    cornice.position.set(0, topY + corniceH / 2 - 0.004, towerZ + 0.015);
    cornice.castShadow = true;
    g.add(cornice);

    return g;
  }

  /* ================================================================ */
  /* 2. MEJA TAMU / MEJA UKIRAN RENDAH + KACA + 2 LACI (FOTO MEJA C)  */
  /* ================================================================ */
  if (isTamu) {
    const topThick = 0.044;
    const legH = Math.max(0.18, h - topThick);
    const apronH = Math.min(0.145, legH * 0.44);
    const borderW = Math.min(0.095, w * 0.095, d * 0.16);
    const innerW = Math.max(0.16, w - borderW * 2);
    const innerD = Math.max(0.14, d - borderW * 2);

    // Bingkai kayu keliling daun meja
    [-1, 1].forEach((side) => {
      const fbRail = new THREE.Mesh(rBox(w, topThick, borderW, 0.008), mats.wood);
      fbRail.position.set(0, legH + topThick / 2, side * (d / 2 - borderW / 2));
      fbRail.castShadow = true;
      fbRail.receiveShadow = true;
      g.add(fbRail);
    });
    [-1, 1].forEach((side) => {
      const lrRail = new THREE.Mesh(rBox(borderW, topThick, innerD, 0.008), mats.wood);
      lrRail.position.set(side * (w / 2 - borderW / 2), legH + topThick / 2, 0);
      lrRail.castShadow = true;
      lrRail.receiveShadow = true;
      g.add(lrRail);
    });

    // Panel tengah menjorok (ukiran Jepara saat Ukiran dipilih, kayu halus saat Polos)
    const centerPanel = new THREE.Mesh(
      new THREE.BoxGeometry(innerW, 0.018, innerD),
      isCarved ? mats.carvedPanel : mats.woodLight,
    );
    centerPanel.position.set(0, legH + 0.012, 0);
    centerPanel.receiveShadow = true;
    g.add(centerPanel);

    // Lembaran kaca bening penutup panel ukiran di tengah daun meja
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xeaf7fb,
      transparent: true,
      opacity: 0.28,
      roughness: 0.05,
      metalness: 0.18,
      envMapIntensity: 1.5,
    });
    const glassTop = new THREE.Mesh(new THREE.BoxGeometry(innerW + 0.004, 0.007, innerD + 0.004), glassMat);
    glassTop.position.set(0, legH + topThick - 0.004, 0);
    g.add(glassTop);

    // Rangka apron bawah daun meja
    const apron = new THREE.Mesh(
      rBox(w - 0.1, apronH, d - 0.1, 0.008),
      isCarved && opts.laci !== '2 Laci' ? mats.carvedBorder : mats.dark,
    );
    apron.position.set(0, legH - apronH / 2, 0);
    apron.castShadow = true;
    g.add(apron);

    // Lis ukiran hias di bagian bawah apron (seperti detail ukiran di antara 2 laci foto meja c)
    if (isCarved) {
      [-1, 1].forEach((side) => {
        const skirt = new THREE.Mesh(rBox(w - 0.14, 0.042, 0.022, 0.005), mats.carvedBorder);
        skirt.position.set(0, legH - apronH - 0.016, side * (d / 2 - 0.062));
        skirt.castShadow = true;
        g.add(skirt);
      });
    }

    // 2 Laci tarik lebar di sisi depan (klik untuk buka/tutup)
    if (opts.laci === '2 Laci') {
      const dw = Math.max(0.18, (w - 0.24) / 2 - 0.03);
      const drawerD = Math.max(0.18, d - 0.2);
      [-1, 1].forEach((side) => {
        const dx = side * (dw / 2 + 0.035);
        const drawer = makeDrawerBox({
          w: dw,
          h: apronH - 0.026,
          d: drawerD,
          frontMat: isCarved ? mats.carvedBorder : mats.wood,
          mats,
        });
        drawer.position.set(dx, legH - apronH / 2, (d - 0.1) / 2 + 0.01);
        registerInteractive(drawer, { kind: 'slideZ', amount: Math.min(0.26, drawerD * 0.7) });
        g.add(drawer);
      });
    }

    // Kaki meja tamu rendah & kokoh
    if (opts.kaki === 'Silang (X)') {
      const beamThick = 0.048;
      const spanZ = Math.max(0.18, d - 0.2);
      const angle = Math.atan2(spanZ, legH);
      const diagLen = Math.max(0.16, (legH - beamThick * Math.sin(angle)) / Math.max(0.25, Math.cos(angle)));
      [-1, 1].forEach((side) => {
        const lx = side * (w / 2 - 0.13);
        [-1, 1].forEach((dir) => {
          const beam = new THREE.Mesh(rBox(beamThick, diagLen, beamThick, 0.01), mats.dark);
          beam.position.set(lx, legH / 2, 0);
          beam.rotation.x = dir * angle;
          beam.castShadow = true;
          g.add(beam);
        });
      });
    } else {
      const isClassicLeg = opts.kaki === 'Ukir Klasik' || isCarved;
      const inset = 0.075;
      [
        [-w / 2 + inset, -d / 2 + inset],
        [w / 2 - inset, -d / 2 + inset],
        [-w / 2 + inset, d / 2 - inset],
        [w / 2 - inset, d / 2 - inset],
      ].forEach(([lx, lz]) => {
        if (isClassicLeg) {
          // Kaki ukir klasik pendek kekar ala meja tamu jati Jepara
          const shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.048, 0.03, legH, 14),
            mats.wood,
          );
          shaft.position.set(lx, legH / 2, lz);
          shaft.castShadow = true;
          g.add(shaft);

          const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.046, 0.05, 14), mats.dark);
          collar.position.set(lx, legH * 0.72, lz);
          g.add(collar);

          const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.04, 14), mats.dark);
          footPad.position.set(lx, 0.02, lz);
          g.add(footPad);
        } else {
          const leg = new THREE.Mesh(rBox(0.068, legH, 0.068, 0.012), mats.wood);
          leg.position.set(lx, legH / 2, lz);
          leg.castShadow = true;
          g.add(leg);
        }
      });
    }

    // Rak bawah opsional jika pengguna mengaktifkan toggle rakBawah
    if (opts.rakBawah) {
      const shelf = new THREE.Mesh(rBox(w - 0.18, 0.03, d - 0.18, 0.008), mats.woodLight);
      shelf.position.set(0, legH * 0.24, 0);
      shelf.castShadow = true;
      g.add(shelf);
    }

    return g;
  }

  /* ================================================================ */
  /* 3. MEJA MAKAN, MEJA BELAJAR / KERJA, DAN MEJA STANDAR            */
  /* ================================================================ */
  const topThick = isMakan ? 0.058 : 0.048;
  const legH = Math.max(0.2, h - topThick);
  const apronH = Math.min(0.14, legH * 0.28);

  const top = new THREE.Mesh(rBox(w, topThick, d, 0.014), mats.wood);
  top.position.set(0, legH + topThick / 2, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const apron = new THREE.Mesh(
    rBox(w - 0.12, apronH, d - 0.12, 0.01),
    isCarved && opts.laci !== '2 Laci' ? mats.carvedBorder : mats.dark,
  );
  apron.position.set(0, legH - apronH / 2, 0);
  apron.castShadow = true;
  g.add(apron);

  if (opts.laci === '2 Laci') {
    const dw = Math.max(0.16, (w - 0.24) / 2 - 0.02);
    const drawerD = Math.max(0.18, d - 0.22);
    [-1, 1].forEach((side) => {
      const dx = side * (dw / 2 + 0.02);
      const drawer = makeDrawerBox({
        w: dw,
        h: apronH - 0.024,
        d: drawerD,
        frontMat: isCarved ? mats.carvedBorder : mats.wood,
        mats,
      });
      drawer.position.set(dx, legH - apronH / 2, (d - 0.12) / 2 + 0.011);
      registerInteractive(drawer, { kind: 'slideZ', amount: Math.min(0.28, drawerD * 0.72) });
      g.add(drawer);
    });
  }

  if (opts.kaki === 'Silang (X)') {
    const beamThick = 0.05;
    const spanZ = Math.max(0.18, d - 0.2);
    const angle = Math.atan2(spanZ, legH);
    const diagLen = Math.max(
      0.16,
      (legH - beamThick * Math.sin(angle)) / Math.max(0.25, Math.cos(angle)),
    );

    [-1, 1].forEach((side) => {
      const lx = side * (w / 2 - 0.14);
      [-1, 1].forEach((dir) => {
        const beam = new THREE.Mesh(rBox(beamThick, diagLen, beamThick, 0.012), mats.dark);
        beam.position.set(lx, legH / 2, 0);
        beam.rotation.x = dir * angle;
        beam.castShadow = true;
        g.add(beam);
      });
    });
  } else {
    const isClassicLeg = opts.kaki === 'Ukir Klasik';
    const legGeo = isClassicLeg
      ? new THREE.CylinderGeometry(0.044, 0.024, legH, 16)
      : rBox(isMakan ? 0.072 : 0.058, legH, isMakan ? 0.072 : 0.058, 0.012);
    const inset = isMakan ? 0.085 : 0.07;

    [
      [-w / 2 + inset, -d / 2 + inset],
      [w / 2 - inset, -d / 2 + inset],
      [-w / 2 + inset, d / 2 - inset],
      [w / 2 - inset, d / 2 - inset],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.wood);
      leg.position.set(lx, legH / 2, lz);
      leg.castShadow = true;
      g.add(leg);

      if (isClassicLeg) {
        [0.24, 0.76].forEach((ratio) => {
          const ring = new THREE.Mesh(
            new THREE.CylinderGeometry(0.052, 0.052, 0.036, 16),
            mats.dark,
          );
          ring.position.set(lx, legH * ratio, lz);
          ring.castShadow = true;
          g.add(ring);
        });
      }
    });
  }

  // Palang penguat H untuk Meja Makan
  if (isMakan && opts.kaki !== 'Silang (X)') {
    const braceY = legH * 0.24;
    const centerBar = new THREE.Mesh(rBox(w - 0.18, 0.04, 0.055, 0.01), mats.dark);
    centerBar.position.set(0, braceY, 0);
    centerBar.castShadow = true;
    g.add(centerBar);

    [-1, 1].forEach((side) => {
      const sideBar = new THREE.Mesh(rBox(0.045, 0.04, d - 0.18, 0.01), mats.dark);
      sideBar.position.set(side * (w / 2 - 0.085), braceY, 0);
      sideBar.castShadow = true;
      g.add(sideBar);
    });
  }

  // Papan penutup belakang & rak monitor untuk Meja Belajar / Kerja
  if (isBelajar) {
    const panelH = Math.max(0.22, legH * 0.44);
    const modesty = new THREE.Mesh(rBox(w - 0.16, panelH, 0.024, 0.006), mats.woodLight);
    modesty.position.set(0, legH - apronH - panelH / 2 + 0.02, -d / 2 + 0.08);
    modesty.castShadow = true;
    g.add(modesty);

    const riserW = Math.min(w - 0.16, w * 0.72);
    const riserH = 0.12;
    const riserD = Math.min(0.22, d * 0.34);
    const riserTop = new THREE.Mesh(rBox(riserW, 0.024, riserD, 0.006), mats.wood);
    riserTop.position.set(0, h + riserH, -d / 2 + riserD / 2 + 0.02);
    riserTop.castShadow = true;
    g.add(riserTop);

    [-1, 1].forEach((side) => {
      const sideLeg = new THREE.Mesh(rBox(0.024, riserH, riserD - 0.01, 0.005), mats.dark);
      sideLeg.position.set(side * (riserW / 2 - 0.014), h + riserH / 2, -d / 2 + riserD / 2 + 0.02);
      g.add(sideLeg);
    });
  }

  if (opts.rakBawah) {
    const shelf = new THREE.Mesh(rBox(w - 0.16, 0.032, d - 0.16, 0.01), mats.wood);
    shelf.position.set(0, legH * 0.28, 0);
    shelf.castShadow = true;
    g.add(shelf);
  }

  return g;
}

function makeWardrobeMesh({ w = 1.55, h = 2.05, d = 0.58, opts = {}, mats }) {
  const g = new THREE.Group();
  const doors = Number(opts.pintu || 3);
  const isSliding =
  opts.mekanisme === 'Geser (Sliding)' ||
  Object.values(opts).some((v) => String(v).toLowerCase().includes('sliding'));
  const isCarved = opts.ukiran === 'Ukiran Jepara';
  const plinth = 0.08;
  const drawerH = opts.laci ? 0.28 : 0;
  const wallT = 0.032;

  const base = new THREE.Mesh(rBox(w - 0.04, plinth, d - 0.04, 0.01), mats.dark);
  base.position.set(0, plinth / 2, 0);
  g.add(base);

  // Bodi lemari berongga (dinding kiri, kanan, belakang, atas, bawah) agar isi dalam terlihat saat pintu dibuka
  const bodyH = h - plinth - 0.06;
  const innerW = w - wallT * 2;
  const innerD = d - wallT;

  [-1, 1].forEach((side) => {
    const sidePanel = new THREE.Mesh(rBox(wallT, bodyH, d, 0.008), mats.wood);
    sidePanel.position.set(side * (w / 2 - wallT / 2), plinth + bodyH / 2, 0);
    sidePanel.castShadow = true;
    sidePanel.receiveShadow = true;
    g.add(sidePanel);
  });

  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(innerW, bodyH, wallT), mats.dark);
  backPanel.position.set(0, plinth + bodyH / 2, -d / 2 + wallT / 2);
  backPanel.castShadow = true;
  g.add(backPanel);

  const bottomFloor = new THREE.Mesh(new THREE.BoxGeometry(innerW, wallT, innerD), mats.woodLight);
  bottomFloor.position.set(0, plinth + drawerH + wallT / 2, wallT / 2);
  g.add(bottomFloor);

  const topPanel = new THREE.Mesh(new THREE.BoxGeometry(innerW, wallT, innerD), mats.woodLight);
  topPanel.position.set(0, plinth + bodyH - wallT / 2, wallT / 2);
  g.add(topPanel);

  // Sekat & isi interior lemari (gantungan baju di kiri, rak lipat di kanan)
  const shelfAreaBottom = plinth + drawerH + wallT;
  const shelfAreaH = bodyH - drawerH - wallT * 2;
  const dividerX = doors === 3 ? -innerW / 6 : 0;

  const divider = new THREE.Mesh(new THREE.BoxGeometry(0.024, shelfAreaH, innerD - 0.03), mats.woodLight);
  divider.position.set(dividerX, shelfAreaBottom + shelfAreaH / 2, 0);
  g.add(divider);

  // Batang gantungan baju di sisi kiri sekat
  const leftSpan = Math.max(0.2, dividerX + innerW / 2 - 0.02);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, leftSpan, 12), mats.faucet);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(-innerW / 2 + leftSpan / 2 + 0.01, shelfAreaBottom + shelfAreaH - 0.14, 0.02);
  g.add(rod);

  // Rak ambalan baju lipat di sisi kanan sekat
  const rightSpan = Math.max(0.2, innerW / 2 - dividerX - 0.02);
  [0.24, 0.48, 0.72].forEach((ratio) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(rightSpan, 0.022, innerD - 0.04), mats.woodLight);
    shelf.position.set(dividerX + rightSpan / 2 + 0.01, shelfAreaBottom + shelfAreaH * ratio, 0);
    g.add(shelf);
  });

  // Mahkota atas
  const crown = new THREE.Mesh(rBox(w + 0.06, 0.06, d + 0.06, 0.014), mats.dark);
  crown.position.set(0, h - 0.03, 0);
  crown.castShadow = true;
  g.add(crown);

  if (isCarved) {
    const crest = createJeparaCrestMesh(w * 0.85, 0.18, 0.045, mats);
    crest.position.set(0, h - 0.005, d / 2 - 0.02);
    g.add(crest);
  }

  // Pintu-pintu lemari interaktif (klik untuk buka/tutup)
  const doorH = bodyH - drawerH - 0.04;
  const doorW = (w - 0.06) / doors;
  const midIdx = Math.floor(doors / 2);

  for (let i = 0; i < doors; i += 1) {
    const dx = -w / 2 + 0.03 + (i + 0.5) * doorW;
    const isMirror = Boolean(opts.cermin) && i === midIdx;
    // Pintu di separuh kiri berengsel di kiri, separuh kanan di kanan: dua pintu tidak pernah berayun
    // di garis engsel yang sama, jadi tidak saling tembus saat sama-sama dibuka.
    const isLeftHinge = i < doors / 2;
    // Pintu geser: tiap pasang pintu bergantian di rel belakang & depan (pintu ganjil terakhir di rel ketiga),
    // dengan jarak antar-rel lebih dari tebal pintu agar pintu & gagangnya bisa lewat tanpa tembus.
    const track = doors % 2 === 1 && i === doors - 1 ? 2 : i % 2;
    const zOffset = isSliding ? 0.012 + track * 0.034 : 0.012;

    // Arah geser: pintu genap ke kanan, pintu ganjil ke kiri (berpasangan saling tumpang di rel berbeda).
    const slideDir = i % 2 === 0 && i < doors - 1 ? 1 : -1;
    const buildDoorLeaf = (offsetX) => {
      const leafG = new THREE.Group();
      const door = new THREE.Mesh(
        rBox(doorW - 0.016, doorH, 0.024, 0.007),
        isMirror ? mats.mirror : isCarved ? mats.carvedPanel : mats.wood,
      );
      door.position.set(offsetX, 0, 0);
      door.castShadow = true;
      leafG.add(door);

      if (!isMirror && !isCarved) {
        const trim = new THREE.Mesh(rBox(doorW - 0.09, doorH - 0.14, 0.01, 0.004), mats.dark);
        trim.position.set(offsetX, 0, 0.012);
        leafG.add(trim);
      }

      if (isSliding) {
        // Pintu geser memakai gagang tanam (ceruk) yang rata dengan muka pintu.
        const pullX = offsetX + (slideDir > 0 ? -doorW * 0.36 : doorW * 0.36);
        const pull = new THREE.Mesh(rBox(0.026, 0.2, 0.004, 0.002), mats.dark);
        pull.position.set(pullX, 0, 0.0125);
        leafG.add(pull);
        const pullLip = new THREE.Mesh(rBox(0.008, 0.18, 0.003, 0.001), mats.gold);
        pullLip.position.set(pullX, 0, 0.014);
        leafG.add(pullLip);
      } else {
        const handle = new THREE.Mesh(rBox(0.016, 0.16, 0.024, 0.006), mats.gold);
        handle.position.set(
          offsetX + (isLeftHinge ? doorW * 0.34 : -doorW * 0.34),
          0,
          0.022,
        );
        leafG.add(handle);
      }
      return leafG;
    };

    const doorCenterY = plinth + drawerH + 0.02 + doorH / 2;

    if (isSliding) {
      const slideG = buildDoorLeaf(0);
      slideG.position.set(dx, doorCenterY, d / 2 + zOffset);
      registerInteractive(slideG, { kind: 'slideX', amount: slideDir * doorW * 0.85 });
      g.add(slideG);
    } else {
      // Engsel di sisi kiri/kanan pintu agar berputar natural seperti pintu asli
      const hingeX = isLeftHinge ? dx - doorW / 2 : dx + doorW / 2;
      const offsetX = isLeftHinge ? doorW / 2 : -doorW / 2;
      const hingeG = buildDoorLeaf(offsetX);
      hingeG.position.set(hingeX, doorCenterY, d / 2 + zOffset);
      registerInteractive(hingeG, {
        kind: 'hinge',
        // sedikit kurang dari 90 derajat agar ujung pintu tidak menembus pintu sebelahnya yang tertutup
        amount: isLeftHinge ? -Math.PI * 0.47 : Math.PI * 0.47,
      });
      g.add(hingeG);
    }
  }

  // Laci bawah lemari interaktif
  if (opts.laci) {
    const dw = (w - 0.08) / 2;
    const drawerD = Math.max(0.24, d - 0.12);
    [-1, 1].forEach((side) => {
      const dx = side * (dw / 2);
      const drawer = makeDrawerBox({
        w: dw - 0.02,
        h: drawerH - 0.03,
        d: drawerD,
        frontMat: isCarved ? mats.carvedBorder : mats.dark,
        mats,
      });
      drawer.position.set(dx, plinth + drawerH / 2, d / 2 + 0.012);
      registerInteractive(drawer, { kind: 'slideZ', amount: Math.min(0.32, drawerD * 0.72) });
      g.add(drawer);
    });
  }

  return g;
}

function makeVanityUnit({ w = 0.9, d = 0.46, isCarved = false, mats }) {
  const g = new THREE.Group();
  const tableH = 0.74;
  g.add(
    makeTableMesh({
      w,
      h: tableH,
      d,
      opts: { laci: '2 Laci', ukiran: isCarved ? 'Ukiran Jepara' : 'Polos' },
      mats,
    }),
  );
  const mirror = makeMirrorUnit({
    w: 0.52,
    h: 0.7,
    bentuk: 'Oval',
    ukiran: isCarved ? 'Ukiran Jepara' : 'Polos Minimalis',
    led: false,
    mats,
  });
  mirror.position.set(0, tableH + 0.38, -d / 2 + 0.05);
  g.add(mirror);
  return g;
}

function makeMimbarMesh({ w = 1.1, d = 0.95, h = 1.4, opts = {}, mats }) {
  const g = new THREE.Group();
  const isPodium = opts.model === 'Podium Pidato';
  const isCarved = opts.gaya === 'Ukiran Jepara';
  const hasStep = opts.pijakan !== false && !isPodium;
  const stepH = hasStep ? 0.14 : 0;

  if (hasStep) {
    const step = new THREE.Mesh(rBox(w + 0.08, stepH, d * 0.64, 0.014), mats.dark);
    step.position.set(0, stepH / 2, -d * 0.24);
    step.castShadow = true;
    step.receiveShadow = true;
    g.add(step);
  }

  const base = new THREE.Mesh(rBox(w + 0.1, 0.1, d * 0.56, 0.014), mats.dark);
  base.position.set(0, 0.05, d * 0.18);
  base.castShadow = true;
  g.add(base);

  const bodyH = h - 0.18;
  const bodyW = isPodium ? w * 0.72 : w * 0.86;
  const body = new THREE.Mesh(rBox(bodyW, bodyH, d * 0.44, 0.016), mats.wood);
  body.position.set(0, 0.1 + bodyH / 2, d * 0.18);
  body.castShadow = true;
  g.add(body);

  [-1, 1].forEach((side) => {
    const col = new THREE.Mesh(rBox(0.09, bodyH, 0.09, 0.014), mats.dark);
    col.position.set(side * (bodyW / 2 + 0.02), 0.1 + bodyH / 2, d * 0.36);
    col.castShadow = true;
    g.add(col);
  });

  const frontPanel = new THREE.Mesh(
    rBox(bodyW * 0.78, bodyH * 0.74, 0.022, 0.007),
    isCarved ? mats.carvedPanel : mats.dark,
  );
  frontPanel.position.set(0, 0.1 + bodyH * 0.5, d * 0.41);
  g.add(frontPanel);

  if (isCarved) {
    const crest = createJeparaCrestMesh(w * 0.82, 0.14, 0.035, mats);
    crest.position.set(0, h - 0.06, d * 0.41);
    g.add(crest);
  }

  const lectern = new THREE.Mesh(rBox(w + 0.06, 0.05, d * 0.58, 0.014), mats.wood);
  lectern.position.set(0, h - 0.04, d * 0.18);
  lectern.rotation.x = -0.18;
  lectern.castShadow = true;
  g.add(lectern);

  const micStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), mats.mic);
  micStem.position.set(w * 0.22, h + 0.07, d * 0.12);
  micStem.rotation.x = -0.35;
  g.add(micStem);

  return { mesh: g, stepH };
}

/* ================================================================== */
/* BUILDER UTAMA SCENE 3D                                             */
/* ================================================================== */
function buildSceneContent({ type, dims = {}, opts = {}, mats }) {
  const group = new THREE.Group();
  let sitSpot = null;
  let standSpot = { x: 1.0, y: 0, z: 0.15, rotY: 0 };

  if (type === 'kursi') {
    const w = (Number(dims.w) || 54) / 100;
    // tinggi dudukan memanjangkan kaki; tinggi sandaran meninggikan sandaran di atas dudukan
    const { sh, total } = chairHeights(dims);
    const d = 0.5;
    const { mesh, seatSurfaceY } = makeChairMesh({ w, h: total / 100, d, seatH: sh / 100, opts, mats });
    group.add(mesh);
    sitSpot = { x: 0, z: -0.06, seatY: seatSurfaceY, rotY: 0 };
    standSpot = { x: w / 2 + 0.44, y: 0, z: 0.06, rotY: 0 };
  } else if (type === 'sofa') {
    const w = (Number(dims.w) || 175) / 100;
    const { sh, total } = chairHeights(dims, 90);
    const d = (Number(dims.d) || 78) / 100;
    const { mesh, seatSurfaceY } = makeSofaMesh({ w, h: total / 100, d, seatH: sh / 100, opts, mats });
    group.add(mesh);
    sitSpot = { x: 0, z: 0.04, seatY: seatSurfaceY, rotY: 0 };
    standSpot = { x: w / 2 + 0.48, y: 0, z: 0.12, rotY: 0 };
  } else if (type === 'meja') {
    const w = (Number(dims.w) || 150) / 100;
    const h = (Number(dims.h) || 75) / 100;
    const d = (Number(dims.d) || 80) / 100;
    group.add(makeTableMesh({ w, h, d, opts: effectiveTableOpts(opts), mats }));
    standSpot = { x: w / 2 + 0.48, y: 0, z: 0.1, rotY: 0 };
  } else if (type === 'cermin') {
    const w = (Number(dims.w) || 72) / 100;
    const h = (Number(dims.h) || 165) / 100;
    const isStanding = opts.pemasangan === 'Berdiri (Standing)';
    const isVanity = opts.pemasangan === 'Meja Rias';

    if (isStanding) {
      const mirrorUnit = makeMirrorUnit({
        w,
        h,
        bentuk: opts.bentuk || 'Lengkung (Arch)',
        ukiran: opts.ukiran || 'Ukiran Jepara',
        led: Boolean(opts.led),
        mats,
      });

      // Kemiringan konsisten: tepi bawah cermin selalu tepat menapak di lantai y = 0
      const tilt = 0.12;
      const cy = (h / 2) * Math.cos(tilt) + 0.032 * Math.sin(tilt);
      mirrorUnit.position.set(0, cy, 0);
      mirrorUnit.rotation.x = -tilt;
      group.add(mirrorUnit);

      // Hitung titik engsel di punggung cermin agar penyangga selalu menempel pas di semua tinggi (60–200 cm)
      const hingeLocalY = h * 0.24;
      const hingeLocalZ = -0.032;
      const hingeY = cy + hingeLocalY * Math.cos(tilt) + hingeLocalZ * Math.sin(tilt);
      const hingeZ = -hingeLocalY * Math.sin(tilt) + hingeLocalZ * Math.cos(tilt);
      const footZ = hingeZ - Math.max(0.22, h * 0.24);
      const dy = hingeY;
      const dz = hingeZ - footZ;
      const legLen = Math.hypot(dy, dz);
      const legRotX = Math.atan2(dz, dy);

      [-1, 1].forEach((side) => {
        const leg = new THREE.Mesh(rBox(0.034, legLen, 0.034, 0.008), mats.dark);
        leg.position.set(side * (w * 0.34), hingeY / 2, (hingeZ + footZ) / 2);
        leg.rotation.x = legRotX;
        leg.castShadow = true;
        group.add(leg);
      });

      const tie = new THREE.Mesh(rBox(w * 0.68, 0.03, 0.03, 0.007), mats.dark);
      tie.position.set(0, hingeY * 0.28, footZ + dz * 0.28);
      group.add(tie);
    } else if (isVanity) {
      // w = lebar total meja rias, h = tinggi total lantai sampai puncak cermin
      const tableH = Math.min(0.75, Math.max(0.36, h * 0.5));
      const baseThick = 0.024;
      const mirrorH = Math.max(0.24, h - tableH - baseThick);
      const mirrorW = Math.max(0.28, Math.min(w - 0.1, w * 0.78));
      const tableD = 0.46;

      group.add(
        makeTableMesh({
          w,
          h: tableH,
          d: tableD,
          opts: { laci: '2 Laci', ukiran: opts.ukiran },
          mats,
        }),
      );

      const mirrorBase = new THREE.Mesh(rBox(mirrorW + 0.06, baseThick, 0.09, 0.007), mats.dark);
      mirrorBase.position.set(0, tableH + baseThick / 2, -tableD / 2 + 0.065);
      mirrorBase.castShadow = true;
      group.add(mirrorBase);

      const vanityMirror = makeMirrorUnit({
        w: mirrorW,
        h: mirrorH,
        bentuk: opts.bentuk || 'Lengkung (Arch)',
        ukiran: opts.ukiran || 'Ukiran Jepara',
        led: Boolean(opts.led),
        mats,
      });
      vanityMirror.position.set(0, tableH + baseThick + mirrorH / 2, -tableD / 2 + 0.065);
      group.add(vanityMirror);
    } else {
      const mirrorUnit = makeMirrorUnit({
        w,
        h,
        bentuk: opts.bentuk || 'Lengkung (Arch)',
        ukiran: opts.ukiran || 'Ukiran Jepara',
        led: Boolean(opts.led),
        mats,
      });

      const mirrorCenterY = Math.max(h / 2 + 0.25, 1.38);
      const wallH = Math.max(mirrorCenterY + h / 2 + 0.35, 2.15);
      const wall = new THREE.Mesh(rBox(w + 0.9, wallH, 0.035, 0.008), mats.wall);
      wall.position.set(0, wallH / 2, -0.07);
      wall.receiveShadow = true;
      // Disembunyikan: dinding showroom ditempatkan tepat di posisinya (tetap dihitung untuk bounding box).
      wall.visible = false;
      group.add(wall);

      mirrorUnit.position.set(0, mirrorCenterY, 0);
      group.add(mirrorUnit);
    }

    standSpot = { x: w / 2 + 0.46, y: 0, z: 0.22, rotY: -0.25 };
  } else if (type === 'lemari') {
    const w = (Number(dims.w) || 155) / 100;
    const h = (Number(dims.h) || 205) / 100;
    const d = (Number(dims.d) || 58) / 100;
    group.add(makeWardrobeMesh({ w, h, d, opts, mats }));
    standSpot = { x: w / 2 + 0.48, y: 0, z: 0.15, rotY: 0 };
  } else if (type === 'kamar' || type === 'set_kamar') {
    const { bw, headH, items, gap, totalWidth } = getKamarLayout(opts);
    const totalM = totalWidth / 100;
    const gapM = gap / 100;
    const wallZ = -1.04;
    const isCarved = opts.headboard === 'Ukiran Jepara';

    let cursorX = -totalM / 2;
    let bedCenterX = 0;
    let bedSeatY = 0.54;
    let bedFrontZ = 1.04;

    items.forEach((it) => {
      const unitW = it.w / 100;
      const cx = cursorX + unitW / 2;
      cursorX += unitW + gapM;

      if (it.k === 'rias') {
        const vanity = makeVanityUnit({ w: unitW, d: 0.46, isCarved, mats });
        vanity.position.set(cx, 0, wallZ + 0.23);
        group.add(vanity);
      } else if (it.k === 'nakas') {
        const nk = new THREE.Group();
        const nkH = 0.52;
        const body = new THREE.Mesh(rBox(unitW, nkH - 0.06, 0.42, 0.014), mats.wood);
        body.position.set(0, 0.06 + (nkH - 0.06) / 2, 0);
        body.castShadow = true;
        nk.add(body);

        const drawer = makeDrawerBox({
          w: unitW - 0.07,
          h: 0.16,
          d: 0.32,
          frontMat: isCarved ? mats.carvedBorder : mats.dark,
          mats,
        });
        drawer.position.set(0, 0.34, 0.215);
        registerInteractive(drawer, { kind: 'slideZ', amount: 0.22 });
        nk.add(drawer);

        nk.position.set(cx, 0, wallZ + 0.21);
        group.add(nk);
      } else if (it.k === 'lemari') {
        const ward = makeWardrobeMesh({
          w: unitW,
          h: 1.95,
          d: 0.56,
          opts: { pintu: '3', cermin: true, laci: true, ukiran: isCarved ? 'Ukiran Jepara' : 'Minimalis' },
          mats,
        });
        ward.position.set(cx, 0, wallZ + 0.28);
        group.add(ward);
      } else if (it.k === 'bed') {
        const bedM = bw / 100;
        const bedL = 2.08;
        const headHM = headH / 100;
        const frameH = 0.34;
        const mattH = 0.21;
        bedCenterX = cx;
        bedSeatY = frameH + mattH - 0.01;
        bedFrontZ = wallZ + bedL;

        const bedG = new THREE.Group();
        bedG.position.set(cx, 0, wallZ + bedL / 2);

        const frame = new THREE.Mesh(rBox(unitW, frameH, bedL, 0.018), mats.wood);
        frame.position.set(0, frameH / 2, 0);
        frame.castShadow = true;
        frame.receiveShadow = true;
        bedG.add(frame);

        if (opts.laciDipan) {
        const frontDw = (unitW - 0.2) / 2;
        [-1, 1].forEach((side) => {
          const dr = makeDrawerBox({
            w: frontDw - 0.03,
            h: 0.18,
            d: 0.45,
            frontMat: mats.dark,
            mats,
          });
          dr.position.set(side * (frontDw / 2), 0.17, bedL / 2 + 0.012);
          registerInteractive(dr, { kind: 'slideZ', amount: 0.36 });
          bedG.add(dr);
        });
        [-0.45, 0.45].forEach((sz) => {
          const sideDr = makeDrawerBox({
            w: 0.72,
            h: 0.18,
            d: 0.45,
            frontMat: mats.dark,
            mats,
          });
          sideDr.rotation.y = Math.PI / 2;
          sideDr.position.set(unitW / 2 + 0.012, 0.17, sz);
          registerInteractive(sideDr, { kind: 'slideX', amount: 0.36 });
          bedG.add(sideDr);
        });
      }

        const head = new THREE.Mesh(rBox(unitW + 0.04, headHM, 0.09, 0.02), mats.wood);
        head.position.set(0, headHM / 2, -bedL / 2 + 0.045);
        head.castShadow = true;
        bedG.add(head);

        if (opts.headboard === 'Busa Jok') {
          const pad = new THREE.Mesh(rBox(bedM - 0.06, headHM - 0.56, 0.08, 0.03, 3), mats.cushion);
          pad.position.set(0, frameH + 0.22 + (headHM - 0.56) / 2, -bedL / 2 + 0.1);
          bedG.add(pad);
        } else if (isCarved) {
          const crest = createJeparaCrestMesh(unitW * 0.85, 0.22, 0.045, mats);
          crest.position.set(0, headHM - 0.01, -bedL / 2 + 0.045);
          bedG.add(crest);

          const carvedStrip = new THREE.Mesh(
            rBox(bedM - 0.08, 0.24, 0.02, 0.006),
            mats.carvedBorder,
          );
          carvedStrip.position.set(0, headHM - 0.26, -bedL / 2 + 0.095);
          bedG.add(carvedStrip);
        }

        const matt = new THREE.Mesh(rBox(bedM, mattH, 1.96, 0.055, 3), mats.mattress);
        matt.position.set(0, frameH + mattH / 2, 0.02);
        matt.castShadow = true;
        matt.receiveShadow = true;
        bedG.add(matt);

        const blanket = new THREE.Mesh(rBox(bedM + 0.03, 0.05, 1.18, 0.022, 2), mats.blanket);
        blanket.position.set(0, frameH + mattH + 0.012, 0.42);
        blanket.castShadow = true;
        bedG.add(blanket);

        const pillowCount = bw <= 120 ? 1 : 2;
        for (let p = 0; p < pillowCount; p += 1) {
          const px = pillowCount === 1 ? 0 : (p === 0 ? -1 : 1) * (bedM * 0.24);
          const pillow = new THREE.Mesh(
            rBox(pillowCount === 1 ? bedM * 0.55 : bedM * 0.38, 0.13, 0.36, 0.05, 3),
            mats.mattress,
          );
          pillow.position.set(px, frameH + mattH + 0.06, -0.68);
          pillow.castShadow = true;
          bedG.add(pillow);
        }

        group.add(bedG);
      }
    });

    sitSpot = { x: bedCenterX, z: bedFrontZ - 0.18, seatY: bedSeatY, rotY: 0 };
    standSpot = { x: totalM / 2 + 0.52, y: 0, z: 0.25, rotY: 0 };
  } else if (type === 'mimbar') {
    const w = (Number(dims.w) || 110) / 100;
    const d = (Number(dims.d) || 95) / 100;
    const h = (Number(dims.h) || 140) / 100;
    const { mesh, stepH } = makeMimbarMesh({ w, d, h, opts, mats });
    group.add(mesh);
    standSpot = { x: 0, y: stepH, z: -d * 0.26, rotY: 0 };
  } else if (type === 'set_tamu') {
    const formasi = opts.formasi || '3-1-1 + Meja';
    const is211 = formasi.startsWith('2');
    const is321 = formasi.startsWith('3-2');
    const mainW = is211 ? 1.45 : 1.9;
    const sofaOpts = {
      dudukan: is211 ? '2 Dudukan' : '3 Dudukan',
      ukiran: opts.ukiran,
      bantalan: opts.bantalan,
      warnaKain: opts.warnaKain,
      armrest: true,
    };

    const mainSofa = makeSofaMesh({ w: mainW, h: 0.92, d: 0.78, opts: sofaOpts, mats });
    mainSofa.mesh.position.set(0, 0, -0.82);
    group.add(mainSofa.mesh);

    if (is321) {
      const leftSofa = makeSofaMesh({
        w: 1.38,
        h: 0.92,
        d: 0.76,
        opts: { ...sofaOpts, dudukan: '2 Dudukan' },
        mats,
      });
      leftSofa.mesh.position.set(-1.38, 0, 0.2);
      leftSofa.mesh.rotation.y = Math.PI / 2;
      group.add(leftSofa.mesh);
    } else {
      const leftChair = makeChairMesh({
        w: 0.68,
        h: 0.96,
        d: 0.64,
        opts: { sandaran: 'Panel Solid', ukiran: opts.ukiran, bantalan: opts.bantalan, warnaKain: opts.warnaKain, armrest: true },
        mats,
      });
      leftChair.mesh.position.set(-1.26, 0, 0.2);
      leftChair.mesh.rotation.y = Math.PI / 2;
      group.add(leftChair.mesh);
    }

    const rightChair = makeChairMesh({
      w: 0.68,
      h: 0.96,
      d: 0.64,
      opts: { sandaran: 'Panel Solid', ukiran: opts.ukiran, bantalan: opts.bantalan, warnaKain: opts.warnaKain, armrest: true },
      mats,
    });
    rightChair.mesh.position.set(1.26, 0, 0.2);
    rightChair.mesh.rotation.y = -Math.PI / 2;
    group.add(rightChair.mesh);

    const coffeeTable = makeTableMesh({
      w: 1.1,
      h: 0.45,
      d: 0.6,
      opts: { kaki: opts.ukiran === 'Ukiran Jepara' ? 'Ukir Klasik' : 'Minimalis Kotak', ukiran: opts.ukiran, rakBawah: true },
      mats,
    });
    coffeeTable.position.set(0, 0, 0.26);
    group.add(coffeeTable);

    sitSpot = { x: 0, z: -0.78, seatY: mainSofa.seatSurfaceY, rotY: 0 };
    standSpot = { x: 1.88, y: 0, z: 0.35, rotY: 0 };
  } else if (type === 'set_makan') {
    const count = Number(opts.jumlahKursi || 6);
    const tblW = count >= 8 ? 2.2 : count >= 6 ? 1.8 : 1.35;
    const tblD = 0.9;
    const tblH = 0.76;

    group.add(
      makeTableMesh({
        w: tblW,
        h: tblH,
        d: tblD,
        opts: { kaki: opts.ukiran === 'Ukiran Jepara' ? 'Ukir Klasik' : 'Minimalis Kotak', ukiran: opts.ukiran },
        mats,
      }),
    );

    const chairOpts = {
      sandaran: opts.ukiran === 'Ukiran Jepara' ? 'Panel Solid' : 'Jeruji',
      ukiran: opts.ukiran,
      bantalan: opts.bantalan,
      warnaKain: opts.warnaKain,
      armrest: false,
    };

    const perSide = count >= 8 ? 3 : 2;
    let firstSeatY = 0.51;
    let firstPos = { x: 0, z: -tblD / 2 - 0.34 };

    for (let i = 0; i < perSide; i += 1) {
      const cx = -tblW / 2 + ((i + 0.5) * tblW) / perSide;
      const backCh = makeChairMesh({ w: 0.46, h: 0.94, d: 0.46, opts: chairOpts, mats });
      backCh.mesh.position.set(cx, 0, -tblD / 2 - 0.28);
      group.add(backCh.mesh);
      if (i === 0) {
        firstSeatY = backCh.seatSurfaceY;
        firstPos = { x: cx, z: -tblD / 2 - 0.35 };
      }

      const frontCh = makeChairMesh({ w: 0.46, h: 0.94, d: 0.46, opts: chairOpts, mats });
      frontCh.mesh.position.set(cx, 0, tblD / 2 + 0.28);
      frontCh.mesh.rotation.y = Math.PI;
      group.add(frontCh.mesh);
    }

    if (count >= 6) {
      [-1, 1].forEach((side) => {
        const endCh = makeChairMesh({ w: 0.46, h: 0.94, d: 0.46, opts: chairOpts, mats });
        endCh.mesh.position.set(side * (tblW / 2 + 0.28), 0, 0);
        endCh.mesh.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        group.add(endCh.mesh);
      });
    }

    sitSpot = { x: firstPos.x, z: firstPos.z, seatY: firstSeatY, rotY: 0 };
    standSpot = { x: tblW / 2 + 0.85, y: 0, z: 0.48, rotY: 0 };
  } else if (type === 'kitchen') {
    const w = (Number(dims.w) || 360) / 100;
    // Tanpa kabinet gantung, tinggi keseluruhan tidak dipakai: backsplash setinggi ±63 cm di atas meja.
    const h = opts.kabinetAtas ? (Number(dims.h) || 225) / 100 : 1.5;
    const d = (Number(dims.d) || 65) / 100;
    const baseH = 0.85;
    const upperH = 0.72;
    const isCarved = opts.gaya === 'Ukiran Jepara';
    const isClassic = opts.gaya === 'Klasik Profil' || isCarved;

    const splashTop = opts.kabinetAtas ? h - upperH : h - 0.02;
    const splashH = Math.max(0.2, splashTop - baseH);
    const splash = new THREE.Mesh(new THREE.BoxGeometry(w - 0.008, splashH, 0.024), mats.splash);
    splash.position.set(0, baseH + splashH / 2, -d / 2 + 0.016);
    group.add(splash);

    const doors = Math.max(3, Math.min(7, Math.round(w / 0.52)));
    const doorW = (w - 0.06) / doors;
    // Sayap L/U menutup ujung deret depan (sudut buta): pintu depan hanya di bentang di antara sayap.
    const wingSides = opts.bentuk === 'Huruf U' ? [-1, 1] : opts.bentuk === 'Sudut (L)' ? [1] : [];
    const frontX0 = -w / 2 + 0.03 + (wingSides.includes(-1) ? d : 0);
    const frontX1 = w / 2 - 0.03 - (wingSides.includes(1) ? d : 0);
    const frontDoors = Math.max(2, Math.round((frontX1 - frontX0) / 0.52));
    const frontDoorW = (frontX1 - frontX0) / frontDoors;

    // Bodi kabinet bawah berongga (ada rak ambalan & sekat)
    const baseCab = makeHollowCabinet({
      w,
      h: baseH - 0.04,
      d,
      shelves: 1,
      dividers: Math.max(1, doors - 1),
      mats,
    });
    baseCab.position.set(0, (baseH - 0.04) / 2, 0);
    group.add(baseCab);

    const counter = new THREE.Mesh(rBox(w + 0.04, 0.046, d + 0.04, 0.012), mats.marble);
    counter.position.set(0, baseH - 0.02, 0.01);
    counter.castShadow = true;
    group.add(counter);

    const stove = new THREE.Mesh(rBox(0.54, 0.024, 0.36, 0.008), mats.stove);
    stove.position.set(w * 0.22, baseH + 0.014, 0);
    group.add(stove);

    const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.22, 10), mats.faucet);
    faucet.position.set(-w * 0.25, baseH + 0.11, -d * 0.25);
    group.add(faucet);

    // Pintu kabinet bawah (engsel di sisi depan agar 100% bebas tabrakan)
    for (let i = 0; i < frontDoors; i += 1) {
      const dx = frontX0 + (i + 0.5) * frontDoorW;
      const leafW = frontDoorW - 0.016;
      const isLeftHinge = i < Math.ceil(frontDoors / 2);
      const hingeX = isLeftHinge ? dx - leafW / 2 : dx + leafW / 2;
      const offsetX = isLeftHinge ? leafW / 2 : -leafW / 2;

      const hingeG = new THREE.Group();
      hingeG.position.set(hingeX, (baseH - 0.05) / 2, d / 2 + 0.022);

      const bDoor = new THREE.Mesh(
        rBox(leafW, baseH - 0.12, 0.022, 0.006),
        isCarved ? mats.carvedPanel : isClassic ? mats.dark : mats.wood,
      );
      bDoor.position.set(offsetX, 0, -0.011);
      bDoor.castShadow = true;
      hingeG.add(bDoor);

      const hdl = new THREE.Mesh(rBox(0.1, 0.015, 0.02, 0.005), mats.gold);
      hdl.position.set(offsetX, (baseH - 0.05) / 2 - 0.14, 0.01);
      hingeG.add(hdl);

      registerInteractive(hingeG, {
        kind: 'hinge',
        amount: isLeftHinge ? -Math.PI * 0.46 : Math.PI * 0.46,
      });
      group.add(hingeG);
    }

    if (opts.kabinetAtas) {
      const uDepth = d * 0.56;
      // Bodi kabinet atas berongga (ada rak ambalan & sekat)
      const upper = makeHollowCabinet({
        w,
        h: upperH,
        d: uDepth,
        shelves: 1,
        dividers: Math.max(1, doors - 1),
        mats,
      });
      upper.position.set(0, h - upperH / 2, -d / 2 + uDepth / 2);
      group.add(upper);

      const midDoor = Math.floor(doors / 2);
      for (let i = 0; i < doors; i += 1) {
        const dx = -w / 2 + 0.03 + (i + 0.5) * doorW;
        const leafW = doorW - 0.016;
        const isGlass = i === midDoor;
        // Pintu kiri membuka ke kiri (-0.42 rad), pintu kanan membuka ke kanan (+0.42 rad) ke arah luar
        const isLeftHinge = i < midDoor;
        const hingeX = isLeftHinge ? dx - leafW / 2 : dx + leafW / 2;
        const offsetX = isLeftHinge ? leafW / 2 : -leafW / 2;

        const hingeG = new THREE.Group();
        hingeG.position.set(hingeX, h - upperH / 2, -d / 2 + uDepth + 0.022);

        const uDoor = new THREE.Mesh(
          rBox(leafW, upperH - 0.06, 0.022, 0.006),
          isGlass ? mats.mirror : isCarved ? mats.carvedPanel : mats.wood,
        );
        uDoor.position.set(offsetX, 0, -0.011);
        uDoor.castShadow = true;
        hingeG.add(uDoor);

        if (!isGlass && isClassic && !isCarved) {
          const trim = new THREE.Mesh(rBox(leafW - 0.06, upperH - 0.14, 0.01, 0.004), mats.dark);
          trim.position.set(offsetX, 0, 0.004);
          hingeG.add(trim);
        }

        const uHdl = new THREE.Mesh(rBox(0.1, 0.015, 0.02, 0.005), mats.gold);
        uHdl.position.set(offsetX, -(upperH - 0.06) / 2 + 0.07, 0.01);
        hingeG.add(uHdl);

        registerInteractive(hingeG, {
          kind: 'hinge',
          amount: isLeftHinge ? -Math.PI * 0.42 : Math.PI * 0.42,
        });
        group.add(hingeG);
      }

      if (isCarved) {
        const crest = createJeparaCrestMesh(w * 0.58, 0.15, 0.035, mats);
        crest.position.set(0, h - 0.005, -d / 2 + uDepth);
        group.add(crest);
      }
    }

    

    if (wingSides.length) {
      const wingL = Math.min(1.4, w * 0.48);
      wingSides.forEach((side) => {
        const wx = side * (w / 2 - d / 2);
        // Kabinet sayap berongga, muka pintunya menghadap ke dalam dapur.
        const wing = makeHollowCabinet({ w: wingL, h: baseH - 0.04, d, shelves: 1, dividers: 1, mats });
        wing.rotation.y = -side * (Math.PI / 2);
        wing.position.set(wx, (baseH - 0.04) / 2, d / 2 + wingL / 2);
        group.add(wing);

        // Pintu sayap: bisa diklik buka/tutup, berayun ke arah dalam dapur.
        const wingDoors = Math.max(1, Math.round(wingL / 0.5));
        const wingDoorW = (wingL - 0.04) / wingDoors;
        const faceX = wx - side * (d / 2 + 0.022);
        for (let i = 0; i < wingDoors; i += 1) {
          const z0 = d / 2 + 0.02 + i * wingDoorW;
          const leafW = wingDoorW - 0.016;
          const hingeAtStart = i % 2 === 0;
          const hingeG = new THREE.Group();
          hingeG.position.set(faceX, (baseH - 0.05) / 2, hingeAtStart ? z0 + 0.008 : z0 + wingDoorW - 0.008);
          const offsetZ = hingeAtStart ? leafW / 2 : -leafW / 2;
          const leaf = new THREE.Mesh(
            rBox(0.022, baseH - 0.12, leafW, 0.006),
            isCarved ? mats.carvedPanel : isClassic ? mats.dark : mats.wood,
          );
          leaf.position.set(side * 0.011, 0, offsetZ);
          leaf.castShadow = true;
          hingeG.add(leaf);
          const hdl = new THREE.Mesh(rBox(0.02, 0.015, 0.1, 0.005), mats.gold);
          hdl.position.set(-side * 0.01, (baseH - 0.05) / 2 - 0.14, offsetZ);
          hingeG.add(hdl);
          registerInteractive(hingeG, {
            kind: 'hinge',
            amount: (hingeAtStart ? -side : side) * Math.PI * 0.46,
          });
          group.add(hingeG);
        }

        const wingTopLen = Math.max(0.2, wingL - 0.01);
        const wingTop = new THREE.Mesh(rBox(d + 0.04, 0.046, wingTopLen, 0.012), mats.marble);
        wingTop.position.set(wx, baseH - 0.02, d / 2 + 0.03 + wingTopLen / 2);
        group.add(wingTop);
      });
    }

    if (opts.minibar) {
      const barW = Math.min(w * 0.58, 1.6);
      const bar = new THREE.Mesh(
        rBox(barW, 0.92, 0.5, 0.014),
        isCarved ? mats.carvedBorder : mats.wood,
      );
      bar.position.set(-w * 0.1, 0.46, d + 0.85);
      bar.castShadow = true;
      group.add(bar);

      const barTop = new THREE.Mesh(rBox(barW + 0.08, 0.05, 0.58, 0.014), mats.marble);
      barTop.position.set(-w * 0.1, 0.94, d + 0.85);
      group.add(barTop);
    }

    standSpot = { x: w / 2 + 0.52, y: 0, z: 0.45, rotY: 0 };
  } else if (type === 'buffet') {
    const w = (Number(dims.w) || 180) / 100;
    const h = (Number(dims.h) || 68) / 100;
    const d = (Number(dims.d) || 45) / 100;
    const isBackdrop = opts.model === 'Backdrop TV + Rak';
    const isCarved = opts.ukiran === 'Ukiran Jepara';
    const credH = isBackdrop ? 0.58 : Math.min(0.85, h);
    const cols = Math.max(3, Math.min(5, Math.round(w / 0.5)));

    // Bodi buffet berongga (ada rak ambalan & sekat)
    const cred = makeHollowCabinet({
      w,
      h: credH - 0.08,
      d,
      shelves: 1,
      dividers: Math.max(1, cols - 1),
      mats,
    });
    cred.position.set(0, 0.08 + (credH - 0.08) / 2, 0);
    group.add(cred);

    // Papan atas buffet agar permukaannya mulus
    const credTop = new THREE.Mesh(rBox(w + 0.01, 0.028, d + 0.01, 0.01), mats.wood);
    credTop.position.set(0, credH - 0.014, 0);
    credTop.castShadow = true;
    credTop.receiveShadow = true;
    group.add(credTop);

    [-w / 2 + 0.06, w / 2 - 0.06].forEach((lx) => {
      const foot = new THREE.Mesh(rBox(0.08, 0.08, d - 0.06, 0.01), mats.dark);
      foot.position.set(lx, 0.04, 0);
      group.add(foot);
    });

    const cw = (w - 0.08) / cols;
    for (let i = 0; i < cols; i += 1) {
      const dx = -w / 2 + 0.04 + (i + 0.5) * cw;
      const leafW = cw - 0.018;
      const isLeftHinge = i % 2 === 0;
      const hingeX = isLeftHinge ? dx - leafW / 2 : dx + leafW / 2;
      const offsetX = isLeftHinge ? leafW / 2 : -leafW / 2;
      const doorCenterY = 0.08 + (credH - 0.08) / 2;

      const hingeG = new THREE.Group();
      hingeG.position.set(hingeX, doorCenterY, d / 2 + 0.022);

      const door = new THREE.Mesh(
        rBox(leafW, credH - 0.16, 0.022, 0.006),
        isCarved ? mats.carvedPanel : mats.dark,
      );
      door.position.set(offsetX, 0, -0.011);
      door.castShadow = true;
      hingeG.add(door);

      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), mats.gold);
      knob.position.set(offsetX, credH - 0.12 - doorCenterY, 0.012);
      hingeG.add(knob);

      registerInteractive(hingeG, {
        kind: 'hinge',
        amount: isLeftHinge ? -Math.PI * 0.46 : Math.PI * 0.46,
      });
      group.add(hingeG);
    }

    if (isBackdrop) {
      const panelH = Math.max(1.6, h);
      const back = new THREE.Mesh(rBox(w, panelH, 0.045, 0.01), mats.wood);
      back.position.set(0, panelH / 2, -d / 2 - 0.026);
      back.castShadow = true;
      group.add(back);

      const slatCount = 14;
      for (let i = 0; i < slatCount; i += 1) {
        const sx = -w / 2 + 0.06 + (i * (w - 0.12)) / (slatCount - 1);
        const slat = new THREE.Mesh(rBox(0.025, panelH - 0.08, 0.018, 0.006), mats.dark);
        slat.position.set(sx, panelH / 2, -d / 2 + 0.006);
        group.add(slat);
      }

      const tv = new THREE.Mesh(rBox(w * 0.54, panelH * 0.36, 0.04, 0.01), mats.tv);
      tv.position.set(0, credH + panelH * 0.3, -d / 2 + 0.038);
      group.add(tv);
    }

    if (opts.rakPajang) {
      const rackH = isBackdrop ? Math.max(1.6, h) : Math.max(1.45, credH + 0.85);
      const rackW = 0.42;
      const rx = w / 2 + rackW / 2 + 0.02;
      const rackBack = new THREE.Mesh(rBox(rackW, rackH, 0.03, 0.008), mats.dark);
      rackBack.position.set(rx, rackH / 2, -d / 2 + 0.02);
      group.add(rackBack);

      [-1, 1].forEach((side) => {
        const post = new THREE.Mesh(rBox(0.035, rackH, d * 0.85, 0.008), mats.wood);
        post.position.set(rx + side * (rackW / 2 - 0.02), rackH / 2, 0);
        post.castShadow = true;
        group.add(post);
      });
      for (let s = 0; s < 5; s += 1) {
        const shelf = new THREE.Mesh(rBox(rackW - 0.04, 0.03, d * 0.82, 0.007), mats.wood);
        shelf.position.set(rx, 0.1 + (s * (rackH - 0.16)) / 4, 0);
        group.add(shelf);
      }
    }

    standSpot = { x: w / 2 + (opts.rakPajang ? 0.95 : 0.52), y: 0, z: 0.15, rotY: 0 };
  } else if (type === 'partisi') {
    const w = (Number(dims.w) || 160) / 100;
    const h = (Number(dims.h) || 225) / 100;
    const isCarved = opts.ukiran === 'Ukiran Jepara';

    if (opts.model === 'Partisi Penyekat') {
      const slats = Math.max(6, Math.min(18, Math.round(w / 0.14)));
      for (let i = 0; i < slats; i += 1) {
        const sx = -w / 2 + 0.05 + (i * (w - 0.1)) / (slats - 1);
        const slat = new THREE.Mesh(rBox(0.045, h, 0.09, 0.01), mats.wood);
        slat.position.set(sx, h / 2, 0);
        slat.castShadow = true;
        group.add(slat);
      }
      const topBar = new THREE.Mesh(
        rBox(w + 0.04, 0.09, 0.11, 0.014),
        isCarved ? mats.carvedBorder : mats.dark,
      );
      topBar.position.set(0, h - 0.045, 0);
      group.add(topBar);
      const botBar = new THREE.Mesh(rBox(w + 0.04, 0.07, 0.11, 0.012), mats.dark);
      botBar.position.set(0, 0.035, 0);
      group.add(botBar);

      if (opts.kisi) {
        [0.36, 0.64].forEach((ratio) => {
          const shelf = new THREE.Mesh(rBox(w * 0.62, 0.045, 0.22, 0.01), mats.wood);
          shelf.position.set(0, h * ratio, 0.04);
          shelf.castShadow = true;
          group.add(shelf);
        });
      }
    } else {
      const leaves = opts.model === 'Pintu 2 Daun' ? 2 : 1;
      const kusenT = 0.06;

      // Kusen berongga (tiang kiri, tiang kanan, ambang atas) agar tembus pandang saat pintu dibuka
      [-1, 1].forEach((side) => {
        const post = new THREE.Mesh(rBox(kusenT, h, 0.11, 0.012), mats.dark);
        post.position.set(side * (w / 2 - kusenT / 2), h / 2, 0);
        post.castShadow = true;
        group.add(post);
      });
      const header = new THREE.Mesh(rBox(w, kusenT, 0.11, 0.012), mats.dark);
      header.position.set(0, h - kusenT / 2, 0);
      header.castShadow = true;
      group.add(header);

      // Lis penahan di sisi luar kusen (tiang, ambang atas, ambang bawah) menutup celah daun pintu,
      // jadi halaman di luar tidak terlihat sebagai garis saat pintu tertutup. Daun membuka ke dalam ruangan.
      const stopZ = -0.026;
      const stopD = 0.036;
      const innerW = w - kusenT * 2;
      [
        [-(w / 2 - kusenT - 0.0125), (h - kusenT) / 2, 0.025, h - kusenT],
        [w / 2 - kusenT - 0.0125, (h - kusenT) / 2, 0.025, h - kusenT],
        [0, h - kusenT - 0.0125, innerW, 0.025],
        [0, 0.0125, innerW, 0.025],
      ].forEach(([x, y, sw, sh]) => {
        const stop = new THREE.Mesh(rBox(sw, sh, stopD, 0.004), mats.dark);
        stop.position.set(x, y, stopZ);
        group.add(stop);
      });

      const leafW = (w - kusenT * 2) / leaves;
      const leafH = h - kusenT - 0.02;
      for (let i = 0; i < leaves; i += 1) {
        const dx = -w / 2 + kusenT + (i + 0.5) * leafW;
        const isLeftHinge = leaves === 1 ? true : i === 0;
        const hingeX = isLeftHinge ? dx - leafW / 2 : dx + leafW / 2;
        const offsetX = isLeftHinge ? leafW / 2 : -leafW / 2;

        const hingeG = new THREE.Group();
        hingeG.position.set(hingeX, leafH / 2 + 0.01, 0.02);

        const leaf = new THREE.Mesh(rBox(leafW - 0.016, leafH, 0.05, 0.01), mats.wood);
        leaf.position.set(offsetX, 0, 0);
        leaf.castShadow = true;
        hingeG.add(leaf);

        const topPanel = new THREE.Mesh(
          rBox(leafW - 0.14, h * 0.42, 0.02, 0.006),
          isCarved ? mats.carvedPanel : mats.dark,
        );
        topPanel.position.set(offsetX, h * 0.66 - (leafH / 2 + 0.01), 0.025);
        hingeG.add(topPanel);

        const botPanel = new THREE.Mesh(
          rBox(leafW - 0.14, h * 0.28, 0.02, 0.006),
          isCarved ? mats.carvedPanel : mats.dark,
        );
        botPanel.position.set(offsetX, h * 0.24 - (leafH / 2 + 0.01), 0.025);
        hingeG.add(botPanel);

        // Sisi luar daun memakai motif & gagang yang sama dengan sisi dalam.
        [topPanel, botPanel].forEach((panel) => {
          const back = panel.clone();
          back.position.z = -0.025;
          back.rotation.y = Math.PI;
          hingeG.add(back);
        });

        const handle = new THREE.Mesh(rBox(0.02, 0.18, 0.03, 0.007), mats.gold);
        handle.position.set(
          offsetX + (isLeftHinge ? leafW * 0.38 : -leafW * 0.38),
          h * 0.48 - (leafH / 2 + 0.01),
          0.04,
        );
        hingeG.add(handle);
        const backHandle = handle.clone();
        backHandle.position.z = -0.04;
        hingeG.add(backHandle);
        if (leaves === 2 && !isLeftHinge) {
          // Lis tengah di sisi luar daun kanan menutup celah antar-daun dan ikut berayun bersama daun.
          const astragal = new THREE.Mesh(rBox(0.04, leafH, 0.012, 0.003), mats.dark);
          astragal.position.set(offsetX * 2, 0, -0.031);
          hingeG.add(astragal);
        }

        registerInteractive(hingeG, {
          kind: 'hinge',
          amount: isLeftHinge ? -Math.PI * 0.52 : Math.PI * 0.52,
        });
        group.add(hingeG);
      }

      if (isCarved) {
        const crest = createJeparaCrestMesh(w * 0.85, 0.2, 0.05, mats);
        crest.position.set(0, h - 0.01, 0.03);
        group.add(crest);
      }
    }

    standSpot = { x: w / 2 + 0.48, y: 0, z: 0.18, rotY: 0 };
  } else {
    const kind = detectLainnyaKind(opts.jenisBebas);
    const w = (Number(dims.w) || 180) / 100;
    const d = (Number(dims.d) || 68) / 100;
    const h = (Number(dims.h) || 110) / 100;
    const isCarved = opts.gaya === 'Ukiran Jepara';

    if (kind === 'kursi') {
   const chW = Math.min(1.6, Math.max(0.44, w));
   const chH = Math.min(1.3, Math.max(0.75, h));
   const chD = Math.min(0.9, Math.max(0.45, d));
   const chOpts = {
     sandaran: isCarved ? 'Panel Solid' : 'Jeruji',
     ukiran: isCarved ? 'Ukiran Jepara' : 'Polos',
     bantalan: 'Pakai Jok',
     warnaKain: opts.warnaKain || 'krem',
     armrest: chW >= 0.58,
   };
   const { mesh, seatSurfaceY } =
     chW >= 1.15
       ? makeSofaMesh({ w: chW, h: chH, d: chD, opts: { ...chOpts, dudukan: '2 Dudukan' }, mats })
       : makeChairMesh({ w: chW, h: chH, d: chD, opts: chOpts, mats });
   group.add(mesh);
   sitSpot = { x: 0, z: -0.05, seatY: seatSurfaceY, rotY: 0 };
   standSpot = { x: chW / 2 + 0.45, y: 0, z: 0.08, rotY: 0 };
 } else if (kind === 'mimbar') {
      const { mesh, stepH } = makeMimbarMesh({ w, d, h, opts, mats });
      group.add(mesh);
      standSpot = { x: 0, y: stepH, z: -d * 0.26, rotY: 0 };
    } else if (kind === 'gazebo') {
      const deckTopY = 0.45;
      const deckThick = 0.12;
      // h = tinggi total sampai puncak atap. Sisakan minimal 0,9 m untuk atap agar atap tidak terbalik
      // (dulu tinggi kecil membuat atap terbalik & tampak hitam).
      const eaveY = Math.min(Math.max(deckTopY + 1.55, h * 0.62), Math.max(deckTopY + 1.2, h - 0.9));

      const deck = new THREE.Mesh(rBox(w, deckThick, d, 0.018), mats.wood);
      deck.position.set(0, deckTopY - deckThick / 2, 0);
      deck.castShadow = true;
      deck.receiveShadow = true;
      group.add(deck);

      const underFrame = new THREE.Mesh(rBox(w - 0.12, 0.09, d - 0.12, 0.012), mats.dark);
      underFrame.position.set(0, deckTopY - deckThick - 0.045, 0);
      group.add(underFrame);

      [
        [-w / 2 + 0.1, -d / 2 + 0.1],
        [w / 2 - 0.1, -d / 2 + 0.1],
        [-w / 2 + 0.1, d / 2 - 0.1],
        [w / 2 - 0.1, d / 2 - 0.1],
      ].forEach(([px, pz]) => {
        const stone = new THREE.Mesh(rBox(0.2, 0.14, 0.2, 0.018), mats.stone);
        stone.position.set(px, 0.07, pz);
        group.add(stone);

        const post = new THREE.Mesh(rBox(0.11, eaveY - 0.1, 0.11, 0.016), mats.wood);
        post.position.set(px, 0.1 + (eaveY - 0.1) / 2, pz);
        post.castShadow = true;
        group.add(post);
      });

      const railTopY = deckTopY + 0.48;
      const addRailingRun = (x1, z1, x2, z2) => {
        const len = Math.hypot(x2 - x1, z2 - z1);
        const angle = Math.atan2(x2 - x1, z2 - z1);
        const runG = new THREE.Group();
        runG.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
        runG.rotation.y = angle;

        const topRail = new THREE.Mesh(rBox(0.056, 0.056, len, 0.012), mats.wood);
        topRail.position.set(0, railTopY, 0);
        topRail.castShadow = true;
        runG.add(topRail);

        const botRail = new THREE.Mesh(rBox(0.045, 0.045, len, 0.01), mats.dark);
        botRail.position.set(0, deckTopY + 0.06, 0);
        runG.add(botRail);

        const balCount = Math.max(4, Math.round(len / 0.18));
        for (let i = 1; i < balCount; i += 1) {
          const bz = -len / 2 + (i * len) / balCount;
          const bal = new THREE.Mesh(rBox(0.032, 0.42, 0.032, 0.008), mats.dark);
          bal.position.set(0, deckTopY + 0.27, bz);
          bal.castShadow = true;
          runG.add(bal);
        }
        group.add(runG);
      };

      addRailingRun(-w / 2 + 0.1, -d / 2 + 0.1, w / 2 - 0.1, -d / 2 + 0.1);
      addRailingRun(-w / 2 + 0.1, -d / 2 + 0.1, -w / 2 + 0.1, d / 2 - 0.1);
      addRailingRun(w / 2 - 0.1, -d / 2 + 0.1, w / 2 - 0.1, d / 2 - 0.1);

      const stairX = w * 0.24;
      const stairW = Math.min(0.66, w * 0.34);
      const step1 = new THREE.Mesh(rBox(stairW, 0.15, 0.24, 0.014), mats.dark);
      step1.position.set(stairX, 0.075, d / 2 + 0.32);
      step1.castShadow = true;
      group.add(step1);

      const step2 = new THREE.Mesh(rBox(stairW, 0.3, 0.24, 0.014), mats.wood);
      step2.position.set(stairX, 0.15, d / 2 + 0.12);
      step2.castShadow = true;
      group.add(step2);

      const fasciaH = isCarved ? 0.18 : 0.12;
      const fasciaMat = isCarved ? mats.carvedBorder : mats.dark;
      const frontFascia = new THREE.Mesh(rBox(w + 0.06, fasciaH, 0.05, 0.008), fasciaMat);
      frontFascia.position.set(0, eaveY - fasciaH / 2, d / 2 - 0.06);
      group.add(frontFascia);
      const backFascia = frontFascia.clone();
      backFascia.position.z = -d / 2 + 0.06;
      group.add(backFascia);

      [-1, 1].forEach((side) => {
        const sideFascia = new THREE.Mesh(rBox(0.05, fasciaH, d + 0.06, 0.008), fasciaMat);
        sideFascia.position.set(side * (w / 2 - 0.06), eaveY - fasciaH / 2, 0);
        group.add(sideFascia);
      });

      const roofRise = Math.max(0.9, h - eaveY);
      const lowerRoofH = roofRise * 0.56;
      const topRoofH = roofRise * 0.48;
      const span = Math.max(w, d);
      // Atap mengikuti denah persegi panjang (diskalakan per sumbu), bukan selalu bujur sangkar.
      const roofG = new THREE.Group();
      roofG.scale.set(w / span, 1, d / span);
      group.add(roofG);
      const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(span * 0.84, lowerRoofH, 4), mats.roof);
      lowerRoof.rotation.y = Math.PI / 4;
      lowerRoof.position.set(0, eaveY + lowerRoofH * 0.44, 0);
      lowerRoof.castShadow = true;
      roofG.add(lowerRoof);

      const topRoof = new THREE.Mesh(new THREE.ConeGeometry(span * 0.44, topRoofH, 4), mats.roof);
      topRoof.rotation.y = Math.PI / 4;
      topRoof.position.set(0, eaveY + lowerRoofH * 0.72 + topRoofH * 0.42, 0);
      topRoof.castShadow = true;
      roofG.add(topRoof);

      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 10), mats.gold);
      finial.position.set(0, eaveY + lowerRoofH * 0.72 + topRoofH * 0.92, 0);
      group.add(finial);

      sitSpot = { x: -w * 0.2, z: d / 2 - 0.18, seatY: deckTopY, rotY: 0 };
      standSpot = { x: w / 2 + 0.6, y: 0, z: d * 0.35, rotY: 0 };
    } else if (kind === 'kasir') {
      const body = new THREE.Mesh(
        rBox(w, h - 0.06, d, 0.014),
        isCarved ? mats.carvedBorder : mats.wood,
      );
      body.position.set(0, (h - 0.06) / 2, 0);
      body.castShadow = true;
      group.add(body);

      if (!isCarved) {
        const slats = Math.max(8, Math.round(w / 0.12));
        for (let i = 0; i < slats; i += 1) {
          const sx = -w / 2 + 0.04 + (i * (w - 0.08)) / (slats - 1);
          const slat = new THREE.Mesh(rBox(0.025, h - 0.12, 0.02, 0.006), mats.dark);
          slat.position.set(sx, (h - 0.06) / 2, d / 2 + 0.01);
          group.add(slat);
        }
      }

      const top = new THREE.Mesh(rBox(w + 0.08, 0.06, d + 0.1, 0.015), mats.marble);
      top.position.set(0, h - 0.03, 0.02);
      group.add(top);

      const monitor = new THREE.Mesh(rBox(0.32, 0.22, 0.028, 0.008), mats.tv);
      monitor.position.set(w * 0.22, h + 0.16, 0);
      group.add(monitor);

      standSpot = { x: -w * 0.15, y: 0, z: -d / 2 - 0.36, rotY: 0 };
    } else if (kind === 'rak') {
      const back = new THREE.Mesh(rBox(w, h, 0.03, 0.008), mats.dark);
      back.position.set(0, h / 2, -d / 2 + 0.015);
      group.add(back);
      [-1, 1].forEach((side) => {
        const wall = new THREE.Mesh(rBox(0.04, h, d, 0.01), mats.wood);
        wall.position.set(side * (w / 2 - 0.02), h / 2, 0);
        wall.castShadow = true;
        group.add(wall);
      });
      const cabH = h * 0.26;
      const cab = new THREE.Mesh(
        rBox(w - 0.06, cabH, d - 0.02, 0.01),
        isCarved ? mats.carvedBorder : mats.wood,
      );
      cab.position.set(0, cabH / 2, 0);
      group.add(cab);

      if (isCarved) {
        const crest = createJeparaCrestMesh(w * 0.85, 0.16, 0.04, mats);
        crest.position.set(0, h - 0.01, d / 2 - 0.02);
        group.add(crest);
      }

      const bookColors = [0x8c3b2b, 0x3e5c48, 0xb8893a, 0x4a5b73];
      for (let s = 0; s < 5; s += 1) {
        const sy = cabH + (s * (h - cabH - 0.04)) / 4;
        const shelf = new THREE.Mesh(rBox(w - 0.06, 0.035, d - 0.02, 0.008), mats.wood);
        shelf.position.set(0, sy, 0);
        group.add(shelf);
        if (s < 4) {
          for (let b = 0; b < 4; b += 1) {
            const book = new THREE.Mesh(
              rBox(0.05, 0.22, 0.18, 0.007),
              new THREE.MeshStandardMaterial({ color: bookColors[(b + s) % bookColors.length], roughness: 0.72 }),
            );
            book.position.set(-w / 2 + 0.14 + b * 0.075, sy + 0.13, 0);
            group.add(book);
          }
        }
      }
      standSpot = { x: w / 2 + 0.48, y: 0, z: 0.15, rotY: 0 };
    } else if (kind === 'dipan_tingkat') {
      // Tinggi total = puncak tiang. Tinggi menaikkan dipan atas; tiang berhenti 8 cm di atas
      // pagar atas. Semua rel & pagar menempel ke tiang atau tangga.
      const postS = 0.08;
      const px = w / 2 - postS / 2;
      const pz = d / 2 - postS / 2;
      const guardTopY = h - 0.08;
      const upperY = guardTopY - 0.47; // pusat rangka atas (rangka 14 cm, pagar ±40 cm di atasnya)
      const lowerY = 0.34;
      [
        [-px, -pz],
        [px, -pz],
        [-px, pz],
        [px, pz],
      ].forEach(([x, z]) => {
        const post = new THREE.Mesh(rBox(postS, h, postS, 0.016), mats.wood);
        post.position.set(x, h / 2, z);
        post.castShadow = true;
        group.add(post);
      });
      const lowerSeatY = lowerY + 0.07 + 0.16;
      [lowerY, upperY].forEach((yLvl) => {
        const frame = new THREE.Mesh(rBox(w - 0.08, 0.14, d - 0.04, 0.014), mats.wood);
        frame.position.set(0, yLvl, 0);
        group.add(frame);
        const matt = new THREE.Mesh(rBox(w - 0.14, 0.16, d - 0.12, 0.045, 3), mats.mattress);
        matt.position.set(0, yLvl + 0.15, 0);
        group.add(matt);
      });
      // Rel sepanjang sumbu x (antara tiang kiri & kanan) dan sumbu z (antara tiang depan & belakang).
      const railX = (x1, x2, y, z, hgt = 0.06) => {
        const r = new THREE.Mesh(rBox(x2 - x1, hgt, 0.04, 0.01), mats.wood);
        r.position.set((x1 + x2) / 2, y, z);
        group.add(r);
      };
      const railZ = (x, y, hgt = 0.06) => {
        const r = new THREE.Mesh(rBox(0.04, hgt, d - postS, 0.01), mats.wood);
        r.position.set(x, y, 0);
        group.add(r);
      };
      const midGuardY = (upperY + 0.07 + guardTopY) / 2;
      // Belakang (sisi dinding): pagar penuh antara dua tiang.
      railX(-px, px, guardTopY, -pz);
      railX(-px, px, midGuardY, -pz);
      // Kepala & kaki: pagar atas dan sandaran bawah antara tiang depan-belakang.
      [-px, px].forEach((x) => {
        railZ(x, guardTopY);
        railZ(x, midGuardY);
        railZ(x, lowerY + 0.42, 0.1);
      });
      // Tangga di depan dekat ujung kanan; rel tangga naik sampai pagar atas.
      const ladderX = w / 2 - 0.3;
      const ladderZ = d / 2;
      const ladderH = guardTopY + 0.03;
      [-0.14, 0.14].forEach((lx) => {
        const rail = new THREE.Mesh(rBox(0.045, ladderH, 0.04, 0.01), mats.wood);
        rail.position.set(ladderX + lx, ladderH / 2, ladderZ);
        rail.castShadow = true;
        group.add(rail);
      });
      const rungs = Math.max(3, Math.round((upperY - 0.2) / 0.3));
      for (let r = 1; r <= rungs; r += 1) {
        const rung = new THREE.Mesh(rBox(0.28, 0.035, 0.04, 0.008), mats.wood);
        rung.position.set(ladderX, (r * (upperY + 0.07)) / (rungs + 1) + 0.04, ladderZ);
        group.add(rung);
      }
      // Pagar depan atas: dari tiang kiri sampai rel tangga kiri (menempel di keduanya).
      const guardEnd = ladderX - 0.14 - 0.0225;
      railX(-px, guardEnd, guardTopY, d / 2 - 0.03);
      railX(-px, guardEnd, midGuardY, d / 2 - 0.03);
      standSpot = { x: w / 2 + 0.52, y: 0, z: 0.2, rotY: 0 };
    } else if (kind === 'tangga') {
      // Tangga naik ke +x, menempel dinding di belakang; railing di sisi depan yang terbuka.
      // Pegangan miring 90 cm di atas tiap anak tangga, ditopang tiang utama bawah & atas.
      const steps = Math.min(11, Math.max(7, Math.round(h / 0.18)));
      const stepW = w / steps;
      const stepH = h / steps;
      const nose = 0.03;
      const stepCx = (i) => -w / 2 + (i + 0.5) * stepW;
      const treadTop = (i) => (i + 1) * stepH + 0.0225;
      for (let i = 0; i < steps; i += 1) {
        const curH = (i + 1) * stepH;
        const riser = new THREE.Mesh(rBox(stepW, curH, d, 0.01), mats.wood);
        riser.position.set(stepCx(i), curH / 2, 0);
        riser.castShadow = true;
        group.add(riser);

        const tread = new THREE.Mesh(rBox(stepW + nose, 0.045, d + 0.02, 0.012), mats.woodLight);
        tread.position.set(stepCx(i) - nose / 2, curH, 0);
        tread.castShadow = true;
        group.add(tread);
      }
      const railZ = d / 2 - 0.05;
      const railRise = 0.9;
      const slope = stepH / stepW;
      const x0 = stepCx(0);
      const x1 = stepCx(steps - 1);
      const railY = (x) => treadTop(0) + railRise + (x - x0) * slope;
      // Tiang utama bawah & atas.
      [x0, x1].forEach((x, idx) => {
        const base = treadTop(idx === 0 ? 0 : steps - 1);
        const postH = railY(x) + 0.1 - base;
        const newel = new THREE.Mesh(rBox(0.08, postH, 0.08, 0.014), mats.wood);
        newel.position.set(x, base + postH / 2, railZ);
        newel.castShadow = true;
        group.add(newel);
        const cap = new THREE.Mesh(rBox(0.1, 0.035, 0.1, 0.01), mats.woodLight);
        cap.position.set(x, base + postH + 0.017, railZ);
        group.add(cap);
      });
      // Jeruji: satu per anak tangga di tengah pijakan (anak tangga pertama & terakhir sudah
      // memakai tiang utama), dari anak tangga ke pegangan.
      for (let i = 1; i < steps - 1; i += 1) {
        const x = stepCx(i);
        const bh = railY(x) - 0.03 - treadTop(i);
        const bal = new THREE.Mesh(rBox(0.035, bh, 0.035, 0.007), mats.wood);
        bal.position.set(x, treadTop(i) + bh / 2, railZ);
        group.add(bal);
      }
      // Pegangan miring dari tiang bawah ke tiang atas.
      const len = Math.hypot(x1 - x0, railY(x1) - railY(x0));
      const handrail = new THREE.Mesh(rBox(len, 0.055, 0.07, 0.02), mats.woodLight);
      handrail.position.set((x0 + x1) / 2, (railY(x0) + railY(x1)) / 2, railZ);
      handrail.rotation.z = Math.atan2(railY(x1) - railY(x0), x1 - x0);
      handrail.castShadow = true;
      group.add(handrail);
      standSpot = { x: -w / 2 - 0.52, y: 0, z: 0.25, rotY: 0 };
    } else {
      const body = new THREE.Mesh(rBox(w, h - 0.1, d, 0.014), mats.wood);
      body.position.set(0, 0.08 + (h - 0.1) / 2, 0);
      body.castShadow = true;
      group.add(body);
      const top = new THREE.Mesh(rBox(w + 0.06, 0.05, d + 0.06, 0.014), mats.dark);
      top.position.set(0, h, 0);
      group.add(top);
      [-1, 1].forEach((side) => {
        const door = new THREE.Mesh(
          rBox(w / 2 - 0.06, h * 0.55, 0.022, 0.006),
          isCarved ? mats.carvedPanel : mats.dark,
        );
        door.position.set(side * (w / 4), h * 0.35, d / 2 + 0.011);
        group.add(door);
      });
      if (isCarved) {
        const crest = createJeparaCrestMesh(w * 0.8, 0.15, 0.04, mats);
        crest.position.set(0, h + 0.01, d / 2 - 0.02);
        group.add(crest);
      }
      standSpot = { x: w / 2 + 0.48, y: 0, z: 0.15, rotY: 0 };
    }
  }

  return { group, sitSpot, standSpot };
}

/* ================================================================== */
/* ORANG 3D: PAKAIAN SANTAI RAPI (KEMEJA LINEN, CHINO, SEPATU KULIT)   */
/* ================================================================== */
// Figur buatan sendiri (tanpa model luar). Kerangkanya sama dengan manekin lama: panggul, bahu-siku,
// pinggul-lutut, sehingga pose berdiri/duduk dan skala tinggi badan tetap berlaku.
const PERSON_COLORS = {
  skin: 0xcf9e7c,
  shirt: 0xe8dcc4,
  shirtShade: 0xd9cbb0,
  chino: 0xae946b,
  belt: 0x4e3322,
  shoe: 0x6a4329,
  sole: 0x2e2018,
  hair: 0x2a1c13,
  brow: 0x34241a,
  eye: 0x231912,
  lip: 0x9f6253,
  button: 0xf4efe4,
};

// Keterangan sumber model 3D luar yang dipakai (CC BY 4.0, wajib mencantumkan pembuatnya).
function createHumanFigure({ heightCm = 170, pose = 'standing', seatY = 0.46 }) {
  const root = new THREE.Group();
  const scale = Math.max(145, Math.min(195, Number(heightCm) || 170)) / 170;
  const mat = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.6 });
  const m = Object.fromEntries(Object.entries(PERSON_COLORS).map(([k, c]) => [k, mat(c, k === 'shoe' ? 0.45 : k === 'eye' ? 0.3 : 0.85)]));

  const add = (parent, geo, material, x = 0, y = 0, z = 0, cast = true) => {
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    parent.add(mesh);
    return mesh;
  };
  const lathe = (pts, segments = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  const ball = (r, w = 18, h = 14) => new THREE.SphereGeometry(r, w, h);
  const tube = (r0, r1, len, seg = 18) => new THREE.CylinderGeometry(r1, r0, len, seg);

  const shinLen = 0.42;
  const thighLen = 0.41;
  const isSitting = pose === 'sitting';
  const pelvisLocalY = isSitting ? seatY / scale + 0.08 : shinLen + thighLen + 0.04;

  const pelvis = new THREE.Group();
  pelvis.position.set(0, pelvisLocalY, 0);
  root.add(pelvis);

  // Panggul & celana chino (penampang lonjong)
  const hips = add(pelvis, lathe([[0.001, -0.13], [0.07, -0.128], [0.125, -0.105], [0.148, -0.06], [0.15, 0.0], [0.142, 0.06]]), m.chino);
  hips.scale.set(1.08, 1, 0.64);
  // Ikat pinggang
  add(pelvis, tube(0.148, 0.148, 0.036, 28), m.belt, 0, 0.064, 0).scale.set(1.2, 1, 0.72);
  add(pelvis, new THREE.BoxGeometry(0.034, 0.026, 0.008), mat(0xb59a5a, 0.35), 0, 0.064, 0.109);

  // Kemeja linen dimasukkan ke celana: pinggang ramping, dada lebih lebar, bahu membulat ke leher
  const torso = add(
    pelvis,
    lathe([[0.14, 0.05], [0.14, 0.12], [0.148, 0.2], [0.16, 0.29], [0.166, 0.35], [0.165, 0.395], [0.142, 0.435], [0.095, 0.47], [0.05, 0.495]]),
    m.shirt,
  );
  torso.scale.set(1.18, 1, 0.66);
  // Kerah & lipatan kancing
  const collar = add(pelvis, tube(0.06, 0.052, 0.04, 22), m.shirt, 0, 0.5, 0.002);
  collar.scale.set(1.05, 1, 0.95);
  add(pelvis, new THREE.BoxGeometry(0.026, 0.4, 0.004), m.shirtShade, 0, 0.27, 0.104, false);
  [0.14, 0.22, 0.3, 0.38].forEach((y) => add(pelvis, ball(0.0065, 8, 6), m.button, 0, y, 0.107, false));
  // Saku dada kiri
  add(pelvis, new THREE.BoxGeometry(0.07, 0.075, 0.004), m.shirtShade, 0.075, 0.33, 0.104, false);

  // Leher & kepala
  add(pelvis, tube(0.05, 0.044, 0.1, 18), m.skin, 0, 0.53, 0.005);
  const head = new THREE.Group();
  head.position.set(0, 0.66, 0.012);
  pelvis.add(head);
  const skullGeo = new THREE.SphereGeometry(1, 32, 24);
  const sv = skullGeo.attributes.position;
  for (let i = 0; i < sv.count; i += 1) {
    const x = sv.getX(i);
    const y = sv.getY(i);
    const z = sv.getZ(i);
    const low = Math.max(0, -y);
    // rahang menyempit ke dagu, wajah sedikit maju, belakang kepala membulat
    sv.setXYZ(i, x * (1 - 0.32 * low * low), y * (1 + 0.12 * low), z * (1 - 0.18 * low) + (z > 0 ? 0.1 * low : 0));
  }
  skullGeo.computeVertexNormals();
  add(head, skullGeo, m.skin).scale.set(0.088, 0.112, 0.1);
  add(head, ball(0.013, 12, 10), m.skin, 0, -0.012, 0.094).scale.set(0.8, 1.35, 1.05);
  [-1, 1].forEach((sd) => {
    add(head, ball(0.017, 12, 10), m.skin, sd * 0.086, -0.004, 0.002).scale.set(0.45, 1.3, 0.85);
    add(head, ball(0.009, 10, 8), m.eye, sd * 0.031, 0.012, 0.094, false).scale.set(1.2, 0.68, 0.9);
    const brow = add(head, new THREE.BoxGeometry(0.03, 0.006, 0.008), m.brow, sd * 0.032, 0.034, 0.095, false);
    brow.rotation.z = sd * -0.12;
  });
  add(head, new THREE.BoxGeometry(0.028, 0.0055, 0.006), m.lip, 0, -0.05, 0.087, false);
  // Rambut pendek: tudung di atas kepala, garis rambut depan lebih tinggi dari belakang
  const hair = add(head, new THREE.SphereGeometry(0.1, 32, 18, 0, Math.PI * 2, 0, 1.55), m.hair);
  hair.scale.set(0.93, 1.16, 1.06);
  hair.position.set(0, 0.006, -0.004);
  hair.rotation.x = -0.62;

  let kneeRotX = Math.PI / 2;
  if (isSitting) {
    const kneeWorldY = (pelvisLocalY - 0.04) * scale;
    const availH = kneeWorldY - 0.04 * scale;
    const fullShinWorld = shinLen * scale;
    if (availH < fullShinWorld) {
      const tilt = Math.acos(Math.max(0.42, availH / fullShinWorld));
      kneeRotX = Math.PI / 2 - tilt;
    }
  }

  [-1, 1].forEach((side) => {
    // Lengan: lengan kemeja digulung sampai bawah siku, lengan bawah & tangan berwarna kulit
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.19, 0.385, 0);
    shoulder.rotation.x = isSitting ? -0.34 : -0.04;
    shoulder.rotation.z = side * (isSitting ? 0.12 : 0.07);
    add(shoulder, ball(0.048), m.shirt, 0, -0.008, 0).scale.set(1, 0.85, 0.95);
    add(shoulder, tube(0.05, 0.044, 0.27), m.shirt, 0, -0.135, 0);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);
    elbow.rotation.x = isSitting ? -0.62 : -0.12;
    add(elbow, ball(0.045), m.shirt);
    add(elbow, tube(0.047, 0.044, 0.05), m.shirtShade, 0, -0.03, 0);
    add(elbow, tube(0.037, 0.027, 0.2), m.skin, 0, -0.14, 0);
    // Telapak, jari, ibu jari
    const hand = new THREE.Group();
    hand.position.set(0, -0.245, 0.004);
    elbow.add(hand);
    add(hand, ball(0.03, 14, 12), m.skin).scale.set(0.95, 1.25, 0.55);
    add(hand, ball(0.024, 12, 10), m.skin, 0, -0.045, 0.004).scale.set(1.05, 1.35, 0.5);
    const thumb = add(hand, new THREE.CapsuleGeometry(0.009, 0.028, 4, 8), m.skin, -side * 0.018, -0.016, 0.018);
    thumb.rotation.set(0.35, 0, side * 0.25);
    shoulder.add(elbow);
    pelvis.add(shoulder);

    // Kaki: celana chino lurus, sepatu kulit cokelat
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.09, -0.05, 0);
    hipJoint.rotation.x = isSitting ? -Math.PI / 2 : 0;
    hipJoint.rotation.y = isSitting ? side * 0.06 : 0;
    add(hipJoint, ball(0.068), m.chino);
    add(hipJoint, tube(0.07, 0.056, thighLen), m.chino, 0, -thighLen / 2, 0);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -thighLen, 0);
    kneeJoint.rotation.x = isSitting ? kneeRotX : 0;
    add(kneeJoint, ball(0.054), m.chino);
    add(kneeJoint, tube(0.056, 0.049, shinLen - 0.03), m.chino, 0, -(shinLen - 0.03) / 2, 0);
    // ujung celana sedikit melebar menutupi pergelangan
    add(kneeJoint, tube(0.05, 0.053, 0.03), m.chino, 0, -shinLen + 0.03, 0);
    const shoe = new THREE.Group();
    shoe.position.set(0, -shinLen - 0.005, 0.05);
    kneeJoint.add(shoe);
    add(shoe, rBox(0.09, 0.07, 0.24, 0.03), m.shoe, 0, 0.012, 0);
    add(shoe, ball(0.045, 14, 10), m.shoe, 0, 0.01, 0.09).scale.set(1, 0.72, 1.2);
    add(shoe, rBox(0.094, 0.018, 0.25, 0.008), m.sole, 0, -0.024, 0.004);

    hipJoint.add(kneeJoint);
    pelvis.add(hipJoint);
  });

  root.scale.setScalar(scale);
  return root;
}

// Meja belajar/kerja & meja rias wajarnya menempel dinding; meja makan & meja tamu di tengah ruangan.
const WALL_DESKS = new Set(['Meja Belajar / Kerja', 'Meja Rias']);
// Pintu dipasang di dalam dinding (kusennya sejajar dinding), bukan berdiri di tengah ruangan.
const isDoor = ({ type, variant } = {}) => type === 'partisi' && /^Pintu/.test(variant || '');
// Tebal kusen pintu (tiang & ambang atas), sama dengan kusenT di pembuat model pintu.
const DOOR_KUSEN = 0.06;

function isWallHugging({ type, kind, variant } = {}) {
  if (WALL_HUGGING_TYPES.has(type)) return true;
  if (type === 'meja' && WALL_DESKS.has(variant)) return true;
  return type === 'lainnya' && WALL_HUGGING_KINDS.has(kind);
}

function wantsRug({ type, kind, variant } = {}) {
  if (type === 'meja' && WALL_DESKS.has(variant)) return false;
  if (RUG_TYPES.has(type)) return true;
  return type === 'lainnya' && kind === 'kursi';
}

// Jarak kamera agar furnitur muat utuh, termasuk di layar tegak (HP / layar penuh potret).
// Zoom-out terjauh (kali ukuran terbesar furnitur + orang): ruangan tetap memenuhi layar.
const MAX_ZOOM_OUT = 3;

function idealRadiusFor(maxDim, camera) {
  const vfov = (camera.fov * Math.PI) / 180;
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  const fov = Math.min(vfov, hfov);
  const margin = camera.aspect < 1 ? 1.18 : 1.42;
  return Math.max(2.0, (maxDim / (2 * Math.tan(fov / 2))) * margin);
}

function syncPersonAndFraming(engine, personState, snapCamera = false) {
  const {
    personGroup,
    furnitureGroup,
    subjectRoot,
    sharedMatsSet,
    spots,
    camera,
    dirLight,
    hemiLight,
    rimLight,
    showroom,
    orbit,
  } = engine;

  clearGroup(personGroup, sharedMatsSet);

  if (personState.showPerson) {
    const useSit = personState.effectivePose === 'sitting' && spots.sitSpot;
    const person = createHumanFigure({
      heightCm: personState.personHeight,
      pose: useSit ? 'sitting' : 'standing',
      seatY: useSit ? spots.sitSpot.seatY : 0.46,
    });

    if (useSit) {
      person.position.set(spots.sitSpot.x, 0, spots.sitSpot.z);
      person.rotation.y = spots.sitSpot.rotY || 0;
    } else if (spots.standSpot) {
      person.position.set(spots.standSpot.x, spots.standSpot.y || 0, spots.standSpot.z);
      person.rotation.y = spots.standSpot.rotY || 0;
    }
    personGroup.add(person);
  }

  const box = new THREE.Box3().setFromObject(subjectRoot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 1.35);
  const idealRadius = idealRadiusFor(maxDim, camera);
  const idealCenterY = Math.max(0.42, center.y);

  orbit.maxDim = maxDim;
  orbit.targetCenter.set(center.x, idealCenterY, center.z);
  orbit.targetRadius = idealRadius;

  if (snapCamera || !orbit.hasFramed) {
    orbit.curCenter.copy(orbit.targetCenter);
    orbit.curRadius = orbit.targetRadius;
    orbit.hasFramed = true;
  }

  // Cahaya utama datang dari arah jendela (kiri depan), seperti sinar matahari sore di showroom.
  const shadowBound = Math.max(2.0, maxDim * 1.2);
  dirLight.position.set(center.x - maxDim * 1.7, maxDim * 1.5 + 1.2, center.z + maxDim * 1.6);
  dirLight.target.position.copy(center);
  dirLight.shadow.camera.left = -shadowBound;
  dirLight.shadow.camera.right = shadowBound;
  dirLight.shadow.camera.top = shadowBound;
  dirLight.shadow.camera.bottom = -shadowBound;
  dirLight.shadow.camera.far = maxDim * 8 + 6;
  dirLight.shadow.camera.updateProjectionMatrix();

  rimLight.position.set(center.x + maxDim * 1.6, maxDim * 1.5, center.z - maxDim * 1.8);

  // Ruang showroom mengikuti ukuran furnitur (tidak ikut manekin agar dinding tidak melompat).
  const furnitureBox = new THREE.Box3().setFromObject(furnitureGroup);
  if (furnitureBox.isEmpty()) furnitureBox.copy(box);
  const info = engine.sceneInfo || {};
  const outdoor = info.kind === 'gazebo';
  const door = isDoor(info);
  showroom.layout({
    furnitureBox,
    hugWall: isWallHugging(info),
    inWall: door,
    // Lubang dinding tepat di dalam kusen (masuk 2 cm ke tiang & ambang atas agar tepinya tertutup kusen).
    opening:
      door && info.doorTop
        ? { x0: furnitureBox.min.x + DOOR_KUSEN - 0.02, x1: furnitureBox.max.x - DOOR_KUSEN + 0.02, top: info.doorTop }
        : null,
    withRug: wantsRug(info),
    isOutdoor: outdoor,
    // Jarak zoom-out terjauh, supaya pagar tanaman di taman selalu di luar jangkauan kamera.
    reach: Math.max(idealRadius, maxDim * MAX_ZOOM_OUT),
  });

  // Di luar ruangan matahari lebih terik & langit memberi cahaya kebiruan.
  dirLight.intensity = outdoor ? 3.4 : 2.6;
  hemiLight.intensity = outdoor ? 0.45 : 0.25;
  hemiLight.color.setHex(outdoor ? 0xdfeeff : 0xfff6ea);
  hemiLight.groundColor.setHex(outdoor ? 0x6b7a4a : 0xb39878);
  engine.scene.environmentIntensity = outdoor ? 0.35 : 0.55;

  engine.invalidate?.(3);
}

const MIN_PIXEL_RATIO = 1;

export default function Furniture3DPreview({
  type,
  dims,
  opts,
  finish,
  sheen = 'doff',
  initialHeight = 170,
  // Opsional, dikendalikan dari luar (halaman Custom): tinggi & tampil-tidaknya orang.
  personHeight: personHeightProp,
  showPerson: showPersonProp,
  // fill: memenuhi tinggi wadah tanpa kartu & kontrol bawaan (panggung studio).
  fill = false,
  // Dipanggil sekali setelah gambar 3D pertama tampil (untuk menutup tanda "memuat").
  onReady,
}) {
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  });
  const containerRef = useRef(null);
  const overlayHostRef = useRef(null);
  const engineRef = useRef(null);
  const tooltipRef = useRef(null);

  const lainnyaKind = type === 'lainnya' ? detectLainnyaKind(opts?.jenisBebas) : '';
  const sceneKey = `${type}:${lainnyaKind}`;
  const lastKeyRef = useRef(sceneKey);

  const canSit = isSittableFurniture(type, opts);
  const [showPersonState, setShowPerson] = useState(true);
  const showPerson = showPersonProp ?? showPersonState;
  const [pose, setPose] = useState(canSit ? 'sitting' : 'standing');
  const [personHeightState, setPersonHeight] = useState(Number(initialHeight) || 170);
  const personHeight = personHeightProp ?? personHeightState;
  const [expanded, setExpanded] = useState(false);
  // Naik sekali saat peta serat kayu (foto) selesai dimuat, agar tekstur kayu dibuat ulang.
  const [woodVersion, setWoodVersion] = useState(0);
  useEffect(() => {
    loadWoodPhoto(() => setWoodVersion((v) => v + 1));
  }, []);

  const effectivePose = canSit ? pose : 'standing';
  const personStateRef = useRef({ showPerson, effectivePose, personHeight });
  personStateRef.current = { showPerson, effectivePose, personHeight };

  useEffect(() => {
    setPose(canSit ? 'sitting' : 'standing');
    if (lastKeyRef.current !== sceneKey) {
      lastKeyRef.current = sceneKey;
      const engine = engineRef.current;
      if (engine) {
        engine.orbit.targetTheta = 0.48;
        engine.orbit.targetPhi = 1.25;
      }
    }
  }, [sceneKey, canSit]);

  // 1. INISIALISASI WEBGL SEKALI SAJA (TIDAK REBUILD SAAT SLIDER DIGESER)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const quality = getQualityProfile();
    const useComposer = quality.ambientOcclusion;

    const scene = new THREE.Scene();

    const renderer = new THREE.WebGLRenderer({
      antialias: !useComposer,
      powerPreference: 'high-performance',
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    TEX_ANISO = Math.min(16, renderer.capabilities.getMaxAnisotropy() || 8);
    const shadowSize = Math.min(quality.shadowMapSize, renderer.capabilities.maxTextureSize || 4096);

    const environment = createWarmEnvironment(renderer);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.55;

    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.2, 80);

    const hemiLight = new THREE.HemisphereLight(0xfff6ea, 0xb39878, 0.25);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff0dc, 2.6);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(shadowSize, shadowSize);
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.bias = -0.00025;
    dirLight.shadow.normalBias = 0.018;
    dirLight.shadow.radius = quality.low ? 3 : 4.5;
    scene.add(dirLight);
    scene.add(dirLight.target);

    const rimLight = new THREE.DirectionalLight(0xe9efff, 0.35);
    scene.add(rimLight);

    let redraw = null;
    const showroom = createShowroom({ scene, anisotropy: TEX_ANISO, quality, onAssetLoaded: () => redraw?.(3) });

    const mirrorTex = createMirrorTexture();
    const rattanTex = createRattanTexture();

    const mats = {
      wood: new THREE.MeshPhysicalMaterial({ bumpScale: 0.008 }),
      woodLight: new THREE.MeshPhysicalMaterial({ bumpScale: 0.007 }),
      dark: new THREE.MeshPhysicalMaterial({ bumpScale: 0.008 }),
      carvedPanel: new THREE.MeshPhysicalMaterial({ bumpScale: 0.032 }),
      carvedBorder: new THREE.MeshPhysicalMaterial({ bumpScale: 0.028 }),
      mirror: new THREE.MeshStandardMaterial({
        map: mirrorTex,
        roughness: 0.04,
        metalness: 0.55,
        envMapIntensity: 1.5,
      }),
      rattan: new THREE.MeshStandardMaterial({
        map: rattanTex,
        roughness: 0.82,
        envMapIntensity: 0.45,
      }),
      cushion: new THREE.MeshPhysicalMaterial({
        bumpScale: 0.006,
        roughness: 0.92,
        metalness: 0,
        envMapIntensity: 0.4,
        sheen: 1,
        sheenRoughness: 0.55,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: 0xd9b043,
        roughness: 0.24,
        metalness: 0.85,
        envMapIntensity: 1.3,
      }),
      marble: new THREE.MeshPhysicalMaterial({
        color: 0xf4efe6,
        roughness: 0.16,
        metalness: 0.02,
        clearcoat: 0.6,
        clearcoatRoughness: 0.12,
      }),
      splash: new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.6 }),
      stove: new THREE.MeshStandardMaterial({ color: 0x24211f, roughness: 0.2, metalness: 0.25 }),
      faucet: new THREE.MeshStandardMaterial({ color: 0xc2beb8, metalness: 0.9, roughness: 0.16 }),
      wall: new THREE.MeshStandardMaterial({ color: 0xefe7da, roughness: 0.94 }),
      mattress: new THREE.MeshStandardMaterial({ color: 0xf7f3ec, roughness: 0.88 }),
      blanket: new THREE.MeshStandardMaterial({ color: 0x7e997c, roughness: 0.9 }),
      tv: new THREE.MeshStandardMaterial({ color: 0x151413, roughness: 0.14, metalness: 0.3 }),
      stone: new THREE.MeshStandardMaterial({ color: 0x8f877d, roughness: 0.92 }),
      roof: new THREE.MeshStandardMaterial({ color: 0x874325, roughness: 0.72 }),
      mic: new THREE.MeshStandardMaterial({ color: 0x22201e, roughness: 0.35, metalness: 0.4 }),
      mannequinBody: new THREE.MeshStandardMaterial({
        color: 0x7b8188,
        roughness: 0.62,
        metalness: 0.04,
        envMapIntensity: 0.45,
      }),
      mannequinJoint: new THREE.MeshStandardMaterial({
        color: 0x52575d,
        roughness: 0.68,
        metalness: 0.05,
        envMapIntensity: 0.4,
      }),
    };

    const sharedMatsSet = new Set(Object.values(mats));

    const subjectRoot = new THREE.Group();
    const furnitureGroup = new THREE.Group();
    const personGroup = new THREE.Group();
    subjectRoot.add(furnitureGroup);
    subjectRoot.add(personGroup);
    scene.add(subjectRoot);

    // Pasca-proses (desktop): MSAA + ambient occlusion agar sudut & kaki furnitur menyatu dengan lantai.
    let composer = null;
    let gtaoPass = null;
    if (useComposer) {
      const target = new THREE.WebGLRenderTarget(1, 1, {
        type: THREE.HalfFloatType,
        samples: quality.msaaSamples,
      });
      composer = new EffectComposer(renderer, target);
      composer.addPass(new RenderPass(scene, camera));
      gtaoPass = new GTAOPass(scene, camera, 1, 1);
      gtaoPass.output = GTAOPass.OUTPUT.Default;
      gtaoPass.blendIntensity = 0.9;
      gtaoPass.updateGtaoMaterial({
        radius: 0.32,
        distanceExponent: 1.5,
        thickness: 1.0,
        scale: 1.0,
        samples: 16,
        distanceFallOff: 1.0,
        screenSpaceRadius: false,
      });
      gtaoPass.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 5,
        radiusExponent: 1,
        rings: 2,
        samples: 16,
      });
      composer.addPass(gtaoPass);
      composer.addPass(new OutputPass());
    }

    const orbit = {
      targetTheta: 0.48,
      targetPhi: 1.25,
      curTheta: 0.48,
      curPhi: 1.25,
      targetRadius: 3.2,
      curRadius: 3.2,
      targetCenter: new THREE.Vector3(0, 0.7, 0),
      curCenter: new THREE.Vector3(0, 0.7, 0),
      maxDim: 2.0,
      hasFramed: false,
    };

    // Render hanya saat ada perubahan (hemat baterai & GPU walau kualitas tinggi).
    let dirtyFrames = 3;
    const invalidate = (frames = 2) => {
      dirtyFrames = Math.max(dirtyFrames, frames);
    };
    redraw = invalidate;

    const engine = {
      scene,
      camera,
      renderer,
      dirLight,
      hemiLight,
      rimLight,
      showroom,
      subjectRoot,
      furnitureGroup,
      personGroup,
      mats,
      sharedMatsSet,
      orbit,
      invalidate,
      host: el,
      sceneInfo: {},
      spots: { sitSpot: null, standSpot: null },
      interactives: [],
      dynamicTextures: {
        wood: [],
        fabric: [],
      },
    };

    const applySize = () => {
      const host = engine.host || el;
      const nw = Math.max(1, host.clientWidth || 420);
      const nh = Math.max(1, host.clientHeight || 320);
      const dpr = window.devicePixelRatio || 1;
      let pr = Math.min(Math.max(dpr, 1) * quality.pixelBoost, quality.maxPixelRatio);
      pr = Math.min(pr, Math.sqrt(quality.maxPixels / (nw * nh)));
      pr = Math.max(pr, MIN_PIXEL_RATIO);
      renderer.setPixelRatio(pr);
      renderer.setSize(nw, nh, false);
      const prevAspect = camera.aspect;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      // Saat rasio layar berubah jelas (mis. buka layar penuh), sesuaikan ulang jarak kamera.
      if (orbit.hasFramed && Math.abs(camera.aspect - prevAspect) / prevAspect > 0.08) {
        orbit.targetRadius = idealRadiusFor(orbit.maxDim, camera);
      }
      if (composer) {
        composer.setPixelRatio(pr);
        composer.setSize(nw, nh);
      }
      invalidate(2);
    };
    engine.applySize = applySize;

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => applySize()) : null;
    resizeObserver?.observe(el);
    engine.observeHost = (host) => {
      if (!resizeObserver) return;
      resizeObserver.disconnect();
      resizeObserver.observe(host);
    };
    applySize();

    engineRef.current = engine;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const findInteractiveAt = (clientX, clientY) => {
      if (!engine.interactives.length) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(furnitureGroup.children, true);
      for (let i = 0; i < hits.length; i += 1) {
        let cur = hits[i].object;
        while (cur && cur !== furnitureGroup) {
          if (cur.userData?.interactive) return cur.userData.interactive;
          cur = cur.parent;
        }
      }
      return null;
    };

    let dragging = false;
    let moved = false;
    let downX = 0;
    let downY = 0;
    let prevX = 0;
    let prevY = 0;

    const hideTooltip = () => {
      if (tooltipRef.current) tooltipRef.current.style.opacity = '0';
    };

    const onPointerDown = (e) => {
      e.preventDefault();
      dragging = true;
      moved = false;
      downX = e.clientX;
      downY = e.clientY;
      prevX = e.clientX;
      prevY = e.clientY;
      hideTooltip();
    };

    const onPointerMove = (e) => {
      if (!dragging) {
        if (e.target !== renderer.domElement) return;
        const hit = findInteractiveAt(e.clientX, e.clientY);
        renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
        const tip = tooltipRef.current;
        if (tip && engine.host === el) {
          if (hit) {
            const rect = renderer.domElement.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            tip.textContent = hit.open ? 'Klik untuk menutup' : 'Klik untuk membuka';
            tip.style.transform = `translate(${x + 12}px, ${y - 32}px)`;
            tip.style.opacity = '1';
          } else {
            tip.style.opacity = '0';
          }
        }
        return;
      }
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) {
        moved = true;
      }
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      orbit.targetTheta -= dx * 0.008;
      orbit.targetPhi = Math.max(0.24, Math.min(Math.PI / 2 - 0.05, orbit.targetPhi - dy * 0.008));
    };

    const onPointerUp = (e) => {
      if (dragging && !moved) {
        const hit = findInteractiveAt(e.clientX, e.clientY);
        if (hit) {
          hit.open = !hit.open;
          if (tooltipRef.current) {
            tooltipRef.current.textContent = hit.open ? 'Klik untuk menutup' : 'Klik untuk membuka';
          }
        }
      }
      dragging = false;
    };
    const onWheel = (e) => {
      e.preventDefault();
      orbit.targetRadius = Math.max(1.1, Math.min(Math.max(orbit.maxDim * MAX_ZOOM_OUT, idealRadiusFor(orbit.maxDim, camera)), orbit.targetRadius + e.deltaY * 0.003));
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerleave', hideTooltip);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', applySize);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);

      const moving =
        Math.abs(orbit.targetTheta - orbit.curTheta) > 1e-4 ||
        Math.abs(orbit.targetPhi - orbit.curPhi) > 1e-4 ||
        Math.abs(orbit.targetRadius - orbit.curRadius) > 1e-4 ||
        orbit.curCenter.distanceToSquared(orbit.targetCenter) > 1e-8;

      orbit.curTheta += (orbit.targetTheta - orbit.curTheta) * 0.16;
      orbit.curPhi += (orbit.targetPhi - orbit.curPhi) * 0.16;
      orbit.curRadius += (orbit.targetRadius - orbit.curRadius) * 0.16;
      orbit.curCenter.lerp(orbit.targetCenter, 0.16);

      let animating = false;
      for (let i = 0; i < engine.interactives.length; i += 1) {
        const item = engine.interactives[i];
        const target = item.open ? 1 : 0;
        if (Math.abs(target - item.progress) > 0.001) {
          animating = true;
          item.progress += (target - item.progress) * 0.14;
          if (item.kind === 'hinge') {
            item.obj.rotation.y = item.baseRotY + item.amount * item.progress;
          } else if (item.kind === 'slideZ') {
            item.obj.position.z = item.baseZ + item.amount * item.progress;
          } else if (item.kind === 'slideX') {
            item.obj.position.x = item.baseX + item.amount * item.progress;
          }
        }
      }

      if (!moving && !animating && dirtyFrames <= 0) return;
      // Pratinjau yang sedang tersembunyi (mis. versi HP di layar desktop) tidak perlu dirender.
      const host = engine.host || el;
      if (!host.clientWidth || !host.clientHeight) return;
      if (dirtyFrames > 0) dirtyFrames -= 1;

      camera.position.set(
        orbit.curCenter.x + orbit.curRadius * Math.sin(orbit.curPhi) * Math.sin(orbit.curTheta),
        orbit.curCenter.y + orbit.curRadius * Math.cos(orbit.curPhi),
        orbit.curCenter.z + orbit.curRadius * Math.sin(orbit.curPhi) * Math.cos(orbit.curTheta),
      );
      camera.lookAt(orbit.curCenter);
      showroom.updateVisibility(camera);

      if (composer) composer.render();
      else renderer.render(scene, camera);
      if (!readySent) {
        readySent = true;
        onReadyRef.current?.();
      }
    };
    let readySent = false;
    animate();
    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerleave', hideTooltip);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', applySize);

      clearGroup(furnitureGroup, sharedMatsSet);
      clearGroup(personGroup, sharedMatsSet);

      sharedMatsSet.forEach((m) => m.dispose());
      engine.dynamicTextures.wood.forEach((t) => t.dispose());
      engine.dynamicTextures.fabric.forEach((t) => t.dispose());
      mirrorTex.dispose();
      rattanTex.dispose();
      showroom.dispose();
      environment.dispose();
      gtaoPass?.dispose();
      composer?.dispose();
      renderer.dispose();
      dom.remove();
      engineRef.current = null;
    };
  }, []);

  // 2. PERBARUI TEKSTUR KAYU HANYA SAAT FINISHING / SHEEN BERUBAH
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    const fin = getFinishObj(finish);
    const isGlossy = sheen === 'glossy';

    const woodSet = cachedTextureSet(`wood|${fin.color}|${fin.grain}`, () => createWoodTextureSet(fin.color, fin.grain));
    const darkSet = cachedTextureSet(`wood|${fin.grain}|#23150c`, () => createWoodTextureSet(fin.grain, '#23150c'));
    const lightHex = shadeHex(fin.color, 26);
    const lightSet = cachedTextureSet(`wood|${lightHex}|${fin.color}`, () => createWoodTextureSet(lightHex, fin.color));
    const carvedPanel = cachedTextureSet(`panel|${fin.color}|${fin.grain}`, () => createCarvedPanelTextures(fin.color, fin.grain));
    const carvedBorder = cachedTextureSet(`border|${fin.color}|${fin.grain}`, () => createCarvedBorderTextures(fin.color, fin.grain));

    const oldWoodTextures = engine.dynamicTextures.wood;
    const { mats } = engine;

    // Doff = minyak/melamin satin tipis, Glossy = lapisan pernis bening (clearcoat) yang memantulkan jendela.
    const applyWood = (mat, set, { roughness, env }) => {
      mat.map = set.map;
      mat.bumpMap = set.bumpMap;
      mat.roughness = roughness;
      mat.metalness = 0;
      mat.envMapIntensity = env;
      mat.clearcoat = isGlossy ? 0.9 : 0.14;
      mat.clearcoatRoughness = isGlossy ? 0.07 : 0.5;
      mat.needsUpdate = true;
    };

    applyWood(mats.wood, woodSet, { roughness: isGlossy ? 0.42 : 0.6, env: isGlossy ? 1.1 : 0.7 });
    applyWood(mats.woodLight, lightSet, { roughness: isGlossy ? 0.44 : 0.58, env: 0.75 });
    applyWood(mats.dark, darkSet, { roughness: isGlossy ? 0.46 : 0.64, env: 0.7 });
    applyWood(mats.carvedPanel, carvedPanel, { roughness: isGlossy ? 0.46 : 0.6, env: 0.8 });
    applyWood(mats.carvedBorder, carvedBorder, { roughness: isGlossy ? 0.46 : 0.6, env: 0.8 });

    engine.dynamicTextures.wood = [
      woodSet.map,
      woodSet.bumpMap,
      darkSet.map,
      darkSet.bumpMap,
      lightSet.map,
      lightSet.bumpMap,
      carvedPanel.map,
      carvedPanel.bumpMap,
      carvedBorder.map,
      carvedBorder.bumpMap,
    ];
    oldWoodTextures.forEach((t) => t.dispose());
    engine.invalidate(2);
  }, [finish, sheen, woodVersion]);

  // 3. PERBARUI TEKSTUR KAIN JOK HANYA SAAT WARNA KAIN BERUBAH
  const fabricKey = opts?.warnaKain || 'krem';
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    const hex = getCushionHex(fabricKey);
    const fabricSet = createFabricTextures(hex);
    const oldFabric = engine.dynamicTextures.fabric;

    engine.mats.cushion.map = fabricSet.map;
    engine.mats.cushion.bumpMap = fabricSet.bumpMap;
    engine.mats.cushion.sheenColor.set(shadeHex(hex, 38));
    engine.mats.cushion.needsUpdate = true;

    engine.dynamicTextures.fabric = [fabricSet.map, fabricSet.bumpMap];
    oldFabric.forEach((t) => t.dispose());
    engine.invalidate(2);
  }, [fabricKey]);

  // 4. PERBARUI GEOMETRI FURNITUR SAAT UKURAN / OPSI BERUBAH (MULUS 60 FPS)
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    // Simpan keadaan pintu/laci (terbuka/tertutup) sebelum furnitur dibangun ulang.
    const prevType = engine.sceneInfo?.type;
    const prevStates = (engine.interactives || []).map(({ kind, open, progress }) => ({ kind, open, progress }));
    clearGroup(engine.furnitureGroup, engine.sharedMatsSet);
    const { group, sitSpot, standSpot } = buildSceneContent({
      type,
      dims,
      opts,
      mats: engine.mats,
    });
    // Semua bagian padat saling membayangi (rak di bawah kabinet atas, pintu terbuka, dll).
    group.traverse((obj) => {
      if (obj.isMesh && !obj.material?.transparent) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    engine.furnitureGroup.add(group);

    const list = [];
    engine.furnitureGroup.traverse((obj) => {
      if (obj.userData?.interactive) list.push(obj.userData.interactive);
    });
    // Ukuran/pilihan diubah pada jenis furnitur yang sama: pintu & laci yang tadinya terbuka tetap terbuka.
    if (prevType === type && prevStates.length === list.length && list.every((it, i) => it.kind === prevStates[i].kind)) {
      list.forEach((it, i) => {
        it.open = prevStates[i].open;
        it.progress = prevStates[i].progress;
        if (it.kind === 'hinge') it.obj.rotation.y = it.baseRotY + it.amount * it.progress;
        else if (it.kind === 'slideZ') it.obj.position.z = it.baseZ + it.amount * it.progress;
        else if (it.kind === 'slideX') it.obj.position.x = it.baseX + it.amount * it.progress;
      });
    }
    engine.interactives = list;
    engine.spots = { sitSpot, standSpot };
    engine.sceneInfo = {
      type,
      kind: type === 'lainnya' ? detectLainnyaKind(opts?.jenisBebas) : '',
      variant: type === 'meja' ? opts?.versi : type === 'partisi' ? opts?.model : '',
      // Pintu: tinggi bukaan di bawah ambang atas kusen, untuk melubangi dinding showroom.
      doorTop: type === 'partisi' && /^Pintu/.test(opts?.model || '') ? (Number(dims.h) || 225) / 100 - DOOR_KUSEN + 0.02 : null,
    };

    syncPersonAndFraming(engine, personStateRef.current, false);
  }, [type, dims, opts]);

  // 5. PERBARUI MANEKIN SAAT TINGGI / POSE BERUBAH (TANPA SENTUH FURNITUR)
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    syncPersonAndFraming(engine, { showPerson, effectivePose, personHeight }, false);
  }, [showPerson, effectivePose, personHeight]);

  // 6. MODE LAYAR PENUH: kanvas yang sama dipindah ke lapisan penuh agar tampil besar & tajam.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return undefined;
    const host = expanded ? overlayHostRef.current : containerRef.current;
    if (!host) return undefined;
    host.appendChild(engine.renderer.domElement);
    engine.host = host;
    engine.observeHost?.(host);
    engine.applySize();

    if (!expanded) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [expanded]);

  if (fill) {
    return (
      <div className="relative h-full w-full">
        <div ref={containerRef} className="h-full w-full cursor-grab touch-none select-none active:cursor-grabbing" />
        <div
          ref={tooltipRef}
          className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 rounded-full bg-cream/85 px-2.5 py-0.5 text-[11px] font-medium text-espresso opacity-0 shadow-sm backdrop-blur-sm transition-opacity duration-150"
        >
          Klik untuk membuka
        </div>
        {showPerson && canSit && (
          <div className="absolute left-4 top-4 z-10 flex gap-1 rounded-full border border-[#1B130D]/10 bg-white/90 p-1 text-xs backdrop-blur">
            {[
              ['standing', 'Berdiri'],
              ['sitting', 'Duduk'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPose(key)}
                className={`rounded-full px-3 py-1 transition ${effectivePose === key ? 'bg-[#1B130D] text-white' : 'text-[#1B130D]/75'}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-2xl border border-line bg-cream/70 p-3">
      <div className="relative overflow-hidden rounded-xl border border-line/80 bg-[#e2d6c4]">
        <div
          ref={containerRef}
          className="h-[290px] w-full cursor-grab touch-none select-none active:cursor-grabbing sm:h-[330px]"
        />
        <div
          ref={tooltipRef}
          className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 rounded-full bg-cream/85 px-2.5 py-0.5 text-[11px] font-medium text-espresso opacity-0 shadow-sm backdrop-blur-sm transition-opacity duration-150"
          >
          Klik untuk membuka
          </div>
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label="Perbesar tampilan 3D"
          title="Perbesar tampilan 3D"
          className="absolute right-2.5 top-2.5 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-espresso shadow-soft backdrop-blur-sm transition hover:bg-white"
        >
          <Maximize2 size={15} />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-muted">Geser putar 360° · Scroll zoom</span>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowPerson((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
              showPerson
                ? 'border-espresso bg-espresso text-gold-light'
                : 'border-line bg-white text-bark hover:border-gold'
            }`}
          >
            {showPerson ? `Orang: ${personHeight} cm` : 'Tampilkan Orang'}
          </button>

          {showPerson && canSit && (
            <>
              <button
                type="button"
                onClick={() => setPose('standing')}
                className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                  effectivePose === 'standing'
                    ? 'border-gold bg-gold text-espresso'
                    : 'border-line bg-white text-bark hover:border-gold'
                }`}
              >
                Berdiri
              </button>
              <button
                type="button"
                onClick={() => setPose('sitting')}
                className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                  effectivePose === 'sitting'
                    ? 'border-gold bg-gold text-espresso'
                    : 'border-line bg-white text-bark hover:border-gold'
                }`}
              >
                Duduk
              </button>
            </>
          )}
        </div>
      </div>

      {showPerson && (
        <div className="flex items-center gap-3 rounded-xl bg-sand/70 px-3 py-2 text-xs text-bark">
          <label htmlFor="mannequin-height" className="shrink-0 font-semibold">
            Tinggi orang: {personHeight} cm
          </label>
          <input
            id="mannequin-height"
            type="range"
            min={145}
            max={195}
            step={1}
            value={personHeight}
            onChange={(e) => setPersonHeight(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer accent-espresso"
          />
        </div>
      )}

      {expanded &&
        createPortal(
          <div
            className="fixed inset-0 z-[300] flex flex-col bg-[#1b130d]/95 p-3 backdrop-blur-sm sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label="Tampilan 3D layar penuh"
          >
            <div className="mb-3 flex items-center justify-between gap-3 text-cream">
              <p className="text-sm text-cream/75">Geser untuk memutar, scroll untuk zoom</p>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/10 px-4 text-sm font-semibold text-cream transition hover:bg-white/20"
              >
                <Minimize2 size={15} /> Kecilkan
              </button>
            </div>
            <div
              ref={overlayHostRef}
              className="min-h-0 flex-1 cursor-grab touch-none select-none overflow-hidden rounded-2xl active:cursor-grabbing"
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
