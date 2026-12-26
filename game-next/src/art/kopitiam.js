// Stage 2 set: the shop as an old Malaysian Chinese coffee shop (kopitiam) in the morning.
// The built-in stall counter of the food corner, the timber canopy above it, the dining
// hall behind the customers and the small props that dress the counter top.
//
// Everything is modelled for the cook's-side cameras (from +Z, above; always a portrait
// column about 2.2 wide at the far wall): the worktop stays calm so food pops, the
// canopy's top is the quiet backdrop for the order slips, and the hall keeps everything
// that says "kopitiam" inside that narrow corridor while staying softer than the counter.
import {
  THREE, C, TAU, rng, lerp, clamp, part, group, place, bake, dynamic, label, glow,
  box, rbox, cyl, cone, sph, capsule, torus, disc, quad, lathe, sweep, slab, blob, paintGrad, mix, darken, lighten,
} from './kit.js';
import { D, stationColumns, trayColumns } from './dims.js';
import { tray } from './cookware.js';

// Colours the shared palette does not have.
const P = {
  // sea-green worktop: a cool mid-tone, so white cups, steel trays and warm food all stand out
  worktop: 0x487f72,
  jade: 0x2f9b7a, jadeDeep: 0x1d6f59, // kopitiam paint and tiles
  tileWhite: 0xfaf6ea, tileShade: 0xece6d6, grout: 0xb9b3a4,
  inside: 0x1c3f38, // the dark of the shelf bays
  teak: 0x8a5a36, timber: 0x4a2c1c, // dark turned wood, lintels, beams
  alu: 0xe3e7ea, // aluminium kettle (same as the stations' pots)
  jute: 0xb99560, coal: 0x2c2931, coalShine: 0x55505c,
  deck: 0x6a4226, deckAlt: 0x633d22, // canopy boards: one quiet teak behind the order slips
  signBoard: 0x173d2e, signInk: '#f6c544',
  bird: 0xffd23f, glass: 0xd6efe8, biscuit: 0xe3b877, flaskRed: 0xd6362c, peony: 0xff9fb5,
  // hall
  haze: 0xfff3dc, // morning light: `calm` pulls the hall toward it, the street outside starts in it
  floorRed: 0x7a3f2a, floorCream: 0xa89878, floorJade: 0x2c6a56,
  wallCream: 0xe9dcc0, wallJade: 0x2c9a7c, marble: 0xf3f0e8, vein: 0xb3bbc2,
  bentwood: 0x6e4226, cane: 0xd2a760, blind: 0xd0a556, blindDark: 0xb98c40, tape: 0x2f7d63,
  daylight: 0xfff6d8, pavement: 0xd8cdb4, road: 0xb9b3aa,
  chalkboard: 0x23463c, chalk: '#fff6dc', mirror: 0xcfe6ea, ginger: 0xe08a3a, gingerPale: 0xf6e6cc,
  cart: 0x1fa091, cartSign: 0xffd23f, awningRed: 0xc92a20,
  pink: 0xf2a79c, mint: 0x9fd9bd, butter: 0xf4d77c, sky: 0x9cc8ea, lilac: 0xc9b3e6, roofTile: 0xb55a34,
};

// Layout of the canopy above the counter (the same footprint as stage 1's awning).
const F = {
  postX: D.counterW / 2 + 0.03, // posts stand on the worktop's customer-side corners
  z: D.counterZ0 + 0.03, // plane of the posts and the beam
  halfW: 1.53, zNear: -0.51, zFar: -1.91, // the deck
  deckY: 2.79, // its top surface
  skirt: 0.22, // fascia + fretwork hang this far below the deck top
  boards: 9,
};

/* ---------------------------------------------------------------- helpers */

