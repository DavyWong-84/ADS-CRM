// Proposal art for the growing shop 一锅端: the street corner it stands on. The same corner is
// used for every picture, so what changes between two pictures is only the shop.
//
// Layout (1 unit is about 1 m; the camera looks from +z and a little from the right):
//   x -2.4 .. 2.4   the lot of 一锅端 (first an empty shophouse behind the stall)
//   left of it      同安药行, 美丽理发, 新光洋服 (the game's own street, see src/art/street.js)
//   right of it     a lane and an empty yard, later the restaurant's; 顺发杂货 beyond
//   z < FRONT_Z     buildings; KERB_Z the kerb; z > KERB_Z the wide forecourt
// The shophouse builder is taken over from src/art/street.js, where it is private, and made
// to work for morning and evening as well as night.
import {
  THREE, C, rng, lerp, TAU, clamp, part, group, place, bake, label, glow,
  box, rbox, cyl, cone, sph, capsule, torus, disc, quad, lathe, sweep, blob,
  paintFn, paintGrad, mix, darken, lighten,
} from '../../src/art/kit.js';

export const FRONT_Z = -2.3, KERB_Z = -1.72, PAVE_Y = 0.1;
const HOUSE_W = 3.6, ARCADE_D = 1.15, SHOP_D = 1.3, ARCADE_H = 2.35, BEAM_H = 0.55, FLOOR1_Y = ARCADE_H + BEAM_H;

export const P = {
  lineYellow: 0xd9a52c, lineWhite: 0xd8d4c8, plaster: 0xf3ead8, roofTile: 0xb55a34, timber: 0x6b4226,
  shopGlow: 0xffc46a, shopGlowDeep: 0xd9762b, windowGlow: 0xffb65c, lampWarm: 0xffb866,
  pink: 0xf2a79c, mint: 0x9fd9bd, butter: 0xf4d77c, sky: 0x9cc8ea, lilac: 0xc9b3e6,
  teal: 0x2f8f86, navy: 0x2c4f8e, moss: 0x3f7d4f, maroon: 0x9a4a38,
};

// The times of day. tone(colour, k) pulls a backdrop surface toward the air by k;
// lamps: the street's own lights are on.
export const WHEN = {
  night: { id: 'night', lamps: true, tone: (c, k) => mix(c, 0x1a1736, k), road: 0x35323f, road2: 0x45404e, pave: 0x57525c, sky: ['#0a0d2b', '#1d1a4a', '#4b2f5e', '#8a4a5a'] },
  morning: { id: 'morning', lamps: false, tone: (c, k) => mix(c, 0xe8d9c0, k * 0.22), road: 0x9a8a74, road2: 0xab9a82, pave: 0xb9a98f, sky: ['#4fb0ea', '#8fd3f2', '#d8eef0', '#fbe6bd'] },
  evening: { id: 'evening', lamps: true, tone: (c, k) => mix(c, 0x2c1b40, k * 0.85), road: 0x3f3745, road2: 0x524452, pave: 0x6a5c62, sky: ['#141445', '#3a2468', '#8f3f6e', '#f08a55'] },
};

/* ---------------------------------------------------------------- helpers */

export function noShadow(o) { o.traverse((m) => { m.castShadow = false; }); return o; }
export function fitWidth(mesh, maxW) {
  const w = mesh.geometry.parameters.width;
  if (w > maxW) mesh.scale.setScalar(maxW / w);
  return mesh;
}
export function lamp(color, intensity, distance, p, decay = 1.5) {
  const l = new THREE.PointLight(color, intensity, distance, decay);
  l.position.set(...p);
  return l;
}
// A soft patch of light that faces +z (or lies flat with r), for light on a wall or floor.
export function wash(color, w, h, opacity, t) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
    map: glow(color).material.map, color, opacity, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
  }));
  m.userData.noBake = m.userData.noOutline = true; m.renderOrder = 4;
  return place(m, t);
}

