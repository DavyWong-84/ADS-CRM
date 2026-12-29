// One run of 外卖守店, without a screen: createGuard() is a state and step(dt), like the kitchen (sim.js). Orders walk to the
// shop from everywhere; the dishes cook and fly out by themselves, to where the finger points (`aim`) or else to where the
// crowd is thickest; the staff who came along do what they can by themselves; with every level the player takes one card of
// three. Every number is in guard-data.js. ui/guardview.js draws `state`, tools/guardbot.cjs plays it with pretended hands.
import {
  GUARD, BASE, FLOW, FOOD, EVOLVES, GRADED, CHANGES, KINDS, BODIES, PACE, HARDER, LIGHT, TRAITS, EVENTS, BOSS, SKILLS, SIGNS, SHINE, HIGH, REST, OWN, FUSIONS, ULTS, ULT, stepOf, SHOP, ODDS, LEARN, CRIT, FORCE,
  FIRM, JOIN, SPRINT, TOGETHER, HOLDS, runnersAt, roundsAt, levelsAt, traitAt, sharesAt, bossesAt, elitesAt, eliteKinds, FORMS, formsAt, stageAt, attacks, KNOCK, attackAt, bitten, forceAt,
  CHAINS, NONE, MIXES, MIX, LAST, RIPE, FOES, pairAt, foesAt, weakAt, manyAt, eliteOf, traitOf, WEAK, AFAR, FUSE, CALLS, RISE, THEFT, ICE, LONG, SHOVE, MUD, GOLDEN,
} from './guard-data.js';
import { FOES_SHOWN, GROW_SHOWN } from '../upcoming.js';

const { PI, sin, cos, min, max, abs, floor, hypot, atan2, round } = Math, PI2 = PI * 2;
const VEIL = 11.5;      // so near a 隐藏单 is seen
const FOG = 2.4;        // seconds that one walks astray of whom 咖啡 (help.fog) has got hold
const lerp = (a, b, t) => a + (b - a) * t;
export const turn = (a) => { let x = a; while (x > PI) x -= PI2; while (x < -PI) x += PI2; return x; };
/** Always the same numbers for the same seed. */
export function dice(seed) {
  let at = seed >>> 0;
  return () => { at = (at + 0x6d2b79f5) >>> 0; let x = Math.imul(at ^ (at >>> 15), 1 | at); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

/* -------------------------------------------------------------- the ground */

// The field is a picture of 900 x 1950 points seen from above at 48 degrees, from far away: the shop is small in the middle, and there is
// room to see them come from all sides. FAR: so many times further than the altar alone would need; one unit is a little less than the width of an order.
const WIDE = 2.1;           // a boss is so wide: what reaches his edge hits him, so that the dish with the shortest reach still gets one who stands at the altar
export const FAR = 2.2, REACH = 15.5, FIELD = 26;      // REACH: how far the staff and the dishes that go furthest reach (a ring of stones on the ground, a little nearer; every dish has its own `far`); FIELD: they come from there, or from beside the screen
const EL = (48 * PI) / 180, F = 54 / 36.8, CY = (-4.2 - 54 * cos(EL)) * FAR, CZ = 54 * FAR * sin(EL);
export const UP = 0.75, DOOR = 3.3, POST = 5.95;       // how high the altar is; the way to the door; how far out its pillars stand
/** Where a point of the ground is on a screen of this size: at(x, y, z) gives { x, y, k: points for one unit }. */
export function camera(w, h) {
  const s = max(w / 900, h / 1950), ox = (w - 900 * s) / 2, oy = -(1950 * s - h) * 0.2;
  const at = (x, y, z = 0) => { const a = y - CY, b = z - CZ, d = a * cos(EL) - b * sin(EL), u = a * sin(EL) + b * cos(EL), k = (F * 1950 * s) / d; return { x: ox + 450 * s + x * k, y: oy + 975 * s - u * k, k }; };
  return { w, h, s, ox, oy, at };
}
export const ground = (r) => (r > 7.7 ? -UP : r > 7.05 ? -0.53 : r > 6.5 ? -0.28 : 0);
/** How far away somebody has to be who is not to be seen yet, for 64 directions. */
const edges = ({ w, h, at }) => Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * PI2; for (let r = 14; r < FIELD; r += 0.5) { const p = at(cos(a) * r, sin(a) * r, -UP); if (p.x < -16 || p.x > w + 16) return r; } return FIELD; });

/* ------------------------------------------------------------------- a run */

/**
 * @param {object} how
 *  stage; menu: [{ id, price, grade: 0 to 2, how good its ingredients are }]; team: { sums, good } and rep of guard.js teamOf;
 *  skills: [{ id, grade, more: what his stars add, a share }], at most three, and one of them of an SS: his 拿手菜 (SIGNS) does more; hero: whose 大招; seed; screen: [w, h], orders come from outside of it;
 *  menu[].up: what its level gives a dish (guard.js dishUp); help: what all the dishes he knows give by themselves (dishup.js helpOf)
 *  lead: what the level of the 头家 does (leadOf in guard-data.js); attack: what an ordinary order hits with
 *  tough, crowd, usual: instead of what STAGES says (tools)
 *  foes: the ten casts of foes.js instead of the orders of KINDS (sharesAt)
 *  grow: the cards of guard-grow.js as well: 终极版, 飞饼 that takes something from another dish, cards one after the other
 *  rounds, levels, bosses: a run of another length and with another boss than the stage has (coinrun.js)
 */
