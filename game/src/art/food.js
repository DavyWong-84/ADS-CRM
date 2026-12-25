// Food: everything edible in the game.
//   pile(id)          raw ingredient heaped in a tray
//   bits(id, seed)    the handful that flies into the wok
//   wokFood(list)     what is in the wok, raw -> fried -> burnt
//   dish(id, flags)   the finished plate
// plus the reusable pieces they are made of (noodles, prawns, greens, eggs...).
// Pieces return UNBAKED meshes / groups so that a pile or a dish can bake once.
//
// Reading distance: on a phone a plated dish is only ~70 px wide. Every model is a few
// bold shapes and 3-4 colour accents; anything smaller than a prawn is texture.
//
// Food is only ever seen from above, so noodles, leaves, omelettes and sauces are
// modelled as open top surfaces (ribbon / sheet below): half the triangles of tubes.
import { THREE, C, rng, lerp, clamp, TAU, part, group, place, bake, merge, sweep, blob, box, cyl, sph, slab, rbox, lathe, torus, disc, paintFn, paintGrad, mix, darken, lighten } from './kit.js';
import { plate, platter, bowl, tray, wok } from './cookware.js';
import { D } from './dims.js';

// Food colours the shared palette does not have.
const F = {
  prawnFresh: 0xffa58a, prawnFreshDark: 0xf2714f, prawnBelly: 0xffe1cf, prawnBellyCooked: 0xffd9c4,
  eggRaw: 0xffffff, albumen: 0xfff8e4, albumenEdge: 0xf3e3bd, yolk: 0xffab1f, friedEggEdge: 0xe2a25a,
  omelette: 0xffe25e, omeletteLight: 0xfff0a6, omeletteCrisp: 0xd9902c,
  eggBrown: 0xd9995f, eggBrownLight: 0xf0bd8a, carton: 0xa89a86,
  radishGold: 0xe9b866, radishBrown: 0xb9742a,
  wokSear: 0x8a4f22, meeGold: 0xd9952b, soyCoat: 0x2a150b, soyShine: 0x6a3c1c, soyDeep: 0x0c0603,
  oysterBelly: 0xc9cabd, oysterCooked: 0xe6e0cc, oysterFrill: 0x5e5a56, oysterFrillCooked: 0xa3957f,
  shellOut: 0x4d4b52, shellIn: 0xf6f9ff, shellShade: 0xc9d3e0,
  lemon: 0xffe14a, lemonRind: 0xf5c21c, lemonPith: 0xfff6d0,
  ice: 0xe9f6fb, iceShade: 0x9fcfe6,
  chiveDark: 0x2c7f3c, chivePale: 0xcfe6a0, choySum: 0x4fae4a,
  lardCrisp: 0xf0b445, chiliSauce: 0xff5a26, sambalDark: 0x8f1c10, sambalOil: 0xff742a,
  char: 0x120d0b, ember: 0xff6a14,
  // what pale food lies in, so that it stands out: the same colours as the name tags (game/data.js)
  basketBlue: 0x2f8fe0, basketPink: 0xe0559b, platePurple: 0x7d4fc9, basketGreen: 0x2f9e55,
  melamineBlue: 0x6ec6e4, melamineJade: 0x45b592,
};

const UP = new THREE.Vector3(0, 1, 0);

/* ----------------------------------------------------------------- shapes */

// Footprints that food can cover. radius(a): outline distance at angle a;
// norm(x, z): 0 at the centre, 1 on the outline.
const round = (r) => ({ radius: () => r, norm: (x, z) => Math.hypot(x, z) / r });
const oval = (rx, rz) => ({
  radius: (a) => 1 / Math.hypot(Math.cos(a) / rx, Math.sin(a) / rz),
  norm: (x, z) => Math.hypot(x / rx, z / rz),
});
// Rounded rectangle (superellipse): the inside of a tray.
const pad = (w, d) => ({
  radius: (a) => Math.pow(Math.pow(Math.abs(Math.cos(a)) / (w / 2), 4) + Math.pow(Math.abs(Math.sin(a)) / (d / 2), 4), -0.25),
  norm: (x, z) => Math.pow(Math.pow(Math.abs(x) / (w / 2), 4) + Math.pow(Math.abs(z) / (d / 2), 4), 0.25),
});

// Height of a hemispherical mound of radius r and height h at distance rho from its centre.
export const dome = (rho, r, h) => h * Math.sqrt(Math.max(0, 1 - (rho / r) * (rho / r)));

