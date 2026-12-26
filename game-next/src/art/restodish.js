// Banquet food (stage 4, 酒楼): what is cooking in the four kinds of station, and the
// seven finished dishes.
//   wokFood(list)      what is in the wok: butter prawns or kam heong crab, raw -> fried -> burnt
//   roastFood(list)    what turns on the roaster's spit: a duck, char siew strips, or both
//   steamFood(list)    longevity peach buns in the steamer basket, raw -> steamed -> overdone
//   platterFood(list)  yee sang as it is arranged on the cold platter
//   dish(id, flags)    the finished plate, platter or basket
// Same conventions as daidish.js (the stage-3 counterpart): pieces return UNBAKED meshes or
// groups so that a factory bakes once; what lies on a plate or in a wok is only seen from
// above, so leaves, sauces and shreds are open top surfaces. What turns on the spit is
// seen from every side and is built of closed solids only.
//
// Reading distance: a station is ~80 px wide on a phone and a plated dish ~70 px. Every
// state is one silhouette and two or three colours: a yellow pool, orange curls under a
// gold nest, a red crab in brown sauce, a mahogany bird, red strips, white peaches with
// pink tips, a wheel of five colours.
import { THREE, C, rng, lerp, clamp, TAU, part, group, place, bake, merge, sweep, blob, cyl, sph, rbox, lathe, disc, slab, paintFn, paintGrad, mix, darken, lighten } from './kit.js';
import { plate, wok } from './cookware.js';
import { D } from './dims.js';

