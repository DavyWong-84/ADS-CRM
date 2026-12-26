// Dev-only: what the staff wear in the portraits, by grade: a T-shirt; that with an apron and a headscarf; a cook's jacket
// with a low cap; a double-breasted one with neckerchief and tall toque; black or deep red silk with a cloud collar,
// embroidered in gold, and a gold headpiece (hair.js).
import { THREE, V, lerp, clamp, TAU, smooth, ramp, bell, through, mesh, group, grid, tube, mix, darken, lighten, sph, lathe, rng } from './sculpt.js';

export const GREEN = 0x2f9e58, YELLOW = 0xf5b91f, RED = 0xc9281f, GOLD = 0xffb52a, WHITE = 0xfbf7f0;
const SHADE = 0xcfc2ba;
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

/* ------------------------------------------------------------------ body */

const HALF = through([[-2.4, 1.22], [-1.85, 1.24], [-1.64, 1.19], [-1.5, 1.08], [-1.4, 0.9], [-1.31, 0.66], [-1.22, 0.495], [-1.1, 0.42], [-0.9, 0.4]]);
const DEEP = through([[-2.4, 0.74], [-1.85, 0.7], [-1.64, 0.64], [-1.5, 0.585], [-1.4, 0.54], [-1.31, 0.495], [-1.22, 0.465], [-1.1, 0.41], [-0.9, 0.39]]);
const POW = 2.3, BACK = -0.16; // the trunk stands a little behind the face
/** The trunk: broad = its shoulders next to others, thick = depth, neck = thickness of the neck. Angle a: 0 = front, + = the viewer's right. */
export function bodyOf({ broad = 1, thick = 1, neck = 1 } = {}) {
  const wide = (y) => lerp(neck, broad, ramp(-1.2, -1.5, y));
  const raw = (a, y) => { const c = Math.cos(a), s = Math.sin(a), n = 2 / POW; return V(HALF(y) * wide(y) * Math.sign(s) * Math.abs(s) ** n, y, BACK + DEEP(y) * lerp(neck, thick, ramp(-1.2, -1.5, y)) * Math.sign(c) * Math.abs(c) ** n); };
  const out = (a, y, lift = 0) => { const p = raw(a, y); if (!lift) return p; const q = raw(a + 4e-3, y).sub(raw(a - 4e-3, y)).cross(raw(a, y + 4e-3).sub(raw(a, y - 4e-3))).normalize(); if (q.dot(V(p.x, 0.15, p.z - BACK)) < 0) q.negate(); return p.addScaledVector(q, lift); };
  const front = (x, y, lift = 0) => out(Math.sign(x) * Math.asin(clamp(Math.abs(x) / (HALF(y) * wide(y)), 0, 0.99) ** (POW / 2)), y, lift);
  const arm = (s, t) => { const x = 1.0 * broad, path = [V(s * (x - 0.3), -1.72, BACK), V(s * (x - 0.02), -1.815, BACK), V(s * (x + 0.17), -2.1, BACK + 0.03), V(s * (x + 0.23), -2.6, BACK + 0.08)]; return new THREE.CatmullRomCurve3(path).getPoint(t); };
  const armR = through([[0, 0.24], [0.12, 0.33], [0.3, 0.375], [0.6, 0.36], [1, 0.34]]);
  return {
    broad, out, front, wide, BACK,
    trunk: (colour, { y0 = -1.0, kind = 'cloth', lift = 0, uv } = {}) => mesh(grid(260, 170, (s, t) => out((s - 0.5) * TAU, lerp(y0, -2.35, t), lift), { wrap: !uv, uv, colour: (s, t, p) => (typeof colour === 'function' ? colour((s - 0.5) * TAU, p.y, p) : colour) }), null, kind),
    /** cloth on the front between x0(y)..x1(y) over y0..y1 */
    panel(y0, y1, x0, x1, lift, colour, { nx = 70, ny = 60, kind = 'cloth', roll = 0.05 } = {}) {
      return mesh(grid(nx, ny, (s, t) => { const y = lerp(y1, y0, t), e = Math.min(s, 1 - s), k = Math.sqrt(1 - (1 - clamp(e / roll)) ** 2) * Math.sqrt(1 - (1 - clamp(t / roll)) ** 2); return front(lerp(x0(y), x1(y), s), y, lerp(-0.01, lift, k)); }), colour, kind);
    },
    seam: (pts, r, colour, kind = 'cloth', lift = 0.01) => mesh(tube(pts.map(([x, y]) => front(x, y, lift)), r, { radial: 12 }), colour, kind),
    sleeve: (s, colour, { kind = 'cloth', uv, puff = 1 } = {}) => mesh(grid(80, 60, (a, t) => {
      const c = arm(s, t), d = arm(s, Math.min(1, t + 0.01)).sub(arm(s, Math.max(0, t - 0.01))).normalize(), side = V(0, 0, 1).cross(d).normalize(), f = a * TAU, r = armR(t) * puff * (1 + 0.02 * Math.sin(f * 2 + t * 9));
      return c.addScaledVector(V(0, 0, 1), Math.cos(f) * r).addScaledVector(side, s * Math.sin(f) * r);
    }, { wrap: !uv, uv }), colour, kind),
    // the seam where the sleeve is set in
    armhole: (r, colour, kind = 'cloth') => [-1, 1].map((s) => mesh(tube(Array.from({ length: 15 }, (_, i) => { const a = lerp(-0.7, 2.3, i / 14); return V(s * (broad - 0.13 + 0.06 * Math.cos(a)), -1.79 + 0.355 * Math.cos(a), BACK + 0.375 * Math.sin(a)); }), r, { radial: 10 }), colour, kind)),
    pin(o, x, y, lift = 0.02) { const p = front(x, y, lift), n = front(x, y, lift + 0.1).sub(p).normalize(); o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 0, 1), n); return o; },
  };
}

