// The prize decorations of chapter 3 (大炒) and chapter 4 (酒楼): what 一锅端 is given after
// levels 3, 6 and 9 of each chapter, in three versions: 普通款, 升级款, 满星款.
//
// Units are the game's (1 = 1 metre at toy scale, a customer is 1.62 tall). Origins:
//   floor    stands on y = 0, the origin under its centre, front toward +Z
//   hanging  hangs from the origin, everything below y = 0
//   wall     the origin is the centre of its back plane (z = 0), front toward +Z
//
//   id            kind      普通 / 升级 / 满星: about width x height x depth
//   daichow-3     floor     2.3x1.3x1.4 / 1.6x1.5x0.7 / 2.4x2.8x1.1
//   daichow-6     floor     1.9x1.0x1.9 / 2.3x0.9x2.2 / 3.3x1.2x2.9
//   daichow-9     wall      3.4x1.1x0.1 / 3.4x1.2x0.7 / 3.8x3.3x1.3
//   restaurant-3  hanging   0.8x1.3x0.8 / 1.6x2.0x1.6 / 2.3x2.0x2.3
//   restaurant-6  floor     1.3x1.7x1.3 / 1.2x1.6x1.2 / 2.7x2.2x1.2
//   restaurant-9  wall      2.0x1.9x0.1 / 2.8x1.8x0.3 / 4.1x2.9x0.5 (lamps included)
//
// Built with the game's own kit. What glows is a 'glow' surface or an additive halo; the
// 满星 versions also carry ONE real point light each (named 'decor-light', no shadow).
// Fish, bubbles, flames and cloth are modelled in a still pose.
import {
  THREE, C, TAU, rng, lerp, clamp, part, group, place, bake, label, glow,
  box, rbox, cyl, cone, sph, capsule, torus, disc, quad, lathe, sweep, blob,
  paintFn, paintGrad, merge, mix, darken, lighten, FONT_DISPLAY,
} from '../../src/art/kit.js';
import { dish as wokDish } from '../../src/art/daidish.js';
import { dish as banquetDish } from '../../src/art/restodish.js';
import { teaPot, chilliSaucer } from '../../src/art/daichow.js';

const PI = Math.PI;

// Every character painted on these things, for fontsReady().
export const DECOR_TEXT = '一锅端大炒生猛海鲜活鱼小夜宵福年有余RM0123456789·/斤';

// Colours the shared palette does not have.
const P = {
  waterTop: 0xa8f4ea, water: 0x35c9c4, waterDeep: 0x0e5f7c, sand: 0xe8cf97, weed: 0x2fae6a, weedDark: 0x15774f,
  frame: 0x2c3a44, steelBlue: 0x7e929f, foam: 0xf1f3f0, tileBlue: 0x2f78b7, hose: 0x2f3a3a,
  fishOrange: 0xff7a2a, fishRed: 0xee3a2c, fishGold: 0xffb52e, fishSilver: 0xd5e2ea, fishBrown: 0x9a6b3f, fishBlack: 0x2a2a34,
  crab: 0xe2622c, crabDark: 0xa33a1c, lobster: 0xc4361f, lobsterDark: 0x7d1e14,
  rosewood: 0x6b2c1c, rosewoodDark: 0x3f1810, rosewoodLight: 0x9a4a2c, camphor: 0xc98a4b, camphorLight: 0xe9b878, camphorDark: 0x7a4522,
  gilt: 0xf2b53a, giltLight: 0xffe08a, giltDeep: 0xb0701c, lacquer: 0xc8231c, lacquerDeep: 0x7d1216,
  jade: 0x1fa07a, cobalt: 0x2a5cb8, cloth: 0xc9242a, clothFold: 0x7d1220, ribbon: 0xe02a24,
  lampWarm: 0xffc27a, crystal: 0xfffaf0, crystalWarm: 0xffdc9a, crystalCool: 0xcfe6ff,
  blackIron: 0x211d24, night: 0x1d1420,
};

/* ------------------------------------------------------- shaping helpers */

const SUN = new THREE.Vector3(0.28, 0.8, 0.53).normalize();

// Paint a geometry with the light already in the colour, for 'glow' surfaces that still
// have to look round (fish in a lit tank, crystals). color: hex or fn(x, y, z, i) -> hex.
function lit(geo, color, { lo = 0.5, hi = 1.12, dir = SUN } = {}) {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const n = geo.attributes.normal, base = new THREE.Color(), out = new THREE.Color();
  return paintFn(geo, (x, y, z, i) => {
    base.set(typeof color === 'function' ? color(x, y, z, i) : color);
    const k = 0.5 + 0.5 * (n.getX(i) * dir.x + n.getY(i) * dir.y + n.getZ(i) * dir.z);
    return out.copy(base).multiplyScalar(lerp(lo, hi, k));
  });
}
const glowing = (geo, color, t, opts) => part(lit(geo, color, opts), null, 'glow', t);

// The same model part in either finish: lit by the scene, or carrying its own light.
const skin = (kind) => (geo, color, t) => {
  if (kind === 'glow') return glowing(geo, color, t);
  if (typeof color === 'function') return part(paintFn(geo, color), null, kind, t);
  return part(geo, color, kind, t);
};

// A pointed leaf / feather / petal / flame lick: from the origin along +Y, `len` long and
// `w` wide, domed toward +Z by th. fat < 1 puts its widest place near the root, > 1 near
// the tip. bend curls it toward +X, lean lets the tip fall toward +Z. color: hex, or
// [root, tip], or fn(u, v) with u along and v across (-1..1). both: seen from behind too.
function petal(len, w, { th = w * 0.22, bend = 0, lean = 0, fat = 0.75, nu = 5, nv = 2, both = false, round = 0.8 } = {}) {
  const pos = [], idx = [], uv = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = (j / nv) * 2 - 1, half = (w / 2) * Math.pow(Math.max(0, Math.sin(PI * Math.pow(lerp(0.04, 1, u), fat))), round);
    const dome = th * (1 - v * v) * Math.sin(PI * clamp(u * 0.9 + 0.08));
    pos.push(v * half + bend * u * u * len, u * len, dome + lean * u * u * len);
    uv.push(u, v);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (both) { // the back is a second skin with its own normals
    const n = pos.length / 3, nor = Array.from(g.attributes.normal.array), front = idx.length;
    for (let i = 0; i < front; i += 3) idx.push(idx[i] + n, idx[i + 2] + n, idx[i + 1] + n);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos.concat(pos), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor.concat(nor.map((v) => -v)), 3));
    g.setIndex(idx); uv.push(...uv);
  }
  g.userData.uv = uv;
  return g;
}
const byU = (geo, color) => {
  const uv = geo.userData.uv;
  if (Array.isArray(color)) { const [a, b] = color; return (x, y, z, i) => mix(a, b, uv[i * 2]); }
  if (typeof color === 'function') return (x, y, z, i) => color(uv[i * 2], uv[i * 2 + 1]);
  return color;
};

// A rounded relief tube along points [x, y, z?] in the XY plane: only its front is built.
// radius(t); flat = how far it stands out. color: hex or fn(t, c) with c = -1..1 across
// (+1 on the left of the direction of travel).
function relief(points, radius, { flat = 0.6, seg = 40, radial = 8, color = 0xffffff } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2] || 0)));
  curve.arcLengthDivisions = 400;
  const rad = typeof radius === 'function' ? radius : () => radius, col = typeof color === 'function' ? color : () => color;
  const pos = [], nor = [], cols = [], idx = [], P0 = new THREE.Vector3(), T = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, r = Math.max(1e-4, rad(t));
    curve.getPointAt(t, P0); curve.getTangentAt(t, T);
    const l = Math.hypot(T.x, T.y) || 1, nx = -T.y / l, ny = T.x / l;
    for (let j = 0; j <= radial; j++) {
      const a = lerp(-0.3, PI + 0.3, j / radial), ca = Math.cos(a), sa = Math.sin(a), m = Math.hypot(ca * flat, sa);
      pos.push(P0.x + nx * ca * r, P0.y + ny * ca * r, P0.z + sa * r * flat);
      nor.push((nx * ca * flat) / m, (ny * ca * flat) / m, sa / m);
      c.set(col(t, ca, i)); cols.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + 1, d = a + radial + 1, e = d + 1;
    idx.push(a, b, d, b, e, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.setIndex(idx);
  g.userData.curve = curve;
  return g;
}

// A plate with a soft edge standing in the XY plane, facing +Z, back on z = 0.
// outline: [[x, y], ...]; holes: more such outlines.
function plate(outline, depth = 0.03, bevel = 0.008, holes = []) {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const b = Math.min(bevel, depth / 2 - 1e-4);
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, steps: 1 });
  g.translate(0, 0, b);
  g.deleteAttribute('uv');
  return g;
}
function roundRect(w, h, r, n = 5) {
  const pts = [];
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) {
    const a = (a0 + i / n) * PI / 2;
    pts.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]);
  }
  return pts;
}

// A rectangular frame (picture frame) in the XY plane: four rounded bars, `t` thick.
function frameBars(w, h, t, d, color, kind, z = 0) {
  const g = group([], { p: [0, 0, z] });
  for (const s of [-1, 1]) {
    g.add(part(rbox(w, t, d, Math.min(t, d) * 0.3, 1), color, kind, { p: [0, s * (h / 2 - t / 2), d / 2] }));
    g.add(part(rbox(t, h, d, Math.min(t, d) * 0.3, 1), color, kind, { p: [s * (w / 2 - t / 2), 0, d / 2] }));
  }
  return g;
}

// Points of a line with its corners rounded off by `r`.
function rounded(points, r = 0.03, n = 4) {
  if (points.length < 3) return points;
  const V = (p) => new THREE.Vector3(p[0], p[1], p[2] || 0), out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const a = V(points[i - 1]), b = V(points[i]), c = V(points[i + 1]), k1 = Math.min(r, a.distanceTo(b) / 2), k2 = Math.min(r, b.distanceTo(c) / 2);
    const p0 = b.clone().lerp(a, k1 / a.distanceTo(b)), p2 = b.clone().lerp(c, k2 / b.distanceTo(c));
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; out.push([p0.x * u * u + 2 * b.x * u * t + p2.x * t * t, p0.y * u * u + 2 * b.y * u * t + p2.y * t * t, p0.z * u * u + 2 * b.z * u * t + p2.z * t * t]); }
  }
  out.push(points[points.length - 1]);
  return out;
}

/* ------------------------------------------- pictures, glass and halos */

const pictures = new Map(); // canvas pictures are painted once and shared
function picture(key, w, h, draw) {
  let t = pictures.get(key);
  if (t) return t;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  pictures.set(key, t);
  return t;
}
const hex = (c) => '#' + new THREE.Color(c).getHexString();

// A flat picture facing +Z. mode: 'lit' (paint on a board), 'glow' (its own light) or
// 'add' (light added to whatever is behind it).
function sheet(map, w, h, mode, t, { opacity = 1, geo = null, order = 0 } = {}) {
  const mat = mode === 'lit' ? new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.75 })
    : new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, opacity, depthWrite: mode === 'glow', blending: mode === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending });
  const m = new THREE.Mesh(geo || new THREE.PlaneGeometry(w, h), mat);
  m.userData.noBake = true; m.userData.noOutline = true;
  if (mode === 'add') { m.renderOrder = 4; m.userData.noBounds = true; }
  if (order) m.renderOrder = order;
  m.receiveShadow = mode === 'lit';
  return place(m, t);
}

