// Stage 2 hardware (茶室): the three kinds of cooking station that stand side by side in
// the cooking row. A stock pot for the gas burner (汤锅), a charcoal toast grill (炭炉)
// and the drinks tray (水吧).
//
// What cooks in them is drawn by kopidish.js to the numbers each station publishes in
// userData (foodY / rackY / cupX ...), so those numbers are a contract. Everything is
// modelled for the cook's-side camera (from +Z, about 48 degrees down): the three must
// be told apart by silhouette and colour when a station is only 80 px wide. A round
// silver pot, a dark box full of fire, a flat tray with one tall pot.
import {
  THREE, C, TAU, rng, lerp, clamp, part, group, place, bake, dynamic, glow, merge,
  rbox, box, cyl, sph, torus, disc, quad, lathe, sweep, slab, blob, paintFn, paintGrad, mix, darken, lighten,
} from './kit.js';
import { D, stationColumns } from './dims.js';
import { burner } from './cookware.js';
import { burnerFlame } from './fx.js';

const smooth = (t) => t * t * (3 - 2 * t);
const col = (hex) => new THREE.Color(hex);

// Colours the shared palette does not have.
const P = {
  // stage-2 colour sheet: kopidish.js / kopiraw.js paint the same ingredients with these
  stock: 0xe9d9a8, blackCoffee: 0x2b1a10, breadCrumb: 0xfff1d0, breadCrust: 0xc98a3c, curryBroth: 0xd9601e,
  // Aluminium. Painted mid grey and rendered with the satin 'iron' kind: as a mirror
  // ('metal') the upright walls only reflect the brown floor and stop looking silver.
  alu: 0x93a3b0, aluBright: 0xe9eef2, aluShade: 0x74828e, aluInside: 0x7f8c97, soot: 0x4f4a4c,
  grillIron: 0x2b282f, grillRim: 0x5d5963, rackWire: 0xa9b0b6,
  coal: 0x2c2931, coalDeep: 0x100e13, ash: 0x6f6a72, ventCold: 0x0d0b10,
  enamelJade: 0x35a585, enamelTrim: 0x1d3b36, bakelite: 0x25222a, rubberMat: 0x17584b,
  bandGreen: 0x2f8f6b, cloth: 0xf4e7c9, clothStain: 0x8a5a36, steamWhite: 0xfdfaf3,
  worktop: 0xcfc8bd,
};

/* ---------------------------------------------------------------- helpers */

// Outline of a rounded rectangle centred on the origin, as [x, z] points going
// counter-clockwise when seen from above (what kit slab() expects). n = steps per corner.
function roundRect(w, d, r, n = 4) {
  const hx = w / 2 - r, hz = d / 2 - r, pts = [];
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([sx, sz], q) => {
    for (let i = 0; i <= n; i++) {
      const a = (q + i / n) * Math.PI / 2;
      pts.push([sx * hx + Math.sin(a) * r, sz * hz + Math.cos(a) * r]);
    }
  });
  return pts;
}

// Rounded rectangular wall standing on y = 0: a box without lid or floor, outer size
// w x d, `wall` thick, `h` high, with softened edges. The kit's slab() cannot cut a hole.
function wallRing(w, d, r, wall, h, bevel = 0.006, bevelSegments = 2) {
  const toShape = (outline) => outline.map(([x, z]) => new THREE.Vector2(x, -z));
  // the bevel grows the solid on every side: draw the outlines that much smaller
  const shape = new THREE.Shape(toShape(roundRect(w - bevel * 2, d - bevel * 2, r - bevel)));
  const inner = roundRect(w - wall * 2 + bevel * 2, d - wall * 2 + bevel * 2, Math.max(r - wall + bevel, 0.012));
  shape.holes.push(new THREE.Path(toShape(inner.reverse())));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments, curveSegments: 1, steps: 1,
  });
  g.rotateX(-Math.PI / 2); // extrusion axis -> +Y
  g.translate(0, bevel, 0);
  g.deleteAttribute('uv');
  return g;
}

// Outline of a flame tongue: half-width (0..1) at u = 0 (root) .. 1 (tip). The same
// teardrop as the gas flames in fx.js, so the two fires look like one family.
function tongueWidth(u) {
  if (u < 0.3) { const v = 1 - u / 0.3; return 0.3 + 0.7 * Math.sqrt(1 - v * v); }
  const v = (u - 0.3) / 0.7;
  return Math.pow(1 - v * v, 0.8);
}

