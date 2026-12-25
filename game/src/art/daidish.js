// Dai chow food (stage 3, 大炒): what is cooking in the three kinds of station, and the
// six finished dishes.
//   wokFood(list)      what is in a wok, raw -> fried -> burnt
//   claypotFood(list)  what is in the claypot, raw -> simmered -> boiled dry
//   steamFood(list)    the fish on its plate in the steamer, raw -> steamed -> overdone
//   dish(id, flags)    the finished plate, platter or claypot
// Same conventions as food.js (the stage-1 counterpart): pieces return UNBAKED meshes or
// groups so that a factory bakes once; food is only seen from above, so leaves, sauces,
// rice and the fish are open top surfaces.
//
// Reading distance: a wok is ~90 px wide on a phone and a plated dish ~70 px. Every state
// is one silhouette and two or three colours: a white mound that turns gold, a green heap
// on red, orange chunks, a silver fish on steel.
import { THREE, C, rng, lerp, clamp, TAU, part, group, place, bake, merge, sweep, blob, box, cyl, sph, rbox, lathe, torus, disc, slab, paintFn, mix, darken, lighten } from './kit.js';
import { plate, platter, wok } from './cookware.js';
import { greens, curds, bananaLeaf, dab } from './food.js';
import { D } from './dims.js';

// Base colours from the stage-3 colour sheet. The raw-ingredient module starts from
// exactly the same values, so what leaves a tray matches what lands in the wok.
const S = {
  rice: 0xfbf6e6, friedRice: 0xf0cf7a, kangkungLeaf: 0x3f9a3a, kangkungStem: 0x8fc45a,
  friedPork: 0xd98a3a, pineapple: 0xf7c531, capsicumGreen: 0x4caf50, capsicumRed: 0xd8362b, sweetSour: 0xe0452a,
  ribsRaw: 0xe4a39a, bone: 0xf3ead8, ribsCooked: 0x9a5a3c,
  broth: 0x5a3a22, herbs: 0xb98d4f, redDate: 0x8a1f1a, goji: 0xd94a2a,
  fishSilver: 0xcfd8dc, fishBelly: 0xf2f4f5, fishSteamed: 0xf1ece0,
  ginger: 0xe9c46a, springOnion: 0x58a942, lightSoy: 0x6b3d1e,
};
// Shades and extras neither the sheet nor the kit palette has.
const P = {
  // stage-1 egg and prawn colours (food.js keeps them private)
  eggRaw: 0xffffff, albumen: 0xfff8e4, yolk: 0xffab1f, omelette: 0xffe25e, omeletteCrisp: 0xd9902c,
  prawnFresh: 0xffa58a, prawnFreshDark: 0xf2714f, prawnBelly: 0xffe1cf, prawnBellyCooked: 0xffd9c4,
  prawnGlazed: 0xffa62e, prawnGlazedDark: 0xf0701c,
  sambalDark: 0x8f1c10, sambalDeep: 0x6a1408, sambalOil: 0xff742a,
  riceShade: 0xe6dcc0, friedRiceGrain: 0xfaecc4, friedRiceShade: 0xd4a850, pea: 0x6cc04a, carrot: 0xf08a2c,
  leafDark: 0x1f5f2a, leafWilted: 0x2c7a30, stemCooked: 0x7fb24a,
  porkPale: 0xf0c078, porkCrown: 0xf2b45c, porkDeep: 0x9a5420, pineappleCore: 0xfff0a0, sauceShine: 0xff8a3a, sauceDeep: 0xa82a14,
  garlicSkin: 0xc9a9a2, ribsFat: 0xf6d6c8, brothRim: 0x9a6a36, brothDeep: 0x2e1c10,
  crust: 0x1c130e, crustBrown: 0x4a2c18, ash: 0x79736c,
  tofuPuff: 0xdba646, tofuPuffLight: 0xf3cf7c, coriander: 0x3fa348, corianderStem: 0x8fd06a,
  clay: 0xd9b382, clayLight: 0xedd0a4, clayShade: 0xb98a55, glaze: 0x5a3018, glazeDark: 0x24130b,
  fishBack: 0x6f8898, fishFin: 0x6a7f8d, fishFlesh: 0xf3c9c2, fishSteamedBack: 0xdcd6c6, fishSteamedFin: 0xc4baa4,
  fishOverdone: 0x8f7f69, soyThin: 0xb5702c, soyDried: 0x3a2414, onion: 0xf6e1ea,
  char: 0x120d0b, ember: 0xff6a14,
};

const UP = new THREE.Vector3(0, 1, 0);

/* ----------------------------------------------------------------- shapes */

// Footprints that food can cover. radius(a): outline distance at angle a (x = cos a,
// z = sin a); norm(x, z): 0 at the centre, 1 on the outline.
const round = (r) => ({ radius: () => r, norm: (x, z) => Math.hypot(x, z) / r });
const oval = (rx, rz) => ({
  radius: (a) => 1 / Math.hypot(Math.cos(a) / rx, Math.sin(a) / rz),
  norm: (x, z) => Math.hypot(x / rx, z / rz),
});
// Irregular blobby outline (puddles, an omelette): lobes that reach out to r at most.
// sx / sz stretch it into an oval.
function splat(r, seed, wob = 0.14, sx = 1, sz = 1) {
  const R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU, k = r / (1 + wob * 2.15);
  const base = oval(sx, sz);
  return {
    radius: (a) => k * base.radius(a) * (1 + wob * Math.sin(a * 2 + p1) + wob * 0.7 * Math.sin(a * 3 + p2) + wob * 0.45 * Math.sin(a * 5 + p3)),
    norm: (x, z) => Math.hypot(x / sx, z / sz) / r,
  };
}
// The same footprint, a fraction k of the size.
const shrunk = (area, k) => ({ radius: (a) => area.radius(a) * k, norm: (x, z) => area.norm(x, z) / k });

// A heap of height h covering `area`, standing on the height field `base`. pow: 0.7 is a
// soft-shouldered pile, 0.5 a dome turned out of a bowl.
function heapOn(area, h, base = () => 0, pow = 0.7) {
  return (x, z) => base(x, z) + h * Math.pow(Math.max(0, 1 - area.norm(x, z) ** 2), pow);
}

// n evenly spread, repeatable spots inside an area (sunflower spiral with jitter).
// inner / outer: fraction of the outline the spots stay between.
function spots(n, area, R, { inner = 0, outer = 0.85, phase = 0 } = {}) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = phase + i * 2.39996 + (R() - 0.5) * 0.6;
    const rho = area.radius(a) * lerp(inner, outer, Math.sqrt((i + 0.5) / n)) * lerp(0.92, 1.06, R());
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

// A strip following a smooth curve through `points`, top side only: a leaf, a stem, a
// shred of ginger, a grain of rice. w: width (number or fn(t)), h: height of the crown,
// shape: 'round' | 'flat', color: hex or fn(t), t = 0..1 along the strip. Tips are
// narrowed by `taper` and tucked down into what they lie on. shade: how much darker the
// two edges are than the crown: the painted-in shadow that separates one strand from the
// next when a whole plate is 70 px wide.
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

// A patch draped over a height field, top side only: a mound of rice, a pool of sauce,
// the side of a fish. area: footprint; height(x, z, f) and color(x, y, z, f) get f = 0 at
// the centre .. 1 at the edge. The outline drops by `skirt` so the patch has a visible
// thickness. cx / cz: where the patch is centred.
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

// A closed outline [[x, z], ...] rounded off: n points along a smooth curve through it.
function rounded(outline, n = 16) {
  const curve = new THREE.CatmullRomCurve3(outline.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.5);
  return curve.getSpacedPoints(n).slice(0, n).map((p) => [p.x, p.z]);
}

// Many small things (make(R) returns one painted geometry lying on y = 0 around the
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

// Push every vertex of a baked model up to y at least: things may be sunk freely into a
// liquid and still never poke through the bottom of the vessel the lead puts them in.
function keepAbove(root, y) {
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < y) pos.setY(i, y);
    pos.needsUpdate = true;
  });
  return root;
}

/* ------------------------------------------------------------------ heat */

// How the fire changes colours. Returns tone(raw, done, take): the colour of something
// that is `raw` uncooked and `done` when cooked. coat: [colour, amount] of the sauce that
// stains everything (take = how much of it this ingredient picks up). ruin: [colour,
// amount] everything turns to when the station is left too long.
function heat({ cooked = 1, coat = null, ruin = null } = {}) {
  const tone = (raw, done = raw, take = 1) => {
    let c = mix(raw, done, cooked);
    if (coat) c = mix(c, coat[0], coat[1] * take);
    return ruin ? mix(c, ruin[0], ruin[1]) : c;
  };
  tone.kind = (k) => (ruin ? 'matte' : k); // ruined food has no shine left
  return tone;
}
const DONE = heat();
const CHARRED = [P.char, 0.96];

