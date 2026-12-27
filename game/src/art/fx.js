// Fire, steam and sparks: the gas flame around a wok and the one pooled particle
// system the whole stage shares.
//
// Both are animated on the CPU with tiny buffers (a flame is ~800 vertices, the pool
// is 160 points): a burner costs two draw calls (flames + halo) and every puff and
// spark on screen together costs one.
import { THREE, C, rng, lerp, clamp, TAU, part, group, bake, glow } from './kit.js';
import { D } from './dims.js';
import { wok, burner } from './cookware.js';

const smooth = (t) => t * t * (3 - 2 * t);

/* ------------------------------------------------------------------ flame */

const TONGUES = 12; // flames in the ring
const RINGS = 8; // cross-sections along one tongue (plus a single tip vertex)
const SIDES = 8; // vertices per cross-section; 0 and SIDES / 2 are the two side edges
const VERTS_PER_TONGUE = RINGS * SIDES + 1;

// Fire colours, already in the renderer's working space so they can be mixed per vertex.
const col = (hex) => new THREE.Color(hex);
const FIRE = {
  pilotBase: col(0x1f48f5), pilotMid: col(0x3f8cff), pilotTip: col(0x9fdcff),
  base: col(0x3d7dff), // gas-blue root of a cooking flame
  core: col(0xffe45e), coreTip: col(0xffc23a), edge: col(C.flame), edgeTip: col(C.flameTip),
  feverCore: col(0xfff2a2), feverCoreTip: col(0xffd84a), feverEdge: col(0xffb21f), feverEdgeTip: col(0xff3a12),
  glowPilot: col(0x4f8dff), glowCook: col(0xff8a2a), glowFever: col(0xffa23a),
};

// Flame length (metres along the tongue path) at the three named levels.
const LEN_PILOT = 0.12, LEN_COOK = 0.3, LEN_FEVER = 0.64;
// Tongues are drawn from this radius (as a share of the wok's): the lip of the burner
// collar, the first place a flame can be seen from above.
const ROOT_RADIUS = 0.75;

// Outline of one tongue: half-width (0..1) at u = 0 (root) .. 1 (tip). A teardrop:
// rounded bottom, fat belly a third of the way up, long pointed tip.
function tongueWidth(u) {
  if (u < 0.3) { const v = 1 - u / 0.3; return 0.3 + 0.7 * Math.sqrt(1 - v * v); }
  const v = (u - 0.3) / 0.7;
  return Math.pow(1 - v * v, 0.8);
}

// The route every tongue follows, in the (radius, height) plane: out from the burner
// ring under the wok, round the belly just clear of the iron, then straight up past
// the rim. Returns { at(d, out): point and unit tangent at distance d along the route,
// start: the distance at which the route clears the collar }.
function tonguePath(r, wokR, rimY) {
  const pts = [
    [r, 0], [wokR * 0.7, rimY * 0.2], [wokR * 0.91, rimY * 0.5], [wokR * 1.07, rimY * 0.86],
    [wokR * 1.13, rimY * 1.3], [wokR * 1.15, rimY * 2.2],
    [wokR * 1.15, rimY * 2.2 + LEN_FEVER * 2], // far beyond the tallest flicker
  ].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const n = 96, table = curve.getSpacedPoints(n), step = curve.getLength() / n; // evenly spaced samples
  const rootRho = Math.max(r, wokR * ROOT_RADIUS);
  return {
    start: table.findIndex((p) => p.x >= rootRho) * step,
    at(d, out) {
      const f = clamp(d / step, 0, n - 1e-3), i = Math.floor(f), k = f - i;
      const a = table[i], b = table[i + 1];
      out.rho = lerp(a.x, b.x, k); out.y = lerp(a.y, b.y, k);
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      out.tRho = (b.x - a.x) / l; out.tY = (b.y - a.y) / l;
      return out;
    },
  };
}

