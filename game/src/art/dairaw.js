// Raw ingredients of stage 3 (大炒): what lies in nine of the twelve steel trays and
// what flies from a tray into a wok, the claypot or the steamer.
//   pile(id)        the raw ingredient filling a tray
//   bits(id, seed)  the handful that is thrown into a station
// Same contract and conventions as food.js (stage 1). The other three trays (egg, prawn,
// sambal) are food.js's.
//
// Reading distance: at six columns a tray is 60 px wide on a phone, so every tray is ONE
// idea: a silhouette plus the ingredient's own colour. The trays that could be mixed up
// are kept apart on purpose:
//   sweetsour / stage 1's sambal   wide steel basin, flat bright orange, ladle  <->  small
//                                  white bowl, lumpy dark red paste
//   pork / stage 1's egg           craggy golden nuggets heaped on white paper  <->  smooth
//                                  tan ovals in rows
//   pineapple / ginger             big yellow chunks, mixed  <->  fine shreds in two
//                                  separate halves, yellow and green
//   ribs / stage 1's prawn         straight pink blocks with white bone ends on steel  <->
//                                  orange curls on ice
// Food is only ever seen from above, so heaps, liquids, leaves and the fish are open top
// surfaces (sheet / ribbon below), as in food.js.
import { THREE, C, rng, lerp, clamp, TAU, part, group, place, bake, merge, sweep, blob, box, cyl, sph, slab, rbox, lathe, disc, paintFn, paintGrad, mix, darken, lighten } from './kit.js';
import { tray } from './cookware.js';

// Base colours from the stage-3 colour sheet. The cooked versions of these ingredients
// (another module) start from exactly the same values, so raw and cooked match.
const S = {
  rice: 0xfbf6e6, kangkungLeaf: 0x3f9a3a, kangkungStem: 0x8fc45a, friedPork: 0xd98a3a,
  pineapple: 0xf7c531, capsicumGreen: 0x4caf50, capsicumRed: 0xd8362b, sweetSour: 0xe0452a,
  rib: 0xe4a39a, bone: 0xf3ead8, broth: 0x5a3a22, herb: 0xb98d4f, redDate: 0x8a1f1a, goji: 0xd94a2a,
  fish: 0xcfd8dc, fishBelly: 0xf2f4f5, ginger: 0xe9c46a, springOnion: 0x58a942,
};

// Shades, highlights and prop colours neither the sheet nor the kit palette has.
const L = {
  riceShade: 0xc8c4b6, riceLight: 0xffffff, paddle: 0xd99a52, paddleDark: 0xa8682c,
  leafDark: 0x2c7a30, leafLight: 0x62b84c, stemPale: 0xcfe6a0, stemHollow: 0x3f7a34, bundleShade: 0x1f5a2a, rubberBand: 0xe5342b,
  batterLight: 0xf6bd5a, batterDark: 0xa35a1c, greasePaper: 0xfff8e8, greaseSpot: 0xe9d3a0,
  pineCore: 0xfff0a0, pineDeep: 0xe09a12, pineShade: 0x9a6a0e, onion: 0xfff8ee, onionEdge: 0xf0dbe4,
  sauceLight: 0xff9638, sauceShine: 0xffd08a, sauceDeep: 0xc2351c,
  ribMeat: 0xc85f5c, ribFat: 0xf9ddd2, marrow: 0xd9a79a,
  brothDeep: 0x38220f, brothLight: 0x8a5a2c, bowlJade: 0x3fae8a, bowlJadeDark: 0x2a8468,
  garlicSkin: 0xfffaf0, garlicShade: 0xc9b3c2, garlicTip: 0xb99868, dateLight: 0xb8402e, herbLight: 0xe0c088, herbDark: 0x84602c,
  fishBack: 0x6f8a9e, fishFin: 0x8098aa, fishFinDark: 0x56708a, fishGill: 0x7b90a1, eyeWhite: 0xfffdf2, eyeBlack: 0x17181c,
  ice: 0xe4f4fb, iceShade: 0x8fc6e2,
  gingerLight: 0xf8e2a0, gingerShade: 0xcfa94e, onionPale: 0xc4e39a, onionDark: 0x3d8a34, onionShade: 0x2f7a2c,
  chilli: 0xe22d1f, chilliSeed: 0xffc98a,
};

