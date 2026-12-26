// restaurant-9 主墙: the wall behind the banquet hall in three versions: red cloth with a
// double joy, dragon and phoenix carved in wood, the same in gold lacquer.
// Origin: the centre of the back plane, front toward +z.
import { THREE, C, TAU, rng, lerp, clamp, merge, part, group, place, bake, box, rbox, cyl, cone, sph, torus, lathe, sweep, paintFn, paintGrad, mix, darken } from './shape.js';
import { PI, P, scroll, petal, byU, relief, plate, frameBars, picture, sheet, halos, fitted, wash } from './relief.js';
import { facet, tassel } from './decor-restaurant.js';

/* ------------------------------------------------- restaurant-9 主墙 */

// Scales or feathers laid over a relief tube like roof tiles. radius(t) as the tube's,
// rows of `size`, from / to along it; back = +1 when the back is on the left of travel.
function shingles(g, S, curve, radius, { from = 0, to = 1, size, flat = 0.6, back = 1, angles = [0.55, 1.05, 1.55, 2.05], color, z = 0 }) {
  const len = curve.getLength(), n = Math.round(((to - from) * len) / (size * 0.62)), geo = petal(size * 1.15, size * 1.05, { th: size * 0.28, fat: 1.35, nu: 3, nv: 2 });
  const T = new THREE.Vector3(), P0 = new THREE.Vector3(), M = new THREE.Matrix4(), X = new THREE.Vector3(), Z = new THREE.Vector3(), all = [];
  for (let i = 0; i <= n; i++) {
    const t = lerp(from, to, i / n), r0 = radius(t);
    curve.getPointAt(t, P0); curve.getTangentAt(t, T); T.z = 0; T.normalize();
    const k = clamp(r0 / (size * 1.55), 0.45, 1.1);
    for (const a0 of angles) {
      const a = a0 + (i % 2 ? 0.25 : 0), ca = Math.cos(a) * back, sa = Math.sin(a);
      Z.set(-T.y * ca, T.x * ca, sa * 1.3).normalize(); // out of the body
      const Y = T.clone().negate().addScaledVector(Z, 0.2).normalize(); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y);
      const c = geo.clone(); c.userData.uv = geo.userData.uv;
      paintFn(c, byU(c, color(t, a0)));
      M.makeBasis(X, Y, Z).scale(new THREE.Vector3(k, k, k)).setPosition(P0.x - T.y * ca * r0 * 0.96, P0.y + T.x * ca * r0 * 0.96, P0.z + sa * r0 * flat * 0.96 + z);
      c.applyMatrix4(M); all.push(c);
    }
  }
  const m = part(merge(all), null, S);
  g.add(m);
}

// Colours of a carving: main, light, dark, belly, fin, accents, eye, and its material.
const WOODCARVING = { kind: 'soft', main: 0xd2934f, light: 0xf4c98a, dark: 0x834c27, belly: 0xefc184, fin: 0x9c5c2e, enamel: 0xb87a40, enamel2: 0xd49a58, mane: 0x8f5228, eye: 0x3a1c10, white: 0xf0cd98, tongue: 0x8f5228 };
const GOLDCARVING = { kind: 'metal', main: 0xffb52e, light: 0xffdf80, dark: 0xb8660e, belly: 0xffe39a, fin: 0xff6a1e, enamel: 0x18b08c, enamel2: 0xf03a24, mane: 0xff8420, eye: 0x17131a, white: 0xffffff, tongue: 0xe0302a };

