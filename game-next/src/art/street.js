// Stage-1 backdrop: a Penang-style heritage street on a night-market evening.
//
// What the game camera sees of it (portrait phone, ~48 degrees down, over the counter):
// the road behind the customers and the feet of the shophouses. So the effort goes
// into the ground and ground-level life; the upper floors and roofs exist for wider
// (desktop) views. Everything is dimmed toward a night blue on purpose: the player's
// eyes belong on the counter, the street only has to feel warm, crowded and festive.
//
// Light is faked three ways: warm pools vertex-painted into the ground, unlit 'glow'
// surfaces (shop interiors, bulbs, lanterns) and a handful of glow() sprites.
import { BRIGHT } from '../upcoming.js';
import {
  THREE, C, rng, lerp, TAU, part, group, place, bake, dynamic, label, glow,
  box, rbox, cyl, cone, sph, capsule, torus, disc, quad, lathe, sweep, blob,
  paintFn, paintGrad, mix, darken, lighten,
} from './kit.js';
import { D } from './dims.js';

/* ----------------------------------------------------------------- layout */

const X0 = -9, X1 = 9, Z_BACK = -9, Z_NEAR = 3.5; // ground extent
const KERB_Z = -5.0; // road-side edge of the pavement
const FRONT_Z = -5.9; // front face of the shophouse piers
const PAVE_Y = 0.1; // pavement height above the road
const HOUSE_W = 3.6;
const ARCADE_D = 1.15; // depth of the five-foot way (五脚基)
const SHOP_D = 1.3; // how deep the lit shop interiors go
const ARCADE_H = 2.35; // clear height under the arcade beam
const BEAM_H = 0.55; // the beam that carries the signboard
const FLOOR1_Y = ARCADE_H + BEAM_H; // upstairs floor level

// Colours the shared palette does not have.
const P = {
  night: BRIGHT ? 0xc58a78 : 0x17152e, // everything in the backdrop is mixed toward this
  asphalt: 0x23212c, puddle: 0x2c3352,
  lineYellow: 0xd9a52c, lineWhite: 0xb9b6ae,
  plaster: 0xf3ead8, roofTile: 0xb55a34, timber: 0x6b4226,
  shopGlow: 0xffc46a, shopGlowDeep: 0xd9762b, windowGlow: 0xffb65c,
  lampWarm: 0xffb866, lanternLit: 0xff6a3d, lanternDeep: 0xb31d18,
  pink: 0xf2a79c, mint: 0x9fd9bd, butter: 0xf4d77c, sky: 0x9cc8ea, lilac: 0xc9b3e6,
  teal: 0x2f8f86, navy: 0x2c4f8e, moss: 0x3f7d4f, maroon: 0x9a4a38,
};

// Lit (not glowing) backdrop surfaces are painted already pulled toward P.night by k.
const dusk = (c, k) => mix(c, P.night, BRIGHT ? k * 0.45 : k);

// The five shops, left to right. Upstairs heights differ so the roofline is uneven.
const HOUSES = [
  { name: '美丽理发', shop: 'barber', wall: P.pink, shutter: P.teal, upperH: 2.25, windows: 3, tiles: [0xe9dfc8, 0x3e8f86], sign: { bg: '#e9e2d0', color: '#c23a2e' }, glowK: 0.7, litWindow: 0 },
  { name: '同安药行', shop: 'medicine', wall: P.mint, shutter: P.timber, upperH: 2.5, windows: 2, tiles: [0xd9c9a8, 0x8f4a34], sign: { bg: '#1d1714', color: '#e0ac45' }, glowK: 0.85, litWindow: 1 },
  { name: '南洋茶室', shop: 'kopitiam', wall: P.butter, shutter: P.moss, upperH: 2.3, windows: 3, tiles: [0xe6dcc6, 0x3d7a58], sign: { bg: '#1f4a35', color: '#f0c253' }, glowK: 1.0, litWindow: 2 },
  { name: '顺发杂货', shop: 'sundry', wall: P.sky, shutter: P.navy, upperH: 2.55, windows: 2, tiles: [0xded6c4, 0x3b5f92], sign: { bg: '#a3271f', color: '#f3c94e' }, glowK: 0.9, litWindow: 0 },
  { name: '新光洋服', shop: 'tailor', wall: P.lilac, shutter: P.maroon, upperH: 2.2, windows: 3, tiles: [0xe4dccb, 0x8a4a5c], sign: { bg: '#24345e', color: '#e9e2d0' }, glowK: 0.7, litWindow: 1 },
];
const houseX = (i) => (i - (HOUSES.length - 1) / 2) * HOUSE_W;

// Puddles [x, z, radius]: none in the plain patch around the stall, none right behind a customer.
const PUDDLES = [[-2.45, -2.75, 0.55], [2.35, -3.05, 0.6], [0.35, -4.05, 0.5], [-0.95, -4.6, 0.38], [-4.3, -4.3, 0.6], [5.7, -3.5, 0.65], [4.3, -1.1, 0.6], [-2.9, 1.9, 0.6], [6.6, 1.6, 0.8], [-7.2, -3.1, 0.6], [3.2, 2.4, 0.5]];

/* ---------------------------------------------------------- private helpers */

// Backdrop meshes never cast shadows: they sit behind everything the key light matters for.
function still(o) { o.traverse((m) => { m.castShadow = false; }); return o; }

// Subdivided ground rectangle (XZ plane, facing +Y) so light pools can be vertex-painted.
function grid(x0, x1, z0, z1, step) {
  const w = x1 - x0, d = z1 - z0;
  const g = new THREE.PlaneGeometry(w, d, Math.round(w / step), Math.round(d / step));
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  g.deleteAttribute('uv');
  return g;
}

// A rectangle cut into nu x nv cells that each get their own flat colour (floor tiles,
// louvre slats). origin + u * du + v * dv spans it and it faces du x dv;
// colorAt(iu, iv, centre) -> THREE.Color.
function cells(origin, du, dv, nu, nv, colorAt) {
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

// Horizontal stripes on a plane facing +Z, centred on the origin: reads as timber louvres.
function louvres(w, h, n, color) {
  const a = new THREE.Color(color), b = new THREE.Color(lighten(color, 0.22));
  return cells([-w / 2, -h / 2, 0], [w, 0, 0], [0, h, 0], 1, n, (iu, iv) => (iv % 2 ? a : b));
}

// Paint a round canopy / cone in n alternating panels (crisp panel edges, smooth shading).
function paintPanels(geo, n, colors) {
  const g = geo.toNonIndexed(), pos = g.attributes.position, cols = colors.map((c) => new THREE.Color(c));
  return paintFn(g, (x, y, z, i) => {
    const t = Math.floor(i / 3) * 3;
    const cx = pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2), cz = pos.getZ(t) + pos.getZ(t + 1) + pos.getZ(t + 2);
    const a = (Math.atan2(cz, cx) + TAU) % TAU;
    return cols[Math.floor((a / TAU) * n) % cols.length];
  });
}

