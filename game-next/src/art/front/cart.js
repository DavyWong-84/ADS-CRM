// The cart that goes with the shop from the first evening to the restaurant's door: turquoise
// with gold and cream diamonds, under red and white stripes with scallops. The stripes keep
// their width (0.333) on every awning of the shop.
import { THREE, C, TAU, rng, lerp, part, group, place, bake, glow, rbox, cyl, sph, torus, sweep, slab, paintGrad, darken, lighten } from './shape.js';
import { plateStack, chopstickHolder, luckyCat, tipJar, orderBell, gasTank } from '../stall.js';
import { burner, wok, tray, sauceBottle } from '../cookware.js';
import { pile, wokFood } from '../food.js';
import { noShadow } from './walls.js';
import { pack, thin } from './pack.js';

const PI = Math.PI;
const disposeKit = (o) => o.traverse((m) => { if (m.geometry) m.geometry.dispose(); });
// The cart's own colours (src/art/stall.js) and the shop's.
export const K = {
  cart: 0x1fa091, cartDark: 0x14776d, worktop: 0x9aa6b0, frame: 0xb3261c, board: 0xffd23f,
  jade: 0x2f9b7a, jadeDeep: 0x1d6f59, cream: 0xf6ead0, teak: 0x8a5a36, timber: 0x5a3622,
  tileRed: 0xb4614a, tileCream: 0xf0e4c8, marble: 0xf3f0e8, vein: 0xb3bbc2, bentwood: 0x7a4a2a, cane: 0xd2a760,
  lacquer: 0xd0261e, lacquerDeep: 0x8f1a18, glaze: 0x1f9a8c, glazeDeep: 0x0f5f5c,
};
export const STRIPE = 1 / 3;

/* ----------------------------------------------------------------- awning */

// One tongue of the hanging edge: thin cloth, seen from both sides.
function scallop(w, band, tongue, color) {
  const n = 8, pos = [-w / 2, 0, 0, w / 2, 0, 0], idx = [];
  for (let i = 0; i <= n; i++) { const a = PI * (i / n); pos.push(-Math.cos(a) * w / 2, -band - Math.sin(a) * tongue, 0); }
  for (let i = 0; i < n; i++) idx.push(i < n / 2 ? 0 : 1, i + 2, i + 3);
  idx.push(0, 2 + n / 2, 1);
  const g = new THREE.BufferGeometry(), all = [...pos, ...pos.map((v, i) => (i % 3 === 2 ? -0.012 : v))], m = n + 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(all, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(all.map((v, i) => (i % 3 === 2 ? (i < m * 3 ? 1 : -1) : 0)), 3));
  g.setIndex([...idx, ...idx.map((v, i) => idx[i - (i % 3) + 2 - (i % 3)] + m)]);
  return part(g, color, 'matte');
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

// Kwayteow, egg and prawns in mid-air over the wok; one piece, so that it can hop.
function tossed() {
  const R = rng(31), g = group([], null, 'tossed');
  for (let i = 0; i < 15; i++) {
    const a = R() * TAU, r0 = R() * 0.12, h = lerp(0.12, 0.42, R()), dx = lerp(-0.16, 0.2, R());
    const pts = [0, 1, 2, 3].map((k) => { const t = k / 3; return [Math.cos(a + t * 1.6) * (r0 + t * 0.05) + dx * t, 0.04 + h * t + Math.sin(t * PI) * 0.05, Math.sin(a + t * 1.6) * (r0 + t * 0.05)]; });
    g.add(part(sweep(pts, { rx: 0.019, ry: 0.006, radial: 4, tubular: 8 }), i % 3 ? 0xe0a35a : 0xf3d9a2, 'gloss'));
  }
  for (const [x, y, z, a] of [[0.1, 0.42, 0.04, 0.4], [-0.14, 0.3, 0.06, 2.1], [0.2, 0.24, 0.05, 1.2]]) g.add(part(torus(0.034, 0.018, 7, 12, 4.2), 0xff7a4e, 'gloss', { p: [x, y, z], r: [0.2, 0.3, a] }));
  for (const [x, y, z] of [[-0.05, 0.47, 0.03], [0.24, 0.38, -0.02], [-0.18, 0.18, 0.09]]) g.add(part(sph(0.028, 6, 5), C.egg, 'gloss', { p: [x, y, z], s: [1.2, 0.8, 1] }));
  for (const [x, y, z, a] of [[0.04, 0.34, 0.1, 0.5], [-0.09, 0.4, 0.08, 1.4], [0.16, 0.14, 0.12, 2.2]]) g.add(part(cyl(0.007, 0.007, 0.085, 4), C.chive, 'gloss', { p: [x, y, z], r: [0.3, 0, a] }));
  return g;
}

// A ring of tongues of fire licking round the wok: orange outside, yellow and white within.
function fire(seed = 1, k = 1) {
  const R = rng(seed), g = group([], null, 'fire'), tongue = (r, h, lean) => sweep([[0, 0, 0], [0, h * 0.4, lean * 0.6], [0, h * 0.75, lean * 0.8], [0, h, lean * 0.55]], { rx: (t) => r * (t < 0.3 ? 0.65 + t * 1.2 : 1.02 * Math.pow(1 - (t - 0.3) / 0.7, 0.8) + 0.03), radial: 5, tubular: 5, caps: false });
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU + R() * 0.2, h = (i % 2 ? 0.2 : 0.29) * lerp(0.8, 1.2, R()) * k, r0 = 0.23, ry = PI / 2 - a;
    g.add(part(tongue(0.046, h, 0.15), i % 3 ? 0xff7a1a : 0xff4f16, 'glow', { p: [Math.cos(a) * r0, 0, Math.sin(a) * r0], r: [0, ry, 0] }));
    g.add(part(tongue(0.03, h * 0.62, 0.13), 0xffd640, 'glow', { p: [Math.cos(a) * (r0 + 0.03), 0, Math.sin(a) * (r0 + 0.03)], r: [0, ry, 0] }));
  }
  g.add(part(torus(0.2, 0.035, 6, 20), 0xfff0b0, 'glow', { p: [0, 0.02, 0], r: [PI / 2, 0, 0] }));
  return g;
}

