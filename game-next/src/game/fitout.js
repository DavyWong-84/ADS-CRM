// 装修: the second line of a shop, beside its regular levels (business.js). It takes building materials, which can be put in at any time
// and any number, and coins when a level is done; it asks for no level of the 头家. Every level has five steps the player sees being done.
// Levels 5, 10 and 20 bring another look of the building, level 15 the clothes of its 老板; after that it goes on for the income alone, so
// there is always something to put materials into. Whoever puts them in while 建筑节 runs gets its points (fests.js).
//   save.shops[id].fit = { lv: 3, in: { brick: 12, … }, look: 'grand' | null }      in: what has been put in since level lv; look: null = the best he has
// Pure functions on the save.
import { MATERIAL_IDS, WORTH, stockOf, addStock, buyerLuck } from './staff.js';
import { daysPlayed } from './delivery.js';
import { SS_SHOWN } from '../upcoming.js';

/** from: the day of the player it opens on; share: income of the shop a level; wear: income of the shop for the clothes of its 老板; ahead: so many levels can be filled in advance, so that whoever is short of coins never holds materials that count for nothing. */
export const FIT = { from: 22, share: 0.02, wear: 0.05, outfit: 15, ahead: 60 };
/** The five steps of a level, in the order they get done. */
export const FIT_STEPS = ['地砖', '墙面', '桌椅', '灯饰', '招牌'];
/** The looks of a building: the one it opens with, and from which level on there is a better one. */
export const SHOP_LOOKS = [{ id: 'open', at: 0 }, { id: 'grand', at: 5 }, { id: 'rich', at: 10 }, { id: 'royal', at: 20 }];
export const LOOK_NAMES = {
  hawker: { open: '推车炒档', grand: '霓虹夜市', rich: '古早木楼', royal: '金龙大排档' },
  kopitiam: { open: '老街茶室', grand: '花砖茶室', rich: '骑楼茶庄', royal: '金茶楼' },
  daichow: { open: '大炒店', grand: '灯火大炒', rich: '水上大炒', royal: '金镬大炒' },
  restaurant: { open: '酒楼', grand: '灯笼酒楼', rich: '园林酒楼', royal: '金殿酒楼' },
};
/** The clothes of the 老板 of each shop (powers.js LOOKS). */
export const OWNER_LOOKS = { hawker: 'owner-hawker', kopitiam: 'owner-kopitiam', daichow: 'owner-daichow', restaurant: 'owner-restaurant' };

// A level is worth 42 + 16n points, shared out in the proportions in which the materials are found: a player who only plays reaches 5 within
// days after it opens, 10 in the third month, 20 after about a year.
const PARTS = { brick: 0.14, wood: 0.06, tile: 0.085, neon: 0.02 };
const pointsOf = (level) => 42 + 16 * level;
/** What the step up TO `level` asks for: [{ id, need }]. */
export const needsOf = (level) => MATERIAL_IDS.map((id) => ({ id, need: Math.max(1, Math.round(pointsOf(level) * PARTS[id])) }));
/** 金锤子 for the step up TO `level`: every fifth one, each time more of them; the ones with a new look are among these. */
export const hammersFor = (level) => (level % 5 ? 0 : HAMMERS[level / 5 - 1] ?? HAMMERS.at(-1) + 2 * (level / 5 - HAMMERS.length));
const HAMMERS = [2, 4, 6, 10];
const COINS = { hawker: 900, kopitiam: 1320, daichow: 2700, restaurant: 4200 };
/** Coins for the step up TO `level`. */
export function coinsFor(id, level) { const cost = COINS[id] * level * level, step = 10 ** Math.max(1, Math.floor(Math.log10(cost)) - 1); return Math.round(cost / step) * step; }

const fitOf = (save, id) => save.shops[id]?.fit ?? { lv: 0, in: {}, look: null };
export const freshFit = () => ({ lv: 0, in: {}, look: null });
export const fitLevel = (save, id) => fitOf(save, id).lv;
/** The day it opens, or 0 when it is open. */
export const fitOpens = (save, now) => (save.settings.unlockAll === true || save.seen.allTrade === true || daysPlayed(save, now) >= FIT.from ? 0 : FIT.from);
export const looksOf = (level) => SHOP_LOOKS.filter(({ at }) => level >= at).map(({ id }) => id);
/** The look a building wears. */
export function lookOfShop(save, id) { const { lv, look } = fitOf(save, id), own = looksOf(lv); return own.includes(look) ? look : own.at(-1); }
/** Share of income a shop has on top because of its 装修. */
const shareAt = (lv) => Math.round((lv * FIT.share + (lv >= FIT.outfit ? FIT.wear : 0)) * 1000) / 1000;
export const fitShare = (save, id) => shareAt(fitOf(save, id).lv);

