// One run of 外卖守店, without a screen: createGuard() is a state and step(dt), like the kitchen (sim.js). Orders walk to the
// shop from everywhere; the dishes cook and fly out by themselves, to where the finger points (`aim`) or else to where the
// crowd is thickest; the staff who came along do what they can by themselves; with every level the player takes one card of
// three. Every number is in guard-data.js. ui/guardview.js draws `state`, tools/guardbot.cjs plays it with pretended hands.
import {
  GUARD, BASE, FLOW, FOOD, EVOLVES, evolvedName, GRADED, KINDS, BODIES, PACE, HARDER, TRAITS, EVENTS, BOSS, SKILLS, REST, OWN, FUSIONS, ULTS, ULT, STEPS, SHOP, ODDS, LEARN,
  FIRM, roundsAt, levelsAt, traitAt, sharesAt, bossesAt, elitesAt, eliteKinds, teamPowers, stageAt, attacks,
} from './guard-data.js';

const { PI, sin, cos, min, max, abs, floor, hypot, atan2, round } = Math, PI2 = PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
export const turn = (a) => { let x = a; while (x > PI) x -= PI2; while (x < -PI) x += PI2; return x; };
/** Always the same numbers for the same seed. */
export function dice(seed) {
  let at = seed >>> 0;
  return () => { at = (at + 0x6d2b79f5) >>> 0; let x = Math.imul(at ^ (at >>> 15), 1 | at); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

/* -------------------------------------------------------------- the ground */

// The altar is a picture of 900 x 1950 points seen from above at 48 degrees; one unit is about the width of an order.
const EL = (48 * PI) / 180, F = 54 / 36.8, CY = -4.2 - 54 * cos(EL), CZ = 54 * sin(EL);
export const UP = 0.75, DOOR = 3.3, POST = 5.95;       // how high the altar is; the way to the door; how far out its pillars stand
/** Where a point of the ground is on a screen of this size: at(x, y, z) gives { x, y, k: points for one unit }. */
export function camera(w, h) {
  const s = max(w / 900, h / 1950), ox = (w - 900 * s) / 2, oy = -(1950 * s - h) * 0.2;
  const at = (x, y, z = 0) => { const a = y - CY, b = z - CZ, d = a * cos(EL) - b * sin(EL), u = a * sin(EL) + b * cos(EL), k = (F * 1950 * s) / d; return { x: ox + 450 * s + x * k, y: oy + 975 * s - u * k, k }; };
  return { w, h, s, ox, oy, at };
}
export const ground = (r) => (r > 7.7 ? -UP : r > 7.05 ? -0.53 : r > 6.5 ? -0.28 : 0);
/** How far away somebody has to be who is not to be seen yet, for 64 directions. */
const edges = ({ w, h, at }) => Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * PI2; for (let r = 9; r < 30; r += 0.5) { const p = at(cos(a) * r, sin(a) * r, -UP); if (p.x < -26 || p.x > w + 26 || p.y < 40 || p.y > h - 60) return r; } return 26; });

/* ------------------------------------------------------------------- a run */

/**
 * @param {object} how
 *  stage; menu: [{ id, price, grade: 0 to 2, how good its ingredients are }]; team: { sums, good } and rep of guard.js teamOf;
 *  skills: [{ id, grade, more: what his stars add, a share }], at most three; hero: whose 大招; seed; screen: [w, h], orders come from outside of it;
 *  tough, crowd, usual: instead of what STAGES says (tools)
 */
