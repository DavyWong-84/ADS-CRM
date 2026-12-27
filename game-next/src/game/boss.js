// The big guests (大客人): in the middle and at the end of every round of a venue (balance.js bossLevels) one of them
// comes when the ordinary customers have been served. He sits in the middle and has one bar, how content he is: it runs
// down while he waits, every dish fills it, 「刚刚好」 more, a burnt one empties it. Everything on the table: he pays and leaves
// ingredient cards. The bar empty: he walks out, and what he ordered last is taken off what the level has earned.
// Pure rules, like the rest of game/. The guest at the table: sim.js. His pictures: assets/boss/<id>.webp (ui/bosspic.js).
import { bossLevels } from './balance.js';

/** What all of them have in common. Shares of the bar are shares of a full one. */
export const BOSS = {
  guests: 0.7,                   // so many of the ordinary customers still come in his level
  start: 0.8,                   // how content he sits down
  plain: 0.06, perfect: 0.1,     // what a dish gives
  burnt: 0.1,                   // what a burnt one takes, his own or not
  faster: 0.86,                  // every further round of a big one is that much shorter
  tip: 1.5,                      // his tips, compared with an ordinary customer's
  drops: [[0.8, 3], [0.5, 2], [0, 1]],      // ingredient cards by how content he was at the end; the first time all of them
};
/** How often a level can be taken in one day: a big guest, his own fights and sweeps together; any other one, sweeps only. */
export const A_DAY = { boss: 3, sweeps: 10 };
/** 钻石 he leaves: the first time ever, in the middle of a round and at the end of it; after that so many once a day, from the first few of them. */
export const GEMS = { first: [150, 300], day: 5, guests: 3 };

// line: what he is like, said on the level's card and when he comes. rules: what is different with him.
//   double: so many of his cards hold two dishes    tip, perfect, plain: instead of BOSS'
//   fresh: nothing that stood on the shelf          wishes: a request with every dish       steps: card 1 first, then 2, then 3
//   loss: times his order when he leaves            same: the same dish on every card       changes: in every round he changes his mind once, about a dish nobody has begun, after so many seconds
//   together: once the first dish of a round is served the bar runs so much faster until the last one
export const BOSSES = {
  piang: { name: '大胃王', line: '吃完一份再叫一份', rules: {} },
  jojo: { name: '美食博主', line: '「刚刚好」加倍开心', rules: { perfect: 0.16, plain: 0.03 } },
  chess: { name: '棋王', line: '照 1、2、3 上菜', rules: { steps: true } },
  landlady: { name: '包租婆', line: '跑了扣双倍', rules: { loss: 2 } },
  foreman: { name: '包工头', line: '三份同一道菜', rules: { same: true } },
  master: { name: '镬气大师', line: '只吃刚起镬的菜', rules: { fresh: true } },
  rosie: { name: 'Auntie Rosie', line: '没下锅的会改单', rules: { changes: 4 } },
  critic: { name: '美食家', line: '不「刚刚好」就扣分', rules: { perfect: 0.1, plain: -0.05 } },
  kopi: { name: 'Kopi King', line: '每道都有要求', rules: { wishes: true } },
  captain: { name: 'Captain', line: '上了第一道，其他要快', rules: { together: 2.2 } },
  sambal: { name: 'Sambal Queen', line: '等得很急', rules: {} },
  dato: { name: "Dato' Huat", line: '小费最多，点得也最多', rules: { double: 1, tip: 3 } },
};

/**
 * Who comes to which venue, in the order of its big levels: how many seconds a full bar of his lasts, how many cards he puts
 * on the table at once and how often. It begins with one card at a time and grows slowly: nine dishes in a level only at the end
 * of the first venue. The seconds are measured (tools/simtest.cjs --boss tune): ordinary and slow hands together keep him about
 * as content as AIM says, turn by turn. The first two big ones wait longer still: even very slow hands get a chance.
 */
