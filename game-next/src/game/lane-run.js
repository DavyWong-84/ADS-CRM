// One run of 外卖守店 2.0, without a screen: createLane() is a state and step(dt), like guard-run.js. The monsters come down the
// road in loose heaps, everybody of a kind at the same pace; the dishes on the counter fly out by themselves, each as far as it
// goes and never further; with every level the player takes one card of three, and a dish that has had enough of them evolves.
// The numbers are in lane-data.js, what the monsters can do in foes.js and guard-data.js.
import { LANE, PLATES, HERO, KINS, CARDS, SHOP_CARDS, SHOP_BY, ODDS, EVOLUTIONS, HARDER, BIG, FEAR, HEAT, SIGNED, outAt, wavesAt, toughAt } from './lane-data.js';
import { KINDS, FOES, FORCE, BOSS, SKILLS, ULTS, ULT, REST, HIGH, bitten, attackAt, forceAt, pairAt, bossesAt, elitesAt, eliteKinds, eliteOf, traitOf, WEAK, THEFT } from './guard-data.js';
import { dice } from './guard-run.js';

const { PI, sin, cos, min, max, abs, floor, hypot, round } = Math, PI2 = PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => min(b, max(a, x));
const SPLASH = 0.5, TICK = 0.5, AFAR_AT = 80, HOVER = 3.2;

/**
 * @param {object} how
 *  stage; menu: [{ id, price, hit, up }] the attacks that go along, 飞饼 first (hit: what its own level and the staff give it, 1 is nothing; up: what it has learned, guard.js strikeUp); kin: { one: 1.2 } how much the aid dishes do for each family, own: { ice: true } who has his own benefit
 *  force: { hit, guard, cut, crit, hurt, boss } and rep; skills: [{ id, grade, more }] at most two, of S and higher; hero: whose 大招; lead: leadIn of the level; seed; tough, attack, waves: instead of what the stage has (tools)
 */
