// The shophouse of 一锅端 and what stands in it: the same house shut up behind the stall, done
// up as the 茶室, and as the 大炒 with its yard. All origins: middle of the front, on the
// ground, front toward +z (exceptions are noted).
import { THREE, C, TAU, rng, lerp, clamp, part, group, place, bake, label, glow, box, rbox, cyl, torus, lathe, sweep, slab, blob, paintFn, mix, darken } from './shape.js';
import { biscuitJar, milkTins, thermos, cupStack } from '../kopitiam.js';
import { awning, K, STRIPE } from './cart.js';
import { noShadow, fitWidth, checker, louvres, tileRoof, shutterWindow, P as Q } from './walls.js';
import { thin } from './pack.js';

const PI = Math.PI;

/* ------------------------------------------------------ kopitiam furniture */

// Marble table and bentwood chair, taken over from src/art/kopitiam.js (private there).
function marbleTable(R) {
  const M = K.marble, edge = darken(K.marble, 0.1), wood = K.timber, g = group([
    part(lathe([[0, 0.705, edge], [0.42, 0.705, edge], [0.45, 0.715, edge], [0.45, 0.738, M], [0.435, 0.75, M], [0, 0.75, M]], 30), null, 'gloss'),
    part(lathe([[0, 0.1], [0.055, 0.1], [0.075, 0.16], [0.045, 0.25], [0.062, 0.36], [0.04, 0.5], [0.06, 0.63], [0.13, 0.7], [0.15, 0.706]], 14), wood, 'soft'),
  ]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5, c = Math.cos(a), s = Math.sin(a); g.add(part(sweep([[c * 0.03, 0.16, s * 0.03], [c * 0.14, 0.13, s * 0.14], [c * 0.27, 0.05, s * 0.27], [c * 0.33, 0.02, s * 0.33]], { rx: 0.03, ry: 0.026, radial: 6, tubular: 6 }), wood, 'soft')); }
  for (let i = 0; i < 3; i++) {
    const a = R() * TAU, o = (i - 1) * 0.2, pts = [];
    for (let k = 0; k <= 4; k++) { const u = lerp(-0.34, 0.34, k / 4), v = o + (R() - 0.5) * 0.12; if (Math.hypot(u, v) < 0.4) pts.push([Math.cos(a) * u - Math.sin(a) * v, 0.7505, Math.sin(a) * u + Math.cos(a) * v]); }
    if (pts.length > 2) g.add(part(sweep(pts, { rx: (t) => 0.012 * Math.sin(PI * t) + 0.003, ry: 0.0012, radial: 4, tubular: 8, caps: false }), K.vein, 'gloss'));
  }
  return g;
}
function bentwoodChair() {
  const W = K.bentwood, seat = 0.46, g = group([
    part(lathe([[0, seat - 0.03, W], [0.17, seat - 0.03, W], [0.195, seat - 0.018, W], [0.195, seat, W], [0.175, seat + 0.008, W], [0.15, seat + 0.008, K.cane], [0, seat + 0.012, K.cane]], 18), null, 'soft'),
    part(sweep([[-0.16, 0, -0.2], [-0.165, seat, -0.15], [-0.155, 0.8, -0.2], [0, 0.95, -0.225], [0.155, 0.8, -0.2], [0.165, seat, -0.15], [0.16, 0, -0.2]], { rx: 0.02, radial: 6, tubular: 22 }), W, 'soft'),
    part(sweep([[-0.095, seat, -0.15], [-0.095, 0.72, -0.19], [0, 0.82, -0.205], [0.095, 0.72, -0.19], [0.095, seat, -0.15]], { rx: 0.013, radial: 5, tubular: 12, caps: false }), W, 'soft'),
    part(torus(0.15, 0.011, 5, 16), W, 'soft', { p: [0, 0.2, -0.02], r: [PI / 2, 0, 0] }),
  ]);
  for (const s of [-1, 1]) g.add(part(cyl(0.02, 0.016, seat, 7), W, 'soft', { p: [s * 0.15, seat / 2 - 0.015, 0.13], r: [0.07, 0, -s * 0.06] }));
  return g;
}
function kopiCup() {
  const W = C.ceramic, G = C.enamelGreen;
  return group([
    part(lathe([[0, 0, W], [0.05, 0, W], [0.095, 0.016, W], [0.1, 0.022, G], [0.09, 0.02, W], [0.05, 0.01, W], [0, 0.01, W]], 16), null, 'gloss'),
    part(lathe([[0, 0.01, W], [0.036, 0.01, W], [0.05, 0.03, W], [0.057, 0.055, G], [0.06, 0.072, G], [0.062, 0.086, W], [0.055, 0.084, W], [0.05, 0.074, C.coffee], [0, 0.074, C.coffee]], 16), null, 'gloss'),
    part(torus(0.022, 0.0075, 5, 10, PI), W, 'gloss', { p: [0.056, 0.05, 0], r: [0, 0, -PI / 2] }),
  ]);
}
/** Marble table with chairs at the given angles (0 = +z, going toward +x), kopi and toast on it. */
export function marbleSet(seats, seed = 1) {
  const R = rng(seed), g = group([marbleTable(R)], null, 'marbleSet'), top = 0.75;
  for (const a of seats) g.add(place(bentwoodChair(), { p: [Math.sin(a) * 0.68, 0, Math.cos(a) * 0.68], r: [0, a + PI, 0] }));
  g.add(place(kopiCup(), { p: [-0.2, top, 0.14], r: [0, 0.6, 0], s: 1.25 }), place(kopiCup(), { p: [0.23, top, -0.02], r: [0, 2.4, 0], s: 1.25 }));
  g.add(part(lathe([[0, 0, C.ceramic], [0.07, 0, C.ceramic], [0.125, 0.016, C.ceramic], [0.13, 0.022, C.enamelGreen], [0.12, 0.02, C.ceramic], [0.07, 0.01, C.ceramic], [0, 0.01, C.ceramic]], 16), null, 'gloss', { p: [0.02, top, 0.2], s: 1.2 }));
  for (const [x, ry] of [[-0.02, 0.3], [0.06, -0.4]]) g.add(part(rbox(0.11, 0.035, 0.085, 0.01, 1), 0xdfa24a, 'soft', { p: [x, top + 0.035, 0.2], r: [0, ry, 0.15] }));
  return bake(g);
}

