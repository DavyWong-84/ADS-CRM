// Dev-only: the town of 外卖中心 as a model, for its picture (assets/delivery/map.webp) and the riders.
import { THREE, C, rng, part, group, place, label, fontsReady, box, rbox, cyl, sph, cone, mix, darken, lighten, paintGrad } from '../../src/art/front/shape.js';
import { applyStyle } from '../../src/art/style.js';
import { pack } from '../../src/art/front/pack.js';
import { tileRoof } from '../../src/art/front/walls.js';
import { MAP, SCALE as S, DOWN, UP, STREETS, SHOP, SPOTS } from '../../src/game/delivery-map.js';
import { house, HW } from '../town/houses.js';
import { rainTree, palm, bush, pot, car, bike, folk, streetLamp, at } from '../town/things.js';
import { booth } from '../road/streets.js';
import { lantern } from '../../src/art/front/festive.js';

const PI = Math.PI, EL = Math.asin(DOWN / S);
export const ground = (px, py) => [(px - MAP.w / 2) / S, (py - MAP.h / 2) / DOWN];
const css = (c) => '#' + new THREE.Color(c).getHexString();
export const TEXT = '一锅端外卖诊所老街理发店组屋小学夜市修车厂公寓商业大厦医院酒店碧华阁星光育才新光洋服同安药行美丽顺发杂货布庄钟表保安亭';
const white = 0xfff6e8, glass = 0x7fb6d8, dark = 0x3a3546;

/* ---------------------------------------------------------------- parts */
const sign = (text, w, h, back, ink, o = {}) => group([
  part(rbox(w + 0.12, h + 0.12, 0.1, 0.04, 1), o.edge ?? darken(back, 0.25), 'soft', { p: [0, 0, -0.03] }), part(rbox(w, h, 0.1, 0.04, 1), back, 'glow'),
  place(label([...text].join(' '), h * 0.92, { px: 110, color: ink, stroke: ink, strokeW: 0.05, padX: 0.08, padY: 0.04 }), { p: [0, 0, 0.065] })]);
/** A roof of tiles over a block w wide and d deep whose front is at z: its ridge runs along x. */
function tiled(w, d, y, z, color, rise = 0.5, over = 0.3) {
  const half = (d + over * 2) / 2, up = half * Math.tan(rise), g = group([]);
  g.add(place(tileRoof(w + 0.36, half / Math.cos(rise), rise, color), { p: [0, y, z + over] }), place(tileRoof(w + 0.36, half / Math.cos(rise), rise, darken(color, 0.12)), { p: [0, y, z - d - over], r: [0, PI, 0] }));
  g.add(part(rbox(w + 0.42, 0.18, 0.32, 0.06, 1), lighten(color, 0.25), 'matte', { p: [0, y + up + 0.05, z + over - half] }));
  const gable = new THREE.BufferGeometry(); gable.setAttribute('position', new THREE.Float32BufferAttribute([0, y - 0.05, z, 0, y - 0.05, z - d, 0, y + up - 0.12, z + over - half], 3)); gable.setIndex([0, 1, 2, 0, 2, 1]);
  for (const s of [-1, 1]) { const e = gable.clone(); e.setAttribute('normal', new THREE.Float32BufferAttribute([s, 0, 0, s, 0, 0, s, 0, 0], 3)); g.add(part(e, 0xf6e6c8, 'matte', { p: [s * w / 2, 0, 0] })); }
  return g;
}
const LIT = [0xff8f2e, 0xffa544, 0xff8426];
/** Rows of windows on a wall that looks toward +z: n across, m up; `lit`: how many of them have a light on. */
function windows(w, h, n, m, { color = glass, frame = white, ww = 0.62, wh = 0.62, z = 0, y0 = 0, lit = 0.55, seed = 1 } = {}) {
  const g = group([]), R = rng(seed * 77 + n * 13 + m * 5 + Math.round(y0 * 10));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const x = (i - (n - 1) / 2) * (w / n), y = y0 + (j + 0.5) * (h / m);
    g.add(part(box(w / n * ww + 0.12, h / m * wh + 0.12, 0.05), frame, 'matte', { p: [x, y, z] }), R() < lit ? part(box(w / n * ww, h / m * wh, 0.05), LIT[Math.floor(R() * 3)], 'glow', { p: [x, y, z + 0.03] }) : part(paintGrad(box(w / n * ww, h / m * wh, 0.05), darken(color, 0.18), lighten(color, 0.25)), null, 'gloss', { p: [x, y, z + 0.03] }));
  }
  return g;
}
const door = (w, h, color, z) => group([part(rbox(w + 0.2, h + 0.12, 0.08, 0.02, 1), white, 'matte', { p: [0, h / 2 + 0.04, z] }), part(paintGrad(box(w, h, 0.08), darken(color, 0.2), lighten(color, 0.2)), null, 'gloss', { p: [0, h / 2, z + 0.04] })]);
const awning = (w, deep, color, y, z, n = 10) => group(Array.from({ length: n }, (_, i) => part(rbox(w / n, 0.06, deep, 0.01, 1), i % 2 ? 0xfff4e2 : color, 'matte', { p: [((i + 0.5) / n - 0.5) * w, y, z + deep / 2 - 0.05], r: [0.38, 0, 0] })));
const slabRoof = (w, d, y, z, color = 0xd9cdbb) => group([part(rbox(w + 0.24, 0.24, d + 0.24, 0.05, 1), white, 'matte', { p: [0, y + 0.1, z] }), part(box(w - 0.2, 0.06, d - 0.2), color, 'matte', { p: [0, y + 0.24, z] })]);
const block = (w, h, d, color, o = {}) => part(paintGrad(rbox(w, h, d, 0.06, 1), darken(color, 0.1), lighten(color, 0.06)), null, 'matte', { p: [o.x ?? 0, h / 2 + (o.y ?? 0), -d / 2 + (o.z ?? 0)] });

