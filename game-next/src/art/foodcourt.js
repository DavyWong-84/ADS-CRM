// 美食中心 set: a bright food court in a shopping mall. The player's own stall (counter, frame), and behind the
// customers a hall of white tables with a row of other stalls under lit signs.
//
// Modelled for the cook's-side cameras (from +Z, above), like resto.js: no ceiling, and what the cooking
// camera of a phone shows of the far end lies below y = 1.8, so the stalls' signs hang there.
import {
  THREE, C, TAU, rng, part, group, place, bake, dynamic, label, glow,
  box, rbox, cyl, cone, sph, torus, disc, quad, lathe, blob, paintFn, paintGrad, mix, darken, lighten,
} from './kit.js';
import { D } from './dims.js';

const P = {
  // the stall
  worktop: 0x35595f, wood: 0xdca468, woodDark: 0xb07a45, white: 0xfbf8f1, grey: 0xd9d6cd, bayShade: 0x2b2a2c,
  red: 0xe5342b, yellow: 0xffc832, jade: 0x1fa67a, ink: '#2a1a14',
  // the hall
  floorA: 0xe9e2d3, floorB: 0xded5c3, wall: 0xf4efe4, band: 0xe8dcc6, haze: 0xe6dfd0,
  chairA: 0xf08a3c, chairB: 0x3aa9a0, chairC: 0xf2c14a, steel: 0xc9ced1,
  warm: 0xffe2ae, warmDeep: 0xe9a24a, plant: 0x4c9a55, plantDark: 0x2f7a41, pot: 0xd9d2c4,
};

// The same envelope as the other venues' frames, so that cameras and order slips need no changes.
const F = { postX: D.counterW / 2 + 0.03, z: D.counterZ0 + 0.03, top: 2.75, halfW: 1.53, reach: 1.32, fall: 0.1 };

const noShadow = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = false; }); return o; };
const fitWidth = (mesh, most) => { const w = mesh.geometry.parameters.width; if (w > most) mesh.scale.setScalar(most / w); return mesh; };

/* ---------------------------------------------------------------- counter */

