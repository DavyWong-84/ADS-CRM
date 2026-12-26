// Stage 1 set: the roadside wok stall (路边炒档). The cart / counter, the awning frame
// above it and the small props that dress the counter top.
//
// Everything is modelled for the cook's-side camera (from +Z, above): the worktop stays
// calm so food pops, and the frame keeps clear of the band where customers' heads and
// order slips appear.
import { BRIGHT } from '../upcoming.js';
import {
  THREE, C, TAU, rng, lerp, part, group, place, bake, dynamic, label, glow,
  rbox, cyl, sph, cone, torus, lathe, sweep, slab, capsule, blob, paintFn, paintGrad, mix, darken, lighten,
} from './kit.js';
import { D, trayColumns } from './dims.js';
import { sauceBottle, plate, burner, wok, tray } from './cookware.js';

// Colours the shared palette does not have.
const P = {
  worktop: BRIGHT ? 0x8f5a34 : 0x919da8, // renders mid-light under the warm key: dark woks and white plates both stand out
  cart: 0x1fa091, cartDark: 0x14776d, cartInside: 0x0f4f4a, // kopitiam turquoise
  signBoard: 0xffd23f, signFrame: 0xb3261c, signInk: '#c2241a',
  lanternHot: 0xffa436, lanternMid: 0xf2452a, lanternRib: 0xb81717,
  brass: 0xd9a441, hose: 0xff7a1a, glass: 0xd2ece6, note: 0x3aa36b,
  chalkboard: 0x23463c, chalk: '#fff6dc', rack: 0x5d6873, heat: 0xff8a2a,
};

// Layout of the frame above the counter.
const F = {
  postX: D.counterW / 2 + 0.03, // posts sit on the worktop's customer-side corners
  z: D.counterZ0 + 0.03, // plane of posts and ridge beam
  top: 2.75, // top of posts / ridge beam
  halfW: 1.53, // half width of the canvas
  stripes: 9, // odd, so both outer stripes are red
  reach: 1.32, // how far the canvas reaches toward the street
  fall: 0.24, // how much lower its street edge is
};

/* ---------------------------------------------------------------- helpers */

// The frame is lit "from below" by its own bulbs, so it must not throw shadows of the
// sun-like key light across the customers' faces.
function noShadow(o) {
  o.traverse((m) => { if (m.isMesh) m.castShadow = false; });
  return o;
}

// One scalloped flap of canvas hanging from y = 0 in the XY plane (thickness toward +Z):
// a straight band, then a half-round tongue.
function scallop(w, band, tongue, color) {
  const outline = [[-w / 2, 0]], n = 8;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (i / n);
    outline.push([-Math.cos(a) * w / 2, band + Math.sin(a) * tongue]);
  }
  outline.push([w / 2, 0]);
  const g = slab(outline, 0.014, 0, 1);
  g.rotateX(Math.PI / 2); // slab lies flat; stand it up so the outline's +z hangs down
  return part(g, color, 'matte');
}

// A row of n scallops along x, centred on the origin, alternating red / white like the stripes.
function valance(n, w, band, tongue) {
  const g = group([], null, 'valance');
  for (let i = 0; i < n; i++) {
    const color = i % 2 === 0 ? C.canvasRed : C.canvasWhite;
    g.add(place(scallop(w, band, tongue, color), { p: [(i - (n - 1) / 2) * w, 0, 0] }));
  }
  return g;
}

// Round red paper lantern hanging from its origin. Unlit ('glow') with a painted
// hot-centre gradient, so it reads as lit from inside in every style.
function lantern(r = 0.16) {
  const ry = r * 0.86, cy = -0.1 - ry, seg = 24, rings = 10, profile = [];
  for (let i = 0; i <= rings; i++) {
    const a = lerp(-1.32, 1.32, i / rings); // stop short of the poles: the caps close them
    profile.push([Math.cos(a) * r, cy + Math.sin(a) * ry]);
  }
  const body = lathe(profile, seg);
  const hot = new THREE.Color(P.lanternHot), mid = new THREE.Color(P.lanternMid), rib = new THREE.Color(P.lanternRib), c = new THREE.Color();
  paintFn(body, (x, y, z) => {
    const k = Math.abs(y - cy) / ry; // 0 at the equator, 1 at the poles
    c.copy(hot).lerp(mid, Math.min(1, k * 1.5));
    const column = Math.round((Math.atan2(z, x) / TAU) * seg);
    if (column % 3 === 0) c.lerp(rib, 0.75); // every third column is a bamboo rib
    return c.lerp(rib, Math.pow(k, 3) * 0.6);
  });
  const capR = Math.cos(1.32) * r + 0.012;
  return group([
    part(body, null, 'glow'),
    part(cyl(capR, capR, 0.04, 14), C.gold, 'soft', { p: [0, cy + ry * 0.97, 0] }),
    part(cyl(capR, capR, 0.04, 14), C.gold, 'soft', { p: [0, cy - ry * 0.97, 0] }),
    part(cyl(0.006, 0.006, 0.1, 5), C.iron, 'matte', { p: [0, -0.05, 0] }),
    part(sph(0.022, 8, 6), C.gold, 'soft', { p: [0, cy - ry - 0.035, 0] }),
    part(cyl(0.014, 0.028, 0.13, 8), C.lanternRed, 'matte', { p: [0, cy - ry - 0.11, 0] }),
    glow(0xff6a2a, r * 4.4, 0.55, { p: [0, cy, 0] }),
  ], null, 'lantern');
}

