// Stage-3 (大炒) cooking hardware: the two stations that stand beside the woks.
//   claypotStove()  瓦煲: a sandy claypot on a red-clay charcoal brazier
//   steamer()       蒸笼: a bamboo steamer basket over a steel pot on a low gas stove
// What cooks in them is drawn by daidish.js to the numbers in dims.js; each station
// says where its food goes in userData. Both are built for the cook's camera, which
// looks from +Z and 48 to 57 degrees down: everything that matters shows from there.
import {
  THREE, C, rng, lerp, clamp, TAU, part, group, bake, dynamic, merge,
  lathe, torus, cyl, rbox, box, sph, disc, slab, sweep, blob, paint, mix, darken, lighten, glow,
} from './kit.js';
import { D, stationLayout } from './dims.js';
import { wok, burner } from './cookware.js';
import { burnerFlame } from './fx.js';

const smooth = (t) => t * t * (3 - 2 * t);
const col = (hex) => new THREE.Color(hex);

/* ---------------------------------------------------------------- palette */

// Colours the shared palette lacks.
const P = {
  // claypot: pale unglazed clay, sooty where the fire licks it, dark glaze inside
  sand: 0xe8d6b2, sandLight: 0xf4e7ca, sandShade: 0xc9a97d, potSoot: 0x5e4336,
  glaze: 0x4b2b18, glazeDeep: 0x29170d,
  // charcoal brazier: fired red clay, black inside
  clay: 0x86402f, clayLight: 0xa45a40, clayDark: 0x5a281d, soot: 0x1d1618,
  wire: 0x8b949a,
  // bamboo steamer: golden strips, honey-brown hoops
  bamboo: 0xe9d49c, bambooLight: 0xf4e6bc, bambooHoop: 0xba8e4c, bambooDark: 0x8b5e2c,
  weaveLight: 0xf0deac, weaveDark: 0xd9be84,
  stoveEnamel: 0x474c55, stoveIron: 0x2f3238,
};

// Fire colours as THREE.Color, ready to be mixed per vertex.
const FIRE = {
  // [crust, heart] of a charcoal lump at the four named levels
  coalCold: [col(0x1b1719), col(0x4a4246)], coalIdle: [col(0x32110e), col(0xa82a18)],
  coalCook: [col(0xc23a10), col(0xffad3d)], coalFever: [col(0xf06a18), col(0xffe88f)],
  // charcoal flames: [root, body, tip]
  emberCook: [col(0xffe45e), col(C.flame), col(C.flameTip)], emberFever: [col(0xfff2a2), col(0xffb21f), col(0xff3a12)],
  haloIdle: col(0xc4311b), haloCook: col(0xff8a2a), haloFever: col(0xffa23a),
  // gas flames
  gasPilot: [col(0x1f48f5), col(0x3f8cff), col(0x9fdcff)], gasCook: [col(0x2f6bff), col(C.flameBlue), col(C.flame)],
  gasFever: [col(0x3d7dff), col(0xffe45e), col(C.flameTip)],
  haloGas: col(0x4f8dff),
};

/* ------------------------------------------------------------------- fire */

// A fire level that eases exactly like fx.js burnerFlame: about a quarter of a second
// to settle, so a station and the woks beside it flare up together.
function easedLevel() {
  let target = 0, level = 0;
  return {
    set(v, snap) { target = clamp(v, 0, 1.6); if (snap) level = target; },
    step(dt) {
      level = lerp(target, level, Math.exp(-dt * 9));
      if (Math.abs(level - target) < 0.004) level = target;
      return level;
    },
  };
}

// The three blends every fire here is drawn from: lighting up (0 .. 0.35), heating
// from idle to cooking (0.35 .. 1) and the fever on top (1 .. 1.6).
function heatOf(level) {
  return { ignite: clamp(level / 0.35), hot: smooth(clamp((level - 0.35) / 0.65)), fever: clamp((level - 1) / 0.6) };
}

const RINGS = 4; // cross-sections along one tongue (plus a single tip vertex)
const SIDES = 6; // vertices per cross-section
const TONGUE_VERTS = RINGS * SIDES + 1;

// Outline of a tongue: half-width (0..1) from root (u = 0) to tip (u = 1). A teardrop.
function tongueWidth(u) {
  if (u < 0.3) { const v = 1 - u / 0.3; return 0.35 + 0.65 * Math.sqrt(1 - v * v); }
  const v = (u - 0.3) / 0.7;
  return Math.pow(1 - v * v, 0.8);
}