// A rectangle cut into nu x nv flat-coloured cells: wall and floor tiles, louvres, blind
// slats. origin + u * du + v * dv spans it and it faces du x dv. colorAt(iu, iv, centre)
// returns a THREE.Color (it may reuse one object). gap (0..0.5) shrinks every cell so
// that whatever lies behind shows through as grout.
function tiles(origin, du, dv, nu, nv, colorAt, gap = 0) {
  const pos = [], col = [], idx = [];
  const o = new THREE.Vector3(...origin), a = new THREE.Vector3(...du), b = new THREE.Vector3(...dv);
  const p = new THREE.Vector3(), mid = new THREE.Vector3(), lo = gap / 2, hi = 1 - gap / 2;
  for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
    const n = pos.length / 3;
    for (const [u, v] of [[lo, lo], [hi, lo], [hi, hi], [lo, hi]]) {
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

// White wall tiles with jade rows: the kopitiam stall look. rows = indices of the jade
// rows; motif(iu, iv) may add more jade cells. Returns a colorAt() for tiles().
function tilePattern(R, rows, motif = () => false) {
  const white = new THREE.Color(P.tileWhite), shade = new THREE.Color(P.tileShade);
  const jade = new THREE.Color(P.jade), deep = new THREE.Color(mix(P.jade, P.jadeDeep, 0.5));
  return (iu, iv) => {
    const tone = R() < 0.3;
    return rows.includes(iv) || motif(iu, iv) ? (tone ? deep : jade) : (tone ? shade : white);
  };
}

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

/* ---------------------------------------------------- shared small models */

// The thick kopitiam cup, white with a green band (same proportions as the cup the
// drinks are served in). Each returns a painted lathe profile.
const CUP = { r: 0.06, h: 0.078, nest: 0.042 };

// n cups nested upside down on y = 0: only the banded rim of each lower cup shows.
function upturnedCups(n) {
  const W = C.ceramic, G = C.enamelGreen, gap = darken(C.ceramic, 0.4), profile = [];
  for (let i = 0; i < n; i++) {
    const y = i * CUP.nest;
    if (i > 0) profile.push([0.05, y, gap]); // shadowed step under the next rim
    profile.push([0.058, y, W], [0.06, y + 0.004, W], [0.059, y + 0.013, W], [0.059, y + 0.013, G], [0.0565, y + 0.028, G], [0.0565, y + 0.028, W]);
  }
  const top = (n - 1) * CUP.nest;
  profile.push([0.052, top + 0.052, W], [0.042, top + 0.07, W], [0.036, top + CUP.h, W], [0.03, top + CUP.h, W],
    [0.027, top + 0.073, darken(W, 0.1)], [0, top + 0.073, darken(W, 0.1)]);
  return profile;
}

// The ear of cup number i in a stack of upturned cups, bowing toward +X.
function cupEar(i) {
  return part(torus(0.021, 0.0075, 4, 7, Math.PI), C.ceramic, 'gloss', { p: [0.052, i * CUP.nest + 0.043, 0], r: [0, 0, -Math.PI / 2] });
}

/* ---------------------------------------------------------------- counter */

// Big aluminium kettle, spout toward +X. 0.35 long, 0.28 tall; origin under its centre.
function kettle() {
  const A = P.alu, shade = darken(P.alu, 0.18);
  const body = lathe([[0, 0, shade], [0.1, 0, shade], [0.125, 0.018, shade], [0.135, 0.07, A], [0.125, 0.14, A], [0.085, 0.178, A], [0.07, 0.183, A],
    [0.07, 0.19, shade], [0.05, 0.205, A], [0, 0.21, A]], 14);
  const spout = sweep([[0.1, 0.06, 0], [0.17, 0.09, 0], [0.2, 0.15, 0], [0.215, 0.19, 0]], { rx: (t) => lerp(0.032, 0.015, t), radial: 6, tubular: 6 });
  const bail = sweep([[-0.075, 0.17, 0], [-0.085, 0.235, 0], [-0.04, 0.27, 0], [0.04, 0.27, 0], [0.085, 0.235, 0], [0.075, 0.17, 0]], { rx: 0.011, radial: 5, tubular: 10 });
  return group([
    part(body, null, 'metal'),
    part(spout, A, 'metal'),
    part(bail, C.charcoal, 'soft'),
    part(sph(0.02, 8, 5), C.charcoal, 'soft', { p: [0, 0.222, 0] }),
  ], null, 'kettle');
}

// One lump of charcoal, about 0.1 long.
function charcoalLump(R) {
  return part(blob(0.05, { squash: 0.6, amp: 0.3, freq: 3, seed: Math.floor(R() * 99) + 1, ws: 6, hs: 4 }), R() < 0.3 ? P.coalShine : P.coal, 'soft', { s: [1.3, 1, 0.8] });
}

// A jute sack of charcoal with its mouth rolled open. 0.4 across, 0.3 tall; origin under its centre.
function charcoalSack(R) {
  const g = group([
    part(blob(0.19, { squash: 0.75, amp: 0.1, seed: 7, ws: 10, hs: 7 }), P.jute, 'matte', { p: [0, 0.13, 0] }),
    part(torus(0.135, 0.032, 5, 12), lighten(P.jute, 0.12), 'matte', { p: [0, 0.245, 0], r: [Math.PI / 2, 0, 0] }),
    part(cyl(0.12, 0.12, 0.02, 10), P.coal, 'matte', { p: [0, 0.245, 0] }),
  ], null, 'charcoalSack');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + R(), r = i === 0 ? 0 : 0.075;
    g.add(place(charcoalLump(R), { p: [Math.cos(a) * r, 0.27 + R() * 0.02, Math.sin(a) * r], r: [R() - 0.5, R() * TAU, R() - 0.5] }));
  }
  return g;
}

// A condensed-milk tin standing on y = 0: plain cream label with a red band, no brand.
// 0.094 across, 0.09 tall. seg = roundness.
function milkTin(seg = 16) {
  const S = C.steel, L = C.paper, B = C.lanternRed, lid = lighten(C.steel, 0.2);
  return part(lathe([
    [0, 0, S], [0.044, 0, S], [0.047, 0.003, S], [0.047, 0.01, S], [0.0455, 0.012, L], [0.0455, 0.03, L], [0.0455, 0.03, B], [0.0455, 0.062, B],
    [0.0455, 0.062, L], [0.0455, 0.078, L], [0.047, 0.08, S], [0.047, 0.088, S], [0.044, 0.09, S], [0.041, 0.085, lid], [0, 0.085, lid],
  ], seg), null, 'gloss');
}

// The built-in stall counter. Origin = stage origin: ground at y = 0, worktop top surface
// at y = D.counterY, x in ±(D.counterW / 2 + 0.06), z from D.counterZ0 to D.counterZ1.
// The worktop is one plain sea-green tone; a teak ledge (0.045 high) runs along the
// customer edge. The masonry body is tiled white and jade on its three closed sides and
// opens toward the cook in two storage bays.
export function kopitiamCounter() {
  const R = rng(21);
  const Y = D.counterY, W = D.counterW + 0.12, Z0 = D.counterZ0, Z1 = D.counterZ1;
  const depth = Z1 - Z0, zc = (Z0 + Z1) / 2;
  const bw = D.counterW, bd = depth - 0.14, zFront = zc - bd / 2, zBack = zc + bd / 2;
  const plinth = 0.12, top = Y - 0.06, bh = top - plinth, yc = plinth + bh / 2;
  const parts = [];
  const add = (geo, color, kind, t) => { parts.push(part(geo, color, kind, t)); };

  // 'soft', not 'gloss': a mirror-like top would pick up sky blobs behind the food
  add(rbox(W, 0.06, depth, 0.022, 2), P.worktop, 'soft', { p: [0, Y - 0.03, zc] });
  add(rbox(W, 0.05, 0.06, 0.02, 1), P.teak, 'soft', { p: [0, Y + 0.02, Z0 + 0.03] });

  // masonry: a solid core behind the bays, the two end walls, a recessed plinth
  const bay = 0.62; // how deep the shelves go
  add(box(bw, bh, bd - bay), P.grout, 'matte', { p: [0, yc, zFront + (bd - bay) / 2] });
  for (const sx of [-1, 1]) add(box(0.08, bh, bay), P.grout, 'matte', { p: [sx * (bw / 2 - 0.04), yc, zBack - bay / 2] });
  add(rbox(bw - 0.06, plinth, bd - 0.06, 0.02, 1), P.jadeDeep, 'soft', { p: [0, plinth / 2, zc] });

  // tiles on the three closed sides: white field, jade rows, a row of jade diamonds
  const rows = 7, pitch = bh / rows, off = 0.004;
  const diamond = (n) => (iu, iv) => iu > 0 && iu < n - 1 && Math.abs(((iu + 2) % 6) - 2.5) + Math.abs(iv - 3) <= 1.5;
  const nFront = Math.round(bw / pitch), nSide = Math.round(bd / pitch);
  add(tiles([bw / 2, plinth, zFront - off], [-bw, 0, 0], [0, bh, 0], nFront, rows, tilePattern(R, [0, 6], diamond(nFront)), 0.1), null, 'gloss');
  for (const sx of [-1, 1]) {
    add(tiles([sx * (bw / 2 + off), plinth, sx > 0 ? zBack : zFront], [0, 0, sx > 0 ? -bd : bd], [0, bh, 0], nSide, rows, tilePattern(R, [0, 6], diamond(nSide)), 0.1), null, 'gloss');
  }

  // the cook's side: tiled piers and apron framing two bays
  const apron = 0.14, pierW = [0.2, 0.14, 0.2], pierX = [-(bw - 0.2) / 2, 0, (bw - 0.2) / 2], zFace = zBack + off;
  const bayTop = top - apron;
  add(box(bw, apron, bay), P.grout, 'matte', { p: [0, top - apron / 2, zBack - bay / 2] });
  add(tiles([-bw / 2, bayTop, zFace], [bw, 0, 0], [0, apron, 0], Math.round(bw / 0.07), 2, tilePattern(R, [0]), 0.1), null, 'gloss');
  pierX.forEach((x, i) => {
    const w = pierW[i], n = Math.round(w / 0.07);
    if (i === 1) add(box(w, bayTop - plinth, bay), P.grout, 'matte', { p: [x, (bayTop + plinth) / 2, zBack - bay / 2] });
    add(tiles([x - w / 2, plinth, zFace], [w, 0, 0], [0, bayTop - plinth, 0], n, 6, tilePattern(R, [0]), 0.1), null, 'gloss');
  });
  const bayW = (bw - 0.2 * 2 - 0.14) / 2, shelfY = plinth + 0.22;
  for (const sx of [-1, 1]) {
    const x = sx * (0.07 + bayW / 2);
    add(box(bayW, bayTop - plinth, 0.02), P.inside, 'matte', { p: [x, (bayTop + plinth) / 2, zBack - bay + 0.01] });
    add(box(bayW, 0.012, bay), darken(P.inside, 0.15), 'matte', { p: [x, plinth + 0.006, zBack - bay / 2] });
    if (sx > 0) add(rbox(bayW, 0.03, bay - 0.04, 0.008, 1), P.teak, 'soft', { p: [x, shelfY, zBack - bay / 2 - 0.01] });
  }

  // stock, kept near the front edge: the menu camera looks in from above, under the
  // worktop's overhang
  const floorY = plinth + 0.012, onShelf = shelfY + 0.015;
  const put = (o, x, y, d, ry = 0) => parts.push(place(o, { p: [x, y, zBack - d], r: [0, ry, 0] }));
  // left bay, full height: the charcoal for the toast grill and the big kettle
  put(charcoalSack(R), -0.9, floorY, 0.27);
  for (const [x, d, ry] of [[-0.6, 0.1, 0.4], [-0.66, 0.2, 1.3], [-0.55, 0.19, 2.2]]) put(charcoalLump(R), x, floorY + 0.03, d, ry);
  put(kettle(), -0.33, floorY, 0.2, 0.25);
  // right bay: cups, saucers and a biscuit tin on the shelf; milk tins and a pail below
  [[0.2, 3], [0.37, 2]].forEach(([x, n]) => put(part(lathe(upturnedCups(n), 9), null, 'gloss'), x, onShelf, 0.13));
  const saucers = [[0, 0, C.ceramic], [0.05, 0, C.ceramic]];
  for (let i = 0; i < 5; i++) saucers.push([0.085, 0.012 + i * 0.012, C.ceramic], [0.1, 0.02 + i * 0.012, i % 2 ? C.ceramic : C.enamelGreen]);
  saucers.push([0.05, 0.068, C.ceramic], [0, 0.066, C.ceramic]);
  put(part(lathe(saucers, 10), null, 'gloss'), 0.62, onShelf, 0.15);
  add(rbox(0.2, 0.2, 0.2, 0.02, 1), C.ceramicBlue, 'gloss', { p: [0.93, onShelf + 0.1, zBack - 0.17] });
  add(rbox(0.21, 0.035, 0.21, 0.012, 1), C.gold, 'gloss', { p: [0.93, onShelf + 0.21, zBack - 0.17] });
  add(rbox(0.42, 0.07, 0.3, 0.015, 1), C.woodLight, 'soft', { p: [0.36, floorY + 0.035, zBack - 0.22] });
  for (const [x, d] of [[0.22, 0.2], [0.34, 0.17], [0.46, 0.21]]) put(milkTin(8), x, floorY + 0.07, d);
  const pail = lathe([[0, 0], [0.075, 0], [0.105, 0.16], [0.115, 0.164], [0.115, 0.172], [0.094, 0.172], [0.072, 0.025], [0, 0.025]], 12);
  put(part(pail, C.plasticRed, 'soft'), 0.9, floorY, 0.2);

  return bake(group(parts, null, 'kopitiamCounter'));
}

/* ------------------------------------------------------------------ frame */

// A row of n round-ended timber tongues hanging from y = 0 in the XY plane, centred on
// x = 0: the fretwork under an old shophouse eave. steps = roundness of each tongue.
function fretwork(n, w, band, tongue, color, steps = 6) {
  const outline = [[-w / 2 + 0.012, 0], [-w / 2 + 0.012, band]];
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI * (i / steps);
    outline.push([-Math.cos(a) * (w / 2 - 0.012), band + Math.sin(a) * tongue]);
  }
  outline.push([w / 2 - 0.012, band], [w / 2 - 0.012, 0]);
  const g = group([], null, 'fretwork');
  for (let i = 0; i < n; i++) {
    const geo = slab(outline, 0.016, 0, 1);
    geo.rotateX(Math.PI / 2); // slab lies flat; stand it up so the outline's +z hangs down
    g.add(part(geo, color, 'soft', { p: [(i - (n - 1) / 2) * w, 0, 0] }));
  }
  return g;
}

// Enamel pendant lamp hanging from its origin: jade outside, white inside, a bare bulb
// whose centre is `drop` below. The bulb and its halo are faked light.
function pendantLamp(drop, r = 0.125) {
  const J = P.jade, W = C.ceramic, yb = -drop + 0.012, yt = yb + 0.105;
  const shade = lathe([
    [r, yb, J], [r - 0.006, yb + 0.012, J], [0.04, yt, J], [0.03, yt + 0.035, J], [0.016, yt + 0.035, J],
    [0.016, yt + 0.01, W], [0.034, yt - 0.006, W], [r - 0.012, yb + 0.008, W], [r, yb, W],
  ], 14);
  return group([
    part(cyl(0.006, 0.006, drop - 0.15, 5), C.iron, 'matte', { p: [0, -(drop - 0.15) / 2, 0] }),
    part(shade, null, 'gloss'),
    part(sph(0.046, 10, 6), lighten(C.bulb, 0.35), 'glow', { p: [0, -drop, 0] }),
    glow(C.bulb, 0.5, 0.55, { p: [0, -drop, 0] }),
  ], null, 'lamp');
}

// Round bamboo bird cage with a canary, hanging from its origin. 0.28 across, 0.46 tall.
function birdCage() {
  const r = 0.13, top = -0.12, bottom = -0.38, bars = 10, B = C.bamboo, dark = C.woodDark;
  const g = group([
    part(sweep([[0, 0, 0], [0.025, -0.02, 0], [0, -0.05, 0], [0, top + 0.02, 0]], { rx: 0.007, radial: 4, tubular: 8 }), dark, 'soft'), // hook
    part(lathe([[0.02, top + 0.035, dark], [0.035, top + 0.02, dark], [0.02, top + 0.012, dark]], 8), null, 'soft'),
    part(lathe([[r + 0.012, bottom - 0.03, dark], [r + 0.012, bottom, dark], [r - 0.01, bottom + 0.008, B], [0, bottom + 0.008, B]], 16), null, 'soft'), // tray
    part(torus(r, 0.009, 4, 16), dark, 'soft', { p: [0, top - 0.1, 0], r: [Math.PI / 2, 0, 0] }),
  ], null, 'birdCage');
  // bars: straight up the wall, then bent over the dome to the crown
  for (let i = 0; i < bars; i++) {
    const a = (i / bars) * TAU, c = Math.cos(a), s = Math.sin(a);
    g.add(part(sweep([[c * r, bottom, s * r], [c * r, top - 0.1, s * r], [c * r * 0.8, top - 0.035, s * r * 0.8], [c * 0.02, top + 0.01, s * 0.02]], { rx: 0.0055, radial: 3, tubular: 6, caps: false }), B, 'soft'));
  }
  // the canary on its perch
  const y = bottom + 0.1;
  g.add(part(cyl(0.006, 0.006, r * 2, 4), dark, 'soft', { p: [0, y, 0], r: [0, 0, Math.PI / 2] }));
  g.add(part(sph(0.042, 10, 7), P.bird, 'soft', { p: [0, y + 0.045, 0], s: [0.9, 1, 1.15] }));
  g.add(part(sph(0.03, 10, 7), P.bird, 'soft', { p: [0, y + 0.095, 0.02] }));
  g.add(part(cone(0.011, 0.028, 6), C.melamineOrange, 'soft', { p: [0, y + 0.092, 0.052], r: [Math.PI / 2, 0, 0] }));
  g.add(part(rbox(0.03, 0.01, 0.07, 0.004, 1), darken(P.bird, 0.12), 'soft', { p: [0, y + 0.03, -0.055], r: [0.5, 0, 0] }));
  for (const sx of [-1, 1]) g.add(part(sph(0.006, 6, 4), C.charcoal, 'soft', { p: [sx * 0.017, y + 0.102, 0.043] }));
  return g;
}