// The head of a dragon in relief, facing +X, about 1.5 long with its mane; the neck joins at the origin.
function dragonHead(c) {
  const g = group([], null, 'dragonHead'), K = c.kind;
  const add = (geo, color, t) => { const m = Array.isArray(color) || typeof color === 'function' ? part(paintFn(geo, byU(geo, color)), null, K, t) : part(geo, color, K, t); g.add(m); return m; };
  // mane: licks of flame swept back
  for (const [a, l, w] of [[1.9, 0.62, 0.26], [2.2, 0.8, 0.28], [2.5, 0.92, 0.3], [2.85, 0.98, 0.3], [3.2, 0.98, 0.3], [3.55, 0.88, 0.28], [3.9, 0.74, 0.26], [4.25, 0.56, 0.22]]) add(petal(l, w, { th: 0.08, bend: a > 3 ? -0.35 : 0.35, fat: 0.7 }), [c.mane, mix(c.mane, c.light, 0.65)], { p: [-0.02, 0.02, -0.02], r: [0, 0, a - PI / 2] });
  // horns with one branch, ears
  for (const [dx, dz, k] of [[0.1, -0.05, 0.9], [-0.02, 0.12, 1]]) {
    g.add(part(sweep([[dx, 0.28, dz], [dx - 0.16, 0.52, dz + 0.02], [dx - 0.42, 0.66, dz + 0.02], [dx - 0.68, 0.86 * k, dz]], { rx: (t) => lerp(0.062, 0.018, t), radial: 7, tubular: 14 }), c.light, K));
    g.add(part(sweep([[dx - 0.3, 0.61, dz + 0.02], [dx - 0.34, 0.78, dz + 0.03], [dx - 0.28, 0.92, dz + 0.02]], { rx: (t) => lerp(0.04, 0.014, t), radial: 6, tubular: 6 }), c.light, K));
  }
  add(petal(0.3, 0.16, { th: 0.05, bend: 0.3 }), [c.dark, c.main], { p: [-0.12, 0.16, 0.2], r: [0, 0, 2.2] });
  // skull, muzzle, jaw
  add(sph(0.33, 18, 12), c.main, { p: [0.06, 0.03, 0], s: [1.12, 0.98, 0.78] });
  add(rbox(0.54, 0.23, 0.36, 0.1, 3), c.main, { p: [0.42, 0.06, 0.02], r: [0, 0, 0.06] });
  add(rbox(0.46, 0.13, 0.3, 0.06, 3), c.main, { p: [0.33, -0.25, 0.0], r: [0, 0, -0.42] });
  add(petal(0.44, 0.16, { th: 0.05, bend: 0.35, fat: 1.2 }), c.tongue, { p: [0.2, -0.13, 0.08], r: [0, 0, -PI / 2 - 0.12] });
  add(sph(0.12, 12, 9), c.light, { p: [0.66, 0.15, 0.06], s: [1, 0.95, 1] });
  add(sph(0.035, 8, 6), c.dark, { p: [0.72, 0.16, 0.16] });
  add(torus(0.075, 0.03, 7, 16, PI * 1.5), c.light, { p: [0.62, 0.0, 0.18], r: [0, 0, -0.6] });
  add(sph(0.11, 12, 8), c.light, { p: [0.1, -0.14, 0.2], s: [1.1, 0.9, 0.6] });
  for (const [x, y, a, l] of [[0.6, -0.04, PI, 0.13], [0.47, -0.045, PI, 0.1], [0.34, -0.05, PI, 0.09], [0.5, -0.27, 0, 0.11], [0.36, -0.22, 0, 0.09]]) add(cone(0.032, l, 7), c.white, { p: [x, y + (a ? -l / 2 + 0.02 : l / 2), 0.13], r: [0, 0, a] });
  // eye under a flaming brow
  add(sph(0.095, 14, 10), c.white, { p: [0.2, 0.17, 0.2], s: [1.05, 1, 0.7] });
  add(sph(0.052, 10, 8), c.eye, { p: [0.225, 0.165, 0.255], s: [1, 1, 0.6] });
  add(sph(0.016, 6, 5), c.white, { p: [0.245, 0.19, 0.285] });
  add(petal(0.36, 0.14, { th: 0.07, bend: -0.45, fat: 0.7 }), [c.mane, c.light], { p: [0.32, 0.2, 0.17], r: [0, 0, 1.15] });
  // beard and whiskers
  for (const [x, a, l] of [[0.44, 3.4, 0.3], [0.32, 3.75, 0.36], [0.2, 4.1, 0.4]]) add(petal(l, 0.12, { th: 0.05, bend: -0.3 }), [c.mane, mix(c.mane, c.light, 0.6)], { p: [x, -0.3, 0.02], r: [0, 0, a - 0.2] });
  for (const pts of [[[0.62, 0.08, 0.18], [0.9, 0.16, 0.2], [1.05, 0.42, 0.18], [0.92, 0.66, 0.14], [1.06, 0.82, 0.12]], [[0.6, 0.02, 0.2], [0.86, -0.08, 0.22], [1.08, -0.02, 0.2], [1.22, -0.2, 0.16]]]) g.add(part(sweep(pts, { rx: (t) => lerp(0.032, 0.01, t), radial: 6, tubular: 18 }), c.light, K));
  return g;
}

