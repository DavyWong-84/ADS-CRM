// 活动: three events that take turns, a week each and one after the other, by the player's own calendar: 招聘节, 技能节,
// 建筑节, and again. What he does brings points while its event runs; so whoever saves up his tickets and materials for it comes
// far. An event has five rounds of five stages: the stages of a round give back a quarter of what it takes to get through it (of
// the thing this event uses), and coins, and stamina, 外卖券 or 钻石; a finished round gives a heap of what the NEXT event uses,
// 福袋券 and a big prize of the kind of this event: staff, 技能卷轴, 金锤子.
//   save.fest { from: the first day of the first event ('' = not yet), n: the how manieth event the rest is about, points,
//               stages, rounds: how many of them have been taken, score: 福袋积分, picks: { A, S }: staff still to be
//               chosen, lot: 厨神 by lot that are still to come (the house was full),
//               lap: the turn of the three the next is about, bought: { good: times } }
// Every number of the events is in this file. Pure functions on the save; `now` in ms, `random` handed in.
import { giveReward, rewardOf, dayOf } from './daily.js';
import { keepGift } from './collection.js';
import { addStock, stockOf, recruit, hiddenOne, PERKS, STAFF_NAMES, WORTH, HIRE } from './staff.js';
import { ownsLook } from './hero.js';
import { SS_SHOWN, RICH_SHOWN, TWO_SHOWN, MORE_SHOWN } from '../upcoming.js';

const DAY = 86400000;
/** days: an event; first: the day of the player the first one begins on; soon: so many days before it is announced. */
export const FEST = { days: 7, first: 8, soon: 3, look: 'chefgold', again: 60 };       // again: pieces of clothes for whoever has the look already

// What an event counts: the points of one draw, of one of the materials that go into a shop, of a level of a shop.
const HIRES = [{ hire: 20, hireTop: 2 }, { hire: 20, hireTop: 4 }, { hire: 15, hireTop: 7 }, { hire: 21, hireTop: 9 }, { hire: 15, hireTop: 15 }];       // for 招聘节, from the event before it
export const FESTS = [
  {
    id: 'hire', name: '招聘节', counts: { hire: 5, hireTop: 25 }, ticket: 'hire',
    stages: [[2, 2, 3, 3, 5], [2, 2, 3, 3, 5], [3, 3, 4, 5, 'top2'], [5, 5, 'top1', 'top2', 'top3'], ['top1', 'top1', 'top2', 'top3', 'top4']].map((round) => round.map((much) => (typeof much === 'number' ? { hire: much } : { hireTop: Number(much.at(-1)) }))),
    rounds: [50, 60, 70, 90, 120].map((shardTicket) => ({ shardTicket })),
    prizes: [{ nest: 10 }, { jokerA: 1 }, { pickA: 1 }, { look: 1 }, { lotS: 1 }],
  },
  {
    id: 'skill', name: '技能节', counts: { draw: 5 }, ticket: 'shardTicket',
    stages: [[2, 2, 3, 3, 5], [2, 2, 3, 3, 5], [3, 4, 5, 5, 8], [5, 6, 7, 9, 13], [7, 9, 10, 12, 17]].map((round) => round.map((shardTicket) => ({ shardTicket }))),
    rounds: TWO_SHOWN ? HIRES : [{ brick: 40, wood: 25, tile: 15 }, { brick: 20, wood: 40, tile: 25 }, { brick: 30, wood: 20, tile: 25, neon: 4 }, { wood: 45, tile: 35, neon: 5 }, { wood: 35, tile: 40, neon: 11 }],
    prizes: [1, 1, 2, 3, 5].map((scroll) => ({ scroll })),
  },
  {
    id: 'build', name: '建筑节', counts: { ...WORTH, level: 100 },                        // materials put into the 装修 of a shop, and every level a shop is built up
    stages: [
      [{ brick: 15 }, { wood: 6 }, { tile: 3 }, { tile: 4 }, { neon: 1 }], [{ brick: 15 }, { wood: 6 }, { tile: 3 }, { tile: 4 }, { neon: 1 }], [{ wood: 8 }, { tile: 5 }, { tile: 6 }, { brick: 25 }, { neon: 2 }],
      [{ wood: 12 }, { tile: 9 }, { neon: 2 }, { neon: 2 }, { neon: 3 }], [{ wood: 20 }, { neon: 2 }, { tile: 14 }, { neon: 3 }, { neon: 4 }],
    ],
    rounds: HIRES,
    prizes: [1, 1, 2, 3, 5].map((hammer) => ({ hammer })),
  },
].slice(0, TWO_SHOWN ? 2 : 3);
/** The player sees tickets, not points, wherever the event counts tickets (Davy, 2026-12-28): one ordinary ticket is five points. */
export const TICKET = 5, asTickets = (at, points) => (FESTS[at].ticket ? Math.floor(points / TICKET) : points);
/** The points each stage asks for, counted from the beginning of the event. */
export const STAGES = [[45, 90, 135, 210, 300], [345, 390, 435, 510, 600], [675, 750, 825, 950, 1100], [1220, 1340, 1460, 1660, 1900], [2065, 2230, 2395, 2670, 3000]];
// ... and what else it gives, whatever the event: coins as in daily.js (by the price of a draw), and one of stamina, 外卖券 (ticket), 钻石
const COINS = [[1, 1, 1, 2, 3], [1, 1, 2, 2, 4], [2, 2, 2, 3, 5], [2, 2, 3, 4, 6], [3, 3, 4, 5, 8]];
const THIRD = (RICH_SHOWN ? [[100, 2, 100, 3, 100], [100, 3, 100, 3, 150], [120, 3, 120, 4, 200], [120, 4, 120, 5, 300], [150, 5, 150, 6, 500]] : [[20, 1, 20, 1, 100], [20, 1, 20, 2, 150], [30, 1, 30, 2, 200], [30, 2, 30, 2, 300], [40, 2, 40, 3, 500]]).map((round) => round.map((n, i) => ({ [['stamina', 'ticket', 'stamina', 'ticket', 'gems'][i]]: n })));
/** A finished round, whatever the event: 福袋券. */
export const BAGS = RICH_SHOWN ? [10, 10, 12, 15, 20] : [5, 6, 8, 10, 12];
/** The grades of staff.js GRADES that can be chosen, and the one that comes by lot. */
export const PICKS = { A: 3, S: 4 };
export const PER_ROUND = 5, ROUNDS = STAGES.length;
const ALL = STAGES.flat();

