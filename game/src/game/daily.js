// Stamina, the gift of the day, the daily tasks and their chests. Tables first, then pure
// functions on the Save object; `now` is always handed in (milliseconds, see clock()).
//
//   save.stamina { have: 42, at: 1766700000000 }      `have` as it was at the time `at`
//   save.daily   { day: '2026-12-26', done: { play: 2 }, chests: [true], gift: true, snacks: 1, bags: 3 }
//   save.gifts   how many gifts of the day were taken so far (the week starts over after seven)
import { heroEffects, addXp } from './hero.js';
import { openSkills, skillInfo, keepGift, endlessOpen, bagCost, openBags } from './collection.js';
import { BAG, SKILL_ORDER } from './powers.js';
import { cameTo } from './save.js';
import { shopsOpen } from './business.js';

/* ---------------------------------------------------------------- stamina */

export const STAMINA = {
  max: 55, level: 5, seconds: 60,      // with the ten 精力 everybody begins with: 60
  most: 999,                           // gifts may fill it past its limit, it only does not come back by itself then
  snack: { gives: 30, perDay: 3 },     // bought with coins, for the price of one lucky bag
};

/** The time the game goes by. 试玩版 can turn it forward (save.skip). */
export const clock = (save, now = Date.now()) => now + (save.skip ?? 0);

/** { have, max, next, seconds }: next = seconds until one more (null when full), seconds = how long one takes. */
export function staminaState(save, data, now) {
  const { stamina: more, rest } = heroEffects(save, data);
  const max = STAMINA.max + Math.floor(more), seconds = STAMINA.seconds * (1 - rest);
  const { have, at } = save.stamina;
  if (have === null) return { have: max, max, next: null, seconds };
  const past = Math.max(0, now - at) / 1000, back = Math.floor(past / seconds + 1e-6);
  if (have + back >= max) return { have: Math.max(have, max), max, next: null, seconds };
  return { have: have + back, max, next: seconds - (past - back * seconds), seconds };
}

function setStamina(save, state, have, now) {
  // what has already passed of the next minute is kept
  const passed = state.next === null ? 0 : state.seconds - state.next;
  save.stamina = { have: Math.min(STAMINA.most, Math.max(0, have)), at: now - passed * 1000 };
}

export const addStamina = (save, data, now, count) => { const state = staminaState(save, data, now); setStamina(save, state, state.have + count, now); };

/** Pays for a level. */
export function spendStamina(save, data, now, count = STAMINA.level) {
  const state = staminaState(save, data, now);
  if (state.have < count) return { ok: false, reason: 'stamina', missing: count - state.have };
  setStamina(save, state, state.have - count, now);
  return { ok: true };
}

export const snackPrice = (save, data) => bagCost(save, 1, data);
export const snacksLeft = (save, now) => STAMINA.snack.perDay - today(save, now).snacks;
export function buySnack(save, data, now) {
  const price = snackPrice(save, data);
  if (snacksLeft(save, now) <= 0) return { ok: false, reason: 'limit' };
  if (save.coins < price) return { ok: false, reason: 'coins', missing: price - save.coins };
  save.coins -= price;
  save.daily.snacks++;
  addStamina(save, data, now, STAMINA.snack.gives);
  note(save, data, now, { spend: price });
  return { ok: true, price, stamina: STAMINA.snack.gives };
}

/* ------------------------------------------------------------- lucky bags */

/** Only so many are sold in a day, so that they stay something to look forward to when coins no longer matter. */
export const bagsLeft = (save, now) => Math.max(0, BAG.perDay - today(save, now).bags);
export function buyBags(save, count, data, now, random) {
  if (bagsLeft(save, now) < count) return { ok: false, reason: 'limit', left: bagsLeft(save, now) };
  const price = bagCost(save, count, data), result = openBags(save, count, data, random);
  if (!result.ok) return result;
  save.daily.bags += count;
  note(save, data, now, { spend: price });
  return result;
}

/* ---------------------------------------------------------------- the day */

/** The player's own day: it changes at midnight where he is. */
export function dayOf(now) {
  const d = new Date(now), two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
export function secondsToMidnight(now) {
  const d = new Date(now);
  return Math.max(0, Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d) / 1000));
}

/** save.daily of today; a new day begins with an empty sheet. A clock that was set back does not begin one. */
export function today(save, now) {
  const day = dayOf(now);
  if (day > save.daily.day) save.daily = { day, done: {}, chests: [], gift: false, snacks: 0, bags: 0 };
  return save.daily;
}

/* --------------------------------------------------------------- the gift */

// Seven days in a row, then from the start. A day that was missed is not lost: the next gift waits.
export const GIFTS = [
  { stamina: 30 },
  { stamina: 30, coins: 1 },           // coins: in lucky bags, so that they keep their worth
  { stamina: 30, shards: 2 },
  { stamina: 40, coins: 2 },
  { stamina: 40, shards: 3 },
  { stamina: 40, coins: 3 },
  { stamina: 60, bag: 1 },
];

/** { day: 0..6, ready }: the gift that comes next, and whether it can be taken today. */
export const giftState = (save, now) => ({ day: save.gifts % GIFTS.length, ready: !today(save, now).gift });

export function takeGift(save, data, now, random) {
  const { day, ready } = giftState(save, now);
  if (!ready) return { ok: false, reason: 'taken' };
  save.daily.gift = true;
  save.gifts++;
  const got = giveReward(save, data, now, random, GIFTS[day]);
  note(save, data, now, { gift: 1 });
  return { ok: true, day, got };
}