// The front of a glass tank: hardly there, two slanting reflections and a bright edge.
const glassPicture = () => picture('glass', 256, 128, (x, w, h) => {
  x.fillStyle = 'rgba(200,255,250,0.05)'; x.fillRect(0, 0, w, h);
  for (const [a, b, o] of [[0.1, 0.09, 0.3], [0.22, 0.03, 0.22], [0.78, 0.05, 0.16]]) {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgba(255,255,255,${o})`); g.addColorStop(1, 'rgba(255,255,255,0.02)');
    x.fillStyle = g; x.beginPath();
    x.moveTo(w * (a + 0.08), 0); x.lineTo(w * (a + b + 0.08), 0); x.lineTo(w * (a + b - 0.04), h); x.lineTo(w * (a - 0.04), h); x.fill();
  }
  x.strokeStyle = 'rgba(220,255,250,0.35)'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, h - 3);
});

let waterMat = null;
function waterSheet(geo, t, color = 0x57d6cc, opacity = 0.6) {
  waterMat = waterMat || new Map();
  const key = color + ':' + opacity;
  if (!waterMat.has(key)) waterMat.set(key, new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.08, metalness: 0, depthWrite: false }));
  const m = new THREE.Mesh(geo, waterMat.get(key));
  m.userData.noBake = true; m.userData.noOutline = true; m.receiveShadow = true; m.renderOrder = 2;
  return place(m, t);
}

// Soft halos at many places in one draw call: points = [[x, y, z], ...].
const haloPicture = () => picture('halo', 128, 128, (x, w) => {
  const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,0.5)'); g.addColorStop(0.55, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, w);
});
const starPicture = () => picture('star', 128, 128, (x, w) => {
  const c = w / 2;
  x.globalCompositeOperation = 'lighter';
  for (const a of [0, PI / 2]) {
    x.save(); x.translate(c, c); x.rotate(a); x.scale(1, 0.07);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, c);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, c, 0, TAU); x.fill(); x.restore();
  }
  const g = x.createRadialGradient(c, c, 0, c, c, c * 0.35);
  g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, w);
});
function halos(points, color, size, opacity = 0.7, map = haloPicture()) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map, color, size, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true }));
  m.userData.noBake = true; m.userData.noOutline = true; m.renderOrder = 5;
  // three.js sizes points without looking at the lens: keep `size` in world units
  m.onBeforeRender = (r, s, camera) => { m.material.size = size * camera.projectionMatrix.elements[5]; };
  return m;
}

// A finished model at another size (the light and halos inside go along).
function fitted(model, s) {
  model.scale.setScalar(s);
  return group([model], null, model.name);
}

// Light thrown on the wall behind a wall thing (a flat halo: a sprite would cut into the wall).
const wash = (color, w, h, opacity, p) => {
  const m = sheet(haloPicture(), w, h, 'add', { p }, { opacity });
  m.material.color.set(color); m.renderOrder = 1;
  return m;
};

function lamp(color, intensity, distance, p) {
  const l = new THREE.PointLight(color, intensity, distance, 1.6);
  l.name = 'decor-light';
  return place(l, { p });
}

function fit(mesh, maxW) {
  const w = mesh.geometry.parameters.width;
  if (w > maxW) mesh.scale.setScalar(maxW / w);
  return mesh;
}

/* ------------------------------------------------------------ sea life */

// A fish seen from the side, `len` long, head toward +X, centred on its body.
// look: back / belly colours, deep = height for its length, mark(x, y) -> colour or null
// (x, y in fish lengths), fin colour. finish: 'glow' in a lit tank, or a kit kind.
function fish(len, { back, belly = lighten(back, 0.6), deep = 0.42, fin = darken(back, 0.15), mark = null, finish = 'glow', eye = 1 }) {
  const S = skin(finish), body = sph(0.5, 16, 10), pos = body.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), k = x < 0 ? lerp(1, 0.3, Math.pow(-x * 2, 1.4)) : 1; // tapers to the tail
    pos.setXYZ(i, x * 0.82, pos.getY(i) * deep * k * (x > 0 ? 1.0 : 1) + (x > 0 ? 0 : 0.012), pos.getZ(i) * Math.min(deep, 0.42) * 0.7 * k);
  }
  body.computeVertexNormals();
  const shade = (x, y) => (mark && mark(x, y)) || mix(belly, back, clamp((y / deep) * 1.3 + 0.62));
  const g = group([S(body, shade)], { s: len }, 'fish');
  for (const s of [-1, 1]) g.add(S(petal(0.3, 0.17, { th: 0.02, both: true, fat: 1.3 }), fin, { p: [-0.36, 0.01, 0], r: [0, 0, PI / 2 - s * 0.55] }));
  g.add(S(petal(0.3, 0.2, { th: 0.02, both: true, bend: -0.5 }), fin, { p: [0.08, deep * 0.36, 0], r: [0, 0, 0.75] }));
  g.add(S(petal(0.18, 0.12, { th: 0.02, both: true }), fin, { p: [-0.02, -deep * 0.38, 0], r: [0, 0, PI - 0.7] }));
  for (const s of [-1, 1]) {
    g.add(S(petal(0.2, 0.12, { th: 0.02, both: true }), lighten(fin, 0.15), { p: [0.12, -0.05, s * deep * 0.33], r: [s * -0.5, 0, PI / 2 + 0.5] }));
    g.add(S(sph(0.052 * eye, 9, 6), 0xffffff, { p: [0.29, 0.045, s * Math.min(deep, 0.42) * 0.22], s: [1, 1, 0.6] }));
    g.add(S(sph(0.032 * eye, 7, 5), 0x17131a, { p: [0.3, 0.045, s * (Math.min(deep, 0.42) * 0.22 + 0.022)], s: [1, 1, 0.6] }));
  }
  return g;
}
const SPOTS = (color, n = 5, size = 0.035, seed = 1) => { // speckles for groupers
  const R = rng(seed), pts = Array.from({ length: n * 5 }, () => [lerp(-0.34, 0.3, R()), lerp(-0.1, 0.2, R())]);
  return (x, y) => (pts.some(([a, b]) => Math.hypot(x - a, y - b) < size) ? color : null);
};
const KINDS = {
  tilapia: { back: P.fishOrange, belly: 0xffe0b0, deep: 0.46, fin: 0xff5a24 },
  snapper: { back: P.fishRed, belly: 0xffb7a0, deep: 0.44, fin: 0xff6a3a },
  grouper: { back: P.fishBrown, belly: 0xf0dcb4, deep: 0.5, fin: 0x7a5230, mark: SPOTS(0x5b3c22, 6, 0.04, 4) },
  star: { back: 0xf2402c, belly: 0xffc4a4, deep: 0.46, fin: 0xd42a24 }, // 东星斑
  pomfret: { back: 0xaec6d6, belly: 0xffffff, deep: 0.68, fin: 0x8fabc0 },
  gold: { back: P.fishGold, belly: 0xfff0b8, deep: 0.5, fin: 0xff9a2a },
};

// A crab facing +Z, about 0.5 wide for s = 1, sitting on y = 0 with its claws up.
function crab(s = 1, { finish = 'glow', color = P.crab, dark = P.crabDark, tied = true } = {}) {
  const S = skin(finish), g = group([], { s }, 'crab');
  const shell = sph(0.5, 16, 10);
  shell.scale(0.3, 0.16, 0.22);
  g.add(S(shell, (x, y) => mix(lighten(color, 0.55), color, clamp(y / 0.05 + 0.75)), { p: [0, 0.1, 0] }));
  for (const [x, z] of [[-0.05, 0.02], [0.05, 0.02], [0, -0.03]]) g.add(S(sph(0.016, 6, 4), lighten(color, 0.3), { p: [x, 0.176, z] }));
  for (const k of [-1, 1]) {
    g.add(S(sweep([[k * 0.12, 0.1, 0.06], [k * 0.2, 0.11, 0.12], [k * 0.2, 0.17, 0.16]], { rx: 0.024, radial: 6, tubular: 6 }), dark));
    const claw = sph(0.5, 12, 8); claw.scale(0.11, 0.17, 0.09);
    g.add(S(claw, color, { p: [k * 0.2, 0.23, 0.17], r: [0, 0, -k * 0.25] }));
    g.add(S(petal(0.13, 0.055, { th: 0.03, both: true, bend: k * 0.35 }), lighten(color, 0.35), { p: [k * 0.175, 0.28, 0.17], r: [0, 0, 0] }));
    g.add(S(petal(0.12, 0.05, { th: 0.03, both: true, bend: -k * 0.45 }), lighten(color, 0.2), { p: [k * 0.235, 0.28, 0.17], r: [0, 0, -k * 0.25] }));
    if (tied) g.add(S(torus(0.057, 0.012, 5, 12), 0xf4f7ff, { p: [k * 0.2, 0.225, 0.17], r: [PI / 2, 0.1, 0] }));
    for (let i = 0; i < 3; i++) g.add(S(sweep([[k * 0.12, 0.09, -0.02 - i * 0.03], [k * (0.24 + i * 0.008), 0.13 - i * 0.012, -0.03 - i * 0.045], [k * (0.3 - i * 0.01), 0.005, 0.0 - i * 0.07]], { rx: (t) => lerp(0.02, 0.007, t), radial: 5, tubular: 6 }), i % 2 ? color : dark));
    g.add(S(cyl(0.008, 0.01, 0.05, 5), dark, { p: [k * 0.045, 0.165, 0.09], r: [0.4, 0, 0] }));
    g.add(S(sph(0.022, 8, 6), 0x17131a, { p: [k * 0.045, 0.195, 0.1] }));
  }
  g.add(S(torus(0.03, 0.006, 4, 8, PI), dark, { p: [0, 0.085, 0.108], r: [0, 0, PI] }));
  return g;
}

// A lobster seen from above, lying along +X (head), 0.62 long for s = 1, on y = 0.
function lobster(s = 1, { finish = 'glow' } = {}) {
  const S = skin(finish), c = P.lobster, dk = P.lobsterDark, g = group([], { s }, 'lobster');
  const head = sph(0.5, 14, 10); head.scale(0.27, 0.15, 0.15);
  g.add(S(head, c, { p: [0.08, 0.08, 0] }));
  for (let i = 0; i < 5; i++) { const seg = sph(0.5, 12, 8); const k = 1 - i * 0.09; seg.scale(0.085, 0.13 * k, 0.15 * k); g.add(S(seg, i % 2 ? dk : lighten(c, 0.12), { p: [-0.05 - i * 0.052, 0.075 - i * 0.006, 0] })); }
  for (const a of [-0.6, -0.3, 0, 0.3, 0.6]) g.add(S(petal(0.11, 0.06, { th: 0.012, both: true, fat: 1.3 }), c, { p: [-0.29, 0.05, 0], r: [-PI / 2, 0, PI / 2 + a] }));
  for (const k of [-1, 1]) {
    g.add(S(sweep([[0.15, 0.07, k * 0.05], [0.24, 0.08, k * 0.11], [0.3, 0.09, k * 0.11]], { rx: 0.02, radial: 6, tubular: 6 }), dk));
    const claw = sph(0.5, 12, 8); claw.scale(0.17, 0.07, 0.095); g.add(S(claw, c, { p: [0.36, 0.09, k * 0.115], r: [0, k * 0.1, 0] }));
    for (const j of [-1, 1]) g.add(S(petal(0.11, 0.045, { th: 0.02, both: true, bend: j * 0.25 }), lighten(c, 0.2), { p: [0.42, 0.09, k * 0.115 + j * 0.022], r: [-PI / 2, 0, -PI / 2 + j * 0.12] }));
    g.add(S(sweep([[0.19, 0.11, k * 0.025], [0.36, 0.2, k * 0.08], [0.56, 0.24, k * 0.2]], { rx: (t) => lerp(0.009, 0.003, t), radial: 4, tubular: 10 }), dk));
    g.add(S(sph(0.015, 6, 5), 0x17131a, { p: [0.2, 0.115, k * 0.035] }));
    for (let i = 0; i < 3; i++) g.add(S(sweep([[0.09 - i * 0.05, 0.06, k * 0.06], [0.08 - i * 0.06, 0.08, k * 0.13], [0.06 - i * 0.07, 0.005, k * 0.18]], { rx: 0.009, radial: 4, tubular: 5 }), dk));
  }
  return g;
}

// Bubbles rising from (0, 0, 0), a little wider apart toward the top.
function bubbles(n, h, seed = 1, { finish = 'glow', r = 0.022 } = {}) {
  const R = rng(seed), g = group([], null, 'bubbles'), S = skin(finish);
  for (let i = 0; i < n; i++) {
    const t = (i + R() * 0.6) / n, k = r * lerp(0.55, 1.35, R()) * lerp(0.8, 1.2, t), a = R() * TAU, d = 0.045 * t + 0.012;
    g.add(S(sph(k, 7, 5), (x, y) => mix(0x8fe9ec, 0xffffff, clamp(y / k * 0.5 + 0.6)), { p: [Math.cos(a) * d + Math.sin(t * 9 + seed) * 0.02, t * h, Math.sin(a) * d * 0.6] }));
  }
  return g;
}

// Ribbon weed growing from the origin.
function weed(h, seed = 1, colors = [P.weedDark, 0x58d68a]) {
  const R = rng(seed), g = group([], null, 'weed');
  for (let i = 0; i < 5; i++) {
    const k = lerp(0.55, 1, R()) * h, geo = petal(k, 0.055, { th: 0.01, both: true, bend: (R() - 0.5) * 0.7, fat: 0.9 });
    g.add(glowing(geo, byU(geo, colors), { p: [(R() - 0.5) * 0.13, 0, (R() - 0.5) * 0.05], r: [0, (R() - 0.5) * 0.8, (R() - 0.5) * 0.35] }, { lo: 0.75 }));
  }
  return g;
}

/* ---------------------------------------------------- daichow-3 海鲜 */

// Back wall of a lit tank: water with shafts of light, rocks in the distance.
const waterPicture = (top, mid, deep) => picture(`water:${top}:${mid}:${deep}`, 256, 128, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, hex(top)); g.addColorStop(0.3, hex(mid)); g.addColorStop(1, hex(deep));
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  const R = rng(5);
  for (let i = 0; i < 9; i++) {
    const a = R() * w, b = lerp(6, 26, R()), s = x.createLinearGradient(0, 0, 0, h * 0.95);
    s.addColorStop(0, `rgba(235,255,250,${lerp(0.12, 0.34, R())})`); s.addColorStop(1, 'rgba(235,255,250,0)');
    x.fillStyle = s; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + b, 0); x.lineTo(a + b * 1.7 - 26, h); x.lineTo(a - 32, h); x.fill();
  }
  x.fillStyle = hex(mix(deep, 0x061a2c, 0.35)); x.beginPath(); x.moveTo(0, h);
  for (let i = 0; i <= 16; i++) x.quadraticCurveTo((i - 0.5) * w / 16, h - lerp(8, 34, R()), i * w / 16, h - lerp(4, 16, R()));
  x.lineTo(w, h); x.fill();
});

// One glass tank, w x h x d, origin under its centre: lit water you can look into, sand,
// steel edges, a sheet of glass in front. `lid`: a lamp hood along the back.
function glassTank(w, h, d, { top = P.waterTop, mid = P.water, deep = P.waterDeep, frame = P.frame, lid = true, sand = P.sand, bar = 0.035, kind = 'metal' } = {}) {
  const g = group([], null, 'tank'), zf = d / 2, zb = -d / 2, t = bar;
  g.add(sheet(waterPicture(top, mid, deep), w - t, h - 0.02, 'glow', { p: [0, h / 2, zb + 0.012] }));
  for (const s of [-1, 1]) {
    const side = box(0.012, h - 0.02, d - 0.02);
    g.add(part(paintGrad(side, darken(deep, 0.1), mix(mid, top, 0.4), 'y'), null, 'glow', { p: [s * (w / 2 - 0.008), h / 2, 0] }));
  }
  // sand bed, heaped a little, and pebbles
  const bed = rbox(w - t, 0.07, d - 0.03, 0.02, 2);
  g.add(part(paintGrad(bed, darken(sand, 0.45), sand, 'y'), null, 'glow', { p: [0, 0.035, 0] }));
  const R = rng(Math.round(w * 100));
  for (let i = 0; i < Math.round(w * 7); i++) g.add(glowing(sph(lerp(0.018, 0.045, R()), 7, 5), [0x9fb4ad, 0xd9c9a4, 0x6f8c8c, 0xf2e3c0][i % 4], { p: [lerp(-0.46, 0.46, R()) * w, 0.075, lerp(-0.1, 0.42, R()) * d], s: [1.3, 0.7, 1] }));
  // the surface of the water, seen from above
  g.add(part(paintGrad(quad(w - t, d - t), lighten(top, 0.5), mix(top, mid, 0.45), 'z'), null, 'glow', { p: [0, h - 0.035, 0] }));
  g.add(part(box(w - t, 0.014, 0.008), 0xf2fffb, 'glow', { p: [0, h - 0.04, zf - 0.012] })); // the water line at the glass
  for (const y of [0, h]) for (const s of [-1, 1]) {
    g.add(part(rbox(w + 0.01, t, t, t * 0.25, 1), frame, kind, { p: [0, y, s * (zf - t / 2 + 0.005)] }));
    g.add(part(rbox(t, t, d + 0.01, t * 0.25, 1), frame, kind, { p: [s * (w / 2 - t / 2 + 0.005), y, 0] }));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(part(rbox(t, h, t, t * 0.25, 1), frame, kind, { p: [sx * (w / 2 - t / 2 + 0.005), h / 2, sz * (zf - t / 2 + 0.005)] }));
  if (lid) {
    g.add(part(rbox(w - 0.06, 0.07, d * 0.42, 0.025, 2), frame, 'soft', { p: [0, h + 0.05, zb + d * 0.23] }));
    g.add(part(box(w - 0.18, 0.02, 0.05), 0xf2fffb, 'glow', { p: [0, h + 0.012, zb + d * 0.42] }));
  }
  g.add(sheet(glassPicture(), w - t, h - 0.02, 'add', { p: [0, h / 2, zf - 0.004] }));
  return g;
}

// A price card written by hand: white card, red edge.
function priceCard(lines, w = 0.36) {
  const g = group([], null, 'priceCard'), h = 0.115 * lines.length + 0.05;
  g.add(part(rbox(w, h, 0.014, 0.006, 1), C.plasticRed, 'soft'));
  g.add(part(rbox(w - 0.03, h - 0.03, 0.016, 0.005, 1), 0xfff6dc, 'soft'));
  lines.forEach((t, i) => g.add(place(fit(label(t, 0.12, { color: i ? '#c2241a' : '#2a1712', padX: 0.05, padY: 0.02, lit: true }), w - 0.05), { p: [0, h / 2 - 0.08 - i * 0.112, 0.0095] })));
  return g;
}

// A fishmonger's plastic tub with water in it, r at the rim, standing on y = 0.
function tub(r, h, color) {
  const dk = darken(color, 0.3), hi = lighten(color, 0.18), b = r * 0.8, g = group([], null, 'tub');
  g.add(part(lathe([
    [0, 0, dk], [b, 0, dk], [b + 0.012, 0.012, color], [lerp(b, r, 0.45), h * 0.45, color], [lerp(b, r, 0.45) + 0.014, h * 0.47, hi], [lerp(b, r, 0.55) + 0.014, h * 0.55, hi], [lerp(b, r, 0.55), h * 0.57, color],
    [r - 0.01, h - 0.045, color], [r + 0.03, h - 0.04, hi], [r + 0.035, h - 0.012, hi], [r + 0.015, h, hi], [r - 0.012, h - 0.012, color], [r * 0.93, h * 0.55, dk], [r * 0.8, 0.03, dk], [0, 0.03, dk],
  ], 32), null, 'soft'));
  for (const s of [-1, 1]) g.add(part(rbox(0.05, 0.035, 0.17, 0.015, 1), hi, 'soft', { p: [s * (r + 0.045), h - 0.03, 0] }));
  return g;
}

function ripples(rr, y, color = 0xeafffb) {
  const g = group([], { p: [0, y, 0] }, 'ripples');
  for (const [x, z, r] of rr) g.add(part(torus(r, 0.006, 4, 22), color, 'glow', { p: [x, 0, z], r: [PI / 2, 0, 0] }));
  return g;
}

function puddle(rx, rz, t, color = 0x4f7f8c) {
  const geo = disc(1, 28), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)), k = 1 + Math.sin(a * 2 + 1) * 0.12 + Math.sin(a * 3 + 2) * 0.09; pos.setXYZ(i, pos.getX(i) * rx * k, 0, pos.getZ(i) * rz * k); }
  const m = waterSheet(geo, t, color, 0.45);
  m.userData.noBounds = true;
  return m;
}

// 普通: two plastic tubs of live fish on the floor, one raised on a crate.
function seafoodTubs() {
  const g = group([], null, 'seafood-0'), wet = { finish: 'gloss' };
  g.add(puddle(1.0, 0.5, { p: [0.06, 0.006, 0.18] }));

  const red = group([tub(0.43, 0.3, C.plasticRed)], { p: [-0.36, 0, 0.16] });
  red.add(waterSheet(disc(0.405, 30), { p: [0, 0.225, 0] }, 0x4fc4c0, 0.66));
  for (const [x, z, ry, len, k] of [[-0.1, 0.1, 0.4, 0.44, KINDS.tilapia], [0.13, -0.11, 2.7, 0.42, KINDS.snapper], [-0.14, -0.17, -0.5, 0.34, KINDS.pomfret]]) {
    red.add(place(fish(len, { ...k, ...wet }), { p: [x, 0.215, z], r: [0, ry, 0.03] })); // their backs break the surface
  }
  red.add(ripples([[-0.1, 0.1, 0.26], [0.15, -0.1, 0.2]], 0.229));
  // one is trying to leave: tail up in a splash
  red.add(place(fish(0.4, { ...KINDS.tilapia, ...wet }), { p: [0.18, 0.33, 0.13], r: [0.2, -0.5, -1.05] }));
  const R = rng(4);
  for (let i = 0; i < 9; i++) red.add(part(sph(lerp(0.01, 0.022, R()), 7, 5), 0xe9fffb, 'glow', { p: [0.2 + (R() - 0.5) * 0.42, lerp(0.34, 0.62, R()), 0.14 + (R() - 0.5) * 0.3] }));
  g.add(red);

  const crate = group([], { p: [0.46, 0, -0.14], r: [0, -0.12, 0] });
  for (const y of [0.05, 0.14, 0.23]) {
    for (const s of [-1, 1]) {
      crate.add(part(rbox(0.7, 0.06, 0.025, 0.008, 1), y === 0.14 ? C.wood : C.woodLight, 'matte', { p: [0, y, s * 0.29] }));
      crate.add(part(rbox(0.025, 0.06, 0.58, 0.008, 1), C.wood, 'matte', { p: [s * 0.34, y, 0] }));
    }
  }
  for (let i = 0; i < 5; i++) crate.add(part(rbox(0.7, 0.022, 0.1, 0.008, 1), i % 2 ? C.woodLight : C.wood, 'matte', { p: [0, 0.272, -0.24 + i * 0.12] }));
  g.add(crate);
  const blue = group([tub(0.36, 0.28, C.plasticBlue)], { p: [0.46, 0.284, -0.14] });
  blue.add(waterSheet(disc(0.338, 28), { p: [0, 0.21, 0] }, 0x4fc4c0, 0.66));
  for (const [x, z, ry, len, k] of [[-0.05, 0.1, 0.25, 0.4, KINDS.grouper], [0.05, -0.12, 3.5, 0.36, KINDS.pomfret]]) blue.add(place(fish(len, { ...k, ...wet }), { p: [x, 0.2, z], r: [0, ry, 0] }));
  blue.add(ripples([[-0.05, 0.1, 0.21]], 0.214));
  // air line from a little pump: the fish have to last the evening
  const foam = rng(8);
  for (let i = 0; i < 9; i++) blue.add(part(sph(lerp(0.012, 0.026, foam()), 7, 5), 0xf4fffd, 'gloss', { p: [0.22 + (foam() - 0.5) * 0.12, 0.215, 0.1 + (foam() - 0.5) * 0.12] }));
  g.add(blue);
  g.add(part(rbox(0.17, 0.11, 0.12, 0.025, 2), 0xf3efe4, 'soft', { p: [0.86, 0.055, 0.32], r: [0, -0.3, 0] }));
  g.add(part(cyl(0.02, 0.02, 0.02, 10), C.plasticGreen, 'glow', { p: [0.84, 0.075, 0.39], r: [PI / 2 - 0.1, 0, 0.3] }));
  g.add(part(sweep([[0.86, 0.09, 0.27], [0.9, 0.3, 0.16], [0.86, 0.62, 0.04], [0.74, 0.64, -0.03], [0.68, 0.48, -0.04]], { rx: 0.011, radial: 6, tubular: 24 }), P.hose, 'soft'));

  // the card on a bamboo stick, tied to the red tub
  const post = group([part(cyl(0.013, 0.015, 0.92, 7), C.bamboo, 'soft', { p: [0, 0.46, 0] }), place(priceCard(['活鱼', 'RM28/斤'], 0.46), { p: [0, 0.86, 0.025] })], { p: [-0.62, 0.05, -0.18], r: [-0.05, 0.12, 0.06] });
  g.add(post);
  return bake(fitted(g, 1.22));
}

// 升级: one lit glass tank on a steel stand.
function seafoodTank() {
  const g = group([], null, 'seafood-1'), w = 1.56, d = 0.62, y0 = 0.7, h = 0.72, st = P.steelBlue;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(part(rbox(0.055, y0, 0.055, 0.012, 1), st, 'metal', { p: [sx * (w / 2 - 0.03), y0 / 2, sz * (d / 2 - 0.03)] }));
    g.add(part(rbox(0.085, 0.03, 0.085, 0.01, 1), P.blackIron, 'soft', { p: [sx * (w / 2 - 0.03), 0.015, sz * (d / 2 - 0.03)] }));
  }
  g.add(part(rbox(w + 0.03, 0.05, d + 0.03, 0.014, 1), st, 'metal', { p: [0, y0 - 0.03, 0] }));
  g.add(part(rbox(w - 0.02, 0.03, d - 0.02, 0.01, 1), darken(st, 0.2), 'metal', { p: [0, 0.16, 0] }));
  // on the shelf: the ice box, a coiled hose, the pump
  g.add(part(rbox(0.6, 0.3, 0.42, 0.04, 2), P.foam, 'matte', { p: [-0.36, 0.33, 0.02] }));
  g.add(part(rbox(0.64, 0.07, 0.46, 0.03, 2), lighten(P.foam, 0.3), 'matte', { p: [-0.36, 0.5, 0.02] }));
  g.add(part(rbox(0.3, 0.1, 0.006, 0.002, 1), C.plasticBlue, 'soft', { p: [-0.36, 0.33, 0.232] }));
  g.add(part(rbox(0.3, 0.2, 0.26, 0.05, 2), C.plasticBlue, 'soft', { p: [0.26, 0.28, 0.02] }));
  g.add(part(cyl(0.055, 0.055, 0.02, 14), 0xf3f3ee, 'soft', { p: [0.26, 0.29, 0.155], r: [PI / 2, 0, 0] }));
  for (const [r, y] of [[0.1, 0.19], [0.1, 0.215], [0.095, 0.24]]) g.add(part(torus(r, 0.014, 6, 20), 0x3f9f6a, 'soft', { p: [0.57, y, 0.06], r: [PI / 2, 0, 0] }));

  const tank = group([glassTank(w, h, d)], { p: [0, y0, 0] });
  tank.add(place(weed(0.42, 3), { p: [-0.6, 0.06, -0.08] }), place(weed(0.3, 7), { p: [0.18, 0.06, -0.14] }), place(weed(0.36, 11, [0x8a2f52, 0xff7f9e]), { p: [0.62, 0.06, -0.12] }));
  for (const [k, len, x, y, z, ry] of [['tilapia', 0.42, -0.36, 0.45, 0.13, 0.12], ['grouper', 0.5, 0.26, 0.23, 0.12, PI - 0.15], ['snapper', 0.34, 0.36, 0.52, 0.02, 0.2], ['pomfret', 0.28, -0.12, 0.24, 0.02, PI + 0.25], ['pomfret', 0.24, -0.38, 0.19, 0.12, 0.1]]) {
    tank.add(place(fish(len, KINDS[k]), { p: [x, y, z], r: [0, ry, 0] }));
  }
  tank.add(place(bubbles(9, 0.52, 5), { p: [0.56, 0.1, 0.1] }));
  tank.add(part(sweep([[0.56, 0.09, 0.02], [0.7, 0.14, -0.1], [0.71, 0.5, -0.16], [0.7, 0.7, -0.2]], { rx: 0.011, radial: 6, tubular: 22 }), 0xbfeee6, 'glow'));
  tank.add(place(fit(label('活海鲜', 0.17, { color: '#d3221a', stroke: '#fff6dc', strokeW: 0.2, padX: 0.15, padY: 0.1 }), 0.5), { p: [-0.48, 0.63, d / 2 + 0.012] }));
  tank.add(glow(0x63efe6, 2.3, 0.3, { p: [0, 0.36, -0.42] }));
  g.add(tank);
  g.add(puddle(0.62, 0.22, { p: [0.36, 0.006, 0.46] }));
  return bake(g);
}

// 满星: the seafood wall. Three lit tanks climbing like steps, a red signboard and a
// leaping golden fish on top.
function seafoodWall() {
  const g = group([], null, 'seafood-2'), w = 2.3, back = -0.52, rose = P.lacquer, gold = 0xfbb330;
  // tiled plinth with a band of blue waves
  g.add(part(rbox(w + 0.12, 0.06, 1.12, 0.02, 1), 0x5a5560, 'soft', { p: [0, 0.03, back + 0.56] }));
  g.add(part(rbox(w + 0.04, 0.3, 1.06, 0.02, 1), 0xf2ede0, 'gloss', { p: [0, 0.2, back + 0.53] }));
  g.add(part(box(w + 0.05, 0.05, 1.07), P.tileBlue, 'gloss', { p: [0, 0.31, back + 0.53] }));
  const nw = 11, ww = w / nw, zf = back + 1.062;
  for (let i = 0; i < nw; i++) for (const [r, c] of [[0.098, P.tileBlue], [0.068, 0xf2ede0], [0.042, 0x5aa9d8]]) {
    const o = Array.from({ length: 11 }, (_, k) => [Math.cos((k / 10) * PI) * r, Math.sin((k / 10) * PI) * r]);
    g.add(part(plate(o, 0.006, 0), c, 'gloss', { p: [-w / 2 + (i + 0.5) * ww, 0.075, zf + (0.1 - r) * 0.06] }));
  }

  // [bottom, height, depth, colours]
  const tiers = [
    { y: 0.36, h: 0.5, d: 1.0, top: 0xb4f7e2, mid: 0x27c0a4, deep: 0x0b5a63, sand: 0x6fb6a2 },
    { y: 0.98, h: 0.52, d: 0.72, top: 0xa8ecff, mid: 0x2aa9e0, deep: 0x123f86, sand: 0xb9c7ae },
    { y: 1.62, h: 0.48, d: 0.44, top: 0xc4fbff, mid: 0x35d0dc, deep: 0x0f6a92 },
  ];
  const cells = tiers.map((t) => {
    const cell = group([glassTank(w, t.h, t.d, { top: t.top, mid: t.mid, deep: t.deep, frame: gold, lid: false, sand: t.sand, bar: 0.045, kind: 'gloss' })], { p: [0, t.y, back + t.d / 2 + 0.02] });
    g.add(cell);
    // the ledge under the next step: red lacquer with a gilt lip and a strip of light
    g.add(part(rbox(w + 0.06, 0.1, t.d + 0.02, 0.02, 1), rose, 'gloss', { p: [0, t.y - 0.05, back + t.d / 2 + 0.02] }));
    g.add(part(rbox(w + 0.08, 0.025, t.d + 0.05, 0.01, 1), gold, 'gloss', { p: [0, t.y - 0.105, back + t.d / 2 + 0.02] }));
    return cell;
  });
  // posts at both ends tie the steps together
  for (const s of [-1, 1]) {
    g.add(part(rbox(0.12, 2.3, 0.14, 0.03, 2), rose, 'gloss', { p: [s * (w / 2 + 0.07), 1.2, back + 0.09] }));
    for (const y of [0.42, 1.0, 1.64, 2.14]) g.add(part(rbox(0.15, 0.05, 0.17, 0.015, 1), gold, 'gloss', { p: [s * (w / 2 + 0.07), y, back + 0.09] }));
    g.add(part(lathe([[0, 0], [0.09, 0], [0.095, 0.03], [0.06, 0.05], [0.075, 0.1], [0.05, 0.16], [0, 0.18]], 14), gold, 'gloss', { p: [s * (w / 2 + 0.07), 2.34, back + 0.09] }));
  }

  // bottom: crabs and lobsters
  const [low, midT, topT] = cells;
  for (const [x, z, s, ry] of [[-0.8, 0.22, 0.84, 0.15], [-0.28, 0.24, 0.9, -0.12], [-0.53, -0.12, 0.8, 0.1]]) low.add(place(crab(s, { tied: false }), { p: [x, z > 0 ? 0.07 : 0.15, z], r: [0, ry, 0] }));
  low.add(glowing(sph(0.2, 10, 7), 0x4c7f7c, { p: [-0.57, 0.04, -0.18], s: [1.5, 0.6, 0.9] }));
  for (const [x, z, y, ry, tilt] of [[0.48, 0.22, 0.09, 0.2, 0.5], [0.66, -0.2, 0.2, PI - 0.1, -0.5]]) low.add(place(lobster(0.98), { p: [x, y, z], r: [tilt * 0.9, ry, 0] }));
  low.add(place(bubbles(6, 0.34, 3), { p: [-0.05, 0.08, 0.3] }), place(bubbles(6, 0.36, 8), { p: [1.02, 0.08, 0.1] }));
  low.add(place(weed(0.3, 5), { p: [-1.03, 0.05, 0.1] }), place(weed(0.32, 9), { p: [0.24, 0.05, -0.1] }));
  // middle: the big ones
  for (const [k, len, x, y, z, ry] of [['star', 0.6, -0.62, 0.27, 0.12, 0.1], ['grouper', 0.64, 0.16, 0.24, 0.1, 0.12], ['star', 0.46, 0.82, 0.31, 0.06, PI - 0.2], ['grouper', 0.36, -0.2, 0.36, -0.16, PI]]) midT.add(place(fish(len, KINDS[k]), { p: [x, y, z], r: [0, ry, 0] }));
  midT.add(place(bubbles(10, 0.4, 12), { p: [-1.0, 0.07, 0.1] }), place(bubbles(8, 0.4, 14), { p: [0.52, 0.07, 0.16] }), place(weed(0.36, 13, [0x9a2f58, 0xff86a6]), { p: [1.03, 0.05, 0.04] }), place(weed(0.3, 15), { p: [-0.28, 0.05, -0.1] }));
  // top: a shoal
  const shoal = [['gold', -0.86, 0.27], ['tilapia', -0.55, 0.17], ['gold', -0.5, 0.33], ['tilapia', -0.2, 0.25], ['pomfret', 0.2, 0.22], ['pomfret', 0.42, 0.33], ['pomfret', 0.5, 0.16], ['gold', 0.86, 0.26]];
  shoal.forEach(([k, x, y], i) => topT.add(place(fish(k === 'pomfret' ? 0.23 : 0.28, KINDS[k]), { p: [x, y, 0.02 + (i % 3) * 0.05], r: [0, i > 3 ? PI - 0.15 : 0.15, 0] })));
  topT.add(place(bubbles(7, 0.34, 21), { p: [0.02, 0.07, 0.1] }), place(bubbles(6, 0.34, 23), { p: [1.02, 0.07, 0.1] }), place(weed(0.3, 25), { p: [-1.03, 0.05, 0.02] }), place(weed(0.26, 27), { p: [0.7, 0.05, 0] }));

  // water runs from step to step through gilt spouts
  for (const [x, t0, t1] of [[-0.88, 2, 1], [0.34, 2, 1], [-0.42, 1, 0], [0.94, 1, 0]]) {
    const a = tiers[t0], b = tiers[t1], z0 = back + a.d + 0.02, yA = a.y - 0.03, yB = b.y + b.h - 0.03;
    g.add(part(rbox(0.13, 0.035, 0.1, 0.012, 1), gold, 'gloss', { p: [x, yA, z0 + 0.03] }));
    g.add(part(paintGrad(sweep([[x, yA + 0.02, z0 + 0.04], [x, yA, z0 + 0.1], [x, (yA + yB) / 2, z0 + 0.13], [x, yB, z0 + 0.14]], { rx: 0.045, ry: 0.012, radial: 6, tubular: 10 }), 0xffffff, 0xbdf6f4, 'y'), null, 'glow'));
    for (let i = 0; i < 5; i++) g.add(part(sph(0.02 + (i % 2) * 0.01, 6, 4), 0xffffff, 'glow', { p: [x - 0.07 + i * 0.035, yB + 0.005, z0 + 0.14 + (i % 2) * 0.03] }));
  }

  // the signboard: a lit red box, gold characters, a fish of gold leaping over it
  const top = group([], { p: [0, 2.35, back + 0.17] });
  top.add(part(rbox(w + 0.1, 0.1, 0.42, 0.03, 1), rose, 'gloss', { p: [0, -0.2, 0.02] }));
  top.add(part(rbox(1.72, 0.42, 0.13, 0.05, 2), gold, 'gloss', { p: [0, 0.04, 0.09] }));
  top.add(part(paintGrad(rbox(1.64, 0.34, 0.13, 0.04, 2), 0xb3140f, 0xff4a30, 'y'), null, 'glow', { p: [0, 0.04, 0.1] }));
  top.add(place(label('生猛海鲜', 0.33, { color: '#ffe27a', stroke: '#8f120c', strokeW: 0.14, padX: 0.06, padY: 0.02 }), { p: [0, 0.035, 0.17] }));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) top.add(part(torus(0.11 - i * 0.035, 0.016, 6, 18, PI), gold, 'gloss', { p: [s * 1.0, -0.13, 0.12] }));
  const leap = group([place(fish(0.62, { back: 0xff9a1e, belly: 0xffe88a, fin: 0xff6a1e, deep: 0.46, finish: 'glow' }), { r: [0, -0.15, 0.32] })], { p: [0, 0.44, 0.1] });
  top.add(leap);
  for (const [x, y, r, a] of [[-0.42, 0.24, 0.13, 0.4], [-0.62, 0.22, 0.085, 0.2], [0.42, 0.24, 0.12, -0.3], [0.6, 0.22, 0.08, -0.2]]) { // the wave it leaps from
    top.add(part(torus(r, 0.032, 7, 18, PI * 1.45), 0x47b8e6, 'gloss', { p: [x, y, 0.06], r: [0, 0, a] }));
    top.add(part(sph(0.035, 8, 6), 0xffffff, 'gloss', { p: [x, y, 0.07] }));
  }
  g.add(top);
  g.add(glow(0x4fe6f0, 4.2, 0.5, { p: [0, 1.15, back - 0.1] }), glow(0xffb04a, 1.9, 0.35, { p: [0, 2.5, back + 0.1] }));
  g.add(lamp(0x9ff2ee, 3.2, 3.2, [0, 0.75, 1.3]));
  return bake(fitted(g, 0.93));
}
/* ---------------------------------------------------- daichow-6 桌椅 */

// The square-topped red plastic stool every open-air kitchen owns, 0.46 high.
function plasticStool(color = C.plasticRed) {
  const dk = darken(color, 0.28), hi = lighten(color, 0.12), g = group([], null, 'stool'), h = 0.46;
  g.add(part(rbox(0.34, 0.045, 0.34, 0.02, 2), hi, 'soft', { p: [0, h - 0.022, 0] }));
  g.add(part(cyl(0.05, 0.05, 0.004, 14), darken(color, 0.65), 'matte', { p: [0, h + 0.001, 0] }));
  for (let i = 0; i < 4; i++) {
    const side = group([], { r: [0, i * PI / 2, 0] });
    // one side of the stool: two splayed legs under an arch
    const o = [[-0.16, h - 0.03], [-0.202, 0], [-0.135, 0], [-0.115, 0.2]];
    for (let k = 0; k <= 6; k++) { const a = PI - (k / 6) * PI; o.push([Math.cos(a) * 0.098, 0.25 + Math.sin(a) * 0.07]); }
    o.push([0.115, 0.2], [0.135, 0], [0.202, 0], [0.16, h - 0.03]);
    side.add(part(paintGrad(plate(o.reverse(), 0.024, 0.006), dk, color, 'y'), null, 'soft', { p: [0, 0, 0.182], r: [-0.09, 0, 0] }));
    g.add(side);
  }
  return g;
}

// Round stool on chromed legs with a red vinyl cushion, 0.48 high.
function chromeStool() {
  const g = group([], null, 'stool'), steel = lighten(C.steel, 0.1);
  g.add(part(lathe([[0, 0.42], [0.17, 0.42], [0.185, 0.43], [0.19, 0.45], [0.185, 0.475], [0.15, 0.492], [0, 0.5]], 22), P.cloth, 'gloss'));
  g.add(part(cyl(0.193, 0.193, 0.028, 22), steel, 'metal', { p: [0, 0.428, 0] }));
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * PI / 2; g.add(part(sweep([[Math.cos(a) * 0.12, 0.42, Math.sin(a) * 0.12], [Math.cos(a) * 0.17, 0.2, Math.sin(a) * 0.17], [Math.cos(a) * 0.21, 0.01, Math.sin(a) * 0.21]], { rx: 0.014, radial: 7, tubular: 6 }), steel, 'metal')); g.add(part(sph(0.02, 7, 5), P.blackIron, 'soft', { p: [Math.cos(a) * 0.21, 0.014, Math.sin(a) * 0.21] })); }
  g.add(part(torus(0.178, 0.01, 6, 24), steel, 'metal', { p: [0, 0.17, 0], r: [PI / 2, 0, 0] }));
  return g;
}

// A round table cloth: flat on top (y = topY), falling to `hem` in n soft folds.
// bands: [[share of the drop from the hem, colour], ...] for borders along the hem.
function clothOver(r, topY, hem, n, color, fold, { flare = 0.08, depth = 0.05, band = null, kind = 'matte' } = {}) {
  const drop = topY - hem, prof = [[r + flare, 0]];
  for (const k of [0.06, 0.12, 0.13, 0.25, 0.45, 0.7, 0.88]) prof.push([r + flare * Math.pow(1 - k, 1.3), k]);
  prof.push([r + 0.004, 0.95], [r - 0.006, 0.985], [r - 0.03, 1], [r * 0.5, 1], [0, 1]);
  const g = lathe(prof.map(([x, k]) => [x, hem + k * drop]), n * 8), pos = g.attributes.position;
  const fall = (y) => clamp((topY - 0.02 - y) / drop);
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + Math.sin(Math.atan2(pos.getZ(i), pos.getX(i)) * n) * depth * fall(pos.getY(i));
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i), pos.getZ(i) * k);
  }
  g.computeVertexNormals();
  const a = new THREE.Color(color), b = new THREE.Color(fold), hi = new THREE.Color(band || color), c = new THREE.Color();
  return part(paintFn(g, (x, y, z) => {
    const f = fall(y);
    c.copy(band && (y - hem) / drop < 0.125 ? hi : a);
    return c.lerp(b, (0.5 - Math.sin(Math.atan2(z, x) * n) * 0.5) * f * 0.75);
  }), null, kind);
}

// A place laid at the table, facing the guest who sits toward +Z of it.
function setting({ rich = false } = {}) {
  const W = C.ceramic, g = group([], null, 'setting');
  if (rich) g.add(part(lathe([[0, 0], [0.1, 0], [0.118, 0.008], [0.112, 0.011], [0, 0.008]], 14), C.gold, 'gloss'));
  g.add(part(lathe([[0, 0, W], [0.05, 0, W], [0.085, 0.012, W], [0.085, 0.012, rich ? C.gold : C.lanternRed], [0.09, 0.016, W], [0.082, 0.017, W], [0.05, 0.007, W], [0, 0.007, W]], 14), null, 'gloss', { p: [0, rich ? 0.01 : 0, 0] }));
  if (rich) { // a red napkin folded into a fan
    for (let i = 0; i < 5; i++) g.add(part(petal(0.13, 0.05, { th: 0.012, both: true, fat: 1.5 }), byColor(P.ribbon, i), 'matte', { p: [0, 0.018, 0], r: [-0.15, 0, (i - 2) * 0.32] }));
    g.add(part(torus(0.017, 0.006, 5, 10), C.gold, 'gloss', { p: [0, 0.03, 0], r: [PI / 2, 0, 0] }));
  } else {
    g.add(part(lathe([[0, 0, W], [0.022, 0, W], [0.045, 0.03, W], [0.045, 0.03, C.ceramicBlue], [0.049, 0.04, C.ceramicBlue], [0.045, 0.041, W], [0.022, 0.012, W], [0, 0.01, W]], 14), null, 'gloss', { p: [0, 0.008, 0] }));
  }
  const cup = rich ? C.gold : C.ceramicBlue;
  g.add(part(lathe([[0, 0, W], [0.016, 0, W], [0.026, 0.034, W], [0.026, 0.034, cup], [0.028, 0.042, cup], [0.024, 0.042, W], [0.02, 0.03, 0xb9772e], [0, 0.03, 0xb9772e]], 12), null, 'gloss', { p: [-0.12, 0, -0.06] }));
  for (const x of [0.118, 0.132]) g.add(part(rbox(0.007, 0.007, 0.2, 0.003, 1), rich ? 0x2a1a1c : C.woodDark, 'soft', { p: [x, 0.006, 0] }));
  return g;
}
const byColor = (c, i) => (i % 2 ? darken(c, 0.18) : c);

// Tissue roll in a plastic drum, as on every table outdoors.
function tissueDrum() {
  return group([
    part(lathe([[0, 0], [0.062, 0], [0.066, 0.01], [0.066, 0.1], [0.05, 0.118], [0.022, 0.12], [0, 0.112]], 16), 0xf5a3b6, 'soft'),
    part(petal(0.08, 0.06, { th: 0.02, both: true, bend: 0.4 }), 0xfff6f2, 'matte', { p: [0, 0.112, 0] }),
    part(cyl(0.067, 0.067, 0.03, 16), 0xe5647f, 'soft', { p: [0, 0.045, 0] }),
  ]);
}

// Seat things evenly around a table: put(i) builds one, dist from the centre.
function around(angles, dist, make, turn = 0) {
  return angles.map((deg, i) => { const a = deg * PI / 180; return place(make(i), { p: [Math.sin(a) * dist, 0, Math.cos(a) * dist], r: [0, a + PI + turn, 0] }); });
}

// 普通: a folding table and four plastic stools.
function tableFolding() {
  const g = group([], null, 'table-0'), y = 0.74, w = 0.94, grey = C.steelDark;
  g.add(part(rbox(w, 0.036, w, 0.016, 2), lighten(grey, 0.2), 'metal', { p: [0, y - 0.018, 0] }));
  g.add(part(rbox(w - 0.03, 0.02, w - 0.03, 0.008, 1), 0xf0dfb4, 'soft', { p: [0, y - 0.004, 0] }));
  const line = 0xd8584a, e = w / 2 - 0.09;
  for (const s of [-1, 1]) { g.add(part(box(e * 2, 0.002, 0.012), line, 'soft', { p: [0, y + 0.0065, s * e] })); g.add(part(box(0.012, 0.002, e * 2), line, 'soft', { p: [s * e, y + 0.0065, 0] })); }
  // crossed steel legs
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) g.add(part(sweep([[k * 0.4, 0.015, s * (0.36 - (k > 0 ? 0.03 : 0))], [-k * 0.38, y - 0.05, s * (0.36 - (k > 0 ? 0.03 : 0))]], { rx: 0.016, radial: 8, tubular: 4 }), grey, 'metal'));
    g.add(part(cyl(0.014, 0.014, 0.7, 7), grey, 'metal', { p: [s * 0.4, 0.05, 0], r: [PI / 2, 0, 0] }));
    for (const k of [-1, 1]) g.add(part(sph(0.024, 8, 6), P.blackIron, 'soft', { p: [k * 0.4, 0.018, s * 0.35] }));
  }
  const on = (o, x, z, ry = 0, s = 1) => g.add(place(o, { p: [x, y + 0.006, z], r: [0, ry, 0], s }));
  on(tissueDrum(), -0.3, -0.26); on(chilliSaucer(), 0.26, -0.24, 0.3); on(teaPot(), -0.22, 0.06, 0.5, 1.05); on(wokDish('friedrice'), 0.16, 0.17, 0.3, 0.95);
  for (const o of around([28, 118, 205, 300], 0.78, () => plasticStool())) g.add(o);
  return bake(g);
}

// 升级: a round table in a red cloth, laid for five, with cushioned stools.
function tableRound() {
  const g = group([], null, 'table-1'), y = 0.76, r = 0.74;
  g.add(clothOver(r, y, 0.3, 9, P.cloth, P.clothFold, { band: 0xf3c04c }));
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.6; g.add(part(cyl(0.026, 0.026, 0.4, 8), C.steelDark, 'metal', { p: [Math.cos(a) * 0.5, 0.2, Math.sin(a) * 0.5] })); }
  const seats = [35, 100, 172, 245, 318];
  for (const o of around(seats, 0.55, () => setting())) { o.position.y = y + 0.002; g.add(o); }
  const on = (o, x, z, ry = 0, s = 1) => g.add(place(o, { p: [x, y + 0.002, z], r: [0, ry, 0], s }));
  on(wokDish('kangkung'), 0.2, 0.08, 0.4, 0.95); on(wokDish('gulurou'), -0.17, 0.2, 0.2, 0.95); on(teaPot(), -0.1, -0.19, 0.4, 1.15);
  for (const o of around(seats, 1.0, chromeStool)) g.add(o);
  return bake(g);
}

// A curl of carved cloud: two spirals back to back on a foot, `s` wide, facing +Z.
function scroll(s, color, kind = 'gloss', th = 0.05) {
  const g = group([], { s }, 'scroll');
  for (const k of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 18; i++) { const t = i / 18, a = -0.5 * PI + t * 2.6 * PI, r = lerp(0.24, 0.05, t); pts.push([k * (0.24 + Math.cos(a) * r), 0.02 + Math.sin(a) * r, 0]); }
    pts.unshift([0, -0.24, 0]);
    g.add(part(relief(pts, (t) => lerp(0.075, 0.04, t), { seg: 18, radial: 4, flat: th * 12 }), color, kind));
  }
  return g;
}

// Carved rosewood armchair, front toward +Z, 1.18 high, with a silk cushion.
function carvedChair() {
  const w = 0x9a4527, dk = P.rosewood, gold = 0xffbe45, g = group([], null, 'chair'), K = 'gloss';
  const rod = (pts, r, c = w, tub = 8) => g.add(part(sweep(pts, { rx: r, radial: 6, tubular: tub }), c, K));
  g.add(part(rbox(0.54, 0.055, 0.5, 0.02, 1), w, K, { p: [0, 0.46, 0] }));
  g.add(part(rbox(0.545, 0.014, 0.505, 0.006, 1), gold, 'metal', { p: [0, 0.437, 0] }));
  g.add(part(rbox(0.44, 0.075, 0.41, 0.035, 2), P.cloth, 'soft', { p: [0, 0.515, 0.01] }));
  g.add(part(rbox(0.448, 0.012, 0.418, 0.005, 1), gold, 'soft', { p: [0, 0.512, 0.01] }));
  for (const s of [-1, 1]) {
    rod([[s * 0.245, 0, 0.22], [s * 0.235, 0.25, 0.215], [s * 0.235, 0.5, 0.21], [s * 0.25, 0.72, 0.2]], 0.024);
    rod([[s * 0.245, 0, -0.23], [s * 0.235, 0.45, -0.215], [s * 0.235, 0.8, -0.225], [s * 0.225, 1.12, -0.275]], 0.024);
    rod([[s * 0.232, 0.8, -0.23], [s * 0.285, 0.76, -0.06], [s * 0.285, 0.73, 0.12], [s * 0.25, 0.725, 0.24]], 0.024, w, 10);
    g.add(part(sph(0.032, 9, 7), gold, 'metal', { p: [s * 0.25, 0.725, 0.245] }));
    rod([[s * 0.24, 0.12, 0.22], [s * 0.24, 0.12, -0.22]], 0.015, dk, 3);
    // carved bracket under the seat, seen from the side
    g.add(part(rbox(0.018, 0.06, 0.36, 0.006, 1), dk, K, { p: [s * 0.24, 0.4, 0] }));
  }
  for (const z of [0.22, -0.225]) rod([[-0.24, 0.09, z], [0.24, 0.09, z]], 0.017, dk, 3);
  g.add(place(scroll(0.34, gold, 'metal'), { p: [0, 0.385, 0.225] }), place(scroll(0.34, gold, 'metal'), { p: [0, 0.385, -0.235], r: [0, PI, 0] }));
  // crest rail with upturned ends, and the carved splat, dressed on both faces
  rod([[-0.34, 1.13, -0.3], [-0.24, 1.125, -0.28], [-0.1, 1.16, -0.265], [0, 1.175, -0.26], [0.1, 1.16, -0.265], [0.24, 1.125, -0.28], [0.34, 1.13, -0.3]], 0.03, w, 18);
  for (const s of [-1, 1]) g.add(part(sph(0.036, 9, 7), gold, 'metal', { p: [s * 0.345, 1.132, -0.302] }));
  const splat = group([], { p: [0, 0.82, -0.238], r: [-0.09, 0, 0] });
  splat.add(part(rbox(0.23, 0.64, 0.03, 0.012, 1), w, K));
  for (const s of [-1, 1]) {
    const face = group([], { p: [0, 0, s * 0.016], r: [0, s < 0 ? PI : 0, 0] });
    face.add(part(torus(0.082, 0.012, 5, 18), gold, 'metal', { p: [0, 0.14, 0] }), part(cyl(0.074, 0.074, 0.012, 22), P.cloth, K, { p: [0, 0.14, 0], r: [PI / 2, 0, 0] }), part(sph(0.017, 8, 6), gold, 'metal', { p: [0, 0.14, 0.008] }));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; face.add(part(sph(0.021, 6, 4), gold, 'metal', { p: [Math.sin(a) * 0.037, 0.14 + Math.cos(a) * 0.037, 0.006], s: [1, 1, 0.5] })); }
    face.add(place(scroll(0.17, gold, 'metal'), { p: [0, -0.06, 0] }), place(scroll(0.13, gold, 'metal'), { p: [0, -0.2, 0], r: [0, 0, PI] }));
    splat.add(face);
  }
  g.add(splat);
  return g;
}

// 满星: the banquet table: two cloths, a turning glass top full of dishes, six carved chairs.
function tableBanquet() {
  const g = group([], null, 'table-2'), y = 0.79, r = 0.98;
  g.add(clothOver(r, y - 0.004, 0.03, 13, 0xa8182a, 0x5c0c1c, { flare: 0.1, depth: 0.045, band: P.gilt }));
  g.add(clothOver(r + 0.02, y, y - 0.2, 13, 0xf6be1a, 0xa8660e, { flare: 0.09, depth: 0.05, band: P.lacquer, kind: 'soft' }));
  // beads along the edge of the overcloth
  for (let i = 0; i < 39; i++) { const a = (i / 39) * TAU, k = 1 + Math.sin(a * 13) * 0.05; g.add(part(sph(0.018, 6, 4), P.lacquer, 'gloss', { p: [Math.cos(a) * (r + 0.112) * k, y - 0.212, Math.sin(a) * (r + 0.112) * k] })); }
  // the turntable: gilt foot, thick clear glass, a bright edge
  const gy = y + 0.075, gr = 0.62;
  g.add(part(lathe([[0, 0], [0.2, 0], [0.22, 0.012], [0.15, 0.03], [0.13, 0.05], [0.17, 0.062], [0, 0.062]], 26), C.gold, 'gloss', { p: [0, y, 0] }));
  g.add(waterSheet(cyl(gr, gr, 0.018, 48), { p: [0, gy - 0.009, 0] }, 0xc9fbf2, 0.42));
  g.add(part(torus(gr, 0.011, 7, 56), 0xb5f7e8, 'glow', { p: [0, gy - 0.008, 0], r: [PI / 2, 0, 0] }));
  g.add(part(torus(gr - 0.05, 0.004, 4, 48), C.gold, 'gloss', { p: [0, gy + 0.002, 0], r: [PI / 2, 0, 0] }));
  const feast = [banquetDish('kamheongcrab'), wokDish('steamfish'), banquetDish('butterprawn'), banquetDish('roastduck'), wokDish('sambalprawn')];
  feast.forEach((d, i) => { const a = (i / 5) * TAU + 0.25; g.add(place(d, { p: [Math.sin(a) * 0.39, gy + 0.002, Math.cos(a) * 0.39], r: [0, a + (i === 1 ? 0.9 : 0), 0], s: 1.04 })); });
  g.add(place(wokDish('bkt'), { p: [0, gy + 0.002, 0], s: 1.02 }));
  g.add(halos([[0, gy + 0.26, 0], [0.05, gy + 0.4, 0], [-0.03, gy + 0.54, 0.02]], 0xffe9d0, 0.34, 0.16));
  const seats = [48, 105, 155, 205, 255, 312];
  for (const o of around([15, ...seats, 345].map((a) => a), 0.8, () => setting({ rich: true }))) { o.position.y = y + 0.002; g.add(o); }
  for (const o of around(seats, 1.34, carvedChair)) g.add(o);
  g.add(lamp(0xffb860, 3.6, 4.5, [0.3, 2.1, 0.7]));
  return bake(fitted(g, 0.95));
}

/* --------------------------------------------------- daichow-9 大招牌 */

// 普通: a painted cloth banner tied to a bamboo pole.
function signBanner() {
  const g = group([], null, 'sign-0'), w = 3.0, h = 0.72, R = rng(6);
  const face = picture('banner', 1228, 296, (x, W, H) => {
    x.fillStyle = '#c62a22'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 312; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,200,150' : '70,10,10'},${R() * 0.05})`; x.fillRect(R() * W, 0, 1 + R() * 3, H); } // the weave, washed thin
    x.strokeStyle = 'rgba(255,236,196,0.85)'; x.lineWidth = 7; x.strokeRect(24, 24, W - 48, H - 48);
    x.font = `400 196px ${FONT_DISPLAY}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff0cd';
    [...'一锅端大炒'].forEach((c, i) => x.fillText(c, W * (0.138 + i * 0.181), H * 0.52));
    // sun-bleached edge, a drip of soy sauce, a patch
    const f = x.createLinearGradient(0, 0, 0, H); f.addColorStop(0, 'rgba(255,220,170,0.2)'); f.addColorStop(0.35, 'rgba(255,220,170,0)'); f.addColorStop(1, 'rgba(60,8,10,0.28)');
    x.fillStyle = f; x.fillRect(0, 0, W, H);
  });
  // the cloth sags between its ties and creases toward them
  const ties = [-1, -0.36, 0.36, 1].map((k) => k * (w / 2 - 0.05)), geo = new THREE.PlaneGeometry(w, h, 86, 18), pos = geo.attributes.position;
  const sag = (x) => { let d = 9; for (const t of ties) d = Math.min(d, Math.abs(x - t)); return Math.sin(Math.min(1, d / 0.42) * PI / 2); };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), v = 0.5 - pos.getY(i) / h, k = sag(x);
    const wave = Math.sin(x * 7.5 + v * 1.4) * 0.028 * (0.35 + v) + Math.sin(x * 17 + 1) * 0.008 * (1 - v);
    pos.setXYZ(i, x * (1 - 0.012 * v), pos.getY(i) - k * 0.055 * (1 - v * 0.55) + Math.sin(x * 3 + 0.6) * 0.012 * v, 0.075 + wave + (1 - k) * 0.012);
  }
  geo.computeVertexNormals();
  const cloth = sheet(face, w, h, 'lit', { p: [0, -0.07, 0] }, { geo });
  cloth.material.side = THREE.DoubleSide; cloth.material.transparent = false; cloth.castShadow = true;
  g.add(cloth);
  // bamboo pole with its joints, rope loops, two nails in the wall
  const py = h / 2 + 0.03;
  g.add(part(cyl(0.03, 0.034, w + 0.42, 10), C.bamboo, 'soft', { p: [0, py, 0.07], r: [0, 0, PI / 2] }));
  for (let i = 0; i < 8; i++) g.add(part(torus(0.032, 0.007, 5, 12), darken(C.bamboo, 0.3), 'soft', { p: [-1.6 + i * 0.457, py, 0.07], r: [0, PI / 2, 0] }));
  for (const x of ties) {
    g.add(part(torus(0.05, 0.009, 6, 16), 0xe8dcc0, 'matte', { p: [x, py - 0.012, 0.07], r: [0, PI / 2, 0] }));
    for (const s of [-1, 1]) g.add(part(petal(0.13, 0.03, { th: 0.008, both: true, bend: s * 0.3 }), 0xe8dcc0, 'matte', { p: [x, py - 0.055, 0.1], r: [0, 0, PI + s * 0.35] }));
  }
  for (const s of [-1, 1]) {
    g.add(part(cyl(0.012, 0.012, 0.12, 7), P.blackIron, 'iron', { p: [s * 1.3, py + 0.24, 0.06], r: [PI / 2, 0, 0] }));
    for (const k of [-1, 1]) g.add(part(sweep([[s * 1.3, py + 0.25, 0.09], [s * 1.3 + k * 0.1, py + 0.02, 0.075]], { rx: 0.008, radial: 5, tubular: 3 }), 0xd8c9a4, 'matte'));
  }
  return bake(g);
}

// 升级: a lit box sign on steel arms under three lamps.
function signBox() {
  const g = group([], null, 'sign-1'), w = 3.15, h = 0.86, z = 0.3;
  for (const s of [-1, 1]) for (const y of [0.24, -0.24]) {
    g.add(part(rbox(0.05, 0.05, z, 0.01, 1), C.steelDark, 'metal', { p: [s * 0.95, y, z / 2] }));
    g.add(part(rbox(0.16, 0.16, 0.025, 0.01, 1), C.steelDark, 'metal', { p: [s * 0.95, y, 0.0125] }));
  }
  g.add(part(rbox(w, h, 0.2, 0.06, 3), 0xb3261c, 'gloss', { p: [0, 0, z] }));
  g.add(part(rbox(w - 0.05, h - 0.05, 0.2, 0.05, 2), C.gold, 'gloss', { p: [0, 0, z + 0.012] }));
  g.add(part(rbox(w - 0.11, h - 0.11, 0.2, 0.045, 2), 0xffd488, 'glow', { p: [0, 0, z + 0.022] }));
  const face = new THREE.PlaneGeometry(w - 0.17, h - 0.17, 28, 8); // brightest in front of the tubes inside
  g.add(part(paintFn(face, (x, y) => mix(0xfffef6, 0xffd488, clamp(Math.hypot(Math.max(0, Math.abs(x) - 0.72) / 0.85, y / 0.4) * 1.05 - 0.12))), null, 'glow', { p: [0, 0, z + 0.1235] }));
  const front = z + 0.126;
  // the name: a line round each character makes it bold, thinner where the strokes stand close
  const em = 0.5, name = picture('box-name', 1000, 232, (x, W, H) => {
    x.font = `400 200px ${FONT_DISPLAY}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = '#c8201a';
    [['一', 9], ['锅', 4], ['端', 0], ['大', 9], ['炒', 9]].forEach(([c, line], i) => { const X = W / 2 + (i - 2) * 186; if (line) { x.lineWidth = line; x.strokeText(c, X, H / 2); } x.fillText(c, X, H / 2); });
  });
  g.add(sheet(name, em * 5, em * 1.16, 'glow', { p: [0.245, 0.085, front] }));
  g.add(place(label('海鲜 · 小炒 · 夜宵', 0.15, { color: '#8a4a12', padX: 0.05, padY: 0.02 }), { p: [0.25, -0.27, front] }));
  // a small wok on a flame at the left end
  const icon = group([], { p: [-1.235, 0, front] });
  icon.add(part(cyl(0.225, 0.225, 0.014, 30), 0xc8201a, 'glow', { r: [PI / 2, 0, 0] }));
  const bowl = Array.from({ length: 13 }, (_, i) => [Math.cos(PI + (i / 12) * PI) * 0.145, Math.sin(PI + (i / 12) * PI) * 0.105]);
  icon.add(part(plate(bowl, 0.01, 0.002), 0xfff2cf, 'glow', { p: [-0.01, 0.0, 0.01] }), part(rbox(0.12, 0.028, 0.01, 0.004, 1), 0xfff2cf, 'glow', { p: [0.17, 0.022, 0.014], r: [0, 0, 0.35] }));
  for (const [x, k] of [[-0.09, 0.8], [0, 1.1], [0.09, 0.8]]) icon.add(part(petal(0.12 * k, 0.07, { th: 0.004, bend: 0.2 }), 0xffc53a, 'glow', { p: [x - 0.01, 0.022, 0.012] }));
  g.add(icon);
  // goose-neck lamps
  const spots = [];
  for (const x of [-1.07, 0, 1.07]) {
    g.add(part(sweep([[x, h / 2 - 0.02, z], [x, h / 2 + 0.17, z + 0.0], [x, h / 2 + 0.23, z + 0.13], [x, h / 2 + 0.17, z + 0.26]], { rx: 0.014, radial: 7, tubular: 14 }), P.blackIron, 'soft'));
    const shade = group([part(lathe([[0.03, 0.09], [0.04, 0.085], [0.1, 0.0]].reverse(), 16), 0x2f8f6b, 'gloss'), part(lathe([[0.03, 0.085], [0.095, 0.0]], 16), 0xfff0c8, 'glow'), part(sph(0.036, 9, 7), 0xfff6dc, 'glow', { p: [0, 0.015, 0] })], { p: [x, h / 2 + 0.09, z + 0.28], r: [0.35, 0, 0] });
    g.add(shade); spots.push([x, h / 2 + 0.09, z + 0.3]);
  }
  g.add(halos(spots, 0xffd9a0, 0.55, 0.6), wash(0xffb45e, 5.2, 3.0, 0.75, [0, 0, 0.012]), wash(0xffe2b0, 3.6, 1.7, 0.5, [0, 0, 0.014]));
  return bake(fitted(g, 1.08));
}