// Gas flame ring for one wok burner. Origin: burner centre, at the height of the gas
// ring (cookware.js burner().userData.flameY above the counter).
//   r     radius of the gas ring (burner().userData.flameR). The ring itself is hidden
//         under the wok; the flames show from the collar lip outward.
//   wokR  outer rim radius of the wok sitting on the burner
//   rimY  height of the wok rim above this origin. The default fits cookware.js:
//         burner().userData.wokY + wok().userData.rimY - burner().userData.flameY.
// userData.setLevel(v, snap): 0 off (hidden), 0.35 blue pilot, 1 cooking, 1.6 fever
//   (flames tower over the rim); anything in between blends. The flame eases to a new
//   level over about a quarter of a second unless snap is true.
// userData.update(t, dt): flicker and easing. Call every frame; a new level shows
//   from the next call.
// Built for the game camera (looking from +Z and above): the cook-side flames are
// kept shorter than the far ones, and the halo sits toward the cook.
export function burnerFlame({ r = 0.22, wokR = D.wokR, rimY = 0.17 } = {}) {
  const path = tonguePath(r, wokR, rimY);
  const R = rng(71);
  const tongues = [];
  for (let i = 0; i < TONGUES; i++) {
    // slot 0 sits straight behind the wok (-Z), so a tall flame crowns the far side
    const a = -Math.PI / 2 + ((i + (R() - 0.5) * 0.3) / TONGUES) * TAU;
    tongues.push({
      cos: Math.cos(a), sin: Math.sin(a),
      size: (i % 2 ? 0.7 : 1) * lerp(0.92, 1.12, R()), // tall and short flames alternate
      cookSide: smooth(clamp(Math.sin(a) * 0.5 + 0.5)), // 1 = nearest the cook (+Z), 0 = street side
      phase: R() * TAU, speed: lerp(0.85, 1.2, R()),
    });
  }

  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(TONGUES * VERTS_PER_TONGUE * 3);
  const colour = new Float32Array(pos.length);
  const idx = [];
  for (let i = 0; i < TONGUES; i++) {
    const o = i * VERTS_PER_TONGUE;
    for (let j = 0; j < RINGS - 1; j++) for (let k = 0; k < SIDES; k++) {
      const a = o + j * SIDES + k, b = o + j * SIDES + ((k + 1) % SIDES), c = a + SIDES, d = b + SIDES;
      idx.push(a, c, b, b, c, d);
    }
    const last = o + (RINGS - 1) * SIDES, tip = o + RINGS * SIDES;
    for (let k = 0; k < SIDES; k++) idx.push(last + k, tip, last + ((k + 1) % SIDES));
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(colour, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setIndex(idx);
  // the vertices move every frame: fixed, generous bounds instead of recomputed ones
  const side = wokR * 1.6, top = rimY + LEN_FEVER * 1.5;
  geo.boundingBox = new THREE.Box3(new THREE.Vector3(-side, 0, -side), new THREE.Vector3(side, top, side));
  geo.boundingSphere = geo.boundingBox.getBoundingSphere(new THREE.Sphere());

  const mesh = part(geo, null, 'glow');
  // animated in place, so it must come through any later bake() of a parent untouched
  mesh.userData.noBake = true;
  mesh.name = 'flame:tongues';

  // Lens glare rather than a light: drawn over everything so the counter and the wok
  // never slice the halo with a hard edge.
  const halo = glow(C.flame, 1, 0);
  halo.material.depthTest = false;
  halo.position.set(0, rimY * 0.4, wokR * 0.55);

  const root = group([mesh, halo], null, 'burnerFlame');
  root.userData.dynamic = true;

  let target = 0, level = 0;
  const P = {}, cCore = new THREE.Color(), cEdge = new THREE.Color(), cA = new THREE.Color(), cB = new THREE.Color();

  // Colour of one cross-section. u: 0 root .. 1 tip. hot: 0 pilot .. 1 cooking. fever: 0..1.
  function ringColours(u, hot, fever) {
    const body = smooth(clamp((u - 0.06) / 0.24)); // blue root -> fire
    const tip = smooth(clamp((u - 0.35) / 0.6));
    cA.copy(FIRE.core).lerp(FIRE.feverCore, fever);
    cB.copy(FIRE.coreTip).lerp(FIRE.feverCoreTip, fever);
    cCore.copy(FIRE.base).lerp(cA.lerp(cB, tip), body);
    cA.copy(FIRE.edge).lerp(FIRE.feverEdge, fever);
    cB.copy(FIRE.edgeTip).lerp(FIRE.feverEdgeTip, fever);
    cEdge.copy(FIRE.base).lerp(cA.lerp(cB, tip), body);
    if (hot < 1) {
      cA.copy(FIRE.pilotBase).lerp(FIRE.pilotMid, clamp(u * 2)).lerp(FIRE.pilotTip, clamp(u * 2 - 1));
      cCore.lerpColors(cA, cCore, hot);
      cEdge.lerpColors(cA, cEdge, hot);
    }
  }

  function rebuild(t) {
    const hot = smooth(clamp((level - 0.35) / 0.65)), fever = clamp((level - 1) / 0.6);
    const ignite = clamp(level / 0.35); // 0..1 while the pilot lights
    const len = level <= 1
      ? lerp(LEN_PILOT * ignite, LEN_COOK, hot)
      : lerp(LEN_COOK, LEN_FEVER, fever);
    const halfW = wokR * lerp(lerp(0.1, 0.2, hot), 0.24, fever) * lerp(0.5, 1, ignite);
    const flicker = lerp(0.1, 0.16, hot) + fever * 0.08; // how much the length breathes
    const sway = lerp(0.05, 0.14, hot) + fever * 0.05; // sideways whip, as a share of the length

    for (let i = 0; i < TONGUES; i++) {
      const g = tongues[i], w = t * g.speed, o = i * VERTS_PER_TONGUE;
      // The camera looks from the cook's side: flames stand tall behind the wok, and
      // the nearer ones stay low enough (above all in a fever) never to hide the food.
      const reach = lerp(1.12, lerp(0.85, 0.55, fever), g.cookSide);
      // pilot flames are all alike; only real fire has a tall far side and runts
      const L = len * lerp(1, g.size * reach, hot) *
        (1 + flicker * (Math.sin(w * 11 + g.phase) * 0.6 + Math.sin(w * 17.3 + g.phase * 2.7) * 0.4));
      const W = halfW * lerp(1, 0.75 + g.size * 0.25, hot);
      for (let j = 0; j <= RINGS; j++) {
        const u = j / RINGS;
        path.at(path.start + L * u, P);
        const whip = u * Math.sqrt(u) * L;
        const side = sway * whip * Math.sin(w * 7.5 + g.phase - u * 3.2);
        const lean = sway * 0.6 * whip * Math.sin(w * 5.3 + g.phase * 1.9 - u * 2.4);
        const wide = j < RINGS ? W * tongueWidth(u) : 0, thick = wide * 0.62;
        // centre of the cross-section: the flame's inner face rides the path (so its
        // thickness never pokes through the wok), and the flicker pushes it sideways
        // around the ring and outward along the path's normal
        const off = thick + Math.abs(lean);
        const rho = P.rho + P.tY * off, y = P.y - P.tRho * off;
        const cx = g.cos * rho - g.sin * side, cz = g.sin * rho + g.cos * side;
        ringColours(u, hot, fever);
        if (j === RINGS) {
          const v = o + RINGS * SIDES;
          pos[v * 3] = cx; pos[v * 3 + 1] = y; pos[v * 3 + 2] = cz;
          colour[v * 3] = cEdge.r; colour[v * 3 + 1] = cEdge.g; colour[v * 3 + 2] = cEdge.b;
          break;
        }
        for (let k = 0; k < SIDES; k++) {
          const psi = (k / SIDES) * TAU, across = Math.cos(psi) * wide, out = Math.sin(psi) * thick;
          const v = o + j * SIDES + k, rr = -P.tY * out; // the thin axis follows the path's normal
          pos[v * 3] = cx + g.cos * rr - g.sin * across;
          pos[v * 3 + 1] = y + P.tRho * out;
          pos[v * 3 + 2] = cz + g.sin * rr + g.cos * across;
          const c = k % (SIDES / 2) === 0 ? cEdge : cCore; // pale heart on the faces, deeper colour down the two edges
          colour[v * 3] = c.r; colour[v * 3 + 1] = c.g; colour[v * 3 + 2] = c.b;
        }
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;

    const pulse = 1 + 0.07 * Math.sin(t * 13) + 0.05 * Math.sin(t * 21.7);
    halo.material.color.copy(FIRE.glowPilot).lerp(FIRE.glowCook, hot).lerp(FIRE.glowFever, fever);
    halo.material.opacity = (lerp(0.62, 0.42, hot) + fever * 0.25) * ignite * pulse;
    halo.scale.setScalar((lerp(1.9, 2.3, hot) + fever * 1.5) * wokR * (0.94 + 0.06 * pulse));
  }

  root.userData.setLevel = (v, snap = false) => {
    target = clamp(v, 0, 1.6);
    if (snap) level = target;
  };
  root.userData.update = (t, dt = 1 / 60) => {
    level = lerp(target, level, Math.exp(-dt * 9)); // ~0.25 s to settle: a whoosh, not a pop
    if (Math.abs(level - target) < 0.004) level = target;
    root.visible = level > 0;
    if (root.visible) rebuild(t);
  };
  root.visible = false;
  return bake(root);
}

/* -------------------------------------------------------------- particles */

// Cells of the sprite strip.
const PUFF = 0, SPARK = 1, STAR = 2, SPRITES = 3;

let spriteTex = null;
// One strip of white-on-black sprites; the shader reads the red channel as coverage.
function spriteStrip() {
  if (spriteTex) return spriteTex;
  const s = 64, cv = document.createElement('canvas');
  cv.width = s * SPRITES; cv.height = s;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, s);
  const radial = (cell, stops) => {
    const cx = cell * s + s / 2, g = ctx.createRadialGradient(cx, s / 2, 0, cx, s / 2, s / 2);
    for (const [at, v] of stops) g.addColorStop(at, `rgba(255,255,255,${v})`);
    ctx.fillStyle = g; ctx.fillRect(cell * s, 0, s, s);
  };
  // puff: a soft-edged ball, firmer than a blur so steam reads as toy cotton wool
  radial(PUFF, [[0, 1], [0.42, 0.92], [0.7, 0.4], [0.9, 0.06], [1, 0]]);
  // spark: a hot dot with a little halo
  radial(SPARK, [[0, 1], [0.3, 1], [0.5, 0.32], [1, 0]]);
  // star: a four-point twinkle over a faint halo
  radial(STAR, [[0, 0.7], [0.35, 0.22], [0.85, 0]]);
  const cx = STAR * s + s / 2, cy = s / 2, tipR = s * 0.47, waist = s * 0.12;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU, b = a + TAU / 8;
    ctx.lineTo(cx + Math.cos(a) * tipR, cy + Math.sin(a) * tipR);
    ctx.lineTo(cx + Math.cos(b) * waist, cy + Math.sin(b) * waist);
  }
  ctx.closePath(); ctx.fill();
  spriteTex = new THREE.CanvasTexture(cv);
  spriteTex.flipY = false;
  spriteTex.generateMipmaps = false;
  spriteTex.minFilter = spriteTex.magFilter = THREE.LinearFilter;
  return spriteTex;
}

// What each kind of particle looks like and how it moves. Lengths in metres, times
// in seconds; [a, b] is a random range, sizes and colours run from birth to death.
//   count   particles per emit() when opts.count is not given
//   spread  spawn radius around the emit position (ring: on the circle, not inside it)
//   up/out  launch speed upward / sideways away from the centre
//   drag    how quickly the launch speed dies away (1/s)
//   wobble  sideways meander [metres, cycles per second]
//   fadeIn  share of the life spent appearing
//   twinkle size pulses per second; spin: sprite rotation in radians per second
//   add     1 = pure additive light, 0 = an ordinary soft puff; in between glows at
//           night and still shows against a bright daytime background
const KIND = {
  steam: {
    sprite: PUFF, add: 0, count: 2, life: [1.4, 2.0], size: [0.11, 0.3], colors: [0xffffff, 0xfff1e0],
    alpha: 0.5, fadeIn: 0.15, spread: 0.08, up: [0.3, 0.45], out: [0, 0.04], gravity: 0, drag: 0.6, wobble: [0.03, 0.45],
  },
  smoke: {
    sprite: PUFF, add: 0, count: 2, life: [1.6, 2.4], size: [0.14, 0.42], colors: [0x6d6166, 0x2b2529],
    alpha: 0.72, fadeIn: 0.12, spread: 0.09, up: [0.3, 0.45], out: [0, 0.06], gravity: 0, drag: 0.5, wobble: [0.05, 0.3], wind: 0.1,
  },
  sizzle: {
    sprite: SPARK, add: 0.7, count: 6, life: [0.3, 0.5], size: [0.068, 0.028], colors: [0xfff6c8, 0xffb43a],
    alpha: 1, fadeIn: 0, spread: 0.13, up: [0.7, 1.4], out: [0.05, 0.4], gravity: -3.5, drag: 0.8,
  },
  // hot oil thrown up when something lands in the wok
  splash: {
    sprite: SPARK, add: 0.55, count: 14, life: [0.32, 0.6], size: [0.085, 0.03], colors: [0xfff3c0, 0xff8a24],
    alpha: 1, fadeIn: 0, spread: 0.12, ring: true, up: [1.1, 2.1], out: [0.35, 0.95], gravity: -5.2, drag: 0.5,
  },
  poof: {
    sprite: PUFF, add: 0, count: 8, life: [0.36, 0.52], size: [0.1, 0.2], colors: [0xffffff, 0xffeed8],
    alpha: 0.9, fadeIn: 0.05, spread: 0.05, ring: true, up: [0.15, 0.3], out: [0.55, 0.8], gravity: 0, drag: 5,
  },
  sparkle: {
    sprite: STAR, add: 0.5, count: 9, life: [0.6, 1.0], size: [0.22, 0.1], colors: [0xfff3a8, 0xffb81f],
    alpha: 1, fadeIn: 0.1, spread: 0.07, up: [0.25, 1.0], out: [0.2, 0.8], gravity: -0.6, drag: 2.6, twinkle: 3, spin: 2.5,
  },
  ember: {
    sprite: SPARK, add: 0.6, count: 4, life: [0.8, 1.4], size: [0.066, 0.024], colors: [0xffe08a, 0xff4a14],
    alpha: 1, fadeIn: 0.05, spread: 0.3, ring: true, up: [0.5, 1.0], out: [-0.08, 0.12], gravity: 0.25, drag: 0.5, wobble: [0.05, 1.3],
  },
};
const KIND_NAMES = Object.keys(KIND), KINDS = Object.values(KIND);
for (const K of KINDS) { K.c0 = col(K.colors[0]); K.c1 = col(K.colors[1]); }

const VERT = /* glsl */`
uniform float uPxPerUnit; // half the drawing-buffer height: with the projection it turns metres into pixels
attribute vec4 aColor;    // rgb (working space), opacity
attribute vec4 aLook;     // diameter in metres, rotation, sprite cell, additive 0..1
varying vec4 vColor;
varying vec4 vLook;       // cos, sin, sprite cell, additive
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aLook.x * uPxPerUnit * projectionMatrix[1][1] / gl_Position.w;
  if (aLook.x <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // dead: park it outside the view
  vColor = aColor;
  vLook = vec4(cos(aLook.y), sin(aLook.y), aLook.z, aLook.w);
}`;

// Premultiplied output: alpha 0 with colour left in makes a fragment purely additive,
// so glowing sparks and ordinary puffs share one draw call.
const FRAG = /* glsl */`
uniform sampler2D uMap;
varying vec4 vColor;
varying vec4 vLook;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  p = vec2(vLook.x * p.x - vLook.y * p.y, vLook.y * p.x + vLook.x * p.y);
  if (dot(p, p) > 0.25) discard;
  float a = texture2D(uMap, vec2((vLook.z + p.x + 0.5) / ${SPRITES}.0, p.y + 0.5)).r * vColor.a;
  vec3 c = linearToOutputTexel(vec4(vColor.rgb, 1.0)).rgb;
  gl_FragColor = vec4(c * a, a * (1.0 - vLook.w));
}`;

// The stage's one particle system. Add `.object` to the scene ROOT (positions are
// world space), call update(dt) every frame and setViewport() on every resize.
// max = most particles alive at once; when the pool is full the oldest are reused.
// One draw call, whatever mix of kinds is in the air.
export function createParticles({ max = 260 } = {}) {
  const R = rng(4242);
  const rand = (range) => lerp(range[0], range[1], R());

  // simulation state, one slot per particle (life 0 = free slot)
  const kindOf = new Uint8Array(max);
  const age = new Float32Array(max), life = new Float32Array(max), scale = new Float32Array(max);
  const vel = new Float32Array(max * 3), seed = new Float32Array(max);
  // what the GPU sees
  const position = new Float32Array(max * 3), colour = new Float32Array(max * 4), look = new Float32Array(max * 4);

  const geo = new THREE.BufferGeometry();
  const attr = (array, size) => new THREE.BufferAttribute(array, size).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr(position, 3));
  geo.setAttribute('aColor', attr(colour, 4));
  geo.setAttribute('aLook', attr(look, 4));

  const mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: spriteStrip() }, uPxPerUnit: { value: 400 } },
    vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false, fog: false,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'particles';
  points.frustumCulled = false; // particles roam the whole stage
  points.renderOrder = 6; // after the glow halos
  points.userData.noOutline = true;

  let cursor = 0;
  const _c = new THREE.Color();

  function spawn(kindIndex, x, y, z, k, i, n) {
    const K = KINDS[kindIndex];
    // next free slot; when the pool is full, round-robin over the oldest
    let s = cursor;
    for (let tries = 0; tries < max && life[s] > 0; tries++) s = (s + 1) % max;
    cursor = (s + 1) % max;

    // ring kinds fan out evenly; the rest pick a random direction
    const a = K.ring ? ((i + R() * 0.6) / n) * TAU : R() * TAU;
    const ca = Math.cos(a), sa = Math.sin(a);
    const rad = K.spread * k * (K.ring ? 1 : Math.sqrt(R()));
    const out = rand(K.out) * k;
    kindOf[s] = kindIndex; age[s] = 0; life[s] = rand(K.life); scale[s] = k * lerp(0.8, 1.2, R()); seed[s] = R() * TAU;
    position[s * 3] = x + ca * rad; position[s * 3 + 1] = y; position[s * 3 + 2] = z + sa * rad;
    vel[s * 3] = ca * out; vel[s * 3 + 1] = rand(K.up) * k; vel[s * 3 + 2] = sa * out;
    look[s * 4] = 0; // drawn from the next update()
  }

  return {
    object: points,

    // kind: 'steam' | 'smoke' | 'sizzle' | 'splash' | 'poof' | 'sparkle' | 'ember'
    // pos: THREE.Vector3 or [x, y, z], world space. opts.count: how many (default per
    // kind). opts.scale: size of the whole effect (1 = sized for one wok or plate).
    emit(kind, pos, { count, scale: k = 1 } = {}) {
      const kindIndex = KIND_NAMES.indexOf(kind);
      // a typo in an effect name must not stop the game loop
      if (kindIndex < 0) { console.warn(`fx: unknown particle kind "${kind}"`); return; }
      const [x, y, z] = pos.isVector3 ? [pos.x, pos.y, pos.z] : pos;
      const n = count ?? KINDS[kindIndex].count;
      for (let i = 0; i < n; i++) spawn(kindIndex, x, y, z, k, i, n);
    },

    update(dt) {
      for (let s = 0; s < max; s++) {
        if (life[s] <= 0) continue;
        const K = KINDS[kindOf[s]], p = s * 3, q = s * 4;
        age[s] += dt;
        const u = age[s] / life[s];
        if (u >= 1) { life[s] = 0; look[q] = 0; continue; }

        const slow = Math.exp(-K.drag * dt);
        vel[p] *= slow; vel[p + 2] *= slow;
        vel[p + 1] = vel[p + 1] * slow + K.gravity * dt;
        position[p] += (vel[p] + (K.wind ?? 0) * u) * dt;
        position[p + 1] += vel[p + 1] * dt;
        position[p + 2] += vel[p + 2] * dt;
        if (K.wobble) {
          // velocity of a sine meander, so the path wanders without drifting away
          const w = K.wobble[1] * TAU;
          position[p] += Math.cos(age[s] * w + seed[s]) * K.wobble[0] * w * scale[s] * dt;
        }

        const grow = 1 - (1 - u) * (1 - u); // most of the size change happens early
        const alpha = K.alpha * (u < K.fadeIn ? u / K.fadeIn : 1 - smooth((u - K.fadeIn) / (1 - K.fadeIn)));
        _c.lerpColors(K.c0, K.c1, u);
        colour[q] = _c.r; colour[q + 1] = _c.g; colour[q + 2] = _c.b; colour[q + 3] = alpha;
        // twinkle by size, not opacity: a dim additive star only looks muddy
        const blink = K.twinkle ? 0.75 + 0.25 * Math.sin(age[s] * K.twinkle * TAU + seed[s]) : 1;
        look[q] = lerp(K.size[0], K.size[1], grow) * scale[s] * blink;
        look[q + 1] = K.spin ? seed[s] + age[s] * K.spin : 0;
        look[q + 2] = K.sprite;
        look[q + 3] = K.add;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aColor.needsUpdate = true;
      geo.attributes.aLook.needsUpdate = true;
    },

    // heightPx: CSS height of the canvas. dpr: the renderer's pixel ratio.
    setViewport(heightPx, dpr = 1) {
      mat.uniforms.uPxPerUnit.value = heightPx * dpr * 0.5;
    },
  };
}

