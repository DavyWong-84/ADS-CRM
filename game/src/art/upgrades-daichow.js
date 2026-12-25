// Trial build, 一锅端大炒: what a bought upgrade puts into the shop (contract: upgrades.js).
//
// The cook's camera on a narrow phone leaves few free places, so each thing has its own:
//   fire, thick   on the cooking stations themselves
//   cloth         on the yard floor behind the customers, seen between them
//   fans, herbs   on the two posts, outside the customers' columns
//   hei, tank     on the far corners of the roof, left and right of the signboard; the
//                 fish pond itself stands beside the counter
// Nothing here stands on the worktop, so no counter prop can be in the way however many
// stations and warming places a level has. The burner crowns, the pond and the brush
// lettering are used by upgrades-restaurant.js too.
import {
  THREE, C, TAU, rng, lerp, part, group, place, bake, dynamic, label, textTexture,
  box, rbox, cyl, cone, sph, capsule, torus, lathe, sweep, blob,
  paintGrad, paintFn, mix, darken, lighten,
} from './kit.js';
import { D } from './dims.js';

const Y = D.counterY;
const POST = { x: D.counterW / 2 + 0.03, z: D.counterZ0 + 0.03, r: 0.045 }; // the frame's posts (daichow.js)

// Colours the shared palette does not have.
const P = {
  night: 0x17152e, // things out in the yard are mixed toward this
  castIron: 0x3d3b45, ironHot: 0xd8562a, brass: 0xf0b13c,
  flameRoot: 0x3f9bff, flameBody: 0xff7a1c, flameTip: 0xffe06a,
  polished: 0xeaf0f3, polishedShade: 0xa9b4bc, wrap: 0xd8342a,
  cloth: 0xe0362c, clothFold: 0x8d1a1c, glass: 0xdff0ec,
  water: 0x35d0c8, waterDeep: 0x138a96, waterLine: 0xa8f5ea, pondTile: 0x4e7fae,
  koi: 0xff7f22, koiPale: 0xfff0dc, koiRed: 0xf0452a, neon: 0x7df6ff, neonFin: 0xff7ab0,
  fanBody: 0x2f8f9e, fanBlade: 0x7fd3df, ribbon: 0xff5a4a,
  kraft: 0xc99a5c, kraftShade: 0xa97a42, twine: 0xd8362b, root: 0xd9b27a, leafDry: 0x7f8f4a, jujube: 0xa8261f,
  lacquer: 0x9c1f1a, gilt: 0xffcf57,
};
const dusk = (color, k) => mix(color, P.night, k);

/* ---------------------------------------------------------------- helpers */

function noShadow(o) {
  o.traverse((m) => { if (m.isMesh) m.castShadow = false; });
  return o;
}

// A label whose characters may not have been asked for when the display font was loaded:
// it is painted at once and painted again when they arrive.
export function brushed(text, height, opts) {
  const font = '400 48px "ZCOOL KuaiLe"', m = label(text, height, opts);
  if (document.fonts && document.fonts.load && !document.fonts.check(font, text)) {
    document.fonts.load(font, text).then(() => {
      const old = m.material.map;
      m.material.map = textTexture(text, opts).texture;
      old.dispose();
    }).catch(() => {});
  }
  return m;
}

/* ---------------------------------------------------------- burner crowns */

// How the crown lies around the foot of each kind of station: an arc of radius r that opens
// `half` radians to both sides of the cook's direction, or a straight bar in front of a box.
const FOOT = {
  wok: { r: 0.335, half: 1.35 },
  pot: { r: 0.335, half: 1.2 },
  claypot: { r: 0.3, half: 1.15 },
  steamer: { z: 0.325, w: 0.5 },
  roaster: { z: 0.3, w: 0.48 },
  grill: { z: 0.3, w: 0.5 },
};