// Base colours from the stage-4 colour sheet. The raw-ingredient module starts from
// exactly the same values, so what leaves a tray matches what lands in a station.
const S = {
  butter: 0xf7dc7a, butterMelted: 0xf3c64e, curryLeaf: 0x2f7d32, chilli: 0xd8362b,
  crabRaw: 0x5d6b5a, crabLegRaw: 0x9fb0b5, crabCooked: 0xe8502a, crabMeat: 0xf6ead8, kamheong: 0x8a5a22,
  duckRaw: 0xf0d2b8, duckRoast: 0x9a4a1e, duckMeat: 0xc98a5a,
  porkRaw: 0xd9594f, charSiew: 0xa8321e, charSiewChar: 0x4a1c12, glaze: 0xe2a13a,
  bun: 0xfbeee6, bunBlush: 0xf48fb1, bunLeaf: 0x66bb6a,
  carrot: 0xf28c28, radish: 0xf5f1e6, shredGreen: 0x7cb342, shredRed: 0xc2185b, shredPurple: 0x7b3fa0, shredYellow: 0xf6d04d,
  salmon: 0xf58a6b, salmonStripe: 0xfbd3c1, cracker: 0xf2b53a, plumSauce: 0xc9641e, peanut: 0xd9b77a,
};
// Shades and extras neither the sheet nor the kit palette has.
const P = {
  // stage-1 prawn colours (food.js keeps them private) and the golden shell butter gives them
  prawnFresh: 0xffa58a, prawnFreshDark: 0xf2714f, prawnBelly: 0xffe1cf, prawnBellyCooked: 0xffd49a,
  prawnGold: 0xf87c10, prawnGoldDark: 0xd84808,
  butterShade: 0xf0c243, butterBrown: 0xd08f24, foam: 0xfff6cf,
  floss: 0xffd23c, flossLight: 0xfff0a0, flossDeep: 0xd98a10, flossRaw: 0xfff2b4,
  leafFried: 0x1a4c20, leafLight: 0x4a9a40,
  crabDeep: 0xa82410, crabBright: 0xff6a2a, crabLeg: 0xf2602c, clawTipRaw: 0x272d2a, clawTip: 0x3b1a13, crabMeatRaw: 0xdde2de,
  sauceDeep: 0x3e230a, driedShrimp: 0xe58a4a,
  duckRawShade: 0xdcaa92, duckDeep: 0x4a1e0c, bone: 0xf3ead8, boneRoast: 0xdcc8a4, duckMeatPale: 0xf0d2ae,
  porkFat: 0xf3b9a8, charSiewBright: 0xc63c22, charSiewMeat: 0xf2bda8, charSiewMeatPale: 0xf9d9c8,
  bunRaw: 0xf1e4d8, bunShade: 0xe6d2c4, bunOver: 0x7a6548, blushDeep: 0xe2588a,
  lotus: 0x3d7848, lotusLight: 0x6ba660, lotusDark: 0x2a5837, paperLiner: 0xfffaf0,
  cucumberSkin: 0x3f8f3a, cucumberFlesh: 0xe2f2c6,
  coriander: 0x3fa348, corianderStem: 0x8fd06a,
  // the same bamboo as the stage-3 steamer hardware
  bamboo: 0xe9d49c, bambooLight: 0xf4e6bc, bambooHoop: 0xba8e4c, bambooDark: 0x8b5e2c,
  plumDeep: 0x9a4410, goldRim: 0xeaa41c,
  char: 0x120d0b, ember: 0xff6a14, ash: 0x79736c,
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
// Irregular blobby outline (puddles, leaves): lobes that reach out to r at most.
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

// A heap of height h covering `area`, standing on the height field `base`. cx / cz: where
// the heap is centred.
function heapOn(area, h, base = () => 0, cx = 0, cz = 0) {
  return (x, z) => base(x, z) + h * Math.pow(Math.max(0, 1 - area.norm(x - cx, z - cz) ** 2), 0.7);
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

// A strip following a smooth curve through `points`, top side only: a leaf, a shred of
// carrot, a thread of egg floss, a slice of salmon. w: width (number or fn(t)), h: height
// of the crown, shape: 'round' | 'flat', color: hex or fn(t), t = 0..1 along the strip.
// Tips are narrowed by `taper` and tucked down into what they lie on. shade: how much
// darker the two edges are than the crown: the painted-in shadow that separates one
// strand from the next when a whole plate is 70 px wide.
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

// A patch draped over a height field, top side only: a pool of butter, a heap of shreds,
// a lotus leaf. area: footprint; height(x, z, f) and color(x, y, z, f) get f = 0 at the
// centre .. 1 at the edge. The outline drops by `skirt` so the patch has a visible
// thickness, but never below `min` (a flat platter underneath). cx / cz: where the patch
// is centred.
function sheet(area, height, color, { rings = 4, seg = 18, skirt = 0.008, cx = 0, cz = 0, min = -Infinity } = {}) {
  const pos = [cx, height(cx, cz, 0), cz], frac = [0], idx = [];
  for (let i = 1; i <= rings + 1; i++) {
    const f = Math.min(i, rings) / rings, drop = i > rings ? skirt : 0;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * TAU, rho = area.radius(a) * f;
      const x = cx + Math.cos(a) * rho, z = cz + Math.sin(a) * rho;
      pos.push(x, Math.max(min, height(x, z, f) - drop), z);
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

// Many small things (make(R) returns one painted geometry lying on y = 0 around the
// origin) strewn over a height field, inside an area centred on (cx, cz). Returns one mesh.
function strew(make, surf, area, { n = 8, seed = 1, lift = 0.003, kind = 'soft', phase = 0, inner = 0, outer = 0.85, cx = 0, cz = 0 } = {}) {
  const R = rng(seed), geos = [], m = new THREE.Matrix4(), holder = new THREE.Object3D();
  for (const s of spots(n, area, R, { phase, inner, outer })) {
    sit(holder, surf, cx + s.x, cz + s.z, { ry: s.ry, lift: lift + R() * 0.006 });
    m.compose(holder.position, holder.quaternion, holder.scale);
    geos.push(make(R).applyMatrix4(m));
  }
  return part(merge(geos), null, kind);
}

// Fine threads looping over a heap (egg floss): each wanders from its own spot and later
// ones lie higher. tones: one is picked per thread. Returns one mesh.
function threads(surf, area, { n = 20, w = 0.007, tones = [0xffffff], seed = 1, len = 0.1, curl = 1.1, rise = 0.014, kind = 'soft' } = {}) {
  const R = rng(seed), geos = [], pts = 5, step = len / (pts - 1);
  spots(n, area, R, { outer: 0.8 }).forEach((s, i) => {
    let { x, z } = s, th = s.ry;
    const bend = (R() < 0.5 ? -1 : 1) * curl * lerp(0.5, 1.3, R()), line = [];
    for (let k = 0; k < pts; k++) {
      line.push([x, surf(x, z) + w * 0.3 + rise * (i / Math.max(1, n - 1)), z]);
      th += bend + (R() - 0.5) * 0.7;
      if (area.norm(x + Math.cos(th) * step, z + Math.sin(th) * step) > 1) th = Math.atan2(-z, -x) + (R() - 0.5) * 1.2; // stay on the heap
      x += Math.cos(th) * step; z += Math.sin(th) * step;
    }
    geos.push(ribbon(line, { w, h: w * 0.6, seg: 6, color: tones[Math.floor(R() * tones.length)], shade: 0.4 }));
  });
  return part(merge(geos), null, kind);
}

/* ------------------------------------------------------------------ heat */

// How the fire changes colours. Returns tone(raw, done, take): the colour of something
// that is `raw` uncooked and `done` when cooked. coat: [colour, amount] of the sauce or
// glaze that stains everything (take = how much of it this ingredient picks up). ruin:
// [colour, amount] everything turns to when the station is left too long.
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

// Glowing embers and flakes of ash on something charred. at(R) returns one [x, y, z].
function embers(g, at, n, seed) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const hot = i % 3 !== 2; // two embers to every flake of ash
    const geo = blob(lerp(0.009, 0.015, R()), { squash: 0.7, seed: seed + i, ws: 5, hs: 3 });
    g.add(part(geo, hot ? (R() < 0.4 ? C.flameTip : P.ember) : P.ash, hot ? 'glow' : 'matte', { p: at(R) }));
  }
}

/* ----------------------------------------------------------------- pieces */

// Prawn lying on its side on y = 0. The stage-1 prawn (curled into a C, about 0.085
// across at s = 1) with its colours left open. whole: the entire animal, shell on, only
// gently bent (about 0.15 long at s = 1): head with a spike, two eyes and feelers at one
// end, tail fan at the other.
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
// Fried in butter the shell turns a lacquered golden orange.
const prawnOf = (tone, opts) => prawnPiece(tone(P.prawnFresh, P.prawnGold, 0.3), tone(P.prawnFreshDark, P.prawnGoldDark, 0.3), tone(P.prawnBelly, P.prawnBellyCooked, 0.3), { kind: tone.kind('gloss'), ...opts });

// A flat pool of sauce, butter or juice on a height field: `color` in the middle, `shine`
// where it runs thin at the edge.
function pool(area, surf, color, shine, { kind = 'gloss', seed = 1, seg = 24, lift = 0.004, cx = 0, cz = 0 } = {}) {
  const R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, lump = (x, z) => Math.sin(x * 75 + p1) * Math.cos(z * 68 + p2);
  const deep = darken(color, 0.22);
  return part(sheet(area, (x, z) => surf(x, z) + lift + 0.0025 * lump(x, z), (x, y, z, f) => mix(mix(color, deep, 0.5 + 0.5 * lump(x, z)), shine, Math.pow(f, 5) * 0.75), { rings: 4, seg, skirt: 0.0015, cx, cz }), null, kind);
}

// Small glossy beads (the foam of frying butter) on a height field. Returns one mesh.
function bubbles(n, area, surf, color, seed, { inner = 0.3, outer = 0.88, size = [0.008, 0.016], kind = 'gloss' } = {}) {
  const R = rng(seed), geos = [], hi = lighten(color, 0.6);
  for (const s of spots(n, area, R, { inner, outer, phase: R() * TAU })) {
    const r = lerp(size[0], size[1], R()), b = sph(r, 6, 3), y0 = surf(s.x, s.z) + 0.003;
    b.scale(1, 0.7, 1); b.translate(s.x, y0, s.z);
    geos.push(paintFn(b, (x, y) => mix(color, hi, clamp((y - y0) / (r * 0.7)) ** 3))); // only the crown catches the light
  }
  return part(merge(geos), null, kind);
}

// A dollop of thick sauce lying on y = 0.
const dollop = (r, color, seed, kind = 'gloss') => part(blob(r, { squash: 0.5, amp: 0.22, seed, ws: 8, hs: 5 }), color, kind);

// One curry leaf lying along x: small and pointed, paler at the stalk end.
function curryLeafGeo(len, curl, dark, light) {
  return ribbon([[-len / 2, 0, 0], [0, 0.005, curl], [len / 2, 0, -curl * 0.3]], { w: (t) => 0.022 * Math.sin(Math.PI * clamp(t * 0.9 + 0.05)) ** 0.6, h: 0.004, shape: 'flat', seg: 4, color: (t) => mix(light, dark, clamp(t * 2)), taper: 0.25, shade: 0.36 });
}
// One bird's-eye chilli lying along x: a short red pod with its green stalk at -x.
function chilliGeo(len, color, stalk) {
  return ribbon([[-len / 2, 0, 0], [0, 0.002, len * 0.1], [len / 2, 0, 0]], { w: (t) => lerp(0.015, 0.005, t), h: 0.007, seg: 4, color: (t) => (t < 0.14 ? stalk : color), taper: 0.5 });
}
// Curry leaves and bird's-eye chillies strewn over a height field.
function aromatics(g, surf, area, tone, seed, { leaves = 11, chillies = 5 } = {}) {
  const kind = tone.kind('gloss'), dark = tone(S.curryLeaf, P.leafFried, 0.2), light = tone(P.leafLight, S.curryLeaf, 0.2);
  const red = tone(S.chilli, darken(S.chilli, 0.08), 0.2);
  g.add(strew((R) => curryLeafGeo(lerp(0.044, 0.056, R()), (R() - 0.5) * 0.024, dark, light), surf, area, { n: leaves, seed, lift: 0.004, kind, phase: 0.2, outer: 0.86 }));
  g.add(strew((R) => chilliGeo(lerp(0.04, 0.05, R()), red, dark), surf, area, { n: chillies, seed: seed + 1, lift: 0.008, kind, phase: 3.1, inner: 0.25, outer: 0.72 }));
}

// A nest of golden egg floss on the height field `surf`: a fluffy yellow mass with
// lighter and darker threads over it. amount 0..1: how much of it there is.
function flossNest(g, surf, area, tone, amount, seed) {
  const kind = tone.kind('soft'), R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, lump = (x, z) => Math.sin(x * 120 + p1) * Math.cos(z * 105 + p2);
  const mid = tone(P.flossRaw, P.floss, 0.3), light = tone(lighten(P.flossRaw, 0.4), P.flossLight, 0.3), deep = tone(P.flossRaw, P.flossDeep, 0.3);
  g.add(part(sheet(shrunk(area, 0.9), (x, z) => surf(x, z) - 0.004 + 0.004 * lump(x, z), (x, y, z, f) => mix(mix(mid, light, clamp(lump(x, z))), deep, clamp(f * f * 0.8 + clamp(-lump(x, z)) * 0.3)), { rings: 4, seg: 18, skirt: 0.01 }), null, kind));
  g.add(threads(surf, area, { n: Math.round(lerp(12, 34, amount)), tones: [light, light, mid, deep], seed, len: 0.11, kind }));
}

/* ------------------------------------------------------------------- crab */

// The colours of a crab at a given heat: olive-grey shell and blue-grey legs turn
// orange-red, the flesh turns from glassy to white.
const crabTones = (tone) => ({
  shell: tone(S.crabRaw, S.crabCooked, 0.3), shellDark: tone(darken(S.crabRaw, 0.3), P.crabDeep, 0.45), shellLight: tone(lighten(S.crabRaw, 0.22), P.crabBright, 0.15),
  leg: tone(S.crabLegRaw, P.crabLeg, 0.25), tip: tone(P.clawTipRaw, P.clawTip, 0.3), meat: tone(P.crabMeatRaw, S.crabMeat, 0.35), kind: tone.kind('gloss'),
});

// The top shell lying on y = 0: a wide dome with a toothed front edge (+z) and two eyes
// (about 0.16 x 0.11 at s = 1).
function carapace(t) {
  const rx = 0.08, rz = 0.056, h = 0.034, geo = sph(1, 16, 8), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const teeth = z > 0 ? 1 + 0.05 * Math.cos(Math.atan2(z, x) * 16) * (1 - Math.abs(y)) : 1;
    const back = 1 - 0.2 * Math.max(0, -z); // narrower toward the back
    pos.setXYZ(i, x * rx * teeth * back, (y > 0 ? y * h : y * h * 0.2) + h * 0.2, z * rz * teeth);
  }
  geo.computeVertexNormals();
  paintFn(geo, (x, y, z) => {
    const f = Math.hypot(x / rx, z / rz), mottle = 0.5 + 0.5 * Math.sin(x * 80 + 1) * Math.cos(z * 70);
    return y < h * 0.2 ? t.shellDark : mix(mix(t.shell, t.shellDark, mottle * 0.5 * (1 - f)), t.shellLight, Math.pow(f, 3) * 0.7);
  });
  const g = group([part(geo, null, t.kind)], null, 'carapace');
  for (const side of [-1, 1]) g.add(part(sph(0.0075, 6, 4), P.char, 'gloss', { p: [side * 0.022, h * 0.42, rz * 0.96] }));
  return g;
}

// A claw lying on y = 0, pincer toward +x (about 0.17 long at s = 1): fat palm, two
// dark-tipped fingers, a forearm behind.
function crabClaw(t) {
  const g = group([], null, 'claw'), palm = sph(1, 10, 6);
  palm.scale(0.046, 0.025, 0.034);
  paintFn(palm, (x, y, z) => mix(t.shellDark, mix(t.shell, t.shellLight, clamp(y / 0.025)), clamp(y / 0.025 + 0.75)));
  g.add(part(palm, null, t.kind, { p: [0, 0.025, 0] }));
  for (const side of [-1, 1]) {
    const girth = (u) => lerp(0.0165, 0.005, u);
    const finger = sweep([[0.026, 0.025, side * 0.015], [0.064, 0.024, side * 0.027], [0.096, 0.021, side * 0.008]], { rx: girth, ry: (u) => girth(u) * 0.85, radial: 6, tubular: 6 });
    g.add(part(paintFn(finger, (x) => (x > 0.07 ? t.tip : t.shellLight)), null, t.kind));
  }
  g.add(part(sph(1, 8, 5), t.shell, t.kind, { p: [-0.054, 0.019, 0.014], r: [0, 0.55, 0], s: [0.03, 0.018, 0.021] }));
  return g;
}

// One walking leg lying on y = 0: two joints bent at an elbow, darker toward the tip.
function crabLeg(t, bend = 1) {
  const geo = sweep([[-0.045, 0.011, 0], [-0.004, 0.014, 0.024 * bend], [0.046, 0.008, 0.004 * bend]], { rx: (u) => lerp(0.0125, 0.0045, u), ry: (u) => lerp(0.0105, 0.0045, u), radial: 5, tubular: 6 });
  return part(paintFn(geo, (x) => mix(t.leg, t.shell, clamp((x + 0.01) / 0.05))), null, t.kind);
}

// Half of the body lying on y = 0: round shell on the -x side, the cut on the +x side
// shows the meat; two leg stubs stick out of the shell.
function crabBody(t, seed) {
  const r = 0.043, sq = 0.62, cut = r * 0.18, geo = blob(r, { squash: sq, amp: 0.1, seed, ws: 12, hs: 7 }), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getX(i) > cut) pos.setX(i, cut);
  geo.computeVertexNormals();
  paintFn(geo, (x, y, z) => (x > cut - 1e-4 ? (Math.hypot(y / sq, z) > r * 0.82 ? t.shellLight : t.meat) : mix(t.shell, t.shellDark, clamp(-y / (r * sq)) * 0.6)));
  const g = group([part(geo, null, t.kind, { p: [0, r * sq, 0] })], null, 'crabBody');
  for (const side of [-1, 1]) g.add(part(cyl(0.0085, 0.007, 0.03, 6), t.leg, t.kind, { p: [-0.03, 0.016, side * 0.028], r: [side * 0.9, 0, Math.PI / 2 - 0.2] }));
  return g;
}