// `count` tapering tubes in ONE mesh whose vertices are rewritten every frame (the
// grill's flames, the wisp of steam): each tube is `rings` flat elliptical cross-sections
// stacked along +Y and closed by a single tip vertex. lit = the material needs normals.
function tubeBundle(count, rings, sides, kind, { lit = false, bounds } = {}) {
  const per = rings * sides + 1, n = count * per;
  const pos = new Float32Array(n * 3), colour = new Float32Array(n * 3), nor = lit ? new Float32Array(n * 3) : null;
  const idx = [];
  for (let i = 0; i < count; i++) {
    const o = i * per;
    for (let j = 0; j < rings - 1; j++) for (let k = 0; k < sides; k++) {
      const a = o + j * sides + k, b = o + j * sides + ((k + 1) % sides), c = a + sides, d = b + sides;
      idx.push(a, c, b, b, c, d);
    }
    const last = o + (rings - 1) * sides, tip = o + rings * sides;
    for (let k = 0; k < sides; k++) idx.push(last + k, tip, last + ((k + 1) % sides));
  }
  const geo = new THREE.BufferGeometry();
  const attr = (array) => new THREE.BufferAttribute(array, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr(pos));
  geo.setAttribute('color', attr(colour));
  if (nor) geo.setAttribute('normal', attr(nor));
  geo.setIndex(idx);
  // the vertices move every frame: fixed, generous bounds instead of recomputed ones
  geo.boundingBox = new THREE.Box3(new THREE.Vector3(...bounds[0]), new THREE.Vector3(...bounds[1]));
  geo.boundingSphere = geo.boundingBox.getBoundingSphere(new THREE.Sphere());
  const mesh = part(geo, null, kind);
  mesh.castShadow = false;

  const put = (v, x, y, z, c) => {
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
    colour[v * 3] = c.r; colour[v * 3 + 1] = c.g; colour[v * 3 + 2] = c.b;
  };
  return {
    mesh,
    // Cross-section j of a tube: centre, the unit direction (ux, uz) of its wide axis,
    // half-width and half-thickness, the colour of its two sharp edges and of its faces.
    ring(tube, j, cx, cy, cz, ux, uz, wide, thick, edge, face) {
      for (let k = 0; k < sides; k++) {
        const psi = (k / sides) * TAU, c = Math.cos(psi), s = Math.sin(psi), v = tube * per + j * sides + k;
        put(v, cx + ux * c * wide - uz * s * thick, cy, cz + uz * c * wide + ux * s * thick, k % (sides / 2) === 0 ? edge : face);
        if (nor) { nor[v * 3] = ux * c - uz * s; nor[v * 3 + 1] = 0; nor[v * 3 + 2] = uz * c + ux * s; }
      }
    },
    tip(tube, x, y, z, c) {
      const v = tube * per + rings * sides;
      put(v, x, y, z, c);
      if (nor) { nor[v * 3] = 0; nor[v * 3 + 1] = 1; nor[v * 3 + 2] = 0; }
    },
    commit() {
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
      if (nor) geo.attributes.normal.needsUpdate = true;
    },
  };
}

/* --------------------------------------------------------------- soup pot */

const POT_H = 0.22; // underside to rim
const POT_WALL = 0.016;
const POT_FILL = 0.035; // how far below the rim the stock stands
// A flat disc laid exactly on the liquid would flicker against it, so the liquid mesh
// lies this far below the published foodY.
const POT_SKIN = 0.003;
// Where the strainer hangs: on the cook's left, clear of the burner's gas knob.
const STRAINER_AT = Math.PI * 0.75; // angle from +X toward +Z
// fx burnerFlame() bends its flames around the belly of a wok rimY high. A pot has a
// flat base and straight sides, so most of that route lies inside it: with this value
// the tongues surface at the foot of the wall and, at cooking heat, lick its lower
// third. (Smaller values lay them flat over the burner collar, larger ones hide them.)
const POT_FLAME_RIM_Y = 0.2;

let burnerTop = null;
// Height of the burner's pan supports above the counter, measured off the model itself
// so the pot keeps standing on them if the burner is ever reshaped.
function panSupportY() {
  if (burnerTop == null) {
    const b = burner();
    burnerTop = new THREE.Box3().setFromObject(b).max.y;
    b.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
  }
  return burnerTop;
}

// Noodle strainer (面捞): a wire basket on a bamboo handle. Origin = the top of its hook;
// the basket hangs along +X from there and the handle rises beyond it.
function strainer() {
  const R = 0.047, ringX = 0.012 + R, ringY = -0.006;
  const wire = col(C.steel), gap = col(darken(C.steelDark, 0.25)), inside = col(darken(C.steelDark, 0.45));
  const basket = lathe([
    [0, -0.056], [R * 0.45, -0.052], [R * 0.8, -0.034], [R, -0.009], [R, 0], // outside
    [R * 0.9, 0], [R * 0.72, -0.03], [R * 0.4, -0.046], [0, -0.05], // inside
  ], 12);
  const profilePoints = 9;
  // every second column of vertices is dark: a cheap stand-in for wire mesh
  paintFn(basket, (x, y, z, i) => (i % profilePoints >= 5 ? inside : Math.floor(i / profilePoints) % 2 ? gap : wire));
  const tilt = 0.4; // handle angle above the horizontal
  const len = 0.072, hx = ringX + R + Math.cos(tilt) * len / 2, hy = ringY + Math.sin(tilt) * len / 2;
  return group([
    part(sweep([[-0.022, -0.016, 0], [-0.021, 0.002, 0], [-0.01, 0.009, 0], [0.004, 0.006, 0], [0.012, -0.004, 0]], { rx: 0.0045, radial: 5, tubular: 6 }), C.steel, 'soft'),
    part(torus(R, 0.0045, 5, 14), lighten(C.steel, 0.3), 'soft', { p: [ringX, ringY, 0], r: [Math.PI / 2, 0, 0] }),
    part(basket, null, 'soft', { p: [ringX, ringY, 0] }),
    part(cyl(0.0105, 0.009, len, 6), C.bamboo, 'soft', { p: [hx, hy, 0], r: [0, 0, tilt - Math.PI / 2] }),
    part(sph(0.0115, 6, 4), darken(C.bamboo, 0.12), 'soft', { p: [hx + Math.cos(tilt) * len / 2, hy + Math.sin(tilt) * len / 2, 0] }),
  ]);
}

