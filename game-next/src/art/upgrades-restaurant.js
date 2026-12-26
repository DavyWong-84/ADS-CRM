// 一锅端酒楼: what a bought upgrade puts into the shop (contract: upgrades.js).
//
// Each thing has its own place in the cook's narrow picture:
//   fire, steady   at the foot of the heated stations; the gauges in the lane before the trays
//   carpet         on the floor behind the customers, seen between them
//   window, hei    on the two pillars, outside the customers' columns
//   lantern        on the far corners of the roof beside the plaque; level 2 also on the
//                  pillars and as a garland under the plaque
//   tank           a pond beside the counter
import {
  THREE, C, TAU, lerp, part, group, place, bake,
  box, rbox, cyl, cone, sph, capsule, torus, disc, quad, lathe, sweep, blob,
  paintGrad, paintFn, darken, lighten,
} from './kit.js';
import { D } from './dims.js';
import { brushed, burnerCrowns, koi, pond } from './upgrades-daichow.js';

const Y = D.counterY;
const PILLAR = { x: D.counterW / 2 + 0.03, z: D.counterZ0 + 0.03, r: 0.066 }; // the frame's pillars (resto.js)

// Colours the shared palette does not have.
const P = {
  lacquer: 0xd0261e, lacquerDeep: 0x7e1614, rosewood: 0x4a221b, gilt: 0xf9c04a, giltDeep: 0xc4852a,
  carpet: 0x85141a, carpetDeep: 0x5c0d10, carpetGold: 0xd6973a, // deeper than the pillars: customers stand in front of it
  roastLight: 0xffdc8f, roastLightDeep: 0xf0912c, duck: 0xb5541c, duckDark: 0x7c3010, duckShine: 0xe58a35,
  charSiew: 0xc2331f, char: 0x57180f,
  lit: 0xff5a36, deep: 0xc2201a, rib: 0xffcf5a,
  brass: 0xf0b13c, copper: 0xd9773f, dial: 0xfff8e6, cold: 0x4aa3e8, right: 0x3fbf5f, hot: 0xef4030, needle: 0x2a1c1a,
  crab: 0xf0682a, crabPale: 0xffc48a, prawn: 0xff9c84, prawnPale: 0xffe3d2,
  scroll: 0xfff3d6, silk: 0xb8322a, ink: '#3a120c',
};

function noShadow(o) {
  o.traverse((m) => { if (m.isMesh) m.castShadow = false; });
  return o;
}

/* ----------------------------------------------------------------- gauges */

const HEATED = ['wok', 'pot', 'claypot', 'steamer', 'roaster', 'grill'];

