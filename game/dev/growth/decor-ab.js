// Proposal art for the growing shop 一锅端: the prize decorations of chapter 1 (street stall,
// night market) and chapter 2 (kopitiam, bright morning), three versions of each.
//
//   DECOR[levelId] = { name, kind, versions: [{ name, build() -> THREE.Group, kind? } x 3] }
//   a version's own `kind`, where present, goes before the item's (kopitiam-6 v0 is a wall fan)
//   versions are in the order 普通款, 升级款, 满星款
//
// Units as in the game's sets: 1 unit is about 1 metre, a customer is 1.62 tall. Fronts face +z.
// `kind` says where a version's origin is:
//   'floor' : standing thing, origin on the floor under its centre
//   'hang'  : hanging thing, origin at the hanging point (y = 0), the thing is below it
//   'wall'  : wall thing, origin at the centre of its back plane (z = 0), it grows toward +z
// Kinds and rough sizes (w x h x d):
//   hawker-3   wall   1.79 x 0.77 x 0.08 | 2.23 x 0.77 x 0.23 | 2.30 x 1.98 x 0.22
//   hawker-6   floor  1.68 x 0.88 x 0.71 | 2.05 x 1.10 x 2.08 | 2.71 x 2.68 x 2.50
//   hawker-9   hang   3.1 wide (outer hooks near x = -1.5 and 1.5): 0.5 | 0.65 | 1.1 high
//   kopitiam-3 wall   0.59 x 1.03 x 0.14 | 1.58 x 1.15 x 0.05 | 2.34 x 1.60 x 0.35
//   kopitiam-6 v0 'wall' 0.52 x 0.82 x 0.35 | v1 'hang' 1.86 across x 0.95 | v2 'hang' 2.1 across x 1.19
//   kopitiam-9 floor  1.15 x 0.71 x 0.34 | 1.07 x 1.47 x 0.47 | 1.84 x 1.94 x 0.66
//
// Light is faked with 'glow' surfaces and halo sprites; only the 满星款 versions carry one
// real PointLight each. Things that turn (fans) have userData.update(t); the pose without
// calling it is the one meant for still pictures.
import {
  THREE, C, TAU, rng, lerp, clamp, part, group, place, bake, dynamic, label, glow, FONT_DISPLAY,
  box, rbox, cyl, cone, sph, capsule, torus, disc, lathe, sweep, slab, blob, paintFn, paintGrad, mix, darken, lighten,
} from '../../src/art/kit.js';
import { chopstickHolder, sauceRack, luckyCat } from '../../src/art/stall.js';
import { biscuitJar } from '../../src/art/kopitiam.js';
import { dish } from '../../src/art/food.js';

// Colours the shared palette does not have.
const P = {
  oldWood: 0x9a6b41, oldWoodDark: 0x6d4728, jute: 0xb99560,
  teak: 0x8a5a36, teakDark: 0x5b3821, rosewood: 0x5a2a1c, timber: 0x4a2c1c,
  brass: 0xe0a83c, brassDark: 0xa9742a, brassLight: 0xffdc8a,
  jade: 0x2f9b7a, jadeDeep: 0x1d6f59, panel: 0x1c1430, panelEdge: 0xb3261c,
  tubeRed: 0xff2b38, tubeGold: 0xffae22, tubeCyan: 0x25d0ff, tubePink: 0xff4d9d, tubeGreen: 0x49f08a, tubeOrange: 0xff6a1a,
  lanternHot: 0xffa436, lanternMid: 0xf2452a, lanternRib: 0xb81717,
  mint: 0x9fe0cc, glass: 0xd6efe8, chrome: 0xdfe6ea,
};
const css = (hex) => '#' + new THREE.Color(hex).getHexString();
const UP = new THREE.Vector3(0, 1, 0);

/* ---------------------------------------------------------- shared helpers */

// An outline drawn in the XY plane ([[x, y], ...]) as a standing board, z from 0 to `thick`.
function board(outline, thick, bevel = 0.006) {
  const g = slab(outline.map(([x, y]) => [x, -y]), thick, bevel, 1);
  g.rotateX(Math.PI / 2);
  return g;
}

function roundRect(w, h, r, n = 5) {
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
function picture(w, h, px, draw, { lit = true, rough = 0.85, additive = false, opacity = 1, geo, alphaTest = 0, t } = {}) {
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
  m.userData.noBake = true; m.userData.noOutline = true;
  if (additive) m.userData.isHalo = true;
  return place(m, t);
}

// Bold sign lettering in the kit's display font, centred on (x, y) of a canvas. Characters
// with many strokes take a thinner outline, or their insides would fill up.
const DENSE = '锅端糕咖啡';
function signText(ctx, text, x, y, size, color, { bold = 0.06, stroke = null, strokeW = 0.16, gap = 0, vertical = false } = {}) {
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

function lamp(color, intensity, distance, p) {
  const l = new THREE.PointLight(color, intensity, distance, 1.6);
  l.position.set(...p);
  return l;
}

const halo = (color, size, opacity, p) => { const s = glow(color, size, opacity, { p }); s.userData.isHalo = true; return s; };
// The same soft light as a flat w x h patch facing +z: for light that falls on a wall or a
// board (a sprite turns to the camera and would cut into the wall).
function wash(color, w, h, opacity, p) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glow(color).material.map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  m.userData.noBake = m.userData.noOutline = m.userData.isHalo = true; m.renderOrder = 4;
  return place(m, { p });
}

/* ----------------------------------------------------- strokes of characters */

// Centre lines of the shop's own characters on a 100 x 100 square, y down, in stroke order.
// Used both for bent neon tubes and for brush lettering. Types: h 横, v 竖, f 折, p 撇, n 捺,
// d 点, k 竖弯钩, t 提.
const STROKES = {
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
function strokePath([type, pts], per = 10) {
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
function resample(pts, step) {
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
function brushChar(ctx, ch, x, y, size, color, { weight = 13, seed = 1, dry = 0.0, turn = 0 } = {}) {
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

/* ============================================================ chapter 1: stall */

/* ------------------------------------------------------------ hawker-3 招牌 */

// 普通款: three old planks nailed together, a wash of leftover cream paint, the name in red
// house paint. Hangs from a nail on a bit of rope, not quite straight.
function woodSign() {
  const R = rng(5), g = group([], null, 'woodSign'), W = 1.78, rows = [0.085, 0.27, 0.085], H = 0.44;
  const b = group([], { p: [0, -0.1, 0], r: [0, 0, 0.035] });
  for (const x of [-0.6, 0.6]) b.add(part(rbox(0.07, H + 0.02, 0.022, 0.006, 1), P.oldWoodDark, 'matte', { p: [x, 0, 0.011] }));
  const ends = [];
  const tops = [0, rows[0], rows[0] + rows[1]]; // distance of each plank's top edge from the top
  for (let i = 0; i < 3; i++) {
    const ph = rows[i], w = W - R() * 0.09 - (i === 1 ? 0 : 0.05), x = (R() - 0.5) * 0.04, y = H / 2 - tops[i] - ph / 2;
    ends.push([x - w / 2, x + w / 2]);
    b.add(part(paintGrad(rbox(w, ph - 0.012, 0.036, 0.012, 2), darken(P.oldWood, 0.12 + R() * 0.12), lighten(P.oldWood, R() * 0.12), 'x'), null, 'matte', { p: [x, y, 0.04] }));
    for (const nx of [-0.82, 0.82]) for (const ny of [-0.24 * ph, 0.24 * ph]) b.add(part(sph(0.0095, 7, 5), 0x5b5552, 'metal', { p: [nx + (R() - 0.5) * 0.01, y + ny, 0.059] }));
  }
  b.add(picture(W, H, 620, (ctx, w, h) => {
    const X = (m) => (m / W + 0.5) * w;
    for (let i = 0; i < 3; i++) {
      const row = (rows[i] / H) * h, top = (tops[i] / H) * h;
      ctx.save();
      ctx.beginPath(); ctx.roundRect(X(ends[i][0]) + 7, top + 7, X(ends[i][1]) - X(ends[i][0]) - 14, row - 14, 6); ctx.clip();
      // wood grain, then the worn cream wash in long dry strokes
      for (let j = 0; j < 16; j++) {
        ctx.strokeStyle = `rgba(66,38,18,${0.12 + R() * 0.22})`; ctx.lineWidth = 0.8 + R() * 1.8;
        const y = top + R() * row, a = R() * 6; ctx.beginPath();
        for (let x = 0; x <= w; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.008 + a) * 5);
        ctx.stroke();
      }
      for (let j = 0; j < 760 * rows[i] + 30; j++) {
        const y = top + (0.08 + R() * 0.84) * row, x0 = X(ends[i][0]) + (R() < 0.5 ? R() * 0.05 : R() * 0.7) * w, len = (0.15 + R() * 0.5) * w;
        ctx.strokeStyle = `rgba(250,238,208,${0.2 + R() * 0.35})`; ctx.lineWidth = 4 + R() * 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(Math.min(x0 + len, w * (0.93 + R() * 0.05)), y + (R() - 0.5) * 5); ctx.stroke();
      }
      ctx.restore();
    }
    // the lettering sits on its own canvas so that dry bristle marks do not cut the wash
    const ink = document.createElement('canvas'); ink.width = w; ink.height = h;
    const ic = ink.getContext('2d'), size = h * 0.545;
    // the name first and a little larger, then what is sold: [character, x in metres, size, brush width, turn, y]
    for (const [ch, x, k, weight, turn, dy] of [
      ['一', -0.68, 0.92, 17, -0.06, 0.0], ['锅', -0.412, 1.06, 11.6, 0.015, -0.002], ['端', -0.124, 1.06, 11.6, -0.02, -0.004],
      ['炒', 0.182, 0.94, 12.4, 0.02, 0.006], ['粿', 0.434, 0.94, 12.2, 0.03, -0.004], ['条', 0.682, 0.92, 12.2, -0.03, 0.008],
    ]) brushChar(ic, ch, X(x), h * (0.5 + dy), size * k, '#a3160c', { weight, seed: 4, dry: 0.3, turn });
    ic.fillStyle = '#a81d12'; // two runs of paint
    for (const [x, y, l] of [[-0.232, 0.69, 0.075], [0.43, 0.715, 0.055]]) { ic.fillRect(X(x), h * y, 5, h * l); ic.beginPath(); ic.arc(X(x) + 2.5, h * (y + l), 5, 0, TAU); ic.fill(); }
    ctx.drawImage(ink, 0, 0);
    ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = 0.9; // paint does not bridge the gaps
    for (const i of [1, 2]) ctx.fillRect(0, (tops[i] / H) * h - 3, w, 6);
  }, { t: { p: [0, 0, 0.0592] } }));
  g.add(b);
  // rope from two holes up to the nail
  const nail = [0.01, 0.4, 0.04];
  for (const sx of [-1, 1]) {
    const end = [sx * 0.68, H / 2 - 0.135 + sx * 0.024, 0.062];
    g.add(part(sweep([end, [end[0] * 0.98, end[1] + 0.07, 0.05], [sx * 0.28, 0.3, 0.035], nail], { rx: 0.0125, radial: 6, tubular: 18 }), P.jute, 'matte'));
    g.add(part(sph(0.026, 9, 7), darken(P.jute, 0.12), 'matte', { p: end, s: [1, 1, 0.8] }));
  }
  g.add(part(torus(0.024, 0.0115, 6, 14), P.jute, 'matte', { p: [nail[0], nail[1] - 0.012, nail[2]] }));
  g.add(part(cyl(0.009, 0.009, 0.07, 8), 0x77706c, 'metal', { p: [nail[0], nail[1], 0.035], r: [Math.PI / 2, 0, 0] }));
  g.add(part(cyl(0.02, 0.02, 0.008, 10), 0x8f8781, 'metal', { p: [nail[0], nail[1], 0.072], r: [Math.PI / 2, 0, 0] }));
  return bake(g);
}

// 升级款: the yellow lit box every hawker saves up for, on two steel feet.
function lightboxSign() {
  const g = group([], null, 'lightboxSign'), W = 2.12, H = 0.62, D = 0.17, z = 0.04 + D / 2;
  g.add(part(rbox(W, H, D, 0.045, 2), P.panelEdge, 'gloss', { p: [0, 0, z] }));
  g.add(part(rbox(W - 0.02, H - 0.02, 0.03, 0.03, 1), 0xd11f14, 'gloss', { p: [0, 0, z + D / 2 - 0.004] }));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { // chrome corner caps
    g.add(part(rbox(0.1, 0.1, D + 0.035, 0.03, 2), P.chrome, 'metal', { p: [sx * (W / 2 - 0.035), sy * (H / 2 - 0.035), z] }));
  }
  const fw = W - 0.13, fh = H - 0.13;
  g.add(picture(fw, fh, 560, (ctx, w, h) => {
    ctx.beginPath(); ctx.roundRect(0, 0, w, h, 16); ctx.clip();
    const bg = ctx.createLinearGradient(0, 0, 0, h); // two tubes behind the acrylic
    [[0, '#ffc21e'], [0.27, '#fff0a0'], [0.5, '#ffd43a'], [0.73, '#fff0a0'], [1, '#ffb81a']].forEach(([s, c]) => bg.addColorStop(s, c));
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    const rw = w * 0.555, rd = ctx.createLinearGradient(0, 0, 0, h);
    [[0, '#c9180f'], [0.27, '#f4412c'], [0.5, '#d8231a'], [0.73, '#f4412c'], [1, '#c01710']].forEach(([s, c]) => rd.addColorStop(s, c));
    ctx.fillStyle = rd; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(rw + h * 0.12, 0); ctx.lineTo(rw - h * 0.06, h); ctx.lineTo(0, h); ctx.fill();
    signText(ctx, '一', h * 0.375, h * 0.5, h * 0.68, '#ffe569', { bold: 0.07 }); // 一 is flat and stands a little closer
    signText(ctx, '锅端', h * 1.43, h * 0.5, h * 0.75, '#ffe569', { bold: 0.07, gap: 0.02 });
    signText(ctx, '炒粿条', rw + (w - rw) * 0.515, h * 0.5, h * 0.51, '#c8160d', { bold: 0.08, stroke: '#fffbe6', strokeW: 0.13, gap: 0.03 });
    const edge = ctx.createLinearGradient(0, 0, w, 0); // the light falls off at both ends
    [[0, 'rgba(120,20,0,.35)'], [0.07, 'rgba(120,20,0,0)'], [0.93, 'rgba(160,70,0,0)'], [1, 'rgba(160,70,0,.35)']].forEach(([s, c]) => edge.addColorStop(s, c));
    ctx.fillStyle = edge; ctx.fillRect(0, 0, w, h);
  }, { lit: false, t: { p: [0, 0, z + D / 2 + 0.0125] } }));
  // side vents, back rails, feet with bolts, the cable
  for (const sx of [-1, 1]) for (let i = -2; i <= 2; i++) g.add(part(rbox(0.006, 0.016, 0.09, 0.002, 1), darken(P.panelEdge, 0.45), 'soft', { p: [sx * (W / 2 + 0.001), i * 0.045, z] }));
  for (const sy of [-1, 1]) g.add(part(rbox(W * 0.8, 0.05, 0.045, 0.01, 1), C.steelDark, 'metal', { p: [0, sy * 0.18, 0.022] }));
  for (const sx of [-1, 1]) {
    g.add(part(cyl(0.022, 0.022, 0.13, 10), C.steelDark, 'metal', { p: [sx * 0.72, -H / 2 - 0.055, z] }));
    g.add(part(rbox(0.16, 0.024, 0.15, 0.01, 1), C.steelDark, 'metal', { p: [sx * 0.72, -H / 2 - 0.12, z] }));
  }
  g.add(part(sweep([[W / 2 - 0.03, -0.12, 0.06], [W / 2 + 0.07, -0.2, 0.06], [W / 2 + 0.06, -0.36, 0.07], [W / 2 - 0.04, -0.435, 0.08], [W / 2 - 0.14, -0.38, 0.05]], { rx: 0.011, radial: 6, tubular: 22 }), C.charcoal, 'soft'));
  g.add(wash(0xffb02e, 4.4, 2.3, 0.5, [0, 0, 0.004]), wash(0xffd86a, 2.5, 1.2, 0.2, [0.42, 0, z + D / 2 + 0.05]));
  return bake(g);
}

const NEON = {
  red: [P.tubeRed, 0xffc4b8], gold: [P.tubeGold, 0xfff4c4], cyan: [P.tubeCyan, 0xdcfbff], pink: [P.tubePink, 0xffd6ea],
  green: [P.tubeGreen, 0xe0ffe9], orange: [P.tubeOrange, 0xffe0b0], white: [0xffe9d2, 0xffffff],
};
// Bent glass tubes: lines = [{ pts: [[x, y], ...], c: name in NEON, r, closed, spill }].
function neonTubes(lines, z) {
  const g = group([], null, 'tubes');
  for (const { pts, c, r = 0.017, closed = false } of lines) {
    const [outer, core] = NEON[c], at = (dz) => pts.map(([x, y]) => [x, y, z + dz]);
    const tubular = Math.max(3, Math.min(120, pts.length * 2));
    g.add(part(sweep(at(0), { rx: r, radial: 8, tubular, closed }), outer, 'glow'));
    g.add(part(sweep(at(r * 0.72), { rx: r * 0.45, radial: 5, tubular, closed }), core, 'glow'));
  }
  return g;
}
// What those tubes throw onto the board behind them: the same lines, blurred, additive.
// spill < 1 is for characters of many tubes, whose light would add up to one flat patch.
function neonSpill(lines, w, h, z, dy = 0) {
  return picture(w, h, 300, (ctx, W, H) => {
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [blur, width, alpha] of [[26, 0.13, 0.55], [9, 0.055, 0.6]]) {
      ctx.filter = `blur(${blur}px)`;
      for (const { pts, c, closed, spill = 1 } of lines) {
        ctx.globalAlpha = alpha * spill; ctx.strokeStyle = css(NEON[c][0]); ctx.lineWidth = width * 300;
        ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo((x / w + 0.5) * W, (0.5 - (y - dy) / h) * H));
        if (closed) ctx.closePath();
        ctx.stroke();
      }
    }
  }, { additive: true, t: { p: [0, dy, z] } });
}
const glyphLines = (ch, cx, cy, size, c, r, spill) => STROKES[ch].map((s) => ({ pts: strokePath(s).map(([x, y]) => [cx + (x / 100 - 0.5) * size, cy + (0.5 - y / 100) * size]), c, r, spill }));

// 满星款: a neon crown for the stall. Dark lacquered board with a dome, a flaming wok in
// the dome, 一锅端 in red tube (锅 right under the wok), 炒粿条 in gold, a chaser of warm bulbs around the edge.
function neonSign() {
  const g = group([], null, 'neonSign');
  const hw = 1.13, y0 = -0.93, y1 = 0.42, r = 0.14, dome = 0.53, T = 0.09;
  // outline of the board: rounded box with a dome on its top edge; k insets it
  const outline = (k, n = 1) => {
    const pts = [], w = hw - k, b = y0 + k, t = y1 - k, R0 = r - k * 0.6, D0 = dome - k;
    const arc = (cx, cy, rad, a0, a1, m) => { for (let i = 0; i <= m; i++) { const a = lerp(a0, a1, i / m); pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); } };
    arc(w - R0, b + R0, R0, -Math.PI / 2, 0, 5 * n); arc(w - R0, t - R0, R0, 0, Math.PI / 2, 5 * n);
    const a = Math.asin((t - (y1 - 0.03)) / D0);
    arc(0, y1 - 0.03, D0, a, Math.PI - a, 22 * n);
    arc(-w + R0, t - R0, R0, Math.PI / 2, Math.PI, 5 * n); arc(-w + R0, b + R0, R0, Math.PI, Math.PI * 1.5, 5 * n);
    return pts;
  };
  const zb = 0.05;
  g.add(part(board(outline(0), T, 0.022), P.panelEdge, 'gloss', { p: [0, 0, zb] }));
  g.add(part(board(outline(0.012), 0.012, 0.004), 0xf0a92e, 'gloss', { p: [0, 0, zb + T - 0.004] }));
  g.add(part(board(outline(0.095), 0.014, 0.004), P.panel, 'soft', { p: [0, 0, zb + T + 0.002] }));
  const face = zb + T + 0.017;

  // chaser bulbs sit on the brass rim
  const bulbs = [], rim = outline(0.052, 2), step = 0.108, ring = resample([...rim, rim[0]], 0.012), nB = Math.floor((ring.length * 0.012) / step);
  for (let i = 0; i < nB; i++) {
    const [x, y] = ring[Math.floor((i / nB) * (ring.length - 1))];
    bulbs.push([x, y]);
    g.add(part(cyl(0.024, 0.028, 0.012, 10), P.brassDark, 'metal', { p: [x, y, face - 0.004], r: [Math.PI / 2, 0, 0] }));
    g.add(part(sph(0.022, 10, 7), i % 2 ? 0xfff0c4 : 0xffd070, 'glow', { p: [x, y, face + 0.014] }));
  }

  const lines = [];
  lines.push({ pts: outline(0.128), c: 'cyan', r: 0.013, closed: true });
  // 一 is a little shorter than the other two, so that 锅 and 端 can stand clear of each other
  for (const [ch, x, size, r, spill] of [['一', -0.622, 0.48, 0.029, 1], ['锅', -0.058, 0.56, 0.0245, 0.55], ['端', 0.558, 0.56, 0.0245, 0.55]]) lines.push(...glyphLines(ch, x, 0.004, size, 'red', r, spill));
  [...'炒粿条'].forEach((ch, i) => lines.push(...glyphLines(ch, (i - 1) * 0.6, -0.57, 0.39, 'gold', 0.0185)));
  // the wok: rim, bowl and two ears; flames below, noodles, a prawn and chives flying above
  const wy = 0.6, wr = 0.265, curve = (pts, n = 14) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))).getSpacedPoints(n).map((p) => [p.x, p.y]);
  lines.push({ pts: curve([[-wr, wy], [-wr * 0.82, wy - 0.085], [-wr * 0.4, wy - 0.142], [0, wy - 0.155], [wr * 0.4, wy - 0.142], [wr * 0.82, wy - 0.085], [wr, wy]], 18), c: 'cyan', r: 0.0155 });
  lines.push({ pts: [[-wr - 0.005, wy], [wr + 0.005, wy]], c: 'cyan', r: 0.0155 });
  for (const s of [-1, 1]) lines.push({ pts: curve([[s * (wr + 0.012), wy - 0.028], [s * (wr + 0.07), wy - 0.012], [s * (wr + 0.066), wy + 0.036], [s * (wr + 0.008), wy + 0.03]], 8), c: 'cyan', r: 0.011 });
  lines.push({ pts: curve([[-0.15, wy + 0.05], [-0.17, wy + 0.13], [-0.09, wy + 0.16], [-0.1, wy + 0.23], [-0.02, wy + 0.26]], 14), c: 'gold', r: 0.0165 });
  lines.push({ pts: curve([[-0.06, wy + 0.045], [-0.075, wy + 0.1], [0.005, wy + 0.13], [-0.01, wy + 0.195], [0.06, wy + 0.225]], 14), c: 'gold', r: 0.0165 });
  lines.push({ pts: curve([[0.09, wy + 0.055], [0.165, wy + 0.06], [0.2, wy + 0.125], [0.15, wy + 0.18], [0.095, wy + 0.155], [0.12, wy + 0.115]], 16), c: 'pink', r: 0.0185 });
  lines.push({ pts: [[0.045, wy + 0.055], [0.05, wy + 0.13]], c: 'green', r: 0.015 }, { pts: [[-0.215, wy + 0.06], [-0.24, wy + 0.13]], c: 'green', r: 0.015 });
  // small flourishes either side of the name
  for (const s of [-1, 1]) lines.push({ pts: [[s * 0.92, 0.3], [s * 0.92, -0.245]], c: 'pink', r: 0.011 });
  lines.push({ pts: [[-0.92, -0.315], [0.92, -0.315]], c: 'pink', r: 0.011 });

  // flames as filled glow tongues licking the wok from behind the name
  for (const [x, h, c] of [[-0.15, 0.1, P.tubeOrange], [-0.05, 0.13, P.tubeOrange], [0.05, 0.13, P.tubeOrange], [0.15, 0.1, P.tubeOrange]]) {
    const o = curve([[x - 0.035, wy - 0.262], [x - 0.036, wy - 0.262 + h * 0.4], [x, wy - 0.262 + h], [x + 0.036, wy - 0.262 + h * 0.4], [x + 0.035, wy - 0.262]], 12);
    lines.push({ pts: o, c: 'orange', r: 0.0135 });
  }
  g.add(neonSpill(lines, 2.46, 2.1, face + 0.004, 0));
  for (const [dy, o] of [[0.2, 0.34], [-0.2, 0.42]]) g.add(wash(P.tubeRed, 1.2, 0.72, o, [-0.6, dy, face + 0.006])); // one tube alone would leave the board above and below 一 dark
  g.add(picture(2.46, 2.1, 160, (ctx, w, h) => { // each bulb lights its bit of the rim
    for (const [x, y] of bulbs) { const X = (x / 2.46 + 0.5) * w, Y = (0.5 - y / 2.1) * h, q = ctx.createRadialGradient(X, Y, 0, X, Y, 13); q.addColorStop(0, 'rgba(255,214,130,.95)'); q.addColorStop(0.35, 'rgba(255,176,70,.45)'); q.addColorStop(1, 'rgba(255,150,40,0)'); ctx.fillStyle = q; ctx.fillRect(X - 13, Y - 13, 26, 26); }
  }, { additive: true, t: { p: [0, 0, face + 0.04] } }));
  g.add(neonTubes(lines, face + 0.036));

  // back frame and feet, the transformer on the side, halo on the wall behind
  for (const sy of [-0.6, 0.1]) g.add(part(rbox(1.9, 0.06, 0.05, 0.012, 1), C.steelDark, 'metal', { p: [0, sy, 0.025] }));
  for (const sx of [-1, 1]) {
    g.add(part(cyl(0.028, 0.028, 0.1, 10), P.brass, 'metal', { p: [sx * 0.72, y0 - 0.04, zb + T / 2] }));
    g.add(part(rbox(0.2, 0.03, 0.16, 0.012, 1), P.brass, 'metal', { p: [sx * 0.72, y0 - 0.09, zb + T / 2] }));
  }
  g.add(wash(0xff2f6a, 4.8, 3.4, 0.42, [0, -0.15, 0.004]), wash(0x2fa8ff, 3.4, 2.6, 0.42, [0, 0.7, 0.006]), wash(0xff8a2a, 3.8, 1.8, 0.2, [0, -0.85, 0.008]));
  g.add(wash(0xff4a4a, 2.1, 1.0, 0.22, [0, 0.03, face + 0.1]), wash(0xffb040, 2.1, 0.7, 0.16, [0, -0.56, face + 0.1]));
  g.add(lamp(0xff5a7a, 1.3, 4.5, [0, -0.1, 0.85]));
  return bake(g);
}

