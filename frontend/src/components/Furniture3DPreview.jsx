import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const FINISH_COLORS = {
  natural: 0xb5763a,
  salak: 0x6b3e1e,
  walnut: 0x4a2c18,
  teak: 0x9c5a27,
  ebony: 0x2a1d17,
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
  const w = Math.max(20, Number(dims?.w) || 120) / 100;
  const h = Math.max(20, Number(dims?.h) || 80) / 100;
  const d = Math.max(20, Number(dims?.d) || 60) / 100;

  const woodMat = new THREE.MeshStandardMaterial({
    color: resolveWoodColor(finish),
    roughness: 0.55,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x3b2618,
    roughness: 0.65,
    metalness: 0.1,
  });

  if (type === 'kursi') {
    const seatH = Math.min(h * 0.52, 0.48);
    const legH = Math.max(0.15, seatH - 0.05);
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
      const leg = new THREE.Mesh(legGeo, accentMat);
      leg.position.set(lx, legH / 2, lz);
      leg.castShadow = true;
      group.add(leg);
    });

    const backH = Math.max(0.2, h - seatH);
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

    const legGeo = new THREE.BoxGeometry(0.06, legH, 0.06);
    [
      [-w / 2 + 0.07, -d / 2 + 0.07],
      [w / 2 - 0.07, -d / 2 + 0.07],
      [-w / 2 + 0.07, d / 2 - 0.07],
      [w / 2 - 0.07, d / 2 - 0.07],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, accentMat);
      leg.position.set(lx, legH / 2, lz);
      leg.castShadow = true;
      group.add(leg);
    });
  } else {
    // Lemari, kitchen set, buffet, pintu, dll.
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodMat);
    body.position.set(0, h / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.03, d * 1.01), accentMat);
    trim.position.set(0, h - 0.02, 0);
    group.add(trim);
  }

  return { group, w, h, d };
}

function createPersonMannequin({ heightCm = 170, pose = 'standing' }) {
  const root = new THREE.Group();
  const scale = Math.max(1.2, Math.min(2.2, Number(heightCm) || 170)) / 170;

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd8a47f,
    roughness: 0.6,
  });
  const outfitMat = new THREE.MeshStandardMaterial({
    color: 0x3f4e63,
    roughness: 0.7,
  });

  const hipH = 0.92;
  const thighLen = 0.43;
  const shinLen = 0.44;
  const torsoLen = 0.48;
  const headR = 0.115;

  const pelvis = new THREE.Group();
  pelvis.position.set(0, pose === 'sitting' ? shinLen + 0.04 : hipH, 0);
  root.add(pelvis);

  const hipMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.2), outfitMat);
  hipMesh.castShadow = true;
  pelvis.add(hipMesh);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, torsoLen, 0.21), outfitMat);
  torso.position.set(0, 0.07 + torsoLen / 2, 0);
  torso.castShadow = true;
  pelvis.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(headR, 20, 20), skinMat);
  head.position.set(0, 0.07 + torsoLen + headR + 0.03, 0);
  head.castShadow = true;
  pelvis.add(head);

  // Lengan kiri & kanan
  [-1, 1].forEach((side) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.22, 0.07 + torsoLen - 0.04, 0);
    armGroup.rotation.x = pose === 'sitting' ? -0.35 : -0.05;
    const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.44, 6, 10), skinMat);
    armMesh.position.set(0, -0.26, 0);
    armMesh.castShadow = true;
    armGroup.add(armMesh);
    pelvis.add(armGroup);

    // Kaki (paha + betis)
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.095, -0.04, 0);
    hipJoint.rotation.x = pose === 'sitting' ? -Math.PI / 2 : 0;

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, thighLen - 0.08, 6, 10), outfitMat);
    thigh.position.set(0, -thighLen / 2, 0);
    thigh.castShadow = true;
    hipJoint.add(thigh);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -thighLen, 0);
    kneeJoint.rotation.x = pose === 'sitting' ? Math.PI / 2 : 0;

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, shinLen - 0.08, 6, 10), skinMat);
    shin.position.set(0, -shinLen / 2, 0);
    shin.castShadow = true;
    kneeJoint.add(shin);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.22), outfitMat);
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
    if (initialHeight) setPersonHeight(Number(initialHeight));
  }, [initialHeight]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const width = el.clientWidth || 420;
    const height = el.clientHeight || 320;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7f2ea);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    let theta = 0.65;
    let phi = 1.18;
    let radius = 3.2;
    const target = new THREE.Vector3(0, 0.65, 0);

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

    const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0xcab89d, 0.95);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff3dc, 1.1);
    dirLight.position.set(2.8, 4.2, 3.2);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    scene.add(dirLight);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(4.5, 48),
      new THREE.MeshStandardMaterial({ color: 0xebe3d5, roughness: 0.85 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(6, 12, 0xc8b9a3, 0xded3c1);
    grid.position.y = 0.002;
    scene.add(grid);

    const { group: furniture, w, h } = createFurnitureGroup({ type, dims, finish });
    scene.add(furniture);

    if (showPerson) {
      const person = createPersonMannequin({ heightCm: personHeight, pose });
      const offsetX = w / 2 + 0.52;
      person.position.set(offsetX, 0, pose === 'sitting' && type === 'kursi' ? 0.05 : 0.25);
      scene.add(person);
      target.set((w + 0.52) * 0.25, Math.max(0.65, h * 0.45), 0);
      radius = Math.max(2.6, Math.max(w, h) * 2.1);
    } else {
      target.set(0, Math.max(0.45, h * 0.5), 0);
      radius = Math.max(2.1, Math.max(w, h) * 1.9);
    }
    updateCamera();

    // Kontrol drag putar & scroll zoom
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
      radius = Math.max(1.4, Math.min(7.5, radius + e.deltaY * 0.0025));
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