// Looks of the trial build: the four woks (镬) and the 头家 in his four outfits.
//
// The cook looks down into the wok, so a wok's look lives on its rim, its two ears and the
// upper half of its inside wall; the middle stays calm because that is where the food is.
//
// Both kinds of model carry a printed picture (blue-and-white, batik, engraving). A picture
// is one 256 px canvas per look, drawn once and shared by everything that wears it, so a
// wok is still a single draw call like the iron one.
import {
  THREE, C, getShading, material, rng, lerp, clamp, TAU, part, group, bake, dynamic, paint,
  lathe, sweep, slab, sph, cyl, rbox, box, torus, disc, paintFn, mix, darken, lighten,
} from './kit.js';
import { D } from './dims.js';
import { wok } from './cookware.js';

/* --------------------------------------------------------------- pictures */

const TEX = 256;
const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
const prints = new Map(); // look id -> material with its picture (reused by every model that wears it)

// A kit surface with a picture on it. draw(ctx) paints the canvas, which starts out white:
// the picture multiplies the vertex colours, so white means "leave the model's own colour".
function printed(id, kind, draw, tweak = {}) {
  const key = getShading() + ':' + id;
  let m = prints.get(key);
  if (m) return m;
  const cv = document.createElement('canvas');
  cv.width = cv.height = TEX;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, TEX, TEX);
  ctx.lineCap = ctx.lineJoin = 'round';
  draw(ctx);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  m = material(kind).clone();
  m.userData = {}; // not a kit material any more: bake() must leave it, and its uv, alone
  m.name = 'look:' + key;
  m.map = map;
  if (m.isMeshStandardMaterial) Object.assign(m, tweak);
  prints.set(key, m);
  return m;
}

// Texture coordinates of a canvas pixel.
const texel = ([x, y]) => [x / TEX, 1 - y / TEX];

// Solid of revolution like kit.lathe, with a picture: at(s, j, x, z) names the canvas pixel
// for profile point j at s = 0..1 around. A repeated profile point starts another part of
// the picture; the surface itself stays smooth across it.
function turned(profile, seg, at) {
  const g = lathe(profile, seg), n = profile.length;
  const pos = g.attributes.position, nor = g.attributes.normal, uv = new Float32Array(pos.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const j = i % n;
    uv.set(texel(at(Math.floor(i / n) / seg, j, pos.getX(i), pos.getZ(i))), i * 2);
    if (j + 1 < n && profile[j][0] === profile[j + 1][0] && profile[j][1] === profile[j + 1][1]) {
      a.fromBufferAttribute(nor, i).normalize().add(b.fromBufferAttribute(nor, i + 1).normalize()).normalize();
      nor.setXYZ(i, a.x, a.y, a.z);
      nor.setXYZ(i + 1, a.x, a.y, a.z);
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// Give a plain painted geometry one single canvas pixel (a white one keeps its colour).
function flatPrint(geo, px) {
  const n = geo.attributes.position.count, uv = new Float32Array(n * 2), at = texel(px);
  for (let i = 0; i < n; i++) uv.set(at, i * 2);
  return geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// Merge printed geometries (kit.bake would drop the texture coordinates).
function join(geos) {
  const out = new THREE.BufferGeometry(), index = [];
  let base = 0;
  for (const g of geos) {
    for (let k = 0; k < g.index.count; k++) index.push(g.index.getX(k) + base);
    base += g.attributes.position.count;
  }
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) {
    const arr = new Float32Array(base * size);
    let o = 0;
    for (const g of geos) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  out.setIndex(index);
  for (const g of geos) g.dispose();
  return out;
}

function printedMesh(geos, mat) {
  const m = new THREE.Mesh(join(geos), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/* ---------------------------------------------------------------- brushes */

function stroke(ctx, pts, width, color) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}
function dot(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }

// Paint inside a horizontal strip of the canvas that is wrapped around the model:
// whatever sticks out on one side comes in again on the other.
function strip(ctx, y0, y1, paintIt) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, y0, TEX, y1 - y0); ctx.clip();
  for (const dx of [-TEX, 0, TEX]) { ctx.save(); ctx.translate(dx, 0); paintIt(); ctx.restore(); }
  ctx.restore();
}

// Five-petal hibiscus (bunga raya), the flower of all our prints. rot turns the stamen.
function hibiscus(ctx, x, y, r, rot, { petal, shade, line, stamen, lineW = r * 0.1 }) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i / 5) * TAU + 0.3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.75, -r * 0.35, -r * 0.62, -r * 1.02, -r * 0.12, -r * 0.94);
    ctx.quadraticCurveTo(0, -r * 0.84, r * 0.12, -r * 0.94);
    ctx.bezierCurveTo(r * 0.62, -r * 1.02, r * 0.75, -r * 0.35, 0, 0);
    ctx.fillStyle = petal; ctx.fill();
    ctx.strokeStyle = line; ctx.lineWidth = lineW; ctx.stroke();
    ctx.restore();
  }
  dot(ctx, 0, 0, r * 0.36, shade);
  stroke(ctx, [[0, 0], [r * 0.3, -r * 0.34], [r * 0.5, -r * 0.8]], r * 0.13, stamen);
  dot(ctx, r * 0.5, -r * 0.82, r * 0.15, stamen);
  ctx.restore();
}

// Pointed leaf from (x, y), `len` long in direction `a`.
function leaf(ctx, x, y, len, a, fill, line, lineW = 1.4) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -len * 0.42, len, 0);
  ctx.quadraticCurveTo(len * 0.45, len * 0.42, 0, 0);
  ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = lineW; ctx.stroke(); stroke(ctx, [[len * 0.12, 0], [len * 0.72, 0]], lineW * 0.8, line); }
  ctx.restore();
}

// Spiral that winds in from radius r; dir = 1 clockwise on the canvas.
function curl(x, y, r, a0, dir = 1, turns = 1.35) {
  const pts = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22, a = a0 + dir * t * turns * TAU, q = r * (1 - 0.8 * t);
    pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
  }
  return pts;
}

/* ------------------------------------------------------------------- woks */

// Where the parts of a wok's picture are on its canvas. The two bands run around the wok
// REPEATS times; the medallion lies flat on the bottom, upright for the cook.
const REPEATS = 5;
const IN = { y: 4, h: 68 }, OUT = { y: 82, h: 40 }; // y grows away from the rim
const MED = { x: 64, y: 192, r: 60, size: 0.16 }; // canvas centre and radius, and its radius in the wok
const BLANK = [192, 192];
const BAND_R = 0.262; // the inside band ends here: food piles reach out to D.wokFoodR = 0.24

// Raw rice noodles, bean sprouts and oysters are nearly white and would be lost on a light
// wall. So every wok has a well in a middle tone under the food, in a colour no food has
// (mint, blue) or dark, and the picture on its bottom stays quiet.
const ENAMEL = { red: 0xe0281f, cream: 0xfff0d2, mint: 0xa2c8b4, mintDeep: 0x6d9f8a };
const COBALT = { line: 0x173f9c, wash: 0x7ba2e2, well: 0x8fb2ea, wellDeep: 0x5c86d0 };
const GOLD = { bright: 0xffd43c, deep: 0xc9821a, shine: 0xfffce6, shade: 0xe08a10, groove: '#806838' };

