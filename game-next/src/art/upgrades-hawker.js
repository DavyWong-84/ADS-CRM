// Bought upgrades of stage 1 (路边炒档) as things in the shop: see upgrades.js for the contract.
//
// Where there is room for them in the cook's view: around the foot of each wok, on its rim,
// on the two posts, along the edge of the awning, on the street behind the customers (between
// two of them and beside the posts) and in one gap of the warming shelf's row.
import {
  THREE, C, TAU, rng, lerp, part, group, place, bake, label, merge, fontsReady,
  rbox, box, cyl, cone, sph, torus, disc, lathe, sweep, slab, paintFn, darken, lighten,
} from './kit.js';
import { D } from './dims.js';

// Colours the shared palette does not have.
const P = {
  castIron: 0x35313a, castEdge: 0x6b6570, brass: 0xe0a43a, copper: 0xd9773f, copperLight: 0xffb27c,
  steelLip: 0xe9eef2, wrap: 0xd6362c,
  stool: 0xf0392b, stoolLeg: 0xb92319, tableTop: 0xfff3da, tableRim: 0x2f9b8a, alu: 0xaeb6bd,
  neonBoard: 0x1c1836, neonEdge: 0x3a3266, neonPink: 0xff4f9a, neonCyan: 0x59f0ff, neonYellow: 0xffe14d, bulbOff: 0x7a4a2a,
  basin: 0x2f6fc4, ice: 0xe8f6ff, iceShade: 0xb9dcf2, prawn: 0xff7a45, prawnStripe: 0xe04a1f, prawnHead: 0xff5a2a, claw: 0x2e63c9,
  paper: 0xfff1cf, silk: 0xb8261c, roller: 0x5a3218,
};

const Y = D.counterY;
const POST_X = D.counterW / 2 + 0.03, POST_Z = D.counterZ0 + 0.03; // the posts of stall.js

// Have the display font ready for what is written on the things below.
fontsReady('小炒镬气');

/* ----------------------------------------------------------------- flames */

const TONGUE = [[0, 0.62, 0x2f6dff], [0.2, 1, 0x7fc4ff], [0.48, 0.86, 0xffe27a], [0.76, 0.48, 0xff9a24]]; // [height, width, colour]
const TIP = 0xff4a17, SIDES = 5;

/**
 * Standing flames, all in one unlit mesh whose tips sway (userData.update).
 * spots: [{ x, y, z, h, r, dx, dz }]  root, height, thickness and how far the tip leans.
 * still: painted geometry that glows too but does not move (embers).
 */
export function flames(spots, { still = [], tongue = TONGUE, tip = TIP } = {}) {
  const per = tongue.length * SIDES + 1, pos = [], colour = [], idx = [], c = new THREE.Color(), R = rng(17);
  const look = spots.map(() => ({ phase: R() * TAU, speed: lerp(6, 9.5, R()) }));
  const point = (s, l, u, w, a, t) => {
    const lift = 1 + 0.2 * Math.sin(t * l.speed + l.phase), sway = u * u * s.h * 0.2 * Math.sin(t * l.speed * 0.6 + l.phase * 2);
    return [s.x + Math.cos(a) * w * s.r + (s.dx || 0) * u * u + sway, s.y + u * s.h * lift, s.z + Math.sin(a) * w * s.r + (s.dz || 0) * u * u];
  };
  const shape = (i, out, o, t) => { // writes flame i into `out` from index o on
    tongue.forEach(([u, w], j) => { for (let k = 0; k < SIDES; k++) out.set(point(spots[i], look[i], u, w, (k / SIDES) * TAU, t), o + (j * SIDES + k) * 3); });
    out.set(point(spots[i], look[i], 1, 0, 0, t), o + (per - 1) * 3);
  };
  const first = new Float32Array(spots.length * per * 3);
  spots.forEach((s, i) => {
    shape(i, first, i * per * 3, 0);
    for (const [, , hex] of tongue) for (let k = 0; k < SIDES; k++) { c.set(hex); colour.push(c.r, c.g, c.b); }
    c.set(tip); colour.push(c.r, c.g, c.b);
    const o = i * per, last = o + (tongue.length - 1) * SIDES;
    for (let k = 0; k < SIDES; k++) {
      const n = (k + 1) % SIDES;
      for (let j = 0; j < tongue.length - 1; j++) {
        const a = o + j * SIDES + k, b = o + j * SIDES + n;
        idx.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
      }
      idx.push(last + k, o + per - 1, last + n);
    }
  });
  pos.push(...first);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.setIndex(idx);
  const geo = merge([g, ...still]), all = geo.attributes.position;
  all.setUsage(THREE.DynamicDrawUsage);
  geo.computeBoundingSphere();
  geo.boundingSphere.radius *= 1.2; // the tips move
  const mesh = part(geo, null, 'glow');
  mesh.userData.noBake = true;
  mesh.userData.update = (t) => {
    spots.forEach((s, i) => shape(i, all.array, i * per * 3, t));
    all.needsUpdate = true;
  };
  return mesh;
}