// A ring of flame tongues that is redrawn on the CPU every frame: the technique of
// fx.js burnerFlame cut down to what a small stove needs (a tongue is 25 vertices).
// Tongues root on a circle of `radius` at height `y` and grow up and outward.
// Returns { geo, write }. write(pos, colour, first, t, look) draws the tongues into
// the arrays of whatever mesh holds them, starting at vertex `first`; look = {
//   len, halfW      length and half-width of a full-size tongue (metres)
//   lean, curl      angle from vertical at the root, and how it changes by the tip (radians)
//   sway, flicker   sideways whip and breathing, as shares of the length
//   near, far       length factor for the tongues nearest the cook and farthest away
//   colours         [root, body, tip] as THREE.Color }
function flameRing({ count, radius, y = 0, seed = 7 }) {
  const R = rng(seed);
  const tongues = [];
  for (let i = 0; i < count; i++) {
    // slot 0 sits straight behind the pot (-Z), so a tall flame crowns the far side
    const a = -Math.PI / 2 + ((i + (R() - 0.5) * 0.3) / count) * TAU;
    tongues.push({
      cos: Math.cos(a), sin: Math.sin(a),
      size: (i % 2 ? 0.72 : 1) * lerp(0.92, 1.1, R()), // tall and short flames alternate
      cookSide: smooth(clamp(Math.sin(a) * 0.5 + 0.5)), // 1 = nearest the cook (+Z)
      phase: R() * TAU, speed: lerp(0.85, 1.2, R()),
    });
  }
  const idx = [];
  for (let i = 0; i < count; i++) {
    const o = i * TONGUE_VERTS;
    for (let j = 0; j < RINGS - 1; j++) for (let k = 0; k < SIDES; k++) {
      const a = o + j * SIDES + k, b = o + j * SIDES + ((k + 1) % SIDES), c = a + SIDES, d = b + SIDES;
      idx.push(a, c, b, b, c, d);
    }
    const last = o + (RINGS - 1) * SIDES, tip = o + RINGS * SIDES;
    for (let k = 0; k < SIDES; k++) idx.push(last + k, tip, last + ((k + 1) % SIDES));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * TONGUE_VERTS * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * TONGUE_VERTS * 3), 3));
  geo.setIndex(idx);

  const tint = new THREE.Color();
  function write(pos, colour, first, t, look) {
    const [cRoot, cBody, cTip] = look.colours;
    for (let i = 0; i < count; i++) {
      const g = tongues[i], w = t * g.speed, o = first + i * TONGUE_VERTS;
      const L = look.len * g.size * lerp(look.far, look.near, g.cookSide) *
        (1 + look.flicker * (Math.sin(w * 11 + g.phase) * 0.6 + Math.sin(w * 17.3 + g.phase * 2.7) * 0.4));
      const W = look.halfW * (0.75 + g.size * 0.25);
      let rho = radius, py = y;
      for (let j = 0; j <= RINGS; j++) {
        const u = j / RINGS, lean = look.lean + look.curl * u;
        const tRho = Math.sin(lean), tY = Math.cos(lean); // direction of the tongue here
        if (j > 0) { rho += tRho * L / RINGS; py += tY * L / RINGS; }
        const side = look.sway * u * Math.sqrt(u) * L * Math.sin(w * 7.5 + g.phase - u * 3.2);
        const cx = g.cos * rho - g.sin * side, cz = g.sin * rho + g.cos * side;
        if (u < 0.3) tint.lerpColors(cRoot, cBody, smooth(u / 0.3)); else tint.lerpColors(cBody, cTip, smooth((u - 0.3) / 0.7));
        if (j === RINGS) {
          const v = (o + RINGS * SIDES) * 3;
          pos[v] = cx; pos[v + 1] = py; pos[v + 2] = cz;
          colour[v] = tint.r; colour[v + 1] = tint.g; colour[v + 2] = tint.b;
          break;
        }
        const wide = W * tongueWidth(u), thick = wide * 0.62;
        for (let k = 0; k < SIDES; k++) {
          const psi = (k / SIDES) * TAU, across = Math.cos(psi) * wide, out = Math.sin(psi) * thick;
          const v = (o + j * SIDES + k) * 3, rr = -tY * out; // the thin axis is square to the tongue
          pos[v] = cx + g.cos * rr - g.sin * across;
          pos[v + 1] = py + tRho * out;
          pos[v + 2] = cz + g.sin * rr + g.cos * across;
          colour[v] = tint.r; colour[v + 1] = tint.g; colour[v + 2] = tint.b;
        }
      }
    }
  }
  return { geo, write };
}

// The vertices of an animated mesh move every frame: give it fixed bounds (a box
// `r` around the axis from y0 to y1) instead of recomputed ones, and tell the GPU
// the buffers change.
function animatedMesh(geo, kind, name, { r, y0, y1 }) {
  geo.attributes.position.setUsage(THREE.DynamicDrawUsage);
  geo.attributes.color.setUsage(THREE.DynamicDrawUsage);
  geo.boundingBox = new THREE.Box3(new THREE.Vector3(-r, y0, -r), new THREE.Vector3(r, y1, r));
  geo.boundingSphere = geo.boundingBox.getBoundingSphere(new THREE.Sphere());
  return dynamic(part(geo, null, kind), name);
}