/* ------------------------------------------------------------- the houses */
// Each stands with the middle of its front at the origin and looks toward +z.
const MAKE = {
  // two terrace houses with a porch and a gate
  terrace() {
    const g = group([]);
    for (const [i, wall, roof] of [[-1, 0xf9d9a0, 0xe2704e], [1, 0xbfe0d0, 0xd65f44]]) {
      const o = group([block(2.5, 3.4, 3.4, wall, { z: -0.9 }), windows(2.2, 1.1, 2, 1, { z: -0.88, y0: 2.0, lit: 0.8, seed: i + 3 }), door(0.8, 1.5, 0x9a5a34, -0.9), tiled(2.5, 3.4, 3.4, -0.9, roof, 0.52)], { p: [i * 1.27, 0, 0] });
      o.add(place(tileRoof(2.5, 1.5, 0.34, lighten(roof, 0.05)), { p: [0, 1.78, 0.42] }), part(cyl(0.07, 0.07, 1.7, 8), white, 'matte', { p: [-1.05, 0.85, 0.3] }), part(cyl(0.07, 0.07, 1.7, 8), white, 'matte', { p: [1.05, 0.85, 0.3] }));
      for (let k = 0; k < 7; k++) if (k !== 3) o.add(part(rbox(0.12, 0.6, 0.07, 0.02, 1), i < 0 ? 0x2f8f86 : 0x3c73c8, 'soft', { p: [(k - 3) * 0.36, 0.3, 0.62] }));
      g.add(o);
    }
    return g;
  },
  clinic() {
    const g = group([block(5, 3.1, 3.4, 0xf4f0e6), tiled(5, 3.4, 3.1, 0, 0x4fb59e, 0.42), windows(4.4, 0.8, 4, 1, { z: 0.02, y0: 2.2, lit: 0.8 }), part(box(1.5, 1.6, 0.06), 0xffa64a, 'glow', { p: [0.6, 0.8, 0.03] }), part(box(1.4, 1.0, 0.06), 0xffa64a, 'glow', { p: [-1.4, 1.0, 0.03] })]);
    g.add(at(sign('诊所', 1.9, 0.74, 0x1fa67a, '#fffdf2'), -0.6, 2.05, 0.24), part(rbox(0.86, 0.86, 0.1, 0.04, 1), 0xfffdf2, 'glow', { p: [1.05, 2.05, 0.2] }), part(box(0.2, 0.62, 0.08), 0xe5342b, 'glow', { p: [1.05, 2.05, 0.28] }), part(box(0.62, 0.2, 0.08), 0xe5342b, 'glow', { p: [1.05, 2.05, 0.28] }));
    g.add(at(bush(3, 1.1), -2.0, 0, 0.35), at(bush(6, 1.1), 2.1, 0, 0.35));
    return g;
  },
  oldstreet: () => group([at(house({ wall: 0xf7b79a, shutter: 0x2f8f86, board: 0xa3271f, ink: '#ffd96a', name: '同安药行', windows: 2, endR: true, lit: [0, 1], roof: 0xdc6a48 }, 5), 0.4, 0, 0)]),
  salon: () => group([at(house({ wall: 0xa9dcc0, shutter: 0xb5542f, board: 0x1f3f7a, ink: '#fff0d0', name: '美丽理发', windows: 3, endL: true, awn: 0x3f9a86, lit: [1, 2], roof: 0xdc6a48 }, 7), -0.2, 0, 0)]),
  // a slab of flats: corridors, bamboo poles with washing
  flats() {
    const w = 7.4, fl = 1.42, n = 4, g = group([block(w, fl * n + 0.3, 3.2, 0xf6e6c8)]);
    for (let i = 0; i < n; i++) {
      const y = i * fl;
      if (i) g.add(part(box(w - 0.3, 0.56, 0.12), [0xf08a3c, 0xf5b84a][i % 2], 'matte', { p: [0, y + 0.3, 0.34] }), part(box(w - 0.3, 0.1, 0.5), white, 'matte', { p: [0, y + 0.02, 0.18] }));
      g.add(windows(w - 0.8, 0.86, 7, 1, { z: 0.02, y0: y + 0.5, ww: 0.6, wh: 0.9, seed: i + 2, color: i % 2 ? 0x86b9d6 : 0x9cc8dc }));
      if (i === 1 || i === 3) for (let k = 0; k < 5; k++) g.add(part(box(0.34, 0.46, 0.03), [0xe5342b, 0xfff4dc, 0x3c73c8, 0xf5c542, 0x1fa67a][k], 'soft', { p: [(i === 1 ? -2.8 : 0.9) + k * 0.46, y + 0.42, 0.66] }));
    }
    for (const x of [-2.2, 0, 2.2]) g.add(part(rbox(0.3, 1.3, 0.3, 0.04, 1), white, 'matte', { p: [x, 0.65, 0.36] }));
    g.add(slabRoof(w, 3.2, fl * n + 0.3, -1.6), part(rbox(1.7, 0.9, 1.4, 0.05, 1), 0xefdcb8, 'matte', { p: [-1.9, fl * n + 0.9, -1.7] }), place(tileRoof(1.9, 1.7, 0.16, 0xdc6a48), { p: [-1.9, fl * n + 1.4, -0.9] }));
    for (const x of [1.2, 2.3]) g.add(part(cyl(0.44, 0.44, 0.8, 16), 0x5f9fd0, 'gloss', { p: [x, fl * n + 0.9, -1.7] }), part(cyl(0.3, 0.46, 0.12, 16), 0x86bfe4, 'gloss', { p: [x, fl * n + 1.36, -1.7] }));
    g.add(at(sign('碧华阁', 2.2, 0.7, 0x1f6f5c, '#ffe9a0'), 0, 1.2, 0.66));
    return g;
  },
  school() {
    const g = group([block(6.4, 3.7, 2.8, 0xffe0a0), tiled(6.4, 2.8, 3.7, 0, 0xe06a48, 0.5), windows(5.9, 1.0, 7, 1, { z: 0.02, y0: 0.5, ww: 0.66, seed: 4 }), windows(5.9, 1.0, 7, 1, { z: 0.02, y0: 2.2, ww: 0.66, seed: 9 })]);
    g.add(part(box(6.4, 0.18, 0.3), 0x3c73c8, 'matte', { p: [0, 1.86, 0.1] }), part(rbox(2.0, 4.6, 0.9, 0.05, 1), 0xfff0cc, 'matte', { p: [0, 2.3, 0.1] }), place(tiled(2.0, 0.9, 0, 0, 0xe06a48, 0.7, 0.2), { p: [0, 4.6, 0.55] }), part(box(1.1, 1.4, 0.06), 0xffa040, 'glow', { p: [0, 0.7, 0.56] }));
    g.add(at(sign('小学', 1.7, 0.7, 0x3c73c8, '#fffdf2'), 0, 2.0, 0.66), part(cyl(0.52, 0.52, 0.08, 22), white, 'glow', { p: [0, 3.5, 0.6], r: [PI / 2, 0, 0] }), part(box(0.08, 0.34, 0.04), dark, 'soft', { p: [0, 3.62, 0.66] }), part(box(0.28, 0.08, 0.04), dark, 'soft', { p: [0.1, 3.5, 0.66] }));
    return g;
  },
  // stalls under striped tops
  market() {
    const g = group([]);
    [[-0.25, 0, 0xe5342b, 'fruit', 1], [2.4, 0.05, 0xf5b84a, 'satay', 2], [-0.1, -2.7, 0x3c73c8, 'buns', 4], [2.6, -2.75, 0xe0609a, 'toys', 5]].forEach(([x, z, a, goods, seed]) => g.add(at(booth({ a, goods, seed, w: 2.3 }), x, 0, z - 0.4)));
    return g;
  },
  garage() {
    const g = group([block(3.7, 3.0, 3.2, 0x9fb4c0), tiled(3.7, 3.2, 3.0, 0, 0x5f7f96, 0.3), part(box(2.6, 1.9, 0.08), 0xff9c3c, 'glow', { p: [-0.1, 0.95, 0.0] }), part(rbox(2.7, 0.5, 0.12, 0.03, 1), 0x6a7480, 'soft', { p: [-0.1, 1.75, 0.06] })], { p: [-0.55, 0, 0] });
    g.add(at(sign('修车厂', 2.6, 0.74, 0xf5b84a, '#3a2418'), -0.05, 2.5, 0.24), at(car(0x3c73c8), -0.1, 0, -0.3, 0, 0.8));
    for (const [x, y] of [[1.62, 0.17], [1.62, 0.51], [1.62, 0.85], [2.2, 0.17]]) g.add(part(cyl(0.36, 0.36, 0.3, 18), 0x2c2a33, 'soft', { p: [x, y, 0.6] }), part(cyl(0.18, 0.18, 0.31, 14), 0x8b8894, 'soft', { p: [x, y, 0.6] }));
    return g;
  },
  // two blocks with balconies, a guard house at the gate
  condo() {
    const g = group([]), fl = 1.45;
    for (const [x, m, wall] of [[-1.3, 5, 0xf4efe6], [1.35, 4, 0xf9d0bc]]) {
      g.add(block(2.5, m * fl + 0.4, 3.0, wall, { x, z: -0.4 }), group([slabRoof(2.5, 3.0, m * fl + 0.4, -1.9), part(rbox(1.1, 0.7, 1.0, 0.05, 1), 0xefdcb8, 'matte', { p: [0, m * fl + 0.9, -2.0] })], { p: [x, 0, 0] }));
      for (let i = 0; i < m; i++) g.add(group([windows(2.2, 0.9, 2, 1, { z: -0.38, y0: i * fl + 0.52, ww: 0.76, wh: 0.9, seed: i + m }), part(rbox(2.1, 0.42, 0.12, 0.03, 1), 0x4fb0a0, 'gloss', { p: [0, i * fl + 0.5, 0.02] }), part(box(2.2, 0.1, 0.5), white, 'matte', { p: [0, i * fl + 0.28, -0.18] })], { p: [x, 0, 0] }));
    }
    g.add(at(sign('公寓', 1.6, 0.72, 0x1f6f5c, '#ffe9a0'), 0, 1.3, 0.5), at(bush(8, 1.1), 1.9, 0, 0.6), at(bush(5, 1.1), -1.9, 0, 0.6));
    return g;
  },
  office() {
    const g = group([block(4.6, 8.2, 3.2, 0x4f7fb0), slabRoof(4.6, 3.2, 8.2, -1.6, 0x8aa2b0), windows(4.4, 6.0, 5, 5, { z: 0.02, y0: 2.1, ww: 0.86, wh: 0.76, color: 0x9ad0ea, frame: 0xdbe9f2, lit: 0.5 }), part(box(2.2, 1.4, 0.06), 0xffa64a, 'glow', { p: [0, 0.7, 0.04] })]);
    g.add(at(sign('商业大厦', 3.5, 0.8, 0x24507c, '#fffdf2'), 0, 1.85, 0.26), part(rbox(1.5, 0.8, 1.2, 0.05, 1), 0x7fa6c0, 'matte', { p: [-0.9, 8.8, -1.6] }), part(cyl(0.5, 0.5, 0.7, 16), 0xdfe3e6, 'soft', { p: [1.2, 8.7, -1.6] }));
    return g;
  },
  hospital() {
    const g = group([block(5.2, 6.4, 3.2, 0xfaf6ee), slabRoof(5.2, 3.2, 6.4, -1.6), windows(4.8, 4.2, 5, 3, { z: 0.02, y0: 2.0, ww: 0.66, wh: 0.62, lit: 0.6 }), part(box(2.0, 1.4, 0.06), 0xffa64a, 'glow', { p: [0, 0.7, 0.03] }), part(rbox(3.4, 0.18, 1.2, 0.04, 1), 0x1fa67a, 'matte', { p: [0, 1.6, 0.5] })]);
    g.add(at(sign('医院', 1.9, 0.84, 0x1fa67a, '#fffdf2'), -0.7, 6.95, 0.1), part(rbox(1.0, 1.0, 0.1, 0.04, 1), 0xfffdf2, 'glow', { p: [1.2, 6.95, 0.1] }), part(box(0.24, 0.74, 0.1), 0xe5342b, 'glow', { p: [1.2, 6.95, 0.17] }), part(box(0.74, 0.24, 0.1), 0xe5342b, 'glow', { p: [1.2, 6.95, 0.17] }));
    return g;
  },
  hotel() {
    const g = group([block(4.8, 7.4, 3.2, 0xf6cf98), slabRoof(4.8, 3.2, 7.4, -1.6, 0xb8543f), windows(4.4, 5.0, 4, 4, { z: 0.02, y0: 2.2, ww: 0.6, wh: 0.7, frame: 0xfff4dc, color: 0x8fc0dc, lit: 0.7 }), part(box(1.8, 1.5, 0.06), 0xffa040, 'glow', { p: [0, 0.75, 0.03] })]);
    g.add(awning(2.8, 1.2, 0x9c2f4f, 2.0, 0.05, 7), at(sign('酒店', 2.1, 0.9, 0x9c2f4f, '#ffe9a0', { edge: 0xf5c542 }), 0, 7.95, 0.1));
    return g;
  },
};

