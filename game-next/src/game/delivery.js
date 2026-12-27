// 外卖中心: orders come in from all over the town, the staff cook them, the player decides what to take on and which
// orders a rider takes along. A run is paid with a ticket (外卖券), never with stamina. Pure functions on the Save
// object, and the shift itself: createShift() is a state and step(dt), like the kitchen (sim.js), and knows no screen.
//   save.since       the day the player began ('' = not known yet)
//   save.delivery { tickets, day: the day they were last handed out, done: orders brought on time so far, best: the most
//                   of them in one run, pace: 2 since orders come twice as fast (a run brings twice as many), cooks: [ids], riders: [ids]  who the player put there himself, promo: { ads, rank, ride, deal } steps 0 to 3, rating: what the guests think of the shop }
import { TRIAL } from '../flags.js';
import { t } from '../lang/lang.js';
import { MAP, SHOP, SPOTS, STREETS, wayBetween, metres } from './delivery-map.js';
import { computeLoadout } from './save.js';
import { addKit } from './collection.js';
import { incomeShare, heroLevel } from './hero.js';
import { learnedDishes, homeOf } from './foodcourt.js';
import { dayOf } from './daily.js';
import { cardOn, swapWorth } from './cards.js';
import { whereabouts, GRADES } from './staff.js';

const DAY = 86400000;
export { MAP, SHOP, SPOTS, STREETS };

export const DELIVERY = {
  name: '外卖中心', from: 10,                         // opens on the tenth day
  tickets: { day: 3, month: 2, most: 6 },            // a day, more with a 月卡, and how many are kept
  seconds: 120, last: 12, over: 26,                  // a run; the last orders come so long before its end; what is on the road by then may still arrive
  shelf: 6,                                          // orders in the shop at a time, cooking or ready: each has its place on the screen, wide enough for a thumb
  offers: 3, offerTime: 11, every: [3.2, 4.8],       // orders waiting for a yes, how long they wait, how often one comes
  soon: 1.2,                                         // quick hands never wait: when none is left on the counter the next one comes so soon
  rush: { pace: 0.5, seconds: 16 },                  // 饭点: it fills the counter at once, then orders come this much faster, for so long
  cook: { base: 3, step: 0.55 },                      // seconds for a dish: more with every ingredient
  speed: 4, back: 1.6,   door: 0.7,                  // of a rider, metres a second; so much faster with an empty box; seconds at a door
  limit: { base: 17, dish: 6.5, way: 1.5 },            // seconds an order may take from the moment it comes in: more for more dishes and a longer way
  quick: { part: 0.5, more: 0.08, row: 6 },          // 神速: brought within so much of the usual time; what it is worth; so many of them bring a 金单
  tip: 0.12, late: 0.5, grace: 14,                   // tips when it comes early; what is left of the price when late; so late (seconds) that it is not wanted any more
  dishes: [0.45, 0.38, 0.17],                        // one, two, three in an order
  share: 0.3,                                        // of what was earned is the player's in coins, by the table below
};
/**
 * What an order costs, as on the delivery apps of Malaysia (no names; figures as published in 2026):
 *  the shop    sells 30 % above the price at its own counter. Off that go: what it gives away in offers, the platform's
 *              30 % (25 % for its best shops) of what is left, 8 % service tax on that, advertising, a better place in the
 *              list, its part of the ride, and the boxes. With everything on, 50 to 60 % is gone, as in real life.
 *  the guest   pays for the way (RM2.50 to RM7, by distance, up to 1.6 times that in the rain, less with the shop's part), 6 % for the platform, and RM1 to RM3 when the order is small.
 *  the rider   gets what the way costs, whoever pays it, and every tip.
 */
export const PAY = {
  markup: 1.3, commission: [0.3, 0.29, 0.28, 0.27, 0.26, 0.25], tax: 0.08, box: 0.5,
  way: { from: 2.5, km: 0.9, most: 7 }, km: 0.1,                       // a metre of the picture stands for so many km
  platform: 0.06, small: { under: 15, fees: [[8, 3], [12, 2], [15, 1]] },
};
/**
 * What the owner decides before a run: how much to spend on being found, step 0 (nothing) to 3.
 *  cost  a share of the app price (`ride`: RM an order)      more  how many more people order for it
 */