// A rectangle cut into nu x nv flat-coloured cells; faces du x dv.
export function cells(origin, du, dv, nu, nv, colorAt) {
  const pos = [], col = [], idx = [], o = new THREE.Vector3(...origin), a = new THREE.Vector3(...du), b = new THREE.Vector3(...dv);
  const p = new THREE.Vector3(), mid = new THREE.Vector3();
  for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
    const n = pos.length / 3;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      p.copy(o).addScaledVector(a, (iu + u) / nu).addScaledVector(b, (iv + v) / nv);
      pos.push(p.x, p.y, p.z);
    }
    mid.copy(o).addScaledVector(a, (iu + 0.5) / nu).addScaledVector(b, (iv + 0.5) / nv);
    const c = colorAt(iu, iv, mid);
    for (let k = 0; k < 4; k++) col.push(c.r, c.g, c.b);
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// Tiled floor in a checker of two colours: x0..x1, z0..z1 at height y.
export function checker(x0, x1, z0, z1, y, size, colors, kind = 'gloss', seed = 3) {
  const R = rng(seed), cs = colors.map((c) => new THREE.Color(c)), c = new THREE.Color();
  const nx = Math.round((x1 - x0) / size), nz = Math.round((z1 - z0) / size);
  const m = part(cells([x0, y, z0], [0, 0, z1 - z0], [x1 - x0, 0, 0], nz, nx, (iz, ix) => c.copy(cs[(ix + iz) % cs.length]).offsetHSL(0, 0, (R() - 0.5) * 0.03)), null, kind);
  m.castShadow = false;
  return m;
}
// Horizontal stripes on a plane facing +z: timber louvres.
export function louvres(w, h, n, color) {
  const a = new THREE.Color(color), b = new THREE.Color(lighten(color, 0.22));
  return cells([-w / 2, -h / 2, 0], [w, 0, 0], [0, h, 0], 1, n, (iu, iv) => (iv % 2 ? a : b));
}
// Pitched roof plane of tile rows: eave at y = 0, z = 0, climbing toward -z.
export function tileRoof(w, len, slope, color) {
  const g = group([part(box(w, 0.07, len), darken(color, 0.25), 'matte', { p: [0, 0, -len / 2] })]);
  for (let n = Math.round(w / 0.24), i = 0; i < n; i++) {
    g.add(part(cyl(0.055, 0.055, len, 6, true), i % 2 ? color : darken(color, 0.06), 'matte', { p: [-w / 2 + (i + 0.5) * (w / n), 0.035, -len / 2], r: [Math.PI / 2, 0, 0] }));
    g.add(part(sph(0.058, 6, 4), lighten(color, 0.1), 'matte', { p: [-w / 2 + (i + 0.5) * (w / n), 0.035, 0] }));
  }
  return place(g, { r: [slope, 0, 0] });
}
// A sagging string between two points; hang(i) builds what hangs at each of the n stops.
export function stringBetween(a, b, sag, n, hang, { color = 0x1a1820, r = 0.012 } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = group([]);
  const at = (s) => { const p = A.clone().lerp(B, s); p.y -= sag * 4 * s * (1 - s); return p; };
  g.add(part(sweep(Array.from({ length: 11 }, (_, i) => at(i / 10)), { rx: r, radial: 4, tubular: 24, caps: false }), color, 'matte'));
  for (let i = 0; i < n; i++) { const o = hang(i); if (!o) continue; o.position.copy(at((i + 0.5) / n)); g.add(o); }
  return noShadow(g);
}
export const WARM = [0xffe3a6];
export const PARTY = [C.bulb, C.lanternRed, C.bulb, C.plasticGreen, C.bulb, C.plasticYellow, C.bulb, 0x4f9bff];
export const festoonBulb = (colors = PARTY, r = 0.055, halo = 0.3) => (i) => {
  const c = colors[i % colors.length];
  return group([
    part(cyl(0.02, 0.024, 0.05, 7), 0x1a1820, 'soft', { p: [0, -0.02, 0] }),
    part(sph(r, 9, 7), lighten(c, 0.25), 'glow', { p: [0, -0.045 - r, 0] }),
    halo ? glow(c, halo, 0.55, { p: [0, -0.045 - r, 0] }) : null,
  ]);
};

/* -------------------------------------------------------------- shophouse */

