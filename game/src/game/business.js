// Venues whose first round is done trade by themselves: each is a building on the home map that earns coins by the
// hour, also while the game is closed, until its till is full. Pure functions on save.shops
// { hawker: { lv: 1, at: 1766700000000 } } (`at`: when the till was last emptied).
import { heroLevel, incomeShare } from './hero.js';
import { roundsDone } from './growth.js';
import { ROUND_INCOME } from './balance.js';

const HOUR = 3600000;
export const SHOP_MAX = 20;
// `hour`: coins an hour at level 1, with one round done. `cost`: of the first step up; each one after it COST_GROWTH dearer.
export const SHOPS = {
  hawker: { hour: 40, cost: 300 },
  kopitiam: { hour: 60, cost: 500 },
  daichow: { hour: 150, cost: 1500 },
  restaurant: { hour: 300, cost: 3000 },
};
const HOUR_STEP = 0.25;                                          // every level brings a quarter of the first one more
const TILL_HOURS = [8, 10, 12, 16];                              // from level 1, 6, 11, 16 on
const COST_GROWTH = 1.42;
const HERO_STEP = 5;                                             // level n of a building asks for a 头家 of level 5 (n - 1)

/** Venues that trade: those whose first round of levels is done. */
export const shopsOpen = (save, data) => data.STAGE_ORDER.filter((id) => data.STAGES[id] && roundsDone(save, id) > 0);

/** Venues that began to trade since the last call; from now on they earn. */
export function openShops(save, data, now) {
  const fresh = shopsOpen(save, data).filter((id) => !save.shops[id]);
  for (const id of fresh) save.shops[id] = { lv: 1, at: now };
  return fresh;
}

const hourly = (id, level, rounds) => Math.round(SHOPS[id].hour * (1 + HOUR_STEP * (level - 1)) * (1 + ROUND_INCOME * Math.max(0, rounds - 1)));
const tillHours = (level) => TILL_HOURS[Math.floor((level - 1) / 5)];
function costOf(id, level) {
  const cost = SHOPS[id].cost * COST_GROWTH ** (level - 1), step = 10 ** Math.max(1, Math.floor(Math.log10(cost)) - 1);
  return Math.round(cost / step) * step;       // two figures that count
}

/**
 * null while the venue does not trade, else
 * { level, max, rounds, hour, more, hours, till, full, fullIn, next: { hour, hours, cost, hero, ready } | null }
 * hour = without `more`, the share that the 头家's clothes add; till = coins in it now, hours = how many it holds, fullIn = seconds until it is full.
 */
export function shopState(save, id, now) {
  const own = save.shops[id];
  if (!own) return null;
  const level = Math.min(SHOP_MAX, Math.max(1, own.lv)), rounds = roundsDone(save, id), hour = hourly(id, level, rounds), hours = tillHours(level), more = incomeShare(save);
  const past = Math.min(hours, Math.max(0, now - own.at) / HOUR);
  const next = level === SHOP_MAX ? null : { hour: hourly(id, level + 1, rounds), hours: tillHours(level + 1), cost: costOf(id, level), hero: level * HERO_STEP, ready: heroLevel(save).level >= level * HERO_STEP };
  return { level, max: SHOP_MAX, rounds, hour, more, hours, till: Math.floor(past * hour * (1 + more) + 1e-6), full: past >= hours, fullIn: Math.round((hours - past) * 3600), next };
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
  if (save.coins < state.next.cost) return { ok: false, reason: 'coins', missing: state.next.cost - save.coins };
  save.coins -= state.next.cost;
  // what is in the till is worth the same as before
  const { till } = state;
  save.shops[id] = { lv: state.level + 1, at: now - (till / (state.next.hour * (1 + state.more))) * HOUR };
  return { ok: true, level: state.level + 1, price: state.next.cost };
}
