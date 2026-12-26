// Stage 3 set: 一锅端大炒, the player's own open-air dai chow restaurant at night. The
// kitchen line (counter), the zinc canopy and lightbox sign above it (frame), the dining
// yard behind the customers (yard) and the small props that dress the counter top.
//
// Everything is modelled for the cook's-side cameras (from +Z, above). On a phone they
// see a narrow slice of the yard, |x| < 2.4: the hero pieces (a round table, the menu
// wall, the fish tank, the old wok cart across the road) stand inside that slice, the
// rest dresses wider screens. The worktop and the canopy top stay calm: food and the
// customers' order slips are read against them.
import {
  THREE, C, TAU, rng, lerp, part, group, place, bake, dynamic, label, glow,
  box, rbox, cyl, cone, sph, capsule, torus, disc, quad, lathe, sweep, slab, blob,
  paintFn, paintGrad, mix, darken, lighten,
} from './kit.js';
import { D, STATION_WIDTH, stationLayout, trayColumns, trayWidth } from './dims.js';
import { tray, wok } from './cookware.js';

// Colours the shared palette does not have.
const P = {
  // counter
  worktop: 0x4a6660, // dark jade stone: steel trays, black woks, clay and bamboo all read against it
  tile: 0xf4f0e6, tileRed: 0xc9382c, grout: 0xa9a59b, plinth: 0x77736d, bayShade: 0x23262c,
  gasGreen: 0x2f9f63, brass: 0xd9a441, sack: 0xe9dcbd,
  // frame
  zinc: 0x8496a3, zincLight: 0x90a1ad, zincWorn: 0x7f8990, zincUnder: 0x56636e,
  fascia: 0xc9382c, signFace: 0xfff6e2, signFaceLow: 0xffe9c2, signFrame: 0xb3261c, signInk: '#c2241a',
  tube: 0xf2fbff, tubeHalo: 0xcfe8ff, paperRed: 0xd8362b, ink: '#2a1712',
  // counter-top props (soy is deeper than the colour sheet's 0x6b3d1e: as a gloss pool
  // under the night light that one turned mauve)
  soySauce: 0x5a3018, chilliGreen: 0x58a942, tea: 0xb9772e, bottleGreen: 0x2f8f4e, ice: 0xdff2f7,
  lacquer: 0x8f2f26, chitPink: 0xffd9d2, chitYellow: 0xfff2b0, pencil: 0x3a3340, pen: 0x2f6fd6,
  // yard
  night: 0x17152e, // everything lit in the yard is mixed toward this
  cement: 0x4f4d55, cementLight: 0x6a676d, asphalt: 0x23212c, puddle: 0x2c3352, lineWhite: 0xb9b6ae,
  cloth: 0xd3322a, glass: 0xcfe6e2, steelBlue: 0x5e7384, wallCream: 0xf0e6cc, wallGreen: 0x3f8f76,
  water: 0x3fc4b8, waterDeep: 0x12727c, waterTop: 0x8fe8dc, fishOrange: 0xff8a2a, fishSilver: 0xcfd8dc,
  lanternLit: 0xff6a3d, lanternDeep: 0xb31d18, lampCool: 0xdcecf0, lampWarm: 0xffb866,
  shopGlow: 0xffc46a, shopGlowDeep: 0xd9762b, plaster: 0xf3ead8, roofTile: 0xb55a34, timber: 0x6b4226,
  pink: 0xf2a79c, mint: 0x9fd9bd, butter: 0xf4d77c, sky: 0x9cc8ea, lilac: 0xc9b3e6,
  cart: 0x1fa091, cartSign: 0xffd23f,
};

// Layout of the frame above the counter (the same envelope as the stage-1 awning, so the
// game's cameras and order slips need no changes).
const F = {
  postX: D.counterW / 2 + 0.03, // posts stand on the worktop's customer-side corners
  z: D.counterZ0 + 0.03, // plane of posts and ridge beam
  top: 2.75, // top of posts / ridge beam
  halfW: 1.53, // half width of the canopy
  reach: 1.32, // how far the canopy reaches toward the yard
  fall: 0.24, // how much lower its yard-side edge is
  ribs: 24, // corrugations across the canopy
};

/* ---------------------------------------------------------------- helpers */

// The frame is lit "from below" by its own tubes, so it must not throw shadows of the
// sun-like key light across the customers' faces.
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

// Corrugated roofing sheet lying on the XZ plane (top side up, ribs running along Z),
// centred on the origin. The ribs are real geometry but shallow, so they show as soft
// shading only. colorAt(x, z) -> THREE.Color.
function corrugated(w, len, ribs, amp, colorAt) {
  const nx = ribs * 4, nz = 3, pos = [], nor = [], col = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, x = (u - 0.5) * w, z = (j / nz - 0.5) * len, a = u * ribs * TAU;
    const slope = Math.cos(a) * amp * ribs * TAU / w, l = Math.hypot(slope, 1);
    pos.push(x, Math.sin(a) * amp, z);
    nor.push(-slope / l, 1 / l, 0);
    const c = colorAt(x, z);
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
// `gap` (world units) left open around every tile so the surface behind shows as grout.
// origin + u * du + v * dv spans it and it faces du x dv; colorAt(iu, iv, centre) -> THREE.Color.
function tiles(origin, du, dv, nu, nv, colorAt, gap = 0) {
  const o = new THREE.Vector3(...origin), a = new THREE.Vector3(...du), b = new THREE.Vector3(...dv);
  const gu = gap / a.length(), gv = gap / b.length();
  const pos = [], col = [], idx = [], p = new THREE.Vector3(), mid = new THREE.Vector3();
  for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
    const n = pos.length / 3, u0 = iu / nu + gu, u1 = (iu + 1) / nu - gu, v0 = iv / nv + gv, v1 = (iv + 1) / nv - gv;
    for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) {
      p.copy(o).addScaledVector(a, u).addScaledVector(b, v);
      pos.push(p.x, p.y, p.z);
    }
    mid.copy(o).addScaledVector(a, (u0 + u1) / 2).addScaledVector(b, (v0 + v1) / 2);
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

// A stack of n plates (deep = false) or rice bowls (deep = true) as ONE ribbed lathe:
// each piece shows its lip and a shadowed gap under it. r = rim radius, sitting on y = 0.
// Returns { geo, topY } where topY is the height of the top rim.
function crockStack(n, r, deep, seg, rim = C.ceramicBlue) {
  const W = C.ceramic, gap = darken(C.ceramic, 0.45), B = rim;
  const pitch = deep ? r * 0.36 : r * 0.085, wallH = deep ? r * 0.82 : r * 0.2, band = deep ? r * 0.2 : 0;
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
  return { geo: lathe(profile, seg), topY: top };
}

/* ---------------------------------------------------------------- counter */

// LPG cylinder standing on y = 0, 0.6 tall, 0.3 across.
function gasCylinder(color) {
  const dark = darken(color, 0.3), band = C.cream;
  const body = lathe([
    [0, 0.03, dark], [0.105, 0.03, dark], [0.14, 0.06, color], [0.15, 0.11, color], [0.15, 0.22, color], [0.15, 0.22, band],
    [0.15, 0.3, band], [0.15, 0.3, color], [0.15, 0.38, color], [0.137, 0.44, color], [0.09, 0.485, color], [0, 0.495, color],
  ], 16);
  const ring = (r0, r1, y0, y1) => lathe([[r0, y1], [r1, y1], [r1, y0], [r0, y0], [r0, y1]], 14);
  return group([
    part(body, null, 'gloss'),
    part(ring(0.11, 0.12, 0, 0.06), dark, 'soft'),
    part(ring(0.078, 0.09, 0.45, 0.57), dark, 'soft'),
    part(cyl(0.02, 0.026, 0.06, 8), P.brass, 'metal', { p: [0, 0.52, 0] }),
    part(cyl(0.036, 0.036, 0.026, 10), C.plasticRed, 'soft', { p: [0, 0.56, 0] }),
  ], null, 'gasCylinder');
}

// A 10 kg sack of rice lying on its side along X, on y = 0: 0.52 long, 0.2 high.
function riceSack(seed) {
  const S = P.sack, Rd = C.lanternRed;
  const geo = lathe([
    [0, -0.26, S], [0.09, -0.255, S], [0.165, -0.21, S], [0.2, -0.09, S], [0.2, -0.09, Rd], [0.205, 0, Rd],
    [0.2, 0.09, Rd], [0.2, 0.09, S], [0.165, 0.21, S], [0.09, 0.255, S], [0, 0.26, S],
  ], 14);
  geo.rotateZ(Math.PI / 2);
  geo.scale(1, 0.5, 0.95);
  geo.translate(0, 0.1, 0);
  // lumpy, but keep the painted band: wobble moves vertices only
  const pos = geo.attributes.position, R = rng(seed);
  const o = [R() * 6, R() * 6];
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + Math.sin(pos.getX(i) * 17 + o[0]) * 0.05 + Math.sin(pos.getZ(i) * 13 + o[1]) * 0.04;
    pos.setY(i, pos.getY(i) * k);
  }
  geo.computeVertexNormals();
  return part(geo, null, 'matte');
}

