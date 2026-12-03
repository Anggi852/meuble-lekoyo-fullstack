import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CUSHION_COLORS, FINISHES } from '../data/custom';

const SITTABLE_TYPES = new Set(['kursi', 'sofa', 'kamar', 'set_tamu', 'set_makan']);

function resolveWoodHex(finishKey) {
  const found = FINISHES.find((f) => f.key === finishKey);
  return found ? parseInt(found.color.replace('#', ''), 16) : 0xc8995f;
}

function resolveGrainHex(finishKey) {
  const found = FINISHES.find((f) => f.key === finishKey);
  return found ? parseInt(found.grain.replace('#', ''), 16) : 0x8a5b32;
}

function resolveCushionHex(colorKey) {
  const found = CUSHION_COLORS.find((c) => c.key === colorKey);
  return found ? parseInt(found.hex.replace('#', ''), 16) : 0xebe0cc;
}

function makeChairMesh({ w = 0.52, h = 0.96, d = 0.48, opts = {}, woodMat, darkMat, cushionMat }) {
  const g = new THREE.Group();
  const seatH = 0.45;
  const seatThick = 0.045;
  const legH = seatH - seatThick;
  const postW = 0.045;
  const hasJok = opts.bantalan !== 'Tanpa Jok';
  const hasArmrest = Boolean(opts.armrest);
  const isCarved = opts.ukiran === 'Ukiran Jepara';
  const sandaran = opts.sandaran || 'Jeruji';

  // 4 kaki
  const legGeo = new THREE.BoxGeometry(postW, legH, postW);
  [
    [-w / 2 + postW / 2, -d / 2 + postW / 2],
    [w / 2 - postW / 2, -d / 2 + postW / 2],
    [-w / 2 + postW / 2, d / 2 - postW / 2],
    [w / 2 - postW / 2, d / 2 - postW / 2],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, darkMat);
    leg.position.set(lx, legH / 2, lz);
    leg.castShadow = true;
    g.add(leg);
  });

  // Dudukan kayu
  const seat = new THREE.Mesh(new THREE.BoxGeometry(w, seatThick, d), woodMat);
  seat.position.set(0, legH + seatThick / 2, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  // Jok busa (sinkron dengan pilihan Pakai Jok & Warna Kain)
  const cushionH = hasJok ? 0.06 : 0;
  if (hasJok) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(w - 0.03, cushionH, d - 0.04), cushionMat);
    cushion.position.set(0, seatH + cushionH / 2, 0.01);
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    g.add(cushion);
  }

  // Tiang sandaran kiri & kanan
  const backH = Math.max(0.28, h - seatH);
  const postGeo = new THREE.BoxGeometry(postW, backH, postW);
  [-1, 1].forEach((side) => {
    const post = new THREE.Mesh(postGeo, darkMat);
    post.position.set(side * (w / 2 - postW / 2), seatH + backH / 2, -d / 2 + postW / 2);
    post.castShadow = true;
    g.add(post);
  });

  // Palang atas sandaran
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, 0.045), woodMat);
  topRail.position.set(0, h - 0.028, -d / 2 + postW / 2);
  topRail.castShadow = true;
  g.add(topRail);

  // Ornamen mahkota ukir Jepara
  if (isCarved) {
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 0.07, 6), woodMat);
    crest.rotation.z = Math.PI / 2;
    crest.scale.set(0.6, (w * 0.55) / 0.07, 0.5);
    crest.position.set(0, h + 0.025, -d / 2 + postW / 2);
    crest.castShadow = true;
    g.add(crest);
  }

  // Isi sandaran: Jeruji / Panel Solid / Anyaman Rotan
  const innerW = Math.max(0.15, w - 2 * postW - 0.02);
  const innerH = Math.max(0.18, backH - 0.12);
  const innerY = seatH + 0.07 + innerH / 2;
  if (sandaran === 'Jeruji') {
    const count = Math.max(3, Math.min(6, Math.round(w / 0.11)));
    const slatGeo = new THREE.BoxGeometry(0.022, innerH, 0.02);
    for (let i = 0; i < count; i += 1) {
      const sx = -innerW / 2 + ((i + 0.5) * innerW) / count;
      const slat = new THREE.Mesh(slatGeo, woodMat);
      slat.position.set(sx, innerY, -d / 2 + postW / 2);
      slat.castShadow = true;
      g.add(slat);
    }
  } else if (sandaran === 'Anyaman Rotan') {
    const rattanMat = new THREE.MeshStandardMaterial({ color: 0xdfc293, roughness: 0.78 });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(innerW, innerH, 0.022), rattanMat);
    panel.position.set(0, innerY, -d / 2 + postW / 2);
    panel.castShadow = true;
    g.add(panel);
  } else {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(innerW, innerH, 0.03), woodMat);
    panel.position.set(0, innerY, -d / 2 + postW / 2);
    panel.castShadow = true;
    g.add(panel);
  }

  // Sandaran tangan (Armrest)
  if (hasArmrest) {
    const armY = seatH + 0.21;
    [-1, 1].forEach((side) => {
      const ax = side * (w / 2 - postW / 2);
      const armTop = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, d - 0.04), woodMat);
      armTop.position.set(ax, armY, 0);
      armTop.castShadow = true;
      g.add(armTop);

      const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.21, 0.04), darkMat);
      armPost.position.set(ax, seatH + 0.105, d / 2 - 0.045);
      armPost.castShadow = true;
      g.add(armPost);
    });
  }

  return { mesh: g, seatSurfaceY: seatH + cushionH };
}

