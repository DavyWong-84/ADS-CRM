// The four people one of whom is the 头家: what each is like from head to foot, the hair, and the
// clothes and the thing in the hand they start with. The clothes they all can put on later (红围裙,
// 峇迪衫, 财神装) are in looks.js; the tools and the default face in figure.js.
//
// The silhouette does the work, because the figure is often no more than 100 px high: a round man with a
// moustache, a narrow one with glasses and a parting, a sturdy woman with a bun, a slim one whose
// ponytail swings.
import { THREE, C, rng, lerp, clamp, TAU, part, group, dynamic, lathe, sweep, sph, cyl, rbox, box, torus, paintFn, darken, lighten } from './kit.js';
import { D } from './dims.js';
import { TEX, css, stroke, dot, leaf } from './prints.js';
import { SHOULDER_Y, SLEEVE, LEG, X, Y, headOf, bodyOf, strand, flat, turnedAt, thigh, shin, sole, shoe, printedCloth } from './figure.js';

const smoothstep = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
// thickness of a lock that ends round, and of one that ends in a point
const pointed = (r, root = 0.75) => (t) => r * lerp(root, 1, smoothstep(t * 2.5)) * Math.sqrt(Math.max(0, 1 - t ** 3));

const sharp = (r) => (t) => r * lerp(0.7, 1, smoothstep(t * 2.5)) * Math.max(0, 1 - t ** 2.4) ** 0.8;

/* ------------------------------------------------------ 陈叔: start clothes */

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

/* ---------------------------------------------------- 林经理: start clothes */

const NAVY = 0x323a55, TIE = 0xd0353f;

// White shirt with a pale stripe, half of it out of the trousers; the tie that lies on it is painted here too.
function drawOffice(ctx, p) {
  ctx.fillStyle = '#f7f9fd'; ctx.fillRect(0, 0, TEX, 164);
  ctx.fillStyle = 'rgba(110,145,205,0.26)';
  for (let x = 3; x < TEX; x += 9) ctx.fillRect(x, 0, 2, 164);
  ctx.fillStyle = css(p.skin); ctx.beginPath(); ctx.moveTo(X(-0.6), 0); ctx.lineTo(X(0), Y(0.82)); ctx.lineTo(X(0.6), 0); ctx.fill();
  const fold = '#c3cfe3', hem = Y(0.455);
  stroke(ctx, [[X(0.5), Y(0.79)], [X(0.92), Y(0.79)], [X(0.92), Y(0.69)], [X(0.71), Y(0.67)], [X(0.5), Y(0.69)], [X(0.5), Y(0.79)]], 2.2, fold); // pocket
  for (const a of [-1.1, -0.5, 0.42, 1.05]) stroke(ctx, [[X(a), hem], [X(a * 0.94), hem - 13]], 2, fold);
  everywhere(ctx, 0.3, 0.455, css(NAVY));
  ctx.fillStyle = '#6b3f26'; ctx.fillRect(0, hem, TEX, 9);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(X(0) - 7, hem - 1.5, 14, 12); ctx.fillStyle = '#6b3f26'; ctx.fillRect(X(0) - 3.5, hem + 2, 7, 5);
  // the shirt tail that came out
  ctx.beginPath(); ctx.moveTo(X(0.24), hem - 2); ctx.quadraticCurveTo(X(0.4), Y(0.385), X(0.8), Y(0.385)); ctx.quadraticCurveTo(X(1.4), Y(0.39), X(1.95), hem - 2); ctx.closePath();
  ctx.fillStyle = '#f7f9fd'; ctx.fill(); stroke(ctx, [[X(0.24), hem], [X(0.4), Y(0.41)], [X(0.62), Y(0.39)], [X(0.95), Y(0.388)], [X(1.4), Y(0.405)], [X(1.95), hem]], 2.2, fold);
  for (const s of [-1, 1]) stroke(ctx, [[X(s * 0.46), Y(0.895)], [X(s * 0.3), Y(0.852)], [X(0), Y(0.785)]], 10, css(darken(TIE, 0.12))); // the loose loop of the tie
  // the tie itself, striped, with room around it
  ctx.save(); ctx.beginPath(); ctx.rect(X(-0.3), Y(0.785), X(0.34) - X(-0.3), Y(0.475) - Y(0.785)); ctx.clip();
  ctx.fillStyle = css(TIE); ctx.fillRect(X(-0.3), 0, 60, 164);
  for (let y = -20; y < 164; y += 17) stroke(ctx, [[X(-0.34), y + 22], [X(0.36), y]], 4.2, '#ffd98a');
  ctx.restore();
}

