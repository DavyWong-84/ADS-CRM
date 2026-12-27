// Dev-only: hair for the portraits of the staff, built from combed shells and large locks. A sheet of locks is laid
// between a few guide curves; points are [yaw, elevation, height over the skull] or free ones in space (V).
import { THREE, V, lerp, clamp, TAU, smooth, ramp, bell, through, mesh, group, grid, tube, mix, darken, lighten, sph, lathe, rng, lockGeo, hairTone, pointed, rounded, belly } from './sculpt.js';

export const GOLD = 0xffb52a;
const curveOf = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');

export class Hair {
  constructor(head, colour, { seed = 1, shine = 0.13 } = {}) { this.head = head; this.colour = colour; this.shine = shine; this.R = rng(seed); this.list = []; }
  add(...m) { this.list.push(...m.flat()); return this; }
  at(p) { return p.isVector3 ? p.clone() : this.head.at(p[0], p[1], p[2] ?? 0); }
  tone(o = {}) { return hairTone(o.colour ?? this.colour, { shine: this.shine, ...o }); }

  /** Short hair lying on the skull down to line(|u|, side): pad = thickness, grain = how many combed furrows. */
  shell(line, { pad = 0.05, grain = 60, depth = 0.008, part = null, edge = 0.09, colour = this.colour, top = Math.PI / 2 - 0.002, fade = 0, root = 0.45 } = {}) {
    const L = Array.isArray(line) ? ((f) => (u) => f(Math.abs(u)))(through(line)) : line, P = typeof pad === 'function' ? pad : () => pad, { head } = this, dark = darken(colour, 0.45), light = lighten(colour, this.shine);
    const furrow = (u, q) => (part == null ? 0.6 * Math.cos(u * grain + 1.6 * Math.sin(u * 7)) + 0.4 * Math.cos(u * grain * 2.3 + 2 * Math.sin(u * 5)) : 0.6 * Math.cos(Math.atan2(q.z + 0.2, q.y + 0.2) * grain * 0.7 + 1.6 * Math.sin(q.x * 7)) + 0.4 * Math.cos(Math.atan2(q.z + 0.2, q.y + 0.2) * grain * 1.5));
    return this.add(mesh(grid(560, 130, (s, t) => {
      const u = Math.PI * (1 - 2 * s), end = L(u), v = lerp(top, end, t), q = head.at(u, v), k = t > 1 - edge ? Math.sqrt(Math.max(0, 1 - ((t - 1 + edge) / edge) ** 2)) : 1, seam = part == null ? 1 : 1 - 0.75 * bell((q.x - part) / 0.028) * (q.z > -0.4 ? 1 : 0);
      return head.at(u, v, P(u, v) * lerp(k, 1, 0.1) * seam + depth * k * furrow(u, q) * ramp(0.03, 0.25, t) - 0.03 * (1 - k));
    }, { wrap: true, colour: (s, t, q) => {
      const u = Math.PI * (1 - 2 * s), f = 0.5 - 0.5 * furrow(u, head.at(u, lerp(top, L(u), t)));
      let c = mix(colour, light, bell((t - 0.5) / 0.2)); c = mix(c, dark, root * ramp(0.7, 1, t) + (part == null ? 0 : 0.8 * bell((q.x - part) / 0.03)));
      c = mix(c, dark, f * 0.5 * ramp(0.03, 0.25, t));
      return fade ? mix(c, head.p.skin, fade * ramp(0.55, 1.0, t) * ramp(0.7, 1.2, Math.abs(u))) : c;
    } }), null, 'hair'));
  }

  /** One lock. */
  lock(pts, w, h, { tone, tip, tipFrom, streak, colour, root, ridges = 3, ...o } = {}) {
    const out = (q) => this.head.out(q);
    return this.add(mesh(lockGeo(pts.map((p) => this.at(p)), w, h, { out, ridges, tone: tone ?? this.tone({ tip, tipFrom, streak, colour, ridges, ...(root != null ? { root } : {}) }), ...o }), null, 'hair'));
  }