// A chopped crab set out on the height field `surf`. layout: one row per piece,
// [piece, x, z, ry, lift, s], piece = 'body' | 'leg' | 'claw' | 'shell'; k scales the
// positions to the vessel.
function crabPieces(g, surf, t, layout, k = 1) {
  const make = { body: (i) => crabBody(t, 3 + i), leg: (i) => group([crabLeg(t, i % 2 ? 1 : -1)]), claw: () => crabClaw(t), shell: () => carapace(t) };
  layout.forEach(([piece, x, z, ry, lift = 0, s = 1], i) => g.add(sit(make[piece](i), surf, x * k, z * k, { ry, lift, s: s * k })));
}

/* --------------------------------------------------------------- wok food */

// Inside of cookware.wok() as a height field around the food origin (wok.userData.foodY),
// a few millimetres proud of the iron so nothing z-fights with it (as in food.js).
const WOK_K = D.wokR / 0.36, WOK_D = D.wokDepth / 0.15;
const wokFloor = (x, z) => (1.1 * (x * x + z * z) / (WOK_K * WOK_K) - 0.012) * WOK_D;

// The crab as it lies in the wok: body halves in the middle, legs at the sides, the two
// claws toward the cook and the shell propped up at the back.
const CRAB_IN_WOK = [
  ['leg', -0.135, -0.04, 2.6, 0, 1.1], ['leg', 0.135, -0.035, 0.5, 0, 1.1], ['leg', -0.085, 0.125, 4.1, 0, 1.1], ['leg', 0.03, 0.142, 5.0, 0, 1.1],
  ['body', -0.055, 0.022, -1.1, 0, 1.05], ['body', 0.058, 0.03, -2.0, 0, 1.05],
  ['claw', -0.092, 0.072, 3.75, 0.004, 1.02], ['claw', 0.104, 0.068, -0.7, 0.004, 1.02],
  ['shell', 0.0, -0.068, 0, 0.022, 1.05],
];

// One builder per ingredient. c = { g, floor, surf, area, heap, tone, cooked, seed, has, alone, floss }
// floor is the bare wok; surf the top of whatever is piled in it (the floss nest, the
// crab); area the footprint of all the food and heap the footprint of that pile.
const IN_WOK = {
  butter(c) {
    const kind = c.tone.kind('gloss'), r = c.area.radius(0);
    // alone it is a block that slumps into a pool; anything fried in it finds it melted
    const melt = c.alone ? clamp(c.cooked * 1.4) : 1;
    const col = c.tone(mix(S.butter, S.butterMelted, melt), mix(S.butterMelted, P.butterBrown, 0.12), 0.5);
    c.g.add(pool(splat(lerp(0.12, r * 0.96, melt), c.seed, 0.1), c.floor, col, c.tone(lighten(S.butter, 0.35), P.butterBrown, 0.5), { kind, seed: c.seed }));
    if (melt < 0.92) {
      const s = lerp(1, 0.45, melt), h = 0.06 * lerp(1, 0.45, melt);
      const pat = paintGrad(rbox(0.15 * s, h, 0.1 * s, 0.012, 2), c.tone(P.butterShade), c.tone(lighten(S.butter, 0.15)), 'y', 0.6);
      c.g.add(part(pat, null, c.tone.kind('soft'), { p: [0.004, c.floor(0, 0) + h * 0.42, 0.006], r: [0, 0.5, 0] }));
    }
    const froth = Math.round(lerp(c.alone ? 0 : 6, 16, c.cooked));
    if (froth) c.g.add(bubbles(froth, round(r * 0.94), c.floor, c.tone(P.foam, P.foam, 0.3), c.seed + 3, { kind }));
    if (c.floss > 0.12) flossNest(c.g, c.surf, c.heap, c.tone, c.floss, c.seed + 5);
  },
  prawn(c) {
    const R = rng(c.seed), rho = c.area.radius(0) * 0.54;
    for (let i = 0; i < 4; i++) {
      const a = 0.5 + i * (TAU / 4) + (R() - 0.5) * 0.3;
      c.g.add(sit(prawnOf(c.tone), c.floor, Math.cos(a) * rho, Math.sin(a) * rho, { ry: -a + 2.4 + (R() - 0.5) * 0.5, s: 1.55, lift: 0.002 }));
    }
  },
  curryleaf(c) {
    aromatics(c.g, (x, z) => c.surf(x, z) + 0.008, round(c.area.radius(0) * 0.8), c.tone, c.seed);
  },
  crab(c) {
    crabPieces(c.g, c.floor, crabTones(c.tone), CRAB_IN_WOK, 1.1); // as large as D.wokFoodR allows, sauce or not
  },
  kamheong(c) {
    const R = rng(c.seed), kind = c.tone.kind('gloss'), r = c.area.radius(0);
    // darker than the sheet's brown where it lies in a pool: a puddle faces the lamps and reads two shades lighter
    const col = c.tone(mix(S.kamheong, P.sauceDeep, 0.5), mix(S.kamheong, P.sauceDeep, 0.9), 0), shine = c.tone(S.kamheong, mix(S.kamheong, P.sauceDeep, 0.3), 0);
    // poured in thick, it fries out to the edge of the food and glazes every piece (heat.coat)
    c.g.add(pool(splat(r * lerp(0.62, 0.94, c.cooked), c.seed, 0.1), c.floor, col, shine, { kind, seed: c.seed, lift: 0.005 }));
    spots(6, c.heap, R, { inner: 0.2, outer: 0.78, phase: 1.3 }).forEach((s, i) => {
      const size = lerp(0.03, 0.019, c.cooked) * lerp(0.8, 1.1, R());
      c.g.add(place(dollop(size, mix(c.tone(S.kamheong, S.kamheong, 0), col, R() * 0.6), c.seed + i, kind), { p: [s.x, c.surf(s.x, s.z) + 0.018, s.z], s: [1.3, 0.75, 1.1] }));
    });
    // what makes it kam heong: curry leaves, chilli and dried shrimp fried into the sauce
    const top = (x, z) => c.surf(x, z) + 0.016;
    aromatics(c.g, top, c.heap, c.tone, c.seed + 2, { leaves: 8, chillies: 5 });
    c.g.add(strew(() => paintFn(sph(0.0075, 5, 3), () => c.tone(P.driedShrimp)), top, c.heap, { n: 8, seed: c.seed + 4, lift: 0.002, kind, phase: 5.0, inner: 0.2 }));
  },
};
const WOK_SEED = { butter: 31, prawn: 11, curryleaf: 47, crab: 61, kamheong: 79 };