/** The player's own place: two shophouses wide, a red awning, lanterns, a lit sign on the roof. */
function shop() {
  const w = 6.4, g = group([block(w, 3.7, 3.9, 0xfff0d2), tiled(w, 3.9, 3.7, 0, 0xe8674a, 0.5, 0.36), part(paintGrad(box(w - 0.6, 1.9, 0.06), 0xf0a040, 0xffe8b4), null, 'glow', { p: [0, 0.98, 0.02] })]);
  for (const x of [-1, 0, 1]) g.add(part(box(0.14, 1.95, 0.12), white, 'matte', { p: [x * 2.0, 0.98, 0.06] }));
  for (let i = 0; i < 9; i++) g.add(part(rbox(0.42, 0.34, 0.3, 0.05, 1), [0xe5342b, 0xf5c542, 0xfff4dc][i % 3], 'soft', { p: [-2.5 + i * 0.62, 0.95, 0.12] }));
  g.add(part(rbox(w - 0.4, 0.75, 0.5, 0.04, 1), 0xc8402c, 'soft', { p: [0, 0.38, 0.2] }), part(rbox(w - 0.3, 0.1, 0.62, 0.03, 1), 0xffe6b4, 'soft', { p: [0, 0.8, 0.2] }));
  g.add(awning(w + 0.3, 1.3, 0xe5342b, 2.2, 0.1, 13), at(sign('一锅端', 4.2, 1.26, 0xc8281e, '#ffe9a0', { edge: 0xf5c542 }), 0, 3.25, 0.42));
  g.add(at(sign('外卖', 2.0, 1.0, 0xffc832, '#a3271f', { edge: 0x2a1a14 }), 0, 5.35, -0.7), part(cyl(0.07, 0.07, 0.9, 8), dark, 'soft', { p: [-0.7, 4.6, -0.75] }), part(cyl(0.07, 0.07, 0.9, 8), dark, 'soft', { p: [0.7, 4.6, -0.75] }));
  for (const x of [-3.0, 3.0]) g.add(at(lantern(1.35, 0), x, 2.9, 0.75));
  return g;
}

