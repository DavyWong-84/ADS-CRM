// Raw ingredients of stage 4 (酒楼): what lies in ten of the twelve steel trays and what
// flies from a tray into the wok, onto the roasting spit, into the steamer or onto the
// cold platter.
//   pile(id)        the raw ingredient filling a tray
//   bits(id, seed)  the handful that is thrown into a station
// Same contract and conventions as food.js (stage 1). The other two trays (butter and
// prawn) are kopiraw.js's and food.js's.
//
// Reading distance: at six columns a tray is 60 px wide on a phone, so every tray is ONE
// idea: a silhouette plus the ingredient's own colour. The trays that could be mixed up
// are kept apart on purpose:
//   kamheong / glaze           wide steel bowl, lumpy dark brown paste, a spoon  <->  small
//                              tall blue-and-white pot, clear amber, a brush
//   crackers / butter          a heap of small deep-gold pillows and a red dish  <->  one
//                              pale yellow block on white paper
//   salmon / prawn             flat striped slices in a fan, a lemon wedge on a green leaf
//                              <->  loose curls with tails
//   duck / buns                one big pale bird, drumsticks in the air  <->  six small
//                              white cones with pink tips on a linen cloth
//   crab / porkstrip / veg     the only olive-grey, the only deep red and the only rainbow
// Food is only ever seen from above, so heaps, liquids, leaves and slices are open top
// surfaces (sheet / ribbon / lattice below), as in food.js.
import { THREE, C, rng, lerp, clamp, TAU, part, group, place, bake, merge, sweep, box, cyl, sph, rbox, lathe, paintFn, paintGrad, mix, darken, lighten } from './kit.js';
import { tray } from './cookware.js';

// Base colours from the stage-4 colour sheet. The cooked versions of these ingredients
// (another module) start from exactly the same values, so raw and cooked match.
const S = {
  curryLeaf: 0x2f7d32, birdChilli: 0xd8362b,
  crabShell: 0x5d6b5a, crabLeg: 0x9fb0b5, crabMeat: 0xf6ead8,
  kamHeong: 0x8a5a22, duck: 0xf0d2b8, porkStrip: 0xd9594f, glaze: 0xe2a13a,
  bunDough: 0xfbeee6, bunBlush: 0xf48fb1, bunLeaf: 0x66bb6a,
  carrot: 0xf28c28, radish: 0xf5f1e6, green: 0x7cb342, red: 0xc2185b, purple: 0x7b3fa0,
  salmon: 0xf58a6b, salmonStripe: 0xfbd3c1, cracker: 0xf2b53a, peanut: 0xd9b77a,
};

// Shades, highlights and prop colours neither the sheet nor the kit palette has.
const L = {
  curryLight: 0x4f9f3c, curryDark: 0x1c5a26, curryStem: 0xa9bb5a, curryShade: 0x174a20, chilliCap: 0x4f9a3a, chilliDark: 0xa81f1a,
  shellLight: 0x8b9a80, shellDark: 0x3c463c, shellRim: 0xa9b294, clawPale: 0xcfd6c8, clawTip: 0x33302c, legJoint: 0x6f8288, crabGill: 0xdcdcd0,
  pasteLight: 0xb07a2c, pasteDark: 0x4a2b0c, pasteFleckRed: 0xc8321f, pasteFleckGreen: 0x3f7d2c, driedShrimp: 0xf0915a, driedShrimpDark: 0xc9602f,
  duckLight: 0xfbe6d6, duckShade: 0xd9a48c, duckFold: 0xc98f7a, duckBone: 0xfaf3e6, duckCut: 0xc4695a,
  marinade: 0xa8241c, marinadeDeep: 0x6e1410, porkFat: 0xfad9cc,
  glazeDeep: 0x9a4f06, glazeShine: 0xf7b93c, glazeGlint: 0xffe9b0, bristle: 0x4a2f1c,
  bunShade: 0xe3cfc4, bunCrease: 0xe58aa6, bunLeafDark: 0x3f9647, cloth: 0xe3d2b0, clothShade: 0xbfa77e, flour: 0xfffaf0,
  salmonDeep: 0xe2644a, lemon: 0xf5c518, lemonFlesh: 0xfbe878, lemonPith: 0xfffbe6, garnish: 0x4f9f3c, garnishDark: 0x2c7a30,
  ice: 0xe4f4fb, iceShade: 0x8fc6e2,
  crackerLight: 0xffd873, crackerDark: 0xc47d16, crackerShade: 0x8f5a0e, dishRed: 0xd8281f, peanutLight: 0xf3e0b4, peanutDark: 0xb98a52,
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

// A ball pulled into a bar along x: its rings become stations along the bar, `around`
// vertices each. Returns the geometry and, per vertex, u (-1..1 along the bar), rho (the
// ball's radius there, 0 at the ends .. 1), the direction (dy, dz) out from the axis and
// the column index around it (0 = top, then toward +z), so that callers can shape the
// section and paint lengthwise features.
function barGeo(around, stations) {
  const geo = sph(1, around, stations).rotateZ(Math.PI / 2), pos = geo.attributes.position, info = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), z = pos.getZ(i), rho = Math.hypot(y, z);
    info.push({ u: pos.getX(i), rho, col: Math.round((Math.atan2(z, y) / TAU) * around + around) % around, dy: y / (rho || 1), dz: z / (rho || 1) });
  }
  return { geo, info };
}