// Two-handled aluminium stock pot of plain simmering stock (汤锅). Origin = centre of
// its underside; outer radius D.potR. It stands on cookware.js burner().
// userData:
//   foodY      height of the stock surface: whatever is cooking is a disc lying there
//   foodR      radius that disc may fill (D.potFoodR); the stock shows around it
//   rimY       top of the rim
//   seatY      height of the origin above the counter top when the pot stands on burner()
//   flameRimY  the rimY to give fx burnerFlame({ r: burner().userData.flameR, wokR: D.potR, rimY })
// The strainer hooked on the rim is the node named 'strainer' (pivot = its hook).
export function soupPot() {
  const R = D.potR, H = POT_H, inR = R - POT_WALL, foodY = H - POT_FILL;
  const SOOT = P.soot, ALU = P.alu, HI = P.aluBright, IN = P.aluInside;
  const shell = lathe([
    [0, 0, SOOT], [R - 0.008, 0, SOOT], [R, 0.008, SOOT], // flat base with a tight corner: it rests on the burner's prongs
    [R, 0.04, mix(SOOT, ALU, 0.4)], [R, 0.085, ALU], // the scorch of the flames fades up the wall
    [R, H - 0.058, ALU], [R + 0.005, H - 0.05, HI], [R, H - 0.042, ALU], // pressed bead
    [R, H - 0.014, ALU], [R + 0.006, H - 0.009, HI], [R + 0.006, H - 0.003, HI], [R + 0.001, H, HI], // rolled rim
    [inR, H, HI], [inR, H - 0.005, IN], [inR, foodY - 0.01, IN], // inside, down to just under the stock
  ], 28);

  // loop handles under the rim, tipped up a little
  const ear = (side) => {
    const g = torus(0.046, 0.011, 6, 10, Math.PI);
    g.rotateX(Math.PI / 2); // lay the half ring flat
    g.rotateY(side * Math.PI / 2); // and point its bow away from the pot
    return part(g, P.aluShade, 'iron', { p: [side * (R - 0.004), H * 0.72, 0], r: [0, 0, side * 0.3] });
  };

  // the stock: its own colour in the middle, a shade deeper where the wall shades it
  const y = foodY - POT_SKIN, shade = mix(P.stock, 0xa8823c, 0.45);
  const stock = lathe([[inR, y, shade], [inR - 0.016, y, P.stock], [0.09, y, P.stock], [0, y, lighten(P.stock, 0.12)]], 28);
  const parts = [part(shell, null, 'iron'), ear(1), ear(-1), part(stock, null, 'gloss')];
  // simmer: a few bubbles against the wall, outside the place where the food floats
  const rnd = rng(23), ringR = (D.potFoodR + inR) / 2;
  for (let i = 0; i < 5; i++) {
    const a = (i + rnd() * 0.7) / 5 * TAU + 0.4, r = lerp(0.006, 0.0095, rnd());
    parts.push(part(sph(r, 6, 4), lighten(P.stock, 0.55), 'gloss', { p: [Math.cos(a) * ringR, y, Math.sin(a) * ringR], s: [1, 0.6, 1] }));
  }

  const hook = place(dynamic(strainer(), 'strainer'), {
    p: [Math.cos(STRAINER_AT) * R, H, Math.sin(STRAINER_AT) * R], r: [0, -STRAINER_AT, 0],
  });
  parts.push(hook);

  const g = group(parts, null, 'soupPot');
  g.userData.foodY = foodY;
  g.userData.foodR = D.potFoodR;
  g.userData.rimY = H;
  g.userData.seatY = Math.round(panSupportY() * 1000) / 1000 - 0.002; // sunk a hair so it visibly rests on the prongs
  g.userData.flameRimY = POT_FLAME_RIM_Y;
  return bake(g);
}

/* ------------------------------------------------------------ toast grill */

const GRILL = {
  feet: 0.024, // the box stands this far off the counter
  top: 0.15, // top of the box wall
  wall: 0.03,
  wire: 0.006, // radius of the rack's wires
  coalY: 0.088, // centre height of the coal lumps: their tops stay clear of the rack
};
// Flame length at "cooking" and at "fever", for the tall flames on the far side.
const GRILL_FLAME = { cook: 0.13, fever: 0.27, rings: 5, sides: 6 };

// Glowing-coal colours by heat (0 = the lump's own cold colour).
const EMBER = [[0.25, 0x5e0f06], [0.6, 0xd8361a], [1.0, 0xff7a1c], [1.5, 0xffc247], [2.1, 0xfff0b0]]
  .map(([heat, hex]) => ({ heat, c: col(hex) }));
const FIRE = {
  root: col(0xff7a1c), core: col(0xffe45e), coreTip: col(0xffc23a), edge: col(C.flame), edgeTip: col(C.flameTip),
  feverCore: col(0xfff2a2), feverCoreTip: col(0xffd84a), feverEdge: col(0xffb21f), feverEdgeTip: col(0xff3a12),
  haloIdle: col(0xff3b1c), haloCook: col(0xff8a2a), haloFever: col(0xffa23a),
};

