// Raw ingredients of stage 2 (茶室): what lies in the twelve steel trays and what
// flies from a tray into a station.
//   pile(id)        the raw ingredient filling a tray
//   bits(id, seed)  the handful that is thrown into the pot / onto the grill / into the cup
// Same contract and conventions as food.js (stage 1). The twelfth tray, egg, is food.js's.
//
// Reading distance: a tray is 60 px wide on a phone, so every tray is ONE idea in two or
// three colours: a silhouette (slices, tins, a pot with a spout) plus the ingredient's
// own colour. Liquids are told apart by their vessel as much as by their colour: kopi is
// black in a steel pot with a long spout, teh is red-amber in a jade enamel teapot,
// curry is orange in a wide two-eared pot.
import { THREE, C, rng, lerp, clamp, TAU, part, group, bake, merge, sweep, blob, sph, rbox, lathe, torus, paintFn, paintGrad, mix, darken, lighten } from './kit.js';
import { tray } from './cookware.js';

// Base colours from the stage-2 colour sheet. The cooked versions of these ingredients
// (another module) start from exactly the same values, so raw and cooked match.
const K = {
  crumb: 0xfff1d0, crust: 0xc98a3c, kaya: 0xa9852a, butter: 0xffdf6b,
  kopi: 0x2b1a10, teh: 0xb5521e, milk: 0xfff4dc,
  noodle: 0xf0c64f, wontonSkin: 0xf6e6c0, wontonFill: 0xe9a79a,
  glaze: 0xb8322a, charSiu: 0xdc8f6e, curry: 0xd9601e, curryOil: 0xb42b12, taupok: 0xc98f38,
};

// Shades and vessel colours neither the sheet nor the kit palette has.
const L = {
  crumbEdge: 0xf3dcab, crustDark: 0xa86a28,
  kayaLight: 0xc79c38, kayaDeep: 0x74561a,
  butterShade: 0xf0c243, waxPaper: 0xfdf9ee, waxPaperShade: 0xe3dccb,
  kopiShine: 0x6a4124, crema: 0xc49a62,
  tehLight: 0xe88a32, tehDeep: 0x6e2a0e,
  jade: 0x43b28c, jadeDark: 0x2c8a69, enamelCream: 0xfff6e0, enamelNavy: 0x27477f,
  tinRed: 0xd8281f, tinWhite: 0xfffaf0, milkShade: 0xf0dcb4,
  noodleLight: 0xfbe08a, noodleFloured: 0xfdf0c0, noodleShade: 0xa87a1e,
  wontonShade: 0xdcc494,
  glazeChar: 0x5e1410, leaf: 0x1f6b36, leafRib: 0x4f9a4a,
  curryLight: 0xf7a838, curryOilDeep: 0x9a1f0c, curryLeaf: 0x3d7d33,
  taupokLight: 0xe6b556, taupokDark: 0x9c6420, taupokInside: 0xfff3d2,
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

// A portion of thin egg noodles twisted into a nest of radius r lying on y = 0: a ring
// with a dip in the middle. Returns [bed, strands] geometries.
function noodleNest(r, h, seed, loops = 14) {
  const R = rng(seed), geos = [];
  const field = (x, z) => {
    const q = Math.hypot(x, z) / r;
    return h * (q < 0.5 ? lerp(0.5, 1, q * 2 * q * 2) : Math.sqrt(Math.max(0, 1 - ((q - 0.5) / 0.5) ** 2)));
  };
  for (let k = 0; k < loops; k++) {
    // outer loops first, each next one smaller and lying higher; every loop winds inward a little
    const u = k / (loops - 1), rad = r * lerp(1.0, 0.3, Math.pow(u, 1.25)) * lerp(0.97, 1.03, R());
    const squeeze = lerp(0.82, 1, R()), turn = R() * TAU, ph = R() * TAU, a0 = R() * TAU;
    const ox = (R() - 0.5) * r * 0.14, oz = (R() - 0.5) * r * 0.14, co = Math.cos(turn), si = Math.sin(turn);
    const steps = Math.round(lerp(9, 18, rad / r)), pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, a = a0 + t * TAU * 1.15, rr = rad * (1 - 0.12 * t) * (1 + 0.07 * Math.sin(a * 3 + ph));
      const px = Math.cos(a) * rr, pz = Math.sin(a) * rr * squeeze;
      let x = ox + px * co - pz * si, z = oz + px * si + pz * co;
      const over = Math.hypot(x, z) / (r * 0.965);
      if (over > 1) { x /= over; z /= over; } // stay on the bed
      pts.push([x, field(x, z) + 0.002 + 0.012 * u + 0.003 * Math.sin(a * 2 + ph), z]);
    }
    // a dusting of flour: every third strand is pale
    const tone = k % 3 === 1 ? L.noodleFloured : k % 3 === 2 ? L.noodleLight : K.noodle;
    geos.push(strand(pts, r * 0.095, r * 0.07, tone));
  }
  // the bed's edge comes down to the floor, so no nest ever looks hollow from the side
  const bed = sheet(r * 0.985, (x, z) => field(x, z) * 0.9, (x, y, z, f) => mix(darken(L.noodleShade, 0.2), L.noodleShade, f * f), { rings: 3, seg: 14, skirt: field(r * 0.985, 0) * 0.9 });
  return [bed, merge(geos)];
}

