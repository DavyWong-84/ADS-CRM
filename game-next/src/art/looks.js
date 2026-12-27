// Looks to collect: the four woks (镬) and the 头家, one of four people (persons.js), in one of
// four outfits.
//
// The cook looks down into the wok, so a wok's look lives on its rim, its two ears and the
// upper half of its inside wall; the middle stays calm because that is where the food is.
//
// Both kinds of model carry a printed picture (prints.js).
import {
  THREE, C, rng, lerp, clamp, TAU, part, group, bake, dynamic, paint,
  lathe, sweep, sph, cyl, rbox, box, torus, paintFn, mix, darken, lighten,
} from './kit.js';
import { D } from './dims.js';
import { wok } from './cookware.js';
import { TEX, css, printed, turned, flatPrint, printedMesh, stroke, dot, strip, hibiscus, leaf, curl, cloud } from './prints.js';
import { HAIR, NECK_SINK, SHOULDER_Y, HAND_Y, SLEEVE, SKIN_AREA, X, Y, flat, turnedAt, buildFace, buildSkull, bareArm, sleeve, thigh, shoe } from './figure.js';
import { PERSONS } from './persons.js';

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

/* ------------------------------------------- the clothes all four can wear */

const GOLDEN = 0xffc93a, BLACK = 0x2a2630;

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
  return group([part(boat, GOLDEN, 'gloss'), part(sph(1, 9, 5).scale(0.056, 0.05, 0.046), lighten(GOLDEN, 0.2), 'gloss', { p: [0, 0.035, 0] })], { p: [0, 0.09, 0.03], r: [0.12, 0, 0] });
}

const everywhere = (ctx, y0, y1, color) => { ctx.fillStyle = color; ctx.fillRect(0, Y(y1), TEX, Y(y0) - Y(y1)); };