// Charcoal toast grill (炭炉): an iron brazier box on little feet, a bed of charcoal and
// a wire rack. Origin on the counter top at the station centre; the box is
// D.grillW x D.grillD.
// userData:
//   rackY          top of the rack: food lies there
//   foodW / foodD  the rectangle food may cover (D.grillFoodW x D.grillFoodD); flames
//                  come up around it, never through it
//   setLevel(v, snap)  0 cold, 0.35 idle (dull red), 1 cooking (orange coals, small
//                  flames through the rack), 1.6 fever (tall flames, strong halo). Eases
//                  to a new level in about a quarter of a second unless snap is true.
//   update(t, dt)  flicker and easing; call every frame. A new level shows from the next call.
// Nodes: 'coals' and 'flames' (unlit, recoloured / reshaped every frame), 'halo'.
export function toastGrill() {
  const W = D.grillW, Dp = D.grillD, inW = W - GRILL.wall * 2, inD = Dp - GRILL.wall * 2;
  const wireY = GRILL.top + GRILL.wire, crossWire = GRILL.wire * 0.85;
  const rackY = wireY + crossWire; // food lies on the cross wires, inside the frame
  const parts = [];

  // --- the box
  const wallGeo = wallRing(W, Dp, 0.045, GRILL.wall, GRILL.top - GRILL.feet);
  paintGrad(wallGeo, darken(P.grillIron, 0.25), P.grillRim, 'y', 2.5); // worn bright along the top edge
  parts.push(part(wallGeo, null, 'iron', { p: [0, GRILL.feet, 0] }));
  parts.push(part(box(inW + 0.01, 0.008, inD + 0.01), darken(P.grillIron, 0.4), 'iron', { p: [0, GRILL.feet + 0.006, 0] }));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) parts.push(part(cyl(0.028, 0.022, GRILL.feet + 0.004, 8), darken(P.grillIron, 0.2), 'iron', { p: [sx * (W / 2 - 0.06), (GRILL.feet + 0.004) / 2, sz * (Dp / 2 - 0.06)] }));
    // carrying handle on each end: a bar on two stubs, kept inside the station's footprint
    const hx = sx * (W / 2 + 0.011);
    parts.push(part(cyl(0.008, 0.008, 0.15, 6), P.grillRim, 'iron', { p: [hx, 0.105, 0], r: [Math.PI / 2, 0, 0] }));
    for (const sz of [-1, 1]) parts.push(part(box(0.016, 0.012, 0.012), P.grillRim, 'iron', { p: [sx * (W / 2 + 0.004), 0.105, sz * 0.06] }));
  }

  // --- the rack: a wire frame resting on the rim and a few wires across it
  const rackW = W - GRILL.wall, rackD = Dp - GRILL.wall;
  const frame = sweep(roundRect(rackW, rackD, 0.03, 2).map(([x, z]) => [x, wireY, z]), { rx: GRILL.wire, radial: 5, tubular: 28, closed: true });
  parts.push(part(frame, P.rackWire, 'iron'));
  const wires = 5;
  for (let i = 1; i <= wires; i++) {
    const x = lerp(-rackW / 2, rackW / 2, i / (wires + 1));
    parts.push(part(cyl(crossWire, crossWire, rackD - GRILL.wire, 5), P.rackWire, 'iron', { p: [x, wireY, 0], r: [Math.PI / 2, 0, 0] }));
  }

  // --- the fire bed: lumps of charcoal, the glow between them and the air slots in the
  // front wall, all one unlit mesh. Per vertex: its cold colour and how strongly it
  // takes the heat (deep and hidden = hot, top faces = crusted over).
  const geos = [], coldOf = [], heatOf = [], phaseOf = [];
  const tint = new THREE.Color();
  const addEmbers = (geo, phase, look) => {
    const nor = geo.attributes.normal;
    for (let i = 0; i < geo.attributes.position.count; i++) {
      const { cold, heat } = look(nor ? nor.getY(i) : 1);
      coldOf.push(cold.r, cold.g, cold.b); heatOf.push(heat); phaseOf.push(phase);
    }
    geos.push(geo);
  };
  const rnd = rng(907);
  const coalDeep = col(P.coalDeep), coalBase = col(P.coal), ash = col(P.ash), ventCold = col(P.ventCold);
  const colsN = 5, rowsN = 4;
  for (let ix = 0; ix < colsN; ix++) for (let iz = 0; iz < rowsN; iz++) {
    const r = lerp(0.046, 0.058, rnd());
    const geo = blob(r, { squash: 0.72, amp: 0.34, freq: 2.3, seed: 11 + ix * 7 + iz * 13, ws: 6, hs: 5 });
    geo.rotateY(rnd() * TAU);
    const lumpHeat = lerp(0.8, 1.2, rnd()), ashy = rnd() < 0.4 ? lerp(0.35, 0.7, rnd()) : 0.12;
    addEmbers(geo, rnd() * TAU, (ny) => {
      const up = smooth(clamp(ny * 0.5 + 0.5)); // 0 underneath .. 1 on top
      tint.copy(coalDeep).lerp(coalBase, up).lerp(ash, ashy * smooth(clamp(ny)));
      return { cold: tint, heat: lumpHeat * lerp(1.1, 0.55, smooth(clamp(ny))) };
    });
    geo.translate(
      lerp(-1, 1, (ix + 0.5 + (rnd() - 0.5) * 0.3) / colsN) * (inW / 2 - 0.026),
      GRILL.coalY + (rnd() - 0.5) * 0.016,
      lerp(-1, 1, (iz + 0.5 + (rnd() - 0.5) * 0.3) / rowsN) * (inD / 2 - 0.022),
    );
  }
  const bed = quad(inW, inD);
  bed.translate(0, GRILL.coalY - 0.03, 0);
  addEmbers(bed, 0, () => ({ cold: coalDeep, heat: 1.3 }));
  for (const x of [-0.15, 0, 0.15]) {
    const slot = box(0.07, 0.022, 0.004);
    slot.translate(x, 0.062, Dp / 2 + 0.001);
    addEmbers(slot, 1.7 + x * 9, () => ({ cold: ventCold, heat: 1.05 }));
  }
  const emberGeo = merge(geos);
  const emberCount = emberGeo.attributes.position.count;
  const emberColour = new Float32Array(emberCount * 3);
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberColour, 3).setUsage(THREE.DynamicDrawUsage));
  const coals = dynamic(part(emberGeo, null, 'glow'), 'coals');
  parts.push(coals);

  // --- flames: a ring of tongues in the margin between the food and the wall. Tall at
  // the back, low on the cook's side so they never hide what is toasting.
  const fx = D.grillFoodW / 2 + 0.02, fz = D.grillFoodD / 2 + 0.022;
  const tongues = [];
  const addTongue = (x, z, alongX) => tongues.push({
    x, z, ux: alongX ? 1 : 0, uz: alongX ? 0 : 1, // the tongue is wide along its wall
    far: smooth(clamp(0.5 - z / (fz * 2))), // 1 = street side, 0 = nearest the cook
    size: lerp(0.8, 1.15, rnd()), phase: rnd() * TAU, speed: lerp(0.85, 1.2, rnd()),
  });
  for (const x of [-0.185, -0.062, 0.062, 0.185]) addTongue(x + (rnd() - 0.5) * 0.02, -fz, true);
  for (const x of [-0.125, 0, 0.125]) addTongue(x + (rnd() - 0.5) * 0.02, fz, true);
  for (const sx of [-1, 1]) for (const z of [-0.07, 0.065]) addTongue(sx * fx, z + (rnd() - 0.5) * 0.02, false);
  const flames = tubeBundle(tongues.length, GRILL_FLAME.rings, GRILL_FLAME.sides, 'glow', {
    bounds: [[-W / 2, 0, -Dp / 2], [W / 2, rackY + GRILL_FLAME.fever * 1.6, Dp / 2]],
  });
  dynamic(flames.mesh, 'flames');
  parts.push(flames.mesh);

  // Lens glare rather than a light: drawn over everything so the box never slices it.
  const halo = glow(C.flame, 1, 0, { p: [0, rackY + 0.02, 0.04] });
  halo.material.depthTest = false;
  halo.name = 'halo';
  parts.push(halo);

  const root = group(parts, null, 'toastGrill');
  let target = 0, level = 0, shown = -1;
  const cEdge = new THREE.Color(), cFace = new THREE.Color(), cA = new THREE.Color(), cB = new THREE.Color();

  function paintCoals(t) {
    // past cooking heat the coals brighten more slowly: white-hot coals would swallow pale bread
    const drive = level <= 1 ? level : 1 + (level - 1) * 0.6;
    for (let i = 0; i < emberCount; i++) {
      const p = phaseOf[i], k = i * 3;
      const heat = drive * heatOf[i] * (1 + 0.13 * Math.sin(t * 2.9 + p) + 0.07 * Math.sin(t * 7.1 + p * 1.7));
      let lo = null, hi = EMBER[0], f = heat / hi.heat;
      for (let s = 1; s < EMBER.length && heat > hi.heat; s++) {
        lo = hi; hi = EMBER[s]; f = (heat - lo.heat) / (hi.heat - lo.heat);
      }
      f = clamp(f);
      const r0 = lo ? lo.c.r : coldOf[k], g0 = lo ? lo.c.g : coldOf[k + 1], b0 = lo ? lo.c.b : coldOf[k + 2];
      emberColour[k] = lerp(r0, hi.c.r, f); emberColour[k + 1] = lerp(g0, hi.c.g, f); emberColour[k + 2] = lerp(b0, hi.c.b, f);
    }
    emberGeo.attributes.color.needsUpdate = true;
  }

  function shapeFlames(t, hot, fever) {
    const len = level <= 1 ? GRILL_FLAME.cook * hot : lerp(GRILL_FLAME.cook, GRILL_FLAME.fever, fever);
    flames.mesh.visible = len > 0.004;
    if (!flames.mesh.visible) return;
    const halfW = lerp(0.02, 0.034, hot) + fever * 0.008;
    const flicker = 0.14 + fever * 0.08, sway = 0.1 + fever * 0.05;
    const rootY = GRILL.coalY + 0.012, R = GRILL_FLAME.rings;
    tongues.forEach((g, i) => {
      const w = t * g.speed;
      // far tongues stand tall; the cook-side ones stay low, above all in a fever
      const reach = lerp(lerp(0.62, 0.45, fever), 1, g.far);
      const L = len * g.size * reach * (1 + flicker * (Math.sin(w * 11 + g.phase) * 0.6 + Math.sin(w * 17.3 + g.phase * 2.7) * 0.4));
      for (let j = 0; j <= R; j++) {
        const u = j / R, whip = u * Math.sqrt(u) * L;
        const side = sway * whip * Math.sin(w * 7.5 + g.phase - u * 3.2); // along the wall
        const lean = sway * 0.5 * whip * Math.sin(w * 5.3 + g.phase * 1.9 - u * 2.4); // across it
        const x = g.x + g.ux * side - g.uz * lean, z = g.z + g.uz * side + g.ux * lean, y = rootY + L * u;
        const body = smooth(clamp(u / 0.25)), tip = smooth(clamp((u - 0.35) / 0.6));
        cA.copy(FIRE.core).lerp(FIRE.feverCore, fever); cB.copy(FIRE.coreTip).lerp(FIRE.feverCoreTip, fever);
        cFace.copy(FIRE.root).lerp(cA.lerp(cB, tip), body);
        cA.copy(FIRE.edge).lerp(FIRE.feverEdge, fever); cB.copy(FIRE.edgeTip).lerp(FIRE.feverEdgeTip, fever);
        cEdge.copy(FIRE.root).lerp(cA.lerp(cB, tip), body);
        if (j === R) { flames.tip(i, x, y, z, cEdge); break; }
        const wide = halfW * (0.75 + g.size * 0.25) * tongueWidth(u);
        flames.ring(i, j, x, y, z, g.ux, g.uz, wide, wide * 0.6, cEdge, cFace);
      }
    });
    flames.commit();
  }

  function redraw(t) {
    const ignite = clamp(level / 0.35), hot = smooth(clamp((level - 0.35) / 0.65)), fever = clamp((level - 1) / 0.6);
    paintCoals(t);
    shapeFlames(t, hot, fever);
    const pulse = 1 + 0.07 * Math.sin(t * 13) + 0.05 * Math.sin(t * 21.7);
    halo.material.color.copy(FIRE.haloIdle).lerp(FIRE.haloCook, hot).lerp(FIRE.haloFever, fever);
    halo.material.opacity = (lerp(0.2, 0.34, hot) + fever * 0.2) * ignite * pulse;
    halo.scale.setScalar((lerp(0.6, 0.85, hot) + fever * 0.5) * (0.94 + 0.06 * pulse));
    halo.visible = level > 0;
  }

  root.userData.rackY = rackY;
  root.userData.foodW = D.grillFoodW;
  root.userData.foodD = D.grillFoodD;
  root.userData.setLevel = (v, snap = false) => {
    target = clamp(v, 0, 1.6);
    if (snap) level = target;
  };
  root.userData.update = (t, dt = 1 / 60) => {
    level = lerp(target, level, Math.exp(-dt * 9)); // ~0.25 s to settle, like the gas flame
    if (Math.abs(level - target) < 0.004) level = target;
    if (level === 0 && shown === 0) return; // a cold grill does not flicker
    redraw(t);
    shown = level;
  };
  redraw(0);
  shown = 0;
  return bake(root);
}

