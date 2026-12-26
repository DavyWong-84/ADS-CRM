// Stage 4 set: 一锅端酒楼, the player's own Chinese banquet restaurant in the evening. The
// kitchen pass (counter), the gate eave with the black-and-gold plaque above it (frame),
// the banquet hall behind the customers (hall) and the small props that dress the pass.
//
// Everything is modelled for the cook's-side cameras (from +Z, above). They never look
// under a ceiling, so the hall has none: its height is told by tall walls, a coffered
// cove above their cornice and lanterns on long rods. On a phone the cooking camera shows the
// far wall only up to y = 1.8 (the 囍 and the tails of dragon and phoenix), the menu
// camera only above y = 2.3 (their heads and the pearl): the mural is drawn for both.
// The worktop and the canopy top stay calm: food and the customers' order slips are
// read against them.
import {
  THREE, C, TAU, rng, lerp, part, group, place, bake, dynamic, label, glow,
  box, rbox, cyl, cone, sph, capsule, torus, disc, quad, lathe, sweep, slab, blob,
  paintFn, paintGrad, mix, darken, lighten,
} from './kit.js';
import { D, STATION_WIDTH, stationLayout, trayColumns, trayWidth } from './dims.js';
import { tray, wok } from './cookware.js';

// Colours the shared palette does not have.
const P = {
  // lacquer, gilding and timber, shared by the whole set
  lacquer: 0xd0261e, lacquerDeep: 0x8f1a18, rosewood: 0x4a221b, rosewoodDark: 0x2e1410, giltDeep: 0xb8802a,
  // counter
  worktop: 0x3c4973, // ink-blue stone: steel, black iron, bamboo, porcelain and every food colour read against it
  bayShade: 0x26171a, linen: 0xf7f2ea, jarBlue: 0x2c5fa8,
  // frame
  eave: 0x58291f, eaveValley: 0x50251c, eaveUnder: 0x3a1a16,
  signBlack: 0x1b1315, signGold: '#ffd257', signGoldEdge: '#a8701c',
  lampPanel: 0xffe9b0, lampPanelLow: 0xffb45a, lampHalo: 0xffc98a,
  // counter-top props
  page: 0xfff3d9, ink: '#4a1a12', tea: 0xb9772e, orchid: 0xd9469a, orchidPale: 0xfbe3ee, orchidLeaf: 0x2f7d3c,
  trayBlack: 0x241a1c,
  // hall
  dusk: 0x2a1719, // every lit surface of the hall is mixed toward this
  carpet: 0x5a1219, carpetGold: 0xb8742e, wall: 0x6e1d22, velvet: 0x9c161c, velvetFold: 0x640e17,
  cloth: 0xf8f4ec, clothFold: 0xbfb6c2, runner: 0xe0aa3a, chair: 0x9e1c1e, glass: 0xd4ebe6,
  water: 0x3fc4b8, waterDeep: 0x12727c, sand: 0x6d8f78,
  fishOrange: 0xff8a2a, fishSilver: 0xcfd8dc, crab: 0x5d6b5a, crabLeg: 0x9fb0b5,
  roastLight: 0xffd28a, roastLightDeep: 0xe58a2c, duck: 0x9a4a1e, duckDark: 0x6a2c10, duckShine: 0xc9732e,
  charSiew: 0xa8321e, char: 0x4a1c12,
  lanternLit: 0xff5a36, lanternDeep: 0xb31d18, lanternGold: 0xffc94a,
  crystal: 0xfff4d6, crystalWarm: 0xffd58a, bulbWarm: 0xffdf9e, pearl: 0xfff0c0,
  flowerPink: 0xf48fb1, flowerRed: 0xe5342b, flowerYellow: 0xf6d04d, flowerWhite: 0xfff6ee,
  // the three framed pictures
  nightSky: 0x23204a, cart: 0x1fa091, cartSign: 0xffd23f, morningSky: 0xbfe3f2, shopGreen: 0x2f8f6b,
  shopCream: 0xf3e6c4, zinc: 0x8496a3, lightbox: 0xfff6e2,
};

// Layout of the frame above the counter (the same envelope as the stage-1 awning, so the
// game's cameras and order slips need no changes).
const F = {
  postX: D.counterW / 2 + 0.03, // pillars stand on the worktop's customer-side corners
  z: D.counterZ0 + 0.03, // plane of pillars and lintel
  top: 2.75, // top of pillars / lintel
  halfW: 1.53, // half width of the canopy
  reach: 1.32, // how far the canopy reaches toward the hall
  fall: 0.24, // how much lower its hall-side edge is
  ribs: 17, // rows of roof tiles across the canopy
};

/* ---------------------------------------------------------------- helpers */

// The frame is lit "from below" by its own lamps and the backdrop sits behind everything
// the key light matters for: neither may throw shadows across the customers.
function noShadow(o) {
  o.traverse((m) => { if (m.isMesh) m.castShadow = false; });
  return o;
}

// Scale a label down (never up) so it is at most maxW wide.
function fitWidth(mesh, maxW) {
  const w = mesh.geometry.parameters.width;
  if (w > maxW) mesh.scale.setScalar(maxW / w);
  return mesh;
}