/* ------------------------------------------------------------------- fire */

// 猛火炉: a cast-iron crown around the foot of a burner, a flame between every two of its
// teeth. Level 2 has a brass gas ring in front of it with a second row of flames.
function fireCrown(level) {
  const big = level >= 2, n = big ? 14 : 11, g = group([], null, 'fireCrown'), spots = [];
  const I = P.castIron, E = P.castEdge;
  g.add(part(lathe([[0.4, 0, I], [0.412, 0.006, I], [0.412, 0.03, I], [0.402, 0.042, E], [0.362, 0.046, E], [0.352, 0.036, I], [0.345, 0, I]], 32), null, 'iron'));
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU + Math.PI / 2, x = Math.cos(a), z = Math.sin(a);
    g.add(part(cyl(0.017, 0.027, 0.075, 6), big ? P.brass : E, 'iron', { p: [x * 0.383, 0.066, z * 0.383] }));
    const b = (i / n) * TAU + Math.PI / 2, bx = Math.cos(b), bz = Math.sin(b);
    spots.push({ x: bx * 0.388, y: 0.03, z: bz * 0.388, h: big ? 0.2 : 0.15, r: big ? 0.035 : 0.032, dx: bx * 0.04, dz: bz * 0.04 });
  }
  if (big) {
    // only toward the cook: beside the neighbouring wok there is no room for it
    const arc = Math.PI * 0.62, from = Math.PI / 2 - arc / 2, R0 = 0.442, m = 8;
    const ring = Array.from({ length: 9 }, (_, i) => { const a = from + (i / 8) * arc; return [Math.cos(a) * R0, 0.02, Math.sin(a) * R0]; });
    g.add(part(sweep(ring, { rx: 0.018, radial: 6, tubular: 18 }), P.brass, 'iron'));
    for (let i = 0; i < m; i++) {
      const a = from + ((i + 0.5) / m) * arc, x = Math.cos(a), z = Math.sin(a);
      spots.push({ x: x * R0, y: 0.03, z: z * R0, h: 0.1, r: 0.022, dx: x * 0.02, dz: z * 0.02 });
    }
  }
  const fire = flames(spots);
  g.add(fire);
  g.traverse((o) => { o.castShadow = false; });
  g.userData.update = fire.userData.update;
  return bake(g);
}

/* -------------------------------------------------------------- thick pan */

// 厚底镬: a heavy lip around the wok's own rim, which stays visible inside it. Same origin as
// cookware.wok(), and it hangs on the station so that it moves along when the wok is tossed.
function heavyLip(level) {
  const big = level >= 2, out = big ? 0.408 : 0.396, A = big ? P.copper : P.steelLip, B = big ? P.copperLight : 0xffffff, U = darken(A, 0.35);
  const kind = big ? 'soft' : 'iron', g = group([
    part(lathe([[0.35, 0.128, U], [out - 0.012, 0.132, U], [out, 0.145, A], [out, 0.17, A], [out - 0.008, 0.184, B], [0.372, 0.187, B], [0.364, 0.178, A], [0.362, 0.16, A]], 36), null, kind),
  ], null, 'heavyLip');
  const rivets = big ? 12 : 6;
  for (let i = 0; i < rivets; i++) {
    const a = ((i + 0.5) / rivets) * TAU;
    g.add(part(sph(0.0135, 6, 3), big ? P.brass : C.steelDark, kind, { p: [Math.cos(a) * 0.387, 0.185, Math.sin(a) * 0.387], s: [1, 0.7, 1] }));
  }
  // level 2: the two ears are wrapped in red cloth
  if (big) for (const sx of [-1, 1]) g.add(part(torus(0.062, 0.023, 6, 10, Math.PI), P.wrap, 'soft', { p: [sx * 0.356, 0.17, 0], r: [0, Math.PI / 2, 0] }));
  g.traverse((o) => { o.castShadow = false; });
  return bake(g);
}