/* ----------------------------------------------------------- the ground */
const [N, M, L] = STREETS.across, [WE, EA] = STREETS.down, LA = STREETS.lane;
export function groundPicture() {
  const k = 64, X = MAP.w / S / 2 + 1, Z = MAP.h / DOWN / 2 + 1, cv = document.createElement('canvas'); cv.width = 2 * X * k; cv.height = 2 * Z * k;
  const x = cv.getContext('2d'), R = rng(9); x.scale(k, k); x.translate(X, Z);
  x.fillStyle = '#83b35c'; x.fillRect(-X, -Z, 2 * X, 2 * Z);
  for (let i = 0; i < 700; i++) { x.fillStyle = css(mix(0x6fa04c, 0xa3c878, R())); x.globalAlpha = 0.4; x.beginPath(); x.ellipse((R() * 2 - 1) * X, (R() * 2 - 1) * Z, 0.2 + R() * 0.8, 0.15 + R() * 0.5, R() * 3, 0, 7); x.fill(); } x.globalAlpha = 1;
  // yards of tiles in front of the houses, up to the road
  const pave = (px, py, w, d, c = '#ecd9bd') => {
    const [a, b] = ground(px, py); x.fillStyle = '#c3a98c'; x.beginPath(); x.roundRect(a - w / 2 - 0.1, b - d - 0.1, w + 0.2, d + 0.2, 0.3); x.fill(); x.save(); x.beginPath(); x.roundRect(a - w / 2, b - d, w, d, 0.25); x.clip(); x.fillStyle = c; x.fillRect(a - w / 2, b - d, w, d);
    for (let i = 0; i < w / 0.5; i++) for (let j = 0; j < d / 0.5; j++) { x.globalAlpha = 0.1 + R() * 0.22; x.fillStyle = (i + j) % 2 ? '#d49a78' : '#fff3da'; x.fillRect(a - w / 2 + i * 0.5 + 0.02, b - d + j * 0.5 + 0.02, 0.46, 0.46); } x.globalAlpha = 1; x.restore();
  };
  const lines = [...STREETS.across.map((y) => [[-X * S + MAP.w / 2, y], [X * S + MAP.w / 2, y]]), ...STREETS.down.map((a) => [[a, N], [a, MAP.h + 60]]), [[LA, M], [LA, L]]].map((two) => two.map(([a, b]) => ground(a, b)));
  for (const { x: a, y, id } of SPOTS) pave(a, y - 26, { flats: 8.4, school: 7.2, market: 3.9, garage: 3.6, terrace: 5.8, clinic: 5.8 }[id] ?? 5.8, 4.4, { market: '#dcbf9c', garage: '#cfc6c4', flats: '#efe0c8' }[id]);
  pave(SHOP.x, SHOP.y - 26, 8.2, 5, '#f6d6a4');
  const stroke = (w, c, dash = []) => { x.lineWidth = w; x.strokeStyle = c; x.setLineDash(dash); for (const [[a, b], [e, f]] of lines) { x.beginPath(); x.moveTo(a, b); x.lineTo(e, f); x.stroke(); } x.setLineDash([]); };
  x.lineCap = 'butt';
  stroke(4.3, '#c9a98e'); stroke(4.05, '#ecd3b8'); x.globalAlpha = 0.55; stroke(3.95, '#d3ad92', [0.05, 0.45]); x.globalAlpha = 1;
  stroke(3.0, '#fff6e6'); stroke(2.8, '#544c68'); stroke(2.55, '#625a78');
  // a little life in the asphalt
  x.save(); x.globalCompositeOperation = 'source-atop'; for (const [[a, b], [e, f]] of lines) for (let i = 0; i < 260; i++) { const q = R(), px = a + (e - a) * q + (a === e ? (R() - 0.5) * 2.5 : 0), pz = b + (f - b) * q + (b === f ? (R() - 0.5) * 2.5 : 0); x.globalAlpha = 0.12; x.fillStyle = R() < 0.5 ? '#4a4260' : '#7d7494'; x.beginPath(); x.ellipse(px, pz, 0.05 + R() * 0.22, 0.03 + R() * 0.1, R() * 3, 0, 7); x.fill(); } x.restore(); x.globalAlpha = 1;
  stroke(0.13, '#ffe9b8', [0.8, 0.8]);
  // corners without a middle line, with zebras round them
  const corners = [[WE, N], [EA, N], [WE, M], [LA, M], [EA, M], [WE, L], [LA, L], [EA, L]];
  for (const [a, b] of corners) { const [p, q] = ground(a, b); x.fillStyle = '#625a78'; x.fillRect(p - 1.275, q - 1.275, 2.55, 2.55); }
  const zebra = (a, b, along) => { const [p, q] = ground(a, b); x.fillStyle = '#fff4e2'; for (let i = 0; i < 5; i++) if (along) x.fillRect(p - 0.42, q - 1.1 + i * 0.48, 0.84, 0.27); else x.fillRect(p - 1.1 + i * 0.48, q - 0.42, 0.27, 0.84); };
  zebra(312, M, true); zebra(490, M, true); zebra(WE, M - 78, false); zebra(EA, M - 78, false); zebra(WE + 56, L, true); zebra(EA - 78, L, true); zebra(WE + 62, N, true); zebra(EA - 62, N, true);
  return cv;
}
function floor() {
  const X = MAP.w / S / 2 + 1, Z = MAP.h / DOWN / 2 + 1, t = new THREE.CanvasTexture(groundPicture()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, 2 * Z).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); m.receiveShadow = true; return m;
}
/** Where a street lamp stands: [px, py, turned]. */
export const LAMPS = [[182, N - 32, 0], [488, N - 32, 0], [652, N - 32, 0], [300, M - 32, 0], [502, M - 32, 0], [98, M - 32, 0], [440, L - 32, 0], [654, L - 34, 0]];

