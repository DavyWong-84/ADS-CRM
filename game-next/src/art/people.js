// People: the stall's customers, as chibi vinyl-toy figures of everyday Malaysians.
//
// The cook's camera looks down from above-front, so the hair / hat silhouette does the
// character work, the face sits high on a head that is tilted back toward the camera,
// and every prop is on the chest, on an arm, or wide enough to peek out behind the head.
//
// Draw calls: one customer is 7 single-material meshes (figure, tapping foot, two arms,
// head, eyes, the one visible mood face). Everything is the 'soft' kind to keep it at 7.
import { THREE, C, rng, lerp, clamp, TAU, part, group, bake, dynamic, lathe, sweep, slab, sph, cyl, rbox, torus, disc, paintFn, paintGrad, mix, darken, lighten } from './kit.js';
import { D } from './dims.js';

export const CUSTOMER_TYPE_IDS = ['uncle', 'auntie', 'office', 'student', 'grandma', 'rider', 'tourist', 'kid'];
const MOODS = ['happy', 'neutral', 'impatient', 'angry'];

// Colours the shared palette does not have.
const P = {
  ink: 0x2b1d1f, line: 0x3f1d1a, mouth: 0x7a1f2b, tongue: 0xff8a8f, tooth: 0xfffaf0,
  blush: 0xff6b78, flush: 0xe8362e, sweat: 0x9fdcff, browGrey: 0x6a6468,
  newsprint: 0xf1ead6, newsInk: 0x8d8b88, masthead: 0xd23a2e,
  straw: 0xecc970, strawShade: 0xc59a48,
  turquoise: 0x1fb4ae, navy: 0x27375f, khaki: 0xbfa878, olive: 0x6f7a4a, slate: 0x6d7480, black: 0x2a2630,
  singlet: 0xf2f8ff, jade: 0x46b384, bagRed: 0xf0544a, reflective: 0xf2f5f0, visor: 0x2c3344, cameraBody: 0x34343c, lens: 0x8fd0ff,
  dyedHair: 0x6a2e2c, blond: 0xe7c06a, ginger: 0xc8703a,
};

/* ------------------------------------------------------------ proportions */

// The body is modelled in "unit" space (neck top at y = 1) and scaled to fit under the
// head, so a kid or a grandma is the same rig with other numbers.
const H0 = D.customerH, R0 = D.customerHeadR; // a standard adult; types vary around it
const TILT = 0.21; // head leans back ~12 degrees so the face looks up at the camera
const CAM_ELEV = 0.84 - TILT; // how far above the face's own "straight ahead" the cook's camera sits
const REST = 0.3; // arms hang this far out from the body (radians)
const HAIR_PAD = 0.05; // hair thickness, as a fraction of the head radius
const NECK_SINK = 0.035; // the head sits this deep on the shoulders: no visible neck
const TORSO_Z = 0.8; // torso depth / width
const SHOULDER_X = 0.225, SHOULDER_Y = 0.9, LEG_X = 0.105;
// Face layout on the skull: yaw (u) and elevation (v) in radians, 0 / 0 = straight ahead.
const FACE = { eyeU: 0.37, eyeV: 0.15, mouthV: -0.19, blushU: 0.68, blushV: -0.1 };

const pick = (R, list) => list[Math.floor(R() * list.length)];
const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const ramp = (a, b, x) => smooth((x - a) / (b - a));

/* ---------------------------------------------------------------- helpers */

const UP = new THREE.Vector3(0, 1, 0), AXIS_Z = new THREE.Vector3(0, 0, 1);
const _basis = new THREE.Matrix4();

// Rotation that turns +Z onto the surface normal n and keeps +Y as upright as it can.
function facing(n, roll = 0) {
  const x = new THREE.Vector3().crossVectors(UP, n);
  if (x.lengthSq() < 1e-8) x.set(1, 0, 0);
  x.normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(_basis.makeBasis(x, new THREE.Vector3().crossVectors(n, x), n));
  return roll ? q.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_Z, roll)) : q;
}

// Flat disc facing +Z; the colour fades from the centre to the rim (blush, flower prints).
function sticker(r, center, rim, seg = 8) {
  const g = disc(r, seg).rotateX(Math.PI / 2);
  paintFn(g, (x, y) => (Math.hypot(x, y) < r * 0.5 ? center : rim));
  return part(g, null, 'soft');
}

// Flat plate facing +Z from a 2D outline [[x, y], ...] (counter-clockwise): mouths, ties, badges.
const plate2d = (outline, thick) => slab(outline.map(([x, y]) => [x, -y]), thick, 0).rotateX(Math.PI / 2);

// Half-ellipse outline hanging below y = 0 (an open smile); flip = arching above (a shout).
function halfEllipse(w, h, flip = false, n = 7) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI + (Math.PI * i) / n; pts.push([w * Math.cos(a), h * Math.sin(a)]); }
  return flip ? pts.map(([x, y]) => [-x, -y]) : pts;
}

// Recolour only the vertices for which fn(x, y, z) returns a colour.
function tint(geo, fn) {
  const pos = geo.attributes.position, col = geo.attributes.color, c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const hex = fn(pos.getX(i), pos.getY(i), pos.getZ(i));
    if (hex != null) { c.set(hex); col.setXYZ(i, c.r, c.g, c.b); }
  }
  return geo;
}

/* ------------------------------------------------------------------ skull */

// Skull space: origin at the centre of the head, +Z = face, sizes scale with k.
function skullFrame(hr) {
  const ax = hr * 1.04, ay = hr * 0.96, az = hr, k = hr / 0.3;
  // point on the skull at yaw u / elevation v, pushed out by `lift` world units
  const at = (u, v, lift = 0) => {
    const cv = Math.cos(v), s = 1 + lift / hr;
    return new THREE.Vector3(ax * Math.sin(u) * cv * s, ay * Math.sin(v) * s, az * Math.cos(u) * cv * s);
  };
  const normal = (p) => new THREE.Vector3(p.x / (ax * ax), p.y / (ay * ay), p.z / (az * az)).normalize();
  // lay an object (modelled facing +Z) onto the skull
  const stick = (o, u, v, lift = 0, roll = 0) => {
    o.position.copy(at(u, v, lift));
    o.quaternion.copy(facing(normal(o.position), roll));
    return o;
  };
  // thin round line drawn on the skull through [[u, v], ...]
  const line = (pts, r, lift = 0.002) => sweep(pts.map(([u, v]) => at(u, v, lift * k)), { rx: r * k, radial: 4, tubular: Math.max(2, pts.length - 1) });
  return { hr, k, ax, ay, az, at, stick, line };
}