// A soft-shouldered heap of height h covering `area`, standing on the height field `base`.
function heapOn(area, h, base = () => 0) {
  return (x, z) => base(x, z) + h * Math.pow(Math.max(0, 1 - area.norm(x, z) ** 2), 0.7);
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

// A strip following a smooth curve through `points`, top side only: one noodle, a leaf,
// a bean sprout, a drizzle of sauce. w: width (number or fn(t)), h: height of the crown,
// shape: 'round' (noodle) | 'flat' (ribbon, leaf), color: hex or fn(t), t = 0..1 along
// the strip. Tips are narrowed by `taper` and tucked down into what they lie on.
// shade: how much darker the two edges are than the crown. This painted-in shadow is
// what separates one strand from the next when a whole plate is 70 px wide.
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

// A patch draped over a height field, top side only: a bed of noodles, an omelette,
// a pool of sauce, crushed ice. area: footprint; height(x, z, f) and color(x, y, z, f)
// get f = 0 at the centre .. 1 at the edge. The outline drops by `skirt` so the patch
// has a visible thickness. cx / cz: where the patch is centred.
function sheet(area, height, color, { rings = 4, seg = 18, skirt = 0.008, cx = 0, cz = 0 } = {}) {
  const pos = [cx, height(cx, cz, 0), cz], frac = [0], idx = [];
  for (let i = 1; i <= rings + 1; i++) {
    const f = Math.min(i, rings) / rings, drop = i > rings ? skirt : 0;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * TAU, rho = area.radius(a) * f;
      const x = cx + Math.cos(a) * rho, z = cz + Math.sin(a) * rho;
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

/* ------------------------------------------------------------------ heat */

// How the fire changes colours. Returns tone(raw, fried, soyTake): the colour of
// something that is `raw` uncooked and `fried` when done. soy: how much dark soy coats
// everything (soyTake = how much of it this ingredient soaks up), chili: sambal stain,
// burnt: charred black whatever it was.
function heat({ cooked = 1, soy = 0, chili = 0, burnt = false } = {}) {
  const tone = (raw, fried = raw, soyTake = 1) => {
    let c = mix(raw, fried, cooked);
    if (soy > 0) c = mix(c, F.soyCoat, soy * soyTake);
    if (chili > 0) c = mix(c, C.sambal, chili * 0.16);
    return burnt ? mix(F.char, c, 0.04) : c;
  };
  // strands coated in soy catch the light: lift a colour toward the soy highlight
  tone.sheen = (color, k) => (burnt ? color : mix(color, F.soyShine, soy * k));
  tone.kind = (k) => (burnt ? 'matte' : k); // charred food has no shine left
  return tone;
}
const DONE = heat();

/* ----------------------------------------------------------------- pieces */

// Noodles looping over a height field inside `area`. Later strands lie higher.
// tones: one is picked per strand; char: colour of the wok-seared patches along a strand;
// len: length of a strand; curl: how tightly it loops (radians per point);
// comb: preferred heading in radians (null = any), for noodles laid out in a tray.
// Returns one mesh.
function noodles(surf, area, { n = 14, w = 0.026, h = 0.006, shape = 'flat', tones = [C.kwayteowFried], char = null, seed = 1, len = 0.2, curl = 0.9, comb = null, pts = 6, seg = 10, rise = 0.012, kind = 'gloss', shade = 0.32 } = {}) {
  const R = rng(seed), geos = [], step = len / (pts - 1);
  spots(n, area, R, { outer: 0.86 }).forEach((s, i) => {
    let { x, z } = s, th = comb == null ? s.ry : comb + (R() < 0.5 ? Math.PI : 0) + (R() - 0.5) * 0.9;
    const bend = (R() < 0.5 ? -1 : 1) * curl * lerp(0.5, 1.3, R()), line = [];
    for (let k = 0; k < pts; k++) {
      line.push([x, surf(x, z) + h * 0.35 + rise * (i / Math.max(1, n - 1)), z]);
      th += bend + (R() - 0.5) * 0.7;
      if (area.norm(x + Math.cos(th) * step, z + Math.sin(th) * step) > 1) th = Math.atan2(-z, -x) + (R() - 0.5) * 1.2; // stay on the heap
      x += Math.cos(th) * step; z += Math.sin(th) * step;
    }
    const base = tones[Math.floor(R() * tones.length)], ph = R() * TAU;
    const color = char == null ? base : (t) => mix(base, char, 0.6 * Math.max(0, Math.sin(t * 9 + ph)) ** 2);
    geos.push(ribbon(line, { w, h, shape, seg, color, shade }));
  });
  return part(merge(geos), null, kind);
}

// The mass under the visible strands: a dark, lumpy patch a little smaller than the
// heap, so the gaps between noodles read as shadow instead of plate.
function bed(surf, area, color, { kind = 'gloss', seg = 26, rings = 4, seed = 1 } = {}) {
  const R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, lo = darken(color, 0.62), hi = darken(color, 0.36);
  const lumpy = { radius: (a) => area.radius(a) * (0.8 + 0.04 * Math.sin(a * 3 + p1) + 0.03 * Math.sin(a * 5 + p2)), norm: area.norm };
  const lump = (x, z) => Math.sin(x * 95 + p1) * Math.cos(z * 85 + p2);
  return part(sheet(lumpy, (x, z) => surf(x, z) - 0.003 + 0.004 * lump(x, z), (x, y, z, f) => mix(hi, lo, clamp(f * f + 0.25 * lump(x, z))), { rings, seg, skirt: 0.012 }), null, kind);
}

// A heap of noodles on a flat surface: bed plus strands. Flat rice noodles by default;
// flat: false gives round noodles. Returns a group.
export function nest({ r = 0.12, h = 0.05, count = 14, w = 0.026, flat = true, colors = [C.kwayteowFried], seed = 1, kind = 'gloss', y0 = 0 } = {}) {
  const area = round(r), surf = heapOn(area, h, () => y0);
  return group([
    bed(surf, area, colors[0], { kind, seed }),
    noodles(surf, area, { n: count, w, h: flat ? w * 0.25 : w * 0.5, shape: flat ? 'flat' : 'round', tones: colors, seed, len: r * 1.6, kind }),
  ], null, 'nest');
}

// Prawn curled into a C, lying on its side on y = 0 (about 0.085 across at s = 1).
function prawnPiece(body, stripe, belly, kind = 'gloss') {
  const R0 = 0.026, a0 = -0.35, span = 4.2, T = 10, radial = 7, pts = [];
  for (let i = 0; i <= 8; i++) { const a = a0 + (i / 8) * span; pts.push([Math.cos(a) * R0, 0.0175, Math.sin(a) * R0]); }
  const girth = (t) => lerp(0.0175, 0.0065, Math.pow(t, 1.2));
  const geo = sweep(pts, { rx: girth, ry: girth, radial, tubular: T });
  const cBody = new THREE.Color(body), cStripe = new THREE.Color(stripe), cBelly = new THREE.Color(belly), c = new THREE.Color();
  paintFn(geo, (x, y, z, i) => {
    const ring = Math.floor(i / radial);
    c.copy(ring <= T && ring % 2 === 1 ? cStripe : cBody); // shell segments
    if (Math.hypot(x, z) < R0 - 0.005) c.lerp(cBelly, 0.8); // pale inner curve
    return c;
  });
  const g = group([part(geo, null, kind)], null, 'prawn');
  const aT = a0 + span, fin = [[-0.004, 0], [0.008, -0.007], [0.021, -0.005], [0.023, 0.004], [0.01, 0.007]];
  for (const side of [-1, 1]) {
    g.add(part(slab(fin, 0.006, 0), stripe, kind, { p: [Math.cos(aT) * R0, 0.004, Math.sin(aT) * R0], r: [0, -(aT + Math.PI / 2) + side * 0.42, 0] }));
  }
  return g;
}
const prawnOf = (tone) => prawnPiece(tone(F.prawnFresh, C.prawn, 0.1), tone(F.prawnFreshDark, C.prawnDark, 0.1), tone(F.prawnBelly, F.prawnBellyCooked, 0.15), tone.kind('gloss'));

// A prawn for other dishes: cooked orange, or raw = as it comes from the tray.
export function prawn({ s = 1, raw = false } = {}) {
  return place(raw ? prawnPiece(F.prawnFresh, F.prawnFreshDark, F.prawnBelly) : prawnOf(DONE), { s });
}

// Shucked oyster lying on y = 0: a plump pale belly sitting on a dark, wavy mantle
// (about 0.1 x 0.07 at s = 1).
function oysterPiece(belly, frill, seed = 1, kind = 'gloss') {
  const r = 0.03, g = sph(r, 16, 7), pos = g.attributes.position, ph = rng(seed)() * TAU;
  const cB = new THREE.Color(belly), cF = new THREE.Color(frill), cols = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), out = Math.hypot(x, z) / r; // 0 at the poles, 1 on the equator
    // upper half: the belly. First ring below the equator: pulled out flat into the mantle. Rest: flat underside.
    const k = y > 0 ? 1 : out > 0.9 ? 1.24 * (1 + 0.1 * Math.sin(Math.atan2(z, x) * 4 + ph)) : 1;
    pos.setXYZ(i, x * 1.25 * k, y > 0 ? y * 0.72 + 0.006 : out > 0.9 ? 0.004 : 0, (z + (x * x) / r * 0.3) * 0.86 * k); // slightly kidney-shaped
    cols.push(cB.clone().lerp(cF, y > 0 ? clamp((out - 0.6) * 3.5) : 1));
  }
  g.computeVertexNormals();
  return part(paintFn(g, (x, y, z, i) => cols[i]), null, kind);
}
const oysterOf = (tone, seed) => oysterPiece(tone(F.oysterBelly, F.oysterCooked, 0.2), tone(F.oysterFrill, F.oysterFrillCooked, 0.2), seed, tone.kind('gloss'));

// One bean sprout lying along x: fat yellow head, tapering white tail.
function sproutGeo(len, bend, stem, head) {
  const pts = [[-len / 2, 0, 0], [-len * 0.1, 0.004, bend], [len / 2, 0.002, -bend * 0.4]];
  return ribbon(pts, { w: (t) => (t < 0.25 ? 0.023 : lerp(0.015, 0.01, t)), h: 0.009, seg: 5, color: (t) => (t < 0.25 ? head : stem), taper: 0.55 });
}

// One cut length of chive lying along x: dark at the leaf end, pale at the root end.
function chiveGeo(len, w, bend, dark, pale) {
  const pts = [[-len / 2, 0, 0], [0, 0.002, bend], [len / 2, 0, 0]];
  return ribbon(pts, { w, h: w * 0.3, shape: 'flat', seg: 3, color: (t) => mix(pale, dark, clamp(t * 2.2 + 0.15)), taper: 0.85 });
}

// Many small ribbon-like things (make(R) returns one geometry lying along x through the
// origin) strewn over a height field. Returns one mesh.
function strew(make, surf, area, { n = 8, seed = 1, lift = 0.003, kind = 'soft', phase = 0, inner = 0, outer = 0.85 } = {}) {
  const R = rng(seed), geos = [], m = new THREE.Matrix4(), holder = new THREE.Object3D();
  for (const s of spots(n, area, R, { phase, inner, outer })) {
    sit(holder, surf, s.x, s.z, { ry: s.ry, lift: lift + R() * 0.006 });
    m.compose(holder.position, holder.quaternion, holder.scale);
    geos.push(make(R).applyMatrix4(m));
  }
  return part(merge(geos), null, kind);
}

// Bean sprouts scattered inside radius r at height y. Returns one mesh.
export function sprouts({ n = 9, r = 0.09, seed = 1, y = 0, surf = () => y, area = round(r), tone = DONE, len = 0.075, outer = 0.85 } = {}) {
  const stem = tone(C.sprout, C.sprout, 0.35), head = tone(C.sproutTip, C.sproutTip, 0.3);
  return strew((R) => sproutGeo(len * lerp(0.8, 1.15, R()), (R() - 0.5) * 0.03, stem, head), surf, area, { n, seed, kind: tone.kind('soft'), phase: 1.1, outer });
}

// Short flat green strips (chives / spring onion) scattered inside radius r at height y.
export function greens({ n = 8, r = 0.09, seed = 1, y = 0, surf = () => y, area = round(r), tone = DONE, color = C.chive, len = 0.065, w = 0.012, outer = 0.85 } = {}) {
  const dark = tone(color, darken(color, 0.12), 0.15), pale = tone(lighten(color, 0.35), lighten(color, 0.2), 0.15);
  return strew((R) => chiveGeo(len * lerp(0.75, 1.15, R()), w, (R() - 0.5) * 0.02, dark, pale), surf, area, { n, seed, kind: tone.kind('soft'), phase: 2.3, outer });
}

// Small soft lumps (scrambled egg curds, minced meat, tofu crumbs).
export function curds({ n = 6, r = 0.08, seed = 1, y = 0, surf = () => y, area = round(r), size = 0.017, colors = [C.egg, C.eggWhite, C.egg], kind = 'soft' } = {}) {
  const R = rng(seed), g = group([], null, 'curds');
  spots(n, area, R, { phase: 3.7 }).forEach((s, i) => {
    const b = blob(size * lerp(0.8, 1.3, R()), { squash: 0.62, amp: 0.3, seed: seed * 7 + i, ws: 8, hs: 5 });
    g.add(sit(part(b, colors[i % colors.length], kind), surf, s.x, s.z, { ry: s.ry, lift: size * 0.4 }));
  });
  return g;
}

// Thin round slices (Chinese sausage, chilli rings, cucumber, fish cake).
export function slices({ n = 4, r = 0.08, seed = 1, y = 0, surf = () => y, area = round(r), size = 0.016, thick = 0.006, color = C.lapCheong, kind = 'gloss' } = {}) {
  const R = rng(seed), g = group([], null, 'slices');
  for (const s of spots(n, area, R, { phase: 5.1, inner: 0.3 })) {
    const m = part(cyl(size, size, thick, 8), mix(color, 0xffffff, R() * 0.1), kind);
    m.rotation.set((R() - 0.5) * 0.7, 0, (R() - 0.5) * 0.7);
    g.add(sit(group([m]), surf, s.x, s.z, { ry: s.ry, lift: thick }));
  }
  return g;
}

// A cube of steamed radish cake resting on y = 0. seared 0..1: how browned its faces are.
function cakeCube(size, pale, gold, seared, seed, kind = 'gloss') {
  const geo = rbox(size, size * 0.72, size, size * 0.16, 1), R = rng(seed), o = [R() * 9, R() * 9, R() * 9];
  const a = new THREE.Color(pale), b = new THREE.Color(gold), c = new THREE.Color();
  paintFn(geo, (x, y, z) => {
    const patch = 0.5 + 0.5 * Math.sin(x * 90 + o[0]) * Math.cos(z * 90 + o[1]) + 0.3 * Math.sin(y * 120 + o[2]);
    return c.copy(a).lerp(b, clamp(patch * seared * 1.3));
  });
  return part(geo, null, kind, { p: [0, size * 0.36, 0] });
}

// Irregular round outline for eggs, splashes and omelettes: lobes that reach out to
// radius r at most.
function splat(r, seed, wobble = 0.14) {
  const R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU, k = r / (1 + wobble * 2.15);
  return {
    radius: (a) => k * (1 + wobble * Math.sin(a * 2 + p1) + wobble * 0.7 * Math.sin(a * 3 + p2) + wobble * 0.45 * Math.sin(a * 5 + p3)),
    norm: (x, z) => Math.hypot(x, z) / r,
  };
}

// Sunny-side-up egg lying on y = 0.
export function friedEgg({ r = 0.058, seed = 1 } = {}) {
  const white = sheet(splat(r * 1.2, seed), (x, z, f) => 0.009 - f * f * 0.003, (x, y, z, f) => mix(C.eggWhite, F.friedEggEdge, Math.pow(f, 5) * 0.85), { rings: 3, seg: 20, skirt: 0.007 });
  const yolk = part(sph(r * 0.42, 12, 6), F.yolk, 'gloss', { p: [r * 0.1, 0.009, -r * 0.06], s: [1, 0.6, 1] });
  return group([part(white, null, 'gloss'), yolk], null, 'friedEgg');
}

// A dollop of sauce / sambal.
export function dab({ r = 0.024, color = C.sambal, seed = 1 } = {}) {
  return part(blob(r, { squash: 0.5, amp: 0.22, seed, ws: 10, hs: 6 }), color, 'gloss', { p: [0, r * 0.3, 0] });
}

// A whole small red chilli lying along x on y = 0, green stalk at -x.
function chilli(len = 0.07) {
  const pod = ribbon([[-len / 2, 0, 0], [0, 0.002, len * 0.08], [len / 2, 0, 0]], { w: (t) => lerp(0.02, 0.006, t), h: 0.008, seg: 5, color: (t) => (t < 0.12 ? C.leaf : C.chili), taper: 0.5 });
  return part(pod, null, 'gloss');
}

// A piece of banana leaf (w long, d wide, its midrib turned by `turn` radians) draped
// over the height field `surf`.
export function bananaLeaf({ w = 0.3, d = 0.2, turn = 0, surf = () => 0 } = {}) {
  const shape = pad(w, d), co = Math.cos(turn), si = Math.sin(turn), rib = lighten(C.leaf, 0.35);
  const area = { radius: (a) => shape.radius(a - turn), norm: (x, z) => shape.norm(x * co + z * si, z * co - x * si) };
  const colour = (x, y, z) => mix(rib, C.leaf, clamp((Math.abs(z * co - x * si) / d) * 7));
  return part(sheet(area, (x, z) => surf(x, z) + 0.002, colour, { rings: 3, seg: 18, skirt: 0.002 }), null, 'soft');
}

/* ------------------------------------------------------------------ piles */

// Crushed ice filling a tray: seafood lies on it.
function iceBed(g, area, h, seed) {
  const R = rng(seed), top = (x, z) => 0.016 + heapOn(area, h)(x, z) * 0.6 + h * 0.4 * clamp((1 - area.norm(x, z)) * 6) + 0.004 * Math.sin(x * 55 + 1) * Math.cos(z * 48);
  g.add(part(sheet(area, top, (x, y, z, f) => mix(F.ice, F.iceShade, 0.5 + 0.5 * Math.sin(x * 55 + 1) * Math.cos(z * 48)), { rings: 4, seg: 20, skirt: 0.012 }), null, 'gloss'));
  for (const s of spots(9, area, R, { inner: 0.2, outer: 0.9, phase: 0.4 })) {
    const cube = part(box(0.03, 0.022, 0.026), mix(F.ice, F.iceShade, R() * 0.5), 'gloss');
    cube.rotation.set(R() * 2, R() * 2, R() * 2);
    cube.position.set(s.x, top(s.x, s.z) + 0.004, s.z);
    g.add(cube);
  }
  return top;
}

// Brown egg standing on its blunt end, base at y = 0.
function eggGeo(len, seg = 12) {
  const prof = [];
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI; prof.push([len * 0.39 * Math.sin(t) * (1 + 0.2 * Math.cos(t)), len / 2 - (len / 2) * Math.cos(t)]); }
  return paintGrad(lathe(prof, seg), F.eggBrown, F.eggBrownLight, 'y', 1.4);
}