export function createGuard({ stage, menu, help = {}, force = forceAt(stage), good = {}, rep = force.trust, skills = [], hero = null, seed = 1, screen = [412, 725], tough = stageAt(stage).tough ?? 1, lead = 1, crowd = stageAt(stage).crowd ?? 1, usual = stageAt(stage).rep ?? rep, attack = attackAt(stage), rounds = roundsAt(stage), levels = levelsAt(stage), foes = FOES_SHOWN, grow = GROW_SHOWN, purse = true, grown = grow && foes ? stageAt(stage).grown : 1, bosses = bossesAt(stage, foes) }) {
  const roll = dice(seed * 7919 + stage), cam = camera(...screen), edge = edges(cam), trait = TRAITS[traitAt(stage)], shares = foes ? [['plain', 1]] : Object.entries(sharesAt(stage));
  const waves = rounds, top = levels, pickOne = (list) => list[floor(roll() * list.length)];
  const graded = (key, grade = 0) => lerp(GRADED[key][floor(grade)], GRADED[key][min(2, floor(grade) + 1)], grade % 1);
  // what those on duty add to the crits of every dish, and the 拿手菜 of the SS who goes along
  const crits = { by: (help.crit ?? 0) + (force.crit ?? 0), hurt: force.hurt ?? 0 }, strong = (hit = force.hit) => (hit / FORCE.hit) * lead, master = skills.find(({ id, grade }) => grade >= HIGH && SIGNS[id]);
  const signed = (d) => {
    if (SIGNS[master?.id]?.dish !== d.id) return d;
    const more = 1 + (master.more ?? 0), sign = d.sign = SIGNS[master.id];
    if (master.more >= SHINE) d.light = master.id;          // (what is seen of it: guardview.js)
    d.hit *= more; d.burn *= more; d.base.hit *= more; d.base.burn *= more;
    if (d.id === 'sambalprawn') d.hops += sign.by;
    if (d.aid) { if (d.id !== 'bkt') d.by = sign.by * (1 + aided[d.aid]); if (d.long) d.long *= more; else d.by *= more; }
    return d;
  };
  const aided = { fast: help.fast ?? 0, money: help.money ?? 0, heal: 0 };
  const ready = menu.map(({ id, price, grade, up, hit }) => {
    const food = FOOD[id], better = graded('hit', grade) * strong(hit) * (1 + (good[food.type] ?? 0)), base = { hit: (food.hit ?? 0) * better, R: (food.R ?? 1) * graded('R', grade), every: food.every, burn: (food.burn ?? 0) * better, crit: (food.crit ?? CRIT.by) + crits.by + (up?.crit ?? 0) };
    return signed({ ...food, ...(food.aid && { by: food.by * (1 + aided[food.aid]) }), id, price: price ?? food.price, ...base, base, lure: up?.lure ?? 1, shine: up?.shine ?? 0, gift: Number(up?.gift ?? 0), plus: up?.plus ?? {}, ease: up?.ease ?? [], lasts: up?.lasts ?? [], hurt: (food.hurt ?? CRIT.hurt) + crits.hurt, burst: 1, split: 0, drops: 0, flips: 0, rise: 0, count: 0, swell: 0, jolt: 0, most: food.most ?? 0, long: food.long ?? 0, hops: food.hops ?? 0, slows: food.slows ?? 0, far: food.far ?? REACH, again: 0, through: food.through ?? 0, stuns: food.stuns ?? 0, blinds: food.blinds ?? 0, lifts: food.lifts ?? 0, shove: 0, mud: 0, ...NONE, nip: 0, zap: 0, lava: 0, mix: null, last: false, ...(grow && CHAINS[id] && { tops: { ...food.tops, ...Object.fromEntries(Object.keys(CHAINS[id]).slice(0, up?.opens ?? 2).map((stat) => [stat, 1])) } }), turn: 0, cards: 0, had: {}, evolved: 0, cook: 0.8, tap: 0, off: 0, dealt: 0, sent: 0 });
  });
  // the 飞饼 of the 头家 is there from the beginning; the others wait in the `pool` until a card brings them on
  const dishes = ready.filter(({ id }) => id === BASE), main = [...dishes], pool = ready.filter(({ id }) => id !== BASE), runners = runnersAt(stage), HAND = { id: null, price: 6, hit: 48 * strong(), crit: 0, hurt: 1, burn: 0, long: 0, R: 1, dealt: 0, sent: 0, far: REACH, staff: true };      // HAND: what staff, riders and the 头家 do themselves
  const crew = skills.map(({ id, grade, more = 0 }, i) => { const { every, by, many } = SKILLS[id]; return { id, grade, more, every, by: by[grade] * (1 + more), many: many?.[grade] ?? 0, had: 0, t: 7 + i * 5 }; });
  const state = { turn: 0,
    stage, t: 0, wave: 0, waves, batch: { n: 1, left: 0, t: 0, pour: 1, holes: 0 }, trait, level: 1, exp: 0, rep, full: rep, combo: 0, best: 0, sent: 0, late: 0, bosses: 0, crazy: 0, quick: 0, rich: 0, more: 0, still: 0, safe: 0, lives: 0,
    shop: { hit: 1, every: 1 }, had: {}, fused: null, ult: hero ? { ...ULTS[hero], left: ULT.first, every: ULT.every, used: 0 } : null, aim: null, pick: null, over: null, event: null, shake: 0,
    done: 0, extra: 0, strong: null, open: main.length < ready.filter(({ id }) => attacks(id)).length, dishes, pool, crew, mons: [], kings: [], hits: [], rifts: [], shots: [], pair: [],
  };
  const { mons, kings } = state, sold = { counter: 0, orders: 0, tips: 0 }, taken = { away: 0, lost: 0 };      // taken: what thieves carry, and what is gone for good
  const burst = { n: 0, p: 0, t: 0 };       // how many have burst of late (咖喱面 of its master)
  let events = [], told = [], ids = 0, throws = 0, more = 0, next = 0, rest = 0.8;
  const say = (type, data) => { events.push(data ? { type, ...data } : { type }); };

  /* ------------------------------------------------- how many come, and when */
  const far = (w) => max(0, w - 1) / (waves - 1), gentle = (w) => (stage < LIGHT.from ? 1 : min(1, LIGHT.share + (1 - LIGHT.share) * far(w) / LIGHT.until)), ripe = (w) => min(1, max(0, (far(w) * top - RIPE[0]) / (RIPE[1] - RIPE[0]))), harder = (w) => (1 + HARDER[waves].by * far(w) ** HARDER[waves].bend) * gentle(w) * grown ** ripe(w), comers = bosses.map((one) => ({ ...one })), bossIn = (w) => comers.some(({ at }) => at === w);
  // who comes in every round, and how many of them against the other rounds
  const pairs = foes ? Array.from({ length: waves }, (_, i) => pairAt(stage, i + 1, waves)) : null, manys = foes ? manyAt(stage, waves) : null;
  const weak = foes ? weakAt(stage) : [];      // whoever is called or splits off fears nothing else
  const simple = (id) => !['far', 'mends', 'calls', 'flies', 'bang'].some((what) => FOES[id][what]), walkers = () => { const now = state.pair.map(([id]) => id).filter(simple); return now.length ? now : foesAt(stage).filter(simple); }, plainNow = () => (foes ? walkers()[0] ?? state.pair[0][0] : 'plain'), giant = (kind) => { const all = walkers(), by = kind === 'swift' ? 'pace' : 'life'; return all.length ? all.reduce((a, b) => (FOES[b][by] > FOES[a][by] ? b : a)) : state.pair[0][0]; };
  // how many ordinary ones come in a round: the élites take the place of as many as they count for
  const share = (w) => FLOW.first + (FLOW.last[waves] - FLOW.first) * far(w) ** FLOW.bend;
  const size = (w) => { const n = share(w) * (form(w)?.many ?? 1) * (manys?.[w - 1] ?? 1), big = elites.reduce((sum, one) => sum + (one.at === w ? KINDS[one.kind].exp : 0), 0); return max(6, round(crowd * trait.many * max(n * 0.5, n - big))); };
  // levels: evenly over the rounds, and each costs what the orders of its stretch bring; `each` is what an ordinary order counts for, so that the many of one stage and the few of another come to the same
  const each = 1 / (crowd * trait.many * shares.reduce((sum, [kind, part]) => sum + part * (KINDS[kind].exp - 1), 1)), upTo = (rounds) => { let sum = 0; for (let w = 1; w <= waves; w++) sum += share(w) * min(1, max(0, rounds - w + 1)); return sum; };
  const steps = Array.from({ length: top - 1 }, (_, i) => { const at = (k) => (k < 0 ? 0 : upTo(LEARN.from + ((waves - 1 + LEARN.last - LEARN.from) * k) / (top - 2))); return at(i) - at(i - 1); }), need = () => steps[state.level - 1] ?? Infinity;
  // a round of another character counts as much as an ordinary one
  const mean = shares.reduce((sum, [kind, part]) => sum + part * (KINDS[kind].exp - 1), 1), alike = (f) => foes ? 1 / f.many : mean / (f.many * (f.kind ? f.part * KINDS[f.kind].exp + (1 - f.part) * mean : mean));
  // what else happens, and in which round: events never with a boss and never two rounds running
  const choice = Object.keys(EVENTS).filter((id) => stage >= EVENTS[id].from), plan = [], elites = [];
  for (let tries = 0; plan.length < (stage < 4 ? 1 : waves < 12 ? 2 : 3) && tries < 60; tries++) { const at = 2 + floor(roll() * (waves - 1)), id = pickOne(choice); if (!bossIn(at) && !plan.some((one) => one.id === id || abs(one.at - at) < 2)) plan.push({ id, at }); }
  // 变化: rounds with a character of their own, never one with an event or a boss
  const forms = [], form = (w) => FORMS[forms.find(({ at }) => at === w)?.id];
  { const ids = Object.keys(FORMS).filter((id) => stage >= FORMS[id].from), n = formsAt(stage); for (let i = 0; i < n; i++) for (let tries = 0; tries < 12; tries++) { const at = 3 + floor(((i + roll()) / n) * (waves - 3)); if (!bossIn(at) && ![...plan, ...forms].some((one) => one.at === at)) { forms.push({ id: ids[(i + stage) % ids.length], at }); break; } } }
  for (let i = 0; i < elitesAt(stage); i++) elites.push({ at: 2 + floor(((i + roll()) / elitesAt(stage)) * (waves - 1)), kind: pickOne(eliteKinds(stage)) });

  /* ----------------------------------------------------------------- orders */
  const isOut = (m) => m.gone || m.down > 0 || (m.boss && (m.done || m.born < 0.9));
  /** What somebody can do: what his kind can, and with the casts an élite what his series does, a small one whether it flies. */
  const able = new Map(), canOf = (kind, look) => { const K = KINDS[kind], more = !foes || !look ? null : K.elite ? eliteOf(look) : kind === 'mini' && FOES[look]?.flies ? { flies: true } : null; if (!more) return K; const key = `${kind} ${look}`; if (!able.has(key)) able.set(key, { ...K, ...more, text: K.text }); return able.get(key); };
  function come(kind, { x = null, y = null, a = roll() * PI2, body = floor(roll() * 4), hop = 0, look = null, gold = false, called = false } = {}) {
    const K = canOf(kind, look), r = edge[floor((((a % PI2) + PI2) % PI2) / PI2 * 64) % 64], life = (foes ? 60 : BODIES[body].life) * K.life * (gold ? GOLDEN.life : 1) * (foes && state.form?.kind ? 1.5 : 1) * trait.life * (state.form?.life ?? 1) * tough * harder(state.wave) * (K.rises ? 1 / (1 + RISE.part) : 1);
    const m = { id: ++ids, kind, K, body, x: x ?? cos(a) * r, y: y ?? sin(a) * r, v: PACE * (1 - (help.slow ?? 0)) * K.pace * trait.pace * (state.form?.pace ?? 1) * (0.9 + roll() * 0.25), big: K.size * (gold ? GOLDEN.size : 1), film: K.film ?? 0, leap: K.leaps ? K.leaps * (0.3 + roll()) : 0, cool: !!K.cool, hp: life, full: life, born: 0, hop, step: roll() * 4, white: 0, back: 0, slow: 0, chill: 1, stun: 0, rest: 0, blind: 0, sees: 0, fire: null, smoke: null, r: 20, seen: -9, orbit: K.harmless ? (roll() < 0.5 ? 1 : -1) : 0 };
    if (foes) { m.look = look; m.gold = gold; m.fears = weak.includes((FOES[look] ?? K).fears) ? (FOES[look] ?? K).fears : null; if (K.far) { m.stand = lerp(...AFAR.at, roll()); m.left = AFAR.most; m.wait = AFAR.first; } if (K.flies) m.air = true; if (K.calls) { m.calls = CALLS.most; m.call = CALLS.first; } m.called = called; }
    // 咖啡: now and then one that does not find his way at first
    if (help.fog && !m.orbit && !m.cool && !K.elite && roll() < help.fog) m.lost = 7 + roll() * 6;
    m.runner = runners > 0 && !m.orbit && !K.harmless && !K.elite && !K.cool && !K.far && !K.flies && !K.bang && kind !== 'mini' && roll() < runners;
    mons.push(m);
    return m;
  }
  const goldNow = () => foes && stage >= GOLDEN.from && roll() < GOLDEN.share;
  const kindNow = () => { const { form } = state; if (foes) { let x = roll(); for (const [kind, share] of state.pair) if ((x -= share) < 0) return kind; return state.pair[0][0]; } if (form?.kind && roll() < form.part) return form.kind; let x = roll(); for (const [kind, share] of shares) if ((x -= share) < 0) return kind; return 'plain'; };
  const rift = (n, body = floor(roll() * 4), lead = 0.35, way = null) => {
    for (let i = 0; i < 12; i++) { const a = way ?? roll() * PI2, r = way === null ? 12 + roll() * 7 : 13.5 - i * 0.5, p = cam.at(cos(a) * r, sin(a) * r, -UP); if (p.x > 20 && p.x < cam.w - 20 && p.y > 104 && p.y < cam.h - 196) { state.rifts.push({ x: cos(a) * r, y: sin(a) * r, t: 0, n, body, wait: lead }); return; } }
  };

  /* ---------------------------------------------------------- what a hit does */
  const power = () => state.shop.hit * (state.more > 0 ? ULTS.mei.by : 1) * (state.sure > 0 ? 1.5 : 1) * (eventIs('live') ? 1.3 : 1);
  const wide = () => (state.more > 0 ? 1.2 : 1);
  /** One touch of a dish. k: what part of its attack; id: which throw it belongs to. */
  function touch(m, d, k = 1, id = 0, sure = false) {
    if (d.low && m.air) { if (!m.told) { m.told = true; say('high', { x: m.x, y: m.y, big: m.big }); } return 0; }      // it stays on the ground
    const whole = k;          // a part of one puts one layer of fire on
    if (marked()?.has(m)) k *= GUARD.aimed;
    // the same order again hurts more each time (连炒), one still whole as well (重拳), and big ones (专砸大只)
    const again = d.chase ? 1 + d.chase * min(6, m.chased ?? 0) : 1, big = d.big && (m.boss || m.K.elite) ? 1 + d.big : 1, fresh = d.fresh && m.hp > m.full * 0.95 ? 1 + d.fresh : 1;
    const crit = roll() < d.crit || sure || state.hall > 0, adds = whole >= 0.75 ? d.adds : grow && d.drops > 0 && whole > 0.3 ? d.embers : 1, n = d.hit * power() * k * (0.9 + roll() * 0.2) * again * big * fresh * (crit ? d.hurt : 1);
    if (d.chase) m.chased = (m.chased ?? 0) + 1;
    const left = m.boss ? 0 : n - m.hp;
    if (m.boss) { hitKing(m, n, d, crit, id); if (d.burn > 0) light(m, d, adds); if (d.stuns > 0) hold(m, d.stuns * 0.25); if (d.slows > 0) freeze(m, d.slows, d.chill); if (d.blinds > 0) hold(m, d.blinds * 0.25, true); if (d.mud > 0 && roll() < d.mud) freeze(m, MUD.long, MUD.chill); if (d.shove > 0 && !m.firm && !(m.high > state.t) && roll() < d.shove) { push(m, SHOVE.by * 0.4); m.high = state.t + SHOVE.rest * 2; } if (d.nip > 0) freeze(m, d.nip, MUD.chill); if (d.zap > 0 && whole > 0.5) zap(m, d, whole); if (d.thunder > 0 && crit && whole > 0.5 && !isOut(m)) hitKing(m, d.hit * power() * k * d.thunder, d, false, id); return 0; }
    if (m.K.hides && m.r > VEIL) return 0;
    if (m.film > 0) { m.film--; m.white = 0.1; m.seen = state.t; say('film', { x: m.x, y: m.y, big: m.big, gone: m.film === 0 }); return 0; }
    hurt(m, n, d, crit);
    if (m.gone || m.down > 0) return max(0, left / n);
    if (d.burn > 0) light(m, d, adds);
    if (d.sign && d.id === 'cham') daze(m, d.sign.by);
    if (d.slows > 0) { freeze(m, d.slows, d.chill, d.knots); if (d.cold) for (const o of mons) if (o !== m && hypot(o.x - m.x, o.y - m.y) < d.cold && there(o)) freeze(o, d.slows, d.chill); }
    if (d.stuns > 0) daze(m, d.stuns);
    if (d.blinds > 0 && !(m.sees > state.t) && !m.orbit && !m.cool) { m.tired = true; m.blind = d.blinds; m.sees = state.t + d.blinds + REST * 0.8; }
    if (d.lifts > 0 && !(m.high > state.t) && !m.orbit && !m.cool) { push(m, d.lifts); m.high = state.t + REST; }
    // 击退 and 减速 out of the cards
    if (d.shove > 0 && !(m.high > state.t) && !m.orbit && !m.cool && roll() < d.shove) { push(m, SHOVE.by); m.high = state.t + SHOVE.rest; }
    if (d.mud > 0 && !m.orbit && !m.cool && roll() < d.mud) { m.mud = MUD.long; m.tired = true; }
    // 冰飞饼, 雷飞饼; 暴击再劈
    if (d.nip > 0 && !m.orbit && !m.cool) { m.mud = max(m.mud ?? 0, d.nip); m.nipped = state.t + m.mud; m.tired = true; }
    if (d.zap > 0 && whole > 0.5) zap(m, d, whole);
    if (d.thunder > 0 && crit && whole > 0.5) { say('land', { mode: 'bolt', by: d.id, x: m.x, y: m.y, R: 1.2 }); hurt(m, d.hit * power() * k * d.thunder, d); }
    return 0;
  }
  /** 雷飞饼: one beside him gets something of it too. */
  const zap = (m, d, k) => { let to = null, top = 4.2; for (const o of targets()) if (o !== m && there(o)) { const far = hypot(o.x - m.x, o.y - m.y); if (far < top) { top = far; to = o; } } if (!to) return; say('zap', { x: m.x, y: m.y, to: [to.x, to.y] }); touch(to, d, k * d.zap); };
  /** A dish for one is never wasted: what the first did not need goes on to the next one near him. */
  const goOn = (h, from, left) => { const k = (h.k ?? 1) * left * GUARD.carry; if (k < 0.12 || (h.chain ?? 0) > 14) return; let to = null, top = 9; for (const m of targets()) if (m !== from && there(m)) { const far = hypot(m.x - from.x, m.y - from.y); if (far < top) { top = far; to = m; } } if (to) state.hits.push({ ...h, on: new Map(), t: 0, T: 2, delay: 0, to, k, chain: (h.chain ?? 0) + 1, z: 0.8, a: atan2(to.y - from.y, to.x - from.x) }); };
  /** 晕眩: cannot move for a while, and then not again at once. */
  const daze = (m, by) => { if (m.rest > state.t || m.orbit || m.cool) return; m.tired = true; m.stun = by; m.rest = state.t + by + REST * 0.7; };
  /** 冰冻, 缠绕: walks at so much of its pace; never stands still. knots: slower with every touch. */
  const freeze = (m, secs, to = 0.4, knots = 0) => { if (m.firm || m.cool) return; m.tired = true; const was = m.slow > 0 ? m.chill : 1; m.chill = min(was, knots && was < 1 ? max(0.2, was - knots) : to); m.slow = max(m.slow ?? 0, secs); m.knot = !!knots; };
  /** 燃烧 and 熏: each its own heap of layers. Every touch puts more on, whichever dish it comes from, up to the most of the better one; all of them go on from now. sum: what they do in a second. */
  const light = (m, d, adds = d.adds) => {
    if (!adds) return;      // the sparks of 溅射 burn nobody before 火星会烧
    const by = d.burn * power(), what = d.feat === 'smoke' ? 'smoke' : 'fire', f = m[what] ??= { n: 0, sum: 0, most: 0, left: 0, tick: 0.5, d }, more = min(adds, max(0, max(f.most, d.most) - f.n));
    f.most = max(f.most, d.most); f.n += more; f.sum = max(f.sum + by * more, by * min(f.n, d.most)); f.left = max(f.left, d.long); f.d = d;
  };
  /** Twice a second it hurts; what it does is never a critical hit. */
  const smoulder = (m, dt, hit) => { for (const what of ['fire', 'smoke']) { const f = m[what]; if (!f) continue; f.left -= dt; if ((f.tick -= dt) <= 0) { f.tick = 0.5; hit(f.sum * 0.5, f.d, what); if (m.gone || m.done) return; } if (f.left <= 0) m[what] = null; } };
  /** soft: 'fire', 'smoke' or true (staff), it does not shake him. */
  function hurt(m, n, d, crit = false, soft = false) {
    if (m.gone || m.down > 0) return;
    const { K } = m, weak = !!m.fears && m.fears === d.feat;
    if (weak) n *= WEAK.foe;
    if (K.skin) n = min(n, m.full * K.skin);
    if (d.role && !HOLDS.includes(d.role) && (m.slow > 0 || m.stun > 0 || m.blind > 0 || m.pulled > state.t)) n *= TOGETHER;
    if (m.runs) { n *= SPRINT.soft; if (!soft && (m.took = (m.took ?? 0) + 1) >= SPRINT.hits) m.tired = true; }
    d.dealt += min(n, m.hp);
    m.hp -= n; m.seen = state.t;
    if (!soft) m.white = 0.1;
    say('hit', { x: m.x, y: m.y, big: m.big, n: round(n), crit, soft, feat: d.feat, again: d.chase ? m.chased : 0, sore: weak, air: m.air, by: d.id });
    if (m.hp <= 0) delivered(m, d);
    else if (K.blinks && !m.blinked && m.r > 6) { m.blinked = true; const r = max(4.5, m.r - K.blinks), from = { x: m.x, y: m.y }; m.x *= r / m.r; m.y *= r / m.r; m.r = r; say('blink', { ...from, to: [m.x, m.y] }); }
    else if (!soft && !m.cool) m.back = max(m.back, m.big > 1.3 ? 0.12 : 0.35);
  }
  function delivered(m, d) {
    const { K } = m;
    if (K.rises && !m.risen) { m.risen = true; m.down = RISE.down; m.hp = 0; m.fire = m.smoke = null; m.stun = m.slow = m.blind = m.back = 0; say('falls', { x: m.x, y: m.y, big: m.big }); return; }
    m.gone = true;
    if (m.loot >= 0) { taken.away -= m.loot; sold.counter += m.loot; sold.tips += d.price * THEFT.back; say('regained', { x: m.x, y: m.y }); }
    d.sent++;
    state.sent += 1; state.exp += K.elite ? K.exp : K.exp * each * (m.gold ? 3 : 1) * (state.form ? alike(state.form) : 1) / (manys?.[state.wave - 1] ?? 1);
    if (!m.called) book(d.price, K.pays * (m.gold ? GOLDEN.pays : 1));
    say('done', { x: m.x, y: m.y, kind: m.kind, look: m.look, gold: m.gold, body: m.body, big: m.big, air: m.air });
    if (m.fire?.d.mode === 'flame' && m.fire.n > 1) for (const [, o] of mons.filter((o) => o !== m && there(o)).map((o) => [hypot(o.x - m.x, o.y - m.y), o]).filter(([by]) => by < 4.4).sort((p, q) => p[0] - q[0]).slice(0, 2)) light(o, m.fire.d, max(1, round(m.fire.n / 2)));
    // 烧倒会炸, 倒下传冻
    if (m.fire?.d.pops > 0 && burst.p < 3) { const { d: from } = m.fire; burst.p++; state.hits.push({ id: ++throws, mode: 'pop', d: from, t: 0, T: 0.3, on: new Map(), x: m.x, y: m.y, R: 2.6, k: from.pops }); }
    if (m.slow > 0 && !m.knot) { const from = main.find((o) => o.relay > 0); if (from) for (const o of mons) if (o !== m && !(o.slow > 0) && there(o) && hypot(o.x - m.x, o.y - m.y) < 3.2) freeze(o, from.relay, from.chill); }
    // 咖喱面 of its master: who is done while he burns bursts, a few at a time
    if (m.fire?.d.sign && burst.n < m.fire.d.sign.most) { const { d: from } = m.fire, { R, k } = from.sign; burst.n++; state.hits.push({ id: ++throws, mode: 'pop', d: from, t: 0, T: 0.3, on: new Map(), x: m.x, y: m.y, R, k }); }
    if (K.splits) for (let i = 0; i < K.splits; i++) come('mini', { x: m.x + cos(i * 2.1) * 1.1, y: m.y + sin(i * 2.1) * 1.1, body: m.body, hop: 0.45, look: foes ? m.look ?? m.kind : null });
    combo();
  }
  function book(price, pays) {
    sold.counter += price * pays; sold.orders += pays;
    sold.tips += price * pays * ((state.rich > 0 ? state.richer : 0) + (state.scatter > 0 ? state.richly - 1 : 0) + (state.event?.id === 'football' ? 0.5 : 0) + (state.count > 0 ? 0.3 : 0));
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
    if (p.at !== state.t) { const by = targets().filter((m) => there(m) && m.r < REACH + 1 && hypot(m.x - p.x, m.y - p.y) < GUARD.reach + (m.boss ? 1 : 0)); p.at = state.t; p.by = by.length ? new Set(by) : null; }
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
    state.hits.push({ id: ++throws, mode: 'fling', d: base, t: 0, on: new Map(), to, a, T: 3, u: 0, x: cos(a) * 1.6, y: sin(a) * 1.6, z: 1.8, delay: 0, speed: 38, k: GUARD.flick.by });
  }
  const there = (m) => !isOut(m) && m.born > 0.12 && !(m.r > VEIL && m.K?.hides);
  const targets = () => [...kings, ...mons];
  /** Whether anybody is within its reach: a dish that is done waits for that. */
  const anybody = (d) => mons.some((m) => m.r < d.far && there(m) && !(d.low && m.air)) || kings.some((k) => k.r < d.far + WIDE && !isOut(k));
  /** The angle with the most of them, the nearer the more. */
  function thick(half, to = REACH, low = false) {      // low: for a dish that stays on the ground
    let best = roll() * PI2, top = 0;
    for (let i = 0; i < 36; i++) { const a = (i / 36) * PI2; let s = 0; for (const m of mons) if (m.r < to && there(m) && !(low && m.air) && abs(turn(atan2(m.y, m.x) - a)) < half) s += REACH + 2 - m.r; if (s > top) { top = s; best = a; } }
    if (!top && kings[0]) best = atan2(kings[0].y, kings[0].x);
    return best;
  }
  /** The middle of the thickest heap. */
  function heap(not = [], to = REACH, fresh = false, after = false, low = false) {      // after: rather where some of them run; fresh: who burns already counts for little: fire goes where there is none yet
    let best = null, top = 0;
    for (let i = 0; i < mons.length; i += mons.length > 80 ? 2 : 1) {
      const m = mons[i];
      if (m.r > to || !there(m) || (low && m.air) || not.some((o) => hypot(o.x - m.x, o.y - m.y) < 3.6)) continue;
      let s = 0;
      for (const o of mons) if (abs(o.x - m.x) < 3.4 && abs(o.y - m.y) < 3.4 && !(low && o.air)) s += (REACH + 2 - m.r) * (fresh && o.fire?.n > 1 ? 0.25 : after && o.runner && !o.tired ? 4 : 1);
      if (s > top) { top = s; best = m; }
    }
    return best ?? kings.find((k) => k.r < to + 1.5 && !isOut(k)) ?? null;
  }
  /** So many of them, each only once: those near the finger, or those `by` thinks most of. */
  function choose(n, by, to = REACH) {
    const list = targets().filter((m) => there(m) && m.r < to + (m.boss ? WIDE : 0));
    return list.map((m) => [by(m), m]).sort((a, b) => b[0] - a[0]).slice(0, n).map(([, m]) => m);
  }
  const catches = (m) => (m.runner && !m.tired ? 30 : 0) - m.r - (m.boss ? 1 : 0), strongest = (m) => (m.boss ? 1e9 : m.hp * (REACH + 3 - m.r)), closest = (m) => -m.r - (m.boss ? 1 : 0);

  function send(d, spin = 0) {
    const id = ++throws, add = (h) => state.hits.push({ id, mode: d.mode, d, t: 0, on: new Map(), ...h });
    d.tap = 0.2;
    say('send', { id: d.id, mode: d.mode });
    if (d.last) { LASTS[d.id](d, add, spin); return; }
    switch (d.mode) {
      case 'disc': { const a = thick(0.2, d.far) + spin; for (let j = 0; j < d.n; j++) add({ a: a + (j - (d.n - 1) / 2) * 0.62, T: d.again ? 3.4 : 2.1, spin: roll() * 6, R: d.R * wide() }); break; }
      case 'spout': { const a = thick(0.13, d.far) + spin; for (let j = 0; j < d.n; j++) for (const rear of d.sign && d.sign.k > 0 ? [0, PI] : [0]) add({ a: a + rear, rear, off: (j - (d.n - 1) / 2) * 0.42, T: rear ? d.stay * d.sign.stay : d.stay, R: d.R * wide(), tick: 0 }); break; }
      case 'hop': {        // 弹射: from one to the next; the first round to one, then to two, up to five, and from the beginning
        d.turn = max(d.sign?.by ?? 1, (d.turn % 5) + 1);
        const list = choose(d.n, closest, d.far);
        for (let j = 0; j < d.n && list.length; j++) { const to = list[j % list.length], a = atan2(to.y, to.x); add({ a, T: 6, left: d.turn + d.hops, first: true, to, x: cos(a) * 1.8, y: sin(a) * 1.8, x0: cos(a) * 1.8, y0: sin(a) * 1.8, u: 0, far: hypot(to.x, to.y), z: 1.6, delay: j * 0.12 }); }
        break;
      }
      case 'lance': { const list = choose(d.n, catches, d.far); for (let j = 0; j < d.n && list.length; j++) { const to = list[j % list.length], a = atan2(to.y, to.x) + (j >= list.length ? 0.16 * (j - list.length + 1) : 0); for (let i = 0; i < d.burst; i++) add({ a, T: 1.1, x: cos(a) * 1.8, y: sin(a) * 1.8, R: d.R * wide(), left: d.through, speed: 23, to, next: i > 0, delay: j * 0.1 + i * 0.2 }); } break; }
      case 'roll': { const a = thick(0.3, d.far, d.low) + spin; for (let j = 0; j < d.n; j++) { const b = a + j * 2.3; add({ a: b, T: 15, R: d.R * wide(), left: d.hops, x: cos(b) * 2.2, y: sin(b) * 2.2, dir: b, way: d.far - 2.2, spin: 0 }); } break; }
      case 'bolt': {
        const hit = new Set();
        for (let j = 0; j < d.n; j++) {
          const line = []; let at = null;
          for (let i = 0; i < d.hops; i++) {
            let best = null, top = 99;
            for (const m of targets()) { if (hit.has(m) || !there(m) || (at ? hypot(m.x - at.x, m.y - at.y) > 8 : m.r > d.far + (m.boss ? WIDE : 0))) continue; const by = at ? hypot(m.x - at.x, m.y - at.y) : m.r - (m.boss ? 6 : 0); if (by < top) { top = by; best = m; } }
            if (!best) break;
            hit.add(best); at = { x: best.x, y: best.y }; line.push(at);
            touch(best, d, 1 + d.charge * min(5, i), id);
            if (d.jolt > 0) splash(at.x, at.y, 2.6, d, d.jolt, best, id);
            say('land', { mode: 'bolt', by: d.id, x: at.x, y: at.y, R: d.jolt > 0 ? 2.6 : 1.2 });
            if (!best.gone) break;      // it goes on only when this one is done
          }
          if (line.length) add({ T: 0.42, line, seed: roll() * 99 });
        }
        break;
      }
      case 'bounce': { const a = thick(0.3) + spin; for (let j = 0; j < d.n; j++) add({ a: a + (j - (d.n - 1) / 2) * 0.5, T: 5, left: d.hops, first: true, x: cos(a) * 2.4, y: sin(a) * 2.4, z: 1.6 }); break; }
      case 'dash': { const a = (kings[0] && !isOut(kings[0]) && spin === 0 ? atan2(kings[0].y, kings[0].x) : thick(0.12)) + spin; for (let j = 0; j < d.n; j++) add({ a: a + (j - (d.n - 1) / 2) * 0.42, T: 1.5, R: d.R * wide(), k: 1, delay: j * 0.07 }); break; }
      case 'shot': { const list = choose(d.n, closest, d.far); for (let j = 0; j < d.n && list.length; j++) { const to = list[j % list.length], a = atan2(to.y, to.x) + (j >= list.length ? (j - list.length + 1) * 0.12 : 0); add({ a, T: 0.66, x: cos(a) * 1.8, y: sin(a) * 1.8, left: 1, speed: 26, delay: j * 0.06 }); } break; }
      case 'pierce': { const a = thick(0.13) + spin; for (let j = 0; j < d.n; j++) { const b = a + (j - (d.n - 1) / 2) * 0.3; add({ a: b, T: 0.74, x: cos(b) * 1.8, y: sin(b) * 1.8, R: d.R * wide(), speed: 21 }); } break; }
      case 'orbit': for (let j = 0; j < d.n; j++) add({ a: (j / d.n) * PI2, T: d.stay, R: d.R * wide(), far: d.again && j % 2 ? 9.6 : 6.4, way: d.again && j % 2 ? -1 : 1 }); break;
      case 'arc': {
        const firsts = choose(d.n, closest, d.far);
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
        const list = mons.filter((m) => there(m) && m.r < REACH - 1).concat(kings.filter((k) => !isOut(k)));
        for (let j = 0; j < d.n && list.length; j++) { const to = pickOne(list); add({ x: to.x + (roll() - 0.5), y: to.y + (roll() - 0.5), a: roll() * PI2, R: d.R * wide(), T: 0.75, delay: j * 0.09 }); }
        break;
      }
      case 'fling': case 'steps': case 'flame': case 'ice': {
        // 炒萝卜糕: one piece, then two, up to five, and from the beginning
        if (d.mode === 'steps') d.turn = (d.turn % 5) + 1;
        const n = d.mode === 'steps' ? d.n - 1 + d.turn : d.n, list = choose(n, d.mode === 'fling' || d.mode === 'steps' ? closest : strongest, d.far);
        for (let j = 0; j < n && list.length; j++) { const to = list[j % list.length], a = atan2(to.y, to.x); for (let i = 0; i < d.burst; i++) add({ to, a, sure: !!d.sign && ++d.count % d.sign.by === 0, T: 3, u: 0, x: cos(a) * 1.6, y: sin(a) * 1.6, z: 1.8, next: i > 0, delay: j * (d.mode === 'steps' ? 0.07 : 0.13) + i * 0.17, speed: 27 }); }
        break;
      }
      case 'crawl': { const a = thick(0.35) + spin; for (let j = 0; j < d.n; j++) { const b = a + (j - (d.n - 1) / 2) * 0.9; add({ a: b, x: cos(b) * 2.4, y: sin(b) * 2.4, T: d.stay, R: d.R * wide(), side: j % 2 ? -1 : 1 }); } break; }
      case 'bomb': case 'blast': case 'shell': case 'flip': case 'pool': case 'ink': case 'vine': case 'pull': case 'twister': {
        const at = [];
        for (let j = 0; j < d.n; j++) { const c = heap(at, d.far, d.burn > 0, d.role === 'holds', d.low) ?? at[j % max(1, at.length)]; if (!c) break; const o = { x: c.x, y: c.y }; at.push(o); add({ ...o, a: atan2(o.y, o.x), R: d.R * wide(), T: ['bomb', 'blast', 'shell'].includes(d.mode) ? 0.95 : d.mode === 'flip' ? 1.35 + 0.55 * d.flips : 0.45 + (d.stay ?? d.long), delay: j * 0.1, tick: 0 }); }
        break;
      }
      default:
    }
  }
  /** 终极版 (LAST in guard-grow.js): what flies out when the attack has become another one. */
  const LASTS = {
    // they circle round the shop, out and in again
    roti(d, add) { const n = d.n + LAST.roti.more; for (let j = 0; j < n; j++) add({ mode: 'ring', a: (j / n) * PI2, T: min(d.every * 0.96, LAST.roti.long), R: d.R * wide(), spin: roll() * 6, k: LAST.roti.k }); },
    // a dragon of noodles from one to the next, a bite each
    ckt(d, add) { const list = choose(d.n, closest, d.far); for (let j = 0; j < d.n && list.length; j++) { const to = list[j % list.length], a = atan2(to.y, to.x) + (j >= list.length ? 0.5 : 0); add({ mode: 'dragon', a, T: 7, left: d.burst + LAST.ckt.more, to, x: cos(a) * 2, y: sin(a) * 2, delay: j * 0.25 }); } },
    // an iron plate comes down with it and stays
    ohchien(d, add) { const at = []; for (let j = 0; j < d.n; j++) { const c = heap(at, d.far, false, false, d.low) ?? at[j % max(1, at.length)]; if (!c) break; const o = { x: c.x, y: c.y }; at.push(o); add({ ...o, mode: 'flip', plate: true, a: atan2(o.y, o.x), R: d.R * LAST.ohchien.wide * wide(), T: 1.35 + 0.55 * d.flips, delay: j * 0.25, tick: 0 }); } },
    // one large piece that shakes the ground wherever it comes down
    carrotcake(d, add) { const list = choose(d.n, closest, d.far); for (let j = 0; j < d.n && list.length; j++) { const to = list[j % list.length], a = atan2(to.y, to.x); add({ mode: 'hop', gold: true, a, T: 9, left: (d.sign?.by ?? 1) + 2 + d.hops, first: true, to, x: cos(a) * 1.8, y: sin(a) * 1.8, x0: cos(a) * 1.8, y0: sin(a) * 1.8, u: 0, far: hypot(to.x, to.y), z: 1.6, delay: j * 0.3 }); } },
    // spokes of soup that go round
    wantan(d, add) { const n = d.n + LAST.wantan.more + (d.sign ? 1 : 0), a = thick(0.13, d.far); for (let j = 0; j < n; j++) add({ mode: 'spout', wheel: 1, a: a + (j / n) * PI2, rear: 0, off: 0, T: d.stay, R: d.R * wide(), tick: 0 }); },
    // icebergs come up in rings, from the door outwards
    cham(d, add) { const n = d.n + Math.ceil((d.burst - 1) / 2); for (let j = 0; j < n; j++) add({ mode: 'berg', far: d.far + LAST.cham.over, T: 1.7, turn: roll() * PI2, R: 0, k: LAST.cham.k, delay: j * LAST.cham.gap }); },
    // the bowl bursts as before; what it leaves is in `strike`
    currymee(d, add) { const at = []; for (let j = 0; j < d.n; j++) { const c = heap(at, d.far, true) ?? at[j % max(1, at.length)]; if (!c) break; const o = { x: c.x, y: c.y }; at.push(o); add({ ...o, mode: 'blast', a: atan2(o.y, o.x), R: d.R * wide(), T: 0.95, delay: j * 0.15, tick: 0 }); } },
    // one large storm, and small ones beside it for every 阵 more
    kangkung(d, add) { const at = []; for (let j = 0; j < d.n; j++) { const c = heap(at, d.far, false, true) ?? at[j % max(1, at.length)]; if (!c) break; const o = { x: c.x, y: c.y }; at.push(o); add({ ...o, mode: 'twister', storm: j === 0, a: atan2(o.y, o.x), R: d.R * wide() * (j ? LAST.kangkung.rest : LAST.kangkung.wide), T: 0.45 + d.long, delay: j * 0.1, tick: 0 }); } },
    gulurou(d, add, spin) { const a = thick(0.3, d.far, d.low) + spin; for (let j = 0; j < d.n; j++) { const b = a + j * 2.3; add({ mode: 'roll', huge: true, a: b, T: 15, R: d.R * LAST.gulurou.wide * wide(), left: d.hops, x: cos(b) * 2.2, y: sin(b) * 2.2, dir: b, way: d.far - 2.2, spin: 0 }); } },
    // a cloud that goes with the crowd; under it one lightning after the other
    sambalprawn(d, add) { const c = heap([], d.far, false, true) ?? choose(1, closest, d.far)[0]; if (c) add({ mode: 'cloud', x: c.x, y: c.y, a: 0, T: LAST.sambalprawn.long + d.long, R: LAST.sambalprawn.R * wide(), tick: 0.35, free: d.hops }); },
  };
  const near = (h, wait, f) => { for (const m of targets()) if (there(m) && !(state.t - (h.on.get(m.id) ?? -9) < wait) && f(m, m.r)) { h.on.set(m.id, state.t); touch(m, h.d, h.k ?? 1, h.id, h.sure); } };
  const body = (m) => (m.boss ? WIDE : 0.48 * m.big);
  const splash = (x, y, R, d, k, but, id, sure = false) => { const list = targets().filter((m) => m !== but && there(m) && hypot(m.x - x, m.y - y) < R + body(m)), by = k * (1 + (d.crowd ? min(0.72, d.crowd * max(0, list.length - 1)) : 0)); for (const m of list) if (!isOut(m)) touch(m, d, by, id, sure); };

  /** 连射: the later ones look anew for somebody when it is their turn. */
  const again = (h) => { if (h.to && !isOut(h.to)) return; const [to] = choose(1, closest, h.d.far); if (!to) return; h.to = to; h.a = atan2(to.y, to.x); if (h.mode === 'lance') { h.x = cos(h.a) * 1.8; h.y = sin(h.a) * 1.8; } };
  /** Small ones that fly out from where something landed: to others round about, one each. */
  const others = (h, n, but, wide_) => { const list = targets().filter((m) => m !== but && there(m)).map((m) => [hypot(m.x - h.x, m.y - h.y), m]).filter(([by]) => by < wide_).sort((p, q) => p[0] - q[0]); return list.slice(0, n).map(([, m]) => m); };
  /** 越喷越痛, 最后一大口: k grows as long as it lasts; the last of it is wide and heavy. Gives how wide. */
  const soaked = (h, d) => { h.wide ??= h.R; const last = d.gush > 0 && h.T - h.t < 0.42; h.k = (1 + d.soak * floor(h.t / 0.4)) * (last ? d.gush : 1); if (last && !h.did) { h.did = true; h.on.clear(); say('gush', { a: h.a + (h.off ?? 0), far: d.far, by: d.id }); } return h.wide * (last ? 1.35 : 1); };
  /** 分裂射: what flies off from where one was hit. */
  const pieces = (h, to) => { if (h.d.split > 0) for (const m of others(h, h.d.split, to, 7.5)) state.hits.push({ ...h, mode: 'fling', speed: 27, on: new Map(), t: 0, T: 2, delay: 0, next: false, part: true, sure: false, lost: false, to: m, k: 0.4, z: 0.9, a: atan2(m.y - h.y, m.x - h.x) }); };
  /** 打倒再甩: one more from there at once, a few in a row. */
  const encore = (h, to) => { if (!(h.d.encore > 0) || !to.gone || (h.more ?? 0) > 2) return; const [m] = others(h, 1, to, 12); if (m) state.hits.push({ ...h, mode: 'fling', speed: 27, on: new Map(), t: 0, T: 2, delay: 0, next: false, part: false, sure: false, lost: false, chain: 0, more: (h.more ?? 0) + 1, to: m, k: h.d.encore, z: 0.9, a: atan2(m.y - h.y, m.x - h.x) }); };
  function strike(dt) {
    for (const h of [...state.hits]) {
      const { d } = h, OUT = d.far + 0.8;
      if (h.delay > 0) { h.delay -= dt; if (h.delay <= 0 && h.next) again(h); continue; }
      h.t += dt;
      const q = h.t / h.T;
      switch (h.mode) {
        case 'disc': {
          const u = h.T > 2 ? (h.t % 1.5) / 1.5 : q, r = u < 0.55 ? OUT * (1 - (1 - u / 0.55) ** 2) : OUT * (1 - ((u - 0.55) / 0.45) ** 2), a = h.a + 0.25 * sin(u * PI2);
          h.x = cos(a) * r; h.y = sin(a) * r; h.spin += dt * 13;
          near(h, 0.24, (m) => hypot(m.x - h.x, m.y - h.y) < h.R + body(m));
          break;
        }
        case 'spout': {      // turns towards the finger, or to where the crowd is
          if (h.wheel) {      // 云吞大风车: they go round as they are, everybody they pass is hit
            h.a += h.wheel * LAST.wantan.speed * dt;
            if ((h.tick -= dt) > 0) break;
            h.tick = 0.1; h.R = soaked(h, d);
            for (const m of targets()) if (there(m) && m.r < d.far + (m.boss ? WIDE : 0) && state.t - (h.on.get(m.id) ?? -9) >= 0.4) { const along = m.x * cos(h.a) + m.y * sin(h.a); if (along > 1 && abs(m.y * cos(h.a) - m.x * sin(h.a)) < h.R + body(m)) { h.on.set(m.id, state.t); touch(m, d, h.k ?? 1, h.id); } }
            break;
          }
          const to = (h.look = (h.wait = (h.wait ?? 0) - dt) <= 0 ? ((h.wait = 0.5), thick(0.13, d.far) + h.rear) : h.look ?? h.a), by = turn(to - h.a);
          h.a += max(-1.5 * dt, min(1.5 * dt, by));
          if ((h.tick -= dt) > 0) break;
          h.tick = 0.4; h.R = soaked(h, d);
          const a = h.a + h.off;
          for (const m of targets()) if (there(m) && m.r < d.far + (m.boss ? WIDE : 0)) { const along = m.x * cos(a) + m.y * sin(a); if (along > 1 && abs(m.y * cos(a) - m.x * sin(a)) < h.R + body(m)) { const had = m.chased; touch(m, d, (h.rear ? d.sign.k : 1) * (h.k ?? 1), h.id); if (h.rear) m.chased = had; } }
          break;
        }
        case 'shot':
          h.x += cos(h.a) * h.speed * dt; h.y += sin(h.a) * h.speed * dt;
          for (const m of targets()) if (there(m) && hypot(m.x - h.x, m.y - h.y) < 0.6 + body(m)) { if (h.on.has(m.id)) continue; h.on.set(m.id, 1); const left = touch(m, d, h.k ?? 1, h.id); say('land', { mode: 'shot', by: d.id, x: h.x, y: h.y, R: 0 }); goOn(h, m, left); h.t = h.T; break; }
          break;
        case 'pierce': h.x += cos(h.a) * h.speed * dt; h.y += sin(h.a) * h.speed * dt; near(h, 9, (m) => hypot(m.x - h.x, m.y - h.y) < h.R + body(m)); break;
        case 'orbit': { const a = h.a + h.way * h.t * 2.5, r = h.far + 0.5 * sin(h.t * 3 + h.a); h.x = cos(a) * r; h.y = sin(a) * r; h.dir = a + (h.way * PI) / 2; near(h, 0.8, (m) => hypot(m.x - h.x, m.y - h.y) < h.R + body(m)); break; }
        case 'lance':         // 穿透: through so many, and then it breaks
          h.x += cos(h.a) * h.speed * dt; h.y += sin(h.a) * h.speed * dt;
          near(h, 9, (m) => { if (h.left < 1 || hypot(m.x - h.x, m.y - h.y) > h.R + body(m)) return false; h.left--; say('land', { mode: 'ice', by: d.id, x: m.x, y: m.y, R: 0 }); return true; });
          if (h.left < 1 || hypot(h.x, h.y) > REACH + 2) { h.t = h.T; if (h.left < 1 && d.shatter > 0) { splash(h.x, h.y, 2.7, d, d.shatter, null, h.id); say('land', { mode: 'shatter', by: d.id, x: h.x, y: h.y, R: 2.7 }); } }
          break;
        case 'roll': {        // 滚球: to and fro; everything on its way, anew with every turn
          const by = d.speed ?? 19;
          h.x += cos(h.dir) * by * dt; h.y += sin(h.dir) * by * dt; h.way -= by * dt; h.spin += dt * 9; h.a = h.dir;
          near(h, 9, (m) => hypot(m.x - h.x, m.y - h.y) < h.R + body(m));
          if (h.way > 0) break;
          say('land', { mode: 'roll', by: d.id, x: h.x, y: h.y, R: 1.2 });
          if (d.juice > 0 && !h.part) { splash(h.x, h.y, 2.8, d, d.juice, null, h.id); say('land', { mode: 'juice', by: d.id, x: h.x, y: h.y, R: 2.8 }); }
          if (d.heavy > 0) h.k = (h.k ?? 1) + d.heavy;
          // 霸王肉丸: three small ones fly off with every turn
          if (h.huge && h.left > 1) for (let i = 0; i < LAST.gulurou.parts; i++) { const b = h.dir + PI + (i - (LAST.gulurou.parts - 1) / 2) * 0.75; state.hits.push({ ...h, on: new Map(), part: true, huge: false, t: 0, k: LAST.gulurou.k, R: LAST.gulurou.R * wide(), left: 1, dir: b, way: d.far * 1.2 }); }
          if (--h.left < 1) {
            h.t = h.T;
            // 咕噜肉 of its master: two smaller ones go on
            if (d.sign && !h.part) for (const side of [-1, 1]) state.hits.push({ ...h, on: new Map(), part: true, t: 0, k: d.sign.k, R: h.R * d.sign.R, left: Math.ceil(d.hops / 2), dir: h.dir + PI + side * 0.6, way: d.far });
            break;
          }
          // off to where many are, but always a long way: that is what makes it bounce
          h.on.clear();
          h.R = min(d.R * 2.4, h.R * (1 + d.swell));
          let to = null, top = -1;
          for (let i = 0; i < 9; i++) { const b = roll() * PI2, x = cos(b) * (d.far - 1), y = sin(b) * (d.far - 1), long = hypot(x - h.x, y - h.y); if (long < d.far * 0.8) continue; let n = 0; for (const m of mons) if (there(m) && !(d.low && m.air)) { const u = ((m.x - h.x) * (x - h.x) + (m.y - h.y) * (y - h.y)) / (long * long); if (u > 0 && u < 1 && abs((m.x - h.x) * (y - h.y) - (m.y - h.y) * (x - h.x)) / long < h.R + 0.5) n++; } if (n > top) { top = n; to = { x, y, long }; } }
          const k = kings.find((o) => !isOut(o) && o.r < d.far + WIDE);
          if (k && h.left % 2 === 0) to = { x: k.x, y: k.y, long: hypot(k.x - h.x, k.y - h.y) + 1.5 };
          to ??= { x: -h.x, y: -h.y, long: 2 * hypot(h.x, h.y) };
          h.dir = atan2(to.y - h.y, to.x - h.x); h.way = to.long;
          break;
        }
        case 'twister': {     // 龙卷风: goes after the crowd and takes along whom it meets
          if (h.t < 0.45) break;
          if ((h.look = (h.look ?? 0) - dt) <= 0) { h.look = 0.7; h.to = heap([], d.far, false, true); }
          if (h.to) { const dx = h.to.x - h.x, dy = h.to.y - h.y, long = hypot(dx, dy); if (long > 0.4) { const by = min(long, 3.4 * dt); h.x += (dx / long) * by; h.y += (dy / long) * by; } }
          if (d.swirl > 0) { h.wide ??= h.R; h.R = h.wide * (1 + d.swirl * min(1, (h.t - 0.45) / 2.4)); }
          for (const m of mons) if (there(m) && !m.orbit && m.big < 1.8) { const dx = h.x - m.x, dy = h.y - m.y, long = hypot(dx, dy); if (long < h.R + 1.6 && long > 0.5) { const by = min(long, 6.5 * dt) / long, a = 1.1 * dt; m.x += dx * by - dy * a; m.y += dy * by + dx * a; m.back = 0; m.tired = true; m.pulled = state.t + 1; } }
          if ((h.tick -= dt) <= 0) { h.tick = 0.5; splash(h.x, h.y, h.R, d, 1 + d.whip * floor((h.t - 0.45) / 0.5), null, h.id); }
          if (d.sign && h.t >= h.T) { const R = h.R * d.sign.R; splash(h.x, h.y, R, d, d.sign.k, null, h.id); say('land', { mode: 'burst', by: d.id, x: h.x, y: h.y, R }); }
          break;
        }
        case 'ring': {        // 飞饼旋风
          const r = 4 + (d.far - 4) * (0.5 - 0.5 * cos(q * PI2)), a = h.a + h.t * 2.7;
          h.x = cos(a) * r; h.y = sin(a) * r; h.spin += dt * 13;
          near(h, 0.5, (m) => hypot(m.x - h.x, m.y - h.y) < h.R + body(m));
          break;
        }
        case 'dragon': {      // 粿条游龙: turns after the next one and bites; a boss it bites again and again
          if (!h.to || isOut(h.to)) {
            let best = null, top = 1e9;
            for (const m of targets()) { if (!there(m) || m.r > d.far + (m.boss ? WIDE : 1) || state.t - (h.on.get(m.id) ?? -9) < 0.45) continue; const far = hypot(m.x - h.x, m.y - h.y) + 2.2 * abs(turn(atan2(m.y - h.y, m.x - h.x) - h.a)) + (h.on.has(m.id) ? 6 : 0) + 0.25 * m.r; if (far < top) { top = far; best = m; } }
            h.to = best; h.idle = best ? 0 : (h.idle ?? 0) + dt;
            if (h.idle > 0.7) { h.t = h.T; break; }
          }
          const way = 21 * dt;
          if (h.to) { const by = turn(atan2(h.to.y - h.y, h.to.x - h.x) - h.a), close = hypot(h.to.x - h.x, h.to.y - h.y) < 2.4 ? 30 : 13; h.a += max(-close * dt, min(close * dt, by)); } else h.a += 2 * dt;
          h.x += cos(h.a) * way; h.y += sin(h.a) * way;
          if (h.to && hypot(h.to.x - h.x, h.to.y - h.y) < 0.75 + body(h.to)) {
            const m = h.to; h.on.set(m.id, state.t); h.to = null;
            const left = touch(m, d, 1, ++throws, !!d.sign && ++d.count % d.sign.by === 0); goOn({ ...h, mode: 'fling', speed: 27, part: true }, m, left); pieces(h, m); encore(h, m);
            say('land', { mode: 'fling', by: d.id, x: m.x, y: m.y, R: 0 });
            if (--h.left < 1) h.t = h.T;
          }
          break;
        }
        case 'plate':         // 铁板大蚝煎: it goes on frying
          if ((h.tick -= dt) <= 0) { h.tick = 0.5; splash(h.x, h.y, h.R, d, h.k, null, h.id); say('land', { mode: 'plate', by: d.id, x: h.x, y: h.y, R: h.R }); }
          break;
        case 'berg':          // 冰山爆发
          h.R = 1.6 + (h.far - 1.6) * min(1, h.t / 0.75); if (h.t < 0.85) near(h, 9, (m, r) => r < h.R + body(m));
          break;
        case 'lava':          // 咖喱火山
          if ((h.tick -= dt) <= 0) { h.tick = 0.5; splash(h.x, h.y, h.R, d, LAST.currymee.k, null, h.id); }
          break;
        case 'cloud': {       // 参巴雷云
          if ((h.look = (h.look ?? 0) - dt) <= 0) { h.look = 0.5; h.to = kings.find((o) => !isOut(o) && o.r < d.far + WIDE && h.id % 2) ?? heap([], d.far, false, true); }
          if (h.to) { const dx = h.to.x - h.x, dy = h.to.y - h.y, long = hypot(dx, dy); if (long > 0.5) { const by = min(long, 5 * dt); h.x += (dx / long) * by; h.y += (dy / long) * by; } }
          if ((h.tick -= dt) > 0) break;
          h.tick = LAST.sambalprawn.gap / (1 + 0.55 * (d.n - 1));
          let best = null, top = -1;
          for (const m of targets()) { if (!there(m) || hypot(m.x - h.x, m.y - h.y) > h.R + body(m)) continue; const by = (m.boss ? 40 : 0) + REACH - m.r + roll() * 8; if (by > top) { top = by; best = m; } }
          if (!best) { h.tick = 0.1; break; }
          const line = [{ x: best.x, y: best.y }];
          touch(best, d, 1 + d.charge * min(5, h.nth ?? 0), ++throws); h.nth = (h.nth ?? 0) + (best.gone ? 1 : 0);
          if (d.jolt > 0) splash(best.x, best.y, 2.6, d, d.jolt, best, h.id);
          say('land', { mode: 'bolt', by: d.id, x: best.x, y: best.y, R: d.jolt > 0 ? 2.6 : 1.2 });
          if (best.gone && h.free > 0) { h.free--; h.tick = 0.09; }      // it goes on at once when one is done
          state.hits.push({ id: ++throws, mode: 'bolt', d, t: 0, T: 0.34, on: new Map(), line, seed: roll() * 99, from: h });
          break;
        }
        case 'pop': if (h.t > 0.12 && !h.did) { h.did = true; splash(h.x, h.y, h.R, d, h.k, null, h.id); say('land', { mode: 'burst', by: d.id, x: h.x, y: h.y, R: h.R }); } break;
        case 'arc': case 'bolt': break;
        case 'nova': h.R = 2 + (h.far - 2) * (1 - (1 - q) ** 2); near(h, 9, (m, r) => r < h.R + body(m)); break;
        case 'dash': {
          const out = q < 0.5, r = 1.8 + (OUT - 1.8) * (out ? q * 2 : 2 - q * 2);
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
          if (far > way) { h.x += ((h.tx - h.x) / far) * way; h.y += ((h.ty - h.y) / far) * way; h.z = max(0.8, h.z - dt * 2); break; }
          h.x = h.tx; h.y = h.ty; h.t = h.T;
          if (!h.lost) { const left = touch(to, d, h.k ?? 1, h.id, h.sure); if (d.role !== 'burn') goOn(h, to, left); }
          if (!h.chain) { if (!h.part) pieces(h, to); else if (d.bits > 0 && !h.bit) for (const m of others(h, 1, to, 7.5)) state.hits.push({ ...h, on: new Map(), t: 0, T: 2, lost: false, bit: true, to: m, k: d.bits, z: 0.9, a: atan2(m.y - h.y, m.x - h.x) }); }
          if (!h.lost && !h.part) encore(h, to);
          const R = d.mode === 'flame' ? d.R * wide() : 0;
          if (R > 0) splash(h.x, h.y, R, d, 1, h.lost ? null : to, h.id);
          say('land', { mode: h.mode, by: d.id, x: h.x, y: h.y, R });
          break;
        }
        case 'crawl': {      // walks out sideways, from one side to the other
          const r = 2.4 + (REACH - 3) * q, a = h.a + h.side * 0.5 * sin(h.t * 2.6);
          h.x = cos(a) * r; h.y = sin(a) * r;
          near(h, 0.5, (m) => hypot(m.x - h.x, m.y - h.y) < h.R + body(m));
          break;
        }
        case 'shell':        // the one it hits gets all of it, those beside him what splashes
          if (h.t > 0.55 && !h.did) { h.did = true; let to = null, best = 1.7; for (const m of targets()) if (there(m)) { const far = hypot(m.x - h.x, m.y - h.y) - body(m); if (far < best) { best = far; to = m; } } if (to) touch(to, d, 1, h.id); splash(h.x, h.y, h.R, d, d.aside, to, h.id); say('land', { mode: 'shell', x: h.x, y: h.y, R: h.R }); }
          break;
        case 'flip':
          for (let n = 0; n < h.T / 0.55 - 1; n++) if (h.t > 0.4 + 0.55 * n && (h.did ?? 0) === n) {
            const last = n === d.flips + 1; h.did = n + 1; if (n && d.widen > 0) h.R *= 1 + d.widen;
            splash(h.x, h.y, h.R, d, last && d.slam > 0 ? 1 + d.slam : 1, null, h.id, !!d.sign && n > 0); say('land', { mode: 'flip', by: d.id, x: h.x, y: h.y, R: h.R, heavy: h.plate || (last && d.slam > 0) });
            if (h.plate && last) state.hits.push({ id: h.id, mode: 'plate', d, t: 0, T: LAST.ohchien.long, on: new Map(), x: h.x, y: h.y, a: h.a, R: h.R, k: LAST.ohchien.k, tick: 0.5 });
          }
          break;
        case 'rain':
          if (h.t > 0.42 && !h.did) { h.did = true; splash(h.x, h.y, h.R, d, 1, null, h.id); say('land', { mode: 'rain', x: h.x, y: h.y, R: h.R }); }
          break;
        case 'pull':
          if (h.t < 0.45) break;
          for (const m of mons) if (there(m) && !m.orbit && m.big < 1.8) { const dx = h.x - m.x, dy = h.y - m.y, far = hypot(dx, dy); if (far < h.R + 0.4 && far > 0.3) { const by = min(far, 8 * dt); m.x += (dx / far) * by; m.y += (dy / far) * by; m.back = 0; } }
          if ((h.tick -= dt) <= 0) { h.tick = 0.4; splash(h.x, h.y, h.R * 0.75, d, 1, null, h.id); }
          break;
        case 'bomb': case 'blast':
          if (h.t > (h.mode === 'blast' ? 0.42 : 0.6) && !h.did) {
            h.did = true; splash(h.x, h.y, h.R, d, h.k ?? 1, null, h.id);
            if (d.lava > 0 && !h.part) state.hits.push({ id: h.id, mode: 'lava', d, t: 0, T: d.lava, on: new Map(), x: h.x, y: h.y, a: h.a, R: h.R * LAST.currymee.wide, tick: 0.3 });
            if (d.drops > 0 && !h.part) { const list = others(h, 40, null, 9).filter((m) => hypot(m.x - h.x, m.y - h.y) > h.R * 0.9); for (let i = 0; i < d.drops; i++) { const m = list.length ? list.splice(floor(roll() * list.length), 1)[0] : null, a = roll() * PI2, x = m?.x ?? h.x + cos(a) * 5, y = m?.y ?? h.y + sin(a) * 5; state.hits.push({ ...h, on: new Map(), t: 0, delay: 0, did: false, part: true, k: grow ? 0.62 : 0.5, R: h.R * 0.62, x, y, fx: h.x, fy: h.y, a: atan2(y - h.y, x - h.x) }); } }
            say('land', { mode: h.mode, by: d.id, x: h.x, y: h.y, R: h.R }); }
          break;
        case 'pool': case 'ink': case 'vine':
          if (h.t > 0.45 && (h.tick -= dt) <= 0) { h.tick = 0.5; splash(h.x, h.y, h.R, d, 1, null, h.id); if (!h.did) { h.did = true; say('land', { mode: h.mode, by: d.id, x: h.x, y: h.y, R: h.R }); } }
          break;
        case 'bounce': case 'hop': {
          if (!h.to) {
            let best = null, top = 99;
            for (const m of targets()) { if (h.on.has(m.id) || !there(m)) continue; const far = hypot(m.x - h.x, m.y - h.y) + (h.first ? 3 * abs(turn(atan2(m.y, m.x) - h.a)) : 0) - (m.boss ? 3 : 0) + (h.mate && h.mate.to === m ? 7 : 0); if (far < top && m.r < max(d.far, REACH) && !(h.mode === 'hop' && far > (h.mate ? 14.5 : 7.5))) { top = far; best = m; } }
            if (!best || h.left < 1) { h.t = h.T; break; }
            h.to = best; h.x0 = h.x; h.y0 = h.y; h.u = 0; h.far = hypot(best.x - h.x, best.y - h.y);
          }
          h.u += (dt * 25) / max(2.2, h.far);
          const m = h.to, u = min(1, h.u);
          h.x = lerp(h.x0, m.x, u); h.y = lerp(h.y0, m.y, u); h.z = 0.8 + sin(u * PI) * (0.6 + h.far * 0.2);
          if (u >= 1) { h.left--; h.first = false; h.to = null; h.on.set(m.id, 1); const by = 1 + d.rise * min(5, h.nth ?? 0); if (!isOut(m)) touch(m, d, by, h.id); h.nth = (h.nth ?? 0) + 1;
            if (h.gold) { splash(h.x, h.y, LAST.carrotcake.R, d, by * LAST.carrotcake.k, m, h.id); say('land', { mode: 'quake', by: d.id, x: h.x, y: h.y, R: LAST.carrotcake.R }); }
            if (d.halves > 0 && h.nth === 4 - d.halves && !h.part && h.left > 0) state.hits.push({ ...h, on: new Map(h.on), part: true, to: null, gold: false, mate: h });
            if (d.crumbs > 0 && h.left < 1) { splash(h.x, h.y, 2.5, d, d.crumbs, null, h.id); say('land', { mode: 'crumbs', by: d.id, x: h.x, y: h.y, R: 2.5 }); }
            if (h.mode === 'hop' && m.gone && (h.free ?? 0) < 10) { h.free = (h.free ?? 0) + 1; h.left++; } say('land', { mode: h.mode, by: d.id, x: h.x, y: h.y, R: 1 }); }
          break;
        }
        case 'rider': {
          const a = h.a + h.t * 3.1;
          h.x = cos(a) * 8.6; h.y = sin(a) * 8.6; h.dir = a + PI / 2;
          for (const o of mons) if (h.left > 0 && there(o) && o.big < 1.6 && !o.orbit && hypot(o.x - h.x, o.y - h.y) < 2.6) { h.left--; delivered(o, HAND); }
          break;
        }
        case 'fire': {       // 龙火超辣: a cone of fire, on the thickest side or on the boss
          if ((h.tick -= dt) > 0) break;
          h.tick = 0.4;
          for (const o of targets()) if (there(o) && o.r < REACH - 1 && abs(turn(atan2(o.y, o.x) - h.a)) < 0.42) burnOnce(o, h.by * 0.4);
          break;
        }
        case 'whirl': {      // 辣到飞起: the same cone goes round, half the way or all of it; a boss burns all the while
          h.a = h.from + h.round * q;
          if ((h.tick -= dt) > 0) break;
          h.tick = 0.2;
          for (const o of targets()) if (there(o) && (o.boss || (o.r < REACH && abs(turn(atan2(o.y, o.x) - h.a)) < 0.42))) burnOnce(o, h.by * (o.boss ? 0.1 : 0.2), d);
          break;
        }
        case 'durian': {     // 榴莲雨: on the big ones; as hard as the strongest dish of the evening
          if (h.t < 0.42 || h.did) break;
          h.did = true;
          const { to } = h, n = max(HAND.hit * 6, ...main.map((d) => d.hit * 3)) * power();
          say('land', { mode: 'durian', x: h.x, y: h.y, R: 2.2 });
          for (const o of mons) if (o !== to && there(o) && hypot(o.x - h.x, o.y - h.y) < 2.8 + body(o)) { hurt(o, n * 0.6, HAND, false); if (!isOut(o)) { if (!o.cool) push(o, 2.5); daze(o, 2); } }
          if (isOut(to)) break;
          if (!to.boss) { hurt(to, n * (to.K.elite ? h.by : 1), HAND, true); if (!isOut(to)) { if (!to.cool) push(to, 2.5); daze(to, 2); } break; }
          const by = max(0, min(n * h.by, to.full * h.most, to.full * BOSS.fruit[2] - (to.fruit ?? 0)));
          if (by > 0) { to.fruit = (to.fruit ?? 0) + by; hitKing(to, by, HAND, true, 0); }
          break;
        }
        case 'hell':
          if ((h.tick -= dt) > 0) break;
          h.tick = 0.4;
          for (const o of targets()) if (there(o) && o.r < 10.5) burnOnce(o, h.by * 0.4);
          break;
        default:
      }
    }
    if (state.hits.some((h) => h.t >= h.T)) state.hits = state.hits.filter((h) => h.t < h.T);
  }
  const burnOnce = (m, times, d = HAND) => { const n = HAND.hit * power() * times; if (m.boss) hitKing(m, n, d, false, 0, true); else hurt(m, n, d, false, true); };

  /* ------------------------------------------------------------------ bosses */
  function bossComes(boss) {
    // 双 boss: further apart, so that both can be seen and tapped
    const two = foes && comers.filter(({ at }) => at === boss.at).length > 1, a = PI / 2 + (two ? (boss.far ? 0.8 : -0.8) : kings.length ? 0.45 : -0.45), r = FIELD - 3, size = boss.size - 1, can = foes ? traitOf(boss) ?? {} : {}, life = BOSS.life[size] * tough * harder(state.wave) * trait.life ** 0.5 * (boss.part ?? 1) * (can.rises ? 1 / (1 + RISE.part) : 1);
    kings.push({ boss, can, film: can.film ?? 0, left: can.far ? LONG.most : 0, load: LONG.every * 0.6, at: 1, id: ++ids, x: cos(a) * r, y: sin(a) * r, r, hp: life, full: life, born: 0, big: boss.size === 2 ? 1 : 0.8, step: 0, count: 0, must: 0, wait: 3, fall: 0, bite: BOSS.bite, white: 0, held: 0, stun: 0, burnt: 0, shield: 0, hide: 0, turn: 0, on: new Set(), fire: null, smoke: null, slow: 0, chill: 1, firm: stage >= FIRM, blind: 0 });
    state.shake = 0.6;
    say('boss', { boss });
  }
  function hitKing(k, n, d, crit, id, soft = false) {
    if (isOut(k) || k.hide > 0) { if (k.hide > 0 && !soft) say('miss', { x: k.x, y: k.y }); return; }
    if (k.shield > 0 && !soft) { if (!k.on.has(id)) { k.on.add(id); k.shield--; } say('miss', { x: k.x, y: k.y }); return; }
    if (k.film > 0 && !soft) { k.film--; k.white = 0.1; say('film', { x: k.x, y: k.y, big: 2.4, gone: k.film === 0 }); return; }
    const sore = foes && !!k.boss.fears?.includes(d.feat);
    let by = n * (sore ? (k.boss.size === 2 ? WEAK.big : WEAK.small) : 1) * (k.fall > 0 ? BOSS.twice : 1) * (d.id ? 1 + (force.boss ?? 0) : 1);
    if (soft && d.staff) { const room = k.full * (d.deep ?? BOSS.burnt) - k.burnt; by = min(by, max(0, room)); k.burnt += by; if (by <= 0) return; }
    if (k.can.skin) by = min(by, k.full * k.can.skin);
    d.dealt += min(by, k.hp);
    k.hp -= by;
    if (!soft) k.white = 0.1;
    say('hit', { x: k.x, y: k.y, big: 2.4, n: round(by), crit, soft, feat: d.feat, weak: k.fall > 0, sore, boss: true, by: d.id });
    if (k.count > 0 && !soft && id && !k.on.has(id)) { const p = state.aim; if (p && state.t - p.t < GUARD.calm + 0.4 && hypot(p.x - k.x, p.y - k.y) < BOSS.ring) { k.on.add(id); if (--k.must <= 0) breakOff(k); } }
    if (k.hp > 0 && k.can.blinks && k.r > BOSS.stop + 1 && k.hp < k.full * (k.at - 0.3)) { k.at -= 0.3; const r = max(BOSS.stop + 0.1, k.r - k.can.blinks), from = { x: k.x, y: k.y }; k.x *= r / k.r; k.y *= r / k.r; k.r = r; say('blink', { ...from, to: [k.x, k.y] }); }
    if (k.hp <= 0 && k.can.rises && !k.risen) { k.risen = true; k.down = RISE.down; k.hp = 0; k.count = k.fall = k.stun = 0; k.wait = BOSS.every; k.fire = k.smoke = null; state.shake = 0.6; say('falls', { x: k.x, y: k.y, big: 2.4, boss: k.boss }); return; }
    if (k.hp <= 0) { if (k.can.splits) for (let i = 0; i < k.can.splits; i++) come('mini', { x: k.x + cos(i * 2.4) * 2.4, y: k.y + sin(i * 2.4) * 2, hop: 0.45, look: plainNow() }); k.done = 0.01; k.hp = 0; state.bosses++; state.shake = 0.9; if (k.boss.size === 1 && state.wave < waves) state.extra++; book(d.price, 40 * k.boss.size); say('felled', { x: k.x, y: k.y, boss: k.boss }); }
  }
  function breakOff(k) { k.count = 0; k.fall = BOSS.falls; k.wait = BOSS.every; k.hp = max(1, k.hp - k.full * BOSS.crack); state.shake = 0.6; say('break', { x: k.x, y: k.y }); }
  const TRICKS = {
    lock: (n) => { const d = pickOne(main); d.off = n; return d.name; }, spill: () => { for (const d of dishes) d.cook = 0; }, slow: (n) => { state.damp = n; }, stop: (n) => { for (const d of dishes) d.off = max(d.off, n); },
    call: (n, k) => { for (let i = 0; i < n; i++) come(plainNow(), { x: k.x + cos(i) * 2.6, y: k.y + sin(i) * 2.6, hop: 0.45 }); }, rush: (n) => { state.hasten = n; }, mend: (_, k) => { for (const m of mons) if (hypot(m.x - k.x, m.y - k.y) < 8.4) m.hp = m.full; },
    heal: (n, k) => { k.hp = min(k.full, k.hp + k.full * n); }, buff: (_, k) => { for (const m of mons) if (hypot(m.x - k.x, m.y - k.y) < 7) { m.full *= 2; m.hp *= 2; } }, split: (n, k) => { for (let i = 0; i < n; i++) come('mini', { x: k.x + cos(i * 0.63) * 3, y: k.y + sin(i * 0.63) * 3, hop: 0.45, look: foes ? plainNow() : null }); },
    strike: (n) => { for (const c of crew) c.t += n; }, roar: (n) => { lose(bitten(usual * n, force), 'bite'); }, hide: (n, k) => { k.hide = n; }, jump: (_, k) => { const r = BOSS.stop + 0.1; k.x *= r / k.r; k.y *= r / k.r; }, ring: (n) => { if (state.ult) state.ult.left = min(state.ult.every, state.ult.left + n); }, shield: (n, k) => { k.shield = n; k.on.clear(); },
  };
  function trick(k) {
    const { act, size, skill, does } = k.boss, { turns, ...acts } = act, list = Object.entries(acts), now = turns ? [list[k.turn++ % list.length]] : list;
    lose(bitten(usual * BOSS.miss[size - 1], force), 'bite');
    const what = now.map(([id, n]) => TRICKS[id](n, k)).find((word) => typeof word === 'string');
    state.shake = 0.9;
    say('trick', { skill, does, dish: what ?? null });
  }
  function bossSteps(dt) {
    for (const k of kings) {
      k.born += dt; k.white -= dt; k.fall -= dt; k.hide -= dt;
      k.r = hypot(k.x, k.y);
      if (k.done) { k.done += dt; if (k.done > 1.1) k.out = true; continue; }
      if (k.down > 0) { if ((k.down -= dt) <= 0) { k.hp = k.full * RISE.part; say('rises', { x: k.x, y: k.y, big: 2.4, boss: k.boss }); } continue; }
      if (k.can.mends && k.hp > 0) k.hp = min(k.full, k.hp + k.full * k.can.mends * dt);
      if (k.fall > 0 || k.born < 1.2) continue;
      if (k.stun > 0) { k.stun -= dt; continue; }
      if (k.count > 0) { if ((k.count -= dt) <= 0) { k.wait = BOSS.every; k.count = 0; trick(k); } continue; }
      // the far one of two stands out there and throws, until he has nothing left
      if (k.left > 0 && k.r <= LONG.at) { if ((k.load -= dt * (k.slow > 0 ? max(0.6, k.chill) : 1)) <= 0) { k.load = LONG.every; k.left--; state.shots.push({ x: k.x, y: k.y, t: 0, T: AFAR.fly, what: LONG.throws[k.boss.stage] ?? 'pack', takes: usual * k.boss.hit * LONG.by, big: 2 }); say('throw', { x: k.x, y: k.y, what: LONG.throws[k.boss.stage] }); } k.slow = max(0, (k.slow ?? 0) - dt); k.step += dt * 2; } else if (k.r <= BOSS.stop + 0.05) { if ((k.bite -= dt) <= 0) { k.bite = BOSS.bite / (1 + (k.can.rage ?? 0) * 0.5 * (1 - k.hp / k.full)); state.shake = 0.5; lose(bitten(usual * k.boss.hit, force), 'bite'); } } else { const v = BOSS.pace * dt * (k.slow > 0 ? max(0.6, k.chill) : 1) * (1 + (k.can.rage ?? 0) * (1 - k.hp / k.full)); k.slow = max(0, (k.slow ?? 0) - dt); if (k.blind > 0) { k.blind -= dt; const x = k.x; k.x -= (k.y / k.r) * k.side * v; k.y += (x / k.r) * k.side * v; } else { k.x -= (k.x / k.r) * v; k.y -= (k.y / k.r) * v; } k.step += dt * 5; }
      // two of them never do it at once
      if ((k.wait -= dt) <= 0) { if (kings.some((o) => o !== k && !o.done && (o.count > 0 || o.wait > BOSS.every - 2))) { k.wait = 1; continue; } if (k.hush > state.t) { k.wait = BOSS.every; continue; } k.count = BOSS.warn; k.must = BOSS.hits; k.on.clear(); say('warn', { boss: k.boss }); }
    }
    for (let i = kings.length - 1; i >= 0; i--) if (kings[i].out) kings.splice(i, 1);
  }

  /* ------------------------------------------------------------------- staff */
  const all = () => mons.filter((m) => m.born > 0.12 && !m.gone && !m.orbit && m.r < FIELD), SEA = { ...HAND, burn: 0, long: 4, most: 6, adds: 1, feat: 'fire', mode: 'flame', role: 'burn' };      // SEA: the fire of 火海
  const nearest = (n) => mons.filter((m) => there(m) && !m.orbit && m.r < REACH).sort((a, b) => a.r - b.r).slice(0, n);
  /** A boss is held for a moment only, all in all no longer than BOSS.held; blind: he keeps walking, but not towards the shop. Later ones do not mind at all. */
  const hold = (k, by, blind = false) => { if (k.firm) { if (!(k.told > state.t)) { k.told = state.t + 4; say('firm', { x: k.x, y: k.y }); } return; } const n = min(max(0, BOSS.held - k.held), by); if (blind) { k.blind = max(k.blind, n * 2); k.side = roll() < 0.5 ? 1 : -1; } else k.stun = max(k.stun, n); k.held += n; };
  const stun = (list, by) => { for (const m of list) if (!(m.rest > state.t) && !m.cool) { m.tired = true; m.stun = by; m.rest = state.t + by + REST; } };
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
    lure: (c) => { for (const m of nearest(c.many)) if (!m.cool) { m.tired = true; m.lured = c.by; } },
    howl: (c) => { const list = nearest(c.many); stun(list, c.by); for (const m of list) push(m, 4); },
    // the hidden six: whoever is on the field
    scatter: (c) => { stun(all(), c.by); state.scatter = c.by; state.richly = c.many; },
    night: (c) => { state.night = c.by; for (const m of all()) if (!m.cool) { m.tired = true; m.blind = c.by; m.sees = state.t + c.by + REST; m.back = 0.5; } },
    hall: (c) => { state.hall = min(12, c.by); },
    sea: (c) => { const d = { ...SEA, burn: c.by }; for (const m of [...all(), ...kings]) if (!isOut(m)) light(m, d, min(d.most, c.many)); },
    // three for every big one, the rest where it is thickest
    durian: (c) => {
      const big = [...kings.filter((k) => !isOut(k)), ...mons.filter((m) => there(m) && m.K.elite)], at = [];
      for (let i = 0; i < c.many; i++) {
        const to = i < big.length * 3 && i < c.many * 0.67 ? big[i % big.length] : heap(at) ?? big[i % max(1, big.length)] ?? at[i % max(1, at.length)];
        if (!to) break;
        if (!big.includes(to)) at.push(to);
        state.hits.push({ id: 0, mode: 'durian', d: HAND, t: 0, T: 0.75, delay: i * 0.13, on: new Map(), to, x: to.x, y: to.y, by: c.by, most: (BOSS.fruit[c.grade >= HIGH ? 1 : 0] * (1 + (c.more ?? 0))) / c.many });
      }
    },
    whirl: (c) => { const k = kings.find((o) => !isOut(o)), T = SKILLS[17].long, round_ = c.many > 1 ? PI2 : PI, mid = k ? atan2(k.y, k.x) : thick(0.8); state.hits.push({ id: 0, mode: 'whirl', d: { ...HAND, deep: BOSS.deep }, t: 0, T, from: mid - round_ / 2, a: mid - round_ / 2, round: round_, by: c.by, tick: 0, on: new Map() }); },
    icetea: (c) => { const list = nearest(170); stun(list, c.by * 0.7); for (const m of list) freeze(m, c.by * 1.6, 0.3); for (const k of kings) { hold(k, 1); freeze(k, 6); } },
    woks: () => { for (let i = 0; i < 3; i++) for (const d of main) if (!(d.off > 0)) send(d, i ? (roll() - 0.5) * 3 : 0); state.sure = 2.4; },
    returns: (c) => { for (const m of nearest(170)) push(m, 5 + c.by); for (const k of kings) if (!isOut(k) && !k.firm) push(k, 2.5); },
    hush: (c) => { for (const k of kings) { k.hush = state.t + 10; if (k.count > 0) breakOff(k); } SKILL.fire({ by: c.by * 1.5 }); },
    oldname: () => { heal(state.full * 0.08); state.safe = 6; },
    hell: (c) => { state.hits.push({ id: 0, mode: 'hell', d: HAND, t: 0, T: 6, by: c.by * 0.8, tick: 0, on: new Map() }); },
  };
  const push = (m, by) => { m.tired = true; const r = hypot(m.x, m.y), to = min(FIELD - 4, r + by * 1.5 * (m.big > 1.3 ? 0.6 : 1)); m.x *= to / r; m.y *= to / r; m.hop = 0.45; };
  function heal(n) { const was = state.rep; state.rep = min(state.full, state.rep + n * (1 + (help.heal ?? 0))); if (state.rep > was) say('heal', { n: round(state.rep - was) }); }
  function staff(dt) {
    if (state.t < 5) return;
    for (const c of crew) {
      if ((c.t -= dt) > 0 || state.t < state.turn) continue;      // one after the other: each is seen, and none is lost on those another one holds already
      const does = c.does ?? SKILLS[c.id].does, busy = mons.length >= 8 || kings.length > 0;
      if (!busy || (does === 'heal' && state.rep > state.full * 0.97) || (does === 'freeze' && nearest(5).filter((m) => m.r < 8.5).length < 5)) { c.t = 0.6; continue; }
      c.t = c.every; state.turn = state.t + 2.4;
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
    if (ult.does === 'swift') for (const m of targets()) if (there(m) && m.r < 13) { if (m.boss) hitKing(m, HAND.hit * power() * ult.by, HAND, true, 0); else hurt(m, HAND.hit * power() * ult.by, HAND, true); }
    say('ult', { name: ult.name, text: ult.text });
    return true;
  }

  /* ------------------------------------------------------------------ events */
  function eventStarts(id) {
    const { long } = EVENTS[id];
    state.event = { id, left: long, long };
    if (id === 'rider') state.hits.push({ id: 0, mode: 'rider', d: HAND, t: 0, T: 4, a: roll() * PI2, left: 14, on: new Map(), x: 0, y: -8.6 });
    if (id === 'packets') for (let i = 0; i < 14; i++) { const a = (i / 14) * PI2, r = 8 + roll() * 5; come('packet', { x: cos(a) * r, y: sin(a) * r, hop: 0.45 }); }
    if (id === 'gas') { const d = pickOne(main); d.off = long; state.event.dish = d.id; }
    if (id === 'rich') come('rich', { a: roll() * PI2, look: foes ? plainNow() : null });
    if (id === 'lorry') { state.event.a = roll() * PI2; state.event.n = round((8 + 26 * far(state.wave)) * min(1.2, crowd * trait.many)); state.event.gap = 0; }
    if (id === 'football' || id === 'live') { const by = round(state.batch.n * (id === 'live' ? 0.2 : 0.4)); state.batch.left += by; state.batch.n += by; }
    say('event', { id });
  }
  function eventSteps(dt) {
    const e = state.event;
    if (!e) return;
    e.left -= dt;
    if (e.id === 'lorry' && e.n > 0 && (e.gap -= dt) <= 0) { e.gap = 0.16; e.n--; come(plainNow(), { a: e.a + (roll() - 0.5) * 0.3 }); }
    if (e.left <= 0) { if (e.id === 'packets') for (const m of mons) if (m.orbit) m.gone = true; state.event = null; }
  }
  const eventIs = (id) => state.event?.id === id;

  /* ------------------------------------------------------------------- cards */
  const CARD = {
    now: (d, stat) => ({ hit: d.hit * state.shop.hit, every: d.every / state.shop.every, R: d.R / FOOD[d.id].R, burn: d.burn * state.shop.hit }[stat] ?? d[stat]),
    grow: (d, stat) => { const { by, add, less: soft } = stepOf(d.id, stat), plus = d.plus[stat] ?? 0, less = soft && d.ease.includes(stat) ? (1 + soft) / 2 : soft; d[stat] = add ? d[stat] + add + plus : d[stat] * (by + plus); if (stat === 'burn') d.hit *= by; if (less) d.hit *= less; if (d.cooks) d.burn = d.cooks * d.hit; },
  };
  function cardsNow() {
    const list = [];
    for (const d of main) for (const [stat, most] of Object.entries(d.tops)) if ((d.had[stat] ?? 0) < most) {
      const { after: first } = stepOf(d.id, stat);
      if (first && !d.had[first]) continue;      // 有先后: not before the one it goes on from
      const after = { ...d };
      CARD.grow(after, stat);
      list.push({ id: `${d.id}.${stat}`, from: 'dish', dish: d.id, stat, rare: stepOf(d.id, stat).rare, lure: d.lure, was: CARD.now(d, stat), to: CARD.now(after, stat), have: d.cards, evolves: GUARD.focus.includes(d.cards + 1) });
    }
    // 飞饼 takes something from one of the dishes that are on, once in a run
    const base = grow ? main.find(({ id }) => id === BASE) : null;
    if (base && !base.mix) for (const [id, mix] of Object.entries(MIXES)) if (main.some((d) => d.id === id && d.cards >= MIX.cards)) list.push({ id: `${BASE}.${id}`, from: 'mix', dish: BASE, mix: id, stat: mix.stat, rare: 2, lure: MIX.lure, have: base.cards, was: 0, to: mix.stat === 'burn' ? mix.set.burn * CARD.now(base, 'hit') : mix.set[mix.stat] });
    for (const c of crew) if (!c.does && c.had < OWN.most) list.push({ id: `crew.${c.id}`, from: 'crew', who: c.id, grade: c.grade, rare: 1, was: c.by, to: c.by * (1 + OWN.by), every: [c.every, c.every * OWN.every], have: c.had });
    for (const [id, one] of Object.entries(SHOP)) if ((state.had[id] ?? 0) < one.most && !(id === 'mend' && state.rep > state.full * 0.6)) list.push({ id: `shop.${id}`, from: 'shop', shop: id, rare: one.rare, by: one.by });
    return list;
  }
  const fusionNow = () => (state.fused ? null : FUSIONS.find(({ faces }) => faces.every((face) => crew.some((c) => c.id === face && c.had > 0))) ?? null);
  /** 上菜: this dish comes on. */
  const joins = (d) => ({ id: `${d.id}.join`, from: 'join', dish: d.id, rare: attacks(d.id) ? 1 : 0, have: 0, gift: d.gift });
  let since = 0;
  /** One of those that wait, now and then: what attacks sooner than what helps. */
  function newcomer() {
    if (!pool.length || (roll() >= JOIN.odds && since < JOIN.wait)) { since++; return null; }
    since = 0;
    const weights = pool.map(({ id, lure }) => (attacks(id) ? lure : JOIN.aid));
    let x = roll() * weights.reduce((sum, n) => sum + n, 0), i = 0;
    while ((x -= weights[i]) > 0 && i < pool.length - 1) i++;
    return joins(pool[i]);
  }
  const ownerOf = ({ from, dish, who }) => (from === 'dish' || from === 'mix' ? dish : from === 'crew' ? `crew${who}` : from);
  /** Three cards of three different things; the dish that has had most is always among them, a 合体 as soon as it can be had. */
  function deal() {
    let left = cardsNow();
    const out = [], best = [...main].sort((a, b) => b.cards - a.cards)[0], take = (from) => { const weights = from.map((k) => ODDS[k.rare] * (k.lure ?? 1) * (k.from === 'shop' ? 0.35 : k.from === 'crew' ? 0.9 : 1)); let x = roll() * weights.reduce((sum, n) => sum + n, 0), i = 0; while ((x -= weights[i]) > 0 && i < from.length - 1) i++; const card = from[i]; out.push(card); left = left.filter((k) => ownerOf(k) !== ownerOf(card)); };
    const both = fusionNow();
    if (both) out.push({ id: `fusion.${both.id}`, from: 'fusion', fusion: both, rare: 3 });
    const own_ = best?.cards > 0 ? left.filter((k) => k.dish === best.id) : [];
    if (own_.length) take(own_);
    const fresh = out.length < 3 && newcomer();
    if (fresh) out.push(fresh);
    while (out.length < 3 && left.length) take(left);
    for (let i = out.length - 1; i > 0; i--) { const j = floor(roll() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }
  const stronger = (d, by) => Object.fromEntries(Object.entries(by).map(([key, n]) => [key, ['hit', 'R', 'burn', 'every'].includes(key) ? d[key] * n : d[key] + n]));
  /** 终极版: the last of them turns the attack into another one, whichever of the three red cards is taken. */
  const lastOnes = (d) => { const { base, picks } = LAST[d.id], then = { ...d }; for (const by of [base, ...d.lasts]) Object.assign(then, stronger(then, by)); return picks.map(([name, by], i) => { const [stat] = Object.keys(by); return { id: `${d.id}.last${i}`, from: 'last', dish: d.id, name, by, stat, rare: 4, was: CARD.now(then, stat), to: CARD.now({ ...then, ...stronger(then, by) }, stat), have: d.cards }; }); };
  /** 加强版: three for one dish alone, right after the card that made it so many. stat: what the card shows. */
  const strongOnes = (d) => grow && LAST[d.id] && d.cards >= GUARD.focus.at(-1) ? lastOnes(d) : EVOLVES[d.id].map(([name, by], i) => { const [stat] = Object.keys(by), after = { ...d, ...stronger(d, by) }; return { id: `${d.id}.strong${i}`, from: 'strong', dish: d.id, name, by, stat, rare: 3, was: CARD.now(d, stat), to: CARD.now(after, stat), have: d.cards }; });
  /** The player takes one of the three. Gives what it became, if it became something else. */
  function take(i) { events = told; return take_(i); }
  function take_(i) {
    const card = state.pick?.[i];
    if (!card) return null;
    state.pick = null;
    state.aim = null;
    if (card.from === 'join') {
      const [d] = pool.splice(pool.findIndex(({ id }) => id === card.dish), 1);
      d.cards = attacks(d.id) ? 1 : 0; d.crit += SHOP.crit.by * (state.had.crit ?? 0);
      dishes.push(d);
      if (attacks(d.id)) main.push(d);
      // a golden one brings one of its two 变化 with it
      const free = attacks(d.id) ? Object.keys(CHANGES[d.id] ?? {}) : [], gifts = [];
      for (let i = 0; i < d.gift && free.length; i++) { const [gift] = free.splice(floor(roll() * free.length), 1); CARD.grow(d, gift); d.had[gift] = 1; d.cards++; gifts.push(gift); }
      say('join', { id: d.id, gift: gifts[0] ?? null, gifts });
    }
    if (card.from === 'dish') {
      const d = dishes.find(({ id }) => id === card.dish);
      CARD.grow(d, card.stat);
      d.had[card.stat] = (d.had[card.stat] ?? 0) + 1;
      d.cards++;
      if (GUARD.focus.includes(d.cards)) state.strong = d;
    }
    if (card.from === 'mix') {
      const d = main.find(({ id }) => id === BASE), { feat, name, set } = MIXES[card.mix];
      Object.assign(d, set, { feat, mix: card.mix, called: name }); if (set.burn) { d.burn = set.burn * d.hit; d.cooks = set.burn; }
      d.cards++;
      if (GUARD.focus.includes(d.cards)) state.strong = d;
      say('mixed', { dish: BASE, mix: card.mix, name });
    }
    if (card.from === 'last') {
      const d = dishes.find(({ id }) => id === card.dish), { name, base } = LAST[d.id];
      for (const by of [base, ...d.lasts, card.by]) Object.assign(d, stronger(d, by));
      d.evolved++; d.last = true; d.called = name; d.cards++;
      say('evolve', { dish: d.id, name, last: true });
      return { evolved: name, dish: d.id };
    }
    if (card.from === 'strong') {
      const d = dishes.find(({ id }) => id === card.dish);
      Object.assign(d, stronger(d, card.by));
      d.evolved++; d.called = card.name; (d.strong ??= []).push(card.name); d.cards++;       // it counts as a card of this dish: the fifth and this one make six
      say('evolve', { dish: d.id, name: card.name });
      return { evolved: card.name, dish: d.id };
    }
    if (card.from === 'crew') { const c = crew.find(({ id }) => id === card.who); c.had++; c.by *= 1 + OWN.by; c.many = round(c.many * 1.15); c.every *= OWN.every; }
    if (card.from === 'fusion') { const { fusion } = card, both = crew.filter((c) => fusion.faces.includes(c.id)); state.fused = fusion.id; const [first] = both.sort((a, b) => a.grade - b.grade); Object.assign(first, { does: fusion.does, fusion, every: fusion.every, by: first.by, t: 1.2 }); crew.splice(crew.indexOf(both[1]), 1); say('fused', { fusion }); }
    if (card.from === 'shop') {
      state.had[card.shop] = (state.had[card.shop] ?? 0) + 1;
      if (card.shop === 'hit' || card.shop === 'every') state.shop[card.shop] *= card.by;
      if (card.shop === 'crit') for (const d of main) d.crit += card.by;
      if (card.shop === 'thick') { const n = state.full * card.by; state.full += n; state.rep += n; }
      if (card.shop === 'mend') heal(state.full * card.by);
      if (card.shop === 'life') state.lives++;
    }
    return { took: card.id };
  }

  /* -------------------------------------------------------------------- time */
  /** The next round begins. */
  function begin(w) {
    const n = size(w), now = form(w) ?? null, hole = now?.ring ?? FLOW.hole;
    state.wave = w; state.form = now; state.pair = pairs?.[w - 1] ?? []; state.batch = { n, left: n, t: 0, pour: (FLOW.pour + FLOW.more * far(w)) * (now?.pour ?? 1), hole, holes: w < 2 ? 0 : round(n * hole), ring: now?.ring ? roll() * PI2 : null };
    state.batch.left -= state.batch.holes; more = 0; next = 0.8;
    say('wave', { n: w, last: w === waves, form: now, fresh: foes ? state.pair.map(([id]) => id).filter((id) => !pairs.slice(0, w - 1).some((pair) => pair.some(([one]) => one === id))) : [] });
    for (const one of elites) if (one.at === w) one.in = 1 + roll() * 3;
    const event = plan.find(({ at }) => at === w);
    if (event) event.in = 0.6;
  }
  function spawn(dt) {
    const { batch } = state, w = state.wave, last = w >= waves, due = (list, f) => { for (const one of list) if (one.in > 0 && (one.in -= dt) <= 0) f(one); }, waiting = (list) => list.some((one) => one.in > 0);
    batch.t += dt;
    if (batch.left > 0) { more += dt * (batch.n / batch.pour) * (1 - batch.hole) * (w < 2 ? 1 / (1 - batch.hole) : 1); while (more > 1 && batch.left > 0) { more--; batch.left--; if (mons.length < GUARD.crowd) come(kindNow(), { gold: goldNow() }); } }
    if (batch.holes > 0 && (next -= dt) <= 0) { const heap = min(batch.holes, round(3 + (FLOW.heap - 3) * far(w))); next = (batch.pour * heap) / (batch.n * batch.hole); batch.holes -= heap; if (batch.ring !== null) batch.ring += PI2 * 0.382; if (mons.length < GUARD.crowd) rift(heap, undefined, undefined, batch.ring); }
    // the boss comes when his time has come, whoever is still walking about
    const out = batch.left <= 0 && batch.holes <= 0;
    if (out) for (const one of comers) if (one.at === w && !one.came) { one.came = true; batch.boss = state.t; one.in = 0.6; say('soon', { boss: one }); }
    due(elites, ({ kind }) => come(kind, { look: foes ? giant(kind) : null })); due(comers, bossComes); due(plan, ({ id }) => eventStarts(id));
    const walking = mons.reduce((n, m) => n + (m.orbit ? 0 : 1), 0) + state.rifts.reduce((n, r) => n + max(0, r.n), 0), still = !out || (kings.length > 0 && (last || state.t - batch.boss < FLOW.alone)) || waiting(comers) || waiting(elites) || waiting(plan);
    state.done = w ? 1 - min(1, (batch.left + max(0, batch.holes) + walking) / batch.n) : 0;
    if (still || walking > (last ? 0 : batch.n * FLOW.few)) { rest = FLOW.rest; return; }
    if ((rest -= dt) > 0) return;
    if (last) finish(true); else begin(w + 1);
  }
  function walk(dt) {
    const { rifts } = state, still = state.still > 0 || (eventIs('light') && state.event.left > 3), hurry = (state.hasten > 0 ? 1.6 : 1) * (eventIs('light') && !still ? 1.6 : 1) * (eventIs('rain') ? 0.85 : 1) * (state.combo >= GUARD.combo.slow ? 0.92 : 1), urging = mons.filter((m) => m.K.urges), mending = mons.filter((m) => m.K.mends && !(m.stun > 0) && !(m.down > 0));
    for (const r of rifts) { r.t += dt; if (r.n > 0 && (r.wait -= dt) <= 0) { r.wait = 0.1; r.n--; come(kindNow(), { x: r.x + (roll() - 0.5) * 1.8, y: r.y + (roll() - 0.5) * 1.5, body: roll() < 0.7 ? r.body : floor(roll() * 4), hop: 0.45 }); } if (r.n <= 0 && !r.end && r.t > 0.8) r.end = r.t; }
    if (rifts.some((r) => r.end && r.t - r.end > 0.5)) state.rifts = rifts.filter((r) => !r.end || r.t - r.end < 0.5);
    for (const m of mons) {
      m.born += dt; m.white -= dt; m.hop = max(0, m.hop - dt); if (m.hit > 0) m.hit -= dt;
      const r = max(0.01, hypot(m.x, m.y));
      m.r = r;
      if (m.down > 0) { if ((m.down -= dt) <= 0) { m.hp = m.full * RISE.part; m.seen = state.t; say('rises', { x: m.x, y: m.y, big: m.big }); } continue; }
      if (m.fire || m.smoke) { smoulder(m, dt, (n, d, what) => hurt(m, n, d, false, what)); if (m.gone || m.down > 0) continue; }
      const { K } = m;
      if (mending.length && m.hp < m.full && !K.mends) { const by = mending.find((o) => hypot(o.x - m.x, o.y - m.y) < 4.2); if (by) m.hp = min(m.full, m.hp + m.full * by.K.mends * dt); }
      if (m.stun > 0) { m.stun -= dt; continue; }
      if (still) continue;
      let v = m.v * hurry;
      if (urging.length && !K.urges && urging.some((o) => hypot(o.x - m.x, o.y - m.y) < 4.2)) v *= 1.35;
      if (K.rage) v *= 1 + K.rage * (1 - m.hp / m.full);
      if ((m.runs = !!m.runner && r < SPRINT.r && !m.tired)) v *= SPRINT.by;
      if (K.leaps) { if ((m.leap -= dt * (m.slow > 0 ? m.chill : 1)) <= 0 && r > 5) { m.leap = K.leaps; m.hop = 0.45; } if (m.hop > 0 && m.born > 0.5) v = 7.5 * hurry; }
      if (m.lured > 0) { m.lured -= dt; v = r > REACH + 2 ? 0 : -v; }      // 蝴蝶引路: the other way
      if (m.back > 0) { m.back -= dt * 2.4; v = -6 * m.back; }
      if (m.slow > 0) { m.slow -= dt; if (v > 0) v *= m.chill; }
      if ((m.rush = !!K.bang && r < FUSE.r && v > 0 && !(m.slow > 0 || m.mud > 0))) v *= FUSE.by;
      if (m.mud > 0) { m.mud -= dt; if (v > 0 && !(m.slow > 0)) v *= MUD.chill; }
      if (m.loot >= 0) {      // 飞贼: he has what he wanted, and away he goes
        v = m.back > 0 ? 0 : -v * THEFT.by;
        if (r > edge[floor((((atan2(m.y, m.x) % PI2) + PI2) % PI2) / PI2 * 64) % 64] - 0.5) { m.gone = true; taken.away -= m.loot; taken.lost += m.loot; say('robbed', { x: m.x, y: m.y }); continue; }
      }
      // 召唤: a few small ones come up beside him, a few times
      if (m.calls > 0 && r > CALLS.r && r < REACH + 2 && (m.call -= dt) <= 0 && mons.length < GUARD.crowd) { m.call = CALLS.every; m.calls--; m.hit = KNOCK.show; for (let i = 0; i < K.calls; i++) { const a = atan2(m.y, m.x) + (i - (K.calls - 1) / 2) * 1.6 + PI; come('mini', { x: m.x + cos(a) * 1.5, y: m.y + sin(a) * 1.5, hop: 0.45, look: K.crew, called: true }); } say('call', { x: m.x, y: m.y, big: m.big }); }
      // who fights from afar stops out there and throws, until he has nothing left to throw
      if (m.left > 0) {
        if (v > 0) v = r < m.stand - 0.4 ? -0.6 * v : r <= m.stand ? 0 : v;
        if (r < m.stand + 0.9 && !(m.blind > 0) && (m.wait -= dt * (m.slow > 0 ? m.chill : 1)) <= 0) { m.wait = AFAR.every; m.left--; m.hit = KNOCK.show; state.shots.push({ x: m.x, y: m.y, t: 0, T: AFAR.fly, what: K.throws, late: K.late, ices: K.freezes }); say('throw', { x: m.x, y: m.y, what: K.throws }); }
      }
      if (m.lost && m.r < m.lost) { m.lost = 0; m.tired = true; m.blind = FOG; m.sees = state.t + FOG + REST * 0.8; }
      if (m.blind > 0 && !(m.back > 0)) {      // does not see the way: here and there, never to the door and never away for good
        m.blind -= dt;
        if ((m.for = (m.for ?? 0) - dt) <= 0) { m.for = 0.35 + roll() * 0.5; m.way = roll() * PI2; if (state.night > 0) m.back = 0.4; }
        const out = (cos(m.way) * m.x + sin(m.way) * m.y) / r;
        if ((r < 10.5 && out < -0.2) || (r > REACH + 1 && out > 0)) m.way += PI;
        m.x += cos(m.way) * v * dt; m.y += sin(m.way) * v * dt;
      } else if (m.orbit) { m.x += (-m.y / r) * m.orbit * v * dt; m.y += (m.x / r) * m.orbit * v * dt; } else if (!m.door || v < 0) { m.x -= (m.x / r) * v * dt; m.y -= (m.y / r) * v * dt; }
      m.step += dt * ((K.pace > 1.6 || K.flies) && !m.orbit ? 11 : 7.5);
    }
    for (const k of kings) if ((k.fire || k.smoke) && !isOut(k)) smoulder(k, dt, (n, d, what) => hitKing(k, n, d, false, 0, what));
    crowd_();
    // who gets to the door stays there and knocks until his order is delivered: the first knock is what makes it late
    let knocks = 0;
    if (state.shots.length) { for (const one of state.shots) if ((one.t += dt) >= one.T) { knocks += one.takes ? bitten(one.takes, force) : bitten(attack * one.late, force) * AFAR.by; say('knock', { x: one.x, y: one.y, what: one.what }); if (one.ices) ice(); } state.shots = state.shots.filter((one) => one.t < one.T); }
    for (const m of mons) {
      if (m.gone || m.orbit || m.down > 0) continue;
      if (m.loot >= 0) { m.door = false; continue; }
      m.door = hypot(m.x / 1.05, m.y) < DOOR + (m.door ? 0.6 : 0);
      if (m.K.flies) m.air = !m.door;      // it comes down to knock
      if (!m.door) continue;
      // 偷金币: a grab into the box, and off again
      if (m.K.steals && purse && m.kind !== 'mini') { if (m.stun > 0 || still) continue; m.loot = min(sold.counter * THEFT.part, max(0, (sold.counter + taken.away + taken.lost) * THEFT.most - taken.away - taken.lost)); sold.counter -= m.loot; taken.away += m.loot; m.hit = KNOCK.show; m.tired = true; m.door = false; say('steal', { x: m.x, y: m.y }); continue; }
      if (!m.came) { m.came = true; m.knock = KNOCK.first; state.late++; state.combo = 0; say('in', { x: m.x, y: m.y, runner: !!m.runner, bang: !!m.K.bang }); if (m.K.bang) m.fuse = FUSE.long; }
      // 自爆: it does not knock, it flashes and is gone with a bang; whoever is stunned or cold takes longer
      if (m.K.bang) { if (m.stun > 0 || still || (m.fuse -= dt * (m.slow > 0 ? m.chill : 1)) > 0) continue; m.gone = true; knocks += bitten(attack, force) * m.K.bang * (m.kind === 'mini' ? 0.5 : 1); state.shake = max(state.shake, 0.35); say('bang', { x: m.x, y: m.y, big: m.big, look: m.look, kind: m.kind }); continue; }
      if (m.stun > 0 || still || (m.knock -= dt * (m.slow > 0 ? m.chill : 1)) > 0) continue;
      m.knock += KNOCK.every; m.hit = KNOCK.show; knocks += bitten(attack * m.K.late, force);
    }
    if (knocks) { lose(knocks, 'late'); if (state.over) return; }
    if (mons.some((m) => m.gone)) { let to = 0; for (const m of mons) if (!m.gone) mons[to++] = m; mons.length = to; }
  }
  // they push each other aside: a crowd, not a heap; nobody walks through a pillar
  function crowd_() {
    const cell = new Map(), key = (i, j) => i * 1000 + j;
    for (const m of mons) { const k = key(floor(m.x / 1.4), floor(m.y / 1.4)), list = cell.get(k); if (list) list.push(m); else cell.set(k, [m]); }
    for (const m of mons) {
      const ci = floor(m.x / 1.4), cj = floor(m.y / 1.4);
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const list = cell.get(key(ci + i, cj + j)); if (list) for (const o of list) if (o.id > m.id && !!o.air === !!m.air) { const dx = o.x - m.x, dy = o.y - m.y, d = hypot(dx, dy) || 0.01, w = (1.15 * (m.big + o.big)) / 2; if (d < w) { const p = ((w - d) * 0.22) / d; m.x -= dx * p; m.y -= dy * p; o.x += dx * p; o.y += dy * p; } } }
      if (m.door) { const r = hypot(m.x / 1.05, m.y) || 0.01; if (r < DOOR - 0.35) { m.x *= (DOOR - 0.35) / r; m.y *= (DOOR - 0.35) / r; } }      // not over the doorstep
      if (m.r > 4.4 && m.r < 7.6 && !m.air) { const i = round(atan2(m.y, m.x) / (PI / 4)), dx = m.x - cos((PI / 4) * i) * POST, dy = m.y - sin((PI / 4) * i) * POST, d = hypot(dx, dy) || 0.01; if (d < 1.35) { m.x += (dx / d) * (1.35 - d); m.y += (dy / d) * (1.35 - d); } }
    }
  }
  /** 冻住: the snowball of a 雪怪 freezes one of the dishes that attack, never the last one that can and never two at once. */
  function ice() {
    const all = main.filter((d) => d.id !== BASE && !(d.off > 0));
    if (all.length < 2 || state.cold > 0 || dishes.some((d) => d.ice > 0)) return;
    const d = pickOne(all); d.ice = d.off = ICE.long; state.cold = ICE.long + ICE.rest; say('ice', { id: d.id });
  }
  function cook(dt) {
    const fast = (state.crazy > 0 ? ULTS.chen.by : 1) * (state.quick > 0 ? 1 + state.quicker : 1) * (state.hall > 0 ? 2 : 1) * state.shop.every * (state.combo >= GUARD.combo.fast ? 1.1 : 1) * (eventIs('market') ? 1.3 : 1) * (eventIs('rain') ? 0.82 : 1) * (state.damp > 0 ? 0.5 : 1);
    for (const d of dishes) {
      d.tap = max(0, d.tap - dt);
      if (d.ice > 0 && (d.ice -= dt) <= 0) { d.ice = 0; say('thaw', { id: d.id }); }
      if (d.off > 0) { d.off -= dt; continue; }
      const aid = d.role === 'aid';
      d.cook = min(1, d.cook + (dt / d.every) * (aid ? 1 : fast));
      if (d.cook < 1 || !(mons.length || kings.length) || (!aid && !anybody(d))) continue;
      if (aid) { if (d.aid === 'heal' && state.rep > state.full * 0.995 && !(d.sign && atDoor().length >= d.sign.from)) continue; d.cook = 0; d.tap = 0.2; help(d); continue; }
      d.cook = 0;
      send(d, state.crazy > 0 ? (roll() - 0.5) * 3 : 0);
      if (state.combo >= GUARD.combo.twice && roll() < 0.2) send(d, (roll() - 0.5) * 2);
    }
  }
  const atDoor = () => mons.filter((m) => there(m) && !m.orbit && m.r < 8.5);
  function help(d) {
    if (d.aid === 'fast') { state.quick = d.long; state.quicker = d.by; }
    if (d.aid === 'money') { state.rich = d.long; state.richer = d.by; }
    if (d.aid === 'heal') { heal(state.full * d.by); if (d.sign) for (const m of atDoor().slice(0, 16)) push(m, d.sign.by); }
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
    events = told; told = [];
    if (state.over || state.pick) return events;
    // the first thing of a run: which of the dishes goes on
    if (state.open) { state.open = false; state.pick = pool.filter(({ id }) => attacks(id)).slice(0, 3).map(joins); say('level', { level: 1, open: true }); return events; }
    state.t += dt;
    if ((burst.t -= dt) <= 0) { burst.t = SIGNS[0].every; burst.n = burst.p = 0; }
    for (const key of ['scatter', 'night', 'hall', 'crazy', 'quick', 'rich', 'more', 'still', 'safe', 'count', 'sure', 'damp', 'hasten', 'shake', 'cold']) state[key] = max(0, (state[key] ?? 0) - dt);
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
    if (state.strong) { const d = state.strong; state.strong = null; state.pick = strongOnes(d); say('level', { level: state.level, strong: d.id, n: d.cards }); }
    else if (state.exp >= need() && !kings.some((k) => k.done || k.count > 0)) { state.exp -= need(); state.level++; state.pick = deal(); if (state.pick.length) say('level', { level: state.level }); else state.pick = null; }
    else if (state.extra > 0 && !kings.some((k) => k.done || k.count > 0)) { state.extra--; state.pick = deal(); if (state.pick.length) say('level', { level: state.level, extra: true }); else state.pick = null; }
    return events;
  }
  return {
    state, step, take, useUlt, need, cam,
    /** The finger is here. tap: it has just come down; on a boss who is about to do something it makes the dishes hurry. */
    aim(x, y, tap = false) { state.aim = { x, y, t: state.t }; state.aim.hits = !!marked(); if (tap) flick(); if (tap && kings.some((k) => k.count > 0 && hypot(k.x - x, k.y - y) < BOSS.ring)) for (const d of main) d.cook = min(1, d.cook + 0.18); },
    /** A finger on a frozen dish breaks a piece off the ice. */
    thaw(id) { const d = dishes.find((one) => one.id === id); if (!(d?.ice > 0)) return false; d.ice -= ICE.tap; d.off = max(0, d.off - ICE.tap); if (d.ice <= 0) { d.ice = 0; told.push({ type: 'thaw', id }); } return true; },
    give: (n) => { state.exp += n; },
    /** The player goes: what was sent counts. */
    close() { if (!state.over) state.quit = true; finish(false); },
    result() {
      const { over, rep: left, full, sent, best, late, bosses, level, wave, fused } = state, total = main.reduce((sum, d) => sum + d.dealt, 0) || 1;
      return { stage, won: !!over?.won, left: !!state.quit, stars: over?.stars ?? 0, rep: round(left), full: round(full), sent, best, late, bosses, level, fused, rounds: over?.won ? waves : max(0, wave - 1), of: waves, seconds: round(state.t), counter: sold.counter, orders: sold.orders, tips: sold.tips, dealt: main.map((d) => ({ id: d.id, share: d.dealt / total, cards: d.cards, called: d.called ?? null, sent: d.sent })) };
    },
  };
}
