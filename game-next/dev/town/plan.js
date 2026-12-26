// The plan of the little town: where the camera stands, how the road winds, where the lots are.
// Everything is given in px of the finished picture (900 x 1950) and turned into metres here.
export const PIC = { w: 900, h: 1950 };
export const S = 33;                       // px per metre across the picture
export const EL = 39 * Math.PI / 180;      // how far the camera looks down
export const SIN = Math.sin(EL), COS = Math.cos(EL);
/** A point of the picture, taken as a point on the ground: [x, z] in metres. */
export const ground = (px, py) => [(px - PIC.w / 2) / S, (py - PIC.h / 2) / (S * SIN)];
/** Where a point of the world is in the picture. */
export const project = (x, y, z) => [PIC.w / 2 + x * S, PIC.h / 2 + (z * SIN - y * COS) * S];

export const YAW = 25 * Math.PI / 180;
// The four lots: the middle on the ground, the turn (the shop looks toward its +z), size in metres.
export const LOTS = {
  hawker: { at: [238, 1312], yaw: YAW, w: 8.9, d: 7.5 },
  kopitiam: { at: [662, 1089], yaw: -YAW, w: 8.9, d: 7.5 },
  daichow: { at: [238, 866], yaw: YAW, w: 9.4, d: 7.6 },
  restaurant: { at: [662, 643], yaw: -YAW, w: 9.4, d: 7.6 },
};
// The corners of the road, from below the picture to the far end of the town; BEND rounds them.
const CORNERS = [[-120, 2045], [830, 1766], [70, 1543], [830, 1320], [70, 1097], [830, 874], [70, 651], [1100, 349]];
export const BEND = 3.0, ROAD_W = 3.0, WALK_W = 0.9;

/** The middle line of the road in metres: [[x, z, nx, nz], ...], n points to the left of the way. */
export function roadLine(step = 0.25) {
  const P = CORNERS.map(([x, y]) => ground(x, y)), raw = [P[0]];
  for (let i = 1; i + 1 < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], [cx, cz] = P[i + 1];
    const la = Math.hypot(ax - bx, az - bz), lc = Math.hypot(cx - bx, cz - bz), u = [(ax - bx) / la, (az - bz) / la], v = [(cx - bx) / lc, (cz - bz) / lc];
    const half = Math.acos(u[0] * v[0] + u[1] * v[1]) / 2, far = BEND / Math.tan(half), m = [u[0] + v[0], u[1] + v[1]], ml = Math.hypot(...m), o = [bx + m[0] / ml * BEND / Math.sin(half), bz + m[1] / ml * BEND / Math.sin(half)];
    const from = [bx + u[0] * far, bz + u[1] * far], to = [bx + v[0] * far, bz + v[1] * far], a0 = Math.atan2(from[1] - o[1], from[0] - o[0]); let a1 = Math.atan2(to[1] - o[1], to[0] - o[0]);
    while (a1 - a0 > Math.PI) a1 -= 2 * Math.PI; while (a1 - a0 < -Math.PI) a1 += 2 * Math.PI;
    for (let k = 0; k <= 24; k++) { const a = a0 + (a1 - a0) * k / 24; raw.push([o[0] + Math.cos(a) * BEND, o[1] + Math.sin(a) * BEND]); }
  }
  raw.push(P[P.length - 1]);
  const pts = []; let rest = 0;
  for (let i = 0; i + 1 < raw.length; i++) {
    const [x, z] = raw[i], dx = raw[i + 1][0] - x, dz = raw[i + 1][1] - z, l = Math.hypot(dx, dz); if (l < 1e-9) continue;
    let d = rest; for (; d < l; d += step) pts.push([x + dx * d / l, z + dz * d / l, dz / l, -dx / l]);
    rest = d - l;
  }
  return pts;
}
/** From a lot's own metres to the world's. */
export const fromLot = (id, x, z) => { const { at, yaw } = LOTS[id], [ox, oz] = ground(...at), c = Math.cos(yaw), s = Math.sin(yaw); return [ox + x * c + z * s, oz - x * s + z * c]; };
