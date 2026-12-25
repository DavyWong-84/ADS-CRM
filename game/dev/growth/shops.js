// Proposal art for the growing shop 一锅端: the shop itself, from the cart to the banquet house.
//
// What is carried from picture to picture:
//   cart()        the turquoise cart with its gold and cream diamonds: the same object in all ten
//   awning()      red and white stripes with scallops, always the same stripe width (0.333):
//                 over the cart, then across the shophouse, then over the whole yard
//   boss()        the game's own 头家 (src/art/looks.js); his clothes move up with the shop
//   一锅端        in every sign
// All origins: middle of the front, on the ground, front toward +z (exceptions are noted).
import {
  THREE, C, rng, lerp, TAU, clamp, part, group, place, bake, label, glow,
  box, rbox, cyl, cone, sph, torus, disc, lathe, sweep, slab, blob,
  paintFn, paintGrad, mix, darken, lighten,
} from '../../src/art/kit.js';
import { plateStack, sauceRack, chopstickHolder, luckyCat, tipJar, orderBell, gasTank } from '../../src/art/stall.js';
import { biscuitJar, milkTins, thermos, cupStack } from '../../src/art/kopitiam.js';
import { burner, wok, tray, sauceBottle } from '../../src/art/cookware.js';
import { pile, wokFood } from '../../src/art/food.js';
import { customer } from '../../src/art/people.js';
import { boss } from '../../src/art/looks.js';
import { P as Q, cells, checker, louvres, tileRoof, shutterWindow, noShadow, fitWidth, wash, pottedPlant } from './corner.js';

export const SIGN_TEXT = '一锅端炒粿条茶室大炒酒楼来街同安药行美丽理发新光洋服顺杂货吉屋出租咖啡拉椰吐司云吞面福生意兴隆清蒸鱼肉骨参巴虾甘香蟹奶油RM0123456789.';
const PI = Math.PI;
// The cart's own colours (src/art/stall.js) and the shop's.
const K = {
  cart: 0x1fa091, cartDark: 0x14776d, worktop: 0x9aa6b0, frame: 0xb3261c, board: 0xffd23f,
  jade: 0x2f9b7a, jadeDeep: 0x1d6f59, cream: 0xf6ead0, teak: 0x8a5a36, timber: 0x5a3622,
  tileRed: 0xb4614a, tileCream: 0xf0e4c8, marble: 0xf3f0e8, vein: 0xb3bbc2, bentwood: 0x7a4a2a, cane: 0xd2a760,
  lacquer: 0xd0261e, lacquerDeep: 0x8f1a18, glaze: 0x1f9a8c, glazeDeep: 0x0f5f5c,
};
const STRIPE = 1 / 3;

/* ----------------------------------------------------------------- awning */

function scallop(w, band, tongue, color) {
  const outline = [[-w / 2, 0]], n = 9;
  for (let i = 0; i <= n; i++) { const a = PI * (i / n); outline.push([-Math.cos(a) * w / 2, band + Math.sin(a) * tongue]); }
  outline.push([w / 2, 0]);
  return part(slab(outline, 0.016, 0, 1).rotateX(PI / 2), color, 'matte');
}
function valance(n, w, band, tongue, flip = 0) {
  const g = group([]);
  for (let i = 0; i < n; i++) g.add(place(scallop(w, band, tongue, (i + flip) % 2 === 0 ? C.canvasRed : C.canvasWhite), { p: [(i - (n - 1) / 2) * w, 0, 0] }));
  return g;
}

/** Striped canvas roof. Origin: the middle of its top back edge; it reaches `run` toward +z and falls by `fall`. */
export function awning({ stripes = 9, run = 1.9, fall = 0.24, band = 0.08, tongue = 0.12, sides = [-1, 1] } = {}) {
  const w = stripes * STRIPE, len = Math.hypot(run, fall), tilt = Math.atan2(fall, run), g = group([], null, 'awning');
  const top = group([], { p: [0, -fall / 2, run / 2], r: [tilt, 0, 0] });
  for (let i = 0; i < stripes; i++) {
    const color = i % 2 === 0 ? C.canvasRed : C.canvasWhite;
    top.add(part(paintGrad(rbox(STRIPE, 0.04, len, 0.015, 1), darken(color, 0.2), color, 'z'), null, 'matte', { p: [(i - (stripes - 1) / 2) * STRIPE, 0, 0] }));
  }
  top.add(part(rbox(w - 0.03, 0.02, len - 0.03, 0.008, 1), darken(C.canvasWhite, 0.25), 'matte', { p: [0, -0.012, 0] }));
  g.add(top);
  g.add(place(valance(stripes, STRIPE, band, tongue), { p: [0, -fall + 0.014, run - 0.006] }));
  const n = Math.max(2, Math.round(len / STRIPE));
  for (const s of sides) g.add(place(valance(n, len / n, band * 0.85, tongue * 0.9, 1), { p: [s * w / 2 - 0.008, -fall / 2 + 0.012, run / 2], r: [tilt, PI / 2, 0] }));
  return g;
}

/* ------------------------------------------------------------------- cart */

function wheel(r) {
  const side = { r: [0, 0, PI / 2] }, g = group([
    part(torus(r - 0.05, 0.05, 10, 30), C.charcoal, 'soft', { r: [0, PI / 2, 0] }),
    part(torus(r - 0.105, 0.016, 6, 28), C.steel, 'metal', { r: [0, PI / 2, 0] }),
    part(cyl(0.075, 0.075, 0.12, 14), C.plasticRed, 'soft', side),
    part(sph(0.045, 10, 6), C.gold, 'soft', { s: [1.7, 1, 1] }),
  ]);
  for (let i = 0; i < 6; i++) g.add(part(rbox(0.03, (r - 0.08) * 2, 0.05, 0.01, 1), C.cream, 'soft', { r: [(i / 6) * PI, 0, 0] }));
  return g;
}

