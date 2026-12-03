import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CUSHION_COLORS, FINISHES, getKamarLayout } from '../data/custom';

const SITTABLE_TYPES = new Set(['kursi', 'sofa', 'kamar', 'set_tamu', 'set_makan']);

function getFinishObj(finishKey) {
  return FINISHES.find((f) => f.key === finishKey) || FINISHES[0];
}

function getCushionHex(colorKey) {
  const found = CUSHION_COLORS.find((c) => c.key === colorKey);
  return found ? found.hex : '#EBE0CC';
}

/* ================================================================== */
/* TEKSTUR PROSEDURAL (SERAT JATI, CERMIN TERANG, ROTAN, KAIN JOK)    */
/* ================================================================== */
function createWoodTexture(baseHex, grainHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = grainHex;
  ctx.globalAlpha = 0.24;
  for (let y = 2; y < 256; y += 5) {
    ctx.lineWidth = 1 + ((y * 7) % 3) * 0.45;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 256; x += 32) {
      const wave = Math.sin((x + y * 2) * 0.035) * 2.2;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#ffffff';
  for (let y = 0; y < 256; y += 24) {
    ctx.fillRect(0, y, 256, 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMirrorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#f2fbfe');
  grad.addColorStop(0.38, '#d4ebf4');
  grad.addColorStop(0.68, '#e8f6fa');
  grad.addColorStop(1, '#c3dfe9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Kilau refleksi diagonal seperti kaca asli
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(82, 0);
  ctx.lineTo(0, 140);
  ctx.lineTo(0, 86);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.moveTo(118, 0);
  ctx.lineTo(148, 0);
  ctx.lineTo(0, 224);
  ctx.lineTo(0, 194);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRattanTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#dec08e';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#9e753c';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 128; i += 10) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(80, 50, 20, 0.25)';
  for (let y = 3; y < 128; y += 10) {
    for (let x = 3; x < 128; x += 10) {
      ctx.fillRect(x, y, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFabricTexture(baseHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let y = 0; y < 128; y += 4) {
    for (let x = (y % 8 === 0 ? 0 : 2); x < 128; x += 4) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ================================================================== */
/* GEOMETRI BENTUK KHUSUS: ARCH, OVAL, MAHKOTA UKIR JEPARA 3D         */
/* ================================================================== */
function createArchShape(w, h) {
  const r = Math.min(w / 2, h * 0.46);
  const archCenterY = h / 2 - r;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, -h / 2);
  shape.lineTo(w / 2, -h / 2);
  shape.lineTo(w / 2, archCenterY);
  shape.absarc(0, archCenterY, r, 0, Math.PI, false);
  shape.lineTo(-w / 2, -h / 2);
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

function createJeparaCrestMesh(width, height, depth, mat, accentMat) {
  const g = new THREE.Group();
  const hw = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.bezierCurveTo(-hw * 0.82, height * 0.08, -hw * 0.68, height * 0.56, -hw * 0.48, height * 0.46);
  shape.bezierCurveTo(-hw * 0.3, height * 0.38, -hw * 0.22, height * 0.92, 0, height);
  shape.bezierCurveTo(hw * 0.22, height * 0.92, hw * 0.3, height * 0.38, hw * 0.48, height * 0.46);
  shape.bezierCurveTo(hw * 0.68, height * 0.56, hw * 0.82, height * 0.08, hw, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: Math.min(0.006, depth * 0.3),
    bevelSize: Math.min(0.006, width * 0.012),
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  const base = new THREE.Mesh(geo, mat);
  base.castShadow = true;
  g.add(base);

  // Relief bunga puncak tengah
  const relief = new THREE.Mesh(
    new THREE.SphereGeometry(Math.min(width * 0.09, height * 0.34), 14, 14),
    accentMat,
  );
  relief.scale.set(1.1, 1.35, 0.45);
  relief.position.set(0, height * 0.54, depth * 0.5);
  g.add(relief);

  return g;
}

function makeMirrorUnit({ w = 0.72, h = 1.65, bentuk = 'Lengkung (Arch)', ukiran = 'Ukiran Jepara', led = false, mats }) {
  const g = new THREE.Group();
  const isCarved = ukiran === 'Ukiran Jepara';
  const frameThick = Math.min(w * 0.14, isCarved ? 0.068 : 0.05);
  const depth = 0.042;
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

  // Bingkai depan berlubang (agar kaca benar-benar masuk ke dalam bingkai)
  const frameWithHole = outerShape.clone();
  frameWithHole.holes.push(innerShape);
  const frameGeo = new THREE.ExtrudeGeometry(frameWithHole, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  frameGeo.translate(0, 0, -depth / 2);
  const frameMesh = new THREE.Mesh(frameGeo, mats.wood);
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  g.add(frameMesh);

  // Papan belakang kayu penutup
  const backGeo = new THREE.ExtrudeGeometry(outerShape, { depth: 0.012, bevelEnabled: false });
  backGeo.translate(0, 0, -depth / 2 - 0.006);
  const backMesh = new THREE.Mesh(backGeo, mats.dark);
  backMesh.castShadow = true;
  g.add(backMesh);

  // Kaca cermin cerah di bagian tengah bingkai
  const glassGeo = new THREE.ExtrudeGeometry(innerShape, { depth: 0.008, bevelEnabled: false });
  glassGeo.translate(0, 0, depth * 0.14);
  // Normalisasi UV agar tekstur kilau cermin tampil rapi di seluruh kaca
  const pos = glassGeo.attributes.position;
  const uv = glassGeo.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    uv.setXY(i, (pos.getX(i) + innerW / 2) / innerW, (pos.getY(i) + innerH / 2) / innerH);
  }
  uv.needsUpdate = true;
  const glassMesh = new THREE.Mesh(glassGeo, mats.mirror);
  g.add(glassMesh);

  // Mahkota Ukiran Jepara di puncak & ornamen sudut jika dipilih
  if (isCarved) {
    const crestH = Math.min(0.18, Math.max(0.1, w * 0.22));
    const crestW = bentuk === 'Oval' ? w * 0.64 : bentuk === 'Lengkung (Arch)' ? w * 0.72 : w * 0.92;
    const crest = createJeparaCrestMesh(crestW, crestH, 0.036, mats.wood, mats.gold);
    const crestY = bentuk === 'Persegi' ? h / 2 - 0.008 : h / 2 - crestH * 0.22;
    crest.position.set(0, crestY, 0.004);
    g.add(crest);

    // Ornamen sudut bawah untuk Persegi / Arch
    if (bentuk !== 'Oval') {
      [-1, 1].forEach((sx) => {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.02), mats.dark);
        corner.position.set(sx * (w / 2 - 0.035), -h / 2 + 0.035, depth / 2);
        g.add(corner);
      });
    }
  }

  // Lampu LED hangat di belakang bingkai
  if (led) {
    const haloShape =
      bentuk === 'Oval'
        ? createOvalShape(w + 0.09, h + 0.09)
        : bentuk === 'Lengkung (Arch)'
          ? createArchShape(w + 0.09, h + 0.09)
          : createRectShape(w + 0.09, h + 0.09);
    const haloGeo = new THREE.ShapeGeometry(haloShape);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.z = -depth / 2 - 0.015;
    g.add(halo);
  }

  return g;
}

/* ================================================================== */
/* KOMPONEN MODULAR FURNITUR 3D (KURSI, SOFA, MEJA, LEMARI, RIAS)     */
/* ================================================================== */
function makeChairMesh({ w = 0.52, h = 0.96, d = 0.48, opts = {}, mats }) {
  const g = new THREE.Group();
  const seatH = 0.45;
  const seatThick = 0.045;
  const legH = seatH - seatThick;
  const postW = 0.044;
  const hasJok = opts.bantalan !== 'Tanpa Jok';
  const hasArmrest = Boolean(opts.armrest);
  const isCarved = opts.ukiran === 'Ukiran Jepara';
  const sandaran = opts.sandaran || 'Jeruji';

  // 4 kaki
  const legGeo = isCarved
    ? new THREE.CylinderGeometry(postW * 0.55, postW * 0.36, legH, 10)
    : new THREE.BoxGeometry(postW, legH, postW);
  [
    [-w / 2 + postW / 2, -d / 2 + postW / 2],
    [w / 2 - postW / 2, -d / 2 + postW / 2],
    [-w / 2 + postW / 2, d / 2 - postW / 2],
    [w / 2 - postW / 2, d / 2 - postW / 2],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.dark);
    leg.position.set(lx, legH / 2, lz);
    leg.castShadow = true;
    g.add(leg);
  });

  // Dudukan kayu + apron depan
  const seat = new THREE.Mesh(new THREE.BoxGeometry(w, seatThick, d), mats.wood);
  seat.position.set(0, legH + seatThick / 2, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(w - 0.05, 0.055, d - 0.05), mats.dark);
  apron.position.set(0, legH - 0.025, 0);
  g.add(apron);

  // Jok busa
  const cushionH = hasJok ? 0.065 : 0;
  if (hasJok) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(w - 0.03, cushionH, d - 0.04), mats.cushion);
    cushion.position.set(0, seatH + cushionH / 2, 0.01);
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    g.add(cushion);
  }

  // Tiang sandaran belakang
  const backH = Math.max(0.28, h - seatH);
  const postGeo = new THREE.BoxGeometry(postW, backH, postW);
  [-1, 1].forEach((side) => {
    const post = new THREE.Mesh(postGeo, mats.dark);
    post.position.set(side * (w / 2 - postW / 2), seatH + backH / 2, -d / 2 + postW / 2);
    post.castShadow = true;
    g.add(post);
  });

  const topRail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, 0.046), mats.wood);
  topRail.position.set(0, h - 0.028, -d / 2 + postW / 2);
  topRail.castShadow = true;
  g.add(topRail);

  if (isCarved) {
    const crest = createJeparaCrestMesh(w * 0.88, Math.min(0.14, w * 0.24), 0.036, mats.wood, mats.gold);
    crest.position.set(0, h - 0.008, -d / 2 + postW / 2);
    g.add(crest);
  }

  // Isi sandaran: Jeruji / Panel Solid / Anyaman Rotan
  const innerW = Math.max(0.15, w - 2 * postW - 0.02);
  const innerH = Math.max(0.18, backH - 0.12);
  const innerY = seatH + 0.07 + innerH / 2;
  if (sandaran === 'Jeruji') {
    const count = Math.max(3, Math.min(6, Math.round(w / 0.1)));
    const slatGeo = new THREE.BoxGeometry(0.022, innerH, 0.02);
    for (let i = 0; i < count; i += 1) {
      const sx = -innerW / 2 + ((i + 0.5) * innerW) / count;
      const slat = new THREE.Mesh(slatGeo, mats.wood);
      slat.position.set(sx, innerY, -d / 2 + postW / 2);
      slat.castShadow = true;
      g.add(slat);
    }
  } else if (sandaran === 'Anyaman Rotan') {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(innerW, innerH, 0.022), mats.rattan);
    panel.position.set(0, innerY, -d / 2 + postW / 2);
    panel.castShadow = true;
    g.add(panel);
  } else {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(innerW, innerH, 0.03), mats.wood);
    panel.position.set(0, innerY, -d / 2 + postW / 2);
    panel.castShadow = true;
    g.add(panel);
    if (isCarved) {
      const med = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.015, 16), mats.gold);
      med.rotation.x = Math.PI / 2;
      med.position.set(0, innerY, -d / 2 + postW / 2 + 0.018);
      g.add(med);
    }
  }

  if (hasArmrest) {
    const armY = seatH + 0.21;
    [-1, 1].forEach((side) => {
      const ax = side * (w / 2 - postW / 2);
      const armTop = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, d - 0.04), mats.wood);
      armTop.position.set(ax, armY, 0);
      armTop.castShadow = true;
      g.add(armTop);

      const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.21, 0.04), mats.dark);
      armPost.position.set(ax, seatH + 0.105, d / 2 - 0.045);
      armPost.castShadow = true;
      g.add(armPost);
    });
  }

  return { mesh: g, seatSurfaceY: seatH + cushionH };
}

