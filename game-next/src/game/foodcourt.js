// 美食中心: the dishes of all venues sold over one counter. Learned dishes that go together (three, four from the third
// venue on, as in its levels) are on the board (a new hand of them with 刷新, or any one exchanged by the player), the kitchen is built for them, and customers come without end: six of them are one floor. Three who
// walk away close it. Pure functions on the Save object; the kitchen is an ordinary StageDef, so the sim and
// the stage know nothing new.
//   save.court { best: 12,  the highest floor served out        paid: 10,  up to where the rewards were taken
//                menu: [],  what the player put on the board last   day: '' the day today's menu brought its shards }
import { STATION_WIDTH, D } from '../art/dims.js';
import { cameTo, computeLoadout } from './save.js';
import { addKit } from './collection.js';
import { incomeShare } from './hero.js';
import { dayOf, giveReward, rewardOf, today } from './daily.js';
import { addStock } from './staff.js';

export const COURT_ID = 'foodcourt';

export const COURT = {
  name: '美食中心', from: 'kopitiam-5',     // opens when the player comes to 2-5: seven dishes to choose from by then
  dishes: 4, fewer: 3, all: 'daichow-1',    // on the board: as many as in a level of the third venue; before that one as many as in the second
  trays: 12, places: 4,                     // what the counter has room for
  spare: ['wok', 'pot'],                    // the stoves there can be two of
  floor: 6, strikes: 3, floors: 60,         // customers on a floor; who walked away before it closes; nobody gets there
  gapMul: 0.9, gapMin: 0.05, patienceMul: 0.9, patienceMin: 0.1,     // with every floor
  arrive: [4.2, 5.6], patience: 30, twoItems: 0.3, modChance: 0.3,     // the first floor
  types: ['uncle', 'auntie', 'student', 'office', 'grandma', 'tourist'],
  coinShare: 0.35, packets: 30,             // of the takings
  like: 'daichow-10',                       // skills, red packets and tempers as in this level
  every: 5, reward: { gems: 100, draws: 1 }, great: 10, greatReward: { gems: 200, nest: 3 },     // once each, see courtReward
  today: { floor: 3, draws: 1 },            // the menu of the day, once a day
  tickets: { floor: 3, runs: 3, scroll: 0.05 },           // a 技能碎片券 for each run that serves out so many floors, the first so many of a day; now and then a 技能卷轴 with it
};

const built = (data) => data.STAGE_ORDER.map((id) => data.STAGES[id]).filter(Boolean);
export const courtOpen = (save, data) => cameTo(save, COURT.from, data);
/** How many dishes are on the board of this player. */
export const placesOf = (save, data) => (cameTo(save, COURT.all, data) ? COURT.dishes : COURT.fewer);

/* ---------------------------------------------------------------- dishes */

/** The dishes the player has learned: sold in a level that was passed. In the order of the venues. */
export function learnedDishes(save, data) {
  const known = new Set(built(data).flatMap(({ levels }) => levels.filter(({ id }) => save.settings.unlockAll || save.stars[id] > 0).flatMap(({ recipes }) => recipes)));
  return built(data).flatMap(({ recipes }) => recipes).filter((id) => known.has(id));
}

/** The venue a dish comes from. */
export const homeOf = (recipe, data) => data.STAGE_ORDER.find((id) => data.STAGES[id]?.recipes.includes(recipe));

const widthOf = (types) => types.reduce((sum, type) => sum + (STATION_WIDTH[type] ?? D.stationW), 0);

/**
 * The kitchen for these dishes: one stove of each kind they need, and what room is left for a second (wok or pot)
 * where most of them are cooked.
 * @returns {{ stoves: Object<string, number>, trays: string[], full: string|null }}  full: why it cannot be: 'stoves' | 'trays'
 */
export function kitchenFor(recipes, data) {
  const kinds = [...new Set(built(data).flatMap(({ stations }) => stations.map(({ type }) => type)))].filter((type) => recipes.some((id) => data.RECIPES[id].station === type));
  const stoves = Object.fromEntries(kinds.map((type) => [type, 1])), standing = () => kinds.flatMap((type) => Array(stoves[type]).fill(type));
  const trays = [...new Set(recipes.flatMap((id) => data.RECIPES[id].steps))];
  if (kinds.length > COURT.places || widthOf(kinds) > D.counterW + 1e-6) return { stoves, trays, full: 'stoves' };
  if (trays.length > COURT.trays) return { stoves, trays, full: 'trays' };
  const load = (type) => recipes.filter((id) => data.RECIPES[id].station === type).length / stoves[type];
  for (;;) {
    const next = COURT.spare.filter((type) => stoves[type] && load(type) > 1).sort((a, b) => load(b) - load(a))[0];
    if (!next || standing().length >= COURT.places || widthOf([...standing(), next]) > D.counterW + 1e-6) return { stoves, trays, full: null };
    stoves[next]++;
  }
}