function neckOf(p, head) {
  // the neck with its two cords and the hollow between them, running into the shoulders
  const k = p.body?.neck ?? 1, R = through([[-1.42, 0.5], [-1.28, 0.435], [-1.1, 0.4], [-0.8, 0.405], [-0.5, 0.42]]), old = p.old ?? 0, male = !p.woman;
  return mesh(grid(150, 90, (s, t) => {
    const a = (s - 0.5) * TAU, y = lerp(-0.5, -1.5, t), r = R(y) * lerp(k, Math.min(k, 1), ramp(-1.15, -1.35, y)), c = Math.cos(a), sn = Math.sin(a), low = ramp(-0.95, -1.35, y);
    let d = 0.028 * bell((Math.abs(a) - lerp(0.95, 0.16, low)) / 0.16) * ramp(-0.9, -1.1, y) - 0.03 * bell(a / 0.13) * bell((y + 1.38) / 0.09);
    if (male) d += 0.022 * bell(a / 0.17) * bell((y + 1.17) / 0.07);
    d += old * 0.012 * Math.sin(y * 60) * bell(a / 0.7);
    return V((r + d) * sn, y, lerp(-0.12, BACK_NECK, ramp(-0.8, -1.35, y)) + (r + d) * c * 0.98);
  }, { wrap: true, colour: (s, t, q) => mix(p.skin, darken(mix(p.skin, 0xa8432a, 0.25), 0.1), 0.55 * ramp(-1.25, -1.0, q.y)) }), null, 'skin');
}
const BACK_NECK = -0.13;

const button = (r, colour, kind = 'gloss') => mesh(lathe([[0, 0], [r, 0], [r, r * 0.28], [r * 0.86, r * 0.5], [r * 0.62, r * 0.46], [0, r * 0.4]], 40).rotateX(Math.PI / 2), colour, kind);

/* --------------------------------------------------------------- clothes */

const crew = (a) => -1.17 - 0.215 * ((1 + Math.cos(a)) / 2) ** 1.8;
const folds = (a, y) => 0.012 * Math.sin(a * 7 + y * 9) * ramp(-1.45, -1.8, y) + 0.01 * Math.sin(a * 3 - y * 14) * ramp(-1.4, -1.6, y);
function tshirt(p, all, colour) {
  const b = p.fit, dark = darken(colour, 0.16);
  // skin above the neckline, cloth below it, a ribbed ring between them
  all.push(b.trunk((a, y) => (y > crew(a) ? p.skin : mix(colour, darken(colour, 0.3), 0.35 * (0.5 + 0.5 * Math.sin(a * 7 + y * 9)) * ramp(-1.45, -1.8, y))), { y0: -1.12 }));
  const ring = Array.from({ length: 72 }, (_, i) => { const a = i / 72 * TAU - Math.PI; return b.out(a, crew(a), 0.01); });
  all.push(mesh(tube(ring, 0.04, { closed: true, steps: 280, radial: 16 }), dark, 'cloth'));
  for (const s of [-1, 1]) all.push(b.sleeve(s, colour));
  all.push(...b.armhole(0.012, dark));
}

function apron(p, all, colour, trim) {
  const b = p.fit, top = -1.5, half = (y) => lerp(0.4, 0.62, ramp(top, -2.3, y)) * lerp(1, b.broad, 0.7);
  all.push(b.panel(-2.35, top, (y) => -half(y), (y) => half(y), 0.045, (x, y) => mix(colour, darken(colour, 0.35), 0.4 * ramp(-1.75, -2.05, y)), { roll: 0.05 }));
  all.push(b.seam([[-half(top) + 0.03, -2.1], [-half(top) + 0.045, top - 0.055], [-0.1, top - 0.05], [0.1, top - 0.05], [half(top) - 0.045, top - 0.055], [half(top) - 0.03, -2.1]], 0.0125, trim, 'cloth', 0.046));
  for (const s of [-1, 1]) {
    const x0 = s * (half(top) - 0.07), pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(b.front(lerp(x0, s * 0.415, smooth(t)), lerp(top - 0.03, -1.215, t), 0.03)); }
    pts.push(b.out(s * 2.0, -1.19, 0.03));
    all.push(mesh(tube(pts, 0.052, { ry: 0.02, radial: 16, steps: 80 }), darken(colour, 0.12), 'cloth'), b.pin(button(0.042, 0xd9dde0, 'gold'), x0, top - 0.085, 0.045));
  }
}