// Refuse ids a station cannot hold: a typo in the game's tables should fail loudly.
function checked(ingredients, known, station) {
  const list = [...new Set(ingredients)];
  for (const id of list) if (!(id in known)) throw new Error(`unknown ${station} ingredient: ${id}`);
  return list;
}

/* ----------------------------------------------------------------- pieces */

// Prawn lying on its side on y = 0. The stage-1 prawn (peeled, curled into a C, about
// 0.085 across at s = 1) with its colours left open, so that sambal can stain it.
// whole: the entire animal, shell on, only gently bent (about 0.15 long at s = 1): head
// with a spike, two eyes and feelers at one end, tail fan at the other.
function prawnPiece(body, stripe, belly, { kind = 'gloss', whole = false } = {}) {
  const R0 = whole ? 0.05 : 0.026, a0 = whole ? 0.45 : -0.35, span = whole ? 2.0 : 4.2, T = 10, radial = 7;
  // centre of the arc: a whole prawn is centred on its own middle, a curled one on its curl
  const am = a0 + span / 2, ox = whole ? -Math.cos(am) * R0 : 0, oz = whole ? -Math.sin(am) * R0 : 0;
  const fat = whole ? 0.021 : 0.0175, at = (a, y) => [ox + Math.cos(a) * R0, y, oz + Math.sin(a) * R0], pts = [];
  for (let i = 0; i <= 8; i++) pts.push(at(a0 + (i / 8) * span, fat));
  const girth = (t) => lerp(fat, fat * 0.38, Math.pow(t, 1.2));
  const geo = sweep(pts, { rx: girth, ry: girth, radial, tubular: T });
  const cBody = new THREE.Color(body), cStripe = new THREE.Color(stripe), cBelly = new THREE.Color(belly), c = new THREE.Color();
  paintFn(geo, (x, y, z, i) => {
    const ring = Math.floor(i / radial);
    c.copy(ring <= T && ring % 2 === 1 ? cStripe : cBody); // shell segments
    if (Math.hypot(x - ox, z - oz) < R0 - 0.005) c.lerp(cBelly, 0.8); // pale inner curve
    return c;
  });
  const g = group([part(geo, null, kind)], null, 'prawn');
  // tail fan: two blades spreading from the thin end
  const aT = a0 + span, k = whole ? 1.5 : 1, [tx, , tz] = at(aT, 0), dx = -Math.sin(aT), dz = Math.cos(aT);
  for (const side of [-1, 1]) {
    const ex = dx * Math.cos(side * 0.45) - dz * Math.sin(side * 0.45), ez = dz * Math.cos(side * 0.45) + dx * Math.sin(side * 0.45);
    const fan = ribbon([[tx - dx * 0.004, 0.006, tz - dz * 0.004], [tx + ex * 0.012 * k, 0.007, tz + ez * 0.012 * k], [tx + ex * 0.024 * k, 0.004, tz + ez * 0.024 * k]], { w: 0.014 * k, h: 0.004, shape: 'flat', seg: 3, color: stripe, taper: 0.45, shade: 0.2 });
    g.add(part(fan, null, kind));
  }
  if (whole) {
    // the head carries on from the thick end, against the direction the body bends in
    const hx = Math.sin(a0), hz = -Math.cos(a0), [x0, , z0] = at(a0, 0), turn = Math.atan2(-hz, hx);
    const on = (d, y, side = 0) => [x0 + hx * d - hz * side, y, z0 + hz * d + hx * side];
    g.add(part(sph(0.022, 9, 6), stripe, kind, { p: on(0.014, 0.021), r: [0, turn, 0], s: [1.4, 0.95, 0.95] }));
    g.add(part(cyl(0.0005, 0.006, 0.034, 5), darken(stripe, 0.15), kind, { p: on(0.052, 0.025), r: [0, turn, -Math.PI / 2] }));
    for (const side of [-1, 1]) {
      g.add(part(sph(0.0052, 5, 4), P.char, 'gloss', { p: on(0.034, 0.031, side * 0.013) }));
      g.add(part(ribbon([on(0.04, 0.016, side * 0.008), on(0.058, 0.01, side * 0.024), on(0.064, 0.004, side * 0.046)], { w: 0.005, h: 0.003, seg: 4, color: stripe, taper: 0.5 }), null, kind));
    }
  }
  return g;
}
const prawnOf = (tone) => prawnPiece(tone(P.prawnFresh, C.prawn, 0.3), tone(P.prawnFreshDark, C.prawnDark, 0.3), tone(P.prawnBelly, P.prawnBellyCooked, 0.3), { kind: tone.kind('gloss') });
// Fried in sambal the shell turns a deep, lacquered orange that stands out from the red.
const glazedPrawnOf = (tone, opts) => prawnPiece(tone(lighten(P.prawnFresh, 0.25), P.prawnGlazed, 0.1), tone(P.prawnFresh, P.prawnGlazedDark, 0.15), tone(P.prawnBelly, P.prawnBellyCooked, 0.15), { kind: tone.kind('gloss'), ...opts });

// Cooked rice: a lumpy mound with loose grains lying on it. pale / deep: the tones of the
// mass; grain: the colour of the loose grains, the lightest of the three.
function riceMound(surf, area, { grain, pale, deep, seed = 1, kind = 'soft', grains = 120 } = {}) {
  const R = rng(seed), p1 = R() * TAU, p2 = R() * TAU;
  const lump = (x, z) => Math.sin(x * 95 + p1) * Math.cos(z * 88 + p2);
  // the mass is a shade darker than the grains on it, and darkest at its foot: at 80 px
  // that speckle and the shaded foot are what say "a heap of rice" and not "a pancake"
  const body = sheet(area, (x, z) => surf(x, z) + 0.005 * lump(x, z), (x, y, z, f) => mix(pale, deep, clamp(0.1 + 0.25 * lump(x, z) + Math.pow(f, 2.2) * 0.85)), { rings: 5, seg: 24, skirt: 0.012 });
  const one = (Rr) => ribbon([[-0.011, 0, 0], [0, 0.001, (Rr() - 0.5) * 0.005], [0.011, 0, 0]], { w: 0.0105, h: 0.005, seg: 2, color: Rr() < 0.75 ? grain : pale, taper: 0.5, shade: 0.2 });
  return group([part(body, null, kind), strew(one, surf, area, { n: grains, seed: seed + 1, lift: 0.0005, kind, outer: 0.95 })], null, 'rice');
}

// One water-spinach leaf lying along x: a long arrowhead, pale at the stalk end.
function leafGeo(len, w, curl, dark, light) {
  const pts = [[-len / 2, 0, 0], [-len * 0.15, 0.004, curl * 0.4], [len * 0.2, 0.005, curl], [len / 2, 0, curl * 0.2]];
  return ribbon(pts, { w: (t) => w * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, t * 1.3)) ** 0.7), h: 0.004, shape: 'flat', seg: 5, color: (t) => mix(light, dark, clamp(t * 2.4)), taper: 0.3, shade: 0.34 });
}
// One cut length of hollow stem lying along x.
function stemGeo(len, bend, color) {
  return ribbon([[-len / 2, 0, 0], [0, 0.002, bend], [len / 2, 0, -bend * 0.3]], { w: 0.012, h: 0.007, seg: 4, color, taper: 0.8, shade: 0.3 });
}

