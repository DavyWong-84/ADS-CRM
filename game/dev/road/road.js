// Dev-only for now: the level page as a street that is walked along. The stall stands at the level to
// play now, what lies behind it is lit and busy, what lies ahead gets lost in the mist.
//
// The street is made of pieces, one per level: piece(i, 'done' | 'now' | 'ahead'). Only those that can
// be seen are there. When a level has been passed the stall rolls on by one piece (walk()).
import { THREE, C, rng, lerp, part, group, cyl, torus, mix, fontsReady } from '../../src/art/front/shape.js';
import { applyStyle } from '../../src/art/style.js';
import { pack } from '../../src/art/front/pack.js';
import { TEXT } from '../../src/art/front/front.js';
import { cart, cooking, ware, gas } from '../../src/art/front/cart.js';
import { signOnCart } from '../../src/art/front/hawker.js';
import { leaner } from '../../src/art/front/decor.js';
import { crowd } from '../../src/art/front/folk.js';
import { cookingLife, cat } from '../../src/art/front/life.js';
import { at } from '../../src/art/front/placing.js';
import { boss } from '../../src/art/looks.js';
import { spatula } from '../../src/art/cookware.js';
import { terrace } from '../town/houses.js';
import { bush, pot, bike, wire, pole } from '../town/things.js';
import { lantern } from '../../src/art/front/festive.js';

const PI = Math.PI;
export const D = 6.4, SWAY = 1.3;          // metres from stop to stop; how far the road swings
const X0 = -19.2, X1 = 19.2, LONG = 2 * D, LANE = 4.2, NEAR = 2 * D, FAR = 10 * D; // the ground reaches from NEAR before to FAR behind its middle
export const roadX = (z) => SWAY * Math.cos(PI * z / D);
const FOLK = ['student', 'auntie', 'office', 'uncle', 'kid', 'tourist', 'grandma', 'rider'];
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/** The same thing without its light: what is painted as shining gets the colour of the night. */
function unlit(o, k) {
  const night = new THREE.Color(0x3b3470), c = new THREE.Color(), out = [];
  o.traverse((m) => {
    if (m.isSprite || m.userData.halos) { out.push(m); return; }
    const col = m.geometry?.attributes?.color;
    if (m.material?.userData?.kitKind !== 'glow' || !col) return;
    for (let i = 0; i < col.count; i++) { c.setRGB(col.getX(i), col.getY(i), col.getZ(i)).lerp(night, 0.55).multiplyScalar(k * 2); col.setXYZ(i, c.r, c.g, c.b); }
  });
  for (const m of out) m.removeFromParent();
  return o;
}