// Bare bulb on a wire, hanging from its origin; the bulb's centre is `drop` below.
function bulb(drop) {
  return group([
    part(cyl(0.006, 0.006, drop - 0.08, 5), C.iron, 'matte', { p: [0, -(drop - 0.08) / 2, 0] }),
    part(cyl(0.02, 0.028, 0.05, 10), C.iron, 'soft', { p: [0, -drop + 0.07, 0] }),
    part(sph(0.055, 14, 10), lighten(C.bulb, 0.35), 'glow', { p: [0, -drop, 0] }),
    glow(C.bulb, 0.52, 0.6, { p: [0, -drop, 0] }),
  ], null, 'bulb');
}

// Chunky toy cart wheel, axle along X, centred on the origin.
function cartWheel(r) {
  const side = { r: [0, 0, Math.PI / 2] };
  return group([
    part(torus(r - 0.05, 0.05, 8, 22), C.charcoal, 'soft', { r: [0, Math.PI / 2, 0] }),
    part(cyl(r - 0.07, r - 0.07, 0.04, 20), C.cream, 'soft', side),
    part(cyl(0.075, 0.075, 0.1, 14), C.plasticRed, 'soft', side),
    part(sph(0.045, 10, 6), C.gold, 'soft', { s: [1.5, 1, 1] }),
  ], null, 'wheel');
}

// Scale a label down (never up) so it is at most maxW wide.
function fitWidth(mesh, maxW) {
  const w = mesh.geometry.parameters.width;
  if (w > maxW) mesh.scale.setScalar(maxW / w);
  return mesh;
}

/* ---------------------------------------------------------------- counter */

// The cart. Origin = world origin of the stage: ground at y = 0, worktop top surface at
// y = D.counterY, x in ±(D.counterW / 2 + 0.06), z from D.counterZ0 to D.counterZ1.
// The worktop is deliberately plain; a ledge (0.045 high) runs along the customer edge.
export function stallCounter() {
  const Y = D.counterY, W = D.counterW + 0.12, Z0 = D.counterZ0, Z1 = D.counterZ1;
  const depth = Z1 - Z0, zc = (Z0 + Z1) / 2;
  const bw = D.counterW, bd = depth - 0.14, y0 = 0.2, bh = Y - 0.05 - y0, yc = y0 + bh / 2;
  const parts = [];

  // 'soft', not 'metal': a mirror-like top would pick up coloured sky blobs behind the food.
  if (BRIGHT) {
    // planks, each a little different, with a dark joint between them
    parts.push(part(rbox(W, 0.05, depth, 0.02, 1), darken(P.worktop, 0.45), 'soft', { p: [0, Y - 0.036, zc] }));
    const planks = 6, w = W / planks;
    for (let i = 0; i < planks; i++) parts.push(part(rbox(w - 0.012, 0.06, depth, 0.014, 1), [P.worktop, 0x99623a, 0x875330, 0x955f38, 0x8b5732, 0x9a633b][i], 'soft', { p: [(i - (planks - 1) / 2) * w, Y - 0.03, zc] }));
  } else parts.push(part(rbox(W, 0.06, depth, 0.022, 2), P.worktop, 'soft', { p: [0, Y - 0.03, zc] }));
  parts.push(part(rbox(W, 0.05, 0.06, 0.02, 2), lighten(C.steel, 0.3), 'metal', { p: [0, Y + 0.02, Z0 + 0.03] }));

  // body: three closed sides, open toward the cook with two storage bays
  const wall = 0.05;
  for (const sx of [-1, 1]) parts.push(part(rbox(wall, bh, bd, 0.02, 1), P.cart, 'soft', { p: [sx * (bw / 2 - wall / 2), yc, zc] }));
  parts.push(part(rbox(bw, bh, wall, 0.02, 1), P.cart, 'soft', { p: [0, yc, zc - bd / 2 + wall / 2] }));
  parts.push(part(rbox(bw - 0.04, bh - 0.04, 0.02, 0.005, 1), P.cartInside, 'matte', { p: [0, yc, zc - bd / 2 + wall + 0.01] }));
  parts.push(part(rbox(bw, 0.05, bd, 0.02, 1), P.cartDark, 'soft', { p: [0, y0 + 0.025, zc] }));
  parts.push(part(rbox(bw - 0.06, 0.03, bd - 0.08, 0.01, 1), C.steelDark, 'soft', { p: [0, y0 + 0.33, zc] }));
  parts.push(part(rbox(0.05, bh, 0.06, 0.02, 1), P.cartDark, 'soft', { p: [0, yc, zc + bd / 2 - 0.03] }));
  // cream band under the worktop and a steel kick rail, wrapped around the three closed sides
  for (const [y, h, color, kind] of [[Y - 0.13, 0.1, C.cream, 'soft'], [y0 + 0.02, 0.05, C.steelDark, 'metal']]) {
    for (const sx of [-1, 1]) parts.push(part(rbox(0.02, h, bd + 0.012, 0.008, 1), color, kind, { p: [sx * (bw / 2 + 0.004), y, zc] }));
    parts.push(part(rbox(bw + 0.028, h, 0.02, 0.008, 1), color, kind, { p: [0, y, zc - bd / 2 - 0.004] }));
  }
  parts.push(part(rbox(bw, 0.1, 0.03, 0.01, 1), C.cream, 'soft', { p: [0, Y - 0.13, zc + bd / 2 - 0.015] }));
  // a row of diamond tiles on the panel the customers face
  for (let i = -3; i <= 3; i++) {
    const tile = slab([[0, -0.11], [-0.11, 0], [0, 0.11], [0.11, 0]], 0.012, 0.004, 1);
    parts.push(part(tile, i % 2 ? C.cream : C.gold, 'gloss', { p: [i * 0.36, yc - 0.06, zc - bd / 2], r: [-Math.PI / 2, 0, 0] }));
  }

  // stock in the bays (only glimpsed from the game camera, but the cart must not look hollow)
  const zs = zc + bd / 2 - 0.3, lower = y0 + 0.05, upper = y0 + 0.345;
  const pot = lathe([[0, 0], [0.15, 0], [0.16, 0.015], [0.16, 0.19], [0.172, 0.196], [0.172, 0.206], [0.1, 0.225], [0, 0.23]], 18);
  parts.push(part(pot, lighten(C.steelDark, 0.25), 'metal', { p: [-0.9, upper, zs] }));
  parts.push(part(sph(0.03, 8, 6), C.charcoal, 'soft', { p: [-0.9, upper + 0.24, zs] }));
  const bucket = lathe([[0, 0], [0.11, 0], [0.145, 0.22], [0.155, 0.225], [0.155, 0.235], [0.13, 0.235], [0.1, 0.03], [0, 0.03]], 16);
  parts.push(part(bucket, C.plasticRed, 'soft', { p: [0.95, lower, zs] }));
  parts.push(part(blob(0.17, { squash: 0.62, amp: 0.12, seed: 4, ws: 12, hs: 8 }), C.cream, 'matte', { p: [-0.75, lower + 0.1, zs - 0.05], s: [1.3, 1, 1] }));
  parts.push(part(rbox(0.42, 0.2, 0.3, 0.03, 1), C.plasticBlue, 'soft', { p: [0.42, upper + 0.1, zs - 0.05] }));
  parts.push(part(rbox(0.36, 0.17, 0.3, 0.03, 1), C.plasticYellow, 'soft', { p: [-0.28, lower + 0.085, zs - 0.05] }));

  // running gear: two big wheels at the street end, two legs at the cook's end
  const wheelR = 0.3, wheelZ = Z0 + 0.5;
  for (const sx of [-1, 1]) {
    parts.push(place(cartWheel(wheelR), { p: [sx * (W / 2 + 0.07), wheelR, wheelZ] }));
    parts.push(part(rbox(0.07, y0 + 0.04, 0.07, 0.02, 1), C.steelDark, 'metal', { p: [sx * (bw / 2 - 0.12), (y0 + 0.04) / 2, Z1 - 0.22] }));
    parts.push(part(cyl(0.055, 0.065, 0.03, 12), C.charcoal, 'soft', { p: [sx * (bw / 2 - 0.12), 0.015, Z1 - 0.22] }));
  }
  parts.push(part(cyl(0.025, 0.025, W + 0.1, 8), C.iron, 'iron', { p: [0, wheelR, wheelZ], r: [0, 0, Math.PI / 2] }));

  return bake(group(parts, null, 'stallCounter'));
}