// A heap of water spinach on the height field `surf`: a dark bed, then stems and leaves.
// wilt 0..1: fresh leaves are flat and bright, stir-fried ones curl, darken and shine.
function kangkungHeap(surf, area, { wilt = 1, tone = DONE, seed = 1, leaves = 18, stems = 12 } = {}) {
  const dark = tone(S.kangkungLeaf, P.leafDark, 0), light = tone(lighten(S.kangkungLeaf, 0.3), P.leafWilted, 0);
  const stem = tone(S.kangkungStem, P.stemCooked, 0.1), kind = tone.kind(wilt > 0.3 ? 'gloss' : 'soft');
  const R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, lump = (x, z) => Math.sin(x * 90 + p1) * Math.cos(z * 80 + p2);
  const bedCol = darken(dark, 0.45);
  const g = group([], null, 'kangkung');
  // the shadow inside the heap: never shiny, or it mirrors the night sky
  g.add(part(sheet(shrunk(area, 0.84), (x, z) => surf(x, z) - 0.004 + 0.004 * lump(x, z), (x, y, z, f) => mix(darken(dark, 0.25), bedCol, clamp(f * f + 0.3 * lump(x, z))), { rings: 4, seg: 22, skirt: 0.012 }), null, 'matte'));
  const curl = lerp(0.012, 0.045, wilt);
  g.add(strew((Rr) => stemGeo(lerp(0.07, 0.11, Rr()), (Rr() - 0.5) * curl, mix(stem, lighten(stem, 0.18), Rr())), (x, z) => surf(x, z) + 0.002, area, { n: stems, seed: seed + 2, kind, phase: 1.3, outer: 0.82 }));
  g.add(strew((Rr) => leafGeo(lerp(0.085, 0.12, Rr()), lerp(0.034, 0.046, Rr()) * lerp(1, 0.82, wilt), (Rr() - 0.5) * 2 * curl, mix(dark, darken(dark, 0.2), Rr()), light), (x, z) => surf(x, z) + 0.007, area, { n: leaves, seed: seed + 3, kind, phase: 0.2, outer: 0.8 }));
  return g;
}

// Thin slanted cuts of red chilli strewn over a height field. Returns one mesh.
function chilliSlices(surf, area, { n = 5, seed = 1, color = C.chili, kind = 'gloss', inner = 0.15, outer = 0.7 } = {}) {
  const slice = (R) => {
    const geo = cyl(0.0095, 0.0095, 0.005, 8);
    geo.scale(1.5, 1, 1);
    geo.rotateZ((R() - 0.5) * 0.5);
    return paintFn(geo, (x, y, z) => (Math.hypot(x / 1.5, z) < 0.004 && y > 0 ? lighten(color, 0.45) : color)); // pale seeds in the middle
  };
  return strew(slice, surf, area, { n, seed, lift: 0.006, kind, phase: 4.1, inner, outer });
}

// A piece of battered, deep-fried pork: a craggy nugget centred on the origin.
function porkChunk(r, light, base, dark, seed, kind) {
  const geo = blob(r, { squash: 0.82, amp: 0.3, freq: 2.6, seed, ws: 10, hs: 7 });
  const R = rng(seed), o1 = R() * 9, o2 = R() * 9;
  // crisp, browner crags below and a lighter crown
  paintFn(geo, (x, y, z) => mix(mix(dark, base, clamp(y / r + 0.75)), light, clamp((0.5 + 0.5 * Math.sin(x * 120 + o1) * Math.cos(z * 110 + o2)) * (y / r) * 1.1)));
  return part(geo, null, kind);
}

// A wedge of pineapple lying on y = 0: a slice of a ring, juicy yellow with a pale core side.
function pineappleWedge(color, core, kind) {
  const r0 = 0.016, r1 = 0.056, arc = 0.95, mid = (r0 + r1) / 2, outline = [];
  for (let i = 0; i <= 3; i++) { const a = -arc / 2 + (i / 3) * arc; outline.push([Math.cos(a) * r1 - mid, Math.sin(a) * r1]); }
  outline.push([Math.cos(arc / 2) * r0 - mid, Math.sin(arc / 2) * r0], [Math.cos(arc / 2) * r0 - mid, -Math.sin(arc / 2) * r0]);
  const geo = slab(outline, 0.024, 0.006);
  return part(paintFn(geo, (x) => mix(core, color, clamp((x + mid - r0) / 0.02))), null, kind);
}

// A square cut from a capsicum lying on y = 0: glossy skin arched like the wall of the fruit.
function capsicumGeo(color, size = 0.036) {
  const pith = lighten(color, 0.3);
  return ribbon([[-size / 2, 0, 0], [0, size * 0.22, 0], [size / 2, 0, 0]], { w: size * 0.95, h: 0.006, shape: 'flat', seg: 3, color: (t) => mix(color, pith, Math.abs(t - 0.5) * 0.5), taper: 0.86, shade: 0.3 });
}

// A flat pool of sauce or juice on a height field: `color` in the middle, `shine` where
// it runs thin at the edge.
function pool(area, surf, color, shine, { kind = 'gloss', seed = 1, seg = 24, lift = 0.004 } = {}) {
  const R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, lump = (x, z) => Math.sin(x * 75 + p1) * Math.cos(z * 68 + p2);
  const deep = darken(color, 0.22);
  return part(sheet(area, (x, z) => surf(x, z) + lift + 0.0025 * lump(x, z), (x, y, z, f) => mix(mix(color, deep, 0.5 + 0.5 * lump(x, z)), shine, Math.pow(f, 5) * 0.75), { rings: 4, seg, skirt: 0.0015 }), null, kind);
}

/* --------------------------------------------------------------- wok food */

// Inside of cookware.wok() as a height field around the food origin (wok.userData.foodY),
// a few millimetres proud of the iron so nothing z-fights with it (as in food.js).
const WOK_K = D.wokR / 0.36, WOK_D = D.wokDepth / 0.15;
const wokFloor = (x, z) => (1.1 * (x * x + z * z) / (WOK_K * WOK_K) - 0.012) * WOK_D;

