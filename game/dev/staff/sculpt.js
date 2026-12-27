// Dev-only: what the portraits of the staff are modelled with (staff.js). Unlike the figures of the game these are
// only ever rendered to pictures, seen close, so everything is dense and smooth. The head is about 2 units high, its
// eyes near the origin, and looks along +Z.
import { THREE, lerp, clamp, TAU, sph, lathe, sweep, mix, darken, lighten, rng } from '../../src/art/kit.js';

export { THREE, lerp, clamp, TAU, sph, lathe, sweep, mix, darken, lighten, rng };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const smooth = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export const ramp = (a, b, x) => smooth((x - a) / (b - a));
export const bell = (d) => Math.exp(-d * d);
export const fnOf = (v) => (typeof v === 'function' ? v : () => v);
/** The larger of two, rounded where they meet. */
export const softMax = (a, b, k) => { const h = clamp(0.5 + 0.5 * (a - b) / k); return lerp(b, a, h) + k * h * (1 - h); };

/** Smooth curve through [[x, y], ...] (x rising): monotone, so it never swings past its points. */
export function through(pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, a = t * t, b = a * t;
    return (2 * b - 3 * a + 1) * pts[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * pts[i + 1][1] + (b - a) * h * m[i + 1];
  };
}

/* -------------------------------------------------------------- materials */

const mats = new Map();
const MATS = {
  skin: () => new THREE.MeshPhysicalMaterial({ roughness: 0.52, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xff8a66) }),
  hair: () => new THREE.MeshStandardMaterial({ roughness: 0.46 }),
  cloth: () => new THREE.MeshPhysicalMaterial({ roughness: 0.78, sheen: 0.3, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff) }),
  silk: () => new THREE.MeshPhysicalMaterial({ roughness: 0.42, sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xff9a70) }),
  soft: () => new THREE.MeshStandardMaterial({ roughness: 0.6 }),
  eye: () => new THREE.MeshStandardMaterial({ roughness: 0.25 }),
  gloss: () => new THREE.MeshStandardMaterial({ roughness: 0.22 }),
  gold: () => new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.75, emissive: new THREE.Color(0xc06a00), emissiveIntensity: 0.2 }),
  tooth: () => new THREE.MeshStandardMaterial({ roughness: 0.3, emissive: new THREE.Color(0xfff0e0), emissiveIntensity: 0.42 }),
  flat: () => new THREE.MeshBasicMaterial({ toneMapped: false }),
};
export function mat(kind) {
  if (!mats.has(kind)) { const m = MATS[kind](); m.vertexColors = true; m.side = THREE.DoubleSide; mats.set(kind, m); }
  return mats.get(kind);
}

const _c = new THREE.Color();
/** A mesh. colour: one for all, or fn(x, y, z, i) -> hex; null: the geometry has its colours. */
export function mesh(geo, colour, kind = 'soft', t = {}) {
  if (colour != null) {
    const pos = geo.attributes.position, arr = new Float32Array(pos.count * 3), f = fnOf(colour);
    for (let i = 0; i < pos.count; i++) { _c.set(f(pos.getX(i), pos.getY(i), pos.getZ(i), i)); arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  }
  const m = new THREE.Mesh(geo, mat(kind));
  m.castShadow = m.receiveShadow = kind !== 'flat';
  if (t.p) m.position.set(...t.p); if (t.r) m.rotation.set(...t.r); if (t.s) m.scale.set(...(Array.isArray(t.s) ? t.s : [t.s, t.s, t.s]));
  return m;
}
export const group = (list, t = {}) => { const g = new THREE.Group(); g.add(...list); if (t.p) g.position.set(...t.p); if (t.r) g.rotation.set(...t.r); if (t.s) g.scale.setScalar(t.s); return g; };

/** Surface from a function of s, t in 0..1 giving a point; wrap: s = 1 joins s = 0; colour(s, t, point) -> hex; uv(s, t, point) -> [u, v]. */
export function grid(nu, nv, f, { wrap = false, colour, uv } = {}) {
  const w = wrap ? nu : nu + 1, n = w * (nv + 1), pos = new Float32Array(n * 3), col = colour && new Float32Array(n * 3), tex = uv && new Float32Array(n * 2), idx = new Uint32Array(nu * nv * 6);
  let k = 0;
  for (let j = 0; j <= nv; j++) for (let i = 0; i < w; i++, k++) {
    const s = i / nu, t = j / nv, p = f(s, t);
    pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z;
    if (colour) { _c.set(colour(s, t, p)); col[k * 3] = _c.r; col[k * 3 + 1] = _c.g; col[k * 3 + 2] = _c.b; }
    if (uv) tex.set(uv(s, t, p), k * 2);
  }
  k = 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * w + i, b = j * w + ((i + 1) % w), c = a + w, d = b + w;
    idx[k++] = a; idx[k++] = b; idx[k++] = d; idx[k++] = a; idx[k++] = d; idx[k++] = c;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (colour) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(tex, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  return outward(g);
}
/** Turns a surface so that its normals point away from its middle: shadows are looked up along them. */
function outward(g) {
  const p = g.attributes.position, n = g.attributes.normal, c = [0, 0, 0], N = p.count; let sum = 0;
  for (let i = 0; i < N; i++) { c[0] += p.getX(i) / N; c[1] += p.getY(i) / N; c[2] += p.getZ(i) / N; }
  for (let i = 0; i < N; i++) sum += n.getX(i) * (p.getX(i) - c[0]) + n.getY(i) * (p.getY(i) - c[1]) + n.getZ(i) * (p.getZ(i) - c[2]);
  if (sum >= 0) return g;
  const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; }
  for (let i = 0; i < n.array.length; i++) n.array[i] = -n.array[i];
  return g;
}

/** Round tube along 3D points; r = number or fn(0..1). */
export const tube = (pts, r, { ry = r, radial = 18, steps, closed = false } = {}) => sweep(pts, { rx: r, ry, radial, tubular: steps ?? pts.length * 10, closed });

/* ------------------------------------------------------------------ locks */

/** Widths along a lock: from under other hair to a point; to a round end; swelling in the middle. */
export const pointed = (r, root = 0.7, sharp = 2.2) => (t) => r * lerp(root, 1, smooth(t * 2.4)) * Math.max(0, 1 - t ** sharp) ** 0.72;
export const rounded = (r, root = 0.8) => (t) => r * lerp(root, 1, smooth(t * 3)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.8) / 0.2) ** 2));
export const belly = (r, a = 0.35) => (t) => r * lerp(a, 1, Math.sin(Math.PI * clamp(t)) ** 0.8) * (t > 0.94 ? Math.sqrt(Math.max(0, 1 - ((t - 0.94) / 0.06) ** 2)) : 1);