// The kitchen line. Origin = world origin of the stage: ground at y = 0, worktop top
// surface at y = D.counterY, x in ±(D.counterW / 2 + 0.06), z from D.counterZ0 to
// D.counterZ1. The worktop is deliberately plain; a steel ledge (0.045 high) runs along
// the customer edge. Below: a white-tiled block with a red band, open toward the cook.
export function daichowCounter() {
  const Y = D.counterY, W = D.counterW + 0.12, Z0 = D.counterZ0, Z1 = D.counterZ1;
  const depth = Z1 - Z0, zc = (Z0 + Z1) / 2;
  const bw = D.counterW, bd = depth - 0.14, y0 = 0.08, y1 = Y - 0.06, bh = y1 - y0, yc = (y0 + y1) / 2;
  const zF = zc - bd / 2, zB = zc + bd / 2; // customer-side and cook-side faces of the body
  const R = rng(7), parts = [];
  const add = (geo, color, kind, t) => parts.push(part(geo, color, kind, t));

  // 'soft', not 'metal': a mirror-like top would pick up coloured sky blobs behind the food.
  add(rbox(W, 0.06, depth, 0.022, 2), P.worktop, 'soft', { p: [0, Y - 0.03, zc] });
  add(rbox(W, 0.05, 0.06, 0.02, 1), lighten(C.steel, 0.3), 'metal', { p: [0, Y + 0.02, Z0 + 0.03] });
  // steel nosing under the cook's edge: the title camera reads it as "restaurant kitchen"
  add(rbox(W - 0.01, 0.045, 0.03, 0.012, 1), lighten(C.steel, 0.15), 'metal', { p: [0, Y - 0.07, Z1 - 0.03] });

  // body: plinth, two tiled sides, the tiled wall the customers face, a pier between the bays
  const wall = 0.07, bayD = 0.66, bayZ = zB - bayD / 2;
  add(rbox(bw + 0.03, y0, bd + 0.03, 0.02, 1), P.plinth, 'matte', { p: [0, y0 / 2, zc] });
  for (const sx of [-1, 1]) add(rbox(wall, bh, bd, 0.012, 1), P.grout, 'matte', { p: [sx * (bw / 2 - wall / 2), yc, zc] });
  add(rbox(bw, bh, wall, 0.012, 1), P.grout, 'matte', { p: [0, yc, zF + wall / 2] });
  add(box(bw - wall * 2, bh, 0.03), P.bayShade, 'matte', { p: [0, yc, zB - bayD] });
  add(box(bw - wall * 2, 0.02, bayD), P.bayShade, 'matte', { p: [0, y0 + 0.01, bayZ] });

  // white wall tiles with one red row, on the three closed sides
  const rows = 4, bandRow = 2, white = new THREE.Color(), red = new THREE.Color();
  const tileColor = (iu, iv) => (iv === bandRow
    ? red.set(P.tileRed).multiplyScalar(lerp(0.92, 1.04, R()))
    : white.set(P.tile).multiplyScalar(lerp(0.94, 1.0, R())));
  const sideN = Math.round(bd / (bh / rows)), frontN = Math.round(bw / (bh / rows));
  add(tiles([bw / 2 + 0.003, y0, zB], [0, 0, -bd], [0, bh, 0], sideN, rows, tileColor, 0.006), null, 'gloss');
  add(tiles([-bw / 2 - 0.003, y0, zF], [0, 0, bd], [0, bh, 0], sideN, rows, tileColor, 0.006), null, 'gloss');
  add(tiles([bw / 2, y0, zF - 0.003], [-bw, 0, 0], [0, bh, 0], frontN, rows, tileColor, 0.006), null, 'gloss');
  // tiled pier ends facing the cook: the red row carries across the open bays
  const bandY0 = y0 + (bh / rows) * bandRow, bandY1 = bandY0 + bh / rows;
  for (const x of [-(bw / 2 - wall / 2), 0, bw / 2 - wall / 2]) {
    add(rbox(wall + 0.01, bh, x ? 0.03 : bayD, 0.008, 1), P.tile, 'gloss', { p: [x, yc, x ? zB : bayZ + 0.008] });
    add(box(wall + 0.014, bandY1 - bandY0 - 0.012, 0.02), P.tileRed, 'gloss', { p: [x, (bandY0 + bandY1) / 2, zB + 0.008] });
  }

  // left bay: steel shelves with the crockery; right bay: gas and rice
  const bayW = bw / 2 - wall * 1.5, bayX = wall / 2 + bayW / 2, shelfY = y0 + 0.4, floorY = y0 + 0.02, zs = zB - 0.2;
  add(rbox(bayW, 0.024, bayD - 0.04, 0.008, 1), C.steel, 'metal', { p: [-bayX, shelfY, bayZ] });
  add(rbox(bayW, 0.03, 0.03, 0.01, 1), lighten(C.steel, 0.25), 'metal', { p: [-bayX, shelfY, zB - 0.02] });
  const stackAt = (n, r, deep, x, y) => {
    const s = crockStack(n, r, deep, 10, deep ? C.ceramicBlue : C.lanternRed);
    add(s.geo, null, 'gloss', { p: [x, y, zs - (deep ? 0 : 0.04)] });
  };
  stackAt(6, 0.15, false, -1.04, shelfY + 0.012);
  stackAt(4, 0.15, false, -0.71, shelfY + 0.012);
  stackAt(3, 0.085, true, -0.43, shelfY + 0.012);
  stackAt(4, 0.085, true, -0.23, shelfY + 0.012);
  const pot = lathe([[0, 0], [0.17, 0], [0.18, 0.015], [0.18, 0.23], [0.192, 0.236], [0.192, 0.248], [0.11, 0.27], [0, 0.275]], 16);
  add(pot, lighten(C.steelDark, 0.25), 'metal', { p: [-0.98, floorY, zs - 0.06] });
  add(sph(0.03, 8, 6), C.charcoal, 'soft', { p: [-0.98, floorY + 0.285, zs - 0.06] });
  const basin = lathe([[0, 0], [0.13, 0], [0.2, 0.15], [0.215, 0.155], [0.215, 0.168], [0.19, 0.168], [0.125, 0.025], [0, 0.025]], 16);
  add(basin, C.plasticRed, 'soft', { p: [-0.5, floorY, zs - 0.06] });
  add(rbox(0.22, 0.3, 0.22, 0.02, 1), C.plasticYellow, 'gloss', { p: [-0.19, floorY + 0.15, zs - 0.04] }); // cooking-oil tin
  add(cyl(0.03, 0.03, 0.02, 8), C.plasticRed, 'soft', { p: [-0.13, floorY + 0.31, zs] });

  parts.push(place(gasCylinder(P.gasGreen), { p: [1.0, floorY, zs - 0.02] }));
  parts.push(place(riceSack(3), { p: [0.44, floorY, zs - 0.06] }));
  parts.push(place(riceSack(5), { p: [0.4, floorY + 0.19, zs - 0.08], r: [0, 0.12, 0.04] }));

  return bake(group(parts, null, 'daichowCounter'));
}

/* ------------------------------------------------------------------ frame */

// Outline of a little fish in the XZ plane for slab(), head toward +X, `len` long.
function fishOutline(len) {
  const a = len * 0.36, b = len * 0.24, cx = len * 0.14, pts = [];
  for (let i = 0; i <= 10; i++) {
    const t = lerp(-2.75, 2.75, i / 10); // the body ellipse, open at the tail end
    pts.push([cx + Math.cos(t) * a, -Math.sin(t) * b]);
  }
  pts.push([-len / 2, -b * 0.95], [-len / 2 + len * 0.1, 0], [-len / 2, b * 0.95]);
  return pts;
}

// One strip of red paper with a dish name brushed down it, hanging from its origin.
function menuStrip(text) {
  const chars = [...text].length, textH = chars * 0.135, h = textH + 0.12, w = 0.16;
  const face = label(text, textH, { vertical: true, color: P.ink, lit: true, padX: 0.1, padY: 0.04 });
  return group([
    part(cyl(0.004, 0.004, 0.06, 4), C.iron, 'matte', { p: [0, -0.03, 0] }),
    part(cyl(0.012, 0.012, w + 0.02, 6), C.woodDark, 'soft', { p: [0, -0.06, 0], r: [0, 0, Math.PI / 2] }),
    part(rbox(w, h, 0.008, 0.003, 1), P.paperRed, 'matte', { p: [0, -0.06 - h / 2, 0] }),
    part(rbox(w, 0.03, 0.01, 0.003, 1), C.gold, 'soft', { p: [0, -0.06 - h + 0.03, 0] }),
    place(fitWidth(face, w - 0.02), { p: [0, -0.07 - textH / 2 - 0.02, 0.006] }),
  ], null, 'menuStrip');
}

// Everything above the counter, same origin as daichowCounter(). Steel posts stand on
// the customer-side corners; the zinc canopy reaches toward the yard (-Z); the lightbox
// sign stands on its far eave and faces the camera (+Z). Nothing hangs below y = 2.05
// between the posts. Casts no shadows.
// userData.update(t) sways the paper menu strips outside the posts.
export function daichowFrame({ name = '一锅端大炒' } = {}) {
  const g = group([], null, 'daichowFrame');
  const beamY = F.top - 0.035, steel = lighten(C.steel, 0.1);

  // galvanised posts with a collar on the worktop; the ridge beam overhangs both ends
  for (const sx of [-1, 1]) {
    g.add(part(cyl(0.04, 0.04, F.top - D.counterY, 12), steel, 'soft', { p: [sx * F.postX, (F.top + D.counterY) / 2, F.z] }));
    g.add(part(cyl(0.062, 0.068, 0.08, 12), C.steelDark, 'metal', { p: [sx * F.postX, D.counterY + 0.04, F.z] }));
  }
  g.add(part(rbox(3.66, 0.07, 0.06, 0.012, 1), C.steelDark, 'metal', { p: [0, beamY, F.z] }));

  // zinc canopy sloping down toward the yard. Its top is the backdrop of the order slips:
  // one quiet grey-blue, a paler streak per sheet lap and a worn strip along the low eave.
  const zHi = F.z + 0.08, zLo = F.z - F.reach, yHi = F.top + 0.045, yLo = yHi - F.fall;
  const run = zHi - zLo, len = Math.hypot(run, F.fall), tilt = -Math.atan2(F.fall, run);
  const zincA = new THREE.Color(P.zinc), zincB = new THREE.Color(P.zincLight), worn = new THREE.Color(P.zincWorn), c = new THREE.Color();
  const sheetW = (F.halfW * 2) / 4;
  const zincAt = (x, z) => {
    const lap = Math.abs((((x + F.halfW) / sheetW) % 1) - 0.5) > 0.44 ? 1 : 0; // where two sheets overlap
    c.copy(zincA).lerp(zincB, lap * 0.6);
    return z < -len / 2 + 0.01 ? c.lerp(worn, 0.55) : c;
  };
  const canopy = group([], { p: [0, (yHi + yLo) / 2, (zHi + zLo) / 2], r: [tilt, 0, 0] });
  canopy.add(part(corrugated(F.halfW * 2, len, F.ribs, 0.005, zincAt), null, 'soft', { p: [0, 0.014, 0] }));
  canopy.add(part(rbox(F.halfW * 2 - 0.01, 0.02, len - 0.01, 0.006, 1), P.zincUnder, 'matte', { p: [0, 0, 0] }));
  // steel rafters under the sheet, a red fascia toward the cook, a gutter toward the yard
  for (const x of [-F.postX, 0, F.postX]) canopy.add(part(rbox(0.045, 0.05, len - 0.1, 0.012, 1), C.steelDark, 'metal', { p: [x, -0.035, 0] }));
  canopy.add(part(rbox(F.halfW * 2 + 0.04, 0.08, 0.03, 0.012, 1), P.fascia, 'soft', { p: [0, -0.012, len / 2 + 0.012] }));
  canopy.add(part(rbox(F.halfW * 2 + 0.06, 0.05, 0.07, 0.02, 1), steel, 'metal', { p: [0, -0.02, -len / 2 - 0.03] }));
  for (const sx of [-1, 1]) canopy.add(part(rbox(0.03, 0.04, len, 0.012, 1), P.zincUnder, 'soft', { p: [sx * F.halfW, 0, 0] }));
  g.add(canopy);
  // knee braces from post to rafter
  for (const sx of [-1, 1]) g.add(part(rbox(0.03, 0.03, 0.52, 0.01, 1), C.steelDark, 'metal', { p: [sx * F.postX, 2.5, F.z - 0.21], r: [Math.atan2(0.29, 0.42), 0, 0] }));

  // lightbox sign: red brush characters on a glowing warm-white box, a red fish at each
  // end. It stands on the yard-side eave and leans back to face the game camera: on
  // screen the canopy below it is where the order slips appear, so nothing may hang
  // under the ridge beam. Face and text are unlit so the name stays readable at night.
  const text = label([...name].join(' '), 0.36, { color: P.signInk, stroke: P.signInk, strokeW: 0.03, padX: 0.12, padY: 0.03 });
  fitWidth(text, D.counterW - 0.5);
  const textW = text.geometry.parameters.width * text.scale.x, boardH = 0.44;
  const ends = textW < 1.8 ? 0.24 : 0; // short names leave room for the fish
  const boardW = textW + 0.14 + ends * 2;
  const sign = group([], null, 'sign');
  sign.add(part(rbox(boardW + 0.07, boardH, 0.1, 0.03, 2), P.signFrame, 'soft', { p: [0, 0, -0.03] }));
  sign.add(part(paintGrad(rbox(boardW, boardH - 0.07, 0.06, 0.02, 1), P.signFaceLow, P.signFace, 'y'), null, 'glow'));
  sign.add(place(text, { p: [0, 0, 0.034] }));
  if (ends) {
    for (const sx of [-1, 1]) {
      sign.add(part(slab(fishOutline(0.2), 0.012, 0.003, 1), P.signFrame, 'glow', { p: [sx * (boardW / 2 - 0.16), 0, 0.028], r: [Math.PI / 2, 0, 0], s: [-sx, 1, 1] }));
    }
  }
  for (const sx of [-1, 1]) {
    sign.add(part(cyl(0.016, 0.016, 0.24, 6), C.steelDark, 'metal', { p: [sx * (boardW / 2 - 0.22), -boardH / 2 - 0.08, -0.04] }));
  }
  sign.add(glow(P.lampWarm, 1.5, 0.22, { p: [0, 0, -0.12] })); // spill around the box, hidden behind its face
  g.add(place(sign, { p: [0, yLo + boardH / 2 + 0.15, zLo + 0.12], r: [-0.42, 0, 0] }));

  // two fluorescent battens under the eave, between the customer columns (their glare
  // must not sit on a face or an order slip)
  for (const x of [-0.43, 0.43]) {
    const y = 2.44, z = F.z - 0.07;
    g.add(part(rbox(0.7, 0.035, 0.07, 0.012, 1), lighten(C.steel, 0.1), 'soft', { p: [x, y + 0.036, z] }));
    g.add(part(capsule(0.017, 0.6, 3, 8), P.tube, 'glow', { p: [x, y, z], r: [0, 0, Math.PI / 2] }));
    for (const sx of [-1, 1]) {
      g.add(part(rbox(0.03, 0.05, 0.05, 0.008, 1), C.steelDark, 'soft', { p: [x + sx * 0.33, y + 0.01, z] }));
      g.add(part(cyl(0.005, 0.005, 0.26, 4), C.iron, 'matte', { p: [x + sx * 0.25, y + 0.18, z] }));
    }
    g.add(glow(P.tubeHalo, 0.6, 0.36, { p: [x, y, z] })); // small: even its soft edge stays above y = 2.05
  }

  // red paper menu strips flutter outside each post
  const pivotY = beamY - 0.035, dishes = ['咕噜肉', '清蒸鱼', '肉骨茶', '马来风光'];
  const strips = dishes.map((dish, i) => dynamic(place(menuStrip(dish), { p: [[-1.7, -1.5, 1.5, 1.7][i], pivotY, F.z + 0.01] }), 'strip'));
  for (const s of strips) g.add(s);

  noShadow(g);
  bake(g);
  g.userData.update = (t) => {
    strips.forEach((s, i) => {
      s.rotation.z = Math.sin(t * 1.3 + i * 1.9) * 0.045;
      s.rotation.x = Math.sin(t * 0.9 + i * 1.3) * 0.06 + Math.sin(t * 2.3 + i) * 0.015;
    });
  };
  g.userData.update(0);
  return g;
}