/* -------------------------------------------------------- hawker-6 客人的座位 */

// Stackable plastic stool with a grip hole, 0.44 tall, legs cut out as an arch on each side.
function plasticStool(color, turn = 0) {
  const g = group([], { r: [0, turn, 0] }, 'stool'), dark = darken(color, 0.22);
  g.add(part(rbox(0.31, 0.05, 0.31, 0.022, 2), color, 'gloss', { p: [0, 0.415, 0] }));
  g.add(part(rbox(0.33, 0.026, 0.33, 0.012, 1), lighten(color, 0.08), 'gloss', { p: [0, 0.4, 0] }));
  g.add(part(cyl(0.032, 0.032, 0.004, 16), darken(color, 0.62), 'matte', { p: [0, 0.4405, 0] }));
  g.add(part(torus(0.034, 0.005, 5, 18), lighten(color, 0.15), 'gloss', { p: [0, 0.44, 0], r: [Math.PI / 2, 0, 0] }));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    g.add(part(paintGrad(rbox(0.062, 0.41, 0.062, 0.02, 2), dark, color, 'y'), null, 'gloss', { p: [sx * 0.15, 0.2, sz * 0.15], r: [-sz * 0.09, 0, sx * 0.09] }));
  }
  for (const [x, z, ry] of [[0, 0.15, 0], [0, -0.15, 0], [0.15, 0, Math.PI / 2], [-0.15, 0, Math.PI / 2]]) g.add(part(rbox(0.27, 0.085, 0.02, 0.009, 1), darken(color, 0.08), 'gloss', { p: [x, 0.36, z], r: [0, ry, 0] }));
  for (const [x, z, ry] of [[0, 0.172, 0], [0, -0.172, 0], [0.172, 0, Math.PI / 2], [-0.172, 0, Math.PI / 2]]) g.add(part(rbox(0.3, 0.028, 0.018, 0.008, 1), dark, 'gloss', { p: [x, 0.15, z], r: [0, ry, 0] }));
  return g;
}

// Tall glass with a drink, ice and a straw. Origin under it, 0.2 tall with the straw.
function iceDrink(low, high, straw) {
  const g = group([
    part(lathe([[0.034, 0, 0xe8f4f2], [0.036, 0.01, 0xe8f4f2], [0.036, 0.01, low], [0.0438, 0.108, high], [0.0438, 0.108, 0xe8f4f2], [0.0455, 0.13, 0xe8f4f2], [0.041, 0.13, 0xe8f4f2], [0.04, 0.108, high], [0, 0.108, high]], 18), null, 'gloss'),
    part(cyl(0.0055, 0.0055, 0.15, 7), straw, 'soft', { p: [0.012, 0.13, 0.004], r: [0.1, 0, -0.22] }),
  ], null, 'drink');
  [[-0.014, 0.012, 0.4], [0.014, -0.014, 1.1], [-0.008, -0.018, 2]].forEach(([x, z, a]) => g.add(part(rbox(0.024, 0.02, 0.024, 0.006, 1), 0xf2fbfb, 'gloss', { p: [x, 0.114, z], r: [0.3, a, 0.2] })));
  return g;
}

// 普通款: one small plastic table and two stools that do not match.
function plainSeats() {
  const g = group([], null, 'plainSeats'), top = 0.68, S = 0.6;
  const white = 0xe9e6dc, shade = 0xc6c2b6;
  g.add(part(rbox(S, 0.035, S, 0.016, 2), white, 'soft', { p: [0, top - 0.018, 0] }));
  g.add(part(rbox(S - 0.04, 0.06, S - 0.04, 0.02, 1), shade, 'soft', { p: [0, top - 0.055, 0] }));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(part(paintGrad(cyl(0.027, 0.02, top - 0.04, 10), darken(shade, 0.2), white, 'y'), null, 'soft', { p: [sx * 0.245, (top - 0.04) / 2, sz * 0.245], r: [-sz * 0.05, 0, sx * 0.05] }));
  g.add(part(rbox(0.09, 0.018, 0.08, 0.004, 1), 0xb58a58, 'matte', { p: [0.265, 0.009, 0.265], r: [0, 0.4, 0] })); // cardboard under the short leg
  g.add(place(plasticStool(0x5f8fc4, 0.25), { p: [-0.6, 0, 0.1], r: [0, 0.25, 0] }));
  g.add(place(plasticStool(0xb9584a, -0.35), { p: [0.6, 0, 0.16], r: [0, -0.35, 0] }));
  // what is left on it: one glass of tea and a cloth
  g.add(place(iceDrink(0x9a5a26, 0xc98a4a, C.plasticRed), { p: [-0.1, top, 0.04] }));
  g.add(part(rbox(0.17, 0.016, 0.11, 0.008, 1), 0xdfe5e2, 'matte', { p: [0.13, top + 0.008, 0.06], r: [0, 0.5, 0] }));
  g.add(part(rbox(0.17, 0.018, 0.016, 0.006, 1), 0x7fa4c4, 'matte', { p: [0.118, top + 0.0085, 0.08], r: [0, 0.5, 0] }));
  return bake(g);
}

const onTable = (g, o, x, y, z, ry = 0, s = 1) => { g.add(place(o, { p: [x, y, z], r: [0, ry, 0], s })); return o; };

// 升级款: red folding table with a steel edge, four red stools, sauces, chopsticks and supper.
function foldingSeats() {
  const g = group([], null, 'foldingSeats'), top = 0.76, S = 0.96, red = 0xd9362a;
  g.add(part(rbox(S, 0.045, S, 0.02, 2), lighten(C.steel, 0.15), 'metal', { p: [0, top - 0.026, 0] }));
  g.add(part(rbox(S - 0.045, 0.02, S - 0.045, 0.009, 1), red, 'gloss', { p: [0, top - 0.01, 0] }));
  for (let i = -1; i <= 1; i += 2) { // white pinstripe frame printed in the formica
    g.add(part(box(S - 0.17, 0.002, 0.012), 0xffe9d6, 'gloss', { p: [0, top + 0.0005, i * (S / 2 - 0.09)] }));
    g.add(part(box(0.012, 0.002, S - 0.17), 0xffe9d6, 'gloss', { p: [i * (S / 2 - 0.09), top + 0.0005, 0] }));
  }
  const tube = lighten(C.steel, 0.1);
  for (const sz of [-1, 1]) { // crossing legs on two sides, a foot rail each, a tie bar between
    const z = sz * (S / 2 - 0.13);
    for (const s of [-1, 1]) g.add(part(sweep([[s * 0.36, top - 0.05, z + s * 0.012], [0, top * 0.5, z + s * 0.012], [-s * 0.38, 0.02, z + s * 0.012]], { rx: 0.018, radial: 8, tubular: 6 }), tube, 'metal'));
    g.add(part(sph(0.026, 8, 6), C.charcoal, 'soft', { p: [0, top * 0.5, z] }));
    for (const s of [-1, 1]) g.add(part(cyl(0.024, 0.024, 0.04, 8), C.charcoal, 'soft', { p: [s * 0.38, 0.02, z - s * 0.012] }));
  }
  g.add(part(cyl(0.015, 0.015, S - 0.26, 8), tube, 'metal', { p: [0, top * 0.5, 0], r: [Math.PI / 2, 0, 0] }));
  for (const [x, z, a] of [[-0.8, 0.2, 0.2], [0.8, 0.14, -0.15], [-0.22, 0.82, 0.12], [0.3, -0.8, 0.3]]) g.add(place(plasticStool(0xe0261c, a), { p: [x, 0, z], r: [0, a, 0] }));
  onTable(g, chopstickHolder(), -0.12, top, -0.29, 0, 1.25);
  onTable(g, sauceRack(), 0.17, top, -0.28, -0.1, 1.2);
  onTable(g, dish('ckt', { egg: true }), -0.17, top, 0.12, 0.3);
  onTable(g, iceDrink(0x8a4a1e, 0xd89a5a, C.plasticYellow), 0.13, top, 0.2, 0.4, 1.15);
  onTable(g, iceDrink(0x9ed04a, 0xd6f08a, C.plasticRed), 0.31, top, 0.05, 1.4, 1.15);
  // a pair of chopsticks laid ready and a box of tissues
  for (const dx of [0, 0.02]) g.add(part(cyl(0.0055, 0.004, 0.24, 6), 0xf0d9a8, 'soft', { p: [0.07 + dx, top + 0.006, 0.12], r: [Math.PI / 2, 0, 0.05] }));
  g.add(part(rbox(0.13, 0.065, 0.09, 0.012, 1), 0x3fb0a0, 'soft', { p: [-0.34, top + 0.033, -0.24], r: [0, 0.3, 0] }));
  g.add(part(blob(0.032, { squash: 0.9, amp: 0.3, seed: 6, ws: 9, hs: 6 }), 0xffffff, 'matte', { p: [-0.34, top + 0.085, -0.24] }));
  return bake(g);
}

