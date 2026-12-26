// Small life at the shop front, cheap enough for a phone and without allocations: fire, food in
// the air, steam, things that hang and swing, lights that glimmer, the cat's tail.
import { C, lerp, part, group, dynamic, box, cone, sph, sweep } from './shape.js';
import { pack } from './pack.js';

/** The meshes of soft light below o get a material of their own, so that their strength can change. */
export function ownLight(o) {
  const out = [];
  o.traverse((m) => { if (m.userData.halos) { m.material = m.material.clone(); m.material.name = 'own halo'; out.push(m.material); } });
  return out;
}

/** Lights that never burn quite evenly. */
export function glimmer(o, seed = 0) {
  const lights = ownLight(o);
  return (t) => { for (let i = 0; i < lights.length; i++) lights[i].opacity = 0.93 + 0.07 * Math.sin(t * 2.3 + seed + i) * Math.sin(t * 1.1 + seed * 2.7); };
}

/** Something that hangs from its origin and swings a little; its userData.update moves it. */
export function swinging(o, amount = 0.03, speed = 1.1, seed = 0) {
  const node = dynamic(group([o])), g = dynamic(group([node]));
  g.userData.update = (t) => { node.rotation.x = amount * Math.sin(t * speed + seed); node.rotation.z = amount * 0.4 * Math.sin(t * speed * 0.73 + seed); };
  return g;
}

/** What cooking() made, put on the cart at x, y, z: [object, (object, time) => void] each. */
export function cookingLife({ fires, tossed, steam }, x, y, z) {
  const list = [], add = (o, f) => { o.position.x += x; o.position.y += y; o.position.z += z; list.push([o, f]); };
  fires.forEach((o, i) => { const s = o.scale.y; add(o, (f, t) => { f.scale.y = s * (1 + 0.1 * Math.sin(t * 9 + i * 2) + 0.06 * Math.sin(t * 23 + i)); f.rotation.y = 0.12 * Math.sin(t * 3.1 + i); }); });
  const top = tossed.position.y + y;
  add(tossed, (o, t) => { const k = Math.abs(Math.sin(t * 2.4)); o.position.y = top + (k - 0.4) * 0.12; o.rotation.y = 0.5 * Math.sin(t * 1.2); });
  steam.forEach((o, i) => {
    const m = ownLight(o)[0], y0 = o.position.y + y;
    if (i) m.opacity = 0;
    add(o, (p, t) => { const k = (t * 0.32 + 0.5 + i / 2) % 1; p.position.y = y0 + (k - 0.5) * 0.6; m.opacity = Math.sin(k * Math.PI); });
  });
  return list;
}

// The street's ginger cat, sitting. 0.42 tall, faces +z.
export function cat() {
  const fur = 0xe8903c, dark = 0xc06a22, pale = 0xfdeed6;
  const g = group([
    part(sph(0.115, 14, 10), fur, 'soft', { p: [0, 0.13, 0], s: [0.95, 1.25, 1.05] }),
    part(sph(0.06, 10, 7), pale, 'soft', { p: [0, 0.15, 0.075], s: [1, 1.3, 0.7] }),
    part(sph(0.1, 14, 10), fur, 'soft', { p: [0, 0.33, 0.03], s: [1.1, 0.94, 1] }),
    part(sph(0.036, 8, 6), pale, 'soft', { p: [0, 0.305, 0.115], s: [1.4, 0.9, 0.7] }),
    part(sph(0.012, 6, 5), 0xe06a6a, 'soft', { p: [0, 0.322, 0.142] }),
  ], null, 'cat');
  for (const s of [-1, 1]) {
    g.add(part(cone(0.042, 0.085, 7), fur, 'soft', { p: [s * 0.062, 0.425, 0.03], r: [0, 0, -s * 0.2] }));
    g.add(part(sph(0.015, 7, 5), C.charcoal, 'gloss', { p: [s * 0.042, 0.35, 0.118] }));
    g.add(part(sph(0.036, 8, 6), pale, 'soft', { p: [s * 0.05, 0.03, 0.1], s: [1, 0.8, 1.3] }));
    g.add(part(box(0.05, 0.012, 0.012), dark, 'soft', { p: [s * 0.07, 0.395, 0.09], r: [0, s * 0.5, s * 0.4] }));
  }
  // the tail lies round her side and flicks
  const tail = dynamic(group([part(sweep([[0, 0, 0], [0.11, 0, 0.04], [0.13, 0.005, 0.16], [0.05, 0, 0.23]], { rx: (t) => lerp(0.034, 0.024, t), radial: 7, tubular: 12 }), dark, 'soft')], { p: [0.08, 0.03, -0.07] }), 'tail');
  g.add(tail);
  pack(g, { one: 'soft' });
  g.userData.update = (t) => { const k = Math.max(0, Math.sin(t * 0.9)); tail.rotation.y = -0.22 * k * (1 + Math.sin(t * 5)); };
  return g;
}
