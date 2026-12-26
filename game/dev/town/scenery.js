// Everything in the street that is not one of the four lots.
import { THREE, C, TAU, rng, lerp, part, group, place, glow, box, rbox, cyl, sph, blob, quad, mix, darken, lighten } from '../../src/art/front/shape.js';
import { PIC, S, SIN, COS, YAW, ROAD_W, WALK_W, LOTS, ground, roadLine, fromLot } from './plan.js';
import { terrace, house, HW } from './houses.js';
import { rainTree, palm, bush, pot, streetLamp, car, bike, wire, lamps, bulbs, folk, fairy, pole, at, LAMP } from './things.js';

const PI = Math.PI;

export function scenery() {
  const g = group([], null, 'town'), pools = [], ao = [], lights = [], line = roadLine(), L = line.length - 1;
  const put = (o, px, py, ry = 0, s = 1) => { const [x, z] = ground(px, py); g.add(at(o, x, 0, z, ry, s)); return [x, z]; };
  // the road's own places: t along it (0..1), off to the left (+) or right (-) of the way up
  const along = (t, off) => { const [x, z, nx, nz] = line[Math.round(t * L)]; return [x + nx * off, z + nz * off, Math.atan2(-nz, nx)]; };
  /** a row of houses with the middle of its front at px, py */
  const row = (n, first, px, py, yaw, o = {}) => {
    const s = o.s || 1, [x, z] = put(terrace(n, first, o), px, py, yaw, s), W = n * HW * s, c = Math.cos(yaw), q = Math.sin(yaw);
    ao.push([x - q * 2.5 * s, z - c * 2.5 * s, yaw, W, 5 * s, 0.7]);
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * HW * s; pools.push([x + u * c + q * 0.9, z - u * q + c * 0.9, 3.0, 0xffb060, 0.55]); }
  };

  // the long row on the far side of the road at the top, dim roofs behind it
  row(6, 0, 322, 490, YAW, { seed: 3 }); row(3, 3, 100, 395, YAW, { seed: 41, dim: 0.3, s: 0.92, names: false });
  row(3, 1, 800, 300, YAW * 0.8, { seed: 51, dim: 0.35, s: 0.8, names: false });
  // the row at the bottom right, and houses at the bends that the edge of the picture cuts
  row(4, 4, 740, 1672, -YAW, { seed: 11, s: 0.95 });
  row(1, 2, 26, 1108, YAW, { seed: 71 }); row(1, 0, 872, 1340, -YAW, { seed: 72 }); row(1, 5, 872, 894, -YAW, { seed: 73 });

  // lamps along the road
  const zebras = [0.2475, 0.565];
  for (const [t, off, power = 17] of LAMPS) {
    const side = off > 0 ? 1 : -1, [x, z, ry] = along(t, side * (ROAD_W / 2 + WALK_W - 0.2)), o = streetLamp();
    g.add(at(o, x, 0, z, ry + (side > 0 ? -PI / 2 : PI / 2)));
    const [lx, lz] = along(t, side * (ROAD_W / 2)); pools.push([lx, lz, 3.6, LAMP, 0.75]); lights.push([0xffb870, power, 6.5, lx, 3.6, lz]);
  }
  for (const [px, py, seed, s, lit] of TREES) { const [x, z] = put(rainTree(seed, 4.3, 2.0), px, py, seed, s); if (lit) put(fairy(), px, py, 0, s); ao.push([x, z, 0, 2.6 * s, 2.2 * s, 0.4]); }
  for (const [px, py, seed, s] of PALMS) put(palm(seed), px, py, 0, s);
  for (const [px, py, seed, s, f] of BUSHES) put(bush(seed, s, f), px, py, 0);
  for (const [t, off, turn, color, o] of CARS) { const [x, z, ry] = along(t, off); g.add(at(car(color, o), x, 0, z, ry + (turn ? PI : 0) + PI / 2 * 0, 1.12)); ao.push([x, z, ry, 1.6, 3.1, 0.6]); }
  for (const [px, py, ry, color] of BIKES) put(bike(color), px, py, ry, 1.25);
  const who = PEOPLE.map(([type, seed, t, side, ry]) => { const [x, z] = along(t, side * (ROAD_W / 2 + WALK_W * 0.55)); return { type, seed, x, z, ry, wave: seed === 6 }; });
  // lanterns over the road, from the houses to poles on the other side
  for (const [t, side, y, n] of WIRES) { const [x, z] = along(t, side * (ROAD_W / 2 + WALK_W + 0.45)), [a, b] = along(t, -side * (ROAD_W / 2 + WALK_W)); g.add(pole(a, b, 3.9, 0x5a4a66, 0.06), wire([x, y, z], [a, 3.8, b], 0.45, n, n > 6 ? bulbs(0.1, 0.75) : lamps(0.95, 0.5))); } g.add(folk(who, 1.35));

  // the sky: a painted sheet far behind everything
  const far = [backdrop()];
  return { object: g, far, pools, ao, lamps: lights, zebras, floor: null };
}