// One flame tongue standing on its root, `h` tall and `w` wide: blue root, orange body, pale tip.
function tongue(h, w) {
  return lathe([
    [0, 0, P.flameRoot], [w * 0.4, h * 0.05, P.flameRoot], [w * 0.5, h * 0.2, P.flameRoot], // the blue stays crisp: blended far it turns mauve
    [w * 0.49, h * 0.29, P.flameBody], [w * 0.36, h * 0.55, P.flameBody], [w * 0.16, h * 0.8, P.flameTip], [0, h, P.flameTip],
  ], 6);
}

// Where the teeth and flames of a crown stand: n places along it as [x, z, yaw].
function alongFoot(foot, n) {
  return Array.from({ length: n }, (_, i) => {
    const k = n > 1 ? i / (n - 1) * 2 - 1 : 0;
    if (foot.w) return [k * (foot.w / 2 - 0.02), foot.z, 0];
    const a = k * foot.half;
    return [Math.sin(a) * foot.r, Math.cos(a) * foot.r, a];
  });
}

// Cast-iron burner crowns with a ring of flames around the foot of every heated station, as
// one object: origin on the worktop in the middle of the cooking row. Level 2: a brass-shod
// double crown with a taller second row of flames.
export function burnerCrowns(stations, level) {
  const iron = group([]), rows = [group([]), group([])], big = level > 1;
  const h = big ? 0.062 : 0.045, wide = big ? 0.036 : 0.028; // height and half width of the iron
  stations.filter((st) => FOOT[st.type]).forEach((st, s) => {
    const foot = FOOT[st.type], at = [st.x, 0, st.z - D.wokZ], R = rng(11 + s * 7), body = group([], { p: at });
    const n = foot.w ? 7 : Math.round(foot.half * 6.2);
    if (foot.w) {
      body.add(part(rbox(foot.w, h, wide * 2, 0.014, 1), P.castIron, 'soft', { p: [0, h / 2, foot.z] }));
      body.add(part(box(foot.w - 0.05, 0.008, wide * 0.9), P.ironHot, 'soft', { p: [0, h + 0.002, foot.z] }));
      if (big) body.add(part(rbox(foot.w + 0.02, 0.018, wide * 2 + 0.016, 0.008, 1), P.brass, 'soft', { p: [0, 0.013, foot.z] }));
    } else {
      const r0 = foot.r - wide, r1 = foot.r + wide, I = P.castIron, H = P.ironHot;
      const band = (pts, seg) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg, -foot.half, foot.half * 2);
      const ring = band([[r1, 0], [r1 + 0.004, h * 0.6], [r1 - 0.008, h], [r0 + 0.008, h], [r0, h * 0.6], [r0, 0]], 20);
      body.add(part(paintFn(ring, (x, y, z) => (y > h * 0.95 && Math.hypot(x, z) < foot.r ? H : I)), null, 'soft'));
      if (big) body.add(part(band([[r1 + 0.012, 0], [r1 + 0.014, 0.018], [r1 - 0.002, 0.026]], 20), P.brass, 'soft'));
      for (const e of [-1, 1]) body.add(part(rbox(wide * 2 + 0.008, h + 0.008, 0.03, 0.01, 1), I, 'soft', { p: [Math.sin(foot.half) * foot.r * e, h / 2, Math.cos(foot.half) * foot.r], r: [0, e * foot.half - Math.PI / 2, 0] }));
    }
    // cast fingers between the flames
    for (const [x, z, a] of alongFoot(foot, n)) {
      body.add(part(box(0.018, 0.03, wide * 2 + 0.018), lighten(P.castIron, 0.12), 'soft', { p: [x, h + 0.006, z], r: [0, a, 0] }));
    }
    iron.add(body);
    const jets = n - 1, inner = { ...foot, half: foot.half * (jets / n), w: foot.w && foot.w * (jets / n) };
    alongFoot(inner, jets).forEach(([x, z, a], i) => {
      const k = lerp(0.88, 1.12, R()) * (i % 2 ? 0.8 : 1), tall = (big ? 0.18 : 0.125) * k;
      const flame = part(tongue(tall, big ? 0.07 : 0.056), null, 'glow', { p: [0, h, 0], r: [0.12, 0, 0], s: [1, 1, 0.6] });
      rows[i % 2].add(group([flame], { p: [at[0] + x, 0, at[2] + z], r: [0, a, 0] }));
    });
  });
  const g = group([iron, ...rows.map((row) => dynamic(row, 'flames'))], null, 'burnerCrowns');
  noShadow(bake(g));
  g.userData.update = (t) => {
    rows.forEach((row, i) => { row.scale.y = 1 + 0.16 * Math.sin(t * (10 + i * 1.7) + i * 2) + 0.08 * Math.sin(t * 17.3 + i * 4); });
  };
  return g;
}

