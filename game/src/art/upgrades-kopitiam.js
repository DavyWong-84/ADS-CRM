// Bought upgrades of stage 2 (茶室) as things in the shop: see upgrades.js for the contract.
//
// Where there is room for them in the cook's view: the strip of worktop in front of the grill
// and the pots, on the stations themselves, the gaps in the warming shelf's row, the left-hand
// post, the hall behind the customers and the air above the canopy (the order slips are drawn
// over that; where nobody is waiting the fans show in full).
import {
  C, TAU, rng, lerp, part, group, place, bake, dynamic, label, fontsReady,
  rbox, box, cyl, sph, torus, lathe, sweep, slab, blob, paintFn, darken, lighten,
} from './kit.js';
import { D } from './dims.js';
import { flames } from './upgrades-hawker.js';

// Colours the shared palette does not have.
const P = {
  pan: 0x2f2c34, panEdge: 0x67616d, bark: 0x3a2b26, barkDark: 0x1d1718, ember: 0xff6a1c, emberHot: 0xffc04a, brass: 0xe0a43a,
  steel: 0xe6ecef, steelDark: 0xa3adb5, copper: 0xd9773f, copperLight: 0xffb27c, grip: 0xb8622e,
  marble: 0xf7f4ec, marbleEdge: 0xd9d6cf, vein: 0xaab4bd, timber: 0x6b3a22, bentwood: 0x9a5426, cane: 0xe8bd72,
  jute: 0xcfa468, juteDark: 0x9a7440, bean: 0x4a2413, beanDark: 0x2c140b, beanShine: 0x8a5230,
  kaya: 0x94742a, kayaLight: 0xb98f38, glass: 0xe4f3ee, gingham: 0xe2473a, pandan: 0x3f9d4b, coconut: 0x7a4a2a,
  lacquer: 0x20262b, goldInk: '#ffd45e',
};

const Y = D.counterY;
const POST_X = D.counterW / 2 + 0.03, POST_Z = D.counterZ0 + 0.03; // the posts of kopitiam.js

// Have the display font ready for the plaque.
fontsReady('快手');

const still = (o) => { o.traverse((m) => { m.castShadow = false; }); return o; };

/* --------------------------------------------------------------- charcoal */

// 荔枝木炭: a draught pan of glowing lychee-wood charcoal pushed in at the foot of a fire.
// Origin = its middle on the worktop. Level 2 is heaped in two layers, has a brass front with
// a handle and burns with taller flames.
const LOG_TONGUE = [[0, 0.7, 0xff5a1a], [0.22, 1, 0xffa22e], [0.5, 0.84, 0xffe27a], [0.78, 0.46, 0xffa52e]];
function emberPan(level, w) {
  const big = level >= 2, d = 0.15, g = group([
    part(box(w, 0.02, d), P.pan, 'iron', { p: [0, 0.012, 0] }),
    part(rbox(w, 0.05, 0.022, 0.009, 1), big ? P.brass : P.panEdge, 'iron', { p: [0, 0.028, d / 2 - 0.004] }),
  ], null, 'emberPan');
  for (const sx of [-1, 1]) g.add(part(box(0.022, 0.045, d), big ? P.brass : P.panEdge, 'iron', { p: [sx * (w / 2 - 0.009), 0.026, 0] }));
  if (big) g.add(part(torus(0.036, 0.009, 5, 10, Math.PI), P.brass, 'iron', { p: [0, 0.03, d / 2 + 0.006], r: [Math.PI / 2, 0, 0] }));

  // charcoal sticks: ridged black bark, the sawn ends and the bed below them glow
  const R = rng(big ? 5 : 3), glowing = [], n = Math.round(w / 0.125), pitch = (w - 0.05) / n;
  const bed = box(w - 0.04, 0.01, d - 0.03);
  bed.translate(0, 0.028, 0);
  glowing.push(paintFn(bed, () => P.ember));
  const stick = (x, y, z, len, r, ry) => {
    const bark = cyl(r, r, len, 7);
    paintFn(bark, (vx, vy, vz, i) => (i % 2 ? P.bark : P.barkDark));
    g.add(part(bark, null, 'iron', { p: [x, y, z], r: [0, ry, Math.PI / 2] }));
    for (const s of [-1, 1]) {
      const end = cyl(r * 0.8, r * 0.8, 0.006, 7);
      paintFn(end, () => (s > 0 ? P.emberHot : P.ember));
      end.rotateZ(Math.PI / 2); end.translate(s * (len / 2 + 0.002), 0, 0); end.rotateY(ry); end.translate(x, y, z);
      glowing.push(end);
    }
  };
  for (let i = 0; i < n; i++) for (const z of [-0.036, 0.032]) stick((i - (n - 1) / 2) * pitch, 0.052, z, pitch * 0.8, lerp(0.023, 0.028, R()), (R() - 0.5) * 0.3);
  if (big) for (let i = 0; i < n - 1; i++) stick((i - (n - 2) / 2) * pitch, 0.094, lerp(-0.012, 0.008, R()), pitch * 0.86, lerp(0.025, 0.029, R()), (R() - 0.5) * 0.7);

  const spots = [], m = big ? n * 2 + 1 : n + 1;
  for (let i = 0; i < m; i++) {
    spots.push({ x: lerp(-w / 2 + 0.04, w / 2 - 0.04, i / (m - 1)), y: big ? 0.05 : 0.04, z: i % 2 ? 0.034 : -0.02, h: (big ? 0.15 : 0.085) * lerp(0.85, 1.15, R()), r: big ? 0.026 : 0.021 });
  }
  const fire = flames(spots, { still: glowing, tongue: LOG_TONGUE });
  g.add(fire);
  g.userData.update = fire.userData.update;
  return still(bake(g));
}

