// Art kit: every model in the game is built from these helpers.
//
// Pipeline in one paragraph: geometry helpers return plain BufferGeometry; part()
// paints a flat (or gradient) vertex colour onto it and wraps it in a Mesh that uses
// one of a handful of SHARED materials ("kinds"). Because colour lives in the
// vertices, bake() can merge a whole prop into one mesh per kind, so a finished dish
// or a whole stall costs only a few draw calls on a phone. Switching the rendering
// style (clay / toon) just swaps those few shared materials.
import THREE from '../three.js';

export { THREE };

/* ------------------------------------------------------------------ utils */

// Seeded random (mulberry32): models must look the same on every load.
export function rng(seed = 1) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const TAU = Math.PI * 2;
const v3 = (p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2]));

/* ---------------------------------------------------------------- palette */

// Named colours. Saturated and warm: this is a toy night market, not a photo.
export const C = {
  // structure
  steel: 0xcfd6da, steelDark: 0x8f9aa2, iron: 0x2d2b30, ironLight: 0x4a474e,
  wood: 0xb8763c, woodDark: 0x7c4a25, woodLight: 0xe2ab6b, bamboo: 0xd9b86a,
  ceramic: 0xfcf7ec, ceramicBlue: 0x2f78b7, enamelGreen: 0x2f9b7a, melamineOrange: 0xff9d3c,
  plasticRed: 0xe23b2e, plasticBlue: 0x2f6fd6, plasticYellow: 0xffc832, plasticGreen: 0x35b56a,
  lanternRed: 0xe5342b, gold: 0xf6b93b, cream: 0xfff1d6, paper: 0xfff8e8,
  charcoal: 0x2a2630, asphalt: 0x3a3742, concrete: 0x9a958f, tile: 0xd8cdb8,
  canvasRed: 0xd9432f, canvasWhite: 0xf7efe0, canvasBlue: 0x2c5f9e, canvasGreen: 0x2f8f6b,
  // food
  kwayteow: 0xf6ead0, kwayteowFried: 0xcf9150, yellowMee: 0xedb84a, meeFried: 0x6b3d1e,
  rice: 0xfbf7ea, prawn: 0xff8f6b, prawnDark: 0xf0563a, prawnRaw: 0xb9c3cf,
  sprout: 0xf8f3df, sproutTip: 0xf3d86b, chive: 0x3f9d4b, cabbage: 0xb9dc8a, leaf: 0x2f8a45,
  egg: 0xffd447, eggWhite: 0xfff9ea, eggShell: 0xf2c9a0, lapCheong: 0xb5392f,
  oyster: 0xc9c2ae, oysterDark: 0x8d8674, radishCake: 0xf4ecd6, radishCakeFried: 0xd9a65a,
  soy: 0x4a2a17, darkSoy: 0x2b160d, sambal: 0xc9301c, chili: 0xe22d1f, garlic: 0xf6edd8,
  pork: 0xe9a08a, lard: 0xf3d9a2, charSiu: 0xc2412c, chicken: 0xf5dfb8, cucumber: 0x8fcf73,
  curry: 0xe38a1e, kaya: 0x9a7a2c, toast: 0xd9a05a, coffee: 0x5a341c, milk: 0xfff6e2,
  // people
  skin: [0xffdcc0, 0xf5c7a1, 0xe0a983, 0xc48a62],
  hair: [0x26201f, 0x3d2c25, 0x6b4a2f, 0x9a9a9e, 0xe9e6e1],
  cloth: [0xf7f3ea, 0xe5483a, 0x2f6fd6, 0x35b56a, 0xffc832, 0xff8fb0, 0x7c5cd6, 0x24303f, 0x3fb6c9, 0xff9d3c],
  // light sources / fx
  flameCore: 0xfff3b0, flame: 0xffa52e, flameTip: 0xff5a1f, flameBlue: 0x5aa8ff,
  bulb: 0xffe3a6, neonPink: 0xff5fa2, neonCyan: 0x5ff2ff,
};

/* -------------------------------------------------------------- materials */