/* ------------------------------------------------------- the heavy wok rim */

// A thick polished rim for one wok, in the wok's own space (it is tossed with it). It lies on
// the outer edge only: the picture on a chosen wok stays in sight. Level 2: gilt with studs,
// and the two ears wrapped in red cloth.
function wokRim(level) {
  const y = 0.172, big = level > 1, A = big ? P.gilt : P.polished, B = big ? 0xc98a22 : P.polishedShade;
  const g = group([part(lathe([
    [0.342, y - 0.042, B], [0.354, y - 0.044, B], [0.3655, y - 0.024, B], [0.366, y + 0.008, A], [0.361, y + 0.024, A],
    [0.35, y + 0.028, A], [0.338, y + 0.022, A], [0.331, y + 0.008, A], [0.329, y - 0.012, B],
  ], 40), null, 'soft')], null, 'wokRim');
  if (big) {
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU;
      g.add(part(sph(0.0145, 6, 4), P.wrap, 'soft', { p: [Math.cos(a) * 0.35, y + 0.026, Math.sin(a) * 0.35], s: [1, 0.7, 1] }));
    }
  }
  for (const s of [-1, 1]) {
    const ear = torus(0.062, big ? 0.02 : 0.0165, 6, 10, big ? 1.9 : Math.PI);
    ear.rotateZ(big ? (Math.PI - 1.9) / 2 : 0);
    g.add(part(ear, big ? P.wrap : A, 'soft', { p: [s * 0.352, y - 0.004, 0], r: [0, Math.PI / 2, 0] }));
  }
  return noShadow(bake(g));
}

/* --------------------------------------------------------- the big table */

