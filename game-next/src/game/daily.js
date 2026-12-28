// Stamina, the gift of the day, the daily tasks and their chests. Tables first, then pure
// functions on the Save object; `now` is always handed in (milliseconds, see clock()).
//
//   save.stamina { have: 42, at: 1766700000000 }      `have` as it was at the time `at`
//   save.daily   { day: '2026-12-26', done: { play: 2 }, chests: [true], gift: true, snacks: 1, swaps: 3, runs: {} }   runs: guestbook.js
//   save.gifts   how many gifts of the day were taken so far (the week starts over after seven)
//   save.week    { id: '2026-12-21', points: 340, chests: [true], done: { win: 12 }, spend: 10000 }      id: the Monday of the week; spend: what the task about coins asks for in it
import { heroEffects, addXp, gearLevel, heroLevel } from './hero.js';
import { FESTS_SHOWN, LOGIN_SHOWN, RICH_SHOWN, MORE_SHOWN, DISH_SHOWN } from '../upcoming.js';
import { openSkills, skillInfo, keepGift, endlessOpen, bagCost, openBags, bagOpen } from './collection.js';
import { BAG, SKILL_ORDER, SHARD_DRAW, LOOK_SLOTS } from './powers.js';
import { cameTo } from './save.js';
import { shopsOpen } from './business.js';
import { cardExtras } from './cards.js';
import { legendPowers } from './staff.js';

/* ---------------------------------------------------------------- stamina */

export const STAMINA = {
  max: 118, level: 5, seconds: 60,     // with the ten 精力 everybody begins with: 120, enough for 24 levels
  most: 999,                           // gifts may fill it past its limit, it only does not come back by itself then
  snack: { gives: 60, gems: 10, perDay: 3 },     // the one way to buy it: for 钻石, only so many a day
};

/** The time the game goes by. 试玩版 can turn it forward (save.skip). */
export const clock = (save, now = Date.now()) => now + (save.skip ?? 0);

