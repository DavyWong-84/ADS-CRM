// The levels of a venue after its tenth, all made from that one. Every one has a theme (who comes, how they
// order) and its own dishes; how hard it is follows from its place (balance.js laterLevel). Its name and what
// happens in it: story.js. The stars are measured by the robot players and written into the venue's tables.
import { laterLevel, CHAPTER, SECRET, TOOLS, toolSteps } from './balance.js';

// What a theme changes: shares of the numbers laterLevel gives, and who comes.
export const THEMES = {
  calm: { name: '街坊日', tip: '今天人不多，客人也有耐心。', customers: 0.9, patience: 1.08, types: ['uncle', 'auntie', 'grandma', 'student'] },
  school: { name: '学生潮', tip: '学生和小朋友多，一来就是一群。', arrive: 0.9, types: ['student', 'kid', 'student', 'auntie', 'kid'] },
  rush: { name: '赶时间', tip: '骑手和上班族多，等得短：先做他们的。', customers: 1.05, arrive: 0.95, types: ['rider', 'office', 'rider', 'office', 'uncle'] },
  wishes: { name: '要求多', tip: '几乎每张单都有要求，看清楚才下料。', mods: 1.5, arrive: 1.05, types: ['auntie', 'office', 'tourist', 'uncle', 'student'] },
  family: { name: '一家大小', tip: '一家人一起来，单子差不多同时到，不过都肯等。', arrive: 0.92, patience: 1.12, types: ['grandma', 'kid', 'auntie', 'uncle'] },
  tour: { name: '游客团', tip: '游客小费给得多，但是要做得刚刚好。', customers: 0.95, types: ['tourist', 'tourist', 'grandma', 'office', 'kid'] },
  crowd: { name: '人潮', tip: '一个接一个来，手不要停。', customers: 1.15, arrive: 0.85 },
  feast: { name: '大日子', tip: '这一轮的最后一关：什么人都来，什么都点。', customers: 1.1, arrive: 0.9, mods: 1.1 },
};

const share = (value) => Math.round(value * 100) / 100, tenth = (value) => Math.round(value * 10) / 10;

/**
 * @param {string} stageId
 * @param {object[]} first  the ten levels before them
 * @param {[string, string[], number[]][]} rows  theme, dishes (balance.js DISHES_AT_ONCE), stars
 */
export function laterLevels(stageId, first, rows) {
  const last = first[CHAPTER - 1], base = { ...last, ...last.later };      // `later`: where it is gentler than the way after it
  const mods = [...new Set(first.flatMap((level) => level.mods))];
  return rows.map(([theme, recipes, stars], i) => {
    const step = laterLevel(stageId, CHAPTER + i), { tip, types = base.types, ...times } = THEMES[theme];
    return {
      id: `${stageId}-${CHAPTER + 1 + i}`, theme, recipes, mods: mods.filter((mod) => recipes.includes(mod.split('.')[0])), types, stars,
      customers: Math.round(base.customers * step.customers * (times.customers ?? 1)),
      arrive: base.arrive.map((gap) => tenth(gap * step.arrive * (times.arrive ?? 1))),
      maxWaiting: base.maxWaiting,
      patience: Math.round(base.patience * step.patience * (times.patience ?? 1)),
      twoItems: base.twoItems,
      modChance: share(Math.min(0.8, base.modChance * step.mods * (times.mods ?? 1))),
      intro: { tip },
    };
  });
}

const tidy = (coins) => { const step = coins < 100 ? 5 : coins < 1000 ? 10 : 50; return Math.max(10, Math.round(coins / step) * step); };

/**
 * The tools of a venue with all their steps: [{ id, name, desc, levels: [{ cost, from?, effect }] }], 祖传秘方 the last of them.
 * from: the level a step is on sale from. Of a tool there is given
 *   grows: { cookMul: 0.72 }    what all its steps come to together, multiplied up
 *   each: { feverTime: 0.5 }    or what every step adds; steps: how many, when they are not as many as balance.js TOOLS says
 *   levels                      or every step by hand, with `at`: the share of the way (0 to 1) it is on sale from
 */
export function venueTools(stageId, levels, tools) {
  const last = Math.round(levels.length * TOOLS.end) - 1, pace = TOOLS.pace[stageId] ?? levels[CHAPTER - 1].stars[2];
  const costAt = (index) => tidy(TOOLS.cost * pace * (0.2 + (1.6 * index) / levels.length));
  const step = (index, cost, effect, more) => ({ cost, ...(index > 0 && { from: levels[index].id }), effect, ...more });
  const made = tools.map(({ grows, each, steps, levels: own, ...tool }, i) => {
    if (own) return { ...tool, levels: own.map(({ at = 0, cost, effect, ...more }) => { const index = Math.round(at * levels.length); return step(index, cost ?? costAt(index), effect, more); }) };
    const n = steps ?? toolSteps(stageId), room = last - tools.length + 1;
    const effect = each ?? Object.fromEntries(Object.entries(grows).map(([key, all]) => [key, all ** (1 / n)]));
    // the tools come one level after the other, and so do their steps
    return { ...tool, levels: Array.from({ length: n }, (_, k) => { const index = i + Math.round(room * (k / (n - 1)) ** TOOLS.bend); return step(index, costAt(index), effect); }) };
  });
  return [...made, houseSecret(stageId, levels, last)];
}

/** 祖传秘方 of a venue (balance.js SECRET), on sale once its tenth level is passed. */
function houseSecret(stageId, levels, last) {
  const first = SECRET.first[stageId] ?? levels[CHAPTER - 1].stars[2] * SECRET.cost;
  return {
    id: 'secret', name: '祖传秘方', desc: '全部菜都更好吃，也卖得更贵',
    levels: Array.from({ length: SECRET.steps }, (_, i) => ({ cost: Math.round((first * (1 + SECRET.more * i)) / 10) * 10, from: levels[CHAPTER + Math.round(((last - CHAPTER) * i) / (SECRET.steps - 1))].id, effect: { priceMul: SECRET.share } })),
  };
}
