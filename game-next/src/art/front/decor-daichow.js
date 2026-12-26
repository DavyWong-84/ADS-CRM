// The three prizes of the 大炒 at night, three versions of each (0 普通, 1 升级, 2 满星):
//   daichow-3 海鲜  daichow-6 桌椅  daichow-9 大招牌
// Origins: tanks and tables on the floor under their middle, signs at the centre of their
// back plane. Fronts face +z.
import { THREE, C, TAU, withTolerance, rng, lerp, clamp, part, group, place, bake, label, glow, FONT_DISPLAY, box, rbox, cyl, sph, capsule, torus, disc, quad, lathe, sweep, blob, paintFn, paintGrad, mix, darken, lighten } from './shape.js';
import { thin } from './pack.js';
import { teaPot, chilliSaucer } from '../daichow.js';
import { dish as wokDish } from '../daidish.js';
import { dish as banquetDish } from '../restodish.js';
import { PI, P, glowing, petal, byU, plate, roundRect, rounded, scroll, picture, hex, sheet, glassPicture, waterSheet, ripples, halos, fitted, wash, fit } from './relief.js';
import { fish, KINDS, crab, lobster, bubbles, weed } from './sealife.js';

/* ---------------------------------------------------- daichow-3 海鲜 */

// Back wall of a lit tank: water with shafts of light, rocks in the distance.
const waterPicture = (top, mid, deep) => picture(`water:${top}:${mid}:${deep}`, 256, 128, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, hex(top)); g.addColorStop(0.3, hex(mid)); g.addColorStop(1, hex(deep));
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  const R = rng(5);
  for (let i = 0; i < 9; i++) {
    const a = R() * w, b = lerp(6, 26, R()), s = x.createLinearGradient(0, 0, 0, h * 0.95);
    s.addColorStop(0, `rgba(235,255,250,${lerp(0.12, 0.34, R())})`); s.addColorStop(1, 'rgba(235,255,250,0)');
    x.fillStyle = s; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + b, 0); x.lineTo(a + b * 1.7 - 26, h); x.lineTo(a - 32, h); x.fill();
  }
  x.fillStyle = hex(mix(deep, 0x061a2c, 0.35)); x.beginPath(); x.moveTo(0, h);
  for (let i = 0; i <= 16; i++) x.quadraticCurveTo((i - 0.5) * w / 16, h - lerp(8, 34, R()), i * w / 16, h - lerp(4, 16, R()));
  x.lineTo(w, h); x.fill();
});

// One glass tank, w x h x d, origin under its centre: lit water you can look into, sand,
// steel edges, a sheet of glass in front. `lid`: a lamp hood along the back.
function glassTank(w, h, d, { top = P.waterTop, mid = P.water, deep = P.waterDeep, frame = P.frame, lid = true, sand = P.sand, bar = 0.035, kind = 'metal' } = {}) {
  const g = group([], null, 'tank'), zf = d / 2, zb = -d / 2, t = bar;
  g.add(sheet(waterPicture(top, mid, deep), w - t, h - 0.02, 'glow', { p: [0, h / 2, zb + 0.012] }));
  for (const s of [-1, 1]) {
    const side = box(0.012, h - 0.02, d - 0.02);
    g.add(part(paintGrad(side, darken(deep, 0.1), mix(mid, top, 0.4), 'y'), null, 'glow', { p: [s * (w / 2 - 0.008), h / 2, 0] }));
  }
  // sand bed, heaped a little, and pebbles
  const bed = rbox(w - t, 0.07, d - 0.03, 0.02, 2);
  g.add(part(paintGrad(bed, darken(sand, 0.45), sand, 'y'), null, 'glow', { p: [0, 0.035, 0] }));
  const R = rng(Math.round(w * 100));
  for (let i = 0; i < Math.round(w * 7); i++) g.add(glowing(sph(lerp(0.018, 0.045, R()), 7, 5), [0x9fb4ad, 0xd9c9a4, 0x6f8c8c, 0xf2e3c0][i % 4], { p: [lerp(-0.46, 0.46, R()) * w, 0.075, lerp(-0.1, 0.42, R()) * d], s: [1.3, 0.7, 1] }));
  // the surface of the water, seen from above
  g.add(part(paintGrad(quad(w - t, d - t), lighten(top, 0.5), mix(top, mid, 0.45), 'z'), null, 'glow', { p: [0, h - 0.035, 0] }));
  g.add(part(box(w - t, 0.014, 0.008), 0xf2fffb, 'glow', { p: [0, h - 0.04, zf - 0.012] })); // the water line at the glass
  for (const y of [0, h]) for (const s of [-1, 1]) {
    g.add(part(rbox(w + 0.01, t, t, t * 0.25, 1), frame, kind, { p: [0, y, s * (zf - t / 2 + 0.005)] }));
    g.add(part(rbox(t, t, d + 0.01, t * 0.25, 1), frame, kind, { p: [s * (w / 2 - t / 2 + 0.005), y, 0] }));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(part(rbox(t, h, t, t * 0.25, 1), frame, kind, { p: [sx * (w / 2 - t / 2 + 0.005), h / 2, sz * (zf - t / 2 + 0.005)] }));
  if (lid) {
    g.add(part(rbox(w - 0.06, 0.07, d * 0.42, 0.025, 2), frame, 'soft', { p: [0, h + 0.05, zb + d * 0.23] }));
    g.add(part(box(w - 0.18, 0.02, 0.05), 0xf2fffb, 'glow', { p: [0, h + 0.012, zb + d * 0.42] }));
  }
  g.add(sheet(glassPicture(), w - t, h - 0.02, 'add', { p: [0, h / 2, zf - 0.004] }));
  return g;
}

// A price card written by hand: white card, red edge.
function priceCard(lines, w = 0.36) {
  const g = group([], null, 'priceCard'), h = 0.115 * lines.length + 0.05;
  g.add(part(rbox(w, h, 0.014, 0.006, 1), C.plasticRed, 'soft'));
  g.add(part(rbox(w - 0.03, h - 0.03, 0.016, 0.005, 1), 0xfff6dc, 'soft'));
  lines.forEach((t, i) => g.add(place(fit(label(t, 0.12, { color: i ? '#c2241a' : '#2a1712', padX: 0.05, padY: 0.02, lit: true }), w - 0.05), { p: [0, h / 2 - 0.08 - i * 0.112, 0.0095] })));
  return g;
}

// A fishmonger's plastic tub with water in it, r at the rim, standing on y = 0.
function tub(r, h, color) {
  const dk = darken(color, 0.3), hi = lighten(color, 0.18), b = r * 0.8, g = group([], null, 'tub');
  g.add(part(lathe([
    [0, 0, dk], [b, 0, dk], [b + 0.012, 0.012, color], [lerp(b, r, 0.45), h * 0.45, color], [lerp(b, r, 0.45) + 0.014, h * 0.47, hi], [lerp(b, r, 0.55) + 0.014, h * 0.55, hi], [lerp(b, r, 0.55), h * 0.57, color],
    [r - 0.01, h - 0.045, color], [r + 0.03, h - 0.04, hi], [r + 0.035, h - 0.012, hi], [r + 0.015, h, hi], [r - 0.012, h - 0.012, color], [r * 0.93, h * 0.55, dk], [r * 0.8, 0.03, dk], [0, 0.03, dk],
  ], 32), null, 'soft'));
  for (const s of [-1, 1]) g.add(part(rbox(0.05, 0.035, 0.17, 0.015, 1), hi, 'soft', { p: [s * (r + 0.045), h - 0.03, 0] }));
  return g;
}

function puddle(rx, rz, t, color = 0x4f7f8c) {
  const geo = disc(1, 28), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)), k = 1 + Math.sin(a * 2 + 1) * 0.12 + Math.sin(a * 3 + 2) * 0.09; pos.setXYZ(i, pos.getX(i) * rx * k, 0, pos.getZ(i) * rz * k); }
  const m = waterSheet(geo, t, color, 0.45);
  m.name = 'puddle';
  return m;
}

