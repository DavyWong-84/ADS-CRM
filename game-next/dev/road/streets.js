// The four streets of the level page (dev only): one piece of road per venue that joins on to itself, four stops
// long. key/streetglb.cjs takes them apart for Blender, key/street.py paints them -> assets/road/<venue>.webp.
// x to the right, z toward the viewer; stop i lies at z = -i * D, x = roadX(z).
import { THREE, C, TAU, rng, lerp, part, group, box, rbox, cyl, cone, sph, lathe, blob, quad, sweep, mix, darken, lighten, label, place } from '../../src/art/front/shape.js';
import { house, HW } from '../town/houses.js';
import { rainTree, palm, bush, pot, streetLamp, car, bike, wire, lamps, bulbs, fairy, folk, pole } from '../town/things.js';
import { lantern, flowerStand, kumquat, lionDance } from '../../src/art/front/festive.js';
import { at } from '../../src/art/front/placing.js';

export const PX = 100, W = 900, STEP = 400, SIN = Math.sin(39 * Math.PI / 180), D = STEP / (PX * SIN), STOPS = 4, P = D * STOPS, SWAY = 2.0, LANE = 1.9;
export const roadX = (z) => SWAY * Math.cos(Math.PI * z / D);
const PI = Math.PI, X0 = -8, X1 = 8, K = 80;
const css = (c) => '#' + new THREE.Color(c).getHexString();
const WARM = [0xffa638], SPARK = [0xffb338, 0xff6a3a, 0xffd23e, 0x58c878, 0xffb338, 0x58a8f0, 0xff7aa0];
const spark = (i) => group([part(sph(0.13, 12, 9), SPARK[i % SPARK.length], 'glow', { p: [0, -0.16, 0] }), part(cyl(0.05, 0.06, 0.08, 8), 0x3a2a40, 'soft', { p: [0, -0.02, 0] })]);
const FOLK = ['student', 'auntie', 'office', 'uncle', 'kid', 'tourist', 'grandma'];

/* ------------------------------------------------------------------ things */
/** A folding table with its stools and the people at it. */
function table({ r = 0.5, h = 0.72, top = 0xe8463a, n = 3, seed = 1, stool = 0xe3352b, big = false, umbrella = 0, turn = 0 }) {
  const g = group([part(cyl(r, r, 0.05, 28), top, 'soft', { p: [0, h, 0] }), part(cyl(r * 0.96, r * 0.96, 0.02, 28), lighten(top, 0.22), 'soft', { p: [0, h + 0.03, 0] }), part(cyl(0.05, 0.05, h, 8), 0x8b8894, 'metal', { p: [0, h / 2, 0] }), part(cyl(0.24, 0.28, 0.05, 14), 0x5a5666, 'soft', { p: [0, 0.03, 0] })]);
  const R = rng(seed), list = [];
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU + 0.35, d = r + 0.42, x = Math.sin(a) * d, z = Math.cos(a) * d;
    g.add(part(lathe([[0, 0.02], [0.2, 0], [0.16, 0.05], [0.145, 0.38], [0.18, 0.42], [0, 0.44]], 14), stool, 'gloss', { p: [x, 0, z] }));
    list.push({ type: FOLK[(seed + i * 3) % FOLK.length], seed: seed + i * 2, x, z, seat: 0.46, ry: a + PI });
  }
  g.add(folk(list, 1.22));
  const plates = big ? 6 : 3;
  for (let i = 0; i < plates; i++) {
    const a = i * 2.4 + seed, d = i && r * 0.6, x = Math.cos(a) * d, z = Math.sin(a) * d, s = big ? 0.17 : 0.14;
    g.add(part(lathe([[0, 0], [s * 0.6, 0], [s, 0.035], [s * 0.9, 0.045], [0, 0.02]], 18), 0xfffdf4, 'gloss', { p: [x, h + 0.045, z] }), part(blob(s * 0.68, { squash: 0.5, amp: 0.25, seed: seed + i, ws: 10, hs: 7 }), [0xd98a3a, 0xf0b040, 0x5fae4a, 0xe86a3a, 0xc26a2a][Math.floor(R() * 5)], 'gloss', { p: [x, h + 0.075, z] }));
  }
  if (umbrella) {
    g.add(part(cyl(0.035, 0.035, 2.3, 8), 0xf4eee0, 'soft', { p: [0, 1.2, 0] }));
    const c = new THREE.Color(umbrella), w = new THREE.Color(0xfff6e4), geo = new THREE.ConeGeometry(1.25, 0.55, 40, 1, true).toNonIndexed(), pos = geo.attributes.position, col = [];
    geo.computeVertexNormals();
    for (let i = 0; i < pos.count; i += 3) { const mx = pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2), mz = pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2), s = Math.floor(((Math.atan2(mz, mx) + PI) / TAU) * 10) % 2 ? c : w; for (let j = 0; j < 3; j++) col.push(s.r, s.g, s.b); }
    geo.deleteAttribute('uv'); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.add(part(geo, null, 'soft', { p: [0, 2.4, 0] }), part(sph(0.07, 10, 8), 0xffc832, 'gloss', { p: [0, 2.72, 0] }));
  }
  return g;
}

