// 茶室: the same house in the morning, done up, its doors open. See hawker.js for what a venue is.
import { group } from './shape.js';
import { FRONT_Z, PAVE_Y, WHEN } from './walls.js';
import { corner } from './corner.js';
import { cart, cooking, ware } from './cart.js';
import { shophouse, shopAwning, nameBoard, marbleSet, HOUSE as H } from './shop.js';
import { flowerStand } from './festive.js';
import { crowd, theBoss } from './folk.js';
import { leaner } from './decor.js';
import { at, stand } from './placing.js';
import { cookingLife, swinging, cat } from './life.js';
import { clouds } from './sky.js';

// Guests on the bentwood chairs of a table at x, z: [angle, type, seed, turn].
const SEAT = 0.68;
const guestsAt = (x, z, list, y = 0) => list.map(([a, type, seed, ry]) => ({ type, seed, x: x + Math.sin(a) * SEAT, z: z + Math.cos(a) * SEAT, y, ry, seat: 0.47 }));

export async function kopitiam(have, man, breathe) {
  const T = WHEN.morning, still = group([], null, 'kopitiam');
  still.add(corner({ when: 'morning' }));
  await breathe();
  still.add(at(shophouse('kopi', T, { shade: true }), 0, PAVE_Y, FRONT_Z), at(shopAwning(1.95, 0.36, true), 0, PAVE_Y + H.awningY, FRONT_Z));
  still.add(at(nameBoard('一锅端茶室', { h: 0.66 }), 0, PAVE_Y + H.signY + 0.04, FRONT_Z + 0.02));
  await breathe();
  still.add(at(cart({ roof: false, day: true }), -1.0, PAVE_Y, -0.95), at(ware(2), -1.0, PAVE_Y, -0.95));
  // tables inside, and one out in the morning sun
  still.add(at(marbleSet([0.3, 2.2, 4.4], 3), 1.32, PAVE_Y + 0.014, -3.1), at(marbleSet([1.0, 3.6], 5), 1.4, PAVE_Y + 0.014, -4.9), at(marbleSet([-1.4, 1.7, 3.05], 1), 2.95, 0, 0.95));
  await breathe();
  const fire = cooking({ day: true }), chief = theBoss('apron', { x: 1.02, z: -0.2, ry: 0.2 }, man), pet = cat();
  pet.scale.setScalar(1.15);

  return {
    still,
    prize(id, v) {
      if (v === null) return null;
      if (id === 'kopitiam-3') return wallPicture(v);
      if (id === 'kopitiam-9') return stand(leaner(id, v), 1.95, PAVE_Y, -2.1, 0.1);
      // the wall fan hangs on the middle pier, the others from the awning's beam
      if (v === 0) return at(group([leaner(id, v)]), 0.42, PAVE_Y + 1.62, FRONT_Z + 0.03, 0.2, 1.15);
      return at(group([swinging(leaner(id, v), 0.012, 0.9)]), 1.12, PAVE_Y + H.AH - 0.3, FRONT_Z + 1.35);
    },
    extras(n, h) {
      const cakes = 'kopitiam-9' in h;
      return [`${n}${cakes}`, () => {
        const g = group([]), who = guestsAt(2.95, 0.95, [cakes ? [-1.4, 'uncle', 3, 1.1] : [1.7, 'uncle', 3, -0.8]]); // he must not sit in front of the cakes
        // the flowers of the opening stand for a while, then tables and guests take their place
        if (n < 2 && !cakes) g.add(at(flowerStand(5), 1.98, 0, -1.2, 0.1, 1.12));
        if (n < 1) g.add(at(flowerStand(2), -3.0, 0, 0, 0.2, 1.12));
        if (n < 1) who.push({ type: 'auntie', seed: 2, x: -1.6, z: 0.42, ry: 1.2 }); else who.push({ type: 'rider', seed: 4, x: -1.75, z: 0.35, ry: 1.2 }, { type: 'auntie', seed: 2, x: -2.5, z: 0.55, ry: 1.1 });
        if (n > 1) { g.add(at(marbleSet([-1.5, 1.6], 2), 1.0, 0, 2.95)); who.push(...guestsAt(1.0, 2.95, [[-1.5, 'office', 5, 1.0]])); }
        if (n > 2) who.push(...guestsAt(1.0, 2.95, [[1.6, 'grandma', 2, -0.7]]));
        g.add(crowd(who));
        return g;
      }, () => { if (n < 1) at(pet, -2.62, 0, -0.2, 0.7); else at(pet, -1.55, 0, 1.25, 0.7); }];
    },
    lamps(h) {
      const fan = h['kopitiam-6'] === 2, cakes = h['kopitiam-9'] === 2;
      return [[0xffe2b0, 7 + (cakes ? 3 : 0), 6, 0.6, 2.2, -2.6], [0xffc878, fan ? 5 : 0, 4, 1.12, 1.85, -0.6]];
    },
    light: () => ({ hemi: 0.95, key: 0.95, keyPos: [6.5, 7.2, 6.0] }),
    alive: [...cookingLife(fire, -1.0, PAVE_Y, -0.95), [chief], [pet]],
    inSky: [{ object: clouds([[-6.9, -1.7, 5.4], [9.5, -1.6, 4.0], [-1.5, 6.0, 4.6], [7.5, 11.5, 5.6], [-8.5, 15, 4.4]]), u: 0, v: 1, d: 90 }],
  };
}

/** The picture on the upstairs wall, also when the house is the 大炒. */
export function wallPicture(v) {
  const [x, y, z] = H.wallSpot;
  return at(group([leaner('kopitiam-3', v)]), x, PAVE_Y + y, FRONT_Z + z + 0.03);
}
kopitiam.look = { style: 'day', when: 'morning', fog: 0xf7e6c8, fogFar: 60, hill: 0.2, cam: { w: 7.3, x: 0.42, y: 3.22 } };
kopitiam.focus = {
  'kopitiam-3': { x: 1.22, y: 4.95, z: -2.3, w: 2.5 },
  'kopitiam-6': { x: 1.1, y: 2.0, z: -1.4, w: 2.7 },
  'kopitiam-9': { x: 2.0, y: 1.15, z: -1.75, w: 2.7 },
};
