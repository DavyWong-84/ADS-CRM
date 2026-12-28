// What 钻石 buy at half of its worth. 关卡礼包: one for each big step on the road, once in a life; the shelf of the week and of the
// month: what goes into staff, skills and shops, so many times. All of it is seen before it is bought: nothing here is drawn by lot.
//   save.offers { 'hawker-10': true }                 bought
//   save.shelf  { week: '2026-12-28', w: { hire: 1 }, month: '2026-12', m: { hireTop: 1 } }      how often in this week and this month
// Reckoned at what 钻石 pay for the same elsewhere: 高级招聘券 300, 普通招聘券 and 技能碎片券 60, 外卖券 40, 金锤子 and 技能卷轴 180, A 级小丑卡 600, coins as in gems.js SWAP.
import { weekOf, dayOf } from './daily.js';
import { giveGifts } from './fests.js';
import { gearState } from './hero.js';

const stock = (id, count) => ({ kind: 'stock', id, count }), ticket = (count) => ({ kind: 'ticket', count }), coins = (amount) => ({ kind: 'coins', amount });
/** at: the level that has to be won. */
export const OFFERS = [
  { at: 'hawker-10', gems: 150, gifts: [ticket(3), stock('shardTicket', 3)] },
  { at: 'hawker-25', gems: 300, gifts: [stock('hireTop', 1), stock('hire', 5)] },
  { at: 'hawker-40', gems: 600, gifts: [stock('hireTop', 2), stock('shardTicket', 5), coins(12000)] },
  { at: 'kopitiam-20', gems: 900, gifts: [stock('hireTop', 3), stock('shardTicket', 10), coins(20000)] },
  { at: 'kopitiam-45', gems: 900, gifts: [stock('hireTop', 3), stock('shardTicket', 10), coins(30000)] },
  { at: 'kopitiam-75', gems: 1000, gifts: [stock('hireTop', 4), stock('shardTicket', 10), stock('hammer', 2)] },
  { at: 'daichow-30', gems: 1200, gifts: [stock('hireTop', 5), stock('shardTicket', 10), stock('scroll', 2)] },
  { at: 'daichow-60', gems: 1300, gifts: [stock('hireTop', 5), stock('jokerA', 1), stock('shardTicket', 10)] },
  { at: 'daichow-90', gems: 1500, gifts: [stock('hireTop', 6), stock('jokerA', 1), stock('hammer', 2), stock('scroll', 2)] },
];
/** [{ at, stageId, level: index in its venue, gems, gifts, open, bought, short }] */
export const offersState = (save) => OFFERS.map(({ at, gems, gifts }) => { const [stageId, n] = at.split('-'); return { at, stageId, level: Number(n) - 1, gems, gifts, open: save.settings.unlockAll === true || (save.stars[at] ?? 0) > 0, bought: save.offers[at] === true, short: Math.max(0, gems - save.gems) }; });
/** The three that are shown: the last one bought, then what is to be had now or comes next. */
export function offersShown(save) { const all = offersState(save), next = all.findIndex(({ bought }) => !bought), from = Math.max(0, Math.min(all.length - 3, (next < 0 ? all.length : next) - 1)); return all.slice(from, from + 3); }

export function buyOffer(save, at) {
  const one = offersState(save).find((offer) => offer.at === at);
  if (!one) return { ok: false, reason: 'what' };
  if (one.bought) return { ok: false, reason: 'taken' };
  if (!one.open) return { ok: false, reason: 'closed' };
  if (one.short) return { ok: false, reason: 'gems', missing: one.short };
  save.gems -= one.gems;
  save.offers[at] = true;
  return { ok: true, gems: one.gems, gifts: giveGifts(save, one.gifts) };
}

/** per: so many of it in a week, in a month; gems 0: a present; needs: a thing that can still be raised with it. */
export const SHELF = {
  week: [
    { id: 'freeHire', gems: 0, per: 1, gift: stock('hire', 3) },
    { id: 'hire', gems: 150, per: 2, gift: stock('hire', 5) },
    { id: 'hireTop', gems: 150, per: 2, gift: stock('hireTop', 1) },
    { id: 'shardTicket', gems: 150, per: 2, gift: stock('shardTicket', 5) },
    { id: 'wok', gems: 60, per: 5, gift: { kind: 'pieces', slot: 'wok', count: 6 }, needs: 'wok' },
    { id: 'outfit', gems: 60, per: 5, gift: { kind: 'pieces', slot: 'outfit', count: 6 }, needs: 'outfit' },
  ],
  month: [
    { id: 'freeTop', gems: 0, per: 1, gift: stock('hireTop', 1) },
    { id: 'hireTop', gems: 750, per: 1, gift: stock('hireTop', 5) },
    { id: 'shardTicket', gems: 450, per: 1, gift: stock('shardTicket', 15) },
    { id: 'hammer', gems: 270, per: 1, gift: stock('hammer', 3) },
    { id: 'scroll', gems: 270, per: 1, gift: stock('scroll', 3) },
    { id: 'jokerA', gems: 300, per: 1, gift: stock('jokerA', 1) },
  ],
};
const monthOf = (now) => dayOf(now).slice(0, 7);
/** save.shelf of this week and this month; a clock that was set back does not begin a new one. */
function shelfOf(save, now) {
  const own = save.shelf, week = weekOf(now), month = monthOf(now);
  if (week > own.week) { own.week = week; own.w = {}; }
  if (month > own.month) { own.month = month; own.m = {}; }
  return own;
}
/** Seconds until the shelf is filled again. */
export function shelfLeft(now, which) {
  const d = new Date(now), end = which === 'month' ? new Date(d.getFullYear(), d.getMonth() + 1, 1) : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 - ((d.getDay() + 6) % 7));
  return Math.max(0, Math.round((end - d) / 1000));
}
/** [{ id, gems, gift, left, short, ready: a present that waits }], for 'week' or 'month'; what is gone stands at the foot. */
export function shelfState(save, now, which) {
  const bought = shelfOf(save, now)[which[0]];
  return SHELF[which].filter(({ needs }) => !needs || gearState(save, needs).next).map(({ id, gems, per, gift }) => { const left = Math.max(0, per - (bought[id] ?? 0)); return { id, gems, gift, left, short: Math.max(0, gems - save.gems), ready: !gems && left > 0 }; }).sort((a, b) => (b.left > 0) - (a.left > 0));
}
export const shelfWaiting = (save, now) => ['week', 'month'].filter((which) => shelfState(save, now, which).some(({ ready }) => ready));
export function buyShelf(save, now, which, id) {
  const one = SHELF[which] && shelfState(save, now, which).find((good) => good.id === id);
  if (!one) return { ok: false, reason: 'what' };
  if (!one.left) return { ok: false, reason: 'limit' };
  if (one.short) return { ok: false, reason: 'gems', missing: one.short };
  const bought = save.shelf[which[0]];
  save.gems -= one.gems;
  bought[id] = (bought[id] ?? 0) + 1;
  return { ok: true, gems: one.gems, gifts: giveGifts(save, [one.gift]) };
}

/** For the save that was read. */
export function readShelf(raw) {
  const own = { week: '', w: {}, month: '', m: {} };
  if (typeof raw !== 'object' || raw === null) return own;
  for (const key of ['week', 'month']) if (typeof raw[key] === 'string') own[key] = raw[key];
  for (const key of ['w', 'm']) if (typeof raw[key] === 'object' && raw[key] !== null) for (const [id, n] of Object.entries(raw[key])) if (Number.isInteger(n) && n > 0) own[key][id] = n;
  return own;
}
