// What stands about on good days: lanterns, flower stands, kumquat tubs, rope stands, the lion
// dance and the fireworks.
import { THREE, C, TAU, rng, lerp, part, group, bake, label, glow, rbox, cyl, cone, sph, torus, lathe, sweep, blob, paintFn, mix, darken, lighten } from './shape.js';
import { K } from './cart.js';

const PI = Math.PI;

/** Round red palace lantern with gold ribs and tassels, hanging from its origin; about 1.0 tall at s = 1. */
export function lantern(s = 1, halo = 0.5) {
  const r = 0.31, ry = 0.25, cy = -0.36, seg = 24, rings = 10, profile = [];
  for (let i = 0; i <= rings; i++) { const a = lerp(-1.25, 1.25, i / rings); profile.push([Math.cos(a) * r, cy + Math.sin(a) * ry]); }
  const body = lathe(profile, seg), hot = new THREE.Color(0xff6a3c), deep = new THREE.Color(0xc2201a), rib = new THREE.Color(0xffc94a), c = new THREE.Color();
  paintFn(body, (x, y, z) => { const k = Math.abs(y - cy) / ry; c.copy(hot).lerp(deep, Math.min(1, k * 1.2)); return Math.round((Math.atan2(z, x) / TAU) * seg) % 4 === 0 ? c.lerp(rib, 0.55) : c; });
  const capR = Math.cos(1.25) * r + 0.02, gold = 0xffc94a, g = group([part(body, null, 'glow')], { s }, 'lantern');
  for (const k of [-1, 1]) g.add(part(cyl(capR * (k > 0 ? 0.8 : 1), capR * (k > 0 ? 1 : 0.8), 0.06, 14), gold, 'glow', { p: [0, cy + k * (ry * 0.95 + 0.02), 0] }));
  g.add(part(cyl(0.008, 0.008, 0.1, 5), 0x1a1214, 'matte', { p: [0, -0.05, 0] }), part(sph(0.035, 8, 6), gold, 'glow', { p: [0, cy - ry - 0.07, 0] }), part(cyl(0.022, 0.05, 0.3, 9), darken(gold, 0.14), 'glow', { p: [0, cy - ry - 0.24, 0] }));
  if (halo) g.add(glow(0xff6a2a, 1.35, halo, { p: [0, cy, 0.05] }));
  return g;
}

/** A congratulation flower stand with its red sash, 1.45 tall. */
export function flowerStand(seed = 1) {
  const R = rng(seed), gold = C.gold, g = group([], null, 'flowerStand'), topY = 0.78;
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; g.add(part(cyl(0.016, 0.02, topY + 0.04, 7), gold, 'gloss', { p: [Math.cos(a) * 0.13, topY / 2, Math.sin(a) * 0.13], r: [Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22] })); }
  g.add(part(cone(0.2, 0.3, 18), K.lacquer, 'gloss', { p: [0, topY, 0], r: [PI, 0, 0] }), part(blob(0.3, { amp: 0.12, seed, ws: 16, hs: 12 }), C.leaf, 'soft', { p: [0, topY + 0.26, 0], s: [1.05, 1, 0.9] }));
  const cols = [0xf48fb1, 0xe5342b, 0xf6d04d, 0xfff6ee, 0xff9a3c];
  for (let i = 0; i < 24; i++) {
    const v = lerp(-0.25, 1, i / 23), a = i * 2.4, d = Math.sqrt(1 - Math.max(0, v) ** 2 * 0.98) * 0.3, s = lerp(0.075, 0.105, R());
    g.add(part(sph(s, 10, 7), cols[i % cols.length], 'soft', { p: [Math.cos(a) * d, topY + 0.27 + v * 0.31, Math.sin(a) * d * 0.9], s: [1, 0.8, 1] }), part(sph(s * 0.45, 7, 5), i % cols.length === 3 ? 0xffc832 : lighten(cols[i % cols.length], 0.5), 'soft', { p: [Math.cos(a) * d * 1.18, topY + 0.27 + v * 0.34 + s * 0.3, Math.sin(a) * d * 1.08] }));
  }
  g.add(part(rbox(0.2, 0.62, 0.02, 0.008, 1), 0xd92a20, 'soft', { p: [0, topY - 0.3, 0.2], r: [0.12, 0, 0.05] }));
  g.add(label('生意兴隆', 0.54, { vertical: true, color: '#ffe08a', stroke: '#ffe08a', strokeW: 0.03, padX: 0.05, padY: 0.03, t: { p: [0, topY - 0.3, 0.214], r: [0.12, 0, 0.05] } }));
  return bake(g);
}