// Wire basket heaped with eggs (for the half-boiled eggs), hanging from its origin on
// three wires. 0.3 across, 0.48 tall.
function eggBasket(R) {
  const r = 0.14, rim = -0.3, wire = C.steelDark;
  const g = group([
    part(torus(0.016, 0.005, 4, 8), wire, 'metal', { p: [0, -0.016, 0] }),
    part(torus(r, 0.008, 4, 18), wire, 'metal', { p: [0, rim, 0], r: [Math.PI / 2, 0, 0] }),
    part(torus(r * 0.62, 0.006, 4, 14), wire, 'metal', { p: [0, rim - 0.115, 0], r: [Math.PI / 2, 0, 0] }),
  ], null, 'eggBasket');
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    g.add(part(sweep([[0, -0.03, 0], [Math.cos(a) * r, rim, Math.sin(a) * r]], { rx: 0.004, radial: 3, tubular: 1, caps: false }), wire, 'metal'));
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU, c = Math.cos(a), s = Math.sin(a);
    g.add(part(sweep([[c * r, rim, s * r], [c * r * 0.9, rim - 0.08, s * r * 0.9], [c * r * 0.5, rim - 0.14, s * r * 0.5], [0, rim - 0.15, 0]], { rx: 0.005, radial: 3, tubular: 5, caps: false }), wire, 'metal'));
  }
  // the heap: a ring of eggs, then a few on top
  const egg = (x, y, z) => g.add(part(sph(0.047, 7, 5), R() < 0.3 ? lighten(C.eggShell, 0.25) : C.eggShell, 'soft', { p: [x, y, z], s: [1, 1.25, 1], r: [R() * 2, R() * 2, R() * 2] }));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; egg(Math.cos(a) * 0.075, rim - 0.035, Math.sin(a) * 0.075); }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4; egg(Math.cos(a) * 0.04, rim + 0.03, Math.sin(a) * 0.04); }
  return g;
}

// Everything above the counter, same origin as kopitiamCounter(). Jade timber posts
// stand on the customer-side corners; a flat board canopy reaches over the customers
// (-Z) with a fretwork skirt; the shop's signboard stands on its far edge and leans back
// to face the cameras. The canopy top is the backdrop for the order slips: plain jade
// boards inside a cream border. Nothing hangs below y = 2.05 between the posts.
// Dynamic nodes: two 'lamp', 'birdCage' (outside the left post), 'eggBasket' (outside the
// right post). userData.update(t) sways them. Casts no shadows: the canopy is lit by its
// own lamps, so the key light must not darken the customers' faces through it.
export function kopitiamFrame({ name = '一锅端茶室' } = {}) {
  const R = rng(5), g = group([], null, 'kopitiamFrame');
  const W = F.halfW * 2, len = F.zNear - F.zFar, zc = (F.zNear + F.zFar) / 2;
  const under = F.deckY - F.skirt, beamY = under - 0.035;

  // posts with a cream foot on the worktop, a beam overhanging both ends for the cage and the basket
  for (const sx of [-1, 1]) {
    g.add(part(rbox(0.09, beamY - D.counterY, 0.09, 0.02, 1), P.jade, 'soft', { p: [sx * F.postX, (beamY + D.counterY) / 2, F.z] }));
    g.add(part(rbox(0.14, 0.12, 0.14, 0.03, 1), C.cream, 'soft', { p: [sx * F.postX, D.counterY + 0.06, F.z] }));
    g.add(part(rbox(0.13, 0.05, 0.13, 0.02, 1), C.cream, 'soft', { p: [sx * F.postX, beamY - 0.06, F.z] }));
    // carved corner bracket between post and beam
    const x0 = sx * (F.postX - 0.05), bracket = sweep([[x0, beamY - 0.34, F.z], [x0 - sx * 0.06, beamY - 0.16, F.z], [x0 - sx * 0.2, beamY - 0.06, F.z], [x0 - sx * 0.3, beamY - 0.035, F.z]], { rx: 0.022, ry: 0.018, radial: 5, tubular: 8 });
    g.add(part(bracket, C.cream, 'soft'));
  }
  g.add(part(rbox(3.46, 0.07, 0.08, 0.02, 1), P.jadeDeep, 'soft', { p: [0, beamY, F.z] }));

  // deck: boards running toward the hall, one quiet jade (the order slips sit on it)
  const bw = (W - 0.1) / F.boards;
  for (let i = 0; i < F.boards; i++) {
    g.add(part(box(bw - 0.012, 0.03, len - 0.08), i % 2 ? P.deckAlt : P.deck, 'matte', { p: [(i - (F.boards - 1) / 2) * bw, F.deckY - 0.015, zc] }));
  }
  g.add(part(box(W - 0.06, 0.02, len - 0.06), darken(P.deck, 0.3), 'matte', { p: [0, F.deckY - 0.03, zc] })); // closes the grooves
  // cream border rail and fascia, jade fretwork hanging under it
  const railY = F.deckY - 0.01, fasciaH = 0.1, fasciaY = F.deckY - 0.03 - fasciaH / 2, fretY = F.deckY - 0.03 - fasciaH;
  for (const z of [F.zNear, F.zFar]) {
    const out = z === F.zNear ? 1 : -1, n = 17; // only the cook-side skirt faces the cameras
    g.add(part(rbox(W, 0.05, 0.06, 0.02, 1), C.cream, 'soft', { p: [0, railY, z - out * 0.03] }));
    g.add(part(box(W - 0.02, fasciaH, 0.03), darken(C.cream, 0.06), 'soft', { p: [0, fasciaY, z - out * 0.02] }));
    g.add(place(fretwork(n, W / n, 0.02, 0.07, P.jade, out > 0 ? 6 : 3), { p: [0, fretY, z - out * 0.012] }));
  }
  for (const sx of [-1, 1]) {
    g.add(part(rbox(0.06, 0.05, len, 0.02, 1), C.cream, 'soft', { p: [sx * (F.halfW - 0.03), railY, zc] }));
    g.add(part(box(0.03, fasciaH, len - 0.02), darken(C.cream, 0.06), 'soft', { p: [sx * (F.halfW - 0.02), fasciaY, zc] }));
    g.add(place(fretwork(8, len / 8, 0.02, 0.07, P.jade, 3), { p: [sx * (F.halfW - 0.012), fretY, zc], r: [0, Math.PI / 2, 0] }));
  }

  // signboard: the shop's 牌匾, dark lacquer with gold characters in a gold frame and the
  // red silk rosette of a newly opened business. It stands on the deck's far edge and
  // leans back to face both cameras; the text is unlit so the name reads in every style.
  const lean = 0.42, boardH = 0.4;
  const text = label([...name].join(' '), 0.29, { color: P.signInk, stroke: P.signInk, strokeW: 0.03, padX: 0.12, padY: 0.03 });
  fitWidth(text, D.counterW - 0.62);
  const boardW = text.geometry.parameters.width * text.scale.x + 0.14;
  const sign = group([
    part(rbox(boardW + 0.08, boardH, 0.045, 0.03, 2), C.gold, 'soft', { p: [0, 0, -0.008] }),
    part(rbox(boardW, boardH - 0.08, 0.045, 0.02, 1), P.signBoard, 'soft'),
    place(text, { p: [0, -0.005, 0.026] }),
  ], null, 'sign');
  const topY = boardH / 2 - 0.012, red = C.lanternRed;
  sign.add(part(sph(0.07, 12, 8), red, 'soft', { p: [0, topY, 0.04], s: [1, 1, 0.6] }));
  sign.add(part(torus(0.062, 0.026, 6, 12), darken(red, 0.12), 'soft', { p: [0, topY, 0.03] }));
  for (const sx of [-1, 1]) {
    const ex = sx * (boardW / 2 + 0.03);
    sign.add(part(sweep([[sx * 0.05, topY, 0.03], [sx * boardW * 0.27, topY - 0.035, 0.034], [ex - sx * 0.02, topY - 0.005, 0.03], [ex, topY - 0.07, 0.03], [ex - sx * 0.01, topY - 0.2, 0.034]], { rx: 0.024, ry: 0.007, radial: 5, tubular: 14 }), red, 'soft'));
  }
  g.add(place(sign, { p: [0, F.deckY + (boardH / 2) * Math.cos(lean), F.zFar + 0.1 - (boardH / 2) * Math.sin(lean)], r: [-lean, 0, 0] }));

  // lamps hang between the customer columns (their halos must not sit on an order slip);
  // the bird cage and the eggs hang from the beam ends, outside the posts
  const pivotY = beamY - 0.035;
  const hangers = [];
  for (const x of [-0.43, 0.43]) hangers.push(dynamic(place(pendantLamp(pivotY - 2.125), { p: [x, pivotY, F.z - 0.02] }), 'lamp'));
  hangers.push(dynamic(place(birdCage(), { p: [-1.63, pivotY, F.z] }), 'birdCage'));
  hangers.push(dynamic(place(eggBasket(R), { p: [1.63, pivotY, F.z] }), 'eggBasket'));
  for (const h of hangers) g.add(h);

  noShadow(g);
  bake(g);
  g.userData.update = (t) => {
    hangers.forEach((h, i) => {
      const heavy = h.name !== 'lamp';
      h.rotation.z = Math.sin(t * (heavy ? 1.0 : 1.6) + i * 1.9) * (heavy ? 0.05 : 0.035);
      h.rotation.x = Math.sin(t * 0.8 + i * 1.3) * 0.02;
    });
  };
  return g;
}

/* ------------------------------------------------------------------ props */