const WOKS = {
  // 红珐琅镬: a hawker's enamel basin. Red scallops under the cream lip, a mint-green well.
  enamel: {
    kind: 'gloss',
    out: [darken(ENAMEL.red, 0.35), ENAMEL.red], rim: ENAMEL.cream, ear: ENAMEL.red,
    band: ENAMEL.cream, wall: ENAMEL.mint, floor: ENAMEL.mintDeep,
    draw(ctx) {
      const red = css(ENAMEL.red), green = '#3f9a5a';
      strip(ctx, 0, IN.y + IN.h + 6, () => {
        ctx.fillStyle = red; ctx.fillRect(0, 0, TEX, IN.y + 20);
        for (let x = 16; x < TEX; x += 32) dot(ctx, x, IN.y + 18, 15.5, red);
        for (let x = 0; x < TEX; x += 32) dot(ctx, x, IN.y + 35, 3.2, red);
        for (const x of [64, 192]) {
          leaf(ctx, x - 9, IN.y + 48, 25, Math.PI - 0.12, green);
          leaf(ctx, x + 9, IN.y + 48, 25, 0.12, green);
          hibiscus(ctx, x, IN.y + 46, 14, 0.2, { petal: '#ff5a4d', shade: '#b01515', line: '#d02a22', stamen: '#ffd34d' });
        }
        ctx.fillStyle = red; ctx.fillRect(0, IN.y + 61, TEX, 14);
      });
      // outside: one cream line under the lip
      strip(ctx, 76, 128, () => { ctx.fillStyle = '#ffd9c8'; ctx.fillRect(0, OUT.y + 9, TEX, 3); });
      medallion(ctx, () => {
        const line = '#b9dccb';
        for (const a of [0.5, 2.5, 4.2, 5.6]) leaf(ctx, Math.cos(a) * 14, Math.sin(a) * 14, 40, a, '#d3ebe0', line, 2.2);
        hibiscus(ctx, 0, 0, 38, 0.15, { petal: '#ffffff', shade: line, line, stamen: '#a9d2bf', lineW: 2.6 });
      });
    },
  },

  // 青花镬: white with cobalt blue. A vine of hibiscus runs around, a fish swims in the well.
  porcelain: {
    kind: 'gloss',
    out: [0xdfe8f2, 0xf6f9fb], rim: COBALT.line, ear: COBALT.line,
    band: 0xf1f6fb, wall: COBALT.well, floor: COBALT.wellDeep,
    draw(ctx) {
      const line = css(COBALT.line), wash = css(COBALT.wash);
      strip(ctx, 0, IN.y + IN.h + 6, () => {
        ctx.fillStyle = line; ctx.fillRect(0, 0, TEX, IN.y + 9);
        for (let x = 8; x < TEX; x += 16) dot(ctx, x, IN.y + 9, 6, line);
        for (let x = 8; x < TEX; x += 16) dot(ctx, x, IN.y + 7, 2.2, '#ffffff');
        vine(ctx, IN.y + 38, 8, line, wash, 18);
        ctx.fillStyle = line; ctx.fillRect(0, IN.y + 62, TEX, 12);
      });
      strip(ctx, 76, 128, () => {
        vine(ctx, OUT.y + 20, 6, line, wash, 11);
        ctx.fillStyle = line; ctx.fillRect(0, OUT.y + 37, TEX, 2.5);
      });
      medallion(ctx, () => fish(ctx, '#5f86cf', '#c9dbf8'));
    },
  },

  // 黄金镬: polished gold with clouds engraved around the wall, a dark seasoned bottom.
  gold: {
    kind: 'metal', tweak: { roughness: 0.25, metalness: 0.3 }, sheen: [GOLD.shade, GOLD.shine],
    out: [GOLD.deep, GOLD.bright], rim: lighten(GOLD.bright, 0.25), ear: GOLD.bright,
    band: GOLD.bright, wall: 0x3f2a1d, floor: 0x171110,
    draw(ctx) {
      const engrave = (draw) => {
        ctx.save(); ctx.translate(0, 1.6); draw('#fff6cf', 2.2); ctx.restore(); // lit lower edge of the groove
        draw(GOLD.groove, 3.4);
      };
      strip(ctx, 0, IN.y + IN.h + 6, () => {
        ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, TEX, IN.y + IN.h + 6);
        engrave((c, w) => { cloud(ctx, 64, IN.y + 34, 15, c, w); cloud(ctx, 192, IN.y + 38, 12, c, w); });
        engrave((c, w) => { for (const y of [7, 60]) stroke(ctx, [[0, IN.y + y], [TEX, IN.y + y]], w, c); });
      });
      strip(ctx, 76, 128, () => {
        ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 76, TEX, 52);
        engrave((c, w) => { cloud(ctx, 64, OUT.y + 21, 10, c, w); cloud(ctx, 192, OUT.y + 21, 10, c, w); });
        engrave((c, w) => { for (const y of [3, 38]) stroke(ctx, [[0, OUT.y + y], [TEX, OUT.y + y]], w, c); });
      });
    },
  },
};

function medallion(ctx, paintIt) {
  ctx.save();
  ctx.translate(MED.x, MED.y);
  paintIt();
  ctx.restore();
}

// Hibiscus on a wave-shaped stem, two flowers per repeat.
function vine(ctx, y, amp, line, wash, r) {
  const stem = [];
  for (let x = 0; x <= TEX; x += 8) stem.push([x, y + Math.sin((x / TEX) * TAU * 2) * amp]);
  stroke(ctx, stem, 2.6, line);
  for (const [x, up] of [[32, 1], [160, 1], [96, -1], [224, -1]]) {
    const sy = y + up * amp;
    for (const s of [-1, 1]) leaf(ctx, x + s * r * 0.6, sy, r * 1.5, s > 0 ? up * -0.5 : Math.PI + up * 0.5, wash, line);
  }
  for (const [x, up] of [[32, 1], [160, 1]]) hibiscus(ctx, x, y + up * amp * 0.4, r, 0.2, { petal: wash, shade: line, line, stamen: line, lineW: 2 });
  for (const x of [96, 224]) for (const s of [-1, 1]) stroke(ctx, curl(x + s * r * 0.62, y - amp * 0.2, r * 0.42, s > 0 ? Math.PI : 0, s, 0.9), 2.4, line);
}

// Three curls with two trailing wisps: a lucky cloud.
function cloud(ctx, x, y, r, color, w) {
  stroke(ctx, curl(x, y - r * 0.35, r, Math.PI * 0.75, 1), w, color);
  stroke(ctx, curl(x - r * 1.25, y + r * 0.3, r * 0.7, Math.PI * 0.35, 1), w, color);
  stroke(ctx, curl(x + r * 1.25, y + r * 0.3, r * 0.7, Math.PI * 0.65, -1), w, color);
  stroke(ctx, [[x - r * 0.9, y + r * 1.05], [x, y + r * 0.9], [x + r * 0.9, y + r * 1.05]], w, color);
  for (const s of [-1, 1]) stroke(ctx, [[x + s * r * 1.9, y + r * 0.95], [x + s * r * 2.6, y + r * 0.6], [x + s * r * 3.3, y + r * 0.85], [x + s * r * 3.9, y + r * 0.55]], w, color);
}

// A plump fish curling around inside two rings (有余: there is always some left over).
function fish(ctx, line, wash) {
  ctx.strokeStyle = line;
  for (const [r, w] of [[57, 3.5], [51, 1.5]]) { ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); }
  const R = 25, a0 = 2.5, a1 = 6.3; // the back follows this arc, tail to head
  const at = (t, off) => { const a = lerp(a0, a1, t); return [Math.cos(a) * (R + off), Math.sin(a) * (R + off) + 6]; };
  const half = (t) => 15 * Math.pow(Math.sin(Math.PI * clamp(0.1 + t * 0.86)), 0.75);
  const shape = (pts, fill) => {
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 2.4; ctx.stroke();
  };
  shape([at(0.03, 2), at(-0.16, 17), at(-0.24, 7), at(-0.13, 0), at(-0.24, -8), at(-0.13, -15), at(0.03, -2)], wash); // tail
  shape([at(0.36, 13), at(0.42, 25), at(0.6, 22), at(0.74, 13)], wash); // back fin
  const body = [];
  for (let i = 0; i <= 16; i++) body.push(at(i / 16, half(i / 16)));
  for (let i = 16; i >= 0; i--) body.push(at(i / 16, -half(i / 16)));
  shape(body, '#ffffff');
  for (let i = 0; i < 5; i++) for (const off of i % 2 ? [-6, 6] : [-9, 0, 9]) {
    const t = 0.2 + i * 0.105, [x, y] = at(t, off * (0.55 + 0.45 * Math.sin(Math.PI * t))), a = lerp(a0, a1, t) + Math.PI / 2;
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 5, a + 1.7, a + 4.6); ctx.stroke();
  }
  stroke(ctx, [at(0.76, 13), at(0.71, 0), at(0.76, -13)], 2.2, line); // gill
  dot(ctx, ...at(0.86, 4), 3.4, line);
  for (const [x, y, r] of [[-3, 9, 7], [18, 33, 6], [-22, 36, 5]]) stroke(ctx, curl(x, y, r, 0, 1, 1), 2, line); // ripples
}

// The shell of cookware.wok(), point for point, with a picture band outside and inside.
function wokShell(look) {
  const P = []; // [r, y, colour, zone, t]
  const add = (zone, color, ...pts) => { for (const [r, y, t, c] of pts) P.push([r, y, c ?? color, zone, t]); };
  const [low, high] = look.out;
  add('flat', low, [0, 0], [0.1, 0.008], [0.2, 0.04, 0, mix(low, high, 0.4)], [0.29, 0.095, 0, high]);
  add('out', high, [0.29, 0.095, 1], [0.345, 0.148, 0.2], [0.36, 0.165, 0]);
  add('flat', look.rim, [0.36, 0.165], [0.357, 0.174], [0.346, 0.169]);
  add('in', look.band, [0.346, 0.169, 0], [0.317, 0.1385, 0.37], [0.288, 0.108, 0.74], [BAND_R, 0.0924, 1]);
  add('flat', look.wall, [BAND_R, 0.0924], [0.198, 0.054, 0, mix(look.wall, look.floor, 0.7)], [MED.size, 0.0416, 0, look.floor]);
  add('disc', look.floor, [MED.size, 0.0416], [0.1, 0.022], [0, 0.014]);
  const shell = turned(P, 40, (s, j, x, z) => {
    const zone = P[j][3], t = P[j][4] || 0;
    if (zone === 'in') return [s * REPEATS * TEX, IN.y + t * IN.h];
    if (zone === 'out') return [-s * REPEATS * TEX, OUT.y + t * OUT.h];
    if (zone === 'disc') return [MED.x + (x / MED.size) * MED.r, MED.y + (z / MED.size) * MED.r];
    return BLANK;
  });
  if (look.sheen) polish(shell, (i) => P[i % P.length][0] >= BAND_R && P[i % P.length][2] !== look.wall, look.sheen);
  return shell;
}

// Light and dark streaks running around a turned metal wall, the way brushed gold catches the
// lamps. Painted, because the soft reflections of the night market alone look like plastic.
function polish(geo, onMetal, [shade, shine]) {
  const pos = geo.attributes.position, col = geo.attributes.color;
  const c = new THREE.Color(), dark = new THREE.Color(shade), light = new THREE.Color(shine);
  for (let i = 0; i < pos.count; i++) {
    if (!onMetal(i)) continue;
    const a = Math.atan2(pos.getX(i), pos.getZ(i));
    const k = 0.55 * Math.cos(a * 2 - 0.9) + 0.45 * Math.cos(a * 5 + 0.6);
    c.fromBufferAttribute(col, i).lerp(k > 0 ? light : dark, clamp(Math.abs(k) * 1.5) ** 1.6);
    col.setXYZ(i, c.r, c.g, c.b);
  }
}