// Lens glare rather than a light, as in fx.js: drawn over everything so the counter
// and the pot never slice the halo with a hard edge.
function fireHalo(x, y, z) {
  const halo = glow(C.flame, 1, 0, { p: [x, y, z] });
  halo.material.depthTest = false;
  return halo;
}

/* ---------------------------------------------------------- claypot stove */

const POT = {
  y: 0.152, // underside of the pot above the counter
  rimY: 0.3, foodY: 0.255,
  handleAz: Math.PI / 4, // the handle points toward the cook's right hand, clear of the wok on the left
};
const BRAZIER = {
  rimY: 0.146, floorY: 0.118, innerR: 0.214,
  wallLean: 0.238, // the wall narrows upward (radians from vertical) so its front shows from above
  coalR: 0.182, // the ring of coals between the pot and the brazier wall
};
// Where the air hole sits on the brazier wall (the foot of its arch, just inside the
// wall's surface), and a point on its tilted face: x across, h up the wall, out =
// proud of the wall.
const AIR_HOLE = { y: 0.036, z: 0.248 };
function onAirHole(x, h, out) {
  const c = Math.cos(BRAZIER.wallLean), s = Math.sin(BRAZIER.wallLean);
  return [x, AIR_HOLE.y + h * c + out * s, AIR_HOLE.z - h * s + out * c];
}

// Red-clay charcoal brazier: a squat drum, wider at the foot, with a thick collar,
// three fire-bricks that carry the pot and an arched air hole on the cook's side.
function brazierParts() {
  const body = lathe([
    [0.25, 0, P.clayDark], [0.262, 0.012, P.clayDark], [0.262, 0.028, P.clayDark], [0.256, 0.034, P.clay],
    [0.238, 0.108, P.clay], [0.238, 0.108, P.clayLight], [0.247, 0.115, P.clayLight], [0.247, 0.138, P.clayLight], // collar
    [0.239, BRAZIER.rimY, P.clayLight], [0.226, BRAZIER.rimY, P.clayDark], [0.226, BRAZIER.rimY, P.soot],
    [BRAZIER.innerR, BRAZIER.floorY, P.soot], [0, BRAZIER.floorY, P.soot],
  ], 26);
  const parts = [part(body, null, 'matte')];
  for (const az of [1 / 6, 1 / 2, 5 / 6]) { // two bricks show at the front corners, one hides at the back
    const a = az * TAU;
    parts.push(part(rbox(0.044, 0.042, 0.09, 0.012, 1), P.clay, 'matte', { p: [Math.sin(a) * 0.195, 0.151, Math.cos(a) * 0.195], r: [0, a, 0] }));
  }
  // The air hole cannot be cut out: a black arch stands a little proud of the wall
  // inside a raised clay frame, and the fire puts glowing coals in it.
  const w = 0.052, straight = 0.022, arch = [[-w, 0], [w, 0]];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; arch.push([Math.cos(a) * w, -(straight + Math.sin(a) * w)]); }
  const frame = arch.slice(2).map(([x, z]) => [x, 0.012, z]);
  parts.push(group([
    part(slab(arch, 0.012, 0, 4), P.soot, 'matte'),
    part(sweep([[w, 0.012, 0], ...frame, [-w, 0.012, 0]], { rx: 0.012, radial: 4, tubular: 10 }), P.clayLight, 'matte'),
  ], { p: [0, AIR_HOLE.y, AIR_HOLE.z], r: [Math.PI / 2 - BRAZIER.wallLean, 0, 0] }));
  return parts;
}

