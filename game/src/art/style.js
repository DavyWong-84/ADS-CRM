// Rendering styles: one call sets shading model, tone mapping, sky, fog, lights and
// reflections for a scene. The same models render in every style.
import THREE from '../three.js';
import { setShading } from './kit.js';

// lamps (used only for reflections): [color, x, y, z, strength, radius]
export const STYLES = {
  night: {
    label: '黏土玩具 · 夜市',
    shading: 'clay', tone: 'neutral', exposure: 1.0,
    sky: ['#0b0e2c', '#231a48', '#5c3350'],
    fog: { color: 0x231a48, near: 11, far: 32 },
    hemi: { sky: 0x8f9fe8, ground: 0x4a2f28, intensity: 0.32 },
    key: { color: 0xffd3a1, intensity: 3.3, pos: [3.0, 7.5, 4.0] },
    fill: { color: 0x6f88ff, intensity: 0.9, pos: [-4.5, 4.5, -5.5] },
    env: {
      top: 0x4a5070, horizon: 0x7d6253, ground: 0x241c1a, intensity: 0.85,
      lamps: [[0xffe2bd, 2.5, 7, 3, 5.0, 3.4], [0xffb070, 6, 2.5, 0, 1.6, 2.0], [0x7f9bff, -5, 4, -4, 1.8, 2.2]],
    },
    ground: 0x3b3946,
  },
  // the hour before the market fills: low sun, everything warm, the lamps just lit
  sunset: {
    label: '黏土玩具 · 傍晚',
    shading: 'clay', tone: 'neutral', exposure: 1.0,
    sky: ['#5aa6d8', '#ffc98f', '#ffe2b4'],
    fog: { color: 0xffc592, near: 9.5, far: 34 },
    hemi: { sky: 0xffefdc, ground: 0xc98f62, intensity: 0.5 },
    key: { color: 0xffe9c8, intensity: 3.1, pos: [3.2, 7.5, 4.2] },
    fill: { color: 0xffc9a0, intensity: 0.55, pos: [-4.5, 4.0, -4.5] },
    env: {
      top: 0xbfd0dc, horizon: 0xf6c998, ground: 0x9a6a48, intensity: 0.82,
      lamps: [[0xfff2d6, 2.5, 7, 3, 5.0, 3.4], [0xffb070, 6, 2.5, 0, 1.4, 2.0], [0xffe0c0, -5, 4, -4, 1.2, 2.2]],
    },
    ground: 0xb58a66,
  },
  day: {
    label: '黏土玩具 · 白天',
    shading: 'clay', tone: 'neutral', exposure: 1.0,
    sky: ['#58b4ec', '#b5e2f6', '#fdeccb'],
    fog: { color: 0xcfe8f2, near: 16, far: 44 },
    hemi: { sky: 0xdff0ff, ground: 0xb08a62, intensity: 0.38 },
    key: { color: 0xfff2d8, intensity: 3.3, pos: [4.0, 8.0, 3.0] },
    fill: { color: 0xa9d5ff, intensity: 0.55, pos: [-4.0, 4.0, -5.0] },
    env: {
      top: 0x9fc6e6, horizon: 0xe9dcc6, ground: 0x7d6a55, intensity: 0.8,
      lamps: [[0xffffff, 3, 7, 2, 5.0, 3.6], [0xfff0d0, -5, 3, 4, 1.2, 2.4]],
    },
    ground: 0xa49c92,
  },
  // indoors under chandeliers: the banquet hall of stage 4. The set brings the red and
  // gold; the light itself stays close to white so that food keeps its colours.
  hall: {
    label: '黏土玩具 · 酒楼',
    shading: 'clay', tone: 'neutral', exposure: 1.0,
    sky: ['#2a0c10', '#5a1a16', '#a8482a'],
    fog: { color: 0x4a1a16, near: 13, far: 36 },
    hemi: { sky: 0xfff1dc, ground: 0x7a4a3a, intensity: 0.4 },
    key: { color: 0xfff0d6, intensity: 3.2, pos: [3.0, 8.0, 3.5] },
    fill: { color: 0xc9c4ff, intensity: 0.6, pos: [-4.5, 4.5, -5.5] },
    env: {
      top: 0x8a6a58, horizon: 0xd9b48a, ground: 0x4a2620, intensity: 0.85,
      lamps: [[0xfff4dc, 2.5, 7, 3, 5.0, 3.4], [0xffc98a, -5, 3, 2, 1.4, 2.2], [0xffe6b0, 5, 4, -4, 1.4, 2.2]],
    },
    ground: 0x5a2420,
  },
  // indoors in a mall at noon: white light from everywhere (美食中心)
  court: {
    label: '黏土玩具 · 美食中心',
    shading: 'clay', tone: 'neutral', exposure: 1.0,
    sky: ['#e9e4d8', '#f3eee2', '#fbf4e4'],
    fog: { color: 0xeee8db, near: 13, far: 40 },
    hemi: { sky: 0xffffff, ground: 0xcfb793, intensity: 0.42 },
    key: { color: 0xfff8ea, intensity: 3.0, pos: [3.0, 8.0, 3.5] },
    fill: { color: 0xd3e6ff, intensity: 0.5, pos: [-4.5, 4.5, -5.0] },
    env: {
      top: 0xd8dde2, horizon: 0xefe4d0, ground: 0x8a7a66, intensity: 0.8,
      lamps: [[0xffffff, 2.5, 7, 3, 5.0, 3.4], [0xfff0d8, -5, 4, 2, 1.6, 2.4], [0xffffff, 5, 5, -4, 1.4, 2.4]],
    },
    ground: 0xcfc6b4,
  },
  toon: {
    label: '卡通描边',
    shading: 'toon', tone: 'none', exposure: 1.0,
    outline: { px: 1.7, color: 0x2e1d18 },
    sky: ['#3fb3ff', '#a5e2ff', '#fff4c7'],
    fog: { color: 0xc9ecff, near: 18, far: 48 },
    hemi: { sky: 0xffffff, ground: 0xb7a58f, intensity: 1.15 },
    key: { color: 0xffffff, intensity: 2.2, pos: [4.0, 8.0, 4.0] },
    fill: { color: 0xbfe3ff, intensity: 0.3, pos: [-4.0, 4.0, -5.0] },
    env: null,
    ground: 0xb9b2a6,
  },
};