/* ------------------------------------------------------------ heavy irons */

// 厚铁网 on the grill: thick polished bars in a heavy frame, over the grill's own thin wires.
// Same origin as kopiware.toastGrill(); food keeps lying at rackY. Level 2 adds cross bars, a
// brass frame and wooden grips.
function heavyMesh(level, rackY) {
  const big = level >= 2, w = D.grillW - 0.03, d = D.grillD - 0.03, r = big ? 0.0135 : 0.0125, y = rackY - r + 0.001;
  const g = group([], null, 'heavyMesh'), A = big ? P.brass : P.steel, pts = [], c = 0.035;
  for (const [sx, sz, q] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 3; i++) {
    const a = (q + i / 3) * Math.PI / 2;
    pts.push([sx * (w / 2 - c) + Math.cos(a) * c, rackY - 0.001, sz * (d / 2 - c) + Math.sin(a) * c]);
  }
  g.add(part(sweep(pts, { rx: big ? 0.022 : 0.018, radial: 6, tubular: 32, closed: true }), A, 'iron'));
  const n = 5; // one over each of the grill's own wires
  for (let i = 1; i <= n; i++) g.add(part(cyl(r, r, d - 0.02, 7), P.steel, 'iron', { p: [lerp(-w / 2, w / 2, i / (n + 1)), y, 0], r: [Math.PI / 2, 0, 0] }));
  if (big) {
    for (const z of [-0.1, 0, 0.1]) g.add(part(cyl(r, r, w - 0.02, 7), P.steelDark, 'iron', { p: [0, y - 0.006, z], r: [0, 0, Math.PI / 2] }));
    for (const sx of [-1, 1]) {
      g.add(part(cyl(0.02, 0.02, 0.17, 9), P.grip, 'iron', { p: [sx * (w / 2 + 0.036), rackY + 0.006, 0], r: [Math.PI / 2, 0, 0] }));
      for (const sz of [-1, 1]) g.add(part(sph(0.026, 7, 5), P.brass, 'iron', { p: [sx * (w / 2 + 0.03), rackY + 0.004, sz * 0.095] }));
    }
  }
  return still(bake(g));
}