/* ------------------------------------------------------- counter-top props */

// Three small saucers of cut chilli in soy and a steel tube of chopsticks. 0.28 wide (x),
// 0.27 deep, 0.27 tall; origin on the surface under its centre.
export function chilliSaucer() {
  const R = rng(21), g = group([], null, 'chilliSaucer'), W = C.ceramic, S = P.soySauce;
  const saucer = () => lathe([
    [0, 0, W], [0.028, 0, W], [0.031, 0.005, W], [0.056, 0.017, W], [0.059, 0.021, W], [0.056, 0.0225, W],
    [0.047, 0.018, W], [0.047, 0.018, S], [0, 0.017, S],
  ], 12);
  // [x, z, colours of the cut chilli]
  const set = [[0.085, -0.055, [C.chili]], [0.07, 0.07, [P.chilliGreen, C.chili]], [-0.055, 0.085, [C.chili, C.chili, P.chilliGreen]]];
  for (const [x, z, colors] of set) {
    g.add(part(saucer(), null, 'gloss', { p: [x, 0, z] }));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + R() * 0.8, d = i === 0 ? 0 : lerp(0.02, 0.032, R());
      g.add(part(cyl(0.0095, 0.0095, 0.005, 6), colors[i % colors.length], 'gloss', { p: [x + Math.cos(a) * d, 0.0205, z + Math.sin(a) * d], r: [(R() - 0.5) * 0.5, 0, (R() - 0.5) * 0.5] }));
    }
  }
  // chopstick tube: perforated steel, hinted by one darker band
  const st = lighten(C.steel, 0.2), dk = C.steelDark, r = 0.046, h = 0.12;
  const tube = lathe([[0, 0, st], [r - 0.004, 0, st], [r, 0.006, st], [r, 0.04, st], [r, 0.04, dk], [r, 0.08, dk], [r, 0.08, st], [r, h, st], [r + 0.004, h + 0.003, st], [r - 0.006, h, st], [r - 0.006, h - 0.03, dk], [0, h - 0.03, dk]], 14);
  const cup = group([part(tube, null, 'metal')], { p: [-0.085, 0, -0.06] });
  const tip = new THREE.Color(C.bamboo), top = new THREE.Color(darken(C.wood, 0.1)), len = 0.25;
  for (let i = 0; i < 7; i++) {
    const stick = cyl(0.007, 0.005, len, 5);
    paintFn(stick, (x, y) => (y > len * 0.22 ? top : tip));
    const az = (i / 7) * TAU + R(), lean = lerp(0.06, 0.19, R()), foot = 0.016;
    cup.add(group([part(stick, null, 'soft', { p: [0, len / 2, 0] })], { p: [Math.cos(az) * foot, 0.02, Math.sin(az) * foot], r: [Math.sin(az) * lean, 0, -Math.cos(az) * lean] }));
  }
  g.add(cup);
  return bake(g);
}

// White Chinese tea pot (blue band, spout toward +X) with two small cups of tea on an
// oval lacquer tray. 0.3 wide (x), 0.2 deep, 0.115 tall; origin on the surface under its centre.
export function teaPot() {
  const W = C.ceramic, B = C.ceramicBlue, L = P.lacquer, Ld = darken(P.lacquer, 0.3), g = group([], null, 'teaPot');
  const trayGeo = lathe([[0, 0, Ld], [0.135, 0, Ld], [0.148, 0.008, Ld], [0.15, 0.017, L], [0.144, 0.019, L], [0.134, 0.01, L], [0, 0.01, L]], 20);
  trayGeo.scale(1, 1, 0.2 / 0.3);
  trayGeo.computeVertexNormals();
  g.add(part(trayGeo, null, 'gloss'));
  const pot = group([], { p: [-0.05, 0.01, -0.01], s: 0.86 });
  pot.add(part(lathe([
    [0, 0, W], [0.036, 0, W], [0.04, 0.004, W], [0.06, 0.022, W], [0.068, 0.04, W], [0.068, 0.04, B], [0.0675, 0.052, B], [0.0675, 0.052, W],
    [0.063, 0.068, W], [0.048, 0.083, W], [0.038, 0.087, W], [0.038, 0.087, B], [0.04, 0.091, B], [0.03, 0.098, W], [0.012, 0.103, W], [0, 0.104, W],
  ], 16), null, 'gloss'));
  pot.add(part(sph(0.011, 8, 5), B, 'gloss', { p: [0, 0.112, 0] }));
  pot.add(part(sweep([[0.052, 0.034, 0], [0.085, 0.048, 0], [0.1, 0.076, 0], [0.111, 0.088, 0]], { rx: (t) => lerp(0.015, 0.0085, t), radial: 6, tubular: 6 }), W, 'gloss'));
  pot.add(part(torus(0.029, 0.0068, 5, 10, Math.PI), W, 'gloss', { p: [-0.062, 0.05, 0], r: [0, 0, Math.PI / 2] }));
  g.add(pot);
  const T = P.tea;
  const cup = () => lathe([[0, 0, W], [0.015, 0, W], [0.017, 0.004, W], [0.027, 0.03, W], [0.027, 0.03, B], [0.029, 0.037, B], [0.027, 0.038, W], [0.0255, 0.032, W], [0.0255, 0.032, T], [0, 0.031, T]], 12);
  g.add(part(cup(), null, 'gloss', { p: [0.075, 0.01, 0.042] }));
  g.add(part(cup(), null, 'gloss', { p: [0.092, 0.01, -0.03] }));
  return bake(g);
}

// A stack of n (1..7) blue-rimmed rice bowls: 0.19 across, about 0.08 + 0.034 per bowl
// tall; origin on the surface under its centre. userData.topY = top rim height.
export function bowlStack(n = 5) {
  n = Math.max(1, Math.min(7, Math.round(n)));
  const s = crockStack(n, 0.095, true, n > 5 ? 16 : n > 4 ? 20 : 24); // tall stacks trade roundness for budget
  const g = group([part(s.geo, null, 'gloss')], null, 'bowlStack');
  g.userData.topY = s.topY;
  return bake(g);
}

// Clipboard of handwritten order chits propped up to face the cook, a pen beside it.
// 0.24 wide (x), 0.22 deep, 0.14 tall; origin on the surface under its centre.
export function orderPad() {
  const R = rng(31), w = 0.17, h = 0.24, lean = 0.5;
  const pad = group([], { p: [-0.03, 0.006, 0.1], r: [-Math.PI / 2 + lean, 0, 0] });
  // built upright in XY (bottom edge at y = 0, face toward +Z), then laid back
  pad.add(part(rbox(w, h, 0.012, 0.005, 1), C.wood, 'soft', { p: [0, h / 2, 0] }));
  pad.add(part(rbox(w - 0.03, h - 0.06, 0.012, 0.003, 1), C.paper, 'matte', { p: [0, h / 2 - 0.018, 0.01] }));
  pad.add(part(rbox(w - 0.03, h - 0.07, 0.004, 0.0015, 1), P.chitYellow, 'matte', { p: [0.004, h / 2 - 0.02, 0.019], r: [0, 0, 0.05] }));
  pad.add(part(rbox(w - 0.035, h - 0.085, 0.004, 0.0015, 1), P.chitPink, 'matte', { p: [-0.003, h / 2 - 0.03, 0.0235], r: [0, 0, -0.03] }));
  for (let i = 0; i < 5; i++) { // scribbled lines, the last one a red total
    const lw = lerp(0.055, 0.11, R()), last = i === 4;
    pad.add(part(box(lw, 0.008, 0.002), last ? C.lanternRed : P.pencil, 'matte', { p: [-0.06 + lw / 2 + (last ? 0.03 : 0), h - 0.105 - i * 0.024, 0.0262], r: [0, 0, -0.03 + (R() - 0.5) * 0.05] }));
  }
  pad.add(part(rbox(0.09, 0.03, 0.02, 0.008, 1), C.steelDark, 'metal', { p: [0, h - 0.02, 0.016] }));
  pad.add(part(torus(0.016, 0.004, 4, 10, Math.PI), C.steel, 'metal', { p: [0, h - 0.004, 0.012] }));
  const g = group([pad], null, 'orderPad');
  // wedge that props it, and a ball pen lying beside
  g.add(part(rbox(0.1, 0.1, 0.012, 0.004, 1), C.woodDark, 'soft', { p: [-0.03, 0.05, -0.065], r: [0.35, 0, 0] }));
  const ink = new THREE.Color(P.pen), capC = new THREE.Color(C.cream), tipC = new THREE.Color(C.charcoal), penL = 0.14;
  const pen = paintFn(cyl(0.007, 0.007, penL, 6), (x, y) => (y > penL * 0.32 ? ink : y < -penL * 0.42 ? tipC : capC));
  g.add(part(pen, null, 'gloss', { p: [0.095, 0.008, 0.03], r: [Math.PI / 2, 0, 0.35] }));
  return bake(g);
}

