// 终身卡: what it saves the player is time, never what is earned: 扫荡 (a level with three stars is played
// for him, for the same stamina), 一键收钱 and 一键派工. What else it gives is in cards.js.
// Pure rules, like the rest of game/: `now` in ms, `random` handed in.
import { staminaState, spendStamina, STAMINA, clock } from './daily.js';
import { canUse } from './cards.js';
import { openSkills, shardGift, keepGift, findPieces } from './collection.js';
import { sweepsLeft, wonOver, sweptLevel } from './guestbook.js';
import { levelXp, addXp, incomeShare } from './hero.js';
import { shopState, collect } from './business.js';
import { errandsToday, freeStaff, sendOut, PERKS } from './staff.js';
import { findMaterials, findHammers, findEmbers } from './fitout.js';
import { PACKET } from './powers.js';
import { cameTo } from './save.js';
import { guardOpen, teamOf } from './guard.js';

export const SWEEP = { stars: 3, many: 10, packets: 2 };      // packets: red packets of one level, as someone who plays it finds them

export const PASS_FROM = 'hawker-10';      // from here on the card is spoken of: before, there is nothing to save time on
/** Has he the 终身卡, or a VIP 8 小时卡 that runs? */
export const owned = (save, now = clock(save)) => canUse(save, 'life', now);
export const offered = (save, data) => owned(save) || save.pass.trials > 0 || cameTo(save, PASS_FROM, data);

/** What the buttons of a level say: { has, ready, left, times, cards }; left: how often it can still be swept today; times: how often there is stamina for it too; cards: 扫荡卡, each good for one sweep without stamina. */
export function sweepState(save, data, now, level) {
  const { have } = staminaState(save, data, now), left = sweepsLeft(save, now, level);
  return { has: owned(save, now), cards: save.sweeps, ready: !level.endless && (save.stars[level.id] ?? 0) >= SWEEP.stars && (!level.boss || wonOver(save, level.id)), left, times: Math.min(left, Math.floor(have / STAMINA.level)) };
}

/**
 * Plays a level `times` over without the kitchen: the coins of its third star (whoever cooks himself can make
 * more), the experience of a level that was won before, what red packets hold and what a big guest leaves. `card`: once, for a 扫荡卡.
 * @returns {{ ok: true, times, coins, xp, gifts: object[], served: number } | { ok: false, reason: 'closed' | 'stars' | 'day' | 'stamina' | 'cards' }}
 */
export function sweep(save, data, now, random, level, times, card = false) {
  const state = sweepState(save, data, now, level);
  if (card ? !state.cards : !state.has) return { ok: false, reason: card ? 'cards' : 'closed' };
  if (!state.ready) return { ok: false, reason: 'stars' };
  if (!state.left) return { ok: false, reason: 'day' };
  const count = card ? 1 : Math.min(times, SWEEP.many);
  if (!card && (!(count >= 1) || count > state.times)) return { ok: false, reason: 'stamina' };
  const base = level.stars[SWEEP.stars - 1], coins = (base + Math.round(base * incomeShare(save))) * count, found = new Map();
  const { inside, shards } = PACKET, all = Object.values(inside).reduce((sum, weight) => sum + weight, 0);
  const note = (gift) => { const key = gift.kind + (gift.skill ?? gift.ingredient ?? gift.slot ?? gift.id), same = found.get(key); if (same) same.count += gift.count; else found.set(key, { ...gift }); };
  for (let i = 0; i < count; i++) {
    if (card) save.sweeps--; else spendStamina(save, data, now);
    for (let p = 0; p < SWEEP.packets; p++) {
      if (random() * all >= inside.shards || !openSkills(save, data).length) continue;
      const gift = shardGift(save, data, random, shards[Math.floor(random() * shards.length)]);
      keepGift(save, gift);
      note(gift);
    }
  }
  const stageId = data.STAGE_ORDER.find((id) => data.STAGES[id]?.levels?.some((one) => one.id === level.id));
  for (const gift of [...sweptLevel(save, data, now, random, level, count), ...findMaterials(save, stageId, random, count), ...findHammers(save, level, stageId, random, count), ...findEmbers(save, level, stageId, random, count), ...findPieces(save, random, count)]) note(gift);
  save.coins += coins;
  const xp = levelXp(save, { stars: SWEEP.stars, first: false, endless: false, served: level.customers }) * count;
  addXp(save, xp);
  return { ok: true, times: count, coins, xp, served: level.customers * count, gifts: [...found.values()] };
}

/** Empties every till. { ok, coins, shops: [stageId] } */
export function collectAll(save, data, now) {
  if (!owned(save, now)) return { ok: false, reason: 'closed' };
  let coins = 0;
  const shops = data.STAGE_ORDER.filter((id) => { const res = shopState(save, id, now) && collect(save, id, now); if (res?.ok) coins += res.coins; return res?.ok; });
  return shops.length ? { ok: true, coins, shops } : { ok: false, reason: 'empty' };
}

/** Sends somebody on every errand of the day that is left: the longest one goes to whoever brings most. { ok, sent: number } */
export function sendAll(save, now, data = null) {
  if (!owned(save, now)) return { ok: false, reason: 'closed' };
  const left = errandsToday(save, now).filter(({ sent }) => !sent).sort((a, b) => b.hours - a.hours);
  if (!left.length) return { ok: false, reason: 'done' };
  const crew = new Set(data && guardOpen(save, data).open ? teamOf(save).list.map((one) => one?.id) : []);           // who fights in 外卖守店 stays
  const free = freeStaff(save).filter(({ id }) => !crew.has(id)).sort((a, b) => (PERKS[b.perk].errand ? 1 : 0) - (PERKS[a.perk].errand ? 1 : 0) || b.grade - a.grade);
  if (!free.length) return { ok: false, reason: 'nobody' };
  let sent = 0;
  for (const errand of left) { const one = free.shift(); if (one && sendOut(save, now, errand.id, one.id).ok) sent++; }
  return { ok: true, sent };
}