// 厚铁网 on a stock pot: a heavy rolled rim, open where the strainer hangs on the pot's own
// rim. Same origin as kopiware.soupPot(). Level 2: copper, a second hoop and wooden grips.
function heavyRim(level, rimY) {
  const big = level >= 2, A = big ? P.copper : P.steel, strainerAt = Math.PI * 0.75, gap = 0.42, g = group([], null, 'heavyRim');
  const hoop = (R0, r, y, color, tall = 1.25) => {
    const arc = TAU - gap * 2, geo = torus(R0, r, 6, 28, arc);
    geo.rotateZ(strainerAt + gap); geo.rotateX(Math.PI / 2); geo.scale(1, tall, 1);
    g.add(part(geo, color, 'iron', { p: [0, y, 0] }));
    for (const s of [-1, 1]) { const a = strainerAt + s * gap; g.add(part(sph(r * 1.35, 8, 6), big ? P.brass : P.steelDark, 'iron', { p: [Math.cos(a) * R0, y, Math.sin(a) * R0] })); }
  };
  hoop(D.potR + 0.02, big ? 0.024 : 0.02, rimY - 0.006, A);
  if (big) {
    hoop(D.potR + 0.008, 0.013, rimY - 0.1, P.copperLight);
    for (const sx of [-1, 1]) {
      const x = sx * (D.potR + 0.02), out = sx * (D.potR + 0.068);
      g.add(part(sweep([[x, rimY - 0.05, -0.07], [out, rimY - 0.03, -0.055], [out, rimY - 0.026, 0.055], [x, rimY - 0.05, 0.07]], { rx: 0.0175, radial: 7, tubular: 12 }), P.grip, 'iron'));
    }
  }
  return still(bake(g));
}

/* ----------------------------------------------------------------- tables */

// Marble-topped coffee shop table, 0.75 high and 0.74 across, on a turned wooden foot.
function marbleTable(seed) {
  const M = P.marble, E = P.marbleEdge, W = P.timber, R = rng(seed), g = group([
    part(lathe([[0, 0.69, W], [0.33, 0.69, W], [0.345, 0.705, W], [0.345, 0.71, E], [0.37, 0.718, E], [0.372, 0.744, M], [0.36, 0.754, M], [0, 0.754, M]], 22), null, 'soft'),
    part(lathe([[0.17, 0.02], [0.18, 0.04], [0.075, 0.09], [0.045, 0.2], [0.065, 0.34], [0.04, 0.5], [0.07, 0.64], [0.14, 0.695]], 10), W, 'soft'),
  ]);
  for (let i = 0; i < 3; i++) { // grey veins across the top
    const a = seed + i * 0.35, o = (i - 1) * 0.17, pts = [];
    for (let k = 0; k <= 4; k++) { const u = lerp(-0.27, 0.27, k / 4), v = o + (R() - 0.5) * 0.11; pts.push([Math.cos(a) * u - Math.sin(a) * v, 0.7545, Math.sin(a) * u + Math.cos(a) * v]); }
    g.add(part(sweep(pts, { rx: (t) => 0.011 * Math.sin(Math.PI * t) + 0.004, ry: 0.0012, radial: 4, tubular: 8, caps: false }), P.vein, 'soft'));
  }
  return g;
}

// Bentwood chair facing +Z, cane seat, 0.92 high.
function chair() {
  const W = P.bentwood, s = 0.46, g = group([
    part(lathe([[0, s - 0.03, W], [0.18, s - 0.03, W], [0.2, s - 0.015, W], [0.195, s + 0.004, W], [0.16, s + 0.008, W], [0.16, s + 0.008, P.cane], [0, s + 0.014, P.cane]], 14), null, 'soft'),
    part(sweep([[-0.16, 0, -0.2], [-0.17, s, -0.16], [-0.16, 0.78, -0.21], [0, 0.92, -0.235], [0.16, 0.78, -0.21], [0.17, s, -0.16], [0.16, 0, -0.2]], { rx: 0.023, radial: 5, tubular: 18 }), W, 'soft'),
    part(sweep([[-0.09, s, -0.16], [-0.09, 0.7, -0.2], [0, 0.79, -0.215], [0.09, 0.7, -0.2], [0.09, s, -0.16]], { rx: 0.015, radial: 4, tubular: 10, caps: false }), W, 'soft'),
  ]);
  for (const sx of [-1, 1]) g.add(part(cyl(0.023, 0.018, s, 6), W, 'soft', { p: [sx * 0.14, s / 2 - 0.015, 0.13], r: [0.08, 0, -sx * 0.06] }));
  return g;
}