// 普通: two plastic tubs of live fish on the floor, one raised on a crate.
function seafoodTubs() {
  const g = group([], null, 'seafood-0'), wet = { finish: 'gloss' };
  g.add(puddle(1.0, 0.5, { p: [0.06, 0.006, 0.18] }));

  const red = group([tub(0.43, 0.3, C.plasticRed)], { p: [-0.36, 0, 0.16] });
  red.add(waterSheet(disc(0.405, 30), { p: [0, 0.225, 0] }, 0x4fc4c0, 0.66));
  for (const [x, z, ry, len, k] of [[-0.1, 0.1, 0.4, 0.44, KINDS.tilapia], [0.13, -0.11, 2.7, 0.42, KINDS.snapper], [-0.14, -0.17, -0.5, 0.34, KINDS.pomfret]]) {
    red.add(place(fish(len, { ...k, ...wet }), { p: [x, 0.215, z], r: [0, ry, 0.03] })); // their backs break the surface
  }
  red.add(ripples([[-0.1, 0.1, 0.26], [0.15, -0.1, 0.2]], 0.229));
  // one is trying to leave: tail up in a splash
  red.add(place(fish(0.4, { ...KINDS.tilapia, ...wet }), { p: [0.18, 0.33, 0.13], r: [0.2, -0.5, -1.05] }));
  const R = rng(4);
  for (let i = 0; i < 9; i++) red.add(part(sph(lerp(0.01, 0.022, R()), 7, 5), 0xe9fffb, 'glow', { p: [0.2 + (R() - 0.5) * 0.42, lerp(0.34, 0.62, R()), 0.14 + (R() - 0.5) * 0.3] }));
  g.add(red);

  const crate = group([], { p: [0.46, 0, -0.14], r: [0, -0.12, 0] });
  for (const y of [0.05, 0.14, 0.23]) {
    for (const s of [-1, 1]) {
      crate.add(part(rbox(0.7, 0.06, 0.025, 0.008, 1), y === 0.14 ? C.wood : C.woodLight, 'matte', { p: [0, y, s * 0.29] }));
      crate.add(part(rbox(0.025, 0.06, 0.58, 0.008, 1), C.wood, 'matte', { p: [s * 0.34, y, 0] }));
    }
  }
  for (let i = 0; i < 5; i++) crate.add(part(rbox(0.7, 0.022, 0.1, 0.008, 1), i % 2 ? C.woodLight : C.wood, 'matte', { p: [0, 0.272, -0.24 + i * 0.12] }));
  g.add(crate);
  const blue = group([tub(0.36, 0.28, C.plasticBlue)], { p: [0.46, 0.284, -0.14] });
  blue.add(waterSheet(disc(0.338, 28), { p: [0, 0.21, 0] }, 0x4fc4c0, 0.66));
  for (const [x, z, ry, len, k] of [[-0.05, 0.1, 0.25, 0.4, KINDS.grouper], [0.05, -0.12, 3.5, 0.36, KINDS.pomfret]]) blue.add(place(fish(len, { ...k, ...wet }), { p: [x, 0.2, z], r: [0, ry, 0] }));
  blue.add(ripples([[-0.05, 0.1, 0.21]], 0.214));
  // air line from a little pump: the fish have to last the evening
  const foam = rng(8);
  for (let i = 0; i < 9; i++) blue.add(part(sph(lerp(0.012, 0.026, foam()), 7, 5), 0xf4fffd, 'gloss', { p: [0.22 + (foam() - 0.5) * 0.12, 0.215, 0.1 + (foam() - 0.5) * 0.12] }));
  g.add(blue);
  g.add(part(rbox(0.17, 0.11, 0.12, 0.025, 2), 0xf3efe4, 'soft', { p: [0.86, 0.055, 0.32], r: [0, -0.3, 0] }));
  g.add(part(cyl(0.02, 0.02, 0.02, 10), C.plasticGreen, 'glow', { p: [0.84, 0.075, 0.39], r: [PI / 2 - 0.1, 0, 0.3] }));
  g.add(part(sweep([[0.86, 0.09, 0.27], [0.9, 0.3, 0.16], [0.86, 0.62, 0.04], [0.74, 0.64, -0.03], [0.68, 0.48, -0.04]], { rx: 0.011, radial: 6, tubular: 24 }), P.hose, 'soft'));

  // the card on a bamboo stick, tied to the red tub
  const post = group([part(cyl(0.013, 0.015, 0.92, 7), C.bamboo, 'soft', { p: [0, 0.46, 0] }), place(priceCard(['活鱼', 'RM28/斤'], 0.46), { p: [0, 0.86, 0.025] })], { p: [-0.62, 0.05, -0.18], r: [-0.05, 0.12, 0.06] });
  g.add(post);
  return bake(fitted(g, 1.22));
}

// 升级: one lit glass tank on a steel stand.
function seafoodTank() {
  const g = group([], null, 'seafood-1'), w = 1.56, d = 0.62, y0 = 0.7, h = 0.72, st = P.steelBlue;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(part(rbox(0.055, y0, 0.055, 0.012, 1), st, 'metal', { p: [sx * (w / 2 - 0.03), y0 / 2, sz * (d / 2 - 0.03)] }));
    g.add(part(rbox(0.085, 0.03, 0.085, 0.01, 1), P.blackIron, 'soft', { p: [sx * (w / 2 - 0.03), 0.015, sz * (d / 2 - 0.03)] }));
  }
  g.add(part(rbox(w + 0.03, 0.05, d + 0.03, 0.014, 1), st, 'metal', { p: [0, y0 - 0.03, 0] }));
  g.add(part(rbox(w - 0.02, 0.03, d - 0.02, 0.01, 1), darken(st, 0.2), 'metal', { p: [0, 0.16, 0] }));
  // on the shelf: the ice box, a coiled hose, the pump
  g.add(part(rbox(0.6, 0.3, 0.42, 0.04, 2), P.foam, 'matte', { p: [-0.36, 0.33, 0.02] }));
  g.add(part(rbox(0.64, 0.07, 0.46, 0.03, 2), lighten(P.foam, 0.3), 'matte', { p: [-0.36, 0.5, 0.02] }));
  g.add(part(rbox(0.3, 0.1, 0.006, 0.002, 1), C.plasticBlue, 'soft', { p: [-0.36, 0.33, 0.232] }));
  g.add(part(rbox(0.3, 0.2, 0.26, 0.05, 2), C.plasticBlue, 'soft', { p: [0.26, 0.28, 0.02] }));
  g.add(part(cyl(0.055, 0.055, 0.02, 14), 0xf3f3ee, 'soft', { p: [0.26, 0.29, 0.155], r: [PI / 2, 0, 0] }));
  for (const [r, y] of [[0.1, 0.19], [0.1, 0.215], [0.095, 0.24]]) g.add(part(torus(r, 0.014, 6, 20), 0x3f9f6a, 'soft', { p: [0.57, y, 0.06], r: [PI / 2, 0, 0] }));

  const tank = group([glassTank(w, h, d)], { p: [0, y0, 0] });
  tank.add(place(weed(0.42, 3), { p: [-0.6, 0.06, -0.08] }), place(weed(0.3, 7), { p: [0.18, 0.06, -0.14] }), place(weed(0.36, 11, [0x8a2f52, 0xff7f9e]), { p: [0.62, 0.06, -0.12] }));
  for (const [k, len, x, y, z, ry] of [['tilapia', 0.42, -0.36, 0.45, 0.13, 0.12], ['grouper', 0.5, 0.26, 0.23, 0.12, PI - 0.15], ['snapper', 0.34, 0.36, 0.52, 0.02, 0.2], ['pomfret', 0.28, -0.12, 0.24, 0.02, PI + 0.25], ['pomfret', 0.24, -0.38, 0.19, 0.12, 0.1]]) {
    tank.add(place(fish(len, KINDS[k]), { p: [x, y, z], r: [0, ry, 0] }));
  }
  tank.add(place(bubbles(9, 0.52, 5), { p: [0.56, 0.1, 0.1] }));
  tank.add(part(sweep([[0.56, 0.09, 0.02], [0.7, 0.14, -0.1], [0.71, 0.5, -0.16], [0.7, 0.7, -0.2]], { rx: 0.011, radial: 6, tubular: 22 }), 0xbfeee6, 'glow'));
  tank.add(place(fit(label('活海鲜', 0.17, { color: '#d3221a', stroke: '#fff6dc', strokeW: 0.2, padX: 0.15, padY: 0.1 }), 0.5), { p: [-0.48, 0.63, d / 2 + 0.012] }));
  tank.add(glow(0x63efe6, 2.3, 0.3, { p: [0, 0.36, -0.42] }));
  g.add(tank);
  g.add(puddle(0.62, 0.22, { p: [0.36, 0.006, 0.46] }));
  return bake(g);
}