const UP = new THREE.Vector3(0, 1, 0);
const FLAT = () => 0;

/* ----------------------------------------------------------------- shapes */

// Footprints that food can cover. radius(a): outline distance at angle a;
// norm(x, z): 0 at the centre, 1 on the outline.
const round = (r) => ({ radius: () => r, norm: (x, z) => Math.hypot(x, z) / r });
// Rounded rectangle (superellipse): the inside of a tray.
const pad = (w, d) => ({
  radius: (a) => Math.pow(Math.pow(Math.abs(Math.cos(a)) / (w / 2), 4) + Math.pow(Math.abs(Math.sin(a)) / (d / 2), 4), -0.25),
  norm: (x, z) => Math.pow(Math.pow(Math.abs(x) / (w / 2), 4) + Math.pow(Math.abs(z) / (d / 2), 4), 0.25),
});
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
// index triples in any winding (every triangle is turned to face up).
function patch(verts, tris) {
  const pos = [], col = [], idx = [];
  for (const [x, y, z, hex] of verts) { _col.set(hex); pos.push(x, y, z); col.push(_col.r, _col.g, _col.b); }
  for (const [a, b, c] of tris) {
    const A = verts[a], B = verts[b], D = verts[c];
    const up = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]); // y of (B - A) x (D - A)
    if (up >= 0) idx.push(a, b, c); else idx.push(a, c, b);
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

// Push whatever sticks out of the box |x - cx| <= hw, |z| <= hd back in: loose shreds
// are held in by the tray walls instead of passing through them.
function confine(mesh, hw, hd, cx = 0) {
  const pos = mesh.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, clamp(pos.getX(i), cx - hw, cx + hw), pos.getY(i), clamp(pos.getZ(i), -hd, hd));
  return mesh;
}

/* ----------------------------------------------------------------- pieces */

// One grain of cooked rice lying along x: fat in the middle, shaded at the edges.
const grainGeo = (len, w, color) => ribbon([[-len / 2, 0, 0], [0, w * 0.15, 0], [len / 2, 0, 0]], { w, h: w * 0.55, seg: 2, color, taper: 0.45, shade: 0.2 });

// Rice paddle lying along +x on y = 0, the middle of its round blade at the origin.
function paddle() {
  const rb = 0.046, a0 = 0.22, pts = [];
  for (let i = 0; i <= 12; i++) { const a = a0 + (TAU - 2 * a0) * (i / 12); pts.push([Math.cos(a) * rb * 1.12, Math.sin(a) * rb]); }
  pts.push([0.15, -0.012], [0.16, 0], [0.15, 0.012]);
  return part(paintGrad(slab(pts, 0.009, 0.003, 4), L.paddle, L.paddleDark, 'x', 1.6), null, 'soft');
}

// One stalk of kangkung along +x from the cut end at (x, y, z): a pale hollow stem that
// carries arrow-shaped leaves, each { at: 0..1 along the stem, turn: radians off the
// stem, len }. Returns the geometries { stem, cut, leaves: [...] }.
function kangkungStalk(x, y, z, len, heading, leaves, R) {
  const dx = Math.cos(heading), dz = Math.sin(heading), bow = (R() - 0.5) * 0.02;
  const at = (t, up = 0) => [x + dx * len * t - dz * bow * Math.sin(t * Math.PI), y + up, z + dz * len * t + dx * bow * Math.sin(t * Math.PI)];
  const stem = ribbon([at(0), at(0.5, 0.004), at(1)], { w: 0.017, h: 0.009, seg: 5, color: (t) => mix(L.stemPale, S.kangkungStem, clamp(t * 1.8)), taper: 0.85, shade: 0.34 });
  // the cut end shows that the stem is a tube
  const cut = paintFn(disc(0.0082, 8), (cx, cy, cz) => (Math.hypot(cx, cz) < 0.002 ? L.stemHollow : L.stemPale));
  cut.rotateZ(1.05).rotateY(-heading).translate(x - dx * 0.001, y + 0.003, z - dz * 0.001);
  const blades = leaves.map(({ at: t, turn, len: ll }) => {
    const [bx, by, bz] = at(t), th = heading + turn, lx = Math.cos(th), lz = Math.sin(th), curl = (R() - 0.5) * 0.02, tone = R();
    // arrowhead: two shoulders right behind the stalk, then a long point
    const width = (u) => 0.052 * (ll / 0.11) * (u < 0.2 ? lerp(0.35, 1, u / 0.2) : Math.pow(1 - (u - 0.2) / 0.8, 0.8));
    return ribbon([[bx, by + 0.004, bz], [bx + lx * ll * 0.5 - lz * curl, by + 0.02, bz + lz * ll * 0.5 + lx * curl], [bx + lx * ll, by + 0.002, bz + lz * ll]],
      { w: width, h: 0.007, seg: 6, taper: 1, shade: 0.36, color: (u) => mix(mix(S.kangkungLeaf, L.leafLight, tone * 0.5), L.leafDark, u * 0.5) });
  });
  return { stem, cut, leaves: blades };
}

