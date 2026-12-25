// Food: reusable "bits" (noodles, prawns, greens, eggs...) and the finished dishes
// built from them. Bits return UNBAKED meshes/groups so a dish can bake once.
//
// Reading distance: on a phone a plated dish is only ~70 px wide. Go for a clear
// silhouette and 3-4 bold colour accents, not for small detail.
import { THREE, C, rng, lerp, TAU, part, group, place, bake, sweep, blob, cyl, sph, slab, paintFn, mix, darken, lighten } from './kit.js';
import { plate } from './cookware.js';
import { D } from './dims.js';

/* ------------------------------------------------------------------- bits */

// Height of a food mound of radius r and height h at distance rho from its centre.
export const dome = (rho, r, h) => h * Math.sqrt(Math.max(0, 1 - (rho / r) * (rho / r)));

// A heap of noodles. Flat rice noodles: rx 0.0105, ry 0.0036. Round noodles: rx = ry.
// colors: array of hex, one is picked per strand. turn: how wiggly (radians).
// Returns a group (unbaked).
export function nest({ r = 0.12, h = 0.05, count = 30, rx = 0.0105, ry = 0.0036, colors = [C.kwayteowFried], seed = 1, kind = 'gloss', radial = 4, y0 = 0, points = 6, turn = 1.5 } = {}) {
  const R = rng(seed), g = group([], null, 'nest');
  for (let i = 0; i < count; i++) {
    const layer = (i + 0.5) / count; // later strands lie higher
    const a = R() * TAU, rho = r * Math.sqrt(R()) * 0.85;
    let x = Math.cos(a) * rho, z = Math.sin(a) * rho, th = R() * TAU;
    const step = r * lerp(0.3, 0.44, R()), pts = [];
    for (let k = 0; k < points; k++) {
      const d = Math.hypot(x, z);
      const y = y0 + ry + dome(d, r, h) * lerp(0.1, 1, layer) + (R() - 0.5) * 0.006;
      pts.push([x, Math.max(y0 + ry, y), z]);
      th += (R() - 0.5) * turn;
      let nx = x + Math.cos(th) * step, nz = z + Math.sin(th) * step;
      if (Math.hypot(nx, nz) > r * 0.97) { // steer back toward the middle
        th = Math.atan2(-z, -x) + (R() - 0.5) * 1.3;
        nx = x + Math.cos(th) * step; nz = z + Math.sin(th) * step;
      }
      x = nx; z = nz;
    }
    const col = colors[Math.floor(R() * colors.length)];
    g.add(part(sweep(pts, { rx, ry, radial, tubular: (points - 1) * 2 }), mix(col, 0xffffff, R() * 0.08), kind));
  }
  return g;
}

// Cooked prawn curled into a C, lying on its side on y = 0 (about 0.07 across at s = 1).
export function prawn({ s = 1, seed = 1, raw = false } = {}) {
  const R0 = 0.026, pts = [];
  for (let i = 0; i <= 8; i++) { const a = -0.3 + (i / 8) * 4.1; pts.push([Math.cos(a) * R0, 0.014, Math.sin(a) * R0]); }
  const body = sweep(pts, { rx: (t) => lerp(0.0165, 0.006, Math.pow(t, 1.15)), ry: (t) => lerp(0.0165, 0.006, Math.pow(t, 1.15)), radial: 6, tubular: 14 });
  const base = new THREE.Color(raw ? C.prawnRaw : C.prawn), dark = new THREE.Color(raw ? darken(C.prawnRaw, 0.25) : C.prawnDark), belly = new THREE.Color(raw ? lighten(C.prawnRaw, 0.4) : 0xffd9c4), c = new THREE.Color();
  paintFn(body, (x, y, z) => {
    const a = Math.atan2(z, x), rr = Math.hypot(x, z);
    c.copy(Math.sin(a * 8.5) > 0.3 ? dark : base);
    if (rr < R0 - 0.004) c.lerp(belly, 0.75); // pale inner curve
    return c;
  });
  const g = group([part(body, null, 'gloss')], null, 'prawn');
  // tail fan
  const aT = -0.3 + 4.1, tx = Math.cos(aT) * R0, tz = Math.sin(aT) * R0;
  const fin = [[0, 0], [0.012, -0.007], [0.026, -0.004], [0.028, 0.004], [0.014, 0.008]];
  for (const sgn of [-1, 1]) {
    const f = part(slab(fin.map(([px, pz]) => [px, pz * 1.2]), 0.005, 0.002), raw ? darken(C.prawnRaw, 0.3) : C.prawnDark, 'gloss');
    place(f, { p: [tx, 0.012, tz], r: [0, -(aT + Math.PI / 2) + sgn * 0.45, 0] });
    g.add(f);
  }
  return place(g, { s });
}