  /** n locks between guide curves [[points], ...]; each(k 0..1, i) -> { w, h, o } per lock; loose = how far they stray, ends = how uneven they end. */
  sheet(guides, n, w, h, { loose = 0.03, each, ends = 0.1, ...o } = {}) {
    const G = guides.map((g) => curveOf(g.map((p) => this.at(p)))), M = 7;
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? 0.5 : i / (n - 1), pts = [], r = this.R, stray = V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(2 * loose), long = 1 + (r() - 0.5) * 2 * ends;
      for (let j = 0; j <= M; j++) { const t = j / M, at = G.map((c) => c.getPoint(t)), q = at.length === 1 ? at[0] : curveOf(at).getPoint(k); pts.push(q.addScaledVector(stray, t * t)); }
      if (long < 1) pts[M].lerp(pts[M - 1], 1 - long); else pts[M].addScaledVector(pts[M].clone().sub(pts[M - 1]), long - 1);
      const e = each?.(k, i, r) ?? {}, scale = e.w ?? 1;
      this.lock(pts, typeof w === 'function' ? (t) => w(t) * scale : pointed(w * scale), typeof h === 'function' ? h : pointed(h * (e.h ?? 1), 0.5), { ...o, ...e.o, sway: (r() - 0.5) * 0.4 });
    }
    return this;
  }

  /** A plait along points: r = half its width, n = strands seen. */
  plait(pts, r, n, { tip = 0.55, tail = 0.3, tie = GOLD, tieKind = 'gold', colour = this.colour, out, flat = 0.8, streak } = {}) {
    const c = curveOf(pts.map((p) => this.at(p))), up = out ?? ((q) => this.head.out(q)), R = (t) => r * lerp(1, tip, t), end = 1 - tail * 0.5;
    for (let i = 0; i < n * 2; i++) {
      const s = i % 2 ? 1 : -1, t = (i / (n * 2)) * end, p = c.getPoint(t), d = c.getTangent(t), o = up(p); o.addScaledVector(d, -o.dot(d)).normalize();
      const x = new THREE.Vector3().crossVectors(d, o), k = R(t), at = (a, b, e) => p.clone().addScaledVector(d, a * k).addScaledVector(x, b * s * k).addScaledVector(o, e * k * flat);
      this.lock([at(-1.0, 0.95, -0.35), at(-0.35, 0.98, 0.35), at(0.45, 0.42, 0.72), at(1.15, -0.25, 0.45), at(1.6, -0.55, -0.2)], belly(k * 0.62, 0.3), belly(k * 0.5, 0.3), { out: () => o.clone().addScaledVector(x, s * 0.25), bend: 0, across: 20, steps: 26, tone: this.tone({ colour, ridges: 3, root: 0.45, at: 0.5, streak: streak != null && i % 6 === 0 ? streak : undefined }) });
    }
    const p = c.getPoint(end), q = c.getPoint(1), d = q.clone().sub(p).normalize(), o = up(p); o.addScaledVector(d, -o.dot(d)).normalize(); const k = R(end), x = new THREE.Vector3().crossVectors(d, o), L = p.distanceTo(q) * 1.6;
    for (const [a, b] of [[-0.55, 0], [0.55, 0], [0, 0.35], [0.1, -0.2]]) this.lock([p.clone().addScaledVector(d, -k * 0.2), p.clone().addScaledVector(d, L * 0.35).addScaledVector(x, a * k).addScaledVector(o, b * k), p.clone().addScaledVector(d, L * 0.8).addScaledVector(x, a * k * 0.8).addScaledVector(o, b * k), p.clone().addScaledVector(d, L * (1 + 0.1 * b)).addScaledVector(x, a * k * 0.2)], pointed(k * 0.55, 0.6), pointed(k * 0.45, 0.6), { out: () => o.clone(), bend: 0, colour, across: 18, steps: 24 });
    const ring = mesh(new THREE.TorusGeometry(k * 0.6, k * 0.24, 16, 40), tie, tieKind); ring.position.copy(p); ring.quaternion.setFromUnitVectors(V(0, 0, 1), d); ring.scale.z = 1.7;
    return this.add(ring);
  }

  /** A knot of hair at a place, r big, wound of locks. */
  bun(at, r, { dir = this.head.out(at), n = 5, colour = this.colour, flat = 0.85, streak } = {}) {
    const z = dir.clone().normalize(), x = new THREE.Vector3().crossVectors(V(0, 1, 0.01), z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
    const P = (a, q, e) => at.clone().addScaledVector(x, Math.cos(a) * q * r).addScaledVector(y, Math.sin(a) * q * r).addScaledVector(z, e * r * flat);
    this.add(mesh(sph(1, 40, 28).scale(r * 0.93, r * 0.93, r * 0.93 * flat), darken(colour, 0.4), 'hair', { p: at.toArray() }));
    for (let i = 0; i < n; i++) { const a = i / n * TAU, pts = []; for (let j = 0; j <= 6; j++) { const t = j / 6; pts.push(P(a + t * 2.7, lerp(1.0, 0.1, t ** 1.3), lerp(-0.15, 0.98, Math.sin(t * Math.PI / 2)))); } this.lock(pts, belly(r * 0.44, 0.5), belly(r * 0.2, 0.5), { out: (q) => q.clone().sub(at), bend: r * 1.1, across: 24, tone: this.tone({ colour, at: 0.35, streak: i % 3 === 0 ? streak : undefined }) }); }
    return this;
  }

  /** Curls: spirals of thick hair at [[u, v, lift, size, way], ...]. */
  curls(places, { colour = this.colour, tip, turns = 1.35 } = {}) {
    for (const [u, v, lift, size, way = 1] of places) {
      const at = u.isVector3 ? u : this.head.at(u, v, lift), z = this.head.out(at), a0 = this.R() * TAU, x = new THREE.Vector3().crossVectors(V(0, 1, 0.01), z).normalize(), y = new THREE.Vector3().crossVectors(z, x), pts = [];
      for (let j = 0; j <= 16; j++) { const t = j / 16, a = a0 + way * t * turns * TAU, q = size * lerp(1, 0.16, t ** 0.9); pts.push(at.clone().addScaledVector(x, Math.cos(a) * q).addScaledVector(y, Math.sin(a) * q).addScaledVector(z, size * lerp(-0.35, 0.55, Math.sin(t * Math.PI / 2)))); }
      const c = mix(colour, this.R() < 0.5 ? darken(colour, 0.2) : lighten(colour, 0.08), this.R());
      this.lock(pts, (t) => size * 0.46 * lerp(0.75, 1, smooth(t * 4)) * lerp(1, 0.6, t) * Math.sqrt(clamp((1 - t) * 9 + 0.05)), (t) => size * 0.44 * Math.sqrt(clamp((1 - t) * 9 + 0.05)), { out: () => z.clone(), bend: 0, ridges: 2, across: 18, steps: 60, tone: this.tone({ colour: c, ridges: 2, root: 0.5, at: 0.55, tip, tipFrom: 0.4 }) });
    }
    return this;
  }
}