// Chinese claypot (瓦煲) without its lid: unglazed sandy clay outside, dark glaze
// inside, one hollow stub handle and the wire cage that keeps it from cracking.
function claypotParts() {
  const y = (dy) => POT.y + dy;
  const outside = lathe([
    [0, y(0), P.potSoot], [0.1, y(0), P.potSoot], [0.142, y(0.012), P.potSoot], [0.178, y(0.045), mix(P.potSoot, P.sandShade, 0.8)],
    [0.194, y(0.082), P.sand], [0.196, y(0.108), P.sand], [0.19, y(0.122), P.sand], // round belly up to the neck
    [D.claypotR, y(0.13), P.sand], [D.claypotR, y(0.142), P.sandLight], [0.195, POT.rimY, P.sandLight], [0.176, POT.rimY, P.sandLight], // thick lip
  ], 28);
  // The inside is shallow on purpose: the food disc sits just under the rim, where the
  // cook's camera sees all of it.
  const inside = lathe([
    [0.176, POT.rimY, P.glaze], [0.173, POT.rimY - 0.008, P.glaze], [0.168, POT.foodY + 0.004, P.glaze],
    [0.16, POT.foodY - 0.004, P.glazeDeep], [0, POT.foodY - 0.005, P.glazeDeep],
  ], 28);
  const parts = [part(outside, null, 'matte'), part(inside, null, 'gloss')];

  // wire cage: a hoop under the lip, a hoop round the belly and six stays between them
  parts.push(part(torus(0.193, 0.006, 4, 20), P.wire, 'metal', { p: [0, y(0.121), 0], r: [Math.PI / 2, 0, 0] }));
  parts.push(part(torus(0.183, 0.006, 4, 20), P.wire, 'metal', { p: [0, y(0.05), 0], r: [Math.PI / 2, 0, 0] }));
  for (let i = 0; i < 6; i++) {
    const stay = sweep([[0.194, y(0.121), 0], [0.2, y(0.095), 0], [0.183, y(0.05), 0], [0.15, y(0.016), 0]], { rx: 0.0045, radial: 3, tubular: 4, caps: false });
    parts.push(part(stay, P.wire, 'metal', { r: [0, ((i + 0.5) / 6) * TAU, 0] }));
  }

  // The handle is modelled along +Y, then laid over (X) and turned to its side (Y):
  // two nested rotations, because one Euler triple would apply them the other way round.
  const handle = lathe([
    [0.024, 0, P.sand], [0.026, 0.05, P.sand], [0.031, 0.122, P.sand], [0.035, 0.138, P.sandLight],
    [0.032, 0.149, P.sandLight], [0.021, 0.15, P.sandLight], [0.021, 0.15, P.potSoot], [0.018, 0.13, P.potSoot], [0, 0.128, P.potSoot],
  ], 10);
  const laid = group([part(handle, null, 'matte')], { r: [Math.PI / 2 - 0.24, 0, 0] });
  parts.push(group([laid], { p: [Math.sin(POT.handleAz) * 0.174, y(0.116), Math.cos(POT.handleAz) * 0.174], r: [0, POT.handleAz, 0] }));
  return parts;
}

// Coals and flames of the brazier in ONE animated 'glow' mesh, plus the halo.
// Returns { node, halo, draw(t, level) }.
function charcoalFire() {
  const R = rng(905);
  const coals = [], heat = [], phase = [];
  const addCoal = (r, x, y, z, seed) => {
    const g = blob(r, { squash: 0.8, amp: 0.22, freq: 2.4, seed, ws: 8, hs: 4 });
    g.rotateY(R() * TAU);
    g.translate(x, y, z);
    // every lump has its own temperature, mottled by a little noise so it reads as an ember
    const base = lerp(0.3, 0.8, R()), pos = g.attributes.position, o1 = R() * TAU, o2 = R() * TAU, ph = R() * TAU;
    for (let i = 0; i < pos.count; i++) {
      heat.push(clamp(base + 0.3 * Math.sin(pos.getX(i) * 130 + o1) * Math.cos(pos.getZ(i) * 130 + o2) + (R() - 0.5) * 0.2));
      phase.push(ph + R() * 1.5);
    }
    coals.push(g);
  };
  // lumps fill the three gaps between the fire-bricks; the gap at az 0 faces the cook
  // and is packed tighter than the two the pot hides
  let seed = 31;
  for (const [gap, offsets] of [[0, [-39, -13, 13, 39]], [1 / 3, [-27, 0, 27]], [2 / 3, [-27, 0, 27]]]) for (const off of offsets) {
    const a = gap * TAU + (off * Math.PI) / 180, r = lerp(0.03, 0.036, R());
    addCoal(r, Math.sin(a) * BRAZIER.coalR, BRAZIER.floorY + r * 0.6, Math.cos(a) * BRAZIER.coalR, seed++);
  }
  // and three glowing in the air hole
  for (const [x, h] of [[-0.024, 0.018], [0.023, 0.021], [0.001, 0.05]]) addCoal(0.025, ...onAirHole(x, h, 0.008), seed++);

  const flames = flameRing({ count: 9, radius: 0.21, y: BRAZIER.rimY, seed: 43 });
  const geo = merge([...coals, flames.geo]);
  const coalVerts = heat.length;
  const node = animatedMesh(geo, 'glow', 'fire', { r: 0.3, y0: 0, y1: 0.46 });
  const halo = fireHalo(0, POT.y + 0.02, 0.17);
  const pos = geo.attributes.position.array, colour = geo.attributes.color.array;
  const crust = new THREE.Color(), heart = new THREE.Color();
  const look = { len: 0, halfW: 0, lean: 0.08, curl: 0.16, sway: 0.1, flicker: 0.14, near: 1, far: 1, colours: [col(0), col(0), col(0)] };

  function draw(t, level) {
    const { ignite, hot, fever } = heatOf(level);
    crust.lerpColors(FIRE.coalCold[0], FIRE.coalIdle[0], ignite).lerp(FIRE.coalCook[0], hot).lerp(FIRE.coalFever[0], fever);
    heart.lerpColors(FIRE.coalCold[1], FIRE.coalIdle[1], ignite).lerp(FIRE.coalCook[1], hot).lerp(FIRE.coalFever[1], fever);
    const shimmer = 0.16 * ignite;
    for (let i = 0; i < coalVerts; i++) {
      const k = clamp(heat[i] + shimmer * Math.sin(t * 2.6 + phase[i]));
      colour[i * 3] = lerp(crust.r, heart.r, k); colour[i * 3 + 1] = lerp(crust.g, heart.g, k); colour[i * 3 + 2] = lerp(crust.b, heart.b, k);
    }
    // Idle coals only glow; flames grow out of them as the stove heats. The cook-side
    // tongues stay low (above all in a fever) so they never hide the food.
    look.len = lerp(0, 0.14, hot) + fever * 0.1;
    look.halfW = lerp(0.014, 0.03, hot) + fever * 0.008;
    look.sway = 0.1 + fever * 0.05;
    look.flicker = 0.14 + fever * 0.08;
    look.far = 1.1 + fever * 0.15;
    look.near = lerp(0.85, 0.6, fever);
    for (let i = 0; i < 3; i++) look.colours[i].lerpColors(FIRE.emberCook[i], FIRE.emberFever[i], fever);
    flames.write(pos, colour, coalVerts, t, look);
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;

    const pulse = 1 + 0.07 * Math.sin(t * 13) + 0.05 * Math.sin(t * 21.7);
    halo.material.color.copy(FIRE.haloIdle).lerp(FIRE.haloCook, hot).lerp(FIRE.haloFever, fever);
    halo.material.opacity = (lerp(0.3, 0.42, hot) + fever * 0.28) * ignite * pulse;
    halo.scale.setScalar((lerp(0.5, 0.78, hot) + fever * 0.55) * (0.94 + 0.06 * pulse));
    halo.visible = level > 0;
  }
  return { node, halo, draw };
}

