// Cookware and tableware. This file is also the QUALITY REFERENCE for every other
// art module: rounded forms, a few bold shapes, colour from the shared palette,
// materials by "kind", everything baked at the end.
import { THREE, C, part, group, place, bake, lathe, torus, cyl, rbox, paintFn, paintGrad, mix, darken, lighten, TAU } from './kit.js';
import { D } from './dims.js';

/* ----------------------------------------------------------------- plates */

// Round plate sitting on y = 0. rim: colour of the rim band (null = plain).
// The food surface (where a dish sits) is at y = plate.userData.foodY.
export function plate({ r = D.plateR, rim = C.ceramicBlue, body = C.ceramic } = {}) {
  const k = r / 0.2, W = body, B = rim ?? body;
  const profile = [
    [0, 0, W], [0.105, 0, W], [0.118, 0.006, W], [0.19, 0.03, W], [0.2, 0.036, W], // underside out to the lip
    [0.199, 0.041, W], [0.193, 0.0393, W], // lip
    [0.193, 0.0393, B], [0.174, 0.0341, B], [0.174, 0.0341, W], // painted band on the inner slope
    [0.13, 0.022, W], [0.112, 0.016, W], [0, 0.016, W], // slope and well
  ].map(([x, y, c]) => [x * k, y * k, c]);
  const g = group([part(lathe(profile, 40), null, 'gloss')], null, 'plate');
  g.userData.foodY = 0.016 * k;
  g.userData.foodR = 0.125 * k;
  return bake(g);
}

// Oval melamine platter in a hawker colour.
export function platter({ rx = 0.24, rz = 0.17, color = C.melamineOrange } = {}) {
  const geo = lathe([[0, 0], [0.11, 0], [0.19, 0.028], [0.2, 0.034], [0.19, 0.038], [0.12, 0.016], [0, 0.014]], 36);
  geo.scale(rx / 0.2, 1, rz / 0.2);
  geo.computeVertexNormals();
  const g = group([part(geo, color, 'gloss')], null, 'platter');
  g.userData.foodY = 0.014; g.userData.foodR = Math.min(rx, rz) * 0.6;
  return bake(g);
}

// Noodle / soup bowl. r = rim radius. The liquid or food surface is at userData.foodY.
export function bowl({ r = 0.17, h = 0.11, body = C.ceramic, rim = C.lanternRed } = {}) {
  const profile = [
    [0, 0], [0.42 * r, 0], [0.45 * r, 0.012], [0.44 * r, 0.02], // foot ring
    [0.7 * r, 0.3 * h], [0.93 * r, 0.72 * h], [r, h], // outside
    [0.985 * r, h + 0.006], [0.955 * r, h], // lip
    [0.88 * r, 0.7 * h], [0.64 * r, 0.3 * h], [0.38 * r, 0.1 * h], [0, 0.08 * h], // inside
  ];
  const geo = lathe(profile, 36);
  const band = new THREE.Color(rim ?? body), base = new THREE.Color(body);
  paintFn(geo, (x, y, z) => (rim != null && y > h * 0.8 && y < h * 0.93 ? band : base));
  const g = group([part(geo, null, 'gloss')], null, 'bowl');
  g.userData.foodY = h * 0.72; g.userData.foodR = r * 0.86;
  return bake(g);
}

/* -------------------------------------------------------------------- wok */

// Two-eared Cantonese wok. Origin at the centre of the rim circle's base: the wok's
// lowest point is y = 0, the rim is at y ≈ D.wokDepth + 0.02.
// Returns a group; userData.foodY is where the food pile sits (inside bottom).
export function wok({ r = D.wokR, depth = D.wokDepth } = {}) {
  const k = r / 0.36, d = depth / 0.15;
  const P = (pts) => pts.map(([x, y, c]) => [x * k, y * d, c]);
  const OUT0 = darken(C.iron, 0.4), OUT1 = C.iron, RIM = 0x6f6a70, IN1 = 0x4a423d, IN0 = 0x141213;
  // one closed shell: outside (seasoned black iron) -> worn bright rim -> inside (dark, oily centre)
  const shell = lathe(P([
    [0, 0, OUT0], [0.1, 0.008, OUT0], [0.2, 0.04, OUT0], [0.29, 0.095, OUT1], [0.345, 0.148, OUT1],
    [0.36, 0.165, OUT1], [0.36, 0.165, RIM], [0.357, 0.174, RIM], [0.346, 0.169, RIM], [0.346, 0.169, IN1],
    [0.288, 0.108, IN1], [0.198, 0.054, mix(IN1, IN0, 0.55)], [0.1, 0.022, IN0], [0, 0.014, IN0],
  ]), 40);
  const ear = () => part(torus(0.062 * k, 0.013 * k, 8, 16, Math.PI), 0x57525a, 'iron');
  const g = group([
    part(shell, null, 'iron'),
    place(ear(), { p: [0.352 * k, 0.168 * d, 0], r: [0, Math.PI / 2, 0] }),
    place(ear(), { p: [-0.352 * k, 0.168 * d, 0], r: [0, Math.PI / 2, 0] }),
  ], null, 'wok');
  g.userData.foodY = 0.03 * d;
  g.userData.rimY = 0.172 * d;
  return bake(g);
}

// Wok spatula (锅铲): steel blade, wooden handle. Lies along +X from the origin (blade tip at x = 0).
export function spatula() {
  const blade = part(rbox(0.11, 0.006, 0.09, 0.003, 1), C.steel, 'metal', { p: [0.055, 0, 0] });
  const neck = part(cyl(0.007, 0.007, 0.16, 8), C.steelDark, 'metal', { p: [0.19, 0.012, 0], r: [0, 0, Math.PI / 2 - 0.15] });
  const handle = part(cyl(0.014, 0.012, 0.2, 10), C.wood, 'soft', { p: [0.36, 0.04, 0], r: [0, 0, Math.PI / 2 - 0.15] });
  return bake(group([blade, neck, handle], null, 'spatula'));
}