// Banquet table in a red cloth, the top at y = 0.76, with red stools: origin on the ground
// under its centre. Level 2: a gilt hem and circle, a glass lazy Susan with a full dinner.
function clothTable(level) {
  const big = level > 1, r = big ? 0.6 : 0.5, topY = 0.76, hem = 0.3, k = 0.1, folds = 9, R = rng(5);
  const g = group([], null, 'clothTable');
  const red = new THREE.Color(dusk(P.cloth, k)), deep = new THREE.Color(dusk(P.clothFold, k)), gold = new THREE.Color(dusk(P.gilt, k)), c = new THREE.Color();
  const cloth = lathe([[r + 0.075, hem], [r + 0.07, hem + 0.055], [r + 0.07, hem + 0.055], [r + 0.036, topY - 0.16], [r + 0.008, topY - 0.03], [r - 0.02, topY], [0, topY]], folds * 4);
  const pos = cloth.attributes.position, drop = (y) => Math.max(0, (topY - 0.03 - y) / (topY - hem)), wave = (x, z) => Math.sin(Math.atan2(z, x) * folds);
  for (let i = 0; i < pos.count; i++) {
    const s = 1 + wave(pos.getX(i), pos.getZ(i)) * 0.055 * drop(pos.getY(i));
    pos.setXYZ(i, pos.getX(i) * s, pos.getY(i), pos.getZ(i) * s);
  }
  cloth.computeVertexNormals();
  const rows = 7; // points of the profile: the lathe walks them ring by ring
  paintFn(cloth, (x, y, z, i) => (big && i % rows < 2 ? gold : c.copy(red).lerp(deep, (0.5 - wave(x, z) * 0.5) * drop(y))));
  g.add(part(cloth, null, 'soft'));
  g.add(part(cyl(0.05, 0.16, hem + 0.1, 8), dusk(0x8a9098, k), 'soft', { p: [0, (hem + 0.1) / 2, 0] }));

  // crockery on the top
  const W = dusk(C.ceramic, k * 0.5), y0 = topY + 0.004, put = (o, x, y, z) => g.add(place(o, { p: [x, y, z] }));
  const dish = (rad) => part(lathe([[0, 0], [rad * 0.6, 0], [rad, 0.02], [rad * 0.94, 0.027], [0, 0.012]], 14), W, 'soft');
  if (big) {
    g.add(part(torus(r - 0.05, 0.009, 4, 36), gold.getHex(), 'soft', { p: [0, topY + 0.002, 0], r: [Math.PI / 2, 0, 0] }));
    g.add(part(paintGrad(lathe([[0.1, 0], [0.34, 0.02], [0.35, 0.03], [0.34, 0.038], [0, 0.038]], 24), dusk(darken(P.glass, 0.25), k), P.glass, 'x'), null, 'soft', { p: [0, topY, 0] }));
    const yS = topY + 0.04;
    // steamed fish in the middle, a claypot, greens, prawns and sweet-sour pork around it
    put(place(dish(0.13), { s: [1.35, 1, 0.9] }), 0, yS, 0.02);
    const fish = sph(0.075, 10, 6);
    fish.scale(1.6, 0.42, 0.62);
    g.add(part(fish, 0xf2e2c4, 'soft', { p: [0, yS + 0.04, 0.02] }));
    g.add(part(cone(0.045, 0.06, 4), 0xe2c9a0, 'soft', { p: [0.145, yS + 0.035, 0.02], r: [0, 0, Math.PI / 2], s: [1, 1, 0.4] }));
    for (const x of [-0.05, 0, 0.05]) g.add(part(box(0.012, 0.01, 0.07), 0x57b04a, 'soft', { p: [x, yS + 0.072, 0.02], r: [0, 0.4, 0] }));
    [[2.5, 0x4f9d3a], [0.65, 0xff7a4a], [3.85, 0xe5532c], [5.6, 0xd9812c]].forEach(([a, food], i) => {
      const x = Math.cos(a) * 0.245, z = Math.sin(a) * 0.23;
      put(dish(0.082), x, yS, z);
      g.add(part(blob(0.056, { squash: 0.55, amp: 0.3, seed: i + 3, ws: 8, hs: 6 }), food, 'soft', { p: [x, yS + 0.028, z] }));
    });
  } else {
    // tea for whoever sits down
    const B = dusk(C.ceramicBlue, k);
    g.add(part(lathe([[0, 0, W], [0.06, 0, W], [0.1, 0.045, W], [0.1, 0.045, B], [0.102, 0.075, B], [0.102, 0.075, W], [0.085, 0.12, W], [0.03, 0.14, W], [0, 0.17, B]], 12), null, 'soft', { p: [0, y0, 0] }));
    g.add(part(cone(0.028, 0.13, 6), W, 'soft', { p: [0.125, y0 + 0.085, 0], r: [0, 0, -1] }));
  }
  const places = big ? 8 : 4;
  for (let i = 0; i < places; i++) {
    const a = (i / places) * TAU + TAU / places / 2, d = r - (big ? 0.14 : 0.15);
    put(dish(0.075), Math.cos(a) * d, y0, Math.sin(a) * d);
    g.add(part(lathe([[0, 0, W], [0.022, 0, W], [0.045, 0.035, W], [0.045, 0.035, dusk(P.cloth, k)], [0.047, 0.044, dusk(P.cloth, k)], [0, 0.036, W]], 10), null, 'soft', { p: [Math.cos(a) * d, y0 + 0.012, Math.sin(a) * d] }));
  }

  // round red stools; none where the customers walk in from the middle
  const seat = dusk(C.plasticRed, k), seats = big ? [0.12, 3.02, 3.95, 4.71, 5.47] : [0.1, 3.04, 4.71];
  for (const a of seats) {
    const d = r + 0.35, x = Math.cos(a) * d, z = Math.sin(a) * d, turn = R() * 3;
    g.add(part(lathe([[0.15, 0.4], [0.16, 0.42], [0.155, 0.445], [0.12, 0.45], [0, 0.44]], 14), seat, 'soft', { p: [x, 0, z] }));
    if (big) g.add(part(torus(0.12, 0.009, 4, 16), gold.getHex(), 'soft', { p: [x, 0.451, z], r: [Math.PI / 2, 0, 0] }));
    for (let i = 0; i < 4; i++) {
      const b = turn + i * (TAU / 4);
      g.add(part(cyl(0.02, 0.026, 0.42, 5), darken(seat, 0.25), 'soft', { p: [x + Math.cos(b) * 0.12, 0.21, z + Math.sin(b) * 0.12] }));
    }
  }
  return bake(g);
}