/** The stall's counter: a teal worktop, white fronts with a band of wooden slats, open shelves toward the cook. */
export function courtCounter() {
  const Y = D.counterY, W = D.counterW + 0.12, Z0 = D.counterZ0, Z1 = D.counterZ1, depth = Z1 - Z0, zc = (Z0 + Z1) / 2;
  const bw = D.counterW, bd = depth - 0.14, y0 = 0.09, y1 = Y - 0.06, bh = y1 - y0, yc = (y0 + y1) / 2, zF = zc - bd / 2, zB = zc + bd / 2;
  const parts = [], add = (geo, color, kind, t) => parts.push(part(geo, color, kind, t));
  add(rbox(W, 0.06, depth, 0.022, 2), P.worktop, 'soft', { p: [0, Y - 0.03, zc] });
  add(rbox(W, 0.05, 0.06, 0.02, 1), P.wood, 'soft', { p: [0, Y + 0.02, Z0 + 0.03] });       // the ledge the customers lean on
  add(box(W + 0.004, 0.016, 0.01), P.wood, 'soft', { p: [0, Y - 0.034, Z1 - 0.003] });
  // body
  const wall = 0.07, bayD = 0.66, bayZ = zB - bayD / 2;
  add(box(bw + 0.02, y0, bd + 0.02), 0x8d877b, 'soft', { p: [0, y0 / 2, zc] });
  for (const sx of [-1, 1]) add(box(wall, bh, bd), P.white, 'soft', { p: [sx * (bw / 2 - wall / 2), yc, zc] });
  add(box(bw, bh, wall), P.white, 'soft', { p: [0, yc, zF + wall / 2] });
  add(box(bw - wall * 2, bh, 0.03), P.bayShade, 'matte', { p: [0, yc, zB - bayD] });
  add(box(bw - wall * 2, 0.02, bayD), P.bayShade, 'matte', { p: [0, y0 + 0.01, bayZ] });
  // wooden slats around the three closed sides, a red line above them
  const slats = 30, sideSlats = 24, sh = bh * 0.62;
  for (let i = 0; i < slats; i++) add(box(0.05, sh, 0.016), i % 2 ? P.wood : lighten(P.wood, 0.12), 'soft', { p: [-bw / 2 + (i + 0.5) * (bw / slats), y0 + sh / 2 + 0.04, zF - 0.008] });
  for (const sx of [-1, 1]) for (let i = 0; i < sideSlats; i++) add(box(0.016, sh, 0.055), i % 2 ? P.wood : lighten(P.wood, 0.12), 'soft', { p: [sx * (bw / 2 + 0.008), y0 + sh / 2 + 0.04, zF + (i + 0.5) * (bd / sideSlats)] });
  add(box(bw + 0.03, 0.035, 0.02), P.red, 'soft', { p: [0, y0 + sh + 0.1, zF - 0.008] });
  for (const sx of [-1, 1]) add(box(0.02, 0.035, bd), P.red, 'soft', { p: [sx * (bw / 2 + 0.008), y0 + sh + 0.1, zc] });
  // toward the cook: two bays with trays, plates and bowls
  for (const x of [-(bw / 2 - wall / 2), 0, bw / 2 - wall / 2]) add(rbox(wall + 0.01, bh, x ? 0.03 : bayD, 0.008, 1), P.white, 'soft', { p: [x, yc, x ? zB : bayZ + 0.008] });
  const bayW = bw / 2 - wall * 1.5, bayX = wall / 2 + bayW / 2, shelfY = y0 + 0.4, floorY = y0 + 0.02, zs = zB - 0.2;
  for (const sx of [-1, 1]) {
    add(box(bayW, 0.024, bayD - 0.04), C.steel, 'metal', { p: [sx * bayX, shelfY, bayZ] });
    add(rbox(bayW, 0.03, 0.03, 0.01, 1), lighten(C.steel, 0.25), 'metal', { p: [sx * bayX, shelfY, zB - 0.02] });
  }
  const trays = (n, x, y, color) => { for (let i = 0; i < n; i++) add(rbox(0.44, 0.022, 0.3, 0.01, 1), i % 2 ? color : darken(color, 0.12), 'soft', { p: [x + (i % 3) * 0.004, y + 0.012 + i * 0.024, zs - 0.05], r: [0, (i % 2 ? 0.02 : -0.02), 0] }); };
  trays(9, -0.95, shelfY + 0.012, P.chairA);
  trays(6, -0.42, shelfY + 0.012, P.chairB);
  const plates = (n, r, x, y) => { for (let i = 0; i < n; i++) add(cyl(r, r * 0.62, 0.02, 14), i % 2 ? 0xe9e4d9 : P.white, 'gloss', { p: [x, y + 0.012 + i * 0.021, zs - 0.04] }); };
  plates(8, 0.16, 0.36, shelfY + 0.012);
  plates(6, 0.13, 0.74, shelfY + 0.012);
  plates(9, 0.1, 1.05, shelfY + 0.012);
  for (const [x, color] of [[-1.0, P.red], [-0.62, P.jade], [-0.24, P.yellow]]) add(rbox(0.3, 0.26, 0.3, 0.03, 1), color, 'soft', { p: [x, floorY + 0.13, zs - 0.06] });      // crates
  const pot = lathe([[0, 0], [0.2, 0], [0.21, 0.015], [0.21, 0.25], [0.222, 0.256], [0.222, 0.268], [0.12, 0.29], [0, 0.295]], 12);
  add(pot, lighten(C.steelDark, 0.25), 'metal', { p: [0.42, floorY, zs - 0.06] });
  add(pot.clone(), lighten(C.steelDark, 0.25), 'metal', { p: [0.95, floorY, zs - 0.06], s: 0.86 });
  return bake(group(parts, null, 'courtCounter'));
}