/** What moves over the woks, standing where the cart stands: { fires, tossed, steam } (steam: two puffs that rise in turn). */
export function cooking({ woks = 1, day = false } = {}) {
  const Y = 0.92, xs = wokSpots(woks), s = 1.12, b = burner(), flame = b.userData.flameY * s, puff = () => group([[0, 0, 0.42, 0.3], [0.08, 0.26, 0.56, 0.2], [-0.04, 0.55, 0.7, 0.13], [0.1, 0.9, 0.85, 0.07]].map(([x, y, w, o]) => glow(0xffe9d2, w, o, { p: [x, y, 0] })), { p: [xs[0], Y + 0.62, 0.05] }, 'steam');
  disposeKit(b);
  return {
    fires: xs.map((x, i) => {
      const f = group([fire(11 + i)], { p: [x, Y + flame, 0], s });
      if (!day) f.add(glow(0xff9a3a, 0.8, 0.42, { p: [0, 0.2 - flame, 0.38] }));
      return pack(f);
    }),
    tossed: pack(group([tossed()], { p: [xs[0], Y + 0.2, 0], s: 1.15 })),
    steam: [pack(puff()), pack(puff())],
  };
}

const wokSpots = (woks) => (woks > 1 ? [0.82, 0.02] : [0.78]);

/**
 * The cart, without what moves (cooking) and what its owner earns (ware).
 * roof: with its own posts and awning. Origin: the middle of its body on the ground; the
 * counter is 2.7 x 1.16, 0.92 high, customers in front (+z), the 头家 at the right end.
 * userData.anchors: where the prizes go: sign { y, z } on the roof, lights [x, y, z].
 */
export function cart({ roof = true, woks = 1, day = false } = {}) {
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
  wokSpots(woks).forEach((x, i) => {
    const b = burner(), s = 1.12, w = wok(), food = wokFood(['prawn', 'kwayteow', 'sprout', 'egg'], { cooked: 1, seed: 3 + i });
    g.add(place(thin(b, 0.02), { p: [x, Y, 0], s }), place(thin(w, 0.02), { p: [x, Y + b.userData.wokY * s, 0], s }));
    g.add(place(thin(food, 0.014), { p: [x, Y + (b.userData.wokY + w.userData.foodY) * s, 0], s: [1.25, 1.7, 1.25] }));
  });
  put(g, plateStack(4), -1.08, -0.1, 0, 1.15);
  put(g, sauceBottle({ color: C.darkSoy }), -0.72, 0.2, 0, 1.25); put(g, sauceBottle({ color: C.chili, cap: C.plasticGreen }), -0.62, 0.12, 0, 1.25);

  const anchors = {};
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
  g.userData.anchors = anchors;
  return g;
}

/** What stands on the counter as the stall does better: trays, chopsticks (n > 0), the lucky cat and the tip jar (n > 1), the bell (n > 2). */
export function ware(n, woks = 1) {
  const g = group([], null, 'ware'), Y = 0.92;
  if (n > 0) { // trays of ingredients, tipped toward the customers
    ['prawn', 'egg'].slice(0, woks > 1 ? 1 : 2).forEach((id, i) => {
      const t = tray(); t.add(place(pile(id, { w: 0.38, d: 0.3 }), { p: [0, t.userData.foodY, 0] }));
      g.add(group([thin(t, 0.014)], { p: [-0.3 + i * 0.5 - (woks > 1 ? 0.12 : 0), Y + 0.13, 0.1], r: [0.5, 0, 0], s: 0.98 }));
    });
    put(g, chopstickHolder(), -0.86, 0.33, 0, 1.25);
  }
  if (n > 1) { put(g, luckyCat(), -1.08, 0.32, 0.3, 1.15); put(g, tipJar(), -0.6, -0.22, 0, 1.2); }
  if (n > 2) put(g, orderBell(), 1.22, 0.38, 0, 1.0);
  return bake(g);
}
// Something of the kitchen on the counter, with fewer points than it needs there.
const put = (g, o, x, z, ry = 0, s = 1) => g.add(place(thin(o, 0.012), { p: [x, 0.92, z], r: [0, ry, 0], s }));

/** The gas bottle behind the cart. */
export const gas = () => thin(gasTank(), 0.014);