// A dragon in relief along `spine` [[x, y, z], ...] from tail to neck; r = body radius at
// its thickest. back = +1: the crest runs on the left of travel. legs: [[t, side, dir], ...]:
// where on the body, which side, and the angle its foreleg points. head: { rz, flip, s }.
function dragon(spine, r, c, { back = 1, legs = [], head = {}, scale = 0.62 } = {}) {
  const g = group([], null, 'dragon'), K = c.kind, flat = 0.75;
  const rad = (t) => r * Math.min(lerp(0.16, 1, Math.pow(Math.min(1, t * 2.4), 0.8)), lerp(1.45, 0.78, clamp((t - 0.55) / 0.45)));
  const seg = Math.round(spine.length * 9);
  const body = relief(spine, rad, { flat, seg, radial: 12, color: (t, k, i) => { const b = k * back; return b < -0.5 ? (i % 3 === 0 ? c.dark : c.belly) : mix(c.dark, c.main, clamp(0.35 + b * 0.5)); } });
  const curve = body.userData.curve;
  g.add(part(body, null, K));
  shingles(g, K, curve, rad, { from: 0.06, to: 0.985, size: r * scale, flat, back, color: (t, a) => [mix(c.dark, c.main, 0.45), mix(c.light, c.main, a > 1.4 ? 0.1 : 0.4)] });
  const frame = (t) => { const p = curve.getPointAt(t), d = curve.getTangentAt(t); return { p, h: Math.atan2(d.y, d.x) }; };
  // crest of flames down the back
  const n = Math.round(curve.getLength() / (r * 0.95));
  for (let i = 1; i < n; i++) {
    const t = i / n, { p, h } = frame(t), rr = rad(t), l = rr * (i % 2 ? 1.5 : 1.15), geo = petal(l, rr * 0.95, { th: rr * 0.2, bend: back * 0.5, fat: 0.7, nu: 5 });
    g.add(part(paintFn(geo, byU(geo, [c.fin, mix(c.fin, c.light, 0.7)])), null, K, { p: [p.x - Math.sin(h) * back * rr * 0.72, p.y + Math.cos(h) * back * rr * 0.72, p.z], r: [0, 0, h - PI / 2 + back * (PI / 2 + 0.25)] }));
  }
  // tail: a burst of flame
  const T0 = frame(0.01);
  for (const [a, l] of [[0, 3.4], [0.5, 2.7], [-0.5, 2.7], [1.0, 1.9], [-1.0, 1.9]]) { const geo = petal(l * r, r * 0.95, { th: r * 0.2, bend: a * 0.4 }); g.add(part(paintFn(geo, byU(geo, [c.fin, c.light])), null, K, { p: [T0.p.x, T0.p.y, T0.p.z + r * 0.05], r: [0, 0, T0.h + PI / 2 + a] })); }
  // legs: a scaled thigh, a bent shin, a claw of four talons and a wisp of flame at the elbow
  for (const [t, side, dir, k = 1] of legs) {
    const { p, h } = frame(t), rr = rad(t), x = p.x - Math.sin(h) * side * rr * 0.5, y = p.y + Math.cos(h) * side * rr * 0.5, z = p.z + r * 0.35, L = r * 2.0 * k;
    const h1 = h + side * 1.25, kx = x + Math.cos(h1) * L * 0.8, ky = y + Math.sin(h1) * L * 0.8, fx = kx + Math.cos(dir) * L * 0.8, fy = ky + Math.sin(dir) * L * 0.8;
    g.add(part(relief([[x, y, z], [(x + kx) / 2, (y + ky) / 2, z + r * 0.16], [kx, ky, z], [(kx + fx) / 2, (ky + fy) / 2, z], [fx, fy, z]], (u) => r * lerp(0.62, 0.27, Math.min(1, u * 1.25)) * k, { flat: 0.8, seg: 14, radial: 8, color: (u, q) => mix(c.dark, c.main, clamp(0.6 + q * 0.4)) }), null, K));
    for (const a of [2.5, 3.0, 3.5]) { const geo = petal(r * 1.35 * k, r * 0.42, { th: r * 0.12, bend: 0.3 }); g.add(part(paintFn(geo, byU(geo, [c.mane, c.light])), null, K, { p: [kx, ky, z - r * 0.05], r: [0, 0, dir + a - PI / 2 - 0.0] })); }
    g.add(part(sph(r * 0.36 * k, 10, 7), c.main, K, { p: [fx, fy, z], s: [1, 1, 0.8] }));
    for (const a of [-0.95, -0.35, 0.25, 0.9, 2.6]) {
      const ex = fx + Math.cos(dir + a) * r * 0.85 * k, ey = fy + Math.sin(dir + a) * r * 0.85 * k;
      g.add(part(sweep([[fx, fy, z], [lerp(fx, ex, 0.55), lerp(fy, ey, 0.55), z + r * 0.28], [ex, ey, z + r * 0.02]], { rx: (u) => r * lerp(0.17, 0.09, u) * k, radial: 6, tubular: 6 }), c.main, K));
      g.add(part(cone(r * 0.1 * k, r * 0.42 * k, 7), c.white, K, { p: [ex + Math.cos(dir + a) * r * 0.14, ey + Math.sin(dir + a) * r * 0.14, z - r * 0.02], r: [0, 0, dir + a - PI / 2] }));
    }
  }
  const N = frame(1), hs = (head.s || 3.1) * r;
  g.add(group([place(dragonHead(c), { s: [hs, hs * (head.flip ? -1 : 1), hs] })], { p: [N.p.x, N.p.y, N.p.z + r * 0.35], r: [0, 0, head.rz ?? N.h] }));
  return g;
}