/** A 福袋 opened for a 福袋券: so many 积分 for sure; now and then, in a hundred, one of these in the place of what is in it else. */
export const LUCK = { score: 10, odds: [{ weight: 1, of: [{ stock: 'jokerS' }, { look: 1 }] }, { weight: 5, of: [{ stock: 'jokerA' }, { stock: 'neon' }, { stock: 'hireTop' }] }] };
/** What 福袋积分 buy; per: so many times while the three events go round once. */
export const GOODS = [
  { id: 'shardTicket', price: 20 }, { id: 'hire', price: 20 }, { id: 'ticket', price: 30, per: 10 }, { id: 'hireTop', price: 60 },
  ...(TWO_SHOWN ? [{ id: 'hammer', price: 60 }] : []), { id: 'jokerA', price: 200 }, { id: 'look', price: 600, per: 1 }, { id: 'jokerS', price: 1000, per: 1 }, { id: 'pickS', price: 2000, per: 1 },
  ...(SS_SHOWN ? [{ id: 'token', price: 100 }, { id: 'ember', price: 150 }, { id: 'hidden', price: 3000 }] : []),        // what makes an SS, and one of the hidden six by lot
];

/** 礼包 of an event for 钻石: what it counts, far below the usual price, so many of each while it runs; the first one is a present, every day anew. */
export const PACKS = MORE_SHOWN ? {
  hire: [{ id: 'day', gems: 0, gives: { hire: 2, money: 1000 } }, { id: 'one', gems: 100, per: 3, gives: { hire: 5, money: 3000 } }, { id: 'two', gems: 500, per: 3, gives: { hireTop: 3, hire: 10, money: 10000 } }, { id: 'three', gems: 1000, per: 3, gives: { hireTop: 6, hire: 20, money: 20000 } }],
  skill: [{ id: 'day', gems: 0, gives: { shardTicket: 2, money: 1000 } }, { id: 'one', gems: 100, per: 3, gives: { shardTicket: 5, money: 3000 } }, { id: 'two', gems: 500, per: 3, gives: { shardTicket: 20, scroll: 1, money: 10000 } }, { id: 'three', gems: 1000, per: 3, gives: { shardTicket: 40, scroll: 2, money: 20000 } }],
} : {};