export function shutterWindow({ w, h, color, trim, open, T, lit, arch = true }) {
  const g = group([
    part(box(w + 0.16, h + 0.14, 0.06), trim, 'matte', { p: [0, 0, 0.01] }),
    part(rbox(w + 0.3, 0.08, 0.18, 0.02, 1), trim, 'matte', { p: [0, -h / 2 - 0.1, 0.06] }),
  ]);
  if (arch) {
    g.add(part(cyl(w / 2 + 0.08, w / 2 + 0.08, 0.06, 22), trim, 'matte', { p: [0, h / 2 + 0.05, 0], r: [Math.PI / 2, 0, 0] }));
    g.add(part(cyl(w / 2 - 0.02, w / 2 - 0.02, 0.07, 22), open && lit ? P.windowGlow : T.tone(open ? 0xcfe6ea : color, 0.35), open && lit ? 'glow' : 'soft', { p: [0, h / 2 + 0.05, 0.005], r: [Math.PI / 2, 0, 0] }));
    for (const a of [-0.8, 0, 0.8]) g.add(part(box(0.022, w / 2, 0.02), trim, 'matte', { p: [Math.sin(a) * w * 0.24, h / 2 + 0.05 + Math.cos(a) * w * 0.24, 0.045], r: [0, 0, -a] }));
    g.add(part(box(w + 0.04, 0.05, 0.05), trim, 'matte', { p: [0, h / 2 + 0.03, 0.04] }));
  }
  if (open) {
    const room = lit ? paintGrad(box(w, h, 0.02), P.shopGlowDeep, P.windowGlow) : paintGrad(box(w, h, 0.02), 0x8fb0b4, 0xd9ecec);
    g.add(part(room, null, lit ? 'glow' : 'soft', { p: [0, 0, 0.035] }));
    for (const s of [-1, 1]) g.add(part(rbox(w * 0.24, h, 0.03, 0.015, 1), lit ? 0xffdf9c : 0xfff6e4, lit ? 'glow' : 'matte', { p: [s * w * 0.36, 0, 0.05] })); // curtains
  }
  for (const s of [-1, 1]) {
    const leaf = group([
      part(rbox(w / 2 - 0.01, h, 0.035, 0.01, 1), T.tone(darken(color, 0.12), 0.28), 'soft', { p: [(w / 4) * s, 0, -0.02] }),
      part(louvres(w / 2 - 0.09, h - 0.1, 11, T.tone(color, 0.26)), null, 'soft', { p: [(w / 4) * s, 0, 0.001] }),
    ]);
    g.add(group([leaf], open ? { p: [(w / 2) * s * 0.54, 0, 0.13], r: [0, -s * 1.05, 0] } : { p: [0, 0, 0.065] }));
  }
  return g;
}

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

// The street's ginger cat, sitting. 0.42 tall, faces +z.
export function cat() {
  const fur = 0xe8903c, dark = 0xc06a22, pale = 0xfdeed6;
  const g = group([
    part(sph(0.115, 14, 10), fur, 'soft', { p: [0, 0.13, 0], s: [0.95, 1.25, 1.05] }),
    part(sph(0.06, 10, 7), pale, 'soft', { p: [0, 0.15, 0.075], s: [1, 1.3, 0.7] }),
    part(sph(0.1, 14, 10), fur, 'soft', { p: [0, 0.33, 0.03], s: [1.1, 0.94, 1] }),
    part(sph(0.036, 8, 6), pale, 'soft', { p: [0, 0.305, 0.115], s: [1.4, 0.9, 0.7] }),
    part(sph(0.012, 6, 5), 0xe06a6a, 'soft', { p: [0, 0.322, 0.142] }),
    part(sweep([[0.08, 0.03, -0.07], [0.19, 0.03, -0.03], [0.21, 0.035, 0.09], [0.13, 0.03, 0.16]], { rx: (t) => lerp(0.034, 0.024, t), radial: 7, tubular: 12 }), dark, 'soft'),
  ], null, 'cat');
  for (const s of [-1, 1]) {
    g.add(part(cone(0.042, 0.085, 7), fur, 'soft', { p: [s * 0.062, 0.425, 0.03], r: [0, 0, -s * 0.2] }));
    g.add(part(sph(0.015, 7, 5), C.charcoal, 'gloss', { p: [s * 0.042, 0.35, 0.118] }));
    g.add(part(sph(0.036, 8, 6), pale, 'soft', { p: [s * 0.05, 0.03, 0.1], s: [1, 0.8, 1.3] }));
    g.add(part(box(0.05, 0.012, 0.012), dark, 'soft', { p: [s * 0.07, 0.395, 0.09], r: [0, s * 0.5, s * 0.4] }));
  }
  return g;
}

export function pottedPlant(R, T, s = 1, glaze = C.ceramicBlue) {
  const g = group([part(lathe([[0, 0], [0.14, 0], [0.2, 0.16], [0.21, 0.3], [0.18, 0.34], [0.15, 0.3], [0, 0.3]], 16), T.tone(glaze, 0.2), 'gloss')], null, 'plant');
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + R() * 2;
    g.add(part(blob(lerp(0.17, 0.23, R()), { amp: 0.2, seed: Math.floor(R() * 99) + 1, ws: 10, hs: 8 }), T.tone(mix(C.leaf, C.chive, R()), 0.3), 'soft', { p: [Math.cos(a) * 0.1, 0.46 + i * 0.11, Math.sin(a) * 0.1] }));
  }
  return place(g, { s });
}

