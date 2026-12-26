// 阵型: five ways to set out the counter of a venue. A table first, then where everything stands in each
// of them. The rules of the game know nothing of this: a layout only decides where the fingers go.
//   save.layouts   { hawker: 'sides' }   per venue; none = the two rows everybody starts with
import { D, STATION_WIDTH, stationLayout, trayColumns, trayWidth } from '../art/dims.js';
import { cameTo } from './save.js';

/** from: the level that brings it (none = there from the start). In the order they are given, in levels that bring nothing else. */
export const LAYOUTS = {
  rows: { name: '两排' },
  sides: { name: '左右开弓', from: 'hawker-11' },
  between: { name: '前后夹', from: 'hawker-14' },
  three: { name: '三排', from: 'hawker-18' },
  around: { name: '围炉', from: 'hawker-21' },
};
export const LAYOUT_IDS = Object.keys(LAYOUTS);

export const layoutOpen = (save, id, data) => Object.hasOwn(LAYOUTS, id ?? '') && (!LAYOUTS[id].from || cameTo(save, LAYOUTS[id].from, data));
/** The layout a venue stands in. */
export const layoutOf = (save, stageId, data) => (layoutOpen(save, save.layouts[stageId], data) ? save.layouts[stageId] : 'rows');
/** The layout a level brings, or null. */
export const layoutFrom = (levelId) => LAYOUT_IDS.find((id) => LAYOUTS[id].from === levelId) ?? null;

const EDGE = D.counterW / 2;
const span = (n, pitch) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * pitch);
const row = (xs, z) => xs.map((x) => [x, z]);

// Stoves in the middle of the counter, with trays left and right of them: at most two in a row.
function inTheMiddle(types, zs, middle) {
  const width = (type) => STATION_WIDTH[type] || D.stationW;
  if (types.length === 1) return [[0, middle]];
  const rows = types.length === 2 ? [types] : [types.slice(0, 2), types.slice(2)];
  return rows.flatMap((pair, r) => {
    const z = rows.length === 1 ? middle : zs[r];
    if (pair.length === 1) return [[0, z]];
    const gap = 0.06, all = width(pair[0]) + width(pair[1]) + gap;
    return [[-all / 2 + width(pair[0]) / 2, z], [all / 2 - width(pair[1]) / 2, z]];
  });
}

/**
 * Where everything stands on a counter with `cols` trays in each of the usual two rows.
 * @param {string} id
 * @param {number} cols            5 or 6: ten or twelve trays
 * @param {string[]} types         the stoves, left to right
 * @returns {{
 *   trays: number[][], w: number, d: number,      [x, z] of each place, in the order of the trays; the size of a tray
 *   reach: number[],                              half of the room (x, z) that belongs to one place, for fingers
 *   stations: number[][],                         [x, z] of each stove
 *   lane: number,                                 from the middle of a stove to the free strip in front of it
 *   shelf: number,                                from one plate of the warming shelf to the next
 *   spare: number[][]|null,                       where things of the shelf's row stand when there is no room for them
 *   props: boolean,                               small things may stand beside the stoves
 * }}
 */
export function setOut(id, cols, types) {
  const six = cols > 5, n = cols * 2;
  const usual = { w: trayWidth(cols), d: D.trayD, lane: 0.43, shelf: 0.86, spare: null, props: false };
  switch (id) {
    case 'sides': {
      // one column on each side, from the customers down to the cook; the shelf moves in between
      const x = EDGE - 0.24, pitch = six ? 0.41 : 0.47, zs = span(cols, pitch).map((z) => z + 0.68);
      return {
        ...usual, w: 0.46, d: six ? 0.37 : 0.4, shelf: 0.52, spare: [[-0.56, 1.74], [0.56, 1.74]],
        trays: [...zs.map((z) => [-x, z]), ...zs.map((z) => [x, z])], reach: [0.26, pitch / 2],
        stations: inTheMiddle(types, [0.44, 1.2], 0.74), lane: 0.4,
      };
    }
    case 'between':
      // one row in front of the stoves, one behind
      return {
        ...usual, d: 0.38, trays: [...row(trayColumns(cols), 0.13), ...row(trayColumns(cols), 1.68)], reach: [EDGE / cols, 0.23],
        stations: row(stationLayout(types), 0.93),
      };
    case 'three': {
      // three rows of bigger trays
      const pitch = 0.65, rows = six ? [4, 4, 4] : [3, 4, 3];
      return {
        ...usual, w: 0.56, d: 0.36, trays: rows.flatMap((count, r) => row(span(count, pitch), 0.95 + r * 0.4)), reach: [pitch / 2, 0.2],
        stations: row(stationLayout(types), 0.34), lane: 0.38,
      };
    }
    case 'around': {
      // three on the left, three on the right, the rest in a row before the cook
      const x = EDGE - (six ? 0.217 : 0.26), zs = [0.27, 0.73, 1.19];
      return {
        ...usual, trays: [...zs.map((z) => [-x, z]), ...zs.map((z) => [x, z]), ...row(six ? trayColumns(6) : span(4, 0.6), 1.69)], reach: [six ? EDGE / 6 : 0.3, 0.23],
        stations: inTheMiddle(types, [0.36, 1.03], 0.7), lane: 0.35,
      };
    }
    default:
      return {
        ...usual, trays: D.trayZ.flatMap((z) => row(trayColumns(cols), z)), reach: [EDGE / cols, (D.trayZ[1] - D.trayZ[0]) / 2],
        stations: row(stationLayout(types), D.wokZ), props: true,
      };
  }
}