// Hair as a spherical cap around an axis leaning back by `tilt` (negative = forward) and
// turned by `yaw`. Leaning back gives a hairline high on the forehead and low on the nape.
// reach = how far down the cap comes (radians from its pole).
function capGeo(sk, { tilt = 0.8, yaw = 0, reach = 1.66, pad = HAIR_PAD, rings = 6, seg = 18 } = {}) {
  const r1 = 1 + pad, prof = [[0.96 * Math.sin(reach), 0.96 * Math.cos(reach)]];
  for (let i = 0; i <= rings; i++) { const th = reach * (1 - i / rings); prof.push([r1 * Math.sin(th), r1 * Math.cos(th)]); }
  return lathe(prof, seg).rotateX(-tilt).rotateY(yaw).scale(sk.ax, sk.ay, sk.az);
}

const hairCap = (f, opts) => f.skull.add(part(capGeo(f.sk, opts), f.hair, 'soft'));

// A rounded lump lying on the skull (fringe, sideburn, curl, bun). size = [w, h, depth] at k = 1.
function tuft(f, color, u, v, size, { lift = 0, roll = 0, ws = 8, hs = 5 } = {}) {
  const { sk } = f, g = sph(1, ws, hs).scale(size[0] * sk.k, size[1] * sk.k, size[2] * sk.k);
  return f.skull.add(sk.stick(part(g, color, 'soft'), u, v, lift * sk.k, roll));
}

// Fringe: a second, smaller cap leaning forward over the forehead. Its round lower edge
// is the hairline; yaw turns it into a side parting.
const fringe = (f, { tilt = 0.45, yaw = 0, reach = 0.6 } = {}) => hairCap(f, { tilt: -tilt, yaw, reach, pad: HAIR_PAD + 0.014, rings: 4, seg: 16 });

/* ------------------------------------------------------------------- face */

// The eyes and one face per mood, each a dynamic node so the rig can toggle them.
// 'joy' (closed, smiling eyes) is the cheer() face and replaces the eyes while it shows.
function buildFace(sk, spec) {
  const { k } = sk, F = FACE;
  // Brows are laid out as the cook's camera sees them: on a ball seen from above, a level
  // line looks like a scowl, so each brow point is solved for its apparent height.
  const apparent = (u, v) => Math.sin(v) * Math.cos(CAM_ELEV) - Math.cos(u) * Math.cos(v) * Math.sin(CAM_ELEV);
  const elevFor = (u, h) => {
    let lo = -0.6, hi = 1.3;
    for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (apparent(u, mid) < h) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };
  const browR = 0.0115 * (spec.browW || 1);
  // inner = elevation of the inner end; slant > 0 lifts the outer end (stern), < 0 drops it (gentle)
  const brows = (inner, slant, arch = 0, color = spec.brow) => [-1, 1].map((s) => {
    const h = apparent(0.2, inner);
    return part(sk.line([[s * 0.2, inner], [s * 0.37, elevFor(0.37, h + slant / 2 + arch)], [s * 0.54, elevFor(0.54, h + slant)]], browR), color, 'soft');
  });
  // curved mouth line: bend > 0 smiles, bend < 0 frowns
  const mouthLine = (u0, w, bend, r = 0.0135) => {
    const pts = [];
    for (let i = 0; i <= 4; i++) { const t = i / 2 - 1; pts.push([u0 + t * w, F.mouthV - bend * (1 - t * t)]); }
    return part(sk.line(pts, r), P.line, 'soft');
  };
  // open mouth with a tongue; flip = shouting; teeth = top row showing
  const openMouth = (w, h, { flip = false, teeth = false } = {}) => {
    const g = group([part(plate2d(halfEllipse(w * k, h * k, flip), 0.012 * k), P.mouth, 'soft')]);
    g.add(part(sph(1, 6, 4).scale(w * 0.52 * k, h * 0.34 * k, 0.006 * k), P.tongue, 'soft', { p: [0, (flip ? 0.3 : -0.64) * h * k, 0.011 * k] }));
    if (teeth) g.add(part(plate2d([[-w * 0.78 * k, -h * 0.26 * k], [w * 0.78 * k, -h * 0.26 * k], [w * 0.9 * k, 0], [-w * 0.9 * k, 0]], 0.015 * k), P.tooth, 'soft'));
    return sk.stick(g, 0, F.mouthV + (flip ? -0.05 : 0.07), -0.007 * k);
  };

  const eye = (s) => {
    const g = group([
      part(sph(1, 10, 6).scale(0.047 * k, 0.064 * k, 0.02 * k), P.ink, 'soft'),
      part(sph(1, 6, 4).scale(0.015 * k, 0.018 * k, 0.008 * k), 0xffffff, 'soft', { p: [0.015 * k, 0.025 * k, 0.015 * k] }),
    ]);
    return sk.stick(g, s * F.eyeU, F.eyeV, -0.008 * k);
  };
  // The eyes node pivots on the eye line, so scale.y blinks and rotation.y glances sideways.
  const eyeY = sk.at(F.eyeU, F.eyeV).y;
  const eyes = dynamic(group([eye(-1), eye(1)], { p: [0, eyeY, 0] }), 'eyes');
  for (const e of eyes.children) e.position.y -= eyeY;

  const smileEye = (s) => {
    const pts = [];
    for (let i = 0; i <= 4; i++) { const t = i / 2 - 1; pts.push([s * F.eyeU + t * 0.14, F.eyeV - 0.04 + 0.1 * (1 - t * t)]); }
    return part(sk.line(pts, 0.012), P.ink, 'soft');
  };
  const flush = (s) => sk.stick(sticker(0.062 * k, P.flush, mix(spec.skin, P.flush, 0.25), 10), s * F.blushU, F.blushV + 0.02, 0.006 * k);
  const drop = sk.stick(part(lathe([[0, -0.024], [0.016, -0.018], [0.019, -0.004], [0.009, 0.016], [0, 0.034]], 6).scale(k, k, k), P.sweat, 'soft'), -0.95, 0.5, 0.012 * k);

  const faces = {
    happy: [...brows(0.47, -0.015, 0.03), openMouth(0.058, 0.062)],
    neutral: [...brows(0.44, -0.045, 0.03), mouthLine(0, 0.15, 0.05)],
    impatient: [...brows(0.38, 0.04), mouthLine(0.05, 0.1, -0.035), drop],
    angry: [...brows(0.33, 0.11, -0.01, darken(spec.brow, 0.25)), openMouth(0.058, 0.056, { flip: true }), flush(-1), flush(1)],
    joy: [...brows(0.5, -0.02, 0.035), smileEye(-1), smileEye(1), openMouth(0.066, 0.078, { teeth: true })],
  };
  for (const id of Object.keys(faces)) faces[id] = dynamic(group(faces[id]), 'face-' + id);
  // features this small add nothing to the shadow map: skip their shadow-pass draw calls
  for (const node of [eyes, ...Object.values(faces)]) node.traverse((o) => { o.castShadow = false; });
  return { eyes, faces };
}