/* ------------------------------------------------------------------ frame */

/** The frame above the counter: slim white posts, a flat canopy with wooden slats, a lit box with the name. */
export function courtFrame({ name = '美食中心' } = {}) {
  const g = group([], null, 'courtFrame');
  for (const sx of [-1, 1]) {
    g.add(part(rbox(0.075, F.top - D.counterY, 0.075, 0.016, 1), P.white, 'soft', { p: [sx * F.postX, (F.top + D.counterY) / 2, F.z] }));
    g.add(part(rbox(0.11, 0.05, 0.11, 0.014, 1), P.woodDark, 'soft', { p: [sx * F.postX, D.counterY + 0.025, F.z] }));
  }
  g.add(part(rbox(3.2, 0.12, 0.08, 0.016, 1), P.white, 'soft', { p: [0, F.top - 0.06, F.z] }));
  g.add(part(box(3.2, 0.03, 0.084), P.red, 'soft', { p: [0, F.top - 0.1, F.z] }));
  // canopy: its top is what the order slips are read against, one calm tone
  const zHi = F.z + 0.08, zLo = F.z - F.reach, yHi = F.top + 0.045, yLo = yHi - F.fall, run = zHi - zLo, len = Math.hypot(run, F.fall), tilt = -Math.atan2(F.fall, run);
  const roof = group([], { p: [0, (yHi + yLo) / 2, (zHi + zLo) / 2], r: [tilt, 0, 0] });
  roof.add(part(rbox(F.halfW * 2, 0.03, len, 0.01, 1), P.woodDark, 'soft'));
  const n = 16;
  for (let i = 0; i < n; i++) roof.add(part(rbox(F.halfW * 2 - 0.06, 0.02, len / n - 0.018, 0.006, 1), i % 2 ? 0xc99258 : 0xc38c52, 'soft', { p: [0, 0.022, -len / 2 + (i + 0.5) * (len / n)] }));
  for (const sx of [-1, 1]) roof.add(part(rbox(0.04, 0.05, len + 0.02, 0.012, 1), P.white, 'soft', { p: [sx * F.halfW, 0.01, 0] }));
  for (const s of [-1, 1]) roof.add(part(rbox(F.halfW * 2 + 0.05, 0.05, 0.04, 0.012, 1), P.white, 'soft', { p: [0, 0.01, s * len / 2] }));
  g.add(roof);
  // the sign: a white light box with a red border, as over every stall of a food court
  const text = label([...name].join(' '), 0.34, { color: '#e5342b', padX: 0.1, padY: 0.04 });
  fitWidth(text, D.counterW - 0.6);
  const boardW = text.geometry.parameters.width * text.scale.x + 0.62, boardH = 0.46, sign = group([], null, 'sign');
  sign.add(part(rbox(boardW + 0.08, boardH + 0.08, 0.1, 0.05, 2), P.red, 'soft', { p: [0, 0, -0.03] }));
  sign.add(part(rbox(boardW, boardH, 0.05, 0.035, 2), 0xfffaf0, 'glow'));
  sign.add(place(text, { p: [0.17, -0.005, 0.03] }));
  // a plate with fork and spoon in front of the name
  const badge = group([], { p: [-boardW / 2 + 0.25, 0, 0.03] });
  badge.add(part(disc(0.16, 24), P.yellow, 'glow', { r: [Math.PI / 2, 0, 0] }));
  badge.add(part(torus(0.16, 0.014, 5, 28), P.red, 'glow'));
  for (const sx of [-1, 1]) badge.add(part(rbox(0.022, 0.19, 0.012, 0.008, 1), P.red, 'glow', { p: [sx * 0.045, -0.01, 0.012] }));
  badge.add(part(sph(0.034, 10, 8), P.red, 'glow', { p: [0.045, 0.075, 0.012], s: [0.85, 1.25, 0.3] }));
  for (const x of [-0.069, -0.045, -0.021]) badge.add(part(rbox(0.012, 0.075, 0.012, 0.005, 1), P.red, 'glow', { p: [x, 0.078, 0.012] }));
  badge.add(part(rbox(0.06, 0.018, 0.012, 0.006, 1), P.red, 'glow', { p: [-0.045, 0.04, 0.012] }));
  sign.add(badge);
  for (const sx of [-1, 1]) sign.add(part(cyl(0.018, 0.018, 0.22, 6), P.steel, 'metal', { p: [sx * (boardW / 2 - 0.2), -boardH / 2 - 0.09, -0.04] }));
  sign.position.set(0, yLo + 0.42, zLo + 0.1);
  sign.rotation.x = -0.32;
  g.add(sign);
  // two spots under the lintel
  for (const sx of [-1, 1]) {
    g.add(part(cyl(0.07, 0.045, 0.1, 12), P.white, 'soft', { p: [sx * 0.95, F.top - 0.19, F.z - 0.12] }));
    g.add(part(disc(0.058, 14), P.warm, 'glow', { p: [sx * 0.95, F.top - 0.241, F.z - 0.12], r: [Math.PI, 0, 0] }));
  }
  noShadow(g);
  return bake(g);
}