// Glass biscuit jar with a red screw lid, full of iced gem biscuits. 0.2 across, 0.3
// tall; origin under its centre.
export function biscuitJar() {
  const R = rng(9), G = lighten(P.glass, 0.35), fill = P.biscuit, r = 0.098;
  // glass is opaque in this art style, so the jar is painted as what shows through it:
  // biscuit colour up to the fill line with iced tops pressed against the wall, clear
  // glass at the base and the shoulder, one bright streak for the shine
  const jar = lathe([[0, 0, G], [r - 0.012, 0, G], [r, 0.012, G], [r, 0.03, G], [r, 0.03, fill], [r, 0.185, fill], [r, 0.185, G],
    [r, 0.205, G], [r - 0.004, 0.228, G], [r - 0.024, 0.243, G], [r - 0.024, 0.25, G]], 14);
  const g = group([part(jar, null, 'gloss')], null, 'biscuitJar');
  const icing = [0xff7fa6, 0xfff6e2, 0xffd447, 0x7fd6a0];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) {
    const a = ((i + (row % 2) * 0.5) / 7) * TAU + (R() - 0.5) * 0.2, y = 0.056 + row * 0.052 + (R() - 0.5) * 0.012;
    const at = { p: [Math.sin(a) * (r - 0.004), y, Math.cos(a) * (r - 0.004)], r: [0, a, 0] };
    g.add(group([
      part(cyl(0.023, 0.023, 0.006, 6), darken(fill, 0.22), 'soft', { r: [Math.PI / 2, 0, 0] }),
      part(sph(0.017, 5, 3), icing[Math.floor(R() * icing.length)], 'gloss', { p: [0, 0, 0.004], s: [1, 1, 0.6] }),
    ], at));
  }
  g.add(part(box(0.012, 0.19, 0.004), 0xffffff, 'gloss', { p: [Math.sin(0.62) * (r + 0.006), 0.115, Math.cos(0.62) * (r + 0.006)], r: [0, 0.62, 0] }));
  const lid = lathe([[r - 0.03, 0.243], [r - 0.012, 0.243], [r - 0.008, 0.25], [r - 0.008, 0.28], [r - 0.016, 0.29], [0.03, 0.292], [0.026, 0.305], [0, 0.305]], 14);
  g.add(part(lid, C.plasticRed, 'soft'));
  return bake(g);
}

// A small stack of condensed-milk tins: two side by side and an opened one on top with a
// drip down its side. 0.2 wide (x), 0.1 deep, 0.19 tall; origin under its centre.
export function milkTins() {
  const g = group([
    place(milkTin(12), { p: [-0.05, 0, 0] }),
    place(milkTin(12), { p: [0.05, 0, 0.004], r: [0, 1.2, 0] }),
    place(milkTin(12), { p: [0.004, 0.09, 0], r: [0, 0.5, 0] }),
  ], null, 'milkTins');
  // two punched holes, and the sweet milk that ran down from one of them
  for (const [x, z] of [[-0.022, 0.016], [0.022, -0.012]]) g.add(part(cyl(0.007, 0.007, 0.002, 6), C.charcoal, 'soft', { p: [0.004 + x, 0.176, z] }));
  const drip = sweep([[-0.016, 0.176, 0.02], [-0.022, 0.18, 0.04], [-0.024, 0.165, 0.049], [-0.024, 0.13, 0.05]], { rx: (t) => lerp(0.007, 0.009, t), radial: 5, tubular: 8 });
  g.add(part(drip, C.milk, 'gloss'));
  return bake(g);
}

// The old vacuum flask every kopitiam keeps hot water in: red tin body painted with
// peonies, aluminium shoulder and cup, a carrying handle on its right (+X) side. 0.2
// wide, 0.38 tall, the flowers face +Z; origin under its centre.
export function thermos() {
  const A = P.alu, shade = darken(P.alu, 0.3), red = P.flaskRed, r = 0.072;
  const body = lathe([
    [0, 0, A], [r - 0.006, 0, A], [r, 0.008, A], [r, 0.03, A], [r, 0.03, red], [r, 0.24, red], [r, 0.24, A],
    [r - 0.004, 0.262, A], [0.045, 0.292, A], [0.04, 0.3, shade], [0.05, 0.302, A], [0.05, 0.36, A], [0.044, 0.372, A], [0, 0.376, A],
  ], 16);
  const g = group([part(body, null, 'gloss')], null, 'thermos');
  const handle = sweep([[r - 0.004, 0.225, 0], [r + 0.04, 0.215, 0], [r + 0.045, 0.14, 0], [r + 0.04, 0.065, 0], [r - 0.004, 0.055, 0]], { rx: 0.012, ry: 0.007, radial: 5, tubular: 12 });
  g.add(part(handle, A, 'metal'));
  // peonies: petals around a yellow heart, leaves below; each pressed onto the round wall
  const onWall = (geo, color, a, y, s) => g.add(part(geo, color, 'gloss', { p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0], s }));
  for (const [a, y, k] of [[-0.25, 0.165, 1], [0.5, 0.1, 0.8], [2.9, 0.14, 0.9]]) {
    for (let i = 0; i < 5; i++) {
      const pa = (i / 5) * TAU + 0.3, d = 0.026 * k;
      const petalAt = a + (Math.cos(pa) * d) / r;
      onWall(sph(0.021 * k, 6, 4), i % 2 ? P.peony : lighten(P.peony, 0.35), petalAt, y + Math.sin(pa) * d, [1, 1, 0.3]);
    }
    onWall(sph(0.012 * k, 5, 3), C.egg, a, y, [1, 1, 0.5]);
    onWall(sph(0.022 * k, 5, 3), C.leaf, a + 0.5 * k, y - 0.045 * k, [1.5, 0.7, 0.25]);
    onWall(sph(0.02 * k, 5, 3), C.plasticGreen, a - 0.5 * k, y - 0.04 * k, [1.4, 0.7, 0.25]);
  }
  return bake(g);
}

// Paper order slips impaled on a steel spike with a wooden foot. 0.14 across, 0.2 tall;
// origin under its centre.
export function orderSpike() {
  const R = rng(4), paper = [C.paper, 0xffd9d2, C.paper, 0xfff0a8, C.paper];
  const g = group([
    part(lathe([[0, 0], [0.055, 0], [0.06, 0.006], [0.06, 0.016], [0.052, 0.024], [0, 0.026]], 16), C.wood, 'soft'),
    part(cyl(0.0035, 0.005, 0.165, 6), lighten(C.steel, 0.2), 'metal', { p: [0, 0.105, 0] }),
    part(cone(0.0035, 0.012, 6), lighten(C.steel, 0.2), 'metal', { p: [0, 0.193, 0] }),
  ], null, 'orderSpike');
  paper.forEach((color, i) => {
    const turn = (R() - 0.5) * 1.6, last = i === paper.length - 1;
    const slip = group([part(rbox(0.085, 0.003, 0.12, 0.001, 1), color, 'matte')], { p: [(R() - 0.5) * 0.012, 0.034 + i * 0.011, (R() - 0.5) * 0.012], r: [(R() - 0.5) * 0.2, turn, (R() - 0.5) * 0.24] });
    // the cook's scribble on the top slip
    if (last) [[0.05, -0.034], [0.062, -0.012], [0.04, 0.01]].forEach(([w, z]) => slip.add(part(box(w, 0.001, 0.007), C.plasticBlue, 'matte', { p: [(w - 0.065) / 2, 0.0022, z] })));
    g.add(slip);
  });
  return bake(g);
}

// Thick white kopitiam cups with green bands, stacked upside down in two towers (three
// cups and two) ready for the next order. 0.27 wide (x), 0.15 deep, 0.17 tall; origin
// under its centre.
export function cupStack() {
  const g = group([], null, 'cupStack');
  [[-0.068, 0, 3, 2.4], [0.068, 0.012, 2, 0.9]].forEach(([x, z, n, turn]) => {
    const tower = group([part(lathe(upturnedCups(n), 14), null, 'gloss')], { p: [x, 0, z], r: [0, turn, 0] });
    for (let i = 0; i < n; i++) tower.add(group([cupEar(i)], { r: [0, i * 0.6, 0] }));
    g.add(tower);
  });
  return bake(g);
}

/* ------------------------------------------------------------------- hall */

// Layout of the dining hall. The game only ever shows a portrait column of it (about
// |x| < 2.2 at the shop front), so the doorway, the two piers beside it and the nearest
// tables carry the picture; everything further out is there for wider screens.
const H = {
  x0: -9, x1: 9, zBack: -9, zNear: 3.5, // ground extent
  wallX: 6, top: 6.1, // side walls; height of the room (above what the menu camera shows)
  frontZ: -6, wallT: 0.3, // shop front: inner face and thickness
  dado: 1.0, lintel: 2.6, // jade below, cream above; clear height of the openings
  doorHalf: 1.0, pierW: 0.6, bayOut: 3.9, // doorway |x| < 1.0, piers to 1.6, side bays to 3.9
  tile: 0.4,
  fiveFoot: 0.75, // depth of the five-foot way outside the shop front
};
const TABLES = [[-1.6, -5.2], [1.62, -5.18], [-3.05, -3.2], [3.1, -3.45]]; // marble tables [x, z]

const smooth = (t) => t * t * (3 - 2 * t);

// 1 inside the plain patch around the stall, falling to 0 over `fade` beyond it: the
// floor pattern grows out of the quiet tone instead of starting at a hard line.
function stallQuiet(x, z, fade = 2.0) {
  return clamp(1 - Math.hypot(Math.max(0, Math.abs(x) - 1.8), Math.max(0, -2.0 - z)) / fade);
}

// Fake daylight for the floor: deep in the shop it is dim, toward the open front it
// brightens, with warm pools where the sun comes in and soft shade under the furniture.
// pools: [x, z, radius, strength]; shades the same. Returns lit(hex, x, z) -> THREE.Color
// (reused: copy it if you keep it).
function floorLight(pools, shades) {
  const out = new THREE.Color(), sun = new THREE.Color(P.daylight);
  const fall = (x, z, cx, cz, r) => { const d2 = ((x - cx) * (x - cx) + (z - cz) * (z - cz)) / (r * r); return d2 >= 1 ? 0 : (1 - d2) * (1 - d2); };
  return (hex, x, z) => {
    let k = lerp(0.72, 1.1, smooth(clamp((1.5 - z) / 7.5))), warm = 0;
    for (const [cx, cz, r, s] of pools) warm += fall(x, z, cx, cz, r) * s;
    for (const [cx, cz, r, s] of shades) k -= fall(x, z, cx, cz, r) * s;
    return out.set(hex).multiplyScalar(Math.max(0.4, k)).lerp(sun, Math.min(0.6, warm));
  };
}

