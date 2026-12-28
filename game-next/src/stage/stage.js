// The 3D stage: builds the stall for a level and shows a running sim on it.
//
// It owns the renderer, camera, lights and every 3D object of the counter; the shop as it is
// seen from the street, behind the menus, is shopfront.js on the same renderer. It never changes game
// state: main.js feeds it the sim's state every frame (frame) and the sim's events
// (onEvent), and asks it what was tapped (pick) and where things are on screen
// (anchor, used by the DOM overlay).
import THREE from '../three.js';
import { D } from '../art/dims.js';
import { setOut } from '../game/layouts.js';
import { C, part, rbox, torus, group, bake, clamp, lerp } from '../art/kit.js';
import { applyStyle, finishForStyle, setOutlineView } from '../art/style.js';
import { tray } from '../art/cookware.js';
import * as Foods from '../art/foods.js';
import { holdRack } from '../art/stall.js';
import { customer as makeCustomer } from '../art/people.js';
import { createParticles } from '../art/fx.js';
import { fitView, applyView } from './camera.js';
import { createTweens, ease } from './tween.js';
import { createRig } from './rigs.js';
import { setFor } from './sets.js';
import { createShopfront } from './shopfront.js';
import { inChinese } from '../lang/lang.js';
import { BRIGHT } from '../upcoming.js';

const FOV = 36;
// Camera set-ups. `points` must stay inside the safe area of the screen.
const VIEWS = {
  // the cook's view: the whole counter plus the customers; order slips go above their heads
  play: {
    pitch: 48, bias: 1,
    points: [[-1.34, D.counterY, 1.88], [1.34, D.counterY, 1.88], [-1.22, 1.78, D.customerZ], [1.22, 1.78, D.customerZ]],
  },
  // a lower, friendlier angle for the title screen and menus
  title: {
    pitch: 24, bias: 0.55,
    points: [[-1.5, 0.5, 1.95], [1.5, 0.5, 1.95], [-1.55, 3.0, D.counterZ0], [1.55, 3.0, D.counterZ0], [0, 3.16, D.counterZ0 - 1.24]],
  },
  // closer, for the wide and low window of the shop page
  shop: {
    pitch: 27, bias: 0.5,
    points: [[-1.5, 0.8, 1.95], [1.5, 0.8, 1.95], [-1.5, 2.7, D.counterZ0], [1.5, 2.7, D.counterZ0]],
  },
};
// px per world unit at the wok row on a 390 px wide phone: the UI's scale hint is 1 there
const BASE_PX_PER_UNIT = 137;

const spread = (n, pitch) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * pitch);
// Where customers stand. Two of them take the outer places: the lamps hang between the
// three places, and a pair standing closer together would have them in their hair.
const customerXs = (n) => (n >= 3 ? D.customerX : n === 2 ? [D.customerX[0], D.customerX[2]] : spread(n, 1.0));
const flagsOf = (dish) => Object.fromEntries((dish.mods || []).map((m) => [m, true]));
// how much bigger a wok is when it has the row for itself, or shares it with one or two more stoves
const WOK_SIZE = [1.42, 1.24, 1.06];
const HIDDEN = Object.freeze({ x: -9999, y: -9999, s: 1, visible: false });

// Free everything a removed object owned. Shared kit materials are left alone.
function disposeTree(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const m = o.material;
    if (m && !Array.isArray(m) && !(m.userData && m.userData.kitKind) && !(o.userData && o.userData.isOutline)) {
      if (m.map) m.map.dispose(); // a shared texture simply re-uploads the next time it is used
      m.dispose();
    }
  });
}

// Lid for ingredient trays that are not used in the current level.
function trayLid(trayW, trayD) {
  const w = trayW - 0.03, d = trayD - 0.03;
  return group([
    part(rbox(w, 0.014, d, 0.006, 1), BRIGHT ? 0x7d4c2b : C.steel, BRIGHT ? 'soft' : 'metal', { p: [0, D.trayH + 0.006, 0] }),
    part(torus(0.045, 0.008, 6, 12, Math.PI), BRIGHT ? 0x5a351c : C.steelDark, BRIGHT ? 'soft' : 'metal', { p: [0, D.trayH + 0.012, 0] }),
  ]);
}