/* ------------------------------------------------------------------- body */

// Torso radius (unit space) at height y: a soft bean with optional pot belly and skirt hem.
const TORSO = [[0.33, 0.165], [0.4, 0.212], [0.52, 0.226], [0.68, 0.217], [0.8, 0.196], [0.9, 0.165], [0.965, 0.115], [1.0, 0.075]];
function torsoRadius(y, { belly = 0, hem = 0 } = {}) {
  let r = TORSO[TORSO.length - 1][1];
  if (y <= TORSO[0][0]) r = TORSO[0][1];
  else for (let i = 1; i < TORSO.length; i++) {
    if (y <= TORSO[i][0]) { r = lerp(TORSO[i - 1][1], TORSO[i][1], (y - TORSO[i - 1][0]) / (TORSO[i][0] - TORSO[i - 1][0])); break; }
  }
  return r + belly * Math.exp(-(((y - 0.58) / 0.17) ** 2)) + hem * clamp((0.52 - y) / 0.19) ** 2;
}

// shape.bands = [[fromY, colour], ...] bottom to top: crisp horizontal colour bands
// (bottoms, shirt, stripe, bare neck). shape.tint(x, y, z) repaints across them.
function torsoGeo(shape) {
  const cuts = shape.bands.slice(1).map((b) => b[0]);
  const ys = TORSO.map((p) => p[0]).filter((y) => cuts.every((c) => Math.abs(c - y) > 0.03)).concat(cuts).sort((a, b) => a - b);
  const colorAt = (y) => shape.bands.reduce((c, b) => (y >= b[0] - 1e-6 ? b[1] : c), shape.bands[0][1]);
  const prof = [[0, ys[0], colorAt(ys[0])]];
  for (const y of ys) {
    const r = torsoRadius(y, shape);
    if (cuts.includes(y)) prof.push([r, y, colorAt(y - 0.01)]); // doubled ring = crisp edge
    prof.push([r, y, colorAt(y)]);
  }
  prof.push([0, 1.01, colorAt(1.01)]);
  const g = lathe(prof, 16).scale(1, 1, TORSO_Z);
  return shape.tint ? tint(g, shape.tint) : g;
}

// One arm hanging along -Y from the shoulder pivot, hand included.
function armGeo(sleeve, cloth, skin) {
  const hand = [[0, -0.355, skin], [0.042, -0.345, skin], [0.064, -0.31, skin], [0.06, -0.265, skin]];
  const shoulder = (c) => [[0.066, -0.02, c], [0.054, 0.035, c], [0, 0.055, c]];
  const prof = sleeve === 'long' ? [...hand, [0.05, -0.238, skin], [0.05, -0.238, cloth], [0.063, -0.232, cloth], ...shoulder(cloth)]
    : sleeve === 'short' ? [...hand, [0.05, -0.235, skin], [0.053, -0.125, skin], [0.053, -0.125, cloth], [0.068, -0.12, cloth], ...shoulder(cloth)]
      : [...hand, [0.05, -0.235, skin], [0.056, -0.12, skin], ...shoulder(skin)];
  return lathe(prof, 8);
}

/* -------------------------------------------------------------------- rig */

// Assemble the un-baked figure from a type spec and let the type dress it.
function buildRig(spec, R) {
  const sk = skullFrame(spec.hr), { k } = sk;
  const neckY = spec.H - HAIR_PAD * spec.hr - 2 * sk.ay + NECK_SINK;
  const sy = neckY, sxz = Math.min(1, lerp(sy, 1, 0.35));

  // body (unit space)
  const body = group([part(torsoGeo(spec.torso), null, 'soft')], { s: [sxz, sy, sxz] });
  const shoe = () => part(sph(1, 8, 5).scale(0.088, 0.056, 0.13), spec.shoes, 'soft');
  for (const s of [-1, 1]) body.add(part(cyl(0.074, 0.08, 0.34, 10), spec.legs, 'soft', { p: [s * LEG_X, 0.22, 0] }));
  body.add(group([shoe()], { p: [-LEG_X, 0.056, 0.04] }));
  // the tapping foot pivots on its heel
  const foot = dynamic(group([group([shoe()], { p: [0, 0.056, 0.11] })], { p: [LEG_X, 0, -0.07] }), 'foot');
  const arm = (s) => dynamic(group([part(armGeo(spec.sleeve, spec.sleeveColor, spec.skin), null, 'soft')], { p: [s * SHOULDER_X, SHOULDER_Y, 0] }), s < 0 ? 'armA' : 'armB');
  const armA = arm(-1), armB = arm(1); // A = screen left (-X), B = screen right (+X)
  body.add(foot, armA, armB);

  // head: `head` pivots at the neck for the animation; `skull` holds the built-in tilt
  const skull = group([], { p: [0, sk.ay - NECK_SINK, 0], r: [-TILT, 0, 0] });
  const head = dynamic(group([skull], { p: [0, neckY, 0] }), 'head');
  skull.add(part(sph(1, 18, 12).scale(sk.ax, sk.ay, sk.az), spec.skin, 'soft'));
  for (const s of [-1, 1]) {
    skull.add(part(sph(1, 8, 5).scale(0.04 * k, 0.062 * k, 0.05 * k), darken(spec.skin, 0.06), 'soft', { p: [s * sk.ax * 0.985, -0.03 * k, -0.01 * k] }));
    skull.add(sk.stick(sticker(0.058 * k, mix(spec.skin, P.blush, 0.62), spec.skin, 10), s * FACE.blushU, FACE.blushV, 0.003 * k));
  }
  const face = buildFace(sk, spec);
  skull.add(face.eyes, ...Object.values(face.faces));

  const fig = dynamic(group([body, head]), 'figure');

  // helpers for dressing the torso (unit space)
  const chest = (a, y, lift = 0) => { const r = torsoRadius(y, spec.torso) + lift; return new THREE.Vector3(r * Math.sin(a), y, r * TORSO_Z * Math.cos(a)); };
  // pin an object (modelled facing +Z) flat onto the torso at angle a (0 = front) and height y
  const pin = (o, a, y, lift = 0.003, roll = 0) => {
    const slope = (torsoRadius(y + 0.01, spec.torso) - torsoRadius(y - 0.01, spec.torso)) / 0.02;
    o.position.copy(chest(a, y, lift));
    o.quaternion.copy(facing(new THREE.Vector3(Math.sin(a), -slope, Math.cos(a) / TORSO_Z).normalize(), roll));
    return o;
  };
  // hang a flat object (origin at its top edge) down the front from yTop to yBot
  const drape = (o, yTop, yBot, lift = 0.004) => {
    const a = chest(0, yTop, lift), b = chest(0, yBot, lift);
    o.position.copy(a);
    o.rotation.x = -Math.atan2(b.z - a.z, a.y - b.y);
    return o;
  };

  const f = { sk, k, R, skin: spec.skin, hair: spec.hair, body, skull, armA, armB, chest, pin, drape };
  spec.dress(f);
  return { fig, head, foot, armA, armB, eyes: face.eyes, faces: face.faces };
}

