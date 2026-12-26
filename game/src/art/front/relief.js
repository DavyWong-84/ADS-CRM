// Shapes and surfaces for the decorations of the 大炒 and the 酒楼: petals and carved relief,
// plates and frames, painted pictures, glass, water and soft light.
import { THREE, lerp, clamp, part, group, place, rbox, torus, paintFn, mix } from './shape.js';
import { softMap } from './pack.js';

export const PI = Math.PI;

// Colours the shared palette does not have.
export const P = {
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
export function lit(geo, color, { lo = 0.5, hi = 1.12, dir = SUN } = {}) {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const n = geo.attributes.normal, base = new THREE.Color(), out = new THREE.Color();
  return paintFn(geo, (x, y, z, i) => {
    base.set(typeof color === 'function' ? color(x, y, z, i) : color);
    const k = 0.5 + 0.5 * (n.getX(i) * dir.x + n.getY(i) * dir.y + n.getZ(i) * dir.z);
    return out.copy(base).multiplyScalar(lerp(lo, hi, k));
  });
}
export const glowing = (geo, color, t, opts) => part(lit(geo, color, opts), null, 'glow', t);

// The same model part in either finish: lit by the scene, or carrying its own light.
export const skin = (kind) => (geo, color, t) => {
  if (kind === 'glow') return glowing(geo, color, t);
  if (typeof color === 'function') return part(paintFn(geo, color), null, kind, t);
  return part(geo, color, kind, t);
};

// A pointed leaf / feather / petal / flame lick: from the origin along +Y, `len` long and
// `w` wide, domed toward +Z by th. fat < 1 puts its widest place near the root, > 1 near
// the tip. bend curls it toward +X, lean lets the tip fall toward +Z. color: hex, or
// [root, tip], or fn(u, v) with u along and v across (-1..1). both: seen from behind too.
export function petal(len, w, { th = w * 0.22, bend = 0, lean = 0, fat = 0.75, nu = 5, nv = 2, both = false, round = 0.8 } = {}) {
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
export const byU = (geo, color) => {
  const uv = geo.userData.uv;
  if (Array.isArray(color)) { const [a, b] = color; return (x, y, z, i) => mix(a, b, uv[i * 2]); }
  if (typeof color === 'function') return (x, y, z, i) => color(uv[i * 2], uv[i * 2 + 1]);
  return color;
};

// A rounded relief tube along points [x, y, z?] in the XY plane: only its front is built.
// radius(t); flat = how far it stands out. color: hex or fn(t, c) with c = -1..1 across
// (+1 on the left of the direction of travel).
export function relief(points, radius, { flat = 0.6, seg = 40, radial = 8, color = 0xffffff } = {}) {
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
export function plate(outline, depth = 0.03, bevel = 0.008, holes = []) {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const b = bevel < 0.0035 ? 0 : Math.min(bevel, depth / 2 - 1e-4);
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, steps: 1 });
  g.translate(0, 0, b);
  g.deleteAttribute('uv');
  return g;
}
export function roundRect(w, h, r, n = 5) {
  const pts = [];
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) {
    const a = (a0 + i / n) * PI / 2;
    pts.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]);
  }
  return pts;
}

// A rectangular frame (picture frame) in the XY plane: four rounded bars, `t` thick.
export function frameBars(w, h, t, d, color, kind, z = 0) {
  const g = group([], { p: [0, 0, z] });
  for (const s of [-1, 1]) {
    g.add(part(rbox(w, t, d, Math.min(t, d) * 0.3, 1), color, kind, { p: [0, s * (h / 2 - t / 2), d / 2] }));
    g.add(part(rbox(t, h, d, Math.min(t, d) * 0.3, 1), color, kind, { p: [s * (w / 2 - t / 2), 0, d / 2] }));
  }
  return g;
}

// Points of a line with its corners rounded off by `r`.
export function rounded(points, r = 0.03, n = 4) {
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
export function picture(key, w, h, draw) {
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
export const hex = (c) => '#' + new THREE.Color(c).getHexString();

// A flat picture facing +Z. mode: 'lit' (paint on a board), 'glow' (its own light) or
// 'add' (light added to whatever is behind it).
export function sheet(map, w, h, mode, t, { opacity = 1, geo = null, order = 0 } = {}) {
  const mat = mode === 'lit' ? new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.75 })
    : new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, opacity, depthWrite: mode === 'glow', blending: mode === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending });
  const m = new THREE.Mesh(geo || new THREE.PlaneGeometry(w, h), mat);
  m.userData.noBake = true; m.userData.noOutline = true;
  if (mode === 'add') { m.renderOrder = 4; m.userData.wash = true; }
  if (order) m.renderOrder = order;
  m.receiveShadow = mode === 'lit';
  return place(m, t);
}

// The front of a glass tank: hardly there, two slanting reflections and a bright edge.
export const glassPicture = () => picture('glass', 256, 128, (x, w, h) => {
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
export function waterSheet(geo, t, color = 0x57d6cc, opacity = 0.6) {
  waterMat = waterMat || new Map();
  const key = color + ':' + opacity;
  if (!waterMat.has(key)) waterMat.set(key, new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.08, metalness: 0, depthWrite: false }));
  const m = new THREE.Mesh(geo, waterMat.get(key));
  m.userData.noBake = true; m.userData.noOutline = true; m.receiveShadow = true; m.renderOrder = 2;
  return place(m, t);
}

// Soft lights at many places: points = [[x, y, z], ...]; star: twinkles instead of round halos.
// pack() turns them into patches `size` wide, all in one mesh.
export function halos(points, color, size, opacity = 0.7, star = false) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color, opacity, transparent: true, blending: THREE.AdditiveBlending }));
  Object.assign(m.userData, { noBake: true, noOutline: true, worldSize: size, star });
  return m;
}

// A finished model at another size (the light and halos inside go along).
export function fitted(model, s) {
  model.scale.setScalar(s);
  return group([model], null, model.name);
}

// Light thrown on the wall behind a wall thing (a flat halo: a sprite would cut into the wall).
export const wash = (color, w, h, opacity, p) => {
  const m = sheet(softMap(), w, h, 'add', { p }, { opacity });
  m.material.color.set(color); m.renderOrder = 1;
  return m;
};

export function fit(mesh, maxW) {
  const w = mesh.geometry.parameters.width;
  if (w > maxW) mesh.scale.setScalar(maxW / w);
  return mesh;
}

// Rings on water: [x, z, radius] each, at height y.
export function ripples(rr, y, color = 0xeafffb) {
  const g = group([], { p: [0, y, 0] }, 'ripples');
  for (const [x, z, r] of rr) g.add(part(torus(r, 0.006, 4, 22), color, 'glow', { p: [x, 0, z], r: [PI / 2, 0, 0] }));
  return g;
}

// A curl of carved cloud: two spirals back to back on a foot, `s` wide, facing +Z.
export function scroll(s, color, kind = 'gloss', th = 0.05) {
  const g = group([], { s }, 'scroll');
  for (const k of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 18; i++) { const t = i / 18, a = -0.5 * PI + t * 2.6 * PI, r = lerp(0.24, 0.05, t); pts.push([k * (0.24 + Math.cos(a) * r), 0.02 + Math.sin(a) * r, 0]); }
    pts.unshift([0, -0.24, 0]);
    g.add(part(relief(pts, (t) => lerp(0.075, 0.04, t), { seg: 18, radial: 4, flat: th * 12 }), color, kind));
  }
  return g;
}
