// 酒楼: the house is gone, a palace stands in its place; the old stall has the place of honour at
// the door. See hawker.js for what a venue is.
import { C, withTolerance, part, group, glow, cyl, rbox, sph, lathe } from './shape.js';
import { FRONT_Z, WHEN } from './walls.js';
import { corner } from './corner.js';
import { cart, cooking, ware } from './cart.js';
import { palace, PALACE as B } from './palace.js';
import { nameBoard } from './shop.js';
import { lantern, flowerStand, kumquat, lionDance, ropeStands } from './festive.js';
import { crowd, theBoss } from './folk.js';
import { leaner } from './decor.js';
import { feast, marbleTables } from './feast.js';
import { signOnCart } from './hawker.js';
import { at, stand, stays, pool } from './placing.js';
import { cookingLife, swinging, cat } from './life.js';
import { firework } from './sky.js';
import { thin } from './pack.js';

const X = 1.45, Z = FRONT_Z + 0.2, CART = [-3.2, 0.9], HALL = B.podium + 0.005, PLINTH = 0.405;

// Everything stands further away here than in the other venues.
const far = (id, v) => leaner(id, v, 0.02), coarse = (make) => withTolerance(0.006, make);

// Until the big lamp comes: three plain globes on their wires.
function hallLamps() {
  const g = group([], null, 'globes');
  for (const [x, y] of [[-0.95, -1.25], [0, -0.95], [0.95, -1.25]]) {
    g.add(part(cyl(0.012, 0.012, -y, 6), 0x2a1a1a, 'soft', { p: [x, y / 2, 0] }), part(cyl(0.05, 0.07, 0.07, 12), C.gold, 'gloss', { p: [x, y, 0] }), part(sph(0.17, 16, 12), 0xffe9b8, 'glow', { p: [x, y - 0.17, 0] }));
    g.add(glow(0xffc070, 1.1, 0.4, { p: [x, y - 0.17, 0.1] }));
  }
  return g;
}
// The place kept free beside the door for the treasure of the house.
function plinth() {
  return group([
    part(rbox(1.5, 0.12, 0.9, 0.03, 1), 0xb9a88e, 'soft', { p: [0, 0.06, 0] }), part(rbox(1.3, 0.24, 0.72, 0.03, 1), 0xd8c9ae, 'soft', { p: [0, 0.22, 0] }), part(rbox(1.42, 0.07, 0.82, 0.02, 1), 0xe8dcc4, 'soft', { p: [0, 0.37, 0] }),
    part(lathe([[0, 0], [0.13, 0], [0.13, 0.02], [0, 0.03]], 4), C.gold, 'gloss', { p: [0, 0.22, 0.36], r: [Math.PI / 2, 0, 0] }),
  ], null, 'plinth');
}