/* ----------------------------------------------------------------- stools */

// Red plastic stool, 0.45 high: four splayed legs under a rounded seat with a grip hole.
function stool(y = 0, legs = true) {
  const g = group([
    part(rbox(0.32, 0.06, 0.32, 0.026, 1), P.stool, 'soft', { p: [0, 0.42, 0] }),
    part(cyl(0.2, 0.213, 0.05, 4), P.stoolLeg, 'soft', { p: [0, 0.37, 0], r: [0, Math.PI / 4, 0] }),
    part(torus(0.034, 0.009, 4, 10), lighten(P.stool, 0.25), 'soft', { p: [0, 0.451, 0], r: [Math.PI / 2, 0, 0] }),
    part(disc(0.032, 10), 0x5a0f0a, 'soft', { p: [0, 0.4525, 0] }),
  ], { p: [0, y, 0] });
  if (legs) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(part(cyl(0.042, 0.036, 0.42, 4), P.stoolLeg, 'soft', { p: [sx * 0.142, 0.2, sz * 0.142], r: [sz * -0.09, 0, sx * 0.09] }));
  }
  return g;
}

// Folding table with a round top, 0.72 high, supper for two on it.
function supperTable(seed) {
  const T = P.tableTop, E = P.tableRim, top = 0.72, g = group([
    part(lathe([[0, top - 0.04, T], [0.34, top - 0.04, T], [0.365, top - 0.03, E], [0.372, top - 0.012, E], [0.36, top + 0.002, E], [0.335, top, E], [0.335, top, T], [0, top, T]], 26), null, 'soft'),
  ]);
  for (const a of [0.5, 0.5 + Math.PI / 2]) for (const s of [-1, 1]) g.add(part(cyl(0.018, 0.018, 0.84, 6), P.alu, 'soft', { p: [0, 0.34, 0], r: [0, a, s * 0.62] }));
  // a plate of fried noodles, two iced teas with a straw, a chopstick tin
  g.add(part(lathe([[0, 0], [0.09, 0], [0.13, 0.02], [0.125, 0.026], [0.08, 0.012], [0, 0.012]], 14), C.ceramic, 'soft', { p: [-0.11, top, 0.06] }));
  const heap = sph(0.085, 9, 6);
  paintFn(heap, (x, y, z, i) => (i % 3 ? C.kwayteowFried : darken(C.kwayteowFried, 0.3)));
  g.add(part(heap, null, 'soft', { p: [-0.11, top + 0.016, 0.06], s: [1, 0.55, 1] }));
  g.add(part(torus(0.026, 0.012, 5, 9, 4.4), C.prawnDark, 'soft', { p: [-0.1, top + 0.066, 0.08], r: [Math.PI / 2, 0, seed] }));
  for (const [x, z, tea] of [[0.16, 0.14, 0xd9803a], [0.02, -0.19, 0x7a4526]]) {
    g.add(part(lathe([[0, 0, tea], [0.036, 0, tea], [0.043, 0.085, tea], [0.045, 0.085, 0xf4e6d0], [0.046, 0.105, 0xf4e6d0], [0.04, 0.1, 0xf4e6d0], [0, 0.1, lighten(tea, 0.25)]], 10), null, 'soft', { p: [x, top, z] }));
    g.add(part(cyl(0.007, 0.007, 0.14, 5), C.plasticRed, 'soft', { p: [x + 0.012, top + 0.13, z], r: [0.15, 0, -0.3] }));
  }
  g.add(part(cyl(0.036, 0.034, 0.1, 9), C.plasticGreen, 'soft', { p: [0.2, top + 0.05, -0.08] }));
  for (let i = 0; i < 4; i++) g.add(part(cyl(0.006, 0.006, 0.15, 4), C.bamboo, 'soft', { p: [0.2 + (i % 2 ? 0.012 : -0.012), top + 0.13, -0.08 + (i > 1 ? 0.012 : -0.012)], r: [i > 1 ? 0.14 : -0.14, 0, i % 2 ? -0.14 : 0.14] }));
  return g;
}

/* ------------------------------------------------------------------- sign */

// A bent neon tube through `points`.
const tube = (points, color, r = 0.013, tubular) => part(sweep(points, { rx: r, radial: 4, tubular }), color, 'glow');
// Outline of a rounded rectangle in the XY plane, as points for a closed tube.
function frameTube(w, h, r, color, radius = 0.013) {
  const pts = [], n = 3;
  [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => {
    for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; pts.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r, 0]); }
  });
  return part(sweep(pts, { rx: radius, radial: 4, tubular: 44, closed: true }), color, 'glow');
}