// Ribbed sheet lying on the XZ plane (top side up, ribs running along Z), centred on the
// origin: the rows of a tiled roof. The ribs are real geometry but shallow, so they show
// as soft shading only. colorAt(x, z, crest) -> THREE.Color, crest = 0 in a valley .. 1 on a rib.
function ribbedSheet(w, len, ribs, amp, colorAt) {
  const nx = ribs * 4, nz = 2, pos = [], nor = [], col = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, x = (u - 0.5) * w, z = (j / nz - 0.5) * len, a = u * ribs * TAU;
    const slope = Math.cos(a) * amp * ribs * TAU / w, l = Math.hypot(slope, 1);
    pos.push(x, Math.sin(a) * amp, z);
    nor.push(-slope / l, 1 / l, 0);
    const c = colorAt(x, z, Math.sin(a) * 0.5 + 0.5);
    col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

// A flat rectangle cut into nu x nv tiles that each get their own flat colour, with
// `gap` (world units) left open around every tile so the surface behind shows through.
// origin + u * du + v * dv spans it and it faces du x dv; colorAt(iu, iv, centre) -> THREE.Color
// or null to leave that tile out.
function tiles(origin, du, dv, nu, nv, colorAt, gap = 0) {
  const o = new THREE.Vector3(...origin), a = new THREE.Vector3(...du), b = new THREE.Vector3(...dv);
  const gu = gap / a.length(), gv = gap / b.length();
  const pos = [], col = [], idx = [], p = new THREE.Vector3(), mid = new THREE.Vector3();
  for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
    const u0 = iu / nu + gu, u1 = (iu + 1) / nu - gu, v0 = iv / nv + gv, v1 = (iv + 1) / nv - gv;
    mid.copy(o).addScaledVector(a, (u0 + u1) / 2).addScaledVector(b, (v0 + v1) / 2);
    const c = colorAt(iu, iv, mid);
    if (!c) continue;
    const n = pos.length / 3;
    for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) {
      p.copy(o).addScaledVector(a, u).addScaledVector(b, v);
      pos.push(p.x, p.y, p.z);
      col.push(c.r, c.g, c.b);
    }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A stack of n plates (deep = false) or rice bowls (deep = true) as ONE ribbed lathe:
// each piece shows its lip and a shadowed gap under it. r = rim radius, sitting on y = 0.
// Banquet ware: white porcelain with a gilt rim.
function crockStack(n, r, deep, seg) {
  const W = C.ceramic, gap = darken(C.ceramic, 0.45), B = C.gold;
  const pitch = deep ? r * 0.36 : r * 0.085, wallH = deep ? r * 0.82 : r * 0.2, band = deep ? r * 0.14 : 0;
  const profile = [[0, 0, W], [r * 0.48, 0, W], [r * 0.52, wallH * 0.12, W], [r * 0.8, wallH * 0.52, W]];
  for (let i = 0; i < n; i++) {
    const y = i * pitch;
    if (i > 0) profile.push([r * 0.93, y + wallH - pitch * 0.95, gap]); // the step back in under each lip
    if (band) profile.push([r, y + wallH - band, W], [r, y + wallH - band, B], [r, y + wallH, B]);
    profile.push([r, y + wallH, W]);
  }
  const top = (n - 1) * pitch + wallH;
  if (deep) profile.push([r * 0.96, top + r * 0.02, W], [r * 0.92, top, W], [r * 0.6, top - wallH * 0.62, W], [0, top - wallH * 0.75, W]);
  else profile.push([r * 0.97, top + r * 0.02, W], [r * 0.94, top, B], [r * 0.84, top - wallH * 0.3, B], [r * 0.84, top - wallH * 0.3, W], [r * 0.55, top - wallH * 0.7, W], [0, top - wallH * 0.7, W]);
  return lathe(profile, seg);
}

// A stack of bamboo steamer baskets as one lathe, sitting on y = 0: r = outer radius,
// each tier 0.42 r high with a darker band at its rims; lid = a woven dome on top.
function steamerStack(r, tiers, lid, seg = 12) {
  const B = C.bamboo, Bd = darken(C.bamboo, 0.32), Bl = lighten(C.bamboo, 0.25), h = r * 0.42;
  const profile = [[0, 0, Bd], [r * 0.96, 0, Bd]];
  for (let i = 0; i < tiers; i++) {
    const y = i * h;
    profile.push([r, y + h * 0.14, Bd], [r, y + h * 0.14, B], [r, y + h * 0.78, B], [r, y + h * 0.78, Bd], [r * 1.035, y + h * 0.82, Bd], [r * 1.035, y + h * 0.97, Bd], [r, y + h, Bd]);
  }
  const top = tiers * h;
  if (lid) profile.push([r * 1.04, top, Bd], [r * 1.04, top + h * 0.3, Bd], [r * 0.97, top + h * 0.36, Bl], [r * 0.6, top + h * 0.56, Bl], [r * 0.12, top + h * 0.64, Bl], [r * 0.12, top + h * 0.64, Bd], [r * 0.1, top + h * 0.8, Bd], [0, top + h * 0.82, Bd]);
  else profile.push([r * 0.9, top, Bd], [r * 0.9, top - h * 0.5, B], [0, top - h * 0.5, B]);
  return lathe(profile, seg);
}

// Outline of a square standing on its corner (XZ plane, for slab()), `d` from centre to corner.
const diamond = (d) => [[0, -d], [-d, 0], [0, d], [d, 0]];

/* ---------------------------------------------------------------- counter */

// A recessed lacquer panel in the XY plane, facing +Z, centred on the origin: a gilt
// border with a stud in each corner and a round medallion in the middle.
function fretPanel(w, h) {
  const gold = C.gold, line = 0.016, iw = w - 0.11, ih = h - 0.11, g = group([], null, 'fretPanel');
  const bar = (bw, bh, x, y, turn = 0) => g.add(part(box(bw, bh, 0.012), gold, 'gloss', { p: [x, y, 0.008], r: [0, 0, turn] }));
  g.add(part(box(w, h, 0.012), P.lacquerDeep, 'gloss'));
  for (const s of [-1, 1]) {
    bar(iw, line, 0, s * ih / 2);
    bar(line, ih, s * iw / 2, 0);
    for (const t of [-1, 1]) bar(0.034, 0.034, s * (iw / 2 - 0.05), t * (ih / 2 - 0.05), Math.PI / 4);
  }
  const r = Math.min(iw, ih) * 0.26;
  g.add(part(torus(r, 0.012, 3, 12), gold, 'gloss', { p: [0, 0, 0.01] }));
  bar(r * 0.8, r * 0.8, 0, 0, Math.PI / 4);
  return g;
}

// Wooden rice tub with brass hoops, its lid and a paddle: 0.4 across, 0.42 tall, on y = 0.
function riceTub() {
  const W = C.woodLight, Wd = darken(C.woodLight, 0.25), H = C.gold, r = 0.185;
  const tub = lathe([
    [0, 0, Wd], [r * 0.88, 0, W], [r * 0.91, 0.07, W], [r * 0.91, 0.07, H], [r * 0.93, 0.1, H], [r * 0.93, 0.1, W],
    [r * 0.98, 0.24, W], [r * 0.98, 0.24, H], [r, 0.27, H], [r, 0.27, W], [r * 1.02, 0.33, W],
    [r * 1.06, 0.335, Wd], [r * 1.06, 0.36, Wd], [0, 0.375, W],
  ], 12);
  return group([
    part(tub, null, 'soft'),
    part(box(0.2, 0.03, 0.05), Wd, 'soft', { p: [0, 0.39, 0] }), // lid handle
    part(sph(0.05, 8, 4), C.rice, 'soft', { p: [0.1, 0.385, 0.07], s: [1, 0.3, 0.72] }), // rice paddle
    part(cyl(0.012, 0.012, 0.16, 5), C.rice, 'soft', { p: [0.19, 0.4, 0.1], r: [0, -0.5, Math.PI / 2 - 0.2] }),
  ], null, 'riceTub');
}

// The kitchen pass. Origin = world origin of the stage: ground at y = 0, worktop top
// surface at y = D.counterY, x in ±(D.counterW / 2 + 0.06), z from D.counterZ0 to
// D.counterZ1. The worktop is deliberately plain ink-blue stone with a thin gilt edge; a
// brass ledge (0.045 high) runs along the customer edge. Below: red lacquer panels with
// gilt fretwork on the three closed sides, steel shelves open toward the cook.
export function restoCounter() {
  const Y = D.counterY, W = D.counterW + 0.12, Z0 = D.counterZ0, Z1 = D.counterZ1;
  const depth = Z1 - Z0, zc = (Z0 + Z1) / 2;
  const bw = D.counterW, bd = depth - 0.14, y0 = 0.09, y1 = Y - 0.06, bh = y1 - y0, yc = (y0 + y1) / 2;
  const zF = zc - bd / 2, zB = zc + bd / 2; // customer-side and cook-side faces of the body
  const parts = [];
  const add = (geo, color, kind, t) => parts.push(part(geo, color, kind, t));

  // 'soft', not 'gloss': a polished top would mirror the lamps in blotches behind the food.
  add(rbox(W, 0.06, depth, 0.022, 2), P.worktop, 'soft', { p: [0, Y - 0.03, zc] });
  add(rbox(W, 0.05, 0.06, 0.02, 1), C.gold, 'gloss', { p: [0, Y + 0.02, Z0 + 0.03] });
  // the thin gilt edge: a line let into the slab's side, on the cook's edge and both ends
  add(box(W + 0.004, 0.014, 0.01), C.gold, 'gloss', { p: [0, Y - 0.034, Z1 - 0.003] });
  for (const sx of [-1, 1]) add(box(0.01, 0.014, depth - 0.02), C.gold, 'gloss', { p: [sx * (W / 2 - 0.003), Y - 0.034, zc] });

  // body: rosewood plinth, three lacquer walls, a dark back and floor for the open bays
  const wall = 0.07, bayD = 0.66, bayZ = zB - bayD / 2;
  add(box(bw + 0.03, y0, bd + 0.03), P.rosewoodDark, 'soft', { p: [0, y0 / 2, zc] });
  for (const sx of [-1, 1]) add(box(wall, bh, bd), P.lacquer, 'gloss', { p: [sx * (bw / 2 - wall / 2), yc, zc] });
  add(box(bw, bh, wall), P.lacquer, 'gloss', { p: [0, yc, zF + wall / 2] });
  add(box(bw - wall * 2, bh, 0.03), P.bayShade, 'matte', { p: [0, yc, zB - bayD] });
  add(box(bw - wall * 2, 0.02, bayD), P.bayShade, 'matte', { p: [0, y0 + 0.01, bayZ] });

  // gilt fretwork: three panels toward the customers, two on each end, and a studded
  // band under the worktop that runs around all three closed sides
  const ph = bh - 0.2, py = yc - 0.05, frontW = bw / 3 - 0.06, sideW = bd / 2 - 0.08;
  for (let i = -1; i <= 1; i++) parts.push(place(fretPanel(frontW, ph), { p: [i * (bw / 3), py, zF - 0.004], r: [0, Math.PI, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push(place(fretPanel(sideW, ph), { p: [sx * (bw / 2 + 0.004), py, zc + sz * (bd / 4)], r: [0, sx * Math.PI / 2, 0] }));
  }
  const stud = new THREE.Color(C.gold), bandY = y1 - 0.085, studs = (iu) => (iu % 2 ? null : stud);
  add(tiles([bw / 2, bandY, zF - 0.002], [-bw, 0, 0], [0, 0.05, 0], 52, 1, studs, 0.004), null, 'gloss');
  add(tiles([bw / 2 + 0.002, bandY, zB], [0, 0, -bd], [0, 0.05, 0], 48, 1, studs, 0.004), null, 'gloss');
  add(tiles([-bw / 2 - 0.002, bandY, zF], [0, 0, bd], [0, 0.05, 0], 48, 1, studs, 0.004), null, 'gloss');

  // lacquer piers facing the cook, each with a gilt cap and foot
  for (const x of [-(bw / 2 - wall / 2), 0, bw / 2 - wall / 2]) {
    add(rbox(wall + 0.01, bh, x ? 0.03 : bayD, 0.008, 1), P.lacquer, 'gloss', { p: [x, yc, x ? zB : bayZ + 0.008] });
    for (const y of [y0 + 0.03, y1 - 0.03]) add(box(wall + 0.016, 0.022, 0.02), C.gold, 'gloss', { p: [x, y, zB + 0.008] });
  }

  // left bay: steel shelves with the banquet crockery over linen, a stockpot and a ginger jar
  const bayW = bw / 2 - wall * 1.5, bayX = wall / 2 + bayW / 2, shelfY = y0 + 0.4, floorY = y0 + 0.02, zs = zB - 0.2;
  add(box(bayW, 0.024, bayD - 0.04), C.steel, 'metal', { p: [-bayX, shelfY, bayZ] });
  add(rbox(bayW, 0.03, 0.03, 0.01, 1), lighten(C.steel, 0.25), 'metal', { p: [-bayX, shelfY, zB - 0.02] });
  const stackAt = (n, r, deep, x) => add(crockStack(n, r, deep, 10), null, 'gloss', { p: [x, shelfY + 0.012, zs - (deep ? 0 : 0.04)] });
  stackAt(5, 0.15, false, -1.02);
  stackAt(3, 0.15, false, -0.68);
  stackAt(4, 0.09, true, -0.3);
  const pot = lathe([[0, 0], [0.17, 0], [0.18, 0.015], [0.18, 0.23], [0.192, 0.236], [0.192, 0.248], [0.11, 0.27], [0, 0.275]], 10);
  add(pot, lighten(C.steelDark, 0.25), 'metal', { p: [-1.0, floorY, zs - 0.06] });
  add(sph(0.03, 8, 6), C.charcoal, 'soft', { p: [-1.0, floorY + 0.285, zs - 0.06] });
  [P.linen, C.lanternRed, P.linen].forEach((color, i) => { // folded tablecloths and napkins
    add(rbox(0.3 - i * 0.012, 0.07, 0.26, 0.024, 1), color, 'matte', { p: [-0.6, floorY + 0.035 + i * 0.071, zs - 0.03], r: [0, (i % 2 ? 0.05 : -0.04), 0] });
  });
  const Wc = C.ceramic, Jb = P.jarBlue;
  add(lathe([
    [0, 0, Wc], [0.075, 0, Jb], [0.085, 0.03, Jb], [0.085, 0.03, Wc], [0.125, 0.12, Wc], [0.125, 0.12, Jb], [0.128, 0.17, Jb], [0.128, 0.17, Wc],
    [0.105, 0.24, Wc], [0.075, 0.265, Wc], [0.075, 0.265, Jb], [0.082, 0.275, Jb], [0.06, 0.3, Jb], [0, 0.325, Jb],
  ], 10), null, 'gloss', { p: [-0.22, floorY, zs - 0.03] });

  // right bay: bamboo steamer baskets and the rice tub
  add(steamerStack(0.21, 3, true), null, 'soft', { p: [0.32, floorY, zs - 0.06] });
  add(steamerStack(0.15, 2, false, 10), null, 'soft', { p: [1.07, floorY, zs - 0.02] });
  parts.push(place(riceTub(), { p: [0.76, floorY, zs - 0.07] }));

  return bake(group(parts, null, 'restoCounter'));
}

/* ------------------------------------------------------------------ frame */

// Small hexagonal palace lamp hanging from its origin, 0.56 tall with the tassel. Its
// panels are 'glow': it is one of the two lamps that "light" the customers.
function palaceLamp() {
  const r = 0.085, h = 0.19, cy = -0.215, red = P.lacquerDeep, g = group([], null, 'palaceLamp');
  g.add(part(cyl(0.005, 0.005, 0.1, 4), C.iron, 'matte', { p: [0, -0.05, 0] }));
  g.add(part(paintGrad(cyl(r, r * 0.86, h, 6), P.lampPanelLow, P.lampPanel, 'y'), null, 'glow', { p: [0, cy, 0] }));
  for (let i = 0; i < 6; i++) { // lacquer ribs on the six corners
    const a = (i / 6) * TAU;
    g.add(part(box(0.016, h + 0.01, 0.016), red, 'soft', { p: [Math.sin(a) * r * 0.95, cy, Math.cos(a) * r * 0.95], r: [0, a, 0] }));
  }
  g.add(part(cone(r + 0.045, 0.06, 6), C.gold, 'gloss', { p: [0, cy + h / 2 + 0.03, 0] })); // pagoda cap
  g.add(part(cyl(r + 0.02, r + 0.02, 0.018, 6), red, 'soft', { p: [0, cy + h / 2, 0] }));
  g.add(part(cyl(r * 0.9, r * 0.6, 0.03, 6), C.gold, 'gloss', { p: [0, cy - h / 2 - 0.014, 0] }));
  g.add(part(sph(0.018, 8, 5), C.gold, 'gloss', { p: [0, cy - h / 2 - 0.045, 0] }));
  g.add(part(cyl(0.012, 0.024, 0.15, 6), C.lanternRed, 'matte', { p: [0, cy - h / 2 - 0.13, 0] }));
  return g;
}

// One firecracker, lying along Y and centred on the origin: red paper, a gilt band at each end.
function firecracker() {
  const r = 0.017, h = 0.04, Rd = C.lanternRed, G = C.gold;
  return lathe([[0, -h, G], [r, -h, G], [r, -h + 0.014, G], [r, -h + 0.014, Rd], [r, h - 0.014, Rd], [r, h - 0.014, G], [r, h, G], [0, h, G]], 5);
}

// A string of firecrackers under a diamond 福 paper, hanging from its origin, 0.8 long.
function firecrackerString() {
  const g = group([], null, 'firecrackers');
  g.add(part(cyl(0.005, 0.005, 0.7, 4), C.gold, 'matte', { p: [0, -0.35, 0] }));
  g.add(part(slab(diamond(0.125), 0.008, 0.002, 1), C.gold, 'gloss', { p: [0, -0.17, -0.004], r: [Math.PI / 2, 0, 0] }));
  g.add(part(slab(diamond(0.108), 0.008, 0.002, 1), C.lanternRed, 'matte', { p: [0, -0.17, 0.002], r: [Math.PI / 2, 0, 0] }));
  g.add(label('福', 0.12, { color: P.signGold, padX: 0.05, padY: 0.02, t: { p: [0, -0.17, 0.012] } }));
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { // crackers splay left and right in pairs
    g.add(part(firecracker(), null, 'matte', { p: [s * 0.034, -0.345 - i * 0.068, (i % 2 ? 0.012 : -0.012) * s], r: [0, 0, s * 0.62] }));
  }
  g.add(part(sph(0.02, 8, 5), C.gold, 'gloss', { p: [0, -0.69, 0] }));
  g.add(part(cyl(0.012, 0.03, 0.1, 6), C.lanternRed, 'matte', { p: [0, -0.75, 0] }));
  return g;
}

// A corner bracket (雀替) in the XY plane, facing +Z: its right angle at the origin, the
// arms running `w` toward +X and `h` toward -Y, the diagonal a quarter-round cut.
function cornerBracket(w, h) {
  const end = 0.035, outline = [[0, 0], [w, 0]], n = 6; // `end`: how thick the two tips stay
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI / 2;
    outline.push([end + (w - end) * (1 - Math.sin(a)), end + (h - end) * (1 - Math.cos(a))]);
  }
  outline.push([0, h]);
  const geo = slab(outline, 0.03, 0.006, 1);
  geo.rotateX(Math.PI / 2); // stand it up: the outline's +z hangs down
  geo.translate(0, 0, -0.015);
  return geo;
}

// Everything above the counter, same origin as restoCounter(). Round lacquer pillars
// stand on the customer-side corners; the eave of a Chinese gate reaches toward the hall
// (-Z), its tiled top one calm rosewood tone (the order slips are read against it); the
// black-and-gold plaque stands on its far edge and faces the camera (+Z). Nothing hangs
// below y = 2.05 between the pillars. Casts no shadows.
// userData.update(t) sways the firecracker strings outside the pillars.
export function restoFrame({ name = '一锅端酒楼' } = {}) {
  const g = group([], null, 'restoFrame');
  const beamH = 0.12, beamY = F.top - beamH / 2;

  // lacquer pillars: gilt drum base on the worktop, gilt collar under the lintel
  for (const sx of [-1, 1]) {
    const x = sx * F.postX;
    g.add(part(cyl(0.062, 0.068, F.top - D.counterY, 14), P.lacquer, 'gloss', { p: [x, (F.top + D.counterY) / 2, F.z] }));
    g.add(part(lathe([[0, 0], [0.092, 0], [0.098, 0.012], [0.098, 0.035], [0.082, 0.06], [0.074, 0.1], [0.066, 0.1], [0, 0.1]], 14), C.gold, 'gloss', { p: [x, D.counterY, F.z] }));
    g.add(part(lathe([[0.062, 0], [0.074, 0.008], [0.074, 0.03], [0.09, 0.05], [0.09, 0.07], [0.062, 0.07]], 14), C.gold, 'gloss', { p: [x, beamY - beamH / 2 - 0.07, F.z] }));
    // brackets spring from the pillar to both sides, as on a gate
    for (const side of [-1, 1]) {
      g.add(part(cornerBracket(0.26, 0.2), P.lacquerDeep, 'gloss', { p: [x + side * 0.06, beamY - beamH / 2, F.z], s: [side, 1, 1] }));
      g.add(part(box(0.2, 0.014, 0.036), C.gold, 'gloss', { p: [x + side * 0.16, beamY - beamH / 2 - 0.012, F.z] }));
    }
  }
  // the lintel overhangs both pillars; the firecrackers hang from its gilt ends
  g.add(part(rbox(3.5, beamH, 0.07, 0.014, 1), P.lacquer, 'gloss', { p: [0, beamY, F.z] }));
  g.add(part(box(3.3, 0.018, 0.074), C.gold, 'gloss', { p: [0, beamY - 0.022, F.z] }));
  for (const sx of [-1, 1]) g.add(part(rbox(0.05, beamH + 0.02, 0.09, 0.012, 1), C.gold, 'gloss', { p: [sx * 1.75, beamY, F.z] }));

  // the eave sloping down toward the hall. Its top is the backdrop of the order slips:
  // rows of rosewood-brown tiles in one quiet tone, a thin gilt line around them.
  const zHi = F.z + 0.08, zLo = F.z - F.reach, yHi = F.top + 0.045, yLo = yHi - F.fall;
  const run = zHi - zLo, len = Math.hypot(run, F.fall), tilt = -Math.atan2(F.fall, run);
  const crest = new THREE.Color(P.eave), valley = new THREE.Color(P.eaveValley), c = new THREE.Color();
  const eave = group([], { p: [0, (yHi + yLo) / 2, (zHi + zLo) / 2], r: [tilt, 0, 0] });
  eave.add(part(ribbedSheet(F.halfW * 2, len, F.ribs, 0.006, (x, z, k) => c.copy(valley).lerp(crest, k)), null, 'soft', { p: [0, 0.016, 0] }));
  eave.add(part(rbox(F.halfW * 2 - 0.01, 0.022, len - 0.01, 0.006, 1), P.eaveUnder, 'matte'));
  for (const x of [-F.postX, 0, F.postX]) eave.add(part(rbox(0.05, 0.05, len - 0.1, 0.012, 1), P.rosewoodDark, 'soft', { p: [x, -0.035, 0] }));
  for (const sx of [-1, 1]) eave.add(part(rbox(0.028, 0.034, len + 0.02, 0.01, 1), C.gold, 'gloss', { p: [sx * F.halfW, 0.008, 0] }));
  eave.add(part(rbox(F.halfW * 2 + 0.03, 0.034, 0.028, 0.01, 1), C.gold, 'gloss', { p: [0, 0.008, -len / 2] }));
  // toward the cook: a lacquer fascia under a gilt ridge
  eave.add(part(rbox(F.halfW * 2 + 0.04, 0.09, 0.03, 0.012, 1), P.lacquer, 'gloss', { p: [0, -0.02, len / 2 + 0.012] }));
  eave.add(part(rbox(F.halfW * 2 + 0.05, 0.026, 0.04, 0.01, 1), C.gold, 'gloss', { p: [0, 0.028, len / 2 + 0.01] }));
  // the corners turn up, as a tiled eave does
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const horn = sweep([[0, 0, 0], [0.05, 0.004, sz * 0.03], [0.1, 0.03, sz * 0.06], [0.13, 0.085, sz * 0.075]], { rx: (t) => lerp(0.02, 0.008, t), radial: 5, tubular: 6 });
    eave.add(part(horn, C.gold, 'gloss', { p: [sx * F.halfW, 0.006, sz * len / 2], s: [sx, 1, 1] }));
  }
  g.add(eave);
  // knee braces from pillar to rafter
  for (const sx of [-1, 1]) g.add(part(rbox(0.035, 0.035, 0.5, 0.01, 1), P.rosewoodDark, 'soft', { p: [sx * F.postX, 2.52, F.z - 0.2], r: [Math.atan2(0.29, 0.42), 0, 0] }));

  // the plaque: gold characters on black lacquer in a gilt frame, a red silk rosette on
  // top as on opening day. It stands on the hall-side eave and leans back to face the game
  // camera: on screen the tiles below it are where the order slips appear, so nothing may
  // hang under the lintel. Face and text are unlit so the name reads in every style.
  const text = label([...name].join(' '), 0.34, { color: P.signGold, stroke: P.signGoldEdge, strokeW: 0.05, padX: 0.12, padY: 0.04 });
  fitWidth(text, D.counterW - 0.56);
  const textW = text.geometry.parameters.width * text.scale.x, boardH = 0.44;
  const ends = textW < 1.8 ? 0.2 : 0; // short names leave room for a gilt coin at each end
  const boardW = textW + 0.16 + ends * 2;
  const sign = group([], null, 'sign');
  sign.add(part(rbox(boardW + 0.09, boardH, 0.09, 0.03, 2), C.gold, 'gloss', { p: [0, 0, -0.03] }));
  sign.add(part(rbox(boardW, boardH - 0.09, 0.05, 0.02, 1), P.signBlack, 'glow'));
  for (const s of [-1, 1]) { // a hairline of gold inside the frame
    sign.add(part(box(boardW - 0.05, 0.008, 0.004), P.giltDeep, 'glow', { p: [0, s * (boardH / 2 - 0.075), 0.027] }));
    sign.add(part(box(0.008, boardH - 0.15, 0.004), P.giltDeep, 'glow', { p: [s * (boardW / 2 - 0.028), 0, 0.027] }));
  }
  sign.add(place(text, { p: [0, -0.005, 0.03] }));
  if (ends) {
    for (const sx of [-1, 1]) {
      const x = sx * (boardW / 2 - 0.15);
      sign.add(part(torus(0.058, 0.02, 5, 16), C.gold, 'glow', { p: [x, 0, 0.026], s: [1, 1, 0.4] }));
      sign.add(part(box(0.034, 0.034, 0.012), C.gold, 'glow', { p: [x, 0, 0.028], r: [0, 0, Math.PI / 4] }));
    }
  }
  const silk = C.lanternRed, topY = boardH / 2 - 0.012;
  sign.add(part(blob(0.062, { amp: 0.16, freq: 5, seed: 7, ws: 10, hs: 7 }), silk, 'soft', { p: [0, topY, 0.04] }));
  for (const sx of [-1, 1]) {
    const swag = sweep([[sx * 0.05, topY, 0.04], [sx * boardW * 0.27, topY - 0.035, 0.03], [sx * (boardW / 2 - 0.02), topY + 0.01, 0.025]], { rx: 0.026, ry: 0.014, radial: 6, tubular: 8 });
    sign.add(part(swag, silk, 'soft'));
    sign.add(part(cyl(0.02, 0.03, 0.12, 6), silk, 'soft', { p: [sx * (boardW / 2 + 0.01), topY - 0.05, 0.02], r: [0, 0, sx * 0.12] }));
    sign.add(part(cyl(0.016, 0.016, 0.24, 6), P.rosewoodDark, 'soft', { p: [sx * (boardW / 2 - 0.22), -boardH / 2 - 0.08, -0.04] }));
  }
  g.add(place(sign, { p: [0, yLo + boardH / 2 + 0.15, zLo + 0.12], r: [-0.42, 0, 0] }));

  // two palace lamps under the eave, between the customer columns (their glare must not
  // sit on a face or an order slip); nothing of them reaches below y = 2.1
  for (const x of [-0.43, 0.43]) {
    const y = 2.72, z = F.z - 0.09;
    g.add(place(palaceLamp(), { p: [x, y, z] }));
    g.add(glow(P.lampHalo, 0.56, 0.4, { p: [x, y - 0.215, z] })); // small: even its soft edge stays above y = 2.1
  }

  // festive firecrackers sway outside each pillar
  const strings = [-1, 1].map((sx) => dynamic(place(firecrackerString(), { p: [sx * 1.66, beamY - beamH / 2, F.z + 0.01] }), 'firecrackers'));
  for (const s of strings) g.add(s);

  noShadow(g);
  bake(g);
  g.userData.update = (t) => {
    strings.forEach((s, i) => {
      s.rotation.z = Math.sin(t * 1.2 + i * 1.9) * 0.05;
      s.rotation.x = Math.sin(t * 0.9 + i * 1.3) * 0.045 + Math.sin(t * 2.3 + i) * 0.012;
    });
  };
  g.userData.update(0);
  return g;
}

/* ------------------------------------------------------- counter-top props */

// Gold call bell on a red silk cushion with a tassel at each corner. 0.22 across, 0.15
// tall; origin on the surface under its centre.
export function serviceBell() {
  const g = group([], null, 'serviceBell'), cy = 0.05;
  g.add(part(rbox(0.19, 0.05, 0.19, 0.024, 2), C.lanternRed, 'matte', { p: [0, 0.025, 0] }));
  g.add(part(rbox(0.2, 0.012, 0.2, 0.006, 1), C.gold, 'gloss', { p: [0, 0.025, 0] })); // piping around the seam
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(part(sph(0.012, 8, 5), C.gold, 'gloss', { p: [sx * 0.098, 0.025, sz * 0.098] }));
    g.add(part(cone(0.011, 0.03, 6), C.gold, 'matte', { p: [sx * 0.104, 0.011, sz * 0.104] }));
  }
  g.add(part(lathe([[0, 0], [0.064, 0], [0.07, 0.005], [0.07, 0.012], [0.062, 0.018], [0.05, 0.018]], 20), P.rosewoodDark, 'gloss', { p: [0, cy - 0.006, 0] }));
  g.add(part(lathe([[0.058, 0.012], [0.057, 0.026], [0.049, 0.046], [0.034, 0.061], [0.015, 0.069], [0, 0.07]], 20), C.gold, 'gloss', { p: [0, cy - 0.006, 0] }));
  g.add(part(cyl(0.006, 0.006, 0.026, 8), P.giltDeep, 'gloss', { p: [0, cy + 0.074, 0] }));
  g.add(part(sph(0.013, 10, 6), C.gold, 'gloss', { p: [0, cy + 0.09, 0], s: [1, 0.7, 1] }));
  return bake(g);
}

// One moth-orchid bloom facing +Z, centred on the origin, `r` from centre to petal tip.
function orchidBloom(r) {
  const g = group([]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + Math.PI / 2, wide = i === 1 || i === 4; // the two side petals are the big round ones
    g.add(part(sph(r * 0.55, 6, 4), i === 0 || wide ? P.orchid : mix(P.orchid, P.orchidPale, 0.35), 'soft', {
      p: [Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 0], r: [0, 0, a], s: [1, wide ? 0.85 : 0.5, 0.22],
    }));
  }
  g.add(part(sph(r * 0.2, 6, 4), P.orchidPale, 'soft', { p: [0, -r * 0.06, r * 0.12] }));
  g.add(part(sph(r * 0.1, 5, 3), C.plasticYellow, 'soft', { p: [0, -r * 0.02, r * 0.26] }));
  return g;
}

// A potted moth orchid in a blue-and-white porcelain pot, the spray arching toward +X.
// 0.3 wide (x), 0.2 deep, 0.4 tall; origin on the surface under the pot.
export function orchidPot() {
  const g = group([], null, 'orchidPot'), W = new THREE.Color(C.ceramic), B = new THREE.Color(P.jarBlue);
  const pot = lathe([[0, 0], [0.045, 0], [0.05, 0.006], [0.062, 0.03], [0.074, 0.075], [0.074, 0.098], [0.08, 0.102], [0.08, 0.112], [0.066, 0.112], [0.064, 0.096], [0, 0.096]], 16);
  // lotus-petal lappets around the belly, a plain blue line at foot and lip
  paintFn(pot, (x, y, z) => {
    if (y > 0.1 && Math.hypot(x, z) > 0.07) return B;
    if (y < 0.008 || y > 0.095) return y < 0.008 ? B : W;
    const wave = Math.abs(Math.sin(Math.atan2(z, x) * 4.5));
    return y > 0.03 && y < 0.03 + wave * 0.05 ? B : W;
  });
  g.add(part(pot, null, 'gloss'));
  g.add(part(disc(0.064, 12), 0x5b4a2c, 'matte', { p: [0, 0.098, 0] })); // bark chips
  for (const [ry, len, lift] of [[0.3, 0.14, 0.05], [2.6, 0.13, 0.04], [-1.5, 0.11, 0.07]]) {
    const leaf = sweep([[0.01, 0.098, 0], [len * 0.45, 0.098 + lift, 0], [len, 0.098 + lift * 0.5, 0]], { rx: (t) => 0.012 + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.25)), ry: 0.005, radial: 6, tubular: 6 });
    g.add(part(leaf, P.orchidLeaf, 'gloss', { r: [0, ry, 0] }));
  }
  const spray = [[0.005, 0.098, 0], [-0.03, 0.2, 0], [-0.025, 0.31, 0], [0.03, 0.37, 0], [0.1, 0.355, 0], [0.14, 0.3, 0]];
  g.add(part(sweep(spray, { rx: 0.0045, radial: 5, tubular: 10 }), 0x5d7a35, 'soft'));
  g.add(part(cyl(0.003, 0.003, 0.24, 4), C.bamboo, 'matte', { p: [-0.02, 0.21, -0.01] })); // the stake it is tied to
  for (const [x, y, r, tilt] of [[-0.03, 0.305, 0.05, -0.2], [0.035, 0.36, 0.052, 0], [0.1, 0.345, 0.046, 0.2]]) {
    g.add(place(orchidBloom(r), { p: [x, y - 0.012, 0.02], r: [-0.25, tilt, tilt] }));
  }
  g.add(part(sph(0.014, 6, 4), mix(P.orchid, 0x8fae4a, 0.5), 'soft', { p: [0.138, 0.292, 0.004], s: [1, 1.3, 1] })); // buds
  g.add(part(sph(0.019, 6, 4), mix(P.orchid, P.orchidPale, 0.3), 'soft', { p: [0.128, 0.318, 0.012], s: [1, 1.25, 1] }));
  return bake(g);
}