/* ------------------------------------------------------------------- hall */

const far = (color, k = 0.3) => mix(color, P.haze, k);      // things at the far end are paler
const WALL_Z = -5.6, STALL_W = 1.62;

// The other stalls: name, the colour of its sign, what stands in its window.
const STALLS = [
  { name: '云吞面', color: 0x1f7fd1, goods: 'bowls' }, { name: '肉骨茶', color: 0x9a4a1e, goods: 'pots' },
  { name: '烧腊饭', color: 0xe5342b, goods: 'roast' }, { name: '煎蕊冰', color: 0x1fa67a, goods: 'glasses' },
  { name: '鸡饭', color: 0xf0932b, goods: 'chicken' }, { name: '酿豆腐', color: 0x7a5cc4, goods: 'bowls' }, { name: '水果汁', color: 0xd9469a, goods: 'glasses' },
];

/** Everything painted in the display font here, for kit.js fontsReady. */
export const COURT_TEXT = STALLS.map(({ name }) => name).join('') + '美食中心0123456789';

// One stall of the row, 1.62 wide, its back wall at z = 0: a lit sign, a warm window, a glass counter with food and its cook.
function stall({ name, color, goods }, R) {
  const g = group([], null, 'stall'), W = STALL_W, add = (geo, c, kind, t) => g.add(part(geo, c, kind, t));
  add(box(W - 0.1, 1.05, 0.04), P.warm, 'glow', { p: [0, 1.0, 0.03] });                                    // the lit inside
  add(box(W - 0.1, 0.4, 0.05), mix(P.warm, P.warmDeep, 0.5), 'glow', { p: [0, 0.68, 0.035] });
  for (const sx of [-1, 1]) add(rbox(0.1, 2.3, 0.6, 0.02, 1), far(P.white, 0.15), 'soft', { p: [sx * W / 2, 1.15, 0.28] });
  // the sign, a light box
  add(rbox(W - 0.06, 0.44, 0.16, 0.04, 2), far(color, 0.08), 'soft', { p: [0, 1.62, 0.5] });
  const text = label([...name].join(name.length < 3 ? '  ' : ' '), 0.27, { color: '#ffffff', padX: 0.06, padY: 0.03 });
  g.add(place(fitWidth(text, W - 0.3), { p: [0, 1.62, 0.59] }));
  add(rbox(W - 0.06, 0.03, 0.18, 0.012, 1), 0xfffaf0, 'glow', { p: [0, 1.385, 0.5] });                    // the light under it
  // menu pictures above the window
  for (const x of [-0.45, 0, 0.45]) { add(rbox(0.36, 0.2, 0.02, 0.01, 1), 0xfffaf0, 'glow', { p: [x, 1.2, 0.07] }); add(cyl(0.065, 0.065, 0.012, 12), [P.chairA, P.red, P.jade][Math.floor(R() * 3)], 'glow', { p: [x, 1.2, 0.085], r: [Math.PI / 2, 0, 0] }); }
  // counter with a glass case
  add(rbox(W - 0.12, 0.72, 0.5, 0.02, 1), far(P.white, 0.1), 'soft', { p: [0, 0.36, 0.5] });
  add(box(W - 0.12, 0.1, 0.51), far(color, 0.15), 'soft', { p: [0, 0.6, 0.5] });
  add(rbox(W - 0.08, 0.04, 0.54, 0.014, 1), far(P.woodDark, 0.2), 'soft', { p: [0, 0.74, 0.5] });
  const top = 0.76, z = 0.55;
  if (goods === 'roast') for (let i = 0; i < 5; i++) add(sph(0.075, 10, 8), i % 2 ? 0xa8321e : 0x9a4a1e, 'gloss', { p: [-0.52 + i * 0.16, top + 0.2, z - 0.1], s: [0.8, 1.7, 0.7] });
  if (goods === 'chicken') for (let i = 0; i < 4; i++) add(sph(0.085, 10, 8), i % 2 ? 0xf0d6a0 : 0xd9963c, 'gloss', { p: [-0.5 + i * 0.18, top + 0.18, z - 0.1], s: [0.9, 1.4, 0.8] });
  if (goods === 'pots') for (let i = 0; i < 3; i++) add(lathe([[0, 0], [0.09, 0], [0.12, 0.05], [0.12, 0.11], [0.13, 0.12], [0.04, 0.17], [0, 0.18]], 12), i % 2 ? 0x5a3423 : 0x6d4330, 'gloss', { p: [-0.48 + i * 0.28, top, z - 0.06] });
  if (goods === 'bowls') for (let i = 0; i < 4; i++) { add(cyl(0.1, 0.06, 0.09, 14), P.white, 'gloss', { p: [-0.52 + i * 0.22, top + 0.045, z - 0.06] }); add(cyl(0.085, 0.085, 0.01, 12), [C.yellowMee, C.curry, C.egg, C.leaf][i], 'soft', { p: [-0.52 + i * 0.22, top + 0.092, z - 0.06] }); }
  if (goods === 'glasses') for (let i = 0; i < 5; i++) add(cyl(0.045, 0.035, 0.17, 10), [0x8fcf73, 0xff8f3c, 0xe5486b, 0x7a4a24, 0xf6d04d][i], 'gloss', { p: [-0.52 + i * 0.16, top + 0.085, z - 0.06] });
  // the cook: white jacket, a cap in the colour of the stall
  const cx = 0.44, skin = C.skin[Math.floor(R() * 4)];
  add(sph(0.17, 12, 10), 0xf7f3ea, 'matte', { p: [cx, 0.86, 0.2], s: [1.05, 1.1, 0.8] });
  add(sph(0.15, 14, 12), skin, 'soft', { p: [cx, 1.12, 0.22] });
  add(cyl(0.13, 0.145, 0.09, 14), far(color, 0.05), 'matte', { p: [cx, 1.24, 0.22] });
  for (const sx of [-1, 1]) add(sph(0.016, 6, 5), 0x2a1a14, 'soft', { p: [cx + sx * 0.05, 1.12, 0.365] });
  return g;
}

