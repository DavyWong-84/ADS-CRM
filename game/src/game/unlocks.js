// What opens brings a present of its own kind, once. This table follows the tables that say when
// things open (powers.js, daily.js, the order of the venues); nothing here opens anything.
//   save.seen['gift:<id>']  the present was given
import { SKILLS, SKILL_ORDER, CRAFT_FROM } from './powers.js';
import { DAILY_FROM, giveReward } from './daily.js';
import { cameTo } from './save.js';
import { addStock } from './staff.js';

const SKILL_SHARDS = 4;          // enough for its first level up

/** Three stars in each level of a venue. */
export const allStars = (save, stage) => stage.levels.every(({ id }) => save.stars[id] === 3);

/** [{ id, reward }] of everything that can be open; `when(save, data)` says whether it is. */
export function presents(data) {
  const reached = (from) => (save) => cameTo(save, from, data);
  const venues = data.STAGE_ORDER.filter((id) => data.STAGES[id]);
  return [
    ...SKILL_ORDER.map((id) => ({ id: 'skill:' + id, when: reached(SKILLS[id].from), reward: { skill: [id, SKILL_SHARDS] } })),
    { id: 'daily', when: reached(DAILY_FROM), reward: { stamina: 30, gems: 10 } },
    { id: 'craft', when: reached(CRAFT_FROM), reward: { cards: 3 } },
    // a new venue: 钻石, and with the second one the first building materials (staff.js MATERIALS)
    ...venues.slice(1).map((id, i) => ({ id: 'venue:' + id, when: reached(data.STAGES[id].levels[0].id), reward: { gems: 20, ...(i === 0 ? { stock: [['brick', 3], ['wood', 3]] } : {}) } })),
    // a venue that begins to trade (its first 学徒 comes with it, business.js openShops)
    // every star of a venue: the only 小丑卡 it has to give
    ...venues.map((id) => ({ id: 'stars:' + id, when: (save) => allStars(save, data.STAGES[id]), reward: { stock: [['jokerA', 1]] } })),
    ...venues.map((id) => ({ id: 'shop:' + id, when: (save) => !!save.shops[id], reward: { gems: 20 } })),
  ];
}

/** Gives what is due. @returns {object[]} the gifts, in the order of the table (ui/lifeparts.js giftParts) */
export function takePresents(save, data, now, random) {
  const got = [];
  for (const { id, when, reward } of presents(data)) {
    if (save.seen['gift:' + id] || !when(save, data)) continue;
    save.seen['gift:' + id] = true;
    got.push(...giveReward(save, data, now, random, reward));
    for (const [stock, count] of reward.stock ?? []) { addStock(save, stock, count); got.push({ kind: 'stock', id: stock, count }); }
  }
  return got;
}