// Standing menu card facing +Z, leaning back a little, a red tassel on its corner: up to
// three dish names brushed in columns, read from the right as on a banquet menu. 0.24
// wide (x), 0.13 deep, 0.32 tall; origin on the surface under its centre.
export function menuStand(dishes = ['奶油虾', '甘香蟹', '烧鸭']) {
  dishes = dishes.slice(0, 3);
  const w = 0.22, h = 0.28, lean = -0.2;
  const card = group([
    part(rbox(w, h, 0.016, 0.012, 1), P.lacquer, 'gloss', { p: [0, h / 2, 0] }),
    part(rbox(w - 0.03, h - 0.03, 0.016, 0.008, 1), C.gold, 'gloss', { p: [0, h / 2, 0.002] }),
    part(rbox(w - 0.045, h - 0.045, 0.016, 0.006, 1), P.page, 'matte', { p: [0, h / 2, 0.004] }),
  ], { p: [0, 0.02, 0.02], r: [lean, 0, 0] });
  const colW = (w - 0.07) / Math.max(dishes.length, 2), charH = 0.062;
  dishes.forEach((dish, i) => {
    const column = label(dish, charH * [...dish].length, { vertical: true, color: P.ink, padX: 0.08, padY: 0.03 });
    fitWidth(column, colW);
    if (column.geometry.parameters.height * column.scale.y > h - 0.07) column.scale.multiplyScalar((h - 0.07) / (column.geometry.parameters.height * column.scale.y));
    const top = h - 0.035 - (column.geometry.parameters.height * column.scale.y) / 2;
    card.add(place(column, { p: [((dishes.length - 1) / 2 - i) * colW, top, 0.0135] }));
  });
  // the tassel hangs from a gilt bead on the upper corner
  card.add(part(sph(0.012, 8, 5), C.gold, 'gloss', { p: [w / 2 - 0.004, h - 0.012, 0.012] }));
  card.add(part(cyl(0.004, 0.004, 0.05, 4), C.lanternRed, 'matte', { p: [w / 2 + 0.008, h - 0.04, 0.014] }));
  card.add(part(cyl(0.008, 0.018, 0.075, 6), C.lanternRed, 'matte', { p: [w / 2 + 0.008, h - 0.1, 0.014] }));
  const g = group([card], null, 'menuStand');
  // rosewood foot with a prop behind, so it visibly stands by itself
  g.add(part(rbox(w + 0.02, 0.022, 0.07, 0.008, 1), P.rosewood, 'gloss', { p: [0, 0.011, 0.012] }));
  g.add(part(rbox(0.04, h * 0.8, 0.012, 0.004, 1), P.rosewoodDark, 'soft', { p: [0, h * 0.4, -0.042], r: [0.2, 0, 0] }));
  return bake(g);
}