function stool(color) {
  return group([
    part(cyl(0.14, 0.13, 0.045, 14), color, 'soft', { p: [0, 0.42, 0] }),
    part(cyl(0.022, 0.022, 0.4, 6), P.steel, 'metal', { p: [0, 0.2, 0] }),
    part(cyl(0.1, 0.12, 0.02, 12), P.steel, 'metal', { p: [0, 0.01, 0] }),
  ]);
}

// A white round table with its number on a post, coloured stools, and what is left of a meal on it.
function table({ no, stools, meal }, R) {
  const g = group([], null, 'table');
  g.add(part(cyl(0.5, 0.48, 0.045, 24), 0xfffdf6, 'soft', { p: [0, 0.7, 0] }));
  g.add(part(torus(0.495, 0.02, 5, 28), P.woodDark, 'soft', { p: [0, 0.695, 0], r: [Math.PI / 2, 0, 0] }));
  g.add(part(cyl(0.04, 0.05, 0.68, 8), P.steel, 'metal', { p: [0, 0.35, 0] }));
  g.add(part(cyl(0.24, 0.27, 0.03, 16), P.steel, 'metal', { p: [0, 0.015, 0] }));
  g.add(part(cyl(0.01, 0.01, 0.26, 5), P.steel, 'metal', { p: [0, 0.85, -0.05] }));
  g.add(part(cyl(0.085, 0.085, 0.02, 18), P.jade, 'soft', { p: [0, 1.02, -0.05], r: [Math.PI / 2, 0, 0] }));
  g.add(label(String(no), 0.12, { color: '#ffffff', padX: 0.01, padY: 0.01, t: { p: [0, 1.02, -0.036] } }));
  stools.forEach((a, i) => g.add(place(stool([P.chairA, P.chairB, P.chairC][(no + i) % 3]), { p: [Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72] })));
  if (meal) {
    g.add(part(rbox(0.42, 0.02, 0.28, 0.01, 1), P.chairA, 'soft', { p: [-0.16, 0.735, 0.14], r: [0, 0.2, 0] }));
    g.add(part(cyl(0.1, 0.06, 0.05, 14), P.white, 'gloss', { p: [-0.2, 0.77, 0.14] }));
    g.add(part(blob(0.075, { squash: 0.45, seed: no }), [C.kwayteowFried, C.meeFried, C.rice][no % 3], 'soft', { p: [-0.2, 0.79, 0.14] }));
    g.add(part(cyl(0.035, 0.028, 0.12, 10), [0x7a4a24, 0xe5863c, 0x8fcf73][no % 3], 'gloss', { p: [-0.02, 0.8, 0.13] }));
    if (R() > 0.4) { g.add(part(cyl(0.1, 0.06, 0.04, 14), P.chairB, 'gloss', { p: [0.2, 0.745, -0.08] })); g.add(part(sph(0.06, 10, 6), C.charSiu, 'gloss', { p: [0.2, 0.765, -0.08], s: [1.1, 0.5, 0.9] })); }
  }
  return g;
}

