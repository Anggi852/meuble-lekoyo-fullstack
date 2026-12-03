import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const FINISH_COLORS = {
  natural: 0xb5763a,
  salak: 0x6b3e1e,
  walnut: 0x4a2c18,
  teak: 0x9c5a27,
  ebony: 0x2a1d17,
  putih: 0xeae4da,
  white: 0xeae4da,
};

function resolveWoodColor(finishKey) {
  if (!finishKey) return 0xa4632b;
  const lower = String(finishKey).toLowerCase();
  for (const [k, hex] of Object.entries(FINISH_COLORS)) {
    if (lower.includes(k)) return hex;
  }
  return 0xa4632b;
}

function createFurnitureGroup({ type, dims, finish }) {
  const group = new THREE.Group();
  const w = Math.max(25, Number(dims?.w) || 110) / 100;
  const h = Math.max(25, Number(dims?.h) || 120) / 100;
  const d = Math.max(25, Number(dims?.d) || 60) / 100;

  const woodMat = new THREE.MeshStandardMaterial({
    color: resolveWoodColor(finish),
    roughness: 0.52,
    metalness: 0.05,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x3d2516,
    roughness: 0.62,
    metalness: 0.08,
  });

  if (type === 'kursi') {
    const seatH = Math.min(h * 0.48, 0.46);
    const legH = Math.max(0.14, seatH - 0.05);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), woodMat);
    seat.position.set(0, legH + 0.025, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;
    group.add(seat);

    const legGeo = new THREE.BoxGeometry(0.05, legH, 0.05);
    [
      [-w / 2 + 0.05, -d / 2 + 0.05],
      [w / 2 - 0.05, -d / 2 + 0.05],
      [-w / 2 + 0.05, d / 2 - 0.05],
      [w / 2 - 0.05, d / 2 - 0.05],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, darkWoodMat);
      leg.position.set(lx, legH / 2, lz);
      leg.castShadow = true;
      group.add(leg);
    });

    const backH = Math.max(0.22, h - seatH);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, backH, 0.045), woodMat);
    back.position.set(0, seatH + backH / 2, -d / 2 + 0.025);
    back.castShadow = true;
    group.add(back);
  } else if (type === 'meja') {
    const topThick = 0.05;
    const legH = Math.max(0.2, h - topThick);

    const top = new THREE.Mesh(new THREE.BoxGeometry(w, topThick, d), woodMat);
    top.position.set(0, legH + topThick / 2, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    group.add(top);

    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.15, w - 0.16), 0.08, Math.max(0.15, d - 0.16)),
      darkWoodMat,
    );
    apron.position.set(0, legH - 0.04, 0);
    apron.castShadow = true;
    group.add(apron);

    const legGeo = new THREE.BoxGeometry(0.065, legH, 0.065);
    [
      [-w / 2 + 0.07, -d / 2 + 0.07],
      [w / 2 - 0.07, -d / 2 + 0.07],
      [-w / 2 + 0.07, d / 2 - 0.07],
      [w / 2 - 0.07, d / 2 - 0.07],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, darkWoodMat);
      leg.position.set(lx, legH / 2, lz);
      leg.castShadow = true;
      group.add(leg);
    });
  } else if (type === 'lainnya') {
    // Bentuk podium/mimbar bertingkat agar lebih dikenali daripada balok polos
    const baseH = Math.min(0.1, h * 0.1);
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, baseH, d), darkWoodMat);
    base.position.set(0, baseH / 2, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const pillarH = Math.max(0.2, h - baseH - 0.08);
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.78, pillarH, d * 0.72),
      woodMat,
    );
    pillar.position.set(0, baseH + pillarH / 2, -d * 0.05);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const lectern = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.05, d * 0.85), woodMat);
    lectern.position.set(0, h - 0.04, d * 0.04);
    lectern.rotation.x = 0.18;
    lectern.castShadow = true;
    group.add(lectern);
  } else {
    // Lemari, kitchen set, buffet, pintu, dll. dengan panel depan & kaki
    const footH = Math.min(0.08, h * 0.08);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, footH, d * 0.9), darkWoodMat);
    foot.position.set(0, footH / 2, 0);
    foot.castShadow = true;
    group.add(foot);

    const bodyH = Math.max(0.18, h - footH);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), woodMat);
    body.position.set(0, footH + bodyH / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const doors = w >= 1.1 ? 2 : 1;
    const panelW = (w - 0.08 * (doors + 1)) / doors;
    const panelH = Math.max(0.12, bodyH - 0.14);
    if (panelW > 0.08) {
      const panelGeo = new THREE.BoxGeometry(panelW, panelH, 0.02);
      for (let i = 0; i < doors; i += 1) {
        const px = -w / 2 + 0.08 * (i + 1) + panelW * (i + 0.5);
        const panel = new THREE.Mesh(panelGeo, darkWoodMat);
        panel.position.set(px, footH + bodyH / 2, d / 2 + 0.01);
        group.add(panel);
      }
    }
  }

  return { group, w, h, d };
}