// The big rain tree at the back of the lane.
function tree(T, h = 5.2, spread = 1.7, seed = 4) {
  const R = rng(seed), g = group([], null, 'tree');
  g.add(part(sweep([[0, 0, 0], [0.08, h * 0.25, 0], [-0.05, h * 0.5, 0.05], [0.1, h * 0.72, 0]], { rx: (t) => lerp(0.24, 0.1, t), radial: 8, tubular: 10 }), T.tone(0x6e4c34, 0.35), 'matte'));
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, d = i === 0 ? 0 : spread * lerp(0.35, 0.95, R());
    g.add(part(blob(lerp(0.75, 1.05, R()), { squash: 0.72, amp: 0.16, seed: i + seed, ws: 14, hs: 10 }), T.tone(mix(0x2f7d46, 0x62a84a, R()), T.lamps ? 0.52 : 0.2), 'matte', { p: [Math.cos(a) * d, h * 0.8 + R() * 1.0 - d * 0.2, Math.sin(a) * d * 0.8] }));
  }
  return noShadow(g);
}

/* ----------------------------------------------------------------- corner */

/**
 * The whole corner without the shop itself, as ONE baked object.
 *   when : 'night' | 'morning' | 'evening'
 *   pools: [x, z, radius, colour, strength]  light painted into the ground
 *   bay  : paint the hawker bay under the stall
 *   yard : the yard to the right is still empty (fence, crates)
 */
