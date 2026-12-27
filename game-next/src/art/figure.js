// Tools to build the 头家 from: a head and a body with their measurements, and what is laid on
// them (hair, a face, cloth, sleeves, shoes). Who the four people are is in persons.js, what they
// wear in looks.js.
//
// They follow the same plan as the customers in people.js: the body in "unit" space with the neck at
// y = 1, a big head leaning back toward the cook's camera, one 'soft' vinyl surface. people.js keeps
// its rig to itself, hence the small copies here.
import { THREE, lerp, clamp, TAU, part, group, dynamic, paint, lathe, sweep, slab, sph, cyl, disc, paintFn, mix, darken } from './kit.js';
import { D } from './dims.js';
import { TEX, texel, turned } from './prints.js';

export const TILT = 0.21, NECK_SINK = 0.035, HAIR = 0.05; // the head leans back, sits this deep; thickness of short hair
export const SHOULDER_Y = 0.9, HAND_Y = -0.31; // the shoulder; the hand below it
const INK = 0x2b1d1f, LINE = 0x3f1d1a, MOUTH = 0x7a1f2b, TONGUE = 0xff8a8f, TOOTH = 0xfffaf0, BLUSH = 0xff6b78, FLUSH = 0xe8362e, SWEAT = 0x9fdcff;

const UP = new THREE.Vector3(0, 1, 0), FRONT = new THREE.Vector3(0, 0, 1);
const _basis = new THREE.Matrix4();
const at01 = (v) => (typeof v === 'function' ? v : () => v);

// Rotation that turns +Z onto the surface normal n, upright, then rolled around it.
function facing(n, roll = 0) {
  const x = new THREE.Vector3().crossVectors(UP, n);
  if (x.lengthSq() < 1e-8) x.set(1, 0, 0);
  x.normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(_basis.makeBasis(x, new THREE.Vector3().crossVectors(n, x), n));
  return roll ? q.multiply(new THREE.Quaternion().setFromAxisAngle(FRONT, roll)) : q;
}

/** Plate facing +Z from an outline [[x, y], ...], counter-clockwise. */
export const flat = (outline, thick) => slab(outline.map(([x, y]) => [x, -y]), thick, 0).rotateX(Math.PI / 2);

/** Disc facing +Z whose colour fades from the middle to the rim. */
export function sticker(r, center, rim, seg = 10) {
  const g = disc(r, seg).rotateX(Math.PI / 2);
  return part(paintFn(g, (x, y) => (Math.hypot(x, y) < r * 0.5 ? center : rim)), null, 'soft');
}

function skin(pos, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Hair: a band with a rounded back along 3D points. w = half its width, h = its thickness, numbers or
 * functions of 0..1; out(p) = the direction away from the head at p.
 */
export function strand(points, w, h, { steps = 6, out = (p) => p.clone() } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))));
  const ring = [[-1, -0.12], [-0.62, 0.74], [0, 1], [0.62, 0.74], [1, -0.12]], n = ring.length, W = at01(w), H = at01(h), pos = [], idx = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = curve.getPoint(t), along = curve.getTangent(t), up = out(p);
    up.addScaledVector(along, -up.dot(along)).normalize();
    const side = new THREE.Vector3().crossVectors(along, up);
    for (const [a, b] of ring) pos.push(...p.clone().addScaledVector(side, a * Math.max(1e-4, W(t))).addScaledVector(up, b * Math.max(1e-4, H(t))).toArray());
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + ((j + 1) % n);
    idx.push(a, b, a + n, b, b + n, a + n);
  }
  for (const [o, end] of [[0, false], [steps * n, true]]) for (let j = 1; j < n - 1; j++) idx.push(...(end ? [o, o + j, o + j + 1] : [o, o + j + 1, o + j]));
  return skin(pos, idx);
}

/* ------------------------------------------------------------------ head */

/**
 * A head of radius r; wide / tall / deep = its half axes as shares of r, jaw = how much narrower it gets
 * toward the chin. Places on it are a yaw u and an elevation v in radians, 0 / 0 = straight ahead.
 */