// What is in the wok for a list of ingredient ids (in the order they went in).
// Origin: the wok's inner bottom centre (put it at wok.userData.foodY); stays inside
// radius D.wokFoodR and follows the bowl. cooked 0..1 goes from raw to fried;
// burnt = charred, with embers.
export function wokFood(ingredients, { cooked = 0, burnt = false, seed = 1 } = {}) {
  const list = checked(ingredients, IN_WOK, 'wok');
  const g = group([], null, 'wokFood');
  const has = (id) => list.includes(id);
  const tone = heat({ cooked, coat: has('kamheong') ? [S.kamheong, lerp(0.1, 0.26, cooked)] : null, ruin: burnt ? CHARRED : null });
  // the food spreads up the sides of the wok as more goes in; a crab fills it from the start
  const r = Math.min(D.wokFoodR, (has('crab') ? 0.2 : 0.18) + 0.018 * list.length);
  const area = round(r);
  // frying prawns in butter spins the egg floss; the curry leaves go in when there is most of it
  const floss = has('butter') && has('prawn') ? cooked * (has('curryleaf') ? 1 : 0.62) : 0;
  const pile = has('crab') ? [round(r * 0.82), 0.05] : floss > 0.12 ? [round(lerp(0.075, 0.118, floss)), lerp(0.02, 0.06, floss)] : null;
  const heap = pile ? pile[0] : area, surf = pile ? heapOn(heap, pile[1], wokFloor) : wokFloor;
  for (const id of list) IN_WOK[id]({ g, floor: wokFloor, surf, area, heap, tone, cooked, seed: seed * 131 + WOK_SEED[id], has, alone: list.length === 1, floss });
  if (burnt && list.length) {
    const spot = round(r * 0.75);
    embers(g, (R) => { const a = R() * TAU, rho = spot.radius(a) * Math.sqrt(R()); return [Math.cos(a) * rho, surf(Math.cos(a) * rho, Math.sin(a) * rho) + 0.03, Math.sin(a) * rho]; }, 8, seed + 7);
  }
  g.userData.ingredients = list;
  return bake(g);
}

/* ---------------------------------------------------------------- roaster */

// The colours of a duck at a given heat: pale plucked skin roasts to mahogany, amber on
// the breast. streak: the colour of the brush strokes when it is glazed (null = no glaze).
const duckTones = (tone, glazed) => ({
  skin: tone(S.duckRaw, mix(S.duckRoast, P.duckDeep, 0.45)), hi: tone(lighten(S.duckRaw, 0.35), mix(S.duckRoast, P.duckDeep, 0.12)), deep: tone(P.duckRawShade, P.duckDeep),
  bone: tone(P.bone, P.boneRoast, 0.4), streak: glazed ? tone(lighten(S.glaze, 0.3), mix(S.duckRoast, S.glaze, 0.4), 0) : null,
});

// A whole plucked duck threaded on the spit: the spit is the x axis, neck at -x, tail at
// +x, breast up (+y) with the drumsticks raised, a wing at each side. L: half the length
// of the body, R: its radius. It reaches from x = -1.2 L to +1.08 L and stays within
// 1.15 R of the axis. A closed solid, because it turns.
function spitDuck(L, R, c, kind) {
  const g = group([], null, 'duck'), body = sph(1, 16, 10);
  body.rotateZ(Math.PI / 2); // poles onto the x axis
  const pos = body.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), y = pos.getY(i);
    const fat = 1 + 0.16 * u; // heavier at the tail end, where the thighs are
    const lift = y > 0 ? 1 + 0.12 * (1 - u * u) : 0.86; // full breast, flatter back
    pos.setXYZ(i, Math.sign(u) * Math.pow(Math.abs(u), 0.78) * L, y * R * fat * lift, pos.getZ(i) * R * fat);
  }
  body.computeVertexNormals();
  // amber on the crown of the breast, darker toward both ends and underneath
  const skin = (x, y, z) => {
    const col = mix(mix(c.skin, c.hi, clamp(y / R) * 0.6), c.deep, clamp(Math.abs(x) / L) ** 4 * 0.6 + clamp(-y / R) * 0.25);
    return c.streak == null ? col : mix(col, c.streak, 0.35 * Math.max(0, Math.sin(x * 85 + z * 30)) ** 2);
  };
  g.add(part(paintFn(body, skin), null, kind));
  for (const side of [-1, 1]) {
    // drumstick: a fat thigh on the flank, the shank rising to a bone knob above the tail
    const pts = [[0.2 * L, 0.2 * R, side * 0.66 * R], [0.62 * L, 0.5 * R, side * 0.62 * R], [0.98 * L, 0.74 * R, side * 0.44 * R]];
    const girth = (t) => R * lerp(0.42, 0.13, Math.pow(t, 0.7));
    const leg = sweep(pts, { rx: girth, ry: girth, radial: 8, tubular: 6 });
    g.add(part(paintFn(leg, (x, y, z) => mix(skin(x, y, z), c.deep, clamp((x / L - 0.45) * 1.5))), null, kind));
    g.add(part(sph(R * 0.17, 7, 5), c.bone, kind, { p: pts[2] }));
    // wing folded against the shoulder
    const wing = sph(1, 9, 6), wp = wing.attributes.position;
    for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), k = 1 - 0.35 * x; wp.setXYZ(i, x * 0.4 * L, wp.getY(i) * 0.32 * R * k, wp.getZ(i) * 0.17 * R * k); }
    wing.computeVertexNormals();
    g.add(part(wing, mix(c.skin, c.deep, 0.3), kind, { p: [-0.3 * L, 0.1 * R, side * 0.9 * R], r: [side * 0.3, side * 0.12, -0.14] }));
  }
  g.add(part(sph(1, 8, 6), mix(c.skin, c.deep, 0.5), kind, { p: [-0.99 * L, 0.04 * R, 0], s: [0.2 * L, 0.3 * R, 0.3 * R] })); // neck stump
  g.add(part(sph(R * 0.15, 7, 5), mix(c.skin, c.deep, 0.5), kind, { p: [L, 0.14 * R, 0] })); // tail
  return g;
}

// The colours of a strip of char siew at a given heat: red-pink marinade roasts deep red
// with charred edges; the glaze leaves amber streaks where the fat was.
const porkTones = (tone, glazed) => ({
  meat: tone(S.porkRaw, mix(S.charSiew, S.charSiewChar, 0.12), 0.45), fat: tone(P.porkFat, glazed ? mix(P.charSiewBright, S.glaze, 0.55) : P.charSiewBright, 0.6),
  char: tone(darken(S.porkRaw, 0.2), S.charSiewChar, 0.3),
});

// One strip of pork threaded on the spit, lying along x around the origin: a closed
// knobbly slab len long, at most w across (z) and h thick, dark along its edges, at its
// ends and in patches.
function spitStrip(len, w, h, c, kind, seed) {
  const around = 10, geo = sph(1, around, 18), R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU;
  geo.rotateZ(Math.PI / 2); // poles onto the x axis
  const pos = geo.attributes.position, cols = [];
  const sq = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.6); // a slab with soft edges, not a sausage
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), rho = Math.hypot(y, z), cy = rho > 1e-6 ? y / rho : 0, cz = rho > 1e-6 ? z / rho : 0;
    // three or four meaty bulges along its length, never wider than w
    const wide = 0.8 + 0.14 * Math.sin(u * 5.2 + p1) + 0.06 * Math.sin(u * 11 + p2), thick = 0.84 + 0.16 * Math.sin(u * 6.3 + p3);
    pos.setXYZ(i, Math.sign(u) * Math.pow(Math.abs(u), 0.62) * len / 2, sq(cy) * rho * (h / 2) * thick, sq(cz) * rho * (w / 2) * wide);
    // charred shoulders, ends and blotches; streaks of fat across the top
    const edge = clamp((Math.abs(cz) - 0.4) / 0.3), end = clamp((Math.abs(u) - 0.78) / 0.18), blotch = clamp(Math.sin(u * 10 + p1) * Math.cos(cz * 2.2 + p3) * 2.2 - 0.7);
    const streak = Math.max(0, Math.sin(u * 15 + cz * 2.5 + p2)) ** 2;
    cols.push(mix(mix(c.meat, c.fat, streak * 0.75), c.char, clamp(Math.max(edge, end, blotch))));
  }
  geo.computeVertexNormals();
  return part(paintFn(geo, (x, y, z, i) => cols[i]), null, kind);
}

const ON_SPIT = { duck: true, porkstrip: true, glaze: true };

// What is on the roaster's spit for a list of ingredient ids. Origin: the centre of the
// spit's axis, which is the x axis; everything stays within D.roastR of it and between
// x = -D.roastHalfL and +D.roastHalfL. The spit itself is the hardware's. The game turns
// this about x: angle 0 (as built) shows the duck breast up and the strips side by side.
// cooked 0..1: pale duck to mahogany, red-pink pork to deep red with charred edges;
// 'glaze' in the list brushes everything glossy amber. burnt = black, with embers.
export function roastFood(ingredients, { cooked = 0, burnt = false, seed = 1 } = {}) {
  const list = checked(ingredients, ON_SPIT, 'roaster');
  const g = group([], null, 'roastFood');
  const duck = list.includes('duck'), pork = list.includes('porkstrip'), glazed = list.includes('glaze');
  // skin and marinade colour early: half-way through the roast already looks half done
  const tone = heat({ cooked: Math.pow(clamp(cooked), 0.7), coat: glazed ? [S.glaze, lerp(0.6, 0.04, cooked)] : null, ruin: burnt ? CHARRED : null });
  const kind = tone.kind(glazed ? 'gloss' : 'soft'), H = D.roastHalfL, hot = [];
  if (duck) {
    // alone it fills the spit; sharing it, a smaller bird keeps to the left half
    const [L, R, x0] = pork ? [0.077, 0.062, -0.085] : [0.148, 0.078, 0.007];
    g.add(place(spitDuck(L, R, duckTones(tone, glazed), kind), { p: [x0, 0, 0] }));
    hot.push((Rn) => { const a = Rn() * TAU; return [x0 + (Rn() - 0.5) * L * 1.1, Math.sin(a) * R * 0.92, Math.cos(a) * R * 0.92]; });
  }
  if (pork) {
    // a raft of strips: the spit runs through the middle one
    const c = porkTones(tone, glazed);
    const rows = duck ? [[0.096, 0.158, -0.037, 0.004, -0.1], [0.09, 0.166, 0.037, -0.002, 0.1]]
      : [[-0.012, 0.31, -0.058, -0.008, -0.16], [0.006, 0.345, 0, 0.012, 0.03], [0.012, 0.29, 0.058, -0.008, 0.16]];
    rows.forEach(([x, len, z, y, roll], i) => g.add(place(spitStrip(len, duck ? 0.076 : 0.068, 0.042, c, kind, seed * 17 + i * 5), { p: [x, y, z], r: [roll, 0, 0] })));
    const [xa, xb, zr] = duck ? [0.03, 0.155, 0.058] : [-0.15, 0.15, 0.07];
    hot.push((Rn) => { const a = Rn() * TAU; return [lerp(xa, xb, Rn()), Math.sin(a) * 0.026, Math.cos(a) * zr]; });
  }
  if (burnt) hot.forEach((at, i) => embers(g, at, hot.length > 1 ? 6 : 9, seed + 7 + i));
  g.userData.ingredients = list;
  g.userData.halfL = H;
  return bake(g);
}

