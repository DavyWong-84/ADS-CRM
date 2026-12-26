// The player's shop seen from the street: the picture behind the title, in the window over the
// map and on the 我的店 page. A scene, a camera and a light of its own on the stage's renderer;
// what stands in it comes from art/front/front.js.
//
// It is framed for a rectangle of the screen (`frameIn`), the window the overlay leaves free,
// and fills the canvas around it. The camera always looks from the same side at the same angle.
import THREE from '../three.js';
import { applyStyle } from '../art/style.js';
import { buildFront, VENUE_DECOR } from '../art/front/front.js';
import { createParticles } from '../art/fx.js';
import { createTweens, ease } from './tween.js';

const AZ = 26 * Math.PI / 180, EL = 11.5 * Math.PI / 180;
const HALF = Math.tan(12 * Math.PI / 180);    // half the height of the 3:4 picture at distance 1
const PICTURE = 3 / 4;
const SEEN_H = 0.8;                            // height of the picture's subject in picture widths
// The window over the map is low and wide: closer to the shop itself, less of the roofs above it.
const MAP_SHOT = { w: 0.8, y: 0.8, seenH: 0.7 };   // of the picture's own width and height
const NEAREST = 7;                             // metres: a close-up stays clear of the people in front
// Close-ups from nearer (d, metres), so that the camera is past what hangs in front, from another
// height (el, degrees) or aimed dy beside it: 酒楼's lamps hang behind a beam, its main wall behind the lamp.
const CLOSE_UPS = {
  'restaurant-3': { d: 2.4, el: -8 },
  'restaurant-9': { d: 5, dy: -0.2 },
};
const SPARKS = 2.5;                            // seconds the smoke and sparks of a landing take
const COMPILE_MS = 8000;                        // the longest wait for the shaders
const STILL = 1 / 15;                          // seconds between pictures when only small things move

const distanceFor = (w) => Math.max(NEAREST, w / PICTURE / 2 / HALF);
const rad = (degrees) => degrees * Math.PI / 180;