// Material "kinds". Pick by what the surface IS, never create your own material
// for ordinary surfaces (text/sprites are the exception).
//   matte : cloth, paper, unglazed clay, hair, flour       soft : default vinyl-toy surface
//   gloss : glazed ceramic, sauces, oily cooked food       metal: stainless steel
//   iron  : seasoned wok, cast iron                        glow : unlit, for flames/bulbs/neon
const KINDS = {
  matte: { roughness: 0.92, metalness: 0.0 },
  soft: { roughness: 0.62, metalness: 0.0 },
  gloss: { roughness: 0.24, metalness: 0.0 },
  metal: { roughness: 0.3, metalness: 0.85 },
  iron: { roughness: 0.5, metalness: 0.3 },
};
let SHADING = 'clay'; // 'clay' | 'toon'
const matCache = new Map();
let toonRamp = null;

export function getShading() { return SHADING; }
// Changing the shading invalidates every model built so far: rebuild the scene after.
export function setShading(mode) {
  if (mode === SHADING) return;
  SHADING = mode;
  for (const m of matCache.values()) m.dispose();
  matCache.clear();
}

function ramp() {
  if (toonRamp) return toonRamp;
  const data = new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]);
  toonRamp = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  toonRamp.minFilter = toonRamp.magFilter = THREE.NearestFilter;
  toonRamp.needsUpdate = true;
  return toonRamp;
}

export function material(kind = 'soft') {
  const key = SHADING + ':' + kind;
  let m = matCache.get(key);
  if (m) return m;
  if (kind === 'glow') {
    m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
  } else if (SHADING === 'toon') {
    m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp() });
  } else {
    const k = KINDS[kind] || KINDS.soft;
    m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: k.roughness, metalness: k.metalness });
  }
  m.userData.kitKind = kind;
  m.name = 'kit:' + key;
  matCache.set(key, m);
  return m;
}

/* ------------------------------------------------------------------ paint */

const _c = new THREE.Color();
const _c2 = new THREE.Color();