// Breakfast for a table: a teapot, two cups of coffee, a plate of toast and a flower.
function breakfast() {
  const W = C.ceramic, G = C.enamelGreen, B = C.ceramicBlue, g = group([
    part(lathe([[0, 0, B], [0.05, 0, B], [0.075, 0.035, B], [0.07, 0.075, B], [0.035, 0.1, B], [0.035, 0.1, W], [0.014, 0.115, W], [0.012, 0.13, W], [0, 0.132, W]], 12), null, 'soft', { p: [-0.02, 0, -0.17] }),
    part(sweep([[0.045, 0.035, -0.17], [0.09, 0.055, -0.17], [0.11, 0.095, -0.17]], { rx: (t) => lerp(0.018, 0.009, t), radial: 5, tubular: 4 }), B, 'soft'),
    part(torus(0.032, 0.009, 4, 8), B, 'soft', { p: [-0.1, 0.055, -0.17] }),
    part(lathe([[0, 0, W], [0.08, 0, W], [0.115, 0.018, G], [0.105, 0.018, W], [0, 0.01, W]], 14), null, 'soft', { p: [0.02, 0, 0.19] }),
  ]);
  for (const [x, ry] of [[-0.02, 0.3], [0.06, -0.3]]) g.add(part(box(0.085, 0.04, 0.085), C.toast, 'soft', { p: [x, 0.034, 0.19], r: [0, ry, 0] }));
  for (const x of [-0.21, 0.21]) {
    g.add(part(lathe([[0, 0, W], [0.05, 0, W], [0.085, 0.014, G], [0.05, 0.01, W], [0.035, 0.012, W], [0.055, 0.045, W], [0.058, 0.07, G], [0.052, 0.07, W], [0.048, 0.062, C.coffee], [0, 0.062, C.coffee]], 9), null, 'soft', { p: [x, 0, 0.02] }));
  }
  // one red flower in a milk tin
  g.add(part(cyl(0.028, 0.028, 0.065, 10), W, 'soft', { p: [0.15, 0.033, -0.15] }));
  g.add(part(cyl(0.029, 0.029, 0.025, 10), C.plasticRed, 'soft', { p: [0.15, 0.033, -0.15] }));
  g.add(part(cyl(0.005, 0.005, 0.12, 4), P.pandan, 'soft', { p: [0.15, 0.11, -0.15] }));
  g.add(part(blob(0.045, { squash: 0.75, amp: 0.2, seed: 4, ws: 7, hs: 5 }), 0xff5f74, 'soft', { p: [0.15, 0.185, -0.15] }));
  return g;
}

/* ------------------------------------------------------------------- fans */