/* --------------------------------------------------------------- ground */
function paving() {
  const K = 36, cv = document.createElement('canvas'); cv.width = (X1 - X0) * K; cv.height = LONG * K;
  const x = cv.getContext('2d'), R = rng(4), T = 0.64; x.scale(K, K); x.translate(-X0, LONG);         // z from -LONG to 0
  x.fillStyle = '#6f6480'; x.fillRect(X0, -LONG, X1 - X0, LONG);
  for (let i = 0; i < 70; i++) { x.globalAlpha = 0.1; x.fillStyle = R() > 0.5 ? '#97879e' : '#4c4268'; x.fillRect(X0 + Math.floor(R() * 60) * T, -LONG + Math.floor(R() * 20) * T, T, T); }
  x.globalAlpha = 0.16; x.fillStyle = '#40375c';
  for (let i = X0; i < X1; i += T) x.fillRect(i, -LONG, 0.04, LONG);
  for (let z = -LONG; z < 0; z += T) x.fillRect(X0, z, X1 - X0, 0.04);
  const line = (dx) => { x.beginPath(); for (let z = 1; z >= -LONG - 1; z -= 0.2) x[z === 1 ? 'moveTo' : 'lineTo'](roadX(z) + dx, z); };
  const stroke = (w, c, a = 1, dx = 0) => { x.globalAlpha = a; x.lineWidth = w; x.strokeStyle = c; line(dx); x.stroke(); x.globalAlpha = 1; };
  stroke(LANE + 0.9, '#4a4160', 0.5); stroke(LANE + 0.5, '#d9c6bd'); stroke(LANE + 0.26, '#a68f97'); stroke(LANE, '#5d5570'); stroke(LANE * 0.7, '#686080', 0.6);
  for (const s of [-1, 1]) stroke(0.09, '#e8b84a', 1, s * (LANE / 2 - 0.3));
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; t.flipY = false; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function groundMesh() {
  const L = 14, cv = document.createElement('canvas'); cv.width = (X1 - X0) * L; cv.height = (NEAR + FAR) * L;
  const c = cv.getContext('2d'), light = new THREE.CanvasTexture(cv); light.flipY = false; light.channel = 1; light.colorSpace = THREE.NoColorSpace;
  const g = new THREE.BufferGeometry(), v = (z) => z / LONG;
  g.setAttribute('position', new THREE.Float32BufferAttribute([X0, 0, -FAR, X1, 0, -FAR, X1, 0, NEAR, X0, 0, NEAR], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, v(-FAR), 1, v(-FAR), 1, v(NEAR), 0, v(NEAR)], 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.95, map: paving(), lightMap: light, lightMapIntensity: 5 })); m.receiveShadow = true;
  /** spots: [x, z, radius, colour, strength], z measured from the mesh */
  m.userData.light = (spots) => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.setTransform(L, 0, 0, L, -X0 * L, FAR * L); c.globalCompositeOperation = 'lighter';
    for (const [px, pz, r, color, k] of spots) { const q = c.createRadialGradient(px, pz, 0, px, pz, r), w = new THREE.Color(color).convertLinearToSRGB(); for (let i = 0; i <= 10; i++) { const t = i / 10; q.addColorStop(t, `rgba(${w.r * 255 | 0},${w.g * 255 | 0},${w.b * 255 | 0},${k * (1 - t * t) ** 2})`); } c.fillStyle = q; c.fillRect(px - r, pz - r, 2 * r, 2 * r); }
    light.needsUpdate = true;
  };
  return m;
}