// A phoenix in relief facing +X, about 2.4 wide and 2.6 tall for s = 1, the origin in its
// breast. tails: the long plumes, each a list of points from the rump outward.
function phoenix(c, { tails = null } = {}) {
  const g = group([], null, 'phoenix'), K = c.kind;
  const feather = (l, w, col, t, o = {}) => { const geo = petal(l, w, { th: w * 0.24, fat: 1.05, ...o }); g.add(part(paintFn(geo, byU(geo, col)), null, K, t)); };
  // long tail plumes: a rib, barbs along both sides, an "eye" at the end
  const plumes = tails || [
    [[-0.4, -0.12], [-0.85, -0.5], [-0.8, -1.05], [-1.2, -1.5], [-1.1, -2.0]], [[-0.36, -0.18], [-0.6, -0.65], [-0.35, -1.15], [-0.6, -1.7], [-0.35, -2.1]],
    [[-0.3, -0.2], [-0.25, -0.7], [0.1, -1.1], [0.0, -1.55], [0.35, -1.85]], [[-0.42, -0.05], [-1.1, -0.3], [-1.35, -0.8], [-1.75, -1.1]],
  ];
  plumes.forEach((pts, pi) => {
    const col = [c.enamel, c.enamel2, c.enamel, c.enamel2][pi % 4], P3 = pts.map(([x, y]) => [x, y, -0.02 - pi * 0.015]);
    const rib = relief(P3, (t) => lerp(0.06, 0.026, t), { flat: 0.9, seg: 26, radial: 6, color: c.main }), cv = rib.userData.curve;
    g.add(part(rib, null, K));
    const n = Math.round(cv.getLength() / 0.085);
    for (let i = 1; i < n; i++) { const t = i / n, p = cv.getPointAt(t), d = cv.getTangentAt(t), h = Math.atan2(d.y, d.x), k = Math.sin(PI * clamp(t * 0.8 + 0.18)); for (const s of [-1, 1]) feather(0.2 * k + 0.05, 0.07, [c.main, i % 3 ? c.light : mix(c.light, col, 0.7)], { p: [p.x, p.y, p.z - 0.01], r: [0, 0, h - PI / 2 + s * 0.75] }, { nu: 4, nv: 2, bend: -s * 0.3 }); }
    const e = cv.getPointAt(1), d = cv.getTangentAt(1), h = Math.atan2(d.y, d.x), at = (k) => [e.x + Math.cos(h) * k, e.y + Math.sin(h) * k];
    for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) feather(0.34 - Math.abs(a) * 0.08, 0.13, [c.main, c.light], { p: [...at(-0.04), e.z], r: [0, 0, h - PI / 2 + a] });
    for (const [rr, cc, z] of [[0.12, c.dark, 0.02], [0.1, col, 0.035], [0.058, c.light, 0.055], [0.03, c.enamel2 === col ? c.enamel : c.enamel2, 0.075]]) g.add(part(sph(rr, 14, 8), cc, K, { p: [...at(0.1), e.z + z], r: [0, 0, h], s: [1.25, 0.9, 0.35] }));
  });
  // far wing, behind the body
  for (let i = 0; i < 7; i++) feather(lerp(1.0, 0.72, i / 6), 0.17, [mix(c.dark, c.main, 0.4), c.main], { p: [0.08, 0.14, -0.06], r: [0, 0, lerp(-0.1, -1.15, i / 6)] });
  // near wing raised: three rows of feathers
  const sh = [-0.06, 0.12];
  for (let i = 0; i < 10; i++) { const u = i / 9; feather(lerp(1.42, 0.8, u), 0.2, (a, b) => mix(mix(c.dark, c.main, clamp(a * 1.6)), Math.abs(b) < 0.2 ? c.light : c.main, 0.6), { p: [sh[0], sh[1], 0.05 + i * 0.006], r: [0, 0, lerp(0.05, 1.62, u)] }, { bend: 0.12 }); }
  for (let i = 0; i < 9; i++) { const u = i / 8; feather(lerp(0.92, 0.56, u), 0.17, [c.dark, i % 2 ? c.enamel : c.enamel2], { p: [sh[0], sh[1], 0.12 + i * 0.006], r: [0, 0, lerp(0.02, 1.55, u)] }); }
  for (let i = 0; i < 8; i++) { const u = i / 7; feather(lerp(0.55, 0.36, u), 0.16, [c.main, c.light], { p: [sh[0], sh[1], 0.18 + i * 0.006], r: [0, 0, lerp(-0.02, 1.5, u)] }); }
  // body and neck under small feathers
  const spine = [[-0.5, -0.16, 0.06], [-0.24, -0.1, 0.08], [0.06, 0.0, 0.08], [0.32, 0.16, 0.08], [0.42, 0.42, 0.08], [0.4, 0.66, 0.08], [0.5, 0.86, 0.08]];
  const rad = (t) => lerp(0.13, 0.3, Math.sin(PI * clamp(t * 1.55)) ** 0.8) * (t > 0.5 ? lerp(1, 0.75, (t - 0.5) * 2) : 1);
  const body = relief(spine, rad, { flat: 0.8, seg: 30, radial: 10, color: (t, k) => mix(c.main, c.belly, clamp(0.5 - k * 0.7)) });
  g.add(part(body, null, K));
  shingles(g, K, body.userData.curve, rad, { from: 0.08, to: 0.94, size: 0.125, flat: 0.8, back: 1, angles: [0.7, 1.2, 1.7, 2.2], color: (t) => [c.dark, t > 0.62 ? mix(c.light, c.enamel, 0.55) : c.light] });
  // head: beak, eye, wattle, three crest plumes
  g.add(part(sph(0.15, 14, 10), c.main, K, { p: [0.54, 0.93, 0.1], s: [1.1, 1, 0.8] }));
  feather(0.3, 0.13, [c.light, c.belly], { p: [0.62, 0.95, 0.12], r: [0, 0, -PI / 2 - 0.18] }, { th: 0.06, fat: 0.55, bend: 0.25 });
  g.add(part(sph(0.036, 9, 7), c.white, K, { p: [0.59, 0.975, 0.205] }), part(sph(0.021, 8, 6), c.eye, K, { p: [0.6, 0.975, 0.23] }));
  feather(0.17, 0.09, [c.enamel2, c.enamel2], { p: [0.56, 0.84, 0.13], r: [0, 0, PI + 0.2] });
  for (const [x, y, a] of [[0.44, 1.34, 0.4], [0.28, 1.3, 0.8], [0.18, 1.16, 1.25]]) { g.add(part(sweep([[0.5, 1.02, 0.08], [lerp(0.48, x, 0.5), 1.16, 0.08], [x, y, 0.08]], { rx: 0.014, radial: 5, tubular: 7 }), c.main, K)); feather(0.2, 0.13, [c.enamel2, c.light], { p: [x, y - 0.03, 0.08], r: [0, 0, a - 0.2] }, { fat: 1.25 }); }
  return g;
}