/** What a reward would be right now, without giving it: { stamina, coins, shards, bag }. */
export const rewardOf = (save, data, { stamina = 0, coins = 0, shards = 0, bag = 0 }) => ({ stamina, coins: coins * bagCost(save, 1, data), shards, bag });

function giveReward(save, data, now, random, reward) {
  const { stamina, coins, shards, bag } = rewardOf(save, data, reward), got = [];
  if (stamina) { addStamina(save, data, now, stamina); got.push({ kind: 'stamina', count: stamina }); }
  if (coins) { save.coins += coins; got.push({ kind: 'coins', amount: coins }); }
  if (shards) {
    const open = openSkills(save, data), growing = open.filter((id) => skillInfo(save, id).need !== null), from = growing.length ? growing : open.length ? open : [SKILL_ORDER[0]];
    const gift = { kind: 'shards', skill: from[Math.min(from.length - 1, Math.floor(random() * from.length))], count: shards };
    keepGift(save, gift);
    got.push(gift);
  }
  if (bag) got.push(...openBags(save, bag, data, random, { free: true }).gifts);
  return got;
}

/* -------------------------------------------------------------- the tasks */

export const TASK_POINTS = 10;
export const TASK_XP = 10;                          // experience for a task done
export const DAILY_FROM = 'hawker-6';               // the level from which on there are tasks and gifts
// Twelve, the same every day; ten of them open all chests. `count` names what is counted (note()).
export const TASKS = [
  { id: 'gift', count: 'gift', goal: 1, text: '领今天的免费礼物' },
  { id: 'play3', count: 'play', goal: 3, text: '开档 3 次' },
  { id: 'play10', count: 'play', goal: 10, text: '开档 10 次' },
  { id: 'star3', count: 'star3', goal: 2, text: '拿 2 次三颗星' },
  { id: 'serve', count: 'serve', goal: 80, text: '招呼 80 位客人' },
  { id: 'perfect', count: 'perfect', goal: 50, text: '「刚刚好」上菜 50 份' },
  { id: 'combo', count: 'combo', goal: 10, most: true, text: '一关里连击 10 次' },
  { id: 'packet', count: 'packet', goal: 4, text: '拿 4 个红包' },
  { id: 'skill', count: 'skill', goal: 5, text: '用 5 次技能' },
  { id: 'spend', count: 'spend', goal: 200, text: '花 200 金币' },
  { id: 'endless', count: 'endless', goal: 1, text: '玩一次不打烊' },
  { id: 'income', count: 'income', goal: 1, text: '收一次开店的收入' },
];
export const CHESTS = [
  { at: 30, stamina: 20 },
  { at: 60, shards: 2 },
  { at: 80, stamina: 30 },
  { at: 100, shards: 4 },
];

export const dailyOpen = (save, data) => cameTo(save, DAILY_FROM, data);
// two that need something the player may not have yet
const taskOpen = (save, data, id) => (id === 'income' ? shopsOpen(save, data).length > 0 : id === 'endless' ? endlessOpen(save, data.STAGE_ORDER[0], data) : true);

/** { points, tasks: [{ id, text, have, goal, done, open }], chests: [{ at, ready, taken, reward }] } */
export function dailyState(save, data, now) {
  const { done, chests } = today(save, now);
  const tasks = TASKS.map(({ id, text, count, goal }) => ({ id, text, goal, have: Math.min(goal, done[count] ?? 0), done: (done[count] ?? 0) >= goal, open: taskOpen(save, data, id) }));
  const points = tasks.filter((task) => task.done).length * TASK_POINTS;
  return { points, tasks, chests: CHESTS.map((chest, i) => ({ at: chest.at, reward: rewardOf(save, data, chest), taken: chests[i] === true, ready: points >= chest.at && chests[i] !== true })) };
}

/**
 * Counts what the player did: { play: 1, serve: 14, combo: 12 }. Every task that is done by it brings
 * experience. @returns {{ tasks: string[], xp: object|null }} the ids of those tasks, and hero.js addXp
 */
export function note(save, data, now, counts) {
  if (!dailyOpen(save, data)) return { tasks: [], xp: null };
  const { done } = today(save, now), before = new Set(TASKS.filter(({ count, goal }) => (done[count] ?? 0) >= goal).map(({ id }) => id));
  for (const [key, n] of Object.entries(counts)) {
    if (!(n > 0)) continue;
    done[key] = TASKS.some((task) => task.count === key && task.most) ? Math.max(done[key] ?? 0, n) : (done[key] ?? 0) + n;
  }
  const tasks = TASKS.filter(({ id, count, goal }) => !before.has(id) && (done[count] ?? 0) >= goal).map(({ id }) => id);
  return { tasks, xp: tasks.length ? addXp(save, tasks.length * TASK_XP) : null };
}

export function openChest(save, data, now, index, random) {
  const chest = dailyState(save, data, now).chests[index];
  if (!chest || !chest.ready) return { ok: false, reason: chest && chest.taken ? 'taken' : 'points' };
  save.daily.chests[index] = true;
  return { ok: true, got: giveReward(save, data, now, random, CHESTS[index]) };
}

/** Is there something to take on the daily sheet? */
export const dailyWaiting = (save, data, now) => dailyOpen(save, data) && (giftState(save, now).ready || dailyState(save, data, now).chests.some(({ ready }) => ready));
