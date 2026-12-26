// The two-storey shophouses of the town: five-foot ways, coloured shutters, warm windows, tiled
// roofs. Seen from above, so they have backs and roofs, and few points.
import { THREE, C, rng, part, group, place, label, box, rbox, cyl, sph, blob, quad, paintGrad, paintFn, mix, darken, lighten } from '../../src/art/front/shape.js';
import { P, louvres, tileRoof, cells } from '../../src/art/front/walls.js';
import { lantern } from '../../src/art/front/festive.js';
import { at } from '../../src/art/front/placing.js';

const PI = Math.PI;
export const DUSK = { id: 'dusk', lamps: true, tone: (c, k) => mix(c, 0x3a2a66, k * 0.42), road: 0x4a4560, road2: 0x57506c, pave: 0x8a7f8c, sky: ['#141445', '#3a2468', '#8f3f6e', '#f08a55'] };
export const HW = 3.3, HD = 4.6;           // one house: wide, deep
const AH = 2.35, F1 = 2.8, WAY = 1.05;     // the five-foot way's height, the upper floor, the way's depth

function shuttered(w, h, color, trim, lit, arch) {
  const g = group([part(box(w + 0.2, h + 0.18, 0.07), trim, 'matte'), part(rbox(w + 0.34, 0.1, 0.2, 0.02, 1), trim, 'matte', { p: [0, -h / 2 - 0.12, 0.06] })]);
  if (arch) g.add(part(cyl(w / 2 + 0.1, w / 2 + 0.1, 0.07, 18), trim, 'matte', { p: [0, h / 2 + 0.02, 0], r: [PI / 2, 0, 0] }), part(cyl(w / 2 - 0.02, w / 2 - 0.02, 0.09, 16), lit ? 0xffc46a : darken(color, 0.1), lit ? 'glow' : 'soft', { p: [0, h / 2 + 0.04, 0], r: [PI / 2, 0, 0] }));
  if (lit) g.add(part(paintGrad(box(w, h, 0.02), 0xff9a3e, 0xffd68a), null, 'glow', { p: [0, 0, 0.05] }), part(box(0.05, h, 0.03), trim, 'matte', { p: [0, 0, 0.06] }), part(box(w, 0.05, 0.03), trim, 'matte', { p: [0, h * 0.12, 0.06] }));
  for (const s of [-1, 1]) g.add(lit
    ? group([part(rbox(w / 2, h, 0.05, 0.01, 1), color, 'soft'), part(louvres(w / 2 - 0.1, h - 0.12, 9, lighten(color, 0.1)), null, 'soft', { p: [0, 0, 0.03] })], { p: [s * w * 0.72, 0, 0.1], r: [0, -s * 0.5, 0] })
    : group([part(rbox(w / 2 - 0.02, h, 0.05, 0.01, 1), color, 'soft'), part(louvres(w / 2 - 0.1, h - 0.12, 9, lighten(color, 0.1)), null, 'soft', { p: [0, 0, 0.03] })], { p: [s * w / 4, 0, 0.06] }));
  return g;
}

// What can be seen inside under the arcade: shelves and goods, in the light.
function goods(R, kind) {
  const g = group([]), z = -WAY - 0.55, cols = [[0xd9463a, 0xf0c040, 0x3f8fd0, 0x4fae6a, 0xe9e0c8], [0xb9763a, 0xe0a850, 0x8a4a26, 0xf0d9a0, 0x9a5a30], [0xe86a8a, 0xf4e4d0, 0x5a8fd0, 0xf0c040, 0x7ac0a0]][kind % 3];
  for (let r = 0; r < 3; r++) {
    g.add(part(box(HW - 0.7, 0.06, 0.2), 0xa86a34, 'glow', { p: [0, 0.55 + r * 0.55, z] }));
    for (let i = 0; i < 6; i++) g.add(part(box(0.3, 0.34, 0.16), cols[Math.floor(R() * cols.length)], 'glow', { p: [-1.02 + i * 0.41, 0.76 + r * 0.55, z + 0.02] }));
  }
  g.add(part(rbox(1.5, 0.62, 0.5, 0.04, 1), 0xd08a4c, 'soft', { p: [-0.35, 0.31, -WAY + 0.1] }), ...Array.from({ length: 5 }, (_, i) => part(rbox(0.24, 0.16, 0.4, 0.03, 1), cols[i % cols.length], 'glow', { p: [-0.95 + i * 0.3, 0.7, -WAY + 0.1] })), part(rbox(0.5, 0.4, 0.4, 0.03, 1), cols[0], 'soft', { p: [1.0, 0.2, -WAY + 0.35] }), part(rbox(0.42, 0.34, 0.4, 0.03, 1), cols[1], 'soft', { p: [0.98, 0.58, -WAY + 0.33] }));
  return g;
}

