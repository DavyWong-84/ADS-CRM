// 一锅端, the player's own shop as it stands in the street: one place that grows from the stall
// to the 酒楼, with the prizes its owner has earned. buildFront() makes the shop of one venue in
// any state for the live game; the pictures of the four venues are in hawker.js, kopitiam.js,
// daichow.js and restaurant.js.
//
// How it is kept light: what never changes is packed into a few meshes; each of the venue's own
// three prizes is one object with everything that belongs to it; what comes and goes with the
// number of prizes (the queue, the ware on the counter, strings of lights) is one more. The
// real lights are always the same few, only their strength changes, so that no shader has to be
// made anew when a prize arrives.
import { THREE, group } from './shape.js';
import { pack, softMap } from './pack.js';
import { skyTexture, starsAbove } from './sky.js';
import { glimmer } from './life.js';
import { DECOR_NAMES } from './names.js';
import { hawker } from './hawker.js';
import { kopitiam } from './kopitiam.js';
import { daichow } from './daichow.js';
import { restaurant } from './restaurant.js';

const VENUES = { hawker, kopitiam, daichow, restaurant };

/** The three prizes of every venue, in the order in which they are earned. */
export const VENUE_DECOR = Object.fromEntries(Object.keys(VENUES).map((s) => [s, [3, 6, 9].map((n) => `${s}-${n}`)]));

/** What the versions of a prize are called: ['手写木牌', '灯箱招牌', '霓虹灯招牌']. */
export const decorNames = (id) => DECOR_NAMES[id].versions;

/** Every character painted on something here, for fontsReady(). */
export const TEXT = '一锅端炒粿条大炒茶室酒楼福来街吉屋出租同安药行美丽理发新光洋服顺发杂货布庄钟表六月星期日18宜开市忌打烊'
  + '咖啡拉茶咖椰吐司云吞面橘猫汽水牙饼干香脆松化冰米苏奶油椰子杏仁糕点清蒸鱼甘香蟹参巴虾肉骨茶活海鲜生猛斤小夜宵年有余生意兴隆费·RM0123456789./';

const kept = (material) => material.userData.kitKind || material.name === 'halo'; // shared: never disposed
function discard(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (!o.material || kept(o.material)) return;
    if (o.material.map && o.material.map !== softMap()) o.material.map.dispose();
    o.material.dispose();
  });
  root.removeFromParent();
}

/**
 * state = { stage, decor: { 'hawker-3': 0 | 1 | 2, ... }, boss?: () => THREE.Object3D }
 * decor holds all prizes the player owns in every venue; a front uses the ones that show there.
 * breathe is awaited between building steps so that the page stays alive.
 * The result is described at its end.
 */
export async function buildFront(state, { breathe = async () => {} } = {}) {
  const venue = VENUES[state.stage], look = venue.look, own = VENUE_DECOR[state.stage], have = {};
  for (const [id, v] of Object.entries(state.decor || {})) if (v !== null && v !== undefined) have[id] = v;
  const root = group([], null, 'front-' + state.stage);
  const scene = await venue(have, state.boss ? state.boss() : null, breathe);
  root.add(pack(scene.still));
  await breathe();

  // the prizes, or what stands in their place
  const standing = {};
  function hang(id) {
    if (standing[id]) { discard(standing[id].object); discard(standing[id].base); }
    delete standing[id];
    const object = scene.prize(id, id in have ? have[id] : null, have);
    if (!object) return null;
    const moves = [], base = group([], null, 'base-' + id);
    object.updateMatrixWorld(true);
    for (const o of [...object.children]) if (o.userData.stays) base.attach(o);
    root.add(pack(base));
    object.traverse((o) => { if (o.userData.update) moves.push(o.userData.update); });
    const p = object.position.clone(), q = object.quaternion.clone(), s = object.scale.clone();
    object.position.set(0, 0, 0); object.quaternion.identity(); object.scale.setScalar(1);
    pack(object);
    object.position.copy(p); object.quaternion.copy(q); object.scale.copy(s);
    moves.push(glimmer(object, id.length + have[id]));
    root.add(object);
    standing[id] = { object, base, moves };
    return id in have ? object : null;
  }
  for (const id of own) { hang(id); await breathe(); }

  // what comes and goes with their number
  let extras = null, extrasKey = null;
  function dress() {
    const [key, make, arrange] = scene.extras(own.filter((id) => id in have).length, have);
    if (arrange) arrange();
    if (key === extrasKey) return;
    if (extras) discard(extras);
    root.add(extras = pack(make()));
    extrasKey = key;
  }
  dress();
  await breathe();

  const lamps = scene.lamps(have).map(() => new THREE.PointLight(0xffffff, 0, 1, 1.5));
  root.add(...lamps);
  const light = {};
  function shine() {
    scene.lamps(have).forEach(([color, strength, reach, x, y, z], i) => { const l = lamps[i]; l.color.set(color); l.intensity = strength; l.distance = reach; l.position.set(x, y, z); });
    Object.assign(light, scene.light(have));
    if (scene.sky) scene.sky(have);
  }
  shine();

  for (const [o] of scene.alive) root.add(o);
  root.updateMatrixWorld(true);

  const inSky = scene.inSky ? [...scene.inSky] : [];
  if (look.when !== 'morning') inSky.push({ object: starsAbove(), u: 0, v: 1, d: 90 });
  const sky = skyTexture(look.when, look.hill);

  return {
    root, sky, inSky, light,
    style: look.style, fog: look.fog, fogFar: look.fogFar, cam: look.cam,
    focus: venue.focus,

    /** Another version of one of this venue's own prizes, or none (null). Returns the new object, already in the scene. */
    setDecor(id, version = null) {
      if (!own.includes(id)) throw new Error(`front: ${id} does not belong to ${state.stage}`);
      if (version === null) delete have[id]; else have[id] = version;
      const object = hang(id);
      dress();
      shine();
      root.updateMatrixWorld(true);
      return object;
    },

    /** Small life; nothing depends on it being called, and nothing that casts a visible shadow goes far. */
    update(dt, time) {
      for (let i = 0; i < scene.alive.length; i++) { const a = scene.alive[i]; if (a[1]) a[1](a[0], time); else a[0].userData.update(time, dt); }
      if (scene.move) scene.move(time);
      for (let i = 0; i < own.length; i++) { const s = standing[own[i]]; if (s) for (let k = 0; k < s.moves.length; k++) s.moves[k](time); }
    },

    dispose() {
      discard(root);
      for (const { object } of inSky) discard(object);
      sky.dispose();
    },
  };
}