// One builder per ingredient. c = { g, floor, surf, area, heap, tone, cooked, seed, has }
// floor is the bare wok; surf the top of everything bulky in it (rice, greens, pork);
// area the footprint of all the food and heap the footprint of the bulky pile.
const IN_WOK = {
  egg(c) {
    const white = c.tone(P.eggRaw, P.omelette, 0.5), crisp = c.tone(P.albumen, P.omeletteCrisp, 0.6), kind = c.tone.kind('gloss');
    const yolkCol = c.tone(P.yolk, P.omelette, 0.5);
    if (!c.has('rice')) {
      // poured into a bare wok it spreads into an omelette, as in stage 1
      const top = (x, z) => c.floor(x, z) + 0.006;
      c.g.add(part(sheet(splat(c.area.radius(0), c.seed, 0.15), top, (x, y, z, f) => mix(white, crisp, Math.pow(f, 4)), { rings: 4, seg: 22, skirt: 0.006 }), null, kind));
      const flat = lerp(0.5, 0.12, c.cooked); // the yolk sets and sinks into the omelette
      c.g.add(part(sph(0.044, 12, 6), yolkCol, kind, { p: [0.012, top(0, 0) + 0.026 * flat, -0.008], s: [1, flat, 1] }));
      return;
    }
    // under a scoop of rice: the egg shows around it until it is scrambled through
    const left = 1 - c.cooked;
    if (left > 0.25) {
      const cx = 0.03, cz = 0.035, top = (x, z) => c.floor(x, z) + 0.006;
      const r = Math.min(c.area.radius(0) * lerp(0.6, 1.02, left), D.wokFoodR - Math.hypot(cx, cz));
      c.g.add(part(sheet(splat(r, c.seed, 0.16), top, (x, y, z, f) => mix(white, crisp, Math.pow(f, 4)), { rings: 4, seg: 22, skirt: 0.006, cx, cz }), null, kind));
      const yx = c.heap.radius(0.8) * 0.93 * Math.cos(0.8), yz = c.heap.radius(0.8) * 0.93 * Math.sin(0.8);
      c.g.add(part(sph(0.036, 10, 5), yolkCol, kind, { p: [yx, top(yx, yz) + 0.008, yz], s: [1.15, 0.3, 0.9] }));
    }
    if (c.cooked > 0.2) {
      c.g.add(curds({ n: 8, surf: (x, z) => c.surf(x, z) + 0.004, area: c.heap, seed: c.seed, size: lerp(0.014, 0.024, c.cooked), colors: [c.tone(P.omelette, P.omelette, 0.5), c.tone(P.albumen, C.eggWhite, 0.5), c.tone(P.omelette, C.egg, 0.5)], kind: c.tone.kind('soft') }));
    }
  },
  rice(c) {
    const kind = c.tone.kind(c.cooked > 0.5 ? 'gloss' : 'soft');
    c.g.add(riceMound(c.surf, c.heap, { grain: c.tone(0xffffff, P.friedRiceGrain), pale: c.tone(lighten(S.rice, 0.5), lighten(S.friedRice, 0.12)), deep: c.tone(P.riceShade, P.friedRiceShade), seed: c.seed, kind }));
    // spring onion goes in with the last tosses
    if (c.cooked > 0.45) c.g.add(greens({ n: 12, surf: (x, z) => c.surf(x, z) + 0.006, area: c.heap, seed: c.seed, tone: c.tone, color: S.springOnion, len: 0.04, w: 0.017, outer: 0.8 }));
  },
  prawn(c) {
    const R = rng(c.seed);
    if (c.has('rice') || c.has('egg')) {
      for (const s of spots(3, c.heap, R, { inner: 0.42, outer: 0.5, phase: 0.9 })) c.g.add(sit(prawnOf(c.tone), c.surf, s.x, s.z, { ry: s.ry, s: 1.55, lift: -0.004 }));
      return;
    }
    // sambal prawns: the prawns are the dish, so they are bigger: a ring of three and one on top
    const rho = c.area.radius(0) * 0.5;
    for (let i = 0; i < 3; i++) {
      const a = 0.5 + i * (TAU / 3) + (R() - 0.5) * 0.3;
      c.g.add(sit(glazedPrawnOf(c.tone), c.surf, Math.cos(a) * rho, Math.sin(a) * rho, { ry: -a + 2.4 + (R() - 0.5) * 0.5, s: 1.8, lift: 0.002 }));
    }
    c.g.add(sit(glazedPrawnOf(c.tone), c.surf, 0.004, -0.004, { ry: R() * TAU, s: 1.8, lift: 0.018 }));
  },
  sambal(c) {
    const R = rng(c.seed), alone = !c.has('kangkung') && !c.has('prawn'), kind = c.tone.kind('gloss');
    const col = c.tone(C.sambal, mix(P.sambalDark, P.sambalDeep, 0.5), 0);
    // under greens the rim stays dark: bright oil that far up the wok wall only mirrors the lamps
    const oil = c.has('kangkung') ? col : c.tone(C.sambal, P.sambalOil, 0);
    // sizzling at the bottom of the wok; once something is tossed in it, it fries out to
    // the edge of the food and its oil splits off, orange, at the rim
    const r = alone ? lerp(0.12, 0.14, c.cooked) : c.area.radius(0) * lerp(c.has('kangkung') ? 0.9 : 0.74, 1, c.cooked);
    c.g.add(pool(splat(r, c.seed, 0.13), c.floor, col, oil, { kind, seed: c.seed }));
    // lumps of it: in the pool, on top of the greens, or between the prawns
    const lumps = alone ? spots(6, round(r), R, { inner: 0.1, outer: 0.7, phase: 4.2 })
      : c.has('kangkung') ? spots(Math.round(lerp(2, 6, c.cooked)), c.heap, R, { inner: 0.15, outer: 0.7, phase: 4.2 })
        : spots(5, c.area, R, { inner: 0.56, outer: 0.68, phase: 1.5 });
    const top = alone ? (x, z) => c.floor(x, z) + 0.006 : (x, z) => c.surf(x, z) + (c.has('kangkung') ? 0.012 : 0.006);
    lumps.forEach((s, i) => {
      const size = lerp(0.014, 0.022, R());
      c.g.add(place(dab({ r: size, color: mix(col, P.sambalDark, R() * 0.4), seed: c.seed + i }), { p: [s.x, top(s.x, s.z) + size * 0.3, s.z] }));
    });
    if (c.has('kangkung') && c.cooked > 0.3) c.g.add(chilliSlices((x, z) => c.surf(x, z) + 0.01, c.heap, { n: 5, seed: c.seed, color: c.tone(C.chili), kind }));
  },
  kangkung(c) {
    c.g.add(kangkungHeap(c.surf, c.heap, { wilt: c.cooked, tone: c.tone, seed: c.seed }));
  },
  pork(c) {
    const R = rng(c.seed), sauced = c.has('sweetsour'), kind = c.tone.kind(sauced && c.cooked > 0.3 ? 'gloss' : 'soft');
    const light = c.tone(lighten(P.porkPale, 0.3), P.porkCrown, 0.6), base = c.tone(P.porkPale, S.friedPork, 0.9), dark = c.tone(S.friedPork, P.porkDeep, 1);
    // the shadow between the chunks
    c.g.add(part(sheet(shrunk(c.heap, 0.85), (x, z) => c.surf(x, z) - 0.004, c.tone(darken(P.porkDeep, 0.45)), { rings: 2, seg: 14, skirt: 0.01 }), null, kind));
    const lay = (n, inner, outer, lift, phase) => {
      for (const s of spots(n, c.heap, R, { inner, outer, phase })) c.g.add(sit(porkChunk(lerp(0.042, 0.05, R()), light, base, dark, Math.floor(R() * 999), kind), c.surf, s.x, s.z, { ry: s.ry, lift }));
    };
    lay(6, 0.6, 0.72, 0.012, 0.4);
    lay(2, 0.2, 0.22, 0.036, 1.9);
  },
  pineapple(c) {
    const R = rng(c.seed), kind = c.tone.kind('gloss');
    const yellow = c.tone(S.pineapple, darken(S.pineapple, 0.08), 0.22), core = c.tone(P.pineappleCore, P.pineappleCore, 0.22), green = c.tone(S.capsicumGreen, darken(S.capsicumGreen, 0.1), 0.15);
    const top = (x, z) => c.surf(x, z) + 0.044;
    spots(5, c.heap, R, { inner: 0.4, outer: 0.84, phase: 2.6 }).forEach((s) => c.g.add(sit(pineappleWedge(yellow, core, kind), top, s.x, s.z, { ry: s.ry, lift: R() * 0.006 })));
    c.g.add(strew(() => capsicumGeo(green, 0.05), top, c.heap, { n: 5, seed: c.seed + 1, lift: 0.006, kind, phase: 0.9, inner: 0.3, outer: 0.86 }));
  },
  sweetsour(c) {
    const R = rng(c.seed), kind = c.tone.kind('gloss'), left = 1 - c.cooked;
    const col = c.tone(S.sweetSour, mix(S.sweetSour, P.sauceDeep, 0.6), 0), shine = c.tone(P.sauceShine, P.sauceShine, 0);
    // frying spreads the sauce: it gathers under the pile and glazes every piece (heat.coat)
    c.g.add(pool(splat(c.area.radius(0) * lerp(0.6, 0.86, c.cooked), c.seed, 0.12), c.floor, col, shine, { kind, seed: c.seed, lift: 0.006 }));
    if (left < 0.12) return;
    // just poured: a thick red cap running down over the top of the pile
    const cap = splat(0.15 * left, c.seed + 3, 0.2);
    c.g.add(part(sheet(cap, (x, z, f) => c.surf(x, z) + 0.082 - f * f * 0.03, (x, y, z, f) => mix(col, shine, Math.pow(f, 3) * 0.5), { rings: 3, seg: 22, skirt: 0.014 }), null, kind));
    for (const s of spots(4, c.heap, R, { inner: 0.75, outer: 0.95, phase: 1.3 })) c.g.add(part(sph(lerp(0.014, 0.022, R()) * left, 8, 5), col, kind, { p: [s.x, c.surf(s.x, s.z) + 0.05, s.z], s: [1, 0.5, 1] }));
  },
};
const WOK_SEED = { egg: 53, rice: 29, prawn: 11, sambal: 101, kangkung: 59, pork: 43, pineapple: 73, sweetsour: 89 };

// What is in the wok for a list of ingredient ids (in the order they went in).
// Origin: the wok's inner bottom centre (put it at wok.userData.foodY); stays inside
// radius D.wokFoodR and follows the bowl. cooked 0..1 goes from raw to fried;
// burnt = charred, with embers.
export function wokFood(ingredients, { cooked = 0, burnt = false, seed = 1 } = {}) {
  const list = checked(ingredients, IN_WOK, 'wok');
  const g = group([], null, 'wokFood');
  const has = (id) => list.includes(id);
  const coat = has('sweetsour') ? [S.sweetSour, cooked * 0.62] : has('sambal') ? [C.sambal, lerp(0.15, 0.5, cooked)] : null;
  const tone = heat({ cooked, coat, ruin: burnt ? CHARRED : null });
  // the food spreads up the sides of the wok as more goes in
  const bulky = has('rice') || has('kangkung') || has('pork');
  const r = Math.min(D.wokFoodR, (bulky ? 0.19 : 0.165) + 0.018 * list.length);
  const area = round(r);
  // rice lands as a tight scoop and loosens as it is tossed (it is kept well inside the
  // food radius: in the hollow of a wok only a steep heap still reads as a mound); greens
  // wilt to half their height
  const pile = has('rice') ? [splat(r * lerp(0.7, 0.82, cooked), seed + 2, 0.05), lerp(0.108, 0.098, cooked)]
    : has('kangkung') ? [round(r * 0.9), lerp(0.09, 0.052, cooked)]
      : has('pork') ? [round(r * 0.8), 0.03] : null;
  const heap = pile ? pile[0] : area, surf = pile ? heapOn(heap, pile[1], wokFloor) : wokFloor;
  for (const id of list) IN_WOK[id]({ g, floor: wokFloor, surf, area, heap, tone, cooked, seed: seed * 131 + WOK_SEED[id], has });
  if (burnt && list.length) {
    const R = rng(seed + 7);
    for (const s of spots(7, heap, R, { inner: 0.15, outer: 0.8 })) g.add(part(blob(lerp(0.009, 0.016, R()), { squash: 0.7, seed: seed + 1, ws: 5, hs: 3 }), R() < 0.4 ? C.flameTip : P.ember, 'glow', { p: [s.x, surf(s.x, s.z) + 0.03, s.z] }));
  }
  g.userData.ingredients = list;
  return bake(g);
}

