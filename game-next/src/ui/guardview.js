// The picture of a run of 外卖守店: a painted altar (900 x 1950 points, seen from above at 48 degrees) and everything that
// moves upon it, drawn flat but in the right place and size, so that a crowd of 170 stays smooth on a phone. It only looks
// at the state of game/guard-run.js and hears its events; sparks, numbers and trails are its own. The orders are painted in
// green and dyed when a run is loaded: only the colours that stage needs.
import { camera, ground, UP, POST, REACH } from '../game/guard-run.js';
import { GUARD, KINDS, SKILLS, EVOLVES, KNOCK, FOES as CAST, HIGH_UP, RISE, FOOD } from '../game/guard-data.js';
import { SHEET } from './foesheet.js';
import { FOES_SHOWN, GROW_SHOWN, LANE_SHOWN, ROUND_SHOWN } from '../upcoming.js';
import { lastLooks } from './guardlast.js';
import { LIGHTS } from './lifeicons.js';
import { t } from '../lang/lang.js';

const { PI, sin, cos, min, max, abs, floor, hypot, atan2 } = Math, PI2 = PI * 2, LIE = 0.72;       // LIE: how flat a circle on the ground looks
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), chance = Math.random;
const FONT = (ROUND_SHOWN ? '"TJR",' : '') + '"PingFang SC","Noto Sans SC","Microsoft YaHei","WenQuanYi Zen Hei",Kanit,sans-serif';

/* ------------------------------------------------------------ the pictures */

// From far away lines and sparks are thinner than near by; numbers and words stay as large as they have to be to be read.
const HEFT = 0.95, BULK = 1.12;      // HEFT: how large an order is on the picture, times its own size
const SHEETS = [...(LANE_SHOWN ? [] : ['bg', 'shop', 'pillars', 'runes']), ...(FOES_SHOWN ? [] : ['foes']), 'bosses', 'food'];
// where things stand in their pictures; four steps beside each other, three views (front, side, back) below each other
const FOES = { box: [0, 156, 178, 71, 170], cup: [624, 130, 177, 57, 169], bag: [1144, 141, 155, 63, 147], tiffin: [1708, 138, 143, 63, 135], hurry: [2260, 136, 173, 60, 165] };     // x, width, height, middle, foot
const FOE_PPU = 42;
export const KING = { w: 300, h: 343, foot: 335, ppu: 88, row: { king: 0, bag: 1, cup: 2, box: 3, hurry: 4 } };
const SHOP = { x: 374, y: 756.6, w: 152, h: 86.5 };
const PILLARS = [[567.9, 727.9, 76, 202, 0], [523.3, 646.6, 88, 237, 78], [431.9, 614.2, 68, 241, 168], [333, 646.6, 88, 237, 238], [294.7, 727.9, 76, 201, 328], [329.3, 830.6, 89, 144, 406], [431.5, 877.6, 77, 102, 497], [526.9, 825.6, 89, 154, 576]];
export const CELL = { noodle: [640, 0, 640], roti: [0, 640, 460], pot: [460, 640, 320], rider_right: [790, 660, 192], rider_left: [990, 660, 192], rider_up: [790, 860, 192], rider_down: [990, 860, 192] };
['wonton', 'duck', 'crab', 'peach', 'prawn', 'oyster', 'cube', 'crown', 'packet', 'ice', 'nball', 'leaf', 'slice', 'fish', 'coin', 'dish'].forEach((name, i) => { CELL[name] = [160 * (i % 4), 160 * floor(i / 4), 160]; });
const BODY = ['box', 'cup', 'bag', 'tiffin'], PLAIN = { box: '#FFB01F', cup: '#3FA7FF', bag: '#FF4B2E', tiffin: '#22B573' };
/** How an order looks: [body, colour]; an ordinary one and a big one keep the body they came with. */
const LOOK = {
  hurry: ['hurry', '#FF4B2E'], gold: ['bag', '#FFD21E'], group: ['box', '#A75BF0'], mini: ['box', '#A75BF0'], urge: ['cup', '#FF4F9A'], veil: ['bag', '#6F7FB4'],
  hop: ['bag', '#A6E81E'], mender: ['cup', '#FFF1DC'], cool: ['tiffin', '#F1F5FF'], blink: ['cup', '#B04BFF'], tin: ['box', '#A3AFBD'], angry: ['box', '#4A2436'],
  rich: ['tiffin', '#FFC61A'], swift: ['hurry', '#8A4BF0'], stout: ['tiffin', '#55618C'], both: ['box', '#C01E4E'],
};
const lookOf = (m) => LOOK[m.kind] ?? [BODY[m.body], PLAIN[BODY[m.body]]];
/** One of the casts of game/foes.js, if it is one: élites, small ones and the golden guest walk in the picture of somebody of the cast. */
export const castOf = ({ kind, look }) => (CAST[look] ? look : CAST[kind] ? kind : null);

let art = null;
/** All pictures, once; asked for again when it did not work. */
export function loadGuardArt() {
  art ??= Promise.all(SHEETS.map((name) => new Promise((done, fail) => { const one = new Image(); one.onload = () => done([name, one]); one.onerror = () => fail(new Error(name)); one.src = `assets/guard/${name}.webp`; }))).then(Object.fromEntries);
  art.catch(() => { art = null; });
  return art;
}
const load_ = (src) => new Promise((done, fail) => { const one = new Image(); one.onload = () => done(one); one.onerror = () => fail(new Error(src)); one.src = src; });
const casts = new Map();
/** The picture of a cast (1 to 10), once. */
export function loadCast(n) {
  if (!casts.has(n)) { const pic = load_(`assets/guard/foes-${n}.webp`); casts.set(n, pic); pic.catch(() => casts.delete(n)); }
  return casts.get(n);
}
/** The ground of a 大关 (GROUNDS in ../game/foes.js), once; without it the forest of the beginning stays. */
const grounds = new Map();
const loadGround = (n) => { if (!grounds.has(n)) { const pic = load_(`assets/guard/bg-${n}.webp`); grounds.set(n, pic); pic.catch(() => grounds.delete(n)); } return grounds.get(n).catch(() => null); };
export const paper = (w, h, paint, more) => { const k = document.createElement('canvas'); k.width = w; k.height = h; paint(k.getContext('2d', more), k); return k; };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** The green of a piece of a picture becomes this colour; eyes, teeth and steel stay. */
export const dyed = (pic, x, y, w, h, hex, more = 1.1) => paper(w, h, (c) => {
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

/** Somebody of a cast, four steps in three views, as he is or in one colour: hex, how much of it. */
export const TINT = { cold: ['#4FB4FF', 0.62], dark: ['#2A1810', 0.74], gold: ['#FFB400', 0.5], white: ['#FFFFFF', 0.9] };
const figure = (pic, [, x, y, w, h], tint) => paper(w * 4, h * 3, (c) => {
  c.drawImage(pic, x, y, w * 4, h * 3, 0, 0, w * 4, h * 3);
  if (!tint) return;
  const [hex, much] = TINT[tint];
  if (tint !== 'dark') { c.globalCompositeOperation = 'color'; c.fillStyle = hex; c.fillRect(0, 0, w * 4, h * 3); }
  c.globalCompositeOperation = tint === 'gold' ? 'overlay' : 'source-over'; c.globalAlpha = much * (tint === 'cold' ? 0.5 : 1); c.fillStyle = hex; c.fillRect(0, 0, w * 4, h * 3);
  c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(pic, x, y, w * 4, h * 3, 0, 0, w * 4, h * 3);
});

const glows = new Map(), sheets = new Map();
export const glowOf = (hex) => { if (!glows.has(hex)) glows.set(hex, paper(96, 96, (c) => { const q = c.createRadialGradient(48, 48, 0, 48, 48, 48), [r, g, b] = rgb(hex); q.addColorStop(0, `rgba(${r},${g},${b},1)`); q.addColorStop(0.35, `rgba(${r},${g},${b},.55)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`); c.fillStyle = q; c.fillRect(0, 0, 96, 96); })); return glows.get(hex); };
let cloud = null, flame = null, fume = null, murk = null, omelette = null, fruit = null, runes = null;
const FROZEN = '#5CC4FF', DARK = '#5A3A2A';          // who walks slowly in the cold is blue all over, who has coffee over the eyes is black
function extras(pics) {
  cloud ??= paper(96, 96, (c) => { const q = c.createRadialGradient(38, 32, 4, 48, 48, 47); q.addColorStop(0, '#FFFFFF'); q.addColorStop(0.62, '#FBF1FF'); q.addColorStop(0.94, '#CDB8EA'); q.addColorStop(1, 'rgba(205,184,234,0)'); c.fillStyle = q; c.beginPath(); c.arc(48, 48, 47, 0, PI2); c.fill(); });
  flame ??= paper(64, 96, (c) => { for (const [w, h, hex] of [[27, 88, 'rgba(255,74,16,.85)'], [19, 66, 'rgba(255,150,30,.95)'], [10, 42, 'rgba(255,240,170,1)']]) { c.fillStyle = hex; c.beginPath(); c.moveTo(32, 94 - h); c.bezierCurveTo(32 + w * 0.5, 94 - h * 0.62, 32 + w, 94 - h * 0.5, 32 + w * 0.92, 94 - h * 0.22); c.bezierCurveTo(32 + w * 0.8, 96, 32 - w * 0.8, 96, 32 - w * 0.92, 94 - h * 0.22); c.bezierCurveTo(32 - w, 94 - h * 0.45, 32 - w * 0.35, 94 - h * 0.55, 32, 94 - h); c.fill(); } });
  fume ??= paper(96, 96, (c) => { const q = c.createRadialGradient(40, 36, 3, 48, 48, 47); q.addColorStop(0, 'rgba(232,190,255,.95)'); q.addColorStop(0.45, 'rgba(168,92,236,.8)'); q.addColorStop(0.8, 'rgba(112,38,190,.45)'); q.addColorStop(1, 'rgba(90,20,160,0)'); c.fillStyle = q; c.beginPath(); c.arc(48, 48, 47, 0, PI2); c.fill(); });
  murk ??= paper(96, 96, (c) => { const q = c.createRadialGradient(42, 38, 3, 48, 48, 47); q.addColorStop(0, 'rgba(96,66,50,.95)'); q.addColorStop(0.45, 'rgba(48,28,20,.85)'); q.addColorStop(0.8, 'rgba(26,14,10,.5)'); q.addColorStop(1, 'rgba(20,10,8,0)'); c.fillStyle = q; c.beginPath(); c.arc(48, 48, 47, 0, PI2); c.fill(); });
  // 榴莲: a husk of spikes
  fruit ??= paper(120, 120, (c) => {
    c.translate(60, 60); c.lineJoin = 'round';
    const husk = (r, long, n, hex, line) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * PI) / n, q = i % 2 ? r : r + long; c.lineTo(cos(a) * q, sin(a) * q * 1.06); } c.closePath(); c.fillStyle = hex; c.fill(); if (line) { c.lineWidth = 3; c.strokeStyle = line; c.stroke(); } };
    husk(42, 13, 15, '#7E9A2E', '#3E5212');
    const q = c.createRadialGradient(-14, -18, 4, 0, 0, 46); q.addColorStop(0, '#D6E27A'); q.addColorStop(0.6, '#9DB43C'); q.addColorStop(1, '#6E8A24'); c.fillStyle = q; c.beginPath(); c.arc(0, 0, 41, 0, PI2); c.fill();
    for (let ring = 0; ring < 3; ring++) for (let i = 0, n = [1, 6, 12][ring]; i < n; i++) { const a = (i * PI2) / n + ring, r = [0, 17, 32][ring], x = cos(a) * r, y = sin(a) * r; c.fillStyle = '#5E7A1C'; c.beginPath(); c.moveTo(x - 7, y + 6); c.lineTo(x, y - 9); c.lineTo(x + 7, y + 6); c.closePath(); c.fill(); c.fillStyle = '#C9DA66'; c.beginPath(); c.moveTo(x - 6, y + 5); c.lineTo(x, y - 9); c.lineTo(x, y + 5); c.closePath(); c.fill(); }
    c.fillStyle = '#6B4A22'; c.fillRect(-5, -66, 10, 16);
  });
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

/**
 * The things of those who fight from afar, each like nothing the kitchen sends out. r: how large; turn: the way it flies on the screen.
 * @param {CanvasRenderingContext2D} c
 */
export function thrownOn(c, clock, glow) {
  const line = (x, y, u, v, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); }, dot = (x, y, r, hex, rim = true) => { c.fillStyle = hex; c.beginPath(); c.arc(x, y, r, 0, PI2); if (rim) { c.lineWidth = r * 0.5; c.strokeStyle = '#2A1840'; c.stroke(); } c.fill(); };
  return {
    pack(r) { c.rotate(clock() * 9); c.fillStyle = '#FF7A2E'; c.fillRect(-r, -r * 0.8, r * 2, r * 1.6); c.strokeRect(-r, -r * 0.8, r * 2, r * 1.6); c.fillStyle = '#FFF3DC'; c.fillRect(-r, -r * 0.25, r * 2, r * 0.5); },
    stick(r, turn) { c.rotate(turn); c.lineWidth = r * 0.42; c.strokeStyle = '#4A2A12'; line(-r * 2, 0, r * 2, 0, r * 0.7); c.strokeStyle = '#E9B872'; line(-r * 2, 0, r * 2, 0, r * 0.36); for (const [x, hex] of [[-0.6, '#D8402A'], [0.3, '#F2C14A'], [1.1, '#7DBB4E']]) dot(x * r, 0, r * 0.62, hex); },
    venom(r) { dot(0, 0, r * (1 + 0.12 * sin(clock() * 20)), '#8E3FE0'); dot(-r * 0.35, -r * 0.35, r * 0.34, '#E3C2FF', false); },
    thorn(r, turn) { c.rotate(turn); c.fillStyle = '#5FD07F'; c.beginPath(); c.moveTo(r * 2.2, 0); c.lineTo(-r * 1.3, -r * 0.5); c.lineTo(-r * 0.8, 0); c.lineTo(-r * 1.3, r * 0.5); c.closePath(); c.stroke(); c.fill(); },
    arrow(r, turn) { c.rotate(turn); c.strokeStyle = '#3A2010'; line(-r * 2.1, 0, r * 1.5, 0, r * 0.62); c.strokeStyle = '#D9A05A'; line(-r * 2.1, 0, r * 1.5, 0, r * 0.28); c.strokeStyle = '#2A1840'; c.lineWidth = r * 0.3; c.fillStyle = '#E8EDF5'; c.beginPath(); c.moveTo(r * 2.5, 0); c.lineTo(r * 1.2, -r * 0.7); c.lineTo(r * 1.2, r * 0.7); c.closePath(); c.stroke(); c.fill(); c.fillStyle = '#E8483A'; c.fillRect(-r * 2.3, -r * 0.6, r * 0.8, r * 1.2); },
    bone(r) { c.rotate(clock() * 11); c.strokeStyle = '#4A3A2A'; line(-r, 0, r, 0, r * 1.05); for (const x of [-r, r]) for (const y of [-0.4, 0.4]) dot(x * 1.15, y * r, r * 0.5, '#FFF7E2'); c.strokeStyle = '#FFF7E2'; line(-r, 0, r, 0, r * 0.62); },
    snow(r) { dot(0, 0, r * 1.15, '#F4FBFF'); dot(r * 0.3, r * 0.35, r * 0.55, '#BFE3FA', false); dot(-r * 0.3, -r * 0.35, r * 0.4, '#FFFFFF', false); },
    lava(r) { glow(0, 0, r * 3, '#FF6A1E', 0.8); dot(0, 0, r * 1.1, '#FF7A1E'); dot(0, 0, r * 0.55, '#FFE27A', false); },
    ink(r) { dot(0, 0, r * 1.1, '#3A2468'); dot(r * 0.9, r * 0.5, r * 0.45, '#3A2468'); dot(-r * 0.35, -r * 0.4, r * 0.3, '#A98BE8', false); },
    beam(r, turn) { c.rotate(turn); c.lineCap = 'round'; for (const [hex, w] of [['#5A1EB0', 1.5], ['#C86AFF', 0.95], ['#FFFFFF', 0.4]]) { c.strokeStyle = hex; line(-r * 2.4, 0, r * 1.6, 0, r * w); } },
  };
}

/**
 * What tells the kinds apart besides their colour. x, y: where it stands; u: how wide it is, half; top: over its head; now, id: so that it moves.
 */