/** A tub of kumquat, the lucky plant at the door. 1.25 tall. */
export function kumquat(seed = 1) {
  const R = rng(seed), g = group([part(lathe([[0, 0], [0.2, 0], [0.27, 0.2], [0.29, 0.38], [0.25, 0.42], [0.2, 0.38], [0, 0.38]], 20), 0xf7f2e4, 'gloss'), part(lathe([[0.262, 0.17], [0.284, 0.28]], 20), 0x2456a6, 'gloss'), part(rbox(0.3, 0.16, 0.02, 0.01, 1), C.lanternRed, 'soft', { p: [0, 0.24, 0.29] })], null, 'kumquat');
  for (let i = 0; i < 9; i++) { const v = i / 8, a = i * 2.4; g.add(part(blob(lerp(0.27, 0.15, v), { amp: 0.2, seed: i + seed, ws: 9, hs: 7 }), mix(0x2f7d3c, 0x4d9a44, R()), 'soft', { p: [Math.cos(a) * 0.17 * (1 - v), 0.58 + v * 0.62, Math.sin(a) * 0.17 * (1 - v)] })); }
  for (let i = 0; i < 30; i++) { const v = i / 29, a = i * 2.4, d = lerp(0.36, 0.13, v); g.add(part(sph(0.05, 9, 7), i % 4 ? 0xff9416 : 0xffb02a, 'glow', { p: [Math.cos(a) * d, 0.48 + v * 0.8, Math.sin(a) * d] })); }
  return bake(g);
}

/**
 * A southern lion with its two dancers, prancing: 2.3 long, 2.0 high. Origin: the ground under
 * its middle, head toward +z.
 */