// 大吊扇: a ceiling fan on a long rod. Origin = the middle of its blades. Level 1: three cream
// blades. Level 2: larger, five wooden blades with brass fittings and a glass bowl.
function ceilingFan(level, dir) {
  const big = level >= 2, n = big ? 5 : 3, reach = big ? 0.64 : 0.5, A = big ? P.brass : C.enamelGreen, rodTop = 3.5; // up to where the menu picture shows the beams
  const rotor = group([part(cyl(0.1, 0.085, 0.045, 14), A, 'soft', { p: [0, -0.01, 0] })], null, 'rotor');
  for (let i = 0; i < n; i++) {
    const len = reach - 0.16, tip = big ? 0.062 : 0.075;
    const blade = slab([[0, -0.036], [0, 0.036], [len - 0.03, tip], [len, tip - 0.03], [len, -tip + 0.03], [len - 0.03, -tip]], 0.016, 0.005, 1);
    const arm = group([
      part(blade, big ? C.woodLight : C.cream, 'soft', { p: [0.16, 0, 0], r: [0.16, 0, 0] }),
      part(rbox(0.13, 0.018, 0.045, 0.007, 1), A, 'soft', { p: [0.12, 0.004, 0] }),
    ], { r: [0, (i / n) * TAU, 0] });
    if (big) arm.add(part(cyl(0.018, 0.018, 0.012, 8), P.brass, 'soft', { p: [0.21, 0.018, 0] }));
    rotor.add(arm);
  }
  if (big) rotor.add(part(sph(0.08, 12, 6), 0xfff3d2, 'soft', { p: [0, -0.05, 0], s: [1, 0.7, 1] })); // glass bowl
  dynamic(rotor, 'rotor');
  const g = group([
    part(cyl(0.017, 0.017, rodTop - 0.12, 6), A, 'soft', { p: [0, 0.12 + (rodTop - 0.12) / 2, 0] }),
    part(lathe([[0.024, 0.19], [0.05, 0.17], [0.055, 0.13], [0.115, 0.11], [0.14, 0.07], [0.13, 0.03], [0.09, 0.015]], 16), C.cream, 'soft'),
    part(torus(0.137, 0.011, 5, 18), A, 'soft', { p: [0, 0.068, 0], r: [Math.PI / 2, 0, 0] }),
    rotor,
  ], null, 'fan');
  still(bake(g));
  g.userData.update = (t) => { rotor.rotation.y = t * 2.4 * dir; };
  return g;
}

/* ----------------------------------------------------- things on the counter */

// 炭烧咖啡豆: an open jute sack heaped with dark, shiny beans and a tin scoop. 0.26 across.
function beanSack() {
  const J = P.jute, K = P.juteDark, body = lathe([[0, 0, K], [0.095, 0, K], [0.122, 0.03, J], [0.126, 0.08, J], [0.112, 0.135, J], [0.108, 0.15, K],
    [0.124, 0.152, J], [0.13, 0.168, J], [0.122, 0.184, J], [0.106, 0.182, J], [0.1, 0.165, K]], 18);
  const pos = body.attributes.position; // cloth sags a little
  for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)), k = 1 + 0.035 * Math.sin(a * 5) + 0.02 * Math.sin(a * 3 + 1); pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); }
  body.computeVertexNormals();
  const g = group([part(body, null, 'matte'), part(sph(0.104, 14, 6), P.beanDark, 'matte', { p: [0, 0.16, 0], s: [1, 0.42, 1] })], null, 'beanSack');
  const R = rng(12);
  // coffee beans: fat ovals with a dark crease
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, d = 0.092 * Math.sqrt((i + 0.4) / 26), ry = R() * TAU, y = 0.162 + 0.044 * Math.sqrt(Math.max(0, 1 - (d / 0.106) ** 2));
    const tone = i % 3 === 0 ? P.beanShine : P.bean, at = { p: [Math.cos(a) * d, y, Math.sin(a) * d], r: [(R() - 0.5) * 0.7, ry, (R() - 0.5) * 0.7] };
    g.add(group([
      part(sph(0.0185, 5, 4), tone, 'matte', { s: [1.35, 0.75, 0.95] }),
      part(box(0.036, 0.004, 0.005), P.beanDark, 'matte', { p: [0, 0.0125, 0] }),
    ], at));
  }
  // scoop stuck into the heap
  g.add(part(cyl(0.012, 0.012, 0.1, 7), C.woodLight, 'matte', { p: [0.078, 0.245, -0.02], r: [0, 0, -0.55] }));
  g.add(part(cyl(0.034, 0.028, 0.06, 9), P.steelDark, 'matte', { p: [0.043, 0.19, -0.02], r: [0, 0, -0.55] }));
  // a red ribbon around the neck of the sack
  g.add(part(torus(0.116, 0.009, 5, 18), C.lanternRed, 'matte', { p: [0, 0.142, 0], r: [Math.PI / 2, 0, 0] }));
  return bake(g);
}