/* ------------------------------------------------------------------ frame */

// Everything above the counter, same origin as stallCounter(). Posts stand on the
// customer-side corners; the canvas reaches toward the street (-Z); the signboard stands
// on its street-side eave and faces the camera (+Z). Nothing hangs below y = 2.05
// between the posts. Casts no shadows.
// userData.update(t) sways the lanterns and bulbs.
export function stallFrame({ name = '炒粿条' } = {}) {
  const g = group([], null, 'stallFrame');
  const beamY = F.top - 0.035;

  // posts with a steel shoe on the worktop, ridge beam overhanging both ends for the lanterns
  for (const sx of [-1, 1]) {
    g.add(part(cyl(0.048, 0.054, F.top - D.counterY, 12), C.wood, 'soft', { p: [sx * F.postX, (F.top + D.counterY) / 2, F.z] }));
    g.add(part(cyl(0.07, 0.076, 0.1, 12), C.steelDark, 'metal', { p: [sx * F.postX, D.counterY + 0.05, F.z] }));
  }
  g.add(part(rbox(3.44, 0.07, 0.07, 0.02, 1), C.woodDark, 'soft', { p: [0, beamY, F.z] }));

  // canvas: one chunky board-like stripe each, sloping down toward the street
  const zHi = F.z + 0.08, zLo = F.z - F.reach, yHi = F.top + 0.045, yLo = yHi - F.fall;
  const run = zHi - zLo, len = Math.hypot(run, F.fall), tilt = -Math.atan2(F.fall, run);
  const sw = (F.halfW * 2) / F.stripes;
  const canvas = group([], { p: [0, (yHi + yLo) / 2, (zHi + zLo) / 2], r: [tilt, 0, 0] });
  for (let i = 0; i < F.stripes; i++) {
    const color = i % 2 === 0 ? C.canvasRed : C.canvasWhite;
    // a touch darker toward the street, so the roof reads as receding
    const stripe = paintGrad(rbox(sw, 0.035, len, 0.014, 1), darken(color, 0.16), color, 'z');
    canvas.add(part(stripe, null, 'matte', { p: [(i - (F.stripes - 1) / 2) * sw, 0, 0] }));
  }
  // liner: closes the grooves between the rounded stripes and gives the underside one colour
  canvas.add(part(rbox(F.halfW * 2 - 0.03, 0.02, len - 0.03, 0.008, 1), darken(C.canvasWhite, 0.25), 'matte', { p: [0, -0.006, 0] }));
  // rafters under the canvas, from each post to the street edge
  for (const sx of [-1, 1]) canvas.add(part(rbox(0.055, 0.055, len - 0.1, 0.015, 1), C.woodDark, 'soft', { p: [sx * F.postX, -0.045, 0] }));
  canvas.add(part(cyl(0.02, 0.02, F.halfW * 2 - 0.1, 8), C.woodDark, 'soft', { p: [0, -0.035, -len / 2 + 0.04], r: [0, 0, Math.PI / 2] }));
  g.add(canvas);
  // knee braces from post to rafter
  for (const sx of [-1, 1]) g.add(part(rbox(0.04, 0.04, 0.52, 0.012, 1), C.woodDark, 'soft', { p: [sx * F.postX, 2.5, F.z - 0.21], r: [Math.atan2(0.29, 0.42), 0, 0] }));

  // scalloped valance: street edge (what customers see), the two sides, and a short one
  // on the cook's edge so the camera gets a pretty top border above the signboard
  g.add(place(valance(F.stripes, sw, 0.07, 0.11), { p: [0, yLo + 0.01, zLo - 0.007] }));
  g.add(place(valance(F.stripes, sw, 0.045, 0.085), { p: [0, yHi + 0.01, zHi - 0.007] }));
  const sideN = 4;
  for (const sx of [-1, 1]) {
    const side = valance(sideN, len / sideN, 0.06, 0.1);
    g.add(place(side, { p: [sx * F.halfW - 0.007, (yHi + yLo) / 2 + 0.01, (zHi + zLo) / 2], r: [tilt, Math.PI / 2, 0] }));
  }

  // signboard: the yellow lightbox every Malaysian hawker has, red brush characters. It
  // stands on the street-side eave and leans back to face the game camera: on screen the
  // canvas below it is where the customers' order slips appear, so nothing may hang
  // under the ridge beam. Board and text are unlit so the name stays readable at night.
  const text = label([...name].join(' '), 0.36, { color: P.signInk, stroke: P.signInk, strokeW: 0.03, padX: 0.12, padY: 0.03 });
  fitWidth(text, D.counterW - 0.5);
  const textW = text.geometry.parameters.width * text.scale.x, boardH = 0.42;
  const ends = textW < 1.8 ? 0.22 : 0; // short names get a diamond ornament at each end of the board
  const boardW = textW + 0.16 + ends * 2;
  const sign = group([], null, 'sign');
  sign.add(part(rbox(boardW + 0.06, boardH, 0.04, 0.03, 2), P.signFrame, 'soft', { p: [0, 0, -0.008] }));
  sign.add(part(rbox(boardW, boardH - 0.06, 0.04, 0.02, 1), P.signBoard, 'glow'));
  sign.add(place(text, { p: [0, 0, 0.024] }));
  if (ends) {
    for (const sx of [-1, 1]) {
      const at = { p: [sx * (boardW / 2 - 0.16), 0, 0.019], r: [Math.PI / 2, 0, 0] };
      sign.add(part(slab([[0, -0.1], [-0.1, 0], [0, 0.1], [0.1, 0]], 0.01, 0.003, 1), P.signFrame, 'glow', at));
      sign.add(part(slab([[0, -0.048], [-0.048, 0], [0, 0.048], [0.048, 0]], 0.016, 0.003, 1), P.signBoard, 'glow', at));
    }
  }
  for (const sx of [-1, 1]) sign.add(part(cyl(0.016, 0.016, 0.22, 6), C.woodDark, 'soft', { p: [sx * (boardW / 2 - 0.22), -boardH / 2 - 0.08, -0.035] }));
  g.add(place(sign, { p: [0, yLo + boardH / 2 + 0.15, zLo + 0.12], r: [-0.42, 0, 0] }));

  // bulbs hang between the customer columns (their halos must not sit on an order slip);
  // lanterns hang outside the posts
  const pivotY = beamY - 0.035;
  const hangers = [];
  for (const x of [-0.43, 0.43]) hangers.push(dynamic(place(bulb(pivotY - 2.13), { p: [x, pivotY, F.z - 0.02] }), 'bulb'));
  for (const sx of [-1, 1]) hangers.push(dynamic(place(lantern(), { p: [sx * 1.62, pivotY, F.z] }), 'lantern'));
  for (const h of hangers) g.add(h);

  noShadow(g);
  bake(g);
  g.userData.update = (t) => {
    hangers.forEach((h, i) => {
      const heavy = h.name === 'lantern';
      h.rotation.z = Math.sin(t * (heavy ? 1.1 : 1.7) + i * 1.9) * (heavy ? 0.07 : 0.045);
      h.rotation.x = Math.sin(t * 0.8 + i * 1.3) * 0.025;
    });
  };
  return g;
}