// A carved cloud, w wide: a heap of curls on a wisp, facing +Z.
function cloud(w, c, flip = 1) {
  const g = group([], { s: [w * flip, w, w] }, 'cloud'), K = c.kind;
  const curl = (x, y, r, dir, z) => { const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = -PI / 2 - dir * t * 1.75 * TAU, q = lerp(r, r * 0.16, t); pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q + (r - q) * 0.1, z]); } g.add(part(sph(r * 0.98, 12, 6), c.dark, K, { p: [x, y, z - r * 0.12], s: [1, 1, 0.22] }), part(relief(pts, (t) => r * lerp(0.2, 0.1, t), { seg: 24, radial: 4, flat: 1, color: c.light }), null, K)); };
  curl(-0.22, 0.02, 0.17, 1, 0.02); curl(0.02, 0.13, 0.21, -1, 0.04); curl(0.25, 0.0, 0.15, -1, 0.02);
  for (const [y, x0, x1, k] of [[-0.13, -0.52, 0.42, 0.034], [-0.2, -0.3, 0.6, 0.026]]) g.add(part(relief([[x0, y - 0.02, 0], [(x0 + x1) / 2, y + 0.02, 0], [x1, y - 0.03, 0]], (t) => k * Math.sin(PI * clamp(t * 0.9 + 0.05)) + 0.006, { seg: 14, radial: 5, flat: 1, color: c.main }), null, K));
  return g;
}

// The pearl between them, wreathed in fire.
function flamingPearl(r, c, lit) {
  const g = group([], null, 'pearl');
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, geo = petal(r * (i % 2 ? 1.5 : 2.0), r * 0.75, { th: r * 0.2, bend: 0.45 }); g.add(part(paintFn(geo, byU(geo, [c.fin, c.light])), null, lit ? 'glow' : c.kind, { p: [Math.sin(-a) * r * 0.7, Math.cos(-a) * r * 0.7, 0], r: [0, 0, a] })); }
  g.add(part(lit ? lit(sph(r, 20, 14)) : sph(r, 20, 14), lit ? null : c.light, lit ? 'glow' : c.kind, { p: [0, 0, r * 0.2], s: [1, 1, 0.55] }));
  g.add(part(torus(r * 1.02, r * 0.1, 6, 26), c.main, c.kind, { p: [0, 0, r * 0.12] }));
  return g;
}

// Rows of rolling waves along the foot of a panel, facing +Z, base on y = 0.
function surf(w, r, rows, cols) {
  const g = group([], null, 'surf'), n = Math.round(w / (r * 2));
  for (let k = rows - 1; k >= 0; k--) for (let i = 0; i < n + (k % 2 ? -1 : 0); i++) {
    const x = (i - (n - 1 - (k % 2 ? 1 : 0)) / 2) * r * 2, y = k * r * 0.78;
    [1, 0.72, 0.44].forEach((q, j) => { const o = Array.from({ length: 13 }, (_, m) => [Math.cos((m / 12) * PI) * r * q, Math.sin((m / 12) * PI) * r * q]); g.add(part(plate([...o, [-r * q, -r * 0.3], [r * q, -r * 0.3]], 0.03, 0), cols[j], 'gloss', { p: [x, y, (rows - k) * 0.022 + j * 0.012] })); });
  }
  return g;
}

// The 囍 of a paper-cut, w x h in the XY plane: rounded bars, back on z = 0.
function doubleJoy(w, h, color, kind) {
  const g = group([], null, 'double-joy'), ux = w / 10, uy = h / 11, t = 0.62, d = 0.022;
  const bar = (x0, y0, x1, y1) => g.add(part(rbox((x1 - x0) * ux, (y1 - y0) * uy, d, 0.007, 1), color, kind, { p: [((x0 + x1) / 2) * ux, ((y0 + y1) / 2 - 5.5) * uy, d / 2] }));
  const ring = (x0, y0, x1, y1) => { bar(x0, y0, x1, y0 + t); bar(x0, y1 - t, x1, y1); bar(x0, y0, x0 + t, y1); bar(x1 - t, y0, x1, y1); };
  bar(-5, 8.35, 5, 8.97); bar(-5, 4.15, 5, 4.77); // the two long strokes the pair shares
  for (const x of [-2.5, 2.5]) { bar(x - 0.32, 8.4, x + 0.32, 11); bar(x - 1.75, 9.7, x + 1.75, 10.3); ring(x - 1.6, 5.95, x + 1.6, 7.95); bar(x - 1.4, 4.6, x - 0.75, 5.75); bar(x + 0.75, 4.6, x + 1.4, 5.75); ring(x - 1.75, 0, x + 1.75, 3.6); }
  return g;
}