function makeSofaMesh({ w = 1.75, h = 0.9, d = 0.78, opts = {}, mats }) {
  const g = new THREE.Group();
  const legH = 0.14;
  const frameThick = 0.16;
  const hasJok = opts.bantalan !== 'Tanpa Jok';
  const cushionH = hasJok ? 0.15 : 0;
  const seatSurfaceY = legH + frameThick + cushionH;
  const segments = opts.dudukan === '2 Dudukan' ? 2 : 3;
  const hasArmrest = opts.armrest !== false;
  const isCarved = opts.ukiran === 'Ukiran Jepara';
  const armW = hasArmrest ? 0.11 : 0.045;
  const innerW = Math.max(0.6, w - armW * 2);

  const legGeo = isCarved
    ? new THREE.CylinderGeometry(0.036, 0.022, legH, 10)
    : new THREE.BoxGeometry(0.06, legH, 0.06);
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

  const frameBase = new THREE.Mesh(new THREE.BoxGeometry(w, frameThick, d), mats.wood);
  frameBase.position.set(0, legH + frameThick / 2, 0);
  frameBase.castShadow = true;
  frameBase.receiveShadow = true;
  g.add(frameBase);

  const backFrameH = Math.max(0.45, h - legH - 0.12);
  const backFrame = new THREE.Mesh(new THREE.BoxGeometry(w, backFrameH, 0.075), mats.wood);
  backFrame.position.set(0, legH + 0.12 + backFrameH / 2, -d / 2 + 0.038);
  backFrame.castShadow = true;
  g.add(backFrame);

  if (isCarved) {
    const crest = createJeparaCrestMesh(w * 0.62, 0.15, 0.045, mats.wood, mats.gold);
    crest.position.set(0, h - 0.02, -d / 2 + 0.038);
    g.add(crest);
  }

  if (hasArmrest) {
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(armW, 0.42, d - 0.04), mats.wood);
      arm.position.set(side * (w / 2 - armW / 2), legH + 0.28, 0);
      arm.castShadow = true;
      g.add(arm);
    });
  }

  if (hasJok) {
    const segW = innerW / segments - 0.015;
    for (let i = 0; i < segments; i += 1) {
      const sx = -innerW / 2 + ((i + 0.5) * innerW) / segments;
      const seatCush = new THREE.Mesh(new THREE.BoxGeometry(segW, cushionH, d - 0.12), mats.cushion);
      seatCush.position.set(sx, seatSurfaceY - cushionH / 2, 0.04);
      seatCush.castShadow = true;
      seatCush.receiveShadow = true;
      g.add(seatCush);

      const backCushH = Math.max(0.32, h - seatSurfaceY - 0.06);
      const backCush = new THREE.Mesh(new THREE.BoxGeometry(segW, backCushH, 0.13), mats.cushion);
      backCush.position.set(sx, seatSurfaceY + backCushH / 2, -d / 2 + 0.14);
      backCush.rotation.x = -0.1;
      backCush.castShadow = true;
      g.add(backCush);
    }
  } else {
    // Jika Tanpa Jok: jeruji kayu solid di sandaran belakang agar tidak polos
    const slats = Math.max(5, Math.round(innerW / 0.14));
    for (let i = 0; i < slats; i += 1) {
      const sx = -innerW / 2 + ((i + 0.5) * innerW) / slats;
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, backFrameH - 0.12, 0.025), mats.dark);
      slat.position.set(sx, legH + 0.12 + backFrameH / 2, -d / 2 + 0.085);
      g.add(slat);
    }
  }

  return { mesh: g, seatSurfaceY };
}