// 满星: the seafood wall. Three lit tanks climbing like steps, a red signboard and a
// leaping golden fish on top.
function seafoodWall() {
  const g = group([], null, 'seafood-2'), w = 2.3, back = -0.52, rose = P.lacquer, gold = 0xfbb330;
  // tiled plinth with a band of blue waves
  g.add(part(rbox(w + 0.12, 0.06, 1.12, 0.02, 1), 0x5a5560, 'soft', { p: [0, 0.03, back + 0.56] }));
  g.add(part(rbox(w + 0.04, 0.3, 1.06, 0.02, 1), 0xf2ede0, 'gloss', { p: [0, 0.2, back + 0.53] }));
  g.add(part(box(w + 0.05, 0.05, 1.07), P.tileBlue, 'gloss', { p: [0, 0.31, back + 0.53] }));
  const nw = 11, ww = w / nw, zf = back + 1.062;
  for (let i = 0; i < nw; i++) for (const [r, c] of [[0.098, P.tileBlue], [0.068, 0xf2ede0], [0.042, 0x5aa9d8]]) {
    const o = Array.from({ length: 11 }, (_, k) => [Math.cos((k / 10) * PI) * r, Math.sin((k / 10) * PI) * r]);
    g.add(part(plate(o, 0.006, 0), c, 'gloss', { p: [-w / 2 + (i + 0.5) * ww, 0.075, zf + (0.1 - r) * 0.06] }));
  }

  // [bottom, height, depth, colours]
  const tiers = [
    { y: 0.36, h: 0.5, d: 1.0, top: 0xb4f7e2, mid: 0x27c0a4, deep: 0x0b5a63, sand: 0x6fb6a2 },
    { y: 0.98, h: 0.52, d: 0.72, top: 0xa8ecff, mid: 0x2aa9e0, deep: 0x123f86, sand: 0xb9c7ae },
    { y: 1.62, h: 0.48, d: 0.44, top: 0xc4fbff, mid: 0x35d0dc, deep: 0x0f6a92 },
  ];
  const cells = tiers.map((t) => {
    const cell = group([glassTank(w, t.h, t.d, { top: t.top, mid: t.mid, deep: t.deep, frame: gold, lid: false, sand: t.sand, bar: 0.045, kind: 'gloss' })], { p: [0, t.y, back + t.d / 2 + 0.02] });
    g.add(cell);
    // the ledge under the next step: red lacquer with a gilt lip and a strip of light
    g.add(part(rbox(w + 0.06, 0.1, t.d + 0.02, 0.02, 1), rose, 'gloss', { p: [0, t.y - 0.05, back + t.d / 2 + 0.02] }));
    g.add(part(rbox(w + 0.08, 0.025, t.d + 0.05, 0.01, 1), gold, 'gloss', { p: [0, t.y - 0.105, back + t.d / 2 + 0.02] }));
    return cell;
  });
  // posts at both ends tie the steps together
  for (const s of [-1, 1]) {
    g.add(part(rbox(0.12, 2.3, 0.14, 0.03, 2), rose, 'gloss', { p: [s * (w / 2 + 0.07), 1.2, back + 0.09] }));
    for (const y of [0.42, 1.0, 1.64, 2.14]) g.add(part(rbox(0.15, 0.05, 0.17, 0.015, 1), gold, 'gloss', { p: [s * (w / 2 + 0.07), y, back + 0.09] }));
    g.add(part(lathe([[0, 0], [0.09, 0], [0.095, 0.03], [0.06, 0.05], [0.075, 0.1], [0.05, 0.16], [0, 0.18]], 14), gold, 'gloss', { p: [s * (w / 2 + 0.07), 2.34, back + 0.09] }));
  }

  // bottom: crabs and lobsters
  const [low, midT, topT] = cells;
  for (const [x, z, s, ry] of [[-0.8, 0.22, 0.84, 0.15], [-0.28, 0.24, 0.9, -0.12], [-0.53, -0.12, 0.8, 0.1]]) low.add(place(crab(s, { tied: false }), { p: [x, z > 0 ? 0.07 : 0.15, z], r: [0, ry, 0] }));
  low.add(glowing(sph(0.2, 10, 7), 0x4c7f7c, { p: [-0.57, 0.04, -0.18], s: [1.5, 0.6, 0.9] }));
  for (const [x, z, y, ry, tilt] of [[0.48, 0.22, 0.09, 0.2, 0.5], [0.66, -0.2, 0.2, PI - 0.1, -0.5]]) low.add(place(lobster(0.98), { p: [x, y, z], r: [tilt * 0.9, ry, 0] }));
  low.add(place(bubbles(6, 0.34, 3), { p: [-0.05, 0.08, 0.3] }), place(bubbles(6, 0.36, 8), { p: [1.02, 0.08, 0.1] }));
  low.add(place(weed(0.3, 5), { p: [-1.03, 0.05, 0.1] }), place(weed(0.32, 9), { p: [0.24, 0.05, -0.1] }));
  // middle: the big ones
  for (const [k, len, x, y, z, ry] of [['star', 0.6, -0.62, 0.27, 0.12, 0.1], ['grouper', 0.64, 0.16, 0.24, 0.1, 0.12], ['star', 0.46, 0.82, 0.31, 0.06, PI - 0.2], ['grouper', 0.36, -0.2, 0.36, -0.16, PI]]) midT.add(place(fish(len, KINDS[k]), { p: [x, y, z], r: [0, ry, 0] }));
  midT.add(place(bubbles(10, 0.4, 12), { p: [-1.0, 0.07, 0.1] }), place(bubbles(8, 0.4, 14), { p: [0.52, 0.07, 0.16] }), place(weed(0.36, 13, [0x9a2f58, 0xff86a6]), { p: [1.03, 0.05, 0.04] }), place(weed(0.3, 15), { p: [-0.28, 0.05, -0.1] }));
  // top: a shoal
  const shoal = [['gold', -0.86, 0.27], ['tilapia', -0.55, 0.17], ['gold', -0.5, 0.33], ['tilapia', -0.2, 0.25], ['pomfret', 0.2, 0.22], ['pomfret', 0.42, 0.33], ['pomfret', 0.5, 0.16], ['gold', 0.86, 0.26]];
  shoal.forEach(([k, x, y], i) => topT.add(place(fish(k === 'pomfret' ? 0.23 : 0.28, KINDS[k]), { p: [x, y, 0.02 + (i % 3) * 0.05], r: [0, i > 3 ? PI - 0.15 : 0.15, 0] })));
  topT.add(place(bubbles(7, 0.34, 21), { p: [0.02, 0.07, 0.1] }), place(bubbles(6, 0.34, 23), { p: [1.02, 0.07, 0.1] }), place(weed(0.3, 25), { p: [-1.03, 0.05, 0.02] }), place(weed(0.26, 27), { p: [0.7, 0.05, 0] }));

  // water runs from step to step through gilt spouts
  for (const [x, t0, t1] of [[-0.88, 2, 1], [0.34, 2, 1], [-0.42, 1, 0], [0.94, 1, 0]]) {
    const a = tiers[t0], b = tiers[t1], z0 = back + a.d + 0.02, yA = a.y - 0.03, yB = b.y + b.h - 0.03;
    g.add(part(rbox(0.13, 0.035, 0.1, 0.012, 1), gold, 'gloss', { p: [x, yA, z0 + 0.03] }));
    g.add(part(paintGrad(sweep([[x, yA + 0.02, z0 + 0.04], [x, yA, z0 + 0.1], [x, (yA + yB) / 2, z0 + 0.13], [x, yB, z0 + 0.14]], { rx: 0.045, ry: 0.012, radial: 6, tubular: 10 }), 0xffffff, 0xbdf6f4, 'y'), null, 'glow'));
    for (let i = 0; i < 5; i++) g.add(part(sph(0.02 + (i % 2) * 0.01, 6, 4), 0xffffff, 'glow', { p: [x - 0.07 + i * 0.035, yB + 0.005, z0 + 0.14 + (i % 2) * 0.03] }));
  }

  // the signboard: a lit red box, gold characters, a fish of gold leaping over it
  const top = group([], { p: [0, 2.35, back + 0.17] });
  top.add(part(rbox(w + 0.1, 0.1, 0.42, 0.03, 1), rose, 'gloss', { p: [0, -0.2, 0.02] }));
  top.add(part(rbox(1.72, 0.42, 0.13, 0.05, 2), gold, 'gloss', { p: [0, 0.04, 0.09] }));
  top.add(part(paintGrad(rbox(1.64, 0.34, 0.13, 0.04, 2), 0xb3140f, 0xff4a30, 'y'), null, 'glow', { p: [0, 0.04, 0.1] }));
  top.add(place(label('生猛海鲜', 0.33, { color: '#ffe27a', stroke: '#8f120c', strokeW: 0.14, padX: 0.06, padY: 0.02 }), { p: [0, 0.035, 0.17] }));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) top.add(part(torus(0.11 - i * 0.035, 0.016, 6, 18, PI), gold, 'gloss', { p: [s * 1.0, -0.13, 0.12] }));
  const leap = group([place(fish(0.62, { back: 0xff9a1e, belly: 0xffe88a, fin: 0xff6a1e, deep: 0.46, finish: 'glow' }), { r: [0, -0.15, 0.32] })], { p: [0, 0.44, 0.1] });
  top.add(leap);
  for (const [x, y, r, a] of [[-0.42, 0.24, 0.13, 0.4], [-0.62, 0.22, 0.085, 0.2], [0.42, 0.24, 0.12, -0.3], [0.6, 0.22, 0.08, -0.2]]) { // the wave it leaps from
    top.add(part(torus(r, 0.032, 7, 18, PI * 1.45), 0x47b8e6, 'gloss', { p: [x, y, 0.06], r: [0, 0, a] }));
    top.add(part(sph(0.035, 8, 6), 0xffffff, 'gloss', { p: [x, y, 0.07] }));
  }
  g.add(top);
  g.add(glow(0x4fe6f0, 4.2, 0.5, { p: [0, 1.15, back - 0.1] }), glow(0xffb04a, 1.9, 0.35, { p: [0, 2.5, back + 0.1] }));
  return bake(fitted(g, 0.93));
}
/* ---------------------------------------------------- daichow-6 桌椅 */