// A plastic basket that lines the tray: floor and four low walls in one strong colour. It
// gives pale food a dark, coloured ground. Food stands on y = BASKET_FLOOR.
const BASKET_FLOOR = 0.012;
function basket(g, w, d, color, { h = 0.05 } = {}) {
  const wall = 0.014, deep = darken(color, 0.3), rim = lighten(color, 0.16);
  g.add(part(rbox(w, BASKET_FLOOR, d, 0.004, 1), deep, 'soft', { p: [0, BASKET_FLOOR / 2, 0] }));
  for (const side of [-1, 1]) {
    g.add(part(rbox(wall, h, d, 0.005, 1), color, 'soft', { p: [side * (w / 2 - wall / 2), h / 2, 0] }));
    g.add(part(rbox(w, h, wall, 0.005, 1), color, 'soft', { p: [0, h / 2, side * (d / 2 - wall / 2)] }));
    g.add(part(rbox(wall + 0.008, 0.008, d, 0.003, 1), rim, 'soft', { p: [side * (w / 2 - wall / 2), h, 0] }));
    g.add(part(rbox(w, 0.008, wall + 0.008, 0.003, 1), rim, 'soft', { p: [0, h, side * (d / 2 - wall / 2)] }));
  }
}

// A whole chilli big enough to know from across the counter, lying along x on y = 0.
function bigChilli(len = 0.2, r = 0.021) {
  const pod = sweep([[-len * 0.42, r, 0], [-len * 0.1, r * 1.1, len * 0.06], [len * 0.25, r, len * 0.05], [len * 0.5, r * 0.7, -len * 0.05]], { rx: (t) => r * lerp(1, 0.12, t * t), ry: (t) => r * lerp(1, 0.12, t * t), radial: 8, tubular: 12 });
  const cap = part(sph(r * 1.05, 8, 6), C.leaf, 'soft', { p: [-len * 0.42, r, 0], s: [0.7, 1, 1] });
  const stalk = part(sweep([[-len * 0.44, r, 0], [-len * 0.52, r * 1.3, 0.004], [-len * 0.58, r * 2, 0.002]], { rx: 0.005, radial: 5, tubular: 5 }), C.leaf, 'soft');
  return group([part(pod, C.chili, 'gloss'), cap, stalk], null, 'bigChilli');
}