/** Can this be sold together, `count` dishes? { ok, reason: 'few' | 'many' | 'stoves' | 'trays', ...kitchenFor } */
export function checkMenu(recipes, data, count = COURT.dishes) {
  const kitchen = kitchenFor(recipes, data);
  const reason = recipes.length > count ? 'many' : kitchen.full ?? (recipes.length < count ? 'few' : null);
  return { ok: !reason, reason, ...kitchen };
}

/** The dishes the player chose last that are still a menu, else the first ones that go together. */
export function menuOf(save, data) {
  const known = learnedDishes(save, data), count = placesOf(save, data), last = [...new Set(save.court.menu)].filter((id) => known.includes(id));
  return checkMenu(last, data, count).ok ? last : pickMenu(known, data, count);
}

/** 刷新: others that go together, from all over; at least two of them were not on the board before. */
export function freshMenu(save, data, random, before = []) {
  const known = learnedDishes(save, data), count = placesOf(save, data);
  let menu = before;
  for (let tries = 0; tries < 12; tries++) {
    const mixed = known.map((id) => [random(), id]).sort(([a], [b]) => a - b).map(([, id]) => id), next = pickMenu(mixed, data, count);
    if (checkMenu(next, data, count).ok) menu = next;
    if (menu.filter((id) => !before.includes(id)).length >= Math.min(2, known.length - before.length)) break;
  }
  return menu;
}

// `count` of `known` that go together, taken from one venue after the other.
function pickMenu(known, data, count) {
  const piles = data.STAGE_ORDER.map((stage) => known.filter((id) => homeOf(id, data) === stage)).filter((pile) => pile.length), menu = [];
  for (let turn = 0; menu.length < count && turn < known.length; turn++) {
    for (const pile of piles) {
      const next = pile[turn];
      if (next && menu.length < count && !kitchenFor([...menu, next], data).full) menu.push(next);
    }
  }
  return menu;
}

/* ------------------------------------------------------- the menu of the day */

function dice(text) {
  let a = 2166136261;
  for (const letter of text) a = Math.imul(a ^ letter.charCodeAt(0), 16777619);
  return () => { a = Math.imul(a ^ (a >>> 15), 2246822507) + 0x6d2b79f5; return ((a ^ (a >>> 13)) >>> 0) / 4294967296; };
}

/** Today's menu: learned dishes from all over, the same the whole day. done: its shards were earned today. */
export function menuOfDay(save, data, now) {
  const day = dayOf(now), roll = dice(day), known = learnedDishes(save, data);
  const mixed = known.map((id) => [roll(), id]).sort(([a], [b]) => a - b).map(([, id]) => id);
  return { menu: pickMenu(mixed, data, placesOf(save, data)), done: save.court.day >= day, floor: COURT.today.floor, draws: COURT.today.draws };
}

/* --------------------------------------------------------------- the kitchen */

/**
 * What main.js needs to start: { stageId, stageDef, level }.
 * @param {{ today?: boolean }} [options]  today: it is the menu of the day
 */
export function courtLevel(recipes, data, { today = false } = {}) {
  const { stoves, trays } = kitchenFor(recipes, data), all = built(data);
  // what customers may ask for besides, as long as there is a tray for it
  const mods = [], counter = [...trays];
  for (const id of recipes) for (const [mod, { add }] of Object.entries(data.RECIPES[id].mods)) {
    if (!add || counter.includes(add) || counter.length < COURT.trays) { mods.push(`${id}.${mod}`); if (add && !counter.includes(add)) counter.push(add); }
  }
  const stageDef = {
    name: COURT.name, sub: '', style: 'court', sign: COURT.name, set: COURT_ID, counterSlots: 3, baseHolds: 1, nameTags: true,
    stations: Object.entries(stoves).map(([type, base]) => ({ ...all.flatMap(({ stations }) => stations).find((one) => one.type === type), base, max: base })),
    trays: counter, trayCols: counter.length > 10 ? 6 : 5, recipes: [...recipes], levels: [],
  };
  const level = {
    id: COURT_ID, like: COURT.like, name: COURT.name, recipes: [...recipes], mods, modChance: COURT.modChance, twoItems: COURT.twoItems,
    customers: COURT.floors * COURT.floor, arrive: [...COURT.arrive], maxWaiting: 3, patience: COURT.patience, types: [...COURT.types], stars: [],
    intro: null, tutorial: null, tip: null, court: true, today,
    endless: { ...COURT, wave: COURT.floor, regularsAmong: 0 },
  };
  return { stageId: COURT_ID, stageDef, level };
}