/* -------------------------------------------------------------- drink bar */

const BAR = {
  floor: 0.01, // thickness of the tray: the drink stands on top of it
  lip: 0.018, // width of the tray's raised edge
  mat: 0.004, // thickness of the rubber mat the drink stands on
  cupZ: 0.09, // toward the cook, so the dressing (z < -0.04) clears a drink by more than 0.02
  dressZ: -0.125, // centre line of the pots along the back of the tray
  steamH: 0.082,
  potScale: 1.1, // the kopi pot is the tray's landmark: taller than everything around it
  kettleScale: 0.88,
};
const STEAM = { rings: 9, sides: 6 };
const KOPI_POT_MOUTH_Y = 0.243;

// Tall long-spouted kopi pot with its cloth sock (咖啡袋) in the mouth. Origin = centre
// of its base; the spout points along +X, the ear handle along -X.
function kopiPot() {
  const ALU = P.alu, HI = P.aluBright, LOW = P.aluShade, top = KOPI_POT_MOUTH_Y;
  const body = lathe([
    [0, 0, LOW], [0.062, 0, LOW], [0.07, 0.01, LOW], [0.069, 0.06, ALU], [0.059, 0.15, ALU],
    [0.05, 0.2, ALU], [0.049, 0.222, ALU], [0.057, top - 0.003, HI], [0.055, top, HI], [0.048, top - 0.012, LOW],
  ], 20);
  // the swan-neck spout is what makes it a kopi pot: it leaves low and ends above the mouth
  const spout = sweep([[0.045, 0.04, 0], [0.097, 0.066, 0], [0.136, 0.126, 0], [0.158, 0.19, 0], [0.18, 0.245, 0], [0.205, 0.27, 0]], {
    rx: (t) => lerp(0.022, 0.0105, t), radial: 6, tubular: 12,
  });
  paintGrad(spout, ALU, HI, 'y');
  const ear = torus(0.055, 0.0105, 5, 10, Math.PI);
  ear.rotateZ(Math.PI / 2); // bow toward -X
  // the sock: a wire ring, and a cloth funnel stained by the coffee standing in it
  const cloth = lathe([
    [0.051, top + 0.004, P.cloth], [0.041, top - 0.008, mix(P.cloth, P.clothStain, 0.4)], [0.025, top - 0.016, P.clothStain], [0, top - 0.018, P.clothStain],
  ], 16);
  const ringY = top + 0.004;
  return group([
    part(body, null, 'iron'),
    part(spout, null, 'iron'),
    part(ear, LOW, 'iron', { p: [-0.053, 0.135, 0] }),
    part(torus(0.052, 0.006, 4, 12), HI, 'iron', { p: [0, ringY, 0], r: [Math.PI / 2, 0, 0] }),
    part(cloth, null, 'gloss'), // wet through
    part(disc(0.027, 12), P.blackCoffee, 'gloss', { p: [0, top - 0.014, 0] }),
    // the sock's wire handle sticks out behind the pot
    part(cyl(0.005, 0.005, 0.05, 5), LOW, 'iron', { p: [-0.02, ringY + 0.003, -0.07], r: [Math.PI / 2 - 0.12, 0.28, 0] }),
    part(cyl(0.009, 0.009, 0.04, 6), P.bakelite, 'gloss', { p: [-0.032, ringY + 0.008, -0.11], r: [Math.PI / 2 - 0.12, 0.28, 0] }),
  ]);
}

