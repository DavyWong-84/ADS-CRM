// Paint and lettering for the decorations of the stall and the 茶室: pictures on boards, the
// shop's own characters as strokes (for bent neon tubes and for the brush), soft light.
import { THREE, TAU, rng, lerp, place, glow, FONT_DISPLAY, slab } from './shape.js';

// Colours the shared palette does not have.
export const P = {
  oldWood: 0x9a6b41, oldWoodDark: 0x6d4728, jute: 0xb99560,
  teak: 0x8a5a36, teakDark: 0x5b3821, rosewood: 0x5a2a1c, timber: 0x4a2c1c,
  brass: 0xe0a83c, brassDark: 0xa9742a, brassLight: 0xffdc8a,
  jade: 0x2f9b7a, jadeDeep: 0x1d6f59, panel: 0x1c1430, panelEdge: 0xb3261c,
  tubeRed: 0xff2b38, tubeGold: 0xffae22, tubeCyan: 0x25d0ff, tubePink: 0xff4d9d, tubeGreen: 0x49f08a, tubeOrange: 0xff6a1a,
  lanternHot: 0xffa436, lanternMid: 0xf2452a, lanternRib: 0xb81717,
  mint: 0x9fe0cc, glass: 0xd6efe8, chrome: 0xdfe6ea,
};
export const css = (hex) => '#' + new THREE.Color(hex).getHexString();

/* ---------------------------------------------------------- shared helpers */

// An outline drawn in the XY plane ([[x, y], ...]) as a standing board, z from 0 to `thick`.
export function board(outline, thick, bevel = 0.006) {
  const g = slab(outline.map(([x, y]) => [x, -y]), thick, bevel, 1);
  g.rotateX(Math.PI / 2);
  return g;
}

export function roundRect(w, h, r, n = 5) {
  const pts = [];
  for (const [cx, cy, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]]) {
    for (let i = 0; i <= n; i++) {
      const a = (a0 + i / n) * Math.PI / 2;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return pts;
}

// A plane facing +z whose picture is painted by draw(ctx, W, H) on a canvas. `geo` replaces
// the flat plane (it needs uv). Not baked, like the kit's own label().
export function picture(w, h, px, draw, { lit = true, rough = 0.85, additive = false, opacity = 1, geo, alphaTest = 0, t } = {}) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * px); cv.height = Math.round(h * px);
  draw(cv.getContext('2d'), cv.width, cv.height);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const base = { map, transparent: alphaTest === 0, alphaTest, opacity };
  const mat = additive
    ? new THREE.MeshBasicMaterial({ ...base, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })
    : lit ? new THREE.MeshStandardMaterial({ ...base, roughness: rough }) : new THREE.MeshBasicMaterial({ ...base, toneMapped: false });
  const m = new THREE.Mesh(geo || new THREE.PlaneGeometry(w, h), mat);
  m.receiveShadow = lit && !additive;
  m.userData.noBake = m.userData.noOutline = true;
  return place(m, t);
}

