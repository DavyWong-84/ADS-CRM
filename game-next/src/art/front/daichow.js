// 大炒: the same house at night, two woks and a yard full of tables. See hawker.js for what a
// venue is.
import { withTolerance, part, group, box } from './shape.js';
import { FRONT_Z, PAVE_Y, WHEN, WARM, PARTY, stringBetween, festoonBulb } from './walls.js';
import { corner } from './corner.js';
import { cart, cooking, ware } from './cart.js';
import { shophouse, shopAwning, yardRoof, nameBoard, HOUSE as H } from './shop.js';
import { crowd, theBoss } from './folk.js';
import { leaner } from './decor.js';
import { feast, marbleTables } from './feast.js';
import { wallPicture } from './kopitiam.js';
import { at, stand, pool } from './placing.js';
import { cookingLife, cat } from './life.js';
import { moon } from './sky.js';

const YARD = 4.62, SIGN = [-0.15, PAVE_Y + H.signY + 0.05, FRONT_Z + 0.04], TABLES = [2.2, 1.6];

// Who sits where, for each version of the tables: [x, z, [seat, type, seed, turn] ...].
const DINNER = [
  [
    [-1.75, 1.35, [[3, 'grandma', 2, -0.2], [1, 'student', 6, 0.3]]], [4.7, 0.8, [[1, 'office', 5, 0.3], [2, 'auntie', 2, -0.1]]], [1.15, 3.9, [[2, 'rider', 4, -0.2]]],
    [5.7, 4.2, [[2, 'tourist', 3, 0.1], [1, 'uncle', 8, 0.3]]], [5.7, -1.8, [[2, 'office', 9, 0]]], [3.7, -3.2, [[2, 'uncle', 11, 0.1], [1, 'grandma', 5, 0.3]]],
  ], [
    [-1.75, 1.45, [[3, 'grandma', 2, -0.25], [1, 'student', 6, 0.3]]], [4.85, 0.75, [[1, 'office', 5, 0.35], [3, 'auntie', 2, -0.2], [2, 'uncle', 3, 0.1]]], [1.25, 4.2, [[3, 'rider', 4, -0.25], [1, 'kid', 4, 0.3]]],
    [5.2, 4.2, [[2, 'tourist', 3, 0.1], [1, 'uncle', 8, 0.3]]], [5.75, -1.9, [[3, 'office', 9, -0.2], [2, 'auntie', 7, 0.1], [1, 'student', 8, 0.3]]], [3.75, -3.6, [[2, 'uncle', 11, 0.2], [1, 'grandma', 5, 0.3], [3, 'tourist', 9, 0]]],
  ], [
    [-2.0, 1.75, [[4, 'grandma', 2, -0.1], [3, 'student', 6, 0.1]]], [5.2, 1.1, [[1, 'office', 5, 0.2], [3, 'auntie', 2, -0.1], [2, 'uncle', 3, 0.1]]], [1.3, 4.4, [[4, 'rider', 4, -0.1], [3, 'kid', 4, 0], [1, 'auntie', 9, 0.2]]],
    [5.5, 4.5, [[2, 'tourist', 3, 0.1]]], [5.1, -2.7, [[3, 'office', 9, 0], [2, 'uncle', 11, 0.1], [4, 'student', 8, 0]]],
  ],
];
// Before that the marble tables of the 茶室 do.
const EARLIER = [
  [-1.75, 1.5, [100, 245], [[1, 'grandma', 2, -0.25]]], [4.6, 0.9, [100, 172, 245], [[0, 'office', 5, 0.3], [1, 'uncle', 3, 0.1]]], [1.5, 3.9, [100, 245, 330], [[1, 'student', 6, -0.2]]], [4.9, -2.2, [100, 200, 300], []],
];