/* ------------------------------------------------------------------ props */

// A stack of n (1..8) clean dinner plates, same size and rim as cookware.plate(). Origin
// on the surface under the stack. userData.topY = where the next plate would sit.
export function plateStack(n = 5) {
  n = Math.max(1, Math.min(8, Math.round(n)));
  const k = D.plateR / 0.2, pitch = 0.016;
  const W = C.ceramic, gap = darken(C.ceramic, 0.45), B = C.ceramicBlue;
  const profile = [[0, 0, W], [0.105, 0, W], [0.118, 0.006, W]];
  for (let i = 0; i < n; i++) {
    const y = i * pitch;
    // each plate shows its under-slope and lip; the step back in is the shadowed gap
    if (i > 0) profile.push([0.15, y + 0.016, gap]);
    profile.push([0.19, y + 0.03, W], [0.2, y + 0.036, W], [0.199, y + 0.041, W]);
  }
  const top = (n - 1) * pitch;
  profile.push([0.193, top + 0.0393, W], [0.193, top + 0.0393, B], [0.174, top + 0.0341, B], [0.174, top + 0.0341, W],
    [0.13, top + 0.022, W], [0.112, top + 0.016, W], [0, top + 0.016, W]);
  const seg = Math.min(24, Math.floor(1500 / (2 * (profile.length - 1)))); // tall stacks trade roundness for budget
  const g = group([part(lathe(profile.map(([r, y, c]) => [r * k, y * k, c]), seg), null, 'gloss')], null, 'plateStack');
  g.userData.topY = n * pitch * k;
  return bake(g);
}