// How much of the first `k` levels after lv is still missing: { brick: 3, … }, what lies in it counted.
function missing(fit, k) {
  const sum = {};
  for (let i = 1; i <= k; i++) for (const { id, need } of needsOf(fit.lv + i)) sum[id] = (sum[id] ?? 0) + need;
  return Object.fromEntries(MATERIAL_IDS.map((id) => [id, Math.max(0, sum[id] - (fit.in[id] ?? 0))]));
}
const any = (counts) => Object.values(counts).some((n) => n > 0);

/**
 * null while there is no shop, else
 * { level, share, after: the share a level on, opens, step: how many of the five are done, part: 0 to 1, needs: [{ id, need, in, have }], full, coins, hammers: { need, have } | null, ready, puts: how much can be put in now,
 *   ahead: once this level has all its materials, the level that is filled next: { level, needs: [{ id, need, in }] } | null,
 *   looks: [{ id, at, name, own, on }], outfit: { id, at, own }, next: { at, id: a look or 'outfit' } | null }
 */
export function fitState(save, id, now) {
  if (!save.shops[id]) return null;
  const fit = fitOf(save, id), needs = needsOf(fit.lv + 1).map(({ id: what, need }) => ({ id: what, need, in: Math.min(need, fit.in[what] ?? 0), have: stockOf(save, what) }));
  const all = needs.reduce((sum, one) => sum + one.need * WORTH[one.id], 0), part = needs.reduce((sum, one) => sum + one.in * WORTH[one.id], 0) / all, full = needs.every((one) => one.in >= one.need), coins = coinsFor(id, fit.lv + 1), on = lookOfShop(save, id), opens = fitOpens(save, now);
  const hammers = hammersFor(fit.lv + 1) ? { need: hammersFor(fit.lv + 1), have: stockOf(save, 'hammer') } : null;
  const goals = [...SHOP_LOOKS.slice(1), { id: 'outfit', at: FIT.outfit }].sort((a, b) => a.at - b.at);
  return {
    level: fit.lv, share: shareAt(fit.lv), after: shareAt(fit.lv + 1), opens, step: full ? FIT_STEPS.length : Math.min(FIT_STEPS.length - 1, Math.floor(part * FIT_STEPS.length + 1e-9)), part, needs, full, coins, hammers, ready: full && save.coins >= coins && !opens && (!hammers || hammers.have >= hammers.need), puts: opens ? 0 : Object.values(fits(save, id)).reduce((sum, n) => sum + n, 0),
    ahead: full && !opens ? aheadOf(fit) : null,
    looks: SHOP_LOOKS.map(({ id: look, at }) => ({ id: look, at, name: LOOK_NAMES[id][look], own: fit.lv >= at, on: look === on })), outfit: { id: OWNER_LOOKS[id], at: FIT.outfit, own: fit.lv >= FIT.outfit },
    next: goals.find(({ at }) => fit.lv < at) ?? null,
  };
}

function aheadOf(fit) {
  const left = { ...fit.in };
  for (let k = 1; k <= FIT.ahead; k++) {
    const needs = needsOf(fit.lv + k).map(({ id, need }) => ({ id, need, in: Math.min(need, left[id] ?? 0) }));
    if (needs.some((one) => one.in < one.need)) return k > 1 ? { level: fit.lv + k, needs } : null;
    for (const { id, need } of needs) left[id] -= need;
  }
  return null;
}
/** What would go in with one touch: what the next level still lacks, or if he has none of that, what the one after it lacks … */
function fits(save, id) {
  const fit = fitOf(save, id);
  for (let k = 1; k <= FIT.ahead; k++) {
    const lack = missing(fit, k), put = Object.fromEntries(MATERIAL_IDS.map((what) => [what, Math.min(lack[what], stockOf(save, what))]));
    if (any(put)) return put;
  }
  return {};
}
/** Puts in what fits. { ok, put: { brick: 4, … }, step: { from, to } } */
export function putIn(save, id, now) {
  const before = fitState(save, id, now);
  if (!before) return { ok: false, reason: 'closed' };
  if (before.opens) return { ok: false, reason: 'day', day: before.opens };
  const put = Object.fromEntries(Object.entries(fits(save, id)).filter(([, n]) => n > 0));
  if (!any(put)) return { ok: false, reason: MATERIAL_IDS.some((what) => stockOf(save, what) > 0) ? 'full' : 'stock' };
  const fit = (save.shops[id].fit ??= freshFit());
  for (const [what, n] of Object.entries(put)) { addStock(save, what, -n); fit.in[what] = (fit.in[what] ?? 0) + n; }
  return { ok: true, put, step: { from: before.step, to: fitState(save, id, now).step } };
}
/** Pays the coins of a level whose materials are all in. { ok, level, price, look: a new look of the building | null, outfit: the clothes of its 老板 | null } */
export function finishFit(save, id, now) {
  const state = fitState(save, id, now);
  if (!state) return { ok: false, reason: 'closed' };
  if (state.opens) return { ok: false, reason: 'day', day: state.opens };
  if (!state.full) return { ok: false, reason: 'stock' };
  if (state.hammers && state.hammers.have < state.hammers.need) return { ok: false, reason: 'hammers', missing: state.hammers.need - state.hammers.have };
  if (save.coins < state.coins) return { ok: false, reason: 'coins', missing: state.coins - save.coins };
  const { fit } = save.shops[id], level = state.level + 1, look = SHOP_LOOKS.find(({ at }) => at === level)?.id ?? null;
  save.coins -= state.coins;
  if (state.hammers) addStock(save, 'hammer', -state.hammers.need);
  for (const { id: what, need } of state.needs) fit.in[what] -= need;
  fit.lv = level;
  if (look) fit.look = null;                       // the new one is put on at once
  if (level === FIT.outfit) save.kit.fancy[OWNER_LOOKS[id]] = true;
  return { ok: true, level, price: state.coins, look, outfit: level === FIT.outfit ? OWNER_LOOKS[id] : null };
}
/** Any look he has, also the old ones. */
export function wearShopLook(save, id, look) {
  if (!save.shops[id] || !looksOf(fitLevel(save, id)).includes(look)) return { ok: false, reason: 'closed' };
  (save.shops[id].fit ??= freshFit()).look = look;
  return { ok: true };
}