function adorn(c, kind, { x, y, u, top, now = 0, id = 0, film = 0, worn = 0, can = KINDS[kind] }) {
  const mark = (r, fill, shape) => { const by = top - r - 1 + sin(now * 4 + id) * 0.8; c.save(); c.translate(x, by); c.lineJoin = 'round'; shape(r); c.lineWidth = r * 0.62; c.strokeStyle = '#1D1540'; c.stroke(); c.fillStyle = fill; c.fill(); c.restore(); };
  if (film > 0) {      // a bubble of cling film
    c.fillStyle = 'rgba(190,236,255,.3)'; c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = max(1, u * 0.1); c.beginPath(); c.ellipse(x, y - u * 1.02, u * 1.22, u * 1.36, 0, 0, PI2); c.fill(); c.stroke();
    c.lineWidth = max(1.2, u * 0.16); c.lineCap = 'round'; c.beginPath(); c.ellipse(x, y - u * 1.02, u * 0.92, u * 1.05, 0, PI * 1.12, PI * 1.42); c.stroke();
  }
  if (can?.mends) mark(max(4.5, u * 0.5), '#2FD36B', (r) => { const a = r * 0.36; c.beginPath(); for (const [p, q] of [[-a, -r], [a, -r], [a, -a], [r, -a], [r, a], [a, a], [a, r], [-a, r], [-a, a], [-r, a], [-r, -a], [-a, -a]]) c.lineTo(p, q); c.closePath(); });
  if (kind === 'cool' || can?.cool) mark(max(4.5, u * 0.48), '#FFD24A', (r) => { c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.9, -r * 0.6); c.quadraticCurveTo(r * 0.95, r * 0.5, 0, r); c.quadraticCurveTo(-r * 0.95, r * 0.5, -r * 0.9, -r * 0.6); c.closePath(); });
  if (can?.rage) mark(max(5, u * 0.5), '#FF4B3A', (r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.46 : r; c.lineTo(cos(a) * q, sin(a) * q); } c.closePath(); });
  if (can?.rage && worn > 0.15) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = worn * 0.6; c.drawImage(glowOf('#FF3A1E'), x - u * 1.7, y - u * 2.6, u * 3.4, u * 3.4); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
}
/** One kind of order alone, on a small canvas (the lobby). */
export async function paintFoe(canvas, kind, as = null) {
  if (CAST[as ?? kind]) {
    const at = SHEET[as ?? kind], pic = await loadCast(at[0]), [, x, y, w, h] = at, c = canvas.getContext('2d'), k = Math.min(canvas.width / w, canvas.height / h) * 0.98;
    c.imageSmoothingQuality = 'high'; c.drawImage(pic, x + w, y, w, h, canvas.width / 2 - (w / 2) * k, canvas.height - 1 - h * k, w * k, h * k);
    return;
  }
  const pics = await loadGuardArt(), [name, hex] = LOOK[kind] ?? (kind === 'double' ? ['tiffin', PLAIN.tiffin] : ['bag', PLAIN.bag]), [from, w, h, cx, foot] = FOES[name], sheet = dyed(pics.foes, from, 0, w, h, hex), c = canvas.getContext('2d'), more = KINDS[kind].film ? 0.74 : ['mender', 'cool', 'angry'].includes(kind) ? 0.8 : 0.98, k = Math.min(canvas.width / w, canvas.height / h) * more, x = canvas.width / 2, y = canvas.height - (KINDS[kind].film ? canvas.height * 0.13 : 2) - (h - foot) * k;
  c.drawImage(sheet, x - cx * k, y - foot * k, w * k, h * k);
  adorn(c, kind, { x, y: y + 2, u: 0.36 * w * k, top: y - (foot - 8) * k, film: KINDS[kind].film ?? 0 });
}
/** One who has a face of his own (coinrun.js) comes in a chest full of coins: four pictures of a walk, side by side like the other bosses. */
const FACES = new Map();
async function loadFace(face) {
  if (FACES.has(face)) return;
  const pic = (src) => new Promise((done, fail) => { const one = new Image(); one.onload = () => done(one); one.onerror = () => fail(new Error(src)); one.src = src; });
  const [who, chest] = await Promise.all([pic(`assets/boss/${face}.webp`), pic('assets/ui/chest-open.webp')]);
  FACES.set(face, paper(KING.w * 4, KING.h, (c) => {
    c.imageSmoothingQuality = 'high';
    for (let i = 0; i < 4; i++) {
      const box = () => c.drawImage(chest, 17, 18, 166, 181, 10, KING.foot - 304, 279, 304);
      c.save(); c.beginPath(); c.rect(i * KING.w, 0, KING.w, KING.h); c.clip(); c.translate(i * KING.w, 0);
      box();
      c.save(); c.translate(140, 262); c.rotate([-0.05, 0, 0.05, 0][i]); c.drawImage(who, 560, 560, 560, 560, -160, -306 + (i % 2) * 6, 318, 318); c.restore();
      c.beginPath(); c.moveTo(0, 214); c.quadraticCurveTo(60, 196, 110, 214); c.quadraticCurveTo(170, 236, 220, 208); c.lineTo(300, 176); c.lineTo(300, 343); c.lineTo(0, 343); c.closePath(); c.clip(); box();
      c.restore();
    }
  }));
}
/** A boss alone, on a small canvas (the lobby). */
export async function paintBoss(canvas, { body, hex }) {
  const pics = await loadGuardArt(), sheet = dyed(pics.bosses, 0, KING.h * KING.row[body], KING.w, KING.h, hex), k = Math.min(canvas.width / KING.w, canvas.height / KING.h);
  canvas.getContext('2d').drawImage(sheet, (canvas.width - KING.w * k) / 2, canvas.height - KING.h * k, KING.w * k, KING.h * k);
}