// The square-topped red plastic stool every open-air kitchen owns, 0.46 high.
function plasticStool(color = C.plasticRed) {
  const dk = darken(color, 0.28), hi = lighten(color, 0.12), g = group([], null, 'stool'), h = 0.46;
  g.add(part(rbox(0.34, 0.045, 0.34, 0.02, 2), hi, 'soft', { p: [0, h - 0.022, 0] }));
  g.add(part(cyl(0.05, 0.05, 0.004, 14), darken(color, 0.65), 'matte', { p: [0, h + 0.001, 0] }));
  for (let i = 0; i < 4; i++) {
    const side = group([], { r: [0, i * PI / 2, 0] });
    // one side of the stool: two splayed legs under an arch
    const o = [[-0.16, h - 0.03], [-0.202, 0], [-0.135, 0], [-0.115, 0.2]];
    for (let k = 0; k <= 6; k++) { const a = PI - (k / 6) * PI; o.push([Math.cos(a) * 0.098, 0.25 + Math.sin(a) * 0.07]); }
    o.push([0.115, 0.2], [0.135, 0], [0.202, 0], [0.16, h - 0.03]);
    side.add(part(paintGrad(plate(o.reverse(), 0.024, 0.006), dk, color, 'y'), null, 'soft', { p: [0, 0, 0.182], r: [-0.09, 0, 0] }));
    g.add(side);
  }
  return g;
}

// Round stool on chromed legs with a red vinyl cushion, 0.48 high.
function chromeStool() {
  const g = group([], null, 'stool'), steel = lighten(C.steel, 0.1);
  g.add(part(lathe([[0, 0.42], [0.17, 0.42], [0.185, 0.43], [0.19, 0.45], [0.185, 0.475], [0.15, 0.492], [0, 0.5]], 22), P.cloth, 'gloss'));
  g.add(part(cyl(0.193, 0.193, 0.028, 22), steel, 'metal', { p: [0, 0.428, 0] }));
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * PI / 2; g.add(part(sweep([[Math.cos(a) * 0.12, 0.42, Math.sin(a) * 0.12], [Math.cos(a) * 0.17, 0.2, Math.sin(a) * 0.17], [Math.cos(a) * 0.21, 0.01, Math.sin(a) * 0.21]], { rx: 0.014, radial: 7, tubular: 6 }), steel, 'metal')); g.add(part(sph(0.02, 7, 5), P.blackIron, 'soft', { p: [Math.cos(a) * 0.21, 0.014, Math.sin(a) * 0.21] })); }
  g.add(part(torus(0.178, 0.01, 6, 24), steel, 'metal', { p: [0, 0.17, 0], r: [PI / 2, 0, 0] }));
  return g;
}

// A round table cloth: flat on top (y = topY), falling to `hem` in n soft folds.
// bands: [[share of the drop from the hem, colour], ...] for borders along the hem.
function clothOver(r, topY, hem, n, color, fold, { flare = 0.08, depth = 0.05, band = null, kind = 'matte', lean = false } = {}) {
  const drop = topY - hem, prof = [[r + flare, 0]];
  for (const k of lean ? [0.12, 0.13, 0.4, 0.75] : [0.06, 0.12, 0.13, 0.25, 0.45, 0.7, 0.88]) prof.push([r + flare * Math.pow(1 - k, 1.3), k]);
  prof.push([r + 0.004, 0.95], ...(lean ? [] : [[r - 0.006, 0.985]]), [r - 0.03, 1], ...(lean ? [] : [[r * 0.5, 1]]), [0, 1]);
  const g = lathe(prof.map(([x, k]) => [x, hem + k * drop]), n * (lean ? 4 : 6), { exact: true }), pos = g.attributes.position;
  const fall = (y) => clamp((topY - 0.02 - y) / drop);
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + Math.sin(Math.atan2(pos.getZ(i), pos.getX(i)) * n) * depth * fall(pos.getY(i));
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i), pos.getZ(i) * k);
  }
  g.computeVertexNormals();
  const a = new THREE.Color(color), b = new THREE.Color(fold), hi = new THREE.Color(band || color), c = new THREE.Color();
  return part(paintFn(g, (x, y, z) => {
    const f = fall(y);
    c.copy(band && (y - hem) / drop < 0.125 ? hi : a);
    return c.lerp(b, (0.5 - Math.sin(Math.atan2(z, x) * n) * 0.5) * f * 0.75);
  }), null, kind);
}

// A place laid at the table, facing the guest who sits toward +Z of it.
function setting({ rich = false } = {}) {
  const W = C.ceramic, g = group([], null, 'setting');
  if (rich) g.add(part(lathe([[0, 0], [0.1, 0], [0.118, 0.008], [0.112, 0.011], [0, 0.008]], 14), C.gold, 'gloss'));
  g.add(part(lathe([[0, 0, W], [0.05, 0, W], [0.085, 0.012, W], [0.085, 0.012, rich ? C.gold : C.lanternRed], [0.09, 0.016, W], [0.082, 0.017, W], [0.05, 0.007, W], [0, 0.007, W]], 14), null, 'gloss', { p: [0, rich ? 0.01 : 0, 0] }));
  if (rich) { // a red napkin folded into a fan
    for (let i = 0; i < 5; i++) g.add(part(petal(0.13, 0.05, { th: 0.012, both: true, fat: 1.5 }), byColor(P.ribbon, i), 'matte', { p: [0, 0.018, 0], r: [-0.15, 0, (i - 2) * 0.32] }));
    g.add(part(torus(0.017, 0.006, 5, 10), C.gold, 'gloss', { p: [0, 0.03, 0], r: [PI / 2, 0, 0] }));
  } else {
    g.add(part(lathe([[0, 0, W], [0.022, 0, W], [0.045, 0.03, W], [0.045, 0.03, C.ceramicBlue], [0.049, 0.04, C.ceramicBlue], [0.045, 0.041, W], [0.022, 0.012, W], [0, 0.01, W]], 14), null, 'gloss', { p: [0, 0.008, 0] }));
  }
  const cup = rich ? C.gold : C.ceramicBlue;
  g.add(part(lathe([[0, 0, W], [0.016, 0, W], [0.026, 0.034, W], [0.026, 0.034, cup], [0.028, 0.042, cup], [0.024, 0.042, W], [0.02, 0.03, 0xb9772e], [0, 0.03, 0xb9772e]], 12), null, 'gloss', { p: [-0.12, 0, -0.06] }));
  for (const x of [0.118, 0.132]) g.add(part(rbox(0.007, 0.007, 0.2, 0.003, 1), rich ? 0x2a1a1c : C.woodDark, 'soft', { p: [x, 0.006, 0] }));
  return g;
}
const byColor = (c, i) => (i % 2 ? darken(c, 0.18) : c);

// Tissue roll in a plastic drum, as on every table outdoors.
function tissueDrum() {
  return group([
    part(lathe([[0, 0], [0.062, 0], [0.066, 0.01], [0.066, 0.1], [0.05, 0.118], [0.022, 0.12], [0, 0.112]], 16), 0xf5a3b6, 'soft'),
    part(petal(0.08, 0.06, { th: 0.02, both: true, bend: 0.4 }), 0xfff6f2, 'matte', { p: [0, 0.112, 0] }),
    part(cyl(0.067, 0.067, 0.03, 16), 0xe5647f, 'soft', { p: [0, 0.045, 0] }),
  ]);
}

// Seat things evenly around a table: put(i) builds one, dist from the centre.
function around(angles, dist, make, turn = 0) {
  return angles.map((deg, i) => { const a = deg * PI / 180; return place(make(i), { p: [Math.sin(a) * dist, 0, Math.cos(a) * dist], r: [0, a + PI + turn, 0] }); });
}

// 普通: a folding table and four plastic stools.
function tableFolding(lean = false) {
  const g = group([], null, 'table-0'), y = 0.74, w = 0.94, grey = C.steelDark, few = (o) => (lean ? thin(o, 0.02) : o);
  g.add(part(rbox(w, 0.036, w, 0.016, 2), lighten(grey, 0.2), 'metal', { p: [0, y - 0.018, 0] }));
  g.add(part(rbox(w - 0.03, 0.02, w - 0.03, 0.008, 1), 0xf0dfb4, 'soft', { p: [0, y - 0.004, 0] }));
  const line = 0xd8584a, e = w / 2 - 0.09;
  for (const s of [-1, 1]) { g.add(part(box(e * 2, 0.002, 0.012), line, 'soft', { p: [0, y + 0.0065, s * e] })); g.add(part(box(0.012, 0.002, e * 2), line, 'soft', { p: [s * e, y + 0.0065, 0] })); }
  // crossed steel legs
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) g.add(part(sweep([[k * 0.4, 0.015, s * (0.36 - (k > 0 ? 0.03 : 0))], [-k * 0.38, y - 0.05, s * (0.36 - (k > 0 ? 0.03 : 0))]], { rx: 0.016, radial: 8, tubular: 4 }), grey, 'metal'));
    g.add(part(cyl(0.014, 0.014, 0.7, 7), grey, 'metal', { p: [s * 0.4, 0.05, 0], r: [PI / 2, 0, 0] }));
    for (const k of [-1, 1]) g.add(part(sph(0.024, 8, 6), P.blackIron, 'soft', { p: [k * 0.4, 0.018, s * 0.35] }));
  }
  const on = (o, x, z, ry = 0, s = 1) => g.add(place(few(o), { p: [x, y + 0.006, z], r: [0, ry, 0], s }));
  on(tissueDrum(), -0.3, -0.26); on(chilliSaucer(), 0.26, -0.24, 0.3); on(teaPot(), -0.22, 0.06, 0.5, 1.05); on(wokDish('friedrice'), 0.16, 0.17, 0.3, 0.95);
  for (const o of around([28, 118, 205, 300], 0.78, () => few(plasticStool()))) g.add(o);
  return bake(g);
}

