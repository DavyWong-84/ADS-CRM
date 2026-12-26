// Raw ingredients of stage 2 (茶室): what lies in the twelve steel trays and what
// flies from a tray into a station.
//   pile(id)        the raw ingredient filling a tray
//   bits(id, seed)  the handful that is thrown into the pot / onto the grill / into the cup
// Same contract and conventions as food.js (stage 1). The twelfth tray, egg, is food.js's.
//
// Reading distance: a tray is 60 px wide on a phone and is read in half a second, so every
// tray is a few large pieces plus the one clue that names them: the beans beside the coffee,
// the pandan and the coconut beside the kaya, the cow on the milk tin, the open wrapper beside
// the wontons, the tofu puff cut open. Each lies on a ground of its own colour (basket, plate,
// board), and pale food always on a strong one. Liquids differ in vessel, not only in colour.
import { THREE, C, rng, lerp, clamp, TAU, part, group, bake, merge, sweep, blob, sph, rbox, lathe, torus, paintFn, paintGrad, mix, darken, lighten } from './kit.js';
import { tray } from './cookware.js';

// Base colours from the stage-2 colour sheet. The cooked versions of these ingredients
// (kopidish.js) start from the same values, so raw and cooked match.
const K = {
  crumb: 0xfff1d0, crust: 0xc98a3c, kaya: 0xa9852a, butter: 0xffdf6b,
  kopi: 0x2b1a10, teh: 0xb5521e, milk: 0xfff4dc,
  noodle: 0xf0c64f, curry: 0xd9601e, curryOil: 0xb42b12, taupok: 0xc98f38,
};

// Shades neither the sheet nor the kit palette has. Daylight bleaches: what must stay
// strong (glaze, broth, leaves, jam) is mixed darker here than it looks on the counter.
const L = {
  crumbEdge: 0xf3dcab, crustDark: 0xa86a28,
  kayaGreen: 0x8f8a14, kayaGold: 0xc7ae2c, kayaDeep: 0x74561a, husk: 0x5a3620, huskLight: 0x8a5a34, pandanTie: 0xe9efa0,
  butterShade: 0xf0c243, butterPaper: 0x25428f, foil: 0xe3eaf2, foilShade: 0x9fb0c4,
  kopiBlack: 0x1c0f08, kopiShine: 0x6a4124, crema: 0xc49a62, cupGreen: 0x1f8f5a, bean: 0x6b3a1c, beanDark: 0x3a1d0e, beanCrease: 0x1a0c06,
  tehLight: 0xf08a2e, tehRed: 0xa82c04, tehDeep: 0x6e2a0e,
  tinRed: 0xd8281f, milkShade: 0xf0dcb4, cowPink: 0xf49a94, cowBrown: 0x6b3a1c,
  noodleLight: 0xfbe08a, noodleFloured: 0xfdf0c0, noodleShade: 0xa87a1e,
  wontonFloured: 0xfff3c4, wontonShade: 0xd8b45e, mince: 0xe8705e,
  glazeBright: 0x92170a, glazeDeep: 0x480b06, glazeChar: 0x5e1410, meat: 0xc9805a, fat: 0xf2cfa8,
  curryLight: 0xf0a010, curryBright: 0xdd8200, curryOilDeep: 0x9a1f0c, oil: 0xcc4408, oilRed: 0xa82a06, potDark: 0x3a3440,
  taupokLight: 0xeaa528, taupokDark: 0x9a5c14, taupokInside: 0xf0dcae, taupokHole: 0xb98a4c,
};

// What the food lies in or on; these also give the colours of the name tags
// (game/data-kopitiam.js).
const G = {
  basketBlue: 0x2a6fd8, basketPink: 0xe0559b, basketPurple: 0x7440c4, plateGreen: 0x1f7a42,
  plateLime: 0xc6dc5a, trayBlue: 0x2f9fe0, potTeal: 0x149aa6, sack: 0xd9b27a, linen: 0xf3e6c8,
};

const UP = new THREE.Vector3(0, 1, 0);

/* --------------------------------------------------------------- geometry */

// Wavy radius for splashes, dollops and ruffled skins: lobes reaching out to r at most.
function splat(r, seed, wobble = 0.14) {
  const R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU, k = r / (1 + wobble * 2.15);
  return (a) => k * (1 + wobble * Math.sin(a * 2 + p1) + wobble * 0.7 * Math.sin(a * 3 + p2) + wobble * 0.45 * Math.sin(a * 5 + p3));
}