// Kwayteow, egg and prawns in mid-air over the wok.
function tossed() {
  const R = rng(31), g = group([], null, 'tossed');
  for (let i = 0; i < 15; i++) {
    const a = R() * TAU, r0 = R() * 0.12, h = lerp(0.12, 0.42, R()), dx = lerp(-0.16, 0.2, R());
    const pts = [0, 1, 2, 3].map((k) => { const t = k / 3; return [Math.cos(a + t * 1.6) * (r0 + t * 0.05) + dx * t, 0.04 + h * t + Math.sin(t * PI) * 0.05, Math.sin(a + t * 1.6) * (r0 + t * 0.05)]; });
    g.add(part(sweep(pts, { rx: 0.019, ry: 0.006, radial: 5, tubular: 9 }), i % 3 ? 0xe0a35a : 0xf3d9a2, 'gloss'));
  }
  for (const [x, y, z, a] of [[0.1, 0.42, 0.04, 0.4], [-0.14, 0.3, 0.06, 2.1], [0.2, 0.24, 0.05, 1.2]]) g.add(part(torus(0.034, 0.018, 7, 12, 4.2), 0xff7a4e, 'gloss', { p: [x, y, z], r: [0.2, 0.3, a] }));
  for (const [x, y, z] of [[-0.05, 0.47, 0.03], [0.24, 0.38, -0.02], [-0.18, 0.18, 0.09]]) g.add(part(blob(0.028, { amp: 0.3, seed: 5, ws: 8, hs: 6 }), C.egg, 'soft', { p: [x, y, z] }));
  for (const [x, y, z, a] of [[0.04, 0.34, 0.1, 0.5], [-0.09, 0.4, 0.08, 1.4], [0.16, 0.14, 0.12, 2.2]]) g.add(part(cyl(0.007, 0.007, 0.085, 5), C.chive, 'soft', { p: [x, y, z], r: [0.3, 0, a] }));
  return g;
}

// A ring of tongues of fire licking round the wok: orange outside, yellow and white within.
function fire(seed = 1, k = 1) {
  const R = rng(seed), g = group([], null, 'fire'), tongue = (r, h, lean) => sweep([[0, 0, 0], [0, h * 0.4, lean * 0.6], [0, h * 0.75, lean * 0.8], [0, h, lean * 0.55]], { rx: (t) => r * (t < 0.3 ? 0.65 + t * 1.2 : 1.02 * Math.pow(1 - (t - 0.3) / 0.7, 0.8) + 0.03), radial: 8, tubular: 12 });
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU + R() * 0.2, h = (i % 2 ? 0.2 : 0.29) * lerp(0.8, 1.2, R()) * k, r0 = 0.23, ry = PI / 2 - a;
    g.add(part(tongue(0.046, h, 0.15), i % 3 ? 0xff7a1a : 0xff4f16, 'glow', { p: [Math.cos(a) * r0, 0, Math.sin(a) * r0], r: [0, ry, 0] }));
    g.add(part(tongue(0.03, h * 0.62, 0.13), 0xffd640, 'glow', { p: [Math.cos(a) * (r0 + 0.03), 0, Math.sin(a) * (r0 + 0.03)], r: [0, ry, 0] }));
  }
  g.add(part(torus(0.2, 0.035, 8, 26), 0xfff0b0, 'glow', { p: [0, 0.02, 0], r: [PI / 2, 0, 0] }));
  return g;
}

function steam(x, y, z, k = 1, color = 0xffe9d2) {
  return group([[0, 0, 0.42, 0.3], [0.08, 0.26, 0.56, 0.2], [-0.04, 0.55, 0.7, 0.13], [0.1, 0.9, 0.85, 0.07]].map(([dx, dy, s, o]) => glow(color, s * k, o * k, { p: [x + dx * k, y + dy * k, z] })));
}

/**
 * The cart. level: 0 bare (opening day), then 3, 6, 9 with a little more on it each time.
 * roof: with its own posts and awning. Origin: the middle of its body on the ground; the
 * counter is 2.7 x 1.16, 0.92 high, customers in front (+z), the 头家 at the right end.
 * userData.anchors: where the prizes go: sign { y, z } on the roof, lights [x, y, z].
 */