function makeTableMesh({ w = 1.5, h = 0.75, d = 0.8, opts = {}, mats }) {
  const g = new THREE.Group();
  const topThick = 0.05;
  const legH = Math.max(0.2, h - topThick);
  const apronH = Math.min(0.14, legH * 0.28);
  const isCarved = opts.ukiran === 'Ukiran Jepara';

  const top = new THREE.Mesh(new THREE.BoxGeometry(w, topThick, d), mats.wood);
  top.position.set(0, legH + topThick / 2, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, apronH, d - 0.12), mats.dark);
  apron.position.set(0, legH - apronH / 2, 0);
  apron.castShadow = true;
  g.add(apron);

  if (opts.laci === '2 Laci') {
    const dw = (w - 0.24) / 2 - 0.02;
    [-1, 1].forEach((side) => {
      const dx = side * (dw / 2 + 0.02);
      const front = new THREE.Mesh(new THREE.BoxGeometry(dw, apronH - 0.025, 0.022), mats.wood);
      front.position.set(dx, legH - apronH / 2, (d - 0.12) / 2 + 0.011);
      g.add(front);

      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 12), mats.gold);
      knob.position.set(dx, legH - apronH / 2, (d - 0.12) / 2 + 0.032);
      g.add(knob);
    });
  } else if (isCarved) {
    const ornament = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, apronH * 0.42, 0.02), mats.gold);
    ornament.position.set(0, legH - apronH / 2, (d - 0.12) / 2 + 0.008);
    g.add(ornament);
  }

  if (opts.kaki === 'Silang (X)') {
    [-1, 1].forEach((side) => {
      const lx = side * (w / 2 - 0.14);
      const diagLen = Math.hypot(legH, d - 0.18);
      const angle = Math.atan2(d - 0.18, legH);
      [-1, 1].forEach((dir) => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.055, diagLen, 0.055), mats.dark);
        beam.position.set(lx, legH / 2, 0);
        beam.rotation.x = dir * angle;
        beam.castShadow = true;
        g.add(beam);
      });
    });
  } else {
    const legGeo =
      opts.kaki === 'Ukir Klasik'
        ? new THREE.CylinderGeometry(0.044, 0.026, legH, 12)
        : new THREE.BoxGeometry(0.06, legH, 0.06);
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
  }

  if (opts.rakBawah) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 0.035, d - 0.16), mats.wood);
    shelf.position.set(0, legH * 0.28, 0);
    shelf.castShadow = true;
    g.add(shelf);
  }

  if (opts.versi === 'Meja Rias') {
    const mw = Math.min(w * 0.72, 0.68);
    const mh = 0.74;
    const mirror = makeMirrorUnit({
      w: mw,
      h: mh,
      bentuk: 'Lengkung (Arch)',
      ukiran: isCarved ? 'Ukiran Jepara' : 'Polos Minimalis',
      led: false,
      mats,
    });
    mirror.position.set(0, h + mh / 2 + 0.02, -d / 2 + 0.05);
    g.add(mirror);
  }

  return g;
}

function makeWardrobeMesh({ w = 1.55, h = 2.05, d = 0.58, opts = {}, mats }) {
  const g = new THREE.Group();
  const doors = Number(opts.pintu || 3);
  const isSliding = opts.mekanisme === 'Geser (Sliding)';
  const isCarved = opts.ukiran === 'Ukiran Jepara';
  const plinth = 0.08;
  const drawerH = opts.laci ? 0.28 : 0;

  const base = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, plinth, d - 0.04), mats.dark);
  base.position.set(0, plinth / 2, 0);
  g.add(base);

  const bodyH = h - plinth - 0.06;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), mats.wood);
  body.position.set(0, plinth + bodyH / 2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.06, d + 0.06), mats.dark);
  crown.position.set(0, h - 0.03, 0);
  crown.castShadow = true;
  g.add(crown);

  if (isCarved) {
    const crest = createJeparaCrestMesh(w * 0.85, 0.18, 0.045, mats.wood, mats.gold);
    crest.position.set(0, h - 0.005, d / 2 - 0.02);
    g.add(crest);
  }

  const doorH = bodyH - drawerH - 0.06;
  const doorW = (w - 0.06) / doors;
  const midIdx = Math.floor(doors / 2);

  for (let i = 0; i < doors; i += 1) {
    const dx = -w / 2 + 0.03 + (i + 0.5) * doorW;
    const isMirror = Boolean(opts.cermin) && i === midIdx;
    const zOffset = isSliding && i % 2 === 1 ? 0.026 : 0.012;

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(doorW - 0.015, doorH, 0.024),
      isMirror ? mats.mirror : mats.wood,
    );
    door.position.set(dx, plinth + drawerH + 0.03 + doorH / 2, d / 2 + zOffset);
    door.castShadow = true;
    g.add(door);

    // Bingkai profil pintu
    if (!isMirror) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.09, doorH - 0.14, 0.01), mats.dark);
      trim.position.set(dx, plinth + drawerH + 0.03 + doorH / 2, d / 2 + zOffset + 0.012);
      g.add(trim);
    }

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.16, 0.024), mats.gold);
    handle.position.set(
      dx + (i % 2 === 0 ? doorW * 0.34 : -doorW * 0.34),
      plinth + drawerH + doorH * 0.52,
      d / 2 + zOffset + 0.022,
    );
    g.add(handle);
  }

  if (opts.laci) {
    const dw = (w - 0.08) / 2;
    [-1, 1].forEach((side) => {
      const dx = side * (dw / 2);
      const drawer = new THREE.Mesh(new THREE.BoxGeometry(dw - 0.02, drawerH - 0.03, 0.025), mats.dark);
      drawer.position.set(dx, plinth + drawerH / 2, d / 2 + 0.012);
      g.add(drawer);

      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), mats.gold);
      knob.position.set(dx, plinth + drawerH / 2, d / 2 + 0.032);
      g.add(knob);
    });
  }

  return g;
}

function makeVanityUnit({ w = 0.9, d = 0.46, isCarved = false, mats }) {
  const g = new THREE.Group();
  const tableH = 0.74;
  g.add(makeTableMesh({ w, h: tableH, d, opts: { laci: '2 Laci', ukiran: isCarved ? 'Ukiran Jepara' : 'Polos' }, mats }));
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
    const step = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, stepH, d * 0.64), mats.dark);
    step.position.set(0, stepH / 2, -d * 0.24);
    step.castShadow = true;
    step.receiveShadow = true;
    g.add(step);
  }

  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.1, d * 0.56), mats.dark);
  base.position.set(0, 0.05, d * 0.18);
  base.castShadow = true;
  g.add(base);

  const bodyH = h - 0.18;
  const bodyW = isPodium ? w * 0.72 : w * 0.86;
  const body = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, d * 0.44), mats.wood);
  body.position.set(0, 0.1 + bodyH / 2, d * 0.18);
  body.castShadow = true;
  g.add(body);

  // Pilar depan kiri-kanan
  [-1, 1].forEach((side) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.09, bodyH, 0.09), mats.dark);
    col.position.set(side * (bodyW / 2 + 0.02), 0.1 + bodyH / 2, d * 0.36);
    col.castShadow = true;
    g.add(col);
  });

  // Panel depan & ornamen ukir
  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.76, bodyH * 0.72, 0.02), mats.dark);
  frontPanel.position.set(0, 0.1 + bodyH * 0.5, d * 0.41);
  g.add(frontPanel);

  if (isCarved) {
    const crest = createJeparaCrestMesh(w * 0.82, 0.14, 0.035, mats.wood, mats.gold);
    crest.position.set(0, h - 0.06, d * 0.41);
    g.add(crest);
    const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 20), mats.gold);
    medal.rotation.x = Math.PI / 2;
    medal.position.set(0, 0.1 + bodyH * 0.52, d * 0.425);
    g.add(medal);
  }

  // Papan baca miring & mikrofon
  const lectern = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.05, d * 0.58), mats.wood);
  lectern.position.set(0, h - 0.04, d * 0.18);
  lectern.rotation.x = -0.18;
  lectern.castShadow = true;
  g.add(lectern);

  const micMat = new THREE.MeshStandardMaterial({ color: 0x22201e, roughness: 0.4 });
  const micStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), micMat);
  micStem.position.set(w * 0.22, h + 0.07, d * 0.12);
  micStem.rotation.x = -0.35;
  g.add(micStem);

  return { mesh: g, stepH };
}