/* --------------------------------------------------------------- pieces */
// A stop: a round plate in the road, gold where the shop has been, dull where it still has to go.
function plate(state) {
  const gold = state !== 'ahead', rim = gold ? 0xffc43a : 0x8379ab, face = gold ? 0xcf4530 : 0x5b5284, shine = gold ? 'gloss' : 'soft';
  return group([part(cyl(1.12, 1.18, 0.1, 40), rim, shine, { p: [0, 0.05, 0] }), part(cyl(0.96, 0.96, 0.04, 36), face, 'soft', { p: [0, 0.11, 0] }), part(torus(0.78, 0.025, 6, 36), rim, shine, { p: [0, 0.135, 0], r: [PI / 2, 0, 0] })]);
}
/** One level's piece of the street, its stop at the origin of z; x as in the street. */
function piece(i, state) {
  const g = group([], null, `piece-${i}-${state}`), x = roadX(-i * D), out = x > 0 ? 1 : -1, lit = state !== 'ahead', z = 0, m = (k, n) => ((k % n) + n) % n;
  g.add(at(plate(state), x, 0, z, 0, state === 'now' ? 1.9 : 1));
  for (const s of [-1, 1]) { const row = terrace(2, m(i * 2 + (s > 0 ? 3 : 0), 6), { seed: 5 + m(i, 50) * 3 + s }); g.add(at(lit ? row : unlit(row, 0.34), s * 6.4, 0, z - 0.3, -s * PI / 2 + s * 0.32)); }
  // the way to the next stop: steps of light, and lanterns over the road once it has been walked
  const done = state === 'done';
  for (let j = 1; j < 6; j++) { const zz = -(j / 6) * D; if (Math.abs(zz) > (state === 'now' ? 2.1 : 1.3) && Math.abs(zz) < D - 1.3) g.add(part(cyl(0.15, 0.15, 0.03, 18), done ? 0xffd97a : 0x9d92c6, done ? 'glow' : 'soft', { p: [roadX(-i * D + zz), 0.02, zz] })); }
  // strings of lanterns along both sides, from post to post
  const post = (k, side) => { const pz = -(k - i) * D - D / 2; return [roadX(-k * D - D / 2) + side * 3.45, 3.4, pz]; };
  for (const side of [-1, 1]) {
    const [px, py, pz] = post(i, side), w = wire(post(i - 1, side), [px, py, pz], 0.55, 4, () => lantern(0.92, 0.5));
    g.add(lit ? w : unlit(w, 0.17), pole(px, pz, 3.45, 0x5a4a66, 0.06));
  }
  g.add(at(pot(m(i, 9) + 1, m(i, 2) ? C.ceramicBlue : 0xd8583a, 1.3), -out * 3.6, 0, z - 1.2), at(bush(m(i, 9) + 2, 0.9, m(i, 2) ? 0xff7aa0 : 0xffd24a), out * 4.4, 0, z - 2.4, 0.4));
  if (m(i, 3) === 1) g.add(at(bike([0x2f6fd6, 0xffc832, 0xe23b2e][m(i, 9) / 3 | 0]), out * 4.3, 0, z + 1.5, out > 0 ? 2.6 : 0.5, 1.15));
  // people: at the stops behind they sit and eat, at those ahead somebody is hungry
  if (done) {
    const tx = -out * 1.75, tz = z - 0.5;
    g.add(at(leaner('hawker-6', 1), tx, 0, tz), crowd([{ type: FOLK[m(i + 4, 8)], seed: 3 + m(i, 5), x: tx - 0.8, z: tz + 0.2, seat: 0.44, ry: 0.7 }, { type: FOLK[m(i + 7, 8)], seed: 9, x: tx + 0.8, z: tz + 0.14, seat: 0.44, ry: -0.7 }]));
  } else if (state === 'ahead') g.add(crowd([{ type: FOLK[m(i + 1, 8)], seed: 5 + m(i, 5), x: x + out * 1.45, z: z + 0.25, ry: out * -0.45, mood: 'happy', wave: true }, ...(m(i, 2) ? [{ type: FOLK[m(i + 6, 8)], seed: 8, x: x + out * -1.5, z: z - 0.1, ry: out * 0.5, mood: 'neutral' }] : [])]));
  const flat = pack(g, { still: true }); flat.traverse((q) => { if (q.isMesh && q.material.userData.kitKind) { const l = q.material.userData.kitKind === 'glow'; q.castShadow = !l; q.receiveShadow = !l; } });
  flat.position.z = -i * D; return flat;
}

