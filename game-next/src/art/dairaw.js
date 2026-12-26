// Raw ingredients of stage 3 (大炒): what lies in nine of the twelve steel trays and
// what flies from a tray into a wok, the claypot or the steamer.
//   pile(id)        the raw ingredient filling a tray
//   bits(id, seed)  the handful that is thrown into a station
// Same contract and conventions as food.js (stage 1). The other three trays (egg, prawn,
// sambal) are food.js's.
//
// Reading distance: at six columns a tray is 60 px wide on a phone and is read in half a
// second, so a tray shows a few large things and the one clue that names them: the whole
// ginger root, the pineapple with its crown, the rack of ribs, the bowl of rice. Pale food
// lies in a coloured basket, the colour of its name tag (game/data-daichow.js). The trays
// that could be mixed up are kept apart on purpose:
//   sweetsour / stage 1's sambal   white sauce boat with a spout on purple, orange, a big lime
//                                  on the right  <->  round bowl on steel, dark red, chillies
//   pork / stage 1's egg           craggy golden cubes and a pig's head on dark slate  <->
//                                  smooth tan ovals in rows
//   pork / fried chicken           the same pig's head, and the pink and white stripes inside
//   kangkung / ginger              broad arrow-shaped leaves  <->  thin tubes with white ends
//                                  beside a knobbly root
// Food is only ever seen from above, so heaps, liquids, leaves and the fish are open top
// surfaces (sheet / ribbon below), as in food.js.
import { THREE, C, rng, lerp, clamp, TAU, part, group, place, bake, merge, sweep, blob, box, cyl, sph, slab, rbox, lathe, torus, disc, paintFn, paintGrad, mix, darken, lighten } from './kit.js';
import { tray } from './cookware.js';

// Base colours from the stage-3 colour sheet. The cooked versions of these ingredients
// (another module) start from exactly the same values, so raw and cooked match.
const S = {
  rice: 0xfbf6e6, kangkungLeaf: 0x3f9a3a, kangkungStem: 0x8fc45a, friedPork: 0xd98a3a,
  pineapple: 0xf7c531, capsicumGreen: 0x4caf50, capsicumRed: 0xd8362b, sweetSour: 0xe0452a,
  rib: 0xe4a39a, bone: 0xf3ead8, broth: 0x5a3a22, redDate: 0x8a1f1a, goji: 0xd94a2a,
  fish: 0xcfd8dc, fishBelly: 0xf2f4f5, ginger: 0xe9c46a, springOnion: 0x58a942,
};

// Shades, highlights and prop colours neither the sheet nor the kit palette has.
const L = {
  // what pale food lies in, so that it stands out: the colours of the name tags
  bowlBlue: 0x1f6fd1, basketSlate: 0x5f7390, basketPurple: 0x7440c4, basketRose: 0xe0559b, basketTeal: 0x0e9a94, basketLime: 0xa9cf3c,
  roseFloor: 0x4a1030, limeFloor: 0x24330f,
  riceShade: 0xd3d4d0, riceGap: 0x8f9cb4, riceLight: 0xffffff, paddle: 0xd99a52, paddleDark: 0xa8682c,
  leafDark: 0x2c7a30, leafLight: 0x62b84c, stemPale: 0xcfe6a0, stemHollow: 0x3f7a34, bundleShade: 0x1f5a2a, rubberBand: 0xe5342b,
  batterLight: 0xffc860, batterDark: 0x84400f, porkMeat: 0xc4705a, porkFat: 0xffe6bc, brass: 0xe0a83a,
  pig: 0xffa6bc, pigShade: 0xe06a8a, pigSnout: 0xf2688c,
  pineCore: 0xfff0a0, pineDeep: 0xe09a12, pineEye: 0xf4a51c, pineGroove: 0x7a4208, crownLight: 0x7cc24a, crownDark: 0x1f7a34,
  pepper: 0x2fa53a, pepperLight: 0x6fd05a, pepperDark: 0x14601f,
  sauceLight: 0xff9638, sauceOrange: 0xec7a00, sauceShine: 0xffac00, sauceEdge: 0xc25400, tomato: 0xe5321f, tomatoLight: 0xff6a45, limeRind: 0x3f9a2a, limeFlesh: 0xb9e04a, limePith: 0xf4ffd8,
  ribMeat: 0xc8403f, ribLight: 0xf08a80, ribFat: 0xffe8de, marrow: 0xc9705f, boneShade: 0xc9b79a,
  brothDeep: 0x4a2a12, brothLight: 0xb0743a, crock: 0x7a4422, crockRim: 0xe8c48a,
  dateLight: 0xd8452e, rootLight: 0xfff0c4, rootEdge: 0xb98d4f, anise: 0x4a200c, aniseLight: 0xb8692e, aniseSeed: 0xf0b45a,
  fishBack: 0x6f8a9e, fishFin: 0x8098aa, fishFinDark: 0x56708a, fishGill: 0x7b90a1, eyeWhite: 0xfffdf2, eyeBlack: 0x17181c,
  ice: 0xe4f4fb, iceShade: 0x8fc6e2,
  gingerLight: 0xf8e2a0, gingerSkin: 0xdca75a, gingerSkinLight: 0xf4cf8c, gingerRing: 0x94602a, gingerBud: 0xe89a7a, gingerCut: 0xffe25e,
  onionWhite: 0xffffff, onionPale: 0xc4e39a, onionDark: 0x3d8a34, onionHair: 0xd9c49a,
  chilli: 0xe22d1f, chilliSeed: 0xffc98a,
};

const UP = new THREE.Vector3(0, 1, 0);
const FLAT = () => 0;

/* ----------------------------------------------------------------- shapes */

// Footprints that food can cover. radius(a): outline distance at angle a;
// norm(x, z): 0 at the centre, 1 on the outline.
const round = (r) => ({ radius: () => r, norm: (x, z) => Math.hypot(x, z) / r });
// Irregular round outline for splashes and scoops: lobes that reach out to radius r at most.
function splat(r, seed, wobble = 0.14) {
  const R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU, k = r / (1 + wobble * 2.15);
  return {
    radius: (a) => k * (1 + wobble * Math.sin(a * 2 + p1) + wobble * 0.7 * Math.sin(a * 3 + p2) + wobble * 0.45 * Math.sin(a * 5 + p3)),
    norm: (x, z) => Math.hypot(x, z) / r,
  };
}

// A heap covering `area`: h high in the middle, `edge` high along the outline (a full
// tray has a rim of food, a loose heap has none). shoulder < 1: full and steep-sided;
// > 1: a gentle bell, which shows less flank to a camera that looks down at 48 degrees.
function heap(area, h, edge = 0, shoulder = 0.7) {
  return (x, z) => {
    const n = area.norm(x, z);
    return edge * clamp((1 - n) * 6) + (h - edge) * Math.pow(Math.max(0, 1 - n * n), shoulder);
  };
}

// n evenly spread, repeatable spots inside an area (sunflower spiral with jitter).
// inner / outer: fraction of the outline the spots stay between.
function spots(n, area, R, { inner = 0, outer = 0.85, phase = 0 } = {}) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = phase + i * 2.39996 + (R() - 0.5) * 0.6;
    const f = lerp(inner, outer, Math.sqrt((i + 0.5) / n)) * lerp(0.92, 1.06, R());
    const rho = area.radius(a) * f;
    out.push({ x: Math.cos(a) * rho, z: Math.sin(a) * rho, ry: R() * TAU });
  }
  return out;
}

const _n = new THREE.Vector3(), _q = new THREE.Quaternion();
// Put an object on a height field at (x, z): it leans with the slope and is turned by ry.
function sit(o, surf, x, z, { ry = 0, lift = 0, s = 1 } = {}) {
  const e = 0.012;
  _n.set(surf(x - e, z) - surf(x + e, z), 2 * e, surf(x, z - e) - surf(x, z + e)).normalize();
  o.position.set(x, surf(x, z) + lift, z);
  o.quaternion.setFromUnitVectors(UP, _n).multiply(_q.setFromAxisAngle(UP, ry));
  o.scale.setScalar(s);
  return o;
}

/* --------------------------------------------------------------- geometry */

// Cross-sections for ribbon(): [across (-1..1), up (0..1), normal across, normal up].
const PROFILE = {
  round: [[-1, -0.3, -0.8, 0.6], [0, 1, 0, 1], [1, -0.3, 0.8, 0.6]],
  flat: [[-1, -0.35, -0.85, 0.5], [-0.6, 1, -0.2, 1], [0.6, 1, 0.2, 1], [1, -0.35, 0.85, 0.5]],
};
const _P = new THREE.Vector3(), _T = new THREE.Vector3(), _S = new THREE.Vector3(), _N = new THREE.Vector3(), _col = new THREE.Color();

