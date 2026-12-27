// The picture of a run of 外卖守店: a painted altar (900 x 1950 points, seen from above at 48 degrees) and everything that
// moves upon it, drawn flat but in the right place and size, so that a crowd of 170 stays smooth on a phone. It only looks
// at the state of game/guard-run.js and hears its events; sparks, numbers and trails are its own. The orders are painted in
// green and dyed when a run is loaded: only the colours that stage needs.
import { camera, ground, UP, POST } from '../game/guard-run.js';
import { GUARD, KINDS, SKILLS } from '../game/guard-data.js';
import { t } from '../lang/lang.js';

const { PI, sin, cos, min, max, abs, floor, hypot, atan2 } = Math, PI2 = PI * 2, LIE = 0.72;       // LIE: how flat a circle on the ground looks
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), chance = Math.random;
const FONT = '"PingFang SC","Noto Sans SC","Microsoft YaHei","WenQuanYi Zen Hei",Kanit,sans-serif';

/* ------------------------------------------------------------ the pictures */

const SHEETS = ['bg', 'shop', 'pillars', 'runes', 'foes', 'bosses', 'food'];
// where things stand in their pictures; four steps beside each other, three views (front, side, back) below each other
const FOES = { box: [0, 156, 178, 71, 170], cup: [624, 130, 177, 57, 169], bag: [1144, 141, 155, 63, 147], tiffin: [1708, 138, 143, 63, 135], hurry: [2260, 136, 173, 60, 165] };     // x, width, height, middle, foot
const FOE_PPU = 42, KING = { w: 300, h: 343, foot: 335, ppu: 88, row: { king: 0, bag: 1, cup: 2, box: 3, hurry: 4 } };
const SHOP = { x: 263, y: 585, w: 380, h: 292 };
const PILLARS = [[688, 613, 114, 239, 0], [607, 436, 102, 269, 116], [412, 380, 72, 261, 220], [191, 436, 102, 268, 294], [98, 613, 114, 228, 398], [165, 735, 111, 274, 514], [406, 959, 89, 114, 627], [624, 735, 111, 274, 718]];
const CELL = { noodle: [640, 0, 640], roti: [0, 640, 460], pot: [460, 640, 320], rider_right: [790, 660, 192], rider_left: [990, 660, 192], rider_up: [790, 860, 192], rider_down: [990, 860, 192] };
['wonton', 'duck', 'crab', 'peach', 'prawn', 'oyster', 'cube', 'crown', 'packet', 'ice', 'nball', 'leaf', 'slice', 'fish', 'coin', 'dish'].forEach((name, i) => { CELL[name] = [160 * (i % 4), 160 * floor(i / 4), 160]; });
const BODY = ['box', 'cup', 'bag', 'tiffin'], PLAIN = { box: '#FFB01F', cup: '#3FA7FF', bag: '#FF4B2E', tiffin: '#22B573' };
/** How an order looks: [body, colour]; an ordinary one and a big one keep the body they came with. */
const LOOK = {
  hurry: ['hurry', '#FF4B2E'], gold: ['bag', '#FFD21E'], group: ['box', '#A75BF0'], mini: ['box', '#A75BF0'], urge: ['cup', '#FF4F9A'], veil: ['bag', '#6F7FB4'],
  rich: ['tiffin', '#FFC61A'], swift: ['hurry', '#8A4BF0'], stout: ['tiffin', '#55618C'], both: ['box', '#C01E4E'],
};
const lookOf = (m) => LOOK[m.kind] ?? [BODY[m.body], PLAIN[BODY[m.body]]];

let art = null;
/** All pictures, once; asked for again when it did not work. */
export function loadGuardArt() {
  art ??= Promise.all(SHEETS.map((name) => new Promise((done, fail) => { const one = new Image(); one.onload = () => done([name, one]); one.onerror = () => fail(new Error(name)); one.src = `assets/guard/${name}.webp`; }))).then(Object.fromEntries);
  art.catch(() => { art = null; });
  return art;
}
const paper = (w, h, paint, more) => { const k = document.createElement('canvas'); k.width = w; k.height = h; paint(k.getContext('2d', more), k); return k; };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** The green of a piece of a picture becomes this colour; eyes, teeth and steel stay. */
const dyed = (pic, x, y, w, h, hex, more = 1.1) => paper(w, h, (c) => {
  c.drawImage(pic, x, y, w, h, 0, 0, w, h);
  const all = c.getImageData(0, 0, w, h), p = all.data, to = rgb(hex);
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const m = (p[i] + p[i + 2]) / 2, s = (p[i + 1] - m) / 131;
    if (s < 0.06 || p[i + 1] <= max(p[i], p[i + 2])) continue;
    const light = max(0, m - 60 * s);
    for (let j = 0; j < 3; j++) p[i + j] = min(255, to[j] * s * more + light);
  }
  c.putImageData(all, 0, 0);
}, { willReadFrequently: true });

const glows = new Map(), sheets = new Map();
const glowOf = (hex) => { if (!glows.has(hex)) glows.set(hex, paper(96, 96, (c) => { const q = c.createRadialGradient(48, 48, 0, 48, 48, 48), [r, g, b] = rgb(hex); q.addColorStop(0, `rgba(${r},${g},${b},1)`); q.addColorStop(0.35, `rgba(${r},${g},${b},.55)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`); c.fillStyle = q; c.fillRect(0, 0, 96, 96); })); return glows.get(hex); };
let cloud = null, flame = null, fume = null, murk = null, omelette = null, runes = null;
const FROZEN = '#5CC4FF', DARK = '#5A3A2A';          // who walks slowly in the cold is blue all over, who has coffee over the eyes is black
function extras(pics) {
  cloud ??= paper(96, 96, (c) => { const q = c.createRadialGradient(38, 32, 4, 48, 48, 47); q.addColorStop(0, '#FFFFFF'); q.addColorStop(0.62, '#FBF1FF'); q.addColorStop(0.94, '#CDB8EA'); q.addColorStop(1, 'rgba(205,184,234,0)'); c.fillStyle = q; c.beginPath(); c.arc(48, 48, 47, 0, PI2); c.fill(); });
  flame ??= paper(64, 96, (c) => { for (const [w, h, hex] of [[27, 88, 'rgba(255,74,16,.85)'], [19, 66, 'rgba(255,150,30,.95)'], [10, 42, 'rgba(255,240,170,1)']]) { c.fillStyle = hex; c.beginPath(); c.moveTo(32, 94 - h); c.bezierCurveTo(32 + w * 0.5, 94 - h * 0.62, 32 + w, 94 - h * 0.5, 32 + w * 0.92, 94 - h * 0.22); c.bezierCurveTo(32 + w * 0.8, 96, 32 - w * 0.8, 96, 32 - w * 0.92, 94 - h * 0.22); c.bezierCurveTo(32 - w, 94 - h * 0.45, 32 - w * 0.35, 94 - h * 0.55, 32, 94 - h); c.fill(); } });
  fume ??= paper(96, 96, (c) => { const q = c.createRadialGradient(40, 36, 3, 48, 48, 47); q.addColorStop(0, 'rgba(232,190,255,.95)'); q.addColorStop(0.45, 'rgba(168,92,236,.8)'); q.addColorStop(0.8, 'rgba(112,38,190,.45)'); q.addColorStop(1, 'rgba(90,20,160,0)'); c.fillStyle = q; c.beginPath(); c.arc(48, 48, 47, 0, PI2); c.fill(); });
  murk ??= paper(96, 96, (c) => { const q = c.createRadialGradient(42, 38, 3, 48, 48, 47); q.addColorStop(0, 'rgba(96,66,50,.95)'); q.addColorStop(0.45, 'rgba(48,28,20,.85)'); q.addColorStop(0.8, 'rgba(26,14,10,.5)'); q.addColorStop(1, 'rgba(20,10,8,0)'); c.fillStyle = q; c.beginPath(); c.arc(48, 48, 47, 0, PI2); c.fill(); });
  // 蚝煎: egg and starch, crisp at the edge, with oysters, chives and chilli sauce
  omelette ??= paper(240, 240, (c) => {
    const [u, v, s] = CELL.roti; c.drawImage(pics.food, u, v, s, s, 4, 4, 232, 232);
    c.globalCompositeOperation = 'source-atop'; const q = c.createRadialGradient(120, 120, 40, 120, 120, 116); q.addColorStop(0, 'rgba(255,214,96,.35)'); q.addColorStop(0.75, 'rgba(236,150,40,.5)'); q.addColorStop(1, 'rgba(140,66,14,.85)'); c.fillStyle = q; c.fillRect(0, 0, 240, 240);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 14 + i * 5.4; c.save(); c.translate(120 + cos(a) * r, 120 + sin(a) * r); c.rotate(a * 3); c.fillStyle = '#4FA83A'; c.fillRect(-9, -2, 18, 4); c.restore(); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4, r = i ? 62 : 8, x = 120 + cos(a) * r, y = 120 + sin(a) * r; c.fillStyle = '#6E6A60'; c.beginPath(); c.ellipse(x, y, 25, 17, a, 0, PI2); c.fill(); c.fillStyle = '#F3EBDA'; c.beginPath(); c.ellipse(x - 1, y - 2, 21, 13, a, 0, PI2); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(x - 6, y - 6, 7, 4, a, 0, PI2); c.fill(); }
    c.fillStyle = '#D9341C'; for (let i = 0; i < 5; i++) { const a = i * 1.3 + 1, r = 36 + 12 * (i % 3); c.beginPath(); c.arc(120 + cos(a) * r, 120 + sin(a) * r, 5 + (i % 2) * 3, 0, PI2); c.fill(); }
  });
  runes ??= ['#7CF3FF', '#FFC83A', '#4DFFA0'].map((hex) => paper(pics.runes.width, pics.runes.height, (c, k) => { c.drawImage(pics.runes, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = hex; c.fillRect(0, 0, k.width, k.height); }));
}

/** A boss alone, on a small canvas (the lobby). */
export async function paintBoss(canvas, { body, hex }) {
  const pics = await loadGuardArt(), sheet = dyed(pics.bosses, 0, KING.h * KING.row[body], KING.w, KING.h, hex), k = Math.min(canvas.width / KING.w, canvas.height / KING.h);
  canvas.getContext('2d').drawImage(sheet, (canvas.width - KING.w * k) / 2, canvas.height - KING.h * k, KING.w * k, KING.h * k);
}