/** { have, max, next, seconds }: next = seconds until one more (null when full), seconds = how long one takes. */
export function staminaState(save, data, now) {
  const { stamina: more, rest } = heroEffects(save, data);
  const max = STAMINA.max + Math.floor(more), seconds = STAMINA.seconds * (1 - rest) / (1 + legendPowers(save).refill);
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

/** @returns how much of it went in: there is a most that can be had */
export const addStamina = (save, data, now, count) => { const state = staminaState(save, data, now); setStamina(save, state, state.have + count, now); return staminaState(save, data, now).have - state.have; };

/** Pays for a level. */
export function spendStamina(save, data, now, count = STAMINA.level) {
  const state = staminaState(save, data, now);
  if (state.have < count) return { ok: false, reason: 'stamina', missing: count - state.have };
  setStamina(save, state, state.have - count, now);
  return { ok: true };
}

// Stamina is bought with 钻石 and nothing else. 「吃点心」 on the stamina panel and the 体力便当 of the diamond
// shelf (gems.js) are this one purchase: the same price, the same amount, one count for the day.
export const snacksADay = (save, now) => STAMINA.snack.perDay + cardExtras(save, now).snacks;       // more with a 月卡 (cards.js)
export const snacksLeft = (save, now) => Math.max(0, snacksADay(save, now) - today(save, now).snacks);
export function buySnack(save, data, now) {
  const { gives, gems } = STAMINA.snack;
  if (snacksLeft(save, now) <= 0) return { ok: false, reason: 'limit' };
  const have = staminaState(save, data, now);
  if (have.have >= have.max) return { ok: false, reason: 'full' };
  if (save.gems < gems) return { ok: false, reason: 'gems', missing: gems - save.gems };
  save.gems -= gems;
  save.daily.snacks++;
  addStamina(save, data, now, gives);
  return { ok: true, gems, stamina: gives };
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
  if (day > save.daily.day) save.daily = { day, done: {}, chests: [], gift: false, snacks: 0, swaps: 0, runs: {} };
  return save.daily;
}

/* --------------------------------------------------------------- the gift */

// 福袋券 come from the events (fests.js); before there are any, from these gifts. In their place: pieces of the wok or the clothes, whichever lies behind.
const bagsOr = (n) => (FESTS_SHOWN ? { gear: 1 + 2 * n } : { bag: n });
/** 体力 is never given in small numbers. */
const rich = (much, before) => (RICH_SHOWN ? much : before);
// Seven days in a row, then from the start. A day that was missed is not lost: the next gift waits.
export const GIFTS = [
  { stamina: rich(60, 30) },
  { stamina: rich(60, 30), coins: 1 },           // coins: in lucky bags, so that they keep their worth
  { stamina: rich(60, 30), shards: 2 },
  { stamina: rich(80, 40), coins: 2 },
  { stamina: rich(80, 40), shards: 3 },
  { stamina: rich(80, 40), coins: 3 },
  { stamina: rich(100, 60), ...bagsOr(1), gems: 100 },
];

/** { day: 0..6, ready }: the gift that comes next, and whether it can be taken today. */
export const giftState = (save, now) => ({ day: save.gifts % GIFTS.length, ready: !loginRuns(save) && !today(save, now).gift });
/** 登录送礼 (login.js) comes first, for fourteen days; then this one. */
export const LOGIN_DAYS = 14;
export const loginRuns = (save) => LOGIN_SHOWN && save.login.taken < LOGIN_DAYS;

export function takeGift(save, data, now, random) {
  const { day, ready } = giftState(save, now);
  if (!ready) return { ok: false, reason: 'taken' };
  save.daily.gift = true;
  save.gifts++;
  const got = giveReward(save, data, now, random, GIFTS[day]);
  note(save, data, now, { gift: 1 });
  return { ok: true, day, got };
}

/** What a reward would be right now, without giving it: { stamina, coins, shards, bag, gems }. `coins` of a table are counted in bags. */
// 燕窝 is for the staff: there is none before a venue trades
export const rewardOf = (save, data, { stamina = 0, coins = 0, shards = 0, bag = 0, gems = 0, nest = 0, draws = 0, gear = 0 }) => ({ stamina, coins: coins * bagCost(save, 1, data), shards, draws, bag, gems, gear, nest: shopsOpen(save, data).length ? nest : 0 });

/**
 * Gives a reward of a table and says what it was, as gifts (ui/lifeparts.js giftParts). Besides what rewardOf
 * names: skill [id, count] (shards of that skill), pieces [slot, count].
 */
export function giveReward(save, data, now, random, reward) {
  const { stamina, coins, shards, bag, gems, nest, draws, gear } = rewardOf(save, data, reward), got = [];
  const keep = (gift) => { keepGift(save, gift); got.push(gift); };
  if (stamina) got.push({ kind: 'stamina', count: addStamina(save, data, now, stamina) });
  if (coins) keep({ kind: 'coins', amount: coins });
  if (gems) { save.gems += gems; got.push({ kind: 'gems', count: gems }); }
  if (shards) {
    const open = openSkills(save, data), growing = open.filter((id) => skillInfo(save, id).need !== null), from = growing.length ? growing : open.length ? open : [SKILL_ORDER[0]];
    keep({ kind: 'shards', skill: from[Math.min(from.length - 1, Math.floor(random() * from.length))], count: shards });
  }
  if (draws) keep({ kind: 'stock', id: SHARD_DRAW.ticket, count: draws });
  if (nest) keep({ kind: 'stock', id: 'nest', count: nest });
  if (reward.skill) keep({ kind: 'shards', skill: reward.skill[0], count: reward.skill[1] });
  if (reward.pieces) keep({ kind: 'pieces', slot: reward.pieces[0], count: reward.pieces[1] });
  if (gear) { const slots = Object.keys(LOOK_SLOTS), least = Math.min(...slots.map((slot) => gearLevel(save, slot))); keep({ kind: 'pieces', slot: slots.find((slot) => gearLevel(save, slot) === least), count: gear }); }
  if (bag) keep({ kind: 'stock', id: BAG.ticket, count: bag });
  return got;
}

/* -------------------------------------------------------------- the tasks */

export const TASK_POINTS = 10;
export const TASK_XP = 100;                         // experience for a task done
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
// 钻石 are given a hundred at a time or more, wherever it is; a hundred of them every day, for six of the twelve tasks.
export const CHESTS = [
  { at: 30, stamina: rich(60, 20) },
  { at: 60, shards: 2, gems: 100 },
  { at: 80, stamina: rich(60, 30) },
  { at: 100, draws: 1 },
];
// The week: the points of its days add up. A day of a hundred points opens the last chest on the sixth day. Five hundred 钻石 a week.
export const WEEK_CHESTS = [
  { at: 100, stamina: rich(100, 30), gems: 100 },
  { at: 200, shards: 4, gems: 100 },
  { at: 300, ...bagsOr(2), gems: 100 },
  { at: 450, shards: 6, gems: 100 },
  { at: 600, ...bagsOr(5), gems: 100, nest: 15 },
];

/**
 * What takes a week, each worth the points of a daily task: with them half an hour a day comes to the last chest as well. What needs a thing
 * the player has not got yet is left out. `from`: open from this level on.
 */
export const WEEK_TASKS = !MORE_SHOWN ? [] : [
  { id: 'win', goal: 40, text: '打赢 40 关', from: 'hawker-1' },
  { id: 'star3', goal: 15, text: '拿 15 次三颗星', from: 'hawker-1' },
  { id: 'guest', goal: 5, text: '招待 5 位大客人', from: 'hawker-5' },
  { id: 'guard', goal: 7, text: '外卖打赢 7 次', from: 'hawker-11' },
  { id: 'hire', goal: 20, text: '用 20 张招聘券', from: 'hawker-21' },
  { id: 'draw', goal: 20, text: '抽 20 次技能碎片', from: 'hawker-7' },
  ...(DISH_SHOWN ? [{ id: 'dish', goal: 5, text: '菜升级 5 次', from: 'hawker-7' }] : []),
  { id: 'spend', goal: null, text: '花金币', from: 'hawker-1' },
];
export const WEEK_XP = 200;
/** Coins of a week for the last of them, by how far he is when it begins. */
const spendGoal = (save) => { const { level } = heroLevel(save); return level < 10 ? 2000 : level < 20 ? 10000 : 50000; };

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
  // 登录送礼 is the free gift of the day while it runs; he may have taken it before there were any tasks
  for (const [key, n] of Object.entries(LOGIN_SHOWN && save.login.day === dayOf(now) && !done.gift ? { gift: 1, ...counts } : counts)) {
    if (!(n > 0)) continue;
    done[key] = TASKS.some((task) => task.count === key && task.most) ? Math.max(done[key] ?? 0, n) : (done[key] ?? 0) + n;
  }
  const tasks = TASKS.filter(({ id, count, goal }) => !before.has(id) && (done[count] ?? 0) >= goal).map(({ id }) => id);
  if (tasks.length) week(save, now).points += tasks.length * TASK_POINTS;
  const more = noteWeek(save, data, now, counts);
  return { tasks: [...tasks, ...more], xp: tasks.length + more.length ? addXp(save, tasks.length * TASK_XP + more.length * WEEK_XP) : null };
}