function hallFloor(R, lit) {
  const g = group([], null, 'floor');
  const red = new THREE.Color(P.floorRed), cream = new THREE.Color(P.floorCream), c = new THREE.Color();
  const nx = Math.round((H.wallX * 2) / H.tile), nz = Math.ceil((H.zNear - H.frontZ) / H.tile), depth = nz * H.tile;
  // terracotta and cream checker; near the stall the cream tiles turn terracotta too
  g.add(part(tiles([-H.wallX, 0, H.frontZ], [0, 0, depth], [H.wallX * 2, 0, 0], nz, nx, (iz, ix, m) => {
    const q = stallQuiet(m.x, m.z);
    c.copy((ix + iz) % 2 ? red : cream).lerp(red, (ix + iz) % 2 ? 0 : q);
    c.offsetHSL(0, 0, (R() - 0.5) * 0.035);
    return c.copy(lit(c.getHex(), m.x, m.z));
  }), null, 'gloss'));
  // a jade diamond inlaid in every cream tile, where the pattern is at full strength
  const inlay = [], d = 0.115;
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const x = -H.wallX + (ix + 0.5) * H.tile, z = H.frontZ + (iz + 0.5) * H.tile;
    if ((ix + iz) % 2 || stallQuiet(x, z) > 0.2) continue;
    inlay.push(tiles([x - d, 0.003, z], [d, 0, d], [d, 0, -d], 1, 1, () => c.copy(lit(P.floorJade, x, z))));
  }
  for (const geo of inlay) g.add(part(geo, null, 'gloss'));
  // beyond the side walls nothing is ever seen: one plain slab each
  for (const sx of [-1, 1]) g.add(part(quad(H.x1 - H.wallX, H.zNear - H.zBack), P.floorRed, 'matte', { p: [sx * (H.x1 + H.wallX) / 2, 0, (H.zNear + H.zBack) / 2] }));
  return g;
}

// A stretch of two-tone wall facing +Z: jade dado, cream above, a dark rail between.
// Spans x0..x1 from the floor to `h`, its face at z; origin = world origin.
function wallFace(x0, x1, h, z, t = H.wallT) {
  const w = x1 - x0, xc = (x0 + x1) / 2, g = group([]);
  g.add(part(box(w, H.dado, t), P.wallJade, 'soft', { p: [xc, H.dado / 2, z - t / 2] }));
  if (h > H.dado) {
    g.add(part(box(w, h - H.dado, t), P.wallCream, 'matte', { p: [xc, (h + H.dado) / 2, z - t / 2] }));
    g.add(part(box(w, 0.06, t + 0.03), P.jadeDeep, 'soft', { p: [xc, H.dado, z - t / 2] }));
  }
  return g;
}

// Roll of bamboo blind hanging under a lintel, along x, with its two cloth tapes.
function blindRoll(w, r) {
  const g = group([part(cyl(r, r, w, 10), P.blind, 'soft', { r: [0, 0, Math.PI / 2] })]);
  for (const sx of [-1, 1]) {
    g.add(part(cyl(r + 0.008, r + 0.008, 0.07, 10), P.tape, 'soft', { p: [sx * w * 0.3, 0, 0], r: [0, 0, Math.PI / 2] }));
    g.add(part(cyl(r * 0.5, r * 0.5, 0.012, 8), P.blindDark, 'soft', { p: [sx * (w / 2 + 0.004), 0, 0], r: [0, 0, Math.PI / 2] }));
  }
  return g;
}

// One leaf of a folding timber door, 0.34 wide, hinged on its local x = 0 edge: a solid
// panel below, louvres above. Faces +Z.
function doorLeaf(h) {
  const w = 0.34, a = new THREE.Color(P.jadeDeep), b = new THREE.Color(mix(P.jadeDeep, P.jade, 0.55));
  return group([
    part(box(w, h, 0.04), darken(P.jadeDeep, 0.15), 'soft', { p: [w / 2, h / 2, 0] }),
    part(tiles([0.04, 0.1, 0.021], [w - 0.08, 0, 0], [0, h - 0.2, 0], 1, 12, (iu, iv) => (iv < 4 ? a : iv % 2 ? b : a)), null, 'soft'),
  ]);
}

// Wall clock facing +Z, radius r, showing ten past eight; origin at its centre on the wall.
function wallClock(r) {
  const g = group([
    part(cyl(r, r, 0.05, 20), P.timber, 'soft', { p: [0, 0, 0.025], r: [Math.PI / 2, 0, 0] }),
    part(cyl(r * 0.84, r * 0.84, 0.052, 20), C.paper, 'matte', { p: [0, 0, 0.027], r: [Math.PI / 2, 0, 0] }),
    part(sph(r * 0.09, 8, 5), C.lanternRed, 'soft', { p: [0, 0, 0.056] }),
  ]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, big = i % 3 === 0;
    g.add(part(box(r * (big ? 0.07 : 0.04), r * (big ? 0.18 : 0.1), 0.004), C.charcoal, 'matte', { p: [Math.sin(a) * r * 0.68, Math.cos(a) * r * 0.68, 0.054], r: [0, 0, -a] }));
  }
  const hand = (len, w, a) => g.add(group([part(box(w, len, 0.004), C.charcoal, 'matte', { p: [0, len / 2 - w, 0] })], { p: [0, 0, 0.056], r: [0, 0, -a] }));
  hand(r * 0.42, r * 0.09, (8.17 / 12) * TAU);
  hand(r * 0.62, r * 0.06, (10 / 60) * TAU);
  return g;
}

// Tear-off day calendar on its red card, facing +Z; origin at the centre of its top edge.
function dayCalendar() {
  const w = 0.3;
  return group([
    part(rbox(w, 0.46, 0.02, 0.008, 1), C.lanternRed, 'soft', { p: [0, -0.23, 0.01] }),
    part(sph(0.028, 8, 5), C.gold, 'soft', { p: [0, -0.06, 0.02], s: [1, 1, 0.4] }),
    part(rbox(w - 0.05, 0.3, 0.035, 0.006, 1), C.paper, 'matte', { p: [0, -0.28, 0.02] }),
    label('18', 0.2, { color: '#d2281e', padX: 0.04, padY: 0.02, lit: true, t: { p: [0, -0.265, 0.039] } }),
    part(box(w - 0.11, 0.022, 0.004), C.charcoal, 'matte', { p: [0, -0.395, 0.039] }),
  ], null, 'calendar');
}

// The mirror a supplier gave the shop when it opened, good wishes painted on it in red.
// Faces +Z; origin at its centre on the wall.
function wishMirror(w, h) {
  const text = label('生意兴隆', h * 0.84, { vertical: true, color: '#d2281e', stroke: '#d2281e', strokeW: 0.03, padX: 0.1, padY: 0.04 });
  return group([
    part(rbox(w + 0.07, h + 0.07, 0.04, 0.015, 1), P.timber, 'soft', { p: [0, 0, 0.02] }),
    part(paintGrad(box(w, h, 0.02), darken(P.mirror, 0.1), lighten(P.mirror, 0.3), 'y'), null, 'gloss', { p: [0, 0, 0.034] }),
    part(box(w * 0.1, h * 0.8, 0.004), lighten(P.mirror, 0.75), 'gloss', { p: [-w * 0.33, 0, 0.045], r: [0, 0, -0.12] }),
    place(fitWidth(text, w * 0.6), { p: [0.02, 0, 0.047] }),
  ], null, 'mirror');
}

// Price board facing +Z: chalkboard in a timber frame under a red header. w x h, origin
// at its centre on the wall. lines: text per row, left-aligned.
function priceBoard(w, h, lines) {
  const head = 0.13, pitch = (h - head - 0.1) / lines.length;
  const g = group([
    part(rbox(w, h, 0.04, 0.015, 1), P.teak, 'soft', { p: [0, 0, 0.02] }),
    part(box(w - 0.07, h - 0.07, 0.02), P.chalkboard, 'matte', { p: [0, 0, 0.034] }),
    part(box(w - 0.07, head, 0.022), C.lanternRed, 'soft', { p: [0, h / 2 - 0.035 - head / 2, 0.036] }),
    part(sph(0.03, 8, 5), C.gold, 'soft', { p: [0, h / 2 - 0.035 - head / 2, 0.047], s: [1, 1, 0.4] }),
  ], null, 'priceBoard');
  lines.forEach((text, i) => {
    const line = fitWidth(label(text, pitch * 0.92, { color: i % 2 ? P.chalk : '#ffd76a', padX: 0.05, padY: 0.02 }), w - 0.16);
    const lw = line.geometry.parameters.width * line.scale.x;
    g.add(place(line, { p: [-(w - 0.14) / 2 + lw / 2, h / 2 - 0.035 - head - 0.04 - pitch * (i + 0.5), 0.046] }));
  });
  return g;
}

