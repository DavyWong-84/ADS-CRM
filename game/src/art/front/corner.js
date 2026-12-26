// The street corner the shop stands on. It is the same corner in all four venues, so what
// changes between two of them is only the shop.
//
// Layout (1 unit is about 1 m; the camera looks from +z and a little from the right):
//   x -2.4 .. 2.4   the lot of 一锅端 (first an empty shophouse behind the stall)
//   left of it      同安药行, 美丽理发, 新光洋服 (the game's own street, see art/street.js)
//   right of it     a lane and an empty yard, later the restaurant's; 顺发杂货 beyond
//   z < FRONT_Z     buildings; KERB_Z the kerb; z > KERB_Z the wide forecourt
import { THREE, C, TAU, rng, lerp, clamp, part, group, place, bake, label, glow, box, rbox, cyl, sph, capsule, torus, quad, lathe, sweep, blob, paintFn, paintGrad, mix, darken, lighten } from './shape.js';
import { FRONT_Z, KERB_Z, PAVE_Y, WHEN, noShadow, cells, louvres, tileRoof, shutterWindow, P } from './walls.js';

const HOUSE_W = 3.6, ARCADE_D = 1.15, SHOP_D = 1.3, ARCADE_H = 2.35, BEAM_H = 0.55, FLOOR1_Y = ARCADE_H + BEAM_H;

const SHOPS = {
  medicine(g, dusk) {
    const zs = -ARCADE_D, back = zs - SHOP_D + 0.08;
    g.add(part(box(2.7, 1.5, 0.08), 0x4a2a18, 'glow', { p: [0, 1.25, back] }));
    for (let r = 0; r < 4; r++) g.add(part(box(2.6, 0.05, 0.1), 0xc98a3c, 'glow', { p: [0, 0.62 + r * 0.42, back + 0.02] }));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) g.add(part(box(0.3, 0.3, 0.04), 0x7a4a26, 'glow', { p: [-1.14 + i * 0.38, 0.84 + r * 0.42, back + 0.04] }), part(sph(0.03, 6, 4), 0xffcf7a, 'glow', { p: [-1.14 + i * 0.38, 0.84 + r * 0.42, back + 0.07] }));
    for (let i = 0; i < 6; i++) g.add(part(cyl(0.09, 0.09, 0.24, 10), i % 2 ? 0xe9dcc0 : 0xb9553a, 'gloss', { p: [-1.1 + i * 0.44, 2.14, back + 0.06] }));
    g.add(part(rbox(1.9, 0.8, 0.45, 0.04, 1), dusk(C.woodDark, 0.15), 'soft', { p: [-0.35, 0.4, zs - 0.3] }));
    g.add(part(box(1.8, 0.16, 0.38), 0xbfe0d8, 'glow', { p: [-0.35, 0.74, zs - 0.3] }));
    g.add(part(lathe([[0, 0], [0.2, 0], [0.24, 0.2], [0.2, 0.46], [0.12, 0.52], [0, 0.52]], 14), dusk(0x7a3a22, 0.1), 'gloss', { p: [1.15, 0, -0.75] }));
  },
  barber(g, dusk) {
    const zs = -ARCADE_D;
    g.add(part(box(1.7, 0.75, 0.1), dusk(P.plaster, 0.35), 'matte', { p: [-0.6, 0.37, zs - 0.05] }));
    g.add(part(box(1.7, 0.08, 0.14), dusk(P.teal, 0.2), 'matte', { p: [-0.6, 0.78, zs - 0.05] }));
    g.add(part(box(0.9, 0.55, 0.03), 0xbfe8ee, 'glow', { p: [-0.7, 1.5, zs - SHOP_D + 0.06] }));
    g.add(part(rbox(0.5, 0.5, 0.5, 0.1, 1), dusk(C.lanternRed, 0.1), 'soft', { p: [-0.6, 0.7, zs - 0.65] }));
    const pole = cyl(0.085, 0.085, 0.62, 16, true), stripes = [new THREE.Color(0xf4f0e8), new THREE.Color(0xd93a30), new THREE.Color(0xf4f0e8), new THREE.Color(0x2f5fc0)];
    paintFn(pole, (x, y, z) => stripes[Math.floor((((Math.atan2(z, x) / TAU + y * 2.2) % 1) + 1) * 4) % 4]);
    g.add(part(pole, null, 'glow', { p: [1.42, 1.5, -0.42] }));
    for (const y of [1.16, 1.84]) g.add(part(cyl(0.1, 0.1, 0.07, 12), 0x9aa0a8, 'gloss', { p: [1.42, y, -0.42] }));
  },
  sundry(g, dusk, R) {
    const zs = -ARCADE_D, back = zs - SHOP_D + 0.1;
    for (const [x, z, s] of [[-1.1, -0.6, 1], [-0.72, -0.78, 0.9], [-0.95, -0.72, 0.8]]) g.add(part(blob(0.26 * s, { squash: 0.8, amp: 0.12, seed: Math.floor(R() * 99) + 1, ws: 10, hs: 7 }), dusk(0xd9c39a, 0.12), 'matte', { p: [x, s === 0.8 ? 0.52 : 0.19, z] }));
    [[0.9, 0.16, C.plasticRed], [0.92, 0.47, C.plasticYellow], [1.28, 0.16, C.plasticBlue]].forEach(([x, y, c]) => g.add(part(rbox(0.42, 0.3, 0.34, 0.03, 1), dusk(c, 0.12), 'soft', { p: [x, y, -0.62] })));
    const tins = [0xd9463a, 0xf0c040, 0x3f8fd0, 0x4fae6a, 0xe9e0c8];
    for (let r = 0; r < 3; r++) {
      g.add(part(box(2.7, 0.05, 0.16), 0x8a5a30, 'glow', { p: [0, 0.75 + r * 0.5, back] }));
      for (let i = 0; i < 7; i++) g.add(part(box(0.24, 0.3, 0.12), tins[Math.floor(R() * tins.length)], 'glow', { p: [-1.14 + i * 0.38, 0.93 + r * 0.5, back] }));
    }
  },
  tailor(g, dusk) {
    const zs = -ARCADE_D;
    g.add(part(box(2.0, 0.5, 0.5), dusk(P.plaster, 0.35), 'matte', { p: [-0.45, 0.25, zs - 0.2] }));
    [[-0.95, 0x24303f], [-0.2, 0xb8a078]].forEach(([x, c]) => {
      g.add(part(capsule(0.2, 0.3, 4, 10), c, 'soft', { p: [x, 1.05, zs - 0.25], s: [1, 1, 0.7] }));
      g.add(part(sph(0.07, 8, 6), 0xd9c8a8, 'soft', { p: [x, 1.44, zs - 0.25] }));
    });
  },
};

