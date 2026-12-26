// The house of the 酒楼: two storeys of red lacquer under a glazed roof in the cart's
// turquoise, open in the middle onto the banquet hall.
import { THREE, C, TAU, lerp, part, group, place, bake, glow, box, rbox, cyl, cone, sph, torus, lathe, sweep, paintGrad, lighten } from './shape.js';
import { K } from './cart.js';
import { noShadow, checker } from './walls.js';

const PI = Math.PI;

// One slope of a glazed hip roof. Origin: middle of the eave; it climbs toward -z over `run`
// to a ridge R wide, sagging as Chinese roofs do, its corners lifted.
const LIFT = 0.62;
const rise = (s, h) => h * (0.4 * s + 0.6 * s * s);
const cornerUp = (k, s) => LIFT * Math.pow(k, 7) * Math.pow(1 - s, 3);
// far: a side nobody sees well, smooth and with few points.
function slope({ W, R, run, h, rows, color, deep, far = false }) {
  const nx = far ? 12 : rows * 4, nk = far ? 4 : 8, pos = [], col = [], idx = [], a = new THREE.Color(deep), b = new THREE.Color(color), hi = new THREE.Color(lighten(color, 0.35)), c = new THREE.Color();
  for (let j = 0; j <= nk; j++) for (let i = 0; i <= nx; i++) {
    const x = (i / nx - 0.5) * W, ax = Math.abs(x), sm = ax <= R / 2 ? 1 : (W / 2 - ax) / (W / 2 - R / 2 + 1e-6), s = (j / nk) * sm, ph = far ? 0.4 : 0.5 - 0.5 * Math.cos((i / nx) * rows * TAU);
    pos.push(x, rise(s, h) + cornerUp(ax / (W / 2), s) + 0.055 * ph, -s * run);
    c.copy(a).lerp(b, 0.25 + 0.75 * ph).lerp(hi, 0.22 * ph * (0.5 + 0.5 * Math.sin(s * 46)));
    col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nk; j++) for (let i = 0; i < nx; i++) { const p = j * (nx + 1) + i, q = p + nx + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return part(g, null, 'gloss');
}
/** Glazed hip roof in the cart's turquoise with gold ridges. Origin: centre of the plan at eave height. */
function hipRoof({ W, D, R, h, rows = 34, bulbs = true, T }) {
  const g = group([], null, 'roof'), color = T.tone(0x24b0a0, 0.12), deep = T.tone(0x0c5a58, 0.1), gold = 0xf2b63a, runS = (W - R) / 2;
  const rowsS = Math.round(rows * D / W);
  g.add(place(slope({ W, R, run: D / 2, h, rows, color, deep }), { p: [0, 0, D / 2] }), place(slope({ W, R, run: D / 2, h, rows, color, deep, far: true }), { p: [0, 0, -D / 2], r: [0, PI, 0] }));
  for (const s of [-1, 1]) g.add(place(slope({ W: D, R: 0, run: runS, h, rows: rowsS, color, deep, far: s < 0 }), { p: [s * W / 2, 0, 0], r: [0, s * PI / 2, 0] }));
  // hips and ridge
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pts = [[W / 2 + 0.34, LIFT + 0.34, D / 2 + 0.34], [W / 2 + 0.16, LIFT + 0.12, D / 2 + 0.16]];
    for (let i = 0; i <= 8; i++) { const s = i / 8; pts.push([lerp(W / 2, R / 2, s), rise(s, h) + cornerUp(1, s) + 0.07, lerp(D / 2, 0, s)]); }
    g.add(part(sweep(pts.map(([x, y, z]) => [x * sx, y, z * sz]), { rx: 0.085, radial: 8, tubular: 34 }), gold, 'gloss'));
    g.add(part(sph(0.12, 12, 9), gold, 'gloss', { p: [sx * (W / 2 + 0.34), LIFT + 0.36, sz * (D / 2 + 0.34)] }));
    for (let i = 1; i <= 3; i++) { const s = 0.05 + i * 0.07; g.add(part(sph(0.075, 9, 7), C.lanternRed, 'gloss', { p: [sx * lerp(W / 2, R / 2, s), rise(s, h) + cornerUp(1, s) + 0.2, sz * lerp(D / 2, 0, s)], s: [1, 1.3, 1] })); }
  }
  g.add(part(rbox(R + 0.3, 0.3, 0.26, 0.06, 2), T.tone(K.cream, 0.1), 'soft', { p: [0, h + 0.1, 0] }), part(rbox(R + 0.42, 0.1, 0.32, 0.04, 2), gold, 'gloss', { p: [0, h + 0.28, 0] }), part(rbox(R + 0.36, 0.08, 0.3, 0.03, 1), gold, 'gloss', { p: [0, h - 0.04, 0] }));
  for (const s of [-1, 1]) g.add(part(sweep([[s * (R / 2 + 0.05), h + 0.2, 0], [s * (R / 2 + 0.35), h + 0.3, 0], [s * (R / 2 + 0.5), h + 0.62, 0], [s * (R / 2 + 0.3), h + 0.88, 0], [s * (R / 2 + 0.14), h + 0.68, 0]], { rx: (t) => lerp(0.13, 0.05, t), radial: 9, tubular: 26 }), gold, 'gloss'));
  // flaming pearl in the middle of the ridge
  g.add(part(lathe([[0.3, 0], [0.32, 0.06], [0.16, 0.12], [0.12, 0.2], [0.22, 0.26], [0, 0.28]], 22), gold, 'gloss', { p: [0, h + 0.32, 0] }), part(sph(0.24, 20, 14), 0xfff0b8, 'glow', { p: [0, h + 0.8, 0] }), glow(0xffc860, 1.7, 0.75, { p: [0, h + 0.8, 0.1] }));
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.6; g.add(part(cone(0.075, 0.3, 8), 0xff9a2c, 'glow', { p: [Math.sin(a) * 0.32, h + 0.8 + Math.cos(a) * 0.32, 0], r: [0, 0, -a] })); }
  // tile ends and a line of bulbs along the eaves, red boards under them
  for (const [len, ry, off, n] of [[W, 0, D / 2, rows], [D, PI / 2, W / 2, rowsS]]) for (const s of ry ? [1, -1] : [1]) {
    const e = group([], { r: [0, ry * s, 0] });
    for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * len, y = cornerUp(Math.abs(x) / (len / 2), 0); e.add(part(cyl(0.075, 0.075, 0.05, 12), gold, 'gloss', { p: [x, y + 0.03, off + 0.01], r: [PI / 2, 0, 0] })); if (bulbs && i % 2 === 0) e.add(part(sph(0.052, 8, 6), 0xfff0c0, 'glow', { p: [x, y - 0.09, off - 0.03] })); }
    e.add(part(sweep(Array.from({ length: 17 }, (_, i) => { const x = (i / 16 - 0.5) * len; return [x, cornerUp(Math.abs(x) / (len / 2), 0) - 0.05, off - 0.04]; }), { rx: 0.05, radial: 6, tubular: 40 }), K.lacquer, 'gloss'));
    g.add(e);
  }
  g.add(part(rbox(W - 0.5, 0.06, D - 0.5, 0.02, 1), 0x7c1a16, 'soft', { p: [0, -0.06, 0] }));
  return g;
}