// A strip following a smooth curve through `points`, top side only: a stem, a leaf, a
// shred of ginger, a fin. w: width (number or fn(t)), h: height of the crown, shape:
// 'round' (stem, creased leaf) | 'flat' (band), color: hex or fn(t), t = 0..1 along the
// strip. Tips are narrowed by `taper` and tucked down into what they lie on. shade: how
// much darker the two edges are than the crown; this painted-in shadow is what separates
// one strand from the next when a whole tray is 60 px wide.
function ribbon(points, { w = 0.02, h = 0.006, shape = 'round', seg = 8, color = 0xffffff, taper = 0.6, shade = 0.3 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const prof = PROFILE[shape], m = prof.length;
  const widthAt = typeof w === 'function' ? w : () => w;
  const colorAt = typeof color === 'function' ? color : () => color;
  const pos = [], nor = [], col = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    curve.getPoint(t, _P); curve.getTangent(t, _T);
    _S.crossVectors(_T, UP);
    if (_S.lengthSq() < 1e-8) _S.set(0, 0, 1);
    _S.normalize();
    _N.crossVectors(_S, _T).normalize();
    const mid = clamp(Math.min(t, 1 - t) * 8); // 0 at the tips, 1 along the body
    const half = widthAt(t) * 0.5 * lerp(taper, 1, mid), dip = (1 - mid) * h * 0.8;
    _col.set(colorAt(t));
    for (const [u, v, nu, nv] of prof) {
      const a = u * half, b = v * h - dip, l = Math.hypot(nu, nv), k = Math.abs(u) === 1 ? 1 - shade : 1;
      pos.push(_P.x + _S.x * a + _N.x * b, _P.y + _S.y * a + _N.y * b, _P.z + _S.z * a + _N.z * b);
      nor.push((_S.x * nu + _N.x * nv) / l, (_S.y * nu + _N.y * nv) / l, (_S.z * nu + _N.z * nv) / l);
      col.push(_col.r * k, _col.g * k, _col.b * k);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < m - 1; j++) {
    const a = i * m + j, b = a + 1, c = a + m, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

// A patch draped over a height field, top side only: a mound of rice, the surface of a
// sauce, crushed ice. area: footprint; height(x, z, f) and color(x, y, z, f) get f = 0
// at the centre .. 1 at the edge. The outline drops by `skirt` so the patch has a
// visible thickness.
function sheet(area, height, color, { rings = 4, seg = 18, skirt = 0.008 } = {}) {
  const pos = [0, height(0, 0, 0), 0], frac = [0], idx = [];
  for (let i = 1; i <= rings + 1; i++) {
    const f = Math.min(i, rings) / rings, drop = i > rings ? skirt : 0;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * TAU, rho = area.radius(a) * f;
      const x = Math.cos(a) * rho, z = Math.sin(a) * rho;
      pos.push(x, height(x, z, f) - drop, z);
      frac.push(f);
    }
  }
  for (let j = 0; j < seg; j++) idx.push(0, 1 + ((j + 1) % seg), 1 + j);
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const a = 1 + i * seg + j, b = 1 + i * seg + ((j + 1) % seg), c = a + seg, d = b + seg;
    idx.push(a, b, d, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return paintFn(g, typeof color === 'function' ? (x, y, z, i) => color(x, y, z, frac[i]) : () => color);
}

// A small hand-built surface seen from above: verts = [[x, y, z, colour], ...], tris =
// index triples in any winding (every triangle is turned to face up; up = false: as given).
function patch(verts, tris, up = true) {
  const pos = [], col = [], idx = [];
  for (const [x, y, z, hex] of verts) { _col.set(hex); pos.push(x, y, z); col.push(_col.r, _col.g, _col.b); }
  for (const [a, b, c] of tris) {
    const A = verts[a], B = verts[b], D = verts[c];
    const facing = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]); // y of (B - A) x (D - A)
    if (!up || facing >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Many small ribbon-like things (make(R, i) returns one geometry lying along x through
// the origin) strewn over a height field; later ones lie up to `rise` higher. One mesh.
function strew(make, surf, area, { n = 8, seed = 1, lift = 0.003, rise = 0.006, kind = 'soft', phase = 0, inner = 0, outer = 0.85 } = {}) {
  const R = rng(seed), geos = [], m = new THREE.Matrix4(), holder = new THREE.Object3D();
  spots(n, area, R, { phase, inner, outer }).forEach((s, i) => {
    sit(holder, surf, s.x, s.z, { ry: s.ry, lift: lift + rise * (i / Math.max(1, n - 1)) });
    m.compose(holder.position, holder.quaternion, holder.scale);
    geos.push(make(R, i).applyMatrix4(m));
  });
  return part(merge(geos), null, kind);
}

/* ----------------------------------------------------------------- pieces */

// A plastic basket that lines the tray, as in food.js: low walls in the ingredient's tag
// colour around a dark floor. Food stands on y = FLOOR.
const FLOOR = 0.012;
function basket(g, w, d, color, floor, h = 0.05) {
  const wall = 0.014, rim = lighten(color, 0.16);
  g.add(part(rbox(w, FLOOR, d, 0.004, 1), floor, 'soft', { p: [0, FLOOR / 2, 0] }));
  for (const side of [-1, 1]) {
    g.add(part(rbox(wall, h, d, 0.005, 1), color, 'soft', { p: [side * (w / 2 - wall / 2), h / 2, 0] }));
    g.add(part(rbox(w, h, wall, 0.005, 1), color, 'soft', { p: [0, h / 2, side * (d / 2 - wall / 2)] }));
    g.add(part(rbox(wall + 0.008, 0.008, d, 0.003, 1), rim, 'soft', { p: [side * (w / 2 - wall / 2), h, 0] }));
    g.add(part(rbox(w, 0.008, wall + 0.008, 0.003, 1), rim, 'soft', { p: [0, h, side * (d / 2 - wall / 2)] }));
  }
}

// One grain of cooked rice lying along x: fat in the middle, shaded at the edges.
const grainGeo = (len, w, color) => ribbon([[-len / 2, 0, 0], [0, w * 0.15, 0], [len / 2, 0, 0]], { w, h: w * 0.55, seg: 2, color, taper: 0.45, shade: 0.2 });

// Rice paddle lying along +x on y = 0, the middle of its round blade at the origin.
function paddle() {
  const rb = 0.046, a0 = 0.22, pts = [];
  for (let i = 0; i <= 12; i++) { const a = a0 + (TAU - 2 * a0) * (i / 12); pts.push([Math.cos(a) * rb * 1.12, Math.sin(a) * rb]); }
  pts.push([0.15, -0.012], [0.16, 0], [0.15, 0.012]);
  return part(paintGrad(slab(pts, 0.009, 0.003, 4), L.paddle, L.paddleDark, 'x', 1.6), null, 'soft');
}

// One stalk of kangkung along +x from the cut end at (x, y, z), k times the usual thickness:
// a pale stem, and the cut that shows it is a tube. Returns the geometries [stem, cut].
function kangkungStalk(x, y, z, len, heading, R, k = 1) {
  const dx = Math.cos(heading), dz = Math.sin(heading), bow = (R() - 0.5) * 0.02;
  const at = (t, up = 0) => [x + dx * len * t - dz * bow * Math.sin(t * Math.PI), y + up, z + dz * len * t + dx * bow * Math.sin(t * Math.PI)];
  const stem = ribbon([at(0), at(0.5, 0.004), at(1)], { w: 0.017 * k, h: 0.009 * k, seg: 5, color: (t) => mix(L.stemPale, S.kangkungStem, clamp(t * 1.8)), taper: 0.85, shade: 0.34 });
  const cut = paintFn(disc(0.0082 * k, 10), (cx, cy, cz) => (Math.hypot(cx, cz) < 0.002 ? L.stemHollow : L.stemPale));
  cut.rotateZ(0.75).rotateY(-heading).translate(x - dx * 0.001, y + 0.003 * k, z - dz * 0.001);
  return [stem, cut];
}

// One large leaf of water spinach along +x from its stalk at the origin: an arrowhead with
// two lobes that point back, dark green with a lighter midrib.
function arrowLeaf(len, tone) {
  const edge = mix(L.leafDark, S.kangkungLeaf, tone * 0.7), body = mix(S.kangkungLeaf, L.leafLight, tone * 0.6), rib = L.leafLight;
  // half outline from the back lobe to the tip: [x, half width], fractions of len
  const out = [[-0.24, 0.2], [-0.04, 0.33], [0.18, 0.33], [0.46, 0.23], [0.76, 0.105], [1, 0]], verts = [], tris = [];
  for (const [fx, fz] of out) {
    const x = fx * len, z = fz * len, y = 0.016 * Math.sin(Math.PI * clamp(fx * 0.9 + 0.1)), mx = Math.max(0.02, fx) * len;
    verts.push([x, y - 0.006, -z, edge], [lerp(x, mx, 0.7), y + 0.004, -z * 0.45, body], [mx, y, -0.0045, body], [mx, y + 0.0015, 0, rib], [mx, y, 0.0045, body], [lerp(x, mx, 0.7), y + 0.004, z * 0.45, body], [x, y - 0.006, z, edge]);
  }
  for (let i = 0; i < out.length - 1; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j; tris.push([a, a + 1, a + 7], [a + 1, a + 8, a + 7]); }
  return patch(verts, tris);
}

// Break a painted, smooth surface into facets, each a little lighter or darker than its
// neighbour: a crisp crust.
function crumbly(geo, R) {
  const out = geo.toNonIndexed(), col = out.attributes.color;
  for (let i = 0; i < col.count; i += 3) { const k = lerp(0.62, 1.3, R()); for (let j = i; j < i + 3; j++) col.setXYZ(j, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k); }
  out.computeVertexNormals();
  return out;
}

// A chunk of battered, deep-fried pork resting on y = 0: a rough cube, gold on the crests
// and brown in the folds. cut: the top sliced off, belly pork inside the crust.
function porkChunk(r, seed, { cut = false, ws = 10, hs = 7 } = {}) {
  const R = rng(seed), squash = 0.8, geo = blob(r, { squash, amp: 0.24, freq: 2.7, seed, ws, hs }), level = r * 0.34, long = lerp(1.02, 1.18, R());
  const pos = geo.attributes.position, bulge = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i) / squash, z = pos.getZ(i), l = Math.hypot(x, y, z), k = 0.9 * lerp(1, l / Math.max(Math.abs(x), Math.abs(y), Math.abs(z)), 0.42); // push the ball out toward a cube
    bulge.push(clamp((l / r - 0.86) / 0.24));
    pos.setXYZ(i, x * k * long, cut ? Math.min(y * k * squash, level) : y * k * squash, z * k);
  }
  paintFn(geo, (x, y, z, i) => mix(mix(L.batterDark, S.friedPork, clamp(bulge[i] * 1.6)), L.batterLight, bulge[i] * clamp(y / (r * squash) * 0.5 + 0.5) * 0.75));
  const g = group([part(crumbly(geo, R), null, 'soft')], { p: [0, r * squash * 0.9, 0] }, 'porkChunk');
  if (cut) g.add(part(bellySlice(r * 0.7 * long, r * 0.68), null, 'soft', { p: [0, level + 0.002, 0] }));
  return g;
}

// The cut face of belly pork at y = 0, half size rx x rz: pink meat and white fat in turns.
// These stripes are what tells pork from fried chicken.
function bellySlice(rx, rz) {
  const verts = [], tris = [], N = 8, bands = [[-1, L.porkFat], [-0.72, L.porkMeat], [-0.2, L.porkFat], [0.1, L.porkMeat], [0.62, L.porkFat], [1]];
  for (let b = 0; b < bands.length - 1; b++) for (const v of [bands[b][0], bands[b + 1][0]]) for (let j = 0; j <= N; j++) {
    const u = j / N * 2 - 1, half = Math.pow(1 - Math.pow(Math.abs(v) * 0.94, 4), 0.25), wave = Math.abs(v) === 1 ? 0 : 0.07 * Math.sin(u * 3.2 + b * 0.5);
    verts.push([u * half * rx, 0, (v + wave) * rz * (1 - 0.12 * u * u * Math.abs(v)), bands[b][1]]);
  }
  for (let q = 0; q < verts.length; q += 2 * (N + 1)) for (let j = 0; j < N; j++) { const a = q + j, c = a + N + 1; tris.push([a, a + 1, c], [a + 1, c + 1, c]); }
  return patch(verts, tris);
}

// A little pig's head on a pick, stuck into the meat so that nobody takes it for chicken.
// Lies face up on y = 0, ears toward -z, stick toward +z; r: half its width.
function pigPick(r) {
  const flat = (geo, sx, sy, sz, x, y, z) => geo.scale(sx, sy, sz).translate(x, y, z), skin = [], dark = [];
  skin.push(paintGrad(flat(sph(r, 20, 10), 1, 0.42, 0.88, 0, r * 0.3, 0), L.pigShade, L.pig, 'y', 0.7));
  for (const s of [-1, 1]) {
    const ear = [[-0.34, 0.16], [0.36, 0.2], [0.3, -0.36], [0.06, -0.62], [-0.22, -0.3]].map(([x, z]) => [x * r, z * r]), inner = ear.map(([x, z]) => [x * 0.55, z * 0.6]);
    for (const [out, col, y] of [[ear, L.pig, 0], [inner, L.pigSnout, 0.012]]) skin.push(paintFn(slab(out, r * 0.2, r * 0.05, 3), () => col).rotateY(-s * 0.55).translate(s * r * 0.66, r * 0.3 + y, -r * 0.7));
    dark.push(flat(sph(r * 0.13, 8, 6), 0.9, 0.6, 1.15, s * r * 0.43, r * 0.66, -r * 0.2), flat(sph(r * 0.1, 7, 5), 0.8, 0.5, 1.2, s * r * 0.16, r * 0.93, r * 0.24));
  }
  skin.push(paintGrad(flat(cyl(r * 0.36, r * 0.4, r * 0.32, 18), 1.1, 1, 0.8, 0, r * 0.76, r * 0.24), L.pigShade, L.pigSnout, 'y'));
  return group([part(merge(skin), null, 'soft'), part(merge(dark), L.eyeBlack, 'gloss'), part(cyl(0.005, 0.005, r * 2.4, 6).rotateX(Math.PI / 2), C.bamboo, 'soft', { p: [0, r * 0.2, r * 1.2] })], null, 'pigPick');
}

// The wire skimmer that lifts things out of the hot oil: a brass ring with a net, lying on
// y = 0, its bamboo handle toward +x.
function skimmer(r) {
  const geos = [torus(r, 0.007, 5, 26).rotateX(Math.PI / 2)];
  for (let i = -2; i <= 2; i++) {
    const at = i * r * 0.36, half = Math.sqrt(r * r - at * at);
    geos.push(cyl(0.0035, 0.0035, half * 2, 4, true).rotateX(Math.PI / 2).translate(at, -0.004, 0), cyl(0.0035, 0.0035, half * 2, 4, true).rotateZ(Math.PI / 2).translate(0, -0.004, at));
  }
  return group([part(merge(geos.map((g) => paintFn(g, () => L.brass))), null, 'soft'), part(cyl(0.011, 0.013, r * 0.75, 8).rotateZ(Math.PI / 2), L.paddle, 'soft', { p: [r * 1.36, 0.004, 0] })], null, 'skimmer');
}

// A chunk of pineapple resting on y = 0: a piece of a ring, pale at the core side.
function pineappleChunk(R) {
  const r0 = 0.02, r1 = 0.07, span = lerp(0.72, 0.95, R()), mid = (r0 + r1) / 2, pts = [];
  for (let i = 0; i <= 3; i++) { const a = lerp(-span / 2, span / 2, i / 3); pts.push([Math.cos(a) * r1 - mid, Math.sin(a) * r1]); }
  pts.push([Math.cos(span / 2) * r0 - mid, Math.sin(span / 2) * r0], [Math.cos(span / 2) * r0 - mid, -Math.sin(span / 2) * r0]);
  const geo = slab(pts, lerp(0.03, 0.038, R()), 0.007, 4);
  paintFn(geo, (x, y, z) => {
    const rho = Math.hypot(x + mid, z);
    return rho < r0 + 0.014 ? L.pineCore : mix(S.pineapple, L.pineDeep, clamp((rho - r1 + 0.01) / 0.01) * (y < 0.012 ? 0.9 : 0.15));
  });
  return part(geo, null, 'gloss');
}

// A whole pineapple lying on y = 0, base toward +z, crown toward -z: golden eyes between
// brown grooves, spiky green leaves. len: the fruit without its crown, r: its radius.
function wholePineapple(len, r) {
  const NU = 20, NV = 20, body = [], tris = [];
  for (let i = 0; i <= NV; i++) for (let j = 0; j <= NU; j++) {
    const t = i / NV, u = j / NU, a = lerp(-0.12, 1.12, u) * Math.PI, girth = Math.pow(Math.sin(Math.PI * lerp(0.1, 1, t)), 0.42);
    // diamonds: two families of grooves that cross (every groove and every eye falls on a vertex)
    const p = t * 5, q = u * 5, g1 = Math.abs(((p + q) % 1) - 0.5) * 2, g2 = Math.abs((((p - q) % 1) + 1) % 1 - 0.5) * 2, eye = 1 - Math.max(g1, g2);
    const rr = r * girth * (0.94 + 0.1 * eye);
    body.push([-Math.cos(a) * rr, r * 0.9 + Math.sin(a) * rr, (t - 0.5) * len, mix(L.pineGroove, mix(L.pineEye, S.pineapple, eye), clamp(eye * 2.2))]);
  }
  for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) { const a = i * (NU + 1) + j, b = a + 1, c = a + NU + 1, e = c + 1; // split along the groove that crosses it
    if ((i + j + 1) % 4 === 0) tris.push([a, c, b], [b, c, e]); else tris.push([a, c, e], [a, e, b]); }
  const geos = [];
  // crown: a fan of pointed leaves, the outer ones bent far to the side
  [[-1.15, 0.075, 0.0], [1.15, 0.075, 0.0], [-0.72, 0.105, 0.012], [0.72, 0.105, 0.012], [-0.3, 0.125, 0.022], [0.3, 0.125, 0.022], [0, 0.115, 0.034]].forEach(([th, ll, up], i) => {
    const sx = Math.sin(th), cz = -Math.cos(th), z0 = -len * 0.47, y0 = r * 1.05 + up;
    geos.push(ribbon([[sx * 0.012, y0, z0], [sx * ll * 0.45, y0 + 0.016, z0 + cz * ll * 0.55], [sx * ll, y0 + 0.004, z0 + cz * ll * 0.95]],
      { w: (t) => lerp(0.036, 0.004, t * t), h: 0.008, seg: 5, taper: 0.8, shade: 0.45, color: (t) => mix(i % 2 ? L.crownDark : S.kangkungLeaf, L.crownLight, t * 0.7) }));
  });
  return group([part(patch(body, tris, false), null, 'soft'), part(merge(geos), null, 'soft')], null, 'wholePineapple');
}

// A slice of pineapple lying on y = 0: a yellow ring around a hole, rind on the outside.
function pineappleRing(r) {
  const geo = lathe([[r * 0.3, 0.004], [r * 0.27, 0.012], [r * 0.32, 0.026], [r * 0.45, 0.03], [r * 0.86, 0.03], [r * 0.98, 0.024], [r, 0.012], [r * 0.95, 0]], 26);
  const flip = geo.index.array; // the profile runs from the hole outward: turn it inside out
  for (let i = 0; i < flip.length; i += 3) { const t = flip[i + 1]; flip[i + 1] = flip[i + 2]; flip[i + 2] = t; }
  geo.computeVertexNormals();
  paintFn(geo, (x, y, z) => { const f = Math.hypot(x, z) / r, a = Math.atan2(z, x); return f > 0.94 ? L.pineGroove : mix(mix(L.pineCore, S.pineapple, clamp((f - 0.3) * 4)), L.pineDeep, clamp(Math.sin(a * 13) * 1.5 - 0.6) * clamp((f - 0.4) * 3) * 0.8); });
  return part(geo, null, 'gloss');
}

// A whole green pepper standing on y = 0: four fat lobes around a dimple with the stalk.
function greenPepper(r) {
  const geo = sph(r, 24, 12), pos = geo.attributes.position, lobe = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), side = Math.hypot(x, z) / r, k = 1 + 0.15 * Math.sqrt(side) * Math.cos(Math.atan2(z, x) * 4);
    lobe.push((k - 0.86) / 0.29);
    pos.setXYZ(i, x * k, (y * (y > 0 ? 0.82 : 0.95) + r * 0.9) - (y > 0 ? 0.34 * r * Math.pow(1 - side, 1.5) : 0), z * k);
  }
  geo.computeVertexNormals();
  paintFn(geo, (x, y, z, i) => mix(mix(L.pepperDark, L.pepper, clamp(lobe[i] * 1.7)), L.pepperLight, clamp(lobe[i] * 1.6 - 0.7) * clamp(y / r - 0.4) * 0.8));
  const stalk = sweep([[0, r * 1.3, 0], [0.002, r * 1.62, 0.004], [0.012, r * 1.95, 0.012]], { rx: (t) => r * lerp(0.17, 0.12, t), radial: 6, tubular: 5 });
  const cap = lathe([[r * 0.36, r * 1.38], [r * 0.2, r * 1.5], [0, r * 1.52]], 8);
  return group([part(geo, null, 'gloss'), part(merge([paintFn(stalk, () => L.crownLight), paintFn(cap, () => L.crownDark)]), null, 'soft')], null, 'greenPepper');
}