export function openChest(save, data, now, index, random) {
  const chest = dailyState(save, data, now).chests[index];
  if (!chest || !chest.ready) return { ok: false, reason: chest && chest.taken ? 'taken' : 'points' };
  save.daily.chests[index] = true;
  return { ok: true, got: giveReward(save, data, now, random, CHESTS[index]) };
}

/* --------------------------------------------------------------- the week */

/** The Monday of the player's week, as a day. */
export function weekOf(now) {
  const d = new Date(now);
  return dayOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime());
}
/** save.week of this week; a new week begins empty. A clock that was set back does not begin one. */
export function week(save, now) {
  const id = weekOf(now);
  if (id > save.week.id) save.week = { id, points: 0, chests: [], ...(MORE_SHOWN && { done: {}, spend: spendGoal(save) }) };
  if (MORE_SHOWN && !save.week.done) Object.assign(save.week, { done: {}, spend: spendGoal(save) });          // a week that began before there were tasks in it
  return save.week;
}
/** The tasks of the week: [{ id, text, have, goal, done }] */
export function weekTasks(save, data, now) {
  const { done = {}, spend } = week(save, now);
  return WEEK_TASKS.filter(({ from }) => cameTo(save, from, data)).map(({ id, text, goal }) => { const need = goal ?? spend, have = Math.min(need, done[id] ?? 0); return { id, text, have, goal: need, done: have >= need }; });
}
function noteWeek(save, data, now, counts) {
  if (!WEEK_TASKS.length) return [];
  const before = new Set(weekTasks(save, data, now).filter(({ done }) => done).map(({ id }) => id)), own = week(save, now);
  for (const { id } of WEEK_TASKS) if (counts[id] > 0) own.done[id] = (own.done[id] ?? 0) + counts[id];
  const now_ = weekTasks(save, data, now).filter(({ id, done }) => done && !before.has(id)).map(({ id }) => 'week:' + id);
  own.points += now_.length * TASK_POINTS;
  return now_;
}
/** { points, top, chests: [{ at, ready, taken, reward }] } */
export function weekState(save, data, now) {
  const { points, chests } = week(save, now);
  return { points, top: WEEK_CHESTS.at(-1).at, chests: WEEK_CHESTS.map((chest, i) => ({ at: chest.at, reward: rewardOf(save, data, chest), taken: chests[i] === true, ready: points >= chest.at && chests[i] !== true })) };
}
export function openWeekChest(save, data, now, index, random) {
  const chest = weekState(save, data, now).chests[index];
  if (!chest || !chest.ready) return { ok: false, reason: chest && chest.taken ? 'taken' : 'points' };
  save.week.chests[index] = true;
  return { ok: true, got: giveReward(save, data, now, random, WEEK_CHESTS[index]) };
}

/** Is there something to take on the daily sheet? */
export const dailyWaiting = (save, data, now) => dailyOpen(save, data) && (giftState(save, now).ready || dailyState(save, data, now).chests.some(({ ready }) => ready) || weekState(save, data, now).chests.some(({ ready }) => ready));
