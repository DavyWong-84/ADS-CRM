// People at the shop front: customers standing and sitting, the 头家. The customers are still
// figures, a whole group in one mesh; the 头家 keeps his joints and moves.
import { THREE, group, place } from './shape.js';
import { customer } from '../people.js';
import { boss } from '../looks.js';
import { pack, thin } from './pack.js';

// Fold a figure's legs forward at the hip so that it sits. Works on the baked model.
function sitDown(c, a = 1.35) {
  const fig = c.getObjectByName('figure'), box = new THREE.Box3().setFromObject(c.getObjectByName('head'));
  const hip = 0.36 * (box.min.y + 0.03), ca = Math.cos(a), sa = Math.sin(a);
  for (const m of fig.children) if (m.isMesh) {
    const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), dy = y - hip; if (dy >= 0 || Math.abs(pos.getX(i)) > 0.24) continue;
      const z = pos.getZ(i), ny = nor.getY(i), nz = nor.getZ(i);
      pos.setY(i, hip + dy * ca + z * sa); pos.setZ(i, -dy * sa + z * ca);
      nor.setY(i, ny * ca + nz * sa); nor.setZ(i, -ny * sa + nz * ca);
    }
  }
  const foot = c.getObjectByName('foot');
  if (foot) { const dy = foot.position.y - hip, z = foot.position.z; foot.position.y = hip + dy * ca + z * sa; foot.position.z = -dy * sa + z * ca; foot.rotation.x = -a; }
  return hip;
}

/**
 * One of the game's customers, standing where he is told to:
 * { type, seed, x, z, y, ry, mood, seat (stool height: sits on it), wave }
 */
function person({ type, seed, x = 0, y = 0, z = 0, ry = 0, mood = 'happy', seat = 0, wave = false }) {
  const c = customer(type, seed), u = c.userData, t = seed * 1.7;
  u.setMood(mood);
  for (let i = 0; i < 4; i++) u.update(t, 0.1);
  if (wave) { u.wave(); for (let i = 0; i < 12; i++) u.update(t, 0.033); }
  if (seat) y += seat - sitDown(c) + 0.075;
  return place(c, { p: [x, y, z], r: [0, ry, 0] });
}

/** Everybody in the list as one mesh. */
export function crowd(list, cell = 0.02) {
  const g = group(list.map((who) => { const p = person(who); p.updateMatrixWorld(true); return p; }), null, 'crowd');
  return thin(pack(g, { still: true, one: 'soft' }), cell);
}

/** The 头家, his hand raised to greet; `man` is another figure to use in his place. */
export function theBoss(outfit, { x, y = 0, z, ry = 0.3 }, man = null) {
  const b = man || boss(outfit), u = b.userData;
  if (!man) thin(b, 0.011);
  if (u.wave) u.wave();
  if (u.update) for (let i = 0; i < 26; i++) u.update(0.4, 1 / 60);
  const g = group([b], { p: [x, y, z], r: [0, ry, 0] }, 'boss');
  g.userData.update = u.update || (() => {});
  return g;
}