// A white sauce boat on y = 0, spout toward -x, full of sweet-and-sour sauce. rx, rz: half
// length and half width of the bowl.
function sauceBoat(rx, rz) {
  const h = 0.078, prof = [[0, 0], [0.5, 0], [0.54, 0.1], [0.86, 0.55], [0.98, 0.94], [1, 1], [0.97, 1.07], [0.88, 1], [0.82, 0.8], [0.6, 0.7]];
  // the end at -x is drawn out into a spout and rises
  const boat = (geo) => { const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), q = clamp(-x - 0.45) / 0.55, k = y / h; pos.setXYZ(i, x * rx - q * q * rx * 0.3 * k, y * (1 + 0.2 * q * q * k), z * rz * (1 - 0.45 * q * q)); } geo.computeVertexNormals(); return geo; };
  const wall = boat(lathe(prof.map(([r, y]) => [r, y * h]), 32));
  const sauce = boat(sheet(round(0.84), () => h * 0.86, 0xffffff, { rings: 5, seg: 30, skirt: 0.004 }));
  const streak = (x, z) => clamp(Math.sin(x * 30 - z * 22 + 0.6) * Math.cos(z * 26 + 1.1) * 1.4);
  paintFn(sauce, (x, y, z) => mix(mix(L.sauceOrange, L.sauceShine, streak(x, z) * 0.6), L.sauceEdge, clamp(Math.hypot(x / rx, z / rz) * 1.8 - 1.25) * 0.7));
  const gleam = boat(ribbon([[0.58, h * 0.88, -0.3], [0.3, h * 0.88, -0.58], [-0.1, h * 0.88, -0.64]], { w: 0.11, h: 0.002, seg: 8, taper: 0.3, shade: 0 }));
  const handle = sweep([[rx * 0.92, h * 0.86, 0], [rx * 1.28, h * 1.02, 0], [rx * 1.4, h * 0.6, 0], [rx * 1.1, h * 0.3, 0], [rx * 0.82, h * 0.34, 0]], { rx: 0.015, ry: 0.012, radial: 6, tubular: 12 });
  return group([part(wall, C.ceramic, 'gloss'), part(sauce, null, 'soft'), part(gleam, 0xffe9b8, 'soft'), part(handle, C.ceramic, 'gloss')], null, 'sauceBoat');
}

