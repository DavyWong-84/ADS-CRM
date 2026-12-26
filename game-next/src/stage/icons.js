// Small pictures of dishes and ingredients for the DOM overlay (order slips, recipe
// book), rendered from the same 3D models the game uses so they always match.
// A tiny second renderer draws each one once; the result is cached as a PNG data URL.
import THREE from '../three.js';
import { applyStyle, finishForStyle } from '../art/style.js';
import { getShading, contactShadow } from '../art/kit.js';
import * as Foods from '../art/foods.js';
import { tray } from '../art/cookware.js';
import { trayWidth } from '../art/dims.js';
import { BRIGHT } from '../upcoming.js';
import { dishPicture, ingredientPicture } from './foodpictures.js';

// data: the game's tables; ingredient pictures use the tray size of the venue that stocks them
export function createIcons({ size = 168, data = null } = {}) {
  const cache = new Map();
  let gl = null; // { renderer, scene, camera, style } created on first use
  const trayW = new Map();
  for (const stageDef of Object.values((data && data.STAGES) || {})) {
    for (const id of stageDef.trays) if (!trayW.has(id)) trayW.set(id, trayWidth(stageDef.trayCols || 5));
  }

  function ensure() {
    if (gl) return gl;
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(size, size, false);
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    // bright, even light: icons must read on paper. Never switch the shading model here,
    // that would invalidate the main scene's materials.
    const style = applyStyle({ scene, renderer }, getShading() === 'toon' ? 'toon' : 'day', { shadows: false });
    scene.background = null;
    scene.fog = null;
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
    gl = { renderer, scene, camera, style, canvas };
    return gl;
  }

  function shoot(obj, { elevation = 58, pad = 1.06, shadow = true } = {}) {
    const { renderer, scene, camera, style, canvas } = ensure();
    const holder = new THREE.Group();
    holder.add(obj);
    finishForStyle(holder, style);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(holder);
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    if (shadow) {
      const sh = contactShadow(s.x * 0.55, s.z * 0.55, 0.3);
      sh.position.set(c.x, box.min.y + 0.002, c.z);
      holder.add(sh);
    }
    scene.add(holder);
    const el = (elevation * Math.PI) / 180;
    // half-extent of the object as seen from the camera (width, and depth/height foreshortened)
    const half = Math.max(s.x / 2, (s.z * Math.sin(el) + s.y * Math.cos(el)) / 2) * pad;
    camera.left = -half; camera.right = half; camera.top = half; camera.bottom = -half;
    camera.updateProjectionMatrix();
    camera.position.set(c.x, c.y + Math.sin(el) * 5, c.z + Math.cos(el) * 5);
    camera.lookAt(c);
    renderer.render(scene, camera);
    const url = canvas.toDataURL('image/png');
    scene.remove(holder);
    holder.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    return url;
  }

  // A picture taken with a real camera, as the object asks for (userData.photo { fov, distance,
  // elevation }): the looks (art/looks.js).
  function portrait(obj) {
    const { renderer, scene, style, canvas } = ensure();
    const { fov, distance, elevation } = obj.userData.photo, el = (elevation * Math.PI) / 180;
    finishForStyle(obj, style);
    const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 20);
    camera.position.set(0, Math.sin(el) * distance, Math.cos(el) * distance);
    camera.lookAt(0, 0, 0);
    scene.add(obj);
    renderer.render(scene, camera);
    const url = canvas.toDataURL('image/png');
    scene.remove(obj);
    obj.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    return url;
  }

  const safe = (key, make, opts) => {
    if (cache.has(key)) return cache.get(key);
    let url = null;
    try { url = opts?.portrait ? portrait(make()) : shoot(make(), opts); } catch (e) { console.warn('[icons] ' + key + ': ' + (e && e.message)); }
    cache.set(key, url);
    return url;
  };

  return {
    // any object that carries its own camera (userData.photo), kept under `key`
    portrait: (key, make) => safe(key, make, { portrait: true }),
    // key = recipe id plus mods joined by '+', e.g. 'ckt+egg+spicy'
    dish(key) {
      const [recipe, ...mods] = String(key).split('+');
      if (BRIGHT) { const drawn = dishPicture(recipe, mods); if (drawn) return drawn; }
      const norm = [recipe, ...mods.sort()].join('+');
      return safe('dish:' + norm, () => Foods.dish(recipe, Object.fromEntries(mods.map((m) => [m, true])), 7));
    },
    // shown in its steel tray, exactly as it sits on the counter: pale food (rice noodles,
    // bean sprouts) would vanish on the paper of an order slip without it
    ingredient(id) {
      if (BRIGHT) { const drawn = ingredientPicture(id); if (drawn) return drawn; }
      // an ingredient with a name tag has a ground of its own (basket, ice, plate): drawn without
      // the tray it fills the whole picture
      if (data && data.INGREDIENTS[id]?.tag) return safe('ing:' + id, () => Foods.pile(id, { w: 0.41, d: 0.33 }), { elevation: 66, pad: 1.0, shadow: false });
      return safe('ing:' + id, () => {
        const box = tray({ w: trayW.get(id) }), holder = new THREE.Group();
        const food = Foods.pile(id, { w: box.userData.innerW, d: box.userData.innerD });
        food.position.y = box.userData.foodY;
        holder.add(box, food);
        return holder;
      }, { elevation: 64, pad: 1.02, shadow: false });
    },
    // Draw everything a stage can show up front (in small batches so the page stays alive).
    async warm({ data, stageDef, onProgress }) {
      const keys = [];
      for (const rid of stageDef.recipes) {
        const mods = Object.keys(data.RECIPES[rid].mods || {});
        for (let mask = 0; mask < 1 << mods.length; mask++) {
          keys.push(['dish', [rid, ...mods.filter((_, i) => mask & (1 << i))].join('+')]);
        }
      }
      for (const id of stageDef.trays) keys.push(['ingredient', id]);
      for (let i = 0; i < keys.length; i++) {
        this[keys[i][0]](keys[i][1]);
        if (onProgress) onProgress((i + 1) / keys.length);
        if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0));
      }
    },
    // Free the extra WebGL context once everything needed has been drawn.
    release() {
      if (!gl) return;
      gl.style.dispose();
      gl.renderer.dispose();
      gl.renderer.forceContextLoss();
      gl = null;
    },
  };
}