/* neon ------------------------------------------------------------------ */

// The strokes of the five characters as bent glass tubes, on a 100 x 100 grid (y up).
// [corner radius, points...]
const NEON_TEXT = {
  一: [[4, [5, 50], [95, 50]]],
  锅: [[14, [18, 96], [12, 82], [2, 68]], [4, [14, 80], [34, 80]], [4, [7, 60], [33, 60]], [4, [2, 40], [34, 40]], [5, [19, 60], [19, 8], [33, 20]], [4, [56, 94], [90, 94], [90, 68], [56, 68], [56, 94]], [5, [47, 4], [47, 51], [99, 51], [99, 5], [89, 8]], [18, [73, 68], [72, 43], [68, 30], [60, 18]], [10, [73, 38], [86, 21]]],
  端: [[4, [15, 97], [19, 86]], [4, [1, 76], [35, 76]], [4, [9, 63], [13, 40]], [4, [29, 64], [24, 32]], [4, [1, 17], [35, 27]], [4, [71, 97], [71, 73]], [4, [50, 92], [50, 73], [93, 73], [93, 92]], [4, [45, 56], [99, 56]], [4, [72, 56], [67, 39]], [5, [47, 4], [47, 39], [97, 39], [97, 5], [90, 7]], [4, [63.5, 39], [63.5, 14]], [4, [80, 39], [80, 14]]],
  大: [[4, [7, 62], [94, 62]], [26, [50, 95], [49, 60], [36, 28], [7, 5]], [26, [51, 60], [64, 30], [95, 5]]],
  炒: [[4, [6, 68], [11, 49]], [4, [41, 72], [33, 54]], [22, [23, 95], [22, 48], [16, 24], [3, 5]], [18, [23, 46], [30, 27], [44, 10]], [4, [71, 96], [71, 45]], [8, [56, 79], [47, 53]], [8, [85, 79], [97, 58]], [26, [92, 45], [76, 20], [45, 3]]],
};