/** The altar with the shop, still, for the lobby. */
export async function paintPlace(canvas) {
  const pics = await loadGuardArt(), c = canvas.getContext('2d'), k = canvas.width / 900, up = 392;
  c.scale(k, k); c.translate(0, -up);
  c.drawImage(pics.bg, 0, 0, 900, 1950);
  c.fillStyle = 'rgba(38,16,86,.12)'; c.fillRect(0, up, 900, canvas.height / k);
  const pillar = ([x, y, w, h, sx]) => c.drawImage(pics.pillars, sx, 0, w, h, x, y, w, h);
  PILLARS.filter((_, i) => i < 5).forEach(pillar);
  c.drawImage(pics.shop, 0, 0, SHOP.w, SHOP.h, SHOP.x, SHOP.y, SHOP.w, SHOP.h);
  PILLARS.filter((_, i) => i > 4).forEach(pillar);
}

/* ---------------------------------------------------------------- the view */

/**
 * @param {HTMLCanvasElement} canvas  fills its box
 * @param {object} how  lean(): 特效 is off: no sparks, smoke or splashes and plain sharpness; the numbers and the colours of what burns or freezes stay; purse(): where coins fly to, { x, y } on the canvas; got(): a coin has arrived
 */
export function createGuardView(canvas, { lean: off = () => false, purse = () => null, got = () => {} } = {}) {
  // a phone that is still too slow with a plain picture gets fewer sparks by itself (pace)
  let tired = false;
  const lean = () => tired || off();
  const c = canvas.getContext('2d', { alpha: false }), trails = new WeakMap(), kings = new Map();
  let pics = null, cam = camera(412, 725), W = 412, H = 725, sharp = 0, dpr = 1, now = 0, parts = [], texts = [], rings = [], pots = [], spills = [], gold = 0, hurtBy = 0, shopHit = 0, hail = 0, jolt = 0, st = null, said = 0, frames = 0, slowness = 0;
  const at = (x, y, z = 0) => cam.at(x, y, z), high = (x, y) => ground(hypot(x, y));

  function resize() {
    W = canvas.clientWidth || 412; H = canvas.clientHeight || 725;
    dpr = max(1, min(lean() ? 1 : 2, window.devicePixelRatio || 1) - sharp);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    cam = camera(W, H);
    plates.clear();
  }
  // What lies under everything, drawn once in the size of this screen: laid down as it is, which costs a fraction of drawing the big picture anew every time.
  const EDGE = 16, plates = new Map();
  function plate(name, paint) {
    if (!plates.has(name)) {
      const box = document.createElement('canvas'), q = box.getContext('2d', { alpha: name !== 'bg' });
      box.width = Math.ceil((W + EDGE * 2) * dpr); box.height = Math.ceil((H + EDGE * 2) * dpr);
      q.setTransform(dpr, 0, 0, dpr, EDGE * dpr, EDGE * dpr); q.imageSmoothingQuality = 'high'; paint(q);
      plates.set(name, box);
    }
    const box = plates.get(name);
    c.drawImage(box, -EDGE, -EDGE, box.width / dpr, box.height / dpr);
  }
  const foe = (body, hex) => { const key = body + hex; if (!sheets.has(key)) { const [x, w, h] = FOES[body]; sheets.set(key, dyed(pics.foes, x, 0, w * 4, h * 3, hex, body === 'box' ? 1.5 : 1.1)); } return sheets.get(key); };
  const kingSheet = ({ body, hex }) => { const key = 'king' + body + hex; if (!sheets.has(key)) sheets.set(key, dyed(pics.bosses, 0, KING.h * KING.row[body], KING.w * 4, KING.h, hex)); return sheets.get(key); };
  /** Everything a stage needs, before it begins. bosses, kinds: who may come. */
  async function load(bosses = [], ids = []) {
    pics = await loadGuardArt();
    extras(pics);
    if (sheets.size > 26) sheets.clear();          // colours of other stages
    for (const body of BODY) { foe(body, PLAIN[body]); foe(body, FROZEN); await null; }
    foe('hurry', FROZEN);
    for (const id of ids) if (LOOK[id]) foe(...LOOK[id]);
    for (const boss of bosses) kingSheet(boss);
  }
  /** Which place on the ground is under a finger. */
  function spot(px, py) {
    let x = 0, y = 0;
    for (let i = 0; i < 24; i++) { const p = at(x, y, -0.5), q = at(x + 0.1, y, -0.5), s = at(x, y + 0.1, -0.5); x += (px - p.x) / ((q.x - p.x) * 10); y += (py - p.y) / ((s.y - p.y) * 10); }
    return { x, y };
  }

  /* ------------------------------------------------------- sparks and words */
  const few = () => (lean() ? 0 : 1), room = (n) => parts.length < n && !lean();
  const ringOf = (x, y, r, hex, { T = 0.42, wide = false, z = high(x, y) } = {}) => { if (rings.length < (lean() ? 8 : 40)) rings.push({ x, y, z: z + 0.04, t: 0, T, r, hex, wide }); };
  function burst(x, y, z, hex, n = 10, power = 1) {
    for (let i = 0; i < n * few(); i++) { const a = chance() * PI2, v = (1.5 + chance() * 3.2) * power; parts.push({ k: 0, t: 0, T: 0.45 + chance() * 0.3, x, y, z: z + 0.6, vx: cos(a) * v, vy: sin(a) * v, vz: 2.4 + chance() * 4, hex: chance() < 0.35 ? '#fff' : hex, r: 0.09 + chance() * 0.12 }); }
  }
  /** Pieces that fly about: splinters of ice, egg shell, crumbs; `long`: strands of noodles or greens. */
  function shards(x, y, z, hexes, n = 6, { power = 1, size = 0.2, long = 0 } = {}) { if (!room(330)) return; for (let i = 0; i < n * few(); i++) { const a = chance() * PI2, v = (1.6 + chance() * 2.8) * power; parts.push({ k: 3, t: 0, T: 0.5 + chance() * 0.3, x, y, z: z + 0.6, vx: cos(a) * v, vy: sin(a) * v, vz: 2.6 + chance() * 3.6, hex: hexes[i % hexes.length], r: size * (0.7 + chance() * 0.7), spin: chance() * 6, long }); } }
  /** What is spilt on the ground, for a moment: a blot with drops around it. */
  const spill = (x, y, r, hex, core = null, T = 0.9) => { if (!lean() && spills.length < 16) spills.push({ x, y, r, hex, core, t: 0, T, seed: chance() * 9 }); };
  function puff(x, y, z, n = 4, size = 1) { for (let i = 0; i < n * few(); i++) { const a = chance() * PI2; parts.push({ k: 1, t: 0, T: 0.4 + chance() * 0.25, x: x + cos(a) * 0.3 * size, y: y + sin(a) * 0.3 * size, z: z + 0.4 + chance() * 0.5, vx: cos(a) * 1.5 * size, vy: sin(a) * 1.5 * size, vz: 1 + chance(), r: (0.36 + chance() * 0.3) * size }); } }
  function coins(x, y, z, n) { for (let i = 0; i < n; i++) { const a = chance() * PI2; parts.push({ k: 2, t: -i * 0.03, T: 0.95 + chance() * 0.2, x, y, z: z + 0.8, vx: cos(a) * 1.6, vy: sin(a) * 1.6, vz: 5 + chance() * 2, r: 0.42 }); } }
  const word = (x, y, z, text, hex = '#fff', px = 17, T = 0.8, more = null) => { texts.push({ x, y, z, text, hex, px, t: 0, T, ...more }); };
  /** So many numbers of a kind at once, so that the small ones never hide the large. */
  const MOST = { plain: 10, fire: 8, smoke: 8, cold: 6, crit: 9, boss: 12 }, spare = (kind) => { let n = 0; for (const o of texts) if (o.kind === kind) n++; return n < MOST[kind] * (lean() ? 0.6 : 1); };
  // small and white: an ordinary touch; large, gold and with a bang: 暴击; red burns, violet smokes, blue is cold
  const INK = { plain: '#FFFFFF', fire: '#FF5A3C', smoke: '#CF8BFF', cold: '#8FDCFF' };
  function number(e, x, y, z) {
    const big = e.boss ? 1.3 : 1;
    if (e.crit) { if (!spare('crit')) return; word(x, y, z + 0.3, `${e.n}!`, '#FFE23B', 29 * big, 0.95, { kind: 'crit', bang: !lean(), line: '#B3200C' }); burst(e.x, e.y, z - 0.6, '#FFD23C', 7, 1.5); jolt = max(jolt, e.boss ? 0.5 : 0.28); return; }
    const kind = e.soft === 'smoke' ? 'smoke' : e.soft ? 'fire' : e.feat === 'frost' ? 'cold' : 'plain';
    if (!spare(e.boss ? 'boss' : kind) || (e.soft && chance() < (e.boss ? 0.3 : 0.45))) return;
    word(x + (kind === 'fire' ? -0.45 : kind === 'smoke' ? 0.45 : 0), y, z - (e.soft ? 0.35 : 0), `${e.n}`, e.weak && !e.soft ? '#FFF0A0' : INK[kind], (e.soft ? 13 : 13 + min(5, e.again ?? 0)) * big + (e.weak ? 4 : 0), 0.55, { kind: e.boss ? 'boss' : kind });
  }

  // what it looks like when a dish hits: like that dish
  const LANDS = {
    fling: (e) => { const z = high(e.x, e.y); shards(e.x, e.y, z, ['#D8843C', '#E9A95A', '#5DAA3C', '#D8402A'], 6, { size: 0.16, long: 2.4 }); burst(e.x, e.y, z, '#FFB04A', 3, 0.9); },
    shot: (e) => { const z = high(e.x, e.y); shards(e.x, e.y, z, ['#4A2A1A', '#6B3E22', '#2E1A10'], 8, { size: 0.2, long: 2.4, power: 1.2 }); spill(e.x, e.y, 1.2, '#3A2014'); ringOf(e.x, e.y, 1.7, '#FFC98A', { T: 0.3, wide: true }); jolt = max(jolt, 0.12); },
    flip: (e) => { const z = high(e.x, e.y); ringOf(e.x, e.y, e.R * 1.15, '#FFDFA0', { T: 0.32 }); shards(e.x, e.y, z, ['#F3EBDA', '#E8A83A', '#4FA83A'], 8, { power: 1.6, size: 0.18 }); puff(e.x, e.y, z, 3, 1.4); },
    steps: (e) => shards(e.x, e.y, high(e.x, e.y), ['#FFF6E0', '#E8B45A', '#C98A3C'], 4, { size: 0.17, power: 0.9 }),
    ice: (e) => { const z = high(e.x, e.y); shards(e.x, e.y, z, ['#EAFBFF', '#9FE2FF', '#5CC4F2'], 14, { power: 1.4, size: 0.26 }); spill(e.x, e.y, 1.4, 'rgba(150,220,255,.75)'); ringOf(e.x, e.y, 1.8, '#BFEFFF', { T: 0.36, wide: true }); },
    ink: (e) => { shards(e.x, e.y, high(e.x, e.y), ['#3A2218', '#24140E'], 10, { power: 1.7, size: 0.17 }); ringOf(e.x, e.y, e.R * 1.15, '#8A6048', { T: 0.4 }); },
    shell: (e) => { const z = high(e.x, e.y); shards(e.x, e.y, z, ['#F6E3C8', '#E2BE94', '#FFFFFF'], 11, { power: 1.4, size: 0.25 }); spill(e.x, e.y, e.R * 1.05, '#FFF8E6', '#FFB21E', 1.1); burst(e.x, e.y, z, '#FFC83A', 7, 1.3); ringOf(e.x, e.y, e.R * 1.15, '#FFE9A8', { T: 0.32 }); },
    flame: (e) => { ringOf(e.x, e.y, e.R * 1.1, '#FF8A3C', { T: 0.32 }); spill(e.x, e.y, 1, '#C9301A'); burst(e.x, e.y, high(e.x, e.y), '#FF9A2E', 7, 1.1); },
    rain: (e) => { const z = high(e.x, e.y); ringOf(e.x, e.y, e.R * 1.1, '#FFB27A', { T: 0.3 }); shards(e.x, e.y, z, ['#C8452E', '#8E2A18', '#FFC98A'], 4, { size: 0.2 }); puff(e.x, e.y, z, 2); },
    bomb: (e) => { const z = high(e.x, e.y); ringOf(e.x, e.y, e.R * 1.25, '#FFB3CF', { T: 0.45, wide: true }); spill(e.x, e.y, e.R, '#FFC23A', '#FFE48A', 1.1); shards(e.x, e.y, z, ['#FFE3EC', '#FF9CBC', '#6DBB4E'], 9, { power: 1.6, size: 0.26 }); burst(e.x, e.y, z, '#FFC83A', 9, 1.6); puff(e.x, e.y, z, 4, 1.6); },
    pool: (e) => { burst(e.x, e.y, high(e.x, e.y), '#FFB52E', 10, 1.4); ringOf(e.x, e.y, e.R * 1.15, '#FFD27A', { T: 0.36 }); },
    vine: (e) => { ringOf(e.x, e.y, e.R * 1.1, '#8DF08A'); shards(e.x, e.y, high(e.x, e.y), ['#6FD66A', '#3FAE46'], 6, { size: 0.17, long: 2 }); },
    bounce: (e) => { ringOf(e.x, e.y, e.R * 1.3, '#FFB27A', { T: 0.3 }); shards(e.x, e.y, high(e.x, e.y), ['#E0402A', '#FFC83A', '#5DAA3C'], 3, { size: 0.15 }); },
  };
  const AIDS = { fast: '#8FD0FF', money: '#D8F07A' }, WAVES = { slow: '#8FD0FF', count: '#8FD0FF', stun: '#FF9AD0', spark: '#FFB03C', freeze: '#C8F4FF', back: '#9AF0C0', chat: '#FFB3CF', icetea: '#C8F4FF', returns: '#9AF0C0' };
  const HEARS = {
    hit(e) {
      const z = high(e.x, e.y);
      if (e.boss && !e.soft) burst(e.x, e.y - 0.4, z + 1.4, '#FFD9A0', 4, 1.2);
      number(e, e.x + (chance() - 0.5) * (e.boss ? 2 : 0.7), e.y, z + (e.boss ? 3 + chance() : 1.7 * e.big));
    },
    done(e) {
      const z = high(e.x, e.y), [, hex] = lookOf(e);
      if (room(330)) { burst(e.x, e.y, z, hex, 5, 0.8); puff(e.x, e.y, z, 3); }
      if (room(420)) coins(e.x, e.y, z, e.kind === 'rich' ? 14 : KINDS[e.kind].pays > 2 ? 4 : 1);
      if (now - said > 0.34) { said = now; word(e.x, e.y, z + 1.6, t('签收！'), '#fff', 15); }
    },
    in(e) { hurtBy = 0.35; shopHit = 0.3; burst(e.x, e.y, 0, '#FF3A3A', 8); },
    late(e) { word(0, -2.4, 3.2, `-${e.n}`, '#FF8A7A', 20); },
    bite(e) { hurtBy = 0.7; shopHit = 0.3; word(0, -1, 3.6, t`信誉 -${e.n}`, '#FF8A7A', 27, 1.2); },
    saved() { ringOf(0, 0, 4.6, '#9AF0C0', { z: 0 }); },
    life() { ringOf(0, 0, 12, '#FFE27A', { T: 0.9, wide: true, z: 0 }); hail = 0.8; },
    heal(e) { ringOf(0, 0, 5.2, '#6CF0A6', { T: 0.8, z: 0 }); word(0, -1.4, 3.6, t`信誉 +${e.n}`, '#B9FFD2', 19, 0.9); },
    land(e) { if (parts.length < 380) LANDS[e.mode]?.(e); },
    boom() { ringOf(0, 0, 12, '#FFC83A', { T: 0.9, wide: true, z: 0 }); },
    ult() { ringOf(0, 0, 13, '#FFE27A', { T: 0.9, wide: true, z: 0 }); hail = 0.6; },
    fused() { ringOf(0, 0, 13, '#C58CFF', { T: 1, wide: true, z: 0 }); },
    evolve() { ringOf(0, 0, 10, '#FFC83A', { T: 0.9, wide: true, z: 0 }); hail = 0.5; burst(0, -1, 2, '#FFD23C', 24, 2.4); },
    break(e) { const z = high(e.x, e.y); burst(e.x, e.y, z + 1, '#FFD23C', 24, 2); ringOf(e.x, e.y, 5, '#FFD23C', { T: 0.6, wide: true }); },
    felled(e) { const z = high(e.x, e.y); for (let i = 0; i < 5; i++) burst(e.x + (chance() - 0.5) * 3, e.y + (chance() - 0.5) * 2, z + chance() * 3, Object.values(PLAIN)[i % 4], 12, 1.8); coins(e.x, e.y, z + 1, 24); },
    firm(e) { word(e.x, e.y, high(e.x, e.y) + 3.4, t('控不住！'), '#FFE27A', 18, 0.8); },
    miss(e) { if (texts.length < 20) word(e.x, e.y, high(e.x, e.y) + 3, t('挡住'), '#CFE3FF', 16, 0.5); },
    skill({ who }) { const hex = WAVES[who.does ?? SKILLS[who.id].does]; ringOf(0, 0, 13, hex ?? '#FFC83A', { T: 0.8, wide: true, z: 0 }); },
    aid(e) { if (e.aid === 'heal') { pots.push({ t: 0, T: 1.7 }); return; } ringOf(0, 0, 5, AIDS[e.aid], { T: 0.7, z: 0 }); },
  };
  /** What happened in the last step (guard-run.js). */
  function hear(events) { for (const e of events) HEARS[e.type]?.(e); }

  /* ---------------------------------------------------------- small brushes */
  function shadow(x, y, z, r, a = 0.3) { const p = at(x, y, z); c.fillStyle = `rgba(35,22,70,${a})`; c.beginPath(); c.ellipse(p.x, p.y, r * p.k, r * p.k * 0.62, 0, 0, PI2); c.fill(); }
  const stamp = (name, x, y, w, turn = 0, sx = 1, sy = 1) => { const [u, v, s] = CELL[name]; c.save(); c.translate(x, y); if (turn) c.rotate(turn); if (sx !== 1 || sy !== 1) c.scale(sx, sy); c.drawImage(pics.food, u, v, s, s, -w / 2, -w / 2, w, w); c.restore(); };
  const glow = (x, y, r, hex, a) => { c.globalAlpha = a; c.drawImage(glowOf(hex), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
  const fire = (x, y, h, seed = 0, a = 1) => { const k = 0.82 + 0.22 * sin(now * 17 + seed * 7.3), w = h * 0.72; c.globalAlpha = a; c.drawImage(flame, x - w / 2 + sin(now * 9 + seed) * h * 0.05, y - h * k, w, h * k); c.globalAlpha = 1; };
  /** 熏: violet clouds that rise and fade. */
  const smoke = (x, y, r, seed = 0, a = 1) => { for (let i = 0; i < (lean() ? 1 : 2); i++) { const v = (now * 0.9 + seed * 0.37 + i * 0.5) % 1, w = r * (0.7 + v * 0.7); c.globalAlpha = a * (1 - v) * min(1, v * 5); c.drawImage(fume, x + sin(seed * 5 + i * 3 + now * 2) * r * 0.35 - w, y - v * r * 1.7 - w, w * 2, w * 2); } c.globalAlpha = 1; };
  const lies = (x, y, z, f) => { const p = at(x, y, z); c.save(); c.translate(p.x, p.y); c.scale(1, LIE); f(p.k); c.restore(); };       // f draws on the ground, seen from above
  function star(x, y, r, hex) { c.fillStyle = hex; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.fill(); }
  const spikes = (x, y, r, turn) => { c.beginPath(); for (let i = 0; i < 22; i++) { const a = turn + (i * PI) / 11, q = i % 2 ? r * 0.58 : r * (i % 4 ? 0.86 : 1.08); c.lineTo(x + cos(a) * q * 1.25, y + sin(a) * q * 0.85); } c.fill(); };
  const trail = (h, p, most = 8) => { let list = trails.get(h); if (!list) trails.set(h, (list = [])); const last = list.at(-1); if (!last || last.x !== p.x || last.y !== p.y) list.push(p); if (list.length > most) list.shift(); return list; };
  function streak(list, hex, w, a = 0.6) { c.lineCap = 'round'; c.strokeStyle = hex; for (let i = 1; i < list.length; i++) { const q = i / list.length; c.globalAlpha = q * a; c.lineWidth = w * q; c.beginPath(); c.moveTo(list[i - 1].x, list[i - 1].y); c.lineTo(list[i].x, list[i].y); c.stroke(); } c.globalAlpha = 1; }
  const wayOf = (a) => atan2(-sin(a) * LIE, cos(a));       // an angle on the ground, as it is on the screen
  /** A picture that looks to the left, turned the way it goes. */
  const headed = (name, x, y, w, a) => { const b = wayOf(a), left = abs(b) > PI / 2; stamp(name, x, y, w, left ? b - PI : b, left ? 1 : -1); };
  const gloom = (x, y, r, seed = 0, a = 1) => { for (let i = 0; i < (lean() ? 1 : 2); i++) { const v = (now * 0.55 + seed * 0.37 + i * 0.5) % 1, w = r * (0.8 + v * 0.5); c.globalAlpha = a * (1 - v) * min(1, v * 5); c.drawImage(murk, x + sin(seed * 5 + i * 3 + now) * r * 0.4 - w, y - v * r * 1.1 - w, w * 2, w * 2); } c.globalAlpha = 1; };

  /* -------------------------------------------------------- what flies about */
  // UNDER: on the ground, below everybody; OVER: among them, by how far away it is
  const UNDER = {
    pool(h, q) {
      if (h.t < 0.45) return;
      const u = clamp((h.t - 0.45) * 5), out = clamp((h.T - h.t) * 3);
      lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => {
        const R = h.R * k * u * 1.05, fill = c.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.1);
        const violet = h.d.feat === 'smoke'; (violet ? ['#D9A6FF', '#9A4FE0', '#5E1FA8'] : ['#FFCB45', '#F0941C', '#C8560E']).forEach((hex, i) => fill.addColorStop([0, 0.6, 1][i], hex));
        c.globalAlpha = 0.92 * out; c.fillStyle = fill; c.beginPath();
        for (let i = 0; i <= 26; i++) { const a = (i / 26) * PI2, r = R * (0.92 + 0.12 * sin(a * 5 + h.x * 3) + 0.03 * sin(now * 5 + a * 3)); c.lineTo(cos(a) * r, sin(a) * r); }
        c.fill();
        for (let i = 0; i < 6; i++) { const a = i * 2.4 + h.x, r = R * (0.25 + 0.11 * i), v = (now * 1.6 + i * 0.37) % 1; c.globalAlpha = (1 - v) * out; c.fillStyle = violet ? '#EBCBFF' : '#FFE58A'; c.beginPath(); c.arc(cos(a) * r, sin(a) * r, R * 0.13 * (0.4 + v), 0, PI2); c.fill(); }
      });
      c.globalAlpha = 1;
    },
    vine(h) { const u = clamp(h.t * 3) * clamp((h.T - h.t) * 4); lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => { const R = h.R * k * 1.05; c.globalAlpha = 0.34 * u; c.fillStyle = '#3FAE46'; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill(); c.globalAlpha = 0.85 * u; c.strokeStyle = '#A8F59A'; c.lineWidth = 3; c.setLineDash([8, 9]); c.lineDashOffset = now * 24; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.stroke(); c.setLineDash([]); }); c.globalAlpha = 1; },
    pull(h) {
      if (h.t < 0.35) return;
      const u = clamp((h.t - 0.35) * 5) * clamp((h.T - h.t) * 4);
      lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => { const R = h.R * k; c.rotate(now * 4.2); c.lineCap = 'round'; for (let i = 0; i < 5; i++) { c.rotate(PI2 / 5); c.globalAlpha = 0.8 * u; c.strokeStyle = i % 2 ? '#FFB45A' : '#E0432E'; c.lineWidth = 7; c.beginPath(); for (let j = 0; j <= 9; j++) { const a = j * 0.2, r = R * (0.16 + j * 0.09); c.lineTo(cos(a) * r, sin(a) * r); } c.stroke(); } });
      const p = at(h.x, h.y, high(h.x, h.y) + 0.3);
      glow(p.x, p.y, h.R * p.k * 0.8, '#FF7A3C', 0.4 * u);
    },
    bomb(h) { if (h.t > 0.6) return; const u = h.t / 0.6; lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => { c.globalAlpha = 0.5 * u; c.strokeStyle = '#FFB3CF'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, h.R * k * (1.5 - 0.5 * u), 0, PI2); c.stroke(); }); c.globalAlpha = 1; shadow(h.x, h.y, high(h.x, h.y), 0.4 + u * 0.6, 0.34 * u); },
    rain(h) { if (h.t < 0.42) shadow(h.x, h.y, high(h.x, h.y), 0.3 + h.t, 0.8 * h.t); },
    ink(h) {
      if (h.t < 0.45) return;
      const u = clamp((h.t - 0.45) * 5), out = clamp((h.T - h.t) * 3);
      lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => {
        const R = h.R * k * u * 1.05, fill = c.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.08); fill.addColorStop(0, '#0E0705'); fill.addColorStop(0.72, '#24130C'); fill.addColorStop(0.9, '#5A3622'); fill.addColorStop(1, '#C89A6A');
        c.globalAlpha = 0.95 * out; c.fillStyle = fill; c.beginPath(); for (let i = 0; i <= 26; i++) { const a = (i / 26) * PI2, r = R * (0.93 + 0.1 * sin(a * 4 + h.x * 3) + 0.03 * sin(now * 3 + a * 3)); c.lineTo(cos(a) * r, sin(a) * r); } c.fill();
        c.strokeStyle = 'rgba(240,210,170,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(R * 0.1, 0, R * 0.55, now, now + 2.2); c.stroke();
      });
      c.globalAlpha = 1;
    },
    /** 甘香蟹: a haze of belacan wherever it goes. */
    crawl(h) { const u = clamp(h.t * 4) * clamp((h.T - h.t) * 3), p = at(h.x, h.y, high(h.x, h.y)); glow(p.x, p.y, h.R * p.k * 1.15, '#8A3FD0', 0.5 * u); },
    shell(h) { if (h.t > 0.55) return; const u = h.t / 0.55; lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => { c.globalAlpha = 0.5 * u; c.strokeStyle = '#FFE08A'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, h.R * k * (1.5 - 0.5 * u), 0, PI2); c.stroke(); }); c.globalAlpha = 1; },
    flip(h) { const down = (h.t > 0.4 && h.t < 0.6) || h.t > 0.95; if (!down) { shadow(h.x, h.y, high(h.x, h.y), h.R * (h.t < 0.4 ? h.t * 2 : 0.85), 0.28); return; } const q = h.t < 0.6 ? h.t - 0.4 : h.t - 0.95, p = at(h.x, h.y, high(h.x, h.y) + 0.06), w = h.R * p.k * 2.12 * (1 + 0.1 * max(0, 1 - q * 9)); c.globalAlpha = clamp((h.T - h.t) * 5); c.save(); c.translate(p.x, p.y); c.scale(1, LIE); c.rotate(h.a + (h.t > 0.95 ? 1.4 : 0)); c.drawImage(omelette, -w / 2, -w / 2, w, w); c.restore(); c.globalAlpha = 1; },
    nova(h, q) {
      const out = clamp((1 - q) * 2.2);
      lies(0, 0, 0.04, (k) => {
        const R = h.R * k, fill = c.createRadialGradient(0, 0, R * 0.55, 0, 0, R);
        fill.addColorStop(0, 'rgba(255,220,150,0)'); fill.addColorStop(0.8, `rgba(255,190,90,${0.5 * out})`); fill.addColorStop(1, `rgba(255,244,214,${0.85 * out})`);
        c.fillStyle = fill; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill();
      });
      // shreds of every colour go up with them
      c.lineCap = 'round'; c.lineWidth = 4.5; c.globalAlpha = out;
      for (let i = 0; i < (lean() ? 16 : 34); i++) { const a = i * 2.39996, r = h.R * (0.55 + 0.45 * (((i * 7) % 11) / 11)), up = sin(min(1, q * 1.15) * PI) * (1 + ((i * 5) % 7) / 4), p = at(cos(a) * r, sin(a) * r, 0.3 + up), b = a * 3 + h.t * 8; c.strokeStyle = ['#FF8A3C', '#6FD66A', '#FFF6E8', '#FF7FA8', '#FFD84A', '#E8402A'][i % 6]; c.beginPath(); c.moveTo(p.x - cos(b) * 7, p.y - sin(b) * 7); c.quadraticCurveTo(p.x + 3, p.y - 3, p.x + cos(b) * 7, p.y + sin(b) * 7); c.stroke(); }
      c.globalAlpha = 1;
    },
    hell(h) { const u = clamp(h.t * 3) * clamp((h.T - h.t) * 2), p = at(0, 0, 0); glow(p.x, p.y, 7.6 * p.k, '#FF5A1E', 0.4 * u); },
  };
  const falling = (h, name, land, size, turn) => {
    const u = min(1, h.t / land), z = high(h.x, h.y) + 0.5 + 11 * (1 - u * u), p = at(h.x, h.y, z), after = h.t - land, squash = after > 0 && after < 0.12 ? 1 + 0.3 * (1 - after / 0.12) : 1;
    c.globalAlpha = after > 0 ? clamp(1 - after * 3.4) : 1;
    if (after < 0) streak([{ x: p.x, y: p.y - 74 }, { x: p.x, y: p.y - 38 }, p], '#FFF2C8', size * p.k * 0.55, 0.35);
    c.globalAlpha = after > 0 ? clamp(1 - after * 3.4) : 1;
    stamp(name, p.x, p.y, size * p.k * (after > 0 && name === 'peach' ? 1 + after * 4 : 1), turn, squash, 2 - squash);
    c.globalAlpha = 1;
  };
  const thrown = (h, name, size, hex, spin = 0) => { const z = high(h.x, h.y) + h.z, p = at(h.x, h.y, z); shadow(h.x, h.y, z - h.z, size * 0.36, 0.26); streak(trail(h, p), hex, size * p.k * 0.6); stamp(name, p.x, p.y, size * p.k, spin ? h.t * spin : 0); return p; };
  const OVER = {
    disc(h) {
      const R = h.R * (h.t < 0.12 ? 0.4 + h.t * 5 : 1), z = high(h.x, h.y) + 0.85, p = at(h.x, h.y, z), w = R * p.k * 1.08, list = trail(h, p, 7);
      shadow(h.x, h.y, z - 0.85, R, 0.34);
      c.globalCompositeOperation = 'lighter';
      list.forEach((o, i) => { if (i === list.length - 1) return; c.globalAlpha = 0.07 + 0.05 * i; c.fillStyle = st.crazy > 0 ? '#FF9A1E' : '#FFB52E'; c.beginPath(); c.ellipse(o.x, o.y, w * (0.6 + i * 0.06), w * (0.6 + i * 0.06) * LIE, 0, 0, PI2); c.fill(); });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      c.save(); c.translate(p.x, p.y); c.scale(1, 0.74);
      c.fillStyle = '#A85A17'; c.beginPath(); c.arc(0, 0.13 * w, w * 0.9, 0, PI2); c.fill();
      stamp('roti', 0, 0, w * 2, h.spin);
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const a = -h.spin * 0.5 + (i * PI2) / 3; c.strokeStyle = `rgba(255,236,170,${0.75 - i * 0.12})`; c.lineWidth = 4 - i; c.beginPath(); c.arc(0, 0, w * (1.12 + i * 0.1), a, a + 1.25); c.stroke(); }
      c.restore();
    },
    fling(h) { const z = high(h.x, h.y) + h.z, p = at(h.x, h.y, z), w = 3.3 * p.k; shadow(h.x, h.y, z - h.z, 0.6, 0.26); streak(trail(h, p), '#FFB866', p.k * 0.9, 0.5); stamp('noodle', p.x, p.y, w, h.t * 13 + h.a); },
    steps(h) { thrown(h, 'cube', 1.15, '#FFE6A8', 12); },
    /** 生熟蛋: up in a high curve and down on them. */
    shell(h) { if (h.t > 0.55) return; const u = h.t / 0.55, p = at(h.x * u, h.y * u, 1.6 * (1 - u) + sin(u * PI) * 6 + 0.5), r = 0.62 * p.k; streak(trail(h, p), '#FFF1CC', r * 1.5, 0.6); c.save(); c.translate(p.x, p.y); c.rotate(h.t * 13); const q = c.createRadialGradient(-r * 0.35, -r * 0.5, r * 0.1, 0, 0, r * 1.25); q.addColorStop(0, '#FFF6E6'); q.addColorStop(0.5, '#EBC79C'); q.addColorStop(1, '#B07A4A'); c.fillStyle = q; c.beginPath(); c.ellipse(0, 0, r * 0.82, r * 1.08, 0, 0, PI2); c.fill(); c.restore(); },
    flip(h) { const first = h.t < 0.4; if (!first && (h.t < 0.6 || h.t > 0.95)) return; const u = first ? h.t / 0.4 : (h.t - 0.6) / 0.35, z = high(h.x, h.y) + (first ? 9 * (1 - u * u) : 3.2 * sin(u * PI)) + 0.1, x = first ? h.x * (0.4 + 0.6 * u) : h.x, y = first ? h.y * (0.4 + 0.6 * u) : h.y, p = at(x, y, z), w = h.R * p.k * 2.1, tilt = first ? 0.72 : cos(u * PI) * 0.72; c.save(); c.translate(p.x, p.y); c.scale(1, tilt); c.rotate(h.a + u * 1.4); c.drawImage(omelette, -w / 2, -w / 2, w, w); if (tilt < 0) { c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(150,80,20,.35)'; c.beginPath(); c.arc(0, 0, w * 0.45, 0, PI2); c.fill(); } c.restore(); },
    ink(h) { if (h.t > 0.45) { const u = clamp((h.t - 0.45) * 4) * clamp((h.T - h.t) * 3), n = lean() ? 3 : 7; for (let i = 0; i < n; i++) { const a = i * 2.4 + h.y, r = h.R * (0.25 + 0.1 * i), p = at(h.x + cos(a) * r, h.y + sin(a) * r, high(h.x, h.y) + 0.2); gloom(p.x, p.y, p.k * 0.95 * u, i, 0.85); } return; } const u = h.t / 0.45, p = at(h.x * u, h.y * u, 1.6 + sin(u * PI) * 4 - u * 1.4); streak(trail(h, p), '#4A2C1C', p.k * 1.1, 0.8); c.fillStyle = '#22110A'; c.beginPath(); c.arc(p.x, p.y, 0.7 * p.k, 0, PI2); c.fill(); c.fillStyle = 'rgba(255,220,180,.6)'; c.beginPath(); c.arc(p.x - 0.22 * p.k, p.y - 0.24 * p.k, 0.15 * p.k, 0, PI2); c.fill(); },
    crawl(h) { const z = high(h.x, h.y) + 0.7, p = at(h.x, h.y, z), u = clamp(h.t * 5) * clamp((h.T - h.t) * 4), list = trail(h, p, 26); shadow(h.x, h.y, z - 0.7, 0.9, 0.3 * u); list.forEach((o, i) => { if (i % 5 === 0) smoke(o.x, o.y + 0.3 * p.k, p.k * (0.5 + i * 0.03) * u, i, 0.8); }); c.globalAlpha = u; stamp('crab', p.x, p.y - abs(sin(h.t * 15)) * 3, 2.5 * p.k, 0.16 * sin(h.t * 15)); c.globalAlpha = 1; },
    shot(h) { h.z = 0.8; const p = thrown(h, 'nball', 1.25, '#7A4420', 16);  },
    ice(h) { thrown(h, 'ice', 1.9, '#BFEFFF', 9); },
    flame(h) { const z = high(h.x, h.y) + h.z, p = at(h.x, h.y, z), list = trail(h, p, 9); shadow(h.x, h.y, z - h.z, 0.5, 0.26); c.globalCompositeOperation = 'lighter'; list.forEach((o, i) => fire(o.x, o.y + 0.5 * p.k, p.k * (0.5 + i * 0.13), i, 0.25 + i * 0.07)); c.globalCompositeOperation = 'source-over'; stamp('prawn', p.x, p.y, 1.5 * p.k, h.t * 8); },
    pierce(h) {
      const z = high(h.x, h.y) + 0.8, p = at(h.x, h.y, z), list = trail(h, p, 9), w = h.R * p.k;
      streak(list, '#FFE680', w * 2.3, 0.5); streak(list, '#FFFBE0', w * 1.1, 0.95);
      c.lineCap = 'round'; c.lineWidth = 3.4;
      list.forEach((o, i) => { for (let j = 0; j < 3; j++) { const a = h.a * 9 + i * 2.1 + j * 2.7 + h.t * 20, r = w * (0.5 + 0.5 * sin(a * 1.7)); c.strokeStyle = j ? '#FFFFFF' : '#FFCB3C'; c.beginPath(); c.moveTo(o.x + cos(a) * r, o.y + sin(a) * r); c.lineTo(o.x + cos(a) * r + 5 * cos(a * 3), o.y + sin(a) * r + 5 * sin(a * 3)); c.stroke(); } });
      glow(p.x, p.y, w * 2.4, '#FFF0A0', 0.7);
    },
    bounce(h) {
      const p = at(h.x, h.y, high(h.x, h.y) + h.z), R = 0.62 * p.k * (h.d.R > 1.2 ? 1.18 : 1);
      shadow(h.x, h.y, high(h.x, h.y), 0.55, 0.3); streak(trail(h, p), '#FF8A3C', R * 1.7);
      const q = c.createRadialGradient(p.x - R * 0.35, p.y - R * 0.45, R * 0.1, p.x, p.y, R); q.addColorStop(0, '#FFC08A'); q.addColorStop(0.35, '#F0562A'); q.addColorStop(0.8, '#B5260F'); q.addColorStop(1, '#7A1408');
      c.fillStyle = q; c.beginPath(); c.arc(p.x, p.y, R, 0, PI2); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(p.x - R * 0.34, p.y - R * 0.45, R * 0.26, R * 0.15, -0.6, 0, PI2); c.fill();
    },
    orbit(h) { const z = high(h.x, h.y) + 0.8, p = at(h.x, h.y, z), u = clamp(h.t * 4) * clamp((h.T - h.t) * 3); shadow(h.x, h.y, z - 0.8, 0.7, 0.26 * u); const list = trail(h, p, 10), hot = h.d.feat === 'fire'; streak(list, hot ? '#FF7A2E' : h.d.feat === 'smoke' ? '#B06CF0' : '#A8ECFF', h.R * p.k * 0.9, 0.55 * u); if (hot) { c.globalCompositeOperation = 'lighter'; list.forEach((o, i) => i % 3 === 0 && i < list.length - 1 && fire(o.x, o.y + 0.5 * p.k, p.k * (0.6 + i * 0.09), i, 0.6 * u)); c.globalCompositeOperation = 'source-over'; } c.globalAlpha = u; headed('fish', p.x, p.y, h.R * 2.4 * p.k, h.dir + 0.16 * sin(now * 16)); c.globalAlpha = 1; },
    dash(h) {
      const z = high(h.x, h.y) + 1, p = at(h.x, h.y, z), list = trail(h, p, 9);
      shadow(h.x, h.y, z - 1, h.R, 0.34);
      if (h.d.evolved > 2) { c.globalCompositeOperation = 'lighter'; list.forEach((o, i) => fire(o.x, o.y + 0.8 * p.k, p.k * (0.8 + i * 0.22), i, 0.2 + i * 0.07)); c.globalCompositeOperation = 'source-over'; } else streak(list, '#FFD9A0', h.R * p.k * 1.5, 0.5);
      headed('duck', p.x, p.y, h.R * 3 * p.k, h.a);
    },
    bomb(h) { falling(h, 'peach', 0.6, 2.3, 0); },
    rain(h) { falling(h, floor(h.a * 10) % 3 ? 'slice' : 'duck', 0.42, 1.6, h.a + h.t * 5); },
    pool(h) { if (h.t > 0.45) { const u = clamp((h.t - 0.45) * 4) * clamp((h.T - h.t) * 3), n = lean() ? 3 : 6, violet = h.d.feat === 'smoke'; if (!violet) c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const a = i * 2.4 + h.y, r = h.R * (0.3 + 0.1 * i), p = at(h.x + cos(a) * r, h.y + sin(a) * r, high(h.x, h.y)); if (violet) smoke(p.x, p.y, p.k * 0.8 * u, i, 0.8); else fire(p.x, p.y, p.k * 0.95 * u, i, 0.8); } c.globalCompositeOperation = 'source-over'; return; } const u = h.t / 0.45, x = h.x * u, y = h.y * u, p = at(x, y, 1.6 + sin(u * PI) * 4 - u * 1.4); const violet = h.d.feat === 'smoke'; streak(trail(h, p), violet ? '#B06CF0' : '#FFB52E', p.k, 0.7); c.fillStyle = violet ? '#8A3FD0' : '#F6A021'; c.beginPath(); c.arc(p.x, p.y, 0.62 * p.k, 0, PI2); c.fill(); c.fillStyle = violet ? '#E4C0FF' : '#FFE08A'; c.beginPath(); c.arc(p.x - 0.18 * p.k, p.y - 0.2 * p.k, 0.2 * p.k, 0, PI2); c.fill(); },
    vine(h) { const out = clamp((h.T - h.t) * 4), n = 7; for (let i = 0; i < n; i++) { const a = (i * PI2) / n + h.x, r = h.R * (i % 2 ? 0.45 : 0.82), u = clamp(h.t * 4 - i * 0.12), p = at(h.x + cos(a) * r, h.y + sin(a) * r, high(h.x, h.y)); if (u <= 0) continue; const w = 1.9 * p.k * (0.3 + 0.7 * u) * out; stamp('leaf', p.x, p.y - w * 0.34, w, -PI / 2 + 0.5 + 0.2 * sin(now * 5 + i) + (i % 2 ? 0.35 : -0.2)); } },
    pull(h) { if (h.t < 0.35) { const u = h.t / 0.35, p = at(h.x * u, h.y * u, 1.4 + sin(u * PI) * 4); stamp('slice', p.x, p.y, 1.6 * p.k, h.t * 12); return; } const u = clamp((h.T - h.t) * 4); for (let i = 0; i < 4; i++) { const a = now * 4.2 + (i * PI2) / 4, r = h.R * 0.5, p = at(h.x + cos(a) * r, h.y + sin(a) * r, high(h.x, h.y) + 0.7); stamp('slice', p.x, p.y, 1.15 * p.k * u, a * 2); } },
    rider(h) { if (!h.dir) return; const b = wayOf(h.dir), name = abs(b) < 0.7 ? 'right' : abs(b) > PI - 0.7 ? 'left' : b < 0 ? 'up' : 'down', p = at(h.x, h.y, high(h.x, h.y)); shadow(h.x, h.y, high(h.x, h.y), 1.1); streak(trail(h, { x: p.x, y: p.y - 0.5 * p.k }), '#FFE0A0', p.k * 1.2, 0.4); stamp('rider_' + name, p.x, p.y - 1.5 * p.k, 5 * p.k); },
    fire(h) { const u = clamp(h.t * 4) * clamp((h.T - h.t) * 3), n = lean() ? 12 : 26; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const v = (now * 1.5 + i * 0.381) % 1, r = 2.2 + v * 8.6, a = h.a + (((i * 7) % 11) / 11 - 0.5) * 0.8 * (0.35 + v * 0.65), p = at(cos(a) * r, sin(a) * r, ground(r) + 0.3); fire(p.x, p.y, p.k * (1.1 + v * 1.7) * u, i, 0.95 - v * 0.5); } c.globalCompositeOperation = 'source-over'; },
    hell(h) { const u = clamp(h.t * 3) * clamp((h.T - h.t) * 2), n = lean() ? 14 : 28; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const a = (i * PI2) / n + now * 0.5, r = 6 + 1.2 * sin(i * 2.3), p = at(cos(a) * r, sin(a) * r, ground(r)); fire(p.x, p.y, p.k * 2 * u, i, 0.85); } c.globalCompositeOperation = 'source-over'; },
  };
  /** 云吞面: soup and wontons out of a hose, from one distance to another. */
  function spout(h, from, to) {
    const a = h.a + h.off, u = clamp(h.t * 5) * clamp((h.T - h.t) * 5), reach = min(to, 1.4 + h.t * 22), place = (r) => at(cos(a) * r, sin(a) * r, ground(r) + 0.7);
    if (reach <= from) return;
    c.lineCap = 'round';
    for (const [w, hex, k] of [[2, '#E89A2E', 0.55], [1.35, '#FFC95A', 0.8], [0.55, '#FFF0C0', 0.9]]) { c.strokeStyle = hex; c.globalAlpha = k * u; for (let r = from; r < reach; r += 1) { const p = place(r), o = place(min(reach, r + 1)), v = h.R * w * (0.8 + 0.16 * sin(now * 24 + r * 2)); c.lineWidth = p.k * v; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(o.x, o.y); c.stroke(); } }
    c.globalAlpha = u;
    for (let i = 0; i < 9; i++) { const r = 1.4 + ((h.t * 13 + i * 1.33) % 12); if (r < from || r >= reach) continue; const side = 0.35 * sin(i * 2.4 + now * 9) * h.R, p = at(cos(a) * r - sin(a) * side, sin(a) * r + cos(a) * side, ground(r) + 0.9 + 0.2 * sin(now * 14 + i)); stamp('wonton', p.x, p.y, 1.75 * p.k, now * 8 + i); }
    c.globalAlpha = 1;
    if (chance() < 0.25 && reach >= to) { const r = from + chance() * (to - from); shards(cos(a) * r, sin(a) * r, ground(r), ['#FFF3D2', '#FFE2A8'], 2, { size: 0.13, power: 0.8 }); }
  }
  /** 奶油虾: a thread of gold from the shop to one after the other, there in a moment. */
  function thread(h) {
    const a = 1 - h.t / h.T, points = h.line.map(({ x, y }, i) => at(x, y, high(x, y) + (i ? 0.8 : 2)));
    const way = []; points.forEach((p, i) => { if (i) { const o = points[i - 1]; for (let j = 1; j < 4; j++) { const q = j / 4, s = hypot(p.x - o.x, p.y - o.y) * 0.09; way.push({ x: lerp(o.x, p.x, q) + (chance() - 0.5) * s * 2, y: lerp(o.y, p.y, q) + (chance() - 0.5) * s * 2 }); } } way.push(p); });
    c.lineJoin = c.lineCap = 'round'; c.globalCompositeOperation = 'lighter';
    for (const [w, hex, k] of [[15, '#FF9A1E', 0.35], [7, '#FFD24A', 0.8], [2.6, '#FFFFFF', 1]]) { c.globalAlpha = a * k; c.lineWidth = w; c.strokeStyle = hex; c.beginPath(); for (const p of way) c.lineTo(p.x, p.y); c.stroke(); }
    for (const p of points.slice(1)) glow(p.x, p.y, 22, '#FFE07A', a);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (h.t < 0.16) for (const p of points.slice(1)) stamp('prawn', p.x, p.y - 8, 26, h.t * 9);
  }

  /* ------------------------------------------------------- who walks about */
  /** One step of one of them on his sheet. how: { w, h, cx, foot, k, view, step, left } */
  const body = (sheet, { w, h, cx, foot, k, view = 0, step = 0 }) => c.drawImage(sheet, step * w, view * h, w, h, -cx * k, -foot * k, w * k, h * k);
  function lifeBar(x, y, w, v) { c.fillStyle = '#23143F'; c.beginPath(); c.roundRect(x - w / 2 - 1.5, y - 1.5, w + 3, 7.5, 3.8); c.fill(); c.fillStyle = v > 0.5 ? '#6BE36F' : v > 0.25 ? '#FFC83A' : '#FF5340'; c.beginPath(); c.roundRect(x - w / 2, y, max(3, w * v), 4.5, 2.2); c.fill(); }
  function monster(m) {
    const z = high(m.x, m.y), hop = m.hop > 0 ? sin((1 - m.hop / 0.45) * PI) * 1.3 : 0, grow = clamp(m.born / 0.25 + 0.2), K = KINDS[m.kind], R = 0.68 * m.big, p = at(m.x, m.y, z + hop);
    if (m.kind === 'packet') { shadow(m.x, m.y, z, 0.5); const jump = abs(sin(m.step * 1.4)); stamp('packet', p.x, p.y - p.k * (0.75 + 0.35 * jump), 1.7 * p.k * grow, 0.2 * sin(m.step * 1.4)); return; }
    const [name, hex] = lookOf(m), [, w, h, cx, foot] = FOES[name], k = ((p.k * R) / FOE_PPU) * grow, dx = -m.x, a = atan2(-m.y, abs(dx) + 0.001), view = a < -0.45 ? 0 : a < 1.12 ? 1 : 2, lost = m.blind > 0, cold = m.slow > 0 && !m.knot && !lost, sheet = foe(name, lost ? DARK : cold ? FROZEN : hex), faint = m.kind === 'veil' ? clamp((9.6 - m.r) / 1.6, 0.16, 1) : 1;
    if (K.elite || m.kind === 'rich') lies(m.x, m.y, z + 0.01, (u) => { c.strokeStyle = m.kind === 'rich' ? '#FFD23C' : m.kind === 'stout' ? '#9FC2FF' : '#FF5A7A'; c.globalAlpha = 0.65 + 0.3 * sin(now * 6); c.lineWidth = 3.5; c.beginPath(); c.arc(0, 0, R * 1.25 * u, 0, PI2); c.stroke(); c.globalAlpha = 1; });
    else if (m.kind === 'urge') lies(m.x, m.y, z + 0.01, (u) => { const v = (now * 1.1 + m.id * 0.3) % 1; c.strokeStyle = '#FF9AC8'; c.globalAlpha = 1 - v; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 3 * v * u, 0, PI2); c.stroke(); c.globalAlpha = 1; });
    shadow(m.x, m.y, z, R * 0.92 * grow, 0.3 * faint);
    if (cold) { c.fillStyle = 'rgba(120,205,255,.6)'; c.beginPath(); c.ellipse(p.x, p.y, R * p.k * 1.2, R * p.k * 0.72, 0, 0, PI2); c.fill(); }
    c.save(); c.translate(p.x, p.y + 2 * cam.s); if (dx < 0) c.scale(-1, 1);
    const how = { w, h, cx, foot, k, view, step: m.stun > 0 ? 0 : floor(m.step) % 4 };
    c.globalAlpha = faint; body(sheet, how);
    if (m.white > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75; body(sheet, how); c.globalCompositeOperation = 'source-over'; }
    c.restore(); c.globalAlpha = 1;
    const top = p.y - (foot - 8) * k;
    if (m.kind === 'rich') stamp('crown', p.x, top - 0.1 * p.k, 1.5 * p.k);
    if (m.kind === 'gold' && (now * 1.3 + m.id * 0.37) % 1 < 0.4) star(p.x + sin(m.id) * 9, top + 8, 5, '#FFFBE0');
    if (m.fire) { const f = 0.7 + 0.13 * min(9, m.fire.n); if (lean()) fire(p.x, p.y - 0.3 * R * p.k, 1.2 * f * R * p.k, m.id, 0.85); else { c.globalCompositeOperation = 'lighter'; fire(p.x - 0.25 * p.k, p.y - 0.5 * R * p.k, 1.25 * f * R * p.k, m.id, 0.85); if (m.fire.n > 2) fire(p.x + 0.3 * p.k, p.y - 0.2 * R * p.k, f * R * p.k, m.id + 3, 0.85); c.globalCompositeOperation = 'source-over'; } }
    if (m.smoke) smoke(p.x + 0.15 * p.k, p.y - 0.7 * R * p.k, (0.5 + 0.06 * min(9, m.smoke.n)) * R * p.k, m.id, 0.9);
    if (cold && !lean()) { c.strokeStyle = '#E9FAFF'; c.lineWidth = 1.8; c.lineCap = 'round'; for (let i = 0; i < 2; i++) { const x = p.x + (i ? 0.75 : -0.8) * R * p.k, y = p.y - (i ? 1.5 : 0.7) * R * p.k, r = 3.4 + sin(now * 5 + m.id + i); c.beginPath(); for (let j = 0; j < 3; j++) { const a = (j * PI) / 3; c.moveTo(x - cos(a) * r, y - sin(a) * r); c.lineTo(x + cos(a) * r, y + sin(a) * r); } c.stroke(); } }
    if (m.slow > 0 && m.knot) { c.strokeStyle = '#7BE06A'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(p.x, p.y - (0.18 + i * 0.36) * p.k * R, R * p.k * 0.95, R * p.k * 0.34, 0.12, 0.15 + i, PI + 0.4 + i); c.stroke(); } }
    if (lost) { const b = 0.35 * sin(now * 7 + m.id); c.save(); c.translate(p.x + sin(now * 4 + m.id) * 3, top - 4); c.rotate(b); c.textAlign = 'center'; c.font = `900 ${m.big > 1.1 ? 20 : 15}px ${FONT}`; outlined('?', 0, 0, '#FFE9C8', '#2A1812', 4); c.restore(); }
    if (m.stun > 0) for (let i = 0; i < 3; i++) { const b = now * 6 + (i * PI2) / 3 + m.id; star(p.x + cos(b) * 13, top - 3 + sin(b) * 4, 5, '#FFE46B'); }
    if (m.hp < m.full && (m.big > 1.1 || st.t - m.seen < 1.6)) lifeBar(p.x, top - 9, m.big > 1.1 ? 38 : 24, max(0, m.hp / m.full));
  }
  function king(m) {
    const z = high(m.x, m.y), { boss } = m, R = boss.size === 2 ? 1.85 : 1.5, grow = clamp(m.born / 0.8), p = at(m.x, m.y, z), k = ((p.k * R) / KING.ppu) * grow, sheet = kingSheet(boss), still = m.fall > 0 || m.count > 0 || m.stun > 0;
    shadow(m.x, m.y, z, R * 0.92 * grow, 0.38);
    // who cannot be controlled stands in a ring of steel
    if (m.firm && !m.done) lies(m.x, m.y, z + 0.02, (u) => { const r = R * 1.3 * u * grow; c.rotate(now * 0.8); c.lineWidth = 7; c.strokeStyle = '#5B4A1E'; c.beginPath(); c.arc(0, 0, r, 0, PI2); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#FFE08A'; c.beginPath(); c.arc(0, 0, r, 0, PI2); c.stroke(); c.fillStyle = '#FFE08A'; for (let i = 0; i < 8; i++) { c.rotate(PI / 4); c.beginPath(); c.moveTo(r - 2, -7); c.lineTo(r + 13, 0); c.lineTo(r - 2, 7); c.fill(); } });
    c.save(); c.translate(p.x, p.y + 2 * cam.s);
    if (m.hide > 0) c.globalAlpha = 0.22;
    if (m.fall > 0) c.rotate(-0.42 * min(1, (3.4 - m.fall) * 5, m.fall * 4));
    if (m.count > 0) { const q = 1 + 0.05 * sin(now * 40); c.scale(1.06 * q, 1.06 / q); }
    if (m.done) { c.globalAlpha = clamp((1.1 - m.done) * 2); c.scale(1 + m.done * 0.4, 1 + m.done * 0.4); }
    const how = { w: KING.w, h: KING.h, cx: 150, foot: KING.foot, k, step: still ? 0 : floor(m.step) % 4 };
    body(sheet, how);
    if (m.white > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.6; body(sheet, how); }
    c.restore();
    const mid = p.y - 1.5 * R * p.k;
    if (m.fire) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) fire(p.x + (i - 1.5) * 0.7 * p.k, p.y - 0.4 * p.k, (1.3 + 0.14 * min(9, m.fire.n)) * p.k, i, 0.85); c.globalCompositeOperation = 'source-over'; c.textAlign = 'center'; c.font = `900 17px ${FONT}`; outlined(`×${m.fire.n}`, p.x + 1.5 * R * p.k, mid, '#FFB49A', '#A3180C', 5); }
    if (m.smoke) { for (let i = 0; i < 3; i++) smoke(p.x + (i - 1) * 0.9 * p.k, p.y - 1.2 * p.k, (0.7 + 0.05 * min(9, m.smoke.n)) * p.k, i, 0.9); c.textAlign = 'center'; c.font = `900 17px ${FONT}`; outlined(`×${m.smoke.n}`, p.x - 1.5 * R * p.k, mid, '#E4C0FF', '#5E1FA8', 5); }
    if (m.shield > 0) { c.strokeStyle = 'rgba(190,225,255,.95)'; c.fillStyle = 'rgba(140,200,255,.26)'; c.lineWidth = 3 + m.shield * 0.6; c.beginPath(); c.arc(p.x, mid, 2 * R * p.k * 0.95, 0, PI2); c.fill(); c.stroke(); }
    if (m.fall > 0 || m.stun > 0) for (let i = 0; i < 4; i++) { const b = now * 5 + (i * PI) / 2; star(p.x + cos(b) * 34, p.y - 3.4 * R * p.k + sin(b) * 10, 8, '#FFE27A'); }
  }
  /** Point at him, quickly: so many hits in time break his trick off. */
  function bubble(m) {
    const p = at(m.x, m.y, high(m.x, m.y) + 1.5 * (m.boss.size === 2 ? 1.85 : 1.5)), part = clamp(m.count / 2.6), q = 1 + 0.05 * sin(now * 20), R = m.boss.size === 2 ? 62 : 52, side = p.x > W / 2 ? -1 : 1;
    c.save(); c.translate(p.x, p.y); c.scale(q, q); c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(40,14,60,.55)'; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.stroke(); c.lineWidth = 6; c.strokeStyle = part < 0.4 ? '#FF3B2E' : '#FFD84A'; c.beginPath(); c.arc(0, 0, R, -PI / 2, -PI / 2 + PI2 * part); c.stroke();
    for (let i = 0; i < 4; i++) { c.rotate(PI / 2); c.beginPath(); c.moveTo(R - 9, 0); c.lineTo(R + 11, 0); c.stroke(); } c.restore();
    c.textAlign = 'center'; c.font = `900 24px ${FONT}`;
    const x = p.x + side * (R + 46);
    outlined(t('点他！'), x, p.y - 4, '#FFF3B0', '#C8261A', 7);
    for (let i = 0; i < 3; i++) { c.fillStyle = i < 3 - m.must ? '#6CF0A6' : 'rgba(255,255,255,.45)'; c.strokeStyle = '#3A1D5C'; c.lineWidth = 2.5; c.beginPath(); c.arc(x - 20 + i * 20, p.y + 14, 7, 0, PI2); c.fill(); c.stroke(); }
    lies(0, 0, 0.02, (k) => { c.strokeStyle = `rgba(255,70,50,${0.5 + 0.4 * sin(now * 18)})`; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, lerp(9.5, 3.4, 1 - part) * k, 0, PI2); c.stroke(); });
  }
  const outlined = (text, x, y, fill, line, w) => { c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = line; c.strokeText(text, x, y); c.fillStyle = fill; c.fillText(text, x, y); };

  /* --------------------------------------------------------------- the place */
  function hole(r, big = 1, age = r.t, end = r.end) {
    const o = clamp(age / 0.3) * (end ? clamp(1 - (r.t - end) / 0.5) : 1);
    if (o <= 0) return;
    const p = at(r.x, r.y, high(r.x, r.y) + 0.03), R = 1.7 * big * p.k * o;
    c.save(); c.translate(p.x, p.y); c.scale(1, 0.68); c.rotate(-now * 3);
    const q = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.35); q.addColorStop(0, '#1B0B3D'); q.addColorStop(0.5, '#4B1FA8'); q.addColorStop(0.72, '#C07BFF'); q.addColorStop(0.8, 'rgba(210,150,255,.55)'); q.addColorStop(1, 'rgba(170,90,255,0)'); c.fillStyle = q; c.beginPath(); c.arc(0, 0, R * 1.35, 0, PI2); c.fill();
    c.strokeStyle = '#EBD0FF'; c.lineWidth = 2.4; c.globalAlpha = 0.85; for (let i = 0; i < 5; i++) { c.rotate(PI2 / 5); c.beginPath(); for (let j = 0; j <= 10; j++) { const a = j * 0.2, d = R * (0.12 + j * 0.082); c.lineTo(cos(a) * d, sin(a) * d); } c.stroke(); } c.restore();
  }
  function shop(mid) {
    const { s, ox, oy } = cam, wild = st.crazy > 0, f = floor(now * (wild ? 15 : 7)) % 4, w = SHOP.w * s, h = SHOP.h * s, off = shopHit > 0 ? sin(shopHit * 60) * 3 : 0, q = 1 + (wild ? 0.018 * sin(now * 26) : 0) + hail * 0.05 * sin(now * 30);
    if (gold > 0.05) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) fire(ox + (SHOP.x + SHOP.w * (0.1 + (0.8 * i) / 6)) * s, oy + (SHOP.y + SHOP.h * 0.3) * s, 62 * gold, i, 0.9); c.globalCompositeOperation = 'source-over'; }
    c.save(); c.translate(ox + SHOP.x * s + w / 2 + off, oy + SHOP.y * s + h); c.scale(q, 2 - q); c.drawImage(pics.shop, (f % 2) * SHOP.w, floor(f / 2) * SHOP.h, SHOP.w, SHOP.h, -w / 2, -h, w, h); c.restore();
    if (st.safe > 0) { c.strokeStyle = 'rgba(170,255,205,.9)'; c.fillStyle = 'rgba(120,240,170,.2)'; c.lineWidth = 4; c.beginPath(); c.ellipse(mid.x, mid.y - h * 0.3, w * 0.52, h * 0.62, 0, 0, PI2); c.fill(); c.stroke(); }
  }
  function pot(o) { const down = o.t > 0.35, u = o.t - 0.35, up = down ? abs(sin(min(1, u * 3.2) * PI)) * 0.5 * (u < 0.32 ? 1 : 0) : 15 * (1 - (o.t / 0.35) ** 2), p = at(0, -4.7, up), w = 1.95 * p.k, squash = down && u < 0.12 ? 1 + 0.22 * (1 - u / 0.12) : 1; c.globalAlpha = clamp((o.T - o.t) * 5); stamp('pot', p.x, p.y - w * 0.3, w * 2, 0, squash, 2 - squash); c.globalAlpha = 1; }
  function finger() {
    const aim = st.aim;
    if (!aim || !aim.hits || st.t - aim.t > GUARD.calm) return;      // nobody there: nothing to show
    // the ring that lies on the ground holds everybody who is hurt more
    const o = at(aim.x, aim.y, high(aim.x, aim.y) + 0.05), age = st.t - aim.t, a = clamp((GUARD.calm - age) * 2.5), grow = 1 - (1 - clamp(age / 0.18)) ** 2, R = o.k * GUARD.reach * grow;
    c.save(); c.translate(o.x, o.y); c.scale(1, LIE); c.globalAlpha = 0.16 * a; c.fillStyle = '#FFE27A'; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill();
    c.globalAlpha = 0.9 * a; c.strokeStyle = '#FFF3B0'; c.lineWidth = 3; c.setLineDash([10, 9]); c.lineDashOffset = -now * 40; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.stroke(); c.setLineDash([]);
    c.restore();
  }
  function bit(p, target) {
    if (p.t < 0) return;
    const q = p.t / p.T, o = at(p.x, p.y, p.z), r = p.r * o.k;
    if (p.k === 0) { c.globalAlpha = 1 - q * q; c.fillStyle = p.hex; c.beginPath(); c.arc(o.x, o.y, r * (1 - q * 0.6), 0, PI2); c.fill(); } else if (p.k === 1) { const w = r * (0.75 + q * 0.75); c.globalAlpha = (1 - q) ** 0.7; c.drawImage(cloud, o.x - w, o.y - w, w * 2, w * 2); } else if (p.k === 3) { c.save(); c.globalAlpha = 1 - q ** 3; c.translate(o.x, o.y); c.rotate(p.spin + p.t * 9); if (p.long) { c.lineCap = 'round'; c.strokeStyle = p.hex; c.lineWidth = r * 0.7; c.beginPath(); c.moveTo(-r * p.long, 0); c.quadraticCurveTo(0, r * p.long * 0.8, r * p.long, 0); c.stroke(); } else { c.fillStyle = p.hex; c.beginPath(); c.moveTo(-r, -r * 0.6); c.lineTo(r, -r * 0.3); c.lineTo(r * 0.2, r); c.fill(); } c.restore(); } else {
      const u = target ? clamp((q - 0.55) / 0.45) ** 2 : 0, x = lerp(o.x, target?.x ?? 0, u), y = lerp(o.y, target?.y ?? 0, u), w = 20 * (0.35 + 0.65 * abs(cos(p.t * 13 + p.vx))), [cx, cy, cs] = CELL.coin;
      c.globalAlpha = 1; c.drawImage(pics.food, cx, cy, cs, cs, x - w / 2, y - 10, w, 20); if (q > 0.97) got();
    }
    c.globalAlpha = 1;
  }
  /** A step in time of what is only there to be looked at. */
  function move(dt) {
    now += dt; hurtBy = max(0, hurtBy - dt); shopHit = max(0, shopHit - dt); hail = max(0, hail - dt); jolt = max(0, jolt - dt * 2.4); gold = lerp(gold, st.crazy > 0 ? 1 : 0, 1 - 0.02 ** dt);
    for (const p of parts) { p.t += dt; if (p.t < 0) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= (p.k === 1 ? 1 : 13) * dt; const z = high(p.x, p.y); if (p.z < z + 0.1 && p.k !== 1) { p.z = z + 0.1; p.vz = abs(p.vz) * 0.4; p.vx *= 0.6; p.vy *= 0.6; } }
    parts = parts.filter((p) => p.t < p.T);
    for (const list of [texts, rings, pots, spills]) for (const o of list) o.t += dt;
    texts = texts.filter((o) => o.t < o.T); rings = rings.filter((o) => o.t < o.T); pots = pots.filter((o) => o.t < o.T); spills = spills.filter((o) => o.t < o.T);
  }
  const shown = (h) => !(h.delay > 0) && h.t > 0;
  /** One picture of the run. */
  function draw(state, dt = 0) {
    st = state;
    if (!pics) return;
    if (dt) move(dt);
    const { s, ox, oy } = cam, shake = max(st.shake * 9, jolt * 7), mid = at(0, 0, 0), live = st.hits.filter(shown), easy = lean();
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingQuality = easy ? 'low' : 'medium';
    c.save();
    if (shake) c.translate(sin(now * 71) * shake, cos(now * 83) * shake);
    plate('bg', (q) => { q.drawImage(pics.bg, ox, oy, 900 * s, 1950 * s); q.fillStyle = 'rgba(38,16,86,.17)'; q.fillRect(-EDGE, -EDGE, W + EDGE * 2, H + EDGE * 2); });
    if (gold > 0.02) { c.fillStyle = `rgba(68,16,46,${0.22 * gold})`; c.fillRect(-20, -20, W + 40, H + 40); }
    // the magic circle breathes; it turns to gold when the orders explode
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.1 + 0.1 * sin(now * 2.4) + 0.45 * gold; { const which = gold > 0.5 ? 1 : pots.length ? 2 : 0; plate('runes' + which, (q) => q.drawImage(runes[which], ox, oy, 900 * s, 1950 * s)); } c.globalAlpha = 1;
    if (gold > 0.02) glow(mid.x, mid.y, 250, '#FF8C1E', 0.2 * gold); else if (!easy) glow(mid.x, mid.y + 20, 150, '#FFBE6E', 0.16 + 0.03 * sin(now * 7));
    if (gold > 0.02 && !easy) { c.save(); c.translate(mid.x, mid.y); c.scale(1, LIE); c.rotate(now * 0.5); c.fillStyle = `rgba(255,180,60,${0.1 * gold})`; for (let i = 0; i < 12; i++) { c.rotate(PI2 / 12); c.beginPath(); c.moveTo(-8, 0); c.lineTo(-38, -340); c.lineTo(38, -340); c.lineTo(8, 0); c.fill(); } c.restore(); }
    c.globalCompositeOperation = 'source-over';
    for (const r of st.rifts) hole(r);
    for (const k of st.kings) if (k.born < 1.6) { kings.set(k.id, kings.get(k.id) ?? { x: k.x, y: k.y }); hole({ ...kings.get(k.id), t: k.born, end: 1.1 }, 2.4); }
    for (const o of spills) lies(o.x, o.y, high(o.x, o.y) + 0.02, (k) => {
      const q = o.t / o.T, R = o.r * k * min(1, 0.45 + o.t * 7);
      c.globalAlpha = min(1, (1 - q) * 2.2) * 0.95; c.fillStyle = o.hex; c.beginPath();
      for (let i = 0; i <= 44; i++) { const a = (i / 44) * PI2, r = R * (0.76 + 0.13 * sin(a * 3 + o.seed) + 0.08 * sin(a * 5 + o.seed * 2)); c.lineTo(cos(a) * r, sin(a) * r); }
      c.fill();
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + o.seed, r = R * (1 + 0.16 * (i % 3)); c.beginPath(); c.arc(cos(a) * r, sin(a) * r, R * (0.07 + 0.03 * (i % 3)), 0, PI2); c.fill(); }
      if (o.core) { c.fillStyle = o.core; c.beginPath(); c.arc(0, 0, R * 0.36, 0, PI2); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(-R * 0.12, -R * 0.12, R * 0.08, 0, PI2); c.fill(); }
    });
    c.globalAlpha = 1;
    for (const h of live) UNDER[h.mode]?.(h, h.t / h.T);
    for (const r of rings) { const q = r.t / r.T; lies(r.x, r.y, r.z, (k) => { c.globalAlpha = (1 - q) * 0.9; c.strokeStyle = r.hex; c.lineWidth = (r.wide ? 26 : 7) * (1 - q) + 1; c.beginPath(); c.arc(0, 0, r.r * k * (1 - (1 - q) ** 3), 0, PI2); c.stroke(); }); c.globalAlpha = 1; }
    // everything that stands, from the back to the front
    const list = st.mons.map((m) => [m.y, monster, m]);
    for (const k of st.kings) list.push([k.y, king, k]);
    PILLARS.forEach(([x, y, w, h, sx], i) => list.push([sin((PI / 4) * i) * POST - 0.5, () => c.drawImage(pics.pillars, sx, 0, w, h, ox + x * s, oy + y * s, w * s, h * s)]));
    list.push([-1.2, shop, mid]);
    for (const o of pots) list.push([-5.6, pot, o]);
    for (const h of live) {
      if (h.mode === 'spout') { for (let j = 0; j < 3; j++) list.push([sin(h.a + h.off) * (2.5 + j * 4), () => spout(h, 1.4 + j * 4, 5.4 + j * 4)]); continue; }
      if (OVER[h.mode] && (h.mode === 'fire' || h.mode === 'hell' || h.x !== undefined)) list.push([(h.y ?? 0) - 0.7, OVER[h.mode], h]);
    }
    list.sort((a, b) => b[0] - a[0]);
    for (const [, paint, what] of list) paint(what);
    for (const h of live) if (h.mode === 'arc') thread(h);
    if (!easy) { c.globalCompositeOperation = 'lighter'; PILLARS.forEach(([x, y, w], i) => glow(ox + (x + w / 2) * s, oy + (y + 26) * s, (30 + 5 * sin(now * 9 + i * 2)) * (1 + gold * 0.6), gold > 0.3 ? '#FFC850' : '#FF963C', 0.42 + 0.1 * sin(now * 13 + i))); c.globalCompositeOperation = 'source-over'; }
    const target = purse();
    for (const p of parts) bit(p, target);
    finger();
    for (const k of st.kings) if (k.count > 0 && !k.done) bubble(k);
    c.textAlign = 'center';
    for (const big of [false, true]) for (const o of texts) {
      if (!!o.bang !== big) continue;
      const q = o.t / o.T, p = at(o.x, o.y, o.z + q * (big ? 0.9 : 1.4)), x = clamp(p.x, 24, W - 24), px = o.px * (big ? 1 + 0.75 * max(0, 1 - o.t * 7) : min(1, 0.6 + q * 4));
      if (big && o.t < 0.3) { const r = o.px * (0.9 + o.t * 3.4), a = 1 - o.t / 0.3; c.globalAlpha = a; c.fillStyle = '#FF5A1E'; spikes(x, p.y - o.px * 0.32, r * 1.18, o.t * 3); c.fillStyle = '#FFD23C'; spikes(x, p.y - o.px * 0.32, r * 0.86, o.t * 3 + 0.2); }
      c.globalAlpha = clamp((1 - q) * 2.4); c.font = `900 ${floor(px)}px ${FONT}`; outlined(o.text, x, p.y, o.hex, o.line ?? '#3A1D5C', big ? 6.5 : o.px < 16 ? 3.4 : 4.5);
    }
    c.globalAlpha = 1;
    c.restore();
    if (st.event?.id === 'rain') { c.fillStyle = 'rgba(40,70,140,.2)'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(190,220,255,.5)'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < (easy ? 18 : 46); i++) { const x = ((i * 97.3 + now * 90) % (W + 60)) - 30, y = ((i * 211.7 + now * 1100) % (H + 60)) - 30; c.moveTo(x, y); c.lineTo(x - 5, y + 24); } c.stroke(); }
    if (st.still > 0 || (st.event?.id === 'light' && st.event.left > 3)) { c.fillStyle = 'rgba(120,200,255,.14)'; c.fillRect(0, 0, W, H); }
    const edge = (hex, a) => { const q = c.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.62), [r, g, b] = rgb(hex); q.addColorStop(0, `rgba(${r},${g},${b},0)`); q.addColorStop(1, `rgba(${r},${g},${b},${a})`); c.fillStyle = q; c.fillRect(0, 0, W, H); };
    if (hurtBy > 0) edge('#FF1E1E', min(0.8, hurtBy * 1.4));
    else if (gold > 0.02 && !easy) edge('#FF7814', 0.36 * gold);
  }
  /** Too slow for this phone: a little less sharp, and when that does not help fewer sparks. gone: ms since the last picture. */
  function pace(gone) {
    if (gone > 400) return;
    slowness = frames++ ? lerp(slowness, gone, 0.08) : gone;
    if (frames < 24 || slowness < 27) return;
    if (dpr > 1) { sharp += slowness > 45 ? 0.7 : 0.35; resize(); } else if (!tired && slowness > 34) tired = true; else return;
    frames = 0;
  }
  const clear = () => { parts = []; texts = []; rings = []; pots = []; spills = []; kings.clear(); gold = hurtBy = shopHit = hail = jolt = 0; };
  return { load, resize, draw, hear, spot, pace, clear, get dpr() { return dpr; }, get ready() { return !!pics; } };
}