function detectLainnyaKind(name = '') {
  const s = String(name).toLowerCase();
  if (/(mimbar|podium|khotbah|khutbah|ceramah|pidato)/.test(s)) return 'mimbar';
  if (/(gazebo|saung|pendopo|bale)/.test(s)) return 'gazebo';
  if (/(kasir|bar|kafe|cafe|kopi|resepsionis|counter|resepsi)/.test(s)) return 'kasir';
  if (/(rak|buku|display|sepatu|pajang|etalase|perpustakaan)/.test(s)) return 'rak';
  if (/(tingkat|susun|bunk|ranjang\s?anak)/.test(s)) return 'dipan_tingkat';
  if (/(tangga|railing|undak)/.test(s)) return 'tangga';
  return 'kabinet';
}

/* ================================================================== */
/* BUILDER UTAMA SCENE 3D (SINKRON 100% DENGAN SEMUA OPSI CUSTOM)     */
/* ================================================================== */
function buildSceneContent({ type, dims = {}, opts = {}, finish, sheen, mats }) {
  const group = new THREE.Group();
  let sitSpot = null;
  let standSpot = { x: 1.0, y: 0, z: 0.15, rotY: 0 };

  if (type === 'kursi') {
    const w = (Number(dims.w) || 54) / 100;
    const h = (Number(dims.h) || 96) / 100;
    const d = 0.5;
    const { mesh, seatSurfaceY } = makeChairMesh({ w, h, d, opts, mats });
    group.add(mesh);
    sitSpot = { x: 0, z: -0.07, seatY: seatSurfaceY, rotY: 0 };
    standSpot = { x: w / 2 + 0.45, y: 0, z: 0.06, rotY: 0 };
  } else if (type === 'sofa') {
    const w = (Number(dims.w) || 175) / 100;
    const h = (Number(dims.h) || 90) / 100;
    const d = (Number(dims.d) || 78) / 100;
    const { mesh, seatSurfaceY } = makeSofaMesh({ w, h, d, opts, mats });
    group.add(mesh);
    sitSpot = { x: 0, z: 0.03, seatY: seatSurfaceY, rotY: 0 };
    standSpot = { x: w / 2 + 0.48, y: 0, z: 0.12, rotY: 0 };
  } else if (type === 'meja') {
    const w = (Number(dims.w) || 150) / 100;
    const h = (Number(dims.h) || 75) / 100;
    const d = (Number(dims.d) || 80) / 100;
    group.add(makeTableMesh({ w, h, d, opts, mats }));
    standSpot = { x: w / 2 + 0.48, y: 0, z: 0.1, rotY: 0 };
  } else if (type === 'cermin') {
    const w = (Number(dims.w) || 72) / 100;
    const h = (Number(dims.h) || 165) / 100;
    const isStanding = opts.pemasangan === 'Berdiri (Standing)';
    const isVanity = opts.pemasangan === 'Meja Rias';

    const mirrorUnit = makeMirrorUnit({
      w,
      h,
      bentuk: opts.bentuk || 'Lengkung (Arch)',
      ukiran: opts.ukiran || 'Ukiran Jepara',
      led: Boolean(opts.led),
      mats,
    });

    if (isStanding) {
      mirrorUnit.position.set(0, h / 2 + 0.01, 0);
      mirrorUnit.rotation.x = -0.12;
      group.add(mirrorUnit);

      // Kaki penyangga belakang (kickstand) yang kokoh
      const standH = h * 0.78;
      [-1, 1].forEach((side) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.036, standH, 0.036), mats.dark);
        leg.position.set(side * (w * 0.34), standH * 0.47, -0.25);
        leg.rotation.x = 0.28;
        leg.castShadow = true;
        group.add(leg);
      });
      const tie = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.032, 0.032), mats.dark);
      tie.position.set(0, 0.25, -0.34);
      group.add(tie);
    } else if (isVanity) {
      const tableW = Math.max(w + 0.2, 0.9);
      group.add(makeTableMesh({ w: tableW, h: 0.74, d: 0.46, opts: { laci: '2 Laci', ukiran: opts.ukiran }, mats }));
      mirrorUnit.position.set(0, 0.76 + h / 2, -0.18);
      group.add(mirrorUnit);
    } else {
      // Cermin Dinding dengan papan dinding tipis di belakang
      const wallH = Math.max(h + 0.85, 2.1);
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.9, wallH, 0.035),
        new THREE.MeshStandardMaterial({ color: 0xf0e8dc, roughness: 0.94 }),
      );
      wall.position.set(0, wallH / 2, -0.06);
      wall.receiveShadow = true;
      group.add(wall);

      mirrorUnit.position.set(0, Math.max(1.22, h / 2 + 0.4), 0);
      group.add(mirrorUnit);
    }

    standSpot = { x: w / 2 + 0.46, y: 0, z: 0.22, rotY: -0.25 };
  } else if (type === 'lemari') {
    const w = (Number(dims.w) || 155) / 100;
    const h = (Number(dims.h) || 205) / 100;
    const d = (Number(dims.d) || 58) / 100;
    group.add(makeWardrobeMesh({ w, h, d, opts, mats }));
    standSpot = { x: w / 2 + 0.48, y: 0, z: 0.15, rotY: 0 };
  } else if (type === 'kamar') {
    // Sinkron 100% dengan getKamarLayout (Rias + Nakas + Ranjang + Nakas + Lemari)
    const { bw, headH, items, gap, totalWidth } = getKamarLayout(opts);
    const totalM = totalWidth / 100;
    const gapM = gap / 100;
    const wallZ = -1.04; // Semua furnitur sejajar rapi di garis dinding belakang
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
        const body = new THREE.Mesh(new THREE.BoxGeometry(unitW, nkH - 0.06, 0.42), mats.wood);
        body.position.set(0, 0.06 + (nkH - 0.06) / 2, 0);
        body.castShadow = true;
        nk.add(body);

        const drawer = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.07, 0.16, 0.02), mats.dark);
        drawer.position.set(0, 0.34, 0.215);
        nk.add(drawer);

        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), mats.gold);
        knob.position.set(0, 0.34, 0.235);
        nk.add(knob);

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
        const mattH = 0.2;
        bedCenterX = cx;
        bedSeatY = frameH + mattH;
        bedFrontZ = wallZ + bedL;

        const bedG = new THREE.Group();
        bedG.position.set(cx, 0, wallZ + bedL / 2);

        // Rangka dipan
        const frame = new THREE.Mesh(new THREE.BoxGeometry(unitW, frameH, bedL), mats.wood);
        frame.position.set(0, frameH / 2, 0);
        frame.castShadow = true;
        frame.receiveShadow = true;
        bedG.add(frame);

        // Laci penyimpanan di bawah dipan (depan & samping agar jelas terlihat)
        if (opts.laciDipan) {
          const frontDw = (unitW - 0.2) / 2;
          [-1, 1].forEach((side) => {
            const dr = new THREE.Mesh(new THREE.BoxGeometry(frontDw - 0.03, 0.18, 0.024), mats.dark);
            dr.position.set(side * (frontDw / 2), 0.17, bedL / 2 + 0.012);
            bedG.add(dr);

            const kb = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), mats.gold);
            kb.position.set(side * (frontDw / 2), 0.17, bedL / 2 + 0.034);
            bedG.add(kb);
          });
          [-0.45, 0.45].forEach((sz) => {
            const sideDr = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.18, 0.72), mats.dark);
            sideDr.position.set(unitW / 2 + 0.012, 0.17, sz);
            bedG.add(sideDr);
          });
        }

        // Kepala ranjang
        const head = new THREE.Mesh(new THREE.BoxGeometry(unitW + 0.04, headHM, 0.09), mats.wood);
        head.position.set(0, headHM / 2, -bedL / 2 + 0.045);
        head.castShadow = true;
        bedG.add(head);

        if (opts.headboard === 'Busa Jok') {
          const pad = new THREE.Mesh(new THREE.BoxGeometry(bedM - 0.06, headHM - 0.56, 0.07), mats.cushion);
          pad.position.set(0, frameH + 0.22 + (headHM - 0.56) / 2, -bedL / 2 + 0.1);
          bedG.add(pad);
        } else if (isCarved) {
          const crest = createJeparaCrestMesh(unitW * 0.85, 0.22, 0.045, mats.wood, mats.gold);
          crest.position.set(0, headHM - 0.01, -bedL / 2 + 0.045);
          bedG.add(crest);
        }

        // Kasur, selimut, bantal
        const mattMat = new THREE.MeshStandardMaterial({ color: 0xf7f3ec, roughness: 0.86 });
        const matt = new THREE.Mesh(new THREE.BoxGeometry(bedM, mattH, 1.96), mattMat);
        matt.position.set(0, frameH + mattH / 2, 0.02);
        matt.castShadow = true;
        matt.receiveShadow = true;
        bedG.add(matt);

        const blanket = new THREE.Mesh(
          new THREE.BoxGeometry(bedM + 0.025, 0.045, 1.16),
          new THREE.MeshStandardMaterial({ color: 0x7e997c, roughness: 0.88 }),
        );
        blanket.position.set(0, frameH + mattH + 0.015, 0.42);
        bedG.add(blanket);

        const pillowCount = bw <= 120 ? 1 : 2;
        for (let p = 0; p < pillowCount; p += 1) {
          const px = pillowCount === 1 ? 0 : (p === 0 ? -1 : 1) * (bedM * 0.24);
          const pillow = new THREE.Mesh(new THREE.BoxGeometry(pillowCount === 1 ? bedM * 0.55 : bedM * 0.38, 0.12, 0.36), mattMat);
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
      sandaran: 'Jeruji',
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
    const w = (Number(dims.w) || 260) / 100;
    const h = (Number(dims.h) || 225) / 100;
    const d = (Number(dims.d) || 60) / 100;
    const baseH = 0.85;
    const upperH = 0.72;
    const isCarved = opts.gaya === 'Ukiran Jepara';
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf1ebe0, roughness: 0.24 });

    // Backsplash dinding dapur
    const splash = new THREE.Mesh(
      new THREE.BoxGeometry(w, h - baseH, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.9 }),
    );
    splash.position.set(0, baseH + (h - baseH) / 2, -d / 2 + 0.015);
    group.add(splash);

    // Kabinet bawah + pintu-pintu
    const baseCab = new THREE.Mesh(new THREE.BoxGeometry(w, baseH - 0.04, d), mats.wood);
    baseCab.position.set(0, (baseH - 0.04) / 2, 0);
    baseCab.castShadow = true;
    baseCab.receiveShadow = true;
    group.add(baseCab);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.045, d + 0.04), marbleMat);
    counter.position.set(0, baseH - 0.02, 0.01);
    counter.castShadow = true;
    group.add(counter);

    // Kompor & keran air di atas meja dapur
    const stove = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.025, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x262321, roughness: 0.35 }),
    );
    stove.position.set(w * 0.22, baseH + 0.014, 0);
    group.add(stove);

    const faucet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.015, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: 0x9e9a94, metalness: 0.7, roughness: 0.25 }),
    );
    faucet.position.set(-w * 0.25, baseH + 0.11, -d * 0.25);
    group.add(faucet);

    const doors = Math.max(3, Math.min(7, Math.round(w / 0.52)));
    const doorW = (w - 0.06) / doors;
    for (let i = 0; i < doors; i += 1) {
      const dx = -w / 2 + 0.03 + (i + 0.5) * doorW;
      const bDoor = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.018, baseH - 0.12, 0.02), mats.dark);
      bDoor.position.set(dx, (baseH - 0.05) / 2, d / 2 + 0.01);
      group.add(bDoor);
      const hdl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.015, 0.02), mats.gold);
      hdl.position.set(dx, baseH - 0.16, d / 2 + 0.025);
      group.add(hdl);
    }

    if (opts.kabinetAtas) {
      const uDepth = d * 0.56;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(w, upperH, uDepth), mats.wood);
      upper.position.set(0, h - upperH / 2, -d / 2 + uDepth / 2);
      upper.castShadow = true;
      group.add(upper);

      const midDoor = Math.floor(doors / 2);
      for (let i = 0; i < doors; i += 1) {
        const dx = -w / 2 + 0.03 + (i + 0.5) * doorW;
        const uDoor = new THREE.Mesh(
          new THREE.BoxGeometry(doorW - 0.018, upperH - 0.06, 0.02),
          i === midDoor ? mats.mirror : mats.wood,
        );
        uDoor.position.set(dx, h - upperH / 2, -d / 2 + uDepth + 0.01);
        group.add(uDoor);
      }

      if (isCarved) {
        const crest = createJeparaCrestMesh(w * 0.58, 0.14, 0.035, mats.wood, mats.gold);
        crest.position.set(0, h - 0.005, -d / 2 + uDepth);
        group.add(crest);
      }
    }

    // Sayap Sudut L & Huruf U
    if (opts.bentuk === 'Sudut (L)' || opts.bentuk === 'Huruf U') {
      const wingL = Math.min(1.4, w * 0.48);
      const sides = opts.bentuk === 'Huruf U' ? [-1, 1] : [1];
      sides.forEach((side) => {
        const wx = side * (w / 2 - d / 2);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(d, baseH - 0.04, wingL), mats.wood);
        wing.position.set(wx, (baseH - 0.04) / 2, d / 2 + wingL / 2);
        wing.castShadow = true;
        group.add(wing);

        const wingTop = new THREE.Mesh(new THREE.BoxGeometry(d + 0.04, 0.045, wingL + 0.02), marbleMat);
        wingTop.position.set(wx, baseH - 0.02, d / 2 + wingL / 2);
        group.add(wingTop);
      });
    }

    if (opts.minibar) {
      const barW = Math.min(w * 0.58, 1.6);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(barW, 0.92, 0.5), mats.wood);
      bar.position.set(-w * 0.1, 0.46, d + 0.85);
      bar.castShadow = true;
      group.add(bar);

      const barTop = new THREE.Mesh(new THREE.BoxGeometry(barW + 0.08, 0.05, 0.58), marbleMat);
      barTop.position.set(-w * 0.1, 0.94, d + 0.85);
      group.add(barTop);
    }

    standSpot = { x: w / 2 + 0.52, y: 0, z: 0.45, rotY: 0 };
  } else if (type === 'buffet') {
    const w = (Number(dims.w) || 180) / 100;
    const h = (Number(dims.h) || 68) / 100;
    const d = (Number(dims.d) || 45) / 100;
    const isBackdrop = opts.model === 'Backdrop TV + Rak';
    const credH = isBackdrop ? 0.58 : Math.min(0.85, h);
    const cols = Math.max(3, Math.min(5, Math.round(w / 0.5)));

    const cred = new THREE.Mesh(new THREE.BoxGeometry(w, credH - 0.08, d), mats.wood);
    cred.position.set(0, 0.08 + (credH - 0.08) / 2, 0);
    cred.castShadow = true;
    cred.receiveShadow = true;
    group.add(cred);

    // Kaki buffet
    [-w / 2 + 0.06, w / 2 - 0.06].forEach((lx) => {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, d - 0.06), mats.dark);
      foot.position.set(lx, 0.04, 0);
      group.add(foot);
    });

    // Pintu-pintu buffet
    const cw = (w - 0.08) / cols;
    for (let i = 0; i < cols; i += 1) {
      const dx = -w / 2 + 0.04 + (i + 0.5) * cw;
      const door = new THREE.Mesh(new THREE.BoxGeometry(cw - 0.02, credH - 0.16, 0.02), mats.dark);
      door.position.set(dx, 0.08 + (credH - 0.08) / 2, d / 2 + 0.01);
      group.add(door);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), mats.gold);
      knob.position.set(dx, credH - 0.12, d / 2 + 0.03);
      group.add(knob);
    }

    if (isBackdrop) {
      const panelH = Math.max(1.6, h);
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, panelH, 0.05), mats.wood);
      back.position.set(0, panelH / 2, -d / 2 + 0.025);
      back.castShadow = true;
      group.add(back);

      // Kisi-kisi vertikal
      const slatCount = 14;
      for (let i = 0; i < slatCount; i += 1) {
        const sx = -w / 2 + 0.06 + (i * (w - 0.12)) / (slatCount - 1);
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.025, panelH - 0.08, 0.02), mats.dark);
        slat.position.set(sx, panelH / 2, -d / 2 + 0.055);
        group.add(slat);
      }

      const tv = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.54, panelH * 0.36, 0.045),
        new THREE.MeshStandardMaterial({ color: 0x1a1918, roughness: 0.22 }),
      );
      tv.position.set(0, credH + panelH * 0.3, -d / 2 + 0.085);
      group.add(tv);
    }

    // Rak pajangan samping
    if (opts.rakPajang) {
      const rackH = isBackdrop ? Math.max(1.6, h) : Math.max(1.45, credH + 0.85);
      const rackW = 0.42;
      const rx = w / 2 + rackW / 2 + 0.02;
      const rackBack = new THREE.Mesh(new THREE.BoxGeometry(rackW, rackH, 0.03), mats.dark);
      rackBack.position.set(rx, rackH / 2, -d / 2 + 0.02);
      group.add(rackBack);

      [-1, 1].forEach((side) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, rackH, d * 0.85), mats.wood);
        post.position.set(rx + side * (rackW / 2 - 0.02), rackH / 2, 0);
        post.castShadow = true;
        group.add(post);
      });
      for (let s = 0; s < 5; s += 1) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(rackW - 0.04, 0.03, d * 0.82), mats.wood);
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
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.045, h, 0.09), mats.wood);
        slat.position.set(sx, h / 2, 0);
        slat.castShadow = true;
        group.add(slat);
      }
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.07, 0.11), mats.dark);
      topBar.position.set(0, h - 0.035, 0);
      group.add(topBar);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.07, 0.11), mats.dark);
      botBar.position.set(0, 0.035, 0);
      group.add(botBar);

      if (opts.kisi) {
        [0.36, 0.64].forEach((ratio) => {
          const shelf = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.045, 0.22), mats.wood);
          shelf.position.set(0, h * ratio, 0.04);
          shelf.castShadow = true;
          group.add(shelf);
        });
      }
    } else {
      const leaves = opts.model === 'Pintu 2 Daun' ? 2 : 1;
      // Kusen pintu
      const kusen = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.11), mats.dark);
      kusen.position.set(0, h / 2, 0);
      kusen.castShadow = true;
      group.add(kusen);

      const leafW = (w - 0.12) / leaves;
      for (let i = 0; i < leaves; i += 1) {
        const dx = -w / 2 + 0.06 + (i + 0.5) * leafW;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.02, h - 0.08, 0.05), mats.wood);
        leaf.position.set(dx, (h - 0.04) / 2, 0.04);
        group.add(leaf);

        const topPanel = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.14, h * 0.42, 0.02), mats.dark);
        topPanel.position.set(dx, h * 0.66, 0.065);
        group.add(topPanel);

        const botPanel = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.14, h * 0.28, 0.02), mats.dark);
        botPanel.position.set(dx, h * 0.24, 0.065);
        group.add(botPanel);

        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 0.03), mats.gold);
        handle.position.set(
          leaves === 2 ? dx + (i === 0 ? leafW * 0.38 : -leafW * 0.38) : dx + leafW * 0.38,
          h * 0.48,
          0.08,
        );
        group.add(handle);
      }

      if (isCarved) {
        const crest = createJeparaCrestMesh(w * 0.85, 0.2, 0.05, mats.wood, mats.gold);
        crest.position.set(0, h - 0.01, 0.03);
        group.add(crest);
      }
    }

    standSpot = { x: w / 2 + 0.48, y: 0, z: 0.18, rotY: 0 };
  } else {
    // BEBAS REQUEST (lainnya) — Mendukung semua replika 2D secara 3D!
    const kind = detectLainnyaKind(opts.jenisBebas);
    const w = (Number(dims.w) || 180) / 100;
    const d = (Number(dims.d) || 68) / 100;
    const h = (Number(dims.h) || 110) / 100;

    if (kind === 'mimbar') {
      const { mesh, stepH } = makeMimbarMesh({ w, d, h, opts, mats });
      group.add(mesh);
      standSpot = { x: 0, y: stepH, z: -d * 0.26, rotY: 0 };
    } else if (kind === 'gazebo') {
      const deckY = 0.28;
      const eaveY = h * 0.66;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), mats.wood);
      deck.position.set(0, deckY, 0);
      deck.castShadow = true;
      group.add(deck);

      // 4 tiang soko + umpak batu
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a8278, roughness: 0.9 });
      [
        [-w / 2 + 0.1, -d / 2 + 0.1],
        [w / 2 - 0.1, -d / 2 + 0.1],
        [-w / 2 + 0.1, d / 2 - 0.1],
        [w / 2 - 0.1, d / 2 - 0.1],
      ].forEach(([px, pz]) => {
        const stone = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), stoneMat);
        stone.position.set(px, 0.06, pz);
        group.add(stone);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, eaveY, 0.11), mats.wood);
        post.position.set(px, eaveY / 2, pz);
        post.castShadow = true;
        group.add(post);
      });

      // Pagar 3 sisi (depan terbuka untuk akses masuk)
      const railH = 0.45;
      const backRail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.06, 0.05), mats.dark);
      backRail.position.set(0, deckY + railH, -d / 2 + 0.1);
      group.add(backRail);
      [-1, 1].forEach((side) => {
        const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, d - 0.2), mats.dark);
        sideRail.position.set(side * (w / 2 - 0.1), deckY + railH, 0);
        group.add(sideRail);
      });

      // Atap Joglo limasan 2 tingkat
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x874325, roughness: 0.78 });
      const lowerRoof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(w, d) * 0.82, h * 0.26, 4),
        roofMat,
      );
      lowerRoof.rotation.y = Math.PI / 4;
      lowerRoof.position.set(0, eaveY + h * 0.12, 0);
      lowerRoof.castShadow = true;
      group.add(lowerRoof);

      const topRoof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(w, d) * 0.42, h * 0.22, 4),
        roofMat,
      );
      topRoof.rotation.y = Math.PI / 4;
      topRoof.position.set(0, eaveY + h * 0.26, 0);
      group.add(topRoof);

      standSpot = { x: w / 2 + 0.65, y: 0, z: d / 2, rotY: 0 };
    } else if (kind === 'kasir') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.06, d), mats.wood);
      body.position.set(0, (h - 0.06) / 2, 0);
      body.castShadow = true;
      group.add(body);

      const slats = Math.max(8, Math.round(w / 0.12));
      for (let i = 0; i < slats; i += 1) {
        const sx = -w / 2 + 0.04 + (i * (w - 0.08)) / (slats - 1);
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.025, h - 0.12, 0.02), mats.dark);
        slat.position.set(sx, (h - 0.06) / 2, d / 2 + 0.01);
        group.add(slat);
      }

      const top = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.08, 0.06, d + 0.1),
        new THREE.MeshStandardMaterial({ color: 0xf1ebe0, roughness: 0.25 }),
      );
      top.position.set(0, h - 0.03, 0.02);
      group.add(top);

      // Monitor kasir POS
      const monitor = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.22, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x242120, roughness: 0.3 }),
      );
      monitor.position.set(w * 0.22, h + 0.16, 0);
      group.add(monitor);

      standSpot = { x: -w * 0.15, y: 0, z: -d / 2 - 0.36, rotY: 0 };
    } else if (kind === 'rak') {
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), mats.dark);
      back.position.set(0, h / 2, -d / 2 + 0.015);
      group.add(back);
      [-1, 1].forEach((side) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.04, h, d), mats.wood);
        wall.position.set(side * (w / 2 - 0.02), h / 2, 0);
        wall.castShadow = true;
        group.add(wall);
      });
      const cabH = h * 0.26;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, cabH, d - 0.02), mats.wood);
      cab.position.set(0, cabH / 2, 0);
      group.add(cab);

      const bookColors = [0x8c3b2b, 0x3e5c48, 0xb8893a, 0x4a5b73];
      for (let s = 0; s < 5; s += 1) {
        const sy = cabH + (s * (h - cabH - 0.04)) / 4;
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.035, d - 0.02), mats.wood);
        shelf.position.set(0, sy, 0);
        group.add(shelf);
        if (s < 4) {
          for (let b = 0; b < 4; b += 1) {
            const book = new THREE.Mesh(
              new THREE.BoxGeometry(0.05, 0.22, 0.18),
              new THREE.MeshStandardMaterial({ color: bookColors[(b + s) % bookColors.length], roughness: 0.75 }),
            );
            book.position.set(-w / 2 + 0.14 + b * 0.075, sy + 0.13, 0);
            group.add(book);
          }
        }
      }
      standSpot = { x: w / 2 + 0.48, y: 0, z: 0.15, rotY: 0 };
    } else if (kind === 'dipan_tingkat') {
      const mattMat = new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.85 });
      [
        [-w / 2 + 0.04, -d / 2 + 0.04],
        [w / 2 - 0.04, -d / 2 + 0.04],
        [-w / 2 + 0.04, d / 2 - 0.04],
        [w / 2 - 0.04, d / 2 - 0.04],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.08), mats.wood);
        post.position.set(px, h / 2, pz);
        post.castShadow = true;
        group.add(post);
      });
      [0.34, h * 0.65].forEach((yLvl, idx) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.14, d - 0.04), mats.wood);
        frame.position.set(0, yLvl, 0);
        group.add(frame);
        const matt = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, 0.16, d - 0.12), mattMat);
        matt.position.set(0, yLvl + 0.14, 0);
        group.add(matt);
        if (idx === 1) {
          const guard = new THREE.Mesh(new THREE.BoxGeometry(w * 0.66, 0.06, 0.04), mats.dark);
          guard.position.set(-w * 0.12, yLvl + 0.34, d / 2 - 0.04);
          group.add(guard);
        }
      });
      // Tangga naik di sisi kanan depan
      [-0.14, 0.14].forEach((lx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, h * 0.72, 0.04), mats.dark);
        rail.position.set(w / 2 - 0.3 + lx, h * 0.36, d / 2 + 0.02);
        group.add(rail);
      });
      for (let r = 1; r <= 4; r += 1) {
        const rung = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.04), mats.wood);
        rung.position.set(w / 2 - 0.3, (r * h * 0.68) / 4.5, d / 2 + 0.02);
        group.add(rung);
      }
      standSpot = { x: w / 2 + 0.52, y: 0, z: 0.2, rotY: 0 };
    } else if (kind === 'tangga') {
      const steps = 7;
      const stepW = w / steps;
      const stepH = h / steps;
      for (let i = 0; i < steps; i += 1) {
        const curH = (i + 1) * stepH;
        const riser = new THREE.Mesh(new THREE.BoxGeometry(stepW, curH, d), mats.dark);
        riser.position.set(-w / 2 + (i + 0.5) * stepW, curH / 2, 0);
        riser.castShadow = true;
        group.add(riser);

        const tread = new THREE.Mesh(new THREE.BoxGeometry(stepW + 0.03, 0.045, d + 0.04), mats.wood);
        tread.position.set(-w / 2 + (i + 0.5) * stepW, curH, 0);
        group.add(tread);

        const bal = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.82, 0.035), mats.wood);
        bal.position.set(-w / 2 + (i + 0.5) * stepW, curH + 0.41, d / 2 - 0.04);
        group.add(bal);
      }
      standSpot = { x: -w / 2 - 0.52, y: 0, z: 0.25, rotY: 0 };
    } else {
      // Kabinet custom serbaguna (rak atas terbuka + 2 pintu bawah)
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.1, d), mats.wood);
      body.position.set(0, 0.08 + (h - 0.1) / 2, 0);
      body.castShadow = true;
      group.add(body);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.05, d + 0.06), mats.dark);
      top.position.set(0, h, 0);
      group.add(top);
      [-1, 1].forEach((side) => {
        const door = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - 0.06, h * 0.55, 0.02), mats.dark);
        door.position.set(side * (w / 4), h * 0.35, d / 2 + 0.01);
        group.add(door);
      });
      standSpot = { x: w / 2 + 0.48, y: 0, z: 0.15, rotY: 0 };
    }
  }

  return { group, sitSpot, standSpot };
}