// The piles are drawn for one glance at 65 px: few, large pieces, each with a silhouette
// nothing else on the counter has. Pale food (粿条, 豆芽, 萝卜糕) never lies on bare steel.
const PILES = {
  // a loose tangle of broad flat white ribbons in a blue basket; the blue shows between them
  kwayteow(g, w, d) {
    basket(g, w, d, F.basketBlue);
    const R = rng(23), geos = [], wide = 0.042;
    // [x, z, heading, length, sway], bottom to top: mostly along the basket, each a little askew
    const strips = [
      [-0.06, -0.33, 0.04, 0.33, 0.016], [0.05, -0.14, -0.05, 0.34, -0.018], [-0.03, 0.06, 0.05, 0.34, 0.018], [0.05, 0.25, -0.04, 0.33, -0.016],
      [-0.2, -0.05, 0.95, 0.27, 0.03], [0.24, 0.02, -0.85, 0.27, -0.03], [0.02, -0.24, 0.24, 0.33, 0.03], [-0.02, 0.16, -0.28, 0.34, 0.034], [0.03, -0.02, 0.1, 0.33, -0.036],
    ];
    strips.forEach(([fx, fz, ry, len, swing], i) => {
      const y = 0.018 + i * 0.0072, co = Math.cos(ry), si = Math.sin(ry), line = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8 - 0.5, side = Math.sin((t + 0.5) * TAU * 1.1 + i) * swing;
        line.push([fx * w + t * len * co - side * si, y + 0.007 * Math.cos(t * 11 + i), fz * d + t * len * si + side * co]);
      }
      geos.push(ribbon(line, { w: wide, h: 0.008, shape: 'flat', seg: 20, color: mix(0xffffff, C.kwayteow, R() * 0.35), taper: 1, shade: 0.62 }));
    });
    g.add(part(merge(geos), null, 'soft'));
  },
  // thick round noodles, deep yellow, in two swirled handfuls with loose ends
  yellowmee(g, w, d) {
    const R = rng(8), geos = [], tones = [0xffc81e, 0xffd84c, 0xf5ae12];
    g.add(part(rbox(w, 0.014, d, 0.004, 1), 0x6b3a10, 'soft', { p: [0, 0.007, 0] }));
    for (const side of [-1, 1]) {
      const cx = side * w * 0.225, rx = w * 0.235, rz = d * 0.42;
      for (let i = 0; i < 15; i++) {
        const f = lerp(0.98, 0.16, i / 14) * lerp(0.94, 1.06, R()), y = 0.022 + 0.05 * Math.sqrt(i / 14), a0 = R() * TAU, turn = lerp(2.6, 4.6, R()) * (R() < 0.85 ? side : -side);
        const ox = (R() - 0.5) * 0.034, oz = (R() - 0.5) * 0.03, pts = [];
        for (let k = 0; k <= 8; k++) { const a = a0 + turn * (k / 8), q = f * (1 + 0.1 * Math.sin(k * 1.9 + i)); pts.push([cx + ox + Math.cos(a) * rx * q * 0.92, y + 0.006 * Math.sin(k * 2.1 + i), oz + Math.sin(a) * rz * q * 0.92]); }
        geos.push(ribbon(pts, { w: 0.0235, h: 0.014, shape: 'round', seg: 18, color: tones[i % 3], taper: 0.75, shade: 0.5 }));
      }
    }
    // loose ends that wander across both handfuls: this is a noodle, not a bun
    for (const [x0, z0, x1, z1, bow] of [[-0.42, 0.34, 0.12, 0.3, -0.1], [-0.06, -0.36, 0.43, -0.3, 0.12], [-0.14, 0.1, 0.16, -0.14, 0.09]]) {
      const pts = [0, 0.25, 0.5, 0.75, 1].map((t, k) => [lerp(x0, x1, t) * w, 0.07 + 0.012 * Math.sin(t * Math.PI), lerp(z0, z1, t) * d + bow * d * Math.sin(t * Math.PI * 2)]);
      geos.push(ribbon(pts, { w: 0.0235, h: 0.014, shape: 'round', seg: 14, color: tones[1], taper: 0.75, shade: 0.5 }));
    }
    g.add(part(merge(geos), null, 'gloss'));
  },
  // seared slabs of radish cake, brown on top and white at the sides, with the white
  // radish they are made of, on a purple plate
  radishcake(g, w, d) {
    const R = rng(11);
    basket(g, w, d, F.platePurple, { h: 0.032 });
    const s = 0.112, slab = (x, z, y, ry) => {
      const geo = rbox(s, 0.05, s * 0.92, 0.01, 1), white = new THREE.Color(0xfffaf0), gold = new THREE.Color(F.radishGold), brown = new THREE.Color(0x9a5a20), c = new THREE.Color(), o = R() * 9;
      paintFn(geo, (px, py, pz) => (py > 0.018 ? c.copy(gold).lerp(brown, clamp(0.45 + 0.55 * Math.sin(px * 75 + o) * Math.cos(pz * 68 + o))) : c.copy(white)));
      g.add(part(geo, null, 'gloss', { p: [x, y + 0.025, z], r: [0, ry, 0] }));
    };
    slab(-w * 0.31, -d * 0.2, BASKET_FLOOR, 0.05); slab(-w * 0.02, -d * 0.21, BASKET_FLOOR, -0.06);
    slab(-w * 0.31, d * 0.18, BASKET_FLOOR, -0.05); slab(-w * 0.02, d * 0.18, BASKET_FLOOR, 0.07);
    slab(-w * 0.165, -d * 0.01, BASKET_FLOOR + 0.05, 0.5);
    // the radish: fat white root pointing at the cook, green top at the back
    const root = lathe([[0, 0], [0.012, 0.008], [0.026, 0.05], [0.04, 0.12], [0.045, 0.17], [0.036, 0.195], [0, 0.2]], 14);
    g.add(part(paintGrad(root, 0xffffff, 0xf4f8e6, 'y'), null, 'gloss', { p: [w * 0.345, BASKET_FLOOR + 0.045, d * 0.43], r: [-Math.PI / 2, 0, 0.06] }));
    for (const [dx, turn] of [[-0.035, 0.5], [0.0, 0], [0.032, -0.55]]) {
      g.add(part(ribbon([[0, 0, 0], [0.03, 0.03, 0], [0.085, 0.02, 0.004]], { w: (t) => lerp(0.02, 0.05, Math.sin(t * 2.6)), h: 0.008, seg: 6, color: (t) => mix(0x8fd05a, 0x2c8f3c, t), taper: 0.3 }), null, 'soft', { p: [w * 0.345 + dx * 0.3, BASKET_FLOOR + 0.05, -d * 0.16], r: [0, Math.PI / 2 + turn, 0] }));
    }
  },
  // three big pink prawns on ice
  prawn(g, w, d) {
    const area = pad(w * 0.98, d * 0.98), ice = iceBed(g, area, 0.02, 21);
    [[-0.29, -0.16, 0.5], [0.02, 0.2, 3.9], [0.31, -0.14, 1.2]].forEach(([fx, fz, ry]) => {
      g.add(sit(prawnPiece(0xff8f6b, 0xe8532e, F.prawnBelly), ice, fx * w, fz * d, { ry, s: 1.95, lift: -0.004 }));
    });
  },
  // three big oysters on the half shell, on ice, with a wedge of lemon
  oyster(g, w, d) {
    const area = pad(w * 0.98, d * 0.98), ice = iceBed(g, area, 0.02, 33), size = 0.088;
    // teardrop half shell: pearly inside, rough dark lip
    const shellArea = { radius: (a) => size * (1 + 0.34 * Math.cos(a) + 0.1 * Math.cos(a * 2) + 0.06 * Math.sin(a * 7)), norm: (x, z) => Math.hypot(x, z) / size };
    [[-0.3, -0.03, 1.75], [0.02, -0.1, 1.4], [0.31, 0.03, 1.15]].forEach(([fx, fz, ry], i) => {
      const shell = sheet(shellArea, (x, z, f) => 0.006 + f * f * 0.024, (x, y, z, f) => (f > 0.8 ? 0x35343c : mix(F.shellIn, F.shellShade, f * f)), { rings: 5, seg: 24, skirt: 0.02 });
      const one = group([part(shell, null, 'gloss'), place(oysterPiece(0xd8d3bd, 0x4a4642, i + 1), { p: [0.016, 0.006, 0], s: 1.45 })]);
      g.add(sit(one, ice, fx * w, fz * d, { ry, lift: 0.006 }));
    });
    const lemon = sph(0.052, 14, 8), pos = lemon.attributes.position, cut = 0.012;
    for (let i = 0; i < pos.count; i++) pos.setY(i, Math.min(pos.getY(i), cut));
    lemon.computeVertexNormals();
    paintFn(lemon, (x, y, z) => (y < cut - 1e-4 ? F.lemonRind : Math.hypot(x, z) > 0.039 ? F.lemonPith : F.lemon));
    g.add(part(lemon, null, 'gloss', { p: [0.02 * w, ice(0.02 * w, 0.36 * d) + 0.034, 0.36 * d], r: [0.7, 0, -0.1] }));
  },
  // six large brown eggs in a paper tray
  egg(g, w, d) {
    const R = rng(13), len = Math.min(w / 3.05, d / 2.05) * 1.04;
    g.add(part(rbox(w * 0.98, 0.03, d * 0.98, 0.012, 1), darken(F.carton, 0.34), 'matte', { p: [0, 0.015, 0] }));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      g.add(part(eggGeo(len, 16), null, 'soft', { p: [(i - 1) * w * 0.31, 0.014, (j - 0.5) * d * 0.47 + 0.016], r: [-0.5 + (R() - 0.5) * 0.12, 0, (R() - 0.5) * 0.16] }));
    }
  },
  // loose bean sprouts in a pink basket: every one shows its fat yellow head and thin white tail
  sprout(g, w, d) {
    basket(g, w, d, F.basketPink);
    const area = pad(w * 0.86, d * 0.84), surf = heapOn(area, 0.05, () => BASKET_FLOOR), R = rng(17), tails = [], heads = [];
    const m = new THREE.Matrix4(), holder = new THREE.Object3D();
    for (const s of spots(23, area, R, { outer: 0.74 })) {
      const len = lerp(0.14, 0.18, R()), bend = (R() < 0.5 ? -1 : 1) * lerp(0.02, 0.04, R());
      sit(holder, surf, s.x, s.z, { ry: s.ry, lift: 0.004 + R() * 0.012 });
      m.compose(holder.position, holder.quaternion, holder.scale);
      tails.push(ribbon([[-len * 0.45, 0, 0], [-len * 0.05, 0.005, bend], [len * 0.3, 0.004, bend * 0.7], [len * 0.55, 0, -bend * 0.6]], { w: (t) => lerp(0.02, 0.008, t), h: 0.01, seg: 9, color: 0xffffff, taper: 0.5, shade: 0.24 }).applyMatrix4(m));
      heads.push(sph(0.0145, 8, 6).scale(1.45, 0.8, 0.95).translate(-len * 0.47, 0.008, 0).applyMatrix4(m));
    }
    g.add(part(merge(tails), null, 'soft'));
    g.add(part(merge(heads), 0xf2dc4a, 'gloss'));
  },
  // two bunches of flat garlic chives, dark green almost to the root and tied with red string.
  // (Long white ends or round leaves turn them into spring onions.)
  chive(g, w, d) {
    const R = rng(19), len = w * 0.95, geos = [];
    for (const side of [-1, 1]) {
      const cz = side * d * 0.245, half = d * 0.215;
      g.add(part(rbox(len * 0.94, 0.036, half * 1.7, 0.016, 1), darken(F.chiveDark, 0.5), 'soft', { p: [0, 0.018, cz] }));
      [[11, 0.036, 1], [9, 0.049, 0.74], [5, 0.06, 0.4]].forEach(([n, y, spread]) => {
        for (let i = 0; i < n; i++) {
          const z = lerp(-1, 1, i / (n - 1)) * half * spread, sway = (R() - 0.5) * 0.014;
          const pts = [[-len / 2 + R() * 0.012, y, cz + z * 0.8], [-len * 0.24, y + 0.004, cz + z * 0.55], [len * 0.1, y + 0.002, cz + z * 0.95 + sway], [len / 2 - R() * 0.03, y - 0.006, cz + z * 1.1 + sway * 2]];
          const dark = mix(0x1f6b2c, 0x3f9a3a, R());
          geos.push(ribbon(pts, { w: (t) => lerp(0.0165, 0.012, t), h: 0.004, shape: 'flat', seg: 8, color: (k) => mix(0xd9e8a8, dark, clamp(k * 14)), taper: 0.35, shade: 0.45 }));
        }
      });
      g.add(part(rbox(0.02, 0.066, half * 1.32, 0.01, 1), C.lanternRed, 'soft', { p: [-len * 0.24, 0.035, cz] }));
    }
    g.add(part(merge(geos), null, 'soft'));
  },
  // a bottle of dark soy beside a dish of it
  darksoy(g, w, d) {
    const r = d * 0.33;
    const dish = lathe([[0, 0], [r * 0.7, 0], [r * 0.98, 0.034], [r * 1.06, 0.046], [r * 0.98, 0.05], [r * 0.88, 0.036], [0, 0.03]], 26);
    const at = [w * 0.2, 0, d * 0.06];
    g.add(part(dish, 0xfff6e6, 'gloss', { p: at }));
    const sauce = paintFn(disc(r * 0.93, 24), (x, y, z) => mix(0x050302, 0x2a130a, Math.pow(Math.hypot(x, z) / (r * 0.93), 3)));
    g.add(part(sauce, null, 'gloss', { p: [at[0], 0.0405, at[2]] }));
    // the bottle lies on its side, neck toward the back, label up
    const body = lathe([[0, 0], [0.05, 0], [0.054, 0.012], [0.054, 0.15], [0.042, 0.185], [0.02, 0.215], [0.019, 0.25]], 16);
    const cap = lathe([[0.024, 0.244], [0.024, 0.282], [0, 0.284]], 12);
    const lay = { p: [-w * 0.31, 0.056, d * 0.44], r: [-Math.PI / 2 + 0.06, 0, 0.07] };
    g.add(part(body, 0x1a0c08, 'gloss', lay), part(cap, C.lanternRed, 'soft', lay));
    const band = part(cyl(0.0555, 0.0555, 0.078, 16, true), 0xffd23a, 'matte', { p: [0, 0.082, 0] });
    g.add(place(group([band]), lay));
  },
  // a bowl of red sambal with two whole chillies
  sambal(g, w, d) {
    const r = d * 0.36, b = bowl({ r, h: 0.075, rim: null });
    b.position.set(-w * 0.2, 0, -d * 0.02);
    g.add(b);
    const area = round(b.userData.foodR), y = b.userData.foodY, lump = (x, z) => 0.5 + 0.5 * Math.sin(x * 80) * Math.cos(z * 74);
    const top = (x, z, f) => y + 0.024 * (1 - f * f) + 0.007 * lump(x, z);
    g.add(place(part(sheet(area, top, (x, y2, z, f) => mix(mix(C.sambal, F.sambalDark, lump(x, z) * 0.8), F.sambalOil, Math.pow(f, 6) * 0.7), { rings: 5, seg: 22, skirt: 0.004 }), null, 'gloss'), { p: [-w * 0.2, 0, -d * 0.02] }));
    g.add(place(bigChilli(0.24, 0.026), { p: [w * 0.22, 0.004, d * 0.02], r: [0, 1.2, 0] }));
    g.add(place(bigChilli(0.23, 0.024), { p: [w * 0.37, 0.004, d * 0.03], r: [0, 1.5, 0] }));
  },
};