/* ------------------------------------------------------------------ props */

// Small printed flowers scattered over the torso between two heights.
function flowerPrint(f, { n = 12, y0 = 0.5, y1 = 0.9, r = 0.03, petals, heart }) {
  for (let i = 0; i < n; i++) {
    const a = ((i + f.R() * 0.6) / n) * TAU, y = lerp(y0, y1, (i * 0.618 + f.R() * 0.2) % 1);
    f.body.add(f.pin(sticker(r, heart, petals[i % petals.length], 6), a, y, 0.004, f.R() * TAU));
  }
}

// Strap looped from both shoulders down to a point on the chest (lanyard, camera strap).
function neckStrap(f, color, yLow, r = 0.009) {
  const pts = [[-0.62, 0.95], [-0.34, 0.84], [-0.1, yLow + 0.03], [0.1, yLow + 0.03], [0.34, 0.84], [0.62, 0.95]];
  f.body.add(part(sweep(pts.map(([a, y]) => f.chest(a, y, 0.007)), { rx: r, radial: 4, tubular: 8 }), color, 'soft'));
}

// Backpack-style straps over both shoulders.
function shoulderStraps(f, color) {
  for (const s of [-1, 1]) {
    const pts = [[s * 0.12, 0.96, -0.07], ...[[0.6, 0.93], [0.66, 0.8], [0.8, 0.62]].map(([a, y]) => f.chest(s * a, y, 0.006).toArray())];
    f.body.add(part(sweep(pts, { rx: 0.03, ry: 0.009, radial: 4, tubular: 6 }), color, 'soft'));
  }
}

/* ------------------------------------------------------------------ types */