// Fake lighting for anything flat on the ground. lights: [x, z, radius, colour, strength];
// shades: [x, z, radius, strength] (soft contact shadows under props). Returns
// lit(hex, x, z) -> THREE.Color (reused: copy it if you keep it).
function groundLighting(lights, shades) {
  const out = new THREE.Color(), l = new THREE.Color();
  const fall = (x, z, cx, cz, r) => { const d2 = ((x - cx) * (x - cx) + (z - cz) * (z - cz)) / (r * r); return d2 >= 1 ? 0 : (1 - d2) * (1 - d2); };
  return (hex, x, z) => {
    out.set(hex);
    let r = 1, g = 1, b = 1, dark = 1;
    for (const [lx, lz, rad, color, k] of lights) {
      const f = fall(x, z, lx, lz, rad) * k;
      if (f <= 0) continue;
      l.set(color);
      r += l.r * f; g += l.g * f; b += l.b * f;
    }
    for (const [sx, sz, rad, k] of shades) dark -= fall(x, z, sx, sz, rad) * k;
    dark = Math.max(0.25, dark);
    return out.setRGB(out.r * r * dark, out.g * g * dark, out.b * b * dark);
  };
}

// Pull every lit (non-glow) surface under `root` further toward night blue. Run after
// bake(): it is the one dial for balancing the whole backdrop against the foreground.
function calmDown(root, amount) {
  if (amount <= 0) return;
  const night = new THREE.Color(P.night);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const kind = o.material.userData.kitKind;
    if (kind === 'glow') return;
    if (!kind) { o.material.color.lerp(night, amount); return; } // signboard labels
    const col = o.geometry.attributes.color.array;
    for (let i = 0; i < col.length; i += 3) {
      col[i] = lerp(col[i], night.r, amount); col[i + 1] = lerp(col[i + 1], night.g, amount); col[i + 2] = lerp(col[i + 2], night.b, amount);
    }
  });
}

/* ----------------------------------------------------------------- ground */

// True inside the patch around the stall that must stay plain.
const nearStall = (x, z, pad = 0) => Math.abs(x) < 1.6 + pad && z > -1.6 - pad;

function ground(R, lit) {
  const g = group([], null, 'ground');
  // road: asphalt with soft blotches and the painted light pools
  const road = grid(X0, X1, KERB_Z - 0.1, Z_NEAR, 0.36);
  paintFn(road, (x, y, z) => {
    const blotch = nearStall(x, z, 0.3) ? 0 : Math.sin(x * 1.7 + 1.3) * Math.cos(z * 2.3 + 0.4) * 0.5 + Math.sin((x + z) * 3.1) * 0.3;
    return lit(mix(P.asphalt, 0x3a3644, 0.22 + blotch * 0.22), x, z);
  });
  g.add(part(road, null, 'soft'));

  // painted lines, worn: double yellow along the kerb, a broken white centre line
  const stripe = (x, z, w, d, color) => {
    const c = lit(color, x, z).getHex();
    g.add(part(quad(w, d), c, 'soft', { p: [x, 0.004, z] }));
  };
  for (let x = X0 + 0.45; x < X1; x += 0.9) {
    stripe(x, KERB_Z + 0.24, 0.9, 0.07, dusk(P.lineYellow, 0.5));
    stripe(x, KERB_Z + 0.4, 0.9, 0.07, dusk(P.lineYellow, 0.5));
  }
  for (let x = X0 + 0.9; x < X1; x += 1.9) stripe(x, -3.7, 1.0, 0.09, dusk(P.lineWhite, 0.62));

  // puddles: a wet dark edge, a sky-blue sheet and a warm smear where a lantern reflects
  for (const [px, pz, pr] of PUDDLES) {
    const wet = lit(darken(P.asphalt, 0.25), px, pz).getHex(), sheet = lit(P.puddle, px, pz).getHex();
    const geo = lathe([[1, 0, wet], [0.74, 0, sheet], [0, 0, sheet]], 14), pos = geo.attributes.position;
    const sx = pr * lerp(1.0, 1.5, R()), sz = pr * lerp(0.55, 0.8, R()), o = [R() * TAU, R() * TAU];
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getZ(i), pos.getX(i)), k = 1 + Math.sin(a * 2 + o[0]) * 0.16 + Math.sin(a * 3 + o[1]) * 0.12;
      pos.setXYZ(i, pos.getX(i) * sx * k, 0, pos.getZ(i) * sz * k);
    }
    const smear = lit(mix(P.puddle, R() < 0.5 ? P.lanternLit : P.lampWarm, 0.4), px, pz).getHex();
    g.add(group([
      part(geo, null, 'gloss'),
      part(disc(1, 10), smear, 'gloss', { p: [sx * 0.1, 0.002, -sz * 0.08], s: [sx * 0.34, 1, sz * 0.16] }),
    ], { p: [px, 0.006, pz], r: [0, (R() - 0.5) * 0.8, 0] }));
  }

  // pavement: concrete pavers by the kerb, patterned tiles in the five-foot way
  const paver = new THREE.Color();
  g.add(part(cells([X0, PAVE_Y, FRONT_Z], [0, 0, KERB_Z - FRONT_Z], [X1 - X0, 0, 0], 2, 40, (iu, iv, m) =>
    paver.copy(lit(dusk(mix(C.concrete, C.tile, R() * 0.5), 0.66), m.x, m.z))), null, 'matte'));
  const arcadeZ = FRONT_Z - ARCADE_D - 0.15;
  HOUSES.forEach((h, i) => {
    const x = houseX(i) - HOUSE_W / 2;
    g.add(part(cells([x, PAVE_Y, arcadeZ], [0, 0, FRONT_Z - arcadeZ], [HOUSE_W, 0, 0], 4, 12, (iu, iv, m) =>
      paver.copy(lit(dusk(h.tiles[(iu + iv) % 2], 0.56), m.x, m.z))), null, 'matte'));
  });
  g.add(part(quad(X1 - X0, arcadeZ - Z_BACK), dusk(P.asphalt, 0.5), 'matte', { p: [0, PAVE_Y, (arcadeZ + Z_BACK) / 2] }));

  // kerb stones painted black and white, the way Malaysian councils do
  for (let i = 0, n = 30, w = (X1 - X0) / n; i < n; i++) {
    const x = X0 + (i + 0.5) * w;
    g.add(part(box(w, PAVE_Y + 0.03, 0.14), lit(dusk(i % 2 ? 0x2a2830 : 0xd9d4c8, 0.6), x, KERB_Z).getHex(), 'matte', { p: [x, (PAVE_Y + 0.03) / 2, KERB_Z] }));
  }

  // cast-iron drain grating at the kerb and a manhole in the road
  const grate = group([part(rbox(0.86, 0.03, 0.46, 0.012, 1), 0x4a4650, 'soft', { p: [0, 0.008, 0] })]);
  for (let i = 0; i < 6; i++) grate.add(part(box(0.07, 0.02, 0.34), 0x0c0b10, 'matte', { p: [-0.31 + i * 0.124, 0.02, 0] }));
  g.add(place(grate, { p: [0.1, 0, KERB_Z + 0.78] }));
  g.add(part(lathe([[0, 0.012, 0x3a3740], [0.2, 0.012, 0x3a3740], [0.2, 0.014, 0x55505c], [0.27, 0.014, 0x55505c], [0.29, 0.004, 0x2c2a32]], 20), null, 'soft', { p: [-3.1, 0, -3.25] }));
  return still(g);
}

