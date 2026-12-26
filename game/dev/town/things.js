// What stands about in the street: trees, lamps, cars, motorbikes, strings of lights.
import { THREE, C, TAU, rng, lerp, part, group, place, glow, box, rbox, cyl, cone, sph, torus, lathe, sweep, blob, quad, paintFn, mix, darken, lighten } from '../../src/art/front/shape.js';
import { lantern } from '../../src/art/front/festive.js';
import { crowd } from '../../src/art/front/folk.js';
import { at } from '../../src/art/front/placing.js';

const PI = Math.PI;
export const LAMP = 0xffc27a;

/** A rain tree: a short trunk, a wide flat crown. */
export function rainTree(seed = 1, h = 4.6, spread = 2.0, n = 13, tint = 0) {
  const R = rng(seed), g = group([], null, 'tree');
  g.add(part(sweep([[0, 0, 0], [0.08, h * 0.3, 0], [-0.05, h * 0.6, 0.05], [0.06, h * 0.8, 0]], { rx: (t) => lerp(0.24, 0.1, t), radial: 8, tubular: 10 }), 0x6e4a38, 'matte'));
  for (const a of [0.4, 2.4, 4.5]) g.add(part(sweep([[0, h * 0.5, 0], [Math.cos(a) * spread * 0.3, h * 0.68, Math.sin(a) * spread * 0.3], [Math.cos(a) * spread * 0.6, h * 0.8, Math.sin(a) * spread * 0.6]], { rx: 0.07, radial: 6, tubular: 8 }), 0x6e4a38, 'matte'));
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, d = i === 0 ? 0 : spread * Math.sqrt(i / n) * 0.95, r = lerp(0.62, 0.86, R()) * spread / 1.9;
    const b = blob(r, { squash: 0.7, amp: 0.13, seed: i + seed * 7, ws: 14, hs: 10 }), low = new THREE.Color(mix(0x1f5a4a, 0x2c6b46, R())), high = new THREE.Color(mix(mix(0x5fae52, 0x8cc456, R()), 0xe0b050, tint)), c = new THREE.Color();
    paintFn(b, (x, y) => c.copy(low).lerp(high, Math.min(1, Math.max(0, y / r * 0.75 + 0.45))));
    g.add(part(b, null, 'matte', { p: [Math.cos(a) * d, h * 0.86 + 0.5 * (1 - (d / spread) ** 2) + R() * 0.2, Math.sin(a) * d] }));
  }
  return g;
}

/** A coconut palm, leaning a little. */
export function palm(seed = 1, h = 5.2) {
  const R = rng(seed), g = group([], null, 'palm'), lean = lerp(-0.8, 0.8, R()), top = [lean, h, lerp(-0.3, 0.3, R())];
  g.add(part(sweep([[0, 0, 0], [lean * 0.15, h * 0.35, 0], [lean * 0.5, h * 0.7, 0], top], { rx: (t) => lerp(0.17, 0.09, t), radial: 8, tubular: 12 }), 0x9a7458, 'matte'));
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + R() * 0.3, l = lerp(1.5, 1.95, R()), up = i % 2 ? 0.55 : 0.25, pts = [0, 0.3, 0.65, 1].map((t) => [top[0] + Math.cos(a) * l * t, top[1] + up * Math.sin(t * 2.2) * 1.1 - t * t * (i % 2 ? 0.7 : 1.15), top[2] + Math.sin(a) * l * t]);
    g.add(part(sweep(pts, { rx: 0.02, ry: (t) => 0.26 * Math.sin(Math.min(1, t * 1.15 + 0.12) * PI) + 0.01, radial: 4, tubular: 10, caps: false, exact: true }), mix(0x3f9a4c, 0x86c052, R()), 'soft'));
  }
  for (let i = 0; i < 4; i++) g.add(part(sph(0.13, 10, 8), 0xd98a34, 'soft', { p: [top[0] + Math.cos(i * 1.7) * 0.16, top[1] - 0.12, top[2] + Math.sin(i * 1.7) * 0.16] }));
  return g;
}
export function bush(seed = 1, s = 1, flower = 0) {
  const R = rng(seed), g = group([], { s });
  for (let i = 0; i < 4; i++) g.add(part(blob(lerp(0.26, 0.38, R()), { amp: 0.18, seed: seed + i, ws: 10, hs: 8 }), mix(0x2f8a4c, 0x6db24e, R()), 'matte', { p: [(i - 1.5) * 0.3, 0.24, R() * 0.24 - 0.12] }));
  if (flower) for (let i = 0; i < 9; i++) g.add(part(sph(0.055, 7, 5), flower, 'soft', { p: [(i / 8 - 0.5) * 1.3, 0.42 + R() * 0.14, R() * 0.3 - 0.02] }));
  return g;
}
export function pot(seed = 1, glaze = C.ceramicBlue, s = 1) {
  const g = group([part(lathe([[0, 0], [0.16, 0], [0.24, 0.2], [0.25, 0.36], [0.2, 0.4], [0, 0.36]], 14), glaze, 'gloss')], { s });
  for (let i = 0; i < 4; i++) g.add(part(blob(0.23, { amp: 0.2, seed: seed + i, ws: 10, hs: 8 }), i % 2 ? 0x3f9a4c : 0x76b84e, 'soft', { p: [Math.cos(i * 1.6) * 0.12, 0.5 + i * 0.13, Math.sin(i * 1.6) * 0.12] }));
  return g;
}