// 霓虹招牌: a standing neon board 小炒 on the right-hand post. Origin = its upper bracket.
// Level 2 is larger, has an arrow pointing at the stall and a chain of running bulbs.
function neonBoard(level) {
  const big = level >= 2, w = big ? 0.285 : 0.24, h = big ? 0.72 : 0.56, cy = -h / 2 - 0.03;
  const g = group([
    part(rbox(w, h, 0.05, 0.035, 2), P.neonEdge, 'soft', { p: [0, cy, -0.008] }),
    part(rbox(w - 0.03, h - 0.03, 0.05, 0.028, 1), P.neonBoard, 'soft', { p: [0, cy, 0] }),
    place(frameTube(w - (big ? 0.085 : 0.05), h - (big ? 0.085 : 0.05), 0.04, big ? P.neonCyan : P.neonPink), { p: [0, cy, 0.034] }),
    part(rbox(0.05, 0.05, 0.09, 0.014, 1), C.iron, 'soft', { p: [0, -0.01, -0.03] }),
    label('小炒', big ? 0.44 : 0.4, { vertical: true, color: '#fff6c8', stroke: '#ff3d86', strokeW: 0.16, padX: 0.1, padY: 0.04, t: { p: [0, cy + (big ? 0.05 : 0), 0.032] } }),
  ], null, 'neonBoard');
  if (!big) return bake(g);
  g.add(tube([[0.075, cy - 0.245, 0.034], [-0.02, cy - 0.245, 0.034], [-0.075, cy - 0.245, 0.034]], P.neonYellow, 0.012, 4));
  g.add(tube([[-0.04, cy - 0.21, 0.034], [-0.08, cy - 0.245, 0.034], [-0.04, cy - 0.28, 0.034]], P.neonYellow, 0.012, 6));
  // two half chains of bulbs that light up in turn, over a row of dark ones
  const lit = [0, 1].map((k) => { const m = group([], null, 'bulbs' + k); m.userData.dynamic = true; return m; });
  const at = [], bw = w - 0.03, bh = h - 0.03;
  for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) at.push([sx * bw / 2, cy - bh / 2 + (i + 0.5) * (bh / 8), i + (sx > 0 ? 0 : 1)]);
  for (let i = 0; i < 3; i++) for (const sy of [-1, 1]) at.push([(i - 1) * (bw / 3), cy + sy * bh / 2, i + (sy > 0 ? 1 : 0)]);
  for (const [x, y, i] of at) {
    g.add(part(sph(0.012, 5, 3), P.bulbOff, 'soft', { p: [x, y, 0.024] }));
    lit[i % 2].add(part(sph(0.017, 5, 4), 0xffe9a0, 'glow', { p: [x, y, 0.026] }));
  }
  g.add(...lit);
  bake(g);
  g.userData.update = (t) => { const k = Math.floor(t * 2.6) % 2; lit[k].visible = true; lit[1 - k].visible = false; };
  g.userData.update(0);
  return g;
}

// Level 2: tubes around both posts, along the awning's edge and around the big signboard.
// Origin on the worktop, between the posts.
function neonTrim() {
  const g = group([], null, 'neonTrim'), top = 1.72;
  for (const sx of [-1, 1]) {
    const pts = [], turns = 6;
    for (let i = 0; i <= turns * 7; i++) { const a = (i / 7) * TAU * sx; pts.push([sx * POST_X + Math.cos(a) * 0.066, lerp(0.13, top, i / (turns * 7)), Math.sin(a) * 0.066]); }
    g.add(tube(pts, sx < 0 ? P.neonCyan : P.neonPink, 0.0125, turns * 12));
  }
  // the scallops of the awning on the cook's side (nine, as wide as the stripes)
  const n = 9, sw = 0.34, wave = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) wave.push([(i - n / 2 + k / 4) * sw, 1.815 - Math.sin((k / 4) * Math.PI) * 0.062, 0.115]);
  wave.push([(n / 2) * sw, 1.815, 0.115]);
  g.add(tube(wave, P.neonPink, 0.0125, 90));
  g.add(tube([[-1.53, 1.925, 0.1], [0, 1.925, 0.1], [1.53, 1.925, 0.1]], P.neonCyan, 0.0125, 2));
  // around the signboard on the far eave
  g.add(place(frameTube(2.04, 0.54, 0.07, P.neonCyan, 0.018), { p: [0, 2.015, -1.19], r: [-0.42, 0, 0] }));
  return bake(g);
}