export const freshFest = () => ({ from: '', n: 0, points: 0, stages: 0, rounds: 0, score: 0, picks: { A: 0, S: 0 }, lot: 0, lap: 0, bought: {}, ...(MORE_SHOWN && { packs: {}, packDay: '' }) });      // packs: how many of each 礼包 were bought while this event runs; packDay: when the present was last taken
/** What a stored save may hold. */
export function readFest(raw) {
  const own = freshFest(), whole = (value, most = Infinity) => (Number.isFinite(value) && value > 0 ? Math.min(most, Math.floor(value)) : 0);
  if (typeof raw !== 'object' || raw === null) return own;
  if (/^\d{4}-\d\d-\d\d$/.test(raw.from ?? '')) own.from = raw.from;
  for (const key of ['n', 'points', 'score', 'lot', 'lap']) own[key] = whole(raw[key]);
  own.picks = { A: whole(raw.picks?.A), S: whole(raw.picks?.S) + whole(raw.stars) };      // stars: what they were called at first
  own.stages = whole(raw.stages, ALL.length); own.rounds = whole(raw.rounds, ROUNDS);
  for (const { id } of GOODS) if (whole(raw.bought?.[id])) own.bought[id] = whole(raw.bought[id]);
  if (MORE_SHOWN) { for (const id of ['one', 'two', 'three']) if (whole(raw.packs?.[id])) own.packs[id] = whole(raw.packs[id]); if (typeof raw.packDay === 'string') own.packDay = raw.packDay; }
  return own;
}

const daysFrom = (day, now) => Math.round((Date.parse(dayOf(now)) - Date.parse(day)) / DAY);
const dayAfter = (day, n) => { const [y, m, d] = day.split('-').map(Number); return dayOf(new Date(y, m - 1, d + n, 12).getTime()); };
/** Seconds until the morning so many days from now. */
const until = (now, days) => { const d = new Date(now); return Math.max(0, Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate() + days) - d) / 1000)); };

export { dayAfter as shift };
/** How many days of the running event have gone by (0 on its first). */
export const dayIn = (save, now) => ((daysFrom(save.fest.from, now) % FEST.days) + FEST.days) % FEST.days;
/** Where the calendar stands: { n, at (place in FESTS), begun, left: seconds until it ends, or until the first one begins }; null before there is any. A clock that was put back changes nothing. */
export function festAt(save, now) {
  const { from, n } = save.fest;
  if (!from) return null;
  const gone = daysFrom(from, now), num = Math.max(n, Math.floor(gone / FEST.days), 0);
  return { n: num, at: num % FESTS.length, begun: gone >= 0 || n > 0, left: until(now, gone < 0 ? -gone : (num + 1) * FEST.days - gone) };
}

/** Is there anything to see yet: an event that runs, or the first one within a few days. */
export const festShown = (save, now) => { const at = festAt(save, now); return !!at && (at.begun || at.left <= FEST.soon * DAY / 1000); };

/** Writes the first day down, and turns the page when a new event has begun: what was reached and not taken goes to the 邮箱. True when the save was changed. */
export function settleFest(save, data, now) {
  const own = save.fest;
  if (!own.from) {
    const today = dayOf(now), eighth = save.since ? dayAfter(save.since, FEST.first - 1) : dayAfter(today, FEST.first - 1);
    own.from = eighth < today ? today : eighth;           // who has played longer than that begins at once
    return true;
  }
  const { n } = festAt(save, now);
  if (n === own.n) return false;
  const late = pending(save), gifts = late.flatMap((reward) => plain(reward));
  owe(own, late);
  const sum = (what) => late.reduce((all, reward) => all + (reward[what] ?? 0), 0);
  if (gifts.length) save.mail.box = [...save.mail.box, { id: 'fest', day: dayOf(now), stamina: sum('stamina'), coins: coinsOf(save, data, sum('coins')), fest: own.n % FESTS.length, gifts }];
  Object.assign(own, { n, points: 0, stages: 0, rounds: 0, ...(MORE_SHOWN && { packs: {} }) });
  return true;
}