// The shop front seen from inside (origin = world origin): the doorway with its folding
// doors and rolled blind, the two decorated piers, a windowed bay with a half-lowered
// blind on the left, the price-board wall on the right, lintel, transoms, the high wall.
function shopFront() {
  const g = group([], null, 'shopFront');
  const z = H.frontZ, T = H.wallT, L = H.lintel, pier0 = H.doorHalf, pier1 = H.doorHalf + H.pierW;
  const add = (geo, color, kind, t) => g.add(part(geo, color, kind, t));

  // high wall above the openings, lintel beam, picture rail
  add(box(H.wallX * 2, H.top - L, T), P.wallCream, 'matte', { p: [0, (H.top + L) / 2, z - T / 2] });
  add(rbox(H.wallX * 2, 0.26, T + 0.1, 0.03, 1), P.timber, 'soft', { p: [0, L + 0.13, z - T / 2] });
  add(box(H.wallX * 2, 0.07, 0.04), P.wallJade, 'soft', { p: [0, 3.86, z + 0.02] });
  // transoms: timber slats with the daylight behind them
  const slat = new THREE.Color(P.timber), day = new THREE.Color(P.daylight);
  for (const [x0, x1] of [[-H.bayOut, -pier1], [-pier0, pier0], [pier1, H.bayOut]]) {
    const w = x1 - x0 - 0.2;
    add(box(w + 0.12, 0.66, 0.05), P.timber, 'soft', { p: [(x0 + x1) / 2, 3.3, z + 0.02] });
    add(tiles([x0 + 0.1, 3.03, z + 0.047], [w, 0, 0], [0, 0.54, 0], Math.round(w / 0.07) | 1, 1, (iu) => (iu % 2 ? slat : day)), null, 'glow');
  }
  // family portraits high on the wall, the way old shops keep them
  for (const [x, tone] of [[-0.62, 0xcdb894], [0.62, 0xd9c7a0]]) {
    add(rbox(0.5, 0.62, 0.04, 0.015, 1), P.timber, 'soft', { p: [x, 4.75, z + 0.02] });
    add(box(0.4, 0.52, 0.02), tone, 'matte', { p: [x, 4.75, z + 0.036] });
    add(sph(0.1, 8, 6), darken(tone, 0.45), 'matte', { p: [x, 4.8, z + 0.04], s: [1, 1.15, 0.2] });
    add(sph(0.16, 8, 6), darken(tone, 0.5), 'matte', { p: [x, 4.56, z + 0.04], s: [1, 0.7, 0.2] });
  }

  // piers beside the doorway and at the outer ends of the bays
  for (const sx of [-1, 1]) for (const x of [(pier0 + pier1) / 2, H.bayOut + H.pierW / 2]) {
    add(rbox(H.pierW + 0.03, H.dado, T + 0.15, 0.03, 1), P.wallJade, 'soft', { p: [sx * x, H.dado / 2, z - T / 2 + 0.03] });
    add(rbox(H.pierW, L - H.dado, T + 0.12, 0.03, 1), P.wallCream, 'matte', { p: [sx * x, (L + H.dado) / 2, z - T / 2 + 0.03] });
    add(rbox(H.pierW + 0.06, 0.1, T + 0.18, 0.02, 1), P.jadeDeep, 'soft', { p: [sx * x, H.dado + 0.03, z - T / 2 + 0.03] });
    add(rbox(H.pierW + 0.08, 0.12, T + 0.2, 0.03, 1), P.wallCream, 'matte', { p: [sx * x, L - 0.06, z - T / 2 + 0.03] });
  }
  // the outer walls, the right bay wall, the left bay's half wall with its teak sill
  for (const sx of [-1, 1]) g.add(wallFace(sx > 0 ? H.bayOut + H.pierW : -H.wallX, sx > 0 ? H.wallX : -H.bayOut - H.pierW, L, z));
  g.add(wallFace(pier1, H.bayOut, L, z));
  g.add(wallFace(-H.bayOut, -pier1, H.dado, z));
  add(rbox(H.bayOut - pier1, 0.06, T + 0.1, 0.02, 1), P.teak, 'soft', { p: [-(H.bayOut + pier1) / 2, H.dado + 0.03, z - T / 2] });

  // blinds: rolled right up in the doorway, half lowered against the sun in the window bay
  g.add(place(blindRoll(H.doorHalf * 2 - 0.1, 0.085), { p: [0, L - 0.1, z - 0.1] }));
  const bayW = H.bayOut - pier1 - 0.12, bx = -(H.bayOut + pier1) / 2, hang = 0.95;
  const a = new THREE.Color(P.blind), b = new THREE.Color(P.blindDark);
  add(tiles([bx - bayW / 2, L - hang, z - 0.1], [bayW, 0, 0], [0, hang, 0], 1, 12, (iu, iv) => (iv % 2 ? a : b)), null, 'soft');
  for (const sx of [-1, 1]) add(box(0.07, hang, 0.01), P.tape, 'soft', { p: [bx + sx * bayW * 0.3, L - hang / 2, z - 0.092] });
  g.add(place(blindRoll(bayW, 0.06), { p: [bx, L - hang - 0.03, z - 0.1] }));

  // folding doors pushed aside: three leaves zig-zag out onto the five-foot way at each jamb
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
    // mirrored in x, so both stacks open away from the doorway
    g.add(place(doorLeaf(L - 0.12), { p: [sx * (H.doorHalf - 0.02 - k * 0.1), 0, z - T - 0.03 - (k % 2) * 0.3], r: [0, sx * (k % 2 ? -1.25 : 1.25), 0], s: [sx, 1, 1] }));
  }
  add(box(H.doorHalf * 2, 0.03, T + 0.06), darken(P.pavement, 0.25), 'matte', { p: [0, 0.012, z - T / 2] }); // stone threshold

  // what hangs on the walls: clock and calendar on the left pier, the mirror on the right
  // one, the price board on the wall beside it
  const pierX = (pier0 + pier1) / 2, face = z + 0.105;
  g.add(place(wallClock(0.2), { p: [-pierX, 1.92, face] }));
  g.add(place(dayCalendar(), { p: [-pierX, 1.63, face] }));
  g.add(place(wishMirror(0.36, 0.92), { p: [pierX, 1.52, face] }));
  g.add(place(priceBoard(1.3, 1.0, ['咖啡 RM2.8', '拉茶 RM3', '咖椰吐司 RM4.5']), { p: [pier1 + 0.8, 1.62, z] }));
  return g;
}

// Side walls of the hall (never inside the game's portrait column) with a second price
// board on the left one.
function sideWalls() {
  const g = group([], null, 'sideWalls'), len = H.zNear - H.frontZ + H.wallT;
  for (const sx of [-1, 1]) {
    const wall = wallFace(-len / 2, len / 2, H.top, 0);
    g.add(place(wall, { p: [sx * H.wallX, 0, (H.zNear + H.frontZ - H.wallT) / 2], r: [0, -sx * Math.PI / 2, 0] }));
  }
  g.add(place(priceBoard(1.5, 1.1, ['云吞面 RM8.5', '咖喱面 RM9.5', '生熟蛋 RM3.5']), { p: [-H.wallX, 1.9, -3.6], r: [0, Math.PI / 2, 0] }));
  return g;
}

/* ---- the street outside, seen through the shop front ---- */

// Everything out there is painted already pulled toward the morning haze.
const sunlit = (c, k = 0.32) => mix(c, P.haze, k);

// Glazed pot with a round bush; s = overall size.
function pottedPlant(R, s, glaze) {
  const g = group([part(lathe([[0, 0], [0.14, 0], [0.2, 0.16], [0.21, 0.3], [0.18, 0.34], [0.15, 0.3], [0, 0.3]], 10), sunlit(glaze, 0.15), 'gloss')], null, 'plant');
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + R() * 2;
    g.add(part(blob(lerp(0.17, 0.23, R()), { amp: 0.2, seed: Math.floor(R() * 99) + 1, ws: 8, hs: 6 }), sunlit(mix(C.leaf, C.chive, R()), 0.12), 'soft', { p: [Math.cos(a) * 0.1, 0.46 + i * 0.13, Math.sin(a) * 0.1] }));
  }
  return place(g, { s });
}

// The player's old wok cart from stage 1, parked across the five-foot way: turquoise
// body, red-and-white awning, yellow signboard. A keepsake at toy scale: 1.25 wide,
// 1.36 tall, its awning sloping toward +Z so the cameras look down on the stripes.
function oldWokCart() {
  const g = group([], null, 'oldCart'), body = P.cart; // full colour: it has to be recognised
  g.add(part(rbox(1.04, 0.36, 0.56, 0.05, 1), body, 'soft', { p: [0, 0.33, 0] }));
  g.add(part(rbox(0.86, 0.03, 0.4, 0.012, 1), sunlit(C.steel, 0.1), 'gloss', { p: [0, 0.51, 0] }));
  for (const sx of [-1, 1]) {
    g.add(part(torus(0.12, 0.04, 6, 12), C.charcoal, 'soft', { p: [sx * 0.57, 0.16, -0.08], r: [0, Math.PI / 2, 0] }));
    g.add(part(cyl(0.07, 0.07, 0.05, 10), C.cream, 'soft', { p: [sx * 0.57, 0.16, -0.08], r: [0, 0, Math.PI / 2] }));
    g.add(part(cyl(0.02, 0.02, 0.62, 6), sunlit(C.wood, 0.1), 'soft', { p: [sx * 0.48, 0.8, -0.24] }));
  }
  g.add(part(sph(0.15, 12, 6), C.iron, 'soft', { p: [0.2, 0.525, 0.02], s: [1, 0.3, 1] })); // the wok
  const n = 7, sw = 1.25 / n, len = 0.8, tilt = 0.24;
  const awning = group([], { p: [0, 1.06, 0.1], r: [tilt, 0, 0] });
  for (let i = 0; i < n; i++) awning.add(part(rbox(sw, 0.03, len, 0.012, 1), i % 2 ? C.canvasWhite : P.awningRed, 'matte', { p: [(i - (n - 1) / 2) * sw, 0, 0] }));
  g.add(awning);
  g.add(part(rbox(0.8, 0.2, 0.03, 0.012, 1), P.cartSign, 'soft', { p: [0, 1.26, -0.3], r: [-0.3, 0, 0] }));
  for (const sx of [-1, 0, 1]) g.add(part(slab([[0, -0.05], [-0.05, 0], [0, 0.05], [0.05, 0]], 0.01, 0, 1), C.lanternRed, 'soft', { p: [sx * 0.24, 1.26, -0.283], r: [Math.PI / 2 - 0.3, 0, 0] }));
  return g;
}

// A shophouse across the street, at the small scale of something far away: pastel wall,
// arcade, louvred windows upstairs. Origin: centre of its frontage on the ground, facing +Z.
function farShophouse(w, wall, shutter, upperH, R) {
  const g = group([], null, 'farShophouse'), plaster = sunlit(0xf3ead8, 0.2), body = sunlit(wall), arcade = 1.05, beam = 0.24;
  const add = (geo, color, t) => g.add(part(geo, color, 'matte', t));
  for (const sx of [-1, 1]) add(box(0.14, arcade, 0.16), plaster, { p: [sx * (w / 2 - 0.07), arcade / 2, -0.08] });
  add(box(w - 0.28, arcade, 0.04), sunlit(0x7a5a44, 0.25), { p: [0, arcade / 2, -0.4] }); // the shade of the arcade
  if (R() < 0.6) add(box(w * 0.5, arcade * 0.8, 0.04), sunlit(shutter, 0.25), { p: [(R() - 0.5) * 0.2, arcade * 0.4, -0.37] });
  add(box(w, beam + upperH, 0.18), body, { p: [0, arcade + (beam + upperH) / 2, -0.09] });
  add(box(w * 0.6, beam * 0.62, 0.03), sunlit(R() < 0.5 ? 0xa3271f : 0x1f4a35, 0.2), { p: [0, arcade + beam / 2, 0.012] });
  const a = new THREE.Color(sunlit(shutter, 0.2)), b = new THREE.Color(sunlit(lighten(shutter, 0.25), 0.2));
  for (const sx of [-1, 1]) {
    const x = sx * w * 0.22, y = arcade + beam + upperH * 0.5;
    add(box(w * 0.3, upperH * 0.62, 0.03), plaster, { p: [x, y, 0.01] });
    g.add(part(tiles([x - w * 0.12, y - upperH * 0.26, 0.028], [w * 0.24, 0, 0], [0, upperH * 0.52, 0], 1, 6, (iu, iv) => (iv % 2 ? a : b)), null, 'matte'));
  }
  add(box(w, 0.07, 0.26), plaster, { p: [0, arcade + beam + upperH, -0.07] });
  add(box(w, 0.05, 0.6), sunlit(P.roofTile, 0.25), { p: [0, arcade + beam + upperH + 0.16, -0.3], r: [0.45, 0, 0] });
  return g;
}

