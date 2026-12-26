// Packing for the shop front: a finished scene goes into as few draw calls as a phone likes.
//   mergeParts(root) one mesh per kind of kit material (used by every model as its last step)
//   pack(root)       that, and all soft lights in one mesh, all painted signs in one picture
//   thin(root, cell) drops points closer together than `cell`: for the kit's kitchen ware and
//                    dishes, which are made to be looked at from much nearer
import { THREE, material, glow } from '../kit.js';

// The front is always seen from here (azimuth and elevation in radians): halos are flat
// patches turned this way once instead of sprites that turn in every frame.
const VIEW = { az: 26 * Math.PI / 180, el: 11.5 * Math.PI / 180 };
const RIGHT = new THREE.Vector3(Math.cos(VIEW.az), 0, -Math.sin(VIEW.az));
const UP = new THREE.Vector3(-Math.sin(VIEW.az) * Math.sin(VIEW.el), Math.cos(VIEW.el), -Math.cos(VIEW.az) * Math.sin(VIEW.el));

/** The round soft spot of the kit's glow sprites. */
export const softMap = () => glow().material.map;
const kitKind = (o) => o.isMesh && o.material && !Array.isArray(o.material) && o.material.userData.kitKind;

/* ---------------------------------------------------------- kit parts */

const _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _n = new THREE.Matrix3();

