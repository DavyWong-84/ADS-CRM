// The four shops of 一锅端 as toy buildings on their lots, in the states of the home page:
//   empty  a fenced plot that waits      site   the shop half built, behind bamboo
//   open   it trades                     grand  the same, richer
// lot(id, state) -> { object, floor, pools, lamps, ao } in the lot's own metres: the origin is the
// middle of the lot, the shop looks toward +z.
//   pools: light on the ground [x, z, radius, colour, strength]
//   lamps: real lights [colour, strength, reach, x, y, z]      ao: footprints [x, z, w, d, strength]
import { THREE, C, TAU, rng, lerp, part, group, place, bake, glow, box, rbox, cyl, cone, sph, torus, lathe, sweep, blob, paintFn, paintGrad, mix, lighten } from '../../src/art/front/shape.js';
import { cart, cooking, ware, gas } from '../../src/art/front/cart.js';
import { shophouse, shopAwning, yardRoof, nameBoard, marbleSet, HOUSE as H } from '../../src/art/front/shop.js';
import { palace, PALACE as B } from '../../src/art/front/palace.js';
import { lantern, flowerStand, kumquat, lionDance, ropeStands } from '../../src/art/front/festive.js';
import { leaner } from '../../src/art/front/decor.js';
import { feast, marbleTables } from '../../src/art/front/feast.js';
import { signOnCart } from '../../src/art/front/hawker.js';
import { at, stand } from '../../src/art/front/placing.js';
import { LOTS } from './plan.js';
import { DUSK } from './houses.js';
import { bulbs, wire, folk, bush, pot, bike, pole } from './things.js';

const PI = Math.PI, T = { ...DUSK, tone: (c, k) => mix(c, 0x3a2a66, k * 0.22) }, FIRE = 0xffa050, WARM = 0xffc07a;
const tilt = (o, x, y, z, a = -0.3) => { o.rotation.x = a; o.position.set(x, y, z); return group([o]); }; // leaning back, to be read from up here
const scaled = (o, s, x = 0, y = 0, z = 0, ry = 0) => { o.scale.set(...(Array.isArray(s) ? s : [s, s, s])); o.rotation.y = ry; o.position.set(x, y, z); return group([o]); };
// Steam that curls up from a pan: puffs of cotton, denser below.
let puff = null;
function cotton() {
  if (puff) return puff;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  for (const [a, b, r] of [[64, 66, 44], [42, 72, 28], [86, 74, 28], [54, 46, 30], [78, 48, 28]]) { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.55, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  puff = new THREE.CanvasTexture(cv); puff.colorSpace = THREE.SRGBColorSpace; return puff;
}
const steam = (x, y, z, s = 1) => group([[0, 0, 0.6, 1], [0.2, 0.42, 0.75, 1], [-0.04, 0.9, 0.9, 1], [0.24, 1.42, 1.05, 0.9], [0.06, 2.0, 1.2, 0.66], [0.32, 2.65, 1.3, 0.4]].map(([a, b, w, o]) => {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cotton(), color: 0xfff2e6, opacity: o, transparent: true, depthWrite: false, toneMapped: false, fog: false })); m.scale.setScalar(w * s); m.position.set(x + a * s, y + b * s, z); m.renderOrder = 6; m.userData.noBake = true; return m;
}));
const cookOn = (x, y, z, woks, s) => { const f = cooking({ woks }), g = group([...f.fires, f.tossed]); return scaled(g, s, x, y, z); };

/* ------------------------------------------------------------ building site */