export const INGREDIENT_IDS = Object.keys(PILES);

// The raw ingredient heaped in a tray whose inner floor is w x d. Origin: centre of the
// tray floor (y = 0); the heap is 0.05-0.12 high so it shows above the 0.07 tray rim.
export function pile(id, { w = 0.40, d = 0.32 } = {}) {
  const build = PILES[id];
  if (!build) throw new Error('unknown ingredient: ' + id);
  const g = group([], null, 'pile-' + id);
  build(g, w, d);
  g.userData.ingredient = id;
  return bake(g);
}

/* ------------------------------------------------------------------- bits */

const FLAT = () => 0;

// Sauce thrown into the wok: a glossy splash with a few flying drops.
function splash(g, color, shine, seed) {
  const R = rng(seed), area = splat(0.085, seed, 0.22);
  g.add(part(sheet(area, (x, z, f) => 0.012 * (1 - f * f) + 0.003, (x, y, z, f) => mix(color, shine, Math.pow(f, 3) * 0.6), { rings: 3, seg: 24, skirt: 0.004 }), null, 'gloss'));
  for (const s of spots(4, round(0.105), R, { inner: 0.8, outer: 0.95 })) g.add(part(sph(lerp(0.008, 0.014, R()), 6, 4), color, 'gloss', { p: [s.x, 0.004, s.z], s: [1, 0.55, 1] }));
}