/* ---------------------------------------------------------- signs, lights */

// The shop's 牌匾: carved gold characters on a lacquer board in a gilt frame, the red silk of
// opening day on top. Origin: centre of its back. fill: how much of the height a character's
// line takes; gap: the space between two characters, in characters; w: a fixed board width.
export function nameBoard(name, { h = 0.62, w = 0, fill = 0.86, gap = 0.25, board = 0x12382c, ink = '#ffd257', edge = '#8a5a14', silk = true, lit = false, coins = false, px = 160 } = {}) {
  const chars = [...name].map((c) => label(c, h * fill, { px, color: ink, stroke: edge, strokeW: 0.07, padX: 0.1, padY: 0.02 }));
  for (const c of chars) c.material.depthWrite = false; // their clear margins overlap: none may cut into the next
  const em = (h * fill) / 1.16, cw = chars[0].geometry.parameters.width, step = cw + (gap - 0.2) * em, tw = cw + step * (chars.length - 1);
  const text = group(chars.map((c, i) => place(c, { p: [(i - (chars.length - 1) / 2) * step, 0, 0] })));
  const ends = coins ? h * 0.62 : 0; w = w || tw + h * 0.35 + ends * 2;
  const g = group([
    part(rbox(w + 0.14, h + 0.14, 0.1, 0.035, 2), C.gold, lit ? 'soft' : 'gloss', { p: [0, 0, 0.05] }),
    part(rbox(w + 0.02, h + 0.02, 0.06, 0.02, 1), darken(K.lacquer, 0.1), 'gloss', { p: [0, 0, 0.082] }),
    part(rbox(w - 0.05, h - 0.05, 0.06, 0.02, 1), board, lit ? 'glow' : 'soft', { p: [0, 0, 0.092] }),
    place(text, { p: [0, -0.005, 0.126] }),
  ], null, 'nameBoard');
  if (coins) for (const s of [-1, 1]) {
    g.add(part(torus(h * 0.17, h * 0.055, 8, 26), C.gold, 'glow', { p: [s * (w / 2 - h * 0.42), 0, 0.125], s: [1, 1, 0.4] }));
    g.add(part(box(h * 0.12, h * 0.12, 0.02), C.gold, 'glow', { p: [s * (w / 2 - h * 0.42), 0, 0.125], r: [0, 0, PI / 4] }));
  }
  if (silk) {
    const red = C.lanternRed, top = h / 2 + 0.05;
    g.add(part(blob(0.12, { amp: 0.16, freq: 5, seed: 7, ws: 16, hs: 12 }), red, 'soft', { p: [0, top, 0.13], s: [1.1, 1, 0.7] }), part(torus(0.1, 0.035, 8, 20), darken(red, 0.14), 'soft', { p: [0, top, 0.12] }));
    for (const s of [-1, 1]) {
      g.add(part(sweep([[s * 0.06, top, 0.12], [s * w * 0.15, top - 0.07, 0.13], [s * w * 0.3, top, 0.12], [s * w * 0.4, top - 0.06, 0.13], [s * (w / 2 + 0.03), top + 0.02, 0.11]], { rx: 0.045, ry: 0.02, radial: 7, tubular: 26 }), red, 'soft'));
      g.add(part(sweep([[s * (w / 2 + 0.03), top + 0.02, 0.11], [s * (w / 2 + 0.07), top - 0.2, 0.12], [s * (w / 2 + 0.05), top - 0.46, 0.13]], { rx: (t) => lerp(0.03, 0.05, t), ry: 0.014, radial: 7, tubular: 10 }), red, 'soft'));
    }
  }
  g.userData.w = w + 0.14;
  return g;
}