export function cart({ level = 0, roof = true, woks = 1, day = false } = {}) {
  const W = 2.7, Dp = 1.16, Y = 0.92, g = group([], null, 'cart');
  const bw = W - 0.12, bd = Dp - 0.12, y0 = 0.26, bh = Y - 0.05 - y0, yc = y0 + bh / 2;
  g.add(part(rbox(W, 0.065, Dp, 0.024, 2), K.worktop, 'soft', { p: [0, Y - 0.032, 0] }));
  g.add(part(rbox(W + 0.02, 0.035, 0.05, 0.016, 2), lighten(C.steel, 0.3), 'metal', { p: [0, Y - 0.012, Dp / 2] }));
  g.add(part(paintGrad(rbox(bw, bh, bd, 0.04, 2), K.cartDark, K.cart, 'y', 0.6), null, 'soft', { p: [0, yc, 0] }));
  g.add(part(rbox(bw + 0.03, 0.12, bd + 0.03, 0.02, 2), C.cream, 'soft', { p: [0, Y - 0.13, 0] }));
  g.add(part(rbox(bw + 0.03, 0.05, bd + 0.03, 0.02, 1), C.steelDark, 'metal', { p: [0, y0 + 0.02, 0] }));
  const tile = (s) => slab([[0, -s], [-s, 0], [0, s], [s, 0]], 0.014, 0.004, 1);
  for (let i = -3; i <= 3; i++) g.add(part(tile(0.125), i % 2 ? C.cream : C.gold, 'gloss', { p: [i * 0.355, yc - 0.06, bd / 2], r: [PI / 2, 0, 0] }));
  for (const s of [-1, 1]) for (const z of [-0.26, 0.26]) g.add(part(tile(0.125), z > 0 ? C.gold : C.cream, 'gloss', { p: [s * bw / 2, yc + 0.02, z], r: [PI / 2, 0, -s * PI / 2] }));
  // wheels at both ends, legs behind, a push bar on the left
  for (const s of [-1, 1]) {
    g.add(place(wheel(0.33), { p: [s * (bw / 2 + 0.1), 0.33, 0.1] }));
    g.add(part(rbox(0.07, y0 + 0.04, 0.07, 0.02, 1), C.steelDark, 'metal', { p: [s * (bw / 2 - 0.14), (y0 + 0.04) / 2, -0.38] }));
  }
  g.add(part(cyl(0.025, 0.025, W + 0.12, 8), C.iron, 'iron', { p: [0, 0.33, 0.1], r: [0, 0, PI / 2] }));
  for (const z of [-0.36, 0.36]) g.add(part(sweep([[-bw / 2, 0.72, z], [-bw / 2 - 0.2, 0.74, z], [-bw / 2 - 0.34, 0.8, z]], { rx: 0.022, radial: 7, tubular: 8 }), C.steelDark, 'metal'));
  g.add(part(cyl(0.028, 0.028, 0.8, 10), C.woodDark, 'soft', { p: [-bw / 2 - 0.34, 0.8, 0], r: [PI / 2, 0, 0] }));

  // cooking: the wok (or two) at the right end, next to the 头家
  const xs = woks > 1 ? [0.82, 0.02] : [0.78];
  xs.forEach((x, i) => {
    const b = burner(), s = 1.12, w = wok();
    g.add(place(b, { p: [x, Y, 0], s }), place(w, { p: [x, Y + b.userData.wokY * s, 0], s }));
    g.add(place(fire(11 + i, level > 0 ? 1 : 0.8), { p: [x, Y + b.userData.flameY * s, 0], s }));
    const food = wokFood(['prawn', 'kwayteow', 'sprout', 'egg'], { cooked: 1, seed: 3 + i });
    g.add(place(food, { p: [x, Y + (b.userData.wokY + w.userData.foodY) * s, 0], s: [1.25, 1.7, 1.25] }));
    if (i === 0) g.add(place(tossed(), { p: [x, Y + 0.2, 0], s: 1.15 }));
  });
  // ware: plates always; the rest arrives as the stall does better
  const put = (o, x, z, ry = 0, s = 1, y = Y) => g.add(place(o, { p: [x, y, z], r: [0, ry, 0], s }));
  put(plateStack(6), -1.08, -0.1, 0, 1.15);
  put(sauceBottle({ color: C.darkSoy }), -0.72, 0.2, 0, 1.25); put(sauceBottle({ color: C.chili, cap: C.plasticGreen }), -0.62, 0.12, 0, 1.25);
  if (level >= 3) { // trays of ingredients, tipped toward the customers
    ['prawnraw', 'prawn', 'egg', 'chive', 'sprout'].filter((id) => { try { pile(id); return true; } catch { return false; } }).slice(0, woks > 1 ? 1 : 2).forEach((id, i) => {
      const t = tray(); t.add(place(pile(id, { w: 0.38, d: 0.3 }), { p: [0, t.userData.foodY, 0] }));
      g.add(group([t], { p: [-0.3 + i * 0.5 - (woks > 1 ? 0.12 : 0), Y + 0.13, 0.1], r: [0.5, 0, 0], s: 0.98 }));
    });
    put(chopstickHolder(), -0.86, 0.33, 0, 1.25);
  }
  if (level >= 6) { put(luckyCat(), -1.08, 0.32, 0.3, 1.15); put(tipJar(), -0.6, -0.22, 0, 1.2); }
  if (level >= 9) put(orderBell(), 1.22, 0.38, 0, 1.0);

  const anchors = { counterY: Y, boss: [W / 2 + 0.52, 0, 0.02], wok: [xs[0], Y + 0.4, 0] };
  if (roof) {
    const zB = -0.95, yB = 3.04, run = 2.0, fall = 0.24, zF = zB + run, yF = yB - fall, at = (z) => yB - fall * (z - zB) / run;
    for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) {
      const h = at(z) - 0.03 - Y;
      g.add(part(cyl(0.036, 0.042, h, 12), C.wood, 'soft', { p: [s * (W / 2 - 0.07), Y + h / 2, z] }));
      g.add(part(cyl(0.056, 0.062, 0.09, 12), C.steelDark, 'metal', { p: [s * (W / 2 - 0.07), Y + 0.045, z] }));
    }
    for (const z of [-0.5, 0.5]) g.add(part(rbox(2.98, 0.06, 0.06, 0.018, 1), C.woodDark, 'soft', { p: [0, at(z) - 0.05, z] }));
    for (const s of [-1, 1]) g.add(part(rbox(0.05, 0.05, run - 0.06, 0.014, 1), C.woodDark, 'soft', { p: [s * (W / 2 - 0.07), (yB + yF) / 2 - 0.045, (zB + zF) / 2], r: [Math.atan2(fall, run), 0, 0] }));
    g.add(place(noShadow(awning({ stripes: 9, run, fall })), { p: [0, yB, zB] }));
    // the one bulb of the first evening
    const bx = 0.18, by = at(0.5) - 0.62;
    g.add(part(cyl(0.007, 0.007, 0.5, 6), C.iron, 'matte', { p: [bx, by + 0.3, 0.5] }), part(cyl(0.022, 0.03, 0.06, 12), C.iron, 'soft', { p: [bx, by + 0.075, 0.5] }));
    g.add(part(sph(0.06, 16, 12), day ? 0xfdf3d6 : 0xfff0c0, day ? 'gloss' : 'glow', { p: [bx, by, 0.5], s: [1, 1.15, 1] }));
    if (!day) g.add(glow(C.bulb, 0.95, 0.75, { p: [bx, by, 0.52] }));
    Object.assign(anchors, { sign: { z: 0.42, y: at(0.42) + 0.02 }, lights: [0, yF + 0.0, zF + 0.05], bulb: [bx, by, 0.6] });
  }
  bake(g);
  if (!day) for (const x of xs) g.add(glow(0xff9a3a, 0.9, 0.42, { p: [x, Y + 0.2, 0.42] }));
  g.add(steam(xs[0], Y + 0.62, 0.05, 1));
  g.userData.anchors = anchors;
  return g;
}