function plant(s = 1) {
  const g = group([], { s }, 'plant');
  g.add(part(cyl(0.2, 0.15, 0.36, 12), P.pot, 'soft', { p: [0, 0.18, 0] }));
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, h = 0.55 + (i % 3) * 0.16; g.add(part(sph(0.13, 8, 6), i % 2 ? P.plant : P.plantDark, 'matte', { p: [Math.cos(a) * 0.15, h, Math.sin(a) * 0.15], r: [0, -a, 0.7], s: [1.5, 0.4, 0.75] })); }
  g.add(part(sph(0.13, 8, 6), P.plant, 'matte', { p: [0, 0.98, 0], s: [0.8, 1.3, 0.8] }));
  return g;
}

const TABLES = [
  { at: [0.1, -3.55], no: 12, stools: [2.5, 3.9, 5.5, 0.4], meal: true },
  { at: [-2.05, -2.75], no: 8, stools: [0.2, 1.4, 2.7, 4.2, 5.3], meal: true },
  { at: [2.1, -2.75], no: 18, stools: [0.6, 1.9, 3.0, 4.3, 5.6], meal: true },
  { at: [-4.1, -3.4], no: 6, stools: [0.5, 1.8, 3.2, 4.6], meal: true },
  { at: [4.2, -3.4], no: 22, stools: [0.3, 1.7, 3.1, 4.7], meal: false },
  { at: [-3.9, -1.2], no: 3, stools: [0.5, 1.9, 3.3, 4.8], meal: false },
  { at: [3.9, -1.2], no: 25, stools: [0.2, 1.7, 3.1, 4.5], meal: true },
];
const LAMPS = [[-1.15, 3.35, -3.1], [1.2, 3.35, -3.1], [-3.2, 3.5, -3.8], [3.25, 3.5, -3.8], [0, 3.6, -4.6]];

