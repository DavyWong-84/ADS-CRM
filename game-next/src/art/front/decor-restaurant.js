// Prizes of the 酒楼, three versions of each (0 普通, 1 升级, 2 满星):
//   restaurant-3 吊灯  restaurant-6 镇店之宝   (the main wall is in decor-mainwall.js)
// Origins: lamps at the hanging point, treasures on the floor under their middle. Fronts face +z.
import { THREE, C, TAU, rng, lerp, clamp, part, group, place, bake, label, glow, FONT_DISPLAY, rbox, cyl, sph, torus, disc, lathe, sweep, paintFn, mix, darken, lighten } from './shape.js';
import { PI, P, lit, glowing, skin, petal, byU, relief, plate, roundRect, frameBars, picture, sheet, waterSheet, ripples, scroll, halos, fitted } from './relief.js';
import { fish } from './sealife.js';

/* -------------------------------------------------- restaurant-3 吊灯 */

// Flat facets instead of smooth shading: cut crystal, eight-sided lanterns.
export function facet(geo) { const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); return g; }

// A silk tassel hanging from the origin: cord, bead, cap and skirt.
export function tassel(len, { r = 0.03, silk = P.ribbon, bead = C.gold, finish = 'soft' } = {}) {
  const S = skin(finish), head = len * 0.42, g = group([], null, 'tassel');
  g.add(S(cyl(0.005, 0.005, head, 5), darken(silk, 0.3), { p: [0, -head / 2, 0] }));
  g.add(S(sph(r * 0.72, 10, 7), bead, { p: [0, -head + r * 0.5, 0] }));
  g.add(S(lathe([[r * 0.95, 0], [r * 1.0, 0.3], [r * 0.72, 0.8], [r * 0.5, 0.96], [0, 1]].map(([x, y]) => [x * (y < 0.1 ? 1.25 : 1), -len + y * (len - head)]), 12), (x, y) => mix(darken(silk, 0.35), silk, clamp((y + len) / (len - head) * 1.4)), null));
  g.add(S(cyl(r * 0.8, r * 0.95, r * 0.55, 10), bead, { p: [0, -head - r * 0.75, 0] }));
  return g;
}

