// 成就: what a player has done in all his days. Each is there once and gives one prize, taken by a tap on it.
//   save.deeds { win100: true }      taken
// What he has comes out of the save as it is (stars, level, records.js), so that whoever has played before finds it counted.
import { heroLevel } from './hero.js';
import { SS } from './staff.js';
import { giveGifts } from './fests.js';

const best = (map) => Math.max(0, ...Object.values(map ?? {}));
const S = SS - 1;
/** `go`: where 「去做」 leads (ui/tasksheet.js PLACES). */
export const DEEDS = [
  { id: 'win100', text: '打赢 100 关', goal: 100, have: (save) => Object.values(save.stars).filter((stars) => stars > 0).length, gifts: [{ kind: 'gems', count: 200 }], go: 'map' },
  { id: 'level30', text: '头家到 30 级', goal: 30, have: (save) => heroLevel(save).level, gifts: [{ kind: 'gems', count: 200 }], go: 'hero' },
  { id: 'star300', text: '拿 300 颗星', goal: 300, have: (save) => Object.values(save.stars).reduce((sum, stars) => sum + stars, 0), gifts: [{ kind: 'gems', count: 150 }], go: 'map' },
  { id: 'guard30', text: '外卖打到第 30 关', goal: 30, have: (save) => save.guard.stage, gifts: [{ kind: 'stock', id: 'hireTop', count: 3 }], go: 'delivery' },
  { id: 'guest60', text: '招待 60 次大客人', goal: 60, have: (save) => Math.max(save.ever.counts.guest ?? 0, Object.keys(save.kit.guests).length), gifts: [{ kind: 'gems', count: 150 }], go: 'guests' },
  { id: 'serve10k', text: '招呼 10,000 位客人', goal: 10000, have: (save) => save.ever.counts.serve ?? 0, gifts: [{ kind: 'gems', count: 200 }], go: 'map' },
  { id: 'combo40', text: '一关里连击 40 次', goal: 40, have: (save) => save.ever.counts.combo ?? 0, gifts: [{ kind: 'gems', count: 100 }], go: 'map' },
  { id: 'dish3', text: '3 道菜升到 10 级', goal: 3, have: (save) => Object.values(save.kit.dishes).filter((level) => level >= 10).length, gifts: [{ kind: 'gems', count: 150 }], go: 'kitchen' },
  { id: 'skill60', text: '技能升到 60 级', goal: 60, have: (save) => best(save.kit.skillLv), gifts: [{ kind: 'stock', id: 'scroll', count: 2 }], go: 'hero' },
  { id: 'staff12', text: '员工招到 12 位 S 级', goal: 12, have: (save) => Math.max(save.staff.met.filter((grade) => grade >= S).length, save.staff.list.filter(({ grade }) => grade >= S).length), gifts: [{ kind: 'stock', id: 'jokerA', count: 1 }], go: 'draw' },
];

/** [{ id, text, goal, have, done, taken, ready, gifts, go }]: what can be taken first, then what is nearest to it, at the foot what is behind him. */
export function deedsState(save) {
  const all = DEEDS.map(({ id, text, goal, have: count, gifts, go }) => {
    const have = Math.min(goal, count(save)), done = have >= goal, taken = save.deeds[id] === true;
    return { id, text, goal, have, done, taken, ready: done && !taken, gifts, go };
  });
  const rank = (one) => (one.ready ? 2 : one.taken ? -1 : one.have / one.goal);
  return all.sort((a, b) => rank(b) - rank(a));
}
export const deedsWaiting = (save) => deedsState(save).some(({ ready }) => ready);

export function takeDeed(save, id) {
  const one = deedsState(save).find((deed) => deed.id === id);
  if (!one) return { ok: false, reason: 'what' };
  if (!one.ready) return { ok: false, reason: one.taken ? 'taken' : 'goal' };
  save.deeds[id] = true;
  return { ok: true, gifts: giveGifts(save, one.gifts) };
}