/* -------------------------------------------------------- the shophouse */

const H = { W: 4.8, AH: 2.9, BH: 0.66, UH: 2.4, D: 4.4, piers: [-2.24, 0.42, 2.24] };
const F1 = H.AH + H.BH, TOP = F1 + H.UH;
export const HOUSE = { ...H, F1, TOP, signY: H.AH + H.BH / 2 + 0.02, wallSpot: [1.22, F1 + 1.3, 0.02], awningY: H.AH - 0.02 };

const PRICES = { kopi: ['咖啡 RM2.8', '拉茶 RM3', '咖椰吐司 RM4.5', '云吞面 RM8.5'], dai: ['清蒸鱼 RM38', '甘香蟹 RM45', '参巴虾 RM28', '肉骨茶 RM18'] };
function priceBoard(w, h, lines) {
  const head = 0.13, pitch = (h - head - 0.1) / lines.length, g = group([
    part(rbox(w, h, 0.04, 0.015, 1), K.teak, 'soft', { p: [0, 0, 0.02] }), part(box(w - 0.07, h - 0.07, 0.02), 0x23463c, 'matte', { p: [0, 0, 0.034] }),
    part(box(w - 0.07, head, 0.022), C.lanternRed, 'soft', { p: [0, h / 2 - 0.035 - head / 2, 0.036] }),
  ]);
  lines.forEach((text, i) => {
    const line = fitWidth(label(text, pitch * 0.92, { color: i % 2 ? '#fff6dc' : '#ffd76a', padX: 0.05, padY: 0.02 }), w - 0.16);
    g.add(place(line, { p: [-(w - 0.14) / 2 + line.geometry.parameters.width * line.scale.x / 2, h / 2 - 0.035 - head - 0.04 - pitch * (i + 0.5), 0.047] }));
  });
  return g;
}

/**
 * The corner shophouse behind the stall: the same house in the first three chapters.
 *   mode 'old'  : shut for years, paint gone dull, 吉屋出租 on the door
 *        'kopi' : done up as the 茶室   'dai': the 大炒 at night
 * Origin: middle of its frontage on the pavement, piers' front at z = 0. T = WHEN[...].
 */