// 普通: a round paper lantern on a cord.
function lampPaper() {
  const g = group([], null, 'lamp-0'), r = 0.4, ry = 0.33, cy = -0.62, ribs = 11, prof = [];
  for (let i = 0; i <= ribs * 3; i++) { // paper bellies out a little between the bamboo hoops
    const a = lerp(-1.22, 1.22, i / (ribs * 3)), k = i % 3 ? 1.0 : 0.972;
    prof.push([Math.cos(a) * r * k, Math.sin(a) * ry * k]);
  }
  const body = lathe(prof, 28);
  g.add(part(lit(body, (x, y, z, i) => mix(mix(0xff7a3a, 0xc5281c, Math.pow(Math.abs(y) / ry, 1.3)), 0x8e1a14, i % prof.length % 3 ? 0 : 0.55), { lo: 0.8, hi: 1.08 }), null, 'glow', { p: [0, cy, 0] }));
  for (const s of [-1, 1]) g.add(part(cyl(0.15, 0.15, 0.05, 20), P.rosewoodDark, 'soft', { p: [0, cy + s * (ry * 0.94 + 0.02), 0] }), part(cyl(0.155, 0.155, 0.012, 20), C.gold, 'soft', { p: [0, cy + s * (ry * 0.94 + 0.02), 0] }));
  // 福, brushed on the paper: a patch of the same round shape
  const ink = picture('fu', 256, 256, (x, W) => {
    x.font = `400 210px ${FONT_DISPLAY}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffdf8a'; x.fillText('福', W / 2, W * 0.53);
  });
  const patch = new THREE.SphereGeometry(1, 14, 12, PI / 2 - 0.52, 1.04, PI / 2 - 0.6, 1.2);
  patch.scale(r * 1.012, ry * 1.012, r * 1.012);
  g.add(sheet(ink, 1, 1, 'glow', { p: [0, cy, 0] }, { geo: patch, order: 1 }));
  g.add(part(cyl(0.008, 0.008, 0.28, 6), P.blackIron, 'soft', { p: [0, -0.14, 0] }), part(cyl(0.05, 0.035, 0.05, 12), P.blackIron, 'soft', { p: [0, -0.02, 0] }));
  g.add(place(tassel(0.34, { r: 0.045 }), { p: [0, cy - ry - 0.03, 0] }));
  g.add(glow(0xff8a4a, 1.7, 0.3, { p: [0, cy, 0] }));
  return bake(g);
}

// Four little paintings on lamplit silk: plum blossom, bamboo, lotus, orchid.
const silkPicture = () => picture('silk', 1024, 256, (x) => {
  const s = 256;
  for (let k = 0; k < 4; k++) {
    x.save(); x.translate(k * s, 0); x.beginPath(); x.rect(0, 0, s, s); x.clip();
    const g = x.createRadialGradient(s / 2, s * 0.55, 10, s / 2, s / 2, s * 0.75);
    g.addColorStop(0, '#fffbe6'); g.addColorStop(0.5, '#ffe9b4'); g.addColorStop(1, '#ffb864'); x.fillStyle = g; x.fillRect(0, 0, s, s);
    x.lineCap = 'round'; x.lineJoin = 'round';
    const line = (c, w, ...p) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[2], p[3], p[4], p[5]); x.stroke(); };
    const leaf = (c, a, b, ang, l, w) => { x.save(); x.translate(a, b); x.rotate(ang); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.4, -w, l, 0); x.quadraticCurveTo(l * 0.4, w, 0, 0); x.fill(); x.restore(); };
    const bloom = (a, b, r, c, mid, n = 5) => { x.fillStyle = c; for (let i = 0; i < n; i++) { const t = (i / n) * TAU - PI / 2; x.beginPath(); x.arc(a + Math.cos(t) * r * 0.62, b + Math.sin(t) * r * 0.62, r * 0.5, 0, TAU); x.fill(); } x.fillStyle = mid; x.beginPath(); x.arc(a, b, r * 0.26, 0, TAU); x.fill(); };
    if (k === 0) { line('#6b3520', 13, 30, 240, 90, 150, 205, 40); line('#6b3520', 7, 105, 140, 60, 100, 60, 50); line('#6b3520', 6, 140, 105, 190, 120, 220, 105); for (const [a, b, r] of [[205, 48, 34], [62, 55, 30], [150, 92, 36], [215, 112, 26], [100, 150, 28]]) bloom(a, b, r, '#e23a4e', '#ffe08a'); }
    if (k === 1) { for (const [a] of [[80], [140], [190]]) { line('#3b8a4e', 12, a, 256, a + 6, 130, a + 10, 0); for (const y of [60, 130, 200]) line('#2a6a3a', 4, a - 2, y, a + 8, y - 3, a + 16, y); } for (const [a, b, t] of [[90, 60, 0.6], [90, 60, 0.1], [150, 100, 0.8], [150, 100, 2.4], [90, 140, 2.6], [196, 60, 2.5], [196, 60, 0.7], [150, 180, 0.4], [90, 200, 0.5]]) leaf('#2f9a56', a, b, t, 74, 15); }
    if (k === 2) { line('#3b8a4e', 7, 128, 256, 118, 190, 128, 130); line('#3b8a4e', 6, 196, 256, 210, 210, 196, 172); leaf('#2f9a72', 60, 190, 0, 130, 34); leaf('#3fae82', 150, 172, 0, 96, 26); for (const [t, c] of [[-2.7, '#f27aa0'], [-0.44, '#f27aa0'], [-2.2, '#f78fb0'], [-0.94, '#f78fb0'], [-1.57, '#ffb6cb']]) leaf(c, 128, 138, t, 92, 28); }
    if (k === 3) { for (const [a, b, c, d] of [[60, 60, 30, 120], [128, 30, 90, 90], [170, 60, 220, 120], [150, 110, 240, 170], [100, 110, 20, 180]]) line('#2f8f56', 9, 128, 250, a, b, c, d); for (const [a, b] of [[110, 70], [170, 96], [140, 140]]) bloom(a, b, 32, '#8a5ad0', '#ffe08a'); }
    x.restore();
  }
});

// n flat panels standing in a ring (one faces +Z), r from the axis, showing the pictures of a strip in turn.
function panelRing(map, r, h, { n = 8, width = null, pics = 4, y = 0, flare = 0 } = {}) {
  const pos = [], uv = [], idx = [], hw = (width || 2 * r * Math.tan(PI / n)) / 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a), k = pos.length / 3, u0 = (i % pics) / pics, u1 = u0 + 1 / pics;
    for (const [x, yy, u, v] of [[-hw, -h / 2, u0, 0], [hw, -h / 2, u1, 0], [hw, h / 2, u1, 1], [-hw, h / 2, u0, 1]]) { const d = r + (v ? flare : 0); pos.push(c * x + s * d, y + yy, -s * x + c * d); uv.push(u, v); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return sheet(map, 1, 1, 'glow', null, { geo: g });
}

// 升级: the eight-sided palace lantern: a curling roof, painted silk, a tassel from every horn.
function lampPalace() {
  const g = group([], null, 'lamp-1'), wood = P.rosewood, red = P.lacquer, gold = 0xffbe45, K = 'gloss', oct = group([], { r: [0, PI / 8, 0] });
  const ring = (prof, color, kind = K) => oct.add(part(facet(lathe(prof, 8)), color, kind));
  // hook, chain, finial
  for (let i = 0; i < 3; i++) g.add(part(torus(0.03, 0.009, 6, 14), gold, 'metal', { p: [0, -0.03 - i * 0.045, 0], r: [0, (i % 2) * PI / 2, 0], s: [0.75, 1, 1] }));
  g.add(part(lathe([[0, -0.36], [0.1, -0.36], [0.11, -0.33], [0.05, -0.3], [0.045, -0.27], [0.085, -0.23], [0.075, -0.18], [0.025, -0.15], [0, -0.145]], 18), gold, 'metal'));
  // the roof sweeps out and up into eight horns
  ring([[0.72, -0.545], [0.7, -0.515], [0.5, -0.475], [0.3, -0.42], [0.12, -0.34], [0, -0.34]], red);
  ring([[0.5, -0.56], [0.72, -0.545]], darken(red, 0.4), 'soft');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + PI / 8, at = (d, y) => [Math.sin(a) * d, y, Math.cos(a) * d];
    g.add(part(sweep([at(0.13, -0.335), at(0.32, -0.42), at(0.52, -0.472), at(0.72, -0.515), at(0.83, -0.47), at(0.86, -0.39), at(0.8, -0.355), at(0.765, -0.395)], { rx: (t) => lerp(0.017, 0.026, t), radial: 7, tubular: 26 }), gold, 'metal'));
    g.add(part(sph(0.03, 9, 7), 0xff5a3a, K, { p: at(0.79, -0.405) }));
    g.add(place(tassel(0.5, { r: 0.036, bead: P.jade }), { p: at(0.82, -0.485) }));
  }
  // frieze, body and foot
  const R0 = 0.52, h = 0.52, cy = -0.9;
  ring([[R0 + 0.04, -0.64], [R0 + 0.055, -0.6], [R0 + 0.04, -0.555], [0, -0.555]].map((p) => p), wood);
  ring([[R0 + 0.062, -0.61], [R0 + 0.062, -0.59]], gold);
  ring([[R0 - 0.02, cy - h / 2 - 0.1], [R0 + 0.05, cy - h / 2 - 0.05], [R0 + 0.055, cy - h / 2 - 0.015], [R0 + 0.03, cy - h / 2 + 0.0], [0, cy - h / 2]], wood);
  ring([[R0 + 0.06, cy - h / 2 - 0.05], [R0 + 0.062, cy - h / 2 - 0.03]], gold);
  const ap = R0 * Math.cos(PI / 8); // from the axis to the flat of a panel
  g.add(place(panelRing(silkPicture(), ap, h), { p: [0, cy, 0] }));
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU;
    g.add(part(rbox(0.045, h + 0.04, 0.045, 0.012, 1), wood, K, { p: [Math.sin(a) * R0, cy, Math.cos(a) * R0], r: [0, a, 0] }));
    // each panel: a thin gilt frame with fretwork across its head
    const f = group([], { p: [Math.sin((i / 8) * TAU) * (ap + 0.004), cy, Math.cos((i / 8) * TAU) * (ap + 0.004)], r: [0, (i / 8) * TAU, 0] }), fw = 0.345;
    f.add(frameBars(fw, h - 0.02, 0.014, 0.014, gold, 'metal'));
    f.add(part(rbox(fw, 0.012, 0.012, 0.003, 1), gold, 'metal', { p: [0, h / 2 - 0.09, 0.006] }));
    for (let j = -2; j <= 2; j++) f.add(part(rbox(0.01, 0.075, 0.012, 0.003, 1), gold, 'metal', { p: [j * 0.06, h / 2 - 0.05, 0.006], r: [0, 0, (j % 2) * 0.7] }));
    for (const k of [-1, 1]) f.add(part(plate([[0, 0], [k * 0.09, 0], [k * 0.03, 0.03], [0, 0.09]].slice(0).sort(() => 0), 0.01, 0.002), gold, 'metal', { p: [-k * (fw / 2 - 0.01), -h / 2 + 0.02, 0.002] }));
    g.add(f);
  }
  // the small lower storey
  const y1 = cy - h / 2 - 0.1;
  ring([[0.27, y1 - 0.15], [0.34, y1]], 0xffcf7a, 'glow');
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; g.add(part(sweep([[Math.sin(a) * 0.345, y1, Math.cos(a) * 0.345], [Math.sin(a) * 0.275, y1 - 0.15, Math.cos(a) * 0.275]], { rx: 0.014, radial: 5, tubular: 2 }), wood, K)); }
  ring([[0.1, y1 - 0.24], [0.25, y1 - 0.19], [0.295, y1 - 0.165], [0.28, y1 - 0.14], [0, y1 - 0.14]], wood);
  ring([[0.297, y1 - 0.172], [0.3, y1 - 0.158]], gold);
  g.add(part(lathe([[0, y1 - 0.33], [0.05, y1 - 0.31], [0.07, y1 - 0.27], [0.1, y1 - 0.235], [0, y1 - 0.23]], 16), gold, 'metal'));
  g.add(place(tassel(0.46, { r: 0.07, bead: P.jade }), { p: [0, y1 - 0.32, 0] }));
  g.add(oct);
  g.add(glow(0xffb45a, 2.6, 0.36, { p: [0, cy, 0] }));
  return bake(g);
}

// 满星: three tiers of cut crystal on gilt rings, candle lamps, and the light they scatter.
function lampCrystal() {
  const g = group([], null, 'lamp-2'), gold = 0xffc24d, R = rng(17);
  const cut = facet(new THREE.OctahedronGeometry(1, 0)); cut.deleteAttribute('uv');
  const tones = [0xfff6e2, 0xffe7b4, 0xffd07a, 0xfffaf0, 0xe2eeff, 0xffdf9a, 0xffe2c8];
  const crystal = (p, r, len = 1.35) => { const o = cut.clone(); o.rotateY(R() * PI); g.add(glowing(o, tones[Math.floor(R() * tones.length)], { p, s: [r, r * len, r] }, { lo: lerp(0.12, 0.42, R()), hi: lerp(0.95, 1.4, R()) })); };
  const drop = (p, len) => { const o = facet(lathe([[0, 0], [0.32, 0.16], [0.34, 0.3], [0.1, 0.85], [0, 1]], 6)); g.add(glowing(o, tones[Math.floor(R() * tones.length)], { p: [p[0], p[1] - len, p[2]], s: [len * 0.75, len, len * 0.75] }, { lo: 0.2, hi: 1.3 })); };
  const at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  // strings of crystals from one ring to the next: sag < 0 bellies outward and down
  const strings = (n, r0, y0, r1, y1, beads, sag, size, turn = 0) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < beads; j++) {
      const a = ((i + turn) / n) * TAU, t = (j + 0.5) / beads, b = 4 * t * (1 - t) * sag;
      crystal(at(a, lerp(r0, r1, t) + b * 0.25, lerp(y0, y1, t) - b), size * lerp(0.92, 1.12, R()));
    }
  };
  const hoop = (r, y, hgt, rich) => {
    g.add(part(lathe([[r - 0.02, y - hgt / 2], [r + 0.02, y - hgt / 2 - 0.004], [r + 0.03, y - hgt / 2 + 0.012], [r + 0.012, y - hgt * 0.2], [r + 0.012, y + hgt * 0.2], [r + 0.03, y + hgt / 2 - 0.012], [r + 0.02, y + hgt / 2 + 0.004], [r - 0.02, y + hgt / 2], [r - 0.02, y - hgt / 2]], 48), gold, 'metal'));
    for (let i = 0; i < rich; i++) { const a = ((i + 0.5) / rich) * TAU; g.add(part(sph(0.03, 9, 6), i % 2 ? P.lacquer : gold, 'metal', { p: at(a, r + 0.014, y), r: [0, a, 0], s: [1.2, 1, 0.5] })); }
  };
  // ceiling rose, stem
  g.add(part(lathe([[0, -0.08], [0.06, -0.08], [0.09, -0.055], [0.2, -0.03], [0.21, 0], [0, 0]], 28), gold, 'metal'));
  g.add(part(lathe([[0, -1.72], [0.02, -1.7], [0.035, -1.3], [0.07, -1.15], [0.03, -1.0], [0.03, -0.75], [0.08, -0.64], [0.03, -0.52], [0.03, -0.32], [0.06, -0.24], [0.02, -0.18], [0.018, -0.05]], 14), gold, 'metal'));
  const T = [[0.3, -0.34], [0.64, -0.72], [1.0, -1.12]];
  hoop(T[0][0], T[0][1], 0.07, 12); hoop(T[1][0], T[1][1], 0.08, 20); hoop(T[2][0], T[2][1], 0.11, 30);
  // gilt arms from the stem to each ring
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; g.add(part(sweep([at(a, 0.03, -0.62), at(a, 0.3, -0.82), at(a, 0.5, -0.76), at(a, 0.64, -0.7)], { rx: 0.014, radial: 5, tubular: 10 }), gold, 'metal'), part(sweep([at(a, 0.04, -1.02), at(a, 0.45, -1.3), at(a, 0.8, -1.22), at(a, 1.0, -1.12)], { rx: 0.016, radial: 5, tubular: 12 }), gold, 'metal')); }
  strings(14, 0.06, -0.14, 0.3, -0.3, 4, 0.02, 0.026);
  strings(22, 0.31, -0.37, 0.63, -0.68, 7, 0.07, 0.029);
  strings(32, 0.65, -0.76, 0.99, -1.06, 7, 0.08, 0.031);
  strings(32, 0.98, -1.17, 0.1, -1.72, 12, 0.1, 0.034, 0.5);
  strings(20, 0.62, -0.76, 0.2, -1.0, 6, 0.05, 0.026);
  for (const [r, y, n, len] of [[0.3, -0.385, 16, 0.085], [0.65, -0.77, 30, 0.1], [1.005, -1.185, 44, 0.13]]) for (let i = 0; i < n; i++) drop(at((i / n) * TAU, r + 0.006, y), len * (i % 2 ? 1 : 0.76));
  // the great ball at the bottom
  g.add(part(lathe([[0, -1.8], [0.05, -1.79], [0.12, -1.735], [0.13, -1.7], [0.1, -1.68], [0, -1.68]], 20), gold, 'metal'));
  const ball = facet(new THREE.IcosahedronGeometry(0.095, 1)); ball.deleteAttribute('uv');
  g.add(glowing(ball, 0xffdf9e, { p: [0, -1.87, 0] }, { lo: 0.3, hi: 1.35 }));
  // candle lamps on the two lower rings
  const flames = [];
  for (const [r, y, n, k] of [[0.66, -0.68, 8, 0.85], [1.04, -1.06, 14, 1]]) for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU, p = at(a, r + 0.05, y);
    g.add(part(lathe([[0, 0], [0.02, 0], [0.055, 0.028], [0.06, 0.036], [0.05, 0.038], [0, 0.02]].map(([x, yy]) => [x * k, yy * k]), 12), gold, 'metal', { p }));
    g.add(part(cyl(0.02 * k, 0.02 * k, 0.09 * k, 9), 0xfff4d8, 'glow', { p: [p[0], p[1] + 0.07 * k, p[2]] }));
    g.add(part(lathe([[0, 0], [0.02, 0.018], [0.024, 0.036], [0.012, 0.07], [0, 0.095]].map(([x, yy]) => [x * k, yy * k]), 9), 0xfffbe6, 'glow', { p: [p[0], p[1] + 0.115 * k, p[2]] }));
    flames.push([p[0], p[1] + 0.155 * k, p[2]]);
  }
  g.add(halos(flames, 0xffcf7a, 0.42, 0.6));
  g.add(halos([[0, -0.6, 0], [0, -1.0, 0], [0.35, -1.2, 0], [-0.35, -1.2, 0], [0, -1.35, 0]], 0xffd48a, 1.15, 0.3));
  const spark = [[0.52, -0.95, 0.62], [-0.72, -1.27, 0.55], [0.2, -0.55, 0.42], [-0.3, -0.78, 0.6], [0.78, -1.3, 0.45], [0.05, -1.58, 0.36], [-0.95, -1.0, 0.35], [0.98, -0.86, 0.3], [-0.12, -1.24, 0.98]];
  g.add(halos(spark, 0xffffff, 0.3, 0.95, true));
  g.add(glow(0xffbe6a, 3.6, 0.34, { p: [0, -1.0, -0.3] }));
  return bake(g);
}

/* ---------------------------------------------- restaurant-6 镇店之宝 */

// A water-lily pad lying at the origin.
function lilyPad(r, color = 0x3f9f58, finish = 'soft') {
  const n = 22, pos = [0, 0.004, 0], idx = [], cols = [];
  const a0 = 0.22, c = new THREE.Color();
  c.set(lighten(color, 0.25)); cols.push(c.r, c.g, c.b);
  for (let i = 0; i <= n; i++) { const a = lerp(a0, TAU - a0, i / n); pos.push(Math.cos(a) * r, 0.012 + Math.sin(a * 5) * 0.004, Math.sin(a) * r); c.set(i % 4 ? color : darken(color, 0.25)); cols.push(c.r, c.g, c.b); }
  for (let i = 1; i <= n; i++) idx.push(0, i + 1, i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
  return part(g, null, finish);
}

// A lotus flower of radius r opening upward from the origin; s of its petals in three rings.
function lotus(r, { tip = 0xff6f9c, root = 0xffe6ee, finish = 'soft', gold = C.gold } = {}) {
  const S = skin(finish), g = group([], null, 'lotus');
  for (const [n, lean, len, wide, y] of [[8, 1.12, 1.0, 0.62, 0], [8, 0.72, 0.95, 0.6, 0.02], [6, 0.34, 0.82, 0.56, 0.05]]) for (let i = 0; i < n; i++) {
    const a = ((i + (n === 8 && lean < 1 ? 0.5 : 0)) / n) * TAU, geo = petal(len * r, wide * r, { th: -0.2 * r, both: true, fat: 0.85, lean: -0.22 });
    g.add(group([S(geo, byU(geo, [root, tip]), { r: [lean, 0, 0] })], { p: [0, y * r, 0], r: [0, a, 0] }));
  }
  g.add(S(cyl(r * 0.2, r * 0.12, r * 0.22, 12), gold, { p: [0, r * 0.2, 0] }));
  return g;
}

// A koi or a fantail seen from above, heading +X in the XY plane, back toward +Z, centred.
// look: base colour, patch colour and pattern seed, tail length. finish as in skin().
function koi(len, { base = 0xfff6ea, patch = 0xe8361e, seed = 1, tail = 0.34, bend = 0.12, fat = 0.13, finish = 'gloss', cover = 0.1 } = {}) {
  const S = skin(finish), R = rng(seed), g = group([], { s: len }, 'koi'), o = [R() * 6, R() * 6, R() * 6];
  const spine = [[-0.42, bend * 0.9], [-0.2, bend * 0.1], [0.05, -bend * 0.45], [0.28, -bend * 0.1], [0.46, bend * 0.35]];
  const rad = (t) => fat * Math.pow(Math.sin(PI * clamp(Math.pow(t, 0.8) * 0.72 + 0.075)), 0.8) * (t > 0.88 ? Math.sqrt(Math.max(0.0, 1 - Math.pow((t - 0.88) / 0.12, 2))) : 1);
  const body = relief(spine, rad, { flat: 0.75, seg: 34, radial: 10, color: (t, c) => {
    if (Math.abs(c) > 0.86) return darken(base, 0.12);
    const n = Math.sin(t * 13 + o[0]) + Math.sin(c * 2.2 + t * 5 + o[1]) * 0.8 + Math.sin(t * 24 + o[2]) * 0.3;
    return n > cover ? patch : base;
  } });
  if (finish === 'glow') { const cols = body.attributes.color.clone(), c = new THREE.Color(); lit(body, (x, y, z, i) => c.fromBufferAttribute(cols, i).getHex(), { lo: 0.6, hi: 1.15, dir: new THREE.Vector3(0.1, 0.3, 0.95).normalize() }); }
  g.add(part(body, null, finish));
  const fin = mix(patch, 0xffffff, 0.35), P0 = body.userData.curve;
  const put = (geo, u, side, ang, z = 0.01) => { const p = P0.getPointAt(u), t = P0.getTangentAt(u), h = Math.atan2(t.y, t.x); g.add(S(geo, byU(geo, [patch, fin]), { p: [p.x - Math.sin(h) * side * fat * 0.7, p.y + Math.cos(h) * side * fat * 0.7, z], r: [0, 0, h - PI / 2 + side * ang] })); };
  for (const [a, k] of [[0.42, 1], [0, 0.8], [-0.42, 1]]) put(petal(tail * k, tail * 0.42, { th: 0.02, both: true, fat: 1.15, bend: a * 0.5 }), 0.03, 0, 0, 0.005), g.children[g.children.length - 1].rotation.z += PI + a;
  for (const s of [-1, 1]) { put(petal(0.22, 0.13, { th: 0.02, both: true, fat: 1.2 }), 0.7, s, 2.0, 0.012); put(petal(0.13, 0.08, { th: 0.015, both: true, fat: 1.2 }), 0.4, s, 2.2, 0.01); }
  g.add(S(petal(0.34, 0.05, { th: 0.03, both: true }), fin, { p: [0.12, -bend * 0.4, fat * 0.66], r: [0, 0, PI / 2] }));
  const e = P0.getPointAt(0.88), et = P0.getTangentAt(0.88), eh = Math.atan2(et.y, et.x);
  for (const s of [-1, 1]) g.add(S(sph(0.026, 8, 6), 0x17131a, { p: [e.x - Math.sin(eh) * s * fat * 0.6, e.y + Math.cos(eh) * s * fat * 0.6, fat * 0.4] }));
  return g;
}

// Blue-and-white painting for porcelain: a lotus in a scrolling vine, `n` times round.
const vinePicture = () => picture('vine', 512, 256, (x, W, H) => {
  x.lineCap = 'round';
  const B = '#1f5fb0', M = '#4f8fd6', vine = (w, c) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(-20, H * 0.5); x.bezierCurveTo(W * 0.12, H * 0.02, W * 0.2, H * 0.02, W * 0.28, H * 0.5); x.bezierCurveTo(W * 0.4, H * 1.05, W * 0.6, H * 1.05, W * 0.72, H * 0.5); x.bezierCurveTo(W * 0.8, H * 0.02, W * 0.9, H * 0.02, W + 20, H * 0.5); x.stroke(); };
  const leaf = (a, b, ang, l, w, c) => { x.save(); x.translate(a, b); x.rotate(ang); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.45, -w, l, 0); x.quadraticCurveTo(l * 0.45, w, 0, 0); x.fill(); x.restore(); };
  vine(9, B);
  for (const [a, b, t] of [[34, 70, 2.2], [120, 60, -0.4], [140, 170, 0.5], [370, 170, 2.6], [392, 60, 3.5], [478, 70, 0.9], [60, 130, 1.4], [452, 130, 1.8]]) { leaf(a, b, t, 62, 22, M); leaf(a, b, t + 0.7, 44, 15, B); }
  for (const [t, l, c] of [[0.15, 92, M], [-3.29, 92, M], [-0.45, 104, B], [-2.69, 104, B], [-0.98, 112, M], [-2.16, 112, M], [-1.57, 118, B]]) leaf(W / 2, H * 0.66, t, l, 34, c);
  x.fillStyle = '#fdfbf4'; x.beginPath(); x.arc(W / 2, H * 0.6, 15, 0, TAU); x.fill();
  x.strokeStyle = B; x.lineWidth = 6; x.beginPath(); x.arc(W / 2, H * 0.6, 15, 0, TAU); x.stroke();
});
function porcelainBand(prof, n) { // prof = [[radius, y], ...] from the foot upward
  const geo = new THREE.LatheGeometry(new THREE.CatmullRomCurve3(prof.map(([r, y]) => new THREE.Vector3(r, y, 0))).getPoints(8).map((p) => new THREE.Vector2(p.x, p.y)), 48);
  const uv = geo.attributes.uv; // the picture repeats round the pot, a lotus to the front
  const map = vinePicture(); map.wrapS = THREE.RepeatWrapping;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n + 0.5);
  const m = sheet(map, 1, 1, 'lit', null, { geo });
  m.material.roughness = 0.24;
  return m;
}

// 普通: a money tree with a braided trunk, dressed in red ribbons and coins.
function moneyTree() {
  const g = group([], null, 'treasure-0'), W = C.ceramic, B = C.ceramicBlue, R = rng(9);
  g.add(part(lathe([[0, 0, B], [0.2, 0, B], [0.215, 0.02, B], [0.215, 0.05, W], [0.27, 0.16, W], [0.3, 0.29, W], [0.3, 0.29, B], [0.302, 0.325, B], [0.302, 0.325, W], [0.325, 0.345, W], [0.33, 0.375, C.gold], [0.31, 0.385, C.gold], [0.285, 0.36, W], [0.28, 0.33, 0x5a3a24], [0, 0.345, 0x5a3a24]], 30), null, 'gloss'));
  g.add(porcelainBand([[0.2275, 0.075], [0.2715, 0.16], [0.3015, 0.283]], 3));
  for (let i = 0; i < 16; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 0.25; g.add(part(sph(lerp(0.02, 0.035, R()), 7, 5), [0xe9e2d4, 0xc9bfae, 0xf6f1e6][i % 3], 'soft', { p: [Math.cos(a) * d, 0.35, Math.sin(a) * d], s: [1.2, 0.7, 1] })); }
  // three stems plaited together
  for (let k = 0; k < 3; k++) {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, a = t * 9 + (k / 3) * TAU; pts.push([Math.cos(a) * lerp(0.05, 0.034, t), 0.33 + t * 0.62, Math.sin(a) * lerp(0.05, 0.034, t)]); }
    g.add(part(sweep(pts, { rx: (t) => lerp(0.043, 0.03, t), radial: 8, tubular: 34 }), [0x9a7748, 0x87683d, 0xab8652][k], 'soft'));
  }
  // hands of glossy leaves on long stalks
  const hands = [[0, 0.5, 0.0], [0.6, 0.36, 0.3], [1.7, 0.4, 0.28], [2.7, 0.3, 0.33], [3.7, 0.42, 0.3], [4.8, 0.33, 0.33], [5.6, 0.44, 0.27], [0.1, 0.16, 0.4], [1.2, 0.14, 0.42], [2.3, 0.18, 0.4], [3.3, 0.12, 0.42], [4.3, 0.2, 0.4], [5.3, 0.14, 0.42]];
  for (const [a, up, out] of hands) {
    const tip = [Math.sin(a) * out, 0.98 + up, Math.cos(a) * out];
    g.add(part(sweep([[Math.sin(a) * 0.02, 0.9, Math.cos(a) * 0.02], [Math.sin(a) * out * 0.45, 0.98 + up * 0.72, Math.cos(a) * out * 0.45], tip], { rx: 0.0115, radial: 5, tubular: 8 }), 0x6f9a48, 'soft'));
    const hand = group([], { p: tip, r: [Math.cos(a) * 0.7 * (out / 0.42), 0, -Math.sin(a) * 0.7 * (out / 0.42)] });
    const g0 = mix(0x1c7434, 0x3f9a34, R()), n = 7, turn = R() * TAU;
    for (let i = 0; i < n; i++) {
      const geo = petal(lerp(0.22, 0.28, R()), 0.115, { th: 0.018, both: true, fat: 1.05, lean: 0.3, nu: 5, nv: 4 });
      hand.add(group([part(paintFn(geo, byU(geo, (u, v) => mix(darken(g0, 0.3), lighten(g0, 0.1), clamp(u * 0.8 + (1 - Math.abs(v)) * 0.25)))), null, 'soft', { r: [-1.2, 0, 0] })], { r: [0, turn + (i / n) * TAU, 0] }));
    }
    g.add(hand);
  }
  // a red bow on the trunk, ribbons with coins and red packets in the leaves
  const bow = group([], { p: [0, 0.62, 0.075] });
  for (const s of [-1, 1]) {
    bow.add(part(torus(0.062, 0.02, 6, 18), P.ribbon, 'soft', { p: [s * 0.066, 0.016, 0.01], r: [0, s * 0.35, s * 0.3], s: [1.15, 0.72, 1] }));
    bow.add(part(petal(0.28, 0.065, { th: 0.014, both: true, bend: s * 0.25, fat: 1.7 }), P.ribbon, 'soft', { p: [s * 0.01, 0, 0.012], r: [0.12, 0, PI + s * 0.35] }));
  }
  bow.add(part(sph(0.03, 9, 7), darken(P.ribbon, 0.15), 'soft', { p: [0, 0.014, 0.022] }));
  bow.add(part(torus(0.075, 0.016, 6, 22), P.ribbon, 'soft', { p: [0, 0.012, -0.075], r: [PI / 2, 0, 0] }));
  g.add(bow);
  const coin = () => group([part(cyl(0.05, 0.05, 0.014, 22), P.gilt, 'gloss', { r: [PI / 2, 0, 0] }), part(rbox(0.028, 0.028, 0.017, 0.003, 1), P.lacquerDeep, 'soft')]);
  for (const [a, d, y, kind] of [[0.25, 0.44, 1.05, 0], [-0.55, 0.42, 1.12, 1], [0.95, 0.4, 1.16, 1], [-0.1, 0.32, 1.27, 1], [-1.25, 0.42, 1.0, 0], [1.6, 0.42, 1.02, 0]]) {
    const h = group([part(cyl(0.007, 0.007, 0.16, 5), P.ribbon, 'soft', { p: [0, -0.06, 0] })], { p: [Math.sin(a) * d, y, Math.cos(a) * d], r: [0, a * 0.45, 0] });
    if (kind) h.add(place(coin(), { p: [0, -0.18, 0], s: 1.15 }));
    else h.add(part(rbox(0.105, 0.155, 0.014, 0.006, 1), P.ribbon, 'soft', { p: [0, -0.21, 0] }), part(rbox(0.105, 0.04, 0.018, 0.006, 1), darken(P.ribbon, 0.14), 'soft', { p: [0, -0.155, 0] }), place(label('福', 0.085, { color: '#ffd76a', padX: 0.05, padY: 0.02, lit: true }), { p: [0, -0.225, 0.0085] }));
    g.add(h);
  }
  return bake(g);
}

// 升级: goldfish and lotus in a great porcelain bowl on a carved stand.
function goldfishBowl() {
  const g = group([], null, 'treasure-1'), wood = 0x7c3320, dk = P.rosewood, gold = 0xffbe45, K = 'gloss';
  // the stand: a round top on five bowed legs, joined by a ring at the floor
  g.add(part(lathe([[0, 0.47], [0.4, 0.47], [0.44, 0.48], [0.46, 0.505], [0.44, 0.53], [0.4, 0.535], [0, 0.535]], 40), wood, K));
  g.add(part(torus(0.452, 0.009, 6, 48), gold, 'metal', { p: [0, 0.506, 0], r: [PI / 2, 0, 0] }));
  g.add(part(lathe([[0.36, 0.38], [0.385, 0.38], [0.4, 0.43], [0.39, 0.475]], 40), dk, K));
  g.add(part(torus(0.36, 0.024, 8, 40), wood, K, { p: [0, 0.075, 0], r: [PI / 2, 0, 0] }));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + PI / 5, at = (d, y) => [Math.sin(a) * d, y, Math.cos(a) * d];
    g.add(part(sweep([at(0.38, 0.46), at(0.46, 0.38), at(0.44, 0.24), at(0.34, 0.12), at(0.36, 0.05), at(0.43, 0.025)], { rx: (t) => lerp(0.045, 0.028, Math.min(1, t * 1.3)), radial: 8, tubular: 18 }), wood, K));
    g.add(part(sph(0.034, 9, 7), gold, 'metal', { p: at(0.445, 0.03) }), part(sph(0.026, 9, 7), gold, 'metal', { p: at(0.5, 0.385) }));
    const b = a + PI / 5; // cloud carving hung between the legs
    g.add(place(scroll(0.32, gold, 'metal'), { p: [Math.sin(b) * 0.402, 0.385, Math.cos(b) * 0.402], r: [0, b, 0] }));
  }
  // porcelain bowl: white, a blue wave at the foot, lotus scrolls round the belly, gilt lip
  const W = 0xfdfbf4, B = 0x1f5fb0, L = 0x9cc6ea, y = 0.535;
  g.add(part(lathe([
    [0, 0, B], [0.27, 0, B], [0.28, 0.02, B], [0.34, 0.07, B], [0.385, 0.115, B], [0.385, 0.115, W], [0.46, 0.21, W], [0.5, 0.31, W], [0.5, 0.31, W], [0.495, 0.385, W], [0.495, 0.385, B], [0.488, 0.415, B], [0.488, 0.415, W],
    [0.5, 0.435, W], [0.545, 0.455, W], [0.555, 0.47, C.gold], [0.54, 0.482, C.gold], [0.475, 0.455, W], [0.46, 0.4, L], [0.44, 0.33, 0x2b8f95], [0, 0.31, 0x2b8f95],
  ], 56), null, K, { p: [0, y, 0] }));
  g.add(place(porcelainBand([[0.3895, 0.12], [0.4625, 0.21], [0.5025, 0.31], [0.4985, 0.37]], 4), { p: [0, y, 0] }));
  // the water and what lives in it
  const wy = y + 0.425;
  g.add(waterSheet(disc(0.47, 44), { p: [0, wy, 0] }, 0x49cfc6, 0.5));
  const swim = [[-0.14, 0.17, 0.34, 0.3, { base: 0xff8a1e, patch: 0xf2431e, seed: 3 }], [0.2, 0.15, 0.3, 3.6, { base: 0xfff4e6, patch: 0xee3a22, seed: 5 }], [0.27, -0.04, 0.28, 1.35, { base: 0xffb52a, patch: 0xff7a1e, seed: 8 }], [-0.24, -0.1, 0.28, -1.9, { base: 0x3a3844, patch: 0x24222c, seed: 2 }]];
  for (const [x, z, len, ry, look] of swim) g.add(group([place(koi(len, { ...look, tail: 0.6, fat: 0.17, bend: 0.16 }), { r: [-PI / 2, 0, 0] })], { p: [x, wy + 0.004, z], r: [0, ry, 0] }));
  g.add(ripples([[-0.14, 0.17, 0.15], [0.17, 0.2, 0.12]], wy + 0.004, 0xd9fff8));
  for (const [x, z, r, ry] of [[0.02, -0.27, 0.15, 1], [-0.33, 0.04, 0.1, 3], [0.36, 0.17, 0.085, 5]]) g.add(place(lilyPad(r), { p: [x, wy + 0.004, z], r: [0, ry, 0] }));
  // lotus standing over the rim
  const stalk = (pts) => g.add(part(sweep(pts, { rx: 0.012, radial: 6, tubular: 12 }), 0x4f9a52, 'soft'));
  stalk([[0.0, wy - 0.05, -0.2], [-0.03, wy + 0.14, -0.21], [-0.06, wy + 0.3, -0.18]]); g.add(place(lotus(0.17), { p: [-0.06, wy + 0.29, -0.18], r: [0.25, 0, 0.1] }));
  stalk([[0.08, wy - 0.05, -0.22], [0.16, wy + 0.1, -0.24], [0.21, wy + 0.17, -0.22]]); g.add(place(lotus(0.115, { tip: 0xff86aa }), { p: [0.21, wy + 0.16, -0.22], r: [0.2, 0, -0.25] }));
  stalk([[-0.1, wy - 0.05, -0.24], [-0.22, wy + 0.1, -0.27], [-0.29, wy + 0.2, -0.27]]);
  const leaf = lathe([[0.18, 0.05], [0.12, 0.012], [0, 0]].concat([[0, 0.004], [0.12, 0.016], [0.18, 0.054]]).reverse(), 22), lp = leaf.attributes.position;
  for (let i = 0; i < lp.count; i++) { const a = Math.atan2(lp.getZ(i), lp.getX(i)), d = Math.hypot(lp.getX(i), lp.getZ(i)); lp.setY(i, lp.getY(i) + Math.sin(a * 4) * d * 0.09); }
  leaf.computeVertexNormals();
  g.add(part(paintFn(leaf, (x, yy, z) => mix(0x8fd06a, 0x2f8f50, clamp(Math.hypot(x, z) / 0.15))), null, 'soft', { p: [-0.29, wy + 0.195, -0.27], r: [0.5, 0, 0.25] }));
  return bake(fitted(g, 1.12));
}

// 满星: nine koi on a carved lacquer screen, rising from a lit pool with two fountains.
function nineFishScreen() {
  const g = group([], null, 'treasure-2'), wood = 0x7c3320, dk = P.rosewood, gold = 0xffbe45, K = 'gloss';
  // the pool: dark stone, a gilt lip, a belt of carved lotus petals
  const pw = 2.5, pd = 1.02, ph = 0.36, outline = (w, d, r) => roundRect(w, d, r, 7);
  const lay = (geo, y) => { geo.rotateX(-PI / 2); geo.translate(0, y, 0); return geo; };
  g.add(part(lay(plate(outline(pw + 0.12, pd + 0.12, 0.3), 0.07, 0.02), 0), 0x3a2a30, K));
  g.add(part(lay(plate(outline(pw, pd, 0.26), ph - 0.05, 0.02, [outline(pw - 0.18, pd - 0.18, 0.2)]), 0.05), 0x27424a, K));
  g.add(part(lay(plate(outline(pw + 0.05, pd + 0.05, 0.28), 0.045, 0.016, [outline(pw - 0.2, pd - 0.2, 0.19)]), ph - 0.015), 0xf5b02e, 'gloss'));
  const rim = outline(pw + 0.012, pd + 0.012, 0.26), curve = new THREE.CatmullRomCurve3([...rim, rim[0]].map(([x, y]) => new THREE.Vector3(x, 0, -y)), false, 'chordal'), N = 40;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N, p = curve.getPointAt(t), d = curve.getTangentAt(t), a = Math.atan2(d.x, d.z) + PI / 2;
    g.add(part(petal(0.2, 0.15, { th: 0.04, fat: 0.8, lean: 0.14 }), i % 2 ? 0xf5b02e : 0xd9483a, K, { p: [p.x, 0.085, p.z], r: [0, a + PI, 0] }));
  }
  g.add(part(paintFn(lay(plate(outline(pw - 0.17, pd - 0.17, 0.2), 0.02, 0.002), 0.16), (x, y, z) => mix(0x8ff5e6, 0x1597a8, clamp(Math.abs(x) / 1.2 * 0.7 + Math.abs(z - 0.1) * 0.7))), null, 'glow'));
  const R = rng(31);
  for (let i = 0; i < 34; i++) g.add(glowing(sph(lerp(0.03, 0.06, R()), 7, 5), [0xe9f6ee, 0xa9d9d0, 0xffe2a8, 0x7fbcc0][i % 4], { p: [lerp(-1.1, 1.1, R()), 0.19, lerp(0.1, 0.4, R())], s: [1.2, 0.6, 1] }));
  const wy = 0.3;
  g.add(waterSheet(lay(new THREE.ShapeGeometry(new THREE.Shape(outline(pw - 0.18, pd - 0.18, 0.2).map(([x, y]) => new THREE.Vector2(x, y)))), 0), { p: [0, wy, 0] }, 0x5fe6da, 0.42));

  // the screen, set across the back of the pool
  const sc = group([], { p: [0, 0, -0.2] }), w = 2.12, h = 1.46, cy = 1.2;
  sc.add(part(rbox(w + 0.3, 0.13, 0.26, 0.03, 2), wood, K, { p: [0, 0.38, 0] }), part(rbox(w + 0.32, 0.022, 0.275, 0.008, 1), gold, 'metal', { p: [0, 0.42, 0] }));
  sc.add(place(frameBars(w, h, 0.11, 0.12, wood, K), { p: [0, cy, -0.06] }), place(frameBars(w - 0.21, h - 0.21, 0.022, 0.05, gold, 'metal'), { p: [0, cy, 0.005] }));
  for (const s of [-1, 1]) {
    sc.add(part(rbox(0.1, h + 0.16, 0.16, 0.03, 2), dk, K, { p: [s * (w / 2 + 0.03), cy, 0] }));
    sc.add(place(lotus(0.12, { root: P.giltDeep, tip: P.giltLight, finish: K, gold }), { p: [s * (w / 2 + 0.03), cy + h / 2 + 0.09, 0] }));
    // carved wings that prop it up on both sides
    const wing = [[0, 0], [0.21, 0], [0.2, 0.09], [0.13, 0.13], [0.14, 0.24], [0.08, 0.29], [0.08, 0.42], [0, 0.54]].map(([x, y]) => [x * s, y]);
    sc.add(part(plate(s > 0 ? wing : wing.reverse(), 0.05, 0.012), wood, K, { p: [s * (w / 2 + 0.07), 0.44, -0.025] }), place(scroll(0.17, gold, 'metal'), { p: [s * (w / 2 + 0.15), 0.53, 0.028] }));
  }
  // crest: gilt clouds around a red tablet
  const crest = [[-0.74, 0], [-0.66, 0.1], [-0.5, 0.1], [-0.42, 0.2], [-0.24, 0.21], [0, 0.29], [0.24, 0.21], [0.42, 0.2], [0.5, 0.1], [0.66, 0.1], [0.74, 0]].reverse();
  sc.add(part(plate(crest, 0.09, 0.02), wood, K, { p: [0, cy + h / 2 - 0.02, -0.045] }));
  sc.add(part(rbox(0.68, 0.17, 0.04, 0.02, 2), gold, 'metal', { p: [0, cy + h / 2 + 0.09, 0.05] }), part(rbox(0.645, 0.135, 0.042, 0.015, 1), P.lacquer, K, { p: [0, cy + h / 2 + 0.09, 0.054] }));
  sc.add(place(label('年年有余', 0.135, { color: '#ffe07a', padX: 0.05, padY: 0.02 }), { p: [0, cy + h / 2 + 0.09, 0.078] }));
  for (const s of [-1, 1]) sc.add(place(scroll(0.22, gold, 'metal'), { p: [s * 0.52, cy + h / 2 + 0.05, 0.05] }));
  // the field: deep teal lacquer, waves drawn in gold
  const field = picture('waves', 1024, 704, (x, W, H) => {
    const bg = x.createRadialGradient(W / 2, H * 0.5, 40, W / 2, H / 2, W * 0.62);
    bg.addColorStop(0, '#2fb4b4'); bg.addColorStop(0.45, '#157a8c'); bg.addColorStop(1, '#0c3a5a'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.lineCap = 'round';
    for (let k = 0; k < 9; k++) { // currents circling the middle
      x.strokeStyle = `rgba(255,214,120,${0.5 - k * 0.03})`; x.lineWidth = 3.5;
      for (let j = 0; j < 3; j++) { const a = k * 0.9 + j * 2.1, rr = 90 + k * 44; x.beginPath(); x.ellipse(W / 2, H / 2, rr * 1.35, rr * 0.88, 0, a, a + 1.15); x.stroke(); }
    }
    for (let row = 3; row >= 0; row--) for (let i = -1; i < 17; i++) { // scale waves along the foot
      const cx = i * 66 + (row % 2) * 33, yy = H + 8 - row * 30;
      for (const [r, c] of [[44, '#0e4a66'], [44, null], [31, null], [18, null]]) { x.beginPath(); x.arc(cx, yy, r, PI, TAU); if (c) { x.fillStyle = c; x.fill(); } else { x.strokeStyle = 'rgba(255,214,120,0.8)'; x.lineWidth = 3.5; x.stroke(); } }
    }
  });
  sc.add(sheet(field, w - 0.2, h - 0.2, 'glow', { p: [0, cy, 0.006] }));
  const fishes = [
    [0, 0.02, 0.62, 0.55, { base: 0xffc93a, patch: 0xffa21e, seed: 4 }], // the golden one in the middle
    ...[[0, { base: 0xfff6ea, patch: 0xe8361e, seed: 1 }], [1, { base: 0xf2481e, patch: 0xd92a1a, seed: 7 }], [2, { base: 0xfff6ea, patch: 0xe8361e, seed: 12 }], [3, { base: 0xffbe3a, patch: 0xfff0c0, seed: 9 }],
      [4, { base: 0xf2481e, patch: 0xfff2e2, seed: 3, cover: 0.7 }], [5, { base: 0xfff6ea, patch: 0x2a2833, seed: 6 }], [6, { base: 0xffbe3a, patch: 0xf08a1e, seed: 2 }], [7, { base: 0xfff6ea, patch: 0xe8361e, seed: 21 }]]
      .map(([i, look]) => { const a = (i / 8) * TAU + 0.2; return [Math.cos(a) * 0.71, Math.sin(a) * 0.44, 0.4, Math.atan2(Math.cos(a) * 0.44, -Math.sin(a) * 0.71) + 0.12, look]; }),
  ];
  for (const [x, y, len, rz, look] of fishes) sc.add(place(koi(len, { ...look, tail: 0.4, bend: 0.17, fat: 0.145, finish: 'glow' }), { p: [x, cy + y + 0.02, 0.03], r: [0, 0, rz], s: len }));
  g.add(sc);

  // two gilt carp spout into the pool; lotus and pads float on it
  for (const s of [-1, 1]) {
    const f = group([place(fish(0.44, { back: 0xffb52e, belly: 0xffe08a, fin: 0xff9a1e, deep: 0.5, finish: K }), { r: [0, s > 0 ? PI : 0, 0.85] })], { p: [s * 0.98, 0.47, 0.14] });
    g.add(f);
    g.add(part(cyl(0.05, 0.08, 0.16, 12), 0x39565c, K, { p: [s * 1.0, 0.31, 0.14] }));
    for (const [dx, k] of [[0, 0.02], [0.05, 0.012], [-0.045, 0.011]]) g.add(waterSheet(sweep([[s * 0.87, 0.6, 0.15], [s * (0.72 + dx), 0.72 + dx, 0.18], [s * (0.55 + dx), 0.6, 0.21], [s * (0.46 + dx * 1.4), wy, 0.23]], { rx: (t) => lerp(k, k * 1.6, t), radial: 6, tubular: 16 }), null, 0xf0fffd, 0.62));
    for (let i = 0; i < 6; i++) g.add(part(sph(lerp(0.014, 0.026, R()), 7, 5), 0xffffff, 'glow', { p: [s * lerp(0.36, 0.56, R()), wy + R() * 0.07, 0.23 + (R() - 0.5) * 0.12] }));
    g.add(ripples([[s * 0.46, 0.23, 0.1], [s * 0.46, 0.23, 0.17]], wy + 0.004, 0xf2fffb));
    g.add(place(lilyPad(0.12), { p: [s * 0.74, wy + 0.006, 0.34], r: [0, s, 0] }), place(lilyPad(0.09), { p: [s * 0.2, wy + 0.006, 0.36], r: [0, 2 + s, 0] }));
  }
  g.add(place(lotus(0.17), { p: [0, wy + 0.02, 0.24] }), place(lotus(0.1, { tip: 0xffffff, root: 0xffe9b0 }), { p: [-0.76, wy + 0.02, 0.33] }), place(lotus(0.1, { tip: 0xffffff, root: 0xffe9b0 }), { p: [0.76, wy + 0.02, 0.33] }));
  g.add(halos([[-0.8, 0.42, 0.42], [0, 0.4, 0.46], [0.8, 0.42, 0.42]], 0x7ff5e8, 0.95, 0.34));
  g.add(halos([[-0.7, cy + 0.42, 0.14], [0.62, cy + 0.3, 0.14], [0.12, cy + 0.1, 0.16], [-0.4, cy - 0.36, 0.14], [0.9, cy - 0.2, 0.14]], 0xfff2c8, 0.3, 0.9, true));
  g.add(glow(0xffb45a, 3.6, 0.34, { p: [0, cy, -0.7] }));
  return bake(g);
}

export const LAMPS = [lampPaper, lampPalace, lampCrystal];
export const TREASURES = [moneyTree, goldfishBowl, nineFishScreen];