function makeSofaMesh({ w = 1.75, h = 0.9, d = 0.78, opts = {}, woodMat, darkMat, cushionMat }) {
  const g = new THREE.Group();
  const baseH = 0.28;
  const legH = 0.14;
  const cushionH = 0.16;
  const seatSurfaceY = legH + baseH - 0.1 + cushionH;
  const segments = opts.dudukan === '2 Dudukan' ? 2 : 3;
  const hasArmrest = opts.armrest !== false;
  const isCarved = opts.ukiran === 'Ukiran Jepara';
  const armW = hasArmrest ? 0.11 : 0.04;
  const innerW = Math.max(0.6, w - armW * 2);

  // Kaki kayu solid
  const legGeo = new THREE.BoxGeometry(0.06, legH, 0.06);
  [
    [-w / 2 + 0.07, -d / 2 + 0.07],
    [w / 2 - 0.07, -d / 2 + 0.07],
    [-w / 2 + 0.07, d / 2 - 0.07],
    [w / 2 - 0.07, d / 2 - 0.07],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, darkMat);
    leg.position.set(lx, legH / 2, lz);
    leg.castShadow = true;
    g.add(leg);
  });

  // Rangka alas kayu jati
  const frameBase = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), woodMat);
  frameBase.position.set(0, legH + 0.08, 0);
  frameBase.castShadow = true;
  frameBase.receiveShadow = true;
  g.add(frameBase);

  // Sandaran rangka kayu belakang
  const backFrameH = Math.max(0.45, h - legH - 0.1);
  const backFrame = new THREE.Mesh(new THREE.BoxGeometry(w, backFrameH, 0.08), woodMat);
  backFrame.position.set(0, legH + 0.1 + backFrameH / 2, -d / 2 + 0.04);
  backFrame.castShadow = true;
  g.add(backFrame);

  if (isCarved) {
    const crest = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.07, 0.05), darkMat);
    crest.position.set(0, legH + 0.1 + backFrameH + 0.03, -d / 2 + 0.04);
    g.add(crest);
  }

  // Sandaran tangan kiri & kanan
  if (hasArmrest) {
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(armW, 0.42, d - 0.04), woodMat);
      arm.position.set(side * (w / 2 - armW / 2), legH + 0.28, 0);
      arm.castShadow = true;
      g.add(arm);
    });
  }

  // Bantalan busa dudukan & sandaran (dibagi 2 atau 3 segmen)
  const segW = innerW / segments - 0.015;
  for (let i = 0; i < segments; i += 1) {
    const sx = -innerW / 2 + ((i + 0.5) * innerW) / segments;
    const seatCush = new THREE.Mesh(new THREE.BoxGeometry(segW, cushionH, d - 0.14), cushionMat);
    seatCush.position.set(sx, seatSurfaceY - cushionH / 2, 0.05);
    seatCush.castShadow = true;
    seatCush.receiveShadow = true;
    g.add(seatCush);

    const backCushH = Math.max(0.32, h - seatSurfaceY - 0.05);
    const backCush = new THREE.Mesh(new THREE.BoxGeometry(segW, backCushH, 0.14), cushionMat);
    backCush.position.set(sx, seatSurfaceY + backCushH / 2, -d / 2 + 0.15);
    backCush.rotation.x = -0.1;
    backCush.castShadow = true;
    g.add(backCush);
  }

  return { mesh: g, seatSurfaceY };
}