// Soy, chilli and white pepper in a wire rack. 0.3 wide (x), 0.11 deep; origin under its centre.
export function sauceRack() {
  const a = 0.14, b = 0.05, h = 0.085, wire = lighten(C.steel, 0.2);
  const g = group([
    part(rbox(a * 2 + 0.02, 0.012, b * 2 + 0.02, 0.005, 1), C.steelDark, 'metal', { p: [0, 0.006, 0] }),
    part(sweep([[-a, h, -b], [a, h, -b], [a, h, b], [-a, h, b]], { rx: 0.005, radial: 5, tubular: 20, closed: true }), wire, 'metal'),
    place(sauceBottle({ color: C.darkSoy, cap: C.plasticRed }), { p: [-0.088, 0.012, 0] }),
    place(sauceBottle({ color: C.chili, cap: C.plasticGreen }), { p: [0, 0.012, 0] }),
  ], null, 'sauceRack');
  for (const [x, z] of [[-a, -b], [a, -b], [a, b], [-a, b]]) g.add(part(cyl(0.005, 0.005, h, 5), wire, 'metal', { p: [x * 0.93, h / 2, z * 0.86] }));
  const shaker = lathe([[0, 0], [0.03, 0], [0.034, 0.01], [0.03, 0.085], [0.026, 0.09, C.ceramic], [0.026, 0.09, C.steel], [0.026, 0.112, C.steel], [0.016, 0.122, C.steel], [0, 0.124, C.steel]].map(([r, y, c]) => [r, y, c ?? C.ceramic]), 14);
  g.add(part(shaker, null, 'gloss', { p: [0.09, 0.012, 0] }));
  return bake(g);
}

// Bamboo tube bristling with red-topped chopsticks: 0.1 across (0.2 with the sticks),
// 0.27 tall; origin under its centre.
export function chopstickHolder() {
  const R = rng(11), r = 0.05, h = 0.12;
  const tube = lathe([[0, 0], [r - 0.004, 0], [r, 0.006], [r, 0.05, C.bamboo], [r + 0.004, 0.054, C.woodDark], [r, 0.058, C.bamboo], [r, h], [r - 0.008, h], [r - 0.008, h - 0.02, C.woodDark], [0, h - 0.02, C.woodDark]].map(([x, y, c]) => [x, y, c ?? C.bamboo]), 18);
  const g = group([part(tube, null, 'soft')], null, 'chopstickHolder');
  const ivory = new THREE.Color(C.cream), red = new THREE.Color(C.lanternRed), len = 0.25;
  for (let i = 0; i < 8; i++) {
    const stick = cyl(0.008, 0.0055, len, 5);
    paintFn(stick, (x, y) => (y > len * 0.2 ? red : ivory));
    // every stick stands on the tube floor and leans out a little in its own direction
    const az = (i / 8) * TAU + R(), lean = lerp(0.06, 0.2, R()), foot = 0.018;
    const s = part(stick, null, 'gloss', { p: [0, len / 2, 0] });
    g.add(group([s], { p: [Math.cos(az) * foot, 0.02, Math.sin(az) * foot], r: [Math.sin(az) * lean, 0, -Math.cos(az) * lean] }));
  }
  return bake(g);
}