export function headOf({ r = D.customerHeadR, wide = 1.04, tall = 0.96, deep = 1, jaw = 0 } = {}) {
  const x = r * wide, y = r * tall, z = r * deep;
  const taper = (up) => 1 - jaw * Math.min(0, up) ** 2;
  const at = (u, v, lift = 0) => {
    const s = 1 + lift / r, c = Math.cos(v) * s * taper(Math.sin(v));
    return new THREE.Vector3(x * Math.sin(u) * c, y * Math.sin(v) * s, z * Math.cos(u) * c);
  };
  const out = (p) => new THREE.Vector3(p.x / x ** 2, p.y / y ** 2, p.z / z ** 2).normalize();
  const stick = (o, u, v, lift = 0, roll = 0) => {
    o.position.copy(at(u, v, lift));
    o.quaternion.copy(facing(out(o.position), roll));
    return o;
  };
  return {
    r, x, y, z, at, stick,
    skull(rows = 12) {
      const g = sph(1, 18, rows).scale(x, y, z), pos = g.attributes.position;
      if (jaw) for (let i = 0; i < pos.count; i++) { const k = taper(pos.getY(i) / y); pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); }
      return g;
    },
    // round patch of skin that bends with the skull, so that only its colour shows
    patch(q, center, rim, u, v, lift = 0.002) {
      const g = disc(q, 12).rotateX(Math.PI / 2), pos = g.attributes.position, nor = g.attributes.normal;
      paintFn(g, (px, py) => (Math.hypot(px, py) < q * 0.5 ? center : rim));
      for (let i = 0; i < pos.count; i++) {
        const p = at(u + pos.getX(i) / (x * Math.cos(v)), v + pos.getY(i) / y, lift);
        pos.setXYZ(i, ...p.toArray()); nor.setXYZ(i, ...out(p).toArray());
      }
      return part(g, null, 'soft');
    },
    // line drawn on the skull; radius may be a function of 0..1 for a tapering stroke
    line: (pts, radius, lift = 0.002, radial = 4) => sweep(pts.map(([u, v]) => at(u, v, lift)), { rx: radius, radial, tubular: Math.max(2, (pts.length - 1) * 2) }),
    // lump lying on the skull: hair tufts, nose
    lump: (color, u, v, [w, h, d], { lift = 0, roll = 0, ws = 9, hs = 6 } = {}) => stick(part(sph(1, ws, hs).scale(w, h, d), color, 'soft'), u, v, lift, roll),
    // lock of hair lying on the skull along [[u, v, lift], ...]
    lock: (pts, w, h, steps = 6) => strand(pts.map(([u, v, lift = 0]) => at(u, v, lift)), w, h, { steps, out }),
    // Spherical cap (hair) around an axis leaning back by `tilt`, coming down `reach` radians;
    // jag > 0 pulls every other point of its edge up, which turns the hairline into bristles; soft rounds the edge.
    cap({ tilt = 0.8, reach = 1.6, pad = HAIR, rings = 4, seg = 16, jag = 0, soft = false } = {}) {
      const prof = [[0.96, reach]], n = rings + 2;
      for (let i = 0; i <= rings; i++) prof.push([1 + pad, reach * (1 - i / rings)]);
      if (soft) { prof[0] = [0.985, reach + 0.075]; prof[1] = [1 + pad * 0.72, reach + 0.01]; prof[2] = [1 + pad, reach * (1 - 0.6 / rings)]; }
      const g = lathe(prof.map(([q, th]) => [q * Math.sin(th), q * Math.cos(th)]), seg);
      if (jag) {
        const pos = g.attributes.position;
        for (let i = n; i < pos.count; i += 2 * n) for (let j = 0; j < 3; j++) {
          const [q, th] = prof[j], a = (i / n / seg) * TAU, t = th * (1 - jag * (j < 2 ? 1 : 0.4));
          pos.setXYZ(i + j, q * Math.sin(t) * Math.sin(a), q * Math.cos(t), q * Math.sin(t) * Math.cos(a));
        }
        g.computeVertexNormals();
      }
      return g.rotateX(-tilt).scale(x, y, z);
    },
  };
}

/* ------------------------------------------------------------------ face */

// A smile hanging below y = 0 or, flipped, a shout; `top` bends its upper edge.
function mouthShape(w, h, { flip = false, top = 0, n = 9 } = {}) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI + (Math.PI * i) / n; pts.push([w * Math.cos(a), h * Math.sin(a)]); }
  for (let i = 1; i < 4; i++) { const x = 1 - i / 2; pts.push([w * x, -top * (1 - x * x)]); }
  return flip ? pts.map(([x, y]) => [-x, -y]) : pts;
}