const plank = (w, x, y, z, ry = 0, d = 0.5) => part(rbox(w, 0.07, d, 0.01, 1), 0xd9a566, 'matte', { p: [x, y, z], r: [0, ry, 0] });
/** Bamboo round a box w x h x d whose middle front stands at the origin. nets: [side, from, to, y0, y1, colour]. */
function scaffold(w, h, d, { lift = 1.7, step = 1.55, nets = [], sides = 'fblr' } = {}) {
  const g = group([], null, 'scaffold'), R = rng(9), bam = () => mix(0xd9b05a, 0xb98a3c, R()), r = 0.062, n = Math.round(w / step), m = Math.round(d / step), k = Math.ceil(h / lift);
  const wall = (len, count, far) => {
    const o = group([]);
    for (let i = 0; i <= count; i++) o.add(part(cyl(r, r * 1.15, h + 0.5 + R() * 0.5, 7), bam(), 'soft', { p: [(i / count - 0.5) * len, (h + 0.6) / 2, 0], r: [0, 0, (R() - 0.5) * 0.02] }));
    for (let j = 1; j <= k; j++) o.add(part(cyl(r * 0.9, r * 0.9, len + 0.6, 7), bam(), 'soft', { p: [0, Math.min(h, j * lift), 0.08], r: [0, 0, PI / 2 + (R() - 0.5) * 0.015] }));
    if (!far) for (let i = 0; i < count; i += 2) { const a = Math.atan2(lift * k * 0.9, len / count * 1); o.add(part(cyl(r * 0.8, r * 0.8, Math.hypot(len / count, h * 0.9), 6), bam(), 'soft', { p: [((i + 0.5) / count - 0.5) * len, h * 0.48, 0.14], r: [0, 0, (i % 4 ? 1 : -1) * (PI / 2 - a)] })); }
    return o;
  };
  const make = { f: () => at(wall(w, n), 0, 0, 0), b: () => at(wall(w, n, true), 0, 0, -d), l: () => at(wall(d, m), -w / 2, 0, -d / 2, -PI / 2), r: () => at(wall(d, m), w / 2, 0, -d / 2, PI / 2) };
  for (const s of sides) g.add(make[s]());
  for (let j = 1; j < k; j++) g.add(plank(w * 0.96, 0, j * lift + 0.08, -0.26));
  for (const [side, a, b, y0, y1, color] of nets) {
    const len = side === 'f' ? w : d, W = (b - a) * len, geo = new THREE.PlaneGeometry(W, y1 - y0, 14, 6), P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) P.setZ(i, 0.09 * Math.sin(P.getX(i) * 2.6) * (0.4 - P.getY(i) / (y1 - y0)) + 0.05);
    geo.computeVertexNormals();
    const net = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.86 })), u = ((a + b) / 2 - 0.5) * len; net.userData.noBake = true;
    g.add(side === 'f' ? place(net, { p: [u, (y0 + y1) / 2, 0.2] }) : place(net, { p: [(side === 'l' ? -1 : 1) * (w / 2 + 0.2), (y0 + y1) / 2, -d / 2 - u * (side === 'l' ? -1 : 1)], r: [0, side === 'l' ? -PI / 2 : PI / 2, 0] }));
  }
  return g;
}
/** A neon sign as it has to be from here: a dark board, less haze, so that the letters stand out. */
function neon(o, board = 0.4, haze = 0.3) {
  o.traverse((m) => {
    if (!m.isMesh && !m.isSprite) return;
    if (m.material.blending === THREE.AdditiveBlending) { m.material = m.material.clone(); m.material.opacity *= haze; return; }
    const kind = m.material.userData.kitKind, a = m.geometry.attributes.color; if (!kind || kind === 'glow' || !a) return;
    for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * board, a.getY(i) * board, a.getZ(i) * board);
  });
  return o;
}
/** Grey plaster and dead lamps: a finished model as it looks before it opens. */
function raw(o, k = 0.5, tint = 0xb9a59c) {
  const c = new THREE.Color(), t = new THREE.Color(tint);
  o.traverse((m) => {
    if (m.isSprite) { m.visible = false; return; }
    if (!m.isMesh) return;
    if (m.material.userData.kitKind && m.geometry.attributes.color) {
      const a = m.geometry.attributes.color, g = m.material.userData.kitKind === 'glow';
      for (let i = 0; i < a.count; i++) { c.fromBufferAttribute(a, i); if (g) c.multiplyScalar(0.3); c.lerp(t, g ? 0.12 : k); a.setXYZ(i, c.r, c.g, c.b); }
      if (g) { const p = part(box(0.01, 0.01, 0.01), 0, 'soft'); m.material = p.material; }
    }
  });
  return o;
}
function tarp(w, d, color, band) { // a sheet of canvas thrown over something, its edges hanging
  const g = new THREE.PlaneGeometry(w, d, 18, 12).rotateX(-PI / 2).deleteAttribute('uv'), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) / w * 2, z = P.getZ(i) / d * 2, e = Math.max(Math.abs(x), Math.abs(z)); P.setY(i, 0.12 * Math.cos(x * 2.2) * Math.cos(z * 2) - (e > 0.72 ? (e - 0.72) * 2.4 : 0) + 0.05 * Math.sin(x * 9 + z * 5)); }
  const flat = g.toNonIndexed(); flat.computeVertexNormals();
  const a = new THREE.Color(color), b = new THREE.Color(band);
  return part(paintFn(flat, (x) => (Math.floor((x / w + 0.5) * 9) % 2 ? a : b)), null, 'soft');
}
const sandHeap = (s = 1) => part(blob(0.8 * s, { squash: 0.62, amp: 0.1, seed: 5, ws: 18, hs: 12 }), 0xe2ba7c, 'matte', { p: [0, 0.05, 0] });
const bricks = () => { const g = group([]), R = rng(4); for (let y = 0; y < 4; y++) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if (y < 3 || i < 2) g.add(part(box(0.27, 0.13, 0.42), mix(0xc4603e, 0xe08a5a, R()), 'matte', { p: [(i - 1.5) * 0.29, 0.075 + y * 0.145, (j - 0.5) * 0.45] })); return g; };
const barrier = () => { const g = group([]); for (const s of [-1, 1]) g.add(part(rbox(0.08, 0.95, 0.3, 0.02, 1), 0x6a6470, 'soft', { p: [s * 0.7, 0.46, 0] })); for (const y of [0.5, 0.8]) for (let i = 0; i < 8; i++) g.add(part(box(0.2, 0.19, 0.06), i % 2 ? 0xfff2dc : 0xf2673a, 'soft', { p: [(i - 3.5) * 0.2, y, 0.02] })); return g; };
const cone3 = () => group([part(cone(0.18, 0.55, 14), 0xff6a2a, 'soft', { p: [0, 0.3, 0] }), part(cyl(0.12, 0.145, 0.1, 14), 0xfff4e0, 'soft', { p: [0, 0.3, 0] }), part(rbox(0.42, 0.05, 0.42, 0.02, 1), 0xe85a20, 'soft', { p: [0, 0.03, 0] })]);
function mixer() { // the little cement mixer
  return group([part(lathe([[0.16, 0.5], [0.44, 0.2], [0.44, -0.1], [0.24, -0.38], [0, -0.42]].reverse(), 18), 0xf2a62c, 'gloss', { p: [0, 0.95, 0], r: [0, 0, -0.75] }), part(rbox(0.8, 0.1, 0.5, 0.02, 1), 0x4a5a78, 'soft', { p: [0, 0.4, 0] }), ...[-0.3, 0.3].map((x) => part(rbox(0.08, 0.8, 0.5, 0.02, 1), 0x4a5a78, 'soft', { p: [x, 0.45, 0], r: [0, 0, x * 0.5] })), ...[-0.3, 0.3].map((z) => part(cyl(0.2, 0.2, 0.1, 14), 0x2a2630, 'soft', { p: [-0.36, 0.2, z], r: [PI / 2, 0, 0] }))]);
}
/** People of the site wear a yellow helmet. */
function builders(list, s = 1.3) {
  const g = group([]), b = new THREE.Box3();
  for (const w of list) { const one = folk([w], s), h = b.setFromObject(one).max.y - 0.2 * s; g.add(one, part(sph(0.27 * s, 16, 10), 0xffc21f, 'gloss', { p: [w.x, h, w.z], s: [1, 0.8, 1] }), part(cyl(0.33 * s, 0.33 * s, 0.035, 18), 0xffa800, 'gloss', { p: [w.x, h, w.z + 0.05] })); }
  return g;
}
const workLamp = (x, z, ry = 0) => group([part(cyl(0.03, 0.04, 2.3, 7), 0x4a4658, 'soft', { p: [0, 1.15, 0] }), part(rbox(0.5, 0.3, 0.14, 0.03, 1), 0xfff0c0, 'glow', { p: [0, 2.35, 0.03], r: [0.3, 0, 0] }), glow(0xffdf9a, 2.2, 0.6, { p: [0, 2.35, 0.3] })], { p: [x, 0, z], r: [0, ry, 0] });

/* --------------------------------------------------------------- the fence */