// A patch seen from above only: the surface of a liquid, a mound of jam, a sheet of
// paper. radius: number or fn(angle). height(x, z, f) and color(x, y, z, f) get f = 0 at
// the centre .. 1 on the outline. skirt > 0 adds a rim that drops by that much, so the
// patch has a visible thickness.
function sheet(radius, height, color, { rings = 4, seg = 18, skirt = 0.008, cx = 0, cz = 0 } = {}) {
  const radiusAt = typeof radius === 'function' ? radius : () => radius;
  const pos = [cx, height(cx, cz, 0), cz], frac = [0], idx = [];
  const rows = skirt > 0 ? rings + 1 : rings;
  for (let i = 1; i <= rows; i++) {
    const f = Math.min(i, rings) / rings, drop = i > rings ? skirt : 0;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * TAU, rho = radiusAt(a) * f;
      const x = cx + Math.cos(a) * rho, z = cz + Math.sin(a) * rho;
      pos.push(x, height(x, z, f) - drop, z);
      frac.push(f);
    }
  }
  for (let j = 0; j < seg; j++) idx.push(0, 1 + ((j + 1) % seg), 1 + j);
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < seg; j++) {
    const a = 1 + i * seg + j, b = 1 + i * seg + ((j + 1) % seg), c = a + seg, d = b + seg;
    idx.push(a, b, d, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return paintFn(g, typeof color === 'function' ? (x, y, z, i) => color(x, y, z, frac[i]) : () => color);
}

const _t = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

// One thin noodle along the polyline `pts` ([x, y, z], already dense): a narrow strip
// tilted like one side of a roof, bright along its upper edge and dark along its lower
// one. That painted-in shadow is what separates one strand from the next when a whole
// nest is 25 px wide, and at two triangles a step a nest can afford twice the strands
// that round noodles would allow. The two tips are tucked into what the noodle lies on.
function strand(pts, w, h, color, shade = 0.5) {
  const n = pts.length, pos = [], col = [], idx = [];
  _c.set(color);
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    _t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    _s.crossVectors(_t, UP).normalize();
    const tuck = (1 - clamp(Math.min(i, n - 1 - i) / 2)) * h;
    pos.push(p[0] - _s.x * w / 2, p[1] - tuck, p[2] - _s.z * w / 2, p[0] + _s.x * w / 2, p[1] + h - tuck, p[2] + _s.z * w / 2);
    col.push(_c.r * (1 - shade), _c.g * (1 - shade), _c.b * (1 - shade), _c.r, _c.g, _c.b);
  }
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A closed skin over rings of points: `at(t, a)` gives [x, y, z, colour] for ring t = 0..1
// at angle a; the first and the last ring are closed with a cap. For lumpy things that lie
// along x and are neither round nor boxes.
function loft(rings, seg, at) {
  const pos = [], col = [], idx = [];
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const [x, y, z, c] = at(i / (rings - 1), (j / seg) * TAU, i);
    _c.set(c);
    pos.push(x, y, z); col.push(_c.r, _c.g, _c.b);
  }
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < seg; j++) {
    const n = (j + 1) % seg, p = i * seg + j, q = i * seg + n;
    idx.push(p, p + seg, q, q, p + seg, q + seg);
  }
  for (const end of [0, rings - 1]) {
    const from = end * seg, c = pos.length / 3, m = [0, 0, 0];
    for (let j = 0; j < seg; j++) for (let k = 0; k < 3; k++) m[k] += pos[(from + j) * 3 + k] / seg;
    pos.push(...m); col.push(...col.slice(from * 3, from * 3 + 3));
    for (let j = 0; j < seg; j++) idx.push(...(end ? [from + ((j + 1) % seg), from + j, c] : [from + j, from + ((j + 1) % seg), c]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Something sliced: a flat piece lying on y = 0 whose cut face (+Y) shows the inside in
// `face` colour, framed by a band of `rim` colour (crust, glaze, fried skin) that also
// covers the edge. outline = [[x, z], ...] counter-clockwise seen from above, and
// star-shaped around its centre. inset: width of the rim band on the face. inset and
// rim may be fn(i) to vary along the outline (thicker glaze on one side, charred spots).
// heart: colour of the middle of the face.
function cutSlice(outline, thick, face, rim, { inset = 0.008, bevel = 0.004, heart = face } = {}) {
  const n = outline.length, insetAt = typeof inset === 'function' ? inset : () => inset;
  let mx = 0, mz = 0;
  for (const [x, z] of outline) { mx += x / n; mz += z / n; }
  // unit vector pointing into the slice at every outline point
  const inward = outline.map(([x, z], i) => {
    const p = outline[(i + n - 1) % n], q = outline[(i + 1) % n];
    let nx = q[1] - p[1], nz = p[0] - q[0];
    const l = Math.hypot(nx, nz) || 1, flip = nx * (mx - x) + nz * (mz - z) < 0 ? -1 : 1;
    return [(nx / l) * flip, (nz / l) * flip];
  });
  const cFace = new THREE.Color(face), cHeart = new THREE.Color(heart);
  const rims = outline.map((_, i) => new THREE.Color(typeof rim === 'function' ? rim(i) : rim));
  const lows = rims.map((c) => c.clone().multiplyScalar(0.8)); // the edge darkens toward what the slice lies on
  const pos = [], col = [], idx = [];
  const ring = (off, y, colourAt) => {
    const start = pos.length / 3;
    outline.forEach(([x, z], i) => {
      const c = colourAt(i);
      pos.push(x + inward[i][0] * off(i), y, z + inward[i][1] * off(i));
      col.push(c.r, c.g, c.b);
    });
    return start;
  };
  const centre = (y, c) => { pos.push(mx, y, mz); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  const band = (a, b) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(a + i, b + i, b + j, a + i, b + j, a + j); } };
  const onEdge = () => 0, rimAt = (i) => rims[i], lowAt = (i) => lows[i];
  const top = centre(thick, cHeart), faceRing = ring(insetAt, thick, () => cFace);
  for (let i = 0; i < n; i++) idx.push(top, faceRing + i, faceRing + ((i + 1) % n));
  // the rim band starts on its own ring so that the colour edge stays crisp
  const r0 = ring(insetAt, thick, rimAt), r1 = ring(() => bevel, thick, rimAt), r2 = ring(onEdge, thick - bevel, rimAt), r3 = ring(onEdge, 0, lowAt);
  band(r0, r1); band(r1, r2); band(r2, r3);
  const under = centre(0, lows[0]), underRing = ring(onEdge, 0, lowAt);
  for (let i = 0; i < n; i++) idx.push(under, underRing + ((i + 1) % n), underRing + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A thin steel or wooden rod through `points` (ladle and spoon handles, pot handles).
const rod = (points, rx, ry = rx, radial = 6) => sweep(points, { rx, ry, radial, tubular: (points.length - 1) * 3 });

// Turn [radius, y] points of a pot's side view into 3D points at angle a around Y.
const around = (a, pts, cx = 0, cz = 0) => pts.map(([r, y]) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);

/* ----------------------------------------------------------------- pieces */

// Outline of a slice of kopitiam loaf, w wide and h tall, lying flat with the domed top
// toward -z: straight sides, and a top that mushrooms out over them.
function loafOutline(w, h) {
  const pts = [[-0.37, 0.5], [0.37, 0.5], [0.44, 0.43], [0.44, -0.04], [0.42, -0.1]];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI, c = Math.cos(a), s = Math.sin(a);
    pts.push([0.5 * Math.sign(c) * Math.pow(Math.abs(c), 0.75), -0.16 - 0.34 * Math.pow(s, 0.7)]);
  }
  pts.push([-0.42, -0.1], [-0.44, -0.04], [-0.44, 0.43]);
  return pts.map(([x, z]) => [x * w, z * h]);
}

// A thick slice of white bread lying flat on y = 0, centred. heel: the end of the loaf,
// crust all over.
function breadSlice(w, h, thick, heel = false) {
  return heel
    ? cutSlice(loafOutline(w, h), thick, K.crust, L.crustDark, { inset: w * 0.07, bevel: thick * 0.3, heart: lighten(K.crust, 0.12) })
    : cutSlice(loafOutline(w, h), thick, L.crumbEdge, K.crust, { inset: w * 0.05, bevel: thick * 0.2, heart: lighten(K.crumb, 0.5) });
}

// A pat of butter lying flat on y = 0, centred.
const butterPat = (w, d, thick) => paintGrad(rbox(w, thick, d, thick * 0.3, 1), L.butterShade, K.butter, 'y', 0.6);

// Loose crinkly egg noodles heaped on a w x d patch lying on y = 0: open loops of different
// sizes thrown over each other, so it is a tangle and never a rolled-up pastry. Returns
// [bed, strands] geometries.
const NOODLE_TONES = [L.noodleLight, K.noodle, L.noodleFloured];
function noodleTangle(w, d, seed, n, { top = 0.045, big = 0.12, small = 0.05, wide = 0.016 } = {}) {
  const R = rng(seed), geos = [], dome = (x, z) => 0.02 + top * Math.sqrt(clamp(1 - (x / (w * 0.56)) ** 2 - (z / (d * 0.56)) ** 2));
  for (let i = 0; i < n; i++) {
    // wide loops first, each next one smaller and lying higher
    const u = i / (n - 1), cx = (R() - 0.5) * w * 0.5, cz = (R() - 0.5) * d * 0.5, rad = lerp(big, small, u) * lerp(0.9, 1.1, R()), a0 = R() * TAU, ph = R() * TAU;
    const turn = lerp(2.4, 4.4, R()) * (R() < 0.5 ? -1 : 1), steps = Math.round(Math.abs(turn) * rad * 75) + 6, pts = [];
    for (let j = 0; j <= steps; j++) {
      const a = a0 + turn * (j / steps), q = rad * (1 + 0.05 * Math.sin(a * 11 + ph));
      const x = clamp(cx + Math.cos(a) * q, -w / 2, w / 2), z = clamp(cz + Math.sin(a) * q, -d / 2, d / 2);
      pts.push([x, dome(x, z) + 0.012 * u + 0.003 * Math.sin(a * 3 + ph), z]);
    }
    geos.push(strand(pts, wide, wide * 0.7, NOODLE_TONES[i % 3], 0.62));
  }
  const bed = sheet((a) => 0.92 * Math.pow(Math.pow(Math.abs(Math.cos(a)) / (w / 2), 3) + Math.pow(Math.abs(Math.sin(a)) / (d / 2), 3), -1 / 3), (x, z) => dome(x, z) - 0.004, () => L.noodleShade, { rings: 3, seg: 18, skirt: 0.02 });
  return [bed, merge(geos)];
}

// A raw wonton lying on y = 0 with its belly near the origin: a little sack. The skin is
// stretched over a round pink filling, gathered at the neck and flares out into a ruffled
// frill toward +x. fine = false: half the triangles, for the small ones that fly.
function wontonGeo(seed, fine = true) {
  const ph = rng(seed)() * TAU, r = 0.036, folds = fine ? 9 : 4;
  // [along the axis, radius, how deep the folds are], in units of r, belly first
  const rows = [[-1, 0.02, 0], [-0.9, 0.46, 0], [-0.6, 0.82, 0.01], [-0.1, 1, 0.02], [0.4, 0.86, 0.07], [0.78, 0.52, 0.16], [0.95, 0.46, 0.2], [1.25, 0.72, 0.2], [1.75, 1.1, 0.16]];
  return loft(rows.length, fine ? 27 : 13, (t, a, i) => {
    const [ax, rad, deep] = rows[i], fold = Math.sin(a * folds + ph), q = r * rad * (1 + deep * fold), up = Math.sin(a);
    // the frill is pressed flat and lifts off the floor a little
    const y = r * 0.86 + up * q * lerp(0.86, 0.5, clamp(ax)) + r * 0.3 * clamp(ax - 0.4), edge = i === rows.length - 1 ? 0.12 * Math.sin(a * 4 + ph) : 0;
    const thin = clamp(1.5 - 1.7 * Math.hypot(ax + 0.2, Math.cos(a) * rad)) * clamp(up * 3), shade = clamp(ax + 0.4) * clamp(0.5 - 0.62 * fold);
    return [r * (ax + edge), Math.max(0.002, y), Math.cos(a) * q * lerp(1, 1.12, clamp(ax)), mix(mix(L.wontonFloured, L.mince, thin * 0.8), L.wontonShade, clamp(shade * 0.8 + clamp(-up) * 0.3))];
  });
}

// A whole strip of char siu lying along x on y = 0: an uneven slab with square shoulders,
// lacquered dark red, charred on its ridges and at both ends.
function charSiuStrip(len, wide) {
  return loft(17, 16, (t, a) => {
    const x = t - 0.5, c = Math.cos(a), s = Math.sin(a), box = Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), -0.25);
    const end = Math.pow(1 - Math.pow(Math.abs(x) * 2, 6), 0.35), bump = 1 + 0.12 * Math.sin(x * 11 + 1) + 0.07 * Math.sin(x * 27 + s * 2) + 0.05 * Math.sin(a * 3 + x * 9);
    const half = 0.03 * lerp(0.4, 1, end) * (1 + 0.1 * Math.sin(x * 17 + 2)), y = half + s * box * half;
    const spot = clamp(Math.sin(x * 21 + a * 2) * Math.cos(a * 3 - x * 14) * 2.4 - 0.9), tip = clamp((Math.abs(x) - 0.36) * 7);
    return [x * len * (1 + 0.03 * Math.sin(a * 2 + 1)), y, c * box * wide * 0.5 * lerp(0.35, 1, end) * bump + 0.008 * Math.sin(x * 7),
      mix(mix(L.glazeDeep, L.glazeBright, clamp(s * 0.8 + 0.25)), L.glazeChar, clamp(tip * 0.85 + spot * 0.75))];
  });
}

// A slice of char siu lying on y = 0, `len` long, cut across the strip: flat underside
// toward +z, rounded back toward -z where the red glaze is thickest and charred in
// places. Pale brown meat with streaks of fat, roasted darker just under the glaze.
function charSiuSlice(len, seed) {
  const R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU, n = 16, outline = [], glaze = [], tint = [];
  for (let i = 0; i < n; i++) {
    const a = -(i / n) * TAU, si = Math.sin(a), k = 1 + 0.06 * Math.sin(a * 2 + p1) + 0.05 * Math.sin(a * 3 + p2);
    outline.push([Math.cos(a) * len * 0.5 * k, (si > 0 ? Math.pow(si, 0.6) : si) * len * 0.3 * k]);
    glaze.push(len * (0.07 - 0.035 * si));
    tint.push(mix(L.glazeBright, L.glazeChar, clamp(Math.sin(a * 3 + p3) * 1.8 - 0.3) * clamp(0.75 - si * 0.6)));
  }
  const thick = len * 0.11, slice = cutSlice(outline, thick, L.meat, (i) => tint[i], { inset: (i) => glaze[i], bevel: len * 0.03, heart: lighten(L.meat, 0.16) });
  const streak = (x, z, l, ry) => paintFn(sph(len * l, 7, 3).scale(1, 0.05, 0.16).rotateY(ry).translate(len * x, thick, len * z), () => L.fat);
  return merge([slice, streak(-0.14, -0.05, 0.17, 0.3 + R() * 0.3), streak(0.15, 0.07, 0.15, -0.2 - R() * 0.4)]);
}

// A fried tofu puff resting on y = 0: a puffed-up cube with a wrinkled, blistered skin, gold
// where it swells and brown along the edges and in the dents. fine = false: for the small ones that fly.
function taupokGeo(size, seed, fine = true) {
  const R = rng(seed), h = size * 0.7, geo = fine ? sph(1, 22, 14) : sph(1, 14, 8), pos = geo.attributes.position, tone = [];
  const o = [R() * 9, R() * 9, R() * 9], q = size / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const box = Math.pow(Math.abs(x) ** 7 + Math.abs(y) ** 7 + Math.abs(z) ** 7, -1 / 7); // the ball blown up into a cube
    const blister = 0.8 * Math.sin(x * 6 + o[0]) * Math.cos(z * 6.4 + o[1]) + 0.6 * Math.sin((x + y) * 11 + o[2]) * Math.cos((z - y) * 9 + o[0]), sunk = 0.07 * Math.max(0, box - 1.12);
    const k = box * (1 + 0.045 * blister) - sunk;
    tone.push(clamp((box - 1.12) * 2.4) * 0.75 + 0.5 * clamp(-blister - 0.1));
    pos.setXYZ(i, x * k * q, y * box * (1 + 0.05 * blister * (y > 0)) * h / 2 + h / 2, z * k * q);
  }
  geo.computeVertexNormals();
  return paintFn(geo, (x, y, z, i) => (tone[i] < 0.5 ? mix(L.taupokLight, K.taupok, tone[i] * 2) : mix(K.taupok, L.taupokDark, clamp(tone[i] * 2 - 1))));
}

