// The sky over the shop. skyTexture() is the picture behind the 3:4 view; what goes on above it
// on a tall screen, and what moves, are flat things far away that front.js hands out as `inSky`.
import { THREE, TAU, rng, lerp, clamp, part, group, cyl, darken } from './shape.js';
import { WHEN } from './walls.js';
import { haloMaterial } from './pack.js';

// Only the upper 45 % ever shows: a gradient, stars or morning clouds, and a hazy line of far
// hills. hill: height of that line (0..1 from the top). Its top row of pixels goes on upward on
// tall screens, so nothing touches it.
export function skyTexture(when, hill = 0.34) {
  const w = 512, h = 683, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d'), T = WHEN[when], R = rng(8), g = x.createLinearGradient(0, 0, 0, h * 0.46);
  T.sky.forEach((c, i) => g.addColorStop([0, 0.36, 0.7, 1][i], c));
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (T.lamps) for (let i = 0; i < 130; i++) {
    const y = 4 + R() * h * 0.34, a = (0.3 + R() * 0.7) * (1 - y / (h * 0.42));
    x.fillStyle = `rgba(255,${235 + R() * 20 | 0},${205 + R() * 50 | 0},${a.toFixed(2)})`; x.beginPath(); x.arc(R() * w, y, 0.55 + R() * R() * 1.45, 0, 7); x.fill();
  }
  for (const [k, up, c] of when === 'morning' ? [[0, 0.05, '#a8d6cf'], [1, 0, '#8cc7ae']] : when === 'night' ? [[0, 0.05, '#33295c'], [1, 0, '#251f4a']] : [[0, 0.05, '#6b3568'], [1, 0, '#45265a']]) {
    x.fillStyle = c; x.beginPath(); x.moveTo(0, h);
    for (let i = 0; i <= 60; i++) { const u = i / 60; x.lineTo(u * w, h * (hill - up - 0.03 * Math.sin(u * 5.2 + k * 2.4 + 0.6) - 0.016 * Math.sin(u * 13 + k * 4))); }
    x.lineTo(w, h); x.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Flat patches facing the camera, all in one mesh: [x, y, width, height, colour, strength, slot].
function patches(list, material, uvOf) {
  const pos = [], uv = [], col = [], idx = [], c = new THREE.Color();
  for (const [x, y, w, h, color, a, slot] of list) {
    const n = pos.length / 3; c.set(color);
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(x + (i - 0.5) * w, y + (j - 0.5) * h, 0); uv.push(...(uvOf ? uvOf(slot, i, j) : [i, j])); col.push(c.r, c.g, c.b, a); }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, material);
  m.userData.noBake = m.userData.noOutline = true; m.renderOrder = -1;
  return m;
}

// Light in the sky, of its own strength. Its picture has two places: a wide glow on the left, a
// bright point with a narrow glow on the right.
function airy() {
  const s = 64, cv = document.createElement('canvas'); cv.width = s * 2; cv.height = s;
  const x = cv.getContext('2d');
  [[[0, 1], [0.25, 0.55], [0.6, 0.16], [1, 0]], [[0, 1], [0.34, 1], [0.46, 0.42], [0.7, 0.1], [1, 0]]].forEach((stops, i) => {
    const k = x.createRadialGradient(s * (i + 0.5), s / 2, 0, s * (i + 0.5), s / 2, s / 2 - 1);
    for (const [t, a] of stops) k.addColorStop(t, `rgba(255,255,255,${a})`);
    x.fillStyle = k; x.fillRect(s * i, 0, s, s);
  });
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  return Object.assign(haloMaterial().clone(), { name: 'own halo', map });
}
const GLOW = 0, POINT = 1, spot = (slot, i, j) => [(slot + 0.02 + i * 0.96) / 2, j];

/** Stars above the picture; the origin is in the middle of its upper edge. Made for a distance of 90 m. */
export function starsAbove() {
  const R = rng(21), list = [];
  for (let i = 0; i < 150; i++) { const s = 0.16 + R() * R() * 0.5; list.push([lerp(-26, 26, R()), 0.4 + R() * 44, s, s, R() > 0.3 ? 0xfff2d8 : 0xd8e4ff, 0.35 + R() * 0.65, POINT]); }
  const m = patches(list, airy(), spot);
  m.name = 'stars';
  return m;
}

/** Morning clouds, the same way: [x, y, size] each. */
export function clouds(list) {
  const w = 256, h = 128, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d');
  for (const [cx, cy, r] of [[56, 74, 30], [96, 54, 42], [148, 60, 38], [192, 78, 27], [122, 80, 34]]) {
    const k = x.createRadialGradient(cx, cy - r * 0.3, r * 0.2, cx, cy, r);
    k.addColorStop(0, 'rgba(255,255,255,0.95)'); k.addColorStop(0.75, 'rgba(255,250,240,0.75)'); k.addColorStop(1, 'rgba(255,250,240,0)');
    x.fillStyle = k; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
  }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  const m = patches(list.map(([px, py, s]) => [px, py, s * 2, s, 0xffffff, 1]), new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  m.name = 'clouds';
  return m;
}

/** The moon with its halo, 3 m across, for a distance of 70 m. */
export function moon() {
  const flat = { r: [Math.PI / 2, 0, 0] }, spots = [[-0.5, 0.45, 0.34], [0.35, 0.1, 0.22], [-0.2, -0.6, 0.28], [0.65, 0.75, 0.16], [0.6, -0.65, 0.18]];
  const g = group([part(cyl(1.5, 1.5, 0.02, 40), 0xfff2cf, 'glow', flat), ...spots.map(([x, y, r]) => part(cyl(r, r, 0.02, 16), 0xf3e0b2, 'glow', { p: [x, y, 0.02], ...flat }))], null, 'moon');
  g.add(patches([[0, 0, 9, 9, 0xffe2a8, 0.45, GLOW]], airy(), spot));
  return g;
}

/** A burst of fireworks, radius r, facing the camera; userData.burst(k) opens it (0..1) and lets it fade. */
export function firework(r, color, seed = 1) {
  const R = rng(seed), hot = new THREE.Color(0xfff6dc), c = new THREE.Color(color), dim = new THREE.Color(darken(color, 0.45)), k = new THREE.Color(), list = [[0, 0, r * 2.1, r * 2.1, color, 0.36, GLOW]];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + R() * 0.1, len = r * lerp(0.72, 1, R());
    for (let j = 0; j < 6; j++) {
      const s = 0.24 + j * 0.15, size = r * lerp(0.03, 0.075, s);
      k.copy(dim).lerp(c, clamp(s * 1.4)).lerp(hot, clamp((s - 0.75) * 2.2));
      list.push([Math.cos(a) * len * s, Math.sin(a) * len * s - r * 0.16 * s * s, size, size, k.getHex(), 1, POINT]);
    }
  }
  const material = airy(), g = group([patches(list, material, spot)], null, 'firework');
  g.userData.burst = (t) => { g.children[0].scale.setScalar(0.35 + 0.65 * Math.sqrt(Math.min(1, t * 1.6))); material.opacity = clamp(t * 8) * (1 - clamp((t - 0.55) / 0.45)); };
  return g;
}