export function corner({ when = 'night', pools = [], bay = true, yard = true, treeAt = [6.4, -8.4], lampAt = -2.78, bikeAt = [-4.35, -1.0], lines = 5.2, cover: coverAt = [3.0, 3.6] } = {}) {
  const T = WHEN[when], R = rng(2), root = group([], null, 'corner');
  const lights = [...pools], out = new THREE.Color(), l = new THREE.Color();
  if (T.lamps) { for (const n of NEIGHBOURS) lights.push([n.x, FRONT_Z + 0.2, 3.0, P.shopGlow, 0.9 * n.glowK]); lights.push([lampAt, -0.8, 2.6, P.lampWarm, 0.7]); }
  const lit = (hex, x, z) => {
    out.set(hex);
    let r = 1, g = 1, b = 1;
    for (const [lx, lz, rad, color, k] of lights) {
      const d2 = ((x - lx) ** 2 + (z - lz) ** 2) / (rad * rad); if (d2 >= 1) continue;
      const f = (1 - d2) * (1 - d2) * k; l.set(color); r += l.r * f; g += l.g * f; b += l.b * f;
    }
    return out.setRGB(out.r * r, out.g * g, out.b * b);
  };

  // forecourt and road
  const w = 44, d = 15.72, ground = new THREE.PlaneGeometry(w, d, 176, 64).rotateX(-Math.PI / 2).translate(0, 0, KERB_Z + d / 2);
  ground.deleteAttribute('uv');
  paintFn(ground, (x, y, z) => lit(mix(T.road, T.road2, clamp(0.4 + Math.sin(x * 1.3 + 1.3) * Math.cos(z * 1.7 + 0.4) * 0.35 + Math.sin((x + z) * 2.6) * 0.18)), x, z));
  root.add(part(ground, null, 'matte'));
  const laneG = new THREE.PlaneGeometry(5.3, 13, 20, 40).rotateX(-Math.PI / 2).translate(4.95, 0.003, KERB_Z - 6.5); laneG.deleteAttribute('uv');
  root.add(part(paintFn(laneG, (x, y, z) => lit(mix(T.road, T.pave, 0.35 + Math.sin(x * 2.1) * Math.cos(z * 1.9) * 0.2), x, z)), null, 'matte'));
  const flat = (x, z, ww, dd, color, y = 0.004) => root.add(part(quad(ww, dd), lit(color, x, z).getHex(), 'matte', { p: [x, y, z] }));
  if (bay) { // the hawker bay: worn white lines and its number
    const white = mix(T.road, P.lineWhite, 0.62);
    for (const [x, z, ww, dd] of [[-0.75, 1.62, 3.9, 0.09], [-2.7, 0.02, 0.09, 3.2], [1.2, 0.02, 0.09, 3.2]]) flat(x, z, ww, dd, white);
  }
  if (lines) for (let x = -19; x < 20; x += 2.6) flat(x, lines, 1.4, 0.12, mix(T.road, P.lineWhite, 0.55));
  // drain grating and a manhole
  const grate = group([part(rbox(0.86, 0.03, 0.4, 0.012, 1), T.tone(0x6a6670, 0.3), 'soft', { p: [0, 0.008, 0] })], { p: [2.1, 0, KERB_Z + 0.32] });
  for (let i = 0; i < 6; i++) grate.add(part(box(0.07, 0.02, 0.28), 0x1a1820, 'matte', { p: [-0.31 + i * 0.124, 0.02, 0] }));
  const cover = group([part(cyl(0.34, 0.35, 0.02, 26), mix(T.road, 0x15131a, 0.45), 'soft', { p: [0, 0.006, 0] }), part(torus(0.3, 0.014, 6, 28), mix(T.road2, 0xffffff, 0.12), 'soft', { p: [0, 0.016, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.5] })], { p: coverAt ? [coverAt[0], 0, coverAt[1]] : [0, 0, 60] });
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.hypot(i, j) < 2.5) cover.add(part(box(0.06, 0.012, 0.06), mix(T.road2, 0xffffff, 0.1), 'soft', { p: [i * 0.1, 0.018, j * 0.1] }));
  root.add(grate); if (coverAt) root.add(cover);

  // kerb and pavement, broken by the lane
  const paver = new THREE.Color();
  for (const [x0, x1] of [[-16, 2.5], [7.5, 16]]) {
    for (let n = Math.round((x1 - x0) / 0.6), i = 0; i < n; i++) {
      const kw = (x1 - x0) / n, x = x0 + (i + 0.5) * kw;
      root.add(part(rbox(kw - 0.012, PAVE_Y + 0.03, 0.15, 0.015, 1), lit(T.tone(i % 2 ? 0x34323a : 0xe9e4d8, 0.36), x, KERB_Z).getHex(), 'matte', { p: [x, (PAVE_Y + 0.03) / 2, KERB_Z] }));
    }
    root.add(part(cells([x0, PAVE_Y, FRONT_Z - 0.02], [0, 0, KERB_Z - FRONT_Z], [x1 - x0, 0, 0], 2, Math.round((x1 - x0) / 0.3), (iu, iv, m) => paver.copy(lit(mix(T.pave, T.tone(C.tile, 0.4), R() * 0.35), m.x, m.z))), null, 'matte'));
  }
  const tiles = [T.tone(0xd9c9a8, 0.5), T.tone(0x8f4a34, 0.5)];
  for (const n of NEIGHBOURS) root.add(part(cells([n.x - 1.8, PAVE_Y, FRONT_Z - 1.3], [0, 0, 1.3], [3.6, 0, 0], 4, 12, (iu, iv, m) => paver.copy(lit(tiles[(iu + iv) % 2], m.x, m.z))), null, 'matte'));

  for (const n of NEIGHBOURS) root.add(place(neighbour(n, R, T), { p: [n.x, PAVE_Y, FRONT_Z] }));
  root.add(place(streetLamp(T), { p: [lampAt, PAVE_Y, KERB_Z - 0.26] }));
  root.add(place(kapcai(T), { p: [bikeAt[0], 0, bikeAt[1]], r: [0, bikeAt[2] ?? Math.PI - 0.35, 0] }));
  root.add(place(pottedPlant(R, T, 1.1, C.ceramicBlue), { p: [-6.0, PAVE_Y, FRONT_Z + 0.24] }));

  // what stands at the end of the lane: a wall, trees, roofs of the next street
  const far = T.lamps ? 0.72 : 0.62;
  root.add(part(box(5.1, 2.1, 0.2), T.tone(0xcdbb9a, T.lamps ? 0.6 : 0.3), 'matte', { p: [4.95, 1.05, -10.8] }));
  root.add(place(tree(T), { p: [treeAt[0], 0, treeAt[1]] }), place(tree(T, 4.4, 1.4, 9), { p: [3.4, 0, -11.6] }), place(tree(T, 5.6, 1.9, 17), { p: [11, 0, -9.6] }));
  for (const [x, h, c, ww] of [[1.0, 5.2, P.butter, 3.4], [4.6, 6.0, P.lilac, 3.2], [8.2, 5.4, P.pink, 3.4], [11.8, 6.2, P.mint, 3.4]]) {
    const y0 = 0, z = -14.5;
    root.add(part(box(ww, h, 2), T.tone(c, far), 'matte', { p: [x, y0 + h / 2, z] }));
    root.add(place(tileRoof(ww + 0.1, 1.7, 0.6, T.tone(P.roofTile, far)), { p: [x, h, z + 1.3] }));
    for (const s of [-0.8, 0, 0.8]) root.add(part(box(0.5, 0.8, 0.05), T.lamps && s !== 0 ? 0xf0a850 : T.tone(0x4f7a78, far), T.lamps && s !== 0 ? 'glow' : 'matte', { p: [x + s, h - 1.2, z + 1.02] }));
  }
  if (yard) { // a leaning fence, crates and a banana plant in the empty yard
    for (let i = 0; i < 9; i++) root.add(part(rbox(0.32, 1.15 + (i % 3) * 0.05, 0.04, 0.015, 1), T.tone(i % 2 ? 0xa98a62 : 0x96774f, 0.4), 'matte', { p: [4.1 + i * 0.37, 0.58, -4.4 + Math.sin(i) * 0.03], r: [0, 0, Math.sin(i * 7) * 0.03] }));
    for (const y of [0.35, 0.9]) root.add(part(rbox(3.4, 0.07, 0.04, 0.01, 1), T.tone(0x7d6240, 0.4), 'matte', { p: [5.55, y, -4.35] }));
    [[4.0, 0.17, -3.6, C.plasticBlue], [4.02, 0.5, -3.62, C.plasticRed], [4.52, 0.17, -3.75, C.plasticYellow]].forEach(([x, y, z, c], i) => root.add(part(rbox(0.46, 0.32, 0.36, 0.03, 1), T.tone(c, 0.35), 'soft', { p: [x, y, z], r: [0, i * 0.2, 0] })));
  }
  noShadow(root);
  return bake(root);
}

