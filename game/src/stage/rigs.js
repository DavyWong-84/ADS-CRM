// The cooking stations of the cooking row. Each kind of station is a "rig": its
// hardware on the counter, the place where its food appears, its fire and its small
// animation. The stage treats them all alike through the object createRig returns.
import THREE from '../three.js';
import { D } from '../art/dims.js';
import { BRIGHT } from '../upcoming.js';
import { wok, burner, spatula } from '../art/cookware.js';
import { burnerFlame } from '../art/fx.js';
import { soupPot, toastGrill, drinkBar } from '../art/kopiware.js';
import { claypotStove, steamer } from '../art/daiware.js';
import { roaster, platterStand } from '../art/restoware.js';

/**
 * @typedef {object} Rig
 * @property {number} x  centre of the food (world)
 * @property {number} z
 * @property {number} inY    height at which a flying ingredient lands
 * @property {number} topY   height at which steam rises and from which a finished dish leaves
 * @property {THREE.Object3D} node        what shakes when a tap is refused
 * @property {THREE.Group} foodHolder     the stage puts the station's food model in here
 * @property {{y: number, r?: number, hw?: number, hd?: number, x: number, z: number}} zone
 *           tap zone on the horizontal plane at height y: a circle (r) or a rectangle (hw, hd)
 * @property {(level: number) => void} fire   0.35 idle, 1 cooking, 1.6 镬气全开
 * @property {(cooking: boolean, fever: boolean, dt: number) => boolean|void} animate  called every frame; true = what was tossed has just come down
 * @property {() => void} [jolt]              something fell in: the pan dips and swings back
 * @property {() => void} rest                back to the neutral pose
 * @property {{start: string, tick: string, every: number}|null} fx  particles while cooking
 * @property {object} [foodOpts]  extra options for this station's food model
 */

const TOSS_EVERY = 0.86, FOOD_SIZE = 1.2;

// Gas burner with a wok that is tossed while it cooks.
function wokRig({ x, z, add, statics, makeWok = wok, size = 1 }) {
  const bur = burner();
  bur.position.set(x, D.counterY, z);
  bur.scale.setScalar(size);
  statics.add(bur);
  const flame = add(burnerFlame({ r: bur.userData.flameR }), x, D.counterY + bur.userData.flameY * size, z);
  flame.scale.setScalar(size);
  const node = new THREE.Group();
  node.scale.setScalar(size);
  const pan = makeWok();
  const foodHolder = new THREE.Group(), tossed = new THREE.Group();      // the stage squashes the holder, the toss moves what it hangs in
  const foodY = pan.userData.foodY - 0.014 + (BRIGHT ? 0.012 : 0);
  tossed.position.y = foodY;
  tossed.scale.setScalar(BRIGHT ? FOOD_SIZE : 1);
  tossed.add(foodHolder);
  const spat = spatula();
  spat.visible = false;
  node.add(pan, tossed, spat);
  const y = D.counterY + bur.userData.wokY * size;
  add(node, x, y, z);
  let tossT = 0, dip = 0, swing = 0, up = false;
  return {
    x, z, inY: y + 0.1 * size, topY: y + 0.2 * size, node, foodHolder, size,
    zone: { x, z, y: D.counterY + 0.2 * size, r: D.wokR * 1.08 * size },
    fx: { start: 'sizzle', tick: 'sizzle', every: 0.22 },
    fire: (level) => flame.userData.setLevel(level),
    jolt() { swing -= 1.1; },
    animate(cooking, fever, dt) {
      spat.visible = cooking;
      // the dip of whatever fell in: a stiff spring
      swing += (-dip * 420 - swing * 17) * Math.min(dt, 0.033);
      dip += swing * Math.min(dt, 0.033);
      if (!cooking) {
        node.rotation.x *= 0.8;
        node.position.y = y + dip * size;
        tossed.position.y = foodY;
        tossed.rotation.x = 0;
        up = false;
        return false;
      }
      // toss: the pan is jerked up, the food leaves it, turns over in the air and falls back
      tossT += dt * (fever ? 1.5 : 1);
      const beat = (tossT % TOSS_EVERY) / TOSS_EVERY;
      const kick = beat < 0.3 ? Math.sin((beat / 0.3) * Math.PI) : 0, air = beat > 0.1 && beat < 0.62 ? (beat - 0.1) / 0.52 : 0;
      node.rotation.x = kick * 0.24;
      node.position.y = y + (kick * 0.05 + dip) * size;
      tossed.position.y = foodY + Math.sin(air * Math.PI) * 0.21;
      tossed.position.z = -Math.sin(air * Math.PI) * 0.05;
      tossed.rotation.x = -Math.sin(air * Math.PI * 2) * 0.5;
      foodHolder.rotation.y += dt * 3.2;
      const a = tossT * 5;
      spat.position.set(Math.cos(a) * 0.1, 0.1, Math.sin(a) * 0.1);
      spat.rotation.set(0, -a - 0.8, 0.75);
      const landed = up && air === 0;
      up = air > 0;
      if (landed) swing -= 0.5;
      return landed;
    },
    rest() { tossT = 0; up = false; node.rotation.set(0, 0, 0); tossed.rotation.x = 0; tossed.position.set(0, foodY, 0); foodHolder.rotation.y = 0; },
  };
}

