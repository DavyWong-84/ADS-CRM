// The four people one of whom is the 头家: what each is like from head to foot, the hair, and the
// clothes and the thing in the hand they start with. The clothes they all can put on later (红围裙,
// 峇迪衫, 财神装) are in looks.js; the tools and the default face in figure.js.
//
// The silhouette does the work, because the figure is often no more than 100 px high: a round bald man with a
// moustache, one with a tall quiff and a mug of tea, a sturdy woman under a cloud of curls, a slim one in a
// rider's cap whose ponytail swings. They are the same four as in the clay pictures (assets/hero).
import { THREE, C, rng, lerp, clamp, TAU, part, group, dynamic, lathe, sweep, sph, cyl, rbox, box, torus, paintFn, darken, lighten } from './kit.js';
import { D } from './dims.js';
import { TEX, css, stroke, dot, leaf } from './prints.js';
import { SHOULDER_Y, SLEEVE, LEG, X, Y, headOf, bodyOf, strand, flat, turnedAt, thigh, shin, sole, shoe, printedCloth } from './figure.js';

const smoothstep = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
// thickness of a lock that ends round, and of one that ends in a point
const pointed = (r, root = 0.75) => (t) => r * lerp(root, 1, smoothstep(t * 2.5)) * Math.sqrt(Math.max(0, 1 - t ** 3));

const sharp = (r) => (t) => r * lerp(0.7, 1, smoothstep(t * 2.5)) * Math.max(0, 1 - t ** 2.4) ** 0.8;

/* ------------------------------------------------------ 光头叔: start clothes */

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