function fence(w, d, gate = 2.2) {
  const g = group([], null, 'fence'), R = rng(3);
  const run = (len, t) => { const o = group([], t); const n = Math.round(len / 0.36); for (let i = 0; i < n; i++) o.add(part(box(0.3, 0.92 + (i % 2) * 0.05 + R() * 0.05, 0.06), mix([0xe0a368, 0xcf8f58][i % 2], 0xf0c890, R() * 0.4), 'matte', { p: [(i + 0.5) / n * len - len / 2, 0.48, 0], r: [0, 0, (R() - 0.5) * 0.05] })); for (const y of [0.28, 0.72]) o.add(part(box(len, 0.08, 0.05), 0xa8703e, 'matte', { p: [0, y, -0.05] })); return o; };
  const X = w / 2 - 0.15, Z = d / 2 - 0.15, side = (w - gate) / 2 - 0.1;
  for (const s of [-1, 1]) g.add(run(side, { p: [s * (gate / 2 + side / 2), 0, Z] }), run(d - 0.3, { p: [s * X, 0, 0], r: [0, s * PI / 2, 0] }));
  g.add(run(w - 0.3, { p: [0, 0, -Z], r: [0, PI, 0] }));
  for (const [x, z] of [[-X, Z], [X, Z], [-X, -Z], [X, -Z], [-gate / 2, Z], [gate / 2, Z]]) g.add(part(rbox(0.16, 1.15, 0.16, 0.03, 1), 0xf0d9b0, 'matte', { p: [x, 0.57, z] }));
  return g;
}
/** A blank board on two posts with a frame of bulbs: this place waits for a shop. */
function board(w, h, y) {
  const g = group([]);
  for (const s of [-1, 1]) g.add(part(cyl(0.07, 0.08, y + h, 8), 0x9a6a3e, 'soft', { p: [s * w * 0.36, (y + h) / 2, -0.08] }));
  g.add(part(rbox(w + 0.16, h + 0.16, 0.1, 0.04, 1), 0xb5342a, 'soft', { p: [0, y + h / 2, 0] }), part(paintGrad(rbox(w, h, 0.1, 0.03, 1), 0xe2bf94, 0xfff0d0), null, 'glow', { p: [0, y + h / 2, 0.02] }));
  for (const s of [-1, 1]) g.add(part(sweep([[s * w * 0.28, y + h, -0.05], [s * w * 0.28, y + h + 0.32, 0.1], [s * w * 0.28, y + h + 0.2, 0.42]], { rx: 0.03, radial: 5, tubular: 8 }), 0x5a4a5a, 'soft'), part(sph(0.1, 9, 7), 0xffe9b0, 'glow', { p: [s * w * 0.28, y + h + 0.14, 0.44] }), glow(0xffc97a, 1.0, 0.5, { p: [s * w * 0.28, y + h + 0.1, 0.5] }));
  return g;
}
function empty(id) {
  const { w, d } = LOTS[id], g = group([fence(w, d)]), k = { hawker: 0, kopitiam: 1, daichow: 2, restaurant: 3 }[id], big = [1.0, 1.15, 1.3, 1.5][k];
  g.add(at(board(2.5 * big, 1.35 * big, 0.95), -0.3, 0, -d / 2 + 1.2));
  g.add(at(sandHeap(1.25), w * 0.24, 0, -d * 0.12), at(sandHeap(0.8), w * 0.24 + 0.95, 0, -d * 0.02), at(bricks(), -w * 0.27, 0, d * 0.06, 0.4, 1.2));
  for (const [x, z, s] of [[-w * 0.36, -d * 0.3, 1.1], [w * 0.36, d * 0.3, 0.9], [-w * 0.33, d * 0.33, 0.8], [w * 0.38, -d * 0.36, 1.2]]) g.add(at(bush(k * 5 + Math.round(x), s), x, 0, z));
  g.add(at(cone3(), 0.9, 0, d * 0.36, 0, 1.1), at(cone3(), -0.75, 0, d * 0.4, 0, 1.1));
  return { object: g, floor: 'sand', pools: [[0, 0, 5.2, 0xffd0a0, 0.18]], lamps: [], ao: [] };
}

/* ------------------------------------------------------------------ hawker */

const CS = 1.62; // the stall is a small thing: it is drawn half as large again as the houses
function hawker(state) {
  const g = group([], null, 'hawker'), { w, d } = LOTS.hawker, c = [-1.15, -0.75];
  if (state === 'site') {
    const o = raw(cart({ roof: false }), 0.25), s = 1.62;
    g.add(scaled(o, s, c[0], 0, c[1]));
    g.add(at(scaffold(5.6, 4.0, 3.6, { lift: 1.9, step: 1.4, nets: [] }), c[0], 0, c[1] + 1.9));
    g.add(place(tarp(6.3, 4.4, 0x2f7fd0, 0xf4efe2), { p: [c[0], 4.55, c[1] + 0.05], r: [0.1, 0, 0] }));
    g.add(at(bricks(), 3.0, 0, -1.4, 0.3, 1.2), at(sandHeap(1.1), 3.1, 0, 0.5), at(barrier(), 1.6, 0, d / 2 - 0.7, -0.1), at(barrier(), -2.6, 0, d / 2 - 0.6, 0.1), at(cone3(), 0, 0, d / 2 - 0.7, 0, 1.2));
    g.add(part(rbox(1.7, 1.0, 0.1, 0.03, 1), 0xfff2d8, 'matte', { p: [3.15, 0.62, 1.7], r: [-0.35, -0.4, 0] }), builders([{ type: 'rider', seed: 9, x: 2.05, z: 1.9, ry: 0.9 }, { type: 'uncle', seed: 3, x: 2.4, z: -0.6, ry: -0.8 }], 1.5));
    g.add(workLamp(-3.9, 1.6, 0.8));
    return { object: g, floor: 'sand', pools: [[-2.8, 2, 4, 0xffd890, 0.5], [0.6, 1, 5, WARM, 0.25]], lamps: [[0xffd890, 16, 9, -2.8, 3.2, 2.6]], ao: [[c[0], c[1], 4.6, 2.2, 0.5]] };
  }
  const v = state === 'grand' ? 2 : 1, stall = cart(), A = stall.userData.anchors;
  g.add(scaled(stall, CS, c[0], 0, c[1]), scaled(ware(3), CS, c[0], 0, c[1]), cookOn(c[0], 0, c[1], 1, CS), scaled(gas(), CS, c[0] - 1.9, 0, c[1] - 1.6));
  g.add(scaled(group([v === 2 ? neon(signOnCart(v, A)) : signOnCart(v, A)]), CS, c[0], 0, c[1]), scaled(leaner('hawker-9', v), CS, c[0], A.lights[1] * CS, c[1] + A.lights[2] * CS));
  g.add(steam(c[0] + 1.2 * CS, 3.2, c[1] + 2.5, 1.2));
  const who = [{ type: 'uncle', seed: 3, x: c[0] - 0.9, z: c[1] + 2.0, ry: 2.9 }, { type: 'student', seed: 6, x: c[0] + 0.25, z: c[1] + 2.15, ry: 3.3 }, { type: 'rider', seed: 4, x: c[0] + 0.7, z: c[1] - 1.75, ry: 0.1 }];
  const table = (x, z, vv, seats) => { g.add(scaled(leaner('hawker-6', vv), 1.45, x, 0, z)); who.push(...seats.map(([type, seed, a, r]) => ({ type, seed, x: x + Math.sin(a) * r * 1.45, z: z + Math.cos(a) * r * 1.45, ry: a + PI, seat: 0.5 * 1.45 }))); };
  if (v === 1) { table(2.9, 1.5, 1, [['office', 5, 1.6, 0.8], ['auntie', 2, 4.6, 0.8]]); table(2.9, -1.9, 1, [['grandma', 2, 4.6, 0.8]]); who.push({ type: 'kid', seed: 4, x: 1.2, z: 2.9, ry: -0.6 }); } else {
    table(3.0, 1.35, 2, [['office', 5, 1.2, 0.92], ['auntie', 2, 5.3, 0.92], ['tourist', 3, 0.2, 0.92]]); table(2.7, -2.2, 1, [['grandma', 2, 4.6, 0.8], ['uncle', 8, 1.6, 0.8]]); table(-0.7, 3.0, 0, [['student', 8, 4.7, 0.62], ['kid', 4, 1.6, 0.62]]);
    for (const x of [-3.9, 3.95]) g.add(pole(x, -3.3, 5.2), pole(x, 3.3, 4.4));
    g.add(wire([-3.9, 4.4, 3.3], [3.95, 4.4, 3.3], 0.5, 13, bulbs(0.1, 0.8)), wire([-3.9, 4.4, 3.3], [-3.9, 5.2, -3.3], 0.5, 9, bulbs(0.1, 0.8)), wire([3.95, 4.4, 3.3], [3.95, 5.2, -3.3], 0.5, 9, bulbs(0.1, 0.8)));
    for (const [x, z] of [[-3.9, 2.4], [-3.95, 0.9], [3.9, 3.1]]) g.add(at(pot(Math.round(x + z + 9), [C.ceramicBlue, 0xd9502f, 0x2f9b7a][Math.round(z)] || C.ceramicBlue, 1.25), x, 0, z));
    g.add(at(kumquat(3), -3.7, 0, -1.2, 0, 1.4));
  }
  g.add(folk(who, 1.5));
  return { object: g, floor: 'hawker', pools: [[c[0] + 0.3, c[1] + 1.6, 5.0, FIRE, v === 2 ? 1 : 0.85], [2.9, 0.6, 4.2, WARM, v === 2 ? 0.7 : 0.4]], lamps: [[0xffb060, v === 2 ? 34 : 30, 9, c[0] + 0.6, 2.3, c[1] + 2.9], [0xffc080, v === 2 ? 24 : 14, 9, 2.6, 3.6, 2.6]], ao: [[c[0], c[1], 4.6, 2.2, 0.45], [2.9, 1.5, 1.4, 1.4, 0.3]] };
}