/**
 * The loadout: each dish costs what it costs in its own venue, everything else (stoves, shelf, tips) is as good
 * as in the best of the player's venues.
 */
export function courtLoadout(save, { stageDef }, data) {
  const venues = data.STAGE_ORDER.filter((id) => data.STAGES[id] && cameTo(save, data.STAGES[id].levels[0].id, data));
  const own = venues.map((id) => ({ id, ...addKit(computeLoadout(save, id, data), save, id, data) }));
  const best = (key, pick = Math.max) => pick(...own.map((loadout) => loadout[key]));
  const priceAdd = {};
  for (const id of stageDef.recipes) {
    const home = own.find((loadout) => loadout.id === homeOf(id, data)) ?? own[0], more = home.priceAdd[id] ?? 0;
    const add = Math.round(((data.RECIPES[id].price + more) * home.priceMul - data.RECIPES[id].price) * 10) / 10;
    if (add) priceAdd[id] = add;
  }
  return {
    slots: Object.fromEntries(stageDef.stations.map(({ type, base }) => [type, base])), holds: best('holds'), cookMul: best('cookMul', Math.min),
    doneWindowMul: best('doneWindowMul'), patienceMul: best('patienceMul'), tipMul: best('tipMul'), priceMul: 1, priceAdd, feverTime: best('feverTime'),
  };
}

/** The trays in the order the player put them there, if it was for the same ones. */
export function courtTrays(save, { stageDef: { trays } }) {
  const own = save.trays[COURT_ID] ?? [];
  return own.length === trays.length && trays.every((id) => own.includes(id)) ? [...own] : [...trays];
}

/* ---------------------------------------------------------------- the bill */

/** The floors served out after so many customers were served or lost. */
export const floorsOf = (result) => Math.floor(result.served / COURT.floor);

const RUNS = 'foodcourt';                   // in save.daily.runs
/** How many runs of today still bring a 技能碎片券. */
export const ticketsLeft = (save, now) => Math.max(0, COURT.tickets.runs - (today(save, now).runs[RUNS] ?? 0));
/** What a floor brings the first time it is reached, or null. */
export const courtReward = (floor) => (floor < 1 || floor % COURT.every ? null : floor % COURT.great ? COURT.reward : COURT.greatReward);

/** The next floor with a reward: { floor, reward } (daily.js rewardOf). */
export function nextReward(save, data) {
  const floor = (Math.floor(save.court.paid / COURT.every) + 1) * COURT.every;
  return { floor, reward: rewardOf(save, data, courtReward(floor)) };
}

/**
 * Books a finished run.
 * @returns {{ coins, extra, floor, before, newBest, got: object[], today: object[] }}  floor: the floors served out; got: the gifts of
 *   the floors reached for the first time; today: those of the menu of the day
 */
export function applyCourt(save, data, now, level, result, random) {
  const { court } = save, floor = floorsOf(result), before = court.best, got = [], bonus = [];
  const share = COURT.coinShare;
  const base = Math.round(result.money * share), extra = Math.round(result.money * share * incomeShare(save));
  save.coins += base + extra;
  court.best = Math.max(before, floor);
  for (let at = court.paid + 1; at <= floor; at++) {
    const reward = courtReward(at);
    if (reward) { got.push(...giveReward(save, data, now, random, reward)); court.paid = at; }
  }
  const day = dayOf(now);
  if (level.today && floor >= COURT.today.floor && day > court.day) {
    court.day = day;
    bonus.push(...giveReward(save, data, now, random, { draws: COURT.today.draws }));
  }
  if (floor >= COURT.tickets.floor && ticketsLeft(save, now) > 0) { const { runs } = today(save, now); runs[RUNS] = (runs[RUNS] ?? 0) + 1; bonus.push(...giveReward(save, data, now, random, { draws: 1 })); if (random() < COURT.tickets.scroll) { addStock(save, 'scroll', 1); bonus.push({ kind: 'stock', id: 'scroll', count: 1 }); } }
  return { coins: base + extra, extra, floor, before, newBest: floor > before, got, today: bonus };
}