// One of the neighbours. Origin: centre of its frontage on the pavement, piers' front at z = 0.
function neighbour(spec, R, T) {
  const w = HOUSE_W, g = group([], null, 'neighbour'), dusk = T.tone;
  const wall = dusk(spec.wall, 0.42), trim = dusk(P.plaster, 0.4), top = FLOOR1_Y + spec.upperH;
  const add = (geo, color, kind, t) => g.add(part(geo, color, kind, t));
  for (const s of [-1, 1]) {
    const pier = rbox(0.3, ARCADE_H, 0.34, 0.04, 1);
    const dado = new THREE.Color(dusk(spec.shutter, 0.35)), body = new THREE.Color(lighten(trim, 0.05));
    paintFn(pier, (x, y) => (y < -ARCADE_H / 2 + 0.62 ? dado : body));
    add(pier, null, 'matte', { p: [s * (w / 2 - 0.15), ARCADE_H / 2, -0.17] });
    add(rbox(0.38, 0.12, 0.42, 0.02, 1), trim, 'matte', { p: [s * (w / 2 - 0.15), ARCADE_H - 0.05, -0.17] });
  }
  add(box(w, 0.1, ARCADE_D), mix(wall, P.shopGlowDeep, 0.3), 'matte', { p: [0, ARCADE_H + 0.3, -0.3 - ARCADE_D / 2] });
  const zs = -ARCADE_D, k = T.lamps ? spec.glowK * 0.8 : 0.95;
  add(paintGrad(box(w - 0.3, ARCADE_H, 0.05), darken(P.shopGlowDeep, 1 - k * 0.85), darken(P.shopGlow, 1 - k), 'y'), null, 'glow', { p: [0, ARCADE_H / 2, zs - SHOP_D] });
  for (const s of [-1, 1]) add(paintGrad(box(0.06, ARCADE_H, SHOP_D), darken(P.shopGlowDeep, 1 - k * 0.6), darken(P.shopGlow, 1 - k * 0.75), 'y'), null, 'glow', { p: [s * (w / 2 - 0.16), ARCADE_H / 2, zs - SHOP_D / 2] });
  add(paintGrad(quad(w - 0.3, SHOP_D), darken(0xc98f4e, 1 - k * 0.8), darken(0xe9b877, 1 - k * 0.9), 'z'), null, 'glow', { p: [0, 0.012, zs - SHOP_D / 2] });
  for (const s of [-1, 1]) add(louvres(0.42, 2.0, 9, dusk(spec.shutter, 0.4)), null, 'matte', { p: [s * (w / 2 - 0.52), 1.0, zs - 0.02], r: [0, s * -0.35, 0] });
  SHOPS[spec.shop](g, dusk, R);

  add(paintGrad(box(w, top - ARCADE_H, 0.3), T.lamps ? mix(wall, P.lampWarm, 0.14) : wall, dusk(spec.wall, 0.6), 'y', 0.8), null, 'matte', { p: [0, (top + ARCADE_H) / 2, -0.17] });
  add(box(w, top, 4.6), dusk(darken(spec.wall, 0.12), 0.5), 'matte', { p: [0, top / 2, -SHOP_D - ARCADE_D - 2.4] }); // the body of the house behind
  for (const s of [-1, 1]) add(rbox(0.26, spec.upperH, 0.1, 0.02, 1), trim, 'matte', { p: [s * (w / 2 - 0.13), FLOOR1_Y + spec.upperH / 2, 0] });
  add(rbox(w, 0.16, 0.5, 0.03, 1), trim, 'matte', { p: [0, top - 0.04, -0.06] });
  add(box(w - 0.5, 0.08, 0.06), trim, 'matte', { p: [0, FLOOR1_Y + 0.62, 0] });
  const n = spec.windows, ww = n === 3 ? 0.62 : 0.86, wh = Math.min(1.15, spec.upperH - 1.25);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (n === 3 ? 0.98 : 1.4);
    g.add(place(shutterWindow({ w: ww, h: wh, color: spec.shutter, trim, open: i === spec.litWindow, T, lit: T.lamps }), { p: [x, FLOOR1_Y + 0.72 + wh / 2, 0] }));
  }
  const tile = dusk(P.roofTile, 0.4);
  g.add(place(tileRoof(w - 0.06, 0.72, 0.62, tile), { p: [0, FLOOR1_Y + 0.02, 0.56] }));
  g.add(place(tileRoof(w - 0.1, 2.9, 0.45, tile), { p: [0, top + 0.02, 0.32] }));
  for (const s of [-1, 1]) add(rbox(0.16, 0.3, 2.9, 0.03, 1), trim, 'matte', { p: [s * (w / 2 - 0.08), top + 0.66, -0.98], r: [0.45, 0, 0] });
  const text = label([...spec.name].join(' '), 0.46, { px: 96, color: spec.sign.color, bg: spec.sign.bg, radius: 0.1, padX: 0.45, padY: 0.2 });
  const bw = text.geometry.parameters.width;
  add(box(bw + 0.1, 0.54, 0.06), dusk(C.gold, 0.35), 'matte', { p: [0, ARCADE_H + 0.27, 0.2] });
  if (T.lamps) text.material.color.setScalar(0.72);
  g.add(place(text, { p: [0, ARCADE_H + 0.27, 0.235] }));
  return noShadow(g);
}