// Temperature gauges, one in front of every heated station, turned up to the cook; a copper
// pipe leads back to the station. One object: origin on the worktop in the middle of the
// lane between stations and trays. Level 2: bigger brass gauges on one polished manifold
// with red valve wheels.
function gauges(stations, level) {
  const big = level > 1, r = big ? 0.095 : 0.074, rim = big ? P.brass : lighten(C.steel, 0.25), pipe = big ? P.brass : P.copper;
  // to the right of each station's middle: there the crowns leave room and no button of the overlay is in the way
  const g = group([], null, 'gauges'), xs = stations.filter((st) => HEATED.includes(st.type)).map((st) => st.x + 0.17);
  xs.forEach((x) => {
    const dial = group([
      part(lathe([[0, -0.03], [r * 0.7, -0.03], [r, -0.012], [r, 0.008], [r * 0.93, 0.016], [r * 0.84, 0.01], [0, 0.01]], 20).rotateX(Math.PI / 2), rim, 'soft'),
      part(disc(r * 0.84, 20).rotateX(Math.PI / 2), P.dial, 'glow', { p: [0, 0, 0.0115] }),
    ], { p: [x, big ? 0.085 : 0.07, 0], r: [-0.838, 0, 0] });
    // the scale runs from cold over just right to too hot; the needle stands in the green
    [[P.cold, 2.45, 3.8], [P.right, 1.05, 2.35], [P.hot, -0.65, 0.95]].forEach(([color, a0, a1]) => {
      const arc = new THREE.RingGeometry(r * 0.5, r * 0.76, 8, 1, a0, a1 - a0);
      dial.add(part(arc, color, 'glow', { p: [0, 0, 0.013] }));
    });
    dial.add(part(rbox(r * 0.13, r * 0.74, 0.006, 0.002, 1), P.needle, 'glow', { p: [r * 0.06, r * 0.28, 0.017], r: [0, 0, -0.2] }));
    dial.add(part(sph(r * 0.15, 8, 5), rim, 'soft', { p: [0, 0, 0.016] }));
    g.add(dial);
    g.add(part(cyl(big ? 0.016 : 0.012, big ? 0.016 : 0.012, 0.11, 8), pipe, 'soft', { p: [x, 0.018, -0.07], r: [Math.PI / 2, 0, 0] }));
  });
  if (big && xs.length) {
    const x0 = xs[0] - 0.34, x1 = xs[xs.length - 1] + 0.15, tube = (len, x, rad) => part(cyl(rad, rad, len, 10), pipe, 'soft', { p: [x, 0.022, 0], r: [0, 0, Math.PI / 2] });
    g.add(tube(x1 - x0, (x0 + x1) / 2, 0.017));
    for (const x of [x0, x1]) g.add(part(sph(0.026, 10, 6), P.brass, 'soft', { p: [x, 0.024, 0] }));
    xs.slice(1).forEach((x, i) => {
      const at = (x + xs[i]) / 2;
      g.add(tube(0.05, at, 0.026));
      g.add(part(torus(0.034, 0.0095, 6, 14), P.lacquer, 'soft', { p: [at, 0.062, 0], r: [Math.PI / 2, 0, 0] }));
      g.add(part(box(0.064, 0.008, 0.012), P.lacquer, 'soft', { p: [at, 0.062, 0], r: [0, 0.6, 0] }));
      g.add(part(cyl(0.008, 0.008, 0.04, 6), P.brass, 'soft', { p: [at, 0.044, 0] }));
    });
  }
  return noShadow(bake(g));
}

/* ----------------------------------------------------------------- carpet */

// The red carpet the customers stand on, laid flat: origin on the floor at its middle, the
// long side toward the wedding stage. Level 2: wider, a double gilt border, medallions in the
// gaps between the customers and a fringe.
function redCarpet(level) {
  const big = level > 1, hw = big ? 1.62 : 1.24, hd = 1.5, g = group([], null, 'redCarpet');
  const flat = (w, d, x, z, color, y, turn = 0) => g.add(part(quad(w, d), color, 'matte', { p: [x, y, z], r: [0, turn, 0] }));
  g.add(part(rbox(hw * 2, 0.014, hd * 2, 0.006, 1), P.carpet, 'matte', { p: [0, 0.009, 0] }));
  const frame = (inset, t, color, y) => {
    for (const s of [-1, 1]) {
      flat(t, (hd - inset) * 2, s * (hw - inset - t / 2), 0, color, y);
      flat((hw - inset) * 2, t, 0, s * (hd - inset - t / 2), color, y);
    }
  };
  frame(0.05, big ? 0.075 : 0.06, P.carpetGold, 0.018);
  if (!big) return noShadow(bake(g));
  frame(0.17, 0.12, P.carpetDeep, 0.0175);
  frame(0.33, 0.03, P.carpetGold, 0.018);
  // coin-shaped medallions where the floor shows between two customers, small diamonds elsewhere
  const petal = (x, z, a, len, w) => g.add(part(sph(0.5, 8, 3), P.carpetGold, 'matte', { p: [x + Math.cos(a) * len * 0.62, 0.018, z + Math.sin(a) * len * 0.62], r: [0, -a, 0], s: [len, 0.004, w] }));
  for (const x of [-0.43, 0.43]) for (let i = 0; i < 4; i++) {
    const z = 1.0 - i * 0.66;
    g.add(part(torus(0.17, 0.014, 3, 24), P.carpetGold, 'matte', { p: [x, 0.016, z], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.25] }));
    for (let k = 0; k < 6; k++) petal(x, z, (k / 6) * TAU + 0.26, 0.085, 0.05);
    g.add(part(disc(0.032, 10), P.carpetGold, 'matte', { p: [x, 0.02, z] }));
  }
  for (const x of [-0.98, 0, 0.98]) for (let i = 0; i < 4; i++) flat(0.12, 0.12, x, 1.0 - i * 0.66, P.carpetGold, 0.018, Math.PI / 4);
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) flat(0.045, 0.08, (i / 21 * 2 - 1) * (hw - 0.03), s * (hd + 0.035), P.carpetGold, 0.012);
  return noShadow(bake(g));
}