// Painted bracket sets (斗拱) in a row under an eave, along x, centred, facing +z.
function brackets(w, n) {
  const g = group([]);
  g.add(part(rbox(w, 0.13, 0.1, 0.02, 1), 0x1c5fa8, 'soft', { p: [0, -0.2, 0] }), part(rbox(w, 0.035, 0.12, 0.01, 1), C.gold, 'gloss', { p: [0, -0.28, 0] }));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w;
    g.add(part(rbox(0.26, 0.08, 0.2, 0.02, 1), K.glaze, 'soft', { p: [x, -0.02, 0.08] }), part(rbox(0.15, 0.09, 0.15, 0.02, 1), C.gold, 'gloss', { p: [x, -0.1, 0.05] }), part(rbox(0.09, 0.09, 0.02, 0.01, 1), C.gold, 'gloss', { p: [x, -0.2, 0.055], r: [0, 0, PI / 4] }));
  }
  return g;
}
function column(h, r = 0.17) {
  return group([
    part(cyl(r, r * 1.05, h, 22), K.lacquer, 'gloss', { p: [0, h / 2, 0] }),
    part(lathe([[r * 1.75, 0], [r * 1.75, 0.1], [r * 1.35, 0.19], [r * 1.08, 0.33]], 22), C.gold, 'gloss'),
    part(lathe([[r, h - 0.42], [r * 1.18, h - 0.34], [r * 1.18, h - 0.26], [r * 1.5, h - 0.1], [r * 1.5, h]], 22), C.gold, 'gloss'),
    part(torus(r * 1.04, 0.022, 6, 22), C.gold, 'gloss', { p: [0, h * 0.32, 0], r: [PI / 2, 0, 0] }),
  ]);
}
// Lattice window glowing from inside, facing +z, centred.
function lattice(w, h) {
  const g = group([part(rbox(w + 0.16, h + 0.16, 0.08, 0.02, 1), K.lacquerDeep, 'gloss'), part(paintGrad(box(w, h, 0.03), 0xff9c3a, 0xffe09a, 'y'), null, 'glow', { p: [0, 0, 0.04] })]);
  const n = Math.round(w / 0.24), m = Math.round(h / 0.3);
  for (let i = 1; i < n; i++) g.add(part(box(0.028, h, 0.03), 0x8a1f18, 'soft', { p: [(i / n - 0.5) * w, 0, 0.065] }));
  for (let i = 1; i < m; i++) g.add(part(box(w, 0.028, 0.03), 0x8a1f18, 'soft', { p: [0, (i / m - 0.5) * h, 0.065] }));
  g.add(part(torus(Math.min(w, h) * 0.24, 0.026, 6, 24), C.gold, 'gloss', { p: [0, 0, 0.075] }), part(rbox(0.13, 0.13, 0.03, 0.01, 1), C.gold, 'gloss', { p: [0, 0, 0.075], r: [0, 0, PI / 4] }));
  return g;
}
function balcony(w) {
  const g = group([part(rbox(w, 0.09, 0.1, 0.02, 1), K.lacquer, 'gloss', { p: [0, 0.6, 0] }), part(rbox(w, 0.03, 0.12, 0.01, 1), C.gold, 'gloss', { p: [0, 0.655, 0] }), part(rbox(w, 0.07, 0.08, 0.02, 1), K.lacquer, 'gloss', { p: [0, 0.1, 0] })]);
  const n = Math.round(w / 0.3);
  for (let i = 0; i <= n; i++) g.add(part(rbox(0.05, 0.6, 0.06, 0.012, 1), K.lacquer, 'gloss', { p: [(i / n - 0.5) * (w - 0.05), 0.35, 0] }));
  for (let i = 0; i < n; i++) g.add(part(torus(0.085, 0.018, 6, 16), C.gold, 'gloss', { p: [((i + 0.5) / n - 0.5) * (w - 0.05), 0.35, 0] }));
  return g;
}