// A chunk of battered, deep-fried pork resting on y = 0: craggy, gold on the crests and
// brown in the folds.
function porkChunk(r, seed) {
  const R = rng(seed), squash = 0.8, geo = blob(r, { squash, amp: 0.27, freq: 2.5, seed, ws: 10, hs: 7 });
  geo.scale(lerp(1.05, 1.3, R()), 1, 1);
  paintFn(geo, (x, y, z) => {
    const bulge = clamp((Math.hypot(x / 1.15, y / squash, z) / r - 0.86) / 0.24), sun = clamp(y / (r * squash) * 0.5 + 0.5);
    return mix(mix(L.batterDark, S.friedPork, clamp(bulge * 1.6)), L.batterLight, bulge * sun * 0.75);
  });
  return part(geo, null, 'soft', { p: [0, r * squash * 0.95, 0] });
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

// A whole garlic bulb standing on y = 0: fat cloves under a papery point.
function garlicGeo(r) {
  const geo = sph(r, 15, 9), pos = geo.attributes.position, lobe = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), side = Math.hypot(x, z) / r, k = 1 + 0.16 * side * Math.cos(Math.atan2(z, x) * 5);
    lobe.push(k);
    pos.setXYZ(i, x * k, y * 0.8 + r * 0.8 + (y > 0 ? Math.pow(y / r, 4) * r * 0.55 : 0), z * k);
  }
  geo.computeVertexNormals();
  return paintFn(geo, (x, y, z, i) => (y > r * 2.0 ? L.garlicTip : mix(L.garlicShade, L.garlicSkin, clamp((lobe[i] - 0.9) / 0.12))));
}

// A dried red date lying along x on y = 0, wrinkled.
function redDate(len, seed) {
  const geo = blob(len / 2, { squash: 0.62, amp: 0.22, freq: 4.5, seed, ws: 8, hs: 5 });
  geo.scale(1, 1, 0.62);
  paintFn(geo, (x, y, z) => mix(S.redDate, L.dateLight, clamp(y / (len * 0.3)) * 0.8));
  return part(geo, null, 'gloss', { p: [0, len * 0.2, 0] });
}

