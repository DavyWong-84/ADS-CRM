// Dev-only: the heads of the staff: young and old adults with a jaw, cheekbones, a nose, lips, eyes that lie in lids.
// The front of a head is a height field z(x, y) that is pushed and pulled by its features. What belongs to the person
// (shape, skin, nose, ears, thickness of the brows, spectacles, freckles, a beard) is the same in every grade; lids, gaze,
// slant of the brows and mouth are the look of the grade: 0 unsure, 1 eager, 2 steady, 3 bright and sure, 4 sharp and proud.
import { THREE, V, lerp, clamp, TAU, smooth, ramp, bell, softMax, fnOf, through, mesh, group, grid, tube, mix, darken, lighten, sph } from './sculpt.js';

const INK = 0x1d1214, SCLERA = 0xf7f1ea, RED = 0xd8493c, TOOTH = 0xfffaf0, MOUTH = 0x4a1218;
const SIDES = [-1, 1], AXIS = -0.06, EYE = { x: 0.305, y: -0.045, hw: 0.2, R: 0.22 };

/* ------------------------------------------------------- look of a grade */

// eye: up / low = how far the lids open, flat = how level the upper lid runs, tilt = the outer corner up, skew = the
// opening is higher outside; iris, gaze [x, y]; brow: [inner, middle, outer] height, per side; mouth: see lips()
export const LOOKS = [
  { up: 0.068, low: 0.074, flat: 2.6, tilt: -0.012, skew: -0.1, gaze: [0.03, -0.004], brow: () => [0.085, 0.045, -0.03], mouth: 'unsure' },
  { up: 0.126, low: 0.084, flat: 2.0, tilt: 0.006, skew: 0, gaze: [0, 0], brow: () => [0.03, 0.05, 0.005], mouth: 'eager' },
  { up: 0.084, low: 0.066, flat: 3.0, tilt: 0.012, skew: 0.05, gaze: [0, 0], brow: () => [-0.03, 0.0, -0.01], mouth: 'calm' },
  { up: 0.12, low: 0.056, flat: 2.2, tilt: 0.014, skew: 0.05, gaze: [0, 0.004], brow: (s) => (s > 0 ? [0.0, 0.09, 0.045] : [-0.02, 0.03, 0.0]), mouth: 'smile', cheeks: 0.03 },
  { up: 0.084, low: 0.052, flat: 2.6, tilt: 0.04, skew: 0.34, gaze: [0, 0.004], brow: (s) => (s > 0 ? [-0.075, 0.03, 0.075] : [-0.085, 0.0, 0.05]), mouth: 'proud', gold: true, frown: 0.03 },
];

/* ------------------------------------------------------------------ shape */

const SHAPE = {
  jaw: 1, chinW: 1, cheek: 1, long: 0.945, depth: 1,             // width of the jaw, the chin and the cheekbones, length of the lower face
  nose: { w: 0.88, long: 0.97, out: 0.84, hook: 0, wings: 0.8 }, brow: 0.35, hollow: 0.15, fold: 0.0, lips: 0.74, soft: 0.5, corner: 1, // brow: ridge; hollow: under the cheekbones; fold: nose to mouth
};