// just inside the stock pot's wall (the pot shows 0.214 of stock)
const POT_BROTH_R = 0.212;

// Stock pot on the same gas burner: things bob in the simmering stock.
function potRig({ x, z, add, statics }) {
  const bur = burner();
  bur.position.set(x, D.counterY, z);
  statics.add(bur);
  const pot = soupPot();
  const info = pot.userData;
  const flame = add(burnerFlame({ r: bur.userData.flameR, wokR: D.potR, rimY: info.flameRimY }), x, D.counterY + bur.userData.flameY, z);
  const node = new THREE.Group();
  const foodHolder = new THREE.Group();
  foodHolder.position.y = info.foodY;
  node.add(pot, foodHolder);
  const y = D.counterY + info.seatY;
  add(node, x, y, z);
  let t = 0;
  return {
    x, z, inY: y + info.foodY + 0.04, topY: y + info.rimY + 0.04, node, foodHolder,
    zone: { x, z, y: y + info.rimY, hw: D.stationW / 2 + 0.02, hd: D.stationD / 2 + 0.04 },
    fx: { start: 'steam', tick: 'steam', every: 0.3 },
    // the food brings its own broth: wide enough to cover the pot's plain stock to the wall
    foodOpts: { liquidR: POT_BROTH_R },
    fire: (level) => flame.userData.setLevel(level),
    animate(cooking, fever, dt) {
      if (pot.userData.update) pot.userData.update(t, dt);
      if (!cooking) { foodHolder.position.y = info.foodY; return; }
      t += dt * (fever ? 1.6 : 1);
      foodHolder.position.y = info.foodY + Math.sin(t * 7) * 0.003;
      foodHolder.rotation.y += dt * 0.5;
    },
    rest() { foodHolder.rotation.y = 0; },
  };
}

// Charcoal toast grill: its own coals are the fire.
function grillRig({ x, z, add }) {
  const grill = toastGrill();
  const info = grill.userData;
  const foodHolder = new THREE.Group();
  foodHolder.position.y = info.rackY;
  const node = new THREE.Group();
  node.add(grill, foodHolder);
  add(node, x, D.counterY, z);
  let t = 0;
  const rack = D.counterY + info.rackY;
  return {
    x, z, inY: rack + 0.05, topY: rack + 0.12, node, foodHolder,
    zone: { x, z, y: rack, hw: D.stationW / 2 + 0.02, hd: D.stationD / 2 + 0.04 },
    fx: { start: 'sizzle', tick: 'ember', every: 0.4 },
    fire: (level) => info.setLevel(level),
    animate(cooking, fever, dt) { t += dt; if (info.update) info.update(t, dt); },
    rest() {},
  };
}

// Drinks tray: nothing cooks here, a drink is handed out as soon as it is complete.
function barRig({ x, z, add }) {
  const bar = drinkBar();
  const info = bar.userData;
  const foodHolder = new THREE.Group();
  foodHolder.position.set(info.cupX || 0, info.topY, info.cupZ || 0);
  const node = new THREE.Group();
  node.add(bar, foodHolder);
  add(node, x, D.counterY, z);
  let t = 0;
  const top = D.counterY + info.topY;
  return {
    x: x + (info.cupX || 0), z: z + (info.cupZ || 0), inY: top + 0.12, topY: top + 0.2, node, foodHolder,
    zone: { x, z, y: top + 0.08, hw: D.stationW / 2 + 0.02, hd: D.stationD / 2 + 0.04 },
    fx: null,
    fire() {},
    animate(cooking, fever, dt) { t += dt; if (info.update) info.update(t, dt); },
    rest() {},
  };
}