export const PROMOS = {
  ads: { name: '广告', cost: [0, 0.03, 0.05, 0.08], more: [0, 0.2, 0.3, 0.4] },
  rank: { name: '排名', cost: [0, 0.02, 0.03, 0.05], more: [0, 0.15, 0.22, 0.3] },
  ride: { name: '骑手补贴', cost: [0, 1, 1.5, 2.5], more: [0, 0.18, 0.26, 0.4] },
  deal: { name: '优惠', cost: [0, 0.1, 0.15, 0.25], more: [0, 0.34, 0.5, 0.78] },
};
export const PROMO_ORDER = ['ads', 'rank', 'ride', 'deal'], PROMO_USUAL = 1;
const FOUND = 0.46;        // of the usual guests find the shop without any of it
const stepOf = (promo, id) => Math.min(3, Math.max(0, promo?.[id] ?? PROMO_USUAL));      // null: not open yet
const costOf = (promo, id) => (promo?.[id] === null ? 0 : PROMOS[id].cost[stepOf(promo, id)]);
/** What was chosen, with null for whatever the centre is too young for. */
export const promoFor = (level, chosen) => Object.fromEntries(['ads', 'rank', 'ride', 'deal'].map((id) => [id, level < OPENS[id] ? null : stepOf(chosen, id)]));
/** How often people order, 1 = as usual. `rating`: 0 to 5, what the guests gave so far (a good shop stands higher in the list by itself). */
export const pullOf = (promo, rating = 4.5) => FOUND * (1 + PROMO_ORDER.reduce((sum, id) => sum + PROMOS[id].more[promo?.[id] === null ? PROMO_USUAL : stepOf(promo, id)], 0)) * (1 + (rating - 4.5) * 0.2);
const cent = (rm) => Math.round(rm * 100 + 1e-7) / 100;
export const COSTS = ['deal', 'kept', 'tax', 'ads', 'rank', 'ride', 'boxes'];
/**
 * @param {number} counter  what the dishes cost at the shop's own counter, RM
 * @returns {{ counter, food, deal, kept, tax, ads, rank, ride, boxes, net, way, platform, small, guest }}  net: for the shop; guest: what the guest pays in all
 */
export function billOf(counter, { metres: long = 0, dear = 1, level = 0, promo = null, count = 1 } = {}) {
  const of = (id) => costOf(promo, id), food = cent(counter * PAY.markup), deal = cent(food * of('deal')), sold = food - deal;
  const kept = cent(sold * PAY.commission[Math.min(level, PAY.commission.length - 1)]), tax = cent(kept * PAY.tax), ads = cent(food * of('ads')), rank = cent(food * of('rank')), boxes = cent(PAY.box * count), { way: w } = PAY;
  const way = cent(Math.min(w.most, w.from + w.km * Math.max(0, long * PAY.km - 1)) * dear), ride = Math.min(way, of('ride')), platform = cent(sold * PAY.platform), small = PAY.small.fees.find(([under]) => sold < under)?.[1] ?? 0;
  return { counter: cent(counter), food, deal, kept, tax, ads, rank, ride, boxes, net: cent(sold - kept - tax - ads - rank - ride - boxes), way, platform, small, guest: cent(sold + way - ride + platform + small) };
}

/**
 * Orders of their own kind (`more`: a share of what the shop is left with, on top of it, when it comes in time).
 *  gold   金单: three dishes, does not wait long; comes after six quick ones without a late one between
 *  hurry  急单: less time          pair  顺路单: two doors of one street at once; pays more when one rider takes both
 */
export const KINDS = {
  gold: { name: '金单', more: 0.2, waits: 7, limit: 1 }, hurry: { name: '急单', more: 0.15, waits: 8, limit: 0.66 }, pair: { name: '顺路', more: 0.1, waits: 12, limit: 1.1 },
};
const ODDS = { hurry: 0.17, pair: 0.15 };
/** How often a run is at its busiest. */
const rushesAt = (level) => (level < 4 ? 1 : 2);

/** What the grade of a member of staff is worth in the kitchen, on the road and in the box behind the seat. */
export const COOKS = [1, 1.15, 1.35, 1.6, 2], RIDERS = [1, 1.08, 1.18, 1.3, 1.5], BOX = [2, 2, 3, 3, 4];
const PERK = { buyer: 0.15, runner: 0.15, keeper: 1 };         // 采购 cooks faster, 跑腿 rides faster, 管账 gets the platform one step further down