// A tomato on y = 0 with its green star.
function tomato(r) {
  const geo = sph(r, 18, 11), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), side = Math.hypot(x, z) / r, k = 1 + 0.05 * side * Math.cos(Math.atan2(z, x) * 5); pos.setXYZ(i, x * k, y * 0.84 + r * 0.84 - (y > 0 ? 0.16 * r * Math.pow(1 - side, 2) : 0), z * k); }
  geo.computeVertexNormals();
  paintGrad(geo, darken(L.tomato, 0.25), L.tomatoLight, 'y', 1.6);
  const star = [[0, r * 1.62, 0, L.crownLight]], tris = [];
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = i % 2 ? 0.2 : 0.74; star.push([Math.cos(a) * r * q, r * (i % 2 ? 1.58 : 1.5), Math.sin(a) * r * q, i % 2 ? L.crownLight : L.crownDark]); tris.push([0, 1 + i, 1 + (i + 1) % 10]); }
  const stalk = part(cyl(0.004, 0.006, 0.024, 6), L.crownDark, 'soft', { p: [0, r * 1.7, 0], r: [0.2, 0, 0.3] });
  return group([part(geo, null, 'gloss'), part(patch(star, tris), null, 'soft'), stalk], null, 'tomato');
}

// Half a lime, cut face up at y = 0.012: green rind, white pith, wedges of flesh.
function halfLime(r) {
  const rind = lathe([[0, -r * 0.7], [r * 0.6, -r * 0.5], [r * 0.95, -r * 0.08], [r, 0.012], [r * 0.9, 0.0125]], 24);
  const face = sheet(round(r * 0.9), () => 0.0125, (x, y, z, f) => (f > 0.85 || f < 0.1 || Math.abs(Math.sin(Math.atan2(z, x) * 4)) < 0.3 ? L.limePith : mix(L.limeFlesh, L.limeRind, 0.12)), { rings: 6, seg: 32, skirt: 0 });
  return group([part(rind, L.limeRind, 'gloss'), part(face, null, 'gloss')], null, 'halfLime');
}