/* ----------------------------------------------------------------- prawns */

// One big-headed river prawn curled on its side, 0.13 across: banded body, tail fan, two long
// blue claws and feelers. It lies on y = 0 and looks toward -X, its back toward -Z.
function bigPrawn() {
  const R0 = 0.04, T = 10, radial = 7, pts = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI * 1.12 + (i / 8) * 3.7; pts.push([Math.cos(a) * R0, 0.022, Math.sin(a) * R0]); }
  const body = sweep(pts, { rx: (t) => lerp(0.026, 0.011, t), radial, tubular: T }), tail = pts[8];
  paintFn(body, (x, y, z, i) => (Math.floor(i / radial) % 2 ? P.prawnStripe : P.prawn));
  const g = group([
    part(body, null, 'gloss'),
    part(sph(0.037, 9, 6), P.prawnHead, 'gloss', { p: [-0.047, 0.03, 0.026], r: [0, 0.35, 0], s: [0.95, 0.9, 1.4] }),
    part(sph(0.012, 6, 4), 0xffffff, 'gloss', { p: [-0.05, 0.06, 0.046] }),
    part(sph(0.0085, 5, 4), C.charcoal, 'gloss', { p: [-0.049, 0.069, 0.05] }),
  ]);
  for (const s of [-1, 1]) {
    g.add(part(slab([[-0.008, 0], [0.012, -0.012], [0.036, -0.008], [0.036, 0.008], [0.012, 0.012]], 0.008, 0, 1), P.prawnStripe, 'gloss', { p: [tail[0], 0.014, tail[2]], r: [0, 2.5 + s * 0.5, 0] }));
  }
  for (const [x1, z1, x2, z2] of [[-0.09, 0.09, -0.065, 0.15], [-0.03, 0.095, -0.005, 0.14]]) {
    g.add(part(sweep([[-0.05, 0.022, 0.05], [x1, 0.032, z1], [x2, 0.026, z2]], { rx: (t) => lerp(0.0075, 0.012, t), radial: 5, tubular: 6 }), P.claw, 'gloss'));
  }
  return g;
}

// 大头虾: a blue tub of crushed ice with three big prawns on it. 0.29 across, 0.17 high.
function prawnTub() {
  const W = 0xf4f8fb, B = P.basin, U = darken(P.basin, 0.25), g = group([
    part(lathe([[0, 0, U], [0.112, 0, U], [0.118, 0.01, B], [0.136, 0.088, B], [0.146, 0.09, W], [0.146, 0.102, W], [0.132, 0.1, W], [0.126, 0.08, W], [0, 0.08, W]], 20), null, 'gloss'),
    part(sph(0.13, 12, 5), P.ice, 'gloss', { p: [0, 0.075, 0], s: [1, 0.42, 1] }),
  ], null, 'prawnTub');
  const R = rng(8);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + R(), d = lerp(0.08, 0.115, R());
    g.add(part(box(0.036, 0.03, 0.032), i % 3 ? P.ice : P.iceShade, 'gloss', { p: [Math.cos(a) * d, 0.117 - d * 0.14, Math.sin(a) * d], r: [R() * 2, R() * 3, R() * 2] }));
  }
  // two in front with their claws over the rim, one behind
  for (const [x, z, y, ry, s] of [[-0.052, 0.022, 0.115, -0.3, 1.12], [0.066, 0.026, 0.115, 0.5, 1.12], [0.01, -0.066, 0.124, -1.1, 1.12]]) {
    g.add(place(bigPrawn(), { p: [x, y, z], r: [0.12, ry, 0], s }));
  }
  return bake(g);
}

/* ----------------------------------------------------------------- scroll */