// A raw wonton lying on y = 0, its belly on the origin: a ball of pink filling showing
// through the skin, sitting in the four corners of its square wrapper. The two corners
// behind it (toward +x) are gathered into a longer, goldfish-like tail.
// fine = false: half the triangles, for the small ones that fly.
function wontonGeo(seed, fine = true) {
  const R = rng(seed), ph = R() * TAU, r = 0.031;
  const seen = mix(K.wontonSkin, K.wontonFill, 0.72);
  const belly = blob(r, { squash: 0.86, amp: 0.1, seed, ws: fine ? 10 : 8, hs: fine ? 6 : 5 });
  belly.translate(0, r * 0.95, 0);
  // the filling shows where the skin is stretched thin: over the top of the belly
  paintFn(belly, (x, y) => mix(K.wontonSkin, seen, clamp((y - r * 0.95) / (r * 0.6))));
  const corner = (a) => Math.pow(Math.abs(Math.cos(2 * a + 0.5 * Math.sin(a + ph))), 2.5);
  const reach = (a) => 0.62 + 0.3 * Math.cos(a); // longer behind the belly
  const wrapper = sheet((a) => r * (1.12 + reach(a) * corner(a)),
    (x, z, f) => { const a = Math.atan2(z, x); return 0.004 + f * f * (0.008 + 0.03 * corner(a) * reach(a)); },
    (x, y, z, f) => mix(L.wontonShade, lighten(K.wontonSkin, 0.3), clamp(f * 1.8 - 0.75)), { rings: 2, seg: fine ? 20 : 12, skirt: 0.004 });
  return merge([belly, wrapper]);
}

// A slice of char siu lying on y = 0, `len` long, cut across the strip: flat underside
// toward +z, rounded back toward -z where the red glaze is thickest and charred in
// places. Pink-brown meat, roasted darker just under the glaze.
function charSiuSlice(len, seed) {
  const R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU, n = 14, outline = [], glaze = [], tint = [];
  for (let i = 0; i < n; i++) {
    const a = -(i / n) * TAU, si = Math.sin(a), k = 1 + 0.06 * Math.sin(a * 2 + p1) + 0.05 * Math.sin(a * 3 + p2);
    outline.push([Math.cos(a) * len * 0.5 * k, (si > 0 ? Math.pow(si, 0.6) : si) * len * 0.3 * k]);
    glaze.push(len * (0.055 - 0.035 * si));
    tint.push(mix(K.glaze, L.glazeChar, clamp(Math.sin(a * 3 + p3) * 1.4 - 0.5) * clamp(0.4 - si)));
  }
  return cutSlice(outline, len * 0.11, mix(K.charSiu, K.glaze, 0.3), (i) => tint[i], { inset: (i) => glaze[i], bevel: len * 0.03, heart: K.charSiu });
}