export function scenery() {
  const g = group([]), put = (o, px, py, ry = 0, s = 1) => { const [x, z] = ground(px, py); g.add(at(o, x, 0, z, ry, s)); };
  put(shop(), SHOP.x, SHOP.y - 46);
  for (const { id, x, y } of SPOTS) put(MAKE[id](), x + ({ flats: 14, market: 0 }[id] ?? 0), y - 46);
  // trees fill the yards behind the houses
  for (const [px, py, seed, s] of [[300, M - 62, 3, 0.5], [498, M - 70, 5, 0.5], [304, M - 138, 7, 0.62], [512, M - 132, 11, 0.62], [205, M - 138, 21, 0.55], [600, M - 136, 22, 0.6], [30, M - 150, 9, 0.7], [776, M - 150, 4, 0.7], [485, L - 124, 8, 0.6], [330, L - 150, 12, 0], [22, L - 118, 14, 0.7], [776, L - 142, 19, 0.7], [655, N - 60, 13, 0.6], [150, N - 58, 17, 0.6], [38, N - 60, 15, 0.86], [92, N - 130, 18, 0.9], [330, N - 110, 24, 0.7], [482, N - 118, 25, 0.7], [660, N - 130, 26, 0.8], [30, N - 160, 27, 0.9], [566, L - 128, 28, 0.6], [644, L - 120, 29, 0.5]]) if (s) put(rainTree(seed, 4.2, 2), px, py, seed, s);
  for (const [px, py, seed, s] of [[84, N - 34, 4, 0.7], [318, N - 32, 5, 0.6], [12, M - 40, 8, 0.6], [492, L - 34, 9, 0.6], [104, L - 34, 3, 0]]) s && put(palm(seed), px, py, 0, s);
  const flowers = [0xff7aa0, 0xffd24a, 0xff7a5a, 0];
  [[292, M - 33], [515, M - 34], [160, L + 38], [640, L + 38], [240, L + 40], [330, L + 38], [470, L + 38], [550, L + 40], [22, L + 38], [762, L + 38], [180, M + 36], [340, M + 36], [470, M + 36], [600, M + 36], [200, N + 36], [300, N + 36], [420, N + 36], [520, N + 36], [620, N + 36], [60, N + 36], [750, N + 36], [40, M + 38], [760, M + 38]].forEach(([px, py], i) => put(bush(i + 2, 1.0, flowers[i % 4]), px, py));
  for (const [px, py, turn] of LAMPS) put(streetLamp(), px, py, turn, 0.72);
  const [east, west] = [PI / 2, -PI / 2];
  for (const [px, py, ry, color, o] of [[470, L + 13, east, 0x57b88a], [318, N - 13, west, 0xf0c040], [WE + 13, M + 118, 0, 0xf4efe4], [EA - 13, M - 118, PI, 0xe8584a], [60, M - 12, west, 0xb08ae0, { van: true }]]) put(car(color, o), px, py, ry, 0.86);
  for (const [px, py, color] of [[338, M - 26, 0xe5342b], [360, M - 25, 0xf5c542]]) put(bike(color), px, py, 0.5, 1.05);
  const who = [['auntie', 3, 175, M - 25, 0.3], ['kid', 4, 505, L - 28, 0.2], ['student', 6, 590, L - 28, -0.4], ['grandma', 5, 300, L - 26, 0.5], ['uncle', 7, 690, L - 26, -0.2], ['tourist', 8, 790, L - 24, 0.4], ['office', 4, 445, N - 26, 0.2], ['office', 9, 360, N - 26, -0.4], ['auntie', 8, 625, M - 25, -0.3], ['student', 9, 30, M + 28, 2.6], ['uncle', 2, 770, M - 24, 0.1], ['tourist', 5, 590, N - 26, 0.3]];
  g.add(folk(who.map(([type, seed, px, py, ry]) => { const [x, z] = ground(px, py); return { type, seed, x, z, ry }; }), 1.15));
  return g;
}