/**
 * A thick lock of hair along 3D points. w / h = half its width and its thickness (number or fn of 0..1); out(p) = away
 * from the head at p; ridges = combed grooves; bend = radius of what it lies on (0: flat); tone(t, a) -> hex.
 */
export function lockGeo(points, w, h, { steps = 48, across = 30, ridges = 3, depth = 0.16, out = (p) => p.clone(), bend = 0.95, twist = 0, tone, sway = 0 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : V(...p))), false, 'centripetal'), W = fnOf(w), H = fnOf(h), rows = [];
  let prev = null;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = curve.getPoint(t), along = curve.getTangent(t), up = out(p, t);
    up.addScaledVector(along, -up.dot(along));
    if (up.lengthSq() < 0.02 && prev) up.copy(prev).addScaledVector(along, -prev.dot(along));
    up.normalize(); if (prev) up.lerp(prev, 0.35).addScaledVector(along, -up.dot(along)).normalize();
    prev = up.clone();
    if (twist) up.applyAxisAngle(along, twist * t);
    rows.push({ t, p, up, side: new THREE.Vector3().crossVectors(along, up), w: Math.max(1e-4, W(t)), h: Math.max(1e-4, H(t)) });
  }
  const pick = (s) => { const k = s * 2; return k <= 1 ? [k * 2 - 1, true] : [3 - k * 2, false]; };
  return grid(across * 2, steps, (s, t) => {
    const r = rows[Math.round(t * steps)], [a, top] = pick(s), dome = Math.pow(Math.max(0, 1 - Math.abs(a) ** 2.2), 0.6), groove = 0.5 - 0.5 * Math.cos((a + sway * Math.sin(r.t * 7)) * ridges * Math.PI + Math.PI);
    let y = top ? r.h * dome * (1 - depth * groove * smooth(r.t * 4)) : -0.25 * r.h * dome;
    if (bend) y -= Math.min(r.w, (a * r.w) ** 2 / (2 * bend));
    return r.p.clone().addScaledVector(r.side, a * r.w).addScaledVector(r.up, y);
  }, { wrap: true, colour: tone && ((s, t) => tone(t, pick(s)[0] + sway * Math.sin(t * 7), pick(s)[1])) });
}

/** How hair of a colour is shaded along a lock: dark at the root and in the grooves, a sheen toward the middle; tip = another colour there; streak = one along its middle. */
export function hairTone(colour, { ridges = 3, tip, tipFrom = 0.5, root = 0.36, shine = 0.13, at = 0.42, streak, groove = 0.6 } = {}) {
  const dark = darken(colour, root), light = lighten(colour, shine);
  return (t, a = 0) => {
    const g = 0.5 - 0.5 * Math.cos(a * ridges * Math.PI + Math.PI);
    let c = mix(dark, mix(colour, light, bell((t - at) / 0.17)), smooth(t * 2.4 + 0.1));
    if (tip != null) c = mix(c, tip, smooth((t - tipFrom) / (1 - tipFrom)));
    if (streak != null) c = mix(c, streak, bell(a / 0.3) * smooth(t * 3) * 0.9);
    return mix(c, darken(c, 0.4), g * groove);
  };
}
