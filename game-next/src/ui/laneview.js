// The picture of a run of 外卖守店 2.0: a painted road with the shop at its foot (assets/guard/lane-<land>.webp, 1220 x 2008) and
// everything that moves on it, drawn flat but in the right place and size. It looks at the state of game/lane-run.js and hears
// its events; sparks, numbers and poses are its own. Everything is drawn in points of a phone of 412 x 725; fit() lays that
// over the screen there is, as near as the player wants it.
import { LANE, PLATES, HERO, outAt } from '../game/lane-data.js';
import { HIGH_UP, SKILLS } from '../game/guard-data.js';
import { CELL, KING, TINT, castOf, dyed, glowOf, loadCast, loadGuardArt, paper, thrownOn } from './guardview.js';
import { SHEET } from './foesheet.js';
import { t } from '../lang/lang.js';

const { PI, sin, cos, min, max, abs, floor, hypot, atan2 } = Math, PI2 = PI * 2, LIE = 0.72, chance = Math.random;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const FONT = '"TJR","PingFang SC","Noto Sans SC","Microsoft YaHei","WenQuanYi Zen Hei",Kanit,sans-serif', INK = '#2A1226';

/* ------------------------------------------------------------- the camera */

// the camera the land was painted with (altar4.py): the picture is 412 points wide and 893 high, of which the lower 725 are seen
const Z = 2.2, AT = -4.2 * Z, DIST = 54 * Z, VIEW = 36.8 * Z, EL = (48 * PI) / 180, SE = sin(EL), CE = cos(EL), CY = AT - DIST * CE, CZ = DIST * SE, LOW = -1.35, MID = 206, TALL = 893, UP = 27;
const PAGE = { w: 412, h: 725 }, LAND = { w: (412 * 1220) / 900, y: -167.3, h: 919.6 }, FOOT = 648;       // FOOT: what stays where it is when the player goes nearer
/** From a place on the road to a point of the page; k: points for one step there. */
export function at(x, y, z = 0) { const dy = y - CY, dz = z + LOW - CZ, k = (TALL * DIST) / (VIEW * (dy * CE - dz * SE)); return { x: MID + x * k, y: TALL / 2 - (dy * SE + dz * CE) * k - UP, k }; }
/** The other way round, on the ground. */
function under(px, py) { const r = ((0.5 - (py + UP) / TALL) * VIEW) / DIST, dz = LOW - CZ, y = CY - (dz * (CE + r * SE)) / (SE - r * CE); return { x: (px - MID) / at(0, y).k, y }; }
/** Nearer and further away: three steps (the lens key). */
export const ZOOMS = [0.88, 1, 1.2];

/* ------------------------------------------------------------ the pictures */

const PATIENCE = 30000;      // a picture that has not come by then counts as lost
const pic = (src) => new Promise((done, fail) => { const one = new Image(), lost = () => fail(new Error(src)); one.onload = () => done(one); one.onerror = lost; one.src = src; setTimeout(lost, PATIENCE); }), kept = new Map();
const once = (src) => { if (!kept.has(src)) { const one = pic(src); kept.set(src, one); one.catch(() => kept.delete(src)); } return kept.get(src); };
/** The land of a stage: every ten of them another one (GROUNDS in game/foes.js). */
export const LANDS = { 0: 'forest', 1: 'alley', 2: 'city', 4: 'arena-dusk', 5: 'wood', 6: 'camp', 7: 'tomb', 8: 'arena-night', 9: 'ice', 10: 'arena-fire' };
/** Whose dish, whose person has a picture of its own by now; the others make do with the one of their page. */
export const DRAWN = { plates: { roti: 0, ckt: 2, ohchien: 0, currymee: 0, cham: 0, sambalprawn: 0, yeesang: 0 }, crew: ['chen', 'lin', 'ming', 'lian', 'qiang', 'annie', 'fu', 'di', 'meiling', 'raju', 'xiaomei', 'ading', 'fa', 'hui', 'mei', 'zhen'] };      // how many evolutions are drawn
const STAFF = ['ming', 'lian', 'qiang', 'annie', 'fu', 'zhen', 'di', 'meiling', 'raju', 'xiaomei', 'ading', 'fa'];
export const loadLane = (land, dishes, people) => Promise.all([loadGuardArt(), once(`assets/guard/lane-${land}.webp`),
  Promise.all(dishes.map(async (id) => [id, id in DRAWN.plates ? { sheet: await once(`assets/guard/plate-${id}.webp`), evo: DRAWN.plates[id] } : { flat: id === HERO ? null : await once(`assets/food/${id}.webp`) }])).then(Object.fromEntries),
  Promise.all(people.map(async (who) => [who, typeof who === 'number' ? (DRAWN.crew.includes(STAFF[who]) ? { sheet: await once(`assets/crew/${STAFF[who]}.webp`) } : { bust: await once('assets/staff/one-large.webp') }) : DRAWN.crew.includes(who) ? { sheet: await once(`assets/crew/${who}.webp`) } : { flat: await once(`assets/hero/${who}/figure-owner-hawker.webp`) }])).then((list) => new Map(list))]);

/** Somebody of a cast from the front, four steps beside each other, as he is or in one colour. */
const front = (sheet, [, x, up, w, h], tint) => paper(w * 4, h, (c) => {
  const y = up + (tint === 'back' ? h * 2 : 0); c.drawImage(sheet, x, y, w * 4, h, 0, 0, w * 4, h);
  if (!TINT[tint]) return;
  const [hex, much] = TINT[tint];
  c.globalCompositeOperation = 'color'; c.fillStyle = hex; c.fillRect(0, 0, w * 4, h);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = much * (tint === 'cold' ? 0.5 : 1); c.fillRect(0, 0, w * 4, h);
  c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(sheet, x, y, w * 4, h, 0, 0, w * 4, h);
});
let flame = null, cloud = null, egg = null, star = null;
function brushes(food) {
  cloud ??= paper(96, 96, (c) => { const q = c.createRadialGradient(38, 32, 4, 48, 48, 47); q.addColorStop(0, '#FFFFFF'); q.addColorStop(0.62, '#FBF1FF'); q.addColorStop(0.94, '#CDB8EA'); q.addColorStop(1, 'rgba(205,184,234,0)'); c.fillStyle = q; c.beginPath(); c.arc(48, 48, 47, 0, PI2); c.fill(); });
  flame ??= paper(96, 144, (c) => { for (const [w, high, hex, soft] of [[40, 132, 'rgba(255,74,16,.8)', 5], [28, 100, 'rgba(255,150,30,.95)', 3], [15, 62, 'rgba(255,244,180,1)', 2]]) { c.filter = `blur(${soft}px)`; c.fillStyle = hex; c.beginPath(); c.moveTo(48, 140 - high); c.bezierCurveTo(48 + w * 0.5, 140 - high * 0.62, 48 + w, 140 - high * 0.5, 48 + w * 0.92, 140 - high * 0.22); c.bezierCurveTo(48 + w * 0.8, 142, 48 - w * 0.8, 142, 48 - w * 0.92, 140 - high * 0.22); c.bezierCurveTo(48 - w, 140 - high * 0.45, 48 - w * 0.35, 140 - high * 0.55, 48, 140 - high); c.fill(); } });
  // a hit: long thin rays and a white heart
  star ??= paper(200, 200, (c) => { c.translate(100, 100); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI2 + (i % 3) * 0.13, long = [98, 62, 80, 48][i % 4], q = c.createLinearGradient(0, 0, cos(a) * long, sin(a) * long); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.5, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(cos(a + 1.57) * 5, sin(a + 1.57) * 5); c.lineTo(cos(a) * long, sin(a) * long); c.lineTo(cos(a - 1.57) * 5, sin(a - 1.57) * 5); c.fill(); } const q = c.createRadialGradient(0, 0, 0, 0, 0, 44); q.addColorStop(0, '#fff'); q.addColorStop(0.45, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(-50, -50, 100, 100); });
  // 蚝煎: egg and starch, crisp at the edge, with oysters, chives and chilli sauce
  egg ??= paper(260, 260, (c) => {
    c.translate(130, 130); const edge = (r, hex) => { c.fillStyle = hex; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * PI2, q = r * (1 + 0.045 * sin(a * 7) + 0.03 * sin(a * 11 + 1) + 0.02 * sin(a * 17)); c.lineTo(cos(a) * q, sin(a) * q); } c.fill(); };
    edge(122, '#8E4A12'); edge(117, '#C97A1E'); edge(109, '#F0A834'); const q = c.createRadialGradient(-20, -24, 10, 0, 0, 104); q.addColorStop(0, '#FFE79A'); q.addColorStop(0.7, '#FFCB52'); q.addColorStop(1, '#F2AE38'); edge(100, q);
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + 0.5, r = 18 + i * 8; c.fillStyle = 'rgba(255,255,244,.85)'; c.beginPath(); c.ellipse(cos(a) * r, sin(a) * r, 21 - i, 14 - i * 0.6, a, 0, PI2); c.fill(); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 12 + i * 3.4; c.save(); c.translate(cos(a) * r, sin(a) * r); c.rotate(a * 3); c.fillStyle = i % 2 ? '#3F9A34' : '#62BE46'; c.fillRect(-9, -2.2, 18, 4.4); c.restore(); }
    for (let i = 0; i < 7; i++) { const a = i * 1.05 + 0.4, r = i ? 64 : 6, x = cos(a) * r, y = sin(a) * r; c.fillStyle = '#5E584E'; c.beginPath(); c.ellipse(x, y + 2, 24, 17, a, 0, PI2); c.fill(); c.fillStyle = '#EFE4CF'; c.beginPath(); c.ellipse(x - 1, y - 1, 20, 13, a, 0, PI2); c.fill(); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(x - 6, y - 5, 7, 3.6, a, 0, PI2); c.fill(); }
    c.fillStyle = '#D9341C'; for (let i = 0; i < 7; i++) { const a = i * 1.3 + 1, r = 34 + 14 * (i % 4); c.beginPath(); c.arc(cos(a) * r, sin(a) * r, 5 + (i % 2) * 3, 0, PI2); c.fill(); }
  });
  void food;
}
/** 2,480 · 18.6K · 1.24M */
export const short = (n) => { if (n < 10000) return Math.round(n).toLocaleString('en-US'); const [by, mark] = n < 1e6 ? [1e3, 'K'] : n < 1e9 ? [1e6, 'M'] : [1e9, 'B'], v = n / by; return `${v >= 100 ? Math.round(v) : v >= 10 ? v.toFixed(1) : v.toFixed(2)}${mark}`; };

