// 终身卡: what it saves the player is time, never what is earned: 扫荡 (a level with three stars is played
// for him, for the same stamina), 一键收钱 and 一键派工. What else it gives is in cards.js.
// Pure rules, like the rest of game/: `now` in ms, `random` handed in.
import { staminaState, spendStamina, STAMINA } from './daily.js';
import { openSkills, craftOpen, shardGift, cardGift, keepGift } from './collection.js';
import { levelXp, addXp, incomeShare } from './hero.js';
import { shopState, collect } from './business.js';
import { errandsToday, freeStaff, sendOut, PERKS } from './staff.js';
import { PACKET } from './powers.js';
import { cameTo } from './save.js';

export const SWEEP = { stars: 3, many: 10, packets: 2 };      // packets: red packets of one level, as someone who plays it finds them

export const PASS_FROM = 'hawker-10';      // from here on the card is spoken of: before, there is nothing to save time on
export const owned = (save) => save.pass.life === true;
export const offered = (save, data) => owned(save) || cameTo(save, PASS_FROM, data);

/** What the buttons of a level say: { open, stars, times }; times: how often there is stamina for it, 10 at most. */
export function sweepState(save, data, now, level) {
  const { have } = staminaState(save, data, now);
  return { has: owned(save), ready: !level.endless && (save.stars[level.id] ?? 0) >= SWEEP.stars, times: Math.min(SWEEP.many, Math.floor(have / STAMINA.level)) };
}

/**
 * Plays a level `times` over without the kitchen: the coins of its third star (whoever cooks himself can make
 * more), the experience of a level that was won before, and what red packets hold.
 * @returns {{ ok: true, times, coins, xp, gifts: object[], served: number } | { ok: false, reason: 'closed' | 'stars' | 'stamina' }}
 */
export function sweep(save, data, now, random, level, times) {
  const state = sweepState(save, data, now, level);
  if (!state.has) return { ok: false, reason: 'closed' };
  if (!state.ready) return { ok: false, reason: 'stars' };
  const count = Math.min(times, SWEEP.many);
  if (!(count >= 1) || count > state.times) return { ok: false, reason: 'stamina' };
  const base = level.stars[SWEEP.stars - 1], coins = (base + Math.round(base * incomeShare(save))) * count, found = new Map();
  const { inside, shards } = PACKET, all = Object.values(inside).reduce((sum, weight) => sum + weight, 0);
  for (let i = 0; i < count; i++) {
    spendStamina(save, data, now);
    for (let p = 0; p < SWEEP.packets; p++) {
      const at = random() * all, gift = at < inside.shards ? openSkills(save, data).length > 0 && shardGift(save, data, random, shards[Math.floor(random() * shards.length)])
        : at < inside.shards + inside.card && craftOpen(save, data) && cardGift(save, data, random, 1);
      if (!gift) continue;
      keepGift(save, gift);
      const key = gift.kind + (gift.skill ?? gift.ingredient), same = found.get(key);
      if (same) same.count += gift.count; else found.set(key, { ...gift });
    }
  }
  save.coins += coins;
  const xp = levelXp(save, { stars: SWEEP.stars, first: false, endless: false, served: level.customers }) * count;
  addXp(save, xp);
  return { ok: true, times: count, coins, xp, served: level.customers * count, gifts: [...found.values()] };
}

/** Empties every till. { ok, coins, shops: [stageId] } */
export function collectAll(save, data, now) {
  if (!owned(save)) return { ok: false, reason: 'closed' };
  let coins = 0;
  const shops = data.STAGE_ORDER.filter((id) => { const res = shopState(save, id, now) && collect(save, id, now); if (res?.ok) coins += res.coins; return res?.ok; });
  return shops.length ? { ok: true, coins, shops } : { ok: false, reason: 'empty' };
}

/** Sends somebody on every errand of the day that is left: the longest one goes to whoever brings most. { ok, sent: number } */
export function sendAll(save, now) {
  if (!owned(save)) return { ok: false, reason: 'closed' };
  const left = errandsToday(save, now).filter(({ sent }) => !sent).sort((a, b) => b.hours - a.hours);
  if (!left.length) return { ok: false, reason: 'done' };
  const free = freeStaff(save).sort((a, b) => (PERKS[b.perk].errand ? 1 : 0) - (PERKS[a.perk].errand ? 1 : 0) || b.grade - a.grade);
  if (!free.length) return { ok: false, reason: 'nobody' };
  let sent = 0;
  for (const errand of left) { const one = free.shift(); if (one && sendOut(save, now, errand.id, one.id).ok) sent++; }
  return { ok: true, sent };
}