export function createGuard({ stage, menu, team, rep, skills = [], hero = null, seed = 1, screen = [412, 725], tough = stageAt(stage).tough ?? 1, crowd = stageAt(stage).crowd ?? 1, usual = stageAt(stage).rep ?? rep }) {
  const roll = dice(seed * 7919 + stage), cam = camera(...screen), edge = edges(cam), own = teamPowers(team.sums), trait = TRAITS[traitAt(stage)], shares = Object.entries(sharesAt(stage));
  const waves = roundsAt(stage), top = levelsAt(stage), pickOne = (list) => list[floor(roll() * list.length)];
  const graded = (key, grade = 0) => lerp(GRADED[key][floor(grade)], GRADED[key][min(2, floor(grade) + 1)], grade % 1);
  /** 手艺: every dish gets better at what it is for. */
  const skilled = (role, d) => { const by = own.craft; if (role === 'crit') d.crit += by * 0.5; else if (role === 'burn') d.burn *= 1 + by; else if (role === 'many' || role === 'holds') d.R *= 1 + by * 0.4; else d.hit *= 1 + by; };
  const dishes = menu.map(({ id, price, grade }, i) => {
    const food = FOOD[id], base = { hit: (food.hit ?? 0) * graded('hit', grade), R: (food.R ?? 1) * graded('R', grade), every: food.every / own.fast / (1 + (team.good?.[food.type] ?? 0)), burn: (food.burn ?? 0) * graded('hit', grade), crit: food.crit ?? 0 };
    skilled(food.role, base);
    return { ...food, id, price: price ?? food.price, ...base, base, hurt: food.hurt ?? 1, most: food.most ?? 0, long: food.long ?? 0, hops: food.hops ?? 0, slows: food.slows ?? 0, again: 0, through: 0, stuns: food.stuns ?? 0, blinds: food.blinds ?? 0, lifts: food.lifts ?? 0, turn: 0, cards: 0, had: {}, evolved: 0, cook: [0.85, 0.3, 0.6, 0.4, 0.1][i] ?? 0.5, tap: 0, off: 0, dealt: 0, sent: 0 };
  });
  const main = dishes.filter(({ id }) => attacks(id)), HAND = { id: null, price: 6, hit: 90, crit: 0, hurt: 1, burn: 0, long: 0, R: 1, dealt: 0, sent: 0 };      // HAND: what staff, riders and the 头家 do themselves
  const crew = skills.map(({ id, grade, more = 0 }, i) => { const { every, by, many } = SKILLS[id]; return { id, grade, every, by: by[grade] * (1 + more), many: many?.[grade] ?? 0, had: 0, t: 7 + i * 5 }; });
  const state = {
    stage, t: 0, wave: 0, waves, batch: { n: 1, left: 0, t: 0, pour: 1, holes: 0 }, trait, level: 1, exp: 0, rep, full: rep, combo: 0, best: 0, sent: 0, late: 0, bosses: 0, crazy: 0, quick: 0, rich: 0, more: 0, still: 0, safe: 0, lives: 0,
    shop: { hit: 1, every: 1 }, had: {}, fused: null, ult: hero ? { ...ULTS[hero], left: ULT.first, every: ULT.every, used: 0 } : null, aim: null, pick: null, over: null, event: null, shake: 0,
    done: 0, extra: 0, dishes, crew, mons: [], kings: [], hits: [], rifts: [],
  };
  const { mons, kings } = state, sold = { counter: 0, orders: 0, tips: 0 };
  let events = [], ids = 0, throws = 0, more = 0, next = 0, rest = 0.8;
  const say = (type, data) => { events.push(data ? { type, ...data } : { type }); };

  /* ------------------------------------------------- how many come, and when */
  const far = (w) => max(0, w - 1) / (waves - 1), comers = bossesAt(stage), bossIn = (w) => comers.some(({ at }) => at === w);
  // how many ordinary ones come in a round: the élites take the place of as many as they count for
  const share = (w) => FLOW.first + (FLOW.last[waves] - FLOW.first) * far(w) ** FLOW.bend;
  const size = (w) => { const n = share(w), big = elites.reduce((sum, one) => sum + (one.at === w ? KINDS[one.kind].exp : 0), 0); return max(6, round(crowd * trait.many * max(n * 0.5, n - big))); };
  // levels: evenly over the rounds, and each costs what the orders of its stretch bring; `each` is what an ordinary order counts for, so that the many of one stage and the few of another come to the same
  const each = 1 / (crowd * trait.many * shares.reduce((sum, [kind, part]) => sum + part * (KINDS[kind].exp - 1), 1)), upTo = (rounds) => { let sum = 0; for (let w = 1; w <= waves; w++) sum += share(w) * min(1, max(0, rounds - w + 1)); return sum; };
  const steps = Array.from({ length: top - 1 }, (_, i) => { const at = (k) => (k < 0 ? 0 : upTo(LEARN.from + ((waves - 1 + LEARN.last - LEARN.from) * k) / (top - 2))); return at(i) - at(i - 1); }), need = () => steps[state.level - 1] ?? Infinity;
  // what else happens, and in which round: events never with a boss and never two rounds running
  const choice = Object.keys(EVENTS).filter((id) => stage >= EVENTS[id].from), plan = [], elites = [];
  for (let tries = 0; plan.length < (stage < 4 ? 1 : waves < 12 ? 2 : 3) && tries < 60; tries++) { const at = 2 + floor(roll() * (waves - 1)), id = pickOne(choice); if (!bossIn(at) && !plan.some((one) => one.id === id || abs(one.at - at) < 2)) plan.push({ id, at }); }
  for (let i = 0; i < elitesAt(stage); i++) elites.push({ at: 2 + floor(((i + roll()) / elitesAt(stage)) * (waves - 1)), kind: pickOne(eliteKinds(stage)) });

  /* ----------------------------------------------------------------- orders */
  const isOut = (m) => m.gone || (m.boss && (m.done || m.born < 0.9));
  function come(kind, { x = null, y = null, a = roll() * PI2, body = floor(roll() * 4), hop = 0 } = {}) {
    const K = KINDS[kind], r = edge[floor((((a % PI2) + PI2) % PI2) / PI2 * 64) % 64], life = BODIES[body].life * K.life * trait.life * tough * (1 + HARDER * far(state.wave));
    const m = { id: ++ids, kind, body, x: x ?? cos(a) * r, y: y ?? sin(a) * r, v: PACE * K.pace * trait.pace * (0.9 + roll() * 0.25), big: K.size, hp: life, full: life, born: 0, hop, step: roll() * 4, white: 0, back: 0, slow: 0, chill: 1, stun: 0, rest: 0, blind: 0, sees: 0, fire: null, smoke: null, r: 20, seen: -9, orbit: K.harmless ? (roll() < 0.5 ? 1 : -1) : 0 };
    mons.push(m);
    return m;
  }
  const kindNow = () => { let x = roll(); for (const [kind, share] of shares) if ((x -= share) < 0) return kind; return 'plain'; };
  const rift = (n, body = floor(roll() * 4), lead = 0.35) => {
    for (let i = 0; i < 12; i++) { const a = roll() * PI2, r = 8.6 + roll() * 2.6, p = cam.at(cos(a) * r, sin(a) * r, -UP); if (p.x > 24 && p.x < cam.w - 24 && p.y > 96 && p.y < cam.h - 190) { state.rifts.push({ x: cos(a) * r, y: sin(a) * r, t: 0, n, body, wait: lead }); return; } }
  };

  /* ---------------------------------------------------------- what a hit does */
  const power = () => own.hit * state.shop.hit * (state.more > 0 ? ULTS.mei.by : 1) * (state.sure > 0 ? 1.5 : 1) * (eventIs('live') ? 1.3 : 1);
  const wide = () => (state.more > 0 ? 1.2 : 1);
  /** One touch of a dish. k: what part of its attack; id: which throw it belongs to. */
  function touch(m, d, k = 1, id = 0) {
    if (marked()?.has(m)) k *= GUARD.aimed;
    // the same order again hurts more each time (连炒), one still whole as well (重拳), and big ones (专砸大只)
    const again = d.chase ? 1 + d.chase * min(6, m.chased ?? 0) : 1, big = d.big && (m.boss || KINDS[m.kind].elite) ? 1 + d.big : 1, fresh = d.fresh && m.hp > m.full * 0.95 ? 1 + d.fresh : 1;
    const crit = d.role === 'crit' && roll() < d.crit, n = d.hit * power() * k * (0.9 + roll() * 0.2) * again * big * fresh * (crit ? d.hurt : 1);
    if (d.chase) m.chased = (m.chased ?? 0) + 1;
    const left = m.boss ? 0 : n - m.hp;
    if (m.boss) { hitKing(m, n, d, crit, id); if (d.burn > 0) light(m, d); if (d.stuns > 0) hold(m, d.stuns * 0.25); if (d.slows > 0) freeze(m, d.slows, d.chill); if (d.blinds > 0) hold(m, d.blinds * 0.25, true); return 0; }
    if (m.kind === 'veil' && m.r > 8.5) return 0;
    hurt(m, n, d, crit);
    if (m.gone) return max(0, left / n);
    if (d.burn > 0) light(m, d);
    if (d.slows > 0) freeze(m, d.slows, d.chill, d.knots);
    if (d.stuns > 0) daze(m, d.stuns);
    if (d.blinds > 0 && !(m.sees > state.t) && !m.orbit) { m.blind = d.blinds; m.sees = state.t + d.blinds + REST * 0.8; }
    if (d.lifts > 0 && !(m.high > state.t) && !m.orbit) { push(m, d.lifts); m.high = state.t + REST; }
    return 0;
  }
  /** A dish for one is never wasted: what the first did not need goes on to the next one near him. */
  const goOn = (h, from, left) => { const k = (h.k ?? 1) * left * GUARD.carry; if (k < 0.12 || (h.chain ?? 0) > 14) return; let to = null, top = 7; for (const m of targets()) if (m !== from && there(m)) { const far = hypot(m.x - from.x, m.y - from.y); if (far < top) { top = far; to = m; } } if (to) state.hits.push({ ...h, on: new Map(), t: 0, T: 2, delay: 0, to, k, chain: (h.chain ?? 0) + 1, z: 0.8, a: atan2(to.y - from.y, to.x - from.x) }); };
  /** 晕眩: cannot move for a while, and then not again at once. */
  const daze = (m, by) => { if (m.rest > state.t || m.orbit) return; m.stun = by; m.rest = state.t + by + REST * 0.7; };
  /** 冰冻, 缠绕: walks at so much of its pace; never stands still. knots: slower with every touch. */
  const freeze = (m, secs, to = 0.4, knots = 0) => { if (m.firm) return; const was = m.slow > 0 ? m.chill : 1; m.chill = min(was, knots && was < 1 ? max(0.2, was - knots) : to); m.slow = max(m.slow ?? 0, secs); m.knot = !!knots; };
  /** 燃烧 and 熏: each its own heap of layers. Every touch puts more on, whichever dish it comes from, up to the most of the better one; all of them go on from now. sum: what they do in a second. */
  const light = (m, d, adds = d.adds) => {
    const by = d.burn * power(), what = d.feat === 'smoke' ? 'smoke' : 'fire', f = m[what] ??= { n: 0, sum: 0, most: 0, left: 0, tick: 0.5, d }, more = min(adds, max(0, max(f.most, d.most) - f.n));
    f.most = max(f.most, d.most); f.n += more; f.sum = max(f.sum + by * more, by * min(f.n, d.most)); f.left = max(f.left, d.long); f.d = d;
  };
  /** Twice a second it hurts; what it does is never a critical hit. */
  const smoulder = (m, dt, hit) => { for (const what of ['fire', 'smoke']) { const f = m[what]; if (!f) continue; f.left -= dt; if ((f.tick -= dt) <= 0) { f.tick = 0.5; hit(f.sum * 0.5, f.d, what); if (m.gone || m.done) return; } if (f.left <= 0) m[what] = null; } };
  /** soft: 'fire', 'smoke' or true (staff), it does not shake him. */
  function hurt(m, n, d, crit = false, soft = false) {
    if (m.gone) return;
    d.dealt += min(n, m.hp);
    m.hp -= n; m.seen = state.t;
    if (!soft) m.white = 0.1;
    say('hit', { x: m.x, y: m.y, big: m.big, n: round(n), crit, soft, feat: d.feat, again: d.chase ? m.chased : 0 });
    if (m.hp <= 0) delivered(m, d); else if (!soft) m.back = max(m.back, m.big > 1.3 ? 0.12 : 0.35);
  }
  function delivered(m, d) {
    const K = KINDS[m.kind];
    m.gone = true;
    d.sent++;
    state.sent += 1; state.exp += K.elite ? K.exp : K.exp * each;
    book(d.price, K.pays);
    say('done', { x: m.x, y: m.y, kind: m.kind, body: m.body, big: m.big });
    if (m.fire?.d.mode === 'flame' && m.fire.n > 1) { let to = null, best = 3; for (const o of mons) if (o !== m && there(o)) { const by = hypot(o.x - m.x, o.y - m.y); if (by < best) { best = by; to = o; } } if (to) light(to, m.fire.d, max(1, round(m.fire.n / 2))); }
    if (m.kind === 'group') for (let i = 0; i < 3; i++) come('mini', { x: m.x + cos(i * 2.1) * 0.8, y: m.y + sin(i * 2.1) * 0.8, body: m.body, hop: 0.45 });
    combo();
  }
  function book(price, pays) {
    sold.counter += price * pays; sold.orders += pays;
    sold.tips += price * pays * ((state.rich > 0 ? FOOD.toast.by : 0) + (state.event?.id === 'football' ? 0.5 : 0) + (state.count > 0 ? 0.3 : 0));
  }
  function combo() {
    state.combo++;
    state.best = max(state.best, state.combo);
    const { boom, ...marks } = GUARD.combo;
    if (state.combo % boom === 0) { state.crazy = max(state.crazy, GUARD.boom); state.shake = 0.5; say('boom', { n: state.combo }); for (const m of mons) m.back = 0.7; }
    else for (const [id, n] of Object.entries(marks)) if (state.combo === n) say('mark', { id });
  }
  function lose(n, how) {
    if (state.safe > 0) { say('saved'); return; }
    state.rep = max(0, state.rep - n);
    say(how, { n: round(n) });
    if (state.rep > 0) return;
    if (state.lives > 0) { state.lives--; state.rep = state.full * SHOP.life.by; say('life'); for (const m of mons) m.back = 1; return; }
    finish(false);
  }

  /* ------------------------------------------------------------- where it goes */
  /** Whom the finger marks: those within its reach, or null when it is long ago or nobody is there. The dishes go on choosing by themselves; it only hurts the marked ones more. */
  function marked() {
    const p = state.aim;
    if (!p || state.t - p.t >= GUARD.calm) return null;
    if (p.at !== state.t) { const by = targets().filter((m) => there(m) && m.r < 13 && hypot(m.x - p.x, m.y - p.y) < GUARD.reach + (m.boss ? 0.6 : 0)); p.at = state.t; p.by = by.length ? new Set(by) : null; }
    return p.by;
  }
  /** A tap on orders: a small 飞饼 flies there at once, on top of what the dishes do. */
  let tapped = -9;
  function flick() {
    const by = marked(), p = state.aim, base = dishes.find(({ id }) => id === BASE);
    if (!by || !base || state.t - tapped < GUARD.flick.every) return;
    let to = null, best = 99;
    for (const m of by) { const far = hypot(m.x - p.x, m.y - p.y) - (m.boss ? 2 : 0); if (far < best) { best = far; to = m; } }
    tapped = state.t;
    const a = atan2(to.y, to.x);
    state.hits.push({ id: ++throws, mode: 'fling', d: base, t: 0, on: new Map(), to, a, T: 3, u: 0, x: cos(a) * 1.6, y: sin(a) * 1.6, z: 1.8, delay: 0, speed: 26, k: GUARD.flick.by });
  }
  const there = (m) => !isOut(m) && m.born > 0.12 && !(m.kind === 'veil' && m.r > 8.5);
  const targets = () => [...kings, ...mons];
  /** The angle with the most of them, the nearer the more. */
  function thick(half) {
    let best = roll() * PI2, top = 0;
    for (let i = 0; i < 36; i++) { const a = (i / 36) * PI2; let s = 0; for (const m of mons) if (m.r < 12.5 && there(m) && abs(turn(atan2(m.y, m.x) - a)) < half) s += 14 - m.r; if (s > top) { top = s; best = a; } }
    if (!top && kings[0]) best = atan2(kings[0].y, kings[0].x);
    return best;
  }
  /** The middle of the thickest heap. */
  function heap(not = []) {
    let best = null, top = 0;
    for (let i = 0; i < mons.length; i += mons.length > 80 ? 2 : 1) {
      const m = mons[i];
      if (m.r > 11.5 || !there(m) || cam.at(m.x, m.y).y > cam.h - 150 || not.some((o) => hypot(o.x - m.x, o.y - m.y) < 2.6)) continue;
      let s = 0;
      for (const o of mons) if (abs(o.x - m.x) < 2.4 && abs(o.y - m.y) < 2.4) s += 13 - m.r;
      if (s > top) { top = s; best = m; }
    }
    return best ?? kings[0] ?? { x: 0, y: -7 };
  }
  /** So many of them, each only once: those near the finger, or those `by` thinks most of. */
  function choose(n, by) {
    const list = targets().filter((m) => there(m) && m.r < 13);
    return list.map((m) => [by(m), m]).sort((a, b) => b[0] - a[0]).slice(0, n).map(([, m]) => m);
  }
  const strongest = (m) => (m.boss ? 1e9 : m.hp * (15 - m.r)), closest = (m) => -m.r - (m.boss ? 1 : 0);

  function send(d, spin = 0) {
    const id = ++throws, add = (h) => state.hits.push({ id, mode: d.mode, d, t: 0, on: new Map(), ...h });
    d.tap = 0.2;
    say('send', { id: d.id, mode: d.mode });
    switch (d.mode) {
      case 'disc': { const a = thick(0.2) + spin; for (let j = 0; j < d.n; j++) add({ a: a + (j - (d.n - 1) / 2) * 0.62, T: d.again ? 2.6 : 1.5, spin: roll() * 6, R: d.R * wide() }); break; }
      case 'spout': for (let j = 0; j < d.n; j++) add({ a: thick(0.13) + spin, off: (j - (d.n - 1) / 2) * 0.42, T: d.stay, R: d.R * wide(), tick: 0 }); break;
      case 'bounce': { const a = thick(0.3) + spin; for (let j = 0; j < d.n; j++) add({ a: a + (j - (d.n - 1) / 2) * 0.5, T: 5, left: d.hops, first: true, x: cos(a) * 2.4, y: sin(a) * 2.4, z: 1.6 }); break; }
      case 'dash': { const a = (kings[0] && !isOut(kings[0]) && spin === 0 ? atan2(kings[0].y, kings[0].x) : thick(0.12)) + spin; for (let j = 0; j < d.n; j++) add({ a: a + (j - (d.n - 1) / 2) * 0.42, T: 1.5, R: d.R * wide(), k: 1, delay: j * 0.07 }); break; }
      case 'shot': { const list = choose(d.n, closest); for (let j = 0; j < d.n && list.length; j++) { const to = list[j % list.length], a = atan2(to.y, to.x) + (j >= list.length ? (j - list.length + 1) * 0.12 : 0); add({ a, T: 0.62, x: cos(a) * 1.8, y: sin(a) * 1.8, left: 1, speed: 21, delay: j * 0.06 }); } break; }
      case 'pierce': { const a = thick(0.13) + spin; for (let j = 0; j < d.n; j++) { const b = a + (j - (d.n - 1) / 2) * 0.3; add({ a: b, T: 0.78, x: cos(b) * 1.8, y: sin(b) * 1.8, R: d.R * wide(), speed: 17 }); } break; }
      case 'orbit': for (let j = 0; j < d.n; j++) add({ a: (j / d.n) * PI2, T: d.stay, R: d.R * wide(), far: d.again && j % 2 ? 7 : 4.7, way: d.again && j % 2 ? -1 : 1 }); break;
      case 'arc': {
        const firsts = choose(d.n, closest);
        for (const first of firsts) {
          const path = [first];
          while (path.length <= d.hops) { const at = path.at(-1); let best = null, top = d.R; for (const m of targets()) { if (path.includes(m) || !there(m)) continue; const far = hypot(m.x - at.x, m.y - at.y); if (far < top) { top = far; best = m; } } if (!best) break; path.push(best); }
          add({ T: 0.3, line: [{ x: 0, y: 0 }, ...path.map(({ x, y }) => ({ x, y }))] });
          path.forEach((m, j) => { if (!isOut(m)) touch(m, d, 0.92 ** j, id); });
        }
        break;
      }
      case 'nova': for (let j = 0; j <= d.again; j++) add({ T: 0.75, far: d.R * wide(), delay: j * 0.5 }); break;
      case 'rain': {
        const list = mons.filter((m) => there(m) && m.r < 11.5).concat(kings.filter((k) => !isOut(k)));
        for (let j = 0; j < d.n && list.length; j++) { const to = pickOne(list); add({ x: to.x + (roll() - 0.5), y: to.y + (roll() - 0.5), a: roll() * PI2, R: d.R * wide(), T: 0.75, delay: j * 0.09 }); }
        break;
      }
      case 'fling': case 'steps': case 'flame': case 'ice': {
        // 炒萝卜糕: one piece, then two, up to five, and from the beginning
        if (d.mode === 'steps') d.turn = (d.turn % 5) + 1;
        const n = d.mode === 'steps' ? d.n - 1 + d.turn : d.n, list = choose(n, d.mode === 'fling' || d.mode === 'steps' ? closest : strongest);
        for (let j = 0; j < n && list.length; j++) { const to = list[j % list.length], a = atan2(to.y, to.x); add({ to, a, T: 3, u: 0, x: cos(a) * 1.6, y: sin(a) * 1.6, z: 1.8, delay: j * (d.mode === 'steps' ? 0.07 : 0.13), speed: 19 }); }
        break;
      }
      case 'crawl': { const a = thick(0.35) + spin; for (let j = 0; j < d.n; j++) { const b = a + (j - (d.n - 1) / 2) * 0.9; add({ a: b, x: cos(b) * 2.4, y: sin(b) * 2.4, T: d.stay, R: d.R * wide(), side: j % 2 ? -1 : 1 }); } break; }
      case 'bomb': case 'shell': case 'flip': case 'pool': case 'ink': case 'vine': case 'pull': {
        const at = [];
        for (let j = 0; j < d.n; j++) { const c = heap(at), o = { x: c.x, y: c.y }; at.push(o); add({ ...o, a: atan2(o.y, o.x), R: d.R * wide(), T: d.mode === 'bomb' || d.mode === 'shell' ? 0.95 : d.mode === 'flip' ? 1.35 : 0.45 + (d.stay ?? d.long), delay: j * 0.1, tick: 0 }); }
        break;
      }
      default:
    }
  }
  const near = (h, wait, f) => { for (const m of targets()) if (there(m) && !(state.t - (h.on.get(m.id) ?? -9) < wait) && f(m, m.r)) { h.on.set(m.id, state.t); touch(m, h.d, h.k ?? 1, h.id); } };
  const body = (m) => (m.boss ? 1.5 : 0.35 * m.big);
  const splash = (x, y, R, d, k, but, id) => { const list = targets().filter((m) => m !== but && there(m) && hypot(m.x - x, m.y - y) < R + body(m)), by = k * (1 + (d.crowd ? min(0.72, d.crowd * max(0, list.length - 1)) : 0)); for (const m of list) if (!isOut(m)) touch(m, d, by, id); };

  function strike(dt) {
    for (const h of [...state.hits]) {
      const { d } = h;
      if (h.delay > 0) { h.delay -= dt; continue; }
      h.t += dt;
      const q = h.t / h.T;
      switch (h.mode) {
        case 'disc': {
          const u = h.T > 2 ? (h.t % 1.3) / 1.3 : q, r = u < 0.55 ? 13.5 * (1 - (1 - u / 0.55) ** 2) : 13.5 * (1 - ((u - 0.55) / 0.45) ** 2), a = h.a + 0.25 * sin(u * PI2);
          h.x = cos(a) * r; h.y = sin(a) * r; h.spin += dt * 13;
          near(h, 0.24, (m) => hypot(m.x - h.x, m.y - h.y) < h.R + body(m));
          break;
        }
        case 'spout': {      // turns towards the finger, or to where the crowd is
          const to = (h.look = (h.wait = (h.wait ?? 0) - dt) <= 0 ? ((h.wait = 0.5), thick(0.13)) : h.look ?? h.a), by = turn(to - h.a);
          h.a += max(-1.5 * dt, min(1.5 * dt, by));
          if ((h.tick -= dt) > 0) break;
          h.tick = 0.4;
          const a = h.a + h.off;
          for (const m of targets()) if (there(m) && m.r < 13) { const along = m.x * cos(a) + m.y * sin(a); if (along > 1 && abs(m.y * cos(a) - m.x * sin(a)) < h.R + body(m)) touch(m, d, 1, h.id); }
          break;
        }
        case 'shot':
          h.x += cos(h.a) * h.speed * dt; h.y += sin(h.a) * h.speed * dt;
          for (const m of targets()) if (there(m) && hypot(m.x - h.x, m.y - h.y) < 0.45 + body(m)) { if (h.on.has(m.id)) continue; h.on.set(m.id, 1); const left = touch(m, d, h.k ?? 1, h.id); say('land', { mode: 'shot', x: h.x, y: h.y, R: 0 }); goOn(h, m, left); h.t = h.T; break; }
          break;
        case 'pierce': h.x += cos(h.a) * h.speed * dt; h.y += sin(h.a) * h.speed * dt; near(h, 9, (m) => hypot(m.x - h.x, m.y - h.y) < h.R + body(m)); break;
        case 'orbit': { const a = h.a + h.way * h.t * 2.5, r = h.far + 0.5 * sin(h.t * 3 + h.a); h.x = cos(a) * r; h.y = sin(a) * r; h.dir = a + (h.way * PI) / 2; near(h, 0.8, (m) => hypot(m.x - h.x, m.y - h.y) < h.R + body(m)); break; }
        case 'arc': break;
        case 'nova': h.R = 2 + (h.far - 2) * (1 - (1 - q) ** 2); near(h, 9, (m, r) => r < h.R + body(m)); break;
        case 'dash': {
          const out = q < 0.5, r = 1.8 + 13.5 * (out ? q * 2 : 2 - q * 2);
          if (!out && !h.back) { h.back = true; h.on.clear(); h.last = 1; h.a += PI; h.dir = h.a; }
          if (h.back) { h.x = -cos(h.a) * r; h.y = -sin(h.a) * r; } else {
          h.x = cos(h.a) * r; h.y = sin(h.a) * r; }
          near(h, 9, (m) => { if (hypot(m.x - h.x, m.y - h.y) > h.R + body(m)) return false; h.k = max(0.5, h.last ?? 1); h.last = h.k * 0.94; return true; });
          break;
        }
        case 'fling': case 'steps': case 'flame': case 'ice': {
          const { to } = h;
          if (isOut(to)) { h.lost = true; } else { h.tx = to.x; h.ty = to.y; }
          const far = hypot(h.tx - h.x, h.ty - h.y), way = h.speed * dt;
          if (far > way) { h.x += ((h.tx - h.x) / far) * way; h.y += ((h.ty - h.y) / far) * way; h.z = max(0.7, h.z - dt * 1.6); break; }
          h.x = h.tx; h.y = h.ty; h.t = h.T;
          if (!h.lost) { const left = touch(to, d, h.k ?? 1, h.id); if (d.role !== 'burn') goOn(h, to, left); }
          const R = d.mode === 'flame' ? d.R * wide() : 0;
          if (R > 0) splash(h.x, h.y, R, d, 1, h.lost ? null : to, h.id);
          say('land', { mode: h.mode, x: h.x, y: h.y, R });
          break;
        }
        case 'crawl': {      // walks out sideways, from one side to the other
          const r = 2.4 + 9.2 * q, a = h.a + h.side * 0.5 * sin(h.t * 2.6);
          h.x = cos(a) * r; h.y = sin(a) * r;
          near(h, 0.5, (m) => hypot(m.x - h.x, m.y - h.y) < h.R + body(m));
          break;
        }
        case 'shell':        // the one it hits gets all of it, those beside him what splashes
          if (h.t > 0.55 && !h.did) { h.did = true; let to = null, best = 1.2; for (const m of targets()) if (there(m)) { const far = hypot(m.x - h.x, m.y - h.y) - body(m); if (far < best) { best = far; to = m; } } if (to) touch(to, d, 1, h.id); splash(h.x, h.y, h.R, d, d.aside, to, h.id); say('land', { mode: 'shell', x: h.x, y: h.y, R: h.R }); }
          break;
        case 'flip':
          for (const [n, when] of [[0, 0.4], [1, 0.95]]) if (h.t > when && (h.did ?? 0) === n) { h.did = n + 1; splash(h.x, h.y, h.R, d, 1, null, h.id); say('land', { mode: 'flip', x: h.x, y: h.y, R: h.R }); }
          break;
        case 'rain':
          if (h.t > 0.42 && !h.did) { h.did = true; splash(h.x, h.y, h.R, d, 1, null, h.id); say('land', { mode: 'rain', x: h.x, y: h.y, R: h.R }); }
          break;
        case 'pull':
          if (h.t < 0.45) break;
          for (const m of mons) if (there(m) && !m.orbit && m.big < 1.8) { const dx = h.x - m.x, dy = h.y - m.y, far = hypot(dx, dy); if (far < h.R + 0.4 && far > 0.3) { const by = min(far, 5.5 * dt); m.x += (dx / far) * by; m.y += (dy / far) * by; m.back = 0; } }
          if ((h.tick -= dt) <= 0) { h.tick = 0.4; splash(h.x, h.y, h.R * 0.75, d, 1, null, h.id); }
          break;
        case 'bomb':
          if (h.t > 0.6 && !h.did) { h.did = true; splash(h.x, h.y, h.R, d, 1, null, h.id); say('land', { mode: 'bomb', x: h.x, y: h.y, R: h.R }); }
          break;
        case 'pool': case 'ink': case 'vine':
          if (h.t > 0.45 && (h.tick -= dt) <= 0) { h.tick = 0.5; splash(h.x, h.y, h.R, d, 1, null, h.id); if (!h.did) { h.did = true; say('land', { mode: h.mode, x: h.x, y: h.y, R: h.R }); } }
          break;
        case 'bounce': {
          if (!h.to) {
            let best = null, top = 99;
            for (const m of targets()) { if (h.on.has(m.id) || !there(m)) continue; const far = hypot(m.x - h.x, m.y - h.y) + (h.first ? 3 * abs(turn(atan2(m.y, m.x) - h.a)) : 0) - (m.boss ? 3 : 0); if (far < top && m.r < 13) { top = far; best = m; } }
            if (!best || h.left < 1) { h.t = h.T; break; }
            h.to = best; h.x0 = h.x; h.y0 = h.y; h.u = 0; h.far = hypot(best.x - h.x, best.y - h.y);
          }
          h.u += (dt * 17) / max(1.6, h.far);
          const m = h.to, u = min(1, h.u);
          h.x = lerp(h.x0, m.x, u); h.y = lerp(h.y0, m.y, u); h.z = 0.8 + sin(u * PI) * (0.6 + h.far * 0.2);
          if (u >= 1) { h.left--; h.first = false; h.to = null; h.on.set(m.id, 1); if (!isOut(m)) touch(m, d, 1, h.id); say('land', { mode: 'bounce', x: h.x, y: h.y, R: 1 }); }
          break;
        }
        case 'rider': {
          const a = h.a + h.t * 3.1;
          h.x = cos(a) * 6.2; h.y = sin(a) * 6.2; h.dir = a + PI / 2;
          for (const o of mons) if (h.left > 0 && there(o) && o.big < 1.6 && !o.orbit && hypot(o.x - h.x, o.y - h.y) < 1.7) { h.left--; delivered(o, HAND); }
          break;
        }
        case 'fire': {       // 龙火超辣: a cone of fire, on the thickest side or on the boss
          if ((h.tick -= dt) > 0) break;
          h.tick = 0.4;
          for (const o of targets()) if (there(o) && o.r < 11 && abs(turn(atan2(o.y, o.x) - h.a)) < 0.42) burnOnce(o, h.by * 0.4);
          break;
        }
        case 'hell':
          if ((h.tick -= dt) > 0) break;
          h.tick = 0.4;
          for (const o of targets()) if (there(o) && o.r < 7.6) burnOnce(o, h.by * 0.4);
          break;
        default:
      }
    }
    if (state.hits.some((h) => h.t >= h.T)) state.hits = state.hits.filter((h) => h.t < h.T);
  }
  const burnOnce = (m, times) => { const n = HAND.hit * power() * times; if (m.boss) hitKing(m, n, HAND, false, 0, true); else hurt(m, n, HAND, false, true); };

  /* ------------------------------------------------------------------ bosses */
  function bossComes(boss) {
    const a = PI / 2 - 0.45 + (kings.length ? 0.9 : 0), r = 14, size = boss.size - 1, life = BOSS.life[size] * tough * (1 + HARDER * far(state.wave)) * trait.life ** 0.5;
    kings.push({ boss, id: ++ids, x: cos(a) * r, y: sin(a) * r, r, hp: life, full: life, born: 0, big: boss.size === 2 ? 1 : 0.8, step: 0, count: 0, must: 0, wait: 3, fall: 0, bite: BOSS.bite, white: 0, held: 0, stun: 0, burnt: 0, shield: 0, hide: 0, turn: 0, on: new Set(), fire: null, smoke: null, slow: 0, chill: 1, firm: stage >= FIRM, blind: 0 });
    state.shake = 0.6;
    say('boss', { boss });
  }
  function hitKing(k, n, d, crit, id, soft = false) {
    if (isOut(k) || k.hide > 0) { if (k.hide > 0 && !soft) say('miss', { x: k.x, y: k.y }); return; }
    if (k.shield > 0 && !soft) { if (!k.on.has(id)) { k.on.add(id); k.shield--; } say('miss', { x: k.x, y: k.y }); return; }
    let by = n * (k.fall > 0 ? BOSS.twice : 1);
    if (soft && d === HAND) { const room = k.full * BOSS.burnt - k.burnt; by = min(by, max(0, room)); k.burnt += by; if (by <= 0) return; }
    d.dealt += min(by, k.hp);
    k.hp -= by;
    if (!soft) k.white = 0.1;
    say('hit', { x: k.x, y: k.y, big: 2.4, n: round(by), crit, soft, feat: d.feat, weak: k.fall > 0, boss: true });
    if (k.count > 0 && !soft && id && !k.on.has(id)) { const p = state.aim; if (p && state.t - p.t < GUARD.calm + 0.4 && hypot(p.x - k.x, p.y - k.y) < 3.4) { k.on.add(id); if (--k.must <= 0) breakOff(k); } }
    if (k.hp <= 0) { k.done = 0.01; k.hp = 0; state.bosses++; state.shake = 0.9; if (k.boss.size === 1 && state.wave < waves) state.extra++; book(d.price, 40 * k.boss.size); say('felled', { x: k.x, y: k.y, boss: k.boss }); }
  }
  function breakOff(k) { k.count = 0; k.fall = BOSS.falls; k.wait = BOSS.every; k.hp = max(1, k.hp - k.full * BOSS.crack); state.shake = 0.6; say('break', { x: k.x, y: k.y }); }
  const TRICKS = {
    lock: (n) => { const d = pickOne(main); d.off = n; return d.name; }, spill: () => { for (const d of dishes) d.cook = 0; }, slow: (n) => { state.damp = n; }, stop: (n) => { for (const d of dishes) d.off = max(d.off, n); },
    call: (n, k) => { for (let i = 0; i < n; i++) come('plain', { x: k.x + cos(i) * 1.6, y: k.y + sin(i) * 1.6, hop: 0.45 }); }, rush: (n) => { state.hasten = n; }, mend: (_, k) => { for (const m of mons) if (hypot(m.x - k.x, m.y - k.y) < 6) m.hp = m.full; },
    heal: (n, k) => { k.hp = min(k.full, k.hp + k.full * n); }, buff: (_, k) => { for (const m of mons) if (hypot(m.x - k.x, m.y - k.y) < 5) { m.full *= 2; m.hp *= 2; } }, split: (n, k) => { for (let i = 0; i < n; i++) come('mini', { x: k.x + cos(i * 0.63) * 2, y: k.y + sin(i * 0.63) * 2, hop: 0.45 }); },
    strike: (n) => { for (const c of crew) c.t += n; }, roar: (n) => { lose(usual * n, 'bite'); }, hide: (n, k) => { k.hide = n; }, jump: (_, k) => { const r = BOSS.stop + 0.1; k.x *= r / k.r; k.y *= r / k.r; }, ring: (n) => { if (state.ult) state.ult.left = min(state.ult.every, state.ult.left + n); }, shield: (n, k) => { k.shield = n; k.on.clear(); },
  };
  function trick(k) {
    const { act, size, skill, does } = k.boss, { turns, ...acts } = act, list = Object.entries(acts), now = turns ? [list[k.turn++ % list.length]] : list;
    lose(usual * BOSS.miss[size - 1], 'bite');
    const what = now.map(([id, n]) => TRICKS[id](n, k)).find((word) => typeof word === 'string');
    state.shake = 0.9;
    say('trick', { skill, does, dish: what ?? null });
  }
  function bossSteps(dt) {
    for (const k of kings) {
      k.born += dt; k.white -= dt; k.fall -= dt; k.hide -= dt;
      k.r = hypot(k.x, k.y);
      if (k.done) { k.done += dt; if (k.done > 1.1) k.out = true; continue; }
      if (k.fall > 0 || k.born < 1.2) continue;
      if (k.stun > 0) { k.stun -= dt; continue; }
      if (k.count > 0) { if ((k.count -= dt) <= 0) { k.wait = BOSS.every; k.count = 0; trick(k); } continue; }
      if (k.r <= BOSS.stop + 0.05) { if ((k.bite -= dt) <= 0) { k.bite = BOSS.bite; state.shake = 0.5; lose(usual * k.boss.hit, 'bite'); } } else { const v = BOSS.pace * dt * (k.slow > 0 ? max(0.6, k.chill) : 1); k.slow = max(0, (k.slow ?? 0) - dt); if (k.blind > 0) { k.blind -= dt; const x = k.x; k.x -= (k.y / k.r) * k.side * v; k.y += (x / k.r) * k.side * v; } else { k.x -= (k.x / k.r) * v; k.y -= (k.y / k.r) * v; } k.step += dt * 5; }
      // two of them never do it at once
      if ((k.wait -= dt) <= 0) { if (kings.some((o) => o !== k && !o.done && (o.count > 0 || o.wait > BOSS.every - 2))) { k.wait = 1; continue; } if (k.hush > state.t) { k.wait = BOSS.every; continue; } k.count = BOSS.warn; k.must = BOSS.hits; k.on.clear(); say('warn', { boss: k.boss }); }
    }
    for (let i = kings.length - 1; i >= 0; i--) if (kings[i].out) kings.splice(i, 1);
  }

  /* ------------------------------------------------------------------- staff */
  const nearest = (n) => mons.filter((m) => there(m) && !m.orbit && m.r < 12.5).sort((a, b) => a.r - b.r).slice(0, n);
  /** A boss is held for a moment only, all in all no longer than BOSS.held; blind: he keeps walking, but not towards the shop. Later ones do not mind at all. */
  const hold = (k, by, blind = false) => { if (k.firm) { if (!(k.told > state.t)) { k.told = state.t + 4; say('firm', { x: k.x, y: k.y }); } return; } const n = min(max(0, BOSS.held - k.held), by); if (blind) { k.blind = max(k.blind, n * 2); k.side = roll() < 0.5 ? 1 : -1; } else k.stun = max(k.stun, n); k.held += n; };
  const stun = (list, by) => { for (const m of list) if (!(m.rest > state.t)) { m.stun = by; m.rest = state.t + by + REST; } };
  const SKILL = {
    slow: (c) => { for (const m of [...nearest(c.many), ...kings]) freeze(m, c.by); },
    count: (c) => { for (const m of nearest(c.many)) freeze(m, c.by); state.count = c.by; },
    stun: (c) => stun(nearest(c.many), c.by),
    spark: (c) => { const list = nearest(c.many); stun(list, c.by); for (const m of list) burnOnce(m, 1.2); },
    freeze: (c) => stun(nearest(c.many), c.by),
    back: (c) => { for (const m of nearest(c.many)) push(m, c.by); },
    twice: (c) => { const n = max(1, round(c.by)); for (let i = 0; i < n; i++) for (const d of main) if (!(d.off > 0)) send(d, i ? (roll() - 0.5) * 3 : (roll() - 0.5)); },
    heal: (c) => { heal(state.full * c.by); },
    fire: (c) => { const k = kings.find((o) => !isOut(o)); state.hits.push({ id: 0, mode: 'fire', d: HAND, t: 0, T: SKILLS[6].long, a: k ? atan2(k.y, k.x) : thick(0.4), by: c.by, tick: 0, on: new Map() }); },
    chat: (c) => { for (const k of kings) if (!isOut(k) && !k.firm) { hold(k, c.by); k.wait += c.by * 0.5; } stun(nearest(c.many), c.by); },
    icetea: (c) => { const list = nearest(170); stun(list, c.by * 0.7); for (const m of list) freeze(m, c.by * 1.6, 0.3); for (const k of kings) { hold(k, 1); freeze(k, 6); } },
    woks: () => { for (let i = 0; i < 3; i++) for (const d of main) if (!(d.off > 0)) send(d, i ? (roll() - 0.5) * 3 : 0); state.sure = 2.4; },
    returns: (c) => { for (const m of nearest(170)) push(m, 5 + c.by); for (const k of kings) if (!isOut(k) && !k.firm) push(k, 2.5); },
    hush: (c) => { for (const k of kings) { k.hush = state.t + 10; if (k.count > 0) breakOff(k); } SKILL.fire({ by: c.by * 1.5 }); },
    oldname: () => { heal(state.full * 0.08); state.safe = 6; },
    hell: (c) => { state.hits.push({ id: 0, mode: 'hell', d: HAND, t: 0, T: 6, by: c.by * 0.8, tick: 0, on: new Map() }); },
  };
  const push = (m, by) => { const r = hypot(m.x, m.y), to = min(15, r + by * (m.big > 1.3 ? 0.6 : 1)); m.x *= to / r; m.y *= to / r; m.hop = 0.45; };
  function heal(n) { const was = state.rep; state.rep = min(state.full, state.rep + n); if (state.rep > was) say('heal', { n: round(state.rep - was) }); }
  function staff(dt) {
    if (state.t < 5) return;
    for (const c of crew) {
      if ((c.t -= dt) > 0) continue;
      const does = c.does ?? SKILLS[c.id].does, busy = mons.length >= 8 || kings.length > 0;
      if (!busy || (does === 'heal' && state.rep > state.full * 0.97) || (does === 'freeze' && nearest(5).filter((m) => m.r < 6.5).length < 5)) { c.t = 0.6; continue; }
      c.t = c.every;
      SKILL[does](c);
      say('skill', { who: c });
    }
  }
  function useUlt() {
    const { ult } = state;
    if (!ult || ult.left > 0 || state.pick || state.over) return false;
    ult.left = ult.every; ult.used++;
    state.shake = 0.5;
    for (const m of mons) m.back = 0.8;
    if (ult.does === 'fan') state.crazy = max(state.crazy, ult.long);
    if (ult.does === 'time') { state.still = ult.long; for (const k of kings) hold(k, 2); }
    if (ult.does === 'more') state.more = ult.long;
    if (ult.does === 'swift') for (const m of targets()) if (there(m) && m.r < 9.5) { if (m.boss) hitKing(m, HAND.hit * power() * ult.by, HAND, true, 0); else hurt(m, HAND.hit * power() * ult.by, HAND, true); }
    say('ult', { name: ult.name, text: ult.text });
    return true;
  }

  /* ------------------------------------------------------------------ events */
  function eventStarts(id) {
    const { long } = EVENTS[id];
    state.event = { id, left: long, long };
    if (id === 'rider') state.hits.push({ id: 0, mode: 'rider', d: HAND, t: 0, T: 4, a: roll() * PI2, left: 14, on: new Map(), x: 0, y: -6.2 });
    if (id === 'packets') for (let i = 0; i < 14; i++) { const a = (i / 14) * PI2, r = 6.2 + roll() * 3; come('packet', { x: cos(a) * r, y: sin(a) * r, hop: 0.45 }); }
    if (id === 'gas') { const d = pickOne(main); d.off = long; state.event.dish = d.id; }
    if (id === 'rich') come('rich', { a: roll() * PI2 });
    if (id === 'lorry') { state.event.a = roll() * PI2; state.event.n = round((8 + 26 * far(state.wave)) * min(1.2, crowd * trait.many)); state.event.gap = 0; }
    if (id === 'football' || id === 'live') { const by = round(state.batch.n * (id === 'live' ? 0.2 : 0.4)); state.batch.left += by; state.batch.n += by; }
    say('event', { id });
  }
  function eventSteps(dt) {
    const e = state.event;
    if (!e) return;
    e.left -= dt;
    if (e.id === 'lorry' && e.n > 0 && (e.gap -= dt) <= 0) { e.gap = 0.16; e.n--; come('plain', { a: e.a + (roll() - 0.5) * 0.3 }); }
    if (e.left <= 0) { if (e.id === 'packets') for (const m of mons) if (m.orbit) m.gone = true; state.event = null; }
  }
  const eventIs = (id) => state.event?.id === id;

  /* ------------------------------------------------------------------- cards */
  const CARD = {
    now: (d, stat) => ({ hit: d.hit * own.hit * state.shop.hit, every: d.every / state.shop.every, R: d.R / FOOD[d.id].R, burn: d.burn * own.hit * state.shop.hit }[stat] ?? d[stat]),
    grow: (d, stat) => { const { by, add } = STEPS[stat]; d[stat] = add ? d[stat] + add : d[stat] * by; },
  };
  function cardsNow() {
    const list = [];
    for (const d of main) for (const [stat, most] of Object.entries(d.tops)) if ((d.had[stat] ?? 0) < most) {
      const after = { ...d };
      CARD.grow(after, stat);
      list.push({ id: `${d.id}.${stat}`, from: 'dish', dish: d.id, stat, rare: STEPS[stat].rare, was: CARD.now(d, stat), to: CARD.now(after, stat), have: d.cards, evolves: GUARD.focus.indexOf(d.cards + 1) >= 0 ? EVOLVES[d.id][GUARD.focus.indexOf(d.cards + 1)][0] : null });
    }
    for (const c of crew) if (!c.does && c.had < OWN.most) list.push({ id: `crew.${c.id}`, from: 'crew', who: c.id, grade: c.grade, rare: 1, was: c.by, to: c.by * (1 + OWN.by), every: [c.every, c.every * OWN.every], have: c.had });
    for (const [id, one] of Object.entries(SHOP)) if ((state.had[id] ?? 0) < one.most && !(id === 'mend' && state.rep > state.full * 0.6)) list.push({ id: `shop.${id}`, from: 'shop', shop: id, rare: one.rare, by: one.by });
    return list;
  }
  const fusionNow = () => (state.fused ? null : FUSIONS.find(({ faces }) => faces.every((face) => crew.some((c) => c.id === face && c.had > 0))) ?? null);
  const ownerOf = ({ from, dish, who }) => (from === 'dish' ? dish : from === 'crew' ? `crew${who}` : from);
  /** Three cards of three different things; the dish that has had most is always among them, a 合体 as soon as it can be had. */
  function deal() {
    let left = cardsNow();
    const out = [], best = [...main].sort((a, b) => b.cards - a.cards)[0], take = (from) => { const weights = from.map((k) => ODDS[k.rare] * (k.from === 'shop' ? 0.35 : k.from === 'crew' ? 0.9 : 1)); let x = roll() * weights.reduce((sum, n) => sum + n, 0), i = 0; while ((x -= weights[i]) > 0 && i < from.length - 1) i++; const card = from[i]; out.push(card); left = left.filter((k) => ownerOf(k) !== ownerOf(card)); };
    const both = fusionNow();
    if (both) out.push({ id: `fusion.${both.id}`, from: 'fusion', fusion: both, rare: 3 });
    const own_ = best?.cards > 0 ? left.filter((k) => k.dish === best.id) : [];
    if (own_.length) take(own_);
    while (out.length < 3 && left.length) take(left);
    for (let i = out.length - 1; i > 0; i--) { const j = floor(roll() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }
  /** The player takes one of the three. Gives what it became, if it became something else. */
  function take(i) {
    const card = state.pick?.[i];
    if (!card) return null;
    state.pick = null;
    state.aim = null;
    if (card.from === 'dish') {
      const d = dishes.find(({ id }) => id === card.dish);
      CARD.grow(d, card.stat);
      d.had[card.stat] = (d.had[card.stat] ?? 0) + 1;
      d.cards++;
      const at = GUARD.focus.indexOf(d.cards);
      if (at >= 0) {
        const [, by] = EVOLVES[d.id][at], name = evolvedName(d.id, at);
        for (const [key, n] of Object.entries(by)) { if (key === 'hit' || key === 'R' || key === 'burn') d[key] *= n; else d[key] += n; }
        d.evolved = at + 1; d.called = name;
        say('evolve', { dish: d.id, name });
        return { evolved: name, dish: d.id };
      }
    }
    if (card.from === 'crew') { const c = crew.find(({ id }) => id === card.who); c.had++; c.by *= 1 + OWN.by; c.many = round(c.many * 1.15); c.every *= OWN.every; }
    if (card.from === 'fusion') { const { fusion } = card, both = crew.filter((c) => fusion.faces.includes(c.id)); state.fused = fusion.id; const [first] = both.sort((a, b) => a.grade - b.grade); Object.assign(first, { does: fusion.does, fusion, every: fusion.every, by: first.by, t: 1.2 }); crew.splice(crew.indexOf(both[1]), 1); say('fused', { fusion }); }
    if (card.from === 'shop') {
      state.had[card.shop] = (state.had[card.shop] ?? 0) + 1;
      if (card.shop === 'hit' || card.shop === 'every') state.shop[card.shop] *= card.by;
      if (card.shop === 'thick') { const n = state.full * card.by; state.full += n; state.rep += n; }
      if (card.shop === 'mend') heal(state.full * card.by);
      if (card.shop === 'life') state.lives++;
    }
    return { took: card.id };
  }

  /* -------------------------------------------------------------------- time */
  /** The next round begins. */
  function begin(w) {
    const n = size(w);
    state.wave = w; state.batch = { n, left: n, t: 0, pour: FLOW.pour + FLOW.more * far(w), holes: w < 2 ? 0 : round(n * FLOW.hole) };
    state.batch.left -= state.batch.holes; more = 0; next = 0.8;
    say('wave', { n: w, last: w === waves });
    for (const one of elites) if (one.at === w) one.in = 1 + roll() * 3;
    const event = plan.find(({ at }) => at === w);
    if (event) event.in = 0.6;
  }
  function spawn(dt) {
    const { batch } = state, w = state.wave, last = w >= waves, due = (list, f) => { for (const one of list) if (one.in > 0 && (one.in -= dt) <= 0) f(one); }, waiting = (list) => list.some((one) => one.in > 0);
    batch.t += dt;
    if (batch.left > 0) { more += dt * (batch.n / batch.pour) * (1 - FLOW.hole) * (w < 2 ? 1 / (1 - FLOW.hole) : 1); while (more > 1 && batch.left > 0) { more--; batch.left--; if (mons.length < GUARD.crowd) come(kindNow()); } }
    if (batch.holes > 0 && (next -= dt) <= 0) { const heap = min(batch.holes, round(3 + (FLOW.heap - 3) * far(w))); next = (batch.pour * heap) / (batch.n * FLOW.hole); batch.holes -= heap; if (mons.length < GUARD.crowd) rift(heap); }
    // the boss comes when his time has come, whoever is still walking about
    const out = batch.left <= 0 && batch.holes <= 0;
    if (out) for (const one of comers) if (one.at === w && !one.came) { one.came = true; batch.boss = state.t; one.in = 0.6; say('soon', { boss: one }); }
    due(elites, ({ kind }) => come(kind)); due(comers, bossComes); due(plan, ({ id }) => eventStarts(id));
    const walking = mons.reduce((n, m) => n + (m.orbit ? 0 : 1), 0) + state.rifts.reduce((n, r) => n + max(0, r.n), 0), still = !out || (kings.length > 0 && (last || state.t - batch.boss < FLOW.alone)) || waiting(comers) || waiting(elites) || waiting(plan);
    state.done = w ? 1 - min(1, (batch.left + max(0, batch.holes) + walking) / batch.n) : 0;
    if (still || walking > (last ? 0 : batch.n * FLOW.few)) { rest = FLOW.rest; return; }
    if ((rest -= dt) > 0) return;
    if (last) finish(true); else begin(w + 1);
  }
  function walk(dt) {
    const { rifts } = state, still = state.still > 0 || (eventIs('light') && state.event.left > 3), hurry = (state.hasten > 0 ? 1.6 : 1) * (eventIs('light') && !still ? 1.6 : 1) * (eventIs('rain') ? 0.85 : 1) * (state.combo >= GUARD.combo.slow ? 0.92 : 1), urging = mons.filter((m) => m.kind === 'urge');
    for (const r of rifts) { r.t += dt; if (r.n > 0 && (r.wait -= dt) <= 0) { r.wait = 0.1; r.n--; come(kindNow(), { x: r.x + (roll() - 0.5) * 1.3, y: r.y + (roll() - 0.5) * 1.1, body: roll() < 0.7 ? r.body : floor(roll() * 4), hop: 0.45 }); } if (r.n <= 0 && !r.end && r.t > 0.8) r.end = r.t; }
    if (rifts.some((r) => r.end && r.t - r.end > 0.5)) state.rifts = rifts.filter((r) => !r.end || r.t - r.end < 0.5);
    for (const m of mons) {
      m.born += dt; m.white -= dt; m.hop = max(0, m.hop - dt);
      const r = max(0.01, hypot(m.x, m.y));
      m.r = r;
      if (m.fire || m.smoke) { smoulder(m, dt, (n, d, what) => hurt(m, n, d, false, what)); if (m.gone) continue; }
      if (m.stun > 0) { m.stun -= dt; continue; }
      if (still) continue;
      let v = m.v * hurry;
      if (urging.length && m.kind !== 'urge' && urging.some((o) => hypot(o.x - m.x, o.y - m.y) < 3)) v *= 1.35;
      if (m.back > 0) { m.back -= dt * 2.4; v = -4 * m.back; }
      if (m.slow > 0) { m.slow -= dt; if (v > 0) v *= m.chill; }
      if (m.blind > 0 && !(m.back > 0)) {      // does not see the way: here and there, never to the door and never away for good
        m.blind -= dt;
        if ((m.for = (m.for ?? 0) - dt) <= 0) { m.for = 0.35 + roll() * 0.5; m.way = roll() * PI2; }
        const out = (cos(m.way) * m.x + sin(m.way) * m.y) / r;
        if ((r < 9 && out < -0.2) || (r > 12.5 && out > 0)) m.way += PI;
        m.x += cos(m.way) * v * dt; m.y += sin(m.way) * v * dt;
      } else if (m.orbit) { m.x += (-m.y / r) * m.orbit * v * dt; m.y += (m.x / r) * m.orbit * v * dt; } else { m.x -= (m.x / r) * v * dt; m.y -= (m.y / r) * v * dt; }
      m.step += dt * (m.kind === 'hurry' || m.kind === 'swift' ? 11 : 7.5);
    }
    for (const k of kings) if ((k.fire || k.smoke) && !isOut(k)) smoulder(k, dt, (n, d, what) => hitKing(k, n, d, false, 0, what));
    crowd_();
    for (const m of mons) if (!m.gone && !m.orbit && hypot(m.x / 1.05, m.y) < DOOR) { m.gone = true; state.late++; state.combo = 0; say('in', { x: m.x, y: m.y }); lose(usual * 0.025 * KINDS[m.kind].late, 'late'); if (state.over) return; }
    if (mons.some((m) => m.gone)) { let to = 0; for (const m of mons) if (!m.gone) mons[to++] = m; mons.length = to; }
  }
  // they push each other aside: a crowd, not a heap; nobody walks through a pillar
  function crowd_() {
    const cell = new Map(), key = (i, j) => i * 1000 + j;
    for (const m of mons) { const k = key(floor(m.x / 1.1), floor(m.y / 1.1)), list = cell.get(k); if (list) list.push(m); else cell.set(k, [m]); }
    for (const m of mons) {
      const ci = floor(m.x / 1.1), cj = floor(m.y / 1.1);
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const list = cell.get(key(ci + i, cj + j)); if (list) for (const o of list) if (o.id > m.id) { const dx = o.x - m.x, dy = o.y - m.y, d = hypot(dx, dy) || 0.01, w = (0.9 * (m.big + o.big)) / 2; if (d < w) { const p = ((w - d) * 0.22) / d; m.x -= dx * p; m.y -= dy * p; o.x += dx * p; o.y += dy * p; } } }
      if (m.r > 4.4 && m.r < 7.6) { const i = round(atan2(m.y, m.x) / (PI / 4)), dx = m.x - cos((PI / 4) * i) * POST, dy = m.y - sin((PI / 4) * i) * POST, d = hypot(dx, dy) || 0.01; if (d < 1.15) { m.x += (dx / d) * (1.15 - d); m.y += (dy / d) * (1.15 - d); } }
    }
  }
  function cook(dt) {
    const fast = (state.crazy > 0 ? ULTS.chen.by : 1) * (state.quick > 0 ? 1 + FOOD.teh.by : 1) * state.shop.every * (state.combo >= GUARD.combo.fast ? 1.1 : 1) * (eventIs('market') ? 1.3 : 1) * (eventIs('rain') ? 0.82 : 1) * (state.damp > 0 ? 0.5 : 1);
    for (const d of dishes) {
      d.tap = max(0, d.tap - dt);
      if (d.off > 0) { d.off -= dt; continue; }
      const aid = d.role === 'aid';
      d.cook = min(1, d.cook + (dt / d.every) * (aid ? 1 : fast));
      if (d.cook < 1 || !(mons.length || kings.length)) continue;
      if (aid) { if (d.aid === 'heal' && state.rep > state.full * 0.995) continue; d.cook = 0; d.tap = 0.2; help(d); continue; }
      d.cook = 0;
      send(d, state.crazy > 0 ? (roll() - 0.5) * 3 : 0);
      if (state.combo >= GUARD.combo.twice && roll() < 0.2) send(d, (roll() - 0.5) * 2);
    }
  }
  function help(d) {
    if (d.aid === 'fast') state.quick = d.long;
    if (d.aid === 'money') state.rich = d.long;
    if (d.aid === 'heal') heal(state.full * d.by);
    say('aid', { id: d.id, aid: d.aid });
  }
  function finish(won) {
    if (state.over) return;
    const part = state.rep / state.full;
    state.over = { won, stars: won ? (part >= 0.999 ? 3 : part >= 0.5 ? 2 : 1) : 0 };
    say('over', state.over);
  }
  /** One step in time; gives what happened, for the ears and the eyes. */
  function step(dt) {
    events = [];
    if (state.over || state.pick) return events;
    state.t += dt;
    for (const key of ['crazy', 'quick', 'rich', 'more', 'still', 'safe', 'count', 'sure', 'damp', 'hasten', 'shake']) state[key] = max(0, (state[key] ?? 0) - dt);
    if (state.ult) state.ult.left = max(0, state.ult.left - dt);
    spawn(dt);
    if (state.over) return events;
    eventSteps(dt);
    cook(dt);
    staff(dt);
    walk(dt);
    if (state.over) return events;
    strike(dt);
    bossSteps(dt);
    if (state.over) return events;
    if (state.exp >= need() && !kings.some((k) => k.done || k.count > 0)) { state.exp -= need(); state.level++; state.pick = deal(); if (state.pick.length) say('level', { level: state.level }); else state.pick = null; }
    else if (state.extra > 0 && !kings.some((k) => k.done || k.count > 0)) { state.extra--; state.pick = deal(); if (state.pick.length) say('level', { level: state.level, extra: true }); else state.pick = null; }
    return events;
  }
  return {
    state, step, take, useUlt, need, cam,
    /** The finger is here. tap: it has just come down; on a boss who is about to do something it makes the dishes hurry. */
    aim(x, y, tap = false) { state.aim = { x, y, t: state.t }; state.aim.hits = !!marked(); if (tap) flick(); if (tap && kings.some((k) => k.count > 0 && hypot(k.x - x, k.y - y) < 3.4)) for (const d of main) d.cook = min(1, d.cook + 0.18); },
    give: (n) => { state.exp += n; },
    /** The player goes: what was sent counts. */
    close() { finish(false); },
    result() {
      const { over, rep: left, full, sent, best, late, bosses, level, wave, fused } = state, total = main.reduce((sum, d) => sum + d.dealt, 0) || 1;
      return { stage, won: !!over?.won, stars: over?.stars ?? 0, rep: round(left), full: round(full), sent, best, late, bosses, level, fused, rounds: over?.won ? waves : max(0, wave - 1), of: waves, seconds: round(state.t), counter: sold.counter, orders: sold.orders, tips: sold.tips, dealt: main.map((d) => ({ id: d.id, share: d.dealt / total, cards: d.cards, called: d.called ?? null, sent: d.sent })) };
    },
  };
}