/**
 * The wok in one of its looks: 'iron' | 'enamel' | 'porcelain' | 'gold'. Same measures, origin
 * and userData (foodY, rimY) as cookware.wok(), one draw call.
 */
export function wokLook(id = 'iron') {
  if (id === 'iron') return wok();
  const look = WOKS[id];
  if (!look) throw new Error('looks: unknown wok ' + id);
  const ear = (side) => flatPrint(paint(torus(0.062, 0.013, 8, 16, Math.PI), look.ear).rotateY(Math.PI / 2).translate(side * 0.352, 0.168, 0), BLANK);
  const mat = printed(id, look.kind, look.draw, look.tweak);
  const g = group([printedMesh([wokShell(look), ear(1), ear(-1)], mat)], null, 'wok');
  g.userData.foodY = 0.03;
  g.userData.rimY = 0.172;
  return g;
}

/* ------------------------------------------------------- 头家: proportions */

// The 头家 follows the same plan as the customers in people.js (body in "unit" space with the
// neck at y = 1, a big head leaning back toward the camera, one 'soft' vinyl surface), with
// a wider body of his own. people.js keeps its rig to itself, hence the small copies here.
const HEAD_R = D.customerHeadR, TILT = 0.21, NECK_SINK = 0.035, HAIR = 0.05;
const SK = { x: HEAD_R * 1.04, y: HEAD_R * 0.96, z: HEAD_R }; // half axes of the skull
const NECK_Y = D.customerH - 0.02 - HAIR * HEAD_R - 2 * SK.y + NECK_SINK;
const DEPTH = 0.84; // of the torso, as a share of its width
const SHOULDER_X = 0.25, SHOULDER_Y = 0.9, LEG_X = 0.118, REST = 0.36;
const HAND_Y = -0.31; // of the hand below the shoulder
const EYE_U = 0.37, EYE_V = 0.16, MOUTH_V = -0.235;

const B = {
  skin: 0xefb78c, hair: 0xa9a8ae, hairDark: 0x77757d, brow: 0x5d5a62, ink: 0x2b1d1f, line: 0x3f1d1a, mouth: 0x7a1f2b, tongue: 0xff8a8f,
  blush: 0xff6b78, flush: 0xe8362e, sweat: 0x9fdcff, towel: 0xfff5dc, rubber: 0x2f6f9f, black: 0x2a2630, gold: 0xffc93a,
};

const UP = new THREE.Vector3(0, 1, 0), FRONT = new THREE.Vector3(0, 0, 1);
const _basis = new THREE.Matrix4();
const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const ramp = (a, b, x) => smooth((x - a) / (b - a));

// Rotation that turns +Z onto the surface normal n, upright, then rolled around it.
function facing(n, roll = 0) {
  const x = new THREE.Vector3().crossVectors(UP, n);
  if (x.lengthSq() < 1e-8) x.set(1, 0, 0);
  x.normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(_basis.makeBasis(x, new THREE.Vector3().crossVectors(n, x), n));
  return roll ? q.multiply(new THREE.Quaternion().setFromAxisAngle(FRONT, roll)) : q;
}

/* ------------------------------------------------------------ 头家: skull */

// Point on the skull at yaw u / elevation v (radians, 0 / 0 = straight ahead).
function onSkull(u, v, lift = 0) {
  const s = 1 + lift / HEAD_R, c = Math.cos(v) * s;
  return new THREE.Vector3(SK.x * Math.sin(u) * c, SK.y * Math.sin(v) * s, SK.z * Math.cos(u) * c);
}
function stick(o, u, v, lift = 0, roll = 0) {
  o.position.copy(onSkull(u, v, lift));
  const p = o.position;
  o.quaternion.copy(facing(new THREE.Vector3(p.x / SK.x ** 2, p.y / SK.y ** 2, p.z / SK.z ** 2).normalize(), roll));
  return o;
}
// line drawn on the skull; r may be a function of 0..1 for a tapering stroke
const skullLine = (pts, r, lift = 0.002, radial = 4) => sweep(pts.map(([u, v]) => onSkull(u, v, lift)), { rx: r, radial, tubular: Math.max(2, (pts.length - 1) * 2) });
// lump lying on the skull: hair tufts, nose
const lump = (color, u, v, [w, h, d], { lift = 0, roll = 0, ws = 9, hs = 6 } = {}) => stick(part(sph(1, ws, hs).scale(w, h, d), color, 'soft'), u, v, lift, roll);
// Spherical cap (hair) around an axis leaning back by `tilt`, coming down `reach` radians;
// jag > 0 pulls every other point of its edge up, which turns the hairline into bristles.
function skullCap({ tilt = 0.8, reach = 1.6, pad = HAIR, rings = 4, seg = 16, jag = 0 } = {}) {
  const prof = [[0.96, reach]], n = rings + 2;
  for (let i = 0; i <= rings; i++) prof.push([1 + pad, reach * (1 - i / rings)]);
  const g = lathe(prof.map(([r, th]) => [r * Math.sin(th), r * Math.cos(th)]), seg);
  if (jag) {
    const pos = g.attributes.position;
    for (let i = n; i < pos.count; i += 2 * n) for (let j = 0; j < 3; j++) {
      const [r, th] = prof[j], a = (i / n / seg) * TAU, t = th * (1 - jag * (j < 2 ? 1 : 0.4));
      pos.setXYZ(i + j, r * Math.sin(t) * Math.sin(a), r * Math.cos(t), r * Math.sin(t) * Math.cos(a));
    }
    g.computeVertexNormals();
  }
  return g.rotateX(-tilt).scale(SK.x, SK.y, SK.z);
}

const flat = (outline, thick) => slab(outline.map(([x, y]) => [x, -y]), thick, 0).rotateX(Math.PI / 2); // facing +Z

function sticker(r, center, rim, seg = 10) {
  const g = disc(r, seg).rotateX(Math.PI / 2);
  return part(paintFn(g, (x, y) => (Math.hypot(x, y) < r * 0.5 ? center : rim)), null, 'soft');
}

/* ------------------------------------------------------------- 头家: face */

// A smile hanging below y = 0 or, flipped, a shout; `top` bends its upper edge.
function mouthShape(w, h, { flip = false, top = 0, n = 9 } = {}) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI + (Math.PI * i) / n; pts.push([w * Math.cos(a), h * Math.sin(a)]); }
  for (let i = 1; i < 4; i++) { const x = 1 - i / 2; pts.push([w * x, -top * (1 - x * x)]); }
  return flip ? pts.map(([x, y]) => [-x, -y]) : pts;
}

function buildFace() {
  // On a ball seen from above a level line looks like a scowl: each brow point is solved for
  // the height at which the cook's camera sees it (same idea as in people.js).
  const elev = 0.84 - TILT;
  const seen = (u, v) => Math.sin(v) * Math.cos(elev) - Math.cos(u) * Math.cos(v) * Math.sin(elev);
  const heightFor = (u, h) => { let lo = -0.6, hi = 1.3; for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (seen(u, mid) < h) lo = mid; else hi = mid; } return (lo + hi) / 2; };
  const brows = (inner, slant, arch = 0) => [-1, 1].map((s) => {
    const h = seen(0.2, inner);
    return part(skullLine([[s * 0.19, inner], [s * 0.37, heightFor(0.37, h + slant / 2 + arch)], [s * 0.56, heightFor(0.56, h + slant)]], (t) => lerp(0.02, 0.011, t), 0.004), B.brow, 'soft');
  });
  const grin = (w, h, { teeth = 0.34, flip = false } = {}) => {
    const g = group([part(flat(mouthShape(w, h, { flip, top: flip ? 0 : 0.012 }), 0.012), B.mouth, 'soft')]);
    g.add(part(sph(1, 6, 4).scale(w * 0.5, h * 0.32, 0.006), B.tongue, 'soft', { p: [0, (flip ? 0.3 : -0.68) * h, 0.011] }));
    if (teeth) g.add(part(flat([[-w * 0.78, -h * teeth], [w * 0.78, -h * teeth], [w * 0.93, -0.004], [0, -0.012], [-w * 0.93, -0.004]], 0.016), 0xfffaf0, 'soft'));
    return stick(g, 0, MOUTH_V + (flip ? -0.08 : 0.04), -0.006);
  };
  const mouthLine = (w, bend) => part(skullLine([-1, -0.5, 0, 0.5, 1].map((t) => [t * w, MOUTH_V - 0.03 - bend * (1 - t * t)]), 0.0135), B.line, 'soft');
  const eye = (s) => stick(group([
    part(sph(1, 10, 6).scale(0.045, 0.061, 0.02), B.ink, 'soft'),
    part(sph(1, 6, 4).scale(0.015, 0.018, 0.008), 0xffffff, 'soft', { p: [0.015, 0.024, 0.015] }),
  ]), s * EYE_U, EYE_V, -0.008);
  const eyeY = onSkull(EYE_U, EYE_V).y;
  const eyes = dynamic(group([eye(-1), eye(1)], { p: [0, eyeY, 0] }), 'eyes');
  for (const e of eyes.children) e.position.y -= eyeY;
  // the closed eyes of a good laugh
  const laugh = (s) => part(skullLine([-1, -0.5, 0, 0.5, 1].map((t) => [s * EYE_U + t * 0.15, EYE_V - 0.04 + 0.11 * (1 - t * t)]), 0.013), B.ink, 'soft');
  const flush = (s) => stick(sticker(0.062, B.flush, mix(B.skin, B.flush, 0.25)), s * 0.68, -0.08, 0.006);
  const drop = stick(part(lathe([[0, -0.024], [0.016, -0.018], [0.019, -0.004], [0.009, 0.016], [0, 0.034]], 6), B.sweat, 'soft'), -0.95, 0.5, 0.012);
  const faces = {
    happy: [...brows(0.5, -0.03, 0.04), grin(0.088, 0.082)],
    neutral: [...brows(0.47, -0.035, 0.035), mouthLine(0.17, 0.055)],
    impatient: [...brows(0.42, 0.03), mouthLine(0.12, -0.03), drop],
    angry: [...brows(0.36, 0.1, -0.01), grin(0.066, 0.058, { flip: true, teeth: 0 }), flush(-1), flush(1)],
    joy: [...brows(0.54, -0.03, 0.045), laugh(-1), laugh(1), grin(0.098, 0.1, { teeth: 0.3 })],
  };
  for (const id of Object.keys(faces)) faces[id] = dynamic(group(faces[id]), 'face-' + id);
  for (const node of [eyes, ...Object.values(faces)]) node.traverse((o) => { o.castShadow = false; });
  return { eyes, faces };
}