const NEIGHBOURS = [
  { x: -4.2, name: '同安药行', shop: 'medicine', wall: P.mint, shutter: P.timber, upperH: 2.5, windows: 2, sign: { bg: '#1d1714', color: '#e0ac45' }, glowK: 0.85, litWindow: 1 },
  { x: -7.8, name: '美丽理发', shop: 'barber', wall: P.pink, shutter: P.teal, upperH: 2.25, windows: 3, sign: { bg: '#e9e2d0', color: '#c23a2e' }, glowK: 0.7, litWindow: 0 },
  { x: -11.4, name: '新光洋服', shop: 'tailor', wall: P.lilac, shutter: P.maroon, upperH: 2.4, windows: 3, sign: { bg: '#24345e', color: '#e9e2d0' }, glowK: 0.7, litWindow: 1 },
  { x: 9.6, name: '顺发杂货', shop: 'sundry', wall: P.sky, shutter: P.navy, upperH: 2.55, windows: 2, sign: { bg: '#a3271f', color: '#f3c94e' }, glowK: 0.9, litWindow: 0 },
];

/* ------------------------------------------------------- street furniture */

// The lamp post with the street's name on it: 福来街 stands on this corner in every picture.
function streetLamp(T) {
  const iron = T.tone(0x2f6a5c, 0.2), g = group([], null, 'lamp');
  g.add(part(lathe([[0.17, 0], [0.18, 0.08], [0.12, 0.16], [0.13, 0.42], [0.09, 0.5], [0.06, 0.54]], 14), iron, 'soft'));
  g.add(part(cyl(0.045, 0.06, 4.9, 12), iron, 'soft', { p: [0, 2.75, 0] }));
  g.add(part(torus(0.065, 0.02, 6, 14), T.tone(C.gold, 0.2), 'soft', { p: [0, 3.2, 0], r: [Math.PI / 2, 0, 0] }));
  g.add(part(sweep([[0, 5.1, 0], [0, 5.42, 0.1], [0, 5.52, 0.4], [0, 5.4, 0.72]], { rx: 0.034, radial: 7, tubular: 14 }), iron, 'soft'));
  g.add(part(lathe([[0.03, 0.16], [0.07, 0.14], [0.2, 0], [0.19, -0.01]].reverse(), 18), iron, 'soft', { p: [0, 5.26, 0.74] }));
  g.add(part(sph(0.105, 12, 9), T.lamps ? 0xfff0c4 : 0xf6f1e2, T.lamps ? 'glow' : 'gloss', { p: [0, 5.23, 0.74] }));
  if (T.lamps) g.add(glow(P.lampWarm, 1.7, 0.6, { p: [0, 5.22, 0.76] }));
  // name plate, turned a little toward the camera
  const plateG = group([
    part(rbox(1.0, 0.36, 0.035, 0.03, 2), 0x1f6b4a, 'soft'),
    part(rbox(0.94, 0.3, 0.036, 0.025, 1), 0xfaf6ea, 'soft', { p: [0, 0, 0.002] }),
    part(rbox(0.91, 0.27, 0.036, 0.02, 1), 0x1f6b4a, 'soft', { p: [0, 0, 0.004] }),
    label('福来街', 0.235, { color: '#fffdf4', padX: 0.02, padY: 0.02, lit: true, t: { p: [0, 0, 0.024] } }),
  ], { p: [0.1, 4.3, 0.07], r: [0, 0.25, 0] });
  g.add(plateG);
  return g;
}

