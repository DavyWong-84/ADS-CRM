// Raw ingredients of stage 4 (酒楼): what lies in ten of the twelve steel trays and what
// flies from a tray into the wok, onto the roasting spit, into the steamer or onto the
// cold platter.
//   pile(id)        the raw ingredient filling a tray
//   bits(id, seed)  the handful that is thrown into a station
// Same contract and conventions as food.js (stage 1). The other two trays (butter and
// prawn) are kopiraw.js's and food.js's.
//
// Reading distance: at six columns a tray is 60 px wide on a phone and its front edge is
// under the name tag, so every tray is ONE idea: a few large pieces, the clue that names the
// thing, and a ground of its own colour (the same as the tag, game/data-restaurant.js):
//   duck                       neck, orange bill and webbed feet, blue basin: not a chicken
//   porkstrip / salmon         pink meat with a band of white fat and the butcher's pig, brown board  <->
//                              orange slices with arrow-shaped lines, lemon, teal plate
//   glaze / kamheong           a tin of clear amber drawn out on chopsticks, an ear of barley  <->
//                              a thick stone mortar of brown paste, its club, a chilli and leaves
//   crackers / butter          thin blistered golden sheets on red lacquer  <->  smooth pale blocks
//   curryleaf                  leaflets in pairs along a stem, on a pale sieve
//   crab / buns / veg          the only claws, the only pink peaches, the only rainbow
// Food is only ever seen from above, so heaps, liquids, leaves and slices are open top
// surfaces (sheet / ribbon / lattice below), as in food.js.
import { THREE, C, rng, lerp, clamp, TAU, part, group, place, bake, merge, sweep, box, cyl, sph, rbox, lathe, paintFn, paintGrad, mix, darken, lighten } from './kit.js';
import { tray } from './cookware.js';

// Base colours from the stage-4 colour sheet. The cooked versions of these ingredients
// (another module) start from the same values, so raw and cooked match.
const S = {
  curryLeaf: 0x2f7d32, birdChilli: 0xd8362b,
  crabShell: 0x5d6b5a, crabLeg: 0x9fb0b5, crabMeat: 0xf6ead8,
  kamHeong: 0x8a5a22, glaze: 0xe2a13a,
  bunDough: 0xfbeee6, bunBlush: 0xf48fb1, bunLeaf: 0x66bb6a,
  carrot: 0xf28c28, radish: 0xf5f1e6, green: 0x7cb342, red: 0xc2185b, purple: 0x7b3fa0,
  salmonStripe: 0xfbd3c1, cracker: 0xf2b53a,
};

// Shades, highlights and prop colours neither the sheet nor the kit palette has.
const L = {
  curryLight: 0x4f9f3c, curryDark: 0x1c5a26, curryStem: 0xa9bb5a, chilliCap: 0x4f9a3a, chilliDark: 0xa81f1a,
  shellLight: 0x8b9a80, shellDark: 0x3c463c, shellRim: 0xa9b294, clawPale: 0xcfd6c8, clawTip: 0x33302c, legJoint: 0x6f8288, crabGill: 0xdcdcd0,
  pasteLight: 0x8f4a18, pasteDark: 0x42200c, pasteMid: 0x7a3f14, pasteFleckRed: 0xd8321f, pasteFleckGreen: 0x3f7d2c, pasteGround: 0xe2c08a,
  duckLight: 0xfbe6d6, duckShade: 0xd9a48c, duckFold: 0xc98f7a, duckBill: 0xff9a1f, duckBillDark: 0xd9650c, duckEye: 0x1c1512,
  porkDeep: 0xe05f70, porkPink: 0xf9929b, porkFat: 0xfff3ea, porkRind: 0xe9b184, pigPink: 0xffa9bd, pigDark: 0xe85f86, pigEye: 0x2a1a1c,
  syrup: 0xd98a0c, syrupDeep: 0x7a3a02, syrupShine: 0xffc52e, glazeDeep: 0x9a4f06, glazeShine: 0xf7b93c, glazeGlint: 0xffe9b0, tinGreen: 0x2f8f5b, barley: 0xf7dc84, barleyDark: 0xb88a34,
  bunShade: 0xe3cfc4, bunCrease: 0xe0668c, bunTip: 0xf0306f, bunLeafDark: 0x3f9647,
  salmonRaw: 0xfb7340, salmonDeep: 0xd9481c, lemon: 0xf5c518, lemonFlesh: 0xffdf3f, lemonPith: 0xfffbe6,
  crackerLight: 0xffd873, crackerDark: 0xc47d16, crackerShade: 0x8f5a0e,
  // what the food lies in: strong plain grounds
  basinBlue: 0x2b84ea, enamelRim: 0x5a606a, enamelPale: 0xa9cfe4, basketPink: 0xe04a9c, basketPinkDark: 0x7d2350, basketPurple: 0x5a349c, basketPurpleDark: 0x2c1650,
  plateTeal: 0x12a8a0, lacquer: 0x2a2028, lacquerRed: 0xd8281f, board: 0x7d4c26, walnut: 0x4a2a1c, sieve: 0xe9d49c,
  granite: 0x77757c, graniteDark: 0x47454c, graniteLight: 0xa9a7ae,
};

// The five yee sang heaps, left to right: ordered so that neighbours contrast.
const VEG = [S.carrot, S.purple, S.radish, S.red, S.green];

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
// Irregular round outline for splashes: lobes that reach out to radius r at most.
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