// Bean sprouts scattered inside radius r. Returns a group.
export function sprouts({ n = 9, r = 0.09, seed = 1, y = 0 } = {}) {
  const R = rng(seed), g = group([], null, 'sprouts');
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, rho = r * Math.sqrt(R()), th = R() * TAU, len = lerp(0.045, 0.07, R()), bend = (R() - 0.5) * 0.03;
    const cx = Math.cos(a) * rho, cz = Math.sin(a) * rho, dx = Math.cos(th), dz = Math.sin(th);
    const p0 = [cx - dx * len / 2, y + 0.006, cz - dz * len / 2], p2 = [cx + dx * len / 2, y + 0.006 + R() * 0.01, cz + dz * len / 2];
    const p1 = [cx - dz * bend, y + 0.01 + R() * 0.008, cz + dx * bend];
    g.add(part(sweep([p0, p1, p2], { rx: (t) => lerp(0.0052, 0.0032, t), radial: 5, tubular: 6 }), C.sprout, 'soft'));
    g.add(part(blob(0.007, { squash: 0.8, seed: i + 3, ws: 8, hs: 6 }), C.sproutTip, 'soft', { p: p0 }));
  }
  return g;
}

// Short flat green strips (chives / spring onion) scattered inside radius r.
export function greens({ n = 8, r = 0.09, seed = 1, y = 0, color = C.chive, len = 0.065, w = 0.0065 } = {}) {
  const R = rng(seed), g = group([], null, 'greens');
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, rho = r * Math.sqrt(R()), th = R() * TAU, L = len * lerp(0.7, 1.15, R());
    const cx = Math.cos(a) * rho, cz = Math.sin(a) * rho, dx = Math.cos(th), dz = Math.sin(th), bend = (R() - 0.5) * 0.02;
    const pts = [[cx - dx * L / 2, y + 0.004, cz - dz * L / 2], [cx - dz * bend, y + 0.009, cz + dx * bend], [cx + dx * L / 2, y + 0.004, cz + dz * L / 2]];
    g.add(part(sweep(pts, { rx: w, ry: 0.0018, radial: 4, tubular: 5 }), mix(color, 0xffffff, R() * 0.12), 'soft'));
  }
  return g;
}

// Small soft lumps (scrambled egg curds, minced meat, tofu crumbs).
export function curds({ n = 6, r = 0.08, seed = 1, y = 0, size = 0.017, colors = [C.egg, C.eggWhite, C.egg] } = {}) {
  const R = rng(seed), g = group([], null, 'curds');
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, rho = r * Math.sqrt(R());
    const b = blob(size * lerp(0.8, 1.3, R()), { squash: 0.62, amp: 0.3, seed: seed * 7 + i, ws: 9, hs: 6 });
    g.add(part(b, colors[i % colors.length], 'soft', { p: [Math.cos(a) * rho, y + size * 0.5, Math.sin(a) * rho], r: [0, R() * TAU, 0] }));
  }
  return g;
}

// Thin round slices (Chinese sausage, chilli rings, cucumber, fish cake).
export function slices({ n = 4, r = 0.08, seed = 1, y = 0, size = 0.016, thick = 0.006, color = C.lapCheong } = {}) {
  const R = rng(seed), g = group([], null, 'slices');
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, rho = r * Math.sqrt(R());
    g.add(part(cyl(size, size, thick, 10), mix(color, 0xffffff, R() * 0.1), 'gloss', { p: [Math.cos(a) * rho, y + thick, Math.sin(a) * rho], r: [(R() - 0.5) * 0.9, R() * TAU, (R() - 0.5) * 0.9] }));
  }
  return g;
}

