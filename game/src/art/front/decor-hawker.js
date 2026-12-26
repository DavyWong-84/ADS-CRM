// The three prizes of the street stall at night, three versions of each (0 普通, 1 升级, 2 满星):
//   hawker-3 招牌  hawker-6 客人的座位  hawker-9 灯饰
// Origins: signs at the centre of their back plane, seats on the floor under their middle,
// lights at the hanging point (hooks near x = -1.5 and 1.5). Fronts face +z.
import { THREE, C, TAU, rng, lerp, clamp, part, group, place, bake, dynamic, box, rbox, cyl, cone, sph, capsule, torus, lathe, sweep, blob, paintFn, paintGrad, mix, darken, lighten } from './shape.js';
import { chopstickHolder, sauceRack } from '../stall.js';
import { dish } from '../food.js';
import { P, css, board, picture, signText, halo, wash, STROKES, strokePath, resample, brushChar } from './brush.js';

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
  for (const [x, h] of [[-0.15, 0.1], [-0.05, 0.13], [0.05, 0.13], [0.15, 0.1]]) {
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
export function fanBlades(r, n, color, tilt, turn = 0.4) {
  const b = group([part(cyl(r * 0.2, r * 0.2, 0.05, 14), darken(color, 0.15), 'gloss', { r: [Math.PI / 2, 0, 0] })], null, 'blades');
  for (let i = 0; i < n; i++) {
    const o = [];
    for (let k = 0; k <= 14; k++) { const a = (k / 14) * TAU, x = Math.cos(a), y = Math.sin(a); o.push([r * (0.58 + 0.41 * x), r * 0.36 * y * (1 + 0.35 * x) + r * 0.06]); }
    b.add(group([part(board(o, 0.01, 0.003), i % 2 ? color : lighten(color, 0.12), 'gloss', { r: [tilt, 0, 0] })], { r: [0, 0, turn + (i / n) * TAU] }));
  }
  return turning(b);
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

// Something that turns, on a pivot of its own, and the update(t) for the group that holds it.
export const turning = (o) => dynamic(group([dynamic(o, 'blades')]));
export function spinning(g, speed, axis = 'z') {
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
  const ry = r * 0.84, neck = 0.1, cy = -neck - ry * 0.98 - 0.02, seg = 32, rings = 8, prof = [];
  for (let i = 0; i <= rings; i++) { const a = lerp(-1.25, 1.25, i / rings); prof.push([Math.cos(a) * r, cy + Math.sin(a) * ry]); }
  const hot = new THREE.Color(0xff8a2a), mid = new THREE.Color(0xe8281a), rib = new THREE.Color(0x9c0f12), c = new THREE.Color();
  const body = paintFn(lathe(prof, seg, { exact: true }), (x, y, z) => {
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
  return bake(g);
}

export const HAWKER_DECOR = {
  'hawker-3': [woodSign, lightboxSign, neonSign],
  'hawker-6': [plainSeats, foldingSeats, parasolSeats],
  'hawker-9': [bareBulbs, colourFestoon, lanternRow],
};