/* ---------------------------------------------------------------- claypot */

// One pork rib lying along x on y = 0: a fat chunk of meat with the bone showing at both
// ends (about 0.15 long at s = 1).
function rib(meat, fat, bone, seed, kind) {
  const r = 0.03, len = r * 1.5, geo = blob(r, { squash: 0.68, amp: 0.16, freq: 2.2, seed, ws: 10, hs: 6 });
  // a sawn length of rib is blunt at both ends, not an egg
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / r; pos.setX(i, Math.sign(x) * Math.pow(Math.min(1.2, Math.abs(x)), 0.55) * len); }
  geo.computeVertexNormals();
  paintFn(geo, (x, y, z) => mix(meat, fat, clamp((y / r - 0.2) * 1.3) * (0.45 + 0.55 * Math.sin(x * 130 + seed)))); // a streak of fat along the top
  const g = group([part(geo, null, kind, { p: [0, 0.021, 0] })], null, 'rib');
  g.add(part(cyl(0.009, 0.009, 0.136, 6), bone, kind, { p: [0, 0.019, 0], r: [0, 0, Math.PI / 2] }));
  for (const side of [-1, 1]) g.add(part(sph(0.0135, 6, 4), lighten(bone, 0.2), kind, { p: [side * 0.07, 0.019, 0] }));
  return g;
}

// A whole bulb of garlic standing on y = 0 (BKT is simmered with unpeeled bulbs): six
// fat cloves under a papery neck.
function garlicBulb(color, shade, kind) {
  const geo = lathe([[0, 0], [0.016, 0.001], [0.027, 0.012], [0.026, 0.024], [0.015, 0.035], [0.006, 0.041], [0.0042, 0.054], [0.006, 0.058], [0, 0.059]], 12);
  const pos = geo.attributes.position;
  const clove = (x, z) => Math.abs(Math.cos(Math.atan2(z, x) * 3)); // 1 on a clove's crown, 0 in the groove between two
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = y > 0.038 ? 1 : 0.8 + 0.24 * Math.pow(clove(x, z), 0.6);
    pos.setX(i, x * k); pos.setZ(i, z * k);
  }
  geo.computeVertexNormals();
  return part(paintFn(geo, (x, y, z) => (y > 0.04 ? shade : mix(shade, color, clamp(0.1 + 1.1 * clove(x, z))))), null, kind);
}

// Small glossy beads (bubbles at the edge of a simmering pot) on y = 0. Returns one mesh.
function bubbles(n, area, color, seed, { inner = 0.72, outer = 0.84, size = [0.007, 0.013] } = {}) {
  const R = rng(seed), geos = [], hi = lighten(color, 0.6);
  for (const s of spots(n, area, R, { inner, outer, phase: R() * TAU })) {
    const r = lerp(size[0], size[1], R()), b = sph(r, 8, 4);
    b.scale(1, 0.7, 1); b.translate(s.x, 0.001, s.z);
    geos.push(paintFn(b, (x, y) => mix(color, hi, clamp((y - 0.001) / (r * 0.7)) ** 3))); // only the crown catches the light
  }
  return part(merge(geos), null, 'gloss');
}

// Where the ribs lie in a pot: [x, z, ry, layer]. Two on the bottom, one across them.
const RIB_NEST = [[-0.048, -0.05, 0.3, 0], [0.03, 0.052, -0.35, 0], [0.022, -0.012, 1.15, 1]];

// Ribs and what simmers with them, around the origin = centre of the liquid surface.
// r: radius the contents may fill. ribs / stock: are the ribs, is the herbal broth in
// yet. dry: boiled dry.
// Returns the tone it used, for whatever else goes into the same pot.
function potContents(g, { r, ribs = true, stock, cooked, dry, seed }) {
  const k = r / D.claypotFoodR, R = rng(seed);
  const tone = heat({ cooked, coat: stock ? [S.broth, 0.12 + 0.2 * cooked] : null, ruin: dry ? [P.crust, 0.8] : null });
  const kind = tone.kind('gloss');
  const brothCol = tone(S.broth, mix(S.broth, P.brothDeep, 0.8), 0);
  if (dry) {
    // boiled dry: a cracked crust stuck to the bottom, dusted with ash
    const p1 = R() * TAU, p2 = R() * TAU, lump = (x, z) => Math.sin(x * 70 / k + p1) * Math.cos(z * 64 / k + p2);
    g.add(part(sheet(round(r), (x, z) => 0.003 + 0.003 * lump(x, z), (x, y, z, f) => mix(P.crust, P.crustBrown, clamp(0.3 + 0.7 * lump(x, z)) * (0.25 + 0.6 * f)), { rings: 4, seg: 24, skirt: 0.004 }), null, 'matte'));
    spots(5, round(r), R, { inner: 0.45, outer: 0.82, phase: 2.0 }).forEach((s, i) => {
      g.add(part(sheet(splat(lerp(0.026, 0.04, R()) * k, seed + i, 0.2), (x, z) => 0.0075 + 0.003 * lump(x, z), (x, y, z, f) => mix(P.ash, P.crustBrown, 0.2 + f * 0.8), { rings: 2, seg: 12, skirt: 0.002, cx: s.x, cz: s.z }), null, 'matte'));
    });
  } else if (stock) {
    const rim = tone(P.brothRim, S.broth, 0);
    g.add(part(paintFn(disc(r, 28), (x, y, z) => mix(brothCol, rim, Math.pow(Math.hypot(x, z) / r, 6) * 0.7)), null, 'gloss'));
    const n = Math.round(lerp(0, 8, clamp((cooked - 0.15) / 0.85)));
    if (n) g.add(bubbles(n, round(r), rim, seed + 3, { size: [0.008 * k, 0.014 * k] }));
  } else {
    // nothing poured in yet: the ribs lie on the dark glazed bottom
    g.add(part(paintFn(disc(r, 28), (x, y, z) => mix(P.glazeDark, P.glaze, Math.pow(Math.hypot(x, z) / r, 4) * 0.5)), null, 'soft', { p: [0, -0.003, 0] }));
  }
  const meat = tone(S.ribsRaw, S.ribsCooked), fat = tone(P.ribsFat, lighten(S.ribsCooked, 0.25)), bone = tone(S.bone, darken(S.bone, 0.12), 0.6);
  // in the broth the ribs sink until only their backs show
  const sink = stock && !dry ? 0.012 : dry ? 0.01 : 0;
  if (ribs) RIB_NEST.forEach(([x, z, ry, layer], i) => {
    g.add(place(rib(meat, fat, bone, seed + i, kind), { p: [x * k, (layer * 0.012 - sink) * k, z * k], r: [0, ry, 0], s: k }));
  });
  if (!stock) return tone;
  g.add(place(garlicBulb(tone(lighten(C.garlic, 0.4), C.garlic, 0.25), tone(P.garlicSkin, darken(P.garlicSkin, 0.15), 0.4), kind), { p: [0.08 * k, -0.026 * k, -0.058 * k], r: [0.42, 0.4, -0.2], s: 1.5 * k }));
  // herbs afloat: a red date, goji berries and slices of root
  const float = (geo, color, x, z, ry, sx = 1) => {
    geo.scale(sx, 1, 1);
    g.add(part(geo, tone(color, darken(color, 0.15), 0.4), kind, { p: [x * k, 0.001, z * k], r: [0, ry, 0], s: k }));
  };
  float(sph(0.02, 9, 6), S.redDate, -0.1, 0.045, 0.6, 1.4);
  float(sph(0.018, 9, 6), S.redDate, 0.104, 0.062, 2.4, 1.4);
  [[-0.012, -0.122, 1], [0.128, 0.008, 2], [-0.07, 0.092, 0.3], [-0.118, -0.02, 2.6]].forEach(([x, z, ry]) => float(sph(0.009, 6, 4), S.goji, x, z, ry, 1.5));
  [[-0.03, 0.108, 0.5], [0.03, -0.106, 2.2]].forEach(([x, z, ry]) => float(cyl(0.02, 0.02, 0.006, 8), S.herbs, x, z, ry, 1.5));
  return tone;
}