/* ----------------------------------------------------------------- pieces */

// A sprig of curry leaves growing from (x, z) toward `heading`, draped over a height
// field: a thin stem with pointed leaflets in pairs and one at the tip. Returns the
// geometries { stem, leaves: [...] }.
function currySprig(x, z, heading, len, surf, R, pairs = 5) {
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
    const t = lerp(0.2, 0.84, i / (pairs - 1)), ll = len * lerp(0.2, 0.25, Math.sin((i / (pairs - 1)) * Math.PI));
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

// A whole raw plucked duck lying on its back on y = 0: neck stump toward -x, the two
// drumsticks in the air toward +x, wings tucked against its sides. len: neck to knuckles.
// The plump body with the two drumsticks sticking up is the whole point: that outline
// says "a bird to roast" at any size. fine: false = the cheap version for bits().
function duck(len, fine = true) {
  const g = group([], null, 'duck'), u = len;
  const { geo, info } = barGeo(fine ? 16 : 10, fine ? 11 : 7), pos = geo.attributes.position;
  const bx = 0.37 * u, by = 0.2 * u, bz = 0.27 * u, cx = -0.04 * u;
  for (let i = 0; i < pos.count; i++) {
    const { u: s, rho, col, dy, dz } = info[i];
    const full = Math.pow(rho, 0.8), slim = 1 - 0.2 * clamp(s) - 0.1 * clamp(-s); // fuller than a ball, slimmer toward the tail
    // the breast is the high side; the back is flattened by the tray; a shallow groove runs down the breastbone
    const groove = col === 0 && Math.abs(s) < 0.8 ? 0.93 : 1;
    pos.setXYZ(i, cx + s * bx, by + dy * full * slim * (dy > 0 ? by * 1.12 * groove : by), dz * full * slim * bz);
  }
  geo.computeVertexNormals();
  paintFn(geo, (x, y, z, i) => {
    const base = mix(L.duckShade, S.duck, clamp(y / (by * 1.1)));
    const lit = mix(base, L.duckLight, clamp((y - by * 1.3) / (by * 0.8)) * 0.8);
    return info[i].col === 0 && Math.abs(info[i].u) < 0.8 ? mix(lit, L.duckFold, 0.35) : lit;
  });
  g.add(part(geo, null, 'soft'));

  // neck stump: short and thick, cut clean
  const nr = 0.075 * u, nl = 0.17 * u;
  const neck = paintFn(cyl(nr * 0.8, nr * 1.05, nl, fine ? 10 : 6), (x, y, z) => (y > nl / 2 - 1e-4 && Math.hypot(x, z) < nr * 0.6 ? L.duckCut : mix(L.duckShade, S.duck, clamp(y / nl + 0.8))));
  g.add(part(neck, null, 'soft', { p: [cx - bx * 1.0, by * 1.25, 0], r: [0, 0, 1.05] }));

  for (const s of [-1, 1]) {
    // drumstick: fat thigh, slim shank, and the knuckle where the foot was cut off
    const hip = [0.1 * u, by * 1.05, s * 0.16 * u], shin = [0.27 * u, by * 1.55, s * 0.2 * u], ankle = [0.4 * u, by * 1.8, s * 0.21 * u];
    const drum = sweep([hip, shin, ankle], { rx: (t) => u * (t < 0.3 ? lerp(0.085, 0.1, t / 0.3) : lerp(0.1, 0.034, Math.pow((t - 0.3) / 0.7, 0.75))), radial: fine ? 8 : 6, tubular: fine ? 6 : 4 });
    g.add(part(paintGrad(drum, L.duckShade, L.duckLight, 'y', 0.7), null, 'soft'));
    g.add(part(sph(0.05 * u, fine ? 8 : 5, fine ? 5 : 3), L.duckBone, 'soft', { p: [ankle[0] + 0.012 * u, ankle[1] + 0.012 * u, ankle[2]], s: [1, 0.9, 1.15] }));
    // wing: a plump little arm folded back along the flank
    const wing = sweep([[cx - 0.2 * u, by * 1.0, s * bz * 0.78], [cx - 0.05 * u, by * 0.92, s * bz * 1.02], [cx + 0.1 * u, by * 0.9, s * bz * 1.1]],
      { rx: (t) => u * 0.062 * Math.pow(Math.sin(Math.PI * lerp(0.12, 0.9, t)), 0.7), radial: fine ? 8 : 5, tubular: fine ? 6 : 3 });
    g.add(part(paintGrad(wing, L.duckShade, L.duckLight, 'y', 0.7), null, 'soft'));
  }
  return g;
}

// A strip of raw pork in char siew marinade lying along x on y = 0: a long uneven cut of
// meat, square in section, red with darker bands where the marinade has pooled and a rind
// of white fat along one edge. fine: false = the cheap version for bits().
function porkStrip(len, wid, thick, seed, fine = true) {
  const R = rng(seed), around = 8, { geo, info } = barGeo(around, fine ? 14 : 9), pos = geo.attributes.position;
  const p1 = R() * TAU, p2 = R() * TAU, wave = lerp(0.006, 0.012, R()), lean = (R() - 0.5) * 0.3;
  const along = (u) => Math.sign(u) * Math.pow(Math.abs(u), 0.4);
  for (let i = 0; i < pos.count; i++) {
    const { u, rho, dy, dz } = info[i], s = along(u), full = Math.pow(rho, 0.22);
    const sq = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.42); // a cut of meat, not a sausage
    const swell = (1 + 0.2 * Math.sin(s * 4.2 + p1)) * (1 + lean * s);
    pos.setXYZ(i, s * len / 2, thick / 2 + sq(dy) * full * (thick / 2) * (1 + 0.14 * Math.sin(s * 5 + p2)), sq(dz) * full * (wid / 2) * swell + wave * Math.sin(s * 3 + p2));
  }
  geo.computeVertexNormals();
  paintFn(geo, (x, y, z, i) => {
    const { u, col } = info[i];
    if (col === 1 && Math.abs(u) < 0.96) return mix(L.porkFat, S.porkStrip, 0.3); // the fat: along the top edge on the cook's side
    const pooled = clamp(0.5 + 0.9 * Math.sin(along(u) * 8 + col * 0.9 + p1)), soaked = clamp(1 - y / (thick * 0.7));
    return mix(mix(S.porkStrip, L.marinade, 0.3 + pooled * 0.6), L.marinadeDeep, soaked * 0.6);
  });
  return part(geo, null, 'gloss');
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
    const t = y / h, blush = Math.pow(clamp((t - 0.5) / 0.42), 1.2);
    return mix(mix(mix(L.bunShade, S.bunDough, clamp(t * 5)), S.bunBlush, blush * 0.95), L.bunCrease, cleft[i] * 0.28);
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

// A slice of raw salmon lying on y = 0 along x: a rounded slab, top side only, with the
// pale lines of fat curving across it.
function salmonSlice(len, wid, thick, lines = 6) {
  const rows = [[0, S.salmon]];
  for (let k = 0; k < lines; k++) {
    const s = (k + 0.8) / (lines + 0.6), e = 0.3 / (lines + 0.6);
    rows.push([s - e, S.salmon], [s, S.salmonStripe], [s + e, S.salmon]);
  }
  rows.push([1, S.salmon]);
  const verts = [], across = [-1, -0.7, 0, 0.7, 1];
  for (const [s, colour] of rows) for (const v of across) {
    const rim = Math.abs(v) === 1 || s === 0 || s === 1;
    const half = (wid / 2) * (1 - 0.3 * Math.pow(Math.abs(2 * s - 1), 3)), bow = len * 0.1 * (1 - v * v); // every line is an arc
    verts.push([(s - 0.5) * len * 0.88 + bow - len * 0.05, rim ? 0.001 : thick * (1 - 0.2 * v * v), v * half, rim ? L.salmonDeep : colour]);
  }
  return part(lattice(verts, across.length), null, 'gloss');
}

// A wedge of lemon lying on its peel on y = 0, along x: two pale cut faces meeting in a
// ridge on top, each edged with white pith and yellow peel.
function lemonWedge(len, r) {
  const N = 6, rows = [], c = Math.SQRT1_2;
  for (let i = 0; i <= N; i++) {
    const t = lerp(-1, 1, i / N), rho = r * Math.pow(Math.max(0, 1 - t * t), 0.6), x = t * len / 2;
    const on = (s, q, colour) => [x, r - q * rho * c, s * q * rho * c, colour]; // on a cut face, q = 0 at the ridge .. 1 at the peel
    const face = (s) => [[x, r - rho * 0.93, s * rho * 0.5, L.lemon], on(s, 1, L.lemon), on(s, 0.87, L.lemonPith), on(s, 0.74, L.lemonFlesh)];
    rows.push(...face(-1), [x, r, 0, L.lemonFlesh], ...face(1).reverse());
  }
  return part(lattice(rows, 9), null, 'gloss');
}

// Crushed ice filling a tray: the salmon lies on it. Returns its height field.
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

// A golden cracker (薄脆) centred on the origin: a little square pillow, puffed in the
// middle and pinched thin along its four edges, the corners pointed.
function crackerGeo(lx, lz, h, R) {
  const geo = sph(1, 8, 4), pos = geo.attributes.position, tone = R();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), th = Math.atan2(z, x), rho = Math.hypot(x, z);
    const k = rho * Math.pow(Math.max(Math.abs(Math.cos(th + Math.PI / 4)), Math.abs(Math.sin(th + Math.PI / 4))), -1.3); // corners where the ball has vertices
    pos.setXYZ(i, Math.cos(th) * k * lx * 0.5, Math.sign(y) * Math.pow(Math.abs(y), 0.8) * h * 0.5, Math.sin(th) * k * lz * 0.5);
  }
  geo.rotateY(Math.PI / 4);
  geo.computeVertexNormals();
  return paintFn(geo, (x, y) => {
    const puff = clamp(Math.abs(y) / (h * 0.5));
    return mix(mix(L.crackerDark, S.cracker, clamp(puff * 2.2)), L.crackerLight, puff * puff * (0.4 + tone * 0.5));
  });
}