/* ------------------------------------------------------------------- fans */

// Big fan clamped to a post: origin at the clamp on the post's axis, the head in front of it
// and turned up to the cook, far enough out for a customer to wave. side = -1 left, 1 right.
// Level 2: gilt cage, red ribbons in the wind.
function postFan(side, level) {
  const big = level > 1, r = big ? 0.205 : 0.19, cage = big ? P.gilt : lighten(C.steel, 0.3), body = P.fanBody;
  const g = group([
    part(cyl(0.068, 0.068, 0.09, 12), darken(body, 0.3), 'soft'),
    part(capsule(0.024, 0.1, 3, 8), darken(body, 0.3), 'soft', { p: [side * 0.02, 0.02, 0.09], r: [1.1, 0, 0] }),
  ], null, 'postFan');
  const head = group([
    part(capsule(0.06, 0.07, 4, 12), body, 'soft', { p: [0, 0, -0.07], r: [Math.PI / 2, 0, 0] }),
    part(torus(r, 0.017, 6, 28), cage, 'soft', { p: [0, 0, 0.045] }),
    part(torus(r * 0.62, 0.006, 4, 22), cage, 'soft', { p: [0, 0, 0.06] }),
    part(torus(r, 0.013, 5, 24), darken(cage, 0.2), 'soft', { p: [0, 0, -0.035] }),
    part(cyl(0.045, 0.045, 0.022, 14), big ? P.ribbon : body, 'soft', { p: [0, 0, 0.066], r: [Math.PI / 2, 0, 0] }),
  ], { p: [side > 0 ? 0.115 : -0.075, 0.05, 0.2], r: [-0.62, -side * 0.12, 0] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    head.add(part(box(r, 0.008, 0.008), cage, 'soft', { p: [Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 0.06], r: [0, 0, a] }));
  }
  const blades = group([]);
  for (let i = 0; i < 4; i++) {
    const blade = sph(r * 0.42, 10, 5);
    blade.scale(1, 0.62, 0.08);
    blade.translate(r * 0.5, 0, 0);
    blades.add(group([part(blade, i % 2 ? P.fanBlade : lighten(P.fanBlade, 0.45), 'soft', { r: [0.35, 0, 0] })], { r: [0, 0, i * (TAU / 4)] }));
  }
  head.add(dynamic(blades, 'blades'));
  if (big) {
    // three ribbons tied to the lower edge of the cage, blown toward the cook
    [-0.75, 0, 0.75].forEach((a, i) => {
      const x = Math.sin(a) * r, y = -Math.cos(a) * r, len = i === 1 ? 0.2 : 0.16;
      const tail = sweep([[x, y, 0.05], [x + side * 0.02, y - len * 0.35, 0.09], [x - side * 0.02, y - len * 0.7, 0.085], [x + side * 0.015, y - len, 0.12]], { rx: 0.016, ry: 0.003, radial: 4, tubular: 8 });
      head.add(part(tail, i === 1 ? P.gilt : P.ribbon, 'soft'));
    });
  }
  g.add(head);
  noShadow(bake(g));
  const rest = blades.quaternion.clone(), turn = new THREE.Quaternion(), axis = new THREE.Vector3(0, 0, 1);
  g.userData.update = (t) => { blades.quaternion.copy(rest).multiply(turn.setFromAxisAngle(axis, -t * 7)); };
  return g;
}

/* ----------------------------------------------------------- the fish pond */

// A fish seen from above, `len` long, head toward +Z, lying just over the glowing water.
function pondFish(len, body, patch) {
  const back = sph(len / 2, 10, 6);
  back.scale(0.42, 0.16, 1);
  const spots = (x, y, z) => (Math.abs(z - len * 0.12) < len * 0.1 || z < -len * 0.3 ? patch : body);
  const tail = cone(len * 0.2, len * 0.32, 4);
  tail.rotateX(Math.PI / 2);
  tail.scale(1, 0.2, 1);
  const g = group([
    part(paintFn(back, spots), null, 'glow'),
    part(tail, patch, 'glow', { p: [0, 0, -len * 0.55] }),
  ]);
  for (const s of [-1, 1]) {
    const fin = sph(len * 0.14, 6, 3);
    fin.scale(1, 0.15, 0.5);
    g.add(part(fin, patch, 'glow', { p: [s * len * 0.24, 0, len * 0.14], r: [0, s * 0.6, 0] }));
    g.add(part(sph(len * 0.035, 5, 3), 0x1a1820, 'glow', { p: [s * len * 0.1, len * 0.07, len * 0.36] }));
  }
  return g;
}

// A live-seafood pond standing on the ground beside the counter: origin on the ground under
// its centre, 0.62 wide, `len` deep, the water at y = 0.6 where the cook looks down into it.
// The cook sees the half nearest the counter, so the animals keep to that side.
// side = -1 left of the counter, 1 right of it; animals = [{ node, z, range, speed, phase, turns }].
export function pond({ side, len = 1.5, wall, trim, animals }) {
  const w = 0.62, top = 0.6, g = group([], null, 'pond');
  g.add(part(rbox(w, top - 0.03, len, 0.03, 1), wall, 'gloss', { p: [0, (top - 0.03) / 2, 0] }));
  for (const s of [-1, 1]) {
    g.add(part(rbox(0.055, 0.075, len + 0.02, 0.018, 1), trim, 'gloss', { p: [s * (w / 2 - 0.02), top, 0] }));
    g.add(part(rbox(w, 0.075, 0.055, 0.018, 1), trim, 'gloss', { p: [0, top, s * (len / 2 - 0.02)] }));
  }
  const water = new THREE.PlaneGeometry(w - 0.06, len - 0.06, 3, 12);
  water.rotateX(-Math.PI / 2);
  const a = new THREE.Color(P.waterDeep), b = new THREE.Color(P.water), c = new THREE.Color();
  g.add(part(paintFn(water, (x, y, z) => c.copy(a).lerp(b, 0.55 + 0.45 * Math.sin(z * 9 + x * 7))), null, 'glow', { p: [0, top + 0.004, 0] }));
  // the front pane, for the lower menu camera
  g.add(part(paintGrad(box(w - 0.12, top - 0.2, 0.02), P.waterDeep, P.water, 'y'), null, 'glow', { p: [0, top / 2, len / 2 + 0.002] }));
  // ripples, and bubbles from the air stone
  const x0 = -side * 0.19; // the middle of what the cook sees
  for (const [z, r] of [[-len * 0.36, 0.07], [len * 0.4, 0.055]]) {
    g.add(part(torus(r, 0.006, 3, 14), P.waterLine, 'glow', { p: [x0, top + 0.008, z], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.4] }));
    for (let i = 0; i < 4; i++) g.add(part(sph(0.014 + (i % 2) * 0.008, 6, 4), 0xe6fffb, 'glow', { p: [x0 + Math.cos(i * 1.9) * 0.035, top + 0.012, z + Math.sin(i * 1.9) * 0.035] }));
  }
  for (const s of animals) g.add(dynamic(s.node, 'swimmer'));
  noShadow(bake(g));
  for (const s of animals) s.ry = s.node.rotation.y;
  g.userData.update = (t) => {
    for (const s of animals) {
      const k = t * s.speed + s.phase;
      s.node.position.set(x0 + Math.cos(k) * 0.035, top + 0.03, s.z + Math.sin(k) * s.range);
      // to and fro along the pond; a fish swings round at each end, a crab sidles back
      s.node.rotation.y = s.turns ? (1 - Math.tanh(Math.cos(k) * 3)) * Math.PI / 2 + Math.sin(t * 5 + s.phase) * 0.12 : s.ry + Math.sin(k * 3) * 0.15;
    }
  };
  g.userData.update(0);
  return g;
}
export const koi = (len, body = P.koi, patch = P.koiPale) => pondFish(len, body, patch);