// Steel ice bucket with two plain green bottles. 0.28 across, 0.31 tall; origin on the
// surface under its centre.
export function beerBucket() {
  const R = rng(41), st = lighten(C.steel, 0.2), hi = lighten(C.steel, 0.55), g = group([], null, 'beerBucket');
  g.add(part(lathe([
    [0, 0, st], [0.09, 0, st], [0.096, 0.006, st], [0.112, 0.085, hi], [0.128, 0.165, st], [0.135, 0.169, hi], [0.136, 0.176, hi],
    [0.129, 0.179, hi], [0.123, 0.172, st], [0.119, 0.15, st], [0, 0.15, st],
  ], 18), null, 'metal'));
  for (const sx of [-1, 1]) g.add(part(torus(0.024, 0.0048, 4, 8), C.steelDark, 'metal', { p: [sx * 0.137, 0.125, 0], r: [0, Math.PI / 2, 0] }));
  for (let i = 0; i < 5; i++) { // ice cubes heaped around the bottles
    const a = (i / 5) * TAU + 0.5, d = i < 4 ? 0.074 : 0.01, size = lerp(0.05, 0.062, R());
    g.add(part(rbox(size, size * 0.85, size, 0.014, 1), i % 2 ? P.ice : lighten(P.ice, 0.6), 'gloss', { p: [Math.cos(a) * d, 0.16 + R() * 0.012, Math.sin(a) * d + (i < 4 ? 0 : 0.07)], r: [R() * 0.8, R() * 3, R() * 0.8] }));
  }
  const G = P.bottleGreen, Gd = darken(P.bottleGreen, 0.25), cap = C.gold;
  const bottle = () => lathe([
    [0, 0, Gd], [0.029, 0, Gd], [0.032, 0.005, G], [0.032, 0.12, G], [0.028, 0.146, G], [0.0145, 0.186, G], [0.0125, 0.228, G],
    [0.0125, 0.228, cap], [0.0155, 0.231, cap], [0.0155, 0.241, cap], [0, 0.243, cap],
  ], 10);
  g.add(part(bottle(), null, 'gloss', { p: [-0.038, 0.07, 0.012], r: [0.14, 0, 0.24] }));
  g.add(part(bottle(), null, 'gloss', { p: [0.042, 0.06, -0.014], r: [-0.12, 0, -0.3] }));
  return bake(g);
}

/* ============================================================== the yard */

const X0 = -9, X1 = 9, Z_BACK = -9, Z_NEAR = 3.5; // ground extent
const WALL_Z = -6.2; // front face of the restaurant's back wall (the menu wall)
const DRAIN_Z = -6.5; // yard-side edge of the monsoon drain along the road
const DRAIN_W = 0.3;
const KERB_Z = -8.45; // far kerb of the road
const SHOP_Z = -8.7; // shophouse fronts across the road
const PAVE_Y = 0.1; // far pavement height above the road
const HOUSE_W = 3.6;
const ROOF_Y = 3.6; // underside of the yard's rafters
const BAY_X = 2.65; // the centre bay is open to the sky between x = ±BAY_X
const ROOF_X = 6.7; // outer edge of the two roofed side bays
const ROOF_Z0 = -5.9, ROOF_Z1 = -2.0; // far and near rafter lines
const LANTERN_X = 1.95; // the lantern strings run front to back at x = ±LANTERN_X, outside a phone's view of the customers

// Lit (not glowing) yard surfaces are painted already pulled toward P.night by k.
const dusk = (color, k) => mix(color, P.night, k);
const MID = 0.2; // the dining area: close to the stall, under the tubes
const FAR = 0.42; // the far end and the road

// The shophouses across the road, left to right (centre x, look).
const HOUSES = [
  { x: -6.2, wall: P.pink, shutter: 0x2f8f86, lit: true, windows: 3 },
  { x: -2.6, wall: P.mint, shutter: P.timber, lit: false, windows: 2 },
  { x: 1.0, wall: P.butter, shutter: 0x3f7d4f, lit: false, windows: 3, sign: '南洋茶室' }, // a coffee shop across the road, closed for the night
  { x: 4.6, wall: P.sky, shutter: 0x2c4f8e, lit: true, windows: 2 },
  { x: 7.7, w: 2.6, wall: P.lilac, shutter: 0x9a4a38, lit: false, windows: 2 },
];

// Round tables: [x, z], seat angles (0 = +X, PI / 2 = toward the stall), what is on top.
// Seats are left out where a chair would stand in the clear lane behind the customers.
const TABLES = [
  { at: [0, -4.8], seats: [0.25, 1.3, 2.35, 3.4, 4.45], top: 'tea' },
  { at: [-2.15, -3.3], seats: [-0.4, 1.3, 2.4, 3.5, 4.6], top: 'bowls' },
  { at: [2.15, -3.4], seats: [0.75, 1.85, 3.55, 4.7, 5.9], top: 'tea' },
  { at: [4.7, -3.9], seats: [0.3, 1.9, 3.4, 5.0], top: 'bowls' },
  { at: [-4.8, -3.8], seats: [0.1, 1.6, 3.2, 4.8], top: 'tea' },
];
const TANK = { at: [1.62, -5.45], ry: -0.16 };
const FAN = { at: [-1.8, -5.35], ry: 0.55 };
const ALTAR = [0.82, -5.98];
const CRATES = [-1.0, -5.93];
const OLD_CART = [1.5, -7.45];
const WALL_X = [-2.55, 0.45]; // the menu wall; the yard opens to the road right of it, up to GATE_X
const GATE_X = 3.3;

// Puddles [x, z, radius]: none in the plain patch around the stall.
const PUDDLES = [[-1.15, -3.75, 0.42], [1.2, -3.6, 0.36], [3.4, -2.3, 0.6], [-3.7, -1.9, 0.55], [-5.6, -0.4, 0.7], [5.3, 1.5, 0.7], [2.5, -7.3, 0.6], [-2.2, -7.5, 0.5]];

/* ------------------------------------------------------------ yard helpers */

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
    dark = Math.max(0.3, dark);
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
    if (!kind) { o.material.color.lerp(night, amount); return; } // painted boards and signs
    const col = o.geometry.attributes.color.array;
    for (let i = 0; i < col.length; i += 3) {
      col[i] = lerp(col[i], night.r, amount); col[i + 1] = lerp(col[i + 1], night.g, amount); col[i + 2] = lerp(col[i + 2], night.b, amount);
    }
  });
}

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

// Round red lantern hanging from its top (origin), 0.46 tall with the tassel. All 'glow':
// it is its own light.
function yardLantern() {
  const D0 = P.lanternDeep, L0 = P.lanternLit, gold = dusk(C.gold, 0.15);
  return group([
    part(lathe([[0.045, -0.04, D0], [0.11, -0.065, D0], [0.165, -0.135, L0], [0.178, -0.2, L0], [0.165, -0.265, L0], [0.11, -0.335, D0], [0.045, -0.36, D0]], 10), null, 'glow'),
    part(cyl(0.055, 0.055, 0.04, 8), gold, 'glow', { p: [0, -0.035, 0] }),
    part(cyl(0.055, 0.055, 0.035, 8), gold, 'glow', { p: [0, -0.365, 0] }),
    part(cyl(0.018, 0.007, 0.09, 5), dusk(C.gold, 0.3), 'glow', { p: [0, -0.425, 0] }),
  ]);
}

const FESTOON = [C.bulb, C.lanternRed, C.bulb, C.plasticGreen, C.bulb, C.plasticYellow, C.bulb, 0x4f9bff];
const festoonBulb = (i) => group([part(sph(0.055, 6, 4), FESTOON[i % FESTOON.length], 'glow', { p: [0, -0.07, 0] })]);

/* ----------------------------------------------------------------- ground */

// True inside the patch around the stall that must stay plain.
const nearStall = (x, z, pad = 0) => Math.abs(x) < 1.7 + pad && z > -1.5 - pad;

function yardGround(R, lit) {
  const g = group([], null, 'ground');
  const roadZ = DRAIN_Z - DRAIN_W;

  // the cement yard: worn blotches, darker toward the drain, and the painted light pools
  const yard = grid(X0, X1, DRAIN_Z, Z_NEAR, 0.4);
  paintFn(yard, (x, y, z) => {
    const blotch = nearStall(x, z, 0.4) ? 0 : Math.sin(x * 1.9 + 0.7) * Math.cos(z * 2.1 + 1.1) * 0.5 + Math.sin((x - z) * 3.3) * 0.3;
    const damp = Math.max(0, 1 - (z - DRAIN_Z) / 1.2) * 0.35;
    return lit(darken(mix(P.cement, P.cementLight, 0.3 + blotch * 0.3), damp), x, z);
  });
  g.add(part(yard, null, 'soft'));
  // slab joints, outside the plain patch
  const joint = (x, z, w, d) => g.add(part(quad(w, d), lit(darken(P.cement, 0.4), x, z).getHex(), 'matte', { p: [x, 0.003, z] }));
  for (const x of [-5.9, -2.6, 2.6, 5.9]) for (let z = DRAIN_Z + 0.75; z < Z_NEAR; z += 1.5) joint(x, z, 0.035, 1.5);
  for (let x = X0 + 0.75; x < X1; x += 1.5) joint(x, -3.35, 1.5, 0.035);

  // monsoon drain between yard and road: open channel, slab bridge where people walk in
  const dz = DRAIN_Z - DRAIN_W / 2;
  g.add(part(quad(X1 - X0, DRAIN_W), 0x0d0c12, 'matte', { p: [0, 0.002, dz] }));
  for (const z of [DRAIN_Z + 0.04, roadZ - 0.04]) g.add(part(box(X1 - X0, 0.05, 0.08), dusk(C.concrete, FAR + 0.1), 'matte', { p: [0, 0.025, z] }));
  for (let x = WALL_X[1] + 0.35; x < GATE_X; x += 0.5) {
    g.add(part(box(0.46, 0.06, DRAIN_W + 0.1), lit(dusk(C.concrete, FAR), x, dz).getHex(), 'matte', { p: [x, 0.03, dz] }));
    g.add(part(box(0.3, 0.02, 0.05), 0x0d0c12, 'matte', { p: [x, 0.055, dz] }));
  }
  // floor trap in the yard
  const trap = group([part(rbox(0.5, 0.02, 0.5, 0.008, 1), 0x4a4650, 'soft', { p: [0, 0.008, 0] })], { p: [3.1, 0, -4.9] });
  for (let i = 0; i < 4; i++) trap.add(part(box(0.06, 0.012, 0.38), 0x0c0b10, 'matte', { p: [-0.165 + i * 0.11, 0.018, 0] }));
  g.add(trap);

  // puddles: a wet dark edge, a night-blue sheet and a smear where a lamp reflects
  for (const [px, pz, pr] of PUDDLES) {
    const road = pz < DRAIN_Z, floor = road ? P.asphalt : P.cement;
    const wet = lit(darken(floor, 0.3), px, pz).getHex(), sheet = lit(mix(floor, P.puddle, road ? 0.8 : 0.55), px, pz).getHex();
    const geo = lathe([[1, 0, wet], [0.74, 0, sheet], [0, 0, sheet]], 14), pos = geo.attributes.position;
    const sx = pr * lerp(1.0, 1.5, R()), sz = pr * lerp(0.55, 0.8, R()), o = [R() * TAU, R() * TAU];
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getZ(i), pos.getX(i)), k = 1 + Math.sin(a * 2 + o[0]) * 0.16 + Math.sin(a * 3 + o[1]) * 0.12;
      pos.setXYZ(i, pos.getX(i) * sx * k, 0, pos.getZ(i) * sz * k);
    }
    const smear = lit(mix(P.puddle, R() < 0.5 ? P.lanternLit : P.lampCool, 0.3), px, pz).getHex();
    g.add(group([
      part(geo, null, 'gloss'),
      part(disc(1, 10), smear, 'gloss', { p: [sx * 0.1, 0.002, -sz * 0.08], s: [sx * 0.34, 1, sz * 0.16] }),
    ], { p: [px, 0.006, pz], r: [0, (R() - 0.5) * 0.8, 0] }));
  }

  // the road, a worn centre line, the far kerb and pavement
  const road = grid(X0, X1, KERB_Z, roadZ, 0.5);
  paintFn(road, (x, y, z) => lit(mix(P.asphalt, 0x3a3644, 0.25 + Math.sin(x * 1.7 + 1.3) * Math.cos(z * 2.3) * 0.15), x, z));
  g.add(part(road, null, 'soft'));
  for (let x = X0 + 0.9; x < X1; x += 1.9) g.add(part(quad(1.0, 0.08), lit(dusk(P.lineWhite, 0.62), x, (KERB_Z + roadZ) / 2).getHex(), 'soft', { p: [x, 0.004, (KERB_Z + roadZ) / 2] }));
  for (let i = 0, n = 24, w = (X1 - X0) / n; i < n; i++) {
    const x = X0 + (i + 0.5) * w;
    g.add(part(box(w, PAVE_Y + 0.03, 0.14), lit(dusk(i % 2 ? 0x2a2830 : 0xd9d4c8, 0.6), x, KERB_Z).getHex(), 'matte', { p: [x, (PAVE_Y + 0.03) / 2, KERB_Z] }));
  }
  g.add(part(quad(X1 - X0, KERB_Z - Z_BACK), dusk(C.concrete, 0.68), 'matte', { p: [0, PAVE_Y, (KERB_Z + Z_BACK) / 2] }));
  return g;
}

