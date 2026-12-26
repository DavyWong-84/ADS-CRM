// Tables with people at them, for the yard of the 大炒 and the hall of the 酒楼.
import { group } from './shape.js';
import { leanTable } from './decor-daichow.js';
import { marbleSet } from './shop.js';
import { crowd } from './folk.js';
import { at } from './placing.js';

// The seats of the table of each version: angles in degrees (0 = +z, going toward +x), how far
// from the middle a guest sits, how high.
const SEATS = [
  { angles: [28, 118, 205, 300], far: 0.76, high: 0.46 },
  { angles: [35, 100, 172, 245, 318], far: 1.0, high: 0.49 },
  { angles: [48, 105, 155, 205, 255, 312], far: 1.2, high: 0.53 },
];

/** Guests at a table: [seat number, type, seed, how far he turns away from the table's middle]. */
function guests(angles, far, high, x, z, list, y, s) {
  return list.map(([i, type, seed, turn = 0]) => {
    const a = angles[i] * Math.PI / 180;
    return { type, seed, x: x + Math.sin(a) * far * s, z: z + Math.cos(a) * far * s, y, ry: a + Math.PI + turn, seat: high * s };
  });
}

/** Tables of 桌椅 in version v: [x, z, guests] each, on height y, s times as large. */
export function feast(v, tables, { y = 0, s = 1 } = {}) {
  const g = group([], null, 'feast'), who = [], { angles, far, high } = SEATS[v], table = leanTable(v);
  for (const [x, z, list] of tables) { g.add(at(table.clone(), x, y, z, 0, s)); who.push(...guests(angles, far, high, x, z, list, y, s)); }
  g.add(crowd(who, 0.026));
  return g;
}

/** The marble tables of the 茶室, as long as there is nothing better: [x, z, chairs' angles, guests]. */
export function marbleTables(tables, { y = 0, s = 1 } = {}) {
  const g = group([], null, 'feast'), who = [];
  tables.forEach(([x, z, angles, list], i) => { g.add(at(marbleSet(angles.map((a) => a * Math.PI / 180), i + 1), x, y, z, 0, s)); who.push(...guests(angles, 0.68, 0.47, x, z, list, y, s)); });
  g.add(crowd(who, 0.026));
  return g;
}