// Flat colour for the whole geometry.
export function paint(geo, color) {
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  _c.set(color);
  for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

// Vertical gradient (bottom -> top of the geometry's own bounding box). Cheap way to
// fake ambient occlusion / toasting / ripeness. axis: 'x' | 'y' | 'z'.
export function paintGrad(geo, cLow, cHigh, axis = 'y', pow = 1) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox, pos = geo.attributes.position;
  const lo = bb.min[axis], span = Math.max(1e-6, bb.max[axis] - lo);
  const get = axis === 'x' ? (i) => pos.getX(i) : axis === 'z' ? (i) => pos.getZ(i) : (i) => pos.getY(i);
  const arr = new Float32Array(pos.count * 3);
  const a = new THREE.Color(cLow), b = new THREE.Color(cHigh);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.pow(clamp((get(i) - lo) / span), pow);
    arr[i * 3] = lerp(a.r, b.r, t); arr[i * 3 + 1] = lerp(a.g, b.g, t); arr[i * 3 + 2] = lerp(a.b, b.b, t);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

// Arbitrary per-vertex colour: fn(x, y, z, i) returns a colour (hex number or THREE.Color).
export function paintFn(geo, fn) {
  const pos = geo.attributes.position;
  const arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const r = fn(pos.getX(i), pos.getY(i), pos.getZ(i), i);
    const c = r && r.isColor ? r : _c2.set(r);
    arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

// Mix two hex colours, returns a hex number.
export function mix(a, b, t) {
  _c.set(a); _c2.set(b);
  return new THREE.Color(lerp(_c.r, _c2.r, t), lerp(_c.g, _c2.g, t), lerp(_c.b, _c2.b, t)).getHex();
}
export const darken = (c, t = 0.2) => mix(c, 0x000000, t);
export const lighten = (c, t = 0.2) => mix(c, 0xffffff, t);

/* ------------------------------------------------------------- transforms */

// t = { p: [x,y,z], r: [rx,ry,rz], s: number | [sx,sy,sz] }
export function place(o, t) {
  if (!t) return o;
  if (t.p) o.position.set(t.p[0], t.p[1], t.p[2]);
  if (t.r) o.rotation.set(t.r[0], t.r[1], t.r[2]);
  if (t.s != null) { if (Array.isArray(t.s)) o.scale.set(t.s[0], t.s[1], t.s[2]); else o.scale.setScalar(t.s); }
  return o;
}

// A paintable mesh. color = hex -> flat paint; color = null -> geometry is already
// painted (paintGrad / paintFn). kind = material kind (see KINDS).
export function part(geo, color, kind = 'soft', t) {
  if (color != null) paint(geo, color);
  else if (!geo.attributes.color) paint(geo, 0xffffff);
  const m = new THREE.Mesh(geo, material(kind));
  m.castShadow = kind !== 'glow';
  m.receiveShadow = kind !== 'glow';
  return place(m, t);
}

export function group(children = [], t, name) {
  const g = new THREE.Group();
  if (name) g.name = name;
  for (const c of children) if (c) g.add(c);
  return place(g, t);
}

// Mark a sub-tree as animated: bake() keeps it as its own node (pivot preserved).
export function dynamic(o, name) { o.userData.dynamic = true; if (name) o.name = name; return o; }

/* --------------------------------------------------------------- geometry */

const strip = (g) => { g.deleteAttribute('uv'); return g; };

// Rounded box centred on the origin. r = edge radius, seg = roundness (1 cheap, 2 nice).
export function rbox(w, h, d, r = 0.03, seg = 2) {
  const s = seg * 2 + 1;
  r = Math.max(0, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
  const g = new THREE.BoxGeometry(1, 1, 1, s, s, s);
  const pos = g.attributes.position, nor = g.attributes.normal;
  const half = 0.5 / s, bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    n.copy(v);
    n.x -= Math.sign(n.x) * half; n.y -= Math.sign(n.y) * half; n.z -= Math.sign(n.z) * half;
    n.normalize();
    pos.setXYZ(i, bx * Math.sign(v.x) + n.x * r, by * Math.sign(v.y) + n.y * r, bz * Math.sign(v.z) + n.z * r);
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  return strip(g);
}

export const box = (w, h, d) => strip(new THREE.BoxGeometry(w, h, d));
export const cyl = (rTop, rBot, h, seg = 24, open = false) => strip(new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open));
export const cone = (r, h, seg = 20) => strip(new THREE.ConeGeometry(r, h, seg));
export const sph = (r, ws = 20, hs = 14) => strip(new THREE.SphereGeometry(r, ws, hs));
export const capsule = (r, len, cs = 6, rs = 16) => strip(new THREE.CapsuleGeometry(r, len, cs, rs));
export const torus = (R, r, rs = 10, ts = 28, arc = TAU) => strip(new THREE.TorusGeometry(R, r, rs, ts, arc));
// Flat disc lying on the XZ plane, facing +Y.
export const disc = (r, seg = 28) => { const g = new THREE.CircleGeometry(r, seg); g.rotateX(-Math.PI / 2); return strip(g); };
// Flat rectangle lying on the XZ plane, facing +Y.
export const quad = (w, d) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); return strip(g); };

// Solid of revolution around Y. profile = [[radius, y], ...].
// Trace the cross-section so the surface is on your RIGHT as you walk the points:
// going up (+y) makes an outward-facing wall, going down makes an inward-facing one.
// A bowl: outer-bottom centre -> out -> up the outside -> over the rim -> down the
// inside -> inner-bottom centre. Repeat a point to get a crisp edge.
export function lathe(profile, seg = 28) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0), y));
  const g = strip(new THREE.LatheGeometry(pts, seg));
  // Optional third value per point = colour. Repeat a point with a new colour for a
  // crisp band edge (vertex colours blend between neighbouring profile points).
  if (profile.some((p) => p[2] != null)) {
    const n = profile.length, cols = profile.map((p) => new THREE.Color(p[2] ?? 0xffffff));
    paintFn(g, (x, y, z, i) => cols[i % n]);
  }
  return g;
}