// What is seen above the roofs, drawn flat behind everything (only the upper 45 % ever shows):
// a gradient, stars or morning clouds, and a hazy line of far hills. hill: height of that line (0..1 from the top).
export function skyTexture(when, hill = 0.34) {
  const w = 780, h = 1040, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d'), T = WHEN[when], R = rng(8), g = x.createLinearGradient(0, 0, 0, h * 0.46);
  T.sky.forEach((c, i) => g.addColorStop([0, 0.36, 0.7, 1][i], c));
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (T.id === 'morning') {
    const puff = (cx, cy, s) => { for (const [dx, dy, r] of [[-62, 8, 30], [-24, -10, 42], [26, -4, 36], [66, 10, 26], [0, 14, 34]]) { const k = x.createRadialGradient(cx + dx * s, cy + dy * s - r * s * 0.3, r * s * 0.2, cx + dx * s, cy + dy * s, r * s); k.addColorStop(0, 'rgba(255,255,255,0.95)'); k.addColorStop(0.75, 'rgba(255,250,240,0.75)'); k.addColorStop(1, 'rgba(255,250,240,0)'); x.fillStyle = k; x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, 7); x.fill(); } };
    puff(130, 70, 1.15); puff(660, 40, 0.8); puff(450, 120, 0.6);
  } else {
    for (let i = 0; i < 130; i++) { const y = R() * h * 0.34, a = (0.3 + R() * 0.7) * (1 - y / (h * 0.42)); x.fillStyle = `rgba(255,${235 + R() * 20 | 0},${205 + R() * 50 | 0},${a.toFixed(2)})`; x.beginPath(); x.arc(R() * w, y, 0.8 + R() * R() * 2.2, 0, 7); x.fill(); }
  }
  for (const [k, up, c] of T.id === 'morning' ? [[0, 0.05, '#a8d6cf'], [1, 0, '#8cc7ae']] : T.id === 'night' ? [[0, 0.05, '#33295c'], [1, 0, '#251f4a']] : [[0, 0.05, '#6b3568'], [1, 0, '#45265a']]) {
    x.fillStyle = c; x.beginPath(); x.moveTo(0, h);
    for (let i = 0; i <= 60; i++) { const u = i / 60; x.lineTo(u * w, h * (hill - up - 0.03 * Math.sin(u * 5.2 + k * 2.4 + 0.6) - 0.016 * Math.sin(u * 13 + k * 4))); }
    x.lineTo(w, h); x.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