function streetOutside(R) {
  const g = group([], null, 'outside');
  const zIn = H.frontZ - H.wallT, zKerb = zIn - H.fiveFoot, zFar = -8.42;
  // five-foot way in small cream and jade tiles, kerb, sunlit road, the far pavement
  const cream = new THREE.Color(sunlit(P.floorCream, 0.45)), jade = new THREE.Color(sunlit(P.floorJade, 0.5));
  g.add(part(tiles([-H.wallX, 0, zKerb], [0, 0, H.fiveFoot + 0.02], [H.wallX * 2, 0, 0], 3, 48, (iu, iv) => ((iu + iv) % 2 ? jade : cream)), null, 'matte'));
  g.add(part(box(H.wallX * 2, 0.05, 0.1), sunlit(0xe9e4d8, 0.2), 'matte', { p: [0, 0.01, zKerb - 0.05] }));
  g.add(part(paintGrad(quad(H.x1 - H.x0, zKerb - 0.1 - H.zBack), sunlit(P.road, 0.5), sunlit(P.road, 0.25), 'z'), null, 'matte', { p: [0, -0.002, (zKerb - 0.1 + H.zBack) / 2] }));
  for (let x = -5.6; x < 6; x += 0.8) g.add(part(quad(0.5, 0.05), sunlit(0xf3d27a, 0.3), 'matte', { p: [x, 0.002, (zKerb + zFar) / 2 - 0.1] }));
  g.add(part(box(H.x1 - H.x0, 0.05, 0.3), sunlit(P.pavement, 0.3), 'matte', { p: [0, 0.01, zFar + 0.12] }));

  const cartAt = [0.1, 0, zKerb - 0.34];
  g.add(part(disc(0.62, 16), darken(P.road, 0.25), 'matte', { p: [cartAt[0] + 0.05, 0.003, cartAt[2] - 0.12], s: [1, 1, 0.55] })); // its shade on the road
  g.add(place(oldWokCart(), { p: cartAt, r: [0, -0.1, 0], s: 0.85 }));
  const glazes = [C.ceramicBlue, 0x8a4a2c, C.enamelGreen, C.ceramicBlue];
  [[-0.72, 1.0], [0.8, 0.8], [-2.25, 1.15], [-3.2, 0.9]].forEach(([x, s], i) => g.add(place(pottedPlant(R, s, glazes[i]), { p: [x, 0, zIn - 0.36] })));

  const houses = [[P.pink, 0x2f8f86], [P.butter, 0x3f7d4f], [P.mint, 0x6b4226], [P.sky, 0x2c4f8e], [P.lilac, 0x9a4a38], [P.butter, 0x2f8f86], [P.pink, 0x3f7d4f], [P.mint, 0x2c4f8e]];
  houses.forEach(([wall, shutter], i) => g.add(place(farShophouse(1.5, wall, shutter, lerp(0.9, 1.1, R()), R), { p: [(i - (houses.length - 1) / 2) * 1.5, 0, zFar] })));
  return g;
}

/* ---- the middle ground: tables, chairs and the cat ---- */

// Round marble-top table on a turned wooden pedestal: 0.9 across, top at y = 0.75.
function marbleTable(R) {
  const M = P.marble, edge = darken(P.marble, 0.1), wood = P.timber;
  const g = group([
    part(lathe([[0, 0.705, edge], [0.42, 0.705, edge], [0.45, 0.715, edge], [0.45, 0.738, M], [0.435, 0.75, M], [0, 0.75, M]], 22), null, 'gloss'),
    part(lathe([[0, 0.1], [0.055, 0.1], [0.075, 0.16], [0.045, 0.25], [0.062, 0.36], [0.04, 0.5], [0.06, 0.63], [0.13, 0.7], [0.15, 0.706]], 10), wood, 'soft'),
  ], null, 'table');
  for (let i = 0; i < 3; i++) { // three spreading feet
    const a = (i / 3) * TAU + 0.5, c = Math.cos(a), s = Math.sin(a);
    g.add(part(sweep([[c * 0.03, 0.16, s * 0.03], [c * 0.14, 0.13, s * 0.14], [c * 0.27, 0.05, s * 0.27], [c * 0.33, 0.02, s * 0.33]], { rx: 0.03, ry: 0.026, radial: 5, tubular: 5 }), wood, 'soft'));
  }
  for (let i = 0; i < 3; i++) { // grey veins wandering across the top
    const a = R() * TAU, o = (i - 1) * 0.2, pts = [];
    for (let k = 0; k <= 4; k++) {
      const u = lerp(-0.34, 0.34, k / 4), v = o + (R() - 0.5) * 0.12;
      if (Math.hypot(u, v) < 0.4) pts.push([Math.cos(a) * u - Math.sin(a) * v, 0.7505, Math.sin(a) * u + Math.cos(a) * v]);
    }
    if (pts.length > 2) g.add(part(sweep(pts, { rx: (t) => 0.012 * Math.sin(Math.PI * t) + 0.003, ry: 0.0012, radial: 4, tubular: 8, caps: false }), P.vein, 'gloss'));
  }
  return g;
}

// Bentwood kopitiam chair, facing +Z (its back hoop is at -Z). 0.4 across, 0.95 tall.
function bentwoodChair() {
  const W = P.bentwood, seat = 0.46;
  const g = group([
    part(lathe([[0, seat - 0.03, W], [0.17, seat - 0.03, W], [0.195, seat - 0.018, W], [0.195, seat, W], [0.175, seat + 0.008, W], [0.15, seat + 0.008, P.cane], [0, seat + 0.012, P.cane]], 14), null, 'soft'),
    // one bent rod is both back legs and the back; a smaller hoop stiffens it
    part(sweep([[-0.16, 0, -0.2], [-0.165, seat, -0.15], [-0.155, 0.8, -0.2], [0, 0.95, -0.225], [0.155, 0.8, -0.2], [0.165, seat, -0.15], [0.16, 0, -0.2]], { rx: 0.019, radial: 5, tubular: 18 }), W, 'soft'),
    part(sweep([[-0.095, seat, -0.15], [-0.095, 0.72, -0.19], [0, 0.82, -0.205], [0.095, 0.72, -0.19], [0.095, seat, -0.15]], { rx: 0.013, radial: 4, tubular: 10, caps: false }), W, 'soft'),
    part(torus(0.15, 0.011, 4, 12), W, 'soft', { p: [0, 0.2, -0.02], r: [Math.PI / 2, 0, 0] }),
  ], null, 'chair');
  for (const sx of [-1, 1]) g.add(part(cyl(0.02, 0.016, seat, 6), W, 'soft', { p: [sx * 0.15, seat / 2 - 0.015, 0.13], r: [0.07, 0, -sx * 0.06] }));
  return g;
}

// The ginger cat from the night market, curled up asleep with its chin on its paws.
// 0.32 across, head toward +X / +Z; origin under it.
function sleepingCat() {
  const fur = P.ginger, dark = darken(P.ginger, 0.2), pale = P.gingerPale;
  const g = group([
    part(sph(0.125, 12, 8), fur, 'soft', { p: [0, 0.075, 0], s: [1.2, 0.62, 1] }),
    part(sph(0.08, 10, 7), fur, 'soft', { p: [0.09, 0.098, 0.085], s: [1.05, 0.88, 1] }),
    part(sph(0.04, 8, 5), pale, 'soft', { p: [0.1, 0.072, 0.142], s: [1.1, 0.8, 0.8] }),
    part(sph(0.011, 6, 4), 0xe88a8a, 'soft', { p: [0.1, 0.086, 0.171] }),
    part(sph(0.032, 8, 5), pale, 'soft', { p: [0.02, 0.03, 0.135], s: [1.3, 0.8, 1] }), // tucked paws
    part(sweep([[-0.13, 0.04, -0.03], [-0.155, 0.035, 0.07], [-0.08, 0.03, 0.15], [-0.01, 0.03, 0.17]], { rx: (t) => lerp(0.032, 0.022, t), radial: 5, tubular: 8 }), dark, 'soft'),
  ], null, 'cat');
  for (const sx of [-1, 1]) {
    g.add(part(cone(0.034, 0.07, 6), fur, 'soft', { p: [0.09 + sx * 0.05, 0.168, 0.078], r: [0.1, 0, -sx * 0.3] }));
    g.add(part(sph(0.012, 6, 4), C.charcoal, 'soft', { p: [0.1 + sx * 0.035, 0.108, 0.158], s: [1.5, 0.35, 0.5] })); // closed eyes
  }
  for (const [x, z] of [[-0.1, 0], [-0.03, -0.01], [0.035, -0.03]]) g.add(part(sph(0.05, 6, 4), dark, 'soft', { p: [x, 0.127, z], s: [0.32, 0.5, 1.25] })); // tabby stripes
  return g;
}

// A kopitiam cup on its saucer, with coffee in it. Origin under the saucer.
function coffeeCup() {
  const W = C.ceramic, G = C.enamelGreen;
  return group([
    part(lathe([[0, 0, W], [0.05, 0, W], [0.095, 0.016, W], [0.1, 0.022, G], [0.09, 0.02, W], [0.05, 0.01, W], [0, 0.01, W]], 12), null, 'gloss'),
    part(lathe([[0, 0.01, W], [0.036, 0.01, W], [0.05, 0.03, W], [0.057, 0.055, G], [0.06, 0.072, G], [0.062, 0.086, W], [0.055, 0.084, W], [0.05, 0.074, C.coffee], [0, 0.074, C.coffee]], 12), null, 'gloss'),
    part(torus(0.022, 0.0075, 4, 8, Math.PI), W, 'gloss', { p: [0.056, 0.05, 0], r: [0, 0, -Math.PI / 2] }),
  ], null, 'cup');
}

// One table set for the morning. extras picks what lies on it; seats = chair angles
// (the first chair always stands CAT_SEAT from the centre: the cat sleeps on one).
const CAT_SEAT = 0.66;
function tableSet(R, seats, extras) {
  const g = group([marbleTable(R)], null, 'tableSet'), top = 0.75;
  for (const a of seats) {
    const d = a === seats[0] ? CAT_SEAT : lerp(0.6, 0.7, R());
    g.add(place(bentwoodChair(), { p: [Math.cos(a) * d, 0, Math.sin(a) * d], r: [0, -a - Math.PI / 2 + (R() - 0.5) * 0.5, 0] }));
  }
  if (extras.includes('cups')) {
    g.add(place(coffeeCup(), { p: [-0.16, top, 0.14], r: [0, 0.6, 0] }));
    g.add(place(coffeeCup(), { p: [0.2, top, -0.12], r: [0, 2.4, 0] }));
  }
  if (extras.includes('paper')) { // a folded newspaper: masthead and columns
    const paper = group([part(rbox(0.3, 0.014, 0.21, 0.005, 1), 0xe9e4d6, 'matte', { p: [0, 0.007, 0] })], { p: [0.12, top, 0.2], r: [0, 0.35, 0] });
    paper.add(part(box(0.24, 0.002, 0.035), C.charcoal, 'matte', { p: [0, 0.015, -0.065] }));
    for (const [x, z] of [[-0.065, 0.02], [0.065, 0.02], [-0.065, 0.065], [0.065, 0.065]]) paper.add(part(box(0.1, 0.002, 0.025), 0x9a968c, 'matte', { p: [x, 0.015, z] }));
    g.add(paper);
  }
  if (extras.includes('toast')) { // a plate of kaya toast
    g.add(part(lathe([[0, 0, C.ceramic], [0.07, 0, C.ceramic], [0.125, 0.016, C.ceramic], [0.13, 0.022, C.enamelGreen], [0.12, 0.02, C.ceramic], [0.07, 0.01, C.ceramic], [0, 0.01, C.ceramic]], 12), null, 'gloss', { p: [-0.12, top, -0.16] }));
    for (const [x, ry] of [[-0.15, 0.3], [-0.09, -0.4]]) g.add(part(rbox(0.1, 0.03, 0.075, 0.01, 1), 0xdfa24a, 'soft', { p: [x, top + 0.028, -0.16], r: [0, ry, 0.15] }));
  }
  return g;
}