export const CAST = {
  hawker: { piang: [92, 1, 3], jojo: [60, 2, 2], chess: [63, 3, 1], landlady: [78, 2, 3], foreman: [47, 3, 1], master: [58, 3, 3] },
  kopitiam: { rosie: [31, 3, 1], jojo: [29, 2, 3], chess: [26, 3, 1], landlady: [34, 3, 2], critic: [34, 3, 1], kopi: [37, 3, 3] },
  daichow: { foreman: [24, 3, 1], captain: [50, 3, 2], piang: [34, 2, 3], jojo: [25, 3, 3], critic: [23, 3, 1], sambal: [32, 3, 3] },
  restaurant: { rosie: [21, 3, 1], landlady: [32, 3, 3], master: [18, 3, 1], captain: [62, 3, 3], critic: [15, 3, 1], dato: [31, 3, 3] },
};
export const AIM = {
  hawker: [0.88, 0.9, 0.84, 0.88, 0.8, 0.81], kopitiam: [0.76, 0.72, 0.72, 0.68, 0.68, 0.64],
  daichow: [0.66, 0.62, 0.62, 0.58, 0.58, 0.54], restaurant: [0.58, 0.54, 0.54, 0.5, 0.5, 0.46],
};

/** Puts them into the levels of a venue: level.boss = { who, big, seconds }. Fewer ordinary customers come before him. */
export function seatBosses(stageId, levels) {
  const cast = Object.entries(CAST[stageId]);
  bossLevels(stageId).forEach(([number, big], turn) => {
    const level = levels[number - 1], [who, [seconds, cards, rounds]] = cast[turn];
    level.boss = { who, big, seconds, cards, rounds };
    level.customers = Math.round(level.customers * BOSS.guests);
  });
}

/* -------------------------------------------------------- what he leaves */

const LEAST = 2;       // ingredients every one of them has to give
const shared = new WeakMap();
/** { levelId: [ingredient] } for the big levels of a venue: all its ingredients, each with a guest who comes once it is known. */
function shares(stageId, data) {
  if (!shared.has(data)) shared.set(data, {});
  const cache = shared.get(data);
  if (cache[stageId]) return cache[stageId];
  const { levels } = data.STAGES[stageId], since = new Map();
  levels.forEach(({ recipes }, i) => { for (const recipe of recipes) for (const id of data.RECIPES[recipe].steps) if (!since.has(id)) since.set(id, i); });
  const seats = levels.map((level, i) => ({ level, i, ids: [] })).filter(({ level }) => level.boss);
  // what is known last is dealt first: it has the fewest guests to go to
  for (const [id, from] of [...since].sort((a, b) => b[1] - a[1])) seats.filter(({ i }) => i >= from).sort((a, b) => a.ids.length - b.ids.length || a.i - b.i)[0]?.ids.push(id);
  const times = (id) => seats.filter(({ ids }) => ids.includes(id)).length;
  for (const seat of seats) while (seat.ids.length < LEAST) seat.ids.push([...since].filter(([id, from]) => from <= seat.i && !seat.ids.includes(id)).sort((a, b) => times(a[0]) - times(b[0]))[0][0]);
  return (cache[stageId] = Object.fromEntries(seats.map(({ level, ids }) => [level.id, ids])));
}
/** The ingredients whose cards the big guest of a level leaves. */
export const dropsOf = (level, data) => shares(level.id.split('-')[0], data)[level.id] ?? [];
/** The big levels that give cards of an ingredient, along the road. */
export const sourcesOf = (ingredient, data) => data.STAGE_ORDER.flatMap((stageId) => data.STAGES[stageId].levels.filter((level) => level.boss && dropsOf(level, data).includes(ingredient)));

/** How many cards for how content he was; the first time as many as he ever gives. */
export const cardsFor = (left, first = false) => (first ? BOSS.drops[0][1] : BOSS.drops.find(([from]) => left >= from)[1]);