// Each type returns a spec: proportions, colours, torso paint, which arm is busy
// carrying something (carry = max raise in radians), and dress(f) for hair and props.
const TYPES = {
  // 安哥: balding, singlet or polo, rolled newspaper under the arm
  uncle(R) {
    const skin = pick(R, C.skin), grey = R() < 0.5, hair = grey ? C.hair[3] : C.hair[0];
    const polo = R() < 0.4, shirt = polo ? pick(R, [C.cloth[2], C.cloth[3], C.cloth[9], C.cloth[8]]) : P.singlet;
    const shorts = pick(R, [P.khaki, P.navy, P.slate]), combOver = R() < 0.6, moustache = R() < 0.4;
    return {
      H: H0 - 0.02, hr: R0, skin, hair, brow: grey ? P.browGrey : hair, browW: 1.35,
      sleeve: polo ? 'short' : 'none', sleeveColor: shirt, legs: skin, shoes: P.navy,
      torso: {
        belly: 0.035,
        bands: polo ? [[0.33, shorts], [0.45, shirt], [0.62, lighten(shirt, 0.6)], [0.7, shirt], [0.955, skin]] : [[0.33, shorts], [0.45, shirt], [0.955, skin]],
      },
      carry: { A: 0.34 },
      dress(f) {
        // hair only round the back and sides; the crown stays bare (thin, or it rings the chin)
        hairCap(f, { tilt: 2.06, reach: 1.6, pad: 0.03 });
        for (const s of [-1, 1]) tuft(f, hair, s * 1.42, 0.2, [0.06, 0.1, 0.05], { roll: s * -0.2 });
        if (combOver) for (let i = 0; i < 3; i++) {
          const v = 1.0 + i * 0.2;
          f.skull.add(part(f.sk.line([[-1.5, v - 0.1], [-0.75, v + 0.02], [0, v + 0.05], [0.75, v + 0.02], [1.5, v - 0.1]], 0.008, 0.001), hair, 'soft'));
        }
        // singlet: bare shoulder balls cut the armholes out of the white torso
        if (!polo) for (const s of [-1, 1]) f.body.add(part(sph(0.085, 8, 6), skin, 'soft', { p: [s * SHOULDER_X, SHOULDER_Y, 0] }));
        if (moustache) for (const s of [-1, 1]) tuft(f, hair, s * 0.1, -0.06, [0.055, 0.02, 0.016], { roll: s * -0.25, ws: 6, hs: 4 });
        // rolled newspaper clamped under arm A
        const roll = group([part(cyl(0.055, 0.055, 0.44, 8), P.newsprint, 'soft')], { r: [Math.PI / 2 - 0.22, 0, 0] });
        for (const [y, h, c] of [[0.14, 0.07, P.masthead], [0.04, 0.04, P.newsInk], [-0.04, 0.04, P.newsInk]]) roll.add(part(cyl(0.057, 0.057, h, 8, true), c, 'soft', { p: [0, y, 0] }));
        // the outer group undoes the arm's resting splay so the roll points straight ahead
        f.armA.add(group([roll], { p: [0.08, -0.2, 0.15], r: [0, 0, REST] }));
      },
    };
  },

  // 安娣: permed curls, floral blouse, market bag with spring onions
  auntie(R) {
    const skin = pick(R, C.skin), hair = pick(R, [C.hair[0], C.hair[1], P.dyedHair]);
    const blouse = pick(R, [C.cloth[5], C.cloth[8], C.cloth[6], C.cloth[9], C.cloth[3]]);
    const pants = pick(R, [P.black, P.navy, 0x5a2f3c]), bag = pick(R, [P.bagRed, C.plasticBlue, 0xff8fb0]);
    return {
      H: H0 - 0.1, hr: R0, skin, hair, brow: hair, browW: 0.9,
      sleeve: 'short', sleeveColor: blouse, legs: pants, shoes: 0x8a4a3a,
      torso: { belly: 0.02, bands: [[0.33, pants], [0.43, blouse], [0.955, skin]] },
      carry: { B: 0.55 },
      dress(f) {
        hairCap(f, { tilt: 0.6, reach: 1.62, pad: 0.08, rings: 4, seg: 14 });
        // a cloud of curls: one row along the hairline, one over the crown
        const curl = (u, v, r, lift) => tuft(f, mix(hair, 0xffffff, f.R() * 0.08), u, v, [r, r, r], { lift, ws: 7, hs: 4 });
        for (let i = 0; i < 7; i++) { const u = lerp(-1.32, 1.32, i / 6); curl(u, 0.74 - 0.3 * u * u, 0.088, 0.03); }
        for (let i = 0; i < 4; i++) curl(lerp(-1.0, 1.0, i / 3), 1.12, 0.1, 0.05);
        curl(0, 1.5, 0.1, 0.05);
        for (const s of [-1, 1]) f.skull.add(part(sph(0.02 * f.k, 6, 4), C.gold, 'soft', { p: [s * f.sk.ax, -0.1 * f.k, 0] }));
        flowerPrint(f, { petals: [0xffffff, C.cloth[4], lighten(blouse, 0.6)], heart: C.cloth[1], y0: 0.5, y1: 0.88, r: 0.038 });
        // plastic bag hanging from hand B, with spring onions sticking out
        const W = 0xffffff, bagGeo = lathe([[0, -0.36, bag], [0.12, -0.34, bag], [0.15, -0.25, bag], [0.15, -0.25, W], [0.145, -0.15, W], [0.145, -0.15, bag],
          [0.125, -0.03, bag], [0.1, -0.035, darken(bag, 0.3)]], 8).scale(1, 1, 0.7);
        const g = group([part(bagGeo, null, 'soft')], { p: [0.01, -0.4, 0.03], r: [0, 0, -REST] });
        for (const s of [-1, 1]) g.add(part(sweep([[s * 0.1, -0.04, 0], [s * 0.05, 0.03, 0], [0, 0.065, 0]], { rx: 0.008, radial: 4, tubular: 3 }), bag, 'soft'));
        for (const [x, lean] of [[-0.035, -0.3], [0.04, 0.34]]) {
          const leaf = sweep([[x, -0.1, 0], [x + lean * 0.1, 0.07, 0], [x + lean * 0.45, 0.24, 0.02]], { rx: 0.022, radial: 5, tubular: 3 });
          g.add(part(paintGrad(leaf, C.sprout, C.chive, 'y', 0.5), null, 'soft'));
        }
        f.armB.add(g);
      },
    };
  },

  // 上班族: neat hair, shirt, tie or staff lanyard
  office(R) {
    const skin = pick(R, C.skin), hair = pick(R, [C.hair[0], C.hair[1]]), lady = R() < 0.5;
    const shirt = pick(R, [C.cloth[0], 0xcfe3f7, 0xf9d5df, 0xd9efe0]), bottoms = pick(R, [P.black, P.navy, 0x4a4652]);
    const accent = pick(R, [C.cloth[1], C.cloth[2], C.cloth[6], C.cloth[3]]);
    return {
      H: lady ? H0 - 0.04 : H0 + 0.02, hr: R0, skin, hair, brow: hair,
      sleeve: 'long', sleeveColor: shirt, legs: lady ? skin : bottoms, shoes: P.black,
      torso: { hem: lady ? 0.025 : 0, bands: [[0.33, bottoms], [0.5, shirt], [0.955, skin]] },
      dress(f) {
        hairCap(f);
        if (lady) {
          // bob: full fringe and two curtains down to the jaw
          fringe(f, { tilt: 0.38, reach: 0.7 });
          for (const s of [-1, 1]) tuft(f, hair, s * 1.3, -0.12, [0.09, 0.2, 0.07], { roll: s * 0.12 });
          neckStrap(f, accent, 0.66);
          const card = group([part(plate2d([[-0.042, -0.055], [0.042, -0.055], [0.042, 0.055], [-0.042, 0.055]], 0.008), 0xffffff, 'soft')]);
          card.add(part(plate2d([[-0.042, 0.022], [0.042, 0.022], [0.042, 0.055], [-0.042, 0.055]], 0.011), accent, 'soft'));
          f.body.add(f.pin(card, 0, 0.62, 0.006));
        } else {
          // side parting swept across the forehead
          fringe(f, { yaw: -0.5, tilt: 0.5, reach: 0.56 });
          const tie = plate2d([[0.024, 0], [-0.024, 0], [-0.017, -0.045], [-0.043, -0.25], [0, -0.3], [0.043, -0.25], [0.017, -0.045]], 0.012);
          f.body.add(f.drape(part(tie, accent, 'soft'), 0.93, 0.63));
        }
      },
    };
  },

  // 学生: white school shirt with turquoise pinafore or navy shorts, backpack
  student(R) {
    const skin = pick(R, C.skin), hair = pick(R, [C.hair[0], C.hair[1]]), girl = R() < 0.5;
    const white = C.cloth[0], bottoms = girl ? P.turquoise : pick(R, [P.navy, P.olive]);
    const pack = pick(R, [C.cloth[1], C.cloth[4], C.cloth[6], C.cloth[9], C.cloth[5]]);
    return {
      H: H0 - 0.12, hr: R0 * 0.98, skin, hair, brow: hair,
      sleeve: 'short', sleeveColor: white, legs: skin, shoes: girl ? white : P.black,
      torso: {
        hem: girl ? 0.04 : 0,
        bands: [[0.33, bottoms], [girl ? 0.62 : 0.48, white], [0.955, skin]],
        // pinafore bib over the shirt
        tint: girl ? (x, y, z) => (z > 0 && y > 0.6 && y < 0.9 && Math.abs(x) < 0.11 ? bottoms : null) : null,
      },
      dress(f) {
        hairCap(f);
        if (girl) {
          fringe(f, { tilt: 0.4, reach: 0.66 });
          // ponytail with a scrunchie, peeking over the crown from behind
          tuft(f, pack, Math.PI, 0.98, [0.07, 0.06, 0.05], { lift: 0.035 });
          tuft(f, hair, Math.PI, 0.62, [0.1, 0.17, 0.1], { lift: 0.12 });
        } else {
          fringe(f, { yaw: 0.25, tilt: 0.4, reach: 0.52 });
        }
        f.body.add(part(rbox(0.7, 0.5, 0.26, 0.1, 1), pack, 'soft', { p: [0, 0.76, -0.27] }));
        shoulderStraps(f, darken(pack, 0.12));
        const crest = plate2d([[-0.03, 0.03], [-0.03, -0.012], [0, -0.04], [0.03, -0.012], [0.03, 0.03]], 0.006);
        f.body.add(f.pin(part(crest, girl ? C.gold : P.navy, 'soft'), girl ? 0 : 0.36, girl ? 0.78 : 0.8));
      },
    };
  },

  // 阿嫲: grey bun, glasses, samfu top with knot buttons, jade bangle
  grandma(R) {
    const skin = pick(R, C.skin), hair = pick(R, [C.hair[3], C.hair[4], 0xc9c6c8]);
    const top = pick(R, [0x8d5fb8, 0x2f9b8f, 0xd0607c, 0x4d78c4]), frame = pick(R, [C.gold, 0x8a3b3b, P.black]);
    return {
      H: H0 - 0.16, hr: R0 * 0.98, skin, hair, brow: P.browGrey, browW: 0.8,
      sleeve: 'long', sleeveColor: top, legs: P.black, shoes: P.black,
      torso: { belly: 0.025, bands: [[0.33, P.black], [0.4, top], [0.955, skin]] },
      dress(f) {
        const { sk, k } = f;
        hairCap(f, { tilt: 0.6, reach: 1.56 });
        tuft(f, hair, Math.PI, 1.0, [0.12, 0.12, 0.1], { lift: 0.05, ws: 12, hs: 8 });
        f.skull.add(part(cyl(0.011 * k, 0.011 * k, 0.34 * k, 5), P.jade, 'soft', { p: sk.at(Math.PI, 1.0, 0.07 * k).toArray(), r: [0.3, 0, 1.2] }));
        for (const s of [-1, 1]) f.skull.add(sk.stick(part(torus(0.073 * k, 0.009 * k, 4, 16), frame, 'soft'), s * FACE.eyeU, FACE.eyeV, 0.02 * k));
        f.skull.add(part(sk.line([[-0.13, FACE.eyeV + 0.03], [0, FACE.eyeV + 0.06], [0.13, FACE.eyeV + 0.03]], 0.008, 0.02), frame, 'soft'));
        // diagonal samfu closing with three knot buttons, tiny flower print
        for (const [a, y] of [[0.05, 0.9], [0.42, 0.82], [0.72, 0.7]]) f.body.add(part(sph(0.022, 6, 4), lighten(top, 0.55), 'soft', { p: f.chest(a, y, 0.006).toArray() }));
        flowerPrint(f, { n: 9, petals: [lighten(top, 0.5)], heart: C.cloth[4], y0: 0.46, y1: 0.8, r: 0.024 });
        f.armA.add(part(torus(0.058, 0.014, 4, 10), P.jade, 'soft', { p: [0, -0.25, 0], r: [Math.PI / 2, 0, 0] }));
      },
    };
  },

  // 外卖骑手: helmet, bright jacket with a reflective band, big delivery box on the back
  rider(R) {
    const skin = pick(R, C.skin), hair = C.hair[0];
    const brand = pick(R, [C.cloth[9], 0x35c46a, 0xff4f9a, C.cloth[4], C.cloth[8]]);
    return {
      H: H0 - 0.04, hr: R0 * 0.97, skin, hair, brow: hair,
      sleeve: 'long', sleeveColor: brand, legs: P.black, shoes: 0xf2f2f2,
      torso: { bands: [[0.33, P.black], [0.47, brand], [0.6, P.reflective], [0.67, brand], [0.955, skin]] },
      dress(f) {
        const { sk, k } = f;
        fringe(f, { yaw: 0.3, tilt: 0.55, reach: 0.5 });
        // open-face helmet with a racing stripe, visor pushed up, chin strap
        f.skull.add(part(capGeo(sk, { tilt: 0.75, reach: 1.7, pad: 0.17 }), brand, 'soft'));
        const stripe = [];
        for (let i = 0; i <= 8; i++) { const polar = lerp(0.66, -1.45, i / 8); stripe.push(polar > 0 ? [0, Math.PI / 2 - polar] : [Math.PI, Math.PI / 2 + polar]); }
        f.skull.add(part(sk.line(stripe, 0.03, 0.036), 0xffffff, 'soft'));
        tuft(f, P.visor, 0, 0.74, [0.22, 0.06, 0.05], { lift: 0.055, ws: 10, hs: 5 });
        f.skull.add(part(sk.line([[-1.2, 0.2], [-1.0, -0.25], [-0.6, -0.62], [0, -0.76], [0.6, -0.62], [1.0, -0.25], [1.2, 0.2]], 0.009), P.visor, 'soft'));
        // insulated box, wider than the head so it shows on both sides
        f.body.add(part(rbox(0.66, 0.54, 0.36, 0.05, 1), brand, 'soft', { p: [0, 0.8, -0.37] }));
        f.body.add(part(rbox(0.68, 0.07, 0.38, 0.03, 1), 0xffffff, 'soft', { p: [0, 1.09, -0.37] }));
        shoulderStraps(f, P.black);
      },
    };
  },

  // 游客: straw sun hat pushed back, camera on a strap, loud holiday shirt
  tourist(R) {
    const skin = pick(R, C.skin), hair = pick(R, [P.blond, P.ginger, C.hair[2], C.hair[0], C.hair[1]]);
    const shirt = pick(R, [C.cloth[8], C.cloth[1], C.cloth[4], C.cloth[3], C.cloth[9]]), band = pick(R, [C.cloth[1], C.cloth[2], C.cloth[7]]);
    return {
      H: H0, hr: R0, skin, hair, brow: darken(hair, 0.35),
      sleeve: 'short', sleeveColor: shirt, legs: skin, shoes: 0x8a5a3a,
      torso: { bands: [[0.33, P.khaki], [0.47, shirt], [0.955, skin]] },
      dress(f) {
        const { sk } = f, S = P.straw, U = P.strawShade;
        hairCap(f, { rings: 4, seg: 14 });
        fringe(f, { yaw: 0.45, tilt: 0.5, reach: 0.56 });
        // brim under-side, brim top, hat band, crown (radius, height in head radii)
        const hat = lathe([[0.6, 0.02, U], [1.5, 0.0, U], [1.54, 0.03, S], [1.5, 0.06, S], [0.76, 0.1, S], [0.74, 0.12, band], [0.73, 0.27, band],
          [0.73, 0.27, S], [0.68, 0.42, S], [0.5, 0.56, S], [0, 0.6, S]], 18);
        f.skull.add(part(hat.translate(0, 0.52, 0).rotateX(-0.4).scale(sk.ax, sk.ay, sk.az), null, 'soft'));
        flowerPrint(f, { n: 10, petals: [0xffffff, C.cloth[3], C.cloth[5]].filter((c) => c !== shirt), heart: darken(shirt, 0.25), y0: 0.52, y1: 0.9, r: 0.042 });
        neckStrap(f, P.black, 0.7, 0.011);
        const cam = group([part(rbox(0.15, 0.095, 0.06, 0.018, 1), P.cameraBody, 'soft')]);
        cam.add(part(cyl(0.036, 0.042, 0.05, 10), 0x55555f, 'soft', { p: [0.01, -0.004, 0.05], r: [Math.PI / 2, 0, 0] }));
        cam.add(part(disc(0.027, 8).rotateX(Math.PI / 2), P.lens, 'soft', { p: [0.01, -0.004, 0.076] }));
        f.body.add(f.pin(cam, 0, 0.66, 0.03));
      },
    };
  },

  // 小朋友: small; sideways cap or bobble pigtails
  kid(R) {
    const skin = pick(R, C.skin), hair = pick(R, [C.hair[0], C.hair[1]]), girl = R() < 0.5;
    const shirt = pick(R, [C.cloth[4], C.cloth[1], C.cloth[3], C.cloth[8], C.cloth[5]]), bottoms = girl ? shirt : pick(R, [P.navy, C.cloth[2], P.khaki]);
    const pop = pick(R, [C.cloth[1], C.cloth[2], C.cloth[9], C.cloth[6]].filter((c) => c !== shirt));
    return {
      H: 1.25, hr: R0 * 0.9, skin, hair, brow: hair, browW: 0.85,
      sleeve: 'short', sleeveColor: shirt, legs: skin, shoes: pop,
      torso: { hem: girl ? 0.05 : 0, bands: girl ? [[0.33, shirt], [0.955, skin]] : [[0.33, bottoms], [0.5, shirt], [0.66, 0xffffff], [0.74, shirt], [0.955, skin]] },
      dress(f) {
        const { sk, k } = f;
        hairCap(f);
        if (girl) {
          fringe(f, { tilt: 0.4, reach: 0.66 });
          for (const s of [-1, 1]) {
            tuft(f, pop, s * 1.35, 0.95, [0.05, 0.05, 0.04], { lift: 0.035 });
            tuft(f, hair, s * 1.35, 0.95, [0.105, 0.105, 0.105], { lift: 0.14 });
          }
          flowerPrint(f, { n: 9, petals: [0xffffff], heart: 0xffffff, y0: 0.4, y1: 0.88, r: 0.03 });
        } else {
          fringe(f, { tilt: 0.5, reach: 0.5 });
          // cap worn sideways so the peak never hides the face from above
          f.skull.add(part(capGeo(sk, { tilt: 0.8, reach: 1.42, pad: 0.1 }), pop, 'soft'));
          tuft(f, lighten(pop, 0.5), Math.PI, Math.PI / 2 - 0.8, [0.035, 0.035, 0.03], { lift: 0.035 });
          const peak = part(sph(1, 10, 4).scale(0.17 * k, 0.022 * k, 0.15 * k), darken(pop, 0.1), 'soft');
          peak.position.copy(sk.at(1.25, 0.5, 0.15 * k));
          peak.rotation.set(0, 1.25, -0.12);
          f.skull.add(peak);
        }
      },
    };
  },
};