/* ----------------------------------------------------------- roast window */

// A glazed roast duck hanging by the neck from its origin, 0.44 long.
function duck() {
  const D0 = P.duckDark, D1 = P.duck, D2 = P.duckShine;
  const body = lathe([[0, -0.41, D0], [0.05, -0.4, D0], [0.092, -0.345, D1], [0.102, -0.285, D2], [0.086, -0.21, D1], [0.045, -0.16, D1], [0.026, -0.12, D0]], 14);
  body.scale(1, 1, 0.75);
  const g = group([part(body, null, 'gloss')]);
  g.add(part(sweep([[0, -0.13, 0], [0.016, -0.085, 0.01], [0.01, -0.045, 0.012]], { rx: (t) => lerp(0.026, 0.019, t), radial: 6, tubular: 5 }), D1, 'gloss'));
  g.add(part(sph(0.031, 8, 6), D1, 'gloss', { p: [0.016, -0.034, 0.014], s: [1.25, 0.95, 1] }));
  g.add(part(cone(0.014, 0.05, 6), P.gilt, 'gloss', { p: [0.06, -0.04, 0.014], r: [0, 0, -Math.PI / 2 - 0.2], s: [1, 1, 0.6] }));
  for (const s of [-1, 1]) {
    g.add(part(sph(0.05, 8, 5), D0, 'gloss', { p: [s * 0.09, -0.27, 0.012], s: [0.42, 1.2, 0.7], r: [0, 0, s * 0.15] }));
    g.add(part(capsule(0.017, 0.04, 3, 6), D0, 'gloss', { p: [s * 0.042, -0.42, 0], r: [0, 0, s * 0.35] }));
  }
  return g;
}

// A strip of char siew hanging from its origin, 0.3 long, charred at the edges.
function charSiew(seed) {
  const meat = new THREE.Color(P.charSiew), burnt = new THREE.Color(P.char), c = new THREE.Color();
  const geo = blob(0.04, { amp: 0.2, freq: 2.4, seed, ws: 8, hs: 8 });
  geo.scale(0.85, 3.1, 0.7);
  paintFn(geo, (x, y) => c.copy(meat).lerp(burnt, Math.min(1, Math.pow(Math.abs(x) / 0.034, 4) * 0.7 + Math.pow(Math.abs(y) / 0.125, 6) * 0.8)));
  return group([part(geo, null, 'gloss', { p: [0, -0.17, 0] }), part(cyl(0.004, 0.004, 0.06, 4), C.steelDark, 'gloss', { p: [0, -0.02, 0] })]);
}