// Everything on the head that never changes: skin, ears, nose, moustache, laugh lines, hair.
function buildSkull(hat) {
  const skull = group([part(sph(1, 18, hat ? 10 : 12).scale(SK.x, SK.y, SK.z), B.skin, 'soft')], { p: [0, SK.y - NECK_SINK, 0], r: [-TILT, 0, 0] });
  for (const s of [-1, 1]) {
    skull.add(part(sph(1, 7, 5).scale(0.044, 0.066, 0.05), darken(B.skin, 0.06), 'soft', { p: [s * SK.x * 0.985, -0.03, -0.01] }));
    skull.add(stick(sticker(0.062, mix(B.skin, B.blush, 0.6), B.skin), s * 0.7, -0.1, 0.003));
    // moustache: two thick commas with the ends turned up
    skull.add(part(skullLine([[s * 0.015, -0.035], [s * 0.14, -0.08], [s * 0.3, -0.085], [s * 0.42, -0.005]], (t) => 0.031 * Math.sqrt(Math.sin(Math.PI * clamp(0.3 + t * 0.66))), 0.006, 5), B.hairDark, 'soft'));
    for (const dv of [0.06, -0.03]) skull.add(part(skullLine([[s * 0.6, EYE_V + dv * 0.7], [s * 0.7, EYE_V + dv * 1.7]], 0.005, 0.001, 3), darken(B.skin, 0.3), 'soft'));
    skull.add(lump(B.hairDark, s * 1.4, 0.16, [0.05, 0.085, 0.03], { roll: s * -0.15, ws: 7, hs: 4 })); // sideburn
  }
  skull.add(lump(mix(B.skin, B.blush, 0.18), 0, 0.045, [0.042, 0.034, 0.034], { lift: 0.006, hs: 5 }));
  if (hat) hat(skull); else crewCut(skull);
  return skull;
}

// Short grey hair: dark at the back and sides, a silver brush cut on top.
function crewCut(skull) {
  skull.add(part(skullCap({ tilt: 0.86, reach: 1.56, seg: 18 }), B.hairDark, 'soft'));
  skull.add(part(skullCap({ tilt: 0.3, reach: 1.0, pad: 0.12, seg: 24, rings: 3, jag: 0.24 }), B.hair, 'soft'));
}

/* ------------------------------------------------------------- 头家: body */

// Torso radius at height y: broad shoulders over a comfortable belly.
const TORSO = [[0.33, 0.205], [0.4, 0.246], [0.5, 0.272], [0.6, 0.27], [0.7, 0.252], [0.8, 0.224], [0.88, 0.192], [0.94, 0.148], [0.98, 0.1], [1.0, 0.075]];
function torsoR(y) {
  if (y <= TORSO[0][0]) return TORSO[0][1];
  for (let i = 1; i < TORSO.length; i++) if (y <= TORSO[i][0]) return lerp(TORSO[i - 1][1], TORSO[i][1], (y - TORSO[i - 1][0]) / (TORSO[i][0] - TORSO[i - 1][0]));
  return TORSO[TORSO.length - 1][1];
}
// Point on the torso at angle a (0 = front, + = his left, the viewer's right).
const chest = (a, y, lift = 0) => { const r = torsoR(y) + lift; return new THREE.Vector3(r * Math.sin(a), y, r * DEPTH * Math.cos(a)); };

// Canvas of an outfit: the torso unrolled on top (its front takes most of the width, because
// that is what is seen), below it a sleeve, a trouser leg and a white corner.
const SKIN_AREA = { y0: 1, y1: 0.33, h: 160 };
const SLEEVE = { x: 4, y: 170, w: 112, h: 82 }, LEG = { x: 124, y: 170, w: 84, h: 82 }, WHITE = [234, 212];
// s = 0..1 around the torso, 0.5 = front. With `cloth` the back is printed as densely as the front (it
// borrows the pattern of the other side); otherwise it has its own, narrower part of the canvas.
const wrapX = (s, cloth) => { const t = s - 0.5, k = Math.abs(t); return TEX * (0.5 + Math.sign(t) * (cloth || k <= 0.25 ? k * 1.56 : 0.39 + (k - 0.25) * 0.44)); };
const X = (a) => wrapX(0.5 + a / TAU), Y = (y) => ((SKIN_AREA.y0 - y) / (SKIN_AREA.y0 - SKIN_AREA.y1)) * SKIN_AREA.h;

const turnedAt = (rect) => (n) => (s, j) => [rect.x + s * rect.w, rect.y + (j / (n - 1)) * rect.h];

// The torso with its picture. robe = [[radius, y], ...] from the ground up to the belly: it takes
// the place of the hips, and ends under the collar that covers its shoulders.
function torsoGeo({ robe, cloth }) {
  const own = TORSO.map(([y, r]) => [r, y]);
  const rows = robe ? [...robe, ...own.filter(([, y]) => y > 0.45 && y < 0.93)] : own;
  const low = robe ? rows[0][1] : SKIN_AREA.y1;
  const prof = [[0, low + (robe ? 0.03 : 0), 0xffffff], ...rows.map(([r, y]) => [r, y, 0xffffff]), ...(robe ? [] : [[0, 1.01, 0xffffff]])];
  const row = (y) => clamp(((1 - y) / (1 - low)) * SKIN_AREA.h, 1, SKIN_AREA.h - 1);
  return turned(prof, 20, (s, j) => [wrapX(s, cloth), row(prof[j][1])]).rotateY(Math.PI).scale(1, 1, DEPTH);
}