/* -------------------------------------------------------------- shophouse */

// One upstairs window: timber louvred shutters under an arched fanlight. Faces +Z,
// origin at the centre of the opening. open: the leaves stand ajar showing a lit room.
function shutterWindow({ w, h, color, trim, open }) {
  const g = group([
    part(box(w + 0.16, h + 0.14, 0.06), trim, 'matte', { p: [0, 0, 0.01] }),
    part(box(w + 0.3, 0.07, 0.16), trim, 'matte', { p: [0, -h / 2 - 0.1, 0.05] }),
    part(cyl(w / 2 + 0.08, w / 2 + 0.08, 0.06, 14), trim, 'matte', { p: [0, h / 2 + 0.05, 0], r: [Math.PI / 2, 0, 0] }),
    part(cyl(w / 2 - 0.02, w / 2 - 0.02, 0.07, 14), open ? P.windowGlow : dusk(color, 0.55), open ? 'glow' : 'matte', { p: [0, h / 2 + 0.05, 0.005], r: [Math.PI / 2, 0, 0] }),
  ]);
  if (open) g.add(part(paintGrad(box(w, h, 0.02), P.shopGlowDeep, P.windowGlow), null, 'glow', { p: [0, 0, 0.035] }));
  for (const s of [-1, 1]) {
    const leaf = part(louvres(w / 2 - 0.01, h, 9, dusk(color, 0.3)), null, 'matte', { p: [(w / 4) * s, 0, 0] });
    // an open leaf swings outward on its outer edge
    g.add(group([leaf], open ? { p: [(w / 2) * s * 0.52, 0, 0.12], r: [0, -s * 1.15, 0] } : { p: [0, 0, 0.05] }));
  }
  return g;
}

// Pitched roof plane of terracotta tile rows. The eave is at local z = 0, y = 0; the
// plane climbs toward -Z by `slope` radians over `len`.
function tileRoof(w, len, slope, color) {
  const g = group([part(box(w, 0.07, len), darken(color, 0.25), 'matte', { p: [0, 0, -len / 2] })]);
  for (let n = Math.round(w / 0.3), i = 0; i < n; i++) {
    g.add(part(cyl(0.06, 0.06, len, 6, true), color, 'matte', { p: [-w / 2 + (i + 0.5) * (w / n), 0.035, -len / 2], r: [Math.PI / 2, 0, 0] }));
  }
  return place(g, { r: [slope, 0, 0] });
}