/** The ten levels of the centre: orders brought on time in all, a name, and what comes with it. */
export const RANKS = [
  { from: 0, name: '外卖新手' }, { from: 30, name: '街坊帮手', gives: 'offers' }, { from: 120, name: '小区熟面孔', gives: 'cooks' }, { from: 260, name: '车队队长', gives: 'riders' },
  { from: 440, name: '准时达人', gives: 'commission' }, { from: 680, name: '风雨不改', gives: 'commission' }, { from: 1000, name: '大单高手', gives: 'cooks' }, { from: 1440, name: '全城跑透', gives: 'offers' },
  { from: 2000, name: '金牌车队', gives: 'riders' }, { from: 2800, name: '外卖大王', gives: 'commission' },
];
/** One new thing a level, never all at once: the level of the centre from which each is there. What is not open yet costs nothing, and the platform sends a new shop its guests for free. */
export const OPENS = { deal: 2, hurry: 2, drizzle: 3, pair: 3, ads: 4, jam: 5, storm: 6, ride: 6, rank: 7, big: 8, match: 9 };
const FAR = [0, 1, 1, 2], EASY = [1.3, 1.24, 1.24, 1.06, 1, 0.98, 0.96, 0.94, 0.86, 0.84];                    // how far away people order, and how much longer (later: less long) they wait, by the level
export const opensAt = (level) => Object.keys(OPENS).filter((id) => OPENS[id] === level);
export const GIVES = {
  offers: () => t('多接 1 张单'), cooks: () => t('厨房多 1 人'), riders: () => t('骑手多 1 人'), commission: () => t('平台少抽 1%'),
};

/* ------------------------------------------------------------ the centre */

export function daysPlayed(save, now) { return save.since ? Math.round((Date.parse(dayOf(now)) - Date.parse(save.since)) / DAY) + 1 : 1; }
export const deliveryOpen = (save, data, now) => learnedDishes(save, data).length >= 2 && (TRIAL || save.settings.unlockAll === true || daysPlayed(save, now) >= DELIVERY.from);

/** Hands out the tickets of the days since the last time. { have, most, day: how many a day } */
export function ticketState(save, now) {
  const own = save.delivery, month = cardOn(save, 'month', now) ? DELIVERY.tickets.month : 0, perDay = DELIVERY.tickets.day + month, most = DELIVERY.tickets.most + month, day = dayOf(now);
  if (day > own.day) {
    const days = own.day ? Math.round((Date.parse(day) - Date.parse(own.day)) / DAY) : 1;
    own.tickets = Math.max(own.tickets, Math.min(most, own.tickets + perDay * days));
    own.day = day;
  }
  return { have: own.tickets, most, day: perDay };
}
export function takeTicket(save, now) {
  if (ticketState(save, now).have < 1) return { ok: false, reason: 'tickets' };
  save.delivery.tickets--;
  return { ok: true };
}

/** { level, name, done, next: { from, gives } | null, offers, cooks, riders, commission: how many steps the platform has come down } */
export function centreOf(save) {
  const { done } = save.delivery, level = RANKS.filter(({ from }) => done >= from).length, has = (what) => RANKS.slice(0, level).filter(({ gives }) => gives === what).length;
  return {
    level, name: RANKS[level - 1].name, done, from: RANKS[level - 1].from, next: RANKS[level] ?? null,
    offers: DELIVERY.offers + has('offers'), cooks: 2 + has('cooks'), riders: 2 + has('riders'), commission: has('commission'),
  };
}

/* -------------------------------------------------------------- the team */
// Whoever minds a venue may help here as well: it takes nothing from the venue. Who is on an errand is away.
const about = (save, id) => whereabouts(save, id)?.job === undefined;
const strength = (one, seat) => (seat === 'cooks' ? COOKS : RIDERS)[one.grade] + (one.perk === (seat === 'cooks' ? 'buyer' : 'runner') ? 0.15 : 0);
/** Who can take a place: best first. */
export const helpers = (save, seat) => save.staff.list.filter(({ id }) => about(save, id)).sort((a, b) => strength(b, seat) - strength(a, seat) || a.id - b.id);

/** Everybody at his place: { cooks: [one], riders: [one] }. Places nobody was put in get the best there is; without staff somebody helps out ({ temp: true }). */
export function teamOf(save) {
  const centre = centreOf(save), team = { cooks: [], riders: [] }, taken = new Set();
  for (const seat of ['cooks', 'riders']) for (let i = 0; i < centre[seat]; i++) {
    const one = save.staff.list.find(({ id }) => id === save.delivery[seat][i] && about(save, id) && !taken.has(id));
    team[seat][i] = one ?? null;
    if (one) taken.add(one.id);
  }
  let spare = 0;
  for (let i = 0; i < Math.max(centre.cooks, centre.riders); i++) for (const seat of ['cooks', 'riders']) {
    if (i >= centre[seat] || team[seat][i]) continue;
    const one = helpers(save, seat).find(({ id }) => !taken.has(id));
    if (one) taken.add(one.id);
    team[seat][i] = one ?? { id: -1 - spare, temp: true, grade: 0, perk: null, face: [6, 8, 3, 0, 10, 2, 11, 9][spare++ % 8] };
  }
  return team;
}
/** Puts somebody in a place (null: whoever is best). Who stood in another place changes with the one who was here. */
export function placeAt(save, seat, index, id) {
  const now = teamOf(save), before = now[seat][index], own = save.delivery;
  const other = id === null ? null : ['cooks', 'riders'].map((at) => ({ at, i: now[at].findIndex((one) => one.id === id) })).find(({ i }) => i >= 0);
  for (const at of ['cooks', 'riders']) own[at] = now[at].map((one) => (one.temp ? 0 : one.id));      // from now on they stay where they are
  own[seat][index] = id ?? 0;
  if (other && !(other.at === seat && other.i === index)) own[other.at][other.i] = before.temp ? 0 : before.id;
  return { ok: true };
}
export function placeAll(save) { Object.assign(save.delivery, { cooks: [], riders: [] }); return { ok: true }; }
export function promote(save, id, step) {
  if (!PROMOS[id] || !(step in PROMOS[id].cost) || centreOf(save).level < OPENS[id]) return { ok: false };
  save.delivery.promo[id] = step;
  return { ok: true };
}