// A fried tofu puff resting on y = 0: a pillow with paler, sunken faces and darker edges.
function taupokGeo(size, seed) {
  const R = rng(seed), h = size * 0.66, geo = rbox(size, h, size, size * 0.2, 1), pos = geo.attributes.position;
  const o = [R() * 9, R() * 9], dark = new THREE.Color(L.taupokDark);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (size / 2), y = pos.getY(i) / (h / 2), z = pos.getZ(i) / (size / 2);
    // pinch every face in toward its middle, like a cushion
    const dent = 1 - 0.09 * (Math.max(0, 1 - x * x) + Math.max(0, 1 - y * y) + Math.max(0, 1 - z * z) - 1);
    pos.setXYZ(i, pos.getX(i) * dent, pos.getY(i) * dent + h / 2, pos.getZ(i) * dent);
  }
  geo.computeVertexNormals();
  return paintFn(geo, (x, y, z) => {
    const edge = Math.hypot(x / (size / 2), (y - h / 2) / (h / 2), z / (size / 2)) / 1.5; // 0 face centre .. 1 corner
    const patch = 0.12 * Math.sin(x * 70 + o[0]) * Math.cos(z * 70 + o[1]);
    return _c.set(mix(L.taupokLight, K.taupok, clamp(edge * 1.7 - 0.45 + patch))).lerp(dark, clamp(edge * 2.6 - 1.7));
  });
}

// The surface of a liquid in a round vessel: radius r at height y, colour(f, angle).
const liquid = (r, y, colour, rings = 4, seg = 24) => sheet(r, () => y, (x, yy, z, f) => colour(f, Math.atan2(z, x)), { rings, seg, skirt: 0 });

/* ------------------------------------------------------------------ piles */