// A cloth lying on the front of the torso: rows = [[y, half width in radians, extra lift], ...]
// from bottom to top. Its edges turn in to the body, so it looks as thick as cloth.
function cloth(rows, lift, cols = 10) {
  const pos = [], idx = [], w = cols + 3;
  const line = [[rows[0][0], rows[0][1], (rows[0][2] || 0) - lift * 0.9], ...rows, [rows[rows.length - 1][0], rows[rows.length - 1][1], -lift * 0.9]];
  for (const [y, half, extra = 0] of line) for (let c = -1; c <= cols + 1; c++) {
    const edge = c < 0 || c > cols, a = lerp(-half, half, clamp(c / cols));
    pos.push(...chest(a, y, edge ? extra : lift + extra).toArray());
  }
  for (let r = 0; r < line.length - 1; r++) for (let c = 0; c < w - 1; c++) {
    const a = r * w + c;
    idx.push(a, a + 1, a + w + 1, a, a + w + 1, a + w);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Flat band following `points`, lying across the x axis: towels and sashes.
function ribbon(points, half, thick, steps = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const ring = [[1, 0], [0.93, 1], [-0.93, 1], [-1, 0], [-0.93, -1], [0.93, -1]], pos = [], idx = [], n = ring.length;
  for (let i = 0; i <= steps; i++) {
    const p = curve.getPoint(i / steps), t = curve.getTangent(i / steps);
    const side = new THREE.Vector3(1, 0, 0).addScaledVector(t, -t.x).normalize(), up = new THREE.Vector3().crossVectors(side, t);
    for (const [a, b] of ring) pos.push(p.x + side.x * a * half + up.x * b * thick, p.y + side.y * a * half + up.y * b * thick, p.z + side.z * a * half + up.z * b * thick);
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + ((j + 1) % n);
    idx.push(a, a + n, b, b, a + n, b + n);
  }
  for (const [o, flip] of [[0, false], [steps * n, true]]) for (let j = 1; j < n - 1; j++) idx.push(...(flip ? [o, o + j + 1, o + j] : [o, o + j, o + j + 1]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The towel over his right shoulder (the viewer's left), red stripes at both ends.
function towel(lift = 0.016) {
  const x = -0.182;
  const on = (y, side, out = 0) => [x - out, y, side * Math.sqrt(Math.max(0, (torsoR(y) + lift) ** 2 - x * x)) * DEPTH];
  const path = [on(0.52, 1, 0.012), on(0.64, 1, 0.012), on(0.76, 1), on(0.85, 1), [x, 0.945 + lift, 0], on(0.85, -1), on(0.75, -1), on(0.66, -1)];
  const at = (from, to) => { const c = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p))); return [0, 0.5, 1].map((t) => c.getPoint(lerp(from, to, t)).toArray()); };
  const g = group([part(ribbon(path, 0.06, 0.014, 11), B.towel, 'soft')]);
  for (const [a, b] of [[0.035, 0.065], [0.09, 0.105], [0.93, 0.965]]) g.add(part(ribbon(at(a, b), 0.0615, 0.0155, 2), 0xe23b2e, 'soft'));
  return g;
}

// One arm hanging along -Y from the shoulder, hand included. sleeve = [[r, y, colour], ...]
// from its open end up to the shoulder (null = bare arm).
const HANDS = [[0, -0.36, B.skin], [0.044, -0.35, B.skin], [0.067, -0.312, B.skin], [0.063, -0.265, B.skin]];
const bareArm = (sleeved) => part(lathe([...HANDS, [0.054, -0.235, B.skin], ...(sleeved ? [[0.058, -0.1, B.skin]]
  : [[0.06, -0.12, B.skin], [0.064, -0.02, B.skin], [0.05, 0.035, B.skin], [0, 0.05, B.skin]])], 9), null, 'soft');
const sleeve = (rows, at) => turned(rows, 10, at ? at(rows.length) : () => WHITE).rotateY(Math.PI);

/* ------------------------------------------------------ what he holds */

// Palm-leaf fan, held upright by its stalk.
function palmFan() {
  const rim = [];
  for (let i = 0; i <= 18; i++) { const a = -Math.PI * 0.5 + (i / 18) * TAU, k = 1 + 0.06 * Math.cos(a * 2); rim.push([Math.cos(a) * 0.15 * k, 0.2 + Math.sin(a) * 0.145]); }
  const leafC = 0xe9c877, rib = 0xc2954a;
  const g = group([part(flat(rim.slice(0, -1), 0.012), leafC, 'soft', { p: [0, 0, -0.006] })]);
  g.add(part(sweep(rim.map(([x, y]) => [x, y, 0]), { rx: 0.009, radial: 4, tubular: 18 }), rib, 'soft'));
  for (const a of [-1, -0.5, 0, 0.5, 1]) for (const z of [-0.008, 0.008]) g.add(part(sweep([[0, 0.05, z], [Math.sin(a) * 0.07, 0.05 + Math.cos(a) * 0.12, z], [Math.sin(a) * 0.135, 0.09 + Math.cos(a) * 0.22, z]], { rx: 0.004, radial: 3, tubular: 2, caps: false }), rib, 'soft'));
  g.add(part(cyl(0.012, 0.014, 0.2, 7), rib, 'soft', { p: [0, 0.0, 0] }));
  return g;
}

// Wok spatula, blade up.
function wokSpatula() {
  const blade = [[-0.05, 0], [0.05, 0], [0.066, 0.13], [0.05, 0.145], [-0.05, 0.145], [-0.066, 0.13]];
  return group([
    part(cyl(0.017, 0.015, 0.17, 8), C.wood, 'soft'),
    part(cyl(0.009, 0.009, 0.14, 6), C.steelDark, 'soft', { p: [0, 0.14, 0] }),
    part(flat(blade, 0.012), 0xdfe6ea, 'soft', { p: [0, 0.2, 0], r: [-0.12, 0, 0] }),
  ]);
}

// A cup of kopi on its saucer: thick white porcelain with a green line.
function kopiCup() {
  const W = C.ceramic, G = C.enamelGreen;
  return group([
    part(lathe([[0, 0, W], [0.05, 0, W], [0.105, 0.018, W], [0.105, 0.018, G], [0.1, 0.024, G], [0.085, 0.017, W], [0, 0.012, W]], 16), null, 'soft'),
    part(lathe([[0.034, 0.016, W], [0.058, 0.05, W], [0.064, 0.085, W], [0.064, 0.085, G], [0.066, 0.1, G], [0.066, 0.112, W], [0.058, 0.112, W], [0.056, 0.1, C.coffee], [0, 0.102, 0x7a4a26]], 16), null, 'soft'),
    part(torus(0.026, 0.008, 5, 10), W, 'soft', { p: [-0.075, 0.066, 0] }),
  ], { p: [0, 0.045, 0.02] });
}

// Gold ingot (元宝): a boat with a dome amidships.
function ingot() {
  const boat = sph(1, 12, 5).scale(0.115, 0.05, 0.062), pos = boat.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / 0.115; pos.setY(i, pos.getY(i) + 0.07 * x * x); }
  boat.computeVertexNormals();
  return group([part(boat, B.gold, 'gloss'), part(sph(1, 9, 5).scale(0.056, 0.05, 0.046), lighten(B.gold, 0.2), 'gloss', { p: [0, 0.035, 0] })], { p: [0, 0.09, 0.03], r: [0.12, 0, 0] });
}

/* ---------------------------------------------------------- outfit prints */

const everywhere = (ctx, y0, y1, color) => { ctx.fillStyle = color; ctx.fillRect(0, Y(y1), TEX, Y(y0) - Y(y1)); };

// Chequered shorts: two crossing tints and a thin light line.
function checks(ctx, x, y, w, h) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = '#4f86c9'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(22,48,110,0.55)';
  for (let i = 0; i < w; i += 21) ctx.fillRect(x + i, y, 10, h);
  for (let j = 0; j < h; j += 25) ctx.fillRect(x, y + j, w, 12);
  ctx.fillStyle = '#ffe9b8';
  for (let i = 15; i < w; i += 21) ctx.fillRect(x + i, y, 2, h);
  for (let j = 18; j < h; j += 25) ctx.fillRect(x, y + j, w, 2.4);
  ctx.restore();
}

function drawSinglet(ctx) {
  const skin = css(B.skin), white = '#f7fbff', seam = '#b9cbe0';
  ctx.fillStyle = white; ctx.fillRect(0, 0, TEX, 164);
  ctx.fillStyle = 'rgba(160,185,215,0.22)';
  for (let x = 0; x < TEX; x += 8) ctx.fillRect(x, 0, 2.4, 164); // ribbed cotton
  const cut = (shape) => { ctx.beginPath(); shape(); ctx.fillStyle = skin; ctx.fill(); ctx.strokeStyle = seam; ctx.lineWidth = 4; ctx.stroke(); };
  cut(() => { ctx.moveTo(X(-0.92), -8); ctx.bezierCurveTo(X(-0.62), Y(0.72), X(0.62), Y(0.72), X(0.92), -8); }); // neck
  for (const s of [-1, 1]) cut(() => ctx.ellipse(X(s * 1.62), Y(0.95), 27, Y(0.76) - Y(0.95), 0, 0, TAU)); // armholes
  for (const x of [0, TEX]) cut(() => ctx.ellipse(x, -4, 17, 26, 0, 0, TAU)); // back
  ctx.fillStyle = skin; ctx.fillRect(0, 0, TEX, 4);
  checks(ctx, 0, Y(0.445), TEX, 60);
  ctx.fillStyle = '#2b4f94'; ctx.fillRect(0, Y(0.455), TEX, 5);
  checks(ctx, LEG.x - 4, LEG.y - 6, LEG.w + 8, LEG.h + 12);
}

function drawApron(ctx) {
  const shirt = '#5d93d3', dark = '#3f6fae';
  ctx.fillStyle = shirt; ctx.fillRect(0, 0, TEX, 164);
  everywhere(ctx, 0.3, 0.42, '#39404f');
  ctx.fillStyle = css(B.skin); ctx.beginPath(); ctx.moveTo(X(-0.55), 0); ctx.lineTo(X(0), Y(0.86)); ctx.lineTo(X(0.55), 0); ctx.fill();
  ctx.fillStyle = dark;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(X(s * 0.62), 0); ctx.lineTo(X(s * 0.02), Y(0.85)); ctx.lineTo(X(s * 0.5), Y(0.87)); ctx.lineTo(X(s * 1.0), 0); ctx.fill(); }
}

// Batik: a ground of deep teal with coral hibiscus, lime leaves and curls, everything edged with the
// pale line the wax leaves behind.
function batikCloth(ctx, x0, y0, w, h, scale, seed) {
  const R = rng(seed), wax = '#ffeeb5';
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
  ctx.fillStyle = '#0e7f86'; ctx.fillRect(x0, y0, w, h);
  for (let i = 0; i < (w * h) / 420; i++) dot(ctx, x0 + R() * w, y0 + R() * h, 0.9 + R() * 1.1, R() < 0.5 ? '#35b3ac' : wax);
  const tint = [['#ff6b4a', '#d62f4b'], ['#ffb52e', '#f0742a'], ['#f55f9a', '#b52a78']];
  const pitchX = 56 * scale, pitchY = 50 * scale;
  let n = 0;
  for (let row = 0; row * pitchY < h + pitchY; row++) for (let c = -1; c * pitchX < w + pitchX; c++) {
    const x = x0 + (c + (row % 2) * 0.5) * pitchX + 6, y = y0 + row * pitchY + 4, a = R() * TAU, [petal, shade] = tint[(n++ + row) % 3], r = 17 * scale;
    for (let k = 0; k < 3; k++) { const b = a + (k / 3) * TAU + 0.5; leaf(ctx, x + Math.cos(b) * r * 0.6, y + Math.sin(b) * r * 0.6, r * 1.45, b, k ? '#7ccf4e' : '#2fae63', wax, 1.7 * scale); }
    stroke(ctx, curl(x + pitchX * 0.5, y + 3, 7 * scale, a, row % 2 ? 1 : -1, 1.2), 2.2 * scale, wax);
    hibiscus(ctx, x, y, r, a, { petal, shade, line: wax, stamen: '#fff3a0', lineW: 1.9 * scale });
  }
  ctx.restore();
}