/* ------------------------------------------------------------- the points */

/** `counts`: { hire: 10 }: so many draws, or materials, since the last time. Returns the points they brought. */
export function festCount(save, now, counts) {
  const at = festAt(save, now);
  if (!at?.begun || at.n !== save.fest.n) return 0;
  const worth = FESTS[at.at].counts, points = Object.entries(counts).reduce((sum, [id, n]) => sum + (worth[id] ?? 0) * n, 0);
  save.fest.points += points;
  return points;
}

/* ------------------------------------------------------------ the rewards */

/** All that a stage gives (0 to 24), or a finished round (0 to 4): { hire, hireTop, shardTicket, brick …, coins, stamina, ticket, gems } / { …, bagTicket, and one of FESTS prizes }. */
export const stageGives = (at, i) => { const round = Math.floor(i / PER_ROUND), k = i % PER_ROUND; return { ...FESTS[at].stages[round][k], coins: COINS[round][k], ...THIRD[round][k] }; };
export const roundGives = (at, round) => ({ ...FESTS[at].rounds[round], bagTicket: BAGS[round], ...FESTS[at].prizes[round] });

/** { at, n, begun, left, points, reached: stages, stages, rounds (taken), next: points the next stage asks for | null, waiting: how many rewards wait, owed: staff to be chosen or still to come } */
export function festState(save, now) {
  const at = festAt(save, now);
  if (!at) return null;
  const own = at.n === save.fest.n ? save.fest : freshFest(), reached = ALL.filter((need) => own.points >= need).length, whole = Math.floor(reached / PER_ROUND);
  return { ...at, points: own.points, reached, stages: own.stages, rounds: own.rounds, next: ALL[reached] ?? null, waiting: reached - own.stages + whole - own.rounds, owed: save.fest.picks.A + save.fest.picks.S + save.fest.lot };
}
const pending = (save) => {
  const { points, stages, rounds, n } = save.fest, at = n % FESTS.length, reached = ALL.filter((need) => points >= need).length, whole = Math.floor(reached / PER_ROUND);
  return [...Array.from({ length: reached - stages }, (_, i) => stageGives(at, stages + i)), ...Array.from({ length: whole - rounds }, (_, i) => roundGives(at, rounds + i))];
};
/** What a reward puts into the stock, as gifts; coins, stamina and the look depend on the moment and are booked by give(). In a letter they are what they are worth now. */
const STOCK = ['hire', 'hireTop', 'shardTicket', 'brick', 'wood', 'tile', 'neon', 'bagTicket', 'nest', 'jokerA', 'jokerS', 'hammer', 'scroll'];
const plain = (reward) => [
  ...STOCK.filter((id) => reward[id]).map((id) => ({ kind: 'stock', id, count: reward[id] })),
  reward.ticket && { kind: 'ticket', count: reward.ticket }, reward.gems && { kind: 'gems', count: reward.gems }, reward.look && { kind: 'fancy' },
].filter(Boolean);
/** Staff of these rewards: to be chosen, or by lot. */
function owe(own, list) { for (const { pickA = 0, pickS = 0, lotS = 0 } of list) { own.picks.A += pickA; own.picks.S += pickS; own.lot += lotS; } }
/** All of a reward as gifts, for showing it; staff to be chosen: { kind: 'pick', grade }, by lot: { kind: 'lot', grade }. */
export const giftsIn = (save, data, reward) => {
  const stock = plain(reward).map((gift) => (gift.kind === 'fancy' ? { kind: 'look', look: FEST.look } : gift)), own = stock.filter(({ kind }) => kind === 'stock');
  return [...own, reward.coins && { kind: 'coins', amount: coinsOf(save, data, reward.coins) }, ...stock.filter((gift) => !own.includes(gift)), reward.stamina && { kind: 'stamina', count: reward.stamina }, reward.pickA && { kind: 'pick', grade: PICKS.A }, reward.pickS && { kind: 'pick', grade: PICKS.S }, reward.lotS && { kind: 'lot', grade: PICKS.S }].filter(Boolean);
};
/** The limited look, or pieces of clothes for whoever has it. */
function fancy(save) {
  const gift = ownsLook(save, FEST.look) ? { kind: 'pieces', slot: 'outfit', count: FEST.again } : { kind: 'look', look: FEST.look };
  keepGift(save, gift);
  return gift;
}
/** Books gifts of plain(), e.g. out of a letter; returns them as they turned out. */
export const giveGifts = (save, gifts) => gifts.map((gift) => {
  if (gift.kind === 'fancy') return fancy(save);
  if (gift.kind === 'pick') save.fest.picks[gift.grade === PICKS.S ? 'S' : 'A'] += gift.count;          // he chooses on the page of the events
  else if (gift.kind === 'lot') save.fest.lot += gift.count;
  else if (gift.kind === 'cards') save.login.cards = (save.login.cards ?? 0) + gift.count;           // for a dish of his choice
  else keepGift(save, gift);
  return gift;
});