/* ------------------------------------------------------------- the shift */

/** The dishes of a run with their prices: what each costs in its own venue. */
export function dishesFor(save, data) {
  const loadouts = {}, own = (id) => (loadouts[id] ??= addKit(computeLoadout(save, id, data), save, id, data));
  return learnedDishes(save, data).map((id) => { const home = own(homeOf(id, data)); return { id, price: Math.round((data.RECIPES[id].price + (home.priceAdd[id] ?? 0)) * home.priceMul * 10) / 10, time: DELIVERY.cook.base + DELIVERY.cook.step * data.RECIPES[id].steps.length }; });
}

/** The sky of a run, known before it starts: [{ id, seconds }], up to three of them. */
export function forecastOf(seed, lesson = false, level = 10) {
  const roll = dice(seed ^ 0x51f15e), first = roll() < 0.7 ? 'sun' : 'drizzle', kinds = first === 'sun' ? [roll() < 0.55 ? 'storm' : 'drizzle', 'sun'] : [roll() < 0.6 ? 'storm' : 'sun', roll() < 0.5 ? 'sun' : 'drizzle'];
  const open = (id) => (level < OPENS.drizzle ? 'sun' : id === 'storm' && level < OPENS.storm ? 'drizzle' : id);
  if (lesson) return [{ id: 'sun', seconds: 1e9 }];
  const skies = [];
  [first, ...kinds].forEach((id, i) => {
    const one = { id: open(id), seconds: [30 + roll() * 10, 32 + roll() * 10, 1e9][i] }, last = skies.at(-1);
    if (last?.id === one.id) last.seconds += one.seconds; else skies.push(one);      // the same sky twice is one long one
  });
  return skies;
}