function skyTexture(stops) {
  const cv = document.createElement('canvas');
  cv.width = 4; cv.height = 256;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function envTexture(renderer, env) {
  const s = new THREE.Scene();
  const g = new THREE.SphereGeometry(20, 24, 16);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  const top = new THREE.Color(env.top), hor = new THREE.Color(env.horizon), gnd = new THREE.Color(env.ground), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 20;
    if (y >= 0) c.copy(hor).lerp(top, Math.pow(y, 0.55)); else c.copy(hor).lerp(gnd, Math.pow(-y, 0.35));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [color, x, y, z, k, rad = 1.6] of env.lamps || []) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k * 2.5) }));
    m.position.set(x, y, z).normalize().multiplyScalar(12);
    s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.035);
  pm.dispose();
  s.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return rt;
}

// Apply a style to { scene, renderer }. bounds = half-size of the area that needs
// shadows (centred on `center`). Returns a handle; call handle.dispose() before
// applying another style. NOTE: models built before a shading change (clay <-> toon)
// must be rebuilt.
export function applyStyle({ scene, renderer }, name = 'night', { bounds = 4.5, center = [0, 0, 0], shadowSize = 2048, shadows = true } = {}) {
  const def = STYLES[name] || STYLES.night;
  setShading(def.shading);

  renderer.toneMapping = def.tone === 'aces' ? THREE.ACESFilmicToneMapping : def.tone === 'neutral' ? THREE.NeutralToneMapping : THREE.NoToneMapping;
  renderer.toneMappingExposure = def.exposure;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const sky = skyTexture(def.sky);
  scene.background = sky;
  scene.fog = def.fog ? new THREE.Fog(def.fog.color, def.fog.near, def.fog.far) : null;

  const rig = new THREE.Group();
  rig.name = 'style-rig';
  const hemi = new THREE.HemisphereLight(def.hemi.sky, def.hemi.ground, def.hemi.intensity);
  const key = new THREE.DirectionalLight(def.key.color, def.key.intensity);
  key.position.set(center[0] + def.key.pos[0], center[1] + def.key.pos[1], center[2] + def.key.pos[2]);
  key.target.position.set(center[0], center[1], center[2]);
  key.castShadow = shadows;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  const sc = key.shadow.camera;
  sc.left = -bounds; sc.right = bounds; sc.top = bounds; sc.bottom = -bounds; sc.near = 0.5; sc.far = 30;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 3.5;
  const fill = new THREE.DirectionalLight(def.fill.color, def.fill.intensity);
  fill.position.set(center[0] + def.fill.pos[0], center[1] + def.fill.pos[1], center[2] + def.fill.pos[2]);
  fill.target.position.set(center[0], center[1], center[2]);
  rig.add(hemi, key, key.target, fill, fill.target);
  scene.add(rig);

  let envRT = null;
  if (def.env) {
    envRT = envTexture(renderer, def.env);
    scene.environment = envRT.texture;
    scene.environmentIntensity = def.env.intensity;
  } else {
    scene.environment = null;
  }

  return {
    name, def, hemi, key, fill, rig,
    // After a lost WebGL context the pre-filtered environment is gone: build it again.
    refreshEnv() {
      if (!def.env) return;
      if (envRT) envRT.dispose();
      envRT = envTexture(renderer, def.env);
      scene.environment = envRT.texture;
    },
    dispose() {
      scene.remove(rig);
      key.shadow.dispose?.();
      sky.dispose();
      if (envRT) envRT.dispose();
      scene.environment = null; scene.background = null; scene.fog = null;
    },
  };
}