// A tofu puff with its top cut off: fried skin outside, inside a white sponge that is mostly
// holes (large and uneven: a bread cube has none).
function puffHalf(g, s, x, z, turn, seed) {
  const h = s * 0.6, cut = [], R = rng(seed), holes = [], at = { p: [x, FLOOR, z], r: [0.14, turn, 0] };
  for (let i = 0; i < 20; i++) { const a = -(i / 20) * TAU, c = Math.cos(a), k = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), 7) + Math.pow(Math.abs(k), 7), -1 / 7) * (1 + 0.03 * Math.sin(a * 5 + seed)); cut.push([c * q * s * 0.5, k * q * s * 0.49]); }
  g.add(part(cutSlice(cut, h, 0xffffff, (i) => mix(K.taupok, L.taupokDark, 0.35 + 0.35 * Math.sin(i * 2.1 + seed)), { inset: s * 0.07, bevel: s * 0.05 }), null, 'soft', at));
  [[-0.17, -0.2, 0.12], [0.19, -0.13, 0.1], [0.02, 0.12, 0.125], [-0.24, 0.12, 0.075], [0.27, 0.2, 0.085], [-0.13, 0.3, 0.06], [0.03, -0.31, 0.05], [0.02, -0.08, 0.045], [0.13, 0.32, 0.05], [0.33, 0.02, 0.04]].forEach(([fx, fz, r]) => {
    holes.push(paintFn(sph(s * r, 9, 3).scale(1.15, 0.05, 0.8).rotateY(R() * 3).translate(fx * s, h, fz * s), (px, py, pz) => (Math.hypot(px - fx * s, pz - fz * s) < s * r * 0.72 ? L.taupokHole : L.taupokInside)));
  });
  g.add(part(merge(holes), null, 'matte', at));
}