/** A street lamp; its arm reaches toward +z. */
export function streetLamp() {
  const iron = 0x3c6f68, g = group([], null, 'lamp');
  g.add(part(lathe([[0.17, 0], [0.18, 0.08], [0.12, 0.16], [0.13, 0.42], [0.07, 0.54]], 12), iron, 'soft'), part(cyl(0.05, 0.065, 4.3, 10), iron, 'soft', { p: [0, 2.4, 0] }));
  g.add(part(sweep([[0, 4.5, 0], [0, 4.86, 0.12], [0, 4.92, 0.45], [0, 4.8, 0.8]], { rx: 0.045, radial: 7, tubular: 12 }), iron, 'soft'));
  g.add(part(lathe([[0.27, 0], [0.09, 0.17], [0.04, 0.2]], 16), iron, 'soft', { p: [0, 4.64, 0.82] }), part(sph(0.17, 14, 10), 0xfff2cc, 'glow', { p: [0, 4.62, 0.82] }));
  g.add(glow(LAMP, 2.3, 0.55, { p: [0, 4.62, 0.95] }));
  return g;
}

/** A small round-cornered car, its nose toward +z. */
export function car(color = 0xe8584a, { van = false, taxi = false } = {}) {
  const L = van ? 3.3 : 2.9, W = 1.42, g = group([], null, 'car'), glass = 0x33466e;
  g.add(part(rbox(W, 0.52, L, 0.18, 3), color, 'gloss', { p: [0, 0.52, 0] }));
  const cab = van ? [0, 1.12, -0.12, 1.3, 0.86, 2.7] : [0, 1.0, -0.12, 1.22, 0.56, 1.55];
  g.add(part(rbox(cab[3], cab[4], cab[5], 0.2, 3), van ? lighten(color, 0.25) : color, 'gloss', { p: cab.slice(0, 3) }));
  g.add(part(rbox(cab[3] - 0.16, cab[4] * 0.52, 0.1, 0.04, 1), glass, 'gloss', { p: [0, cab[1] + 0.02, cab[2] + cab[5] / 2 - 0.02], r: [-0.12, 0, 0] }), part(rbox(cab[3] - 0.2, cab[4] * 0.45, 0.1, 0.04, 1), glass, 'gloss', { p: [0, cab[1] + 0.03, cab[2] - cab[5] / 2 + 0.02] }));
  for (const s of [-1, 1]) {
    for (const z of van ? [-0.75, 0.2, 0.95] : [-0.36, 0.36]) g.add(part(rbox(0.06, cab[4] * 0.5, van ? 0.72 : 0.6, 0.03, 1), glass, 'gloss', { p: [s * (cab[3] / 2 - 0.005), cab[1] + 0.02, cab[2] + z] }));
    for (const z of [-L * 0.31, L * 0.31]) g.add(part(cyl(0.29, 0.29, 0.2, 18), 0x231f2a, 'soft', { p: [s * (W / 2 - 0.05), 0.29, z], r: [0, 0, PI / 2] }), part(cyl(0.15, 0.15, 0.22, 12), 0xc9d0d8, 'metal', { p: [s * (W / 2 - 0.045), 0.29, z], r: [0, 0, PI / 2] }));
    g.add(part(sph(0.12, 10, 8), 0xfff3c8, 'glow', { p: [s * 0.46, 0.56, L / 2 - 0.02], s: [1.1, 0.9, 0.5] }), part(rbox(0.24, 0.12, 0.05, 0.02, 1), 0xff4a3a, 'glow', { p: [s * 0.48, 0.6, -L / 2 - 0.005] }));
  }
  g.add(part(rbox(W - 0.1, 0.12, 0.1, 0.04, 1), 0xe6e9ee, 'metal', { p: [0, 0.34, L / 2] }), part(rbox(W - 0.1, 0.12, 0.1, 0.04, 1), 0xe6e9ee, 'metal', { p: [0, 0.34, -L / 2] }));
  if (taxi) g.add(part(rbox(0.5, 0.16, 0.2, 0.04, 1), 0xffe9a0, 'glow', { p: [0, 1.36, -0.1] }));
  return g;
}