// A plate that bends round a head of radius r, from columns [x, one end, other end] from left to right; its
// edge goes back into the face.
function bentPlate(columns, thick, r) {
  const pos = [], idx = [], z = (x) => thick - 0.45 * x * x / r;
  for (const [x, a, b] of columns) for (const [y, back] of [[Math.max(a, b), 0.02], [Math.max(a, b), 0], [Math.min(a, b), 0], [Math.min(a, b), 0.02]]) pos.push(x, y, z(x) - back);
  for (let i = 0; i < columns.length - 1; i++) for (let j = 0; j < 3; j++) { const o = i * 4 + j; idx.push(o, o + 1, o + 5, o, o + 5, o + 4); }
  const g = skin(pos, idx), nor = g.attributes.normal;
  for (let i = 0; i < pos.length / 3; i++) if (i % 4 === 1 || i % 4 === 2) nor.setXYZ(i, 0.9 * pos[i * 3] / r, 0, 1); // lit like the flat of a face, not like its edge
  return g;
}

// What a face is made of unless a person says otherwise (sizes in metres, places in radians).
const FACE = {
  eyeU: 0.37, eyeV: 0.16, eye: [0.045, 0.061], glint: 0.024, lashes: false,
  brow: [0.02, 0.011], browSpan: [0.19, 0.56], browUp: 0, raise: 0, // thickness inside and outside; raise: the brow on the viewer's right is higher
  mouthV: -0.235, smile: 1, wide: 1, crooked: 0, lips: null, sweat: 0.012, // size of the open mouth, and how wide it is for that; crooked: one corner higher than the other; colour of the lips; how far out the drop of sweat hangs (over the hair)
};