// A glass of red tea on a white saucer.
function teaGlass(g, k, x, z) {
  const r = 0.056 * k, h = 0.07, A = L.tehLight, rim = 0xf4fbfb;
  const cup = group([], { p: [x, FLOOR, z] });
  cup.add(part(lathe([[0, 0, 0xffffff], [r * 0.9, 0, 0xffffff], [r * 1.42, 0.012, 0xffffff], [r * 1.38, 0.016, 0xffffff], [0, 0.008, 0xffffff]], 22), null, 'gloss'));
  cup.add(part(lathe([[r * 0.7, 0.012, L.tehDeep], [r * 0.95, h * 0.8, A], [r * 0.95, h * 0.8, rim], [r, h, rim], [r * 0.93, h + 0.002, rim], [r * 0.9, h * 0.86, A]], 22), null, 'gloss'));
  cup.add(part(liquid(r * 0.92, h * 0.86, (f) => mix(L.tehRed, A, Math.pow(f, 4) * 0.8), 3, 20), null, 'soft'));
  g.add(cup);
}

// The surface of a liquid in a round vessel: radius r at height y, colour(f, angle).
const liquid = (r, y, colour, rings = 4, seg = 24) => sheet(r, () => y, (x, yy, z, f) => colour(f, Math.atan2(z, x)), { rings, seg, skirt: 0 });

/* ----------------------------------------------- pieces of the tray pictures */

// What pale food lies in, so that it stands out: a plastic basket that lines the tray, floor
// and four low walls in one strong colour. Food stands on y = FLOOR.
const FLOOR = 0.012;
function basket(g, w, d, color, h = 0.046) {
  const wall = 0.014, deep = darken(color, 0.3), rim = lighten(color, 0.16);
  g.add(part(rbox(w, FLOOR, d, 0.004, 1), deep, 'soft', { p: [0, FLOOR / 2, 0] }));
  for (const side of [-1, 1]) {
    g.add(part(rbox(wall, h, d, 0.005, 1), color, 'soft', { p: [side * (w / 2 - wall / 2), h / 2, 0] }));
    g.add(part(rbox(w, h, wall, 0.005, 1), color, 'soft', { p: [0, h / 2, side * (d / 2 - wall / 2)] }));
    g.add(part(rbox(wall + 0.008, 0.008, d, 0.003, 1), rim, 'soft', { p: [side * (w / 2 - wall / 2), h, 0] }));
    g.add(part(rbox(w, 0.008, wall + 0.008, 0.003, 1), rim, 'soft', { p: [0, h, side * (d / 2 - wall / 2)] }));
  }
}

// A flat board or cloth that covers the tray floor; the top is at y = FLOOR.
const mat = (g, w, d, color, kind = 'soft') => g.add(part(rbox(w * 0.99, FLOOR, d * 0.99, 0.005, 1), color, kind, { p: [0, FLOOR / 2, 0] }));

// A pointed leaf lying along x with its stalk end at the origin: two halves that fold down
// from a pale rib. bow bends it sideways, lift raises the tip.
function leafGeo(len, wide, color, { rib = lighten(color, 0.1), bow = 0, lift = 0, seg = 7, full = 0.45 } = {}) {
  const pos = [], col = [], idx = [], c = new THREE.Color(color), r = new THREE.Color(rib), e = new THREE.Color(darken(color, 0.22));
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, half = (wide / 2) * Math.pow(Math.sin(Math.PI * clamp(t < full ? 0.12 + 0.38 * (t / full) : 0.5 + 0.5 * ((t - full) / (1 - full)))), 0.8);
    const x = t * len, y = lift * t * t + 0.006, z = bow * Math.sin(t * Math.PI * 0.5) ** 2;
    pos.push(x, y - half * 0.3, z - half, x, y, z - half * 0.14, x, y, z + half * 0.14, x, y - half * 0.3, z + half);
    for (const k of [e, r, r, c]) col.push(k.r, k.g, k.b);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A sprig of curry leaves along x: a stem with pairs of small pointed leaves.
function currySprig(len, pairs = 4) {
  const geos = [], m = new THREE.Matrix4(), dark = [0x17591a, 0x104a18, 0x1f6a20];
  geos.push(paintGrad(sweep([[-len * 0.5, 0.004, 0], [0, 0.008, len * 0.03], [len * 0.36, 0.004, 0]], { rx: 0.004, radial: 4, tubular: 6 }), 0x6f9a3a, 0x86b04a, 'y'));
  for (let i = 0; i < pairs; i++) for (const side of [-1, 1]) {
    const x = lerp(-len * 0.36, len * 0.24, i / (pairs - 1)), L0 = len * lerp(0.34, 0.27, i / (pairs - 1));
    geos.push(leafGeo(L0, L0 * 0.46, dark[(i + (side > 0 ? 1 : 0)) % 3], { seg: 4 }).applyMatrix4(m.makeRotationY(-side * 1.02).setPosition(x, 0.003, side * 0.003)));
  }
  geos.push(leafGeo(len * 0.27, len * 0.13, dark[0], { seg: 4 }).applyMatrix4(m.makeTranslation(len * 0.34, 0.003, 0)));
  return merge(geos);
}

// One roasted coffee bean lying on its round back along x: the crease looks up.
function beanGeo(len) {
  const g = sph(len / 2, 12, 7), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (len / 2), y = pos.getY(i) / (len / 2), z = pos.getZ(i) / (len / 2);
    const groove = y > 0.1 ? Math.exp(-((z - 0.12 * Math.sin(x * 3)) ** 2) * 22) * (1 - x * x) : 0;
    pos.setXYZ(i, x * len * 0.5, (y > 0 ? y * 0.3 - groove * 0.17 : y * 0.26) * len + len * 0.26, z * len * 0.36);
  }
  g.computeVertexNormals();
  return paintFn(g, (x, y, z) => {
    const u = x / (len / 2), v = z / (len * 0.36), line = Math.abs(v - 0.12 * Math.sin(u * 3)) < 0.17 && y > len * 0.2;
    return line ? L.beanCrease : mix(L.beanDark, L.bean, clamp(y / (len * 0.5)));
  });
}

/* ------------------------------------------------------------------ piles */