// A big parasol, origin at the top of its pole's collar (y = rim height is negative):
// n panels in alternating colours, each sagging a little between its ribs, scalloped
// valance, a warm-lit underside. Returns a group whose rim is at y = 0 and top at y = h.
function parasol(R0, h, n, colors) {
  const g = group([], null, 'parasol'), U = 6, V = 7;
  const at = (i, u, v) => { // u across the panel, v from the top (0) to the rim (1), then the valance
    const a = ((i + u) / n) * TAU, k = Math.min(v, 1), sag = Math.sin(u * Math.PI) * 0.045 * k;
    const r = R0 * k * (1 - 0.045 * Math.sin(u * Math.PI) * k), y = h * (1 - Math.pow(k, 1.18)) - sag * 0.7;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  };
  for (let i = 0; i < n; i++) {
    const top = [], under = [], idx = [], idxU = [], col = new THREE.Color(colors[i % colors.length]);
    for (let v = 0; v <= V; v++) for (let u = 0; u <= U; u++) { const p = at(i, u / U, v / V); top.push(...p); under.push(p[0], p[1] - 0.014, p[2]); }
    for (let v = 0; v < V; v++) for (let u = 0; u < U; u++) {
      const a = v * (U + 1) + u, b = a + 1, c = a + U + 1, d = c + 1;
      idx.push(a, b, c, b, d, c); idxU.push(a, c, b, b, c, d);
    }
    const mk = (pos, ix) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(ix); q.computeVertexNormals(); return q; };
    const hx = col.getHex();
    g.add(part(paintFn(mk(top, idx), (x, y) => mix(darken(hx, 0.1), lighten(hx, 0.05), clamp(y / h))), null, 'soft'));
    // underside lit by the bulbs: brightest toward the rim where they hang
    const lit = mix(hx, 0xffb45a, 0.3);
    g.add(part(paintFn(mk(under, idxU), (x, y, z) => mix(darken(lit, 0.45), lighten(lit, 0.06), Math.pow(clamp(Math.hypot(x, z) / R0), 1.2))), null, 'soft'));
    // valance: one round tongue per panel
    const am = ((i + 0.5) / n) * TAU, w = 2 * R0 * Math.sin(Math.PI / n), o = [[-w / 2, 0.02], [-w / 2, -0.07]];
    for (let k = 1; k < 9; k++) { const a = Math.PI * (k / 9); o.push([-Math.cos(a) * w / 2, -0.07 - Math.sin(a) * 0.1]); }
    o.push([w / 2, -0.07], [w / 2, 0.02]);
    const d = R0 * Math.cos(Math.PI / n);
    g.add(group([
      part(board(o, 0.014, 0), colors[(i + 1) % colors.length], 'soft', { p: [0, 0, 0] }),
      part(sweep(o.slice(1, -1).map(([x, y]) => [x, y + 0.004, 0.008]), { rx: 0.009, radial: 5, tubular: 18 }), P.brass, 'soft'),
    ], { p: [Math.cos(am) * d, -0.02, Math.sin(am) * d], r: [0, Math.PI / 2 - am, 0] }));
    // rib seam on top
    const a = (i / n) * TAU, pts = [];
    for (let v = 0; v <= 6; v++) { const p = at(i, 0, v / 6); pts.push([p[0], p[1] + 0.006, p[2]]); }
    g.add(part(sweep(pts, { rx: 0.009, radial: 5, tubular: 12 }), darken(colors[0], 0.18), 'soft'));
    g.add(part(sph(0.02, 8, 6), P.brass, 'metal', { p: [Math.cos(a) * R0, 0, Math.sin(a) * R0] }));
  }
  g.add(part(lathe([[0.09, h - 0.03], [0.1, h], [0.05, h + 0.05], [0.028, h + 0.075], [0.045, h + 0.115], [0.03, h + 0.155], [0, h + 0.18]], 16), P.brass, 'metal'));
  return g;
}

// Stand fan facing +z, about 1.4 tall. Blades are the dynamic node 'blades'.
function standFan(color = 0x2fb6b0) {
  const g = group([], null, 'standFan'), dark = 0x2f3a44, headY = 1.12, r = 0.27;
  g.add(part(lathe([[0, 0], [0.2, 0], [0.215, 0.02], [0.19, 0.045], [0.05, 0.075], [0.034, 0.12]], 24), dark, 'gloss'));
  g.add(part(cyl(0.018, 0.026, 0.98, 12), P.chrome, 'metal', { p: [0, 0.56, -0.06] }));
  g.add(part(cyl(0.034, 0.034, 0.06, 12), color, 'gloss', { p: [0, 0.72, -0.06] }));
  const head = group([], { p: [0, headY, 0], r: [-0.08, 0, 0] });
  head.add(part(capsule(0.072, 0.11, 6, 14), color, 'gloss', { p: [0, 0, -0.13], r: [Math.PI / 2, 0, 0] }));
  for (const [rr, z, w] of [[r, 0, 0.012], [r * 0.93, 0.05, 0.006], [r * 0.93, -0.05, 0.006], [r * 0.55, 0.075, 0.0045]]) head.add(part(torus(rr, w, 6, 32), P.chrome, 'metal', { p: [0, 0, z] }));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU, c = Math.cos(a), s = Math.sin(a);
    head.add(part(sweep([[c * 0.045, s * 0.045, 0.084], [c * r * 0.6, s * r * 0.6, 0.074], [c * r * 0.93, s * r * 0.93, 0.05], [c * r, s * r, 0]], { rx: 0.0035, radial: 4, tubular: 6, caps: false }), P.chrome, 'metal'));
  }
  head.add(part(cyl(0.052, 0.052, 0.014, 18), color, 'gloss', { p: [0, 0, 0.086], r: [Math.PI / 2, 0, 0] }), part(cyl(0.03, 0.03, 0.018, 14), C.gold, 'gloss', { p: [0, 0, 0.088], r: [Math.PI / 2, 0, 0] }));
  head.add(fanBlades(r * 0.86, 3, 0xaef0e6, 0.35));
  g.add(head);
  return g;
}

// Moulded plastic fan blades in the XY plane, spinning about z.
function fanBlades(r, n, color, tilt, turn = 0.4) {
  const b = group([part(cyl(r * 0.2, r * 0.2, 0.05, 14), darken(color, 0.15), 'gloss', { r: [Math.PI / 2, 0, 0] })], null, 'blades');
  for (let i = 0; i < n; i++) {
    const o = [];
    for (let k = 0; k <= 14; k++) { const a = (k / 14) * TAU, x = Math.cos(a), y = Math.sin(a); o.push([r * (0.58 + 0.41 * x), r * 0.36 * y * (1 + 0.35 * x) + r * 0.06]); }
    b.add(group([part(board(o, 0.01, 0.003), i % 2 ? color : lighten(color, 0.12), 'gloss', { r: [tilt, 0, 0] })], { r: [0, 0, turn + (i / n) * TAU] }));
  }
  return dynamic(b, 'blades');
}

// Round timber stool with a red cushion, 0.47 tall.
function cushionStool() {
  const g = group([
    part(cyl(0.165, 0.155, 0.035, 22), P.teak, 'soft', { p: [0, 0.4, 0] }),
    part(lathe([[0, 0.415], [0.15, 0.415], [0.172, 0.432], [0.17, 0.455], [0.14, 0.472], [0.02, 0.468], [0, 0.464]], 24), 0xd42a22, 'soft'),
    part(torus(0.168, 0.0075, 6, 28), P.brass, 'soft', { p: [0, 0.425, 0], r: [Math.PI / 2, 0, 0] }),
    part(sph(0.014, 8, 5), P.brass, 'soft', { p: [0, 0.466, 0], s: [1, 0.6, 1] }),
    part(torus(0.135, 0.011, 6, 20), P.teakDark, 'soft', { p: [0, 0.15, 0], r: [Math.PI / 2, 0, 0] }),
  ], null, 'cushionStool');
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.6; g.add(part(cyl(0.019, 0.015, 0.4, 9), P.teak, 'soft', { p: [Math.cos(a) * 0.132, 0.2, Math.sin(a) * 0.132], r: [Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1] })); }
  return g;
}

// A young green coconut with its top cut off and a straw in it.
function coconut() {
  return group([
    part(lathe([[0, 0, 0x6fae3a], [0.05, 0, 0x6fae3a], [0.085, 0.04, 0x86c74a], [0.088, 0.08, 0x86c74a], [0.066, 0.118, 0xa6d86a], [0.066, 0.118, 0xf3ead0], [0.05, 0.135, 0xfff8e6], [0.03, 0.136, 0xfff8e6], [0.028, 0.12, 0xdfeedd], [0, 0.12, 0xdfeedd]], 18), null, 'gloss'),
    part(cyl(0.0065, 0.0065, 0.14, 7), C.plasticRed, 'soft', { p: [0.022, 0.17, 0], r: [0, 0, -0.3] }),
    part(cone(0.034, 0.012, 14), 0xff8fb0, 'soft', { p: [-0.03, 0.146, 0.02], r: [0.5, 0, 0.3] }),
  ], null, 'coconut');
}

// 满星款: a round table under a striped parasol with a ring of warm bulbs, cushioned
// stools, supper on a checked cloth, and a stand fan.
function parasolSeats() {
  const g = group([], null, 'parasolSeats'), top = 0.76, r = 0.62, rimY = 1.98, R0 = 1.24, n = 12;
  // table: brass-footed pedestal, checked cloth with a scalloped skirt
  g.add(part(lathe([[0, 0], [0.3, 0], [0.31, 0.03], [0.22, 0.06], [0.07, 0.1], [0.05, 0.16], [0.05, 0.7]], 24), 0x3a2f35, 'gloss'));
  g.add(part(torus(0.3, 0.012, 6, 30), P.brass, 'metal', { p: [0, 0.035, 0], r: [Math.PI / 2, 0, 0] }));
  g.add(part(cyl(r, r, 0.03, 40), C.cream, 'soft', { p: [0, top - 0.018, 0] }));
  const cloth = new THREE.CircleGeometry(r + 0.004, 48); cloth.rotateX(-Math.PI / 2);
  const cu = cloth.attributes.uv, cp = cloth.attributes.position;
  for (let i = 0; i < cu.count; i++) cu.setXY(i, cp.getX(i) / (2 * r + 0.02) + 0.5, 0.5 - cp.getZ(i) / (2 * r + 0.02));
  g.add(picture(1, 1, 512, (ctx, w, h) => {
    ctx.fillStyle = '#fff6e6'; ctx.fillRect(0, 0, w, h);
    const s = w / 14; ctx.fillStyle = 'rgba(214,40,32,.5)';
    for (let i = 0; i < 14; i += 2) { ctx.fillRect(i * s, 0, s, h); ctx.fillRect(0, i * s, w, s); }
    ctx.strokeStyle = '#d6282a'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - 10, 0, TAU); ctx.stroke();
  }, { geo: cloth, rough: 0.8, alphaTest: 0.5, t: { p: [0, top + 0.0005, 0] } }));
  { // skirt: folds run around it, hem in red with a gold line
    const N = 96, rows = [[0, r + 0.004, 0, 0xd6282a], [0.012, r + 0.012, 0.1, 0xd6282a], [0.02, r + 0.014, 0.12, 0xfff2de], [0.13, r + 0.03, 0.75, 0xfff2de], [0.133, r + 0.03, 0.75, P.brass], [0.147, r + 0.032, 0.8, P.brass], [0.15, r + 0.032, 0.8, 0xd6282a], [0.21, r + 0.04, 1, 0xc82024]];
    const pos = [], col = [], idx = [], c = new THREE.Color();
    rows.forEach(([dy, rad, k, color]) => { for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, f = Math.sin(a * 16), rr = rad + f * 0.02 * k; pos.push(Math.cos(a) * rr, top - dy - (k === 1 ? 0.018 * (0.5 + 0.5 * Math.cos(a * 16)) : 0), Math.sin(a) * rr); c.set(color).multiplyScalar(1 - 0.22 * k * (0.5 - 0.5 * f)); col.push(c.r, c.g, c.b); } });
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(idx); q.computeVertexNormals();
    g.add(part(q, null, 'matte'));
  }
  // parasol
  g.add(part(cyl(0.028, 0.03, rimY + 0.5 - top + 0.1, 14), P.teak, 'soft', { p: [0, (rimY + 0.5 + top) / 2 - 0.02, 0] }));
  g.add(part(lathe([[0.075, top], [0.08, top + 0.012], [0.045, top + 0.03], [0.04, top + 0.07], [0.03, top + 0.08]], 18), P.brass, 'metal'));
  g.add(place(parasol(R0, 0.52, n, [0xdf2f26, 0xfff3df]), { p: [0, rimY, 0], r: [0, 0.13, 0] }));
  // ring of bulbs: one under every seam, wire swagging between them
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU - 0.13, a1 = ((i + 1) / n) * TAU - 0.13, rr = R0 - 0.1, am = (a0 + a1) / 2;
    const A = [Math.cos(a0) * rr, rimY - 0.05, Math.sin(a0) * rr], B = [Math.cos(a1) * rr, rimY - 0.05, Math.sin(a1) * rr], M = [Math.cos(am) * rr, rimY - 0.2, Math.sin(am) * rr];
    g.add(part(sweep([A, [lerp(A[0], M[0], 0.55), rimY - 0.155, lerp(A[2], M[2], 0.55)], M, [lerp(B[0], M[0], 0.55), rimY - 0.155, lerp(B[2], M[2], 0.55)], B], { rx: 0.0065, radial: 5, tubular: 14, caps: false }), C.charcoal, 'soft'));
    g.add(part(cyl(0.018, 0.022, 0.045, 9), C.charcoal, 'soft', { p: [M[0], M[1] - 0.02, M[2]] }));
    g.add(part(sph(0.046, 12, 9), 0xfff0c0, 'glow', { p: [M[0], M[1] - 0.075, M[2]], s: [1, 1.12, 1] }));
    g.add(halo(0xffbe60, 0.56, 0.7, [M[0], M[1] - 0.075, M[2]]));
  }
  g.add(halo(0xffb45a, 2.4, 0.2, [0, 1.6, 0]));
  g.add(lamp(0xffb866, 6.5, 4.6, [0, 1.7, 0.45]));
  // stools around it (none right in front of the camera's view of the food)
  for (const a of [0.35, 1.32, 2.55, 3.75, 5.3]) g.add(place(cushionStool(), { p: [Math.cos(a) * 0.92, 0, Math.sin(a) * 0.92], s: 1.08 }));
  // supper
  onTable(g, dish('ckt', { egg: true }), 0.06, top, 0.33, 0.2);
  onTable(g, dish('ohchien'), -0.32, top, 0.04, 0.8);
  onTable(g, dish('hokkien'), 0.34, top, -0.02, -0.4);
  onTable(g, coconut(), -0.24, top, 0.34, 0.5, 1.15);
  onTable(g, coconut(), 0.38, top, 0.27, 2.2, 1.15);
  onTable(g, iceDrink(0xe08a2a, 0xffc45a, C.plasticGreen), 0.03, top, -0.3, 0.4, 1.15);
  onTable(g, chopstickHolder(), -0.17, top, -0.28, 0, 1.15);
  const fan = standFan(); g.add(place(fan, { p: [1.2, 0, -0.35], r: [0, -0.4, 0] }));
  bake(g);
  return spinning(g, 9);
}

// Give a group whose dynamic nodes are called 'blades' an update(t) that turns them.
function spinning(g, speed, axis = 'z') {
  const spin = []; g.traverse((o) => { if (o.name === 'blades') spin.push([o, o.rotation[axis]]); });
  g.userData.update = (t) => { for (const [o, r0] of spin) o.rotation[axis] = r0 - t * speed; };
  return g;
}

/* ------------------------------------------------------------- hawker-9 灯饰 */

const HOOK = 1.5; // hooks at x = -HOOK and HOOK, y = 0

// y of a wire sagging by `sag` between x0 and x1 (both at y = 0).
const sagY = (x, x0, x1, sag) => { const t = (x - x0) / (x1 - x0); return -sag * 4 * t * (1 - t); };
function wire(x0, x1, sag, { r = 0.0085, z = 0, color = 0x1c1a22, n = 12, y = 0 } = {}) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); pts.push([x, y + sagY(x, x0, x1, sag), z]); }
  return part(sweep(pts, { rx: r, radial: 5, tubular: n * 3 }), color, 'soft');
}
const hook = (x, z = 0, color = C.steelDark) => group([
  part(torus(0.024, 0.007, 6, 14), color, 'metal', { p: [0, -0.012, 0] }),
  part(cyl(0.02, 0.02, 0.014, 10), color, 'metal', { p: [0, 0.018, 0] }),
], { p: [x, 0, z] });

// 普通款: two bare bulbs on a single wire.
function bareBulbs() {
  const g = group([hook(-HOOK), hook(HOOK)], null, 'bareBulbs'), sag = 0.16;
  g.add(wire(-HOOK, HOOK, sag));
  for (const [x, drop, tilt] of [[-0.62, 0.17, 0.03], [0.62, 0.13, -0.05]]) {
    const y = sagY(x, -HOOK, HOOK, sag);
    g.add(group([
      part(sph(0.02, 8, 6), 0x1c1a22, 'soft', { s: [1.6, 0.9, 1] }), // taped joint
      part(cyl(0.007, 0.007, drop, 6), 0x1c1a22, 'soft', { p: [0, -drop / 2, 0] }),
      part(cyl(0.026, 0.034, 0.07, 14), 0x2b2830, 'gloss', { p: [0, -drop - 0.025, 0] }),
      part(lathe([[0.022, 0], [0.03, -0.025], [0.052, -0.06], [0.056, -0.085], [0.044, -0.118], [0.02, -0.136], [0, -0.139]].reverse(), 18), 0xffe7ae, 'glow', { p: [0, -drop - 0.05, 0] }),
      halo(0xffc873, 0.62, 0.5, [0, -drop - 0.13, 0]),
    ], { p: [x, y, 0], r: [0, 0, tilt] }));
  }
  // the spare end of the wire, coiled up at the right hook
  g.add(part(torus(0.05, 0.0085, 6, 18), 0x1c1a22, 'soft', { p: [HOOK - 0.01, -0.075, 0.012], r: [0, 0.3, 0] }), part(torus(0.045, 0.0085, 6, 18), 0x1c1a22, 'soft', { p: [HOOK + 0.004, -0.085, 0.02], r: [0.1, -0.2, 0] }));
  return bake(g);
}

const FESTOON = [0xff3b30, 0xffc21f, 0x37d06a, 0x3a9bff, 0xff7a1a, 0xff5fa8];

// 升级款: strings of fat coloured bulbs in three swags, a second string looping behind.
function colourFestoon() {
  const g = group([], null, 'colourFestoon'); let k = 0;
  const string = (stops, sag, n, z, s, sh = 0) => {
    for (let b = 0; b < stops.length - 1; b++) {
      const x0 = stops[b], x1 = stops[b + 1];
      g.add(wire(x0, x1, sag, { r: 0.0095, z, color: 0x1f3a2e }));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = lerp(x0, x1, t), y = sagY(x, x0, x1, sag), color = FESTOON[(k++ + sh) % FESTOON.length], r = 0.052 * s;
        g.add(part(cyl(0.021 * s, 0.025 * s, 0.05 * s, 10), 0x1f3a2e, 'soft', { p: [x, y - 0.022 * s, z] }));
        const prof = []; // pear shape, a little paler where the filament sits
        for (let j = 0; j <= 14; j++) { const a = lerp(-Math.PI / 2, 1.12, j / 14); prof.push([Math.cos(a) * 0.052 * (1 - 0.12 * Math.max(0, Math.sin(a))), -0.098 + Math.sin(a) * (a > 0 ? 0.066 : 0.054)]); }
        const body = paintFn(lathe(prof, 20), (px, py) => mix(lighten(color, 0.3), color, clamp(Math.abs(py + 0.095) / 0.045)));
        g.add(part(body, null, 'glow', { p: [x, y - 0.01 * s, z], s }));
        g.add(halo(color, 0.4 * s, 0.62, [x, y - 0.095 * s, z + r]));
      }
    }
  };
  string([-HOOK, -0.5, 0.5, HOOK], 0.26, 5, 0.03, 1.12);
  string([-HOOK, 0, HOOK], 0.5, 6, -0.12, 0.86, 3);
  for (const x of [-HOOK, -0.5, 0.5, HOOK]) g.add(hook(x));
  g.add(hook(0, -0.12));
  return bake(g);
}