// 镬气心得: the hand-written scroll of the old master, hanging on the left-hand post with a
// gold flame medal on top. Origin = the nail it hangs from.
function flameScroll() {
  const w = 0.205, h = 0.4, y = -0.11 - h / 2, g = group([
    part(rbox(w, h, 0.012, 0.005, 1), P.silk, 'soft', { p: [0, y, 0] }),
    part(rbox(w - 0.035, h - 0.05, 0.016, 0.005, 1), P.paper, 'soft', { p: [0, y, 0.002] }),
    label('镬气', 0.32, { vertical: true, color: '#2a1512', padX: 0.03, padY: 0.02, t: { p: [0, y - 0.008, 0.013] } }),
  ], null, 'flameScroll');
  for (const [dy, r] of [[h / 2, 0.015], [-h / 2, 0.018]]) {
    g.add(part(cyl(r, r, w + 0.03, 8), P.roller, 'soft', { p: [0, y + dy, 0.004], r: [0, 0, Math.PI / 2] }));
    for (const sx of [-1, 1]) g.add(part(sph(r * 1.35, 6, 4), C.gold, 'soft', { p: [sx * (w / 2 + 0.018), y + dy, 0.004] }));
  }
  // medal: a flame cut out of gold on a red disc
  const flame = [[0, 0.05], [-0.034, 0.03], [-0.038, -0.002], [-0.02, -0.026], [-0.014, -0.012], [0.004, -0.056], [0.024, -0.022], [0.038, 0.006], [0.03, 0.034]];
  g.add(part(cyl(0.074, 0.074, 0.018, 20), C.gold, 'soft', { p: [0, -0.045, 0.016], r: [Math.PI / 2, 0, 0] }));
  g.add(part(cyl(0.062, 0.062, 0.022, 20), P.silk, 'soft', { p: [0, -0.045, 0.017], r: [Math.PI / 2, 0, 0] }));
  g.add(part(slab(flame, 0.014, 0.003, 2), C.flame, 'soft', { p: [0, -0.045, 0.026], r: [Math.PI / 2, 0, 0] }));
  g.add(part(slab(flame, 0.014, 0.003, 2), C.flameCore, 'soft', { p: [0.001, -0.056, 0.032], r: [Math.PI / 2, 0, 0], s: [0.45, 1, 0.45] }));
  // tassel
  g.add(part(sph(0.015, 6, 4), C.gold, 'soft', { p: [0, y - h / 2 - 0.035, 0.004] }));
  g.add(part(cone(0.022, 0.09, 8), P.silk, 'soft', { p: [0, y - h / 2 - 0.085, 0.004] }));
  g.traverse((o) => { o.castShadow = false; });
  return bake(g);
}

/* ------------------------------------------------------------------ looks */

export const UPGRADE_LOOKS = {
  fire: (level, env) => env.stations.map(({ x, z }) => env.add(fireCrown(level), x, Y, z)),

  thick: (level, env) => env.stations.map(({ rig }) => { const lip = heavyLip(level); rig.node.add(lip); return lip; }),

  stools(level, env) {
    const out = [], put = (things, x, z) => out.push(env.add(bake(group(things, null, 'seats')), x, 0, z));
    for (const sx of [-1, 1]) {
      const near = [sx * 0.56, -1.52], edge = [sx * 1.5, -1.78]; // seen between two customers, and beside the post
      if (level < 2) {
        put([place(stool(), { r: [0, sx * 0.25, 0] })], ...near);
        put([place(stool(), { r: [0, sx * -0.3, 0] })], ...edge);
        continue;
      }
      // a table for supper with three stools, and a stack of spare ones
      const x = sx * 0.6, z = -2.2, at = (px, pz, ry, o) => place(group([o]), { p: [px - x, 0, pz - z], r: [0, ry, 0] });
      put([
        supperTable(sx), at(...near, sx * 0.25, stool()), at(sx * 1.12, z - 0.1, 0.5, stool()), at(sx * 0.5, z - 0.55, 0.2, stool()),
        at(...edge, sx * -0.2, group([stool(), stool(0.1, false), stool(0.2, false), stool(0.3, false)])),
      ], x, z);
    }
    return out;
  },

  sign(level, env) {
    const out = [env.add(neonBoard(level), POST_X + (level >= 2 ? 0.025 : 0.05), level >= 2 ? 2.03 : 1.93, POST_Z + 0.12)];
    if (level >= 2) out.push(env.add(neonTrim(), 0, Y, POST_Z));
    return out;
  },

  prawns(level, env) {
    // beside the only place of the shelf, between its two or in the right-hand gap of three
    const [x, y] = env.holds === 2 ? [0, 0.02] : env.holds >= 3 ? [0.43, 0.02] : [0.43, 0];
    return [env.spare ? env.add(prawnTub(), env.spare[0][0], Y, env.spare[0][1]) : env.add(prawnTub(), x, Y + y, D.passZ - 0.06)];
  },

  hei: (level, env) => [env.add(flameScroll(), -POST_X - 0.02, 1.86, POST_Z + 0.1)],
};