export function createStage({ canvas, styleName = 'night' }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 70);
  const tweens = createTweens();
  const particles = createParticles({ max: 256 });
  scene.add(particles.object);

  const quality = { dpr: Math.min(window.devicePixelRatio || 1, 2), shadows: true };
  const front = createShopfront({ renderer });   // the shop seen from the street (menus)
  let atFront = false;                           // what the canvas shows: the front or the counter
  let style = null;
  let view = { name: 'play', w: 1, h: 1, safe: {}, pxCounter: BASE_PX_PER_UNIT, pxCustomer: 110 };
  let camTween = null;
  let time = 0;
  let feverK = 0;
  let set = null; // scenery that stays the same for every level of a stage: { id, group, updaters }
  let b = null; // everything built for the current level (see load)
  let seedCounter = 1;

  /* ------------------------------------------------------------ building */

  // Switching style throws away everything built so far (materials differ): call load() again after.
  function setStyle(name) {
    unload();
    if (set) { scene.remove(set.group); disposeTree(set.group); set = null; }
    if (style) style.dispose();
    const small = Math.min(view.w, view.h) < 520;
    style = applyStyle({ scene, renderer }, name, {
      bounds: 4.4, center: [0, 0, -0.7], shadows: quality.shadows, shadowSize: small ? 1024 : 2048,
    });
    styleName = name;
  }

  function unload() {
    tweens.clear();
    camTween = null;
    if (!b) return;
    scene.remove(b.world);
    disposeTree(b.world);
    for (const proto of b.dishProtos.values()) disposeTree(proto);
    b = null;
  }

  // Backdrop, counter and roof: built once per venue.
  function ensureSet(stageId, stageDef) {
    const id = stageId + '|' + styleName;
    if (set && set.id === id) return;
    if (set) { scene.remove(set.group); disposeTree(set.group); }
    const def = setFor(stageId, stageDef);
    const g = new THREE.Group(), updaters = [];
    const add = (o, x = 0, y = 0, z = 0) => {
      o.position.set(x, y, z);
      g.add(o);
      if (o.userData.update) updaters.push(o.userData.update);
    };
    add(def.backdrop(styleName));
    add(def.counter());
    add(def.frame(stageDef.sign || stageDef.name));
    def.fixtures(add);
    finishForStyle(g, style);
    scene.add(g);
    set = { id, group: g, updaters, def };
  }

  // Build the stall for one level. loadout decides how many stations and warming places exist.
  // makeWok builds the wok the player has chosen (without it the iron one);
  // greets: a tap on a customer counts too; upgrades = { owned, fresh, dress }: the bought upgrades
  // of this venue shown as things, `fresh` = ids bought since the player last saw the shop.
  // trayOrder: the ingredients in the order the player put them on the counter;
  // layout: how the counter is set out (game/layouts.js).
  function load({ stageId, stageDef, level, loadout, data, style: wanted, makeWok, greets = false, upgrades = null, trayOrder = stageDef.trays, layout = 'rows' }) {
    unload();
    const own = wanted || stageDef.style || 'night', want = BRIGHT && own === 'night' && !wanted ? 'sunset' : own;
    if (!style || style.name !== want) setStyle(want);
    ensureSet(stageId, stageDef);
    const world = new THREE.Group();
    b = {
      world, stageId, stageDef, level, loadout, data, greets, makeWok, upgrades, venue: stageDef.set || stageId,
      counter: null, layout: null, trays: new Map(), slots: [], slotById: new Map(), holds: [],
      actors: new Map(), atPos: [], posX: customerXs(level ? level.maxWaiting : 3),
      updaters: [], dishProtos: new Map(), hint: null, hintRing: null, ambient: [],
    };
    scene.add(world);
    setCounter(layout, trayOrder);
    refit(true);
  }

  // Everything on the counter, set out in one of the layouts. Also while a level stands still: its
  // customers and the dishes on the shelf stay, what lies on the stoves comes back with the next frame.
  function setCounter(layoutId, trayOrder) {
    const { stageId, stageDef, level, loadout, data, makeWok } = b, first = !b.counter;
    if (!first) { setHint(null); b.world.remove(b.counter); disposeTree(b.counter); }
    const counter = b.counter = new THREE.Group();
    b.updaters = []; b.trays = new Map(); b.slots = []; b.slotById = new Map();
    const add = (o, x = 0, y = 0, z = 0, ry = 0) => {
      if (!o) return null;
      o.position.set(x, y, z);
      if (ry) o.rotation.y = ry;
      counter.add(o);
      if (o.userData.update) b.updaters.push(o.userData.update);
      return o;
    };

    // cooking stations, left to right in the order the stage lists them (the rules use the same order and ids)
    const stations = [];
    for (const station of stageDef.stations) {
      const count = clamp((loadout.slots && loadout.slots[station.type]) ?? station.base, 0, station.max);
      for (let i = 0; i < count; i++) stations.push({ type: station.type, id: station.type + i });
    }
    const out = b.layout = setOut(layoutId, stageDef.trayCols || 5, stations.map((st) => st.type));

    // ingredient trays: unused ones stay covered
    const used = new Set();
    for (const rid of (level ? level.recipes : stageDef.recipes)) {
      const r = data.RECIPES[rid];
      r.steps.forEach((s) => used.add(s));
      for (const [mid, mod] of Object.entries(r.mods || {})) {
        if (mod.add && (!level || level.mods.includes(rid + '.' + mid))) used.add(mod.add);
      }
    }
    const statics = new THREE.Group();
    trayOrder.forEach((id, home) => {
      const [x, z] = out.trays[home], steel = tray({ w: out.w, d: out.d }), { foodY, innerW, innerD } = steel.userData;
      steel.position.set(x, D.counterY, z);
      statics.add(steel);
      const active = used.has(id), y = D.counterY + (active ? foodY : 0);
      const obj = add(active ? Foods.pile(id, { w: innerW, d: innerD }) : bake(trayLid(out.w, out.d)), x, y, z);
      // home = number of its place on the counter; obj = the food or the lid; lift = how far it is held up
      b.trays.set(id, { id, home, x, y, z, lift: 0, obj, pile: active ? obj : null, active, moving: null });
    });

    stations.forEach(({ type, id }, i) => {
      const size = BRIGHT && type === 'wok' && layoutId === 'rows' ? WOK_SIZE[stations.length - 1] ?? 1 : 1;
      const rig = createRig(type, { x: out.stations[i][0], z: out.stations[i][1], add, statics, makeWok, size });
      const slot = { id, type, rig, nodeX: rig.node.position.x, food: null, key: '', flying: 0, last: 'empty', puff: 0, level: 0.35 };
      b.slots.push(slot);
      b.slotById.set(id, slot);
    });

    // warming shelf (保温架) along the pass
    const hn = clamp(loadout.holds || 0, 0, 3);
    const rack = hn > 0 ? add(holdRack(hn, out.shelf), 0, D.counterY, D.passZ) : null;
    b.holds = (rack ? rack.userData.slots : []).map((x, i) => ({ x, y: D.counterY + rack.userData.plateY, obj: b.holds[i]?.obj ?? null }));
    for (const h of b.holds) if (h.obj) h.obj.position.x = h.x;

    counter.add(bake(statics));
    // props fill whatever part of the counter the level leaves empty
    set.def.dress(add, { stations: out.props ? stations.length : 4, holds: out.spare ? 3 : hn, menu: menuLines() });
    if (b.upgrades) {
      const { owned, fresh, dress } = b.upgrades;
      const things = dress(stageId, owned, { add, holds: hn, lane: out.lane, spare: out.spare, play: !!level, stations: b.slots.map(({ type, rig }) => ({ type, x: rig.x, z: rig.z, rig })) });
      if (first) fresh.forEach((id, i) => (things[id] ?? []).forEach((obj) => dropIn(obj, 0.35 + i * 0.25)));
    }
    finishForStyle(counter, style);
    b.world.add(counter);
  }

  // Something new in the shop: it lands with a bounce and a few sparks.
  function dropIn(obj, delay) {
    const y = obj.position.y, size = obj.scale.x;
    obj.visible = false;
    tweens.add({
      dur: 0.55, delay, easing: ease.linear,
      update: (e, k) => {
        obj.visible = true;
        const fall = k < 0.6 ? 1 - (k / 0.6) ** 2 : Math.sin(((k - 0.6) / 0.4) * Math.PI) * 0.12;
        obj.position.y = y + fall * 0.7;
        obj.scale.setScalar(size * (k < 0.6 ? 1 : 1 + Math.sin(((k - 0.6) / 0.4) * Math.PI) * 0.08));
      },
      done: () => {
        obj.position.y = y;
        obj.scale.setScalar(size);
        particles.emit('sparkle', new THREE.Vector3().setFromMatrixPosition(obj.matrixWorld), { count: 14 });
      },
    });
  }

  function menuLines() {
    const ids = b.level ? b.level.recipes : b.stageDef.recipes;
    return ids.slice(0, 4).map((id) => `${inChinese(b.data.RECIPES[id], 'name')} RM${b.data.RECIPES[id].price}`);
  }

  /* ------------------------------------------------------- camera & size */

  // on-screen size of one world unit at a point, seen by `cam`
  function pxPerUnit(cam, x, y, z) {
    const a = new THREE.Vector3(x - 0.5, y, z).project(cam), c = new THREE.Vector3(x + 0.5, y, z).project(cam);
    return Math.abs(c.x - a.x) * 0.5 * view.w;
  }

  // Work out where the camera has to be for the current view and screen.
  function solveView(name) {
    const def = VIEWS[name], s = view.safe;
    const cam = new THREE.PerspectiveCamera(FOV, view.w / view.h, 1, 70);
    let top = (s.top || 0) + (name === 'play' ? (s.hud || 0) + (s.slip || 0) : (s.titleTop || 0));
    const bottom = (s.bottom || 0) + (name === 'play' ? 12 : (s.titleBottom || 0));
    let fit = null;
    // the order slips scale with the picture, so their room depends on the fit: iterate
    for (let i = 0; i < 3; i++) {
      fit = fitView({ points: def.points, width: view.w, height: view.h, fov: FOV, pitch: def.pitch, safe: { left: s.left || 0, right: s.right || 0, top, bottom } })
        || fitView({ points: def.points, width: view.w, height: view.h, fov: FOV, pitch: def.pitch });
      if (!fit) { cam.position.set(0, 9.4, 5.8); cam.rotation.set(-def.pitch * Math.PI / 180, 0, 0); break; }
      applyView(cam, fit, { fov: FOV, pitch: def.pitch, bias: def.bias });
      if (name !== 'play') break;
      const a = new THREE.Vector3(-0.5, D.counterY, D.wokZ).project(cam), c = new THREE.Vector3(0.5, D.counterY, D.wokZ).project(cam);
      const scale = clamp((Math.abs(c.x - a.x) * 0.5 * view.w) / BASE_PX_PER_UNIT, 0.7, 1.7);
      top = (s.top || 0) + (s.hud || 0) + (s.slip || 0) * scale;
    }
    cam.updateMatrixWorld(true);
    return { position: cam.position.clone(), quaternion: cam.quaternion.clone(), cam };
  }

  function refit(immediate) {
    camera.aspect = view.w / view.h;
    camera.fov = FOV;
    camera.updateProjectionMatrix();
    const target = solveView(view.name);
    tweens.cancel(camTween);
    camTween = null;
    if (immediate) {
      camera.position.copy(target.position);
      camera.quaternion.copy(target.quaternion);
    } else {
      const p0 = camera.position.clone(), q0 = camera.quaternion.clone();
      camTween = tweens.add({
        dur: 1.0, easing: ease.inOut,
        update: (e) => { camera.position.lerpVectors(p0, target.position, e); camera.quaternion.slerpQuaternions(q0, target.quaternion, e); },
      });
    }
    camera.updateMatrixWorld(true);
    // The overlay's sizes belong to the pose the camera is heading for: measured at the
    // pose it is leaving, the HUD would come out smaller on the way in from a menu.
    view.pxCounter = pxPerUnit(target.cam, 0, D.counterY, D.wokZ);
    view.pxCustomer = pxPerUnit(target.cam, 0, 1.3, D.customerZ);
  }

  // size in CSS px; safe = { top, bottom, left, right, hud, slip, titleTop, titleBottom } in CSS px
  function resize(w, h, safe) {
    view.w = Math.max(1, w); view.h = Math.max(1, h);
    if (safe) view.safe = safe;
    renderer.setSize(view.w, view.h, false);
    setOutlineView(renderer);
    sharpen();
    if (!style) setStyle(styleName);
    refit(true);
  }

  // The canvas shows the shop from the street (menus) or its counter (cooking). The two weigh
  // differently on a phone, so each has a sharpness of its own.
  function showFront(on) {
    if (on === atFront) return;
    atFront = on;
    sharpen();
  }
  let frontDpr = Infinity;
  function sharpen() {
    const dpr = atFront ? Math.min(quality.dpr, frontDpr) : quality.dpr;
    if (renderer.getPixelRatio() !== dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(view.w, view.h, false);
      setOutlineView(renderer);
    }
    particles.setViewport(view.h, quality.dpr);
    front.resize(view.w, view.h, dpr);
  }
  function setFrontDpr(dpr) {
    frontDpr = dpr;
    if (atFront) { sharpen(); render(); }     // a canvas that changes its size loses its picture
  }

  function setView(name, { immediate = false } = {}) {
    if (!VIEWS[name]) return;
    const changed = view.name !== name;
    view.name = name;
    if (changed || immediate) refit(immediate);
  }

  function setQuality({ dpr, shadows }) {
    if (dpr != null) quality.dpr = dpr;
    if (shadows != null && shadows !== quality.shadows) {
      quality.shadows = shadows;
      renderer.shadowMap.enabled = shadows;
      if (style) style.key.castShadow = shadows;
      scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
      front.setShadows(shadows);
    }
    sharpen();
    if (b || atFront) render();       // a canvas that changes its size loses its picture
  }

  /* --------------------------------------------------------------- food */

  function dishObject(dish) {
    let proto = b.dishProtos.get(dish.key);
    if (!proto) {
      proto = Foods.dish(dish.recipe, flagsOf(dish), 7);
      finishForStyle(proto, style);
      b.dishProtos.set(dish.key, proto);
    }
    return proto.clone(true);
  }

  // Whose way of cooking this is: in the food court dishes of several venues are made on one stove.
  function venueOf(type, contents) {
    const { level, data, venue } = b;
    if (!level || !level.court) return venue;
    const makes = (id) => { const { station, steps, mods } = data.RECIPES[id]; return station === type && contents.every((one) => steps.includes(one) || Object.values(mods || {}).some(({ add }) => add === one)); };
    const recipe = level.recipes.find(makes);
    return Object.keys(data.STAGES).find((id) => data.STAGES[id].recipes.includes(recipe)) || venue;
  }

  // Show `contents` in a station. cooked 0..1, burnt = ruined.
  function showFood(slot, contents, cooked, burnt) {
    const key = contents.join(',') + '|' + cooked.toFixed(2) + '|' + (burnt ? 1 : 0);
    if (key === slot.key) return;
    slot.key = key;
    const holder = slot.rig.foodHolder;
    if (slot.food) { holder.remove(slot.food); disposeTree(slot.food); slot.food = null; }
    if (!contents.length) return;
    try {
      slot.food = Foods.stationFood(venueOf(slot.type, contents), slot.type, contents, { ...slot.rig.foodOpts, cooked, burnt, seed: 3 + slot.id.length + contents.length });
    } catch (e) {
      // a combination the food artists did not draw must not stop the game: the station just looks empty
      console.warn('[stage] ' + e.message);
      return;
    }
    finishForStyle(slot.food, style);
    holder.add(slot.food);
  }

  // a point above a station: dy = 0 is where its steam rises
  const above = (slot, dy = 0) => new THREE.Vector3(slot.rig.x, slot.rig.topY + dy, slot.rig.z);

  // swell: how much bigger it is halfway, when it is nearest to the player. trail: steam left behind on the way.
  function arcMove(obj, from, to, { dur = 0.32, arc = 0.4, spin = 0, scale0 = 1, scale1 = 1, swell = 0, trail = false, done }) {
    let puffs = 0;
    obj.position.copy(from);
    return tweens.add({
      dur, easing: ease.inOut,
      update: (e, k) => {
        obj.position.lerpVectors(from, to, e);
        obj.position.y += Math.sin(k * Math.PI) * arc;
        if (spin) obj.rotation.y = spin * e;
        obj.scale.setScalar(lerp(scale0, scale1, e) + Math.sin(k * Math.PI) * swell);
        if (trail && k > puffs * 0.24 && k < 0.95) { puffs++; particles.emit('steam', obj.position, { count: 1, scale: 0.8 }); }
      },
      done,
    });
  }

  function squash(obj, amount = 0.25, dur = 0.22) {
    if (!obj) return;
    tweens.add({ dur, easing: ease.bump, update: (e) => { obj.scale.set(1 + e * amount * 0.4, 1 - e * amount, 1 + e * amount * 0.4); }, done: () => obj.scale.set(1, 1, 1) });
  }

  function shake(obj, baseX, amount = 0.03, dur = 0.28) {
    if (!obj) return;
    tweens.add({ dur, easing: ease.linear, update: (e) => { obj.position.x = baseX + Math.sin(e * Math.PI * 5) * amount * (1 - e); }, done: () => { obj.position.x = baseX; } });
  }

  /* ---------------------------------------------------------- customers */

  const HANDS = [[0, 0.82, 0.36], [-0.2, 0.82, 0.34], [0.2, 0.82, 0.34]];
  const HAND_MIN_Y = 0.72;

  function spawnCustomer(c, { ambient = false, make = null } = {}) {
    const obj = make ? make() : makeCustomer(c.type, c.regular ? c.regular.seed : c.uid * 7 + 3);   // a regular is the same person every time
    finishForStyle(obj, style);
    const x = b.posX[c.pos] != null ? b.posX[c.pos] : 0;
    const side = x < -0.1 ? -1 : x > 0.1 ? 1 : (c.uid % 2 ? 1 : -1);
    const actor = {
      uid: c.uid, pos: c.pos, obj, x, side, items: c.items ? c.items.length : 1, plates: [],
      mood: '', height: obj.userData.height || D.customerH, greet: 1.6, leaving: false,
    };
    b.world.add(obj);
    b.actors.set(c.uid, actor);
    b.atPos[c.pos] = actor;
    const to = new THREE.Vector3(x, 0, D.customerZ);
    if (ambient) {
      obj.position.copy(to);
      setMood(actor, 'happy');
      return actor;
    }
    const from = new THREE.Vector3(x + side * 0.7, 0, D.customerZ - 1.5);
    obj.position.copy(from);
    obj.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    obj.userData.walk = true;
    setMood(actor, 'happy');
    const ry0 = obj.rotation.y;
    tweens.add({
      dur: 0.74, easing: ease.out,
      update: (e, k) => {
        obj.position.lerpVectors(from, to, e);
        obj.rotation.y = lerp(ry0, 0, clamp((k - 0.5) * 2));
        obj.scale.setScalar(lerp(0.72, 1, clamp(k * 3)));
      },
      done: () => { obj.userData.walk = false; if (obj.userData.wave) obj.userData.wave(); },
    });
    return actor;
  }

  function setMood(actor, mood) {
    if (actor.mood === mood) return;
    actor.mood = mood;
    if (actor.obj.userData.setMood) actor.obj.userData.setMood(mood);
  }

  function leave(actor, happy) {
    if (actor.leaving) return;
    actor.leaving = true;
    if (b.atPos[actor.pos] === actor) b.atPos[actor.pos] = null;
    const obj = actor.obj;
    setMood(actor, happy ? 'happy' : 'angry');
    const from = obj.position.clone();
    const to = new THREE.Vector3(actor.x + actor.side * 1.5, 0, D.customerZ - 1.7);
    const ry1 = Math.atan2(to.x - from.x, to.z - from.z);
    const wait = happy ? 0.22 : 0.12; // a beat to cheer (or fume) before walking off
    tweens.add({
      dur: 1.0 - wait, delay: wait, easing: ease.in,
      update: (e, k) => {
        obj.userData.walk = true;
        obj.position.lerpVectors(from, to, e);
        obj.rotation.y = lerp(0, ry1, clamp(k * 3));
        obj.scale.setScalar(lerp(1, 0.6, clamp((k - 0.6) / 0.4)));
      },
      done: () => removeActor(actor),
    });
  }

  function removeActor(actor) {
    if (!b || !b.actors.has(actor.uid)) return;
    b.actors.delete(actor.uid);
    if (b.atPos[actor.pos] === actor) b.atPos[actor.pos] = null;
    for (const p of actor.plates) if (p.parent) p.parent.remove(p); // dish clones share geometry: no dispose
    b.world.remove(actor.obj);
    disposeTree(actor.obj);
  }

  // Send a plated dish to a customer's hands.
  function deliver(obj, from, actor, index, perfect) {
    const hand = HANDS[actor.items > 1 ? 1 + (index % 2) : 0];
    const k = actor.height / D.customerH;
    // a child holds the plate up: it has to clear the rail of the pass
    const local = new THREE.Vector3(hand[0], Math.max(hand[1] * k, HAND_MIN_Y), hand[2]);
    const to = local.clone().add(new THREE.Vector3(actor.x, 0, D.customerZ));
    b.world.add(obj);
    actor.plates.push(obj);
    arcMove(obj, from, to, {
      dur: 0.44, arc: 0.62, spin: Math.PI * 2, scale0: 1, scale1: 0.82, swell: 0.45, trail: true,
      done: () => {
        if (!b || !b.actors.has(actor.uid)) { if (obj.parent) obj.parent.remove(obj); return; }
        actor.obj.add(obj);
        obj.position.copy(local);
        obj.rotation.y = 0;
        if (actor.obj.userData.cheer) actor.obj.userData.cheer();
        particles.emit(perfect ? 'sparkle' : 'steam', to.clone().setY(to.y + 0.1), { count: perfect ? 14 : 3 });
      },
    });
  }

  /* -------------------------------------------------------------- events */

  const slotById = (id) => b.slotById.get(id);

  function onEvent(evt) {
    if (!b) return;
    switch (evt.type) {
      case 'customerArrive': spawnCustomer(evt.customer); break;
      case 'greet': { const a = b.actors.get(evt.uid); if (a && a.obj.userData.wave) a.obj.userData.wave(); break; }
      case 'customerPaid': { const a = b.actors.get(evt.uid); if (a) leave(a, true); break; }
      case 'customerLost': { const a = b.actors.get(evt.uid); if (a) leave(a, false); break; }
      case 'customerGone': { const a = b.actors.get(evt.uid); if (a && !a.leaving) removeActor(a); break; }
      case 'add': {
        const slot = slotById(evt.slotId), tr = b.trays.get(evt.ingredient);
        if (!slot) break;
        if (!tr) break;
        squash(tr.pile);
        const bits = Foods.bits(evt.ingredient, seedCounter++);
        finishForStyle(bits, style);
        b.world.add(bits);
        slot.flying++;
        const from = new THREE.Vector3(tr.x, D.counterY + 0.14, tr.z), to = new THREE.Vector3(slot.rig.x, slot.rig.inY, slot.rig.z);
        arcMove(bits, from, to, {
          dur: 0.26, arc: 0.52, spin: 4, scale0: 1.15, scale1: slot.rig.size || 1, swell: 0.35,
          done: () => {
            if (bits.parent) bits.parent.remove(bits);
            disposeTree(bits);
            slot.flying = Math.max(0, slot.flying - 1);
            // hot oil jumps, the fire licks up and the pan dips; wet stations only puff
            particles.emit(slot.rig.jolt ? 'splash' : 'poof', to, { count: slot.rig.jolt ? 14 : 5, scale: slot.rig.size || 1 });
            if (slot.rig.jolt) slot.rig.jolt();
            slot.flare = 0.85;
            squash(slot.rig.foodHolder, 0.3, 0.26);
          },
        });
        break;
      }
      case 'reject': {
        if (evt.kind === 'ingredient') { const tr = b.trays.get(evt.id); if (tr && tr.pile) shake(tr.pile, tr.x); }
        else if (evt.kind === 'slot') { const s = slotById(evt.id); if (s) shake(s.rig.node, s.nodeX); }
        break;
      }
      case 'cookStart': { const s = slotById(evt.slotId); if (s && s.rig.fx) { s.flare = 1.15; if (s.rig.jolt) s.rig.jolt(); particles.emit(s.rig.fx.start, above(s, -0.04), { count: 16, scale: s.rig.size || 1 }); } break; }
      case 'cookDone': { const s = slotById(evt.slotId); if (s) { particles.emit('steam', above(s), { count: 5 }); particles.emit('sparkle', above(s), { count: 7 }); } break; }
      case 'burn': { const s = slotById(evt.slotId); if (s) particles.emit('smoke', above(s), { count: 12 }); break; }
      case 'calm': case 'rescue': { const s = slotById(evt.slotId); if (s) particles.emit('sparkle', above(s), { count: 16 }); break; }
      case 'trash': {
        if (evt.slotId) { const s = slotById(evt.slotId); if (s) particles.emit('smoke', above(s), { count: 6 }); }
        else if (evt.hold != null) { const h = b.holds[evt.hold]; if (h && h.obj) { b.world.remove(h.obj); h.obj = null; } }
        break;
      }
      case 'toHold': {
        const s = slotById(evt.slotId), h = b.holds[evt.hold];
        if (!s || !h) break;
        const obj = dishObject(evt.dish);
        b.world.add(obj);
        h.obj = obj;
        arcMove(obj, above(s), new THREE.Vector3(h.x, h.y, D.passZ), { dur: 0.3, arc: 0.35, spin: Math.PI * 2, scale0: 0.7 });
        break;
      }
      case 'itemServed': {
        const actor = b.actors.get(evt.uid);
        let obj = null, from = null;
        if (typeof evt.from === 'string' && evt.from.startsWith('hold:')) {
          const h = b.holds[Number(evt.from.slice(5))];
          if (h && h.obj) { obj = h.obj; h.obj = null; from = obj.position.clone(); }
        }
        if (!obj) {
          const s = slotById(evt.from);
          obj = dishObject(evt.dish);
          from = s ? above(s) : new THREE.Vector3(0, D.counterY + 0.2, D.passZ);
        }
        if (actor) deliver(obj, from, actor, evt.index || 0, !!evt.perfect);
        else if (obj.parent) obj.parent.remove(obj);
        break;
      }
      case 'feverStart':
        for (const s of b.slots) if (s.rig.fx) particles.emit('ember', above(s), { count: 14 });
        break;
      default: break;
    }
  }

  /* --------------------------------------------------------------- frame */

  function syncSlot(v, s, fever, dt, closed) {
    const rig = v.rig;
    if (s.state !== v.last) {
      if (s.state === 'empty' || s.state === 'cleaning') rig.rest();
      v.last = s.state;
      v.puff = 0;
    }
    const onFire = s.state === 'cooking';
    const cooking = onFire && !closed;
    // what the station shows: contents that have landed, coloured by how cooked they are
    const landed = s.contents.slice(0, Math.max(0, s.contents.length - v.flying));
    const cooked = onFire ? Math.min(1, Math.floor(s.cookT * 3 + 0.5) / 3 * 0.9 + 0.1) : s.state === 'done' || s.state === 'burnt' ? 1 : 0.1;
    showFood(v, s.state === 'cleaning' ? [] : landed, cooked, s.state === 'burnt');

    const target = cooking ? (fever ? 1.6 : 1) : s.state === 'done' ? 0.6 : s.state === 'building' ? 0.55 : 0.35;
    v.level += (target - v.level) * Math.min(1, dt * 6);
    v.flare = Math.max(0, (v.flare || 0) - dt * 2.6);
    rig.fire(Math.min(1.6, v.level + v.flare));
    if (rig.animate(cooking, fever, dt)) { v.flare = Math.max(v.flare, 0.3); particles.emit('splash', above(v, -0.1), { count: 6, scale: 0.8 * (rig.size || 1) }); }
    if (v.food && v.food.userData.update) v.food.userData.update(time, dt); // things bobbing in a pot

    v.puff -= dt;
    if (v.puff > 0) return;
    if (cooking) {
      if (!rig.fx) return;
      v.puff = rig.fx.every;
      particles.emit(rig.fx.tick, above(v, -0.06), { count: rig.fx.tick === 'sizzle' ? 2 : 1 });
    } else if (s.state === 'done' || s.state === 'burnt') {
      const danger = s.state === 'burnt' || s.doneT > 0.62;
      v.puff = danger ? 0.3 : 0.45;
      particles.emit(danger ? 'smoke' : 'steam', above(v), { count: 1 });
    }
  }

  // closed: the level is over; whatever is still on the fire stops being stirred
  function frame(state, dt, { closed = false } = {}) {
    time += dt;
    tweens.update(dt);
    if (set) for (const up of set.updaters) up(time, dt);
    if (b) {
      for (const up of b.updaters) up(time, dt);
      const fever = !!(state && (state.fever > 0 || (state.skills && state.skills.on.boost > 0)));
      const frozen = !!(state && state.skills && state.skills.on.freeze > 0);
      feverK += ((fever ? 1 : 0) - feverK) * Math.min(1, dt * 3);
      if (state) {
        for (const s of state.slots) { const v = b.slotById.get(s.id); if (v) syncSlot(v, s, fever, dt, closed); }
        for (const c of state.customers) {
          if (!c) continue;
          const a = b.actors.get(c.uid);
          if (!a || a.leaving || c.state !== 'waiting') continue;
          a.greet -= dt;
          const calm = c.temper === 'rush' ? 0.78 : c.temper === 'easy' ? 0.36 : 0.5;      // whoever is in a hurry shows it at once
          setMood(a, a.greet > 0 ? 'happy' : c.patience > calm ? 'neutral' : c.patience > 0.22 ? 'impatient' : 'angry');
        }
      } else {
        for (const v of b.slots) {
          v.level += (0.35 - v.level) * Math.min(1, dt * 6);
          v.rig.fire(v.level);
          v.rig.animate(false, false, dt);
        }
      }
      // while time is frozen the people at the counter hold their breath; whoever is walking walks on
      for (const a of b.actors.values()) if (a.obj.userData.update && !(frozen && !a.leaving && !a.obj.userData.walk)) a.obj.userData.update(time, dt);
      if (b.hintRing) {
        const k = 0.5 + 0.5 * Math.sin(time * 6);
        b.hintRing.material.opacity = 0.45 + 0.5 * k;
        b.hintRing.scale.setScalar(1 + 0.04 * k);
      }
    }
    if (style) {
      // the whole stall warms up while 镬气 is full
      style.key.intensity = style.def.key.intensity * (1 + 0.22 * feverK);
      style.hemi.intensity = style.def.hemi.intensity * (1 + 0.5 * feverK);
    }
    particles.update(dt);
  }

  function render() { if (atFront) front.render(); else renderer.render(scene, camera); }

  /* ---------------------------------------------------------------- hints */

  // Pulse a frame around what the player should tap next: an ingredient tray, or a kept
  // dish that a customer is waiting for (null = none). Stations show their own prompt in the overlay.
  function setHint(hint) {
    if (!b) return;
    const kind = hint && (hint.kind === 'ingredient' || hint.kind === 'hold') ? hint.kind : null;
    const key = kind ? kind + ':' + hint.id : null;
    if (key === b.hint) return;
    b.hint = key;
    if (b.hintRing) { b.world.remove(b.hintRing); b.hintRing.geometry.dispose(); b.hintRing.material.dispose(); b.hintRing = null; }
    let geo = null, at = null;
    if (kind === 'ingredient') {
      const tr = b.trays.get(hint.id);
      if (!tr) return;
      const w = b.layout.w + 0.03, d = b.layout.d + 0.03, t = 0.026;
      const shape = new THREE.Shape();
      const rr = (s, hw, hd, r) => { s.moveTo(-hw + r, -hd); s.lineTo(hw - r, -hd); s.quadraticCurveTo(hw, -hd, hw, -hd + r); s.lineTo(hw, hd - r); s.quadraticCurveTo(hw, hd, hw - r, hd); s.lineTo(-hw + r, hd); s.quadraticCurveTo(-hw, hd, -hw, hd - r); s.lineTo(-hw, -hd + r); s.quadraticCurveTo(-hw, -hd, -hw + r, -hd); };
      rr(shape, w / 2, d / 2, 0.05);
      const hole = new THREE.Path();
      rr(hole, w / 2 - t, d / 2 - t, 0.035);
      shape.holes.push(hole);
      geo = new THREE.ShapeGeometry(shape, 6);
      const [x, z] = b.layout.trays[tr.home];
      at = [x, D.counterY + D.trayH + 0.012, z];
    } else if (kind === 'hold') {
      const h = b.holds[hint.id];
      if (!h) return;
      geo = new THREE.RingGeometry(D.plateR * 1.12, D.plateR * 1.3, 40);
      at = [h.x, h.y + 0.012, D.passZ];
    } else return;
    geo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, fog: false }));
    ring.position.set(at[0], at[1], at[2]);
    ring.renderOrder = 4;
    b.hintRing = ring;
    b.world.add(ring);
  }

  /* ------------------------------------------------------------ arranging */
  // The player moves the trays about (src/arrange.js). The steel stands still: what lies in it,
  // or the lid over it, changes places. Taps, hints and name tags follow the tray records.
  const LIFTED = 0.09;

  function placeTray(tr, x, z, lift) {
    tr.x = x; tr.z = z; tr.lift = lift;
    tr.obj.position.set(x, tr.y + lift, z);
  }

  function glide(tr, x, z, lift, immediate = false) {
    tweens.cancel(tr.moving);
    if (immediate) { placeTray(tr, x, z, lift); return; }
    const from = { x: tr.x, z: tr.z, lift: tr.lift }, far = Math.hypot(x - tr.x, z - tr.z);
    if (far < 1e-4 && Math.abs(lift - tr.lift) < 1e-4) return;
    tr.moving = tweens.add({
      dur: 0.2, easing: ease.out,
      // one that has a way to go hops over its neighbours
      update: (e, k) => placeTray(tr, from.x + (x - from.x) * e, from.z + (z - from.z) * e, from.lift + (lift - from.lift) * e + Math.sin(k * Math.PI) * Math.min(0.16, far * 0.3)),
    });
  }

  const allHome = (immediate) => { for (const tr of b.trays.values()) glide(tr, ...b.layout.trays[tr.home], 0, immediate); };
  const trayList = () => [...b.trays.values()].sort((a, c) => a.home - c.home).map((tr) => tr.id);

  // Where a finger points on the counter, and whose place that is (null beside the trays).
  function placeUnder(clientX, clientY) {
    const point = onCounter(clientX, clientY);
    if (!point) return { point: null, id: null };
    const [halfW, halfD] = b.layout.reach;
    let id = null, best = 1.15;       // a little beyond the edge still counts
    for (const tr of b.trays.values()) {
      const [x, z] = b.layout.trays[tr.home], far = Math.max(Math.abs(point[0] - x) / halfW, Math.abs(point[1] - z) / halfD);
      if (far < best) { best = far; id = tr.id; }
    }
    return { point, id };
  }

  const trays = {
    at: (clientX, clientY) => placeUnder(clientX, clientY).id,
    lift(id) {
      allHome();
      const tr = b.trays.get(id);
      glide(tr, ...b.layout.trays[tr.home], LIFTED);
      setHint({ kind: 'ingredient', id });
    },
    /** Moves the tray to the finger. Returns the one it would change places with, or null. */
    drag(id, clientX, clientY) {
      const tr = b.trays.get(id), { point, id: over } = placeUnder(clientX, clientY);
      tweens.cancel(tr.moving);
      if (point) {
        const xs = b.layout.trays.map(([x]) => x), zs = b.layout.trays.map(([, z]) => z);
        placeTray(tr, clamp(point[0], Math.min(...xs), Math.max(...xs)), clamp(point[1], Math.min(...zs) - 0.12, Math.max(...zs) + 0.12), LIFTED);
      }
      setHint(over ? { kind: 'ingredient', id: over } : null);
      return over && over !== id ? over : null;
    },
    /** Two trays change places. Returns the new order. */
    swap(one, other) {
      const a = b.trays.get(one), c = b.trays.get(other);
      [a.home, c.home] = [c.home, a.home];
      setHint(null);
      allHome();
      return trayList();
    },
    setOrder(ids) {
      ids.forEach((id, home) => { b.trays.get(id).home = home; });
      setHint(null);
      allHome();
    },
    settle(immediate = false) { setHint(null); allHome(immediate); },
    /** Sets the counter out in another layout; the trays keep their order. */
    layOut(layoutId) { setCounter(layoutId, trayList()); },
  };

  /* -------------------------------------------------------------- picking */

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  // Aims the picking ray at a point of the screen; returns where it meets a height: (y) => [x, z] or null.
  function aim(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -(((clientY - rect.top) / rect.height) * 2 - 1));
    raycaster.setFromCamera(ndc, camera);
    const o = raycaster.ray.origin, d = raycaster.ray.direction;
    return (y) => { const t = (y - o.y) / d.y; return t > 0 ? [o.x + d.x * t, o.z + d.z * t] : null; };
  }
  const TRAY_TOP = D.counterY + 0.05;
  const onCounter = (clientX, clientY) => aim(clientX, clientY)(TRAY_TOP);

  // What is under a tap? -> { kind: 'slot'|'hold'|'ingredient', id } or null.
  // Tested against generous zones on the counter rather than exact meshes: fingers are fat.
  function pick(clientX, clientY) {
    if (!b) return null;
    const rect = canvas.getBoundingClientRect(), at = aim(clientX, clientY);
    let best = null, bestScore = 1;
    const consider = (kind, id, score) => { if (score < bestScore) { bestScore = score; best = { kind, id }; } };
    for (const s of b.slots) {
      const zone = s.rig.zone, p = at(zone.y);
      if (!p) continue;
      const dx = p[0] - zone.x, dz = p[1] - zone.z;
      consider('slot', s.id, zone.r ? Math.hypot(dx, dz) / zone.r : Math.max(Math.abs(dx) / zone.hw, Math.abs(dz) / zone.hd));
    }
    const top = at(TRAY_TOP);
    if (top) {
      b.holds.forEach((h, i) => consider('hold', i, Math.hypot(top[0] - h.x, top[1] - D.passZ) / (D.plateR * 1.35)));
      const [halfW, halfD] = b.layout.reach;
      // covered trays count too: the rules answer that tap with "not used today"
      for (const tr of b.trays.values()) {
        consider('ingredient', tr.id, Math.max(Math.abs(top[0] - tr.x) / halfW, Math.abs(top[1] - tr.z) / (halfD * 1.04)));
      }
    }
    return best || (b.greets ? pickCustomer(clientX - rect.left, clientY - rect.top) : null);
  }

  // A customer is everything above the counter in his column: himself and the slip over his head.
  function pickCustomer(x, y) {
    for (const a of b.atPos) {
      if (!a || a.leaving) continue;
      const body = project(a.x, 0.8, D.customerZ);
      if (Math.abs(x - body.x) < 0.3 * view.pxCustomer && y < body.y + 0.35 * view.pxCustomer) return { kind: 'customer', id: a.pos };
    }
    return null;
  }

  /* -------------------------------------------------------------- anchors */

  const _p = new THREE.Vector3();
  function project(x, y, z) {
    _p.set(x, y, z).project(camera);
    return { x: (_p.x + 1) * 0.5 * view.w, y: (1 - _p.y) * 0.5 * view.h, s: 1, visible: _p.z < 1 };
  }

  // Screen position (CSS px) of a game thing, for the DOM overlay. See types.js "anchors".
  function anchor(key) {
    if (!b) return HIDDEN;
    const parts = key.split(':');
    const scale = clamp(view.pxCounter / BASE_PX_PER_UNIT, 0.7, 1.7);
    let p = null;
    if (parts[0] === 'customer') {
      const pos = Number(parts[1]), x = b.posX[pos];
      if (x == null) return HIDDEN;
      const a = b.atPos[pos], h = a ? a.height : D.customerH;
      if (parts[2] === 'body') p = project(x, h * 0.6, D.customerZ + 0.25);
      else {
        // just above the head: the head is a ball, so go up from its centre by its on-screen radius
        p = project(x, h - D.customerHeadR, D.customerZ);
        p.y -= D.customerHeadR * view.pxCustomer * 1.12;
      }
    } else if (parts[0] === 'packet') {
      // on the customers' edge of the counter, in front of where this customer stood
      const x = b.posX[Number(parts[1])];
      if (x == null) return HIDDEN;
      // (beside the trays, where those come as far as that edge)
      p = project(b.layout.spare ? clamp(x + 0.2, -0.6, 0.6) : x + 0.2, D.counterY + 0.02, D.counterZ0 + 0.06);
    } else if (parts[0] === 'slot') {
      const s = slotById(parts[1]);
      if (!s) return HIDDEN;
      p = project(s.rig.x, s.rig.topY - 0.03, s.rig.z);
      p.k = s.rig.size || 1;
    } else if (parts[0] === 'hold') {
      const h = b.holds[Number(parts[1])];
      if (!h) return HIDDEN;
      p = project(h.x, D.counterY + 0.05, D.passZ);
    } else if (parts[0] === 'ingredient') {
      const tr = b.trays.get(parts[1]);
      if (!tr) return HIDDEN;
      // ':tag' = the middle of the tray's front edge, where its name tag hangs
      p = project(tr.x, D.counterY + D.trayH + tr.lift, tr.z + (parts[2] === 'tag' ? b.layout.d / 2 : 0));
    } else return HIDDEN;
    p.s = scale;
    return p;
  }

  /* -------------------------------------------------------------- ambient */

  // Title-screen life: a few happy regulars at the counter, no game running.
  // makeHost: builds the figure that takes the middle place (the 头家 himself)
  function setAmbient(on, { types = ['uncle', 'auntie', 'student'], makeHost = null } = {}) {
    if (!b) return;
    for (const a of b.ambient) removeActor(a);
    b.ambient = [];
    if (!on) return;
    const xs = customerXs(3);
    b.posX = xs;
    types.slice(0, 3).forEach((type, i) => {
      b.ambient.push(spawnCustomer({ uid: 9000 + i, type, pos: i, items: [] }, { ambient: true, make: i === 1 ? makeHost : null }));
    });
  }

  // A phone may take the WebGL context away (long time in the background, GPU reset).
  // three.js uploads meshes and textures again by itself; the environment lighting is ours.
  let onContextLost = null;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); // without this the context is never given back
    if (onContextLost) onContextLost();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (style) style.refreshEnv();
    front.restore();
    renderer.shadowMap.needsUpdate = true;
    scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  });

  return {
    renderer, scene, camera, front, showFront, setFrontDpr,
    get atFront() { return atFront; },
    set onContextLost(fn) { onContextLost = fn; },
    load, unload, resize, setView, setQuality, setStyle,
    frame, render, onEvent, setHint, pick, anchor, setAmbient, trays,
    get scale() { return clamp(view.pxCounter / BASE_PX_PER_UNIT, 0.7, 1.7); },
    get info() { return renderer.info.render; },
    get loaded() { return !!b; },
  };
}