function drawApron(ctx, p) {
  const shirt = '#5d93d3', dark = '#3f6fae';
  ctx.fillStyle = shirt; ctx.fillRect(0, 0, TEX, 164);
  everywhere(ctx, 0.3, 0.42, '#39404f');
  ctx.fillStyle = css(p.skin); ctx.beginPath(); ctx.moveTo(X(-0.55), 0); ctx.lineTo(X(0), Y(0.86)); ctx.lineTo(X(0.55), 0); ctx.fill();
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

function drawBatik(ctx, p) {
  batikCloth(ctx, 0, 0, TEX, 164, 1, 5);
  everywhere(ctx, 0.3, 0.4, '#e9d9b4');
  everywhere(ctx, 0.4, 0.425, '#ffb52e');
  if (p.kebaya) kebaya(ctx, p); else shirtFront(ctx, p);
  batikCloth(ctx, SLEEVE.x - 4, SLEEVE.y - 6, SLEEVE.w + 8, SLEEVE.h + 12, 0.95, 9);
  ctx.fillStyle = '#ffb52e'; ctx.fillRect(SLEEVE.x - 4, SLEEVE.y - 6, SLEEVE.w + 8, 13);
}

// Open collar and button placket.
function shirtFront(ctx, p) {
  ctx.fillStyle = '#0a5f68'; ctx.fillRect(X(0) - 5, Y(0.88), 10, Y(0.4) - Y(0.88));
  for (const y of [0.8, 0.7, 0.6, 0.5]) { dot(ctx, X(0), Y(y), 3.4, '#fff3cf'); dot(ctx, X(0), Y(y), 1, '#8a6a3a'); }
  ctx.fillStyle = css(p.skin); ctx.beginPath(); ctx.moveTo(X(-0.62), 0); ctx.lineTo(X(0), Y(0.83)); ctx.lineTo(X(0.62), 0); ctx.fill();
}

// The women's cut, a kebaya: scalloped lace along the neck and down the front, held by three gold brooches.
function kebaya(ctx, p) {
  const lace = '#fff3d6', edge = [[X(0.7), -4], [X(0.42), Y(0.9)], [X(0.07), Y(0.8)], [X(0.07), Y(0.4)]];
  for (const s of [-1, 1]) {
    const side = edge.map(([x, y]) => [X(0) + s * (x - X(0)), y]);
    stroke(ctx, side, 9, lace);
    for (let i = 1; i < side.length; i++) {
      const [x0, y0] = side[i - 1], [x1, y1] = side[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7));
      for (let k = 0; k < n; k++) { const x = lerp(x0, x1, k / n) + s * 5, y = lerp(y0, y1, k / n); dot(ctx, x, y, 4, lace); dot(ctx, x, y, 1.3, '#e6a93c'); }
    }
  }
  ctx.fillStyle = css(p.skin); ctx.beginPath(); ctx.moveTo(X(-0.62), -4); ctx.lineTo(X(-0.36), Y(0.905)); ctx.lineTo(X(0), Y(0.825)); ctx.lineTo(X(0.36), Y(0.905)); ctx.lineTo(X(0.62), -4); ctx.fill();
  stroke(ctx, [[X(0), Y(0.8)], [X(0), Y(0.42)]], 1.6, '#d9b98a');
  stroke(ctx, [[X(0), Y(0.76)], [X(0.05), Y(0.7)], [X(0), Y(0.64)], [X(0.05), Y(0.58)], [X(0), Y(0.52)]], 1.8, '#c9821a');
  for (const y of [0.765, 0.645, 0.525]) { for (let i = 0; i < 5; i++) dot(ctx, X(0) + Math.cos((i / 5) * TAU) * 4, Y(y) + Math.sin((i / 5) * TAU) * 4, 3.2, '#ffc93a'); dot(ctx, X(0), Y(y), 2.6, '#e2352a'); }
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

// 锅 (of the shop's name 一锅端) as raised strokes on the bib: polylines in a box 1 wide and 1 high.
const GUO = [
  [[0.25, 1.0], [0.18, 0.84], [0.04, 0.7]], [[0.17, 0.82], [0.42, 0.82]], [[0.1, 0.6], [0.42, 0.6]], [[0.04, 0.38], [0.42, 0.38]], [[0.24, 0.6], [0.24, 0.04], [0.43, 0.16]], // 钅
  [[0.6, 0.66], [0.6, 0.98], [0.92, 0.98], [0.92, 0.66], [0.6, 0.66]], [[0.52, 0.0], [0.52, 0.5], [1.0, 0.5], [1.0, 0.0]], [[0.76, 0.66], [0.76, 0.42], [0.63, 0.12]], [[0.77, 0.36], [0.9, 0.14]], // 呙
];
function guoOn(body, lift, y0) {
  const g = group([]), size = 0.235 * body.fit(0.65);
  y0 += (0.235 - size) / 2;
  for (const stroke of GUO) {
    // corners stay corners: one short bar for every pair of points
    for (let i = 1; i < stroke.length; i++) {
      const path = [0, 0.5, 1].map((t) => { const x = lerp(stroke[i - 1][0], stroke[i][0], t) - 0.52, y = y0 + lerp(stroke[i - 1][1], stroke[i][1], t) * size; return body.on((x * size) / body.R(y), y, lift); });
      g.add(part(sweep(path, { rx: size * 0.05, ry: size * 0.045, radial: 4, tubular: 2 }), GOLDEN, 'soft'));
    }
  }
  return g;
}

// Each outfit: draw(ctx, person) = its print (noSkin: the same picture for everybody); build(f) dresses
// the body f.body of person f.p: f.printed collects geometry that wears the print, f.add(...) takes the
// rest, f.sleeves(rows) puts a sleeve on both arms; foot(person) makes one foot. Sizes are 光头叔's: the
// tools of figure.js fit them to the others. Slot 'singlet' is what each one starts in: persons.js.
const OUTFITS = {
  // 红围裙: red apron with a yellow 锅 over a blue shirt, sleeves rolled up, spatula in hand
  apron: {
    draw: drawApron, foot: () => shoe(0x2c3440, 0xd9d4c8), prop: wokSpatula, armA: { up: 0.5, fwd: -0.9 }, towel: 0.042,
    build(f) {
      const { p, body } = f, chest = body.on;
      const red = 0xe2352a, trim = GOLDEN, lift = 0.022;
      for (const s of [-1, 1]) f.printed.push(thigh(p, s, 0.112, 0.1, 0x39404f));
      const bib = [[0.2, 1.12, 0.05], [0.3, 1.18, 0.036], [0.42, 1.22, 0.004], [0.54, 1.2], [0.6, 0.98], [0.66, 0.7], [0.76, 0.64], [0.85, 0.62]];
      f.add(part(body.cloth(bib, lift, 9), red, 'soft'));
      const edge = [...bib].reverse().map(([y, a, e = 0]) => [y, a, e]);
      const rim = [...edge.map(([y, a, e]) => chest(-a, y, lift + e)), ...[...edge].reverse().map(([y, a, e]) => chest(a, y, lift + e))];
      f.add(part(sweep(rim, { rx: 0.011, radial: 4, tubular: 30, closed: true }), trim, 'soft'));
      for (const s of [-1, 1]) f.add(part(sweep([chest(s * 0.62, 0.85, lift), chest(s * 0.8, 0.92, 0.014), [s * 0.1, 1.0, -0.04]], { rx: 0.018, ry: 0.008, radial: 4, tubular: 4 }), red, 'soft'));
      f.add(guoOn(body, lift + 0.006, 0.56));
      f.add(part(sweep([chest(-0.55, 0.47, lift + 0.004), chest(-0.4, 0.4, lift + 0.01), chest(0, 0.385, lift + 0.012), chest(0.4, 0.4, lift + 0.01), chest(0.55, 0.47, lift + 0.004)], { rx: 0.009, radial: 4, tubular: 7 }), trim, 'soft')); // pocket
      f.sleeves([[0.06, -0.12, 0x9cc0ea], [0.083, -0.125, 0x9cc0ea], [0.087, -0.095, 0x9cc0ea], [0.078, -0.07, 0x9cc0ea], [0.078, -0.07, 0x5d93d3], [0.08, -0.02, 0x5d93d3], [0.066, 0.045, 0x5d93d3], [0, 0.066, 0x5d93d3]]);
    },
  },

  // 峇迪衫: a loud batik shirt worn over light trousers, and a cup of kopi
  batik: {
    draw: drawBatik, cloth: true, hem: (p) => (p.kebaya ? 0.024 : 0), foot: () => shoe(0x7a4427, 0x4a2816), prop: kopiCup, armA: { up: 0.42, fwd: -1.05 },
    build({ p, body, ...f }) {
      for (const s of [-1, 1]) {
        f.printed.push(thigh(p, s, 0.112, 0.08, 0xe9d9b4));
        // collar flaps
        if (!p.kebaya) f.add(part(body.cloth([[0.845, 0.1], [0.9, 0.36], [0.95, 0.5]], 0.016, 3), 0x0a5f68, 'soft', { r: [0, s * 0.62, 0] }));
      }
      const W = 0xffffff;
      f.sleeves([[0.06, -0.14, W], [0.092, -0.145, W], [0.084, -0.02, W], [0.068, 0.045, W], [0, 0.066, W]], turnedAt(SLEEVE));
    },
  },

  // 财神装: red robe, gold and jade, winged hat, an ingot in hand
  fortune: {
    draw: drawFortune, noSkin: true, cloth: true, foot: () => shoe(BLACK, 0xffffff), prop: ingot, armA: { up: 0.42, fwd: -1.05 }, hat: fortuneHat, towel: null,
    robe: [[0.3, ROBE_LOW], [0.292, 0.16], [0.276, 0.28], [0.268, 0.4]],
    build(f) {
      const { body } = f, k = body.shoulder / 0.25, waist = body.fit(0.53), deep = body.deep + 0.06;
      // cloud collar, jade belt
      const cape = lathe([[0.292, 0.8, 0x1f8f86], [0.262, 0.845, 0x1f8f86], [0.212, 0.9, 0x1f8f86], [0.212, 0.9, GOLDEN], [0.19, 0.925, GOLDEN], [0.19, 0.925, 0xc8231b], [0.1, 0.99, 0xc8231b]].map(([r, ...at]) => [r * k, ...at]), 24);
      const pos = cape.attributes.position;
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.81) pos.setY(i, 0.8 - 0.028 * Math.abs(Math.cos(Math.atan2(pos.getX(i), pos.getZ(i)) * 3)));
      f.add(part(cape.scale(1, 1, deep), null, 'soft'));
      const hem = [];
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; hem.push([0.292 * k * Math.sin(a), 0.8 - 0.028 * Math.abs(Math.cos(a * 3)), 0.292 * k * deep * Math.cos(a)]); }
      f.add(part(sweep(hem, { rx: 0.013, radial: 3, tubular: 24, closed: true }), GOLDEN, 'gloss'));
      f.add(part(lathe([[0.27, 0.5, GOLDEN], [0.296, 0.503, GOLDEN], [0.296, 0.512, 0x1c2a2c], [0.296, 0.548, 0x1c2a2c], [0.296, 0.557, GOLDEN], [0.27, 0.56, GOLDEN]], 18).scale(waist, 1, waist * body.deep), null, 'soft'));
      for (const a of [-0.9, -0.45, 0.45, 0.9]) f.add(body.pin(part(sph(1, 6, 3).scale(0.036, 0.028, 0.014), 0x46b384, 'gloss'), a, 0.53, 0.026));
      f.add(body.pin(part(box(0.1, 0.078, 0.022), GOLDEN, 'gloss'), 0, 0.53, 0.028), body.pin(part(sph(1, 7, 4).scale(0.026, 0.02, 0.012), 0xe2352a, 'gloss'), 0, 0.53, 0.042));
      const W = 0xffffff;
      f.sleeves([[0.07, -0.2, 0xffe9c0], [0.12, -0.262, 0xffe9c0], [0.128, -0.25, W], [0.1, -0.12, W], [0.084, -0.02, W], [0.068, 0.045, W], [0, 0.066, W]], turnedAt(SLEEVE));
    },
  },
};