// 招财猫. Faces +Z, sits on a red cushion (0.22 x 0.18), 0.33 tall; origin under the
// cushion's centre. The raised paw is the dynamic node 'paw'; userData.update(t) makes it beckon.
export function luckyCat() {
  const white = C.ceramic, g = group([], null, 'luckyCat');
  g.add(part(rbox(0.22, 0.035, 0.18, 0.016, 1), C.lanternRed, 'soft', { p: [0, 0.0175, 0] }));
  g.add(part(sph(0.088, 16, 10), white, 'gloss', { p: [0, 0.115, 0], s: [1, 1.05, 0.92] }));
  g.add(part(sph(0.082, 16, 12), white, 'gloss', { p: [0, 0.228, 0.005], s: [1.14, 0.95, 1] }));
  for (const sx of [-1, 1]) {
    g.add(part(cone(0.034, 0.055, 10), white, 'gloss', { p: [sx * 0.058, 0.305, 0], r: [0, 0, -sx * 0.3] }));
    g.add(part(cone(0.02, 0.036, 8), C.lanternRed, 'soft', { p: [sx * 0.057, 0.301, 0.012], r: [0, 0, -sx * 0.3] }));
    // happy closed eyes "^ ^", blush, hind paws
    g.add(part(torus(0.016, 0.0048, 4, 8, Math.PI), C.charcoal, 'soft', { p: [sx * 0.036, 0.236, 0.077], r: [-0.15, sx * 0.4, 0] }));
    g.add(part(sph(0.015, 8, 5), 0xff9a9a, 'soft', { p: [sx * 0.058, 0.208, 0.062], s: [1, 0.7, 0.5] }));
    g.add(part(sph(0.033, 10, 6), white, 'gloss', { p: [sx * 0.05, 0.062, 0.07], s: [1, 0.8, 1.2] }));
  }
  g.add(part(sph(0.0095, 8, 5), C.lanternRed, 'gloss', { p: [0, 0.213, 0.084] }));
  // calico patches
  g.add(part(sph(0.036, 8, 5), C.melamineOrange, 'gloss', { p: [-0.045, 0.283, 0.012], s: [1, 0.5, 1] }));
  g.add(part(sph(0.034, 8, 5), C.charcoal, 'gloss', { p: [0.03, 0.13, -0.075], s: [1, 1, 0.5] }));
  g.add(part(sph(0.03, 8, 6), white, 'gloss', { p: [0.03, 0.07, -0.085] })); // stub tail
  // collar, bell, and the gold coin held against the belly
  g.add(part(torus(0.064, 0.013, 6, 18), C.lanternRed, 'soft', { p: [0, 0.172, 0.004], r: [Math.PI / 2, 0, 0] }));
  g.add(part(sph(0.021, 10, 6), C.gold, 'gloss', { p: [0, 0.158, 0.074] }));
  g.add(part(cyl(0.043, 0.043, 0.014, 16), C.gold, 'gloss', { p: [0.022, 0.095, 0.083], r: [Math.PI / 2 - 0.2, 0, 0.25], s: [0.8, 1, 1.25] }));
  g.add(part(capsule(0.023, 0.045, 4, 10), white, 'gloss', { p: [0.066, 0.115, 0.058], r: [0.5, 0, 0.9] }));
  // beckoning arm: pivots at the shoulder, paw up beside the ear
  const arm = group([
    part(capsule(0.024, 0.085, 4, 10), white, 'gloss', { p: [0, 0.055, 0] }),
    part(sph(0.031, 10, 6), white, 'gloss', { p: [0, 0.118, 0.008], s: [1, 0.9, 1.1] }),
    part(sph(0.014, 8, 5), 0xff9a9a, 'soft', { p: [0, 0.12, 0.034], s: [1, 1, 0.5] }),
  ], { p: [-0.088, 0.165, 0.02] });
  dynamic(arm, 'paw');
  g.add(arm);
  bake(g);
  const wave = (t) => { arm.rotation.x = 0.28 + Math.sin(t * 3.2) * 0.3; arm.rotation.z = 0.12; };
  wave(0);
  g.userData.update = wave;
  return g;
}

// Glass tip jar: coins stacked inside, a heap of coins and two ringgit notes on top.
// 0.14 across, 0.25 tall, label facing +Z; origin under its centre.
export function tipJar() {
  const gold = mix(C.gold, P.glass, 0.12), goldDark = darken(gold, 0.25);
  const profile = [[0, 0, gold], [0.058, 0, gold]];
  // glass is opaque in this art style, so the coins "inside" are painted bands on the wall
  for (let i = 0; i <= 6; i++) profile.push([0.07, 0.012 + i * 0.012, i % 2 ? goldDark : gold]);
  profile.push([0.07, 0.084, P.glass], [0.066, 0.108, P.glass], [0.056, 0.122, P.glass], [0.056, 0.136, P.glass],
    [0.063, 0.14, P.glass], [0.061, 0.148, P.glass], [0.05, 0.146, P.glass], [0.05, 0.13, gold], [0, 0.134, gold]);
  const g = group([part(lathe(profile, 20), null, 'gloss')], null, 'tipJar');
  g.add(part(blob(0.042, { squash: 0.5, amp: 0.1, seed: 3, ws: 10, hs: 6 }), C.gold, 'gloss', { p: [0, 0.138, 0] }));
  const R = rng(5);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + R(), color = i % 2 ? lighten(C.steel, 0.3) : C.gold;
    g.add(part(cyl(0.02, 0.02, 0.006, 10), color, 'gloss', { p: [Math.cos(a) * 0.026, 0.152 + R() * 0.008, Math.sin(a) * 0.026], r: [(R() - 0.5) * 0.9, 0, (R() - 0.5) * 0.9] }));
  }
  g.add(part(rbox(0.06, 0.11, 0.005, 0.002, 1), P.note, 'matte', { p: [-0.018, 0.19, -0.014], r: [0.15, 0.3, 0.3] }));
  g.add(part(rbox(0.06, 0.1, 0.005, 0.002, 1), C.plasticBlue, 'matte', { p: [0.02, 0.185, -0.022], r: [0.1, -0.25, -0.28] }));
  g.add(label('小费', 0.05, { color: P.signInk, bg: '#fff8e8', lit: true, t: { p: [0, 0.05, 0.072] } }));
  return bake(g);
}