/** The eyes and one face for each mood, as dynamic nodes that the rig shows and hides. 'joy' is the face of cheer(). */
export function buildFace(p) {
  const { head } = p, F = { ...FACE, ...p.face };
  // On a ball seen from above a level line looks like a scowl: each brow point is solved for
  // the height at which the cook's camera sees it (same idea as in people.js).
  const elev = 0.84 - TILT;
  const seen = (u, v) => Math.sin(v) * Math.cos(elev) - Math.cos(u) * Math.cos(v) * Math.sin(elev);
  const heightFor = (u, h) => { let lo = -0.6, hi = 1.3; for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (seen(u, mid) < h) lo = mid; else hi = mid; } return (lo + hi) / 2; };
  const [in0, out0] = F.browSpan, mid0 = 0.37;
  const brows = (inner, slant, arch = 0) => [-1, 1].map((s) => {
    const from = inner + F.browUp + (s > 0 ? F.raise : 0), h = seen(0.2, from);
    return part(head.line([[s * in0, from], [s * mid0, heightFor(mid0, h + slant / 2 + arch)], [s * out0, heightFor(out0, h + slant)]], (t) => lerp(F.brow[0], F.brow[1], t), 0.004), p.brow, 'soft');
  });
  // Open mouths are plates. A wide flat one stands off a round face at its corners, so a bent one follows it.
  const mouth = (w, h, { flip = false, top = 0, thick }) => (p.bent
    ? bentPlate([-1, -0.92, -0.72, -0.4, 0, 0.4, 0.72, 0.92, 1].map((x) => [x * w, -top * (1 - x * x), -h * Math.sqrt(1 - x * x)].map((v, i) => (i && flip ? -v : v))), thick, head.r)
    : flat(mouthShape(w, h, { flip, top }), thick));
  const teethRow = (w, low) => (p.bent
    ? bentPlate([[-0.93, 0.004, 0.005], [-0.78, 0.006, low], [-0.4, 0.01, low], [0, 0.012, low], [0.4, 0.01, low], [0.78, 0.006, low], [0.93, 0.004, 0.005]].map(([x, up, down]) => [x * w, -up, -down]), 0.017, head.r)
    : flat([[-w * 0.78, -low], [w * 0.78, -low], [w * 0.93, -0.004], [0, -0.012], [-w * 0.93, -0.004]], 0.016));
  const grin = (w0, h0, { teeth = 0.34, flip = false } = {}) => {
    const w = w0 * F.smile * F.wide, h = h0 * F.smile, g = group([part(mouth(w, h, { flip, top: flip ? 0 : 0.012, thick: 0.012 }), MOUTH, 'soft')]);
    if (F.lips) g.add(part(mouth(w + 0.013, h + 0.012, { flip, top: flip ? 0 : 0.004, thick: 0.009 }), F.lips, 'soft', { p: [0, flip ? -0.007 : 0.007, 0] }));
    g.add(part(sph(1, 6, 4).scale(w * 0.5, h * 0.32, 0.006), TONGUE, 'soft', { p: [0, (flip ? 0.3 : -0.68) * h, 0.011] }));
    if (teeth) g.add(part(teethRow(w, h * teeth), TOOTH, 'soft'));
    return head.stick(g, flip ? 0 : F.crooked * 0.5, F.mouthV + (flip ? -0.08 : 0.04), p.bent ? -0.004 : -0.006, flip ? 0 : F.crooked);
  };
  const mouthLine = (w, bend) => part(head.line([-1, -0.5, 0, 0.5, 1].map((t) => [t * w + F.crooked * 0.3, F.mouthV - 0.03 - bend * (1 - t * t) + F.crooked * 0.22 * t]), 0.0135), F.lips ? darken(F.lips, 0.4) : LINE, 'soft');
  const [ew, eh] = F.eye;
  // two lashes at the outer corner, swept up
  const lashes = (s) => [[0.62, 0.72, 1.42, 1.08], [0.9, 0.36, 1.6, 0.56]].map(([x0, y0, x1, y1]) => part(sweep([[s * x0 * ew, y0 * eh, 0.012], [s * (x0 + x1) / 2 * ew, ((y0 + y1) / 2 - 0.05) * eh, 0.012], [s * x1 * ew, y1 * eh, 0.004]], { rx: (t) => 0.0085 * (1 - t * 0.75), radial: 4, tubular: 2 }), INK, 'soft'));
  const eye = (s) => head.stick(group([
    part(sph(1, 10, 6).scale(ew, eh, 0.02), INK, 'soft'),
    part(sph(1, 6, 4).scale(0.015, 0.018, 0.008), 0xffffff, 'soft', { p: [0.015, F.glint, 0.015] }),
    ...(F.lashes ? lashes(s) : []),
  ]), s * F.eyeU, F.eyeV, -0.008);
  const eyeY = head.at(F.eyeU, F.eyeV).y;
  const eyes = dynamic(group([eye(-1), eye(1)], { p: [0, eyeY, 0] }), 'eyes');
  for (const e of eyes.children) e.position.y -= eyeY;
  // the closed eyes of a good laugh
  const laugh = (s) => part(head.line([-1, -0.5, 0, 0.5, 1].map((t) => [s * F.eyeU + t * 0.15, F.eyeV - 0.04 + 0.11 * (1 - t * t)]), 0.013), INK, 'soft');
  const flush = (s) => (p.bent ? head.patch(0.078, FLUSH, p.skin, s * 0.68, -0.09, 0.004) : head.stick(sticker(0.062, FLUSH, mix(p.skin, FLUSH, 0.25)), s * 0.68, -0.08, 0.006));
  const drop = head.stick(part(lathe([[0, -0.024], [0.016, -0.018], [0.019, -0.004], [0.009, 0.016], [0, 0.034]], 6), SWEAT, 'soft'), -0.95, 0.5, F.sweat);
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

/** The bare head of a person: skin, ears, cheeks and nose, in the place where it sits on the neck. */
export function buildSkull(p, rows) {
  const { head } = p, [nw, nh, nd] = p.nose, skull = group([part(head.skull(rows), p.skin, 'soft')], { p: [0, head.y - NECK_SINK, 0], r: [-TILT, 0, 0] });
  for (const s of [-1, 1]) {
    skull.add(part(sph(1, 7, 5).scale(0.044 * p.ears, 0.066 * p.ears, 0.05 * p.ears), darken(p.skin, 0.06), 'soft', { p: [s * head.x * 0.985, -0.03, -0.01] }));
    const rosy = mix(p.skin, BLUSH, p.blush);
    skull.add(p.bent ? head.patch(0.07, rosy, p.skin, s * 0.7, -0.1) : head.stick(sticker(0.062, rosy, p.skin), s * 0.7, -0.1, 0.003));
  }
  skull.add(head.lump(mix(p.skin, BLUSH, 0.18), 0, p.noseV ?? 0.045, [nw, nh, nd], { lift: 0.006, hs: 5 }));
  return skull;
}

/* ------------------------------------------------------------------ body */