export function createLane({ stage, menu, kin = {}, own = {}, force = forceAt(stage), rep = force.trust, skills = [], hero = null, lead = 1, seed = 1, tough = toughAt(stage), attack = attackAt(stage), waves = wavesAt(stage), bosses = bossesAt(stage), gold = LANE.gold }) {
  const roll = dice(seed * 7919 + stage), pickOne = (list) => list[floor(roll() * list.length)], top = LANE.levels[waves], strong = (force.hit / FORCE.hit) * lead;
  const chief = skills.slice(0, 2).find(({ grade }) => grade >= HIGH), master = SIGNED[chief?.id], starry = 1 + (chief?.more ?? 0);      // his 拿手菜, and what his stars add to it
  const plate = ({ id, price, hit = 1, up = {} }, i) => {
    const p = PLATES[id], family = (kin[p.kin] ?? 1) * (kin.all ?? 1) * (master?.kin === p.kin ? 1 + SIGNED.more * starry : 1), has = !!own[p.kin], d = {
      ...p, id, price, slot: i, hit: p.hit * strong * hit * family, burn: (p.burn ?? 0) * strong * hit * family, up: 0, per: 0, less: 1, free: has && (p.kin === 'one' || p.kin === 'bolt'), n: 1, again: 0, through: p.through ?? 0, walls: 0, pop: 0, popR: 2.2, split: 0, light: 0, lit: 0,
      slow: (p.slow ?? 0) + (p.kin === 'ice' && has ? 0.5 : 0), chill: 0.5, stun: 0, longer: p.kin === 'ice' && has ? 0.5 : 0, push: p.kin === 'many' && has ? 0.4 : 0, zap: 0, on: 0, burst: 0, slap: 0, sparks: 0, pool: 0, arcs: p.arcs ?? 0, twice: 0, gust: 1, fat: p.fat ?? 1, bite: 0, R: (p.R ?? 1) * (p.kin === 'fire' && has ? 1.2 : 1), stay: p.stay ?? 0, long: p.long ?? 0, pull: p.pull ?? 0,
      shut: up.shut ?? [], lure: up.lure ?? 1, gifts: up.gifts ?? 0, luck: up.gold ?? 0, crit: (p.crit ?? 0.05) + (force.crit ?? 0) + (up.crit ?? 0), hurt: LANE.crit + (force.hurt ?? 0) + (own.all ? 0.25 : 0), quick: p.kin === 'wind' && has ? 0.2 : 0, cards: 0, had: {}, evo: 0, looks: [], left: 0.8 + i * 0.5, cook: 0, dealt: 0, sent: 0, off: 0, sure: 0, often: 1, tally: 0,
    };
    if (master?.dish === id) for (const [key, by] of Object.entries(master.add)) if (key === 'sure') { d.sure = by; d.often = starry; } else d[key] += by * starry;
    return d;
  };
  const all = menu.map(plate), dishes = all.filter(({ id }) => id === HERO), pool = all.filter(({ id }) => id !== HERO), HAND = { id: null, hit: 60 * strong, crit: 0, hurt: 1, dealt: 0, sent: 0, less: 1, up: 0, per: 0, cards: 0, price: 6, hand: true };
  const crew = skills.slice(0, 2).map(({ id, grade, more = 0 }, i) => { const { every, by, many } = SKILLS[id]; return { id, grade, every, by: by[grade] * (1 + more), more, many: many?.[grade] ?? 999, left: 8 + i * 4, used: 0 }; });
  const state = {
    lane: true, stage, t: 0, wave: 0, waves, level: 1, exp: 0, rep, full: rep, sent: 0, late: 0, bosses: 0, combo: 0, best: 0, shop: 0, lives: 0, had: {}, dishes, pool, all, crew, mons: [], kings: [], shots: [], fields: [], missiles: [],
    ult: hero ? { ...ULTS[hero], left: ULT.first, every: ULT.every, used: 0 } : null, still: 0, more: 0, crazy: 0, hall: 0, scatter: 0, pays: 0, richer: 0, damp: 0, stop: 0, aim: null, pick: null, reel: null, over: null, shake: 0, need: 1, extra: 0, pair: [],
  };
  const { mons, kings, shots, fields } = state, sold = { counter: 0, orders: 0, tips: 0 }, taken = { away: 0, lost: 0 };      // taken: what thieves carry, and what is gone for good
  let events = [], told = [], ids = 0, next = 0, rest = 0.6, open = pool.length > 0;
  const say = (type, data) => { events.push(data ? { type, ...data } : { type }); };

  /* ------------------------------------------------- how many come, and when */
  const far = (w) => max(0, w - 1) / (waves - 1), harder = (w) => 1 + HARDER[waves].by * far(w) ** HARDER[waves].bend, share = (w) => lerp(LANE.first, LANE.last[waves], far(w) ** LANE.bend);
  const elites = Array.from({ length: elitesAt(stage) }, (_, i) => ({ at: 2 + floor(((i + roll()) / elitesAt(stage)) * (waves - 1)), kind: pickOne(eliteKinds(stage)) }));
  // a level costs what comes in its stretch of the evening: the first ones soon, the last one before the last wave is over
  const upTo = (w) => { let sum = 0; for (let i = 1; i <= waves; i++) sum += share(i) * clamp(w - i + 1, 0, 1); return sum; }, at = (i) => waves * (0.93 * (i / top) ** 0.88);
  const steps = Array.from({ length: top }, (_, i) => max(1.5, upTo(at(i + 1)) - (i ? upTo(at(i)) : 0)));
  state.need = steps[0];
  const comers = bosses.map((one) => ({ ...one }));
  /** Who comes in a wave, when and where: heaps of one to five, thin here and thick there; nobody ever stands in a row. */
  function muster(w) {
    const list = [], pair = state.pair, kindNow = () => { let x = roll(); for (const [kind, part] of pair) if ((x -= part) < 0) return kind; return pair[0][0]; };
    let left = round(share(w)); const mids = [], span = LANE.beat * LANE.pack.late;
    while (left > 0) {
      const n = min(left, 1 + floor(roll() * LANE.pack.most)), kind = kindNow(); left -= n;
      // the middle of a heap: where the last few were not
      let mid = null, best = -1; for (let i = 0; i < 4; i++) { const x = (roll() * 2 - 1) * LANE.half * 0.86, t = roll() ** 1.15 * span, by = mids.reduce((d, m) => min(d, hypot(m.x - x, (m.t - t) * LANE.pace)), 99); if (by > best) { best = by; mid = { x, t }; } }
      mids.push(mid);
      for (let i = 0; i < n; i++) {
        let x = 0, t = 0; for (let tries = 0; tries < 8; tries++) { x = clamp(mid.x + (n > 1 ? (roll() + roll() - 1) * LANE.pack.wide * 0.8 : 0), -LANE.half, LANE.half); t = max(0, mid.t + (n > 1 ? roll() * LANE.pack.deep : 0)); if (!list.some((o) => hypot(o.x - x, (o.t - t) * LANE.pace) < LANE.pack.near)) break; }
        list.push({ kind: n > 2 && roll() < 0.22 ? kindNow() : kind, x, t });
      }
    }
    for (const one of elites) if (one.at === w) list.push({ kind: one.kind, look: pair[0][0], x: (roll() * 2 - 1) * LANE.half * 0.6, t: roll() * span * 0.6 });
    return list.sort((a, b) => a.t - b.t);
  }
  let waiting = [], since = 0;
  const canOf = (kind, look) => (KINDS[kind].elite && look ? { ...KINDS[kind], ...eliteOf(look) } : KINDS[kind]);
  function come(kind, { x = 0, y = LANE.from, look = null, called = false } = {}) {
    if (called && mons.length >= LANE.crowd - 8) return {};      // nobody is called onto a full road
    const K = canOf(kind, look), life = 60 * K.life * tough * harder(max(1, state.wave)) * (K.rises ? 0.7 : 1);
    const m = { id: ++ids, kind, look: look ?? (FOES[kind] ? kind : null), K, x, y, big: K.size * (KINDS[kind].elite ? 1.12 : 1), v: LANE.pace * (1 + (K.pace - 1) * LANE.spread), hp: life, full: life, film: K.film ?? 0, born: 0, step: roll() * 4, white: 0, back: 0, slow: 0, chill: 1, stun: 0, rest: 0, fire: null, air: !!K.flies, bite: LANE.knock.first, depth: 0, seen: -9, called, stand: null, fear: [FEAR[(FOES[kind] ?? FOES[look])?.fears]] };
    if (K.far) { m.stand = outAt(AFAR_AT - 10 + roll() * 10); m.wait = 1.2; m.left = 6; }
    if (K.calls) { m.calls = 3; m.call = 5; }
    m.exp = called ? 0 : K.elite ? 6 : 1; mons.push(m); all_ = null;
    return m;
  }
  function crown(one) {      // a boss walks down the middle; two of them walk side by side
    const can = traitOf(one) ?? {}, life = 60 * BIG.life[one.size - 1] * (one.part ?? 1) * tough * harder(max(1, state.wave)), k = { ...one, id: ++ids, boss: true, can, K: { skin: can.skin, rage: can.rage }, film: can.film ?? 0, at_: 0.7, fear: (one.fears ?? []).map((word) => FEAR[word]), x: one.part ? (one.far ? 7 : -7) : one.far ? 6 : 0, y: LANE.from, big: one.size === 2 ? 4.4 : 2.7, wide: one.size === 2 ? 6 : 3.6, v: BIG.pace[one.size - 1] * LANE.pace, hp: life, full: life, born: 0, step: 0, white: 0, back: 0, slow: 0, chill: 1, stun: 0, rest: 0, fire: null, bite: 1.2, count: 0, taps: 0, wait: 6, down: 0, risen: one.size < 2, seen: -9 };
    kings.push(k); all_ = null; say('boss', { boss: k }); return k;
  }
  function spawn(dt) {
    since += dt;
    while (waiting.length && waiting[0].t <= since && mons.length < LANE.crowd) { const { kind, x, look } = waiting.shift(); come(kind, { x, look }); }
    const none = !mons.length && !kings.length && !waiting.length;
    if (state.wave >= waves) { if (none && !comers.length && !state.pick && !state.reel) finish(true); return; }
    rest -= dt; if (none && state.wave > 0) rest = min(rest, LANE.empty);
    if (rest > 0) return;
    state.wave++; rest = LANE.beat; since = 0; state.pair = pairAt(stage, state.wave, waves); waiting = [...waiting.map((one) => ({ ...one, t: 0 })), ...muster(state.wave)];
    say('wave', { n: state.wave, last: state.wave === waves, fresh: state.pair.map(([id]) => id) });
    for (let i = comers.length - 1; i >= 0; i--) if (comers[i].at <= state.wave) { crown(comers[i]); comers.splice(i, 1); }
  }

  /* ---------------------------------------------------------- what a hit does */
  let all_ = null;        // everybody on the road, until somebody comes or goes
  const out = (m) => m.gone || m.down > 0, there = (m) => !out(m) && m.born > 0.25 && !(m.K.hides && m.y > outAt(LANE.sight)), targets = () => (all_ ??= [...kings, ...mons]), within = (m, d) => m.y < outAt(d.far) + (m.boss ? m.wide * 0.4 : 0.6), girth = (m) => (m.boss ? m.wide * 0.8 : 1.05 * m.big);
  const power = (d) => d.hit * (1 + d.up + d.per * d.cards) * d.less * (1 + state.shop) * (state.more > 0 ? ULTS.mei.by : 1);
  const aimed = (m) => { const a = state.aim; return a && state.t - a.t < LANE.mark.calm && hypot(m.x - a.x, m.y - a.y) < LANE.mark.reach + (m.boss ? 3 : 0); };
  const weakTo = (m, d) => (d.kin && m.fear.includes(d.kin) ? (!m.boss ? WEAK.foe : m.size === 2 ? WEAK.big : WEAK.small) : 1);
  /** One touch of a dish; k: what part of its attack. */
  function touch(m, d, k = 1, { soft = false, plain = false } = {}) {
    if (!there(m)) return;
    if (d.low && m.air) return;
    if (m.film > 0 && !soft) { m.film--; m.white = 0.1; say('film', { x: m.x, y: m.y, big: m.big, gone: m.film === 0 }); return; }
    const crit = !soft && (roll() < d.crit || state.hall > 0 || (d.sure > 0 && !plain && (d.tally += d.often) >= d.sure - 1e-6 && (d.tally -= d.sure, true))); let n = power(d) * k * (0.92 + roll() * 0.16) * (crit ? d.hurt : 1) * (aimed(m) ? LANE.mark.aimed : 1) * weakTo(m, d);
    if (m.boss) n *= (d.stay ? LANE.broad : 1) * (1 + (force.boss ?? 0)) * (m.shield > 0 ? 0.35 : 1) * (m.hide > 0 ? 0 : 1);
    if (m.K.skin) n = min(n, m.full * m.K.skin);
    wound(m, n, d, crit, soft);
    if (plain || soft || !there(m)) return;
    if (d.burn > 0) light(m, d, d.burn, d.long); if (d.light > 0) light(m, d, d.hit * d.light, d.lit);
    if (d.slow > 0) chill(m, d.slow, d.chill); if (d.stun > 0) daze(m, d.stun + d.longer, d); if (d.push > 0) push(m, d.push);
  }
  function wound(m, n, d, crit = false, soft = false) {
    if (n <= 0 || out(m)) return;
    d.dealt += min(n, m.hp); m.hp -= n; m.seen = state.t; if (!soft) m.white = 0.1;
    say('hit', { x: m.x, y: m.y, big: m.big, n: round(n), crit, soft, by: d.id, boss: m.boss, air: m.air, weak: weakTo(m, d) > 1 });
    if (m.hp <= 0) fell(m, d); else if (!soft && !m.boss) m.back = max(m.back, 0.08);
    if (out(m)) return;
    if (m.boss && m.can.blinks && m.hp < m.full * m.at_) { m.at_ -= 0.3; m.y = max(LANE.door + 8, m.y - m.can.blinks * 1.6); say('blink', { x: m.x, y: m.y, big: m.big }); }
    else if (!m.boss && m.K.blinks && !m.blinked && !(m.loot >= 0) && m.y > LANE.door + 9) { m.blinked = true; m.y -= m.K.blinks * 1.6; say('blink', { x: m.x, y: m.y, big: m.big }); }
  }
  function fell(m, d) {
    if ((m.K.rises || (m.boss && !m.risen)) && !m.up) { m.up = true; m.risen = true; m.down = m.boss ? 2.2 : 1.6; m.fire = null; m.stun = m.slow = 0; m.count = 0; say('falls', { x: m.x, y: m.y, big: m.big, boss: m.boss }); return; }
    m.gone = true; d.sent++; state.sent++; state.combo++; state.best = max(state.best, state.combo);
    if (m.boss) { state.bosses++; if (m.size === 1) state.extra++; sold.counter += d.price * 12; sold.orders += 6; say('felled', { x: m.x, y: m.y, boss: m }); for (let i = 0; i < (m.can.splits ?? 0); i++) come('mini', { x: clamp(m.x + (i - (m.can.splits - 1) / 2) * 1.7, -LANE.half, LANE.half), y: m.y + (i % 3) * 1.3, look: state.pair[0][0], called: true }).born = 0.3; return; }
    if (m.loot >= 0) { sold.counter += m.loot; taken.away -= m.loot; }
    state.exp += m.exp; if (!m.called) { sold.counter += d.price * m.K.pays; sold.orders += m.K.pays; sold.tips += d.price * m.K.pays * ((state.scatter > 0 ? state.richer : 0) + (state.pays > 0 ? 0.3 : 0)); }
    say('done', { x: m.x, y: m.y, look: m.look, kind: m.kind, big: m.big, air: m.air });
    if (m.fire?.d.burst > 0 && m.fire.d.kin === 'fire') blast(m.x, m.y, 2.4, m.fire.d, m.fire.d.burst, m); else if (d.burst > 0 && d.kin === 'many') blast(m.x, m.y, 2.6, d, d.burst * 3, m);
    if (m.K.splits) for (let i = 0; i < m.K.splits; i++) come('mini', { x: clamp(m.x + (i - (m.K.splits - 1) / 2) * 2, -LANE.half, LANE.half), y: m.y + (i % 2) * 1.2, look: m.look, called: true }).born = 0.3;
  }
  /** Everybody round a place. */
  function blast(x, y, R, d, k, but = null, how = null) { say('burst', { x, y, R, by: d.id, kin: d.kin }); for (const m of targets()) if (m !== but && there(m) && hypot(m.x - x, m.y - y) < R + girth(m) * SPLASH) touch(m, d, k, how ?? { plain: true }); }
  const light = (m, d, by, long) => { const f = m.fire; if (f && f.by > by) { f.left = max(f.left, long); return; } m.fire = { d, by, left: long, tick: f?.tick ?? TICK }; };
  const chill = (m, secs, to) => { if (m.K.cool || (m.boss && m.size === 2 && stage >= 50)) return; m.slow = max(m.slow, m.boss ? secs * 0.4 : secs); m.chill = m.boss ? max(0.7, to) : min(m.slow > 0 ? m.chill : 1, to); };
  const daze = (m, secs, d = null, whole = false) => { if (m.rest > state.t || m.K.cool || (m.boss && stage >= 50)) return; const long = m.boss && !whole ? secs * 0.3 : secs; m.stun = long; m.rest = state.t + long + REST * 0.8; m.frost = d?.kin === 'ice'; if (d?.bite > 0) light(m, d, d.hit * d.bite, long); };
  const push = (m, by) => { if (m.K.cool || (m.pushed ?? -9) > state.t - 1.2) return; m.pushed = state.t; m.shove = (m.shove ?? 0) + (m.boss ? by * 0.25 : by) * 1.6; };

  /* ------------------------------------------------------------ the counter */
  const hasDoor = (y) => y <= LANE.door + 0.4;
  /** Who comes first: those nearest to the door; whom the finger marks before all others; a boss counts as one a little further away. */
  const closest = (d, n, not = []) => targets().filter((m) => there(m) && within(m, d) && !(d.low && m.air) && !not.includes(m)).map((m) => [m.y + (m.boss ? 3 : 0) - (aimed(m) ? 60 : 0), m]).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, m]) => m);
  /** The middle of the thickest heap within its reach, the nearer ones count more. */
  function heap(d, R, not = []) {
    let best = null, top = 0; const list = targets().filter((m) => there(m) && within(m, d) && !(d.low && m.air)), leave = max(1, floor(list.length / 40));
    for (let i = 0; i < list.length; i += leave) { const m = list[i]; if (not.some((o) => hypot(o.x - m.x, o.y - m.y) < R * 1.1)) continue; let s = 0; for (const o of list) if (hypot(o.x - m.x, o.y - m.y) < R) s += (o.boss ? 5 : 1) * (1.6 - (o.y - LANE.door) / 90) * (aimed(o) ? 4 : 1); if (s > top) { top = s; best = m; } }
    return best;
  }
  /** Where to send something that goes through: the line with the most of them on it, those near the door first; the next line takes others. */
  function along(d, x, y, done) {
    const list = targets().filter((m) => there(m) && within(m, d) && !(d.low && m.air)).sort((a, b) => a.y - b.y); if (!list.length) return null;
    const wide = (m) => girth(m) * 1.15 * d.fat + 0.5, worth = (m) => (m.boss ? 3 : 1) * (1.6 - (m.y - LANE.door) / 60) * (aimed(m) ? 5 : 1) * (done.has(m.id) ? 0.25 : 1); let top = 0, best = null, hit = [];
    for (let i = 0; i < list.length; i += max(1, floor(list.length / 18))) {
      const to = list[i], far = hypot(to.x - x, to.y - y) || 1, u = (to.x - x) / far, v = (to.y - y) / far, on = list.filter((m) => abs((m.x - x) * v - (m.y - y) * u) < wide(m) && (m.x - x) * u + (m.y - y) * v > 0).slice(0, d.through + 1), sum = on.reduce((s, m) => s + worth(m), 0);
      if (sum > top) { top = sum; best = Math.atan2(v, u); hit = on; }
    }
    for (const m of hit) done.add(m.id); return best;
  }
  const from = (d) => (d.id === HERO ? LANE.hero : [LANE.fires[dishes.filter(({ id }) => id !== HERO).indexOf(d)] ?? 0, LANE.shelf]);
  const add = (shot) => { shots.push({ id: ++ids, t: 0, on: new Set(), delay: 0, ...shot }); };
  function send(d) {
    const [x, y] = from(d); let any = false;
    const put = (j, f) => { if (j) state.shots.push({ later: j * 0.2, d, f }); else f(); };
    d.off = 0.45; d.sent_ = state.t; say('send', { id: d.id, mode: d.mode, x, y });
    for (let j = 0; j <= d.again; j++) put(j, () => {
      if (d.mode === 'bread') { const [to] = closest(d, 1); if (!to) return; const t = hypot(to.x - x, to.y - y) / 44, a = Math.atan2(to.y - to.v * (to.stun > 0 ? 0 : t) - y, to.x - x); for (let i = 0; i < d.n; i++) { const b = a + (i - (d.n - 1) / 2) * 0.13; add({ mode: 'bread', d, x, y, vx: cos(b) * 44, vy: sin(b) * 44, left: d.through, walls: d.walls, k: 1 }); } }
      else if (d.mode === 'fling') { for (const to of closest(d, d.n)) add({ mode: 'fling', d, x, y, to, k: 1, on_: d.on ? 3 : 0 }); }
      else if (d.mode === 'lance') { const done = new Set(); for (let i = 0; i < d.n; i++) { const a = along(d, x, y, done); if (a === null) break; add({ mode: 'lance', d, x, y, vx: cos(a) * 38, vy: sin(a) * 38, left: d.through, walls: d.walls, k: 1 }); } }
      else if (d.mode === 'blast') { const to = heap(d, d.R); if (to) add({ mode: 'blast', d, x, y, x0: x, y0: y, x1: to.x, y1: max(LANE.door, to.y - to.v * 0.6), T: 0.72, k: 1 }); }
      else if (d.mode === 'flip') { const done = []; for (let i = 0; i < d.n; i++) { const to = heap(d, d.R, done); if (!to) break; done.push(to); add({ mode: 'flip', d, x, y, x0: x, y0: y, x1: to.x, y1: max(LANE.door + 1, to.y - to.v * 0.9), T: 0.6, k: 1 }); } }
      else if (d.mode === 'twist') { const done = []; for (let i = 0; i < d.n; i++) { const to = heap(d, d.R, done) ?? done[0]; if (!to) break; done.push(to); fields.push({ id: ++ids, mode: 'twist', d, x: to.x + (i ? roll() * 6 - 3 : 0), y: max(LANE.door + 2, to.y - 3), R: d.R, t: 0, T: d.stay, tick: 0, k: 1, more: d.twice }); } }
      else if (d.mode === 'bolt') strikeOne(d, (d.leap ?? 0) + (d.on ? 2 : 0));
    });
    any = true; return any;
  }
  /** 参巴虾: down on the one with the most life left near the door. */
  function strikeOne(d, more, at = null, k = 1) {
    const list = targets().filter((m) => there(m) && within(m, d) && (!at || hypot(m.x - at.x, m.y - at.y) < 14)); let to = null, top = -1;
    for (const m of list) { const by = (m.boss ? 1.4 : 1) * min(m.hp, power(d) * 1.2) * (1.7 - (m.y - LANE.door) / 40) * (aimed(m) ? 5 : 1); if (by > top) { top = by; to = m; } }
    if (!to) return;
    const { x, y } = to; say('bolt', { x, y, by: d.id, air: to.air, big: to.big }); touch(to, d, k);
    if (d.pop > 0) blast(x, y, d.popR, d, d.pop * k, to);
    if (d.pool > 0) fields.push({ id: ++ids, mode: 'spark', d, x, y, R: d.popR, t: 0, T: d.pool, tick: 0, k: 0.22 });
    if (d.arcs > 0) { const near = targets().filter((m) => m !== to && there(m)).map((m) => [hypot(m.x - x, m.y - y), m]).filter(([by]) => by < 7).sort((a, b) => a[0] - b[0]).slice(0, floor(d.arcs) + (d.arcs % 1 > 1e-6 && roll() < d.arcs % 1 ? 1 : 0)); for (const [, m] of near) { say('arc', { x, y, to: [m.x, m.y] }); touch(m, d, 0.35 * k, { plain: true }); } }
    if (more > 0 && to.gone) strikeOne(d, more - 1, { x, y }, k * 0.8);
  }
  const haste = () => (state.crazy > 0 ? ULTS.chen.by : 1) * (state.hall > 0 ? 2 : 1) * (state.damp > 0 ? 0.5 : 1);
  function cook(dt) {
    if (state.stop > 0) return;
    for (const d of dishes) {
      d.off = max(0, d.off - dt); if (d.lock > 0) { d.lock -= dt; continue; }
      const every = max(0.35, d.every - d.quick); d.left -= dt * haste(); d.cook = clamp(1 - d.left / every, 0, 1);
      if (d.left > 0) continue;
      if (!targets().some((m) => there(m) && within(m, d) && !(d.low && m.air))) { d.left = 0; continue; }
      d.left = every; send(d);
    }
  }
  function land(h) {
    const { d } = h, x = h.x1 ?? h.x, y = h.y1 ?? h.y;
    if (h.mode === 'blast') {
      blast(x, y, d.R, d, h.k, null, {});
      if (d.pool > 0) fields.push({ id: ++ids, mode: 'fire', d, x, y, R: d.R, t: 0, T: d.pool, tick: 0.3, k: 0.22 });
      if (d.sparks > 0 && !h.small) for (let i = 0; i < d.sparks; i++) { const a = roll() * PI2, r = 4 + roll() * 3; add({ mode: 'blast', small: true, d: { ...d, R: 1.7, sparks: 0, pool: 0, get dealt() { return d.dealt; }, set dealt(v) { d.dealt = v; }, get sent() { return d.sent; }, set sent(v) { d.sent = v; } }, x, y, x0: x, y0: y, x1: clamp(x + cos(a) * r, -LANE.half, LANE.half), y1: max(LANE.door, y + sin(a) * r), T: 0.45, k: 0.3 }); }
    } else if (h.mode === 'flip') { say('burst', { x, y, R: d.R, by: d.id, kin: d.kin, flat: true }); if (d.slap > 0) blast(x, y, d.R, d, d.slap, null, {}); fields.push({ id: ++ids, mode: 'flip', d, x, y, R: d.R, t: 0, T: d.stay, tick: 0, k: 1 }); }
  }
  function strike(dt) {
    for (const h of [...shots]) {
      if (h.f) { if ((h.later -= dt) <= 0) { h.gone = true; h.f(); } continue; }
      const { d } = h; h.t += dt;
      if (h.x1 !== undefined) { const q = min(1, h.t / h.T); h.x = lerp(h.x0, h.x1, q); h.y = lerp(h.y0, h.y1, q); h.z = sin(q * PI) * (h.small ? 2.4 : 6); if (q >= 1) { h.gone = true; land(h); } continue; }
      if (h.mode === 'fling') {
        if (!there(h.to)) { const [to] = closest(d, 1); if (!to) { h.gone = true; continue; } h.to = to; }
        const a = Math.atan2(h.to.y - h.y, h.to.x - h.x), by = 46 * dt; h.a = a;
        if (hypot(h.to.x - h.x, h.to.y - h.y) > by + girth(h.to) * 0.5) { h.x += cos(a) * by; h.y += sin(a) * by; continue; }
        const to = h.to; h.gone = true; say('land', { x: to.x, y: to.y, by: d.id }); touch(to, d, h.k); if (d.pop > 0) blast(to.x, to.y, d.popR, d, d.pop * h.k, to);
        if (h.on_ > 0 && to.gone) { const [on] = closest(d, 1, [to]); if (on) add({ mode: 'fling', d, x: to.x, y: to.y, to: on, k: h.k * 0.85, on_: h.on_ - 1 }); }
        continue;
      }
      h.x += h.vx * dt; h.y += h.vy * dt; h.a = Math.atan2(h.vy, h.vx);
      if (abs(h.x) > LANE.wall && h.walls > 0 && h.x * h.vx > 0) { h.walls--; h.vx *= -1; h.on.clear(); say('wall', { x: h.x, y: h.y, by: d.id }); }
      if (h.y > outAt(d.far) + 1 || abs(h.x) > 24 || h.y < LANE.shelf - 14 || h.t > 4) { h.gone = true; continue; }
      if (h.y < LANE.door - 1.5) continue;
      for (const m of targets()) {
        if (h.on.has(m.id) || !there(m) || hypot(m.x - h.x, m.y - h.y) > girth(m) * (h.mode === 'lance' ? 1.15 * d.fat : 1) + 0.5) continue;
        h.on.add(m.id); const { x, y } = m; say('land', { x, y, by: d.id }); touch(m, d, h.k); if (d.zap > 0) { const o = targets().filter((o_) => o_ !== m && there(o_)).map((o_) => [hypot(o_.x - x, o_.y - y), o_]).sort((p, q) => p[0] - q[0])[0]; if (o && o[0] < 6) { say('arc', { x, y, to: [o[1].x, o[1].y] }); touch(o[1], d, d.zap, { plain: true }); } }
        if (h.mode === 'bread') { if (d.pop > 0) blast(x, y, d.popR, d, d.pop * h.k, m); if (d.split > 0 && !h.part) for (let i = 0; i < d.split; i++) { const b = h.a + (i - (d.split - 1) / 2) * 0.7; add({ mode: 'bread', part: true, d, x, y, vx: cos(b) * 38, vy: sin(b) * 38, left: 0, walls: d.walls, k: h.k * 0.5, on: new Set([m.id]) }); } }
        if (h.left-- <= 0) { h.gone = true; break; }
      }
    }
    for (let i = shots.length - 1; i >= 0; i--) if (shots[i].gone) shots.splice(i, 1);
    for (const f of fields) {
      f.t += dt; const { d } = f;
      if (f.mode === 'twist') { f.y += 1.5 * d.gust * dt; f.x += sin(f.t * 1.7 + f.id) * 1.6 * dt; for (const m of mons) { const far_ = hypot(m.x - f.x, m.y - f.y); if (there(m) && !m.K.cool && !(m.loose > state.t) && far_ < f.R * 2.1 && far_ > 0.5 + (m.id % 8) * 0.28) { if ((m.held = (m.held ?? 0) + dt) > LANE.whirl.hold) { m.held = 0; m.loose = state.t + LANE.whirl.free; } const by = (d.pull * dt * (1.3 - far_ / (f.R * 2.4))) / far_; m.x += (f.x - m.x) * by; m.y += (f.y - m.y) * by; } } }
      if ((f.tick -= dt) <= 0) { f.tick += TICK; for (const m of targets()) if (there(m) && hypot(m.x - f.x, m.y - f.y) < f.R + girth(m) * SPLASH && !(f.mode !== 'twist' && m.air)) touch(m, d, f.k, f.mode === 'fire' || f.mode === 'spark' ? { plain: true } : {}); }
      if (f.t >= f.T) { f.gone = true; if (f.more > 0) { const to = heap(d, d.R); if (to) fields.push({ ...f, id: ++ids, x: to.x, y: max(LANE.door + 2, to.y - 3), t: 0, tick: 0, more: 0, gone: false }); } }
    }
    for (let i = fields.length - 1; i >= 0; i--) if (fields[i].gone) fields.splice(i, 1);
  }

  /* ---------------------------------------------------------------- the road */
  function lose(n, how) {
    if (state.safe > 0) return;
    state.rep = max(0, state.rep - n); state.hurtAt = state.t; say(how, { n: round(n) });
    if (state.rep > 0) return;
    if (state.lives > 0) { state.lives--; state.rep = state.full * SHOP_BY.life; say('life'); for (const m of mons) m.shove = (m.shove ?? 0) + 9; return; }
    finish(false);
  }
  const bitesOf = (late) => bitten(attack * late, force);
  function burnt(m, dt) { const f = m.fire; if (!f) return; f.left -= dt; if ((f.tick -= dt) <= 0) { f.tick = TICK; wound(m, f.by * (1 + f.d.up * 0.5) * f.d.less * (1 + state.shop) * TICK * weakTo(m, f.d), f.d, false, 'fire'); } if (f.left <= 0) m.fire = null; }
  /** Pace of somebody at this moment: 0 when he cannot walk. */
  const paceOf = (m) => (m.stun > 0 || state.still > 0 || state.scatter > 0 ? 0 : m.v * (m.slow > 0 ? m.chill : 1) * (m.K.rage ? 1 + m.K.rage * 0.4 * (1 - m.hp / m.full) : 1));
  function walk(dt) {
    let doors = null;
    for (const m of [...mons]) {
      m.born += dt; m.white = max(0, m.white - dt); m.back = max(0, m.back - dt);
      if (m.down > 0) { if ((m.down -= dt) <= 0) { m.hp = m.full * 0.55; say('rises', { x: m.x, y: m.y, big: m.big }); } continue; }
      burnt(m, dt); if (out(m)) continue;
      const pace = paceOf(m); m.stun = max(0, m.stun - dt); m.slow = max(0, m.slow - dt);
      if (m.shove > 0) { const by = min(m.shove, 14 * dt); m.shove -= by; m.y = min(LANE.from, m.y + by); m.at = false; continue; }
      if (m.K.mends && !(state.wave >= waves && since > 45) && (m.mend = (m.mend ?? 1) - dt) <= 0) { m.mend = 1; for (const o of mons) if (o !== m && there(o) && (o.mended ?? -9) < state.t - 0.9 && hypot(o.x - m.x, o.y - m.y) < 5) { o.mended = state.t; o.hp = min(o.full, o.hp + o.full * m.K.mends); } }        // one healer at a time: a heap of them must not keep itself alive for ever
      if (m.K.calls && m.calls > 0 && m.y < 24 && (m.call -= dt) <= 0) { m.calls--; m.call = 7; say('call', { x: m.x, y: m.y }); for (let i = 0; i < m.K.calls; i++) come(m.K.crew ?? m.kind, { x: clamp(m.x + (i ? 2.4 : -2.4), -LANE.half, LANE.half), y: m.y + 0.6, called: true }); }
      if (m.loot >= 0) { m.y += pace * THEFT.by * dt; m.step += dt * pace * 1.5; if (m.y > LANE.from) { m.gone = true; taken.away -= m.loot; taken.lost += m.loot; } continue; }      // off with the coins
      if (m.stand !== null && m.y <= m.stand && m.left > 0) { m.step += dt * 0.8; if (pace > 0 && (m.wait -= dt) <= 0) { m.wait = 3.6; m.left--; state.missiles.push({ x: m.x, y: m.y, t: 0, T: 0.9, what: m.K.throws, n: bitesOf(m.K.late) * LANE.thrown, freezes: m.K.freezes }); say('throw', { x: m.x, y: m.y, what: m.K.throws }); } continue; }
      // at the door they stand behind each other where it is full
      if (!m.at && m.y <= LANE.door + 8) { doors ??= mons.filter((o) => o.at && !out(o)); const before = doors.filter((o) => abs(o.x - m.x) < 1.9 * max(o.big, m.big)).length; m.stop = LANE.door + min(5, before * 1.5); if (m.y <= m.stop && m.K.steals) { m.loot = max(0, min(sold.counter * THEFT.part, (sold.counter + taken.away + taken.lost) * THEFT.most - taken.away - taken.lost)); sold.counter -= m.loot; taken.away += m.loot; say('steal', { x: m.x, y: m.y }); continue; }
        if (m.y <= m.stop) { m.at = true; m.bite = LANE.knock.first; doors.push(m); say('in', { x: m.x, y: m.y, bang: m.K.bang > 0 }); if (m.K.bang) m.fuse = 1.1; } }
      if (!m.at) { m.y -= pace * dt; m.step += dt * pace * 1.5; continue; }
      if (m.fuse > 0) { if ((m.fuse -= dt) <= 0) { m.gone = true; state.late++; say('bang', { x: m.x, y: m.y }); lose(bitesOf(m.K.bang) * 0.5, 'late'); if (state.over) return; } continue; }
      if (pace <= 0) continue;
      if ((m.bite -= dt) <= 0) { m.bite = LANE.knock.every; m.lunge = 0.25; state.late++; say('knock', { x: m.x, y: m.y }); lose(bitesOf(m.K.late), 'late'); if (state.over) return; }
      if (m.lunge > 0) m.lunge -= dt;
    }
    for (let i = mons.length - 1; i >= 0; i--) if (mons[i].gone) { mons.splice(i, 1); all_ = null; }
    for (const o of state.missiles) if ((o.t += dt) >= o.T) { o.gone = true; say('knock', { x: o.x * 0.2, y: LANE.door, what: o.what }); if (o.freezes && !dishes.some((d) => d.lock > 0)) { const list = dishes.filter(({ id, warm = 0 }) => id !== HERO && warm <= state.t); if (list.length) { const d = pickOne(list); d.lock = LANE.ice.long; d.warm = state.t + LANE.ice.long + LANE.ice.rest; say('ice', { id: d.id }); } } lose(o.n, 'late'); if (state.over) return; }
    if (state.missiles.some((o) => o.gone)) state.missiles = state.missiles.filter((o) => !o.gone);
  }
  /** What a boss does when nobody has broken it off. */
  const ACTS = {
    lock: (n) => { const d = pickOne(dishes); d.lock = n; say('ice', { id: d.id, lock: true }); }, spill: () => { for (const d of dishes) d.left = d.every; }, slow: (n) => { state.damp = n; }, stop: (n) => { state.stop = n; }, strike: (n) => { for (const one of crew) one.left += n; }, ring: (n) => { if (state.ult) state.ult.left += n; },
    call: (n, k) => { for (let i = 0; i < n; i++) come(state.pair[0][0], { x: (roll() * 2 - 1) * LANE.half, y: min(LANE.from, k.y + 2 + roll() * 9), called: true }); }, split: (n, k) => ACTS.call(n, k), rush: () => { for (const m of mons) m.y = max(LANE.door + 2, m.y - 5); }, mend: () => { for (const m of mons) m.hp = m.full; }, buff: () => { for (const m of mons) m.hp = m.full = m.full * 1.4; },
    heal: (by, k) => { k.hp = min(k.full, k.hp + k.full * by); }, roar: (by) => lose(state.full * by, 'bite'), hide: (n, k) => { k.hide = n; }, jump: (n, k) => { k.y = max(LANE.door + 6, k.y - 12); }, shield: (n, k) => { k.shield = n; }, turns: () => {},
  };
  function reign(dt) {
    for (const k of [...kings]) {
      k.born += dt; k.white = max(0, k.white - dt); k.hide = max(0, (k.hide ?? 0) - dt); k.shield = max(0, (k.shield ?? 0) - dt);
      if (k.gone) { kings.splice(kings.indexOf(k), 1); all_ = null; continue; }
      if (k.down > 0) { if ((k.down -= dt) <= 0) { k.hp = k.full * 0.5; say('rises', { x: k.x, y: k.y, big: k.big, boss: true }); } continue; }
      burnt(k, dt); if (k.gone || k.down > 0) continue;
      if (k.can.mends) k.hp = min(k.full, k.hp + k.full * k.can.mends * dt);
      const pace = paceOf(k); k.stun = max(0, k.stun - dt); k.slow = max(0, k.slow - dt);
      if (k.shove > 0) { const by = min(k.shove, 10 * dt); k.shove -= by; k.y = min(LANE.from, k.y + by); k.at = false; }
      const stop = k.far ? outAt(AFAR_AT) : LANE.door + 3.2 + k.wide * 0.4;
      if (k.y > stop) { k.at = false; k.y -= pace * dt; k.step += dt * pace * 1.2; } else if (pace > 0) { if (!k.at) { k.at = true; k.bite = 1; } if ((k.bite -= dt) <= 0) { k.bite = BIG.bite; k.lunge = 0.3; lose(max(bitesOf(5 * k.size), state.full * k.hit * 0.8), 'bite'); if (state.over) return; } }
      if (k.count > 0) {      // about to do something: three taps break it off
        if ((k.count -= dt) <= 0) { k.count = 0; k.wait = BIG.every; const acts = Object.entries(k.act); say('trick', { boss: k }); if (k.act.turns) { k.turn = ((k.turn ?? -1) + 1) % (acts.length - 1); const [what, by] = acts[k.turn]; ACTS[what]?.(by, k); } else for (const [what, by] of acts) ACTS[what]?.(by, k); if (state.over) return; }
      } else if (kings.some((o) => o !== k && o.count > 0)) k.wait = max(k.wait, 1.5);      // of two bosses one after the other
      else if (k.y < 26 && k.stun <= 0 && (k.wait -= dt) <= 0) { k.count = BIG.warn; k.taps = 0; say('warn', { boss: k }); }
    }
  }

  /* ---------------------------------------------------------------- people */
  function useSkill(i) {
    const c = crew[i]; if (!c || c.left > 0 || state.over || state.pick || state.reel) return false;
    const { does } = SKILLS[c.id], all_ = targets().filter(there).sort((a, b) => a.y - b.y), near = does === 'scatter' ? all_ : all_.slice(0, c.many), heat = HEAT[c.id], hurts = heat ? Math.max(...dishes.map(power)) * heat.by[c.grade - 4] * (1 + c.more) / (1 + state.shop) : 0;
    if (!near.length && does !== 'heal') return false;
    c.left = c.every; c.used++;
    if (does === 'slow' || does === 'count') for (const m of near) chill(m, c.by, 0.4);
    if (['stun', 'spark', 'freeze', 'howl', 'chat', 'night'].includes(does)) for (const m of near) { m.rest = 0; daze(m, c.by, null, does === 'chat'); if (does === 'freeze') m.frost = true; }
    if (heat?.long) for (const m of does === 'spark' ? near : all_) light(m, HAND, (m.boss ? hurts * (heat.boss ?? 1) : min(hurts, m.full * (0.35 + (c.grade - 4) * 0.1))) / heat.long, heat.long);
    if (does === 'back') for (const m of near) { m.pushed = -9; push(m, c.by); } if (does === 'lure' || does === 'howl' || does === 'night') for (const m of near) { m.pushed = -9; push(m, does === 'lure' ? c.by * 1.6 : 4); }
    if (does === 'twice') for (let n = max(1, round(c.by)), j = 0; j < n; j++) state.shots.push({ later: j * 0.35, f: () => { for (const d of dishes) send(d); } });
    if (does === 'heal') state.rep = min(state.full, state.rep + state.full * c.by); if (does === 'hall') state.hall = c.by; if (does === 'scatter') { state.scatter = c.by; state.richer = SKILLS[c.id].many[c.grade] - 1; } if (does === 'count') state.pays = c.by;
    if (does === 'durian') for (const m of [...kings, ...mons.filter((o) => there(o)).sort((a, b) => b.hp - a.hp)].slice(0, c.many)) wound(m, hurts * (1 + state.shop), HAND, true);
    told.push({ type: 'skill', who: c, i }); return true;
  }
  function useUlt() {
    const { ult } = state; if (!ult || ult.left > 0 || state.over || state.pick || state.reel) return false;
    ult.left = ult.every; ult.used++; told.push({ type: 'ult', ult });
    if (ult.does === 'fan') state.crazy = ult.long; if (ult.does === 'time') state.still = ult.long; if (ult.does === 'more') state.more = ult.long;
    if (ult.does === 'swift') for (const m of targets().filter(there).sort((a, b) => a.y - b.y).slice(0, 14)) wound(m, HAND.hit * ult.by, HAND, true);
    return true;
  }

  /* ----------------------------------------------------------------- cards */
  const can = (d, card) => (d.had[card.id] ?? 0) < card.most && !d.shut.includes(card.id) && (!card.after || d.had[card.after]) && !(card.with && !(dishes.some(({ id }) => id === card.with) && !['hot', 'cold', 'zap'].some((id) => d.had[id])));
  const ripe = (d) => d.evo < 2 && d.cards + 1 >= LANE.evolves[d.evo];
  /** What a card says: an attack with +1 costs something, unless the family pays nothing for it. */
  const told_ = (d, card) => ({ from: 'dish', dish: d.id, id: card.id, name: card.name, say: card.say, less: card.less < 1 && !d.free ? round((card.less - 1) * 100) : 0, rare: card.rare, ripe: ripe(d), count: d.cards + 1, goal: LANE.evolves[d.evo] ?? null });
  const joins = (d) => ({ from: 'join', dish: d.id, id: 'join', name: PLATES[d.id].name, kin: d.kin, rare: 1 });
  function deal() {
    const cards = [], take_ = (list) => { let sum = list.reduce((s, [by]) => s + by, 0) * roll(); for (const [by, card] of list) if ((sum -= by) <= 0) return card; return list.at(-1)?.[1]; };
    const of = (d) => CARDS[d.id].filter((card) => can(d, card) && !cards.some((o) => o.dish === d.id && o.id === card.id)).map((card) => [ODDS.rare[card.rare] * d.lure, told_(d, card)]);
    const main = dishes.filter((d) => d.cards > 0).sort((a, b) => b.cards - a.cards)[0] ?? dishes.at(-1);
    if (pool.length && dishes.length <= LANE.stands && (dishes.length < 3 || roll() < ODDS.join)) cards.push(joins(pickOne(pool)));
    if (main && roll() < ODDS.sure) { const card = take_(of(main)); if (card) cards.push(card); }
    if (state.level > 2 && roll() < ODDS.shop) { const list = SHOP_CARDS.filter((card) => (state.had[card.id] ?? 0) < card.most && (card.id !== 'mend' || state.rep < state.full * 0.8)); if (list.length) { const card = pickOne(list); cards.push({ from: 'shop', id: card.id, name: card.name, say: card.say, rare: card.rare, less: 0 }); } }
    for (let i = 0; cards.length < 3 && i < 20; i++) { const card = take_(dishes.flatMap(of)); if (!card) break; cards.push(card); }
    for (const card of [...cards]) if (cards.indexOf(card) >= 3) cards.pop();
    return cards.map((card) => [roll(), card]).sort((a, b) => a[0] - b[0]).map(([, card]) => card);
  }
  function give(d, card) { card.act(d); if (card.less < 1 && !d.free) d.less *= card.less; d.had[card.id] = (d.had[card.id] ?? 0) + 1; d.cards++; }
  /** One of the three is taken; afterwards the dish may evolve: state.reel is what the reel shows. */
  function take(i) {
    const card = state.pick?.[i]; if (!card) return null;
    state.pick = null;
    if (card.from === 'join') { const d = pool.splice(pool.findIndex(({ id }) => id === card.dish), 1)[0]; d.left = 0.4; dishes.push(d); for (let n = d.gifts; n > 0; n--) { const list = CARDS[d.id].filter((one) => can(d, one)); if (list.length) give(d, pickOne(list)); } told.push({ type: 'join', id: d.id }); }
    else if (card.from === 'shop') { state.had[card.id] = (state.had[card.id] ?? 0) + 1; if (card.id === 'all') state.shop += SHOP_BY.all; if (card.id === 'mend') { state.rep = min(state.full, state.rep + state.full * SHOP_BY.mend); told.push({ type: 'mend' }); } if (card.id === 'life') state.lives++; }
    else { const d = dishes.find(({ id }) => id === card.dish), grown = ripe(d); give(d, CARDS[d.id].find(({ id }) => id === card.id)); if (grown) state.reel = reel(d); }
    return card;
  }
  function reel(d) {
    const { gold: golds, rest: others } = EVOLUTIONS[d.id], best = golds[d.evo], list = others.map((one) => [roll(), one]).sort((a, b) => a[0] - b[0]).map(([, one]) => one), lucky = roll() < gold + d.luck, frame = lucky ? [list[0], best, list[1]].map((one, i, all_) => [i === 1 ? 0.5 : roll(), one, all_]).sort((a, b) => a[0] - b[0]).map(([, one]) => one) : list.slice(0, LANE.frame);
    return { dish: d.id, step: d.evo + 1, lucky, frame, all: [best, ...others] };
  }
  function evolve(i) {
    const { reel: r } = state, gift = r?.frame[i]; if (!gift) return null;
    const d = dishes.find(({ id }) => id === r.dish); state.reel = null; gift.act(d); d.evo++; d.looks.push(gift.gold ? 'gold' : 'plain'); d.gold = d.gold || gift.gold; d.left = 1.2; state.rush = { d, t: 0, had: new Set() }; told.push({ type: 'evolve', id: d.id, step: d.evo, gold: !!gift.gold }); return gift;
  }
  /** The dish that has just evolved goes up the road once, over everybody. */
  function sweep(dt) {
    const r = state.rush; r.t += dt; const q = min(1, r.t / LANE.rush.long), y = lerp(LANE.door - 2, LANE.from, 1 - (1 - q) ** 1.6);
    for (const m of targets()) if (m.y <= y && !r.had.has(m.id) && there(m)) { r.had.add(m.id); touch(m, r.d, LANE.rush.by, { plain: true }); }
    if (q >= 1) state.rush = null;
  }

  function finish(won) { if (state.over) return; const part = state.rep / state.full; state.over = { won, stars: won ? (part >= 0.999 ? 3 : part >= 0.5 ? 2 : 1) : 0 }; say('over', state.over); }
  function step(dt) {
    events = told; told = [];
    if (state.over || state.pick || state.reel) return events;
    if (open) { open = false; const rest = [...pool.slice(1)]; state.pick = [pool[0], ...[0, 1].flatMap(() => rest.splice(floor(roll() * rest.length), 1))].map(joins); say('level', { level: 1, open: true }); return events; }
    state.t += dt; for (const key of ['still', 'more', 'crazy', 'hall', 'scatter', 'pays', 'damp', 'stop', 'safe', 'shake']) state[key] = max(0, (state[key] ?? 0) - dt);
    if (state.ult) state.ult.left = max(0, state.ult.left - dt); for (const c of crew) c.left = max(0, c.left - dt);
    spawn(dt); if (state.over) return events;
    if (state.rush) sweep(dt);
    cook(dt); walk(dt); if (state.over) return events;
    strike(dt); reign(dt); if (state.over) return events;
    if (state.exp >= state.need && state.level <= top && !kings.some((k) => k.count > 0)) { state.exp -= state.need; state.level++; state.need = steps[state.level - 1] ?? Infinity; state.pick = deal(); say('level', { level: state.level }); }
    else if (state.extra > 0 && !kings.some((k) => k.count > 0)) { state.extra--; state.pick = deal(); say('level', { level: state.level, extra: true }); }
    return events;
  }
  let tapped = -9;
  return {
    state, step, take, evolve, useSkill, useUlt, deal,
    /** A finger on the road; on a boss who is about to do something three of them break it off. */
    aim(x, y, tap = false) {
      state.aim = { x, y, t: state.t }; if (!tap) return;
      const k = kings.find((one) => one.count > 0 && hypot(one.x - x, one.y - y) < one.wide + 2); if (k) { k.taps++; told.push({ type: 'tap', boss: k }); if (k.taps >= BIG.hits) { k.count = 0; k.wait = BIG.every; k.stun = BIG.falls; told.push({ type: 'break', x: k.x, y: k.y, boss: k }); } }
      const d = dishes.find(({ id }) => id === HERO); if (d && state.t - tapped >= LANE.mark.every && targets().some(aimed)) { tapped = state.t; const [px, py] = LANE.hero, a = Math.atan2(y - py, x - px); add({ mode: 'bread', d, x: px, y: py, vx: cos(a) * 48, vy: sin(a) * 48, left: d.through, walls: 0, k: LANE.mark.by }); }
    },
    /** Other three cards, once (the ad). */
    again() { if (!state.pick || state.fresh) return false; state.fresh = true; state.pick = deal(); return true; },
    thaw() { return false; }, give(n) { state.exp += n; }, close() { if (!state.over) state.quit = true; finish(false); },
    result() {
      const total = dishes.reduce((sum, d) => sum + d.dealt, HAND.dealt) || 1, { over, wave } = state;
      return { stage, won: !!over?.won, left: !!state.quit, stars: over?.stars ?? 0, rep: round(state.rep), full: round(state.full), sent: state.sent, best: state.best, late: state.late, bosses: state.bosses, level: state.level, fused: null, rounds: over?.won ? waves : max(0, wave - 1), of: waves, seconds: round(state.t), counter: sold.counter, orders: sold.orders, tips: sold.tips, hand: HAND.dealt / total, dealt: dishes.map((d) => ({ id: d.id, share: d.dealt / total, sum: d.dealt, cards: d.cards, evo: d.evo, gold: !!d.gold, called: null, sent: d.sent })) };
    },
  };
}