// Sweep an elliptical cross-section along a smooth curve through `points`.
// rx / ry: half-width / half-thickness, each a number or fn(t in 0..1) for tapering.
// Flat noodles: rx 0.02, ry 0.004. Round noodles / sprouts: rx = ry. caps: close the ends.
export function sweep(points, { rx = 0.01, ry = rx, radial = 6, tubular, caps = true, closed = false } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(v3), closed);
  const T = tubular ?? Math.max(4, (points.length - 1) * 4);
  const fr = curve.computeFrenetFrames(T, closed);
  const fx = typeof rx === 'function' ? rx : () => rx;
  const fy = typeof ry === 'function' ? ry : () => ry;
  const pos = [], nor = [], idx = [];
  const P = new THREE.Vector3();
  for (let i = 0; i <= T; i++) {
    const t = i / T;
    curve.getPointAt(t, P);
    const N = fr.normals[i], B = fr.binormals[i];
    const ax = Math.max(1e-5, fx(t)), ay = Math.max(1e-5, fy(t));
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * TAU, c = Math.cos(a), s = Math.sin(a);
      // N carries the THICKNESS (ry), B carries the WIDTH (rx)
      pos.push(P.x + c * ay * N.x + s * ax * B.x, P.y + c * ay * N.y + s * ax * B.y, P.z + c * ay * N.z + s * ax * B.z);
      let nx = c / ay, ny = s / ax; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      nor.push(nx * N.x + ny * B.x, nx * N.y + ny * B.y, nx * N.z + ny * B.z);
    }
  }
  for (let i = 0; i < T; i++) for (let j = 0; j < radial; j++) {
    const a = i * radial + j, b = i * radial + ((j + 1) % radial);
    const c = (i + 1) * radial + j, d = (i + 1) * radial + ((j + 1) % radial);
    idx.push(a, b, c, b, d, c);
  }
  if (caps && !closed) {
    for (const end of [0, 1]) {
      const i = end ? T : 0, sign = end ? 1 : -1;
      curve.getPointAt(end, P);
      const Tn = fr.tangents[i];
      const bulge = Math.min(fx(end), fy(end)) * 0.7;
      const ci = pos.length / 3;
      pos.push(P.x + Tn.x * sign * bulge, P.y + Tn.y * sign * bulge, P.z + Tn.z * sign * bulge);
      nor.push(Tn.x * sign, Tn.y * sign, Tn.z * sign);
      for (let j = 0; j < radial; j++) {
        const a = i * radial + j, b = i * radial + ((j + 1) % radial);
        if (end) idx.push(ci, a, b); else idx.push(ci, b, a);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

// Flat shape (in the XZ plane, facing +Y) with thickness and a soft bevel.
// outline = [[x, z], ...] going counter-clockwise when seen from above.
export function slab(outline, thickness = 0.02, bevel = 0.006, curveSeg = 6) {
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  const b = Math.min(bevel, thickness / 2 - 1e-4);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(1e-4, thickness - b * 2), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b,
    bevelSegments: 2, curveSegments: curveSeg, steps: 1,
  });
  g.rotateX(-Math.PI / 2); // extrusion axis -> +Y
  g.translate(0, b, 0); // sit on y = 0
  return strip(g);
}

// Lumpy organic ball (egg curds, meat chunks, dumplings). squash scales Y.
export function blob(r, { squash = 1, amp = 0.18, freq = 2.2, seed = 1, ws = 14, hs = 10 } = {}) {
  const g = sph(r, ws, hs);
  if (squash !== 1) g.scale(1, squash, 1);
  return wobble(g, r * amp, freq / r, seed);
}

// Push vertices in/out along their normals with smooth pseudo-noise. Keeps topology.
export function wobble(geo, amp = 0.01, freq = 6, seed = 1) {
  const pos = geo.attributes.position;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const nor = geo.attributes.normal;
  const r = rng(seed), o = [r() * 10, r() * 10, r() * 10, r() * 10, r() * 10, r() * 10];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = Math.sin(x * freq + o[0]) * Math.cos(y * freq * 1.3 + o[1]) + Math.sin(z * freq * 0.9 + o[2]) * 0.6 +
      Math.sin((x + z) * freq * 1.9 + o[3]) * 0.35 + Math.cos((y - x) * freq * 2.3 + o[4]) * 0.25;
    const k = (n / 2.2) * amp;
    pos.setXYZ(i, x + nor.getX(i) * k, y + nor.getY(i) * k, z + nor.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return geo;
}

function normalizeGeo(g) {
  if (!g.index) {
    const n = g.attributes.position.count;
    const idx = new (n > 65535 ? Uint32Array : Uint16Array)(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    g.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.color) paint(g, 0xffffff);
  g.morphAttributes = {};
  return g;
}

function flipWinding(g) {
  const a = g.index.array;
  for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; }
}

// Concatenate normalized geometries (indexed; position, normal and colour only).
function mergeGeometries(geos) {
  let vCount = 0, iCount = 0;
  for (const g of geos) { vCount += g.attributes.position.count; iCount += g.index.count; }
  if (!vCount) return null;
  const arrays = { position: new Float32Array(vCount * 3), normal: new Float32Array(vCount * 3), color: new Float32Array(vCount * 3) };
  const index = new (vCount > 65535 ? Uint32Array : Uint16Array)(iCount);
  let vo = 0, io = 0;
  for (const g of geos) {
    const n = g.attributes.position.count;
    for (const name of Object.keys(arrays)) {
      const a = g.attributes[name], out = arrays[name];
      if (a.itemSize === 3 && !a.isInterleavedBufferAttribute && a.array instanceof Float32Array) out.set(a.array.subarray(0, n * 3), vo * 3);
      else for (let i = 0; i < n; i++) { out[(vo + i) * 3] = a.getX(i); out[(vo + i) * 3 + 1] = a.getY(i); out[(vo + i) * 3 + 2] = a.getZ(i); }
    }
    const src = g.index.array;
    for (let k = 0; k < src.length; k++) index[io + k] = src[k] + vo;
    vo += n; io += src.length;
  }
  const out = new THREE.BufferGeometry();
  for (const name of Object.keys(arrays)) out.setAttribute(name, new THREE.BufferAttribute(arrays[name], 3));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  return out;
}

// Merge several painted geometries into one (all must be painted first).
export function merge(geos) {
  return mergeGeometries(geos.map((g) => normalizeGeo(g)));
}

/* ------------------------------------------------------------------- bake */

// Collapse a finished prop into one mesh per material kind (huge draw-call saving).
// Call it as the LAST step of every model factory: `return bake(g)`.
// Sub-trees marked with dynamic() survive as separate nodes (each baked on its own),
// so animated parts keep their pivots. Sprites, labels and lights are kept as they are.
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(), keep = [], rel = new THREE.Matrix4();
  const visit = (o) => {
    if (o !== root) {
      const mergeable = o.isMesh && o.material && !Array.isArray(o.material) && o.material.userData.kitKind && !o.userData.noBake;
      const plain = !o.isMesh && (o.isGroup || o.type === 'Object3D');
      if (o.userData.dynamic || !(mergeable || plain)) { keep.push(o); return; }
      if (mergeable) {
        const g = normalizeGeo(o.geometry.clone());
        rel.multiplyMatrices(inv, o.matrixWorld);
        g.applyMatrix4(rel);
        if (rel.determinant() < 0) flipWinding(g);
        const key = o.material.userData.kitKind + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);
        let b = buckets.get(key);
        if (!b) buckets.set(key, (b = { kind: o.material.userData.kitKind, cast: o.castShadow, recv: o.receiveShadow, geos: [], src: [] }));
        b.geos.push(g); b.src.push(o);
      }
    }
    for (const c of [...o.children]) visit(c);
  };
  visit(root);
  for (const o of keep) {
    rel.multiplyMatrices(inv, o.matrixWorld);
    o.removeFromParent();
    rel.decompose(o.position, o.quaternion, o.scale);
  }
  for (const b of buckets.values()) for (const m of b.src) m.geometry.dispose();
  root.clear();
  for (const b of buckets.values()) {
    const geo = mergeGeometries(b.geos);
    for (const g of b.geos) g.dispose();
    if (!geo) continue;
    const m = new THREE.Mesh(geo, material(b.kind));
    m.castShadow = b.cast; m.receiveShadow = b.recv;
    m.name = (root.name || 'baked') + ':' + b.kind;
    root.add(m);
  }
  for (const o of keep) {
    root.add(o);
    if (o.userData.dynamic && (o.isGroup || o.type === 'Object3D')) bake(o);
  }
  return root;
}