// 普通: a red cloth with a gilt 囍 pinned to it, hung from a rod.
function wallCloth() {
  const g = group([], null, 'wall-0'), w = 1.62, h = 1.42, top = h / 2;
  const geo = new THREE.PlaneGeometry(w, h, 90, 16), pos = geo.attributes.position, c = new THREE.Color(), a = new THREE.Color(0xd8262a), b = new THREE.Color(0x7a0f1c);
  const wave = (x, v) => Math.sin(x * 21 + Math.sin(v * 3) * 0.3) * 0.5 + Math.sin(x * 9 + 1) * 0.5;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), v = 0.5 - pos.getY(i) / h; pos.setXYZ(i, x * (1 - 0.03 * Math.sin(v * PI * 0.8)), pos.getY(i) + Math.cos(x * 12) * 0.004 * v, 0.05 + wave(x, v) * 0.022 * (0.4 + v * 0.9)); }
  geo.computeVertexNormals(); geo.deleteAttribute('uv');
  g.add(part(paintFn(geo, (x, y) => c.copy(b).lerp(a, clamp(0.62 + wave(x, 0.5 - y / h) * 0.5))), null, 'matte'));
  // gilt hem and fringe
  for (let i = 0; i < 54; i++) { const x = lerp(-w / 2 + 0.02, w / 2 - 0.02, i / 53) * 0.98; g.add(part(cyl(0.011, 0.015, 0.12, 5), i % 2 ? C.gold : darken(C.gold, 0.2), 'soft', { p: [x, -top - 0.05, 0.05 + wave(x, 1) * 0.028] })); }
  g.add(part(sweep(Array.from({ length: 30 }, (_, i) => { const x = lerp(-w / 2, w / 2, i / 29) * 0.985; return [x, -top + 0.01, 0.062 + wave(x, 1) * 0.028]; }), { rx: 0.02, ry: 0.008, radial: 6, tubular: 80 }), C.gold, 'soft'));
  // rod, rings, cords to one nail
  g.add(part(cyl(0.026, 0.026, w + 0.24, 12), C.woodDark, 'soft', { p: [0, top + 0.05, 0.06], r: [0, 0, PI / 2] }));
  for (const s of [-1, 1]) g.add(part(sph(0.045, 10, 8), C.gold, 'soft', { p: [s * (w / 2 + 0.14), top + 0.05, 0.06] }), part(sweep([[s * (w / 2 + 0.04), top + 0.07, 0.06], [s * 0.05, top + 0.31, 0.03]], { rx: 0.008, radial: 5, tubular: 3 }), 0xd8b26a, 'matte'));
  for (let i = 0; i < 9; i++) g.add(part(torus(0.036, 0.009, 6, 14), C.gold, 'soft', { p: [lerp(-w / 2 + 0.06, w / 2 - 0.06, i / 8), top + 0.034, 0.06], r: [0, PI / 2, 0] }));
  g.add(part(cyl(0.022, 0.022, 0.05, 10), C.gold, 'soft', { p: [0, top + 0.31, 0.025], r: [PI / 2, 0, 0] }));
  g.add(place(doubleJoy(0.86, 0.9, C.gold, 'soft'), { p: [0, -0.02, 0.1] }));
  return bake(g);
}

// How the dragon coils on both carvings: tail low, a loop, the neck arching toward the
// pearl. kx, ky fit it to the panel.
const COIL = [[-1.34, -0.3], [-1.12, -0.6], [-0.7, -0.66], [-0.4, -0.42], [-0.56, -0.1], [-0.96, -0.02], [-1.26, 0.2], [-1.26, 0.52], [-1.02, 0.7], [-0.76, 0.66]];
const coiled = (kx, ky, dx = 0, dy = 0) => COIL.map(([x, y], i) => [x * kx + dx, y * ky + dy, 0.1 + (i > 6 ? 0.04 : 0)]);
const LEGS = [ // [where, side, direction, size]
  [0.17, -1, -1.9, 0.8], [0.43, -1, -0.35, 0.95], [0.7, -1, -0.5, 0.85], [0.86, -1, -0.75, 1]];

// 升级: dragon and phoenix carved in camphor wood, in a rosewood frame.
function wallCarved() {
  const g = group([], null, 'wall-1'), w = 2.5, h = 1.62, c = WOODCARVING, md = 0x7c3c20;
  g.add(part(rbox(w - 0.06, h - 0.06, 0.05, 0.01, 1), 0x3d1a10, 'soft', { p: [0, 0, 0.025] }));
  g.add(frameBars(w, h, 0.13, 0.15, md, 'soft'), frameBars(w - 0.24, h - 0.24, 0.028, 0.1, c.main, 'soft'), frameBars(w - 0.02, h - 0.02, 0.022, 0.162, c.fin, 'soft'));
  // fretwork corners
  const fret = (sx, sy) => { const f = group([], { p: [sx * (w / 2 - 0.145), sy * (h / 2 - 0.145), 0.05], s: [-sx, -sy, 1] }); for (const [x0, y0, x1, y1] of [[0, 0.11, 0.3, 0.11], [0.11, 0, 0.11, 0.3], [0.3, 0, 0.3, 0.11], [0, 0.3, 0.11, 0.3], [0.2, 0.11, 0.2, 0.2], [0.11, 0.2, 0.2, 0.2]]) f.add(part(box(Math.max(0.022, x1 - x0 + 0.022), Math.max(0.022, y1 - y0 + 0.022), 0.04), c.fin, 'soft', { p: [(x0 + x1) / 2, (y0 + y1) / 2, 0] })); return f; };
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.add(fret(sx, sy));
  g.add(dragon(coiled(0.76, 0.76, 0.0, -0.02), 0.08, c, { back: 1, legs: LEGS.slice(1), head: { s: 3.3, rz: -0.2 }, scale: 0.72 }));
  g.add(place(phoenix(c, { tails: [[[-0.4, -0.12], [-0.8, -0.4], [-0.85, -0.85], [-0.45, -1.15], [0.0, -1.12]], [[-0.36, -0.18], [-0.5, -0.5], [-0.25, -0.8], [0.25, -0.78], [0.6, -0.55]], [[-0.42, -0.02], [-0.95, -0.12], [-1.12, -0.5], [-1.02, -0.95]]] }), { p: [0.54, 0.04, 0.08], s: [-0.42, 0.42, 0.42] }));
  g.add(place(flamingPearl(0.075, c), { p: [-0.02, 0.36, 0.1] }));
  for (const [x, y, k, f] of [[0.12, -0.52, 0.36, 1], [0.03, -0.02, 0.3, -1]]) g.add(place(cloud(k, c, f), { p: [x, y, 0.07] }));
  return bake(fitted(g, 1.12));
}