/* ----------------------------------------------------------------- people */

// Fold a figure's legs forward at the hip so that it sits. Works on the baked model.
function sitDown(c, a = 1.35) {
  const fig = c.getObjectByName('figure'), box3 = new THREE.Box3().setFromObject(c.getObjectByName('head'));
  const hip = 0.36 * (box3.min.y + 0.03), ca = Math.cos(a), sa = Math.sin(a);
  for (const m of fig.children) if (m.isMesh) {
    m.geometry = m.geometry.clone();
    const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), dy = y - hip; if (dy >= 0 || Math.hypot(pos.getX(i), 0) > 0.24) continue;
      const z = pos.getZ(i), ny = nor.getY(i), nz = nor.getZ(i);
      pos.setY(i, hip + dy * ca + z * sa); pos.setZ(i, -dy * sa + z * ca);
      nor.setY(i, ny * ca + nz * sa); nor.setZ(i, -ny * sa + nz * ca);
    }
  }
  const foot = c.getObjectByName('foot');
  if (foot) { const dy = foot.position.y - hip, z = foot.position.z; foot.position.y = hip + dy * ca + z * sa; foot.position.z = -dy * sa + z * ca; foot.rotation.x = -a; }
  return hip;
}

/** One of the game's customers. o: { x, z, y, ry, mood, seat (stool height: sits on it), wave, t } */
export function person(type, seed, o = {}) {
  const c = customer(type, seed), u = c.userData, t = o.t ?? seed * 1.7;
  u.setMood(o.mood || 'happy');
  for (let i = 0; i < 4; i++) u.update(t, 0.1);
  if (o.wave) { u.wave(); for (let i = 0; i < 12; i++) u.update(t, 0.033); }
  let y = o.y || 0;
  if (o.seat) y += o.seat - sitDown(c) + 0.075;
  return place(c, { p: [o.x || 0, y, o.z || 0], r: [0, o.ry || 0, 0] });
}
export function theBoss(outfit, o = {}) {
  const b = boss(outfit), u = b.userData;
  if (o.wave !== false) { u.wave(); for (let i = 0; i < 26; i++) u.update(0.4, 1 / 60); } else u.update(0.4, 0.1);
  return place(b, { p: [o.x || 0, o.y || 0, o.z || 0], r: [0, o.ry ?? 0.3, 0] });
}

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

// Goose-neck lamp over a sign: origin where it leaves the wall.
function swanLamp(on) {
  const g = group([
    part(sweep([[0, 0, 0], [0, 0.16, 0.06], [0, 0.2, 0.24], [0, 0.1, 0.36]], { rx: 0.016, radial: 7, tubular: 14 }), 0x24443c, 'soft'),
    part(lathe([[0.03, 0.11], [0.05, 0.1], [0.13, 0.0]].reverse(), 18), K.jade, 'gloss', { p: [0, 0.0, 0.37], r: [-0.25, 0, 0] }),
    part(sph(0.05, 10, 8), on ? 0xfff2cc : 0xf6f1e2, on ? 'glow' : 'gloss', { p: [0, 0.01, 0.37] }),
  ]);
  if (on) g.add(glow(0xffd9a0, 0.7, 0.6, { p: [0, 0, 0.42] }));
  return g;
}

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

/* -------------------------------------------------------- the shophouse */

const H = { W: 4.8, AH: 2.9, BH: 0.66, UH: 2.4, D: 4.4, piers: [-2.24, 0.42, 2.24] };
const F1 = H.AH + H.BH, TOP = F1 + H.UH;
export const HOUSE = { ...H, F1, TOP, signY: H.AH + H.BH / 2 + 0.02, wallSpot: [1.22, F1 + 1.3, 0.02], awningY: H.AH - 0.02 };

const PRICES = { kopi: ['咖啡 RM2.8', '拉茶 RM3', '咖椰吐司 RM4.5', '云吞面 RM8.5'], dai: ['清蒸鱼 RM38', '甘香蟹 RM45', '参巴虾 RM28', '肉骨茶 RM18'] };
export function priceBoard(w, h, lines) {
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
  const up = add(new THREE.BoxGeometry(W, H.UH, 0.34, 48, 24, 1).deleteAttribute('uv'), 0xffffff, 'matte', { p: [0, F1 + H.UH / 2, -0.17] });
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
    for (let i = 0; i < 7; i++) add(blob(0.085, { amp: 0.2, seed: i + 1, ws: 9, hs: 7 }), tn(i % 2 ? 0x4f9a4a : [0xf0568a, 0xe5342b, 0xffc832][i % 3], fade), 'soft', { p: [x - 0.36 + i * 0.12, F1 + 0.47 + (i % 2) * 0.03, 0.17 + (i % 3) * 0.03] });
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
  const side = new THREE.PlaneGeometry(H.D + 1.2, TOP, 20, 24).deleteAttribute('uv').rotateY(PI / 2); // lane wall, facing +x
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
    return noShadow(g), bake(g);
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
  for (const [o, x] of [[biscuitJar(), -0.5], [thermos(), -0.78], [milkTins(), -1.1], [cupStack(), -1.5]]) g.add(place(o, { p: [x, 0.945, zb + 0.78], s: 1.25 }));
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
  return noShadow(g), bake(g);
}

/* --------------------------------------------------------- the 酒楼 */