// Move an object so that the middle of its footprint is over the origin (bits are thrown
// and spun around their origin).
function centred(o) {
  const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
  o.position.x -= c.x; o.position.z -= c.z;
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
// shred of carrot, a drip. w: width (number or fn(t)), h: height of the crown, shape:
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

// A patch draped over a height field, top side only: a mound of paste, the surface of a
// glaze, crushed ice, a cloth. area: footprint; height(x, z, f) and color(x, y, z, f) get
// f = 0 at the centre .. 1 at the edge. The outline drops by `skirt` so the patch has a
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

// A small hand-built surface seen from above: `rows` rows of m vertices each,
// verts = [[x, y, z, colour], ...] row after row. Every triangle is turned to face up.
function lattice(verts, m) {
  const pos = [], col = [], idx = [], rows = verts.length / m;
  for (const [x, y, z, hex] of verts) { _col.set(hex); pos.push(x, y, z); col.push(_col.r, _col.g, _col.b); }
  const tri = (a, b, c) => {
    const A = verts[a], B = verts[b], D = verts[c];
    const up = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]); // y of (B - A) x (D - A)
    if (up >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; tri(a, a + 1, a + m); tri(a + 1, a + m + 1, a + m); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Many small ribbon-like things (make(R, i) returns one geometry lying along x through
// the origin) strewn over a height field; later ones lie up to `rise` higher. turn(R)
// gives each its heading (default: any). One mesh.
function strew(make, surf, area, { n = 8, seed = 1, lift = 0.003, rise = 0.006, kind = 'soft', phase = 0, inner = 0, outer = 0.85, turn = null } = {}) {
  const R = rng(seed), geos = [], m = new THREE.Matrix4(), holder = new THREE.Object3D();
  spots(n, area, R, { phase, inner, outer }).forEach((s, i) => {
    sit(holder, surf, s.x, s.z, { ry: turn ? turn(R) : s.ry, lift: lift + rise * (i / Math.max(1, n - 1)) });
    m.compose(holder.position, holder.quaternion, holder.scale);
    geos.push(make(R, i).applyMatrix4(m));
  });
  return part(merge(geos), null, kind);
}

// Push whatever sticks out of the box |x - cx| <= hw, |z| <= hd back in: loose shreds
// are held in by the tray walls and by the next heap instead of passing through them.
function confine(mesh, hw, hd, cx = 0) {
  const pos = mesh.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, clamp(pos.getX(i), cx - hw, cx + hw), pos.getY(i), clamp(pos.getZ(i), -hd, hd));
  return mesh;
}

// A plastic basin, a basket or a square plate that lines the tray: floor and four low walls in one
// strong colour, the ground its food stands out on (as in food.js). Food stands on y = FLOOR.
const FLOOR = 0.012;
function basin(g, w, d, color, { h = 0.045, floor = darken(color, 0.3), rim = lighten(color, 0.16), kind = 'soft' } = {}) {
  const wall = 0.014;
  g.add(part(rbox(w, FLOOR, d, 0.004, 1), floor, kind, { p: [0, FLOOR / 2, 0] }));
  for (const side of [-1, 1]) {
    g.add(part(rbox(wall, h, d, 0.005, 1), color, kind, { p: [side * (w / 2 - wall / 2), h / 2, 0] }));
    g.add(part(rbox(w, h, wall, 0.005, 1), color, kind, { p: [0, h / 2, side * (d / 2 - wall / 2)] }));
    g.add(part(rbox(wall + 0.008, 0.008, d, 0.003, 1), rim, kind, { p: [side * (w / 2 - wall / 2), h, 0] }));
    g.add(part(rbox(w, 0.008, wall + 0.008, 0.003, 1), rim, kind, { p: [0, h, side * (d / 2 - wall / 2)] }));
  }
}

/* ----------------------------------------------------------------- pieces */

// A sprig of curry leaves growing from (x, z) toward `heading`, draped over a height
// field: a thin stem with pointed leaflets in pairs and one at the tip. Returns the
// geometries { stem, leaves: [...] }. leaf: size of the leaflets.
function currySprig(x, z, heading, len, surf, R, pairs = 5, leaf = 1) {
  const dx = Math.cos(heading), dz = Math.sin(heading), bow = (R() - 0.5) * len * 0.14;
  const at = (t, up = 0) => {
    const px = x + dx * len * t - dz * bow * Math.sin(t * Math.PI), pz = z + dz * len * t + dx * bow * Math.sin(t * Math.PI);
    return [px, surf(px, pz) + up, pz];
  };
  const stem = ribbon([at(0, 0.004), at(0.5, 0.012), at(1, 0.01)], { w: 0.009, h: 0.006, seg: 4, color: L.curryStem, taper: 0.7, shade: 0.25 });
  const leaves = [];
  const leaflet = (t, turn, ll) => {
    const [bx, by, bz] = at(t, 0.006), th = heading + turn, lx = Math.cos(th), lz = Math.sin(th), tone = R(), tx = bx + lx * ll, tz = bz + lz * ll;
    // lance-shaped: widest a third of the way out, then a long point
    const width = (u) => ll * 0.56 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.75) + 0.003;
    leaves.push(ribbon([[bx, by, bz], [bx + lx * ll * 0.5, Math.max(by, surf(bx + lx * ll * 0.5, bz + lz * ll * 0.5)) + 0.007, bz + lz * ll * 0.5], [tx, surf(tx, tz) + 0.005, tz]],
      { w: width, h: 0.006, seg: 4, taper: 1, shade: 0.42, color: (u) => mix(mix(S.curryLeaf, L.curryLight, tone * 0.7), L.curryDark, u * 0.35) }));
  };
  for (let i = 0; i < pairs; i++) {
    const t = lerp(0.2, 0.84, i / (pairs - 1)), ll = len * leaf * lerp(0.2, 0.25, Math.sin((i / (pairs - 1)) * Math.PI));
    leaflet(t, 0.95 + (R() - 0.5) * 0.25, ll);
    leaflet(t + 0.04, -0.95 + (R() - 0.5) * 0.25, ll);
  }
  leaflet(0.98, (R() - 0.5) * 0.3, len * 0.24);
  return { stem, leaves };
}

// A bird's-eye chilli lying along +x on y = 0 from its green cap at the origin: short,
// slim and pointed, slightly bent.
function birdChilli(len, R) {
  const r = len * 0.14, bend = (R() - 0.5) * len * 0.35;
  const body = sweep([[0, r, 0], [len * 0.35, r, bend * 0.5], [len * 0.72, r * 0.8, bend], [len, r * 0.45, bend * 0.8]], { rx: (t) => r * lerp(1, 0.16, Math.pow(t, 1.6)), radial: 6, tubular: 6 });
  paintGrad(body, S.birdChilli, L.chilliDark, 'x', 2);
  const cap = part(cyl(r * 0.5, r * 1.05, r * 0.9, 6), L.chilliCap, 'soft', { p: [-r * 0.2, r, 0], r: [0, 0, Math.PI / 2] });
  const stalk = part(sweep([[-r * 0.5, r, 0], [-r * 1.6, r * 1.3, r * 0.4], [-r * 2.6, r * 1.9, r * 0.2]], { rx: r * 0.26, radial: 4, tubular: 3 }), L.chilliCap, 'soft');
  return group([part(body, null, 'gloss'), cap, stalk], null, 'chilli');
}

// Half a raw mud crab, cut down the middle for the wok. Local frame: the cut runs along
// z through the origin, the shell half lies on the `side` (+1 / -1) of it, the front of
// the crab is +z. It keeps its three walking legs and its claw, which reaches forward
// and bends in across the front; claw: size of the claw, turn: how far it bends in
// (radians off straight ahead). fine: false = the cheap version for bits().
function crabHalf(side, { claw = 1, turn = 0.9, fine = true } = {}) {
  const a = 0.09, b = 0.066, H = 0.044, y0 = 0.016, N = fine ? 14 : 8, g = group([], null, 'crabHalf');
  const dome = (f) => y0 + H * Math.pow(1 - f * f, 0.55);
  // carapace: a low dome, wider at the front, with the saw teeth of a mud crab along its front edge
  const outline = (th, tooth = 0) => [side * a * Math.cos(th) * (1 + 0.14 * Math.sin(th) + tooth), b * Math.sin(th) * (1 + tooth * 0.6)];
  const shell = [];
  for (const [f, y, tone] of [[0, dome(0), 0], [0.4, dome(0.4), 0.1], [0.7, dome(0.7), 0.35], [0.9, dome(0.9), 0.75], [1, y0 + 0.006, 1], [0.94, 0.006, 2]]) {
    for (let j = 0; j <= N; j++) {
      const th = lerp(-Math.PI / 2, Math.PI / 2, j / N), [ox, oz] = outline(th, th > 0.15 && th < 1.4 && j % 2 ? 0.075 : 0);
      const mottle = 0.5 + 0.5 * Math.sin(ox * 95 + oz * 70 + f * 5);
      const colour = tone === 2 ? S.crabMeat : tone === 1 ? L.shellRim : mix(mix(L.shellLight, S.crabShell, clamp(0.55 + tone * 1.6 + mottle * 0.3)), L.shellDark, tone * mottle * 0.6);
      shell.push([ox * f, y, oz * f, colour]);
    }
  }
  g.add(part(lattice(shell, N + 1), null, 'soft'));
  // the cut: pale meat, leaning out at the bottom so that it shows from above
  const cut = [], M = fine ? 6 : 4;
  for (let j = 0; j <= M; j++) {
    const zc = lerp(-b, b, j / M) * 0.97, f = Math.abs(zc) / b;
    cut.push([0, dome(f) - 0.002, zc, S.crabMeat], [-side * 0.008, lerp(0.004, dome(f), 0.45), zc * 0.95, j % 2 ? L.crabGill : S.crabMeat], [-side * 0.014, 0.004, zc * 0.9, S.crabMeat]);
  }
  g.add(part(lattice(cut, 3), null, 'soft'));

  // walking legs: out, up over the knee and down to a point
  const radial = fine ? 5 : 4, T = fine ? 5 : 3;
  for (const [th, reach] of [[-0.85, 0.058], [-0.3, 0.046], [0.26, 0.04]]) { // the side ones are the short ones: the tray is hardly wider than the crab
    const [ox, oz] = outline(th), l = Math.hypot(ox, oz), ux = ox / l, uz = oz / l;
    const leg = sweep([[ox * 0.7, 0.02, oz * 0.7], [ox + ux * reach * 0.5, 0.038, oz + uz * reach * 0.5], [ox + ux * reach * 0.82, 0.02, oz + uz * reach * 0.82 + 0.005], [ox + ux * reach, 0.004, oz + uz * reach + 0.012]],
      { rx: (t) => lerp(0.013, 0.0045, Math.pow(t, 1.4)), radial, tubular: T });
    paintFn(leg, (x, y, z, i) => {
      const t = Math.min(1, Math.floor(i / radial) / T);
      return t > 0.8 ? L.legJoint : mix(S.crabLeg, L.legJoint, clamp(1 - Math.abs(t - 0.45) * 6) * 0.8);
    });
    g.add(part(leg, null, 'gloss'));
  }

  // one stalked eye beside the cut
  if (fine) {
    g.add(part(sweep([[side * 0.02, 0.02, b * 0.88], [side * 0.026, 0.034, b * 1.16]], { rx: 0.0055, radial: 5, tubular: 2 }), S.crabShell, 'soft'));
    g.add(part(sph(0.0095, 8, 6), L.clawTip, 'gloss', { p: [side * 0.027, 0.038, b * 1.2] }));
  }

  // the claw: arm, fat palm and two fingers held open, so that it reads as a pincer from above
  const k = claw, wrist = [side * 0.092, 0.006, 0.078], dir = [-side * Math.sin(turn), Math.cos(turn)];
  const arm = sweep([[side * 0.05, 0.022, 0.03], [side * 0.098, 0.03, 0.045], [wrist[0], wrist[1] + 0.022 * k, wrist[2]]], { rx: 0.0135 * k, radial, tubular: T });
  g.add(part(paintGrad(arm, L.shellDark, S.crabShell, 'y'), null, 'soft'));
  const palmGeo = sph(1, fine ? 10 : 8, fine ? 7 : 5).scale(0.043, 0.025, 0.031).translate(0.034, 0.025, 0);
  paintFn(palmGeo, (x, y, z) => mix(mix(L.shellDark, mix(S.crabShell, L.shellLight, 0.35), clamp(y / 0.03)), L.clawPale, clamp((x - 0.036) / 0.035) * 0.9));
  const hand = group([part(palmGeo, null, 'soft')]);
  for (const s of [-1, 1]) {
    const thick = s > 0 ? 0.0135 : 0.011; // the thumb is the heavier finger
    const finger = sweep([[0.058, 0.024, s * 0.013], [0.09, 0.025, s * 0.027], [0.124, 0.018, s * 0.012]], { rx: (t) => lerp(thick, 0.004, Math.pow(t, 1.3)), radial, tubular: T });
    paintFn(finger, (x) => mix(L.clawPale, L.clawTip, clamp((x - 0.098) / 0.014)));
    hand.add(part(finger, null, 'gloss'));
  }
  // local +x of the hand -> dir
  g.add(place(hand, { p: wrist, r: [0, Math.atan2(-dir[1], dir[0]), 0], s: k }));
  return g;
}

// A webbed foot lying on y = 0, fanned out along +x from the heel at the origin: three toes
// with the skin between them.
function webFoot(len) {
  const across = [-1, -0.68, -0.34, 0, 0.34, 0.68, 1], verts = [];
  for (const t of [0.04, 0.45, 0.8, 1]) across.forEach((v, j) => {
    const toe = j % 3 === 0, reach = len * t * (toe || t < 0.9 ? 1 : 0.86), th = v * 0.62;
    verts.push([Math.cos(th) * reach, toe ? 0.012 : 0.005, Math.sin(th) * reach, toe ? L.duckBill : L.duckBillDark]);
  });
  return part(lattice(verts, across.length), null, 'gloss');
}

// A whole plucked duck lying on its side on y = 0, drawn in profile: back toward -z, tail and
// feet toward +x. The long bent neck, the flat orange bill and the webbed feet are the whole
// point: without them a plucked bird is a chicken. About 0.31 x 0.27. fine: false = the cheap
// version for bits().
function duck(fine = true) {
  const g = group([], null, 'duck');
  const body = sph(1, fine ? 18 : 10, fine ? 10 : 6), pos = body.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), rear = clamp(x), slim = 1 - 0.5 * Math.pow(rear, 1.7); // full breast in front, tapering up to the tail
    pos.setXYZ(i, 0.018 + x * 0.1, 0.048 + pos.getY(i) * 0.048 * slim, 0.052 + pos.getZ(i) * 0.076 * slim - 0.052 * rear * rear);
  }
  body.computeVertexNormals();
  const skin = (geo, top) => paintFn(geo, (x, y) => (y < top * 0.5 ? mix(L.duckFold, L.duckShade, clamp(y / (top * 0.5))) : mix(L.duckShade, L.duckLight, clamp((y / top - 0.5) * 3))));
  g.add(part(skin(body, 0.096), null, 'soft'));
  // neck: thick where it leaves the breast, bent back like a question mark
  const neck = sweep([[-0.035, 0.045, 0.045], [-0.08, 0.046, 0.005], [-0.078, 0.046, -0.045], [-0.052, 0.046, -0.088]], { rx: (t) => lerp(0.044, 0.026, Math.pow(t, 0.7)), radial: fine ? 10 : 6, tubular: fine ? 12 : 6 });
  g.add(part(skin(neck, 0.074), null, 'soft'));
  g.add(part(skin(sph(1, fine ? 12 : 8, fine ? 8 : 5).scale(0.042, 0.036, 0.036).translate(-0.058, 0.046, -0.104), 0.08), null, 'soft'));
  // the flat bill, wider at its round tip, with the line of the mouth
  const bill = ribbon([[-0.084, 0.058, -0.1], [-0.115, 0.058, -0.092], [-0.15, 0.052, -0.092]], { w: (t) => lerp(0.034, 0.046, t) * (t > 0.8 ? lerp(1, 0.55, (t - 0.8) / 0.2) : 1), h: 0.014, seg: fine ? 10 : 6, shape: 'flat', color: L.duckBill, taper: 1, shade: 0.28 });
  g.add(part(bill, null, 'gloss'));
  if (fine) g.add(part(ribbon([[-0.09, 0.075, -0.09], [-0.12, 0.074, -0.083], [-0.146, 0.068, -0.084]], { w: 0.006, h: 0.002, seg: 4, color: L.duckBillDark }), null, 'soft'));
  // its eye is shut
  g.add(part(ribbon([[-0.077, 0.08, -0.117], [-0.066, 0.084, -0.11], [-0.053, 0.083, -0.115]], { w: 0.007, h: 0.002, seg: 4, color: L.duckEye, taper: 0.7, shade: 0 }), null, 'soft'));
  // wing folded against the flank
  g.add(place(group([
    part(sph(1, fine ? 12 : 8, fine ? 6 : 4).scale(0.062, 0.012, 0.037), L.duckFold, 'soft', { p: [0.004, 0, 0.004] }),
    part(sph(1, fine ? 12 : 8, fine ? 6 : 4).scale(0.058, 0.02, 0.032), L.duckLight, 'soft'),
  ]), { p: [0.022, 0.087, 0.05], r: [0, 0.3, -0.06] }));
  // legs stretched out behind
  for (const [x, z, heading, len] of [[0.092, 0.075, 0.25, 0.062], [0.062, 0.108, 0.75, 0.058]]) {
    const dx = Math.cos(heading), dz = Math.sin(heading), k = 0.034;
    g.add(part(sweep([[x - dx * 0.02, 0.03, z - dz * 0.02], [x + dx * k, 0.022, z + dz * k]], { rx: 0.0095, radial: 6, tubular: 2 }), L.duckBill, 'soft'));
    g.add(place(webFoot(len), { p: [x + dx * k * 0.8, 0.018, z + dz * k * 0.8], r: [0, -heading, 0] }));
  }
  return g;
}