// Red silk lantern with gold caps and a tassel, hanging from its origin. r = radius.
function goldLantern(r, char) {
  const ry = r * 0.84, neck = 0.1, cy = -neck - ry * 0.98 - 0.02, seg = 32, rings = 12, prof = [];
  for (let i = 0; i <= rings; i++) { const a = lerp(-1.25, 1.25, i / rings); prof.push([Math.cos(a) * r, cy + Math.sin(a) * ry]); }
  const hot = new THREE.Color(0xff8a2a), mid = new THREE.Color(0xe8281a), rib = new THREE.Color(0x9c0f12), c = new THREE.Color();
  const body = paintFn(lathe(prof, seg), (x, y, z) => {
    const k = Math.abs(y - cy) / ry, col = Math.round((Math.atan2(z, x) / TAU) * seg);
    c.copy(hot).lerp(mid, Math.min(1, 0.25 + k * 1.5));
    if (col % 4 === 0) c.lerp(rib, 0.72);
    return c.lerp(rib, Math.pow(k, 3) * 0.55);
  });
  const capR = Math.cos(1.25) * r + 0.02, topY = cy + ry * 0.95, botY = cy - ry * 0.95;
  const cap = (s) => { const q = [[0, 0.05 * s], [capR * 0.55, 0.05 * s], [capR * 0.8, 0.03 * s], [capR * 1.08, 0.012 * s], [capR * 1.16, -0.008 * s], [capR * 1.04, -0.022 * s]]; return lathe(s > 0 ? q.reverse() : q, 22); };
  const g = group([
    part(body, null, 'glow'),
    part(cap(1), P.brass, 'gloss', { p: [0, topY, 0] }), part(cap(-1), P.brass, 'gloss', { p: [0, botY, 0] }),
    part(cyl(0.0085, 0.0085, neck, 6), P.brassDark, 'soft', { p: [0, -neck / 2, 0] }),
    // gold fretwork hoops top and bottom of the silk
    ...[0.72, -0.72].map((k) => part(torus(Math.sqrt(1 - k * k) * r + 0.004, 0.0075, 6, 36), P.brass, 'gloss', { p: [0, cy + k * ry, 0], r: [Math.PI / 2, 0, 0] })),
    part(sph(0.03, 12, 8), P.brass, 'gloss', { p: [0, botY - 0.075, 0] }),
    part(paintGrad(cyl(0.021, 0.05, 0.2, 14), 0xb01616, 0xee3a2a, 'y'), null, 'matte', { p: [0, botY - 0.19, 0] }),
    part(cyl(0.024, 0.026, 0.03, 12), P.brass, 'gloss', { p: [0, botY - 0.105, 0] }),
    halo(0xff5a24, r * 4.6, 0.55, [0, cy, 0]),
  ], null, 'lantern');
  const px = 300, face = picture(r * 1.25, r * 1.25, px / (r * 1.25), (ctx, w) => {
    ctx.strokeStyle = '#ffdf8c'; ctx.lineWidth = w * 0.045; ctx.beginPath(); ctx.arc(w / 2, w / 2, w * 0.44, 0, TAU); ctx.stroke();
    if (STROKES[char]) brushChar(ctx, char, w / 2, w / 2, w * 0.58, '#ffe79a', { weight: 14 });
    else signText(ctx, char, w / 2, w / 2, w * 0.58, '#ffe79a', { bold: 0.07 });
  }, { lit: false });
  const pos = face.geometry = new THREE.PlaneGeometry(r * 1.25, r * 1.25, 10, 10), pa = pos.attributes.position; // wrap it onto the silk
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i); pa.setZ(i, Math.sqrt(Math.max(0, 1 - (x * x) / (r * r) - (y * y) / (ry * ry))) * r + 0.006); }
  g.add(place(face, { p: [0, cy, 0] }));
  return g;
}

// Swag of red silk with a gold fringe between x0 and x1, hanging from y = 0.
function silkSwag(x0, x1, drop) {
  const U = 26, V = 9, pos = [], col = [], idx = [], c = new THREE.Color(), fringe = [];
  for (let v = 0; v <= V; v++) for (let u = 0; u <= U; u++) {
    const s = u / U, t = v / V, hang = Math.pow(Math.sin(Math.PI * s), 0.8), y = -0.02 - hang * lerp(0.03, drop, t) - 0.018 * t;
    const fold = Math.sin(t * Math.PI * 3.2 + 0.4);
    pos.push(lerp(x0, x1, s), y, 0.02 + 0.026 * fold * (0.35 + 0.65 * hang) + 0.02 * hang);
    c.set(0xe02a22).multiplyScalar(0.72 + 0.28 * (0.5 + 0.5 * fold)); col.push(c.r, c.g, c.b);
    if (v === V) fringe.push([lerp(x0, x1, s), y, 0.03 + 0.026 * fold * (0.35 + 0.65 * hang) + 0.02 * hang]);
  }
  for (let v = 0; v < V; v++) for (let u = 0; u < U; u++) { const a = v * (U + 1) + u, b = a + 1, d = a + U + 1; idx.push(a, d, b, b, d, d + 1); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(idx); q.computeVertexNormals();
  const g = group([part(q, null, 'soft'), part(sweep(fringe, { rx: 0.011, radial: 6, tubular: 40 }), P.brass, 'gloss')], null, 'swag');
  for (let i = 1; i < fringe.length - 1; i++) g.add(part(cyl(0.0085, 0.0045, 0.055, 5), i % 2 ? P.brassLight : P.brass, 'soft', { p: [fringe[i][0], fringe[i][1] - 0.034, fringe[i][2]] }));
  return g;
}

// 满星款: silk swags with gold fringe, five gold-trimmed lanterns, warm bulbs in between.
function lanternRow() {
  const g = group([], null, 'lanternRow'), xs = [-1.24, -0.68, 0, 0.68, 1.24];
  g.add(part(cyl(0.017, 0.017, HOOK * 2 + 0.02, 10), P.brass, 'metal', { p: [0, -0.005, 0], r: [0, 0, Math.PI / 2] }));
  for (const sx of [-1, 1]) g.add(part(sph(0.036, 12, 8), P.brass, 'metal', { p: [sx * HOOK, -0.005, 0] }));
  const stops = [-HOOK, -0.98, -0.34, 0.34, 0.98, HOOK];
  for (let i = 0; i < stops.length - 1; i++) g.add(place(silkSwag(stops[i], stops[i + 1], i === 0 || i === 4 ? 0.15 : 0.19), { p: [0, 0, 0.012] }));
  for (const x of stops.slice(1, -1)) g.add(part(sph(0.036, 12, 8), P.brass, 'gloss', { p: [x, -0.022, 0.05], s: [1, 1, 0.7] })); // gold rosettes at the gathers
  // the warm bulbs hang at the gathers, between the lanterns
  for (const x of stops) {
    const y = -0.2;
    g.add(part(cyl(0.006, 0.006, 0.17, 5), 0x3a2020, 'soft', { p: [x, y / 2 - 0.015, 0.02] }));
    g.add(part(cyl(0.021, 0.027, 0.045, 12), P.brass, 'metal', { p: [x, y - 0.018, 0.02] }));
    g.add(part(sph(0.05, 14, 10), 0xfff0c4, 'glow', { p: [x, y - 0.08, 0.02], s: [1, 1.12, 1] }));
    g.add(halo(0xffcf7a, 0.62, 0.6, [x, y - 0.08, 0.05]));
  }
  xs.forEach((x, i) => {
    const mid = i === 2, l = goldLantern(mid ? 0.3 : i % 2 ? 0.24 : 0.215, ['满', '福', '满', '福', '满'][i]);
    g.add(place(l, { p: [x, mid ? -0.16 : i % 2 ? -0.17 : -0.1, 0.03], r: [0, 0, [0.03, -0.02, 0, 0.025, -0.03][i]] }));
  });
  g.add(lamp(0xff8a3c, 3.4, 4.5, [0, -0.45, 0.9]));
  return bake(g);
}

/* ========================================================= chapter 2: kopitiam */

/* ------------------------------------------------------------- kopitiam-3 墙上 */

// 普通款: the supplier's old tear-off calendar on a nail.
function dayCalendar() {
  const g = group([], null, 'dayCalendar'), W = 0.46, H = 0.7, R = rng(8), y0 = -0.06;
  g.add(part(rbox(W, H, 0.012, 0.005, 1), 0xb5372a, 'matte', { p: [0, y0, 0.008] }));
  g.add(picture(W - 0.012, H - 0.012, 900, (ctx, w, h) => {
    ctx.fillStyle = '#bf3a2b'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e3b75a'; ctx.lineWidth = 5; ctx.strokeRect(14, 14, w - 28, h - 28); ctx.lineWidth = 2; ctx.strokeRect(24, 24, w - 48, h - 48);
    // faded picture: two peonies in a cloud-shaped window, then the shop's name
    ctx.save(); ctx.beginPath(); ctx.ellipse(w / 2, h * 0.17, w * 0.38, h * 0.105, 0, 0, TAU); ctx.fillStyle = '#ecd8ac'; ctx.fill(); ctx.clip();
    for (const [x, y, s] of [[0.36, 0.185, 1], [0.62, 0.16, 0.9]]) {
      for (const [dx, dy, a] of [[-46, 26, 0.5], [48, 22, -0.4], [8, 44, 1.4]]) { ctx.fillStyle = '#5c8a5a'; ctx.beginPath(); ctx.ellipse(w * x + dx * s, h * y + dy * s, 30 * s, 11 * s, a, 0, TAU); ctx.fill(); }
      for (let r = 3; r > 0; r--) for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r; ctx.fillStyle = ['#f3c3b4', '#e58f84', '#d4685f'][3 - r]; ctx.beginPath(); ctx.ellipse(w * x + Math.cos(a) * r * 10 * s, h * y + Math.sin(a) * r * 8 * s, 13 * s, 10 * s, a, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#e8b84a'; ctx.beginPath(); ctx.arc(w * x, h * y, 6 * s, 0, TAU); ctx.fill();
    }
    ctx.restore();
    signText(ctx, '一锅端茶室', w / 2, h * 0.331, h * 0.079, '#f0cc72', { bold: 0.035, gap: 0.09 });
    ctx.fillStyle = 'rgba(243,226,190,.14)'; ctx.fillRect(0, 0, w, h); // sun-bleached
    for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(90,30,16,${R() * 0.12})`; ctx.beginPath(); ctx.ellipse(R() * w, R() * h, R() * 30, R() * 20, R() * 3, 0, TAU); ctx.fill(); }
  }, { rough: 0.95, t: { p: [0, y0, 0.0145] } }));
  // the pad: a block of leaves, tin strip, the torn stubs, today's page curling at a corner
  const pw = 0.35, ph = 0.37, py = y0 - 0.125;
  for (let i = 0; i < 4; i++) g.add(part(rbox(pw + (R() - 0.5) * 0.006, ph - (R() * 0.008), 0.008, 0.002, 1), [0xe6d6ae, 0xf0e3c0, 0xe2d1a6, 0xf0e3c0][i], 'matte', { p: [(R() - 0.5) * 0.004, py, 0.018 + i * 0.0075] }));
  g.add(picture(pw, ph, 1000, (ctx, w, h) => {
    ctx.fillStyle = '#f6ecd0'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h * 0.83); ctx.lineTo(w * 0.83, h); ctx.lineTo(0, h); ctx.fill();
    const red = '#c5261b', ink = '#4a3a2c';
    signText(ctx, '六月', w * 0.17, h * 0.17, h * 0.085, red, { bold: 0.05 });
    signText(ctx, '星期日', w * 0.79, h * 0.17, h * 0.072, red, { bold: 0.05 });
    ctx.font = `700 ${h * 0.6}px "Liberation Serif", Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = red; ctx.fillText('18', w * 0.5, h * 0.48);
    ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(w * 0.06, h * 0.755); ctx.lineTo(w * 0.94, h * 0.755); ctx.stroke();
    signText(ctx, '宜', w * 0.11, h * 0.86, h * 0.1, red, { bold: 0.05 }); signText(ctx, '开市', w * 0.275, h * 0.86, h * 0.078, ink, { bold: 0.02 });
    signText(ctx, '忌', w * 0.47, h * 0.86, h * 0.1, ink, { bold: 0.05 }); signText(ctx, '打烊', w * 0.635, h * 0.86, h * 0.078, ink, { bold: 0.02 });
  }, { rough: 0.95, t: { p: [0, py, 0.0455] } }));
  const curl = new THREE.PlaneGeometry(0.085, 0.085, 8, 8), cp = curl.attributes.position; // corner of the page lifting off
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i) / 0.085 + 0.5, y = 0.5 - cp.getY(i) / 0.085, d = Math.max(0, (x + y) - 0.55); cp.setXYZ(i, cp.getX(i) - d * 0.018, cp.getY(i) + d * 0.018, d * d * 0.03); }
  curl.computeVertexNormals(); curl.deleteAttribute('uv');
  g.add(part(curl, 0xfff4d8, 'matte', { p: [pw / 2 - 0.045, py - ph / 2 + 0.045, 0.047] }));
  g.add(part(rbox(pw + 0.02, 0.028, 0.022, 0.006, 1), 0xb9b2a4, 'metal', { p: [0, py + ph / 2 - 0.004, 0.04] }));
  for (let i = 0; i < 9; i++) g.add(part(rbox(0.03 + R() * 0.012, 0.018 + R() * 0.012, 0.004, 0.001, 1), 0xf3e8ca, 'matte', { p: [-0.15 + i * 0.037, py + ph / 2 - 0.024, 0.05], r: [0.2, 0, (R() - 0.5) * 0.3] }));
  // string and nail
  const n = [0, y0 + H / 2 + 0.1, 0.02];
  g.add(part(sweep([[-0.12, y0 + H / 2 - 0.015, 0.016], n, [0.12, y0 + H / 2 - 0.015, 0.016]], { rx: 0.0045, radial: 5, tubular: 16 }), P.jute, 'matte'));
  g.add(part(cyl(0.013, 0.013, 0.03, 10), 0x6f6660, 'metal', { p: [0, n[1] + 0.004, 0.018], r: [Math.PI / 2, 0, 0] }));
  return bake(group([place(g, { r: [0, 0, -0.022], s: 1.25 })]));
}

// One old enamel plate, domed and glossy, chipped at the screws. outline: null = rounded
// rectangle, 'round' = disc. draw paints the front.
function enamel(w, h, back, draw, { round = false, seed = 1, corner = 0.05 } = {}) {
  const g = group([], null, 'enamel'), R = rng(seed), px = 760;
  const shape = round ? Array.from({ length: 48 }, (_, i) => [Math.cos((i / 48) * TAU) * w / 2, Math.sin((i / 48) * TAU) * h / 2]) : roundRect(w, h, corner, 6);
  g.add(part(board(shape, 0.02, 0.006), darken(back, 0.35), 'gloss'));
  const geo = new THREE.PlaneGeometry(w, h, 22, 22), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (w / 2), y = pos.getY(i) / (h / 2);
    pos.setZ(i, round ? 0.028 * (1 - Math.pow(Math.min(1, Math.hypot(x, y)), 4)) : 0.026 * (1 - Math.pow(Math.abs(x), 5)) * (1 - Math.pow(Math.abs(y), 5)));
  }
  geo.computeVertexNormals();
  const screws = round ? [[0, 0.44], [0, -0.44]] : (w > h ? [[-0.46, 0], [0.46, 0]] : [[0, 0.46], [0, -0.46]]);
  g.add(picture(w, h, px, (ctx, W, H) => {
    ctx.save();
    ctx.beginPath(); shape.forEach(([x, y]) => ctx.lineTo((x / w + 0.5) * W, (0.5 - y / h) * H)); ctx.closePath(); ctx.clip();
    draw(ctx, W, H);
    // chips: dark steel with a rusty halo, at the screws and a few along the rim
    const chip = (x, y, s) => {
      for (const [k, c] of [[1.5, 'rgba(140,66,22,.55)'], [1, '#3a2a26'], [0.45, '#7a4526']]) {
        ctx.fillStyle = c; ctx.beginPath();
        for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, r = s * k * (0.7 + R() * 0.5); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
        ctx.fill();
      }
    };
    for (const [x, y] of screws) chip((x + 0.5) * W, (0.5 - y) * H, 15);
    for (let i = 0; i < 5; i++) { const p = shape[Math.floor(R() * shape.length)]; chip((p[0] / w + 0.5) * W, (0.5 - p[1] / h) * H, 8 + R() * 12); }
    ctx.restore();
  }, { geo, rough: 0.2, alphaTest: 0.5, t: { p: [0, 0, 0.0215] } }));
  for (const [x, y] of screws) g.add(part(sph(0.013, 10, 6), P.brassDark, 'metal', { p: [x * w, y * h, 0.028], s: [1, 1, 0.6] }));
  return g;
}

// A steaming kopitiam cup on its saucer, painted flat. (x, y) = centre of the saucer, s = cup width.
function drawCup(ctx, x, y, s, { cup = '#fffaf0', band = '#2f9b7a', line = '#2a3d66', steam = '#fffaf0' } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100); ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = line;
  const shape = (f, c) => { ctx.beginPath(); f(); ctx.fillStyle = c; ctx.fill(); ctx.stroke(); };
  shape(() => ctx.ellipse(0, 0, 82, 17, 0, 0, TAU), cup); ctx.beginPath(); ctx.ellipse(0, 1, 60, 10, 0, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = band; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = line;
  ctx.beginPath(); ctx.ellipse(56, -48, 20, 19, 0, 0, TAU); ctx.lineWidth = 17; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = cup; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = line;
  shape(() => { ctx.moveTo(-50, -80); ctx.bezierCurveTo(-52, -30, -38, -4, -20, 0); ctx.lineTo(20, 0); ctx.bezierCurveTo(38, -4, 52, -30, 50, -80); }, cup);
  ctx.save(); ctx.beginPath(); ctx.moveTo(-50, -80); ctx.bezierCurveTo(-52, -30, -38, -4, -20, 0); ctx.lineTo(20, 0); ctx.bezierCurveTo(38, -4, 52, -30, 50, -80); ctx.clip();
  ctx.fillStyle = band; ctx.fillRect(-60, -62, 120, 15); ctx.fillStyle = 'rgba(40,50,90,.14)'; ctx.fillRect(18, -90, 50, 100); ctx.restore();
  shape(() => ctx.ellipse(0, -80, 50, 11, 0, 0, TAU), cup); ctx.beginPath(); ctx.ellipse(0, -79, 41, 7, 0, 0, TAU); ctx.fillStyle = '#5a341c'; ctx.fill();
  ctx.strokeStyle = steam; ctx.lineWidth = 8;
  for (const dx of [-24, 0, 24]) { ctx.beginPath(); ctx.moveTo(dx, -98); ctx.bezierCurveTo(dx - 16, -114, dx + 16, -128, dx, -148 - (dx ? 0 : 12)); ctx.stroke(); }
  ctx.restore();
}

