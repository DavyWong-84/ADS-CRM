// Shapes for the shop front. The front is a whole street seen from across the road, on a
// phone, so every shape here has the name and the arguments of its twin in the art kit but
// takes only as many facets as the eye can tell apart at its real size: a round thing may
// stray from its true outline by TOL metres and no more. Import from here instead of kit.js.
// Everything else of the kit is passed on unchanged.
import * as kit from '../kit.js';
import { mergeParts } from './pack.js';

export * from '../kit.js';
const { THREE, TAU } = kit;

let TOL = 0.002;
/** Build something with another tolerance (metres): coarser for what stands far off, finer for a close look. */
export function withTolerance(tol, make) {
  const was = TOL;
  TOL = tol;
  try { return make(); } finally { TOL = was; }
}
// Facets a circle of radius r needs, never more than asked for.
const facets = (r, asked, least = 5) => Math.min(asked, Math.max(least, Math.ceil(Math.PI * Math.sqrt(Math.abs(r) / (2 * TOL)))));

const strip = (g) => { g.deleteAttribute('uv'); return g; };

/* ------------------------------------------------------------------ boxes */

// A box with cut edges and soft normals: 44 triangles, looks round-edged. Its triangle list
// is the same for every size.
const CORNERS = [];
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) CORNERS.push([x, y, z]);
const CUT_INDEX = (() => {
  const at = (x, y, z) => new THREE.Vector3(x, y, z), pts = [], idx = [];
  for (const [x, y, z] of CORNERS) pts.push(at(x, y * 0.8, z * 0.8), at(x * 0.8, y, z * 0.8), at(x * 0.8, y * 0.8, z));
  const id = (x, y, z, axis) => ((x > 0 ? 4 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 1 : 0)) * 3 + axis;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  const face = (...v) => { // any order round the outline: turned to face outward
    n.crossVectors(a.subVectors(pts[v[1]], pts[v[0]]), b.subVectors(pts[v[2]], pts[v[0]]));
    if (n.dot(pts[v[0]]) < 0) v.reverse();
    for (let i = 1; i + 1 < v.length; i++) idx.push(v[0], v[i], v[i + 1]);
  };
  for (const s of [-1, 1]) {
    face(id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, 1, 1, 0), id(s, -1, 1, 0));
    face(id(-1, s, -1, 1), id(1, s, -1, 1), id(1, s, 1, 1), id(-1, s, 1, 1));
    face(id(-1, -1, s, 2), id(1, -1, s, 2), id(1, 1, s, 2), id(-1, 1, s, 2));
    for (const t of [-1, 1]) {
      face(id(s, t, -1, 0), id(s, t, 1, 0), id(s, t, 1, 1), id(s, t, -1, 1));
      face(id(s, -1, t, 0), id(s, 1, t, 0), id(s, 1, t, 2), id(s, -1, t, 2));
      face(id(-1, s, t, 1), id(1, s, t, 1), id(1, s, t, 2), id(-1, s, t, 2));
    }
  }
  for (const [x, y, z] of CORNERS) face(id(x, y, z, 0), id(x, y, z, 1), id(x, y, z, 2));
  return new Uint16Array(idx);
})();

export function rbox(w, h, d, r = 0.03, seg = 2) {
  r = Math.max(0, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
  if (r < TOL * 1.2) return kit.box(w, h, d);
  if (r > TOL * 18) return kit.rbox(w, h, d, r, Math.min(seg, r > TOL * 50 ? 2 : 1));
  const pos = new Float32Array(72), nor = new Float32Array(72), X = w / 2, Y = h / 2, Z = d / 2;
  CORNERS.forEach(([x, y, z], i) => {
    const o = i * 9;
    pos[o] = x * X; pos[o + 1] = y * (Y - r); pos[o + 2] = z * (Z - r); nor[o] = x;
    pos[o + 3] = x * (X - r); pos[o + 4] = y * Y; pos[o + 5] = z * (Z - r); nor[o + 4] = y;
    pos[o + 6] = x * (X - r); pos[o + 7] = y * (Y - r); pos[o + 8] = z * Z; nor[o + 8] = z;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(new THREE.BufferAttribute(CUT_INDEX, 1));
  return g;
}

/* ----------------------------------------------------------- round shapes */

export const cyl = (rTop, rBot, h, seg = 24, open = false) => strip(new THREE.CylinderGeometry(rTop, rBot, h, facets(Math.max(rTop, rBot), seg, 4), 1, open));
export const cone = (r, h, seg = 20) => strip(new THREE.ConeGeometry(r, h, facets(r, seg, 5)));
export const sph = (r, ws = 20, hs = 14) => { const n = facets(r, ws, 5); return strip(new THREE.SphereGeometry(r, n, Math.min(hs, Math.max(3, Math.ceil(n * 0.62))))); };
export const capsule = (r, len, cs = 6, rs = 16) => { const n = facets(r, rs, 5); return strip(new THREE.CapsuleGeometry(r, len, Math.min(cs, Math.max(2, Math.ceil(n * 0.3))), n)); };
export const torus = (R, r, rs = 10, ts = 28, arc = TAU) => strip(new THREE.TorusGeometry(R, r, facets(r, rs, r < 0.012 ? 3 : 4), Math.min(ts, Math.max(4, Math.ceil(facets(R, 99, 7) * arc / TAU))), arc));
export const disc = (r, seg = 28) => kit.disc(r, facets(r, seg, 6));
/** exact: keep the facets asked for (the caller paints or bends them one by one). */
export const lathe = (profile, seg = 28, { exact = false } = {}) => kit.lathe(profile, exact ? seg : facets(Math.max(...profile.map((p) => p[0])), seg, 6));

// Lumpy ball; needs a few more points than a smooth one or its lumps get lost.
export function blob(r, { squash = 1, amp = 0.18, freq = 2.2, seed = 1, ws = 14, hs = 10 } = {}) {
  const n = facets(r * 1.4, ws, 7), g = strip(new THREE.SphereGeometry(r, n, Math.min(hs, Math.max(5, Math.ceil(n * 0.66)))));
  if (squash !== 1) g.scale(1, squash, 1);
  return kit.wobble(g, r * amp, freq / r, seed);
}

// Board cut from an outline, lying on y = 0; one flat bevel, none where nobody would see it.
export function slab(outline, thickness = 0.02, bevel = 0.006, curveSeg = 6) {
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z))), b = bevel < TOL * 1.6 ? 0 : Math.min(bevel, thickness / 2 - 1e-4);
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-4, thickness - b * 2), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: curveSeg, steps: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, b, 0);
  return strip(g);
}

