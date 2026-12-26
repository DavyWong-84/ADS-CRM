// Dev-only: who the twelve people of the staff are (order of STAFF_NAMES in src/game/staff.js): the measures of their
// heads, what is their own, and their hair: plain on the first days (0, 1), in order (2), cut and styled (3), and for the
// highest grade (4) long and swept up into a knot with a crown of gold, each in a way of his or her own.
import { THREE, V, lerp, clamp, TAU, smooth, ramp, bell, through, mesh, group, tube, mix, darken, lighten, sph, pointed, belly, rounded } from './sculpt.js';
import { headOf } from './head.js';
import { Hair, GOLD, circlet, coronet, hairpin, emblem } from './hair.js';
import { clothesOf, hatOf, tuckUnder } from './dress.js';

export const FRAME = { tall: 3.16, y: -0.125 };
const S2 = [-1, 1], GLOW = 0xffa726;
// hairlines [[|yaw|, elevation], ...]
const LINE = {
  man: [[0, 0.44], [0.45, 0.44], [0.85, 0.33], [1.05, 0.1], [1.2, -0.24], [1.32, -0.24], [1.42, 0.12], [1.62, 0.12], [1.82, -0.3], [2.3, -0.7], [Math.PI, -0.78]],
  high: [[0, 0.62], [0.35, 0.6], [0.75, 0.62], [1.0, 0.2], [1.2, -0.16], [1.32, -0.16], [1.42, 0.12], [1.62, 0.12], [1.82, -0.3], [2.3, -0.7], [Math.PI, -0.78]],
  front: [[0, 0.66], [0.5, 0.64], [0.85, 0.5], [1.05, 0.12], [1.2, -0.24], [1.32, -0.24], [1.42, 0.12], [1.62, 0.12], [1.82, -0.3], [2.3, -0.7], [Math.PI, -0.78]], // under a fringe
  bare: [[0, 0.5], [0.25, 0.54], [0.55, 0.57], [0.8, 0.46], [0.98, 0.16], [1.16, -0.2], [1.3, -0.2], [1.42, 0.12], [1.62, 0.12], [1.82, -0.3], [2.3, -0.7], [Math.PI, -0.78]], // drawn back
  woman: [[0, 0.47], [0.45, 0.44], [0.85, 0.3], [1.08, 0.06], [1.24, -0.14], [1.36, -0.02], [1.5, 0.12], [1.66, 0.06], [1.85, -0.3], [2.3, -0.66], [Math.PI, -0.74]],
};
/** Widths of a lock that rises out of the hair under it and ends in a point. */
const rise = (w, root = 0.3) => (t) => w * lerp(root, 1, smooth(t * 3.2)) * Math.max(0, 1 - t ** 2.2) ** 0.72;
/** The place on the skull above (x, z), as a point of a hairstyle. */
const over = (x, z, lift) => { const a = x / 0.755, b = (z + 0.08) / 0.885; return [Math.atan2(a, b), Math.acos(Math.min(1, Math.hypot(a, b))), lift]; };
const sizes = (...list) => (_, i) => ({ w: list[i % list.length], h: (1 + list[i % list.length]) / 2 });

/* ------------------------------------------------- pieces of a hairstyle */

/** A plain crop: the front falls from a whorl on one side (s) toward the other, down to `low`. */
function crop(h, { s = 1, low = 0.3, w = 0.135, line = LINE.front, pad = 0.07, loose = 0.05, messy = true, n = 7, thick = 1 } = {}) {
  h.shell(line, { pad });
  h.sheet([[[s * 0.35, 1.3, 0.04], [s * 0.95, 0.85, 0.1 * thick], [s * 1.12, 0.5, 0.085 * thick], [s * 1.16, low - 0.13, 0.02]], [[s * 0.3, 1.25, 0.05], [s * 0.55, 0.85, 0.11 * thick], [s * 0.7, 0.55, 0.09 * thick], [s * 0.82, low, 0.03]]], 3, w, 0.05, { loose: loose * 0.6, each: sizes(1, 1.3, 0.9) });
  h.sheet([[[s * 0.25, 1.25, 0.05], [s * 0.3, 0.85, 0.12 * thick], [s * 0.3, low + 0.27, 0.1 * thick], [s * 0.18, low + 0.04, 0.045]], [[s * 0.1, 1.3, 0.05], [s * -0.2, 0.9, 0.12 * thick], [s * -0.42, low + 0.24, 0.1 * thick], [s * -0.6, low - 0.03, 0.045]], [[s * -0.1, 1.3, 0.04], [s * -0.8, 0.9, 0.1 * thick], [s * -1.05, 0.5, 0.08 * thick], [s * -1.14, low - 0.18, 0.02]]], n, w, 0.055, { loose, ends: 0.2, each: sizes(0.8, 1.25, 0.7, 1.3, 0.85, 1.2, 1) });
  if (messy) { h.lock([[s * 0.3, 1.3, 0.05], V(s * 0.2, 1.0, -0.05), V(s * 0.33, 1.09, -0.1)], pointed(0.05), pointed(0.035)); h.lock([[s * -0.2, 1.4, 0.04], V(s * 0.02, 0.99, -0.2), V(s * 0.09, 1.07, -0.28)], pointed(0.05), pointed(0.035)); }
}
/** Combed over from a parting at yaw s * 0.55 (seen under a hat). */
function parted(h, { s = 1, low = 0.34, w = 0.15, lift = 0.09, n = 4, fade = 0.3, line = LINE.bare, pad = 0.05 } = {}) {
  h.shell(line, { pad, fade });
  h.sheet([[[s * 0.62, 1.0, 0.0], [s * 0.72, 0.74, lift * 0.7], [s * 0.92, 0.5, lift * 0.55], [s * 1.12, low - 0.1, 0.01]], [[s * 0.55, 1.0, -0.01], [s * 0.68, 0.7, lift * 0.6], [s * 0.82, 0.44, lift * 0.45], [s * 0.98, low - 0.12, 0.01]]], 2, rise(w * 0.85), rise(0.045, 0));
  h.sheet([[[s * 0.6, 0.95, 0.0], [s * 0.3, low + 0.34, lift], [s * -0.2, low + 0.18, lift], [s * -0.62, low, 0.03]], [[s * 0.5, 1.05, 0.0], [s * -0.1, 0.82, lift], [s * -0.75, 0.55, lift * 0.9], [s * -1.12, low - 0.12, 0.02]]], n, rise(w), rise(0.06, 0), { loose: 0.015, each: sizes(1, 1.2, 0.9, 1.2) });
}
/** Long hair behind the shoulders down to y. */
function back(h, y, { x = 0.62, z = -0.5, n = 11, w = 0.19, h: thick = 0.09, ...o } = {}) {
  h.sheet([[[-1.72, 0.5, 0.03], [-1.8, 0.0, 0.07], V(-x, -0.75, z + 0.18), V(-x * 1.02, y + 0.06, z + 0.2)], [[-2.4, 0.5, 0.04], [-2.4, 0.0, 0.09], V(-x * 0.75, -0.8, z - 0.12), V(-x * 0.8, y, z - 0.1)], [[Math.PI, 0.5, 0.04], [Math.PI, 0.0, 0.09], V(0, -0.8, z - 0.22), V(0, y, z - 0.2)], [[2.4, 0.5, 0.04], [2.4, 0.0, 0.09], V(x * 0.75, -0.8, z - 0.12), V(x * 0.8, y, z - 0.1)], [[1.72, 0.5, 0.03], [1.8, 0.0, 0.07], V(x, -0.75, z + 0.18), V(x * 1.02, y + 0.06, z + 0.2)]].map((g, i) => (i === 2 ? [[3.14, 0.5, 0.04], [3.14, 0.0, 0.09], ...g.slice(2)] : g)).filter((_, i) => true).map((g) => g), n, w, thick, { bend: 0.8, loose: 0.03, ...o });
}
/** Hair from the parting drawn past the face on side s and over (or behind) the ear. */
const drawn = (h, s, { part = 0, low = 0.3, end = -0.1, lift = 0.075, w = 0.15, n = 3, tucked = true, ...o } = {}) => h.sheet([
  [[part + s * 0.05, 1.2, 0.02], [part * 0.5 + s * 0.45, 0.75, lift], [s * 0.98, 0.4, lift], [s * 1.38, 0.15, lift + 0.01], [s * 1.78, end, 0.09]],
  [[part + s * 0.05, 0.72, 0.01], [part * 0.5 + s * 0.42, low + 0.2, lift * 0.9], [s * 0.86, low - 0.04, lift * 0.9], [s * 1.24, tucked ? 0.04 : -0.12, lift], [s * 1.62, tucked ? 0.0 : -0.4, 0.09]]], n, rise(w * 1.05), rise(0.052, 0), { loose: 0.01, ...o });