// What stands in and in front of each shop. House-local: floor at y = 0, the shop
// front line at z = -ARCADE_D, the lit back wall at z = -ARCADE_D - SHOP_D.
const SHOPS = {
  // 茶室: marble table out on the five-foot way, counter with a kettle inside
  kopitiam(g) {
    const zs = -ARCADE_D;
    for (const [x, z] of [[-0.85, -0.62], [0.5, -0.72]]) {
      g.add(part(lathe([[0, 0.64, 0xe9e4da], [0.3, 0.64, 0xe9e4da], [0.32, 0.66, 0xf4f0e8], [0.3, 0.68, 0xf4f0e8], [0, 0.68, 0xf4f0e8]], 16), null, 'gloss', { p: [x, 0, z] }));
      g.add(part(cyl(0.04, 0.16, 0.64, 8), dusk(C.woodDark, 0.2), 'soft', { p: [x, 0.32, z] }));
      for (const a of [0.6, 2.7, 4.6]) g.add(part(cyl(0.13, 0.11, 0.38, 10), dusk(C.wood, 0.2), 'soft', { p: [x + Math.cos(a) * 0.5, 0.19, z + Math.sin(a) * 0.36] }));
    }
    g.add(part(rbox(1.3, 0.85, 0.42, 0.04, 1), dusk(C.wood, 0.1), 'soft', { p: [0.75, 0.42, zs - 0.6] }));
    g.add(part(lathe([[0, 0], [0.13, 0], [0.16, 0.12], [0.11, 0.24], [0.06, 0.27], [0, 0.27]], 10), 0xc8ccd0, 'gloss', { p: [0.4, 0.85, zs - 0.6] }));
    for (let i = 0; i < 3; i++) g.add(part(cyl(0.08, 0.08, 0.2, 8), [0xe8c070, 0xd98a4a, 0xf0dcae][i], 'gloss', { p: [0.82 + i * 0.22, 0.95, zs - 0.62] }));
    for (let i = 0; i < 4; i++) g.add(part(box(0.2, 0.62, 0.02), i % 2 ? 0xb3261e : 0xe8d9b0, 'glow', { p: [-1.05 + i * 0.3, 1.45, zs - SHOP_D + 0.05] }));
  },
  // 药行: wall of drawers, a glass counter, jars
  medicine(g) {
    const zs = -ARCADE_D, back = zs - SHOP_D + 0.08;
    g.add(part(box(2.7, 1.5, 0.08), 0x4a2a18, 'glow', { p: [0, 1.25, back] }));
    for (let r = 0; r < 4; r++) g.add(part(box(2.6, 0.05, 0.1), 0xc98a3c, 'glow', { p: [0, 0.62 + r * 0.42, back + 0.02] }));
    for (let i = 0; i < 6; i++) g.add(part(cyl(0.09, 0.09, 0.24, 8), i % 2 ? 0xe9dcc0 : 0xb9553a, 'gloss', { p: [-1.1 + i * 0.44, 2.14, back + 0.06] }));
    g.add(part(rbox(1.9, 0.8, 0.45, 0.04, 1), dusk(C.woodDark, 0.15), 'soft', { p: [-0.35, 0.4, zs - 0.3] }));
    g.add(part(box(1.8, 0.16, 0.38), 0xbfe0d8, 'glow', { p: [-0.35, 0.74, zs - 0.3] }));
    g.add(part(lathe([[0, 0], [0.2, 0], [0.24, 0.2], [0.2, 0.46], [0.12, 0.52], [0, 0.52]], 10), dusk(0x7a3a22, 0.1), 'gloss', { p: [1.15, 0, -0.75] })); // herb jar by the door
  },
  // 理发: shop window, a striped pole on the pier, a chair inside
  barber(g) {
    const zs = -ARCADE_D;
    g.add(part(box(1.7, 0.75, 0.1), dusk(P.plaster, 0.35), 'matte', { p: [-0.6, 0.37, zs - 0.05] }));
    g.add(part(box(1.7, 0.08, 0.14), dusk(P.teal, 0.2), 'matte', { p: [-0.6, 0.78, zs - 0.05] }));
    g.add(part(box(0.08, 1.2, 0.1), dusk(P.teal, 0.2), 'matte', { p: [0.25, 1.4, zs - 0.05] }));
    g.add(part(box(0.9, 0.55, 0.03), 0xbfe8ee, 'glow', { p: [-0.7, 1.5, zs - SHOP_D + 0.06] })); // mirror
    g.add(part(rbox(0.5, 0.5, 0.5, 0.1, 1), dusk(C.lanternRed, 0.1), 'soft', { p: [-0.6, 0.7, zs - 0.65] }));
    g.add(part(cyl(0.08, 0.2, 0.5, 8), 0x8a8f96, 'gloss', { p: [-0.6, 0.25, zs - 0.65] }));
    const pole = cyl(0.085, 0.085, 0.62, 12, true), stripes = [new THREE.Color(0xf4f0e8), new THREE.Color(0xd93a30), new THREE.Color(0xf4f0e8), new THREE.Color(0x2f5fc0)];
    paintFn(pole, (x, y, z) => stripes[Math.floor((((Math.atan2(z, x) / TAU + y * 2.2) % 1) + 1) * 4) % 4]);
    g.add(part(pole, null, 'glow', { p: [1.42, 1.5, -0.42] }));
    for (const y of [1.16, 1.84]) g.add(part(cyl(0.1, 0.1, 0.07, 12), 0x9aa0a8, 'gloss', { p: [1.42, y, -0.42] }));
  },
  // 杂货: goods spill onto the five-foot way: sacks, crates, a basket
  sundry(g, R) {
    const zs = -ARCADE_D, back = zs - SHOP_D + 0.1;
    for (const [x, z, s] of [[-1.1, -0.6, 1], [-0.72, -0.78, 0.9], [-0.95, -0.72, 0.8]]) {
      g.add(part(blob(0.26 * s, { squash: 0.8, amp: 0.12, seed: Math.floor(R() * 99) + 1, ws: 10, hs: 7 }), dusk(0xd9c39a, 0.12), 'matte', { p: [x, s === 0.8 ? 0.52 : 0.19, z] }));
    }
    [[0.9, 0.16, C.plasticRed], [0.92, 0.47, C.plasticYellow], [1.28, 0.16, C.plasticBlue]].forEach(([x, y, c]) => g.add(part(rbox(0.42, 0.3, 0.34, 0.03, 1), dusk(c, 0.12), 'soft', { p: [x, y, -0.62] })));
    g.add(part(lathe([[0, 0], [0.2, 0], [0.28, 0.3], [0.26, 0.32], [0.18, 0.06], [0, 0.06]], 12), dusk(C.bamboo, 0.1), 'matte', { p: [0.2, 0, -0.5] }));
    for (let i = 0; i < 5; i++) g.add(part(sph(0.07, 8, 6), i % 2 ? 0xc4473a : 0xe08a3c, 'gloss', { p: [0.2 + Math.cos(i * 1.3) * 0.11, 0.3, -0.5 + Math.sin(i * 1.3) * 0.11] }));
    const tins = [0xd9463a, 0xf0c040, 0x3f8fd0, 0x4fae6a, 0xe9e0c8];
    for (let r = 0; r < 3; r++) {
      g.add(part(box(2.7, 0.05, 0.16), 0x8a5a30, 'glow', { p: [0, 0.75 + r * 0.5, back] }));
      for (let i = 0; i < 7; i++) g.add(part(box(0.24, 0.3, 0.12), tins[Math.floor(R() * tins.length)], 'glow', { p: [-1.14 + i * 0.38, 0.93 + r * 0.5, back] }));
    }
  },
  // 洋服: two dressed busts in a window, bolts of cloth
  tailor(g) {
    const zs = -ARCADE_D;
    g.add(part(box(2.0, 0.5, 0.5), dusk(P.plaster, 0.35), 'matte', { p: [-0.45, 0.25, zs - 0.2] }));
    [[-0.95, 0x24303f], [-0.2, 0xb8a078]].forEach(([x, c]) => {
      g.add(part(capsule(0.2, 0.3, 4, 10), c, 'soft', { p: [x, 1.05, zs - 0.25], s: [1, 1, 0.7] }));
      g.add(part(cyl(0.03, 0.03, 0.3, 6), 0x9a8a6a, 'soft', { p: [x, 0.62, zs - 0.25] }));
      g.add(part(sph(0.07, 8, 6), 0xd9c8a8, 'soft', { p: [x, 1.44, zs - 0.25] }));
    });
    [0xb3392f, 0x2f6fd6, 0xe9c35a, 0x3f8f6a].forEach((c, i) => g.add(part(cyl(0.09, 0.09, 0.7, 8), dusk(c, 0.1), 'soft', { p: [0.35 + (i % 2) * 0.16, 0.6 + Math.floor(i / 2) * 0.16, zs - 0.2], r: [0, 0, Math.PI / 2] })));
  },
};