/* ------------------------------------------------------ where materials come from */

/** Materials are found in the levels of a venue, whoever plays them, the player or a sweep: `chance` for each time a level is won. The rest comes from errands, chests and 技能节. */
export const FOUND = { chance: 0.08, hammer: 0.01, ember: 0.03 };
// Of what lies in the shop and in the store, how far it goes: the material that is used up first comes next.
const scarcest = (save, stageId) => { const fit = fitOf(save, stageId); return needsOf(fit.lv + 1).map(({ id, need }) => ({ id, far: ((fit.in[id] ?? 0) + stockOf(save, id)) / need })).reduce((best, one) => (one.far < best.far ? one : best)).id; };
/** What `times` won levels of a venue hold: [{ kind: 'stock', id, count }], booked. Nothing before the first shop trades. A 采购 may find one more. */
export function findMaterials(save, stageId, random, times = 1) {
  if (!Object.keys(save.shops).length) return [];
  const found = {};
  for (let i = 0; i < times; i++) {
    if (random() >= FOUND.chance) continue;
    const id = scarcest(save, stageId), count = random() < buyerLuck(save) ? 2 : 1;
    addStock(save, id, count);
    found[id] = (found[id] ?? 0) + count;
  }
  return Object.entries(found).map(([id, count]) => ({ kind: 'stock', id, count }));
}
/** A 金锤子 that a big guest leaves now and then, played or swept, from the second venue on. As findMaterials. */
export function findHammers(save, level, stageId, random, times = 1) {
  if (!level.boss || stageId === 'hawker' || !Object.keys(save.shops).length) return [];
  let count = 0;
  for (let i = 0; i < times; i++) if (random() < FOUND.hammer) count++;
  if (count) addStock(save, 'hammer', count);
  return count ? [{ kind: 'stock', id: 'hammer', count }] : [];
}
/** ... and a 传说火种, what a hidden S needs to become an SS (staff.js RISE), from the third venue on. */
export function findEmbers(save, level, stageId, random, times = 1) {
  if (!SS_SHOWN || !level.boss || ['hawker', 'kopitiam'].includes(stageId) || !Object.keys(save.shops).length) return [];
  let count = 0;
  for (let i = 0; i < times; i++) if (random() < FOUND.ember) count++;
  if (count) addStock(save, 'ember', count);
  return count ? [{ kind: 'stock', id: 'ember', count }] : [];
}
/** How many of a material the shops can still use for their next level; the first level of the first shop before there is one. */
export function lacking(save, id) {
  const shops = Object.keys(save.shops), need = (level) => needsOf(level).find((one) => one.id === id).need;
  return (shops.length ? shops.reduce((sum, shop) => sum + Math.max(0, need(fitLevel(save, shop) + 1) - (fitOf(save, shop).in[id] ?? 0)), 0) : need(1)) - stockOf(save, id);
}

/** What a stored save may hold. A shop from before there was 装修 that had come to level 11 had its second look: it keeps it. */
export function readFit(raw, level) {
  if (typeof raw !== 'object' || raw === null) return level >= 11 ? { lv: 5, in: {}, look: null } : freshFit();
  const whole = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0), lv = whole(raw.lv);
  return { lv, in: Object.fromEntries(MATERIAL_IDS.map((id) => [id, whole(raw.in?.[id])]).filter(([, n]) => n > 0)), look: looksOf(lv).includes(raw.look) ? raw.look : null };
}