// Bold sign lettering in the kit's display font, centred on (x, y) of a canvas. Characters
// with many strokes take a thinner outline, or their insides would fill up.
const DENSE = '锅端糕咖啡';
export function signText(ctx, text, x, y, size, color, { bold = 0.06, stroke = null, strokeW = 0.16, gap = 0, vertical = false } = {}) {
  ctx.save();
  ctx.font = `400 ${size}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const chars = [...text], step = size * (1 + gap);
  chars.forEach((c, i) => {
    const o = (i - (chars.length - 1) / 2) * step, cx = vertical ? x : x + o, cy = vertical ? y + o : y, b = DENSE.includes(c) ? bold * 0.3 : bold;
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = size * (b + strokeW); ctx.strokeText(c, cx, cy); }
    ctx.strokeStyle = ctx.fillStyle = color; ctx.fillText(c, cx, cy);
    if (b > 0) { ctx.lineWidth = size * b; ctx.strokeText(c, cx, cy); }
  });
  ctx.restore();
}

export const halo = (color, size, opacity, p) => glow(color, size, opacity, { p });
// The same soft light as a flat w x h patch facing +z: for light that falls on a wall or a
// board (a sprite turns to the camera and would cut into the wall).
export function wash(color, w, h, opacity, p) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glow(color).material.map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  m.userData.noBake = m.userData.noOutline = true; m.renderOrder = 4;
  return place(m, { p });
}

/* ----------------------------------------------------- strokes of characters */

// Centre lines of the shop's own characters on a 100 x 100 square, y down, in stroke order.
// Used both for bent neon tubes and for brush lettering. Types: h 横, v 竖, f 折, p 撇, n 捺,
// d 点, k 竖弯钩, t 提.
export const STROKES = {
  一: [['h', [[6, 50], [94, 50]]]],
  锅: [['p', [[19, 6], [14, 20], [3, 35]]], ['h', [[14, 21], [37, 21]]], ['h', [[10, 39], [34, 39]]], ['h', [[3, 57], [37, 57]]], ['t', [[20, 39], [20, 91], [37, 77]]],
    ['v', [[55, 9], [55, 35]]], ['f', [[55, 9], [89, 9], [89, 35]]], ['h', [[55, 35], [89, 35]]],
    ['v', [[49, 50], [49, 95]]], ['f', [[49, 50], [96, 50], [96, 93], [87, 91]]], ['p', [[72, 36], [70.5, 59], [58, 78]]], ['d', [[72, 61], [78, 69], [84, 78]]]],
  端: [['d', [[17, 7], [20, 13], [22, 20]]], ['h', [[3, 30], [37, 30]]], ['d', [[10, 41], [13, 53], [15, 65]]], ['p', [[32, 40], [30, 54], [25, 70]]], ['t', [[2, 83], [39, 74]]],
    ['v', [[73, 6], [73, 33]]], ['f', [[54, 14], [54, 33], [93, 33]]], ['v', [[93, 14], [93, 33]]], ['h', [[47, 46], [99, 46]]], ['p', [[73, 46], [71.5, 54], [67, 62]]],
    ['v', [[50, 62], [50, 95]]], ['f', [[50, 62], [96, 62], [96, 94], [91, 93]]], ['v', [[65.5, 62], [65.5, 90]]], ['v', [[80.5, 62], [80.5, 90]]]],
  满: [['d', [[8, 10], [14, 16], [20, 24]]], ['d', [[3, 36], [9, 42], [15, 49]]], ['t', [[5, 91], [13, 78], [24, 60]]],
    ['h', [[34, 19], [97, 19]]], ['v', [[51, 7], [51, 31]]], ['v', [[80, 7], [80, 31]]], ['h', [[31, 42], [99, 42]]],
    ['v', [[37, 56], [37, 95]]], ['f', [[37, 56], [95, 56], [95, 93], [86, 91]]],
    ['p', [[55, 43], [54, 64], [46, 81]]], ['d', [[55, 63], [60, 71], [64, 79]]], ['p', [[78, 43], [77, 64], [69, 81]]], ['d', [[78, 63], [83, 71], [88, 80]]]],
  炒: [['d', [[8, 34], [12, 42], [13, 52]]], ['d', [[39, 30], [35, 39], [30, 46]]], ['p', [[23, 10], [23, 44], [17, 68], [4, 88]]], ['n', [[23, 54], [30, 66], [39, 80]]],
    ['v', [[69, 7], [69, 54]]], ['p', [[55, 21], [51, 35], [43, 50]]], ['d', [[81, 21], [88, 32], [95, 45]]], ['p', [[92, 52], [82, 70], [66, 83], [45, 93]]]],
  粿: [['d', [[8, 17], [13, 25], [15, 33]]], ['p', [[39, 14], [36, 24], [31, 32]]], ['h', [[3, 43], [45, 43]]], ['v', [[24, 7], [24, 94]]], ['p', [[23, 45], [16, 61], [3, 76]]], ['d', [[26, 47], [34, 58], [43, 68]]],
    ['v', [[55, 11], [55, 49]]], ['f', [[55, 11], [90, 11], [90, 49]]], ['h', [[55, 30], [90, 30]]], ['h', [[55, 49], [90, 49]]], ['h', [[48, 64], [98, 64]]], ['v', [[72.5, 11], [72.5, 95]]], ['p', [[71, 66], [62, 79], [47, 91]]], ['n', [[74, 66], [84, 79], [98, 90]]]],
  条: [['p', [[42, 3], [33, 18], [16, 33]]], ['p', [[37, 14], [72, 14], [60, 31], [40, 45], [10, 57]]], ['n', [[33, 23], [54, 39], [91, 55]]],
    ['h', [[11, 68], [89, 68]]], ['v', [[50, 54], [50, 97]]], ['p', [[35, 76], [28, 84], [17, 92]]], ['d', [[65, 76], [74, 83], [83, 92]]]],
};

// Points of one stroke: diagonals are smooth curves, folds keep a small rounded corner.
export function strokePath([type, pts], per = 10) {
  if ('pnd'.includes(type) && pts.length === 3 || type === 'n' || (type === 'p' && pts.length === 4)) {
    return new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))).getSpacedPoints(per + 4).map((p) => [p.x, p.y]);
  }
  const r = type === 'k' ? 11 : 4, out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ka = Math.min(r, la / 2) / la, kc = Math.min(r, lc / 2) / lc;
    const p0 = [lerp(b[0], a[0], ka), lerp(b[1], a[1], ka)], p1 = [lerp(b[0], c[0], kc), lerp(b[1], c[1], kc)];
    for (let j = 0; j <= 5; j++) {
      const t = j / 5, q = (k) => (1 - t) * (1 - t) * p0[k] + 2 * t * (1 - t) * b[k] + t * t * p1[k];
      out.push([q(0), q(1)]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// Evenly spaced points along a polyline.
export function resample(pts, step) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / step));
    for (let j = 0; j < n; j++) out.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// How thick the brush lies at t along a stroke, per type.
function brushW(type, t) {
  const press = Math.min(1, t / 0.12), lift = Math.min(1, (1 - t) / 0.1);
  if (type === 'p') return lerp(1.12, 0.22, Math.pow(t, 1.5)) * lerp(0.75, 1, press);
  if (type === 'n') return lerp(0.45, 1.35, Math.pow(t, 0.8)) * lerp(0.45, 1, lift);
  if (type === 'd') return lerp(0.55, 1.2, Math.sqrt(t));
  if (type === 't' || type === 'k') return lerp(1, 0.9, t) * lerp(0.3, 1, Math.min(1, (1 - t) / 0.16));
  if (type === 'h') return (0.84 + 0.34 * Math.pow(Math.abs(t * 2 - 1), 3)) * lerp(0.8, 1, press);
  return (0.96 + 0.18 * Math.pow(Math.abs(t * 2 - 1), 3)) * lerp(0.85, 1, press);
}

// Brush-painted character with its square centred on (x, y).
export function brushChar(ctx, ch, x, y, size, color, { weight = 13, seed = 1, dry = 0.0, turn = 0 } = {}) {
  const R = rng(seed + ch.codePointAt(0)), k = size / 100;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(turn); ctx.scale(k, k); ctx.translate(-50, -50);
  ctx.fillStyle = color;
  for (const s of STROKES[ch]) {
    const pts = resample(strokePath(s), 1.1), n = pts.length, ph = R() * 9;
    pts.forEach(([px, py], i) => {
      const t = i / (n - 1), w = weight * 0.5 * brushW(s[0], t) * (1 + 0.07 * Math.sin(i * 0.55 + ph));
      ctx.beginPath(); ctx.ellipse(px, py, w * 1.05, w * 0.95, -0.6, 0, TAU); ctx.fill();
    });
    if (dry > 0) { // bristle marks where the brush ran out of paint
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.lineCap = 'round';
      for (let j = 0; j < 4; j++) {
        const from = Math.floor(n * lerp(0.62, 0.86, R())), off = (R() - 0.5) * weight * 0.8;
        ctx.globalAlpha = dry; ctx.lineWidth = 0.4 + R() * 0.6; ctx.beginPath();
        for (let i = from; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; ctx.lineTo(b[0] - ((b[1] - a[1]) / l) * off, b[1] + ((b[0] - a[0]) / l) * off); }
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