// Neon fish on two short stays, facing the cook: 0.46 wide, 0.36 tall, origin at the foot of the stays.
function neonFish() {
  const g = group([], { r: [0, 0, 0] }, 'neonFish'), r = 0.014, y = 0.2;
  const tube = (pts, color, closed = false) => sign.add(part(sweep(pts.map(([x, yy]) => [x, yy, 0]), { rx: r, radial: 5, tubular: closed ? 30 : 12, closed, caps: !closed }), color, 'glow'));
  const sign = group([], { p: [0, y, 0.02], r: [-0.42, 0, 0] });
  // head toward the signboard: body, tail, gill and fin
  tube([[-0.2, 0.0], [-0.13, 0.07], [-0.02, 0.098], [0.08, 0.06], [0.135, 0.008], [0.21, 0.075], [0.205, 0], [0.21, -0.075], [0.135, -0.008], [0.08, -0.06], [-0.02, -0.098], [-0.13, -0.07]], P.neon, true);
  tube([[-0.085, 0.055], [-0.06, 0], [-0.085, -0.055]], P.neonFin);
  tube([[-0.015, 0.03], [0.045, 0], [-0.015, -0.03]], P.neonFin);
  sign.add(part(sph(0.02, 8, 5), P.gilt, 'glow', { p: [-0.135, 0.018, 0] }));
  // the dark board behind makes the tubes read by day as well
  const board = sph(0.5, 18, 8);
  board.scale(0.5, 0.29, 0.03);
  sign.add(part(board, 0x1d2140, 'glow', { p: [0.0, 0, -0.03] }));
  g.add(sign);
  for (const s of [-1, 1]) g.add(part(cyl(0.012, 0.012, 0.16, 6), dusk(C.steelDark, 0.4), 'glow', { p: [s * 0.1, 0.06, -0.03] }));
  return noShadow(bake(g));
}