// One slope of a glazed hip roof. Origin: middle of the eave; it climbs toward -z over `run`
// to a ridge R wide, sagging as Chinese roofs do, its corners lifted.
const LIFT = 0.62;
const rise = (s, h) => h * (0.4 * s + 0.6 * s * s);
const cornerUp = (k, s) => LIFT * Math.pow(k, 7) * Math.pow(1 - s, 3);
function slope({ W, R, run, h, rows, color, deep }) {
  const nx = rows * 6, nk = 14, pos = [], col = [], idx = [], a = new THREE.Color(deep), b = new THREE.Color(color), hi = new THREE.Color(lighten(color, 0.35)), c = new THREE.Color();
  for (let j = 0; j <= nk; j++) for (let i = 0; i <= nx; i++) {
    const x = (i / nx - 0.5) * W, ax = Math.abs(x), sm = ax <= R / 2 ? 1 : (W / 2 - ax) / (W / 2 - R / 2 + 1e-6), s = (j / nk) * sm, ph = 0.5 - 0.5 * Math.cos((i / nx) * rows * TAU);
    pos.push(x, rise(s, h) + cornerUp(ax / (W / 2), s) + 0.055 * ph, -s * run);
    c.copy(a).lerp(b, 0.25 + 0.75 * ph).lerp(hi, 0.22 * ph * (0.5 + 0.5 * Math.sin(s * 46)));
    col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nk; j++) for (let i = 0; i < nx; i++) { const p = j * (nx + 1) + i, q = p + nx + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return part(g, null, 'gloss');
}
/** Glazed hip roof in the cart's turquoise with gold ridges. Origin: centre of the plan at eave height. */
function hipRoof({ W, D, R, h, rows = 34, bulbs = true, T }) {
  const g = group([], null, 'roof'), color = T.tone(0x24b0a0, 0.12), deep = T.tone(0x0c5a58, 0.1), gold = 0xf2b63a, runS = (W - R) / 2;
  const rowsS = Math.round(rows * D / W);
  g.add(place(slope({ W, R, run: D / 2, h, rows, color, deep }), { p: [0, 0, D / 2] }), place(slope({ W, R, run: D / 2, h, rows, color, deep }), { p: [0, 0, -D / 2], r: [0, PI, 0] }));
  for (const s of [-1, 1]) g.add(place(slope({ W: D, R: 0, run: runS, h, rows: rowsS, color, deep }), { p: [s * W / 2, 0, 0], r: [0, s * PI / 2, 0] }));
  // hips and ridge
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pts = [[W / 2 + 0.34, LIFT + 0.34, D / 2 + 0.34], [W / 2 + 0.16, LIFT + 0.12, D / 2 + 0.16]];
    for (let i = 0; i <= 8; i++) { const s = i / 8; pts.push([lerp(W / 2, R / 2, s), rise(s, h) + cornerUp(1, s) + 0.07, lerp(D / 2, 0, s)]); }
    g.add(part(sweep(pts.map(([x, y, z]) => [x * sx, y, z * sz]), { rx: 0.085, radial: 8, tubular: 34 }), gold, 'gloss'));
    g.add(part(sph(0.12, 12, 9), gold, 'gloss', { p: [sx * (W / 2 + 0.34), LIFT + 0.36, sz * (D / 2 + 0.34)] }));
    for (let i = 1; i <= 3; i++) { const s = 0.05 + i * 0.07; g.add(part(sph(0.075, 9, 7), C.lanternRed, 'gloss', { p: [sx * lerp(W / 2, R / 2, s), rise(s, h) + cornerUp(1, s) + 0.2, sz * lerp(D / 2, 0, s)], s: [1, 1.3, 1] })); }
  }
  g.add(part(rbox(R + 0.3, 0.3, 0.26, 0.06, 2), T.tone(K.cream, 0.1), 'soft', { p: [0, h + 0.1, 0] }), part(rbox(R + 0.42, 0.1, 0.32, 0.04, 2), gold, 'gloss', { p: [0, h + 0.28, 0] }), part(rbox(R + 0.36, 0.08, 0.3, 0.03, 1), gold, 'gloss', { p: [0, h - 0.04, 0] }));
  for (const s of [-1, 1]) g.add(part(sweep([[s * (R / 2 + 0.05), h + 0.2, 0], [s * (R / 2 + 0.35), h + 0.3, 0], [s * (R / 2 + 0.5), h + 0.62, 0], [s * (R / 2 + 0.3), h + 0.88, 0], [s * (R / 2 + 0.14), h + 0.68, 0]], { rx: (t) => lerp(0.13, 0.05, t), radial: 9, tubular: 26 }), gold, 'gloss'));
  // flaming pearl in the middle of the ridge
  g.add(part(lathe([[0.3, 0], [0.32, 0.06], [0.16, 0.12], [0.12, 0.2], [0.22, 0.26], [0, 0.28]], 22), gold, 'gloss', { p: [0, h + 0.32, 0] }), part(sph(0.24, 20, 14), 0xfff0b8, 'glow', { p: [0, h + 0.8, 0] }), glow(0xffc860, 1.7, 0.75, { p: [0, h + 0.8, 0.1] }));
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.6; g.add(part(cone(0.075, 0.3, 8), 0xff9a2c, 'glow', { p: [Math.sin(a) * 0.32, h + 0.8 + Math.cos(a) * 0.32, 0], r: [0, 0, -a] })); }
  // tile ends and a line of bulbs along the eaves, red boards under them
  for (const [len, ry, off, n] of [[W, 0, D / 2, rows], [D, PI / 2, W / 2, rowsS]]) for (const s of ry ? [1, -1] : [1]) {
    const e = group([], { r: [0, ry * s, 0] });
    for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * len, y = cornerUp(Math.abs(x) / (len / 2), 0); e.add(part(cyl(0.075, 0.075, 0.05, 12), gold, 'gloss', { p: [x, y + 0.03, off + 0.01], r: [PI / 2, 0, 0] })); if (bulbs && i % 2 === 0) e.add(part(sph(0.052, 8, 6), 0xfff0c0, 'glow', { p: [x, y - 0.09, off - 0.03] })); }
    e.add(part(sweep(Array.from({ length: 17 }, (_, i) => { const x = (i / 16 - 0.5) * len; return [x, cornerUp(Math.abs(x) / (len / 2), 0) - 0.05, off - 0.04]; }), { rx: 0.05, radial: 6, tubular: 40 }), K.lacquer, 'gloss'));
    g.add(e);
  }
  g.add(part(rbox(W - 0.5, 0.06, D - 0.5, 0.02, 1), 0x7c1a16, 'soft', { p: [0, -0.06, 0] }));
  return g;
}

