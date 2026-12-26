// The second and third round of a venue: twenty levels made from its tenth. Every one has a theme (who
// comes, how they order), its own dishes and a name; how hard it is follows from its place (balance.js
// laterRound). The stars are measured by the robot players and written into the venue's tables.
import { laterRound, LEVELS_IN_ROUND, SECRET } from './balance.js';

// What a theme changes: shares of the numbers laterRound gives, and who comes.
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
 * @param {object[]} first  the ten levels of the first round
 * @param {[string, string, string[]|null, number[]][]} rows  name, theme, dishes (null: the whole menu), stars
 * @param {string[]} menu   the dishes of the venue
 */
export function laterLevels(stageId, first, rows, menu) {
  const base = first[LEVELS_IN_ROUND - 1];
  const mods = [...new Set(first.flatMap((level) => level.mods))];
  return rows.map(([name, theme, dishes, stars], i) => {
    const step = laterRound(i), { tip, types = base.types, ...times } = THEMES[theme], recipes = dishes ?? menu;
    return {
      id: `${stageId}-${LEVELS_IN_ROUND + 1 + i}`, name, theme, recipes, mods: mods.filter((mod) => recipes.includes(mod.split('.')[0])), types, stars,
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

/** 祖传秘方 of a venue (balance.js SECRET), on sale from its second round on. */
export function houseSecret(stageId, levels) {
  const first = SECRET.first[stageId] ?? levels[LEVELS_IN_ROUND - 1].stars[2] * SECRET.cost;
  return {
    id: 'secret', name: '祖传秘方', desc: '全部菜都更好吃，也卖得更贵', from: levels[LEVELS_IN_ROUND].id,
    levels: Array.from({ length: SECRET.steps }, (_, i) => ({ cost: Math.round((first * (1 + SECRET.more * i)) / 10) * 10, effect: { priceMul: SECRET.share } })),
  };
}

/** Which round a level belongs to, by its index in the venue: 0, 1, 2. */
export const roundOf = (index) => Math.floor(index / LEVELS_IN_ROUND);