/**
 * One house. Origin: the middle of its front on the ground, front toward +z.
 * { wall, shutter, name, board, ink, up (height of the upper floor), lit: [windows], awn, back }
 */
export function house(o, seed = 1) {
  const R = rng(seed * 31 + 7), g = group([], null, 'house'), T = DUSK.tone, wall = o.wall, trim = 0xfff2dc, up = o.up || 2.35, TOP = F1 + up, w = HW, add = (geo, c, k, t) => { const m = part(geo, c, k, t); g.add(m); return m; };
  const body = box(w, TOP, HD - WAY); // the house itself, behind the five-foot way
  add(body, darken(wall, 0.12), 'matte', { p: [0, TOP / 2, -WAY - (HD - WAY) / 2 - 0.62] });
  add(paintGrad(box(w - 0.24, AH, 0.06), 0xe8803a, 0xffd48a), null, 'glow', { p: [0, AH / 2, -WAY - 0.62] });
  g.add(goods(R, seed));
  add(paintGrad(quad(w, WAY + 0.6), 0xffc070, 0xc97a48, 'z'), null, 'glow', { p: [0, 0.03, -(WAY + 0.6) / 2 + 0.02] });
  add(paintGrad(box(w, up + 0.45, WAY + 0.4), mix(wall, 0xffa860, 0.45), lighten(wall, 0.06)), null, 'matte', { p: [0, AH + (up + 0.45) / 2, -(WAY + 0.4) / 2] });
  for (const s of [-1, 1]) {
    const pier = rbox(0.3, AH, 0.34, 0.04, 1), a = new THREE.Color(o.shutter), b = new THREE.Color(lighten(wall, 0.35));
    g.add(part(paintFn(pier, (x, y) => (y < -AH / 2 + 0.6 ? a : b)), null, 'matte', { p: [s * (w / 2 - 0.15), AH / 2, -0.15] }));
    add(box(0.12, AH, WAY + 0.4), darken(wall, 0.05), 'matte', { p: [s * (w / 2 - 0.06), AH / 2, -(WAY + 0.4) / 2 - 0.1] });
    add(rbox(0.24, up, 0.12, 0.02, 1), trim, 'matte', { p: [s * (w / 2 - 0.12), F1 + up / 2, 0.02] });
  }
  add(rbox(w + 0.04, 0.14, 0.42, 0.03, 1), trim, 'matte', { p: [0, F1 + 0.02, 0.04] });
  add(rbox(w + 0.06, 0.2, 0.56, 0.04, 1), trim, 'matte', { p: [0, TOP - 0.02, 0.04] });
  // the sign over the arcade
  const y = AH + 0.22;
  add(rbox(w - 0.7, 0.52, 0.1, 0.03, 1), darken(C.gold, 0.1), 'soft', { p: [0, y, 0.09] });
  add(rbox(w - 0.82, 0.42, 0.1, 0.02, 1), o.board, 'glow', { p: [0, y, 0.11] });
  if (o.name) { const t = label([...o.name].join(' '), 0.46, { px: 96, color: o.ink, stroke: o.ink, strokeW: 0.05, padX: 0.1, padY: 0.05 }); g.add(place(t, { p: [0, y, 0.175] })); } else for (let i = 0; i < 3; i++) add(cyl(0.11, 0.11, 0.04, 12), o.ink2 || C.gold, 'glow', { p: [(i - 1) * 0.6, y, 0.16], r: [PI / 2, 0, 0] });
  // awning over the pavement: two colours
  if (o.awn) for (let i = 0; i < 9; i++) add(rbox((w - 0.1) / 9, 0.05, 1.05, 0.01, 1), i % 2 ? 0xfff0dc : o.awn, 'matte', { p: [((i + 0.5) / 9 - 0.5) * (w - 0.1), AH - 0.2, 0.5], r: [0.35, 0, 0] });
  if (!o.awn) for (const s of [-1, 1]) g.add(at(lantern(0.95, 0.4), s * (w / 2 - 0.42), AH - 0.05, 0.34));
  // upstairs
  const n = o.windows || 2, ww = n === 3 ? 0.5 : 0.7, wh = Math.min(1.1, up - 1.05);
  for (let i = 0; i < n; i++) g.add(place(shuttered(ww, wh, o.shutter, trim, (o.lit || []).includes(i), o.arch !== false), { p: [(i - (n - 1) / 2) * (n === 3 ? 0.92 : 1.42), F1 + 0.52 + wh / 2, 0.02] }));
  if (o.flowers) for (let i = 0; i < 9; i++) add(blob(0.12, { amp: 0.2, seed: i + 1, ws: 7, hs: 5 }), i % 2 ? 0x57a24e : [0xff6a9a, 0xffc832, 0xff5a40][i % 3], 'soft', { p: [(i / 8 - 0.5) * 2.4, F1 + 0.26, 0.2] });
  // roof: front slope, back slope, party walls
  const tile = o.roof || [0xb9573a, 0xc4683e, 0xa84e3c, 0xb8624a][seed % 4], rise = 0.5, front = 2.35, deep = HD + 0.62 - front + 0.3;
  g.add(place(tileRoof(w - 0.04, front / Math.cos(rise), rise, tile), { p: [0, TOP + 0.04, 0.34] }));
  const ridge = TOP + 0.04 + front * Math.tan(rise), rb = Math.atan2(ridge - TOP, deep);
  g.add(place(tileRoof(w - 0.04, deep / Math.cos(rb), rb, darken(tile, 0.12)), { p: [0, TOP + 0.04, -HD - 0.62 + 0.0], r: [-rb, PI, 0] }));
  add(rbox(w, 0.16, 0.3, 0.05, 1), lighten(tile, 0.25), 'matte', { p: [0, ridge + 0.03, 0.34 - front] });
  const gable = new THREE.BufferGeometry();
  gable.setAttribute('position', new THREE.Float32BufferAttribute([0, TOP - 0.1, 0.3, 0, TOP - 0.1, -HD - 0.6, 0, ridge + 0.02, 0.34 - front], 3)); gable.setIndex([0, 1, 2, 0, 2, 1]); gable.computeVertexNormals();
  for (const s of [-1, 1]) {
    if ((s < 0 && o.endL) || (s > 0 && o.endR)) { const e = gable.clone(); e.setAttribute('normal', new THREE.Float32BufferAttribute([s, 0, 0, s, 0, 0, s, 0, 0], 3)); add(e, darken(wall, 0.08), 'matte', { p: [s * w / 2, 0, 0] }); }
    add(rbox(0.16, 0.24, front / Math.cos(rise) + 0.1, 0.03, 1), trim, 'matte', { p: [s * (w / 2 - 0.02), TOP + 0.12 + front * Math.tan(rise) / 2, 0.34 - front / 2], r: [rise, 0, 0] });
  }
  if (seed % 3 === 0) add(rbox(0.5, 0.34, 0.24, 0.03, 1), 0xe6e2da, 'soft', { p: [0.9, F1 + 0.3, 0.2] }); // an air conditioner
  return g;
}