// Brass counter bell on a black base: 0.16 across, 0.125 tall; origin under its centre.
export function orderBell() {
  const base = lathe([[0, 0], [0.074, 0], [0.082, 0.006], [0.082, 0.016], [0.074, 0.024], [0.06, 0.024]], 22);
  const dome = lathe([[0.068, 0.02], [0.067, 0.036], [0.058, 0.058], [0.04, 0.076], [0.018, 0.085], [0, 0.087]], 22);
  return bake(group([
    part(base, C.charcoal, 'gloss'),
    part(dome, C.gold, 'metal'),
    part(cyl(0.007, 0.007, 0.03, 8), C.steelDark, 'metal', { p: [0, 0.098, 0] }),
    part(sph(0.015, 10, 6), C.charcoal, 'gloss', { p: [0, 0.115, 0], s: [1, 0.7, 1] }),
  ], null, 'orderBell'));
}

// The hawker's "Good Morning" towel, folded. 0.26 wide (x), 0.16 deep; origin under its centre.
export function towel() {
  const w = 0.26, d = 0.16;
  const g = group([
    part(rbox(w, 0.02, d, 0.01, 2), C.ceramic, 'matte', { p: [0, 0.01, 0] }),
    part(rbox(w - 0.012, 0.02, d - 0.008, 0.01, 2), lighten(C.ceramic, 0.3), 'matte', { p: [0.004, 0.026, -0.003], r: [0, 0.04, 0] }),
  ], null, 'towel');
  // woven stripes near both short ends, wrapped over the fold
  for (const sx of [-1, 1]) {
    g.add(part(rbox(0.016, 0.022, d - 0.006, 0.008, 1), C.lanternRed, 'matte', { p: [sx * (w / 2 - 0.03), 0.0265, -0.003], r: [0, 0.04, 0] }));
    g.add(part(rbox(0.007, 0.022, d - 0.006, 0.003, 1), C.plasticBlue, 'matte', { p: [sx * (w / 2 - 0.048), 0.0265, -0.003], r: [0, 0.04, 0] }));
  }
  g.add(label('祝君早安', 0.05, { color: P.signInk, lit: true, padX: 0.05, padY: 0.02, t: { p: [0, 0.0372, 0], r: [-Math.PI / 2, 0, 0.04] } }));
  return bake(g);
}

// Blue LPG cylinder standing on the ground beside the cart: 0.34 across, 0.66 tall,
// origin under its centre. The hose drops to the ground and runs off toward +X, ending
// 0.56 from the centre (turn the tank so that end disappears under the cart).
export function gasTank() {
  const blue = C.plasticBlue, dark = darken(blue, 0.3), band = C.cream;
  const body = lathe([
    [0, 0.03, dark], [0.12, 0.03, dark], [0.158, 0.07, blue], [0.17, 0.12, blue], [0.17, 0.25, blue], [0.17, 0.25, band],
    [0.17, 0.34, band], [0.17, 0.34, blue], [0.17, 0.42, blue], [0.155, 0.49, blue], [0.1, 0.535, blue], [0, 0.545, blue],
  ], 24);
  const foot = lathe([[0.125, 0.07], [0.135, 0.07], [0.135, 0], [0.125, 0], [0.125, 0.07]], 20);
  const collar = lathe([[0.088, 0.5], [0.1, 0.5], [0.1, 0.63], [0.094, 0.636], [0.088, 0.63], [0.088, 0.5]], 20);
  const hose = sweep([[0.03, 0.615, 0], [0.1, 0.68, 0.01], [0.2, 0.64, 0.03], [0.26, 0.4, 0.05], [0.29, 0.1, 0.05], [0.36, 0.026, 0.03], [0.56, 0.022, 0]], { rx: 0.018, radial: 6, tubular: 20 });
  return bake(group([
    part(body, null, 'gloss'),
    part(foot, dark, 'soft'),
    part(collar, dark, 'soft'),
    part(cyl(0.022, 0.028, 0.07, 10), P.brass, 'metal', { p: [0, 0.57, 0] }),
    part(cyl(0.04, 0.04, 0.03, 12), C.plasticRed, 'soft', { p: [0, 0.615, 0] }),
    part(hose, P.hose, 'soft'),
    part(slab([[0, -0.05], [-0.05, 0], [0, 0.05], [0.05, 0]], 0.006, 0.002, 1), C.plasticRed, 'soft', { p: [0, 0.295, 0.168], r: [Math.PI / 2, 0, 0] }),
  ], null, 'gasTank'));
}