const BITS = {
  kwayteow: (g, seed) => g.add(noodles(FLAT, round(0.1), { n: 5, w: 0.034, h: 0.008, tones: [lighten(C.kwayteow, 0.4), lighten(C.kwayteow, 0.15)], seed, len: 0.16, curl: 0.7, rise: 0.012, kind: 'soft' })),
  yellowmee: (g, seed) => g.add(noodles(FLAT, round(0.1), { n: 6, w: 0.024, h: 0.012, shape: 'round', tones: [C.yellowMee, lighten(C.yellowMee, 0.18)], seed, len: 0.17, curl: 1.1, pts: 7, seg: 11, rise: 0.012 })),
  radishcake(g, seed) {
    const R = rng(seed);
    for (const s of spots(3, round(0.085), R, { inner: 0.5, outer: 0.8 })) g.add(place(group([cakeCube(0.052, lighten(C.radishCake, 0.3), darken(C.radishCake, 0.22), 0.7, seed)]), { p: [s.x, 0, s.z], r: [0, s.ry, 0] }));
  },
  prawn(g, seed) {
    const R = rng(seed);
    for (const s of spots(2, round(0.07), R, { inner: 0.75, outer: 0.8 })) g.add(place(prawnPiece(F.prawnFresh, F.prawnFreshDark, F.prawnBelly), { p: [s.x, 0, s.z], r: [0, s.ry, 0], s: 1.15 }));
  },
  oyster(g, seed) {
    const R = rng(seed);
    for (const s of spots(2, round(0.07), R, { inner: 0.7, outer: 0.75 })) g.add(place(oysterPiece(F.oysterBelly, F.oysterFrill, seed), { p: [s.x, 0, s.z], r: [0, s.ry, 0], s: 1.0 }));
  },
  // a cracked egg: clear white with the yolk still whole
  egg(g, seed) {
    g.add(part(sheet(splat(0.11, seed, 0.16), (x, z, f) => 0.007 - f * f * 0.003, (x, y, z, f) => mix(F.albumen, F.albumenEdge, f * f), { rings: 3, seg: 22, skirt: 0.004 }), null, 'gloss'));
    g.add(part(sph(0.034, 12, 6), F.yolk, 'gloss', { p: [0.008, 0.016, -0.004], s: [1, 0.45, 1] }));
  },
  sprout: (g, seed) => g.add(strew((R) => sproutGeo(lerp(0.075, 0.1, R()), (R() - 0.5) * 0.04, lighten(C.sprout, 0.4), C.sproutTip), FLAT, round(0.085), { n: 8, seed, outer: 0.7 })),
  chive: (g, seed) => g.add(strew((R) => chiveGeo(lerp(0.075, 0.095, R()), 0.018, (R() - 0.5) * 0.02, C.chive, F.chivePale), FLAT, round(0.085), { n: 7, seed, outer: 0.7 })),
  darksoy: (g, seed) => splash(g, C.darkSoy, F.soyShine, seed),
  sambal: (g, seed) => splash(g, C.sambal, F.sambalOil, seed),
};

// A handful of an ingredient as it lands in the wok: fits inside radius 0.12, lies on y = 0.
export function bits(id, seed = 1) {
  const build = BITS[id];
  if (!build) throw new Error('unknown ingredient: ' + id);
  const g = group([], null, 'bits-' + id);
  build(g, seed);
  g.userData.ingredient = id;
  return bake(g);
}

/* --------------------------------------------------------------- wok food */

// Inside of cookware.wok() as a height field around the food origin (wok.userData.foodY),
// a few millimetres proud of the iron so nothing z-fights with it.
const WOK_K = D.wokR / 0.36, WOK_D = D.wokDepth / 0.15;
const wokFloor = (x, z) => (1.1 * (x * x + z * z) / (WOK_K * WOK_K) - 0.012) * WOK_D;

