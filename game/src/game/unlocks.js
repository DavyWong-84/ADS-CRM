// What opens brings a present of its own kind, once. This table follows the tables that say when
// things open (powers.js, daily.js, the order of the venues); nothing here opens anything.
//   save.seen['gift:<id>']  the present was given
import { SKILLS, SKILL_ORDER, SKILL_TURN, LOOKS } from './powers.js';
import { keepGift } from './collection.js';
import { gearLevel } from './hero.js';
import { festAt } from './fests.js';
import { FESTS_SHOWN } from '../upcoming.js';
import { DAILY_FROM, giveReward } from './daily.js';
import { cameTo } from './save.js';
import { addStock, draft, hireOpen } from './staff.js';
import { DELIVERY } from './delivery.js';
import { COURT } from './foodcourt.js';

const FIRST_GEAR = [{ after: 'hawker-7', slot: 'wok' }, { after: 'hawker-12', slot: 'outfit' }], INSTEAD = 10;      // for passing that level; pieces for whoever has some gear already
const SKILL_SHARDS = 4;          // enough for its first level up

/** Three stars in each level of a venue. */
export const allStars = (save, stage) => stage.levels.every(({ id }) => save.stars[id] === 3);

/** [{ id, reward }] of everything that can be open; `when(save, data, now)` says whether it is. */
export function presents(data) {
  const reached = (from) => (save) => cameTo(save, from, data);
  const venues = data.STAGE_ORDER.filter((id) => data.STAGES[id]);
  return [
    ...SKILL_ORDER.map((id) => ({ id: 'skill:' + id, when: reached(SKILLS[id].from), reward: { skill: [id, SKILL_SHARDS] } })),
    { id: 'daily', when: reached(DAILY_FROM), reward: { stamina: 30, gems: 100 } },
    // a new venue: 钻石, and with the second one the first building materials (staff.js MATERIALS)
    ...venues.slice(1).map((id, i) => ({ id: 'venue:' + id, when: reached(data.STAGES[id].levels[0].id), reward: { gems: 100, ...(i === 0 ? { stock: [['brick', 3], ['wood', 3]] } : {}) } })),
    // the first wok and the first clothes of their own kind: from here on pieces count (hero.js raiseGear)
    ...FIRST_GEAR.map(({ after, slot }) => ({ id: 'gear:' + slot, when: (save) => (save.stars[after] ?? 0) > 0 || save.settings.unlockAll === true, reward: { first: slot } })),
    // the first 技能卷轴, one for each skill, when one of them comes near to its first turn; the first 金锤子 with the shop whose 装修 has come that far
    { id: 'scroll', when: (save) => SKILL_ORDER.some((id) => (save.kit.skillLv[id] ?? 1) >= SKILL_TURN - 5), reward: { stock: [['scroll', SKILL_ORDER.length]] } },
    { id: 'hammer', when: (save) => Object.values(save.shops).some(({ fit }) => fit?.lv >= 4), reward: { stock: [['hammer', 2]] } },
    // the first of the events: enough tickets to come through its first round
    ...(FESTS_SHOWN ? [{ id: 'fest', when: (save, _, now) => festAt(save, now)?.begun === true, reward: { stock: [['hire', 6], ['hireTop', 2]] } }] : []),
    // 外卖: the first people for it, they come by themselves; the tickets for more with the page where they are used
    { id: 'delivery', when: (save) => (save.stars[DELIVERY.after] ?? 0) > 0, reward: { people: 5 } },
    { id: 'hire', when: hireOpen, reward: { stock: [['hire', 5]] } },
    { id: 'court', when: reached(COURT.from), reward: { stock: [['shardTicket', 3]] } },
    // a venue that begins to trade (its first 学徒 comes with it, business.js openShops)
    // every star of a venue: the only 小丑卡 it has to give
    ...venues.map((id) => ({ id: 'stars:' + id, when: (save) => allStars(save, data.STAGES[id]), reward: { stock: [['jokerA', 1]] } })),
    ...venues.map((id) => ({ id: 'shop:' + id, when: (save) => !!save.shops[id], reward: { gems: 100 } })),
  ];
}

/** Gives what is due. @returns {object[]} the gifts, in the order of the table (ui/lifeparts.js giftParts) */
export function takePresents(save, data, now, random) {
  const got = [];
  for (const { id, when, reward } of presents(data)) {
    if (save.seen['gift:' + id] || !when(save, data, now)) continue;
    save.seen['gift:' + id] = true;
    got.push(...giveReward(save, data, now, random, reward));
    if (reward.first) { const gift = gearLevel(save, reward.first) ? { kind: 'pieces', slot: reward.first, count: INSTEAD } : { kind: 'look', look: Object.keys(LOOKS).find((look) => LOOKS[look].slot === reward.first && LOOKS[look].rarity === 1) }; keepGift(save, gift); got.push(gift); }
    if (reward.people) { got.push(...draft(save, random, reward.people).map(({ grade, face }) => ({ kind: 'staff', grade, face, count: 1 }))); }
    for (const [stock, count] of reward.stock ?? []) { addStock(save, stock, count); got.push({ kind: 'stock', id: stock, count }); }
  }
  return got;
}