const LOOKS = [
  { wall: 0xf7b79a, shutter: 0x2f8f86, board: 0xa3271f, ink: '#ffd96a', name: '同安药行', lit: [0], windows: 2 },
  { wall: 0xa9dcc0, shutter: 0xb5542f, board: 0x1f3f7a, ink: '#fff0d0', name: '美丽理发', lit: [1, 2], windows: 3, awn: 0x3f9a86 },
  { wall: 0xf6d98a, shutter: 0x2f6f9e, board: 0xc8402c, ink: '#fff0c0', name: '新光洋服', lit: [1], windows: 2, flowers: true },
  { wall: 0xc7b6ea, shutter: 0x3f7d4f, board: 0x1c5a46, ink: '#ffd96a', name: '顺发杂货', lit: [0, 1], windows: 3, awn: 0xe0603f },
  { wall: 0x9cc8ea, shutter: 0xa8433c, board: 0xe8a62c, ink2: 0xa3271f, ink: '#a3271f', name: '布庄', lit: [0], windows: 2, flowers: true },
  { wall: 0xf3a8b4, shutter: 0x5a5aa8, board: 0x7a2a4c, ink: '#ffe0b0', name: '钟表', lit: [2], windows: 3 },
];
/** n houses side by side along x, centred; first: which of the looks comes first. */
export function terrace(n, first = 0, { names = true, seed = 1, dim = 0 } = {}) {
  const g = group([], null, 'terrace');
  for (let i = 0; i < n; i++) {
    const k = (i * 5 + first) % LOOKS.length, L = { ...LOOKS[k], up: [2.35, 2.6, 2.2][(i + first) % 3], endL: i === 0, endR: i === n - 1 };
    if (!names) L.name = null;
    if (dim) { L.wall = mix(L.wall, 0x5a4a8a, dim); L.shutter = mix(L.shutter, 0x4a3f7a, dim); L.roof = mix(0xc05f3c, 0x5a4a8a, dim); }
    g.add(at(house(L, seed + i), (i - (n - 1) / 2) * HW, 0, 0));
  }
  return g;
}