// One fine shred of vegetable lying along x, bowed sideways by `bend`.
const shredGeo = (len, w, bend, color) => ribbon([[-len / 2, 0, 0], [-len * 0.1, w * 0.3, bend], [len / 2, 0, -bend * 0.5]], { w, h: w * 0.55, seg: 3, color, taper: 0.5, shade: 0.34 });

// A fleck in a paste or a splash: a tiny curved chip lying along x.
const fleckGeo = (len, w, color) => ribbon([[-len / 2, 0, 0], [0, len * 0.15, 0], [len / 2, 0, 0]], { w, h: 0.004, seg: 2, color, taper: 0.6, shade: 0.2 });

// A dried shrimp lying on y = 0: a small orange curl.
function driedShrimp(R) {
  const r0 = 0.014, span = 3.4, pts = [];
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * span; pts.push([Math.cos(a) * r0, 0.008, Math.sin(a) * r0]); }
  const geo = sweep(pts, { rx: (t) => lerp(0.0085, 0.004, t), radial: 5, tubular: 6 });
  paintFn(geo, (x, y, z, i) => (Math.floor(i / 5) % 2 ? L.driedShrimpDark : L.driedShrimp));
  return part(geo, null, 'soft', { r: [0, R() * TAU, 0] });
}

/* ------------------------------------------------------------------ piles */