/** A night-market stall: a striped canopy on four poles, a counter with goods, somebody behind it. Front toward +z. */
export function booth({ a = 0xe5342b, b = 0xfff4e0, goods = 'fruit', seed = 1, w = 2.3, name = null }) {
  const R = rng(seed), g = group([]), H = 2.15, d = 1.35;
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(pole(x * w / 2, z * d / 2, z > 0 ? H : H + 0.35, 0xd9d4dc, 0.035));
  const n = 9, tilt = Math.atan2(0.4, d + 0.5);
  for (let i = 0; i < n; i++) { const c = i % 2 ? b : a, x = (-0.5 + (i + 0.5) / n) * (w + 0.3), sw = (w + 0.3) / n; g.add(part(rbox(sw, 0.06, d + 0.75, 0.01, 1), c, 'matte', { p: [x, H + 0.24, 0.12], r: [tilt, 0, 0] }), part(cyl(sw / 2, sw / 2, 0.05, 14), c, 'matte', { p: [x, H - 0.02, 0.12 + (d + 0.75) / 2 * Math.cos(tilt)], r: [PI / 2, 0, 0] })); }
  g.add(part(rbox(w, 0.8, 0.75, 0.05, 1), 0xc98a50, 'soft', { p: [0, 0.4, 0.25] }), part(rbox(w + 0.06, 0.07, 0.85, 0.02, 1), 0xf4ead2, 'soft', { p: [0, 0.83, 0.25] }));
  for (let i = 0; i < 7; i++) g.add(part(rbox(w / 7 - 0.03, 0.55, 0.03, 0.01, 1), i % 2 ? b : a, 'soft', { p: [(-0.5 + (i + 0.5) / 7) * w, 0.42, 0.64] }));
  if (name) { const t = label([...name].join(' '), 0.34, { px: 96, color: '#a3271f', stroke: '#a3271f', strokeW: 0.05 }); g.add(part(rbox(1.5, 0.42, 0.05, 0.03, 1), 0xffe9a8, 'glow', { p: [0, H - 0.35, 0.78], r: [-0.25, 0, 0] }), place(t, { p: [0, H - 0.345, 0.815], r: [-0.25, 0, 0] })); }
  const top = 0.88;
  if (goods === 'fruit') for (let i = 0; i < 4; i++) {
    const c = [0xff9a2e, 0xe23b4e, 0xffd23e, 0x7cc04a][i], x = (-0.5 + (i + 0.5) / 4) * (w - 0.1);
    g.add(part(rbox(w / 4 - 0.08, 0.1, 0.66, 0.02, 1), 0xb87a42, 'soft', { p: [x, top, 0.25] }));
    for (let j = 0; j < 12; j++) g.add(part(sph(0.09, 12, 9), mix(c, 0xffffff, R() * 0.12), 'gloss', { p: [x + ((j % 3) - 1) * 0.15, top + 0.1 + (j > 8 ? 0.11 : 0), 0.02 + Math.floor(j / 3) % 4 * 0.16] }));
  }
  if (goods === 'drinks') for (let i = 0; i < 7; i++) {
    const c = [0xff8a3a, 0xf04a6a, 0xffd23e, 0x5fc46a, 0x8a4a26, 0xf7a8c4, 0x6ad0d8][i], x = (-0.5 + (i + 0.5) / 7) * (w - 0.1);
    g.add(part(cyl(0.12, 0.12, 0.42, 16), c, 'gloss', { p: [x, top + 0.22, 0.12] }), part(cyl(0.13, 0.13, 0.05, 16), 0xf4f0ea, 'gloss', { p: [x, top + 0.45, 0.12] }), part(cyl(0.06, 0.045, 0.2, 12), lighten(c, 0.25), 'gloss', { p: [x, top + 0.1, 0.48] }));
  }
  if (goods === 'satay') {
    g.add(part(rbox(1.5, 0.14, 0.42, 0.03, 1), 0x3a363c, 'iron', { p: [0, top + 0.06, 0.3] }), part(rbox(1.36, 0.05, 0.3, 0.02, 1), 0xff7a2a, 'glow', { p: [0, top + 0.12, 0.3] }));
    for (let i = 0; i < 13; i++) g.add(part(cyl(0.012, 0.012, 0.7, 5), 0xe6c48a, 'soft', { p: [-0.62 + i * 0.104, top + 0.19, 0.36], r: [PI / 2, 0, 0] }), part(rbox(0.06, 0.055, 0.32, 0.02, 1), i % 3 ? 0xb8602a : 0xd98a3a, 'gloss', { p: [-0.62 + i * 0.104, top + 0.2, 0.26] }));
  }
  if (goods === 'buns') for (let i = 0; i < 3; i++) for (let k = 0; k < 3 - (i === 1 ? 0 : 1); k++) {
    const x = (i - 1) * 0.62; g.add(part(cyl(0.27, 0.27, 0.17, 24), 0xd9ac72, 'soft', { p: [x, top + 0.09 + k * 0.18, 0.25] }), part(cyl(0.285, 0.285, 0.035, 24), 0xb5813f, 'soft', { p: [x, top + 0.15 + k * 0.18, 0.25] }));
    if (k === (i === 1 ? 2 : 1)) for (let j = 0; j < 4; j++) g.add(part(blob(0.1, { squash: 0.75, amp: 0.06, seed: j + 1, ws: 10, hs: 8 }), 0xfffaf0, 'soft', { p: [x + Math.cos(j * 1.57) * 0.12, top + 0.21 + k * 0.18, 0.25 + Math.sin(j * 1.57) * 0.12] }));
  }
  if (goods === 'toys') for (let i = 0; i < 9; i++) g.add(part(sph(0.17, 14, 11), [0xff5a7a, 0xffc832, 0x5ab8f0, 0x7cd06a, 0xb48af0][i % 5], 'gloss', { p: [-0.9 + i * 0.225, top + 0.5 + (i % 3) * 0.2, 0.2 - (i % 2) * 0.16] }), part(cyl(0.006, 0.006, 0.6, 4), 0xffffff, 'soft', { p: [-0.9 + i * 0.225, top + 0.18 + (i % 3) * 0.1, 0.2 - (i % 2) * 0.16] }));
  g.add(folk([{ type: ['auntie', 'uncle', 'grandma'][seed % 3], seed: seed + 3, x: 0.25, z: -0.42, ry: 0.1 }], 1.22));
  const bulb = bulbs(0.075, 0.5, WARM); for (let i = 0; i < 4; i++) g.add(at(bulb(0), -w / 2 + 0.3 + i * (w - 0.6) / 3, H - 0.02, 0.62));
  return g;
}
const boat = (c = 0x2f8fd0) => { // a small wooden fishing boat, its bow toward +z
  const g = group([]), hull = new THREE.SphereGeometry(1, 26, 12, 0, TAU, PI / 2, PI / 2); hull.deleteAttribute('uv'); hull.scale(0.62, 0.55, 1.75);
  g.add(part(hull, c, 'gloss', { p: [0, 0.5, 0] }), part(cyl(1, 1, 0.05, 30), 0xe2b27a, 'soft', { p: [0, 0.44, 0], s: [0.56, 1, 1.66] })); const rim = new THREE.TorusGeometry(1, 0.05, 8, 40); rim.deleteAttribute('uv'); rim.rotateX(PI / 2); rim.scale(0.62, 1, 1.75); g.add(part(rim, 0xfff2d8, 'soft', { p: [0, 0.5, 0] }));
  g.add(part(rbox(0.8, 0.62, 0.9, 0.06, 1), 0xfff4dc, 'soft', { p: [0, 0.8, -0.55] }), part(rbox(0.96, 0.08, 1.1, 0.03, 1), 0xe5452f, 'soft', { p: [0, 1.14, -0.55] }), part(rbox(0.6, 0.26, 0.04, 0.02, 1), 0x4a86b8, 'gloss', { p: [0, 0.9, -0.09] }));
  for (const s of [-1, 1]) for (const z of [-0.4, 0.45]) g.add(part(cyl(0.13, 0.13, 0.12, 14), 0x2a2630, 'soft', { p: [s * 0.6, 0.36, z], r: [0, 0, PI / 2] }));
  g.add(part(rbox(0.5, 0.2, 0.36, 0.03, 1), 0x57b0e0, 'soft', { p: [0.02, 0.56, 0.55] }), part(sph(0.12, 10, 8), 0xff8a3a, 'gloss', { p: [-0.3, 0.56, 0.9] }));
  return g;
};
function jetty(l = 3, w = 1.1) { // planks out over the water, away from the road along +x
  const g = group([]); for (let i = 0; i < l / 0.24; i++) g.add(part(rbox(0.21, 0.07, w, 0.015, 1), i % 3 ? 0xb9814c : 0xa66f3e, 'soft', { p: [0.12 + i * 0.24, 0.24, 0] }));
  for (let x = 0.4; x < l; x += 0.95) for (const s of [-1, 1]) g.add(part(cyl(0.07, 0.08, 1.0, 9), 0x7d5230, 'soft', { p: [x, 0.35, s * w / 2] }));
  return g;
}
function tank(w = 1.7) { // a row of glass tanks with fish
  const g = group([part(rbox(w + 0.1, 0.6, 0.7, 0.04, 1), 0x8d93a4, 'soft', { p: [0, 0.3, 0] }), part(rbox(w, 0.6, 0.58, 0.02, 1), 0x7fd4ea, 'glow', { p: [0, 0.92, 0] }), part(rbox(w + 0.06, 0.06, 0.66, 0.02, 1), 0xf0f4f6, 'soft', { p: [0, 1.25, 0] })]);
  for (let i = 0; i < 6; i++) { const f = blob(0.1, { squash: 0.7, amp: 0.05, seed: i, ws: 10, hs: 8 }); f.scale(1.5, 1, 0.5); g.add(part(f, [0xff7a3a, 0xf4f0e4, 0xffb43a][i % 3], 'gloss', { p: [-w / 2 + 0.2 + i * (w - 0.4) / 5, 0.8 + (i % 3) * 0.15, 0.31], r: [0, i % 2 ? PI : 0, 0.2] })); }
  return g;
}
const crate = (c, s = 1) => group([part(rbox(0.6 * s, 0.36 * s, 0.42 * s, 0.03, 1), c, 'soft', { p: [0, 0.18 * s, 0] }), part(rbox(0.5 * s, 0.04, 0.32 * s, 0.01, 1), darken(c, 0.3), 'soft', { p: [0, 0.355 * s, 0] })]);
const LOOKS = [
  { wall: 0xf7b79a, shutter: 0x2f8f86, board: 0xa3271f, ink: '#ffd96a', name: '同安药行', lit: [0], windows: 2 },
  { wall: 0xa9dcc0, shutter: 0xb5542f, board: 0x1f3f7a, ink: '#fff0d0', name: '美丽理发', lit: [1, 2], windows: 3, awn: 0x3f9a86 },
  { wall: 0xf6d98a, shutter: 0x2f6f9e, board: 0xc8402c, ink: '#fff0c0', name: '新光洋服', lit: [1], windows: 2, flowers: true },
  { wall: 0xc7b6ea, shutter: 0x3f7d4f, board: 0x1c5a46, ink: '#ffd96a', name: '顺发杂货', lit: [0, 1], windows: 3, awn: 0xe0603f },
  { wall: 0x9cc8ea, shutter: 0xa8433c, board: 0xe8a62c, ink: '#a3271f', name: '布庄', lit: [0], windows: 2, flowers: true },
  { wall: 0xf3a8b4, shutter: 0x5a5aa8, board: 0x7a2a4c, ink: '#ffe0b0', name: '钟表', lit: [2], windows: 3 },
];
const shop = (k, up = 2.3, more = {}) => house({ ...LOOKS[k], up, endL: true, endR: true, ...more }, k + 2);

