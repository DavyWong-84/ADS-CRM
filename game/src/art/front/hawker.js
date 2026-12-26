// 炒档: the stall in the evening, in front of a shophouse that stands empty.
//
// Every venue is a function (have, man, breathe) -> what front.js needs of it:
//   still        what never changes, packed
//   prize(id, v) one of its three prizes in version v with all that belongs to it (light on the
//                floor, the customers on its seats), at its place; v null: what is there instead
//   extras(n, have) what comes and goes with the number of prizes: [key, () => object]
//   lamps(have)  its real lights, always the same number: [colour, strength, reach, x, y, z]
//   light(have)  { hemi, key, keyPos? } for the light of the whole scene
//   sky(have)    (optional) shows and hides things in the sky; move(time) (optional) moves them
//   inSky        (optional) things in the sky, placed on the picture: { object, u, v, d }
//   alive        moving things: [object, (object, time) => void]; they are added to the scene
import { part, group, cyl } from './shape.js';
import { FRONT_Z, KERB_Z, PAVE_Y, WHEN } from './walls.js';
import { corner } from './corner.js';
import { cart, cooking, ware, gas } from './cart.js';
import { shophouse } from './shop.js';
import { crowd, theBoss } from './folk.js';
import { leaner } from './decor.js';
import { at, stand, pool } from './placing.js';
import { cookingLife, swinging, cat } from './life.js';

const CART = [-0.95, 0, 0], SEATS = 2.62;

/** The stall's sign on the roof of a cart whose middle is at the origin; made by `build`. */
export function signOnCart(v, { sign }, build = leaner) {
  const g = group([], { p: [0, sign.y, sign.z] }, 'sign'), s = build('hawker-3', v);
  if (v === 0) { // the first sign has only a rope: it gets a bamboo bar above the roof
    for (const k of [-0.95, 0.95]) g.add(part(cyl(0.026, 0.03, 0.98, 8), 0xc9a45c, 'soft', { p: [k, 0.47, 0] }));
    g.add(part(cyl(0.026, 0.026, 2.1, 8), 0xc9a45c, 'soft', { p: [0, 0.9, 0], r: [0, 0, Math.PI / 2] }));
    g.add(at(s, 0.07, 0.86, 0.05));
  } else g.add(stand(s, 0.12, -0.015, 0.06, 0, v === 2 ? 1.12 : 1.18)); // a little to the right, clear of the neighbour's name board
  return g;
}

// Where the guests sit round the seats of each version: [x, z, stool height].
const STOOLS = [
  [[-0.6, 0.12, 0.44], [0.6, 0.12, 0.44]],
  [[-0.8, 0.2, 0.44], [0.8, 0.14, 0.44], [-0.22, 0.82, 0.44], [0.3, -0.8, 0.44]],
  [0.35, 1.32, 2.55, 3.75, 5.3].map((a) => [Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0.51]),
];
const GUESTS = [
  [[1, 'office', 5, -0.75]],
  [[3, 'auntie', 2, 0.1], [1, 'office', 5, -0.85]],
  [[0, 'office', 5, -0.9], [2, 'auntie', 2, 1.0]],
];
function seats(v) {
  const g = group([leaner('hawker-6', v)], { p: [SEATS, 0, v === 2 ? -0.05 : 0.3] }, 'seats');
  const who = GUESTS[v].map(([i, type, seed, ry]) => ({ type, seed, x: STOOLS[v][i][0], z: STOOLS[v][i][1], seat: STOOLS[v][i][2], ry }));
  if (v === 2) who.push({ type: 'kid', seed: 4, x: 0.2, z: 1.25, ry: -0.5, wave: true });
  g.add(crowd(who), pool(0xc8602c, 2.0, 0.3 + v * 0.06, 0, 0.3));
  return g;
}