/* ------------------------------------------------------- dining furniture */

// Red monobloc plastic chair, 0.84 high, seat toward +Z.
function plasticChair() {
  const c = dusk(C.plasticRed, MID), shade = darken(c, 0.25);
  const g = group([
    part(rbox(0.38, 0.055, 0.38, 0.025, 1), c, 'soft', { p: [0, 0.42, 0] }),
    part(rbox(0.36, 0.44, 0.05, 0.024, 1), c, 'soft', { p: [0, 0.65, -0.185], r: [-0.14, 0, 0] }),
  ], null, 'chair');
  // the hand slot of the backrest, painted on both faces
  for (const s of [-1, 1]) g.add(part(quad(0.16, 0.06), darken(c, 0.6), 'matte', { p: [0, 0.77, -0.2 + s * 0.028], r: [s * Math.PI / 2 - 0.14, 0, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(part(cyl(0.028, 0.02, 0.41, 4, true), shade, 'soft', { p: [sx * 0.165, 0.2, sz * 0.165], r: [sz * 0.1, 0, -sx * 0.1] }));
  }
  return g;
}

// What stands on a table's lazy Susan (origin at the centre of the glass).
const TABLE_TOPS = {
  bare() { return []; },
  // tea pot, a ring of cups turned over, the chopstick tin and the tissue box
  tea() {
    const W = dusk(C.ceramic, MID * 0.5), Bl = dusk(C.ceramicBlue, MID * 0.5), items = [
      part(lathe([[0, 0, W], [0.06, 0, W], [0.1, 0.045, W], [0.1, 0.045, Bl], [0.102, 0.075, Bl], [0.102, 0.075, W], [0.085, 0.12, W], [0.05, 0.135, W], [0.05, 0.135, Bl], [0.02, 0.165, Bl], [0, 0.17, Bl]], 10), null, 'gloss', { p: [-0.08, 0, 0.02] }),
      part(cone(0.028, 0.13, 5), W, 'gloss', { p: [0.045, 0.085, 0.02], r: [0, 0, -1.0] }),
      part(torus(0.045, 0.012, 4, 8, Math.PI), W, 'gloss', { p: [-0.175, 0.075, 0.02], r: [0, 0, Math.PI / 2] }),
      part(cyl(0.05, 0.05, 0.12, 8), dusk(C.plasticRed, MID), 'soft', { p: [0.13, 0.06, -0.13] }),
      part(box(0.2, 0.08, 0.11), dusk(0xf2a0b4, MID), 'soft', { p: [-0.05, 0.04, -0.2], r: [0, 0.4, 0] }),
    ];
    for (let i = 0; i < 4; i++) items.push(part(cyl(0.028, 0.04, 0.045, 7), W, 'gloss', { p: [0.1 + Math.cos(i * 1.1 + 0.2) * 0.1, 0.022, 0.12 + Math.sin(i * 1.1 + 0.2) * 0.1] }));
    return items;
  },
  // two stacks of rice bowls, plates, the chopstick tin
  bowls() {
    return [
      part(crockStack(4, 0.085, true, 10).geo, null, 'gloss', { p: [-0.1, 0, -0.06] }),
      part(crockStack(3, 0.085, true, 10).geo, null, 'gloss', { p: [0.1, 0, -0.1] }),
      part(crockStack(4, 0.13, false, 10, C.lanternRed).geo, null, 'gloss', { p: [0.04, 0, 0.14] }),
      part(cyl(0.05, 0.05, 0.12, 8), dusk(C.plasticRed, MID), 'soft', { p: [-0.17, 0.06, 0.12] }),
    ];
  },
};

// Big round banquet table: red cloth hanging in soft folds, glass lazy Susan, chairs.
// Origin on the ground under its centre; the top is at y = 0.76, radius 0.62.
function roundTable(spec, R) {
  const r = 0.62, topY = 0.76, hem = 0.36, g = group([], null, 'table');
  const cloth = lathe([[r + 0.05, hem], [r + 0.046, hem + 0.05], [r + 0.028, topY - 0.18], [r + 0.006, topY - 0.03], [r - 0.02, topY], [0, topY]], 28);
  const pos = cloth.attributes.position, red = new THREE.Color(dusk(P.cloth, MID)), fold = new THREE.Color(dusk(darken(P.cloth, 0.35), MID)), c = new THREE.Color();
  const drop = (y) => Math.max(0, (topY - 0.03 - y) / (topY - hem));
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + Math.sin(Math.atan2(pos.getZ(i), pos.getX(i)) * 7) * 0.05 * drop(pos.getY(i));
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i), pos.getZ(i) * k);
  }
  cloth.computeVertexNormals();
  paintFn(cloth, (x, y, z) => c.copy(red).lerp(fold, (0.5 - Math.sin(Math.atan2(z, x) * 7) * 0.5) * drop(y)));
  g.add(part(cloth, null, 'matte'));
  for (let i = 0; i < 4; i++) {
    const a = i * (TAU / 4) + 0.5;
    g.add(part(cyl(0.022, 0.022, hem + 0.04, 5), 0x8a9098, 'gloss', { p: [Math.cos(a) * 0.42, (hem + 0.04) / 2, Math.sin(a) * 0.42] }));
  }
  if (spec.top !== 'bare') {
    // glass is opaque in this art style: a pale glossy disc, lighter on one side as its highlight
    const glassLo = dusk(darken(P.glass, 0.2), MID), glassHi = dusk(lighten(P.glass, 0.5), MID * 0.5);
    const susan = paintGrad(lathe([[0.1, 0], [0.36, 0.022], [0.37, 0.03], [0.36, 0.038], [0, 0.038]], 18), glassLo, glassHi, 'x');
    const turn = R() * TAU;
    g.add(part(susan, null, 'gloss', { p: [0, topY, 0], r: [0, turn, 0] }));
    g.add(group(TABLE_TOPS[spec.top](), { p: [0, topY + 0.038, 0], r: [0, turn, 0] }));
  }
  for (const a of spec.seats) {
    const d = lerp(0.95, 1.04, R());
    g.add(place(plasticChair(), { p: [Math.cos(a) * d, 0, Math.sin(a) * d], r: [0, Math.atan2(-Math.cos(a), -Math.sin(a)) + (R() - 0.5) * 0.5, 0] }));
  }
  return g;
}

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

// Live-seafood tank on a steel stand, front toward +Z: 1.5 wide, 0.55 deep, 1.72 tall.
// Returns { tank, fish: [{ node, range, speed, phase }] }: each fish node swims along the
// tank's own X axis.
function fishTank() {
  const w = 1.5, d = 0.55, standH = 0.78, h = 0.82, y0 = standH, steel = dusk(P.steelBlue, MID), g = group([], null, 'fishTank');
  // stand: steel angle frame with a shelf for the pump box and a pail
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(part(box(0.06, standH, 0.06), steel, 'soft', { p: [sx * (w / 2 - 0.03), standH / 2, sz * (d / 2 - 0.03)] }));
  g.add(part(box(w, 0.06, d), steel, 'soft', { p: [0, standH - 0.03, 0] }));
  g.add(part(box(w, 0.04, d), darken(steel, 0.2), 'soft', { p: [0, 0.22, 0] }));
  g.add(part(rbox(0.5, 0.3, 0.38, 0.03, 1), dusk(0xf1f0ea, MID), 'soft', { p: [-0.38, 0.39, 0] })); // styrofoam box
  g.add(part(cyl(0.16, 0.13, 0.3, 10), dusk(C.plasticBlue, MID), 'soft', { p: [0.36, 0.39, 0.02] }));
  // the water: one glowing block, deep teal at the bottom, with a sand bed and bubbles
  g.add(part(paintGrad(box(w - 0.04, h, d - 0.04), P.waterDeep, P.water, 'y', 0.8), null, 'glow', { p: [0, y0 + h / 2, 0] }));
  g.add(part(quad(w - 0.12, d - 0.12), P.waterTop, 'glow', { p: [0, y0 + h + 0.002, 0] }));
  g.add(part(box(w - 0.05, 0.09, 0.02), 0x6d8f78, 'glow', { p: [0, y0 + 0.06, d / 2 - 0.012] }));
  for (const [x, hh] of [[-0.55, 0.3], [-0.47, 0.2], [0.2, 0.24]]) g.add(part(cone(0.035, hh, 4), 0x1f8f5a, 'glow', { p: [x, y0 + 0.1 + hh / 2, d / 2 - 0.01], s: [1, 1, 0.3] }));
  for (let i = 0; i < 5; i++) g.add(part(sph(0.016 + (i % 2) * 0.008, 6, 4), 0xd8fff6, 'glow', { p: [0.56 + (i % 2) * 0.05, y0 + 0.2 + i * 0.12, d / 2] }));
  // dark frame around the glass, a light hood along the back
  for (const y of [y0 + 0.01, y0 + h]) g.add(part(box(w, 0.05, 0.05), darken(steel, 0.45), 'soft', { p: [0, y, d / 2 - 0.02] }));
  for (const sx of [-1, 1]) {
    g.add(part(box(0.05, h, 0.05), darken(steel, 0.45), 'soft', { p: [sx * (w / 2 - 0.025), y0 + h / 2, d / 2 - 0.02] }));
    g.add(part(box(0.04, 0.05, d), darken(steel, 0.45), 'soft', { p: [sx * (w / 2 - 0.02), y0 + h, 0] }));
  }
  g.add(part(box(w, 0.05, 0.05), darken(steel, 0.45), 'soft', { p: [0, y0 + h, -d / 2 + 0.025] }));
  g.add(part(rbox(w - 0.1, 0.07, 0.16, 0.02, 1), darken(steel, 0.3), 'soft', { p: [0, y0 + h + 0.06, -d / 2 + 0.1] }));
  g.add(part(box(w - 0.2, 0.02, 0.1), 0xe6fff8, 'glow', { p: [0, y0 + h + 0.022, -d / 2 + 0.11] }));

  const zf = d / 2 + 0.03;
  const swimmers = [
    { fish: [[0.3, P.fishOrange, 0xffd9a0, false, 0, 0]], x: -0.05, y: 0.5, range: 0.4, speed: 0.5, phase: 0.4 },
    { fish: [[0.24, P.fishSilver, 0xf2f4f5, true, 0, 0], [0.17, P.fishSilver, 0xf2f4f5, true, -0.26, 0.09]], x: 0.3, y: 0.27, range: 0.22, speed: 0.36, phase: 2.6 },
    { fish: [[0.2, P.fishOrange, 0xffd9a0, false, 0, 0], [0.16, 0xff6a3a, 0xffc890, false, -0.2, -0.1]], x: -0.28, y: 0.68, range: 0.22, speed: 0.62, phase: 4.4 },
  ];
  const fish = swimmers.map((s) => {
    const node = group(s.fish.map(([len, body, belly, deep, dx, dy]) => place(tankFish(len, body, belly, deep), { p: [dx, dy, 0] })), { p: [s.x, y0 + s.y, zf] });
    g.add(dynamic(node, 'fish'));
    return { node, range: s.range, speed: s.speed, phase: s.phase };
  });
  return { tank: g, fish };
}