/* ---------------------------------------------- headpieces of the S grade */

const curveClosed = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), true, 'centripetal');
const smoothShape = (pts, n = 120) => curveClosed(pts).getPoints(n).slice(0, -1).map((p) => [p.x, p.y]);
const mirror = (half) => [...half, ...half.slice().reverse().filter(([x]) => Math.abs(x) > 1e-6).map(([x, y]) => [-x, y])];
const plate = (outline, thick, colour = GOLD, kind = 'gold') => { const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.7, bevelSize: thick * 0.5, bevelSegments: 4, curveSegments: 20 }); g.deleteAttribute('uv'); return mesh(g, colour, kind); };

/** A flame over a ruyi cloud with a stone in it, about 2 r high, standing on y = 0 and facing +Z. */
export function emblem(r, stone = 0xd6212a) {
  return group([
    plate(smoothShape(mirror([[0, 2.0], [0.2, 1.5], [0.52, 1.05], [0.56, 0.6], [0.36, 0.25], [0, 0.1]]).map(([x, y]) => [x * r, y * r])), 0.05 * r),
    ...[-1, 1].map((s) => plate(smoothShape([[0.3, 0.1], [0.75, 0.25], [0.95, 0.75], [1.32, 1.15], [1.28, 0.6], [1.06, 0.12], [0.6, -0.1]].map(([x, y]) => [s * x * r, y * r])), 0.05 * r)),
    ...[-1, 1].map((s) => plate(smoothShape([[0.7, -0.02], [1.2, 0.05], [1.6, 0.42], [2.0, 0.5], [1.7, 0.02], [1.2, -0.22], [0.7, -0.2]].map(([x, y]) => [s * x * r, y * r])), 0.045 * r)),
    mesh(sph(1, 36, 24).scale(0.27 * r, 0.34 * r, 0.2 * r), stone, 'gloss', { p: [0, 0.66 * r, 0.1 * r] }),
    mesh(tube(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * TAU; return V(Math.cos(a) * 0.31 * r, 0.66 * r + Math.sin(a) * 0.38 * r, 0.1 * r); }), 0.05 * r, { closed: true, steps: 120 }), 0xffd777, 'gold'),
  ]);
}
/** A gold band across the forehead at elevation v, falling by dip toward the temples, with the emblem in the middle. */
export function circlet(head, { v = 0.44, dip = -0.1, lift = 0.05, r = 0.024, size = 0.12, stone, from = 1.55 } = {}) {
  const line = (k) => Array.from({ length: 41 }, (_, i) => { const u = lerp(-from, from, i / 40); return head.at(u, v + dip * (Math.abs(u) / 1.5) ** 2 + k, lift); });
  const e = emblem(size, stone), q = head.at(0, v - 0.05, lift + 0.03); e.position.copy(q); e.rotation.x = -0.42;
  return [mesh(tube(line(0), r, { steps: 260 }), GOLD, 'gold'), mesh(tube(line(0.055), r * 0.55, { steps: 260 }), 0xffd777, 'gold'), e];
}
/** A small crown round a knot of hair at `at` (r wide), open flames of gold in front of it. */
export function coronet(at, r, { stone, tilt = -0.25, high = 1 } = {}) {
  const ring = (y, q, w) => mesh(tube(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * TAU; return V(Math.sin(a) * r * q, y, Math.cos(a) * r * q); }), w, { closed: true, steps: 160 }), GOLD, 'gold');
  const g = group([ring(0, 1, r * 0.11), ring(r * 0.36, 1.04, r * 0.07), mesh(grid(120, 6, (s, t) => V(Math.sin(s * TAU) * r, t * r * 0.36, Math.cos(s * TAU) * r), { wrap: true }), 0xd98a12, 'gold')]);
  for (const [a, k] of [[0, 1], [0.95, 0.72], [-0.95, 0.72], [1.9, 0.55], [-1.9, 0.55]]) { const e = a === 0 ? emblem(r * 0.62 * high, stone) : plate(smoothShape(mirror([[0, 1.5], [0.2, 1.0], [0.42, 0.6], [0.36, 0.2], [0, 0]]).map(([x, y]) => [x * r * 0.8 * k, y * r * 0.8 * k * high])), 0.03 * r); e.position.set(Math.sin(a) * r * 1.03, r * 0.22, Math.cos(a) * r * 1.03); e.rotation.set(0.12, a, 0, 'YXZ'); g.add(e); }
  g.position.copy(at); g.rotation.x = tilt;
  return g;
}
/** A long gold hairpin from a to b with a flower of gold at b, beads hanging from it. */
export function hairpin(a, b, { r = 0.017, flower = 0.09, beads = 0, stone = 0xd6212a } = {}) {
  const d = b.clone().sub(a).normalize(), g = [mesh(tube([a, a.clone().lerp(b, 0.5), b], r, { radial: 12 }), GOLD, 'gold')], f = new THREE.Group();
  for (let i = 0; i < 6; i++) { const m = plate(smoothShape(mirror([[0, 1.0], [0.26, 0.72], [0.3, 0.4], [0.1, 0.08], [0, 0.05]]).map(([x, y]) => [x * flower * 1.4, y * flower])), 0.008); m.rotation.z = i / 6 * TAU; f.add(m); }
  f.add(mesh(sph(flower * 0.3, 24, 16), stone, 'gloss', { p: [0, 0, 0.02] })); f.position.copy(b); f.rotation.y = Math.atan2(d.x, d.z) * 0.4; g.push(f);
  for (let i = 0; i < beads; i++) { const last = i === beads - 1; g.push(mesh(sph(last ? 0.034 : 0.022, 18, 12), last ? stone : i % 2 ? 0xffd777 : GOLD, last ? 'gloss' : 'gold', { p: [b.x + 0.01 * i, b.y - 0.1 - i * 0.075, b.z + 0.02] })); }
  if (beads) g.push(mesh(tube([b, V(b.x + 0.01, b.y - 0.1 - beads * 0.075, b.z + 0.02)], 0.006, { radial: 8 }), GOLD, 'gold'));
  return g;
}