// A stand-up collar open in front: a band round the neck from its foot to its edge.
function collar(p, all, colour, trim, { gap = 0.2, high = 0.2, r = 0.018, kind = 'cloth', cloth = 'cloth', lean = 0.05 } = {}) {
  const b = p.fit, foot = (a) => -1.215 - 0.15 * Math.max(0, Math.cos(a)) ** 1.4 + 0.03 * Math.max(0, -Math.cos(a));
  const at = (a, t, lift) => { const q = b.out(a, foot(a), 0.03), n = V(q.x, 0, q.z - b.BACK).normalize(); return q.addScaledVector(n, -lean * t + lift).setY(q.y + high * t); }, a0 = gap, a1 = TAU - gap;
  all.push(mesh(grid(160, 24, (s, t) => { const a = lerp(a0, a1, s), k = t * 2; return k <= 1 ? at(a, k, 0.022) : at(a, 2 - k, -0.03); }), colour, cloth));
  all.push(mesh(tube([at(a0, 0, 0.01), at(a0, 0.5, 0.01), ...Array.from({ length: 41 }, (_, i) => at(lerp(a0, a1, i / 40), 1, 0.0)), at(a1, 0.5, 0.01), at(a1, 0, 0.01)], r, { radial: 12, steps: 260 }), trim, kind));
  return at;
}

function scarf(p, all, colour) {
  // a rolled kerchief round the neck, a knot in front, two ends
  const b = p.fit, y = (a) => -1.235 - 0.165 * Math.max(0, Math.cos(a)) ** 1.4, dark = darken(colour, 0.42);
  all.push(mesh(grid(240, 44, (s, t) => {
    const a = s * TAU, c = t * TAU, base = b.out(a, y(a), 0.05), n = V(base.x, 0, base.z - b.BACK).normalize(), r = 0.092 * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.12 * Math.sin(3 * c + 2 * a + Math.sin(a * 2)));
    return base.addScaledVector(n, Math.cos(c) * r * 0.75).add(V(0, Math.sin(c) * r * 1.15, 0));
  }, { wrap: true, colour: (s, t) => mix(colour, dark, 0.6 * (0.5 + 0.5 * Math.sin(3 * t * TAU + 2 * s * TAU + Math.sin(s * TAU * 2))) ** 3) }), null, 'cloth'));
  const end = (dx, len, turn) => {
    const m = mesh(grid(40, 34, (s, t) => { const q = s * 2 - 1, x = q * lerp(0.05, 0.13, t); return V(x + dx * t, -len * t - 0.11 * t * (1 - Math.abs(q)), 0.036 * Math.cos(q * 4.6) * (0.4 + t) + 0.05 * (1 - t)); }), (x, yy) => mix(dark, colour, clamp(0.2 - yy * 3.6)), 'cloth');
    m.rotation.z = turn; return m;
  };
  const g = group([end(-0.05, 0.31, -0.36), end(0.06, 0.27, 0.42), mesh(sph(1, 40, 26).scale(0.1, 0.092, 0.075), (x, yy) => mix(colour, dark, 0.5 * (0.5 + 0.5 * Math.sin(x * 70)) ** 2), 'cloth', { p: [0, 0, 0.055] })]);
  g.position.copy(b.front(0, -1.405, 0.1)); g.rotation.x = -0.18;
  all.push(g);
}

const linen = (w) => (a, y) => mix(w, SHADE, 0.6 * ramp(-1.7, -2.1, y) + 0.3 * (0.5 + 0.5 * Math.sin(a * 6 + y * 11)) ** 3 * ramp(-1.5, -1.75, y));

function jacketB(p, all) {
  const b = p.fit, w = 0xf7f2e8;
  all.push(b.trunk(linen(w), { y0: -1.2 }));
  for (const s of [-1, 1]) all.push(b.sleeve(s, w));
  all.push(...b.armhole(0.014, YELLOW));
  all.push(b.panel(-2.35, -1.3, () => -0.14, () => 0.17, 0.028, w, { roll: 0.1 }));
  all.push(b.seam([[0.165, -1.3], [0.17, -1.5], [0.17, -1.8], [0.17, -2.2]], 0.0165, YELLOW, 'cloth', 0.026));
  for (const y of [-1.45, -1.6, -1.75, -1.9]) all.push(b.pin(button(0.046, YELLOW), 0.02, y, 0.032));
  collar(p, all, w, YELLOW, { gap: 0.17, r: 0.02 });
  all.push(b.panel(-2.1, -1.74, () => 0.44, () => 0.8, 0.02, darken(w, 0.04), { roll: 0.08 }), b.seam([[0.45, -1.745], [0.62, -1.75], [0.79, -1.745]], 0.0145, YELLOW, 'cloth', 0.024));
}

function jacketA(p, all) {
  const b = p.fit, w = 0xfdfaf4, x = through([[-2.35, 0.34], [-1.8, 0.4], [-1.5, 0.5], [-1.36, 0.47], [-1.27, 0.4]]);
  all.push(b.trunk(linen(w), { y0: -1.2 }));
  for (const s of [-1, 1]) all.push(b.sleeve(s, w));
  all.push(...b.armhole(0.014, RED));
  all.push(b.panel(-2.35, -1.27, (y) => -x(y), (y) => x(y), 0.036, (q, y) => mix(w, SHADE, 0.55 * ramp(-1.7, -2.1, y)), { roll: 0.05 }));
  for (const s of [-1, 1]) {
    all.push(b.seam(Array.from({ length: 11 }, (_, i) => { const y = lerp(-1.28, -2.3, i / 10); return [s * x(y), y]; }), 0.019, RED, 'cloth', 0.03));
    for (const y of [-1.55, -1.7, -1.85]) all.push(b.pin(button(0.05, RED), s * (x(y) - 0.13), y, 0.04));
  }
  collar(p, all, w, RED, { gap: 0.3, r: 0.02 });
}