function drawBatik(ctx) {
  batikCloth(ctx, 0, 0, TEX, 164, 1, 5);
  everywhere(ctx, 0.3, 0.4, '#e9d9b4');
  everywhere(ctx, 0.4, 0.425, '#ffb52e');
  // open collar and button placket
  ctx.fillStyle = '#0a5f68'; ctx.fillRect(X(0) - 5, Y(0.88), 10, Y(0.4) - Y(0.88));
  for (const y of [0.8, 0.7, 0.6, 0.5]) { dot(ctx, X(0), Y(y), 3.4, '#fff3cf'); dot(ctx, X(0), Y(y), 1, '#8a6a3a'); }
  ctx.fillStyle = css(B.skin); ctx.beginPath(); ctx.moveTo(X(-0.62), 0); ctx.lineTo(X(0), Y(0.83)); ctx.lineTo(X(0.62), 0); ctx.fill();
  batikCloth(ctx, SLEEVE.x - 4, SLEEVE.y - 6, SLEEVE.w + 8, SLEEVE.h + 12, 0.95, 9);
  ctx.fillStyle = '#ffb52e'; ctx.fillRect(SLEEVE.x - 4, SLEEVE.y - 6, SLEEVE.w + 8, 13);
}

// God-of-fortune robe: red silk with gold clouds, waves and hills along the hem.
const ROBE_LOW = 0.1;
const RY = (y) => ((1 - y) / (1 - ROBE_LOW)) * SKIN_AREA.h;
function drawFortune(ctx) {
  const red = '#dd2a1f', gold = '#ffd047', deep = '#a81713';
  ctx.fillStyle = red; ctx.fillRect(0, 0, TEX, 164);
  for (const [x, y, r] of [[X(-0.62), RY(0.62), 8], [X(0.62), RY(0.62), 8], [X(-1.5), RY(0.45), 8], [X(1.5), RY(0.45), 8], [10, RY(0.55), 7], [246, RY(0.55), 7]]) cloud(ctx, x, y, r, gold, 2.6);
  // hem: three rows of wave scales under a gold line
  for (let row = 0; row < 3; row++) for (let i = -1; i < 18; i++) {
    const x = i * 16 + (row % 2) * 8, y = RY(0.215) + row * 7;
    for (const [r, c] of [[9, '#1c5fae'], [6.4, '#ffffff'], [4.6, '#2f9bd6'], [2, '#ffffff']]) { dot(ctx, x, y + 8, r, c); }
  }
  ctx.fillStyle = gold; ctx.fillRect(0, RY(0.255), TEX, 4); ctx.fillRect(0, 154, TEX, 10);
  // front panel from the belt to the hem
  ctx.fillStyle = deep; ctx.fillRect(X(-0.3), RY(0.53), X(0.3) - X(-0.3), 160);
  ctx.strokeStyle = gold; ctx.lineWidth = 4; ctx.strokeRect(X(-0.3), RY(0.53), X(0.3) - X(-0.3), RY(0.14) - RY(0.53));
  cloud(ctx, X(0), RY(0.33), 7, gold, 2.6);
  // sleeves
  ctx.fillStyle = red; ctx.fillRect(SLEEVE.x - 4, SLEEVE.y - 6, SLEEVE.w + 8, SLEEVE.h + 12);
  ctx.fillStyle = gold; ctx.fillRect(SLEEVE.x - 4, SLEEVE.y + 12, SLEEVE.w + 8, 13);
  for (const x of [32, 88]) cloud(ctx, x, SLEEVE.y + 46, 7, gold, 2.4);
}

/* ---------------------------------------------------------------- outfits */

// 锅 (of the shop's name 一锅端) as raised strokes on the bib: polylines in a box 1 wide and 1 high.
const GUO = [
  [[0.25, 1.0], [0.18, 0.84], [0.04, 0.7]], [[0.17, 0.82], [0.42, 0.82]], [[0.1, 0.6], [0.42, 0.6]], [[0.04, 0.38], [0.42, 0.38]], [[0.24, 0.6], [0.24, 0.04], [0.43, 0.16]], // 钅
  [[0.6, 0.66], [0.6, 0.98], [0.92, 0.98], [0.92, 0.66], [0.6, 0.66]], [[0.52, 0.0], [0.52, 0.5], [1.0, 0.5], [1.0, 0.0]], [[0.76, 0.66], [0.76, 0.42], [0.63, 0.12]], [[0.77, 0.36], [0.9, 0.14]], // 呙
];
function guoOn(lift, size, y0) {
  const g = group([]);
  for (const stroke of GUO) {
    // corners stay corners: one short bar for every pair of points
    for (let i = 1; i < stroke.length; i++) {
      const path = [0, 0.5, 1].map((t) => { const x = lerp(stroke[i - 1][0], stroke[i][0], t) - 0.52, y = y0 + lerp(stroke[i - 1][1], stroke[i][1], t) * size; return chest((x * size) / torsoR(y), y, lift); });
      g.add(part(sweep(path, { rx: size * 0.05, ry: size * 0.045, radial: 4, tubular: 2 }), B.gold, 'soft'));
    }
  }
  return g;
}

// Short trouser legs or shorts, bare shin included; hem = [radius, y].
const thigh = (s, r, yLow, color, at) => turned([[r * 0.86, yLow, color], [r, yLow, color], [r * 0.97, 0.4, color]], 12, at ? at(3) : () => WHITE).rotateY(Math.PI).translate(s * LEG_X, 0, 0);
const shin = (s) => part(cyl(0.07, 0.062, 0.3, 10), B.skin, 'soft', { p: [s * LEG_X, 0.18, 0] });

const sole = (w, d, h, color) => part(cyl(1, 0.94, h, 10).scale(w, 1, d), color, 'soft', { p: [0, h / 2, 0] });
const flipFlop = () => group([
  part(sph(1, 9, 5).scale(0.074, 0.05, 0.118), B.skin, 'soft', { p: [0, 0.06, 0] }),
  sole(0.09, 0.136, 0.034, B.rubber),
  ...[-1, 1].map((s) => part(sweep([[0, 0.096, 0.085], [s * 0.045, 0.106, 0.04], [s * 0.082, 0.04, -0.03]], { rx: 0.012, radial: 4, tubular: 3, caps: false }), 0xffffff, 'soft')),
]);
const shoe = (color, under) => group([
  part(sph(1, 9, 5).scale(0.096, 0.075, 0.142), color, 'soft', { p: [0, 0.064, 0] }),
  sole(0.094, 0.138, 0.03, under),
]);