// 瓦煲 station: an empty claypot on its charcoal brazier. Origin on the counter top
// at the station centre; fits D.smallStationW x D.stationD.
// userData.rimY: top of the pot's rim (its outer radius is D.claypotR).
// userData.foodY / foodR: origin and radius of the food disc inside the pot.
// userData.setLevel(v, snap): 0 cold dark coals, 0.35 a dull red glow, 1 bright coals
//   with small flames round the pot's base, 1.6 fever; eases like fx.js burnerFlame.
// userData.update(t, dt): easing, shimmer and flicker. Call every frame.
export function claypotStove() {
  const fire = charcoalFire();
  const g = group([...brazierParts(), ...claypotParts(), fire.node, fire.halo], null, 'claypotStove');
  const level = easedLevel();
  g.userData.rimY = POT.rimY;
  g.userData.foodY = POT.foodY;
  g.userData.foodR = D.claypotFoodR;
  g.userData.setLevel = (v, snap = false) => level.set(v, snap);
  g.userData.update = (t, dt = 1 / 60) => fire.draw(t, level.step(dt));
  fire.draw(0, 0);
  return bake(g);
}

/* ---------------------------------------------------------------- steamer */

const STEAMER = {
  potY: 0.062, potR: 0.246, // steel pot: underside height and body radius
  basketY: 0.174, foodY: 0.2, rimY: 0.27,
  innerR: D.steamerR - 0.023,
  lidR: D.steamerR + 0.006, lidTop: 0.152, // the lid caps the basket; lidTop = its height with the knob
};
// Open, the lid leans against the back of the basket with its lower edge on the
// counter behind the stove: from the cook's camera it is seen almost edge-on, so it
// hides neither the food nor much of the pass behind it.
const LID_OPEN = { y: 0.243, z: -0.271, tilt: -1.082, lift: 0.09 };

// Paint a surface of revolution as a basket weave: `around` x `bands` cells of two
// alternating tones, one flat tone per cell (the geometry comes back un-indexed).
function paintWeave(indexed, { around, bands, rMax, light, dark }) {
  const geo = indexed.toNonIndexed();
  const pos = geo.attributes.position, colour = new Float32Array(pos.count * 3);
  const a = col(light), b = col(dark);
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const cell = Math.floor(((Math.atan2(cz, cx) + Math.PI) / TAU) * around) + Math.floor((Math.hypot(cx, cz) / rMax) * bands);
    const c = cell % 2 ? a : b;
    for (let k = 0; k < 3; k++) { colour[(i + k) * 3] = c.r; colour[(i + k) * 3 + 1] = c.g; colour[(i + k) * 3 + 2] = c.b; }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  return geo;
}