/* ---------------------------------------------------------------- steamer */

// A longevity peach bun standing on y = 0: a plump pointed peach, r wide and h tall, its
// tip sprayed pink, a crease down the front (+z) and two green leaves at its base.
// c: colours from bunTones(). wrinkle: 0 = smooth, 1 = steamed to death.
function peachBun(r, h, c, kind, { wrinkle = 0, seed = 1 } = {}) {
  const prof = [[0, 0], [0.62, 0], [0.9, 0.08], [1, 0.26], [0.97, 0.42], [0.83, 0.6], [0.56, 0.76], [0.24, 0.9], [0.08, 0.97], [0, 1]].map(([a, b]) => [a * r, b * h]);
  const geo = lathe(prof, 14), pos = geo.attributes.position, R = rng(seed), p1 = R() * TAU, p2 = R() * TAU;
  const front = (x, z) => Math.exp(-((Math.atan2(z, x) - Math.PI / 2) ** 2) / 0.06); // 1 on the crease
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = y / h;
    const groove = 1 - 0.09 * front(x, z) * clamp(k * 3) * clamp((1 - k) * 4);
    const pucker = 1 + wrinkle * 0.1 * Math.sin(Math.atan2(z, x) * 7 + p1) * Math.sin(k * 9 + p2) * clamp(k * 4);
    pos.setXYZ(i, x * groove * pucker + 0.1 * r * k * k, y, z * groove * pucker - 0.06 * r * k * k); // the tip leans a little
  }
  geo.computeVertexNormals();
  paintFn(geo, (x, y, z) => {
    const k = y / h, blush = clamp((k - 0.56) / 0.36) ** 1.2; // only the tip is sprayed: seen from above the bun must stay white
    return mix(mix(mix(c.shade, c.dough, clamp(k * 5)), c.blush, Math.max(blush, front(x, z) * clamp(k * 2.5) * 0.5)), c.blushDeep, clamp((k - 0.8) * 4) * 0.6);
  });
  const g = group([part(geo, null, kind)], null, 'peachBun');
  for (const side of [-1, 1]) {
    // a leaf pressed against the lower front of the bun, the pair spread in a V
    const leaf = sph(1, 7, 4), lp = leaf.attributes.position;
    for (let i = 0; i < lp.count; i++) { const y = lp.getY(i), k = 1 - 0.55 * Math.max(0, y); lp.setXYZ(i, lp.getX(i) * 0.3 * r * k, y * 0.5 * r, lp.getZ(i) * 0.09 * r); }
    leaf.computeVertexNormals();
    const az = side * 0.62, m = part(paintFn(leaf, (x, y) => mix(c.leaf, c.leafDark, clamp(0.5 - y / r))), null, kind);
    m.rotation.order = 'YXZ'; // spread in its own plane, lean back with the wall, then swing round the bun
    g.add(place(m, { p: [Math.sin(az) * r * 0.95, 0.3 * h, Math.cos(az) * r * 0.95], r: [-0.3, az, -side * 0.5] }));
  }
  return g;
}

// The colours of a peach bun at a given heat. overdone: steamed until grey-brown and dull,
// plainly ruined beside a fresh one (the pink blush goes with it).
const bunTones = (cooked, overdone) => {
  const tone = heat({ cooked, ruin: overdone ? [P.bunOver, 0.88] : null });
  return {
    dough: tone(P.bunRaw, S.bun), shade: tone(P.bunShade, darken(S.bun, 0.1)), blush: tone(lighten(S.bunBlush, 0.3), S.bunBlush), blushDeep: tone(S.bunBlush, P.blushDeep),
    leaf: tone(lighten(S.bunLeaf, 0.15), S.bunLeaf), leafDark: tone(S.bunLeaf, darken(S.bunLeaf, 0.2)),
    kind: tone.kind(cooked > 0.5 ? 'soft' : 'matte'),
  };
};

// A lotus leaf lying on y = 0: round with a wavy edge and pale veins from the middle.
function lotusLeaf(r, tone, seed) {
  const area = splat(r, seed, 0.03), vein = tone(P.lotusLight), mid = tone(P.lotus), edge = tone(P.lotusDark);
  const colour = (x, y, z, f) => mix(mix(mid, edge, f * f), vein, Math.pow(Math.abs(Math.cos(Math.atan2(z, x) * 5.5)), 10) * 0.6 * clamp(f * 3));
  // the rim ripples upward only: nothing may dip through the basket floor
  return part(sheet(area, (x, z, f) => 0.003 + 0.004 * f * f * (1 + Math.sin(Math.atan2(z, x) * 9)), colour, { rings: 3, seg: 36, skirt: 0.002 }), null, tone.kind('soft'));
}

const IN_STEAMER = { buns: true };

// What lies in the steamer basket for a list of ingredient ids. Origin: the centre of the
// basket floor (y = 0); inside radius D.steamerFoodR and under 0.1 high, and it brings
// its own lotus leaf. cooked 0..1: the buns swell from small and matte to plump and
// satin; burnt = steamed until shrunken, wrinkled and dull.
export function steamFood(ingredients, { cooked = 0, burnt = false, seed = 1 } = {}) {
  const list = checked(ingredients, IN_STEAMER, 'steamer');
  const g = group([], null, 'steamFood');
  if (list.includes('buns')) {
    const c = bunTones(cooked, burnt), R = rng(seed * 131 + 5);
    g.add(lotusLeaf(D.steamerFoodR - 0.004, heat({ cooked, ruin: burnt ? [P.bunOver, 0.6] : null }), seed));
    const puff = burnt ? 0.76 : lerp(0.8, 1, cooked), r = 0.059 * puff, h = 0.086 * (burnt ? 0.68 : lerp(0.78, 1, cooked));
    // four in a ring and one in the middle
    const ring = 0.122;
    [[0, 0], ...[0, 1, 2, 3].map((i) => [Math.cos(0.785 + i * TAU / 4) * ring, Math.sin(0.785 + i * TAU / 4) * ring])].forEach(([x, z], i) => {
      g.add(place(peachBun(r, h, c, c.kind, { wrinkle: burnt ? 1 : 0, seed: seed + i }), { p: [x, 0.004, z], r: [0, (R() - 0.5) * 0.9, 0] }));
    });
  }
  g.userData.ingredients = list;
  return bake(g);
}

/* ---------------------------------------------------------------- platter */

// The five vegetables of yee sang in the order they lie round the platter: every wedge
// sits between two that contrast with it.
const WEDGES = [S.carrot, S.radish, S.shredRed, S.shredGreen, S.shredPurple];
const WEDGE_R = 0.12; // how far from the middle the wedges are centred

// The footprint of one wedge heap, pointing outward at angle `turn`: wider at the rim.
function wedge(turn) {
  const ru = 0.064, base = (b) => { const c = Math.cos(b), s = Math.sin(b); return 1 / Math.hypot(c / ru, s / (0.084 * (1 + 0.22 * c))); };
  return { radius: (a) => base(a - turn), norm: (x, z) => Math.hypot(x, z) / base(Math.atan2(z, x) - turn) };
}

// A heap of fine shreds on the height field `surf`, inside an area centred on (cx, cz).
function shredHeap(g, surf, area, color, cx, cz, seed, n) {
  const lo = darken(color, 0.3), hi = lighten(color, 0.25);
  g.add(part(sheet(shrunk(area, 0.9), (x, z) => surf(x, z) - 0.004, (x, y, z, f) => mix(darken(color, 0.12), lo, f * f), { rings: 3, seg: 14, skirt: 0.012, cx, cz, min: 0.0005 }), null, 'soft'));
  const shred = (R) => { const len = lerp(0.05, 0.078, R()); return ribbon([[-len / 2, 0, 0], [0, 0.006, (R() - 0.5) * 0.03], [len / 2, 0, 0]], { w: 0.0085, h: 0.005, seg: 3, color: mix(R() < 0.3 ? hi : color, lo, R() * 0.25), taper: 0.5, shade: 0.32 }); };
  g.add(strew(shred, surf, area, { n, seed, lift: 0.006, kind: 'soft', outer: 0.8, cx, cz }));
}