/* ----------------------------------------------------------------- herbs */

// The family's herb parcels: three kraft-paper packets on red twine with roots and red dates
// between them, hanging from their origin, 0.66 long.
function herbString() {
  const g = group([], null, 'herbString');
  g.add(part(torus(0.03, 0.007, 5, 12), P.twine, 'soft', { p: [0, -0.02, 0] }));
  g.add(part(cyl(0.006, 0.006, 0.5, 5), P.twine, 'soft', { p: [0, -0.29, 0] }));
  const parcel = (y, w, turn) => {
    const pack = group([part(paintGrad(rbox(w, w * 0.86, 0.085, 0.022, 1), P.kraftShade, P.kraft, 'y'), null, 'soft')], { p: [0, y, 0.01], r: [0, turn, turn * 0.4] });
    pack.add(part(box(0.012, w * 0.88, 0.09), P.twine, 'soft'), part(box(w * 1.02, 0.012, 0.09), P.twine, 'soft', { p: [0, w * 0.2, 0] }));
    for (const s of [-1, 1]) pack.add(part(sph(0.018, 6, 4), P.twine, 'soft', { p: [s * 0.018, w * 0.2, 0.048], s: [1.3, 0.8, 0.6] }));
    return pack;
  };
  g.add(parcel(-0.13, 0.2, 0.12), parcel(-0.43, 0.24, -0.1));
  // dried roots and leaves fanned out under each parcel, red dates on the twine
  for (const [y, n] of [[-0.25, 5], [-0.57, 7]]) for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 1.9, len = 0.12 + (i % 2) * 0.03;
    g.add(part(cyl(0.012, 0.007, len, 5), i % 3 === 1 ? P.leafDry : P.root, 'soft', { p: [Math.sin(a) * len * 0.5, y - Math.cos(a) * len * 0.45, 0.02], r: [0, 0, a] }));
  }
  for (const [x, y] of [[-0.03, -0.262], [0.03, -0.262], [0, -0.285], [-0.034, -0.582], [0.034, -0.582], [0, -0.61]]) g.add(part(sph(0.022, 7, 5), P.jujube, 'soft', { p: [x, y, 0.06] }));
  noShadow(bake(g));
  g.add(brushed('药', 0.14, { color: '#fff1d0', bg: '#c22a1f', radius: 0.35, padX: 0.16, padY: 0.06, t: { p: [0, -0.46, 0.062] } }));
  return g;
}