export async function daichow(have, man, breathe) {
  const T = WHEN.night, still = group([], null, 'daichow');
  still.add(corner({ when: 'night', yard: false, treeAt: [8.6, -7.6], pools: [[-0.8, 1.2, 3.8, 0xffa050, 1.5], [4.4, -1.4, 4.0, 0xffc070, 1.8], [3.0, 2.4, 4.0, 0xffa050, 0.8]] }));
  await breathe();
  still.add(at(shophouse('dai', T), 0, PAVE_Y, FRONT_Z), at(shopAwning(1.95, 0.36), 0, PAVE_Y + H.awningY, FRONT_Z), at(yardRoof(T, { y: 3.8 }), YARD, 0, FRONT_Z + 1.75));
  if ('kopitiam-3' in have) still.add(wallPicture(have['kopitiam-3']));
  await breathe();
  still.add(at(withTolerance(0.005, () => cart({ roof: false, woks: 2 })), -1.0, PAVE_Y, -0.95), at(withTolerance(0.005, () => ware(3, 2)), -1.0, PAVE_Y, -0.95));
  still.add(stringBetween([-2.45, 2.72, -0.3], [2.45, 2.72, -0.3], 0.16, 15, festoonBulb(WARM, 0.05, 0.36)), stringBetween([2.5, 3.0, -0.5], [6.75, 3.0, -0.5], 0.16, 13, festoonBulb(WARM, 0.05, 0.36)));
  await breathe();
  const fire = cooking({ woks: 2 }), chief = theBoss('batik', { x: 1.05, z: -0.15, ry: 0.2 }, man), pet = cat(), count = (h) => ['daichow-3', 'daichow-6', 'daichow-9'].filter((id) => id in h).length;
  at(pet, 1.7, 0, 1.25, 0.4, 1.15);

  return {
    still,
    prize(id, v) {
      if (id === 'daichow-9') { // until the big sign comes: a small painted board
        if (v === null) return at(group([nameBoard('一锅端大炒', { h: 0.44, board: 0x7a2a1c, silk: false })]), SIGN[0] + 0.15, SIGN[1] - 0.02, SIGN[2] - 0.02);
        if (v < 2) return at(group([leaner(id, v)]), SIGN[0], SIGN[1] + (v ? 0 : 0.18), SIGN[2] + (v ? 0 : 0.13), 0, 1.12);
        // the great sign has two storeys: it stands before the wall, just above the awning, on four arms
        const g = at(group([leaner(id, v, 0.016)]), SIGN[0] + 0.25, 4.42, FRONT_Z + 0.75, 0, 0.92);
        for (const x of [-1.42, 1.42]) for (const y of [-0.45, 0.7]) g.add(part(box(0.05, 0.05, 0.85), 0x6d7480, 'metal', { p: [x, y, -0.36] }));
        return g;
      }
      if (id === 'daichow-3') {
        if (v === null) return null;
        const g = stand(group([leaner(id, v, v === 2 ? 0.018 : 0.01)]), v === 2 ? 2.8 : 2.42, 0, v === 2 ? 0 : 0.1, 0.2);
        if (v) g.add(pool(0x3f8f98, 1.8 + v * 0.4, 0.2 + v * 0.12, 0, 0.9, 0.014 - g.position.y));
        return g;
      }
      const g = v === null ? marbleTables(EARLIER) : feast(v, DINNER[v]);
      for (const o of g.children) { o.position.x -= TABLES[0]; o.position.z -= TABLES[1]; }
      if (v !== null) g.add(pool(0xb86a30, 4.6, 0.16 + v * 0.07, 0.6, 0.6));
      return at(g, TABLES[0], 0, TABLES[1]);
    },
    extras(n, h) {
      const late = 'daichow-6' in h;
      return [`${n}${late}`, () => {
        const g = group([]);
        if (n > 0) g.add(stringBetween([2.5, 4.9, -1.9], [8.6, 4.7, -2.0], 0.5, 12, festoonBulb(PARTY, 0.075, 0.5)));
        if (n > 1) g.add(stringBetween([2.5, 6.0, -2.0], [9.2, 5.6, -5.0], 0.7, 13, festoonBulb(PARTY, 0.085, 0.6)));
        if (!late) g.add(crowd([{ type: 'rider', seed: 9, x: -0.35, z: 0.45, ry: 2.6 }])); // somebody always orders at the woks
        return g;
      }];
    },
    lamps(h) {
      const n = count(h), tank = h['daichow-3'], tables = h['daichow-6'], sign = h['daichow-9'];
      return [
        [0xffb878, 15 + n * 2 + (sign === undefined ? 0 : 1 + sign * 3), 9, 0.2, 2.6, 1.5],
        [0xff7a2e, 8, 3.6, -0.4, 1.4, -0.2],
        [0xffd9a0, 20 + n * 2, 8, YARD, 2.8, -1.2],
        [tank === 2 ? 0xe8d8a8 : 0xffc890, 9 + n * 2 + (tables === undefined ? 0 : 2 + tables * 2), 7, 3.0, 2.8, 3.6],
      ];
    },
    light: (h) => ({ hemi: 0.7 + count(h) * 0.05, key: 0.82 + count(h) * 0.06 }),
    alive: [...cookingLife(fire, -1.0, PAVE_Y, -0.95), [chief], [pet]],
    inSky: [{ object: moon(), u: 0.62, v: 0.8, d: 70 }],
  };
}
daichow.look = { style: 'night', when: 'night', fog: 0x2a2350, fogFar: 44, hill: 0.27, cam: { w: 9.2, x: 2.1, y: 3.6 } };
daichow.focus = {
  'daichow-3': { x: 2.55, y: 1.25, z: 0.1, w: 3.5 },
  'daichow-6': { x: 4.8, y: 0.85, z: 0.8, w: 3.8 },
  'daichow-9': { x: SIGN[0], y: SIGN[1] + 0.35, z: SIGN[2] + 0.2, w: 4.4 },
};