function officeShirt(f) {
  const { body, p } = f;
  for (const s of [-1, 1]) {
    f.printed.push(thigh(p, s, 0.112, 0.075, NAVY));
    f.add(part(body.cloth([[0.8, 0.05], [0.86, 0.27], [0.915, 0.34], [0.965, 0.4]], 0.03, 3, s * 0.66), 0xeef2fb, 'soft')); // collar
  }
  // the tie hangs open: its loop is painted on the shirt, the knot is a hand too low, the blade askew
  f.add(part(body.cloth([[0.755, 0.105], [0.78, 0.15], [0.83, 0.2]], 0.034, 2), darken(TIE, 0.06), 'soft'));
  f.printed.push(printedCloth(body, [[0.48, 0.015, 0.012], [0.525, 0.165, 0.01], [0.64, 0.15, 0.002], [0.79, 0.085]], 0.016, 2, (y) => (0.8 - y) * 0.3));
  const W = 0xf6f8fd, S = 0xd3dcec; // sleeves rolled up over the elbow
  f.sleeves([[0.05, -0.155, S], [0.074, -0.165, S], [0.08, -0.155, W], [0.08, -0.105, W], [0.072, -0.1, S], [0.077, -0.03, W], [0.072, 0.02, W], [0.05, 0.053, W], [0, 0.068, W]]);
  f.onArmB.push(part(cyl(0.05, 0.05, 0.028, 9, true), 0x3a2f35, 'soft', { p: [0, -0.24, 0] }), part(cyl(0.025, 0.025, 0.012, 9), 0xe8edf2, 'soft', { p: [0.05, -0.24, 0], r: [0, 0, Math.PI / 2] })); // his good watch
}

// The manager's thermos cup: steel, a blue sleeve, its lid.
function thermos() {
  const S = 0xd5dde4, B = 0x2f6fb4, L = 0x27405f;
  return group([part(lathe([[0, -0.075, S], [0.043, -0.072, S], [0.046, -0.05, S], [0.046, -0.05, B], [0.048, 0.115, B], [0.048, 0.115, S], [0.046, 0.13, S], [0.046, 0.13, L], [0.05, 0.136, L], [0.05, 0.185, L], [0.04, 0.198, L], [0, 0.2, L]], 14), null, 'soft')], { p: [0, 0.035, 0.03] });
}

/* ---------------------------------------------------- 美玲姐: start clothes */

const ROSE = 0xe4576f, INDIGO = 0x3d4a80, CREAM = 0xfff2da;

// 花布衫: cream and pink blossoms with round petals, and small leaves, on rose.
function flowery(ctx, x0, y0, w, h, seed) {
  const R = rng(seed), px = 38, py = 27;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
  ctx.fillStyle = css(ROSE); ctx.fillRect(x0, y0, w, h);
  let n = 0;
  for (let row = 0; row * py < h + py; row++) for (let c = -1; c * px < w + px; c++, n++) {
    const x = x0 + (c + (row % 2) * 0.5) * px + 4 + R() * 5, y = y0 + row * py + R() * 5, a = R() * TAU, big = n % 2 === 0, r = big ? 7.6 : 5;
    for (const b of [a, a + 2.4]) leaf(ctx, x + Math.cos(b) * r, y + Math.sin(b) * r, r * 1.5, b, '#2c7d68');
    for (let i = 0; i < 5; i++) dot(ctx, x + Math.cos(a + (i / 5) * TAU) * r * 0.8, y + Math.sin(a + (i / 5) * TAU) * r * 0.8, r * 0.62, big ? '#fff2da' : '#ffb9c0');
    dot(ctx, x, y, r * 0.48, big ? '#ffb52e' : '#fff2da');
    dot(ctx, x + px * 0.5, y + 1, 1.8, '#ffd3d3');
  }
  ctx.restore();
}

