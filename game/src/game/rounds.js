// The levels of a venue after its tenth, all made from that one. Every one has a theme (who comes, how they
// order) and its own dishes; how hard it is follows from its place (balance.js laterLevel). Its name and what
// happens in it: story.js. The stars are measured by the robot players and written into the venue's tables.
import { laterLevel, CHAPTER, SECRET } from './balance.js';

// What a theme changes: shares of the numbers laterLevel gives, and who comes.
export const THEMES = {
  calm: { name: '街坊日', tip: '今天人不多，客人也有耐心。', customers: 0.9, patience: 1.08, types: ['uncle', 'auntie', 'grandma', 'student'] },
  school: { name: '学生潮', tip: '学生和小朋友多，一来就是一群。', arrive: 0.9, types: ['student', 'kid', 'student', 'auntie', 'kid'] },
  rush: { name: '赶时间', tip: '骑手和上班族多，等得短：先做他们的。', customers: 1.05, arrive: 0.95, types: ['rider', 'office', 'rider', 'office', 'uncle'] },
  wishes: { name: '要求多', tip: '几乎每张单都有要求，看清楚才下料。', mods: 1.5, arrive: 1.05, types: ['auntie', 'office', 'tourist', 'uncle', 'student'] },
  family: { name: '一家大小', tip: '很多客人一次点两样，两样都上齐才收钱。', customers: 0.9, twoItems: 1.4, patience: 1.05, types: ['grandma', 'kid', 'auntie', 'uncle'] },
  tour: { name: '游客团', tip: '游客小费给得多，但是要做得刚刚好。', customers: 0.95, types: ['tourist', 'tourist', 'grandma', 'office', 'kid'] },
  crowd: { name: '人潮', tip: '一个接一个来，手不要停。', customers: 1.15, arrive: 0.85 },
  feast: { name: '大日子', tip: '这一轮的最后一关：什么人都来，什么都点。', customers: 1.1, arrive: 0.9, twoItems: 1.15, mods: 1.1 },
};

const share = (value) => Math.round(value * 100) / 100, tenth = (value) => Math.round(value * 10) / 10;

/**
 * @param {string} stageId
 * @param {object[]} first  the ten levels before them
 * @param {[string, string[], number[]][]} rows  theme, dishes (balance.js DISHES_AT_ONCE), stars
 */
export function laterLevels(stageId, first, rows) {
  const base = first[CHAPTER - 1];
  const mods = [...new Set(first.flatMap((level) => level.mods))];
  return rows.map(([theme, recipes, stars], i) => {
    const step = laterLevel(stageId, CHAPTER + i), { tip, types = base.types, ...times } = THEMES[theme];
    return {
      id: `${stageId}-${CHAPTER + 1 + i}`, theme, recipes, mods: mods.filter((mod) => recipes.includes(mod.split('.')[0])), types, stars,
      customers: Math.round(base.customers * step.customers * (times.customers ?? 1)),
      arrive: base.arrive.map((gap) => tenth(gap * step.arrive * (times.arrive ?? 1))),
      maxWaiting: base.maxWaiting,
      patience: Math.round(base.patience * step.patience * (times.patience ?? 1)),
      twoItems: share(Math.min(0.85, Math.max(0.25, base.twoItems) * step.twoItems * (times.twoItems ?? 1))),
      modChance: share(Math.min(0.8, base.modChance * step.mods * (times.mods ?? 1))),
      intro: { tip },
    };
  });
}

/** 祖传秘方 of a venue (balance.js SECRET), on sale once its tenth level is passed. */
export function houseSecret(stageId, levels) {
  const first = SECRET.first[stageId] ?? levels[CHAPTER - 1].stars[2] * SECRET.cost;
  return {
    id: 'secret', name: '祖传秘方', desc: '全部菜都更好吃，也卖得更贵', from: levels[CHAPTER].id,
    levels: Array.from({ length: SECRET.steps }, (_, i) => ({ cost: Math.round((first * (1 + SECRET.more * i)) / 10) * 10, effect: { priceMul: SECRET.share } })),
  };
}