// One builder per ingredient. c = { g, surf, area, inner, tone, cooked, seed, lift, noodle, chunky }
// surf is the top of everything bulky in the wok; area is the footprint of the food and
// inner the part of it that strand centre lines keep to; lift keeps later ingredients on top.
const IN_WOK = {
  prawn(c) {
    const R = rng(c.seed);
    for (const s of spots(3, c.area, R, { inner: 0.42, outer: 0.5, phase: 0.9 })) c.g.add(sit(prawnOf(c.tone), c.surf, s.x, s.z, { ry: s.ry, s: 1.7, lift: c.lift - 0.004 }));
  },
  kwayteow(c) {
    const tones = [0.45, 0.2, 0].map((k) => c.tone(lighten(C.kwayteow, k), lighten(C.kwayteowFried, k * 0.7), 0.8));
    c.g.add(noodles(c.surf, c.inner, { n: 18, w: 0.037, h: 0.009, tones, char: c.cooked > 0.3 ? c.tone(C.kwayteow, F.wokSear, 0.8) : null, seed: c.seed, len: 0.26, curl: 0.7, rise: 0.016, shade: 0.42, kind: c.tone.kind('gloss') }));
  },
  yellowmee(c) {
    const tones = [[0.18, 0.9], [0, 0.6], [-0.06, 0.3]].map(([k, shine]) => c.tone.sheen(c.tone(k > 0 ? lighten(C.yellowMee, k) : darken(C.yellowMee, -k), F.meeGold, 0.92), shine));
    c.g.add(noodles(c.surf, c.inner, { n: 26, w: 0.026, h: 0.013, shape: 'round', tones, shade: 0.4, seed: c.seed, len: 0.28, curl: 1.0, pts: 7, seg: 12, rise: 0.018, kind: c.tone.kind('gloss') }));
  },
  radishcake(c) {
    const R = rng(c.seed), pale = c.tone(lighten(C.radishCake, 0.3), C.radishCake, 0.85), gold = c.tone(darken(C.radishCake, 0.2), F.radishBrown, 0.9);
    for (const s of spots(8, c.area, R, { outer: 0.78, phase: 0.3 })) {
      c.g.add(sit(group([cakeCube(0.066, pale, gold, 0.5 + 0.5 * c.cooked, Math.floor(R() * 99), c.tone.kind('gloss'))]), wokFloor, s.x, s.z, { ry: s.ry }));
    }
  },
  egg(c) {
    // poured into a bare wok it spreads into an omelette; on noodles it is a smaller
    // patch that scrambles into curds as it cooks
    const r = c.noodle ? 0.13 : c.area.radius(0), cx = c.noodle ? 0.04 : 0, cz = c.noodle ? 0.035 : 0;
    const lift = (c.noodle ? 0.022 : 0.006) + c.lift;
    const white = c.tone(F.eggRaw, F.omelette, 0.5), crisp = c.tone(F.albumen, F.omeletteCrisp, 0.6);
    const set = c.noodle ? 1 - 0.45 * c.cooked : c.chunky ? 1 - 0.2 * c.cooked : 1; // scrambling shrinks the patch
    const area = splat(r * set, c.seed, 0.15);
    c.g.add(part(sheet(area, (x, z) => c.surf(x, z) + lift, (x, y, z, f) => mix(white, crisp, Math.pow(f, 4)), { rings: 4, seg: 22, skirt: 0.006, cx, cz }), null, c.tone.kind('gloss')));
    const yolk = part(sph(0.044, 12, 6), c.tone(F.yolk, F.omelette, 0.5), c.tone.kind('gloss'));
    const flat = lerp(0.5, 0.12, c.cooked); // the yolk sets and sinks into the omelette
    c.g.add(place(yolk, { p: [cx + 0.012, c.surf(cx, cz) + lift + 0.026 * flat, cz - 0.008], s: [1, flat, 1] }));
    if ((c.noodle || c.chunky) && c.cooked > 0.2) {
      c.g.add(curds({ n: 6, surf: (x, z) => c.surf(x, z) + c.lift + (c.chunky ? 0.02 : 0.006), area: c.area, seed: c.seed, size: 0.022 * c.cooked, colors: [c.tone(F.omelette, F.omelette, 0.5), c.tone(F.albumen, C.eggWhite, 0.5)], kind: c.tone.kind('soft') }));
    }
  },
  oyster(c) {
    const R = rng(c.seed);
    for (const s of spots(5, c.area, R, { inner: 0.2, outer: 0.62, phase: 2.0 })) c.g.add(sit(oysterOf(c.tone, Math.floor(R() * 99)), c.surf, s.x, s.z, { ry: s.ry, s: 1.5, lift: c.lift + 0.004 }));
  },
  sprout(c) {
    c.g.add(sprouts({ n: 12, surf: (x, z) => c.surf(x, z) + c.lift + (c.chunky ? 0.03 : 0.008), area: c.area, seed: c.seed, tone: c.tone, len: 0.1, outer: 0.74 }));
  },
  chive(c) {
    c.g.add(greens({ n: 11, surf: (x, z) => c.surf(x, z) + c.lift + 0.01, area: c.area, seed: c.seed, tone: c.tone, len: 0.085, w: 0.017, outer: 0.76 }));
  },
  darksoy(c) {
    // raw: a black pool poured over the middle; frying spreads it into the food (heat.soy)
    const left = 1 - c.cooked;
    if (left < 0.1) return;
    const R = rng(c.seed), col = c.tone(C.darkSoy), shine = c.tone(F.soyShine), kind = c.tone.kind('gloss');
    const top = (x, z) => c.surf(x, z) + c.lift + 0.026;
    c.g.add(part(sheet(splat(0.14 * left, c.seed, 0.2), (x, z) => top(x, z), (x, y, z, f) => mix(col, shine, Math.pow(f, 3) * 0.5), { rings: 3, seg: 24, skirt: 0.006 }), null, kind));
    for (const s of spots(5, c.area, R, { inner: 0.55, outer: 0.85, phase: 1.3 })) c.g.add(part(sph(lerp(0.012, 0.02, R()) * left, 8, 5), col, kind, { p: [s.x, top(s.x, s.z) - 0.006, s.z], s: [1, 0.45, 1] }));
  },
  sambal(c) {
    const R = rng(c.seed), col = c.tone(C.sambal), top = (x, z) => c.surf(x, z) + c.lift + 0.01;
    const s = lerp(1, 0.5, c.cooked), x = -0.05, z = 0.04;
    c.g.add(place(part(blob(0.04, { squash: 0.5, amp: 0.25, seed: c.seed, ws: 10, hs: 6 }), col, c.tone.kind('gloss')), { p: [x, top(x, z) + 0.006, z], s }));
    for (const p of spots(6, c.area, R, { inner: 0.2, outer: 0.7, phase: 4.2 })) c.g.add(part(sph(0.011, 6, 4), col, c.tone.kind('gloss'), { p: [p.x, top(p.x, p.z), p.z], s: [1, 0.5, 1] }));
  },
};
const WOK_SEED = { prawn: 11, kwayteow: 23, yellowmee: 37, radishcake: 41, egg: 53, oyster: 67, sprout: 71, chive: 83, darksoy: 97, sambal: 101 };

// What is in the wok for a list of ingredient ids (in the order they went in).
// Origin: the wok's inner bottom centre (put it at wok.userData.foodY); stays inside
// radius D.wokFoodR and follows the bowl. cooked 0..1 goes from raw to fried;
// burnt = charred, with embers.
export function wokFood(ingredients, { cooked = 0, burnt = false, seed = 1 } = {}) {
  const list = [...new Set(ingredients)].filter((id) => IN_WOK[id]);
  const g = group([], null, 'wokFood');
  const has = (id) => list.includes(id);
  const noodleId = list.find((id) => id === 'kwayteow' || id === 'yellowmee');
  const tone = heat({ cooked, soy: has('darksoy') ? cooked * 0.88 : 0, chili: has('sambal') ? cooked : 0, burnt });
  // the food spreads up the sides of the wok as more goes in
  const r = Math.min(D.wokFoodR, (noodleId ? 0.2 : 0.165) + 0.018 * list.length);
  const area = round(r), inner = round(r - 0.02);
  const surf = noodleId ? heapOn(area, 0.055, wokFloor) : wokFloor;
  if (noodleId) {
    const col = noodleId === 'kwayteow' ? tone(C.kwayteow, C.kwayteowFried, 0.8) : tone(C.yellowMee, F.meeGold, 0.92);
    g.add(bed(surf, area, col, { kind: tone.kind('gloss'), seed }));
  }
  list.forEach((id, i) => IN_WOK[id]({ g, surf, area, inner, tone, cooked, seed: seed * 131 + WOK_SEED[id], lift: 0.0015 * i, noodle: !!noodleId, chunky: has('radishcake') }));
  if (burnt) {
    const R = rng(seed + 7);
    for (const s of spots(7, area, R, { inner: 0.15, outer: 0.8 })) g.add(part(blob(lerp(0.009, 0.016, R()), { squash: 0.7, seed: seed + 1, ws: 5, hs: 3 }), R() < 0.4 ? C.flameTip : F.ember, 'glow', { p: [s.x, surf(s.x, s.z) + 0.03, s.z] }));
  }
  g.userData.ingredients = list;
  return bake(g);
}

/* ----------------------------------------------------------------- dishes */

// The sambal that comes with 加辣: a red dollop on the rim plus a whole chilli on top.
function spicy(g, surf, at, top, seed) {
  g.add(place(dab({ r: 0.036, color: C.chili, seed }), { p: at }));
  g.add(sit(chilli(0.075), surf, top[0], top[1], { ry: top[2], lift: 0.012 }));
}

// Top surfaces of cookware.plate() and cookware.platter() as height fields, so food
// and leaves follow the slope of the rim instead of cutting through it.
const plateTop = (x, z) => {
  const rho = Math.hypot(x, z);
  return rho < 0.112 ? 0.016 : rho < 0.13 ? lerp(0.016, 0.022, (rho - 0.112) / 0.018) : lerp(0.022, 0.0393, (rho - 0.13) / 0.063);
};
const platterTop = (rx, rz) => (x, z) => {
  const q = Math.hypot(x / rx, z / rz) * 0.2;
  return q < 0.12 ? lerp(0.014, 0.016, q / 0.12) : lerp(0.016, 0.038, (q - 0.12) / 0.07);
};

// 炒粿条 Char Kway Teow. flags: { egg, spicy, noSprout }
function ckt(flags, seed) {
  const g = group([], null, 'dish-ckt'), pl = plate();
  const area = round(0.132), surf = heapOn(area, 0.066, (x, z) => plateTop(x, z) + 0.004);
  g.add(pl, bananaLeaf({ w: 0.35, d: 0.2, turn: -0.5, surf: plateTop }));
  const col = C.kwayteowFried;
  g.add(bed(surf, area, col, { seed }));
  g.add(noodles(surf, area, { n: 20, w: 0.028, h: 0.007, tones: [lighten(col, 0.3), lighten(col, 0.12), col], char: F.wokSear, seed: seed + 1, len: 0.2, curl: 0.8, rise: 0.012 }));
  // three prawns, the stars of the plate
  [[0.0, 0.062, 0.2], [-0.07, -0.03, 2.3], [0.07, -0.024, 4.4]].forEach(([x, z, ry]) => g.add(sit(prawnOf(DONE), surf, x, z, { ry, s: 1.2, lift: -0.003 })));
  if (!flags.noSprout) g.add(sprouts({ n: 13, surf: (x, z) => surf(x, z) + 0.01, area, seed: seed + 5, len: 0.09 }));
  g.add(greens({ n: 7, surf: (x, z) => surf(x, z) + 0.01, area, seed: seed + 6, len: 0.07, w: 0.014 }));
  g.add(slices({ n: 3, surf: (x, z) => surf(x, z) + 0.004, area, seed: seed + 8, size: 0.018 }));
  if (flags.egg) g.add(sit(friedEgg({ r: 0.06, seed: seed + 9 }), surf, 0, -0.012, { ry: 0.4, lift: 0.02 }));
  if (flags.spicy) spicy(g, surf, [0.14, plateTop(0.14, 0.07) + 0.006, 0.07], [0.03, 0.02, 0.6], seed + 10);
  return g;
}