// Raw pork shoulder. Pork, not beef: the meat is pink, and one side carries a thick band of white
// fat with the rind still on. Both pieces lie on y = 0, w (x) by d (z) and `thick` high; veins:
// [[x, z], ...] in fractions of w and d.
const porkMeat = (x, y, z) => mix(L.porkDeep, L.porkPink, clamp(0.62 + 0.42 * Math.sin(x * 46 + 1) * Math.cos(z * 38)));
function porkVeins(g, w, d, y, veins, fine = true) {
  const geos = veins.map((line) => ribbon(line.map(([fx, fz]) => [fx * w, y, fz * d]), { w: (t) => 0.004 + 0.011 * Math.sin(Math.PI * Math.pow(t, 0.7)), h: 0.003, seg: fine ? 7 : 3, shape: 'flat', color: L.porkFat, taper: 0.4, shade: 0.04 }));
  g.add(part(merge(geos), null, 'gloss'));
}
// The cut face of the whole piece: rind, fat, meat, the fat much the thickest on the left.
function porkSlab(w, d, thick, veins) {
  const box = pad(w, d), g = group([], null, 'porkSlab');
  const outline = (k, side = 0) => ({ radius: (a) => box.radius(a) * k * (1 + 0.05 * Math.sin(a * 2 + 0.6) + 0.035 * Math.sin(a * 3 + 2)) * (1 - side * Math.pow(clamp(-Math.cos(a)), 1.5)), norm: (x, z) => box.norm(x, z) / k });
  g.add(part(sheet(outline(0.97), (x, z, f) => thick * (1 - 0.1 * Math.pow(f, 5)), (x, y, z, f) => (f > 0.9 ? L.porkRind : L.porkFat), { rings: 6, seg: 30, skirt: thick * 0.9 }), null, 'gloss'));
  g.add(part(sheet(outline(0.86, 0.3), (x, z, f) => thick + 0.004 - 0.003 * f * f, porkMeat, { rings: 5, seg: 30, skirt: 0.006 }), null, 'gloss'));
  porkVeins(g, w, d, thick + 0.0045, veins);
  return g;
}
// A thick square strip cut off it for char siew, the fat on its back end.
function porkStrip(w, d, thick, veins, fine = true) {
  const cap = d * 0.17, r = Math.min(0.014, thick * 0.4), g = group([], null, 'porkStrip');
  g.add(part(paintFn(rbox(w, thick, d - cap * 0.6, r, fine ? 2 : 1), (x, y, z) => mix(L.porkDeep, porkMeat(x, y, z), clamp(0.5 + y / thick))), null, 'gloss', { p: [0, thick / 2, cap * 0.3] }));
  g.add(part(rbox(w * 1.02, thick * 1.02, cap, r, 1), L.porkFat, 'gloss', { p: [0, thick / 2, -d / 2 + cap / 2] }));
  porkVeins(g, w, d, thick + 0.0005, veins, fine);
  return g;
}
// The butcher's sign: a pig's face cut out of wood and painted, r wide from the middle to the cheek.
// It lies face up on y = 0, ears toward -z.
function pigSign(r) {
  const g = group([], null, 'pigSign'), blob = (rx, ry, rz, color, x, y, z, turn = 0) => g.add(part(sph(1, rx > 0.4 ? 14 : 8, rx > 0.4 ? 7 : 5).scale(rx * r, ry * r, rz * r), color, 'soft', { p: [x * r, y * r, z * r], r: [0, turn, 0] }));
  for (const s of [-1, 1]) {
    blob(0.3, 0.2, 0.46, L.pigDark, s * 0.68, 0.12, -0.72, -s * 0.6);
    blob(0.17, 0.12, 0.28, L.pigPink, s * 0.68, 0.24, -0.72, -s * 0.6);
  }
  blob(1, 0.36, 0.88, L.pigPink, 0, 0.1, 0);
  blob(0.44, 0.22, 0.32, L.pigDark, 0, 0.42, 0.24);
  for (const s of [-1, 1]) { blob(0.085, 0.06, 0.13, L.pigEye, s * 0.17, 0.61, 0.24); blob(0.12, 0.1, 0.14, L.pigEye, s * 0.46, 0.4, -0.2); }
  return g;
}