// One two-storey shophouse. Origin: centre of its frontage on the pavement, piers'
// front face at z = 0, building going back toward -Z.
function shophouse(spec, R) {
  const w = HOUSE_W, g = group([], null, 'shophouse');
  const wall = dusk(spec.wall, 0.3), trim = dusk(P.plaster, 0.3), top = FLOOR1_Y + spec.upperH;
  const add = (geo, color, kind, t) => g.add(part(geo, color, kind, t));

  // five-foot way: piers with a painted dado, capitals, soffit
  for (const s of [-1, 1]) {
    const pier = rbox(0.3, ARCADE_H, 0.34, 0.04, 1);
    const dado = new THREE.Color(dusk(spec.shutter, 0.3)), body = new THREE.Color(lighten(trim, 0.1));
    paintFn(pier, (x, y) => (y < -ARCADE_H / 2 + 0.62 ? dado : body));
    add(pier, null, 'matte', { p: [s * (w / 2 - 0.15), ARCADE_H / 2, -0.17] });
    add(box(0.38, 0.12, 0.42), trim, 'matte', { p: [s * (w / 2 - 0.15), ARCADE_H - 0.05, -0.17] });
  }
  add(box(w, 0.1, ARCADE_D), mix(wall, P.shopGlowDeep, 0.3), 'matte', { p: [0, ARCADE_H + 0.3, -0.3 - ARCADE_D / 2] });

  // the lit shop: back wall, side walls, floor, folded timber doors, a vent grille on top
  const zs = -ARCADE_D, k = spec.glowK;
  add(paintGrad(box(w - 0.3, ARCADE_H, 0.05), darken(P.shopGlowDeep, 1 - k * 0.85), darken(P.shopGlow, 1 - k), 'y'), null, 'glow', { p: [0, ARCADE_H / 2, zs - SHOP_D] });
  for (const s of [-1, 1]) add(paintGrad(box(0.06, ARCADE_H, SHOP_D), darken(P.shopGlowDeep, 1 - k * 0.6), darken(P.shopGlow, 1 - k * 0.75), 'y'), null, 'glow', { p: [s * (w / 2 - 0.16), ARCADE_H / 2, zs - SHOP_D / 2] });
  add(paintGrad(quad(w - 0.3, SHOP_D), darken(0xc98f4e, 1 - k * 0.8), darken(0xe9b877, 1 - k * 0.9), 'z'), null, 'glow', { p: [0, 0.012, zs - SHOP_D / 2] });
  for (const s of [-1, 1]) add(louvres(0.42, 2.0, 5, dusk(spec.shutter, 0.4)), null, 'matte', { p: [s * (w / 2 - 0.52), 1.0, zs - 0.02], r: [0, s * -0.35, 0] });
  add(louvres(w - 0.6, 0.34, 3, dusk(P.timber, 0.3)), null, 'matte', { p: [0, ARCADE_H - 0.15, zs] });
  SHOPS[spec.shop](g, R);

  // facade: one wall from the beam to the eave, lit from below by the street
  add(paintGrad(box(w, top - ARCADE_H, 0.3), mix(wall, P.lampWarm, 0.2), dusk(spec.wall, 0.52), 'y', 0.8), null, 'matte', { p: [0, (top + ARCADE_H) / 2, -0.17] });
  for (const s of [-1, 1]) add(box(0.26, spec.upperH, 0.1), trim, 'matte', { p: [s * (w / 2 - 0.13), FLOOR1_Y + spec.upperH / 2, 0] });
  add(box(w, 0.16, 0.5), trim, 'matte', { p: [0, top - 0.04, -0.06] });
  add(box(w - 0.5, 0.08, 0.06), trim, 'matte', { p: [0, FLOOR1_Y + 0.62, 0] });
  const n = spec.windows, ww = n === 3 ? 0.62 : 0.86, wh = Math.min(1.15, spec.upperH - 1.25);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (n === 3 ? 0.98 : 1.4);
    g.add(place(shutterWindow({ w: ww, h: wh, color: spec.shutter, trim, open: i === spec.litWindow }), { p: [x, FLOOR1_Y + 0.72 + wh / 2, 0] }));
  }

  // tiled awning over the signboard, main roof, party-wall parapets
  const tile = dusk(P.roofTile, 0.3);
  g.add(place(tileRoof(w - 0.06, 0.72, 0.62, tile), { p: [0, FLOOR1_Y + 0.02, 0.56] }));
  g.add(place(tileRoof(w - 0.1, 2.3, 0.45, tile), { p: [0, top + 0.02, 0.32] }));
  add(box(w - 0.1, 0.07, 1.4), darken(tile, 0.3), 'matte', { p: [0, top + 0.66, -2.4], r: [-0.45, 0, 0] });
  for (const s of [-1, 1]) add(box(0.16, 0.3, 2.4), trim, 'matte', { p: [s * (w / 2 - 0.08), top + 0.58, -0.75], r: [0.45, 0, 0] });

  // signboard on the beam, proud of the piers so the awning does not hide it
  const text = label([...spec.name].join(' '), 0.46, { px: 96, color: spec.sign.color, bg: spec.sign.bg, radius: 0.1, padX: 0.45, padY: 0.2 });
  const bw = text.geometry.parameters.width;
  add(box(bw + 0.1, 0.54, 0.06), dusk(C.gold, 0.35), 'matte', { p: [0, ARCADE_H + 0.27, 0.2] });
  g.add(place(text, { p: [0, ARCADE_H + 0.27, 0.235] }));
  return still(g);
}

/* ------------------------------------------------------------------ props */

// Stackable plastic stool, 0.44 high.
function stool(color = C.plasticRed) {
  const c = dusk(color, 0.36);
  return group([
    part(cyl(0.13, 0.19, 0.4, 4, true), darken(c, 0.18), 'soft', { p: [0, 0.2, 0], r: [0, Math.PI / 4, 0] }),
    part(rbox(0.3, 0.06, 0.3, 0.03, 1), c, 'soft', { p: [0, 0.41, 0] }),
    part(disc(0.045, 8), darken(c, 0.6), 'soft', { p: [0, 0.442, 0] }),
  ], null, 'stool');
}

// Round folding hawker table with bowls left on it and stools pulled up. seats: angles.
function hawkerTable(seats, R) {
  const top = dusk(0xf2ede2, 0.38), rim = dusk(C.plasticRed, 0.36), g = group([], null, 'table');
  g.add(part(lathe([[0, 0.7, top], [0.5, 0.7, top], [0.53, 0.715, rim], [0.53, 0.735, rim], [0.5, 0.75, top], [0, 0.75, top]], 24), null, 'gloss'));
  for (const a of [0.4, 0.4 + Math.PI / 2]) for (const s of [-1, 1]) {
    g.add(part(cyl(0.02, 0.02, 0.95, 6), 0x9aa0a8, 'gloss', { p: [0, 0.36, 0], r: [0, a, s * 0.72] }));
  }
  const bowlAt = (x, z, soup) => {
    g.add(part(lathe([[0, 0], [0.05, 0], [0.11, 0.07], [0.1, 0.075], [0.05, 0.02], [0, 0.02]], 10), dusk(C.ceramic, 0.1), 'gloss', { p: [x, 0.75, z] }));
    g.add(part(disc(0.085, 10), soup, 'gloss', { p: [x, 0.805, z] }));
  };
  bowlAt(-0.2, 0.12, dusk(C.curry, 0.1)); bowlAt(0.16, -0.2, dusk(C.kwayteowFried, 0.1));
  g.add(part(cyl(0.045, 0.035, 0.13, 8), dusk(0xd98a3a, 0.1), 'gloss', { p: [0.24, 0.815, 0.16] })); // a glass of teh
  g.add(part(cyl(0.05, 0.05, 0.12, 8), dusk(C.plasticRed, 0.1), 'soft', { p: [-0.02, 0.81, -0.02] })); // chopstick tin
  for (const a of seats) g.add(place(stool(), { p: [Math.cos(a) * lerp(0.66, 0.76, R()), 0, Math.sin(a) * lerp(0.66, 0.76, R())], r: [0, R() * 1.5, 0] }));
  return g;
}