// One golden cracker (a puffed little pillow) centred on the origin.
function crackerGeo(size) {
  const geo = sph(1, 6, 4), pos = geo.attributes.position, sq = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.6);
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, sq(pos.getX(i)) * size / 2, pos.getY(i) * size * 0.26, sq(pos.getZ(i)) * size / 2);
  geo.computeVertexNormals();
  return paintFn(geo, (x, y) => mix(darken(S.cracker, 0.18), lighten(S.cracker, 0.3), clamp(y / (size * 0.26) * 0.6 + 0.5)));
}

// Yee sang on a flat platter around the origin, inside radius D.platterFoodR. veg: the
// five wedges of shreds and the yellow heap in the middle; salmon: slices fanned round
// the middle; crackers: a crown of golden crackers, crushed peanuts and a swirl of plum
// sauce; extra: more crackers, spread wider.
function yeesang(g, { veg, salmon, crackers, extra = false, seed }) {
  const flat = () => 0;
  const heaps = veg ? WEDGES.map((color, i) => {
    const turn = -Math.PI / 2 + i * (TAU / 5), cx = Math.cos(turn) * WEDGE_R, cz = Math.sin(turn) * WEDGE_R, area = wedge(turn);
    return { color, cx, cz, area, surf: heapOn(area, 0.044, flat, cx, cz) };
  }) : [];
  const middle = round(0.052), mound = veg ? heapOn(middle, 0.05) : flat;
  // the top of all the vegetables, for what is laid over them
  const top = (x, z) => heaps.reduce((y, w) => Math.max(y, w.surf(x, z)), mound(x, z));
  heaps.forEach((w, i) => shredHeap(g, w.surf, w.area, w.color, w.cx, w.cz, seed + i * 7, 18));
  if (veg) shredHeap(g, mound, middle, S.shredYellow, 0, 0, seed + 41, 10);
  if (salmon) {
    // six slices like the petals of a flower, their inner ends on the yellow heap
    for (let i = 0; i < 6; i++) {
      const a = 0.3 + i * (TAU / 6), at = (rho, lift) => [Math.cos(a) * rho, top(Math.cos(a) * rho, Math.sin(a) * rho) + lift, Math.sin(a) * rho];
      const slice = ribbon([at(0.03, 0.008), at(0.074, 0.014), at(0.122, 0.008)], { w: (t) => 0.056 * (0.6 + 0.4 * Math.sin(Math.PI * t)), h: 0.006, shape: 'flat', seg: 9, color: (t) => (Math.round(t * 9) % 3 === 1 ? S.salmonStripe : S.salmon), taper: 0.6, shade: 0.28 });
      g.add(part(slice, null, 'gloss'));
    }
  }
  if (crackers) {
    const R = rng(seed + 53), n = extra ? 13 : 9, spread = extra ? 0.074 : 0.052, y0 = top(0, 0) + (salmon ? 0.016 : 0.008);
    for (let i = 0; i < n; i++) {
      // a loose cone: the later ones lie further out and lower
      const a = i * 2.39996 + R() * 0.5, rho = spread * Math.sqrt(i / n), y = Math.max(y0 + 0.05 * (1 - rho / (spread * 1.05)), top(Math.cos(a) * rho, Math.sin(a) * rho) + 0.012);
      g.add(part(crackerGeo(lerp(0.036, 0.044, R())), null, 'soft', { p: [Math.cos(a) * rho, y, Math.sin(a) * rho], r: [(R() - 0.5) * 0.9, R() * TAU, (R() - 0.5) * 0.9] }));
    }
    const over = (x, z) => top(x, z) + 0.008, nut = lighten(S.peanut, 0.15);
    g.add(strew((Rn) => paintFn(sph(lerp(0.006, 0.008, Rn()), 4, 2), () => (Rn() < 0.5 ? nut : S.peanut)), over, round(0.18), { n: 22, seed: seed + 59, lift: 0, kind: 'soft', inner: 0.42, outer: 0.92 }));
    // the plum sauce is poured last, in a spiral from the middle outward
    const swirl = [];
    for (let i = 0; i <= 20; i++) { const t = i / 20, a = 0.9 + t * TAU * 1.9, rho = lerp(0.07, 0.172, t); swirl.push([Math.cos(a) * rho, over(Math.cos(a) * rho, Math.sin(a) * rho) + 0.002, Math.sin(a) * rho]); }
    g.add(part(ribbon(swirl, { w: 0.014, h: 0.007, seg: 48, color: mix(S.plumSauce, P.plumDeep, 0.7), taper: 0.6, shade: 0.3 }), null, 'gloss'));
  }
}

const ON_PLATTER = { veg: true, salmon: true, crackers: true };

// What is arranged on the cold platter for a list of ingredient ids. Origin: the centre
// of the platter's surface (y = 0); inside radius D.platterFoodR and under 0.14 high.
// Nothing cooks here: the options are taken like every station's, and only seed is used.
// The game turns this slowly about y.
export function platterFood(ingredients, { seed = 1 } = {}) {
  const list = checked(ingredients, ON_PLATTER, 'platter');
  const g = group([], null, 'platterFood');
  yeesang(g, { veg: list.includes('veg'), salmon: list.includes('salmon'), crackers: list.includes('crackers'), seed: seed * 131 + 3 });
  g.userData.ingredients = list;
  return bake(g);
}

export const STATION_FOOD = { wok: wokFood, roaster: roastFood, steamer: steamFood, platter: platterFood };

/* ----------------------------------------------------------------- dishes */

// Top surface of cookware.plate() as a height field, so food follows the slope of the
// rim instead of cutting through it.
const plateTop = (x, z) => {
  const rho = Math.hypot(x, z);
  return rho < 0.112 ? 0.016 : rho < 0.13 ? lerp(0.016, 0.022, (rho - 0.112) / 0.018) : lerp(0.022, 0.0393, (rho - 0.13) / 0.063);
};

// Oval banquet platter of white porcelain sitting on y = 0, with a wide flat well.
// rim: colour of the band painted inside the lip (null = plain).
function ovalPlate(rx, rz, rim = null) {
  const W = C.ceramic, B = rim ?? W;
  const geo = lathe([
    [0, 0, W], [0.1, 0, W], [0.184, 0.024, W], [0.2, 0.031, W], [0.199, 0.036, W], [0.194, 0.035, W],
    [0.194, 0.035, B], [0.178, 0.0295, B], [0.178, 0.0295, W], [0.15, 0.018, W], [0.138, 0.0135, W], [0, 0.0135, W],
  ], 40);
  geo.scale(rx / 0.2, 1, rz / 0.2);
  geo.computeVertexNormals();
  return part(geo, null, 'gloss');
}
// Its top surface as a height field.
const ovalTop = (rx, rz) => (x, z) => {
  const q = Math.hypot(x / rx, z / rz) * 0.2;
  return q < 0.138 ? 0.0135 : q < 0.15 ? lerp(0.0135, 0.018, (q - 0.138) / 0.012) : lerp(0.018, 0.035, (q - 0.15) / 0.044);
};

// Things laid like fallen dominoes: make(i) returns a piece lying flat on y = 0 whose
// local +z edge rests on the plate and whose -z edge is raised by `tilt` onto the piece
// before it. spots: [x, z, ry] of each piece, half: half its extent along local z.
function shingle(g, make, surf, spotsAt, { tilt = 0.6, half = 0.02, lift = 0.002 } = {}) {
  spotsAt.forEach(([x, z, ry], i) => {
    const inner = make(i);
    inner.rotation.x = tilt;
    g.add(group([inner], { p: [x, surf(x, z) + half * Math.sin(tilt) + lift, z], r: [0, ry, 0] }));
  });
}

// One thick slice of char siew lying flat on y = 0, cut face up: pale pink meat inside a
// ring of red glaze, charred along the -z edge (the outside of the strip). w x d across,
// t thick.
function charSiewSlice(w, d, t, seed) {
  const rim = mix(S.charSiew, S.charSiewChar, 0.2), bright = S.charSiew;
  const prof = [[0, 0, rim], [0.42, 0, rim], [0.5, t * 0.3, rim], [0.5, t * 0.72, bright], [0.455, t, bright], [0.37, t, bright], [0.37, t, P.charSiewMeat], [0, t, P.charSiewMeatPale]];
  const geo = lathe(prof.map(([r, y]) => [r, y]), 12), n = prof.length, R = rng(seed), p1 = R() * TAU, cols = prof.map((p) => p[2]);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), rho = Math.hypot(x, z) || 1, sq = (v) => Math.sign(v) * Math.pow(Math.abs(v) / rho, 0.7) * rho;
    const k = 1 + 0.08 * Math.sin(Math.atan2(z, x) * 3 + p1); // a rounded slab, and never quite the same one
    pos.setXYZ(i, sq(x) * w * k, pos.getY(i), sq(z) * d * k);
  }
  geo.computeVertexNormals();
  // the first six profile points are the glazed outside: that is what chars
  paintFn(geo, (x, y, z, i) => (i % n < 6 ? mix(cols[i % n], S.charSiewChar, clamp(-z / (d / 2) * 2 + 0.3 * Math.sin(x * 160 + p1)) * 0.92) : cols[i % n]));
  return part(geo, null, 'gloss');
}