// Kapcai moped on its stand, front toward +x (taken over from street.js).
function kapcai(T) {
  const body = T.tone(C.plasticRed, 0.2), dark = 0x1b1920, steel = 0x7d838c;
  const wheel = (x) => group([part(torus(0.2, 0.06, 8, 20), dark, 'soft'), part(cyl(0.1, 0.1, 0.06, 12), steel, 'gloss', { r: [Math.PI / 2, 0, 0] })], { p: [x, 0.26, 0] });
  return group([
    wheel(0.47), wheel(-0.47),
    part(rbox(0.62, 0.2, 0.17, 0.07, 2), body, 'gloss', { p: [-0.02, 0.38, 0], r: [0, 0, 0.3] }),
    part(rbox(0.6, 0.2, 0.22, 0.08, 2), body, 'gloss', { p: [-0.4, 0.58, 0], r: [0, 0, -0.1] }),
    part(rbox(0.56, 0.1, 0.24, 0.045, 2), dark, 'soft', { p: [-0.3, 0.71, 0] }),
    part(rbox(0.11, 0.52, 0.4, 0.05, 2), T.tone(C.cream, 0.2), 'gloss', { p: [0.2, 0.56, 0], r: [0, 0, -0.32] }),
    part(cyl(0.03, 0.03, 0.66, 8), steel, 'gloss', { p: [0.39, 0.55, 0], r: [0, 0, 0.3] }),
    part(rbox(0.3, 0.07, 0.15, 0.03, 1), body, 'gloss', { p: [0.47, 0.5, 0] }),
    part(rbox(0.2, 0.18, 0.26, 0.06, 2), body, 'gloss', { p: [0.3, 0.9, 0] }),
    part(cyl(0.07, 0.07, 0.04, 12), 0xf4ecd0, 'gloss', { p: [0.4, 0.9, 0], r: [0, 0, Math.PI / 2] }),
    part(cyl(0.02, 0.02, 0.6, 8), dark, 'soft', { p: [0.27, 1.0, 0], r: [Math.PI / 2, 0, 0] }),
    part(rbox(0.36, 0.26, 0.32, 0.03, 2), T.tone(C.plasticBlue, 0.15), 'soft', { p: [-0.64, 0.88, 0] }),
  ], { r: [0.12, 0, 0] }, 'kapcai');
}