// 升级: a round table in a red cloth, laid for five, with cushioned stools.
function tableRound(lean = false) {
  const g = group([], null, 'table-1'), y = 0.76, r = 0.74;
  g.add(clothOver(r, y, 0.3, 9, P.cloth, P.clothFold, { band: 0xf3c04c, lean }));
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.6; g.add(part(cyl(0.026, 0.026, 0.4, 8), C.steelDark, 'metal', { p: [Math.cos(a) * 0.5, 0.2, Math.sin(a) * 0.5] })); }
  const seats = [35, 100, 172, 245, 318];
  for (const o of around(seats, 0.55, () => setting())) { o.position.y = y + 0.002; g.add(o); }
  const on = (o, x, z, ry = 0, s = 1) => g.add(place(o, { p: [x, y + 0.002, z], r: [0, ry, 0], s }));
  on(wokDish('kangkung'), 0.2, 0.08, 0.4, 0.95); on(wokDish('gulurou'), -0.17, 0.2, 0.2, 0.95); on(teaPot(), -0.1, -0.19, 0.4, 1.15);
  for (const o of around(seats, 1.0, () => chromeStool())) g.add(o);
  return bake(g);
}

// Carved rosewood armchair, front toward +Z, 1.18 high, with a silk cushion. lean: for a hall
// full of them, without the carving nobody sees from the street.
function carvedChair(lean) {
  const w = 0x9a4527, dk = P.rosewood, gold = 0xffbe45, g = group([], null, 'chair'), K = 'gloss';
  const rod = (pts, r, c = w, tub = 8) => g.add(part(sweep(pts, { rx: lean ? r * 1.1 : r, radial: lean ? 4 : 6, tubular: lean ? Math.ceil(tub * 0.45) : tub, caps: !lean }), c, K));
  g.add(part(rbox(0.54, 0.055, 0.5, 0.02, 1), w, K, { p: [0, 0.46, 0] }));
  g.add(part(rbox(0.545, 0.014, 0.505, 0.006, 1), gold, 'metal', { p: [0, 0.437, 0] }));
  g.add(part(rbox(0.44, 0.075, 0.41, 0.035, 2), P.cloth, 'soft', { p: [0, 0.515, 0.01] }));
  g.add(part(rbox(0.448, 0.012, 0.418, 0.005, 1), gold, 'soft', { p: [0, 0.512, 0.01] }));
  for (const s of [-1, 1]) {
    rod([[s * 0.245, 0, 0.22], [s * 0.235, 0.25, 0.215], [s * 0.235, 0.5, 0.21], [s * 0.25, 0.72, 0.2]], 0.024);
    rod([[s * 0.245, 0, -0.23], [s * 0.235, 0.45, -0.215], [s * 0.235, 0.8, -0.225], [s * 0.225, 1.12, -0.275]], 0.024);
    rod([[s * 0.232, 0.8, -0.23], [s * 0.285, 0.76, -0.06], [s * 0.285, 0.73, 0.12], [s * 0.25, 0.725, 0.24]], 0.024, w, 10);
    g.add(part(sph(0.032, 9, 7), gold, 'metal', { p: [s * 0.25, 0.725, 0.245] }));
    rod([[s * 0.24, 0.12, 0.22], [s * 0.24, 0.12, -0.22]], 0.015, dk, 3);
    // carved bracket under the seat, seen from the side
    g.add(part(rbox(0.018, 0.06, 0.36, 0.006, 1), dk, K, { p: [s * 0.24, 0.4, 0] }));
  }
  for (const z of [0.22, -0.225]) rod([[-0.24, 0.09, z], [0.24, 0.09, z]], 0.017, dk, 3);
  if (!lean) g.add(place(scroll(0.34, gold, 'metal'), { p: [0, 0.385, 0.225] }), place(scroll(0.34, gold, 'metal'), { p: [0, 0.385, -0.235], r: [0, PI, 0] }));
  // crest rail with upturned ends, and the carved splat, dressed on both faces
  rod([[-0.34, 1.13, -0.3], [-0.24, 1.125, -0.28], [-0.1, 1.16, -0.265], [0, 1.175, -0.26], [0.1, 1.16, -0.265], [0.24, 1.125, -0.28], [0.34, 1.13, -0.3]], 0.03, w, 18);
  for (const s of [-1, 1]) g.add(part(sph(0.036, 9, 7), gold, 'metal', { p: [s * 0.345, 1.132, -0.302] }));
  const splat = group([], { p: [0, 0.82, -0.238], r: [-0.09, 0, 0] });
  splat.add(part(rbox(0.23, 0.64, 0.03, 0.012, 1), w, K));
  for (const s of [-1, 1]) {
    const face = group([], { p: [0, 0, s * 0.016], r: [0, s < 0 ? PI : 0, 0] });
    face.add(part(torus(0.082, 0.012, 5, 18), gold, 'metal', { p: [0, 0.14, 0] }), part(cyl(0.074, 0.074, 0.012, 22), P.cloth, K, { p: [0, 0.14, 0], r: [PI / 2, 0, 0] }), part(sph(0.017, 8, 6), gold, 'metal', { p: [0, 0.14, 0.008] }));
    for (let i = 0; i < 5 && !lean; i++) { const a = (i / 5) * TAU; face.add(part(sph(0.021, 6, 4), gold, 'metal', { p: [Math.sin(a) * 0.037, 0.14 + Math.cos(a) * 0.037, 0.006], s: [1, 1, 0.5] })); }
    if (lean) face.add(part(rbox(0.03, 0.2, 0.012, 0.004, 1), gold, 'metal', { p: [0, -0.12, 0] })); else face.add(place(scroll(0.17, gold, 'metal'), { p: [0, -0.06, 0] }), place(scroll(0.13, gold, 'metal'), { p: [0, -0.2, 0], r: [0, 0, PI] }));
    splat.add(face);
  }
  g.add(splat);
  return g;
}

// 满星: the banquet table: two cloths, a turning glass top full of dishes, six carved chairs.
function tableBanquet(lean = false) {
  const g = group([], null, 'table-2'), y = 0.79, r = 0.98, dish = (o) => (lean ? thin(o, 0.03) : o);
  g.add(clothOver(r, y - 0.004, 0.03, 13, 0xa8182a, 0x5c0c1c, { flare: 0.1, depth: 0.045, band: P.gilt, lean }));
  g.add(clothOver(r + 0.02, y, y - 0.2, 13, 0xf6be1a, 0xa8660e, { flare: 0.09, depth: 0.05, band: P.lacquer, kind: 'soft', lean }));
  // beads along the edge of the overcloth
  for (let i = 0; i < 39 && !lean; i++) { const a = (i / 39) * TAU, k = 1 + Math.sin(a * 13) * 0.05; g.add(part(sph(0.018, 6, 4), P.lacquer, 'gloss', { p: [Math.cos(a) * (r + 0.112) * k, y - 0.212, Math.sin(a) * (r + 0.112) * k] })); }
  // the turntable: gilt foot, thick clear glass, a bright edge
  const gy = y + 0.075, gr = 0.62;
  g.add(part(lathe([[0, 0], [0.2, 0], [0.22, 0.012], [0.15, 0.03], [0.13, 0.05], [0.17, 0.062], [0, 0.062]], 26), C.gold, 'gloss', { p: [0, y, 0] }));
  g.add(waterSheet(cyl(gr, gr, 0.018, 48), { p: [0, gy - 0.009, 0] }, 0xc9fbf2, 0.42));
  g.add(part(torus(gr, 0.011, 7, 56), 0xb5f7e8, 'glow', { p: [0, gy - 0.008, 0], r: [PI / 2, 0, 0] }));
  g.add(part(torus(gr - 0.05, 0.004, 4, 48), C.gold, 'gloss', { p: [0, gy + 0.002, 0], r: [PI / 2, 0, 0] }));
  const feast = [banquetDish('kamheongcrab'), wokDish('steamfish'), banquetDish('butterprawn'), banquetDish('roastduck'), wokDish('sambalprawn')];
  feast.forEach((d, i) => { const a = (i / 5) * TAU + 0.25; g.add(place(dish(d), { p: [Math.sin(a) * 0.39, gy + 0.002, Math.cos(a) * 0.39], r: [0, a + (i === 1 ? 0.9 : 0), 0], s: 1.04 })); });
  g.add(place(dish(wokDish('bkt')), { p: [0, gy + 0.002, 0], s: 1.02 }));
  g.add(halos([[0, gy + 0.26, 0], [0.05, gy + 0.4, 0], [-0.03, gy + 0.54, 0.02]], 0xffe9d0, 0.34, 0.16));
  const seats = [48, 105, 155, 205, 255, 312];
  for (const o of around([15, ...seats, 345].map((a) => a), 0.8, () => dish(setting({ rich: true })))) { o.position.y = y + 0.002; g.add(o); }
  for (const o of around(seats, 1.34, () => carvedChair(lean))) g.add(o);
  return bake(fitted(g, 0.95));
}