/* -------------------------------------------------------------------- dev */

const _size = new THREE.Vector2();

// Viewer only: a wok on its burner with the flame at `level`, and the particles that
// go with that heat already `t` seconds into their lives. `kinds` overrides which
// particle kinds are shown.
export function _devFx(level = 1, t = 1.2, kinds = null) {
  const b = burner(), w = wok();
  w.position.y = b.userData.wokY;
  const rimY = b.userData.wokY + w.userData.rimY - b.userData.flameY;
  const flame = burnerFlame({ r: b.userData.flameR, rimY });
  flame.position.y = b.userData.flameY;
  flame.userData.setLevel(level, true);

  const fx = createParticles();
  // the viewer knows nothing about setViewport: read the size off the renderer
  fx.object.onBeforeRender = (renderer) => fx.setViewport(renderer.getDrawingBufferSize(_size).y, 1);

  const show = kinds ?? (level <= 0 ? [] : level < 0.7 ? ['steam'] : level <= 1 ? ['sizzle', 'steam'] : ['ember', 'sizzle']);
  const food = [0, b.userData.wokY + w.userData.foodY + 0.03, 0];
  const rim = [0, b.userData.wokY + w.userData.rimY, 0];
  const every = { steam: 0.3, smoke: 0.3, sizzle: 0.12, ember: 0.1, poof: 0.7, sparkle: 0.7 };
  const dt = 1 / 60;
  for (let i = 0; i * dt < t; i++) {
    for (const kind of show) {
      const n = Math.round(every[kind] / dt);
      if (i % n === 0) fx.emit(kind, kind === 'ember' ? rim : food, kind === 'ember' ? { scale: 1.25 } : undefined);
    }
    fx.update(dt);
  }

  const root = group([b, w, flame, fx.object], null, 'devFx');
  root.userData.update = (time, step) => { flame.userData.update(time, step); fx.update(step); };
  flame.userData.update(t, dt);
  return root;
}