/** The head of person `p` with the look of `grade`: { face(x, y, lift), at(u, v, lift), out(p), build() }. */
export function headOf(p, grade) {
  const S = { ...SHAPE, ...p.shape, nose: { ...SHAPE.nose, ...p.shape?.nose } }, look = { ...LOOKS[grade], ...p.look?.[grade] }, E = { open: 1, ...EYE, ...p.eye }, N = S.nose;
  look.up *= E.open; look.low *= Math.sqrt(E.open);
  const my = -0.6 * S.long - 0.012, chin = -0.985 * S.long;
  const W = through([[chin - 0.08, 0.3 * S.chinW], [chin + 0.05, 0.415 * S.chinW], [chin + 0.17, 0.53 * lerp(S.chinW, S.jaw, 0.6)], [chin + 0.34, 0.625 * S.jaw], [-0.4, 0.69 * lerp(S.jaw, S.cheek, 0.6)], [-0.14, 0.725 * S.cheek], [0.16, 0.72], [0.4, 0.72]]);
  const F = through([[chin - 0.08, 0.74], [chin + 0.08, 0.77], [-0.6, 0.785], [-0.2, 0.8], [0.16, 0.835], [0.4, 0.835]]);
  const B = through([[-1, 0.5], [-0.6, 0.72], [-0.3, 0.8], [0.16, 0.88], [0.4, 0.88]]);
  const dome = (y) => (y <= 0.16 ? 1 : Math.sqrt(Math.max(0, 1 - ((y - 0.16) / 0.75) ** 2.15)));
  const n = (y) => lerp(2.12, 2.32, bell((y + 0.35) / 0.4));
  const wide = (y) => W(y) * dome(y), base = (x, y) => { const q = Math.abs(x) / Math.max(1e-4, wide(y)); return AXIS + F(y) * dome(y) * Math.max(0, 1 - q ** n(y)) ** (1 / n(y)); };

  // --- the eye: a ball under two lids
  const X = (x, s) => (x * s - E.x) / E.hw;
  const upper = (q) => E.y + look.tilt * q + look.up * (1 - Math.min(1, Math.abs(q)) ** look.flat) * (1 + look.skew * q) + (E.lift ?? 0) * q;
  const lower = (q) => E.y + look.tilt * q - look.low * (1 - Math.min(1, Math.abs(q)) ** 2) + (E.lift ?? 0) * q;
  const ballZ = base(E.x, E.y) - 0.062 - E.R, ball = (x, y, R) => { const d = R * R - (x - E.x) ** 2 - (y - E.y) ** 2; return d > 0 ? ballZ + Math.sqrt(d) : ballZ - 0.3; };

  // --- mouth: the line between the lips and how far it is open below it
  const mouth = MOUTHS[look.mouth](p.mouth ?? {}), mw = mouth.w * (p.mouth?.w ?? 1), mq = (x) => (x - (mouth.x ?? 0)) / mw;
  const midline = (x) => my + mouth.line(clamp(mq(x), -1.15, 1.15)), gape = (x) => { const q = mq(x); return Math.abs(q) >= 1 ? 0 : mouth.open(q); };

  const noseTip = -0.33 * N.long, noseH = through([[noseTip - 0.13, 0], [noseTip - 0.075, 0.09 * N.out], [noseTip, 0.235 * N.out], [noseTip + 0.12, 0.17 * N.out + 0.02 * N.hook], [-0.08, 0.115 * N.out + 0.035 * N.hook], [0.06, 0.062 * N.out], [0.2, 0.012], [0.3, 0]]);
  const noseW = through([[noseTip - 0.1, 0.085 * N.w], [noseTip, 0.098 * N.w], [noseTip + 0.12, 0.07 * N.w], [0.0, 0.062], [0.2, 0.09]]);
  const spot = (x, y, cx, cy, rx, ry, e = 2) => Math.exp(-((((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) ** (e / 2)));
  const push = (x, y) => {
    const a = Math.abs(x), s = x < 0 ? -1 : 1;
    let d = 0;
    d += -0.075 * spot(a, y, 0.29, 0.01, 0.2, 0.125);                                                       // sockets
    d += (0.028 + 0.05 * S.brow) * spot(a, y, 0.27, 0.185, 0.24, 0.075) + 0.02 * S.brow * spot(x, y, 0, 0.17, 0.12, 0.08) - (look.frown ?? 0) * spot(a, y, 0.075, 0.19, 0.022, 0.06); // brow ridge, frown
    d += noseH(y) * Math.exp(-((a / noseW(y)) ** 2.1)) + 0.03 * N.out * spot(x, y, 0, noseTip + 0.005, 0.062, 0.055);                                                      // nose
    d += 0.092 * N.wings * spot(a, y, 0.102 * N.w, noseTip - 0.035, 0.05, 0.05, 2.4) - 0.05 * spot(a, y, 0.053 * N.w, noseTip - 0.098, 0.03, 0.02);
    d += 0.05 * spot(x, y, 0, my, 0.3, 0.17) - 0.014 * spot(x, y, 0, my + 0.13, 0.03, 0.05);                     // the mouth stands out a little, philtrum
    d += 0.045 * spot(x, y, 0, chin + 0.09, 0.2 * S.chinW, 0.11) - 0.032 * spot(x, y, 0, my - 0.16, 0.15, 0.04);    // chin
    d += 0.032 * spot(a, y, 0.48 * S.cheek, -0.2, 0.22, 0.17) - 0.05 * S.hollow * spot(a, y, 0.5, -0.5, 0.15, 0.15) + (0.045 * S.soft + (look.cheeks ?? 0)) * spot(a, y, 0.42, -0.36, 0.24, 0.2); // cheeks
    const f = through2(a), k = S.fold + (mouth.fold ?? 0) * (S.fold > 0 ? 1 : 0.22);                                                       // from the nose to the corner of the mouth
    if (k && y < -0.3 && y > -0.78) { const off = a - f(y); d += k * (0.05 * bell((off - 0.045) / 0.05) - 0.05 * bell(off / 0.02)) * ramp(-0.31, -0.42, y) * ramp(-0.76, -0.62, y); }
    for (const l of mouth.dents ?? []) d -= l[2] * spot(x, y, l[0], my + l[1], 0.03, 0.055);
    return d;
  };
  const FOLD = through([[-0.8, 0.36], [-0.62, 0.33], [-0.45, 0.235], [-0.36, 0.165]]), through2 = () => FOLD;
  const lidThick = 0.03;
  const skinZ = (x, y) => {
    let z = base(x, y) + push(x, y);
    if (Math.abs(x) < 0.62 && Math.abs(y - E.y) < 0.3) {
      const a = Math.abs(x), s = x < 0 ? -1 : 1, q = X(x, s), r = Math.hypot((a - E.x) / (E.hw * 1.28), (y - E.y) / 0.215), lid = ball(a, y, E.R + lidThick), k = 1 - ramp(0.8, 1.12, r);
      if (k > 0) z = lerp(z, softMax(z, lid, 0.03), k);
      const crease = upper(q) + (p.crease ?? 0.05) * (1 - 0.4 * Math.min(1, Math.abs(q))) + 0.004;
      if (Math.abs(q) < 1.12 && p.crease !== 0) z -= 0.02 * bell((y - crease) / 0.013) * (1 - ramp(0.75, 1.12, Math.abs(q)));
      if (p.bags) z += 0.02 * p.bags * (bell((y - lower(q) + 0.065) / 0.03) - bell((y - lower(q) + 0.115) / 0.016)) * (1 - ramp(0.5, 1.05, Math.abs(q)));
      if (Math.abs(q) < 1 && y < upper(q) && y > lower(q)) z = Math.min(z, ball(a, y, E.R) - 0.035);                // the opening
    }
    const g = gape(x), m = midline(x);
    if (g > 0.004 && y < m + 0.004 && y > m - g - 0.004) z -= 0.2 * smooth(Math.min(1, g / 0.02));
    return z;
  };
  const face = (x, y, lift = 0, Z = skinZ) => {
    const z = Z(x, y); if (!lift) return V(x, y, z);
    const e = 4e-3, nx = -(base(x + e, y) - base(x - e, y)) / (2 * e), ny = -(base(x, y + e) - base(x, y - e)) / (2 * e);
    return V(x, y, z).addScaledVector(V(nx, ny, 1).normalize(), lift);
  };
  // the skin without holes: lips, brows and beards lie on it
  const plain = (x, y) => base(x, y) + push(x, y);

  // --- the skull that hair lies on: an egg, places on it are a yaw u and an elevation v
  const C = V(0, 0.13, -0.08), A = V(0.755, 0.79, 0.885);
  const at = (u, v, lift = 0) => { const c = Math.cos(v), p = V(A.x * Math.sin(u) * c, A.y * Math.sin(v), A.z * Math.cos(u) * c); if (lift) p.addScaledVector(V(p.x / A.x ** 2, p.y / A.y ** 2, p.z / A.z ** 2).normalize(), lift); return p.add(C); };
  const where = (q) => { const a = V((q.x - C.x) / A.x, (q.y - C.y) / A.y, (q.z - C.z) / A.z), l = a.length(); return [Math.atan2(a.x, a.z), Math.asin(clamp(a.y / l, -1, 1)), (l - 1) * 0.81]; };
  const out = (q) => V((q.x - C.x) / A.x ** 2, (q.y - C.y) / A.y ** 2, (q.z - C.z) / A.z ** 2).normalize();

  /* --------------------------------------------------------------- skin */
  const J = through([[0, chin], [0.32, chin + 0.008], [0.65, chin + 0.05], [0.95, chin + 0.115], [1.2, chin + 0.19 * S.corner], [1.42, chin + 0.28 * S.corner], [1.56, -0.42], [1.8, -0.36], [Math.PI, -0.45]]);
  function skull() {
    const rosy = p.blush ?? 0.3, NU = 620, NV = 560, T0 = 0.26, T1 = 0.86;
    const shape = (s, t) => {
      const q = 1 - 2 * s, a = Math.PI * (0.42 * q + 0.58 * q ** 3), j = J(Math.abs(a)), r = 0.075;
      let y, tuck = 0, inn = 0;
      if (t < T0) y = 0.16 + 0.75 * Math.cos(t / T0 * Math.PI / 2); else if (t < T1) y = lerp(0.16, j, (t - T0) / (T1 - T0));
      else { const k = (t - T1) / (1 - T1), f = Math.min(1, k * 2.2) * Math.PI / 2; y = j - r * Math.sin(f) + 0.12 * ramp(0.45, 1, k); inn = r * (1 - Math.cos(f)); tuck = 0.62 * ramp(0.4, 1, k); }
      const yy = Math.max(y, chin - 0.07), e = 2 / n(yy), w = wide(yy), c = Math.cos(a), sn = Math.sin(a), f = (c > 0 ? F(yy) : B(yy)) * dome(yy);
      const p3 = V(w * Math.sign(sn) * Math.abs(sn) ** e, y, f * Math.sign(c) * Math.abs(c) ** e);
      if (inn || tuck) { const l = Math.hypot(p3.x, p3.z), k = Math.max(0.05, (l - inn) / l * (1 - tuck)); p3.x *= k; p3.z *= k; }
      if (c > 0 && t <= T1 + 0.02) { const z0 = p3.z + AXIS, d = skinZ(p3.x, y) - base(p3.x, y); p3.z = z0 + d * ramp(0.0, 0.3, c) * (1 - ramp(T1, T1 + 0.02, t) * 0.0); } else { p3.z += AXIS; if (c > 0) p3.z += push(p3.x, yy) * (1 - ramp(T1, T1 + 0.09, t)) * ramp(0, 0.3, c); }
      return p3;
    };
    const lid = mix(p.skin, 0x9c4a3a, 0.24), warm = mix(p.skin, RED, 0.5), pale = lighten(p.skin, 0.12);
    const colour = (s, t, q) => {
      if (q.z < 0) return p.skin;
      const x = q.x, y = q.y, a = Math.abs(x), si = x < 0 ? -1 : 1;
      let c = p.skin;
      c = mix(c, pale, 0.5 * spot(x, y, 0, 0.42, 0.4, 0.22) + 0.35 * spot(x, y, 0, -0.1, 0.05, 0.22));
      c = mix(c, warm, rosy * spot(a, y, 0.47, -0.27, 0.2, 0.15) + (0.2 + rosy * 0.4) * spot(x, y, 0, noseTip - 0.01, 0.12, 0.08) + 0.14 * spot(x, y, 0, chin + 0.08, 0.15, 0.08));
      if (Math.abs(y - E.y) < 0.3 && a < 0.6) {
        const w = X(x, si), u = upper(w), l = lower(w);
        c = mix(c, lid, 0.75 * (y > u - 0.01 ? bell((y - u) / 0.06) : 0) * (1 - ramp(0.9, 1.3, Math.abs(w))) + 0.4 * bell((y - l + 0.02) / 0.035) * (1 - ramp(0.8, 1.2, Math.abs(w))));
        if (Math.abs(w) < 1 && y < u && y > l) c = mix(0x8a4a44, INK, 0.5);
      }
      c = mix(c, 0x4a1c18, 0.85 * spot(a, y, 0.053 * N.w, noseTip - 0.092, 0.03, 0.017, 3));
      c = mix(c, darken(p.skin, 0.34), 0.5 * spot(a, y, 0.15 * N.w, noseTip - 0.05, 0.018, 0.05));
      c = mix(c, lighten(mix(p.skin, 0xffe0c4, 0.3), 0.42), 0.5 * spot(x, y, 0.012, noseTip + 0.03, 0.03, 0.035) + 0.32 * spot(x, y, 0.008, noseTip + 0.17, 0.02, 0.12) + 0.26 * spot(a, y, 0.47, -0.15, 0.13, 0.035));
      if (p.beard) { const jaw = Math.min(1, Math.max(ramp(0.05, 0.0, y - lerp(my - 0.1, -0.2, ramp(0.24, 0.66, a)) + 0.0), 0)), lipY = my + 0.115 - 0.32 * a * a, tash = ramp(0.035, 0.0, Math.abs(y - lipY) - 0.012) * ramp(0.3, 0.24, a), side = ramp(0.07, 0.0, Math.abs(a - 0.275) - 0.028) * ramp(my + 0.1, my + 0.06, y) * ramp(my - 0.2, my - 0.1, y), grain = 0.94 + 0.06 * Math.sin(a * 150 + y * 46); c = mix(c, p.hair, 0.86 * grain * Math.max(jaw, tash, side)); }
      for (const [mx, my2, mr, mc, mk = 0.7] of p.marks ?? []) { const d = Math.hypot(x - mx, y - my2) / mr; if (d < 1.6) c = mix(c, mc, mk * (1 - ramp(0.7, 1.25, d))); }
      if (p.shadow) c = mix(c, p.shadow[0], p.shadow[1] * ramp(-0.36, -0.55, y - 0.35 * Math.max(0, a - 0.3)) * (1 - 0.0 * a) * (1 - 0.5 * spot(x, y, 0, my, 0.2, 0.05)));
      const g = gape(x), m = midline(x);
      if (g > 0.004 && y < m + 0.01 && y > m - g - 0.01) c = MOUTH;
      return c;
    };
    return mesh(grid(NU, NV, shape, { wrap: true, colour }), null, 'skin');
  }

  /* --------------------------------------------------------------- eyes */
  function eyes() {
    const all = [], iris = look.gold ? 0xf2a51c : E.iris ?? 0x6b3d22, rI = (E.iris_r ?? 0.112), [gx, gy] = look.gaze;
    for (const s of SIDES) {
      const cx = s * E.x, ex = gx - s * (E.cross ?? 0.012), aim = V(ex, gy, Math.sqrt(E.R ** 2 - ex * ex - gy * gy)).normalize(), rA = Math.asin(rI / E.R);
      const g = grid(120, 90, (a, b) => { const f = a * TAU, r = b * 1.35; return V(Math.sin(r) * Math.cos(f), Math.sin(r) * Math.sin(f), Math.cos(r)).multiplyScalar(E.R); }, { wrap: true });
      g.rotateX(-Math.asin(aim.y)).rotateY(Math.atan2(aim.x, aim.z));
      const colour = (x, y, z) => {
        const d = Math.acos(clamp(V(x, y, z).normalize().dot(aim), -1, 1)) / rA, h = (y / E.R - aim.y) / (rI / E.R);
        const white = mix(SCLERA, 0xc9a79c, 0.65 * ramp(0.25, 1.0, Math.abs(x) / 0.18) + 0.45 * ramp(0.02, 0.1, y - 0.0));
        let c = mix(mix(iris, darken(iris, 0.55), ramp(-0.3, 0.75, h)), lighten(iris, look.gold ? 0.55 : 0.3), 0.8 * bell((h + 0.55) / 0.34) * ramp(0.42, 0.6, d));
        c = mix(c, look.gold ? 0x7a3206 : INK, ramp(0.76, 0.98, d) * 0.92);
        c = mix(INK, c, ramp(look.gold ? 0.34 : 0.4, look.gold ? 0.44 : 0.52, d));
        return mix(c, white, ramp(0.97, 1.05, d));
      };
      const lights = [], spot3 = (dx, dy, r, k = 1) => { const x = aim.x * E.R + dx, y = aim.y * E.R + dy, z = Math.sqrt(Math.max(0, (E.R + 0.004) ** 2 - x * x - y * y)); const m = mesh(sph(1, 24, 14).scale(r, r * k, 0.006), 0xffffff, 'flat', { p: [x, y, z] }); m.lookAt(V(x, y, z).multiplyScalar(3)); lights.push(m); };
      spot3(0.034, Math.min(0.04, look.up - 0.036), grade === 3 ? 0.031 : grade === 0 ? 0.02 : 0.027, 1.1);
      if (grade >= 1) spot3(-0.036, -0.036, grade === 3 ? 0.015 : 0.011);
      all.push(group([mesh(g, colour, 'eye'), ...lights], { p: [cx, E.y, ballZ] }));
      // the edge of the upper lid with its lashes, a pale rim below, a wet corner
      const Q = (q) => s * (E.x + q * E.hw), edge = (f, q, l) => { const x = Q(q), y = f(q); return V(x, y, Math.max(ball(Math.abs(x), y, E.R + lidThick), 0) + l); };
      const lash = p.lash ?? 1, end = grade === 4 ? 1.24 : 1.07, up = [], low = [];
      for (let i = 0; i <= 26; i++) { const q = lerp(-0.99, end, i / 26), c = clamp(q, -0.995, 0.985), v = edge(upper, c, -0.004); if (q > 0.985) { v.x += s * (q - 0.985) * E.hw; v.y += (q - 0.985) * (grade === 0 ? 0.01 : grade === 4 ? 0.17 : 0.1); v.z -= (q - 0.985) * 0.12; } up.push(v); }
      all.push(mesh(tube(up, (t) => 0.0175 * lash * lerp(0.55, 1.15, smooth(t * 1.3)) * Math.sqrt(clamp(Math.min(t * 6, (1 - t) * 7) + 0.03)), { radial: 14, steps: 90 }), INK, 'soft'));
      for (let i = 0; i <= 20; i++) low.push(edge(lower, lerp(-0.99, 0.985, i / 20), -0.012));
      all.push(mesh(tube(low, 0.0125, { radial: 12, steps: 70 }), (x) => mix(mix(p.skin, 0xb04a40, 0.35), INK, 0.55 * ramp(0.2, 1, (x * s - E.x) / E.hw)), 'skin'));
      const cq = edge(lower, -0.93, -0.03); all.push(mesh(sph(1, 16, 12).scale(0.02, 0.013, 0.014), 0xd98078, 'gloss', { p: [cq.x, cq.y + 0.004, cq.z] }));
      if (p.lashes) for (const [q0, l] of [[0.35, 0.05], [0.62, 0.062], [0.84, 0.07], [0.985, 0.07]]) {
        const a = edge(upper, q0, 0.0), k = grade === 0 ? 0.35 : 1, b = a.clone().add(V(s * l * lerp(0.35, 0.95, q0), l * 0.85 * k, 0.026));
        all.push(mesh(tube([a, a.clone().lerp(b, 0.5).add(V(s * 0.006, -0.008, 0.008)), b], (t) => 0.0098 * (1 - t * 0.85), { radial: 8, steps: 10 }), INK, 'soft'));
      }
    }
    return all;
  }

  /* -------------------------------------------------------------- brows */
  function brows() {
    const b = { w: 0.04, thin: 0.45, arch: 0.0, up: 0, span: 0.235, x: 0.0, colour: p.hair, ...p.brow }, all = [];
    for (const s of SIDES) {
      const [i0, m0, o0] = look.brow(s), y0 = 0.205 + b.up, x = (k) => E.x + b.x + k * b.span;
      const mid = through([[-1, y0 + i0 - 0.012], [-0.3, y0 + lerp(i0, m0, 0.55) + 0.012 + b.arch * 0.5], [0.3, y0 + m0 + 0.018 + b.arch], [1, y0 + o0 - 0.04]]);
      const half = (q) => { const t = (q + 1) / 2; return b.w * lerp(0.86, 1, ramp(0, 0.35, t)) * lerp(1, b.thin, ramp(0.35, 1, t)) * Math.sqrt(clamp(t * 7 + 0.2)) * Math.max(0, 1 - ramp(0.78, 1.02, t)) ** 0.75; };
      const g = grid(80, 14, (u, v) => { const q = u * 2 - 1, e = v * 2 - 1, r = half(q), ragged = 0.05 * Math.sin(u * 90 + e * 2.4) * Math.abs(e) ** 3; return face(s * x(q + 0.05 * e * ramp(0.4, 0, u)), mid(q) + r * e * (1 + ragged), -0.012 + (0.024 + 0.22 * r) * Math.sqrt(Math.max(0, 1 - e * e)), plain); },
        { colour: (u, v) => { const g0 = 0.5 + 0.5 * Math.sin(u * 80 - v * 7); return mix(b.colour, darken(b.colour, 0.45), 0.4 * g0 * (1 - 0.4 * u)); } });
      all.push(mesh(g, null, 'hair'));
      if (b.slit === s) all.push(mesh(tube([face(s * x(0.42), mid(0.42) - 0.05, 0.02, plain), face(s * x(0.5), mid(0.5) + 0.055, 0.02, plain)], 0.0155, { radial: 10 }), p.skin, 'skin'));
    }
    return all;
  }

  /* --------------------------------------------------------------- lips */
  function lips() {
    const all = [], hu = 0.056 * S.lips, hl = 0.074 * S.lips, tone = p.lip ?? mix(p.skin, 0xa8483e, 0.26), x0 = mouth.x ?? 0, line = mix(darken(tone, 0.5), 0x3a1010, 0.4);
    const shape = (q) => Math.sqrt(Math.max(0, 1 - q * q)), bow = (q) => 1 - 0.16 * bell(q / 0.09) + 0.05 * bell((Math.abs(q) - 0.2) / 0.14);
    const Zp = (x, y) => plain(x, y);
    const soft = p.lip ? 0.1 : 0.42;                                                                      // men: the colour fades into the skin
    // upper lip: from its outer edge down to the line, then inward
    all.push(mesh(grid(110, 22, (u, t) => {
      const q = lerp(-1, 1, u), x = x0 + q * mw, m = midline(x), h = hu * (0.05 + 0.95 * shape(q) ** 0.85) * bow(q) * (1 - 0.25 * smooth(gape(x) / 0.1)), k = Math.min(1, t / 0.82), y = lerp(m + h, m, k), roll = Math.max(0, (t - 0.82) / 0.18);
      return face(x, y + 0.006 * roll, -0.006 + 0.052 * S.lips * shape(q) ** 0.7 * Math.sin(Math.PI * Math.min(1, k * 0.62)) - 0.07 * roll, Zp);
    }, { colour: (u, t) => mix(mix(p.skin, tone, smooth(t / 0.82 / soft)), line, 0.75 * ramp(0.7, 1, t)) }), null, 'skin'));
    all.push(mesh(grid(110, 24, (u, t) => {
      const q = lerp(-1, 1, u), x = x0 + q * mw, m = midline(x) - gape(x), h = hl * (0.04 + 0.96 * shape(q) ** 1.1) * (1 - 0.2 * smooth(gape(x) / 0.1)), k = Math.min(1, t / 0.82), y = lerp(m - h, m, k), roll = Math.max(0, (t - 0.82) / 0.18);
      return face(x, y - 0.004 * roll, -0.007 + 0.062 * S.lips * shape(q) ** 0.8 * Math.sin(Math.PI * Math.min(1, k * 0.72)) - 0.07 * roll, Zp);
    }, { colour: (u, t) => mix(mix(p.skin, lighten(tone, 0.08 * bell((t - 0.5) / 0.2)), smooth(t / 0.82 / soft)), line, 0.75 * ramp(0.72, 1, t)) }), null, 'skin'));
    // the shadow between them
    const pts = []; for (let i = 0; i <= 30; i++) { const q = lerp(-1.04, 1.04, i / 30), x = x0 + q * mw; pts.push(face(x, midline(x) - gape(x) * 0.0, 0.006 - 0.014 * (1 - Math.abs(q)), Zp)); }
    if (!mouth.wide) all.push(mesh(tube(pts, (t) => 0.0095 * Math.sqrt(clamp(Math.min(t, 1 - t) * 6 + 0.04)), { radial: 10, steps: 90 }), line, 'soft'));
    // teeth: an arch behind the lips
    if (mouth.wide) {
      const z0 = plain(0, my) - 0.035, T = (x) => 0.082 * (mouth.teeth ?? 1), w = mw * 0.97;
      all.push(mesh(grid(200, 20, (u, t) => { const q = lerp(-1, 1, u), x = x0 + q * w, tooth = Math.abs(Math.sin(x / 0.074 * Math.PI)), y = midline(x) + 0.03 - (T(x) + 0.03) * t - 0.004 * (1 - tooth) * t; return V(x, Math.max(y, midline(x) - gape(x) - 0.012), z0 - 0.62 * x * x - 0.012 * (1 - tooth) ** 4 - 0.012 * t * t); },
        { colour: (u, t) => { const x = x0 + lerp(-1, 1, u) * w, gap = Math.abs(Math.sin(x / 0.074 * Math.PI)); return mix(mix(TOOTH, 0xd9c0b2, 0.6 * (1 - ramp(0.0, 0.12, gap))), 0xb08070, 0.6 * ramp(0.72, 1.0, Math.abs(u * 2 - 1)) + 0.25 * (1 - t)); } }), null, 'tooth'));
      all.push(mesh(sph(1, 30, 20).scale(mw * 0.55, 0.045, 0.1), 0xc8565a, 'gloss', { p: [x0, my - gape(x0) * 0.95 - 0.004, z0 - 0.09] }));
    }
    for (const c of mouth.corners ?? []) { const x = x0 + c * mw * 1.03, y = midline(x0 + c * mw); all.push(mesh(tube([face(x - c * 0.004, y - 0.03, 0.0, Zp), face(x + c * 0.012, y + 0.004, 0.0, Zp), face(x + c * 0.004, y + 0.036, 0.0, Zp)], (t) => 0.007 * Math.sin(Math.PI * clamp(t, 0.08, 0.92)), { radial: 8, steps: 20 }), darken(p.skin, 0.2), 'skin')); }
    return all;
  }

  /* --------------------------------------------------------------- ears */
  function ears() {
    const k = p.ears?.size ?? 1, turn = p.ears?.out ?? 0.38;
    return SIDES.map((s) => {
      const outline = through([[-1.6, 0.62], [-0.9, 0.8], [0.2, 1.0], [1.0, 1.06], [1.58, 1.0]]);
      const g = grid(90, 44, (a, b) => {
        const f = a * TAU, sn = Math.sin(f), r = b < 0.72 ? b / 0.72 : 1 - (b - 0.72) / 0.28 * 0.8, o = 1 + 0.0 * sn, x = Math.cos(f) * r * 0.125 * lerp(0.72, 1.08, (sn + 1) / 2), y = sn * r * 0.215;
        if (b >= 0.72) return V(x, y, -0.05 * Math.sin((b - 0.72) / 0.28 * Math.PI / 2) - 0.0);
        const helix = 0.034 * bell((r - 0.86) / 0.12) * ramp(-0.75, -0.3, sn), bowl = -0.055 * bell(Math.hypot((Math.cos(f) * r + 0.18) / 0.5, (sn * r + 0.12) / 0.55)), fold = 0.024 * bell((r - 0.55) / 0.1) * ramp(-0.5, 0.2, Math.cos(f) + 0.3) * ramp(-0.6, 0, sn), tragus = 0.03 * bell(Math.hypot(Math.cos(f) * r + 0.75, sn * r + 0.1) / 0.24);
        return V(x, y, helix + bowl + fold + tragus + 0.012 * bell(Math.hypot(Math.cos(f) * r, sn * r + 0.8) / 0.25));
      }, { wrap: true, colour: (a, b, q) => mix(mix(p.skin, RED, 0.16), darken(mix(p.skin, 0x8a2a20, 0.4), 0.15), clamp(-q.z * 14) * (b < 0.72 ? 0.9 : 0.2)) });
      const m = mesh(g, null, 'skin', { p: [s * 0.745, -0.12, -0.08] });
      m.rotation.set(0.1, s * (Math.PI / 2 - turn - 0.25), s * -0.1, 'YXZ'); m.scale.set(-s * k, k, k); m.position.x += s * 0.055 * k * Math.sin(turn + 0.3);
      return m;
    });
  }
  const lobe = (s) => { const k = p.ears?.size ?? 1; return V(s * (0.775 + 0.02 * k), -0.12 - 0.215 * k, 0.0); };

  return {
    p, look, face, plain, skinZ, base, at, out, where, lobe, midline, my, chin, eye: E, upper, lower, noseTip, J, wide,
    build: () => [skull(), ...eyes(), ...brows(), ...lips(), ...ears()],
    /** A raised stroke on the skin along [[x, y], ...]. */
    stroke(pts, w, h, colour, { steps = 40, across = 10, lift = 0.002, kind = 'soft' } = {}) {
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), false, 'centripetal'), Wd = fnOf(w), H = fnOf(h);
      return mesh(grid(across, steps, (s, t) => { const q = curve.getPoint(t), d = curve.getTangent(t), a = 1 - 2 * s, r = Wd(t), k = Math.sqrt(Math.max(0, 1 - a * a)); return face(q.x - d.y * a * r, q.y + d.x * a * r, lift - 0.01 * (1 - k) + H(t) * k, plain); }), colour, kind);
    },
    /** A round dome on the skin. */
    dot: (cx, cy, w, h, d, colour, kind = 'skin', lift = 0.001) => mesh(grid(30, 8, (s, t) => { const r = Math.sin(t * Math.PI / 2), a = s * TAU; return face(cx + w * r * Math.cos(a), cy + h * r * Math.sin(a), lift + d * Math.sqrt(1 - r * r), plain); }, { wrap: true }), colour, kind),
  };
}