/* --------------------------------------------------- daichow-9 大招牌 */

// 普通: a painted cloth banner tied to a bamboo pole.
function signBanner() {
  const g = group([], null, 'sign-0'), w = 3.0, h = 0.72, R = rng(6);
  const face = picture('banner', 1228, 296, (x, W, H) => {
    x.fillStyle = '#c62a22'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 312; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,200,150' : '70,10,10'},${R() * 0.05})`; x.fillRect(R() * W, 0, 1 + R() * 3, H); } // the weave, washed thin
    x.strokeStyle = 'rgba(255,236,196,0.85)'; x.lineWidth = 7; x.strokeRect(24, 24, W - 48, H - 48);
    x.font = `400 196px ${FONT_DISPLAY}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff0cd';
    [...'一锅端大炒'].forEach((c, i) => x.fillText(c, W * (0.138 + i * 0.181), H * 0.52));
    // sun-bleached edge, a drip of soy sauce, a patch
    const f = x.createLinearGradient(0, 0, 0, H); f.addColorStop(0, 'rgba(255,220,170,0.2)'); f.addColorStop(0.35, 'rgba(255,220,170,0)'); f.addColorStop(1, 'rgba(60,8,10,0.28)');
    x.fillStyle = f; x.fillRect(0, 0, W, H);
  });
  // the cloth sags between its ties and creases toward them
  const ties = [-1, -0.36, 0.36, 1].map((k) => k * (w / 2 - 0.05)), geo = new THREE.PlaneGeometry(w, h, 86, 18), pos = geo.attributes.position;
  const sag = (x) => { let d = 9; for (const t of ties) d = Math.min(d, Math.abs(x - t)); return Math.sin(Math.min(1, d / 0.42) * PI / 2); };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), v = 0.5 - pos.getY(i) / h, k = sag(x);
    const wave = Math.sin(x * 7.5 + v * 1.4) * 0.028 * (0.35 + v) + Math.sin(x * 17 + 1) * 0.008 * (1 - v);
    pos.setXYZ(i, x * (1 - 0.012 * v), pos.getY(i) - k * 0.055 * (1 - v * 0.55) + Math.sin(x * 3 + 0.6) * 0.012 * v, 0.075 + wave + (1 - k) * 0.012);
  }
  geo.computeVertexNormals();
  const cloth = sheet(face, w, h, 'lit', { p: [0, -0.07, 0] }, { geo });
  cloth.material.side = THREE.DoubleSide; cloth.material.transparent = false; cloth.castShadow = true;
  g.add(cloth);
  // bamboo pole with its joints, rope loops, two nails in the wall
  const py = h / 2 + 0.03;
  g.add(part(cyl(0.03, 0.034, w + 0.42, 10), C.bamboo, 'soft', { p: [0, py, 0.07], r: [0, 0, PI / 2] }));
  for (let i = 0; i < 8; i++) g.add(part(torus(0.032, 0.007, 5, 12), darken(C.bamboo, 0.3), 'soft', { p: [-1.6 + i * 0.457, py, 0.07], r: [0, PI / 2, 0] }));
  for (const x of ties) {
    g.add(part(torus(0.05, 0.009, 6, 16), 0xe8dcc0, 'matte', { p: [x, py - 0.012, 0.07], r: [0, PI / 2, 0] }));
    for (const s of [-1, 1]) g.add(part(petal(0.13, 0.03, { th: 0.008, both: true, bend: s * 0.3 }), 0xe8dcc0, 'matte', { p: [x, py - 0.055, 0.1], r: [0, 0, PI + s * 0.35] }));
  }
  for (const s of [-1, 1]) {
    g.add(part(cyl(0.012, 0.012, 0.12, 7), P.blackIron, 'iron', { p: [s * 1.3, py + 0.24, 0.06], r: [PI / 2, 0, 0] }));
    for (const k of [-1, 1]) g.add(part(sweep([[s * 1.3, py + 0.25, 0.09], [s * 1.3 + k * 0.1, py + 0.02, 0.075]], { rx: 0.008, radial: 5, tubular: 3 }), 0xd8c9a4, 'matte'));
  }
  return bake(g);
}

// 升级: a lit box sign on steel arms under three lamps.
function signBox() {
  const g = group([], null, 'sign-1'), w = 3.15, h = 0.86, z = 0.3;
  for (const s of [-1, 1]) for (const y of [0.24, -0.24]) {
    g.add(part(rbox(0.05, 0.05, z, 0.01, 1), C.steelDark, 'metal', { p: [s * 0.95, y, z / 2] }));
    g.add(part(rbox(0.16, 0.16, 0.025, 0.01, 1), C.steelDark, 'metal', { p: [s * 0.95, y, 0.0125] }));
  }
  g.add(part(rbox(w, h, 0.2, 0.06, 3), 0xb3261c, 'gloss', { p: [0, 0, z] }));
  g.add(part(rbox(w - 0.05, h - 0.05, 0.2, 0.05, 2), C.gold, 'gloss', { p: [0, 0, z + 0.012] }));
  g.add(part(rbox(w - 0.11, h - 0.11, 0.2, 0.045, 2), 0xffd488, 'glow', { p: [0, 0, z + 0.022] }));
  const face = new THREE.PlaneGeometry(w - 0.17, h - 0.17, 28, 8); // brightest in front of the tubes inside
  g.add(part(paintFn(face, (x, y) => mix(0xfffef6, 0xffd488, clamp(Math.hypot(Math.max(0, Math.abs(x) - 0.72) / 0.85, y / 0.4) * 1.05 - 0.12))), null, 'glow', { p: [0, 0, z + 0.1235] }));
  const front = z + 0.126;
  // the name: a line round each character makes it bold, thinner where the strokes stand close
  const em = 0.5, name = picture('box-name', 1000, 232, (x, W, H) => {
    x.font = `400 200px ${FONT_DISPLAY}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = '#c8201a';
    [['一', 9], ['锅', 4], ['端', 0], ['大', 9], ['炒', 9]].forEach(([c, line], i) => { const X = W / 2 + (i - 2) * 186; if (line) { x.lineWidth = line; x.strokeText(c, X, H / 2); } x.fillText(c, X, H / 2); });
  });
  g.add(sheet(name, em * 5, em * 1.16, 'glow', { p: [0.245, 0.085, front] }));
  g.add(place(label('海鲜 · 小炒 · 夜宵', 0.15, { color: '#8a4a12', padX: 0.05, padY: 0.02 }), { p: [0.25, -0.27, front] }));
  // a small wok on a flame at the left end
  const icon = group([], { p: [-1.235, 0, front] });
  icon.add(part(cyl(0.225, 0.225, 0.014, 30), 0xc8201a, 'glow', { r: [PI / 2, 0, 0] }));
  const bowl = Array.from({ length: 13 }, (_, i) => [Math.cos(PI + (i / 12) * PI) * 0.145, Math.sin(PI + (i / 12) * PI) * 0.105]);
  icon.add(part(plate(bowl, 0.01, 0.002), 0xfff2cf, 'glow', { p: [-0.01, 0.0, 0.01] }), part(rbox(0.12, 0.028, 0.01, 0.004, 1), 0xfff2cf, 'glow', { p: [0.17, 0.022, 0.014], r: [0, 0, 0.35] }));
  for (const [x, k] of [[-0.09, 0.8], [0, 1.1], [0.09, 0.8]]) icon.add(part(petal(0.12 * k, 0.07, { th: 0.004, bend: 0.2 }), 0xffc53a, 'glow', { p: [x - 0.01, 0.022, 0.012] }));
  g.add(icon);
  // goose-neck lamps
  const spots = [];
  for (const x of [-1.07, 0, 1.07]) {
    g.add(part(sweep([[x, h / 2 - 0.02, z], [x, h / 2 + 0.17, z + 0.0], [x, h / 2 + 0.23, z + 0.13], [x, h / 2 + 0.17, z + 0.26]], { rx: 0.014, radial: 7, tubular: 14 }), P.blackIron, 'soft'));
    const shade = group([part(lathe([[0.03, 0.09], [0.04, 0.085], [0.1, 0.0]].reverse(), 16), 0x2f8f6b, 'gloss'), part(lathe([[0.03, 0.085], [0.095, 0.0]], 16), 0xfff0c8, 'glow'), part(sph(0.036, 9, 7), 0xfff6dc, 'glow', { p: [0, 0.015, 0] })], { p: [x, h / 2 + 0.09, z + 0.28], r: [0.35, 0, 0] });
    g.add(shade); spots.push([x, h / 2 + 0.09, z + 0.3]);
  }
  g.add(halos(spots, 0xffd9a0, 0.55, 0.6), wash(0xffb45e, 5.2, 3.0, 0.75, [0, 0, 0.012]), wash(0xffe2b0, 3.6, 1.7, 0.5, [0, 0, 0.014]));
  return bake(fitted(g, 1.08));
}

/* neon ------------------------------------------------------------------ */