/** Little coloured lights in a tree. */
function sparkle(h, r, n = 20) { const g = group([]); for (let i = 0; i < n; i++) { const a = i * 2.4, u = i / (n - 1), d = r * 1.3 * Math.sqrt(1 - (u * 0.92) ** 2), o = spark(i); o.scale.setScalar(0.72); o.position.set(Math.cos(a) * d * 0.88, h * 0.94 + u * 0.95, Math.abs(Math.sin(a)) * d * 0.8 + 0.62); g.add(o); } return g; }

/* ----------------------------------------------------------------- streets */
/** Everything that stands in a street. `L(k)` / `R(k)`: the free places left (stops 0, 2) and right (stops 1, 3) of the road. */
const FILL = {
  hawker({ put, wireAcross, lamp }) {
    // 0 left: two stalls of the night market
    put(booth({ a: 0x2f9b7a, goods: 'fruit', seed: 2, name: '水果' }), -3.1, 1.7, 0.4); put(booth({ a: 0xf0a020, goods: 'satay', seed: 4, name: '沙爹' }), -3.0, -1.6, 0.35, 1);
    put(folk([{ type: 'student', seed: 2, x: 0, z: 0, ry: -2.4 }, { type: 'kid', seed: 4, x: 0.62, z: 0.25, ry: -2.7 }], 1.25), -1.75, 2.75); put(folk([{ type: 'office', seed: 3, x: 0, z: 0, ry: -2.5 }], 1.25), -1.55, -0.35); put(pot(3, 0xd8583a, 1.2), -1.2, 0.8);
    // 1 right: a house, its neighbours' tables
    put(shop(3, 2.1), 3.5, -D + 2.0, -0.42, 0.9); put(table({ top: 0xf4c23a, n: 3, seed: 3 }), 1.0, -D + 1.75, 0, 1); put(bike(0xe23b2e), 1.6, -D - 1.0, 0.5, 1.2); put(bike(0x2f6fd6), 1.35, -D - 1.75, 0.5, 1.2);
    // 2 left: supper under umbrellas, a palm
    put(table({ top: 0xe8463a, n: 4, seed: 5, umbrella: 0xe5342b, turn: 0.5 }), -2.9, -2 * D + 2.0); put(table({ top: 0x3f9fd8, n: 3, seed: 8, umbrella: 0x2f9b7a, turn: 1.2 }), -1.55, -2 * D - 0.1); put(palm(4, 4.4), -3.8, -2 * D - 2.2, 0, 0.95); put(crate(0xe5452f), -3.6, -2 * D + 0.1, 0.3); put(crate(0x2f8fd0), -3.55, -2 * D - 0.5, -0.2);
    // 3 right: a tree full of lights, balloons, a bench with people
    put(rainTree(5, 3.9, 1.9), 3.3, -3 * D - 0.9); put(sparkle(3.9, 1.7), 3.3, -3 * D - 0.9); put(booth({ a: 0xe86aa0, goods: 'toys', seed: 6, w: 2.0, name: '玩具' }), 3.0, -3 * D + 1.9, -0.35); put(folk([{ type: 'kid', seed: 7, x: 0, z: 0, ry: 2.2, wave: true }, { type: 'grandma', seed: 5, x: 0.7, z: 0.1, ry: 2.6 }], 1.25), 1.15, -3 * D + 2.6); put(bush(3, 1.1, 0xff7aa0), 1.2, -3 * D + 0.1); put(pot(5, C.ceramicBlue, 1.2), 4.2, -3 * D + 3.1);
    for (const [i, n, k] of [[0, 9, 0], [1, 5, 1], [2, 9, 0], [3, 5, 1]]) wireAcross(-i * D - D / 2, n, k ? lamps(1.15, 0.6) : spark);
    for (const [x, z] of [[-3, 2.6], [-3, -0.7], [2.9, -D + 3.0], [-2.4, -2 * D + 1], [2.9, -3 * D + 2.9], [3.2, -3 * D]]) lamp(x, 2.0, z);
  },
  kopitiam({ put, wireAcross, lamp }) {
    put(shop(0, 2.2), -3.55, 1.9, 0.42, 0.9); put(table({ top: 0xe9dcc2, n: 3, seed: 2, stool: 0x9a5a30 }), -1.05, 1.5); put(pot(2, C.ceramicBlue, 1.3), -1.9, 3.1); put(pot(7, 0xd8583a, 1.15), -1.45, 3.45); put(bike(0x3f9a86), -1.35, -1.2, 2.7, 1.2);
    put(shop(2, 2.35), 3.6, -D + 1.9, -0.42, 0.9); put(folk([{ type: 'uncle', seed: 4, x: 0, z: 0, ry: 2.6 }, { type: 'student', seed: 6, x: 0.7, z: 0.35, ry: 2.3 }], 1.25), 1.3, -D + 2.8); put(bush(5, 1.0, 0xffd24a), 1.35, -D - 0.6); put(pot(4, 0x2f9b7a, 1.25), 1.75, -D + 0.6);
    put(shop(4, 2.2), -3.55, -2 * D + 1.9, 0.42, 0.9); put(table({ top: 0xe9dcc2, n: 3, seed: 6, stool: 0x9a5a30, umbrella: 0x2f9b7a }), -1.0, -2 * D + 1.2); put(folk([{ type: 'grandma', seed: 3, x: 0, z: 0, ry: -2.5 }], 1.25), -1.55, -2 * D + 2.95); put(crate(0xc98a50), -1.35, -2 * D - 1.5, 0.3);
    put(rainTree(8, 3.9, 2.0), 3.2, -3 * D - 0.7); put(table({ top: 0xe9dcc2, n: 4, seed: 9, stool: 0x9a5a30 }), 2.2, -3 * D + 2.0); put(bush(8, 1.2, 0xff7aa0), 1.0, -3 * D - 0.2); put(bike(0xe8a02c), 3.7, -3 * D + 2.9, 0.4, 1.2); put(bush(4, 1.1), 3.9, -3 * D + 0.8);
    for (const i of [0, 2]) wireAcross(-i * D - D / 2, 6, (j) => { const flag = new THREE.ConeGeometry(0.2, 0.36, 3).toNonIndexed(); flag.deleteAttribute('uv'); flag.computeVertexNormals(); flag.rotateX(PI); flag.scale(1, 1, 0.12); return group([part(flag, [0xe5452f, 0xffc832, 0x2f9b7a, 0x3f8fd0][j % 4], 'matte', { p: [0, -0.2, 0] })]); }, 13);
    for (const [x, z] of [[-3, 2.8], [3, -D + 2.8], [-3, -2 * D + 2.8]]) lamp(x, 1.4, z, 0.5);
  },
  daichow({ put, wireAcross, lamp }) {
    // left: tables under a zinc roof, tanks, palms; right: the sea with a jetty and boats
    const roof = (w, d) => { const g = group([]); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(pole(x * w / 2, z * d / 2, z > 0 ? 2.5 : 3.0, 0x8a5630, 0.07)); for (let i = 0; i < 13; i++) g.add(part(cyl(w / 24, w / 24, d + 0.8, 10), i % 2 ? 0xe5533a : 0xf4ead8, 'soft', { p: [(-0.5 + (i + 0.5) / 13) * (w + 0.4), 2.78, 0], r: [PI / 2 + 0.2, 0, 0] })); return g; };
    put(roof(2.9, 1.7), -3.15, -0.9, 0.3); put(tank(1.9), -3.2, -0.75, 0.3); put(table({ r: 0.72, top: 0xe03a2c, n: 6, seed: 2, big: true, stool: 0xe3352b }), -2.7, 2.0, 0, 1.02); put(folk([{ type: 'uncle', seed: 6, x: 0, z: 0, ry: 0.9 }], 1.25), -1.5, 0.35);
    put(jetty(3.2, 1.15), 1.45, -D + 0.5, 0.0); put(boat(0x2f8fd0), 3.5, -D + 2.4, 1.15, 1.05); put(boat(0x2f9b7a), 3.7, -D - 1.9, 1.9, 0.95); put(folk([{ type: 'tourist', seed: 3, x: 0, z: 0, ry: 0.5, wave: true }, { type: 'kid', seed: 2, x: 0.7, z: 0.1, ry: 0.2 }], 1.25), 2.3, -D + 0.55);
    put(crate(0x57b0e0), 1.5, -D + 1.75, 0.2); put(crate(0xf0a020), 1.35, -D - 0.75, -0.3);
    put(palm(6, 4.6), -4.0, -2 * D - 1.8, 0, 1); put(palm(9, 4.0), -3.2, -2 * D - 2.6, 2, 0.9); put(table({ r: 0.72, top: 0xe03a2c, n: 6, seed: 7, big: true }), -2.95, -2 * D + 2.2, 0, 1.02); put(table({ r: 0.6, top: 0xf4c23a, n: 4, seed: 4, umbrella: 0x2f8fd0 }), -1.5, -2 * D - 0.15); put(bush(4, 1.1, 0xffd24a), -3.7, -2 * D + 0.4);
    put(boat(0xe5533a), 3.2, -3 * D + 2.1, 0.5, 1.1); put(boat(0xf0b030), 3.4, -3 * D - 1.5, 2.2, 0.85); put(pole(1.5, 0, 0.9, 0x7d5230, 0.09), 0, -3 * D + 0.9); put(pole(1.55, 0, 0.9, 0x7d5230, 0.09), 0, -3 * D - 0.7); put(crate(0xe5452f), 1.35, -3 * D + 0.1, 0.4);
    for (const i of [0, 1, 2, 3]) wireAcross(-i * D - D / 2, 8, spark);
    for (const [x, z] of [[-3, 0.6], [-2.8, 2.6], [-2.6, -2 * D + 2.4]]) lamp(x, 2.0, z);
  },
  restaurant({ put, wireAcross, lamp }) {
    put(shop(5, 2.4, { awn: 0xd8362b }), -3.55, 1.9, 0.42, 0.9); put(flowerStand(2), -1.55, 2.9, 0.3, 1.5); put(flowerStand(5), -1.2, 1.9, 0.3, 1.5); put(folk([{ type: 'office', seed: 4, x: 0, z: 0, ry: 0.8 }], 1.25), -0.9, 0.55); put(kumquat(3), -1.3, -1.0, 0, 1.35);
    put(lionDance(), 2.6, -D + 1.6, -0.7, 1.15); put(folk([{ type: 'kid', seed: 3, x: 0, z: 0, ry: 1.4, wave: true }, { type: 'auntie', seed: 5, x: 0.1, z: 0.75, ry: 1.9 }, { type: 'uncle', seed: 7, x: 2.3, z: -1.7, ry: -0.5 }], 1.25), 1.1, -D + 2.4); put(rainTree(3, 3.6, 1.7), 3.7, -D - 1.4); put(sparkle(3.6, 1.5), 3.7, -D - 1.4); put(kumquat(6), 1.2, -D - 0.5, 0, 1.35);
    put(shop(0, 2.4, { awn: 0xe8a62c }), -3.55, -2 * D + 1.9, 0.42, 0.9); put(table({ r: 0.7, top: 0xc9271e, n: 5, seed: 3, big: true, stool: 0xf2b632 }), -1.0, -2 * D + 1.2, 0, 1); put(flowerStand(8), -1.75, -2 * D + 3.1, 0.3, 1.5);
    put(car(0xc42a1f), 3.5, -3 * D + 2.0, -0.7, 1.05); put(car(0xf4efe4), 3.4, -3 * D - 1.4, -0.5, 1.05); put(folk([{ type: 'grandma', seed: 6, x: 0, z: 0, ry: -0.9 }, { type: 'office', seed: 8, x: -0.65, z: 0.2, ry: -0.7 }], 1.25), 2.0, -3 * D + 0.6); put(bush(6, 1.15, 0xff5a40), 1.15, -3 * D - 0.4); put(kumquat(9), 1.5, -3 * D + 2.9, 0, 1.35);
    for (const i of [0, 1, 2, 3]) wireAcross(-i * D - D / 2, i % 2 ? 6 : 5, i % 2 ? spark : lamps(1.3, 0.7));
    for (const [x, z] of [[-3, 2.8], [2.6, -D + 2.2], [-3, -2 * D + 2.8], [-1.0, -2 * D + 1.6], [2.4, -3 * D + 1]]) lamp(x, 2.0, z);
  },
};
export function street(kind) {
  const g = group([], null, 'street'), lights = [];
  const put = (o, x, z, ry = 0, s = 1) => { g.add(at(group([o]), x, 0, z, ry, s)); };
  const wireAcross = (z, n, hang, count = n + 3) => { const y = 3.5, zz = z + D * 0.5 - 1.05 * D * 0.86 + 0.0, e = 4.35; for (const s of [-1, 1]) g.add(pole(s * e, zz, y + 0.1, 0x5a4a66, 0.055)); g.add(wire([-e, y, zz], [e, y, zz], 0.34, count, hang)); lights.push([0xffb060, 0.5, 6, 0, 2.7, zz + 0.3]); };
  FILL[kind]({ put, wireAcross, lamp: (x, y, z, k = 1) => lights.push([0xffb060, k, 6, x, y, z]) });
  return { object: g, lamps: lights };
}