/** A lock over the shoulder in front, down to y. */
const fall = (h, s, y, { x = 0.7, n = 3, w = 0.13, thick = 0.09, wave = 0.05, u = 1.3, ...o } = {}) => h.sheet([
  [[s * (u - 0.12), 0.3, 0.04], [s * (u + 0.02), 0.0, 0.07], V(s * (x + 0.05), -0.5, 0.12), V(s * (x - 0.06 - wave), -0.95, 0.3), V(s * (x - 0.1 + wave), y, 0.36)],
  [[s * (u + 0.25), 0.3, 0.04], [s * (u + 0.35), 0.0, 0.08], V(s * (x + 0.16), -0.5, -0.06), V(s * (x + 0.12 - wave), -0.95, 0.14), V(s * (x + 0.06 + wave), y + 0.08, 0.26)]], n, w, thick, { loose: 0.03, bend: 0.7, ...o });
/** Straight cut fringe down to v = low. */
const bangs = (h, { low = 0.24, n = 8, w = 0.11, lift = 0.09, wide = 0.95, ends = 0.05, sweep = 0, ...o } = {}) => h.sheet([
  [[-wide * 0.75, 1.15, 0.03], [-wide * 0.95, 0.75, lift], [-wide, 0.45, lift], [-wide + sweep, low - 0.08, 0.04]], [[0, 1.2, 0.03], [0, 0.8, lift + 0.01], [0, 0.5, lift + 0.01], [sweep, low, 0.05]], [[wide * 0.75, 1.15, 0.03], [wide * 0.95, 0.75, lift], [wide, 0.45, lift], [wide + sweep, low - 0.08, 0.04]]], n, rounded(w), 0.05, { loose: 0.015, ends, ...o });

/* ------------------------------------------------------ the highest grade */

const KNOT = V(0, 0.93, -0.2), WIND = { bend: 0, tip: GLOW, tipFrom: 0.5 };
/** Hair drawn up from the forehead and the temples to the knot at the crown. */
function sweptUp(h, { line = LINE.bare, vol = 0.09, n = 9, w = 0.15, pad = 0.05, fade = 0, knot = KNOT, wide = 1.12, low = 0.52, streak, ...o } = {}) {
  h.shell(line, { pad, fade, edge: 0.3, root: 0.15 });
  const K = (x) => knot.clone().add(V(x, -0.03, 0.05));
  h.sheet([[[-wide, low - 0.44, -0.015], [-wide * 1.05, low + 0.02, vol * 0.7], [-wide, 0.95, vol * 0.7], K(-0.12)], [[-0.58, low + 0.08, -0.02], [-0.6, low + 0.3, vol], [-0.5, 1.05, vol], K(-0.06)], [[0, low + 0.03, -0.02], [0, low + 0.3, vol * 1.15], [0, 1.08, vol * 1.05], K(0)], [[0.58, low + 0.08, -0.02], [0.6, low + 0.3, vol], [0.5, 1.05, vol], K(0.06)], [[wide, low - 0.44, -0.015], [wide * 1.05, low + 0.02, vol * 0.7], [wide, 0.95, vol * 0.7], K(0.12)]], n, belly(w, 0.72), belly(0.06, 0.18), { loose: 0.012, ends: 0, tone: undefined, root: 0.12, each: (k, i) => ({ w: [1, 1.25, 0.85][i % 3], o: streak != null && i % 3 === 1 ? { streak } : {} }), ...o });
}
/** A tail blown to the viewer's right (s = 1) from the knot: pts = where it goes (V), as wide as `wide` at its fullest. */
function windTail(h, pts, { n = 7, w = 0.15, thick = 0.1, wide = 0.24, from = KNOT, seed = 0, ...o } = {}) {
  const G = [-1, 0, 1].map((k) => [from.clone().add(V(0.03 * k, 0.05, -0.02)), ...pts.map((p, i) => { const d = (pts[i + 1] ?? p).clone().sub(pts[i - 1] ?? from).normalize(), t = (i + 1) / pts.length, q = wide * Math.sin(Math.PI * clamp(0.15 + t * 0.72)) * k; return p.clone().add(V(-d.y * q, d.x * q, 0.12 * (1 - Math.abs(k)) * (1 - t))); })]);
  h.sheet(G, n, w, thick, { loose: 0.07, ends: 0.22, each: sizes(1, 1.3, 0.75, 1.35, 0.8, 1.1, 0.9), ...WIND, out: (q) => V(q.x * 0.3, 0.35, 1), ...o });
}
/** A strand that came loose at the temple of side s and moves in the wind. */
const strand = (h, s, { long = 1, w = 0.045, u = 1.0, out = 0, v = 0.3, ...o } = {}) => h.lock([[s * (u - 0.14), v, 0.01], [s * u, v - 0.2, 0.1], V(s * (0.79 + out * 0.4), -0.28 * long, 0.36), V(s * (0.68 + out), -0.62 * long, 0.42), V(s * (0.84 + out * 1.4), -0.95 * long, 0.38)], pointed(w), pointed(w * 0.7), { ...WIND, out: (q) => V(q.x, 0.2, 1), ...o });
const forelock = (h, s, { long = 1, w = 0.06, u = 0.1, ...o } = {}) => h.lock([[s * u, 0.62, 0.02], [s * (u + 0.2), 0.52, 0.12], [s * (u + 0.45), 0.24, 0.12], [s * (u + 0.62), 0.24 - 0.34 * long, 0.07], [s * (u + 0.6), 0.2 - 0.62 * long, 0.075]], pointed(w, 0.5), pointed(w * 0.6, 0.4), { ...WIND, tipFrom: 0.6, ...o });
/** The crown of gold round the knot and the long pin through it. */
function crowned(h, { r = 0.19, stone, pin = true, high = 1.15, knot = KNOT, beads = 0, tilt = -0.12 } = {}) {
  h.add(coronet(knot.clone().add(V(0, 0.0, 0.0)), r, { stone, tilt, high }));
  if (pin) h.add(hairpin(knot.clone().add(V(-r * 2.3, 0.03, 0.02)), knot.clone().add(V(r * 2.4, 0.14, 0.02)), { stone, beads, flower: 0.075 }));
}

/* ----------------------------------------------------------------- people */

