// El año como una órbita alrededor de la Luna. Girar la órbita recorre los días,
// y la Luna muestra la fase real del día que queda al frente.
import * as THREE from 'three';
import { h, reducedMotion } from './dom.js';
import { celebrationDay, dayOfYear, daysInMonth, isLeap, MONTHS, utc } from './lib/dates.js';

const R = 3.15;
const TAU = Math.PI * 2;

/** Generador con semilla: la Luna sale igual en cada visita. */
function seeded(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

function moonTexture() {
  const W = 1024, H = 512;
  const canvas = h('canvas', { width: W, height: H });
  const g = canvas.getContext('2d');
  const rnd = seeded(2027);
  g.fillStyle = '#c9c7c2';
  g.fillRect(0, 0, W, H);
  // Se repite a los lados para que no se note la costura.
  const blob = (x, y, r, color, alpha) => {
    const stretch = 1 / Math.max(0.25, Math.sin((y / H) * Math.PI));
    for (const dx of [-W, 0, W]) {
      g.save();
      g.translate(x + dx, y);
      g.scale(stretch, 1);
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
      grad.addColorStop(0, `rgba(${color},${alpha})`);
      grad.addColorStop(0.65, `rgba(${color},${alpha * 0.75})`);
      grad.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = grad;
      g.fillRect(-r, -r, r * 2, r * 2);
      g.restore();
    }
  };
  // Mares, agrupados en la cara visible (el centro de la textura).
  for (let i = 0; i < 26; i++) blob(W * (0.5 + (rnd() - 0.55) * 0.42), H * (0.2 + rnd() * 0.45), 22 + rnd() * 52, '92,94,102', 0.34);
  for (let i = 0; i < 500; i++) blob(rnd() * W, rnd() * H, 4 + rnd() * 22, rnd() > 0.5 ? '235,233,226' : '120,120,124', 0.1);
  for (let i = 0; i < 330; i++) {
    const x = rnd() * W, y = H * (0.06 + rnd() * 0.88), r = 1.5 + rnd() ** 4 * 15;
    blob(x, y, r * 1.5, '240,238,232', 0.45);
    blob(x + r * 0.12, y + r * 0.12, r, '98,98,104', 0.55);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function labelSprite(text, color) {
  const canvas = h('canvas', { width: 256, height: 64 });
  const g = canvas.getContext('2d');
  g.font = '600 34px "Hanken Grotesk Variable", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, 128, 32);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
  sprite.scale.set(1.15, 0.29, 1);
  return sprite;
}

export function createOrbit(host, { year, todayIndex, onDay, onPick }) {
  const days = isLeap(year) ? 366 : 365;
  const css = getComputedStyle(document.documentElement);
  const onSky = css.getPropertyValue('--on-sky').trim() || '#ffffff';
  const accent = css.getPropertyValue('--accent').trim() || '#d3202b';

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const tip = h('div', { class: 'orbit-tip', hidden: true });
  host.append(renderer.domElement, tip);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  const ring = new THREE.Group();
  ring.rotation.order = 'YXZ';
  scene.add(ring);

  // Luna
  const texture = moonTexture();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.45, 96, 64),
    new THREE.MeshStandardMaterial({ map: texture, bumpMap: texture, bumpScale: 2.2, roughness: 1 }));
  moon.rotation.y = -Math.PI / 2;
  scene.add(moon);
  const sun = new THREE.DirectionalLight('#fff6e6', 3.6);
  scene.add(sun, new THREE.AmbientLight('#8fa2ff', 0.34));

  // Estrellas
  const rnd = seeded(77);
  const stars = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const a = rnd() * TAU, z = rnd() * 2 - 1, r = Math.sqrt(1 - z * z) * 40;
    stars.set([Math.cos(a) * r, z * 40, Math.sin(a) * r], i * 3);
  }
  const starField = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(stars, 3)),
    new THREE.PointsMaterial({ color: onSky, size: 0.13, transparent: true, opacity: 0.7 }));
  scene.add(starField);

  // Un punto por día
  const at = (index, radius = R, y = 0) => {
    const a = (index / days) * TAU;
    return new THREE.Vector3(Math.sin(a) * radius, y, Math.cos(a) * radius);
  };
  const ticks = new THREE.BufferGeometry().setFromPoints(Array.from({ length: days }, (_, i) => at(i)));
  ring.add(new THREE.Points(ticks, new THREE.PointsMaterial({ color: onSky, size: 0.032, transparent: true, opacity: 0.65 })));
  MONTHS.forEach((name, i) => {
    const start = dayOfYear(utc(year, i + 1, 1));
    ring.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([at(start, R - 0.1), at(start, R + 0.16)]),
      new THREE.LineBasicMaterial({ color: onSky, transparent: true, opacity: 0.7 })));
    const label = labelSprite(name, onSky);
    label.position.copy(at(start + daysInMonth(year, i + 1) / 2, R + 0.5, -0.12));
    ring.add(label);
  });
  const todayMark = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 12, 40), new THREE.MeshBasicMaterial({ color: accent }));
  todayMark.position.copy(at(todayIndex));
  todayMark.rotation.x = Math.PI / 2;
  ring.add(todayMark);

  // Personas
  const beads = new THREE.Group();
  ring.add(beads);
  const sphere = new THREE.SphereGeometry(0.105, 24, 16);
  const indexOf = (p) => dayOfYear(utc(year, p.month, celebrationDay(p, year)));
  const clearBeads = () => {
    for (const o of [...beads.children]) { o.material.dispose(); if (o.geometry !== sphere) o.geometry.dispose(); beads.remove(o); }
  };
  function setPeople(people) {
    clearBeads();
    const stacked = new Map();
    const crowd = new Map();
    for (const p of people) crowd.set(indexOf(p), (crowd.get(indexOf(p)) ?? 0) + 1);
    for (const p of people) {
      const i = indexOf(p);
      const level = stacked.get(i) ?? 0;
      stacked.set(i, level + 1);
      const top = 0.34 + level * Math.min(0.25, 1.1 / crowd.get(i));
      const bead = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.75, roughness: 0.35 }));
      bead.position.copy(at(i, R, top));
      bead.userData.person = p;
      beads.add(bead, new THREE.Line(new THREE.BufferGeometry().setFromPoints([at(i), at(i, R, top)]),
        new THREE.LineBasicMaterial({ color: onSky, transparent: true, opacity: 0.45 })));
    }
  }

  // Movimiento
  const still = reducedMotion();
  const angleOf = (index) => (-index / days) * TAU;
  let target = angleOf(todayIndex);
  let angle = still ? target : target + 1.6;
  let shownDay = -1;
  let phase = 0;
  let shownPhase = null;
  let hovered = null;
  let drag = null;
  let dirty = true;

  const nearest = (to) => target + ((((to - target + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  const focus = (p) => { target = nearest(angleOf(indexOf(p))); dirty = true; };

  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pick = (e) => {
    const box = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(beads.children.filter((b) => b.isMesh))[0]?.object ?? null;
  };
  const el = renderer.domElement;
  const down = (e) => { drag = { x: e.clientX, start: target, moved: false }; el.setPointerCapture(e.pointerId); };
  const move = (e) => {
    dirty = true;
    if (drag) {
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 4) drag.moved = true;
      if (drag.moved) target = drag.start + (dx / el.clientWidth) * 4.2;
      return;
    }
    hovered = pick(e);
    el.style.cursor = hovered ? 'pointer' : 'grab';
  };
  const up = (e) => {
    const clicked = drag && !drag.moved && e.type === 'pointerup' ? pick(e) : null;
    drag = null;
    if (clicked) onPick(clicked.userData.person);
  };
  const leave = () => { hovered = null; };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', leave);

  function resize() {
    const { clientWidth: w, clientHeight: hh } = host;
    if (!w || !hh) return;
    renderer.setSize(w, hh);
    camera.aspect = w / hh;
    const wide = w > 820;
    // En pantallas anchas la Luna deja sitio al texto de la izquierda.
    camera.setViewOffset(w, hh, wide ? -w * 0.17 : 0, wide ? 0 : hh * 0.17, w, hh);
    const distance = wide ? Math.max(10.5, 16 / camera.aspect) : Math.max(10.5, 13.4 / camera.aspect);
    camera.position.set(0, distance * 0.27, distance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    dirty = true;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  const spot = new THREE.Vector3();
  let frame = 0;
  let last = performance.now();
  function tick(time) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    if (still && !dirty) return;
    angle = still ? target : angle + (target - angle) * (1 - Math.exp(-5 * dt));
    ring.rotation.y = angle;

    const day = ((Math.round((-angle / TAU) * days) % days) + days) % days;
    if (day !== shownDay) { shownDay = day; phase = onDay(day); }
    if (shownPhase === null || still) shownPhase = phase;
    const diff = ((phase - shownPhase + 1.5) % 1) - 0.5;
    shownPhase = (shownPhase + diff * (1 - Math.exp(-9 * dt)) + 1) % 1;
    sun.position.set(Math.sin(shownPhase * TAU) * 10, 0.8, -Math.cos(shownPhase * TAU) * 10);

    if (!still) {
      starField.rotation.y = time * 0.000006;
      todayMark.scale.setScalar(1 + Math.sin(time * 0.003) * 0.14);
    }
    const front = hovered ?? beads.children.find((b) => b.isMesh && indexOf(b.userData.person) === day);
    for (const b of beads.children) if (b.isMesh) b.scale.setScalar(THREE.MathUtils.lerp(b.scale.x, b === front ? 1.6 : 1, still ? 1 : 0.18));
    tip.hidden = !front;
    renderer.render(scene, camera);
    if (front) {
      front.getWorldPosition(spot).project(camera);
      tip.textContent = front.userData.person.name;
      tip.style.transform = `translate(-50%, -190%) translate(${((spot.x + 1) / 2) * host.clientWidth}px, ${((1 - spot.y) / 2) * host.clientHeight}px)`;
    }
    dirty = false;
  }
  frame = requestAnimationFrame(tick);

  return {
    setPeople: (people) => { hovered = null; setPeople(people); dirty = true; },
    focus,
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
      renderer.dispose();
      renderer.forceContextLoss();
      host.replaceChildren();
    },
  };
}