// 福建面 KL Hokkien mee: thick noodles, black and glossy with dark soy. flags: { spicy }
function hokkien(flags, seed) {
  const g = group([], null, 'dish-hokkien'), pl = platter({ rx: 0.212, rz: 0.165 });
  const base = platterTop(0.212, 0.165), area = oval(0.15, 0.115), surf = heapOn(area, 0.066, (x, z) => base(x, z) + 0.004);
  const tone = heat({ soy: 0.9 }), col = tone(C.yellowMee, F.meeGold, 0.95);
  g.add(pl, bed(surf, area, col, { seed }));
  g.add(noodles(surf, area, { n: 26, w: 0.024, h: 0.012, shape: 'round', tones: [F.soyShine, mix(col, F.soyShine, 0.6), mix(col, F.soyShine, 0.3)], seed: seed + 1, len: 0.22, curl: 1.1, pts: 7, seg: 12, rise: 0.014, shade: 0.5 }));
  [[0.01, 0.055, 0.3], [-0.085, -0.02, 2.5], [0.085, -0.03, 4.2]].forEach(([x, z, ry]) => g.add(sit(prawnOf(DONE), surf, x, z, { ry, s: 1.2, lift: -0.003 })));
  // choy sum: bright leaves that keep their colour against the black
  g.add(strew((R) => ribbon([[-0.03, 0, 0], [0, 0.004, (R() - 0.5) * 0.02], [0.03, 0, 0]], { w: 0.034, h: 0.006, shape: 'flat', seg: 3, taper: 0.7, color: (t) => mix(C.cabbage, F.choySum, clamp(t * 1.6)) }), (x, z) => surf(x, z) + 0.008, area, { n: 6, seed: seed + 4, kind: 'gloss', outer: 0.75 }));
  // pork-lard crisps
  const R = rng(seed + 6);
  for (const s of spots(7, area, R, { inner: 0.2, outer: 0.7, phase: 4.0 })) {
    const crisp = part(box(0.02, 0.016, 0.02), mix(F.lardCrisp, 0xffffff, R() * 0.15), 'gloss');
    crisp.rotation.set(R(), R() * 3, R());
    g.add(sit(group([crisp]), surf, s.x, s.z, { lift: 0.016 }));
  }
  if (flags.spicy) spicy(g, surf, [0.162, base(0.162, 0.05) + 0.006, 0.05], [-0.01, -0.03, 0.5], seed + 10);
  return g;
}

// 蚝煎 oyster omelette: crisp-edged golden omelette, plump oysters, chilli dip. flags: { spicy }
function ohchien(flags, seed) {
  const g = group([], null, 'dish-ohchien'), pl = platter({ rx: 0.212, rz: 0.165, color: F.melamineBlue });
  const base = platterTop(0.212, 0.165), cx = -0.022;
  const outline = splat(1.12, seed, 0.1), area = { radius: (a) => oval(0.15, 0.118).radius(a) * outline.radius(a), norm: oval(0.15, 0.118).norm };
  // a thick, bubbly omelette: golden centre, lacy brown edge
  const top = (x, z) => base(x, z) + 0.004 + 0.03 * Math.pow(Math.max(0, 1 - area.norm(x - cx, z) ** 2), 0.45) + 0.005 * Math.sin(x * 55 + seed) * Math.cos(z * 60);
  const colour = (x, yy, z, f) => mix(mix(F.omelette, F.omeletteLight, 0.5 + 0.5 * Math.sin(x * 55 + seed) * Math.cos(z * 60)), F.omeletteCrisp, Math.pow(f, 3.5));
  g.add(pl, part(sheet(area, (x, z) => top(x, z), colour, { rings: 5, seg: 24, skirt: 0.006, cx }), null, 'gloss'));
  const R = rng(seed + 2);
  for (const s of spots(5, area, R, { inner: 0.25, outer: 0.62, phase: 0.7 })) g.add(sit(oysterOf(DONE, Math.floor(R() * 99)), top, s.x + cx, s.z, { ry: s.ry, s: 0.92, lift: 0.002 }));
  g.add(place(greens({ n: 12, surf: (x, z) => top(x + cx, z) + 0.008, area, seed: seed + 5, len: 0.05, w: 0.014 }), { p: [cx, 0, 0] }));
  // chilli dip in a little saucer at the end of the platter
  const saucer = lathe([[0, 0], [0.028, 0], [0.042, 0.014], [0.04, 0.017], [0.026, 0.006], [0, 0.005]], 16);
  const dipY = base(0.158, 0.02) + 0.002;
  g.add(part(saucer, C.ceramic, 'gloss', { p: [0.158, dipY, 0.02] }), part(disc(0.034, 14), F.chiliSauce, 'gloss', { p: [0.158, dipY + 0.012, 0.02] }));
  if (flags.spicy) spicy(g, top, [-0.03, top(-0.03, 0.02) + 0.006, 0.02], [0.03, -0.035, -0.4], seed + 10);
  return g;
}

// 炒萝卜糕 fried radish cake. flags: { black (coated in dark sweet soy), spicy }
function carrotcake(flags, seed) {
  const g = group([], null, 'dish-carrotcake'), pl = plate({ rim: null, body: F.melamineJade });
  const area = round(0.128), surf = heapOn(area, 0.05, (x, z) => plateTop(x, z) + 0.004);
  const tone = heat({ soy: flags.black ? 0.82 : 0 }), R = rng(seed);
  // the egg that binds it
  const eggCol = tone(F.omeletteLight, F.omeletteLight, 0.85);
  g.add(pl, part(sheet(splat(0.14, seed, 0.1), (x, z) => surf(x, z), (x, yy, z, f) => mix(eggCol, tone(F.omeletteCrisp, F.omeletteCrisp, 0.85), Math.pow(f, 3) * 0.45), { rings: 4, seg: 20 }), null, 'gloss'));
  const pale = tone(lighten(C.radishCake, 0.35), lighten(C.radishCake, 0.35), 0.95), gold = tone(F.radishGold, F.radishGold, 1);
  for (const s of spots(12, area, R, { outer: 0.74, phase: 0.5 })) {
    const cube = cakeCube(0.05, pale, gold, 0.75, Math.floor(R() * 99));
    cube.rotation.set((R() - 0.5) * 0.5, 0, (R() - 0.5) * 0.5);
    g.add(sit(group([cube]), surf, s.x, s.z, { ry: s.ry, lift: -0.008 }));
  }
  const over = (x, z) => surf(x, z) + 0.03;
  g.add(curds({ n: 5, surf: (x, z) => surf(x, z) + 0.02, area, seed: seed + 3, size: 0.02, colors: [eggCol, tone(C.eggWhite, C.eggWhite, 0.5)] }));
  g.add(sprouts({ n: 6, surf: over, area, seed: seed + 5, tone, len: 0.08 }));
  g.add(greens({ n: 8, surf: over, area, seed: seed + 6, len: 0.06, w: 0.014 }));
  if (flags.spicy) spicy(g, over, [0.14, plateTop(0.14, 0.07) + 0.006, 0.07], [0.0, 0.01, 0.5], seed + 10);
  return g;
}

const DISHES = { ckt, hokkien, ohchien, carrotcake };
export const DISH_IDS = Object.keys(DISHES);

// A finished, plated dish centred on the origin, sitting on y = 0.
// flags are the order modifiers that change how it looks (see each dish).
export function dish(id, flags = {}, seed = 7) {
  const build = DISHES[id];
  if (!build) throw new Error('unknown dish: ' + id);
  const g = bake(build(flags, seed));
  g.userData.dish = id; g.userData.flags = flags;
  return g;
}

/* -------------------------------------------------------------------- dev */

// Viewer helpers (dev/viewer.html): a pile in a tray, wok contents in a wok.
export function _devTray(id) {
  const t = tray(), p = pile(id);
  p.position.y = t.userData.foodY;
  return group([t, p], null, 'devTray');
}

export function _devWok(ingredients, opts) {
  const w = wok(), f = wokFood(ingredients, opts);
  f.position.y = w.userData.foodY;
  return group([w, f], null, 'devWok');
}