// Squat enamel kettle, spout along +X. Origin = centre of its base.
function kettle() {
  const J = P.enamelJade, T = P.enamelTrim;
  const body = lathe([
    [0, 0, T], [0.056, 0, T], [0.07, 0.008, J], [0.081, 0.038, J], [0.079, 0.07, J], [0.066, 0.099, J],
    [0.047, 0.115, J], [0.047, 0.119, T], [0.049, 0.122, T], [0.04, 0.129, J], [0.02, 0.137, lighten(J, 0.12)], [0, 0.139, lighten(J, 0.12)],
  ], 18);
  const spout = sweep([[0.055, 0.04, 0], [0.093, 0.058, 0], [0.11, 0.093, 0], [0.117, 0.12, 0]], { rx: (t) => lerp(0.021, 0.0115, t), radial: 6, tubular: 8 });
  const bail = sweep([[-0.05, 0.105, 0], [-0.056, 0.158, 0], [-0.03, 0.193, 0], [0.022, 0.193, 0], [0.05, 0.158, 0], [0.046, 0.105, 0]], { rx: 0.008, radial: 5, tubular: 14 });
  return group([
    part(body, null, 'gloss'),
    part(spout, J, 'gloss'),
    part(bail, P.bakelite, 'gloss'),
    part(sph(0.013, 8, 5), P.bakelite, 'gloss', { p: [0, 0.149, 0] }),
  ]);
}