export async function restaurant(have, man, breathe) {
  const T = WHEN.evening, still = group([], null, 'restaurant'), [cx, cz] = CART;
  still.add(corner({ when: 'evening', yard: false, treeAt: [9.6, -8.4], lampAt: -4.75, bikeAt: [-6.2, -0.9], pools: [[X, 1.6, 5.4, 0xffb060, 0.8], [cx + 0.3, 1.8, 3.0, 0xffa050, 1.2], [X + 3.4, 1.4, 3.4, 0xffb060, 0.7]] }));
  await breathe();
  still.add(at(thin(coarse(() => palace(T)), 0.016), X, 0, Z), at(nameBoard('一锅端酒楼', { h: 1.0, w: 5.02, fill: 0.78, gap: 0.07, board: 0x1b1315, coins: true, silk: true, lit: true, px: 220 }), X, B.signY, Z + 0.2));
  await breathe();
  // the stall it all began with, with the sign and the lights it had
  const stall = at(coarse(() => cart()), cx, 0, cz), A = stall.userData.anchors;
  still.add(stall, at(thin(coarse(() => ware(3)), 0.016), cx, 0, cz));
  if ('hawker-3' in have) { const s = signOnCart(have['hawker-3'], A, far); s.position.x += cx; s.position.z += cz; still.add(s); }
  if ('hawker-9' in have) still.add(at(far('hawker-9', have['hawker-9']), cx, A.lights[1], cz + A.lights[2]));
  await breathe();
  const six = have['daichow-6'];
  still.add(six === undefined
    ? marbleTables([[X - 1.25, Z - 2.4, [100, 172, 245], [[2, 'auntie', 2, -0.2], [1, 'uncle', 3, 0.1]]], [X + 1.6, Z - 2.0, [100, 172, 245], [[1, 'grandma', 2, 0.2], [2, 'student', 6, -0.2]]]], { y: HALL })
    : feast(six, [[X - 1.3, Z - 2.35, [[3, 'auntie', 2, -0.2], [2, 'uncle', 3, 0.1]]], [X + 1.6, Z - 2.0, [[1, 'office', 5, 0.3], [2, 'grandma', 2, 0.2], [3, 'student', 6, -0.2]]]], { y: HALL, s: six === 2 ? 0.85 : 0.95 }));
  still.add(at(kumquat(3), X - 1.38, B.podium, Z + 1.15, 0, 1.05), at(kumquat(4), X + 1.38, B.podium, Z + 1.15, 0, 1.05));
  await breathe();

  const fire = cooking(), chief = theBoss('fortune', { x: cx + 2.15, z: cz + 0.35, ry: 0.3 }, man), pet = at(cat(), cx + 1.3, 0, cz + 1.3, 0.4, 1.15);
  const count = (h) => ['restaurant-3', 'restaurant-6', 'restaurant-9'].filter((id) => id in h).length;
  const bursts = [[-0.72, 0.8, 2.1, 0xff6a86, 3], [-0.3, 0.9, 1.3, 0xffd060, 5], [0.86, 0.83, 1.6, 0x6fd8ff, 7]].map(([u, v, r, color, seed]) => ({ object: firework(r * 2.2, color, seed), u, v, d: 80 }));

  return {
    still,
    prize(id, v) {
      if (id === 'restaurant-3') {
        if (v === null) return at(group([hallLamps()]), X - 0.15, 5.5, Z - 1.5);
        // the smaller ones hang lower, or the beam of the door would hide them; all a little to the
        // right, so that the wall behind stays free
        const [x, low, size] = [[0.62, 0.72, 1.05], [0.35, 0.32, 0.85], [0.1, 0.15, 0.85]][v];
        const g = at(group([swinging(leaner(id, v, v === 2 ? 0.018 : 0.006), 0.012, 0.8)]), X + x, 5.5 - low, Z - 1.5, 0, size);
        g.add(part(cyl(0.012, 0.012, low / size, 6), 0x2a1a1a, 'soft', { p: [0, low / size / 2, 0] }));
        return g;
      }
      if (id === 'restaurant-9') return v === null ? null : at(group([leaner(id, v, 0.018)]), X - 2.1, [2.3, 2.28, 2.24][v], Z - B.depth + 0.12, 0, [1.1, 1.0, 0.7][v]);
      if (v === null) return at(plinth(), X + 3.3, 0, 0.9, 0.1);
      const g = stand(group([leaner(id, v, 0.018)]), X + 3.3, v === 2 ? 0 : PLINTH, 0.9, 0.1, [1.15, 0.95, 0.95][v]);
      if (v < 2) g.add(at(stays(plinth()), 0, -g.position.y / g.scale.x, 0, 0, 1 / g.scale.x));
      g.add(pool([0xc88838, 0xa8743c, 0x4f9a90][v], 2.1, 0.26 + v * 0.06, 0, 0.9, (0.016 - g.position.y) / g.scale.x));
      return g;
    },
    extras(n) {
      return [String(n), () => {
        const g = group([]), who = [{ type: 'tourist', seed: 3, x: X + 0.4, z: Z + 1.0, y: B.podium, ry: 0.2, wave: true }], red = (x, y, z, s, halo) => g.add(at(lantern(s, halo), x, y, z));
        for (const x of n ? [-4.15, -2.35, 2.75, 4.45] : [-2.35, 2.75]) red(X + x, B.eaveY - 0.35, Z + 1.0, 1.25, 0.5);
        if (n > 1) for (const x of [B.cols[0], B.cols[2]]) for (const d of [0.45, 1.25]) red(X + x + d, B.floor2 + 0.1, Z + 0.95, 0.72, 0.35);
        for (let i = 0; i < n; i++) g.add(at(thin(flowerStand(2 + i), 0.024), X + 1.72, 0, Z + 3.5 + i * 1.2, 0.25, 1.05));
        if (n > 1) for (const s of [-1, 1]) g.add(at(ropeStands(0, [2.7, 3.9, 5.1, 6.3]), X + s * 1.1, 0, Z));
        if (n > 0) who.push({ type: 'office', seed: 9, x: X - 0.35, z: 2.0, ry: 0.9 });
        if (n > 1) who.push({ type: 'kid', seed: 4, x: X + 0.4, z: 2.35, ry: -0.3 });
        g.add(crowd(who, 0.026));
        if (n > 2) g.add(at(thin(lionDance(), 0.032), 0.15, 0, 7.3, 0.9, 1.05));
        return g;
      }];
    },
    lamps(h) {
      const n = count(h), lamp = h['restaurant-3'], wall = h['restaurant-9'];
      return [
        [0xffd9a0, 34 + (lamp === undefined ? 0 : 10 + lamp * 5) + (wall === undefined ? 0 : 2 + wall * 2), 11, X, 4.2, Z - 1.6],
        [0xffc890, 25 + n * 5, 11, X, 3.4, 3.2],
        [0xffb878, 20, 6, cx + 0.3, 2.2, 2.4],
        [0xffb070, 8 + n * 2 + (h['restaurant-6'] === undefined ? 0 : 2), 7, X + 3.0, 3.2, 2.2],
      ];
    },
    light: (h) => ({ hemi: 0.87 + count(h) * 0.06, key: 0.95 + count(h) * 0.05 }),
    // the fireworks are for a house that has everything
    sky(h) { for (const b of bursts) b.object.visible = count(h) === 3; },
    move(t) { for (let i = 0; i < bursts.length; i++) bursts[i].object.userData.burst((t * 0.27 + 0.62 + i * 0.37) % 1); },
    alive: [...cookingLife(fire, cx, 0, cz), [chief], [pet]],
    inSky: bursts,
  };
}
restaurant.look = { style: 'night', when: 'evening', fog: 0x5a3560, fogFar: 44, hill: 0.3, cam: { w: 11.7, x: 0.8, y: 4.95 } };
restaurant.focus = {
  'restaurant-3': { x: X + 0.25, y: 4.35, z: Z - 1.5, w: 2.9 },
  'restaurant-6': { x: X + 3.3, y: 1.0, z: 0.9, w: 3.1 },
  'restaurant-9': { x: X - 2.1, y: 2.3, z: Z - B.depth, w: 3.7 },
};