export const PEOPLE = [
  { // round eyes, ears that stand out
    name: '阿明', skin: 0xf0be9c, hair: 0x2a1f20, shirt: 0x7f9bb5, blush: 0.36, ears: { size: 1.12, out: 0.5 }, brow: { w: 0.043 },
    hairdo(h, g) {
      if (g <= 1) crop(h, { low: 0.3 });
      else if (g === 2) parted(h);
      else if (g === 3) { parted(h, { s: 1, fade: 0.6, pad: 0.035, lift: 0.13, w: 0.16, low: 0.4 }); h.lock([[0.42, 0.62, 0.05], [0.3, 0.52, 0.13], [0.16, 0.36, 0.1], [0.24, 0.22, 0.04]], pointed(0.045), pointed(0.035)); }
      else { sweptUp(h, { fade: 0.45, vol: 0.12 }); windTail(h, [V(0.2, 1.1, -0.45), V(0.62, 1.1, -0.65), V(1.02, 0.72, -0.65), V(1.2, 0.2, -0.5), V(1.42, -0.1, -0.4)], { wide: 0.2 }); forelock(h, -1, { u: 0.12 }); forelock(h, 1, { u: 0.3, long: 0.75, w: 0.045 }); strand(h, -1, { long: 0.75 }); crowned(h); }
    },
  },
  { // freckles, a small face
    name: '小芬', woman: true, mouth: { flip: true }, look: { 0: { gaze: [-0.03, -0.006] } }, skin: 0xf9d2b4, hair: 0x6b3320, shirt: 0xc99a94, blush: 0.5, freckles: true, lashes: true, lip: 0xd07f72, brow: { w: 0.031, thin: 0.42 },
    body: { broad: 0.84, neck: 0.84, thick: 0.92 }, eye: { hw: 0.21, open: 1.05 }, shape: { jaw: 0.92, chinW: 0.84, long: 0.915, brow: 0.0, hollow: 0.05, soft: 0.7, lips: 0.66, nose: { w: 0.76, out: 0.74, long: 0.93, wings: 0.62 } },
    hairdo(h, g) {
      if (g <= 1) { h.shell(LINE.woman, { pad: 0.07, part: 0.0, grain: 70 }); back(h, -1.4); for (const s of S2) { drawn(h, s); if (!g) h.lock([[s * 0.55, 0.55, 0.05], [s * 0.98, 0.2, 0.09], [s * 1.02, -0.15, 0.07], [s * 0.94, -0.52, 0.05]], pointed(0.034), pointed(0.025)); } }
      else if (g === 2) { h.shell(LINE.woman, { pad: 0.06, part: 0.12, grain: 70 }); drawn(h, -1, { part: 0.12, low: 0.26 }); drawn(h, 1, { part: 0.12 }); fall(h, 1, -1.35, { n: 4, w: 0.12 }); }
      else if (g === 3) { h.shell(LINE.woman, { pad: 0.06, part: 0.12 }); drawn(h, -1, { part: 0.12, low: 0.24, tucked: false }); drawn(h, 1, { part: 0.12, low: 0.28 }); h.plait([[1.7, 0.0, 0.08], V(0.86, -0.45, 0.0), V(0.78, -0.85, 0.24), V(0.66, -1.5, 0.42)], 0.16, 7, { tie: 0xd3322a, tieKind: 'cloth' }); strand(h, -1, { long: 0.7, tip: undefined, tipFrom: 1 }); }
      else { sweptUp(h, { vol: 0.1 }); back(h, -1.5, { x: 0.8, tip: GLOW, tipFrom: 0.6 }); for (const s of S2) h.plait([[s * 0.95, 0.42, 0.08], [s * 1.35, 0.5, 0.11], [s * 2.0, 0.62, 0.1], [s * 2.6, 0.7, 0.06]], 0.1, 7, { tail: 0.1 }); h.bun(V(0, 1.13, -0.22), 0.2, { dir: V(0, 0.75, 0.65), streak: GLOW }); fall(h, 1, -1.5, { n: 3, x: 0.86, wave: 0.12, tip: GLOW, tipFrom: 0.55 }); strand(h, -1, { out: 0.06 }); forelock(h, 1, { u: 0.1 }); forelock(h, -1, { u: 0.12, long: 0.8 }); crowned(h, { r: 0.21, stone: 0x1aa089 }); }
    },
  },
  { // broad jaw, heavy brows, a short beard; deep tan
    name: '阿强', mouth: { flip: true }, look: { 0: { gaze: [-0.028, 0.0] } }, skin: 0xb9835a, hair: 0x1f1819, shirt: 0xa7a48f, blush: 0.2, beard: true, brow: { w: 0.056, thin: 0.55, up: -0.022 }, body: { broad: 1.08, neck: 1.16, thick: 1.08 }, eye: { hw: 0.188, open: 0.9 }, ears: { size: 0.95 },
    shape: { jaw: 1.1, chinW: 1.16, cheek: 1.02, long: 0.985, corner: 0.8, brow: 0.8, hollow: 0.25, soft: 0.2, lips: 0.85, nose: { w: 1.08, out: 0.92, long: 1.0, wings: 1.1 } },
    hairdo(h, g) {
      const cut = [[0, 0.52], [0.45, 0.52], [0.7, 0.5], [0.8, 0.4], [0.9, 0.22], [1.04, 0.1], [1.16, -0.26], [1.32, -0.26], [1.42, 0.12], [1.62, 0.12], [1.82, -0.3], [2.3, -0.7], [Math.PI, -0.78]];
      if (g <= 1) h.shell(cut, { pad: 0.026, grain: 170, depth: 0.003, colour: mix(0x1f1819, 0xb9835a, 0.12), fade: 0.35, root: 0.1 });
      else if (g === 2) { h.shell(cut, { pad: 0.036, grain: 130, depth: 0.004, fade: 0.55, root: 0.15 }); h.sheet([[[-0.75, 0.75, 0.02], [-0.78, 0.55, 0.05], [-0.8, 0.38, 0.02]], [[0.75, 0.75, 0.02], [0.78, 0.55, 0.05], [0.8, 0.38, 0.02]]], 9, 0.085, 0.045, { ends: 0.02, loose: 0.005 }); }
      else if (g === 3) { h.shell(cut, { pad: 0.03, grain: 150, depth: 0.004, fade: 0.75 }); h.sheet([[[-0.8, 0.36, 0.0], [-0.84, 0.55, 0.09], [-0.95, 0.75, 0.08]], [[0, 0.44, 0.0], [0, 0.62, 0.13], [0, 0.85, 0.1]], [[0.8, 0.36, 0.0], [0.84, 0.55, 0.09], [0.95, 0.75, 0.08]]], 9, 0.1, 0.07, { ends: 0.02, loose: 0.012, each: sizes(1, 1.25) }); }
      else { sweptUp(h, { fade: 0.85, pad: 0.025, wide: 0.72, n: 7, vol: 0.12, w: 0.15 }); h.bun(V(0, 1.16, -0.22), 0.215, { dir: V(0, 0.75, 0.65), n: 4, streak: GLOW }); windTail(h, [V(0.2, 1.05, -0.5), V(0.62, 0.95, -0.7), V(0.98, 0.55, -0.7), V(1.2, 0.1, -0.55)], { n: 5, w: 0.13 }); forelock(h, 1, { u: 0.3, long: 0.5 }); crowned(h, { r: 0.23, high: 1.0 }); }
    },
  },
  { // very fair, a mole under the eye, wine-red hair
    name: '丽丽', woman: true, look: { 0: { gaze: [0.028, 0.012] } }, skin: 0xffdfcb, hair: 0x7c1c33, shirt: 0xb7b3c4, blush: 0.42, lashes: true, lip: 0xce6470, lash: 1.12, marks: [[0.41, -0.215, 0.019, 0x3a1a18, 1]], brow: { w: 0.029, thin: 0.45, arch: -0.012, colour: 0x5a1c28 },
    body: { broad: 0.82, neck: 0.8, thick: 0.9 }, eye: { hw: 0.215, open: 1.08, iris: 0x7d5a2c }, shape: { jaw: 0.94, chinW: 0.92, cheek: 1.0, long: 0.885, brow: 0, hollow: 0, soft: 0.8, lips: 0.7, nose: { w: 0.7, out: 0.68, long: 0.9, wings: 0.55 } },
    hairdo(h, g) {
      const bob = (y, o = {}) => { back(h, y, { x: 0.76, z: -0.32, n: 11, ...o }); for (const s of S2) h.sheet([[[s * 1.02, 0.6, 0.06], [s * 1.12, 0.1, 0.12], V(s * 0.86, -0.42, 0.24), V(s * (o.tuck ?? 0.76), y + 0.04, 0.34)], [[s * 1.35, 0.6, 0.06], [s * 1.42, 0.1, 0.13], V(s * 0.94, -0.42, 0.02), V(s * (o.tuck ?? 0.8), y, 0.06)]], 3, rounded(0.14), 0.09, { ends: 0.03, loose: 0.012, bend: 0.7 }); };
      if (g <= 1) { h.shell(LINE.woman, { pad: 0.08, part: 0.2 }); drawn(h, -1, { part: 0.2, low: 0.28, tucked: false, w: 0.16 }); drawn(h, 1, { part: 0.2, low: 0.26 }); back(h, -0.95, { x: 0.74, z: -0.34 }); h.sheet([[[-1.05, 0.5, 0.08], [-1.16, 0.0, 0.12], V(-0.84, -0.45, 0.24), V(-0.78, -0.88, 0.26)]], 1, 0.15, 0.08); }
      else if (g === 2) { h.shell(LINE.woman, { pad: 0.07, part: 0.25 }); drawn(h, -1, { part: 0.25, low: 0.2, tucked: false, w: 0.17, lift: 0.1 }); drawn(h, 1, { part: 0.25, tucked: true }); bob(-0.9); }
      else if (g === 3) { h.shell(LINE.woman, { pad: 0.07 }); bangs(h, { low: 0.24 }); bob(-0.86, { tuck: 0.66 }); }
      else { h.shell(LINE.woman, { pad: 0.07 }); bangs(h, { low: 0.24, n: 9 }); back(h, -1.6, { x: 0.86, tip: GLOW, tipFrom: 0.6 }); for (const s of S2) { h.sheet([[[s * 1.0, 0.6, 0.06], [s * 1.1, 0.1, 0.12], V(s * 0.85, -0.5, 0.3), V(s * 0.8, -1.02, 0.4)]], 1, rounded(0.12), 0.08, { ends: 0 }); h.add(mesh(new THREE.TorusGeometry(0.1, 0.034, 16, 40).rotateX(Math.PI / 2), GOLD, 'gold', { p: [s * 0.845, -0.62, 0.32], s: [1.15, 1.5, 0.8] })); const c = V(s * 0.36, 1.06, -0.28); h.lock(Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + s * (i / 12) * TAU * 0.98; return V(c.x + Math.cos(a) * 0.21, c.y + Math.sin(a) * 0.24, c.z + 0.05 * (i / 12)); }), 0.075, 0.075, { bend: 0, out: (q) => q.clone().sub(c).add(V(0, 0, 0.3)), steps: 90, streak: GLOW }); } h.bun(V(0, 0.98, -0.2), 0.15, { dir: V(0, 0.75, 0.65) }); crowned(h, { r: 0.17, stone: 0x1aa089, beads: 4, high: 1.25 }); }
    },
  },
  { // old: white beard and brows
    name: '福伯', skin: 0xecb797, hair: 0xe9e6e0, shine: 0.3, shirt: 0x8d9a86, blush: 0.55, old: 1, bags: 0.7, crow: true, whiskers: true, brow: { w: 0.056, thin: 0.62, up: 0.0, arch: 0.01 }, body: { broad: 0.94, neck: 0.98 }, ears: { size: 1.24, out: 0.44 }, eye: { hw: 0.186, open: 0.84 },
    shape: { jaw: 1.02, chinW: 1.02, cheek: 1.02, long: 0.97, brow: 0.6, hollow: 0.35, soft: 0.8, fold: 0.7, lips: 0.6, nose: { w: 1.12, out: 0.98, long: 1.02, wings: 1.1 } },
    hairdo(h, g) {
      const tufts = (k) => { for (const s of S2) h.sheet([[[s * 1.08, 0.5, 0.0], [s * 1.35, 0.42, 0.06 * k], [s * 1.75, 0.2, 0.08 * k], [s * 2.1, -0.1, 0.06 * k]], [[s * 1.12, 0.05, 0.0], [s * 1.3, 0.12, 0.06 * k], [s * 1.6, 0.13, 0.1 * k], [s * 2.0, -0.35, 0.06 * k]]], 4, rise(0.13), rise(0.06, 0), { loose: 0.02 }); };
      if (g <= 1) { h.shell([[0, 1.3], [0.6, 1.1], [0.95, 0.72], [1.12, 0.3], [1.2, -0.12], [1.32, -0.12], [1.42, 0.12], [1.62, 0.12], [1.82, -0.3], [2.3, -0.7], [Math.PI, -0.78]], { pad: 0.045 }); tufts(1); if (!g) h.sheet([[[0.95, 0.95, 0.02], [0.3, 1.1, 0.06], [-0.5, 1.02, 0.05], [-0.95, 0.8, 0.02]], [[0.9, 0.75, 0.02], [0.3, 0.95, 0.06], [-0.4, 0.88, 0.05], [-0.9, 0.62, 0.02]]], 4, 0.05, 0.025, { loose: 0.03 }); }
      else if (g === 2) { h.shell(LINE.high, { pad: 0.05 }); tufts(1.1); }
      else if (g === 3) { h.shell(LINE.high, { pad: 0.06 }); tufts(1.5); }
      else { sweptUp(h, { line: LINE.high, low: 0.64, vol: 0.09, wide: 1.1 }); back(h, -1.5, { x: 0.86, tip: GLOW, tipFrom: 0.62 }); for (const s of S2) h.sheet([[[s * 1.05, 0.1, 0.0], [s * 1.25, 0.05, 0.12], V(s * 1.0, -0.4, -0.05), V(s * 1.02, -0.9, 0.0), V(s * 1.18, -1.3, 0.05)], [[s * 1.2, 0.3, 0.02], [s * 1.5, 0.2, 0.14], V(s * 1.08, -0.3, -0.25), V(s * 1.12, -0.8, -0.2), V(s * 1.3, -1.15, -0.1)]], 3, 0.13, 0.09, { ...WIND, tipFrom: 0.62 }); h.bun(V(0, 1.12, -0.22), 0.19, { dir: V(0, 0.75, 0.65) }); crowned(h, { r: 0.2, stone: 0x1f7fd1 }); }
    },
  },
  { // forty: a long face, gold rings in the ears, a mole by the mouth
    name: '珍姐', woman: true, skin: 0xd6a27c, hair: 0x2c1a17, shirt: 0xb98c5e, blush: 0.32, lashes: true, lip: 0xb25a4e, hoops: true, marks: [[-0.24, -0.5, 0.02, 0x2e1512, 1]], brow: { w: 0.034, thin: 0.36, arch: 0.02 },
    body: { broad: 0.9, neck: 0.86 }, eye: { hw: 0.2, open: 0.95 }, shape: { jaw: 0.96, chinW: 0.9, cheek: 1.0, long: 0.97, brow: 0.1, hollow: 0.3, soft: 0.3, fold: 0.16, lips: 0.86, nose: { w: 0.9, out: 0.88, long: 1.0, wings: 0.85 } },
    hairdo(h, g) {
      const L = through(LINE.woman), pulled = () => { h.shell(LINE.woman, { pad: 0.05, edge: 0.3, root: 0.2 }); h.sheet([-1.22, -0.85, -0.4, 0, 0.4, 0.85, 1.22].map((u) => { const x = Math.sin(u) * 0.75; return [[u, L(Math.abs(u)) + 0.05, -0.02], over(x * 0.97, 0.36 * Math.cos(u) - 0.02, 0.07), over(x * 0.8, -0.5, 0.07), over(x * 0.45, -0.82, 0.05)]; }), 9, belly(0.16, 0.6), belly(0.055, 0.15), { loose: 0.006, ends: 0, root: 0.15, each: sizes(1, 1.2, 0.85) }); };
      if (g <= 1) { pulled(); h.sheet([[[2.3, -0.2, 0.08], V(0.6, -0.55, -0.55), V(0.78, -0.95, -0.35), V(0.86, -1.3, -0.1)]], 3, 0.12, 0.09, { bend: 0 }); if (!g) for (const s of S2) h.lock([[s * 0.8, 0.45, 0.02], [s * 1.02, 0.2, 0.09], [s * 1.06, -0.1, 0.07], [s * 1.0, -0.36, 0.05]], pointed(0.022), pointed(0.018)); }
      else if (g === 2) { pulled(); h.bun(V(0.62, -0.36, -0.55), 0.27, { dir: V(1, 0.0, 0.35) }); }
      else if (g === 3) { pulled(); h.plait([[1.9, -0.1, 0.07], V(0.86, -0.5, -0.05), V(0.8, -0.9, 0.24), V(0.62, -1.55, 0.44)], 0.185, 7, { tie: 0xd3322a, tieKind: 'cloth' }); }
      else { sweptUp(h, { vol: 0.1, wide: 1.1 }); h.plait([KNOT.clone().add(V(0.05, 0.1, -0.1)), V(0.5, 1.15, -0.42), V(0.98, 0.83, -0.4), V(1.12, 0.2, -0.25), V(1.02, -0.5, 0.0), V(0.92, -1.1, 0.3), V(0.72, -1.6, 0.46)], 0.17, 15, { tail: 0.12, out: (q) => V(q.x * 0.5, 0.3, 1), streak: GLOW }); for (const t of [0.36, 0.62]) { const c = new THREE.CatmullRomCurve3([V(0.5, 1.15, -0.42), V(0.98, 0.83, -0.4), V(1.12, 0.2, -0.25), V(1.02, -0.5, 0.0), V(0.92, -1.1, 0.3)]), q = c.getPoint(t), m = mesh(new THREE.TorusGeometry(0.155, 0.035, 16, 44), GOLD, 'gold'); m.position.copy(q); m.quaternion.setFromUnitVectors(V(0, 0, 1), c.getTangent(t)); m.scale.z = 1.6; h.add(m); } strand(h, -1, { out: 0.04 }); forelock(h, -1, { u: 0.0 }); h.bun(V(0, 1.1, -0.22), 0.18, { dir: V(0, 0.75, 0.65) }); crowned(h, { r: 0.2 }); }
    },
  },
  { // a narrow chin, long eyes, a cut through one brow, a ring in one ear
    name: '阿龙', mouth: { flip: true }, look: { 0: { gaze: [-0.034, 0.0] } }, skin: 0xecbb94, hair: 0x8d4f24, shirt: 0x5f6673, blush: 0.22, stud: true, brow: { w: 0.04, thin: 0.5, slit: 1, arch: -0.008, colour: 0x5d3218 }, body: { broad: 1.0, neck: 0.98 }, eye: { hw: 0.206, open: 0.84, lift: 0.012 },
    shape: { jaw: 0.96, chinW: 0.86, cheek: 1.03, long: 0.965, brow: 0.45, hollow: 0.35, soft: 0.1, lips: 0.72, nose: { w: 0.8, out: 0.95, long: 1.0, wings: 0.75 } },
    hairdo(h, g) {
      if (g <= 1) crop(h, { s: -1, low: 0.18, w: 0.15, loose: 0.06, thick: 1.1 });
      else if (g === 2) { parted(h, { s: -1, low: 0.3, fade: 0.2, lift: 0.1 }); }
      else if (g === 3) { h.shell(LINE.man, { pad: 0.05, fade: 0.4 }); for (const s of S2) h.sheet([[[-0.1 + s * 0.04, 0.95, 0.0], [-0.05 + s * 0.3, 0.74, 0.17], [s * 0.72, 0.5, 0.18], [s * 1.02, 0.12, 0.11], [s * 1.06, -0.1, 0.09]], [[-0.1 + s * 0.04, 0.8, 0.0], [-0.05 + s * 0.28, 0.6, 0.14], [s * 0.62, 0.34, 0.15], [s * 0.86, 0.06, 0.08], [s * 0.98, -0.02, 0.09]]], 4, 0.14, 0.07, { loose: 0.02, each: sizes(1, 1.2, 0.8, 0.9) }); }
      else { sweptUp(h, { vol: 0.13, wide: 1.05, streak: 0xf2b04a }); windTail(h, [V(0.2, 1.1, -0.45), V(0.62, 1.0, -0.65), V(0.95, 0.62, -0.62), V(1.03, 0.05, -0.5), V(0.9, -0.6, -0.42), V(1.16, -1.15, -0.3)], { n: 8, w: 0.15, wide: 0.25, streak: 0xf2b04a }); h.sheet([[[0.1, 0.5, 0.0], [0.0, 0.62, 0.18], [-0.42, 0.44, 0.22], [-0.66, 0.06, 0.13], [-0.7, -0.25, 0.08]], [[0.0, 0.52, 0.0], [-0.2, 0.62, 0.17], [-0.7, 0.42, 0.18], [-0.92, 0.02, 0.12], [-0.98, -0.4, 0.09]]], 3, 0.085, 0.05, WIND); strand(h, 1, { long: 0.8 }); crowned(h, { r: 0.19, stone: 0x18a06a }); }
    },
  },
  { // a full round face, winged spectacles, pearls
    name: '梁太', woman: true, skin: 0xf5caa6, hair: 0x5c2a50, shirt: 0x9a8fb0, blush: 0.5, lip: 0xc4424e, glasses: 'cateye', pearls: true, lash: 1.05, brow: { w: 0.03, thin: 0.35, arch: 0.02, colour: 0x4a2438 }, body: { broad: 0.96, neck: 0.95, thick: 1.08 }, eye: { hw: 0.195, open: 0.95 },
    shape: { jaw: 1.03, chinW: 1.02, cheek: 1.05, long: 0.9, brow: 0, hollow: -0.2, soft: 1.0, fold: 0.12, lips: 0.72, nose: { w: 0.92, out: 0.75, long: 0.93, wings: 0.85 } },
    hairdo(h, g) {
      const ring = (k, size, o = {}) => { const R = h.R, all = []; for (const s of S2) for (const [u, v] of [[0.98, 0.42], [1.2, 0.12], [1.3, -0.2], [1.62, 0.3], [1.7, -0.05], [1.62, -0.38], [2.1, 0.2], [2.2, -0.2], [2.0, -0.5], [2.6, 0.0], [2.6, -0.4]]) all.push([s * (u + 0.05 * (R() - 0.5)), v + 0.06 * (R() - 0.5), 0.1 * k, size * (0.9 + 0.25 * R()), s]); h.curls(all, o); };
      if (g <= 1) { h.shell(LINE.woman, { pad: 0.065, part: -0.22 }); for (const s of S2) { drawn(h, s, { part: -0.22, low: s < 0 ? 0.26 : 0.32, w: 0.15 }); h.sheet([[[s * 1.2, 0.35, 0.05], [s * 1.36, 0.0, 0.1], [s * 1.42, -0.32, 0.12], [s * 1.34, -0.6, 0.2]], [[s * 1.75, 0.35, 0.05], [s * 1.8, 0.0, 0.11], [s * 1.85, -0.36, 0.13], [s * 1.8, -0.64, 0.22]]], 4, 0.13, 0.07, { loose: 0.045, ends: 0.2, bend: 0 }); } if (!g) { h.lock([[-0.3, 1.2, 0.04], V(-0.1, 1.0, -0.05), V(0.02, 1.05, -0.05)], pointed(0.028), pointed(0.02)); h.lock([[0.3, 0.7, 0.05], [0.75, 0.34, 0.13], [0.9, 0.12, 0.09]], pointed(0.03), pointed(0.02)); } }
      else if (g === 2) { h.shell(LINE.woman, { pad: 0.07, part: 0.2 }); for (const s of S2) { drawn(h, s, { part: 0.2, low: 0.32, w: 0.16 }); h.sheet([[[s * 1.15, 0.4, 0.08], [s * 1.28, 0.0, 0.14], V(s * 0.86, -0.38, 0.05), V(s * 0.9, -0.62, 0.1), V(s * 1.0, -0.7, 0.12)], [[s * 1.6, 0.4, 0.08], [s * 1.7, 0.0, 0.14], V(s * 0.86, -0.4, -0.3), V(s * 0.9, -0.66, -0.28), V(s * 1.0, -0.74, -0.26)]], 4, 0.14, 0.09, { bend: 0 }); } }
      else if (g === 3) { h.shell(LINE.woman, { pad: 0.07 }); h.sheet([[[0.5, 0.95, 0.0], [0.2, 0.7, 0.14], [-0.4, 0.55, 0.15], [-0.85, 0.35, 0.07]], [[0.6, 0.85, 0.0], [0.4, 0.56, 0.12], [-0.05, 0.42, 0.12], [-0.4, 0.33, 0.05]], ], 3, 0.15, 0.08); h.sheet([[[0.55, 0.9, 0.0], [0.75, 0.62, 0.12], [0.98, 0.42, 0.1], [1.1, 0.25, 0.05]]], 1, 0.15, 0.08); ring(1.2, 0.17); }
      else { sweptUp(h, { vol: 0.2, w: 0.17, wide: 1.0, n: 7 }); ring(1.5, 0.2, { tip: GLOW }); h.curls([[V(-0.34, 1.08, -0.1), 0, 0, 0.22, -1], [V(0.34, 1.08, -0.1), 0, 0, 0.22], [V(-0.2, 1.13, -0.35), 0, 0, 0.19, -1], [V(0.2, 1.13, -0.35), 0, 0, 0.19], [V(-0.55, 0.9, -0.3), 0, 0, 0.2, -1], [V(0.55, 0.9, -0.3), 0, 0, 0.2]], { tip: GLOW }); h.bun(V(0, 1.1, -0.2), 0.19, { dir: V(0, 0.75, 0.65) }); crowned(h, { r: 0.21, beads: 5, high: 1.1 }); }
    },
  },
  { // slim, a strong nose, curls, a plaster on the cheek
    name: '阿杰', look: { 0: { gaze: [0.03, 0.02], up: 0.08 } }, skin: 0xf7cfae, hair: 0x4b2d1d, shirt: 0xc2a878, blush: 0.42, plaster: true, brow: { w: 0.038, thin: 0.55, arch: 0.012 }, body: { broad: 0.9, neck: 0.9, thick: 0.92 }, eye: { hw: 0.2, open: 1.06, iris: 0x5f6b3a }, ears: { size: 1.04, out: 0.44 },
    shape: { jaw: 0.87, chinW: 0.92, cheek: 0.93, long: 0.985, brow: 0.3, hollow: 0.2, soft: 0.2, lips: 0.72, nose: { w: 0.88, out: 1.06, long: 1.05, hook: 0.6, wings: 0.8 } },
    hairdo(h, g) {
      const R = h.R, cloud = (us, vs, lift, size, o = {}) => { const all = []; vs.forEach((v, j) => { const n = us[j]; for (let i = 0; i < n; i++) { const u = lerp(-1, 1, n === 1 ? 0.5 : i / (n - 1)) * (o.wide ?? 1.1) * (1 + 0.1 * j); all.push([u + 0.08 * (R() - 0.5), v - 0.12 * (u / 1.1) ** 2 + 0.07 * (R() - 0.5), lift * (0.8 + 0.4 * R()), size * (0.85 + 0.35 * R()), R() < 0.5 ? 1 : -1]); } }); h.curls(all, o); };
      const sides = (k, size, o) => { const all = []; for (const s of S2) for (const [u, v] of [[1.18, 0.3], [1.2, 0.02], [1.5, 0.45], [1.65, 0.2], [1.8, -0.1], [2.0, 0.3], [2.1, -0.3], [2.4, 0.1], [2.6, -0.3], [2.9, 0.2]]) all.push([s * u, v + 0.08 * (R() - 0.5), k, size * (0.85 + 0.3 * R()), s]); h.curls(all, o); };
      if (g <= 1) { h.shell(LINE.man, { pad: 0.05 }); cloud([6, 6, 5, 4], [0.48, 0.78, 1.08, 1.35], 0.05, 0.125); sides(0.04, 0.1); }
      else if (g === 2) { h.shell(LINE.man, { pad: 0.045, fade: 0.3 }); cloud([6, 6], [0.46, 0.7], 0.06, 0.125); sides(0.02, 0.085); }
      else if (g === 3) { h.shell(LINE.man, { pad: 0.03, fade: 0.7 }); cloud([5, 6], [0.42, 0.62], 0.1, 0.16, { wide: 0.95 }); h.curls([[-0.2, 0.3, 0.09, 0.1], [0.32, 0.32, 0.09, 0.09, -1]]); }
      else { sweptUp(h, { vol: 0.08, wide: 1.1 }); cloud([6, 5], [0.5, 0.82], 0.11, 0.17, { tip: GLOW }); sides(0.08, 0.15, { tip: GLOW }); h.curls([[V(-0.2, 1.07, -0.1), 0, 0, 0.19, -1], [V(0.2, 1.07, -0.1), 0, 0, 0.19], [V(0, 1.17, -0.2), 0, 0, 0.2], [V(-0.36, 1.12, -0.35), 0, 0, 0.18, -1], [V(0.4, 1.12, -0.35), 0, 0, 0.19], [V(0.68, 1.02, -0.42), 0, 0, 0.17], [V(0.9, 0.78, -0.45), 0, 0, 0.15], [V(1.05, 0.5, -0.4), 0, 0, 0.12]], { tip: GLOW }); crowned(h, { r: 0.2, high: 1.1, stone: 0x1f7fd1 }); }
    },
  },
  { // heart-shaped face, eyes that rise, dimples, red studs
    name: '美凤', woman: true, mouth: { flip: true }, look: { 0: { gaze: [-0.03, -0.012] } }, skin: 0xe5b18c, hair: 0x211d33, shirt: 0xcf8f7a, blush: 0.46, lashes: true, lip: 0xc05a52, dimples: true, coral: true, lash: 1.1, brow: { w: 0.036, thin: 0.42 }, body: { broad: 0.86, neck: 0.84, thick: 0.92 }, eye: { hw: 0.214, open: 0.98, lift: 0.02 },
    shape: { jaw: 0.9, chinW: 0.78, cheek: 1.05, long: 0.92, brow: 0, hollow: 0.1, soft: 0.6, lips: 0.74, nose: { w: 0.8, out: 0.78, long: 0.93, wings: 0.7 } },
    hairdo(h, g) {
      if (g <= 1) { crop(h, { s: -1, low: 0.26, w: 0.12, messy: !g }); for (const s of S2) h.sheet([[[s * 1.08, 0.5, 0.06], [s * 1.18, 0.1, 0.09], [s * 1.18, -0.25, 0.07], [s * 1.1, -0.55, 0.04]], [[s * 1.7, 0.5, 0.06], [s * 1.8, 0.0, 0.1], [s * 1.85, -0.4, 0.1], [s * 1.8, -0.7, 0.08]]], 4, 0.12, 0.06, { ends: 0.12 }); }
      else if (g === 2) { h.shell(LINE.woman, { pad: 0.055, part: -0.1 }); for (const s of S2) { drawn(h, s, { part: -0.1, low: 0.28 }); h.bun(V(s * 0.8, 0.02, -0.5), 0.23, { dir: V(s, 0.15, 0.3) }); } }
      else if (g === 3) { h.shell(LINE.woman, { pad: 0.055 }); bangs(h, { low: 0.3, n: 7, w: 0.1, lift: 0.07, wide: 0.72, sweep: 0.12, ends: 0.15 }); for (const s of S2) { h.sheet([[[s * 0.92, 0.6, 0.04], [s * 1.02, 0.2, 0.09], [s * 1.02, -0.2, 0.08], [s * 0.92, -0.5, 0.05]]], 1, 0.075, 0.045); h.bun(V(s * 0.9, 0.2, -0.45), 0.28, { dir: V(s, 0.2, 0.35) }); const m = mesh(new THREE.TorusGeometry(0.2, 0.035, 16, 44), 0xd3322a, 'cloth'); m.position.set(s * 0.77, 0.17, -0.42); m.quaternion.setFromUnitVectors(V(0, 0, 1), V(s, 0.2, 0.35).normalize()); h.add(m); } }
      else { sweptUp(h, { vol: 0.1 }); // the tail of a phoenix: long plumes to both sides
        for (const s of S2) { h.sheet([[KNOT.clone().add(V(s * 0.05, 0.08, -0.05)), V(s * 0.34, 1.24, -0.35), V(s * 0.78, 1.22, -0.5), V(s * 1.12, 1.02, -0.5), V(s * 1.3, 0.98, -0.45)], [KNOT.clone().add(V(s * 0.1, 0.05, -0.05)), V(s * 0.5, 1.12, -0.4), V(s * 0.95, 0.9, -0.55), V(s * 1.22, 0.5, -0.5), V(s * 1.4, 0.45, -0.45)], [KNOT.clone().add(V(s * 0.1, 0.0, -0.1)), V(s * 0.6, 0.9, -0.5), V(s * 0.98, 0.45, -0.6), V(s * 1.15, -0.05, -0.55), V(s * 1.34, -0.2, -0.5)], [KNOT.clone().add(V(s * 0.1, -0.05, -0.1)), V(s * 0.66, 0.6, -0.6), V(s * 0.92, 0.0, -0.65), V(s * 1.0, -0.6, -0.55), V(s * 1.2, -0.85, -0.5)]], 6, 0.12, 0.08, { ...WIND, ends: 0.1, loose: 0.02, out: (q) => V(q.x * 0.3, 0.4, 1), each: sizes(1, 1.25, 0.9) }); strand(h, s, { long: 0.8 }); } h.bun(V(0, 1.1, -0.2), 0.18, { dir: V(0, 0.75, 0.65) }); forelock(h, 1, { u: 0.02, long: 0.8 }); h.add(circlet(h.head, { v: 0.36, dip: -0.02, lift: 0.05, size: 0.09, r: 0.016, from: 1.2 })); crowned(h, { r: 0.2, pin: false, high: 1.25 }); }
    },
  },
  { // sixty: long and lean, round spectacles, a high forehead, iron-grey hair
    name: '钟叔', skin: 0xd0a07a, hair: 0x74767e, shine: 0.22, shirt: 0x8a7a68, blush: 0.22, old: 0.8, bags: 0.5, crow: true, glasses: 'round', shadow: [0x7d7f86, 0.16], brow: { w: 0.044, thin: 0.5, colour: 0x55565e }, body: { broad: 0.95, neck: 0.92 }, ears: { size: 1.16, out: 0.42 }, eye: { hw: 0.184, open: 0.88 },
    shape: { jaw: 0.89, chinW: 0.94, cheek: 0.95, long: 1.04, brow: 0.7, hollow: 0.7, soft: 0, fold: 0.62, lips: 0.6, nose: { w: 0.95, out: 1.05, long: 1.06, hook: 0.9, wings: 0.95 } },
    hairdo(h, g) {
      if (g <= 1) { h.shell(LINE.high, { pad: 0.04 }); h.sheet([[[0.7, 0.9, 0.01], [0.2, 0.92, 0.05], [-0.35, 0.8, 0.05], [-0.72, 0.58, 0.01]], [[0.7, 1.15, 0.01], [0.1, 1.2, 0.05], [-0.6, 1.05, 0.05], [-1.0, 0.7, 0.01]]], 4, 0.085, 0.03, { loose: 0.03 }); if (!g) h.lock([[0.1, 1.1, 0.03], V(0.12, 1.0, 0.1), V(0.24, 1.06, 0.1)], pointed(0.03), pointed(0.02)); }
      else if (g === 2) { h.shell(LINE.high, { pad: 0.045 }); h.sheet([[[-0.85, 0.52, -0.02], [-0.95, 0.72, 0.05], [-1.05, 0.95, 0.05]], [[0, 0.68, -0.02], [0, 0.85, 0.06], [0, 1.05, 0.05]], [[0.85, 0.52, -0.02], [0.95, 0.72, 0.05], [1.05, 0.95, 0.05]]], 8, rise(0.13), rise(0.045, 0), { loose: 0.008 }); }
      else if (g === 3) { h.shell(LINE.high, { pad: 0.05 }); const o = { streak: 0xe4e4e8 }; h.sheet([[[0.55, 0.62, 0.0], [0.3, 0.74, 0.14], [-0.2, 0.74, 0.18], [-0.7, 0.62, 0.12], [-1.05, 0.45, 0.05]], [[0.4, 0.58, 0.0], [0.1, 0.62, 0.11], [-0.35, 0.58, 0.13], [-0.8, 0.42, 0.08], [-1.08, 0.2, 0.03]]], 3, 0.13, 0.08, { loose: 0.01, each: (_, i) => ({ o: i === 1 ? o : {} }) }); h.sheet([[[0.62, 0.66, 0.0], [0.85, 0.6, 0.09], [1.1, 0.4, 0.07], [1.35, 0.25, 0.04]]], 2, 0.14, 0.06); }
      else { sweptUp(h, { line: LINE.high, low: 0.64, vol: 0.1, streak: 0xeceaf0, wide: 1.1 }); for (const s of S2) h.sheet([[[s * 1.02, 0.2, 0.0], [s * 1.2, 0.42, 0.13], [s * 1.6, 0.6, 0.2], V(s * 1.05, 0.72, -0.4), V(s * 1.3, 0.86, -0.5)], [[s * 1.1, -0.05, 0.0], [s * 1.3, 0.16, 0.12], [s * 1.65, 0.28, 0.2], V(s * 1.1, 0.4, -0.45), V(s * 1.38, 0.45, -0.55)]], 4, 0.12, 0.085, { ...WIND, tipFrom: 0.6, each: (_, i) => ({ o: i % 2 ? { streak: 0xeceaf0 } : {} }) }); h.bun(V(0, 1.13, -0.22), 0.185, { dir: V(0, 0.75, 0.65), streak: 0xeceaf0 }); windTail(h, [V(0.12, 1.0, -0.6), V(0.5, 0.7, -0.8), V(0.9, 0.1, -0.7), V(0.98, -0.6, -0.55), V(1.22, -1.0, -0.45)], { n: 5, w: 0.12, wide: 0.16 }); crowned(h, { r: 0.195, stone: 0x18a06a }); }
    },
  },
  { // sixty: silver hair, soft cheeks, jade in the ears
    name: '苏姨', woman: true, mouth: { flip: true }, look: { 0: { gaze: [0.02, -0.012] } }, skin: 0xf2c3a0, hair: 0xb4b7c2, shine: 0.3, shirt: 0x7fa39c, blush: 0.5, old: 0.6, bags: 0.35, crow: true, jade: true, lip: 0xc26a64, brow: { w: 0.03, thin: 0.45, arch: 0.01, colour: 0x7d7f88 }, body: { broad: 0.88, neck: 0.88 }, eye: { hw: 0.192, open: 0.9 },
    shape: { jaw: 0.99, chinW: 0.96, cheek: 1.02, long: 0.925, brow: 0, hollow: 0.05, soft: 0.8, fold: 0.42, lips: 0.6, nose: { w: 0.92, out: 0.84, long: 0.98, wings: 0.9 } },
    hairdo(h, g) {
      const bob = (y, x) => { for (const s of S2) h.sheet([[[s * 1.08, 0.6, 0.06], [s * 1.18, 0.15, 0.12], V(s * 0.88, -0.35, 0.16), V(s * x, y, 0.24)], [[s * 1.7, 0.6, 0.06], [s * 1.75, 0.1, 0.13], V(s * 0.86, -0.4, -0.3), V(s * x * 0.95, y - 0.03, -0.22)]], 4, rounded(0.15), 0.09, { ends: 0.05, loose: 0.015, bend: 0.7 }); };
      if (g <= 1) { h.shell(LINE.woman, { pad: 0.07, part: -0.2 }); drawn(h, 1, { part: -0.2, low: 0.3 }); drawn(h, -1, { part: -0.2, low: 0.32 }); for (const s of S2) h.sheet([[[s * 1.5, 0.3, 0.06], [s * 1.66, 0.0, 0.12], [s * 1.75, -0.35, 0.12], [s * 1.7, -0.6, 0.09]], [[s * 2.1, 0.3, 0.06], [s * 2.1, 0.0, 0.1], [s * 2.1, -0.4, 0.1], [s * 2.1, -0.7, 0.08]]], 3, 0.15, 0.07); }
      else if (g === 2) { h.shell(LINE.woman, { pad: 0.07 }); h.sheet([[[-0.5, 1.0, 0.0], [-0.2, 0.7, 0.11], [0.35, 0.5, 0.12], [0.85, 0.24, 0.06]], [[-0.45, 1.1, 0.0], [0.1, 0.85, 0.11], [0.75, 0.55, 0.11], [1.1, 0.16, 0.07]]], 3, 0.15, 0.06); h.sheet([[[-0.55, 1.0, 0.0], [-0.8, 0.66, 0.09], [-1.0, 0.35, 0.09], [-1.12, 0.05, 0.07]]], 2, 0.15, 0.06); bob(-0.62, 0.7); }
      else if (g === 3) { h.shell(LINE.woman, { pad: 0.06 }); h.sheet([[[-0.5, 0.95, 0.0], [-0.1, 0.66, 0.17], [0.5, 0.5, 0.2], [1.0, 0.3, 0.14], [1.45, 0.18, 0.08]], [[-0.55, 0.85, 0.0], [-0.25, 0.54, 0.13], [0.3, 0.38, 0.15], [0.85, 0.16, 0.1], [1.35, 0.1, 0.07]]], 3, 0.15, 0.09, { loose: 0.01 }); h.sheet([[[-0.55, 0.9, 0.0], [-0.8, 0.55, 0.11], [-1.05, 0.32, 0.1], [-1.45, 0.16, 0.07]]], 2, 0.15, 0.07); h.bun(V(0.58, -0.3, -0.58), 0.3, { dir: V(1, 0.05, 0.3) }); h.add(hairpin(V(0.55, -0.5, -0.45), V(1.12, 0.02, -0.38), { stone: 0x1f9c70, flower: 0.08 })); }
      else { sweptUp(h, { vol: 0.13, n: 7, w: 0.17 }); // a high wave of silver
        h.sheet([[[-0.75, 0.36, 0.0], [-0.8, 0.66, 0.24], [-0.55, 0.95, 0.34], [-0.05, 1.08, 0.3], [0.5, 1.02, 0.12]], [[-0.1, 0.42, 0.0], [-0.12, 0.7, 0.3], [0.15, 0.95, 0.4], [0.65, 1.0, 0.32], [1.1, 0.85, 0.12]], [[0.6, 0.38, 0.0], [0.7, 0.64, 0.22], [0.92, 0.8, 0.28], [1.3, 0.8, 0.22], [1.7, 0.65, 0.1]]], 5, 0.17, 0.11, { tip: 0xf4e2b4, tipFrom: 0.5, loose: 0.015 }); back(h, -1.45, { x: 0.8, tip: GLOW, tipFrom: 0.65 }); fall(h, -1, -1.45, { n: 2, x: 0.86, wave: 0.1, tip: GLOW, tipFrom: 0.6 }); h.bun(V(0, 1.17, -0.26), 0.2, { dir: V(0, 0.75, 0.65) }); crowned(h, { r: 0.21, stone: 0x1f9c70, beads: 4, knot: V(0, 1.0, -0.22) }); }
    },
  },
];