/** A kapcai on its stand, front toward +x. */
export function bike(color = C.plasticRed) {
  const dark = 0x1b1920, steel = 0x9aa1ac, wheel = (x) => group([part(torus(0.22, 0.07, 8, 18), dark, 'soft'), part(cyl(0.1, 0.1, 0.07, 10), steel, 'gloss', { r: [PI / 2, 0, 0] })], { p: [x, 0.28, 0] });
  return group([
    wheel(0.5), wheel(-0.5),
    part(rbox(0.64, 0.22, 0.2, 0.07, 2), color, 'gloss', { p: [-0.02, 0.4, 0], r: [0, 0, 0.3] }), part(rbox(0.64, 0.22, 0.26, 0.08, 2), color, 'gloss', { p: [-0.42, 0.6, 0], r: [0, 0, -0.1] }),
    part(rbox(0.58, 0.12, 0.28, 0.045, 2), dark, 'soft', { p: [-0.3, 0.75, 0] }), part(rbox(0.12, 0.54, 0.42, 0.05, 2), C.cream, 'gloss', { p: [0.2, 0.58, 0], r: [0, 0, -0.32] }),
    part(cyl(0.03, 0.03, 0.66, 8), steel, 'gloss', { p: [0.41, 0.57, 0], r: [0, 0, 0.3] }), part(rbox(0.22, 0.2, 0.28, 0.06, 2), color, 'gloss', { p: [0.32, 0.94, 0] }),
    part(sph(0.08, 8, 6), 0xfff0c0, 'glow', { p: [0.44, 0.94, 0] }), part(cyl(0.025, 0.025, 0.62, 8), dark, 'soft', { p: [0.28, 1.05, 0], r: [PI / 2, 0, 0] }),
    part(rbox(0.38, 0.3, 0.36, 0.03, 2), C.plasticBlue, 'soft', { p: [-0.68, 0.94, 0] }),
  ], { r: [0.12, 0, 0] }, 'bike');
}

/** A wire from a to b that sags; hang(i) makes what hangs at each of its n stops. */
export function wire(a, b, sag, n, hang) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = group([]), p = (s) => { const v = A.clone().lerp(B, s); v.y -= sag * 4 * s * (1 - s); return v; };
  g.add(part(sweep(Array.from({ length: 13 }, (_, i) => p(i / 12)), { rx: 0.022, radial: 4, tubular: 24, caps: false }), 0x2a2338, 'matte'));
  for (let i = 0; i < n; i++) { const o = hang(i); o.position.copy(p((i + 0.5) / n)); g.add(o); }
  return g;
}
export const lamps = (s = 1, halo = 0.45) => () => lantern(s, halo);
const PARTY = [0xffe3a6, 0xff6a5a, 0xffe3a6, 0x6fe0a0, 0xffd24a, 0xffe3a6, 0x7fc4ff];
export const bulbs = (r = 0.09, halo = 0.6, colors = PARTY) => (i) => group([part(sph(r, 9, 7), lighten(colors[i % colors.length], 0.35), 'glow', { p: [0, -r - 0.03, 0] }), glow(colors[i % colors.length], halo, 0.5, { p: [0, -r - 0.03, 0] })]);

/** Little lights in a tree of height h. */
export function fairy(h = 4.3, r = 1.7, n = 16) {
  const g = group([]), one = bulbs(0.075, 0.55);
  for (let i = 0; i < n; i++) { const a = i * 2.4, u = i / (n - 1), o = one(i), d = r * 1.28 * Math.sqrt(1 - (u * 0.92) ** 2); o.position.set(Math.cos(a) * d * 0.85, h * 0.92 + u * 0.95, Math.abs(Math.sin(a)) * d * 0.8 + 0.6); g.add(o); }
  return g;
}

/** People: like crowd(), all of them `s` times as large. */
export const folk = (list, s = 1.3) => { const g = crowd(list.map((w) => ({ ...w, x: w.x / s, y: (w.y || 0) / s, z: w.z / s, seat: (w.seat || 0) / s })), 0.022); g.scale.setScalar(s); return g; };

export const pole = (x, z, h, color = C.bamboo, r = 0.05) => part(cyl(r, r * 1.1, h, 7), color, 'soft', { p: [x, h / 2, z] });
export { at };