/* ------------------------------------------------------------- pictures */
const shade = (o) => { o.traverse((m) => { if (m.isMesh) { const lit = m.material.userData.kitKind === 'glow'; m.castShadow = !lit && !m.material.transparent; m.receiveShadow = !lit; } }); return o; };
function studio(canvas, w, h, bounds) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: true }), scene = new THREE.Scene();
  const { key, fill, hemi } = applyStyle({ scene, renderer }, 'day', { bounds, center: [0, 0, 0], shadowSize: 4096 }); scene.fog = null; scene.background = null;
  key.position.set(-20, 46, 22); Object.assign(key.shadow.camera, { near: 1, far: 140 }); key.shadow.camera.updateProjectionMatrix(); key.shadow.normalBias = 0.05; key.shadow.radius = 3; key.intensity = 2.35; hemi.intensity = 0.58; fill.position.set(24, 20, 10); fill.intensity = 0.7;
  const camera = new THREE.OrthographicCamera(-w / 2 / S, w / 2 / S, h / 2 / S, -h / 2 / S, 1, 260); camera.position.set(0, Math.sin(EL) * 120, Math.cos(EL) * 120); camera.lookAt(0, 0, 0);
  renderer.setPixelRatio(1);
  return { renderer, scene, camera };
}
export async function map(canvas, ss = 2) {
  await fontsReady(TEXT);
  const { renderer, scene, camera } = studio(canvas, MAP.w, MAP.h, 32); renderer.setSize(MAP.w * ss, MAP.h * ss, false);
  scene.background = new THREE.Color(0x8fb56c); scene.add(floor(), shade(pack(scenery())));
  renderer.render(scene, camera);
}
/** The riders, one row for each colour, going right, left, up and down: cells of `cell` px. */
export async function riders(canvas, cell = 96, ss = 2) {
  const { renderer, scene, camera } = studio(canvas, cell, cell, 4); renderer.setClearColor(0, 0);
  const out = document.createElement('canvas'); out.width = cell * 4 * ss; out.height = cell * 4 * ss; const c = out.getContext('2d');
  renderer.setSize(cell * ss, cell * ss, false); camera.zoom = 1.24; camera.updateProjectionMatrix();
  const { rider } = await import('./rider.js');
  for (const [row, color] of [0xe5342b, 0xf5b82e, 0x2f7fd6, 0x1fa67a].entries()) for (const [col, ry] of [0, PI, PI / 2, -PI / 2].entries()) {
    const one = shade(pack(rider(color))); one.rotation.y = ry; one.position.y = -0.82; scene.add(one); renderer.render(scene, camera); c.drawImage(canvas, col * cell * ss, row * cell * ss); scene.remove(one);
  }
  return out;
}