/* ------------------------------------------------------------ their own */

const freckles = (skin) => [[-0.42, -0.2], [-0.33, -0.26], [-0.5, -0.28], [-0.4, -0.33], [-0.25, -0.2], [0.42, -0.2], [0.33, -0.26], [0.5, -0.28], [0.4, -0.33], [0.25, -0.2], [-0.13, -0.17], [0.12, -0.18], [0.0, -0.13]].map(([x, y], i) => [x, y, 0.0105 + 0.003 * (i % 3), mix(skin, 0xa8532c, 0.6)]);
for (const p of PEOPLE) if (p.freckles) p.marks = [...(p.marks ?? []), ...freckles(p.skin)];

function spectacles(head, kind) {
  const round = kind === 'round', colour = round ? 0xb98a34 : 0x8c1d44, m = round ? 'gold' : 'gloss', r = round ? 0.0145 : 0.023, wide = round ? 0.262 : 0.268, tall = round ? 0.25 : 0.2, x0 = 0.312, y0 = head.eye.y - (round ? 0.025 : 0.01);
  const cat = new THREE.CatmullRomCurve3([[1.0, 0.25], [1.17, 1.12], [0.62, 0.98], [0, 0.78], [-0.62, 0.72], [-0.97, 0.3], [-0.84, -0.42], [-0.35, -0.86], [0.3, -0.88], [0.8, -0.45]].map(([x, y]) => V(x, y, 0)), true, 'centripetal');
  const shape = (a) => { const x = Math.cos(a), y = Math.sin(a); if (round) return [x, y]; const q = cat.getPoint(((a / TAU) % 1 + 1) % 1); return [q.x, q.y]; };
  const at = (x, y) => V(x, y, head.base(Math.min(0.55, Math.abs(x) * 0.9), 0) + 0.105 - 0.03 * Math.abs(x)), all = [];
  for (const s of S2) {
    all.push(mesh(tube(Array.from({ length: 60 }, (_, i) => { const [a, b] = shape(i / 60 * TAU); return at(s * (x0 + a * wide), y0 + b * tall); }), r, { closed: true, steps: 180, radial: 14 }), colour, m));
    const hinge = at(s * (x0 + wide * 1.02), y0 + tall * 0.4);
    all.push(mesh(tube([hinge, V(s * 0.71, y0 + tall * 0.36, 0.36), V(s * 0.76, y0 + 0.08, -0.05)], r * 0.9, { radial: 12 }), colour, m));
  }
  const a = at(-(x0 - wide * 0.97), y0 + tall * 0.3), b = at(x0 - wide * 0.97, y0 + tall * 0.3);
  all.push(mesh(tube([a, V(0, a.y + 0.03, a.z + 0.03), b], r, { radial: 12 }), colour, m));
  return all;
}
function ownOf(p, head, hair, grade) {
  const all = [], thin = (pts, w, d = 0.3) => head.stroke(pts, (t) => w * Math.sin(Math.PI * clamp(t, 0.06, 0.94)), 0, darken(mix(p.skin, 0xa04030, 0.2), d), { kind: 'skin', lift: 0.0045 });
  if (p.glasses) all.push(...spectacles(head, p.glasses));
  if (p.dimples && grade !== 0) for (const s of S2) all.push(thin([[s * 0.36, -0.46], [s * 0.385, -0.52], [s * 0.365, -0.58]], 0.013));
  if (p.crow) for (const s of S2) for (const [a, b] of [[0.03, 0.05], [-0.02, 0.0], [-0.07, -0.05]]) all.push(thin([[s * 0.545, a + b * 0.3 - 0.03], [s * 0.59, a + b * 0.7 - 0.032], [s * 0.635, a + b - 0.04]], 0.0085, 0.26));
  if (p.old > 0.5 && !p.woman) for (const y of [0.33, 0.4]) all.push(thin(Array.from({ length: 7 }, (_, i) => { const t = i / 3 - 1; return [t * 0.34, y + 0.012 * Math.cos(t * 6)]; }), 0.0075, 0.2));
  if (p.plaster) { const c = head.stroke([[0.37, -0.285], [0.47, -0.25], [0.57, -0.215]], (t) => 0.052 * Math.sqrt(clamp(Math.min(t, 1 - t) * 9 + 0.05)), 0.012, 0xe9b684, { kind: 'cloth', lift: 0.008 }); all.push(c, head.stroke([[0.435, -0.262], [0.47, -0.25], [0.505, -0.238]], 0.047, 0.016, 0xfbe3c4, { kind: 'cloth', lift: 0.008 })); }
  const L = (s) => head.lobe(s);
  if (p.hoops) for (const s of S2) { const q = L(s); all.push(mesh(new THREE.TorusGeometry(0.085, 0.016, 14, 48), GOLD, 'gold', { p: [q.x + s * 0.01, q.y - 0.07, q.z], r: [0, s * 0.6, 0] })); }
  if (p.stud) { const q = L(1); all.push(mesh(new THREE.TorusGeometry(0.04, 0.014, 14, 40), 0xdfe4ea, 'gold', { p: [q.x + 0.01, q.y - 0.02, q.z + 0.01], r: [0, 0.7, 0] })); }
  if (p.pearls) for (const s of S2) { const q = L(s); all.push(mesh(sph(0.052, 28, 20), 0xfff6ea, 'gloss', { p: [q.x + s * 0.02, q.y - 0.01, q.z + 0.03] })); }
  if (p.coral) for (const s of S2) { const q = L(s); all.push(mesh(sph(0.038, 26, 18), 0xe0352c, 'gloss', { p: [q.x + s * 0.02, q.y + 0.015, q.z + 0.03] })); }
  if (p.jade) for (const s of S2) { const q = L(s); all.push(mesh(sph(0.02, 18, 12), GOLD, 'gold', { p: [q.x + s * 0.02, q.y + 0.01, q.z + 0.03] }), mesh(sph(1, 26, 18).scale(0.038, 0.062, 0.034), 0x25a878, 'gloss', { p: [q.x + s * 0.02, q.y - 0.07, q.z + 0.03] })); }
  if (p.whiskers) {
    // a full white beard, short and round, and the moustache over it
    const F = (x, y, l = 0) => head.face(x, y, l, head.plain), o = { out: (q) => V(q.x, (q.y + 0.55) * 0.9, q.z + 0.1), bend: 0.5 };
    for (const s of S2) hair.sheet([[F(s * 0.6, -0.36, -0.01), F(s * 0.61, -0.55, 0.05), V(s * 0.53, -0.84, 0.36), V(s * 0.36, -1.08, 0.42)], [F(s * 0.42, -0.62, -0.01), F(s * 0.41, -0.76, 0.06), V(s * 0.33, -1.0, 0.62), V(s * 0.2, -1.2, 0.56)], [F(s * 0.05, -0.77, -0.01), F(s * 0.06, -0.86, 0.06), V(s * 0.06, -1.06, 0.74), V(s * 0.02, -1.28, 0.64)]], 6, 0.12, 0.07, { loose: 0.012, ends: 0.08, ...o });
    for (const s of S2) hair.sheet([[F(s * 0.02, -0.44, 0.0), F(s * 0.14, -0.475, 0.055), F(s * 0.28, -0.55, 0.05), F(s * 0.4, -0.68, 0.03)], [F(s * 0.02, -0.475, 0.0), F(s * 0.13, -0.505, 0.05), F(s * 0.25, -0.585, 0.045), F(s * 0.33, -0.72, 0.03)]], 2, 0.055, 0.04, { loose: 0.004, ...o, bend: 0 });
  }
  return all;
}

export function portrait(face, grade) {
  const p = PEOPLE[face], head = headOf(p, grade), hair = new Hair(head, p.hair, { seed: face * 7 + 3, shine: p.shine ?? 0.08 });
  p.hairdo(hair, grade);
  const hats = hatOf(p, grade, head);
  tuckUnder(hair.list, p, grade, head);
  const own = ownOf(p, head, hair, grade), top = group([...head.build(), ...own, ...hair.list, ...hats]), body = group(clothesOf(p, grade, head));
  top.rotation.set(0.02, -0.26, p.tilt ?? 0, 'YXZ'); body.rotation.y = -0.38; body.position.y = 0.1;
  return group([body, top]);
}