// A stack of folded red napkins, the top one folded into a standing fan, with a pair of
// chopsticks on gilt rests beside it. 0.29 wide (x), 0.24 deep, 0.13 tall; origin on the
// surface under its centre.
export function napkinStack() {
  const R = rng(51), g = group([], null, 'napkinStack'), red = C.lanternRed, sx = -0.05;
  for (let i = 0; i < 4; i++) {
    g.add(part(rbox(0.17, 0.016, 0.17, 0.007, 1), i % 2 ? darken(red, 0.08) : red, 'matte', { p: [sx, 0.008 + i * 0.0165, -0.01], r: [0, (R() - 0.5) * 0.14, 0] }));
  }
  g.add(part(box(0.15, 0.003, 0.012), C.gold, 'gloss', { p: [sx, 0.0665, 0.058] })); // the embroidered hem
  // the fan: five pleats spreading from one knot
  for (let i = -2; i <= 2; i++) {
    const pleat = part(cone(0.03, 0.1, 4), i % 2 ? darken(red, 0.12) : red, 'matte', { p: [0, 0.05, 0], r: [Math.PI, 0, 0], s: [0.6, 1, 0.3] });
    g.add(group([pleat], { p: [sx, 0.068, -0.02], r: [0, 0, -i * 0.3] }));
  }
  g.add(part(torus(0.016, 0.006, 5, 10), C.gold, 'gloss', { p: [sx, 0.074, -0.02], r: [Math.PI / 2, 0, 0], s: [1.9, 1, 1] })); // napkin ring
  // an ingot-shaped rest: a boat with a round crown
  const rest = (x, z) => {
    g.add(part(sph(0.026, 10, 6), C.gold, 'gloss', { p: [x, 0.008, z], s: [1, 0.42, 0.5] }));
    g.add(part(sph(0.011, 8, 5), C.gold, 'gloss', { p: [x, 0.014, z] }));
    for (const s of [-1, 1]) g.add(part(sph(0.008, 6, 4), C.gold, 'gloss', { p: [x + s * 0.022, 0.016, z] }));
  };
  rest(0.105, -0.055);
  rest(0.075, 0.095);
  rest(0.13, 0.095);
  const body = new THREE.Color(P.rosewoodDark), tip = new THREE.Color(C.gold), len = 0.23;
  for (const dx of [-0.011, 0.011]) {
    const stick = paintFn(cyl(0.0055, 0.004, len, 5), (x, y) => (y > len * 0.28 ? tip : body));
    g.add(part(stick, null, 'gloss', { p: [0.105 + dx, 0.015, 0.025], r: [Math.PI / 2 + 0.07, 0, 0] })); // tips up on the rest
  }
  return bake(g);
}

// White banquet tea pot with a gilt line and a hoop handle over its lid (spout toward
// +X), two gilt-rimmed cups of tea beside it, on a black lacquer tray. 0.3 wide (x), 0.2
// deep, 0.15 tall; origin on the surface under its centre.
export function teaCups() {
  const W = C.ceramic, G = C.gold, g = group([], null, 'teaCups');
  g.add(part(rbox(0.3, 0.014, 0.2, 0.007, 1), P.trayBlack, 'gloss', { p: [0, 0.007, 0] }));
  for (const s of [-1, 1]) { // raised gilt lip
    g.add(part(box(0.3, 0.012, 0.012), G, 'gloss', { p: [0, 0.018, s * 0.094] }));
    g.add(part(box(0.012, 0.012, 0.176), G, 'gloss', { p: [s * 0.144, 0.018, 0] }));
  }
  const pot = group([], { p: [-0.055, 0.014, -0.012] });
  pot.add(part(lathe([
    [0, 0, W], [0.032, 0, W], [0.056, 0.02, W], [0.063, 0.038, W], [0.063, 0.038, G], [0.0635, 0.046, G], [0.0625, 0.046, W],
    [0.056, 0.064, W], [0.04, 0.078, W], [0.031, 0.081, W], [0.031, 0.081, G], [0.033, 0.085, G], [0.024, 0.092, W], [0, 0.098, W],
  ], 16), null, 'gloss'));
  pot.add(part(sph(0.01, 6, 4), G, 'gloss', { p: [0, 0.105, 0] }));
  pot.add(part(sweep([[0.05, 0.03, 0], [0.078, 0.042, 0], [0.09, 0.066, 0], [0.1, 0.076, 0]], { rx: (t) => lerp(0.014, 0.008, t), radial: 6, tubular: 6 }), W, 'gloss'));
  pot.add(part(torus(0.05, 0.0055, 5, 12, Math.PI), G, 'gloss', { p: [0, 0.074, 0] })); // the hoop handle
  g.add(pot);
  const T = P.tea;
  const cup = () => lathe([[0, 0, W], [0.014, 0, W], [0.016, 0.004, W], [0.026, 0.03, W], [0.026, 0.03, G], [0.028, 0.036, G], [0.026, 0.037, G], [0.0245, 0.031, W], [0.0245, 0.031, T], [0, 0.03, T]], 10);
  const saucer = () => lathe([[0, 0, W], [0.024, 0, W], [0.038, 0.007, W], [0.038, 0.007, G], [0.04, 0.0095, G], [0.036, 0.009, W], [0, 0.005, W]], 10);
  for (const [x, z] of [[0.068, 0.04], [0.09, -0.042]]) {
    g.add(part(saucer(), null, 'gloss', { p: [x, 0.014, z] }));
    g.add(part(cup(), null, 'gloss', { p: [x, 0.019, z] }));
  }
  return bake(g);
}

/* ============================================================== the hall */

const X0 = -9, X1 = 9, Z_BACK = -9, Z_NEAR = 3.5; // floor extent
const WALL_H = 4.3; // top of the walls, under the cornice
const ALCOVE = { halfW: 1.42, z: -6.5 }; // the stage stands in an alcove: its back wall
const WING = { x: 2.85, z: -5.4 }; // the alcove's angled wings end here, at the flat far wall
const WING_LEN = Math.hypot(WING.x - ALCOVE.halfW, WING.z - ALCOVE.z);
const WING_YAW = Math.atan2(WING.z - ALCOVE.z, WING.x - ALCOVE.halfW); // how far a wing is turned toward the cook
const STAGE = { halfW: 1.3, front: -5.85, h: 0.24 };
const MURAL_Z = ALCOVE.z + 0.05; // the gilt figures stand this far proud of the alcove wall
const CHANDELIER = [0, 5.2, -4.2]; // its crown: so high that only the menu camera sees it
const SIDE_WALL_X = 8.9;

// Lit (not glowing) hall surfaces are painted already pulled toward P.dusk by k: the
// far end is dimmer than the dining floor, and both are dimmer than the pass.
const dim = (color, k) => mix(color, P.dusk, k);
const MID = 0.24; // the dining floor
const FAR = 0.38; // the far wall and the stage

// Round banquet tables: [x, z], seat angles (0 = +X, PI / 2 = toward the pass), how far
// the gold runner is turned. Seats are left out where a chair would stand in the clear
// lane behind the customers or against the stage; `lite` tables (only wide screens show
// them) are laid more simply.
const TABLES = [
  { at: [0, -4.75], seats: [0.39, 1.18, 1.96, 2.75, 3.53, 5.89], turn: 0.12 },
  { at: [-2.3, -3.3], seats: [-0.35, 0.95, 1.75, 2.55, 3.35, 4.15, 4.95], turn: -0.3 },
  { at: [2.3, -3.3], seats: [3.49, 2.19, 1.39, 0.59, -0.21, -1.01, -1.81], turn: 0.3 },
  { at: [-4.75, -3.6], seats: [0.3, 1.35, 2.4, 3.45, 4.5, 5.55], turn: -0.5, lite: true },
  { at: [4.75, -3.6], seats: [0.3, 1.35, 2.4, 3.45, 4.5, 5.55], turn: 0.5, lite: true },
];
// Palace lanterns: [x, y of the hook, z]. None hangs over the customers or in front of
// the 囍 as the cooking camera sees it.
const LANTERNS = [[-1.78, 4.05, -4.4], [1.78, 4.05, -4.4], [-3.5, 4.0, -3.3], [3.5, 4.0, -3.3], [-5.6, 4.05, -4.5], [5.6, 4.05, -4.5]];

/* ------------------------------------------------------------ hall helpers */

// Subdivided ground rectangle (XZ plane, facing +Y) so light pools can be vertex-painted.
function grid(x0, x1, z0, z1, step) {
  const w = x1 - x0, d = z1 - z0;
  const g = new THREE.PlaneGeometry(w, d, Math.round(w / step), Math.round(d / step));
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  g.deleteAttribute('uv');
  return g;
}

// Fake lighting for anything flat on the floor. lights: [x, z, radius, colour, strength];
// shades: [x, z, radius, strength] (soft contact shadows under furniture). Returns
// lit(hex, x, z) -> THREE.Color (reused: copy it if you keep it).
function floorLighting(lights, shades) {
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
    dark = Math.max(0.35, dark);
    return out.setRGB(out.r * r * dark, out.g * g * dark, out.b * b * dark);
  };
}

// Pull every lit (non-glow) surface under `root` further toward the dusk tone: darker,
// lower in contrast and a little greyer. Run after bake(): it is the one dial for
// balancing the whole backdrop against the foreground. Lamps keep their glow.
function calmDown(root, amount) {
  if (amount <= 0) return;
  const dusk = new THREE.Color(P.dusk);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const kind = o.material.userData.kitKind;
    if (kind === 'glow') return;
    if (!kind) { o.material.color.lerp(dusk, amount); return; } // painted plaques
    const col = o.geometry.attributes.color.array;
    for (let i = 0; i < col.length; i += 3) {
      col[i] = lerp(col[i], dusk.r, amount); col[i + 1] = lerp(col[i + 1], dusk.g, amount); col[i + 2] = lerp(col[i + 2], dusk.b, amount);
    }
  });
}

const UP = new THREE.Vector3(0, 1, 0);

// True inside the patch around the pass that must stay plain.
const nearPass = (x, z, pad = 0) => Math.abs(x) < 1.7 + pad && z > -1.5 - pad;

// A group standing on one of the alcove's wings (side = -1 left, 1 right): its origin on
// the floor at the middle of the wing, +X along the wall toward screen right, +Z into the hall.
function onWing(side, children) {
  return group(children, { p: [side * (ALCOVE.halfW + WING.x) / 2, 0, (ALCOVE.z + WING.z) / 2], r: [0, -side * WING_YAW, 0] });
}

/* ------------------------------------------------------------------ floor */

// The carpet: deep red, lit in pools, with a quiet gilt lattice that stops short of the
// plain patch around the pass.
function hallFloor(lit) {
  const g = group([], null, 'floor');
  const carpet = grid(X0, X1, Z_BACK, Z_NEAR, 0.6);
  paintFn(carpet, (x, y, z) => lit(dim(P.carpet, z < -2 ? MID : 0), x, z));
  g.add(part(carpet, null, 'matte'));

  // lattice: diagonal threads between nodes on a diamond grid, a small knot on every node
  const a = 0.85, half = 0.012, knot = 0.055, pos = [], col = [], idx = [];
  const thread = mix(P.carpetGold, P.carpet, 0.4);
  const quadAt = (corners, x, z, flip) => { // flip: the corners were given clockwise seen from above
    const n = pos.length / 3, c = lit(thread, x, z);
    for (const [px, pz] of corners) { pos.push(px, 0.004, pz); col.push(c.r, c.g, c.b); }
    if (flip) idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    else idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
  };
  const quiet = (x, z) => nearPass(x, z, 0.45) || (Math.abs(x) < 1.5 && z > -3.4) || z < WING.z; // also not between the customers' heads
  for (let i = 0; X0 + i * a < X1; i++) for (let j = 0; Z_BACK + j * a < Z_NEAR; j++) {
    if ((i + j) % 2) continue;
    const x = X0 + i * a, z = Z_BACK + j * a;
    if (!quiet(x, z)) quadAt([[x - knot, z], [x, z - knot], [x + knot, z], [x, z + knot]], x, z);
    for (const s of [-1, 1]) {
      const x1 = x + a, z1 = z + s * a;
      if (x1 > X1 || z1 > Z_NEAR || z1 < Z_BACK || quiet((x + x1) / 2, (z + z1) / 2)) continue;
      quadAt([[x - half, z + s * half], [x + half, z - s * half], [x1 + half, z1 - s * half], [x1 - half, z1 + s * half]], (x + x1) / 2, (z + z1) / 2, s < 0);
    }
  }
  const lattice = new THREE.BufferGeometry();
  lattice.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  lattice.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  lattice.setIndex(idx);
  lattice.computeVertexNormals();
  g.add(part(lattice, null, 'matte'));
  return g;
}

/* ------------------------------------------------------------------ walls */

// A stretch of the hall's wall, `len` long, its face on z = 0 and centred on x = 0:
// rosewood wainscot, wine-red wall, a rosewood frieze under a gilt cornice. panels: the
// number of gilt-framed fields on the upper wall (0 where something stands against it).
function hallWall(len, panels = 0) {
  const g = group([], null, 'wall'), gold = dim(C.gold, FAR - 0.1);
  g.add(part(box(len, WALL_H, 0.2), dim(P.wall, FAR), 'matte', { p: [0, WALL_H / 2, -0.1] }));
  g.add(part(box(len, 0.9, 0.05), dim(P.rosewood, FAR - 0.1), 'soft', { p: [0, 0.45, 0.02] }));
  g.add(part(box(len, 0.04, 0.07), gold, 'gloss', { p: [0, 0.92, 0.025] }));
  g.add(part(box(len, 0.22, 0.26), dim(P.rosewood, FAR - 0.1), 'soft', { p: [0, WALL_H - 0.11, -0.03] }));
  g.add(part(box(len, 0.1, 0.34), gold, 'gloss', { p: [0, WALL_H + 0.05, -0.02] }));
  const pw = len / Math.max(1, panels), line = 0.035;
  for (let i = 0; i < panels; i++) {
    const x = (i - (panels - 1) / 2) * pw, w = pw - 0.5, y0 = 1.3, y1 = WALL_H - 0.5;
    for (const y of [y0, y1]) g.add(part(box(w, line, 0.02), gold, 'gloss', { p: [x, y, 0.01] }));
    for (const s of [-1, 1]) g.add(part(box(line, y1 - y0, 0.02), gold, 'gloss', { p: [x + s * w / 2, (y0 + y1) / 2, 0.01] }));
  }
  return g;
}