function pottedPlant(R, T, s = 1, glaze = C.ceramicBlue) {
  const g = group([part(lathe([[0, 0], [0.14, 0], [0.2, 0.16], [0.21, 0.3], [0.18, 0.34], [0.15, 0.3], [0, 0.3]], 16), T.tone(glaze, 0.2), 'gloss')], null, 'plant');
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + R() * 2;
    g.add(part(blob(lerp(0.17, 0.23, R()), { amp: 0.2, seed: Math.floor(R() * 99) + 1, ws: 10, hs: 8 }), T.tone(mix(C.leaf, C.chive, R()), 0.3), 'soft', { p: [Math.cos(a) * 0.1, 0.46 + i * 0.11, Math.sin(a) * 0.1] }));
  }
  return place(g, { s });
}

// The big rain tree at the back of the lane.
function tree(T, h = 5.2, spread = 1.7, seed = 4, n = 11) {
  const R = rng(seed), g = group([], null, 'tree');
  g.add(part(sweep([[0, 0, 0], [0.08, h * 0.25, 0], [-0.05, h * 0.5, 0.05], [0.1, h * 0.72, 0]], { rx: (t) => lerp(0.24, 0.1, t), radial: 8, tubular: 10 }), T.tone(0x6e4c34, 0.35), 'matte'));
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, d = i === 0 ? 0 : spread * lerp(0.35, 0.95, R());
    g.add(part(blob(lerp(0.75, 1.05, R()), { squash: 0.72, amp: 0.16, seed: i + seed, ws: 10, hs: 7 }), T.tone(mix(0x2f7d46, 0x62a84a, R()), T.lamps ? 0.52 : 0.2), 'matte', { p: [Math.cos(a) * d, h * 0.8 + R() * 1.0 - d * 0.2, Math.sin(a) * d * 0.8] }));
  }
  return noShadow(g);
}

/* ----------------------------------------------------------------- corner */

// Lines of the ground's grid: `fine` metres apart from a to b, where the light falls, and
// ever wider outside.
function gridLines(from, a, b, to, fine) {
  const out = [];
  for (let v = a; v <= b + 1e-6; v += fine) out.push(v);
  for (let v = a - fine, d = fine; v > from; d *= 1.7, v -= d) out.unshift(v);
  for (let v = b + fine, d = fine; v < to; d *= 1.7, v += d) out.push(v);
  return [from, ...out, to];
}
function floor(xs, zs, y, colorAt) {
  const pos = [], col = [], idx = [], nx = xs.length;
  for (const z of zs) for (const x of xs) { const c = colorAt(x, z); pos.push(x, y, z); col.push(c.r, c.g, c.b); }
  for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < nx; i++) { const a = j * nx + i, b = a + nx; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return part(g, null, 'matte');
}

/**
 * The whole corner without the shop itself, as one baked object that casts no shadow.
 *   when : 'night' | 'morning' | 'evening'
 *   pools: [x, z, radius, colour, strength]  light painted into the ground
 *   bay  : paint the hawker bay under the stall
 *   yard : the yard to the right is still empty (fence, crates)
 */