// Black gauze hat with a gold front, a red pompon and two long wings that bob.
function fortuneHat(skull, { head }) {
  const ink = 0x2b2024, red = 0xd9261c, k = Math.max(head.x / 0.312, head.z / 0.3); // made for a head of 0.3
  const hat = group([], { p: [0, 0.075 * k, -0.015 * k], r: [-0.3, 0, 0], s: k });
  hat.add(part(lathe([[0.29, 0, GOLDEN], [0.326, 0.004, GOLDEN], [0.326, 0.054, GOLDEN], [0.314, 0.056, red], [0.31, 0.12, red], [0.24, 0.222, red], [0, 0.25, red]], 18), null, 'soft'));
  // raised back of the hat
  hat.add(part(rbox(0.36, 0.22, 0.2, 0.08, 1), ink, 'soft', { p: [0, 0.26, -0.12] }));
  // front plate shaped like a lucky cloud, with a jewel
  const plate = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, r = 0.082 * (1 + 0.16 * Math.abs(Math.cos(a * 2.5 + 0.4))); plate.push([Math.cos(a) * r * 1.15, Math.sin(a) * r]); }
  hat.add(part(flat(plate, 0.03), GOLDEN, 'gloss', { p: [0, 0.115, 0.285], r: [-0.3, 0, 0] }), part(sph(1, 9, 5).scale(0.036, 0.036, 0.024), red, 'gloss', { p: [0, 0.122, 0.317] }));
  for (const s of [-1, 1]) hat.add(part(sph(0.014, 6, 3), 0x46b384, 'gloss', { p: [s * 0.066, 0.118, 0.31] }));
  hat.add(part(sph(0.052, 9, 6), red, 'soft', { p: [0, 0.4, -0.1] }));
  for (const s of [-1, 1]) {
    const wing = group([], { p: [s * 0.2, 0.17, -0.17], r: [0, 0, s * 0.16] });
    wing.add(part(sph(1, 14, 3).rotateX(Math.PI / 2).scale(0.17, 0.066, 0.01), GOLDEN, 'soft', { p: [s * 0.24, 0, 0] }));
    wing.add(part(sph(1, 14, 3).rotateX(Math.PI / 2).scale(0.148, 0.048, 0.018), ink, 'soft', { p: [s * 0.24, 0, 0] }));
    wing.add(part(sph(1, 6, 4).scale(0.034, 0.024, 0.024), red, 'gloss', { p: [s * 0.24, 0, 0.004] }), part(cyl(0.013, 0.013, 0.2, 5, true), GOLDEN, 'soft', { r: [0, 0, Math.PI / 2] }));
    hat.add(wing);
  }
  skull.add(hat);
}