/* -------------------------------------------------------------- animation */

const POSE_KEYS = ['y', 'x', 'stretch', 'lean', 'pitch', 'headRx', 'headRy', 'headRz', 'look', 'armA', 'armB', 'swingA', 'swingB', 'foot'];
const newPose = () => Object.fromEntries(POSE_KEYS.map((key) => [key, 0]));

// Idle pose of a mood at time t. ph = per-customer phase so a queue never moves in sync.
function idlePose(mood, t, ph, p) {
  for (const key of POSE_KEYS) p[key] = 0;
  p.armA = p.armB = REST;
  const breath = Math.sin(t * 2.4 + ph);
  if (mood === 'happy') {
    const hop = Math.abs(Math.sin(t * 4.2 + ph));
    p.y = 0.03 * hop; p.stretch = 0.035 * (hop - 0.5);
    p.headRz = 0.09 * Math.sin(t * 2.1 + ph);
    p.armA = p.armB = REST + 0.28 + 0.12 * hop;
  } else if (mood === 'impatient') {
    // glance left, hold, glance right, hold; tap the foot all the while
    const glance = clamp(1.9 * Math.sin(t * 1.15 + ph), -1, 1), tap = Math.max(0, Math.sin(t * 10 + ph));
    p.headRy = 0.4 * glance; p.look = 0.16 * glance; p.lean = -0.03 * glance;
    p.foot = 0.5 * tap; p.stretch = 0.006 * tap;
    p.armA = p.armB = REST + 0.12;
  } else if (mood === 'angry') {
    // fists up and shaking, whole body trembling
    const fist = Math.sin(t * 17 + ph);
    p.x = 0.012 * Math.sin(t * 43); p.lean = 0.03 * Math.sin(t * 43 + 1);
    p.pitch = 0.07; p.stretch = 0.015 * fist;
    p.headRy = 0.07 * Math.sin(t * 13 + ph); p.headRx = 0.03;
    p.armA = 2.5 + 0.14 * fist; p.armB = 2.5 - 0.14 * fist;
    p.swingA = p.swingB = 0.45;
  } else {
    p.stretch = 0.012 * breath;
    p.headRz = 0.04 * Math.sin(t * 0.9 + ph); p.headRy = 0.06 * Math.sin(t * 0.6 + ph * 2);
    p.armA = p.armB = REST + 0.02 * breath;
  }
  return p;
}