const perkOf = (random) => { const perks = Object.keys(PERKS); return perks[Math.min(perks.length - 1, Math.floor(random() * perks.length))]; };
/** The 厨神 that come by lot, as many as there is room for: as gifts. */
function byLot(save, random) {
  const gifts = [];
  while (save.fest.lot > 0) {
    const face = Math.min(STAFF_NAMES.length - 1, Math.floor(random() * STAFF_NAMES.length));
    if (!recruit(save, { grade: PICKS.S, perk: perkOf(random), face })) break;
    save.fest.lot--;
    gifts.push({ kind: 'staff', grade: PICKS.S, face, count: 1 });
  }
  return gifts;
}
/** Takes what waits: all of it at once, or `only` up to the goal { stage: 0 … 24 }, or up to the big prize { round: 0 … 4 }. { ok, gifts } | { ok: false, reason: 'none' | 'full': a 厨神 waits, but the house is full } */
export function takeFest(save, data, now, random, only = null) {
  settleFest(save, data, now);
  const own = save.fest, whole = pending(save), reached = ALL.filter((need) => own.points >= need).length;
  const stages = !only ? reached : Math.min(reached, Math.max(own.stages, only.round === undefined ? only.stage + 1 : (only.round + 1) * PER_ROUND)), rounds = !only ? Math.floor(reached / PER_ROUND) : Math.min(Math.floor(stages / PER_ROUND), Math.max(own.rounds, (only.round ?? -1) + 1));
  const list = [...whole.slice(0, stages - own.stages), ...whole.slice(reached - own.stages, reached - own.stages + rounds - own.rounds)];
  if (!list.length && !own.lot) return { ok: false, reason: 'none' };
  owe(own, list);
  const gifts = [...byLot(save, random), ...list.flatMap((reward) => [...giveGifts(save, plain(reward)), ...giveReward(save, data, now, random, { coins: reward.coins ?? 0, stamina: reward.stamina ?? 0 })])];
  own.stages = stages; own.rounds = rounds;
  return gifts.length || list.length ? { ok: true, gifts } : { ok: false, reason: 'full' };
}
/** One of the twelve comes, whoever the player wants; `letter`: A | S. */
export function choosePick(save, random, letter, face) {
  if (!(save.fest.picks[letter] > 0)) return { ok: false, reason: 'none' };
  if (!STAFF_NAMES[face]) return { ok: false, reason: 'who' };
  const one = recruit(save, { grade: PICKS[letter], perk: perkOf(random), face });
  if (!one) return { ok: false, reason: 'full' };
  save.fest.picks[letter]--;
  return { ok: true, one };
}
/** What the coins of a stage are now, for the page. */
export const coinsOf = (save, data, coins) => rewardOf(save, data, { coins }).coins;

/* ---------------------------------------------------------------- 礼包 */