// Thick kopitiam cup standing upside down on y = 0, its ear toward +X. whole = false
// models only the band that still shows when another cup is stacked over it.
function upturnedCup(whole = true) {
  const W = C.ceramic, G = P.bandGreen;
  const lower = [[0.043, 0, W], [0.048, 0.004, W], [0.048, 0.01, W], [0.048, 0.01, G], [0.0465, 0.022, G], [0.0465, 0.022, W]];
  const upper = [[0.042, 0.044, W], [0.034, 0.061, W], [0.031, 0.066, W], [0.026, 0.068, W], [0.022, 0.063, darken(W, 0.12)], [0, 0.063, darken(W, 0.12)]];
  const g = group([part(lathe(whole ? [...lower, ...upper] : [...lower, [0.044, 0.034, W]], 12), null, 'gloss')]);
  const ear = torus(0.017, 0.0065, 4, 6, Math.PI);
  ear.rotateZ(-Math.PI / 2); // bow toward +X
  g.add(part(ear, W, 'gloss', { p: [0.042, whole ? 0.036 : 0.022, 0] }));
  return g;
}

// Drinks tray (水吧): where kopi and teh are made. Origin on the counter top at the
// station centre. A rounded aluminium tray D.barW x D.barD; ONE drink stands on it at
// (cupX, topY, cupZ). Along the back, behind the drink: a stack of upturned cups, the
// tall kopi pot with its sock, an enamel kettle. Nothing comes within D.drinkR + 0.02
// of the drink's centre, and everything stays under 0.36 high.
// userData: cupX, cupZ, topY, update(t, dt) (sways the wisp of steam over the kopi pot,
// node 'steam').
export function drinkBar() {
  const W = D.barW, Dp = D.barD;
  const parts = [];
  // the floor is painted a shade darker than the pots: a face turned to the sky renders lighter
  parts.push(part(slab(roundRect(W - 0.012, Dp - 0.012, 0.045), BAR.floor, 0), P.aluShade, 'iron'));
  parts.push(part(wallRing(W, Dp, 0.05, BAR.lip, BAR.floor + 0.008, 0.004, 1), P.aluBright, 'iron'));
  // dark rubber mat where the drink is made: white porcelain would be lost on bare aluminium
  const matD = Dp / 2 - BAR.lip - 0.006 + 0.03, matZ = Dp / 2 - BAR.lip - 0.006 - matD / 2;
  parts.push(part(slab(roundRect(0.27, matD, 0.03, 3), BAR.mat, 0.0015), P.rubberMat, 'matte', { p: [0, BAR.floor, matZ] }));

  const potAt = [-0.05, BAR.floor, BAR.dressZ], potTurn = -0.3; // spout toward the drink
  parts.push(place(kopiPot(), { p: potAt, r: [0, potTurn, 0], s: BAR.potScale }));
  parts.push(place(kettle(), { p: [0.185, BAR.floor, BAR.dressZ], r: [0, -0.5, 0], s: BAR.kettleScale }));
  // three cups nested mouth down, their ears fanned toward the pot and clear of the drink
  const cupsAt = [-0.213, -0.092], nest = 0.03;
  for (let i = 0; i < 3; i++) {
    parts.push(place(upturnedCup(i === 2), { p: [cupsAt[0], BAR.floor + i * nest, cupsAt[1]], r: [0, 0.1 - i * 0.3, 0] }));
  }

  // steam: one soft tube that snakes upward out of the sock
  const mouth = [potAt[0], BAR.floor + (KOPI_POT_MOUTH_Y - 0.008) * BAR.potScale, potAt[2]];
  const steam = tubeBundle(1, STEAM.rings, STEAM.sides, 'matte', {
    lit: true, bounds: [[mouth[0] - 0.08, mouth[1], mouth[2] - 0.08], [mouth[0] + 0.08, mouth[1] + BAR.steamH + 0.03, mouth[2] + 0.08]],
  });
  dynamic(steam.mesh, 'steam');
  steam.mesh.userData.noOutline = true; // an inked outline would turn the wisp into a black squiggle
  parts.push(steam.mesh);
  const white = col(P.steamWhite);
  function shapeSteam(t) {
    const n = STEAM.rings, H = BAR.steamH * (1 + 0.05 * Math.sin(t * 1.3));
    for (let j = 0; j <= n; j++) {
      const u = j / n, wave = u * 7 - t * 2.6; // the bends travel upward
      const x = mouth[0] + 0.03 * u * Math.sin(wave), z = mouth[2] + 0.012 * u * Math.cos(wave * 0.8 + 1);
      const y = mouth[1] + H * u;
      if (j === n) { steam.tip(0, x, y, z, white); break; }
      const r = 0.019 * Math.pow(Math.sin(Math.PI * (0.06 + 0.94 * u)), 0.7) * (1 + 0.22 * Math.sin(u * 10 - t * 4.2));
      steam.ring(0, j, x, y, z, 1, 0, r, r, white, white);
    }
    steam.commit();
  }
  shapeSteam(0);

  const g = group(parts, null, 'drinkBar');
  g.userData.cupX = 0;
  g.userData.cupZ = BAR.cupZ;
  g.userData.topY = BAR.floor + BAR.mat;
  g.userData.update = shapeSteam;
  return bake(g);
}

