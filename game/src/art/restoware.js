// Stage-4 (酒楼) cooking hardware: the two stations that stand beside the wok and the
// bamboo steamer.
//   roaster()       烧腊炉: an iron charcoal trough with one turning spit above it
//   platterStand()  冷盘台: a lazy Susan carrying the big platter for cold dishes (捞生)
// What roasts on the spit and what is arranged on the platter is drawn by restodish.js
// to the numbers in dims.js; each station says where its food goes in userData. Both
// are built for the cook's camera, which looks from +Z and about 48 degrees down:
// everything that matters shows from there.
import {
  THREE, C, rng, lerp, clamp, TAU, part, group, bake, dynamic, merge,
  lathe, torus, cyl, rbox, box, sph, disc, quad, slab, capsule, blob, paint, paintGrad, lighten, glow,
} from './kit.js';
import { D, stationLayout } from './dims.js';
import { wok, burner } from './cookware.js';
import { burnerFlame } from './fx.js';
import { steamer } from './daiware.js';

const smooth = (t) => t * t * (3 - 2 * t);
const col = (hex) => new THREE.Color(hex);

/* ---------------------------------------------------------------- palette */

// Colours the shared palette lacks.
const P = {
  // roaster: black iron, worn bright along the rim, stainless shield and brackets
  troughIron: 0x2b282e, troughFoot: 0x18161a, troughWorn: 0x77717a, soot: 0x141113,
  shield: 0xdfe6ea, shieldSoot: 0x857a72,
  brass: 0xf2b23a, lacquer: 0xd8261f,
  // platter stand: rosewood lazy Susan, banquet porcelain with a red and gilt rim
  rosewood: 0x2e130d, rosewoodDark: 0x1c0b08, rosewoodLight: 0x4a2116,
  porcelain: 0xfffdf8, porcelainShade: 0xe6dfd0,
  rimRed: 0xcf2a22, gilt: 0xf4b93a,
  plumSauce: 0xc9641e,
};

// Fire colours as THREE.Color, ready to be mixed per vertex.
const FIRE = {
  // [crust, heart] of a charcoal lump at the four named levels
  coalCold: [col(0x161314), col(0x433e44)], coalIdle: [col(0x220c0b), col(0xb42d18)],
  coalCook: [col(0x7a1708), col(0xffa52e)], coalFever: [col(0xb8380d), col(0xffd65c)],
  // charcoal flames: [root, body, tip]
  emberCook: [col(C.flameCore), col(0xffd84a), col(0xff8a1f)], emberFever: [col(0xfff6c4), col(0xffb21f), col(0xff3a12)],
  haloIdle: col(0xc4311b), haloCook: col(0xff8a2a), haloFever: col(0xff9a30),
};

/* ---------------------------------------------------------------- roaster */

const TROUGH = {
  halfW: 0.252, halfD: 0.255, // outer box (x, z)
  wall: 0.022, corner: 0.032,
  feet: 0.028, // the box stands this far off the counter
  rimY: 0.13, floorY: 0.046,
  coalY: 0.078, // centre height of the charcoal lumps: the bed lies low, to leave the flames room under the roast
};
const SPIT = {
  y: 0.26, // height of the spit's axis
  rodR: 0.007,
  bracketX: D.roastHalfL + 0.035, // inner face of the two brackets
  bracketT: 0.028, // their thickness (x)
  crankR: 0.046, // from the axis to the crank's knob
  knobR: 0.014,
};
// The heat shield leans back from the trough's rear wall.
const SHIELD = { top: 0.27, lean: 0.2, z: -(TROUGH.halfD - 0.01) };
// Flames root between the coals: a low row on the cook's side, a row behind the roast
// and a few under it. FLAME_ROWS = z of each row; lengths are set per row in the fire.
const FLAME_Y = 0.092;
const FLAME_ROWS = { front: 0.165, back: -0.15, under: 0 };