// Painted bracket sets (斗拱) in a row under an eave, along x, centred, facing +z.
function brackets(w, n) {
  const g = group([]);
  g.add(part(rbox(w, 0.13, 0.1, 0.02, 1), 0x1c5fa8, 'soft', { p: [0, -0.2, 0] }), part(rbox(w, 0.035, 0.12, 0.01, 1), C.gold, 'gloss', { p: [0, -0.28, 0] }));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w;
    g.add(part(rbox(0.26, 0.08, 0.2, 0.02, 1), K.glaze, 'soft', { p: [x, -0.02, 0.08] }), part(rbox(0.15, 0.09, 0.15, 0.02, 1), C.gold, 'gloss', { p: [x, -0.1, 0.05] }), part(rbox(0.09, 0.09, 0.02, 0.01, 1), C.gold, 'gloss', { p: [x, -0.2, 0.055], r: [0, 0, PI / 4] }));
  }
  return g;
}
function column(h, r = 0.17) {
  return group([
    part(cyl(r, r * 1.05, h, 22), K.lacquer, 'gloss', { p: [0, h / 2, 0] }),
    part(lathe([[r * 1.75, 0], [r * 1.75, 0.1], [r * 1.35, 0.19], [r * 1.08, 0.33]], 22), C.gold, 'gloss'),
    part(lathe([[r, h - 0.42], [r * 1.18, h - 0.34], [r * 1.18, h - 0.26], [r * 1.5, h - 0.1], [r * 1.5, h]], 22), C.gold, 'gloss'),
    part(torus(r * 1.04, 0.022, 6, 22), C.gold, 'gloss', { p: [0, h * 0.32, 0], r: [PI / 2, 0, 0] }),
  ]);
}
// Lattice window glowing from inside, facing +z, centred.
function lattice(w, h) {
  const g = group([part(rbox(w + 0.16, h + 0.16, 0.08, 0.02, 1), K.lacquerDeep, 'gloss'), part(paintGrad(box(w, h, 0.03), 0xff9c3a, 0xffe09a, 'y'), null, 'glow', { p: [0, 0, 0.04] })]);
  const n = Math.round(w / 0.24), m = Math.round(h / 0.3);
  for (let i = 1; i < n; i++) g.add(part(box(0.028, h, 0.03), 0x8a1f18, 'soft', { p: [(i / n - 0.5) * w, 0, 0.065] }));
  for (let i = 1; i < m; i++) g.add(part(box(w, 0.028, 0.03), 0x8a1f18, 'soft', { p: [0, (i / m - 0.5) * h, 0.065] }));
  g.add(part(torus(Math.min(w, h) * 0.24, 0.026, 6, 24), C.gold, 'gloss', { p: [0, 0, 0.075] }), part(rbox(0.13, 0.13, 0.03, 0.01, 1), C.gold, 'gloss', { p: [0, 0, 0.075], r: [0, 0, PI / 4] }));
  return g;
}
function balcony(w) {
  const g = group([part(rbox(w, 0.09, 0.1, 0.02, 1), K.lacquer, 'gloss', { p: [0, 0.6, 0] }), part(rbox(w, 0.03, 0.12, 0.01, 1), C.gold, 'gloss', { p: [0, 0.655, 0] }), part(rbox(w, 0.07, 0.08, 0.02, 1), K.lacquer, 'gloss', { p: [0, 0.1, 0] })]);
  const n = Math.round(w / 0.3);
  for (let i = 0; i <= n; i++) g.add(part(rbox(0.05, 0.6, 0.06, 0.012, 1), K.lacquer, 'gloss', { p: [(i / n - 0.5) * (w - 0.05), 0.35, 0] }));
  for (let i = 0; i < n; i++) g.add(part(torus(0.085, 0.018, 6, 16), C.gold, 'gloss', { p: [((i + 0.5) / n - 0.5) * (w - 0.05), 0.35, 0] }));
  return g;
}

export const PALACE = { hw: 3.75, podium: 0.34, cols: [-3.55, -1.85, 1.85, 3.55], openTop: 5.0, eaveY: 6.5, signY: 5.72, floor2: 3.0, depth: 5.4 };
/**
 * 一锅端酒楼. Origin: middle of the front on the pavement, front plane at z = 0. The middle bay is
 * open two storeys high onto the hall. userData.spots: where its prizes go.
 */