// The coffered cove that carries the eye from the cornice up to a ceiling the cameras
// never show: `len` long, rising from the wall top (on z = 0) out over the hall.
function cove(len) {
  const rise = 0.95, reach = 1.15, y0 = WALL_H + 0.1, n = Math.max(2, Math.round(len / 0.62));
  const field = new THREE.Color(dim(P.lacquerDeep, FAR)), beam = new THREE.Color(dim(P.giltDeep, FAR - 0.1)), g = group([], null, 'cove');
  const base = tiles([-len / 2, y0, 0.02], [len, 0, 0], [0, rise, reach], 1, 1, () => beam);
  g.add(part(base, null, 'soft'));
  g.add(part(tiles([-len / 2, y0 - 0.005, 0.026], [len, 0, 0], [0, rise, reach], n, 2, () => field, 0.045), null, 'matte')); // just under the gilt, toward the cameras
  return g;
}

// Round lacquer column with gilt base and capital, standing on y = 0.
function hallColumn(h, r = 0.13) {
  const red = dim(P.lacquer, FAR - 0.12), gold = dim(C.gold, FAR - 0.12);
  return group([
    part(cyl(r, r * 1.06, h, 12), red, 'gloss', { p: [0, h / 2, 0] }),
    part(lathe([[r * 1.5, 0], [r * 1.5, 0.08], [r * 1.2, 0.16], [r * 1.05, 0.26]], 12), gold, 'gloss'),
    part(lathe([[r, h - 0.3], [r * 1.15, h - 0.24], [r * 1.5, h - 0.08], [r * 1.5, h]], 12), gold, 'gloss'),
  ], null, 'column');
}

/* ------------------------------------------------------------- the mural */

// The gilt 囍 built from bars, in the XY plane facing +Z, centred on the origin: two 喜
// joined by their long strokes, as on a wedding paper-cut.
function doubleHappiness(w, h) {
  const g = group([], null, 'double-happiness'), ux = w / 10, uy = h / 11, t = 0.56, gold = dim(C.gold, 0.04);
  const bar = (x0, y0, x1, y1) => g.add(part(box((x1 - x0) * ux, (y1 - y0) * uy, 0.03), gold, 'gloss', { p: [((x0 + x1) / 2) * ux, ((y0 + y1) / 2 - 5.5) * uy, 0] }));
  const ring = (x0, y0, x1, y1) => { bar(x0, y0, x1, y0 + t); bar(x0, y1 - t, x1, y1); bar(x0, y0 + t, x0 + t, y1 - t); bar(x1 - t, y0 + t, x1, y1 - t); };
  bar(-5, 8.4, 5, 8.95);
  bar(-5, 4.2, 5, 4.75);
  for (const cx of [-2.5, 2.5]) {
    bar(cx - 0.3, 8.95, cx + 0.3, 11); // 士
    bar(cx - 1.7, 9.7, cx + 1.7, 10.25);
    ring(cx - 1.55, 6.05, cx + 1.55, 7.9); // 口
    bar(cx - 1.35, 4.95, cx - 0.75, 5.65); // 丷
    bar(cx + 0.75, 4.95, cx + 1.35, 5.65);
    ring(cx - 1.7, 0, cx + 1.7, 3.6); // 口
  }
  return g;
}

// A flat gilt ribbon through 2D points [x, y] on the wall plane; width(t) = half width.
function ribbon(points, width, tubular) {
  return sweep(points.map(([x, y]) => [x, y, 0]), { rx: width, ry: 0.018, radial: 6, tubular });
}

// A flat gilt leaf on the wall plane: from [x, y], `len` long, pointing along angle a.
function leaf(gold, x, y, a, len, w) {
  return part(sph(0.5, 6, 3), gold, 'gloss', { p: [x + Math.cos(a) * len / 2, y + Math.sin(a) * len / 2, 0], r: [0, 0, a], s: [len, w, 0.03] });
}

// The dragon climbing the left of the mural, jaws open toward the pearl. Wall plane
// coordinates (x across, y up from the floor), the figure lies on z = 0.
function muralDragon(gold) {
  const g = group([], null, 'dragon');
  const spine = [[-1.04, 0.6], [-0.7, 0.76], [-0.6, 1.06], [-0.92, 1.4], [-1.0, 1.78], [-0.68, 2.12], [-0.56, 2.46], [-0.86, 2.8], [-0.76, 3.1], [-0.5, 3.22]];
  g.add(part(ribbon(spine, (t) => lerp(0.03, 0.1, Math.min(1, t * 1.5)), 36), gold, 'gloss'));
  for (const a of [2.5, 3.1, 3.7]) g.add(leaf(gold, -1.04, 0.6, a, 0.2, 0.06)); // tail flame
  // back fins on the outside of every bend
  for (const [x, y, a] of [[-0.54, 1.0, -0.2], [-1.03, 1.42, 2.9], [-1.1, 1.8, 2.7], [-0.6, 2.16, -0.6], [-0.47, 2.5, 0.1], [-0.96, 2.84, 2.9]]) g.add(leaf(gold, x, y, a, 0.14, 0.07));
  // four legs, each ending in a claw of three talons
  const legs = [[[-0.62, 1.0], [-0.42, 0.96], [-0.36, 0.82]], [[-0.98, 1.62], [-1.17, 1.66], [-1.21, 1.5]], [[-0.6, 2.32], [-0.4, 2.36], [-0.33, 2.22]], [[-0.86, 2.74], [-1.05, 2.72], [-1.12, 2.58]]];
  for (const leg of legs) {
    g.add(part(ribbon(leg, (t) => lerp(0.04, 0.024, t), 5), gold, 'gloss'));
    const [x, y] = leg[2];
    for (const a of [-2.2, -1.57, -0.94]) g.add(leaf(gold, x, y, a, 0.1, 0.035));
  }
  // head: brow, snout over an open jaw, horns and mane swept back, whiskers, the eye
  g.add(part(sph(0.13, 10, 7), gold, 'gloss', { p: [-0.44, 3.25, 0.005], s: [1.1, 0.95, 0.3] }));
  g.add(part(rbox(0.24, 0.085, 0.05, 0.03, 1), gold, 'gloss', { p: [-0.3, 3.27, 0.005], r: [0, 0, 0.1] }));
  g.add(part(rbox(0.19, 0.05, 0.045, 0.02, 1), gold, 'gloss', { p: [-0.33, 3.16, 0.005], r: [0, 0, -0.3] }));
  for (const [a, len] of [[2.2, 0.26], [2.6, 0.2]]) g.add(leaf(gold, -0.5, 3.33, a, len, 0.045)); // horns
  for (const [a, len] of [[2.95, 0.24], [3.4, 0.22], [3.85, 0.18]]) g.add(leaf(gold, -0.52, 3.22, a, len, 0.07)); // mane
  g.add(part(ribbon([[-0.2, 3.3], [-0.12, 3.44], [-0.2, 3.54]], (t) => lerp(0.014, 0.006, t), 6), gold, 'gloss'));
  g.add(part(sph(0.024, 6, 4), dim(P.lacquerDeep, FAR), 'gloss', { p: [-0.4, 3.3, 0.04] }));
  return g;
}

// The phoenix on the right, facing the pearl with a wing raised, its three tail plumes
// streaming down the wall.
function muralPhoenix(gold) {
  const g = group([], null, 'phoenix');
  g.add(part(sph(0.17, 10, 7), gold, 'gloss', { p: [0.58, 2.94, 0.005], s: [1.25, 0.85, 0.3], r: [0, 0, 0.5] }));
  g.add(part(ribbon([[0.47, 3.02], [0.37, 3.16], [0.36, 3.3]], (t) => lerp(0.07, 0.04, t), 6), gold, 'gloss')); // neck
  g.add(part(sph(0.066, 8, 6), gold, 'gloss', { p: [0.35, 3.33, 0.005], s: [1, 1, 0.45] }));
  g.add(leaf(gold, 0.31, 3.32, 3.4, 0.14, 0.045)); // beak
  for (const a of [0.5, 1.0, 1.5]) g.add(leaf(gold, 0.37, 3.37, a, 0.17, 0.04)); // crest
  for (const [a, len] of [[1.45, 0.4], [1.1, 0.5], [0.75, 0.52], [0.4, 0.46], [0.05, 0.36]]) g.add(leaf(gold, 0.64, 2.98, a, len, 0.1)); // the raised wing, feather by feather
  const plumes = [
    [[0.66, 2.86], [0.98, 2.5], [0.64, 2.06], [0.98, 1.62], [0.66, 1.16], [0.82, 0.68]],
    [[0.62, 2.82], [0.74, 2.38], [0.56, 1.96], [0.78, 1.52], [1.04, 1.1], [1.0, 0.72]],
    [[0.7, 2.9], [1.12, 2.66], [1.16, 2.16], [0.96, 1.9]],
  ];
  for (const plume of plumes) {
    g.add(part(ribbon(plume, (t) => lerp(0.055, 0.024, t), plume.length * 4), gold, 'gloss'));
    const [x, y] = plume[plume.length - 1];
    g.add(part(sph(0.07, 8, 5), gold, 'gloss', { p: [x, y - 0.02, 0], s: [0.8, 1.2, 0.3] })); // the "eye" at each plume's end
  }
  return g;
}

// One swag of the velvet pelmet in the XY plane (thickness toward +Z), hanging from
// y = 0: a straight band, then a half-round tongue.
function swag(w, band, tongue) {
  const outline = [[-w / 2, 0]], n = 8;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (i / n);
    outline.push([-Math.cos(a) * w / 2, band + Math.sin(a) * tongue]);
  }
  outline.push([w / 2, 0]);
  const g = slab(outline, 0.02, 0, 1);
  g.rotateX(Math.PI / 2); // slab lies flat; stand it up so the outline's +z hangs down
  return g;
}

/* -------------------------------------------------------------- the stage */

// A flower stand as sent to weddings and openings: a gilt tripod carrying a dome of
// blooms with a red sash. Origin on the floor under it, 1.2 tall.
function flowerStand(R) {
  const gold = dim(C.gold, FAR - 0.14), g = group([], null, 'flowerStand'), topY = 0.72;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    g.add(part(cyl(0.012, 0.016, topY + 0.03, 5), gold, 'gloss', { p: [Math.cos(a) * 0.11, topY / 2, Math.sin(a) * 0.11], r: [Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2] }));
  }
  g.add(part(cone(0.17, 0.26, 10), dim(P.lacquer, FAR - 0.14), 'gloss', { p: [0, topY, 0], r: [Math.PI, 0, 0] })); // the basket
  g.add(part(sph(0.22, 9, 6), dim(C.leaf, FAR - 0.1), 'soft', { p: [0, topY + 0.2, 0], s: [1, 0.85, 1] }));
  const blooms = [P.flowerPink, P.flowerRed, P.flowerYellow, P.flowerWhite, P.flowerPink, P.flowerYellow, P.flowerRed, P.flowerWhite, P.flowerPink];
  blooms.forEach((color, i) => {
    const a = i === 0 ? 0 : ((i - 1) / 8) * TAU + R() * 0.4, up = i === 0 ? 1 : lerp(0.15, 0.75, (i % 3) / 2);
    const d = Math.sqrt(1 - up * up) * 0.2;
    g.add(part(sph(lerp(0.075, 0.1, R()), 6, 4), dim(color, FAR - 0.16), 'soft', { p: [Math.cos(a) * d, topY + 0.2 + up * 0.19, Math.sin(a) * d] }));
  });
  g.add(part(box(0.09, 0.4, 0.012), dim(P.lacquer, FAR - 0.2), 'matte', { p: [0, topY - 0.08, 0.15], r: [0.1, 0, 0.06] })); // the sash
  return g;
}

// A wrapped gift with a ribbon and a bow, sitting on y = 0.
function giftBox(w, h, d, paper, ribbon) {
  const g = group([part(rbox(w, h, d, 0.02, 1), dim(paper, FAR - 0.14), 'gloss', { p: [0, h / 2, 0] })]);
  const band = dim(ribbon, FAR - 0.14);
  g.add(part(box(w * 0.2, h + 0.008, d + 0.008), band, 'gloss', { p: [0, h / 2, 0] }));
  g.add(part(box(w + 0.008, h + 0.008, d * 0.2), band, 'gloss', { p: [0, h / 2, 0] }));
  for (const s of [-1, 1]) g.add(part(sph(w * 0.16, 6, 4), band, 'gloss', { p: [s * w * 0.14, h + w * 0.06, 0], s: [1.2, 0.7, 0.7] }));
  return g;
}