/* ------------------------------------------------------------- 头家: rig */

function buildBoss(id, look, p) {
  const { body, head: skullOf } = p, neckY = p.tall - HAIR * skullOf.r - 2 * skullOf.y + NECK_SINK;
  const mat = printed(look.noSkin ? id : `${id}:${p.id}`, 'soft', (ctx) => look.draw(ctx, p));
  // a slim person's robe is slim at the belt and only a little narrower at the hem
  const slim = body.fit(0.45), robe = look.robe && look.robe.map(([r, y]) => [r * lerp((1 + slim) / 2, slim, clamp((y - ROBE_LOW) / 0.3)), y]);
  const figure = group([], { s: [1, neckY, 1] });
  const f = {
    p, body, printed: [body.trunk({ robe, cloth: look.cloth, hem: look.hem ? look.hem(p) : 0 })], sleeveGeo: null, onArmB: [],
    add: (...parts) => figure.add(...parts),
    sleeves(rows, at) { f.sleeveGeo = () => sleeve(p, rows, at); },
  };
  look.build(f);
  figure.add(printedMesh(f.printed, mat));
  if (look.towel !== null) figure.add(body.towel(look.towel));

  const arm = (s) => {
    const g = group([bareArm(p, !!f.sleeveGeo)], { p: [s * body.shoulder, SHOULDER_Y, 0] });
    if (f.sleeveGeo) g.add(printedMesh([f.sleeveGeo()], mat));
    return dynamic(g, s < 0 ? 'armA' : 'armB');
  };
  const armA = arm(-1), armB = arm(1); // A = the viewer's left, holds something; B waves
  if (f.onArmB.length) armB.add(...f.onArmB);
  // what the hand holds stays upright whatever the arm does (nobody spills a kopi): see animate()
  const grip = dynamic(group([look.prop()], { p: [0, HAND_Y, 0] }), 'grip');
  armA.add(grip);

  const foot = () => group([look.foot(p)], { p: [0, 0, 0.11], s: body.foot });
  const footA = group([foot()], { p: [-body.hip, 0, -0.07], r: [0, -0.16, 0] });
  const footB = dynamic(group([foot()], { p: [body.hip, 0, -0.07], r: [0, 0.16, 0] }), 'foot'); // taps, pivots on its heel
  figure.add(footA, footB, armA, armB);

  const face = buildFace(p), skull = buildSkull(p, look.hat || p.cheek ? 10 : 12);
  p.hairdo(p, skull, !!look.hat);
  if (look.hat) look.hat(skull, p);
  skull.add(face.eyes, ...Object.values(face.faces));
  const head = dynamic(group([skull], { p: [0, neckY, 0] }), 'head');
  const fig = dynamic(group([figure, head]), 'figure');
  return { fig, head, foot: footB, armA, armB, grip, tail: skull.getObjectByName('tail'), eyes: face.eyes, faces: face.faces, rest: look.armA, look };
}