// One drink crate, 0.44 x 0.26 x 0.32, origin under its centre. open: bottles show on top.
function crate(color, open) {
  const c = dusk(color, MID), g = group([part(rbox(0.44, 0.26, 0.32, 0.03, 1), c, 'soft', { p: [0, 0.13, 0] })]);
  for (const sz of [-1, 1]) g.add(part(box(0.2, 0.05, 0.01), darken(c, 0.55), 'matte', { p: [0, 0.19, sz * 0.158] }));
  if (open) {
    g.add(part(quad(0.38, 0.26), darken(c, 0.6), 'matte', { p: [0, 0.262, 0] }));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const x = -0.135 + i * 0.09, z = -0.085 + j * 0.085;
      g.add(part(cyl(0.014, 0.03, 0.1, 5, true), dusk(i % 2 ? 0x8a4a22 : P.bottleGreen, MID * 0.5), 'gloss', { p: [x, 0.305, z] }));
      g.add(part(disc(0.017, 5), dusk(C.gold, MID * 0.5), 'gloss', { p: [x, 0.356, z] }));
    }
  }
  return g;
}

// Stacked drink crates against the wall (no brands): two columns, 0.95 wide, 1.06 tall.
function crateStack() {
  const g = group([], null, 'crates');
  [[C.plasticRed, C.plasticRed, C.plasticYellow, C.plasticRed], [C.plasticBlue, C.plasticRed, C.plasticBlue]].forEach((column, k) => {
    column.forEach((color, i) => g.add(place(crate(color, i === column.length - 1), { p: [(k - 0.5) * 0.48, i * 0.265, k * 0.03], r: [0, (i % 2 ? 0.05 : -0.04) * (k ? -1 : 1), 0] })));
  });
  return g;
}

// Big standing fan facing +Z, 1.5 tall. Returns { fan, blades }: blades spin about the
// node's own Z axis.
function standingFan() {
  const dark = dusk(0x39404a, MID), steel = dusk(0xaab3ba, MID), headY = 1.14, cageR = 0.36;
  const g = group([
    part(lathe([[0, 0], [0.3, 0], [0.32, 0.03], [0.28, 0.06], [0.06, 0.1], [0.045, 0.14]], 14), dark, 'soft'),
    part(cyl(0.032, 0.04, headY - 0.1, 8), steel, 'gloss', { p: [0, headY / 2 + 0.05, -0.1] }),
  ], null, 'fan');
  const head = group([
    part(capsule(0.1, 0.16, 4, 10), dark, 'soft', { p: [0, 0, -0.14], r: [Math.PI / 2, 0, 0] }),
    part(torus(cageR, 0.02, 5, 16), steel, 'gloss', { p: [0, 0, 0.07] }),
    part(torus(cageR, 0.02, 5, 16), steel, 'gloss', { p: [0, 0, -0.05] }),
    part(cyl(cageR, cageR, 0.012, 16, true), steel, 'gloss', { p: [0, 0, 0.01], r: [Math.PI / 2, 0, 0], s: [1, 9, 1] }),
    part(cyl(0.07, 0.07, 0.03, 10), dusk(C.plasticRed, MID), 'soft', { p: [0, 0, 0.09], r: [Math.PI / 2, 0, 0] }),
  ], { p: [0, headY, 0], r: [-0.22, 0, 0] });
  for (let i = 0; i < 4; i++) head.add(part(box(cageR * 2, 0.012, 0.012), steel, 'gloss', { p: [0, 0, 0.082], r: [0, 0, i * (Math.PI / 4)] }));
  const blades = group([part(cyl(0.06, 0.06, 0.06, 8), dark, 'soft', { r: [Math.PI / 2, 0, 0] })], { p: [0, 0, 0.02] });
  for (let i = 0; i < 3; i++) {
    const blade = sph(0.15, 8, 5);
    blade.scale(1, 0.62, 0.1);
    blade.translate(0.18, 0, 0);
    blades.add(part(blade, dusk(0x5fa8c8, MID), 'soft', { r: [0.3, 0, i * (TAU / 3)] }));
  }
  head.add(dynamic(blades, 'blades'));
  g.add(head);
  return { fan: g, blades };
}

/* ---------------------------------------------------------- far end & road */

// The hand-painted boards of the menu wall: [dish, price, board colour, paint colour].
const MENU = [
  ['清蒸鱼', 24, 0xb3261c, '#ffd76a'], ['肉骨茶', 15, 0xf2e6c4, '#b3261c'],
  ['咕噜肉', 14, 0xf2c94a, '#a3221a'], ['参巴虾', 16, 0xb3261c, '#fff1d6'],
  ['马来风光', 10, 0xf2e6c4, '#1f5f8f'], ['蛋炒饭', 9, 0xf2c94a, '#a3221a'],
];

// The restaurant's back wall with the menu boards, front face on z = 0, from x0 to x1,
// 2.5 tall: three rows of boards, the top one high enough to show above the stall's sign
// from the low title camera.
function menuWall(x0, x1) {
  const w = x1 - x0, h = 2.5, xc = (x0 + x1) / 2, g = group([], null, 'menuWall');
  const cream = new THREE.Color(dusk(P.wallCream, FAR)), green = new THREE.Color(dusk(P.wallGreen, FAR));
  g.add(part(paintFn(box(w, h, 0.16), (x, y) => (y < -h / 2 + 0.62 ? green : cream)), null, 'matte', { p: [xc, h / 2, -0.08] }));
  g.add(part(box(w + 0.08, 0.07, 0.24), dusk(P.plaster, FAR - 0.1), 'matte', { p: [xc, h + 0.035, -0.08] }));
  const bw = (w - 0.3) / 2, bh = 0.42;
  MENU.forEach(([dish, price, board, paint], i) => {
    const x = xc + (i % 2 ? 1 : -1) * (bw / 2 + 0.05), y = 2.2 - Math.floor(i / 2) * 0.52;
    g.add(part(rbox(bw, bh, 0.035, 0.012, 1), dusk(board, FAR - 0.22), 'soft', { p: [x, y, 0.018] }));
    const text = label(`${dish} RM${price}`, bh * 0.7, { px: 96, color: paint, padX: 0.08, padY: 0.04 });
    g.add(place(fitWidth(text, bw - 0.1), { p: [x, y, 0.038] }));
  });
  return g;
}

// A small red ground altar with offerings and two tiny lamps, facing +Z. 0.56 wide, 0.72 tall.
function altar() {
  const red = dusk(C.lanternRed, MID), deep = dusk(darken(C.lanternRed, 0.45), MID), gold = dusk(C.gold, MID * 0.5);
  const g = group([
    part(rbox(0.56, 0.1, 0.4, 0.02, 1), red, 'gloss', { p: [0, 0.05, 0] }),
    part(rbox(0.5, 0.46, 0.3, 0.02, 1), red, 'gloss', { p: [0, 0.31, -0.04] }),
    part(box(0.4, 0.36, 0.02), deep, 'matte', { p: [0, 0.31, 0.105] }),
    part(box(0.16, 0.26, 0.02), 0xd99a2c, 'glow', { p: [0, 0.32, 0.112] }), // the gilded tablet
    part(rbox(0.62, 0.07, 0.42, 0.02, 1), red, 'gloss', { p: [0, 0.57, -0.02], r: [0.08, 0, 0] }),
    part(box(0.62, 0.03, 0.02), gold, 'gloss', { p: [0, 0.545, 0.19] }),
    part(lathe([[0, 0], [0.045, 0], [0.06, 0.03], [0.055, 0.06], [0, 0.06]], 8), gold, 'gloss', { p: [0, 0.1, 0.14] }), // joss pot
  ], null, 'altar');
  for (const dx of [-0.02, 0, 0.022]) {
    g.add(part(cyl(0.004, 0.004, 0.16, 4), 0x8a3a2a, 'matte', { p: [dx, 0.23, 0.14 + dx], r: [dx * 4, 0, dx * 6] }));
    g.add(part(sph(0.009, 5, 4), 0xffb060, 'glow', { p: [dx * 1.6, 0.31, 0.14 + dx * 1.4] }));
  }
  for (const sx of [-1, 1]) {
    g.add(part(sph(0.042, 8, 6), dusk(0xf08a1c, MID * 0.5), 'gloss', { p: [sx * 0.13, 0.14, 0.15] })); // oranges
    g.add(part(cyl(0.018, 0.022, 0.1, 6), red, 'gloss', { p: [sx * 0.21, 0.15, 0.1] }));
    g.add(part(sph(0.04, 8, 6), 0xff5a2a, 'glow', { p: [sx * 0.21, 0.235, 0.1], s: [0.8, 1.3, 0.8] }));
  }
  return g;
}

// Glazed pot with a round bush. s = overall size.
function pottedPlant(R, s = 1, glaze = C.ceramicBlue) {
  const g = group([part(lathe([[0, 0], [0.14, 0], [0.2, 0.16], [0.21, 0.3], [0.18, 0.34], [0.15, 0.3], [0, 0.3]], 10), dusk(glaze, FAR - 0.25), 'gloss')], null, 'plant');
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + R() * 2;
    g.add(part(blob(lerp(0.17, 0.23, R()), { amp: 0.2, seed: Math.floor(R() * 99) + 1, ws: 8, hs: 6 }), dusk(mix(C.leaf, C.chive, R()), FAR - 0.06), 'soft', { p: [Math.cos(a) * 0.1, 0.46 + i * 0.13, Math.sin(a) * 0.1] }));
  }
  return place(g, { s });
}

// Upright glass-door drinks chiller glowing against the wall, front toward +Z.
function drinksChiller() {
  const body = dusk(0xe9ecee, FAR - 0.1), g = group([part(rbox(0.8, 1.9, 0.6, 0.04, 1), body, 'soft', { p: [0, 0.95, 0] })], null, 'chiller');
  g.add(part(paintGrad(box(0.66, 1.3, 0.02), 0x9fd4e6, 0xe9fbff, 'y'), null, 'glow', { p: [0, 0.9, 0.3] }));
  const cans = [0xd9463a, 0xf0c040, 0x3f8fd0, 0x4fae6a, 0xe9e0c8, 0xff8a3c].map((hex) => new THREE.Color(hex));
  for (let r = 0; r < 4; r++) {
    g.add(part(tiles([-0.3, 0.36 + r * 0.31, 0.315], [0.6, 0, 0], [0, 0.2, 0], 6, 1, (iu) => cans[(iu + r * 2) % cans.length], 0.012), null, 'glow'));
    g.add(part(box(0.66, 0.025, 0.03), body, 'soft', { p: [0, 0.34 + r * 0.31, 0.31] }));
  }
  g.add(part(box(0.7, 0.26, 0.02), 0xd93a30, 'glow', { p: [0, 1.72, 0.3] }));
  return g;
}

// Horizontal stripes on a plane facing +Z, centred on the origin: reads as louvres / a roller shutter.
function louvres(w, h, n, color) {
  const a = new THREE.Color(color), b = new THREE.Color(lighten(color, 0.2));
  return tiles([-w / 2, -h / 2, 0], [w, 0, 0], [0, h, 0], 1, n, (iu, iv) => (iv % 2 ? a : b));
}