const IN_CLAYPOT = { ribs: true, herbs: true };

// What is in the claypot for a list of ingredient ids. Origin: the centre of the food
// surface (y = 0); nothing reaches below -0.004 or above 0.06, all inside radius
// D.claypotFoodR. cooked 0..1: the ribs go from pink to brown, the broth darkens and
// starts to bubble; burnt = boiled dry.
export function claypotFood(ingredients, { cooked = 0, burnt = false, seed = 1 } = {}) {
  const list = checked(ingredients, IN_CLAYPOT, 'claypot');
  const g = group([], null, 'claypotFood');
  if (list.length) potContents(g, { r: D.claypotFoodR, ribs: list.includes('ribs'), stock: list.includes('herbs'), cooked, dry: burnt, seed: seed * 131 + 17 });
  g.userData.ingredients = list;
  return keepAbove(bake(g), -0.004);
}

/* ---------------------------------------------------------------- steamer */

// The shallow oval steel plate a fish is steamed and served on, sitting on y = 0.
const FISH_PLATE = { rx: 0.186, rz: 0.142 };
function fishPlate() {
  const { rx, rz } = FISH_PLATE, hi = lighten(C.steel, 0.35), lo = darken(C.steel, 0.12);
  const geo = lathe([[0, 0, lo], [0.13, 0, lo], [0.188, 0.016, C.steel], [0.2, 0.019, hi], [0.197, 0.023, hi], [0.186, 0.02, hi], [0.14, 0.007, C.steel], [0, 0.006, C.steel]], 36);
  geo.scale(rx / 0.2, 1, rz / 0.2);
  geo.computeVertexNormals();
  return part(geo, null, 'metal');
}
// Its top surface as a height field.
const fishPlateTop = (x, z) => {
  const q = Math.hypot(x / FISH_PLATE.rx, z / FISH_PLATE.rz);
  return q < 0.7 ? 0.0065 : lerp(0.0065, 0.02, clamp((q - 0.7) / 0.23));
};

// A whole pomfret lying on its side around the origin on y = 0, head toward -x: a
// rounded diamond of a body, swept-back fins and a forked tail (about 0.29 long and 0.2
// across the fins at s = 1). tone decides raw / steamed / overdone. Returns the group and
// the height field of its flank (for what is laid on top).
function pomfret(tone, { kind = 'gloss' } = {}) {
  const rx = 0.1, rz = 0.07, H = 0.036, cx = -0.03;
  // blunt head (-x), body pinched toward the tail (+x)
  const body = {
    radius: (a) => { const c = Math.cos(a), n = c < 0 ? 2.1 : 1.45; return Math.pow(Math.pow(Math.abs(c) / rx, n) + Math.pow(Math.abs(Math.sin(a)) / rz, n), -1 / n); },
    norm: (x, z) => { const a = Math.atan2(z, x); return Math.hypot(x, z) / body.radius(a); },
  };
  const flank = (x, z) => H * Math.pow(Math.max(0, 1 - body.norm(x - cx, z) ** 2.2), 0.55);
  const back = tone(P.fishBack, P.fishSteamedBack), silver = tone(S.fishSilver, S.fishSteamed), belly = tone(S.fishBelly, lighten(S.fishSteamed, 0.3));
  const fin = tone(P.fishFin, P.fishSteamedFin), line = darken(back, 0.3);
  const g = group([], null, 'pomfret');
  // dark back (away from the cook), bright flank, pale belly
  const skin = (x, y, z, f) => { const v = z / rz; return mix(v < 0.15 ? mix(silver, back, clamp((0.15 - v) * 1.5)) : mix(silver, belly, clamp((v - 0.15) * 2)), line, Math.pow(f, 5) * 0.45); };
  g.add(part(sheet(body, (x, z) => flank(x, z) + 0.001, skin, { rings: 5, seg: 28, skirt: 0.004, cx }), null, kind));
  // fins lie in the fish's middle plane, half its thickness up: soft at the body, darker toward their tips
  const finY = 0.005, root = mix(fin, silver, 0.6);
  const finPart = (outline, x0, tip) => {
    const geo = slab(rounded(outline, 18), 0.006, 0);
    return part(paintFn(geo, (x, y, z) => mix(root, fin, clamp(1.25 - Math.hypot(x - tip[0], z - tip[1]) / tip[2]))), null, kind, { p: [x0, finY, 0] });
  };
  const tail = [[-0.004, 0], [0.012, -0.024], [0.04, -0.058], [0.07, -0.07], [0.062, -0.04], [0.046, 0], [0.062, 0.04], [0.07, 0.07], [0.04, 0.058], [0.012, 0.024]];
  g.add(finPart(tail, cx + rx - 0.012, [0.07, 0, 0.11]));
  const dorsal = [[-0.056, -0.036], [-0.02, -0.068], [0.03, -0.108], [0.044, -0.1], [0.036, -0.07], [0.07, -0.026], [0.02, -0.02]];
  g.add(finPart(dorsal, cx, [0.036, -0.105, 0.1]));
  g.add(finPart(dorsal.map(([x, z]) => [x, -z * 0.94]), cx, [0.036, 0.1, 0.1]));
  const on = (x, z, lift = 0.001) => [cx + x, flank(cx + x, z) + lift, z];
  g.add(part(ribbon([on(-0.036, 0.012), on(-0.018, 0.024, 0.003), on(0.004, 0.034)], { w: (t) => lerp(0.012, 0.02, t), h: 0.003, shape: 'flat', seg: 3, color: fin, taper: 0.5 }), null, kind));
  // gill cover, and the three slashes every steamed fish is scored with
  g.add(part(ribbon([on(-0.058, -0.04), on(-0.045, 0), on(-0.058, 0.04)], { w: 0.005, h: 0.002, seg: 6, color: line, taper: 0.4, shade: 0 }), null, kind));
  const flesh = tone(P.fishFlesh, 0xffffff);
  for (const x of [-0.022, 0.012, 0.044]) {
    g.add(part(ribbon([on(x - 0.008, -0.036), on(x, 0), on(x + 0.01, 0.036)], { w: 0.0095, h: 0.002, shape: 'flat', seg: 5, color: flesh, taper: 0.3, shade: 0.4 }), null, kind));
  }
  // a raw fish has a bright black eye, a steamed one a dull grey one; and a small mouth
  const eye = on(-0.073, -0.012, 0);
  g.add(part(sph(0.013, 9, 5), tone(0xfdfdfd, 0xfbf8f0), kind, { p: eye, s: [1, 0.5, 1] }));
  g.add(part(sph(0.0078, 7, 4), tone(0x15181c, 0x6a655c), 'gloss', { p: [eye[0], eye[1] + 0.0035, eye[2]], s: [1, 0.6, 1] }));
  g.add(part(ribbon([on(-0.097, 0.008), on(-0.088, 0.012, 0.002), on(-0.08, 0.012)], { w: 0.004, h: 0.0015, seg: 3, color: line, taper: 0.4, shade: 0 }), null, kind));
  return { group: g, flank };
}

// Ginger and spring-onion shreds with a few chilli slices, laid across a height field.
function fishTopping(surf, area, tone, seed) {
  const kind = tone.kind('gloss'), g = group([], null, 'fishTopping');
  const gingerCol = tone(S.ginger, darken(S.ginger, 0.08)), onionCol = tone(S.springOnion, darken(S.springOnion, 0.12)), onionPale = tone(lighten(S.springOnion, 0.5), lighten(S.springOnion, 0.35));
  const shred = (len, w, color) => (R) => ribbon([[-len / 2, 0, 0], [-len * 0.1, 0.004, (R() - 0.5) * len * 0.5], [len / 2, 0.001, (R() - 0.5) * len * 0.4]], { w, h: w * 0.6, seg: 5, color: typeof color === 'function' ? color(R) : color, taper: 0.5, shade: 0.3 });
  g.add(strew(shred(0.052, 0.0095, gingerCol), surf, area, { n: 9, seed, lift: 0.002, kind, phase: 0.6, outer: 0.8 }));
  g.add(strew(shred(0.066, 0.008, (R) => (R() < 0.3 ? onionPale : onionCol)), surf, area, { n: 11, seed: seed + 1, lift: 0.005, kind, phase: 2.0, outer: 0.85 }));
  g.add(chilliSlices((x, z) => surf(x, z) + 0.004, area, { n: 4, seed: seed + 2, color: tone(C.chili, darken(C.chili, 0.1)), kind, inner: 0.2, outer: 0.75 }));
  return g;
}