// A wall that runs round a rounded rectangle (half-sizes hw x hd, corner radius r).
// The cross-section `profile` = [[inset, y, colour], ...] is swept round it, `inset`
// measured inward from the outer outline. Walk the profile as for kit lathe(): up the
// outside, over the rim, down the inside. Every profile segment is its own band, so
// the edges between segments stay crisp while the corners are smooth.
function roundRectRing(hw, hd, r, profile, arc = 4) {
  const stations = [];
  for (let c = 0; c < 4; c++) for (let i = 0; i <= arc; i++) {
    const a = (c + i / arc) * (Math.PI / 2);
    stations.push([c === 0 || c === 3 ? 1 : -1, c < 2 ? 1 : -1, Math.cos(a), Math.sin(a)]);
  }
  const S = stations.length, pos = [], colour = [], idx = [], tint = new THREE.Color();
  const row = ([inset, y, hex]) => {
    const rr = Math.max(r - inset, 0.002);
    tint.set(hex);
    for (const [sx, sz, cos, sin] of stations) {
      pos.push(sx * (hw - inset - rr) + cos * rr, y, sz * (hd - inset - rr) + sin * rr);
      colour.push(tint.r, tint.g, tint.b);
    }
  };
  for (let j = 0; j < profile.length - 1; j++) {
    const o = j * 2 * S;
    row(profile[j]); row(profile[j + 1]);
    for (let k = 0; k < S; k++) {
      const a = o + k, b = o + ((k + 1) % S), c = a + S, d = b + S;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// The charcoal trough: a black iron box on four stub legs.
function troughParts() {
  const T = TROUGH, parts = [];
  parts.push(part(roundRectRing(T.halfW, T.halfD, T.corner, [
    [0.008, T.feet, P.troughFoot], [0, T.feet + 0.01, P.troughFoot], [0, T.feet + 0.01, P.troughIron],
    [0, T.rimY - 0.02, P.troughIron], [0, T.rimY - 0.006, P.troughWorn], [0.006, T.rimY, P.troughWorn], // worn bright along the top
    [T.wall - 0.005, T.rimY, P.troughWorn], [T.wall, T.rimY - 0.005, P.soot], [T.wall, T.floorY, P.soot],
  ]), null, 'iron'));
  const floorH = T.floorY - T.feet - 0.004;
  parts.push(part(box((T.halfW - 0.012) * 2, floorH, (T.halfD - 0.012) * 2), P.soot, 'iron', { p: [0, T.feet + 0.004 + floorH / 2, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push(part(cyl(0.026, 0.02, T.feet + 0.006, 8), P.troughFoot, 'iron', { p: [sx * (T.halfW - 0.045), (T.feet + 0.006) / 2, sz * (T.halfD - 0.035)] }));
  }
  return parts;
}

// Stainless heat shield behind the fire, and the two brackets that carry the spit:
// A-shaped posts standing on the trough's end walls, each with a brass bearing.
function spitFrameParts() {
  const T = TROUGH, parts = [];
  const panelH = (SHIELD.top - (T.rimY - 0.012)) / Math.cos(SHIELD.lean);
  const panel = rbox((T.halfW - 0.008) * 2, panelH, 0.012, 0.006, 1);
  paintGrad(panel, P.shieldSoot, P.shield, 'y', 0.55); // sooty where it meets the fire
  const roll = part(cyl(0.011, 0.011, (T.halfW - 0.008) * 2, 8), lighten(P.shield, 0.4), 'iron', { p: [0, panelH / 2, 0.003], r: [0, 0, Math.PI / 2] });
  parts.push(group([part(panel, null, 'iron'), roll], {
    p: [0, T.rimY - 0.012 + (panelH / 2) * Math.cos(SHIELD.lean), SHIELD.z - (panelH / 2) * Math.sin(SHIELD.lean)], r: [-SHIELD.lean, 0, 0],
  }));

  const rise = SPIT.y - T.rimY, bevel = 0.005;
  for (const side of [1, -1]) {
    // outlined as [height, z] and stood up: the slab's thickness becomes the bracket's x
    const post = slab([[0, -0.06], [0, 0.06], [rise, 0.016], [rise, -0.016]], SPIT.bracketT, bevel, 2);
    post.rotateZ(Math.PI / 2);
    const x0 = side > 0 ? SPIT.bracketX + SPIT.bracketT : -SPIT.bracketX;
    parts.push(part(post, P.shield, 'iron', { p: [x0, T.rimY - 0.004, 0] }));
    parts.push(part(cyl(0.03, 0.03, SPIT.bracketT + 0.004, 12), P.brass, 'metal', {
      p: [side * (SPIT.bracketX + SPIT.bracketT / 2 + 0.002), SPIT.y, 0], r: [0, 0, Math.PI / 2],
    }));
  }
  return parts;
}

// The spit rod with its crank. Pivot: on the spit's axis at the station centre; the
// game turns it about x. Everything but the rod is outside the brackets.
function spitCrank() {
  const armX = SPIT.bracketX + SPIT.bracketT + 0.01, left = -(SPIT.bracketX + SPIT.bracketT + 0.02);
  const steel = lighten(C.steel, 0.3);
  const rod = part(cyl(SPIT.rodR, SPIT.rodR, armX - left, 8), steel, 'metal', { p: [(armX + left) / 2, 0, 0], r: [0, 0, Math.PI / 2] });
  // left end: a ball stop, and a cross pin that shows the turning from that side too
  const stop = part(sph(0.012, 10, 6), steel, 'metal', { p: [left, 0, 0] });
  const pin = part(cyl(0.004, 0.004, 0.05, 6), steel, 'metal', { p: [left + 0.012, 0, 0] });
  const arm = part(rbox(0.011, SPIT.crankR + 0.022, 0.018, 0.005, 1), steel, 'metal', { p: [armX, SPIT.crankR / 2, 0] });
  const knob = sph(SPIT.knobR, 12, 8);
  knob.scale(0.75, 1, 1);
  return dynamic(group([rod, stop, pin, arm, part(knob, P.lacquer, 'soft', { p: [armX + 0.016, SPIT.crankR, 0] })], { p: [0, SPIT.y, 0] }), 'crank');
}

// A fire level that eases exactly like fx.js burnerFlame: about a quarter of a second
// to settle, so the roaster and the wok beside it flare up together.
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

const RINGS = 4; // cross-sections along one tongue (plus a single tip vertex)
const SIDES = 6; // vertices per cross-section
const TONGUE_VERTS = RINGS * SIDES + 1;

// Outline of a tongue: half-width (0..1) from root (u = 0) to tip (u = 1). A teardrop.
function tongueWidth(u) {
  if (u < 0.3) { const v = 1 - u / 0.3; return 0.35 + 0.65 * Math.sqrt(1 - v * v); }
  const v = (u - 0.3) / 0.7;
  return Math.pow(1 - v * v, 0.8);
}

// Upright flame tongues that are redrawn on the CPU every frame (the technique of
// fx.js burnerFlame, cut down: a tongue is 25 vertices). roots = [{ x, z, row }].
// Returns { geo, write }. write(pos, colour, first, t, look) draws the tongues into
// the arrays of whatever mesh holds them, starting at vertex `first`; look = {
//   len            length of a full-size tongue (metres) for each row name
//   halfW          half-width of a full-size tongue
//   sway, flicker  sideways whip and breathing, as shares of the length
//   colours        [root, body, tip] as THREE.Color }
function flameTongues(roots, seed) {
  const R = rng(seed);
  const tongues = roots.map((root, i) => ({
    ...root,
    size: (i % 2 ? 0.74 : 1) * lerp(0.9, 1.1, R()), // tall and short flames alternate
    phase: R() * TAU, speed: lerp(0.85, 1.2, R()),
  }));
  const idx = [];
  for (let i = 0; i < tongues.length; i++) {
    const o = i * TONGUE_VERTS;
    for (let j = 0; j < RINGS - 1; j++) for (let k = 0; k < SIDES; k++) {
      const a = o + j * SIDES + k, b = o + j * SIDES + ((k + 1) % SIDES), c = a + SIDES, d = b + SIDES;
      idx.push(a, c, b, b, c, d);
    }
    const last = o + (RINGS - 1) * SIDES, tip = o + RINGS * SIDES;
    for (let k = 0; k < SIDES; k++) idx.push(last + k, tip, last + ((k + 1) % SIDES));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tongues.length * TONGUE_VERTS * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tongues.length * TONGUE_VERTS * 3), 3));
  geo.setIndex(idx);

  const tint = new THREE.Color();
  function write(pos, colour, first, t, look) {
    const [cRoot, cBody, cTip] = look.colours;
    tongues.forEach((g, i) => {
      const w = t * g.speed, o = first + i * TONGUE_VERTS;
      const L = look.len[g.row] * g.size * (1 + look.flicker * (Math.sin(w * 11 + g.phase) * 0.6 + Math.sin(w * 17.3 + g.phase * 2.7) * 0.4));
      // a tongue with no length has no width either: nothing shows over idle coals
      const W = look.halfW * (0.75 + g.size * 0.25) * clamp(L / 0.02);
      for (let j = 0; j <= RINGS; j++) {
        const u = j / RINGS, y = FLAME_Y + L * u;
        // the whip runs along the trough (x) only: a tongue never leans toward the roast
        const cx = g.x + look.sway * u * Math.sqrt(u) * L * Math.sin(w * 7.5 + g.phase - u * 3.2);
        if (u < 0.3) tint.lerpColors(cRoot, cBody, smooth(u / 0.3)); else tint.lerpColors(cBody, cTip, smooth((u - 0.3) / 0.7));
        if (j === RINGS) {
          const v = (o + RINGS * SIDES) * 3;
          pos[v] = cx; pos[v + 1] = y; pos[v + 2] = g.z;
          colour[v] = tint.r; colour[v + 1] = tint.g; colour[v + 2] = tint.b;
          break;
        }
        const wide = W * tongueWidth(u), thick = wide * 0.62;
        for (let k = 0; k < SIDES; k++) {
          const psi = (k / SIDES) * TAU, v = (o + j * SIDES + k) * 3;
          pos[v] = cx + Math.cos(psi) * wide; pos[v + 1] = y; pos[v + 2] = g.z + Math.sin(psi) * thick;
          colour[v] = tint.r; colour[v + 1] = tint.g; colour[v + 2] = tint.b;
        }
      }
    });
  }
  return { geo, write };
}

// Everything that glows in the roaster, in ONE animated 'glow' mesh: the bed of
// charcoal, the embers between the lumps, the air holes in the front wall and the
// flames; plus the halo. Returns { node, halo, draw(t, level) }.
function roasterFire() {
  const T = TROUGH, R = rng(411);
  // Per vertex: how hot it runs (0 = crust, 1 = glowing heart) and how much of the
  // heart's ash-grey it shows when the fire is out (0 for the holes, which go black).
  const geos = [], heat = [], ashy = [], phase = [];
  const addEmbers = (geo, lumpPhase, look) => {
    const nor = geo.attributes.normal;
    for (let i = 0; i < geo.attributes.position.count; i++) {
      const e = look(nor.getY(i));
      heat.push(e.heat); ashy.push(e.ashy); phase.push(lumpPhase + R() * 1.5);
    }
    geos.push(geo);
  };

  // Big lumps in staggered rows: at phone size each one still reads as a coal. Their
  // centres stay most of a lump inside the walls.
  const nx = 6, nz = 5, reachX = T.halfW - T.wall - 0.036, reachZ = T.halfD - T.wall - 0.036;
  for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
    const r = lerp(0.043, 0.05, R());
    const geo = blob(r, { squash: 0.62, amp: 0.3, freq: 2.3, seed: 17 + ix * 7 + iz * 13, ws: 8, hs: 4 });
    geo.rotateY(R() * TAU);
    const base = lerp(0.03, 0.38, R());
    // a lump is crusted over on top and glows from its sides and from underneath
    addEmbers(geo, R() * TAU, (ny) => ({ heat: clamp(base + 0.8 * (1 - smooth(clamp(ny * 0.5 + 0.5)))), ashy: 1 }));
    geo.translate(
      lerp(-reachX, reachX, clamp((ix + (iz % 2 ? 0.2 : -0.2) + (R() - 0.5) * 0.2) / (nx - 1))),
      T.coalY + (R() - 0.5) * 0.012,
      lerp(-reachZ, reachZ, clamp((iz + (R() - 0.5) * 0.2) / (nz - 1))),
    );
  }
  const bed = quad((T.halfW - T.wall) * 2, (T.halfD - T.wall) * 2);
  bed.translate(0, T.coalY - 0.016, 0);
  addEmbers(bed, 0, () => ({ heat: 0.95, ashy: 0 }));
  // The air holes cannot be cut out: glowing discs lie on the front wall instead.
  const holes = 5, holeY = (T.feet + T.rimY) / 2 - 0.004;
  for (let i = 0; i < holes; i++) {
    const hole = disc(0.019, 10);
    hole.rotateX(Math.PI / 2); // stood up to face the cook
    hole.translate(lerp(-1, 1, i / (holes - 1)) * (T.halfW - 0.075), holeY, T.halfD + 0.0015);
    addEmbers(hole, 1.3 + i * 2.1, () => ({ heat: 0.8, ashy: 0 }));
  }

  const roots = [];
  for (const x of [-0.165, -0.085, 0, 0.085, 0.165]) {
    roots.push({ x: x + (R() - 0.5) * 0.02, z: FLAME_ROWS.back, row: 'back' });
    roots.push({ x: x + 0.04 + (R() - 0.5) * 0.02, z: FLAME_ROWS.front, row: 'front' });
  }
  for (const x of [-0.13, -0.045, 0.05, 0.135]) roots.push({ x, z: FLAME_ROWS.under + (R() - 0.5) * 0.08, row: 'under' });
  const flames = flameTongues(roots, 43);

  const geo = merge([...geos.map((g) => paint(g, 0)), flames.geo]);
  const emberVerts = heat.length;
  geo.attributes.position.setUsage(THREE.DynamicDrawUsage);
  geo.attributes.color.setUsage(THREE.DynamicDrawUsage);
  // the flame vertices move every frame: fixed bounds instead of recomputed ones
  geo.boundingBox = new THREE.Box3(new THREE.Vector3(-T.halfW, 0, -T.halfD - 0.01), new THREE.Vector3(T.halfW, SPIT.y + 0.16, T.halfD + 0.01));
  geo.boundingSphere = geo.boundingBox.getBoundingSphere(new THREE.Sphere());
  const node = dynamic(part(geo, null, 'glow'), 'fire');

  // Lens glare rather than a light, as in fx.js: drawn over everything so the trough
  // and the roast never slice the halo with a hard edge.
  const halo = glow(C.flame, 1, 0, { p: [0, T.rimY, 0.16] }); // over the coals in front of the roast, not on it
  halo.material.depthTest = false;
  halo.name = 'halo';

  const pos = geo.attributes.position.array, colour = geo.attributes.color.array;
  const crust = new THREE.Color(), heart = new THREE.Color();
  const look = { len: { front: 0, back: 0, under: 0 }, halfW: 0, sway: 0.1, flicker: 0.14, colours: [col(0), col(0), col(0)] };

  function draw(t, level) {
    const ignite = clamp(level / 0.35), hot = smooth(clamp((level - 0.35) / 0.65)), fever = clamp((level - 1) / 0.6);
    crust.lerpColors(FIRE.coalCold[0], FIRE.coalIdle[0], ignite).lerp(FIRE.coalCook[0], hot).lerp(FIRE.coalFever[0], fever);
    heart.lerpColors(FIRE.coalCold[1], FIRE.coalIdle[1], ignite).lerp(FIRE.coalCook[1], hot).lerp(FIRE.coalFever[1], fever);
    const shimmer = 0.16 * ignite;
    for (let i = 0; i < emberVerts; i++) {
      const k = clamp(heat[i] + shimmer * Math.sin(t * 2.6 + phase[i])) * lerp(ashy[i], 1, ignite);
      colour[i * 3] = lerp(crust.r, heart.r, k); colour[i * 3 + 1] = lerp(crust.g, heart.g, k); colour[i * 3 + 2] = lerp(crust.b, heart.b, k);
    }
    // Idle coals only glow; flames grow out of them as the roaster heats. While it
    // roasts every tongue stays under the turning food. In a fever the row behind the
    // roast leaps up against the shield and the cook-side row grows, but only as far
    // as the cook's camera still sees under the roast.
    look.len.under = 0.048 * hot;
    look.len.front = 0.052 * hot + 0.05 * fever;
    look.len.back = 0.052 * hot + 0.12 * fever;
    look.halfW = lerp(0.014, 0.026, hot) + fever * 0.006;
    look.sway = 0.1 + fever * 0.06;
    look.flicker = 0.14 + fever * 0.08;
    for (let i = 0; i < 3; i++) look.colours[i].lerpColors(FIRE.emberCook[i], FIRE.emberFever[i], fever);
    flames.write(pos, colour, emberVerts, t, look);
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;

    const pulse = 1 + 0.07 * Math.sin(t * 13) + 0.05 * Math.sin(t * 21.7);
    halo.material.color.copy(FIRE.haloIdle).lerp(FIRE.haloCook, hot).lerp(FIRE.haloFever, fever);
    halo.material.opacity = (lerp(0.26, 0.36, hot) + fever * 0.18) * ignite * pulse;
    halo.scale.setScalar((lerp(0.55, 0.8, hot) + fever * 0.5) * (0.94 + 0.06 * pulse));
    halo.visible = level > 0;
  }
  return { node, halo, draw };
}

// 烧腊炉 station: a charcoal trough with one empty spit above it. Origin on the
// counter top at the station centre; fits D.smallStationW x D.stationD.
// userData.spitY: height of the spit's axis (the x axis through the station centre).
//   The roast is drawn round that axis; put its model at (0, spitY, 0).
// userData.foodR / halfL: the roast stays within this radius of the axis and this far
//   left and right of the centre (D.roastR, D.roastHalfL).
// userData.topY: highest point of the hardware (the crank's knob at the top of its turn).
// userData.setSpin(angle): turns the spit and its crank; sets rotation.x of the
//   dynamic node 'crank', so give the roast the same rotation.x.
// userData.setLevel(v, snap): 0 cold dark coals, 0.35 a dull red glow, 1 bright coals
//   with small flames under the roast, 1.6 fever; eases like fx.js burnerFlame.
// userData.update(t, dt): easing, shimmer and flicker. Call every frame.
// Nodes: 'crank' (pivot on the spit's axis), 'fire' (unlit, redrawn every frame), 'halo'.
export function roaster() {
  const fire = roasterFire(), crank = spitCrank();
  const g = group([...troughParts(), ...spitFrameParts(), crank, fire.node, fire.halo], null, 'roaster');
  const level = easedLevel();
  g.userData.spitY = SPIT.y;
  g.userData.foodR = D.roastR;
  g.userData.halfL = D.roastHalfL;
  g.userData.topY = SPIT.y + SPIT.crankR + SPIT.knobR;
  g.userData.setSpin = (angle) => { crank.rotation.x = angle; };
  g.userData.setLevel = (v, snap = false) => level.set(v, snap);
  g.userData.update = (t, dt = 1 / 60) => fire.draw(t, level.step(dt));
  fire.draw(0, 0);
  return bake(g);
}

/* ---------------------------------------------------------- platter stand */

const STAND = {
  baseR: 0.23, baseH: 0.062, // the lazy Susan's drum
  foodY: 0.086, // flat top of the platter
  flatR: D.platterFoodR + 0.012,
  lipR: D.platterR - 0.003, lipY: 0.097, // crest of the platter's rim
  jug: { x: 0.2, z: -0.255, h: 0.102, turn: 0.45 },
  sticks: { z: 0.283, tipX: -0.155, len: 0.32, restX: -0.075, restH: 0.02 },
};
// Height of the platter's rim, which rises in a straight slope from the flat to the lip.
const rimSlope = (STAND.lipY - STAND.foodY) / (STAND.lipR - STAND.flatR);
const rimHeight = (r) => STAND.foodY + (r - STAND.flatR) * rimSlope;

// The lazy Susan: a low rosewood drum with a gold band. It does not turn; the platter does.
function turntableBaseParts() {
  const S = STAND, R = S.baseR, H = S.baseH;
  const drum = lathe([
    [R + 0.004, 0, P.rosewoodDark], [R + 0.008, 0.005, P.rosewoodDark], [R + 0.008, 0.012, P.rosewood], [R - 0.004, 0.018, P.rosewood], // flared foot
    [R - 0.004, H - 0.012, P.rosewood], [R, H - 0.007, P.rosewoodLight], [R - 0.004, H, P.rosewoodLight], [0, H, P.rosewood],
  ], 28);
  const band = lathe([[R - 0.004, 0.022], [R, 0.025], [R, 0.039], [R - 0.004, 0.042]], 28);
  return [part(drum, null, 'gloss'), part(band, P.gilt, 'metal')];
}

// One gilt cloud mark: three flat lobes, lying on the platter's rim (x along the rim,
// z outward, y off the surface).
function cloudMark() {
  const lobe = (rx, rz, x, z) => { const g = sph(1, 6, 3); g.scale(rx, 0.004, rz); g.translate(x, 0.0012, z); return g; };
  return part(merge([lobe(0.026, 0.0085, 0, 0.001), lobe(0.017, 0.0065, -0.028, -0.002), lobe(0.017, 0.0065, 0.028, -0.002)].map((g) => paint(g, P.gilt))), null, 'gloss');
}

// The painted band on the platter's rim: the sloping ring between radii r0 and r1,
// in RIM_STEPS cells of one flat colour each (colourOf(i)), so that the pattern has
// crisp edges. The cells match the segments of the platter's lathes.
const RIM_STEPS = 36;
function rimBand(r0, r1, colourOf) {
  const pos = [], nor = [], colour = [], idx = [], tint = new THREE.Color();
  const k = 1 / Math.hypot(rimSlope, 1);
  for (let i = 0; i < RIM_STEPS; i++) {
    tint.set(colourOf(i));
    for (const a of [(i / RIM_STEPS) * TAU, ((i + 1) / RIM_STEPS) * TAU]) for (const r of [r0, r1]) {
      pos.push(Math.sin(a) * r, rimHeight(r), Math.cos(a) * r);
      nor.push(-Math.sin(a) * rimSlope * k, k, -Math.cos(a) * rimSlope * k);
      colour.push(tint.r, tint.g, tint.b);
    }
    const o = i * 4;
    idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geo.setIndex(idx);
  return geo;
}

// The serving platter: white banquet porcelain with a gilt lip and a red band on its
// rim. The band is what shows the platter turning: four red stretches, each with a
// gilt cloud, parted by four white gaps with a gilt bead.
// Pivot: on the stand's axis at counter height.
function servingPlatter() {
  const S = STAND, W = P.porcelain, y0 = S.baseH;
  const band0 = S.flatR + 0.004, band1 = S.lipR - 0.007; // the painted band
  // the underside is open in the middle, where the platter stands on the drum
  const outside = lathe([
    [0.2, y0, P.porcelainShade], [0.212, y0 + 0.005, W], [D.platterR - 0.006, S.lipY - 0.014, W], [D.platterR, S.lipY - 0.005, W], // underside
    [D.platterR, S.lipY - 0.003, P.gilt], [S.lipR, S.lipY, P.gilt], [band1, rimHeight(band1), P.gilt], // gilt lip
  ], RIM_STEPS);
  const flat = lathe([[band0, rimHeight(band0)], [S.flatR, S.foodY], [0, S.foodY]], RIM_STEPS);
  const period = RIM_STEPS / 4, gap = 2; // cells in a quarter turn, and how many of them are white
  const band = rimBand(band0, band1, (i) => (i % period < gap ? W : P.rimRed));
  const parts = [part(outside, null, 'gloss'), part(flat, W, 'gloss'), part(band, null, 'gloss')];

  const mid = (band0 + band1) / 2, tilt = -Math.atan(rimSlope), cell = TAU / RIM_STEPS;
  const lay = (mark, a) => {
    // tilted to the rim's slope first, then turned to its place: two nested rotations,
    // because one Euler triple would apply them the other way round
    const laid = group([mark], { r: [tilt, 0, 0] });
    return group([laid], { p: [Math.sin(a) * mid, rimHeight(mid), Math.cos(a) * mid], r: [0, a, 0] });
  };
  for (let q = 0; q < 4; q++) {
    const a = q * period * cell;
    parts.push(lay(part(sph(0.0075, 5, 3), P.gilt, 'gloss', { s: [1, 0.5, 1] }), a + (gap / 2) * cell));
    parts.push(lay(cloudMark(), a + ((gap + period) / 2) * cell));
  }
  return dynamic(group(parts), 'turntable');
}

// Small porcelain jug of plum sauce: the glossy sauce shows in its mouth from above.
// Modelled with the spout toward -x and the handle toward +x.
function sauceJug() {
  const h = STAND.jug.h, W = P.porcelain;
  const body = lathe([
    [0, 0, P.porcelainShade], [0.03, 0, P.porcelainShade], [0.034, 0.005, W], [0.045, 0.03, W], [0.045, 0.048, W], [0.034, h - 0.024, W], // belly to neck
    [0.033, h - 0.01, W], [0.037, h - 0.003, W], [0.037, h - 0.003, P.gilt], [0.036, h, P.gilt], [0.032, h - 0.002, P.gilt], // flared mouth, gilt edge
    [0.032, h - 0.002, W], [0.029, h - 0.012, W], [0.029, h - 0.012, P.plumSauce], [0, h - 0.012, P.plumSauce],
  ], 16);
  const spout = sph(0.016, 8, 5);
  spout.scale(1.35, 0.5, 0.85);
  const handle = torus(0.024, 0.0065, 5, 10, Math.PI);
  handle.rotateZ(-Math.PI / 2);
  return [
    part(body, null, 'gloss'),
    part(spout, W, 'gloss', { p: [-0.037, h - 0.012, 0], r: [0, 0, -0.3] }),
    part(handle, W, 'gloss', { p: [0.038, h * 0.52, 0] }),
  ];
}

// A pair of long red serving chopsticks (公筷), gilt at the handle end, their tips up
// on a gold rest. They lie along x in front of the platter, handles to the cook's right.
function servingChopsticks() {
  const K = STAND.sticks, L = K.len, r = 0.008;
  const stick = () => {
    const g = lathe([
      [0, 0, P.lacquer], [0.005, 0.002, P.lacquer], [r, L * 0.6, P.lacquer], [r, L * 0.6, P.gilt], [r, L * 0.64, P.gilt],
      [r, L * 0.64, P.lacquer], [r, L - 0.04, P.lacquer], [r, L - 0.04, P.gilt], [r, L - 0.002, P.gilt], [0, L, P.gilt],
    ], 6);
    g.rotateZ(-Math.PI / 2); // tip at the origin, handle toward +x
    return g;
  };
  // each stick rests on the gold rest and on the counter at its handle end
  const restTop = K.restH + r, drop = Math.atan((restTop - r) / (K.tipX + L - K.restX));
  const tipY = restTop + (K.restX - K.tipX) * Math.tan(drop);
  const parts = [];
  for (const side of [-1, 1]) {
    parts.push(part(stick(), null, 'gloss', { p: [K.tipX, tipY, K.z + side * 0.008], r: [0, side * -0.022, -drop] }));
  }
  const rest = [part(rbox(0.024, K.restH, 0.044, 0.008, 1), P.gilt, 'metal', { p: [K.restX, K.restH / 2, K.z] })];
  for (const side of [-1, 1]) rest.push(part(sph(0.009, 6, 4), P.gilt, 'metal', { p: [K.restX, K.restH - 0.001, K.z + side * 0.016] }));
  return [...parts, ...rest];
}

// 冷盘台 station: a lazy Susan with one big empty serving platter, serving chopsticks
// in front of it and a jug of plum sauce behind. Origin on the counter top at the
// station centre; fits D.smallStationW x D.stationD. Nothing here is hot or animated.
// userData.foodY / foodR: the platter's flat top, where the cold dish has its origin,
//   and the radius it stays within (D.platterFoodR; the flat itself is a little wider).
// userData.topY: highest point of the hardware (the mouth of the jug).
// userData.setSpin(angle): turns the platter; sets rotation.y of the dynamic node
//   'turntable' (pivot on the stand's axis), so give the dish the same rotation.y.
export function platterStand() {
  const J = STAND.jug;
  const platter = servingPlatter();
  const g = group([
    ...turntableBaseParts(), platter, ...servingChopsticks(),
    group(sauceJug(), { p: [J.x, 0, J.z], r: [0, J.turn, 0] }),
  ], null, 'platterStand');
  g.userData.foodY = STAND.foodY;
  g.userData.foodR = D.platterFoodR;
  g.userData.topY = J.h;
  g.userData.setSpin = (angle) => { platter.rotation.y = angle; };
  return bake(g);
}

/* -------------------------------------------------------------------- dev */

// Dev only: a mahogany capsule the size of the biggest roast the contract allows.
function roastStandIn(unit) {
  const r = D.roastR * 0.9, len = 2 * D.roastHalfL * 0.9;
  return part(capsule(r, len - 2 * r, 6, 16), 0x9a4a1e, 'gloss', { p: [0, unit.userData.spitY, 0], r: [0, 0, Math.PI / 2] });
}

// Dev only: a low disc of yee sang colours the size of the biggest dish the contract allows.
function dishStandIn(stand) {
  const tones = [0xf28c28, 0xf5f1e6, 0x7cb342, 0xc2185b, 0x7b3fa0, 0xf6d04d];
  const wedges = tones.map((tone, i) => {
    const g = new THREE.CylinderGeometry(D.platterFoodR, D.platterFoodR, 0.03, 6, 1, false, (i / tones.length) * TAU, TAU / tones.length);
    g.deleteAttribute('uv');
    return paint(g, tone);
  });
  return part(merge(wedges), null, 'soft', { p: [0, stand.userData.foodY + 0.015, 0] });
}

// Dev only: the roaster at a given fire level and spit angle, with or without a
// stand-in roast, for screenshots.
export function _devRoaster(level = 1, spin = 0, roast = true, t = 1.2) {
  const unit = roaster();
  unit.userData.setLevel(level, true);
  unit.userData.setSpin(spin);
  unit.userData.update(t, 1 / 60);
  const root = group([unit], null, 'devRoaster');
  if (roast) root.add(roastStandIn(unit));
  root.userData.update = unit.userData.update;
  return root;
}

// Dev only: the platter stand turned by `spin`, with or without a stand-in dish.
export function _devPlatter(spin = 0, dish = false) {
  const stand = platterStand();
  stand.userData.setSpin(spin);
  const root = group([stand], null, 'devPlatter');
  if (dish) root.add(dishStandIn(stand));
  return root;
}

// Dev only: the stage-4 cooking row as the game will have it, on a plain worktop
// slab: the wok on its burner (as src/stage/rigs.js wokRig builds it), the roaster
// with a stand-in roast, the stage-3 steamer, the platter stand with a stand-in dish.
// lid: 1 = steamer open (default), 0 = closed. level: fire level of every station.
// spin: angle of the spit and of the platter.
export function _devStations({ lid = 1, level = 1, spin = 0, t = 1.2 } = {}) {
  const xs = stationLayout(['wok', 'roaster', 'steamer', 'platter']);
  const z = 0.02; // the row sits a little toward the cook on the slab, as on the counter
  const root = group([part(rbox(D.counterW, 0.06, 0.86, 0.02, 1), 0x1c2740, 'soft', { p: [0, -0.03, -0.06] })], null, 'devStations');

  const bur = burner(), pan = wok();
  bur.position.set(xs[0], 0, z);
  pan.position.set(xs[0], bur.userData.wokY, z);
  const flame = burnerFlame({ r: bur.userData.flameR });
  flame.position.set(xs[0], bur.userData.flameY, z);

  const spit = roaster();
  spit.userData.setSpin(spin);
  const spitNode = group([spit, roastStandIn(spit)], { p: [xs[1], 0, z] });

  const steam = steamer();
  steam.position.set(xs[2], 0, z);
  steam.userData.setLid(lid, true);

  const stand = platterStand();
  stand.userData.setSpin(spin);
  const standNode = group([stand, dishStandIn(stand)], { p: [xs[3], 0, z] });

  root.add(bur, pan, flame, spitNode, steam, standNode);
  const animated = [flame, spit, steam];
  for (const o of animated) o.userData.setLevel(level, true);
  root.userData.update = (time, dt) => { for (const o of animated) o.userData.update(time, dt); };
  root.userData.update(t, 1 / 60);
  return root;
}