// Walking waddle on top of the idle (the game moves the root).
function addWaddle(p, t, ph) {
  const step = Math.sin(t * 9.5 + ph);
  p.lean += 0.1 * step; p.y += 0.03 * Math.abs(step); p.headRz -= 0.05 * step;
  p.swingA += 0.55 * step; p.swingB -= 0.55 * step; p.foot += 0.3 * Math.max(0, step);
}

// One-shots: u = 0..1 through the action, time = seconds since it started.
const ACTIONS = {
  // crouch, jump with both arms up, land with a squash
  cheer: {
    dur: 0.8,
    pose(p, u) {
      const up = ramp(0.04, 0.26, u) * (1 - ramp(0.82, 1, u));
      if (u < 0.18) p.stretch -= 0.15 * Math.sin((u / 0.18) * Math.PI * 0.5);
      else if (u < 0.72) { const j = (u - 0.18) / 0.54; p.y += 0.24 * 4 * j * (1 - j); p.stretch += 0.09 * Math.cos(j * Math.PI) ** 2 - 0.02; }
      else { const l = (u - 0.72) / 0.28; p.stretch -= 0.13 * Math.sin(l * Math.PI) * (1 - l); }
      p.armA = lerp(p.armA, 2.6, up); p.armB = lerp(p.armB, 2.6, up);
      p.swingA = lerp(p.swingA, 0.25, up); p.swingB = lerp(p.swingB, 0.25, up);
      p.headRx -= 0.1 * up; p.lean *= 1 - up; p.x *= 1 - up;
    },
  },
  // free arm up and waving, head tipped toward it
  wave: {
    dur: 1.1,
    pose(p, u, time, arm) {
      const up = ramp(0, 0.2, u) * (1 - ramp(0.78, 1, u)), key = arm === 'A' ? 'armA' : 'armB', swing = arm === 'A' ? 'swingA' : 'swingB';
      p[key] = lerp(p[key], 2.35 + 0.32 * Math.sin(time * 17), up);
      p[swing] = lerp(p[swing], 0.3, up);
      p.headRz += (arm === 'A' ? 0.1 : -0.1) * up;
      p.stretch += 0.03 * up * Math.sin(time * 17);
    },
  },
};