// The plate, the fish and what is on it. topped: with ginger and spring onion.
// overdone: steamed to death.
function steamedFish(g, { topped, cooked, overdone, seed }) {
  const tone = heat({ cooked, ruin: overdone ? [P.fishOverdone, 0.8] : null });
  g.add(fishPlate());
  // juices and soy gather around the fish as it steams; overdone, they dry to a dark stain
  const spread = overdone ? 0.88 : lerp(0.75, 1, cooked);
  if (overdone || cooked > 0.12) {
    const area = splat(1.05, seed, 0.07, 0.138 * spread, 0.102 * spread);
    g.add(pool(area, fishPlateTop, overdone ? P.soyDried : S.lightSoy, overdone ? P.soyDried : mix(S.lightSoy, P.soyThin, 0.6), { kind: tone.kind('gloss'), seed, seg: 28, lift: 0.003 }));
  }
  // the fish fills its plate; overcooked, the flesh shrinks on the bone
  const s = overdone ? 0.94 : 1.1, y0 = fishPlateTop(0, 0) + 0.002;
  const fish = pomfret(tone, { kind: tone.kind(cooked > 0.5 ? 'soft' : 'gloss') });
  g.add(place(fish.group, { p: [0, y0, 0], s }));
  if (topped) {
    const ox = -0.022; // over the thick of the body, clear of the head
    g.add(place(fishTopping((x, z) => fish.flank(x + ox, z), oval(0.072, 0.046), tone, seed + 4), { p: [ox * s, y0, 0], s }));
  }
}

const IN_STEAMER = { fish: true, ginger: true };

// What lies in the steamer basket for a list of ingredient ids. Origin: the centre of the
// basket floor (y = 0); inside radius D.steamerFoodR and under 0.1 high, and it brings
// its own steel plate. cooked 0..1: the fish turns from silver to pearl white and a pool
// of soy gathers; burnt = steamed until dry and grey.
export function steamFood(ingredients, { cooked = 0, burnt = false, seed = 1 } = {}) {
  const list = checked(ingredients, IN_STEAMER, 'steamer');
  const g = group([], null, 'steamFood');
  if (list.includes('fish')) steamedFish(g, { topped: list.includes('ginger'), cooked, overdone: burnt, seed: seed * 131 + 7 });
  else if (list.includes('ginger')) {
    g.add(fishPlate());
    g.add(fishTopping(fishPlateTop, oval(0.072, 0.046), heat({ cooked, ruin: burnt ? [P.fishOverdone, 0.8] : null }), seed * 131 + 11));
  }
  g.userData.ingredients = list;
  return bake(g);
}

export const STATION_FOOD = { wok: wokFood, claypot: claypotFood, steamer: steamFood };

/* ----------------------------------------------------------------- dishes */

// Top surfaces of cookware.plate() and cookware.platter() as height fields, so food and
// leaves follow the slope of the rim instead of cutting through it.
const plateTop = (x, z) => {
  const rho = Math.hypot(x, z);
  return rho < 0.112 ? 0.016 : rho < 0.13 ? lerp(0.016, 0.022, (rho - 0.112) / 0.018) : lerp(0.022, 0.0393, (rho - 0.13) / 0.063);
};
const platterTop = (rx, rz) => (x, z) => {
  const q = Math.hypot(x / rx, z / rz) * 0.2;
  return q < 0.12 ? lerp(0.014, 0.016, q / 0.12) : lerp(0.016, 0.038, (q - 0.12) / 0.07);
};

// 蛋炒饭 egg fried rice: a golden dome turned out of a bowl. flags: { prawn }
function friedrice(flags, seed) {
  const g = group([], null, 'dish-friedrice');
  const area = round(0.118), surf = heapOn(area, 0.082, (x, z) => plateTop(x, z) + 0.002, 0.5);
  g.add(plate(), riceMound(surf, area, { grain: P.friedRiceGrain, pale: lighten(S.friedRice, 0.12), deep: P.friedRiceShade, seed, kind: 'gloss', grains: 150 }));
  const over = (x, z) => surf(x, z) + 0.004;
  g.add(curds({ n: 11, surf: over, area, seed: seed + 2, size: 0.017, colors: [P.omelette, C.eggWhite, P.omelette] }));
  g.add(greens({ n: 13, surf: over, area, seed: seed + 3, color: S.springOnion, len: 0.03, w: 0.014 }));
  const R = rng(seed + 4);
  for (const s of spots(6, area, R, { inner: 0.2, outer: 0.8, phase: 1.0 })) g.add(part(sph(0.0105, 7, 5), P.pea, 'gloss', { p: [s.x, over(s.x, s.z) + 0.004, s.z] }));
  for (const s of spots(6, area, R, { inner: 0.25, outer: 0.82, phase: 3.3 })) {
    const dice = part(box(0.015, 0.012, 0.015), P.carrot, 'gloss');
    dice.rotation.set(R(), R() * 3, R());
    g.add(sit(group([dice]), over, s.x, s.z, { lift: 0.004 }));
  }
  if (flags.prawn) [[0.0, 0.05, 0.3], [-0.052, -0.03, 2.4], [0.054, -0.026, 4.5]].forEach(([x, z, ry]) => g.add(sit(prawnOf(DONE), surf, x, z, { ry, s: 1.3, lift: 0.002 })));
  return g;
}

// 马来风光 kangkung belacan: dark glossy water spinach with red sambal, on an orange oval platter.
function kangkung(flags, seed) {
  const g = group([], null, 'dish-kangkung'), rx = 0.2, rz = 0.152;
  const base = platterTop(rx, rz), area = oval(0.156, 0.114), surf = heapOn(area, 0.07, (x, z) => base(x, z) + 0.004);
  const tone = heat({ coat: [C.sambal, 0.5] });
  g.add(platter({ rx, rz }));
  g.add(pool(splat(1, seed, 0.1, 0.168, 0.124), base, mix(C.sambal, P.sambalDark, 0.3), P.sambalOil, { seed, lift: 0.003 }));
  g.add(kangkungHeap(surf, area, { wilt: 1, tone, seed: seed + 1, leaves: 22, stems: 14 }));
  const R = rng(seed + 5);
  for (const s of spots(5, area, R, { inner: 0.15, outer: 0.62, phase: 0.8 })) g.add(place(dab({ r: lerp(0.018, 0.026, R()), color: mix(C.sambal, P.sambalDark, 0.2 + R() * 0.4), seed: seed + 6 }), { p: [s.x, surf(s.x, s.z) + 0.012, s.z], s: [1.25, 0.7, 1.1] }));
  g.add(chilliSlices((x, z) => surf(x, z) + 0.01, area, { n: 6, seed: seed + 7 }));
  return g;
}

// 咕噜肉 sweet-and-sour pork: glazed golden chunks with pineapple and capsicum, on a white plate.
function gulurou(flags, seed) {
  const g = group([], null, 'dish-gulurou'), R = rng(seed);
  const area = round(0.118), surf = heapOn(area, 0.05, (x, z) => plateTop(x, z) + 0.002);
  const tone = heat({ coat: [S.sweetSour, 0.55] });
  g.add(plate({ rim: null }));
  const sauce = mix(S.sweetSour, P.sauceDeep, 0.45);
  g.add(pool(splat(0.128, seed, 0.1), plateTop, sauce, P.sauceShine, { seed, lift: 0.004 }));
  g.add(part(sheet(shrunk(area, 0.82), (x, z) => surf(x, z) - 0.006, darken(sauce, 0.3), { rings: 2, seg: 14, skirt: 0.01 }), null, 'gloss'));
  const light = tone(P.porkCrown, undefined, 0.5), mid = tone(S.friedPork, undefined, 0.9), dark = tone(P.porkDeep);
  const lay = (n, inner, outer, lift, phase) => {
    for (const s of spots(n, area, R, { inner, outer, phase })) g.add(sit(porkChunk(lerp(0.036, 0.042, R()), light, mid, dark, Math.floor(R() * 999), 'gloss'), surf, s.x, s.z, { ry: s.ry, lift }));
  };
  lay(6, 0.62, 0.7, 0.012, 0.4);
  lay(2, 0.2, 0.22, 0.034, 1.9);
  const top = (x, z) => surf(x, z) + 0.04;
  spots(5, area, R, { inner: 0.4, outer: 0.82, phase: 2.6 }).forEach((s) => g.add(sit(pineappleWedge(S.pineapple, P.pineappleCore, 'gloss'), top, s.x, s.z, { ry: s.ry, lift: R() * 0.006, s: 0.9 })));
  g.add(strew(() => capsicumGeo(S.capsicumGreen, 0.046), top, area, { n: 5, seed: seed + 1, lift: 0.006, kind: 'gloss', phase: 0.9, inner: 0.3, outer: 0.84 }));
  g.add(strew(() => capsicumGeo(S.capsicumRed, 0.044), top, area, { n: 4, seed: seed + 2, lift: 0.006, kind: 'gloss', phase: 4.4, inner: 0.3, outer: 0.84 }));
  return g;
}

