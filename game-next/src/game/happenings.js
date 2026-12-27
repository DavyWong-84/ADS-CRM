// What comes by while the shop is open (突发小事): in some levels, once, for a few seconds. Always something good; from the
// third venue on one or two of them ask for a little more in return. A level whose story speaks of one always has it,
// in the others it is luck. Never in a level that teaches, with a big guest or without an end.
// Pure rules, like the rest of game/. In the level: sim.js (state.happening). What is seen: ui/happening.js, stage/flatstage.js.
import { reached } from './collection.js';

const SECONDS = 18, MOMENT = 5;        // how long one lasts; how long one is seen that does everything at once

// name, line: what is called out. tag: what the clock beside the counter says; none = it is over at once. What it does while it lasts:
//   patience: how fast the customers' patience runs       tip, price, heat: times tips, prices, 镬气      perfect: times the price of a 「刚刚好」 dish
//   calm: share of the patience everybody gets back, at once       guests: so many more customers, at once, of `type`
// hard: what is different from the third venue on. likes: the kinds of level (rounds.js THEMES) it fits: three times as likely there
export const HAPPENINGS = {
  rain: { name: '下雨了', line: '客人躲雨，肯等多一倍', tag: '耐心 ×2', seconds: SECONDS, patience: 0.5, likes: ['calm', 'family'] },
  match: { name: '球赛直播', line: '看得高兴，小费双倍', tag: '小费 ×2', seconds: SECONDS, tip: 2, likes: ['crowd', 'school'] },
  bus: { name: '旅行团到', line: '多来两位游客', seconds: MOMENT, guests: 2, type: 'tourist', likes: ['tour'] },
  payday: { name: '出粮日', line: '每道菜多赚三成', tag: '菜价 +30%', seconds: SECONDS, price: 1.3, likes: ['crowd', 'rush'] },
  live: { name: '网红开直播', line: '「刚刚好」多赚五成', tag: '刚刚好 +50%', seconds: SECONDS, perfect: 1.5, likes: ['tour', 'school'] },
  lion: { name: '舞狮来了', line: '镬气涨得快三倍', tag: '镬气 ×3', seconds: SECONDS, heat: 3, likes: ['feast', 'crowd'] },
  durian: { name: '榴莲车到', line: '一闻到香，客人都开心', seconds: MOMENT, calm: 0.4, likes: ['family', 'calm'] },
  dark: { name: '停电了', line: '点着灯照炒，小费三倍', tag: '小费 ×3', seconds: 15, tip: 3, likes: ['wishes', 'rush'], hard: { line: '客人比较急，小费三倍', patience: 1.35 } },
};
export const HARD_FROM = 'daichow-1';

/** The levels whose story (story.js) speaks of one: there it comes for sure. The first is the first there is at all. */
export const TOLD = {
  'hawker-9': 'match', 'hawker-16': 'bus', 'hawker-17': 'live', 'hawker-19': 'rain', 'hawker-24': 'payday', 'hawker-27': 'match', 'hawker-32': 'dark', 'hawker-36': 'live', 'hawker-37': 'rain', 'hawker-39': 'lion',
  'kopitiam-18': 'rain', 'kopitiam-26': 'bus', 'kopitiam-43': 'payday', 'kopitiam-46': 'rain', 'kopitiam-53': 'live', 'kopitiam-66': 'dark',
  'daichow-10': 'rain', 'daichow-19': 'match', 'daichow-21': 'rain', 'daichow-32': 'match', 'daichow-51': 'rain', 'daichow-66': 'bus', 'daichow-81': 'rain',
  'restaurant-11': 'lion', 'restaurant-21': 'rain', 'restaurant-25': 'bus', 'restaurant-40': 'rain', 'restaurant-83': 'lion',
};
export const HAPPENS = { from: 'hawker-9', chance: 0.35, at: 0.4 };       // at: so much of the level's customers have come

/** What one does in a level: the entry of the table with what is different there. */
export function happeningIn(id, level, data) {
  const { hard, ...rule } = HAPPENINGS[id];
  return { id, at: HAPPENS.at, ...rule, ...(hard && reached(level.id, HARD_FROM, data) ? hard : null) };
}

/** What will come by in this run of a level (createSim's powers.happening), or null. Not twice the same one after the other by luck. */
export function whatHappens(save, level, data, random) {
  if (level.boss || level.endless || level.tutorial || !reached(level.id, HAPPENS.from, data)) return null;
  if (save.seen.happensAlways) {        // 试玩版: one in every level, all of them by turns
    const ids = Object.keys(HAPPENINGS);
    return happeningIn(ids[(ids.indexOf(save.seen.happened) + 1) % ids.length], level, data);
  }
  if (TOLD[level.id]) return happeningIn(TOLD[level.id], level, data);
  if (random() >= HAPPENS.chance) return null;
  const pool = Object.entries(HAPPENINGS).filter(([id]) => id !== save.seen.happened).map(([id, { likes }]) => [id, likes.includes(level.theme) ? 3 : 1]);
  let roll = random() * pool.reduce((sum, [, weight]) => sum + weight, 0);
  const [id] = pool.find(([, weight]) => (roll -= weight) < 0) ?? pool.at(-1);
  return happeningIn(id, level, data);
}
