// Fish, crabs and lobsters, bubbles and weed for lit tanks and tubs.
import { TAU, rng, lerp, clamp, group, cyl, sph, torus, sweep, mix, darken, lighten } from './shape.js';
import { PI, P, glowing, skin, petal, byU } from './relief.js';

/* ------------------------------------------------------------ sea life */

// A fish seen from the side, `len` long, head toward +X, centred on its body.
// look: back / belly colours, deep = height for its length, mark(x, y) -> colour or null
// (x, y in fish lengths), fin colour. finish: 'glow' in a lit tank, or a kit kind.
export function fish(len, { back, belly = lighten(back, 0.6), deep = 0.42, fin = darken(back, 0.15), mark = null, finish = 'glow', eye = 1 }) {
  const S = skin(finish), body = sph(0.5, 16, 10), pos = body.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), k = x < 0 ? lerp(1, 0.3, Math.pow(-x * 2, 1.4)) : 1; // tapers to the tail
    pos.setXYZ(i, x * 0.82, pos.getY(i) * deep * k * (x > 0 ? 1.0 : 1) + (x > 0 ? 0 : 0.012), pos.getZ(i) * Math.min(deep, 0.42) * 0.7 * k);
  }
  body.computeVertexNormals();
  const shade = (x, y) => (mark && mark(x, y)) || mix(belly, back, clamp((y / deep) * 1.3 + 0.62));
  const g = group([S(body, shade)], { s: len }, 'fish');
  for (const s of [-1, 1]) g.add(S(petal(0.3, 0.17, { th: 0.02, both: true, fat: 1.3 }), fin, { p: [-0.36, 0.01, 0], r: [0, 0, PI / 2 - s * 0.55] }));
  g.add(S(petal(0.3, 0.2, { th: 0.02, both: true, bend: -0.5 }), fin, { p: [0.08, deep * 0.36, 0], r: [0, 0, 0.75] }));
  g.add(S(petal(0.18, 0.12, { th: 0.02, both: true }), fin, { p: [-0.02, -deep * 0.38, 0], r: [0, 0, PI - 0.7] }));
  for (const s of [-1, 1]) {
    g.add(S(petal(0.2, 0.12, { th: 0.02, both: true }), lighten(fin, 0.15), { p: [0.12, -0.05, s * deep * 0.33], r: [s * -0.5, 0, PI / 2 + 0.5] }));
    g.add(S(sph(0.052 * eye, 9, 6), 0xffffff, { p: [0.29, 0.045, s * Math.min(deep, 0.42) * 0.22], s: [1, 1, 0.6] }));
    g.add(S(sph(0.032 * eye, 7, 5), 0x17131a, { p: [0.3, 0.045, s * (Math.min(deep, 0.42) * 0.22 + 0.022)], s: [1, 1, 0.6] }));
  }
  return g;
}
const SPOTS = (color, n = 5, size = 0.035, seed = 1) => { // speckles for groupers
  const R = rng(seed), pts = Array.from({ length: n * 5 }, () => [lerp(-0.34, 0.3, R()), lerp(-0.1, 0.2, R())]);
  return (x, y) => (pts.some(([a, b]) => Math.hypot(x - a, y - b) < size) ? color : null);
};
export const KINDS = {
  tilapia: { back: P.fishOrange, belly: 0xffe0b0, deep: 0.46, fin: 0xff5a24 },
  snapper: { back: P.fishRed, belly: 0xffb7a0, deep: 0.44, fin: 0xff6a3a },
  grouper: { back: P.fishBrown, belly: 0xf0dcb4, deep: 0.5, fin: 0x7a5230, mark: SPOTS(0x5b3c22, 6, 0.04, 4) },
  star: { back: 0xf2402c, belly: 0xffc4a4, deep: 0.46, fin: 0xd42a24 }, // 东星斑
  pomfret: { back: 0xaec6d6, belly: 0xffffff, deep: 0.68, fin: 0x8fabc0 },
  gold: { back: P.fishGold, belly: 0xfff0b8, deep: 0.5, fin: 0xff9a2a },
};

// A crab facing +Z, about 0.5 wide for s = 1, sitting on y = 0 with its claws up.
export function crab(s = 1, { finish = 'glow', color = P.crab, dark = P.crabDark, tied = true } = {}) {
  const S = skin(finish), g = group([], { s }, 'crab');
  const shell = sph(0.5, 16, 10);
  shell.scale(0.3, 0.16, 0.22);
  g.add(S(shell, (x, y) => mix(lighten(color, 0.55), color, clamp(y / 0.05 + 0.75)), { p: [0, 0.1, 0] }));
  for (const [x, z] of [[-0.05, 0.02], [0.05, 0.02], [0, -0.03]]) g.add(S(sph(0.016, 6, 4), lighten(color, 0.3), { p: [x, 0.176, z] }));
  for (const k of [-1, 1]) {
    g.add(S(sweep([[k * 0.12, 0.1, 0.06], [k * 0.2, 0.11, 0.12], [k * 0.2, 0.17, 0.16]], { rx: 0.024, radial: 6, tubular: 6 }), dark));
    const claw = sph(0.5, 12, 8); claw.scale(0.11, 0.17, 0.09);
    g.add(S(claw, color, { p: [k * 0.2, 0.23, 0.17], r: [0, 0, -k * 0.25] }));
    g.add(S(petal(0.13, 0.055, { th: 0.03, both: true, bend: k * 0.35 }), lighten(color, 0.35), { p: [k * 0.175, 0.28, 0.17], r: [0, 0, 0] }));
    g.add(S(petal(0.12, 0.05, { th: 0.03, both: true, bend: -k * 0.45 }), lighten(color, 0.2), { p: [k * 0.235, 0.28, 0.17], r: [0, 0, -k * 0.25] }));
    if (tied) g.add(S(torus(0.057, 0.012, 5, 12), 0xf4f7ff, { p: [k * 0.2, 0.225, 0.17], r: [PI / 2, 0.1, 0] }));
    for (let i = 0; i < 3; i++) g.add(S(sweep([[k * 0.12, 0.09, -0.02 - i * 0.03], [k * (0.24 + i * 0.008), 0.13 - i * 0.012, -0.03 - i * 0.045], [k * (0.3 - i * 0.01), 0.005, 0.0 - i * 0.07]], { rx: (t) => lerp(0.02, 0.007, t), radial: 5, tubular: 6 }), i % 2 ? color : dark));
    g.add(S(cyl(0.008, 0.01, 0.05, 5), dark, { p: [k * 0.045, 0.165, 0.09], r: [0.4, 0, 0] }));
    g.add(S(sph(0.022, 8, 6), 0x17131a, { p: [k * 0.045, 0.195, 0.1] }));
  }
  g.add(S(torus(0.03, 0.006, 4, 8, PI), dark, { p: [0, 0.085, 0.108], r: [0, 0, PI] }));
  return g;
}