/* ================================================================== */
/* MANEKIN 3D ARTIKULASI (TINGGI 145–195 CM, BERDIRI / DUDUK PAS)     */
/* ================================================================== */
function createPersonMannequin({ heightCm = 170, pose = 'standing', seatY = 0.46 }) {
  const root = new THREE.Group();
  const scale = Math.max(145, Math.min(195, Number(heightCm) || 170)) / 170;

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3b18c, roughness: 0.52 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2b5b84, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.72 });

  const shinLen = 0.43;
  const thighLen = 0.4;
  const torsoLen = 0.48;
  const headR = 0.112;
  const isSitting = pose === 'sitting';

  const pelvisLocalY = isSitting ? seatY / scale + 0.07 : shinLen + thighLen;

  const pelvis = new THREE.Group();
  pelvis.position.set(0, pelvisLocalY, 0);
  root.add(pelvis);

  const hipMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.2), pantsMat);
  hipMesh.castShadow = true;
  pelvis.add(hipMesh);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, torsoLen, 0.21), shirtMat);
  torso.position.set(0, 0.07 + torsoLen / 2, 0);
  torso.castShadow = true;
  pelvis.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(headR, 20, 20), skinMat);
  head.position.set(0, 0.07 + torsoLen + headR + 0.032, 0);
  head.castShadow = true;
  pelvis.add(head);

  let kneeRotX = Math.PI / 2;
  if (isSitting) {
    const kneeWorldY = (pelvisLocalY - 0.04) * scale;
    const availH = kneeWorldY - 0.03 * scale;
    const fullShinWorld = shinLen * scale;
    if (availH < fullShinWorld) {
      const tilt = Math.acos(Math.max(0.4, availH / fullShinWorld));
      kneeRotX = Math.PI / 2 - tilt;
    }
  }

  [-1, 1].forEach((side) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.225, 0.07 + torsoLen - 0.04, 0);
    armGroup.rotation.x = isSitting ? -0.45 : -0.05;

    const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.4, 6, 10), skinMat);
    armMesh.position.set(0, -0.24, 0);
    armMesh.castShadow = true;
    armGroup.add(armMesh);
    pelvis.add(armGroup);

    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.092, -0.04, 0);
    hipJoint.rotation.x = isSitting ? -Math.PI / 2 : 0;

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, thighLen - 0.08, 6, 10), pantsMat);
    thigh.position.set(0, -thighLen / 2, 0);
    thigh.castShadow = true;
    hipJoint.add(thigh);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -thighLen, 0);
    kneeJoint.rotation.x = isSitting ? kneeRotX : 0;

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, shinLen - 0.08, 6, 10), pantsMat);
    shin.position.set(0, -shinLen / 2, 0);
    shin.castShadow = true;
    kneeJoint.add(shin);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.055, 0.22), pantsMat);
    foot.position.set(0, -shinLen + 0.02, 0.05);
    foot.castShadow = true;
    kneeJoint.add(foot);

    hipJoint.add(kneeJoint);
    pelvis.add(hipJoint);
  });

  root.scale.setScalar(scale);
  return root;
}