// Each outfit: draw = its print; build(f) dresses the body. f.printed collects geometry that
// wears the print; f.sleeves(rows) puts a printed sleeve on both arms; foot() makes one foot.
const OUTFITS = {
  // 白背心: singlet, chequered shorts, slippers, and a palm fan against the heat
  singlet: {
    draw: drawSinglet, foot: flipFlop, prop: palmFan, armA: { up: 0.5, fwd: -0.95 }, fan: true,
    build(f) {
      for (const s of [-1, 1]) {
        f.printed.push(thigh(s, 0.125, 0.225, 0xffffff, turnedAt(LEG)));
        f.body.add(shin(s), part(sph(0.083, 12, 8), B.skin, 'soft', { p: [s * SHOULDER_X, SHOULDER_Y, 0] }));
      }
    },
  },

  // 红围裙: red apron with a yellow 锅 over a blue shirt, sleeves rolled up, spatula in hand
  apron: {
    draw: drawApron, foot: () => shoe(0x2c3440, 0xd9d4c8), prop: wokSpatula, armA: { up: 0.5, fwd: -0.9 }, towel: 0.042,
    build(f) {
      const red = 0xe2352a, trim = B.gold, lift = 0.022;
      for (const s of [-1, 1]) f.printed.push(thigh(s, 0.112, 0.1, 0x39404f));
      const bib = [[0.2, 1.12, 0.05], [0.3, 1.18, 0.036], [0.42, 1.22, 0.004], [0.54, 1.2], [0.6, 0.98], [0.66, 0.7], [0.76, 0.64], [0.85, 0.62]];
      f.body.add(part(cloth(bib, lift, 9), red, 'soft'));
      const edge = [...bib].reverse().map(([y, a, e = 0]) => [y, a, e]);
      const rim = [...edge.map(([y, a, e]) => chest(-a, y, lift + e)), ...[...edge].reverse().map(([y, a, e]) => chest(a, y, lift + e))];
      f.body.add(part(sweep(rim, { rx: 0.011, radial: 4, tubular: 30, closed: true }), trim, 'soft'));
      for (const s of [-1, 1]) f.body.add(part(sweep([chest(s * 0.62, 0.85, lift), chest(s * 0.8, 0.92, 0.014), [s * 0.1, 1.0, -0.04]], { rx: 0.018, ry: 0.008, radial: 4, tubular: 4 }), red, 'soft'));
      f.body.add(guoOn(lift + 0.006, 0.235, 0.56));
      f.body.add(part(sweep([chest(-0.55, 0.47, lift + 0.004), chest(-0.4, 0.4, lift + 0.01), chest(0, 0.385, lift + 0.012), chest(0.4, 0.4, lift + 0.01), chest(0.55, 0.47, lift + 0.004)], { rx: 0.009, radial: 4, tubular: 7 }), trim, 'soft')); // pocket
      f.sleeves([[0.06, -0.12, 0x9cc0ea], [0.083, -0.125, 0x9cc0ea], [0.087, -0.095, 0x9cc0ea], [0.078, -0.07, 0x9cc0ea], [0.078, -0.07, 0x5d93d3], [0.08, -0.02, 0x5d93d3], [0.066, 0.045, 0x5d93d3], [0, 0.066, 0x5d93d3]]);
    },
  },

  // 峇迪衫: a loud batik shirt worn over light trousers, and a cup of kopi
  batik: {
    draw: drawBatik, cloth: true, foot: () => shoe(0x7a4427, 0x4a2816), prop: kopiCup, armA: { up: 0.42, fwd: -1.05 },
    build(f) {
      for (const s of [-1, 1]) {
        f.printed.push(thigh(s, 0.112, 0.08, 0xe9d9b4));
        // collar flaps
        f.body.add(part(cloth([[0.845, 0.1], [0.9, 0.36], [0.95, 0.5]], 0.016, 3), 0x0a5f68, 'soft', { r: [0, s * 0.62, 0] }));
      }
      const W = 0xffffff;
      f.sleeves([[0.06, -0.14, W], [0.092, -0.145, W], [0.084, -0.02, W], [0.068, 0.045, W], [0, 0.066, W]], turnedAt(SLEEVE));
    },
  },

  // 财神装: red robe, gold and jade, winged hat, an ingot in hand
  fortune: {
    draw: drawFortune, cloth: true, foot: () => shoe(B.black, 0xffffff), prop: ingot, armA: { up: 0.42, fwd: -1.05 }, hat: fortuneHat, towel: null,
    robe: [[0.3, ROBE_LOW], [0.292, 0.16], [0.276, 0.28], [0.268, 0.4]],
    build(f) {
      // cloud collar, jade belt
      const cape = lathe([[0.292, 0.8, 0x1f8f86], [0.262, 0.845, 0x1f8f86], [0.212, 0.9, 0x1f8f86], [0.212, 0.9, B.gold], [0.19, 0.925, B.gold], [0.19, 0.925, 0xc8231b], [0.1, 0.99, 0xc8231b]], 24);
      const pos = cape.attributes.position;
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.81) pos.setY(i, 0.8 - 0.028 * Math.abs(Math.cos(Math.atan2(pos.getX(i), pos.getZ(i)) * 3)));
      f.body.add(part(cape.scale(1, 1, DEPTH + 0.06), null, 'soft'));
      const hem = [];
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; hem.push([0.292 * Math.sin(a), 0.8 - 0.028 * Math.abs(Math.cos(a * 3)), 0.292 * (DEPTH + 0.06) * Math.cos(a)]); }
      f.body.add(part(sweep(hem, { rx: 0.013, radial: 3, tubular: 24, closed: true }), B.gold, 'gloss'));
      f.body.add(part(lathe([[0.27, 0.5, B.gold], [0.296, 0.503, B.gold], [0.296, 0.512, 0x1c2a2c], [0.296, 0.548, 0x1c2a2c], [0.296, 0.557, B.gold], [0.27, 0.56, B.gold]], 18).scale(1, 1, DEPTH), null, 'soft'));
      for (const a of [-0.9, -0.45, 0.45, 0.9]) f.body.add(f.pin(part(sph(1, 6, 3).scale(0.036, 0.028, 0.014), 0x46b384, 'gloss'), a, 0.53, 0.026));
      f.body.add(f.pin(part(box(0.1, 0.078, 0.022), B.gold, 'gloss'), 0, 0.53, 0.028), f.pin(part(sph(1, 7, 4).scale(0.026, 0.02, 0.012), 0xe2352a, 'gloss'), 0, 0.53, 0.042));
      const W = 0xffffff;
      f.sleeves([[0.07, -0.2, 0xffe9c0], [0.12, -0.262, 0xffe9c0], [0.128, -0.25, W], [0.1, -0.12, W], [0.084, -0.02, W], [0.068, 0.045, W], [0, 0.066, W]], turnedAt(SLEEVE));
    },
  },
};

// Black gauze hat with a gold front, a red pompon and two long wings that bob.
function fortuneHat(skull) {
  const ink = 0x2b2024, red = 0xd9261c;
  skull.add(part(skullCap({ tilt: 0.95, reach: 1.5, rings: 2 }), B.hairDark, 'soft')); // his own hair at the nape
  const hat = group([], { p: [0, 0.075, -0.015], r: [-0.3, 0, 0] });
  hat.add(part(lathe([[0.29, 0, B.gold], [0.326, 0.004, B.gold], [0.326, 0.054, B.gold], [0.314, 0.056, red], [0.31, 0.12, red], [0.24, 0.222, red], [0, 0.25, red]], 18), null, 'soft'));
  // raised back of the hat
  hat.add(part(rbox(0.36, 0.22, 0.2, 0.08, 1), ink, 'soft', { p: [0, 0.26, -0.12] }));
  // front plate shaped like a lucky cloud, with a jewel
  const plate = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, r = 0.082 * (1 + 0.16 * Math.abs(Math.cos(a * 2.5 + 0.4))); plate.push([Math.cos(a) * r * 1.15, Math.sin(a) * r]); }
  hat.add(part(flat(plate, 0.03), B.gold, 'gloss', { p: [0, 0.115, 0.285], r: [-0.3, 0, 0] }), part(sph(1, 9, 5).scale(0.036, 0.036, 0.024), red, 'gloss', { p: [0, 0.122, 0.317] }));
  for (const s of [-1, 1]) hat.add(part(sph(0.014, 6, 3), 0x46b384, 'gloss', { p: [s * 0.066, 0.118, 0.31] }));
  hat.add(part(sph(0.052, 9, 6), red, 'soft', { p: [0, 0.4, -0.1] }));
  for (const s of [-1, 1]) {
    const wing = group([], { p: [s * 0.2, 0.17, -0.17], r: [0, 0, s * 0.16] });
    wing.add(part(sph(1, 14, 3).rotateX(Math.PI / 2).scale(0.17, 0.066, 0.01), B.gold, 'soft', { p: [s * 0.24, 0, 0] }));
    wing.add(part(sph(1, 14, 3).rotateX(Math.PI / 2).scale(0.148, 0.048, 0.018), ink, 'soft', { p: [s * 0.24, 0, 0] }));
    wing.add(part(sph(1, 6, 4).scale(0.034, 0.024, 0.024), red, 'gloss', { p: [s * 0.24, 0, 0.004] }), part(cyl(0.013, 0.013, 0.2, 5, true), B.gold, 'soft', { r: [0, 0, Math.PI / 2] }));
    hat.add(wing);
  }
  skull.add(hat);
}

/* ------------------------------------------------------------- 头家: rig */

function buildBoss(id, look) {
  const mat = printed(id, 'soft', look.draw);
  const body = group([], { s: [1, NECK_Y, 1] });
  const f = {
    body, printed: [torsoGeo(look)], sleeveGeo: null,
    sleeves(rows, at) { f.sleeveGeo = () => sleeve(rows, at); },
    pin(o, a, y, lift = 0.004) {
      const slope = (torsoR(y + 0.01) - torsoR(y - 0.01)) / 0.02;
      o.position.copy(chest(a, y, lift));
      o.quaternion.copy(facing(new THREE.Vector3(Math.sin(a), -slope, Math.cos(a) / DEPTH).normalize()));
      return o;
    },
  };
  look.build(f);
  body.add(printedMesh(f.printed, mat));
  if (look.towel !== null) body.add(towel(look.towel));

  const rest = { up: look.armA.up, fwd: look.armA.fwd };
  const arm = (s) => {
    const g = group([bareArm(!!f.sleeveGeo)], { p: [s * SHOULDER_X, SHOULDER_Y, 0] });
    if (f.sleeveGeo) g.add(printedMesh([f.sleeveGeo()], mat));
    return dynamic(g, s < 0 ? 'armA' : 'armB');
  };
  const armA = arm(-1), armB = arm(1); // A = the viewer's left, holds something; B waves
  // what he holds stays upright whatever the arm does (nobody spills his kopi): see animate()
  const grip = dynamic(group([look.prop()], { p: [0, HAND_Y, 0] }), 'grip');
  armA.add(grip);

  const foot = () => group([look.foot()], { p: [0, 0, 0.11], r: [0, 0, 0] });
  const footA = group([foot()], { p: [-LEG_X, 0, -0.07], r: [0, -0.16, 0] });
  const footB = dynamic(group([foot()], { p: [LEG_X, 0, -0.07], r: [0, 0.16, 0] }), 'foot'); // taps, pivots on its heel
  body.add(footA, footB, armA, armB);

  const face = buildFace(), skull = buildSkull(look.hat);
  skull.add(face.eyes, ...Object.values(face.faces));
  const head = dynamic(group([skull], { p: [0, NECK_Y, 0] }), 'head');
  const fig = dynamic(group([body, head]), 'figure');
  return { fig, head, foot: footB, armA, armB, grip, eyes: face.eyes, faces: face.faces, rest, look };
}

/* -------------------------------------------------------------- 头家: life */