// The game's ginger cat with a bottle of its own soda, painted flat; r = head radius.
function drawCat(ctx, x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 50, r / 50); ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = '#5b2a12'; ctx.lineWidth = 4;
  const fill = (c, f) => { ctx.beginPath(); f(); ctx.fillStyle = c; ctx.fill(); ctx.stroke(); };
  for (const s of [-1, 1]) { fill('#f0862e', () => { ctx.moveTo(s * 44, -18); ctx.lineTo(s * 40, -62); ctx.lineTo(s * 10, -44); ctx.closePath(); }); ctx.fillStyle = '#ffc6b0'; ctx.beginPath(); ctx.moveTo(s * 37, -30); ctx.lineTo(s * 35, -51); ctx.lineTo(s * 20, -42); ctx.fill(); }
  fill('#f0862e', () => ctx.ellipse(0, 0, 52, 46, 0, 0, TAU));
  ctx.fillStyle = '#fff3dc'; ctx.beginPath(); ctx.ellipse(-13, 20, 17, 13, 0, 0, TAU); ctx.ellipse(13, 20, 17, 13, 0, 0, TAU); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = '#c25a17'; for (const dx of [-13, 0, 13]) { ctx.beginPath(); ctx.moveTo(dx, -43); ctx.lineTo(dx * 0.8, -28); ctx.stroke(); }
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 50, 4); ctx.lineTo(s * 37, 6); ctx.stroke(); }
  ctx.strokeStyle = '#4a1f0c'; ctx.lineWidth = 5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 22, -2, 8, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  ctx.fillStyle = '#d8452e'; ctx.beginPath(); ctx.ellipse(0, 10, 6, 4.5, 0, 0, TAU); ctx.fill();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-12, 19); ctx.quadraticCurveTo(-6, 26, 0, 17); ctx.quadraticCurveTo(6, 26, 12, 19); ctx.stroke();
  ctx.restore();
}

// 升级款: a set of old enamel advertising plates for products that never existed.
function enamelSet() {
  const g = group([], null, 'enamelSet');
  const A = enamel(0.44, 1.12, 0x1f4f9c, (ctx, w, h) => {
    ctx.fillStyle = '#1f4f9c'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fff4d8'; ctx.lineWidth = w * 0.035; ctx.beginPath(); ctx.roundRect(w * 0.065, w * 0.065, w * 0.87, h - w * 0.13, w * 0.07); ctx.stroke();
    ctx.fillStyle = '#ffc93a'; ctx.beginPath(); ctx.arc(w / 2, h * 0.212, w * 0.345, 0, TAU); ctx.fill();
    drawCup(ctx, w * 0.47, h * 0.288, w * 0.39);
    // written downward 一 is flat and takes only half a step
    signText(ctx, '一', w / 2, h * 0.402, w * 0.315, '#fff4d8', { bold: 0.045 });
    signText(ctx, '锅端咖啡', w / 2, h * 0.676, w * 0.315, '#fff4d8', { bold: 0.045, vertical: true, gap: 0.0 });
  }, { seed: 3 });
  const B = enamel(0.68, 0.68, 0xe9432c, (ctx, w, h) => {
    ctx.fillStyle = '#e9432c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff4d8'; ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.375, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(w / 2, h * 0.44); ctx.fillStyle = '#ffcf52'; // sun rays behind the cat
    ctx.beginPath(); ctx.arc(0, h * 0.06, w * 0.36, 0, TAU); ctx.clip();
    for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, w, (i / 14) * TAU, ((i + 0.5) / 14) * TAU); ctx.fill(); }
    ctx.restore();
    drawCat(ctx, w * 0.5, h * 0.43, w * 0.185);
    ctx.fillStyle = '#1f6f59'; ctx.beginPath(); ctx.moveTo(w * 0.03, h * 0.62); ctx.quadraticCurveTo(w / 2, h * 0.76, w * 0.97, h * 0.62); ctx.lineTo(w * 0.94, h * 0.83); ctx.quadraticCurveTo(w / 2, h * 0.97, w * 0.06, h * 0.83); ctx.fill();
    [...'橘猫汽水'].forEach((c, i) => { const o = i - 1.5; signText(ctx, c, w * (0.5 + o * 0.195), h * (0.79 - Math.abs(o) * Math.abs(o) * 0.018), w * 0.17, '#fff4d8', { bold: 0.03 }); });
  }, { round: true, seed: 5 });
  const F = enamel(0.92, 0.42, 0xffc42e, (ctx, w, h) => {
    ctx.fillStyle = '#ffc93a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1f6f59'; ctx.lineWidth = h * 0.05; ctx.beginPath(); ctx.roundRect(h * 0.075, h * 0.075, w - h * 0.15, h * 0.85, h * 0.07); ctx.stroke();
    // a crescent biscuit and two round ones
    ctx.strokeStyle = '#8a4a16'; ctx.lineWidth = 5; ctx.fillStyle = '#e39a45';
    const round = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#eab063'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#a8672a'; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.09, 0, TAU); ctx.fill(); } };
    round(w * 0.2, h * 0.67, h * 0.17); round(w * 0.11, h * 0.44, h * 0.13);
    ctx.save(); ctx.translate(w * 0.195, h * 0.36); ctx.rotate(-0.5); ctx.beginPath(); ctx.arc(0, 0, h * 0.2, 0.35, Math.PI + 0.9); ctx.quadraticCurveTo(0, h * 0.11, h * 0.188, h * 0.07); ctx.closePath(); ctx.fillStyle = '#fff1cf'; ctx.fill(); ctx.stroke(); ctx.restore();
    signText(ctx, '月牙饼干', w * 0.612, h * 0.44, h * 0.325, '#c5261b', { bold: 0.06, gap: 0.02 });
    ctx.fillStyle = '#1f6f59'; ctx.beginPath(); ctx.roundRect(w * 0.345, h * 0.69, w * 0.57, h * 0.17, 8); ctx.fill();
    signText(ctx, '香脆松化', w * 0.63, h * 0.778, h * 0.15, '#fff4d8', { bold: 0, gap: 0.3 });
  }, { seed: 9 });
  const E = enamel(0.4, 0.4, 0x1f8f7a, (ctx, w, h) => {
    ctx.fillStyle = '#1f8f7a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fff4d8'; ctx.lineWidth = w * 0.04; ctx.beginPath(); ctx.roundRect(w * 0.08, h * 0.08, w * 0.84, h * 0.84, w * 0.08); ctx.stroke();
    signText(ctx, '冰', w / 2, h * 0.5, w * 0.6, '#ffffff', { bold: 0.045 });
    ctx.fillStyle = '#fff4d8'; for (const [x, y] of [[0.2, 0.2], [0.8, 0.8], [0.8, 0.2], [0.2, 0.8]]) { ctx.beginPath(); ctx.arc(w * x, h * y, w * 0.025, 0, TAU); ctx.fill(); }
  }, { seed: 12 });
  g.add(place(A, { p: [-0.55, 0, 0], r: [0, 0, 0.012] }), place(B, { p: [0.06, 0.2, 0.004], r: [0, 0, -0.03] }), place(F, { p: [0.18, -0.36, 0], r: [0, 0, 0.018] }), place(E, { p: [0.59, 0.24, 0], r: [0, 0, 0.04] }));
  return bake(g);
}

// The mural itself: an old street at sunrise. Painted flat first, then broken up into dabs
// of a loaded brush, then the ink lines and the lettering go on top.
function paintMural(ctx, W, H) {
  const R = rng(77), k = H / 1000, vx = W * 0.46, vy = H * 0.67, F = H * 0.475, eye = 1.55;
  const P3 = (X, Y, Z) => [vx + (F * X) / Z, vy - (F * (Y - eye)) / Z];
  const poly = (c, pts, c2 = ctx) => { c2.fillStyle = c; c2.beginPath(); pts.forEach((p) => c2.lineTo(p[0], p[1])); c2.closePath(); c2.fill(); };
  let ink = []; // outlines wait until the dabs are done
  const line = () => { // ink everything collected so far
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const [pts, w, closed] of ink) {
      ctx.strokeStyle = '#4a2a26'; ctx.globalAlpha = 0.8; ctx.lineWidth = Math.max(1.1, Math.min(5, w * 2.2 * k));
      ctx.beginPath(); pts.forEach((p) => ctx.lineTo(p[0] + (R() - 0.5) * 2, p[1] + (R() - 0.5) * 2)); if (closed) ctx.closePath(); ctx.stroke(); ctx.globalAlpha = 1;
    }
    ink = [];
  };
  const quad = (c, X, Y0, Y1, Z0, Z1, line = 0) => { const p = [P3(X, Y0, Z0), P3(X, Y1, Z0), P3(X, Y1, Z1), P3(X, Y0, Z1)]; poly(c, p); if (line) ink.push([p, line / Z0, true]); return p; };

  // sky, sun, far hills
  const sky = ctx.createLinearGradient(0, 0, 0, vy);
  [[0, '#5fb3b8'], [0.38, '#a9d8c4'], [0.7, '#ffe0a0'], [1, '#ffb36a']].forEach(([s, c]) => sky.addColorStop(s, c));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const sun = ctx.createRadialGradient(vx, vy - 85 * k, 0, vx, vy - 85 * k, 360 * k);
  [[0, 'rgba(255,252,225,1)'], [0.2, 'rgba(255,244,190,1)'], [0.22, 'rgba(255,226,140,.75)'], [1, 'rgba(255,190,100,0)']].forEach(([s, c]) => sun.addColorStop(s, c));
  ctx.fillStyle = sun; ctx.fillRect(0, 0, W, vy);
  poly('#7fae9c', [[vx - 420 * k, vy], [vx - 260 * k, vy - 60 * k], [vx - 120 * k, vy - 30 * k], [vx + 30 * k, vy - 78 * k], [vx + 220 * k, vy - 34 * k], [vx + 420 * k, vy]]);
  // road with long light
  const road = ctx.createLinearGradient(0, vy, 0, H);
  [[0, '#ffd79a'], [0.35, '#e0b487'], [1, '#b98a6c']].forEach(([s, c]) => road.addColorStop(s, c));
  ctx.fillStyle = road; ctx.fillRect(0, vy, W, H - vy);
  for (let i = 0; i < 90; i++) { // setts
    const Z = 1.55 + Math.pow(R(), 2) * 9, X = (R() - 0.5) * 5.6, a = P3(X, 0, Z), b = P3(X + 0.34, 0, Z + 0.22);
    ctx.fillStyle = `rgba(${R() < 0.5 ? '120,74,56' : '255,226,180'},.28)`; ctx.fillRect(a[0], b[1], b[0] - a[0], (a[1] - b[1]) * 0.8);
  }

  // two rows of shophouses, far ones first
  const walls = [['#f59a86', '#1f7f7a'], ['#8fd0c0', '#a5452f'], ['#f6cf62', '#2f7f56'], ['#a9cbe8', '#b0402f'], ['#f0dcb4', '#2c5f9e'], ['#f3a94e', '#1f6f6a'], ['#c9b3e0', '#8a3a4a'], ['#f7d98a', '#2f7f56']];
    const L = 3.1, near = 1.58;
  for (let i = 5; i >= 0; i--) for (const s of [-1, 1]) {
    const X = s * 3.05, Z0 = near + i * L, Z1 = Z0 + L, [wall, trim] = walls[(i * 2 + (s > 0 ? 1 : 0) + 3) % walls.length], hTop = 5.3 + ((i * 7 + (s > 0 ? 3 : 0)) % 4) * 0.28;
    const fade = Math.min(0.62, i * 0.13), tone = (c) => css(mix(new THREE.Color(c).getHex(), 0xffd9a0, fade)), shade = (c, q) => css(mix(mix(new THREE.Color(c).getHex(), 0x5a3a5a, q), 0xffd9a0, fade));
    const left = s < 0; // the right-hand row has the sun, the left one its cool shade
    const W0 = left ? shade(wall, 0.16) : tone(wall);
    quad(W0, X, 0, hTop, Z0, Z1, 5);
    // five-foot way: dark arcade with a warm shop inside, piers
    quad(shade('#7a3c22', 0.35), X, 0, 2.3, Z0 + 0.3, Z1 - 0.3, 3);
    quad(tone('#ffb84e'), X, 0.35, 1.95, Z0 + 0.65, Z1 - 0.65); quad(shade('#8a4a2a', 0.1), X, 0, 0.8, Z0 + 0.65, Z1 - 0.65);
    quad(tone(trim), X, 2.3, 2.95, Z0 + 0.08, Z1 - 0.08, 3); // signboard over the arcade
    // awning of clay tiles that sticks out over the pavement
    const aw = [P3(X, 3.35, Z0), P3(X, 3.35, Z1), P3(X * 0.8, 2.95, Z1), P3(X * 0.8, 2.95, Z0)]; poly(shade('#c4562f', left ? 0.2 : 0), aw); ink.push([aw, 4 / Z0, true]);
    for (let j = 1; j < 9; j++) { const z = lerp(Z0, Z1, j / 9); ink.push([[P3(X, 3.35, z), P3(X * 0.8, 2.95, z)], 1.8 / Z0, false]); }
    // upstairs: three shuttered windows with fanlights
    for (let j = 0; j < 3; j++) {
      const a = Z0 + 0.34 + j * 0.88, b = a + 0.62;
      quad(tone('#fff3d8'), X, 3.62, 4.86, a - 0.05, b + 0.05, 2); quad(shade(trim, left ? 0.15 : 0), X, 3.68, 4.8, a, b, 2);
      const m = (a + b) / 2; ink.push([[P3(X, 3.68, m), P3(X, 4.8, m)], 2.2 / Z0, false]);
      for (let q = 1; q < 6; q++) ink.push([[P3(X, 3.68 + q * 0.18, a), P3(X, 3.68 + q * 0.18, b)], 1.1 / Z0, false]);
    }
    // cornice and roof
    quad(tone('#fff1d4'), X, hTop - 0.22, hTop, Z0, Z1, 3);
    const rf = [P3(X, hTop, Z0), P3(X, hTop, Z1), P3(X * 1.45, hTop + 0.95, Z1), P3(X * 1.45, hTop + 0.95, Z0)]; poly(shade('#b84a2c', left ? 0.25 : 0.05), rf); ink.push([rf, 4 / Z0, true]);
    // lit pavement and a potted plant
    poly(tone('#e9c79a'), [P3(X, 0.02, Z0), P3(X, 0.02, Z1), P3(X * 0.82, 0.02, Z1), P3(X * 0.82, 0.02, Z0)]);
    if (i > 0 && i < 4) { const [px, py] = P3(X * 0.84, 0, Z0 + 0.6), u = F / Z0; ctx.fillStyle = tone('#3f8a4e'); for (let j = 0; j < 7; j++) { ctx.beginPath(); ctx.arc(px + (R() - 0.5) * u * 0.5, py - u * (0.45 + R() * 0.4), u * 0.17, 0, TAU); ctx.fill(); } ctx.fillStyle = tone('#c4562f'); ctx.fillRect(px - u * 0.15, py - u * 0.32, u * 0.3, u * 0.32); }
  }
  // the dabs: short strokes of the colour already there, big first, then smaller
  const src = ctx.getImageData(0, 0, W, H).data;
  ctx.lineCap = 'round';
  for (const [count, len, wid] of [[2600, 26, 11], [8000, 15, 6]]) for (let i = 0; i < count; i++) {
    const x = R() * W, y = R() * H, o = ((y | 0) * W + (x | 0)) * 4, j = (R() - 0.5) * 34, a = (y < vy ? -0.25 : 0.1) + (R() - 0.5) * 1.1;
    ctx.strokeStyle = `rgba(${clamp(src[o] + j, 0, 255) | 0},${clamp(src[o + 1] + j, 0, 255) | 0},${clamp(src[o + 2] + j * 0.8, 0, 255) | 0},.55)`;
    ctx.lineWidth = wid * k * (0.6 + R() * 0.8); const l = len * k * (0.5 + R());
    ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); ctx.lineTo(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); ctx.stroke();
  }
  line();

  // what hangs and rolls in the street stays crisp: shop signs, far ones first
  const names = { '-1': [null, '药行', '布庄', '米行'], 1: [null, '钟表', '洋服', '杂货'] };
  for (let i = 3; i >= 1; i--) for (const s of [-1, 1]) {
    const X = s * 3.05, z = near + i * L + 0.3, a = P3(X, 5.0, z), b = P3(X * 0.68, 2.95, z), x = Math.min(a[0], b[0]), w = Math.abs(a[0] - b[0]), h = b[1] - a[1];
    const bg = ['#c3281c', '#1f5f4a', '#f3c548', '#1f3f7a'][(i + (s < 0 ? 0 : 3)) % 4], fg = bg === '#f3c548' ? '#a3221a' : '#ffe9b0';
    ctx.fillStyle = bg; ctx.fillRect(x, a[1], w, h);
    ink.push([[[x, a[1]], [x + w, a[1]], [x + w, a[1] + h], [x, a[1] + h]], 6 / z, true]); line();
    signText(ctx, names[s][i], x + w / 2, a[1] + h / 2, Math.min(w * 0.82, h * 0.44), fg, { bold: 0.03, vertical: true });
  }
  // strings of lanterns across it
  for (const [z, y, sag, n] of [[10, 4.6, 0.6, 7], [6.6, 4.9, 0.6, 7], [4.3, 4.95, 0.6, 7]]) {
    const pts = [], at = (t) => P3(lerp(-2.9, 2.9, t), y - sag * 4 * t * (1 - t), z);
    for (let i = 0; i <= 20; i++) pts.push(at(i / 20));
    ink.push([pts, 5 / z, false]); line();
    for (let i = 1; i < n; i++) {
      const p = at(i / n), r = (F / z) * 0.2;
      ctx.lineWidth = r * 0.22; ctx.strokeStyle = '#5a1a14'; ctx.fillStyle = '#e2301c'; ctx.beginPath(); ctx.ellipse(p[0], p[1] + r * 1.35, r * 1.15, r, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff9a3a'; ctx.beginPath(); ctx.ellipse(p[0], p[1] + r * 1.35, r * 0.45, r * 0.8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f0b63e'; ctx.fillRect(p[0] - r * 0.4, p[1] + r * 0.18, r * 0.8, r * 0.3); ctx.fillRect(p[0] - r * 0.4, p[1] + r * 2.2, r * 0.8, r * 0.3); ctx.fillRect(p[0] - r * 0.1, p[1] + r * 2.4, r * 0.2, r * 0.8);
    }
  }
  { // a trishaw rolling toward us with its rider
    const Zt = 3.35, [tx, ty] = P3(-0.42, 0, Zt), u = F / Zt, at = (x, y) => [tx + x * u, ty - y * u];
    const solid = (c, q) => { poly(c, q); ink.push([q, 1.6, true]); line(); };
    const wheel = (x, y, rr) => { const p = at(x, y); for (const [c, w] of [['#2e2126', 0.085], ['#c9b79a', 0.03]]) { ctx.strokeStyle = c; ctx.lineWidth = w * u; ctx.beginPath(); ctx.ellipse(p[0], p[1], rr * u * 0.34, rr * u, 0, 0, TAU); ctx.stroke(); } };
    ctx.fillStyle = 'rgba(80,40,50,.4)'; ctx.beginPath(); ctx.ellipse(tx + u * 0.1, ty + u * 0.02, u * 1.0, u * 0.13, 0, 0, TAU); ctx.fill();
    solid('#2f6f8f', [at(-0.2, 0.9), at(0.2, 0.9), at(0.27, 1.5), at(0.12, 1.68), at(-0.12, 1.68), at(-0.27, 1.5)]);
    { const p = at(0, 1.83); ctx.fillStyle = '#d99a6c'; ctx.beginPath(); ctx.arc(p[0], p[1], u * 0.17, 0, TAU); ctx.fill(); ctx.strokeStyle = '#4a2a26'; ctx.lineWidth = 2.6 * k; ctx.stroke(); }
    solid('#efc765', [at(-0.42, 1.88), at(0, 2.24), at(0.42, 1.88), at(0, 1.82)]);
    solid('#c3281c', [at(-0.5, 0.32), at(0.5, 0.32), at(0.56, 1.05), at(-0.56, 1.05)]); solid('#7d1b16', [at(-0.4, 0.55), at(0.4, 0.55), at(0.43, 0.98), at(-0.43, 0.98)]);
    solid('#f3c548', [at(-0.62, 1.05), at(0.62, 1.05), at(0.52, 1.27), at(-0.52, 1.27)]);
    wheel(-0.66, 0.38, 0.38); wheel(0.66, 0.38, 0.38);
  }
}