// A cut piece of capsicum or an onion petal lying along x: a short curved shell.
const petalGeo = (len, w, color, edge = color) => ribbon([[-len / 2, 0, 0], [0, len * 0.22, 0], [len / 2, 0, 0]], { w, h: 0.006, shape: 'flat', seg: 3, taper: 0.8, shade: 0.24, color: (t) => mix(color, edge, Math.abs(t - 0.5) * 2) });

// A short piece of raw pork rib lying along x on y = 0: a pink block of meat with the
// white bone running through it and showing at both cut ends.
function ribPiece(seed) {
  const R = rng(seed), lx = lerp(0.036, 0.044, R()), ly = 0.021, lz = lerp(0.024, 0.029, R());
  const meat = sph(1, 8, 6), pos = meat.attributes.position, boxy = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.55);
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, boxy(pos.getX(i)) * lx, boxy(pos.getY(i)) * ly, boxy(pos.getZ(i)) * lz);
  meat.computeVertexNormals();
  const ph = R() * TAU;
  paintFn(meat, (x, y, z) => {
    if (Math.abs(x) > lx * 0.8) return L.ribMeat; // the cut faces are redder
    const streak = clamp(Math.sin(z * 190 + ph + x * 30) * 1.6 - 0.5); // fat and membrane along the bone
    return mix(mix(L.ribMeat, S.rib, clamp(y / ly + 0.75)), L.ribFat, streak * (y > 0 ? 0.85 : 0));
  });
  // a rib is a flat bone: wide and thin, with a spot of marrow in the cut
  const boneLen = lx * 2 + 0.02, zb = (R() - 0.5) * 0.008;
  const bone = paintFn(cyl(0.011, 0.011, boneLen, 8).rotateZ(Math.PI / 2).scale(1, 0.8, 1.45), (x, y, z) => (Math.abs(x) > boneLen / 2 - 1e-4 && Math.hypot(y, z) < 0.004 ? L.marrow : S.bone));
  return group([part(meat, null, 'gloss', { p: [0, ly, 0] }), part(bone, null, 'soft', { p: [0, ly * 0.95, zb] })], null, 'rib');
}

// A rack of n raw ribs on y = 0: one slab of meat w wide and d deep, a furrow between the
// ribs, a cap of white fat at the back, and the bones sticking out in front (+z).
function ribRack(w, d, n) {
  const NX = n * 8, NZ = 7, verts = [], tris = [], pitch = w / n;
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) {
    const x = (i / NX - 0.5) * w, v = j / NZ, swell = Math.abs(Math.sin(i / 8 * Math.PI)), rim = Math.min(1, Math.min(i, NX - i) / 2, j, NZ - j);
    const y = 0.014 + rim * (0.034 + 0.026 * Math.pow(swell, 0.7)) * (1 - 0.12 * v), z = (v - 0.5) * d + (j === NZ ? 0.01 * swell : 0);
    const streak = clamp(Math.sin(v * 17 + x * 60) * Math.sin(x * 95 + 1) * 1.8 - 0.55);
    const meat = mix(mix(L.ribMeat, S.rib, clamp(swell * 1.5 - 0.35)), L.ribLight, 0.35);
    verts.push([x, y, z, j <= 1 ? L.ribFat : j === NZ ? L.ribMeat : mix(meat, L.ribFat, streak)]);
  }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const a = i * (NZ + 1) + j; tris.push([a, a + 1, a + NZ + 1], [a + 1, a + NZ + 2, a + NZ + 1]); }
  const g = group([part(patch(verts, tris), null, 'gloss'), part(rbox(w * 0.97, 0.03, d * 0.95, 0.008, 1), L.ribMeat, 'soft', { p: [0, 0.015, 0] })], null, 'ribRack');
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) * pitch, len = d * 0.56, bone = [];
    bone.push(paintGrad(cyl(0.019, 0.018, len, 9, true).rotateX(Math.PI / 2).translate(0, 0, len / 2), L.boneShade, S.bone, 'y'));
    for (const side of [-1, 1]) bone.push(paintGrad(sph(0.0175, 9, 6).translate(side * 0.009, 0, len), L.boneShade, lighten(S.bone, 0.5), 'y'));
    g.add(part(merge(bone), null, 'soft', { p: [x, 0.036, d * 0.42], r: [0.05, (i + 0.5 - n / 2) * 0.05, 0] }));
  }
  return g;
}

// A dried red date lying along x on y = 0, wrinkled.
function redDate(len, seed) {
  const geo = blob(len / 2, { squash: 0.62, amp: 0.22, freq: 4.5, seed, ws: 8, hs: 5 });
  geo.scale(1, 1, 0.62);
  paintFn(geo, (x, y, z) => mix(S.redDate, L.dateLight, clamp(y / (len * 0.3)) * 0.8));
  return part(geo, null, 'gloss', { p: [0, len * 0.2, 0] });
}

// A slice of dried root (当归, 党参) lying on y = 0: broad and pale with a brown edge and a
// brown grain, so that it shows on dark broth.
function rootSlice(len, seed) {
  const out = splat(1.15, seed, 0.2), area = { radius: (a) => out.radius(a) / Math.hypot(Math.cos(a) / (len / 2), Math.sin(a) / (len * 0.31)), norm: (x, z) => Math.hypot(x / (len / 2), z / (len * 0.31)) };
  return part(sheet(area, (x, z, f) => 0.007 - f * f * 0.003, (x, y, z, f) => (f > 0.9 ? L.rootEdge : mix(L.rootLight, L.rootEdge, Math.abs(f - 0.42) < 0.1 ? 0.55 : 0)), { rings: 5, seg: 16, skirt: 0.007 }), null, 'soft');
}

// A star anise lying on y = 0: eight open pods around the middle, a shiny seed in each.
function starAnise(r) {
  const geos = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU, len = r * (i % 3 ? 1 : 0.88), pod = ribbon([[r * 0.08, 0.006, 0], [len * 0.55, 0.01, 0], [len, 0.014, 0]], { w: (t) => r * 0.5 * Math.sin(Math.PI * clamp(0.12 + t * 0.82)), h: 0.009, seg: 5, color: (t) => mix(L.aniseLight, L.anise, clamp(t * 1.4 - 0.2)), taper: 0.5, shade: 0.5 });
    const seed = paintFn(sph(r * 0.1, 6, 4).scale(1.5, 0.8, 1).translate(len * 0.56, 0.02, 0), () => L.aniseSeed);
    geos.push(pod.rotateY(a), seed.rotateY(a));
  }
  return part(merge(geos), null, 'gloss');
}