/* ---------------------------------------------------------------- kopitiam */

/** A plain wall to close the side of a house that the game never shows. */
const sideWall = (s, color, dado) => { const gable = new THREE.BufferGeometry(), x = s * (H.W / 2 + 0.03), k = H.TOP, D = H.D + 1.2; gable.setAttribute('position', new THREE.Float32BufferAttribute([x, 0, 0, x, 0, -D, x, k, -D, x, k, 0, x, k + 1.32, -2.2], 3)); gable.setIndex(s > 0 ? [0, 1, 2, 0, 2, 3, 3, 2, 4] : [0, 2, 1, 0, 3, 2, 3, 4, 2]); gable.setAttribute('normal', new THREE.Float32BufferAttribute(Array(5).fill([s, 0, 0]).flat(), 3)); return group([part(gable, color, 'matte'), part(box(0.06, 0.95, D), dado, 'soft', { p: [x, 0.47, -D / 2] }), part(box(0.1, 0.07, D), 0xfff4e0, 'matte', { p: [x, 0.98, -D / 2] })]); };
const litWindow = (x, y, z, ry, w = 0.8, h = 1.1, shutter = 0x2f9b7a) => { const g = group([part(box(w + 0.2, h + 0.2, 0.08), 0xfff4e0, 'matte'), part(box(w, h, 0.06), 0xffc46a, 'glow', { p: [0, 0, 0.03] }), part(box(0.05, h, 0.03), 0xfff4e0, 'matte', { p: [0, 0, 0.07] }), part(rbox(w + 0.34, 0.1, 0.2, 0.02, 1), 0xfff4e0, 'matte', { p: [0, -h / 2 - 0.12, 0.08] })], { p: [x, y, z], r: [0, ry, 0] }); for (const s of [-1, 1]) g.add(part(rbox(w * 0.5, h, 0.05, 0.01, 1), shutter, 'soft', { p: [s * w * 0.74, 0, 0.07], r: [0, -s * 0.35, 0] })); return g; };