// A two-storey shophouse across the road, seen small and mostly from the first floor up.
// Origin: centre of its frontage on the pavement, front face on z = 0, going back toward -Z.
function farHouse(spec) {
  const w = spec.w || HOUSE_W, shopH = 2.3, top = 5.3, g = group([], null, 'shophouse');
  const wall = dusk(spec.wall, 0.34), trim = dusk(P.plaster, 0.32);
  const add = (geo, color, kind, t) => g.add(part(geo, color, kind, t));
  add(paintGrad(box(w, top, 0.3), mix(wall, P.lampWarm, 0.18), dusk(spec.wall, 0.56), 'y', 0.8), null, 'matte', { p: [0, top / 2, -0.15] });
  for (const s of [-1, 1]) add(box(0.26, top, 0.1), trim, 'matte', { p: [s * (w / 2 - 0.13), top / 2, 0.02] });
  add(box(w, 0.16, 0.42), trim, 'matte', { p: [0, top - 0.02, -0.06] });
  // the shop: lit and open, or shuttered for the night
  if (spec.lit) {
    add(paintGrad(box(w - 0.7, shopH - 0.1, 0.04), P.shopGlowDeep, dusk(P.shopGlow, 0.15), 'y'), null, 'glow', { p: [0, shopH / 2, 0.01] });
    for (const s of [-1, 1]) add(louvres(0.5, shopH - 0.2, 5, dusk(spec.shutter, 0.4)), null, 'matte', { p: [s * (w / 2 - 0.62), shopH / 2, 0.06], r: [0, s * -0.4, 0] });
  } else {
    add(louvres(w - 0.7, shopH - 0.1, 9, dusk(spec.shutter, 0.62)), null, 'matte', { p: [0, shopH / 2, 0.02] });
  }
  // tiled awning over the signboard beam
  add(box(w - 0.06, 0.08, 0.7), dusk(P.roofTile, 0.34), 'matte', { p: [0, shopH + 0.72, 0.28], r: [0.5, 0, 0] });
  // upstairs shutters, one of them ajar with a lamp on
  const n = spec.windows, ww = n === 3 ? 0.62 : 0.86, wh = 1.15, wy = shopH + 1.75;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (n === 3 ? 0.98 : w * 0.39), open = i === (spec.lit ? 0 : n - 1);
    add(box(ww + 0.16, wh + 0.14, 0.06), trim, 'matte', { p: [x, wy, 0.01] });
    if (open) add(paintGrad(box(ww, wh, 0.02), dusk(P.shopGlowDeep, 0.25), dusk(0xffb65c, 0.2), 'y'), null, 'glow', { p: [x, wy, 0.045] });
    else add(louvres(ww, wh, 7, dusk(spec.shutter, 0.32)), null, 'matte', { p: [x, wy, 0.05] });
  }
  if (spec.sign) {
    const text = label([...spec.sign].join(' '), 0.46, { px: 96, color: '#f0c253', bg: '#1f4a35', radius: 0.1, padX: 0.45, padY: 0.2 });
    add(box(text.geometry.parameters.width + 0.1, 0.54, 0.06), dusk(C.gold, 0.35), 'matte', { p: [0, shopH + 0.3, 0.2] });
    g.add(place(text, { p: [0, shopH + 0.3, 0.235] }));
  }
  return g;
}

// The player's stage-1 wok cart, parked across the road with its bulb still on: turquoise
// body, red-and-white awning, the yellow signboard. Cook's side toward +Z. Built at
// full size (the lead-in comment of stall.js has the numbers), the caller scales it down.
// Returns { cart, bulbAt: [x, y, z] } in the cart's own space.
function oldWokCart() {
  const k = FAR - 0.2, teal = dusk(P.cart, k), postZ = -0.4, g = group([], null, 'oldCart');
  g.add(part(rbox(2.6, 0.62, 0.9, 0.05, 1), teal, 'soft', { p: [0, 0.53, 0] }));
  g.add(part(rbox(2.62, 0.1, 0.92, 0.02, 1), dusk(C.cream, k), 'soft', { p: [0, 0.77, 0] }));
  g.add(part(rbox(2.72, 0.06, 1.0, 0.02, 1), dusk(0x919da8, k), 'soft', { p: [0, 0.87, 0] }));
  for (const sx of [-1, 1]) {
    g.add(part(torus(0.25, 0.05, 6, 14), 0x1b1920, 'soft', { p: [sx * 1.43, 0.3, -0.15], r: [0, Math.PI / 2, 0] }));
    g.add(part(cyl(0.2, 0.2, 0.04, 10), dusk(C.cream, k), 'soft', { p: [sx * 1.43, 0.3, -0.15], r: [0, 0, Math.PI / 2] }));
    g.add(part(cyl(0.045, 0.05, 1.85, 6), dusk(C.wood, k), 'soft', { p: [sx * 1.33, 1.82, postZ] }));
  }
  g.add(part(lathe([[0, 0.02], [0.2, 0.04], [0.36, 0.17], [0.34, 0.17], [0.2, 0.06], [0, 0.04]], 12), 0x1d1b20, 'soft', { p: [0, 0.9, 0.05] })); // its one wok
  // awning: chunky stripes sloping down toward the far side (shorter than the real one,
  // the shophouses stand right behind it)
  const n = 7, sw = 3.06 / n, len = 1.0, fall = 0.17, zMid = postZ + 0.08 - len / 2, yMid = 2.795 - fall / 2;
  const awning = group([], { p: [0, yMid, zMid], r: [-Math.atan2(fall, len), 0, 0] });
  for (let i = 0; i < n; i++) awning.add(part(box(sw, 0.04, len), dusk(i % 2 ? C.canvasWhite : C.canvasRed, k), 'matte', { p: [(i - (n - 1) / 2) * sw, 0, 0] }));
  g.add(awning);
  // yellow signboard on the far eave, leaning back (too far away for its characters)
  const sign = group([
    part(rbox(2.1, 0.42, 0.04, 0.03, 1), dusk(0xb3261c, k), 'soft', { p: [0, 0, -0.008] }),
    part(rbox(2.02, 0.34, 0.04, 0.02, 1), dusk(P.cartSign, 0.25), 'glow'),
  ], { p: [0, 2.795 - fall + 0.36, zMid - len / 2 + 0.12], r: [-0.42, 0, 0] });
  for (const x of [-0.5, 0, 0.5]) sign.add(part(rbox(0.26, 0.2, 0.01, 0.03, 1), dusk(0xc2241a, 0.2), 'glow', { p: [x, 0, 0.022] }));
  g.add(sign);
  const bulbAt = [0, 2.1, postZ];
  g.add(part(cyl(0.008, 0.008, 0.5, 4), 0x1b1920, 'soft', { p: [bulbAt[0], bulbAt[1] + 0.3, bulbAt[2]] }));
  g.add(part(sph(0.085, 8, 6), C.bulb, 'glow', { p: bulbAt }));
  return { cart: g, bulbAt };
}

/* -------------------------------------------------------------- the roof */

// Steel posts and rafters over the yard, zinc sheets over the two side bays (the centre
// bay stays open so the cameras, which look from above, can see the tables), and the
// fluorescent battens under them. Everything is at y >= ROOF_Y - 0.15.
function yardRoof() {
  const steel = dusk(P.steelBlue, FAR - 0.12), g = group([], null, 'roof');
  const zc = (ROOF_Z0 + ROOF_Z1) / 2, depth = ROOF_Z1 - ROOF_Z0;
  // Only the far rafter crosses the open bay: a beam nearer the stall would be a dark bar
  // across the cook's view. The near one stops at two bracket arms that carry the lanterns.
  g.add(part(box(ROOF_X * 2 + 0.2, 0.07, 0.05), steel, 'soft', { p: [0, ROOF_Y + 0.035, ROOF_Z0] }));
  for (const sx of [-1, 1]) {
    g.add(part(box(ROOF_X - BAY_X, 0.07, 0.05), steel, 'soft', { p: [sx * (ROOF_X + BAY_X) / 2, ROOF_Y + 0.035, zc] }));
    g.add(part(box(ROOF_X - LANTERN_X + 0.1, 0.07, 0.05), steel, 'soft', { p: [sx * (ROOF_X + LANTERN_X + 0.1) / 2, ROOF_Y + 0.035, ROOF_Z1] }));
  }
  for (const sx of [-1, 1]) for (const x of [BAY_X, ROOF_X]) {
    g.add(part(box(0.05, 0.07, depth), steel, 'soft', { p: [sx * x, ROOF_Y + 0.035, zc] }));
    for (const z of [ROOF_Z0, ROOF_Z1]) g.add(part(cyl(0.05, 0.05, ROOF_Y, 6), steel, 'soft', { p: [sx * x, ROOF_Y / 2, z] }));
  }
  const zinc = new THREE.Color(dusk(P.zinc, FAR - 0.14)), pale = new THREE.Color(dusk(P.zincLight, FAR - 0.2)), c = new THREE.Color();
  const sideW = ROOF_X - BAY_X + 0.3;
  for (const sx of [-1, 1]) {
    const sheet = corrugated(sideW, depth + 0.5, 20, 0.012, (x) => c.copy(zinc).lerp(pale, Math.abs(Math.sin(x * 2.3)) * 0.5));
    g.add(part(sheet, null, 'soft', { p: [sx * (BAY_X + sideW / 2 - 0.15), ROOF_Y + 0.26, zc], r: [0, 0, -sx * 0.07] }));
    g.add(part(box(sideW, 0.03, depth + 0.48), dusk(P.zincUnder, FAR), 'matte', { p: [sx * (BAY_X + sideW / 2 - 0.15), ROOF_Y + 0.235, zc], r: [0, 0, -sx * 0.07] }));
  }
  // battens: [x, z, length, along x?]
  for (const [x, z, len, alongX] of [[-BAY_X, -3.1, 1.2, false], [BAY_X, -3.1, 1.2, false], [-4.7, zc, 1.2, true], [4.7, zc, 1.2, true]]) {
    const r = alongX ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0];
    g.add(part(cyl(0.022, 0.022, len, 6), P.lampCool, 'glow', { p: [x, ROOF_Y - 0.06, z], r }));
    g.add(part(alongX ? box(len + 0.1, 0.04, 0.07) : box(0.07, 0.04, len + 0.1), steel, 'soft', { p: [x, ROOF_Y - 0.02, z] }));
  }
  return g;
}

/* ------------------------------------------------------------------- yard */