export function createShopfront({ renderer }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 160);
  const tweens = createTweens();
  const particles = createParticles({ max: 128 });
  scene.add(particles.object);

  let front = null, style = null, baseLight = null;   // baseLight: of the style alone, before front.light
  let standing = null;                         // what is built: { stage, look, decor } (decor = the versions hanging now)
  let ticket = 0;                              // of the latest show()
  let building = null;                         // what is being put up: { state, stale, done }; stale = no longer asked for
  let compiling = Promise.resolve();
  let size = { w: 1, h: 1 }, rect = { x: 0, y: 0, w: 1, h: 1 }, look = 'shop', clip = false, foot = 0;
  const pose = { x: 0, y: 3, z: 0, w: 7, d: 16, az: AZ, el: EL, ppu: 50, cx: 0, cy: 0 };    // where the camera is now
  let camTween = null, shadowsDirty = false, time = 0, sparksUntil = 0, due = 0, shadows = true;
  const landing = new Map();                   // prize id -> the tween of its landing

  /* ------------------------------------------------------------ building */

  // Can shop a be turned into b by swapping its own decorations? Those of other venues are part
  // of the building.
  function sameHouse(a, b) {
    if (!a || a.stage !== b.stage || (a.look ?? '') !== (b.look ?? '')) return false;
    return Object.keys({ ...a.decor, ...b.decor }).every((id) => VENUE_DECOR[b.stage].includes(id) || a.decor[id] === b.decor[id]);
  }

  /**
   * Shows the shop as `state` describes it (art/front/front.js; `look` = the name of the boss's
   * outfit, so that a change of clothes is noticed). Resolves to false when a later call took over.
   * Taps while a shop is being put up do not start it again; one that nobody wants any more stops.
   */
  async function show(state) {
    const mine = ++ticket;
    if (!building || !sameHouse(building.state, state)) {
      if (building) building.stale = true;
      building = sameHouse(standing, state) ? null : putUp(state);
    }
    if (building) {
      try { await building.done; } catch (e) {
        if (mine !== ticket) return false;
        building = null;
        throw e;
      }
      if (mine !== ticket) return false;
      building = null;
    }
    for (const id of Object.keys(front.focus)) if (standing.decor[id] !== state.decor[id]) setDecor(id, state.decor[id] ?? null);
    return true;
  }

  function putUp(state) {
    const job = { state, stale: false, done: null };
    job.done = build(job);
    job.done.catch(() => {});                  // a job that was overtaken has nobody waiting for it
    return job;
  }

  async function build(job) {
    const { state } = job, rest = () => new Promise((r) => setTimeout(r));
    const next = await buildFront(state, { breathe: async () => { await rest(); if (job.stale) throw new Error('no longer asked for'); } });
    await compiling;                           // three.js still looks at the materials of the one before
    if (job.stale) { next.dispose(); return; }
    clear();
    front = next;
    standing = { stage: state.stage, look: state.look ?? '', decor: { ...state.decor } };
    const { cam } = front;
    style = applyStyle({ scene, renderer }, front.style, { bounds: Math.max(5.5, cam.w * 0.85), center: [cam.x, 0, 0], shadows, shadowSize: 2048 });
    baseLight = { hemi: style.hemi.intensity, key: style.key.intensity };
    lightUp();
    if (front.light.keyPos) style.key.position.set(cam.x + front.light.keyPos[0], front.light.keyPos[1], front.light.keyPos[2]);
    front.sky.wrapS = THREE.MirroredRepeatWrapping;
    scene.background = front.sky;
    scene.fog = new THREE.Fog(front.fog, 1, 100);
    scene.add(front.root);
    hangSky();
    shadowsDirty = true;
    goTo(true);
    // its shaders are made ready first, so that the menus do not stand still at the first picture
    compiling = Promise.race([renderer.compileAsync(scene, camera).catch(() => {}), new Promise((r) => setTimeout(r, COMPILE_MS))]);
    await compiling;
  }

  // More decorations, more light: front.light follows every setDecor().
  function lightUp() {
    style.hemi.intensity = baseLight.hemi * front.light.hemi;
    style.key.intensity = baseLight.key * front.light.key;
  }

  /** Is this what stands here already (nothing to build)? */
  const shows = (state) => sameHouse(standing, state);

  function clear() {
    tweens.clear();
    camTween = null;
    landing.clear();
    if (!front) return;
    scene.remove(front.root);
    for (const { object } of front.inSky) scene.remove(object);
    front.dispose();
    style.dispose();
    front = style = standing = null;
  }

  // The moon and the fireworks are placed by where they appear in the picture (-1..1).
  function hangSky() {
    const { cam } = front, view = new THREE.PerspectiveCamera(24, PICTURE, 1, 160);
    aim(view, { x: cam.x, y: cam.y, z: cam.z || 0, d: distanceFor(cam.w), az: AZ, el: EL });
    for (const { object, u, v, d } of front.inSky) {
      const ray = new THREE.Vector3(u, v, 0.5).unproject(view).sub(view.position).normalize();
      object.position.copy(view.position).addScaledVector(ray, d);
      object.quaternion.copy(view.quaternion);
      scene.add(object);
    }
  }

  /* -------------------------------------------------------------- camera */

  function aim(cam, { x, y, z, d, az, el }) {
    cam.position.set(x + d * Math.sin(az) * Math.cos(el), y + d * Math.sin(el), z + d * Math.cos(az) * Math.cos(el));
    cam.lookAt(x, y, z);
    cam.updateMatrixWorld();
  }

  // Where the camera has to stand to show `look` in the window.
  function poseFor() {
    const map = look === 'map', at = front.focus[look] || front.cam, h = rect.h - foot, near = CLOSE_UPS[look] || {};
    const w = at.w * (map ? MAP_SHOT.w : 1), y = at.y * (map ? MAP_SHOT.y : 1) + (near.dy || 0);
    return { x: at.x, y, z: at.z || 0, w, d: near.d || distanceFor(w), az: AZ, el: near.el === undefined ? EL : rad(near.el), ppu: Math.min(rect.w / w, h / (w * (map ? MAP_SHOT.seenH : SEEN_H))), cx: rect.x + rect.w / 2, cy: rect.y + h / 2 };
  }

  function applyPose() {
    const { w, h } = size;
    camera.fov = 2 * Math.atan(h / 2 / pose.ppu / pose.d) * 180 / Math.PI;
    camera.aspect = w / h;
    // the subject sits in the middle of the window, not of the screen: shift the picture, not the camera
    camera.setViewOffset(w, h, w / 2 - pose.cx, h / 2 - pose.cy, w, h);
    aim(camera, pose);
    scene.fog.near = pose.d + 6;
    scene.fog.far = pose.d + front.fogFar;
    // the painted sky belongs to the 3:4 picture around the subject; beyond it its edge goes on
    const ph = pose.ppu * pose.w / PICTURE, pw = pose.ppu * pose.w, sky = scene.background;
    sky.repeat.set(w / pw, h / ph);
    sky.offset.set((pw / 2 - pose.cx) / pw, 1 - (h - pose.cy + ph / 2) / ph);
    sky.updateMatrix();
  }

  function goTo(immediate) {
    if (!front) return;
    tweens.cancel(camTween);
    const from = { ...pose }, to = poseFor();
    due = 0;
    if (immediate) { Object.assign(pose, to); applyPose(); return; }
    camTween = tweens.add({ dur: 0.9, easing: ease.inOut, update: (e) => {
      for (const k of Object.keys(pose)) pose[k] = from[k] + (to[k] - from[k]) * e;
      applyPose();
    } });
  }

  /**
   * The window in CSS px of the canvas, and what it shows: 'shop', 'map' (the shop from nearer)
   * or the id of a decoration. foot: px at the bottom of the window that something else covers.
   * clip: the overlay hides everything outside the window, so only the window is drawn.
   */
  function frameIn(window, what = 'shop', { immediate = false, clip: only = false, foot: covered = 0 } = {}) {
    rect = window;
    foot = covered;
    look = what;
    clip = only;
    goTo(immediate);
  }

  function resize(w, h, dpr) {
    size = { w: Math.max(1, w), h: Math.max(1, h) };
    particles.setViewport(size.h, dpr);
    goTo(true);
  }

  /* --------------------------------------------------------- decorations */

  // Hang another version of a decoration (null = none). With `drop` it comes down from above, lands
  // with a bounce and a few sparks, and the one it replaces goes up in smoke. Resolves when it hangs.
  function setDecor(id, version, { drop = false } = {}) {
    if (!front || !(id in front.focus)) return Promise.resolve();
    tweens.cancel(landing.get(id));
    const object = front.setDecor(id, version);
    if (version === null) delete standing.decor[id]; else standing.decor[id] = version;
    lightUp();
    shadowsDirty = true;
    due = 0;
    if (!object || !drop) return Promise.resolve();
    const at = front.focus[id], spot = new THREE.Vector3(at.x, at.y, at.z || 0), y = object.position.y, fallFrom = at.w * 0.9;
    particles.emit('poof', spot, { count: 10, scale: 2 });
    sparksUntil = time + SPARKS;
    object.visible = false;
    return new Promise((resolve) => {
      landing.set(id, tweens.add({
        dur: 0.7, delay: 0.25, easing: ease.linear,
        update: (e, k) => {
          object.visible = true;
          object.position.y = y + fallFrom * (k < 0.6 ? 1 - (k / 0.6) ** 2 : 0.05 * Math.sin(((k - 0.6) / 0.4) * Math.PI));
          shadowsDirty = true;
        },
        done: () => {
          object.position.y = y;
          for (const [dx, dy] of [[0, 0], [-0.3, 0.2], [0.3, 0.2]]) particles.emit('sparkle', spot.clone().add(new THREE.Vector3(dx * at.w, dy * at.w, 0.2)), { count: 12, scale: 1.8 });
          sparksUntil = time + SPARKS;
          resolve();
        },
      }));
    });
  }

  /* --------------------------------------------------------------- frame */

  /** Returns true when the picture has changed enough to be drawn again. */
  function frame(dt) {
    if (!front) return false;
    time += dt;
    due -= dt;
    const busy = tweens.count > 0 || time < sparksUntil;
    tweens.update(dt);
    particles.update(dt);
    if (!busy && due > 0) return false;
    due = STILL;
    front.update(dt, time);
    return true;
  }

  function render() {
    if (!front) { renderer.setClearColor(0x1b1535); renderer.clear(); return; }
    // nothing but a new decoration moves a shadow: the shadow map is drawn when one arrives
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = shadowsDirty;
    shadowsDirty = false;
    if (clip) {
      renderer.setScissor(rect.x, size.h - rect.y - rect.h, rect.w, rect.h);
      renderer.setScissorTest(true);
    }
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    renderer.shadowMap.autoUpdate = true;
  }

  return {
    show, shows, clear, frameIn, resize, setDecor, frame, render,
    setShadows(on) {
      shadows = on;
      if (style) style.key.castShadow = on;
      scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
      shadowsDirty = true;
    },
    restore() {                                 // after a lost WebGL context, see stage.js
      if (style) style.refreshEnv();
      scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
      shadowsDirty = true;
    },
    get ready() { return !!front; },
    get scene() { return scene; },
    get standing() { return standing; },
  };
}