/** The hall behind the customers. calm: how far everything is pulled toward the pale haze. */
export function courtHall({ seed = 1, calm = 0.16 } = {}) {
  const R = rng(seed), root = group([], null, 'courtHall'), back = group([], null, 'backdrop'), dining = group([], null, 'dining');
  // floor: big pale tiles, a shade darker under the tables
  const step = 0.75, cols = Math.ceil(18 / step), rows = Math.ceil(10.5 / step);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = -9 + (i + 0.5) * step, z = -7 + (j + 0.5) * step, shade = TABLES.reduce((d, { at }) => d + Math.max(0, 0.16 - Math.hypot(at[0] - x, at[1] - z) * 0.14), 0);
    back.add(part(quad(step - 0.012, step - 0.012), darken((i + j) % 2 ? P.floorA : P.floorB, shade), 'soft', { p: [x, 0, z] }));
  }
  back.add(part(quad(18, 10.5), 0xc4bba8, 'matte', { p: [0, -0.004, -1.75] }));
  // the row of stalls and the wall above it
  STALLS.forEach((spec, i) => back.add(place(stall(spec, R), { p: [(i - 3) * STALL_W, 0, WALL_Z] })));
  back.add(part(box(18, 2.9, 0.1), P.wall, 'matte', { p: [0, 3.3, WALL_Z + 0.2] }));
  back.add(part(box(18, 0.12, 0.14), P.woodDark, 'soft', { p: [0, 1.95, WALL_Z + 0.24] }));
  back.add(part(box(18, 0.05, 0.15), P.red, 'soft', { p: [0, 2.05, WALL_Z + 0.24] }));
  // above: a clock, wooden slats left and right of it
  back.add(part(cyl(0.34, 0.34, 0.06, 28), P.woodDark, 'soft', { p: [0, 3.3, WALL_Z + 0.28], r: [Math.PI / 2, 0, 0] }));
  back.add(part(cyl(0.3, 0.3, 0.07, 28), 0xfffdf6, 'soft', { p: [0, 3.3, WALL_Z + 0.285], r: [Math.PI / 2, 0, 0] }));
  for (const [len, a] of [[0.16, 0.9], [0.23, -0.5]]) back.add(part(rbox(0.026, len, 0.012, 0.006, 1), 0x2a1a14, 'soft', { p: [Math.sin(a) * len / 2, 3.3 + Math.cos(a) * len / 2, WALL_Z + 0.33], r: [0, 0, -a] }));
  for (const sx of [-1, 1]) for (let i = 0; i < 26; i++) back.add(part(box(0.09, 1.5, 0.05), i % 2 ? P.wood : lighten(P.wood, 0.15), 'soft', { p: [sx * (0.9 + i * 0.2), 2.95, WALL_Z + 0.27] }));
  // side walls with windows into the mall, for wide screens
  for (const sx of [-1, 1]) {
    back.add(part(box(0.1, 4.8, 9), P.wall, 'matte', { p: [sx * 6.4, 2.4, -1.6] }));
    for (const z of [-4.2, -2.4, -0.6]) back.add(part(box(0.04, 1.7, 1.3), 0xcfe8ee, 'glow', { p: [sx * 6.33, 1.75, z] }));
  }
  for (const [x, z, s] of [[-1.15, -4.55, 0.8], [1.3, -4.6, 0.8], [-5.5, -4.4, 1.1], [5.5, -4.4, 1.1]]) back.add(place(plant(s), { p: [x, 0, z] }));
  noShadow(back);
  for (const spec of TABLES) dining.add(place(table(spec, R), { p: [spec.at[0], 0, spec.at[1]] }));
  root.add(back, dining);
  // lamps on long rods from a ceiling that is out of every picture
  const lamps = LAMPS.map(([x, y, z], i) => {
    const lamp = group([
      part(cyl(0.008, 0.008, 5, 4), 0x9a958f, 'matte', { p: [0, 2.6, 0] }),
      part(cone(0.24, 0.2, 18), [P.white, P.chairA, P.chairB][i % 3], 'soft', { p: [0, 0.1, 0] }),
      part(disc(0.17, 16), P.warm, 'glow', { p: [0, 0.002, 0], r: [Math.PI, 0, 0] }),
      part(sph(0.06, 10, 8), 0xfffaf0, 'glow', { p: [0, -0.01, 0] }),
    ]);
    return dynamic(noShadow(place(lamp, { p: [x, y, z] })), 'lamp');
  });
  for (const lamp of lamps) root.add(lamp);
  for (const [x, y, z] of LAMPS) root.add(glow(P.warm, 1.1, 0.22, { p: [x, y - 0.05, z] }));
  bake(root);
  if (calm > 0) {
    const haze = new THREE.Color(P.haze);
    root.traverse((o) => {
      if (!o.isMesh || o.material.userData.kitKind === 'glow') return;
      if (!o.material.userData.kitKind) { o.material.color.lerp(haze, calm * 0.6); return; }
      const col = o.geometry.attributes.color.array;
      for (let i = 0; i < col.length; i += 3) { col[i] += (haze.r - col[i]) * calm; col[i + 1] += (haze.g - col[i + 1]) * calm; col[i + 2] += (haze.b - col[i + 2]) * calm; }
    });
  }
  root.userData.update = (t) => lamps.forEach((lamp, i) => { lamp.rotation.z = Math.sin(t * 0.6 + i * 1.7) * 0.02; });
  return root;
}