/* ------------------------------------------------------------------ sweep */

// Which of the samples along a curve are needed so that no other lies more than `tol` off the
// straight line between two of them (Douglas-Peucker; the half widths count as well).
function needed(P, wide, high, tol) {
  const n = P.length, keep = new Uint8Array(n), stack = [0, n - 1];
  keep[0] = keep[n - 1] = 1;
  while (stack.length) {
    const b = stack.pop(), a = stack.pop();
    if (b - a < 2) continue;
    const A = P[a], B = P[b], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, len = dx * dx + dy * dy + dz * dz;
    let worst = tol * tol, at = -1;
    for (let i = a + 1; i < b; i++) {
      const p = P[i], ax = p.x - A.x, ay = p.y - A.y, az = p.z - A.z, t = len > 1e-12 ? Math.min(1, Math.max(0, (ax * dx + ay * dy + az * dz) / len)) : 0;
      const u = (i - a) / (b - a), w = wide[i] - (wide[a] + (wide[b] - wide[a]) * u), h = high[i] - (high[a] + (high[b] - high[a]) * u);
      const e = (ax - dx * t) ** 2 + (ay - dy * t) ** 2 + (az - dz * t) ** 2 + w * w + h * h;
      if (e > worst) { worst = e; at = i; }
    }
    if (at > 0) { keep[at] = 1; stack.push(a, at, at, b); }
  }
  return keep;
}

/** As in the kit. Straight stretches take one ring at each end. exact: keep every ring and facet asked for. */
export function sweep(points, { rx = 0.01, ry = rx, radial = 6, tubular, caps = true, closed = false, exact = false } = {}) {
  if (exact) return kit.sweep(points, { rx, ry, radial, tubular, caps, closed });
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2] || 0))), closed);
  const T = tubular ?? Math.max(4, (points.length - 1) * 4), fr = curve.computeFrenetFrames(T, closed);
  const P = [], wide = new Float32Array(T + 1), high = new Float32Array(T + 1);
  let most = 0;
  for (let i = 0; i <= T; i++) {
    const t = i / T;
    P.push(curve.getPointAt(t));
    wide[i] = Math.max(1e-5, typeof rx === 'function' ? rx(t) : rx); high[i] = Math.max(1e-5, typeof ry === 'function' ? ry(t) : ry);
    most = Math.max(most, wide[i], high[i]);
  }
  const keep = needed(P, wide, high, TOL * 0.8), sides = facets(most, radial, most < 0.011 ? 3 : 4), rings = [];
  for (let i = 0; i <= T; i++) if (keep[i]) rings.push(i);
  const nR = rings.length, capped = caps && !closed && most > 0.009, nV = nR * sides + (capped ? 2 : 0), pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3);
  let o = 0;
  for (const i of rings) {
    const N = fr.normals[i], B = fr.binormals[i], p = P[i], ax = wide[i], ay = high[i];
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * TAU, c = Math.cos(a), s = Math.sin(a);
      let nx = c / ay, ny = s / ax; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      pos[o] = p.x + c * ay * N.x + s * ax * B.x; nor[o++] = nx * N.x + ny * B.x;
      pos[o] = p.y + c * ay * N.y + s * ax * B.y; nor[o++] = nx * N.y + ny * B.y;
      pos[o] = p.z + c * ay * N.z + s * ax * B.z; nor[o++] = nx * N.z + ny * B.z;
    }
  }
  const idx = [];
  for (let i = 0; i < nR - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = a + sides, d = b + sides;
    idx.push(a, b, c, b, d, c);
  }
  if (capped) for (const end of [0, 1]) {
    const i = end ? T : 0, sign = end ? 1 : -1, t = fr.tangents[i], bulge = Math.min(wide[i], high[i]) * 0.7 * sign, ci = o / 3, base = end ? (nR - 1) * sides : 0;
    pos[o] = P[i].x + t.x * bulge; nor[o++] = t.x * sign;
    pos[o] = P[i].y + t.y * bulge; nor[o++] = t.y * sign;
    pos[o] = P[i].z + t.z * bulge; nor[o++] = t.z * sign;
    for (let j = 0; j < sides; j++) { const a = base + j, b = base + ((j + 1) % sides); if (end) idx.push(ci, a, b); else idx.push(ci, b, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** One mesh per kind of material, as the kit's bake() does it, but without copying everything first. */
export const bake = mergeParts;