// Wire userData (setMood, update, cheer, wave, walk, height) onto a baked customer.
function animate(root, rig, spec, seed) {
  const { fig, head, foot, armA, armB, eyes, faces } = rig;
  const ph = rng(seed + 77)() * TAU;
  const carry = { A: Math.PI, B: Math.PI, ...spec.carry };
  const waveArm = carry.B < carry.A ? 'A' : 'B';
  const eyeTilt = eyes.rotation.x;
  const pose = newPose(), from = newPose();
  let mood = 'neutral', prevMood = 'neutral', blend = 1, action = null;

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
    idlePose(mood, t, ph, pose);
    if (blend < 1) {
      // cross-fade from the previous mood's idle so a mood change never pops
      blend = Math.min(1, blend + step / 0.25);
      idlePose(prevMood, t, ph, from);
      const w = smooth(blend);
      for (const key of POSE_KEYS) pose[key] = lerp(from[key], pose[key], w);
    }
    if (ud.walk) addWaddle(pose, t, ph);
    if (action) {
      action.time += step;
      if (action.time >= action.def.dur) { action = null; showFace(); } else action.def.pose(pose, action.time / action.def.dur, action.time, waveArm);
    }

    fig.position.set(pose.x, pose.y, 0);
    fig.scale.set(1 - pose.stretch * 0.5, 1 + pose.stretch, 1 - pose.stretch * 0.5);
    fig.rotation.set(pose.pitch, 0, pose.lean);
    head.rotation.set(pose.headRx, pose.headRy, pose.headRz);
    armA.rotation.set(pose.swingA, 0, -Math.min(pose.armA, carry.A));
    armB.rotation.set(pose.swingB, 0, Math.min(pose.armB, carry.B));
    foot.rotation.x = -pose.foot;
    const blinkAt = (t + ph) % 3.4, lid = blinkAt < 0.14 ? 0.12 + 0.88 * Math.abs(blinkAt / 0.07 - 1) : 1;
    eyes.rotation.set(eyeTilt, pose.look, 0);
    eyes.scale.y = lid;
  };

  // measured in the build pose, before the idle starts stretching and swaying the figure
  root.updateMatrixWorld(true);
  ud.height = new THREE.Box3().setFromObject(head).max.y;
  showFace();
  ud.update(0, 0);
}

/* ----------------------------------------------------------------- public */

// A customer standing on y = 0 at the origin, facing +Z. type: see CUSTOMER_TYPE_IDS.
// seed varies skin tone, colours and small details inside the type.
// userData: setMood(mood), update(t, dt), cheer(), wave(), walk (boolean), height,
// plus read-only type / seed / mood.
export function customer(type, seed = 1) {
  const make = TYPES[type];
  if (!make) throw new Error('unknown customer type: ' + type);
  const R = rng(seed * 131 + CUSTOMER_TYPE_IDS.indexOf(type) * 17 + 5);
  const spec = make(R);
  const rig = buildRig(spec, R);
  const root = bake(group([rig.fig], null, 'customer-' + type));
  root.userData.type = type;
  root.userData.seed = seed;
  animate(root, rig, spec, seed);
  return root;
}

/* -------------------------------------------------------------------- dev */

// Several customers in a row at the counter's spacing, updated together (for the viewer).
function row(list, pitch = D.customerX[2] - D.customerX[1]) {
  const g = group([], null, 'customers');
  list.forEach((c, i) => { c.position.x = (i - (list.length - 1) / 2) * pitch; g.add(c); });
  g.userData.update = (t, dt) => { for (const c of list) c.userData.update(t, dt); };
  return g;
}

// Set a mood and run its cross-fade to the end, so a still shot shows the settled pose.
function moody(c, mood) {
  c.userData.setMood(mood);
  for (let i = 0; i < 4; i++) c.userData.update(0, 0.1);
  return c;
}

// All eight types side by side. mood / seed are optional.
export function _devLineup(mood = 'neutral', seed = 1) {
  return row(CUSTOMER_TYPE_IDS.map((id, i) => moody(customer(id, seed + i), mood)));
}

// The four moods of one type side by side.
export function _devMoods(type = 'uncle', seed = 1) {
  return row(MOODS.map((mood) => moody(customer(type, seed), mood)));
}

// One customer already settled into a mood.
export function _devMood(type = 'uncle', mood = 'happy', seed = 1) {
  return moody(customer(type, seed), mood);
}

// One type frozen part-way through an action ('cheer' | 'wave' | 'walk') at `time` seconds.
export function _devAction(type = 'uncle', action = 'cheer', time = 0.4, seed = 1) {
  const c = customer(type, seed);
  if (action === 'walk') c.userData.walk = true; else c.userData[action]();
  for (let t = 0; t < time; t += 1 / 60) c.userData.update(t, 1 / 60);
  // the viewer calls update once more: keep the frozen pose
  c.userData.update = () => {};
  return c;
}