// A whole pomfret lying on its side on y = 0: snout at -x, forked tail at +x, belly
// toward +z. len: snout to tail tips. The deep diamond body with its two swept fins and
// the forked tail is the whole point: that outline says "fish" at any size.
function pomfret(len) {
  const bodyLen = len * 0.75, x0 = -len / 2, depth = len * 0.255, thick = len * 0.075;
  const xAt = (t) => x0 + t * bodyLen;
  const half = (t) => depth * Math.pow(Math.sin(Math.PI * Math.pow(lerp(0.035, 1, t), 0.8)), 0.72) + len * 0.028 * t; // ends in the tail stalk
  const crown = (t) => thick * Math.pow(Math.sin(Math.PI * lerp(0.08, 0.97, t)), 0.6);
  const skin = (t, u) => 0.002 + crown(t) * Math.sqrt(Math.max(0, 1 - u * u));
  const quads = (verts, rows, m) => { // index triples for a grid of `rows` rows of m vertices
    const tris = [];
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; tris.push([a, a + 1, a + m], [a + 1, a + m + 1, a + m]); }
    return patch(verts, tris);
  };
  const g = group([], null, 'pomfret');

  // body: a domed sheet, dark silver back -> bright silver flank -> white belly
  const NX = 11, across = [-1, -0.62, 0, 0.62, 1], body = [];
  for (let i = 0; i <= NX; i++) for (const u of across) {
    const t = i / NX;
    body.push([xAt(t), skin(t, u), u * half(t), u <= 0 ? mix(S.fish, L.fishBack, 0.35 - u * 0.65) : mix(S.fish, S.fishBelly, u * u)]);
  }
  g.add(part(quads(body, NX + 1, across.length), null, 'gloss'));

  const flat = [];
  // dorsal (-z) and anal (+z) fins: flat blades that start mid-body and sweep back
  for (const side of [-1, 1]) {
    const fin = [], N = 6;
    for (let k = 0; k <= N; k++) {
      const s = k / N, t = lerp(0.34, 0.93, s), reach = 2.3 * Math.pow(s, 0.45) * Math.pow(1 - s, 1.3); // 0..1, peaks early
      fin.push([xAt(t), 0.006, side * half(t) * 0.9, L.fishFin], [xAt(t) + len * 0.09 * reach, 0.003, side * (half(t) * 0.9 + len * 0.15 * reach), L.fishFinDark]);
    }
    flat.push(quads(fin, N + 1, 2));
  }
  // forked tail: root on the tail stalk (0, 1), two swept lobes (2-3, 4-5) and the notch between them (6)
  const px = xAt(0.94), tipX = len / 2, tz = len * 0.19, pz = len * 0.03, at = (f) => lerp(px, tipX, f);
  flat.push(patch([
    [px, 0.005, -pz, L.fishFin], [px, 0.005, pz, L.fishFin],
    [at(0.5), 0.004, -tz * 0.72, L.fishFin], [tipX, 0.003, -tz, L.fishFinDark],
    [at(0.5), 0.004, tz * 0.72, L.fishFin], [tipX, 0.003, tz, L.fishFinDark],
    [at(0.42), 0.004, 0, L.fishFinDark],
  ], [[0, 2, 6], [2, 3, 6], [0, 6, 1], [1, 6, 4], [4, 6, 5]]));
  // gill cover and the small fin behind it
  const tg = 0.25;
  flat.push(ribbon([-0.78, 0, 0.78].map((u) => [xAt(tg) + len * 0.035 * (1 - u * u), skin(tg, u) + 0.001, u * half(tg)]), { w: len * 0.022, h: 0.003, seg: 5, color: L.fishGill, shade: 0.1 }));
  flat.push(ribbon([[xAt(0.32), skin(0.32, 0.3) + 0.002, 0.3 * half(0.32)], [xAt(0.42), skin(0.42, 0.42) + 0.004, 0.44 * half(0.42)], [xAt(0.5), skin(0.5, 0.5) + 0.002, 0.52 * half(0.5)]],
    { w: (t) => len * lerp(0.07, 0.02, t), h: 0.003, shape: 'flat', seg: 3, taper: 0.6, shade: 0.25, color: L.fishFin }));
  g.add(part(merge(flat), null, 'gloss'));

  // a big round eye: without it the diamond is a leaf
  const te = 0.13, ue = -0.1, re = len * 0.04, ex = xAt(te), ey = skin(te, ue), ez = ue * half(te);
  g.add(part(sph(re, 8, 5), L.eyeWhite, 'gloss', { p: [ex, ey - re * 0.15, ez], s: [1, 0.45, 1] }));
  g.add(part(sph(re * 0.62, 6, 4), L.eyeBlack, 'gloss', { p: [ex, ey + re * 0.2, ez], s: [1, 0.5, 1] }));
  return g;
}

// One fine shred (ginger, spring onion) lying along x, bowed sideways by `bend`.
const shredGeo = (len, w, bend, color) => ribbon([[-len / 2, 0, 0], [-len * 0.1, w * 0.3, bend], [len / 2, 0, -bend * 0.5]], { w, h: w * 0.55, seg: 3, color, taper: 0.5, shade: 0.34 });

// A round slice of red chilli lying on y = 0, pale seeds in the middle.
function chilliSlice(r) {
  return part(paintFn(cyl(r, r, 0.007, 8), (x, y, z) => (Math.hypot(x, z) < r * 0.5 ? L.chilliSeed : L.chilli)), null, 'gloss', { p: [0, 0.0035, 0] });
}

// A whole ginger root lying along x on y = 0, about 0.27 long: fat knobs that branch, brown
// rings around the pale skin, one knob cut off to show the yellow inside.
function gingerRoot() {
  const geos = [], rows = 13, skin = (len, r, turn, x, y, z) => {
    const geo = sph(1, 9, rows).rotateZ(-Math.PI / 2), pos = geo.attributes.position, row = [];
    for (let i = 0; i < pos.count; i++) { // rings run around the long axis, blunt end first
      const px = pos.getX(i), k = Math.round(Math.acos(clamp(px, -1, 1)) / Math.PI * rows), blunt = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(px), 3)), 0.5) / Math.max(0.05, Math.hypot(pos.getY(i), pos.getZ(i)));
      row.push(k);
      pos.setXYZ(i, px * len, pos.getY(i) * r * blunt * (k % 3 === 1 ? 0.93 : 1), pos.getZ(i) * r * blunt * (k % 3 === 1 ? 0.93 : 1));
    }
    geo.computeVertexNormals();
    paintFn(geo, (px, py, pz, i) => (row[i] % 3 === 1 ? L.gingerRing : mix(mix(L.gingerSkin, L.gingerSkinLight, clamp(py / r)), L.gingerBud, row[i] === 0 ? 0.8 : 0)));
    geos.push(geo.rotateY(-turn).translate(x, y, z));
  };
  skin(0.072, 0.037, 0.2, -0.062, 0.038, 0); skin(0.072, 0.04, -0.3, 0.04, 0.041, -0.002); // the main stem
  skin(0.05, 0.027, 1.35, -0.045, 0.034, 0.05); skin(0.052, 0.027, -1.05, 0.0, 0.036, -0.052); // fingers
  skin(0.046, 0.026, 0.95, 0.06, 0.036, 0.046); skin(0.04, 0.024, -0.9, 0.104, 0.044, -0.046);
  geos.push(paintFn(cyl(0.031, 0.035, 0.03, 14), () => L.gingerRing).rotateZ(0.6).translate(-0.113, 0.041, -0.008));
  geos.push(paintFn(disc(0.0265, 14), () => L.gingerCut).rotateZ(0.6).translate(-0.122, 0.0545, -0.008));
  return part(merge(geos), null, 'soft');
}

// One spring onion on y = 0, from its root end at (x, y, z) toward -z: a white bulb with
// little roots, a stem that turns green, two tube leaves. lean: how far the tips lean to +x.
function springOnion(x, y, z, len, lean, R) {
  const at = (t, side = 0) => [x + lean * t * t + side, y + 0.012 + 0.012 * Math.sin(t * Math.PI), z - len * t];
  const geos = [ribbon([at(0), at(0.2), at(0.42), at(0.58)], { w: (t) => lerp(0.03, 0.022, t), h: 0.014, seg: 9, taper: 0.8, shade: 0.34, color: (t) => mix(L.onionWhite, mix(L.onionPale, S.springOnion, clamp(t * 2.4 - 1.4)), clamp(t * 2.6 - 0.7)) })];
  geos.push(paintGrad(sph(0.0175, 9, 6).scale(1, 0.85, 1.25), 0xd8dccb, L.onionWhite, 'y').translate(x, y + 0.013, z + 0.002));
  for (const s of [-1, 1]) geos.push(ribbon([at(0.5), at(0.72, s * 0.012), at(1, s * lerp(0.018, 0.034, R()))], { w: (t) => lerp(0.02, 0.013, t), h: 0.011, seg: 5, taper: 0.3, shade: 0.4, color: (t) => mix(S.springOnion, L.onionDark, t) }));
  for (const s of [-1, 0, 1]) geos.push(ribbon([[x + s * 0.004, y + 0.008, z + 0.018], [x + s * 0.01, y + 0.005, z + 0.032]], { w: 0.004, h: 0.003, seg: 1, color: L.onionHair }));
  return geos;
}

/* ------------------------------------------------------------------ piles */