// Triangle count of an object (use it to stay inside your budget).
export function countTris(o) {
  let n = 0;
  o.traverse((m) => { if (m.isMesh && m.geometry) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}

/* ---------------------------------------------------------- text & sprites */

export const FONT_DISPLAY = '"ZCOOL KuaiLe", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", "WenQuanYi Zen Hei", sans-serif';
export const FONT_BODY = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", "WenQuanYi Zen Hei", sans-serif';

// Every character the 3D scene paints with the display font. The web font arrives in
// small pieces, one per group of characters: only what is asked for here gets loaded, and
// a character that is missing when a sign is painted falls back to a system font.
const SIGN_TEXT = '头家来一碟一锅端南洋炒粿条福建面蚝煎萝卜糕路边档茶室大酒楼美丽理发同安药行记顺杂货新光洋服咖啡小费祝君早RM0123456789 .·'
  + '福生意兴隆拉椰吐司云吞喱熟蛋鸳鸯'       // 茶室: sign, wall mirror and price boards
  + '锅端清蒸鱼肉骨咕噜参巴虾马风饭光'       // 大炒: lightbox, menu boards and paper strips
  + '奶油甘香蟹烧鸭蜜汁叉双拼寿桃包捞生';   // 酒楼: plaque and menu card

// Wait (briefly) for the display font so canvas-drawn signs use it. Never rejects.
// extra: more text that is about to be painted (menu lines, a new stall name).
export async function fontsReady(extra = '', ms = 2500) {
  if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return;
  const load = async () => {
    await fontSheetReady();
    await document.fonts.load('400 48px "ZCOOL KuaiLe"', SIGN_TEXT + extra);
  };
  try {
    await Promise.race([load(), new Promise((r) => setTimeout(r, ms))]);
  } catch { /* fall back to system fonts */ }
}

// Resolves once the display font's stylesheet is applied or has failed. Pages add it
// from script so that a slow font host cannot hold up the first paint.
function fontSheetReady() {
  const link = document.querySelector('link[href*="ZCOOL+KuaiLe"]');
  if (!link || link.sheet) return Promise.resolve();
  return new Promise((done) => {
    link.addEventListener('load', done, { once: true });
    link.addEventListener('error', done, { once: true });
  });
}

// Text drawn on a canvas. Returns { texture, aspect } (aspect = width / height).
export function textTexture(text, {
  px = 128, font = FONT_DISPLAY, weight = '400', color = '#ffffff', stroke = null, strokeW = 0.12,
  bg = null, padX = 0.25, padY = 0.18, radius = 0.3, vertical = false,
} = {}) {
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  const f = `${weight} ${px}px ${font}`;
  ctx.font = f;
  const chars = vertical ? [...text] : [text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const tw = Math.max(...widths), lineH = px * 1.12;
  const w = Math.ceil(tw + px * padX * 2), h = Math.ceil(lineH * chars.length + px * padY * 2);
  cv.width = w; cv.height = h;
  if (bg) {
    ctx.fillStyle = bg;
    const r = Math.min(w, h) * radius * 0.5;
    ctx.beginPath(); ctx.roundRect(0, 0, w, h, r); ctx.fill();
  }
  ctx.font = f; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  chars.forEach((c, i) => {
    const y = px * padY + lineH * (i + 0.5);
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = px * strokeW; ctx.strokeText(c, w / 2, y); }
    ctx.fillStyle = color; ctx.fillText(c, w / 2, y);
  });
  const texture = new THREE.CanvasTexture(cv);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, aspect: w / h };
}

// A text plane facing +Z, `height` world units tall. lit = reacts to light (sign
// boards); unlit = always readable (neon, price tags). Kept out of bake().
export function label(text, height = 0.2, opts = {}) {
  const { texture, aspect } = textTexture(text, opts);
  const mat = opts.lit
    ? new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.7 })
    : new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false });
  if (opts.glow) { mat.toneMapped = false; }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(height * aspect, height), mat);
  m.userData.noBake = true;
  m.userData.noOutline = true;
  return place(m, opts.t);
}

let glowTex = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const s = 128, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  glowTex = new THREE.CanvasTexture(cv);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

// Soft additive halo around a light source (bulb, lantern, flame). Not a real light.
export function glow(color = C.bulb, size = 0.5, opacity = 0.7, t) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(), color, opacity, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(size);
  s.userData.noBake = true;
  s.userData.noOutline = true;
  s.renderOrder = 5;
  return place(s, t ? { p: t.p } : null);
}

// Soft dark blob to ground an object when real shadows are off (lies on the XZ plane).
export function contactShadow(rx = 0.3, rz = rx, opacity = 0.35) {
  const mat = new THREE.MeshBasicMaterial({
    map: glowTexture(), color: 0x000000, opacity, transparent: true, depthWrite: false, toneMapped: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2.6, rz * 2.6), mat);
  m.rotation.x = -Math.PI / 2;
  m.userData.noBake = true;
  m.userData.noOutline = true;
  m.renderOrder = 1;
  return m;
}