// t, side, strength of the light
const LAMPS = [[0.115, 1], [0.18, -1], [0.245, -1], [0.305, 1], [0.385, 1, 7], [0.432, -1], [0.503, -1], [0.555, 1], [0.614, 1], [0.682, -1], [0.747, -1], [0.805, 1], [0.93, 1]];
const WIRES = [[0.832, 1, 4.5, 5], [0.852, 1, 4.5, 9], [0.872, 1, 4.5, 5], [0.892, 1, 4.5, 9], [0.205, -1, 4.4, 5], [0.225, -1, 4.4, 9]];
const TREES = [[530, 1352, 2, 0.72, 1], [360, 1118, 5, 0.62, 1], [530, 902, 8, 0.62, 1], [370, 690, 4, 0.55, 1], [40, 1640, 3, 1.05], [170, 1712, 7, 1.1], [330, 1775, 11, 0.95], [60, 1830, 13, 1.1], [400, 1540, 14, 0.7, 1], [560, 1822, 12, 0.85], [690, 345, 15, 0.8], [610, 322, 16, 0.75], [16, 1290, 9, 0.8], [770, 345, 6, 0.7]];
const PALMS = [[480, 1545, 2, 0.85], [886, 1190, 4, 0.85], [14, 1010, 6, 0.8], [18, 1450, 7, 1.0], [40, 672, 9, 0.8], [888, 760, 3, 0.85], [884, 1470, 5, 0.9]];
const BUSHES = [[485, 1348, 2, 1.0, 0xff7aa0], [405, 1118, 4, 0.9, 0xffd24a], [480, 900, 6, 0.9, 0xff7a5a]];
const CARS = [[0.17, -0.78, 0, 0xf0c040], [0.36, 0.78, 1, 0xe8584a], [0.455, -0.78, 0, 0x5ab0e8], [0.66, 0.78, 1, 0xf4efe4], [0.74, -0.78, 0, 0x57b88a]];
const BIKES = [[585, 1338, 0.4, 0xe23b2e], [607, 1331, 0.4, 0x2f6fd6], [318, 1103, 0.9, 0xffc832], [590, 893, 0.4, 0xe23b2e]];
const PEOPLE = [['uncle', 5, 0.372, 1, 1.2], ['auntie', 4, 0.379, 1, -0.9], ['student', 2, 0.402, 1, 0.5], ['office', 3, 0.446, -1, -0.3], ['kid', 2, 0.517, -1, 0.5], ['grandma', 4, 0.524, -1, 0.3], ['rider', 6, 0.565, 1, 0.9],
  ['office', 6, 0.622, 1, -0.4], ['tourist', 5, 0.63, 1, 0.9], ['student', 7, 0.69, -1, -0.6], ['uncle', 9, 0.77, -1, 0.4], ['auntie', 6, 0.842, 1, 0.3], ['kid', 7, 0.848, 1, -0.4], ['uncle', 2, 0.866, 1, 0.8], ['grandma', 8, 0.884, 1, -0.7], ['office', 9, 0.91, 1, 0.5],
  ['student', 3, 0.26, -1, 0.7], ['tourist', 8, 0.232, -1, -0.5], ['auntie', 3, 0.214, -1, 0.2]];

function backdrop() {
  const w = 1000, h = 620, cv = document.createElement('canvas'); cv.width = w * 1.5; cv.height = h * 1.5;
  const x = cv.getContext('2d'); x.scale(1.5, 1.5); const R = rng(8), g = x.createLinearGradient(0, 0, 0, 330);
  [['#151247', 0], ['#2a2170', 0.35], ['#5b3590', 0.68], ['#b0568f', 0.9], ['#ee9a78', 1]].forEach(([c, t]) => g.addColorStop(t, c)); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 120; i++) { const y = R() * 200; x.fillStyle = `rgba(255,244,220,${((0.35 + R() * 0.6) * (1 - y / 230)).toFixed(2)})`; x.beginPath(); x.arc(R() * w, y, 0.5 + R() * R() * 1.5, 0, 7); x.fill(); }
  const m = x.createRadialGradient(235, 92, 10, 235, 92, 95); m.addColorStop(0, 'rgba(255,236,190,.5)'); m.addColorStop(1, 'rgba(255,220,180,0)'); x.fillStyle = m; x.fillRect(100, 0, 280, 220); x.fillStyle = '#fff3cf'; x.beginPath(); x.arc(235, 92, 27, 0, 7); x.fill(); x.fillStyle = 'rgba(238,212,160,.55)'; for (const [a, b, r] of [[226, 86, 6], [244, 100, 4.5], [240, 80, 3]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  for (const [y, a, c, k] of [[176, 30, '#6b4596', 1.3], [205, 24, '#4f3a86', 4.1], [240, 14, '#3d3273', 7.7]]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 100; i++) { const u = i / 100; x.lineTo(u * w, y - a * Math.sin(u * 5.4 + k) - a * 0.45 * Math.sin(u * 13 + k * 2)); } x.lineTo(w, h); x.fill(); }
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,${190 + R() * 50 | 0},110,${(0.4 + R() * 0.5).toFixed(2)})`; x.fillRect(R() * w, 222 + R() * 70, 2, 2); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w / S, h / S), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false }));
  // facing the camera, far behind the ground: its top edge on the top edge of the picture
  const D = 95, up = [0, COS, -SIN], back = [0, SIN, COS], cy = (PIC.h / 2 - h / 2 + 4) / S;
  o.position.set(0, up[1] * cy - back[1] * D, up[2] * cy - back[2] * D); o.rotation.x = -Math.atan2(SIN, COS); o.userData.noBake = o.userData.sky = true;
  return o;
}