function drawSinglet(ctx, p) {
  const skin = css(p.skin), white = '#f7fbff', seam = '#b9cbe0';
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

const flipFlop = (p) => group([
  part(sph(1, 9, 5).scale(0.074, 0.05, 0.118), p.skin, 'soft', { p: [0, 0.06, 0] }),
  sole(0.09, 0.136, 0.034, 0x2f6f9f),
  ...[-1, 1].map((s) => part(sweep([[0, 0.096, 0.085], [s * 0.045, 0.106, 0.04], [s * 0.082, 0.04, -0.03]], { rx: 0.012, radial: 4, tubular: 3, caps: false }), 0xffffff, 'soft')),
]);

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

/* ---------------------------------------------------- 拉茶哥: start clothes */

const NAVY = 0x26305c, POLO = 0xf3b52c, SLACKS = 0x4b4247;

// Yellow shirt with an open collar and a pocket, a navy apron tied round the hips.
function drawTeaMan(ctx, p) {
  const fold = css(darken(POLO, 0.2));
  ctx.fillStyle = css(POLO); ctx.fillRect(0, 0, TEX, 164);
  ctx.fillStyle = css(p.skin); ctx.beginPath(); ctx.moveTo(X(-0.55), 0); ctx.lineTo(X(0), Y(0.83)); ctx.lineTo(X(0.55), 0); ctx.fill();
  ctx.fillStyle = fold; ctx.fillRect(X(0) - 1.5, Y(0.83), 3, Y(0.5) - Y(0.83));
  for (const y of [0.76, 0.66, 0.57]) dot(ctx, X(0), Y(y), 3.4, '#fff6dd');
  stroke(ctx, [[X(0.45), Y(0.76)], [X(0.86), Y(0.76)], [X(0.86), Y(0.67)], [X(0.655), Y(0.64)], [X(0.45), Y(0.67)], [X(0.45), Y(0.76)]], 2.4, fold); // pocket
  everywhere(ctx, 0.3, 0.52, css(NAVY));
  ctx.fillStyle = css(lighten(NAVY, 0.16)); ctx.fillRect(0, Y(0.52), TEX, 8);
}

function teaMan(f) {
  const { body, p } = f, dark = darken(NAVY, 0.15), S = darken(POLO, 0.12);
  for (const s of [-1, 1]) {
    f.printed.push(thigh(p, s, 0.112, 0.075, SLACKS));
    f.add(part(body.cloth([[0.8, 0.05], [0.86, 0.27], [0.915, 0.34], [0.965, 0.4]], 0.03, 3, s * 0.66), lighten(POLO, 0.1), 'soft')); // collar
  }
  f.printed.push(printedCloth(body, [[0.305, 0.95, 0.05], [0.36, 0.95, 0.04], [0.45, 0.96, 0.024], [0.518, 0.96, 0.01]], 0.018, 8)); // the apron hangs over the thighs
  f.sleeves([[0.06, -0.135, S], [0.088, -0.142, S], [0.092, -0.115, S], [0.092, -0.115, POLO], [0.088, -0.03, POLO], [0.07, 0.045, POLO], [0, 0.068, POLO]]);
  f.add(part(sph(0.03, 8, 5), dark, 'soft', { p: [body.hip * 2.2, 0.5, -0.02] }));
}

// A steel mug with a handle, full of milk tea with froth on it.
function mug() {
  const S = 0xc9d1d8, D = 0x98a3ad;
  return group([
    part(lathe([[0, -0.07, D], [0.068, -0.068, S], [0.072, 0.1, S], [0.078, 0.106, D], [0.07, 0.11, D], [0.068, 0.096, 0xfff0d6], [0, 0.112, 0xfff0d6]], 14), null, 'soft'),
    part(sweep([[0.07, 0.075, 0], [0.125, 0.07, 0], [0.13, -0.02, 0], [0.07, -0.03, 0]], { rx: 0.012, radial: 5, tubular: 9 }), D, 'soft'),
  ], { p: [0, 0.02, 0.02] });
}

/* ---------------------------------------------------- 大力婶: start clothes */

const ROSE = 0xd8262e, GREEN = 0x2f7a49, CREAM = 0xfff2da;

// 花布衫: white hibiscus with round petals, and small leaves, on red.
function flowery(ctx, x0, y0, w, h, seed) {
  const R = rng(seed), px = 38, py = 27;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
  ctx.fillStyle = css(ROSE); ctx.fillRect(x0, y0, w, h);
  let n = 0;
  for (let row = 0; row * py < h + py; row++) for (let c = -1; c * px < w + px; c++, n++) {
    const x = x0 + (c + (row % 2) * 0.5) * px + 4 + R() * 5, y = y0 + row * py + R() * 5, a = R() * TAU, big = n % 2 === 0, r = big ? 7.6 : 5;
    for (const b of [a, a + 2.4]) leaf(ctx, x + Math.cos(b) * r, y + Math.sin(b) * r, r * 1.5, b, '#2c7d68');
    for (let i = 0; i < 5; i++) dot(ctx, x + Math.cos(a + (i / 5) * TAU) * r * 0.8, y + Math.sin(a + (i / 5) * TAU) * r * 0.8, r * 0.62, '#fff6ea');
    dot(ctx, x, y, r * 0.48, '#ffb52e');
    
  }
  ctx.restore();
}

function drawBlouse(ctx, p) {
  flowery(ctx, 0, 0, TEX, 164, 11);
  everywhere(ctx, 0.3, 0.385, css(GREEN));
  ctx.fillStyle = css(CREAM); ctx.fillRect(0, Y(0.4), TEX, 4);
  ctx.fillStyle = css(darken(ROSE, 0.22)); ctx.fillRect(X(0) - 1.5, Y(0.86), 3, Y(0.4) - Y(0.86));
  for (const y of [0.79, 0.69, 0.59, 0.49]) { dot(ctx, X(0), Y(y), 3.6, css(CREAM)); dot(ctx, X(0), Y(y), 1, '#b98a4a'); }
  ctx.fillStyle = css(p.skin); ctx.beginPath(); ctx.moveTo(X(-0.7), 0); ctx.quadraticCurveTo(X(-0.3), Y(0.87), X(0), Y(0.865)); ctx.quadraticCurveTo(X(0.3), Y(0.87), X(0.7), 0); ctx.fill();
  flowery(ctx, SLEEVE.x - 4, SLEEVE.y - 6, SLEEVE.w + 8, SLEEVE.h + 12, 23);
}

function blouse(f) {
  const { body, p } = f, W = 0xffffff;
  for (const s of [-1, 1]) {
    f.printed.push(thigh(p, s, 0.12, 0.205, GREEN));
    f.add(shin(p, s), part(body.cloth([[0.822, 0.1], [0.832, 0.22], [0.856, 0.32], [0.895, 0.38], [0.96, 0.42]], 0.02, 6, s * 0.46), ROSE, 'soft')); // collar
  }
  f.sleeves([[0.06, -0.145, W], [0.086, -0.152, W], [0.1, -0.1, W], [0.094, -0.025, W], [0.07, 0.045, W], [0, 0.068, W]], turnedAt(SLEEVE)); // a little puffed
}

// Her market basket, hanging from the hand: spring onions, a tomato, carrots.
function basket() {
  const A = 0xd9a45c, B = 0xb27a3c, dark = 0x7c4a25, g = group([], { p: [0, -0.02, 0.01] });
  g.add(part(lathe([[0, -0.335, B], [0.09, -0.335, B], [0.108, -0.29, B], [0.108, -0.29, A], [0.123, -0.245, A], [0.123, -0.245, B], [0.133, -0.205, B], [0.133, -0.205, A], [0.146, -0.19, A], [0.146, -0.168, A], [0.128, -0.166, dark], [0, -0.19, dark]], 14).scale(1, 1, 0.76), null, 'soft'));
  g.add(part(sweep([[-0.13, -0.18, 0], [-0.105, -0.06, 0], [0, 0.012, 0], [0.105, -0.06, 0], [0.13, -0.18, 0]], { rx: 0.012, radial: 5, tubular: 10 }), B, 'soft'));
  g.add(part(sph(0.052, 9, 6), 0xe8402f, 'soft', { p: [0.06, -0.155, 0.045] }), part(sph(1, 7, 4).scale(0.022, 0.01, 0.022), 0x3f9d4b, 'soft', { p: [0.06, -0.106, 0.047] }));
  for (const [x, z, lean] of [[-0.075, 0.05, 0.5], [-0.03, 0.06, 0.2]]) g.add(part(cyl(0.022, 0.026, 0.11, 7), 0xff8f2e, 'soft', { p: [x, -0.135, z], r: [0.25, 0, lean] }));
  for (const [x, lean] of [[-0.06, -0.4], [-0.01, 0.05], [0.045, 0.45]]) g.add(part(strand([[x, -0.19, -0.03], [x + lean * 0.12, -0.08, -0.04], [x + lean * 0.42, 0.03, -0.035]], pointed(0.02), 0.012, { steps: 4, out: () => new THREE.Vector3(0, 0, 1) }), lean > 0.2 ? 0x57b04f : 0x3f9d4b, 'soft'));
  return g;
}

/* ------------------------------------------------------ 闪电姐: start clothes */

const WIND = 0x159a86, DENIM = 0x2e3552, CORAL = 0xf07a22, BAND = 0xf7f5ee;

// White zipped jacket with chevrons in orange and teal across the chest, dark trousers.
function drawRider(ctx, p) {
  ctx.fillStyle = css(BAND); ctx.fillRect(0, 0, TEX, 164);
  for (const [y, c] of [[0.8, WIND], [0.735, CORAL], [0.67, WIND]]) stroke(ctx, [[X(-1.5), Y(y + 0.04)], [X(-0.75), Y(y + 0.02)], [X(0), Y(y - 0.09)], [X(0.75), Y(y + 0.02)], [X(1.5), Y(y + 0.04)]], 9, css(c));
  ctx.fillStyle = '#b9c0c6'; ctx.fillRect(X(0) - 2, 0, 4, Y(0.42));
  for (const s of [-1, 1]) stroke(ctx, [[X(s * 0.42), Y(0.56)], [X(s * 0.72), Y(0.5)]], 6, css(WIND));
  everywhere(ctx, 0.3, 0.42, css(DENIM));
  ctx.fillStyle = css(WIND); ctx.fillRect(0, Y(0.445), TEX, 7); ctx.fillRect(0, 0, TEX, Y(0.93));
}

function rider(f) {
  const { p } = f, dark = darken(WIND, 0.2);
  for (const s of [-1, 1]) f.printed.push(thigh(p, s, 0.112, 0.085, DENIM));
  f.add(part(torus(0.092, 0.03, 6, 14).rotateX(Math.PI / 2), WIND, 'soft', { p: [0, 0.955, 0.004] }));   // stand-up collar
  f.sleeves([[0.045, -0.235, dark], [0.062, -0.245, dark], [0.07, -0.215, dark], [0.07, -0.215, WIND], [0.086, -0.12, WIND], [0.086, -0.085, WIND], [0.086, -0.085, BAND], [0.086, -0.02, BAND], [0.07, 0.045, BAND], [0, 0.068, BAND]]);
}

// Her insulated delivery bag, hanging from the hand: orange, a reflecting band, a steaming bowl on it.
function deliveryBag() {
  const dark = darken(CORAL, 0.3), g = group([], { p: [0, -0.01, 0.015] });
  g.add(part(rbox(0.25, 0.2, 0.17, 0.03, 1), CORAL, 'soft', { p: [0, -0.2, 0] }), part(rbox(0.262, 0.05, 0.182, 0.022, 1), dark, 'soft', { p: [0, -0.1, 0] }), part(box(0.256, 0.026, 0.176), BAND, 'soft', { p: [0, -0.262, 0] }));
  g.add(part(sweep([[-0.07, -0.09, 0], [-0.055, -0.01, 0], [0, 0.012, 0], [0.055, -0.01, 0], [0.07, -0.09, 0]], { rx: 0.013, ry: 0.009, radial: 4, tubular: 8 }), 0x2a2630, 'soft'));
  const bowl = [];
  for (let i = 0; i <= 6; i++) { const a = Math.PI + (Math.PI * i) / 6; bowl.push([Math.cos(a) * 0.05, Math.sin(a) * 0.046]); }
  for (const s of [-1, 1]) g.add(group([
    part(flat(bowl, 0.006), 0xffffff, 'soft'), part(box(0.124, 0.011, 0.008), 0xffffff, 'soft', { p: [0, 0.007, 0.003] }),
    ...[0, 0.022].map((x) => part(box(0.007, 0.07, 0.006), 0xffffff, 'soft', { p: [x + 0.012, 0.036, 0.003], r: [0, 0, -0.5] })), // chopsticks
  ], { p: [0, -0.186, s * 0.083], r: [0, s > 0 ? 0 : Math.PI, 0] }));
  return g;
}

/* ------------------------------------------------------------- 大力婶: glasses */

// Two rounded rectangles, flatter than the face behind them, resting on the nose; the temples go to the ears.
function glasses({ head, face }, colour) {
  const g = group([]), w = 0.078, h = 0.058, c = 0.017, u = face.eyeU, v = face.eyeV;
  const rim = [[-w, h - c], [-w + c, h], [w - c, h], [w, h - c], [w, -h + c], [w - c, -h], [-w + c, -h], [-w, -h + c]].map(([x, y]) => [x, y - 0.004, 0]);
  for (const s of [-1, 1]) {
    const at = head.at(s * u, v, 0.03), lens = group([part(sweep(rim, { rx: 0.0095, radial: 4, tubular: 20, closed: true }), colour, 'soft')], { p: at.toArray(), r: [-0.1, s * 0.2, 0] });
    lens.updateMatrix();
    const hinge = new THREE.Vector3(s * w, h * 0.45, 0).applyMatrix4(lens.matrix), nose = new THREE.Vector3(-s * w, h * 0.3, 0).applyMatrix4(lens.matrix);
    g.add(lens, part(sweep([hinge, head.at(s * 1.05, 0.14, 0.018), head.at(s * 1.42, 0.06, 0.014)], { rx: 0.0085, radial: 4, tubular: 4 }), colour, 'soft'));
    if (s > 0) g.add(part(sweep([nose, new THREE.Vector3(0, nose.y + 0.012, nose.z + 0.006), nose.clone().setX(-nose.x)], { rx: 0.009, radial: 4, tubular: 4 }), colour, 'soft'));
  }
  return g;
}

/* ------------------------------------------------------------------ people */

/**
 * Each person: tall = height to the crown of the hair, head and body = measurements (figure.js), colours,
 * face = what differs from the default face, hairdo(p, skull, hat) = everything on the head that never
 * changes (under the God of Fortune's hat only what shows below its brim), bent = mouth and cheeks follow the
 * curve of the face (光头叔's lie flat on it), kebaya = the batik shirt in
 * the women's cut, start = the clothes of slot 'singlet', in the form of an outfit of looks.js.
 */
export const PERSONS = {
  // 光头叔: ten years a street hawker; bald, grey moustache and brows, a comfortable belly
  chen: {
    tall: D.customerH - 0.02, head: headOf(), body: bodyOf(),
    skin: 0xf3b98e, hair: 0x8c8892, brow: 0x6e6a74, ears: 1.05, blush: 0.6, nose: [0.042, 0.034, 0.034],
    face: { brow: [0.021, 0.014] },
    hairdo(p, skull) {
      const { head } = p, dark = 0x85818c;
      for (const s of [-1, 1]) {
        // moustache: two thick commas with the ends turned up; laugh lines
        skull.add(part(head.line([[s * 0.015, -0.035], [s * 0.14, -0.08], [s * 0.3, -0.085], [s * 0.42, -0.005]], (t) => 0.031 * Math.sqrt(Math.sin(Math.PI * clamp(0.3 + t * 0.66))), 0.006, 5), dark, 'soft'));
        for (const dv of [0.06, -0.03]) skull.add(part(head.line([[s * 0.6, 0.16 + dv * 0.7], [s * 0.7, 0.16 + dv * 1.7]], 0.005, 0.001, 3), darken(p.skin, 0.3), 'soft'));
      }
    },
    // 白背心: singlet, chequered shorts, slippers, and a palm fan against the heat
    start: {
      draw: drawSinglet, foot: flipFlop, prop: palmFan, armA: { up: 0.5, fwd: -0.95 }, fan: true,
      build(f) {
        for (const s of [-1, 1]) {
          f.printed.push(thigh(f.p, s, 0.125, 0.225, 0xffffff, turnedAt(LEG)));
          f.add(shin(f.p, s), part(sph(0.083, 12, 8), f.p.skin, 'soft', { p: [s * f.body.shoulder, SHOULDER_Y, 0] }));
        }
      },
    },
  },

  // 拉茶哥: pulls tea at a mamak stall; a tall quiff, a black moustache, always in good spirits
  lin: {
    tall: D.customerH + 0.05, bent: true,
    head: headOf({ r: 0.294, wide: 1.02, tall: 0.97, deep: 0.99, jaw: 0.1 }),
    body: bodyOf({ torso: [[0.33, 0.17], [0.4, 0.21], [0.5, 0.22], [0.6, 0.224], [0.7, 0.224], [0.8, 0.214], [0.88, 0.188], [0.94, 0.14], [0.98, 0.092], [1.0, 0.07]], deep: 0.84, shoulder: 0.228, hip: 0.1, arm: 0.92, hand: 0.98, leg: 0.9, foot: 0.98 }),
    skin: 0xa9683f, hair: 0x262026, brow: 0x201a20, ears: 0.98, blush: 0.4, nose: [0.04, 0.034, 0.034], noseV: 0.03,
    face: { eyeU: 0.38, eyeV: 0.14, eye: [0.045, 0.061], glint: 0.024, brow: [0.02, 0.013], browUp: 0.03, mouthV: -0.27, smile: 1.0, wide: 1.1, sweat: 0.055 },
    hairdo(p, skull, hat) {
      const { head } = p, hair = p.hair, lock = (pts, w, h, steps) => skull.add(part(head.lock(pts, w, h, steps), hair, 'soft'));
      for (const s of [-1, 1]) skull.add(head.lump(hair, s * 1.36, 0.2, [0.04, 0.1, 0.026], { roll: s * -0.12, ws: 7, hs: 4 }));
      for (const s of [-1, 1]) skull.add(part(head.line([[s * 0.015, -0.045], [s * 0.15, -0.095], [s * 0.32, -0.085], [s * 0.46, 0.02]], (t) => 0.034 * Math.sqrt(Math.sin(Math.PI * clamp(0.3 + t * 0.66))), 0.007, 6), hair, 'soft')); // moustache
      skull.add(part(head.cap({ tilt: hat ? 0.95 : 0.8, reach: hat ? 1.5 : 1.56, seg: 18, pad: 0.055, soft: true }), hair, 'soft'));
      if (hat) return;
      // combed up from the brow into a quiff that rolls back over itself, the sides swept behind the ears
      const full = (r, root = 0.4) => (t) => r * lerp(root, 1, smoothstep(t * 3)) * (1 - 0.9 * smoothstep(t * 1.7 - 0.7));
      for (const s of [-1, 1]) lock([[s * 0.6, 0.72, 0.0], [s * 1.0, 0.6, 0.02], [s * 1.36, 0.36, 0.02], [s * 1.75, 0.1, 0.0]], full(0.09, 0.6), full(0.06, 0.5), 7);
      lock([[0.55, 0.72, 0.0], [0.24, 0.78, 0.05], [-0.16, 0.84, 0.06], [-0.6, 0.92, 0.04], [-1.0, 0.9, 0.01]], full(0.1, 0.7), full(0.085, 0.6), 9);
      lock([[-0.7, 0.86, 0.01], [-0.34, 1.0, 0.05], [0.16, 1.08, 0.07], [0.8, 1.1, 0.04], [1.3, 0.86, 0.01]], full(0.1, 0.7), full(0.085, 0.6), 9);
      lock([[-0.9, 1.1, 0.01], [-0.2, 1.36, 0.04], [0.9, 1.4, 0.04], [1.8, 1.0, 0.01]], full(0.12, 0.7), full(0.07, 0.6), 8);
    },
    // 黄衬衫: yellow shirt, navy waist apron, dark trousers, and a mug of pulled tea
    start: { draw: drawTeaMan, foot: () => shoe(0x6e3a24, 0x2a1d1a), prop: mug, armA: { up: 0.42, fwd: -1.05 }, towel: null, build: teaMan },
  },

  // 大力婶: at the market every morning, two full baskets on one arm; a cloud of curls, pink glasses, gold earrings
  mei: {
    tall: D.customerH - 0.035, bent: true, kebaya: true,
    head: headOf({ r: 0.297, wide: 1.04, tall: 0.95, deep: 0.99, jaw: 0.1 }),
    body: bodyOf({ torso: [[0.33, 0.21], [0.4, 0.24], [0.5, 0.238], [0.6, 0.226], [0.7, 0.222], [0.8, 0.205], [0.88, 0.176], [0.94, 0.132], [0.98, 0.09], [1.0, 0.07]], shoulder: 0.222, hip: 0.112, arm: 0.92, hand: 0.88, leg: 0.95, foot: 0.9 }),
    skin: 0xf5be95, hair: 0x4b302b, brow: 0x4b302b, ears: 0.86, blush: 0.78, nose: [0.026, 0.021, 0.024], noseV: 0.03,
    face: { eyeU: 0.38, eyeV: 0.13, eye: [0.042, 0.057], glint: 0.023, lashes: true, brow: [0.0145, 0.009], browSpan: [0.23, 0.55], lips: 0xe2545f, smile: 0.86, sweat: 0.065, mouthV: -0.25 },
    hairdo(p, skull, hat) {
      const { head } = p, hair = p.hair, lock = (pts, w, h, steps) => skull.add(part(head.lock(pts, w, h, steps), hair, 'soft'));
      for (const s of [-1, 1]) skull.add(part(sph(0.034, 8, 6), 0xffc93a, 'soft', { p: [s * head.x * 1.04, -0.15, 0.05] })); // earrings
      skull.add(part(head.cap({ tilt: hat ? 0.95 : 0.72, reach: hat ? 1.52 : 1.62, seg: 18, pad: 0.06, rings: hat ? 3 : 4, soft: true }), hair, 'soft'));
      skull.add(glasses(p, 0xf2557f));
      // round curls in rings from the crown down to the nape, none over the face
      const R = rng(8);
      for (const [v, n, w, lift] of [[1.45, 1, 0.12, 0.07], [1.02, 6, 0.115, 0.06], [0.58, 9, 0.11, 0.05], [0.12, 10, 0.105, 0.04], [-0.32, 9, 0.1, 0.03]]) {
        if (hat && v > 0.2) continue;
        for (let i = 0; i < n; i++) {
          const u = ((i + 0.5) / n) * TAU - Math.PI + (R() - 0.5) * 0.1, k = w * (0.92 + R() * 0.16);
          if (Math.abs(u) < (v > 0.9 ? 0 : v > 0.5 ? 0.42 : v > 0 ? 1.05 : 1.2)) continue;
          skull.add(head.lump(hair, u, v, [k, k, k], { lift, ws: 9, hs: 6 }));
        }
      }
      if (!hat) for (const u of [-0.52, -0.18, 0.18, 0.52]) skull.add(head.lump(hair, u, 0.78, [0.08, 0.075, 0.075], { lift: 0.03, ws: 8, hs: 6 }));
    },
    // 花布衫: a flowery blouse over 3/4 trousers, cloth shoes, and the market basket
    start: { draw: drawBlouse, cloth: true, hem: () => 0.022, foot: () => shoe(0xd8262e, 0xb81f27), prop: basket, armA: { up: 0.62, fwd: -0.5 }, towel: null, build: blouse },
  },

  // 闪电姐: saved up delivering food on a motorbike; a teal cap with a bolt on it, a high ponytail, a wide grin
  hui: {
    tall: D.customerH - 0.02,
    head: headOf({ r: 0.292, wide: 1.0, tall: 0.96, deep: 0.99, jaw: 0.16 }),
    body: bodyOf({ torso: [[0.33, 0.14], [0.38, 0.186], [0.5, 0.186], [0.6, 0.18], [0.7, 0.187], [0.8, 0.183], [0.88, 0.162], [0.94, 0.124], [0.98, 0.086], [1.0, 0.066]], deep: 0.8, shoulder: 0.2, hip: 0.096, arm: 0.8, hand: 0.84, leg: 0.84, foot: 0.92 }),
    bent: true, kebaya: true, skin: 0xe3a878, hair: 0x33262a, brow: 0x33211f, ears: 0.84, blush: 0.5, nose: [0.024, 0.02, 0.024], noseV: 0.02,
    face: { eyeU: 0.38, eyeV: 0.12, eye: [0.047, 0.064], glint: 0.026, lashes: true, brow: [0.015, 0.0095], browSpan: [0.22, 0.56], browUp: -0.015, sweat: 0.055, lips: 0xb84d3f, smile: 0.98, wide: 1.14, mouthV: -0.265 },
    hairdo(p, skull, hat) {
      const { head } = p, hair = p.hair, lock = (pts, w, h, steps) => skull.add(part(head.lock(pts, w, h, steps), hair, 'soft'));
      skull.add(part(head.cap({ tilt: hat ? 0.95 : 0.76, reach: hat ? 1.52 : 1.62, seg: 18, pad: 0.055, rings: hat ? 3 : 4, soft: true }), hair, 'soft'));
      // fringe: pointed locks swept to one side, from under the cap; the hat takes the middle ones up
      const top = 0.72;
      for (const [u0, u1, v1, w, middle] of [[0.66, 0.98, 0.34, 0.056], [0.4, 0.62, 0.47, 0.06], [0.12, 0.26, 0.54, 0.06, true], [-0.1, -0.12, 0.56, 0.062, true], [-0.3, -0.52, 0.5, 0.066], [-0.5, -0.92, 0.34, 0.066]])
        if (!hat || !middle) lock([[u0 * 0.6, top, 0.0], [lerp(u0, u1, 0.3), lerp(top, v1, 0.4), 0.004], [lerp(u0, u1, 0.7), lerp(top, v1, 0.75), 0.02], [u1, v1, 0.01]], sharp(w), sharp(0.036), 4);
      for (const s of [-1, 1]) lock([[s * 0.98, 0.5, 0.0], [s * 1.18, 0.36, 0.012], [s * 1.2, 0.0, 0.008], [s * 1.08, -0.34, 0.004]], sharp(0.046), sharp(0.03), 5);
      // the ponytail hangs on a joint of its own at the band that holds it; the rig lets it swing. To her right,
      // clear of the hand that waves
      const tail = dynamic(head.stick(group([]), hat ? Math.PI : -2.45, hat ? -0.02 : 1.2, 0.02), 'tail');
      tail.rotation.set(0, 0, 0);
      const path = hat ? [[0, 0, 0.02], [0.01, -0.02, -0.07], [0.03, -0.14, -0.13], [0.05, -0.28, -0.12], [0.05, -0.4, -0.07]]
        : [[0.01, -0.03, 0.02], [-0.06, 0.085, -0.03], [-0.19, 0.135, -0.07], [-0.315, 0.06, -0.1], [-0.385, -0.1, -0.1], [-0.39, -0.27, -0.07], [-0.45, -0.37, -0.04]];
      const bush = (t) => (hat ? 0.076 : 0.106) * (0.42 + 0.58 * smoothstep(t * 2.4)) * Math.sqrt(Math.max(0.01, 1 - t ** 4));
      tail.add(part(sweep(path, { rx: (t) => bush(t), ry: (t) => bush(t) * 0.82, radial: 7, tubular: 12 }), hair, 'soft'));
      tail.add(part(torus(0.05, 0.022, 5, 10), CORAL, 'soft', { p: hat ? [0, -0.005, -0.03] : [-0.004, 0.03, -0.008], r: hat ? [0.1, 0, 0] : [Math.PI / 2 - 0.5, 0.45, 0] }));
      skull.add(tail);
      if (hat) return;
      // the cap: a dome down to the brow, its peak to the front, a yellow bolt
      skull.add(part(head.cap({ tilt: 0.42, reach: 1.42, seg: 20, pad: 0.17, rings: 5, soft: true }).scale(1, 1.2, 1), WIND, 'soft'));
      const root = [], rim = [];
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10 - 0.5) * 2.2, q = head.at(a, 0.6, 0.03), far = 0.02 + 0.13 * Math.max(0, Math.cos(a * 1.36)) ** 0.7, l = Math.hypot(q.x, q.z);
        root.push(q); rim.push(new THREE.Vector3(q.x * (1 + far / l), q.y - 0.02 - far * 0.12, q.z * (1 + far / l)));
      }
      const peak = new THREE.BufferGeometry(), at = [], idx = [];
      for (const dy of [0, 0.022]) for (const row of [root, rim]) for (const q of row) at.push(q.x, q.y + dy, q.z);
      const quad = (a, b, c, d) => idx.push(a, b, c, b, d, c);
      for (let i = 0; i < 10; i++) { quad(22 + i, 33 + i, 23 + i, 34 + i); quad(1 + i, 12 + i, i, 11 + i); quad(11 + i, 12 + i, 33 + i, 34 + i); }
      peak.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); peak.setIndex(idx); peak.computeVertexNormals();
      skull.add(part(peak, darken(WIND, 0.1), 'soft'));
      const bolt = flat([[0.02, 0.06], [-0.032, -0.006], [-0.004, -0.006], [-0.02, -0.06], [0.032, 0.012], [0.004, 0.012]], 0.014);
      skull.add(head.stick(part(bolt, 0xffd42e, 'soft'), 0, 0.86, 0.1));
    },
    // 骑手外套: white zipped jacket, dark trousers, sneakers, and the bag of the last delivery
    start: { draw: drawRider, foot: () => shoe(0xfafcff, CORAL), prop: deliveryBag, armA: { up: 0.6, fwd: -0.5 }, towel: null, build: rider },
  },
};
