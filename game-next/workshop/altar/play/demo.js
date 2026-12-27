// 外卖守店 · 异世界祭坛: how it should look and feel. Orders come up from anywhere; a dish that is sent goes to the
// nearest ones of its colour. A picture with 900 x 1950 points is the ground; everything that moves is drawn upon it.
const $ = (id) => document.getElementById(id), g = $('g'), canvas = $('c'), c = canvas.getContext('2d'), Q = new URLSearchParams(location.search);
const PI2 = Math.PI * 2, { sin, cos, min, max, hypot, abs, floor, sqrt, PI } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
let seed = Number(Q.get('seed') ?? 5); const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const M = await (await fetch('a/meta.json')).json();
const pics = Object.fromEntries(await Promise.all(['bg', 'shop', 'pillars', 'runes', 'bag', 'cup', 'box', 'hurry', 'tiffin', 'king', 'd0', 'd1', 'd2', 'd3', 'd4', 'coin', 'roti', 'pot', 'noodle', 'tea'].map(async (n) => [n, await img(`a/${n}.webp`)])));

/* ------------------------------------------------- the dishes: a colour and a shape for each */
// orders: four kinds of little monsters
const MON = [{ c: '#FFB01F', kind: 'box', hp: 46 }, { c: '#3FA7FF', kind: 'cup', hp: 16 }, { c: '#FF4B2E', kind: 'bag', hp: 24 }, { c: '#22B573', kind: 'tiffin', hp: 34 }];
// food: main dishes attack; a drink makes the staff quicker; soup gives the good name back
const DISH = [
  { name: '煎饼', c: '#FFB01F', k: 'roti', pic: 'd0', secs: 1.3, hit: 25 }, { name: '炒粿条', c: '#FF4B2E', k: 'noodle', pic: 'd2', secs: 3.1, hit: 18 }, { name: '咕噜肉', c: '#FF7A3C', k: 'ball', pic: 'd4', secs: 1.9, hit: 30 },
  { name: '拉茶', c: '#3FA7FF', k: 'cheer', pic: 'd1', secs: 9, role: '做菜加快' }, { name: '肉骨茶', c: '#22B573', k: 'pot', pic: 'd3', secs: 8, role: '补信誉' },
];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** The green of a sheet becomes the colour of a dish; eyes, teeth and steel stay. */
function dye(pic, hex, more = 1) {
  const k = document.createElement('canvas'); k.width = pic.width; k.height = pic.height; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(pic, 0, 0);
  const d = x.getImageData(0, 0, k.width, k.height), p = d.data, t = rgb(hex);
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue; const m = (p[i] + p[i + 2]) / 2, s = (p[i + 1] - m) / 131; if (s < 0.06 || p[i + 1] <= max(p[i], p[i + 2])) continue;
    const h = max(0, m - 60 * s); for (let j = 0; j < 3; j++) p[i + j] = min(255, t[j] * s * more + h);
  }
  x.putImageData(d, 0, 0); return k;
}
const sheets = {}; for (const { kind, c: hex } of MON) sheets[kind + hex] = dye(pics[kind], hex, kind === 'box' ? 1.5 : 1.1); sheets.hurry = dye(pics.hurry, MON[2].c); sheets.king = dye(pics.king, '#E23A2E');
const tea_ = {}; const white = {}; for (const [k, s] of Object.entries(sheets)) { const w = document.createElement('canvas'); w.width = s.width; w.height = s.height; const x = w.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, w.width, w.height); white[k] = w; const u = document.createElement('canvas'); u.width = s.width; u.height = s.height; const y = u.getContext('2d'); y.drawImage(s, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#C98A4B'; y.fillRect(0, 0, u.width, u.height); tea_[k] = u; }

/* ---------------------------------------------------------------- the camera of the picture */
const EL = 48 * PI / 180, F = 54 / 36.8, CY = -4.2 - 54 * cos(EL), CZ = 54 * sin(EL), UP = 0.75; let W, H, S, OX, OY, DPR;
function size() { DPR = Number(Q.get('dpr') ?? min(2, devicePixelRatio || 1)); W = g.clientWidth; H = g.clientHeight; canvas.width = W * DPR; canvas.height = H * DPR; S = max(W / 900, H / 1950); if (H / W < 1950 / 900) S = W / 900; OX = (W - 900 * S) / 2; OY = -(1950 * S - H) * 0.2; }
size(); addEventListener('resize', size);
const at = (x, y, z = 0) => { const a = y - CY, b = z - CZ, d = a * cos(EL) - b * sin(EL), u = a * sin(EL) + b * cos(EL), k = (F * 1950 * S) / d; return { x: OX + 450 * S + x * k, y: OY + 975 * S - u * k, k }; };
const ground = (r) => (r > 7.7 ? -UP : r > 7.05 ? -0.53 : r > 6.5 ? -0.28 : 0);

/* --------------------------------------------------------------------------- what there is */
const DOOR = 3.3, st = { t: 0, level: 1, rep: 160, full: 160, money: 0, combo: 0, best: 0, calm: 0, crazy: 0, shake: 0, hurt: 0, wave: 1, ult: 0.4, shopHit: 0, slow: 0, gold: 0 };
const heard = []; const ring = (n, v = 1) => { if (!heard.some((h) => h[0] === n && st.t - h[1] < 0.07)) heard.push([n, +st.t.toFixed(3), v]); };
let mons = [], flights = [], parts = [], rifts = [], texts = [], rings = [], king = null, ids = 0; const dishes = DISH.map((d, i) => ({ ...d, cook: [0.9, 0.3, 0.6, 0.35, 0][i], tap: 0 }));
function come(a, r, dish, { big = 1, hurry = false, x, y } = {}) {
  const px = x ?? cos(a) * r, py = y ?? sin(a) * r, kind = hurry ? 'hurry' : MON[dish].kind;
  mons.push({ id: ++ids, dish: hurry ? 2 : dish, kind, x: px, y: py, v: (hurry ? 2.5 : 1.05 + rnd() * 0.3) * (big > 1 ? 0.8 : 1), step: rnd() * 4, big, hp: (hurry ? 14 : MON[dish].hp) * (big > 1 ? 4.5 : 1) * tough(), full: (hurry ? 14 : MON[dish].hp) * (big > 1 ? 4.5 : 1) * tough(), coming: 0, hop: 0, born: 0, white: 0, back: 0, wob: rnd() * 9, hurry });
}
const rift = (a, r, n, dish) => rifts.push({ x: cos(a) * r, y: sin(a) * r, t: 0, n, dish, wait: 0.35 });
const anywhere = () => rnd() * PI2, edge = (a) => { for (let r = 9; r < 30; r += 0.5) { const p = at(cos(a) * r, sin(a) * r, -UP); if (p.x < -26 || p.x > W + 26 || p.y < 40 || p.y > H - 60) return r; } return 26; };

/* ------------------------------------------------------------------------ sending a dish */
let hits = [];                          // what is going on in the air: { k, a, t, … }
const LV = { hit: {}, ball: 1, hops: 5, roti: { n: 1, R: 1.0 }, tea: { half: 0.62 }, noodle: { arms: 1, far: 0.7 }, pot: { n: 1, R: 3.3 } };
/** Where it is worth most: the angle with the most of them, the nearer the more. */
function thick(half) { let best = 0, top = -1; for (let i = 0; i < 36; i++) { const a = i / 36 * PI2; let s = 0; for (const m of mons) if (m.born > 0.2) { const rr = hypot(m.x, m.y); if (rr < 12.5 && abs(turn(Math.atan2(m.y, m.x) - a)) < half) s += 14 - rr; } if (s > top) { top = s; best = a; } } return [best, top]; }
const turn = (a) => { while (a > PI) a -= PI2; while (a < -PI) a += PI2; return a; };
function heap() { let best = null, top = 0; for (const m of mons) { const rr = hypot(m.x, m.y); if (rr > 11.5 || m.born < 0.2 || at(m.x, m.y).y > H - 150) continue; let s = 0; for (const o of mons) if (hypot(o.x - m.x, o.y - m.y) < 3) s += 13 - rr; if (s > top) { top = s; best = m; } } return best ?? { x: 0, y: -7 }; }
const pointed = () => (st.aim && st.t - st.aim.t < 1.6 ? st.aim : null);
function send(i, spin = 0) {
  const d = dishes[i], k = d.k, p = pointed(), way = p ? Math.atan2(p.y, p.x) : null; d.tap = 0.2; ring(k);
  if (k === 'roti') { const a = (way ?? thick(0.2)[0]) + spin, n = LV.roti.n; for (let j = 0; j < n; j++) hits.push({ k, i, a: a + (j - (n - 1) / 2) * 0.62, t: 0, T: LV.roti.long ? 2.6 : 1.5, spin: rnd() * 6, ghosts: [], R: LV.roti.R }); }
  if (k === 'noodle') hits.push({ k, i, a: (way ?? rnd() * PI2) - 2.2, t: 0, T: LV.noodle.long ? 2 : 1.15 });
  if (k === 'ball') { const a = (way ?? thick(0.3)[0]) + spin; for (let j = 0; j < LV.ball; j++) hits.push({ k, i, t: 0, T: 4, left: LV.hops, first: true, x: cos(a) * 2.4, y: sin(a) * 2.4, a: a + (j - (LV.ball - 1) / 2) * 0.5, z: 1.6, trail: [], seen: new Set() }); }
  if (k === 'cheer') { st.quick = 4.5; say(0, -1.2, 4.4, '做菜加快！', '#BFE6FF', 22, 1.2); rings.push({ x: 0, y: 0, z: 0.05, t: 0, T: 0.7, r: 5, hex: '#8FD0FF' }); }
  if (k === 'pot') hits.push({ k, i, x: 0, y: -4.7, t: 0, T: 2.6, R: 1.5, given: 0 });
}
function serve(m, i) {
  const crit = rnd() < 0.12, n = Math.round(DISH[i].hit * (LV.hit[i] ?? 1) * (0.9 + rnd() * 0.2) * (crit ? 2 : 1)), z = ground(hypot(m.x, m.y)), full = parts.length > 330; m.hp -= n; m.white = 0.1; m.seen = st.t;
  if (crit || texts.length < 15) say(m.x + (rnd() - 0.5) * 0.7, m.y, z + 1.7 * m.big, crit ? `${n}!` : `${n}`, crit ? '#FFD93B' : '#fff', crit ? 25 : 16, 0.6); if (m.hp > 0) { m.back = 0.35; m.safe = 0.22; return; }
  mons.splice(mons.indexOf(m), 1); if (!full) { burst(m.x, m.y, z, MON[m.dish].c, 5, 0.8, true); puff(m.x, m.y, z, 3); } if (parts.length < 420) coins(m.x, m.y, z, m.big > 1 ? 4 : 1); st.money += (m.big > 1 ? 36 : 9) + floor(rnd() * 5); st.combo++; st.pop = 0.15; st.best = max(st.best, st.combo); st.exp = (st.exp ?? 0) + (m.big > 1 ? 4 : 1); st.sent = (st.sent ?? 0) + 1; if (st.t - (st.said ?? 0) > 0.34) { st.said = st.t; say(m.x, m.y, z + 1.6, '签收！', '#fff', 15); } ring('done', 0.5);
  if (st.combo && st.combo % 200 === 0 && !king) boom();
}
const near = (i, f) => { for (const m of [...mons]) if (m.born > 0.12 && !(m.safe > 0) && f(m, hypot(m.x, m.y))) serve(m, i); };
function strike(dt) {
  for (const h of hits) {
    h.t += dt; if (h.t < 0) continue; const q = h.t / h.T;
    if (h.k === 'ball') {
      if (!h.to) { let best = null, top = 99; for (const m of mons) { if (h.seen.has(m.id) || m.born < 0.2) continue; const q = hypot(m.x - h.x, m.y - h.y) + (h.first ? 3 * abs(turn(Math.atan2(m.y, m.x) - h.a)) : 0); if (q < top && hypot(m.x, m.y) < 13) { top = q; best = m; } } if (king && !king.done && !h.first && !h.seen.has('k') && hypot(king.x - h.x, king.y - h.y) < 7) best = king; if (!best || h.left < 1) { h.t = h.T; continue; } h.to = best; h.x0 = h.x; h.y0 = h.y; h.u = 0; h.far = hypot(best.x - h.x, best.y - h.y); }
      h.u += (dt * 17) / max(1.6, h.far); const m = h.to, u = min(1, h.u); h.x = lerp(h.x0, m.x, u); h.y = lerp(h.y0, m.y, u); h.z = 0.8 + sin(u * PI) * (0.6 + h.far * 0.2); h.trail.push(at(h.x, h.y, ground(hypot(h.x, h.y)) + h.z)); if (h.trail.length > 8) h.trail.shift();
      if (u >= 1) { h.left--; h.first = false; h.to = null; h.seen.add(m.boss ? 'k' : m.id); if (m.boss) hitKing(2); else if (mons.includes(m)) serve(m, 2); for (const o of [...mons]) if (o !== m && hypot(o.x - h.x, o.y - h.y) < (LV.splash ?? 1.05)) serve(o, 2); rings.push({ x: h.x, y: h.y, z: ground(hypot(h.x, h.y)) + 0.05, t: 0, T: 0.3, r: (LV.splash ?? 1.05) * 1.3, hex: '#FFB27A' }); ring('pop', 0.6); }
    }
    if (h.k === 'roti') { const u = h.T > 2 ? (h.t % 1.3) / 1.3 : h.t / h.T, r = u < 0.55 ? 13.5 * (1 - (1 - u / 0.55) ** 2) : 13.5 * (1 - ((u - 0.55) / 0.45) ** 2), a = h.a + 0.5 * sin(u * PI2) * 0.5; h.x = cos(a) * r; h.y = sin(a) * r; h.spin += dt * 13; h.ghosts.push([h.x, h.y, h.spin]); if (h.ghosts.length > 7) h.ghosts.shift(); near(0, (m) => hypot(m.x - h.x, m.y - h.y) < h.R + 0.35); if (king && hypot(king.x - h.x, king.y - h.y) < h.R + 1.6 && !h.boss) { h.boss = true; hitKing(0); } }
    if (h.k === 'tea') { h.r = 2.8 + 9.7 * (1 - (1 - min(1, q * 1.5)) ** 2); if (q < 0.72) for (const m of mons) { const r = hypot(m.x, m.y); if (r < h.r + 0.4 && r > h.r - 2.4 && abs(turn(Math.atan2(m.y, m.x) - h.a)) < LV.tea.half + 0.06 && m.wet !== h) { m.wet = h; m.slow = 3; m.back = 0.95; m.white = 0.1; } } if (q < 0.6 && parts.length < 360) for (let j = 0; j < 3; j++) { const a = h.a + (rnd() * 2 - 1) * LV.tea.half; parts.push({ t: 0, T: 0.5, x: cos(a) * h.r, y: sin(a) * h.r, z: ground(h.r) + 0.6, vx: cos(a) * 4, vy: sin(a) * 4, vz: 3 + rnd() * 4, hex: rnd() < 0.5 ? '#FFF3DC' : '#D98B45', r: 0.1 + rnd() * 0.16, k: 'spark' }); }  }
    if (h.k === 'noodle') { const spin = h.a + 7.4 * h.t, R = 8.7 * LV.noodle.far * sin(min(1, q * 1.12) * PI) ** 0.5; h.R = R; h.now = spin; near(1, (m, r) => { if (r > R) return false; const a = Math.atan2(m.y, m.x); for (let j = 0; j < LV.noodle.arms; j++) if (abs(turn(a - (spin + j * PI2 / LV.noodle.arms - 0.07 * r))) < 0.34) return true; return false; }); if (king && !h.boss && q > 0.35 && hypot(king.x, king.y) < 9.5) { h.boss = true; hitKing(2); } }
    if (h.k === 'pot') { if (!h.down && h.t > 0.35) { h.down = true; st.shake = max(st.shake, 0.18); puff(h.x, h.y, 0, 6); rings.push({ x: 0, y: 0, z: 0.05, t: 0, T: 0.9, r: 5.6, hex: '#8DFFC0', wide: 1 }); } if (h.down) { const n = min(1, (h.t - 0.35) / 1.5) * 24, more = n - h.given; h.given = n; st.rep = min(st.full, st.rep + more); st.heal = 0.3; if (floor(h.t * 3) !== floor((h.t - dt) * 3) && h.t < 1.9) { say([-2.6, 2.6, 0, -2.2, 2.2][floor(h.t * 3) % 5], -1.4, 2.4 + (floor(h.t * 3) % 2) * 1.2, '信誉 +5', '#B9FFD2', 19, 0.9); rings.push({ x: 0, y: 0, z: 0.05, t: 0, T: 0.8, r: 5.2, hex: '#6CF0A6' }); } for (let j = 0; j < 2; j++) { const a = rnd() * PI2, rr = 2.6 + rnd() * 2.2; parts.push({ t: 0, T: 0.9, x: cos(a) * rr, y: sin(a) * rr, z: 0.2, vx: 0, vy: 0, vz: 7.5 + rnd() * 3, hex: rnd() < 0.5 ? '#C8FFDB' : '#5FE79B', r: 0.09 + rnd() * 0.12, k: 'spark' }); } } }
  }
  hits = hits.filter((h) => h.t < h.T);
}
const pickOne = (l) => l[floor(rnd() * l.length)];
function burst(x, y, z, hex, n = 10, power = 1, still = false) {
  if (!still) rings.push({ x, y, z: z + 0.03, t: 0, T: 0.42, r: 1.7 * power, hex });
  for (let i = 0; i < n; i++) { const a = rnd() * PI2, v = (1.5 + rnd() * 3.2) * power; parts.push({ t: 0, T: 0.45 + rnd() * 0.3, x, y, z: z + 0.6, vx: cos(a) * v, vy: sin(a) * v, vz: 2.4 + rnd() * 4, hex: rnd() < 0.35 ? '#fff' : hex, r: 0.09 + rnd() * 0.12, k: 'spark' }); }
}
function puff(x, y, z, n = 5) { for (let i = 0; i < n; i++) { const a = rnd() * PI2; parts.push({ t: 0, T: 0.4 + rnd() * 0.25, x: x + cos(a) * 0.3, y: y + sin(a) * 0.3, z: z + 0.4 + rnd() * 0.5, vx: cos(a) * 1.5, vy: sin(a) * 1.5, vz: 1 + rnd(), r: 0.36 + rnd() * 0.3, k: 'puff' }); } }
const coins = (x, y, z, n) => { for (let i = 0; i < n; i++) { const a = rnd() * PI2; parts.push({ t: -i * 0.03, T: 0.95 + rnd() * 0.2, x, y, z: z + 0.8, vx: cos(a) * 1.6, vy: sin(a) * 1.6, vz: 5 + rnd() * 2, r: 0.42, k: 'coin' }); } };
const say = (x, y, z, text, hex = '#fff', px = 17, T = 0.8) => texts.push({ x, y, z, text, hex, px, t: 0, T });
function shout(big, small = '', T = 1.3) { const e = $('shout'); e.innerHTML = big + (small ? `<small>${small}</small>` : ''); st.shout = { t: 0, T }; }
const HELP = { twice: { who: 's3', name: '阿强', skill: '双镬齐开', text: '马上再出一轮', c: '#E07B1A', do: () => {} }, slow: { who: 's1', name: '拉朱', skill: '拉茶拉长', text: '订单走慢', c: '#2E8BE0', do: (m) => { m.slow = 4; } }, stun: { who: 's2', name: '阿莲', skill: '甜笑迷人', text: '全部眩晕', c: '#D9478F', do: (m) => { m.stun = 2.6; } } };
function help(k) { const h = HELP[k], e = $('cut'); ring('help'); e.style.setProperty('--c', h.c); e.innerHTML = `<img src="a/${h.who}.webp" alt=""><div><b>${h.skill}</b><span>${h.name} · ${h.text}</span></div>`; e.className = ''; void e.offsetWidth; e.className = 'on'; if (k === 'twice') for (const i of [0, 1, 2, 0]) send(i, (rnd() - 0.5) * 3); for (const m of mons) if (hypot(m.x, m.y) < 12 && k !== 'slow') h.do(m); if (k === 'slow') for (let j = 0; j < 5; j++) hits.push({ k: 'tea', a: j * PI2 / 5 + 0.3, t: 0, T: 1.25, seed: j, boss: true }); else rings.push({ x: 0, y: 0, z: 0.05, t: 0, T: 0.8, r: 13, hex: h.c, wide: 1 }); }
function boom() { ring('boom'); st.crazy = 7; st.shake = 0.5; shout('爆单！', '200 连击，全店疯狂出餐'); rings.push({ x: 0, y: 0, z: 0.05, t: 0, T: 0.9, r: 12, hex: '#FFC83A', wide: 1 }); for (const m of mons) m.back = 0.7; }

/* ------------------------------------------------------------------------------ the boss */
function bossComes(big) { st.bossBig = big; ring('boss'); const y = 12.6; king = { boss: true, x: 6.5, y, hp: 1, show: 1, step: 0, born: 0, count: -1, ask: 0, wait: 2.4, white: 0, fall: 0, hop: 0, big: 1, need: 99, coming: 0 }; rifts.push({ x: 6.5, y, t: 0, n: 0, dish: 0, wait: 9, big: 2.4 }); st.shake = 0.6; king.tough = big ? 0.42 : 1; shout(big ? '大 boss' : '小 boss', '三层饭盒王', 1.5); }
function hitKing(dish) {
  if (!king || king.done) return; const z = ground(hypot(king.x, king.y)); king.white = 0.1; burst(king.x, king.y - 0.4, z + 1.6, DISH[dish].c, 12, 1.3); 
  if (king.count > 0 && --king.must <= 0) { king.count = -1; king.fall = 3.4; king.wait = 5; king.hp -= 0.2 * king.tough; st.shake = 0.6; ring('break'); shout('打断！', 'boss 倒地，多算一倍', 1.2); burst(king.x, king.y, z + 1, '#FFD23C', 26, 2); return; }
  const by = (king.fall > 0 ? 0.06 : 0.026) * king.tough * (DISH[dish].hit * (LV.hit[dish] ?? 1)) / 24; king.hp -= by; { const n = Math.round(DISH[dish].hit * (king.fall > 0 ? 8 : 4) * (0.9 + rnd() * 0.2)); say(king.x - 1 + (rnd() - 0.5) * 2, king.y, z + 3.2 + rnd(), king.fall > 0 ? `${n}!` : `${n}`, king.fall > 0 ? '#FFD93B' : '#fff', king.fall > 0 ? 30 : 21); }
  if (king.hp <= 0 && !king.done) { king.done = 0.01; st.shake = 0.9; ring('win'); shout('全部签收！', '', 1.6); for (let i = 0; i < 6; i++) burst(king.x + (rnd() - 0.5) * 3, king.y + (rnd() - 0.5) * 2, z + rnd() * 3, MON[i % 4].c, 14, 1.8); coins(king.x, king.y, z + 1, 26); st.money += 880; }
}

/* ----------------------------------------------------------------------- one step in time */
function step(dt) {
  st.t += dt; script(dt); if (st.pick || st.over) return;
  const speed = 1; st.slow -= dt; st.crazy -= dt; st.shake = max(0, st.shake - dt); st.hurt = max(0, st.hurt - dt); st.gold = lerp(st.gold, st.crazy > 0 ? 1 : 0, 1 - 0.02 ** dt);
  const fast = (st.crazy > 0 ? 2.6 : 1) * (st.quick > 0 ? 1.6 : 1) * (st.idle ?? 1); st.quick = max(0, (st.quick ?? 0) - dt);
  dishes.forEach((d, i) => { d.tap = max(0, d.tap - dt); if (d.k === 'pot' && st.rep > st.full - 14) return; d.cook = min(1, d.cook + (dt / d.secs) * (i < 3 ? fast : 1)); if (d.cook >= 1 && (mons.length || king)) { d.cook = 0; send(i, st.crazy > 0 ? (rnd() - 0.5) * 5 : 0); } });
  for (const r of rifts) { r.t += dt; if (r.n > 0 && (r.wait -= dt) <= 0) { r.wait = 0.1; r.n--; come(0, 0, rnd() < 0.7 ? r.dish : floor(rnd() * 4), { x: r.x + (rnd() - 0.5) * 1.3, y: r.y + (rnd() - 0.5) * 1.1 }); mons.at(-1).hop = 0.45; } if (r.n <= 0 && !r.end && r.t > (r.big ? 2.2 : 0.8)) r.end = r.t; }
  rifts = rifts.filter((r) => !r.end || r.t - r.end < 0.5);
  for (const m of mons) {
    m.born += dt; m.white -= dt; m.safe -= dt; if (m.stun > 0) { m.stun -= dt; continue; } m.hop = max(0, m.hop - dt); const r = hypot(m.x, m.y), ux = -m.x / r, uy = -m.y / r; let v = m.v * speed; if (m.back > 0) { m.back -= dt * 2.4; v = -4 * m.back; }
    if (m.slow > 0) { m.slow -= dt; if (v > 0) v *= 0.35; } m.x += ux * v * dt; m.y += uy * v * dt; m.step += dt * (m.hurry ? 11 : 7.5) * speed; m.r = r;
  }
  // they push each other aside: a crowd, not a heap
  const cell = new Map(), key = (x, y) => floor(x / 1.1) * 1000 + floor(y / 1.1); for (const m of mons) { const k = key(m.x, m.y); (cell.get(k) ?? cell.set(k, []).get(k)).push(m); }
  for (const m of mons) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of cell.get(key(m.x + i * 1.1, m.y + j * 1.1)) ?? []) if (o.id > m.id) { const dx = o.x - m.x, dy = o.y - m.y, d = hypot(dx, dy) || 0.01, w = 0.9 * (m.big + o.big) / 2; if (d < w) { const p = (w - d) * 0.22 / d; m.x -= dx * p; m.y -= dy * p; o.x += dx * p; o.y += dy * p; } }
  for (let i = 0; i < 8; i++) { const a = PI / 4 * i, px = cos(a) * 5.95, py = sin(a) * 5.95; for (const m of mons) { const dx = m.x - px, dy = m.y - py, d = hypot(dx, dy); if (d < 1.15) { m.x += dx / d * (1.15 - d); m.y += dy / d * (1.15 - d); } } }
  for (const m of [...mons]) if (hypot(m.x / 1.05, m.y) < DOOR) { mons.splice(mons.indexOf(m), 1); st.rep = max(0, st.rep - (m.big > 1 ? 8 : 4)); st.hurt = 0.35; st.hurt = 0.35; st.shopHit = 0.3; ring('late', 0.7); st.combo = 0; burst(m.x, m.y, 0, '#FF3A3A', 8); say(m.x, m.y, 2, '超时 -3', '#FF8A7A', 18); }
  strike(dt);
  for (const p of parts) { p.t += dt; if (p.t < 0) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= (p.k === 'puff' ? 1 : 13) * dt; const z = ground(hypot(p.x, p.y)); if (p.z < z + 0.1 && p.k !== 'puff') { p.z = z + 0.1; p.vz = abs(p.vz) * 0.4; p.vx *= 0.6; p.vy *= 0.6; } } parts = parts.filter((p) => p.t < p.T);
  for (const l of [texts, rings]) for (const o of l) o.t += dt; texts = texts.filter((o) => o.t < o.T); rings = rings.filter((o) => o.t < o.T);
  if (king) {
    king.born += dt; king.white -= dt; king.fall -= dt; king.show = lerp(king.show, max(0, king.hp), 1 - 0.05 ** dt); const r = hypot(king.x, king.y);
    if (king.done) { king.done += dt; if (king.done > 1.1) king = null; }
    else if (king.fall <= 0 && king.born > 1) { if (king.count > 0) { king.count -= dt; if (king.count <= 0) { st.rep = max(0, st.rep - (st.bossBig ? 30 : 18)); st.hurt = 0.7; st.shake = 0.9; ring('late'); say(0, 0, 3, `信誉 -${st.bossBig ? 30 : 18}`, '#FF8A7A', 28, 1.2); shout('没赶上！', '下次快点点他'); king.wait = 7; } } else { if (r <= 6.9 && (king.bite = (king.bite ?? 5) - dt) <= 0) { king.bite = 5; st.rep = max(0, st.rep - 10); st.hurt = 0.5; st.shake = 0.5; say(0, 0, 3, '信誉 -10', '#FF8A7A', 24); } if (r > 6.9) { king.x -= king.x / r * dt * 1.25; king.y -= king.y / r * dt * 1.25; king.step += dt * 5; } if ((king.wait -= dt) <= 0) { king.count = 2.4; king.of = 2.4; king.must = 3; ring('warn'); } } }
  }
  if (st.shout) { st.shout.t += dt; if (st.shout.t > st.shout.T) st.shout = null; } st.pop = max(0, (st.pop ?? 0) - dt); st.shopHit = max(0, st.shopHit - dt); st.ult = min(1, st.ult + dt / 40); if (st.rep <= 0 && !st.over) finish(false);
}