export function shophouse(mode, T, { shade = false } = {}) {
  const g = group([], null, 'house'), old = mode === 'old', dai = mode === 'dai', night = T.lamps, tn = T.tone, R = rng(12);
  const fade = old ? 0.5 : dai ? 0.2 : 0;
  const wall = tn(old ? 0xb9a99a : 0xf6dc9c, fade), wallLow = tn(old ? 0xc09a72 : 0xf0cd84, fade), trim = tn(old ? 0xc2b8a2 : 0xfffaf0, fade), dado = tn(old ? 0x5e7f78 : K.jade, fade);
  const shutter = old ? 0x62807a : K.jade, add = (geo, color, kind, t) => { const m = part(geo, color, kind, t); g.add(m); return m; };
  const W = H.W, AH = H.AH;

  // piers
  for (const x of H.piers) {
    const pier = rbox(0.34, AH, 0.36, 0.04, 2), a = new THREE.Color(dado), b = new THREE.Color(wall), c = new THREE.Color(darken(wall, 0.25));
    paintFn(pier, (px, y) => (y < -AH / 2 + 0.85 ? a : old && y < -AH / 2 + 1.3 ? c : b));
    add(pier, null, 'matte', { p: [x, AH / 2, -0.18] });
    add(rbox(0.4, 0.07, 0.42, 0.02, 1), old ? trim : tn(K.jadeDeep, fade), 'soft', { p: [x, 0.87, -0.18] });
    add(rbox(0.44, 0.14, 0.46, 0.03, 1), trim, 'matte', { p: [x, AH - 0.07, -0.18] });
    add(rbox(0.4, 0.1, 0.42, 0.02, 1), tn(old ? 0x6f675c : 0xb9ae9a, fade), 'matte', { p: [x, 0.05, -0.18] });
    if (!old) for (let r = 0; r < 2; r++) for (let i = 0; i < 2; i++) add(slab([[0, -0.055], [-0.055, 0], [0, 0.055], [0.055, 0]], 0.008, 0.002, 1), tn((r + i) % 2 ? C.gold : C.cream, fade), 'gloss', { p: [x - 0.07 + i * 0.14, 0.36 + r * 0.28, 0.0], r: [PI / 2, 0, 0] });
  }
  // beam, upper wall, cornices, corner pilasters
  add(box(W, H.BH, 0.34), old ? tn(0xb39d74, fade) : wall, 'matte', { p: [0, AH + H.BH / 2, -0.17] });
  add(rbox(W + 0.1, 0.09, 0.5, 0.025, 1), trim, 'matte', { p: [0, AH + 0.02, -0.14] });
  add(rbox(W + 0.12, 0.1, 0.52, 0.025, 1), trim, 'matte', { p: [0, F1, -0.12] });
  const up = add(new THREE.BoxGeometry(W, H.UH, 0.34, old ? 30 : 1, old ? 16 : 8, 1).deleteAttribute('uv'), 0xffffff, 'matte', { p: [0, F1 + H.UH / 2, -0.17] });
  { const a = new THREE.Color(wallLow), b = new THREE.Color(wall), c = new THREE.Color(), dirt = new THREE.Color(tn(0x6d6250, fade));
    paintFn(up.geometry, (x, y) => { const t = clamp((y + H.UH / 2) / H.UH); c.copy(a).lerp(b, Math.sqrt(t)); if (old) c.lerp(dirt, clamp(Math.sin(x * 5.3) * Math.sin(x * 2.1 + 1) * 0.8 - (1 - t) * 0.9 + 0.35) * 0.55); return c; }); }
  for (const s of [-1, 1]) add(rbox(0.3, H.UH, 0.12, 0.03, 1), trim, 'matte', { p: [s * (W / 2 - 0.15), F1 + H.UH / 2, 0.01] });
  add(rbox(W + 0.24, 0.2, 0.62, 0.04, 2), trim, 'matte', { p: [0, TOP - 0.04, -0.06] });
  if (!old) add(rbox(W + 0.02, 0.05, 0.06, 0.015, 1), tn(K.jade, fade), 'soft', { p: [0, TOP - 0.24, 0.04] });
  // upstairs windows
  for (const x of [-1.6, -0.46]) g.add(place(shutterWindow({ w: 0.74, h: 1.05, color: shutter, trim, open: !old, T, lit: night }), { p: [x, F1 + 1.02, 0.01] }));
  if (old) g.add(part(louvres(0.36, 1.02, 11, tn(shutter, 0.3)), null, 'soft', { p: [-1.18, F1 + 0.94, 0.12], r: [0, -0.2, -0.13] })); // a leaf off its hinge
  else for (const x of [-1.6, -0.46]) { // flower boxes
    add(rbox(0.86, 0.15, 0.2, 0.03, 1), tn(K.teak, fade), 'soft', { p: [x, F1 + 0.36, 0.15] });
    for (let i = 0; i < 7; i++) add(blob(0.085, { amp: 0.2, seed: i + 1, ws: 7, hs: 5 }), tn(i % 2 ? 0x4f9a4a : [0xf0568a, 0xe5342b, 0xffc832][i % 3], fade), 'soft', { p: [x - 0.36 + i * 0.12, F1 + 0.47 + (i % 2) * 0.03, 0.17 + (i % 3) * 0.03] });
  }
  // the framed panel where the wall prize goes
  const [px, py] = HOUSE.wallSpot;
  add(rbox(1.92, 1.52, 0.04, 0.015, 1), trim, 'matte', { p: [px, py, 0.01] });
  add(rbox(1.8, 1.4, 0.045, 0.012, 1), old ? tn(0xb59c70, fade) : tn(0xfcebc2, fade), 'matte', { p: [px, py, 0.012] });
  if (old) { // plaster fallen off the bricks
    const patch = (cx, cy, rx, ry, z, seed) => { const B = rng(seed); for (let r = -Math.ceil(ry / 0.085); r <= ry / 0.085; r++) for (let i = -Math.ceil(rx / 0.2); i <= rx / 0.2; i++) { const bx = (i + (r % 2 ? 0.5 : 0)) * 0.2, by = r * 0.085; if ((bx / rx) ** 2 + (by / ry) ** 2 < 0.7 + B() * 0.45) add(box(0.185, 0.07, 0.02), tn(mix(0xb0603e, 0x86432e, B()), fade - 0.08), 'matte', { p: [cx + bx, cy + by, z] }); } };
    patch(px + 0.42, py - 0.32, 0.52, 0.34, 0.03, 4); patch(px - 0.62, py + 0.5, 0.26, 0.16, 0.03, 9); patch(-2.0, F1 + 0.26, 0.24, 0.17, 0.0, 6);
  }
  if (old) { add(rbox(2.9, 0.44, 0.02, 0.01, 1), tn(0xd9c79c, fade), 'matte', { p: [-0.2, AH + 0.34, 0.005] }); for (const s of [-1, 1]) add(cyl(0.02, 0.02, 0.05, 8), tn(0x5c5148, fade), 'soft', { p: [-0.2 + s * 1.3, AH + 0.5, 0.02], r: [PI / 2, 0, 0] }); } // the pale mark an earlier sign left

  // roof, gable, the body of the house and its side wall on the lane
  const tile = tn(old ? 0x8f5a40 : Q.roofTile, fade + 0.04);
  g.add(place(tileRoof(W + 0.2, 2.9, 0.45, tile), { p: [0, TOP + 0.06, 0.42] }));
  add(rbox(W + 0.24, 0.14, 0.3, 0.05, 2), trim, 'matte', { p: [0, TOP + 1.33, -2.2] });
  for (const s of [-1, 1]) add(rbox(0.2, 0.34, 3.0, 0.04, 1), trim, 'matte', { p: [s * (W / 2 + 0.02), TOP + 0.72, -0.94], r: [0.45, 0, 0] });
  const side = new THREE.PlaneGeometry(H.D + 1.2, TOP, old ? 16 : 1, old ? 18 : 2).deleteAttribute('uv').rotateY(PI / 2); // lane wall, facing +x
  const sLow = new THREE.Color(old ? tn(0x7d705a, fade) : tn(K.jade, fade)), sUp = new THREE.Color(darken(wall, 0.1)), sc = new THREE.Color();
  const lane = add(paintFn(side, (x, y, z) => (old && y < -TOP / 2 + 0.95 ? sLow : sc.copy(sUp).lerp(sLow, old ? clamp(0.5 - (y + TOP / 2) / 6 + Math.sin(z * 4) * 0.12) : 0))), null, 'matte', { p: [W / 2, TOP / 2, -(H.D + 1.2) / 2] });
  lane.name = 'lane';
  if (!old) { add(box(0.05, 0.95, H.D + 1.2), sLow.getHex(), 'soft', { p: [W / 2 + 0.01, 0.47, -(H.D + 1.2) / 2] }); add(box(0.08, 0.06, H.D + 1.2), trim, 'matte', { p: [W / 2 + 0.01, 0.97, -(H.D + 1.2) / 2] }); }
  const gable = new THREE.BufferGeometry(); // right gable, facing the lane
  gable.setAttribute('position', new THREE.Float32BufferAttribute([0, TOP - 0.02, 0, 0, TOP - 0.02, -H.D - 1.2, 0, TOP + 1.32, -2.2], 3)); gable.setIndex([0, 1, 2]); gable.computeVertexNormals();
  add(gable, darken(wall, 0.12), 'matte', { p: [W / 2, 0, 0] });
  g.add(place(tileRoof(W + 0.2, 3.7, 0.36, tile), { p: [0, TOP + 0.06, -H.D - 1.2], r: [-0.36, PI, 0] }));
  for (const s of [-1, 1]) add(rbox(0.2, 0.34, 3.8, 0.04, 1), trim, 'matte', { p: [s * (W / 2 + 0.02), TOP + 0.7, -3.95], r: [-0.36, 0, 0] });
  add(box(W - 0.1, TOP, 0.1), wallLow, 'matte', { p: [0, TOP / 2, -H.D - 0.7] });
  add(cyl(0.05, 0.05, TOP - 0.2, 10), tn(0x9a948a, fade), 'soft', { p: [W / 2 + 0.06, TOP / 2, -0.7] }); // downpipe

  const zs = -1.15; // the old shop front stands back behind the five-foot way
  if (old) {
    g.add(checker(-W / 2 + 0.1, W / 2 - 0.1, zs, 0, 0.012, 0.29, [tn(0x9a8f7c, fade), tn(0x7a5a4a, fade)], 'matte'));
    add(box(W - 0.3, AH, 0.08), tn(0x4c5a55, fade + 0.1), 'matte', { p: [0, AH / 2, zs - 0.06] });
    for (let i = 0; i < 12; i++) { // folding doors, one leaf each
      const w = 0.34, x = -2.0 + i * 0.364, c = tn(mix(0x5f8a82, 0x86a096, R() * 0.6), fade);
      add(rbox(w, 2.2, 0.05, 0.012, 1), darken(c, 0.18), 'soft', { p: [x, 1.12, zs] });
      add(louvres(w - 0.09, 1.1, 11, c), null, 'soft', { p: [x, 1.58, zs + 0.028] });
      add(rbox(w - 0.1, 0.72, 0.02, 0.01, 1), c, 'soft', { p: [x, 0.5, zs + 0.026] });
    }
    add(rbox(W - 0.4, 0.16, 0.14, 0.02, 1), tn(0x5a4a3c, fade), 'soft', { p: [0, 2.3, zs + 0.02] });
    const paper = group([part(rbox(0.62, 0.84, 0.012, 0.006, 1), 0xd8483a, 'matte'), fitWidth(label('吉屋', 0.32, { color: '#fff0c8', stroke: '#fff0c8', strokeW: 0.04, padX: 0.04, padY: 0.02, lit: true, t: { p: [0, 0.18, 0.009] } }), 0.56), fitWidth(label('出租', 0.32, { color: '#fff0c8', stroke: '#fff0c8', strokeW: 0.04, padX: 0.04, padY: 0.02, lit: true, t: { p: [0, -0.18, 0.009] } }), 0.56)], { p: [1.32, 1.5, zs + 0.06], r: [0, 0, 0.05] });
    g.add(paper);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; add(sweep([[0, 0, 0], [Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.05 + 0.06], [Math.cos(a) * 0.3, 0.18 + (i % 3) * 0.06, Math.sin(a) * 0.1 + 0.12]], { rx: (t) => 0.03 * (1 - t) + 0.006, ry: 0.006, radial: 4, tubular: 6 }), tn(0x4f8a48, 0.3), 'soft', { p: [2.05, TOP + 0.08, 0.2] }); } // a fern in the gutter
    add(rbox(0.42, 0.3, 0.32, 0.02, 1), tn(0xb08a58, 0.35), 'matte', { p: [1.72, 0.16, -0.72], r: [0, 0.3, 0] });
    return bake(noShadow(g));
  }

  // open shop: tiled floor running out to the pavement, jade and cream walls, price boards
  const zb = -H.D, inner = W - 0.3, warm = dai ? 0.1 : 0;
  g.add(checker(-W / 2 + 0.05, W / 2 - 0.05, zb, 0.56, 0.014, 0.3, [tn(K.tileCream, warm), tn(K.tileRed, warm)], 'gloss'));
  for (const s of [-1, 1]) { add(box(0.05, AH, H.D), tn(K.cream, warm), 'matte', { p: [s * inner / 2, AH / 2, zb / 2] }); add(box(0.07, 1.0, H.D), tn(K.jade, warm), 'soft', { p: [s * inner / 2, 0.5, zb / 2] }); }
  add(box(inner, AH, 0.05), tn(dai ? 0xffd9a0 : 0xf4dfb2, warm), 'matte', { p: [0, AH / 2, zb] });
  add(box(inner, 1.0, 0.08), tn(K.jade, warm), 'soft', { p: [0, 0.5, zb + 0.02] });
  add(box(inner, 0.07, 0.1), tn(K.jadeDeep, warm), 'soft', { p: [0, 1.02, zb + 0.02] });
  add(box(inner, 0.06, H.D), tn(0xe6d3ac, warm + 0.1), 'matte', { p: [0, AH - 0.02, zb / 2] });
  g.add(place(priceBoard(1.5, 1.05, PRICES[mode]), { p: [-0.75, 1.68, zb + 0.05] }), place(priceBoard(1.1, 0.8, PRICES[mode].slice(0, 3)), { p: [0.85, 1.72, zb + 0.05] }));
  g.add(place(priceBoard(1.7, 1.0, PRICES[mode]), { p: [-inner / 2 + 0.04, 1.72, -2.3], r: [0, PI / 2, 0] }), place(priceBoard(0.8, 0.62, PRICES[mode].slice(1, 3)), { p: [-inner / 2 + 0.04, 1.7, -3.75], r: [0, PI / 2, 0] }));
  // the coffee counter at the back with its kettle, cups and jars
  add(rbox(1.7, 0.9, 0.5, 0.03, 2), tn(K.teak, warm), 'soft', { p: [-1.1, 0.45, zb + 0.75] });
  add(rbox(1.8, 0.05, 0.58, 0.02, 1), K.marble, 'gloss', { p: [-1.1, 0.92, zb + 0.75] });
  for (const [o, x] of [[biscuitJar(), -0.5], [thermos(), -0.78], [milkTins(), -1.1], [cupStack(), -1.5]]) g.add(place(thin(o, 0.02), { p: [x, 0.945, zb + 0.78], s: 1.25 }));
  // door leaves pushed aside at every pier
  for (const [x, s] of [[-1.98, 1], [0.16, -1], [0.68, 1], [1.98, -1]]) for (let k = 0; k < 2; k++) g.add(group([part(rbox(0.32, 2.3, 0.045, 0.012, 1), tn(K.jadeDeep, fade), 'soft'), part(louvres(0.23, 1.2, 12, tn(K.jade, fade)), null, 'soft', { p: [0, 0.42, 0.026] })], { p: [x + s * k * 0.1, 1.17, zs - 0.12 - k * 0.05], r: [0, s * (1.1 + k * 0.2), 0] }));
  if (!shade) noShadow(g); // shade: in the morning the house throws a real shadow into itself
  return bake(g);
}