// 参巴虾 sambal prawns: whole prawns, shell on, in dark-red sambal with onion rings, on a
// banana leaf.
function sambalprawn(flags, seed) {
  const g = group([], null, 'dish-sambalprawn'), R = rng(seed);
  const tone = heat({ coat: [C.sambal, 0.45] });
  g.add(plate({ rim: C.lanternRed }), bananaLeaf({ w: 0.36, d: 0.2, turn: 0.45, surf: plateTop }));
  const base = (x, z) => plateTop(x, z) + 0.003, area = round(0.118), surf = heapOn(area, 0.012, base);
  const sambal = mix(C.sambal, P.sambalDark, 0.75);
  g.add(pool(splat(0.128, seed, 0.12), base, sambal, C.sambal, { seed, lift: 0.005 }));
  // four whole prawns side by side, heads to the left, as a dai chow plates them
  const rows = [-0.07, -0.024, 0.024, 0.07];
  rows.forEach((z, i) => {
    g.add(sit(glazedPrawnOf(tone, { whole: true }), surf, 0.026 - Math.abs(z) * 0.3 + (i % 2) * 0.01, z, { ry: Math.PI + (R() - 0.5) * 0.24, s: 1.12, lift: 0.004 }));
  });
  // sambal spooned over their backs, and raw onion rings
  const over = (x, z) => surf(x, z) + 0.04;
  [[-0.03, -0.05], [0.04, -0.034], [-0.012, 0.0], [0.05, 0.02], [-0.03, 0.05], [0.03, 0.066]].forEach(([x, z], i) => {
    g.add(place(dab({ r: lerp(0.017, 0.024, R()), color: mix(sambal, C.sambal, R() * 0.35), seed: seed + i }), { p: [x, over(x, z), z], s: [1.3, 0.8, 1] }));
  });
  g.add(chilliSlices(over, area, { n: 4, seed: seed + 4, inner: 0.2, outer: 0.6 }));
  [[0.0, -0.045, 0.3], [0.06, 0.0, -0.2], [-0.02, 0.04, 0.1]].forEach(([x, z, tilt]) => {
    g.add(part(torus(0.024, 0.005, 5, 14), P.onion, 'gloss', { p: [x, over(x, z) + 0.012, z], r: [Math.PI / 2 + tilt, 0, tilt] }));
  });
  return g;
}

// 肉骨茶 bak kut teh, served bubbling in its claypot on a wooden trivet.
function bkt(flags, seed) {
  const g = group([], null, 'dish-bkt');
  const board = 0.018, R = 0.158, h = 0.118, brothY = board + h - 0.022, foodR = 0.134;
  g.add(part(rbox(0.268, board, 0.268, 0.008, 1), C.wood, 'soft', { p: [0, board / 2, 0] }));
  for (const x of [-0.07, 0.07]) g.add(part(box(0.012, 0.002, 0.24), C.woodDark, 'soft', { p: [x, board, 0] })); // the gaps between its slats
  // sandy unglazed body and rim, dark glaze inside
  const pot = lathe([
    [0, 0, P.clayShade], [0.09, 0, P.clayShade], [0.108, 0.008, P.clayShade], [0.142, 0.05, P.clay], [0.153, 0.092, P.clay], [R, h - 0.012, P.clay],
    [R + 0.004, h - 0.004, P.clayLight], [R - 0.003, h, P.clayLight], [R - 0.014, h - 0.003, P.clay],
    [R - 0.014, h - 0.003, P.glaze], [foodR + 0.006, h - 0.03, P.glazeDark], [0, h - 0.03, P.glazeDark],
  ], 36);
  g.add(part(pot, null, 'gloss', { p: [0, board, 0] }));
  for (const side of [-1, 1]) g.add(part(sph(0.026, 10, 6), P.clay, 'soft', { p: [side * (R + 0.008), board + h - 0.032, 0], s: [0.95, 0.42, 1.25] }));
  const food = group([], { p: [0, brothY, 0] });
  const tone = potContents(food, { r: foodR, stock: true, cooked: 1, dry: false, seed });
  // tofu puff and a sprig of coriander
  const puff = rbox(0.046, 0.036, 0.046, 0.013, 1);
  paintFn(puff, (x, y, z) => mix(P.tofuPuff, P.tofuPuffLight, clamp(1.4 - Math.max(Math.abs(x), Math.abs(z)) / 0.016) * clamp(y / 0.018 + 0.4)));
  food.add(part(puff, null, tone.kind('gloss'), { p: [-0.082, 0.01, 0.03], r: [0.15, 0.5, 0.1] }));
  const sprig = group([], { p: [0.02, 0.046, -0.01], r: [0, 0.6, 0] });
  sprig.add(part(ribbon([[-0.045, 0, 0.012], [-0.01, 0.006, 0], [0.03, 0.004, -0.006]], { w: 0.005, h: 0.003, seg: 4, color: P.corianderStem }), null, 'soft'));
  [[0.034, -0.008, 0.02], [0.012, -0.024, 0.017], [0.008, 0.02, 0.017], [-0.02, -0.014, 0.014]].forEach(([x, z, r], i) => {
    sprig.add(part(sheet(splat(r, seed + i, 0.3), () => 0.008, (lx, ly, lz, f) => mix(P.coriander, darken(P.coriander, 0.25), f * f), { rings: 2, seg: 10, skirt: 0.003, cx: x, cz: z }), null, 'soft'));
  });
  food.add(sprig);
  g.add(food);
  return g;
}

// 清蒸鱼 steamed pomfret, exactly as it comes out of the steamer.
function steamfish(flags, seed) {
  const g = group([], null, 'dish-steamfish');
  steamedFish(g, { topped: true, cooked: 1, overdone: false, seed });
  return g;
}

const DISHES = { friedrice, kangkung, gulurou, sambalprawn, bkt, steamfish };
export const DISH_IDS = Object.keys(DISHES);

// A finished dish centred on the origin, sitting on y = 0: inside radius 0.2 and under
// 0.16 high (the claypot: under 0.2). flags are the order modifiers that change how it
// looks (see each dish).
export function dish(id, flags = {}, seed = 7) {
  const build = DISHES[id];
  if (!build) throw new Error('unknown dish: ' + id);
  const g = bake(build(flags, seed));
  g.userData.dish = id; g.userData.flags = flags;
  return g;
}

/* -------------------------------------------------------------------- dev */

// Viewer helpers (dev/viewer.html): each station's food in a plain stand-in for its hardware.
export function _devWok(ingredients, opts) {
  const w = wok(), f = wokFood(ingredients, opts);
  f.position.y = w.userData.foodY;
  return group([w, f], null, 'devWok');
}

export function _devClaypot(ingredients, opts) {
  const R = D.claypotR, h = 0.14, y = h - 0.03;
  const pot = lathe([[0, 0, P.clayShade], [R, 0, P.clayShade], [R, h, P.clay], [R - 0.022, h, P.clayLight], [R - 0.022, h, P.glazeDark], [R - 0.03, y - 0.006, P.glazeDark], [0, y - 0.006, P.glazeDark]], 32);
  const f = claypotFood(ingredients, opts);
  f.position.y = y;
  return group([bake(group([part(pot, null, 'soft')])), f], null, 'devClaypot');
}

export function _devSteamer(ingredients, opts) {
  const R = D.steamerR, h = 0.09, y = 0.012;
  const ring = lathe([[0, 0, C.woodDark], [R, 0, C.bamboo], [R, h, C.bamboo], [R - 0.02, h, C.bamboo], [R - 0.02, y, darken(C.bamboo, 0.25)], [0, y, darken(C.bamboo, 0.25)]], 36);
  const f = steamFood(ingredients, opts);
  f.position.y = y;
  return group([bake(group([part(ring, null, 'soft')])), f], null, 'devSteamer');
}