export function palace(T) {
  const { hw, podium, cols, openTop, eaveY, floor2, depth } = PALACE, g = group([], null, 'palace'), add = (geo, color, kind, t) => { const m = part(geo, color, kind, t); g.add(m); return m; };
  const inner = cols[2] - 0.12, red = 0x9c1c1a, wallRed = 0xb5261f;
  // terrace with two steps and a red carpet
  add(rbox(hw * 2 + 0.7, podium, depth + 1.7, 0.03, 1), 0xcdbfa8, 'soft', { p: [0, podium / 2, -depth / 2 + 0.55] });
  add(rbox(hw * 2 + 0.76, 0.06, 0.1, 0.02, 1), 0xf0e4cc, 'soft', { p: [0, podium - 0.03, 1.4] });
  for (let i = 0; i < 2; i++) add(rbox(3.0, podium * (0.66 - i * 0.33), 0.34 * (i + 1), 0.02, 1), 0xdccfb8, 'soft', { p: [0, podium * (0.66 - i * 0.33) / 2, 1.4 + 0.17 * (i + 1)] });
  const carpet = (z0, z1, y, tilt = 0) => { add(rbox(1.7, 0.02, z1 - z0, 0.006, 1), 0x9c1414, 'matte', { p: [0, y, (z0 + z1) / 2], r: [tilt, 0, 0] }); for (const s of [-1, 1]) add(rbox(0.07, 0.024, z1 - z0, 0.006, 1), C.gold, 'soft', { p: [s * 0.77, y + 0.001, (z0 + z1) / 2], r: [tilt, 0, 0] }); };
  carpet(-3.4, 1.42, podium + 0.012); carpet(1.38, 2.14, podium * 0.52, Math.atan2(podium, 0.7)); carpet(2.08, 5.6, 0.014);

  // the hall
  g.add(checker(-hw + 0.1, hw - 0.1, -depth + 0.05, 0.1, podium + 0.004, 0.44, [0xe9d3a8, 0xb8402c], 'gloss'));
  add(paintGrad(box(hw * 2 - 0.2, openTop + 1, 0.1), 0xc53a22, 0x7c1614, 'y'), null, 'soft', { p: [0, (openTop + 1) / 2, -depth] });
  for (const s of [-1, 1]) add(paintGrad(box(0.1, openTop + 1, depth), 0xc9402a, 0x7c1614, 'y'), null, 'soft', { p: [s * (hw - 0.1), (openTop + 1) / 2, -depth / 2] });
  add(rbox(hw * 2 - 0.2, 0.14, 0.16, 0.03, 1), C.gold, 'gloss', { p: [0, podium + 0.95, -depth + 0.06] });
  for (let i = -3; i <= 3; i++) add(rbox(0.86, 0.7, 0.05, 0.02, 1), 0x7a1512, 'gloss', { p: [i * 1.02, podium + 0.48, -depth + 0.07] }), add(torus(0.17, 0.022, 6, 22), C.gold, 'gloss', { p: [i * 1.02, podium + 0.48, -depth + 0.1] });
  for (const x of [-1.95, 1.95]) g.add(place(column(openTop, 0.13), { p: [x, podium, -depth + 1.2] }));
  add(box(hw * 2 - 0.2, 0.1, depth), 0x8a1a16, 'soft', { p: [0, openTop + 0.62, -depth / 2] });

  // front: columns, side bays with an upper floor, lintels
  for (const x of cols) g.add(place(column(eaveY - podium - 0.3, 0.18), { p: [x, podium, 0.16] }));
  const mid = (cols[2] + cols[3]) / 2, bay = cols[3] - cols[2] - 0.3;
  for (const s of [-1, 1]) {
    const x = s * mid;
    add(rbox(bay + 0.36, 0.34, 0.3, 0.03, 1), wallRed, 'gloss', { p: [x, floor2 + 0.02, 0.02] });
    add(rbox(bay + 0.4, 0.05, 0.34, 0.015, 1), C.gold, 'gloss', { p: [x, floor2 - 0.13, 0.03] });
    add(box(bay + 0.3, eaveY - floor2 - 0.1, 0.12), wallRed, 'soft', { p: [x, (eaveY + floor2) / 2, -0.26] });
    g.add(place(lattice(1.2, 1.55), { p: [x, floor2 + 1.62, -0.17] }));
    // the skirt roof of the ground floor
    g.add(place(slope({ W: bay + 0.75, R: bay + 0.75, run: 0.85, h: 0.42, rows: 8, color: T.tone(0x24b0a0, 0.12), deep: T.tone(0x0c5a58, 0.1) }), { p: [x, floor2 + 0.16, 1.02] }));
    for (let i = 0; i < 8; i++) { const lx = ((i + 0.5) / 8 - 0.5) * (bay + 0.75); add(cyl(0.07, 0.07, 0.05, 12), 0xf2b63a, 'gloss', { p: [x + lx, floor2 + 0.19 + cornerUp(Math.abs(lx) / ((bay + 0.75) / 2), 0), 1.03], r: [PI / 2, 0, 0] }); }
    add(rbox(bay + 0.72, 0.07, 0.08, 0.02, 1), K.lacquer, 'gloss', { p: [x, floor2 + 0.1, 0.98] });
    g.add(place(balcony(bay + 0.1), { p: [x, floor2 + 0.52, 0.2] }));
    // ground floor: carved screen above head height, hall behind
    for (let i = 0; i < 5; i++) add(rbox(0.04, 0.42, 0.05, 0.01, 1), C.gold, 'gloss', { p: [x - 0.52 + i * 0.26, floor2 - 0.36, 0.06] });
    add(rbox(bay, 0.05, 0.06, 0.01, 1), C.gold, 'gloss', { p: [x, floor2 - 0.57, 0.06] });
    if (s < 0) { // the left bay is closed by a carved screen
      add(rbox(bay + 0.1, 0.62, 0.12, 0.02, 1), K.lacquerDeep, 'gloss', { p: [x, podium + 0.31, 0.0] });
      for (const k of [-1, 1]) add(torus(0.15, 0.02, 6, 20), C.gold, 'gloss', { p: [x + k * 0.33, podium + 0.32, 0.07] });
      g.add(place(lattice(bay - 0.12, 1.36), { p: [x, podium + 1.38, 0.0] }));
    }
  }
  // high lintel over the open middle, the wall that carries the plaque, brackets, the great roof
  add(rbox(cols[2] * 2 - 0.2, 0.3, 0.32, 0.04, 2), wallRed, 'gloss', { p: [0, openTop + 0.12, 0.04] });
  add(rbox(cols[2] * 2 - 0.2, 0.06, 0.36, 0.02, 1), C.gold, 'gloss', { p: [0, openTop - 0.03, 0.05] });
  add(box(cols[2] * 2, eaveY - openTop, 0.12), red, 'soft', { p: [0, (eaveY + openTop) / 2, -0.12] });
  g.add(place(brackets(hw * 2 - 0.1, 14), { p: [0, eaveY - 0.12, 0.26] }));
  for (const s of [-1, 1]) add(sweep([[s * (cols[2] - 0.16), openTop - 0.95, 0.1], [s * (cols[2] - 0.24), openTop - 0.5, 0.1], [s * (cols[2] - 0.55), openTop - 0.2, 0.1], [s * (cols[2] - 1.0), openTop - 0.08, 0.1]], { rx: 0.06, ry: 0.045, radial: 7, tubular: 16 }), C.gold, 'gloss');
  g.add(place(hipRoof({ W: hw * 2 + 2.0, D: depth + 2.5, R: 5.0, h: 2.1, T }), { p: [0, eaveY + 0.02, -depth / 2 + 0.1] }));

  // the wall on the lane side
  add(box(0.14, eaveY, depth + 0.1), T.tone(0xb02a22, 0.1), 'soft', { p: [hw - 0.02, eaveY / 2, -depth / 2 - 0.08] });
  add(box(0.2, 1.05, depth + 0.12), T.tone(0xcdbfa8, 0.2), 'soft', { p: [hw, 0.6, -depth / 2 - 0.08] });
  for (const y of [floor2 + 0.02]) { add(rbox(0.26, 0.22, depth + 0.16, 0.03, 1), wallRed, 'gloss', { p: [hw + 0.02, y, -depth / 2 - 0.05] }); add(rbox(0.3, 0.05, depth + 0.18, 0.015, 1), C.gold, 'gloss', { p: [hw + 0.02, y - 0.12, -depth / 2 - 0.05] }); }
  for (const z of [-1.25, -3.35]) for (const y of [2.0, floor2 + 1.6]) g.add(place(lattice(1.15, y > 3 ? 1.55 : 1.4), { p: [hw + 0.08, y, z], r: [0, PI / 2, 0] }));
  for (const z of [-2.3, -4.6]) g.add(place(column(eaveY - 0.3, 0.13), { p: [hw + 0.06, 0, z] }));
  return noShadow(g), bake(g);
}