// Low single-ring gas stove with the steel pot of simmering water standing on it.
function steamPotParts() {
  const S = STEAMER, parts = [];
  parts.push(part(rbox(0.52, 0.04, 0.58, 0.02, 1), P.stoveEnamel, 'soft', { p: [0, 0.02, 0] }));
  parts.push(part(cyl(0.205, 0.215, 0.012, 24), P.stoveIron, 'metal', { p: [0, 0.045, 0] }));
  for (let i = 0; i < 4; i++) { // pot supports reach out to the corners, where they show
    const a = ((i + 0.5) / 4) * TAU;
    parts.push(part(box(0.03, 0.024, 0.11), P.stoveIron, 'metal', { p: [Math.sin(a) * 0.235, 0.05, Math.cos(a) * 0.235], r: [0, a, 0] }));
  }
  parts.push(part(cyl(0.022, 0.025, 0.024, 12), C.plasticRed, 'soft', { p: [0, 0.05, 0.262] })); // gas knob, cook's side

  // polished steel, pale so it still reads as steel in the dim night reflections;
  // the bottom of a working pot is heat-stained
  const bright = lighten(C.steel, 0.6), stained = mix(C.steel, 0x8a6f58, 0.4);
  parts.push(part(lathe([
    [0.222, S.potY, stained], [0.24, S.potY + 0.006, stained], [S.potR, S.potY + 0.022, lighten(C.steel, 0.3)],
    [S.potR, S.basketY - 0.012, bright], [S.potR + 0.007, S.basketY - 0.006, bright],
    [S.potR + 0.005, S.basketY + 0.002, bright], [S.potR - 0.012, S.basketY + 0.002, C.steel],
  ], 32), null, 'metal'));
  for (const side of [1, -1]) {
    // drooping loop handles: the lower half of each shows past the basket above
    const ear = torus(0.025, 0.008, 4, 6, Math.PI);
    ear.rotateX(Math.PI / 2 + 0.45);
    parts.push(part(ear, C.steelDark, 'metal', { p: [side * (S.potR - 0.003), S.potY + 0.074, 0], r: [0, side * Math.PI / 2, 0] }));
  }
  return parts;
}

// Bamboo steamer basket: a bent-strip wall between two hoops, open slats for a floor.
function basketParts() {
  const S = STEAMER, R = D.steamerR, wall = R - 0.007, y0 = S.basketY, y1 = S.rimY;
  const parts = [part(lathe([
    [R - 0.004, y0, P.bambooHoop], [R, y0 + 0.004, P.bambooHoop], [R, y0 + 0.026, P.bambooHoop],
    [wall, y0 + 0.028, P.bamboo], [wall, y1 - 0.028, P.bamboo],
    [R, y1 - 0.026, P.bambooHoop], [R, y1 - 0.005, P.bambooHoop], [R - 0.005, y1, P.bambooLight],
    [S.innerR + 0.004, y1, P.bambooLight], [S.innerR, y1 - 0.004, P.bamboo], [S.innerR, S.foodY - 0.008, darken(P.bamboo, 0.15)],
  ], 32), null, 'soft')];
  // lashings where the wall strip overlaps itself
  for (const az of [-0.7, 0.7, Math.PI - 0.7, Math.PI + 0.7]) {
    parts.push(part(box(0.016, y1 - y0 - 0.05, 0.006), P.bambooDark, 'soft', { p: [Math.sin(az) * wall, (y0 + y1) / 2, Math.cos(az) * wall], r: [0, az, 0] }));
  }
  // the floor: slats with dark gaps for the steam to come through
  parts.push(part(disc(S.innerR, 28), darken(P.bambooDark, 0.45), 'soft', { p: [0, S.foodY - 0.008, 0] }));
  const pitch = 0.05, slatW = 0.037;
  for (let i = -4; i <= 4; i++) {
    const z = i * pitch, half = Math.sqrt(S.innerR ** 2 - (Math.abs(z) + slatW / 2) ** 2) - 0.003;
    parts.push(part(box(half * 2, 0.008, slatW), i % 2 ? P.bamboo : P.bambooLight, 'soft', { p: [0, S.foodY - 0.004, z] }));
  }
  return parts;
}

// Domed woven lid with a wooden knob. Pivot: centre of its underside. It is a hollow
// shell, so food up to 0.1 high fits under it.
function steamerLid() {
  const R = STEAMER.lidR, domeR = R - 0.01, domeY = 0.034, domeH = 0.08;
  const shell = lathe([
    [0, 0.1, P.bamboo], [0.15, 0.08, P.bamboo], [R - 0.018, 0.03, P.bamboo], [R - 0.018, 0, P.bamboo], // inside
    [R - 0.018, 0, P.bambooHoop], [R - 0.003, 0, P.bambooHoop], [R, 0.004, P.bambooHoop], [R, 0.03, P.bambooHoop], // hoop
    [domeR, 0.036, P.bambooHoop],
  ], 32);
  const steps = 8, profile = [];
  for (let i = 0; i <= steps; i++) { const k = 1 - i / steps; profile.push([domeR * k, domeY + domeH * (1 - k * k)]); }
  const dome = paintWeave(lathe(profile, 32), { around: 32, bands: 8, rMax: domeR, light: P.weaveLight, dark: P.weaveDark });
  const top = domeY + domeH;
  const knob = lathe([[0.024, top - 0.006], [0.02, top + 0.008], [0.036, top + 0.015], [0.042, top + 0.026], [0.034, top + 0.036], [0, STEAMER.lidTop]], 12);
  return dynamic(group([part(shell, null, 'soft'), part(dome, null, 'soft'), part(knob, P.bambooDark, 'soft')]), 'lid');
}