// A lobster seen from above, lying along +X (head), 0.62 long for s = 1, on y = 0.
export function lobster(s = 1, { finish = 'glow' } = {}) {
  const S = skin(finish), c = P.lobster, dk = P.lobsterDark, g = group([], { s }, 'lobster');
  const head = sph(0.5, 14, 10); head.scale(0.27, 0.15, 0.15);
  g.add(S(head, c, { p: [0.08, 0.08, 0] }));
  for (let i = 0; i < 5; i++) { const seg = sph(0.5, 12, 8); const k = 1 - i * 0.09; seg.scale(0.085, 0.13 * k, 0.15 * k); g.add(S(seg, i % 2 ? dk : lighten(c, 0.12), { p: [-0.05 - i * 0.052, 0.075 - i * 0.006, 0] })); }
  for (const a of [-0.6, -0.3, 0, 0.3, 0.6]) g.add(S(petal(0.11, 0.06, { th: 0.012, both: true, fat: 1.3 }), c, { p: [-0.29, 0.05, 0], r: [-PI / 2, 0, PI / 2 + a] }));
  for (const k of [-1, 1]) {
    g.add(S(sweep([[0.15, 0.07, k * 0.05], [0.24, 0.08, k * 0.11], [0.3, 0.09, k * 0.11]], { rx: 0.02, radial: 6, tubular: 6 }), dk));
    const claw = sph(0.5, 12, 8); claw.scale(0.17, 0.07, 0.095); g.add(S(claw, c, { p: [0.36, 0.09, k * 0.115], r: [0, k * 0.1, 0] }));
    for (const j of [-1, 1]) g.add(S(petal(0.11, 0.045, { th: 0.02, both: true, bend: j * 0.25 }), lighten(c, 0.2), { p: [0.42, 0.09, k * 0.115 + j * 0.022], r: [-PI / 2, 0, -PI / 2 + j * 0.12] }));
    g.add(S(sweep([[0.19, 0.11, k * 0.025], [0.36, 0.2, k * 0.08], [0.56, 0.24, k * 0.2]], { rx: (t) => lerp(0.009, 0.003, t), radial: 4, tubular: 10 }), dk));
    g.add(S(sph(0.015, 6, 5), 0x17131a, { p: [0.2, 0.115, k * 0.035] }));
    for (let i = 0; i < 3; i++) g.add(S(sweep([[0.09 - i * 0.05, 0.06, k * 0.06], [0.08 - i * 0.06, 0.08, k * 0.13], [0.06 - i * 0.07, 0.005, k * 0.18]], { rx: 0.009, radial: 4, tubular: 5 }), dk));
  }
  return g;
}

// Bubbles rising from (0, 0, 0), a little wider apart toward the top.
export function bubbles(n, h, seed = 1, { finish = 'glow', r = 0.022 } = {}) {
  const R = rng(seed), g = group([], null, 'bubbles'), S = skin(finish);
  for (let i = 0; i < n; i++) {
    const t = (i + R() * 0.6) / n, k = r * lerp(0.55, 1.35, R()) * lerp(0.8, 1.2, t), a = R() * TAU, d = 0.045 * t + 0.012;
    g.add(S(sph(k, 7, 5), (x, y) => mix(0x8fe9ec, 0xffffff, clamp(y / k * 0.5 + 0.6)), { p: [Math.cos(a) * d + Math.sin(t * 9 + seed) * 0.02, t * h, Math.sin(a) * d * 0.6] }));
  }
  return g;
}

// Ribbon weed growing from the origin.
export function weed(h, seed = 1, colors = [P.weedDark, 0x58d68a]) {
  const R = rng(seed), g = group([], null, 'weed');
  for (let i = 0; i < 5; i++) {
    const k = lerp(0.55, 1, R()) * h, geo = petal(k, 0.055, { th: 0.01, both: true, bend: (R() - 0.5) * 0.7, fat: 0.9 });
    g.add(glowing(geo, byU(geo, colors), { p: [(R() - 0.5) * 0.13, 0, (R() - 0.5) * 0.05], r: [0, (R() - 0.5) * 0.8, (R() - 0.5) * 0.35] }, { lo: 0.75 }));
  }
  return g;
}
