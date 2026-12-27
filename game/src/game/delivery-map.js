// The little town of 外卖中心: its streets, the shop in the middle and the doors where people order. All places are
// px of the picture (assets/delivery/map.webp, drawn by dev/delivery); the ways between them are measured in metres.
export const MAP = { w: 800, h: 780 };
export const SCALE = 25;                         // px per metre across the picture
const TILT = 50 * Math.PI / 180;                 // how far the picture looks down
export const DOWN = SCALE * Math.sin(TILT);      // px per metre up and down the picture
export const UP = SCALE * Math.cos(TILT);        // px per metre of height

export const STREETS = { across: [240, 470, 700], down: [130, 670], lane: 400 };   // the lane runs from the middle street to the lower one
const [NORTH, MIDDLE, SOUTH] = STREETS.across, [WEST, EAST] = STREETS.down, { lane: LANE } = STREETS;

export const SHOP = { x: 400, y: MIDDLE };
/** The doors: `far` 0 near, 1 a little way, 2 the far end of the town. */
export const SPOTS = [
  { id: 'terrace', name: '排屋', x: 215, y: MIDDLE, far: 0 },
  { id: 'clinic', name: '诊所', x: 585, y: MIDDLE, far: 0 },
  { id: 'oldstreet', name: '老街', x: 45, y: MIDDLE, far: 0 },
  { id: 'salon', name: '理发店', x: 755, y: MIDDLE, far: 0 },
  { id: 'flats', name: '组屋', x: 250, y: SOUTH, far: 1 },
  { id: 'school', name: '小学', x: 550, y: SOUTH, far: 1 },
  { id: 'market', name: '夜市', x: 745, y: SOUTH, far: 1 },
  { id: 'garage', name: '修车厂', x: 50, y: SOUTH, far: 1 },
  { id: 'condo', name: '公寓', x: 240, y: NORTH, far: 2 },
  { id: 'office', name: '商业大厦', x: 400, y: NORTH, far: 2 },
  { id: 'hospital', name: '医院', x: 565, y: NORTH, far: 2 },
  { id: 'hotel', name: '酒店', x: 745, y: NORTH, far: 2 },
];

/* ------------------------------------------------------------------ ways */
// The corners of the streets (each street from left to right) and what they are joined to.
const NODES = {
  nw: [WEST, NORTH], ne: [EAST, NORTH], w: [WEST, MIDDLE], m: [LANE, MIDDLE], e: [EAST, MIDDLE], sw: [WEST, SOUTH], s: [LANE, SOUTH], se: [EAST, SOUTH],
};
const JOINED = [['nw', 'ne'], ['nw', 'w'], ['ne', 'e'], ['w', 'm'], ['m', 'e'], ['w', 'sw'], ['m', 's'], ['e', 'se'], ['sw', 's'], ['s', 'se']];
export const metres = ([ax, ay], [bx, by]) => Math.hypot((bx - ax) / SCALE, (by - ay) / DOWN);

// the corners that can be reached from a door without passing another one
function beside({ x, y }) {
  const own = Object.entries(NODES).filter(([, at]) => at[1] === y), left = own.filter(([, at]) => at[0] <= x).at(-1), right = own.find(([, at]) => at[0] >= x);
  return [...new Set([left?.[0], right?.[0]].filter(Boolean))];
}

/** The shortest way between two places { x, y }: { points: [[x, y], …], length } (metres). */
export function wayBetween(from, to) {
  if (from.y === to.y) { const points = [[from.x, from.y], [to.x, to.y]]; return { points, length: metres(...points) }; }
  const far = new Map(beside(from).map((key) => [key, { length: metres([from.x, from.y], NODES[key]), points: [[from.x, from.y], NODES[key]] }])), done = new Set();
  for (;;) {
    const [key, best] = [...far].filter(([one]) => !done.has(one)).sort((a, b) => a[1].length - b[1].length)[0] ?? [];
    if (!key) break;
    done.add(key);
    for (const [a, b] of JOINED) {
      const next = a === key ? b : b === key ? a : null;
      if (!next) continue;
      const length = best.length + metres(NODES[key], NODES[next]);
      if (!far.has(next) || length < far.get(next).length) far.set(next, { length, points: [...best.points, NODES[next]] });
    }
  }
  return beside(to).map((key) => ({ length: far.get(key).length + metres(NODES[key], [to.x, to.y]), points: [...far.get(key).points, [to.x, to.y]] })).sort((a, b) => a.length - b.length)[0];
}