/* ------------------------------------------------------------------ ground */
const FLOOR = {
  hawker: { land: ['#b0989a', '#c2aaa6', '#a0888e'], tile: 0.62, edge: '#ffe4ba', kerb: '#7a6680', lane: '#6e6488', lane2: '#7f7498', line: '#ffca5a', grass: ['#5f9a4a', '#87b958'] },
  kopitiam: { land: ['#e0b98a', '#efcfa2', '#d2a676'], tile: 0.7, edge: '#fff2d4', kerb: '#b98a64', lane: '#b9a79c', lane2: '#cabbae', line: '#fff6e0', grass: ['#7cb552', '#a6cf68'] },
  daichow: { land: ['#e8c590', '#f2d6a4', '#d9b27a'], tile: 0, edge: '#fff0d0', kerb: '#a87a50', lane: '#c39a6e', lane2: '#d2ab80', line: '#fff2d0', grass: ['#7cb552', '#a6cf68'], sea: ['#2f9fc4', '#56c6d8', '#fff8e8'] },
  restaurant: { land: ['#ecd3bd', '#f7e4d0', '#dcbfa8'], tile: 0.8, edge: '#f6cf6a', kerb: '#8a3a34', lane: '#b8322a', lane2: '#cc443a', line: '#ffd65a', grass: ['#5f9a4a', '#87b958'] },
};
/** The painted floor, one piece long: a canvas whose top is z = -(P - D/2), its foot z = D/2. */
export function ground(kind) {
  const F = FLOOR[kind], cv = document.createElement('canvas'), top = -(P - D / 2); cv.width = (X1 - X0) * K; cv.height = Math.round(P * K);
  const x = cv.getContext('2d'), R = rng(kind.length * 3); x.scale(K, cv.height / P); x.translate(-X0, -top);
  const every = (f) => { for (const o of [-P, 0, P]) { x.save(); x.translate(0, o); f(); x.restore(); } };
  x.fillStyle = F.land[0]; x.fillRect(X0, top, X1 - X0, P);
  if (F.tile) {
    const nz = Math.round(P / F.tile), dz = P / nz, nx = Math.ceil((X1 - X0) / F.tile);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { x.globalAlpha = 0.25 + R() * 0.3; x.fillStyle = R() > 0.5 ? F.land[1] : F.land[2]; x.fillRect(X0 + i * F.tile + 0.02, top + j * dz + 0.02, F.tile - 0.04, dz - 0.04); }
  } else for (let i = 0; i < 260; i++) { const px = X0 + R() * 16, pz = top + R() * P, r = 0.2 + R() * 0.8, c = R() > 0.5 ? F.land[1] : F.land[2]; every(() => { x.globalAlpha = 0.28; x.fillStyle = c; x.beginPath(); x.ellipse(px, pz, r, r * 0.7, 0, 0, 7); x.fill(); }); }
  x.globalAlpha = 1;
  // a green verge along the outer edges
  for (const side of F.sea ? [-1] : [-1, 1]) for (const [off, c] of [[4.02, darkCss(F.grass[0])], [4.08, F.grass[0]], [4.32, F.grass[1]]]) {
    x.fillStyle = c; x.beginPath(); x.moveTo(side * 9, D); for (let z = D; z >= top - D; z -= 0.1) x.lineTo(side * (off + 0.16 * Math.sin(z * TAU * 5 / P + side) + 0.07 * Math.sin(z * TAU * 17 / P)), z); x.lineTo(side * 9, top - D); x.closePath(); x.fill();
  }
  const line = (dx) => { x.beginPath(); for (let z = D; z >= top - D; z -= 0.12) x[z === D ? 'moveTo' : 'lineTo'](roadX(z) + dx, z); }, stroke = (w, c, a = 1, dash = [], dx = 0) => { x.globalAlpha = a; x.lineWidth = w; x.strokeStyle = c; x.setLineDash(dash); line(dx); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; };
  if (F.sea) { // right of the road: a quay, foam, and the water
    const shore = (dx, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(X1, D); for (let z = D; z >= top - D; z -= 0.1) x.lineTo(roadX(z) + dx + 0.09 * Math.sin(z * TAU * 9 / P), z); x.lineTo(X1, top - D); x.closePath(); x.fill(); };
    shore(1.62, '#c79a66'); shore(1.72, F.sea[2]); shore(1.86, F.sea[1]); shore(2.25, F.sea[0]);
    for (let i = 0; i < 70; i++) { const pz = top + R() * P, px = roadX(pz) + 2.3 + R() * 5, w = 0.18 + R() * 0.35; every(() => { x.globalAlpha = 0.5; x.strokeStyle = '#d8f6f8'; x.lineWidth = 0.045; x.beginPath(); x.moveTo(px - w, pz); x.quadraticCurveTo(px, pz - 0.12, px + w, pz); x.stroke(); }); } x.globalAlpha = 1;
  }
  x.lineJoin = 'round'; stroke(LANE + 0.52, F.kerb, 0.55); stroke(LANE + 0.42, F.edge); stroke(LANE + 0.42, darkCss(F.edge), 0.35, [0.05, 0.45]); stroke(LANE + 0.06, F.kerb); stroke(LANE, F.lane); stroke(LANE * 0.62, F.lane2, 0.75);
  for (const s of [-1, 1]) stroke(0.055, F.line, 0.95, [], s * (LANE / 2 - 0.16));
  for (let i = 0; i < 260; i++) { const pz = top + R() * P, px = roadX(pz) + (R() - 0.5) * LANE * 0.9, r = 0.03 + R() * 0.05; x.globalAlpha = 0.16; x.fillStyle = R() > 0.5 ? '#ffffff' : '#2a1a30'; x.beginPath(); x.ellipse(px, pz, r * 2, r, 0, 0, 7); x.fill(); } x.globalAlpha = 1;
  // a paved ring where a stop lies
  for (let i = -1; i <= STOPS; i++) { const z = -i * D, sx = roadX(z); for (const [r, c] of [[1.3, F.kerb], [1.24, F.edge], [1.06, F.lane2], [0.98, F.lane]]) { x.fillStyle = c; x.beginPath(); x.arc(sx, z, r, 0, 7); x.fill(); } }
  return cv;
}
const darkCss = (c) => css(darken(new THREE.Color(c).getHex(), 0.35));
