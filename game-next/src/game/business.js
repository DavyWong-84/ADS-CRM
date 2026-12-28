// A venue whose levels are all done (the first one: after its 25th, OPENS) trades by itself: it is a building on the home map that earns coins by the
// hour, also while the game is closed, until its till is full. A step up costs coins, asks for a level of the 头家
// and, from level 6 on, for staff who mind it (staff.js). What makes the building beautiful is its 装修 (fitout.js). Pure functions on save.shops
// { hawker: { lv: 1, at: 1766700000000, fit } } (`at`: when the till was last emptied).
import { heroLevel, incomeShare } from './hero.js';
import { roundsDone, levelNumber } from './growth.js';
import { ROUNDS } from './balance.js';
import { staffOf, seatsOf, staffNeeded, welcome, sendHome } from './staff.js';
import { lookOfShop, fitShare, freshFit } from './fitout.js';
import { helpOf } from './dishup.js';

const HOUR = 3600000;
export const SHOP_MAX = 20;
// `hour`: coins an hour at level 1, nobody minding it. `cost`: of the first step up; each one after it COST_GROWTH dearer.
export const SHOPS = {
  hawker: { hour: 50, cost: 3000 },
  kopitiam: { hour: 75, cost: 5000 },
  daichow: { hour: 200, cost: 15000 },
  restaurant: { hour: 400, cost: 30000 },
};
const HOUR_STEP = 0.25;                                          // every level brings a quarter of the first one more
const TILL_HOURS = [8, 10, 12, 16];                              // from level 1, 6, 11, 16 on
const COST_GROWTH = 1.42;
const HERO_STEP = 5;                                             // level n of a building asks for a 头家 of level 5 (n - 1)

/** The level that opens a shop before the venue is done. The first one comes early: the second and third week need something that grows. */
export const OPENS = { hawker: 25 };
/** The number of that level, 「1-25」, or null for a venue that has to be done. */
export const opensAt = (data, id) => (OPENS[id] ? levelNumber(data, id, OPENS[id] - 1) : null);
const mayTrade = (save, id) => (save.stars[`${id}-${OPENS[id]}`] ?? 0) > 0 || roundsDone(save, id) >= ROUNDS;

/**
 * Venues that trade: those whose levels are done as far as it takes. Before that there is no shop to earn anything.
 * save.seen.allTrade: the testers' code (codes.js) opened every one of them, so that staff and materials can be tried.
 */
export const shopsOpen = (save, data) => data.STAGE_ORDER.filter((id) => data.STAGES[id] && (save.seen.allTrade === true || !!save.shops[id] || mayTrade(save, id)));

/** Venues that began to trade since the last call; from now on they earn, and a first 学徒 minds each. */
export function openShops(save, data, now) {
  const fresh = shopsOpen(save, data).filter((id) => !save.shops[id]);
  for (const id of fresh) { save.shops[id] = { lv: 1, at: now, fit: freshFit() }; welcome(save, id); }
  return fresh;
}
const ONCE_ENOUGH = 30;
/** Saves from when a venue traded after its first ten levels: it closes again until enough are done. Thirty were all of them later: those stay. True when one closed. */
export function closeUnfinished(save) {
  const early = Object.keys(save.shops).filter((id) => save.seen.allTrade !== true && !mayTrade(save, id) && !(save.stars[`${id}-${ONCE_ENOUGH}`] > 0));
  for (const id of early) { delete save.shops[id]; sendHome(save, id); }
  return early.length > 0;
}

const hourly = (id, level, staff = 0) => Math.round(SHOPS[id].hour * (1 + HOUR_STEP * (level - 1)) * (1 + staff));
const tillHours = (level) => TILL_HOURS[Math.floor((level - 1) / 5)];
function costOf(id, level) {
  const cost = SHOPS[id].cost * COST_GROWTH ** (level - 1), step = 10 ** Math.max(1, Math.floor(Math.log10(cost)) - 1);
  return Math.round(cost / step) * step;       // two figures that count
}

/**
 * null while the venue does not trade, else
 * { level, look (of the building: fitout.js), max, hour, plain, more, hours, till, full, fullIn, staff: { ids, seats, income, hours },
 *   next: { hour, hours, cost, hero, ready, staff: { need, have, ok }, seat } | null }
 * hour = with what the staff and the 装修 add, without `more`, the share that the 头家's clothes add; plain = with nobody minding it;
 * till = coins in it now, hours = how many it holds, fullIn = seconds until it is full.
 * next.ready: the 头家's level is enough; staff.ok: enough of them mind it; seat: the step brings one more seat.
 */
export function shopState(save, id, now) {
  const own = save.shops[id];
  if (!own) return null;
  const level = Math.min(SHOP_MAX, Math.max(1, own.lv)), team = staffOf(save, id), fit = fitShare(save, id), good = helpOf(save).shop, hour = hourly(id, level, team.income + fit + good), hours = tillHours(level) + team.hours, more = incomeShare(save);
  const past = Math.min(hours, Math.max(0, now - own.at) / HOUR);
  const next = level === SHOP_MAX ? null : {
    hour: hourly(id, level + 1, team.income + fit + good), hours: tillHours(level + 1) + team.hours, cost: costOf(id, level), hero: level * HERO_STEP, ready: heroLevel(save).level >= level * HERO_STEP,
    staff: { need: staffNeeded(level + 1), have: team.ids.length, ok: team.ids.length >= staffNeeded(level + 1) }, seat: seatsOf(level + 1) > seatsOf(level),
  };
  return {
    level, look: lookOfShop(save, id), max: SHOP_MAX, hour, plain: hourly(id, level), more, hours, till: Math.floor(past * hour * (1 + more) + 1e-6), full: past >= hours, fullIn: Math.round((hours - past) * 3600),
    staff: { ids: team.ids, seats: seatsOf(level), income: team.income, hours: team.hours }, next,
  };
}

/** Empties the till. */
export function collect(save, id, now) {
  const state = shopState(save, id, now);
  if (!state || state.till <= 0) return { ok: false, reason: 'empty' };
  save.coins += state.till;
  // the part of a coin that was already earned stays
  const rest = state.full ? 0 : Math.max(0, now - save.shops[id].at) - (state.till / (state.hour * (1 + state.more))) * HOUR;
  save.shops[id].at = now - Math.max(0, rest);
  return { ok: true, coins: state.till };
}

export function improveShop(save, id, now) {
  const state = shopState(save, id, now);
  if (!state || !state.next) return { ok: false, reason: 'max' };
  if (!state.next.ready) return { ok: false, reason: 'hero', level: state.next.hero };
  if (!state.next.staff.ok) return { ok: false, reason: 'staff', need: state.next.staff.need };
  if (save.coins < state.next.cost) return { ok: false, reason: 'coins', missing: state.next.cost - save.coins };
  save.coins -= state.next.cost;
  // what is in the till is worth the same as before
  const { till } = state;
  save.shops[id] = { ...save.shops[id], lv: state.level + 1, at: now - (till / (state.next.hour * (1 + state.more))) * HOUR };
  return { ok: true, level: state.level + 1, price: state.next.cost };
}