export default function Furniture3DPreview({
  type,
  dims,
  opts,
  finish,
  sheen = 'doff',
  initialHeight = 170,
}) {
  const containerRef = useRef(null);
  const orbitRef = useRef({ theta: 0.42, phi: 1.24, lastType: type });

  const canSit = SITTABLE_TYPES.has(type);
  const [showPerson, setShowPerson] = useState(true);
  const [pose, setPose] = useState(canSit ? 'sitting' : 'standing');
  const [personHeight, setPersonHeight] = useState(Number(initialHeight) || 170);

  useEffect(() => {
    setPose(SITTABLE_TYPES.has(type) ? 'sitting' : 'standing');
    if (orbitRef.current.lastType !== type) {
      orbitRef.current = { theta: 0.42, phi: 1.24, lastType: type };
    }
  }, [type]);

  const effectivePose = canSit ? pose : 'standing';

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const width = el.clientWidth || 420;
    const height = el.clientHeight || 320;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7f2ea);

    // Siapkan material bertekstur prosedural
    const fin = getFinishObj(finish);
    const isGlossy = sheen === 'glossy';
    const woodTex = createWoodTexture(fin.color, fin.grain);
    const darkTex = createWoodTexture(fin.grain, '#23150c');
    const mirrorTex = createMirrorTexture();
    const rattanTex = createRattanTexture();
    const fabricTex = createFabricTexture(getCushionHex(opts?.warnaKain));

    const mats = {
      wood: new THREE.MeshStandardMaterial({
        map: woodTex,
        roughness: isGlossy ? 0.24 : 0.62,
        metalness: isGlossy ? 0.1 : 0.03,
      }),
      dark: new THREE.MeshStandardMaterial({
        map: darkTex,
        roughness: isGlossy ? 0.3 : 0.7,
        metalness: 0.05,
      }),
      mirror: new THREE.MeshStandardMaterial({
        map: mirrorTex,
        roughness: 0.08,
        metalness: 0.12,
        emissive: new THREE.Color(0x88b4c4),
        emissiveIntensity: 0.18,
      }),
      rattan: new THREE.MeshStandardMaterial({
        map: rattanTex,
        roughness: 0.82,
      }),
      cushion: new THREE.MeshStandardMaterial({
        map: fabricTex,
        roughness: 0.88,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: 0xd4a938,
        roughness: 0.32,
        metalness: 0.65,
      }),
    };

    const subjectRoot = new THREE.Group();
    const { group: furniture, sitSpot, standSpot } = buildSceneContent({
      type,
      dims,
      opts,
      finish,
      sheen,
      mats,
    });
    subjectRoot.add(furniture);

    if (showPerson) {
      const useSit = effectivePose === 'sitting' && sitSpot;
      const person = createPersonMannequin({
        heightCm: personHeight,
        pose: useSit ? 'sitting' : 'standing',
        seatY: useSit ? sitSpot.seatY : 0.46,
      });

      if (useSit) {
        person.position.set(sitSpot.x, 0, sitSpot.z);
        person.rotation.y = sitSpot.rotY || 0;
      } else if (standSpot) {
        person.position.set(standSpot.x, standSpot.y || 0, standSpot.z);
        person.rotation.y = standSpot.rotY || 0;
      }
      subjectRoot.add(person);
    }
    scene.add(subjectRoot);

    // Hitung bounding box otomatis agar kamera selalu pas membingkai seluruh furnitur + orang
    const box = new THREE.Box3().setFromObject(subjectRoot);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const maxDim = Math.max(size.x, size.y, size.z, 1.4);
    const fovRad = (camera.fov * Math.PI) / 180;
    let radius = Math.max(2.1, (maxDim / (2 * Math.tan(fovRad / 2))) * 1.45);
    const target = new THREE.Vector3(center.x, Math.max(0.45, center.y), center.z);

    let { theta, phi } = orbitRef.current;

    const updateCamera = () => {
      const clampedPhi = Math.max(0.24, Math.min(Math.PI / 2 - 0.04, phi));
      orbitRef.current.theta = theta;
      orbitRef.current.phi = clampedPhi;
      camera.position.set(
        target.x + radius * Math.sin(clampedPhi) * Math.sin(theta),
        target.y + radius * Math.cos(clampedPhi),
        target.z + radius * Math.sin(clampedPhi) * Math.cos(theta),
      );
      camera.lookAt(target);
    };
    updateCamera();

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    // Pencahayaan studio hangat agar tekstur kayu & cermin cerah
    const hemiLight = new THREE.HemisphereLight(0xfffcf5, 0xd4c3a8, 1.2);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff6e8, 1.15);
    dirLight.position.set(4.5, 6.5, 5.0);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xeef6ff, 0.45);
    fillLight.position.set(-4.0, 3.0, -3.5);
    scene.add(fillLight);

    const floorRadius = Math.max(7, maxDim * 2.2);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(floorRadius, 48),
      new THREE.MeshStandardMaterial({ color: 0xebe3d5, roughness: 0.9 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const gridSize = Math.max(10, Math.ceil(maxDim * 3));
    const grid = new THREE.GridHelper(gridSize, gridSize * 2, 0xc8b9a3, 0xded3c1);
    grid.position.y = 0.002;
    scene.add(grid);

    let dragging = false;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e) => {
      dragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      theta -= dx * 0.008;
      phi -= dy * 0.008;
      updateCamera();
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onWheel = (e) => {
      e.preventDefault();
      radius = Math.max(1.2, Math.min(maxDim * 4.5, radius + e.deltaY * 0.003));
      updateCamera();
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!el) return;
      const nw = el.clientWidth || 420;
      const nh = el.clientHeight || 320;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);

      // Bersihkan memori WebGL
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const arr = Array.isArray(obj.material) ? obj.material : [obj.material];
          arr.forEach((m) => m.dispose());
        }
      });
      [woodTex, darkTex, mirrorTex, rattanTex, fabricTex].forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [type, dims, opts, finish, sheen, showPerson, effectivePose, personHeight]);

  return (
    <div className="space-y-2.5 rounded-2xl border border-line bg-cream/70 p-3">
      <div
        ref={containerRef}
        className="h-[290px] w-full cursor-grab overflow-hidden rounded-xl border border-line/80 active:cursor-grabbing sm:h-[330px]"
      />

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
    </div>
  );
}