// The piles are drawn for one glance at 60 px: few, large pieces, each with a silhouette
// nothing else on the counter has, and the one thing that names the ingredient beside it.
const PILES = {
  // a blue rice bowl heaped high: every grain shows, the wooden paddle stuck in the side
  rice(g, w, d) {
    basket(g, w, d, L.bowlBlue, darken(L.bowlBlue, 0.55), 0.032);
    const r = Math.min(w, d) * 0.45, h = 0.08, B = L.bowlBlue, E = lighten(L.bowlBlue, 0.14);
    g.add(part(lathe([[0, 0, B], [r * 0.5, 0, B], [r * 0.54, 0.01, B], [r * 0.84, h * 0.5, B], [r * 0.98, h - 0.006, B], [r, h, E], [r * 0.99, h + 0.006, E], [r * 0.9, h + 0.002, E], [r * 0.86, h - 0.02, B]], 32), null, 'gloss'));
    const area = round(r * 0.89), lump = (x, z) => Math.sin(x * 62 + 1.3) * Math.cos(z * 57 + 0.4);
    const top = (x, z) => h - 0.004 + heap(area, 0.066, 0, 0.62)(x, z) + 0.003 * lump(x, z);
    g.add(part(sheet(area, top, (x, y, z, f) => mix(L.riceGap, L.riceShade, clamp(0.5 + 0.5 * lump(x, z))), { rings: 6, seg: 26, skirt: 0.01 }), null, 'soft'));
    g.add(strew((R) => grainGeo(lerp(0.034, 0.042, R()), 0.0165, mix(S.rice, L.riceLight, 0.4 + 0.6 * R())), top, area, { n: 130, seed: 31, lift: 0.002, rise: 0.002, outer: 0.95 }));
    g.add(place(paddle(), { p: [r * 0.42, top(r * 0.42, r * 0.36) + 0.004, r * 0.36], r: [0.1, -0.85, -0.12] }));
  },
  // water spinach: thick hollow stems to the left under a rubber band, big arrow-shaped leaves
  kangkung(g, w, d) {
    const R = rng(41), stems = [], cuts = [], leaves = [], n = 7, zc = -d * 0.04;
    g.add(part(rbox(w * 0.62, 0.036, d * 0.46, 0.016, 1), L.bundleShade, 'soft', { p: [-w * 0.1, 0.018, zc] }));
    for (let i = 0; i < n; i++) {
      const f = lerp(-1, 1, i / (n - 1)), over = i % 2;
      const [stem, cut] = kangkungStalk(-w * 0.47 + R() * 0.014, 0.04 + over * 0.008, zc + f * d * 0.22, w * 0.5, f * 0.12, R, 1.6);
      stems.push(stem); cuts.push(cut);
    }
    // [x, z, heading, length]: the outer leaves first, the ones on top last
    const blades = [[-0.02, -0.16, -1.0, 0.115], [-0.02, 0.17, 0.95, 0.115], [0.13, -0.21, -0.65, 0.12], [0.13, 0.22, 0.6, 0.12], [0.18, -0.13, -0.25, 0.125], [0.18, 0.13, 0.2, 0.125], [0.02, 0.01, 0.1, 0.125], [0.18, 0.0, -0.04, 0.13]];
    blades.forEach(([fx, fz, th, len], i) => leaves.push(arrowLeaf(len, R()).rotateZ(0.06).rotateY(-th).translate(fx * w, 0.052 + i * 0.005, zc + fz * d)));
    g.add(part(merge(stems), null, 'gloss'), part(merge(cuts), null, 'soft'), part(merge(leaves), null, 'soft'));
    const bx = -w * 0.25, bz = d * 0.25;
    g.add(part(ribbon([[bx, 0.02, zc - bz], [bx, 0.052, zc - bz * 0.92], [bx + 0.003, 0.064, zc], [bx, 0.052, zc + bz * 0.92], [bx, 0.02, zc + bz]], { w: 0.017, h: 0.004, shape: 'flat', seg: 10, color: L.rubberBand, taper: 1, shade: 0.2 }), null, 'soft'));
  },
  // golden cubes just lifted out of the fryer in a wire skimmer, one sliced to show the
  // pink and white stripes of belly pork, and a pig's head on a pick
  pork(g, w, d) {
    basket(g, w, d, L.basketSlate, darken(L.basketSlate, 0.62));
    const chunk = (fx, fz, y, r, seed, ry, cut) => g.add(place(group([porkChunk(r, seed, { cut, ws: 13, hs: 9 })]), { p: [fx * w, FLOOR + y, fz * d], r: cut ? [0.42, ry, 0] : [0, ry, 0] }));
    g.add(place(skimmer(Math.min(w, d) * 0.41), { p: [-w * 0.03, FLOOR + 0.014, -d * 0.03], r: [0, -0.8, 0] }));
    chunk(-0.24, -0.25, 0.012, 0.066, 5, 0.4); chunk(0.2, -0.22, 0.012, 0.062, 11, 2.0);
    chunk(-0.2, 0.12, 0.012, 0.074, 7, 0.12, true); chunk(0.2, 0.15, 0.016, 0.066, 31, 0.9);
    g.add(place(pigPick(0.062), { p: [w * 0.17, FLOOR + 0.11, -d * 0.16], r: [0.75, 0, 0] }));
  },
  // a whole pineapple with its crown; beside it a green pepper and a pineapple ring
  pineapple(g, w, d) {
    g.add(place(wholePineapple(0.2, 0.082), { p: [-w * 0.235, 0, d * 0.14] }));
    g.add(place(greenPepper(0.066), { p: [w * 0.27, 0, -d * 0.2], r: [0.25, 0.3, 0] }));
    g.add(place(pineappleRing(0.078), { p: [w * 0.255, 0.016, d * 0.25], r: [0.3, 0.2, 0] }));
  },
  // a white sauce boat of bright orange sauce on purple; behind it what makes it sour and
  // sweet: half a lime and a tomato
  sweetsour(g, w, d) {
    basket(g, w, d, L.basketPurple, darken(L.basketPurple, 0.42), 0.032);
    g.add(place(tomato(0.057), { p: [-w * 0.24, FLOOR + 0.016, -d * 0.31], r: [0.35, 0.4, -0.1] }));
    g.add(place(halfLime(0.066), { p: [w * 0.27, FLOOR + 0.05, -d * 0.26], r: [0.45, 0, -0.1] }));
    g.add(place(sauceBoat(0.126, 0.09), { p: [w * 0.03, FLOOR, d * 0.1], r: [0, Math.PI - 0.4, 0] }));
  },
  // a rack of four raw ribs, the white bones sticking out toward the cook
  ribs(g, w, d) {
    basket(g, w, d, L.basketRose, L.roseFloor, 0.032);
    g.add(place(ribRack(w * 0.88, d * 0.46, 4), { p: [0, FLOOR, -d * 0.22], r: [0, 0.04, 0] }));
  },
  // bak kut teh stock: an earthen bowl of brown broth, the herbs afloat few and big
  herbs(g, w, d) {
    const r = Math.min(w, d) * 0.49, h = 0.085, y = h * 0.8, rs = r * 0.88, G = L.crock, E = L.crockRim;
    g.add(part(lathe([[0, 0, G], [r * 0.5, 0, G], [r * 0.54, 0.012, G], [r * 0.82, h * 0.45, G], [r * 0.98, h * 0.9, G], [r, h, E], [r * 0.985, h + 0.007, E], [r * 0.9, h, E], [r * 0.86, h * 0.7, E]], 32), null, 'gloss'));
    g.add(part(sheet(round(rs), () => y, (x, yy, z, f) => mix(mix(L.brothDeep, S.broth, clamp(f * 1.5)), L.brothLight, Math.pow(f, 5)), { rings: 5, seg: 28, skirt: 0.004 }), null, 'gloss'));
    const afloat = (o, fx, fz, ry, lift = 0) => g.add(place(group([o]), { p: [fx * rs, y + lift, fz * rs], r: [0.08, ry, 0] }));
    afloat(starAnise(0.056), -0.4, -0.36, 0.2, 0.004);
    afloat(rootSlice(0.12, 3), 0.36, -0.42, 0.35, 0.001);
    afloat(rootSlice(0.1, 8), -0.42, 0.42, -0.4, 0.001);
    [[0.08, 0.12, 0.5], [0.5, 0.2, -0.7], [0.18, 0.62, 0.15]].forEach(([fx, fz, ry], i) => afloat(redDate(0.074, 5 + i), fx, fz, ry, -0.012));
    [[-0.02, -0.72], [-0.12, -0.18], [-0.75, 0.02], [0.78, -0.12], [-0.1, 0.44], [0.56, 0.56]].forEach(([fx, fz], i) => afloat(part(sph(0.012, 7, 5).scale(1.5, 0.8, 1), S.goji, 'gloss'), fx, fz, i * 1.3, 0.002));
  },
  // one big silver pomfret in a teal fish box, a few lumps of ice around it
  fish(g, w, d) {
    basket(g, w, d, L.basketTeal, darken(L.basketTeal, 0.3));
    const R = rng(21), len = Math.min(w * 0.92, d * 1.14);
    for (const [fx, fz] of [[-0.37, -0.35], [0.38, 0.33], [0.24, 0.38], [-0.36, 0.34], [0.38, -0.36]]) {
      g.add(part(box(0.044, 0.032, 0.04), mix(L.ice, L.iceShade, 0.3 + R() * 0.5), 'gloss', { p: [fx * w, FLOOR + 0.016, fz * d], r: [R() * 2, R() * 2, R() * 2] }));
    }
    g.add(place(pomfret(len), { p: [0, FLOOR + 0.022, -d * 0.03], r: [0.08, -0.06, 0] }));
  },
  // a whole knobbly ginger root beside spring onions with their white ends and roots
  ginger(g, w, d) {
    basket(g, w, d, L.basketLime, L.limeFloor, 0.032);
    g.add(place(gingerRoot(), { p: [-w * 0.23, FLOOR, -d * 0.03], r: [0, 1.25, 0] }));
    const R = rng(29), stalks = [];
    for (let i = 0; i < 4; i++) stalks.push(...springOnion(w * lerp(0.12, 0.38, i / 3), FLOOR + (i % 2) * 0.012, d * (0.16 - 0.03 * (i % 2)), d * 0.6, lerp(-0.05, 0.03, i / 3), R));
    g.add(part(merge(stalks), null, 'soft'));
    g.add(part(rbox(w * 0.35, 0.045, 0.016, 0.006, 1), L.rubberBand, 'soft', { p: [w * 0.25, FLOOR + 0.012, -d * 0.06] }));
  },
};