// Join the geometries of `list` ([mesh, matrix], ...) into one.
function join(list) {
  let nV = 0, nI = 0;
  for (const [o] of list) { const g = o.geometry; nV += g.attributes.position.count; nI += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), col = new Float32Array(nV * 3), idx = nV > 65535 ? new Uint32Array(nI) : new Uint16Array(nI);
  let v = 0, k = 0;
  for (const [o, m] of list) {
    const g = o.geometry, n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position.array, q = g.attributes.normal.array, c = g.attributes.color, e = m.elements;
    _n.getNormalMatrix(m);
    const f = _n.elements, flip = m.determinant() < 0;
    for (let i = 0, a = 0, b = v * 3; i < n; i++, a += 3, b += 3) {
      const x = p[a], y = p[a + 1], z = p[a + 2], nx = q[a], ny = q[a + 1], nz = q[a + 2];
      pos[b] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[b + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[b + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const X = f[0] * nx + f[3] * ny + f[6] * nz, Y = f[1] * nx + f[4] * ny + f[7] * nz, Z = f[2] * nx + f[5] * ny + f[8] * nz, l = Math.sqrt(X * X + Y * Y + Z * Z) || 1;
      nor[b] = X / l; nor[b + 1] = Y / l; nor[b + 2] = Z / l;
    }
    if (c && c.itemSize === 3) col.set(c.array.length === n * 3 ? c.array : c.array.subarray(0, n * 3), v * 3); else col.fill(1, v * 3, (v + n) * 3);
    const s = g.index && g.index.array, count = s ? s.length : n;
    if (flip) for (let i = 0; i < count; i += 3) { idx[k++] = (s ? s[i] : i) + v; idx[k++] = (s ? s[i + 2] : i + 2) + v; idx[k++] = (s ? s[i + 1] : i + 1) + v; }
    else for (let i = 0; i < count; i++) idx[k++] = (s ? s[i] : i) + v;
    v += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

// Sort everything below root into kit parts (by kind and shadow) and the rest.
function sort(root, still, one = null) {
  root.updateMatrixWorld(true);
  _inv.copy(root.matrixWorld).invert();
  const kinds = new Map(), rest = [];
  const visit = (o) => {
    if (o !== root) {
      if (still && !o.visible) return;
      const own = !o.userData.noBake && kitKind(o), kind = own && (one || own), plain = !o.isMesh && (o.isGroup || o.type === 'Object3D');
      const m = () => new THREE.Matrix4().multiplyMatrices(_inv, o.matrixWorld);
      if ((o.userData.dynamic && !still) || !(kind || plain)) { rest.push([o, m()]); return; }
      if (kind) {
        const key = kind + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);
        let b = kinds.get(key);
        if (!b) kinds.set(key, (b = { kind, cast: o.castShadow, recv: o.receiveShadow, list: [] }));
        b.list.push([o, m()]);
      }
    }
    for (const c of o.children) visit(c);
  };
  visit(root);
  return { kinds, rest };
}

function rebuild(root, kinds, rest) {
  const own = [];
  for (const b of kinds.values()) {
    const m = new THREE.Mesh(join(b.list), material(b.kind));
    m.castShadow = b.cast; m.receiveShadow = b.recv; m.name = (root.name || 'part') + ':' + b.kind;
    own.push(m);
  }
  for (const b of kinds.values()) for (const [o] of b.list) o.geometry.dispose();
  for (const [o] of rest) o.removeFromParent();
  root.clear();
  for (const m of own) root.add(m);
  for (const [o, m] of rest) { m.decompose(o.position, o.quaternion, o.scale); root.add(o); }
}

/** One mesh per kind of kit material and shadow setting; sub-trees marked dynamic() keep their own node and pivot. */
export function mergeParts(root) {
  const { kinds, rest } = sort(root, false);
  rebuild(root, kinds, rest);
  for (const [o] of rest) if (o.userData.dynamic && !o.isMesh) mergeParts(o);
  return root;
}

/* --------------------------------------------------------- soft lights */

let haloMat = null;
/** The material of all soft lights; vertex colour carries tint and strength. */
export const haloMaterial = () => haloMat || (haloMat = new THREE.MeshBasicMaterial({
  name: 'halo', map: softMap(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
}));

// Which things are plain soft lights: the kit's glow sprites, patches of the same picture on
// walls and floors, clouds of light points, and what this function made of them earlier.
function isSoft(o) {
  if (o.userData.halos) return true;
  const m = o.material;
  return !!m && !Array.isArray(m) && m.blending === THREE.AdditiveBlending && !o.userData.ownLight && (o.isPoints ? !!o.userData.worldSize : m.map === softMap());
}

// A point of light is one round patch, a twinkle a cross of two thin ones: width, height, strength.
const ROUND = [[1, 1, 1]], STAR = [[1.5, 0.13, 1], [0.13, 1.5, 1], [0.42, 0.42, 0.9]];
function joinHalos(list, root) {
  const pos = [], uv = [], col = [], idx = [], v = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3(), c = new THREE.Color();
  _m.extractRotation(root.matrixWorld).invert(); // the fixed view, seen from inside root
  const right = RIGHT.clone().applyMatrix4(_m), up = UP.clone().applyMatrix4(_m), scale = new THREE.Vector3().setFromMatrixScale(root.matrixWorld).x || 1;
  const patch = (P, R, U, color, a) => {
    const n = pos.length / 3;
    for (const [i, j] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      pos.push(P.x + R.x * i + U.x * j, P.y + R.y * i + U.y * j, P.z + R.z * i + U.z * j);
      uv.push(i + 0.5, j + 0.5); col.push(color.r, color.g, color.b, a);
    }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  for (const [o, m] of list) {
    if (o.userData.halos) {
      const g = o.geometry, p = g.attributes.position, n = pos.length / 3;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); }
      uv.push(...g.attributes.uv.array); col.push(...g.attributes.color.array);
      for (const i of g.index.array) idx.push(i + n);
      continue;
    }
    const a = o.material.opacity; c.copy(o.material.color);
    if (o.isMesh) {
      const { width: w, height: h } = o.geometry.parameters, e = m.elements;
      patch(v.setFromMatrixPosition(m), r.set(e[0], e[1], e[2]).multiplyScalar(w), u.set(e[4], e[5], e[6]).multiplyScalar(h), c, a);
    } else if (o.isPoints) {
      const p = o.geometry.attributes.position, s = o.userData.worldSize;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m);
        for (const [w, h, k] of o.userData.star ? STAR : ROUND) patch(v, r.copy(right).multiplyScalar(s * w), u.copy(up).multiplyScalar(s * h), c, a * k);
      }
    } else {
      const s = new THREE.Vector3().setFromMatrixScale(o.matrixWorld).x / scale;
      patch(v.setFromMatrixPosition(m), r.copy(right).multiplyScalar(s), u.copy(up).multiplyScalar(s), c, a);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, haloMaterial());
  m.name = 'halos'; m.renderOrder = 5;
  m.userData.halos = m.userData.noBake = m.userData.noOutline = true;
  return m;
}

/* -------------------------------------------------------- painted signs */

const isSign = (o) => o.isMesh && o.material && o.material.map && o.material.blending === THREE.NormalBlending && !o.material.alphaTest && !o.userData.ownPicture
  && o.geometry.type === 'PlaneGeometry' && o.geometry.attributes.position.count === 4 && o.material.map.image && o.material.map.image.getContext && o.material.map !== softMap();

// All signs of one finish on one sheet. density: pixels per metre kept (never more than painted).
function joinSigns(list, lit, density) {
  const items = list.map(([o, m]) => {
    const { width: w, height: h } = o.geometry.parameters, e = m.elements, src = o.material.map.image, k = Math.min(1, h * Math.hypot(e[4], e[5], e[6]) * density / src.height);
    return { o, m, w, h, src, pw: Math.max(2, Math.round(src.width * k)), ph: Math.max(2, Math.round(src.height * k)) };
  }).sort((a, b) => b.ph - a.ph);
  const area = items.reduce((s, i) => s + (i.pw + 4) * (i.ph + 4), 0), W = Math.min(2048, Math.max(256, 2 ** Math.ceil(Math.log2(Math.max(Math.sqrt(area) * 1.05, Math.max(...items.map((i) => i.pw)) + 4)))));
  let x = 2, y = 2, row = 0;
  for (const i of items) {
    if (x + i.pw + 2 > W) { x = 2; y += row + 4; row = 0; }
    i.x = x; i.y = y; x += i.pw + 4; row = Math.max(row, i.ph);
  }
  const H = Math.ceil((y + row + 2) / 4) * 4, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'); ctx.imageSmoothingQuality = 'high';
  const pos = [], nor = [], uv = [], col = [], idx = [], v = new THREE.Vector3(), n = new THREE.Vector3();
  for (const { o, m, w, h, src, x: X, y: Y, pw, ph } of items) {
    ctx.drawImage(src, X, Y, pw, ph);
    const b = pos.length / 3, c = o.material.color;
    n.set(0, 0, 1).transformDirection(m);
    for (const [i, j] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      v.set(i * w, j * h, 0).applyMatrix4(m); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b);
      uv.push((X + (i + 0.5) * pw) / W, 1 - (Y + (0.5 - j) * ph) / H);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const base = { map, vertexColors: true, transparent: true, depthWrite: false };
  const mesh = new THREE.Mesh(g, lit ? new THREE.MeshStandardMaterial({ ...base, roughness: 0.7 }) : new THREE.MeshBasicMaterial({ ...base, toneMapped: false }));
  mesh.name = 'signs'; mesh.renderOrder = 1;
  mesh.userData.noBake = mesh.userData.noOutline = mesh.userData.ownPicture = true;
  return mesh;
}
const drop = (o) => { o.geometry.dispose(); if (o.material.map && o.material.map !== softMap()) o.material.map.dispose(); o.material.dispose(); };

/* ----------------------------------------------------------------- pack */

/**
 * Pack a finished, placed object. density: how sharp painted signs stay, in pixels per metre;
 * still: moving parts are merged as they stand; one: everything of the kit becomes this kind.
 */
export function pack(root, { density = 220, still = false, one = null } = {}) {
  const { kinds, rest } = sort(root, still, one), soft = [], signs = { lit: [], plain: [] }, other = [];
  for (const it of rest) {
    const [o] = it;
    if (o.userData.dynamic && !still) other.push(it);
    else if (isSoft(o)) soft.push(it);
    else if (isSign(o)) (o.material.isMeshStandardMaterial ? signs.lit : signs.plain).push(it);
    else other.push(it);
  }
  const made = [];
  if (soft.length) made.push(joinHalos(soft, root));
  for (const [k, list] of Object.entries(signs)) if (list.length > 1) made.push(joinSigns(list, k === 'lit', density)); else other.push(...list);
  rebuild(root, kinds, other);
  for (const m of made) root.add(m);
  for (const [o] of soft) if (o.geometry && !o.isSprite) o.geometry.dispose();
  for (const list of Object.values(signs)) if (list.length > 1) for (const [o] of list) drop(o);
  for (const [o] of other) if (o.userData.dynamic && !still && !o.isMesh) pack(o, { density });
  return root;
}

/* ----------------------------------------------------------------- thin */

const COLOR_STEPS = 6;
/** Merge the points of a geometry that fall into the same cell (and look the same way and colour): fewer triangles, same shape. */
function thinGeometry(g, cell) {
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, n = P.count, src = g.index ? g.index.array : null, count = src ? src.length : n;
  const cells = new Map(), looks = new Map(), at = new Uint32Array(n), look = new Uint32Array(n);
  const sum = [], out = { pos: [], nor: [], col: [], num: [], cell: [] };
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), key = (Math.round(x / cell) + 512) * 1048576 + (Math.round(y / cell) + 512) * 1024 + Math.round(z / cell) + 512;
    let c = cells.get(key);
    if (c === undefined) { c = sum.length; cells.set(key, c); sum.push([0, 0, 0, 0]); }
    const s = sum[c]; s[0] += x; s[1] += y; s[2] += z; s[3]++;
    at[i] = c;
    const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), r = C.getX(i), gr = C.getY(i), b = C.getZ(i);
    const side = (nx > 0.45 ? 2 : nx < -0.45 ? 0 : 1) * 9 + (ny > 0.45 ? 2 : ny < -0.45 ? 0 : 1) * 3 + (nz > 0.45 ? 2 : nz < -0.45 ? 0 : 1);
    const lk = (c * 27 + side) * 512 + Math.round(r * COLOR_STEPS) * 64 + Math.round(gr * COLOR_STEPS) * 8 + Math.round(b * COLOR_STEPS);
    let l = looks.get(lk);
    if (l === undefined) { l = out.num.length; looks.set(lk, l); out.num.push(0); out.nor.push(0, 0, 0); out.col.push(0, 0, 0); out.cell.push(c); }
    out.num[l]++; out.nor[l * 3] += nx; out.nor[l * 3 + 1] += ny; out.nor[l * 3 + 2] += nz; out.col[l * 3] += r; out.col[l * 3 + 1] += gr; out.col[l * 3 + 2] += b;
    look[i] = l;
  }
  const m = out.num.length, pos = new Float32Array(m * 3), nor = new Float32Array(m * 3), col = new Float32Array(m * 3), idx = [], seen = new Set();
  for (let l = 0; l < m; l++) {
    const s = sum[out.cell[l]], k = out.num[l], a = l * 3, d = Math.hypot(out.nor[a], out.nor[a + 1], out.nor[a + 2]) || 1;
    for (let j = 0; j < 3; j++) { pos[a + j] = s[j] / s[3]; nor[a + j] = out.nor[a + j] / d; col[a + j] = out.col[a + j] / k; }
  }
  for (let i = 0; i < count; i += 3) {
    const a = src ? src[i] : i, b = src ? src[i + 1] : i + 1, c = src ? src[i + 2] : i + 2;
    if (at[a] === at[b] || at[b] === at[c] || at[a] === at[c]) continue;
    const lo = Math.min(at[a], at[b], at[c]), key = lo === at[a] ? [at[a], at[b], at[c]] : lo === at[b] ? [at[b], at[c], at[a]] : [at[c], at[a], at[b]], id = (key[0] * 65536 + key[1]) * 65536 + key[2];
    if (seen.has(id)) continue;
    seen.add(id); idx.push(look[a], look[b], look[c]);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  o.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  o.setAttribute('color', new THREE.BufferAttribute(col, 3));
  o.setIndex(idx);
  return o;
}
/** thinGeometry for every kit mesh below root; cell in root's own metres. */
export function thin(root, cell = 0.01) {
  root.traverse((o) => {
    if (!kitKind(o) || o.userData.noBake) return;
    const g = thinGeometry(o.geometry, cell);
    o.geometry.dispose(); o.geometry = g;
  });
  return root;
}