/* ------------------------------------------------------------- 镬气心得 */

// Framed plaque with the two characters 镬气, standing on two stays: 0.5 wide, 0.36 tall,
// origin at the foot of the stays, leaning back to face the cook.
function heiPlaque() {
  const w = 0.44, h = 0.27, g = group([], null, 'heiPlaque');
  const board = group([
    part(rbox(w + 0.05, h + 0.05, 0.04, 0.02, 1), darken(P.gilt, 0.12), 'glow', { p: [0, 0, -0.012] }),
    part(rbox(w, h, 0.03, 0.012, 1), P.lacquer, 'glow', { p: [0, 0, 0.004] }),
  ], { p: [0, 0.2, 0.02], r: [-0.42, 0, 0] });
  // a flame at each upper corner of the frame
  for (const s of [-1, 1]) board.add(part(tongue(0.1, 0.06), null, 'glow', { p: [s * (w / 2 + 0.01), h / 2 - 0.02, 0.005], r: [0, 0, -s * 0.35], s: [1, 1, 0.5] }));
  g.add(board);
  for (const s of [-1, 1]) g.add(part(cyl(0.012, 0.012, 0.16, 6), dusk(C.steelDark, 0.4), 'glow', { p: [s * 0.13, 0.05, -0.03] }));
  noShadow(bake(g));
  g.add(brushed('镬气', 0.22, { color: '#ffe9a0', padX: 0.06, padY: 0.02, t: { p: [0, 0.2 + 0.024 * Math.sin(0.42), 0.02 + 0.024 * Math.cos(0.42)], r: [-0.42, 0, 0] } }));
  return g;
}

/* ------------------------------------------------------------------- looks */

const ROOF = { x: 1.31, y: 2.6, z: -1.8 }; // the far corners of the zinc roof, beside the signboard

export const UPGRADE_LOOKS = {
  fire: (level, env) => [env.add(burnerCrowns(env.stations, level), 0, Y, D.wokZ)],

  // a rim belongs to its wok: it hangs on the node the game tosses and shakes
  thick: (level, env) => env.stations.filter((st) => st.type === 'wok').map((st) => {
    const rim = env.add(wokRim(level));
    st.rig.node.add(rim);
    return rim;
  }),

  cloth: (level, env) => [env.add(clothTable(level), 0, 0, -2.48)],

  tank: (level, env) => [
    env.add(pond({
      side: 1, wall: P.pondTile, trim: lighten(C.steel, 0.25),
      animals: [
        { node: koi(0.24), z: -0.3, range: 0.26, speed: 0.55, phase: 0.4, turns: true },
        { node: koi(0.2, P.koiRed), z: 0.12, range: 0.24, speed: 0.7, phase: 2.6, turns: true },
        { node: koi(0.17, P.koiPale, P.koi), z: 0.42, range: 0.2, speed: 0.62, phase: 4.6, turns: true },
      ],
    }), 1.745, 0, 0.05),
    env.add(neonFish(), ROOF.x, ROOF.y, ROOF.z),
  ],

  herbs: (level, env) => [env.add(herbString(), -POST.x - 0.03, 1.69, POST.z + 0.09)],

  fans: (level, env) => (level > 1 ? [1, -1] : [1]).map((s) => env.add(postFan(s, level), s * POST.x, s > 0 ? 1.76 : 2.06, POST.z)),

  hei: (level, env) => [env.add(heiPlaque(), -ROOF.x, ROOF.y, ROOF.z)],
};