// A stroke of paint whose width follows width(t); pts in canvas pixels.
function paintPath(ctx, pts, width, color) {
  const q = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))).getSpacedPoints(260);
  ctx.fillStyle = color;
  q.forEach((p, i) => { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.5, width(i / 260) / 2), 0, TAU); ctx.fill(); });
}

// 满星款: a hand-painted street across the whole wall. The coffee cup in front of it is
// real relief: half a cup and its saucer stand out of the wall. Three brass picture lamps.
function streetMural() {
  const g = group([], null, 'streetMural'), W = 2.6, H = 1.6, y0 = -0.1;
  const cup = [0.78, y0 - 0.66]; // foot of the relief cup
  g.add(picture(W, H, 640, (ctx, w, h) => {
    paintMural(ctx, w, h);
    const k = h / 1000, X = (m) => (m / W + 0.5) * w, Y = (m) => (0.5 - (m - y0) / H) * h;
    // steam rising from the relief cup, its ends rolled up like old-style clouds
    const [cx, cy] = cup, wisps = [
      [[cx - 0.07, cy + 0.44], [cx - 0.16, cy + 0.58], [cx - 0.03, cy + 0.73], [cx - 0.15, cy + 0.9], [cx - 0.33, cy + 0.93], [cx - 0.39, cy + 0.83], [cx - 0.31, cy + 0.78], [cx - 0.27, cy + 0.84]],
      [[cx + 0.02, cy + 0.44], [cx - 0.04, cy + 0.62], [cx + 0.12, cy + 0.8], [cx + 0.02, cy + 1.02], [cx + 0.1, cy + 1.2], [cx + 0.23, cy + 1.18], [cx + 0.22, cy + 1.08], [cx + 0.15, cy + 1.1]],
      [[cx + 0.11, cy + 0.44], [cx + 0.07, cy + 0.56], [cx + 0.2, cy + 0.68], [cx + 0.18, cy + 0.82], [cx + 0.29, cy + 0.88], [cx + 0.34, cy + 0.8], [cx + 0.29, cy + 0.77]],
    ].map((c) => c.map(([x, y]) => [X(x), Y(y)]));
    const wide = (a) => (t) => (Math.sin(Math.pow(t, 0.75) * Math.PI) * 0.8 + 0.22) * a * k;
    for (const c of wisps) { paintPath(ctx, c, (t) => wide(46)(t) + 8 * k, '#7a5a4c'); paintPath(ctx, c, wide(46), '#fffaf0'); }
    // our own signboard on the nearest house, a brass bracket above it, the cat below
    const bx = w * 0.125, bw = 200 * k, by = h * 0.085, bh = 690 * k;
    ctx.fillStyle = 'rgba(60,24,30,.35)'; ctx.fillRect(bx - bw / 2 + 14 * k, by + 14 * k, bw, bh);
    ctx.fillStyle = '#8f1a14'; ctx.beginPath(); ctx.roundRect(bx - bw / 2, by, bw, bh, 14 * k); ctx.fill();
    ctx.strokeStyle = '#f3c04a'; ctx.lineWidth = 9 * k; ctx.beginPath(); ctx.roundRect(bx - bw / 2 + 12 * k, by + 12 * k, bw - 24 * k, bh - 24 * k, 8 * k); ctx.stroke();
    for (const [ch, y, weight] of [['一', 80, 14.5], ['锅', 196, 11.4], ['端', 352, 11.4]]) brushChar(ctx, ch, bx, by + y * k, (ch === '一' ? 134 : 142) * k, '#ffd766', { weight, seed: 2 });
    signText(ctx, '茶室', bx, by + 550 * k, 104 * k, '#ffe9b0', { bold: 0.03, vertical: true, gap: 0.08 });
    { const gx = w * 0.235, gy = h * 0.935, u = h * 0.05; ctx.strokeStyle = '#5b2a12'; ctx.lineWidth = 4 * k; ctx.lineCap = 'round';
      ctx.fillStyle = 'rgba(80,40,50,.35)'; ctx.beginPath(); ctx.ellipse(gx + u * 0.4, gy, u * 1.9, u * 0.28, 0, 0, TAU); ctx.fill();
      paintPath(ctx, [[gx + u * 0.8, gy - u * 0.2], [gx + u * 1.8, gy - u * 0.25], [gx + u * 2.0, gy - u * 1.1], [gx + u * 1.6, gy - u * 1.5]], () => u * 0.42, '#5b2a12'); paintPath(ctx, [[gx + u * 0.8, gy - u * 0.2], [gx + u * 1.8, gy - u * 0.25], [gx + u * 2.0, gy - u * 1.1], [gx + u * 1.6, gy - u * 1.5]], () => u * 0.3, '#e07a26');
      ctx.fillStyle = '#f0862e'; ctx.beginPath(); ctx.moveTo(gx - u * 0.95, gy); ctx.bezierCurveTo(gx - u * 1.0, gy - u * 1.5, gx - u * 0.5, gy - u * 1.9, gx, gy - u * 1.9); ctx.bezierCurveTo(gx + u * 0.6, gy - u * 1.9, gx + u * 1.1, gy - u * 1.2, gx + u * 1.0, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff3dc'; ctx.beginPath(); ctx.ellipse(gx, gy - u * 0.75, u * 0.42, u * 0.7, 0, 0, TAU); ctx.fill();
      drawCat(ctx, gx - u * 0.05, gy - u * 2.2, u * 0.95); }
    // light of the three lamps from above
    ctx.globalCompositeOperation = 'soft-light';
    for (const x of [-0.8, 0, 0.8]) { const r = ctx.createRadialGradient(X(x), 0, 0, X(x), h * 0.12, h * 0.72); r.addColorStop(0, 'rgba(255,244,205,.95)'); r.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = r; ctx.fillRect(0, 0, w, h); }
    // rough brushed edge
    ctx.globalCompositeOperation = 'destination-out'; const R = rng(31);
    for (let i = 0; i < 700; i++) {
      const side = i % 4, t = R(), d = Math.pow(R(), 2.4) * 24 * k, l = (30 + R() * 80) * k, horiz = side < 2;
      const x = side === 2 ? d : side === 3 ? w - d : t * w, y = side === 0 ? d : side === 1 ? h - d : t * h;
      ctx.lineWidth = (3 + R() * 7) * k; ctx.lineCap = 'round'; ctx.beginPath();
      if (R() < 0.62) { if (horiz) { ctx.moveTo(x - l, y - d * 0.9); ctx.lineTo(x + l, y - d * 0.9 + (R() - 0.5) * 6); } else { ctx.moveTo(x + (side === 2 ? -d : d) * 0.9, y - l); ctx.lineTo(x + (side === 2 ? -d : d) * 0.9, y + l); } } else if (!horiz) { ctx.moveTo(side === 2 ? 0 : w, y); ctx.lineTo(side === 2 ? d * 0.8 : w - d * 0.8, y); } else { ctx.moveTo(x, side ? h : 0); ctx.lineTo(x + l * 0.3, side ? h : 0); }
      ctx.stroke();
    }
  }, { rough: 0.9, t: { p: [0, y0, 0.006] } }));

  // relief cup: the front half of a lathe, squashed toward the wall
  const half = (profile) => { const q = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28, -Math.PI / 2, Math.PI); q.deleteAttribute('uv'); const cols = profile.map((p) => new THREE.Color(p[2])); return paintFn(q, (x, y, z, i) => cols[i % profile.length]); };
  const I = C.ceramic, G = C.enamelGreen, D = 0.62; // depth squash
  const cupG = group([], { p: [cup[0], cup[1], 0.004], s: [1, 1, D] });
  cupG.add(part(half([[0.1, 0, I], [0.2, 0.004, I], [0.33, 0.035, I], [0.36, 0.052, G], [0.352, 0.062, G], [0.33, 0.055, I], [0.2, 0.03, I], [0, 0.026, I]]), null, 'gloss'));
  cupG.add(part(half([[0.12, 0.028, I], [0.135, 0.035, I], [0.13, 0.05, I], [0.185, 0.1, I], [0.222, 0.19, I], [0.236, 0.29, I], [0.236, 0.29, G], [0.241, 0.35, G], [0.241, 0.35, I], [0.248, 0.408, I], [0.24, 0.416, I], [0.226, 0.408, I], [0.216, 0.372, 0x6a3c1e], [0, 0.372, 0x6a3c1e]]), null, 'gloss'));
  g.add(cupG);
  g.add(part(torus(0.082, 0.024, 9, 22, Math.PI * 1.16), I, 'gloss', { p: [cup[0] + 0.222, cup[1] + 0.22, 0.03], r: [0, 0, -Math.PI * 0.56] }));
  // a peony on the cup, as on the shop's flask
  { const at = (a, y, r = 0.224) => ({ p: [cup[0] + Math.sin(a) * r, cup[1] + y, (Math.cos(a) * r) * D + 0.006], r: [0, a * 0.9, 0] });
    for (let i = 0; i < 6; i++) { const b = (i / 6) * TAU; g.add(part(sph(0.03, 9, 6), i % 2 ? 0xe8566a : 0xf58a98, 'gloss', { ...at(-0.12 + Math.cos(b) * 0.16, 0.185 + Math.sin(b) * 0.036), s: [1, 1, 0.35] })); }
    g.add(part(sph(0.019, 8, 5), C.gold, 'gloss', { ...at(-0.12, 0.185, 0.232), s: [1, 1, 0.6] }));
    for (const [a, y, z] of [[0.3, 0.15, -0.4], [-0.52, 0.16, 0.5], [0.26, 0.22, 0.5]]) { const t = at(a, y, 0.22); g.add(part(sph(0.032, 8, 5), C.leaf, 'gloss', { p: t.p, r: [0, t.r[1], z], s: [1.25, 0.5, 0.3] })); } }

  // brass picture lamps on swan necks along the top
  for (const x of [-0.8, 0, 0.8]) {
    const y = y0 + H / 2 + 0.05;
    g.add(part(cyl(0.05, 0.05, 0.02, 18), P.brass, 'metal', { p: [x, y, 0.01], r: [Math.PI / 2, 0, 0] }));
    g.add(part(sweep([[x, y, 0.015], [x, y + 0.06, 0.09], [x, y + 0.11, 0.2], [x, y + 0.075, 0.3], [x, y + 0.015, 0.33]], { rx: 0.013, radial: 8, tubular: 20 }), P.brass, 'metal'));
    const sh = group([
      part(lathe([[0.105, -0.075], [0.1, -0.06], [0.055, -0.005], [0.03, 0.02], [0.02, 0.04]], 22), P.jade, 'gloss'),
      part(lathe([[0.02, 0.0], [0.05, -0.012], [0.092, -0.066], [0.105, -0.075]], 22), 0xfff3d0, 'glow'),
      part(torus(0.104, 0.007, 6, 26), P.brass, 'metal', { p: [0, -0.075, 0], r: [Math.PI / 2, 0, 0] }),
      part(sph(0.038, 12, 8), 0xfff6d6, 'glow', { p: [0, -0.052, 0] }),
      halo(0xffd68a, 0.5, 0.5, [0, -0.08, 0]),
    ], { p: [x, y + 0.0, 0.33], r: [0.5, 0, 0] });
    g.add(sh);
    for (const o of [...sh.children, ...g.children.slice(-3)]) o.castShadow = false; // no loops of shadow across the painted sky
  }
  g.add(lamp(0xffdf9e, 1.5, 3.2, [0, y0 + H / 2 + 0.05, 0.75]));
  return bake(group([place(g, { s: 0.9 })], null, 'streetMural'));
}

/* ------------------------------------------------------------- kopitiam-6 吊扇 */

// 普通款: a small plastic wall fan on a bracket, cage toward +z, tilted down a little, with
// ribbons tied to it that show it is running.
function plasticWallFan() {
  const g = group([], null, 'plasticWallFan'), body = 0xf1ead8, dark = 0xcfc5ad, r = 0.25;
  g.add(part(rbox(0.15, 0.24, 0.035, 0.016, 2), body, 'soft', { p: [0, -0.1, 0.018] }));
  g.add(part(rbox(0.1, 0.08, 0.1, 0.025, 2), dark, 'soft', { p: [0, -0.06, 0.07] }));
  g.add(part(sweep([[0, -0.07, 0.1], [0, -0.045, 0.14], [0, 0.0, 0.15], [0, 0.04, 0.15]], { rx: 0.024, radial: 10, tubular: 12 }), body, 'soft'));
  for (let i = 0; i < 4; i++) g.add(part(rbox(0.022, 0.03, 0.016, 0.005, 1), i ? 0xf8f4ea : 0xd8483a, 'soft', { p: [-0.045 + i * 0.03, -0.175, 0.04] }));
  const head = group([], { p: [0, 0.12, 0.2], r: [0.14, 0, 0] });
  head.add(part(capsule(0.066, 0.07, 6, 16), body, 'soft', { p: [0, 0, -0.09], r: [Math.PI / 2, 0, 0] }));
  const wireC = 0xf6f3ea;
  for (const [rr, z, w] of [[r, 0, 0.0115], [r * 0.92, 0.045, 0.005], [r * 0.92, -0.045, 0.005], [r * 0.56, 0.068, 0.004]]) head.add(part(torus(rr, w, 6, 34), wireC, 'soft', { p: [0, 0, z] }));
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU, c = Math.cos(a), s = Math.sin(a), q = [[c * 0.036, s * 0.036, 0.075], [c * r * 0.6, s * r * 0.6, 0.066], [c * r * 0.92, s * r * 0.92, 0.045], [c * r, s * r, 0]];
    head.add(part(sweep(q, { rx: 0.0028, radial: 4, tubular: 6, caps: false }), wireC, 'soft'));
  }
  head.add(part(cyl(0.042, 0.042, 0.012, 20), 0xd8483a, 'soft', { p: [0, 0, 0.077], r: [Math.PI / 2, 0, 0] }), part(cyl(0.026, 0.026, 0.015, 16), wireC, 'soft', { p: [0, 0, 0.078], r: [Math.PI / 2, 0, 0] }));
  head.add(fanBlades(r * 0.87, 3, 0x6fb7d6, 0.38, 0.9));
  [[-0.15, -0.17, 0xe8372c, 0], [0.0, -0.225, 0xffc21f, 1.4], [0.15, -0.17, 0xe8372c, 2.6]].forEach(([x, y, c, ph]) => {
    const pos = [], idx = [], n = 22, w = 0.019, len = 0.2;
    for (let i = 0; i <= n; i++) { const t = i / n, sx = x + Math.sin(t * 7 + ph) * 0.014 * t + x * 0.25 * t, py = y - len * t * 0.85, pz = 0.03 + 0.15 * t + Math.sin(t * 9 + ph) * 0.026 * (0.3 + t); pos.push(sx - w, py, pz, sx + w, py + 0.006 * Math.sin(t * 5 + ph), pz); if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals();
    head.add(part(q, c, 'soft'), part(sph(0.012, 8, 5), c, 'soft', { p: [x, y, 0.03] }));
  });
  g.add(head);
  // pull cords with beads, the flex clipped down the wall
  for (const [x, l, c] of [[-0.035, 0.12, 0xd8483a], [0.035, 0.17, 0x3f8a6a]]) g.add(part(cyl(0.003, 0.003, l, 5), dark, 'soft', { p: [x, -0.22 - l / 2, 0.045] }), part(sph(0.013, 10, 7), c, 'gloss', { p: [x, -0.225 - l, 0.045] }));
  g.add(part(sweep([[0.06, -0.21, 0.016], [0.085, -0.27, 0.01], [0.082, -0.36, 0.008], [0.088, -0.44, 0.008]], { rx: 0.0055, radial: 5, tubular: 12 }), 0xddd3bd, 'soft'));
  bake(g);
  return spinning(g, 12);
}