const PILES = {
  // a loose bunch of sprigs fanning out from the cook's left, three red chillies in front
  curryleaf(g, w, d) {
    const R = rng(29), area = pad(w * 0.94, d * 0.94), surf = (x, z) => 0.008 + heap(area, 0.05, 0, 1.1)(x, z);
    // the leaves underneath, out of the light
    const under = splat(w * 0.36, 5, 0.1);
    g.add(part(sheet(under, (x, z, f) => (surf(x, z) - 0.004) * (1 - f * f * f), (x, y, z, f) => mix(L.curryDark, L.curryShade, clamp(f * 1.2)), { rings: 3, seg: 18, skirt: 0.002 }), null, 'soft'));
    const stems = [], leaves = [], n = 6;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1), heading = lerp(-1.0, 0.1, f) + (R() - 0.5) * 0.1;
      const sprig = currySprig(-w * 0.41 + R() * 0.02, lerp(d * 0.32, -d * 0.04, f), heading, w * lerp(0.76, 0.68, Math.abs(f - 0.4)), (x, z) => surf(x, z) + (i % 2) * 0.008, R);
      stems.push(sprig.stem); leaves.push(...sprig.leaves);
    }
    // two short ones over the front of the heap
    for (const [fx, fz, heading] of [[-0.2, 0.36, -0.12], [0.02, 0.4, -0.75]]) {
      const sprig = currySprig(fx * w, fz * d, heading, w * 0.5, (x, z) => surf(x, z) + 0.004, R, 4);
      stems.push(sprig.stem); leaves.push(...sprig.leaves);
    }
    g.add(confine(part(merge(leaves), null, 'gloss'), w * 0.49, d * 0.49), part(merge(stems), null, 'soft'));
    [[0.13, 0.33, 2.7], [0.27, 0.36, 3.5], [0.34, 0.2, -2.0]].forEach(([fx, fz, ry]) => {
      const x = fx * w, z = fz * d;
      g.add(place(birdChilli(0.105, R), { p: [x, surf(x, z) + 0.01, z], r: [0, ry, 0] }));
    });
  },
  // one crab in two halves, cut side to cut side, the claws out in front and the big one across the middle
  crab(g, w, d) {
    const k = Math.min(w, d) / 0.33;
    g.add(place(crabHalf(-1, { claw: 0.95, turn: 0.85 }), { p: [-0.015 * k, 0, -0.044 * k], r: [0, -0.12, 0], s: k * 1.1 }));
    g.add(place(crabHalf(1, { claw: 1.22, turn: 1.15 }), { p: [0.015 * k, 0, -0.044 * k], r: [0, 0.12, 0], s: k * 1.1 }));
  },
  // a wide steel bowl of thick dark paste, dried shrimps on top, the spoon standing in it
  kamheong(g, w, d) {
    const r = Math.min(w, d) * 0.485, h = 0.08, y = h * 0.74, rs = r * 0.84, R = rng(37);
    const basin = lathe([[0, 0], [r * 0.42, 0], [r * 0.5, 0.008], [r * 0.8, h * 0.5], [r * 0.95, h - 0.008], [r, h - 0.002], [r, h + 0.004], [r * 0.9, h + 0.004], [r * 0.87, h - 0.004], [r * 0.8, h * 0.6]], 30);
    g.add(part(paintGrad(basin, C.steelDark, lighten(C.steel, 0.3), 'y', 1.4), null, 'metal'));
    // stirred and lumpy: it has to look spooned, not poured
    const lump = (x, z) => Math.sin(x * 52 + 1.1) * Math.cos(z * 47 + 0.3) + 0.6 * Math.sin((x - z) * 78);
    const top = (x, z, f = round(rs).norm(x, z)) => y + 0.034 * (1 - f * f) + 0.005 * lump(x, z) * (1 - f * f * f);
    g.add(part(sheet(round(rs), top, (x, yy, z, f) => mix(mix(L.pasteDark, S.kamHeong, clamp(0.4 + 0.5 * lump(x, z))), L.pasteLight, clamp(lump(x, z) - 0.9) * 0.7), { rings: 6, seg: 26, skirt: 0.006 }), null, 'gloss'));
    const tones = [L.pasteFleckRed, L.pasteFleckGreen, L.pasteFleckRed];
    g.add(strew((R2, i) => fleckGeo(lerp(0.018, 0.026, R2()), 0.011, tones[i % 3]), top, round(rs), { n: 18, seed: 39, lift: 0.001, rise: 0, kind: 'gloss', outer: 0.82 }));
    for (const s of spots(4, round(rs), R, { inner: 0.2, outer: 0.5, phase: 3.9 })) g.add(place(group([driedShrimp(R)]), { p: [s.x, top(s.x, s.z) - 0.001, s.z], s: 1.5 }));
    // serving spoon: its bowl is dug into the paste, the handle leans on the rim toward the cook's right
    const rc = 0.04, cup = lathe([[0, -0.016], [rc * 0.6, -0.012], [rc * 0.95, -0.002], [rc, 0.004], [rc * 0.88, 0.004], [rc * 0.7, -0.004], [0, -0.008]], 14).scale(1.25, 1, 0.85);
    const spoon = group([
      part(cup, lighten(C.steel, 0.3), 'metal'),
      part(sph(rc * 0.7, 8, 5).scale(1.2, 0.4, 0.82), S.kamHeong, 'gloss', { p: [0, -0.002, 0] }),
      part(sweep([[rc * 1.1, 0.002, 0], [r * 0.55, 0.008, 0], [r * 0.98, 0.015, 0], [r * 1.2, 0.017, 0]], { rx: 0.011, ry: 0.005, radial: 5, tubular: 8 }), lighten(C.steel, 0.25), 'metal'),
    ]);
    g.add(place(spoon, { p: [-r * 0.22, top(-r * 0.22, r * 0.2) + 0.012, r * 0.2], r: [0, 0.62, 0] }));
  },
  // one whole bird on its back across the tray, drumsticks up
  duck(g, w, d) {
    g.add(place(duck(Math.min(w, d) * 0.94), { p: [0.002, 0, 0.012], r: [0, 0.5, 0] }));
  },
  // four long strips side by side in a pool of red marinade
  porkstrip(g, w, d) {
    const area = pad(w * 0.97, d * 0.97), R = rng(59);
    const streak = (x, z) => clamp(0.5 + Math.sin(x * 21 + z * 9) * Math.cos(z * 26 - x * 5));
    g.add(part(sheet(area, () => 0.007, (x, y, z, f) => mix(mix(L.marinade, L.marinadeDeep, streak(x, z)), L.marinadeDeep, Math.pow(f, 4) * 0.6), { rings: 3, seg: 20, skirt: 0.003 }), null, 'gloss'));
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * d * 0.225 + (R() - 0.5) * 0.008;
      g.add(place(group([porkStrip(w * lerp(0.76, 0.88, R()), d * 0.225, lerp(0.038, 0.046, R()), 61 + i)]), { p: [(R() - 0.5) * 0.02, 0.004 + (i % 2) * 0.004, z], r: [0, 0.08 + (R() - 0.5) * 0.2, (R() - 0.5) * 0.05] }));
    }
  },
  // a small blue-and-white pot brimming with clear amber glaze, the basting brush resting in it
  glaze(g, w, d) {
    const k = Math.min(w, d) / 0.33, r = 0.11 * k, h = 0.1, y = h * 0.9, rs = r * 0.87, W = C.ceramic, B = C.ceramicBlue, px = -0.04 * k, pz = -0.045 * k;
    const pot = group([], { p: [px, 0, pz] });
    pot.add(part(lathe([[0, 0, W], [r * 0.7, 0, W], [r * 0.8, 0.006, W], [r * 0.97, h * 0.22, W], [r * 0.97, h * 0.22, B], [r, h * 0.4, B], [r, h * 0.4, W], [r * 0.98, h * 0.72, W], [r * 0.98, h * 0.72, B], [r * 0.95, h * 0.84, B],
      [r * 0.95, h * 0.84, W], [r * 0.97, h * 0.97, W], [r * 0.99, h, W], [r * 0.95, h + 0.005, W], [r * 0.89, h, W], [r * 0.87, h * 0.86, W]], 26), null, 'gloss'));
    // clear and still like honey: deep where the pot is deep, light where it thins against the white wall, one broad highlight
    const shine = (x, z) => clamp(1.5 - Math.abs(x * 0.6 + z * 0.8 + rs * 0.42) / (rs * 0.12)) * clamp(2 - Math.abs(x * 0.8 - z * 0.6 + rs * 0.1) / (rs * 0.3));
    pot.add(part(sheet(round(rs), () => y, (x, yy, z, f) => mix(mix(mix(L.glazeDeep, S.glaze, Math.pow(f, 2.4)), L.glazeShine, Math.pow(f, 9) * 0.8), L.glazeGlint, shine(x, z) * 0.9), { rings: 6, seg: 24, skirt: 0.004 }), null, 'gloss'));
    // it has run over the lip and down the front of the pot
    [[0.5, 0.6], [1.15, 0.38], [-0.2, 0.3]].forEach(([a, run]) => {
      const ox = Math.sin(a), oz = Math.cos(a), at = (rr, yy) => [ox * rr, yy, oz * rr];
      pot.add(part(ribbon([at(rs * 0.96, y + 0.002), at(r * 0.97, h + 0.008), at(r * 1.035, h * lerp(1, 0.6, run)), at(r * 1.04, h * (1 - run))], { w: (t) => lerp(0.022, 0.016, t), h: 0.006, seg: 7, color: (t) => mix(L.glazeShine, S.glaze, clamp(t * 2)), taper: 0.9, shade: 0.3 }), null, 'gloss'));
      pot.add(part(sph(0.012, 7, 5), S.glaze, 'gloss', { p: at(r * 1.04, h * (1 - run)), s: [1, 1.25, 0.8] }));
    });
    g.add(pot);
    // brush: bristles in the glaze, the wooden handle leaning on the lip toward the cook's right
    const brush = group([
      part(paintGrad(rbox(0.056, 0.014, 0.044, 0.005, 1), S.glaze, L.bristle, 'x', 0.45), null, 'gloss', { p: [0.026, 0, 0] }),
      part(rbox(0.024, 0.016, 0.046, 0.004, 1), lighten(C.steel, 0.2), 'metal', { p: [0.064, 0, 0] }),
      part(paintGrad(rbox(0.14, 0.015, 0.028, 0.007, 1), C.wood, C.woodLight, 'y'), null, 'soft', { p: [0.144, 0, 0] }),
    ], { p: [px - 0.035 * k, y + 0.003, pz - 0.015 * k], r: [0, -0.62, 0.15] });
    g.add(brush);
    for (const [fx, fz, s] of [[0.2, 0.36, 1], [0.33, 0.3, 0.7], [-0.36, 0.3, 0.8]]) g.add(part(sph(0.015 * s, 7, 4), S.glaze, 'gloss', { p: [fx * w, 0.004, fz * d], s: [1, 0.45, 1] }));
  },
  // six peach buns in two rows on a floured linen cloth
  buns(g, w, d) {
    const area = pad(w * 0.99, d * 0.99), R = rng(43);
    const crumple = (x, z) => Math.sin(x * 44 + 1) * Math.cos(z * 39 + 2), dust = (x, z) => clamp(Math.sin(x * 61 + 3) * Math.cos(z * 67 + 1) * 1.6 - 0.1);
    g.add(part(sheet(area, (x, z, f) => 0.006 + 0.003 * crumple(x, z) + 0.028 * Math.pow(f, 7) * (0.6 + 0.4 * crumple(x * 0.5, z * 0.5)),
      (x, y, z) => mix(mix(L.cloth, L.clothShade, clamp(0.5 - 0.5 * crumple(x, z)) * 0.6), L.flour, dust(x, z) * 0.6), { rings: 5, seg: 24, skirt: 0.002 }), null, 'matte'));
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
      const bun = peachBun(0.05, 0.096);
      g.add(place(bun, { p: [(i - 1) * w * 0.31 + (R() - 0.5) * 0.008, 0.008, (j - 0.5) * d * 0.44 + (R() - 0.5) * 0.008], r: [0, (R() - 0.5) * 0.5, 0] }));
    }
  },
  // yee sang vegetables: five long heaps of fine shreds side by side, a rainbow in stripes
  veg(g, w, d) {
    const sw = w / VEG.length;
    VEG.forEach((colour, i) => {
      const cx = (i - (VEG.length - 1) / 2) * sw, area = pad(sw * 1.04, d * 0.97), h = group([], { p: [cx, 0, 0] });
      // a long loaf of a heap: it rounds off toward both ends instead of standing like a sheaf
      const surf = (x, z) => heap(area, 0.08, 0.008, 1.25)(x, z) * (0.3 + 0.7 * Math.sqrt(Math.max(0, 1 - Math.pow(z / (d * 0.49), 2))));
      const light = lighten(colour, 0.22), deep = darken(colour, 0.3), streak = (x, z) => 0.5 + 0.5 * Math.sin(x * 210 + z * 30 + i);
      // the shreds underneath: streaked, so that the gaps between the top ones do not read as a slab
      h.add(part(sheet(area, (x, z) => surf(x, z) - 0.002, (x, y, z, f) => mix(mix(colour, deep, streak(x, z) * 0.6), deep, f * f * 0.8), { rings: 3, seg: 14, skirt: 0.004 }), null, 'soft'));
      h.add(confine(strew((R) => shredGeo(lerp(0.075, 0.11, R()), 0.012, (R() - 0.5) * 0.02, mix(colour, light, R())), surf, area,
        { n: 26, seed: 107 + i * 2, lift: 0.003, rise: 0.008, outer: 0.9, turn: (R) => Math.PI / 2 + (R() - 0.5) * 0.7 }), sw * 0.5, d * 0.488));
      g.add(h);
    });
  },
  // five slices fanned out on crushed ice, a lemon wedge on a leaf in the corner
  salmon(g, w, d) {
    const area = pad(w * 0.98, d * 0.98), ice = iceBed(g, area, 0.03, 23), n = 5, pivot = d * 0.62, reach = d * 0.6;
    for (let i = 0; i < n; i++) {
      const a = lerp(-0.42, 0.42, i / (n - 1)), x = Math.sin(a) * reach - w * 0.06, z = pivot - Math.cos(a) * reach + d * 0.04;
      // each slice leans on the one before it, like roof tiles
      const slice = group([place(salmonSlice(d * 0.62, w * 0.27, 0.018), { r: [0.32, 0, 0] })], { p: [x, ice(x, z) + 0.012 + i * 0.004, z], r: [0, Math.PI / 2 - a, 0] });
      g.add(slice);
    }
    // a lemon wedge on a green leaf in the front corner: the two colours no other tray on ice has
    const lx = w * 0.29, lz = d * 0.31, ly = ice(lx, lz);
    g.add(part(ribbon([[lx - 0.075, ly + 0.002, lz + 0.03], [lx - 0.01, ly + 0.012, lz - 0.005], [lx + 0.05, ly + 0.004, lz - 0.05]], { w: (t) => 0.105 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.7), h: 0.006, seg: 6, taper: 1, shade: 0.35, color: (t) => mix(L.garnish, L.garnishDark, t * 0.5) }), null, 'soft'));
    g.add(place(group([lemonWedge(0.12, 0.04)]), { p: [lx, ly + 0.004, lz + 0.01], r: [0.2, 0.3, 0] }));
  },
  // a heap of golden pillows, and a little red dish of crushed peanuts in the front corner
  crackers(g, w, d) {
    const R = rng(71), cx = -w * 0.05, cz = -d * 0.05, area = pad(w * 0.88, d * 0.88), surf = (x, z) => 0.006 + heap(area, 0.07, 0.006, 0.85)(x, z);
    const dx = w * 0.28, dz = d * 0.29, rd = 0.056, mound = group([], { p: [cx, 0, cz] });
    // the crackers underneath, out of the light
    mound.add(part(sheet(pad(w * 0.62, d * 0.62), (x, z, f) => (surf(x, z) - 0.006) * (1 - Math.pow(f, 4)), (x, y, z, f) => mix(L.crackerShade, darken(L.crackerShade, 0.4), clamp(f * 1.2)), { rings: 3, seg: 18, skirt: 0.002 }), null, 'soft'));
    spots(38, area, R, { outer: 0.8, phase: 1.3 }).forEach((s, i) => {
      if (Math.hypot(s.x + cx - dx, s.z + cz - dz) < rd + 0.03) return; // the dish stands there
      const one = part(crackerGeo(lerp(0.056, 0.066, R()), lerp(0.048, 0.056, R()), 0.03, R), null, 'gloss');
      one.rotation.set((R() - 0.5) * 0.7, 0, (R() - 0.5) * 0.7);
      mound.add(sit(group([one]), surf, s.x, s.z, { ry: s.ry, lift: 0.012 + (i % 3) * 0.004 }));
    });
    g.add(mound);
    const dish = group([], { p: [dx, 0.002, dz] }), Rd = L.dishRed, W = C.ceramic;
    dish.add(part(lathe([[0, 0, Rd], [rd * 0.55, 0, Rd], [rd * 0.95, 0.02, Rd], [rd, 0.026, Rd], [rd * 0.97, 0.029, Rd], [rd * 0.92, 0.026, Rd], [rd * 0.92, 0.026, W], [rd * 0.55, 0.01, W], [0, 0.008, W]], 18), null, 'gloss'));
    const top = (x, z) => 0.016 + 0.02 * (1 - (x * x + z * z) / (rd * rd * 0.68));
    dish.add(part(sheet(round(rd * 0.82), top, (x, y, z, f) => mix(S.peanut, L.peanutDark, f * f), { rings: 2, seg: 12, skirt: 0.006 }), null, 'matte'));
    // crushed, not ground: the bigger bits show
    for (const s of spots(9, round(rd * 0.8), R, { outer: 0.78 })) {
      const bit = part(box(0.014, 0.009, 0.011), mix(S.peanut, R() < 0.3 ? L.peanutDark : L.peanutLight, 0.6), 'soft', { p: [s.x, top(s.x, s.z) + 0.002, s.z] });
      bit.rotation.set(R() * 2, s.ry, R() * 2);
      dish.add(bit);
    }
    g.add(dish);
  },
};