// The wedding stage in its alcove (world coordinates): the velvet backdrop with the gilt
// 囍, dragon, phoenix and pearl, a pelmet of swags, the low platform, two lacquer columns,
// flower stands and a pile of gifts.
function weddingStage(R) {
  const g = group([], null, 'stage'), z = ALCOVE.z, hw = STAGE.halfW, gold = dim(C.gold, 0.06);
  // velvet hanging in folds: three tones repeating across the backdrop
  const tones = [P.velvet, mix(P.velvet, P.velvetFold, 0.3), mix(P.velvet, P.velvetFold, 0.6), mix(P.velvet, P.velvetFold, 0.3)].map((hex) => new THREE.Color(dim(hex, FAR - 0.14)));
  g.add(part(tiles([-ALCOVE.halfW, 0, z + 0.02], [ALCOVE.halfW * 2, 0, 0], [0, WALL_H - 0.22, 0], 36, 1, (iu) => tones[iu % 4]), null, 'matte'));
  const pelmetY = WALL_H - 0.22, sw = (hw * 2) / 5;
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * sw;
    g.add(part(swag(sw, 0.2, 0.2), gold, 'gloss', { p: [x, pelmetY - 0.03, z + 0.06] })); // the gilt fringe shows under each swag
    g.add(part(swag(sw, 0.2, 0.2), dim(P.velvetFold, FAR - 0.2), 'matte', { p: [x, pelmetY, z + 0.08] }));
  }

  const mural = group([], { p: [0, 0, MURAL_Z] });
  mural.add(place(doubleHappiness(0.92, 0.94), { p: [0, 1.14, 0] }));
  mural.add(muralDragon(gold), muralPhoenix(gold));
  // the flaming pearl the two of them play with
  mural.add(part(sph(0.15, 12, 8), P.pearl, 'glow', { p: [0, 3.2, 0], s: [1, 1, 0.4] }));
  mural.add(part(torus(0.19, 0.022, 4, 16), gold, 'gloss', { p: [0, 3.2, 0] }));
  for (const [a, len] of [[1.57, 0.26], [0.85, 0.18], [2.29, 0.18]]) {
    mural.add(part(cone(0.06, len, 5), gold, 'gloss', { p: [Math.cos(a) * (0.2 + len / 2), 3.2 + Math.sin(a) * (0.2 + len / 2), 0], r: [0, 0, a - Math.PI / 2], s: [1, 1, 0.3] }));
  }
  g.add(mural);

  // platform with a gilt nosing and one step
  const depth = STAGE.front - z, zc = (STAGE.front + z) / 2;
  g.add(part(box(hw * 2, STAGE.h, depth), dim(P.rosewood, FAR - 0.1), 'soft', { p: [0, STAGE.h / 2, zc] }));
  g.add(part(quad(hw * 2 - 0.04, depth - 0.02), dim(P.carpet, FAR - 0.2), 'matte', { p: [0, STAGE.h + 0.003, zc] }));
  g.add(part(box(hw * 2 + 0.02, 0.04, 0.04), gold, 'gloss', { p: [0, STAGE.h - 0.02, STAGE.front] }));
  g.add(part(box(0.9, STAGE.h / 2, 0.22), dim(P.rosewood, FAR - 0.14), 'soft', { p: [0, STAGE.h / 4, STAGE.front + 0.11] }));

  for (const sx of [-1, 1]) {
    g.add(place(hallColumn(WALL_H - 0.22), { p: [sx * (ALCOVE.halfW - 0.02), 0, z + 0.14] }));
    g.add(place(flowerStand(R), { p: [sx * 1.06, STAGE.h, STAGE.front + 0.22] }));
  }
  const gifts = [
    [-0.6, 0, 0.3, 0.22, 0.26, P.lacquer, C.gold, 0.2], [-0.33, 0, 0.22, 0.16, 0.2, C.gold, P.lacquer, -0.3], [-0.56, 0.22, 0.2, 0.14, 0.18, P.flowerPink, P.flowerWhite, -0.2],
    [0.52, 0, 0.26, 0.2, 0.24, P.flowerWhite, P.lacquer, -0.25], [0.74, 0, 0.18, 0.14, 0.18, P.lacquer, C.gold, 0.3],
  ];
  for (const [x, y, w, h, d, paper, bow, ry] of gifts) g.add(place(giftBox(w, h, d, paper, bow), { p: [x, STAGE.h + y, STAGE.front + 0.2], r: [0, ry, 0] }));
  return g;
}

/* ---------------------------------------------------------- seafood tanks */

// A fish for the tank, `len` long, head toward +X, flattened so it can swim right in
// front of the (opaque) glowing water. 'glow': the tank lights it.
function tankFish(len, body, belly, deep) {
  const geo = sph(len / 2, 10, 6);
  geo.scale(1, deep ? 0.8 : 0.52, 0.3);
  const tail = cone(len * 0.24, len * 0.34, 4);
  tail.rotateZ(-Math.PI / 2);
  tail.scale(1, 1, 0.3);
  return group([
    part(paintGrad(geo, belly, body, 'y'), null, 'glow'),
    part(tail, darken(body, 0.12), 'glow', { p: [-len * 0.56, 0, 0] }),
    part(sph(len * 0.045, 5, 4), 0x1a1820, 'glow', { p: [len * 0.3, len * 0.06, len * 0.13] }),
  ], null, 'fish');
}

// A live mud crab seen from the front, 0.3 across with its claws, flat against the glass.
function tankCrab() {
  const shell = sph(0.085, 8, 5);
  shell.scale(1.15, 0.6, 0.3);
  const g = group([part(paintGrad(shell, darken(P.crab, 0.25), lighten(P.crab, 0.12), 'y'), null, 'glow')], null, 'crab');
  for (const s of [-1, 1]) {
    g.add(part(sph(0.04, 6, 4), lighten(P.crab, 0.1), 'glow', { p: [s * 0.125, 0.035, 0.005], s: [1.2, 0.8, 0.3] })); // claw
    g.add(part(cone(0.016, 0.05, 4), P.duckShine, 'glow', { p: [s * 0.15, 0.075, 0.005], r: [0, 0, -s * 0.5], s: [1, 1, 0.4] }));
    for (let i = 0; i < 3; i++) g.add(part(box(0.085, 0.014, 0.008), P.crabLeg, 'glow', { p: [s * (0.1 + i * 0.012), -0.035 - i * 0.012, 0], r: [0, 0, -s * (0.5 + i * 0.25)] }));
    g.add(part(sph(0.012, 5, 3), 0x1a1820, 'glow', { p: [s * 0.03, 0.058, 0.01] }));
  }
  return g;
}

// A bank of live-seafood tanks built against a wall (its back on z = 0, front toward
// +Z): two tiers of glowing water on a rosewood cabinet, `w` wide, 0.46 deep, 2.02 tall.
// Returns { bank, swimmers: [{ node, range, speed, phase, bob }] }: with `alive` the
// fish and crabs are separate nodes that drift along the bank's own X axis.
function tankBank(w, alive) {
  const d = 0.46, frame = dim(0x2c3a44, FAR - 0.1), g = group([], null, 'tankBank');
  const tiers = [[0.74, 0.5], [1.34, 0.52]]; // [bottom, height] of the crab tier and the fish tier
  g.add(part(box(w, 0.7, d), dim(P.rosewood, FAR - 0.12), 'soft', { p: [0, 0.35, d / 2] }));
  g.add(part(box(w + 0.02, 0.035, d + 0.02), dim(C.gold, FAR - 0.1), 'gloss', { p: [0, 0.7, d / 2] }));
  for (const [y0, h] of tiers) {
    g.add(part(paintGrad(box(w - 0.06, h, d - 0.04), P.waterDeep, P.water, 'y', 0.8), null, 'glow', { p: [0, y0 + h / 2, d / 2] }));
    g.add(part(box(w - 0.06, 0.06, 0.02), P.sand, 'glow', { p: [0, y0 + 0.03, d - 0.012] }));
    g.add(part(box(w, 0.06, 0.05), frame, 'soft', { p: [0, y0 + h + 0.03, d - 0.02] }));
  }
  for (const x of [-w / 2 + 0.025, 0, w / 2 - 0.025]) g.add(part(box(0.05, 1.3, 0.05), frame, 'soft', { p: [x, 1.37, d - 0.02] }));
  g.add(part(box(w, 0.1, d), frame, 'soft', { p: [0, 1.97, d / 2] }));
  g.add(part(box(w - 0.2, 0.02, 0.05), 0xe6fff8, 'glow', { p: [0, 1.915, d - 0.05] })); // the lamp in the hood
  for (const [x, hh] of [[-w * 0.36, 0.26], [-w * 0.3, 0.18], [w * 0.14, 0.22]]) g.add(part(cone(0.035, hh, 4), 0x1f8f5a, 'glow', { p: [x, 1.4 + hh / 2, d - 0.008], s: [1, 1, 0.3] }));
  for (let i = 0; i < 4; i++) g.add(part(sph(0.014 + (i % 2) * 0.008, 5, 3), 0xd8fff6, 'glow', { p: [w * 0.4 + (i % 2) * 0.04, 1.42 + i * 0.1, d] }));

  const zf = d + 0.03, half = w / 4 - 0.08;
  const cast = [
    { make: () => tankFish(0.3, P.fishOrange, 0xffd9a0, false), x: -w / 4, y: 1.68, range: half - 0.12, speed: 0.5, phase: 0.4, bob: 0.03 },
    { make: () => group([tankFish(0.24, P.fishSilver, 0xf2f4f5, true), place(tankFish(0.17, P.fishSilver, 0xf2f4f5, true), { p: [-0.24, 0.1, 0] })]), x: w / 4, y: 1.58, range: half - 0.2, speed: 0.36, phase: 2.6, bob: 0.03 },
    { make: tankCrab, x: w / 4, y: 0.87, range: half - 0.1, speed: 0.16, phase: 1.2, bob: 0 },
    { make: tankCrab, x: -w / 4, y: 0.88, range: half - 0.1, speed: 0.11, phase: 4.0, bob: 0 },
  ];
  const swimmers = [];
  for (const c of cast) {
    const node = place(c.make(), { p: [c.x, c.y, zf] });
    g.add(alive ? dynamic(node, 'swimmer') : node);
    if (alive) swimmers.push({ node, range: c.range, speed: c.speed, phase: c.phase, bob: c.bob, turns: c.bob > 0 });
  }
  return { bank: g, swimmers };
}

/* ----------------------------------------------------------- roast window */

// A roast duck hanging by its neck from a hook at the origin: 0.3 wide, 0.56 long.
function roastDuck() {
  const D0 = dim(P.duckDark, FAR - 0.2), D1 = dim(P.duck, FAR - 0.2), D2 = dim(P.duckShine, FAR - 0.2);
  const body = lathe([[0, -0.56, D0], [0.08, -0.535, D0], [0.13, -0.46, D1], [0.14, -0.38, D2], [0.115, -0.29, D1], [0.06, -0.22, D1], [0.032, -0.17, D0]], 10);
  body.scale(1, 1, 0.72);
  const g = group([part(body, null, 'gloss')], null, 'roastDuck');
  g.add(part(sweep([[0, -0.18, 0], [0.02, -0.12, 0.01], [0.012, -0.06, 0.012]], { rx: (t) => lerp(0.032, 0.022, t), radial: 6, tubular: 5 }), D1, 'gloss'));
  g.add(part(sph(0.036, 8, 5), D1, 'gloss', { p: [0.022, -0.045, 0.015], s: [1.25, 0.95, 1] }));
  g.add(part(cone(0.016, 0.06, 5), dim(P.runner, FAR - 0.2), 'gloss', { p: [0.072, -0.052, 0.015], r: [0, 0, -Math.PI / 2 - 0.2], s: [1, 1, 0.6] })); // bill
  for (const s of [-1, 1]) {
    g.add(part(sph(0.07, 7, 5), D0, 'gloss', { p: [s * 0.125, -0.36, 0.01], s: [0.4, 1.25, 0.7], r: [0, 0, s * 0.15] })); // folded wing
    g.add(part(capsule(0.024, 0.05, 3, 6), D0, 'gloss', { p: [s * 0.06, -0.565, 0], r: [0, 0, s * 0.35] })); // drumstick end
  }
  g.add(part(torus(0.02, 0.005, 4, 8, Math.PI), dim(C.steel, FAR - 0.2), 'gloss', { p: [0, -0.02, 0] }));
  return g;
}

// A strip of char siew on its hook, hanging from the origin, 0.4 long: red roast, charred
// at the edges, under a honey glaze.
function charSiewStrip(seed) {
  const meat = new THREE.Color(dim(P.charSiew, FAR - 0.2)), burnt = new THREE.Color(dim(P.char, FAR - 0.2)), c = new THREE.Color();
  const geo = blob(0.05, { amp: 0.22, freq: 2.4, seed, ws: 8, hs: 8 });
  geo.scale(0.95, 3.5, 0.6);
  paintFn(geo, (x, y) => c.copy(meat).lerp(burnt, Math.min(1, Math.pow(Math.abs(x) / 0.045, 3) * 0.9 + Math.pow(Math.abs(y) / 0.18, 4) * 0.8)));
  return group([
    part(geo, null, 'gloss', { p: [0, -0.23, 0] }),
    part(cyl(0.004, 0.004, 0.07, 4), dim(C.steel, FAR - 0.2), 'gloss', { p: [0, -0.03, 0] }),
  ], null, 'charSiew');
}

// The roast-meat window (烧腊档) built against a wall (back on z = 0, front toward +Z):
// a warmly lit case over a lacquer counter, ducks and char siew hanging from its rail.
// `w` wide, 0.46 deep, 2.16 tall.
function roastWindow(w) {
  const d = 0.46, g = group([], null, 'roastWindow'), gold = dim(C.gold, FAR - 0.1), y0 = 0.92, y1 = 2.0;
  g.add(part(box(w, y0, d), dim(P.lacquer, FAR - 0.06), 'gloss', { p: [0, y0 / 2, d / 2] }));
  g.add(part(box(w - 0.16, y0 - 0.3, 0.02), dim(P.lacquerDeep, FAR), 'gloss', { p: [0, y0 / 2, d + 0.004] }));
  g.add(part(box(w + 0.04, 0.05, d + 0.04), dim(C.steel, FAR - 0.1), 'gloss', { p: [0, y0, d / 2] }));
  // the lit case: glowing back and floor, gilt posts, a lacquer header with a heat lamp
  g.add(part(paintGrad(box(w - 0.1, y1 - y0, 0.04), P.roastLightDeep, P.roastLight, 'y', 0.7), null, 'glow', { p: [0, (y0 + y1) / 2, 0.06] }));
  g.add(part(quad(w - 0.1, d - 0.1), P.roastLightDeep, 'glow', { p: [0, y0 + 0.03, d / 2] }));
  for (const s of [-1, 1]) g.add(part(box(0.07, y1 - y0, 0.07), gold, 'gloss', { p: [s * (w / 2 - 0.035), (y0 + y1) / 2, d - 0.035] }));
  g.add(part(box(w + 0.04, 0.18, d + 0.04), dim(P.lacquer, FAR - 0.06), 'gloss', { p: [0, y1 + 0.09, d / 2] }));
  g.add(part(box(w, 0.03, 0.03), gold, 'gloss', { p: [0, y1 + 0.02, d + 0.025] }));
  g.add(part(box(w - 0.3, 0.02, 0.06), P.roastLight, 'glow', { p: [0, y1 - 0.012, d - 0.12] }));
  const railY = y1 - 0.1, railZ = d - 0.1;
  g.add(part(cyl(0.012, 0.012, w - 0.1, 5), dim(C.steel, FAR - 0.2), 'gloss', { p: [0, railY, railZ], r: [0, 0, Math.PI / 2] }));
  // left to right: duck, three strips of char siew, duck, two strips, duck
  const pitch = (w - 0.3) / 4;
  [-2, 0, 2].forEach((k, i) => g.add(place(roastDuck(), { p: [k * pitch, railY, railZ], r: [0, [0.3, -0.2, 0.15][i], 0] })));
  [[-1.3, 3], [-1, 5], [-0.7, 8], [0.85, 4], [1.15, 6]].forEach(([k, seed]) => g.add(place(charSiewStrip(seed), { p: [k * pitch, railY, railZ + (seed % 2 ? 0.02 : -0.02)], r: [0, seed * 0.4, 0] })));
  // chopping block and cleaver on the counter
  g.add(part(cyl(0.16, 0.16, 0.07, 12), dim(C.woodLight, FAR - 0.14), 'soft', { p: [w * 0.22, y0 + 0.06, d - 0.2] }));
  g.add(part(box(0.2, 0.012, 0.09), dim(C.steel, FAR - 0.24), 'gloss', { p: [w * 0.22, y0 + 0.102, d - 0.2], r: [0, 0.5, 0] }));
  return g;
}