// One long ceiling-fan blade along +x from x0 to x1 with rounded ends, lying flat.
function longBlade(x0, x1, w0, w1, thick) {
  const o = [], n = 7;
  o.push([x0, -w0 / 2]);
  for (let i = 0; i <= n; i++) { const a = lerp(-Math.PI / 2, Math.PI / 2, i / n); o.push([x1 - w1 * 0.36 + Math.cos(a) * w1 * 0.36, Math.sin(a) * w1 / 2]); }
  o.push([x0, w0 / 2]);
  return slab(o.map(([x, z]) => [x, -z]), thick, thickBevel(thick), 1);
}
const thickBevel = (t) => Math.min(0.006, t * 0.35);

// 升级款: the old shop's ceiling fan, four teak blades on a cream motor.
function woodenCeilingFan() {
  const g = group([], null, 'woodenCeilingFan'), y = -0.62, cream = 0xf4ead2;
  g.add(part(lathe([[0.03, -0.1], [0.06, -0.085], [0.1, -0.03], [0.11, 0]], 24), cream, 'soft'));
  g.add(part(cyl(0.017, 0.017, 0.5, 12), 0x4a4038, 'soft', { p: [0, -0.33, 0] }));
  g.add(part(lathe([[0, y - 0.09], [0.05, y - 0.088], [0.09, y - 0.07], [0.105, y - 0.045], [0.11, y - 0.02], [0.155, y - 0.005], [0.17, y + 0.03], [0.165, y + 0.07], [0.13, y + 0.105], [0.06, y + 0.125], [0.04, y + 0.16], [0.02, y + 0.165]], 28), cream, 'soft'));
  g.add(part(torus(0.167, 0.009, 6, 34), P.brassDark, 'metal', { p: [0, y + 0.04, 0], r: [Math.PI / 2, 0, 0] }));
  const rotor = group([], { p: [0, y - 0.01, 0], r: [0, 0.35, 0] });
  for (let i = 0; i < 4; i++) {
    const arm = group([], { r: [0, (i / 4) * TAU, 0] }), blade = group([], { r: [0.2, 0, 0] });
    blade.add(part(paintGrad(longBlade(0.25, 0.72, 0.115, 0.165, 0.016), P.teak, lighten(P.teak, 0.16), 'x'), null, 'soft'));
    for (const z of [-0.035, 0.004, 0.04]) blade.add(part(rbox(0.4, 0.002, 0.005, 0.001, 1), P.teakDark, 'soft', { p: [0.48, -0.0005, z] }), part(rbox(0.4, 0.002, 0.005, 0.001, 1), P.teakDark, 'soft', { p: [0.48, 0.0165, z] })); // grain
    blade.add(part(rbox(0.2, 0.014, 0.036, 0.006, 1), 0x3d352f, 'iron', { p: [0.2, -0.008, 0] }), part(rbox(0.06, 0.014, 0.09, 0.006, 1), 0x3d352f, 'iron', { p: [0.285, -0.008, 0] }));
    for (const z of [-0.026, 0.026]) blade.add(part(sph(0.008, 7, 5), P.brass, 'metal', { p: [0.29, -0.017, z] }));
    arm.add(blade); rotor.add(arm);
  }
  g.add(dynamic(rotor, 'blades'));
  g.add(part(cyl(0.003, 0.003, 0.2, 5), P.brassDark, 'metal', { p: [0.04, y - 0.18, 0.03] }), part(lathe([[0, -0.03], [0.012, -0.024], [0.016, 0], [0.007, 0.022], [0, 0.026]], 12), P.teak, 'soft', { p: [0.04, y - 0.3, 0.03] }));
  bake(g);
  return spinning(g, 3, 'y');
}

// 满星款: brass fan with rosewood-and-cane blades and four lit glass tulips.
function brassLampFan() {
  const g = group([], null, 'brassLampFan'), y = -0.66, B = P.brass, BD = P.brassDark;
  const turned = (p, seg = 32) => part(lathe(p, seg), B, 'metal');
  g.add(turned([[0.03, -0.14], [0.045, -0.12], [0.04, -0.105], [0.09, -0.08], [0.1, -0.06], [0.135, -0.035], [0.145, -0.012], [0.145, 0]]));
  g.add(part(cyl(0.02, 0.02, 0.46, 14), B, 'metal', { p: [0, -0.33, 0] }));
  for (const yy of [-0.22, -0.33, -0.44]) g.add(part(sph(0.036, 14, 9), B, 'metal', { p: [0, yy, 0], s: [1, 0.62, 1] }));
  g.add(turned([[0.02, y + 0.2], [0.05, y + 0.18], [0.04, y + 0.155], [0.075, y + 0.14], [0.14, y + 0.12], [0.2, y + 0.085], [0.222, y + 0.045], [0.222, y + 0.005], [0.2, y - 0.03], [0.12, y - 0.045], [0.1, y - 0.06], [0.1, y - 0.1], [0.075, y - 0.125], [0.03, y - 0.135], [0, y - 0.135]].reverse()));
  g.add(part(cyl(0.2245, 0.2245, 0.034, 40, true), 0x7c1d1a, 'gloss', { p: [0, y + 0.025, 0] })); // lacquer band with gold studs
  for (const yy of [0.046, 0.004]) g.add(part(torus(0.2245, 0.0065, 6, 44), P.brassLight, 'metal', { p: [0, y + yy, 0], r: [Math.PI / 2, 0, 0] }));
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.add(part(sph(0.0095, 8, 5), P.brassLight, 'metal', { p: [Math.cos(a) * 0.226, y + 0.025, Math.sin(a) * 0.226] })); }
  // blades
  const rotor = group([], { p: [0, y - 0.015, 0], r: [0, 0.18, 0] }), nB = 5;
  for (let i = 0; i < nB; i++) {
    const blade = group([], { r: [0.2, 0, 0] });
    blade.add(part(longBlade(0.34, 0.96, 0.15, 0.215, 0.02), P.rosewood, 'gloss'));
    // cane panel let into both faces, brass tip
    blade.add(part(longBlade(0.42, 0.87, 0.085, 0.13, 0.026), 0xe2b56a, 'matte', { p: [0, -0.003, 0] }));
    for (let j = 0; j < 7; j++) blade.add(part(box(0.007, 0.028, 0.1), 0xb07f3a, 'matte', { p: [0.455 + j * 0.056, 0.01, 0], r: [0, 0.35, 0] }));
    blade.add(part(rbox(0.026, 0.026, 0.15, 0.008, 1), B, 'metal', { p: [0.925, 0.01, 0] }));
    // scrolled brass arm
    for (const s of [-1, 1]) blade.add(part(sweep([[0.18, -0.006, s * 0.014], [0.25, -0.012, s * 0.05], [0.33, -0.008, s * 0.066], [0.4, -0.006, s * 0.03], [0.36, -0.006, s * 0.008]], { rx: 0.011, ry: 0.007, radial: 6, tubular: 16 }), B, 'metal'));
    blade.add(part(rbox(0.22, 0.012, 0.026, 0.005, 1), B, 'metal', { p: [0.27, -0.008, 0] }));
    rotor.add(group([blade], { r: [0, (i / nB) * TAU, 0] }));
  }
  g.add(dynamic(rotor, 'blades'));
  // lamp kit: four tulips on curved arms around a turned stem
  const ly = y - 0.14;
  g.add(turned([[0, ly - 0.17], [0.018, ly - 0.165], [0.026, ly - 0.14], [0.014, ly - 0.115], [0.05, ly - 0.09], [0.066, ly - 0.06], [0.05, ly - 0.03], [0.035, ly]], 24));
  const petals = 8;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const arm = group([part(sweep([[0.04, ly - 0.06, 0], [0.12, ly - 0.105, 0], [0.2, ly - 0.075, 0], [0.245, ly - 0.03, 0], [0.275, ly - 0.05, 0]], { rx: 0.0115, radial: 8, tubular: 20 }), B, 'metal')], { r: [0, -a, 0] });
    const shade = lathe([[0.03, 0, 0xd9741a], [0.06, -0.014, 0xf09a34], [0.09, -0.06, 0xffc869], [0.094, -0.105, 0xffe2a0], [0.112, -0.155, 0xffc25a], [0.134, -0.178, 0xf08a28]].reverse(), petals * 6);
    const sp = shade.attributes.position; // ruffle the lip
    for (let j = 0; j < sp.count; j++) { const x = sp.getX(j), yy = sp.getY(j), z = sp.getZ(j), t = clamp((-yy - 0.105) / 0.073), f = 1 + 0.055 * t * Math.cos(Math.atan2(z, x) * petals); sp.setXYZ(j, x * f, yy - 0.005 * t * Math.cos(Math.atan2(z, x) * petals), z * f); }
    arm.add(group([
      part(cyl(0.03, 0.036, 0.034, 16), B, 'metal', { p: [0, 0.008, 0] }), part(shade, null, 'glow'),
      part(lathe([[0, -0.05, 0xffffff], [0.09, -0.12, 0xfff2c0], [0.128, -0.174, 0xffcf70]], petals * 6), null, 'glow'),
      part(sph(0.045, 12, 8), 0xffffff, 'glow', { p: [0, -0.125, 0] }), halo(0xffb04a, 0.5, 0.3, [0, -0.12, 0]),
    ], { p: [0.285, ly - 0.055, 0], r: [0, 0, 0.42] }));
    g.add(arm);
  }
  // two pull chains with crystal drops
  for (const [x, l] of [[-0.025, 0.12], [0.025, 0.17]]) {
    for (let j = 0; j < l / 0.02; j++) g.add(part(sph(0.0065, 6, 4), P.brass, 'gloss', { p: [x, ly - 0.17 - j * 0.02, 0.01] }));
    g.add(part(new THREE.OctahedronGeometry(0.022).deleteAttribute('uv'), 0xd8452e, 'gloss', { p: [x, ly - 0.19 - l, 0.01], s: [0.75, 1.35, 0.75] }));
  }
  g.add(halo(0xffb858, 1.5, 0.1, [0, ly - 0.12, 0]));
  g.add(lamp(0xffc878, 1.8, 3.4, [0, ly - 0.32, 0.25]));
  bake(g);
  return spinning(g, 2.4, 'y');
}

/* ------------------------------------------------------------- kopitiam-9 饼柜 */

// Clear pane facing +z with a slanted shine, w x h.
function glassPane(w, h, t, shine = 0.3) {
  return picture(w, h, 200, (ctx, W, H) => {
    ctx.fillStyle = 'rgba(214,239,232,.12)'; ctx.fillRect(0, 0, W, H);
    for (const [x, wd, a] of [[0.12, 0.16, shine], [0.34, 0.05, shine * 0.8]]) { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.moveTo(W * x + H * 0.22, 0); ctx.lineTo(W * (x + wd) + H * 0.22, 0); ctx.lineTo(W * (x + wd) - H * 0.12, H); ctx.lineTo(W * x - H * 0.12, H); ctx.fill(); }
  }, { lit: false, t });
}

// Square biscuit tin with a round window and a paper label. 0.24 x 0.29 x 0.24.
function biscuitTin(color, text, fill, { rust = 0, w = 0.24, h = 0.25 } = {}) {
  const g = group([], null, 'tin');
  g.add(part(paintGrad(rbox(w, h, w, 0.018, 2), darken(color, 0.16), color, 'y'), null, 'gloss', { p: [0, h / 2, 0] }));
  for (const y of [0.012, h - 0.012]) g.add(part(rbox(w + 0.008, 0.016, w + 0.008, 0.006, 1), lighten(C.steelDark, 0.2), 'metal', { p: [0, y, 0] }));
  const z = w / 2;
  g.add(part(cyl(0.075, 0.075, 0.008, 26), fill, 'soft', { p: [0, h * 0.6, z], r: [Math.PI / 2, 0, 0] }));
  const R = rng(text.codePointAt(0));
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.02 * Math.sqrt(i); g.add(part(cyl(0.021, 0.021, 0.008, 10), mix(fill, i % 2 ? 0xffffff : 0x8a4a16, 0.18 + R() * 0.12), 'soft', { p: [Math.cos(a) * r, h * 0.6 + Math.sin(a) * r, z + 0.004], r: [Math.PI / 2 + (R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.4] })); }
  g.add(part(torus(0.077, 0.0085, 7, 28), lighten(C.steel, 0.1), 'metal', { p: [0, h * 0.6, z + 0.004] }));
  g.add(label([...text].join(' '), 0.052, { color: '#8a2418', bg: '#fbf0d4', radius: 0.2, padX: 0.3, padY: 0.1, lit: true, t: { p: [0, h * 0.17, z + 0.0045] } }));
  g.add(part(cyl(0.082, 0.086, 0.022, 26), lighten(C.steelDark, 0.28), 'metal', { p: [0, h + 0.008, 0] }), part(cyl(0.016, 0.02, 0.02, 12), darken(color, 0.1), 'gloss', { p: [0, h + 0.028, 0] }));
  for (let i = 0; i < rust; i++) g.add(part(blob(0.02, { squash: 1, amp: 0.4, seed: i + 3, ws: 8, hs: 6 }), 0x9a5a34, 'matte', { p: [(R() - 0.5) * w * 0.8, i % 2 ? 0.03 : h - 0.03, z], s: [1 + R(), 0.6, 0.12] }));
  return g;
}