// 自家咖椰: a fat open jar heaped with home-made kaya, a wooden spoon standing in it, a red
// gingham collar, half a coconut and pandan leaves leaning on it. 0.2 across.
function kayaJar() {
  const K = P.kaya, L = P.kayaLight, G = P.glass, r = 0.084, g = group([
    part(lathe([[0, 0, G], [r - 0.012, 0, G], [r, 0.014, G], [r, 0.022, G], [r, 0.022, K], [r + 0.004, 0.06, L], [r, 0.1, K], [r - 0.006, 0.118, G], [r - 0.004, 0.142, G], [r - 0.014, 0.142, G], [r - 0.016, 0.13, K], [0, 0.13, K]], 18), null, 'gloss'),
    // the kaya: a glossy heap with a swirl on top
    part(lathe([[0.072, 0.128, K], [0.068, 0.15, K], [0.046, 0.168, L], [0.02, 0.18, L], [0, 0.184, L]], 14), null, 'gloss'),
    part(sweep([[0.056, 0.158, 0], [0, 0.166, 0.05], [-0.042, 0.172, 0], [0, 0.178, -0.032], [0.022, 0.184, 0], [0, 0.192, 0.008]], { rx: (t) => lerp(0.012, 0.007, t), radial: 5, tubular: 18 }), lighten(L, 0.3), 'gloss'),
  ], null, 'kayaJar');
  // gingham collar tied around the neck
  const collar = lathe([[r - 0.004, 0.128], [r + 0.022, 0.104], [r + 0.018, 0.1], [r - 0.006, 0.112]], 24);
  paintFn(collar, (x, y, z, i) => (Math.floor(i / 4) % 2 ? P.gingham : 0xfff6ea));
  g.add(part(collar, null, 'gloss'));
  // spoon
  g.add(part(cyl(0.009, 0.0115, 0.17, 7), C.woodLight, 'gloss', { p: [0.052, 0.225, -0.012], r: [0.1, 0, -0.5] }));
  g.add(part(sph(0.017, 7, 5), C.woodLight, 'gloss', { p: [0.093, 0.3, -0.004], s: [1, 1.2, 0.7] }));
  // half a coconut in front, its white flesh toward the cook; leaves on the left
  const at = { p: [0.052, 0.036, 0.1], r: [0.55, 0, -0.2] };
  g.add(part(lathe([[0, -0.036, P.coconut], [0.026, -0.03, P.coconut], [0.044, -0.008, P.coconut], [0.047, 0.01, P.coconut], [0.038, 0.012, P.coconut], [0.038, 0.012, 0xffffff], [0.029, 0.012, 0xffffff], [0.022, 0, 0xe3ded0], [0, -0.008, 0xd6cfbd]], 14), null, 'gloss', at));
  for (const [x, z, top] of [[-0.082, -0.05, 0.25], [-0.095, -0.012, 0.19]]) {
    g.add(part(sweep([[x + 0.03, 0.02, z - 0.03], [x - 0.012, 0.13, z - 0.012], [x - 0.03, top, z + 0.006]], { rx: (t) => 0.021 * (1 - t * 0.85), ry: 0.003, radial: 4, tubular: 8 }), P.pandan, 'gloss'));
  }
  return bake(g);
}

/* ----------------------------------------------------------------- plaque */

// 手脚麻利: a black lacquer plaque 快手 in a gold frame with a lightning bolt and a red
// rosette, hanging on the left-hand post. Origin = the nail it hangs from.
function quickPlaque() {
  const w = 0.215, h = 0.46, y = -0.05 - h / 2, g = group([
    part(rbox(w, h, 0.03, 0.013, 1), C.gold, 'soft', { p: [0, y, 0] }),
    part(rbox(w - 0.04, h - 0.04, 0.034, 0.008, 1), P.lacquer, 'soft', { p: [0, y, 0.002] }),
    label('快手', 0.29, { vertical: true, color: P.goldInk, stroke: P.goldInk, strokeW: 0.03, padX: 0.03, padY: 0.02, t: { p: [0, y - 0.05, 0.022] } }),
    part(slab([[0.012, -0.058], [-0.036, 0.008], [-0.006, 0.008], [-0.016, 0.058], [0.036, -0.012], [0.006, -0.012]], 0.012, 0.002, 1), C.flame, 'soft', { p: [0, y + 0.145, 0.02], r: [Math.PI / 2, 0, 0] }),
    part(sph(0.036, 10, 6), C.lanternRed, 'soft', { p: [0, -0.045, 0.02], s: [1, 1, 0.7] }),
    part(torus(0.036, 0.016, 5, 10), darken(C.lanternRed, 0.12), 'soft', { p: [0, -0.045, 0.016] }),
  ], null, 'quickPlaque');
  for (const sx of [-1, 1]) g.add(part(sweep([[0, -0.05, 0.02], [sx * 0.07, -0.062, 0.026], [sx * 0.105, -0.05, 0.022], [sx * 0.112, -0.17, 0.022]], { rx: 0.015, ry: 0.005, radial: 5, tubular: 12 }), C.lanternRed, 'soft'));
  return still(bake(g));
}