// Kapcai (underbone moped) leaning on its side stand. About 1.35 long, front toward +X.
// withCat: the street's ginger cat has claimed the seat (it looks toward the bike's -Z side).
function kapcai(withCat = false, color = C.plasticRed) {
  const body = dusk(color, 0.34), dark = 0x1b1920, steel = 0x7d838c, lean = 0.16;
  const wheel = (x) => group([
    part(torus(0.2, 0.06, 6, 14), dark, 'soft'),
    part(cyl(0.1, 0.1, 0.06, 10), steel, 'gloss', { r: [Math.PI / 2, 0, 0] }),
  ], { p: [x, 0.26, 0] });
  const g = group([
    wheel(0.47), wheel(-0.47),
    part(rbox(0.62, 0.2, 0.17, 0.07, 1), body, 'gloss', { p: [-0.02, 0.38, 0], r: [0, 0, 0.3] }), // underbone spine
    part(rbox(0.6, 0.2, 0.22, 0.08, 1), body, 'gloss', { p: [-0.4, 0.58, 0], r: [0, 0, -0.1] }), // tail under the seat
    part(rbox(0.56, 0.1, 0.24, 0.045, 1), dark, 'soft', { p: [-0.3, 0.71, 0] }), // seat
    part(rbox(0.11, 0.52, 0.4, 0.05, 1), dusk(C.cream, 0.3), 'gloss', { p: [0.2, 0.56, 0], r: [0, 0, -0.32] }), // leg shield
    part(cyl(0.03, 0.03, 0.66, 6), steel, 'gloss', { p: [0.39, 0.55, 0], r: [0, 0, 0.3] }), // fork
    part(rbox(0.3, 0.07, 0.15, 0.03, 1), body, 'gloss', { p: [0.47, 0.5, 0] }), // front mudguard
    part(rbox(0.2, 0.18, 0.26, 0.06, 1), body, 'gloss', { p: [0.3, 0.9, 0] }), // headlamp nacelle
    part(cyl(0.07, 0.07, 0.04, 10), 0xf4ecd0, 'gloss', { p: [0.4, 0.9, 0], r: [0, 0, Math.PI / 2] }),
    part(cyl(0.02, 0.02, 0.6, 6), dark, 'soft', { p: [0.27, 1.0, 0], r: [Math.PI / 2, 0, 0] }), // handlebar
    part(rbox(0.36, 0.26, 0.32, 0.03, 1), dusk(C.plasticBlue, 0.1), 'soft', { p: [-0.64, 0.88, 0] }), // delivery crate
    part(cyl(0.04, 0.035, 0.5, 8), steel, 'gloss', { p: [-0.4, 0.3, 0.13], r: [0, 0, Math.PI / 2 + 0.12] }), // exhaust
  ], null, 'kapcai');
  if (withCat) g.add(place(cat(), { p: [-0.3, 0.76, 0], r: [-lean, Math.PI, 0] })); // sits level on the leaning bike
  return group([place(g, { r: [lean, 0, 0] })]);
}

// Glazed pot with a round bush. s = overall size.
function pottedPlant(R, s = 1, glaze = C.ceramicBlue) {
  const g = group([part(lathe([[0, 0], [0.14, 0], [0.2, 0.16], [0.21, 0.3], [0.18, 0.34], [0.15, 0.3], [0, 0.3]], 10), dusk(glaze, 0.15), 'gloss')], null, 'plant');
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + R() * 2;
    g.add(part(blob(lerp(0.17, 0.23, R()), { amp: 0.2, seed: Math.floor(R() * 99) + 1, ws: 8, hs: 6 }), dusk(mix(C.leaf, C.chive, R()), 0.38), 'soft', { p: [Math.cos(a) * 0.1, 0.46 + i * 0.13, Math.sin(a) * 0.1] }));
  }
  return place(g, { s });
}

// Another hawker's pushcart under a big panelled umbrella, lit by its own bulb.
// Returns { cart, bulbAt: [x, y, z] } in the cart's own space (bulb hangs in front).
function hawkerCart() {
  const g = group([], null, 'cart');
  g.add(part(rbox(1.35, 0.5, 0.72, 0.05, 1), dusk(C.plasticBlue, 0.15), 'soft', { p: [0, 0.6, 0] }));
  g.add(part(rbox(1.45, 0.06, 0.82, 0.02, 1), 0xa8aeb4, 'gloss', { p: [0, 0.88, 0] }));
  for (const x of [-0.45, 0.45]) g.add(part(torus(0.17, 0.045, 6, 12), 0x1b1920, 'soft', { p: [x, 0.21, 0.37] }));
  for (const x of [-0.6, 0.6]) g.add(part(cyl(0.03, 0.03, 0.4, 6), 0x6a6f76, 'soft', { p: [x, 0.2, -0.3] }));
  // glass case of yellow noodles, a stock pot, a stack of bowls
  g.add(part(box(0.56, 0.4, 0.5), 0xf2c861, 'glow', { p: [-0.38, 1.11, -0.08] }));
  g.add(part(rbox(0.62, 0.06, 0.56, 0.02, 1), dusk(C.plasticBlue, 0.15), 'soft', { p: [-0.38, 1.33, -0.08] }));
  g.add(part(lathe([[0, 0], [0.21, 0], [0.22, 0.3], [0.24, 0.31], [0.24, 0.33], [0.04, 0.37], [0.04, 0.41], [0, 0.41]], 12), 0xb5bbc1, 'gloss', { p: [0.34, 0.91, -0.02] }));
  g.add(part(cyl(0.1, 0.07, 0.2, 10), dusk(C.ceramic, 0.1), 'gloss', { p: [0.06, 1.01, 0.24] }));
  // umbrella
  g.add(part(cyl(0.03, 0.03, 1.75, 6), 0x7c828a, 'soft', { p: [0.62, 1.75, -0.3] }));
  g.add(part(paintPanels(cone(1.15, 0.42, 8), 8, [dusk(C.canvasRed, 0.15), dusk(C.canvasWhite, 0.25)]), null, 'soft', { p: [0.2, 2.72, -0.1], r: [0.1, 0.2, -0.06] }));
  const bulbAt = [0.05, 2.05, 0.3];
  g.add(part(cyl(0.008, 0.008, 0.5, 4), 0x1b1920, 'soft', { p: [bulbAt[0], bulbAt[1] + 0.3, bulbAt[2]] }));
  g.add(part(sph(0.08, 8, 6), C.bulb, 'glow', { p: bulbAt }));
  return { cart: g, bulbAt };
}

// A ginger cat sitting upright, facing +Z. 0.36 tall.
function cat() {
  const fur = dusk(0xe08a3a, 0.2), pale = dusk(0xf6e6cc, 0.2);
  return group([
    part(sph(0.1, 8, 6), fur, 'soft', { p: [0, 0.12, 0], s: [0.95, 1.25, 1.05] }),
    part(sph(0.05, 6, 4), pale, 'soft', { p: [0, 0.13, 0.07] }),
    part(sph(0.085, 8, 6), fur, 'soft', { p: [0, 0.28, 0.03] }),
    part(cone(0.035, 0.07, 5), fur, 'soft', { p: [-0.05, 0.36, 0.03] }),
    part(cone(0.035, 0.07, 5), fur, 'soft', { p: [0.05, 0.36, 0.03] }),
    part(sweep([[0.07, 0.03, -0.06], [0.16, 0.03, -0.02], [0.17, 0.03, 0.08], [0.1, 0.03, 0.13]], { rx: (t) => lerp(0.028, 0.02, t), radial: 5, tubular: 8 }), fur, 'soft'),
  ], null, 'cat');
}