/* ------------------------------------------- the highest grade: guochao */

const TW = 2048, TH = 1024, PX = TW / TAU; // canvas of the trunk: one turn wide, y -1.1 .. -2.2 high
const cx = (a) => TW / 2 + a * PX, cy = (y) => ((-1.1 - y) / 1.1) * TH;

function embroidered(paint, w = TW, h = TH) {
  const make = () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }, colour = make(), mask = make(), c = colour.getContext('2d'), m = mask.getContext('2d');
  m.fillStyle = '#00c000'; m.fillRect(0, 0, w, h); // green = roughness, blue = metal
  // everything golden is drawn twice: on the picture and on the map of the metal
  const both = (fn) => { fn(c); m.save(); for (const x of [m]) { x.fillStyle = x.strokeStyle = '#0050c8'; x.__mask = true; fn(new Proxy(x, { set: (o, k, v) => { if (k !== 'fillStyle' && k !== 'strokeStyle') o[k] = v; return true; }, get: (o, k) => (typeof o[k] === 'function' ? o[k].bind(o) : o[k]) })); } m.restore(); };
  paint(c, both, m);
  const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t; };
  const map = tex(colour, true), metal = tex(mask, false);
  return new THREE.MeshStandardMaterial({ map, metalnessMap: metal, roughnessMap: metal, metalness: 1, roughness: 0.75, bumpMap: metal, bumpScale: 0, emissiveMap: map, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.1, side: THREE.DoubleSide });
}