// A slice of dried angelica root: a flat, ragged tan chip, pale in the middle.
function herbSlice(len, seed) {
  const out = splat(1.15, seed, 0.16), area = { radius: (a) => out.radius(a) / Math.hypot(Math.cos(a) / (len / 2), Math.sin(a) / (len * 0.3)), norm: (x, z) => Math.hypot(x / (len / 2), z / (len * 0.3)) };
  return part(sheet(area, (x, z, f) => 0.006 - f * f * 0.002, (x, y, z, f) => (f > 0.8 ? L.herbDark : mix(L.herbLight, S.herb, f * 1.3)), { rings: 3, seg: 12, skirt: 0.006 }), null, 'matte');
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

// Crushed ice filling a tray: the fish lie on it. Returns its height field.
function iceBed(g, area, h, seed) {
  const R = rng(seed), frost = (x, z) => Math.sin(x * 55 + 1) * Math.cos(z * 48);
  const top = (x, z) => heap(area, 0.016 + h, 0.016 + h * 0.4)(x, z) + 0.004 * frost(x, z);
  g.add(part(sheet(area, top, (x, y, z) => mix(L.ice, L.iceShade, 0.6 + 0.4 * frost(x, z)), { rings: 4, seg: 20, skirt: 0.004 }), null, 'gloss'));
  for (const s of spots(7, area, R, { inner: 0.86, outer: 0.93, phase: 0.75 })) { // along the walls, clear of the fish
    const cube = part(box(0.03, 0.022, 0.026), mix(L.ice, L.iceShade, R() * 0.5), 'gloss');
    cube.rotation.set(R() * 2, R() * 2, R() * 2);
    cube.position.set(s.x, top(s.x, s.z) + 0.004, s.z);
    g.add(cube);
  }
  return top;
}

// One fine shred (ginger, spring onion) lying along x, bowed sideways by `bend`.
const shredGeo = (len, w, bend, color) => ribbon([[-len / 2, 0, 0], [-len * 0.1, w * 0.3, bend], [len / 2, 0, -bend * 0.5]], { w, h: w * 0.55, seg: 3, color, taper: 0.5, shade: 0.34 });

// A round slice of red chilli lying on y = 0, pale seeds in the middle.
function chilliSlice(r) {
  return part(paintFn(cyl(r, r, 0.007, 8), (x, y, z) => (Math.hypot(x, z) < r * 0.5 ? L.chilliSeed : L.chilli)), null, 'gloss', { p: [0, 0.0035, 0] });
}

/* ------------------------------------------------------------------ piles */

const PILES = {
  // a white dome speckled with grains, and a wooden paddle stuck in it
  rice(g, w, d) {
    const area = pad(w * 0.97, d * 0.97), mound = round(Math.min(w, d) * 0.45);
    const lump = (x, z) => Math.sin(x * 62 + 1.3) * Math.cos(z * 57 + 0.4) + 0.5 * Math.sin((x + z) * 95);
    // a round scooped-up dome on a tray floor covered in rice: a slab of white would be anything
    const top = (x, z) => 0.008 + Math.max(heap(area, 0.02, 0.016)(x, z), heap(mound, 0.088, 0, 0.6)(x, z)) + 0.004 * lump(x, z);
    g.add(part(sheet(area, top, (x, y, z) => mix(S.rice, L.riceShade, clamp(0.5 - 0.5 * lump(x, z))), { rings: 9, seg: 28, skirt: 0.004 }), null, 'soft'));
    g.add(strew((R) => grainGeo(lerp(0.02, 0.027, R()), 0.011, mix(S.rice, L.riceLight, 0.4 + 0.6 * R())), top, area, { n: 200, seed: 31, lift: 0.002, rise: 0, outer: 0.93 }));
    // dug into the flank of the dome (the far half of the blade is under the rice), the handle pointing at the cook
    g.add(place(paddle(), { p: [0.045, top(0.045, 0.03) - 0.008, 0.03], r: [0, -0.5, 0.17] }));
  },
  // a market bunch: pale stems to the left, held by a rubber band, dark leaves fanning out to the right
  kangkung(g, w, d) {
    const R = rng(41), stems = [], cuts = [], leaves = [], n = 10;
    g.add(part(rbox(w * 0.7, 0.046, d * 0.46, 0.016, 1), L.bundleShade, 'soft', { p: [-0.02, 0.023, 0] }));
    for (let i = 0; i < n; i++) {
      const f = lerp(-1, 1, i / (n - 1)), top = i % 2; // every second stalk lies on top
      // side leaves lean back toward the middle of the bunch so that none leaves the tray
      const stalk = kangkungStalk(-w * 0.47 + R() * 0.012, 0.048 + top * 0.016 + R() * 0.004, f * d * 0.2, w * lerp(0.56, 0.63, R()), f * 0.22 + (R() - 0.5) * 0.06, [
        { at: lerp(0.58, 0.7, R()), turn: -f * 0.45 - 0.55 - R() * 0.3, len: lerp(0.085, 0.105, R()) },
        { at: lerp(0.74, 0.86, R()), turn: -f * 0.45 + 0.55 + R() * 0.3, len: lerp(0.085, 0.105, R()) },
        { at: 0.97, turn: (R() - 0.5) * 0.4, len: lerp(0.098, 0.108, R()) },
      ], R);
      stems.push(stalk.stem); cuts.push(stalk.cut); leaves.push(...stalk.leaves);
    }
    g.add(part(merge(stems), null, 'gloss'), part(merge(cuts), null, 'soft'), part(merge(leaves), null, 'soft'));
    const bx = -w * 0.22, bz = d * 0.245;
    g.add(part(ribbon([[bx, 0.03, -bz], [bx, 0.068, -bz * 0.92], [bx + 0.003, 0.078, 0], [bx, 0.068, bz * 0.92], [bx, 0.03, bz]], { w: 0.011, h: 0.003, shape: 'flat', seg: 10, color: L.rubberBand, taper: 1, shade: 0.2 }), null, 'soft'));
  },
  // golden nuggets heaped on grease-proof paper: batter reads best against white
  pork(g, w, d) {
    const R = rng(53), area = pad(w * 0.99, d * 0.99), spot = (x, z) => clamp(Math.sin(x * 31 + 2) * Math.cos(z * 27 + 1) * 2 - 0.9);
    g.add(part(sheet(area, (x, z, f) => 0.005 + 0.03 * Math.pow(f, 8), (x, y, z) => mix(L.greasePaper, L.greaseSpot, spot(x, z)), { rings: 4, seg: 24, skirt: 0.002 }), null, 'matte'));
    const chunk = (x, y, z, r) => g.add(place(group([porkChunk(r, Math.floor(R() * 999) + 1)]), { p: [x + (R() - 0.5) * 0.012, y, z + (R() - 0.5) * 0.012], r: [(R() - 0.5) * 0.5, R() * TAU, (R() - 0.5) * 0.5] }));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) chunk((i - 1) * w * 0.29, 0.004, (j - 1) * d * 0.29, 0.043);
    for (const [fx, fz] of [[-0.15, -0.14], [0.16, -0.15], [-0.16, 0.15], [0.15, 0.16]]) chunk(fx * w, 0.04, fz * d, 0.041);
    chunk(0, 0.062, 0, 0.04);
  },
  // sweet-and-sour vegetables: big yellow pineapple chunks with capsicum and onion
  pineapple(g, w, d) {
    const R = rng(67), area = pad(w * 0.97, d * 0.97), surf = heap(area, 0.062, 0.004);
    // the chunks underneath, out of the light
    g.add(part(sheet(pad(w * 0.66, d * 0.66), (x, z) => surf(x, z) + 0.006, (x, y, z, f) => mix(L.pineDeep, L.pineShade, clamp(0.35 + f * f)), { rings: 3, seg: 20, skirt: 0.012 }), null, 'gloss'));
    spots(19, area, R, { outer: 0.77, phase: 0.6 }).forEach((s) => {
      const one = group([place(pineappleChunk(R), { r: [(R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.4] })]);
      g.add(sit(one, surf, s.x, s.z, { ry: s.ry, lift: 0.002 }));
    });
    const over = (x, z) => surf(x, z) + 0.04, petals = [[S.capsicumGreen, darken(S.capsicumGreen, 0.25)], [S.capsicumRed, darken(S.capsicumRed, 0.25)], [L.onion, L.onionEdge]];
    g.add(strew((R2, i) => petalGeo(lerp(0.05, 0.06, R2()), lerp(0.042, 0.05, R2()), ...petals[i % 3]), over, area, { n: 11, seed: 71, lift: 0.004, rise: 0.008, kind: 'gloss', phase: 1.9, inner: 0.15, outer: 0.78 }));
  },
  // a wide steel basin of bright, runny sweet-and-sour sauce, the ladle resting in it
  sweetsour(g, w, d) {
    const r = Math.min(w, d) * 0.485, h = 0.082, y = h * 0.78, rs = r * 0.83;
    const basin = lathe([[0, 0], [r * 0.42, 0], [r * 0.5, 0.008], [r * 0.8, h * 0.5], [r * 0.95, h - 0.008], [r, h - 0.002], [r, h + 0.004], [r * 0.9, h + 0.004], [r * 0.87, h - 0.004], [r * 0.76, h * 0.5], [r * 0.5, h * 0.2], [0, h * 0.16]], 32);
    g.add(part(paintGrad(basin, C.steelDark, lighten(C.steel, 0.3), 'y', 1.4), null, 'metal'));
    // flat and glossy, with broad light streaks: it has to look poured, not scooped
    const streak = (x, z) => clamp(0.42 + Math.sin(x * 24 - z * 15 + 0.6) * Math.cos(z * 19 + x * 6 + 1.1) * 1.2);
    const colour = (x, yy, z, f) => mix(mix(mix(S.sweetSour, L.sauceLight, streak(x, z)), L.sauceShine, clamp(streak(x, z) * 2.2 - 1.3) * 0.45), L.sauceDeep, Math.pow(f, 5) * 0.7);
    g.add(part(sheet(round(rs), () => y, colour, { rings: 5, seg: 28, skirt: 0.004 }), null, 'gloss'));
    // ladle: its cup sits in the sauce, full; the handle leans on the rim toward the cook's right
    const cx = -r * 0.2, cz = r * 0.2, rc = 0.047;
    const cup = lathe([[0, -0.03], [rc * 0.62, -0.024], [rc * 0.95, -0.008], [rc, 0.004], [rc * 0.9, 0.006], [rc * 0.82, -0.004], [0, -0.004]], 16);
    const ladle = group([
      part(cup, lighten(C.steel, 0.3), 'metal'),
      part(disc(rc * 0.84, 14), L.sauceLight, 'gloss', { p: [0, 0.002, 0] }),
      part(sweep([[rc * 0.85, 0.002, 0], [r * 0.6, 0.022, 0], [r * 1.02, 0.04, 0], [r * 1.17, 0.043, 0], [r * 1.23, 0.03, 0]], { rx: 0.009, ry: 0.006, radial: 5, tubular: 10 }), lighten(C.steel, 0.25), 'metal'),
    ]);
    g.add(place(ladle, { p: [cx, y + 0.012, cz], r: [0, 0.62, 0] }));
  },
  // raw ribs: short pink pieces, the white bone showing at every cut end
  ribs(g, w, d) {
    const R = rng(83);
    const rib = (x, y, z, ry, tilt = 0) => g.add(place(ribPiece(Math.floor(R() * 999) + 1), { p: [x, y, z], r: [0, ry, tilt], s: 1.26 }));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) rib((i - 1) * w * 0.32 + (R() - 0.5) * 0.01, 0.002, (j - 0.5) * d * 0.44 + (R() - 0.5) * 0.016, Math.PI / 2 + (R() - 0.5) * 0.4);
    for (const [fx, fz, ry] of [[-0.19, 0.02, 0.3], [0.2, -0.03, -0.35]]) rib(fx * w, 0.046, fz * d, ry, (R() - 0.5) * 0.2);
    for (const [fx, fz, ry] of [[-0.02, -0.24, 0.1], [0.03, 0.25, -0.15]]) rib(fx * w, 0.05, fz * d, ry, (R() - 0.5) * 0.2);
    rib(0.005, 0.074, 0, 0.8, 0.06);
  },
  // bak kut teh soup base: dark broth in a bowl, a whole garlic bulb and dried herbs afloat
  herbs(g, w, d) {
    const r = Math.min(w, d) * 0.48, h = 0.09, y = h * 0.74, rs = r * 0.9, R = rng(97), J = L.bowlJade, W = C.ceramic;
    // a jade-green soup bowl, cream inside: nothing like the steel basin or the sambal bowl
    g.add(part(lathe([[0, 0, L.bowlJadeDark], [r * 0.45, 0, L.bowlJadeDark], [r * 0.48, 0.014, L.bowlJadeDark], [r * 0.72, h * 0.3, J], [r * 0.94, h * 0.72, J], [r, h, J],
      [r * 0.985, h + 0.006, J], [r * 0.94, h - 0.002, J], [r * 0.94, h - 0.002, W], [r * 0.88, h * 0.7, W], [r * 0.64, h * 0.3, W], [0, h * 0.1, W]], 32), null, 'gloss'));
    // thin soup: amber where it is shallow at the wall, almost black in the middle
    g.add(part(sheet(round(rs), () => y, (x, yy, z, f) => mix(mix(L.brothDeep, S.broth, clamp(f * 1.4)), L.brothLight, Math.pow(f, 4)), { rings: 4, seg: 28, skirt: 0.004 }), null, 'gloss'));
    g.add(part(garlicGeo(0.042), null, 'soft', { p: [-rs * 0.3, y - 0.026, -rs * 0.1], r: [0.3, 0, -0.15] }));
    [[0.34, -0.42, 0.4], [0.56, 0.08, 1.3], [-0.05, 0.52, -0.3]].forEach(([fx, fz, ry], i) => g.add(place(group([redDate(0.05, 5 + i)]), { p: [fx * rs, y - 0.008, fz * rs], r: [0, ry, 0] })));
    [[-0.5, 0.45, 0.7, 0.088], [0.12, 0.0, -0.5, 0.07]].forEach(([fx, fz, ry, len], i) => g.add(place(group([herbSlice(len, 11 + i)]), { p: [fx * rs, y - 0.002, fz * rs], r: [0.1, ry, 0] })));
    for (const s of spots(7, round(rs), R, { inner: 0.3, outer: 0.82, phase: 2.6 })) g.add(part(sph(0.0095, 6, 4), S.goji, 'gloss', { p: [s.x, y + 0.002, s.z], r: [0, s.ry, 0], s: [1.5, 0.8, 1] }));
  },
  // two silver pomfret, head to tail, on crushed ice
  fish(g, w, d) {
    const area = pad(w * 0.98, d * 0.98), ice = iceBed(g, area, 0.042, 21), len = Math.min(w * 0.86, d * 1.1);
    [[-0.035, -0.2, Math.PI - 0.1], [0.035, 0.2, -0.1]].forEach(([fx, fz, ry]) => g.add(sit(pomfret(len), ice, fx * w, fz * d, { ry, lift: 0.004 })));
  },
  // steaming garnish: fine yellow ginger shreds on one side, green spring onion on the other
  ginger(g, w, d) {
    const side = (cx, seed, n, make, light, shade) => {
      const area = pad(w * 0.48, d * 0.97), surf = heap(area, 0.08, 0.016, 1.15), h = group([], { p: [cx, 0, 0] });
      // the shreds underneath: streaked, so that the gaps between the top ones do not read as a slab
      const streak = (x, z) => 0.5 + 0.5 * Math.sin(x * 160 + z * 90 + seed);
      h.add(part(sheet(area, (x, z) => surf(x, z) - 0.002, (x, y, z, f) => mix(mix(light, shade, streak(x, z) * 0.7), shade, f * f), { rings: 4, seg: 18, skirt: 0.004 }), null, 'soft'));
      h.add(confine(strew(make, surf, area, { n, seed, lift: 0.003, rise: 0.012, outer: 0.92 }), w * 0.238, d * 0.488));
      g.add(h);
      return surf;
    };
    const ginger = side(-w * 0.245, 101, 78, (R) => shredGeo(lerp(0.075, 0.105, R()), 0.0125, (R() - 0.5) * 0.03, mix(S.ginger, L.gingerLight, R() * 0.8)), S.ginger, L.gingerShade);
    const onion = side(w * 0.245, 103, 78, (R) => shredGeo(lerp(0.075, 0.105, R()), 0.0125, (R() - 0.5) * 0.06, R() < 0.14 ? L.onionPale : mix(S.springOnion, L.onionDark, R() * 0.7)), S.springOnion, L.onionShade);
    [[-0.19, -0.1, ginger, -w * 0.245], [0.2, 0.12, onion, w * 0.245]].forEach(([fx, fz, surf, cx], i) => {
      const x = fx * w, z = fz * d;
      g.add(place(group([chilliSlice(0.017)]), { p: [x, surf(x - cx, z) + 0.018, z], r: [0.3 - i * 0.5, i, 0.2] }));
    });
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
      const stalk = kangkungStalk(-0.098 + R() * 0.008, 0.004 + i * 0.003, (i - 1) * 0.03, 0.096, (i - 1) * 0.12 + (R() - 0.5) * 0.08, [
        { at: 0.6, turn: (i - 1) * -0.3 + (R() < 0.5 ? -0.7 : 0.7), len: 0.062 },
        { at: 0.97, turn: (R() - 0.5) * 0.3, len: 0.066 },
      ], R);
      stems.push(stalk.stem, stalk.cut); leaves.push(...stalk.leaves);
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
  sweetsour: (g, seed) => splash(g, S.sweetSour, L.sauceLight, seed),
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