/* -------------------------------------------------------------------- dev */

// Viewer only: the grill burning at `level`, optionally with two stand-in slices of bread.
export function _devGrill(level = 1, bread = false) {
  const grill = toastGrill();
  grill.userData.setLevel(level, true);
  const root = group([grill], null, 'devGrill');
  if (bread) root.add(breadStandIns(grill));
  root.userData.update = grill.userData.update;
  return root;
}

function breadStandIns(grill) {
  const w = D.grillFoodW / 2 - 0.02, g = group([]);
  for (const sx of [-1, 1]) {
    g.add(part(rbox(w, 0.03, 0.21, 0.012, 1), P.breadCrust, 'soft', { p: [sx * (w / 2 + 0.01), grill.userData.rackY + 0.015, 0] }));
    g.add(part(rbox(w - 0.03, 0.03, 0.18, 0.01, 1), P.breadCrumb, 'soft', { p: [sx * (w / 2 + 0.01), grill.userData.rackY + 0.018, 0] }));
  }
  return bake(g);
}

// Viewer only: the pot on its burner with the gas flame at `level`. rimY overrides the
// flame setting the pot publishes, to try others.
export function _devPot(level = 1, rimY = POT_FLAME_RIM_Y, food = true) {
  const bur = burner(), pot = soupPot(), u = pot.userData;
  pot.position.y = u.seatY;
  const flame = burnerFlame({ r: bur.userData.flameR, wokR: D.potR, rimY });
  flame.position.y = bur.userData.flameY;
  flame.userData.setLevel(level, true);
  const root = group([bur, pot, flame], null, 'devPot');
  if (food) root.add(part(disc(u.foodR, 28), P.curryBroth, 'gloss', { p: [0, u.seatY + u.foodY, 0] }));
  root.userData.update = flame.userData.update;
  return root;
}

// Viewer only: the cooking row as the game will have it. n stations at stationColumns(n)
// on a plain slab (grill, bar, then pots), each with a stand-in for its food, the gas
// flames and the grill at `level`.
export function _devStations(n = 4, level = 1) {
  const root = group([part(rbox(D.counterW + 0.12, 0.06, 0.86, 0.022, 2), P.worktop, 'soft', { p: [0, -0.03, 0] })], null, 'devStations');
  const updates = [];
  const kinds = ['grill', 'bar', 'pot', 'pot'];
  stationColumns(n).forEach((x, i) => {
    const kind = kinds[Math.min(i, kinds.length - 1)];
    const at = group([], { p: [x, 0, 0] });
    root.add(at);
    if (kind === 'grill') {
      const grill = toastGrill();
      grill.userData.setLevel(level, true);
      at.add(grill, breadStandIns(grill));
      updates.push(grill.userData.update);
    } else if (kind === 'bar') {
      const bar = drinkBar(), u = bar.userData;
      at.add(bar, bake(group([
        part(cyl(0.07, 0.07, 0.09, 20), C.ceramic, 'gloss', { p: [u.cupX, u.topY + 0.045, u.cupZ] }),
        part(disc(0.06, 20), P.blackCoffee, 'gloss', { p: [u.cupX, u.topY + 0.0905, u.cupZ] }),
      ])));
      updates.push(u.update);
    } else {
      const pot = _devPot(level);
      at.add(pot);
      updates.push(pot.userData.update);
    }
  });
  root.userData.update = (t, dt) => { for (const update of updates) update(t, dt); };
  return root;
}