/* ---------------------------------------------------------------------------- the picture */
const shadow = (x, y, z, r, a = 0.3) => { const p = at(x, y, z); c.fillStyle = `rgba(35,22,70,${a})`; c.beginPath(); c.ellipse(p.x, p.y, r * p.k, r * p.k * 0.62, 0, 0, PI2); c.fill(); };
function monster(m) {
  const R = m.boss ? 1.85 : 0.68 * m.big, def = M.kinds[m.boss ? 'king' : m.kind], name = m.boss ? 'king' : m.hurry ? 'hurry' : m.kind + MON[m.dish].c, sheet = sheets[name];
  let z = ground(hypot(m.x, m.y)); const hop = m.hop > 0 ? sin((1 - m.hop / 0.45) * PI) * 1.3 : 0, grow = m.boss ? clamp(m.born / 0.8) : clamp(m.born / 0.25 + 0.2), p = at(m.x, m.y, z + hop), k = (p.k * R) / def.ppu * grow;
  // which side of it we see: the way it goes, on the picture
  const dx = -m.x, dy = -m.y, a = Math.atan2(dy, abs(dx) + 0.001), view = m.boss ? 0 : a < -0.45 ? 0 : a < 1.12 ? 1 : 2, left = m.boss ? dx < 0 && false : dx < 0;
  shadow(m.x, m.y, z, R * 0.92 * grow, m.boss ? 0.38 : 0.3); c.save(); c.translate(p.x, p.y + 2 * S); if (left) c.scale(-1, 1);
  if (m.boss && m.fall > 0) { c.rotate(-0.42 * min(1, (3.4 - m.fall) * 5, m.fall * 4)); } if (m.boss && m.count > 0) { const q = 1 + 0.05 * sin(st.t * 40); c.scale(1.06 * q, 1.06 / q); } if (m.done) { const q = m.done; c.globalAlpha = clamp((1.1 - q) * 2); c.scale(1 + q * 0.4, 1 + q * 0.4); }
  const f = m.boss && (m.fall > 0 || m.count > 0) ? 0 : floor(m.step) % 4, w = def.w, h = def.h, draw = (s) => c.drawImage(s, f * w, view * h, w, h, -def.cx * k, -def.foot * k, w * k, h * k);
  draw(sheet); if (m.slow > 0) { c.globalAlpha *= 0.42; c.globalCompositeOperation = 'source-over'; draw(tea_[name]); c.globalAlpha = 1; } if (m.white > 0) { c.globalAlpha *= 0.75; draw(white[name]); } c.restore();
  if (m.stun > 0) { const q = at(m.x, m.y, z + 3.1 * R); for (let i = 0; i < 3; i++) { const a = st.t * 6 + i * PI2 / 3 + m.id; star(q.x + cos(a) * 13, q.y + sin(a) * 4, 5, '#FFE46B'); } }
  if (!m.boss && m.hp < m.full && (m.big > 1 || st.t - (m.seen ?? -9) < 1.6)) { const q = at(m.x, m.y, z + 2.9 * R), w = m.big > 1 ? 40 : 25, y = q.y - 5, v = max(0, m.hp / m.full); c.fillStyle = '#23143F'; c.beginPath(); c.roundRect(q.x - w / 2 - 1.5, y - 1.5, w + 3, 8, 4); c.fill(); c.fillStyle = v > 0.5 ? '#6BE36F' : v > 0.25 ? '#FFC83A' : '#FF5340'; c.beginPath(); c.roundRect(q.x - w / 2, y, max(3, w * v), 5, 2.5); c.fill(); }
}
function bubble() {      // point at him, quickly: three dishes in time break it off
  const z = ground(hypot(king.x, king.y)), p = at(king.x, king.y, z + 2.7), part = king.count / king.of, q = 1 + 0.05 * sin(st.t * 20), R = 62;
  c.save(); c.translate(p.x, p.y); c.scale(q, q); c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(40,14,60,.55)'; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.stroke(); c.lineWidth = 6; c.strokeStyle = part < 0.4 ? '#FF3B2E' : '#FFD84A'; c.beginPath(); c.arc(0, 0, R, -PI / 2, -PI / 2 + PI2 * part); c.stroke(); for (let i = 0; i < 4; i++) { c.rotate(PI / 2); c.beginPath(); c.moveTo(R - 9, 0); c.lineTo(R + 11, 0); c.stroke(); } c.restore();
  c.textAlign = 'center'; c.font = `900 24px ${FONT}`; word('点他！', p.x - 104, p.y - 6, '#FFF3B0', '#C8261A', 7); for (let i = 0; i < 3; i++) { c.fillStyle = i < 3 - king.must ? '#6CF0A6' : 'rgba(255,255,255,.45)'; c.strokeStyle = '#3A1D5C'; c.lineWidth = 2.5; c.beginPath(); c.arc(p.x - 124 + i * 20, p.y + 12, 7, 0, PI2); c.fill(); c.stroke(); }
  // where it will strike
  const a = at(0, 0, 0.02), e = 1 - part; c.save(); c.translate(a.x, a.y); c.scale(1, 0.72); c.strokeStyle = `rgba(255,70,50,${0.5 + 0.4 * sin(st.t * 18)})`; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, lerp(9.5, 3.4, e) * a.k, 0, PI2); c.stroke(); c.restore();
}
const FONT = '"PingFang SC","Noto Sans SC","Microsoft YaHei","WenQuanYi Zen Hei",sans-serif', word = (s, x, y, fill, line, w) => { c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = line; c.strokeText(s, x, y); c.fillStyle = fill; c.fillText(s, x, y); };
const glow = (x, y, r, rgbs, a) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgbs},${a})`); q.addColorStop(1, `rgba(${rgbs},0)`); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); };
function draw() {
  c.setTransform(DPR, 0, 0, DPR, 0, 0); c.imageSmoothingQuality = 'high'; const s = st.shake * 9; c.save(); if (s) c.translate(sin(st.t * 71) * s, cos(st.t * 83) * s); c.drawImage(pics.bg, OX, OY, 900 * S, 1950 * S);
  const G = st.gold, mid = at(0, 0, 0); c.fillStyle = `rgba(${38 + 30 * G},16,${86 - 40 * G},${0.17 + 0.2 * G})`; c.fillRect(-20, -20, W + 40, H + 40);
  // the magic circle breathes; it turns to gold when the orders explode
  c.globalCompositeOperation = 'lighter'; const R = M.runes; c.globalAlpha = 0.1 + 0.1 * sin(st.t * 2.4) + 0.45 * G; c.drawImage(runes[G > 0.5 ? 1 : 0], OX + R.x * S, OY + R.y * S, R.w * S, R.h * S); c.globalAlpha = 1;
  if (G > 0.02) { glow(mid.x, mid.y, 250, '255,140,30', 0.13 * G); c.save(); c.translate(mid.x, mid.y); c.scale(1, 0.72); c.rotate(st.t * 0.5); for (let i = 0; i < 12; i++) { c.rotate(PI2 / 12); const q = c.createLinearGradient(0, 0, 0, -330); q.addColorStop(0, `rgba(255,180,60,${0.2 * G})`); q.addColorStop(1, 'rgba(255,170,40,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(-8, 0); c.lineTo(-38, -340); c.lineTo(38, -340); c.lineTo(8, 0); c.fill(); } c.restore(); }
  else glow(mid.x, mid.y + 20, 150, '255,190,110', 0.16 + 0.03 * sin(st.t * 7)); c.globalCompositeOperation = 'source-over';
  for (const r of rifts) hole(r);
  for (const h of hits) if (h.t > 0) { if (h.k === 'tea') tea(h); if (h.k === 'pot') under(h); }
  for (const r of rings) { const q = r.t / r.T, p = at(r.x, r.y, r.z); c.save(); c.translate(p.x, p.y); c.scale(1, 0.72); c.globalAlpha = (1 - q) * 0.9; c.strokeStyle = r.hex; c.lineWidth = (r.wide ? 26 : 7) * (1 - q) + 1; c.beginPath(); c.arc(0, 0, r.r * p.k * (1 - (1 - q) ** 3), 0, PI2); c.stroke(); c.restore(); }
  // everything that stands, from the back to the front
  const list = mons.map((m) => [m.y, () => monster(m)]); if (king) list.push([king.y, () => monster(king)]);
  M.pillars.forEach((p, i) => { const y = sin(PI / 4 * i) * 5.95; list.push([y - 0.5, () => { c.drawImage(pics.pillars, p.sx, 0, p.w, p.h, OX + p.x * S, OY + p.y * S, p.w * S, p.h * S); }]); });
  list.push([-1.2, () => { const p = M.shop, f = floor(st.t * (st.crazy > 0 ? 15 : 7)) % 4, b = st.shopHit > 0 ? sin(st.shopHit * 60) * 3 : 0, q = 1 + (st.crazy > 0 ? 0.018 * sin(st.t * 26) : 0), w = p.w * S, h = p.h * S; if (G > 0.05) roof(p, G); c.save(); c.translate(OX + p.x * S + w / 2 + b, OY + p.y * S + h); c.scale(q, 2 - q); c.drawImage(pics.shop, (f % 2) * p.w, floor(f / 2) * p.h, p.w, p.h, -w / 2, -h, w, h); c.restore(); if (G > 0.05) { c.globalCompositeOperation = 'lighter'; glow(mid.x, OY + (p.y + p.h * 0.6) * S, 80, '255,150,40', 0.13 * G); c.globalCompositeOperation = 'source-over'; } }]);
  for (const h of hits) if (h.t > 0) { if (h.k === 'roti') list.push([h.y - 0.6, () => roti(h)]); if (h.k === 'ball' && h.trail.length) list.push([h.y - 0.7, () => ball(h)]); if (h.k === 'pot') list.push([h.y - 0.9, () => pot(h)]); if (h.k === 'noodle' && h.R) for (let j = 0; j < LV.noodle.arms; j++) { const a = h.now + j * PI2 / LV.noodle.arms; list.push([sin(a - 0.4) > 0 ? 3 : -5.4, () => noodles(h, a)]); } }
  list.sort((a, b) => b[0] - a[0]); for (const [, f] of list) f();
  // the bowls of fire flicker
  c.globalCompositeOperation = 'lighter'; M.pillars.forEach((p, i) => { const x = OX + (p.x + p.w / 2) * S, y = OY + (p.y + 26) * S; glow(x, y, (30 + 5 * sin(st.t * 9 + i * 2)) * (1 + G * 0.6), G > 0.3 ? '255,200,80' : '255,150,60', 0.42 + 0.1 * sin(st.t * 13 + i)); }); c.globalCompositeOperation = 'source-over';
  for (const p of parts) bit(p);
  finger();
  if (king && king.count > 0) bubble();
  if (king && king.fall > 0) { const p = at(king.x, king.y, 5.6); for (let i = 0; i < 4; i++) { const a = st.t * 5 + i * PI / 2; star(p.x + cos(a) * 34, p.y + sin(a) * 10, 8, '#FFE27A'); } }
  for (const t of texts) { const q = t.t / t.T, p = at(t.x, t.y, t.z + q * 1.4); c.globalAlpha = clamp((1 - q) * 2.4); c.font = `900 ${t.px * min(1, 0.6 + q * 4)}px ${FONT}`; c.textAlign = 'center'; word(t.text, p.x, p.y, t.hex, '#3A1D5C', 4.5); c.globalAlpha = 1; }
  c.restore();
  if (st.hurt > 0) { const q = c.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.62); q.addColorStop(0, 'rgba(255,30,30,0)'); q.addColorStop(1, `rgba(255,30,30,${st.hurt * 1.4})`); c.fillStyle = q; c.fillRect(0, 0, W, H); }
  if (G > 0.02) { const q = c.createRadialGradient(W / 2, H * 0.4, H * 0.2, W / 2, H * 0.4, H * 0.62); q.addColorStop(0, 'rgba(255,190,60,0)'); q.addColorStop(1, `rgba(255,120,20,${0.36 * G})`); c.fillStyle = q; c.fillRect(0, 0, W, H); }
}
const runes = ['#7CF3FF', '#FFC83A', '#4DFFA0'].map((hex) => { const k = document.createElement('canvas'); k.width = pics.runes.width; k.height = pics.runes.height; const x = k.getContext('2d'); x.filter = 'blur(3px)'; x.drawImage(pics.runes, 0, 0); x.filter = 'none'; x.drawImage(pics.runes, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = hex; x.fillRect(0, 0, k.width, k.height); return k; });
const cloud = (() => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'), q = x.createRadialGradient(38, 32, 4, 48, 48, 47); q.addColorStop(0, '#FFFFFF'); q.addColorStop(0.62, '#FBF1FF'); q.addColorStop(0.94, '#CDB8EA'); q.addColorStop(1, 'rgba(205,184,234,0)'); x.fillStyle = q; x.beginPath(); x.arc(48, 48, 47, 0, PI2); x.fill(); return k; })();
function star(x, y, r, hex) { c.fillStyle = hex; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.fill(); }
function hole(r) {        // a rift in the ground
  const o = clamp(r.t / 0.3) * (r.end ? 1 - (r.t - r.end) / 0.5 : 1), p = at(r.x, r.y, -UP + 0.03), R = 1.7 * (r.big ?? 1) * p.k * o; if (R <= 0) return; c.save(); c.translate(p.x, p.y); c.scale(1, 0.68); c.rotate(-st.t * 3);
  const q = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.35); q.addColorStop(0, '#1B0B3D'); q.addColorStop(0.5, '#4B1FA8'); q.addColorStop(0.72, '#C07BFF'); q.addColorStop(0.8, 'rgba(210,150,255,.55)'); q.addColorStop(1, 'rgba(170,90,255,0)'); c.fillStyle = q; c.beginPath(); c.arc(0, 0, R * 1.35, 0, PI2); c.fill();
  c.strokeStyle = '#EBD0FF'; c.lineWidth = 2.4; c.globalAlpha = 0.85; for (let i = 0; i < 5; i++) { c.rotate(PI2 / 5); c.beginPath(); for (let j = 0; j <= 10; j++) { const a = j * 0.2, d = R * (0.12 + j * 0.082); c.lineTo(cos(a) * d, sin(a) * d); } c.stroke(); } c.restore();
}
function roof(p, G) {     // golden fire behind the roof
  c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const x = OX + (p.x + p.w * (0.1 + 0.8 * i / 8)) * S, y = OY + (p.y + p.h * 0.26) * S, h = (46 + 20 * sin(st.t * 11 + i * 1.9)) * G; const q = c.createLinearGradient(0, y, 0, y - h); q.addColorStop(0, 'rgba(255,220,110,.95)'); q.addColorStop(0.5, 'rgba(255,130,30,.75)'); q.addColorStop(1, 'rgba(255,60,20,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(x - 13, y); c.quadraticCurveTo(x - 11, y - h * 0.5, x + 5 * sin(st.t * 9 + i), y - h); c.quadraticCurveTo(x + 12, y - h * 0.45, x + 13, y); c.fill(); } c.globalCompositeOperation = 'source-over';
}
/** 煎饼: a pancake as big as three of them, spinning out and back */
function roti(h) {
  const R = h.R * (h.t < 0.12 ? 0.4 + h.t * 5 : 1), z = ground(hypot(h.x, h.y)) + 0.85; shadow(h.x, h.y, z - 0.85, R, 0.34);
  h.ghosts.forEach(([x, y, s], i) => { if (i === h.ghosts.length - 1) return; const p = at(x, y, z), w = R * p.k; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.07 + 0.05 * i; c.translate(p.x, p.y); c.scale(1, 0.72); c.fillStyle = st.crazy > 0 ? '#FF9A1E' : '#FFB52E'; c.beginPath(); c.arc(0, 0, w * (0.6 + i * 0.06), 0, PI2); c.fill(); c.restore(); });
  const p = at(h.x, h.y, z), w = R * p.k * 1.08; c.save(); c.translate(p.x, p.y); c.scale(1, 0.74); c.fillStyle = '#A85A17'; c.beginPath(); c.arc(0, 0.13 * w, w * 0.9, 0, PI2); c.fill(); c.save(); c.rotate(h.spin); c.drawImage(pics.roti, -w, -w, w * 2, w * 2); c.restore();
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = -h.spin * 0.5 + i * PI2 / 3; c.strokeStyle = `rgba(255,236,170,${0.75 - i * 0.12})`; c.lineWidth = 4 - i; c.beginPath(); c.arc(0, 0, w * (1.12 + i * 0.1), a, a + 1.25); c.stroke(); } c.restore();
}
/** A picture that lies on the ground, seen from above: from the middle of the altar towards a. y0: where its middle line is. */
function flat(pic, a, size, y0, alpha) { const m = at(0, 0, 0.1), k = at(cos(a) * 5, sin(a) * 5, 0).k * size; c.save(); c.translate(m.x, m.y); c.scale(1, 0.745); c.rotate(-a); c.globalAlpha = alpha; c.drawImage(pic, 0, (-5 + y0) * k, 10 * k, 10 * k); c.restore(); }
/** 咕噜肉: a glazed ball that jumps from one to the next */
function ball(h) { const g0 = ground(hypot(h.x, h.y)), p = h.trail.at(-1), R = 0.62 * p.k; shadow(h.x, h.y, g0, 0.55, 0.3); c.save(); c.lineCap = 'round'; for (let i = 1; i < h.trail.length; i++) { c.globalAlpha = i / h.trail.length * 0.6; c.strokeStyle = '#FF8A3C'; c.lineWidth = R * 1.7 * i / h.trail.length; c.beginPath(); c.moveTo(h.trail[i - 1].x, h.trail[i - 1].y); c.lineTo(h.trail[i].x, h.trail[i].y); c.stroke(); } c.globalAlpha = 1; const q = c.createRadialGradient(p.x - R * 0.35, p.y - R * 0.45, R * 0.1, p.x, p.y, R); q.addColorStop(0, '#FFC08A'); q.addColorStop(0.35, '#F0562A'); q.addColorStop(0.8, '#B5260F'); q.addColorStop(1, '#7A1408'); c.fillStyle = q; c.beginPath(); c.arc(p.x, p.y, R, 0, PI2); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(p.x - R * 0.34, p.y - R * 0.45, R * 0.26, R * 0.15, -0.6, 0, PI2); c.fill(); c.restore(); }
/** where the finger is */
function finger() { const p = pointed(); if (!p) return; const o = at(p.x, p.y, ground(hypot(p.x, p.y)) + 0.05), age = st.t - p.t, a = clamp((1.6 - age) * 2.5), m = at(0, 0, 0.05); c.save(); c.globalAlpha = 0.55 * a; c.strokeStyle = '#FFF3B0'; c.lineWidth = 4; c.setLineDash([3, 13]); c.lineCap = 'round'; c.lineDashOffset = -st.t * 60; c.beginPath(); c.moveTo(lerp(m.x, o.x, 0.42), lerp(m.y, o.y, 0.42)); c.lineTo(o.x, o.y); c.stroke(); c.setLineDash([]); c.globalAlpha = a; c.translate(o.x, o.y); c.save(); c.scale(1, 0.72); c.lineWidth = 4; c.strokeStyle = '#FFF3B0'; c.beginPath(); c.arc(0, 0, 25 + 4 * sin(st.t * 9), 0, PI2); c.stroke(); const w = clamp(age / 0.35); if (w < 1) { c.globalAlpha = 1 - w; c.beginPath(); c.arc(0, 0, 22 + 40 * w, 0, PI2); c.stroke(); } c.restore();
  if (st.show) { c.globalAlpha = a; c.fillStyle = 'rgba(255,255,255,.55)'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 15, 0, PI2); c.fill(); c.stroke(); } c.restore(); }
/** 拉茶: a wave of tea with its foam in front */
function tea(h) { const q = h.t / h.T, fade = clamp((1 - q) * 3), s = h.r / 8.9; flat(pics.tea, h.a, s, 0, fade); }
/** 炒粿条: noodles whirl round the shop */
function noodles(h, a) { const q = h.t / h.T, fade = clamp((1 - q) * 6) * clamp(q * 12), s = h.R / 8.9; for (let i = 3; i > 0; i--) flat(pics.noodle, a - i * 0.13, s, 2.4, 0.13 * fade * (4 - i) / 2); flat(pics.noodle, a, s, 2.4, fade); }
/** 肉骨茶: the whole pot comes down on the thickest crowd */
function under(h) { const o = at(0, 0, 0.02), fade = h.down ? clamp((h.T - h.t) * 1.6) * clamp((h.t - 0.35) * 4) : 0; shadow(h.x, h.y, 0, h.R * 0.8, 0.34); if (fade <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; glow(o.x, o.y, 190, '70,235,150', 0.34 * fade); c.globalAlpha = 0.7 * fade; c.drawImage(runes[2], OX + M.runes.x * S, OY + M.runes.y * S, M.runes.w * S, M.runes.h * S); c.restore(); }
function pot(h) {
  const z = ground(hypot(h.x, h.y)), u = h.down ? h.t - 0.35 : 0, up = h.down ? abs(sin(min(1, u * 3.2) * PI)) * 0.5 * (u < 0.32 ? 1 : 0) : 15 * (1 - (h.t / 0.35) ** 2), p = at(h.x, h.y, z + up), w = h.R * 1.3 * p.k, sq = h.down && u < 0.12 ? 1 + 0.22 * (1 - u / 0.12) : 1; c.save(); c.translate(p.x, p.y + 0.3 * w); c.globalAlpha = clamp((h.T - h.t) * 5); c.scale(sq, 2 - sq); if (!h.down) { c.globalAlpha = 0.4; c.fillStyle = '#FFF2C8'; for (const s of [-0.55, -0.2, 0.22, 0.56]) c.fillRect(s * w, -w * 1.9, 3.5, w * 1.05); c.globalAlpha = 1; } c.drawImage(pics.pot, -w, -w * 1.62, w * 2, w * 2); c.restore();
}
function bit(p) {
  if (p.t < 0) return; const q = p.t / p.T, o = at(p.x, p.y, p.z), r = p.r * o.k;
  if (p.k === 'spark') { c.globalAlpha = 1 - q * q; c.fillStyle = p.hex; c.beginPath(); c.arc(o.x, o.y, r * (1 - q * 0.6), 0, PI2); c.fill(); }
  else if (p.k === 'puff') { c.globalAlpha = (1 - q) ** 0.7; const w = r * (0.75 + q * 0.75); c.drawImage(cloud, o.x - w, o.y - w, w * 2, w * 2); }
  else { const u = clamp((q - 0.55) / 0.45) ** 2, x = lerp(o.x, W - 92, u), y = lerp(o.y, 62, u), w = 20 * (0.35 + 0.65 * abs(cos(p.t * 13 + p.vx))); c.drawImage(pics.coin, x - w / 2, y - 10, w, 20); if (q > 0.97) $('g').querySelector('.purse').classList.add('hit'); }
  c.globalAlpha = 1;
}

/* ------------------------------------------------------------------ the buttons and the bars */
$('dishes').innerHTML = DISH.map((d) => `<div class="dish${d.role ? ' aid' : ''}" style="--c:${d.c}"><div class="p"></div><img src="a/${d.pic}.webp" alt="">${d.role ? `<b>${d.role}</b>` : ''}${d.who ? `<u><img src="a/${d.who}.webp" alt=""></u>` : ''}<span>${d.name}</span></div>`).join('');
const btns = [...document.querySelectorAll('.dish')];
$('crew').innerHTML = ['s1', 's2', 's3'].map((s) => `<div class="who"><img src="a/${s}.webp" alt=""></div>`).join('');
// a finger on the ground says where the food goes
const spot = (e) => { const b = canvas.getBoundingClientRect(), X = e.clientX - b.left, Y = e.clientY - b.top; let y = 0, x = 0; for (let i = 0; i < 24; i++) { const p = at(x, y, -0.5), q = at(x + 0.1, y, -0.5), s = at(x, y + 0.1, -0.5); x += (X - p.x) / ((q.x - p.x) * 10); y += (Y - p.y) / ((s.y - p.y) * 10); } st.aim = { x, y, t: st.t }; };
let down = false; canvas.addEventListener('pointerdown', (e) => { down = true; spot(e); }); addEventListener('pointermove', (e) => { if (down) spot(e); }); addEventListener('pointerup', () => { down = false; });
let purse = 0;
function hud(dt) {
  $('rep').style.width = `${st.rep / st.full * 100}%`; $('repn').textContent = Math.round(st.rep); purse += (st.money - purse) * min(1, dt * 9); $('money').textContent = Math.round(purse); if (floor(st.t * 60) % 12 === 0) document.querySelector('.purse').classList.remove('hit');
  $('wave').textContent = `第 ${st.wave} 轮`; $('wt').style.width = `${(st.t % 20) / 20 * 100}%`;
  const k = $('combo'); k.className = (st.combo >= 3 ? 'on' : '') + (st.crazy > 0 ? ' hot' : ''); k.firstElementChild.textContent = st.combo; k.style.transform = `scale(${1 + (st.pop ?? 0) * 1.3}) rotate(-4deg)`; k.lastElementChild.style.setProperty('--p', `${st.crazy > 0 ? st.crazy / 7 * 100 : (st.combo % 200) / 2}%`);
  dishes.forEach((d, i) => { const b = btns[i]; b.className = `dish${d.role ? ' aid' : ''}${d.tap > 0 ? ' tap' : ''}`; if (i < 3 && b.dataset.n !== `${own[i]}`) { b.dataset.n = own[i]; b.querySelector('span').innerHTML = `${AT.filter((x) => own[i] >= x).length ? EVO[i][AT.filter((x) => own[i] >= x).length - 1][0] : d.name}`; b.style.setProperty('--lv', own[i]); b.classList.add('lv'); let s = b.querySelector('em'); if (!s) { s = document.createElement('em'); b.append(s); } s.textContent = own[i] ? `${own[i]} 级` : ''; } b.firstElementChild.style.setProperty('--k', `${d.cook * 100}%`); }); $('dishes').className = st.quick > 0 ? 'quick' : '';
  const s = $('shout'); if (st.shout) { const { t, T } = st.shout, a = clamp(t / 0.16), z = clamp((T - t) / 0.25); s.style.opacity = min(a, z); s.style.transform = `scale(${lerp(2.1, 1, 1 - (1 - a) ** 3)}) rotate(-5deg)`; } else s.style.opacity = 0;
  const b = $('boss'); document.body.classList.toggle('king', !!king && !king.done && king.born > 0.8); b.style.opacity = king && king.born > 0.8 && !king.done ? 1 : 0; if (king) { $('bossh').style.width = `${max(0, king.hp) * 100}%`; $('bossd').style.width = `${king.show * 100}%`; $('bosst').textContent = `${Math.ceil(max(0, king.hp) * 100)}%`; }
  [...document.querySelectorAll('.who')].forEach((w, i) => { const q = 1 - (skill[i].t / skill[i].every); w.style.setProperty('--r', `${clamp(q) * 100}%`); w.classList.toggle('go', skill[i].t > skill[i].every - 1.2); });
  $('ult').classList.toggle('ready', st.ult >= 1); $('ult').querySelector('svg').style.setProperty('--o', 289 * (1 - st.ult));
}
const big = (v) => `${Math.round(v * 100)}%`, pct = (v) => `${Math.round(v)}`, sec = (v) => `${v.toFixed(2)} 秒`, D = (i) => dishes[i], hit = (i) => DISH[i].hit * (LV.hit[i] ?? 1), harder = (i, by) => { LV.hit[i] = (LV.hit[i] ?? 1) * by; }, quicker = (i, by) => { D(i).secs *= by; };
// one card is one small step: one more, or a tenth more
const POOL = [
  { id: 'r3', c: '#E8960F', kind: '数量', rank: '史诗', lv: 3, dish: 'd0', top: 'roti', name: '飞饼变多', get: () => [`${LV.roti.n} 张`, `${LV.roti.n + 1} 张`], do: () => { LV.roti.n++; }, most: 3 },
  { id: 'rR', c: '#E8960F', kind: '范围', rank: '稀有', lv: 2, dish: 'd0', name: '飞饼变大', get: () => [big(LV.roti.R / 1.0), big(LV.roti.R * 1.12)], do: () => { LV.roti.R *= 1.12; }, most: 5 },
  { id: 'rh', c: '#E8960F', kind: '攻击', rank: '普通', lv: 1, dish: 'd0', name: '煎得更香', get: () => [pct(hit(0)), pct(hit(0) * 1.1)], do: () => harder(0, 1.1), most: 5 },
  { id: 'n1', c: '#D93A22', kind: '数量', rank: '史诗', lv: 3, dish: 'd2', name: '面条变多', get: () => [`${LV.noodle.arms} 条`, `${LV.noodle.arms + 1} 条`], do: () => { LV.noodle.arms++; }, most: 3 },
  { id: 'nR', c: '#D93A22', kind: '范围', rank: '稀有', lv: 2, dish: 'd2', name: '面条变长', get: () => [big(LV.noodle.far / 0.7), big(LV.noodle.far * 1.1 / 0.7)], do: () => { LV.noodle.far *= 1.1; }, most: 4 },
  { id: 'nh', c: '#D93A22', kind: '攻击', rank: '普通', lv: 1, dish: 'd2', name: '镬气十足', get: () => [pct(hit(1)), pct(hit(1) * 1.1)], do: () => harder(1, 1.1), most: 5 },
  { id: 'b1', c: '#E2622B', kind: '数量', rank: '史诗', lv: 3, dish: 'd4', name: '肉丸变多', get: () => [`${LV.ball} 粒`, `${LV.ball + 1} 粒`], do: () => { LV.ball++; }, most: 3 },
  { id: 'bR', c: '#E2622B', kind: '弹跳', rank: '稀有', lv: 2, dish: 'd4', name: '肉丸弹更远', get: () => [`${LV.hops} 下`, `${LV.hops + 1} 下`], do: () => { LV.hops++; }, most: 4 },
  { id: 'bh', c: '#E2622B', kind: '攻击', rank: '普通', lv: 1, dish: 'd4', name: '肉丸加料', get: () => [pct(hit(2)), pct(hit(2) * 1.1)], do: () => harder(2, 1.1), most: 5 },
  { id: 'all', c: '#2B7FD8', kind: '速度', rank: '普通', lv: 1, dish: 'd1', name: '全店手快', get: () => [sec(D(0).secs), sec(D(0).secs * 0.94)], do: () => { for (const i of [0, 1, 2]) quicker(i, 0.94); }, most: 4 },
  { id: 'soup', c: '#159A5C', kind: '信誉', rank: '普通', lv: 1, dish: 'd3', name: '浓汤加料', get: () => [sec(D(4).secs), sec(D(4).secs * 0.9)], do: () => quicker(4, 0.9), most: 1 },
];
// cards of one dish add up: with three, five and seven of them it becomes something else
const got = {}, own = [0, 0, 0], AT = [3, 5, 7], EVO = [
  [['双面煎', () => harder(0, 1.35)], ['千层飞饼', () => { LV.roti.n++; LV.roti.long = 1; }], ['满天飞饼', () => { LV.roti.n += 2; harder(0, 1.3); }]],
  [['猛火炒', () => harder(1, 1.5)], ['龙卷面', () => { LV.noodle.long = 1; harder(1, 1.25); }], ['火龙面', () => { LV.noodle.arms++; harder(1, 1.4); }]],
  [['爆汁肉丸', () => { LV.splash = 1.9; harder(2, 1.15); }], ['连环肉丸', () => { LV.ball++; LV.hops += 2; }], ['肉丸雨', () => { LV.ball += 2; harder(2, 1.3); }]],
]; let CARDS = [];
const mainOf = (k) => ['d0', 'd2', 'd4'].indexOf(k.dish);
/** Three cards of three different dishes; the dish most was put into is always among them. */
function deal() { const out = []; let all = POOL.filter((k) => (got[k.id] ?? 0) < k.most); const best = own.indexOf(max(...own)); while (out.length < 3 && all.length) { const from = !out.length && own[best] > 0 && all.some((k) => mainOf(k) === best) ? all.filter((k) => mainOf(k) === best) : all, w = from.map((k) => [0, 6, 3.4, 1.8][k.lv]); let x = rnd() * w.reduce((s, v) => s + v, 0), i = 0; while ((x -= w[i]) > 0 && i < from.length - 1) i++; const k = from[i], [was, to] = k.get(); out.push({ ...k, from: was, to }); all = all.filter((o) => o.dish !== k.dish); } for (let i = out.length - 1; i > 0; i--) { const j = floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; }
const pips = (k) => { const i = mainOf(k); if (i < 0) return ''; const n = own[i], next = AT.findIndex((x) => x === n + 1); return `<u class="pips">${[1, 2, 3, 4, 5, 6, 7].map((x) => `<i class="${x <= n ? 'on' : x === n + 1 ? 'now' : ''}${AT.includes(x) ? ' star' : ''}"></i>`).join('')}</u>${next >= 0 ? `<q>进化「${EVO[i][next][0]}」</q>` : ''}`; };
const need = () => (st.level >= 10 ? 1e9 : 12 + st.level * 15);
function pick() { CARDS = deal(); ring('cards'); st.pick = true; st.picked = 0; $('pick').innerHTML = `<h2>升到 ${st.level} 级</h2><div class="hand">${CARDS.map((k, i) => `<button class="card r${k.lv}${AT.includes(own[mainOf(k)] + 1) ? ' evo' : ''}" style="--c:${k.c};--i:${i}"><s>${k.rank}</s><div class="art"><img src="a/${k.top ?? k.dish}.webp" alt="">${k.top ? '<img class="b" src="a/roti.webp" alt="">' : ''}</div>${k.who ? `<img class="cook" src="a/${k.who}.webp" alt="">` : ''}<i class="${k.who ? 'k' : ''}">${k.kind}</i><h3>${k.name}</h3><p>${k.from}</p><p class="to">${k.to}</p>${pips(k)}</button>`).join('')}</div>`; $('pick').className = 'on'; for (const [i, b] of [...document.querySelectorAll('.card')].entries()) b.addEventListener('click', () => take(i)); }
function take(i) { if (st.picked) return; ring('take'); st.picked = st.t; document.querySelectorAll('.card').forEach((b, k) => b.classList.add(k === i ? 'chosen' : 'gone')); st.choice = i; }
function chosen(which) { $('pick').className = ''; st.pick = false; const k = CARDS[which]; got[k.id] = (got[k.id] ?? 0) + 1; k.do(); const i = mainOf(k); shout(k.name); if (i >= 0) { const e = AT.indexOf(++own[i]); if (e >= 0) { EVO[i][e][1](); shout(EVO[i][e][0], '进化！', 1.6); ring('break'); rings.push({ x: 0, y: 0, z: 0.05, t: 0, T: 0.9, r: 10, hex: DISH[i].c, wide: 1 }); } } st.aim = null; }

/* ---------------------------------------------------------- what happens when, and pretended hands */
const auto = Q.get('auto') === '1'; const tough = () => 1 + st.t / 68; let next = 0, more = 0, hands = 0; const done = new Set(), once = (at_, f) => { if (st.t >= at_ && !done.has(at_)) { done.add(at_); f(); } };
const skill = [{ k: 'slow', every: 22, t: 12 }, { k: 'stun', every: 26, t: 20 }, { k: 'twice', every: 18, t: 7 }], WAVES = 6, LONG = 20;
function script(dt) {
  if (st.over) return;
  if (st.pick) { if (auto && !st.picked && st.t > st.pickAt + 0.3) { const how = Q.get('how') ?? 'one', want = Number(Q.get('dish') ?? 0), v = CARDS.map((k) => { const i = mainOf(k); return how === 'one' ? (i === want ? 9 : i < 0 ? 2 : 1) + k.lv * 0.1 : i < 0 ? 1.5 - (got[k.id] ?? 0) : 2 - own[i]; }); take(v.indexOf(max(...v))); } if (st.picked && st.t > st.picked + 0.45) chosen(st.choice); return; }
  const t = st.t, w = min(WAVES, 1 + floor(t / LONG)), left = t < WAVES * LONG, end = (t % LONG) / LONG; if (w !== st.wave && left) { st.wave = w; shout(`第 ${w} 轮`, w === WAVES ? '最后一轮' : '', 1.1); }
  if (left) { more += dt * (4.4 + w * 1.45) * (0.65 + end * 0.7) * (king ? 0.55 : 1); while (more > 1) { more--; if (mons.length > 170) break; const a = anywhere(); come(a, edge(a), floor(rnd() * 4), { hurry: w > 1 && rnd() < 0.09, big: w > 1 && rnd() < 0.03 + w * 0.008 ? 1.5 : 1 }); }
    if ((next -= dt) <= 0 && t > 5) { next = max(1.1, 3.3 - w * 0.33) * (king ? 2 : 1); const a = anywhere(), r = 8.6 + rnd() * 2.6, p = at(cos(a) * r, sin(a) * r, -UP); if (p.x > 24 && p.x < W - 24 && p.y > 96 && p.y < H - 190 && mons.length < 170) rift(a, r, 3 + w, floor(rnd() * 4)); } }
  once(LONG * 2.6, () => bossComes(false)); once(LONG * 5.35, () => bossComes(true));
  if (!left && !king && !mons.length && !rifts.length) return finish(true);
  if (t > 8) skill.forEach((s) => { if ((s.t -= dt) <= 0) { if (mons.length < 8) { s.t = 1; return; } s.t = s.every; help(s.k); } });
  if ((st.exp ?? 0) >= need() && !king?.done) { st.exp -= need(); st.level++; st.pickAt = t; pick(); return; }
  if (down && st.aim) st.aim.t = t; if (!auto || (hands -= dt) > 0) return; hands = 0.6; if (st.ult >= 1 && mons.length > 60) ult();
  if (king && !king.done && (king.count > 0 || king.fall > 0)) { st.aim = { x: king.x, y: king.y, t }; return; } const [a] = thick(0.35); let n = 0, x = 0, y = 0; for (const m of mons) if (hypot(m.x, m.y) < 9 && abs(turn(Math.atan2(m.y, m.x) - a)) < 0.35) { n++; x += m.x; y += m.y; } if (n) st.aim = { x: x / n, y: y / n, t };
}
/** 扇风起火: the owner fans the fire, everything is cooked twice as fast */
function ult() { if (st.ult < 1 || st.pick || st.over) return; st.ult = 0; st.crazy = 7; st.shake = 0.5; ring('boom'); shout('扇风起火！', '7 秒疯狂出餐'); rings.push({ x: 0, y: 0, z: 0.05, t: 0, T: 0.9, r: 12, hex: '#FFC83A', wide: 1 }); for (const m of mons) m.back = 0.8; }
$('ult').addEventListener('pointerdown', ult);
function finish(won) { if (st.over) return; st.over = true; const p = st.rep / st.full, stars = won ? (p >= 1 ? 3 : p >= 0.5 ? 2 : 1) : 0; ring(won ? 'win' : 'late'); $('pick').innerHTML = `<h2>${won ? '守住了！' : '信誉没了'}</h2><div class="stars">${[1, 2, 3].map((i) => `<em class="${i <= stars ? 'on' : ''}">★</em>`).join('')}</div><dl><div><dt>送到</dt><dd>${st.sent ?? 0} 单</dd></div><div><dt>最高连击</dt><dd>${st.best}</dd></div><div><dt>收入</dt><dd>${st.money}</dd></div><div><dt>等级</dt><dd>${st.level}</dd></div></dl><button class="again">再来一局</button>`; setTimeout(() => { $('pick').className = 'on'; $('pick').querySelector('.again').addEventListener('click', () => location.reload()); }, won ? 1100 : 500); }
let still = false; document.querySelector('.pause').addEventListener('click', (e) => { still = !still; e.currentTarget.classList.toggle('go', still); });
const tick = (dt, paint = true) => { if (!still) step(dt); if (paint) { draw(); hud(dt); } };
window.demo = { heard, st, got, own, LV, dishes, tick, get mons() { return mons; }, get king() { return king; }, skip(to) { while (st.t < to) tick(1 / 30, false); draw(); hud(1); }, ms(n = 60) { const a = performance.now(); for (let i = 0; i < n; i++) draw(); return (performance.now() - a) / n; } };
if (Q.get('still') === null) { let last = performance.now(), slow = 0, frames = 0; const run = (now) => { const gone = now - last; tick(min(0.05, gone / 1000)); last = now; if (gone < 400 && ++frames > 40) { slow = lerp(slow, gone, 0.03); if (slow > 27 && DPR > 1) { DPR = max(1, DPR - 0.35); canvas.width = W * DPR; canvas.height = H * DPR; frames = 0; slow = 0; } } play(); requestAnimationFrame(run); }; requestAnimationFrame(run); }
/* sound: the game's own music and effects, from the first touch on */
const CUT = { toss: [4.4635, 0.642], pour: [3.6137, 0.73], plop: [3.1759, 0.318], tap: [0.5408, 0.356], coin: [12.0961, 0.812], fever: [22.7198, 1.7], win: [18.2532, 2.427], levelup: [16.0149, 2.118], buy: [13.0279, 0.951], angry: [11.2451, 0.731], error: [1.7371, 0.749], reject: [1.0171, 0.6], happy: [10.4874, 0.638], add: [2.6059, 0.45], lid: [5.2251, 0.249], perfect: [6.8298, 1.4] };
const USE = { roti: ['toss', 0.35], noodle: ['pour', 0.4], ball: ['plop', 0.4], pop: ['tap', 0.14], done: ['coin', 0.13], boom: ['fever', 0.9], win: ['win', 0.9], cards: ['levelup', 0.7], take: ['buy', 0.8], boss: ['angry', 0.9], warn: ['error', 0.7], late: ['reject', 0.4], help: ['happy', 0.8], cheer: ['add', 0.6], pot: ['lid', 0.8], break: ['perfect', 0.9] };
let ears = null, bank = null, knock = 0; const lastAt = {};
async function wake() { if (ears) { ears.resume(); return; } ears = new AudioContext(); const get = async (f) => ears.decodeAudioData(await (await fetch(f)).arrayBuffer()); try { bank = await get('a/effects.mp3'); const x = bank.getChannelData(0); let i = 0; while (i < 13230 && abs(x[i]) < 0.05) i++; knock = i / bank.sampleRate - 0.1; if (i >= 13230) knock = 0; const m = ears.createBufferSource(), v = ears.createGain(); m.buffer = await get('a/music.mp3'); m.loop = true; v.gain.value = 0.3; m.connect(v).connect(ears.destination); m.start(); } catch { /* it plays without */ } }
addEventListener('pointerdown', wake); document.addEventListener('visibilitychange', () => { if (document.hidden) { still = true; document.querySelector('.pause').classList.add('go'); ears?.suspend(); } else ears?.resume(); });
function play() { while (heard.length) { const [n] = heard.shift(), u = USE[n]; if (!u || !bank || !ears) continue; const now = ears.currentTime; if (now - (lastAt[n] ?? -9) < (n === 'done' ? 0.17 : 0.1)) continue; lastAt[n] = now; const s = ears.createBufferSource(), v = ears.createGain(); s.buffer = bank; v.gain.value = u[1]; s.connect(v).connect(ears.destination); s.start(0, CUT[u[0]][0] + knock, CUT[u[0]][1]); } }
$('start').addEventListener('click', () => { $('start').remove(); still = false; }); if (!auto) still = true; else $('start').remove();
document.body.dataset.ready = '1';