export const INGREDIENT_IDS = Object.keys(PILES);

// The raw ingredient heaped in a tray whose inner floor is w x d. Origin: centre of the
// tray floor (y = 0); the heap is 0.05-0.13 high so it shows above the 0.07 tray rim.
export function pile(id, { w = 0.33, d = 0.33 } = {}) {
  const build = PILES[id];
  if (!build) throw new Error('unknown ingredient: ' + id);
  const g = group([], null, 'pile-' + id);
  build(g, w, d);
  g.userData.ingredient = id;
  return bake(g);
}

/* ------------------------------------------------------------------- bits */

// A liquid thrown into the station: a glossy splash with a few flying drops.
function splash(g, color, shine, seed, drops = 4) {
  const R = rng(seed), area = splat(0.085, seed, 0.22);
  g.add(part(sheet(area, (x, z, f) => 0.012 * (1 - f * f) + 0.003, (x, y, z, f) => mix(color, shine, Math.pow(f, 3) * 0.6), { rings: 3, seg: 24, skirt: 0.004 }), null, 'gloss'));
  for (const s of spots(drops, round(0.098), R, { inner: 0.8, outer: 0.92 })) g.add(part(sph(lerp(0.008, 0.013, R()), 6, 4), color, 'gloss', { p: [s.x, 0.004, s.z], s: [1, 0.55, 1] }));
}

const BITS = {
  // one scoop off the paddle
  rice(g, seed) {
    const area = splat(0.088, seed, 0.1), lump = (x, z) => Math.sin(x * 70 + seed) * Math.cos(z * 64);
    const top = (x, z) => heap(area, 0.042)(x, z) + 0.003 * lump(x, z);
    g.add(part(sheet(area, top, (x, y, z, f) => mix(S.rice, L.riceShade, clamp(0.3 - 0.4 * lump(x, z) + f * f * 0.3)), { rings: 3, seg: 16, skirt: 0.004 }), null, 'soft'));
    g.add(strew((R) => grainGeo(lerp(0.022, 0.028, R()), 0.012, mix(S.rice, L.riceLight, R())), top, round(0.085), { n: 22, seed, lift: 0.002, rise: 0, outer: 0.96 }));
  },
  // three stalks, leaves and all
  kangkung(g, seed) {
    const R = rng(seed), stems = [], leaves = [];
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * 0.03, heading = (i - 1) * 0.12 + (R() - 0.5) * 0.08;
      stems.push(...kangkungStalk(-0.098 + R() * 0.008, 0.004 + i * 0.003, z, 0.096, heading, R, 1.2));
      leaves.push(arrowLeaf(0.078, R()).rotateZ(0.08).rotateY(-heading * 2).translate(0.006, 0.014 + i * 0.004, z * 1.1));
    }
    g.add(part(merge(stems), null, 'gloss'), part(merge(leaves), null, 'soft'));
  },
  pork(g, seed) {
    const R = rng(seed);
    for (const s of spots(3, round(0.068), R, { inner: 0.72, outer: 0.76 })) g.add(place(group([porkChunk(0.037, seed * 7 + Math.floor(R() * 99))]), { p: [s.x, 0, s.z], r: [0, s.ry, 0] }));
  },
  pineapple(g, seed) {
    const R = rng(seed);
    for (const s of spots(3, round(0.068), R, { inner: 0.74, outer: 0.78 })) g.add(place(pineappleChunk(R), { p: [s.x, 0, s.z], r: [0, s.ry, 0] }));
    g.add(part(petalGeo(0.055, 0.045, S.capsicumGreen, darken(S.capsicumGreen, 0.25)), null, 'gloss', { p: [0.004, 0.012, -0.004], r: [0, R() * TAU, 0] }));
    g.add(part(petalGeo(0.045, 0.038, S.capsicumRed, darken(S.capsicumRed, 0.25)), null, 'gloss', { p: [-0.07, 0.002, 0.045], r: [0, R() * TAU, 0] }));
  },
  sweetsour: (g, seed) => splash(g, mix(S.sweetSour, L.sauceOrange, 0.4), L.sauceLight, seed),
  ribs(g, seed) {
    const R = rng(seed), a0 = R() * TAU;
    for (let i = 0; i < 3; i++) {
      const a = a0 + (i / 3) * TAU + (R() - 0.5) * 0.3;
      g.add(place(ribPiece(seed * 5 + i), { p: [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05], r: [0, -a + Math.PI / 2 + (R() - 0.5) * 0.5, 0] })); // each lies across its own radius, so none sticks out
    }
  },
  // a splash of broth that carries a red date and two goji berries
  herbs(g, seed) {
    const R = rng(seed + 3);
    splash(g, S.broth, L.brothLight, seed, 3);
    g.add(place(group([redDate(0.04, seed)]), { p: [0.012, 0.006, -0.006], r: [0, R() * TAU, 0] }));
    for (const s of spots(2, round(0.06), R, { inner: 0.6, outer: 0.7 })) g.add(part(sph(0.009, 5, 3), S.goji, 'gloss', { p: [s.x, 0.012, s.z], s: [1.4, 0.8, 1] }));
  },
  // one small whole fish
  fish: (g, seed) => g.add(place(pomfret(0.2), { r: [0, rng(seed)() * TAU, 0] })),
  // a pinch: yellow shreds and green shreds mixed, one chilli slice
  ginger(g, seed) {
    const tones = [S.ginger, S.springOnion, L.gingerLight, L.onionDark];
    g.add(strew((R, i) => shredGeo(lerp(0.07, 0.095, R()), 0.012, (R() - 0.5) * 0.04, tones[i % 4]), FLAT, round(0.07), { n: 12, seed, lift: 0.003, rise: 0.006, outer: 0.7 }));
    g.add(place(chilliSlice(0.017), { p: [0.01, 0.01, 0.006], r: [0.2, 0, 0.15] }));
  },
};

// A handful of an ingredient as it lands in a station: fits inside radius 0.11, lies on y = 0.
export function bits(id, seed = 1) {
  const build = BITS[id];
  if (!build) throw new Error('unknown ingredient: ' + id);
  const g = group([], null, 'bits-' + id);
  build(g, seed);
  g.userData.ingredient = id;
  return bake(g);
}

/* -------------------------------------------------------------------- dev */

// Viewer helper (dev/viewer.html): a pile in a six-column tray.
export function _devTray(id) {
  const t = tray({ w: 0.40 }), p = pile(id);
  p.position.y = t.userData.foodY;
  return group([t, p], null, 'devTray');
}