const MOODS = ['happy', 'neutral', 'impatient', 'angry'];
const POSE_KEYS = ['y', 'x', 'stretch', 'lean', 'pitch', 'headRx', 'headRy', 'headRz', 'look', 'armA', 'armB', 'swingA', 'swingB', 'foot'];
const newPose = () => Object.fromEntries(POSE_KEYS.map((key) => [key, 0]));
const WAVE_FIRST = 1.6, WAVE_EVERY = 6.5; // seconds between two waves of his own accord

// What he does in a mood at time t. rest = the angle at which his right arm holds the prop.
function idlePose(mood, t, ph, p, rest, fan) {
  for (const key of POSE_KEYS) p[key] = 0;
  const breath = Math.sin(t * 2.2 + ph);
  p.armA = rest.up; p.swingA = rest.fwd; p.armB = REST;
  if (mood === 'happy' || mood === 'neutral') {
    const k = mood === 'happy' ? 1 : 0.6;
    p.stretch = 0.014 * breath;
    p.lean = 0.025 * k * Math.sin(t * 1.1 + ph);
    p.headRz = 0.06 * k * Math.sin(t * 1.1 + ph + 0.5); p.headRy = 0.12 * Math.sin(t * 0.55 + ph);
    p.armB = REST + 0.06 * breath;
    if (fan) { p.armA += 0.16 * Math.sin(t * 6); p.swingA += 0.08 * Math.sin(t * 6 + 0.6); } else p.swingA += 0.07 * k * breath;
  } else if (mood === 'impatient') {
    const glance = clamp(1.9 * Math.sin(t * 1.15 + ph), -1, 1), tap = Math.max(0, Math.sin(t * 10 + ph));
    p.headRy = 0.4 * glance; p.look = 0.16 * glance; p.lean = -0.03 * glance; p.foot = 0.5 * tap; p.stretch = 0.006 * tap;
    p.armB = REST + 0.12;
  } else {
    const fist = Math.sin(t * 17 + ph);
    p.x = 0.01 * Math.sin(t * 43); p.lean = 0.025 * Math.sin(t * 43 + 1); p.pitch = 0.06; p.stretch = 0.012 * fist;
    p.headRy = 0.07 * Math.sin(t * 13 + ph); p.armB = 2.4 - 0.14 * fist; p.swingB = 0.45;
  }
  return p;
}

const ACTIONS = {
  // crouch, jump with the arms up, land with a squash
  cheer: {
    dur: 0.8,
    pose(p, u) {
      const up = ramp(0.04, 0.26, u) * (1 - ramp(0.82, 1, u));
      if (u < 0.18) p.stretch -= 0.15 * Math.sin((u / 0.18) * Math.PI * 0.5);
      else if (u < 0.72) { const j = (u - 0.18) / 0.54; p.y += 0.2 * 4 * j * (1 - j); p.stretch += 0.09 * Math.cos(j * Math.PI) ** 2 - 0.02; }
      else { const l = (u - 0.72) / 0.28; p.stretch -= 0.13 * Math.sin(l * Math.PI) * (1 - l); }
      p.armA = lerp(p.armA, 2.5, up); p.armB = lerp(p.armB, 2.6, up);
      p.swingA = lerp(p.swingA, 0.25, up); p.swingB = lerp(p.swingB, 0.25, up);
      p.headRx -= 0.1 * up; p.lean *= 1 - up; p.x *= 1 - up;
    },
  },
  wave: {
    dur: 1.5,
    pose(p, u, time) {
      const up = ramp(0, 0.16, u) * (1 - ramp(0.82, 1, u)), beat = Math.sin(time * 13);
      p.armB = lerp(p.armB, 2.0 + 0.3 * beat, up); p.swingB = lerp(p.swingB, 0.3, up);
      p.headRz -= 0.1 * up; p.lean -= 0.03 * up; p.stretch += 0.02 * up * beat;
    },
  },
};

// Wire the interface of a customer (setMood, update, cheer, wave, walk, height) onto him.
function animate(root, rig) {
  const { fig, head, foot, armA, armB, grip, eyes, faces, rest, look } = rig;
  const ph = 0.7, turnFoot = foot.rotation.y, eyeTilt = eyes.rotation.x;
  const pose = newPose(), from = newPose();
  let mood = 'happy', prevMood = 'happy', blend = 1, action = null, nextWave = WAVE_FIRST;

  const showFace = () => {
    const shown = action && action.id === 'cheer' ? 'joy' : mood;
    for (const id of Object.keys(faces)) faces[id].visible = id === shown;
    eyes.visible = shown !== 'joy';
  };
  const start = (id) => { action = { id, time: 0, def: ACTIONS[id] }; showFace(); };

  const ud = root.userData;
  ud.walk = false;
  ud.mood = mood;
  ud.setMood = (next) => {
    if (!MOODS.includes(next)) throw new Error('unknown mood: ' + next);
    if (next === mood) return;
    prevMood = mood; mood = next; blend = 0; ud.mood = mood;
    showFace();
  };
  ud.cheer = () => start('cheer');
  ud.wave = () => start('wave');
  ud.update = (t, dt = 1 / 60) => {
    const step = clamp(dt, 0, 0.1);
    idlePose(mood, t, ph, pose, rest, look.fan);
    if (blend < 1) {
      blend = Math.min(1, blend + step / 0.25);
      idlePose(prevMood, t, ph, from, rest, look.fan);
      const w = smooth(blend);
      for (const key of POSE_KEYS) pose[key] = lerp(from[key], pose[key], w);
    }
    if (ud.walk) {
      const s = Math.sin(t * 9 + ph);
      pose.lean += 0.1 * s; pose.y += 0.03 * Math.abs(s); pose.headRz -= 0.05 * s;
      pose.swingA += 0.2 * s; pose.swingB -= 0.5 * s; pose.foot += 0.3 * Math.max(0, s);
    }
    // he greets the street every now and then; a clock that was set back starts over
    if (nextWave - t > WAVE_EVERY) nextWave = t + WAVE_FIRST;
    if (t >= nextWave) {
      nextWave = t + WAVE_EVERY;
      if (!action && !ud.walk && (mood === 'happy' || mood === 'neutral')) start('wave');
    }
    if (action) {
      action.time += step;
      if (action.time >= action.def.dur) { action = null; showFace(); } else action.def.pose(pose, action.time / action.def.dur, action.time);
    }
    fig.position.set(pose.x, pose.y, 0);
    fig.scale.set(1 - pose.stretch * 0.5, 1 + pose.stretch, 1 - pose.stretch * 0.5);
    fig.rotation.set(pose.pitch, 0, pose.lean);
    head.rotation.set(pose.headRx, pose.headRy, pose.headRz);
    armA.rotation.set(pose.swingA, 0, -pose.armA);
    grip.quaternion.copy(armA.quaternion).invert();
    if (look.fan) grip.rotateZ(2.4 * (pose.armA - rest.up) * (action ? 0 : 1)); // the wrist does the fanning
    armB.rotation.set(pose.swingB, 0, pose.armB);
    foot.rotation.set(-pose.foot, turnFoot, 0);
    const blinkAt = (t + ph) % 3.4;
    eyes.rotation.set(eyeTilt, pose.look, 0);
    eyes.scale.y = blinkAt < 0.14 ? 0.12 + 0.88 * Math.abs(blinkAt / 0.07 - 1) : 1;
  };

  // measured in the build pose, before the idle starts stretching and swaying the figure
  root.updateMatrixWorld(true);
  ud.height = new THREE.Box3().setFromObject(head).max.y;
  showFace();
  ud.update(0, 0);
}

/**
 * The 头家 in one of his outfits: 'singlet' | 'apron' | 'batik' | 'fortune'. Stands on y = 0,
 * faces +Z, about as tall as a customer, and has a customer's userData: setMood(mood),
 * update(t, dt), cheer(), wave(), walk, height, mood. He is happy unless told otherwise
 * and waves by himself every few seconds.
 */
export function boss(outfit = 'singlet') {
  const look = OUTFITS[outfit];
  if (!look) throw new Error('looks: unknown outfit ' + outfit);
  const rig = buildBoss(outfit, look);
  const root = bake(group([rig.fig], null, 'boss-' + outfit));
  root.userData.type = 'boss';
  root.userData.outfit = outfit;
  root.userData.seed = 0; // there is only one of him
  animate(root, rig);
  return root;
}

/* ---------------------------------------------------------- collection */

/**
 * The object to photograph for the collection screens, for any id in LOOKS. The middle of
 * the picture is the origin. Square picture, camera with fov 28 at `elevation` degrees above
 * the horizon on the +Z side, looking at the origin:
 *   woks: distance 1.7, elevation 22 (the wok itself leans 32 degrees toward the camera)
 *   头家: distance 3.05, elevation 10, from the knees up, one hand raised
 * The same numbers are in userData.photo { fov, distance, elevation }. userData.update(t, dt),
 * if there is one, keeps him moving in a live picture.
 */
export function lookObject(id) {
  const shot = new THREE.Group();
  shot.name = 'look:' + id;
  if (OUTFITS[id]) {
    const man = boss(id);
    man.userData.wave();
    for (let i = 0; i < 36; i++) man.userData.update(0.4, 1 / 60); // hand up, smiling at the camera
    man.position.y = -1.08;
    shot.add(man);
    shot.userData = { photo: { fov: 28, distance: 3.05, elevation: 10 }, update: man.userData.update };
    return shot;
  }
  const pan = wokLook(id);
  pan.position.y = -0.1;
  shot.add(group([pan], { r: [32 * Math.PI / 180, 0, 0.1] }));
  shot.userData = { photo: { fov: 28, distance: 1.7, elevation: 22 } };
  return shot;
}