function createPersonMannequin({ heightCm = 170, pose = 'standing' }) {
  const root = new THREE.Group();
  const scale = Math.max(145, Math.min(195, Number(heightCm) || 170)) / 170;

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe3b18c,
    roughness: 0.55,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0x2b5b84,
    roughness: 0.65,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x2d3748,
    roughness: 0.7,
  });

  const shinLen = 0.43;
  const thighLen = 0.42;
  const torsoLen = 0.48;
  const headR = 0.115;

  const pelvis = new THREE.Group();
  pelvis.position.set(0, pose === 'sitting' ? shinLen + 0.04 : shinLen + thighLen, 0);
  root.add(pelvis);

  const hipMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.21), pantsMat);
  hipMesh.castShadow = true;
  pelvis.add(hipMesh);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, torsoLen, 0.22), shirtMat);
  torso.position.set(0, 0.07 + torsoLen / 2, 0);
  torso.castShadow = true;
  pelvis.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(headR, 20, 20), skinMat);
  head.position.set(0, 0.07 + torsoLen + headR + 0.035, 0);
  head.castShadow = true;
  pelvis.add(head);

  [-1, 1].forEach((side) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.235, 0.07 + torsoLen - 0.04, 0);
    armGroup.rotation.x = pose === 'sitting' ? -0.35 : -0.06;

    const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.42, 6, 10), skinMat);
    armMesh.position.set(0, -0.25, 0);
    armMesh.castShadow = true;
    armGroup.add(armMesh);
    pelvis.add(armGroup);

    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.095, -0.04, 0);
    hipJoint.rotation.x = pose === 'sitting' ? -Math.PI / 2 : 0;

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, thighLen - 0.08, 6, 10), pantsMat);
    thigh.position.set(0, -thighLen / 2, 0);
    thigh.castShadow = true;
    hipJoint.add(thigh);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -thighLen, 0);
    kneeJoint.rotation.x = pose === 'sitting' ? Math.PI / 2 : 0;

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, shinLen - 0.08, 6, 10), pantsMat);
    shin.position.set(0, -shinLen / 2, 0);
    shin.castShadow = true;
    kneeJoint.add(shin);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.23), pantsMat);
    foot.position.set(0, -shinLen + 0.02, 0.05);
    foot.castShadow = true;
    kneeJoint.add(foot);

    hipJoint.add(kneeJoint);
    pelvis.add(hipJoint);
  });

  root.scale.setScalar(scale);
  return root;
}

export default function Furniture3DPreview({ type, dims, finish, initialHeight = 170 }) {
  const containerRef = useRef(null);
  const [showPerson, setShowPerson] = useState(true);
  const [pose, setPose] = useState(type === 'kursi' ? 'sitting' : 'standing');
  const [personHeight, setPersonHeight] = useState(Number(initialHeight) || 170);

  useEffect(() => {
    setPose(type === 'kursi' ? 'sitting' : 'standing');
  }, [type]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const width = el.clientWidth || 420;
    const height = el.clientHeight || 320;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7f2ea);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 60);
    let theta = 0.52;
    let phi = 1.24;

    const { group: furniture, w, h, d } = createFurnitureGroup({ type, dims, finish });
    scene.add(furniture);

    const personScale = personHeight / 170;
    const personHeightMeters = (pose === 'sitting' ? 1.22 : 1.7) * personScale;

    let target = new THREE.Vector3(0, Math.max(0.55, h * 0.45), 0);
    let radius = Math.max(2.6, Math.max(w, h, d) * 2.2);

    if (showPerson) {
      const person = createPersonMannequin({ heightCm: personHeight, pose });
      const offsetX = w / 2 + 0.55 * personScale;
      const offsetZ = Math.max(0.15, d * 0.25);
      person.position.set(offsetX, 0, offsetZ);
      scene.add(person);

      const centerX = offsetX * 0.5;
      const centerY = Math.max(0.65, Math.min(h, personHeightMeters) * 0.5);
      target = new THREE.Vector3(centerX, centerY, 0);
      radius = Math.max(2.9, (w + offsetX) * 1.45, Math.max(h, personHeightMeters) * 1.85);
    }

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
    dirLight.position.set(3.2, 4.8, 3.6);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    scene.add(dirLight);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(6, 48),
      new THREE.MeshStandardMaterial({ color: 0xebe3d5, roughness: 0.85 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(8, 16, 0xc8b9a3, 0xded3c1);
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
      radius = Math.max(1.5, Math.min(9.0, radius + e.deltaY * 0.0025));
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
  }, [type, dims, finish, showPerson, pose, personHeight]);

  return (
    <div className="space-y-2.5 rounded-2xl border border-line bg-cream/70 p-3">
      <div
        ref={containerRef}
        className="h-[290px] w-full cursor-grab overflow-hidden rounded-xl border border-line/80 active:cursor-grabbing sm:h-[330px]"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-muted">Geser untuk memutar 360° · Scroll untuk zoom</span>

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

          {showPerson && (
            <>
              <button
                type="button"
                onClick={() => setPose('standing')}
                className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                  pose === 'standing'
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
                  pose === 'sitting'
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