// The lit roast window on the right pillar: 0.4 wide, 0.66 tall, origin at the middle of its
// foot, leaning back to face the cook; a duck and two strips of char siew under a heat lamp.
function roastCase() {
  const w = 0.345, h = 0.62, d = 0.13, g = group([], null, 'roastCase');
  const box0 = group([], { r: [-0.4, 0, 0] });
  const add = (geo, color, kind, t) => box0.add(part(geo, color, kind, t));
  add(paintGrad(box(w - 0.03, h - 0.08, 0.012), P.roastLightDeep, P.roastLight, 'y', 0.6), null, 'glow', { p: [0, h / 2, 0.006] });
  add(rbox(w + 0.02, h + 0.02, 0.03, 0.012, 1), P.lacquerDeep, 'gloss', { p: [0, h / 2, -0.016] });
  // lacquer foot with a steel drip tray, gilt posts, lacquer header with a gilt line
  add(rbox(w + 0.05, 0.075, d + 0.05, 0.016, 1), P.lacquer, 'gloss', { p: [0, 0.035, d / 2] });
  add(rbox(w - 0.03, 0.012, d - 0.01, 0.005, 1), lighten(C.steel, 0.3), 'gloss', { p: [0, 0.077, d / 2 + 0.006] });
  for (const s of [-1, 1]) add(rbox(0.026, h - 0.06, 0.026, 0.008, 1), P.gilt, 'gloss', { p: [s * (w / 2), h / 2, d] });
  add(rbox(w + 0.06, 0.085, 0.07, 0.016, 1), P.lacquer, 'gloss', { p: [0, h, d - 0.01] });
  add(box(w + 0.062, 0.014, 0.075), P.gilt, 'gloss', { p: [0, h - 0.028, d - 0.008] });
  for (const s of [-1, 1]) add(sph(0.022, 8, 6), P.gilt, 'gloss', { p: [s * (w / 2 + 0.03), h + 0.045, d - 0.01] });
  add(sph(0.018, 8, 5), P.gilt, 'gloss', { p: [0, h + 0.002, d + 0.028] });
  const railY = h - 0.055, railZ = d - 0.055;
  add(cyl(0.008, 0.008, w, 6), C.steelDark, 'gloss', { p: [0, railY, railZ], r: [0, 0, Math.PI / 2] });
  box0.add(place(duck(), { p: [-0.062, railY, railZ + 0.005], r: [0, 0.2, 0] }));
  box0.add(place(charSiew(3), { p: [0.076, railY, railZ + 0.012] }), place(charSiew(8), { p: [0.128, railY + 0.004, railZ - 0.012] }));
  g.add(box0);
  return noShadow(bake(g));
}

/* ------------------------------------------------------------ live seafood */

// A crab seen from above, 0.24 across with its claws, head toward +Z.
function crab() {
  const g = group([]), A = P.crab, B = P.crabPale;
  const shell = sph(0.07, 12, 6);
  shell.scale(1.25, 0.35, 0.85);
  g.add(part(paintFn(shell, (x, y, z) => (z < -0.03 ? B : A)), null, 'glow'));
  for (const s of [-1, 1]) {
    g.add(part(capsule(0.013, 0.05, 2, 6), A, 'glow', { p: [s * 0.095, 0, 0.055], r: [Math.PI / 2, 0, -s * 0.7] }));
    g.add(part(sph(0.036, 8, 5), A, 'glow', { p: [s * 0.1, 0.004, 0.105], s: [0.8, 0.5, 1.2] }));
    g.add(part(cone(0.016, 0.045, 5), B, 'glow', { p: [s * 0.084, 0.006, 0.15], r: [Math.PI / 2, 0, 0] }));
    for (let i = 0; i < 4; i++) g.add(part(box(0.08, 0.008, 0.013), darken(A, 0.12), 'glow', { p: [s * 0.11, -0.004, 0.015 - i * 0.028], r: [0, s * (0.1 + i * 0.22), 0] }));
    g.add(part(sph(0.011, 6, 4), 0x1a1820, 'glow', { p: [s * 0.024, 0.02, 0.062] }));
  }
  return g;
}

// A prawn seen from above, 0.26 long with its feelers, head toward +Z.
function prawn() {
  const g = group([]), A = P.prawn, B = P.prawnPale;
  for (let i = 0; i < 5; i++) g.add(part(sph(lerp(0.036, 0.018, i / 4), 8, 5), i % 2 ? B : A, 'glow', { p: [Math.sin(i * 0.5) * 0.014, 0, 0.05 - i * 0.036], s: [1, 0.5, 0.85] }));
  g.add(part(cone(0.022, 0.06, 6), A, 'glow', { p: [0, 0, 0.1], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.5] }));
  for (const s of [-1, 1]) {
    g.add(part(sph(0.024, 6, 3), P.crab, 'glow', { p: [0.013 + s * 0.02, 0, -0.125], s: [0.6, 0.2, 1.2], r: [0, -s * 0.5, 0] }));
    g.add(part(sweep([[s * 0.008, 0, 0.11], [s * 0.05, 0.004, 0.13], [s * 0.075, 0, 0.07]], { rx: 0.0035, radial: 3, tubular: 6 }), P.crab, 'glow'));
    g.add(part(sph(0.008, 5, 3), 0x1a1820, 'glow', { p: [s * 0.02, 0.014, 0.085] }));
  }
  return g;
}