// Torso radius at height y of the body the shared clothes are cut for (光头叔's: broad shoulders over a
// comfortable belly); body.fit() says how much wider or slimmer somebody else is.
const TORSO = [[0.33, 0.205], [0.4, 0.246], [0.5, 0.272], [0.6, 0.27], [0.7, 0.252], [0.8, 0.224], [0.88, 0.192], [0.94, 0.148], [0.98, 0.1], [1.0, 0.075]];
function radius(rows, y) {
  if (y <= rows[0][0]) return rows[0][1];
  for (let i = 1; i < rows.length; i++) if (y <= rows[i][0]) return lerp(rows[i - 1][1], rows[i][1], (y - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]));
  return rows[rows.length - 1][1];
}

// Canvas of an outfit: the torso unrolled on top (its front takes most of the width, because
// that is what is seen), below it a sleeve, a trouser leg and a white corner.
export const SKIN_AREA = { y0: 1, y1: 0.33, h: 160 };
export const SLEEVE = { x: 4, y: 170, w: 112, h: 82 }, LEG = { x: 124, y: 170, w: 84, h: 82 }, WHITE = [234, 212];
// s = 0..1 around the torso, 0.5 = front. With `cloth` the back is printed as densely as the front (it
// borrows the pattern of the other side); otherwise it has its own, narrower part of the canvas.
const wrapX = (s, cloth) => { const t = s - 0.5, k = Math.abs(t); return TEX * (0.5 + Math.sign(t) * (cloth || k <= 0.25 ? k * 1.56 : 0.39 + (k - 0.25) * 0.44)); };
/** Where angle a and height y of the torso are on that canvas. */
export const X = (a) => wrapX(0.5 + a / TAU), Y = (y) => ((SKIN_AREA.y0 - y) / (SKIN_AREA.y0 - SKIN_AREA.y1)) * SKIN_AREA.h;
export const turnedAt = (rect) => (n) => (s, j) => [rect.x + s * rect.w, rect.y + (j / (n - 1)) * rect.h];

/**
 * A body: torso = [[y, radius], ...] with the neck at y = 1, deep = its depth as a share of its width,
 * shoulder and hip = how far out the arms and legs are, arm / hand / leg / foot = how thick or big they
 * are next to 光头叔's.
 */
export function bodyOf({ torso = TORSO, deep = 0.84, shoulder = 0.25, hip = 0.118, arm = 1, hand = 1, leg = 1, foot = 1 } = {}) {
  const R = (y) => radius(torso, y);
  // point on the torso at angle a (0 = front, + = his left, the viewer's right)
  const on = (a, y, lift = 0) => { const r = R(y) + lift; return new THREE.Vector3(r * Math.sin(a), y, r * deep * Math.cos(a)); };
  return {
    R, on, deep, shoulder, hip, arm, hand, leg, foot,
    fit: (y) => R(y) / radius(TORSO, y),

    // lay an object (modelled facing +Z) on the torso
    pin(o, a, y, lift = 0.004) {
      const slope = (R(y + 0.01) - R(y - 0.01)) / 0.02;
      o.position.copy(on(a, y, lift));
      o.quaternion.copy(facing(new THREE.Vector3(Math.sin(a), -slope, Math.cos(a) / deep).normalize()));
      return o;
    },

    // The torso with its picture. robe = [[radius, y], ...] from the ground up to the belly: it takes
    // the place of the hips, and ends under the collar that covers its shoulders. hem widens the
    // torso toward its lower end: a blouse worn loose.
    trunk({ robe, cloth, hem = 0 }) {
      const own = torso.map(([y, r]) => [r + hem * clamp((0.6 - y) / 0.2) ** 2, y]);
      const rows = robe ? [...robe, ...own.filter(([, y]) => y > 0.45 && y < 0.93)] : own;
      const low = robe ? rows[0][1] : SKIN_AREA.y1;
      const prof = [[0, low + (robe ? 0.03 : 0), 0xffffff], ...rows.map(([r, y]) => [r, y, 0xffffff]), ...(robe ? [] : [[0, 1.01, 0xffffff]])];
      const row = (y) => clamp(((1 - y) / (1 - low)) * SKIN_AREA.h, 1, SKIN_AREA.h - 1);
      return turned(prof, 20, (s, j) => [wrapX(s, cloth), row(prof[j][1])]).rotateY(Math.PI).scale(1, 1, deep);
    },

    // A cloth lying on the torso around angle `at`: rows = [[y, half width in radians, extra lift], ...]
    // from bottom to top. Its edges turn in to the body, so it looks as thick as cloth. `at` may depend on y.
    cloth(rows, lift, cols = 10, at = 0) {
      const pos = [], idx = [], w = cols + 3;
      const line = [[rows[0][0], rows[0][1], (rows[0][2] || 0) - lift * 0.9], ...rows, [rows[rows.length - 1][0], rows[rows.length - 1][1], -lift * 0.9]];
      for (const [y, half, extra = 0] of line) for (let c = -1; c <= cols + 1; c++) {
        const edge = c < 0 || c > cols, a = lerp(-half, half, clamp(c / cols));
        pos.push(...on(at01(at)(y) + a, y, edge ? extra : lift + extra).toArray());
      }
      for (let r = 0; r < line.length - 1; r++) for (let c = 0; c < w - 1; c++) {
        const a = r * w + c;
        idx.push(a, a + 1, a + w + 1, a, a + w + 1, a + w);
      }
      return skin(pos, idx);
    },

    // The towel over his right shoulder (the viewer's left), red stripes at both ends.
    towel(lift = 0.016) {
      const x = -0.182 * (shoulder / 0.25);
      const side = (y, s, out = 0) => [x - out, y, s * Math.sqrt(Math.max(0, (R(y) + lift) ** 2 - x * x)) * deep];
      const path = [side(0.52, 1, 0.012), side(0.64, 1, 0.012), side(0.76, 1), side(0.85, 1), [x, 0.945 + lift, 0], side(0.85, -1), side(0.75, -1), side(0.66, -1)];
      const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
      const g = group([part(ribbon(path, 0.06, 0.014, 11), 0xfff5dc, 'soft')]);
      for (const [a, b] of [[0.035, 0.065], [0.09, 0.105], [0.93, 0.965]]) g.add(part(ribbon([0, 0.5, 1].map((t) => curve.getPoint(lerp(a, b, t)).toArray()), 0.0615, 0.0155, 2), 0xe23b2e, 'soft'));
      return g;
    },
  };
}