/* ------------------------------------------------------------------ looks */

// Free places in the shelf's row for the sack and the jar, by number of shelf places. The
// props of sets.js that stand there with a small shelf keep theirs.
const ROW = {
  1: { beans: [-0.415, 0], kaya: [0.85, 0] },
  2: { beans: [0, 0.02], kaya: [0.83, 0] },
  3: { beans: [-0.43, 0.02], kaya: [0.43, 0.02] }, // on the shelf, between its places
};
function onShelf(env, thing, name, i) {
  if (env.spare) return env.add(thing, env.spare[i][0], Y, env.spare[i][1]);
  const [x, y] = ROW[Math.min(3, Math.max(1, env.holds))][name];
  return env.add(thing, x, Y + y, D.passZ - 0.05);
}

export const UPGRADE_LOOKS = {
  // in front of the grill's box, in front of a pot's burner
  charcoal: (level, env) => env.stations.filter((st) => st.type !== 'bar').map(({ type, x, z }) => (type === 'grill'
    ? env.add(emberPan(level, 0.5), x, Y, z + D.grillD / 2 + 0.085)
    : env.add(emberPan(level, 0.4), x, Y, z + 0.385))),

  // hung on the station itself, so that it shakes along with it
  mesh: (level, env) => env.stations.filter((st) => st.type !== 'bar').map(({ type, rig }) => {
    const iron = type === 'grill' ? heavyMesh(level, rig.foodHolder.position.y) : heavyRim(level, rig.topY - 0.04 - rig.node.position.y);
    rig.node.add(iron);
    return iron;
  }),

  tables: (level, env) => [-1, 1].map((sx) => {
    // seen between two customers: a table and two chairs
    const x = sx * 0.58, z = -2.1, at = (o, px, pz, ry = 0) => place(group([o]), { p: [px, 0, pz], r: [0, ry, 0] });
    const things = [marbleTable(2 + sx), at(chair(), sx * 0.02, 0.56, Math.PI + sx * 0.25), at(chair(), sx * 0.56, -0.12, sx * -1.35)];
    if (level >= 2) {
      // breakfast is served, there is a third chair and another table partly behind the post
      const x2 = sx * 1.68 - x, z2 = 0.08;
      things.push(at(breakfast(), 0, 0).translateY(0.754), at(chair(), -sx * 0.1, -0.56, 0.1));
      things.push(at(marbleTable(5 + sx), x2, z2), at(breakfast(), x2, z2, 1.2).translateY(0.754), at(chair(), x2 - sx * 0.3, z2 + 0.5, Math.PI - sx * 0.55));
    }
    return env.add(bake(group(things, null, 'seats')), x, 0, z);
  }),

  // above the canopy, one over each gap between two order slips
  fan: (level, env) => [-1, 1].map((sx) => env.add(ceilingFan(level, sx), sx * 0.7, 3.02, -0.98)),

  beans: (level, env) => [onShelf(env, beanSack(), 'beans', 0)],

  homekaya: (level, env) => [onShelf(env, kayaJar(), 'kaya', 1)],

  hei: (level, env) => [env.add(quickPlaque(), -POST_X - 0.01, 1.82, POST_Z + 0.09)],
};