// Drawn for one glance at 62 px, where a name tag may cover the front edge: few, large
// pieces, each with a silhouette nothing else on this counter has, and the one clue that
// names the thing. Every pile brings its own ground, so no two trays share colour and shape.
const PILES = {
  // thick slices of white bread with a brown crust, in a blue baker's basket
  bread(g, w, d) {
    basket(g, w, d, G.basketBlue);
    const R = rng(5), W = Math.min(w, d) * 0.8, H = d * 0.57, t = 0.026;
    const lay = (i, heel, x, z, lean) => {
      // pivot on the bottom edge of the slice
      const slice = part(breadSlice(W, H, t, heel), null, 'soft', { p: [0, 0, -H / 2], r: [0, (R() - 0.5) * 0.14, 0] });
      g.add(group([slice], { p: [x, FLOOR + i * t + Math.sin(lean) * 0.004, z], r: [lean, 0, 0] }));
    };
    const back = -d / 2 + H + 0.012;
    lay(0, true, 0.006, back, 0);
    lay(1, false, -0.01, back - 0.002, 0);
    lay(0, false, 0.008, back + 0.054, 0.56);
    lay(0, false, -0.006, back + 0.108, 0.6);
  },
  // what kaya is made of: a tied bunch of pandan leaves along the back, half a coconut, and an
  // open jar of the green-gold jam with the knife in it
  kaya(g, w, d) {
    const k = Math.min(w, d) / 0.33;
    mat(g, w, d, G.plateLime);
    [[-0.40, -0.02, 0x1f7a26], [-0.345, 0.02, 0x2b8f2c], [-0.27, 0.0, 0x187020], [-0.2, 0.035, 0x329a30]].forEach(([fz, bow, c], i) => {
      g.add(part(leafGeo(0.32 * k, 0.05 * k, c, { bow: bow * k, lift: 0.012, full: 0.25, rib: 0x8fd05a }), null, 'matte', { p: [-w * 0.49, FLOOR + 0.008 + 0.006 * (i % 2), fz * d], r: [0, 0.05 - i * 0.03, 0] }));
    });
    g.add(part(rbox(0.018, 0.036, 0.1 * k, 0.008, 1), L.pandanTie, 'soft', { p: [-w * 0.3, FLOOR + 0.012, -d * 0.31] }));
    // half a coconut, its white hollow turned to the cook
    const r = 0.074 * k, nut = lathe([[0, 0, L.husk], [r * 0.6, 0.006, L.husk], [r * 0.95, r * 0.5, L.husk], [r, r * 0.86, L.huskLight], [r * 0.9, r * 0.9, L.huskLight], [r * 0.9, r * 0.9, 0xffffff], [r * 0.62, r * 0.84, 0xffffff], [r * 0.5, r * 0.5, 0xdfe6dc], [0, r * 0.3, 0xc6d2c8]], 22);
    g.add(part(nut, null, 'soft', { p: [w * 0.26, FLOOR + 0.012, d * 0.06], r: [0.25, 0, 0.12] }));
    // the jar
    const jr = 0.096 * k, jh = 0.092, at = [-w * 0.18, FLOOR, d * 0.13], J = 0xdfeee6;
    g.add(part(lathe([[0, 0, L.kayaDeep], [jr * 0.92, 0, L.kayaDeep], [jr, 0.012, L.kayaDeep], [jr, jh * 0.76, L.kayaGreen], [jr * 0.9, jh * 0.84, J], [jr * 0.98, jh * 0.88, J], [jr * 0.98, jh, J], [jr * 0.88, jh + 0.004, 0xffffff], [jr * 0.86, jh * 0.86, J]], 24), null, 'gloss', { p: at }));
    const swirl = (x, z, f) => Math.sin(Math.atan2(z, x) * 2 + f * 8);
    const jam = sheet(jr * 0.87, (x, z, f) => jh * 0.9 + 0.022 * (1 - f * f) + 0.005 * swirl(x, z, f) * Math.sin(f * Math.PI), (x, y, z, f) => mix(mix(L.kayaGreen, L.kayaGold, clamp(swirl(x, z, f)) * 0.75), L.kayaDeep, clamp(-swirl(x, z, f)) * 0.55), { rings: 6, seg: 24, skirt: 0.004 });
    g.add(part(jam, null, 'soft', { p: at }));
    // butter knife standing in it, its blade smeared with jam
    g.add(group([
      part(rbox(0.12, 0.006, 0.034, 0.002, 1), lighten(C.steel, 0.3), 'metal', { p: [0.04, 0, 0] }),
      part(blob(0.028, { squash: 0.4, amp: 0.25, seed: 3, ws: 8, hs: 5 }), L.kayaGreen, 'soft', { p: [0.0, 0.006, 0.0], s: [1.3, 1, 0.8] }),
      part(rbox(0.1, 0.02, 0.032, 0.008, 1), C.woodDark, 'soft', { p: [0.145, 0, 0] }),
    ], { p: [at[0] - 0.01, jh + 0.032, at[2] - 0.004], r: [0.2, -0.42, 0.06] }));
  },
  // a stick of butter half out of its foil, two pats cut off
  butter(g, w, d) {
    const k = Math.min(w, d) / 0.33, bw = 0.27 * k, bh = 0.076, bd = 0.125 * k;
    const crumple = (x, z) => Math.sin(x * 60 + 1) * Math.cos(z * 52 + 2);
    // the opened foil: silver, its creased edge turned up
    const foil = sheet((a) => Math.pow(Math.pow(Math.abs(Math.cos(a)) / (w * 0.495), 8) + Math.pow(Math.abs(Math.sin(a)) / (d * 0.495), 8), -1 / 8),
      (x, z, f) => 0.006 + 0.003 * crumple(x, z) + 0.02 * Math.pow(f, 5) * (0.5 + 0.5 * crumple(x * 0.4, z * 0.4)),
      (x, y, z, f) => mix(L.foil, L.foilShade, clamp(0.5 - 0.5 * crumple(x, z)) * 0.9), { rings: 5, seg: 24, skirt: 0.004 });
    g.add(part(foil, null, 'soft'));
    const stick = group([part(paintGrad(rbox(bw, bh, bd, 0.01, 2), L.butterShade, K.butter, 'y', 0.6), null, 'soft', { p: [0, bh / 2, 0] })], { p: [-w * 0.02, 0.01, -d * 0.19], r: [0, 0.1, 0] });
    // paper still on the left end
    stick.add(part(rbox(bw * 0.44, bh + 0.01, bd + 0.012, 0.012, 2), L.butterPaper, 'soft', { p: [-bw * 0.3, bh / 2 + 0.001, 0] }));
    stick.add(part(rbox(bw * 0.09, bh + 0.016, bd + 0.018, 0.01, 1), 0xffffff, 'soft', { p: [-bw * 0.32, bh / 2 + 0.001, 0] }));
    g.add(stick);
    [[-0.17, 0.26, 0.1], [0.21, 0.25, -0.16]].forEach(([fx, fz, ry], i) => {
      g.add(part(butterPat(bd * 0.98, bd * 0.86, 0.024), null, 'soft', { p: [fx * w, 0.028 + i * 0.003, fz * d], r: [0.12, ry, 0] }));
    });
  },
  // loose crinkly egg noodles in a pink basket, a lock of them lifted by chopsticks
  noodle(g, w, d) {
    basket(g, w, d, G.basketPink);
    const [bed, strands] = noodleTangle(w - 0.05, d - 0.05, 23, 28);
    g.add(part(bed, null, 'soft'), part(strands, null, 'soft'));
    // the chopsticks lie across the right front edge; the lock hangs over them
    const from = [w * 0.5, 0.075, d * 0.34], to = [-w * 0.2, 0.118, -d * 0.1], lock = [];
    for (const s of [-1, 1]) g.add(part(sweep([[from[0], from[1], from[2] + s * 0.02], [to[0], to[1], to[2] + s * 0.007]], { rx: (t) => lerp(0.0105, 0.007, t), radial: 6, tubular: 2 }), C.lanternRed, 'gloss'));
    for (let i = 0; i < 8; i++) {
      const t = lerp(0.52, 0.93, i / 7), cx = lerp(from[0], to[0], t), cy = lerp(from[1], to[1], t), cz = lerp(from[2], to[2], t), pts = [];
      for (let j = 0; j <= 10; j++) { const s = j / 5 - 1, wob = 0.005 * Math.sin(j * 1.8 + i); pts.push([cx + s * 0.036 + wob, cy + 0.012 - 0.062 * s * s, cz - s * 0.078 * (1 + 0.1 * Math.sin(i * 2)) + wob]); }
      lock.push(strand(pts, 0.0155, 0.01, NOODLE_TONES[i % 2], 0.55));
    }
    g.add(part(merge(lock), null, 'soft'));
  },
  // plump wontons with ruffled frills, and an open wrapper with its ball of pink filling, in a
  // purple basket
  wonton(g, w, d) {
    basket(g, w, d, G.basketPurple);
    const k = Math.min(w, d) / 0.33, at = [-w * 0.2, FLOOR, d * 0.23];
    const skin = sheet((a) => 0.068 * k * Math.pow(Math.pow(Math.abs(Math.cos(a)), 9) + Math.pow(Math.abs(Math.sin(a)), 9), -1 / 9), (x, z, f) => 0.006 + 0.003 * Math.sin(x * 40 + 1) * Math.cos(z * 44) + 0.01 * f ** 6, (x, y, z, f) => mix(L.wontonFloured, L.wontonShade, f ** 5 * 0.35), { rings: 4, seg: 24, skirt: 0.004 });
    g.add(part(skin, null, 'soft', { p: at, r: [0, 0.12, 0] }), part(blob(0.041 * k, { squash: 0.62, amp: 0.16, seed: 9, ws: 14, hs: 8 }), L.mince, 'soft', { p: [at[0], FLOOR + 0.024, at[2]] }));
    // chopped spring onion in it: meat, not a yolk
    for (const [dx, dz] of [[-0.018, -0.006], [0.004, 0.014], [0.017, -0.009], [-0.004, -0.02]]) g.add(part(rbox(0.011 * k, 0.005, 0.006 * k, 0.001, 1), C.leaf, 'soft', { p: [at[0] + dx * k, FLOOR + 0.047 - 14 * (dx * dx + dz * dz), at[2] + dz * k], r: [dz * 20, dx * 90, 0] }));
    [[-0.225, -0.13, -0.12, 1.62], [0.225, -0.14, 0.1, 1.62], [0.23, 0.31, 0.16, 1.42]].forEach(([fx, fz, turn, s], i) => {
      g.add(part(wontonGeo(41 + i), null, 'soft', { p: [fx * w, FLOOR, fz * d], r: [0, Math.PI / 2 - turn, 0], s: s * k }));
    });
  },
  // a roasted strip on its hook, dark red and charred, and slices of it with a red rim and
  // pale streaky meat, on a chopping board
  charsiu(g, w, d) {
    const R = rng(37), k = Math.min(w, d) / 0.33, len = 0.162 * k;
    mat(g, w, d, C.woodLight);
    for (const z of [-0.3, 0.02, 0.33]) g.add(part(rbox(w * 0.96, 0.002, 0.004, 0.0005, 1), C.wood, 'soft', { p: [0, FLOOR + 0.001, z * d] }));
    g.add(part(charSiuStrip(0.26 * k, 0.108 * k), null, 'gloss', { p: [w * 0.07, FLOOR, -d * 0.25], r: [0, 0.05, 0] }));
    g.add(part(rod([[-w * 0.26, 0.05, -d * 0.25], [-w * 0.36, 0.085, -d * 0.25], [-w * 0.45, 0.07, -d * 0.23], [-w * 0.45, 0.05, -d * 0.12], [-w * 0.38, 0.045, -d * 0.09]], 0.0075), lighten(C.steel, 0.3), 'metal'));
    // slices fallen over like dominoes toward the right, cut faces up
    for (let i = 0; i < 4; i++) {
      const slice = part(charSiuSlice(len, 50 + i), null, 'soft', { r: [0, Math.PI / 2 + (R() - 0.5) * 0.16, 0] });
      g.add(group([slice], { p: [(i - 1.45) * 0.07 * k, FLOOR + 0.014 + (i ? 0.004 : 0), d * 0.2], r: [0, 0, i ? 0.32 : 0.1] }));
    }
  },
  // a white coffee-shop cup of black coffee among big roasted beans
  kopi(g, w, d) {
    const k = Math.min(w, d) / 0.33, R = rng(7), geos = [], m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    mat(g, w, d, G.sack, 'matte');
    const beans = [[-0.4, 0.36, 0.5], [-0.2, 0.41, -0.3], [0.02, 0.36, 0.9], [0.2, 0.41, 0.1], [0.4, 0.37, -0.7], [0.32, 0.2, 0.5], [0.42, 0.02, 1.3], [-0.43, 0.14, 1.2], [0.4, -0.2, 0.6], [0.41, -0.4, -0.4], [0.2, -0.42, 0.2], [-0.43, -0.4, 0.8]];
    beans.forEach(([fx, fz, ry]) => geos.push(beanGeo(0.066 * k * lerp(0.95, 1.08, R())).applyMatrix4(m.compose(new THREE.Vector3(fx * w, FLOOR, fz * d), q.setFromEuler(e.set((R() - 0.5) * 0.5, ry, 0)), one))));
    g.add(part(merge(geos), null, 'gloss'));
    // thick white cup with a green band
    const r = 0.1 * k, h = 0.1, at = [-w * 0.06, FLOOR, -d * 0.1], W = 0xffffff, B = L.cupGreen;
    g.add(part(lathe([[0, 0, W], [r * 0.6, 0, W], [r * 0.64, 0.01, W], [r * 0.86, h * 0.42, W], [r * 0.9, h * 0.5, W], [r * 0.9, h * 0.5, B], [r * 0.97, h * 0.76, B], [r * 0.97, h * 0.76, W], [r, h, W], [r * 0.97, h + 0.005, W], [r * 0.85, h, W], [r * 0.82, h * 0.7, W]], 28), null, 'gloss', { p: at }));
    g.add(part(liquid(r * 0.845, h - 0.012, (f, a) => mix(mix(L.kopiBlack, L.kopiShine, 0.5 * clamp(1.6 * Math.cos(a + 2.3) - 0.8) * Math.sin(f * Math.PI) ** 2), L.crema, Math.pow(f, 9) * 0.9)), null, 'soft', { p: at }));
    g.add(part(sweep([[at[0] + r * 0.88, h * 0.95, at[2]], [at[0] + r * 1.35, h * 0.92, at[2] + 0.004], [at[0] + r * 1.42, h * 0.55, at[2] + 0.006], [at[0] + r * 0.88, h * 0.36, at[2]]], { rx: 0.012, ry: 0.01, radial: 7, tubular: 9 }), W, 'gloss'));
  },
  // a round teapot with its lid on, and a glass of red tea
  teh(g, w, d) {
    const k = Math.min(w, d) / 0.33, T = G.potTeal, T0 = darken(G.potTeal, 0.28), T1 = lighten(G.potTeal, 0.18);
    mat(g, w, d, G.linen, 'matte');
    // leaning back a little, so that belly, lid and knob all show from above
    const pot = group([], { p: [-w * 0.065, FLOOR + 0.01, -d * 0.08], r: [-0.3, 0, 0] }), r = 0.106 * k;
    pot.add(part(lathe([[0, 0, T0], [r * 0.6, 0, T0], [r * 0.9, 0.02, T], [r, 0.046, T], [r * 0.93, 0.07, T], [r * 0.72, 0.088, T1], [r * 0.7, 0.089, 0xfff6e0], [r * 0.66, 0.093, 0xfff6e0], [r * 0.64, 0.094, T], [r * 0.4, 0.106, T1], [0, 0.11, T1]], 26), null, 'gloss'));
    pot.add(part(sph(0.018 * k, 10, 7), 0xfff6e0, 'gloss', { p: [0, 0.122, 0] }));
    pot.add(part(paintGrad(sweep([[-r * 0.85, 0.034, 0], [-r * 1.25, 0.05, 0], [-r * 1.42, 0.085, 0], [-r * 1.7, 0.104, 0]], { rx: (t) => lerp(0.024, 0.0125, t), radial: 8, tubular: 9 }), T0, T1, 'y'), null, 'gloss'));
    pot.add(part(sweep([[r * 0.86, 0.078, 0], [r * 1.35, 0.09, 0], [r * 1.5, 0.056, 0], [r * 1.3, 0.024, 0], [r * 0.88, 0.024, 0]], { rx: 0.011, radial: 7, tubular: 12 }), T, 'gloss'));
    g.add(pot);
    teaGlass(g, k, w * 0.27, d * 0.2);
  },
  // a tin of condensed milk lying open, a cow on its label, the thick white milk running out
  milk(g, w, d) {
    const k = Math.min(w, d) / 0.33, r = 0.064 * k, len = 0.2 * k, turn = -0.5, S = C.steelDark, S1 = C.steel, Rd = L.tinRed, Wh = 0xffffff, M = 0xfffdf6;
    mat(g, w, d, G.trayBlue);
    // the pool, and the stream from the mouth of the tin down into it
    const pool = (a) => k * (0.086 + 0.013 * Math.sin(a * 3 + 0.6) + 0.007 * Math.sin(a * 5));
    g.add(part(sheet(pool, (x, z, f) => 0.005 + 0.014 * (1 - f ** 4), M, { rings: 4, seg: 30, skirt: 0.006 }), null, 'gloss', { p: [w * 0.24, FLOOR, d * 0.2] }));
    // tin and cow share a frame: x along the tin toward its mouth, y up
    const tin = group([], { p: [-w * 0.12, FLOOR + r + 0.004, -d * 0.12], r: [0, turn, 0] });
    tin.add(part(lathe([[0, 0, S], [r * 0.95, 0, S], [r * 1.05, 0.002, S], [r * 1.05, 0.014, S], [r, 0.016, Rd], [r, 0.04 * k, Rd], [r, 0.04 * k, Wh], [r, len - 0.04 * k, Wh], [r, len - 0.04 * k, Rd], [r, len - 0.016, Rd],
      [r * 1.05, len - 0.014, S], [r * 1.05, len, S], [r * 0.96, len + 0.002, S1], [r * 0.9, len - 0.004, S], [r * 0.88, len - 0.012, M], [0, len - 0.012, M]], 26), null, 'gloss', { p: [-len / 2, 0, 0], r: [0, 0, -Math.PI / 2] }));
    tin.add(part(sweep([[len * 0.42, -r * 0.1, 0], [len * 0.54, -r * 0.3, 0.004], [len * 0.68, -r * 0.86, 0.008]], { rx: (t) => lerp(0.042, 0.05, t) * k, ry: 0.012, radial: 8, tubular: 6 }), M, 'gloss'));
    const eye = (x) => part(sph(0.0055, 6, 5), 0x1a1210, 'soft', { p: [x, 0.012, -0.004] });
    const ear = (side) => part(sph(0.015, 8, 5), L.cowBrown, 'soft', { p: [side * 0.036, -0.002, -0.012], s: [1.2, 0.35, 0.6], r: [0, -side * 0.3, side * 0.2] });
    tin.add(group([
      part(sph(0.034, 12, 8), Wh, 'soft', { s: [0.86, 0.3, 1] }), part(sph(0.021, 10, 6), L.cowPink, 'soft', { p: [0, 0.006, 0.023], s: [1.25, 0.4, 0.8] }),
      part(sph(0.017, 8, 6), L.cowBrown, 'soft', { p: [-0.013, 0.007, -0.012], s: [0.9, 0.35, 1.2] }), eye(-0.013), eye(0.013), ear(-1), ear(1),
    ], { p: [0, r * 0.94, r * 0.34], r: [0.35, -turn * 0.7, 0], s: 1.2 * k }));
    g.add(tin);
  },
  // a pot of orange curry broth: red oil in drops, a sprig of curry leaves, the ladle in
  curry(g, w, d) {
    const k = Math.min(w, d) / 0.33, r = 0.145 * k, h = 0.096, I = L.potDark, I1 = lighten(L.potDark, 0.22);
    g.add(part(lathe([[0, 0, I], [r * 0.9, 0, I], [r * 0.97, 0.008, I], [r, h - 0.006, I], [r * 1.05, h, I1], [r * 1.03, h + 0.006, I1], [r * 0.95, h, I1], [r * 0.94, h - 0.02, I]], 28), null, 'soft'));
    for (const side of [-1, 1]) g.add(part(torus(0.03, 0.01, 6, 10, Math.PI), I1, 'soft', { p: [side * r * 0.99, h - 0.01, 0], r: [Math.PI / 2, 0, -side * Math.PI / 2] }));
    const R0 = r * 0.945, y = h - 0.014, R = rng(43);
    g.add(part(liquid(R0, y, (f, a) => mix(mix(L.curryLight, L.curryBright, clamp(0.5 + 0.5 * Math.sin(a * 2 - f * 5))), K.curryOil, Math.pow(f, 9) * 0.8), 6, 26), null, 'matte'));
    [[0.05, 0.86], [0.32, 0.8], [1.45, 0.84], [1.75, 0.76], [2.0, 0.86], [3.35, 0.86], [3.7, 0.8], [4.75, 0.84], [5.05, 0.78]].forEach(([a, f], i) => {
      const size = lerp(0.007, 0.015, R()) * k;
      g.add(part(sheet(size, () => y + 0.002, (px, py, pz, q) => (q > 0.8 ? L.oil : L.oilRed), { rings: 2, seg: 10, skirt: 0, cx: Math.cos(a) * R0 * f, cz: Math.sin(a) * R0 * f }), null, 'matte'));
    });
    g.add(part(currySprig(0.21 * k), null, 'matte', { p: [-r * 0.18, y + 0.006, -r * 0.05], r: [0, 0.75, 0] }));
    // ladle: a steel cup in the broth, its handle over the rim toward the cook's right
    const at = [r * 0.36, y + 0.004, r * 0.36], S = lighten(C.steel, 0.3), lr = 0.042 * k;
    g.add(part(lathe([[0, -0.02, S], [lr * 0.7, -0.012, S], [lr, 0.006, S], [lr * 0.95, 0.011, S], [lr * 0.86, 0.004, S]], 16), null, 'metal', { p: at }));
    g.add(part(liquid(lr * 0.88, 0.005, () => L.curryLight, 1, 14), null, 'soft', { p: at }));
    g.add(part(rod([[lr * 0.8, 0.008, 0], [lr * 1.8, 0.024, 0], [lr * 3.3, 0.034, 0]], 0.009, 0.005, 5), S, 'metal', { p: at, r: [0, 0.35, 0] }));
  },
  // big golden tofu puffs on a dark green plate, one cut open: white and spongy inside
  taupok(g, w, d) {
    mat(g, w, d, G.plateGreen);
    const k = Math.min(w, d) / 0.33, s = 0.138 * k;
    [[0.23, -0.25, -0.2, 14], [-0.23, 0.2, 0.12, 25], [0.24, 0.19, 0.2, 8]].forEach(([fx, fz, ry, seed]) => g.add(part(taupokGeo(s, seed), null, 'soft', { p: [fx * w, FLOOR, fz * d], r: [0, ry, 0] })));
    puffHalf(g, s * 1.04, -w * 0.23, -d * 0.23, 0.14, 7);
  },
};