/* ---------------------------------------------------------------- the view */

/** @param {HTMLCanvasElement} canvas  fills its box; how as for createGuardView */
export function createLaneView(canvas, { lean: off = () => false, purse = () => null, got = () => {}, zoom = 1 } = {}) {
  let tired = false, dpr = 1, W = 412, H = 725, now = 0, near = zoom, goal = zoom, fitted = { s: 1, x: 0, y: 0, top: 0 }, pics = null, land = null, dishes = {}, people = new Map(), plate = null, frames = 0, slowness = 0, sharp = 0, jolt = 0, hurt = 0, counterHit = 0, gold = 0, hail = 0;
  const lean = () => tired || off(), c = canvas.getContext('2d', { alpha: false }), figures = new Map(), sheets = new Map(), acts = new Map(), tags = new Map(), shown = new WeakMap();
  let parts = [], texts = [], rings = [], waves = [], bolts = [], herald = null, line = null, called = null, st = null;

  /* the page on this screen: as wide as a phone, as high as there is, the shop always at the foot */
  function frame(q) {
    const s = max(min(W / PAGE.w, H / PAGE.h), W / (LAND.w - 4), H / (LAND.h - 4)), high = H / s, foot = PAGE.h + max(0, high - PAGE.h) * 0.135, by = max(q, (W / s) / (LAND.w - 4)), y = (FOOT - (foot - high)) * s;
    return { s: s * by, x: W / 2 - MID * s * by, y: by > 1 ? H - foot * s * by : y - FOOT * s * by, top: foot - high, base: s };        // nearer: the people at the foot stay whole
  }
  const steps = () => { const s = max(min(W / PAGE.w, H / PAGE.h), W / (LAND.w - 4), H / (LAND.h - 4)), least = max(ZOOMS[0], W / s / (LAND.w - 4)); return ZOOMS.map((q, i) => (least <= ZOOMS[0] ? q : least * [1, 1.13, 1.3][i])); };
  function resize() {
    W = canvas.clientWidth || 412; H = canvas.clientHeight || 725;
    const seen = canvas.getBoundingClientRect().width / W || 1;
    dpr = max(1, min(lean() ? 1 : 2, (window.devicePixelRatio || 1) * seen) - sharp);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); plate = null; near = goal = steps()[step]; fitted = frame(near);
  }
  let step = max(0, ZOOMS.indexOf(zoom)); if (!ZOOMS.includes(zoom)) step = 1;
  const base = (x = 0, y = 0) => { const { s, x: a, y: b } = fitted; c.setTransform(s * dpr, 0, 0, s * dpr, (a + x) * dpr, (b + y) * dpr); };
  /** The land, once in the size of this screen; while it grows or shrinks it is drawn anew. */
  function ground() {
    const paint = (q, z, ox, oy) => { q.setTransform(fitted.s * z, 0, 0, fitted.s * z, (fitted.x + ox) * z, (fitted.y + oy) * z); q.imageSmoothingQuality = 'high'; q.drawImage(land, MID - LAND.w / 2, LAND.y, LAND.w, LAND.h); const g = q.createLinearGradient(0, 40, 0, 540); g.addColorStop(0, 'rgba(14,10,40,.4)'); g.addColorStop(0.75, 'rgba(14,10,40,.14)'); g.addColorStop(1, 'rgba(14,10,40,0)'); q.fillStyle = g; q.fillRect(MID - LAND.w / 2, LAND.y, LAND.w, 540 - LAND.y); };
    const E = 10;
    if (near !== goal) { paint(c, dpr, 0, 0); return; }
    plate ??= paper(Math.ceil((W + E * 2) * dpr), Math.ceil((H + E * 2) * dpr), (q) => paint(q, dpr, E, E));
    const dx = jolt > 0.02 ? sin(now * 71) * jolt * 7 : 0, dy = jolt > 0.02 ? cos(now * 83) * jolt * 7 : 0;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(plate, Math.round((dx - E) * dpr), Math.round((dy - E) * dpr)); base(dx, dy);
  }
  const walker = (id, tint) => { const key = id + tint; if (!sheets.has(key)) sheets.set(key, front(figures.get(id), SHEET[id], tint)); return sheets.get(key); };
  const kingSheet = ({ body, hex }) => { const key = 'king' + body + hex; if (!sheets.has(key)) sheets.set(key, dyed(pics.bosses, 0, KING.h * KING.row[body], KING.w * 4, KING.h, hex)); return sheets.get(key); };
  /** Everything a run needs, before it begins. dishes, crew: who may be there; hero: which 头家. */
  async function load({ land: name, bosses = [], kinds = [], menu = [], crew = [], hero = 'chen' }) {
    let list; [pics, land, dishes, list] = await loadLane(LANDS[name] ?? 'alley', menu, [hero, ...crew]); people = list; plate = null; brushes(pics.food);
    for (const id of kinds.filter((one) => SHEET[one])) { figures.set(id, await loadCast(SHEET[id][0])); for (const tint of ['', 'cold', 'white']) walker(id, tint); await null; }
    for (const boss of bosses) kingSheet(boss);
  }

  /* ------------------------------------------------------- sparks and words */
  const few = () => (lean() ? 0 : 1), room = (n) => parts.length < n && !lean();
  const ringOf = (x, y, r, hex, { T = 0.42, wide = false, z = 0 } = {}) => { if (rings.length < (lean() ? 8 : 36)) rings.push({ x, y, z: z + 0.04, t: 0, T, r, hex, wide }); };
  const add = (one) => { if (parts.length < 420) parts.push({ t: 0, vx: 0, vy: 0, vz: 0, fall: 9, ...one }); };
  function burst(x, y, z, hex, n = 8, power = 1) { for (let i = 0; i < n * few(); i++) { const a = chance() * PI2, v = (2.4 + chance() * 5) * power; add({ k: 0, T: 0.4 + chance() * 0.3, x, y, z, vx: cos(a) * v, vy: sin(a) * v, vz: 2.4 + chance() * 4.4, hex: chance() < 0.35 ? '#fff' : hex, r: 0.13 + chance() * 0.16 }); } }
  function shards(x, y, z, hexes, n = 6, { power = 1, size = 0.24, long = 1 } = {}) { if (!room(330)) return; for (let i = 0; i < n; i++) { const a = chance() * PI2, v = (2.4 + chance() * 4.4) * power; add({ k: 3, T: 0.5 + chance() * 0.35, x, y, z, vx: cos(a) * v, vy: sin(a) * v, vz: 3 + chance() * 4, hex: hexes[i % hexes.length], r: size * (0.7 + chance() * 0.7), long, turn: chance() * 9 }); } }
  function puff(x, y, z, n = 3, size = 1) { for (let i = 0; i < n * few(); i++) { const a = chance() * PI2; add({ k: 1, T: 0.4 + chance() * 0.25, x: x + cos(a) * 0.4 * size, y, z: z + 0.4 + chance() * 0.6, vx: cos(a) * 1.7 * size, vy: sin(a) * size, vz: 1 + chance(), fall: 0, r: (0.6 + chance() * 0.5) * size }); } }
  const flash = (x, y, z, r, hex, T = 0.24) => { if (!lean() || r > 4) add({ k: 5, T, x, y, z, fall: 0, r, hex, turn: chance() * 6 }); };
  function coins(x, y, z, n) { for (let i = 0; i < n; i++) { const a = chance() * PI2; add({ k: 2, t: -i * 0.04, T: 0.95 + chance() * 0.2, x, y, z: z + 0.8, vx: cos(a) * 1.8, vy: sin(a) * 1.8, vz: 5 + chance() * 2, r: 0.5 }); } }
  // A number takes a free place beside or over the monster: clear of the other numbers, of what is being called out and of the keys left and right. One that finds none is left out; a critical one pushes the small ones away.
  const wide_ = (text, px) => String(text).length * px * (/[\u0E00-\u0E7F]/.test(text) ? 0.27 : /[\u4E00-\u9FFF]/.test(text) ? 0.52 : 0.31), rises = (o) => RISE * (1 - (1 - o.t / o.T) ** 2);
  const inBox = (r, x, y, o) => Math.hypot(max(abs(o.x - x) - o.w, 0), max(o.y - o.up - y, y - o.y - o.down, 0)) < r;
  const RISE = 26, wayOf = (o) => { const b = boxOf(o); return { ...b, up: b.up + RISE - rises(o) }; };       // the whole way it still goes up
  const clash = (a, b) => abs(a.x - b.x) < a.w + b.w && a.y - a.up < b.y + b.down && b.y - b.up < a.y + a.down;
  const boxOf = (o) => ({ x: o.px_, y: o.py - rises(o), w: o.w, up: o.px * (o.small ? 1.2 : 0.5), down: o.px * 0.5 });
  const PLACES = [[0, 0], [0, -1], [0.7, -0.5], [-0.7, -0.5], [0, -2], [1.1, 0], [-1.1, 0], [0, 1]], toPage = (x) => (x - fitted.x) / fitted.s;
  const word = (x, y, z, text, hex = '#fff', px = 15, T = 0.8, more = null) => {
    const p = at(x, y, z), o = { text, hex, px, t: 0, T, ...more }, w = o.w = max(wide_(text, px), o.small ? wide_(o.small, px * 0.62) : 0) + 2, high = px * (o.small ? 1.75 : 1.05);
    const least = toPage(64) + w, most = toPage(W - 66) - w, lid = 78 - fitted.y / fitted.s + high + 24, held = texts.filter((q) => q.t < q.T * 0.8 && (!o.pop || q.pop)).map(boxOf);
    for (const [dx, dy] of PLACES) {
      o.px_ = clamp(p.x + dx * w * 2, min(least, MID), max(most, MID)); o.py = max(lid, p.y + dy * high);
      const mine = boxOf(o); if (held.some((q) => clash(q, mine)) || (called && clash(called, wayOf(o))) || inCall(wayOf(o))) continue;
      if (o.pop) texts = texts.filter((q) => q.pop || !clash(boxOf(q), mine));
      texts.push(o); return;
    }
  };
  const many = (kind) => { let n = 0; for (const o of texts) if (o.kind === kind) n++; return n; }, MOST = { crit: 5, plain: 13, fire: 6 };

  const evoOf = (id) => st?.dishes.find((d) => d.id === id)?.evo ?? 0;
  /** An evolved dish arrives: a beam goes up, a second ring runs out. */
  function mighty(x, y, hex, evo, R = 2.6) { if (!evo) return; ringOf(x, y, R * (1.3 + 0.3 * evo), evo > 1 ? '#FFD23C' : '#FFFFFF', { T: 0.5, wide: true }); if (room(340)) { add({ k: 6, T: 0.34 + 0.08 * evo, x, y, z: 0, fall: 0, r: 0.9 + 0.5 * evo, hex }); burst(x, y, 1.2, evo > 1 ? '#FFD23C' : hex, 5 + 5 * evo, 1.5 + 0.3 * evo); } jolt = max(jolt, 0.08 + 0.09 * evo); }
  const HEARS = {
    hit(e) {
      const z = (e.air ? HIGH_UP : 0) + 1.4 * e.big, kind = e.crit && !e.soft ? 'crit' : e.soft ? 'fire' : 'plain', boss = e.boss ? 1.18 : 1;
      if (!e.soft && room(300)) burst(e.x, e.y, z, PLATES[e.by]?.hex ?? '#FFE27A', e.crit ? 7 : 2, e.crit ? 1.5 : 0.8);
      if (many(kind) >= MOST[kind] * (lean() ? 0.6 : 1) || (e.soft && chance() < 0.4)) return;
      const x = e.x + (chance() - 0.5) * (e.boss ? 5 : 1.6), high = z + (e.boss ? 3 + chance() * 3 : 1.7 * e.big);
      if (e.crit && !e.soft) { word(x, e.y, high + 0.6, short(e.n), '#FFE14A', 26 * boss, 0.95, { kind, small: t('暴击'), line: '#A81E0C', pop: true, slope: true }); jolt = max(jolt, e.boss ? 0.42 : 0.24); return; }
      if (e.weak && !e.soft) { word(x, e.y, high + 0.3, short(e.n), '#FF9A2E', 21 * boss, 0.75, { kind, pop: true }); return; }
      word(x, e.y, high, short(e.n), e.soft ? '#FF8A4A' : '#FFFFFF', (e.soft ? 13 : 15) * boss, e.soft ? 0.5 : 0.6, { kind });
    },
    land(e) { const hex = PLATES[e.by]?.hex ?? '#FFF', evo = evoOf(e.by); flash(e.x, e.y, 1.4, 2.6 + 1.1 * evo, hex); ringOf(e.x, e.y, 1.9, hex, { T: 0.28 }); if (e.by !== HERO || chance() < 0.34) mighty(e.x, e.y, hex, evo); if (e.by === 'cham') shards(e.x, e.y, 1.4, ['#EAFBFF', '#9FE2FF', '#5CC4F2'], 6, { power: 1.2 }); if (e.by === 'ckt') shards(e.x, e.y, 1.4, ['#D8843C', '#E9A95A', '#5DAA3C', '#D8402A'], 7, { size: 0.16, long: 2.6 }); if (e.by === HERO) shards(e.x, e.y, 1.4, ['#FFF0C0', '#E8B45A'], 3, { size: 0.16 }); },
    burst(e) {
      const hex = PLATES[e.by]?.hex ?? '#FFF', fire = e.kin === 'fire';
      ringOf(e.x, e.y, e.R * 1.25, hex, { T: 0.42, wide: true }); if (e.flat || fire) mighty(e.x, e.y, hex, evoOf(e.by), e.R);
      if (e.flat) { puff(e.x, e.y, 0, 5, 1.3); shards(e.x, e.y, 0.4, ['#F3EBDA', '#E8A83A', '#4FA83A'], 8, { power: 1.5, size: 0.2 }); jolt = max(jolt, 0.12); return; }
      flash(e.x, e.y, 1.2, e.R * 1.5, fire ? '#FFB04A' : hex, 0.32);
      if (!fire) { burst(e.x, e.y, 1, hex, 8, 1.4); return; }
      const n = lean() ? 6 : 13; for (let i = 0; i < n; i++) { const a = (i / n) * PI2 + chance() * 0.4; add({ k: 4, t: -chance() * 0.06, T: 0.42 + chance() * 0.22, x: e.x + cos(a) * e.R * 0.62, y: e.y + sin(a) * e.R * 0.62, z: 0, vx: cos(a) * e.R * 0.9, vy: sin(a) * e.R * 0.9, fall: 0, r: 1.5 + chance() * 1.3 }); }
      for (let i = 0; i < 3 * few(); i++) add({ k: 4, T: 0.36 + chance() * 0.2, x: e.x + (chance() - 0.5) * e.R, y: e.y + (chance() - 0.5) * e.R, z: 0.3, fall: 0, r: 2.6 + chance() });
      burst(e.x, e.y, 1, '#FF9A2E', 12, 1.8); jolt = max(jolt, 0.2);
    },
    bolt(e) { bolts.push({ x: e.x, y: e.y, z: (e.air ? HIGH_UP : 0) + 0.6, t: 0, T: 0.34, hex: PLATES[e.by].hex, seed: chance() * 99 }); flash(e.x, e.y, 1.2, 4.2, '#E3B8FF', 0.3); ringOf(e.x, e.y, 3, PLATES[e.by].hex, { T: 0.36, wide: true }); burst(e.x, e.y, 1, '#D9A6FF', 9, 1.6); jolt = max(jolt, 0.22); },
    arc(e) { bolts.push({ x: e.x, y: e.y, to: e.to, t: 0, T: 0.24, hex: '#B96BFF', seed: chance() * 99 }); },
    done(e) { const z = e.air ? HIGH_UP : 0, big = e.big > 1.35; puff(e.x, e.y, z + 0.8, big ? 5 : 3, big ? 1.5 : 1.1); if (room(380)) { flash(e.x, e.y, z + 1.4, 2.2 * e.big, '#FFFFFF', 0.18); coins(e.x, e.y, z, big ? 5 : 1); } },
    film(e) { shards(e.x, e.y, 1.6, ['#FFFFFF', '#CDEFFF'], e.gone ? 7 : 2, { size: 0.18, power: 1.1 }); },
    wall(e) { flash(e.x, e.y, 1.2, 2, PLATES[e.by].hex, 0.2); },
    knock(e) { counterHit = 0.24; hurt = max(hurt, 0.2); flash(clamp(e.x, -15, 15), LANE.door - 2.6, 1.6, 2.2, '#FFB27A', 0.2); shards(clamp(e.x, -15, 15), LANE.door - 2.4, 1.4, ['#C98A4A', '#F2D9A8'], 3, { size: 0.18 }); },
    late(e) { hurt = max(hurt, 0.32); void e; },
    bite() { hurt = 0.7; counterHit = 0.36; jolt = max(jolt, 0.5); },
    bang(e) { jolt = max(jolt, 0.6); hurt = max(hurt, 0.4); HEARS.burst({ x: e.x, y: e.y, R: 4, kin: 'fire' }); },
    in(e) { puff(e.x, e.y, 0, 2, 0.8); },
    call(e) { ringOf(e.x, e.y, 3.8, '#7FD0FF', { T: 0.55 }); },
    falls(e) { puff(e.x, e.y, 0, 5, e.boss ? 3 : 1.2); jolt = max(jolt, e.boss ? 0.6 : 0); },
    rises(e) { ringOf(e.x, e.y, e.big * 2.4, '#FFD84A', { T: 0.7, wide: true }); burst(e.x, e.y, 1, '#FFE27A', e.boss ? 22 : 9, 1.6); if (e.boss) word(e.x, e.y, 9, t('复活！'), '#FFE14A', 26, 1.2, { line: '#A81E0C', pop: true }); },
    felled(e) { for (let i = 0; i < 6; i++) burst(e.x + (chance() - 0.5) * 8, e.y, chance() * 8, ['#FFD23C', '#FF6A4A', '#7FD0FF'][i % 3], 9, 2); flash(e.x, e.y, 5, 11, '#FFE27A', 0.5); coins(e.x, e.y, 3, 22); jolt = 0.8; ringOf(e.x, e.y, 13, '#FFE27A', { T: 0.7, wide: true }); },
    break(e) { flash(e.x, e.y, 5, 9, '#FFE27A', 0.4); burst(e.x, e.y, 4, '#FFD23C', 22, 2); jolt = 0.6; },
    skill(e) { acts.set(e.i, { t: 0 }); const hex = SKILLS[e.who.id].hex ?? '#FFC83A'; waves.push({ t: -0.2, T: 0.9, hex }); jolt = max(jolt, 0.2); },
    ult() { acts.set('ult', { t: 0 }); waves.push({ t: -0.1, T: 0.9, hex: '#FFC83A' }, { t: -0.28, T: 0.9, hex: '#FF7A2E' }); jolt = max(jolt, 0.3); },
    life() { waves.push({ t: 0, T: 1, hex: '#FFE27A' }); hail = 0.8; },
    mend() { waves.push({ t: 0, T: 0.7, hex: '#6CF0A6' }); },
    join(e) { const p = placeOf(e.id); if (p) { rings.push({ page: true, x: p.x, y: p.y, t: 0, T: 0.5, r: 40, hex: PLATES[e.id].hex, wide: true }); popped(e.id, 0.5); } },
    evolve(e) { const hex = PLATES[e.id].hex; herald = { id: e.id, evo: e.step, hex, gold: e.gold, t: 0, T: LANE.rush.long * 1.15 }; waves.push({ t: 0, T: LANE.rush.long, hex, high: 9 }, { t: -0.12, T: LANE.rush.long, hex: e.gold ? '#FFD23C' : '#FFFFFF' }); popped(e.id, 0.95); const p = placeOf(e.id); if (p) { for (let i = 0; i < 3; i++) rings.push({ page: true, x: p.x, y: p.y - 14, t: -i * 0.12, T: 0.6, r: 74 + i * 26, hex: e.gold ? '#FFD23C' : '#FFFFFF', wide: true }); parts.push({ k: 5, page: true, x: p.x, y: p.y - 24, t: 0, T: 0.55, r: 96, hex: e.gold ? '#FFD23C' : '#FFFFFF', turn: 0, vx: 0, vy: 0, vz: 0, fall: 0 }); } jolt = 0.6; hail = 0.6; },
    ice(e) { popped(e.id, 0.3); },
  };
  function hear(events) { for (const e of events) HEARS[e.type]?.(e); }
  const pops = new Map(), popped = (id, T) => pops.set(id, { t: 0, T });

  /* --------------------------------------------------------------- brushes */
  const glow = (x, y, r, hex, a) => { c.globalAlpha = a; c.drawImage(glowOf(hex), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
  const light = (x, y, r, hex, a) => { c.globalCompositeOperation = 'lighter'; glow(x, y, r, hex, a); c.globalCompositeOperation = 'source-over'; };
  const shadow = (x, y, r, a = 0.42) => { c.globalAlpha = a; c.drawImage(shade, x - r, y - r * 0.4, r * 2, r * 0.8); c.globalAlpha = 1; }, shade = paper(96, 96, (q) => { const g = q.createRadialGradient(48, 48, 0, 48, 48, 48); g.addColorStop(0, 'rgba(8,5,26,1)'); g.addColorStop(0.55, 'rgba(8,5,26,.8)'); g.addColorStop(1, 'rgba(8,5,26,0)'); q.fillStyle = g; q.fillRect(0, 0, 96, 96); });
  const stamp = (name, x, y, w, turn = 0) => { const [u, v, s] = CELL[name]; c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.drawImage(pics.food, u, v, s, s, -w / 2, -w / 2, w, w); c.restore(); };
  const lies = (x, y, f) => { const p = at(x, y, 0.02); c.save(); c.translate(p.x, p.y); c.scale(1, LIE); f(p.k); c.restore(); };
  const fire = (x, y, high, seed = 0, a = 1) => { const k = 0.84 + 0.2 * sin(now * 17 + seed * 7.3), w = high * 0.66; c.globalAlpha = a; c.drawImage(flame, x - w / 2 + sin(now * 9 + seed) * high * 0.05, y - high * k, w, high * k); c.globalAlpha = 1; };
  /** What a dish leaves behind it: from where it was a moment ago, thin and clear, to where it is, broad and bright. */
  function tail(a, b, w, hex, core = 0.9) {
    const dx = b.x - a.x, dy = b.y - a.y, long = hypot(dx, dy); if (long < 3) return;
    const nx = -dy / long, ny = dx / long, body = (k, from, to) => { const g = c.createLinearGradient(a.x, a.y, b.x, b.y); g.addColorStop(0, from); g.addColorStop(1, to); c.fillStyle = g; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x + nx * w * k, b.y + ny * w * k); c.arc(b.x, b.y, w * k, atan2(ny, nx), atan2(-ny, -nx), true); c.closePath(); c.fill(); };
    c.globalCompositeOperation = 'lighter'; body(0.62, hex + '00', hex + 'D0'); body(0.26, 'rgba(255,255,255,0)', `rgba(255,255,255,${core})`); c.globalCompositeOperation = 'source-over';
  }
  const thrown = thrownOn(c, () => now, glow);
  function bar(x, y, w, v, high = 4) { const box = (a, b, wide, tall, hex) => { c.fillStyle = hex; c.beginPath(); c.roundRect(a, b, wide, tall, tall / 2); c.fill(); }; box(x - w / 2 - 1.6, y - 1.6, w + 3.2, high + 3.2, '#2A1420'); box(x - w / 2, y, w, high, '#5B3340'); if (v > 0.01) box(x - w / 2, y, max(high, w * v), high, '#FF4A36'); }

  /* ------------------------------------------------------------ the road */
  function mark(m, x, y, w, high) {      // what somebody suffers from
    if (m.fire) { fire(x - w * 0.24, y + 1, high * 0.62, m.id); fire(x + w * 0.22, y + 2, high * 0.5, m.id + 3); if (w > 60) fire(x, y + 3, high * 0.6, m.id + 5); }
    if (m.stun > 0 && m.frost) { c.globalAlpha = 0.55; stamp('ice', x, y - high * 0.42, high * 1.12); c.globalAlpha = 1; } else if (m.stun > 0) for (let i = 0; i < 3; i++) { const a = now * 5 + (i * PI2) / 3; c.fillStyle = '#FFE14A'; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); for (let j = 0; j < 10; j++) { const b = (j * PI) / 5 - PI / 2, r = j % 2 ? 2 : 4.4; c.lineTo(x + cos(a) * w * 0.36 + cos(b) * r, y - high - 3 + sin(a) * 4 + sin(b) * r); } c.closePath(); c.stroke(); c.fill(); }
    if (m.slow > 0 && !(m.stun > 0)) { c.strokeStyle = 'rgba(214,244,255,.9)'; c.lineWidth = 1.4; for (let i = 0; i < 2; i++) { const a = now * 1.4 + i * 3 + m.id, px = x + cos(a) * w * 0.45, py = y - high * (0.4 + 0.25 * sin(a * 1.3)); c.beginPath(); for (let j = 0; j < 3; j++) { const b = (j * PI) / 3 + a; c.moveTo(px - cos(b) * 3.4, py - sin(b) * 3.4); c.lineTo(px + cos(b) * 3.4, py + sin(b) * 3.4); } c.stroke(); } }
  }
  function foe(m) {
    const one = castOf(m); if (!one || !figures.has(one)) return;
    const lift = m.air && !(m.down > 0) ? HIGH_UP + 0.3 * sin(now * 3 + m.id) : 0, p = at(m.x, m.y), g = lift ? at(m.x, m.y, lift) : p, [, , , w, h, mid, foot] = SHEET[one], k = ((p.k * 3.4) / 128) * m.big, cold = m.slow > 0 || (m.stun > 0 && m.frost);
    const shy = clamp((m.born ?? 1) / 0.45) * clamp((37.5 - m.y) / 1.5, 0.25, 1) * (m.K.hides ? clamp((outAt(LANE.sight) + 1.5 - m.y) / 3, 0.22, 1) : 1) * clamp((g.y - h * k * 0.8 - 56 + fitted.y / fitted.s) / 12), hop = m.stun > 0 || m.down > 0 ? 0 : abs(sin(m.step * PI * 0.5)) * 2.6 * m.big, beat = m.white > 0 ? 1.07 : 1, lunge = m.lunge > 0 ? sin((m.lunge / 0.25) * PI) * 7 : 0;
    if (shy < 1) c.globalAlpha = shy;
    c.globalAlpha = shy * 0.42; c.drawImage(shade, p.x - w * k * 0.48, p.y - w * k * 0.19, w * k * 0.96, w * k * 0.38); c.globalAlpha = shy;
    const sheet = walker(one, m.loot >= 0 ? 'back' : m.white > 0 ? 'white' : cold ? 'cold' : ''), step_ = m.at || m.stun > 0 ? (m.at ? floor(now * 6 + m.id) % 4 : 0) : floor(m.step) % 4;
    if (m.down > 0) { c.save(); c.translate(p.x, p.y - 4); c.rotate(1.4); c.globalAlpha = 0.75 * shy; c.drawImage(walker(one, ''), 0, 0, w, h, -mid * k, -foot * k, w * k, h * k); c.restore(); return; }
    c.drawImage(sheet, w * step_, 0, w, h, g.x - mid * k * beat, g.y - foot * k * beat - hop + lunge, w * k * beat, h * k * beat);
    c.globalAlpha = 1;
    const top = g.y - foot * k - hop;
    if (m.loot >= 0) { c.fillStyle = '#FFC62E'; c.strokeStyle = INK; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(g.x + (i - 1) * 8, top - 3 - (i === 1 ? 5 : 0), 5.4, 5.4, 0, 0, PI2); c.stroke(); c.fill(); } }
    mark(m, g.x, g.y, w * k, foot * k);
    if (m.film > 0) { c.fillStyle = 'rgba(190,236,255,.28)'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(g.x, g.y - foot * k * 0.46, w * k * 0.56, foot * k * 0.6, 0, 0, PI2); c.fill(); c.stroke(); }
    if (m.fuse > 0 && floor(m.fuse * 12) % 2) light(g.x, g.y - foot * k * 0.5, w * k, '#FF3A1E', 0.9);
    if (m.K.elite && m.hp < m.full) bar(g.x, top - 6, w * k * 0.8, m.hp / m.full, 3.4);
  }
  /** The great one is seen from the first moment clear of the wave at the top: out there, where no dish reaches him, he comes on slowly. */
  const seenY = (m) => (m.size === 2 && m.y > 25 ? 25 + (m.y - 25) * 0.12 : m.y);
  function king(m) {
    const p = at(m.x, seenY(m)), w = m.size === 2 ? 19 : 10.4, k = (p.k * w) / KING.w * (m.white > 0 ? 1.03 : 1), sheet = kingSheet(m), i = m.stun > 0 || m.at ? 0 : floor(m.step) % 4, shy = clamp(m.born / 0.6), down = m.down > 0, hop = down ? 0 : abs(sin(m.step * PI * 0.5)) * 5, lunge = m.lunge > 0 ? sin((m.lunge / 0.3) * PI) * 10 : 0;
    c.globalAlpha = shy; shadow(p.x, p.y, KING.w * k * 0.46, 0.5 * shy); light(p.x, p.y - KING.h * k * 0.4, KING.w * k * 0.62, m.size === 2 ? '#FF6A2E' : '#FFB04A', 0.22 * shy);
    c.globalAlpha = shy * (m.hide > 0 ? 0.3 : 1);
    if (down) c.drawImage(sheet, 0, 0, KING.w, KING.h, p.x - (KING.w / 2) * k * 1.1, p.y - KING.foot * k * 0.55, KING.w * k * 1.1, KING.h * k * 0.55);
    else c.drawImage(sheet, KING.w * i, 0, KING.w, KING.h, p.x - (KING.w / 2) * k, p.y - KING.foot * k - hop + lunge, KING.w * k, KING.h * k);
    if (m.white > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.28; c.drawImage(sheet, KING.w * i, 0, KING.w, KING.h, p.x - (KING.w / 2) * k, p.y - KING.foot * k - hop, KING.w * k, KING.h * k); c.globalCompositeOperation = 'source-over'; }
    c.globalAlpha = 1; mark(m, p.x, p.y, KING.w * k * 0.8, KING.h * k * 0.8);
    if (m.shield > 0 || m.film > 0) { c.strokeStyle = 'rgba(160,220,255,.95)'; c.fillStyle = 'rgba(120,200,255,.2)'; c.lineWidth = 3; c.beginPath(); c.ellipse(p.x, p.y - KING.h * k * 0.46, KING.w * k * 0.56, KING.h * k * 0.56, 0, 0, PI2); c.fill(); c.stroke(); }
    const head = max(76 - fitted.y / fitted.s, p.y - KING.h * k - 10); shown.set(m, { x: p.x, y: head, w: KING.w * k, h: KING.h * k, foot: p.y });
  }
  /** Over everything: how much a boss has left. */
  function kingSign(m) {
    const s = shown.get(m); if (!s) return; const w = m.size !== 2 ? 88 : m.part ? 100 : 138, lives = m.size === 2 && !m.risen;
    bar(s.x, s.y, w, m.down > 0 ? 0 : m.hp / m.full, m.size === 2 ? 8 : 6);
    if (lives) { c.fillStyle = '#FFE14A'; c.strokeStyle = INK; c.lineWidth = 3; const x = s.x + w / 2 + 11, y = s.y + 4; c.beginPath(); c.moveTo(x, y + 6); c.bezierCurveTo(x - 11, y - 2, x - 5, y - 9, x, y - 3); c.bezierCurveTo(x + 5, y - 9, x + 11, y - 2, x, y + 6); c.stroke(); c.fill(); }
  }
  /** Where he is called out: round his body, and never above the edge of the screen (nearest view). */
  const middle = (s) => max(s.foot - s.h * 0.45, (H * 0.09 + 74 - fitted.y) / fitted.s);
  /** When he is about to do something: the ring that closes round him. It lies over all numbers, and no new one is written inside it. */
  const ringWide = (m, s) => s.w * (0.42 + 0.5 * clamp(m.count / 2.6)), inCall = (box) => !!st && st.kings.some((m) => { const s = m.count > 0 && shown.get(m); return s && inBox(ringWide(m, s) + 5, s.x, middle(s), box); });
  function callSign(m) {
    const s = shown.get(m); if (!s) return;
    if (m.count > 0) {
      const y = middle(s), r = ringWide(m, s); c.lineWidth = 7; c.strokeStyle = 'rgba(60,8,10,.7)'; c.beginPath(); c.arc(s.x, y, r, 0, PI2); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#FF4B2E'; c.beginPath(); c.arc(s.x, y, r, 0, PI2); c.stroke();
      letters(t('点他！'), s.x, y - s.h * 0.14, 28 * (1 + 0.07 * sin(now * 14)), '#FFE14A', '#A81E0C');
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(s.x + (i - 1) * 22, max(s.foot + 13, y + 22), 7.5, 0, PI2); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); c.fillStyle = i < m.taps ? '#FFE14A' : '#6A4A5C'; c.fill(); }
    }
  }
  const letters = (text, x, y, px, hex = '#fff', line_ = INK, heavy = 900) => { c.font = `${heavy} ${px}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = max(3, px * 0.23); c.strokeStyle = line_; c.strokeText(text, x, y); c.fillStyle = hex; c.fillText(text, x, y); };

  /* --------------------------------------------------------- on the ground */
  const PADS = {
    flip(f) { const q = clamp(f.t * 7), out = clamp((f.T - f.t) * 3); const evo = f.d?.evo ?? 0; lies(f.x, f.y, (k) => { const r = f.R * k * (0.7 + 0.36 * q); if (evo) { const w = r * (1.36 + 0.06 * sin(now * 8)); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (0.5 + 0.2 * evo) * out; c.drawImage(glowOf(f.d.hex), -w, -w, w * 2, w * 2);  c.globalCompositeOperation = 'source-over'; } c.globalAlpha = 0.95 * out; c.rotate(f.id); c.drawImage(egg, -r, -r, r * 2, r * 2); }); c.globalAlpha = 1; if (evo && !lean() && chance() < 0.3 * evo) { const a = chance() * PI2, r = f.R * (0.5 + 0.5 * chance()); add({ k: 0, T: 0.5, x: f.x + cos(a) * r, y: f.y + sin(a) * r, z: 0.3, vx: cos(a) * 2, vy: sin(a) * 2, vz: 6 + chance() * 3, hex: chance() < 0.5 ? '#FFE27A' : f.d.hex, r: 0.2 }); }
      if (!lean()) for (let i = 0; i < 3; i++) { const v = (now * 0.8 + i * 0.33 + f.id * 0.17) % 1, p = at(f.x + sin(i * 9 + f.id) * f.R * 0.6, f.y + cos(i * 5) * f.R * 0.4, v * 3); c.globalAlpha = 0.4 * (1 - v) * out; c.drawImage(cloud, p.x - 9, p.y - 9, 18, 18); } c.globalAlpha = 1; },
    fire(f) { const out = clamp((f.T - f.t) * 3) * clamp(f.t * 6); lies(f.x, f.y, (k) => { const r = f.R * k * 1.1, g = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r); g.addColorStop(0, 'rgba(255,190,60,.9)'); g.addColorStop(0.6, 'rgba(240,96,24,.75)'); g.addColorStop(1, 'rgba(180,40,10,0)'); c.globalAlpha = out; c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, PI2); c.fill(); }); c.globalAlpha = 1; for (let i = 0; i < (lean() ? 3 : 7); i++) { const a = i * 2.4 + f.id, r = f.R * (0.2 + 0.11 * i), p = at(f.x + cos(a) * r, f.y + sin(a) * r); fire(p.x, p.y, 20 + 9 * sin(i * 3), i + f.id, out); } },
    spark(f) { const out = clamp((f.T - f.t) * 4); lies(f.x, f.y, (k) => { const r = f.R * k * 1.1; c.globalAlpha = 0.6 * out; c.drawImage(glowOf('#A64BFF'), -r, -r, r * 2, r * 2); }); c.globalAlpha = 1; for (let i = 0; i < 3; i++) { const a = floor(now * 14 + i * 5) * 2.4, p = at(f.x + cos(a) * f.R * 0.8, f.y + sin(a) * f.R * 0.8, 0.6), o = at(f.x, f.y, 0.6); zigzag(o, p, 2, '#C98AFF', a, out); } },
  };
  /** 捞生: greens, carrot and crackers go round and up. */
  function twister(f) {
    const out = clamp((f.T - f.t) * 3) * clamp(f.t * 5), HEX = ['#FFFFFF', '#8BE07A', '#FFB04A', '#FF7A5A', '#FFF0B8']; lies(f.x, f.y, (k) => { const r = f.R * k * 1.2; c.globalAlpha = 0.5 * out; c.drawImage(glowOf('#6FE08A'), -r, -r, r * 2, r * 2); });
    c.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const z = i * 0.95, p = at(f.x + sin(now * 5 + i * 0.7) * 0.22 * i * 0.4, f.y, z), r = (0.55 + i * 0.27) * p.k * (f.R / 2.8), a = now * 11 - i * 0.8; for (let j = 0; j < 2; j++) { c.globalAlpha = out * (0.85 - i * 0.05); c.strokeStyle = j ? HEX[i % 5] : 'rgba(232,255,236,.95)'; c.lineWidth = j ? 4.4 : 3; c.beginPath(); c.ellipse(p.x, p.y, r, r * 0.42, 0, a + j * PI, a + j * PI + 2); c.stroke(); } }
    c.globalAlpha = 1;
  }
  function zigzag(a, b, w, hex, seed, alpha = 1, bend = 0.12) {
    const n = max(4, floor(hypot(b.x - a.x, b.y - a.y) / 22)), spot_ = []; for (let i = 0; i <= n; i++) { const q = i / n, side = i && i < n ? sin(seed * 7 + i * 91.7) * hypot(b.x - a.x, b.y - a.y) * bend : 0, l = hypot(b.x - a.x, b.y - a.y) || 1; spot_.push([lerp(a.x, b.x, q) - ((b.y - a.y) / l) * side, lerp(a.y, b.y, q) + ((b.x - a.x) / l) * side]); }
    c.lineJoin = c.lineCap = 'round'; c.globalCompositeOperation = 'lighter'; for (const [wide, tone, much] of [[w * 3.4, hex, 0.45], [w * 1.7, hex, 0.95], [w * 0.7, '#FFFFFF', 1]]) { c.globalAlpha = alpha * much; c.strokeStyle = tone; c.lineWidth = wide; c.beginPath(); spot_.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  /* --------------------------------------------------------- in the air */
  const heavy = (h) => (h.small || h.part ? 0.66 : 1) * (h.d.evo ? 1 + 0.26 * h.d.evo : 1), leaves = (h) => (h.y < LANE.shelf + 3 ? 5.4 : 1.4);
  function shot(h) {
    if (h.f || h.delay > 0) return;
    const { d } = h, z = h.z !== undefined ? h.z + lerp(4.6, 0.6, clamp(h.t / h.T)) : lerp(leaves({ y: -40 }), 1.5, clamp((h.y - LANE.shelf) / 9)), p = at(h.x, h.y, z), size = heavy(h);
    let q; if (h.x1 !== undefined) { const u = max(0, h.t / h.T - 0.2); q = at(lerp(h.x0, h.x1, u), lerp(h.y0, h.y1, u), sin(u * PI) * (h.small ? 2.4 : 6) + lerp(4.6, 0.6, u)); } else { const a = h.a ?? atan2(h.vy ?? 1, h.vx ?? 0), back = min(h.t * 44, 7); q = at(h.x - cos(a) * back, h.y - sin(a) * back, z); }
    const turn = atan2(p.y - q.y, p.x - q.x), fly = dishes[d.id]?.sheet;
    const strong = d.evo && !h.small && !h.part ? d.evo : 0;
    if (strong) {      // an evolved dish: light all round it, a broad trail of gold, and itself again behind it
      const far = { x: p.x - (p.x - q.x) * 1.9, y: p.y - (p.y - q.y) * 1.9 }; tail(far, p, p.k * 2.5 * size, strong > 1 ? '#FFC21E' : '#FFFFFF', 0.4); light(p.x, p.y, p.k * (3.2 + 0.5 * strong) * size, strong > 1 ? '#FFB02E' : d.hex, 0.7);
      if (fly && !lean() && h.mode !== 'bread') for (let i = 2; i > 0; i--) { c.globalAlpha = 0.26 / i + 0.1; const u = i * 0.42; flying(fly, lerp(p.x, q.x, u), lerp(p.y, q.y, u), p.k * 4.6 * size * (1 - 0.13 * i), h.mode === 'fling' ? turn - PI / 2 + PI : turn + PI / 2); } c.globalAlpha = 1;
      if (!lean() && chance() < 0.5) add({ k: 0, T: 0.42, x: h.x, y: h.y, z, vx: (chance() - 0.5) * 5, vy: (chance() - 0.5) * 5, vz: 1.6, hex: strong > 1 ? '#FFE27A' : '#FFFFFF', r: 0.2 });
    }
    tail(q, p, p.k * 1.5 * size, d.hex); light(p.x, p.y, p.k * 2.2 * size, d.hex, 0.55);
    if (h.mode === 'bread') { const w = p.k * 2.9 * size; if (fly) flying(fly, p.x, p.y, w * 1.25, now * 13 + h.id); else { c.save(); c.translate(p.x, p.y); c.scale(1, 0.8); c.rotate(now * 13 + h.id); stamp('roti', 0, 0, w); c.restore(); } }
    else if (h.mode === 'fling') { const w = p.k * 5.4 * size; if (fly) flying(fly, p.x, p.y, w, turn - PI / 2 + PI); else stamp('noodle', p.x, p.y, w, turn + 2.35); }
    else if (h.mode === 'lance') { const w = p.k * 3.6 * size * d.fat; if (fly) flying(fly, p.x, p.y, w * 1.3, turn + PI / 2); else { light(p.x, p.y, w, '#8FE0FF', 0.7); stamp('ice', p.x, p.y, w, now * 7 + h.id); } }
    else if (h.mode === 'blast') { const w = p.k * 3.4 * size; if (fly) flying(fly, p.x, p.y, w * 1.3, now * 6 + h.id); else { light(p.x, p.y, w * 1.1, '#FF7A1E', 0.9); stamp('nball', p.x, p.y, w, now * 9 + h.id); fire(p.x, p.y + w * 0.4, w * 1.1, h.id, 0.85); } }
    else if (h.mode === 'flip') { const w = p.k * 5.2 * size; c.save(); c.translate(p.x, p.y); c.scale(1, 0.35 + 0.6 * abs(cos(h.t * 11))); c.rotate(h.t * 5); if (fly) flying(fly, 0, 0, w * 1.1, 0); else c.drawImage(egg, -w / 2, -w / 2, w, w); c.restore(); }
    if (!lean() && chance() < 0.4) add({ k: 0, T: 0.3, x: h.x, y: h.y, z, vx: (chance() - 0.5) * 2, vy: (chance() - 0.5) * 2, vz: 1, hex: d.hex, r: 0.14 });
  }
  const flying = (sheet, x, y, w, turn) => { c.save(); c.translate(x, y); c.rotate(turn); c.drawImage(sheet, 768, 0, 256, 256, -w / 2, -w / 2, w, w); c.restore(); };
  function missile(o) {
    const u = o.t / o.T, on = (v) => at(o.x * (1 - v * 0.7), lerp(o.y, LANE.door - 3, v), lerp(1.8, 2.4, v) + sin(v * PI) * (o.what === 'beam' ? 0 : 4)), p = on(u), next = on(min(1, u + 0.04));
    c.save(); c.translate(p.x, p.y); c.lineJoin = 'round'; c.lineWidth = 1.6; c.strokeStyle = '#2A1840'; thrown[o.what]?.(0.62 * p.k, atan2(next.y - p.y, next.x - p.x)); c.restore();
  }

  /* ----------------------------------------------------- behind the counter */
  const fires = LANE.fires.map((x) => at(x, -27.88, 4.66)), floorAt = (x) => { const p = at(x, -40, 2.37); return { ...p, y: p.y + 4 }; }, places = { hero: floorAt(0), left: floorAt(-7.6), right: floorAt(7.6) };
  const placeOf = (id) => { const i = st ? st.dishes.filter((d) => d.id !== HERO).findIndex((d) => d.id === id) : -1; return id === HERO ? places.hero : fires[i]; };
  const LOOK = [[50, 0.95], [76, 0.956], [92, 0.985]];      // how large a dish is as it comes, after its first and after its second evolution, and where it stands in its picture
  function dish(d, p, dt) {
    const art = dishes[d.id], evo = art.evo ? min(art.evo, d.evo) : 0, every = max(0.35, d.every), wait = d.left, throws = d.off > 0 ? 1 - d.off / 0.45 : -1, winds = throws < 0 && wait < min(0.32, every * 0.3) && d.cook > 0.5 ? 1 - wait / 0.32 : 0, pop = pops.get(d.id), hex = d.hex;
    let sx = 1, sy = 1 + 0.018 * sin(now * 3.4 + d.slot), up = 0, cell = evo ? 2 + evo * 2 : 0;
    if (throws >= 0) { up = sin(throws * PI) * (evo ? 9 : 7); sy *= 1 + 0.16 * sin(throws * PI); sx = 1 - 0.08 * sin(throws * PI); cell = evo ? cell + 1 : throws < 0.75 ? 2 : 0; } else if (winds > 0) { sy *= 1 - 0.12 * winds; sx = 1 + 0.08 * winds; if (!evo) cell = 1; }
    if (pop) { pop.t += dt; const q = pop.t / pop.T; if (q >= 1) pops.delete(d.id); else { const k = q < 0.5 ? lerp(0.3, 1.28, q * 2) : lerp(1.28, 1, q * 2 - 1); sx *= k; sy *= k; } }
    // the fire under it, and the ring that says when it is done
    light(p.x, p.y + 2, 34, '#FFB050', 0.34 + 0.1 * sin(now * 9 + d.slot)); c.lineCap = 'round';
    const round = (hex_, w, to) => { c.strokeStyle = hex_; c.lineWidth = w; c.beginPath(); c.ellipse(p.x, p.y + 4, 27, 20.5, 0, -PI / 2, -PI / 2 + PI2 * to); c.stroke(); };
    round('rgba(40,14,20,.72)', 6, 1); if (d.cook > 0.02) round(hex, 3.6, d.cook);
    const [w0, foot] = LOOK[evo], w = w0 * (art.evo ? 1 : 1 + 0.18 * d.evo);
    c.save(); c.translate(p.x, p.y + 11 - up); c.scale(sx, sy);
    if (d.evo && !art.evo) { c.restore(); light(p.x, p.y - 6, 40, d.gold ? '#FFD23C' : hex, 0.5 + 0.15 * sin(now * 5)); c.save(); c.translate(p.x, p.y + 11 - up); c.scale(sx, sy); }
    if (evo === 2) { c.restore(); light(p.x, p.y - 26, 56, '#FF7A2E', 0.4 + 0.12 * sin(now * 6)); c.save(); c.translate(p.x, p.y + 11 - up); c.scale(sx, sy); }
    if (art.sheet) c.drawImage(art.sheet, 256 * (cell % 4), 256 * floor(cell / 4), 256, 256, -w / 2, -w * foot, w, w); else { const h = (w * 0.98 * art.flat.height) / art.flat.width; c.drawImage(art.flat, -w * 0.49, -h * 0.86, w * 0.98, h); }
    if (d.lock > 0) { c.globalAlpha = 0.78; stamp('ice', 0, -w * 0.42, w * 1.15); c.globalAlpha = 1; }
    c.restore();
    if (!lean() && !evo && chance() < 0.03) add({ k: 1, page: true, T: 0.9, x: p.x + (chance() - 0.5) * 16, y: p.y - 20, vy: -16, r: 5, fall: 0, soft: true });
  }
  /** Somebody behind the counter: pose 0 he stands, 1 he winds up, 2 he throws. */
  function person(who, p, size, pose, swing = 0) {
    const art = people.get(who); if (!art) return; const breath = 1 + 0.012 * sin(now * 2.6 + p.x), high = size * breath;
    shadow(p.x, p.y - 1, size * 0.3, 0.42);
    if (art.sheet) { const w = (size * 330) / 360; c.drawImage(art.sheet, 330 * pose, 0, 330, 360, p.x - w / 2, p.y + 3 - high * 0.972, w, high); return; }
    const squash = pose === 1 ? 0.95 : pose === 2 ? 1.05 : 1;
    if (art.flat) { const h = high * 0.86 * squash, w = (h * art.flat.width) / art.flat.height; c.drawImage(art.flat, p.x - w / 2, p.y + 3 - h, w, h); return; }
    const h = high * 0.74 * squash, w = (h * 453) / 475; c.drawImage(art.bust, (who % 4) * 453, floor(who / 4) * 475, 453, 475, p.x - w / 2, p.y + 3 - h, w, h);
  }
  function staff(one, i, dt) {
    const p = i ? places.right : places.left, act = acts.get(i), ready = one.left <= 0, hex = SKILLS[one.id].hex ?? '#FFC83A', part = 1 - clamp(one.left / one.every);
    if (act && (act.t += dt) > 1.15) acts.delete(i);
    const round = (hex_, w, to) => { c.strokeStyle = hex_; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.ellipse(p.x, p.y - 1, 32, 15, 0, PI / 2, PI / 2 + PI2 * to); c.stroke(); };
    if (ready) { light(p.x, p.y - 30, 58, '#FFD85A', 0.55 + 0.2 * sin(now * 5)); round('#FFE27A', 5, 1); if (!lean() && chance() < 0.16) add({ k: 0, page: true, T: 0.8, x: p.x + (chance() - 0.5) * 54, y: p.y - 4, vy: -46, r: 1.7, hex: '#FFE27A', fall: 0 }); }
    else { round('rgba(40,14,20,.6)', 5, 1); if (part > 0.01) round(hex, 3.4, part); }
    const pose = act ? (act.t < 0.2 ? 1 : 2) : 0; if (act) light(p.x, p.y - 40, 70, hex, 0.8 * (1 - act.t / 1.15));
    person(one.id, p, 94 * (ready ? 1 + 0.02 * sin(now * 6) : 1), pose, act ? (act.t - 0.2) / 0.5 : 0);
  }
  function chief(state, dt) {
    const d = state.dishes.find(({ id }) => id === HERO), p = places.hero, act = acts.get('ult'); if (act && (act.t += dt) > 1) acts.delete('ult');
    const throws = d?.off > 0 ? 1 - d.off / 0.45 : -1, pose = act ? (act.t < 0.25 ? 1 : 2) : throws >= 0 && throws < 0.85 ? 2 : d && d.left < 0.28 && d.cook > 0.5 ? 1 : 0;
    if (act || state.crazy > 0 || state.more > 0) light(p.x, p.y - 40, 88, '#FFB02E', 0.6);
    if (d?.evo) light(p.x, p.y - 36, 62 + 10 * d.evo, d.gold ? '#FFD23C' : '#FFF0B8', 0.36 + 0.1 * sin(now * 4));
    person(chiefId, p, 104, pose, throws >= 0 ? throws : act ? act.t : 0);
  }
  let chiefId = 'chen', beside = [];      // beside: who stands there without a skill

  /* ------------------------------------------------------------- the frame */
  function settle(dt) {
    for (const o of parts) { o.t += dt; if (o.t < 0) continue; o.x += (o.vx ?? 0) * dt; o.y += (o.vy ?? 0) * dt; if (!o.page) { o.z += o.vz * dt; o.vz -= o.fall * dt; if (o.z < 0.1 && o.fall) { o.z = 0.1; o.vz *= -0.35; } } }
    parts = parts.filter((o) => { if (o.t < o.T) return true; if (o.k === 2) { gold = 0.3; got(); } return false; });
    for (const list of [texts, rings, waves, bolts]) for (const o of list) o.t += dt;
    texts = texts.filter((o) => o.t < o.T); rings = rings.filter((o) => o.t < o.T); waves = waves.filter((o) => o.t < o.T); bolts = bolts.filter((o) => o.t < o.T);
    for (const [id, o] of tags) if ((o.t += dt) > o.T) tags.delete(id);
    if (line && (line.t += dt) > line.T) line = null;
    if (called && (called.t += dt) > called.T) called = null;
    jolt = max(0, jolt - dt * 2.4); hurt = max(0, hurt - dt * 1.5); counterHit = max(0, counterHit - dt); gold = max(0, gold - dt); hail = max(0, hail - dt);
  }
  function particle(o, to) {
    if (o.t < 0) return;
    const q = o.t / o.T, p = o.page ? { x: o.x, y: o.y, k: 1 } : at(o.x, o.y, o.z), r = o.r * p.k;
    if (o.k === 0) { c.globalAlpha = 1 - q * q; c.fillStyle = o.hex; c.beginPath(); c.arc(p.x, p.y, max(0.6, r * (1 - q * 0.5)), 0, PI2); c.fill(); }
    else if (o.k === 1) { c.globalAlpha = (o.soft ? 0.34 : 0.9) * (1 - q) * min(1, q * 8); const w = r * (0.7 + q * 0.8); c.drawImage(cloud, p.x - w, p.y - w, w * 2, w * 2); }
    else if (o.k === 2) { const w = o.r * p.k * 1.7; let { x, y } = p; if (q > 0.45 && to) { const u = ((q - 0.45) / 0.55) ** 2; x = lerp(x, to.x, u); y = lerp(y, to.y, u); } c.globalAlpha = 1; stamp('coin', x, y, w * 1.5); }
    else if (o.k === 3) { c.globalAlpha = 1 - q * q; c.save(); c.translate(p.x, p.y); c.rotate(o.turn + o.t * 9); c.fillStyle = o.hex; const w = r * (o.long || 1); c.beginPath(); c.roundRect(-w / 2, -r / 2, w, r, r * 0.35); c.fill(); c.restore(); }
    else if (o.k === 4) { const u = q < 0.3 ? q / 0.3 : 1, high = r * 2.6 * (0.5 + 0.5 * u) * (1 - q * 0.35); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - q ** 2; c.drawImage(flame, p.x - high * 0.33, p.y - high * 0.94, high * 0.66, high); c.globalCompositeOperation = 'source-over'; }
    else if (o.k === 5) { const w = r * (0.65 + 0.5 * q) * (1 - q * 0.2), a = (1 - q) ** 0.8; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * 0.95; c.drawImage(glowOf(o.hex), p.x - w * 1.15, p.y - w * 1.15, w * 2.3, w * 2.3); c.globalAlpha = a; c.save(); c.translate(p.x, p.y); c.rotate(o.turn); c.drawImage(star, -w, -w, w * 2, w * 2); c.restore(); c.globalCompositeOperation = 'source-over'; }
    else if (o.k === 6) { const w = r * (1 - q * 0.75), high = 150 * min(1, q * 7), g = c.createLinearGradient(0, p.y, 0, p.y - high); g.addColorStop(0, o.hex + 'F0'); g.addColorStop(0.5, o.hex + '88'); g.addColorStop(1, o.hex + '00'); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - q; c.fillStyle = g; c.fillRect(p.x - w, p.y - high, w * 2, high); const s = c.createLinearGradient(0, p.y, 0, p.y - high * 0.8); s.addColorStop(0, 'rgba(255,255,255,.95)'); s.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = s; c.fillRect(p.x - w * 0.34, p.y - high, w * 0.68, high); c.globalCompositeOperation = 'source-over'; }
    c.globalAlpha = 1;
  }
  /** The dish that has just evolved goes up the road once, large (what it does there: sweep in lane-run.js). */
  function heralds(dt) {
    if (!herald) return; const o = herald; o.t += dt; const q = o.t / o.T; if (q >= 1) { herald = null; return; }
    if (called && !o.low) o.low = called.y + called.down + 104;       // he stops below what is being called out; the wave goes on alone
    const from = placeOf(o.id) ?? { x: MID, y: 560 }, u = clamp((q * 1.15) ** 1.1), far = at(0, lerp(LANE.door - 2, LANE.from, 1 - (1 - min(1, q * 1.15)) ** 1.6)), x = lerp(from.x, MID, min(1, q * 3)), y = min(from.y - 40, lerp(from.y - 40, max(far.y, o.low ?? 0), u)), w = 196 * min(1, 0.35 + q * 4) * (1 - 0.18 * u), art = dishes[o.id], hex = o.gold ? '#FFD23C' : o.hex, fade = clamp((1 - q) * 5);
    light(x, y, w * 1.05, hex, 0.8 * fade); c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i++) { c.save(); c.rotate(now * 1.6 + (i * PI2) / 10); const g = c.createLinearGradient(0, 0, 0, -w * 0.95); g.addColorStop(0, hex + '99'); g.addColorStop(1, hex + '00'); c.fillStyle = g; c.globalAlpha = 0.75 * fade; c.beginPath(); c.moveTo(-4, 0); c.lineTo(-w * 0.12, -w * 0.95); c.lineTo(w * 0.12, -w * 0.95); c.lineTo(4, 0); c.fill(); c.restore(); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = fade; const cell = art?.evo ? 3 + 2 * min(art.evo, o.evo) : 2;
    if (art?.sheet) c.drawImage(art.sheet, 256 * (cell % 4), 256 * floor(cell / 4), 256, 256, -w / 2, -w * 0.6, w, w); else if (art?.flat) { const h = (w * 0.8 * art.flat.height) / art.flat.width; c.drawImage(art.flat, -w * 0.4, -h * 0.55, w * 0.8, h); } else stamp('roti', 0, 0, w * 0.8, now * 9);
    c.restore(); c.globalAlpha = 1; if (!lean()) for (let i = 0; i < 2; i++) parts.push({ k: 0, page: true, t: 0, T: 0.5, x: x + (chance() - 0.5) * w * 0.8, y: y + (chance() - 0.5) * w * 0.5, vx: 0, vy: 90, vz: 0, fall: 0, r: 2.6, hex: i ? '#FFFFFF' : hex });
  }
  function draw(state, dt) {
    st = state; now += dt; if (!land) return;
    // the great one comes in under the wave at the top and is seen whole: from far off until he has passed it; a boss who is about to do something: nobody stays nearer than the middle step meanwhile
    const steps_ = steps(); goal = state.kings.some((m) => m.size === 2 && m.y > 16) ? min(steps_[step], steps_[0]) : state.kings.some((m) => m.count > 0 || m.size === 2) ? min(steps_[step], steps_[1]) : steps_[step];
    if (near !== goal) { near += (goal - near) * min(1, dt * 12); if (abs(near - goal) < 0.003 || !dt) near = goal; fitted = frame(near); plate = null; }
    settle(dt); c.setTransform(1, 0, 0, 1, 0, 0); if (near !== goal) { c.fillStyle = '#1D1540'; c.fillRect(0, 0, canvas.width, canvas.height); } ground(); if (near !== goal) base();
    c.imageSmoothingQuality = lean() ? 'low' : 'medium';
    // on the ground
    for (const f of state.fields) if (f.mode !== 'twist') PADS[f.mode]?.(f);
    const dot = state.aim && state.t - state.aim.t < 0.5 ? state.aim : null; if (dot) lies(dot.x, dot.y, (k) => { const r = LANE.mark.reach * k * 0.6 * (1 + 0.05 * sin(now * 16)); c.lineWidth = 3; c.setLineDash([9, 7]); c.lineDashOffset = -now * 40; c.globalAlpha = 1 - (state.t - dot.t) * 2; c.strokeStyle = '#FFE27A'; c.beginPath(); c.arc(0, 0, r, 0, PI2); c.stroke(); c.setLineDash([]); });
    c.globalAlpha = 1;
    if (line) { const p = at(0, outAt(line.far)), a = clamp(line.t * 6) * clamp((line.T - line.t) * 3), half = 15 * p.k; c.globalAlpha = a; c.lineCap = 'round'; for (const [w, hex] of [[8, 'rgba(24,8,30,.6)'], [4.4, line.hex]]) { c.strokeStyle = hex; c.lineWidth = w; c.setLineDash([15, 11]); c.beginPath(); c.moveTo(MID - half, p.y); c.lineTo(MID + half, p.y); c.stroke(); } c.setLineDash([]); c.globalAlpha = 1; }
    for (const o of rings) if (!o.page) hoop(o);
    // everybody by how far away he is
    const all = [...state.mons, ...state.kings].sort((a, b) => b.y - a.y), winds = state.fields.filter((f) => f.mode === 'twist').sort((a, b) => b.y - a.y);
    for (const m of all) { while (winds.length && winds[0].y > m.y) twister(winds.shift()); if (m.boss) king(m); else foe(m); }
    for (const f of winds) twister(f);
    for (const w of waves) if (w.t > 0) { const q = w.t / w.T, y = lerp(LANE.door - 2, LANE.from, 1 - (1 - q) ** 1.6), p = at(0, y), high = p.k * (w.high ?? 5); const g = c.createLinearGradient(0, p.y - high, 0, p.y + high * 0.5); g.addColorStop(0, w.hex + '00'); g.addColorStop(0.7, w.hex + 'CC'); g.addColorStop(0.86, 'rgba(255,255,255,.9)'); g.addColorStop(1, w.hex + '00'); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.85 * (1 - q); c.fillStyle = g; c.fillRect(MID - 280, p.y - high, 560, high * 1.5); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    if (state.still > 0) { c.globalAlpha = 0.22; c.fillStyle = '#5AB8FF'; c.fillRect(-100, -170, 640, 730); c.globalAlpha = 1; }
    // behind the counter
    const others = state.dishes.filter(({ id }) => id !== HERO); others.forEach((d, i) => { if (fires[i]) dish(d, fires[i], dt); });
    // in the air
    for (const h of state.shots) shot(h);
    state.crew.forEach((one, i) => staff(one, i, dt)); beside.forEach((who, i) => person(who, i + state.crew.length ? places.right : places.left, 94, 0)); chief(state, dt);
    for (const o of state.missiles) missile(o);
    for (const b of bolts) { const q = b.t / b.T, to = at(b.x, b.y, b.z ?? 1.4); if (b.to) zigzag(to, at(b.to[0], b.to[1], 1.4), 2.4, b.hex, b.seed + floor(b.t * 30), 1 - q); else { zigzag({ x: to.x + sin(b.seed) * 60, y: 40 }, to, 5 * (1 - q * 0.5), b.hex, b.seed + floor(b.t * 26), 1 - q ** 2, 0.05); zigzag({ x: to.x + sin(b.seed) * 40, y: 90 }, to, 2.4, '#E3C2FF', b.seed * 3 + floor(b.t * 26), 0.8 * (1 - q), 0.09); } }
    const home = purse(), to = home && { x: (home.x - fitted.x) / fitted.s, y: (home.y - fitted.y) / fitted.s };
    for (const o of parts) particle(o, to);
    heralds(dt);
    for (const o of rings) if (o.page) hoop(o);
    for (const m of state.kings) kingSign(m);
    // how far a dish is from its next look: its small picture in front, as the words have to stay clear of the keys on either side
    for (const [id, o] of tags) {
      const p = placeOf(id), art = dishes[id]; if (!p) continue;
      const q = o.t / o.T, up = (id === HERO ? fires[0].y : p.y - 26 * (st.dishes.find((d) => d.id === id)?.evo ?? 0)) - 58 - 10 * min(1, q * 6), pic = art?.sheet || art?.flat ? 32 : 0;
      c.globalAlpha = clamp((1 - q) * 5); c.font = `900 17px ${FONT}`;
      const wide = c.measureText(o.text).width, half = (pic + wide) / 2 + 2, mid = clamp(p.x, min(toPage(76) + half, MID), max(toPage(W - 66) - half, MID));
      if (art?.sheet) c.drawImage(art.sheet, 0, 0, 256, 256, mid - half - 3, up - 22, 34, 34); else if (pic) { const h = 28 * art.flat.height / art.flat.width; c.drawImage(art.flat, mid - half, up - h / 2 - 1, 28, h); }
      letters(o.text, mid + pic / 2, up, 17, '#FFE14A', '#7A2A08'); c.globalAlpha = 1;
    }
    for (const o of texts) { const q = o.t / o.T, k = o.pop ? (q < 0.12 ? lerp(1.9, 1, q / 0.12) : 1) : 1; c.save(); c.globalAlpha = clamp((1 - q) * 3.4); c.translate(o.px_, o.py - rises(o)); if (o.slope) c.rotate(-0.07); c.scale(k, k); if (o.small) letters(o.small, 0, -o.px * 0.86, o.px * 0.62, o.hex, o.line ?? INK); letters(o.text, 0, 0, o.px, o.hex, o.line ?? INK, o.pop ? 900 : 700); c.restore(); }
    for (const m of state.kings) callSign(m);
    c.globalAlpha = 1; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (hurt > 0.01) { const g = c.createRadialGradient(W / 2, H * 0.55, W * 0.36, W / 2, H * 0.55, H * 0.62); g.addColorStop(0, 'rgba(255,40,20,0)'); g.addColorStop(1, `rgba(230,30,20,${0.55 * min(1, hurt * 1.6)})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (hail > 0) { c.fillStyle = `rgba(255,244,200,${0.4 * hail})`; c.fillRect(0, 0, W, H); }
  }
  function hoop(o) { if (o.t < 0) return; const q = o.t / o.T, p = o.page ? { x: o.x, y: o.y, k: 1 } : at(o.x, o.y, o.z), r = o.r * p.k * (0.35 + 0.65 * (1 - (1 - q) ** 2)); c.globalAlpha = (1 - q) * 0.95; c.strokeStyle = o.hex; c.lineWidth = (o.wide ? 6 : 3.4) * (1 - q * 0.7); c.beginPath(); c.ellipse(p.x, p.y, r, r * (o.page ? 0.8 : LIE), 0, 0, PI2); c.stroke(); if (o.wide) { c.strokeStyle = '#FFFFFF'; c.lineWidth *= 0.34; c.stroke(); } c.globalAlpha = 1; }

  return {
    load: async (how) => { chiefId = how.hero ?? 'chen'; beside = how.beside ?? []; await load(how); }, resize, draw, hear,
    /** From a place on the road to the page (for a lesson at a monster), and from a finger to the road. */
    place(x, y) { const p = at(x, y); return { x: fitted.x + p.x * fitted.s, y: fitted.y + p.y * fitted.s }; },
    /** The boss under a finger: his body, and while he is called out everything inside the ring, also where it lies over the other one. */
    kingAt(px, py) {
      const x = (px - fitted.x) / fitted.s, y = (py - fitted.y) / fitted.s;
      return st && [...st.kings].sort((a, b) => (b.count > 0) - (a.count > 0)).find((m) => { const s = shown.get(m); return s && ((m.count > 0 && Math.hypot(x - s.x, y - middle(s)) < max(72, s.w * 0.75)) || (abs(x - s.x) < s.w * 0.42 && y < s.foot && y > s.foot - s.h)); });
    },
    spot(px, py) { return under((px - fitted.x) / fitted.s, (py - fitted.y) / fitted.s); },
    /** Where a point of the page of 412 x 725 is on this screen when nobody has gone nearer: for what lies over the picture. */
    page(x, y) { const f = frame(1); return { x: W / 2 + (x - MID) * f.base, y: (y - f.top) * f.base, s: f.base }; },
    seat(name) { const p = places[name]; return { x: fitted.x + p.x * fitted.s, y: fitted.y + p.y * fitted.s, s: fitted.s }; },
    fire(id) { const p = placeOf(id); return p && { x: fitted.x + p.x * fitted.s, y: fitted.y + p.y * fitted.s, s: fitted.s }; },
    zoom(i) { step = i; goal = steps()[i]; }, near: () => near,
    /** Something is called out there (a box on this screen): no number is written over it meanwhile. */
    call(x, y, w, h, T) { called = { x: toPage(x + w / 2), y: (y + h / 2 - fitted.y) / fitted.s, w: w / 2 / fitted.s + 14, up: h / 2 / fitted.s + 4, down: h / 2 / fitted.s + 4, t: 0, T }; texts = texts.filter((q) => !clash(wayOf(q), called)); },
    reachOf(far, hex) { line = { far, hex, t: 0, T: 2.6 }; },
    tag(id, text, T = 1.7) { tags.clear(); tags.set(id, { text, t: 0, T }); },
    pace(gone) { frames++; slowness += gone; if (frames < 90) return; const mean = slowness / frames; frames = slowness = 0; if (mean > 40 && !tired) { tired = true; resize(); } else if (mean > 27 && sharp < 0.5) { sharp += 0.25; resize(); } },
    get ready() { return !!land; },
  };
}