function makeTableMesh({ w = 1.5, h = 0.75, d = 0.8, opts = {}, woodMat, darkMat, glassMat }) {
  const g = new THREE.Group();
  const topThick = 0.05;
  const legH = Math.max(0.2, h - topThick);
  const apronH = Math.min(0.14, legH * 0.28);

  // Daun meja
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, topThick, d), woodMat);
  top.position.set(0, legH + topThick / 2, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Apron bawah daun meja
  const apron = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, apronH, d - 0.12), darkMat);
  apron.position.set(0, legH - apronH / 2, 0);
  apron.castShadow = true;
  g.add(apron);

  // Laci depan (jika pilih 2 Laci)
  if (opts.laci === '2 Laci') {
    const knobMat = new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.7, roughness: 0.25 });
    const dw = (w - 0.24) / 2 - 0.02;
    [-1, 1].forEach((side) => {
      const dx = side * (dw / 2 + 0.02);
      const front = new THREE.Mesh(new THREE.BoxGeometry(dw, apronH - 0.025, 0.02), woodMat);
      front.position.set(dx, legH - apronH / 2, (d - 0.12) / 2 + 0.01);
      g.add(front);

      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 12), knobMat);
      knob.position.set(dx, legH - apronH / 2, (d - 0.12) / 2 + 0.03);
      g.add(knob);
    });
  }

  // Kaki meja
  if (opts.kaki === 'Silang (X)') {
    [-1, 1].forEach((side) => {
      const lx = side * (w / 2 - 0.14);
      const diagLen = Math.hypot(legH, d - 0.18);
      const angle = Math.atan2(d - 0.18, legH);
      [-1, 1].forEach((dir) => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.06, diagLen, 0.06), darkMat);
        beam.position.set(lx, legH / 2, 0);
        beam.rotation.x = dir * angle;
        beam.castShadow = true;
        g.add(beam);
      });
    });
  } else {
    const legW = opts.kaki === 'Ukir Klasik' ? 0.075 : 0.06;
    const legGeo = new THREE.BoxGeometry(legW, legH, legW);
    [
      [-w / 2 + 0.07, -d / 2 + 0.07],
      [w / 2 - 0.07, -d / 2 + 0.07],
      [-w / 2 + 0.07, d / 2 - 0.07],
      [w / 2 - 0.07, d / 2 - 0.07],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, darkMat);
      leg.position.set(lx, legH / 2, lz);
      leg.castShadow = true;
      g.add(leg);
    });
  }

  // Rak bawah
  if (opts.rakBawah) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 0.035, d - 0.16), woodMat);
    shelf.position.set(0, legH * 0.28, 0);
    shelf.castShadow = true;
    g.add(shelf);
  }

  // Jika versi Meja Rias -> tambahkan cermin rias di atas meja
  if (opts.versi === 'Meja Rias') {
    const mw = Math.min(w * 0.72, 0.75);
    const mh = 0.68;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(mw, mh, 0.04), woodMat);
    frame.position.set(0, h + mh / 2 + 0.02, -d / 2 + 0.05);
    frame.castShadow = true;
    g.add(frame);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(mw - 0.08, mh - 0.08, 0.045), glassMat);
    glass.position.set(0, h + mh / 2 + 0.02, -d / 2 + 0.052);
    g.add(glass);
  }

  return g;
}