// A cloud of three curls with a tail, the size of r, on a canvas (gold thread).
function cloud(c, x, y, r, flip = 1, turn = 0, w = 0.13) {
  c.save(); c.translate(x, y); c.rotate(turn); c.scale(flip, 1); c.lineWidth = r * w; c.lineCap = 'round';
  const curl = (px, py, q, a0, dir) => { c.beginPath(); for (let i = 0; i <= 34; i++) { const t = i / 34, a = a0 + dir * t * 7.6, k = q * (1 - 0.8 * t); const X = px + Math.cos(a) * k, Y = py + Math.sin(a) * k; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.stroke(); };
  curl(0, -r * 0.3, r * 0.48, Math.PI * 0.75, 1); curl(r * 0.62, r * 0.05, r * 0.36, Math.PI * 1.0, 1); curl(-r * 0.6, r * 0.05, r * 0.36, Math.PI * 0.0, -1);
  c.beginPath(); c.moveTo(-r * 0.95, r * 0.22); c.bezierCurveTo(-r * 0.5, r * 0.62, r * 0.5, r * 0.62, r * 0.96, r * 0.22); c.stroke();
  c.beginPath(); c.moveTo(r * 0.75, r * 0.48); c.bezierCurveTo(r * 1.2, r * 0.6, r * 1.5, r * 0.35, r * 1.9, r * 0.5); c.stroke();
  c.restore();
}
const pathOf = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), false, 'centripetal');
// A tapering ribbon between two sides of a path: fills a polygon.
function ribbon(c, curve, half, n = 90) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) { const t = i / n, p = curve.getPoint(t), d = curve.getTangent(t), h = half(t); L.push([p.x - d.y * h, p.y + d.x * h]); R.unshift([p.x + d.y * h, p.y - d.x * h]); }
  c.beginPath(); [...L, ...R].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
}
/** A dragon winding along pts (canvas), its head at the end. */
function dragon(c, both, pts, w, dark) {
  const curve = pathOf(pts), half = (t) => w * (0.25 + 0.75 * Math.sin(Math.PI * clamp(0.1 + t * 0.62))), gold = c.createLinearGradient(0, 0, 0, TH);
  gold.addColorStop(0, '#ffe08a'); gold.addColorStop(1, '#f0a21c');
  both((x) => {
    x.fillStyle = hex(0xf6b332);
    // fins along the back
    for (let i = 3; i < 60; i++) { const t = i / 62, p = curve.getPoint(t), d = curve.getTangent(t), h = half(t), k = h * 0.75; x.beginPath(); x.moveTo(p.x + d.y * h - d.x * k * 0.5, p.y - d.x * h - d.y * k * 0.5); x.lineTo(p.x + d.y * (h + k) - d.x * k * 0.9, p.y - d.x * (h + k) - d.y * k * 0.9); x.lineTo(p.x + d.y * h + d.x * k * 0.5, p.y - d.x * h + d.y * k * 0.5); x.fill(); }
    x.fillStyle = hex(0xffc84a); ribbon(x, curve, half);
  });
  // scales and a pale belly
  c.strokeStyle = dark; c.lineWidth = w * 0.13;
  for (let i = 2; i < 74; i++) { const t = i / 78, p = curve.getPoint(t), d = curve.getTangent(t), h = half(t); for (const q of i % 2 ? [-0.5, 0.35] : [-0.1, 0.75]) { const X = p.x - d.y * h * q, Y = p.y + d.x * h * q, a = Math.atan2(d.y, d.x); c.beginPath(); c.arc(X, Y, h * 0.42, a - 1.2, a + 1.2); c.stroke(); } }
  // legs with claws
  both((x) => { x.strokeStyle = hex(0xffc84a); x.lineCap = 'round'; for (const [t, s] of [[0.36, 1], [0.7, -1]]) { const p = curve.getPoint(t), d = curve.getTangent(t), n = [-d.y * s, d.x * s], j = [p.x + n[0] * w * 2.1 - d.x * w * 0.8, p.y + n[1] * w * 2.1 - d.y * w * 0.8]; x.lineWidth = w * 0.62; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(...j); x.stroke(); x.lineWidth = w * 0.3; for (const a of [-0.9, -0.2, 0.5]) { const e = Math.atan2(n[1], n[0]) + a; x.beginPath(); x.moveTo(...j); x.lineTo(j[0] + Math.cos(e) * w * 1.15, j[1] + Math.sin(e) * w * 1.15); x.stroke(); } } });
  // the head, in the direction of the end
  const p = curve.getPoint(1), d = curve.getTangent(1);
  both((x) => {
    x.save(); x.translate(p.x, p.y); x.rotate(Math.atan2(d.y, d.x)); if (d.x < 0) x.scale(1, -1); x.scale(w, w); x.fillStyle = hex(0xffd35c); x.strokeStyle = hex(0xffd35c); x.lineCap = 'round';
    x.beginPath(); x.moveTo(-1.2, -1); x.bezierCurveTo(-0.2, -2.0, 1.2, -1.5, 1.7, -1.0); x.bezierCurveTo(2.4, -1.2, 3.2, -0.9, 3.3, -0.35); x.bezierCurveTo(2.7, -0.1, 2.2, 0.0, 1.5, 0.15); x.lineTo(2.7, 0.75); x.bezierCurveTo(2.2, 1.3, 1.0, 1.35, 0.2, 1.0); x.lineTo(-1.2, 1.0); x.closePath(); x.fill();
    x.lineWidth = 0.42; for (const [a, b, e, f, g, h] of [[-0.1, -1.4, -1.2, -2.6, -2.7, -2.5], [-0.7, -1.1, -2.0, -1.7, -3.2, -1.3]]) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(e, f, g, h); x.stroke(); }
    x.lineWidth = 0.34; for (const [e, f, g, h] of [[-1.4, 1.6, -2.8, 1.2], [-0.6, 2.2, -2.0, 2.4], [0.5, 2.0, -0.6, 3.2]]) { x.beginPath(); x.moveTo(0, 0.9); x.quadraticCurveTo(e, f, g, h); x.stroke(); }
    x.lineWidth = 0.22; x.beginPath(); x.moveTo(2.9, -0.6); x.bezierCurveTo(4.6, -1.6, 4.4, -3.0, 5.6, -2.8); x.stroke(); x.beginPath(); x.moveTo(2.8, -0.3); x.bezierCurveTo(4.4, 0.4, 4.4, 1.6, 5.4, 1.5); x.stroke();
    x.restore();
  });
  c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(d.y, d.x)); if (d.x < 0) c.scale(1, -1); c.scale(w, w); c.fillStyle = dark; c.beginPath(); c.ellipse(0.95, -0.75, 0.34, 0.2, 0.3, 0, TAU); c.fill(); c.lineWidth = 0.16; c.strokeStyle = dark; c.beginPath(); c.moveTo(0.2, 0.35); c.lineTo(1.5, 0.12); c.stroke(); c.restore();
}
/** Plumes of a phoenix: long feathers from one point, each with an eye at its end. */
function phoenix(c, both, [x0, y0], plumes, w, dark, eye) {
  for (const pts of plumes) {
    const curve = pathOf([[x0, y0], ...pts]);
    both((x) => { x.fillStyle = hex(0xffc84a); ribbon(x, curve, (t) => w * (0.2 + 0.55 * t) * (t > 0.93 ? Math.sqrt(1 - ((t - 0.93) / 0.07) ** 2) + 0.05 : 1)); x.strokeStyle = hex(0xffc84a); x.lineCap = 'round'; x.lineWidth = w * 0.24; for (let i = 5; i < 26; i++) { const t = i / 28, p = curve.getPoint(t), d = curve.getTangent(t); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - d.y * s * w * 1.35 * t - d.x * w * 0.9, p.y + d.x * s * w * 1.35 * t - d.y * w * 0.9); x.stroke(); } } });
    const e = curve.getPoint(0.93); c.fillStyle = dark; c.beginPath(); c.arc(e.x, e.y, w * 0.52, 0, TAU); c.fill(); c.fillStyle = eye; c.beginPath(); c.arc(e.x, e.y, w * 0.3, 0, TAU); c.fill();
  }
}