// A glass tube lit from inside: white-hot along the middle, its colour at the edges.
function neonTube(points, r, color, tubular, hot = lighten(color, 0.8)) {
  const T = tubular || Math.max(3, Math.round(points.length * 1.6)), geo = sweep(points, { rx: r, radial: 7, tubular: T }), n = geo.attributes.normal, core = hot;
  return part(paintFn(geo, (x, y, z, i) => mix(color, core, clamp(n.getZ(i) * 1.25 - 0.2))), null, 'glow');
}

// A set of neon tubes with the light they throw around them: strokes = [{ pts, r, color,
// halo }]. The halo is one additive picture w x h, painted from the same lines.
function neonSign(key, strokes, w, h, { z = 0.05, blur = 0.13, power = 1 } = {}) {
  const g = group([], null, 'neon');
  for (const s of strokes) g.add(neonTube(s.pts, s.r, s.color, s.seg, s.hot));
  const px = 150, map = picture('neon:' + key, Math.round(w * px), Math.round(h * px), (x, W, H) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
    for (const s of strokes) for (const [b, a, wide] of [[blur, 0.55, 2.4], [blur * 0.35, 0.8, 2.2]]) {
      x.shadowColor = hex(s.color); x.shadowBlur = b * px * 2; x.globalAlpha = a * power;
      // draw far outside the picture: only the soft shadow of the line lands on it
      x.shadowOffsetX = W * 2; x.strokeStyle = '#fff'; x.lineWidth = s.r * wide * px;
      x.beginPath(); s.pts.forEach((p, i) => { const X = (p[0] / w + 0.5) * W - W * 2, Y = (0.5 - p[1] / h) * H; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.stroke();
    }
  });
  g.add(sheet(map, w, h, 'add', { p: [0, 0, z] }));
  return g;
}

// Outline of a burning flame, base on y = 0 from -w/2 to w/2: tongues = [[x, height, lean], ...].
function flameOutline(w, tongues, valley = 0.5) {
  const s = new THREE.Shape(), n = tongues.length, vx = (i) => (i === 0 ? -w / 2 : i === n ? w / 2 : (tongues[i - 1][0] + tongues[i][0]) / 2);
  const vy = (i) => (i === 0 || i === n ? Math.min(tongues[Math.min(i, n - 1)][1] * 0.3, 0.3) : Math.min(tongues[i - 1][1], tongues[i][1]) * valley);
  s.moveTo(-w * 0.26, 0); s.quadraticCurveTo(-w * 0.52, 0.02, vx(0), vy(0));
  tongues.forEach(([x, h, lean = 0.06], i) => {
    const x0 = vx(i), y0 = vy(i), x1 = vx(i + 1), y1 = vy(i + 1);
    s.bezierCurveTo(x0 - (x - x0) * 0.35, lerp(y0, h, 0.5), x - (x - x0) * 0.45 - lean, lerp(y0, h, 0.72), x + lean, h);
    s.bezierCurveTo(x + (x1 - x) * 0.2 + lean * 0.4, lerp(y1, h, 0.7), x1 + (x1 - x) * 0.45, lerp(y1, h, 0.45), x1, y1);
  });
  s.quadraticCurveTo(w * 0.52, 0.02, w * 0.26, 0);
  return s.getPoints(7).map((p) => [p.x, p.y]);
}

// 满星: two storeys of neon. Below, the name in bulbs and tubes; above, a wok of fire.
function signNeon() {
  const g = group([], null, 'sign-2'), w = 3.75, yB = -1.08, hB = 1.12, steel = 0x6d7480;
  // the steel frame bolted to the wall
  const bar = (x0, y0, x1, y1, z = 0.07, r = 0.026) => g.add(part(sweep([[x0, y0, z], [x1, y1, z]], { rx: r, radial: 6, tubular: 3 }), steel, 'metal'));
  for (const s of [-1, 1]) {
    bar(s * 1.42, -1.6, s * 1.42, 0.72); bar(s * 0.95, -0.6, s * 0.95, 1.2);
    for (const [a, b] of [[-0.52, -0.1], [-0.1, 0.31], [0.31, 0.72]]) { bar(s * 1.42, a, s * 0.95, b, 0.07, 0.016); bar(s * 1.42, b, s * 0.95, b, 0.07, 0.016); }
    g.add(part(sph(0.05, 8, 6), 0xffbe45, 'metal', { p: [s * 1.42, 0.75, 0.07] }));
  }
  // lower storey: the name on a dark board framed in running bulbs
  g.add(part(rbox(w, hB, 0.2, 0.07, 3), P.lacquer, 'gloss', { p: [0, yB, 0.16] }));
  g.add(part(rbox(w - 0.05, hB - 0.05, 0.2, 0.05, 2), 0xffbe45, 'metal', { p: [0, yB, 0.172] }));
  g.add(part(rbox(w - 0.26, hB - 0.26, 0.2, 0.03, 2), P.night, 'soft', { p: [0, yB, 0.182] }));
  const bulbs = [], nx = 23, ny = 6, bx = w / 2 - 0.075, by = hB / 2 - 0.075;
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) bulbs.push([lerp(-bx, bx, i / nx), yB + s * by]);
  for (let i = 1; i < ny; i++) for (const s of [-1, 1]) bulbs.push([s * bx, yB + lerp(-by, by, i / ny)]);
  bulbs.forEach(([x, y], i) => g.add(part(sph(0.036, 8, 6), i % 3 ? 0xfff1c2 : 0xffb347, 'glow', { p: [x, y, 0.285] })));
  g.add(halos(bulbs.map(([x, y]) => [x, y, 0.3]), 0xffb95a, 0.24, 0.5));

  // 一 is a single line: it gets a narrower place, the other four stand evenly
  const S = [], size = 0.59, gap = 0.094, name = [...'一锅端大炒'], wide = (c) => (c === '一' ? 0.8 : 1) * size;
  let x0 = -(name.reduce((sum, c) => sum + wide(c), 0) + gap * (name.length - 1)) / 2;
  for (const c of name) {
    for (const [r, ...pts] of NEON_TEXT[c]) S.push({ pts: rounded(pts.map(([x, y]) => [x0 + (x / 100) * wide(c), (y / 100 - 0.5) * size, 0]), (r / 100) * size), r: 0.0255, color: 0xff3c1e });
    x0 += wide(c) + gap;
  }
  S.push({ pts: rounded(roundRect(w - 0.36, hB - 0.36, 0.06, 3).concat([[w / 2 - 0.18, hB / 2 - 0.245]]).map(([x, y]) => [x, y, 0]), 0.01), r: 0.013, color: 0x35e0ff, seg: 150 });
  g.add(place(neonSign('name', S, w, hB, { z: -0.03 }), { p: [0, yB, 0.32] }));

  // upper storey: a dark arch, flames, the wok and what is flying out of it
  const arch = [[-1.12, 0], [1.12, 0]];
  for (let i = 0; i <= 18; i++) { const a = (i / 18) * PI; arch.push([Math.cos(a) * 1.12, 0.62 + Math.sin(a) * 0.98]); }
  g.add(part(plate(arch, 0.14, 0.03), P.lacquer, 'gloss', { p: [0, -0.53, 0.06] }));
  g.add(part(plate(arch, 0.14, 0.02), P.night, 'soft', { p: [0, -0.47, 0.09], s: [0.92, 0.92, 1] }));
  const up = group([], { p: [0, -0.5, 0.26] });
  // fire: three layers of it, the outermost reaching over the arch
  const layers = [
    { w: 1.66, z: 0.0, lo: 0xff3a14, hi: 0xc81414, t: [[-0.72, 1.15, -0.1], [-0.4, 1.62, -0.05], [-0.04, 2.14, 0.07], [0.36, 1.72, 0.05], [0.72, 1.2, 0.12]] },
    { w: 1.34, z: 0.035, lo: 0xffa21e, hi: 0xff5a14, t: [[-0.52, 1.0, -0.06], [-0.24, 1.36, -0.04], [0.06, 1.76, 0.05], [0.36, 1.38, 0.03], [0.58, 0.96, 0.08]] },
    { w: 0.98, z: 0.07, lo: 0xfff0a0, hi: 0xffb52a, t: [[-0.3, 1.04, -0.03], [0.02, 1.36, 0.03], [0.32, 1.06, 0.05]] },
  ];
  const N = [];
  for (const l of layers) {
    const o = flameOutline(l.w, l.t);
    up.add(part(paintGrad(plate(o, 0.03, 0.006), l.lo, l.hi, 'y', 0.9), null, 'glow', { p: [0, 0.02, l.z] }));
    if (l.z < 0.05) N.push({ pts: o.map(([x, y]) => [x, y + 0.02, l.z + 0.05]), r: 0.018, color: l.z ? 0xffb41e : 0xff6414, hot: l.z ? 0xfff3a8 : 0xffc85a, seg: 120 });
  }
  // the wok, black iron with a blue-white neon rim, tipped so its food shows
  const wok = group([], { p: [0, 0.62, 0.24], r: [0.42, 0, -0.06] });
  const R = 0.66, prof = [];
  for (let i = 0; i <= 9; i++) { const a = (i / 9) * 1.25; prof.push([Math.sin(a) * R / Math.sin(1.25), -Math.cos(a) * 0.5 + 0.157]); }
  wok.add(part(lathe([...prof, [R + 0.02, 0.012], [R - 0.015, 0.012], ...prof.slice(0, 9).reverse().map(([x, y]) => [x * 0.96, y + 0.03])], 36), 0x3d3a46, 'iron', {}));
  wok.add(part(torus(R + 0.005, 0.022, 7, 48), 0xc9f8ff, 'glow', { r: [PI / 2, 0, 0] }));
  // a heap of fried noodles
  wok.add(glowing(blob(0.45, { squash: 0.28, amp: 0.08, seed: 4, ws: 20, hs: 10 }), 0xb8661e, { p: [0, 0, 0] }));
  const RN = rng(12);
  for (let i = 0; i < 38; i++) {
    const a = RN() * TAU, d = Math.sqrt(RN()) * 0.38, cx = Math.cos(a) * d, cz = Math.sin(a) * d, k = lerp(0.08, 0.17, RN()), a0 = RN() * TAU, pts = [];
    for (let j = 0; j <= 7; j++) { const t = a0 + j * 0.8, X = cx + Math.cos(t) * k * (1 + j * 0.05), Z = cz + Math.sin(t) * k; pts.push([X, 0.145 * Math.sqrt(Math.max(0, 1 - (X * X + Z * Z) / 0.29)) + 0.012 + RN() * 0.02, Z]); }
    wok.add(glowing(sweep(pts, { rx: 0.019, radial: 6, tubular: 16 }), [0xffc24a, 0xf2a030, 0xffd878][i % 3], null, { lo: 0.45 }));
  }
  wok.add(part(cyl(0.035, 0.04, 0.2, 10), P.blackIron, 'iron', { p: [R + 0.1, 0.03, 0], r: [0, 0, -PI / 2 + 0.16] }), part(capsule(0.052, 0.34, 5, 12), C.wood, 'gloss', { p: [R + 0.36, 0.075, 0], r: [0, 0, -PI / 2 + 0.16] }));
  // food: prawns, greens, egg and noodles, in the pan and in the air
  const prawn = () => {
    const pts = Array.from({ length: 8 }, (_, i) => { const a = -0.6 + (i / 7) * 4; return [Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0]; });
    const body = sweep(pts, { rx: (t) => lerp(0.052, 0.024, t), radial: 8, tubular: 18 });
    const p = group([glowing(body, (x, y, z, i) => (Math.floor(i / 8) % 4 === 0 ? 0xe8401e : 0xff8a5a), null, { lo: 0.62, hi: 1.12 })]);
    for (const a of [-2.75, -2.2]) p.add(glowing(petal(0.1, 0.055, { th: 0.01, both: true, fat: 1.4 }), 0xf0401e, { p: [-0.07, -0.02, 0], r: [0, 0, a] }));
    return p;
  };
  const leafy = () => { const geo = petal(0.24, 0.13, { th: 0.03, both: true, bend: 0.3, nv: 4 }); return glowing(geo, byU(geo, (u, v) => (Math.abs(v) < 0.1 ? 0xb8f08a : v > 0 ? 0x3fc05a : 0x2fa34c))); };
  const egg = () => group([glowing(sph(0.085, 16, 8), 0xfffbef, { s: [1.2, 0.35, 1] }), glowing(sph(0.044, 12, 8), 0xffb81e, { p: [0.01, 0.02, 0] })]);
  for (const [make, x, z, ry] of [[prawn, -0.28, 0.2, 0.3], [prawn, 0.24, 0.24, 2.2], [leafy, 0.02, 0.28, 0.9], [egg, 0.05, 0.02, 0], [leafy, -0.3, -0.02, 2.4], [prawn, 0.34, -0.06, 1.2], [leafy, 0.44, 0.12, 4]]) wok.add(place(make(), { p: [x, 0.17 - Math.hypot(x, z) * 0.12, z], r: [-PI / 2 + 0.5, 0, ry] }));
  up.add(wok);
  for (const [make, x, y, rz, s] of [[prawn, -0.44, 1.08, 0.8, 1.45], [prawn, 0.42, 1.26, -0.7, 1.45], [leafy, -0.16, 1.36, 0.5, 1.25], [leafy, 0.56, 0.98, -1.1, 1.15], [() => place(egg(), { r: [1.1, 0, 0.3] }), 0.12, 1.08, 0, 1.4]]) up.add(group([make()], { p: [x, y, 0.3], r: [0, 0, rz], s }));
  // bulbs round the arch, the neon outline of the fire
  const crown = [];
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * PI; crown.push([Math.cos(a) * 1.075, 0.6 + Math.sin(a) * 0.94, -0.03]); }
  crown.push([1.075, 0.42, -0.03], [1.075, 0.24, -0.03], [-1.075, 0.42, -0.03], [-1.075, 0.24, -0.03]);
  crown.forEach((p, i) => { if (Math.abs(p[0]) > 0.5) up.add(part(sph(0.036, 8, 6), i % 3 ? 0xfff1c2 : 0xffb347, 'glow', { p })); });
  up.add(halos(crown.filter((p) => Math.abs(p[0]) > 0.5).map(([x, y, z]) => [x, y, z + 0.02]), 0xffb95a, 0.24, 0.5));
  const fire = neonSign('fire', N.map((s) => ({ ...s, pts: s.pts.map(([x, y, z]) => [x, y - 1.05, z]) })), 2.6, 2.7, { z: 0.02, blur: 0.2, power: 0.8 });
  up.add(place(fire, { p: [0, 1.05, 0] }));
  g.add(up);
  // two paper lanterns swing from the frame
  for (const s of [-1, 1]) {
    const l = group([], { p: [s * 1.42, 0.62, 0.24], s: 0.9 });
    l.add(part(paintGrad(lathe(Array.from({ length: 9 }, (_, i) => { const a = lerp(-1.25, 1.25, i / 8); return [Math.cos(a) * 0.17, -0.27 + Math.sin(a) * 0.15]; }), 14), 0xd8301c, 0xff7a44, 'y'), null, 'glow'));
    for (const y of [-0.115, -0.425]) l.add(part(cyl(0.062, 0.062, 0.032, 12), 0xffbe45, 'metal', { p: [0, y, 0] }));
    l.add(part(cyl(0.006, 0.006, 0.12, 5), P.blackIron, 'soft', { p: [0, -0.05, 0] }), part(cyl(0.012, 0.03, 0.16, 8), P.ribbon, 'matte', { p: [0, -0.52, 0] }));
    g.add(l);
    bar(s * 1.42, 0.66, s * 1.42, 0.66 + 0.001);
    g.add(part(sweep([[s * 1.42, 0.68, 0.07], [s * 1.42, 0.68, 0.24]], { rx: 0.014, radial: 6, tubular: 2 }), steel, 'metal'));
  }
  g.add(wash(0xff5a24, 5.4, 5.0, 0.8, [0, 0.35, 0.012]), wash(0xff3a5a, 5.6, 2.8, 0.45, [0, yB, 0.014]));
  g.add(lamp(0xff8a4a, 7, 5, [0, 0.1, 1.5]));
  return bake(g);
}

