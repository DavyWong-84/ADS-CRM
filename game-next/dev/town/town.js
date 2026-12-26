// The whole street: what always stands there, the four lots in any state, light, camera, and the
// last touch on the picture (soft glow round the lights).
import { THREE, C, rng, part, group, glow, fontsReady, quad, sph, mix } from '../../src/art/front/shape.js';
import { applyStyle } from '../../src/art/style.js';
import { pack } from '../../src/art/front/pack.js';
import { TEXT } from '../../src/art/front/front.js';
import { PIC, S, EL, SIN, COS, LOTS, ground, roadLine, fromLot, YAW } from './plan.js';
import { paintGround, paintLight, groundPlane, kerbs, floors } from './ground.js';
import { scenery } from './scenery.js';
import { lot } from './shops.js';

const IDS = Object.keys(LOTS), LAMPS = 3;

export async function town(canvas) {
  await fontsReady(TEXT);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, alpha: false });
  const scene = new THREE.Scene(), style = applyStyle({ scene, renderer }, 'night', { bounds: 46, center: [0, 0, 6], shadowSize: 4096 });
  scene.fog = new THREE.Fog(0x5a4396, 138, 190); scene.background = new THREE.Color(0x2a2358);
  scene.environmentIntensity = 0.75;
  const { key, fill, hemi } = style;
  // early night: a violet sky, the last rose light from the left, a cool edge from the right
  hemi.color.set(0xa79cff); hemi.groundColor.set(0x8a5a58); hemi.intensity = 0.88;
  key.color.set(0xffc9a4); key.intensity = 1.3; key.position.set(-26, 46, 6 + 30); key.target.position.set(0, 0, 6);
  Object.assign(key.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 140 }); key.shadow.camera.updateProjectionMatrix(); key.shadow.normalBias = 0.05; key.shadow.radius = 2.5;
  fill.color.set(0x8f8cff); fill.intensity = 0.8; fill.position.set(30, 22, 6 - 14); fill.target.position.set(0, 0, 6);

  const camera = new THREE.OrthographicCamera(-PIC.w / 2 / S, PIC.w / 2 / S, PIC.h / 2 / S, -PIC.h / 2 / S, 1, 260);
  camera.position.set(0, SIN * 130, COS * 130); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();

  const floor = groundPlane(), always = scenery();
  const shade = (o) => o.traverse((m) => { if (m.isMesh && m.material.userData.kitKind) { const g = m.material.userData.kitKind === 'glow'; m.castShadow = !g; m.receiveShadow = !g; } });
  const flat = pack(always.object); shade(flat);
  scene.add(floor, flat, kerbsOf(always.zebras), ...(always.far || []));
  function kerbsOf(z) { const k = pack(kerbs(z)); shade(k); return k; }
  for (const [color, power, reach, x, y, z] of always.lamps) { const l = new THREE.PointLight(color, power, reach, 1.6); l.position.set(x, y, z); scene.add(l); }

  const made = {}, now = {}, lights = {};
  for (const id of IDS) { lights[id] = Array.from({ length: LAMPS }, () => new THREE.PointLight(0xffffff, 0, 1, 1.5)); scene.add(...lights[id]); }
  function shop(id, state) {
    const k = id + state; if (made[k]) return made[k];
    const m = lot(id, state), [x, z] = ground(...LOTS[id].at), o = pack(m.object); shade(o);
    o.position.set(x, 0, z); o.rotation.y = LOTS[id].yaw; o.updateMatrixWorld(true);
    return (made[k] = { ...m, object: o });
  }
  /** { hawker: 'empty' | 'site' | 'open' | 'grand', ... } */
  async function set(states) {
    const pools = [...always.pools], ao = [...always.ao], lots = {};
    for (const id of IDS) {
      const state = states[id] || 'empty', m = shop(id, state), { yaw } = LOTS[id];
      if (now[id]) scene.remove(now[id]); scene.add(now[id] = m.object);
      lots[id] = floors[m.floor];
      for (const [x, z, r, c, k] of m.pools) pools.push([...fromLot(id, x, z), r, c, k]);
      for (const [x, z, w, d, a] of m.ao) ao.push([...fromLot(id, x, z), yaw, w, d, a]);
      lights[id].forEach((l, i) => { const a = m.lamps[i]; l.intensity = a ? a[1] : 0; if (!a) return; l.color.set(a[0]); l.distance = a[2]; const [x, z] = fromLot(id, a[3], a[5]); l.position.set(x, a[4], z); });
      await new Promise((r) => setTimeout(r));
    }
    floor.userData.setMaps(paintGround({ zebras: always.zebras, lots, ao, extra: always.floor }), paintLight(pools));
  }

  const box = (r) => r || [0, 0, PIC.w, PIC.h];
  function shoot([x, y, w, h], ss) {
    renderer.setPixelRatio(1); renderer.setSize(w * ss, h * ss, false);
    camera.setViewOffset(PIC.w * ss, PIC.h * ss, x * ss, y * ss, w * ss, h * ss);
    renderer.render(scene, camera);
  }
  const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; return [cv, c]; };
  /** The picture (or the part [x, y, w, h] of it) as a canvas in its real size, glow included. */
  function render(rect = null, ss = 2) {
    const [x, y, w, h] = box(rect), m = 70, X0 = Math.max(0, x - m), Y0 = Math.max(0, y - m), X1 = Math.min(PIC.w, x + w + m), Y1 = Math.min(PIC.h, y + h + m), W = X1 - X0, H = Y1 - Y0;
    const [cv, c] = sheet(W, H), strip = 650; // in strips, so that no buffer gets too large
    for (let t = 0; t < H; t += strip) { const hh = Math.min(strip, H - t); shoot([X0, Y0 + t, W, hh], ss); c.drawImage(canvas, 0, t, W, hh); }
    // the lamps, windows and signs alone, for the glow round them
    const [hot, d] = sheet(W, H), back = only((m) => m.material.userData.kitKind === 'glow' || ((m.isSprite || m.userData.halos) && m.material.blending === THREE.AdditiveBlending) || (m.material.map && m.material.isMeshBasicMaterial && !m.userData.sky), null, black);
    for (let t = 0; t < H; t += strip) { const hh = Math.min(strip, H - t); shoot([X0, Y0 + t, W, hh], 1); d.drawImage(canvas, 0, t, W, hh); }
    back();
    c.globalCompositeOperation = 'screen';
    for (const [r, a] of [[3, 0.18], [9, 0.36], [26, 0.5]]) { c.filter = `blur(${r}px)`; c.globalAlpha = a; c.drawImage(hot, 0, 0); }
    c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    const [out, o] = sheet(w, h); o.drawImage(cv, X0 - x, Y0 - y);
    // it gets darker toward the lower end, where the buttons lie
    const dim = o.createLinearGradient(0, 1500 - y, 0, PIC.h - y); dim.addColorStop(0, 'rgba(28,16,60,0)'); dim.addColorStop(1, 'rgba(28,16,60,.42)'); o.fillStyle = dim; o.fillRect(0, Math.max(0, 1500 - y), w, h);
    return out;
  }
  const plain = (color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false, fog: false }), black = plain(0), white = plain(0xffffff);
  /** Everything black but what `keep` says, which gets `mat` or stays as it is; returns the way back. */
  function only(keep, mat, rest, soft = true) {
    const swap = [], bg = scene.background;
    scene.traverse((m) => { if (!m.isMesh && !m.isSprite) return; swap.push([m, m.material, m.visible]); const halo = m.isSprite || m.userData.halos || m.material.blending === THREE.AdditiveBlending; if (halo && !soft) m.visible = false; else if (keep(m)) { if (mat) m.material = mat; } else if (halo) m.visible = false; else m.material = rest; });
    scene.background = new THREE.Color(0); renderer.shadowMap.autoUpdate = false;
    return () => { for (const [m, a, v] of swap) { m.material = a; m.visible = v; } scene.background = bg; renderer.shadowMap.autoUpdate = true; };
  }
  /** Where the shop itself can be seen: white on black. */
  function mask(id, rect, ss = 2) {
    const mine = new Set(); now[id].traverse((m) => mine.add(m));
    const back = only((m) => mine.has(m), white, black, false), [, , w, h] = rect, [cv, c] = sheet(w, h);
    const lot = new THREE.Mesh(new THREE.PlaneGeometry(LOTS[id].w + 0.2, LOTS[id].d + 0.2).rotateX(-Math.PI / 2), white); lot.position.copy(now[id].position).setY(0.01); lot.rotation.y = LOTS[id].yaw; scene.add(lot); // all of its ground belongs to it
    shoot(rect, ss); c.drawImage(canvas, 0, 0, w, h); scene.remove(lot); back(); return cv;
  }
  return { set, render, mask, renderer, scene, stats: () => ({ ...renderer.info.render }) };
}
