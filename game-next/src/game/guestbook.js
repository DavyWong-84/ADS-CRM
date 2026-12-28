// What the player has had to do with the big guests (boss.js): who was content already, how often they came today, and
// the ingredient cards they leave. These cards come from nowhere else. Also counted here: the sweeps of every other level.
//   save.kit.guests { 'hawker-5': 87 }     how content he was at best, in percent; missing: never won
//   save.daily.runs { 'hawker-5': 2 }      today: big levels won or swept, other levels swept
import { today } from './daily.js';
import { A_DAY, GEMS, dropsOf, cardsFor } from './boss.js';
import { materialInfo, shardGift, keepGift } from './collection.js';
import { legendPowers } from './staff.js';

export const wonOver = (save, levelId) => (save.kit.guests[levelId] ?? 0) > 0;
const runs = (save, now, levelId) => today(save, now).runs[levelId] ?? 0;
const count = (save, now, levelId, times) => { today(save, now).runs[levelId] = runs(save, now, levelId) + times; };

/** How often the level can still be swept today. */
export const sweepsLeft = (save, now, level) => Math.max(0, (level.boss ? A_DAY.boss : A_DAY.sweeps) - runs(save, now, level.id));

/** The big guest of a level: { won, best: 0..1, today, left }; left: how often he still comes today; until he was won over once: as often as it takes. */
export function guestState(save, now, level) {
  const won = wonOver(save, level.id);
  return { won, best: (save.kit.guests[level.id] ?? 0) / 100, today: Math.min(A_DAY.boss, runs(save, now, level.id)), most: A_DAY.boss, left: won ? sweepsLeft(save, now, level) : Infinity };
}

/** `n` cards of the one of his ingredients that is furthest behind; skill shards when all of them are at the top. More with 土豪老板 in the house. */
function leave(save, data, random, level, n) {
  const { cards: more, double } = legendPowers(save), cards = Math.max(n + more, n * double);
  const behind = dropsOf(level, data).map((id) => ({ id, ...materialInfo(save, id) })).filter(({ need }) => need !== null).sort((a, b) => a.grade - b.grade || a.cards - b.cards)[0];
  const gift = behind ? { kind: 'card', ingredient: behind.id, count: cards } : shardGift(save, data, random, cards);
  keepGift(save, gift);
  return gift;
}

/** 钻石 for winning him over now: the first time ever a lot, then a few, from the first GEMS.guests of them a day. */
export function gemsFor(save, now, level) {
  if (!wonOver(save, level.id)) return GEMS.first[level.boss.big ? 1 : 0];
  return runs(save, now, level.id) || Object.keys(today(save, now).runs).filter((id) => save.kit.guests[id]).length >= GEMS.guests ? 0 : GEMS.day;
}

/** Books a finished level with a big guest. null: he had none; otherwise { who, won, left, taken, first, gift, gems } with gift null when he walked out. */
export function guestDone(save, data, now, random, level, result) {
  if (!level.boss || !result.boss) return null;
  const { who, big, won, left, taken } = result.boss, first = won && !wonOver(save, level.id), gems = won ? gemsFor(save, now, level) : 0;
  save.gems += gems;
  if (won) {
    save.kit.guests[level.id] = Math.max(save.kit.guests[level.id] ?? 0, 1, Math.round(left * 100));
    count(save, now, level.id, 1);
  }
  return { who, big, won, left, taken, first, gift: won ? leave(save, data, random, level, cardsFor(left, first)) : null, gems };
}

/** Books `times` sweeps of a level against its day; a big guest leaves what he left at best. Returns the gifts. */
export function sweptLevel(save, data, now, random, level, times) {
  const gems = level.boss ? gemsFor(save, now, level) : 0;
  save.gems += gems;
  count(save, now, level.id, times);
  return level.boss ? [...Array.from({ length: times }, () => leave(save, data, random, level, cardsFor(save.kit.guests[level.id] / 100))), ...(gems ? [{ kind: 'gems', count: gems }] : [])] : [];
}