// Small standing price board facing +Z, leaning back a little: 0.32 wide, 0.13 deep,
// about 0.1 + 0.064 per line tall; origin under its centre. Up to 4 lines, each shrunk
// to fit the board.
export function menuBoard(lines = ['炒粿条 RM8', '福建面 RM9']) {
  lines = lines.slice(0, 4);
  const w = 0.32, lineH = 0.058, pitch = 0.064, head = 0.05, h = head + lines.length * pitch + 0.045;
  const lean = -0.2;
  const board = group([
    part(rbox(w, h, 0.022, 0.012, 1), C.wood, 'soft', { p: [0, h / 2, 0] }),
    part(rbox(w - 0.036, h - 0.036, 0.022, 0.006, 1), P.chalkboard, 'matte', { p: [0, h / 2, 0.003] }),
    // red header strip with a gold stud: reads as "menu" even when the text is a few pixels
    part(rbox(w - 0.036, head, 0.022, 0.006, 1), C.lanternRed, 'soft', { p: [0, h - 0.018 - head / 2, 0.005] }),
    part(sph(0.012, 8, 5), C.gold, 'soft', { p: [0, h - 0.018 - head / 2, 0.017], s: [1, 1, 0.5] }),
  ], { p: [0, 0.012, 0.02], r: [lean, 0, 0] });
  lines.forEach((text, i) => {
    const line = label(text, lineH, { color: i % 2 ? P.chalk : '#ffd76a', padX: 0.05, padY: 0.02 });
    board.add(place(fitWidth(line, w - 0.06), { p: [0, h - 0.018 - head - 0.012 - pitch * (i + 0.5), 0.0155] }));
  });
  const g = group([board], null, 'menuBoard');
  // back prop leg, so it visibly stands by itself
  g.add(part(rbox(0.05, h * 0.9, 0.014, 0.005, 1), C.woodDark, 'soft', { p: [0, h * 0.44, -0.06], r: [0.22, 0, 0] }));
  for (const sx of [-1, 1]) g.add(part(rbox(0.03, 0.016, 0.11, 0.006, 1), C.woodDark, 'soft', { p: [sx * (w / 2 - 0.03), 0.008, -0.01] }));
  return bake(g);
}

/* -------------------------------------------------------------- hold rack */

// 保温架: a slim warming shelf with n plate positions along x (`pitch` apart, centred on
// x = 0). Origin on the counter top under its centre; 0.5 deep (z).
// userData.slots = x of each position, userData.plateY = where a plate's origin goes,
// userData.topY = height of the flat shelf between positions.
export function holdRack(n = 3, pitch = 0.86) {
  n = Math.max(1, Math.min(3, Math.round(n)));
  const topY = 0.02, plateY = 0.024, depth = 0.5, w = (n - 1) * pitch + 0.56;
  const slots = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * pitch);
  const g = group([
    part(rbox(w, topY, depth, 0.01, 2), P.rack, 'soft', { p: [0, topY / 2, 0] }),
    // heating element glowing along the customer edge: the "this shelf keeps food warm" cue
    part(rbox(w - 0.1, 0.012, 0.014, 0.005, 1), P.heat, 'glow', { p: [0, topY + 0.003, -depth / 2 + 0.014] }),
  ], null, 'holdRack');
  const rim = lighten(C.steel, 0.1), well = darken(P.rack, 0.22);
  // walked from the outside in, so the surface faces up: raised ring, then the dished well
  const dish = [[0.236, 0.016, rim], [0.231, 0.029, rim], [0.221, 0.033, rim], [0.209, 0.029, rim], [0.209, 0.029, well], [0.2, plateY, well], [0, plateY - 0.002, well]];
  for (const x of slots) g.add(part(lathe(dish, 28), null, 'soft', { p: [x, 0, 0] }));
  bake(g);
  Object.assign(g.userData, { slots, plateY, topY });
  return g;
}

/* -------------------------------------------------------------------- dev */

// Dev only: the whole stall dressed for a screenshot (counter, frame, props and the
// cooking kit placed by dims.js), to judge the set from the game camera.
export function _devStall() {
  const Y = D.counterY, g = group([], null, 'devStall');
  const frame = stallFrame();
  g.add(stallCounter(), frame);
  const put = (o, x, y, z, ry = 0) => { g.add(place(o, { p: [x, y, z], r: [0, ry, 0] })); return o; };

  const rack = put(holdRack(3), 0, Y, D.passZ);
  const onRack = Y + rack.userData.topY;
  put(plate(), D.passX[0], Y + rack.userData.plateY, D.passZ);
  put(plate(), D.passX[2], Y + rack.userData.plateY, D.passZ);
  for (const x of D.wokX) {
    const b = put(burner(), x, Y, D.wokZ);
    put(wok(), x, Y + b.userData.wokY, D.wokZ);
  }
  const cols = trayColumns(5);
  D.trayZ.forEach((z, row) => cols.forEach((x, i) => {
    if (row === 1 && i === 4) put(plateStack(6), x, Y, z);
    else put(tray(), x, Y, z);
  }));

  const cat = put(luckyCat(), -0.43, onRack, D.passZ - 0.02);
  put(orderBell(), 0.43, onRack, D.passZ + 0.02);
  put(sauceRack(), -1.25, Y, -0.3, Math.PI / 2);
  put(chopstickHolder(), 1.26, Y, -0.42);
  put(tipJar(), 1.26, Y, -0.16);
  put(menuBoard(), -1.2, Y, 0.02, 0.25);
  put(towel(), 0.3, Y, D.counterZ1 - 0.09);
  put(gasTank(), -1.75, 0, 1.1);

  g.userData.update = (t, dt) => { frame.userData.update(t, dt); cat.userData.update(t, dt); };
  return g;
}