// The strokes of the five characters as bent glass tubes, on a 100 x 100 grid (y up).
// [corner radius, points...]
const NEON_TEXT = {
  一: [[4, [5, 50], [95, 50]]],
  锅: [[14, [18, 96], [12, 82], [2, 68]], [4, [14, 80], [34, 80]], [4, [7, 60], [33, 60]], [4, [2, 40], [34, 40]], [5, [19, 60], [19, 8], [33, 20]], [4, [56, 94], [90, 94], [90, 68], [56, 68], [56, 94]], [5, [47, 4], [47, 51], [99, 51], [99, 5], [89, 8]], [18, [73, 68], [72, 43], [68, 30], [60, 18]], [10, [73, 38], [86, 21]]],
  端: [[4, [15, 97], [19, 86]], [4, [1, 76], [35, 76]], [4, [9, 63], [13, 40]], [4, [29, 64], [24, 32]], [4, [1, 17], [35, 27]], [4, [71, 97], [71, 73]], [4, [50, 92], [50, 73], [93, 73], [93, 92]], [4, [45, 56], [99, 56]], [4, [72, 56], [67, 39]], [5, [47, 4], [47, 39], [97, 39], [97, 5], [90, 7]], [4, [63.5, 39], [63.5, 14]], [4, [80, 39], [80, 14]]],
  大: [[4, [7, 62], [94, 62]], [26, [50, 95], [49, 60], [36, 28], [7, 5]], [26, [51, 60], [64, 30], [95, 5]]],
  炒: [[4, [6, 68], [11, 49]], [4, [41, 72], [33, 54]], [22, [23, 95], [22, 48], [16, 24], [3, 5]], [18, [23, 46], [30, 27], [44, 10]], [4, [71, 96], [71, 45]], [8, [56, 79], [47, 53]], [8, [85, 79], [97, 58]], [26, [92, 45], [76, 20], [45, 3]]],
};

// A glass tube lit from inside: white-hot along the middle, its colour at the edges.
function neonTube(points, r, color, tubular, hot = lighten(color, 0.8)) {
  const T = tubular || Math.max(3, Math.round(points.length * 1.6)), geo = sweep(points, { rx: r, radial: 7, tubular: T }), n = geo.attributes.normal, core = hot;
  return part(paintFn(geo, (x, y, z, i) => mix(color, core, clamp(n.getZ(i) * 1.25 - 0.2))), null, 'glow');
}