// Steam escaping under the lid: cotton-wool puffs that swell out of the seam, rise
// and melt away, all in one small mesh that is redrawn every frame. They are 'matte',
// not 'glow': the scene lights them like everything else.
// vents = [[azimuth, radius, y], ...], azimuth in radians from +Z toward +X.
// Returns { node, draw(t, amount) }, amount 0 = none.
function steamPuffs(vents, seed) {
  const R = rng(seed), perVent = 2;
  const puffs = vents.flatMap(([az, r, y]) => Array.from({ length: perVent }, (_, k) => ({
    x: Math.sin(az) * r, y, z: Math.cos(az) * r, outX: Math.sin(az), outZ: Math.cos(az),
    offset: k / perVent + R() * 0.15, rate: lerp(0.55, 0.75, R()), size: lerp(0.036, 0.045, R()), wobble: R() * TAU,
  })));
  const geo = merge(puffs.map(() => paint(sph(1, 10, 6), 0xffffff)));
  const unit = Float32Array.from(geo.attributes.position.array), perPuff = unit.length / 3 / puffs.length;
  const node = animatedMesh(geo, 'matte', 'steam', { r: 0.36, y0: 0.24, y1: 0.5 });
  node.castShadow = false; // steam is lit, but it must not throw hard shadows on the lid
  const pos = geo.attributes.position.array;

  function draw(t, amount) {
    node.visible = amount > 0.01;
    if (!node.visible) return;
    const strength = Math.min(amount, 1.3);
    for (let i = 0; i < puffs.length; i++) {
      const g = puffs[i], life = (t * g.rate + g.offset) % 1;
      const s = g.size * (0.5 + 0.5 * strength) * Math.pow(Math.sin(Math.PI * life), 0.6);
      const out = 0.012 + 0.05 * life, side = 0.014 * life * Math.sin(t * 3 + g.wobble);
      const cx = g.x + g.outX * out + g.outZ * side, cy = g.y + (0.07 + 0.1 * strength) * life, cz = g.z + g.outZ * out - g.outX * side;
      for (let v = i * perPuff * 3, end = v + perPuff * 3; v < end; v += 3) {
        pos[v] = cx + unit[v] * s; pos[v + 1] = cy + unit[v + 1] * s; pos[v + 2] = cz + unit[v + 2] * s;
      }
    }
    geo.attributes.position.needsUpdate = true;
  }
  return { node, draw };
}

// Gas flame under the steamer pot: little tongues that curl out from under the pot
// and up its side, in one animated 'glow' mesh, plus the halo.
function gasFire() {
  const flames = flameRing({ count: 9, radius: 0.228, y: 0.05, seed: 58 });
  const geo = flames.geo;
  const node = animatedMesh(geo, 'glow', 'flame', { r: 0.32, y0: 0.03, y1: 0.26 });
  const halo = fireHalo(0, 0.08, 0.27);
  const look = { len: 0, halfW: 0, lean: 1.15, curl: -1.05, sway: 0.08, flicker: 0.12, near: 1, far: 1, colours: [col(0), col(0), col(0)] };

  function draw(t, level) {
    node.visible = halo.visible = level > 0;
    if (!node.visible) return;
    const { ignite, hot, fever } = heatOf(level);
    // a steamer wants a steady modest flame: even in a fever it only climbs the pot
    look.len = lerp(0.05 * ignite, 0.105, hot) + fever * 0.035;
    look.halfW = lerp(0.016, 0.026, hot) + fever * 0.004;
    look.flicker = lerp(0.1, 0.14, hot) + fever * 0.06;
    for (let i = 0; i < 3; i++) look.colours[i].lerpColors(FIRE.gasPilot[i], FIRE.gasCook[i], hot).lerp(FIRE.gasFever[i], fever);
    flames.write(geo.attributes.position.array, geo.attributes.color.array, 0, t, look);
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;

    const pulse = 1 + 0.07 * Math.sin(t * 13) + 0.05 * Math.sin(t * 21.7);
    halo.material.color.copy(FIRE.haloGas).lerp(FIRE.haloCook, hot);
    halo.material.opacity = (lerp(0.4, 0.3, hot) + fever * 0.15) * ignite * pulse;
    halo.scale.setScalar((lerp(0.45, 0.6, hot) + fever * 0.25) * (0.94 + 0.06 * pulse));
  }
  return { node, halo, draw };
}