/* ---------------------------------------------------------------- stall */
/** The 头家 at the wok: both arms forward, the one with the spatula goes round. */
function cook(man) {
  const u = man.userData, A = man.getObjectByName('armA'), B = man.getObjectByName('armB'), idle = u.update, tool = spatula(), hand = group([tool]);
  tool.position.set(-0.42, 0, 0); hand.position.set(0, -0.3, 0.02); hand.rotation.set(0.5, 1.9, -0.2); hand.scale.setScalar(1.5);
  for (const o of [...A.children]) if (o.isGroup) o.visible = false;      // whatever is held otherwise
  A.add(hand);
  const g = group([man], null, 'cook');
  g.userData.update = (t, dt, walking) => { u.walk = walking; idle(t % 3, dt); const k = t * 5; if (walking) { A.rotation.set(-1.3, 0, -0.1); B.rotation.set(-1.3, 0, 0.1); } else { A.rotation.set(-1.15 + 0.16 * Math.sin(k), 0, -0.25 + 0.2 * Math.cos(k)); B.rotation.set(-0.95 + 0.1 * Math.sin(k + 1.5), 0, 0.3); } hand.visible = !walking; };
  return g;
}
const LIGHTS = [[0xffb878, 26, 8, 0.3, 2.3, 1.7], [0xff7a2e, 7, 3.4, 0.8, 1.4, 0.6], [0xffb070, 10, 5, 2.2, 2.6, 1.8]];
function stall({ who, outfit, sign, lights, goods }) {
  const g = group([], null, 'stall'), body = cart(), A = body.userData.anchors, still = group([body, at(gas(), -1.0, 0, -0.95, 0, 1.1), at(ware(goods), 0, 0, 0)]);
  if (sign !== null) still.add(signOnCart(sign, A));
  if (lights !== null) still.add(group([leaner('hawker-9', lights)], { p: [0, A.lights[1], A.lights[2]] }));
  const flat = pack(still, { still: true }); flat.traverse((q) => { if (q.isMesh && q.material.userData.kitKind) { const l = q.material.userData.kitKind === 'glow'; q.castShadow = !l; q.receiveShadow = !l; } });
  const man = cook(boss(outfit, who)), pet = cat(), alive = cookingLife(cooking(), 0, 0, 0), guests = crowd([{ type: 'uncle', seed: 3, x: -0.5, z: 1.25, ry: 2.3 }, { type: 'student', seed: 6, x: -1.3, z: 1.45, ry: 2.0 }]);
  pet.scale.setScalar(1.2); g.add(flat, man, pet, guests, ...alive.map(([o]) => o));
  for (const [c, p, r, x, y, z] of LIGHTS) { const l = new THREE.PointLight(c, p, r, 1.5); l.position.set(x, y, z); g.add(l); }
  g.userData.update = (t, k = 0) => { // k: 0 it stands and cooks, 1 it is being pushed
    const w = smooth(k), roll = k > 0.02;
    man.position.set(lerp(1.7, -0.2, w), 0, lerp(0.2, 1.55, w)); man.rotation.y = lerp(-0.62, PI, w); man.userData.update(t, 1 / 60, roll);
    pet.position.set(lerp(2.7, 1.5, w), roll ? 0.07 * Math.abs(Math.sin(t * 11)) : 0, 1.35); pet.rotation.y = lerp(-0.4, PI, w); pet.userData.update(t);
    guests.visible = !roll; for (const [o, f] of alive) { f(o, t); o.visible = !roll; }
  };
  return g;
}