// 满星: the great wall. Red lacquer and gold leaf, a gold dragon and phoenix around a
// burning pearl, waves at their feet, a palace lamp on each side.
function wallGold() {
  const g = group([], null, 'wall-2'), w = 3.0, h = 2.1, c = GOLDCARVING, gold = 0xffb93a, K = 'metal';
  // field: lacquer glowing around the pearl, rays and flecks of gold leaf
  const field = picture('lacquer', 1024, 720, (x, W, H) => {
    const cx = W / 2, cy = H * 0.36, R = rng(77), bg = x.createRadialGradient(cx, cy, 20, cx, cy, W * 0.62);
    bg.addColorStop(0, '#ff6a2e'); bg.addColorStop(0.18, '#e2331f'); bg.addColorStop(0.55, '#b0161a'); bg.addColorStop(1, '#6a0a14'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, d = i % 2 ? 0.018 : 0.034, g1 = x.createRadialGradient(cx, cy, 70, cx, cy, W * 0.6); g1.addColorStop(0, 'rgba(255,206,96,0.62)'); g1.addColorStop(1, 'rgba(255,190,70,0.04)'); x.fillStyle = g1; x.beginPath(); x.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60); x.lineTo(cx + Math.cos(a - d) * W, cy + Math.sin(a - d) * W); x.lineTo(cx + Math.cos(a + d) * W, cy + Math.sin(a + d) * W); x.fill(); }
    for (let i = 0; i < 420; i++) { const a = R() * TAU, d = Math.pow(R(), 0.6) * W * 0.6, s = 1 + R() * 4.5; x.save(); x.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d); x.rotate(R() * 3); x.fillStyle = `rgba(255,${200 + Math.floor(R() * 40)},110,${0.25 + R() * 0.6})`; x.fillRect(-s, -s * 0.7, s * 2, s * 1.4); x.restore(); }
  });
  g.add(sheet(field, w, h, 'glow', { p: [0, 0, 0.03] }));
  g.add(part(rbox(w + 0.3, h + 0.3, 0.06, 0.02, 1), P.rosewoodDark, 'soft', { p: [0, 0, -0.005 + 0.0] }));
  g.children[g.children.length - 1].position.z = -0.002; g.children[g.children.length - 1].scale.z = 1; // its face lies just behind the picture
  g.add(frameBars(w + 0.3, h + 0.3, 0.17, 0.14, P.lacquerDeep, 'gloss'), frameBars(w + 0.03, h + 0.03, 0.045, 0.16, gold, K), frameBars(w + 0.33, h + 0.33, 0.04, 0.17, gold, K));
  for (let i = 0; i < 46; i++) { const u = i / 46, per = 2 * (w + 0.15 + h + 0.15), d = u * per, W2 = w + 0.15, H2 = h + 0.15; const q = d < W2 ? [d - W2 / 2, H2 / 2] : d < W2 + H2 ? [W2 / 2, H2 / 2 - (d - W2)] : d < 2 * W2 + H2 ? [W2 / 2 - (d - W2 - H2), -H2 / 2] : [-W2 / 2, -H2 / 2 + (d - 2 * W2 - H2)]; g.add(part(sph(0.026, 7, 5), i % 2 ? gold : 0xffe7a6, K, { p: [q[0], q[1], 0.145], s: [1, 1, 0.6] })); }
  // crest: gilt clouds rising to a jewel
  const crest = [[-1.0, 0], [-0.92, 0.09], [-0.7, 0.1], [-0.6, 0.19], [-0.36, 0.2], [-0.24, 0.31], [0, 0.4], [0.24, 0.31], [0.36, 0.2], [0.6, 0.19], [0.7, 0.1], [0.92, 0.09], [1.0, 0]].reverse(), ty = h / 2 + 0.13;
  g.add(part(plate(crest, 0.13, 0.03), gold, K, { p: [0, ty, 0.01] }), part(plate(crest.map(([x, y]) => [x * 0.9, y * 0.82 + 0.01]), 0.14, 0.02), P.lacquer, 'gloss', { p: [0, ty, 0.018] }));
  for (const s of [-1, 1]) g.add(place(cloud(0.42, c, s), { p: [s * 0.52, ty + 0.1, 0.17] }));
  g.add(part(sph(0.1, 16, 10), 0xff3a2a, 'gloss', { p: [0, ty + 0.17, 0.16], s: [1, 1, 0.6] }), part(torus(0.11, 0.022, 7, 26), gold, K, { p: [0, ty + 0.17, 0.165] }));
  for (const sx of [-1, 1]) { g.add(place(scroll(0.42, gold, K), { p: [sx * (w / 2 + 0.02), ty + 0.02, 0.1] })); for (const y of [-1]) g.add(place(scroll(0.42, gold, K), { p: [sx * (w / 2 + 0.02), y * (h / 2 + 0.14), 0.1], r: [0, 0, PI] })); }

  // the two of them
  g.add(dragon(coiled(1, 1, 0.02, 0.04), 0.112, c, { back: 1, legs: LEGS, head: { s: 3.35, rz: -0.22 }, scale: 0.6 }));
  g.add(place(phoenix(c, { tails: [
    [[-0.4, -0.12], [-0.86, -0.5], [-0.78, -1.0], [-1.02, -1.4], [-0.86, -1.66]], [[-0.36, -0.18], [-0.56, -0.65], [-0.34, -1.1], [-0.52, -1.5], [-0.26, -1.72]],
    [[-0.3, -0.2], [-0.22, -0.65], [0.1, -1.0], [0.02, -1.38], [0.36, -1.6]], [[-0.42, -0.05], [-0.96, -0.2], [-1.12, -0.62], [-1.08, -0.98]],
  ] }), { p: [0.76, 0.14, 0.12], s: [-0.58, 0.58, 0.58] }));
  g.add(place(flamingPearl(0.12, { ...c, fin: 0xff8a1e, light: 0xfff0a8 }, (geo) => paintFn(geo, (x, y, z) => mix(0xffc24a, 0xffffff, clamp(z / 0.12)))), { p: [0, 0.32, 0.16] }));
  for (const [x, y, k, f] of [[0.1, -0.42, 0.46, 1], [0.0, 0.84, 0.42, -1], [1.26, 0.84, 0.3, -1]]) g.add(place(cloud(k, c, f), { p: [x, y, 0.07] }));
  g.add(place(surf(w - 0.02, 0.125, 2, [gold, 0x1c8f86, 0xffe7a6]), { p: [0, -h / 2 + 0.05, 0.04] }));

  // side lamps on gilt arms
  const lamps = [];
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.36), l = group([], { p: [x, 0.28, 0.3] });
    g.add(part(rbox(0.13, 0.42, 0.05, 0.02, 2), gold, K, { p: [s * (w / 2 + 0.1), 0.42, 0.17] }));
    g.add(part(sweep([[s * (w / 2 + 0.1), 0.34, 0.2], [s * (w / 2 + 0.16), 0.5, 0.26], [s * (w / 2 + 0.3), 0.72, 0.3], [x, 0.66, 0.3], [x + s * 0.01, 0.58, 0.3]], { rx: (t) => lerp(0.032, 0.02, t), radial: 8, tubular: 20 }), gold, K));
    l.add(part(facet(lathe([[0.2, 0.17], [0.19, 0.195], [0.08, 0.27], [0.03, 0.3], [0, 0.3]], 6)), P.lacquer, 'gloss'), part(facet(lathe([[0, 0.165], [0.2, 0.17]].reverse(), 6)), P.lacquerDeep, K));
    l.add(part(facet(lathe([[0.11, -0.19], [0.145, 0.17]], 6)), 0xffe2a0, 'glow'));
    l.add(part(paintGrad(facet(lathe([[0.112, -0.19], [0.147, 0.17]], 6)), 0xffb04a, 0xfff6d4, 'y'), null, 'glow'));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; l.add(part(sweep([[Math.sin(a) * 0.112, -0.19, Math.cos(a) * 0.112], [Math.sin(a) * 0.148, 0.17, Math.cos(a) * 0.148]], { rx: 0.011, radial: 5, tubular: 2 }), P.rosewood, K), part(sph(0.02, 7, 5), gold, K, { p: [Math.sin(a) * 0.2, 0.18, Math.cos(a) * 0.2] }), place(tassel(0.2, { r: 0.018 }), { p: [Math.sin(a) * 0.2, 0.17, Math.cos(a) * 0.2] })); }
    l.add(part(facet(lathe([[0, -0.26], [0.06, -0.25], [0.13, -0.2], [0.13, -0.185], [0, -0.185]], 6)), gold, K), place(tassel(0.36, { r: 0.04, bead: P.jade }), { p: [0, -0.25, 0] }));
    g.add(l); lamps.push([x, 0.28, 0.36]);
  }
  g.add(halos(lamps, 0xffc470, 1.25, 0.75), halos([[0, 0.32, 0.34]], 0xffd27a, 1.0, 0.7));
  g.add(halos([[-1.2, 0.74, 0.42], [0.95, 0.72, 0.4], [-0.44, -0.3, 0.4], [1.2, -0.6, 0.36], [-1.05, -0.5, 0.36], [0, ty + 0.2, 0.3]], 0xfff4cc, 0.3, 0.95, true));
  for (const s of [-1, 1]) g.add(wash(0xffb35a, 2.4, 3.2, 0.7, [s * (w / 2 + 0.36), 0.25, -0.004]));
  g.add(wash(0xff8a3a, 5.6, 4.4, 0.5, [0, 0.1, -0.006]));
  // everything sits in front of the wall it hangs on
  g.children.forEach((o) => { if (!o.isMesh || !o.userData.wash) o.position.z += 0.03; else o.position.z += 0.02; });
  return bake(g);
}

export const MAIN_WALLS = [wallCloth, wallCarved, wallGold];