// The skin of a duck that has come off the spit glazed and roasted through.
const ROAST = { skin: mix(S.duckRoast, P.duckDeep, 0.3), hi: S.duckRoast, deep: P.duckDeep };

// One chopped piece of roast duck standing on y = 0: local x = its thickness (the two cut
// faces), y = up, z = across the bird. A slice through the breast: flat underneath,
// glossy skin over the arch, meat on the cuts, paler toward the bone.
const UPRIGHT = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
function duckSlice(t, h, d) {
  const outline = [];
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; outline.push([Math.cos(a) * d / 2, Math.pow(Math.sin(a), 0.75) * h]); }
  // slab() extrudes upward from a flat outline: stand the arch up and centre its thickness on x
  const geo = slab(outline, t, 0.005, 1).applyMatrix4(UPRIGHT).translate(-t / 2, 0, 0), nor = geo.attributes.normal;
  paintFn(geo, (x, y, z, i) => {
    if (Math.abs(nor.getX(i)) > 0.9) return mix(P.duckMeatPale, S.duckMeat, clamp(y / h) ** 1.5); // a cut
    if (nor.getY(i) < -0.5) return S.duckMeat; // underneath
    return mix(mix(ROAST.skin, ROAST.hi, clamp(y / h - 0.4)), ROAST.deep, clamp(1 - y / (h * 0.5)) * 0.6);
  });
  return part(geo, null, 'gloss');
}

// A row of duck pieces chopped and laid back in shape, leaning on each other so the cuts
// show. from / to: [x, z] of the first and the last piece; size(f) -> [h, d] of the piece
// at f = 0..1 along the row; turn: how far the pieces are swung toward the cook.
function duckRow(g, surf, from, to, n, size, { thick = 0.034, lean = 0.4, turn = -0.3 } = {}) {
  for (let i = 0; i < n; i++) {
    const f = n > 1 ? i / (n - 1) : 0, x = lerp(from[0], to[0], f), z = lerp(from[1], to[1], f), [h, d] = size(f);
    const inner = duckSlice(thick, h, d);
    inner.rotation.z = lean; // the top leans back: every piece shows its cut
    g.add(group([inner], { p: [x, surf(x, z) + (thick / 2) * Math.sin(lean), z], r: [0, turn, 0] }));
  }
}

// A roast drumstick lying on y = 0 along +x: fat thigh at the origin, bone knob at the end.
function drumstick(len = 0.1) {
  const girth = (t) => lerp(0.032, 0.009, Math.pow(t, 0.75));
  const geo = sweep([[0, 0.03, 0], [len * 0.5, 0.023, 0.006], [len, 0.014, 0]], { rx: girth, ry: (t) => girth(t) * 0.9, radial: 8, tubular: 7 });
  paintFn(geo, (x, y) => mix(mix(ROAST.skin, ROAST.hi, clamp((y - 0.025) / 0.03) * 0.6), ROAST.deep, clamp(x / len - 0.55)));
  return group([part(geo, null, 'gloss'), part(sph(0.0125, 7, 5), P.boneRoast, 'gloss', { p: [len + 0.004, 0.014, 0] })], null, 'drumstick');
}

// One slice of cucumber lying on y = 0: dark skin, pale flesh.
function cucumberSlice(r = 0.026) {
  const t = 0.007;
  return part(lathe([[0, 0, C.cucumber], [r * 0.86, 0, C.cucumber], [r, t * 0.5, P.cucumberSkin], [r * 0.93, t, P.cucumberSkin], [r * 0.86, t, C.cucumber], [r * 0.5, t, P.cucumberFlesh], [0, t, P.cucumberFlesh]], 12), null, 'gloss');
}

// A little dish of plum sauce standing on y = 0.
function sauceDish(r = 0.04) {
  const k = r / 0.042, saucer = lathe([[0, 0], [0.028, 0], [0.042, 0.016], [0.04, 0.019], [0.027, 0.007], [0, 0.006]].map(([a, b]) => [a * k, b * k]), 16);
  const sauce = paintFn(disc(0.034 * k, 14), (x, y, z) => mix(P.plumDeep, S.plumSauce, Math.pow(Math.hypot(x, z) / (0.034 * k), 3)));
  return group([part(saucer, C.ceramic, 'gloss'), part(sauce, null, 'gloss', { p: [0, 0.013 * k, 0] })], null, 'sauceDish');
}

// A sprig of coriander lying on y = 0 along x: a stem and four frilly leaves.
function coriander(seed) {
  const g = group([], null, 'coriander');
  g.add(part(ribbon([[-0.045, 0, 0.012], [-0.01, 0.006, 0], [0.03, 0.004, -0.006]], { w: 0.006, h: 0.003, seg: 4, color: P.corianderStem }), null, 'soft'));
  [[0.034, -0.008, 0.022], [0.012, -0.026, 0.019], [0.008, 0.022, 0.019], [-0.02, -0.014, 0.016]].forEach(([x, z, r], i) => {
    g.add(part(sheet(splat(r, seed + i, 0.3), () => 0.008, (lx, ly, lz, f) => mix(P.coriander, darken(P.coriander, 0.25), f * f), { rings: 2, seg: 10, skirt: 0.003, cx: x, cz: z }), null, 'soft'));
  });
  return g;
}

// 奶油虾 butter prawns: whole golden prawns round a nest of egg floss, curry leaves and
// chilli on top, on a white plate with a gold rim. flags: { noleaf }
function butterprawn(flags, seed) {
  const g = group([], null, 'dish-butterprawn');
  const base = (x, z) => plateTop(x, z) + 0.002, tone = DONE;
  g.add(plate({ rim: P.goldRim }));
  g.add(pool(splat(0.122, seed, 0.1), base, S.butterMelted, P.butterBrown, { seed, lift: 0.002 }));
  // three prawns chase each other round the plate, heads and tails clear of the nest
  for (let i = 0; i < 3; i++) {
    const a = 0.95 + i * (TAU / 3);
    g.add(sit(prawnOf(tone, { whole: true }), base, Math.cos(a) * 0.09, Math.sin(a) * 0.09, { ry: 1.45 - a, s: 1.14, lift: 0.003 }));
  }
  const nest = round(0.088), surf = heapOn(nest, 0.074, base);
  flossNest(g, surf, nest, tone, 1.15, seed + 2);
  if (!flags.noleaf) aromatics(g, (x, z) => surf(x, z) + 0.008, shrunk(nest, 0.95), tone, seed + 4, { leaves: 9, chillies: 4 });
  return g;
}

// The crab as it is served: legs fanned at both ends, body halves in the middle, the
// shell at the back and the biggest claw on top.
const CRAB_ON_PLATTER = [
  ['leg', -0.138, -0.02, 2.7, 0, 1.15], ['leg', -0.12, 0.052, 3.6, 0, 1.15], ['leg', 0.138, -0.03, 0.4, 0, 1.15], ['leg', 0.125, 0.048, -0.5, 0, 1.15],
  ['body', -0.066, 0.034, -1.2, 0, 1.1], ['body', 0.064, 0.04, -1.9, 0, 1.1],
  ['claw', 0.08, -0.045, -0.25, 0.004, 0.95],
  ['shell', -0.036, -0.058, 0.2, 0.024, 1.0],
  ['claw', 0.004, 0.03, 2.85, 0.046, 1.3],
];

// 甘香蟹 kam heong crab: orange-red crab in dark golden-brown sauce with curry leaves, on
// a blue-rimmed oval platter.
function kamheongcrab(flags, seed) {
  const g = group([], null, 'dish-kamheongcrab'), R = rng(seed), rx = 0.2, rz = 0.152;
  const base = (x, z) => ovalTop(rx, rz)(x, z) + 0.002, tone = heat({ coat: [S.kamheong, 0.2] });
  g.add(ovalPlate(rx, rz, C.ceramicBlue));
  const sauce = mix(S.kamheong, P.sauceDeep, 0.6);
  g.add(pool(splat(1, seed, 0.1, 0.17, 0.122), base, sauce, S.kamheong, { seed, lift: 0.003 }));
  crabPieces(g, base, crabTones(tone), CRAB_ON_PLATTER);
  // sauce spooned over, then the fried curry leaves, chilli and dried shrimp
  const pile = oval(0.13, 0.09), over = heapOn(pile, 0.05, base);
  for (const s of spots(6, pile, R, { inner: 0.3, outer: 0.85, phase: 0.6 })) g.add(place(dollop(lerp(0.017, 0.024, R()), mix(sauce, S.kamheong, R() * 0.5), seed + 6), { p: [s.x, over(s.x, s.z) + 0.01, s.z], s: [1.3, 0.7, 1.1] }));
  const top = (x, z) => over(x, z) + 0.014;
  aromatics(g, top, pile, tone, seed + 2, { leaves: 9, chillies: 5 });
  g.add(strew(() => paintFn(sph(0.0075, 5, 3), () => P.driedShrimp), top, pile, { n: 8, seed: seed + 4, lift: 0.002, kind: 'gloss', phase: 5.0, inner: 0.2 }));
  return g;
}