export const INGREDIENT_IDS = Object.keys(PILES);

// The raw ingredient filling a tray whose inner floor is w x d. Origin: centre of the
// tray floor (y = 0); everything is 0.05-0.13 high so it shows above the 0.07 tray rim.
export function pile(id, { w = 0.33, d = 0.33 } = {}) {
  const build = PILES[id];
  if (!build) throw new Error('unknown ingredient: ' + id);
  const g = group([], null, 'pile-' + id);
  build(g, w, d);
  g.userData.ingredient = id;
  return bake(g);
}

/* ------------------------------------------------------------------- bits */

// A liquid on its way into the pot or the cup: a glossy splash, `color` in the middle
// thinning to `edge`, with a few flying drops.
function splash(g, color, edge, seed, drops = color) {
  const R = rng(seed);
  g.add(part(sheet(splat(0.09, seed, 0.2), (x, z, f) => 0.014 * (1 - f * f) + 0.003, (x, y, z, f) => mix(color, edge, Math.pow(f, 2.5) * 0.75), { rings: 3, seg: 24, skirt: 0.003 }), null, 'gloss'));
  for (let i = 0; i < 4; i++) {
    const a = R() * TAU + i * 1.6, rho = lerp(0.082, 0.094, R()), size = lerp(0.009, 0.015, R());
    g.add(part(sph(size, 6, 4), drops, 'gloss', { p: [Math.cos(a) * rho, size * 0.55, Math.sin(a) * rho], s: [1, 0.55, 1] }));
  }
}

