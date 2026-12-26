// The three prizes of the 茶室 in the morning, three versions of each (0 普通, 1 升级, 2 满星):
//   kopitiam-3 墙面  kopitiam-6 风扇  kopitiam-9 饼柜
// Origins: wall things at the centre of their back plane, the ceiling fans at the ceiling,
// cabinets on the floor under their middle. Fronts face +z. Fans have userData.update(t).
import { THREE, C, TAU, rng, lerp, clamp, part, group, place, bake, label, box, rbox, cyl, sph, capsule, torus, lathe, sweep, slab, blob, paintFn, paintGrad, mix, darken, lighten } from './shape.js';
import { biscuitJar } from '../kopitiam.js';
import { luckyCat } from '../stall.js';
import { P, css, board, roundRect, picture, signText, halo, wash, brushChar } from './brush.js';
import { spinning, turning, fanBlades } from './decor-hawker.js';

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
  g.add(turning(rotor));
  g.add(part(cyl(0.003, 0.003, 0.2, 5), P.brassDark, 'metal', { p: [0.04, y - 0.18, 0.03] }), part(lathe([[0, -0.03], [0.012, -0.024], [0.016, 0], [0.007, 0.022], [0, 0.026]], 12), P.teak, 'soft', { p: [0.04, y - 0.3, 0.03] }));
  bake(g);
  return spinning(g, 3, 'y');
}

// 满星款: brass fan with rosewood-and-cane blades and four lit glass tulips.
function brassLampFan() {
  const g = group([], null, 'brassLampFan'), y = -0.66, B = P.brass;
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
  g.add(turning(rotor));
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
  return bake(g);
}

export const KOPITIAM_DECOR = {
  'kopitiam-3': [dayCalendar, enamelSet, streetMural],
  'kopitiam-6': [plasticWallFan, woodenCeilingFan, brassLampFan],
  'kopitiam-9': [tinRow, glassCabinet, litShowcase],
};