// A set of neon tubes with the light they throw around them: strokes = [{ pts, r, color,
// halo }]. The halo is one additive picture w x h, painted from the same lines.
function neonSign(key, strokes, w, h, { z = 0.05, blur = 0.13, power = 1 } = {}) {
  const g = group([], null, 'neon');
  for (const s of strokes) g.add(neonTube(s.pts, s.r, s.color, s.seg, s.hot));
  const px = 150, map = picture('neon:' + key, Math.round(w * px), Math.round(h * px), (x, W, H) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
    for (const s of strokes) for (const [b, a, wide] of [[blur, 0.55, 2.4], [blur * 0.35, 0.8, 2.2]]) {
      x.shadowColor = hex(s.color); x.shadowBlur = b * px * 2; x.globalAlpha = a * power;
      // draw far outside the picture: only the soft shadow of the line lands on it
      x.shadowOffsetX = W * 2; x.strokeStyle = '#fff'; x.lineWidth = s.r * wide * px;
      x.beginPath(); s.pts.forEach((p, i) => { const X = (p[0] / w + 0.5) * W - W * 2, Y = (0.5 - p[1] / h) * H; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.stroke();
    }
  });
  g.add(sheet(map, w, h, 'add', { p: [0, 0, z] }));
  return g;
}

// Outline of a burning flame, base on y = 0 from -w/2 to w/2: tongues = [[x, height, lean], ...].
function flameOutline(w, tongues, valley = 0.5) {
  const s = new THREE.Shape(), n = tongues.length, vx = (i) => (i === 0 ? -w / 2 : i === n ? w / 2 : (tongues[i - 1][0] + tongues[i][0]) / 2);
  const vy = (i) => (i === 0 || i === n ? Math.min(tongues[Math.min(i, n - 1)][1] * 0.3, 0.3) : Math.min(tongues[i - 1][1], tongues[i][1]) * valley);
  s.moveTo(-w * 0.26, 0); s.quadraticCurveTo(-w * 0.52, 0.02, vx(0), vy(0));
  tongues.forEach(([x, h, lean = 0.06], i) => {
    const x0 = vx(i), y0 = vy(i), x1 = vx(i + 1), y1 = vy(i + 1);
    s.bezierCurveTo(x0 - (x - x0) * 0.35, lerp(y0, h, 0.5), x - (x - x0) * 0.45 - lean, lerp(y0, h, 0.72), x + lean, h);
    s.bezierCurveTo(x + (x1 - x) * 0.2 + lean * 0.4, lerp(y1, h, 0.7), x1 + (x1 - x) * 0.45, lerp(y1, h, 0.45), x1, y1);
  });
  s.quadraticCurveTo(w * 0.52, 0.02, w * 0.26, 0);
  return s.getPoints(7).map((p) => [p.x, p.y]);
}

// 满星: two storeys of neon. Below, the name in bulbs and tubes; above, a wok of fire.
function signNeon() {
  const g = group([], null, 'sign-2'), w = 3.75, yB = -1.08, hB = 1.12, steel = 0x6d7480;
  // the steel frame bolted to the wall
  const bar = (x0, y0, x1, y1, z = 0.07, r = 0.026) => g.add(part(sweep([[x0, y0, z], [x1, y1, z]], { rx: r, radial: 6, tubular: 3 }), steel, 'metal'));
  for (const s of [-1, 1]) {
    bar(s * 1.42, -1.6, s * 1.42, 0.72); bar(s * 0.95, -0.6, s * 0.95, 1.2);
    for (const [a, b] of [[-0.52, -0.1], [-0.1, 0.31], [0.31, 0.72]]) { bar(s * 1.42, a, s * 0.95, b, 0.07, 0.016); bar(s * 1.42, b, s * 0.95, b, 0.07, 0.016); }
    g.add(part(sph(0.05, 8, 6), 0xffbe45, 'metal', { p: [s * 1.42, 0.75, 0.07] }));
  }
  // lower storey: the name on a dark board framed in running bulbs
  g.add(part(rbox(w, hB, 0.2, 0.07, 3), P.lacquer, 'gloss', { p: [0, yB, 0.16] }));
  g.add(part(rbox(w - 0.05, hB - 0.05, 0.2, 0.05, 2), 0xffbe45, 'metal', { p: [0, yB, 0.172] }));
  g.add(part(rbox(w - 0.26, hB - 0.26, 0.2, 0.03, 2), P.night, 'soft', { p: [0, yB, 0.182] }));
  const bulbs = [], nx = 23, ny = 6, bx = w / 2 - 0.075, by = hB / 2 - 0.075;
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) bulbs.push([lerp(-bx, bx, i / nx), yB + s * by]);
  for (let i = 1; i < ny; i++) for (const s of [-1, 1]) bulbs.push([s * bx, yB + lerp(-by, by, i / ny)]);
  bulbs.forEach(([x, y], i) => g.add(part(sph(0.036, 8, 6), i % 3 ? 0xfff1c2 : 0xffb347, 'glow', { p: [x, y, 0.285] })));
  g.add(halos(bulbs.map(([x, y]) => [x, y, 0.3]), 0xffb95a, 0.24, 0.5));

  // 一 is a single line: it gets a narrower place, the other four stand evenly
  const S = [], size = 0.59, gap = 0.094, name = [...'一锅端大炒'], wide = (c) => (c === '一' ? 0.8 : 1) * size;
  let x0 = -(name.reduce((sum, c) => sum + wide(c), 0) + gap * (name.length - 1)) / 2;
  for (const c of name) {
    for (const [r, ...pts] of NEON_TEXT[c]) S.push({ pts: rounded(pts.map(([x, y]) => [x0 + (x / 100) * wide(c), (y / 100 - 0.5) * size, 0]), (r / 100) * size), r: 0.0255, color: 0xff3c1e });
    x0 += wide(c) + gap;
  }
  S.push({ pts: rounded(roundRect(w - 0.36, hB - 0.36, 0.06, 3).concat([[w / 2 - 0.18, hB / 2 - 0.245]]).map(([x, y]) => [x, y, 0]), 0.01), r: 0.013, color: 0x35e0ff, seg: 150 });
  g.add(place(neonSign('name', S, w, hB, { z: -0.03 }), { p: [0, yB, 0.32] }));

  // upper storey: a dark arch, flames, the wok and what is flying out of it
  const arch = [[-1.12, 0], [1.12, 0]];
  for (let i = 0; i <= 18; i++) { const a = (i / 18) * PI; arch.push([Math.cos(a) * 1.12, 0.62 + Math.sin(a) * 0.98]); }
  g.add(part(plate(arch, 0.14, 0.03), P.lacquer, 'gloss', { p: [0, -0.53, 0.06] }));
  g.add(part(plate(arch, 0.14, 0.02), P.night, 'soft', { p: [0, -0.47, 0.09], s: [0.92, 0.92, 1] }));
  const up = group([], { p: [0, -0.5, 0.26] });
  // fire: three layers of it, the outermost reaching over the arch
  const layers = [
    { w: 1.66, z: 0.0, lo: 0xff3a14, hi: 0xc81414, t: [[-0.72, 1.15, -0.1], [-0.4, 1.62, -0.05], [-0.04, 2.14, 0.07], [0.36, 1.72, 0.05], [0.72, 1.2, 0.12]] },
    { w: 1.34, z: 0.035, lo: 0xffa21e, hi: 0xff5a14, t: [[-0.52, 1.0, -0.06], [-0.24, 1.36, -0.04], [0.06, 1.76, 0.05], [0.36, 1.38, 0.03], [0.58, 0.96, 0.08]] },
    { w: 0.98, z: 0.07, lo: 0xfff0a0, hi: 0xffb52a, t: [[-0.3, 1.04, -0.03], [0.02, 1.36, 0.03], [0.32, 1.06, 0.05]] },
  ];
  const N = [];
  for (const l of layers) {
    const o = flameOutline(l.w, l.t);
    up.add(part(paintGrad(plate(o, 0.03, 0.006), l.lo, l.hi, 'y', 0.9), null, 'glow', { p: [0, 0.02, l.z] }));
    if (l.z < 0.05) N.push({ pts: o.map(([x, y]) => [x, y + 0.02, l.z + 0.05]), r: 0.018, color: l.z ? 0xffb41e : 0xff6414, hot: l.z ? 0xfff3a8 : 0xffc85a, seg: 120 });
  }
  // the wok, black iron with a blue-white neon rim, tipped so its food shows
  const wok = group([], { p: [0, 0.62, 0.24], r: [0.42, 0, -0.06] });
  const R = 0.66, prof = [];
  for (let i = 0; i <= 9; i++) { const a = (i / 9) * 1.25; prof.push([Math.sin(a) * R / Math.sin(1.25), -Math.cos(a) * 0.5 + 0.157]); }
  wok.add(part(lathe([...prof, [R + 0.02, 0.012], [R - 0.015, 0.012], ...prof.slice(0, 9).reverse().map(([x, y]) => [x * 0.96, y + 0.03])], 36), 0x3d3a46, 'iron', {}));
  wok.add(part(torus(R + 0.005, 0.022, 7, 48), 0xc9f8ff, 'glow', { r: [PI / 2, 0, 0] }));
  // a heap of fried noodles
  wok.add(glowing(blob(0.45, { squash: 0.28, amp: 0.08, seed: 4, ws: 20, hs: 10 }), 0xb8661e, { p: [0, 0, 0] }));
  const RN = rng(12);
  for (let i = 0; i < 38; i++) {
    const a = RN() * TAU, d = Math.sqrt(RN()) * 0.38, cx = Math.cos(a) * d, cz = Math.sin(a) * d, k = lerp(0.08, 0.17, RN()), a0 = RN() * TAU, pts = [];
    for (let j = 0; j <= 7; j++) { const t = a0 + j * 0.8, X = cx + Math.cos(t) * k * (1 + j * 0.05), Z = cz + Math.sin(t) * k; pts.push([X, 0.145 * Math.sqrt(Math.max(0, 1 - (X * X + Z * Z) / 0.29)) + 0.012 + RN() * 0.02, Z]); }
    wok.add(glowing(sweep(pts, { rx: 0.019, radial: 6, tubular: 16 }), [0xffc24a, 0xf2a030, 0xffd878][i % 3], null, { lo: 0.45 }));
  }
  wok.add(part(cyl(0.035, 0.04, 0.2, 10), P.blackIron, 'iron', { p: [R + 0.1, 0.03, 0], r: [0, 0, -PI / 2 + 0.16] }), part(capsule(0.052, 0.34, 5, 12), C.wood, 'gloss', { p: [R + 0.36, 0.075, 0], r: [0, 0, -PI / 2 + 0.16] }));
  // food: prawns, greens, egg and noodles, in the pan and in the air
  const prawn = () => {
    const pts = Array.from({ length: 8 }, (_, i) => { const a = -0.6 + (i / 7) * 4; return [Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0]; });
    const body = sweep(pts, { rx: (t) => lerp(0.052, 0.024, t), radial: 6, tubular: 16, exact: true });
    const p = group([glowing(body, (x, y, z, i) => (Math.floor(i / 6) % 4 === 0 ? 0xe8401e : 0xff8a5a), null, { lo: 0.62, hi: 1.12 })]);
    for (const a of [-2.75, -2.2]) p.add(glowing(petal(0.1, 0.055, { th: 0.01, both: true, fat: 1.4 }), 0xf0401e, { p: [-0.07, -0.02, 0], r: [0, 0, a] }));
    return p;
  };
  const leafy = () => { const geo = petal(0.24, 0.13, { th: 0.03, both: true, bend: 0.3, nv: 4 }); return glowing(geo, byU(geo, (u, v) => (Math.abs(v) < 0.1 ? 0xb8f08a : v > 0 ? 0x3fc05a : 0x2fa34c))); };
  const egg = () => group([glowing(sph(0.085, 16, 8), 0xfffbef, { s: [1.2, 0.35, 1] }), glowing(sph(0.044, 12, 8), 0xffb81e, { p: [0.01, 0.02, 0] })]);
  for (const [make, x, z, ry] of [[prawn, -0.28, 0.2, 0.3], [prawn, 0.24, 0.24, 2.2], [leafy, 0.02, 0.28, 0.9], [egg, 0.05, 0.02, 0], [leafy, -0.3, -0.02, 2.4], [prawn, 0.34, -0.06, 1.2], [leafy, 0.44, 0.12, 4]]) wok.add(place(make(), { p: [x, 0.17 - Math.hypot(x, z) * 0.12, z], r: [-PI / 2 + 0.5, 0, ry] }));
  up.add(wok);
  for (const [make, x, y, rz, s] of [[prawn, -0.44, 1.08, 0.8, 1.45], [prawn, 0.42, 1.26, -0.7, 1.45], [leafy, -0.16, 1.36, 0.5, 1.25], [leafy, 0.56, 0.98, -1.1, 1.15], [() => place(egg(), { r: [1.1, 0, 0.3] }), 0.12, 1.08, 0, 1.4]]) up.add(group([make()], { p: [x, y, 0.3], r: [0, 0, rz], s }));
  // bulbs round the arch, the neon outline of the fire
  const crown = [];
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * PI; crown.push([Math.cos(a) * 1.075, 0.6 + Math.sin(a) * 0.94, -0.03]); }
  crown.push([1.075, 0.42, -0.03], [1.075, 0.24, -0.03], [-1.075, 0.42, -0.03], [-1.075, 0.24, -0.03]);
  crown.forEach((p, i) => { if (Math.abs(p[0]) > 0.5) up.add(part(sph(0.036, 8, 6), i % 3 ? 0xfff1c2 : 0xffb347, 'glow', { p })); });
  up.add(halos(crown.filter((p) => Math.abs(p[0]) > 0.5).map(([x, y, z]) => [x, y, z + 0.02]), 0xffb95a, 0.24, 0.5));
  const fire = neonSign('fire', N.map((s) => ({ ...s, pts: s.pts.map(([x, y, z]) => [x, y - 1.05, z]) })), 2.6, 2.7, { z: 0.02, blur: 0.2, power: 0.8 });
  up.add(place(fire, { p: [0, 1.05, 0] }));
  g.add(up);
  // two paper lanterns swing from the frame
  for (const s of [-1, 1]) {
    const l = group([], { p: [s * 1.42, 0.62, 0.24], s: 0.9 });
    l.add(part(paintGrad(lathe(Array.from({ length: 9 }, (_, i) => { const a = lerp(-1.25, 1.25, i / 8); return [Math.cos(a) * 0.17, -0.27 + Math.sin(a) * 0.15]; }), 14), 0xd8301c, 0xff7a44, 'y'), null, 'glow'));
    for (const y of [-0.115, -0.425]) l.add(part(cyl(0.062, 0.062, 0.032, 12), 0xffbe45, 'metal', { p: [0, y, 0] }));
    l.add(part(cyl(0.006, 0.006, 0.12, 5), P.blackIron, 'soft', { p: [0, -0.05, 0] }), part(cyl(0.012, 0.03, 0.16, 8), P.ribbon, 'matte', { p: [0, -0.52, 0] }));
    g.add(l);
    bar(s * 1.42, 0.66, s * 1.42, 0.66 + 0.001);
    g.add(part(sweep([[s * 1.42, 0.68, 0.07], [s * 1.42, 0.68, 0.24]], { rx: 0.014, radial: 6, tubular: 2 }), steel, 'metal'));
  }
  g.add(wash(0xff5a24, 5.4, 5.0, 0.8, [0, 0.35, 0.012]), wash(0xff3a5a, 5.6, 2.8, 0.45, [0, yB, 0.014]));
  return bake(g);
}

/** A table of version v for the yard or the hall, where many stand: fewer points, the same look from the street. */
export function leanTable(v) {
  return withTolerance(0.005, () => (v === 2 ? thin(tableBanquet(true), 0.019) : v ? thin(tableRound(true), 0.018) : tableFolding(true)));
}

export const DAICHOW_DECOR = {
  'daichow-3': [seafoodTubs, seafoodTank, seafoodWall],
  'daichow-6': [() => tableFolding(), () => tableRound(), () => tableBanquet()],
  'daichow-9': [signBanner, signBox, signNeon],
};