/* --------------------------------------------------------------- lanterns */

// The paper body of a red lantern as one lathe around y = 0: r wide, 2 * h tall, gilt caps.
function lanternBody(r, h, seg = 12) {
  const hot = new THREE.Color(P.lit), deep = new THREE.Color(P.deep), rib = new THREE.Color(P.rib), c = new THREE.Color(), profile = [], g = group([]);
  for (let i = 0; i <= 8; i++) { const a = lerp(-1.2, 1.2, i / 8); profile.push([Math.cos(a) * r, Math.sin(a) * h]); }
  g.add(part(paintFn(lathe(profile, seg), (x, y, z) => {
    c.copy(hot).lerp(deep, Math.min(1, (Math.abs(y) / h) * 1.2));
    return Math.round((Math.atan2(z, x) / TAU) * seg) % 3 === 0 ? c.lerp(rib, 0.55) : c;
  }), null, 'glow'));
  for (const s of [-1, 1]) g.add(part(cyl(r * 0.44, r * 0.44, h * 0.2, 10), P.gilt, 'glow', { p: [0, s * h * 0.98, 0] }));
  return g;
}
const tassel = (len, w) => group([
  part(sph(w * 0.9, 6, 4), P.gilt, 'glow', { p: [0, -w * 0.6, 0] }),
  part(cyl(w * 0.6, w * 1.3, len, 7), P.deep, 'glow', { p: [0, -len / 2 - w, 0] }),
]);

// A lantern on a gilt stand on a roof corner: origin at the foot. Level 2: larger, with a
// second small lantern on top.
function roofLantern(level) {
  const big = level > 1, r = big ? 0.19 : 0.155, h = r * 0.84, cy = 0.05 + h;
  const g = group([
    part(lathe([[0, 0], [r * 0.7, 0], [r * 0.7, 0.02], [r * 0.45, 0.04], [r * 0.4, 0.06]], 12), P.gilt, 'glow'),
    place(lanternBody(r, h, 15), { p: [0, cy, 0] }),
  ], null, 'roofLantern');
  if (big) g.add(place(lanternBody(r * 0.6, h * 0.6), { p: [0, cy + h * 1.72, 0] }), part(cone(r * 0.42, 0.06, 8), P.gilt, 'glow', { p: [0, cy + h * 2.45, 0] }));
  else g.add(part(cone(r * 0.5, 0.07, 8), P.gilt, 'glow', { p: [0, cy + h * 1.18, 0] }));
  return bake(g);
}

// A lantern hanging from a bracket on a pillar: origin at the hook, 0.46 tall with its tassel.
function hangingLantern(phase) {
  const r = 0.125, h = 0.105;
  const g = group([
    part(cyl(0.006, 0.006, 0.08, 5), P.gilt, 'glow', { p: [0, -0.03, 0] }),
    place(lanternBody(r, h), { p: [0, -0.07 - h, 0] }),
    place(tassel(0.12, 0.022), { p: [0, -0.08 - h * 2, 0] }),
  ], null, 'hangingLantern');
  bake(g);
  g.userData.update = (t) => { g.rotation.z = Math.sin(t * 1.1 + phase) * 0.06; };
  return g;
}