// A longevity peach bun standing on y = 0: a round bun drawn up into a point, with the
// cleft of the peach on its +z side, a pink blush at the tip and two green leaves at the
// base either side of the cleft. fine: false = the cheap version for bits().
function peachBun(r, h, fine = true) {
  const profile = fine ? [[0, 0], [0.6, 0], [0.92, 0.09], [1, 0.27], [0.93, 0.45], [0.7, 0.63], [0.36, 0.79], [0.12, 0.92], [0, 1]] : [[0, 0], [0.65, 0], [1, 0.26], [0.84, 0.54], [0.3, 0.82], [0, 1]];
  const geo = lathe(profile.map(([a, b]) => [a * r, b * h]), fine ? 14 : 9), pos = geo.attributes.position, cleft = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = clamp(1 - Math.abs(Math.atan2(x, z)) / 0.5) * Math.sin(Math.PI * clamp(y / h)); // 1 on the cleft line
    cleft.push(k);
    pos.setXYZ(i, x * (1 - 0.12 * k), y, z * (1 - 0.12 * k) + 0.16 * r * Math.pow(y / h, 3)); // the tip nods forward
  }
  geo.computeVertexNormals();
  paintFn(geo, (x, y, z, i) => {
    const t = y / h, blush = Math.pow(clamp((t - 0.36) / 0.5), 1.1);
    return mix(mix(mix(L.bunShade, S.bunDough, clamp(t * 5)), mix(S.bunBlush, L.bunTip, blush), Math.min(1, blush * 1.3)), L.bunCrease, cleft[i] * 0.5);
  });
  const g = group([part(geo, null, 'soft')], null, 'peachBun');
  for (const s of [-1, 1]) {
    const leaf = sph(1, fine ? 6 : 5, fine ? 4 : 3), lp = leaf.attributes.position;
    for (let i = 0; i < lp.count; i++) { const y = lp.getY(i); lp.setXYZ(i, lp.getX(i) * r * 0.36 * (1 - 0.55 * Math.abs(y)), y * h * 0.25, lp.getZ(i) * r * 0.1); }
    leaf.computeVertexNormals();
    paintGrad(leaf, L.bunLeafDark, S.bunLeaf, 'y', 0.8);
    // pressed onto the flank: leaning in with the bun and fanned away from the cleft
    g.add(group([part(leaf, null, 'soft', { p: [0, h * 0.27, r * 0.99], r: [-0.22, 0, -s * 0.3] })], { r: [0, s * 0.62, 0] }));
  }
  return g;
}