/* -------------------------------------------------- restaurant-3 吊灯 */

// Flat facets instead of smooth shading: cut crystal, eight-sided lanterns.
function facet(geo) { const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); return g; }

// A silk tassel hanging from the origin: cord, bead, cap and skirt.
function tassel(len, { r = 0.03, silk = P.ribbon, bead = C.gold, finish = 'soft' } = {}) {
  const S = skin(finish), head = len * 0.42, g = group([], null, 'tassel');
  g.add(S(cyl(0.005, 0.005, head, 5), darken(silk, 0.3), { p: [0, -head / 2, 0] }));
  g.add(S(sph(r * 0.72, 10, 7), bead, { p: [0, -head + r * 0.5, 0] }));
  g.add(S(lathe([[r * 0.95, 0], [r * 1.0, 0.3], [r * 0.72, 0.8], [r * 0.5, 0.96], [0, 1]].map(([x, y]) => [x * (y < 0.1 ? 1.25 : 1), -len + y * (len - head)]), 12), (x, y) => mix(darken(silk, 0.35), silk, clamp((y + len) / (len - head) * 1.4)), null));
  g.add(S(cyl(r * 0.8, r * 0.95, r * 0.55, 10), bead, { p: [0, -head - r * 0.75, 0] }));
  return g;
}