function dice(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

/**
 * The sky over a run; it changes twice. In the rain more people stay in and order, the way costs more, riding is slower, and riders
 * stay away: how likely each of them does, by the step of 骑手补贴 (PROMOS.ride). One who stays away comes for CALL_RM more, till the sky changes.
 */
export const WEATHER = {
  sun: { name: '晴天', speed: 1, way: 1, pull: 1, tip: 1, away: [0, 0, 0, 0] },
  drizzle: { name: '小雨', speed: 0.9, way: 1.2, pull: 1.15, tip: 1.2, away: [0.35, 0.25, 0.15, 0] },
  storm: { name: '大雨', speed: 0.76, way: 1.6, pull: 1.35, tip: 1.6, away: [0.8, 0.6, 0.4, 0.15] },
};
export const CALL_RM = 3;
/** What happens on the way: one of them in a run. seconds: how long. */
export const EVENTS = {
  jam: { seconds: 18, text: '塞车了！红色那条路很慢' },
  big: { seconds: 0, text: '公司大单来了！' },
  match: { seconds: 0, text: '球赛夜！大家都在叫外卖' },
};
const JAM = 0.5;

/**
 * One run.
 * @param {{ dishes: {id, price, time}[], team, centre, promo, rating, seed, lesson?: boolean }} options  promo: { ads, rank, ride, deal } steps; lesson: the first order comes alone and waits until it is on its way
 */
export function createShift({ dishes, team, centre, promo = null, rating = 4.5, seed = 1, lesson = false }) {
  const roll = dice(seed), pick = (list) => list[Math.floor(roll() * list.length)], between = ([a, b]) => a + (b - a) * roll();
  const keepers = [...team.cooks, ...team.riders].filter(({ perk }) => perk === 'keeper').length;
  const rank = centre.level ?? 10, easy = EASY[rank - 1] ?? 1, far = FAR[rank - 1] ?? 2;
  const level = centre.commission + PERK.keeper * Math.min(2, keepers);
  const cooks = team.cooks.map((who) => ({ who, speed: COOKS[who.grade] * (who.perk === 'buyer' ? 1 + PERK.buyer : 1), job: null }));
  const riders = team.riders.map((who) => ({ who, speed: DELIVERY.speed * RIDERS[who.grade] * (who.perk === 'runner' ? 1 + PERK.runner : 1), box: BOX[who.grade], trip: null, away: false, paid: false, x: SHOP.x, y: SHOP.y, dir: 'right' }));
  const pull = pullOf(promo, rating);
  const quick = Math.max(1, cooks.reduce((sum, { speed }) => sum + speed, 0) / 2);      // a stronger kitchen is asked for more often
  const state = { time: 0, offers: [], orders: [], cooks, riders, event: null, sky: { id: 'sun', left: 0 }, called: 0, counter: 0, food: 0, ...Object.fromEntries(COSTS.map((key) => [key, 0])), money: 0, way: 0, tips: 0, refund: 0, bonus: 0, row: 0, owed: 0, golds: 0, quick: 0, rush: false, stars: [], onTime: 0, late: 0, lost: 0, trips: 0, over: false, waiting: lesson };
  const plan = lesson ? [] : shuffled(Object.keys(EVENTS).filter((id) => rank >= OPENS[id])).slice(0, 1).map((id) => ({ id, at: 48 + roll() * 20 }));
  // the sky: how it is at the start is seen before the run (forecast), then it changes twice
  const skies = forecastOf(seed, lesson, rank);
  state.sky = { id: skies[0].id, left: skies[0].seconds };
  let next = 0.6, uid = 1, events = [];
  // 饭点: spread over the run, never at its very beginning or end
  const many = rushesAt(rank), start = 22, part = (DELIVERY.seconds - DELIVERY.last - start) / many;
  const rushes = lesson && rank < 2 ? [{ from: 60, till: 60 + DELIVERY.rush.seconds }] : Array.from({ length: many }, (_, i) => { const from = start + part * i + roll() * Math.max(0, part - DELIVERY.rush.seconds); return { from, till: from + DELIVERY.rush.seconds }; });

  function shuffled(list) { return list.map((one) => [roll(), one]).sort(([a], [b]) => a - b).map(([, one]) => one); }
  const say = (type, more = {}) => events.push({ type, ...more });
  const round = (rm) => Math.round(rm * 10) / 10;
  const numberFree = () => { for (let n = 1; ; n++) if (!state.offers.concat(state.orders).some((one) => one.no === n)) return n; };

  const reach = far, places = (most, one) => one <= most;
  // what kind the next one is; a pair needs two places on the counter
  function comes() {
    if (state.owed > 0) { state.owed--; offer({ kind: 'gold', count: 3 }); return; }
    const x = roll();
    if (rank >= OPENS.pair && x < ODDS.pair && state.offers.length <= centre.offers - 2) {
      const busy = new Set(state.offers.concat(state.orders).map((one) => one.spot.id)), open = SPOTS.filter(({ id, far }) => !busy.has(id) && places(reach, far));
      const two = open.flatMap((a) => open.filter((b) => b.y === a.y && b.x > a.x && b.x - a.x < 320 && (a.x < SHOP.x) === (b.x < SHOP.x)).map((b) => [a, b]));
      if (two.length) { const key = uid; for (const { id } of pick(two)) offer({ spot: id, count: 1, kind: 'pair', pair: key }); return; }
    }
    offer({ kind: rank >= OPENS.hurry && x > 1 - ODDS.hurry ? 'hurry' : null });
  }
  function offer({ spot = null, count = null, times = 1, near = false, kind = null, pair = 0 } = {}) {
    const busy = new Set(state.offers.concat(state.orders).map((one) => one.spot.id)), open = SPOTS.filter(({ id, far }) => !busy.has(id) && places(near ? 0 : reach, far));
    const at = spot && !busy.has(spot) ? SPOTS.find(({ id }) => id === spot) : pick(open);
    if (!at) return;
    const x = roll(), [one, two] = DELIVERY.dishes, n = count ?? (x < one || rank < 2 ? 1 : x < one + two || rank < 4 ? 2 : 3), list = Array.from({ length: n }, () => pick(dishes));
    const way = wayBetween(SHOP, at).length, seconds = DELIVERY.limit.base + DELIVERY.limit.dish * n + DELIVERY.limit.way * way / DELIVERY.speed, own = KINDS[kind], limit = seconds * easy * (own?.limit ?? 1), waits = own?.waits ?? DELIVERY.offerTime;
    const food = list.reduce((sum, { price }) => sum + price, 0) * times, bill = billOf(food, { metres: way, dear: WEATHER[state.sky.id].way, level, promo, count: n });
    state.offers.push({ id: uid++, no: numberFree(), spot: at, dishes: list.map(({ id, time }) => ({ id, time, state: 'wait' })), bill, kind, pair, more: cent(bill.net * (own?.more ?? 0)), pay: cent(bill.net * (1 + (own?.more ?? 0))), limit, usual: seconds, left: limit, wait: waits, waits, big: times > 1 || kind === 'gold', state: 'offer' });
    say('offer', { id: uid - 1, big: times > 1, kind });
  }

  /* --------------------------------------------------------- what happens */
  function begin({ id }) {
    const { seconds } = EVENTS[id];
    if (id === 'big') offer({ spot: pick(['office', 'hospital', 'school']), count: 4 + Math.floor(roll() * 2), times: 1.8 });
    else if (id === 'match') for (let i = 0; i < 3; i++) offer({ count: 1 + (i % 2) });
    state.event = { id, left: seconds || 5, total: seconds || 5, street: id === 'jam' ? pick(STREETS.across) : null };
    say('event', { id });
  }
  const slowOf = (rider) => WEATHER[state.sky.id].speed * (state.event?.id === 'jam' && Math.abs(rider.y - state.event.street) < 2 ? JAM : 1);

  // The sky changes: whoever is not on the road may stay away until it is dry again (never all of them).
  function weather(id) {
    state.sky = { id, left: skies[0]?.seconds ?? 0 };
    for (const rider of riders) { rider.away = false; rider.paid = false; }
    say('sky', { id });
    for (const rider of riders) if (!rider.trip) staysAway(rider);
  }
  function staysAway(rider) {
    if (rider.paid || riders.filter((one) => !one.away).length < 2 || roll() >= WEATHER[state.sky.id].away[stepOf(promo, 'ride')]) return;
    rider.away = true;
    say('away', { rider: riders.indexOf(rider) });
  }
  /** A rider who stays away is asked to come for more money: from the shop's own pocket. */
  function call(index) {
    const rider = riders[index];
    if (!rider?.away || state.over) return { ok: false };
    rider.away = false; rider.paid = true;
    state.called = cent(state.called + CALL_RM); state.money = cent(state.money - CALL_RM);
    say('called', { rider: index, rm: CALL_RM });
    return { ok: true, rm: CALL_RM };
  }

  /* --------------------------------------------------------- the kitchen */
  const urgent = () => state.orders.filter((one) => one.state === 'cook').sort((a, b) => a.left - b.left);
  function cookOn(cook, dt) {
    if (!cook.job) {
      for (const order of urgent()) {
        const dish = order.dishes.find((one) => one.state === 'wait');
        if (dish) { dish.state = 'cook'; cook.job = { order: order.id, dish, left: dish.time, total: dish.time }; break; }
      }
      if (!cook.job) return;
    }
    cook.job.left -= dt * cook.speed;
    if (cook.job.left > 0) return;
    const order = state.orders.find(({ id }) => id === cook.job.order);
    cook.job.dish.state = 'done';
    cook.job = null;
    if (order && order.dishes.every((one) => one.state === 'done')) { order.state = 'ready'; say('ready', { id: order.id }); }
  }

  /* --------------------------------------------------------- on the road */
  function ride(rider, dt) {
    const { trip } = rider;
    if (!trip) return;
    if (trip.stop > 0) { trip.stop -= dt; return; }
    let go = rider.speed * slowOf(rider) * (trip.legs[0].order === null ? DELIVERY.back : 1) * dt;
    while (go > 0 && rider.trip) {
      const leg = trip.legs[0], [from, to] = [leg.points[trip.at], leg.points[trip.at + 1]], long = metres(from, to), left = long - trip.gone;
      const step = Math.min(go, left);
      trip.gone += step; go -= step;
      const part = long ? trip.gone / long : 1;
      rider.x = from[0] + (to[0] - from[0]) * part; rider.y = from[1] + (to[1] - from[1]) * part;
      if (long > 0) rider.dir = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]) ? (to[0] > from[0] ? 'right' : 'left') : to[1] > from[1] ? 'down' : 'up';
      if (part < 1) return;
      trip.gone = 0;
      if (++trip.at < leg.points.length - 1) continue;
      trip.at = 0;
      trip.legs.shift();
      if (leg.order === null) { rider.trip = null; say('back', { rider: riders.indexOf(rider) }); staysAway(rider); return; }
      arrive(leg.order);
      trip.stop = DELIVERY.door;
      return;
    }
  }
  function arrive(id) {
    const order = state.orders.find((one) => one.id === id);
    if (!order) return;
    state.orders.splice(state.orders.indexOf(order), 1);
    const late = order.left < 0, early = order.left / order.limit;
    const { bill } = order, back = late ? cent((bill.food - bill.deal) * DELIVERY.late) : 0, paid = cent(bill.net - back), tip = late || early < 0.2 ? 0 : round(bill.food * DELIVERY.tip * Math.min(1, early * 1.6) * WEATHER[state.sky.id].tip);
    // on top of it: 神速, and what its kind promised (the two of a pair only when they came together)
    const quick = !late && order.limit - order.left <= DELIVERY.quick.part * order.usual, extra = late ? 0 : cent((order.kind === 'pair' && !order.together ? 0 : order.more) + (quick ? bill.net * DELIVERY.quick.more : 0));
    const stars = late ? 3 : 5;
    for (const key of ['counter', 'food', 'way', ...COSTS]) state[key] = cent(state[key] + bill[key]);
    state.refund = cent(state.refund + back);      // half of it goes back to the guest
    state.bonus = cent(state.bonus + extra);
    if (quick) state.quick++;
    state.row = late ? 0 : state.row + (quick ? 1 : 0);
    if (state.row >= DELIVERY.quick.row) { state.row = 0; state.owed++; state.golds++; next = Math.min(next, 0.5); say('row'); }
    state.money = cent(state.money + paid + extra); state.tips += tip; state.stars.push(stars);
    if (late) state.late++; else state.onTime++;
    say('brought', { id, no: order.no, spot: order.spot, paid: cent(paid + extra), tip, stars, late, quick, kind: order.kind, together: !!order.together, note: Math.floor(roll() * 1e6) });
  }
  function drop(order) {
    state.orders.splice(state.orders.indexOf(order), 1);
    for (const cook of cooks) if (cook.job?.order === order.id) cook.job = null;
    state.lost++; state.stars.push(1);
    say('lost', { id: order.id, spot: order.spot, no: order.no });
  }

  /* --------------------------------------------------------- the player */
  function accept(id) {
    const order = state.offers.find((one) => one.id === id);
    if (!order || state.over) return { ok: false };
    if (state.orders.filter((one) => one.state !== 'out').length >= DELIVERY.shelf) return { ok: false, reason: 'shelf' };
    state.offers.splice(state.offers.indexOf(order), 1);
    order.state = 'cook';
    state.orders.push(order);
    say('accepted', { id });
    return { ok: true };
  }
  /** What a rider takes along when the player leaves it to him: the most urgent one, then whoever lives beside the way. */
  function suggest(index) {
    const ready = state.orders.filter((one) => one.state === 'ready').sort((a, b) => a.left - b.left), { box } = riders[index], take = ready.slice(0, 1);
    while (take.length && take.length < box) {
      const now = lengthOf(take), best = ready.filter((one) => !take.includes(one)).map((one) => ({ one, more: lengthOf([...take, one]) - now })).sort((a, b) => a.more - b.more)[0];
      if (!best || best.more > 26) break;
      take.push(best.one);
    }
    return take.map(({ id }) => id);
  }
  // nearest first
  function routeOf(orders) {
    const left = [...orders], legs = [];
    let at = SHOP;
    while (left.length) {
      const next = left.map((order) => ({ order, way: wayBetween(at, order.spot) })).sort((a, b) => a.way.length - b.way.length)[0];
      legs.push({ ...next.way, order: next.order.id });
      left.splice(left.indexOf(next.order), 1);
      at = next.order.spot;
    }
    legs.push({ ...wayBetween(at, SHOP), order: null });
    return legs;
  }
  const lengthOf = (orders) => routeOf(orders).reduce((sum, { length }) => sum + length, 0);
  function send(index, ids = suggest(index)) {
    const rider = riders[index], orders = ids.map((id) => state.orders.find((one) => one.id === id)).filter((one) => one?.state === 'ready');
    if (!rider || rider.trip) return { ok: false, reason: 'busy' };
    if (rider.away) return { ok: false, reason: 'away' };
    if (!orders.length) return { ok: false, reason: 'none' };
    const some = orders.slice(0, rider.box), legs = routeOf(some);
    for (const order of some) { order.state = 'out'; order.rider = index; order.together = order.pair > 0 && some.filter(({ pair }) => pair === order.pair).length > 1; }
    rider.trip = { legs, at: 0, gone: 0, stop: 0, all: legs.map(({ points }) => points) };
    state.trips++;
    state.waiting = false;
    say('sent', { rider: index, ids: some.map(({ id }) => id) });
    return { ok: true, ids: some.map(({ id }) => id) };
  }
  const close = () => { if (!state.over) { state.over = true; for (const order of [...state.orders]) if (order.state !== 'out') state.orders.splice(state.orders.indexOf(order), 1); say('over'); } };

  function step(dt) {
    events = [];
    if (state.over) return events;
    // the lesson: the clock stands still until the first order is on its way
    if (!state.waiting) state.time += dt;
    const last = !state.waiting && state.time >= DELIVERY.seconds - DELIVERY.last && state.owed < 1, ending = state.time >= DELIVERY.seconds || (last && !state.offers.length && !state.orders.length);
    if (state.waiting ? state.offers.length + state.orders.length === 0 : (next -= dt) <= 0 && !last) {
      if (state.waiting) offer({ near: true, count: 1 });
      else if (state.offers.length < centre.offers) { comes(); next = between(DELIVERY.every) * (state.rush ? DELIVERY.rush.pace : 1) / quick ** 0.7 / pull / WEATHER[state.sky.id].pull; } else next = 0.6;
    }
    if (!state.waiting && !state.offers.length && state.orders.filter((one) => one.state !== 'out').length < DELIVERY.shelf) next = Math.min(next, DELIVERY.soon * (state.rush ? DELIVERY.rush.pace : 1) / pull);
    if (state.rush !== rushes.some(({ from, till }) => state.time >= from && state.time < till)) { state.rush = !state.rush; if (state.rush) { say('rush'); while (state.offers.length < centre.offers && !last) { const had = state.offers.length; comes(); if (state.offers.length === had) break; } } }
    if (!state.waiting && skies.length > 1 && (state.sky.left -= dt) <= 0) { skies.shift(); weather(skies[0].id); }
    if (!state.waiting && plan.length && state.time >= plan[0].at) begin(plan.shift());
    if (state.event && (state.event.left -= dt) <= 0) { say('eventEnd', { id: state.event.id }); state.event = null; }
    if (!state.waiting) for (const one of [...state.offers]) if ((one.left -= dt, one.wait -= dt) <= 0 || ending) { state.offers.splice(state.offers.indexOf(one), 1); say('missed', { id: one.id }); }
    if (!state.waiting) for (const one of [...state.orders]) { one.left -= dt; if (one.left < -DELIVERY.grace && one.state !== 'out') drop(one); }
    for (const cook of cooks) cookOn(cook, dt);
    for (const rider of riders) ride(rider, dt);
    if (ending && (state.time >= DELIVERY.seconds + DELIVERY.over || !state.orders.length)) {
      for (const one of [...state.orders]) drop(one);
      close();
    }
    return events;
  }

  /** The bill: { orders, onTime, late, lost, counter: the same dishes at the counter, food, all of COSTS, refund, called: paid to riders who stayed away, net: for the shop; way, tips: for the riders; rating (0 to 5) } */
  function result() {
    const { onTime, late, lost, counter, food, refund, called, money, way, tips, stars } = state;
    return { orders: onTime + late + lost, onTime, late, lost, trips: state.trips, counter, food, ...Object.fromEntries(COSTS.map((key) => [key, state[key]])), refund, called, bonus: state.bonus, quick: state.quick, golds: state.golds, net: Math.max(0, cent(money)), way, tips: cent(tips), rating: stars.length ? Math.round(stars.reduce((sum, n) => sum + n, 0) / stars.length * 10) / 10 : 0 };
  }

  /** The way that would be ridden with these orders, as lists of points. */
  const wayOf = (ids) => routeOf(ids.map((id) => state.orders.find((one) => one.id === id)).filter(Boolean)).map(({ points }) => points);

  return { state, step, accept, suggest, wayOf, send, call, close, result, skies: () => skies, left: () => Math.max(0, DELIVERY.seconds - state.time) };
}

/**
 * Books a run that is over.
 * @returns {{ coins, extra, from, to, newBest, before }}  from, to: levels of the centre
 */
export function applyDelivery(save, result) {
  const own = save.delivery, from = centreOf(save).level, before = own.best;
  const base = Math.round(result.net * DELIVERY.share), extra = Math.round(result.net * DELIVERY.share * incomeShare(save));
  save.coins += base + extra;
  own.done += result.onTime;
  if (result.orders) own.rating = Math.round((own.rating * 0.7 + result.rating * 0.3) * 100) / 100;
  own.best = Math.max(before, result.onTime);
  return { coins: base + extra, extra, from, to: centreOf(save).level, newBest: result.onTime > before, before };
}
/** For the balance: what a run is worth beside the coins of three levels (cards.js). */
export const coinsBeside = (save, coins) => coins / swapWorth(heroLevel(save).level);
export const gradeLetter = ({ grade }) => GRADES[grade].letter;