/* ----------------------------------------------------------------- burner */

// High-pressure hawker burner: a steel drum collar that the wok sits in, with a
// cast-iron burner head inside. Origin on the counter top (y = 0).
// userData.wokY: where to put the wok's origin. userData.flameR / flameY: where the
// flame ring belongs (fx module draws the flames).
export function burner({ r = D.wokR * 0.78 } = {}) {
  const h = 0.085;
  const collar = lathe([[r * 0.98, 0], [r + 0.012, 0.004], [r + 0.012, h - 0.008], [r + 0.004, h], [r - 0.012, h], [r - 0.016, h - 0.01], [r - 0.016, 0.004]], 36);
  paintGrad(collar, darken(C.steelDark, 0.15), C.steel, 'y');
  const head = part(cyl(r * 0.5, r * 0.56, 0.03, 20), C.iron, 'iron', { p: [0, 0.018, 0] });
  const cap = part(cyl(r * 0.22, r * 0.26, 0.022, 16), C.ironLight, 'iron', { p: [0, 0.042, 0] });
  const floor = part(cyl(r - 0.016, r - 0.016, 0.004, 28), 0x17151a, 'matte', { p: [0, 0.003, 0] });
  const parts = [part(collar, null, 'metal'), head, cap, floor];
  // three cast-iron prongs that hold the wok
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    parts.push(part(rbox(0.05, 0.03, 0.022, 0.008, 1), C.iron, 'iron', { p: [Math.cos(a) * (r - 0.03), h + 0.008, Math.sin(a) * (r - 0.03)], r: [0, -a, 0] }));
  }
  // gas knob on the cook's side
  parts.push(part(cyl(0.022, 0.022, 0.03, 12), C.plasticRed, 'soft', { p: [r * 0.55, 0.045, r + 0.02], r: [Math.PI / 2, 0, 0] }));
  const g = group(parts, null, 'burner');
  g.userData.wokY = h - 0.045; // the wok bowl sinks a little into the collar
  g.userData.flameR = r * 0.62;
  g.userData.flameY = 0.05;
  return bake(g);
}

/* ------------------------------------------------------------------- tray */

// Stainless ingredient tray (gastronorm pan) sitting on y = 0, open at the top.
// Ingredient piles are placed at y = userData.foodY inside an area of
// userData.innerW x userData.innerD.
export function tray({ w = D.trayW, d = D.trayD, h = D.trayH } = {}) {
  const wall = 0.012, lip = 0.018;
  const parts = [];
  // floor + four walls, slightly rounded
  parts.push(part(rbox(w - lip * 2, 0.008, d - lip * 2, 0.003, 1), darken(C.steel, 0.12), 'metal', { p: [0, 0.006, 0] }));
  const wallX = () => rbox(wall, h, d - lip * 2, 0.005, 1);
  const wallZ = () => rbox(w - lip * 2, h, wall, 0.005, 1);
  parts.push(part(wallX(), C.steel, 'metal', { p: [-(w / 2 - lip - wall / 2), h / 2, 0] }));
  parts.push(part(wallX(), C.steel, 'metal', { p: [w / 2 - lip - wall / 2, h / 2, 0] }));
  parts.push(part(wallZ(), C.steel, 'metal', { p: [0, h / 2, -(d / 2 - lip - wall / 2)] }));
  parts.push(part(wallZ(), C.steel, 'metal', { p: [0, h / 2, d / 2 - lip - wall / 2] }));
  // rolled lip
  const lipX = () => rbox(lip + 0.004, 0.008, d, 0.004, 1);
  const lipZ = () => rbox(w, 0.008, lip + 0.004, 0.004, 1);
  parts.push(part(lipX(), lighten(C.steel, 0.25), 'metal', { p: [-(w / 2 - lip / 2), h, 0] }));
  parts.push(part(lipX(), lighten(C.steel, 0.25), 'metal', { p: [w / 2 - lip / 2, h, 0] }));
  parts.push(part(lipZ(), lighten(C.steel, 0.25), 'metal', { p: [0, h, -(d / 2 - lip / 2)] }));
  parts.push(part(lipZ(), lighten(C.steel, 0.25), 'metal', { p: [0, h, d / 2 - lip / 2] }));
  const g = group(parts, null, 'tray');
  g.userData.foodY = 0.012;
  g.userData.innerW = w - (lip + wall) * 2 - 0.01;
  g.userData.innerD = d - (lip + wall) * 2 - 0.01;
  return bake(g);
}

// Squeeze / sauce bottle standing on y = 0.
export function sauceBottle({ color = C.darkSoy, cap = C.plasticRed, h = 0.2, r = 0.036 } = {}) {
  const body = lathe([[0, 0], [r, 0], [r, h * 0.55], [r * 0.9, h * 0.68], [r * 0.42, h * 0.8], [r * 0.4, h * 0.9]], 20);
  const top = lathe([[r * 0.46, h * 0.88], [r * 0.46, h * 0.95], [r * 0.2, h * 1.0], [r * 0.1, h * 1.12], [0, h * 1.12]], 16);
  const lab = part(cyl(r * 1.02, r * 1.02, h * 0.26, 20, true), C.paper, 'matte', { p: [0, h * 0.3, 0] });
  return bake(group([part(body, color, 'gloss'), part(top, cap, 'soft'), lab], null, 'sauceBottle'));
}