/* --------------------------------------------------------------- outlines */

const outlineRes = new THREE.Vector2(1024, 1024);
let outlineDpr = 1;
const outlineMats = new Map();

function outlineMaterial(px, color) {
  return new THREE.ShaderMaterial({
    uniforms: { px: { value: px * outlineDpr }, res: { value: outlineRes }, color: { value: new THREE.Color(color) } },
    vertexShader: [
      'uniform float px; uniform vec2 res;',
      'void main(){',
      '  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '  vec2 dir = (projectionMatrix * vec4(normalize(normalMatrix * normal), 0.0)).xy;',
      '  float l = length(dir);',
      '  if (l > 1e-6) clip.xy += dir / l * (px * 2.0 / res) * clip.w;',
      '  gl_Position = clip;',
      '}'].join('\n'),
    fragmentShader: 'uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.0);\n#include <colorspace_fragment>\n}',
    side: THREE.BackSide,
  });
}

// Call once after creating the renderer and again whenever its size changes.
export function setOutlineView(renderer) {
  renderer.getDrawingBufferSize(outlineRes);
  outlineDpr = renderer.getPixelRatio();
  for (const [key, m] of outlineMats) m.uniforms.px.value = Number(key.split(':')[0]) * outlineDpr;
}

// Inverted-hull ink outlines for the toon style, a constant `px` wide on screen.
// Call after the scene (or a newly spawned object) is built; safe to repeat.
export function addOutlines(root, { px = 1.7, color = 0x2e1d18 } = {}) {
  const key = px + ':' + color;
  let mat = outlineMats.get(key);
  if (!mat) outlineMats.set(key, (mat = outlineMaterial(px, color)));
  const targets = [];
  root.traverse((o) => {
    if (!o.isMesh || o.userData.isOutline || o.userData.noOutline || o.userData.hasOutline) return;
    const k = o.material && o.material.userData && o.material.userData.kitKind;
    if (!k || k === 'glow') return;
    targets.push(o);
  });
  for (const o of targets) {
    const m = new THREE.Mesh(o.geometry, mat);
    m.userData.isOutline = true; m.userData.noBake = true;
    m.raycast = () => {};
    o.userData.hasOutline = true;
    o.add(m);
  }
  return root;
}

// Convenience: outlines only when the active style asks for them.
export function finishForStyle(root, handle) {
  if (handle && handle.def.outline) addOutlines(root, handle.def.outline);
  return root;
}