// The whole backdrop as ONE object. Origin = world origin, ground at y = 0, covering
// x -9..9 and z -9..3.5 (see the layout constants above).
//   seed: small variations only (puddle shapes, chair angles, plants); the layout is fixed.
//   calm: 0..1, extra pull of every lit surface toward night blue. Raise it if the
//         backdrop competes with the counter, use 0 for a daytime stage.
// userData.update(t, dt): fish drift in the tank, lanterns and bulbs sway, the fan turns
// slowly, lamp halos flicker a little.
export function daichowYard({ seed = 1, calm = 0.2 } = {}) {
  const R = rng(seed), root = group([], null, 'daichowYard');
  const back = group([], null, 'backdrop'), dining = group([], null, 'dining');
  const cartScale = 0.62, { cart, bulbAt } = oldWokCart();
  const cartBulb = [OLD_CART[0] + bulbAt[0] * cartScale, bulbAt[1] * cartScale, OLD_CART[1] + bulbAt[2] * cartScale];

  // fake light pools and contact shadows painted into the ground
  const lights = [
    [-3.3, -3.4, 3.4, P.lampCool, 0.9], [3.3, -3.4, 3.4, P.lampCool, 0.9], [0, -4.4, 2.6, P.lampCool, 0.5],
    [-LANTERN_X, -4.0, 2.2, C.lanternRed, 0.45], [LANTERN_X, -4.0, 2.2, C.lanternRed, 0.45],
    [TANK.at[0] - 0.2, TANK.at[1] + 0.8, 1.9, P.water, 1.3], [ALTAR[0], ALTAR[1] + 0.4, 1.0, C.lanternRed, 0.9],
    [cartBulb[0], cartBulb[2] + 0.4, 1.9, C.bulb, 2.2], [HOUSES[0].x, SHOP_Z + 0.3, 2.8, P.shopGlow, 1.2], [HOUSES[3].x, SHOP_Z + 0.3, 2.8, P.shopGlow, 1.2],
  ];
  const shades = TABLES.map(({ at }) => [at[0], at[1], 1.15, 0.5]);
  shades.push([TANK.at[0], TANK.at[1], 1.0, 0.5], [CRATES[0], CRATES[1], 0.7, 0.45], [OLD_CART[0], OLD_CART[1], 1.2, 0.5]);
  const lit = groundLighting(lights, shades);
  back.add(yardGround(R, lit));

  // far end: the menu wall, plain wall beyond the gate and to the far left, the altar,
  // plants at the gate, a chiller for wide screens
  back.add(place(menuWall(WALL_X[0], WALL_X[1]), { p: [0, 0, WALL_Z] }));
  const cream = new THREE.Color(dusk(P.wallCream, FAR + 0.06)), green = new THREE.Color(dusk(P.wallGreen, FAR + 0.06));
  for (const [x0, x1] of [[X0, WALL_X[0]], [GATE_X, X1]]) {
    back.add(part(paintFn(box(x1 - x0, 2.5, 0.16), (x, y) => (y < -0.63 ? green : cream)), null, 'matte', { p: [(x0 + x1) / 2, 1.25, WALL_Z - 0.08] }));
    back.add(part(box(x1 - x0, 0.07, 0.24), dusk(P.plaster, FAR), 'matte', { p: [(x0 + x1) / 2, 2.535, WALL_Z - 0.08] }));
  }
  back.add(place(altar(), { p: [ALTAR[0], 0, ALTAR[1]], r: [0, -0.12, 0] }));
  back.add(place(pottedPlant(R, 1.25, C.enamelGreen), { p: [GATE_X - 0.25, 0, WALL_Z + 0.05] }));
  back.add(place(pottedPlant(R, 1.15, 0x8a4a2c), { p: [-3.2, 0, WALL_Z + 0.35] }));
  back.add(place(pottedPlant(R, 1.1, C.ceramicBlue), { p: [4.1, 0, WALL_Z + 0.35] }));
  back.add(place(drinksChiller(), { p: [5.4, 0, WALL_Z + 0.34] }));

  // across the road: shophouses, the old cart parked by the coffee shop
  for (const h of HOUSES) back.add(place(farHouse(h), { p: [h.x, PAVE_Y, SHOP_Z] }));
  back.add(part(box(1.2, 5.3, 0.3), dusk(P.plaster, 0.6), 'matte', { p: [X0 + 0.4, 2.65, SHOP_Z - 0.15] }));
  back.add(place(cart, { p: [OLD_CART[0], 0, OLD_CART[1]], s: cartScale }));
  back.add(yardRoof());
  still(back);

  // the dining yard: these are the only things that cast shadows
  for (const spec of TABLES) dining.add(place(roundTable(spec, R), { p: [spec.at[0], 0, spec.at[1]] }));
  const { tank, fish } = fishTank();
  dining.add(place(tank, { p: [TANK.at[0], 0, TANK.at[1]], r: [0, TANK.ry, 0] }));
  dining.add(place(crateStack(), { p: [CRATES[0], 0, CRATES[1]], r: [0, -0.1, 0] }));
  const { fan, blades } = standingFan();
  dining.add(place(fan, { p: [FAN.at[0], 0, FAN.at[1]], r: [0, FAN.ry, 0] }));
  for (let i = 0; i < 3; i++) dining.add(place(plasticChair(), { p: [-3.45, i * 0.13, WALL_Z + 0.42], r: [0, 0.3, 0] })); // spare chairs, stacked
  root.add(back, dining);

  // overhead: lantern strings down both sides of the open bay, festoon bulbs across it
  const strings = [
    hangingString([-LANTERN_X, ROOF_Y, ROOF_Z1], [-LANTERN_X, ROOF_Y, ROOF_Z0], 0.18, 5, yardLantern, 'lanterns-left'),
    hangingString([LANTERN_X, ROOF_Y, ROOF_Z1], [LANTERN_X, ROOF_Y, ROOF_Z0], 0.18, 5, yardLantern, 'lanterns-right'),
    hangingString([-BAY_X, ROOF_Y, ROOF_Z0], [BAY_X, ROOF_Y, ROOF_Z0], 0.1, 13, festoonBulb, 'festoon'), // shallow: the coffee shop's sign shows under it
  ];
  for (const s of strings) root.add(s);

  // halos: [x, y, z, colour, size, opacity]
  const tankFront = new THREE.Vector3(0, 1.2, 0.4).applyAxisAngle(UP, TANK.ry);
  const halos = [
    [TANK.at[0] + tankFront.x, tankFront.y, TANK.at[1] + tankFront.z, P.water, 2.4, 0.34],
    [ALTAR[0], 0.4, ALTAR[1] + 0.25, 0xff5a2a, 1.0, 0.4],
    [-LANTERN_X, ROOF_Y - 0.4, -3.9, C.lanternRed, 3.2, 0.2],
    [LANTERN_X, ROOF_Y - 0.4, -3.9, C.lanternRed, 3.2, 0.2],
    [-3.4, ROOF_Y - 0.2, -3.3, P.lampCool, 3.4, 0.2],
    [3.4, ROOF_Y - 0.2, -3.3, P.lampCool, 3.4, 0.2],
    [cartBulb[0], cartBulb[1], cartBulb[2], C.bulb, 1.3, 0.55],
  ].map(([x, y, z, color, size, opacity], i) => {
    const sprite = glow(color, size, opacity, { p: [x, y, z] });
    root.add(sprite);
    return { sprite, opacity, phase: i * 1.7 };
  });

  bake(root);
  calmDown(root, calm);

  // rest poses of everything that moves (bake() re-parents dynamic nodes under root)
  const stringRest = strings.map((s) => s.quaternion.clone()), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  const bladesRest = blades.quaternion.clone(), turn = new THREE.Quaternion();
  const swimmers = fish.map((f) => ({ ...f, home: f.node.position.clone(), rest: f.node.quaternion.clone(), along: X.clone().applyQuaternion(f.node.quaternion) }));
  root.userData.update = (t) => {
    strings.forEach((s, i) => {
      const a = Math.sin(t * (0.55 + i * 0.07) + i * 1.9) * 0.06 + Math.sin(t * 1.3 + i) * 0.02;
      s.quaternion.copy(stringRest[i]).multiply(turn.setFromAxisAngle(X, a));
    });
    blades.quaternion.copy(bladesRest).multiply(turn.setFromAxisAngle(Z, t * 2.4));
    for (const f of swimmers) {
      // to and fro along the glass; near each end the fish swings round through the depth of the tank
      const a = t * f.speed + f.phase, heading = Math.tanh(Math.cos(a) * 3.5);
      f.node.position.copy(f.home).addScaledVector(f.along, Math.sin(a) * f.range);
      f.node.position.y += Math.sin(a * 2.3 + f.phase) * 0.035;
      f.node.quaternion.copy(f.rest).multiply(turn.setFromAxisAngle(UP, (1 - heading) * Math.PI / 2));
    }
    for (const h of halos) {
      // slow breathing plus a faint mains shimmer; never a hard blink
      h.sprite.material.opacity = h.opacity * (0.92 + 0.06 * Math.sin(t * 2.1 + h.phase) + 0.03 * Math.sin(t * 13.7 + h.phase * 3));
    }
  };
  root.userData.update(0, 0);
  return root;
}

/* -------------------------------------------------------------------- dev */

// Dev only: yard + counter + frame + props with plain stand-ins for the customers, the
// four cooking stations and the twelve trays, to judge the set from the game cameras.
export function _devDaichow(opts) {
  const Y = D.counterY, g = group([], null, 'devDaichow');
  const yard = daichowYard(opts), frame = daichowFrame();
  g.add(yard, daichowCounter(), frame);
  const put = (o, x, y, z, ry = 0) => { g.add(place(o, { p: [x, y, z], r: [0, ry, 0] })); return o; };

  const standIns = group([], null, 'stand-ins');
  D.customerX.forEach((x, i) => standIns.add(part(capsule(0.3, 1.0, 6, 14), C.cloth[[2, 4, 8][i]], 'soft', { p: [x, 0.8, D.customerZ] })));
  const types = ['wok', 'wok', 'claypot', 'steamer'], look = { wok: C.iron, claypot: 0x8a5a3c, steamer: C.bamboo };
  stationLayout(types).forEach((x, i) => standIns.add(part(box(STATION_WIDTH[types[i]], 0.25, D.stationD), look[types[i]], 'soft', { p: [x, Y + 0.125, D.wokZ] })));
  g.add(bake(standIns));
  for (const z of D.trayZ) for (const x of trayColumns(6)) put(tray({ w: trayWidth(6) }), x, Y, z);

  put(chilliSaucer(), -1.2, Y, D.passZ);
  put(bowlStack(5), -0.43, Y, D.passZ);
  put(orderPad(), 0, Y, D.passZ + 0.02);
  put(teaPot(), 0.43, Y, D.passZ);
  put(beerBucket(), 1.2, Y, D.passZ);

  g.userData.update = (t, dt) => { yard.userData.update(t, dt); frame.userData.update(t, dt); };
  return g;
}

// Dev only: the worktop under the things that will stand on it (steel tray, black wok,
// clay-brown, bamboo and food colours), to check that each of them reads against it.
export function _devWorktop() {
  const Y = D.counterY, g = group([daichowCounter()], null, 'devWorktop');
  const put = (o, x, z) => g.add(place(o, { p: [x, Y, z] }));
  put(wok(), -0.86, D.wokZ);
  put(tray(), -0.86, 1.2);
  const samples = group([
    part(lathe([[0, 0], [0.16, 0], [0.2, 0.1], [0.2, 0.15], [0.17, 0.16], [0, 0.19]], 20), 0x8a5a3c, 'soft', { p: [0, Y, D.wokZ] }),
    part(cyl(0.255, 0.255, 0.16, 24), C.bamboo, 'soft', { p: [0.86, Y + 0.08, D.wokZ] }),
  ], null, 'samples');
  [0xfbf6e6, 0xf0cf7a, 0x3f9a3a, 0xd98a3a, 0xe0452a, 0x9a5a3c, 0x5a3a22, 0xcfd8dc, 0xe9c46a, 0xe4a39a].forEach((hex, i) => {
    samples.add(part(blob(0.09, { squash: 0.6, seed: i + 1 }), hex, 'gloss', { p: [-0.3 + (i % 5) * 0.35, Y + 0.05, 1.12 + Math.floor(i / 5) * 0.4] }));
  });
  g.add(bake(samples));
  return g;
}

// Dev only: the yard's pieces side by side, to judge each silhouette on its own.
export function _devYardProps() {
  const R = rng(3), { tank } = fishTank(), { fan } = standingFan(), { cart } = oldWokCart();
  const row = [roundTable(TABLES[0], R), tank, crateStack(), fan, altar(), pottedPlant(R, 1.2), yardLantern(), plasticChair(), drinksChiller(), place(cart, { s: 0.62 })];
  const xs = [-4.2, -2.0, -0.5, 0.6, 1.6, 2.5, 3.2, 3.9, 4.9, 6.6];
  row.forEach((o, i) => { o.position.x += xs[i]; if (i === 6) o.position.y = 0.6; });
  return bake(group(row, null, 'dev-yard-props'));
}