// A paste dropped off a spoon: a tall soft dollop with a curl on top and a few drops.
function dollop(g, color, light, seed) {
  const R = rng(seed), ph = R() * TAU;
  const top = (x, z, f) => 0.004 + 0.04 * Math.pow(1 - f * f, 0.8) + 0.008 * Math.sin(Math.atan2(z, x) * 2 + f * 8 + ph) * Math.sin(f * Math.PI);
  g.add(part(sheet(splat(0.08, seed, 0.1), top, (x, y, z, f) => mix(light, color, clamp(0.75 - 0.5 * Math.sin(Math.atan2(z, x) * 2 + f * 8 + ph) + f * f * 0.4)), { rings: 4, seg: 22, skirt: 0.004 }), null, 'gloss'));
  for (let i = 0; i < 3; i++) {
    const a = R() * TAU + i * 2.1, rho = lerp(0.086, 0.096, R()), size = lerp(0.009, 0.013, R());
    g.add(part(sph(size, 6, 4), color, 'gloss', { p: [Math.cos(a) * rho, size * 0.6, Math.sin(a) * rho], s: [1, 0.6, 1] }));
  }
}

const BITS = {
  bread: (g, seed) => g.add(part(breadSlice(0.155, 0.15, 0.024), null, 'soft', { r: [0, (rng(seed)() - 0.5) * 0.8, 0] })),
  kaya: (g, seed) => dollop(g, mix(K.kaya, L.kayaGreen, 0.4), L.kayaGold, seed),
  butter: (g, seed) => g.add(part(butterPat(0.13, 0.1, 0.022), null, 'soft', { p: [0, 0.011, 0], r: [0, (rng(seed)() - 0.5) * 1.2, 0] })),
  kopi: (g, seed) => splash(g, K.kopi, L.kopiShine, seed),
  // in flight teh is the dark one and curry the two-coloured one: they must not be mixed up
  teh: (g, seed) => splash(g, L.tehDeep, K.teh, seed, mix(K.teh, L.tehDeep, 0.5)),
  milk: (g, seed) => splash(g, lighten(K.milk, 0.3), L.milkShade, seed),
  noodle(g, seed) {
    const [bed, strands] = noodleTangle(0.17, 0.17, seed, 18, { top: 0.03, big: 0.065, small: 0.025, wide: 0.011 });
    g.add(part(bed, null, 'soft'), part(strands, null, 'soft'));
  },
  wonton(g, seed) {
    const R = rng(seed), a0 = R() * TAU;
    for (let i = 0; i < 3; i++) {
      const a = a0 + (i / 3) * TAU;
      // frills toward the middle, so the three plump ends make the outline
      g.add(part(wontonGeo(seed * 5 + i, false), null, 'soft', { p: [Math.cos(a) * 0.064, 0, Math.sin(a) * 0.064], r: [0, -a + Math.PI + (R() - 0.5) * 0.4, 0], s: 0.86 }));
    }
  },
  charsiu(g, seed) {
    const R = rng(seed), fan = group([], { r: [0, (R() - 0.5) * 0.8, 0] });
    // three slices fallen over like dominoes, each resting on the last
    for (let i = 0; i < 3; i++) fan.add(part(charSiuSlice(0.12, seed * 3 + i), null, 'gloss', { p: [(i - 1) * 0.034, i ? 0.015 : 0, (i - 1) * 0.03 - 0.004], r: [i ? 0.3 : 0, 0.25 + (R() - 0.5) * 0.2, 0] }));
    g.add(fan);
  },
  curry: (g, seed) => splash(g, K.curry, L.curryLight, seed, L.curryOilDeep),
  taupok(g, seed) {
    const R = rng(seed), a0 = R() * TAU;
    for (let i = 0; i < 3; i++) {
      const a = a0 + (i / 3) * TAU;
      g.add(part(taupokGeo(0.078, seed * 7 + i, false), null, 'soft', { p: [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05], r: [0, R() * TAU, 0] }));
    }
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

// Viewer helper (dev/viewer.html): a pile in the stage-2 tray.
export function _devTray(id) {
  const t = tray({ w: 0.40, d: 0.40 }), p = pile(id);
  p.position.y = t.userData.foodY;
  return group([t, p], null, 'devTray');
}