/** The 礼包 of the running event: [{ id, gems, gifts, left, short, ready: the present waits }]; none before the first event. */
export function packState(save, now) {
  const at = festAt(save, now);
  if (!at?.begun) return [];
  const bought = at.n === save.fest.n ? save.fest.packs ?? {} : {};
  return (PACKS[FESTS[at.at].id] ?? []).map(({ id, gems, per = 1, gives: { money, ...stock } }) => {
    const left = gems ? Math.max(0, per - (bought[id] ?? 0)) : dayOf(now) > (save.fest.packDay ?? '') ? 1 : 0;
    return { id, gems, left, short: Math.max(0, gems - save.gems), ready: !gems && left > 0, gifts: [...Object.entries(stock).map(([one, count]) => ({ kind: 'stock', id: one, count })), { kind: 'coins', amount: money }] };
  });
}
export function buyPack(save, now, id) {
  const one = packState(save, now).find((pack) => pack.id === id);
  if (!one) return { ok: false, reason: 'closed' };
  if (!one.left) return { ok: false, reason: 'limit' };
  if (one.short) return { ok: false, reason: 'gems', missing: one.short };
  save.gems -= one.gems;
  if (one.gems) save.fest.packs = { ...save.fest.packs, [id]: (save.fest.packs?.[id] ?? 0) + 1 }; else save.fest.packDay = dayOf(now);
  return { ok: true, gems: one.gems, gifts: giveGifts(save, one.gifts) };
}

/* ---------------------------------------------------------------- 福袋 */

/** One of LUCK in the place of what a bag holds, or null; the 积分 are booked whatever comes. */
export function luckyGift(save, random) {
  save.fest.score += LUCK.score;
  let roll = random() * 100;
  const hit = LUCK.odds.find(({ weight }) => (roll -= weight) < 0);
  if (!hit) return null;
  const one = hit.of[Math.min(hit.of.length - 1, Math.floor(random() * hit.of.length))];
  if (one.look) return fancy(save);
  const gift = { kind: 'stock', id: one.stock, count: 1 };
  keepGift(save, gift);
  return gift;
}

/** The shop for 积分: [{ id, price, left: how often it can still be bought (null: no limit), ready }]. */
export function scoreShop(save, now) {
  const at = festAt(save, now), lap = Math.floor((at?.n ?? 0) / FESTS.length), bought = lap === save.fest.lap ? save.fest.bought : {};
  return GOODS.map(({ id, price, per = null }) => { const left = per === null ? null : Math.max(0, per - (bought[id] ?? 0)); return { id, price, left, ready: left !== 0 && save.fest.score >= price }; });
}
export function buyScore(save, now, id, random = Math.random) {
  const good = scoreShop(save, now).find((one) => one.id === id), own = save.fest;
  if (!good) return { ok: false, reason: 'what' };
  if (good.left === 0) return { ok: false, reason: 'limit' };
  if (own.score < good.price) return { ok: false, reason: 'score', missing: good.price - own.score };
  if (id === 'hidden' && save.staff.list.length >= HIRE.most) return { ok: false, reason: 'full' };
  const lap = Math.floor((festAt(save, now)?.n ?? 0) / FESTS.length);
  if (own.lap !== lap) { own.lap = lap; own.bought = {}; }
  own.score -= good.price;
  own.bought[id] = (own.bought[id] ?? 0) + 1;
  if (id === 'pickS') { own.picks.S++; return { ok: true, price: good.price, gifts: [] }; }      // ... and then he chooses
  if (id === 'hidden') { const one = hiddenOne(save, random, perkOf(random)); return { ok: true, price: good.price, one, gifts: [{ kind: 'staff', grade: one.grade, face: one.face, count: 1 }] }; }
  const gift = id === 'look' ? fancy(save) : id === 'ticket' ? { kind: 'ticket', count: 1 } : { kind: 'stock', id, count: 1 };
  if (id !== 'look') keepGift(save, gift);
  return { ok: true, price: good.price, gifts: [gift] };
}
/** How much of what the event at `at` uses he has saved up, in points: for 「囤了多少」 on the page. */
export const savedFor = (save, at) => Object.entries(FESTS[at].counts).reduce((sum, [id, points]) => sum + points * stockOf(save, id === 'draw' ? 'shardTicket' : id), 0);