/* ----------------------------------------------------- pictures and plaque */

// One of the three framed pictures of where the 头家 started: gilt frame, a few colour
// blocks. In the XY plane facing +Z, centred on the origin, 0.5 wide and 0.4 tall.
// kind: 'cart' (stage 1), 'kopitiam' (stage 2) or 'daichow' (stage 3).
function memoryPicture(kind) {
  const w = 0.5, h = 0.4, g = group([part(box(w, h, 0.03), dim(C.gold, FAR - 0.14), 'gloss')], null, 'picture-' + kind);
  const block = (bw, bh, x, y, color, lift = 1) => g.add(part(box(bw, bh, 0.006), dim(color, FAR - 0.2), 'matte', { p: [x, y, 0.014 + lift * 0.003] }));
  const iw = w - 0.07, ih = h - 0.07;
  if (kind === 'cart') { // the red-and-white striped wok cart under a night sky
    block(iw, ih, 0, 0, P.nightSky, 0);
    block(iw, 0.07, 0, -ih / 2 + 0.035, C.asphalt);
    for (let i = 0; i < 5; i++) block(0.064, 0.09, (i - 2) * 0.064, 0.07, i % 2 ? C.canvasWhite : C.canvasRed);
    block(0.26, 0.09, 0, -0.075, P.cart);
    block(0.18, 0.045, 0, 0.14, P.cartSign);
    for (const s of [-1, 1]) block(0.014, 0.12, s * 0.14, 0, C.wood);
  } else if (kind === 'kopitiam') { // the green shopfront of the coffee shop in the morning
    block(iw, ih, 0, 0, P.morningSky, 0);
    block(iw - 0.06, 0.25, 0, -0.04, P.shopCream);
    block(iw - 0.06, 0.065, 0, 0.065, P.shopGreen);
    block(0.16, 0.03, 0, 0.065, C.gold, 2);
    for (const s of [-1, 1]) block(0.07, 0.15, s * 0.13, -0.075, P.shopGreen);
    block(0.1, 0.15, 0, -0.075, C.woodDark);
    block(iw, 0.03, 0, -ih / 2 + 0.015, C.tile);
  } else if (kind === 'daichow') { // the zinc-roofed 一锅端大炒 with its lightbox sign
    block(iw, ih, 0, 0, P.nightSky, 0);
    block(iw, 0.08, 0, -ih / 2 + 0.04, C.asphalt);
    block(0.34, 0.075, 0, 0.03, P.zinc);
    block(0.35, 0.02, 0, -0.012, C.lanternRed, 2);
    block(0.22, 0.055, 0, 0.105, P.lightbox);
    for (const s of [-1, 1]) block(0.014, 0.13, s * 0.15, -0.07, C.steel);
    block(0.13, 0.07, 0, -0.1, C.lanternRed);
  } else {
    throw new Error(`resto: no picture "${kind}"`);
  }
  return g;
}

/* ------------------------------------------------------- dining furniture */

// Banquet chair in a red cover with a gold sash, 0.98 high, seat toward +Z. `lite`: a
// square-edged back for the tables only wide screens show.
function banquetChair(lite) {
  const red = dim(P.chair, MID + 0.14), gold = dim(P.runner, MID + 0.1);
  return group([
    part(box(0.4, 0.46, 0.4), red, 'matte', { p: [0, 0.23, 0] }),
    part(lite ? box(0.4, 0.58, 0.08) : rbox(0.4, 0.58, 0.08, 0.03, 1), red, 'matte', { p: [0, 0.71, -0.17], r: [-0.08, 0, 0] }),
    part(box(0.42, 0.08, 0.1), gold, 'soft', { p: [0, 0.74, -0.172], r: [-0.08, 0, 0] }),
    part(box(0.17, 0.13, 0.04), gold, 'soft', { p: [0, 0.74, -0.235], r: [-0.08, 0, 0] }), // the bow at the back
  ], null, 'chair');
}

// What turns on a table's lazy Susan (origin at the centre of the glass): a white tea
// pot with a gilt lid and a ring of small dishes.
function susanDishes(R) {
  const W = dim(C.ceramic, MID * 0.5), G = dim(C.gold, MID * 0.5);
  const items = [
    part(lathe([[0, 0, W], [0.06, 0, W], [0.1, 0.05, W], [0.1, 0.05, G], [0.102, 0.07, G], [0.102, 0.07, W], [0.085, 0.12, W], [0.05, 0.135, W], [0.05, 0.135, G], [0.02, 0.165, G], [0, 0.17, G]], 10), null, 'gloss'),
    part(cone(0.028, 0.13, 5), W, 'gloss', { p: [0.125, 0.085, 0], r: [0, 0, -1.0] }),
    part(torus(0.045, 0.012, 4, 8, Math.PI), W, 'gloss', { p: [-0.095, 0.075, 0], r: [0, 0, Math.PI / 2] }),
  ];
  // cooked crab, roast duck, greens, butter prawns, char siew: one bite of each station
  [0xe8502a, P.duck, 0x7cb342, 0xf3c64e, P.charSiew].forEach((food, i) => {
    const a = (i / 5) * TAU + 0.6, x = Math.cos(a) * 0.25, z = Math.sin(a) * 0.25;
    items.push(part(lathe([[0, 0], [0.05, 0], [0.085, 0.02], [0.08, 0.026], [0, 0.012]], 8), W, 'gloss', { p: [x, 0, z] }));
    items.push(part(blob(0.05, { squash: 0.55, seed: Math.floor(R() * 90) + 1, ws: 6, hs: 4 }), dim(food, MID * 0.5), 'gloss', { p: [x, 0.03, z] }));
  });
  return items;
}

// Big round banquet table: white cloth to the floor in soft folds, a gold runner across
// it, a glass lazy Susan, a gilt charger and a red napkin at every place, chairs in red
// covers. Origin on the floor under its centre; the top is at y = 0.76, radius 0.64.
function banquetTable(spec, R) {
  const r = 0.64, topY = 0.76, hem = 0.05, g = group([], null, 'table');
  const cloth = lathe([[r + 0.07, hem], [r + 0.062, hem + 0.08], [r + 0.036, topY - 0.2], [r + 0.008, topY - 0.03], [r - 0.02, topY], [0, topY]], 27); // three segments to each of the nine folds
  const pos = cloth.attributes.position, white = new THREE.Color(dim(P.cloth, MID * 0.6)), fold = new THREE.Color(dim(P.clothFold, MID)), c = new THREE.Color();
  const drop = (y) => Math.max(0, (topY - 0.03 - y) / (topY - hem));
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + Math.sin(Math.atan2(pos.getZ(i), pos.getX(i)) * 9) * 0.045 * drop(pos.getY(i));
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i), pos.getZ(i) * k);
  }
  cloth.computeVertexNormals();
  paintFn(cloth, (x, y, z) => c.copy(white).lerp(fold, (0.5 - Math.sin(Math.atan2(z, x) * 9) * 0.5) * drop(y)));
  g.add(part(cloth, null, 'matte'));

  // the runner lies across the top and hangs down the cloth on two sides
  const gold = dim(P.runner, MID), runner = group([], { r: [0, spec.turn, 0] });
  runner.add(part(box(0.32, 0.006, r * 2 - 0.02), gold, 'soft', { p: [0, topY + 0.004, 0] }));
  for (const s of [-1, 1]) runner.add(part(box(0.32, 0.4, 0.012), gold, 'soft', { p: [0, topY - 0.2, s * (r + 0.022)], r: [s * 0.07, 0, 0] }));
  g.add(runner);

  // glass is opaque in this art style: a pale glossy disc, lighter on one side as its highlight
  const glassLo = dim(darken(P.glass, 0.2), MID), glassHi = dim(lighten(P.glass, 0.5), MID * 0.5), turn = R() * TAU;
  const susan = paintGrad(lathe([[0.1, 0], [0.37, 0.022], [0.38, 0.03], [0.37, 0.038], [0, 0.038]], 18), glassLo, glassHi, 'x');
  g.add(part(susan, null, 'gloss', { p: [0, topY, 0], r: [0, turn, 0] }));
  if (spec.lite) g.add(part(sph(0.13, 8, 6), dim(P.flowerPink, MID), 'soft', { p: [0, topY + 0.13, 0], s: [1, 0.8, 1] })); // just a posy
  else g.add(group(susanDishes(R), { p: [0, topY + 0.038, 0], r: [0, turn, 0] }));

  const places = spec.lite ? 0 : 10, charger = dim(C.gold, MID * 0.5), napkin = dim(C.lanternRed, MID * 0.5);
  for (let i = 0; i < places; i++) {
    const a = (i / places) * TAU + spec.turn + 0.3, x = Math.cos(a) * (r - 0.14), z = Math.sin(a) * (r - 0.14);
    g.add(part(disc(0.09, 8), charger, 'gloss', { p: [x, topY + 0.004, z] }));
    g.add(part(cone(0.05, 0.11, 4), napkin, 'matte', { p: [x, topY + 0.058, z] }));
  }
  for (const a of spec.seats) {
    const d = lerp(0.98, 1.05, R());
    g.add(place(banquetChair(spec.lite), { p: [Math.cos(a) * d, 0, Math.sin(a) * d], r: [0, Math.atan2(-Math.cos(a), -Math.sin(a)) + (R() - 0.5) * 0.3, 0] }));
  }
  return g;
}

/* --------------------------------------------------------------- overhead */

// Big red palace lantern hanging from its top (origin), 0.62 across and 1.0 tall with its
// gold tassels. All 'glow': it is its own light.
function hallLantern() {
  const r = 0.31, ry = 0.25, cy = -0.36, seg = 12, rings = 8, profile = [];
  for (let i = 0; i <= rings; i++) {
    const a = lerp(-1.25, 1.25, i / rings); // stop short of the poles: the caps close them
    profile.push([Math.cos(a) * r, cy + Math.sin(a) * ry]);
  }
  const body = lathe(profile, seg);
  const hot = new THREE.Color(P.lanternLit), deep = new THREE.Color(P.lanternDeep), rib = new THREE.Color(P.lanternGold), c = new THREE.Color();
  paintFn(body, (x, y, z) => {
    const k = Math.abs(y - cy) / ry; // 0 at the equator, 1 at the poles
    c.copy(hot).lerp(deep, Math.min(1, k * 1.25));
    return Math.round((Math.atan2(z, x) / TAU) * seg) % 3 === 0 ? c.lerp(rib, 0.5) : c; // every third column is a gilt rib
  });
  const capR = Math.cos(1.25) * r + 0.02, gold = P.lanternGold, g = group([part(body, null, 'glow')], null, 'lantern');
  for (const s of [-1, 1]) g.add(part(cyl(capR * (s > 0 ? 0.8 : 1), capR * (s > 0 ? 1 : 0.8), 0.06, 10), gold, 'glow', { p: [0, cy + s * (ry * 0.95 + 0.02), 0] }));
  g.add(part(cyl(0.006, 0.006, 0.08, 4), 0x1a1214, 'glow', { p: [0, -0.04, 0] }));
  const tasselY = cy - ry - 0.05;
  g.add(part(sph(0.035, 6, 4), gold, 'glow', { p: [0, tasselY - 0.02, 0] }));
  g.add(part(cyl(0.022, 0.05, 0.3, 6), darken(gold, 0.12), 'glow', { p: [0, tasselY - 0.19, 0] }));
  for (let i = 0; i < 6; i++) { // short tassels around the lower cap
    const a = (i / 6) * TAU;
    g.add(part(cyl(0.008, 0.014, 0.13, 4), darken(gold, 0.12), 'glow', { p: [Math.cos(a) * capR * 0.85, tasselY - 0.03, Math.sin(a) * capR * 0.85] }));
  }
  return g;
}

// The grand crystal chandelier hanging from its crown (origin): 1.34 across, 0.98 tall.
// All 'glow'.
function chandelier() {
  const gold = darken(P.lanternGold, 0.15), g = group([], null, 'chandelier'), seg = 20;
  const strands = (geo, lo, hi) => { // every other column of a crystal curtain is a shade warmer
    const a = new THREE.Color(lo), b = new THREE.Color(hi);
    return paintFn(geo, (x, y, z) => (Math.round((Math.atan2(z, x) / TAU) * seg) % 2 ? a : b));
  };
  g.add(part(cyl(0.1, 0.14, 0.12, 8), gold, 'glow', { p: [0, -0.06, 0] }));
  g.add(part(strands(lathe([[0.67, -0.52], [0.52, -0.4], [0.36, -0.3], [0.14, -0.12]], seg), P.crystalWarm, P.crystal), null, 'glow'));
  g.add(part(strands(lathe([[0.02, -0.98], [0.16, -0.94], [0.4, -0.84], [0.58, -0.68], [0.67, -0.52]], seg), P.crystal, P.crystalWarm), null, 'glow'));
  g.add(part(torus(0.67, 0.03, 4, seg), gold, 'glow', { p: [0, -0.52, 0], r: [Math.PI / 2, 0, 0] }));
  g.add(part(torus(0.37, 0.024, 4, seg), gold, 'glow', { p: [0, -0.3, 0], r: [Math.PI / 2, 0, 0] }));
  for (let i = 0; i < 10; i++) { // candle lamps around the big ring
    const a = (i / 10) * TAU;
    g.add(part(cyl(0.02, 0.02, 0.09, 5), P.crystal, 'glow', { p: [Math.cos(a) * 0.7, -0.45, Math.sin(a) * 0.7] }));
    g.add(part(sph(0.04, 5, 3), 0xfffbe8, 'glow', { p: [Math.cos(a) * 0.7, -0.38, Math.sin(a) * 0.7], s: [0.8, 1.3, 0.8] }));
  }
  g.add(part(sph(0.07, 8, 5), 0xfffbe8, 'glow', { p: [0, -0.99, 0], s: [1, 1.3, 1] }));
  return g;
}