/** A great coffee cup for the roof of the coffee shop. */
function bigCup(k, lights) {
  const W = 0xfff8ea, G = 0x1f8f68, g = group([part(lathe([[0, 0, W], [0.9, 0, W], [1.25, 0.14, W], [1.3, 0.2, G], [1.18, 0.18, W], [0.6, 0.08, W], [0, 0.08, W]], 30), null, 'gloss'),
    part(lathe([[0, 0.1, W], [0.42, 0.1, W], [0.62, 0.38, W], [0.76, 0.8, G], [0.79, 0.95, G], [0.82, 1.18, W], [0.75, 1.17, W], [0.7, 1.05, C.coffee], [0, 1.06, 0x7a4526]], 30), null, 'gloss'), part(torus(0.3, 0.09, 8, 20, PI), W, 'gloss', { p: [0.74, 0.68, 0], r: [0, 0, -PI / 2] })]);
  if (lights) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.add(part(sph(0.075, 8, 6), i % 2 ? 0xffe3a6 : 0xff8a5a, 'glow', { p: [Math.cos(a) * 1.27, 0.26, Math.sin(a) * 1.27] }), glow(0xffd08a, 0.5, 0.45, { p: [Math.cos(a) * 1.27, 0.26, Math.sin(a) * 1.27] })); }
  g.add(steam(0, 1.35, 0.1, 0.85)); g.scale.setScalar(k); return g;
}
function kopitiam(state) {
  const g = group([], null, 'kopitiam'), { d } = LOTS.kopitiam, s = [1.16, 1.02, 0.86], hx = -1.35, hz = 0.95, W = H.W * s[0], sideX = hx + W / 2; // the house stands back and to the left
  const put = (o, x = 0, y = 0, z = 0) => scaled(group([at(o, x, y, z)]), s, hx, 0, hz);
  if (state === 'site') {
    g.add(put(raw(shophouse('old', T), 0.3, 0xc9b09c)));
    g.add(at(scaffold(W + 0.9, 6.6, 6.0, { nets: [['f', 0.5, 1.0, 2.2, 6.4, 0x3fae7a], ['r', 0.35, 0.95, 1.8, 5.2, 0x3fae7a]] }), hx, 0, hz + 0.75));
    g.add(at(bricks(), 2.9, 0, 2.2, 0.3, 1.3), at(sandHeap(1.2), 3.1, 0, 0.0), at(mixer(), 3.2, 0, -2.0, 0.8, 1.35), at(barrier(), 1.0, 0, d / 2 - 0.6), at(barrier(), -1.4, 0, d / 2 - 0.6), at(cone3(), 2.4, 0, d / 2 - 0.6, 0, 1.2), at(cone3(), -0.2, 0, d / 2 - 0.6, 0, 1.2));
    g.add(builders([{ type: 'rider', seed: 9, x: 2.2, z: 1.0, ry: 0.6 }, { type: 'uncle', seed: 3, x: -2.6, z: 2.6, ry: 2.6 }, { type: 'office', seed: 7, x: -0.3, y: 1.8, z: hz + 0.5, ry: 0.2 }], 1.35), workLamp(3.8, 3.2, -0.6));
    return { object: g, floor: 'sand', pools: [[2.8, 2.6, 4.2, 0xffd890, 0.5], [-1, 3, 4, WARM, 0.25]], lamps: [[0xffd890, 26, 10, 2.8, 3.2, 3.6]], ao: [[hx, hz - 2.4, W, 5, 0.6]] };
  }
  const v = state === 'grand' ? 2 : 1;
  g.add(put(shophouse('kopi', T)), put(shopAwning(1.75, 0.5), 0, H.awningY, 0), tilt(nameBoard('一锅端茶室', { h: v === 2 ? 1.0 : 0.86, lit: true, silk: v === 2 }), hx, (H.signY + 0.2) * s[1], hz + 0.3));
  g.add(put(leaner('kopitiam-3', 2), H.wallSpot[0], H.wallSpot[1], H.wallSpot[2] + 0.03));
  // on the roof, on a stand of its own, the sign that everybody knows
  const giant = (k, lights) => group([at(bigCup(k, lights), hx - 0.35, 7.05 * s[1], hz - 1.0), ...[-0.6, 0.6].map((x) => part(cyl(0.07, 0.07, 1.5, 7), 0x6a5a6a, 'soft', { p: [hx - 0.35 + x, 6.6 * s[1], hz - 0.7] }))]);
  // the side toward the corner has windows and an awning of its own
  for (const [z, y] of [[-1.35, 4.55], [-3.3, 4.55]]) g.add(litWindow(sideX + 0.03, y * s[1], hz + z * s[2], PI / 2, 0.95, 1.2));
  for (const z of [-1.5, -3.4]) g.add(litWindow(sideX + 0.03, 1.75, hz + z * s[2], PI / 2, 1.0, 1.15));
  const aw = shopAwning(1.0, 0.36); g.add(scaled(aw, [0.88, 1, 1], sideX + 0.02, 2.95, hz - 2.1, PI / 2));
  g.add(at(scaled(ware(2), 1.2, 0, 0, 0), hx - 1.0, 0, hz + 1.1), at(scaled(cart({ roof: false }), 1.2), hx - 1.0, 0, hz + 1.1), giant(v === 2 ? 1.18 : 0.92, v === 2));
  g.add(scaled(leaner('kopitiam-9', v), 1.15, hx + 1.75, 0, hz + 0.45, 0.1));
  const who = [{ type: 'uncle', seed: 11, x: hx + 0.65, z: hz + 0.5, ry: 0.2 }, { type: 'auntie', seed: 2, x: hx - 1.3, z: hz + 2.25, ry: 3.0 }];
  const set = (x, z, angles, seats, seed) => { const k = 1.35; g.add(at(marbleSet(angles, seed), x, 0, z, 0, k)); who.push(...seats.map(([i, type, sd]) => ({ type, seed: sd, x: x + Math.sin(angles[i]) * 0.68 * k, z: z + Math.cos(angles[i]) * 0.68 * k, ry: angles[i] + PI, seat: 0.47 * k }))); };
  set(3.05, 1.6, [0.9, 2.6, 4.6], [[0, 'office', 5], [2, 'uncle', 3]], 1); set(3.1, -1.6, [1.2, 3.4, 5.0], [[0, 'grandma', 2], [2, 'student', 6]], 2);
  if (v === 1) who.push({ type: 'rider', seed: 4, x: -3.3, z: 3.1, ry: 1.2 }); else {
    set(0.6, 3.05, [1.5, 4.7], [[0, 'tourist', 3], [1, 'auntie', 9]], 3);
    for (const [x, z] of [[-3.9, 2.4], [1.75, 3.4], [4.0, 3.4]]) g.add(at(flowerStand(Math.round(x + 9)), x, 0, z, 0, 1.35));
    for (const x of [-0.42, 0.42]) g.add(at(lantern(1.25, 0.55), hx + x * W, 2.5, hz + 1.75)); for (const x of [-0.14, 0.14]) g.add(at(lantern(1.0, 0.5), hx + x * W, 2.45, hz + 1.8));
    g.add(wire([hx - W / 2, 6.1, hz + 0.3], [hx + W / 2, 6.1, hz + 0.3], 0.35, 12, bulbs(0.1, 0.8)), pole(4.1, 3.4, 4.2), pole(4.1, -3.4, 4.2), wire([sideX, 5.6, hz], [4.1, 4.2, 3.4], 0.5, 9, bulbs(0.1, 0.8)), wire([sideX, 5.6, hz - 4], [4.1, 4.2, -3.4], 0.4, 7, bulbs(0.1, 0.8)), wire([4.1, 4.2, 3.4], [4.1, 4.2, -3.4], 0.5, 12, bulbs(0.1, 0.8)));
    who.push({ type: 'kid', seed: 4, x: -2.6, z: 3.3, ry: 1.9 }, { type: 'rider', seed: 4, x: -3.3, z: 3.3, ry: 1.6 });
  }
  g.add(at(pot(3, 0x2f78b7, 1.3), hx - W / 2 + 0.1, 0, hz + 0.5), at(pot(6, 0xd9502f, 1.2), sideX + 0.4, 0, hz - 0.2));
  g.add(folk(who, 1.35));
  return { object: g, floor: 'kopitiam', pools: [[hx, hz + 1.6, 4.6, WARM, v === 2 ? 1 : 0.85], [3.1, 0, 4.4, WARM, v === 2 ? 0.7 : 0.45]], lamps: [[0xffc078, v === 2 ? 38 : 30, 10, hx + 0.5, 2.9, hz + 3.6], [0xffc080, 14, 7, hx, 2.0, hz - 1.2], [0xffc07c, v === 2 ? 26 : 16, 9, 3.6, 3.4, 0.8]], ao: [[hx, hz - 2.3, W, 4.8, 0.6]] };
}

