// The 3D stage: builds the stall for a level and shows a running sim on it.
//
// It owns the renderer, camera, lights and every 3D object. It never changes game
// state: main.js feeds it the sim's state every frame (frame) and the sim's events
// (onEvent), and asks it what was tapped (pick) and where things are on screen
// (anchor, used by the DOM overlay).
import THREE from '../three.js';
import { D, trayColumns } from '../art/dims.js';
import { C, part, rbox, torus, group, bake, glow, clamp, lerp } from '../art/kit.js';
import { applyStyle, finishForStyle, setOutlineView } from '../art/style.js';
import { tray, wok, burner, spatula } from '../art/cookware.js';
import * as Food from '../art/food.js';
import * as Stall from '../art/stall.js';
import { customer as makeCustomer } from '../art/people.js';
import { street as makeStreet } from '../art/street.js';
import { burnerFlame, createParticles } from '../art/fx.js';
import { fitView, applyView } from './camera.js';
import { createTweens, ease } from './tween.js';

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
};
const STREET_CALM = 0.38;
// px per world unit at the wok row on a 390 px wide phone: the UI's scale hint is 1 there
const BASE_PX_PER_UNIT = 137;

const spread = (n, pitch) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * pitch);
const slotXs = (n) => (n >= 3 ? D.wokX : spread(n, 0.98));
const customerXs = (n) => (n >= 3 ? D.customerX : spread(n, 1.0));
const flagsOf = (dish) => Object.fromEntries((dish.mods || []).map((m) => [m, true]));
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
function trayLid() {
  const w = D.trayW - 0.03, d = D.trayD - 0.03;
  return group([
    part(rbox(w, 0.014, d, 0.006, 1), C.steel, 'metal', { p: [0, D.trayH + 0.006, 0] }),
    part(torus(0.045, 0.008, 6, 12, Math.PI), C.steelDark, 'metal', { p: [0, D.trayH + 0.012, 0] }),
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

  // Street, counter, awning and the steel trays: built once per stage.
  function ensureSet(stageId, stageDef) {
    const id = stageId + '|' + styleName;
    if (set && set.id === id) return;
    if (set) { scene.remove(set.group); disposeTree(set.group); }
    const g = new THREE.Group(), updaters = [];
    const add = (o, x = 0, y = 0, z = 0) => {
      if (!o) return;
      o.position.set(x, y, z);
      g.add(o);
      if (o.userData.update) updaters.push(o.userData.update);
    };
    // the backdrop is toned down at night so the counter keeps the player's eye
    add(makeStreet({ seed: 1, calm: styleName === 'night' ? STREET_CALM : 0 }));
    add(Stall.stallCounter());
    add(Stall.stallFrame({ name: stageDef.sign || stageDef.name }));
    add(Stall.gasTank && Stall.gasTank(), D.counterW / 2 + 0.42, 0, 0.9);
    const trays = new THREE.Group();
    const cols = trayColumns(5);
    stageDef.trays.forEach((_, i) => {
      const t = tray();
      t.position.set(cols[i % 5], D.counterY, D.trayZ[Math.floor(i / 5)]);
      trays.add(t);
    });
    g.add(bake(trays));
    finishForStyle(g, style);
    scene.add(g);
    set = { id, group: g, updaters };
  }

  // Build the stall for one level. loadout decides how many woks and warming places exist.
  function load({ stageId, stageDef, level, loadout, data, style: wanted }) {
    unload();
    const want = wanted || stageDef.style || 'night';
    if (!style || style.name !== want) setStyle(want);
    ensureSet(stageId, stageDef);
    const world = new THREE.Group();
    b = {
      world, stageDef, level, loadout, data,
      trays: new Map(), slots: [], holds: [], actors: new Map(), atPos: [], posX: customerXs(level ? level.maxWaiting : 3),
      updaters: [], dishProtos: new Map(), hint: null, hintRing: null, ambient: [],
    };
    const add = (o, x = 0, y = 0, z = 0, ry = 0) => {
      if (!o) return null;
      o.position.set(x, y, z);
      if (ry) o.rotation.y = ry;
      world.add(o);
      if (o.userData.update) b.updaters.push(o.userData.update);
      return o;
    };

    // ingredient trays: two rows of five; unused ones stay covered
    const used = new Set();
    for (const rid of (level ? level.recipes : stageDef.recipes)) {
      const r = data.RECIPES[rid];
      r.steps.forEach((s) => used.add(s));
      for (const [mid, mod] of Object.entries(r.mods || {})) {
        if (mod.add && (!level || level.mods.includes(rid + '.' + mid))) used.add(mod.add);
      }
    }
    const statics = new THREE.Group();
    const cols = trayColumns(5);
    const trayInfo = tray().userData;
    stageDef.trays.forEach((id, i) => {
      const x = cols[i % 5], z = D.trayZ[Math.floor(i / 5)];
      const active = used.has(id);
      let pile = null;
      if (active) {
        pile = add(Food.pile(id, { w: trayInfo.innerW, d: trayInfo.innerD }), x, D.counterY + trayInfo.foodY, z);
      } else {
        const lid = trayLid();
        lid.position.set(x, D.counterY, z);
        statics.add(lid);
      }
      b.trays.set(id, { id, x, z, pile, active, bump: null });
    });

    // cooking slots: burner + flame + wok (the wok rig tilts when tossing)
    const station = stageDef.stations[0];
    const n = clamp((loadout.slots && loadout.slots[station.type]) || station.base, 1, station.max);
    slotXs(n).forEach((x, i) => {
      const bur = burner();
      bur.position.set(x, D.counterY, D.wokZ);
      statics.add(bur);
      const flame = add(burnerFlame({ r: bur.userData.flameR }), x, D.counterY + bur.userData.flameY, D.wokZ);
      const rig = new THREE.Group();
      const pan = wok();
      const foodHolder = new THREE.Group();
      foodHolder.position.y = pan.userData.foodY - 0.014;
      const spat = spatula();
      spat.visible = false;
      rig.add(pan, foodHolder, spat);
      add(rig, x, D.counterY + bur.userData.wokY, D.wokZ);
      b.slots.push({
        id: station.type + i, x, y: D.counterY + bur.userData.wokY, rig, pan, foodHolder, spat, flame,
        food: null, key: '', flying: 0, last: 'empty', puff: 0, tossT: 0, level: 0.35,
      });
    });

    // warming shelf (保温架) along the pass
    const hn = clamp(loadout.holds || 0, 0, 3);
    const rack = hn > 0 ? add(Stall.holdRack(hn), 0, D.counterY, D.passZ) : null;
    const plateY = D.counterY + (rack ? rack.userData.plateY || 0.02 : 0.02);
    b.holds = (rack && rack.userData.slots ? rack.userData.slots : spread(hn, 0.86)).map((x) => ({ x, y: plateY, obj: null }));

    world.add(bake(statics));
    dressCounter(add, n, hn);
    finishForStyle(world, style);
    scene.add(world);
    refit(true);
  }

  // Props fill whatever part of the counter the level leaves empty.
  function dressCounter(add, slots, holds) {
    const Y = D.counterY;
    const edge = D.counterW / 2;
    if (holds <= 2) {
      add(Stall.plateStack && Stall.plateStack(5), -edge + 0.27, Y, D.passZ + 0.02);
      add(Stall.sauceRack && Stall.sauceRack(), edge - 0.27, Y, D.passZ + 0.03);
    }
    if (holds <= 1) {
      add(Stall.luckyCat && Stall.luckyCat(), -0.68, Y, D.passZ - 0.02, 0.25);
      add(Stall.tipJar && Stall.tipJar(), 0.66, Y, D.passZ + 0.02);
    }
    if (slots <= 2) {
      add(Stall.chopstickHolder && Stall.chopstickHolder(), edge - 0.2, Y, D.wokZ - 0.12);
      add(Stall.orderBell && Stall.orderBell(), -edge + 0.2, Y, D.wokZ - 0.1);
    }
    if (slots <= 1) {
      add(Stall.towel && Stall.towel(), edge - 0.62, Y, D.wokZ + 0.1, -0.3);
      add(Stall.menuBoard && Stall.menuBoard(menuLines()), -edge + 0.66, Y, D.wokZ - 0.02, 0.2);
    }
  }

  function menuLines() {
    const ids = b.level ? b.level.recipes : b.stageDef.recipes;
    return ids.slice(0, 4).map((id) => `${b.data.RECIPES[id].name} RM${b.data.RECIPES[id].price}`);
  }

  /* ------------------------------------------------------- camera & size */

  function pxPerUnit(x, y, z) {
    const a = new THREE.Vector3(x - 0.5, y, z).project(camera), c = new THREE.Vector3(x + 0.5, y, z).project(camera);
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
    return { position: cam.position.clone(), quaternion: cam.quaternion.clone() };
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
    measure();
  }

  function measure() {
    view.pxCounter = pxPerUnit(0, D.counterY, D.wokZ);
    view.pxCustomer = pxPerUnit(0, 1.3, D.customerZ);
  }

  // size in CSS px; safe = { top, bottom, left, right, hud, slip, titleTop, titleBottom } in CSS px
  function resize(w, h, safe) {
    view.w = Math.max(1, w); view.h = Math.max(1, h);
    if (safe) view.safe = safe;
    renderer.setPixelRatio(quality.dpr);
    renderer.setSize(view.w, view.h, false);
    setOutlineView(renderer);
    particles.setViewport(view.h, quality.dpr);
    if (!style) setStyle(styleName);
    refit(true);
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
    }
    renderer.setPixelRatio(quality.dpr);
    renderer.setSize(view.w, view.h, false);
    setOutlineView(renderer);
    particles.setViewport(view.h, quality.dpr);
  }

  /* --------------------------------------------------------------- food */

  function dishObject(dish) {
    let proto = b.dishProtos.get(dish.key);
    if (!proto) {
      proto = Food.dish(dish.recipe, flagsOf(dish), 7);
      finishForStyle(proto, style);
      b.dishProtos.set(dish.key, proto);
    }
    return proto.clone(true);
  }

  // Show `contents` in a wok. cooked 0..1, burnt = charred.
  function showFood(slot, contents, cooked, burnt) {
    const key = contents.join(',') + '|' + cooked.toFixed(2) + '|' + (burnt ? 1 : 0);
    if (key === slot.key) return;
    slot.key = key;
    if (slot.food) { slot.foodHolder.remove(slot.food); disposeTree(slot.food); slot.food = null; }
    if (!contents.length) return;
    slot.food = Food.wokFood(contents, { cooked, burnt, seed: 3 + slot.id.length + contents.length });
    finishForStyle(slot.food, style);
    slot.foodHolder.add(slot.food);
  }

  function arcMove(obj, from, to, { dur = 0.32, arc = 0.4, spin = 0, scale0 = 1, scale1 = 1, done }) {
    obj.position.copy(from);
    return tweens.add({
      dur, easing: ease.inOut,
      update: (e, k) => {
        obj.position.lerpVectors(from, to, e);
        obj.position.y += Math.sin(k * Math.PI) * arc;
        if (spin) obj.rotation.y = spin * e;
        obj.scale.setScalar(lerp(scale0, scale1, e));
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

  function spawnCustomer(c, { ambient = false } = {}) {
    const obj = makeCustomer(c.type, c.uid * 7 + 3);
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
    const local = new THREE.Vector3(hand[0], hand[1] * k, hand[2]);
    const to = local.clone().add(new THREE.Vector3(actor.x, 0, D.customerZ));
    b.world.add(obj);
    actor.plates.push(obj);
    arcMove(obj, from, to, {
      dur: 0.36, arc: 0.5, spin: Math.PI * 2, scale0: 1, scale1: 0.82,
      done: () => {
        if (!b || !b.actors.has(actor.uid)) { if (obj.parent) obj.parent.remove(obj); return; }
        actor.obj.add(obj);
        obj.position.copy(local);
        obj.rotation.y = 0;
        if (actor.obj.userData.cheer) actor.obj.userData.cheer();
        particles.emit(perfect ? 'sparkle' : 'steam', to.clone().setY(to.y + 0.1), { count: perfect ? 10 : 3 });
      },
    });
  }

  /* -------------------------------------------------------------- events */

  const slotById = (id) => b.slots.find((s) => s.id === id);

  function onEvent(evt) {
    if (!b) return;
    switch (evt.type) {
      case 'customerArrive': spawnCustomer(evt.customer); break;
      case 'customerPaid': { const a = b.actors.get(evt.uid); if (a) leave(a, true); break; }
      case 'customerLost': { const a = b.actors.get(evt.uid); if (a) leave(a, false); break; }
      case 'customerGone': { const a = b.actors.get(evt.uid); if (a && !a.leaving) removeActor(a); break; }
      case 'add': {
        const slot = slotById(evt.slotId), tr = b.trays.get(evt.ingredient);
        if (!slot) break;
        if (!tr || !Food.bits) { break; }
        squash(tr.pile);
        const bits = Food.bits(evt.ingredient, seedCounter++);
        finishForStyle(bits, style);
        b.world.add(bits);
        slot.flying++;
        const from = new THREE.Vector3(tr.x, D.counterY + 0.14, tr.z), to = new THREE.Vector3(slot.x, slot.y + 0.1, D.wokZ);
        arcMove(bits, from, to, {
          dur: 0.24, arc: 0.36, spin: 2.5,
          done: () => {
            if (bits.parent) bits.parent.remove(bits);
            disposeTree(bits);
            slot.flying = Math.max(0, slot.flying - 1);
            particles.emit('poof', to, { count: 5 });
            squash(slot.foodHolder, 0.18, 0.2);
          },
        });
        break;
      }
      case 'reject': {
        if (evt.kind === 'ingredient') { const tr = b.trays.get(evt.id); if (tr && tr.pile) shake(tr.pile, tr.x); }
        else if (evt.kind === 'slot') { const s = slotById(evt.id); if (s) shake(s.rig, s.x); }
        break;
      }
      case 'cookStart': { const s = slotById(evt.slotId); if (s) { s.tossT = 0; particles.emit('sizzle', new THREE.Vector3(s.x, s.y + 0.16, D.wokZ), { count: 10 }); } break; }
      case 'cookDone': { const s = slotById(evt.slotId); if (s) particles.emit('steam', new THREE.Vector3(s.x, s.y + 0.2, D.wokZ), { count: 6 }); break; }
      case 'burn': { const s = slotById(evt.slotId); if (s) particles.emit('smoke', new THREE.Vector3(s.x, s.y + 0.2, D.wokZ), { count: 12 }); break; }
      case 'trash': {
        if (evt.slotId) { const s = slotById(evt.slotId); if (s) particles.emit('smoke', new THREE.Vector3(s.x, s.y + 0.2, D.wokZ), { count: 6 }); }
        else if (evt.hold != null) { const h = b.holds[evt.hold]; if (h && h.obj) { b.world.remove(h.obj); h.obj = null; } }
        break;
      }
      case 'toHold': {
        const s = slotById(evt.slotId), h = b.holds[evt.hold];
        if (!s || !h) break;
        const obj = dishObject(evt.dish);
        b.world.add(obj);
        h.obj = obj;
        arcMove(obj, new THREE.Vector3(s.x, s.y + 0.2, D.wokZ), new THREE.Vector3(h.x, h.y, D.passZ), { dur: 0.3, arc: 0.35, spin: Math.PI * 2, scale0: 0.7 });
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
          from = s ? new THREE.Vector3(s.x, s.y + 0.2, D.wokZ) : new THREE.Vector3(0, D.counterY + 0.2, D.passZ);
        }
        if (actor) deliver(obj, from, actor, evt.index || 0, !!evt.perfect);
        else if (obj.parent) obj.parent.remove(obj);
        break;
      }
      case 'feverStart':
        for (const s of b.slots) particles.emit('ember', new THREE.Vector3(s.x, s.y + 0.2, D.wokZ), { count: 14 });
        break;
      default: break;
    }
  }

  /* --------------------------------------------------------------- frame */

  function syncSlot(v, s, fever, dt) {
    if (s.state !== v.last) {
      if (s.state === 'empty' || s.state === 'cleaning') { v.rig.rotation.set(0, 0, 0); v.foodHolder.rotation.y = 0; }
      v.last = s.state;
      v.puff = 0;
    }
    const cooking = s.state === 'cooking';
    // what the wok shows: contents that have landed, coloured by how cooked they are
    const landed = s.contents.slice(0, Math.max(0, s.contents.length - v.flying));
    const cooked = cooking ? Math.min(1, Math.floor(s.cookT * 3 + 0.5) / 3 * 0.9 + 0.1) : s.state === 'done' || s.state === 'burnt' ? 1 : 0.1;
    showFood(v, s.state === 'cleaning' ? [] : landed, cooked, s.state === 'burnt');

    const target = cooking ? (fever ? 1.6 : 1) : s.state === 'done' ? 0.6 : s.state === 'building' ? 0.55 : 0.35;
    v.level += (target - v.level) * Math.min(1, dt * 6);
    if (v.flame.userData.setLevel) v.flame.userData.setLevel(v.level);

    v.spat.visible = cooking;
    if (cooking) {
      // toss: a quick tilt every beat, the food turns as it is stirred
      v.tossT += dt * (fever ? 1.5 : 1);
      const beat = (v.tossT % 0.7) / 0.7;
      const kick = beat < 0.35 ? Math.sin((beat / 0.35) * Math.PI) : 0;
      v.rig.rotation.x = kick * 0.16;
      v.rig.position.y = v.y + kick * 0.035;
      v.foodHolder.position.y = v.pan.userData.foodY - 0.014 + kick * 0.05;
      v.foodHolder.rotation.y += dt * 3.2;
      const a = v.tossT * 5;
      v.spat.position.set(Math.cos(a) * 0.08, 0.1, Math.sin(a) * 0.08);
      v.spat.rotation.set(0, -a - 0.8, 0.75);
      v.puff -= dt;
      if (v.puff <= 0) { v.puff = 0.22; particles.emit('sizzle', new THREE.Vector3(v.x, v.y + 0.14, D.wokZ), { count: 2 }); }
    } else {
      v.rig.rotation.x *= 0.8;
      v.rig.position.y = v.y;
      v.foodHolder.position.y = v.pan.userData.foodY - 0.014;
      v.puff -= dt;
      if (v.puff <= 0 && (s.state === 'done' || s.state === 'burnt')) {
        const danger = s.state === 'burnt' || s.doneT > 0.62;
        v.puff = danger ? 0.3 : 0.45;
        particles.emit(danger ? 'smoke' : 'steam', new THREE.Vector3(v.x, v.y + 0.2, D.wokZ), { count: 1 });
      }
    }
  }

  function frame(state, dt) {
    time += dt;
    tweens.update(dt);
    if (set) for (const up of set.updaters) up(time, dt);
    if (b) {
      for (const up of b.updaters) up(time, dt);
      const fever = !!(state && state.fever > 0);
      feverK += ((fever ? 1 : 0) - feverK) * Math.min(1, dt * 3);
      if (state) {
        b.slots.forEach((v, i) => { const s = state.slots[i]; if (s) syncSlot(v, s, fever, dt); });
        for (const c of state.customers) {
          if (!c) continue;
          const a = b.actors.get(c.uid);
          if (!a || a.leaving || c.state !== 'waiting') continue;
          a.greet -= dt;
          setMood(a, a.greet > 0 ? 'happy' : c.patience > 0.5 ? 'neutral' : c.patience > 0.22 ? 'impatient' : 'angry');
        }
      } else {
        for (const v of b.slots) {
          v.level += (0.35 - v.level) * Math.min(1, dt * 6);
          if (v.flame.userData.setLevel) v.flame.userData.setLevel(v.level);
        }
      }
      for (const a of b.actors.values()) if (a.obj.userData.update) a.obj.userData.update(time, dt);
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

  function render() { renderer.render(scene, camera); }

  /* ---------------------------------------------------------------- hints */

  // Pulse a frame around the ingredient tray the player should tap next (null = none).
  function setHint(hint) {
    if (!b) return;
    const id = hint && hint.kind === 'ingredient' ? hint.id : null;
    if (id === b.hint) return;
    b.hint = id;
    if (b.hintRing) { b.world.remove(b.hintRing); b.hintRing.geometry.dispose(); b.hintRing.material.dispose(); b.hintRing = null; }
    const tr = id && b.trays.get(id);
    if (!tr) return;
    const w = D.trayW + 0.03, d = D.trayD + 0.03, t = 0.026;
    const shape = new THREE.Shape();
    const rr = (s, hw, hd, r) => { s.moveTo(-hw + r, -hd); s.lineTo(hw - r, -hd); s.quadraticCurveTo(hw, -hd, hw, -hd + r); s.lineTo(hw, hd - r); s.quadraticCurveTo(hw, hd, hw - r, hd); s.lineTo(-hw + r, hd); s.quadraticCurveTo(-hw, hd, -hw, hd - r); s.lineTo(-hw, -hd + r); s.quadraticCurveTo(-hw, -hd, -hw + r, -hd); };
    rr(shape, w / 2, d / 2, 0.05);
    const hole = new THREE.Path();
    rr(hole, w / 2 - t, d / 2 - t, 0.035);
    shape.holes.push(hole);
    const geo = new THREE.ShapeGeometry(shape, 6);
    geo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, fog: false }));
    ring.position.set(tr.x, D.counterY + D.trayH + 0.012, tr.z);
    ring.renderOrder = 4;
    b.hintRing = ring;
    b.world.add(ring);
  }

  /* -------------------------------------------------------------- picking */

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  // What is under a tap? -> { kind: 'slot'|'hold'|'ingredient', id } or null.
  // Tested against generous zones on the counter rather than exact meshes: fingers are fat.
  function pick(clientX, clientY) {
    if (!b) return null;
    const rect = canvas.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -(((clientY - rect.top) / rect.height) * 2 - 1));
    raycaster.setFromCamera(ndc, camera);
    const o = raycaster.ray.origin, d = raycaster.ray.direction;
    const at = (y) => { const t = (y - o.y) / d.y; return t > 0 ? [o.x + d.x * t, o.z + d.z * t] : null; };
    let best = null, bestScore = 1;
    const consider = (kind, id, score) => { if (score < bestScore) { bestScore = score; best = { kind, id }; } };
    const rim = at(D.counterY + 0.2);
    if (rim) for (const s of b.slots) consider('slot', s.id, Math.hypot(rim[0] - s.x, rim[1] - D.wokZ) / (D.wokR * 1.08));
    const top = at(D.counterY + 0.05);
    if (top) {
      b.holds.forEach((h, i) => consider('hold', i, Math.hypot(top[0] - h.x, top[1] - D.passZ) / (D.plateR * 1.35)));
      const halfW = D.counterW / 10, halfD = (D.trayZ[1] - D.trayZ[0]) / 2;
      for (const tr of b.trays.values()) {
        if (!tr.active) continue;
        consider('ingredient', tr.id, Math.max(Math.abs(top[0] - tr.x) / halfW, Math.abs(top[1] - tr.z) / (halfD * 1.04)));
      }
    }
    return best;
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
    } else if (parts[0] === 'slot') {
      const s = slotById(parts[1]);
      if (!s) return HIDDEN;
      p = project(s.x, s.y + 0.17, D.wokZ);
    } else if (parts[0] === 'hold') {
      const h = b.holds[Number(parts[1])];
      if (!h) return HIDDEN;
      p = project(h.x, D.counterY + 0.05, D.passZ);
    } else if (parts[0] === 'ingredient') {
      const tr = b.trays.get(parts[1]);
      if (!tr) return HIDDEN;
      p = project(tr.x, D.counterY + D.trayH, tr.z);
    } else return HIDDEN;
    p.s = scale;
    return p;
  }

  /* -------------------------------------------------------------- ambient */

  // Title-screen life: a few happy regulars at the counter, no game running.
  function setAmbient(on, types = ['uncle', 'auntie', 'student']) {
    if (!b) return;
    for (const a of b.ambient) removeActor(a);
    b.ambient = [];
    if (!on) return;
    const xs = customerXs(3);
    b.posX = xs;
    types.slice(0, 3).forEach((type, i) => {
      b.ambient.push(spawnCustomer({ uid: 9000 + i, type, pos: i, items: [] }, { ambient: true }));
    });
  }

  return {
    renderer, scene, camera,
    load, unload, resize, setView, setQuality, setStyle,
    frame, render, onEvent, setHint, pick, anchor, setAmbient,
    get scale() { return clamp(view.pxCounter / BASE_PX_PER_UNIT, 0.7, 1.7); },
    get info() { return renderer.info.render; },
    get loaded() { return !!b; },
  };
}