/** Black or deep red silk: a cloud collar in the other colour, edged in gold; a dragon or a phoenix over one shoulder. */
function jacketS(p, all) {
  const b = p.fit, night = p.silk !== 'red', base = night ? 0x17141c : 0x7c0f16, other = night ? 0x9c141a : 0x17141c, dark = hex(darken(base, 0.35));
  // the edge of the cloud collar: four ruyi heads, in front, behind and on the shoulders
  const edge = (a) => { const q = ((a / (Math.PI / 2)) % 1 + 1.5) % 1 - 0.5, k = Math.abs(q) * 2; return -1.33 - 0.21 * (0.62 + 0.38 * Math.cos(k * Math.PI)) - 0.1 * bell(q / 0.055) + 0.06 * bell((k - 0.62) / 0.12) - 0.1 * Math.max(0, Math.cos(a)); };
  const m = embroidered((c, both) => {
    c.fillStyle = hex(base); c.fillRect(0, 0, TW, TH);
    // damask: clouds a shade lighter than the silk
    c.strokeStyle = hex(lighten(base, night ? 0.09 : 0.1)); for (let j = 0; j < 9; j++) for (let i = 0; i < 16; i++) cloud(c, (i + (j % 2) * 0.5) * TW / 16, 40 + j * 118, 38, (i + j) % 2 ? 1 : -1, 0, 0.16);
    const F = (list) => list.map(([a, y]) => [cx(a), cy(y)]);
    if (p.woman) phoenix(c, both, F([[1.35, -1.52]])[0], [F([[0.95, -1.78], [0.62, -1.98], [0.3, -2.02]]), F([[1.1, -1.88], [0.82, -2.1], [0.5, -2.17]]), F([[0.9, -1.68], [0.5, -1.82], [0.18, -1.82]])], 30, dark, night ? '#d8262a' : '#1fa08a');
    else dragon(c, both, F([[1.6, -1.98], [1.32, -1.9], [1.16, -1.66], [0.92, -1.68], [0.74, -1.86], [0.5, -1.8], [0.4, -1.68]]), 30, dark);
    both((x) => { x.strokeStyle = hex(0xf6b332); for (const [a, y, r, f, t] of [[-0.62, -1.93, 60, 1, 0], [-1.05, -1.8, 46, -1, 0.2], [-0.3, -2.08, 40, 1, 0], [-1.4, -1.98, 50, 1, 0]]) cloud(x, cx(a), cy(y), r, f, t, 0.17); });
    // the collar over it
    const line = (k) => { const pts = []; for (let i = 0; i <= 400; i++) { const a = (i / 400 - 0.5) * TAU; pts.push([cx(a), cy(edge(a) + k)]); } return pts; }, draw = (x, pts, close) => { x.beginPath(); pts.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); if (close) { x.lineTo(TW, 0); x.lineTo(0, 0); x.closePath(); } };
    c.fillStyle = hex(other); draw(c, line(0), true); c.fill();
    both((x) => { x.strokeStyle = hex(0xffc23c); x.lineJoin = 'round'; x.lineWidth = 21; draw(x, line(0)); x.stroke(); x.strokeStyle = hex(0xf0a828); x.lineWidth = 6; draw(x, line(0.045)); x.stroke(); });
    both((x) => { x.strokeStyle = hex(0xffc84a); for (const a of [0, -Math.PI / 2, Math.PI / 2, Math.PI]) cloud(x, cx(a), cy(-1.47 - 0.07 * Math.max(0, Math.cos(a))), 46, 1, 0, 0.15); for (const a of [-0.8, 0.8, -2.36, 2.36]) cloud(x, cx(a), cy(-1.385), 26, Math.sign(a), 0, 0.17); });
  });
  const uv = (s, t) => [s, 1 - (-1.1 - lerp(-1.2, -2.35, t)) / 1.1];
  const trunk = b.trunk(0xffffff, { y0: -1.2, uv }); trunk.material = m; all.push(trunk);
  // sleeves: a band of waves in gold
  const sm = embroidered((c, both) => {
    c.fillStyle = hex(base); c.fillRect(0, 0, 1024, 1024); c.strokeStyle = hex(lighten(base, night ? 0.09 : 0.1)); for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) cloud(c, (i + (j % 2) * 0.5) * 170, 60 + j * 128, 44, 1, 0, 0.16);
    both((x) => { x.strokeStyle = hex(0xf6b332); for (const [u, v, r, f] of [[200, 330, 62, 1], [420, 420, 48, -1], [60, 440, 48, -1], [760, 340, 60, 1], [600, 330, 40, -1]]) cloud(x, u, v, r, f, 0, 0.17); });
  }, 1024, 1024);
  for (const s of [-1, 1]) { const v = b.sleeve(s, 0xffffff, { uv: (a, t) => [a, 1 - t], puff: 1.02 }); v.material = sm; all.push(v); }
  all.push(...b.armhole(0.02, GOLD, 'gold'));
  // it closes to one side, with buttons of gold; the collar of black and gold round the neck
  const x = through([[-2.35, -0.24], [-1.8, -0.26], [-1.62, -0.28]]);
  all.push(b.seam(Array.from({ length: 8 }, (_, i) => { const y = lerp(-1.66, -2.3, i / 7); return [x(y), y]; }), 0.02, GOLD, 'gold', 0.012));
  for (const y of [-1.76, -1.92]) all.push(b.pin(button(0.052, GOLD, 'gold'), x(y) + 0.12, y, 0.02), b.pin(button(0.052, GOLD, 'gold'), x(y) - 0.12, y, 0.02));
  const at = collar(p, all, other, GOLD, { gap: 0.13, high: 0.25, r: 0.026, kind: 'gold', cloth: 'silk', lean: 0.03 });
  all.push(mesh(tube(Array.from({ length: 41 }, (_, i) => at(lerp(0.13, TAU - 0.13, i / 40), 0.0, 0.02)), 0.024, { radial: 12, steps: 260 }), GOLD, 'gold'));
  for (const s of [-1, 1]) for (const k of [0.35, 0.85, 1.4]) { const q = at(s * k, 0.52, 0.03), o = mesh(sph(1, 20, 14).scale(0.034, 0.034, 0.02), GOLD, 'gold', { p: [q.x, q.y, q.z] }); all.push(o); }
  // the clasp at the throat: a plate of gold with a red stone
  const q = b.front(0, -1.36, 0.06), clasp = group([mesh(lathe([[0, 0], [0.1, 0], [0.105, 0.02], [0.085, 0.035], [0.07, 0.024], [0, 0.03]], 48).rotateX(Math.PI / 2), GOLD, 'gold'), mesh(sph(1, 30, 20).scale(0.052, 0.052, 0.04), night ? 0xd31f26 : 0x18a58a, 'gloss', { p: [0, 0, 0.03] })]);
  clasp.position.copy(q); clasp.rotation.x = -0.25; all.push(clasp);
}