export const PALACE = { hw: 3.75, podium: 0.34, cols: [-3.55, -1.85, 1.85, 3.55], openTop: 5.0, eaveY: 6.5, signY: 5.72, floor2: 3.0, depth: 5.4 };
/**
 * 一锅端酒楼. Origin: middle of the front on the pavement, front plane at z = 0. The middle bay is
 * open two storeys high onto the hall. userData.spots: where its prizes go.
 */
export function palace(T) {
  const { hw, podium, cols, openTop, eaveY, floor2, depth } = PALACE, g = group([], null, 'palace'), add = (geo, color, kind, t) => { const m = part(geo, color, kind, t); g.add(m); return m; };
  const red = 0x9c1c1a, wallRed = 0xb5261f;
  // terrace with two steps and a red carpet
  add(rbox(hw * 2 + 0.7, podium, depth + 1.7, 0.03, 1), 0xcdbfa8, 'soft', { p: [0, podium / 2, -depth / 2 + 0.55] });
  add(rbox(hw * 2 + 0.76, 0.06, 0.1, 0.02, 1), 0xf0e4cc, 'soft', { p: [0, podium - 0.03, 1.4] });
  for (let i = 0; i < 2; i++) add(rbox(3.0, podium * (0.66 - i * 0.33), 0.34 * (i + 1), 0.02, 1), 0xdccfb8, 'soft', { p: [0, podium * (0.66 - i * 0.33) / 2, 1.4 + 0.17 * (i + 1)] });
  const carpet = (z0, z1, y, tilt = 0) => { add(rbox(1.7, 0.02, z1 - z0, 0.006, 1), 0x9c1414, 'matte', { p: [0, y, (z0 + z1) / 2], r: [tilt, 0, 0] }); for (const s of [-1, 1]) add(rbox(0.07, 0.024, z1 - z0, 0.006, 1), C.gold, 'soft', { p: [s * 0.77, y + 0.001, (z0 + z1) / 2], r: [tilt, 0, 0] }); };
  carpet(-3.4, 1.42, podium + 0.012); carpet(1.38, 2.14, podium * 0.52, Math.atan2(podium, 0.7)); carpet(2.08, 5.6, 0.014);

  // the hall
  g.add(checker(-hw + 0.1, hw - 0.1, -depth + 0.05, 0.1, podium + 0.004, 0.44, [0xe9d3a8, 0xb8402c], 'gloss'));
  add(paintGrad(box(hw * 2 - 0.2, openTop + 1, 0.1), 0xc53a22, 0x7c1614, 'y'), null, 'soft', { p: [0, (openTop + 1) / 2, -depth] });
  for (const s of [-1, 1]) add(paintGrad(box(0.1, openTop + 1, depth), 0xc9402a, 0x7c1614, 'y'), null, 'soft', { p: [s * (hw - 0.1), (openTop + 1) / 2, -depth / 2] });
  add(rbox(hw * 2 - 0.2, 0.14, 0.16, 0.03, 1), C.gold, 'gloss', { p: [0, podium + 0.95, -depth + 0.06] });
  for (let i = -3; i <= 3; i++) add(rbox(0.86, 0.7, 0.05, 0.02, 1), 0x7a1512, 'gloss', { p: [i * 1.02, podium + 0.48, -depth + 0.07] }), add(torus(0.17, 0.022, 6, 22), C.gold, 'gloss', { p: [i * 1.02, podium + 0.48, -depth + 0.1] });
  for (const x of [-3.05, 3.05]) g.add(place(column(openTop, 0.13), { p: [x, podium, -depth + 1.2] }));
  add(box(hw * 2 - 0.2, 0.1, depth), 0x8a1a16, 'soft', { p: [0, openTop + 0.62, -depth / 2] });

  // front: columns, side bays with an upper floor, lintels
  for (const x of cols) g.add(place(column(eaveY - podium - 0.3, 0.18), { p: [x, podium, 0.16] }));
  const mid = (cols[2] + cols[3]) / 2, bay = cols[3] - cols[2] - 0.3;
  for (const s of [-1, 1]) {
    const x = s * mid;
    add(rbox(bay + 0.36, 0.34, 0.3, 0.03, 1), wallRed, 'gloss', { p: [x, floor2 + 0.02, 0.02] });
    add(rbox(bay + 0.4, 0.05, 0.34, 0.015, 1), C.gold, 'gloss', { p: [x, floor2 - 0.13, 0.03] });
    add(box(bay + 0.3, eaveY - floor2 - 0.1, 0.12), wallRed, 'soft', { p: [x, (eaveY + floor2) / 2, -0.26] });
    g.add(place(lattice(1.2, 1.55), { p: [x, floor2 + 1.62, -0.17] }));
    // the skirt roof of the ground floor
    g.add(place(slope({ W: bay + 0.75, R: bay + 0.75, run: 0.85, h: 0.42, rows: 8, color: T.tone(0x24b0a0, 0.12), deep: T.tone(0x0c5a58, 0.1) }), { p: [x, floor2 + 0.16, 1.02] }));
    for (let i = 0; i < 8; i++) { const lx = ((i + 0.5) / 8 - 0.5) * (bay + 0.75); add(cyl(0.07, 0.07, 0.05, 12), 0xf2b63a, 'gloss', { p: [x + lx, floor2 + 0.19 + cornerUp(Math.abs(lx) / ((bay + 0.75) / 2), 0), 1.03], r: [PI / 2, 0, 0] }); }
    add(rbox(bay + 0.72, 0.07, 0.08, 0.02, 1), K.lacquer, 'gloss', { p: [x, floor2 + 0.1, 0.98] });
    g.add(place(balcony(bay + 0.1), { p: [x, floor2 + 0.52, 0.2] }));
    // ground floor: carved screen above head height, hall behind
    for (let i = 0; i < 5; i++) add(rbox(0.04, 0.42, 0.05, 0.01, 1), C.gold, 'gloss', { p: [x - 0.52 + i * 0.26, floor2 - 0.36, 0.06] });
    add(rbox(bay, 0.05, 0.06, 0.01, 1), C.gold, 'gloss', { p: [x, floor2 - 0.57, 0.06] });
    if (s < 0) { // the left bay is closed by a carved screen
      add(rbox(bay + 0.1, 0.62, 0.12, 0.02, 1), K.lacquerDeep, 'gloss', { p: [x, podium + 0.31, 0.0] });
      for (const k of [-1, 1]) add(torus(0.15, 0.02, 6, 20), C.gold, 'gloss', { p: [x + k * 0.33, podium + 0.32, 0.07] });
      g.add(place(lattice(bay - 0.12, 1.36), { p: [x, podium + 1.38, 0.0] }));
    }
  }
  // high lintel over the open middle, the wall that carries the plaque, brackets, the great roof
  add(rbox(cols[2] * 2 - 0.2, 0.3, 0.32, 0.04, 2), wallRed, 'gloss', { p: [0, openTop + 0.12, 0.04] });
  add(rbox(cols[2] * 2 - 0.2, 0.06, 0.36, 0.02, 1), C.gold, 'gloss', { p: [0, openTop - 0.03, 0.05] });
  add(box(cols[2] * 2, eaveY - openTop, 0.12), red, 'soft', { p: [0, (eaveY + openTop) / 2, -0.12] });
  g.add(place(brackets(hw * 2 - 0.1, 14), { p: [0, eaveY - 0.12, 0.26] }));
  for (const s of [-1, 1]) add(sweep([[s * (cols[2] - 0.16), openTop - 0.95, 0.1], [s * (cols[2] - 0.24), openTop - 0.5, 0.1], [s * (cols[2] - 0.55), openTop - 0.2, 0.1], [s * (cols[2] - 1.0), openTop - 0.08, 0.1]], { rx: 0.06, ry: 0.045, radial: 7, tubular: 16 }), C.gold, 'gloss');
  g.add(place(hipRoof({ W: hw * 2 + 2.0, D: depth + 2.5, R: 5.0, h: 2.1, T }), { p: [0, eaveY + 0.02, -depth / 2 + 0.1] }));

  // the wall on the lane side
  add(box(0.14, eaveY, depth + 0.1), T.tone(0xb02a22, 0.1), 'soft', { p: [hw - 0.02, eaveY / 2, -depth / 2 - 0.08] });
  add(box(0.2, 1.05, depth + 0.12), T.tone(0xcdbfa8, 0.2), 'soft', { p: [hw, 0.6, -depth / 2 - 0.08] });
  for (const y of [floor2 + 0.02]) { add(rbox(0.26, 0.22, depth + 0.16, 0.03, 1), wallRed, 'gloss', { p: [hw + 0.02, y, -depth / 2 - 0.05] }); add(rbox(0.3, 0.05, depth + 0.18, 0.015, 1), C.gold, 'gloss', { p: [hw + 0.02, y - 0.12, -depth / 2 - 0.05] }); }
  for (const z of [-1.25, -3.35]) for (const y of [2.0, floor2 + 1.6]) g.add(place(lattice(1.15, y > 3 ? 1.55 : 1.4), { p: [hw + 0.08, y, z], r: [0, PI / 2, 0] }));
  for (const z of [-2.3, -4.6]) g.add(place(column(eaveY - 0.3, 0.13), { p: [hw + 0.06, 0, z] }));
  return bake(noShadow(g));
}