function drawBlouse(ctx, p) {
  flowery(ctx, 0, 0, TEX, 164, 11);
  everywhere(ctx, 0.3, 0.385, css(INDIGO));
  ctx.fillStyle = css(CREAM); ctx.fillRect(0, Y(0.4), TEX, 4);
  ctx.fillStyle = css(darken(ROSE, 0.22)); ctx.fillRect(X(0) - 1.5, Y(0.86), 3, Y(0.4) - Y(0.86));
  for (const y of [0.79, 0.69, 0.59, 0.49]) { dot(ctx, X(0), Y(y), 3.6, css(CREAM)); dot(ctx, X(0), Y(y), 1, '#b98a4a'); }
  ctx.fillStyle = css(p.skin); ctx.beginPath(); ctx.moveTo(X(-0.7), 0); ctx.quadraticCurveTo(X(-0.3), Y(0.87), X(0), Y(0.865)); ctx.quadraticCurveTo(X(0.3), Y(0.87), X(0.7), 0); ctx.fill();
  flowery(ctx, SLEEVE.x - 4, SLEEVE.y - 6, SLEEVE.w + 8, SLEEVE.h + 12, 23);
  ctx.fillStyle = css(CREAM); ctx.fillRect(SLEEVE.x - 4, SLEEVE.y - 6, SLEEVE.w + 8, 22);
}