const PILES = {
  // two slices lying flat on the loaf's heel, two more leaning on them and facing the cook
  bread(g, w, d) {
    const R = rng(5), W = w * 0.76, H = d * 0.57, t = 0.025;
    const lay = (i, heel, x, z, lean) => {
      // pivot on the bottom edge of the slice
      const slice = part(breadSlice(W, H, t, heel), null, 'soft', { p: [0, 0, -H / 2], r: [0, (R() - 0.5) * 0.16, 0] });
      g.add(group([slice], { p: [x, i * t + Math.sin(lean) * 0.004, z], r: [lean, 0, 0] }));
    };
    const back = -d / 2 + H + 0.004;
    lay(0, true, 0.006, back, 0);
    lay(1, false, -0.012, back - 0.004, 0);
    lay(0, false, 0.01, back + 0.062, 0.58);
    lay(0, false, -0.006, back + 0.118, 0.61);
  },
  // a white enamel bowl of glossy kaya, navy lip, with the butter knife standing in it
  kaya(g, w, d) {
    const r = Math.min(w, d) * 0.43, h = 0.082, W = L.enamelCream, N = L.enamelNavy;
    g.add(part(lathe([
      [0, 0, W], [0.45 * r, 0, W], [0.48 * r, 0.01, W], [0.72 * r, 0.3 * h, W], [0.94 * r, 0.74 * h, W], [0.985 * r, h - 0.008, W],
      [0.985 * r, h - 0.008, N], [r, h, N], [0.985 * r, h + 0.005, N], [0.95 * r, h - 0.002, N], [0.95 * r, h - 0.002, W], [0.86 * r, 0.6 * h, W],
    ], 32), null, 'gloss'));
    const y = h * 0.68, R0 = r * 0.89;
    // stirred into a swirl: ridges catch the light, valleys go deep brown-green
    const swirl = (x, z, f) => Math.sin(Math.atan2(z, x) * 2 + f * 9);
    const top = (x, z, f) => y + 0.03 * (1 - f * f) + 0.005 * swirl(x, z, f) * Math.sin(f * Math.PI);
    g.add(part(sheet(R0, top, (x, yy, z, f) => mix(mix(K.kaya, L.kayaLight, clamp(swirl(x, z, f)) * 0.6), L.kayaDeep, clamp(-swirl(x, z, f)) * 0.8 + Math.pow(f, 5) * 0.3), { rings: 6, seg: 24, skirt: 0.004 }), null, 'gloss'));
    // butter knife: round-nosed blade stuck in the jam, wooden handle resting on the rim toward the cook's right
    const knife = group([
      part(rbox(0.13, 0.005, 0.034, 0.002, 1), lighten(C.steel, 0.3), 'metal', { p: [0.04, 0, 0] }),
      part(blob(0.02, { squash: 0.45, amp: 0.25, seed: 3, ws: 8, hs: 5 }), K.kaya, 'gloss', { p: [0.035, 0.005, 0.002] }),
      part(rbox(0.1, 0.018, 0.03, 0.008, 1), C.wood, 'soft', { p: [0.15, 0, 0] }),
    ], { p: [-0.01, y + 0.03, 0.0], r: [0.25, -0.62, 0.3] });
    g.add(knife);
  },
  // a block of butter on its waxed paper, three pats cut off the end
  butter(g, w, d) {
    const crumple = (x, z) => Math.sin(x * 60 + 1) * Math.cos(z * 52 + 2);
    const paper = sheet((a) => Math.pow(Math.pow(Math.abs(Math.cos(a)) / (w * 0.49), 6) + Math.pow(Math.abs(Math.sin(a)) / (d * 0.49), 6), -1 / 6),
      (x, z, f) => 0.006 + 0.002 * crumple(x, z) + 0.022 * Math.pow(f, 5) * (0.5 + 0.5 * crumple(x * 0.4, z * 0.4)),
      (x, y, z, f) => mix(L.waxPaper, L.waxPaperShade, clamp(0.5 - 0.5 * crumple(x, z)) * 0.8), { rings: 4, seg: 24, skirt: 0.004 });
    g.add(part(paper, null, 'soft'));
    const bw = w * 0.62, bh = 0.078, bd = d * 0.4;
    const block = paintGrad(rbox(bw, bh, bd, 0.012, 2), L.butterShade, K.butter, 'y', 0.6);
    g.add(part(block, null, 'soft', { p: [-w * 0.1, 0.008 + bh / 2, -d * 0.17], r: [0, 0.14, 0] }));
    // the pats fell over side by side like dominoes, cut faces up
    [[-0.27, 0.22, 0.1], [-0.02, 0.25, -0.14], [0.24, 0.21, 0.2]].forEach(([fx, fz, ry], i) => {
      g.add(part(butterPat(bh * 0.95, bd * 0.95, 0.02), null, 'soft', { p: [fx * w, 0.02 + i * 0.004, fz * d], r: [0, ry, 0.12] }));
    });
  },
  // the steel kopi pot: long spout from the base, black handle, black coffee to the brim
  kopi(g, w, d) {
    const k = Math.min(w, d) / 0.33, cx = 0.022 * k, cz = -0.012 * k, h = 0.126, S0 = C.steelDark, S1 = lighten(C.steel, 0.35);
    const P = (pts) => pts.map(([r, y, c]) => [r * k, y, c]);
    const body = lathe(P([[0, 0, S0], [0.1, 0, S0], [0.106, 0.006, S0], [0.102, 0.03, C.steel], [0.086, h - 0.012, S1], [0.091, h - 0.003, S1], [0.087, h, S1], [0.08, h - 0.005, C.steelDark], [0.078, h - 0.03, C.steelDark]]), 28);
    g.add(part(body, null, 'metal', { p: [cx, 0, cz] }));
    const surface = liquid(0.0795 * k, h - 0.014, (f, a) => mix(mix(K.kopi, L.kopiShine, 0.85 * clamp(1.6 * Math.cos(a + 2.3) - 0.6) * Math.sin(f * Math.PI) ** 2), L.kopiShine, Math.pow(f, 8) * 0.8));
    g.add(part(surface, null, 'gloss', { p: [cx, 0, cz] }));
    // froth left by the pour, against the far wall
    const R = rng(7);
    for (let i = 0; i < 4; i++) {
      const a = -1.5 + i * 0.3 + R() * 0.1, rr = 0.066 * k;
      g.add(part(sph(lerp(0.006, 0.01, R()), 7, 4), mix(L.crema, 0xffffff, R() * 0.3), 'gloss', { p: [cx + Math.cos(a) * rr, h - 0.013, cz + Math.sin(a) * rr], s: [1, 0.5, 1] }));
    }
    const spoutAt = 2.5, handleAt = spoutAt + Math.PI;
    g.add(part(sweep(around(spoutAt, [[0.09 * k, 0.028], [0.13 * k, 0.04], [0.165 * k, 0.082], [0.196 * k, 0.112]], cx, cz), { rx: (t) => lerp(0.019, 0.0095, t), ry: (t) => lerp(0.019, 0.0095, t), radial: 8, tubular: 9 }), S1, 'metal'));
    g.add(part(rod(around(handleAt, [[0.084 * k, h - 0.02], [0.125 * k, h - 0.012], [0.14 * k, h - 0.05], [0.122 * k, 0.04], [0.098 * k, 0.034]], cx, cz), 0.006, 0.013), C.charcoal, 'soft'));
  },
  // a squat jade enamel teapot, lid off: red-amber tea
  teh(g, w, d) {
    const k = Math.min(w, d) / 0.33, cx = 0.012 * k, cz = -0.012 * k, h = 0.108, J = L.jade, J0 = L.jadeDark, W = L.enamelCream, N = L.enamelNavy;
    const P = (pts) => pts.map(([r, y, c]) => [r * k, y, c]);
    const body = lathe(P([
      [0, 0, J0], [0.07, 0, J0], [0.078, 0.006, J0], [0.112, 0.03, J], [0.124, 0.056, J], [0.114, 0.084, J], [0.096, h - 0.008, J],
      [0.094, h - 0.006, N], [0.096, h, N], [0.09, h + 0.002, N], [0.086, h - 0.002, N], [0.086, h - 0.002, W], [0.09, h - 0.03, W],
    ]), 28);
    g.add(part(body, null, 'gloss', { p: [cx, 0, cz] }));
    // tea is clear: deep in the middle, glowing amber where the pot wall shows through
    const surface = liquid(0.089 * k, h - 0.016, (f, a) => mix(mix(K.teh, L.tehDeep, 0.25 + 0.55 * (1 - f * f)), L.tehLight, Math.pow(f, 6) * 0.5 + 0.3 * clamp(1.6 * Math.cos(a + 2.3) - 0.8) * Math.sin(f * Math.PI)));
    g.add(part(surface, null, 'gloss', { p: [cx, 0, cz] }));
    const spoutAt = 2.5, handleAt = spoutAt + Math.PI;
    const spout = sweep(around(spoutAt, [[0.1 * k, 0.04], [0.14 * k, 0.05], [0.158 * k, 0.082], [0.176 * k, 0.1]], cx, cz), { rx: (t) => lerp(0.026, 0.014, t), ry: (t) => lerp(0.026, 0.014, t), radial: 8, tubular: 8 });
    g.add(part(paintGrad(spout, J0, J, 'y'), null, 'gloss'));
    g.add(part(rod(around(handleAt, [[0.1 * k, 0.088], [0.14 * k, 0.094], [0.156 * k, 0.062], [0.14 * k, 0.03], [0.108 * k, 0.03]], cx, cz), 0.009, 0.014, 8), J, 'gloss'));
  },
  // three open tins of condensed milk, a spoon standing in the front one
  milk(g, w, d) {
    const k = Math.min(w, d) / 0.33, r = 0.07 * k, h = 0.092, S = lighten(C.steel, 0.2), Rd = L.tinRed, Wh = L.tinWhite;
    const tinAt = (x, z, drip) => {
      const can = lathe([
        [0, 0, S], [r * 1.03, 0, S], [r * 1.03, 0.01, S], [r, 0.011, Rd], [r, 0.034, Rd], [r, 0.034, Wh], [r, 0.058, Wh], [r, 0.058, Rd], [r, h - 0.011, Rd],
        [r * 1.03, h - 0.01, S], [r * 1.03, h - 0.002, S], [r * 0.97, h, S], [r * 0.92, h - 0.004, S], [r * 0.92, h - 0.03, S],
      ], 18);
      g.add(part(can, null, 'gloss', { p: [x, 0, z] }));
      // thick milk, heaped a little
      const top = sheet(r * 0.925, (px, pz, f) => h - 0.016 + 0.012 * (1 - f * f), (px, py, pz, f) => mix(lighten(K.milk, 0.5), L.milkShade, Math.pow(f, 3) * 0.7), { rings: 2, seg: 18, skirt: 0, cx: x, cz: z });
      g.add(part(top, null, 'gloss'));
      if (drip != null) {
        // a run of milk over the edge and down the label, at angle `drip`
        const pts = around(drip, [[r * 0.8, h - 0.008], [r * 1.0, h + 0.004], [r * 1.07, h - 0.012], [r * 1.045, h - 0.05]], x, z);
        g.add(part(sweep(pts, { rx: (t) => lerp(0.016, 0.011, t), ry: 0.006, radial: 6, tubular: 8 }), lighten(K.milk, 0.4), 'gloss'));
        g.add(part(sph(0.013, 8, 6), lighten(K.milk, 0.4), 'gloss', { p: [pts[3][0], pts[3][1], pts[3][2]], s: [1, 1.3, 0.7] }));
      }
    };
    tinAt(-0.088 * k, -0.074 * k, 1.9);
    tinAt(0.088 * k, -0.068 * k, null);
    tinAt(0.002 * k, 0.084 * k, 0.9);
    // spoon handle leaning out of the front tin toward the cook's right
    g.add(part(rod([[0.0, h - 0.012, 0.085 * k], [0.05 * k, h + 0.01, 0.072 * k], [0.115 * k, h + 0.028, 0.054 * k], [0.142 * k, h + 0.03, 0.046 * k]], 0.009, 0.004), lighten(C.steel, 0.3), 'metal'));
  },
  // four nests of thin egg noodles, dusted with flour
  noodle(g, w, d) {
    const R = rng(23), r = Math.min(w, d) * 0.245;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => {
      const [bed, strands] = noodleNest(r, 0.062, 31 + i * 7);
      const at = { p: [sx * w * 0.242 + (R() - 0.5) * 0.008, 0, sz * d * 0.242 + (R() - 0.5) * 0.008], r: [0, R() * TAU, 0] };
      g.add(part(bed, null, 'soft', at), part(strands, null, 'soft', at));
    });
  },
  // three rows of plump wontons on a dark wooden board
  wonton(g, w, d) {
    const R = rng(29), k = Math.min(w, d) / 0.33;
    g.add(part(rbox(w * 0.97, 0.022, d * 0.97, 0.008, 1), C.woodDark, 'soft', { p: [0, 0.011, 0] }));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      g.add(part(wontonGeo(41 + i * 3 + j), null, 'soft', { p: [(i - 1) * w * 0.3 - 0.008 * k, 0.022, (j - 1) * d * 0.3 + 0.004 * k], r: [0, 0.6 + (R() - 0.5) * 0.6, 0], s: k * lerp(1.0, 1.1, R()) }));
    }
  },
  // two columns of slices on a banana leaf, each slice leaning on the one behind it so
  // that its cut face looks up at the cook
  charsiu(g, w, d) {
    const R = rng(37), len = w * 0.43, tall = len * 0.6;
    g.add(part(sheet((a) => Math.pow(Math.pow(Math.abs(Math.cos(a)) / (w * 0.49), 5) + Math.pow(Math.abs(Math.sin(a)) / (d * 0.48), 5), -0.2),
      () => 0.006, (x, y, z) => mix(L.leafRib, L.leaf, clamp(Math.abs(z) / d * 9)), { rings: 2, seg: 20, skirt: 0.004 }), null, 'soft'));
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      // pivot on the lower long edge of the slice
      const slice = part(charSiuSlice(len, 50 + side * 10 + i), null, 'gloss', { p: [0, 0, -tall / 2], r: [0, (R() - 0.5) * 0.2, 0] });
      const z = -d / 2 + tall + 0.006 + (i ? 0.012 + i * d * 0.135 : 0);
      g.add(group([slice], { p: [side * w * 0.245 + (R() - 0.5) * 0.016, 0.008, z], r: [i ? 0.62 : 0.06, side * 0.1, 0] }));
    }
  },
  // a wide steel pot of curry broth, red oil stirred into a swirl, ladle in
  curry(g, w, d) {
    const r = Math.min(w, d) * 0.41, h = 0.102;
    const pot = lathe([[0, 0], [r * 0.9, 0], [r * 0.97, 0.008], [r, h - 0.006], [r * 1.05, h], [r * 1.03, h + 0.006], [r * 0.95, h], [r * 0.94, h - 0.02]], 28);
    g.add(part(paintGrad(pot, C.steelDark, lighten(C.steel, 0.2), 'y'), null, 'metal'));
    for (const side of [-1, 1]) g.add(part(torus(0.026, 0.008, 6, 10, Math.PI), C.steelDark, 'metal', { p: [side * r * 1.04, h - 0.012, 0], r: [Math.PI / 2, 0, side * Math.PI / 2] }));
    // orange broth, lighter where it is stirred up; the red chilli oil is drawn out into a two-armed swirl
    const R0 = r * 0.945, swirl = (f, a) => Math.sin(a * 2 - f * 7);
    const broth = liquid(R0, h - 0.016, (f, a) => {
      const s = swirl(f, a), oil = clamp(s * 2.4 - 0.9) * clamp(Math.sin(f * Math.PI) * 2);
      return mix(mix(mix(K.curry, L.curryLight, clamp(0.35 - s)), L.curryOilDeep, oil), K.curryOil, Math.pow(f, 8) * 0.8);
    }, 8, 28);
    g.add(part(broth, null, 'gloss'));
    const R = rng(43);
    // curry leaves riding the swirl
    for (let i = 0; i < 3; i++) {
      const a = 0.8 + i * 2.1 + R() * 0.4, rho = R0 * lerp(0.35, 0.72, R());
      g.add(part(sph(0.017, 6, 4), L.curryLeaf, 'gloss', { p: [Math.cos(a) * rho, h - 0.015, Math.sin(a) * rho], r: [0, R() * TAU, 0], s: [1, 0.2, 0.45] }));
    }
    // ladle: handle rising out of the broth and over the rim toward the cook's right, hooked end
    const handle = rod([[0, -0.01, 0], [r * 0.6, 0.014, 0], [r * 1.2, 0.032, 0], [r * 1.36, 0.036, 0], [r * 1.42, 0.02, 0]], 0.009, 0.006, 5);
    g.add(part(handle, lighten(C.steel, 0.25), 'metal', { p: [r * 0.05, h - 0.016, r * 0.15], r: [0, 0.55, 0] }));
  },
  // a jumble of golden puffs, two cut open to show the white sponge inside
  taupok(g, w, d) {
    const R = rng(47), s = Math.min(w, d) * 0.3, h = s * 0.66;
    const puff = (x, y, z, ry, tilt = 0) => g.add(part(taupokGeo(s * lerp(0.94, 1.04, R()), Math.floor(R() * 99)), null, 'soft', { p: [x, y, z], r: [tilt, ry, tilt * 0.6] }));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) puff((i - 1) * w * 0.315 + (R() - 0.5) * 0.012, 0, (j - 1) * d * 0.315 + (R() - 0.5) * 0.012, (R() - 0.5) * 0.5);
    puff(-w * 0.17, h * 0.8, -d * 0.14, 0.5, 0.1);
    puff(w * 0.16, h * 0.8, -d * 0.18, -0.3, -0.08);
    // halves: the cut face looks up at the cook
    const half = (x, y, z, ry) => {
      const cut = [[-s * 0.5, s * 0.33], [s * 0.5, s * 0.33], [s * 0.5, -s * 0.33], [-s * 0.5, -s * 0.33]];
      g.add(part(cutSlice(cut, s * 0.5, L.taupokInside, K.taupok, { inset: s * 0.07, bevel: s * 0.06, heart: lighten(L.taupokInside, 0.5) }), null, 'soft', { p: [x, y, z], r: [0.42, ry, 0] }));
    };
    half(-w * 0.03, h * 0.72, d * 0.14, 0.25);
    half(w * 0.22, h * 0.68, d * 0.2, -0.4);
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
  kaya: (g, seed) => dollop(g, K.kaya, L.kayaLight, seed),
  butter: (g, seed) => g.add(part(butterPat(0.13, 0.1, 0.022), null, 'soft', { p: [0, 0.011, 0], r: [0, (rng(seed)() - 0.5) * 1.2, 0] })),
  kopi: (g, seed) => splash(g, K.kopi, L.kopiShine, seed),
  // in flight teh is the dark one and curry the two-coloured one: they must not be mixed up
  teh: (g, seed) => splash(g, L.tehDeep, K.teh, seed, mix(K.teh, L.tehDeep, 0.5)),
  milk: (g, seed) => splash(g, lighten(K.milk, 0.3), L.milkShade, seed),
  noodle(g, seed) {
    const [bed, strands] = noodleNest(0.1, 0.06, seed, 9);
    g.add(part(bed, null, 'soft'), part(strands, null, 'soft'));
  },
  wonton(g, seed) {
    const R = rng(seed), a0 = R() * TAU;
    for (let i = 0; i < 3; i++) {
      const a = a0 + (i / 3) * TAU;
      // tails toward the middle, so the three plump ends make the outline
      g.add(part(wontonGeo(seed * 5 + i, false), null, 'soft', { p: [Math.cos(a) * 0.058, 0, Math.sin(a) * 0.058], r: [0, -a + Math.PI + (R() - 0.5) * 0.5, 0], s: 0.95 }));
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
      g.add(part(taupokGeo(0.078, seed * 7 + i), null, 'soft', { p: [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05], r: [0, R() * TAU, 0] }));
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