/* ---- overhead ---- */

// Ceiling fan: the motor hangs on a rod from y = rodTop; its blades are the dynamic
// node 'fan' (turn it about Y). Origin at the centre of the blades.
function ceilingFan(rodTop) {
  const rotor = group([part(cyl(0.11, 0.09, 0.05, 12), C.cream, 'soft', { p: [0, -0.02, 0] })], null, 'fan');
  for (let i = 0; i < 3; i++) {
    const arm = group([
      part(rbox(0.44, 0.014, 0.13, 0.006, 1), P.bentwood, 'soft', { p: [0.38, 0, 0], r: [0.14, 0, 0] }),
      part(box(0.14, 0.012, 0.035), C.gold, 'soft', { p: [0.14, 0, 0] }),
    ], { r: [0, (i / 3) * TAU, 0] });
    rotor.add(arm);
  }
  dynamic(rotor, 'fan');
  const g = group([
    part(cyl(0.016, 0.016, rodTop - 0.12, 6), P.timber, 'soft', { p: [0, 0.12 + (rodTop - 0.12) / 2, 0] }),
    part(lathe([[0.03, 0.14], [0.1, 0.11], [0.135, 0.06], [0.125, 0.01], [0.09, 0.0]], 12), C.cream, 'soft'),
    rotor,
  ]);
  return { fan: g, rotor };
}

// The whole backdrop as ONE object. Origin = world origin, floor at y = 0 covering
// x -9..9 and z -9..3.5 (layout in H at the top of this section): tiled floor, tables
// and chairs with the cat, the shop front with the street outside, side walls, fans.
//   seed: small variations only (tile tones, marble veins, plants); the layout is fixed.
//   calm: 0..1, how far every surface is pulled toward a pale morning haze. Raise it
//         if the hall competes with the counter.
// userData.update(t, dt): the fans turn, steam rises from a cup, the cat breathes.
// Only the tables, the chairs and what is on them cast shadows.
export function kopitiamHall({ seed = 1, calm = 0.2 } = {}) {
  const R = rng(seed), root = group([], null, 'kopitiamHall');

  const pools = [[0, H.frontZ + 0.4, 2.6, 0.3], [-2.75, H.frontZ + 0.3, 2.0, 0.2]];
  const shades = TABLES.map(([x, z]) => [x, z, 0.85, 0.22]);
  const backdrop = group([hallFloor(R, floorLight(pools, shades)), shopFront(), sideWalls(), streetOutside(R)]);

  // overhead: two beams carry the fans and the lamps
  const fans = [];
  const fanZ = -5.05, lampZ = -3.2, hangY = H.top - 0.36;
  for (const z of [fanZ, lampZ]) backdrop.add(part(box(H.wallX * 2, 0.22, 0.2), P.timber, 'soft', { p: [0, hangY + 0.11, z] }));
  for (const x of [-1.1, 1.1]) {
    const { fan, rotor } = ceilingFan(hangY - 3.0);
    backdrop.add(place(fan, { p: [x, 3.0, fanZ] }));
    fans.push(rotor);
  }
  // lamps hang wide of the doorway, where the cooking camera does not look
  for (const x of [-1.95, 1.95]) backdrop.add(place(pendantLamp(hangY - 3.1, 0.17), { p: [x, hangY, lampZ] }));
  backdrop.add(glow(P.daylight, 5.5, 0.22, { p: [0, 1.3, H.frontZ - 0.6] })); // the glare of the street in the doorway
  root.add(noShadow(backdrop)); // only the furniture below casts shadows

  // the middle ground: these cast shadows
  const sets = [
    tableSet(R, [-0.8, 2.9, 1.5], ['cups', 'paper']),
    tableSet(R, [3.95, 0.2, 1.65], ['cups', 'toast']),
    tableSet(R, [0.6, 3.6], ['cups']),
    tableSet(R, [2.4, 5.6], ['paper']),
  ];
  sets.forEach((set, i) => root.add(place(set, { p: [TABLES[i][0], 0, TABLES[i][1]] })));
  // the cat has the chair by the doorway; steam curls off the cup beside the toast
  const cat = dynamic(place(sleepingCat(), { p: [TABLES[0][0] + CAT_SEAT * Math.cos(-0.8), 0.47, TABLES[0][1] + CAT_SEAT * Math.sin(-0.8)], r: [0, -0.3, 0] }), 'cat');
  const wisp = sweep([[0, 0, 0], [0.012, 0.05, 0.004], [-0.012, 0.1, -0.004], [0.008, 0.15, 0], [0, 0.19, 0]], { rx: (t) => 0.004 + 0.012 * Math.sin(Math.PI * t), radial: 5, tubular: 10 });
  const steam = dynamic(group([part(wisp, 0xfdfaf3, 'matte')], { p: [TABLES[1][0] - 0.16, 0.85, TABLES[1][1] + 0.14] }), 'steam');
  noShadow(steam);
  root.add(cat, steam);

  bake(root);
  hazeOver(root, calm);

  root.userData.update = (t) => {
    fans.forEach((rotor, i) => { rotor.rotation.y = t * 1.5 * (i ? -1 : 1) + i; });
    steam.rotation.y = t * 1.1;
    steam.scale.set(1 + 0.15 * Math.sin(t * 1.7), 1 + 0.12 * Math.sin(t * 0.9 + 1), 1);
    cat.scale.y = 1 + 0.035 * Math.sin(t * 1.4);
  };
  root.userData.update(0, 0);
  return root;
}

// Pull every surface under `root` toward the morning haze (run after bake()): the one
// dial for keeping the hall quieter than the counter in front of it.
function hazeOver(root, calm) {
  const k = clamp(calm) * 0.7;
  if (k <= 0) return;
  const haze = new THREE.Color(P.haze);
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.material.userData.kitKind) { o.material.opacity = 1 - k * 0.6; return; } // labels fade into their boards
    const col = o.geometry.attributes.color.array;
    for (let i = 0; i < col.length; i += 3) {
      col[i] = lerp(col[i], haze.r, k); col[i + 1] = lerp(col[i + 1], haze.g, k); col[i + 2] = lerp(col[i + 2], haze.b, k);
    }
  });
}

/* -------------------------------------------------------------------- dev */

// Dev only: the whole set as the game will frame it, with plain stand-ins for what the
// other modules add: three customers, four stations, twelve ingredient trays.
export function _devKopitiam(opts) {
  const Y = D.counterY, g = group([], null, 'devKopitiam');
  const hall = kopitiamHall(opts), frame = kopitiamFrame();
  g.add(hall, kopitiamCounter(), frame);
  const put = (o, x, z, ry = 0) => g.add(place(o, { p: [x, Y, z], r: [0, ry, 0] }));
  put(biscuitJar(), -1.2, -0.36);
  put(thermos(), 1.2, -0.38, -0.3);
  put(milkTins(), 1.17, -0.08, 0.5);
  put(orderSpike(), -1.22, -0.08);
  put(cupStack(), -0.55, -0.3);

  const standIns = group([], null, 'stand-ins');
  D.customerX.forEach((x, i) => standIns.add(part(capsule(0.3, 1.0, 6, 14), C.cloth[[1, 8, 4][i]], 'soft', { p: [x, 0.8, D.customerZ] })));
  for (const x of stationColumns(4)) standIns.add(part(box(D.stationW, 0.25, D.stationD), C.steelDark, 'soft', { p: [x, Y + 0.125, D.wokZ] }));
  for (const z of D.trayZ) for (const x of trayColumns(6)) standIns.add(place(tray({ w: 0.4 }), { p: [x, Y, z] }));
  g.add(bake(standIns));

  g.userData.update = (t, dt) => { hall.userData.update(t, dt); frame.userData.update(t, dt); };
  return g;
}

// Dev only: proof that the worktop is a calm mid-tone. Everything the other modules put
// on it, in the colours of the shared sheet: steel trays of food, white cups of coffee
// and milk tea, toast and bread, an aluminium pot of curry, a charcoal grill.
export function _devWorktop() {
  const Y = D.counterY, g = group([kopitiamCounter()], null, 'devWorktop'), z = D.wokZ;
  const add = (geo, color, kind, x, y, at = z) => g.add(part(geo, color, kind, { p: [x, Y + y, at] }));
  const food = [0xf0c64f, 0xf6e6c0, 0xdc8f6e, 0xc98f38, 0xa9852a, 0xffdf6b];
  trayColumns(6).forEach((x, i) => {
    g.add(place(tray({ w: 0.4 }), { p: [x, Y, D.trayZ[0]] }));
    add(blob(0.1, { squash: 0.45, seed: i + 1 }), food[i], 'gloss', x, 0.04, D.trayZ[0]);
  });
  [[-1.0, 0x2b1a10], [-0.65, 0xd9935a]].forEach(([x, drink]) => {
    add(cyl(0.1, 0.09, 0.012, 24), C.ceramic, 'gloss', x, 0.006);
    add(cyl(0.062, 0.045, 0.08, 20), C.ceramic, 'gloss', x, 0.04);
    add(disc(0.052, 20), drink, 'gloss', x, 0.081);
  });
  add(rbox(0.2, 0.03, 0.2, 0.012, 1), 0xc98a3c, 'soft', -0.2, 0.015);
  add(rbox(0.17, 0.03, 0.17, 0.01, 1), 0xdfa24a, 'soft', -0.2, 0.02);
  add(rbox(0.2, 0.03, 0.2, 0.012, 1), 0xfff1d0, 'soft', 0.08, 0.015);
  add(cyl(0.23, 0.23, 0.2, 24), P.alu, 'metal', 0.55, 0.1);
  add(disc(0.2, 24), 0xd9601e, 'gloss', 0.55, 0.201);
  add(rbox(0.4, 0.14, 0.36, 0.03, 1), P.coal, 'iron', 1.05, 0.07);
  add(rbox(0.3, 0.02, 0.2, 0.008, 1), 0xb8322a, 'gloss', 1.05, 0.15);
  [C.eggShell, 0xe9d9a8, 0xfff4dc, 0xb5521e, 0x8a5a36].forEach((color, i) => add(sph(0.07, 12, 8), color, 'gloss', -0.9 + i * 0.4, 0.05, D.trayZ[1]));
  return bake(g);
}