// A slice of raw salmon lying on y = 0 along x: a broad rounded slab, top side only, with bold
// pale lines of fat bent like arrows across it.
function salmonSlice(len, wid, thick, lines = 5) {
  const rows = [[0, L.salmonRaw]];
  for (let k = 0; k < lines; k++) {
    const s = (k + 0.7) / (lines + 0.4), e = 0.27 / (lines + 0.4);
    rows.push([s - e, L.salmonRaw], [s - e * 0.3, S.salmonStripe], [s + e * 0.3, S.salmonStripe], [s + e, L.salmonRaw]);
  }
  rows.push([1, L.salmonRaw]);
  const verts = [], across = [-1, -0.75, -0.3, 0, 0.3, 0.75, 1];
  for (const [s, colour] of rows) for (const v of across) {
    const rim = Math.abs(v) === 1 || s === 0 || s === 1;
    const half = (wid / 2) * (1 - 0.22 * Math.pow(Math.abs(2 * s - 1), 5)), bow = len * 0.13 * (1 - Math.abs(v)); // every line is an arrow
    verts.push([(s - 0.5) * len * 0.86 + bow - len * 0.06, rim ? 0.001 : thick * (1 - 0.2 * v * v), v * half, rim ? L.salmonDeep : colour]);
  }
  return part(lattice(verts, across.length), null, 'gloss');
}

// Half a lemon, cut face up: yellow rind, white pith, wedges of flesh. Origin at its middle.
function lemonHalf(r) {
  const geo = sph(r, 18, 9), pos = geo.attributes.position, cut = r * 0.2;
  for (let i = 0; i < pos.count; i++) pos.setY(i, Math.min(pos.getY(i), cut));
  geo.computeVertexNormals();
  paintFn(geo, (x, y, z) => (y < cut - 1e-4 ? L.lemon : Math.hypot(x, z) > r * 0.8 ? L.lemonPith : L.lemonFlesh));
  const g = group([part(geo, null, 'gloss')]);
  for (let i = 0; i < 4; i++) g.add(part(box(r * 1.5, 0.002, r * 0.07), L.lemonPith, 'soft', { p: [0, cut, 0], r: [0, (i / 4) * Math.PI + 0.2, 0] }));
  return g;
}

// An ear of barley lying along +x on y = 0: the malt that malt sugar (麦芽糖) is made of. Plump
// grains in two rows, each with its long beard.
function barleyEar(len) {
  const grains = [], beards = [], n = 5, gl = len * 0.16;
  const grain = (x, z, turn) => {
    grains.push(paintGrad(sph(1, 7, 5).scale(gl, gl * 0.45, gl * 0.46).rotateY(-turn).translate(x, gl * 0.5, z), L.barleyDark, L.barley, 'y', 0.7));
    beards.push(ribbon([[x + Math.cos(turn) * gl * 0.7, gl * 0.5, z + Math.sin(turn) * gl * 0.7], [x + Math.cos(turn * 0.8) * gl * 2.6, gl * 0.6, z + Math.sin(turn * 0.8) * gl * 2.6]], { w: (t) => lerp(0.007, 0.003, t), h: 0.003, seg: 2, color: L.barley, shade: 0.1 }));
  };
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) grain(len * lerp(0.28, 0.78, i / (n - 1)) + (s > 0 ? gl * 0.35 : 0), s * gl * 0.42, s * 0.5);
  grain(len * 0.9, 0, 0);
  const stem = ribbon([[0, gl * 0.2, 0], [len * 0.15, gl * 0.35, 0.002], [len * 0.4, gl * 0.4, 0]], { w: 0.008, h: 0.005, seg: 4, color: L.barleyDark });
  return group([part(merge(grains), null, 'soft'), part(merge([...beards, stem]), null, 'soft')], null, 'barleyEar');
}

// A golden cracker (薄脆): a wafer-thin square of dough that buckled in the oil, corners up, small
// blisters all over it; top side only, centred on the origin. Few large blisters would swell it into
// a cushion of fried tofu: these are small, each in its own dark ring, and the edge is toasted. deep:
// how much browner than the others.
function crackerGeo(lx, lz, R, fine = true, deep = 0) {
  const n = fine ? 14 : 7, m = fine ? 12 : 6, verts = [], curl = lerp(0.3, 0.4, R()) * lz, p = R() * TAU, blisters = [];
  for (const [bu, bv] of fine ? [[-0.6, -0.62], [0, -0.6], [0.6, -0.62], [-0.3, -0.02], [0.32, 0.02], [-0.62, 0.55], [0, 0.6], [0.62, 0.58]] : [[-0.45, -0.4], [0.45, -0.3], [0, 0.45]]) {
    blisters.push([bu + (R() - 0.5) * 0.24, bv + (R() - 0.5) * 0.24, lerp(0.17, 0.3, R())]);
  }
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const u = (i / n) * 2 - 1, v = (j / m) * 2 - 1, rim = Math.max(Math.abs(u), Math.abs(v)), bend = (u + v) / 2;
    let puff = 0, ring = 0;
    for (const [bu, bv, br] of blisters) {
      const q = Math.hypot(u - bu, v - bv) / br;
      puff = Math.max(puff, Math.sqrt(Math.max(0, 1 - q * q))); ring = Math.max(ring, clamp(1 - Math.abs(q - 1.2) * 3));
    }
    const wave = 0.03 * Math.sin((u - v) * 5 + p);
    const gold = mix(mix(S.cracker, L.crackerDark, ring * (1 - puff)), L.crackerLight, puff);
    verts.push([u * lx * 0.5 * (1 + wave), 0.004 + curl * bend * bend + puff * lz * 0.05, v * lz * 0.5 * (1 - wave), mix(mix(gold, L.crackerDark, deep), L.crackerShade, clamp((rim - 0.84) * 7) * 0.9)]);
  }
  return lattice(verts, m + 1);
}

