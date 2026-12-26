// Small tools for putting a scene together: where things stand, and light laid on the floor.
import { THREE } from './shape.js';
import { haloMaterial } from './pack.js';

export const at = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.multiplyScalar(s); return o; };

// Stand an object on height y by its own lowest point.
const _box = new THREE.Box3(), _one = new THREE.Box3();
export function stand(o, x, y, z, ry = 0, s = 1) {
  o.scale.setScalar(s); o.rotation.y = ry; o.position.set(0, 0, 0); o.updateMatrixWorld(true);
  _box.makeEmpty();
  o.traverse((m) => { if (m.isMesh && m.material.blending !== THREE.AdditiveBlending) _box.union(_one.setFromObject(m)); });
  o.position.set(x, y - _box.min.y, z);
  return o;
}

/** Marks a part of a prize that keeps its place while the prize itself comes down: light on the floor, a plinth. */
export const stays = (o) => { o.userData.stays = true; return o; };

/**
 * A pool of light on the floor that belongs to a lamp which comes and goes: radius r, brightest
 * in the middle, falling off as the light painted into the ground does (corner.js).
 */
export function pool(color, r, strength, x, z, y = 0.012) {
  const pos = [x, y, z], uv = [0.5, 0.5], c = new THREE.Color(color), col = [c.r, c.g, c.b, strength], idx = [], n = 20, rings = 5;
  for (let j = 1; j <= rings; j++) for (let i = 0; i < n; i++) {
    const d = j / rings, a = (i / n) * Math.PI * 2;
    pos.push(x + Math.cos(a) * r * d, y, z + Math.sin(a) * r * d); uv.push(0.5, 0.5); col.push(c.r, c.g, c.b, strength * (1 - d * d) ** 2);
    const at = (k, m) => (k ? 1 + (k - 1) * n + (m % n) : 0);
    if (j > 1) idx.push(at(j - 1, i), at(j - 1, i + 1), at(j, i), at(j - 1, i + 1), at(j, i + 1), at(j, i)); else idx.push(0, at(1, i + 1), at(1, i));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, haloMaterial());
  Object.assign(m.userData, { halos: true, noBake: true, noOutline: true });
  return stays(m);
}
