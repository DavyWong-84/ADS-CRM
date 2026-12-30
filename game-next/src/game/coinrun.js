// 金币挑战 (日常): a short run at the shop door against 土豪老板, for coins. It is played with what the 头家 has for 外卖守店 (guard.js:
// the same dishes, people and rules) but has stages of its own, takes no 外卖券 and gives nothing but coins. So many wins a day;
// a run that was lost costs nothing. The last stage that was won can also be swept.
//   save.coin { won: 23 }                 the last stage that was won
//   save.daily.runs { coin: 2 }           wins and sweeps of today
import { GUARD, stageAt } from './guard-data.js';
import { setUp, leadNow, laneUp } from './guard.js';
import { leadIn, toughAt } from './lane-data.js';
import { heroLevel } from './hero.js';
import { today } from './daily.js';

/** day: wins a day; after: opens when that stage of 外卖 is won; rounds, levels: how long it is; first: so much more for the first win of a stage; behind: it never lies further behind the 外卖 of the player than that. */
export const COINRUN = { name: '金币挑战', day: 3, after: 5, rounds: 6, levels: 9, first: 3, behind: 5, soft: 0.72, softer: 0.72 };
/** What a win of stage n brings. */
export const coinsAt = (n) => Math.round((1000 + 14 * n * n) / 100) * 100;
/** The boss who comes when all rounds are on the ground. face: he is drawn with the picture of the big guest of that name. */
export const COIN_BOSS = { name: '土豪老板', skill: '大手笔', does: '叫来 10 张单' };
export const bossAt = (n) => ({ stage: n, size: 2, id: 'dato', name: COIN_BOSS.name, skill: COIN_BOSS.skill, does: COIN_BOSS.does, act: { call: 10 }, hit: 0.07, body: 'king', hex: '#E8A21C', face: 'dato', at: COINRUN.rounds });

export const coinOpen = (save) => save.settings.unlockAll === true || save.guard.stage >= COINRUN.after;
/** Whoever has gone on with 外卖 begins near where he stands. */
const wonNow = (save) => Math.max(save.coin.won, Math.min(GUARD.stages, save.guard.stage) - COINRUN.behind, 0);
/** { open, stage: the one to play, won, left: wins today, first: what it pays the first time, coins: afterwards, sweep: what a sweep pays, might: 建议战斗力, all: every stage is won } */
export function coinState(save, now) {
  const won = wonNow(save), all = won >= GUARD.stages, stage = Math.min(GUARD.stages, won + 1);
  return { open: coinOpen(save), stage, won, all, left: Math.max(0, COINRUN.day - (today(save, now).runs.coin ?? 0)), first: coinsAt(stage) * (all ? 1 : COINRUN.first), coins: coinsAt(stage), sweep: won ? coinsAt(won) : 0, might: stageAt(stage).might };
}
/** Everything createGuard (guard-run.js) wants to know. */
export function coinSetUp(save, data, n, seed, now) {
  return { ...setUp(save, data, n, seed, now), lead: leadNow(save), rounds: COINRUN.rounds, levels: COINRUN.levels, bosses: [bossAt(n)], tough: stageAt(n).tough * COINRUN.soft, purse: false };
}
/** The same for 外卖守店 2.0 (createLane, lane-run.js). */
export function coinLane(save, data, n, seed, now) {
  return { ...laneUp(save, data, n, seed, now), lead: leadIn(heroLevel(save).level), waves: COINRUN.rounds, bosses: [bossAt(n)], tough: toughAt(n) * COINRUN.softer, coin: true };
}
/** Books a run that is over: { won, stage, coins, first, left } */
export function applyCoin(save, result, now) {
  const { stage, won } = result, { left, won: before } = coinState(save, now), first = won && stage > before, coins = won && left > 0 ? coinsAt(stage) * (first ? COINRUN.first : 1) : 0;
  if (coins) { save.coins += coins; const { runs } = today(save, now); runs.coin = (runs.coin ?? 0) + 1; save.coin.won = Math.max(before, stage); }
  return { won, stage, coins, first, left: coinState(save, now).left };
}
export function sweepCoin(save, now) {
  const { open, won, left, sweep } = coinState(save, now);
  if (!open || !won) return { ok: false, reason: 'closed' };
  if (!left) return { ok: false, reason: 'limit' };
  const { runs } = today(save, now);
  runs.coin = (runs.coin ?? 0) + 1;
  save.coins += sweep;
  return { ok: true, stage: won, coins: sweep, gifts: [{ kind: 'coins', amount: sweep }] };
}