// One fine shred of vegetable lying along x, bowed sideways by `bend`.
const shredGeo = (len, w, bend, color) => ribbon([[-len / 2, 0, 0], [-len * 0.1, w * 0.3, bend], [len / 2, 0, -bend * 0.5]], { w, h: w * 0.55, seg: 3, color, taper: 0.5, shade: 0.34 });

// A fleck in a paste or a splash: a tiny curved chip lying along x.
const fleckGeo = (len, w, color) => ribbon([[-len / 2, 0, 0], [0, len * 0.15, 0], [len / 2, 0, 0]], { w, h: 0.004, seg: 2, color, taper: 0.6, shade: 0.2 });

/* ------------------------------------------------------------------ piles */

// The piles are drawn for one glance at 62 px, the front edge of a tray under its name tag: few,
// large pieces, each with a silhouette nothing else on the counter has.
const PILES = {
  // three big sprigs fanned out on a bamboo sieve: pairs of pointed leaves along a stem, which
  // is what tells curry leaves from any other green
  curryleaf(g, w, d) {
    const R = rng(29), k = Math.min(w, d) / 0.33, stems = [], leaves = [];
    basin(g, w, d, L.sieve, { floor: mix(L.sieve, C.wood, 0.18), rim: lighten(L.sieve, 0.3) });
    [[-0.13, 0.13, -1.3, 0.25, 0], [-0.09, 0.14, -0.72, 0.33, 0.016], [-0.1, 0.13, -0.16, 0.26, 0.006]].forEach(([x, z, heading, len, y]) => {
      const sprig = currySprig(x * k, z * k, heading, len * k, () => FLOOR + 0.006 + y, R, 5, 1.12);
      stems.push(sprig.stem); leaves.push(...sprig.leaves);
    });
    g.add(confine(part(merge(leaves), null, 'gloss'), w * 0.48, d * 0.48), part(merge(stems), null, 'soft'));
  },
  // one crab, cut down the middle for the wok, on white enamel: claws up at the back, clear of the name tag
  crab(g, w, d) {
    const k = Math.min(w, d) / 0.33;
    basin(g, w, d, L.enamelRim, { h: 0.04, floor: L.enamelPale, kind: 'gloss' });
    g.add(group([
      place(crabHalf(-1, { claw: 1.05, turn: 0.42 }), { p: [-0.008 * k, 0, -0.075 * k], r: [0, -0.06, 0], s: k * 1.06 }),
      place(crabHalf(1, { claw: 1.25, turn: 0.62 }), { p: [0.008 * k, 0, -0.075 * k], r: [0, 0.06, 0], s: k * 1.06 }),
    ], { p: [0, FLOOR, 0], r: [0, Math.PI, 0] }));
  },
  // a thick granite mortar with a dome of coarse brown spice paste, a sprig of curry leaves and a red
  // chilli on it, a fat stone club standing in it. A thin pale rim and a flat streaky top make a bowl
  // of noodles of it. No shrimps: they are the tray of prawns.
  kamheong(g, w, d) {
    const k = Math.min(w, d) / 0.33, r = 0.15 * k, h = 0.064, y = 0.055, rs = r * 0.73, R = rng(37), pz = -0.006 * k;
    g.add(part(rbox(w, FLOOR, d, 0.004, 1), L.pasteGround, 'soft', { p: [0, FLOOR / 2, 0] }));
    const pot = group([], { p: [0, FLOOR, pz] });
    const stone = lathe([[0, 0], [r * 0.72, 0], [r * 0.86, 0.012], [r * 0.98, h * 0.6], [r, h - 0.014], [r * 0.95, h - 0.002], [r * 0.86, h + 0.002], [r * 0.77, h - 0.004], [r * 0.72, h - 0.02], [r * 0.6, h * 0.5]], 30);
    paintFn(stone, (x, yy) => mix(mix(L.graniteDark, L.granite, clamp(yy / h)), R() < 0.5 ? L.graniteLight : L.graniteDark, R() * 0.45));
    pot.add(part(stone, null, 'matte'));
    const top = (x, z) => y + 0.05 * Math.pow(Math.max(0, 1 - Math.pow(round(rs).norm(x, z), 2)), 0.6);
    const crumb = (x, z) => 0.5 + 0.25 * Math.sin(x * 190 + z * 70 + 2 * Math.sin(z * 90)) + 0.25 * Math.sin(z * 205 - x * 85 + 2 * Math.sin(x * 80));
    pot.add(part(sheet(round(rs), (x, z, f) => top(x, z) + 0.007 * crumb(x, z) * (1 - f ** 4), (x, yy, z, f) => mix(mix(L.pasteDark, L.pasteLight, 0.2 + 0.8 * crumb(x, z)), L.pasteDark, f ** 4 * 0.75), { rings: 11, seg: 48, skirt: 0.006 }), null, 'matte'));
    pot.add(strew((_, i) => fleckGeo(0.02, 0.013, i % 3 ? L.pasteFleckRed : L.pasteFleckGreen), (x, z) => top(x, z) + 0.006, round(rs), { n: 13, seed: 5, lift: 0.002, rise: 0, inner: 0.3, outer: 0.8 }));
    const sprig = currySprig(-0.02 * k, 0.07 * k, -2.05, 0.18 * k, (x, z) => top(x, z) + 0.012, R, 3, 1.5);
    pot.add(part(merge(sprig.leaves), null, 'gloss'), part(sprig.stem, null, 'soft'));
    pot.add(place(group([birdChilli(0.12, R)]), { p: [-0.014, top(0, 0.05) + 0.01, 0.044 * k], r: [0, 0.3, -0.16] }));
    pot.add(part(paintFn(sweep([[0, 0, 0], [0.03, 0.005, 0], [0.09, 0.015, 0], [0.142, 0.023, 0], [0.156, 0.025, 0]], { rx: (t) => lerp(0.041, 0.028, clamp(t * 1.9)) * (t > 0.9 ? 0.55 : 1), radial: 12, tubular: 12 }), (x, yy) => mix(mix(L.graniteDark, L.graniteLight, clamp((yy - x * 0.16) / 0.04 + 0.5)), R() < 0.5 ? L.graniteDark : L.graniteLight, R() * 0.3)), null, 'matte', { p: [0.016 * k, y + 0.03, -0.022 * k], r: [0, 0.62, 0] }));
    g.add(pot);
  },
  // one whole plucked duck in a blue basin, head, bill and webbed feet still on
  duck(g, w, d) {
    const k = Math.min(w, d) / 0.33;
    basin(g, w, d, L.basinBlue);
    g.add(place(duck(), { p: [0, FLOOR, -0.012 * k], s: k * 0.96 }));
  },
  // a piece of pink pork shoulder with its band of fat on the chopping board, two thick strips cut
  // off it, and the butcher's pig: raw meat alone could be beef
  porkstrip(g, w, d) {
    const k = Math.min(w, d) / 0.33, top = 0.02;
    g.add(part(rbox(w, top, d, 0.006, 1), L.board, 'soft', { p: [0, top / 2, 0] }));
    g.add(place(porkSlab(0.176 * k, 0.29 * k, 0.05, [[[0.1, -0.36], [-0.02, -0.2], [0.12, -0.08], [0.04, 0.06]], [[-0.18, -0.06], [-0.06, 0.06], [-0.12, 0.22]], [[0.34, -0.12], [0.22, 0.04], [0.28, 0.26]]]), { p: [-0.07 * k, top, 0], r: [0, 0.03, 0] }));
    g.add(place(porkStrip(0.062 * k, 0.17 * k, 0.045, [[[-0.2, -0.26], [0.12, -0.05], [-0.1, 0.36]]]), { p: [0.054 * k, top, 0.064 * k], r: [0, 0.05, 0] }));
    g.add(place(porkStrip(0.062 * k, 0.17 * k, 0.045, [[[0.2, -0.26], [-0.1, 0.0], [0.14, 0.36]]]), { p: [0.126 * k, top, 0.064 * k], r: [0, -0.06, 0] }));
    g.add(place(pigSign(0.058 * k), { p: [0.092 * k, top + 0.034, -0.085 * k], r: [0.6, 0, 0] }));
  },
  // an opened tin of malt sugar: a stiff amber lump drawn out of it on two chopsticks, one
  // thick rope still hanging on; beside it an ear of the barley it is made of
  glaze(g, w, d) {
    const k = Math.min(w, d) / 0.33, r = 0.085 * k, h = 0.068, y = h * 0.9, rs = r * 0.93, px = -0.078 * k, pz = 0.046 * k;
    g.add(part(rbox(w, FLOOR, d, 0.004, 1), L.walnut, 'soft', { p: [0, FLOOR / 2, 0] }));
    const T = lighten(C.steel, 0.3), P = L.tinGreen;
    const tin = group([], { p: [px, FLOOR, pz] });
    tin.add(part(lathe([[0, 0, T], [r * 0.98, 0, T], [r, 0.006, T], [r * 0.97, 0.012, T], [r * 0.97, 0.012, P], [r * 0.97, h - 0.012, P], [r * 0.97, h - 0.012, T], [r, h - 0.006, T], [r * 1.05, h, T], [r * 0.98, h + 0.004, T], [r * 0.96, h - 0.006, T]], 28), null, 'gloss'));
    // clear syrup: dark where it is deep, light where it thins against the wall, a crescent of light near the rim
    const glint = (x, z, f) => (f > 0.6 && f < 0.95 ? clamp(1.6 - Math.abs(Math.atan2(z, x) - 1.9) * 1.5) : 0);
    tin.add(part(sheet(round(rs), (x, z, f) => y + 0.01 * (1 - f * f), (x, yy, z, f) => mix(mix(mix(L.syrupDeep, L.syrup, Math.pow(f, 1.3)), L.syrupShine, Math.pow(f, 8) * 0.7), L.glazeGlint, glint(x, z, f) * 0.85), { rings: 6, seg: 24, skirt: 0.004 }), null, 'gloss'));
    g.add(tin);
    const bx = 0.018 * k, bz = -0.092 * k, by = 0.084;
    // chopsticks, resting on the rim of the tray (red: a pale stick would look like the bone of a drumstick)
    for (const e of [-1, 1]) g.add(part(sweep([[bx - 0.01, by, bz + e * 0.005], [w / 2 + 0.024, by - 0.002, bz - 0.022 * k + e * 0.017]], { rx: 0.0088, radial: 6, tubular: 2 }), L.lacquerRed, 'gloss'));
    // the lump: one fat smooth gob, twisted round the tips (coils would be a honey dipper)
    const gob = sph(1, 16, 10), gp = gob.attributes.position;
    for (let i = 0; i < gp.count; i++) {
      const u = gp.getX(i), fat = 1 - 0.3 * clamp(u) + 0.12 * Math.sin(u * 5 + Math.atan2(gp.getZ(i), gp.getY(i))); // slimmer up the sticks
      gp.setXYZ(i, u * 0.058, gp.getY(i) * 0.038 * fat, gp.getZ(i) * 0.05 * fat);
    }
    gob.computeVertexNormals();
    paintFn(gob, (x, yy) => mix(mix(L.syrupDeep, L.syrup, clamp(yy / 0.036 + 0.7)), L.syrupShine, clamp(yy / 0.036 * 1.7 - 0.8)));
    g.add(part(gob, null, 'gloss', { p: [bx, by, bz], r: [0, 0.3, 0] }));
    // the rope: broad where it leaves the lump and where it sinks in, thin in between
    g.add(part(ribbon([[bx - 0.012, by + 0.02, bz + 0.008], [bx - 0.056 * k, by + 0.014, bz + 0.024 * k], [px + 0.014, h + FLOOR + 0.02, pz - r * 0.78], [px + 0.002, y + FLOOR + 0.012, pz - r * 0.1]], { w: (t) => 0.026 + 0.17 * Math.pow(Math.abs(t - 0.48), 1.9), h: 0.014, seg: 14, color: (t) => mix(L.syrupShine, L.syrup, clamp(Math.abs(t - 0.45) * 2.2)), taper: 1, shade: 0.42 }), null, 'gloss'));
    g.add(place(barleyEar(0.18 * k), { p: [0.036 * k, FLOOR, 0.1 * k], r: [0, 0.86, 0] }));
  },
  // four big peach buns in a pink basket, leaning back so that each shows its pink tip, its cleft
  // and its two leaves
  buns(g, w, d) {
    const R = rng(43), k = Math.min(w, d) / 0.33;
    basin(g, w, d, L.basketPink, { floor: L.basketPinkDark });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      g.add(place(peachBun(0.07 * k, 0.135 * k), { p: [(i - 0.5) * 0.152 * k, FLOOR + 0.022, ((j - 0.5) * 0.146 + 0.027) * k], r: [-0.62, (R() - 0.5) * 0.12, 0] }));
    }
  },
  // yee sang vegetables: five long heaps of coarse shreds side by side, a rainbow in stripes
  veg(g, w, d) {
    basin(g, w, d, L.basketPurple, { h: 0.04, floor: L.basketPurpleDark });
    const sw = (w - 0.03) / VEG.length;
    VEG.forEach((colour, i) => {
      const cx = (i - (VEG.length - 1) / 2) * sw, area = pad(sw * 1.0, d * 0.9), h = group([], { p: [cx, FLOOR, 0] });
      const surf = (x, z) => heap(area, 0.066, 0.006, 1.1)(x, z) * (0.4 + 0.6 * Math.sqrt(Math.max(0, 1 - Math.pow(z / (d * 0.46), 2))));
      const light = lighten(colour, 0.14), deep = darken(colour, 0.36);
      h.add(part(sheet(area, (x, z) => surf(x, z) - 0.002, (x, y, z, f) => mix(colour, deep, 0.4 + f * 0.6), { rings: 2, seg: 14, skirt: 0.004 }), null, 'soft'));
      h.add(confine(strew((R) => shredGeo(lerp(0.1, 0.14, R()), 0.019, (R() - 0.5) * 0.03, mix(colour, light, R())), surf, area,
        { n: 15, seed: 107 + i * 2, lift: 0.003, rise: 0.012, outer: 0.82, turn: (R) => Math.PI / 2 + (R() - 0.5) * 0.7 }), sw * 0.5, d * 0.45));
      g.add(h);
    });
  },
  // four broad slices laid over one another like tiles on a teal plate, half a lemon in the corner
  salmon(g, w, d) {
    const k = Math.min(w, d) / 0.33, n = 4;
    basin(g, w, d, L.plateTeal, { h: 0.03, floor: darken(L.plateTeal, 0.16), kind: 'gloss' });
    for (let i = 0; i < n; i++) {
      const a = lerp(-0.16, 0.22, i / (n - 1)), x = lerp(-0.098, 0.078, i / (n - 1)) * k, z = (-0.03 + 0.012 * Math.abs(i - 1.2)) * k;
      g.add(group([place(salmonSlice(0.24 * k, 0.1 * k, 0.022), { r: [0.3, 0, 0] })], { p: [x, FLOOR + 0.016, z], r: [0, Math.PI / 2 - a, 0] }));
    }
    g.add(place(lemonHalf(0.046 * k), { p: [0.108 * k, FLOOR + 0.03, 0.098 * k], r: [0.35, 0, -0.15] }));
  },
  // five big thin crackers in a red lacquer box, corners curling up, blistered all over; the one on
  // top is lighter, so that they do not run together
  crackers(g, w, d) {
    const R = rng(71), k = Math.min(w, d) / 0.33;
    basin(g, w, d, L.lacquer, { h: 0.035, floor: L.lacquerRed, rim: L.lacquer, kind: 'gloss' });
    [[-0.088, -0.084, 0, 0.14], [0.086, -0.088, 0, 1.42], [-0.088, 0.09, 0, 1.7], [0.09, 0.088, 0, -0.14], [0.0, -0.004, 0.042, 0.78]].forEach(([x, z, y, ry]) => {
      g.add(part(crackerGeo(0.122 * k, 0.11 * k, R, true, y ? 0 : 0.32), null, 'gloss', { p: [x * k, FLOOR + 0.004 + y, z * k], r: [0.12 + (R() - 0.5) * 0.2, ry, (R() - 0.5) * 0.2] }));
    });
  },
};

