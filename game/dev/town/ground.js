// The ground of the town: one painted sheet (road, kerbs, pavements, zebra crossings, grass,
// the lots) and a second one with the light that falls on it.
import { THREE, C, rng, part, group, box, mix, darken, lighten } from '../../src/art/front/shape.js';
import { LOTS, ROAD_W, WALK_W, roadLine, ground } from './plan.js';

const X0 = -16, X1 = 16, Z0 = -33, Z1 = 52, K = 46; // metres covered; px per metre
const css = (c) => '#' + new THREE.Color(c).getHexString();

function sheet(k, draw) {
  const cv = document.createElement('canvas'); cv.width = (X1 - X0) * k; cv.height = (Z1 - Z0) * k;
  const x = cv.getContext('2d'); x.scale(k, k); x.translate(-X0, -Z0);
  draw(x);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; t.flipY = false; return t;
}
const trace = (x, pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); };
export const inLot = (x, lot, f) => { const [ox, oz] = ground(...lot.at); x.save(); x.translate(ox, oz); x.rotate(-lot.yaw); f(lot.w, lot.d); x.restore(); };

/** zebras: [part of the road line 0..1, ...]; lots: { id: how its floor is drawn }; ao: dark footprints [x, z, yaw, w, d, strength]. */
export function paintGround({ zebras = [], lots = {}, ao = [], extra = null }) {
  const line = roadLine(), R = rng(5);
  const t = sheet(K, (x) => {
    // town ground: warm packed earth and paving, patches of grass
    x.fillStyle = '#4c7060'; x.fillRect(X0, Z0, X1 - X0, Z1 - Z0);
    for (let i = 0; i < 900; i++) { x.fillStyle = css(mix(0x3f6a56, 0x6d8c60, R())); x.globalAlpha = 0.35; x.beginPath(); x.ellipse(X0 + R() * 32, Z0 + R() * 88, 0.3 + R() * 1.1, 0.2 + R() * 0.7, R() * 3, 0, 7); x.fill(); }
    x.globalAlpha = 1;
    if (extra) extra(x);
    x.lineJoin = 'round';
    const stroke = (w, c, dash) => { x.lineWidth = w; x.strokeStyle = c; x.setLineDash(dash || []); trace(x, line); x.stroke(); x.setLineDash([]); };
    stroke(ROAD_W + WALK_W * 2 + 2.3, '#7b6d78');            // paved ground on both sides
    x.globalAlpha = 0.35; stroke(ROAD_W + WALK_W * 2 + 1.9, '#90808a', [0.7, 0.06]); x.globalAlpha = 1;
    stroke(ROAD_W + WALK_W * 2 + 0.78, '#9a8a92'); stroke(ROAD_W + WALK_W * 2 + 0.56, '#51475c'); stroke(ROAD_W + WALK_W * 2 + 0.6, '#9a8a92', [0.5, 2.6]); // the drain with its bridges
    stroke(ROAD_W + WALK_W * 2 + 0.16, '#9a8a92');
    stroke(ROAD_W + WALK_W * 2, '#a898a8');                    // tiles of the pavement
    x.globalAlpha = 0.5; stroke(ROAD_W + WALK_W * 2 - 0.1, '#93859a', [0.32, 0.32]); stroke(ROAD_W + WALK_W * 1, '#b8a8b2', [0.32, 0.32]); x.globalAlpha = 1;
    stroke(ROAD_W + 0.16, '#3c3748');
    stroke(ROAD_W, '#58526a');
    x.globalAlpha = 0.5; stroke(ROAD_W * 0.62, '#625b76'); x.globalAlpha = 1;
    for (const s of [-1, 1]) { x.lineWidth = 0.09; x.strokeStyle = '#e8b84a'; trace(x, line.map(([a, b, n, m]) => [a + n * s * (ROAD_W / 2 - 0.24), b + m * s * (ROAD_W / 2 - 0.24)])); x.stroke(); }
    stroke(0.13, '#f4ead6', [0.9, 0.9]);
    for (const z of zebras) {
      const [px, pz, nx, nz] = line[Math.round(z * (line.length - 1))]; x.save(); x.translate(px, pz); x.rotate(Math.atan2(nz, nx));
      x.fillStyle = '#58526a'; x.fillRect(-ROAD_W / 2 + 0.05, -1.0, ROAD_W - 0.1, 2.0); x.fillStyle = '#fff6e4';
      for (let i = 0; i < 6; i++) x.fillRect(-ROAD_W / 2 + 0.22 + i * 0.47, -0.8, 0.27, 1.6);
      x.restore();
    }
    for (const [id, lot] of Object.entries(LOTS)) inLot(x, lot, (w, d) => { (lots[id] || floors.sand)(x, w, d, rng(id.length * 7)); });
    for (const [ax, az, yaw, w, d, a] of ao) { x.save(); x.translate(ax, az); x.rotate(-yaw); x.filter = `blur(${0.35 * K}px)`; x.fillStyle = `rgba(20,8,40,${a})`; x.fillRect(-w / 2, -d / 2, w, d); x.filter = 'none'; x.restore(); }
  });
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const tiles = (a, b, size) => (x, w, d) => {
  x.fillStyle = '#8d7c80'; x.fillRect(-w / 2 - 0.12, -d / 2 - 0.12, w + 0.24, d + 0.24);
  for (let i = 0; i * size < w; i++) for (let j = 0; j * size < d; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(-w / 2 + i * size, -d / 2 + j * size, Math.min(size, w - i * size), Math.min(size, d - j * size)); }
};
export const floors = {
  /** Bare earth and sand: a lot that waits, and a building site. */
  sand: (x, w, d, R) => {
    x.fillStyle = '#7a6a68'; x.fillRect(-w / 2 - 0.12, -d / 2 - 0.12, w + 0.24, d + 0.24);
    x.fillStyle = '#c0946a'; x.beginPath(); x.roundRect(-w / 2, -d / 2, w, d, 0.3); x.fill();
    x.save(); x.beginPath(); x.roundRect(-w / 2, -d / 2, w, d, 0.3); x.clip();
    for (let i = 0; i < 90; i++) { x.globalAlpha = 0.28; x.fillStyle = css(mix(0xa87c54, 0xdcb684, R())); x.beginPath(); x.ellipse((R() - 0.5) * w, (R() - 0.5) * d, 0.25 + R() * 0.9, 0.15 + R() * 0.5, R() * 3, 0, 7); x.fill(); }
    x.globalAlpha = 0.4; x.strokeStyle = '#9c7650'; x.lineWidth = 0.22; for (const o of [-0.45, 0.45]) { x.beginPath(); x.moveTo(w * 0.1 + o, d / 2); x.bezierCurveTo(w * 0.12 + o, d * 0.2, -w * 0.2 + o, d * 0.2, -w * 0.12 + o, -d * 0.1); x.stroke(); } // tyre marks
    x.globalAlpha = 1; x.restore();
  },
  hawker: (x, w, d) => { x.fillStyle = '#857580'; x.fillRect(-w / 2 - 0.12, -d / 2 - 0.12, w + 0.24, d + 0.24); x.fillStyle = '#8f7a82'; x.fillRect(-w / 2, -d / 2, w, d); x.strokeStyle = '#f0e2cc'; x.lineWidth = 0.1; x.globalAlpha = 0.8; x.strokeRect(-w / 2 + 0.35, -d / 2 + 0.35, w - 0.7, d - 0.7); x.globalAlpha = 1; },
  kopitiam: tiles('#dcc094', '#a85c48', 0.55),
  daichow: tiles('#b8937c', '#a8806c', 0.8),
  restaurant: tiles('#cbb08e', '#b89474', 0.7),
};

/** The light on the ground: [x, z, radius, colour, strength] each, on a dim base. */
export function paintLight(pools, base = '#000') {
  return Object.assign(sheet(16, (x) => {
    x.fillStyle = base; x.fillRect(X0, Z0, X1 - X0, Z1 - Z0); x.globalCompositeOperation = 'lighter';
    for (const [px, pz, r, color, k] of pools) {
      const g = x.createRadialGradient(px, pz, 0, px, pz, r), c = new THREE.Color(color), a = (f) => `rgba(${Math.round(c.r ** 0.4545 * 255)},${Math.round(c.g ** 0.4545 * 255)},${Math.round(c.b ** 0.4545 * 255)},${Math.min(1, k * f)})`;
      for (let i = 0; i <= 10; i++) { const t = i / 10; g.addColorStop(t, a((1 - t * t) ** 2)); }
      x.fillStyle = g; x.fillRect(px - r, pz - r, r * 2, r * 2);
    }
  }), { colorSpace: THREE.NoColorSpace });
}

/** The sheet itself; give it new maps with setMaps(). */
export function groundPlane() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([X0, 0, Z0, X1, 0, Z0, X1, 0, Z1, X0, 0, Z1], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.95 }));
  m.receiveShadow = true; m.userData.noBake = m.userData.town = true;
  m.userData.setMaps = (map, lightMap) => { for (const k of ['map', 'lightMap']) if (m.material[k]) m.material[k].dispose(); Object.assign(m.material, { map, lightMap, lightMapIntensity: 6.5 }); m.material.needsUpdate = true; };
  return m;
}

/** Kerb stones on both sides of the road, black and white as everywhere in the country; none at the zebras. */
export function kerbs(zebras = []) {
  const line = roadLine(0.5), g = group([], null, 'kerbs'), L = line.length - 1;
  for (const s of [-1, 1]) { let far = 0, dark = 0; let prev = null;
    for (let i = 0; i <= L; i++) {
      const [x, z, nx, nz] = line[i], p = [x + nx * s * (ROAD_W / 2 + 0.09), z + nz * s * (ROAD_W / 2 + 0.09)];
      if (prev) { const l = Math.hypot(p[0] - prev[0], p[1] - prev[1]); if (l > 0.04 && !zebras.some((q) => Math.abs(q * L - i + 0.5) < 2.2)) g.add(part(box(0.18, 0.16, l + 0.02), dark % 2 ? 0x3a3546 : 0xf6ecdc, 'matte', { p: [(p[0] + prev[0]) / 2, 0.08, (p[1] + prev[1]) / 2], r: [0, Math.atan2(p[0] - prev[0], p[1] - prev[1]), 0] })); far += l; if (far > 0.45) { far = 0; dark++; } }
      prev = p;
    }
  }
  return g;
}
