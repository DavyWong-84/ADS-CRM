// Printed pictures on models: blue-and-white, batik, flowery cotton, a sports shirt. A picture is
// one 256 px canvas, drawn once and shared by everything that wears it, so a printed model is
// still a single draw call. Used by the woks and the 头家's clothes (looks.js, persons.js).
import { THREE, getShading, material, TAU, lathe } from './kit.js';

/* --------------------------------------------------------------- pictures */

export const TEX = 256;
export const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
const prints = new Map(); // look id -> material with its picture (reused by every model that wears it)

// A kit surface with a picture on it. draw(ctx) paints the canvas, which starts out white:
// the picture multiplies the vertex colours, so white means "leave the model's own colour".
export function printed(id, kind, draw, tweak = {}) {
  const key = getShading() + ':' + id;
  let m = prints.get(key);
  if (m) return m;
  const cv = document.createElement('canvas');
  cv.width = cv.height = TEX;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, TEX, TEX);
  ctx.lineCap = ctx.lineJoin = 'round';
  draw(ctx);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  m = material(kind).clone();
  m.userData = {}; // not a kit material any more: bake() must leave it, and its uv, alone
  m.name = 'look:' + key;
  m.map = map;
  if (m.isMeshStandardMaterial) Object.assign(m, tweak);
  prints.set(key, m);
  return m;
}

// Texture coordinates of a canvas pixel.
export const texel = ([x, y]) => [x / TEX, 1 - y / TEX];

// Solid of revolution like kit.lathe, with a picture: at(s, j, x, z) names the canvas pixel
// for profile point j at s = 0..1 around. A repeated profile point starts another part of
// the picture; the surface itself stays smooth across it.
export function turned(profile, seg, at) {
  const g = lathe(profile, seg), n = profile.length;
  const pos = g.attributes.position, nor = g.attributes.normal, uv = new Float32Array(pos.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const j = i % n;
    uv.set(texel(at(Math.floor(i / n) / seg, j, pos.getX(i), pos.getZ(i))), i * 2);
    if (j + 1 < n && profile[j][0] === profile[j + 1][0] && profile[j][1] === profile[j + 1][1]) {
      a.fromBufferAttribute(nor, i).normalize().add(b.fromBufferAttribute(nor, i + 1).normalize()).normalize();
      nor.setXYZ(i, a.x, a.y, a.z);
      nor.setXYZ(i + 1, a.x, a.y, a.z);
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// Give a plain painted geometry one single canvas pixel (a white one keeps its colour).
export function flatPrint(geo, px) {
  const n = geo.attributes.position.count, uv = new Float32Array(n * 2), at = texel(px);
  for (let i = 0; i < n; i++) uv.set(at, i * 2);
  return geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// Merge printed geometries (kit.bake would drop the texture coordinates).
export function join(geos) {
  const out = new THREE.BufferGeometry(), index = [];
  let base = 0;
  for (const g of geos) {
    for (let k = 0; k < g.index.count; k++) index.push(g.index.getX(k) + base);
    base += g.attributes.position.count;
  }
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) {
    const arr = new Float32Array(base * size);
    let o = 0;
    for (const g of geos) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  out.setIndex(index);
  for (const g of geos) g.dispose();
  return out;
}

export function printedMesh(geos, mat) {
  const m = new THREE.Mesh(join(geos), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/* ---------------------------------------------------------------- brushes */

export function stroke(ctx, pts, width, color) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}
export function dot(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }

// Paint inside a horizontal strip of the canvas that is wrapped around the model:
// whatever sticks out on one side comes in again on the other.
export function strip(ctx, y0, y1, paintIt) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, y0, TEX, y1 - y0); ctx.clip();
  for (const dx of [-TEX, 0, TEX]) { ctx.save(); ctx.translate(dx, 0); paintIt(); ctx.restore(); }
  ctx.restore();
}

// Five-petal hibiscus (bunga raya), the flower of all our prints. rot turns the stamen.
export function hibiscus(ctx, x, y, r, rot, { petal, shade, line, stamen, lineW = r * 0.1 }) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i / 5) * TAU + 0.3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.75, -r * 0.35, -r * 0.62, -r * 1.02, -r * 0.12, -r * 0.94);
    ctx.quadraticCurveTo(0, -r * 0.84, r * 0.12, -r * 0.94);
    ctx.bezierCurveTo(r * 0.62, -r * 1.02, r * 0.75, -r * 0.35, 0, 0);
    ctx.fillStyle = petal; ctx.fill();
    ctx.strokeStyle = line; ctx.lineWidth = lineW; ctx.stroke();
    ctx.restore();
  }
  dot(ctx, 0, 0, r * 0.36, shade);
  stroke(ctx, [[0, 0], [r * 0.3, -r * 0.34], [r * 0.5, -r * 0.8]], r * 0.13, stamen);
  dot(ctx, r * 0.5, -r * 0.82, r * 0.15, stamen);
  ctx.restore();
}

// Pointed leaf from (x, y), `len` long in direction `a`.
export function leaf(ctx, x, y, len, a, fill, line, lineW = 1.4) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -len * 0.42, len, 0);
  ctx.quadraticCurveTo(len * 0.45, len * 0.42, 0, 0);
  ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = lineW; ctx.stroke(); stroke(ctx, [[len * 0.12, 0], [len * 0.72, 0]], lineW * 0.8, line); }
  ctx.restore();
}

// Spiral that winds in from radius r; dir = 1 clockwise on the canvas.
export function curl(x, y, r, a0, dir = 1, turns = 1.35) {
  const pts = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22, a = a0 + dir * t * turns * TAU, q = r * (1 - 0.8 * t);
    pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
  }
  return pts;
}

// Three curls with two trailing wisps: a lucky cloud.
export function cloud(ctx, x, y, r, color, w) {
  stroke(ctx, curl(x, y - r * 0.35, r, Math.PI * 0.75, 1), w, color);
  stroke(ctx, curl(x - r * 1.25, y + r * 0.3, r * 0.7, Math.PI * 0.35, 1), w, color);
  stroke(ctx, curl(x + r * 1.25, y + r * 0.3, r * 0.7, Math.PI * 0.65, -1), w, color);
  stroke(ctx, [[x - r * 0.9, y + r * 1.05], [x, y + r * 0.9], [x + r * 0.9, y + r * 1.05]], w, color);
  for (const s of [-1, 1]) stroke(ctx, [[x + s * r * 1.9, y + r * 0.95], [x + s * r * 2.6, y + r * 0.6], [x + s * r * 3.3, y + r * 0.85], [x + s * r * 3.9, y + r * 0.55]], w, color);
}