// A-frame board a shop stands on the pavement, leaning back so it reads from above.
function standingSign(text, sign) {
  const face = label(text, 0.6, { vertical: true, px: 96, color: sign.color, bg: sign.bg, radius: 0.12, padX: 0.22, padY: 0.1 });
  return group([
    part(box(0.46, 0.84, 0.04), dusk(C.woodDark, 0.2), 'soft', { p: [0, 0.4, 0.1], r: [-0.24, 0, 0] }),
    part(box(0.46, 0.84, 0.04), dusk(C.woodDark, 0.3), 'soft', { p: [0, 0.4, -0.1], r: [0.24, 0, 0] }),
    place(face, { p: [0, 0.42, 0.127], r: [-0.24, 0, 0] }),
  ], null, 'standing-sign');
}

// Street lamp on the pavement, its arm reaching over the road (+Z). Head at y ~ 4.3.
function streetLamp() {
  const iron = dusk(0x4a5560, 0.2);
  return group([
    part(cyl(0.11, 0.14, 0.5, 8), iron, 'soft', { p: [0, 0.25, 0] }),
    part(cyl(0.05, 0.07, 4.2, 8), iron, 'soft', { p: [0, 2.1, 0] }),
    part(sweep([[0, 4.1, 0], [0, 4.42, 0.12], [0, 4.5, 0.5], [0, 4.42, 0.95]], { rx: 0.04, radial: 6, tubular: 8 }), iron, 'soft'),
    part(rbox(0.3, 0.12, 0.5, 0.05, 1), iron, 'soft', { p: [0, 4.38, 1.1] }),
    part(rbox(0.22, 0.06, 0.4, 0.03, 1), P.lampWarm, 'glow', { p: [0, 4.31, 1.1] }),
  ], null, 'lamp');
}

// Timber pole set in a cement-filled tyre: what the overhead strings are tied to.
function stringPole(h) {
  return group([
    part(torus(0.2, 0.09, 6, 12), 0x1b1920, 'soft', { p: [0, 0.09, 0], r: [Math.PI / 2, 0, 0] }),
    part(cyl(0.19, 0.19, 0.14, 10), dusk(C.concrete, 0.3), 'soft', { p: [0, 0.08, 0] }),
    part(cyl(0.035, 0.05, h, 6), dusk(C.bamboo, 0.3), 'soft', { p: [0, h / 2, 0] }),
  ], null, 'pole');
}

/* ------------------------------------------------------- overhead strings */

const UP = new THREE.Vector3(0, 1, 0);

// A sagging string between two points, as its own animated node. The node's +X runs
// from a to b, so turning it about X swings the whole string like a skipping rope.
// hang(i) builds what hangs at each of the n stops (origin = its hook); it stays upright.
function hangingString(a, b, sag, n, hang, name) {
  const A = new THREE.Vector3(...a), ex = new THREE.Vector3(...b).sub(A), len = ex.length();
  ex.normalize();
  const ez = new THREE.Vector3().crossVectors(ex, UP).normalize(), ey = new THREE.Vector3().crossVectors(ez, ex);
  const g = group([], null, name);
  g.position.copy(A);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, ey, ez));
  const upright = g.quaternion.clone().invert(); // cancels the string's incline for hanging things
  const at = (s) => [s * len, -sag * 4 * s * (1 - s), 0];
  const pts = [];
  for (let i = 0; i <= 8; i++) pts.push(at(i / 8));
  g.add(part(sweep(pts, { rx: 0.012, radial: 3, tubular: 16, caps: false }), 0x1a1820, 'glow'));
  for (let i = 0; i < n; i++) {
    const o = hang(i);
    o.position.set(...at((i + 0.5) / n));
    o.quaternion.copy(upright);
    g.add(o);
  }
  return dynamic(g, name);
}

// Round red lantern hanging from its top (origin), 0.62 tall with the tassel.
function lantern() {
  const D0 = P.lanternDeep, L0 = P.lanternLit, gold = dusk(C.gold, 0.15);
  return group([
    part(lathe([[0.05, -0.05, D0], [0.13, -0.08, D0], [0.2, -0.17, L0], [0.215, -0.24, L0], [0.2, -0.31, L0], [0.13, -0.4, D0], [0.05, -0.43, D0]], 10), null, 'glow'),
    part(cyl(0.065, 0.065, 0.05, 8), gold, 'glow', { p: [0, -0.04, 0] }),
    part(cyl(0.065, 0.065, 0.04, 8), gold, 'glow', { p: [0, -0.44, 0] }),
    part(cyl(0.02, 0.008, 0.16, 5), dusk(C.gold, 0.3), 'glow', { p: [0, -0.54, 0] }),
  ]);
}

const FESTOON = [C.bulb, C.lanternRed, C.bulb, C.plasticGreen, C.bulb, C.plasticYellow, C.bulb, 0x4f9bff];
const festoonBulb = (i) => group([part(sph(0.06, 6, 4), FESTOON[i % FESTOON.length], 'glow', { p: [0, -0.07, 0] })]);

/* ----------------------------------------------------------------- street */