// 普通: a round paper lantern on a cord.
function lampPaper() {
  const g = group([], null, 'lamp-0'), r = 0.4, ry = 0.33, cy = -0.62, ribs = 11, prof = [];
  for (let i = 0; i <= ribs * 3; i++) { // paper bellies out a little between the bamboo hoops
    const a = lerp(-1.22, 1.22, i / (ribs * 3)), k = i % 3 ? 1.0 : 0.972;
    prof.push([Math.cos(a) * r * k, Math.sin(a) * ry * k]);
  }
  const body = lathe(prof, 28);
  g.add(part(lit(body, (x, y, z, i) => mix(mix(0xff7a3a, 0xc5281c, Math.pow(Math.abs(y) / ry, 1.3)), 0x8e1a14, i % prof.length % 3 ? 0 : 0.55), { lo: 0.8, hi: 1.08 }), null, 'glow', { p: [0, cy, 0] }));
  for (const s of [-1, 1]) g.add(part(cyl(0.15, 0.15, 0.05, 20), P.rosewoodDark, 'soft', { p: [0, cy + s * (ry * 0.94 + 0.02), 0] }), part(cyl(0.155, 0.155, 0.012, 20), C.gold, 'soft', { p: [0, cy + s * (ry * 0.94 + 0.02), 0] }));
  // 福, brushed on the paper: a patch of the same round shape
  const ink = picture('fu', 256, 256, (x, W) => {
    x.font = `400 210px ${FONT_DISPLAY}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffdf8a'; x.fillText('福', W / 2, W * 0.53);
  });
  const patch = new THREE.SphereGeometry(1, 14, 12, PI / 2 - 0.52, 1.04, PI / 2 - 0.6, 1.2);
  patch.scale(r * 1.012, ry * 1.012, r * 1.012);
  g.add(sheet(ink, 1, 1, 'glow', { p: [0, cy, 0] }, { geo: patch, order: 1 }));
  g.add(part(cyl(0.008, 0.008, 0.28, 6), P.blackIron, 'soft', { p: [0, -0.14, 0] }), part(cyl(0.05, 0.035, 0.05, 12), P.blackIron, 'soft', { p: [0, -0.02, 0] }));
  g.add(place(tassel(0.34, { r: 0.045 }), { p: [0, cy - ry - 0.03, 0] }));
  g.add(glow(0xff8a4a, 1.7, 0.3, { p: [0, cy, 0] }));
  return bake(g);
}

// Four little paintings on lamplit silk: plum blossom, bamboo, lotus, orchid.
const silkPicture = () => picture('silk', 1024, 256, (x, W, H) => {
  const s = 256;
  for (let k = 0; k < 4; k++) {
    x.save(); x.translate(k * s, 0); x.beginPath(); x.rect(0, 0, s, s); x.clip();
    const g = x.createRadialGradient(s / 2, s * 0.55, 10, s / 2, s / 2, s * 0.75);
    g.addColorStop(0, '#fffbe6'); g.addColorStop(0.5, '#ffe9b4'); g.addColorStop(1, '#ffb864'); x.fillStyle = g; x.fillRect(0, 0, s, s);
    x.lineCap = 'round'; x.lineJoin = 'round';
    const line = (c, w, ...p) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[2], p[3], p[4], p[5]); x.stroke(); };
    const leaf = (c, a, b, ang, l, w) => { x.save(); x.translate(a, b); x.rotate(ang); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.4, -w, l, 0); x.quadraticCurveTo(l * 0.4, w, 0, 0); x.fill(); x.restore(); };
    const bloom = (a, b, r, c, mid, n = 5) => { x.fillStyle = c; for (let i = 0; i < n; i++) { const t = (i / n) * TAU - PI / 2; x.beginPath(); x.arc(a + Math.cos(t) * r * 0.62, b + Math.sin(t) * r * 0.62, r * 0.5, 0, TAU); x.fill(); } x.fillStyle = mid; x.beginPath(); x.arc(a, b, r * 0.26, 0, TAU); x.fill(); };
    if (k === 0) { line('#6b3520', 13, 30, 240, 90, 150, 205, 40); line('#6b3520', 7, 105, 140, 60, 100, 60, 50); line('#6b3520', 6, 140, 105, 190, 120, 220, 105); for (const [a, b, r] of [[205, 48, 34], [62, 55, 30], [150, 92, 36], [215, 112, 26], [100, 150, 28]]) bloom(a, b, r, '#e23a4e', '#ffe08a'); }
    if (k === 1) { for (const [a, b] of [[80, 60], [140, 100], [190, 175]]) { line('#3b8a4e', 12, a, 256, a + 6, 130, a + 10, 0); for (const y of [60, 130, 200]) line('#2a6a3a', 4, a - 2, y, a + 8, y - 3, a + 16, y); } for (const [a, b, t] of [[90, 60, 0.6], [90, 60, 0.1], [150, 100, 0.8], [150, 100, 2.4], [90, 140, 2.6], [196, 60, 2.5], [196, 60, 0.7], [150, 180, 0.4], [90, 200, 0.5]]) leaf('#2f9a56', a, b, t, 74, 15); }
    if (k === 2) { line('#3b8a4e', 7, 128, 256, 118, 190, 128, 130); line('#3b8a4e', 6, 196, 256, 210, 210, 196, 172); leaf('#2f9a72', 60, 190, 0, 130, 34); leaf('#3fae82', 150, 172, 0, 96, 26); for (const [t, c] of [[-2.7, '#f27aa0'], [-0.44, '#f27aa0'], [-2.2, '#f78fb0'], [-0.94, '#f78fb0'], [-1.57, '#ffb6cb']]) leaf(c, 128, 138, t, 92, 28); }
    if (k === 3) { for (const [a, b, c, d] of [[60, 60, 30, 120], [128, 30, 90, 90], [170, 60, 220, 120], [150, 110, 240, 170], [100, 110, 20, 180]]) line('#2f8f56', 9, 128, 250, a, b, c, d); for (const [a, b] of [[110, 70], [170, 96], [140, 140]]) bloom(a, b, 32, '#8a5ad0', '#ffe08a'); }
    x.restore();
  }
});

// n flat panels standing in a ring (one faces +Z), r from the axis, showing the pictures of a strip in turn.
function panelRing(map, r, h, { n = 8, width = null, pics = 4, y = 0, flare = 0 } = {}) {
  const pos = [], uv = [], idx = [], hw = (width || 2 * r * Math.tan(PI / n)) / 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a), k = pos.length / 3, u0 = (i % pics) / pics, u1 = u0 + 1 / pics;
    for (const [x, yy, u, v] of [[-hw, -h / 2, u0, 0], [hw, -h / 2, u1, 0], [hw, h / 2, u1, 1], [-hw, h / 2, u0, 1]]) { const d = r + (v ? flare : 0); pos.push(c * x + s * d, y + yy, -s * x + c * d); uv.push(u, v); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return sheet(map, 1, 1, 'glow', null, { geo: g });
}

// 升级: the eight-sided palace lantern: a curling roof, painted silk, a tassel from every horn.
function lampPalace() {
  const g = group([], null, 'lamp-1'), wood = P.rosewood, red = P.lacquer, gold = 0xffbe45, K = 'gloss', oct = group([], { r: [0, PI / 8, 0] });
  const ring = (prof, color, kind = K) => oct.add(part(facet(lathe(prof, 8)), color, kind));
  // hook, chain, finial
  for (let i = 0; i < 3; i++) g.add(part(torus(0.03, 0.009, 6, 14), gold, 'metal', { p: [0, -0.03 - i * 0.045, 0], r: [0, (i % 2) * PI / 2, 0], s: [0.75, 1, 1] }));
  g.add(part(lathe([[0, -0.36], [0.1, -0.36], [0.11, -0.33], [0.05, -0.3], [0.045, -0.27], [0.085, -0.23], [0.075, -0.18], [0.025, -0.15], [0, -0.145]], 18), gold, 'metal'));
  // the roof sweeps out and up into eight horns
  ring([[0.72, -0.545], [0.7, -0.515], [0.5, -0.475], [0.3, -0.42], [0.12, -0.34], [0, -0.34]], red);
  ring([[0.5, -0.56], [0.72, -0.545]], darken(red, 0.4), 'soft');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + PI / 8, at = (d, y) => [Math.sin(a) * d, y, Math.cos(a) * d];
    g.add(part(sweep([at(0.13, -0.335), at(0.32, -0.42), at(0.52, -0.472), at(0.72, -0.515), at(0.83, -0.47), at(0.86, -0.39), at(0.8, -0.355), at(0.765, -0.395)], { rx: (t) => lerp(0.017, 0.026, t), radial: 7, tubular: 26 }), gold, 'metal'));
    g.add(part(sph(0.03, 9, 7), 0xff5a3a, K, { p: at(0.79, -0.405) }));
    g.add(place(tassel(0.5, { r: 0.036, bead: P.jade }), { p: at(0.82, -0.485) }));
  }
  // frieze, body and foot
  const R0 = 0.52, h = 0.52, cy = -0.9;
  ring([[R0 + 0.04, -0.64], [R0 + 0.055, -0.6], [R0 + 0.04, -0.555], [0, -0.555]].map((p) => p), wood);
  ring([[R0 + 0.062, -0.61], [R0 + 0.062, -0.59]], gold);
  ring([[R0 - 0.02, cy - h / 2 - 0.1], [R0 + 0.05, cy - h / 2 - 0.05], [R0 + 0.055, cy - h / 2 - 0.015], [R0 + 0.03, cy - h / 2 + 0.0], [0, cy - h / 2]], wood);
  ring([[R0 + 0.06, cy - h / 2 - 0.05], [R0 + 0.062, cy - h / 2 - 0.03]], gold);
  const ap = R0 * Math.cos(PI / 8); // from the axis to the flat of a panel
  g.add(place(panelRing(silkPicture(), ap, h), { p: [0, cy, 0] }));
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU;
    g.add(part(rbox(0.045, h + 0.04, 0.045, 0.012, 1), wood, K, { p: [Math.sin(a) * R0, cy, Math.cos(a) * R0], r: [0, a, 0] }));
    // each panel: a thin gilt frame with fretwork across its head
    const f = group([], { p: [Math.sin((i / 8) * TAU) * (ap + 0.004), cy, Math.cos((i / 8) * TAU) * (ap + 0.004)], r: [0, (i / 8) * TAU, 0] }), fw = 0.345;
    f.add(frameBars(fw, h - 0.02, 0.014, 0.014, gold, 'metal'));
    f.add(part(rbox(fw, 0.012, 0.012, 0.003, 1), gold, 'metal', { p: [0, h / 2 - 0.09, 0.006] }));
    for (let j = -2; j <= 2; j++) f.add(part(rbox(0.01, 0.075, 0.012, 0.003, 1), gold, 'metal', { p: [j * 0.06, h / 2 - 0.05, 0.006], r: [0, 0, (j % 2) * 0.7] }));
    for (const k of [-1, 1]) f.add(part(plate([[0, 0], [k * 0.09, 0], [k * 0.03, 0.03], [0, 0.09]].slice(0).sort(() => 0), 0.01, 0.002), gold, 'metal', { p: [-k * (fw / 2 - 0.01), -h / 2 + 0.02, 0.002] }));
    g.add(f);
  }
  // the small lower storey
  const y1 = cy - h / 2 - 0.1;
  ring([[0.27, y1 - 0.15], [0.34, y1]], 0xffcf7a, 'glow');
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; g.add(part(sweep([[Math.sin(a) * 0.345, y1, Math.cos(a) * 0.345], [Math.sin(a) * 0.275, y1 - 0.15, Math.cos(a) * 0.275]], { rx: 0.014, radial: 5, tubular: 2 }), wood, K)); }
  ring([[0.1, y1 - 0.24], [0.25, y1 - 0.19], [0.295, y1 - 0.165], [0.28, y1 - 0.14], [0, y1 - 0.14]], wood);
  ring([[0.297, y1 - 0.172], [0.3, y1 - 0.158]], gold);
  g.add(part(lathe([[0, y1 - 0.33], [0.05, y1 - 0.31], [0.07, y1 - 0.27], [0.1, y1 - 0.235], [0, y1 - 0.23]], 16), gold, 'metal'));
  g.add(place(tassel(0.46, { r: 0.07, bead: P.jade }), { p: [0, y1 - 0.32, 0] }));
  g.add(oct);
  g.add(glow(0xffb45a, 2.6, 0.36, { p: [0, cy, 0] }));
  return bake(g);
}

// 满星: three tiers of cut crystal on gilt rings, candle lamps, and the light they scatter.
function lampCrystal() {
  const g = group([], null, 'lamp-2'), gold = 0xffc24d, K = 'gloss', R = rng(17);
  const cut = facet(new THREE.OctahedronGeometry(1, 0)); cut.deleteAttribute('uv');
  const tones = [0xfff6e2, 0xffe7b4, 0xffd07a, 0xfffaf0, 0xe2eeff, 0xffdf9a, 0xffe2c8];
  const crystal = (p, r, len = 1.35) => { const o = cut.clone(); o.rotateY(R() * PI); g.add(glowing(o, tones[Math.floor(R() * tones.length)], { p, s: [r, r * len, r] }, { lo: lerp(0.12, 0.42, R()), hi: lerp(0.95, 1.4, R()) })); };
  const drop = (p, len) => { const o = facet(lathe([[0, 0], [0.32, 0.16], [0.34, 0.3], [0.1, 0.85], [0, 1]], 6)); g.add(glowing(o, tones[Math.floor(R() * tones.length)], { p: [p[0], p[1] - len, p[2]], s: [len * 0.75, len, len * 0.75] }, { lo: 0.2, hi: 1.3 })); };
  const at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  // strings of crystals from one ring to the next: sag < 0 bellies outward and down
  const strings = (n, r0, y0, r1, y1, beads, sag, size, turn = 0) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < beads; j++) {
      const a = ((i + turn) / n) * TAU, t = (j + 0.5) / beads, b = 4 * t * (1 - t) * sag;
      crystal(at(a, lerp(r0, r1, t) + b * 0.25, lerp(y0, y1, t) - b), size * lerp(0.92, 1.12, R()));
    }
  };
  const hoop = (r, y, hgt, rich) => {
    g.add(part(lathe([[r - 0.02, y - hgt / 2], [r + 0.02, y - hgt / 2 - 0.004], [r + 0.03, y - hgt / 2 + 0.012], [r + 0.012, y - hgt * 0.2], [r + 0.012, y + hgt * 0.2], [r + 0.03, y + hgt / 2 - 0.012], [r + 0.02, y + hgt / 2 + 0.004], [r - 0.02, y + hgt / 2], [r - 0.02, y - hgt / 2]], 48), gold, 'metal'));
    for (let i = 0; i < rich; i++) { const a = ((i + 0.5) / rich) * TAU; g.add(part(sph(0.03, 9, 6), i % 2 ? P.lacquer : gold, 'metal', { p: at(a, r + 0.014, y), r: [0, a, 0], s: [1.2, 1, 0.5] })); }
  };
  // ceiling rose, stem
  g.add(part(lathe([[0, -0.08], [0.06, -0.08], [0.09, -0.055], [0.2, -0.03], [0.21, 0], [0, 0]], 28), gold, 'metal'));
  g.add(part(lathe([[0, -1.72], [0.02, -1.7], [0.035, -1.3], [0.07, -1.15], [0.03, -1.0], [0.03, -0.75], [0.08, -0.64], [0.03, -0.52], [0.03, -0.32], [0.06, -0.24], [0.02, -0.18], [0.018, -0.05]], 14), gold, 'metal'));
  const T = [[0.3, -0.34], [0.64, -0.72], [1.0, -1.12]];
  hoop(T[0][0], T[0][1], 0.07, 12); hoop(T[1][0], T[1][1], 0.08, 20); hoop(T[2][0], T[2][1], 0.11, 30);
  // gilt arms from the stem to each ring
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; g.add(part(sweep([at(a, 0.03, -0.62), at(a, 0.3, -0.82), at(a, 0.5, -0.76), at(a, 0.64, -0.7)], { rx: 0.014, radial: 5, tubular: 10 }), gold, 'metal'), part(sweep([at(a, 0.04, -1.02), at(a, 0.45, -1.3), at(a, 0.8, -1.22), at(a, 1.0, -1.12)], { rx: 0.016, radial: 5, tubular: 12 }), gold, 'metal')); }
  strings(14, 0.06, -0.14, 0.3, -0.3, 4, 0.02, 0.026);
  strings(22, 0.31, -0.37, 0.63, -0.68, 7, 0.07, 0.029);
  strings(32, 0.65, -0.76, 0.99, -1.06, 7, 0.08, 0.031);
  strings(32, 0.98, -1.17, 0.1, -1.72, 12, 0.1, 0.034, 0.5);
  strings(20, 0.62, -0.76, 0.2, -1.0, 6, 0.05, 0.026);
  for (const [r, y, n, len] of [[0.3, -0.385, 16, 0.085], [0.65, -0.77, 30, 0.1], [1.005, -1.185, 44, 0.13]]) for (let i = 0; i < n; i++) drop(at((i / n) * TAU, r + 0.006, y), len * (i % 2 ? 1 : 0.76));
  // the great ball at the bottom
  g.add(part(lathe([[0, -1.8], [0.05, -1.79], [0.12, -1.735], [0.13, -1.7], [0.1, -1.68], [0, -1.68]], 20), gold, 'metal'));
  const ball = facet(new THREE.IcosahedronGeometry(0.095, 1)); ball.deleteAttribute('uv');
  g.add(glowing(ball, 0xffdf9e, { p: [0, -1.87, 0] }, { lo: 0.3, hi: 1.35 }));
  // candle lamps on the two lower rings
  const flames = [];
  for (const [r, y, n, k] of [[0.66, -0.68, 8, 0.85], [1.04, -1.06, 14, 1]]) for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU, p = at(a, r + 0.05, y);
    g.add(part(lathe([[0, 0], [0.02, 0], [0.055, 0.028], [0.06, 0.036], [0.05, 0.038], [0, 0.02]].map(([x, yy]) => [x * k, yy * k]), 12), gold, 'metal', { p }));
    g.add(part(cyl(0.02 * k, 0.02 * k, 0.09 * k, 9), 0xfff4d8, 'glow', { p: [p[0], p[1] + 0.07 * k, p[2]] }));
    g.add(part(lathe([[0, 0], [0.02, 0.018], [0.024, 0.036], [0.012, 0.07], [0, 0.095]].map(([x, yy]) => [x * k, yy * k]), 9), 0xfffbe6, 'glow', { p: [p[0], p[1] + 0.115 * k, p[2]] }));
    flames.push([p[0], p[1] + 0.155 * k, p[2]]);
  }
  g.add(halos(flames, 0xffcf7a, 0.42, 0.6));
  g.add(halos([[0, -0.6, 0], [0, -1.0, 0], [0.35, -1.2, 0], [-0.35, -1.2, 0], [0, -1.35, 0]], 0xffd48a, 1.15, 0.3));
  const spark = [[0.52, -0.95, 0.62], [-0.72, -1.27, 0.55], [0.2, -0.55, 0.42], [-0.3, -0.78, 0.6], [0.78, -1.3, 0.45], [0.05, -1.58, 0.36], [-0.95, -1.0, 0.35], [0.98, -0.86, 0.3], [-0.12, -1.24, 0.98]];
  g.add(halos(spark, 0xffffff, 0.3, 0.95, starPicture()));
  g.add(glow(0xffbe6a, 3.6, 0.34, { p: [0, -1.0, -0.3] }));
  g.add(lamp(0xffd9a0, 5, 5, [0, -1.05, 1.3]));
  return bake(g);
}

/* ---------------------------------------------- restaurant-6 镇店之宝 */

// A water-lily pad lying at the origin.
function lilyPad(r, color = 0x3f9f58, finish = 'soft') {
  const n = 22, pos = [0, 0.004, 0], idx = [], cols = [];
  const a0 = 0.22, c = new THREE.Color();
  c.set(lighten(color, 0.25)); cols.push(c.r, c.g, c.b);
  for (let i = 0; i <= n; i++) { const a = lerp(a0, TAU - a0, i / n); pos.push(Math.cos(a) * r, 0.012 + Math.sin(a * 5) * 0.004, Math.sin(a) * r); c.set(i % 4 ? color : darken(color, 0.25)); cols.push(c.r, c.g, c.b); }
  for (let i = 1; i <= n; i++) idx.push(0, i + 1, i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
  return part(g, null, finish);
}

// A lotus flower of radius r opening upward from the origin; s of its petals in three rings.
function lotus(r, { tip = 0xff6f9c, root = 0xffe6ee, finish = 'soft', gold = C.gold } = {}) {
  const S = skin(finish), g = group([], null, 'lotus');
  for (const [n, lean, len, wide, y] of [[8, 1.12, 1.0, 0.62, 0], [8, 0.72, 0.95, 0.6, 0.02], [6, 0.34, 0.82, 0.56, 0.05]]) for (let i = 0; i < n; i++) {
    const a = ((i + (n === 8 && lean < 1 ? 0.5 : 0)) / n) * TAU, geo = petal(len * r, wide * r, { th: -0.2 * r, both: true, fat: 0.85, lean: -0.22 });
    g.add(group([S(geo, byU(geo, [root, tip]), { r: [lean, 0, 0] })], { p: [0, y * r, 0], r: [0, a, 0] }));
  }
  g.add(S(cyl(r * 0.2, r * 0.12, r * 0.22, 12), gold, { p: [0, r * 0.2, 0] }));
  return g;
}

// A koi or a fantail seen from above, heading +X in the XY plane, back toward +Z, centred.
// look: base colour, patch colour and pattern seed, tail length. finish as in skin().
function koi(len, { base = 0xfff6ea, patch = 0xe8361e, seed = 1, tail = 0.34, bend = 0.12, fat = 0.13, finish = 'gloss', cover = 0.1 } = {}) {
  const S = skin(finish), R = rng(seed), g = group([], { s: len }, 'koi'), o = [R() * 6, R() * 6, R() * 6];
  const spine = [[-0.42, bend * 0.9], [-0.2, bend * 0.1], [0.05, -bend * 0.45], [0.28, -bend * 0.1], [0.46, bend * 0.35]];
  const rad = (t) => fat * Math.pow(Math.sin(PI * clamp(Math.pow(t, 0.8) * 0.72 + 0.075)), 0.8) * (t > 0.88 ? Math.sqrt(Math.max(0.0, 1 - Math.pow((t - 0.88) / 0.12, 2))) : 1);
  const body = relief(spine, rad, { flat: 0.75, seg: 34, radial: 10, color: (t, c) => {
    if (Math.abs(c) > 0.86) return darken(base, 0.12);
    const n = Math.sin(t * 13 + o[0]) + Math.sin(c * 2.2 + t * 5 + o[1]) * 0.8 + Math.sin(t * 24 + o[2]) * 0.3;
    return n > cover ? patch : base;
  } });
  if (finish === 'glow') { const cols = body.attributes.color.clone(), c = new THREE.Color(); lit(body, (x, y, z, i) => c.fromBufferAttribute(cols, i).getHex(), { lo: 0.6, hi: 1.15, dir: new THREE.Vector3(0.1, 0.3, 0.95).normalize() }); }
  g.add(part(body, null, finish));
  const fin = mix(patch, 0xffffff, 0.35), P0 = body.userData.curve;
  const put = (geo, u, side, ang, z = 0.01) => { const p = P0.getPointAt(u), t = P0.getTangentAt(u), h = Math.atan2(t.y, t.x); g.add(S(geo, byU(geo, [patch, fin]), { p: [p.x - Math.sin(h) * side * fat * 0.7, p.y + Math.cos(h) * side * fat * 0.7, z], r: [0, 0, h - PI / 2 + side * ang] })); };
  for (const [a, k] of [[0.42, 1], [0, 0.8], [-0.42, 1]]) put(petal(tail * k, tail * 0.42, { th: 0.02, both: true, fat: 1.15, bend: a * 0.5 }), 0.03, 0, 0, 0.005), g.children[g.children.length - 1].rotation.z += PI + a;
  for (const s of [-1, 1]) { put(petal(0.22, 0.13, { th: 0.02, both: true, fat: 1.2 }), 0.7, s, 2.0, 0.012); put(petal(0.13, 0.08, { th: 0.015, both: true, fat: 1.2 }), 0.4, s, 2.2, 0.01); }
  g.add(S(petal(0.34, 0.05, { th: 0.03, both: true }), fin, { p: [0.12, -bend * 0.4, fat * 0.66], r: [0, 0, PI / 2] }));
  const e = P0.getPointAt(0.88), et = P0.getTangentAt(0.88), eh = Math.atan2(et.y, et.x);
  for (const s of [-1, 1]) g.add(S(sph(0.026, 8, 6), 0x17131a, { p: [e.x - Math.sin(eh) * s * fat * 0.6, e.y + Math.cos(eh) * s * fat * 0.6, fat * 0.4] }));
  return g;
}

// Blue-and-white painting for porcelain: a lotus in a scrolling vine, `n` times round.
const vinePicture = () => picture('vine', 512, 256, (x, W, H) => {
  x.lineCap = 'round';
  const B = '#1f5fb0', M = '#4f8fd6', vine = (w, c) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(-20, H * 0.5); x.bezierCurveTo(W * 0.12, H * 0.02, W * 0.2, H * 0.02, W * 0.28, H * 0.5); x.bezierCurveTo(W * 0.4, H * 1.05, W * 0.6, H * 1.05, W * 0.72, H * 0.5); x.bezierCurveTo(W * 0.8, H * 0.02, W * 0.9, H * 0.02, W + 20, H * 0.5); x.stroke(); };
  const leaf = (a, b, ang, l, w, c) => { x.save(); x.translate(a, b); x.rotate(ang); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.45, -w, l, 0); x.quadraticCurveTo(l * 0.45, w, 0, 0); x.fill(); x.restore(); };
  vine(9, B);
  for (const [a, b, t] of [[34, 70, 2.2], [120, 60, -0.4], [140, 170, 0.5], [370, 170, 2.6], [392, 60, 3.5], [478, 70, 0.9], [60, 130, 1.4], [452, 130, 1.8]]) { leaf(a, b, t, 62, 22, M); leaf(a, b, t + 0.7, 44, 15, B); }
  for (const [t, l, c] of [[0.15, 92, M], [-3.29, 92, M], [-0.45, 104, B], [-2.69, 104, B], [-0.98, 112, M], [-2.16, 112, M], [-1.57, 118, B]]) leaf(W / 2, H * 0.66, t, l, 34, c);
  x.fillStyle = '#fdfbf4'; x.beginPath(); x.arc(W / 2, H * 0.6, 15, 0, TAU); x.fill();
  x.strokeStyle = B; x.lineWidth = 6; x.beginPath(); x.arc(W / 2, H * 0.6, 15, 0, TAU); x.stroke();
});
function porcelainBand(prof, n) { // prof = [[radius, y], ...] from the foot upward
  const geo = new THREE.LatheGeometry(new THREE.CatmullRomCurve3(prof.map(([r, y]) => new THREE.Vector3(r, y, 0))).getPoints(8).map((p) => new THREE.Vector2(p.x, p.y)), 48);
  const uv = geo.attributes.uv; // the picture repeats round the pot, a lotus to the front
  const map = vinePicture(); map.wrapS = THREE.RepeatWrapping;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n + 0.5);
  const m = sheet(map, 1, 1, 'lit', null, { geo });
  m.material.roughness = 0.24;
  return m;
}

// 普通: a money tree with a braided trunk, dressed in red ribbons and coins.
function moneyTree() {
  const g = group([], null, 'treasure-0'), W = C.ceramic, B = C.ceramicBlue, R = rng(9);
  g.add(part(lathe([[0, 0, B], [0.2, 0, B], [0.215, 0.02, B], [0.215, 0.05, W], [0.27, 0.16, W], [0.3, 0.29, W], [0.3, 0.29, B], [0.302, 0.325, B], [0.302, 0.325, W], [0.325, 0.345, W], [0.33, 0.375, C.gold], [0.31, 0.385, C.gold], [0.285, 0.36, W], [0.28, 0.33, 0x5a3a24], [0, 0.345, 0x5a3a24]], 30), null, 'gloss'));
  g.add(porcelainBand([[0.2275, 0.075], [0.2715, 0.16], [0.3015, 0.283]], 3));
  for (let i = 0; i < 16; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 0.25; g.add(part(sph(lerp(0.02, 0.035, R()), 7, 5), [0xe9e2d4, 0xc9bfae, 0xf6f1e6][i % 3], 'soft', { p: [Math.cos(a) * d, 0.35, Math.sin(a) * d], s: [1.2, 0.7, 1] })); }
  // three stems plaited together
  for (let k = 0; k < 3; k++) {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, a = t * 9 + (k / 3) * TAU; pts.push([Math.cos(a) * lerp(0.05, 0.034, t), 0.33 + t * 0.62, Math.sin(a) * lerp(0.05, 0.034, t)]); }
    g.add(part(sweep(pts, { rx: (t) => lerp(0.043, 0.03, t), radial: 8, tubular: 34 }), [0x9a7748, 0x87683d, 0xab8652][k], 'soft'));
  }
  // hands of glossy leaves on long stalks
  const hands = [[0, 0.5, 0.0], [0.6, 0.36, 0.3], [1.7, 0.4, 0.28], [2.7, 0.3, 0.33], [3.7, 0.42, 0.3], [4.8, 0.33, 0.33], [5.6, 0.44, 0.27], [0.1, 0.16, 0.4], [1.2, 0.14, 0.42], [2.3, 0.18, 0.4], [3.3, 0.12, 0.42], [4.3, 0.2, 0.4], [5.3, 0.14, 0.42]];
  for (const [a, up, out] of hands) {
    const tip = [Math.sin(a) * out, 0.98 + up, Math.cos(a) * out];
    g.add(part(sweep([[Math.sin(a) * 0.02, 0.9, Math.cos(a) * 0.02], [Math.sin(a) * out * 0.45, 0.98 + up * 0.72, Math.cos(a) * out * 0.45], tip], { rx: 0.0115, radial: 5, tubular: 8 }), 0x6f9a48, 'soft'));
    const hand = group([], { p: tip, r: [Math.cos(a) * 0.7 * (out / 0.42), 0, -Math.sin(a) * 0.7 * (out / 0.42)] });
    const g0 = mix(0x1c7434, 0x3f9a34, R()), n = 7, turn = R() * TAU;
    for (let i = 0; i < n; i++) {
      const geo = petal(lerp(0.22, 0.28, R()), 0.115, { th: 0.018, both: true, fat: 1.05, lean: 0.3, nu: 5, nv: 4 });
      hand.add(group([part(paintFn(geo, byU(geo, (u, v) => mix(darken(g0, 0.3), lighten(g0, 0.1), clamp(u * 0.8 + (1 - Math.abs(v)) * 0.25)))), null, 'soft', { r: [-1.2, 0, 0] })], { r: [0, turn + (i / n) * TAU, 0] }));
    }
    g.add(hand);
  }
  // a red bow on the trunk, ribbons with coins and red packets in the leaves
  const bow = group([], { p: [0, 0.62, 0.075] });
  for (const s of [-1, 1]) {
    bow.add(part(torus(0.062, 0.02, 6, 18), P.ribbon, 'soft', { p: [s * 0.066, 0.016, 0.01], r: [0, s * 0.35, s * 0.3], s: [1.15, 0.72, 1] }));
    bow.add(part(petal(0.28, 0.065, { th: 0.014, both: true, bend: s * 0.25, fat: 1.7 }), P.ribbon, 'soft', { p: [s * 0.01, 0, 0.012], r: [0.12, 0, PI + s * 0.35] }));
  }
  bow.add(part(sph(0.03, 9, 7), darken(P.ribbon, 0.15), 'soft', { p: [0, 0.014, 0.022] }));
  bow.add(part(torus(0.075, 0.016, 6, 22), P.ribbon, 'soft', { p: [0, 0.012, -0.075], r: [PI / 2, 0, 0] }));
  g.add(bow);
  const coin = () => group([part(cyl(0.05, 0.05, 0.014, 22), P.gilt, 'gloss', { r: [PI / 2, 0, 0] }), part(rbox(0.028, 0.028, 0.017, 0.003, 1), P.lacquerDeep, 'soft')]);
  for (const [a, d, y, kind] of [[0.25, 0.44, 1.05, 0], [-0.55, 0.42, 1.12, 1], [0.95, 0.4, 1.16, 1], [-0.1, 0.32, 1.27, 1], [-1.25, 0.42, 1.0, 0], [1.6, 0.42, 1.02, 0]]) {
    const h = group([part(cyl(0.007, 0.007, 0.16, 5), P.ribbon, 'soft', { p: [0, -0.06, 0] })], { p: [Math.sin(a) * d, y, Math.cos(a) * d], r: [0, a * 0.45, 0] });
    if (kind) h.add(place(coin(), { p: [0, -0.18, 0], s: 1.15 }));
    else h.add(part(rbox(0.105, 0.155, 0.014, 0.006, 1), P.ribbon, 'soft', { p: [0, -0.21, 0] }), part(rbox(0.105, 0.04, 0.018, 0.006, 1), darken(P.ribbon, 0.14), 'soft', { p: [0, -0.155, 0] }), place(label('福', 0.085, { color: '#ffd76a', padX: 0.05, padY: 0.02, lit: true }), { p: [0, -0.225, 0.0085] }));
    g.add(h);
  }
  return bake(g);
}

// 升级: goldfish and lotus in a great porcelain bowl on a carved stand.
function goldfishBowl() {
  const g = group([], null, 'treasure-1'), wood = 0x7c3320, dk = P.rosewood, gold = 0xffbe45, K = 'gloss';
  // the stand: a round top on five bowed legs, joined by a ring at the floor
  g.add(part(lathe([[0, 0.47], [0.4, 0.47], [0.44, 0.48], [0.46, 0.505], [0.44, 0.53], [0.4, 0.535], [0, 0.535]], 40), wood, K));
  g.add(part(torus(0.452, 0.009, 6, 48), gold, 'metal', { p: [0, 0.506, 0], r: [PI / 2, 0, 0] }));
  g.add(part(lathe([[0.36, 0.38], [0.385, 0.38], [0.4, 0.43], [0.39, 0.475]], 40), dk, K));
  g.add(part(torus(0.36, 0.024, 8, 40), wood, K, { p: [0, 0.075, 0], r: [PI / 2, 0, 0] }));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + PI / 5, at = (d, y) => [Math.sin(a) * d, y, Math.cos(a) * d];
    g.add(part(sweep([at(0.38, 0.46), at(0.46, 0.38), at(0.44, 0.24), at(0.34, 0.12), at(0.36, 0.05), at(0.43, 0.025)], { rx: (t) => lerp(0.045, 0.028, Math.min(1, t * 1.3)), radial: 8, tubular: 18 }), wood, K));
    g.add(part(sph(0.034, 9, 7), gold, 'metal', { p: at(0.445, 0.03) }), part(sph(0.026, 9, 7), gold, 'metal', { p: at(0.5, 0.385) }));
    const b = a + PI / 5; // cloud carving hung between the legs
    g.add(place(scroll(0.32, gold, 'metal'), { p: [Math.sin(b) * 0.402, 0.385, Math.cos(b) * 0.402], r: [0, b, 0] }));
  }
  // porcelain bowl: white, a blue wave at the foot, lotus scrolls round the belly, gilt lip
  const W = 0xfdfbf4, B = 0x1f5fb0, L = 0x9cc6ea, y = 0.535;
  g.add(part(lathe([
    [0, 0, B], [0.27, 0, B], [0.28, 0.02, B], [0.34, 0.07, B], [0.385, 0.115, B], [0.385, 0.115, W], [0.46, 0.21, W], [0.5, 0.31, W], [0.5, 0.31, W], [0.495, 0.385, W], [0.495, 0.385, B], [0.488, 0.415, B], [0.488, 0.415, W],
    [0.5, 0.435, W], [0.545, 0.455, W], [0.555, 0.47, C.gold], [0.54, 0.482, C.gold], [0.475, 0.455, W], [0.46, 0.4, L], [0.44, 0.33, 0x2b8f95], [0, 0.31, 0x2b8f95],
  ], 56), null, K, { p: [0, y, 0] }));
  g.add(place(porcelainBand([[0.3895, 0.12], [0.4625, 0.21], [0.5025, 0.31], [0.4985, 0.37]], 4), { p: [0, y, 0] }));
  // the water and what lives in it
  const wy = y + 0.425;
  g.add(waterSheet(disc(0.47, 44), { p: [0, wy, 0] }, 0x49cfc6, 0.5));
  const swim = [[-0.14, 0.17, 0.34, 0.3, { base: 0xff8a1e, patch: 0xf2431e, seed: 3 }], [0.2, 0.15, 0.3, 3.6, { base: 0xfff4e6, patch: 0xee3a22, seed: 5 }], [0.27, -0.04, 0.28, 1.35, { base: 0xffb52a, patch: 0xff7a1e, seed: 8 }], [-0.24, -0.1, 0.28, -1.9, { base: 0x3a3844, patch: 0x24222c, seed: 2 }]];
  for (const [x, z, len, ry, look] of swim) g.add(group([place(koi(len, { ...look, tail: 0.6, fat: 0.17, bend: 0.16 }), { r: [-PI / 2, 0, 0] })], { p: [x, wy + 0.004, z], r: [0, ry, 0] }));
  g.add(ripples([[-0.14, 0.17, 0.15], [0.17, 0.2, 0.12]], wy + 0.004, 0xd9fff8));
  for (const [x, z, r, ry] of [[0.02, -0.27, 0.15, 1], [-0.33, 0.04, 0.1, 3], [0.36, 0.17, 0.085, 5]]) g.add(place(lilyPad(r), { p: [x, wy + 0.004, z], r: [0, ry, 0] }));
  // lotus standing over the rim
  const stalk = (pts) => g.add(part(sweep(pts, { rx: 0.012, radial: 6, tubular: 12 }), 0x4f9a52, 'soft'));
  stalk([[0.0, wy - 0.05, -0.2], [-0.03, wy + 0.14, -0.21], [-0.06, wy + 0.3, -0.18]]); g.add(place(lotus(0.17), { p: [-0.06, wy + 0.29, -0.18], r: [0.25, 0, 0.1] }));
  stalk([[0.08, wy - 0.05, -0.22], [0.16, wy + 0.1, -0.24], [0.21, wy + 0.17, -0.22]]); g.add(place(lotus(0.115, { tip: 0xff86aa }), { p: [0.21, wy + 0.16, -0.22], r: [0.2, 0, -0.25] }));
  stalk([[-0.1, wy - 0.05, -0.24], [-0.22, wy + 0.1, -0.27], [-0.29, wy + 0.2, -0.27]]);
  const leaf = lathe([[0.18, 0.05], [0.12, 0.012], [0, 0]].concat([[0, 0.004], [0.12, 0.016], [0.18, 0.054]]).reverse(), 22), lp = leaf.attributes.position;
  for (let i = 0; i < lp.count; i++) { const a = Math.atan2(lp.getZ(i), lp.getX(i)), d = Math.hypot(lp.getX(i), lp.getZ(i)); lp.setY(i, lp.getY(i) + Math.sin(a * 4) * d * 0.09); }
  leaf.computeVertexNormals();
  g.add(part(paintFn(leaf, (x, yy, z) => mix(0x8fd06a, 0x2f8f50, clamp(Math.hypot(x, z) / 0.15))), null, 'soft', { p: [-0.29, wy + 0.195, -0.27], r: [0.5, 0, 0.25] }));
  return bake(fitted(g, 1.12));
}

// 满星: nine koi on a carved lacquer screen, rising from a lit pool with two fountains.
function nineFishScreen() {
  const g = group([], null, 'treasure-2'), wood = 0x7c3320, dk = P.rosewood, gold = 0xffbe45, K = 'gloss';
  // the pool: dark stone, a gilt lip, a belt of carved lotus petals
  const pw = 2.5, pd = 1.02, ph = 0.36, outline = (w, d, r) => roundRect(w, d, r, 7);
  const lay = (geo, y) => { geo.rotateX(-PI / 2); geo.translate(0, y, 0); return geo; };
  g.add(part(lay(plate(outline(pw + 0.12, pd + 0.12, 0.3), 0.07, 0.02), 0), 0x3a2a30, K));
  g.add(part(lay(plate(outline(pw, pd, 0.26), ph - 0.05, 0.02, [outline(pw - 0.18, pd - 0.18, 0.2)]), 0.05), 0x27424a, K));
  g.add(part(lay(plate(outline(pw + 0.05, pd + 0.05, 0.28), 0.045, 0.016, [outline(pw - 0.2, pd - 0.2, 0.19)]), ph - 0.015), 0xf5b02e, 'gloss'));
  const rim = outline(pw + 0.012, pd + 0.012, 0.26), curve = new THREE.CatmullRomCurve3([...rim, rim[0]].map(([x, y]) => new THREE.Vector3(x, 0, -y)), false, 'chordal'), N = 40;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N, p = curve.getPointAt(t), d = curve.getTangentAt(t), a = Math.atan2(d.x, d.z) + PI / 2;
    g.add(part(petal(0.2, 0.15, { th: 0.04, fat: 0.8, lean: 0.14 }), i % 2 ? 0xf5b02e : 0xd9483a, K, { p: [p.x, 0.085, p.z], r: [0, a + PI, 0] }));
  }
  g.add(part(paintFn(lay(plate(outline(pw - 0.17, pd - 0.17, 0.2), 0.02, 0.002), 0.16), (x, y, z) => mix(0x8ff5e6, 0x1597a8, clamp(Math.abs(x) / 1.2 * 0.7 + Math.abs(z - 0.1) * 0.7))), null, 'glow'));
  const R = rng(31);
  for (let i = 0; i < 34; i++) g.add(glowing(sph(lerp(0.03, 0.06, R()), 7, 5), [0xe9f6ee, 0xa9d9d0, 0xffe2a8, 0x7fbcc0][i % 4], { p: [lerp(-1.1, 1.1, R()), 0.19, lerp(0.1, 0.4, R())], s: [1.2, 0.6, 1] }));
  const wy = 0.3;
  g.add(waterSheet(lay(new THREE.ShapeGeometry(new THREE.Shape(outline(pw - 0.18, pd - 0.18, 0.2).map(([x, y]) => new THREE.Vector2(x, y)))), 0), { p: [0, wy, 0] }, 0x5fe6da, 0.42));

  // the screen, set across the back of the pool
  const sc = group([], { p: [0, 0, -0.2] }), w = 2.12, h = 1.46, cy = 1.2;
  sc.add(part(rbox(w + 0.3, 0.13, 0.26, 0.03, 2), wood, K, { p: [0, 0.38, 0] }), part(rbox(w + 0.32, 0.022, 0.275, 0.008, 1), gold, 'metal', { p: [0, 0.42, 0] }));
  sc.add(place(frameBars(w, h, 0.11, 0.12, wood, K), { p: [0, cy, -0.06] }), place(frameBars(w - 0.21, h - 0.21, 0.022, 0.05, gold, 'metal'), { p: [0, cy, 0.005] }));
  for (const s of [-1, 1]) {
    sc.add(part(rbox(0.1, h + 0.16, 0.16, 0.03, 2), dk, K, { p: [s * (w / 2 + 0.03), cy, 0] }));
    sc.add(place(lotus(0.12, { root: P.giltDeep, tip: P.giltLight, finish: K, gold }), { p: [s * (w / 2 + 0.03), cy + h / 2 + 0.09, 0] }));
    // carved wings that prop it up on both sides
    const wing = [[0, 0], [0.21, 0], [0.2, 0.09], [0.13, 0.13], [0.14, 0.24], [0.08, 0.29], [0.08, 0.42], [0, 0.54]].map(([x, y]) => [x * s, y]);
    sc.add(part(plate(s > 0 ? wing : wing.reverse(), 0.05, 0.012), wood, K, { p: [s * (w / 2 + 0.07), 0.44, -0.025] }), place(scroll(0.17, gold, 'metal'), { p: [s * (w / 2 + 0.15), 0.53, 0.028] }));
  }
  // crest: gilt clouds around a red tablet
  const crest = [[-0.74, 0], [-0.66, 0.1], [-0.5, 0.1], [-0.42, 0.2], [-0.24, 0.21], [0, 0.29], [0.24, 0.21], [0.42, 0.2], [0.5, 0.1], [0.66, 0.1], [0.74, 0]].reverse();
  sc.add(part(plate(crest, 0.09, 0.02), wood, K, { p: [0, cy + h / 2 - 0.02, -0.045] }));
  sc.add(part(rbox(0.68, 0.17, 0.04, 0.02, 2), gold, 'metal', { p: [0, cy + h / 2 + 0.09, 0.05] }), part(rbox(0.645, 0.135, 0.042, 0.015, 1), P.lacquer, K, { p: [0, cy + h / 2 + 0.09, 0.054] }));
  sc.add(place(label('年年有余', 0.135, { color: '#ffe07a', padX: 0.05, padY: 0.02 }), { p: [0, cy + h / 2 + 0.09, 0.078] }));
  for (const s of [-1, 1]) sc.add(place(scroll(0.22, gold, 'metal'), { p: [s * 0.52, cy + h / 2 + 0.05, 0.05] }));
  // the field: deep teal lacquer, waves drawn in gold
  const field = picture('waves', 1024, 704, (x, W, H) => {
    const bg = x.createRadialGradient(W / 2, H * 0.5, 40, W / 2, H / 2, W * 0.62);
    bg.addColorStop(0, '#2fb4b4'); bg.addColorStop(0.45, '#157a8c'); bg.addColorStop(1, '#0c3a5a'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.lineCap = 'round';
    for (let k = 0; k < 9; k++) { // currents circling the middle
      x.strokeStyle = `rgba(255,214,120,${0.5 - k * 0.03})`; x.lineWidth = 3.5;
      for (let j = 0; j < 3; j++) { const a = k * 0.9 + j * 2.1, rr = 90 + k * 44; x.beginPath(); x.ellipse(W / 2, H / 2, rr * 1.35, rr * 0.88, 0, a, a + 1.15); x.stroke(); }
    }
    for (let row = 3; row >= 0; row--) for (let i = -1; i < 17; i++) { // scale waves along the foot
      const cx = i * 66 + (row % 2) * 33, yy = H + 8 - row * 30;
      for (const [r, c] of [[44, '#0e4a66'], [44, null], [31, null], [18, null]]) { x.beginPath(); x.arc(cx, yy, r, PI, TAU); if (c) { x.fillStyle = c; x.fill(); } else { x.strokeStyle = 'rgba(255,214,120,0.8)'; x.lineWidth = 3.5; x.stroke(); } }
    }
  });
  sc.add(sheet(field, w - 0.2, h - 0.2, 'glow', { p: [0, cy, 0.006] }));
  const fishes = [
    [0, 0.02, 0.62, 0.55, { base: 0xffc93a, patch: 0xffa21e, seed: 4 }], // the golden one in the middle
    ...[[0, { base: 0xfff6ea, patch: 0xe8361e, seed: 1 }], [1, { base: 0xf2481e, patch: 0xd92a1a, seed: 7 }], [2, { base: 0xfff6ea, patch: 0xe8361e, seed: 12 }], [3, { base: 0xffbe3a, patch: 0xfff0c0, seed: 9 }],
      [4, { base: 0xf2481e, patch: 0xfff2e2, seed: 3, cover: 0.7 }], [5, { base: 0xfff6ea, patch: 0x2a2833, seed: 6 }], [6, { base: 0xffbe3a, patch: 0xf08a1e, seed: 2 }], [7, { base: 0xfff6ea, patch: 0xe8361e, seed: 21 }]]
      .map(([i, look]) => { const a = (i / 8) * TAU + 0.2; return [Math.cos(a) * 0.71, Math.sin(a) * 0.44, 0.4, Math.atan2(Math.cos(a) * 0.44, -Math.sin(a) * 0.71) + 0.12, look]; }),
  ];
  for (const [x, y, len, rz, look] of fishes) sc.add(place(koi(len, { ...look, tail: 0.4, bend: 0.17, fat: 0.145, finish: 'glow' }), { p: [x, cy + y + 0.02, 0.03], r: [0, 0, rz], s: len }));
  g.add(sc);

  // two gilt carp spout into the pool; lotus and pads float on it
  for (const s of [-1, 1]) {
    const f = group([place(fish(0.44, { back: 0xffb52e, belly: 0xffe08a, fin: 0xff9a1e, deep: 0.5, finish: K }), { r: [0, s > 0 ? PI : 0, 0.85] })], { p: [s * 0.98, 0.47, 0.14] });
    g.add(f);
    g.add(part(cyl(0.05, 0.08, 0.16, 12), 0x39565c, K, { p: [s * 1.0, 0.31, 0.14] }));
    for (const [dx, k] of [[0, 0.02], [0.05, 0.012], [-0.045, 0.011]]) g.add(waterSheet(sweep([[s * 0.87, 0.6, 0.15], [s * (0.72 + dx), 0.72 + dx, 0.18], [s * (0.55 + dx), 0.6, 0.21], [s * (0.46 + dx * 1.4), wy, 0.23]], { rx: (t) => lerp(k, k * 1.6, t), radial: 6, tubular: 16 }), null, 0xf0fffd, 0.62));
    for (let i = 0; i < 6; i++) g.add(part(sph(lerp(0.014, 0.026, R()), 7, 5), 0xffffff, 'glow', { p: [s * lerp(0.36, 0.56, R()), wy + R() * 0.07, 0.23 + (R() - 0.5) * 0.12] }));
    g.add(ripples([[s * 0.46, 0.23, 0.1], [s * 0.46, 0.23, 0.17]], wy + 0.004, 0xf2fffb));
    g.add(place(lilyPad(0.12), { p: [s * 0.74, wy + 0.006, 0.34], r: [0, s, 0] }), place(lilyPad(0.09), { p: [s * 0.2, wy + 0.006, 0.36], r: [0, 2 + s, 0] }));
  }
  g.add(place(lotus(0.17), { p: [0, wy + 0.02, 0.24] }), place(lotus(0.1, { tip: 0xffffff, root: 0xffe9b0 }), { p: [-0.76, wy + 0.02, 0.33] }), place(lotus(0.1, { tip: 0xffffff, root: 0xffe9b0 }), { p: [0.76, wy + 0.02, 0.33] }));
  g.add(halos([[-0.8, 0.42, 0.42], [0, 0.4, 0.46], [0.8, 0.42, 0.42]], 0x7ff5e8, 0.95, 0.34));
  g.add(halos([[-0.7, cy + 0.42, 0.14], [0.62, cy + 0.3, 0.14], [0.12, cy + 0.1, 0.16], [-0.4, cy - 0.36, 0.14], [0.9, cy - 0.2, 0.14]], 0xfff2c8, 0.3, 0.9, starPicture()));
  g.add(glow(0xffb45a, 3.6, 0.34, { p: [0, cy, -0.7] }));
  g.add(lamp(0xa8fff0, 3.4, 3.2, [0, 0.75, 0.75]));
  return bake(g);
}

/* ------------------------------------------------- restaurant-9 主墙 */

// Scales or feathers laid over a relief tube like roof tiles. radius(t) as the tube's,
// rows of `size`, from / to along it; back = +1 when the back is on the left of travel.
function shingles(g, S, curve, radius, { from = 0, to = 1, size, flat = 0.6, back = 1, angles = [0.55, 1.05, 1.55, 2.05], color, z = 0 }) {
  const len = curve.getLength(), n = Math.round(((to - from) * len) / (size * 0.62)), geo = petal(size * 1.15, size * 1.05, { th: size * 0.28, fat: 1.35, nu: 3, nv: 2 });
  const T = new THREE.Vector3(), P0 = new THREE.Vector3(), M = new THREE.Matrix4(), X = new THREE.Vector3(), Z = new THREE.Vector3(), all = [];
  for (let i = 0; i <= n; i++) {
    const t = lerp(from, to, i / n), r0 = radius(t);
    curve.getPointAt(t, P0); curve.getTangentAt(t, T); T.z = 0; T.normalize();
    const k = clamp(r0 / (size * 1.55), 0.45, 1.1);
    for (const a0 of angles) {
      const a = a0 + (i % 2 ? 0.25 : 0), ca = Math.cos(a) * back, sa = Math.sin(a);
      Z.set(-T.y * ca, T.x * ca, sa * 1.3).normalize(); // out of the body
      const Y = T.clone().negate().addScaledVector(Z, 0.2).normalize(); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y);
      const c = geo.clone(); c.userData.uv = geo.userData.uv;
      paintFn(c, byU(c, color(t, a0)));
      M.makeBasis(X, Y, Z).scale(new THREE.Vector3(k, k, k)).setPosition(P0.x - T.y * ca * r0 * 0.96, P0.y + T.x * ca * r0 * 0.96, P0.z + sa * r0 * flat * 0.96 + z);
      c.applyMatrix4(M); all.push(c);
    }
  }
  const m = part(merge(all), null, S);
  g.add(m);
}

// Colours of a carving: main, light, dark, belly, fin, accents, eye, and its material.
const WOODCARVING = { kind: 'soft', main: 0xd2934f, light: 0xf4c98a, dark: 0x834c27, belly: 0xefc184, fin: 0x9c5c2e, enamel: 0xb87a40, enamel2: 0xd49a58, mane: 0x8f5228, eye: 0x3a1c10, white: 0xf0cd98, tongue: 0x8f5228 };
const GOLDCARVING = { kind: 'metal', main: 0xffb52e, light: 0xffdf80, dark: 0xb8660e, belly: 0xffe39a, fin: 0xff6a1e, enamel: 0x18b08c, enamel2: 0xf03a24, mane: 0xff8420, eye: 0x17131a, white: 0xffffff, tongue: 0xe0302a };

// The head of a dragon in relief, facing +X, about 1.5 long with its mane; the neck joins at the origin.
function dragonHead(c) {
  const g = group([], null, 'dragonHead'), K = c.kind;
  const add = (geo, color, t) => { const m = Array.isArray(color) || typeof color === 'function' ? part(paintFn(geo, byU(geo, color)), null, K, t) : part(geo, color, K, t); g.add(m); return m; };
  // mane: licks of flame swept back
  for (const [a, l, w] of [[1.9, 0.62, 0.26], [2.2, 0.8, 0.28], [2.5, 0.92, 0.3], [2.85, 0.98, 0.3], [3.2, 0.98, 0.3], [3.55, 0.88, 0.28], [3.9, 0.74, 0.26], [4.25, 0.56, 0.22]]) add(petal(l, w, { th: 0.08, bend: a > 3 ? -0.35 : 0.35, fat: 0.7 }), [c.mane, mix(c.mane, c.light, 0.65)], { p: [-0.02, 0.02, -0.02], r: [0, 0, a - PI / 2] });
  // horns with one branch, ears
  for (const [dx, dz, k] of [[0.1, -0.05, 0.9], [-0.02, 0.12, 1]]) {
    g.add(part(sweep([[dx, 0.28, dz], [dx - 0.16, 0.52, dz + 0.02], [dx - 0.42, 0.66, dz + 0.02], [dx - 0.68, 0.86 * k, dz]], { rx: (t) => lerp(0.062, 0.018, t), radial: 7, tubular: 14 }), c.light, K));
    g.add(part(sweep([[dx - 0.3, 0.61, dz + 0.02], [dx - 0.34, 0.78, dz + 0.03], [dx - 0.28, 0.92, dz + 0.02]], { rx: (t) => lerp(0.04, 0.014, t), radial: 6, tubular: 6 }), c.light, K));
  }
  add(petal(0.3, 0.16, { th: 0.05, bend: 0.3 }), [c.dark, c.main], { p: [-0.12, 0.16, 0.2], r: [0, 0, 2.2] });
  // skull, muzzle, jaw
  add(sph(0.33, 18, 12), c.main, { p: [0.06, 0.03, 0], s: [1.12, 0.98, 0.78] });
  add(rbox(0.54, 0.23, 0.36, 0.1, 3), c.main, { p: [0.42, 0.06, 0.02], r: [0, 0, 0.06] });
  add(rbox(0.46, 0.13, 0.3, 0.06, 3), c.main, { p: [0.33, -0.25, 0.0], r: [0, 0, -0.42] });
  add(petal(0.44, 0.16, { th: 0.05, bend: 0.35, fat: 1.2 }), c.tongue, { p: [0.2, -0.13, 0.08], r: [0, 0, -PI / 2 - 0.12] });
  add(sph(0.12, 12, 9), c.light, { p: [0.66, 0.15, 0.06], s: [1, 0.95, 1] });
  add(sph(0.035, 8, 6), c.dark, { p: [0.72, 0.16, 0.16] });
  add(torus(0.075, 0.03, 7, 16, PI * 1.5), c.light, { p: [0.62, 0.0, 0.18], r: [0, 0, -0.6] });
  add(sph(0.11, 12, 8), c.light, { p: [0.1, -0.14, 0.2], s: [1.1, 0.9, 0.6] });
  for (const [x, y, a, l] of [[0.6, -0.04, PI, 0.13], [0.47, -0.045, PI, 0.1], [0.34, -0.05, PI, 0.09], [0.5, -0.27, 0, 0.11], [0.36, -0.22, 0, 0.09]]) add(cone(0.032, l, 7), c.white, { p: [x, y + (a ? -l / 2 + 0.02 : l / 2), 0.13], r: [0, 0, a] });
  // eye under a flaming brow
  add(sph(0.095, 14, 10), c.white, { p: [0.2, 0.17, 0.2], s: [1.05, 1, 0.7] });
  add(sph(0.052, 10, 8), c.eye, { p: [0.225, 0.165, 0.255], s: [1, 1, 0.6] });
  add(sph(0.016, 6, 5), c.white, { p: [0.245, 0.19, 0.285] });
  add(petal(0.36, 0.14, { th: 0.07, bend: -0.45, fat: 0.7 }), [c.mane, c.light], { p: [0.32, 0.2, 0.17], r: [0, 0, 1.15] });
  // beard and whiskers
  for (const [x, a, l] of [[0.44, 3.4, 0.3], [0.32, 3.75, 0.36], [0.2, 4.1, 0.4]]) add(petal(l, 0.12, { th: 0.05, bend: -0.3 }), [c.mane, mix(c.mane, c.light, 0.6)], { p: [x, -0.3, 0.02], r: [0, 0, a - 0.2] });
  for (const pts of [[[0.62, 0.08, 0.18], [0.9, 0.16, 0.2], [1.05, 0.42, 0.18], [0.92, 0.66, 0.14], [1.06, 0.82, 0.12]], [[0.6, 0.02, 0.2], [0.86, -0.08, 0.22], [1.08, -0.02, 0.2], [1.22, -0.2, 0.16]]]) g.add(part(sweep(pts, { rx: (t) => lerp(0.032, 0.01, t), radial: 6, tubular: 18 }), c.light, K));
  return g;
}

// A dragon in relief along `spine` [[x, y, z], ...] from tail to neck; r = body radius at
// its thickest. back = +1: the crest runs on the left of travel. legs: [[t, side, dir], ...]:
// where on the body, which side, and the angle its foreleg points. head: { rz, flip, s }.
function dragon(spine, r, c, { back = 1, legs = [], head = {}, scale = 0.62 } = {}) {
  const g = group([], null, 'dragon'), K = c.kind, flat = 0.75;
  const rad = (t) => r * Math.min(lerp(0.16, 1, Math.pow(Math.min(1, t * 2.4), 0.8)), lerp(1.45, 0.78, clamp((t - 0.55) / 0.45)));
  const seg = Math.round(spine.length * 9);
  const body = relief(spine, rad, { flat, seg, radial: 12, color: (t, k, i) => { const b = k * back; return b < -0.5 ? (i % 3 === 0 ? c.dark : c.belly) : mix(c.dark, c.main, clamp(0.35 + b * 0.5)); } });
  const curve = body.userData.curve;
  g.add(part(body, null, K));
  shingles(g, K, curve, rad, { from: 0.06, to: 0.985, size: r * scale, flat, back, color: (t, a) => [mix(c.dark, c.main, 0.45), mix(c.light, c.main, a > 1.4 ? 0.1 : 0.4)] });
  const frame = (t) => { const p = curve.getPointAt(t), d = curve.getTangentAt(t); return { p, h: Math.atan2(d.y, d.x) }; };
  // crest of flames down the back
  const n = Math.round(curve.getLength() / (r * 0.95));
  for (let i = 1; i < n; i++) {
    const t = i / n, { p, h } = frame(t), rr = rad(t), l = rr * (i % 2 ? 1.5 : 1.15), geo = petal(l, rr * 0.95, { th: rr * 0.2, bend: back * 0.5, fat: 0.7, nu: 5 });
    g.add(part(paintFn(geo, byU(geo, [c.fin, mix(c.fin, c.light, 0.7)])), null, K, { p: [p.x - Math.sin(h) * back * rr * 0.72, p.y + Math.cos(h) * back * rr * 0.72, p.z], r: [0, 0, h - PI / 2 + back * (PI / 2 + 0.25)] }));
  }
  // tail: a burst of flame
  const T0 = frame(0.01);
  for (const [a, l] of [[0, 3.4], [0.5, 2.7], [-0.5, 2.7], [1.0, 1.9], [-1.0, 1.9]]) { const geo = petal(l * r, r * 0.95, { th: r * 0.2, bend: a * 0.4 }); g.add(part(paintFn(geo, byU(geo, [c.fin, c.light])), null, K, { p: [T0.p.x, T0.p.y, T0.p.z + r * 0.05], r: [0, 0, T0.h + PI / 2 + a] })); }
  // legs: a scaled thigh, a bent shin, a claw of four talons and a wisp of flame at the elbow
  for (const [t, side, dir, k = 1] of legs) {
    const { p, h } = frame(t), rr = rad(t), x = p.x - Math.sin(h) * side * rr * 0.5, y = p.y + Math.cos(h) * side * rr * 0.5, z = p.z + r * 0.35, L = r * 2.0 * k;
    const h1 = h + side * 1.25, kx = x + Math.cos(h1) * L * 0.8, ky = y + Math.sin(h1) * L * 0.8, fx = kx + Math.cos(dir) * L * 0.8, fy = ky + Math.sin(dir) * L * 0.8;
    g.add(part(relief([[x, y, z], [(x + kx) / 2, (y + ky) / 2, z + r * 0.16], [kx, ky, z], [(kx + fx) / 2, (ky + fy) / 2, z], [fx, fy, z]], (u) => r * lerp(0.62, 0.27, Math.min(1, u * 1.25)) * k, { flat: 0.8, seg: 14, radial: 8, color: (u, q) => mix(c.dark, c.main, clamp(0.6 + q * 0.4)) }), null, K));
    for (const a of [2.5, 3.0, 3.5]) { const geo = petal(r * 1.35 * k, r * 0.42, { th: r * 0.12, bend: 0.3 }); g.add(part(paintFn(geo, byU(geo, [c.mane, c.light])), null, K, { p: [kx, ky, z - r * 0.05], r: [0, 0, dir + a - PI / 2 - 0.0] })); }
    g.add(part(sph(r * 0.36 * k, 10, 7), c.main, K, { p: [fx, fy, z], s: [1, 1, 0.8] }));
    for (const a of [-0.95, -0.35, 0.25, 0.9, 2.6]) {
      const ex = fx + Math.cos(dir + a) * r * 0.85 * k, ey = fy + Math.sin(dir + a) * r * 0.85 * k;
      g.add(part(sweep([[fx, fy, z], [lerp(fx, ex, 0.55), lerp(fy, ey, 0.55), z + r * 0.28], [ex, ey, z + r * 0.02]], { rx: (u) => r * lerp(0.17, 0.09, u) * k, radial: 6, tubular: 6 }), c.main, K));
      g.add(part(cone(r * 0.1 * k, r * 0.42 * k, 7), c.white, K, { p: [ex + Math.cos(dir + a) * r * 0.14, ey + Math.sin(dir + a) * r * 0.14, z - r * 0.02], r: [0, 0, dir + a - PI / 2] }));
    }
  }
  const N = frame(1), hs = (head.s || 3.1) * r;
  g.add(group([place(dragonHead(c), { s: [hs, hs * (head.flip ? -1 : 1), hs] })], { p: [N.p.x, N.p.y, N.p.z + r * 0.35], r: [0, 0, head.rz ?? N.h] }));
  return g;
}

// A phoenix in relief facing +X, about 2.4 wide and 2.6 tall for s = 1, the origin in its
// breast. tails: the long plumes, each a list of points from the rump outward.
function phoenix(c, { tails = null } = {}) {
  const g = group([], null, 'phoenix'), K = c.kind;
  const feather = (l, w, col, t, o = {}) => { const geo = petal(l, w, { th: w * 0.24, fat: 1.05, ...o }); g.add(part(paintFn(geo, byU(geo, col)), null, K, t)); };
  // long tail plumes: a rib, barbs along both sides, an "eye" at the end
  const plumes = tails || [
    [[-0.4, -0.12], [-0.85, -0.5], [-0.8, -1.05], [-1.2, -1.5], [-1.1, -2.0]], [[-0.36, -0.18], [-0.6, -0.65], [-0.35, -1.15], [-0.6, -1.7], [-0.35, -2.1]],
    [[-0.3, -0.2], [-0.25, -0.7], [0.1, -1.1], [0.0, -1.55], [0.35, -1.85]], [[-0.42, -0.05], [-1.1, -0.3], [-1.35, -0.8], [-1.75, -1.1]],
  ];
  plumes.forEach((pts, pi) => {
    const col = [c.enamel, c.enamel2, c.enamel, c.enamel2][pi % 4], P3 = pts.map(([x, y]) => [x, y, -0.02 - pi * 0.015]);
    const rib = relief(P3, (t) => lerp(0.06, 0.026, t), { flat: 0.9, seg: 26, radial: 6, color: c.main }), cv = rib.userData.curve;
    g.add(part(rib, null, K));
    const n = Math.round(cv.getLength() / 0.085);
    for (let i = 1; i < n; i++) { const t = i / n, p = cv.getPointAt(t), d = cv.getTangentAt(t), h = Math.atan2(d.y, d.x), k = Math.sin(PI * clamp(t * 0.8 + 0.18)); for (const s of [-1, 1]) feather(0.2 * k + 0.05, 0.07, [c.main, i % 3 ? c.light : mix(c.light, col, 0.7)], { p: [p.x, p.y, p.z - 0.01], r: [0, 0, h - PI / 2 + s * 0.75] }, { nu: 4, nv: 2, bend: -s * 0.3 }); }
    const e = cv.getPointAt(1), d = cv.getTangentAt(1), h = Math.atan2(d.y, d.x), at = (k) => [e.x + Math.cos(h) * k, e.y + Math.sin(h) * k];
    for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) feather(0.34 - Math.abs(a) * 0.08, 0.13, [c.main, c.light], { p: [...at(-0.04), e.z], r: [0, 0, h - PI / 2 + a] });
    for (const [rr, cc, z] of [[0.12, c.dark, 0.02], [0.1, col, 0.035], [0.058, c.light, 0.055], [0.03, c.enamel2 === col ? c.enamel : c.enamel2, 0.075]]) g.add(part(sph(rr, 14, 8), cc, K, { p: [...at(0.1), e.z + z], r: [0, 0, h], s: [1.25, 0.9, 0.35] }));
  });
  // far wing, behind the body
  for (let i = 0; i < 7; i++) feather(lerp(1.0, 0.72, i / 6), 0.17, [mix(c.dark, c.main, 0.4), c.main], { p: [0.08, 0.14, -0.06], r: [0, 0, lerp(-0.1, -1.15, i / 6)] });
  // near wing raised: three rows of feathers
  const sh = [-0.06, 0.12];
  for (let i = 0; i < 10; i++) { const u = i / 9; feather(lerp(1.42, 0.8, u), 0.2, (a, b) => mix(mix(c.dark, c.main, clamp(a * 1.6)), Math.abs(b) < 0.2 ? c.light : c.main, 0.6), { p: [sh[0], sh[1], 0.05 + i * 0.006], r: [0, 0, lerp(0.05, 1.62, u)] }, { bend: 0.12 }); }
  for (let i = 0; i < 9; i++) { const u = i / 8; feather(lerp(0.92, 0.56, u), 0.17, [c.dark, i % 2 ? c.enamel : c.enamel2], { p: [sh[0], sh[1], 0.12 + i * 0.006], r: [0, 0, lerp(0.02, 1.55, u)] }); }
  for (let i = 0; i < 8; i++) { const u = i / 7; feather(lerp(0.55, 0.36, u), 0.16, [c.main, c.light], { p: [sh[0], sh[1], 0.18 + i * 0.006], r: [0, 0, lerp(-0.02, 1.5, u)] }); }
  // body and neck under small feathers
  const spine = [[-0.5, -0.16, 0.06], [-0.24, -0.1, 0.08], [0.06, 0.0, 0.08], [0.32, 0.16, 0.08], [0.42, 0.42, 0.08], [0.4, 0.66, 0.08], [0.5, 0.86, 0.08]];
  const rad = (t) => lerp(0.13, 0.3, Math.sin(PI * clamp(t * 1.55)) ** 0.8) * (t > 0.5 ? lerp(1, 0.75, (t - 0.5) * 2) : 1);
  const body = relief(spine, rad, { flat: 0.8, seg: 30, radial: 10, color: (t, k) => mix(c.main, c.belly, clamp(0.5 - k * 0.7)) });
  g.add(part(body, null, K));
  shingles(g, K, body.userData.curve, rad, { from: 0.08, to: 0.94, size: 0.125, flat: 0.8, back: 1, angles: [0.7, 1.2, 1.7, 2.2], color: (t) => [c.dark, t > 0.62 ? mix(c.light, c.enamel, 0.55) : c.light] });
  // head: beak, eye, wattle, three crest plumes
  g.add(part(sph(0.15, 14, 10), c.main, K, { p: [0.54, 0.93, 0.1], s: [1.1, 1, 0.8] }));
  feather(0.3, 0.13, [c.light, c.belly], { p: [0.62, 0.95, 0.12], r: [0, 0, -PI / 2 - 0.18] }, { th: 0.06, fat: 0.55, bend: 0.25 });
  g.add(part(sph(0.036, 9, 7), c.white, K, { p: [0.59, 0.975, 0.205] }), part(sph(0.021, 8, 6), c.eye, K, { p: [0.6, 0.975, 0.23] }));
  feather(0.17, 0.09, [c.enamel2, c.enamel2], { p: [0.56, 0.84, 0.13], r: [0, 0, PI + 0.2] });
  for (const [x, y, a] of [[0.44, 1.34, 0.4], [0.28, 1.3, 0.8], [0.18, 1.16, 1.25]]) { g.add(part(sweep([[0.5, 1.02, 0.08], [lerp(0.48, x, 0.5), 1.16, 0.08], [x, y, 0.08]], { rx: 0.014, radial: 5, tubular: 7 }), c.main, K)); feather(0.2, 0.13, [c.enamel2, c.light], { p: [x, y - 0.03, 0.08], r: [0, 0, a - 0.2] }, { fat: 1.25 }); }
  return g;
}

// A carved cloud, w wide: a heap of curls on a wisp, facing +Z.
function cloud(w, c, flip = 1) {
  const g = group([], { s: [w * flip, w, w] }, 'cloud'), K = c.kind;
  const curl = (x, y, r, dir, z) => { const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = -PI / 2 - dir * t * 1.75 * TAU, q = lerp(r, r * 0.16, t); pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q + (r - q) * 0.1, z]); } g.add(part(sph(r * 0.98, 12, 6), c.dark, K, { p: [x, y, z - r * 0.12], s: [1, 1, 0.22] }), part(relief(pts, (t) => r * lerp(0.2, 0.1, t), { seg: 24, radial: 4, flat: 1, color: c.light }), null, K)); };
  curl(-0.22, 0.02, 0.17, 1, 0.02); curl(0.02, 0.13, 0.21, -1, 0.04); curl(0.25, 0.0, 0.15, -1, 0.02);
  for (const [y, x0, x1, k] of [[-0.13, -0.52, 0.42, 0.034], [-0.2, -0.3, 0.6, 0.026]]) g.add(part(relief([[x0, y - 0.02, 0], [(x0 + x1) / 2, y + 0.02, 0], [x1, y - 0.03, 0]], (t) => k * Math.sin(PI * clamp(t * 0.9 + 0.05)) + 0.006, { seg: 14, radial: 5, flat: 1, color: c.main }), null, K));
  return g;
}

// The pearl between them, wreathed in fire.
function flamingPearl(r, c, lit) {
  const g = group([], null, 'pearl');
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, geo = petal(r * (i % 2 ? 1.5 : 2.0), r * 0.75, { th: r * 0.2, bend: 0.45 }); g.add(part(paintFn(geo, byU(geo, [c.fin, c.light])), null, lit ? 'glow' : c.kind, { p: [Math.sin(-a) * r * 0.7, Math.cos(-a) * r * 0.7, 0], r: [0, 0, a] })); }
  g.add(part(lit ? lit(sph(r, 20, 14)) : sph(r, 20, 14), lit ? null : c.light, lit ? 'glow' : c.kind, { p: [0, 0, r * 0.2], s: [1, 1, 0.55] }));
  g.add(part(torus(r * 1.02, r * 0.1, 6, 26), c.main, c.kind, { p: [0, 0, r * 0.12] }));
  return g;
}

// Rows of rolling waves along the foot of a panel, facing +Z, base on y = 0.
function surf(w, r, rows, cols) {
  const g = group([], null, 'surf'), n = Math.round(w / (r * 2));
  for (let k = rows - 1; k >= 0; k--) for (let i = 0; i < n + (k % 2 ? -1 : 0); i++) {
    const x = (i - (n - 1 - (k % 2 ? 1 : 0)) / 2) * r * 2, y = k * r * 0.78;
    [1, 0.72, 0.44].forEach((q, j) => { const o = Array.from({ length: 13 }, (_, m) => [Math.cos((m / 12) * PI) * r * q, Math.sin((m / 12) * PI) * r * q]); g.add(part(plate([...o, [-r * q, -r * 0.3], [r * q, -r * 0.3]], 0.03, 0), cols[j], 'gloss', { p: [x, y, (rows - k) * 0.022 + j * 0.012] })); });
  }
  return g;
}

// The 囍 of a paper-cut, w x h in the XY plane: rounded bars, back on z = 0.
function doubleJoy(w, h, color, kind) {
  const g = group([], null, 'double-joy'), ux = w / 10, uy = h / 11, t = 0.62, d = 0.022;
  const bar = (x0, y0, x1, y1) => g.add(part(rbox((x1 - x0) * ux, (y1 - y0) * uy, d, 0.007, 1), color, kind, { p: [((x0 + x1) / 2) * ux, ((y0 + y1) / 2 - 5.5) * uy, d / 2] }));
  const ring = (x0, y0, x1, y1) => { bar(x0, y0, x1, y0 + t); bar(x0, y1 - t, x1, y1); bar(x0, y0, x0 + t, y1); bar(x1 - t, y0, x1, y1); };
  bar(-5, 8.35, 5, 8.97); bar(-5, 4.15, 5, 4.77); // the two long strokes the pair shares
  for (const x of [-2.5, 2.5]) { bar(x - 0.32, 8.4, x + 0.32, 11); bar(x - 1.75, 9.7, x + 1.75, 10.3); ring(x - 1.6, 5.95, x + 1.6, 7.95); bar(x - 1.4, 4.6, x - 0.75, 5.75); bar(x + 0.75, 4.6, x + 1.4, 5.75); ring(x - 1.75, 0, x + 1.75, 3.6); }
  return g;
}

// 普通: a red cloth with a gilt 囍 pinned to it, hung from a rod.
function wallCloth() {
  const g = group([], null, 'wall-0'), w = 1.62, h = 1.42, top = h / 2;
  const geo = new THREE.PlaneGeometry(w, h, 90, 16), pos = geo.attributes.position, c = new THREE.Color(), a = new THREE.Color(0xd8262a), b = new THREE.Color(0x7a0f1c);
  const wave = (x, v) => Math.sin(x * 21 + Math.sin(v * 3) * 0.3) * 0.5 + Math.sin(x * 9 + 1) * 0.5;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), v = 0.5 - pos.getY(i) / h; pos.setXYZ(i, x * (1 - 0.03 * Math.sin(v * PI * 0.8)), pos.getY(i) + Math.cos(x * 12) * 0.004 * v, 0.05 + wave(x, v) * 0.022 * (0.4 + v * 0.9)); }
  geo.computeVertexNormals(); geo.deleteAttribute('uv');
  g.add(part(paintFn(geo, (x, y) => c.copy(b).lerp(a, clamp(0.62 + wave(x, 0.5 - y / h) * 0.5))), null, 'matte'));
  // gilt hem and fringe
  for (let i = 0; i < 54; i++) { const x = lerp(-w / 2 + 0.02, w / 2 - 0.02, i / 53) * 0.98; g.add(part(cyl(0.011, 0.015, 0.12, 5), i % 2 ? C.gold : darken(C.gold, 0.2), 'soft', { p: [x, -top - 0.05, 0.05 + wave(x, 1) * 0.028] })); }
  g.add(part(sweep(Array.from({ length: 30 }, (_, i) => { const x = lerp(-w / 2, w / 2, i / 29) * 0.985; return [x, -top + 0.01, 0.062 + wave(x, 1) * 0.028]; }), { rx: 0.02, ry: 0.008, radial: 6, tubular: 80 }), C.gold, 'soft'));
  // rod, rings, cords to one nail
  g.add(part(cyl(0.026, 0.026, w + 0.24, 12), C.woodDark, 'soft', { p: [0, top + 0.05, 0.06], r: [0, 0, PI / 2] }));
  for (const s of [-1, 1]) g.add(part(sph(0.045, 10, 8), C.gold, 'soft', { p: [s * (w / 2 + 0.14), top + 0.05, 0.06] }), part(sweep([[s * (w / 2 + 0.04), top + 0.07, 0.06], [s * 0.05, top + 0.31, 0.03]], { rx: 0.008, radial: 5, tubular: 3 }), 0xd8b26a, 'matte'));
  for (let i = 0; i < 9; i++) g.add(part(torus(0.036, 0.009, 6, 14), C.gold, 'soft', { p: [lerp(-w / 2 + 0.06, w / 2 - 0.06, i / 8), top + 0.034, 0.06], r: [0, PI / 2, 0] }));
  g.add(part(cyl(0.022, 0.022, 0.05, 10), C.gold, 'soft', { p: [0, top + 0.31, 0.025], r: [PI / 2, 0, 0] }));
  g.add(place(doubleJoy(0.86, 0.9, C.gold, 'soft'), { p: [0, -0.02, 0.1] }));
  return bake(g);
}

// How the dragon coils on both carvings: tail low, a loop, the neck arching toward the
// pearl. kx, ky fit it to the panel.
const COIL = [[-1.34, -0.3], [-1.12, -0.6], [-0.7, -0.66], [-0.4, -0.42], [-0.56, -0.1], [-0.96, -0.02], [-1.26, 0.2], [-1.26, 0.52], [-1.02, 0.7], [-0.76, 0.66]];
const coiled = (kx, ky, dx = 0, dy = 0) => COIL.map(([x, y], i) => [x * kx + dx, y * ky + dy, 0.1 + (i > 6 ? 0.04 : 0)]);
const LEGS = [ // [where, side, direction, size]
  [0.17, -1, -1.9, 0.8], [0.43, -1, -0.35, 0.95], [0.7, -1, -0.5, 0.85], [0.86, -1, -0.75, 1]];

// 升级: dragon and phoenix carved in camphor wood, in a rosewood frame.
function wallCarved() {
  const g = group([], null, 'wall-1'), w = 2.5, h = 1.62, c = WOODCARVING, md = 0x7c3c20;
  g.add(part(rbox(w - 0.06, h - 0.06, 0.05, 0.01, 1), 0x3d1a10, 'soft', { p: [0, 0, 0.025] }));
  g.add(frameBars(w, h, 0.13, 0.15, md, 'soft'), frameBars(w - 0.24, h - 0.24, 0.028, 0.1, c.main, 'soft'), frameBars(w - 0.02, h - 0.02, 0.022, 0.162, c.fin, 'soft'));
  // fretwork corners
  const fret = (sx, sy) => { const f = group([], { p: [sx * (w / 2 - 0.145), sy * (h / 2 - 0.145), 0.05], s: [-sx, -sy, 1] }); for (const [x0, y0, x1, y1] of [[0, 0.11, 0.3, 0.11], [0.11, 0, 0.11, 0.3], [0.3, 0, 0.3, 0.11], [0, 0.3, 0.11, 0.3], [0.2, 0.11, 0.2, 0.2], [0.11, 0.2, 0.2, 0.2]]) f.add(part(box(Math.max(0.022, x1 - x0 + 0.022), Math.max(0.022, y1 - y0 + 0.022), 0.04), c.fin, 'soft', { p: [(x0 + x1) / 2, (y0 + y1) / 2, 0] })); return f; };
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.add(fret(sx, sy));
  g.add(dragon(coiled(0.76, 0.76, 0.0, -0.02), 0.08, c, { back: 1, legs: LEGS.slice(1), head: { s: 3.3, rz: -0.2 }, scale: 0.72 }));
  g.add(place(phoenix(c, { tails: [[[-0.4, -0.12], [-0.8, -0.4], [-0.85, -0.85], [-0.45, -1.15], [0.0, -1.12]], [[-0.36, -0.18], [-0.5, -0.5], [-0.25, -0.8], [0.25, -0.78], [0.6, -0.55]], [[-0.42, -0.02], [-0.95, -0.12], [-1.12, -0.5], [-1.02, -0.95]]] }), { p: [0.54, 0.04, 0.08], s: [-0.42, 0.42, 0.42] }));
  g.add(place(flamingPearl(0.075, c), { p: [-0.02, 0.36, 0.1] }));
  for (const [x, y, k, f] of [[0.12, -0.52, 0.36, 1], [0.03, -0.02, 0.3, -1]]) g.add(place(cloud(k, c, f), { p: [x, y, 0.07] }));
  return bake(fitted(g, 1.12));
}

// 满星: the great wall. Red lacquer and gold leaf, a gold dragon and phoenix around a
// burning pearl, waves at their feet, a palace lamp on each side.
function wallGold() {
  const g = group([], null, 'wall-2'), w = 3.0, h = 2.1, c = GOLDCARVING, gold = 0xffb93a, K = 'metal';
  // field: lacquer glowing around the pearl, rays and flecks of gold leaf
  const field = picture('lacquer', 1024, 720, (x, W, H) => {
    const cx = W / 2, cy = H * 0.36, R = rng(77), bg = x.createRadialGradient(cx, cy, 20, cx, cy, W * 0.62);
    bg.addColorStop(0, '#ff6a2e'); bg.addColorStop(0.18, '#e2331f'); bg.addColorStop(0.55, '#b0161a'); bg.addColorStop(1, '#6a0a14'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, d = i % 2 ? 0.018 : 0.034, g1 = x.createRadialGradient(cx, cy, 70, cx, cy, W * 0.6); g1.addColorStop(0, 'rgba(255,206,96,0.62)'); g1.addColorStop(1, 'rgba(255,190,70,0.04)'); x.fillStyle = g1; x.beginPath(); x.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60); x.lineTo(cx + Math.cos(a - d) * W, cy + Math.sin(a - d) * W); x.lineTo(cx + Math.cos(a + d) * W, cy + Math.sin(a + d) * W); x.fill(); }
    for (let i = 0; i < 420; i++) { const a = R() * TAU, d = Math.pow(R(), 0.6) * W * 0.6, s = 1 + R() * 4.5; x.save(); x.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d); x.rotate(R() * 3); x.fillStyle = `rgba(255,${200 + Math.floor(R() * 40)},110,${0.25 + R() * 0.6})`; x.fillRect(-s, -s * 0.7, s * 2, s * 1.4); x.restore(); }
  });
  g.add(sheet(field, w, h, 'glow', { p: [0, 0, 0.03] }));
  g.add(part(rbox(w + 0.3, h + 0.3, 0.06, 0.02, 1), P.rosewoodDark, 'soft', { p: [0, 0, -0.005 + 0.0] }));
  g.children[g.children.length - 1].position.z = -0.002; g.children[g.children.length - 1].scale.z = 1; // its face lies just behind the picture
  g.add(frameBars(w + 0.3, h + 0.3, 0.17, 0.14, P.lacquerDeep, 'gloss'), frameBars(w + 0.03, h + 0.03, 0.045, 0.16, gold, K), frameBars(w + 0.33, h + 0.33, 0.04, 0.17, gold, K));
  for (let i = 0; i < 46; i++) { const u = i / 46, per = 2 * (w + 0.15 + h + 0.15), d = u * per, W2 = w + 0.15, H2 = h + 0.15; const q = d < W2 ? [d - W2 / 2, H2 / 2] : d < W2 + H2 ? [W2 / 2, H2 / 2 - (d - W2)] : d < 2 * W2 + H2 ? [W2 / 2 - (d - W2 - H2), -H2 / 2] : [-W2 / 2, -H2 / 2 + (d - 2 * W2 - H2)]; g.add(part(sph(0.026, 7, 5), i % 2 ? gold : 0xffe7a6, K, { p: [q[0], q[1], 0.145], s: [1, 1, 0.6] })); }
  // crest: gilt clouds rising to a jewel
  const crest = [[-1.0, 0], [-0.92, 0.09], [-0.7, 0.1], [-0.6, 0.19], [-0.36, 0.2], [-0.24, 0.31], [0, 0.4], [0.24, 0.31], [0.36, 0.2], [0.6, 0.19], [0.7, 0.1], [0.92, 0.09], [1.0, 0]].reverse(), ty = h / 2 + 0.13;
  g.add(part(plate(crest, 0.13, 0.03), gold, K, { p: [0, ty, 0.01] }), part(plate(crest.map(([x, y]) => [x * 0.9, y * 0.82 + 0.01]), 0.14, 0.02), P.lacquer, 'gloss', { p: [0, ty, 0.018] }));
  for (const s of [-1, 1]) g.add(place(cloud(0.42, c, s), { p: [s * 0.52, ty + 0.1, 0.17] }));
  g.add(part(sph(0.1, 16, 10), 0xff3a2a, 'gloss', { p: [0, ty + 0.17, 0.16], s: [1, 1, 0.6] }), part(torus(0.11, 0.022, 7, 26), gold, K, { p: [0, ty + 0.17, 0.165] }));
  for (const sx of [-1, 1]) { g.add(place(scroll(0.42, gold, K), { p: [sx * (w / 2 + 0.02), ty + 0.02, 0.1] })); for (const y of [-1]) g.add(place(scroll(0.42, gold, K), { p: [sx * (w / 2 + 0.02), y * (h / 2 + 0.14), 0.1], r: [0, 0, PI] })); }

  // the two of them
  g.add(dragon(coiled(1, 1, 0.02, 0.04), 0.112, c, { back: 1, legs: LEGS, head: { s: 3.35, rz: -0.22 }, scale: 0.6 }));
  g.add(place(phoenix(c, { tails: [
    [[-0.4, -0.12], [-0.86, -0.5], [-0.78, -1.0], [-1.02, -1.4], [-0.86, -1.66]], [[-0.36, -0.18], [-0.56, -0.65], [-0.34, -1.1], [-0.52, -1.5], [-0.26, -1.72]],
    [[-0.3, -0.2], [-0.22, -0.65], [0.1, -1.0], [0.02, -1.38], [0.36, -1.6]], [[-0.42, -0.05], [-0.96, -0.2], [-1.12, -0.62], [-1.08, -0.98]],
  ] }), { p: [0.76, 0.14, 0.12], s: [-0.58, 0.58, 0.58] }));
  g.add(place(flamingPearl(0.12, { ...c, fin: 0xff8a1e, light: 0xfff0a8 }, (geo) => paintFn(geo, (x, y, z) => mix(0xffc24a, 0xffffff, clamp(z / 0.12)))), { p: [0, 0.32, 0.16] }));
  for (const [x, y, k, f] of [[0.1, -0.42, 0.46, 1], [0.0, 0.84, 0.42, -1], [1.26, 0.84, 0.3, -1]]) g.add(place(cloud(k, c, f), { p: [x, y, 0.07] }));
  g.add(place(surf(w - 0.02, 0.125, 2, [gold, 0x1c8f86, 0xffe7a6]), { p: [0, -h / 2 + 0.05, 0.04] }));

  // side lamps on gilt arms
  const lamps = [];
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.36), l = group([], { p: [x, 0.28, 0.3] });
    g.add(part(rbox(0.13, 0.42, 0.05, 0.02, 2), gold, K, { p: [s * (w / 2 + 0.1), 0.42, 0.17] }));
    g.add(part(sweep([[s * (w / 2 + 0.1), 0.34, 0.2], [s * (w / 2 + 0.16), 0.5, 0.26], [s * (w / 2 + 0.3), 0.72, 0.3], [x, 0.66, 0.3], [x + s * 0.01, 0.58, 0.3]], { rx: (t) => lerp(0.032, 0.02, t), radial: 8, tubular: 20 }), gold, K));
    l.add(part(facet(lathe([[0.2, 0.17], [0.19, 0.195], [0.08, 0.27], [0.03, 0.3], [0, 0.3]], 6)), P.lacquer, 'gloss'), part(facet(lathe([[0, 0.165], [0.2, 0.17]].reverse(), 6)), P.lacquerDeep, K));
    l.add(part(facet(lathe([[0.11, -0.19], [0.145, 0.17]], 6)), 0xffe2a0, 'glow'));
    l.add(part(paintGrad(facet(lathe([[0.112, -0.19], [0.147, 0.17]], 6)), 0xffb04a, 0xfff6d4, 'y'), null, 'glow'));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; l.add(part(sweep([[Math.sin(a) * 0.112, -0.19, Math.cos(a) * 0.112], [Math.sin(a) * 0.148, 0.17, Math.cos(a) * 0.148]], { rx: 0.011, radial: 5, tubular: 2 }), P.rosewood, K), part(sph(0.02, 7, 5), gold, K, { p: [Math.sin(a) * 0.2, 0.18, Math.cos(a) * 0.2] }), place(tassel(0.2, { r: 0.018 }), { p: [Math.sin(a) * 0.2, 0.17, Math.cos(a) * 0.2] })); }
    l.add(part(facet(lathe([[0, -0.26], [0.06, -0.25], [0.13, -0.2], [0.13, -0.185], [0, -0.185]], 6)), gold, K), place(tassel(0.36, { r: 0.04, bead: P.jade }), { p: [0, -0.25, 0] }));
    g.add(l); lamps.push([x, 0.28, 0.36]);
  }
  g.add(halos(lamps, 0xffc470, 1.25, 0.75), halos([[0, 0.32, 0.34]], 0xffd27a, 1.0, 0.7));
  g.add(halos([[-1.2, 0.74, 0.42], [0.95, 0.72, 0.4], [-0.44, -0.3, 0.4], [1.2, -0.6, 0.36], [-1.05, -0.5, 0.36], [0, ty + 0.2, 0.3]], 0xfff4cc, 0.3, 0.95, starPicture()));
  for (const s of [-1, 1]) g.add(wash(0xffb35a, 2.4, 3.2, 0.7, [s * (w / 2 + 0.36), 0.25, -0.004]));
  g.add(wash(0xff8a3a, 5.6, 4.4, 0.5, [0, 0.1, -0.006]));
  g.add(lamp(0xffd08a, 5, 5, [0, 0.45, 1.5]));
  // everything sits in front of the wall it hangs on
  g.children.forEach((o) => { if (!o.isMesh || !o.userData.noBounds) o.position.z += 0.03; else o.position.z += 0.02; });
  return bake(g);
}

export const DECOR = {
  'daichow-3': { name: '海鲜', kind: 'floor', versions: [
    { name: '活鱼塑料盆', build: seafoodTubs }, { name: '玻璃海鲜缸', build: seafoodTank }, { name: '三层海鲜墙', build: seafoodWall },
  ] },
  'daichow-6': { name: '桌椅', kind: 'floor', versions: [
    { name: '折叠桌红胶凳', build: tableFolding }, { name: '红布圆桌', build: tableRound }, { name: '雕花宴席桌', build: tableBanquet },
  ] },
  'daichow-9': { name: '大招牌', kind: 'wall', versions: [
    { name: '红布横幅', build: signBanner }, { name: '灯箱招牌', build: signBox }, { name: '两层霓虹大招牌', build: signNeon },
  ] },
  'restaurant-3': { name: '吊灯', kind: 'hanging', versions: [
    { name: '红纸灯笼', build: lampPaper }, { name: '八角宫灯', build: lampPalace }, { name: '水晶大吊灯', build: lampCrystal },
  ] },
  'restaurant-6': { name: '镇店之宝', kind: 'floor', versions: [
    { name: '红绸发财树', build: moneyTree }, { name: '青花金鱼缸', build: goldfishBowl }, { name: '九鱼屏风流水', build: nineFishScreen },
  ] },
  'restaurant-9': { name: '主墙', kind: 'wall', versions: [
    { name: '红布双喜', build: wallCloth }, { name: '龙凤木雕', build: wallCarved }, { name: '金漆龙凤墙', build: wallGold },
  ] },
};