/* ----------------------------------------------------------------- daichow */

function daichow(state) {
  const g = group([], null, 'daichow'), { d } = LOTS.daichow, s = [0.98, 0.95, 0.72], hx = 2.05, hz = -0.1, W = H.W * s[0], yx = -2.35; // the house on the right, the yard's roof on the left
  const put = (o, x = 0, y = 0, z = 0) => scaled(group([at(o, x, y, z)]), s, hx, 0, hz);
  const yard = (k) => scaled(yardRoof(T, { stripes: 13, depth: 4.4, y: 3.9, fall: 0.8 }), [1.03 * k, 1, 0.86], yx, 0, 0.55);
  if (state === 'site') {
    g.add(put(raw(group([shophouse('old', T), sideWall(-1, 0xf2cf92, 0x5e7f78)]), 0.3, 0xc9b09c)));
    // the yard: its posts and beams stand, the canvas is half on
    const steel = 0x5f9a92, x0 = yx - 2.2, x1 = yx + 2.2, z0 = -3.2, z1 = 0.5;
    for (const x of [x0, yx, x1]) for (const z of [z0, z1]) g.add(part(cyl(0.08, 0.09, 3.7, 9), steel, 'soft', { p: [x, 1.85, z] }));
    for (const z of [z0, (z0 + z1) / 2, z1]) g.add(part(rbox(4.6, 0.14, 0.14, 0.02, 1), steel, 'soft', { p: [yx, 3.7, z] })); for (const x of [x0, yx, x1]) g.add(part(rbox(0.12, 0.12, 3.9, 0.02, 1), steel, 'soft', { p: [x, 3.78, (z0 + z1) / 2] }));
    g.add(place(tarp(2.8, 4.1, C.canvasRed, C.canvasWhite), { p: [yx - 0.9, 4.0, (z0 + z1) / 2] }));
    g.add(at(scaffold(W + 0.8, 6.2, 4.6, { nets: [['f', 0.0, 0.55, 2.0, 5.9, 0x3f8fd0], ['l', 0.1, 0.9, 4.0, 5.9, 0x3f8fd0]] }), hx, 0, hz + 0.7));
    g.add(at(bricks(), -3.4, 0, 1.6, 0.3, 1.3), at(bricks(), -2.2, 0, -1.4, 0.8, 1.2), at(sandHeap(1.35), -1.0, 0, 1.7), at(mixer(), -3.6, 0, -0.9, 0.5, 1.4), at(barrier(), 0.9, 0, d / 2 - 0.6), at(barrier(), -1.8, 0, d / 2 - 0.6), at(cone3(), 2.5, 0, d / 2 - 0.6, 0, 1.2), at(cone3(), -0.4, 0, d / 2 - 0.6, 0, 1.2), at(cone3(), -3.6, 0, d / 2 - 0.6, 0, 1.2));
    g.add(builders([{ type: 'rider', seed: 9, x: 0.5, z: 2.3, ry: 0.5 }, { type: 'uncle', seed: 3, x: -2.6, z: 0.9, ry: -0.6 }, { type: 'office', seed: 7, x: 2.6, y: 1.8, z: hz + 0.45, ry: -0.2 }], 1.3), workLamp(-4.1, 2.9, 0.6));
    return { object: g, floor: 'sand', pools: [[-3, 2.4, 4.4, 0xffd890, 0.55], [1, 2.6, 4, WARM, 0.25]], lamps: [[0xffd890, 30, 11, -2.8, 3.4, 3.4]], ao: [[hx, hz - 2, W, 4, 0.6]] };
  }
  const v = state === 'grand' ? 2 : 1;
  g.add(put(group([shophouse('dai', T), sideWall(-1, 0xf6dc9c, 0x2f9b7a)])), put(shopAwning(1.9, 0.5), 0, H.awningY, 0), yard(1));
  g.add(litWindow(hx - W / 2 - 0.05, 5.0 * s[1], hz - 1.7, -PI / 2, 0.8, 1.1), put(leaner('kopitiam-3', 1), H.wallSpot[0], H.wallSpot[1], H.wallSpot[2] + 0.03));
  if (v === 2) g.add(scaled(neon(leaner('daichow-9', 2, 0.016), 0.55, 0.5), 0.98, hx - 0.1, 4.15, hz + 0.75)); else g.add(put(leaner('daichow-9', 1), 0, H.signY + 0.25, 0.1));
  g.add(at(scaled(cart({ roof: false, woks: 2 }), 1.1), hx - 0.5, 0, hz + 1.1), cookOn(hx - 0.5, 0, hz + 1.1, 2, 1.1), ...(v === 2 ? [steam(hx + 2.35, 2.6, hz + 2.2, 0.9)] : [steam(hx + 1.0, 2.9, hz + 2.4, 1.0), steam(hx - 0.35, 2.9, hz + 2.4, 0.8)]));
  g.add(scaled(leaner('daichow-3', v), v === 2 ? 0.92 : 1.1, -0.25, 0, 1.15, 0.05));
  const k = 1.08, sets = v === 1
    ? [[-3.2, 2.4, [[1, 'office', 5], [3, 'auntie', 2], [2, 'uncle', 3]]], [-0.9, 3.2, [[4, 'rider', 4], [1, 'kid', 4]]], [1.75, 2.75, [[1, 'tourist', 3], [3, 'grandma', 2]]], [-3.3, -0.7, [[2, 'office', 9], [4, 'uncle', 11]]], [-1.5, -1.6, [[2, 'student', 8]]]]
    : [[-3.15, 2.35, [[1, 'office', 5], [3, 'auntie', 2], [2, 'uncle', 3], [5, 'student', 6]]], [-0.75, 3.05, [[4, 'rider', 4], [1, 'kid', 4], [2, 'auntie', 9]]], [2.1, 2.75, [[1, 'tourist', 3], [3, 'grandma', 2], [4, 'office', 12]]], [-3.3, -0.8, [[2, 'office', 9], [4, 'uncle', 11], [1, 'grandma', 7]]]];
  g.add(scaled(feast(v, sets.map(([x, z, l]) => [x / k, z / k, l])), k));
  g.add(folk([{ type: 'uncle', seed: 14, x: hx + 1.15, z: hz + 0.8, ry: 0.2 }, { type: 'student', seed: 9, x: 0.45, z: 2.1, ry: -0.9 }], 1.25));
  const y0 = 3.2;
  g.add(wire([yx - 2.2, y0, 0.65], [yx + 2.2, y0, 0.65], 0.2, 9, bulbs(0.09, 0.7)));
  if (v === 2) {
    for (let i = 0; i < 5; i++) g.add(at(lantern(1.25, 0.55), yx - 1.9 + i * 0.95, 2.95, 0.75));
    g.add(pole(-4.3, 3.7, 4.4), pole(4.3, 3.7, 4.4), wire([-4.3, 4.4, 3.7], [4.3, 4.4, 3.7], 0.6, 15, bulbs(0.1, 0.85)), wire([-4.3, 4.4, 3.7], [yx - 2.2, 4.6, -3.2], 0.4, 11, bulbs(0.1, 0.85)), wire([4.3, 4.4, 3.7], [hx + W / 2, 5.6, hz], 0.4, 7, bulbs(0.1, 0.85)), wire([hx - W / 2, 6.3, hz + 0.3], [yx - 2.2, 4.4, -3.2], 0.5, 10, bulbs(0.1, 0.85)));
    for (const [x, z] of [[-4.15, 0.9], [4.1, 1.6], [4.1, 0.7]]) g.add(at(kumquat(Math.round(x + z + 9)), x, 0, z, 0, 1.15)); g.add(at(flowerStand(2), 3.9, 0, 3.0, 0, 1.25), at(flowerStand(5), -4.1, 0, 3.2, 0, 1.25));
  } else g.add(wire([hx - W / 2, 5.9, hz + 0.3], [yx - 2.2, 4.4, -2.6], 0.6, 10, bulbs(0.09, 0.7)));
  return { object: g, floor: 'daichow', pools: [[hx - 0.3, hz + 1.8, 4.4, FIRE, 1], [yx, 0.4, 4.8, WARM, v === 2 ? 1 : 0.8], [-1.4, 3.0, 4.6, WARM, v === 2 ? 0.7 : 0.4]], lamps: [[0xffb060, v === 2 ? 40 : 34, 10, hx - 0.4, 2.8, hz + 3.6], [0xffcc88, 34, 9, yx, 3.0, -0.6], [0xffc080, v === 2 ? 28 : 16, 10, -2.2, 3.6, 4.0]], ao: [[hx, hz - 1.7, W, 3.8, 0.6]] };
}