// The whole backdrop as ONE object. Origin = world origin, ground at y = 0, covering
// x -9..9 and z -9..3.5 (see the layout constants at the top of this file).
//   seed: small variations only (puddle shapes, paver tones, plants); the layout is fixed.
//   calm: 0..1, extra pull of every lit surface toward night blue. Raise it if the
//         backdrop competes with the counter, use 0 for a daytime stage.
// userData.update(t, dt): lantern sway and bulb flicker.
export function street({ seed = 1, calm = 0.2 } = {}) {
  const R = rng(seed), root = group([], null, 'street');
  const cartAt = [3.35, -3.45], cartRy = -0.35, tables = [[-1.2, -4.2], [5.5, -3.9], [-5.6, -3.7]];
  const bike = [1.05, -4.5], lamps = [-3.3, 4.9], poles = [[-3.5, -2.3], [3.6, -2.25]];

  // fake light pools and contact shadows painted into the ground
  const lights = [], shades = [];
  HOUSES.forEach((h, i) => lights.push([houseX(i), FRONT_Z - 0.2, 3.3, P.shopGlow, 1.6 * h.glowK]));
  for (const x of lamps) lights.push([x, KERB_Z + 1.2, 3.0, P.lampWarm, 2.4]);
  lights.push([cartAt[0] - 0.1, cartAt[1] + 0.5, 2.2, C.bulb, 2.6], [0, -4.0, 3.2, C.lanternRed, 0.7]);
  for (const [x, z] of tables) shades.push([x, z, 1.0, 0.5]);
  shades.push([bike[0], bike[1], 0.8, 0.45], [cartAt[0], cartAt[1], 1.1, 0.55]);
  const lit = groundLighting(lights, shades);

  root.add(ground(R, lit));
  HOUSES.forEach((h, i) => root.add(place(shophouse(h, R), { p: [houseX(i), PAVE_Y, FRONT_Z] })));

  // night-market life in the middle ground
  root.add(place(hawkerTable([0.3, 2.6, 3.9, 5.3], R), { p: [tables[0][0], 0, tables[0][1]] }));
  root.add(place(hawkerTable([1.1, 2.9, 4.4], R), { p: [tables[1][0], 0, tables[1][1]], r: [0, 1, 0] }));
  root.add(place(hawkerTable([0.2, 1.9, 3.3, 4.9], R), { p: [tables[2][0], 0, tables[2][1]], r: [0, 2, 0] }));
  root.add(place(kapcai(true), { p: [bike[0], 0, bike[1]], r: [0, Math.PI - 0.25, 0] }));
  const { cart, bulbAt } = hawkerCart();
  root.add(place(cart, { p: [cartAt[0], 0, cartAt[1]], r: [0, cartRy, 0] }));
  for (const x of lamps) root.add(place(streetLamp(), { p: [x, PAVE_Y, KERB_Z - 0.35] }));
  for (const [x, z] of poles) root.add(place(stringPole(3.75), { p: [x, 0, z] }));
  const glazes = [C.ceramicBlue, C.enamelGreen, 0x8a4a2c];
  for (let i = 1; i < HOUSES.length; i++) { // a pot at the foot of every shared pier
    const x = houseX(i) - HOUSE_W / 2;
    root.add(place(pottedPlant(R, lerp(0.9, 1.25, R()), glazes[i % 3]), { p: [x + (R() - 0.5) * 0.2, PAVE_Y, FRONT_Z + 0.3] }));
  }
  root.add(place(pottedPlant(R, 1.1, glazes[1]), { p: [-0.5, PAVE_Y, KERB_Z - 0.3] }));
  root.add(place(standingSign('咖啡', HOUSES[2].sign), { p: [0.3, PAVE_Y, KERB_Z - 0.42], r: [0, -0.12, 0] }));

  // overhead: two lantern strings crossing the street, festoon bulbs around them
  const facadeY = FLOOR1_Y + 1.5, tie = (i) => [poles[i][0], 3.7, poles[i][1]];
  const strings = [
    hangingString(tie(0), [HOUSE_W / 2, facadeY + 0.3, FRONT_Z + 0.1], 0.4, 6, lantern, 'lanterns-a'),
    hangingString(tie(1), [-HOUSE_W / 2, facadeY, FRONT_Z + 0.1], 0.4, 6, lantern, 'lanterns-b'),
    hangingString(tie(0), tie(1), 0.65, 16, festoonBulb, 'festoon-near'),
    hangingString(tie(0), [-HOUSE_W * 1.5, facadeY, FRONT_Z + 0.1], 0.4, 10, festoonBulb, 'festoon-left'),
    hangingString(tie(1), [HOUSE_W * 1.5, facadeY, FRONT_Z + 0.1], 0.4, 10, festoonBulb, 'festoon-right'),
  ];
  for (const s of strings) root.add(s);

  // halos: [x, y, z, colour, size, opacity]
  const cartBulb = new THREE.Vector3(...bulbAt).applyAxisAngle(UP, cartRy).add(new THREE.Vector3(cartAt[0], 0, cartAt[1]));
  const halos = [
    [cartBulb.x, cartBulb.y, cartBulb.z, C.bulb, 1.5, 0.55],
    ...lamps.map((x) => [x, 4.35, KERB_Z + 0.75, P.lampWarm, 2.2, 0.5]),
    [0, 1.3, FRONT_Z - 0.6, P.shopGlow, 4.2, 0.22],
    [-HOUSE_W, 1.3, FRONT_Z - 0.6, P.shopGlow, 3.6, 0.16],
    [HOUSE_W, 1.3, FRONT_Z - 0.6, P.shopGlow, 3.6, 0.16],
    [0, 3.5, -4.1, C.lanternRed, 3.4, 0.2],
  ].map(([x, y, z, color, size, opacity], i) => {
    const sprite = glow(color, size, opacity, { p: [x, y, z] });
    root.add(sprite);
    return { sprite, opacity, phase: i * 1.7 };
  });

  bake(root);
  calmDown(root, calm);

  const rest = strings.map((s) => s.quaternion.clone()), swing = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  root.userData.update = (t) => {
    strings.forEach((s, i) => {
      const a = Math.sin(t * (0.55 + i * 0.07) + i * 1.9) * 0.07 + Math.sin(t * 1.3 + i) * 0.02;
      s.quaternion.copy(rest[i]).multiply(swing.setFromAxisAngle(X, a));
    });
    for (const h of halos) {
      // slow breathing plus a faint mains shimmer; never a hard blink
      h.sprite.material.opacity = h.opacity * (0.92 + 0.06 * Math.sin(t * 2.1 + h.phase) + 0.03 * Math.sin(t * 13.7 + h.phase * 3));
    }
  };
  root.userData.update(0, 0);
  return root;
}

// Dev only: the street with stand-ins for the customers and the counter, to judge the
// backdrop from the game camera.
export function _devStreet(opts) {
  const g = group([street(opts)], null, 'dev-street');
  const extra = group([], null, 'stand-ins');
  for (const x of D.customerX) extra.add(part(capsule(0.3, 1.0, 6, 14), C.cloth[1], 'soft', { p: [x, 0.8, D.customerZ] }));
  const depth = D.counterZ1 - D.counterZ0;
  extra.add(part(box(D.counterW, D.counterY, depth), C.steel, 'soft', { p: [0, D.counterY / 2, (D.counterZ0 + D.counterZ1) / 2] }));
  g.add(bake(extra));
  g.userData.update = g.children[0].userData.update;
  return g;
}

// Dev only: the middle-ground props side by side, to judge each silhouette on its own.
export function _devProps() {
  const R = rng(3), { cart } = hawkerCart();
  const row = [hawkerTable([0.5, 2.0, 3.6, 5.2], R), kapcai(true), cart, pottedPlant(R, 1.2), stringPole(2.2), lantern(), stool(), cat(), standingSign('咖啡', HOUSES[2].sign)];
  const xs = [-3.6, -1.6, 0.6, 2.4, 3.3, 4.2, 5.0, 5.7, 6.5];
  row.forEach((o, i) => { o.position.x += xs[i]; if (i === 5) o.position.y = 0.7; });
  return bake(group(row, null, 'dev-props'));
}