/* -------------------------------------------------------------- 头家: life */

const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const ramp = (a, b, x) => smooth((x - a) / (b - a));
const MOODS = ['happy', 'neutral', 'impatient', 'angry'];
const POSE_KEYS = ['y', 'x', 'stretch', 'lean', 'pitch', 'headRx', 'headRy', 'headRz', 'look', 'armA', 'armB', 'swingA', 'swingB', 'foot'];
const newPose = () => Object.fromEntries(POSE_KEYS.map((key) => [key, 0]));
const REST = 0.36; // the free arm hangs this far out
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
  const { fig, head, foot, armA, armB, grip, tail, eyes, faces, rest, look } = rig;
  const ph = 0.7, turnFoot = foot.rotation.y, eyeTilt = eyes.rotation.x;
  const pose = newPose(), from = newPose();
  let mood = 'happy', prevMood = 'happy', blend = 1, action = null, nextWave = WAVE_FIRST;
  const lag = { side: null, y: 0 }, tailTilt = tail && tail.rotation.x; // where a ponytail still is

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
    if (tail) {
      // a ponytail comes after the head: it stays behind for a moment, then swings through
      const side = pose.headRz + pose.lean + 0.8 * pose.headRy, follow = 1 - Math.exp(-7 * step);
      if (lag.side === null) lag.side = side;
      lag.side += (side - lag.side) * follow; lag.y += (pose.y - lag.y) * follow;
      tail.rotation.set(tailTilt + clamp(3.2 * (pose.y - lag.y), -0.5, 0.35) + 0.03 * Math.sin(t * 2.2), 0, clamp(2.2 * (lag.side - side), -0.6, 0.6));
    }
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
 * The 头家: one of the four people (`who`: 'chen' | 'lin' | 'mei' | 'hui', anybody else is 光头叔) in one of
 * the outfits 'singlet' (the clothes that person starts in) | 'apron' | 'batik' | 'fortune'. Stands on
 * y = 0, faces +Z, about as tall as a customer, and has a customer's userData: setMood(mood),
 * update(t, dt), cheer(), wave(), walk, height, mood; also who and outfit. Happy unless told otherwise,
 * waving of their own accord every few seconds.
 */