/** body.cloth() that carries the outfit's print, cut from the very place it lies on: a tie. */
export function printedCloth(body, rows, lift, cols, at) {
  const g = paint(body.cloth(rows, lift, cols, at), 0xffffff), pos = g.attributes.position, uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) uv.set(texel([X(Math.atan2(pos.getX(i), pos.getZ(i) / body.deep)), Y(pos.getY(i))]), i * 2);
  return g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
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
  return skin(pos, idx);
}

/* ------------------------------------------------------- arms, legs, feet */

const thicker = (rows, k) => rows.map(([r, ...rest]) => [r * k, ...rest]);

/** One bare arm hanging along -Y from the shoulder, hand included; under a sleeve it ends above the elbow. */
export function bareArm({ skin: c, body }, sleeved) {
  const hand = thicker([[0, -0.36, c], [0.044, -0.35, c], [0.067, -0.312, c], [0.063, -0.265, c]], body.hand);
  const rest = thicker([[0.054, -0.235, c], ...(sleeved ? [[0.058, -0.1, c]] : [[0.06, -0.12, c], [0.064, -0.02, c], [0.05, 0.035, c], [0, 0.05, c]])], body.arm);
  return part(lathe([...hand, ...rest], 9), null, 'soft');
}
/** A sleeve for it: rows = [[r, y, colour], ...] from its open end up to the shoulder; at = turnedAt(...) for a printed one. */
export const sleeve = ({ body }, rows, at) => turned(thicker(rows, body.arm), 10, at ? at(rows.length) : () => WHITE).rotateY(Math.PI);

/** Trouser leg from yLow up into the torso, printed if `at` is given. */
export const thigh = ({ body }, s, r, yLow, color, at) => turned(thicker([[r * 0.86, yLow, color], [r, yLow, color], [r * 0.97, 0.4, color]], body.leg), 12, at ? at(3) : () => WHITE).rotateY(Math.PI).translate(s * body.hip, 0, 0);
export const shin = ({ skin: c, body }, s) => part(cyl(0.07 * body.leg, 0.062 * body.leg, 0.3, 10), c, 'soft', { p: [s * body.hip, 0.18, 0] });

export const sole = (w, d, h, color) => part(cyl(1, 0.94, h, 10).scale(w, 1, d), color, 'soft', { p: [0, h / 2, 0] });
export const shoe = (color, under) => group([
  part(sph(1, 9, 5).scale(0.096, 0.075, 0.142), color, 'soft', { p: [0, 0.064, 0] }),
  sole(0.094, 0.138, 0.03, under),
]);