function buildSceneContent({ type, dims = {}, opts = {}, finish, sheen }) {
  const group = new THREE.Group();
  const isGlossy = sheen === 'glossy';

  const woodMat = new THREE.MeshStandardMaterial({
    color: resolveWoodHex(finish),
    roughness: isGlossy ? 0.24 : 0.6,
    metalness: isGlossy ? 0.1 : 0.04,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: resolveGrainHex(finish),
    roughness: isGlossy ? 0.3 : 0.68,
    metalness: 0.06,
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: resolveCushionHex(opts.warnaKain),
    roughness: 0.85,
    metalness: 0.02,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeff5,
    roughness: 0.1,
    metalness: 0.65,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc9a227,
    roughness: 0.3,
    metalness: 0.7,
  });

  // Informasi posisi duduk & berdiri manekin
  let bounds = { w: 1.2, h: 1.0, d: 0.8 };
  let sitSpot = null; // { x, z, seatY, rotY }
  let standSpot = null; // { x, y, z, rotY }

  if (type === 'kursi') {
    const w = (Number(dims.w) || 54) / 100;
    const h = (Number(dims.h) || 96) / 100;
    const d = 0.5;
    const { mesh, seatSurfaceY } = makeChairMesh({ w, h, d, opts, woodMat, darkMat, cushionMat });
    group.add(mesh);
    bounds = { w, h, d };
    sitSpot = { x: 0, z: -0.08, seatY: seatSurfaceY, rotY: 0 };
    standSpot = { x: w / 2 + 0.48, y: 0, z: 0.05, rotY: 0 };
  } else if (type === 'sofa') {
    const w = (Number(dims.w) || 175) / 100;
    const h = (Number(dims.h) || 90) / 100;
    const d = (Number(dims.d) || 78) / 100;
    const { mesh, seatSurfaceY } = makeSofaMesh({ w, h, d, opts, woodMat, darkMat, cushionMat });
    group.add(mesh);
    bounds = { w, h, d };
    sitSpot = { x: 0, z: 0.02, seatY: seatSurfaceY, rotY: 0 };
    standSpot = { x: w / 2 + 0.52, y: 0, z: 0.1, rotY: 0 };
  } else if (type === 'meja') {
    const w = (Number(dims.w) || 150) / 100;
    const h = (Number(dims.h) || 75) / 100;
    const d = (Number(dims.d) || 80) / 100;
    group.add(makeTableMesh({ w, h, d, opts, woodMat, darkMat, glassMat }));
    bounds = { w, h: opts.versi === 'Meja Rias' ? h + 0.72 : h, d };
    standSpot = { x: w / 2 + 0.5, y: 0, z: 0.1, rotY: 0 };
  } else if (type === 'cermin') {
    const w = (Number(dims.w) || 72) / 100;
    const h = (Number(dims.h) || 165) / 100;
    const isStanding = opts.pemasangan === 'Berdiri (Standing)';
    const isVanity = opts.pemasangan === 'Meja Rias';
    const frameThick = 0.055;

    const mirrorGroup = new THREE.Group();
    if (opts.bentuk === 'Oval') {
      const frame = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.04, 36), woodMat);
      frame.rotation.x = Math.PI / 2;
      frame.scale.set(1, 1, h / w);
      frame.castShadow = true;
      mirrorGroup.add(frame);

      const glass = new THREE.Mesh(new THREE.CylinderGeometry(w / 2 - frameThick, w / 2 - frameThick, 0.046, 36), glassMat);
      glass.rotation.x = Math.PI / 2;
      glass.scale.set(1, 1, (h - frameThick * 2) / (w - frameThick * 2));
      mirrorGroup.add(glass);
    } else {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.045), woodMat);
      frame.castShadow = true;
      mirrorGroup.add(frame);

      const glass = new THREE.Mesh(new THREE.BoxGeometry(w - frameThick * 2, h - frameThick * 2, 0.05), glassMat);
      mirrorGroup.add(glass);
    }

    if (opts.led) {
      const glowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.45 });
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.12, h + 0.12), glowMat);
      glow.position.z = -0.03;
      mirrorGroup.add(glow);
    }

    if (isStanding) {
      mirrorGroup.position.set(0, h / 2, 0);
      mirrorGroup.rotation.x = -0.14;
      group.add(mirrorGroup);

      // Penyangga kaki belakang (kickstand)
      const standH = h * 0.78;
      [-1, 1].forEach((side) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.035, standH, 0.035), darkMat);
        leg.position.set(side * (w * 0.34), standH * 0.46, -0.26);
        leg.rotation.x = 0.28;
        leg.castShadow = true;
        group.add(leg);
      });
      const tie = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.03, 0.03), darkMat);
      tie.position.set(0, 0.24, -0.35);
      group.add(tie);
    } else if (isVanity) {
      group.add(makeTableMesh({ w: Math.max(w + 0.18, 0.9), h: 0.75, d: 0.46, opts: { laci: '2 Laci' }, woodMat, darkMat, glassMat }));
      mirrorGroup.position.set(0, 0.78 + h / 2, -0.18);
      group.add(mirrorGroup);
    } else {
      // Cermin dinding + bidang tembok tipis di belakang
      const wallHint = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.6, Math.max(h + 0.7, 2.0), 0.03),
        new THREE.MeshStandardMaterial({ color: 0xede5d8, roughness: 0.92 }),
      );
      wallHint.position.set(0, Math.max(h + 0.7, 2.0) / 2, -0.06);
      wallHint.receiveShadow = true;
      group.add(wallHint);

      mirrorGroup.position.set(0, Math.max(1.25, h / 2 + 0.45), 0);
      group.add(mirrorGroup);
    }

    bounds = { w: Math.max(w, 0.9), h: isVanity ? h + 0.8 : Math.max(h, 1.75), d: 0.6 };
    standSpot = { x: w / 2 + 0.46, y: 0, z: 0.18, rotY: 0 };
  } else if (type === 'lemari') {
    const w = (Number(dims.w) || 155) / 100;
    const h = (Number(dims.h) || 205) / 100;
    const d = (Number(dims.d) || 58) / 100;
    const doors = Number(opts.pintu || 3);
    const plinth = 0.08;
    const drawerH = opts.laci ? 0.28 : 0;

    const base = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, plinth, d - 0.04), darkMat);
    base.position.set(0, plinth / 2, 0);
    group.add(base);

    const bodyH = h - plinth - 0.06;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), woodMat);
    body.position.set(0, plinth + bodyH / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.06, d + 0.05), darkMat);
    crown.position.set(0, h - 0.03, 0);
    crown.castShadow = true;
    group.add(crown);

    const doorH = bodyH - drawerH - 0.06;
    const doorW = (w - 0.06) / doors;
    const midIdx = Math.floor(doors / 2);
    for (let i = 0; i < doors; i += 1) {
      const dx = -w / 2 + 0.03 + (i + 0.5) * doorW;
      const isMirror = Boolean(opts.cermin) && i === midIdx;
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(doorW - 0.015, doorH, 0.025),
        isMirror ? glassMat : woodMat,
      );
      door.position.set(dx, plinth + drawerH + 0.03 + doorH / 2, d / 2 + 0.012);
      group.add(door);

      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.14, 0.025), goldMat);
      handle.position.set(dx + (i % 2 === 0 ? doorW * 0.34 : -doorW * 0.34), plinth + drawerH + doorH * 0.5, d / 2 + 0.03);
      group.add(handle);
    }

    if (opts.laci) {
      const dw = (w - 0.08) / 2;
      [-1, 1].forEach((side) => {
        const drawer = new THREE.Mesh(new THREE.BoxGeometry(dw - 0.02, drawerH - 0.03, 0.025), darkMat);
        drawer.position.set(side * (dw / 2), plinth + drawerH / 2, d / 2 + 0.012);
        group.add(drawer);
      });
    }

    bounds = { w, h, d };
    standSpot = { x: w / 2 + 0.5, y: 0, z: 0.15, rotY: 0 };
  } else if (type === 'kamar') {
    const bw = Number(opts.kasur || 160) / 100;
    const bedL = 2.08;
    const headH = opts.headboard === 'Ukiran Jepara' ? 1.32 : 1.15;
    const frameH = 0.34;
    const mattH = 0.2;
    const seatSurfaceY = frameH + mattH;

    // Rangka tempat tidur
    const frame = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.12, frameH, bedL), woodMat);
    frame.position.set(0, frameH / 2, 0);
    frame.castShadow = true;
    frame.receiveShadow = true;
    group.add(frame);

    // Kepala ranjang
    const head = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.14, headH, 0.09), woodMat);
    head.position.set(0, headH / 2, -bedL / 2 + 0.045);
    head.castShadow = true;
    group.add(head);

    if (opts.headboard === 'Busa Jok') {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.08, headH - 0.55, 0.06), cushionMat);
      pad.position.set(0, frameH + 0.2 + (headH - 0.55) / 2, -bedL / 2 + 0.1);
      group.add(pad);
    }

    // Kasur & selimut & bantal
    const mattMat = new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.85 });
    const matt = new THREE.Mesh(new THREE.BoxGeometry(bw, mattH, 1.96), mattMat);
    matt.position.set(0, frameH + mattH / 2, 0.02);
    matt.castShadow = true;
    matt.receiveShadow = true;
    group.add(matt);

    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.02, 0.04, 1.15),
      new THREE.MeshStandardMaterial({ color: 0x7e997c, roughness: 0.85 }),
    );
    blanket.position.set(0, frameH + mattH + 0.015, 0.42);
    group.add(blanket);

    [-1, 1].forEach((side) => {
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.38, 0.12, 0.36), mattMat);
      pillow.position.set(side * (bw * 0.24), frameH + mattH + 0.06, -0.68);
      pillow.castShadow = true;
      group.add(pillow);
    });

    // Opsional nakas kanan-kiri jika diaktifkan
    if (opts.nakas) {
      [-1, 1].forEach((side) => {
        const nk = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 0.42), woodMat);
        nk.position.set(side * (bw / 2 + 0.36), 0.26, -bedL / 2 + 0.26);
        nk.castShadow = true;
        group.add(nk);
      });
    }

    bounds = { w: bw + (opts.nakas ? 1.1 : 0.2), h: headH, d: bedL };
    // Duduk di tepi depan kasur menghadap depan
    sitSpot = { x: 0, z: bedL / 2 - 0.18, seatY: seatSurfaceY, rotY: 0 };
    standSpot = { x: bw / 2 + (opts.nakas ? 0.78 : 0.52), y: 0, z: 0.3, rotY: 0 };
  } else if (type === 'mimbar') {
    const w = (Number(dims.w) || 110) / 100;
    const h = (Number(dims.h) || 140) / 100;
    const d = (Number(dims.d) || 95) / 100;
    const stepH = opts.pijakan ? 0.14 : 0;

    // Pijakan belakang untuk pembicara
    if (opts.pijakan) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, stepH, d * 0.65), darkMat);
      step.position.set(0, stepH / 2, -d * 0.25);
      step.castShadow = true;
      step.receiveShadow = true;
      group.add(step);
    }

    // Alas podium depan
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.1, d * 0.62), darkMat);
    base.position.set(0, 0.05, d * 0.18);
    base.castShadow = true;
    group.add(base);

    // Badan podium depan + pilar kiri-kanan
    const bodyH = h - 0.18;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, bodyH, d * 0.48), woodMat);
    body.position.set(0, 0.1 + bodyH / 2, d * 0.18);
    body.castShadow = true;
    group.add(body);

    [-1, 1].forEach((side) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.11, bodyH, 0.11), darkMat);
      col.position.set(side * (w * 0.44), 0.1 + bodyH / 2, d * 0.38);
      col.castShadow = true;
      group.add(col);
    });

    // Meja baca miring di puncak
    const lectern = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.05, d * 0.62), woodMat);
    lectern.position.set(0, h - 0.04, d * 0.18);
    lectern.rotation.x = -0.18;
    lectern.castShadow = true;
    group.add(lectern);

    // Mikrofon
    const micMat = new THREE.MeshStandardMaterial({ color: 0x22201e, roughness: 0.4 });
    const micStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), micMat);
    micStem.position.set(w * 0.22, h + 0.07, d * 0.12);
    micStem.rotation.x = -0.35;
    group.add(micStem);

    bounds = { w: w + 0.2, h: Math.max(h, 1.75), d: d + 0.3 };
    // Pembicara berdiri DI BELAKANG podium/mimbar menghadap ke depan!
    standSpot = { x: 0, y: stepH, z: -d * 0.26, rotY: 0 };
  } else if (type === 'set_tamu') {
    const formasi = opts.formasi || '3-1-1 + Meja';
    const is211 = formasi.startsWith('2');
    const is321 = formasi.startsWith('3-2');
    const mainW = is211 ? 1.45 : 1.9;
    const sofaOpts = {
      dudukan: is211 ? '2 Dudukan' : '3 Dudukan',
      ukiran: opts.ukiran,
      warnaKain: opts.warnaKain,
      armrest: true,
    };

    // Sofa utama di belakang
    const mainSofa = makeSofaMesh({ w: mainW, h: 0.92, d: 0.78, opts: sofaOpts, woodMat, darkMat, cushionMat });
    mainSofa.mesh.position.set(0, 0, -0.78);
    group.add(mainSofa.mesh);

    // Sisi kiri (sofa 2 dudukan jika 3-2-1, atau kursi 1 dudukan)
    if (is321) {
      const leftSofa = makeSofaMesh({
        w: 1.35,
        h: 0.92,
        d: 0.76,
        opts: { ...sofaOpts, dudukan: '2 Dudukan' },
        woodMat,
        darkMat,
        cushionMat,
      });
      leftSofa.mesh.position.set(-1.35, 0, 0.18);
      leftSofa.mesh.rotation.y = Math.PI / 2;
      group.add(leftSofa.mesh);
    } else {
      const leftChair = makeChairMesh({
        w: 0.68,
        h: 0.94,
        d: 0.64,
        opts: { sandaran: 'Panel Solid', ukiran: opts.ukiran, bantalan: opts.bantalan, warnaKain: opts.warnaKain, armrest: true },
        woodMat,
        darkMat,
        cushionMat,
      });
      leftChair.mesh.position.set(-1.25, 0, 0.18);
      leftChair.mesh.rotation.y = Math.PI / 2;
      group.add(leftChair.mesh);
    }

    // Sisi kanan: kursi 1 dudukan
    const rightChair = makeChairMesh({
      w: 0.68,
      h: 0.94,
      d: 0.64,
      opts: { sandaran: 'Panel Solid', ukiran: opts.ukiran, bantalan: opts.bantalan, warnaKain: opts.warnaKain, armrest: true },
      woodMat,
      darkMat,
      cushionMat,
    });
    rightChair.mesh.position.set(1.25, 0, 0.18);
    rightChair.mesh.rotation.y = -Math.PI / 2;
    group.add(rightChair.mesh);

    // Meja tamu di tengah
    const coffeeTable = makeTableMesh({
      w: 1.1,
      h: 0.45,
      d: 0.6,
      opts: { kaki: opts.ukiran === 'Ukiran Jepara' ? 'Ukir Klasik' : 'Minimalis Kotak', rakBawah: true },
      woodMat,
      darkMat,
      glassMat,
    });
    coffeeTable.position.set(0, 0, 0.25);
    group.add(coffeeTable);

    bounds = { w: 3.1, h: 1.2, d: 2.3 };
    // Duduk di sofa utama menghadap meja tamu
    sitSpot = { x: 0, z: -0.74, seatY: mainSofa.seatSurfaceY, rotY: 0 };
    standSpot = { x: 1.85, y: 0, z: 0.3, rotY: 0 };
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
        opts: { kaki: opts.ukiran === 'Ukiran Jepara' ? 'Ukir Klasik' : 'Minimalis Kotak' },
        woodMat,
        darkMat,
        glassMat,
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
    let firstChairSeatY = 0.51;
    let firstChairPos = { x: 0, z: -tblD / 2 - 0.28 };

    for (let i = 0; i < perSide; i += 1) {
      const cx = -tblW / 2 + ((i + 0.5) * tblW) / perSide;
      // Baris belakang (menghadap ke meja / +Z)
      const backCh = makeChairMesh({ w: 0.46, h: 0.94, d: 0.46, opts: chairOpts, woodMat, darkMat, cushionMat });
      backCh.mesh.position.set(cx, 0, -tblD / 2 - 0.28);
      group.add(backCh.mesh);
      if (i === 0) {
        firstChairSeatY = backCh.seatSurfaceY;
        firstChairPos = { x: cx, z: -tblD / 2 - 0.34 };
      }

      // Baris depan (menghadap ke meja / -Z)
      const frontCh = makeChairMesh({ w: 0.46, h: 0.94, d: 0.46, opts: chairOpts, woodMat, darkMat, cushionMat });
      frontCh.mesh.position.set(cx, 0, tblD / 2 + 0.28);
      frontCh.mesh.rotation.y = Math.PI;
      group.add(frontCh.mesh);
    }

    // Tambahan 2 kursi di ujung kiri-kanan untuk 6 atau 8 kursi
    if (count >= 6) {
      [-1, 1].forEach((side) => {
        const endCh = makeChairMesh({ w: 0.46, h: 0.94, d: 0.46, opts: chairOpts, woodMat, darkMat, cushionMat });
        endCh.mesh.position.set(side * (tblW / 2 + 0.28), 0, 0);
        endCh.mesh.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        group.add(endCh.mesh);
      });
    }

    bounds = { w: tblW + 1.0, h: 1.1, d: tblD + 1.1 };
    sitSpot = { x: firstChairPos.x, z: firstChairPos.z, seatY: firstChairSeatY, rotY: 0 };
    standSpot = { x: tblW / 2 + 0.82, y: 0, z: 0.45, rotY: 0 };
  } else if (type === 'kitchen') {
    const w = (Number(dims.w) || 260) / 100;
    const h = (Number(dims.h) || 225) / 100;
    const d = (Number(dims.d) || 60) / 100;
    const baseH = 0.85;
    const upperH = 0.72;

    // Kabinet bawah + top marmer
    const baseCab = new THREE.Mesh(new THREE.BoxGeometry(w, baseH - 0.04, d), woodMat);
    baseCab.position.set(0, (baseH - 0.04) / 2, 0);
    baseCab.castShadow = true;
    baseCab.receiveShadow = true;
    group.add(baseCab);

    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xefe9de, roughness: 0.25 });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.045, d + 0.04), marbleMat);
    counter.position.set(0, baseH - 0.02, 0.01);
    counter.castShadow = true;
    group.add(counter);

    if (opts.kabinetAtas) {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(w, upperH, d * 0.58), woodMat);
      upper.position.set(0, h - upperH / 2, -d * 0.21);
      upper.castShadow = true;
      group.add(upper);
    }

    if (opts.bentuk === 'Sudut (L)' || opts.bentuk === 'Huruf U') {
      const wingL = Math.min(1.4, w * 0.5);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(d, baseH - 0.04, wingL), woodMat);
      wing.position.set(w / 2 - d / 2, (baseH - 0.04) / 2, d / 2 + wingL / 2);
      wing.castShadow = true;
      group.add(wing);
    }

    if (opts.minibar) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.95, 0.5), woodMat);
      bar.position.set(-w * 0.12, 0.475, d + 0.85);
      bar.castShadow = true;
      group.add(bar);
    }

    bounds = { w, h, d: d + (opts.minibar ? 1.2 : 0.4) };
    standSpot = { x: w / 2 + 0.52, y: 0, z: 0.35, rotY: 0 };
  } else if (type === 'buffet') {
    const w = (Number(dims.w) || 180) / 100;
    const h = (Number(dims.h) || 68) / 100;
    const d = (Number(dims.d) || 45) / 100;
    const credH = Math.min(0.65, h);

    const cred = new THREE.Mesh(new THREE.BoxGeometry(w, credH - 0.08, d), woodMat);
    cred.position.set(0, 0.08 + (credH - 0.08) / 2, 0);
    cred.castShadow = true;
    group.add(cred);

    if (opts.model === 'Backdrop TV + Rak') {
      const panelH = Math.max(1.5, h);
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, panelH, 0.06), darkMat);
      back.position.set(0, panelH / 2, -d / 2 + 0.03);
      group.add(back);

      const tv = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.54, panelH * 0.36, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x1c1a19, roughness: 0.25 }),
      );
      tv.position.set(0, credH + panelH * 0.28, -d / 2 + 0.09);
      group.add(tv);
    }

    bounds = { w, h: opts.model === 'Backdrop TV + Rak' ? Math.max(1.6, h) : h, d };
    standSpot = { x: w / 2 + 0.5, y: 0, z: 0.15, rotY: 0 };
  } else if (type === 'partisi') {
    const w = (Number(dims.w) || 160) / 100;
    const h = (Number(dims.h) || 225) / 100;
    if (opts.model === 'Partisi Penyekat') {
      const slats = Math.max(6, Math.min(16, Math.round(w / 0.14)));
      for (let i = 0; i < slats; i += 1) {
        const sx = -w / 2 + 0.06 + (i * (w - 0.12)) / (slats - 1);
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.09), woodMat);
        slat.position.set(sx, h / 2, 0);
        slat.castShadow = true;
        group.add(slat);
      }
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.1), darkMat);
      topBar.position.set(0, h - 0.035, 0);
      group.add(topBar);
    } else {
      const door = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), woodMat);
      door.position.set(0, h / 2, 0);
      door.castShadow = true;
      group.add(door);
    }
    bounds = { w, h, d: 0.4 };
    standSpot = { x: w / 2 + 0.5, y: 0, z: 0.15, rotY: 0 };
  } else {
    // Bebas request (lainnya): kabinet custom / kasir / rak
    const w = (Number(dims.w) || 160) / 100;
    const h = (Number(dims.h) || 110) / 100;
    const d = (Number(dims.d) || 65) / 100;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.06, d), woodMat);
    body.position.set(0, (h - 0.06) / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.06, d + 0.06), darkMat);
    top.position.set(0, h - 0.03, 0);
    top.castShadow = true;
    group.add(top);

    bounds = { w, h, d };
    standSpot = { x: w / 2 + 0.5, y: 0, z: 0.15, rotY: 0 };
  }

  return { group, bounds, sitSpot, standSpot };
}