/** The awning across the whole front of the shophouse (15 stripes of the cart's awning), on two iron stays. */
export function shopAwning(run = 1.95, fall = 0.36, shade = false) {
  const g = group([awning({ stripes: 15, run, fall, band: 0.09, tongue: 0.13 })], null, 'shopAwning');
  for (const x of [-2.35, 0.42, 2.35]) g.add(part(sweep([[x, -0.62, 0.04], [x, -0.42, run * 0.45], [x, -fall - 0.05, run - 0.12]], { rx: 0.018, radial: 6, tubular: 10 }), K.jadeDeep, 'soft'));
  if (!shade) noShadow(g);
  return bake(g);
}

/* ------------------------------------------------------- the 大炒's yard */

/**
 * The open-air yard to the right of the shophouse: steel posts, one great striped roof, a
 * menu wall at the back, tubes of light. Origin: middle of its front edge; w = 13 stripes.
 */
export function yardRoof(T, { stripes = 13, depth = 4.7, y = 3.75, fall = 0.62 } = {}) {
  const w = stripes * STRIPE, g = group([], null, 'yard'), steel = T.tone(0x4f7a74, 0.15), tn = T.tone;
  g.add(place(noShadow(awning({ stripes, run: depth, fall, band: 0.12, tongue: 0.16 })), { p: [0, y, -depth] }));
  const at = (z) => y - fall * (z + depth) / depth - 0.07;
  for (const s of [-1, 1]) for (const z of [-0.14, -depth + 0.1]) {
    g.add(part(cyl(0.055, 0.06, at(z), 12), steel, 'soft', { p: [s * (w / 2 - 0.1), at(z) / 2, z] }), part(cyl(0.11, 0.12, 0.09, 14), C.steelDark, 'metal', { p: [s * (w / 2 - 0.1), 0.045, z] }));
    g.add(part(rbox(0.42, 0.05, 0.05, 0.012, 1), steel, 'soft', { p: [s * (w / 2 - 0.26), at(z) - 0.17, z], r: [0, 0, -s * 0.75] }));
  }
  for (const z of [-0.14, -depth / 2, -depth + 0.1]) g.add(part(rbox(w - 0.06, 0.08, 0.07, 0.014, 1), steel, 'soft', { p: [0, at(z), z] }));
  // menu wall: rows of painted boards, as in the game's 大炒
  g.add(part(box(w, 2.7, 0.14), tn(0xf1d9a6, 0.18), 'matte', { p: [0, 1.35, -depth - 0.05] }), part(box(w + 0.02, 0.9, 0.17), tn(K.jade, 0.2), 'soft', { p: [0, 0.45, -depth - 0.05] }));
  [['清蒸鱼', 38, 0xd9362a, '#ffe9b0'], ['甘香蟹', 45, 0xffc93c, '#a3201a'], ['参巴虾', 28, 0x2f7fb8, '#ffffff'], ['肉骨茶', 18, 0x2f9b5f, '#fff4c8'], ['奶油虾', 32, 0xd9362a, '#ffe9b0'], ['炒粿条', 8, 0xffc93c, '#a3201a']].forEach(([n, rm, bg, ink], i) => {
    const x = (i % 3 - 1) * 1.36, yy = 2.12 - Math.floor(i / 3) * 0.62;
    g.add(part(rbox(1.26, 0.52, 0.04, 0.015, 1), tn(bg, 0.06), 'soft', { p: [x, yy, -depth + 0.04] }), place(fitWidth(label(`${n} RM${rm}`, 0.36, { color: ink, stroke: ink, strokeW: 0.03, padX: 0.05, padY: 0.03 }), 1.16), { p: [x, yy, -depth + 0.064] }));
  });
  for (const x of [-1.0, 1.0]) for (const z of [-1.5, -3.2]) g.add(part(rbox(1.2, 0.05, 0.1, 0.02, 1), steel, 'soft', { p: [x, at(z) - 0.06, z] }), part(cyl(0.025, 0.025, 1.1, 8), 0xfff6e0, 'glow', { p: [x, at(z) - 0.11, z], r: [0, 0, PI / 2] }), glow(0xffe8c0, 1.0, 0.3, { p: [x, at(z) - 0.12, z] }));
  return bake(noShadow(g));
}