// 普通款: four old biscuit tins on a plain bench.
function tinRow() {
  const g = group([], null, 'tinRow'), W = 1.15, top = 0.42;
  g.add(part(paintGrad(rbox(W, 0.04, 0.34, 0.014, 2), P.oldWood, lighten(P.oldWood, 0.1), 'x'), null, 'soft', { p: [0, top - 0.02, 0] }));
  g.add(part(rbox(W - 0.12, 0.07, 0.025, 0.008, 1), P.oldWoodDark, 'soft', { p: [0, top - 0.075, 0.12] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(part(rbox(0.05, top - 0.03, 0.05, 0.012, 1), P.oldWoodDark, 'soft', { p: [sx * (W / 2 - 0.09), (top - 0.03) / 2, sz * 0.115], r: [-sz * 0.05, 0, sx * 0.06] }));
  g.add(part(rbox(W - 0.2, 0.035, 0.03, 0.01, 1), P.oldWoodDark, 'soft', { p: [0, 0.14, 0] }));
  [[-0.41, 0x6f93b5, '苏打', 0xead3a0, 0.05], [-0.137, 0xc4614c, '奶油', 0xe3b877, -0.06], [0.137, 0xc9b25e, '椰子', 0xf2e2ba, 0.03], [0.41, 0x7fa287, '杏仁', 0xd9a25a, -0.1]].forEach(([x, c, t, f, ry], i) => g.add(place(biscuitTin(c, t, f, { rust: 3 }), { p: [x, top, (i % 2) * 0.012], r: [0, ry, 0] })));
  return bake(g);
}

// --- things to eat, each piece on y = 0, about 0.08 across ---
const banded = (w, h, d, bands) => { // steamed layer cake: crisp horizontal layers
  const g = group([]), n = bands.length;
  bands.forEach((c, i) => g.add(part(rbox(w, h / n + 0.002, d, 0.004, 1), c, 'gloss', { p: [0, h * (i + 0.5) / n, 0] })));
  return g;
};
const SWEETS = {
  angku: () => group([ // 红龟糕 on a leaf
    part(cyl(0.05, 0.05, 0.004, 14), 0x4f9a3f, 'soft', { p: [0, 0.002, 0], s: [1, 1, 0.82] }),
    part(sph(0.045, 16, 10), 0xe5382a, 'gloss', { p: [0, 0.018, 0], s: [1, 0.66, 0.8] }),
    part(torus(0.021, 0.0035, 5, 16), 0xff7a5a, 'gloss', { p: [0, 0.0455, 0], r: [Math.PI / 2, 0, 0] }),
    ...[0, 1, 2, 3].map((i) => part(sph(0.006, 6, 4), 0xff7a5a, 'gloss', { p: [Math.cos(i * 1.57 + 0.78) * 0.033, 0.036, Math.sin(i * 1.57 + 0.78) * 0.026] })),
  ]),
  lapis: () => banded(0.075, 0.066, 0.06, [0xff5f7a, 0xfff0ec, 0xff8fa0, 0xfff0ec, 0x7fcf6a, 0xfff0ec, 0xff5f7a]),
  talam: () => banded(0.075, 0.06, 0.06, [0x3f9d4b, 0x4aad56, 0xfffbf0]),
  blue: () => banded(0.075, 0.058, 0.06, [0xf6f4ff, 0x4a78d8, 0x5f8fe8, 0xffd27a]),
  onde: () => { const g = group([part(sph(0.04, 14, 10), 0x55a83c, 'soft', { p: [0, 0.036, 0] })]), R = rng(4); for (let i = 0; i < 16; i++) { const a = R() * TAU, b = R() * 1.45; g.add(part(box(0.015, 0.0035, 0.0045), 0xffffff, 'matte', { p: [Math.cos(a) * Math.cos(b) * 0.041, 0.036 + Math.sin(b) * 0.041, Math.sin(a) * Math.cos(b) * 0.041], r: [R() * 3, R() * 3, R() * 3] })); } return g; },
  tart: () => group([part(lathe([[0, 0], [0.03, 0], [0.047, 0.03], [0.05, 0.034], [0.044, 0.036], [0.038, 0.028]], 16), 0xd99a4a, 'soft'), part(sph(0.041, 14, 6), 0xffcf2e, 'gloss', { p: [0, 0.026, 0], s: [1, 0.22, 1] }), part(sph(0.012, 8, 5), 0xe08a1e, 'gloss', { p: [0.01, 0.034, 0.006], s: [1.4, 0.2, 1] })]),
  pine: () => group([part(cyl(0.04, 0.043, 0.022, 14), 0xf0b85a, 'soft', { p: [0, 0.011, 0] }), part(sph(0.027, 10, 7), 0xc8741c, 'gloss', { p: [0, 0.024, 0], s: [1, 0.72, 1] }), part(rbox(0.062, 0.007, 0.009, 0.003, 1), 0xf6cf80, 'soft', { p: [0, 0.043, 0], r: [0, 0.78, 0] }), part(rbox(0.062, 0.007, 0.009, 0.003, 1), 0xf6cf80, 'soft', { p: [0, 0.043, 0], r: [0, -0.78, 0] })]),
  puff: () => { const g = group([part(sph(0.047, 14, 8), 0xd98a34, 'soft', { p: [0, 0.018, 0], s: [1.05, 0.5, 0.66] })]); for (let i = 0; i < 7; i++) { const a = lerp(0.15, Math.PI - 0.15, i / 6); g.add(part(sph(0.0095, 7, 5), 0xf0b45e, 'soft', { p: [Math.cos(a) * 0.05, 0.016, Math.sin(a) * 0.033] })); } return g; },
  cookie: () => group([part(cyl(0.036, 0.038, 0.014, 14), 0xe2ab5c, 'soft', { p: [0, 0.007, 0] }), part(sph(0.009, 7, 5), 0x9a5a24, 'soft', { p: [0, 0.015, 0], s: [1, 0.6, 1] })]),
};
// A tray of one sweet in rows, w x d, origin on its underside.
function sweetTray(kind, w, d, nx, nz, { rim = P.brass, s = 1, stack = 0, turn = 0 } = {}) {
  const g = group([], null, 'tray'), pitchX = (w - 0.03) / nx, pitchZ = (d - 0.03) / nz;
  g.add(part(rbox(w, 0.014, d, 0.006, 1), rim, 'metal', { p: [0, 0.007, 0] }), part(rbox(w - 0.025, 0.004, d - 0.025, 0.001, 1), 0xfff7e6, 'soft', { p: [0, 0.0145, 0] }));
  for (let l = 0; l <= stack; l++) for (let iz = 0; iz < nz - l; iz++) for (let ix = 0; ix < nx - l; ix++) {
    g.add(place(SWEETS[kind](), { p: [(ix - (nx - l - 1) / 2) * pitchX, 0.016 + l * 0.05 * s, (iz - (nz - l - 1) / 2) * pitchZ], r: [0, turn, 0], s }));
  }
  return g;
}

// Straight-sided glass jar of biscuits with a coloured lid, 0.2 tall.
function sweetJar(fill, icing, lid) {
  const g = group([part(lathe([[0, 0, 0xeaf6f2], [0.06, 0, 0xeaf6f2], [0.066, 0.01, 0xeaf6f2], [0.066, 0.02, fill], [0.066, 0.125, fill], [0.066, 0.125, 0xeaf6f2], [0.064, 0.155, 0xeaf6f2], [0.05, 0.168, 0xeaf6f2]], 18), null, 'gloss'), part(cyl(0.054, 0.054, 0.03, 18), lid, 'gloss', { p: [0, 0.18, 0] }), part(box(0.009, 0.12, 0.003), 0xffffff, 'gloss', { p: [0.036, 0.08, 0.057], r: [0, 0.56, 0] })]);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const a = ((i + (r % 2) * 0.5) / 6) * TAU; g.add(part(sph(0.016, 7, 5), icing[(i + r) % icing.length], 'gloss', { p: [Math.cos(a) * 0.063, 0.037 + r * 0.035, Math.sin(a) * 0.063], s: [1, 1, 0.8] })); }
  return g;
}

// 升级款: a teak showcase, three shelves behind glass.
function glassCabinet() {
  const g = group([], null, 'glassCabinet'), W = 1.02, D = 0.42, H = 1.46, T = P.teak, TD = P.teakDark, post = 0.05, base = 0.46;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(part(rbox(post, H - 0.09, post, 0.012, 1), T, 'soft', { p: [sx * (W / 2 - post / 2), (H - 0.09) / 2 + 0.09, sz * (D / 2 - post / 2)] }));
    g.add(part(cyl(0.024, 0.017, 0.1, 10), TD, 'soft', { p: [sx * (W / 2 - 0.035), 0.05, sz * (D / 2 - 0.035)] }));
  }
  // base with two drawers, top board with a small moulding
  g.add(part(rbox(W - 0.03, base - 0.1, D - 0.03, 0.012, 1), T, 'soft', { p: [0, 0.1 + (base - 0.1) / 2, 0] }));
  g.add(part(rbox(W + 0.03, 0.035, D + 0.03, 0.012, 1), TD, 'soft', { p: [0, base, 0] }), part(rbox(W + 0.02, 0.03, D + 0.02, 0.01, 1), TD, 'soft', { p: [0, 0.105, 0] }));
  for (const sx of [-1, 1]) {
    g.add(part(rbox(0.41, 0.255, 0.02, 0.01, 1), mix(T, C.woodLight, 0.28), 'soft', { p: [sx * 0.225, 0.285, D / 2 - 0.01] }), part(rbox(0.33, 0.175, 0.012, 0.006, 1), T, 'soft', { p: [sx * 0.225, 0.285, D / 2 + 0.001] }));
    g.add(part(torus(0.024, 0.005, 6, 14, Math.PI), P.brass, 'metal', { p: [sx * 0.225, 0.3, D / 2 + 0.012], r: [0, 0, Math.PI] }), part(sph(0.009, 8, 5), P.brass, 'metal', { p: [sx * 0.225 - 0.024, 0.3, D / 2 + 0.01] }), part(sph(0.009, 8, 5), P.brass, 'metal', { p: [sx * 0.225 + 0.024, 0.3, D / 2 + 0.01] }));
  }
  g.add(part(rbox(W + 0.05, 0.045, D + 0.05, 0.016, 2), T, 'soft', { p: [0, H - 0.01, 0] }), part(rbox(W + 0.01, 0.05, D + 0.01, 0.012, 1), TD, 'soft', { p: [0, H - 0.05, 0] }));
  // inside: pale back wall, two shelves
  const y1 = H - 0.07;
  g.add(part(paintGrad(box(W - 0.08, y1 - base, 0.014), 0xf0e0bc, 0xd9c096, 'y'), null, 'matte', { p: [0, (y1 + base) / 2, -D / 2 + 0.02] }));
  const shelf = [base + 0.018, base + 0.33, base + 0.63];
  for (const y of shelf.slice(1)) g.add(part(rbox(W - 0.08, 0.018, D - 0.07, 0.006, 1), lighten(T, 0.25), 'soft', { p: [0, y - 0.009, 0] }));
  g.add(place(sweetTray('cookie', 0.4, 0.28, 4, 3, { stack: 1, rim: C.steel, s: 1.1 }), { p: [-0.22, shelf[0], 0.03] }), place(sweetTray('puff', 0.4, 0.28, 3, 3, { rim: C.steel, stack: 1, s: 1.15 }), { p: [0.22, shelf[0], 0.03] }));
  g.add(place(sweetTray('pine', 0.4, 0.28, 4, 3, { rim: C.steel, s: 1.1 }), { p: [0.22, shelf[1], 0.03] }));
  g.add(place(sweetJar(0xe3b877, [0xff7fa6, 0xfff6e2, 0xffd447, 0x7fd6a0], C.plasticRed), { p: [-0.36, shelf[1], 0.04], s: 1.12 }), place(sweetJar(0xd9a25a, [0xf0c884, 0xb87a34], C.plasticBlue), { p: [-0.2, shelf[1], 0.07], s: 1.12 }), place(sweetJar(0xf3e0b0, [0xfff3d0, 0xe6c88a], C.enamelGreen), { p: [-0.05, shelf[1], 0.04], s: 1.12 }));
  g.add(place(biscuitTin(0xc43a2c, '奶油', 0xe3b877, { w: 0.21, h: 0.2 }), { p: [-0.3, shelf[2], 0.03] }), place(biscuitTin(0x2f7fae, '苏打', 0xead3a0, { w: 0.21, h: 0.2 }), { p: [-0.05, shelf[2], 0.02] }));
  g.add(place(sweetTray('tart', 0.36, 0.26, 3, 2, { rim: C.steel, s: 1.2 }), { p: [0.27, shelf[2] + 0.045, 0.02], r: [0.34, 0, 0] }));
  // two sliding panes in slim frames, glass on the sides
  const gh = y1 - base - 0.03, gy = (y1 + base) / 2 + 0.005;
  for (const sx of [-1, 1]) {
    const x = sx * 0.225, z = D / 2 - 0.028 + (sx > 0 ? 0.012 : 0);
    g.add(glassPane(0.42, gh, { p: [x, gy, z] }));
    for (const s of [-1, 1]) g.add(part(rbox(0.018, gh, 0.014, 0.004, 1), T, 'soft', { p: [x + s * 0.222, gy, z] }));
    g.add(part(cyl(0.017, 0.017, 0.006, 14), P.brass, 'metal', { p: [x - sx * 0.19, gy - 0.1, z + 0.008], r: [Math.PI / 2, 0, 0] }));
    g.add(glassPane(D - 0.1, gh, { p: [sx * (W / 2 - 0.012), gy, 0], r: [0, sx * Math.PI / 2, 0] }, 0.18));
  }
  return bake(g);
}

// 满星款: the big showcase. Jade tiles and brass below, three lit tiers of kuih behind
// glass, tins, jars and the lucky cat on top around the shop's own sign.
function litShowcase() {
  const g = group([], null, 'litShowcase'), W = 1.74, D = 0.56, base = 0.6, y1 = 1.52, T = 0x7a4326, TD = P.teakDark, B = P.brass, zf = D / 2;
  // base: brass kick, teak carcass, a tiled front between fluted posts
  g.add(part(rbox(W - 0.08, 0.09, D - 0.06, 0.01, 1), B, 'metal', { p: [0, 0.045, 0] }));
  g.add(part(rbox(W, base - 0.12, D, 0.02, 2), T, 'gloss', { p: [0, 0.085 + (base - 0.12) / 2, 0] }));
  const cols = 17, rows = 4,  tw = (W - 0.24) / cols, th = 0.34 / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const m = Math.abs((i % 6) - 2) + Math.abs(j - 1.5), white = !(m < 1.6 || (i % 6 === 5 && (j === 0 || j === 3)));
    g.add(part(box(tw - 0.006, th - 0.006, 0.012), white ? 0xfaf6ea : m < 0.6 ? 0xe9a92e : P.jade, 'gloss', { p: [(i - (cols - 1) / 2) * tw, 0.155 + (j + 0.5) * th, zf + 0.003] }));
  }
  for (const y of [0.147, 0.503]) g.add(part(rbox(W - 0.2, 0.016, 0.024, 0.006, 1), B, 'metal', { p: [0, y, zf + 0.004] }));
  for (const sx of [-1, 1]) g.add(part(cyl(0.035, 0.035, base - 0.16, 14), T, 'gloss', { p: [sx * (W / 2 - 0.055), 0.105 + (base - 0.16) / 2, zf + 0.002] }), part(sph(0.03, 12, 8), B, 'metal', { p: [sx * (W / 2 - 0.055), 0.1, zf + 0.012] }));
  g.add(part(rbox(W + 0.05, 0.045, D + 0.05, 0.018, 2), 0xf3ede0, 'gloss', { p: [0, base, 0] }), part(rbox(W + 0.054, 0.012, D + 0.054, 0.005, 1), B, 'metal', { p: [0, base - 0.026, 0] })); // marble sill
  // brass posts, crown with dentils
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(part(cyl(0.018, 0.018, y1 - base, 12), B, 'metal', { p: [sx * (W / 2 - 0.03), (y1 + base) / 2, sz * (zf - 0.03)] }));
  g.add(part(rbox(W + 0.02, 0.07, D + 0.02, 0.016, 1), TD, 'gloss', { p: [0, y1 + 0.01, 0] }), part(rbox(W + 0.1, 0.045, D + 0.1, 0.018, 2), T, 'gloss', { p: [0, y1 + 0.06, 0] }), part(rbox(W + 0.104, 0.012, D + 0.104, 0.005, 1), B, 'metal', { p: [0, y1 + 0.036, 0] }));
  for (let i = 0; i < 25; i++) g.add(part(rbox(0.034, 0.024, 0.016, 0.005, 1), B, 'metal', { p: [(i - 12) * 0.069, y1 + 0.004, zf + 0.016] }));
  // lit interior: glowing back, warm strips over every tier, glass shelves
  g.add(part(paintGrad(box(W - 0.09, y1 - base, 0.012), 0xffc870, 0xfff0c2, 'y'), null, 'glow', { p: [0, (y1 + base) / 2, -zf + 0.03] }));
  const tiers = [base + 0.024, base + 0.335, base + 0.62];
  tiers.forEach((y, i) => {
    const yTop = i < 2 ? tiers[i + 1] - 0.02 : y1 - 0.03;
    if (i) g.add(part(rbox(W - 0.09, 0.016, D - 0.1, 0.005, 1), 0xdff1ea, 'gloss', { p: [0, y - 0.008, -0.005] }), part(rbox(W - 0.08, 0.02, 0.014, 0.005, 1), B, 'metal', { p: [0, y - 0.008, zf - 0.052] }));
    g.add(part(rbox(W - 0.14, 0.012, 0.02, 0.005, 1), 0xfff6d8, 'glow', { p: [0, yTop - 0.004, zf - 0.07] }));
  });
  const menu = [['angku', 4, 3, 1.18], ['lapis', 4, 3, 1.12], ['onde', 4, 3, 1.12]], menu2 = [['tart', 4, 3, 1.12], ['blue', 4, 3, 1.12], ['pine', 4, 3, 1.12]], menu3 = [['talam', 4, 2, 1.12], ['puff', 4, 2, 1.12], ['cookie', 4, 2, 1.2]];
  [menu, menu2, menu3].forEach((row, t) => row.forEach(([kind, nx, nz, s], i) => {
    const tr = group([sweetTray(kind, 0.5, 0.36, nx, nz, { s, stack: kind === 'cookie' || kind === 'puff' ? 1 : 0 })], { p: [(i - 1) * 0.535, tiers[t] + 0.03, -0.01], r: [0.16, 0, 0] });
    g.add(tr);
    // name tag on a brass clip
    g.add(part(rbox(0.13, 0.05, 0.006, 0.003, 1), 0xfffaf0, 'soft', { p: [(i - 1) * 0.535, tiers[t] + 0.024, zf - 0.052], r: [-0.25, 0, 0] }), part(rbox(0.09, 0.01, 0.007, 0.002, 1), [0xc3281c, 0x2f8f6b, 0x2c5f9e][(i + t) % 3], 'soft', { p: [(i - 1) * 0.535, tiers[t] + 0.026, zf - 0.049], r: [-0.25, 0, 0] }));
  }));
  // glass: front and sides
  g.add(glassPane((W - 0.1) / 2, y1 - base - 0.05, { p: [-(W - 0.1) / 4, (y1 + base) / 2, zf - 0.02] }, 0.2), glassPane((W - 0.1) / 2, y1 - base - 0.05, { p: [(W - 0.1) / 4, (y1 + base) / 2, zf - 0.02] }, 0.2));
  g.add(part(rbox(0.014, y1 - base, 0.014, 0.004, 1), B, 'metal', { p: [0, (y1 + base) / 2, zf - 0.02] }));
  for (const sx of [-1, 1]) g.add(glassPane(D - 0.08, y1 - base - 0.05, { p: [sx * (W / 2 - 0.03), (y1 + base) / 2, 0], r: [0, sx * Math.PI / 2, 0] }, 0.15));
  // on top: the sign in the middle, tins and jars either side, the cat
  const top = y1 + 0.083, sw = 0.93, sh = 0.3;
  const sign = group([
    part(board(roundRect(sw, sh, 0.06, 6), 0.04, 0.012), B, 'metal'),
    part(board(roundRect(sw - 0.05, sh - 0.05, 0.045, 6), 0.012, 0.004), 0x8f1a16, 'gloss', { p: [0, 0, 0.036] }),
    picture(sw - 0.07, sh - 0.07, 700, (ctx, w, h) => { signText(ctx, '一锅端糕点', w / 2, h * 0.52, h * 0.72, '#ffdf86', { bold: 0.055, gap: 0.025 }); }, { lit: false, t: { p: [0, 0, 0.05] } }),
    ...[-1, 1].map((s) => part(sph(0.03, 12, 8), B, 'metal', { p: [s * (sw / 2 - 0.0), 0, 0.03] })),
    wash(0xffc45a, 1.7, 0.8, 0.2, [0, 0, -0.03]),
  ], { p: [0, top + sh / 2 + 0.012, 0.08], r: [-0.06, 0, 0] });
  sign.children[sign.children.length - 1].scale.set(1.3, 0.62, 1);
  g.add(sign);
  g.add(place(biscuitTin(0xd23a2c, '奶油', 0xe3b877, { w: 0.23, h: 0.24 }), { p: [-0.765, top, 0.0], r: [0, 0.08, 0] }), place(biscuitTin(0x2f7fae, '椰子', 0xf2e2ba, { w: 0.2, h: 0.19 }), { p: [-0.575, top, 0.09], r: [0, -0.06, 0] }));
  g.add(place(biscuitJar(), { p: [0.815, top, 0.02], s: 0.95 }), place(luckyCat(), { p: [0.605, top, 0.12], s: 1.02, r: [0, -0.12, 0] }));
  g.add(wash(0xffc25a, 2.5, 1.5, 0.2, [0, (y1 + base) / 2, zf + 0.03]));
  g.add(lamp(0xffd08a, 1.3, 2.4, [0, 1.25, 0.85]));
  return bake(g);
}

/* --------------------------------------------------------------------- list */

export const DECOR = {
  'hawker-3': {
    name: '招牌', kind: 'wall',
    versions: [{ name: '手写木牌', build: woodSign }, { name: '灯箱招牌', build: lightboxSign }, { name: '霓虹灯招牌', build: neonSign }],
  },
  'hawker-6': {
    name: '客人的座位', kind: 'floor',
    versions: [{ name: '小方桌塑料凳', build: plainSeats }, { name: '折叠桌红凳子', build: foldingSeats }, { name: '大阳伞圆桌', build: parasolSeats }],
  },
  'hawker-9': {
    name: '灯饰', kind: 'hang',
    versions: [{ name: '两个灯泡', build: bareBulbs }, { name: '彩色灯串', build: colourFestoon }, { name: '金边红灯笼', build: lanternRow }],
  },
  'kopitiam-3': {
    name: '墙上', kind: 'wall',
    versions: [{ name: '旧月历', build: dayCalendar }, { name: '搪瓷老招牌', build: enamelSet }, { name: '老街手绘壁画', build: streetMural }],
  },
  'kopitiam-6': {
    name: '吊扇', kind: 'hang',
    versions: [{ name: '塑料壁扇', kind: 'wall', build: plasticWallFan }, { name: '木叶吊扇', build: woodenCeilingFan }, { name: '黄铜灯吊扇', build: brassLampFan }],
  },
  'kopitiam-9': {
    name: '饼柜', kind: 'floor',
    versions: [{ name: '一排饼干桶', build: tinRow }, { name: '玻璃饼柜', build: glassCabinet }, { name: '亮灯大糕点柜', build: litShowcase }],
  },
};