// Claypot on a small charcoal stove: slow, and its own coals are the fire.
function claypotRig({ x, z, add }) {
  const stove = claypotStove();
  const info = stove.userData;
  const foodHolder = new THREE.Group();
  foodHolder.position.y = info.foodY;
  const node = new THREE.Group();
  node.add(stove, foodHolder);
  add(node, x, D.counterY, z);
  let t = 0;
  const rim = D.counterY + info.rimY;
  return {
    x, z, inY: D.counterY + info.foodY + 0.05, topY: rim + 0.06, node, foodHolder,
    zone: { x, z, y: rim, hw: D.smallStationW / 2 + 0.02, hd: D.stationD / 2 + 0.04 },
    fx: { start: 'steam', tick: 'steam', every: 0.35 },
    fire: (level) => info.setLevel(level),
    animate(cooking, fever, dt) { t += dt; info.update(t, dt); },
    rest() {},
  };
}

// Bamboo steamer: the lid goes on while it steams and lifts to show what is inside.
function steamerRig({ x, z, add }) {
  const unit = steamer();
  const info = unit.userData;
  const foodHolder = new THREE.Group();
  foodHolder.position.y = info.foodY;
  const node = new THREE.Group();
  node.add(unit, foodHolder);
  add(node, x, D.counterY, z);
  info.setLid(1, true);
  let t = 0;
  const rim = D.counterY + info.rimY;
  return {
    x, z, inY: D.counterY + info.foodY + 0.06, topY: rim + 0.1, node, foodHolder,
    zone: { x, z, y: rim, hw: D.smallStationW / 2 + 0.02, hd: D.stationD / 2 + 0.04 },
    fx: { start: 'steam', tick: 'steam', every: 0.22 },
    fire: (level) => info.setLevel(level),
    animate(cooking, fever, dt) {
      t += dt;
      info.setLid(cooking ? 0 : 1);
      info.update(t, dt);
    },
    rest() {},
  };
}

const TURN = Math.PI * 2;

// Charcoal roaster: the meat turns on a spit over the coals while it roasts.
function roasterRig({ x, z, add }) {
  const unit = roaster();
  const info = unit.userData;
  const foodHolder = new THREE.Group();
  foodHolder.position.y = info.spitY;
  const node = new THREE.Group();
  node.add(unit, foodHolder);
  add(node, x, D.counterY, z);
  let t = 0, spin = 0;
  const axis = D.counterY + info.spitY;
  return {
    x, z, inY: axis + D.roastR + 0.03, topY: axis + D.roastR + 0.08, node, foodHolder,
    zone: { x, z, y: axis, hw: D.smallStationW / 2 + 0.02, hd: D.stationD / 2 + 0.04 },
    fx: { start: 'sizzle', tick: 'ember', every: 0.4 },
    fire: (level) => info.setLevel(level),
    animate(cooking, fever, dt) {
      t += dt;
      // the spit turns while it roasts and comes to rest with the roast's best side up
      if (cooking) spin += dt * (fever ? 2.6 : 1.7);
      else spin += (Math.round(spin / TURN) * TURN - spin) * Math.min(1, dt * 8);
      foodHolder.rotation.x = spin;
      info.setSpin(spin);
      info.update(t, dt);
    },
    rest() { spin = 0; foodHolder.rotation.x = 0; info.setSpin(0); },
  };
}

// Cold platter stand: nothing cooks here. The platter turns slowly while a dish is being
// arranged on it, which also shows the player that this station is in use.
function platterRig({ x, z, add }) {
  const stand = platterStand();
  const info = stand.userData;
  const foodHolder = new THREE.Group();
  foodHolder.position.y = info.foodY;
  const node = new THREE.Group();
  node.add(stand, foodHolder);
  add(node, x, D.counterY, z);
  let t = 0, spin = 0;
  const top = D.counterY + info.foodY;
  return {
    x, z, inY: top + 0.1, topY: top + 0.18, node, foodHolder,
    zone: { x, z, y: top + 0.04, hw: D.smallStationW / 2 + 0.02, hd: D.stationD / 2 + 0.04 },
    fx: null,
    fire() {},
    animate(cooking, fever, dt) {
      t += dt;
      if (foodHolder.children.length) spin += dt * 0.4;
      foodHolder.rotation.y = spin;
      info.setSpin(spin);
      if (info.update) info.update(t, dt);
    },
    rest() {},
  };
}

const RIGS = {
  wok: wokRig, pot: potRig, grill: grillRig, bar: barRig, claypot: claypotRig, steamer: steamerRig,
  roaster: roasterRig, platter: platterRig,
};

/**
 * Build one station.
 * @param {string} type  key of data.STATIONS
 * @param {{x: number, z: number, add: Function, statics: THREE.Group}} ctx  x, z = centre of the
 *        station on the counter; add(obj, x, y, z) puts an animated object into the level; statics collects
 *        hardware that never moves (the caller bakes it into one mesh)
 * @returns {Rig}
 */
export function createRig(type, ctx) {
  const make = RIGS[type];
  if (!make) throw new Error(`rigs: unknown station "${type}"`);
  return make(ctx);
}