/** The clothes of a grade: an array of meshes standing under the head. */
export function clothesOf(p, grade, head) {
  p.fit = bodyOf(p.body);
  const all = [neckOf(p, head)];
  if (grade === 0) tshirt(p, all, p.shirt);
  if (grade === 1) { tshirt(p, all, lighten(p.shirt, 0.3)); apron(p, all, GREEN, 0xe9f7d8); }
  if (grade === 2) jacketB(p, all);
  if (grade === 3) { jacketA(p, all); scarf(p, all, RED); }
  if (grade === 4) jacketS(p, all);
  return all;
}

/* ------------------------------------------------------------------ hats */

/** The frame of a hat: its axis leans back, it sits where the hair is R wide. In it y is up, 0 = the middle of the head. */
function perch(head, { tilt = -0.22, roll = -0.04, R = 0.8, y = 0.44, deep = 1.12 } = {}) {
  const g = new THREE.Group(); g.position.set(0, 0.13, -0.08); g.rotation.set(tilt, 0, roll, 'ZXY');
  return { g, R, y, deep };
}
function band(h, height, colour, { kind = 'cloth', bulge = 0.012, out = 0 } = {}) {
  const { R, y } = h;
  h.g.add(mesh(grid(220, 24, (s, t) => { const a = s * TAU, k = t * 2 - 1, r = R + 0.03 + out + bulge * (1 - k * k) - 0.05 * Math.abs(k) ** 10; return V(Math.sin(a) * r, y + height * t, Math.cos(a) * r * h.deep); }, { wrap: true }), colour, kind));
}
const piping = (h, at, r, colour, kind = 'cloth', out = 0.03) => h.g.add(mesh(tube(Array.from({ length: 60 }, (_, i) => { const a = i / 60 * TAU; return V(Math.sin(a) * (h.R + out), h.y + at, Math.cos(a) * (h.R + out) * h.deep); }), r, { closed: true, steps: 240, radial: 12 }), colour, kind));
/** White cloth gathered into the band: prof = [[share of R, height], ...]; folds = pleats round it. */
function crown(h, prof, { folds = 22, depth = 0.05, top = 0.09, from = 0, seed = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(prof.map(([r, y]) => V(r, y, 0)), false, 'centripetal'), A = (a) => Math.abs(Math.cos((a * folds) / 2 + 0.25 * Math.sin(a * 2 + seed))) ** 0.6 - 0.62;
  const lump = (a) => 0.045 * Math.sin(a * 3 + seed * 2) + 0.03 * Math.sin(a * 5 + seed);
  h.g.add(mesh(grid(900, 110, (s, t) => {
    const a = s * TAU, q = curve.getPointAt(t), k = ramp(0.35, 0.75, t), fade = 1 - ramp(0.8, 1, t) * 0.85, r = h.R * q.x * (1 + (lerp(depth, top, k) * A(a) * ramp(0, 0.06, t) + lump(a) * k) * fade);
    return V(Math.sin(a) * r, h.y + from + q.y + (0.06 * A(a) + lump(a)) * k * fade, Math.cos(a) * r * h.deep);
  }, { wrap: true, colour: (s, t) => mix(0xfffdf9, 0xc9bdb6, clamp(0.85 * (0.36 - A(s * TAU)) * ramp(0, 0.05, t) + 0.35 * (1 - ramp(0, 0.12, t)))) }), null, 'cloth'));
}

const SCARF = through([[0, 0.5], [0.5, 0.45], [1.0, 0.28], [1.5, 0.06], [2.1, -0.16], [Math.PI, -0.4]]);
function headscarf(p, head, all, colour, print) {
  // a cook's headscarf: tight over the hair, tied behind one ear
  const lift = p.scarf ?? 0.12, L = (u) => SCARF(Math.abs(u)), knot = [2.25, -0.2];
  const fold = (u, v) => { const du = u - knot[0], dv = v - knot[1] - 0.06; return Math.sin(11 * Math.atan2(dv, du * 0.8) + 2 * Math.sin(du * 2)) * ramp(2.6, 0.5, Math.abs(du)); };
  const c = new THREE.Color(), base = new THREE.Color(colour), dk = new THREE.Color(darken(colour, 0.5)), pr = new THREE.Color(print);
  all.push(mesh(grid(700, 240, (s, t) => { const u = Math.PI * (1 - 2 * s), end = L(u), v = lerp(Math.PI / 2 - 0.002, end, t), k = t > 0.965 ? Math.sqrt(Math.max(0, 1 - ((t - 0.965) / 0.035) ** 2)) : 1; return head.at(u, v, lift * (0.35 + 0.65 * k) + 0.012 * fold(u, v) * ramp(0.1, 0.4, t) + 0.02 * bell((v - L(u) - 0.1) / 0.07)); }, { wrap: true, colour: (s, t) => {
    const u = Math.PI * (1 - 2 * s), v = lerp(Math.PI / 2, L(u), t), e = v - L(u);
    c.copy(base).lerp(dk, 0.42 * clamp(-fold(u, v) * 0.8) + 0.3 * bell((e - 0.19) / 0.02));
    for (const [at, w] of [[0.075, 0.015], [0.125, 0.007]]) c.lerp(pr, 0.92 * (1 - ramp(w, w + 0.006, Math.abs(e - at))));
    return c.getHex();
  } }), null, 'cloth'));
  const tail = (dir, len, w, wave) => mesh(grid(34, 50, (s, t) => { const x = s * 2 - 1, half = w * (0.3 + 0.7 * smooth(t * 1.6)), n = V(-dir.y, dir.x, 0).normalize(); return dir.clone().multiplyScalar(t * len).addScaledVector(n, x * half * (1 - 0.25 * ramp(0.8, 1, t) * (x > 0 ? 1 : 0))).add(V(0, -0.2 * t * t, 0.045 * Math.sin(x * 3 + wave) + 0.06 * Math.sin(t * 5 + wave))); }), (x, y, z) => mix(colour, darken(colour, 0.4), clamp(-z * 5 + 0.15)), 'cloth');
  const g = group([tail(V(0.9, 0.12, -0.2), 0.46, 0.1, 0.3), tail(V(0.62, -0.72, 0), 0.5, 0.1, 1.7), mesh(sph(1, 30, 20).scale(0.09, 0.085, 0.08), darken(colour, 0.1), 'cloth')]);
  g.position.copy(head.at(knot[0] - 0.35, knot[1] + 0.1, lift + 0.03)); g.rotation.y = 0.35; all.push(g);
}

/** What a grade wears on the head: an array of meshes in the space of the head. The highest wears its headpiece in the hair (hair.js). */
/** Presses hair that would come through a headscarf or a hat of this grade in under it. */
export function tuckUnder(list, p, grade, head) {
  if (!grade || grade === 4) return;
  const h = grade > 1 && perch(head, { ...HATS[grade], ...p.hat }), back = h && (h.g.updateMatrix(), h.g.matrix.clone().invert()), into = h && h.g.matrix, q = V(0, 0, 0);
  for (const m of list) {
    if (!m.isMesh) continue;
    const pos = m.geometry.attributes.position; m.updateMatrix();
    const own = m.matrix, inv = own.clone().invert(); let moved = false;
    for (let i = 0; i < pos.count; i++) {
      q.fromBufferAttribute(pos, i).applyMatrix4(own);
      if (h) { q.applyMatrix4(back); const r = Math.hypot(q.x, q.z / h.deep), most = h.R - 0.02 + 0.03 * ramp(h.y + 0.06, h.y, q.y); if (q.y < h.y - 0.01 || r < most) continue; q.x *= most / r; q.z *= most / r; q.y = Math.min(q.y, h.y + 0.25); q.applyMatrix4(into); }
      else { const [u, v, lift] = head.where(q); if (v < SCARF(Math.abs(u)) - 0.01 || lift < 0.075) continue; q.copy(head.at(u, v, 0.075)); }
      q.applyMatrix4(inv); pos.setXYZ(i, q.x, q.y, q.z); moved = true;
    }
    if (moved) { pos.needsUpdate = true; m.geometry.computeVertexNormals(); }
  }
}
const HATS = { 2: { R: 0.77, y: 0.37, tilt: -0.2 }, 3: { R: 0.75, y: 0.41, tilt: -0.2 } };

export function hatOf(p, grade, head) {
  const all = [], fit = p.hat ?? {};
  if (grade === 1) headscarf(p, head, all, GREEN, 0xd9f2b8);
  if (grade === 2) {
    const h = perch(head, { ...HATS[2], ...fit });
    crown(h, [[0.98, 0], [1.005, 0.16], [1.0, 0.27], [0.9, 0.335], [0.6, 0.36], [0.3, 0.365], [0.001, 0.365]], { folds: 26, depth: 0.028, top: 0.03, from: 0.15 });
    band(h, 0.19, YELLOW); piping(h, 0.19, 0.013, 0xffe9a8, 'cloth', 0.024);
    all.push(h.g);
  }
  if (grade === 3) {
    const h = perch(head, { ...HATS[3], ...fit });
    crown(h, [[0.97, 0], [0.985, 0.19], [1.03, 0.26], [1.1, 0.325], [1.14, 0.365], [1.07, 0.42], [0.82, 0.45], [0.4, 0.455], [0.001, 0.445]], { folds: 24, depth: 0.05, top: 0.1, from: 0.2 });
    band(h, 0.24, RED); piping(h, 0.24, 0.014, 0xfff3e4, 'cloth', 0.026); piping(h, 0.0, 0.014, 0xfff3e4, 'cloth', 0.026);
    all.push(h.g);
  }
  return all;
}