// Sunny-side-up egg lying on y = 0.
export function friedEgg({ r = 0.058, seed = 1 } = {}) {
  const R = rng(seed), out = [];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, rr = r * lerp(0.82, 1.08, R()); out.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  const white = slab(out, 0.008, 0.003, 4);
  const edge = new THREE.Color(0xe9b070), mid = new THREE.Color(C.eggWhite), c = new THREE.Color();
  paintFn(white, (x, y, z) => c.copy(mid).lerp(edge, Math.pow(Math.min(1, Math.hypot(x, z) / r), 6) * 0.8));
  const yolk = part(sph(0.024, 14, 10), 0xffb52e, 'gloss', { p: [r * 0.12, 0.009, -r * 0.08], s: [1, 0.62, 1] });
  return group([part(white, null, 'gloss'), yolk], null, 'friedEgg');
}

// A dollop of sauce / sambal.
export function dab({ r = 0.024, color = C.sambal, seed = 1 } = {}) {
  return part(blob(r, { squash: 0.5, amp: 0.22, seed, ws: 12, hs: 8 }), color, 'gloss', { p: [0, r * 0.3, 0] });
}

// A torn piece of banana leaf lying on y = 0 (w along x, d along z).
export function bananaLeaf({ w = 0.3, d = 0.2, seed = 1 } = {}) {
  const R = rng(seed), o = [], n = 5;
  for (let i = 0; i <= n; i++) o.push([lerp(-w / 2, w / 2, i / n), d / 2 + (R() - 0.5) * 0.012]);
  for (let i = n; i >= 0; i--) o.push([lerp(-w / 2, w / 2, i / n), -d / 2 + (R() - 0.5) * 0.012]);
  const geo = slab(o.reverse(), 0.004, 0.0015, 2);
  const a = new THREE.Color(C.leaf), b = new THREE.Color(lighten(C.leaf, 0.22)), c = new THREE.Color();
  paintFn(geo, (x) => c.copy(a).lerp(b, Math.pow(Math.abs(Math.sin(x * 70)), 8)));
  return part(geo, null, 'soft');
}

/* ----------------------------------------------------------------- dishes */

// 炒粿条 Char Kway Teow. flags: { egg, spicy, noSprout }
function ckt(flags, seed) {
  const g = group([], null, 'dish-ckt');
  const pl = plate();
  const y = pl.userData.foodY;
  g.add(pl);
  g.add(place(bananaLeaf({ w: 0.2, d: 0.13, seed }), { p: [-0.045, y, -0.04], r: [0, 0.5, 0] }));
  const r = 0.126, h = 0.064;
  const tones = [C.kwayteowFried, darken(C.kwayteowFried, 0.16), lighten(C.kwayteowFried, 0.22), darken(C.kwayteowFried, 0.3)];
  g.add(place(nest({ r, h, count: 32, colors: tones, seed: seed + 1 }), { p: [0, y + 0.003, 0] }));
  const top = (x, z, lift = 0) => [x, y + 0.003 + dome(Math.hypot(x, z), r, h) + lift, z];
  // three prawns, the star of the plate, toward the camera side (+Z)
  [[0.005, 0.04, 0.2], [-0.062, -0.014, 2.3], [0.06, -0.028, 4.1]].forEach(([x, z, ry], i) => {
    g.add(place(prawn({ s: 1.3, seed: seed + i }), { p: top(x, z, -0.006), r: [0.14, ry, 0.1] }));
  });
  if (!flags.noSprout) g.add(place(sprouts({ n: 7, r: 0.1, seed: seed + 5 }), { p: [0, y + h * 0.74, 0], s: [1.25, 1.25, 1.25] }));
  g.add(place(greens({ n: 8, r: 0.085, seed: seed + 6 }), { p: [0, y + h * 0.82, 0], s: [1.2, 1.2, 1.2] }));
  g.add(place(curds({ n: 5, r: 0.085, seed: seed + 7, size: 0.02 }), { p: [0, y + h * 0.66, 0] }));
  g.add(place(slices({ n: 3, r: 0.09, seed: seed + 8 }), { p: [0, y + h * 0.72, 0] }));
  if (flags.egg) g.add(place(friedEgg({ seed: seed + 9 }), { p: top(-0.022, -0.005, 0.014), r: [0.1, 0.4, -0.08] }));
  if (flags.spicy) g.add(place(dab({ seed: seed + 10 }), { p: [0.14, y + 0.014, 0.06] }));
  return g;
}

const DISHES = { ckt };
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