export function corner({ when = 'night', pools = [], bay = false, yard = true, treeAt = [6.4, -8.4], lampAt = -2.78, bikeAt = [-4.35, -1.0] } = {}) {
  const T = WHEN[when], R = rng(2), root = group([], null, 'corner');
  const lights = pools.map(([x, z, r, c, k]) => [x, z, r, new THREE.Color(c), k]), out = new THREE.Color();
  if (T.lamps) { for (const n of NEIGHBOURS) lights.push([n.x, FRONT_Z + 0.2, 3.0, new THREE.Color(P.shopGlow), 0.9 * n.glowK]); lights.push([lampAt, -0.8, 2.6, new THREE.Color(P.lampWarm), 0.7]); }
  const lit = (hex, x, z) => {
    let r = 1, g = 1, b = 1;
    for (const [lx, lz, rad, l, k] of lights) {
      const d2 = ((x - lx) ** 2 + (z - lz) ** 2) / (rad * rad); if (d2 >= 1) continue;
      const f = (1 - d2) * (1 - d2) * k; r += l.r * f; g += l.g * f; b += l.b * f;
    }
    out.set(hex);
    return out.setRGB(out.r * r, out.g * g, out.b * b);
  };

  // forecourt and road, on past the lower edge of the tallest screen; the lane beside the shop
  root.add(floor(gridLines(-26, -8.4, 9.6, 30, 0.45), gridLines(KERB_Z, KERB_Z, 7.4, 26, 0.38).slice(1), 0, (x, z) => lit(mix(T.road, T.road2, clamp(0.4 + Math.sin(x * 1.3 + 1.3) * Math.cos(z * 1.7 + 0.4) * 0.35 + Math.sin((x + z) * 2.6) * 0.18)), x, z)));
  root.add(floor(gridLines(2.3, 2.3, 7.6, 7.6, 0.53).slice(1, -1), gridLines(-14.7, -5.2, KERB_Z + 0.03, KERB_Z + 0.03, 0.5), 0.003, (x, z) => lit(mix(T.road, T.pave, 0.35 + Math.sin(x * 2.1) * Math.cos(z * 1.9) * 0.2), x, z)));
  for (const [x0, x1, z1] of [[-4, 2.5, -6.4], [7.4, 30, KERB_Z + 0.03]]) root.add(floor([x0, x1], [-16, z1], -0.01, (x, z) => lit(mix(T.road, T.pave, 0.35), x, z))); // behind the houses, seen on wide screens
  if (bay) { // the hawker bay: worn white lines
    const white = mix(T.road, P.lineWhite, 0.62);
    for (const [x, z, w, d] of [[-0.75, 1.62, 3.9, 0.09], [-2.7, 0.02, 0.09, 3.2], [1.2, 0.02, 0.09, 3.2]]) {
      const n = Math.round(Math.max(w, d) / 0.4), xs = [], zs = [];
      for (let i = 0; i <= (w > d ? n : 1); i++) xs.push(x - w / 2 + (w * i) / (w > d ? n : 1));
      for (let i = 0; i <= (w > d ? 1 : n); i++) zs.push(z - d / 2 + (d * i) / (w > d ? 1 : n));
      root.add(floor(xs, zs, 0.005, (px, pz) => lit(white, px, pz)));
    }
  }
  const grate = group([part(box(0.86, 0.03, 0.4), T.tone(0x6a6670, 0.3), 'matte', { p: [0, 0.008, 0] })], { p: [2.1, 0, KERB_Z + 0.32] });
  for (let i = 0; i < 6; i++) grate.add(part(box(0.07, 0.02, 0.28), 0x1a1820, 'matte', { p: [-0.31 + i * 0.124, 0.02, 0] }));
  root.add(grate);

  // kerb and pavement, broken by the lane
  for (const [x0, x1] of [[-13.6, 2.5], [7.5, 13.5]]) {
    const n = Math.round((x1 - x0) / 0.6), kw = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * kw; root.add(part(box(kw - 0.014, PAVE_Y + 0.03, 0.15), lit(T.tone(i % 2 ? 0x34323a : 0xe9e4d8, 0.36), x, KERB_Z).getHex(), 'matte', { p: [x, (PAVE_Y + 0.03) / 2, KERB_Z] })); }
    root.add(part(cells([x0, PAVE_Y, FRONT_Z - 0.02], [0, 0, KERB_Z - FRONT_Z], [x1 - x0, 0, 0], 2, Math.round((x1 - x0) / 0.3), (iu, iv, m) => lit(mix(T.pave, T.tone(C.tile, 0.4), R() * 0.35), m.x, m.z)), null, 'matte'));
  }
  const tiles = [T.tone(0xd9c9a8, 0.5), T.tone(0x8f4a34, 0.5)];
  for (const n of NEIGHBOURS.slice(0, 2)) root.add(part(cells([n.x - 1.8, PAVE_Y, FRONT_Z - 1.3], [0, 0, 1.3], [3.6, 0, 0], 4, 12, (iu, iv, m) => lit(tiles[(iu + iv) % 2], m.x, m.z)), null, 'matte'));

  for (const n of NEIGHBOURS) root.add(place(neighbour(n, R, T), { p: [n.x, PAVE_Y, FRONT_Z] }));
  root.add(place(streetLamp(T), { p: [lampAt, PAVE_Y, KERB_Z - 0.26] }));
  root.add(place(kapcai(T), { p: [bikeAt[0], 0, bikeAt[1]], r: [0, Math.PI - 0.35, 0] }));
  root.add(place(pottedPlant(R, T, 1.1, C.ceramicBlue), { p: [-6.0, PAVE_Y, FRONT_Z + 0.24] }));

  // what stands at the end of the lane: a wall, trees, roofs of the next street
  const far = T.lamps ? 0.72 : 0.62;
  root.add(part(box(10.5, 2.1, 0.2), T.tone(0xcdbb9a, T.lamps ? 0.6 : 0.3), 'matte', { p: [2.25, 1.05, -10.8] }));
  root.add(place(tree(T), { p: [treeAt[0], 0, treeAt[1]] }), place(tree(T, 4.4, 1.4, 9, 7), { p: [3.4, 0, -11.6] }), place(tree(T, 5.6, 1.9, 17, 8), { p: [11, 0, -9.6] }));
  for (const [x, h, c, w] of [[1.0, 5.2, P.butter, 3.4], [4.6, 6.0, P.lilac, 3.2], [8.2, 5.4, P.pink, 3.4], [11.8, 6.2, P.mint, 3.4], [15.4, 5.6, P.butter, 3.6]]) {
    const z = -14.5;
    root.add(part(box(w, h, 2), T.tone(c, far), 'matte', { p: [x, h / 2, z] }));
    root.add(place(tileRoof(w + 0.1, 1.7, 0.6, T.tone(P.roofTile, far)), { p: [x, h, z + 1.3] }));
    for (const s of [-0.8, 0, 0.8]) root.add(part(box(0.5, 0.8, 0.05), T.lamps && s !== 0 ? 0xf0a850 : T.tone(0x4f7a78, far), T.lamps && s !== 0 ? 'glow' : 'matte', { p: [x + s, h - 1.2, z + 1.02] }));
  }
  if (yard) { // a leaning fence, crates
    for (let i = 0; i < 9; i++) root.add(part(box(0.32, 1.15 + (i % 3) * 0.05, 0.04), T.tone(i % 2 ? 0xa98a62 : 0x96774f, 0.4), 'matte', { p: [4.1 + i * 0.37, 0.58, -4.4 + Math.sin(i) * 0.03], r: [0, 0, Math.sin(i * 7) * 0.03] }));
    for (const y of [0.35, 0.9]) root.add(part(box(3.4, 0.07, 0.04), T.tone(0x7d6240, 0.4), 'matte', { p: [5.55, y, -4.35] }));
    [[4.0, 0.17, -3.6, C.plasticBlue], [4.02, 0.5, -3.62, C.plasticRed], [4.52, 0.17, -3.75, C.plasticYellow]].forEach(([x, y, z, c], i) => root.add(part(rbox(0.46, 0.32, 0.36, 0.03, 1), T.tone(c, 0.35), 'soft', { p: [x, y, z], r: [0, i * 0.2, 0] })));
  }
  return bake(noShadow(root));
}