export const INGREDIENT_IDS = Object.keys(PILES);

// The raw ingredient heaped in a tray whose inner floor is w x d. Origin: centre of the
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
    splash(g, S.kamHeong, L.pasteLight, seed, 3);
    const tones = [L.pasteFleckRed, L.pasteFleckGreen];
    g.add(strew((R, i) => fleckGeo(0.03, 0.016, tones[i % 2]), FLAT, round(0.06), { n: 6, seed: seed + 5, lift: 0.014, rise: 0, kind: 'gloss', outer: 0.8 }));
  },
  // one small whole bird
  duck(g, seed) {
    g.add(group([centred(duck(0.2, false))], { r: [0, rng(seed)() * TAU, 0] }));
  },
  // two strips, one lying across the other
  porkstrip(g, seed) {
    const R = rng(seed), both = group([], { r: [0, R() * TAU, 0] });
    for (let i = 0; i < 2; i++) both.add(place(group([porkStrip(0.2, 0.046, 0.034, seed * 3 + i, false)]), { p: [0, i * 0.02, (i - 0.5) * 0.02], r: [0, (i - 0.5) * 0.9 + (R() - 0.5) * 0.2, i * 0.06] }));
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
      g.add(part(crackerGeo(0.062, 0.05, 0.024, R), null, 'gloss', { p: [s.x, 0.018 + (i < 2 ? 0.016 : 0), s.z], r: [(R() - 0.5) * 0.5, s.ry, (R() - 0.5) * 0.5] }));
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