// 蒸笼 station: one big bamboo steamer on a steel pot of water over a low gas stove.
// Origin on the counter top at the station centre; fits D.smallStationW x D.stationD.
// userData.foodY / foodR: the basket floor, where the food's plate has its origin.
// userData.rimY: top of the basket rim. userData.lidY: top of the closed lid.
// userData.setLid(open, snap): 0 = lid on the basket, 1 = lid lifted off and leant
//   behind the basket (toward -Z); eases over about a quarter of a second.
// userData.setLevel(v, snap): the gas flame, as fx.js burnerFlame (0 off, 0.35 pilot,
//   1 cooking, 1.6 fever), and how hard steam puffs out under the closed lid.
// userData.update(t, dt): all easing and animation. Call every frame.
// The lid is the dynamic node 'lid' (pivot: centre of its underside).
export function steamer() {
  const S = STEAMER;
  const lid = steamerLid();
  const fire = gasFire();
  // steam comes out at the seam where the lid meets the basket
  const seam = S.lidR + 0.004;
  const steam = steamPuffs([[-2.0, seam, S.rimY], [2.2, seam, S.rimY], [0.6, seam, S.rimY]], 77);
  const g = group([...steamPotParts(), ...basketParts(), lid, steam.node, fire.node, fire.halo], null, 'steamer');

  const level = easedLevel();
  let lidTarget = 0, open = 0;
  function poseLid() {
    const e = smooth(open);
    lid.position.set(0, lerp(S.rimY, LID_OPEN.y, e) + LID_OPEN.lift * Math.sin(Math.PI * e), LID_OPEN.z * e);
    lid.rotation.x = LID_OPEN.tilt * e;
  }
  g.userData.foodY = S.foodY;
  g.userData.foodR = D.steamerFoodR;
  g.userData.rimY = S.rimY;
  g.userData.lidY = S.rimY + S.lidTop;
  g.userData.setLevel = (v, snap = false) => level.set(v, snap);
  g.userData.setLid = (v, snap = false) => {
    lidTarget = clamp(v);
    if (snap) { open = lidTarget; poseLid(); }
  };
  g.userData.update = (t, dt = 1 / 60) => {
    open = lerp(lidTarget, open, Math.exp(-dt * 9));
    if (Math.abs(open - lidTarget) < 0.004) open = lidTarget;
    poseLid();
    const now = level.step(dt), { ignite, hot, fever } = heatOf(now);
    fire.draw(t, now);
    // with the lid off the steam leaves from the food instead (the stage's particles)
    steam.draw(t, (lerp(0.5, 1, hot) + fever * 0.3) * ignite * (1 - smooth(open)));
  };
  poseLid();
  fire.draw(0, 0);
  steam.draw(0, 0);
  return bake(g);
}

/* -------------------------------------------------------------------- dev */

// Dev only: one station at a given fire level, for screenshots.
export function _devClaypot(level = 1, t = 1.2) {
  const stove = claypotStove();
  stove.userData.setLevel(level, true);
  stove.userData.update(t, 1 / 60);
  return stove;
}
export function _devSteamer(level = 1, lid = 0, t = 1.2) {
  const unit = steamer();
  unit.userData.setLevel(level, true);
  unit.userData.setLid(lid, true);
  unit.userData.update(t, 1 / 60);
  return unit;
}

// Dev only: the stage-3 cooking row as the game will have it, on a plain worktop
// slab: two woks on their burners (as src/stage/rigs.js wokRig builds them), the
// claypot stove with a stand-in for its food, the steamer with a stand-in plate.
// lid: 1 = steamer open (default), 0 = closed. level: fire level of every station.
export function _devStations({ lid = 1, level = 1, t = 1.2 } = {}) {
  const xs = stationLayout(['wok', 'wok', 'claypot', 'steamer']);
  const z = 0.02; // the row sits a little toward the cook on the slab, as on the counter
  const root = group([part(rbox(D.counterW, 0.06, 0.86, 0.02, 1), 0x3b3d45, 'soft', { p: [0, -0.03, -0.06] })], null, 'devStations');
  const animated = [];
  for (const x of xs.slice(0, 2)) {
    const bur = burner(), pan = wok();
    bur.position.set(x, 0, z);
    pan.position.set(x, bur.userData.wokY, z);
    const flame = burnerFlame({ r: bur.userData.flameR });
    flame.position.set(x, bur.userData.flameY, z);
    root.add(bur, pan, flame);
    animated.push(flame);
  }
  const stove = claypotStove();
  stove.position.set(xs[2], 0, z);
  const rice = part(cyl(D.claypotFoodR, D.claypotFoodR, 0.012, 28), 0x8a5a34, 'gloss', { p: [xs[2], stove.userData.foodY + 0.006, z] });
  const unit = steamer();
  unit.position.set(xs[3], 0, z);
  unit.userData.setLid(lid, true);
  const dish = cyl(D.steamerFoodR, D.steamerFoodR * 0.9, 0.014, 28);
  dish.scale(1, 1, 0.72);
  const plate = part(dish, C.ceramic, 'gloss', { p: [xs[3], unit.userData.foodY + 0.007, z] });
  root.add(stove, rice, unit, plate);
  animated.push(stove, unit);

  for (const o of animated) o.userData.setLevel(level, true);
  root.userData.update = (time, dt) => { for (const o of animated) o.userData.update(time, dt); };
  root.userData.update(t, 1 / 60);
  return root;
}