/** A tub of kumquat, the lucky plant at the door. 1.25 tall. */
export function kumquat(seed = 1) {
  const R = rng(seed), g = group([part(lathe([[0, 0], [0.2, 0], [0.27, 0.2], [0.29, 0.38], [0.25, 0.42], [0.2, 0.38], [0, 0.38]], 20), 0xf7f2e4, 'gloss'), part(lathe([[0.262, 0.17], [0.284, 0.28]], 20), 0x2456a6, 'gloss'), part(rbox(0.3, 0.16, 0.02, 0.01, 1), C.lanternRed, 'soft', { p: [0, 0.24, 0.29] })], null, 'kumquat');
  for (let i = 0; i < 9; i++) { const v = i / 8, a = i * 2.4; g.add(part(blob(lerp(0.27, 0.15, v), { amp: 0.2, seed: i + seed, ws: 12, hs: 9 }), mix(0x2f7d3c, 0x4d9a44, R()), 'soft', { p: [Math.cos(a) * 0.17 * (1 - v), 0.58 + v * 0.62, Math.sin(a) * 0.17 * (1 - v)] })); }
  for (let i = 0; i < 30; i++) { const v = i / 29, a = i * 2.4, d = lerp(0.36, 0.13, v); g.add(part(sph(0.05, 9, 7), i % 4 ? 0xff9416 : 0xffb02a, 'glow', { p: [Math.cos(a) * d, 0.48 + v * 0.8, Math.sin(a) * d] })); }
  return bake(g);
}

/**
 * A southern lion with its two dancers, prancing: 2.3 long, 2.0 high. Origin: the ground under
 * its middle, head toward +z.
 */
export function lionDance() {
  const red = 0xe0261c, gold = 0xffc53a, fur = 0xfffaf0, ink = 0x17120f, g = group([], null, 'lion'), R = rng(6);
  const puffs = (n, at, r, color = fur, seed = 1) => { const o = group([]); for (let i = 0; i < n; i++) o.add(part(blob(r * lerp(0.85, 1.15, R()), { amp: 0.18, seed: seed + i, ws: 9, hs: 7 }), color, 'soft', { p: at(i / n, i) })); return o; };
  // cloth body over the second dancer: a rounded back in red with gold scales, fur along the hem
  const path = [[0, 1.28, 0.5], [0, 1.36, 0.05], [0, 1.26, -0.45], [0, 1.2, -0.9], [0, 1.06, -1.25]];
  const cloth = sweep(path, { rx: (t) => lerp(0.4, 0.31, t), ry: (t) => lerp(0.34, 0.25, t), radial: 22, tubular: 44 });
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

/** Fireworks in the sky, facing +z. */
export function firework(r, color, seed = 1) {
  const R = rng(seed), g = group([], null, 'firework'), hot = new THREE.Color(0xfff6dc), c = new THREE.Color(color), dim = new THREE.Color(darken(color, 0.55)), k = new THREE.Color();
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + R() * 0.1, len = r * lerp(0.72, 1, R()), t = (s) => [Math.cos(a) * len * s, Math.sin(a) * len * s - r * 0.16 * s * s, 0];
    for (let j = 0; j < 6; j++) { const s = 0.24 + j * 0.15; k.copy(dim).lerp(c, clamp(s * 1.4)).lerp(hot, clamp((s - 0.75) * 2.2)); g.add(part(sph(r * lerp(0.008, 0.021, s), 5, 4), k.getHex(), 'glow', { p: t(s) })); }
  }
  g.add(glow(color, r * 2.1, 0.36));
  return bake(g);
}

/** Rope stands along the carpet; n posts at the given z positions, x = side. */
export function ropeStands(x, zs) {
  const g = group([], null, 'ropes');
  for (const z of zs) g.add(part(lathe([[0, 0], [0.13, 0], [0.13, 0.03], [0.03, 0.06], [0.025, 0.78], [0.05, 0.82], [0.045, 0.88], [0, 0.92]], 16), C.gold, 'gloss', { p: [x, 0, z] }));
  for (let i = 0; i + 1 < zs.length; i++) g.add(part(sweep([[x, 0.76, zs[i]], [x, 0.56, (zs[i] + zs[i + 1]) / 2], [x, 0.76, zs[i + 1]]], { rx: 0.032, radial: 8, tubular: 14 }), C.lanternRed, 'soft'));
  return bake(g);
}
export { gasTank };