function blouse(f) {
  const { body, p } = f, W = 0xffffff;
  for (const s of [-1, 1]) {
    f.printed.push(thigh(p, s, 0.12, 0.205, INDIGO));
    f.add(shin(p, s), part(body.cloth([[0.822, 0.1], [0.832, 0.22], [0.856, 0.32], [0.895, 0.38], [0.96, 0.42]], 0.02, 6, s * 0.46), CREAM, 'soft')); // round collar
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

/* ------------------------------------------------------ 小慧: start clothes */

const SUN = 0xffcf2e, WIND = 0x16b3a4, DENIM = 0x3f6bb0, CORAL = 0xff6a3d, BAND = 0xf4f8f6;

// Yellow T-shirt with a lightning bolt over jeans; the open windbreaker is a cloth of its own.
function drawSports(ctx, p) {
  ctx.fillStyle = css(SUN); ctx.fillRect(0, 0, TEX, 164);
  const bolt = [[0.1, 0.8], [-0.24, 0.655], [-0.03, 0.655], [-0.12, 0.53], [0.25, 0.69], [0.04, 0.69], [0.1, 0.8]].map(([a, y]) => [X(a), Y(y)]);
  ctx.beginPath(); bolt.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  ctx.fillStyle = css(CORAL); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  everywhere(ctx, 0.3, 0.42, css(DENIM));
  ctx.fillStyle = css(darken(DENIM, 0.25)); ctx.fillRect(0, Y(0.42), TEX, 3);
  ctx.strokeStyle = css(darken(SUN, 0.16)); ctx.lineWidth = 6;
  ctx.fillStyle = css(p.skin); ctx.beginPath(); ctx.ellipse(X(0), -3, X(0.66) - X(0), Y(0.885) + 3, 0, 0, TAU); ctx.fill(); ctx.stroke();
}

function windbreaker(f) {
  const { body, p } = f, dark = darken(WIND, 0.24), wide = (y) => Math.PI - lerp(0.62, 0.42, clamp((y - 0.4) / 0.5));
  for (const s of [-1, 1]) {
    f.printed.push(thigh(p, s, 0.112, 0.105, DENIM));
    f.add(part(lathe([[0.1, 0.125], [0.119, 0.125], [0.121, 0.085], [0.1, 0.085]].map(([r, y]) => [r * body.leg, y]).reverse(), 12), lighten(DENIM, 0.42), 'soft', { p: [s * body.hip, 0, 0] })); // turned-up hems
  }
  // [height, lift, colour] from the hem to the stand-up collar, a reflecting band round the chest
  const rows = [[0.375, 0.022, dark], [0.41, 0.026, dark], [0.41, 0.026, WIND], [0.6, 0.006, WIND], [0.6, 0.006, BAND], [0.655, 0.004, BAND], [0.655, 0.004, WIND], [0.8, 0, WIND], [0.92, 0.004, WIND], [0.985, 0.04, WIND]];
  const lift = 0.02, cols = 12, jacket = body.cloth(rows.map(([y, extra]) => [y, wide(y), extra]), lift, cols, Math.PI), perRow = cols + 3;
  const colour = [rows[0][2], ...rows.map((r) => r[2]), WIND];
  f.add(part(paintFn(jacket, (x, y, z, i) => colour[Math.floor(i / perRow)]), null, 'soft'));
  for (const s of [-1, 1]) f.add(part(sweep(rows.filter((_, i) => ![2, 4, 6].includes(i)).map(([y, extra]) => body.on(s * (Math.PI - wide(y)), y, lift * 0.7 + extra)), { rx: 0.011, radial: 4, tubular: 8 }), dark, 'soft')); // the zip
  f.sleeves([[0.045, -0.235, dark], [0.062, -0.245, dark], [0.068, -0.215, dark], [0.068, -0.215, WIND], [0.084, -0.12, WIND], [0.084, -0.12, BAND], [0.086, -0.08, BAND], [0.086, -0.08, WIND], [0.086, -0.02, WIND], [0.07, 0.045, WIND], [0, 0.068, WIND]]);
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

/* ------------------------------------------------------------- 林经理: glasses */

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
 * curve of the face (陈叔's lie flat on it), kebaya = the batik shirt in
 * the women's cut, start = the clothes of slot 'singlet', in the form of an outfit of looks.js.
 */
export const PERSONS = {
  // 陈叔: ten years a street hawker; grey crew cut, moustache, a comfortable belly
  chen: {
    tall: D.customerH - 0.02, head: headOf(), body: bodyOf(),
    skin: 0xefb78c, hair: 0xa9a8ae, brow: 0x5d5a62, ears: 1, blush: 0.6, nose: [0.042, 0.034, 0.034],
    face: {},
    hairdo(p, skull, hat) {
      const { head } = p, dark = 0x77757d;
      for (const s of [-1, 1]) {
        // moustache: two thick commas with the ends turned up; laugh lines; sideburns
        skull.add(part(head.line([[s * 0.015, -0.035], [s * 0.14, -0.08], [s * 0.3, -0.085], [s * 0.42, -0.005]], (t) => 0.031 * Math.sqrt(Math.sin(Math.PI * clamp(0.3 + t * 0.66))), 0.006, 5), dark, 'soft'));
        for (const dv of [0.06, -0.03]) skull.add(part(head.line([[s * 0.6, 0.16 + dv * 0.7], [s * 0.7, 0.16 + dv * 1.7]], 0.005, 0.001, 3), darken(p.skin, 0.3), 'soft'));
        skull.add(head.lump(dark, s * 1.4, 0.16, [0.05, 0.085, 0.03], { roll: s * -0.15, ws: 7, hs: 4 }));
      }
      if (hat) { skull.add(part(head.cap({ tilt: 0.95, reach: 1.5, rings: 2 }), dark, 'soft')); return; }
      // dark at the back and sides, a silver brush cut on top
      skull.add(part(head.cap({ tilt: 0.86, reach: 1.56, seg: 18 }), dark, 'soft'));
      skull.add(part(head.cap({ tilt: 0.3, reach: 1.0, pad: 0.12, seg: 24, rings: 3, jag: 0.24 }), p.hair, 'soft'));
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

  // 林经理: his company went bankrupt; glasses, a parting that no longer holds, a crooked smile
  lin: {
    tall: D.customerH + 0.025, bent: true,
    head: headOf({ r: 0.288, wide: 0.98, tall: 1.0, deep: 0.99, jaw: 0.08 }),
    body: bodyOf({ torso: [[0.33, 0.135], [0.38, 0.182], [0.5, 0.2], [0.6, 0.206], [0.7, 0.212], [0.8, 0.205], [0.88, 0.182], [0.94, 0.138], [0.98, 0.092], [1.0, 0.07]], deep: 0.78, shoulder: 0.222, hip: 0.094, arm: 0.86, hand: 0.94, leg: 0.84, foot: 0.96 }),
    skin: 0xf9d0a8, hair: 0x25222b, brow: 0x25222b, ears: 0.92, blush: 0.34, nose: [0.029, 0.033, 0.034], noseV: 0.03,
    face: { eyeU: 0.37, eyeV: 0.14, eye: [0.038, 0.05], glint: 0.02, brow: [0.016, 0.012], browUp: 0.05, raise: 0.05, crooked: 0.17, mouthV: -0.28, smile: 0.92, sweat: 0.055 },
    hairdo(p, skull, hat) {
      const { head } = p, hair = p.hair, lock = (pts, w, h, steps) => skull.add(part(head.lock(pts, w, h, steps), hair, 'soft'));
      skull.add(glasses(p, 0x343a4c));
      for (const s of [-1, 1]) skull.add(head.lump(hair, s * 1.36, 0.2, [0.04, 0.1, 0.026], { roll: s * -0.12, ws: 7, hs: 4 }));
      // the strand that came loose
      lock(hat ? [[0.2, 0.7, 0.03], [0.1, 0.6, 0.034], [0.09, 0.5, 0.026], [0.18, 0.4, 0.02]] : [[0.5, 1.1, 0.012], [0.3, 0.92, 0.075], [0.13, 0.68, 0.066], [0.2, 0.46, 0.028]], pointed(0.02), pointed(0.014), 6);
      skull.add(part(head.cap({ tilt: hat ? 0.95 : 0.8, reach: hat ? 1.5 : 1.56, seg: 18, pad: 0.055, soft: true }), hair, 'soft'));
      if (hat) return;
      // combed over from a parting on his left: three broad locks one way, one the other
      const full = (r, root = 0.4) => (t) => r * lerp(root, 1, smoothstep(t * 3)) * (1 - 0.96 * smoothstep(t * 1.7 - 0.7));
      lock([[0.54, 0.8, 0.0], [0.15, 0.9, 0.028], [-0.42, 0.82, 0.026], [-0.95, 0.58, 0.01], [-1.3, 0.26, 0.0]], full(0.085), full(0.068), 8);
      lock([[0.64, 1.02, 0.004], [0.0, 1.16, 0.014], [-0.8, 0.98, 0.012], [-1.3, 0.62, 0.006], [-1.52, 0.26, 0.0]], full(0.105), full(0.06, 0.2), 8);
      lock([[0.9, 1.18, 0.0], [-0.4, 1.48, 0.004], [-1.6, 1.12, 0.004], [-1.85, 0.55, 0.0]], full(0.125, 0.12), full(0.046, 0.05), 7);
      lock([[0.58, 0.82, 0.0], [0.86, 0.66, 0.012], [1.16, 0.4, 0.006], [1.36, 0.12, 0.0]], full(0.075), full(0.045), 6);
    },
    // 白衬衫: white shirt, sleeves rolled up, the tie loosened, his good trousers, and a thermos cup
    start: { draw: drawOffice, foot: () => shoe(0x4a2f24, 0x2a1d1a), prop: thermos, armA: { up: 0.42, fwd: -1.05 }, towel: null, build: officeShirt },
  },

  // 美玲姐: gave up her job for a stall of her own, a mother; a bun, small earrings, rosy cheeks
  mei: {
    tall: D.customerH - 0.035, bent: true, kebaya: true,
    head: headOf({ r: 0.297, wide: 1.04, tall: 0.95, deep: 0.99, jaw: 0.1 }),
    body: bodyOf({ torso: [[0.33, 0.21], [0.4, 0.24], [0.5, 0.238], [0.6, 0.226], [0.7, 0.222], [0.8, 0.205], [0.88, 0.176], [0.94, 0.132], [0.98, 0.09], [1.0, 0.07]], shoulder: 0.222, hip: 0.112, arm: 0.92, hand: 0.88, leg: 0.95, foot: 0.9 }),
    skin: 0xf4c096, hair: 0x54301f, brow: 0x54301f, ears: 0.86, blush: 0.78, nose: [0.026, 0.021, 0.024], noseV: 0.03,
    face: { eyeU: 0.38, eyeV: 0.13, eye: [0.042, 0.057], glint: 0.023, lashes: true, brow: [0.0145, 0.009], browSpan: [0.23, 0.55], lips: 0xe2545f, smile: 0.86, sweat: 0.065, mouthV: -0.25 },
    hairdo(p, skull, hat) {
      const { head } = p, hair = p.hair, lock = (pts, w, h, steps) => skull.add(part(head.lock(pts, w, h, steps), hair, 'soft'));
      for (const s of [-1, 1]) skull.add(part(sph(0.021, 7, 5), 0xffc93a, 'soft', { p: [s * head.x * 1.06, -0.105, 0.015] })); // earrings
      skull.add(part(head.cap({ tilt: hat ? 0.95 : 0.72, reach: hat ? 1.52 : 1.62, seg: 18, pad: 0.06, rings: hat ? 3 : 4, soft: true }), hair, 'soft'));
      // a round bun with one thick lock wound over it; under the hat it sits in the nape
      const [v, r] = hat ? [-0.12, 0.1] : [1.25, 0.13], ball = [[0.5, 0], [0.84, 0.2], [1.03, 0.6], [0.99, 0.95], [0.78, 1.3], [0.42, 1.52], [0, 1.58]];
      const wound = [[1.02, 0.1, 0.45], [0.66, 0.6, 0.98], [0.05, 0.74, 1.3], [-0.6, 0.35, 1.36], [-0.9, -0.3, 1.0], [-0.72, -0.72, 0.62]].map(([x, y, z]) => [x * r, y * r, z * r]);
      const knot = group([
        part(lathe(ball.map(([q, y]) => [q * r, y * r]), 13).rotateX(Math.PI / 2), hair, 'soft'),
        part(strand(wound, (t) => r * 0.34 * Math.sin(Math.PI * clamp(0.12 + t * 0.84)), r * 0.13, { steps: 8, out: (q) => new THREE.Vector3(q.x, q.y, q.z - r * 0.75) }), hair, 'soft'),
        part(torus(r * 0.8, r * 0.25, 5, 12), 0xff6f61, 'soft', { p: [0, 0, r * 0.08] }),
      ]);
      skull.add(head.stick(knot, Math.PI, v, 0.012));
      const swept = (w) => (t) => w * (0.35 + 0.65 * smoothstep(t * 2.6)) * (1 - 0.72 * smoothstep(t * 1.7 - 0.7));
      for (const s of [-1, 1]) {
        // hair drawn back from a parting, and one wisp in front of each ear
        if (hat) lock([[s * 0.72, 0.62, 0.0], [s * 1.0, 0.36, 0.006], [s * 1.32, 0.02, 0.0]], swept(0.06), swept(0.04), 5);
        else {
          const off = s > 0 ? 0 : 0.14;
          lock([[-0.2 + s * 0.02, 1.0, 0.0], [s * (0.22 + off * 0.4), 0.88, 0.022], [s * (0.7 + off * 0.2), 0.58, 0.024], [s * 1.12, 0.2, 0.014], [s * 1.36, -0.08, 0.0]], swept(0.1), swept(0.056), 8);
        }
        lock([[s * 1.12, 0.22, 0.006], [s * 1.16, -0.02, 0.012], [s * 1.08, -0.22, 0.012], [s * 1.0, -0.3, 0.02]], pointed(0.018), pointed(0.013), 5);
      }
    },
    // 花布衫: a flowery blouse over 3/4 trousers, cloth shoes, and the market basket
    start: { draw: drawBlouse, cloth: true, hem: () => 0.022, foot: () => shoe(0xb8443f, 0xf3e3c6), prop: basket, armA: { up: 0.62, fwd: -0.5 }, towel: null, build: blouse },
  },

  // 小慧: saved up delivering food on a motorbike; a high ponytail, a fringe, a tan, a wide grin
  hui: {
    tall: D.customerH - 0.02,
    head: headOf({ r: 0.292, wide: 1.0, tall: 0.96, deep: 0.99, jaw: 0.16 }),
    body: bodyOf({ torso: [[0.33, 0.14], [0.38, 0.186], [0.5, 0.186], [0.6, 0.18], [0.7, 0.187], [0.8, 0.183], [0.88, 0.162], [0.94, 0.124], [0.98, 0.086], [1.0, 0.066]], deep: 0.8, shoulder: 0.2, hip: 0.096, arm: 0.8, hand: 0.84, leg: 0.84, foot: 0.92 }),
    bent: true, kebaya: true, skin: 0xdb9b68, hair: 0x33211f, brow: 0x33211f, ears: 0.84, blush: 0.5, nose: [0.024, 0.02, 0.024], noseV: 0.02,
    face: { eyeU: 0.38, eyeV: 0.12, eye: [0.047, 0.064], glint: 0.026, lashes: true, brow: [0.015, 0.0095], browSpan: [0.22, 0.56], browUp: -0.015, sweat: 0.055, lips: 0xb84d3f, smile: 0.98, wide: 1.14, mouthV: -0.265 },
    hairdo(p, skull, hat) {
      const { head } = p, hair = p.hair, lock = (pts, w, h, steps) => skull.add(part(head.lock(pts, w, h, steps), hair, 'soft'));
      skull.add(part(head.cap({ tilt: hat ? 0.95 : 0.76, reach: hat ? 1.52 : 1.62, seg: 18, pad: 0.055, rings: hat ? 3 : 4, soft: true }), hair, 'soft'));
      // fringe: pointed locks swept to one side; the hat takes the middle ones up
      const top = hat ? 0.72 : 1.12;
      for (const [u0, u1, v1, w, middle] of [[0.66, 0.98, 0.34, 0.056], [0.4, 0.62, 0.47, 0.06], [0.12, 0.26, 0.54, 0.06, true], [-0.1, -0.12, 0.56, 0.062, true], [-0.3, -0.52, 0.5, 0.066], [-0.5, -0.92, 0.34, 0.066]])
        if (!hat || !middle) lock([[u0 * 0.6, top, 0.0], [lerp(u0, u1, 0.3), lerp(top, v1, 0.4), hat ? 0.004 : 0.026], [lerp(u0, u1, 0.7), lerp(top, v1, 0.75), 0.02], [u1, v1, 0.01]], sharp(w), sharp(0.036), hat ? 4 : 5);
      for (const s of [-1, 1]) lock([[s * 0.98, hat ? 0.5 : 0.8, 0.0], [s * 1.18, 0.36, 0.012], [s * 1.2, 0.0, 0.008], [s * 1.08, -0.34, 0.004]], sharp(0.046), sharp(0.03), 5);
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
    },
    // 风衣: T-shirt under an open windbreaker, jeans, sneakers, and the bag of the last delivery
    start: { draw: drawSports, foot: () => shoe(0xfafcff, CORAL), prop: deliveryBag, armA: { up: 0.6, fwd: -0.5 }, towel: null, build: windbreaker },
  },
};