// A string of small warm bulbs sagging from a to b ([x, y, z] each), n bulbs along it.
function fairyLights(a, b, sag, n) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = group([], null, 'fairyLights'), p = new THREE.Vector3();
  const at = (s) => p.lerpVectors(A, B, s).setY(p.y - sag * 4 * s * (1 - s)).toArray();
  const wire = [];
  for (let i = 0; i <= 6; i++) wire.push(at(i / 6));
  g.add(part(sweep(wire, { rx: 0.008, radial: 3, tubular: 12, caps: false }), 0x1a1214, 'glow'));
  for (let i = 0; i < n; i++) g.add(part(sph(0.04, 5, 3), P.bulbWarm, 'glow', { p: at((i + 0.5) / n) }));
  return g;
}

/* ------------------------------------------------------------------- hall */

// The whole backdrop as ONE object. Origin = world origin, floor at y = 0, covering
// x -9..9 and z -9..3.5 (see the layout constants above).
//   seed: small variations only (chair angles, what turns on the tables, the flowers);
//         the layout is fixed.
//   calm: 0..1, extra pull of every lit surface toward a dark, greyer dusk tone. Raise it
//         if the hall competes with the pass in front of it.
// userData.update(t, dt): the lanterns sway, fish and crabs drift in the tanks, the
// chandelier twinkles slowly.
// Only the tables and chairs cast shadows.
export function restoHall({ seed = 1, calm = 0.25 } = {}) {
  const R = rng(seed), root = group([], null, 'restoHall');
  const back = group([], null, 'backdrop'), dining = group([], null, 'dining');

  // fake light pools and contact shadows painted into the carpet
  const lights = [
    [0, -4.3, 3.4, P.crystalWarm, 0.55], [-3.4, -3.3, 2.6, P.lanternLit, 0.3], [3.4, -3.3, 2.6, P.lanternLit, 0.3],
    [-2.5, -4.9, 1.7, P.water, 0.9], [2.5, -4.9, 1.7, P.roastLight, 0.7],
  ];
  const shades = TABLES.map(({ at }) => [at[0], at[1], 1.25, 0.45]);
  back.add(hallFloor(floorLighting(lights, shades)));

  // the far end: the stage in its alcove, the tank wall on the left wing, the roast
  // window on the right one, flat walls beyond for wide screens
  back.add(weddingStage(R));
  const { bank, swimmers } = tankBank(WING_LEN - 0.2, true);
  const pictures = ['cart', 'kopitiam', 'daichow'].map((kind, i) => place(memoryPicture(kind), { p: [(1 - i) * 0.56, 2.52, 0.03] }));
  back.add(onWing(-1, [hallWall(WING_LEN), cove(WING_LEN), bank, ...pictures]));
  const wish = label('生 意 兴 隆', 0.26, { color: P.signGold, bg: '#8f1a18', radius: 0.12, padX: 0.3, padY: 0.16 });
  back.add(onWing(1, [
    hallWall(WING_LEN), cove(WING_LEN), roastWindow(WING_LEN - 0.2),
    part(box(wish.geometry.parameters.width + 0.07, 0.4, 0.04), dim(C.gold, FAR - 0.14), 'gloss', { p: [0, 2.56, 0.02] }),
    place(wish, { p: [0, 2.56, 0.045] }),
  ]));
  back.add(place(cove(ALCOVE.halfW * 2), { p: [0, 0, ALCOVE.z] }));
  const flatLen = X1 - WING.x, flatX = (X1 + WING.x) / 2;
  for (const sx of [-1, 1]) {
    back.add(group([hallWall(flatLen, 4), cove(flatLen)], { p: [sx * flatX, 0, WING.z] }));
    back.add(group([hallWall(Z_NEAR - WING.z, 5), cove(Z_NEAR - WING.z)], { p: [sx * SIDE_WALL_X, 0, (Z_NEAR + WING.z) / 2], r: [0, -sx * Math.PI / 2, 0] }));
    back.add(place(hallColumn(WALL_H - 0.22, 0.15), { p: [sx * (WING.x + 0.1), 0, WING.z + 0.2] }));
  }
  back.add(place(tankBank(1.7, false).bank, { p: [-4.4, 0, WING.z] }));
  // right of the roast window: the round door to the kitchen, glowing
  const door = group([
    part(disc(0.95, 20), P.roastLightDeep, 'glow', { r: [Math.PI / 2, 0, 0] }),
    part(torus(0.98, 0.07, 5, 24), dim(C.gold, FAR - 0.1), 'gloss'),
  ], { p: [4.5, 1.2, WING.z + 0.03] });
  back.add(door);

  // overhead: the chandelier and the lanterns hang on long rods from a ceiling that is
  // out of every picture; fairy lights swing from the chandelier's crown to the walls
  const rod = (x, y, z) => back.add(part(cyl(0.012, 0.012, 8 - y, 4), 0x1a1214, 'glow', { p: [x, (8 + y) / 2, z] }));
  back.add(place(chandelier(), { p: CHANDELIER }));
  rod(...CHANDELIER);
  for (const [x, y, z] of [[-WING.x, WALL_H + 0.3, WING.z + 0.2], [WING.x, WALL_H + 0.3, WING.z + 0.2], [-3.9, 4.9, -2.2], [3.9, 4.9, -2.2]]) {
    back.add(fairyLights([CHANDELIER[0], CHANDELIER[1] - 0.05, CHANDELIER[2]], [x, y, z], 0.42, 11));
  }
  noShadow(back);

  // the dining floor: these are the only things that cast shadows
  for (const spec of TABLES) dining.add(place(banquetTable(spec, R), { p: [spec.at[0], 0, spec.at[1]] }));
  root.add(back, dining);

  const lanterns = LANTERNS.map(([x, y, z]) => {
    rod(x, y, z);
    return dynamic(place(hallLantern(), { p: [x, y, z] }), 'lantern');
  });
  for (const l of lanterns) root.add(l);

  // halos: [x, y, z, colour, size, opacity, twinkle]
  const wingFront = (side, y) => [side * ((ALCOVE.halfW + WING.x) / 2 - 0.3), y, (ALCOVE.z + WING.z) / 2 + 0.5];
  const halos = [
    [CHANDELIER[0], CHANDELIER[1] - 0.6, CHANDELIER[2], P.crystalWarm, 3.4, 0.32, 0],
    [CHANDELIER[0] - 0.4, CHANDELIER[1] - 0.62, CHANDELIER[2] + 0.5, 0xffffff, 0.7, 0.5, 1],
    [CHANDELIER[0] + 0.45, CHANDELIER[1] - 0.8, CHANDELIER[2] + 0.4, 0xffffff, 0.6, 0.5, 1],
    [...wingFront(-1, 1.35), P.water, 2.2, 0.3, 0],
    [...wingFront(1, 1.5), P.roastLight, 2.0, 0.26, 0],
    [LANTERNS[0][0], LANTERNS[0][1] - 0.4, LANTERNS[0][2], P.lanternLit, 1.7, 0.26, 0],
    [LANTERNS[1][0], LANTERNS[1][1] - 0.4, LANTERNS[1][2], P.lanternLit, 1.7, 0.26, 0],
  ].map(([x, y, z, color, size, opacity, twinkle], i) => {
    const sprite = glow(color, size, opacity, { p: [x, y, z] });
    root.add(sprite);
    return { sprite, opacity, twinkle, phase: i * 1.7 };
  });

  bake(root);
  calmDown(root, calm);

  // rest poses of everything that moves (bake() re-parents dynamic nodes under root)
  const X = new THREE.Vector3(1, 0, 0), turn = new THREE.Quaternion();
  const drifters = swimmers.map((s) => ({ ...s, home: s.node.position.clone(), rest: s.node.quaternion.clone(), along: X.clone().applyQuaternion(s.node.quaternion) }));
  root.userData.update = (t) => {
    lanterns.forEach((l, i) => {
      l.rotation.z = Math.sin(t * (0.7 + i * 0.05) + i * 1.9) * 0.035;
      l.rotation.x = Math.sin(t * 0.55 + i * 1.3) * 0.025;
    });
    for (const s of drifters) {
      // to and fro along the glass; a fish swings round at each end, a crab just sidles back
      const a = t * s.speed + s.phase;
      s.node.position.copy(s.home).addScaledVector(s.along, Math.sin(a) * s.range);
      s.node.position.y += Math.sin(a * 2.3 + s.phase) * s.bob;
      if (s.turns) s.node.quaternion.copy(s.rest).multiply(turn.setFromAxisAngle(UP, (1 - Math.tanh(Math.cos(a) * 3.5)) * Math.PI / 2));
    }
    for (const h of halos) {
      // slow breathing; the two sparkles on the crystal take turns to flare
      const k = h.twinkle ? 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.9 + h.phase * 1.85), 3) : 0.93 + 0.07 * Math.sin(t * 1.3 + h.phase);
      h.sprite.material.opacity = h.opacity * k;
    }
  };
  root.userData.update(0, 0);
  return root;
}

/* -------------------------------------------------------------------- dev */

// Dev only: the worktop under the things that will stand on it (steel tray, black wok,
// a dark roasting trough with glowing coals, a bamboo steamer, a white-and-gold platter
// and the food colours of the shared sheet), to check that each of them reads against it.
export function _devWorktop() {
  const Y = D.counterY, g = group([restoCounter()], null, 'devWorktop');
  const put = (o, x, z) => g.add(place(o, { p: [x, Y, z] }));
  const xs = stationLayout(['wok', 'roaster', 'steamer', 'platter']);
  put(wok(), xs[0], D.wokZ);
  for (const x of trayColumns(6).slice(0, 2)) put(tray({ w: trayWidth(6) }), x, D.trayZ[0]);
  const W = C.ceramic, G = C.gold;
  const samples = group([
    part(rbox(0.5, 0.13, 0.5, 0.03, 1), 0x2b282e, 'iron', { p: [xs[1], Y + 0.065, D.wokZ] }),
    part(rbox(0.42, 0.02, 0.42, 0.008, 1), 0xff7a22, 'glow', { p: [xs[1], Y + 0.125, D.wokZ] }),
    part(cyl(D.steamerR, D.steamerR, 0.16, 24), C.bamboo, 'soft', { p: [xs[2], Y + 0.08, D.wokZ] }),
    part(lathe([[0, 0, W], [0.2, 0, W], [D.platterR, 0.03, W], [D.platterR, 0.03, G], [D.platterR - 0.02, 0.034, G], [D.platterR - 0.02, 0.034, W], [0, 0.02, W]], 28), null, 'gloss', { p: [xs[3], Y + 0.06, D.wokZ] }),
    part(cyl(0.15, 0.17, 0.06, 20), 0x2e130d, 'gloss', { p: [xs[3], Y + 0.03, D.wokZ] }),
  ], null, 'samples');
  // butter, cooked crab, kam heong, roast duck, char siew, glaze, peach bun, carrot, radish, green, purple, salmon, crackers, raw crab
  [0xf7dc7a, 0xe8502a, 0x8a5a22, 0x9a4a1e, 0xa8321e, 0xe2a13a, 0xfbeee6, 0xf28c28, 0xf5f1e6, 0x7cb342, 0x7b3fa0, 0xf58a6b, 0xf2b53a, 0x5d6b5a].forEach((hex, i) => {
    samples.add(part(blob(0.08, { squash: 0.6, seed: i + 1 }), hex, 'gloss', { p: [-0.32 + (i % 7) * 0.26, Y + 0.045, D.trayZ[Math.floor(i / 7)]] }));
  });
  g.add(bake(samples));
  return g;
}

// Dev only: the five counter-top props in a row.
export function _devProps() {
  const row = [serviceBell(), orchidPot(), menuStand(), napkinStack(), teaCups()];
  row.forEach((o, i) => { o.position.x = (i - 2) * 0.42; });
  return group(row, null, 'dev-props');
}

// Dev only: hall + counter + frame + props with plain stand-ins for the customers, the
// four cooking stations and the twelve trays, to judge the set from the game cameras.
export function _devResto(opts) {
  const Y = D.counterY, g = group([], null, 'devResto');
  const hall = restoHall(opts), frame = restoFrame();
  g.add(hall, restoCounter(), frame);
  const put = (o, x, y, z, ry = 0) => { g.add(place(o, { p: [x, y, z], r: [0, ry, 0] })); return o; };

  const standIns = group([], null, 'stand-ins');
  D.customerX.forEach((x, i) => standIns.add(part(capsule(0.3, 1.0, 6, 14), C.cloth[[2, 4, 8][i]], 'soft', { p: [x, 0.8, D.customerZ] })));
  const types = ['wok', 'roaster', 'steamer', 'platter'], look = { wok: C.iron, roaster: 0x2b282e, steamer: C.bamboo, platter: C.ceramic };
  stationLayout(types).forEach((x, i) => standIns.add(part(box(STATION_WIDTH[types[i]], 0.25, D.stationD), look[types[i]], 'soft', { p: [x, Y + 0.125, D.wokZ] })));
  g.add(bake(standIns));
  for (const z of D.trayZ) for (const x of trayColumns(6)) put(tray({ w: trayWidth(6) }), x, Y, z);

  put(orchidPot(), -1.2, Y, D.passZ);
  put(napkinStack(), -0.43, Y, D.passZ);
  put(serviceBell(), 0, Y, D.passZ + 0.02);
  put(teaCups(), 0.43, Y, D.passZ);
  put(menuStand(), 1.2, Y, D.passZ);

  g.userData.update = (t, dt) => { hall.userData.update(t, dt); frame.userData.update(t, dt); };
  return g;
}

// Dev only: the hall's pieces side by side, to judge each silhouette on its own.
export function _devHallProps() {
  const R = rng(3), row = [
    banquetTable(TABLES[0], R), tankBank(1.6, false).bank, roastWindow(1.6), flowerStand(R), hallLantern(), chandelier(),
    place(memoryPicture('cart'), { p: [0, 0.3, 0] }), place(memoryPicture('kopitiam'), { p: [0, 0.3, 0] }), place(memoryPicture('daichow'), { p: [0, 0.3, 0] }),
  ];
  const xs = [-5.2, -3.0, -1.1, 0.3, 1.2, 2.5, 3.7, 4.3, 4.9];
  row.forEach((o, i) => { o.position.x += xs[i]; if (i === 4 || i === 5) o.position.y = 1.1; });
  return bake(group(row, null, 'dev-hall-props'));
}