export function lionDance() {
  const red = 0xe0261c, gold = 0xffc53a, fur = 0xfffaf0, ink = 0x17120f, g = group([], null, 'lion'), R = rng(6);
  const puffs = (n, at, r, color = fur, seed = 1) => { const o = group([]); for (let i = 0; i < n; i++) o.add(part(blob(r * lerp(0.85, 1.15, R()), { amp: 0.18, seed: seed + i, ws: 5, hs: 4 }), color, 'soft', { p: at(i / n, i) })); return o; };
  // cloth body over the second dancer: a rounded back in red with gold scales, fur along the hem
  const path = [[0, 1.28, 0.5], [0, 1.36, 0.05], [0, 1.26, -0.45], [0, 1.2, -0.9], [0, 1.06, -1.25]];
  const cloth = sweep(path, { rx: (t) => lerp(0.4, 0.31, t), ry: (t) => lerp(0.34, 0.25, t), radial: 22, tubular: 30, exact: true });
  const a = new THREE.Color(red), b = new THREE.Color(gold), c2 = new THREE.Color(0xff7a2a);
  paintFn(cloth, (x, y, z) => { const row = Math.floor((z + 2) * 9), k = Math.abs((((Math.atan2(x, y - 1.05) * 3.2 + (row % 2) * 0.5) % 1) + 1) % 1 - 0.5); return k > 0.36 ? b : row % 3 ? a : c2; });
  g.add(part(cloth, null, 'soft'));
  for (const [y, z, rr, col] of [[1.3, -0.2, 0.37, fur], [1.2, -0.78, 0.35, gold], [1.05, -1.22, 0.3, fur]]) g.add(puffs(20, (t) => [Math.cos(t * TAU) * rr * 1.08, y + Math.sin(t * TAU) * rr * 0.9, z], 0.062, col, 30));
  g.add(part(sweep([[0, 1.1, -1.3], [0, 1.32, -1.5], [0.03, 1.62, -1.5], [0, 1.8, -1.36]], { rx: (t) => lerp(0.09, 0.05, t), radial: 9, tubular: 16 }), gold, 'soft'), puffs(6, (t) => [Math.cos(t * TAU) * 0.07, 1.86 + (t > 0.5 ? 0.06 : 0), -1.34 + Math.sin(t * TAU) * 0.07], 0.085, fur, 5));
  // four furry trouser legs in a wide stance, one lifted
  for (const [x, z, lift, out] of [[-0.24, 0.62, 0, -0.18], [0.27, 0.72, 0.3, 0.12], [-0.25, -0.95, 0, -0.14], [0.25, -1.0, 0, 0.14]]) {
    const leg = group([part(lathe([[0, 0.08], [0.12, 0.08], [0.17, 0.16], [0.15, 0.55], [0.17, 0.98], [0, 0.98]], 16), red, 'soft')], { p: [x, lift, z], r: [lift ? -0.5 : 0, 0, out] });
    for (const y of [0.2, 0.48, 0.76]) leg.add(puffs(11, (t) => [Math.cos(t * TAU) * 0.165, y, Math.sin(t * TAU) * 0.165], 0.052, y === 0.48 ? gold : fur, 50));
    leg.add(part(rbox(0.17, 0.12, 0.3, 0.05, 2), ink, 'soft', { p: [0, 0.06, 0.05] }), part(rbox(0.18, 0.035, 0.31, 0.015, 1), fur, 'soft', { p: [0, 0.015, 0.05] }));
    g.add(leg);
  }
  // the great head, a little on one side
  const h = group([], { p: [0, 1.46, 0.78], r: [-0.08, 0.12, 0.13], s: 1.12 });
  h.add(part(sph(0.44, 26, 18), red, 'gloss', { p: [0, 0.06, -0.02], s: [1.12, 0.92, 0.92] }));
  h.add(puffs(26, (t) => { const q = t * TAU; return [Math.cos(q) * 0.5, 0.05 + Math.sin(q) * 0.42, 0.02]; }, 0.085, fur, 3));
  h.add(part(lathe([[0.3, 0], [0.33, 0.05], [0.24, 0.09], [0, 0.1]], 22), gold, 'gloss', { p: [0, 0.2, 0.28], r: [1.1, 0, 0], s: [0.95, 1, 0.62] }));
  h.add(part(cyl(0.085, 0.085, 0.03, 22), 0xe8f4ff, 'glow', { p: [0, 0.3, 0.385], r: [1.1, 0, 0] }), part(torus(0.092, 0.022, 7, 22), gold, 'gloss', { p: [0, 0.305, 0.39], r: [1.1 - PI / 2, 0, 0] }));
  h.add(part(cone(0.085, 0.32, 14), 0x1f9a5a, 'gloss', { p: [0, 0.56, 0.02], r: [-0.25, 0, 0] }), puffs(7, (t) => [Math.cos(t * TAU) * 0.1, 0.44, 0.04 + Math.sin(t * TAU) * 0.1], 0.055, gold, 8));
  for (const s of [-1, 1]) {
    h.add(part(sph(0.145, 20, 14), 0xffffff, 'gloss', { p: [s * 0.2, 0.12, 0.33] }), part(sph(0.082, 16, 12), ink, 'gloss', { p: [s * 0.185, 0.12, 0.425] }), part(sph(0.026, 8, 6), 0xffffff, 'glow', { p: [s * 0.185 - 0.03, 0.155, 0.495] }));
    h.add(part(torus(0.15, 0.032, 8, 24), gold, 'gloss', { p: [s * 0.2, 0.12, 0.35], r: [0, s * 0.25, 0] }));
    h.add(puffs(7, (t) => [s * (0.08 + t * 0.32), 0.3 + Math.sin(t * PI) * 0.045, 0.34 - t * 0.08], 0.05, fur, 11));
    h.add(part(sph(0.12, 14, 10), red, 'soft', { p: [s * 0.52, 0.32, -0.02], s: [0.55, 1.1, 0.5], r: [0, 0, -s * 0.5] }), part(sph(0.07, 10, 8), gold, 'soft', { p: [s * 0.53, 0.33, 0.045], s: [0.5, 1, 0.4], r: [0, 0, -s * 0.5] }), puffs(5, (t) => [s * (0.55 + Math.sin(t * PI) * 0.04), 0.4 + t * 0.07, -0.02], 0.048, fur, 15));
    h.add(part(torus(0.055, 0.02, 7, 16), gold, 'gloss', { p: [s * 0.095, -0.075, 0.45] }));
    h.add(part(sweep([[s * 0.26, 0.5, 0.06], [s * 0.3, 0.66, 0.1], [s * 0.34, 0.74, 0.16]], { rx: 0.01, radial: 5, tubular: 8 }), gold, 'soft'), part(sph(0.06, 10, 8), s > 0 ? 0x2f9be0 : 0xff6fa0, 'soft', { p: [s * 0.35, 0.78, 0.17] }));
  }
  h.add(part(sph(0.085, 14, 10), 0x1f9a5a, 'gloss', { p: [0, -0.02, 0.46], s: [1.25, 0.9, 0.9] })); // nose
  h.add(part(rbox(0.56, 0.12, 0.3, 0.055, 3), red, 'gloss', { p: [0, -0.15, 0.3] }), puffs(9, (t) => [-0.27 + t * 0.6, -0.2, 0.44 - Math.abs(t - 0.45) * 0.16], 0.045, fur, 21));
  h.add(part(rbox(0.46, 0.2, 0.2, 0.05, 2), 0x5a1010, 'soft', { p: [0, -0.28, 0.2] }), part(rbox(0.22, 0.05, 0.24, 0.024, 2), 0xff8a94, 'gloss', { p: [0, -0.34, 0.33], r: [0.25, 0, 0] }));
  h.add(part(rbox(0.52, 0.1, 0.32, 0.045, 3), red, 'gloss', { p: [0, -0.42, 0.27], r: [0.28, 0, 0] }), puffs(10, (t) => [-0.26 + t * 0.57, -0.49 - Math.sin(t * PI) * 0.1, 0.36], 0.075, fur, 23));
  g.add(h);
  g.add(puffs(24, (t) => { const q = t * TAU; return [Math.cos(q) * 0.44, 1.3 + Math.sin(q) * 0.4, 0.5]; }, 0.08, gold, 40));
  return bake(g);
}

/** Rope stands along the carpet; n posts at the given z positions, x = side. */
export function ropeStands(x, zs) {
  const g = group([], null, 'ropes');
  for (const z of zs) g.add(part(lathe([[0, 0], [0.13, 0], [0.13, 0.03], [0.03, 0.06], [0.025, 0.78], [0.05, 0.82], [0.045, 0.88], [0, 0.92]], 16), C.gold, 'gloss', { p: [x, 0, z] }));
  for (let i = 0; i + 1 < zs.length; i++) g.add(part(sweep([[x, 0.76, zs[i]], [x, 0.56, (zs[i] + zs[i + 1]) / 2], [x, 0.76, zs[i + 1]]], { rx: 0.032, radial: 8, tubular: 14 }), C.lanternRed, 'soft'));
  return bake(g);
}