function createPersonMannequin({ heightCm = 170, pose = 'standing', seatY = 0.46 }) {
  const root = new THREE.Group();
  const scale = Math.max(145, Math.min(195, Number(heightCm) || 170)) / 170;

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3b18c, roughness: 0.55 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2b5b84, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.72 });

  const shinLen = 0.43;
  const thighLen = 0.4;
  const torsoLen = 0.48;
  const headR = 0.112;

  const isSitting = pose === 'sitting';
  // Saat duduk, kunci tinggi pinggul tepat di atas permukaan dudukan (seatY) agar tidak melayang atau tembus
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

  // Hitung sudut betis saat duduk agar kaki orang tinggi tetap menapak lantai (tidak tembus ke bawah lantai)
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
  const canSit = SITTABLE_TYPES.has(type);
  const [showPerson, setShowPerson] = useState(true);
  const [pose, setPose] = useState(canSit ? 'sitting' : 'standing');
  const [personHeight, setPersonHeight] = useState(Number(initialHeight) || 170);

  // Otomatis sesuaikan pose saat pindah kategori furnitur
  useEffect(() => {
    setPose(SITTABLE_TYPES.has(type) ? 'sitting' : 'standing');
  }, [type]);

  const effectivePose = canSit ? pose : 'standing';

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const width = el.clientWidth || 420;
    const height = el.clientHeight || 320;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7f2ea);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    let theta = 0.56;
    let phi = 1.22;

    const { group: furniture, bounds, sitSpot, standSpot } = buildSceneContent({
      type,
      dims,
      opts,
      finish,
      sheen,
    });
    scene.add(furniture);

    const personScale = personHeight / 170;
    let targetX = 0;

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
        targetX = standSpot.x * 0.32;
      }
      scene.add(person);
    }

    const maxSpan = Math.max(bounds.w + (showPerson && effectivePose === 'standing' ? 0.6 : 0), bounds.d, bounds.h, 1.7 * personScale);
    const target = new THREE.Vector3(targetX, Math.max(0.55, Math.min(bounds.h, 1.65) * 0.52), 0);
    let radius = Math.max(2.3, maxSpan * 1.65);

    const updateCamera = () => {
      const clampedPhi = Math.max(0.25, Math.min(Math.PI / 2 - 0.05, phi));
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

    const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0xcab89d, 1.05);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.15);
    dirLight.position.set(3.4, 5.2, 3.8);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    scene.add(dirLight);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(7, 48),
      new THREE.MeshStandardMaterial({ color: 0xebe3d5, roughness: 0.88 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(10, 20, 0xc8b9a3, 0xded3c1);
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
      radius = Math.max(1.3, Math.min(10.0, radius + e.deltaY * 0.0025));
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