/** The shop, still, for the lobby: in the land of this stage (ground: its number, see GROUNDS), or at the altar in the forest of the beginning. ok(): false when another stage is being looked at by now. */
export async function paintPlace(canvas, ground_ = 0, ok = () => true, bare = false) {
  const c = canvas.getContext('2d'), { width: w, height: h } = canvas, land = ground_ ? await loadGround(ground_) : null;
  if (land) {
    // the far end of the land, with what is special there, and the shop in front of it; the picture is 900 units wide like the one of the run
    const { shop } = await loadGuardArt(), px = land.width / 900, k = w / 900, big = 1.62, foot = 0.775 * h;
    if (!ok()) return;
    c.clearRect(0, 0, w, h); c.imageSmoothingQuality = 'high'; c.drawImage(land, 0, (NEAR[ground_] ?? 110) * px, 900 * px, (h / k) * px, 0, 0, w, h); c.fillStyle = 'rgba(16,8,46,.12)'; c.fillRect(0, 0, w, h);
    if (bare) return;
    const sw = SHOP.w * big * k, sh = SHOP.h * big * k, x = w / 2 - sw / 2, dark = c.createRadialGradient(0, 0, 0, 0, 0, sw * 0.66);
    dark.addColorStop(0, 'rgba(14,8,40,.62)'); dark.addColorStop(0.6, 'rgba(14,8,40,.4)'); dark.addColorStop(1, 'rgba(14,8,40,0)');
    c.save(); c.translate(w / 2, foot - sh * 0.1); c.scale(1, 0.42); c.fillStyle = dark; c.fillRect(-sw, -sw, sw * 2, sw * 2); c.restore();
    c.drawImage(shop, 0, 0, SHOP.w * 2, SHOP.h * 2, x, foot - sh, sw, sh);
    return;
  }
  const pic = await new Promise((done, fail) => { const one = new Image(); one.onload = () => done(one); one.onerror = () => fail(new Error('place')); one.src = 'assets/guard/place.webp'; });
  if (ok()) c.drawImage(pic, 0, 0, w, (w / pic.width) * pic.height);
}
/** From which row of its picture the lobby shows a land: so that what is special in it stands over the shop. */
const NEAR = { 1: 170, 2: 150, 4: 105, 5: 150, 6: 75, 7: 90, 8: 105, 9: 120, 10: 105 };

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
  let pics = null, cam = camera(412, 725), W = 412, H = 725, sharp = 0, dpr = 1, now = 0, parts = [], texts = [], rings = [], pots = [], spills = [], gold = 0, hurtBy = 0, shopHit = 0, hail = 0, jolt = 0, st = null, said = 0, told = -9, weakly = -9, missed = -9, land = null, lead = null, own = null, dusk = 0, lately = 0, lost = 0, frames = 0, slowness = 0;
  const at = (x, y, z = 0) => cam.at(x, y, z), high = (x, y) => ground(hypot(x, y));

  function resize() {
    W = canvas.clientWidth || 412; H = canvas.clientHeight || 725;
    const seen = canvas.getBoundingClientRect().width / W || 1;       // a page that has grown with a large screen (even.css --z)
    dpr = max(1, min(lean() ? 1 : 2, (window.devicePixelRatio || 1) * seen) - sharp);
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
  const figures = new Map(), walker = (id, tint) => { const key = `cast ${id} ${tint}`; if (!sheets.has(key)) sheets.set(key, figure(figures.get(id), SHEET[id], tint)); return sheets.get(key); };
  const kingSheet = ({ body, hex, face }) => { if (FACES.has(face)) return FACES.get(face); const key = 'king' + body + hex; if (!sheets.has(key)) sheets.set(key, dyed(pics.bosses, 0, KING.h * KING.row[body], KING.w * 4, KING.h, hex)); return sheets.get(key); };
  /** Everything a stage needs, before it begins. bosses, kinds: who may come. */
  async function load(bosses = [], ids = [], ground_ = 0) {
    pics = await loadGuardArt();
    land = GROW_SHOWN && ground_ ? await loadGround(ground_) : null; plates.delete('bg');
    extras(pics);
    if (sheets.size > (GROW_SHOWN ? 34 : 26)) sheets.clear();          // colours of other stages
    const cast = ids.filter((id) => CAST[id]);
    if (cast.length) { const got = await Promise.all([...new Set(cast.map((id) => SHEET[id][0]))].map(async (n) => [n, await loadCast(n)])), pic = Object.fromEntries(got); for (const id of cast) { figures.set(id, pic[SHEET[id][0]]); for (const tint of GROW_SHOWN ? ['', 'cold', 'white'] : ['', 'cold']) walker(id, tint); await null; } }
    if (!FOES_SHOWN) for (const body of BODY) { foe(body, PLAIN[body]); foe(body, FROZEN); await null; }
    if (!FOES_SHOWN) { foe('hurry', FROZEN); for (const id of ids) if (LOOK[id]) foe(...LOOK[id]); }
    for (const { face } of bosses) if (face) await loadFace(face);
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
  const ringOf = (x, y, r, hex, { T = 0.42, wide = false, z = high(x, y) } = {}) => { if (rings.length < (lean() ? 8 : 40)) rings.push({ x, y, z: z + 0.04, t: 0, T, r, hex: own ?? hex, wide }); };      // own: while a dish lands, everything of it in its colour
  function burst(x, y, z, hex, n = 10, power = 1) {
    for (let i = 0; i < n * few(); i++) { const a = chance() * PI2, v = (2.2 + chance() * 4.6) * power; parts.push({ k: 0, t: 0, T: 0.45 + chance() * 0.3, x, y, z: z + 0.6, vx: cos(a) * v, vy: sin(a) * v, vz: 2.4 + chance() * 4, hex: chance() < 0.35 ? '#fff' : hex, r: 0.13 + chance() * 0.16 }); }
  }
  /** Pieces that fly about: splinters of ice, egg shell, crumbs; `long`: strands of noodles or greens. */
  function shards(x, y, z, hexes, n = 6, { power = 1, size = 0.2, long = 0 } = {}) { if (!room(330)) return; for (let i = 0; i < n * few(); i++) { const a = chance() * PI2, v = (2.3 + chance() * 4) * power; parts.push({ k: 3, t: 0, T: 0.5 + chance() * 0.3, x, y, z: z + 0.6, vx: cos(a) * v, vy: sin(a) * v, vz: 2.6 + chance() * 3.6, hex: hexes[i % hexes.length], r: size * 1.45 * (0.7 + chance() * 0.7), spin: chance() * 6, long }); } }
  /** What is spilt on the ground, for a moment: a blot with drops around it. */
  const spill = (x, y, r, hex, core = null, T = 0.9) => { if (!lean() && spills.length < 16) spills.push({ x, y, r, hex, core, t: 0, T, seed: chance() * 9 }); };
  function puff(x, y, z, n = 4, size = 1) { for (let i = 0; i < n * few(); i++) { const a = chance() * PI2; parts.push({ k: 1, t: 0, T: 0.4 + chance() * 0.25, x: x + cos(a) * 0.3 * size, y: y + sin(a) * 0.3 * size, z: z + 0.4 + chance() * 0.5, vx: cos(a) * 1.5 * size, vy: sin(a) * 1.5 * size, vz: 1 + chance(), r: (0.52 + chance() * 0.42) * size }); } }
  function coins(x, y, z, n) { for (let i = 0; i < n; i++) { const a = chance() * PI2; parts.push({ k: 2, t: -i * 0.03, T: 0.95 + chance() * 0.2, x, y, z: z + 0.8, vx: cos(a) * 1.6, vy: sin(a) * 1.6, vz: 5 + chance() * 2, r: 0.42 }); } }
  const word = (x, y, z, text, hex = '#fff', px = 17, T = 0.8, more = null) => { texts.push({ x, y, z, text, hex, px, t: 0, T, ...more }); };
  /** So many numbers of a kind at once, so that the small ones never hide the large. */
  const MOST = { sore: GROW_SHOWN ? 4 : 9, plain: 10, fire: 8, smoke: 8, cold: 6, crit: GROW_SHOWN ? 5 : 9, boss: 12 }, spare = (kind) => { let n = 0; for (const o of texts) if (o.kind === kind) n++; return n < MOST[kind] * (lean() ? 0.6 : 1); };
  // small and white: an ordinary touch; large, gold and with a bang: 暴击; red burns, violet smokes, blue is cold
  /** One dish, one number: what it does in half a second is told together, in its colour; only 暴击 and 弱点 jump out by themselves. */
  const piles = new Map(), hexOf = (id) => FOOD[id]?.hex ?? '#FFFFFF';
  function pile(e, x, y, z) {
    const key = `${e.by}${e.boss ? '!' : ''}`; let o = piles.get(key);
    if (!o) piles.set(key, (o = { by: e.by, boss: e.boss, n: 0, top: -1, t: 0 }));
    o.n += e.n; if (e.n > o.top) Object.assign(o, { top: e.n, x, y, z });
  }
  function tell(dt) { for (const [key, o] of piles) if ((o.t += dt) > 0.5) { piles.delete(key); word(o.x, o.y, o.z, `${o.n}`, hexOf(o.by), (o.by === lead?.id ? 19 : 15) + (o.boss ? 3 : 0), 0.8, { line: '#24103C' }); } }
  const INK = { plain: '#FFFFFF', fire: '#FF5A3C', smoke: '#CF8BFF', cold: '#8FDCFF' };
  function number(e, x, y, z) {
    const big = e.boss ? 1.3 : 1, calm = GROW_SHOWN && e.by;
    if (calm && (!e.crit || e.soft) && !(e.sore && !e.soft)) { pile(e, x, y, z); return; }
    if (calm && !spare(e.sore ? 'sore' : 'crit')) { pile(e, x, y, z); return; }
    if (e.sore && !e.soft) {      // 弱点: larger, orange, with a splinter behind it
      if (!spare('sore')) return;
      word(x, y, z + 0.2, `${e.n}${e.crit ? '!' : ''}`, e.crit ? '#FFE23B' : '#FFB02E', (e.crit ? 26 : 19) * big, 0.8, { kind: 'sore', bang: !lean(), line: e.crit ? '#B3200C' : '#8A2A08' });
      if (now - weakly > 2.6) { weakly = now; word(e.x, e.y, z + 2.2, t('弱点！'), '#FFE9C8', 16, 0.9, { line: '#8A2A08' }); }
      burst(e.x, e.y, z - 0.6, '#FFB02E', 4, 1.2); if (e.crit) jolt = max(jolt, 0.25);
      return;
    }
    if (e.crit) { if (!spare('crit')) return; word(x, y, z + 0.3, `${e.n}!`, '#FFE23B', 25 * big, 0.95, { kind: 'crit', bang: !lean(), line: '#B3200C' }); burst(e.x, e.y, z - 0.6, '#FFD23C', 7, 1.5); jolt = max(jolt, e.boss ? 0.5 : 0.28); return; }
    const kind = e.soft === 'smoke' ? 'smoke' : e.soft ? 'fire' : e.feat === 'frost' ? 'cold' : 'plain';
    if (!spare(e.boss ? 'boss' : kind) || (e.soft && chance() < (e.boss ? 0.3 : 0.45))) return;
    word(x + (kind === 'fire' ? -0.7 : kind === 'smoke' ? 0.7 : 0), y, z - (e.soft ? 0.35 : 0), `${e.n}`, e.weak && !e.soft ? '#FFF0A0' : INK[kind], (e.soft ? 12 : 12 + min(4, e.again ?? 0)) * big + (e.weak ? 4 : 0), 0.55, { kind: e.boss ? 'boss' : kind });
  }

  // what it looks like when a dish hits: like that dish
  const LANDS = {
    fling: (e) => { const z = high(e.x, e.y); shards(e.x, e.y, z, ['#D8843C', '#E9A95A', '#5DAA3C', '#D8402A'], 6, { size: 0.16, long: 2.4 }); burst(e.x, e.y, z, '#FFB04A', 3, 0.9); },
    shot: (e) => { const z = high(e.x, e.y); shards(e.x, e.y, z, ['#4A2A1A', '#6B3E22', '#2E1A10'], 8, { size: 0.2, long: 2.4, power: 1.2 }); spill(e.x, e.y, 1.8, '#3A2014'); ringOf(e.x, e.y, 2.6, '#FFC98A', { T: 0.3, wide: true }); jolt = max(jolt, 0.12); },
    flip: (e) => { const z = high(e.x, e.y); ringOf(e.x, e.y, e.R * 1.15, '#FFDFA0', { T: 0.32 }); shards(e.x, e.y, z, ['#F3EBDA', '#E8A83A', '#4FA83A'], 8, { power: 1.6, size: 0.18 }); puff(e.x, e.y, z, 3, 1.4); },
    steps: (e) => shards(e.x, e.y, high(e.x, e.y), ['#FFF6E0', '#E8B45A', '#C98A3C'], 4, { size: 0.17, power: 0.9 }),
    ice: (e) => { const z = high(e.x, e.y); shards(e.x, e.y, z, ['#EAFBFF', '#9FE2FF', '#5CC4F2'], 14, { power: 1.4, size: 0.26 }); spill(e.x, e.y, 2.1, 'rgba(150,220,255,.75)'); ringOf(e.x, e.y, 2.6, '#BFEFFF', { T: 0.36, wide: true }); },
    ink: (e) => { shards(e.x, e.y, high(e.x, e.y), ['#3A2218', '#24140E'], 10, { power: 1.7, size: 0.17 }); ringOf(e.x, e.y, e.R * 1.15, '#8A6048', { T: 0.4 }); },
    shell: (e) => { const z = high(e.x, e.y); shards(e.x, e.y, z, ['#F6E3C8', '#E2BE94', '#FFFFFF'], 11, { power: 1.4, size: 0.25 }); spill(e.x, e.y, e.R * 1.05, '#FFF8E6', '#FFB21E', 1.1); burst(e.x, e.y, z, '#FFC83A', 7, 1.3); ringOf(e.x, e.y, e.R * 1.15, '#FFE9A8', { T: 0.32 }); },
    flame: (e) => { ringOf(e.x, e.y, e.R * 1.1, '#FF8A3C', { T: 0.32 }); spill(e.x, e.y, 1.5, '#C9301A'); burst(e.x, e.y, high(e.x, e.y), '#FF9A2E', 7, 1.1); },
    rain: (e) => { const z = high(e.x, e.y); ringOf(e.x, e.y, e.R * 1.1, '#FFB27A', { T: 0.3 }); shards(e.x, e.y, z, ['#C8452E', '#8E2A18', '#FFC98A'], 4, { size: 0.2 }); puff(e.x, e.y, z, 2); },
    bomb: (e) => { const z = high(e.x, e.y); ringOf(e.x, e.y, e.R * 1.25, '#FFB3CF', { T: 0.45, wide: true }); spill(e.x, e.y, e.R, '#FFC23A', '#FFE48A', 1.1); shards(e.x, e.y, z, ['#FFE3EC', '#FF9CBC', '#6DBB4E'], 9, { power: 1.6, size: 0.26 }); burst(e.x, e.y, z, '#FFC83A', 9, 1.6); puff(e.x, e.y, z, 4, 1.6); },
    pool: (e) => { burst(e.x, e.y, high(e.x, e.y), '#FFB52E', 10, 1.4); ringOf(e.x, e.y, e.R * 1.15, '#FFD27A', { T: 0.36 }); },
    vine: (e) => { ringOf(e.x, e.y, e.R * 1.1, '#8DF08A'); shards(e.x, e.y, high(e.x, e.y), ['#6FD66A', '#3FAE46'], 6, { size: 0.17, long: 2 }); },
    hop: (e) => shards(e.x, e.y, high(e.x, e.y), ['#FFF6E0', '#E8B45A', '#C98A3C'], 4, { size: 0.17, power: 0.9 }),
    blast: (e) => { const z = high(e.x, e.y); ringOf(e.x, e.y, e.R * 1.3, '#FFC05A', { T: 0.45, wide: true }); spill(e.x, e.y, e.R * 0.8, '#D9661A', '#FFB52E', 1.2); burst(e.x, e.y, z, '#FF8A2E', 14, 1.9); shards(e.x, e.y, z, ['#FFD27A', '#E8622B', '#FFF0C0'], 6, { power: 1.6, size: 0.22, long: 1.6 }); },
    roll: (e) => { ringOf(e.x, e.y, 2.6, '#FFB27A', { T: 0.32 }); shards(e.x, e.y, high(e.x, e.y), ['#E0402A', '#FFC83A', '#5DAA3C'], 6, { size: 0.18, power: 1.2 }); },
    bolt: (e) => { ringOf(e.x, e.y, 1.9, '#FFE07A', { T: 0.3 }); burst(e.x, e.y, high(e.x, e.y), '#FFD84A', 6, 1.4); },
    // 拿手菜 of an SS: what bursts once more; 榴莲雨: husk and flesh fly
    burst: (e) => { const z = high(e.x, e.y); ringOf(e.x, e.y, e.R * 1.2, '#FFD27A', { T: 0.32 }); burst(e.x, e.y, z, '#FF8A2E', 7, 1.4); },
    durian: (e) => { const z = high(e.x, e.y); ringOf(e.x, e.y, 2.9, '#F4E27A', { T: 0.4, wide: true }); spill(e.x, e.y, 1.7, '#E8C93A', '#FFF0A0', 0.8); shards(e.x, e.y, z, ['#7E9A2E', '#A8C04A', '#FFE48A'], 9, { power: 1.6, size: 0.24, long: 1.4 }); puff(e.x, e.y, z, 3, 1.3); },
    bounce: (e) => { ringOf(e.x, e.y, e.R * 1.3, '#FFB27A', { T: 0.3 }); shards(e.x, e.y, high(e.x, e.y), ['#E0402A', '#FFC83A', '#5DAA3C'], 3, { size: 0.15 }); },
  };
  const AIDS = { fast: '#8FD0FF', money: '#D8F07A' }, WAVES = { slow: '#8FD0FF', count: '#8FD0FF', stun: '#FF9AD0', spark: '#FFB03C', freeze: '#C8F4FF', back: '#9AF0C0', chat: '#FFB3CF', icetea: '#C8F4FF', returns: '#9AF0C0', lure: '#FFC0F0', howl: '#FFB03C', scatter: '#FF5A4A', night: '#6A4AC8', hall: '#FF9A2E', sea: '#FF5A1E', durian: '#D2E45A', whirl: '#FF5A2E' };
  const HEARS = {
    hit(e) {
      const z = high(e.x, e.y) + (e.air ? HIGH_UP : 0);
      if (e.boss && !e.soft) burst(e.x, e.y - 0.4, z + 1.4, '#FFD9A0', 4, 1.2);
      number(e, e.x + (chance() - 0.5) * (e.boss ? 3 : 1.1), e.y, z + (e.boss ? 5 + chance() * 1.6 : 2.7 * e.big));
    },
    done(e) {
      const z = high(e.x, e.y) + (e.air ? HIGH_UP : 0), one = castOf(e), hex = e.gold ? '#FFD23C' : one ? CAST[one].hex : lookOf(e)[1];
      if (room(330)) { burst(e.x, e.y, z, hex, 5, 0.8); puff(e.x, e.y, z, 3); }
      if (room(420)) coins(e.x, e.y, z, e.kind === 'rich' ? 14 : e.gold ? 9 : KINDS[e.kind].pays > 2 ? 4 : 1);
      if (!GROW_SHOWN && now - said > 0.34) { said = now; word(e.x, e.y, z + 2.6, t('签收！'), '#fff', 14); }
    },
    steal(e) { shopHit = 0.2; burst(0, -0.6, 1.2, '#FFD23C', 9, 1.1); },
    regained(e) { coins(e.x, e.y, high(e.x, e.y), 6); },
    knock(e) { shopHit = 0.25; hurtBy = max(hurtBy, 0.18); burst(e.x * 0.14, e.y * 0.14, 0.6, SPLASH[e.what], 7, 0.9); },
    in(e) { hurtBy = 0.35; shopHit = 0.3; burst(e.x, e.y, 0, '#FF3A3A', 8); },
    // orders at the door hit again and again: what a moment takes is told in one number
    late(e) { lost += e.n; if (now - told < 0.45) return; word(0, -3, 5.5, `-${lost.toLocaleString('en-US')}`, '#FF8A7A', 20); told = now; lost = 0; },
    bite(e) { hurtBy = 0.7; shopHit = 0.3; word(0, -1, 7, t`信誉 -${e.n}`, '#FF8A7A', 27, 1.2); },
    saved() { ringOf(0, 0, 4.6, '#9AF0C0', { z: 0 }); },
    life() { ringOf(0, 0, 17, '#FFE27A', { T: 0.9, wide: true, z: 0 }); hail = 0.8; },
    heal(e) { ringOf(0, 0, 5.2, '#6CF0A6', { T: 0.8, z: 0 }); word(0, -1.4, 7, t`信誉 +${e.n}`, '#B9FFD2', 19, 0.9); },
    land(e) {
      if (!GROW_SHOWN || !e.by || !FOOD[e.by]) { if (parts.length < 380) LANDS[e.mode]?.(e); return; }
      const before = rings.length; own = hexOf(e.by);
      if (parts.length < 380) (looks.LANDS[e.mode] ?? LANDS[e.mode])?.(e);
      if (rings.length === before) ringOf(e.x, e.y, max(1.9, (e.R || 0) * 1.1), own, { T: 0.32, wide: e.by === lead?.id });
      if (e.heavy) { ringOf(e.x, e.y, e.R * 1.4, own, { T: 0.45, wide: true }); jolt = max(jolt, 0.3); }
      own = null;
    },
    boom() { ringOf(0, 0, 17, '#FFC83A', { T: 0.9, wide: true, z: 0 }); },
    ult() { ringOf(0, 0, 18, '#FFE27A', { T: 0.9, wide: true, z: 0 }); hail = 0.6; },
    fused() { ringOf(0, 0, 18, '#C58CFF', { T: 1, wide: true, z: 0 }); },
    evolve(e) { const hex = e?.last ? '#FF4B3A' : '#FFC83A'; ringOf(0, 0, 14, hex, { T: 0.9, wide: true, z: 0 }); if (e?.last) ringOf(0, 0, 19, '#FFD84A', { T: 1.1, wide: true, z: 0 }); hail = 0.5; burst(0, -1, 2, '#FFD23C', 24, 2.4); },
    break(e) { const z = high(e.x, e.y); burst(e.x, e.y, z + 1, '#FFD23C', 24, 2); ringOf(e.x, e.y, 7.5, '#FFD23C', { T: 0.6, wide: true }); },
    felled(e) { const z = high(e.x, e.y); for (let i = 0; i < 5; i++) burst(e.x + (chance() - 0.5) * 3, e.y + (chance() - 0.5) * 2, z + chance() * 3, Object.values(PLAIN)[i % 4], 12, 1.8); coins(e.x, e.y, z + 1, 24); },
    film(e) { const z = high(e.x, e.y); if (parts.length < 380) shards(e.x, e.y, z, ['#FFFFFF', '#CDEFFF'], e.gone ? 7 : 2, { size: 0.16, power: 1.1 }); if (e.gone) ringOf(e.x, e.y, 1.7, '#D6F3FF', { T: 0.28 }); },
    blink(e) { puff(e.x, e.y, high(e.x, e.y), 2); const [x, y] = e.to; ringOf(x, y, 1.8, '#D49CFF', { T: 0.32 }); burst(x, y, high(x, y), '#C77BFF', 5, 1); },
    // 自爆, 召唤, 复活, and a dish that stays on the ground under somebody who flies
    bang(e) { const z = high(e.x, e.y); hurtBy = max(hurtBy, 0.4); shopHit = 0.35; jolt = max(jolt, 0.6); burst(e.x, e.y, z, '#FF8A2E', 16, 2); shards(e.x, e.y, z, ['#FFD27A', '#E8622B', '#4A2A1A'], 10, { power: 1.9, size: 0.26 }); puff(e.x, e.y, z, 6, 1.7); spill(e.x, e.y, 2.6, '#6A2A14', '#FFB52E', 1.1); ringOf(e.x, e.y, 5.2, '#FF7A2E', { T: 0.5, wide: true }); },
    call(e) { const z = high(e.x, e.y); ringOf(e.x, e.y, 3.8, '#7FD0FF', { T: 0.55 }); ringOf(e.x, e.y, 2.4, '#FFFFFF', { T: 0.4 }); puff(e.x, e.y, z, 3); },
    falls(e) { const z = high(e.x, e.y); puff(e.x, e.y, z, 4, e.boss ? 2 : 1); ringOf(e.x, e.y, e.big * 1.6, '#FFF0C0', { T: 0.4 }); },
    rises(e) { const z = high(e.x, e.y); ringOf(e.x, e.y, e.big * 2.6, '#FFD84A', { T: 0.7, wide: true }); burst(e.x, e.y, z, '#FFE27A', e.boss ? 22 : 10, 1.6); if (!e.boss && e.big > 1.3) word(e.x, e.y, z + e.big * 2.2 + 0.8, t('复活！'), '#FFE27A', 16, 1.1, { line: '#8A2A08' }); },
    high(e) { if (now - missed < 2.5 || texts.length > 20) return; missed = now; word(e.x, e.y, high(e.x, e.y) + HIGH_UP + 2.4, t('打不到'), '#D9ECFF', 15, 0.8); },
    firm(e) { word(e.x, e.y, high(e.x, e.y) + 5.6, t('控不住！'), '#FFE27A', 18, 0.8); },
    miss(e) { if (texts.length < 20) word(e.x, e.y, high(e.x, e.y) + 5, t('挡住'), '#CFE3FF', 16, 0.5); },
    skill({ who }) { if ((who.does ?? SKILLS[who.id]?.does) === 'scatter') hail = 0.8; const hex = WAVES[who.does ?? SKILLS[who.id].does]; ringOf(0, 0, 18, hex ?? '#FFC83A', { T: 0.8, wide: true, z: 0 }); },
    aid(e) { if (e.aid === 'heal') { pots.push({ t: 0, T: 1.7 }); return; } ringOf(0, 0, 5, AIDS[e.aid], { T: 0.7, z: 0 }); },
  };
  /** What happened in the last step (guard-run.js). */
  function hear(events) { for (const e of events) (HEARS[e.type] ?? looks.HEARS[e.type])?.(e); }

  /* ---------------------------------------------------------- small brushes */
  function shadow(x, y, z, r, a = 0.3) { const p = at(x, y, z); c.fillStyle = `rgba(35,22,70,${a})`; c.beginPath(); c.ellipse(p.x, p.y, r * p.k * 1.3, r * p.k * 0.8, 0, 0, PI2); c.fill(); }
  const stamp = (name, x, y, w, turn = 0, sx = 1, sy = 1) => { const [u, v, s] = CELL[name]; c.save(); c.translate(x, y); if (turn) c.rotate(turn); if (sx !== 1 || sy !== 1) c.scale(sx, sy); c.drawImage(pics.food, u, v, s, s, -w / 2, -w / 2, w, w); c.restore(); };
  const glow = (x, y, r, hex, a) => { c.globalAlpha = a; c.drawImage(glowOf(hex), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
  const fire = (x, y, h, seed = 0, a = 1) => { const k = 0.82 + 0.22 * sin(now * 17 + seed * 7.3), w = h * 0.72; c.globalAlpha = a; c.drawImage(flame, x - w / 2 + sin(now * 9 + seed) * h * 0.05, y - h * k, w, h * k); c.globalAlpha = 1; };
  /** 熏: violet clouds that rise and fade. */
  const smoke = (x, y, r, seed = 0, a = 1) => { for (let i = 0; i < (lean() ? 1 : 2); i++) { const v = (now * 0.9 + seed * 0.37 + i * 0.5) % 1, w = r * (0.7 + v * 0.7); c.globalAlpha = a * (1 - v) * min(1, v * 5); c.drawImage(fume, x + sin(seed * 5 + i * 3 + now * 2) * r * 0.35 - w, y - v * r * 1.7 - w, w * 2, w * 2); } c.globalAlpha = 1; };
  const lies = (x, y, z, f) => { const p = at(x, y, z); c.save(); c.translate(p.x, p.y); c.scale(1, LIE); f(p.k); c.restore(); };       // f draws on the ground, seen from above
  function star(x, y, r, hex) { c.fillStyle = hex; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.fill(); }
  const spikes = (x, y, r, turn) => { c.beginPath(); for (let i = 0; i < 22; i++) { const a = turn + (i * PI) / 11, q = i % 2 ? r * 0.58 : r * (i % 4 ? 0.86 : 1.08); c.lineTo(x + cos(a) * q * 1.25, y + sin(a) * q * 0.85); } c.fill(); };
  const trail = (h, p, most = 8) => { let list = trails.get(h); if (!list) trails.set(h, (list = [])); if (!p) return list; const last = list.at(-1); if (!last || last.x !== p.x || last.y !== p.y) list.push(p); if (list.length > most) list.shift(); return list; };
  function streak(list, hex, w, a = 0.6) { c.lineCap = 'round'; c.strokeStyle = hex; for (let i = 1; i < list.length; i++) { const q = i / list.length; c.globalAlpha = q * a; c.lineWidth = w * q; c.beginPath(); c.moveTo(list[i - 1].x, list[i - 1].y); c.lineTo(list[i].x, list[i].y); c.stroke(); } c.globalAlpha = 1; }
  /** The dish with the most cards flies larger than the others. */
  const grand = (h) => (GROW_SHOWN && h.d && h.d === lead ? 1.28 : 1);
  /** What a dish leaves behind it in the air: in its own colour, with a dark edge and a light core, so that it is seen on every ground. */
  const wake = (list, h, hex, w, a = 0.6) => { if (!GROW_SHOWN || !h.d?.hex) { streak(list, hex, w, a); return; } streak(list, '#24103C', w * 1.5, 0.6); streak(list, h.d.hex, w * 1.12, 0.95); streak(list, '#FFFFFF', w * 0.34, 0.8); };
  const LATE = GROW_SHOWN ? 13 : 8;
  const wayOf = (a) => atan2(-sin(a) * LIE, cos(a));       // an angle on the ground, as it is on the screen
  /** A picture that looks to the left, turned the way it goes. */
  const headed = (name, x, y, w, a) => { const b = wayOf(a), left = abs(b) > PI / 2; stamp(name, x, y, w, left ? b - PI : b, left ? 1 : -1); };
  const gloom = (x, y, r, seed = 0, a = 1) => { for (let i = 0; i < (lean() ? 1 : 2); i++) { const v = (now * 0.55 + seed * 0.37 + i * 0.5) % 1, w = r * (0.8 + v * 0.5); c.globalAlpha = a * (1 - v) * min(1, v * 5); c.drawImage(murk, x + sin(seed * 5 + i * 3 + now) * r * 0.4 - w, y - v * r * 1.1 - w, w * 2, w * 2); } c.globalAlpha = 1; };

  /* ---------------------------------------------------------- what they throw */
  /** The things of those who fight from afar, each like nothing the kitchen sends out. r: how large; turn: the way it flies on the screen. */
  const THROWN = thrownOn(c, () => now, glow);
  const SPLASH = { pack: '#FF9A4A', stick: '#E9B872', venom: '#A65CF0', thorn: '#5FD07F', arrow: '#D9A05A', bone: '#FFF7E2', snow: '#DDF3FF', lava: '#FF7A1E', ink: '#5A3A9A', beam: '#C86AFF' };
  /** One of them in the air: from who threw it over an arch to the shop. */
  function missile(o) {
    const q = o.t / o.T, from = high(o.x, o.y) + 1.6, on = (u) => at(o.x * (1 - u * 0.86), o.y * (1 - u * 0.86), lerp(from, 1.6, u) + sin(u * PI) * (o.what === 'beam' ? 0 : 2.6)), p = on(q), next = on(min(1, q + 0.04));
    if (!lean() && room(300) && chance() < 0.5) { const u = 1 - q * 0.86; parts.push({ k: 0, t: 0, T: 0.3, x: o.x * u, y: o.y * u, z: lerp(from, 1.6, q) + sin(q * PI) * 2.2, vx: 0, vy: 0, vz: 0, hex: SPLASH[o.what], r: 0.13 }); }
    c.save(); c.translate(p.x, p.y); c.lineJoin = 'round'; c.lineWidth = 1.6; c.strokeStyle = '#2A1840'; THROWN[o.what]?.(0.5 * (o.big ?? 1) * p.k, atan2(next.y - p.y, next.x - p.x)); c.restore();
  }

  /* -------------------------------------------------------- what flies about */
  // UNDER: on the ground, below everybody; OVER: among them, by how far away it is
  /** 蚝煎 turned over once more than usual does the same again: its time, as if it were turned only once. */
  const beat = (h) => { const last = Math.round(h.T / 0.55 - 1.45), i = floor((h.t - 0.4) / 0.55); return h.t < 0.4 ? h.t : h.t - 0.55 * (i >= last ? last - 1 : i); };
  const tone = (h, hex) => (GROW_SHOWN && h.d?.hex ? h.d.hex : hex);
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
    vine(h) { const u = clamp(h.t * 3) * clamp((h.T - h.t) * 4); lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => { const R = h.R * k * 1.05; c.globalAlpha = 0.34 * u; c.fillStyle = '#3FAE46'; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill(); c.globalAlpha = 0.85 * u; c.strokeStyle = '#A8F59A'; c.lineWidth = 2; c.setLineDash([5, 6]); c.lineDashOffset = now * 24; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.stroke(); c.setLineDash([]); }); c.globalAlpha = 1; },
    pull(h) {
      if (h.t < 0.35) return;
      const u = clamp((h.t - 0.35) * 5) * clamp((h.T - h.t) * 4);
      lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => { const R = h.R * k; c.rotate(now * 4.2); c.lineCap = 'round'; for (let i = 0; i < 5; i++) { c.rotate(PI2 / 5); c.globalAlpha = 0.8 * u; c.strokeStyle = i % 2 ? '#FFB45A' : '#E0432E'; c.lineWidth = 4; c.beginPath(); for (let j = 0; j <= 9; j++) { const a = j * 0.2, r = R * (0.16 + j * 0.09); c.lineTo(cos(a) * r, sin(a) * r); } c.stroke(); } });
      const p = at(h.x, h.y, high(h.x, h.y) + 0.3);
      glow(p.x, p.y, h.R * p.k * 0.8, '#FF7A3C', 0.4 * u);
    },
    bomb(h) { if (h.t > 0.6) return; const u = h.t / 0.6; lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => { c.globalAlpha = 0.5 * u; c.strokeStyle = '#FFB3CF'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, h.R * k * (1.5 - 0.5 * u), 0, PI2); c.stroke(); }); c.globalAlpha = 1; shadow(h.x, h.y, high(h.x, h.y), 0.4 + u * 0.6, 0.34 * u); },
    /** 咖喱面: where the bowl will burst, and the ground that glows after it. */
    blast(h) {
      if (h.t < 0.42) { const u = h.t / 0.42; lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => { c.globalAlpha = (GROW_SHOWN ? 0.9 : 0.55) * u; c.strokeStyle = tone(h, '#FFC05A'); c.lineWidth = GROW_SHOWN ? 3.4 : 2.4; c.beginPath(); c.arc(0, 0, h.R * k * (1.5 - 0.5 * u), 0, PI2); c.stroke(); }); c.globalAlpha = 1; return; }
      const p = at(h.x, h.y, high(h.x, h.y)); glow(p.x, p.y, h.R * p.k * 1.5, '#FF7A1E', 0.75 * clamp((h.T - h.t) * 2.4));
    },
    /** 龙卷风: the ground turns under it. */
    twister(h) {
      if (h.t < 0.35) return;
      const u = clamp((h.t - 0.35) * 5) * clamp((h.T - h.t) * 4);
      lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => { const R = h.R * k; c.globalAlpha = 0.3 * u; c.fillStyle = tone(h, '#7FD66A'); c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill(); if (GROW_SHOWN) { c.globalAlpha = 0.95 * u; c.strokeStyle = h.d.hex; c.lineWidth = 3.4; c.stroke(); } c.rotate(-now * 6); c.lineCap = 'round'; for (let i = 0; i < 6; i++) { c.rotate(PI2 / 6); c.globalAlpha = 0.85 * u; c.strokeStyle = i % 2 ? '#E9FFD8' : '#58B94A'; c.lineWidth = 3.4; c.beginPath(); for (let j = 0; j <= 9; j++) { const a = j * 0.19, r = R * (0.2 + j * 0.09); c.lineTo(cos(a) * r, sin(a) * r); } c.stroke(); } });
      c.globalAlpha = 1;
    },
    durian(h) { if (h.t < 0.42) shadow(h.x, h.y, high(h.x, h.y), 0.5 + h.t * 2, 0.9 * h.t); },
    rain(h) { if (h.t < 0.42) shadow(h.x, h.y, high(h.x, h.y), 0.3 + h.t, 0.8 * h.t); },
    ink(h) {
      if (h.t < 0.45) return;
      const u = clamp((h.t - 0.45) * 5), out = clamp((h.T - h.t) * 3);
      lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => {
        const R = h.R * k * u * 1.05, fill = c.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.08); fill.addColorStop(0, '#0E0705'); fill.addColorStop(0.72, '#24130C'); fill.addColorStop(0.9, '#5A3622'); fill.addColorStop(1, '#C89A6A');
        c.globalAlpha = 0.95 * out; c.fillStyle = fill; c.beginPath(); for (let i = 0; i <= 26; i++) { const a = (i / 26) * PI2, r = R * (0.93 + 0.1 * sin(a * 4 + h.x * 3) + 0.03 * sin(now * 3 + a * 3)); c.lineTo(cos(a) * r, sin(a) * r); } c.fill();
        c.strokeStyle = 'rgba(240,210,170,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(R * 0.1, 0, R * 0.55, now, now + 2.2); c.stroke();
      });
      c.globalAlpha = 1;
    },
    /** 甘香蟹: a haze of belacan wherever it goes. */
    crawl(h) { const u = clamp(h.t * 4) * clamp((h.T - h.t) * 3), p = at(h.x, h.y, high(h.x, h.y)); glow(p.x, p.y, h.R * p.k * 1.15, '#8A3FD0', 0.5 * u); },
    shell(h) { if (h.t > 0.55) return; const u = h.t / 0.55; lies(h.x, h.y, high(h.x, h.y) + 0.02, (k) => { c.globalAlpha = 0.5 * u; c.strokeStyle = '#FFE08A'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, h.R * k * (1.5 - 0.5 * u), 0, PI2); c.stroke(); }); c.globalAlpha = 1; },
    flip(h) { const b = beat(h); const down = (b > 0.4 && b < 0.6) || b > 0.95; if (!down) { shadow(h.x, h.y, high(h.x, h.y), h.R * (b < 0.4 ? b * 2 : 0.85), 0.28); return; } const q = b < 0.6 ? b - 0.4 : b - 0.95, p = at(h.x, h.y, high(h.x, h.y) + 0.06), w = h.R * p.k * 2.12 * (1 + 0.1 * max(0, 1 - q * 9)); if (h.plate) { looks.iron(h.x, h.y, h.R, h.a, 1, true); return; } if (GROW_SHOWN) { c.globalAlpha = 0.95 * clamp((h.T - h.t) * 5); c.strokeStyle = h.d.hex; c.lineWidth = 4; c.beginPath(); c.ellipse(p.x, p.y, w * 0.5, w * 0.5 * LIE, 0, 0, PI2); c.stroke(); } c.globalAlpha = clamp((h.T - h.t) * 5); c.save(); c.translate(p.x, p.y); c.scale(1, LIE); c.rotate(h.a + (b > 0.95 ? 1.4 : 0)); c.drawImage(omelette, -w / 2, -w / 2, w, w); c.restore(); c.globalAlpha = 1; },
    nova(h, q) {
      const out = clamp((1 - q) * 2.2);
      lies(0, 0, 0.04, (k) => {
        const R = h.R * k, fill = c.createRadialGradient(0, 0, R * 0.55, 0, 0, R);
        fill.addColorStop(0, 'rgba(255,220,150,0)'); fill.addColorStop(0.8, `rgba(255,190,90,${0.5 * out})`); fill.addColorStop(1, `rgba(255,244,214,${0.85 * out})`);
        c.fillStyle = fill; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill();
      });
      // shreds of every colour go up with them
      c.lineCap = 'round'; c.lineWidth = 2.8; c.globalAlpha = out;
      for (let i = 0; i < (lean() ? 16 : 34); i++) { const a = i * 2.39996, r = h.R * (0.55 + 0.45 * (((i * 7) % 11) / 11)), up = sin(min(1, q * 1.15) * PI) * (1.6 + ((i * 5) % 7) / 2.4), p = at(cos(a) * r, sin(a) * r, 0.3 + up), b = a * 3 + h.t * 8; c.strokeStyle = ['#FF8A3C', '#6FD66A', '#FFF6E8', '#FF7FA8', '#FFD84A', '#E8402A'][i % 6]; c.beginPath(); c.moveTo(p.x - cos(b) * 5, p.y - sin(b) * 5); c.quadraticCurveTo(p.x + 2, p.y - 2, p.x + cos(b) * 5, p.y + sin(b) * 5); c.stroke(); }
      c.globalAlpha = 1;
    },
    hell(h) { const u = clamp(h.t * 3) * clamp((h.T - h.t) * 2), p = at(0, 0, 0); glow(p.x, p.y, 10.5 * p.k, '#FF5A1E', 0.4 * u); },
  };
  const falling = (h, name, land, size, turn) => {
    const u = min(1, h.t / land), z = high(h.x, h.y) + 0.5 + 16 * (1 - u * u), p = at(h.x, h.y, z), after = h.t - land, squash = after > 0 && after < 0.12 ? 1 + 0.3 * (1 - after / 0.12) : 1;
    c.globalAlpha = after > 0 ? clamp(1 - after * 3.4) : 1;
    if (after < 0) streak([{ x: p.x, y: p.y - 46 }, { x: p.x, y: p.y - 24 }, p], '#FFF2C8', size * p.k * 0.55, 0.35);
    c.globalAlpha = after > 0 ? clamp(1 - after * 3.4) : 1;
    if (name) stamp(name, p.x, p.y, size * p.k * (after > 0 && name === 'peach' ? 1 + after * 4 : 1), turn, squash, 2 - squash);
    else { const w = size * p.k; c.save(); c.translate(p.x, p.y); c.rotate(turn); c.scale(squash, 2 - squash); c.drawImage(fruit, -w / 2, -w / 2, w, w); c.restore(); }
    c.globalAlpha = 1;
  };
  const raised = (h) => (h.to?.air ? HIGH_UP * 0.8 * min(1, h.t * 4) : 0);
  const thrown = (h, name, size0, hex, spin = 0) => { const size = size0 * grand(h), z = high(h.x, h.y) + h.z + raised(h), p = at(h.x, h.y, z); shadow(h.x, h.y, high(h.x, h.y), size * 0.36, 0.26); wake(trail(h, p, LATE), h, hex, size * p.k * 0.6); stamp(name, p.x, p.y, size * p.k, spin ? h.t * spin : 0); return p; };
  const MIXED = { currymee: '#FF6A1E', cham: '#5CC4FF', sambalprawn: '#B45CFF' };
  const OVER = {
    disc(h) {
      const R = h.R * (h.t < 0.12 ? 0.4 + h.t * 5 : 1), z = high(h.x, h.y) + 0.85, p = at(h.x, h.y, z), w = R * p.k * 1.08, list = trail(h, p, 7);
      shadow(h.x, h.y, z - 0.85, R, 0.34);
      c.globalCompositeOperation = 'lighter';
      list.forEach((o, i) => { if (i === list.length - 1) return; c.globalAlpha = 0.07 + 0.05 * i; c.fillStyle = MIXED[h.d.mix] ?? (st.crazy > 0 ? '#FF9A1E' : '#FFB52E'); c.beginPath(); c.ellipse(o.x, o.y, w * (0.6 + i * 0.06), w * (0.6 + i * 0.06) * LIE, 0, 0, PI2); c.fill(); });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      if (h.d.mix) looks.mixed(h, p, w);
      c.save(); c.translate(p.x, p.y); c.scale(1, 0.74);
      // what it has become (加强版): one more layer under it, an egg in the middle, a ring of light for the many
      const made = h.d.strong ?? [], [many, layers, egg] = EVOLVES.roti.map(([name]) => made.filter((one) => one === name).length);
      for (let k = layers * 2; k > 0; k--) { c.fillStyle = k % 2 ? '#8E4A12' : '#F0C064'; c.beginPath(); c.arc(0, (0.13 + 0.15 * k) * w, w * (0.9 + 0.02 * k), 0, PI2); c.fill(); }
      c.fillStyle = '#A85A17'; c.beginPath(); c.arc(0, 0.13 * w, w * 0.9, 0, PI2); c.fill();
      if (h.d.mix) { c.save(); c.rotate(h.spin); c.drawImage(looks.cake(h), -w, -w, w * 2, w * 2); c.restore(); } else stamp('roti', 0, 0, w * 2, h.spin);
      if (egg) for (let k = 0; k < egg; k++) { const a = h.spin + k * PI, r = egg > 1 ? w * 0.34 : 0, x = cos(a) * r, y = sin(a) * r; c.fillStyle = '#FFFDF4'; c.beginPath(); for (let i = 0; i <= 14; i++) { const b = (i / 14) * PI2, q = w * (0.36 + 0.05 * sin(b * 3 + 1)); c[i ? 'lineTo' : 'moveTo'](x + cos(b + a) * q, y + sin(b + a) * q); } c.fill(); c.fillStyle = '#FFA516'; c.beginPath(); c.arc(x, y, w * 0.17, 0, PI2); c.fill(); c.fillStyle = 'rgba(255,240,190,.9)'; c.beginPath(); c.arc(x - w * 0.05, y - w * 0.06, w * 0.05, 0, PI2); c.fill(); }
      if (many) { c.strokeStyle = '#FFE27A'; c.lineWidth = 2 + many; c.beginPath(); c.arc(0, 0, w * 1.02, 0, PI2); c.stroke(); }
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const a = -h.spin * 0.5 + (i * PI2) / 3; c.strokeStyle = `rgba(255,236,170,${0.75 - i * 0.12})`; c.lineWidth = 2.6 - i * 0.6; c.beginPath(); c.arc(0, 0, w * (1.12 + i * 0.1), a, a + 1.25); c.stroke(); }
      c.restore();
    },
    fling(h) { const z = high(h.x, h.y) + h.z + raised(h), p = at(h.x, h.y, z), w = (h.part ? 2.7 : 4.6) * p.k * grand(h); shadow(h.x, h.y, high(h.x, h.y), h.part ? 0.45 : 0.8, 0.26); wake(trail(h, p, LATE), h, '#FFB866', p.k * (GROW_SHOWN ? (h.part ? 0.9 : 1.5) * grand(h) : 1.3), 0.5); stamp('noodle', p.x, p.y, w, h.t * 13 + h.a); },
    steps(h) { thrown(h, 'cube', 1.9, '#FFE6A8', 12); },
    hop(h) { if (!h.gold) { thrown(h, 'cube', 2.6, '#FFE08A', 14); return; } const z = high(h.x, h.y) + h.z + raised(h), p = at(h.x, h.y, z), w = 5.4 * p.k * grand(h); shadow(h.x, h.y, z - h.z, 1.9, 0.34); wake(trail(h, p, LATE), { d: { hex: '#FFB81F' } }, '#FFE08A', w * 0.5); glow(p.x, p.y, w * 0.95, '#FFC21A', 0.8); c.save(); c.translate(p.x, p.y); c.rotate(h.t * 7); c.drawImage(looks.gold(), -w / 2, -w / 2, w, w); c.restore(); if ((now * 5) % 1 < 0.4) star(p.x + w * 0.28 * sin(now * 9), p.y - w * 0.3, w * 0.13, '#FFFFFF'); },
    /** 鸳鸯: a block of ice, straight through them. */
    lance(h) { h.z = 0.9; const z = high(h.x, h.y) + h.z, p = at(h.x, h.y, z), list = trail(h, p, 11), big = grand(h); shadow(h.x, h.y, z - h.z, 1, 0.26); if (GROW_SHOWN) wake(list, h, '#7FD8FF', 2.3 * p.k * big); else { streak(list, '#7FD8FF', 2.6 * p.k, 0.55); streak(list, '#F2FCFF', 1.1 * p.k, 0.9); } if (!lean()) glow(p.x, p.y, 2.6 * p.k, '#9FE4FF', 0.6); stamp('ice', p.x, p.y, 3.3 * p.k * big, h.t * 7); if (chance() < 0.4) shards(h.x, h.y, z - 0.4, ['#EAFBFF', '#9FE4FF'], 1, { size: 0.16, power: 0.6 }); },
    /** 咖喱面: a bowl of fire that bursts. */
    blast(h) {
      if (h.t < 0.42) {
        const u = h.t / 0.42, p = at((h.fx ?? 0) * (1 - u) + h.x * u, (h.fy ?? 0) * (1 - u) + h.y * u, 1.8 * (1 - u) + sin(u * PI) * 2.6 + 0.6), list = trail(h, p, h.part ? 6 : 9);
        if (GROW_SHOWN) wake(list, h, '#FF8A1A', p.k * (h.part ? 0.8 : 1.5));
        c.globalCompositeOperation = 'lighter'; list.forEach((o, i) => fire(o.x, o.y + 0.7 * p.k, p.k * (1 + i * 0.24), i, 0.2 + i * 0.08)); c.globalCompositeOperation = 'source-over';
        stamp('noodle', p.x, p.y, (h.part ? 1.3 : 2.7) * p.k * grand(h), h.t * 16); return;
      }
      const q = (h.t - 0.42) / (h.T - 0.42), p = at(h.x, h.y, high(h.x, h.y) + 0.6), R = h.R * p.k * (0.35 + 0.85 * (1 - (1 - min(1, q * 2)) ** 3)), a = clamp((1 - q) * 1.8);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = a;
      const f = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, R); f.addColorStop(0, 'rgba(255,246,196,.95)'); f.addColorStop(0.35, 'rgba(255,186,60,.85)'); f.addColorStop(0.75, 'rgba(236,88,20,.6)'); f.addColorStop(1, 'rgba(190,40,10,0)');
      c.fillStyle = f; c.beginPath(); c.ellipse(p.x, p.y, R, R * 0.8, 0, 0, PI2); c.fill();
      for (let i = 0; i < (lean() ? 4 : 9); i++) { const b = i * 2.4 + h.x, r = R * (0.25 + 0.08 * i); fire(p.x + cos(b) * r, p.y + sin(b) * r * 0.75 + 0.6 * p.k, p.k * (2.5 - q * 1.2), i, a * 0.9); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
    /** 咕噜肉: one big ball of meat that rolls over them, to and fro. */
    roll(h) {
      const up = 0.35 * abs(sin(h.spin * 0.9)), z = high(h.x, h.y) + h.R * 0.72, p = at(h.x, h.y, z + up), R = h.R * 0.86 * p.k, b = wayOf(h.dir), list = trail(h, p, 10);
      shadow(h.x, h.y, high(h.x, h.y), h.R * 0.85, 0.34); if (GROW_SHOWN) wake(list, h, '#FF6A2A', R * 1.35); else { streak(list, '#FF6A2A', R * 1.7, 0.5); streak(list, '#FFC27A', R * 0.7, 0.6); } if (h.huge) looks.burning(h);
      c.save(); c.translate(p.x, p.y);
      const q = c.createRadialGradient(-R * 0.35, -R * 0.45, R * 0.08, 0, 0, R); q.addColorStop(0, '#FFC08A'); q.addColorStop(0.35, '#F0562A'); q.addColorStop(0.8, '#B5260F'); q.addColorStop(1, '#7A1408');
      c.fillStyle = q; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill(); c.clip();
      // what sticks to it goes round as it rolls: pineapple, pepper, onion
      c.rotate(b);
      for (let i = 0; i < 6; i++) { const v = ((h.spin * 0.16 + i / 6) % 1) * 2 - 1, y = ((i * 5) % 6) / 3 - 0.85; c.fillStyle = ['#FFD23C', '#57A83A', '#FFE9D2'][i % 3]; c.beginPath(); c.ellipse(v * R * 1.1, y * R * 0.8, R * 0.2 * Math.sqrt(max(0.05, 1 - v * v)), R * 0.17, 0, 0, PI2); c.fill(); }
      c.rotate(-b); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(-R * 0.36, -R * 0.48, R * 0.25, R * 0.14, -0.6, 0, PI2); c.fill();
      c.restore();
    },
    /** 马来风光: greens that turn as a whirlwind, narrow below and wide above. */
    twister(h) {
      if (h.t < 0.45) { const u = h.t / 0.45, p = at(h.x * u, h.y * u, 1.6 + sin(u * PI) * 4 - u * 1.2); wake(trail(h, p, LATE), h, '#8DE07A', p.k * 1.4, 0.7); stamp('leaf', p.x, p.y, 3 * p.k * grand(h), h.t * 18); return; }
      const u = clamp((h.t - 0.45) * 4) * clamp((h.T - h.t) * 4), z = high(h.x, h.y), tall = (h.storm ? 11 : 6.6) * u, rows = (lean() ? 6 : 10) + (h.storm ? 4 : 0);
      for (let i = 0; i < rows; i++) {
        const v = i / (rows - 1), sway = 0.55 * v * sin(now * 3.4 + v * 3), p = at(h.x + sway, h.y, z + v * tall), R = h.R * (0.2 + 0.62 * v ** 1.25) * p.k * u;
        c.globalAlpha = (h.storm ? 0.34 : 0.24) * u; c.fillStyle = i % 2 ? '#DDF7C8' : h.storm ? '#2F8F3E' : '#8FD27A'; c.beginPath(); c.ellipse(p.x, p.y, R, R * 0.36, 0, 0, PI2); c.fill();
        c.globalAlpha = 0.9 * u; c.strokeStyle = i % 3 ? '#F1FFE4' : '#4FAE42'; c.lineWidth = 1.4 + v * 1.7; c.lineCap = 'round';
        for (let j = 0; j < 2; j++) { const a = -now * (11 - v * 4) + i * 1.3 + j * PI; c.beginPath(); c.ellipse(p.x, p.y, R, R * 0.36, 0, a, a + 1.9); c.stroke(); }
      }
      c.globalAlpha = 1;
      for (let i = 0; i < (lean() ? 4 : h.storm ? 18 : 9); i++) { const v = (i * 0.37 + now * 0.45) % 1, a = -now * 7 + i * 2.4, r = h.R * (0.24 + 0.66 * v), p = at(h.x + cos(a) * r, h.y + sin(a) * r, z + v * tall); stamp('leaf', p.x, p.y, 2.1 * p.k * u, a * 1.5); }
    },
    /** 生熟蛋: up in a high curve and down on them. */
    shell(h) { if (h.t > 0.55) return; const u = h.t / 0.55, p = at(h.x * u, h.y * u, 1.6 * (1 - u) + sin(u * PI) * 8 + 0.5), r = 0.95 * p.k; streak(trail(h, p), '#FFF1CC', r * 1.5, 0.6); c.save(); c.translate(p.x, p.y); c.rotate(h.t * 13); const q = c.createRadialGradient(-r * 0.35, -r * 0.5, r * 0.1, 0, 0, r * 1.25); q.addColorStop(0, '#FFF6E6'); q.addColorStop(0.5, '#EBC79C'); q.addColorStop(1, '#B07A4A'); c.fillStyle = q; c.beginPath(); c.ellipse(0, 0, r * 0.82, r * 1.08, 0, 0, PI2); c.fill(); c.restore(); },
    flip(h) { const b = beat(h); const first = b < 0.4; if (!first && (b < 0.6 || b > 0.95)) return; const u = first ? b / 0.4 : (b - 0.6) / 0.35, z = high(h.x, h.y) + (first ? 13 * (1 - u * u) : 4.6 * sin(u * PI)) + 0.1, x = first ? h.x * (0.4 + 0.6 * u) : h.x, y = first ? h.y * (0.4 + 0.6 * u) : h.y, p = at(x, y, z), w = h.R * p.k * 2.1, tilt = first ? 0.72 : cos(u * PI) * 0.72; if (h.plate) { looks.iron(h.x, h.y, h.R, h.a, first ? u : 1, !first); if (first) return; } c.save(); c.translate(p.x, p.y); c.scale(1, tilt); c.rotate(h.a + u * 1.4); c.drawImage(omelette, -w / 2, -w / 2, w, w); if (tilt < 0) { c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(150,80,20,.35)'; c.beginPath(); c.arc(0, 0, w * 0.45, 0, PI2); c.fill(); } c.restore(); },
    ink(h) { if (h.t > 0.45) { const u = clamp((h.t - 0.45) * 4) * clamp((h.T - h.t) * 3), n = lean() ? 3 : 7; for (let i = 0; i < n; i++) { const a = i * 2.4 + h.y, r = h.R * (0.25 + 0.1 * i), p = at(h.x + cos(a) * r, h.y + sin(a) * r, high(h.x, h.y) + 0.2); gloom(p.x, p.y, p.k * 1.35 * u, i, 0.85); } return; } const u = h.t / 0.45, p = at(h.x * u, h.y * u, 1.6 + sin(u * PI) * 4 - u * 1.4); streak(trail(h, p), '#4A2C1C', p.k * 1.6, 0.8); c.fillStyle = '#22110A'; c.beginPath(); c.arc(p.x, p.y, 1.05 * p.k, 0, PI2); c.fill(); c.fillStyle = 'rgba(255,220,180,.6)'; c.beginPath(); c.arc(p.x - 0.33 * p.k, p.y - 0.36 * p.k, 0.22 * p.k, 0, PI2); c.fill(); },
    crawl(h) { const z = high(h.x, h.y) + 0.7, p = at(h.x, h.y, z), u = clamp(h.t * 5) * clamp((h.T - h.t) * 4), list = trail(h, p, 26); shadow(h.x, h.y, z - 0.7, 0.9, 0.3 * u); list.forEach((o, i) => { if (i % 5 === 0) smoke(o.x, o.y + 0.3 * p.k, p.k * (0.5 + i * 0.03) * u, i, 0.8); }); c.globalAlpha = u; stamp('crab', p.x, p.y - abs(sin(h.t * 15)) * 2, 3.8 * p.k, 0.16 * sin(h.t * 15)); c.globalAlpha = 1; },
    shot(h) { h.z = 0.8; thrown(h, 'nball', 2.1, '#7A4420', 16); },
    ice(h) { thrown(h, 'ice', 2.7, '#BFEFFF', 9); },
    flame(h) { const z = high(h.x, h.y) + h.z, p = at(h.x, h.y, z), list = trail(h, p, 9); shadow(h.x, h.y, z - h.z, 0.5, 0.26); c.globalCompositeOperation = 'lighter'; list.forEach((o, i) => fire(o.x, o.y + 0.5 * p.k, p.k * (0.8 + i * 0.18), i, 0.25 + i * 0.07)); c.globalCompositeOperation = 'source-over'; stamp('prawn', p.x, p.y, 2.4 * p.k, h.t * 8); },
    pierce(h) {
      const z = high(h.x, h.y) + 0.8, p = at(h.x, h.y, z), list = trail(h, p, 9), w = h.R * p.k;
      streak(list, '#FFE680', w * 2.3, 0.5); streak(list, '#FFFBE0', w * 1.1, 0.95);
      c.lineCap = 'round'; c.lineWidth = 2.1;
      list.forEach((o, i) => { for (let j = 0; j < 3; j++) { const a = h.a * 9 + i * 2.1 + j * 2.7 + h.t * 20, r = w * (0.5 + 0.5 * sin(a * 1.7)); c.strokeStyle = j ? '#FFFFFF' : '#FFCB3C'; c.beginPath(); c.moveTo(o.x + cos(a) * r, o.y + sin(a) * r); c.lineTo(o.x + cos(a) * r + 3 * cos(a * 3), o.y + sin(a) * r + 3 * sin(a * 3)); c.stroke(); } });
      glow(p.x, p.y, w * 2.4, '#FFF0A0', 0.7);
    },
    bounce(h) {
      const p = at(h.x, h.y, high(h.x, h.y) + h.z), R = 0.95 * p.k * (h.d.R > 1.2 ? 1.18 : 1);
      shadow(h.x, h.y, high(h.x, h.y), 0.55, 0.3); streak(trail(h, p), '#FF8A3C', R * 1.7);
      const q = c.createRadialGradient(p.x - R * 0.35, p.y - R * 0.45, R * 0.1, p.x, p.y, R); q.addColorStop(0, '#FFC08A'); q.addColorStop(0.35, '#F0562A'); q.addColorStop(0.8, '#B5260F'); q.addColorStop(1, '#7A1408');
      c.fillStyle = q; c.beginPath(); c.arc(p.x, p.y, R, 0, PI2); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(p.x - R * 0.34, p.y - R * 0.45, R * 0.26, R * 0.15, -0.6, 0, PI2); c.fill();
    },
    orbit(h) { const z = high(h.x, h.y) + 0.8, p = at(h.x, h.y, z), u = clamp(h.t * 4) * clamp((h.T - h.t) * 3); shadow(h.x, h.y, z - 0.8, 0.7, 0.26 * u); const list = trail(h, p, 10), hot = h.d.feat === 'fire'; streak(list, hot ? '#FF7A2E' : h.d.feat === 'smoke' ? '#B06CF0' : '#A8ECFF', h.R * p.k * 0.9, 0.55 * u); if (hot) { c.globalCompositeOperation = 'lighter'; list.forEach((o, i) => i % 3 === 0 && i < list.length - 1 && fire(o.x, o.y + 0.5 * p.k, p.k * (0.6 + i * 0.09), i, 0.6 * u)); c.globalCompositeOperation = 'source-over'; } c.globalAlpha = u; headed('fish', p.x, p.y, h.R * 2.4 * p.k, h.dir + 0.16 * sin(now * 16)); c.globalAlpha = 1; },
    dash(h) {
      const z = high(h.x, h.y) + 1, p = at(h.x, h.y, z), list = trail(h, p, 9);
      shadow(h.x, h.y, z - 1, h.R, 0.34);
      if (h.d.evolved > 1) { c.globalCompositeOperation = 'lighter'; list.forEach((o, i) => fire(o.x, o.y + 0.8 * p.k, p.k * (0.8 + i * 0.22), i, 0.2 + i * 0.07)); c.globalCompositeOperation = 'source-over'; } else streak(list, '#FFD9A0', h.R * p.k * 1.5, 0.5);
      headed('duck', p.x, p.y, h.R * 3 * p.k, h.a);
    },
    bomb(h) { falling(h, 'peach', 0.6, 3.3, 0); },
    durian(h) { falling(h, null, 0.42, 4.4, h.x + h.t * 3); },
    rain(h) { falling(h, floor(h.a * 10) % 3 ? 'slice' : 'duck', 0.42, 2.5, h.a + h.t * 5); },
    pool(h) { if (h.t > 0.45) { const u = clamp((h.t - 0.45) * 4) * clamp((h.T - h.t) * 3), n = lean() ? 3 : 6, violet = h.d.feat === 'smoke'; if (!violet) c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const a = i * 2.4 + h.y, r = h.R * (0.3 + 0.1 * i), p = at(h.x + cos(a) * r, h.y + sin(a) * r, high(h.x, h.y)); if (violet) smoke(p.x, p.y, p.k * 1.15 * u, i, 0.8); else fire(p.x, p.y, p.k * 1.4 * u, i, 0.8); } c.globalCompositeOperation = 'source-over'; return; } const u = h.t / 0.45, x = h.x * u, y = h.y * u, p = at(x, y, 1.6 + sin(u * PI) * 4 - u * 1.4); const violet = h.d.feat === 'smoke'; streak(trail(h, p), violet ? '#B06CF0' : '#FFB52E', p.k, 0.7); c.fillStyle = violet ? '#8A3FD0' : '#F6A021'; c.beginPath(); c.arc(p.x, p.y, 0.95 * p.k, 0, PI2); c.fill(); c.fillStyle = violet ? '#E4C0FF' : '#FFE08A'; c.beginPath(); c.arc(p.x - 0.28 * p.k, p.y - 0.3 * p.k, 0.3 * p.k, 0, PI2); c.fill(); },
    vine(h) { const out = clamp((h.T - h.t) * 4), n = 7; for (let i = 0; i < n; i++) { const a = (i * PI2) / n + h.x, r = h.R * (i % 2 ? 0.45 : 0.82), u = clamp(h.t * 4 - i * 0.12), p = at(h.x + cos(a) * r, h.y + sin(a) * r, high(h.x, h.y)); if (u <= 0) continue; const w = 2.8 * p.k * (0.3 + 0.7 * u) * out; stamp('leaf', p.x, p.y - w * 0.34, w, -PI / 2 + 0.5 + 0.2 * sin(now * 5 + i) + (i % 2 ? 0.35 : -0.2)); } },
    pull(h) { if (h.t < 0.35) { const u = h.t / 0.35, p = at(h.x * u, h.y * u, 1.4 + sin(u * PI) * 4); stamp('slice', p.x, p.y, 2.5 * p.k, h.t * 12); return; } const u = clamp((h.T - h.t) * 4); for (let i = 0; i < 4; i++) { const a = now * 4.2 + (i * PI2) / 4, r = h.R * 0.5, p = at(h.x + cos(a) * r, h.y + sin(a) * r, high(h.x, h.y) + 0.7); stamp('slice', p.x, p.y, 1.8 * p.k * u, a * 2); } },
    rider(h) { if (!h.dir) return; const b = wayOf(h.dir), name = abs(b) < 0.7 ? 'right' : abs(b) > PI - 0.7 ? 'left' : b < 0 ? 'up' : 'down', p = at(h.x, h.y, high(h.x, h.y)); shadow(h.x, h.y, high(h.x, h.y), 1.1); streak(trail(h, { x: p.x, y: p.y - 0.5 * p.k }), '#FFE0A0', p.k * 1.2, 0.4); stamp('rider_' + name, p.x, p.y - 2 * p.k, 7 * p.k); },
    fire(h) { const u = clamp(h.t * 4) * clamp((h.T - h.t) * 3), n = lean() ? 12 : 26; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const v = (now * 1.5 + i * 0.381) % 1, r = 2.2 + v * (REACH - 3), a = h.a + (((i * 7) % 11) / 11 - 0.5) * 0.8 * (0.35 + v * 0.65), p = at(cos(a) * r, sin(a) * r, ground(r) + 0.3); fire(p.x, p.y, p.k * (1.6 + v * 2.6) * u, i, 0.95 - v * 0.5); } c.globalCompositeOperation = 'source-over'; },
    whirl(h) { OVER.fire(h); if (!lean()) for (let i = 1; i < 4; i++) OVER.fire({ ...h, a: h.a - i * 0.2, T: h.t + 0.2 / i }); },
    hell(h) { const u = clamp(h.t * 3) * clamp((h.T - h.t) * 2), n = lean() ? 14 : 28; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const a = (i * PI2) / n + now * 0.5, r = 8.6 + 1.6 * sin(i * 2.3), p = at(cos(a) * r, sin(a) * r, ground(r)); fire(p.x, p.y, p.k * 2.9 * u, i, 0.85); } c.globalCompositeOperation = 'source-over'; },
  };
  const looks = lastLooks({ c, at, high, stamp, glow, fire, wake, trail, shadow, lies, lean, room, puff, shards, burst, ringOf, spill, wayOf, grand, CELL, shake: (by) => { jolt = max(jolt, by); }, omelette: () => omelette, now: () => now, pics: () => pics });
  if (GROW_SHOWN) { Object.assign(UNDER, looks.UNDER); Object.assign(OVER, looks.OVER, { ring: OVER.disc }); }
  /** 云吞面: soup and wontons out of a hose, from one distance to another. */
  function spout(h, from, to) {
    const a = h.a + h.off, u = clamp(h.t * 5) * clamp((h.T - h.t) * 5), reach = min(to, 1.4 + h.t * 30), place = (r) => at(cos(a) * r, sin(a) * r, ground(r) + 0.7);
    if (reach <= from) return;
    c.lineCap = 'round';
    for (const [w, hex, k] of GROW_SHOWN ? [[2.5, '#24103C', 0.45], [2.1, h.d.hex, 0.9], [1.3, '#FFD98A', 0.9], [0.5, '#FFFBE8', 0.95]] : [[2, '#E89A2E', 0.55], [1.35, '#FFC95A', 0.8], [0.55, '#FFF0C0', 0.9]]) { c.strokeStyle = hex; c.globalAlpha = k * u; for (let r = from; r < reach; r += 1) { const p = place(r), o = place(min(reach, r + 1)), v = h.R * w * (0.8 + 0.16 * sin(now * 24 + r * 2)); c.lineWidth = p.k * v; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(o.x, o.y); c.stroke(); } }
    c.globalAlpha = u;
    for (let i = 0; i < 9; i++) { const r = 1.4 + ((h.t * 17 + i * 1.6) % (REACH - 1.6)); if (r < from || r >= reach) continue; const side = 0.35 * sin(i * 2.4 + now * 9) * h.R, p = at(cos(a) * r - sin(a) * side, sin(a) * r + cos(a) * side, ground(r) + 0.9 + 0.2 * sin(now * 14 + i)); stamp('wonton', p.x, p.y, 2.5 * p.k, now * 8 + i); }
    c.globalAlpha = 1;
    if (chance() < 0.25 && reach >= to) { const r = from + chance() * (to - from); shards(cos(a) * r, sin(a) * r, ground(r), ['#FFF3D2', '#FFE2A8'], 2, { size: 0.13, power: 0.8 }); }
  }
  /** 参巴虾: lightning out of the sky on one, and from him to the next when he is done. */
  function bolt(h) {
    const q = h.t / h.T, a = clamp((1 - q) * 1.7) * (q > 0.35 && q < 0.45 ? 0.5 : 1), points = h.line.map(({ x, y }) => at(x, y, high(x, y) + 0.7));
    // every piece breaks a few times, and not the same way in the next picture
    const zig = (list, o, p, n, wide) => { for (let j = 1; j <= n; j++) { const v = j / n; list.push({ x: lerp(o.x, p.x, v) + (j < n ? (chance() - 0.5) * wide : 0), y: lerp(o.y, p.y, v) + (j < n ? (chance() - 0.5) * wide * 0.5 : 0) }); } };
    const first = points[0], sky = h.from ? at(h.from.x, h.from.y, high(h.from.x, h.from.y) + 6.4) : { x: first.x + 26 * sin(h.seed), y: first.y - 190 }, way = [sky];
    zig(way, sky, first, 7, 34);
    points.forEach((p, i) => { if (i) zig(way, points[i - 1], p, 4, 20); });
    c.lineJoin = c.lineCap = 'round'; c.globalCompositeOperation = 'lighter';
    for (const [w, hex, k] of lean() ? [[5, '#FFB13C', 0.7], [2, '#FFFFFF', 1]] : GROW_SHOWN ? [[17 * grand(h), h.d.hex, 0.5], [8 * grand(h), '#C98BFF', 0.8], [3.2, '#FFFFFF', 1]] : [[15, '#FF5A1E', 0.28], [7, '#FFB13C', 0.6], [3, '#FFF6C8', 1]]) { c.globalAlpha = a * k; c.lineWidth = w; c.strokeStyle = hex; c.beginPath(); for (const p of way) c.lineTo(p.x, p.y); c.stroke(); }
    // a branch that ends in the air
    if (!lean()) { const o = way[3], twig = [o]; zig(twig, o, { x: o.x + 44 * cos(h.seed), y: o.y + 46 }, 4, 16); c.globalAlpha = a * 0.8; c.lineWidth = 2; c.strokeStyle = '#FFE08A'; c.beginPath(); for (const p of twig) c.lineTo(p.x, p.y); c.stroke(); }
    for (const p of points) glow(p.x, p.y, 30 * (1.2 - q * 0.5), tone(h, '#FFD05A'), a);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (h.t < 0.2) for (const p of points) stamp('prawn', p.x, p.y - 9, 24, h.t * 7);
  }
  /** 奶油虾: a thread of gold from the shop to one after the other, there in a moment. */
  function thread(h) {
    const a = 1 - h.t / h.T, points = h.line.map(({ x, y }, i) => at(x, y, high(x, y) + (i ? 0.8 : 2)));
    const way = []; points.forEach((p, i) => { if (i) { const o = points[i - 1]; for (let j = 1; j < 4; j++) { const q = j / 4, s = hypot(p.x - o.x, p.y - o.y) * 0.09; way.push({ x: lerp(o.x, p.x, q) + (chance() - 0.5) * s * 2, y: lerp(o.y, p.y, q) + (chance() - 0.5) * s * 2 }); } } way.push(p); });
    c.lineJoin = c.lineCap = 'round'; c.globalCompositeOperation = 'lighter';
    for (const [w, hex, k] of [[9, '#FF9A1E', 0.35], [4.2, '#FFD24A', 0.8], [1.7, '#FFFFFF', 1]]) { c.globalAlpha = a * k; c.lineWidth = w; c.strokeStyle = hex; c.beginPath(); for (const p of way) c.lineTo(p.x, p.y); c.stroke(); }
    for (const p of points.slice(1)) glow(p.x, p.y, 15, '#FFE07A', a);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (h.t < 0.16) for (const p of points.slice(1)) stamp('prawn', p.x, p.y - 6, 20, h.t * 9);
  }

  /* ------------------------------------------------------- who walks about */
  /** One step of one of them on his sheet. how: { w, h, cx, foot, k, view, step, left } */
  /** Hit: white for a moment, then for `rest` seconds not again, or who is hit all the time would be nothing but white. */
  const blink = (m, rest) => { if (m.white > 0 && !(now - m.blinked < rest)) m.blinked = now; return now - m.blinked < 0.1 && now >= m.blinked; };
  const body = (sheet, { w, h, cx, foot, k, view = 0, step = 0 }) => c.drawImage(sheet, step * w, view * h, w, h, -cx * k, -foot * k, w * k, h * k);
  /** 会飞: how high somebody is at this moment; at the door he comes down. */
  const lifts = new WeakMap(), lift = (m) => { if (!m.K?.flies) return 0; const to = m.air && !(m.down > 0) ? 1 : 0, is = lerp(lifts.get(m) ?? to, to, 1 - 0.003 ** lately); lifts.set(m, is); return is; };
  /** 复活: a heart beside the bar as long as he has a second life. */
  function heart(x, y, r) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.9, y - r * 1.4, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.9, y - r * 1.4, x + r * 1.7, y - r * 0.1, x, y + r); c.closePath(); c.lineJoin = 'round'; c.lineWidth = r * 0.9; c.strokeStyle = '#3A1030'; c.stroke(); c.fillStyle = '#FF4F86'; c.fill(); }
  function lifeBar(x, y, w, v) { c.fillStyle = '#23143F'; c.beginPath(); c.roundRect(x - w / 2 - 1, y - 1, w + 2, 5, 2.5); c.fill(); c.fillStyle = v > 0.5 ? '#6BE36F' : v > 0.25 ? '#FFC83A' : '#FF5340'; c.beginPath(); c.roundRect(x - w / 2, y, max(2, w * v), 3, 1.5); c.fill(); }
  const sack = Object.assign(new Image(), { src: 'assets/ui/more.webp' });      // what 飞贼 carries: the cell 'loot' (tools/kit/icons7.py)
  function monster(m) {
    const z = high(m.x, m.y), hop = m.hop > 0 ? sin((1 - m.hop / 0.45) * PI) * 1.3 : 0, grow = clamp(m.born / 0.25 + 0.2), K = m.K ?? KINDS[m.kind], R = HEFT * m.big, near = m.hit > 0 ? 1 - 0.28 * sin((1 - m.hit / KNOCK.show) * PI) : 1, up = lift(m), p = at(m.x * near, m.y * near, z + hop + up * (HIGH_UP + 0.2 * sin(now * 3.4 + m.id))), lying = m.down > 0 ? min(1, (RISE.down - m.down) * 6, m.down * 5) : 0, lit = K.bang ? (m.door ? 1 : m.rush ? 0.45 : 0) : 0;
    if (m.kind === 'packet') { shadow(m.x, m.y, z, 0.5); const jump = abs(sin(m.step * 1.4)); stamp('packet', p.x, p.y - p.k * (1 + 0.5 * jump), 2.5 * p.k * grow, 0.2 * sin(m.step * 1.4)); return; }
    const one = castOf(m), [name, hex] = one ? [] : lookOf(m), [, w, h, cx, foot] = one ? [0, ...SHEET[one].slice(3)] : FOES[name], k = ((p.k * R * (one ? BULK : 1)) / FOE_PPU) * grow, off = m.loot >= 0 ? -1 : 1, dx = -m.x * off, a = atan2(-m.y * off, abs(dx) + 0.001), view = a < -0.45 ? 0 : a < 1.12 ? 1 : 2, lost = m.blind > 0, cold = ((m.slow > 0 && !m.knot) || m.nipped > st.t) && !lost, sheet = one ? walker(one, lost ? 'dark' : cold ? 'cold' : m.gold || m.kind === 'rich' ? 'gold' : '') : foe(name, lost ? DARK : cold ? FROZEN : hex), faint = K.hides ? clamp((12.8 - m.r) / 1.8, 0.16, 1) : 1;
    if (m.cool) lies(m.x, m.y, z + 0.01, (u) => { c.strokeStyle = '#FFD24A'; c.globalAlpha = 0.85; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R * 1.3 * u, 0, PI2); c.stroke(); c.globalAlpha = 1; });
    else if (K.mends) lies(m.x, m.y, z + 0.01, (u) => { const v = (now * 0.9 + m.id * 0.3) % 1; c.strokeStyle = '#6CF09A'; c.globalAlpha = 1 - v; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 4.2 * v * u, 0, PI2); c.stroke(); c.globalAlpha = 1; });
    if (K.elite || m.kind === 'rich' || m.gold) lies(m.x, m.y, z + 0.01, (u) => { c.strokeStyle = m.kind === 'rich' || m.gold ? '#FFD23C' : m.kind === 'stout' ? '#9FC2FF' : '#FF5A7A'; c.globalAlpha = 0.65 + 0.3 * sin(now * 6); c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, R * 1.35 * u, 0, PI2); c.stroke(); c.globalAlpha = 1; });
    else if (m.kind === 'urge') lies(m.x, m.y, z + 0.01, (u) => { const v = (now * 1.1 + m.id * 0.3) % 1; c.strokeStyle = '#FF9AC8'; c.globalAlpha = 1 - v; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 4.2 * v * u, 0, PI2); c.stroke(); c.globalAlpha = 1; });
    shadow(m.x, m.y, z, R * (0.92 - 0.22 * up) * grow, (0.3 - 0.06 * up) * faint);
    if (lit && !lean()) { c.globalCompositeOperation = 'lighter'; glow(p.x, p.y - R * p.k, R * p.k * 2.3, '#FF3A1E', lit * (0.45 + 0.35 * sin(now * 24))); c.globalCompositeOperation = 'source-over'; }
    if (m.runs) {      // 冲刺: smoke at the heels and lines behind him
      const back = at(m.x * (1 + 1.5 / m.r), m.y * (1 + 1.5 / m.r), z), ex = back.x - p.x, ey = back.y - p.y, u = R * p.k;
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath();
      for (let i = -1; i < 2; i++) { const v = (now * 3 + m.id * 0.31 + i * 0.3) % 1, ox = -ey * 0.4 * i, oy = ex * 0.4 * i - u * 0.55; c.moveTo(p.x + ex * (0.6 + v * 0.4) + ox, p.y + ey * (0.6 + v * 0.4) + oy); c.lineTo(p.x + ex * (1.1 + v) + ox, p.y + ey * (1.1 + v) + oy); }
      c.stroke();
      if (!lean()) for (let i = 0; i < 2; i++) { const v = (now * 2.2 + m.id * 0.37 + i * 0.5) % 1; c.fillStyle = `rgba(255,244,226,${0.6 * (1 - v)})`; c.beginPath(); c.arc(p.x + ex * (0.3 + v * 0.8), p.y + ey * (0.3 + v * 0.8) - u * 0.25 * v, u * (0.3 + 0.45 * v), 0, PI2); c.fill(); }
    }
    if (cold) { c.fillStyle = 'rgba(120,205,255,.6)'; c.beginPath(); c.ellipse(p.x, p.y, R * p.k * 1.2, R * p.k * 0.72, 0, 0, PI2); c.fill(); }
    c.save(); c.translate(p.x, p.y + 2 * cam.s); if (dx < 0) c.scale(-1, 1);
    if (lying) { c.translate(0, -0.25 * R * p.k * lying); c.rotate(-1.35 * lying); } else if (lit === 1) { const q = 1 + 0.13 * abs(sin(now * 15)); c.scale(q, q); }
    const how = { w, h, cx, foot, k, view, step: m.stun > 0 || lying ? 0 : floor(m.step) % 4 };
    c.globalAlpha = faint * (1 - 0.3 * lying); body(sheet, how);
    if (GROW_SHOWN && one && blink(m, m.big > 1.1 ? 0.7 : 0.35)) { c.globalAlpha = (m.big > 1.1 ? 0.6 : 0.92) * faint; body(walker(one, 'white'), how); }
    else if ((GROW_SHOWN ? !one && blink(m, 0.35) : m.white > 0) || (lit === 1 && sin(now * 30) > 0.2)) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75; body(sheet, how); c.globalCompositeOperation = 'source-over'; }
    c.restore(); c.globalAlpha = 1;
    const top = p.y - (foot - 8) * k;
    // 飞贼 on his way out: the sack over his shoulder jumps along, and now and then something glitters behind him
    if (m.loot >= 0 && !lying) { const w = 2.15 * R * p.k * grow, bob = abs(sin(m.step * 1.6)); if (sack.width) c.drawImage(sack, 0, 1760, 160, 160, p.x - (dx < 0 ? -0.62 : 0.62) * R * p.k - w / 2, p.y - (1.35 + 0.16 * bob) * R * p.k - w / 2, w, w); if (!lean() && room(380) && chance() < 0.12) parts.push({ k: 0, t: 0, T: 0.5, x: m.x, y: m.y, z: z + 0.9, vx: 0, vy: 0, vz: 1.5, hex: '#FFD23C', r: 0.13 }); }
    if (lying) { if (m.down < 0.7 && !lean()) { c.globalCompositeOperation = 'lighter'; glow(p.x, p.y - 0.5 * R * p.k, R * p.k * 2.4, '#FFD84A', 0.8 * (1 - m.down / 0.7)); c.globalCompositeOperation = 'source-over'; } heart(p.x, p.y - 1.5 * R * p.k, 4.5); return; }
    if (m.film > 0 || m.cool || K.mends || K.rage) adorn(c, m.kind, { can: K, x: p.x, y: p.y, u: R * p.k * grow, top, now, id: m.id, film: m.film, worn: 1 - m.hp / m.full });
    if (m.kind === 'tin' && (now * 0.8 + m.id * 0.37) % 1 < 0.3) star(p.x + sin(m.id) * 5, top + 7, 3.6, '#FFFFFF');
    if (m.kind === 'rich') stamp('crown', p.x, top - 0.1 * p.k, 2.1 * p.k);
    if ((m.kind === 'gold' || m.gold) && (now * 1.3 + m.id * 0.37) % 1 < 0.4) star(p.x + sin(m.id) * 6, top + 5, 3.4, '#FFFBE0');
    if (m.fire) { const f = 0.7 + 0.13 * min(9, m.fire.n); if (lean()) fire(p.x, p.y - 0.3 * R * p.k, 1.2 * f * R * p.k, m.id, 0.85); else { c.globalCompositeOperation = 'lighter'; fire(p.x - 0.25 * p.k, p.y - 0.5 * R * p.k, 1.25 * f * R * p.k, m.id, 0.85); if (m.fire.n > 2) fire(p.x + 0.3 * p.k, p.y - 0.2 * R * p.k, f * R * p.k, m.id + 3, 0.85); c.globalCompositeOperation = 'source-over'; } }
    if (m.smoke) smoke(p.x + 0.15 * p.k, p.y - 0.7 * R * p.k, (0.5 + 0.06 * min(9, m.smoke.n)) * R * p.k, m.id, 0.9);
    if (cold && !lean()) { c.strokeStyle = '#E9FAFF'; c.lineWidth = 1.2; c.lineCap = 'round'; for (let i = 0; i < 2; i++) { const x = p.x + (i ? 0.75 : -0.8) * R * p.k, y = p.y - (i ? 1.5 : 0.7) * R * p.k, r = 2.2 + 0.6 * sin(now * 5 + m.id + i); c.beginPath(); for (let j = 0; j < 3; j++) { const a = (j * PI) / 3; c.moveTo(x - cos(a) * r, y - sin(a) * r); c.lineTo(x + cos(a) * r, y + sin(a) * r); } c.stroke(); } }
    if (m.slow > 0 && m.knot) { c.strokeStyle = '#7BE06A'; c.lineWidth = 2; c.lineCap = 'round'; for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(p.x, p.y - (0.18 + i * 0.36) * p.k * R, R * p.k * 0.95, R * p.k * 0.34, 0.12, 0.15 + i, PI + 0.4 + i); c.stroke(); } }
    if (m.lured > 0) { const x = p.x + sin(now * 3 + m.id) * 6, y = top - 7 + cos(now * 4 + m.id) * 3, f = 0.35 + 0.65 * abs(sin(now * 13 + m.id)); for (const s of [-1, 1]) { c.fillStyle = '#FF9AE0'; c.beginPath(); c.ellipse(x + s * 3 * f, y - 1.5, 3.2 * f, 3.4, s * 0.5, 0, PI2); c.fill(); c.fillStyle = '#C86AF0'; c.beginPath(); c.ellipse(x + s * 2.4 * f, y + 2, 2.2 * f, 2.2, 0, 0, PI2); c.fill(); } }
    if (lost) { const b = 0.35 * sin(now * 7 + m.id); c.save(); c.translate(p.x + sin(now * 4 + m.id) * 2, top - 2); c.rotate(b); c.textAlign = 'center'; c.font = `900 ${m.big > 1.1 ? 15 : 11}px ${FONT}`; outlined('?', 0, 0, '#FFE9C8', '#2A1812', 3); c.restore(); }
    if (m.stun > 0) for (let i = 0; i < 3; i++) { const b = now * 6 + (i * PI2) / 3 + m.id; star(p.x + cos(b) * 8, top - 2 + sin(b) * 2.5, 3.2, '#FFE46B'); }
    const second = K.rises && !m.risen;
    if (second && m.big <= 1.1 && !(m.hp < m.full && st.t - m.seen < 1.6)) heart(p.x, top - 5, 3);      // a whole crowd of them: only the heart
    else if ((m.hp < m.full && (m.big > 1.1 || st.t - m.seen < 1.6)) || second) { lifeBar(p.x, top - 6, m.big > 1.1 ? 26 : 16, max(0, m.hp / m.full)); if (second) heart(p.x + 19, top - 4.5, 4); }
  }
  function king(m) {
    const z = high(m.x, m.y), { boss } = m, R = boss.size === 2 ? 2.7 : 2.15, grow = clamp(m.born / 0.8), p = at(m.x, m.y, z), k = ((p.k * R) / KING.ppu) * grow, sheet = kingSheet(boss), lying = m.down > 0 ? min(1, (RISE.down - m.down) * 5, m.down * 4) : 0, still = m.fall > 0 || m.count > 0 || m.stun > 0 || lying > 0;
    shadow(m.x, m.y, z, R * 0.92 * grow, 0.38);
    // who cannot be controlled stands in a ring of steel
    if (m.firm && !m.done) lies(m.x, m.y, z + 0.02, (u) => { const r = R * 1.3 * u * grow; c.rotate(now * 0.8); c.lineWidth = 4.6; c.strokeStyle = '#5B4A1E'; c.beginPath(); c.arc(0, 0, r, 0, PI2); c.stroke(); c.lineWidth = 2.6; c.strokeStyle = '#FFE08A'; c.beginPath(); c.arc(0, 0, r, 0, PI2); c.stroke(); c.fillStyle = '#FFE08A'; for (let i = 0; i < 8; i++) { c.rotate(PI / 4); c.beginPath(); c.moveTo(r - 1, -4.5); c.lineTo(r + 8, 0); c.lineTo(r - 1, 4.5); c.fill(); } });
    c.save(); c.translate(p.x, p.y + 2 * cam.s);
    if (m.hide > 0) c.globalAlpha = 0.22;
    if (lying) { c.globalAlpha = 1 - 0.25 * lying; c.translate(0, -0.3 * R * p.k * lying); c.rotate(-1.2 * lying); } else if (m.fall > 0) c.rotate(-0.42 * min(1, (3.4 - m.fall) * 5, m.fall * 4));
    if (m.count > 0) { const q = 1 + 0.05 * sin(now * 40); c.scale(1.06 * q, 1.06 / q); }
    if (m.done) { c.globalAlpha = clamp((1.1 - m.done) * 2); c.scale(1 + m.done * 0.4, 1 + m.done * 0.4); }
    const how = { w: KING.w, h: KING.h, cx: 150, foot: KING.foot, k, step: still ? 0 : floor(m.step) % 4 };
    body(sheet, how);
    if (GROW_SHOWN ? blink(m, 0.8) : m.white > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.6; body(sheet, how); }
    c.restore();
    const mid = p.y - 1.5 * R * p.k;
    if (lying && m.down < 0.7 && !lean()) { c.globalCompositeOperation = 'lighter'; glow(p.x, mid, R * p.k * 2.6, '#FFD84A', 0.8 * (1 - m.down / 0.7)); c.globalCompositeOperation = 'source-over'; }
    if (m.film > 0) adorn(c, '', { x: p.x, y: p.y, u: 1.05 * R * p.k * grow, top: 0, film: m.film, can: null });
    if (m.fire) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) fire(p.x + (i - 1.5) * 1 * p.k, p.y - 0.6 * p.k, (1.9 + 0.2 * min(9, m.fire.n)) * p.k, i, 0.85); c.globalCompositeOperation = 'source-over'; c.textAlign = 'center'; c.font = `900 17px ${FONT}`; outlined(`×${m.fire.n}`, p.x + 1.5 * R * p.k, mid, '#FFB49A', '#A3180C', 5); }
    if (m.smoke) { for (let i = 0; i < 3; i++) smoke(p.x + (i - 1) * 1.3 * p.k, p.y - 1.7 * p.k, (1 + 0.07 * min(9, m.smoke.n)) * p.k, i, 0.9); c.textAlign = 'center'; c.font = `900 17px ${FONT}`; outlined(`×${m.smoke.n}`, p.x - 1.5 * R * p.k, mid, '#E4C0FF', '#5E1FA8', 5); }
    if (m.shield > 0) { c.strokeStyle = 'rgba(190,225,255,.95)'; c.fillStyle = 'rgba(140,200,255,.26)'; c.lineWidth = 3 + m.shield * 0.6; c.beginPath(); c.arc(p.x, mid, 2 * R * p.k * 0.95, 0, PI2); c.fill(); c.stroke(); }
    if (m.fall > 0 || m.stun > 0) for (let i = 0; i < 4; i++) { const b = now * 5 + (i * PI) / 2; star(p.x + cos(b) * 24, p.y - 3.4 * R * p.k + sin(b) * 7, 6, '#FFE27A'); }
  }
  /** Point at him, quickly: so many hits in time break his trick off. */
  function bubble(m, beside) {
    const p = at(m.x, m.y, high(m.x, m.y) + 1.5 * (m.boss.size === 2 ? 2.7 : 2.15)), part = clamp(m.count / 2.6), q = 1 + 0.05 * sin(now * 20), R = m.boss.size === 2 ? 50 : 42, side = p.x > W / 2 ? -1 : 1;
    c.save(); c.translate(p.x, p.y); c.scale(q, q); c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(40,14,60,.55)'; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.stroke(); c.lineWidth = 6; c.strokeStyle = part < 0.4 ? '#FF3B2E' : '#FFD84A'; c.beginPath(); c.arc(0, 0, R, -PI / 2, -PI / 2 + PI2 * part); c.stroke();
    for (let i = 0; i < 4; i++) { c.rotate(PI / 2); c.beginPath(); c.moveTo(R - 9, 0); c.lineTo(R + 11, 0); c.stroke(); } c.restore();
    c.textAlign = 'center'; c.font = `900 24px ${FONT}`;
    const x = beside ? p.x : p.x + side * (R + 46), y = beside ? p.y + R + 28 : p.y;
    outlined(t('点他！'), x, y - 4, '#FFF3B0', '#C8261A', 7);
    for (let i = 0; i < 3; i++) { c.fillStyle = i < 3 - m.must ? '#6CF0A6' : 'rgba(255,255,255,.45)'; c.strokeStyle = '#3A1D5C'; c.lineWidth = 2.5; c.beginPath(); c.arc(x - 20 + i * 20, y + 14, 7, 0, PI2); c.fill(); c.stroke(); }
    lies(0, 0, 0.02, (k) => { c.strokeStyle = `rgba(255,70,50,${0.5 + 0.4 * sin(now * 18)})`; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, lerp(14, 4.6, 1 - part) * k, 0, PI2); c.stroke(); });
  }
  const outlined = (text, x, y, fill, line, w) => { c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = line; c.strokeText(text, x, y); c.fillStyle = fill; c.fillText(text, x, y); };

  /* --------------------------------------------------------------- the place */
  function hole(r, big = 1, age = r.t, end = r.end) {
    const o = clamp(age / 0.3) * (end ? clamp(1 - (r.t - end) / 0.5) : 1);
    if (o <= 0) return;
    const p = at(r.x, r.y, high(r.x, r.y) + 0.03), R = 2.3 * big * p.k * o;
    c.save(); c.translate(p.x, p.y); c.scale(1, 0.68); c.rotate(-now * 3);
    const q = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.35); q.addColorStop(0, '#1B0B3D'); q.addColorStop(0.5, '#4B1FA8'); q.addColorStop(0.72, '#C07BFF'); q.addColorStop(0.8, 'rgba(210,150,255,.55)'); q.addColorStop(1, 'rgba(170,90,255,0)'); c.fillStyle = q; c.beginPath(); c.arc(0, 0, R * 1.35, 0, PI2); c.fill();
    c.strokeStyle = '#EBD0FF'; c.lineWidth = 1.5; c.globalAlpha = 0.85; for (let i = 0; i < 5; i++) { c.rotate(PI2 / 5); c.beginPath(); for (let j = 0; j <= 10; j++) { const a = j * 0.2, d = R * (0.12 + j * 0.082); c.lineTo(cos(a) * d, sin(a) * d); } c.stroke(); } c.restore();
  }
  function shop(mid) {
    const { s, ox, oy } = cam, wild = st.crazy > 0, f = floor(now * (wild ? 15 : 7)) % 4, w = SHOP.w * s, h = SHOP.h * s, off = shopHit > 0 ? sin(shopHit * 60) * 1.6 : 0, q = 1 + (wild ? 0.018 * sin(now * 26) : 0) + hail * 0.05 * sin(now * 30);
    if (gold > 0.05) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) fire(ox + (SHOP.x + SHOP.w * (0.1 + (0.8 * i) / 6)) * s, oy + (SHOP.y + SHOP.h * 0.3) * s, 30 * gold, i, 0.9); c.globalCompositeOperation = 'source-over'; }
    c.save(); c.translate(ox + SHOP.x * s + w / 2 + off, oy + SHOP.y * s + h); c.scale(q, 2 - q); c.drawImage(pics.shop, (f % 2) * SHOP.w * 2, floor(f / 2) * SHOP.h * 2, SHOP.w * 2, SHOP.h * 2, -w / 2, -h, w, h); c.restore();
    if (st.safe > 0) { c.strokeStyle = 'rgba(170,255,205,.9)'; c.fillStyle = 'rgba(120,240,170,.2)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(mid.x, mid.y - h * 0.3, w * 0.52, h * 0.62, 0, 0, PI2); c.fill(); c.stroke(); }
  }
  function pot(o) { const down = o.t > 0.35, u = o.t - 0.35, up = down ? abs(sin(min(1, u * 3.2) * PI)) * 0.5 * (u < 0.32 ? 1 : 0) : 15 * (1 - (o.t / 0.35) ** 2), p = at(0, -5.4, up), w = 3 * p.k, squash = down && u < 0.12 ? 1 + 0.22 * (1 - u / 0.12) : 1; c.globalAlpha = clamp((o.T - o.t) * 5); stamp('pot', p.x, p.y - w * 0.3, w * 2, 0, squash, 2 - squash); c.globalAlpha = 1; }
  function finger() {
    const aim = st.aim;
    if (!aim || !aim.hits || st.t - aim.t > GUARD.calm) return;      // nobody there: nothing to show
    // the ring that lies on the ground holds everybody who is hurt more
    const o = at(aim.x, aim.y, high(aim.x, aim.y) + 0.05), age = st.t - aim.t, a = clamp((GUARD.calm - age) * 2.5), grow = 1 - (1 - clamp(age / 0.18)) ** 2, R = o.k * GUARD.reach * grow;
    c.save(); c.translate(o.x, o.y); c.scale(1, LIE); c.globalAlpha = 0.16 * a; c.fillStyle = '#FFE27A'; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill();
    c.globalAlpha = 0.9 * a; c.strokeStyle = '#FFF3B0'; c.lineWidth = 2.2; c.setLineDash([7, 6]); c.lineDashOffset = -now * 30; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.stroke(); c.setLineDash([]);
    c.restore();
  }
  function bit(p, target) {
    if (p.t < 0) return;
    const q = p.t / p.T, o = at(p.x, p.y, p.z), r = p.r * o.k;
    if (p.k === 0) { c.globalAlpha = 1 - q * q; c.fillStyle = p.hex; c.beginPath(); c.arc(o.x, o.y, r * (1 - q * 0.6), 0, PI2); c.fill(); } else if (p.k === 1) { const w = r * (0.75 + q * 0.75); c.globalAlpha = (1 - q) ** 0.7; c.drawImage(cloud, o.x - w, o.y - w, w * 2, w * 2); } else if (p.k === 3) { c.save(); c.globalAlpha = 1 - q ** 3; c.translate(o.x, o.y); c.rotate(p.spin + p.t * 9); if (p.long) { c.lineCap = 'round'; c.strokeStyle = p.hex; c.lineWidth = r * 0.7; c.beginPath(); c.moveTo(-r * p.long, 0); c.quadraticCurveTo(0, r * p.long * 0.8, r * p.long, 0); c.stroke(); } else { c.fillStyle = p.hex; c.beginPath(); c.moveTo(-r, -r * 0.6); c.lineTo(r, -r * 0.3); c.lineTo(r * 0.2, r); c.fill(); } c.restore(); } else {
      const u = target ? clamp((q - 0.55) / 0.45) ** 2 : 0, x = lerp(o.x, target?.x ?? 0, u), y = lerp(o.y, target?.y ?? 0, u), w = 14 * (0.35 + 0.65 * abs(cos(p.t * 13 + p.vx))), [cx, cy, cs] = CELL.coin;
      c.globalAlpha = 1; c.drawImage(pics.food, cx, cy, cs, cs, x - w / 2, y - 7, w, 14); if (q > 0.97) got();
    }
    c.globalAlpha = 1;
  }
  /** A step in time of what is only there to be looked at. */
  function move(dt) {
    now += dt; hurtBy = max(0, hurtBy - dt); shopHit = max(0, shopHit - dt); hail = max(0, hail - dt); jolt = max(0, jolt - dt * 2.4); if (showing) showing.t -= dt; gold = lerp(gold, st.crazy > 0 ? 1 : 0, 1 - 0.02 ** dt); if (GROW_SHOWN) { dusk = lerp(dusk, st.kings.some((o) => !o.done) ? 1 : 0, 1 - 0.1 ** dt); tell(dt); looks.step(dt); }
    for (const p of parts) { p.t += dt; if (p.t < 0) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= (p.k === 1 ? 1 : 13) * dt; const z = high(p.x, p.y); if (p.z < z + 0.1 && p.k !== 1) { p.z = z + 0.1; p.vz = abs(p.vz) * 0.4; p.vx *= 0.6; p.vy *= 0.6; } }
    parts = parts.filter((p) => p.t < p.T);
    for (const list of [texts, rings, pots, spills]) for (const o of list) o.t += dt;
    texts = texts.filter((o) => o.t < o.T); rings = rings.filter((o) => o.t < o.T); pots = pots.filter((o) => o.t < o.T); spills = spills.filter((o) => o.t < o.T);
  }
  /** How far a dish goes: a ring on the ground, for a moment. */
  let showing = null;
  const reachOf = (far, hex, name) => { showing = { far, hex, name, t: 1.6 }; };
  function distance(o) {
    const a = clamp(o.t * 2.5);
    lies(0, 0, -UP + 0.03, (k) => { const R = o.far * k; c.globalAlpha = 0.13 * a; c.fillStyle = o.hex; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill(); c.globalAlpha = 0.95 * a; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.stroke(); c.strokeStyle = o.hex; c.lineWidth = 3; c.setLineDash([13, 8]); c.lineDashOffset = -now * 22; c.stroke(); c.setLineDash([]); });
    c.globalAlpha = 1;
  }
  const shown = (h) => !(h.delay > 0) && h.t > 0;
  /** One picture of the run. */
  function draw(state, dt = 0) {
    st = state;
    if (!pics) return;
    lately = dt;
    lead = null; if (GROW_SHOWN) for (const d of st.dishes) if (d.cards > 2 && d.cards > (lead?.cards ?? 0)) lead = d;
    if (dt) move(dt);
    const { s, ox, oy } = cam, shake = max(st.shake * 9, jolt * 7), mid = at(0, 0, 0), live = st.hits.filter(shown), easy = lean();
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingQuality = easy ? 'low' : 'medium';
    c.save();
    if (shake) c.translate(sin(now * 71) * shake, cos(now * 83) * shake);
    plate('bg', (q) => { q.drawImage(land ?? pics.bg, ox, oy, 900 * s, 1950 * s); q.fillStyle = !GROW_SHOWN ? 'rgba(38,16,86,.17)' : land ? 'rgba(16,8,46,.14)' : 'rgba(26,10,66,.36)'; q.fillRect(-EDGE, -EDGE, W + EDGE * 2, H + EDGE * 2); });
    if (dusk > 0.02) { const q = c.createLinearGradient(0, 0, 0, H * 0.42); q.addColorStop(0, `rgba(8,3,26,${0.72 * dusk})`); q.addColorStop(1, 'rgba(8,3,26,0)'); c.fillStyle = q; c.fillRect(-20, -20, W + 40, H * 0.42 + 20); }
    if (gold > 0.02) { c.fillStyle = `rgba(68,16,46,${0.22 * gold})`; c.fillRect(-20, -20, W + 40, H + 40); }
    // the magic circle breathes; it turns to gold when the orders explode
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.1 + 0.1 * sin(now * 2.4) + 0.45 * gold; { const which = gold > 0.5 ? 1 : pots.length ? 2 : 0; plate('runes' + which, (q) => q.drawImage(runes[which], ox, oy, 900 * s, 1950 * s)); } c.globalAlpha = 1;
    if (gold > 0.02) glow(mid.x, mid.y, 170, '#FF8C1E', 0.2 * gold); else if (!easy) glow(mid.x, mid.y + 8, 80, '#FFBE6E', 0.16 + 0.03 * sin(now * 7));
    if (gold > 0.02 && !easy) { c.save(); c.translate(mid.x, mid.y); c.scale(1, LIE); c.rotate(now * 0.5); c.fillStyle = `rgba(255,180,60,${0.1 * gold})`; for (let i = 0; i < 12; i++) { c.rotate(PI2 / 12); c.beginPath(); c.moveTo(-4, 0); c.lineTo(-22, -190); c.lineTo(22, -190); c.lineTo(4, 0); c.fill(); } c.restore(); }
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
    // 满堂镬气: a ring of fire around the shop as long as it lasts; the 拿手菜 of an SS of three stars has his light behind it
    if (st.hall > 0) { c.globalCompositeOperation = 'lighter'; const u = clamp(st.hall * 2), n = easy ? 9 : 18; glow(mid.x, mid.y, 7 * mid.k, '#FF8A2E', 0.45 * u); for (let i = 0; i < n; i++) { const a = (i * PI2) / n + now * 0.9, p = at(cos(a) * 4.4, sin(a) * 4.4, 0); fire(p.x, p.y, p.k * 2.1 * u, i, 0.8); } c.globalCompositeOperation = 'source-over'; }
    for (const h of live) if ((h.d?.light !== undefined || h.d?.shine) && !easy) shine(h);
    for (const r of rings) { const q = r.t / r.T; lies(r.x, r.y, r.z, (k) => { const wide = (r.wide ? 15 : GROW_SHOWN ? 6.5 : 4.5) * (1 - q) + 0.8; c.beginPath(); c.arc(0, 0, r.r * k * (1 - (1 - q) ** 3), 0, PI2); if (GROW_SHOWN) { c.globalAlpha = (1 - q) * 0.5; c.strokeStyle = '#24103C'; c.lineWidth = wide + 3; c.stroke(); } c.globalAlpha = (1 - q) * (GROW_SHOWN ? 1 : 0.9); c.strokeStyle = r.hex; c.lineWidth = wide; c.stroke(); }); c.globalAlpha = 1; }
    // everything that stands, from the back to the front
    const list = st.mons.map((m) => [m.y, monster, m]);
    for (const k of st.kings) list.push([k.y, king, k]);
    PILLARS.forEach(([x, y, w, h, sx], i) => list.push([sin((PI / 4) * i) * POST - 0.5, () => c.drawImage(pics.pillars, sx, 0, w, h, ox + x * s, oy + y * s, (w / 2) * s, (h / 2) * s)]));
    list.push([-1.2, shop, mid]);
    for (const o of pots) list.push([-6.2, pot, o]);
    for (const h of live) {
      if (h.mode === 'spout') { for (let j = 0; j < 3; j++) list.push([sin(h.a + h.off) * (3 + j * 4.7), () => spout(h, 1.4 + j * 4.7, 6.1 + j * 4.7)]); continue; }
      if (h.mode === 'berg') { list.push(...looks.bergs(h)); continue; }
      if (OVER[h.mode] && (h.mode === 'fire' || h.mode === 'hell' || h.mode === 'whirl' || h.x !== undefined)) list.push([(h.y ?? 0) - 0.7, OVER[h.mode], h]);
    }
    list.sort((a, b) => b[0] - a[0]);
    for (const [, paint, what] of list) paint(what);
    for (const o of st.shots ?? []) missile(o);
    for (const h of live) if (h.mode === 'arc') thread(h); else if (h.mode === 'bolt') bolt(h);
    if (GROW_SHOWN) { for (const h of live) if (h.mode === 'cloud') looks.cloud(h); looks.arcs(); }
    // 黑夜: nobody sees the way, only the shop has light
    if (st.night > 0) { const u = clamp(st.night * 2), q = c.createRadialGradient(mid.x, mid.y, 30, mid.x, mid.y, H * 0.5); q.addColorStop(0, 'rgba(14,8,40,0)'); q.addColorStop(0.35, `rgba(14,8,40,${0.5 * u})`); q.addColorStop(1, `rgba(10,5,30,${0.72 * u})`); c.fillStyle = q; c.fillRect(-20, -20, W + 40, H + 40); }
    if (showing && showing.t > 0) distance(showing);
    if (!easy) { c.globalCompositeOperation = 'lighter'; PILLARS.forEach(([x, y, w], i) => glow(ox + (x + w / 4) * s, oy + (y + 11) * s, (15 + 2.5 * sin(now * 9 + i * 2)) * (1 + gold * 0.6), gold > 0.3 ? '#FFC850' : '#FF963C', 0.42 + 0.1 * sin(now * 13 + i))); c.globalCompositeOperation = 'source-over'; }
    const target = purse();
    for (const p of parts) bit(p, target);
    finger();
    for (const k of st.kings) if (k.count > 0 && !k.done) bubble(k, k.boss.part && st.kings.some((o) => o !== k && !o.done));
    c.textAlign = 'center';
    for (const big of [false, true]) for (const o of texts) {
      if (!!o.bang !== big) continue;
      const q = o.t / o.T, p = at(o.x, o.y, o.z + q * (big ? 1.7 : 2.6)), x = clamp(p.x, 24, W - 24), px = o.px * (big ? 1 + 0.75 * max(0, 1 - o.t * 7) : min(1, 0.6 + q * 4));
      if (big && o.t < 0.3) { const r = o.px * (0.9 + o.t * 3.4), a = 1 - o.t / 0.3; c.globalAlpha = a; c.fillStyle = '#FF5A1E'; spikes(x, p.y - o.px * 0.32, r * 1.18, o.t * 3); c.fillStyle = '#FFD23C'; spikes(x, p.y - o.px * 0.32, r * 0.86, o.t * 3 + 0.2); }
      c.globalAlpha = clamp((1 - q) * 2.4); c.font = `900 ${floor(px)}px ${FONT}`; outlined(o.text, x, p.y, o.hex, o.line ?? '#3A1D5C', big ? 6.5 : o.px < 16 ? 3.4 : 4.5);
    }
    c.globalAlpha = 1;
    c.restore();
    if (st.event?.id === 'rain') { c.fillStyle = 'rgba(40,70,140,.2)'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(190,220,255,.5)'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < (easy ? 18 : 46); i++) { const x = ((i * 97.3 + now * 90) % (W + 60)) - 30, y = ((i * 211.7 + now * 1100) % (H + 60)) - 30; c.moveTo(x, y); c.lineTo(x - 5, y + 24); } c.stroke(); }
    if (st.still > 0 || (st.event?.id === 'light' && st.event.left > 3)) { c.fillStyle = 'rgba(120,200,255,.14)'; c.fillRect(0, 0, W, H); }
    const edge = (hex, a) => { const q = c.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.62), [r, g, b] = rgb(hex); q.addColorStop(0, `rgba(${r},${g},${b},0)`); q.addColorStop(1, `rgba(${r},${g},${b},${a})`); c.fillStyle = q; c.fillRect(0, 0, W, H); };
    if (st.scatter > 0) packets(easy ? 7 : 16);
    if (hurtBy > 0) edge('#FF1E1E', min(0.8, hurtBy * 1.4));
    else if (gold > 0.02 && !easy) edge('#FF7814', 0.36 * gold);
  }
  /** 撒钱: red packets come down all over. */
  function packets(n) {
    const u = clamp(st.scatter * 2);
    for (let i = 0; i < n; i++) {
      const v = (now * (0.34 + 0.05 * (i % 4)) + i * 0.381) % 1, x = ((i * 0.618) % 1) * W + 14 * sin(now * 2.2 + i), y = -30 + v * (H + 60), w = 13 + (i % 3) * 3;
      c.save(); c.translate(x, y); c.rotate(0.5 * sin(now * 2.6 + i * 1.7)); c.scale(0.45 + 0.55 * abs(cos(now * 2 + i)), 1); c.globalAlpha = u;
      c.fillStyle = '#E0342A'; c.strokeStyle = '#8E1410'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(-w / 2, -w * 0.72, w, w * 1.44, 2.5); c.fill(); c.stroke();
      c.fillStyle = '#FFD34D'; c.beginPath(); c.arc(0, -w * 0.12, w * 0.24, 0, PI2); c.fill(); c.fillRect(-w / 2 + 1, -w * 0.44, w - 2, 1.4); c.restore();
    }
    c.globalAlpha = 1;
  }
  /** The light behind a dish: of an SS behind his 拿手菜, and of its own from the purple level on (with gold in it at the last). */
  const shine = (h) => {
    const hex = LIGHTS[h.d.light] ?? h.d.hex, best = h.d.shine > 3, r = h.mode === 'spout' ? 2 + chance() * 9 : 0, x = r ? cos(h.a + h.off) * r : h.x, y = r ? sin(h.a + h.off) * r : h.y;
    if (x === undefined) return;
    const z = high(x, y) + (h.z ?? 0.6), p = at(x, y, z), w = 2.6 * p.k;
    c.globalCompositeOperation = 'lighter'; glow(p.x, p.y, w * 1.5, hex, 0.55); if (best) glow(p.x, p.y, w * 0.9, '#FFD84A', 0.6); c.globalCompositeOperation = 'source-over';
    if (chance() < (best ? 0.4 : 0.25) && room(260)) burst(x, y, z, best && chance() < 0.6 ? '#FFD84A' : hex, 1, 0.5);
  };
  /** Too slow for this phone: a little less sharp, and when that does not help fewer sparks. gone: ms since the last picture. */
  function pace(gone) {
    if (gone > 400) return;
    slowness = frames++ ? lerp(slowness, gone, 0.08) : gone;
    if (frames < 24 || slowness < 27) return;
    if (dpr > 1) { sharp += slowness > 45 ? 0.7 : 0.35; resize(); } else if (!tired && slowness > 34) tired = true; else return;
    frames = 0;
  }
  const clear = () => { piles.clear(); looks.clear(); dusk = 0; lead = null; parts = []; texts = []; rings = []; pots = []; spills = []; kings.clear(); gold = hurtBy = shopHit = hail = jolt = 0; };
  /** Where on the screen somebody stands on the ground, a little over his feet. */
  const place = (x, y) => at(x, y, high(x, y) + 1.2);
  return { place, reachOf, load, resize, draw, hear, spot, pace, clear, get dpr() { return dpr; }, get ready() { return !!pics; } };
}