/* ----------------------------------------------------------------- mouths */

// w = half its width, x = off the middle, line(q) = height of the line between the lips (q = -1..1), open(q) = how far the
// lower lip hangs below it, corners = where a crease ends the smile, dents = [x, y, depth], fold = more of the smile line.
const MOUTHS = {
  unsure: (m) => { const f = m.flip ? -1 : 1; return { w: 0.136, x: 0.01 * f, line: (q) => 0.011 * f * q + 0.013 * q * q + 0.003 * Math.sin(q * f * 5) - 0.004, open: () => 0, corners: [f] }; },
  parted: () => ({ w: 0.15, line: (q) => -0.012 * q * q, open: (q) => 0.036 * (1 - q * q), corners: [], wide: true, teeth: 0.32 }),
  eager: () => ({ w: 0.215, line: (q) => 0.062 * Math.abs(q) ** 2.1 - 0.018, open: () => 0, corners: [-1, 1], fold: 0.12 }),
  calm: () => ({ w: 0.21, line: (q) => 0.03 * Math.abs(q) ** 2.8 - 0.004, open: () => 0, corners: [-1, 1], fold: 0.05 }),
  smile: (m) => ({ w: 0.25, line: (q) => 0.078 * Math.abs(q) ** 2 - 0.018, open: (q) => 0.112 * (m.tall ?? 1) * (1 - Math.abs(q) ** 2.4) ** 0.8, corners: [-1, 1], fold: 0.28, wide: true }),
  proud: (m) => { const f = m.flip ? -1 : 1; return { w: 0.235, x: 0.022 * f, line: (q) => { const a = q * f; return -0.004 + 0.036 * a + 0.042 * a * a + 0.016 * Math.max(0, a) ** 3; }, open: (q) => 0, corners: [f, f * 0.98], fold: 0.2, dents: [[0.3 * f, 0.09, 0.03]] }; },
  bold: (m) => { const f = m.flip ? -1 : 1; return { w: 0.25, x: 0.025 * f, line: (q) => { const a = q * f; return -0.006 + 0.044 * a + 0.05 * a * a; }, open: (q) => { const a = q * f; return 0.06 * Math.max(0, (a + 0.75) / 1.75) * Math.max(0, 1 - Math.max(0, (a - 0.25) / 0.75) ** 2.4) ** 0.7; }, corners: [f], fold: 0.3, wide: true, dents: [[0.31 * f, 0.1, 0.03]] }; },
};