// 烧鸭 roast duck: half a bird chopped and laid back in shape, drumstick at one end,
// cucumber and a dish of plum sauce, on a plain white oval platter.
function roastduck(flags, seed) {
  const g = group([], null, 'dish-roastduck'), rx = 0.2, rz = 0.152, base = (x, z) => ovalTop(rx, rz)(x, z) + 0.001;
  g.add(ovalPlate(rx, rz));
  // the juices it was chopped in
  g.add(pool(splat(1, seed, 0.08, 0.15, 0.085), base, mix(S.duckRoast, P.duckDeep, 0.3), S.duckRoast, { seed, lift: 0.002, cx: -0.02, cz: -0.012 }));
  duckRow(g, base, [-0.118, -0.022], [0.034, -0.008], 6, (f) => { const bell = Math.sin(Math.PI * (0.16 + 0.74 * f)); return [0.04 + 0.036 * bell, 0.078 + 0.05 * bell]; });
  g.add(place(drumstick(0.096), { p: [0.062, base(0.07, -0.03) + 0.002, -0.026], r: [0, 0.42, 0] }));
  shingle(g, () => cucumberSlice(), base, [-0.105, -0.07, -0.035, 0.0].map((x, i) => [x, 0.088 - i * 0.004, Math.PI / 2 + 0.12]), { tilt: 0.45, half: 0.026 });
  g.add(place(sauceDish(0.038), { p: [0.108, base(0.108, 0.06) + 0.001, 0.062] }));
  return g;
}

// 蜜汁叉烧 honey char siew: thick slices fanned in an arc, red and charred outside, pale
// pink inside, with cucumber, on a round white plate.
function bbqpork(flags, seed) {
  const g = group([], null, 'dish-bbqpork'), base = (x, z) => plateTop(x, z) + 0.001;
  g.add(plate({ rim: null }));
  g.add(pool(splat(0.122, seed, 0.1), base, mix(S.charSiew, S.glaze, 0.3), mix(S.charSiew, S.glaze, 0.7), { seed, lift: 0.002 }));
  // nine slices along an arc that opens toward the back of the plate
  const n = 9, cz = -0.066, rad = 0.128, fan = [];
  for (let i = 0; i < n; i++) { const a = lerp(0.36, Math.PI - 0.36, i / (n - 1)); fan.push([Math.cos(a) * rad, cz + Math.sin(a) * rad, -a]); }
  shingle(g, (i) => charSiewSlice(0.086, 0.054, 0.016, seed + i), base, fan, { tilt: 0.6, half: 0.027 });
  shingle(g, () => cucumberSlice(0.03), base, [0.06, 0.02, -0.02, -0.06].map((x) => [x, -0.064 + Math.abs(x) * 0.2, Math.PI / 2]), { tilt: 0.45, half: 0.03 });
  return g;
}

// 烧味双拼 roast combo: duck on the left half, char siew on the right half of one long
// plate, a sprig of coriander between them.
function roastcombo(flags, seed) {
  // a deep platter with a blue rim: on a chit its picture must not be a sliver, nor pass for 烧鸭
  const g = group([], null, 'dish-roastcombo'), rx = 0.2, rz = 0.142, base = (x, z) => ovalTop(rx, rz)(x, z) + 0.001;
  g.add(ovalPlate(rx, rz, C.ceramicBlue));
  g.add(pool(splat(1, seed, 0.06, 0.15, 0.07), base, mix(S.duckRoast, S.charSiew, 0.5), mix(S.charSiew, S.glaze, 0.6), { seed, lift: 0.002 }));
  duckRow(g, base, [-0.14, -0.004], [-0.05, 0.0], 4, (f) => [0.056 + 0.014 * Math.sin(Math.PI * f), 0.088 + 0.012 * Math.sin(Math.PI * f)], { turn: -0.2, thick: 0.032 });
  const row = [0, 1, 2, 3, 4].map((i) => [0.04 + i * 0.027, 0.002, Math.PI / 2]);
  shingle(g, (i) => charSiewSlice(0.082, 0.054, 0.016, seed + i), base, row, { tilt: 0.6, half: 0.027 });
  g.add(place(coriander(seed), { p: [-0.006, base(0, 0.02) + 0.012, 0.03], r: [0, 1.2, 0] }));
  return g;
}

// A small bamboo steamer basket standing on y = 0: woven wall between two hoops, a paper
// liner on its floor. R: outer radius, h: height, floor: height of the liner.
function bunBasket(R, h, floor) {
  const wall = R - 0.006, inner = R - 0.02, y0 = 0.022, y1 = h - 0.022, ym = (y0 + y1) / 2, seg = 36;
  const prof = [
    [0, 0, P.bambooDark], [R - 0.004, 0, P.bambooHoop], [R, 0.004, P.bambooHoop], [R, y0 - 0.002, P.bambooHoop],
    [wall, y0, null], [wall, ym, null], [wall, ym, null], [wall, y1, null], // two bands of weave, painted below
    [R, y1 + 0.002, P.bambooHoop], [R, h - 0.004, P.bambooHoop], [R - 0.004, h, P.bambooLight],
    [inner + 0.004, h, P.bambooLight], [inner, h - 0.004, P.bamboo], [inner, floor, darken(P.bamboo, 0.2)], [0, floor, darken(P.bamboo, 0.2)],
  ];
  const geo = lathe(prof.map(([r, y]) => [r, y]), seg), n = prof.length;
  // the bent strips: light and dark alternate round the wall, and swap between the bands
  paintFn(geo, (x, y, z, i) => {
    const p = i % n, around = Math.floor(i / n);
    return prof[p][2] ?? ((Math.floor(around / 2) + (p < 6 ? 0 : 1)) % 2 ? P.bambooLight : mix(P.bamboo, P.bambooHoop, 0.45));
  });
  const liner = sheet(splat(inner - 0.004, 5, 0.02), () => floor + 0.002, (x, y, z, f) => mix(P.paperLiner, darken(P.paperLiner, 0.12), f * f), { rings: 2, seg: 24, skirt: 0.001 });
  return group([part(geo, null, 'soft'), part(liner, null, 'matte')], null, 'bunBasket');
}

// 寿桃包 longevity peach buns: three plump buns in a small bamboo steamer basket.
function peachbuns(flags, seed) {
  const g = group([], null, 'dish-peachbuns'), floor = 0.02, c = bunTones(1, false), R = rng(seed);
  g.add(bunBasket(0.17, 0.07, floor));
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + i * (TAU / 3); // one toward the cook, two behind
    g.add(place(peachBun(0.069, 0.104, c, c.kind, { seed: seed + i }), { p: [Math.cos(a) * 0.076, floor + 0.002, Math.sin(a) * 0.076], r: [0, (R() - 0.5) * 0.7, 0] }));
  }
  return g;
}

// 捞生 yee sang on a round red-rimmed platter. flags: { nosalmon }
function yeesangDish(flags, seed) {
  const g = group([], null, 'dish-yeesang'), r = 0.2, W = C.ceramic, red = C.lanternRed, well = 0.02;
  g.add(part(lathe([
    [0, 0, W], [0.6 * r, 0, W], [0.93 * r, 0.016, W], [0.93 * r, 0.016, red], [r, 0.024, red], [0.995 * r, 0.03, red], [0.96 * r, 0.03, red],
    [0.83 * r, 0.022, red], [0.83 * r, 0.022, W], [0.8 * r, well, W], [0, well, W],
  ], 40), null, 'gloss'));
  const food = group([], { p: [0, well, 0], s: (0.8 * r) / D.platterFoodR });
  yeesang(food, { veg: true, salmon: !flags.nosalmon, crackers: true, extra: !!flags.nosalmon, seed });
  g.add(food);
  return g;
}

const DISHES = { butterprawn, kamheongcrab, roastduck, bbqpork, roastcombo, peachbuns, yeesang: yeesangDish };
export const DISH_IDS = Object.keys(DISHES);

// A finished dish centred on the origin, sitting on y = 0: inside radius 0.2 and under
// 0.16 high. flags are the order modifiers that change how it looks (see each dish).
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

// opts.spin: how far the spit has turned (radians about x).
export function _devRoaster(ingredients, opts = {}) {
  const y = 0.23, f = roastFood(ingredients, opts);
  f.position.y = y;
  f.rotation.x = opts.spin || 0;
  const trough = part(rbox(0.5, 0.12, 0.4, 0.02, 1), C.charcoal, 'iron', { p: [0, 0.06, 0] });
  const rod = part(cyl(0.006, 0.006, 0.54, 8), C.steel, 'metal', { p: [0, y, 0], r: [0, 0, Math.PI / 2] });
  return group([bake(group([trough, rod])), f], null, 'devRoaster');
}

export function _devSteamer(ingredients, opts) {
  const R = D.steamerR, h = 0.09, y = 0.012;
  const ring = lathe([[0, 0, C.woodDark], [R, 0, C.bamboo], [R, h, C.bamboo], [R - 0.02, h, C.bamboo], [R - 0.02, y, darken(C.bamboo, 0.25)], [0, y, darken(C.bamboo, 0.25)]], 36);
  const f = steamFood(ingredients, opts);
  f.position.y = y;
  return group([bake(group([part(ring, null, 'soft')])), f], null, 'devSteamer');
}

export function _devPlatter(ingredients, opts) {
  const h = 0.012, f = platterFood(ingredients, opts);
  f.position.y = h;
  return group([bake(group([part(cyl(D.platterR, D.platterR - 0.01, h, 40), C.ceramic, 'gloss', { p: [0, h / 2, 0] })])), f], null, 'devPlatter');
}