// A garland of small lanterns lying along the top of the roof, under the plaque: origin at its
// middle, 2.1 wide.
function garland() {
  const n = 8, w = 2.1, g = group([], null, 'garland'), at = (k) => [(k - 0.5) * w, 0.1 - 0.085 * 4 * k * (1 - k), 0];
  g.add(part(sweep([0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map(at), { rx: 0.009, radial: 4, tubular: 18 }), P.gilt, 'glow'));
  for (let i = 0; i < n; i++) {
    const [x, y] = at((i + 0.5) / n);
    g.add(place(lanternBody(0.062, 0.052, 9), { p: [x, y - 0.05, 0.02] }), part(cyl(0.006, 0.014, 0.05, 5), P.gilt, 'glow', { p: [x, y - 0.125, 0.03] }));
  }
  return bake(g);
}

/* ------------------------------------------------------------- 镬气心得 */

// Hanging scroll with the two characters 镬气: 0.3 wide, 0.62 tall, origin at the nail.
function heiScroll() {
  const w = 0.245, h = 0.5, lean = -0.3, sheet = group([], { p: [0, -0.07, 0], r: [lean, 0, 0] });
  const add = (geo, color, t) => sheet.add(part(geo, color, 'soft', t));
  add(rbox(w, h, 0.01, 0.004, 1), P.silk, { p: [0, -h / 2, 0] });
  add(rbox(w - 0.045, h - 0.1, 0.012, 0.003, 1), P.gilt, { p: [0, -h / 2, 0.001] });
  add(rbox(w - 0.06, h - 0.115, 0.012, 0.003, 1), P.scroll, { p: [0, -h / 2, 0.003] });
  for (const y of [0, -h]) {
    add(cyl(0.018, 0.018, w + 0.04, 10), P.rosewood, { p: [0, y, 0.004], r: [0, 0, Math.PI / 2] });
    for (const s of [-1, 1]) add(cyl(0.024, 0.024, 0.022, 10), P.gilt, { p: [s * (w / 2 + 0.024), y, 0.004], r: [0, 0, Math.PI / 2] });
  }
  add(box(0.03, 0.03, 0.004), P.lacquer, { p: [w / 2 - 0.058, -h + 0.082, 0.011] }); // the writer's seal
  const g = group([sheet], null, 'heiScroll');
  for (const s of [-1, 1]) g.add(part(sweep([[0, 0.012, 0], [s * 0.05, -0.03, 0.002], [s * 0.1, -0.066, 0.004]], { rx: 0.006, radial: 4, tubular: 4 }), P.lacquer, 'soft'));
  g.add(part(sph(0.018, 8, 6), P.gilt, 'soft', { p: [0, 0.012, 0.004] }));
  noShadow(bake(g));
  const mid = -h / 2 + 0.008, out = 0.013;
  g.add(brushed('镬气', h - 0.13, {
    vertical: true, color: P.ink, padX: 0.02, padY: 0.02,
    t: { p: [0, -0.07 + mid * Math.cos(lean) - out * Math.sin(lean), mid * Math.sin(lean) + out * Math.cos(lean)], r: [lean, 0, 0] },
  }));
  return g;
}

/* ------------------------------------------------------------------- looks */

const ROOF = { x: 1.29, y: 2.6, z: -1.8 }; // the far corners of the roof, beside the plaque

export const UPGRADE_LOOKS = {
  fire: (level, env) => [env.add(burnerCrowns(env.stations, level), 0, Y, D.wokZ)],

  // in the free strip before each row of stations
  steady: (level, env) => [...new Set(env.stations.map((st) => st.z))].map((z) => env.add(gauges(env.stations.filter((st) => st.z === z), level), 0, Y, z + env.lane)),

  carpet: (level, env) => [env.add(redCarpet(level), 0, 0, -2.45)],

  window: (level, env) => [env.add(roastCase(), PILLAR.x + 0.045, 1.36, PILLAR.z + 0.33)],

  tank: (level, env) => [env.add(pond({
    side: -1, wall: P.lacquer, trim: P.gilt,
    animals: [
      { node: crab(), z: -0.28, range: 0.14, speed: 0.4, phase: 0.4, turns: false },
      { node: prawn(), z: 0.08, range: 0.12, speed: 0.6, phase: 2.6, turns: true },
      { node: koi(0.22, 0xffd24a, 0xffffff), z: 0.44, range: 0.18, speed: 0.6, phase: 4.6, turns: true },
    ],
  }), -1.745, 0, 0.05)],

  lantern: (level, env) => {
    const out = [-1, 1].map((s) => env.add(roofLantern(level), s * ROOF.x, ROOF.y, ROOF.z));
    if (level > 1) {
      for (const s of [-1, 1]) out.push(env.add(hangingLantern(s), s * (PILLAR.x + 0.07), 2.34, PILLAR.z + 0.13));
      out.push(env.add(garland(), 0, 2.63, -1.62));
    }
    return out;
  },

  hei: (level, env) => [env.add(heiScroll(), -PILLAR.x - 0.07, 1.76, PILLAR.z + 0.1)],
};