/* -------------------------------------------------------------- restaurant */

function restaurant(state) {
  const g = group([], null, 'restaurant'), s = [0.94, 0.84, 0.84], px = 0, pz = 0.65, put = (o, x = 0, y = 0, z = 0) => scaled(group([at(o, x, y, z)]), s, px, 0, pz), site = state === 'site';
  const house = palace(T);
  // the board stands on the eave, leaning back, so that it can be read from up here
  const sign = (o) => { o.rotation.x = -0.42; o.position.set(0, (B.eaveY + 1.05) * s[1], pz + 1.05); o.scale.setScalar(0.92); return group([o]); };
  if (site) {
    g.add(put(raw(house, 0.45, 0xc4a08c)));
    g.add(at(scaffold(8.6, 7.2, 6.6, { lift: 1.8, step: 1.45, nets: [['f', 0.0, 0.3, 2.4, 6.6, 0x3fae7a], ['f', 0.7, 1.0, 2.4, 6.6, 0x3fae7a], ['r', 0.1, 0.62, 2.2, 6.4, 0x3fae7a]] }), px, 0, pz + 1.0));
    g.add(place(tarp(3.4, 2.2, 0x2f7fd0, 0xf4efe2), { p: [0, 5.2, pz + 1.3], r: [1.2, 0, 0] }));
    // a small yellow crane over the roof
    const Y = 0xffb52a, crane = group([]); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) crane.add(part(box(0.09, 10.2, 0.09), Y, 'soft', { p: [a * 0.28, 5.1, b * 0.28] })); for (let i = 0; i < 13; i++) for (const r of [0, PI / 2, PI, -PI / 2]) crane.add(part(box(0.06, 0.9, 0.05), Y, 'soft', { p: [Math.sin(r) * 0.28, 0.5 + i * 0.77, Math.cos(r) * 0.28], r: [0, r, 0.8 * (i % 2 ? 1 : -1)] }));
    crane.add(part(rbox(0.7, 0.6, 0.7, 0.08, 1), 0xf4efe2, 'soft', { p: [0, 10.0, 0] }), part(box(6.6, 0.14, 0.14), Y, 'soft', { p: [-2.0, 10.6, 0] }), part(box(6.0, 0.09, 0.09), Y, 'soft', { p: [-1.9, 10.95, 0] }), part(rbox(0.8, 0.55, 0.5, 0.05, 1), 0x6a6478, 'soft', { p: [1.1, 10.3, 0] }), part(cyl(0.02, 0.02, 2.2, 5), 0x2a2338, 'soft', { p: [-4.4, 9.5, 0] }), part(rbox(0.7, 0.3, 0.5, 0.03, 1), 0xd9864a, 'soft', { p: [-4.4, 8.3, 0] }));
    for (let i = 0; i < 9; i++) crane.add(part(box(0.05, 0.42, 0.05), Y, 'soft', { p: [-4.7 + i * 0.66, 10.78, 0], r: [0, 0, i % 2 ? 0.7 : -0.7] }));
    g.add(at(crane, 4.0, 0, 2.6, 0.35));
    g.add(at(bricks(), -3.6, 0, 3.0, 0.3, 1.2), at(sandHeap(1.1), 1.9, 0, 3.1), at(mixer(), -2.2, 0, 3.1, 0.8, 1.25), at(barrier(), -0.6, 0, 3.6), at(cone3(), 0.7, 0, 3.7, 0, 1.1), at(cone3(), -3.0, 0, 3.7, 0, 1.1), builders([{ type: 'rider', seed: 9, x: 0.3, z: 2.9, ry: 0.4 }, { type: 'uncle', seed: 3, x: 3.2, z: 3.5, ry: -0.5 }, { type: 'office', seed: 7, x: -1.6, y: 1.9, z: pz + 0.75, ry: 0.2 }], 1.25), workLamp(-4.2, 3.2, 0.6));
    return { object: g, floor: 'sand', pools: [[-3, 3.4, 4.4, 0xffd890, 0.55], [2, 3.4, 4, WARM, 0.25]], lamps: [[0xffd890, 34, 12, -2.4, 3.6, 4.6]], ao: [[px, pz - 2.4, 7.6, 5, 0.6]] };
  }
  const v = state === 'grand' ? 2 : 1, n = v === 2 ? 3 : 1;
  g.add(put(house), sign(nameBoard('一锅端酒楼', { h: 1.25, w: 5.9, fill: 0.82, gap: 0.07, board: 0x1b1315, coins: true, silk: v === 2, lit: true, px: 220 })));
  g.add(put(group([feast(v === 2 ? 2 : 1, [[-1.3, -2.35, [[3, 'auntie', 2], [2, 'uncle', 3]]], [1.6, -2.0, [[1, 'office', 5], [2, 'grandma', 2], [3, 'student', 6]]]], { y: B.podium, s: 0.9 }), at(leaner('restaurant-9', v, 0.018), -0.2, 2.3, -B.depth + 0.12, 0, v === 2 ? 0.8 : 1), at(leaner('restaurant-3', v, 0.016), 0.2, 5.0, -1.3, 0, 0.85)])));
  const red = (x, y, z, k, h) => g.add(put(lantern(k, h), x, y, z));
  for (const x of v === 2 ? [-4.15, -2.35, 2.75, 4.45] : [-4.15, 4.45]) red(x, B.eaveY - 0.35, 1.0, 1.5, 0.6);
  for (const x of v === 2 ? [-3.1, -2.3, 2.3, 3.1] : [-2.7, 2.7]) red(x, B.floor2 + 0.05, 1.05, 1.0, 0.45);
  for (const x of [-1.5, 1.5]) g.add(put(kumquat(3), x, B.podium, 1.15));
  const who = [{ type: 'tourist', seed: 3, x: 0.4, z: pz + 0.95, y: B.podium, ry: 0.2, wave: true }, { type: 'office', seed: 9, x: -0.35, z: 3.2, ry: 2.9 }, { type: 'auntie', seed: 7, x: 0.55, z: 3.35, ry: 3.4 }];
  if (v === 2) {
    for (const x of [-1, 1]) g.add(at(ropeStands(0, [0, 1.0, 2.0].map((a) => a + 1.7)), x * 1.15, 0, 0));
    g.add(at(lionDance(), -3.1, 0, 3.0, 0.55, 1.05), scaled(leaner('restaurant-6', 2, 0.018), 0.95, 3.35, 0, 2.95, -0.1), at(flowerStand(2), 1.85, 0, 3.4, 0, 1.2), at(flowerStand(4), -1.75, 0, 3.4, 0, 1.2));
    // two silk banners down the outer columns and lights along the ridge
    for (const x of [B.cols[0], B.cols[3]]) g.add(put(group([part(rbox(0.52, 2.2, 0.05, 0.01, 1), 0xd3221c, 'soft'), part(rbox(0.4, 2.05, 0.06, 0.01, 1), 0xe8382a, 'soft'), ...[-0.6, 0, 0.6].map((y) => part(torus(0.12, 0.03, 6, 16), C.gold, 'glow', { p: [0, y, 0.05] }))]), x, 1.75, 0.42));
    const Y = B.eaveY + 0.1, W = 9.4 / 2, D = 7.9 / 2, mid = -B.depth / 2 + 0.1; for (const sx of [-1, 1]) for (let i = 0; i < 11; i++) { const t = i / 10, h = 2.1 * (0.4 * t + 0.6 * t * t); g.add(put(part(sph(0.1, 8, 6), i % 2 ? 0xffe3a6 : 0xff8a5a, 'glow'), sx * lerp(W, 2.5, t), Y + h + 0.2 + 0.5 * (1 - t) ** 6, mid + lerp(D, 0, t)), put(glow(0xffd08a, 0.7, 0.5), sx * lerp(W, 2.5, t), Y + h + 0.2 + 0.5 * (1 - t) ** 6, mid + lerp(D, 0, t))); }
    for (const x of [-1, 1]) { // two masts with great lanterns at the corners, lights from the eaves down to them
      g.add(part(cyl(0.11, 0.13, 4.9, 12), 0xd0261e, 'gloss', { p: [x * 4.35, 2.45, 3.45] }), part(lathe([[0.32, 0], [0.32, 0.2], [0.18, 0.4]], 16), 0xf2b63a, 'gloss', { p: [x * 4.35, 0, 3.45] }), part(sph(0.18, 12, 9), 0xffd76a, 'glow', { p: [x * 4.35, 5.0, 3.45] }), part(rbox(1.3, 0.1, 0.1, 0.02, 1), 0xf2b63a, 'gloss', { p: [x * 4.35, 4.65, 3.45] }));
      for (const k of [-0.5, 0.5]) g.add(at(lantern(1.25, 0.6), x * 4.35 + k, 4.62, 3.45));
      g.add(wire([x * 4.35, 4.8, 3.45], [x * 0.6, B.eaveY * s[1] + 0.1, pz + 1.35], 0.7, 12, bulbs(0.1, 0.8)));
    }
    who.push({ type: 'kid', seed: 4, x: -1.6, z: 2.2, ry: -0.9 }, { type: 'grandma', seed: 5, x: 2.4, z: 3.7, ry: -2.2 });
  } else g.add(scaled(leaner('restaurant-6', 0, 0.018), 1.25, 3.3, 0, 2.9, 0), at(flowerStand(2), 1.85, 0, 3.3, 0, 1.2), at(bush(3, 1.0, 0xff7aa0), -3.2, 0, 3.3), at(bush(5, 1.0, 0xffd24a), -2.2, 0, 3.4));
  g.add(folk(who, 1.2));
  return { object: g, floor: 'restaurant', pools: [[0, 3.0, 5.0, WARM, 1], [3.2, 3.0, 3.6, WARM, v === 2 ? 0.7 : 0.4], [-3.2, 3.0, 3.6, WARM, v === 2 ? 0.7 : 0.4]], lamps: [[0xffc488, v === 2 ? 64 : 48, 13, 0, 3.8, pz + 5.0], [0xffcc88, 46, 10, 0, 3.8, pz - 1.0], [0xffb878, v === 2 ? 40 : 22, 11, 5.2, 4.6, 1.5]], ao: [[px, pz - 2.2, 7.4, 5.2, 0.6]] };
}

const MAKE = { hawker, kopitiam, daichow, restaurant };
export const lot = (id, state) => (state === 'empty' ? empty(id) : MAKE[id](state));