/* ---------------------------------------------------------- on the counter */

/** Buzzers that call a customer when the food is ready, in their charging rack: 0.3 wide. */
export function pagers() {
  const g = group([part(rbox(0.3, 0.05, 0.16, 0.016, 1), P.white, 'soft', { p: [0, 0.025, 0] })], null, 'pagers');
  [P.red, P.jade, P.yellow, P.red].forEach((color, i) => {
    g.add(part(cyl(0.045, 0.045, 0.02, 16), 0x2d2b30, 'soft', { p: [-0.1 + i * 0.066, 0.085, 0], r: [Math.PI / 2 - 0.2, 0, 0.5] }));
    g.add(part(cyl(0.02, 0.02, 0.024, 10), color, 'glow', { p: [-0.1 + i * 0.066, 0.086, 0.002], r: [Math.PI / 2 - 0.2, 0, 0.5] }));
  });
  return bake(g);
}
/** Chopsticks and spoons in a steel holder. */
export function cutlery() {
  const g = group([part(cyl(0.065, 0.06, 0.13, 14), P.steel, 'metal', { p: [0, 0.065, 0] })], null, 'cutlery');
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.012 + (i % 3) * 0.014; g.add(part(cyl(0.006, 0.006, 0.22, 5), i % 3 ? C.bamboo : P.red, 'soft', { p: [Math.cos(a) * r, 0.17, Math.sin(a) * r], r: [Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14] })); }
  return bake(g);
}
/** The stall's number, standing on the counter. */
export function stallNumber(no = '08') {
  const g = group([
    part(rbox(0.2, 0.2, 0.03, 0.02, 2), P.red, 'soft', { p: [0, 0.12, 0], r: [-0.12, 0, 0] }),
    part(rbox(0.16, 0.02, 0.1, 0.008, 1), P.woodDark, 'soft', { p: [0, 0.01, 0] }),
  ], null, 'stallNumber');
  bake(g);
  g.add(label(no, 0.13, { color: '#ffffff', padX: 0.01, padY: 0.01, t: { p: [0, 0.12, 0.018], r: [-0.12, 0, 0] } }));
  return g;
}