export async function hawker(have, man, breathe) {
  const T = WHEN.night, [cx, , cz] = CART, still = group([], null, 'hawker');
  still.add(corner({ when: 'night', bay: true, pools: [[-0.5, 0.9, 2.9, 0xffa050, 1.5]] }));
  await breathe();
  still.add(at(shophouse('old', T), 0, PAVE_Y, FRONT_Z));
  await breathe();
  const stall = at(cart(), cx, 0, cz), A = stall.userData.anchors;
  still.add(stall, at(gas(), cx - 1.0, 0, -0.95, 0, 1.1));
  await breathe();
  const fire = cooking(), chief = theBoss('singlet', { x: cx + 2.12, z: 0.1, ry: 0.2 }, man), pet = cat();
  pet.scale.setScalar(1.15);

  // how far the stall has come, 0 .. 2.6: the light of the whole corner follows it
  const glowUp = (h) => ('hawker-3' in h ? 1 : 0) + ('hawker-9' in h ? 1 + (h['hawker-9'] - 1) * 0.6 : 0);
  return {
    still,
    prize(id, v) {
      if (v === null) return null;
      if (id === 'hawker-3') { const g = signOnCart(v, A); g.position.x += cx; g.add(pool(0xb85a30, 2.4, 0.2 + 0.08 * v, 0, 1.6, 0.012 - A.sign.y)); return g; }
      if (id === 'hawker-6') return seats(v);
      const g = group([swinging(leaner('hawker-9', v))], { p: [cx, A.lights[1], cz + A.lights[2]] }, 'lights');
      g.add(pool(0xc87838, 3.0, 0.16 + 0.14 * v, 0, 1.0, 0.014 - A.lights[1]));
      return g;
    },
    extras(n, h) {
      const nine = h['hawker-9'], seated = 'hawker-6' in h;
      return [`${n}${nine ?? '-'}${seated}`, () => {
        // the first uncle is there from the first evening and comes back every time
        const queue = [{ type: 'uncle', seed: 3, x: cx + (nine === undefined ? -0.75 : -0.1), z: 1.12, ry: 1.7 }];
        if (nine !== undefined) queue.push({ type: 'student', seed: 6, x: cx - 0.8, z: 1.25, ry: 1.5 });
        if (nine > 0) queue.push({ type: 'grandma', seed: 2, x: cx - 1.46, z: 1.4, ry: 1.35 });
        return group([crowd(queue), at(ware(n), cx, 0, cz)]);
      }, () => { if (seated) at(pet, 0.72, 0, 0.95, 0.5); else at(pet, 1.62, PAVE_Y + 0.03, KERB_Z - 0.2, 0.5); }];
    },
    lamps(h) {
      const g = glowUp(h), sign = h['hawker-3'], nine = h['hawker-9'], v6 = h['hawker-6'];
      return [
        [0xffb878, 9 + g * 6 + (nine === undefined ? 0 : 4 + 5 * nine), 7.5, cx + 0.25, 2.15, 1.5 + g * 0.2],
        [0xff7a2e, 6, 3.2, cx + 0.8, 1.35, 0.6],
        [sign === 2 ? 0xffa080 : 0xffc07a, sign === undefined ? 0 : 5 + 4 * sign, 4.5, cx, 4.1, 1.6],
        [0xffb070, v6 === undefined ? 0 : 8 + (v6 === 2 ? 3 : 0), 4.2, SEATS - 0.1, 2.6, 2.1],
      ];
    },
    light: (h) => ({ hemi: 0.44 + glowUp(h) * 0.13, key: 0.4 + glowUp(h) * 0.17 }),
    alive: [...cookingLife(fire, cx, 0, cz), [chief], [pet]],
  };
}
hawker.look = { style: 'night', when: 'night', fog: 0x2a2350, fogFar: 44, hill: 0.34, cam: { w: 7.3, x: 0.42, y: 3.22 } };
hawker.focus = {
  'hawker-3': { x: -0.9, y: 3.85, z: 0.5, w: 3.4 },
  'hawker-6': { x: 2.65, y: 1.1, z: 0.2, w: 3.3 },
  'hawker-9': { x: -0.95, y: 2.5, z: 1.1, w: 3.9 },
};