export function boss(outfit = 'singlet', who = 'chen') {
  const id = Object.hasOwn(PERSONS, who) ? who : 'chen', p = { id, ...PERSONS[id] };
  const known = outfit === 'singlet' || Object.hasOwn(OUTFITS, outfit) ? outfit : 'apron', look = known === 'singlet' ? p.start : OUTFITS[known];      // the limited clothes are pictures only (assets/hero)
  const rig = buildBoss(known, look, p);
  const root = bake(group([rig.fig], null, `boss-${id}-${outfit}`));
  root.userData.type = 'boss';
  root.userData.outfit = outfit;
  root.userData.who = id;
  root.userData.seed = 0; // there is only one of each
  animate(root, rig);
  return root;
}

/* ---------------------------------------------------------- collection */

/**
 * The object to photograph for the collection screens, for any id in LOOKS; who = whom the
 * clothes are shown on. The middle of
 * the picture is the origin. Square picture, camera with fov 28 at `elevation` degrees above
 * the horizon on the +Z side, looking at the origin:
 *   woks: distance 1.7, elevation 22 (the wok itself leans 32 degrees toward the camera)
 *   头家: distance 3.05, elevation 10, from the knees up, one hand raised
 * The same numbers are in userData.photo { fov, distance, elevation }. userData.update(t, dt),
 * if there is one, keeps him moving in a live picture.
 */
export function lookObject(id, who = 'chen') {
  const shot = new THREE.Group();
  shot.name = 'look:' + id;
  if (id === 'singlet' || OUTFITS[id]) {
    const man = boss(id, who);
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