export const INGREDIENT_IDS = Object.keys(PILES);

// The raw ingredient heaped in a tray whose inner floor is w x d. Origin: centre of the
// tray floor (y = 0); everything is 0.05-0.16 high so it shows above the 0.07 tray rim.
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
  // one sprig and one chilli lying across its stem
  curryleaf(g, seed) {
    const R = rng(seed), heading = R() * TAU, len = 0.165;
    const sprig = currySprig(-Math.cos(heading) * 0.098, -Math.sin(heading) * 0.098, heading, len, () => 0.002, R, 4);
    g.add(part(merge(sprig.leaves), null, 'gloss'), part(sprig.stem, null, 'soft'));
    g.add(place(birdChilli(0.085, R), { p: [-Math.cos(heading) * 0.06 - Math.sin(heading) * 0.04, 0.008, -Math.sin(heading) * 0.06 + Math.cos(heading) * 0.04], r: [0, -heading + 1.2, 0] }));
  },
  // one half with its legs and its claw
  crab(g, seed) {
    const R = rng(seed), side = R() < 0.5 ? -1 : 1;
    g.add(group([centred(place(crabHalf(side, { claw: 1.1, turn: 1.25, fine: false }), { s: 0.78 }))], { r: [0, R() * TAU, 0] }));
  },
  // a spoonful of paste: a brown splash that carries its red and green flecks
  kamheong(g, seed) {
    splash(g, mix(S.kamHeong, L.pasteMid, 0.6), L.pasteLight, seed, 3);
    const tones = [L.pasteFleckRed, L.pasteFleckGreen];
    g.add(strew((R, i) => fleckGeo(0.03, 0.016, tones[i % 2]), FLAT, round(0.06), { n: 6, seed: seed + 5, lift: 0.014, rise: 0, kind: 'gloss', outer: 0.8 }));
  },
  // one small whole bird
  duck(g, seed) {
    g.add(group([centred(place(duck(false), { s: 0.62 }))], { r: [0, rng(seed)() * TAU, 0] }));
  },
  // two pink strips, one lying across the other
  porkstrip(g, seed) {
    const R = rng(seed), both = group([], { r: [0, R() * TAU, 0] });
    for (let i = 0; i < 2; i++) both.add(place(porkStrip(0.05, 0.18, 0.032, [[[-0.2, -0.32], [0.15, -0.05], [-0.1, 0.34]]], false), { p: [(i - 0.5) * 0.02, i * 0.026, 0], r: [i * 0.06, (i - 0.5) * 0.9 + (R() - 0.5) * 0.2, 0] }));
    g.add(both);
  },
  glaze: (g, seed) => splash(g, mix(S.glaze, L.glazeDeep, 0.45), L.glazeShine, seed),
  // three buns in a huddle
  buns(g, seed) {
    const R = rng(seed), a0 = R() * TAU;
    for (let i = 0; i < 3; i++) {
      const a = a0 + (i / 3) * TAU;
      // each shows its cleft and its leaves to the outside
      g.add(place(peachBun(0.045, 0.085, false), { p: [Math.cos(a) * 0.052, 0, Math.sin(a) * 0.052], r: [0, Math.PI / 2 - a, 0] }));
    }
  },
  // a tuft of all five colours
  veg(g, seed) {
    g.add(strew((R, i) => shredGeo(lerp(0.075, 0.1, R()), 0.013, (R() - 0.5) * 0.04, VEG[i % VEG.length]), FLAT, round(0.07), { n: 25, seed, lift: 0.006, rise: 0.012, outer: 0.72 }));
  },
  // three slices, fanned
  salmon(g, seed) {
    const R = rng(seed), fan = group([], { r: [0, R() * TAU, 0] });
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * 0.55;
      fan.add(group([place(salmonSlice(0.13, 0.068, 0.014, 4), { r: [0.22, 0, 0] })], { p: [Math.sin(a) * 0.055, 0.006 + i * 0.004, 0.035 - Math.cos(a) * 0.055], r: [0, Math.PI / 2 - a, 0] }));
    }
    g.add(fan);
  },
  // a small handful
  crackers(g, seed) {
    const R = rng(seed);
    spots(6, round(0.07), R, { outer: 0.86 }).forEach((s, i) => {
      // the first two lie on top of the others
      g.add(part(crackerGeo(0.066, 0.052, R, false), null, 'gloss', { p: [s.x, 0.004 + (i < 2 ? 0.018 : 0), s.z], r: [(R() - 0.5) * 0.4, s.ry, (R() - 0.5) * 0.4] }));
    });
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
