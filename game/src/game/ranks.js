// 排名 of an event (fests.js): who has most points when it ends. Players who began in the same week stand on one board (their events
// run at the same time, and nobody has a year more than the others). Eight prizes, for the first hundred: 钻石, 食材卡 for a
// dish of one's choice, coins (more every month, the same for everybody on the board), and something of the kind of the event.
// Every number is in this file. Pure functions; where the board comes from is not decided here: see `board` in rankboard.js.
import { FEST, FESTS, PICKS } from './fests.js';

/** least: points one must have to stand on the board: a whole first round; month: coins of one share in the first month, times the month. */
export const RANK = { least: 300, room: 200, share: 5000, months: 12 };
// up to that place; gems; cards; coins: shares; hire: what 招聘节 gives besides; rare: 技能卷轴 or 金锤子 of the other two
export const PRIZES = [
  { to: 1, gems: 1000, cards: 500, coins: 10, hire: { pickS: 1 }, rare: 10 },
  { to: 2, gems: 800, cards: 400, coins: 8, hire: { lotS: 1 }, rare: 8 },
  { to: 3, gems: 600, cards: 350, coins: 6, hire: { lotS: 1 }, rare: 6 },
  { to: 5, gems: 500, cards: 300, coins: 5, hire: { pickA: 2 }, rare: 5 },
  { to: 10, gems: 400, cards: 250, coins: 4, hire: { pickA: 1 }, rare: 4 },
  { to: 20, gems: 300, cards: 200, coins: 3, hire: { hireTop: 15 }, rare: 3 },
  { to: 50, gems: 200, cards: 150, coins: 2, hire: { hireTop: 10 }, rare: 2 },
  { to: 100, gems: 100, cards: 100, coins: 1, hire: { hireTop: 5 }, rare: 1 },
];
const RARE = { skill: 'scroll', build: 'hammer' };
/** The place (from 1) the prize begins with. */
export const fromOf = (i) => (i ? PRIZES[i - 1].to + 1 : 1);
/** Which prize a place gets: 0 … 7, or -1. */
export const prizeAt = (place) => (place >= 1 ? PRIZES.findIndex(({ to }) => place <= to) : -1);
/** What prize i of the event at place `at` in FESTS is, in the how manieth event n: { gems, cards, money, and pickS | lotS | pickA | hireTop | scroll | hammer }. */
export function prizeOf(at, i, n = 0) {
  const { gems, cards, coins, hire, rare } = PRIZES[i], { id } = FESTS[at], month = Math.min(RANK.months, 1 + Math.floor((FEST.first - 1 + n * FEST.days) / 30));
  return { gems, cards, money: coins * RANK.share * month, ...(id === 'hire' ? hire : { [RARE[id]]: rare }) };
}
/** The board as it is shown: `others`: [{ name, who, points, at: when he had them }]; me: the same of the player. Equal points: who had them first.
 *  { rows: [{ place, name, who, points, mine }], mine: his row or null (too few points), next: { place, points still missing } to the next better prize | null } */
export function standing(others, me) {
  const all = [...others.filter(({ points }) => points >= RANK.least), ...(me.points >= RANK.least ? [{ ...me, mine: true }] : [])].sort((a, b) => b.points - a.points || (a.at ?? 0) - (b.at ?? 0)).slice(0, RANK.room);
  const rows = all.map((one, i) => ({ ...one, place: i + 1, mine: !!one.mine })), mine = rows.find((row) => row.mine) ?? null;
  if (!mine) return { rows, mine: null, next: { place: null, points: Math.max(1, RANK.least - me.points) } };
  const now = prizeAt(mine.place), better = now === 0 ? null : PRIZES[(now < 0 ? PRIZES.length : now) - 1].to;
  return { rows, mine, next: better === null ? null : { place: better, points: rows[better - 1].points - mine.points + 1 } };
}
/** The letter with the prize for a place in the how manieth event n, for the 邮箱 (mail.js); null: no prize for it. */
export function rankLetter(n, place, day) {
  const i = prizeAt(place), at = n % FESTS.length;
  if (i < 0) return null;
  const { gems, cards, money, pickS = 0, lotS = 0, pickA = 0, ...stock } = prizeOf(at, i, n);
  return { id: 'rank', day, stamina: 0, coins: money, fest: at, place, gifts: [
    { kind: 'gems', count: gems }, { kind: 'cards', count: cards }, ...Object.entries(stock).map(([id, count]) => ({ kind: 'stock', id, count })),
    pickS && { kind: 'pick', grade: PICKS.S, count: pickS }, lotS && { kind: 'lot', grade: PICKS.S, count: lotS }, pickA && { kind: 'pick', grade: PICKS.A, count: pickA }].filter(Boolean) };
}