/* ----------------------------------------------------------------- road */
export async function road(canvas, { now = 5, who = 'mei', outfit = 'singlet', sign = 2, lights = 1, goods = 3, before = 3, ahead = 6 } = {}) {
  await fontsReady(TEXT);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  const scene = new THREE.Scene(), style = applyStyle({ scene, renderer }, 'night', { bounds: 15, center: [0, 0, 0], shadowSize: 4096 }), { key, fill, hemi } = style, air = 0x4b3f86;
  scene.background = new THREE.Color(air); scene.fog = new THREE.Fog(air, 24, 52); scene.environmentIntensity = 0.62;
  hemi.color.set(0x9a93ff); hemi.groundColor.set(0x6a4658); hemi.intensity = 0.75;
  key.color.set(0xffc9a4); key.intensity = 1.0; key.shadow.camera.far = 60; key.shadow.camera.updateProjectionMatrix(); fill.color.set(0x8f8cff); fill.intensity = 0.75;

  const base = Math.floor(now / 2) * 2, street = group([], { p: [0, 0, base * D] }), floor = groundMesh(), pieces = new Map(); // `street` keeps the numbers small: level `base` is at 0
  scene.add(floor, street);
  const spots = (n, k = 1) => { const list = []; for (let i = n - 5; i <= n + 3; i++) { if (i < 0) continue; const z = -(i - base) * D, x = roadX(z); if (i < n) list.push([x, z, 5.2, 0xffa850, 0.62]); else if (i === n) list.push([x, z + 0.6, 7, 0xffa24a, 0.95 * k], [x + 0.4, z + 1.2, 3.2, 0xffc070, 0.6 * k]); else list.push([x, z, 3.2, 0x7f86ff, 0.2 / (i - n)]); } floor.userData.light(list); };
  const show = (i, state) => { const id = i + state; for (const [k, p] of pieces) if (p.userData.i === i && k !== id) p.visible = false; if (!pieces.has(id)) { const p = piece(i, state); p.userData.i = i; pieces.set(id, p); street.add(p); } pieces.get(id).visible = true; };
  const shop = stall({ who, outfit, sign, lights, goods }); scene.add(shop);
  const glows = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffa858, 0, 9, 1.5); scene.add(l); return l; });
  for (let i = Math.max(0, now - before); i <= now + ahead; i++) { show(i, i < now ? 'done' : i === now ? 'now' : 'ahead'); await new Promise((r) => setTimeout(r)); }

  // mist over the road ahead
  const veil = new THREE.CanvasTexture((() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return cv; })());
  const R = rng(3), mist = group([]); scene.add(mist);
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: veil, color: mix(0x8f80d8, 0xc79ad0, R()), opacity: lerp(0.08, 0.42, i / 25), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    s.position.set(lerp(-9, 9, R()), lerp(0.3, 3.6, R()), -lerp(2.9, 6.2, i / 25) * D); s.scale.set(lerp(7, 12, R()), lerp(3, 5.5, R()), 1); s.renderOrder = 6; mist.add(s);
  }

  const camera = new THREE.PerspectiveCamera(38, 1, 1, 140), spot = (n) => { const z = -(n - base) * D; return [roadX(z), z]; };
  let view = { w: 1, h: 1, pitch: 31, down: 0.03, wide: 6.9, fov: 38 }, place = now;
  /** Where the stall is: a level's number, or anything in between while it rolls (k: how much it is being pushed). */
  function stand(n, k = 0, t = 1.3) {
    place = n; const [x, z] = spot(n); shop.position.set(x - 0.45, 0, z - 0.3); shop.rotation.y = 0; shop.userData.update(t, k);
    const { w, h, pitch, down, wide, fov } = view, half = Math.tan(fov * PI / 360), p = pitch * PI / 180, across = Math.max(wide, wide * Math.min(1.35, (w / h) / 0.46)); // wider windows show more of the street
    camera.fov = fov; camera.aspect = w / h;
    const dist = across / 2 / (half * camera.aspect), dir = p + Math.atan(down * 2 * half);
    camera.position.set(x * 0.55, 0.9 + Math.sin(dir) * dist, z + Math.cos(dir) * dist); camera.rotation.set(-p, 0, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    scene.fog.near = dist + 5; scene.fog.far = dist + 32; mist.position.z = z;
    key.position.set(-9, 17, z + 9); key.target.position.set(0, 0, z - 4); key.target.updateMatrixWorld();
    glows.forEach((l, i) => { const s = Math.round(n) - 1 - (i >> 1), [gx, gz] = spot(s); l.intensity = s < 0 ? 0 : i % 2 ? 9 : 14; l.position.set(i % 2 ? gx : roadX(gz - D / 2), i % 2 ? 2.6 : 3.4, i % 2 ? gz + 0.8 : gz - D / 2); });
  }
  const v = new THREE.Vector3(), render = () => renderer.render(scene, camera);
  spots(now);
  return {
    frame(w, h, more = {}) { view = { ...view, ...more, w, h }; renderer.setPixelRatio(more.ratio || 2); renderer.setSize(w, h, false); stand(place); },
    stand, render, show, spots, spot,
    on(x, y, z) { v.set(x, y, z).project(camera); return [(v.x + 1) / 2 * view.w, (1 - v.y) / 2 * view.h, v.z < 1 ? 1 : -1]; },
  };
}
