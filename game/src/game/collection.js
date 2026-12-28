// What the player owns besides coins and upgrades (save.kit) and everything done with it between
// levels: skill levels, lucky bags, better ingredients, looks. Pure functions on the Save
// object, like save.js; the tables are in powers.js. `random` is a function returning 0..1.
//
//   kit.skillLv { freeze: 2 }   kit.shards { freeze: 4 }   kit.cards { prawn: 2 }
//   kit.grades  { prawn: 1 }    kit.gear   { wok: 12 }     kit.pieces { wok: 7 }   level and pieces per slot (hero.js)
//   kit.wear    { wok: 'gold' } the look the player chose
//   kit.hearts  { fook: 2 }     how well each regular knows the 头家
//   kit.bestMoney, kit.bestServed { hawker: 312 }   the records of 不打烊, per venue
//
// A Gift (from a bag or a red packet) is one of
//   { kind: 'shards', skill, count }   { kind: 'card', ingredient, count }
//   { kind: 'coins', amount, size }    coins of the game (bags only); size = its row in BAG.coinSizes
//   { kind: 'look', look }   { kind: 'pieces', slot, count, whole? }   whole = the look owned already that they stand for
//   { kind: 'use', skill }   { kind: 'money', amount }   (red packets only, used up in the level)
import { SKILLS, SKILL_ORDER, SKILL_TOP, SKILL_TURN, SCROLLS, SHARDS_FOR_LEVEL, FREE_USES, ONCE_MORE, BRING, NERVE, TEMPERS, TEMPERS_AT, GREET, REGULARS, ENDLESS, PACKET, CRAFT_FROM, GRADES, LOOKS, LOOK_SLOTS, GEAR_PIECES, GEAR_FOUND, WHOLE_PIECES, BAG, SHARD_DRAW, MAX_EXTRA_USES } from './powers.js';
import { isUnlocked, cameTo, computeLoadout } from './save.js';
import { stageOpen, decorSlots, chestSlots, chestState } from './growth.js';
import { CHAPTER, roundEnds, roundOf, roundStart, dishesAtOnce, skillCoins } from './balance.js';
import { addStock, stockOf, dealOf, legendPowers, recruit, STAFF_NAMES, PERKS, MATE } from './staff.js';
import { lacking } from './fitout.js';
import { ownsLook, wornLook, gearLevel, incomeShare } from './hero.js';
import { cardExtras } from './cards.js';
import { AMA, amaIn } from './grandma.js';
import { dishLevel, dishInfo, priceShare, helpOf, wantedCard, DISH } from './dishup.js';
import { DISH_SHOWN } from '../upcoming.js';

const allLevelIds = (data) => data.STAGE_ORDER.flatMap((id) => data.STAGES[id].levels.map((level) => level.id));

// 不打烊 is played by the rules of the level it is made from.
const rulesId = (level) => level.like ?? level.id;

/** Has the level `levelId` reached the point where something that starts at `from` exists? */
export function reached(levelId, from, data) {
  const ids = allLevelIds(data);
  return ids.indexOf(levelId) >= ids.indexOf(from);
}

/** Is this open to the player between levels (its first level can be played)? */
const isOpen = cameTo;
export const bagOpen = (save, data) => isOpen(save, BAG.from, data);
export const regularsOpen = (save, data) => isOpen(save, REGULARS.from, data);
export const craftOpen = (save, data) => isOpen(save, CRAFT_FROM, data);
export const openSkills = (save, data) => SKILL_ORDER.filter((id) => isOpen(save, SKILLS[id].from, data));

/** The tempers of a level: { id, told: is it known what it pays, news: does the card of this very level say it }. */
export function levelTempers(levelId) {
  const [venue, n] = levelId.split('-');
  return (TEMPERS_AT[venue] ?? []).map((id) => {
    const { news } = TEMPERS[id], first = Object.keys(TEMPERS_AT).find((one) => TEMPERS_AT[one].includes(id)) === venue;
    return { id, told: !!news && (!first || Number(n) >= news), news: first && Number(n) === news };
  });
}

/** What is new in this level: { skill, temper, bag, craft, greet, regulars } (ids / true, or absent). */
export function newIn(levelId) {
  const out = {};
  for (const id of SKILL_ORDER) if (SKILLS[id].from === levelId) out.skill = id;
  for (const { id, news } of levelTempers(levelId)) if (news) out.temper = id;
  if (BAG.from === levelId) out.bag = true;
  if (CRAFT_FROM === levelId) out.craft = true;
  if (GREET.from === levelId) out.greet = true;
  if (REGULARS.from === levelId) out.regulars = true;
  return out;
}

export const levelSkills = (levelId, data) => SKILL_ORDER.filter((id) => reached(levelId, SKILLS[id].from, data));

/** How many skills come along into a level. */
export const bringLimit = (save, now) => BRING + cardExtras(save, now).skills;
/**
 * The skills that come along: the ones chosen last (save.kit.bring, the newest at the end), filled up in the
 * usual order. In the level that brings a new skill that one does, until the level is passed.
 */
export function broughtSkills(save, level, data, now) {
  const open = levelSkills(rulesId(level), data), fresh = save.stars[level.id] > 0 ? null : newIn(level.id).skill;
  const wanted = [fresh, ...[...save.kit.bring].reverse(), ...open].filter((id) => open.includes(id));
  const taken = [...new Set(wanted)].slice(0, bringLimit(save, now));
  return open.filter((id) => taken.includes(id));
}
/** Chooses a skill, in place of the one chosen longest ago when there is no room; one that comes along stays. */
export function bringSkill(save, id) {
  if (!SKILL_ORDER.includes(id)) return { ok: false };
  save.kit.bring = [...save.kit.bring.filter((one) => one !== id), id];
  return { ok: true };
}

/* ----------------------------------------------------------------- skills */

const freeUses = (level) => FREE_USES.filter((from) => level >= from).length;       // (a passive skill grows by its value alone)

const withMore = (value, plus) => Number((value + plus).toFixed(3));
/** What comes at the next of the levels 20, 40, 60, 80: { at, say } or null. */
export function turnAfter(id, level) {
  const at = (Math.floor(level / SKILL_TURN) + 1) * SKILL_TURN, turn = SKILLS[id].turns.find((one) => one.at === at);
  return at > SKILL_TOP ? null : { at, say: turn ? turn.say() : ONCE_MORE(), scrolls: SCROLLS[at] };
}
/** { level, max, value, next, turns (what 20, 40 … added, for the kitchen), nextTurn, uses, nextUses, shards, need, coins, scrolls, ready }; next and need are null at the top level, coins: what the step costs besides, scrolls: { need, have } when it asks for 技能卷轴, else null. uses = how often it comes along for nothing. */
export function skillInfo(save, id) {
  const { values } = SKILLS[id];
  const level = Math.min(Math.max(save.kit.skillLv[id] ?? 1, 1), values.length);
  const need = level < values.length ? SHARDS_FOR_LEVEL[level - 1] : null;
  const shards = save.kit.shards[id] ?? 0, coins = need === null ? 0 : skillCoins(level), scrolls = SCROLLS[level + 1] && need !== null ? { need: SCROLLS[level + 1], have: stockOf(save, 'scroll') } : null;
  const turns = SKILLS[id].turns.filter(({ at }) => level >= at), plus = (from) => SKILLS[id].turns.reduce((most, { at, plus: more }) => (more && from >= at ? more : most), 0);
  return {
    level, max: values.length, value: withMore(values[level - 1], plus(level)), next: need === null ? null : withMore(values[level], plus(level + 1)),
    turns: Object.assign({}, ...turns.map(({ at, plus: more, say, ...rest }) => rest)), nextTurn: turnAfter(id, level),
    uses: SKILLS[id].passive ? 1 : freeUses(level), nextUses: SKILLS[id].passive ? 1 : freeUses(level + 1), shards, need, coins, scrolls, ready: need !== null && shards >= need && save.coins >= coins && (!scrolls || scrolls.have >= scrolls.need),
  };
}

export function upgradeSkill(save, id) {
  const info = skillInfo(save, id);
  if (!info.ready) return { ok: false, reason: info.need === null ? 'max' : info.shards < info.need ? 'shards' : info.scrolls && info.scrolls.have < info.scrolls.need ? 'scrolls' : 'coins', missing: info.coins - save.coins };
  save.kit.shards[id] = info.shards - info.need;
  save.coins -= info.coins;
  if (info.scrolls) addStock(save, 'scroll', -info.scrolls.need);
  save.kit.skillLv[id] = info.level + 1;
  return { ok: true, level: info.level + 1, price: info.coins };
}

/* ------------------------------------------------------ better ingredients */

/** { grade, max, cards, need, ready }; need is null at the top grade. */
export function materialInfo(save, id) {
  const grade = Math.min(save.kit.grades[id] ?? 0, GRADES.length - 1);
  const need = grade < GRADES.length - 1 ? GRADES[grade + 1].need : null;
  const cards = save.kit.cards[id] ?? 0;
  return { grade, max: GRADES.length - 1, cards, need, ready: need !== null && cards >= need };
}

export function craft(save, id) {
  const info = materialInfo(save, id);
  if (!info.ready) return { ok: false, reason: info.need === null ? 'max' : 'cards' };
  save.kit.cards[id] = info.cards - info.need;
  save.kit.grades[id] = info.grade + 1;
  return { ok: true, grade: info.grade + 1 };
}

/** A save from before the cards came from the big guests, when a grade took 3 and 6 of them: its loose ones are worth as much as before. */
export function keepCards(save) {
  for (const [id, had] of Object.entries(save.kit.cards)) { const { need } = materialInfo(save, id); if (need !== null) save.kit.cards[id] = Math.ceil((had * need) / (save.kit.grades[id] ? 6 : 3)); }
}

// Everything that can go up goes up, as often as it can: [{ id, from, to }] of what did.
const allUp = (ids, now, step) => ids.map((id) => {
  const from = now(id);
  while (step(id).ok);
  return { id, from, to: now(id) };
}).filter(({ from, to }) => to > from);
export const craftAll = (save, data) => (craftOpen(save, data) ? allUp(openIngredients(save, data), (id) => materialInfo(save, id).grade, (id) => craft(save, id)) : []);
/** Of what a big guest can leave, what he leaves this time: { id } or null when nothing of it is of use any more. */
export function wantedOf(save, ids, data) {
  if (DISH_SHOWN) { const id = wantedCard(save, ids, data); return id && { id }; }
  return ids.map((id) => ({ id, ...materialInfo(save, id) })).filter(({ need }) => need !== null).sort((a, b) => a.grade - b.grade || a.cards - b.cards)[0] ?? null;
}
/** The coins that upgradeAll would take now. */
export const upgradeAllCost = (save, data) => { const copy = structuredClone(save); upgradeAll(copy, data); return save.coins - copy.coins; };
export const upgradeAll = (save, data) => allUp(openSkills(save, data), (id) => skillInfo(save, id).level, (id) => upgradeSkill(save, id));

const round10 = (value) => Math.round(value * 10) / 10;

/** RM its level adds to a dish; before 菜升级: the better ingredients (its base ingredients; `grades` defaults to what is owned). */
export function dishBonus(save, recipeId, data, grades = save.kit.grades) {
  const recipe = data.RECIPES[recipeId];
  if (DISH_SHOWN) return round10(recipe.price * priceShare(dishLevel(save, recipeId)));
  const share = [...new Set(recipe.steps)].reduce((sum, id) => sum + GRADES[Math.min(grades[id] ?? 0, GRADES.length - 1)].share, 0);
  return round10(recipe.price * share);
}

/** Dishes that get dearer when this ingredient goes up one grade: [{ recipe, from, to }] in RM. */
export function craftGain(save, ingredient, data) {
  const { grade, need } = materialInfo(save, ingredient);
  if (need === null) return [];
  const better = { ...save.kit.grades, [ingredient]: grade + 1 };
  const shopPrice = (recipe) => {      // with what the venue's own upgrades add
    const stageId = data.STAGE_ORDER.find((id) => data.STAGES[id].recipes.includes(recipe));
    return data.RECIPES[recipe].price + (stageId ? computeLoadout(save, stageId, data).priceAdd[recipe] ?? 0 : 0);
  };
  return Object.keys(data.RECIPES)
    .filter((id) => data.RECIPES[id].steps.includes(ingredient))
    .map((recipe) => ({ recipe, from: round10(shopPrice(recipe) + dishBonus(save, recipe, data)), to: round10(shopPrice(recipe) + dishBonus(save, recipe, data, better)) }));
}

/** Ingredients the big guests can leave cards of: those of the venues that are open. */
export function openIngredients(save, data) {
  const ids = new Set();
  for (const stageId of data.STAGE_ORDER) {
    const stage = data.STAGES[stageId];
    if (!isUnlocked(save, stage.levels[0].id, data)) continue;
    for (const recipe of stage.recipes) for (const id of data.RECIPES[recipe].steps) ids.add(id);
  }
  return [...ids];
}

/* ------------------------------------------------------------------ looks */

export { ownsLook, wornLook as worn };

/** Puts a look on; what the gear gives stays the same (hero.js). */
export function wear(save, id) {
  if (!LOOKS[id] || !ownsLook(save, id)) return { ok: false, reason: 'not-owned' };
  save.kit.wear[LOOKS[id].slot] = id;
  return { ok: true };
}

/* ------------------------------------------------------------------- bags */

const pick = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
const between = ([lo, hi], random) => lo + Math.min(hi - lo, Math.floor(random() * (hi - lo + 1)));

function pickWeighted(weights, random) {
  const entries = Object.entries(weights).filter(([, weight]) => weight > 0);
  let at = random() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [key, weight] of entries) { at -= weight; if (at < 0) return key; }
  return entries[entries.length - 1][0];
}

export const shardGift = (save, data, random, count) => ({ kind: 'shards', skill: pick(neededSkills(save, data), random), count });

// Shards go to skills that can still grow, as long as there is one.
function neededSkills(save, data) {
  const open = openSkills(save, data);
  const growing = open.filter((id) => skillInfo(save, id).need !== null);
  return growing.length ? growing : open.length ? open : [SKILL_ORDER[0]];
}

const roundOpen = (save, data) => {
  const venues = data.STAGE_ORDER.filter((id) => stageOpen(save, id, data)), last = venues.at(-1), rounds = roundEnds(last).length;
  const open = Array.from({ length: rounds }, (_, i) => i).filter((i) => isUnlocked(save, data.STAGES[last].levels[roundStart(last, i)].id, data)).length;
  return (venues.length - 1) * rounds + Math.max(1, open) - 1;
};
/** What everything that is drawn for coins goes by (bags; staff and materials: staff.js): the price of one bag now. */
export const drawPrice = (save, data) => BAG.prices[Math.min(BAG.prices.length - 1, roundOpen(save, data))];
/** The bags sold now: { price, coins }: the coins inside go with the price. */
export function bagSize(save, data) {
  const price = drawPrice(save, data), tens = (share) => Math.max(10, Math.round((price * share) / 10) * 10);
  return { price, coins: BAG.coinSizes.map(({ share: [lo, hi] }) => (lo === hi ? [tens(lo) - 2, tens(lo) - 2] : [tens(lo), tens(hi)])) };     // 388, 778: a lucky number
}
/** The gear that is nearest to its next level: { slot, missing (pieces, 0 = it can rise: `ready`, hero.js gearState) }; null when all of it is at the top or waits for the 头家. */
export const gearNear = (save, ready) => Object.keys(LOOK_SLOTS).filter((slot) => gearLevel(save, slot) < GEAR_PIECES.length).map((slot) => ({ slot, missing: Math.max(0, GEAR_PIECES[gearLevel(save, slot)] - (save.kit.pieces[slot] ?? 0)) })).filter(({ slot, missing }) => missing > 0 || ready(slot)).sort((a, b) => a.missing - b.missing)[0] ?? null;
export const bagCost = (save, count, data) => dealOf(bagSize(save, data).price, count);

// Pieces a slot can still use, after those the player has.
const piecesMissing = (save, slot) => GEAR_PIECES.slice(gearLevel(save, slot)).reduce((sum, n) => sum + n, 0) - (save.kit.pieces[slot] ?? 0);

// One thing out of a bag. What the player has no use for any more he gets all the same: it waits for what comes with an update.
// `coins`: false when there were enough of them among the ten.
function openBag(save, data, random, coins = true) {
  const bag = bagSize(save, data), growing = Object.keys(LOOK_SLOTS).filter((slot) => piecesMissing(save, slot) > 0), drawn = pickWeighted(coins ? BAG.odds : { ...BAG.odds, coins: 0 }, random);
  const kind = drawn === 'look' && !growing.length ? 'pieces' : drawn;
  if (kind === 'coins') {
    const size = Number(pickWeighted(Object.fromEntries(BAG.coinSizes.map(({ weight }, i) => [i, weight])), random));
    return { kind, size, amount: between(bag.coins[size], random) };
  }
  const slot = pick(growing.length ? growing : Object.keys(LOOK_SLOTS), random);
  if (kind === 'pieces') return { kind, slot, count: between(BAG.pieces, random) };
  // a whole one is always 普通; whoever has it gets its pieces
  const look = Object.keys(LOOKS).find((id) => LOOKS[id].slot === slot && LOOKS[id].rarity === 1);
  return gearLevel(save, slot) > 0 ? { kind: 'pieces', slot, count: WHOLE_PIECES, whole: look } : { kind, look };
}

/** The clothes of the hundredth draw for 钻石 (staff.js HIRE.sure): the first ones, to be raised from there; whoever has them gets pieces to raise them. */
const SURE_PIECES = 100;
export function sureLook(save) {
  const look = Object.keys(LOOKS).find((id) => LOOKS[id].slot === 'outfit' && LOOKS[id].rarity === 1);
  return gearLevel(save, 'outfit') === 0 ? { kind: 'look', look } : piecesMissing(save, 'outfit') > 0 ? { kind: 'pieces', slot: 'outfit', count: SURE_PIECES, whole: look } : { kind: 'stock', id: 'nest', count: 10 };
}

/** Books a gift that lasts beyond the level. */
export function keepGift(save, gift) {
  if (gift.kind === 'coins') save.coins += gift.amount;
  if (gift.kind === 'card') save.kit.cards[gift.ingredient] = (save.kit.cards[gift.ingredient] ?? 0) + gift.count;
  if (gift.kind === 'look') { const { slot, from } = LOOKS[gift.look]; if (from) save.kit.fancy[gift.look] = true; else save.kit.gear[slot] = Math.max(1, gearLevel(save, slot)); save.kit.wear[slot] = gift.look; }
  if (gift.kind === 'pieces') save.kit.pieces[gift.slot] = (save.kit.pieces[gift.slot] ?? 0) + gift.count;
  if (gift.kind === 'shards') save.kit.shards[gift.skill] = (save.kit.shards[gift.skill] ?? 0) + gift.count;
  if (gift.kind === 'stock') addStock(save, gift.id, gift.count);
  if (gift.kind === 'gems') save.gems += gift.count;
  if (gift.kind === 'ticket') save.delivery.tickets += gift.count;
}

/** Opens 1 or 10 bags for 福袋券; free = without any (the measuring tools). @returns {{ok: boolean, reason?: string, gifts?: object[]}} */
export function openBags(save, count, data, random, { free = false, lucky = null } = {}) {
  const cost = free ? 0 : count, have = stockOf(save, BAG.ticket);
  if (have < cost) return { ok: false, reason: 'ticket', missing: cost - have };
  if (cost) addStock(save, BAG.ticket, -cost);
  const gifts = [], enough = Math.ceil((count * BAG.mostCoins) / 10);
  for (let i = 0; i < count; i++) {
    // while there are events a bag for a ticket brings 积分, and now and then something rare in the place of the rest (fests.js luckyGift: booked)
    const rare = lucky?.(save, random), gift = rare ?? openBag(save, data, random, count < 5 || gifts.filter(({ kind }) => kind === 'coins').length < enough);
    if (!rare) keepGift(save, gift);
    gifts.push(rare ? { ...rare, rare: true } : gift);
  }
  return { ok: true, gifts };
}

/**
 * The first wok and the first clothes are raised with what is found in the levels, played or swept, until they are at the top of 普通; what comes after is
 * a matter of the bags. The one that lies behind is found first. @returns {object[]} gifts, booked
 */
export function findPieces(save, random, times = 1) {
  const found = {}, rest = (slot) => (gearLevel(save, slot) ? GEAR_PIECES.slice(gearLevel(save, slot), GEAR_FOUND.upTo).reduce((sum, n) => sum + n, 0) - (save.kit.pieces[slot] ?? 0) : 0);
  for (let i = 0; i < times; i++) {
    if (random() >= GEAR_FOUND.chance) continue;
    const slot = Object.keys(LOOK_SLOTS).filter((one) => rest(one) > 0).sort((a, b) => rest(b) - rest(a))[0];
    if (!slot) break;
    keepGift(save, { kind: 'pieces', slot, count: 1 });
    found[slot] = (found[slot] ?? 0) + 1;
  }
  return Object.entries(found).map(([slot, count]) => ({ kind: 'pieces', slot, count }));
}

/* ---------------------------------------------------------- 技能碎片 */

/** The skills that can still grow: { id, missing (shards till the next level, 0 = it can rise now), rest (till the top) }, the nearest first. */
export const skillsGrowing = (save, data) => openSkills(save, data).map((id) => {
  const { level, need, shards } = skillInfo(save, id);
  return { id, missing: need === null ? null : Math.max(0, need - shards), rest: SHARDS_FOR_LEVEL.slice(level - 1).reduce((sum, n) => sum + n, 0) - shards };
}).filter(({ missing, rest }) => missing !== null && rest > 0).sort((a, b) => a.missing - b.missing);
export const shardCost = (count) => (count === 10 ? SHARD_DRAW.ten : count * SHARD_DRAW.gems);
/** Draws shards, 1 or 10 times: for 技能碎片券 when there are enough of them for all, or else for 钻石; when every skill has its last level, coins come instead. */
export function drawShards(save, count, data, random) {
  const ticket = stockOf(save, SHARD_DRAW.ticket) >= count, cost = ticket ? 0 : shardCost(count), gifts = [];
  if (save.gems < cost) return { ok: false, reason: 'gems', missing: cost - save.gems };
  if (ticket) addStock(save, SHARD_DRAW.ticket, -count); else save.gems -= cost;
  for (let i = 0; i < count; i++) {
    const growing = skillsGrowing(save, data).map(({ id }) => id), size = Number(pickWeighted(Object.fromEntries(SHARD_DRAW.sizes.map(({ weight }, n) => [n, weight])), random));
    if (!growing.length) { const coins = { kind: 'coins', amount: drawPrice(save, data) * [1, 2, 5][size], size }; keepGift(save, coins); gifts.push(coins); continue; }
    const gift = { kind: 'shards', skill: pick(growing, random), count: SHARD_DRAW.sizes[size].count, size, ...(SHARD_DRAW.sizes[size].grade !== undefined && { grade: SHARD_DRAW.sizes[size].grade }) };
    keepGift(save, gift);
    gifts.push(gift);
  }
  return { ok: true, gifts };
}

/* ---------------------------------------------------------------- chests */

// What a chest holds follows the road: at each stretch of it what is needed most there. One row for each round of a venue, its
// three parts in the order the stars open them (growth.js chestState). Coins are a share of what three stars ask in the chest's last level;
// of building materials the one comes that the player's shops lack most, of gear the piece that lies behind.
const COINS = { coins: 0.75 };
export const CHESTS = {
  hawker: [[], [COINS, { shards: 3 }, { shards: 4 }], [{ build: { brick: 4 } }, { build: { wood: 3 } }, { shards: 5 }]],
  kopitiam: [[{ pieces: 5 }, COINS, { pieces: 8 }], [{ staff: 0 }, { build: { tile: 3 } }, { staff: 1 }], [{ build: { brick: 5, wood: 3 } }, { build: { brick: 5, wood: 3 } }, { nest: 3 }]],
  daichow: [[{ shards: 5 }, { ticket: 1 }, { shards: 7 }], [{ pieces: 8 }, { pieces: 8 }, { pieces: 12 }], [{ build: { tile: 4, brick: 6, wood: 4 } }, { build: { neon: 1 } }, { staff: 1 }]],
  restaurant: [[COINS, { shards: 7 }, { shards: 9 }], [{ staff: 1 }, { staff: 1 }, { nest: 3 }], [COINS, { build: { neon: 1, tile: 4 } }, { gems: 100 }]],
};
const DECOR_COINS = { coins: 0.25 };            // with every step of a decoration
export const chestParts = (slot, decor = false) => (decor ? [DECOR_COINS, DECOR_COINS, DECOR_COINS] : CHESTS[slot.stageId][roundOf(slot.stageId, slot.at)]);

/** What the next steps of the player's shops still ask for: [{ id, missing }], the most first; [] before there is a shop. */
export const lackingNow = (save, ids) => (Object.keys(save.shops).length ? ids.map((id) => ({ id, missing: lacking(save, id) })).filter(({ missing }) => missing > 0).sort((a, b) => b.missing - a.missing) : []);
function chestGift(save, slot, part, data, random) {
  if (part.coins) return { kind: 'coins', amount: Math.max(10, Math.round((slot.levels.at(-1).stars[2] * part.coins) / 10) * 10) };
  if (part.shards) return shardGift(save, data, random, part.shards);
  if (part.pieces) { const slots = Object.keys(LOOK_SLOTS), least = Math.min(...slots.map((one) => gearLevel(save, one))); return { kind: 'pieces', slot: pick(slots.filter((one) => gearLevel(save, one) === least), random), count: part.pieces }; }
  if (part.build) { const ids = Object.keys(part.build), id = ids.reduce((best, one) => (lacking(save, one) / part.build[one] > lacking(save, best) / part.build[best] ? one : best)); return { kind: 'stock', id, count: part.build[id] }; }
  if (part.nest) return { kind: 'stock', id: 'nest', count: part.nest };
  if (part.staff !== undefined) { const one = recruit(save, { grade: part.staff, perk: pick(Object.keys(PERKS), random), face: Math.min(STAFF_NAMES.length - 1, Math.floor(random() * STAFF_NAMES.length)) }); return one ? { kind: 'staff', grade: one.grade, face: one.face, count: 1, booked: true } : { kind: 'gems', count: 10 }; }     // the house is full
  if (part.ticket) return { kind: 'ticket', count: part.ticket };
  return { kind: 'gems', count: part.gems };
}

/**
 * After a finished level: the parts of its chest that the new stars have opened are booked; a decoration brings coins.
 * @returns {{ slot: object, state: object, gifts: object[] }|null}  null: the level belongs to neither
 */
export function roundChest(save, starsBefore, levelId, data, random) {
  for (const stageId of data.STAGE_ORDER) for (const decor of [true, false]) {
    const slot = data.STAGES[stageId] && (decor ? decorSlots : chestSlots)(data, stageId).find(({ levels }) => levels.some(({ id }) => id === levelId));
    if (!slot) continue;
    const had = chestState({ stars: starsBefore }, slot).got, state = chestState(save, slot);
    const gifts = chestParts(slot, decor).slice(had, state.got).map((part) => { const gift = chestGift(save, slot, part, data, random); keepGift(save, gift); return gift; });
    return { slot, state, gifts };
  }
  return null;
}

/** Is there something to do in 收藏 (a skill or an ingredient that can go up)? For the gear: hero.js gearReady. */
export function canGrow(save, data) {
  return openSkills(save, data).some((id) => skillInfo(save, id).ready)
    || (DISH_SHOWN ? Object.keys(save.kit.dishes ?? {}).some((id) => DISH[id] && dishInfo(save, id, data).ready) : craftOpen(save, data) && openIngredients(save, data).some((id) => materialInfo(save, id).ready));
}

/* --------------------------------------------------------------- regulars */

export const hearts = (save, id) => Math.min(save.kit.hearts[id] ?? 0, REGULARS.maxHearts);

/** A regular was served: one more heart. Returns the new number, or null when it was full. */
export function befriend(save, id) {
  if (hearts(save, id) >= REGULARS.maxHearts) return null;
  save.kit.hearts[id] = hearts(save, id) + 1;
  return save.kit.hearts[id];
}

// The regulars whose favourite is sold in this level: { id, type, seed, hearts, recipe, secret }.
const levelRegulars = (save, level) => Object.entries(REGULARS.people)
  .map(([id, person]) => ({ id, type: person.type, seed: person.seed, hearts: hearts(save, id), secret: hearts(save, id) >= REGULARS.knowsAt, recipe: person.likes.find((dish) => level.recipes.includes(dish)) }))
  .filter((person) => person.recipe);

/* ------------------------------------------------------------------ 不打烊 */

/** The level object of a venue's 不打烊: made from the last level of its first round. As many dishes as in a level of
 * the venue; every day the next ones of its menu take their turn. */
export function endlessLevel(stageId, data, now = 0) {
  const { recipes: menu, levels } = data.STAGES[stageId], last = levels[CHAPTER - 1];
  const today = Math.floor(new Date(now).setHours(12, 0, 0, 0) / 86400000), count = Math.min(menu.length, dishesAtOnce(data.STAGE_ORDER.indexOf(stageId)));
  const recipes = Array.from({ length: count }, (_, i) => menu[(today + i) % menu.length]);
  const mods = [...new Set(levels.flatMap((level) => level.mods))].filter((mod) => recipes.includes(mod.split('.')[0]));
  return {
    ...last, id: `${stageId}-endless`, like: last.id, name: ENDLESS.name, boss: null, intro: null, tutorial: null, tip: null,
    recipes, mods, twoItems: Math.min(last.twoItems, ENDLESS.twoItems),
    modChance: last.modChance * ENDLESS.mods, customers: ENDLESS.customers, stars: [],
    arrive: last.arrive.map((gap) => gap * ENDLESS.arrive), patience: last.patience * ENDLESS.patience,
    endless: ENDLESS,
  };
}

export const endlessOpen = (save, stageId, data) => save.settings.unlockAll === true || (save.stars[data.STAGES[stageId].levels[ENDLESS.openAfter - 1].id] ?? 0) >= 1;

export const endlessRecord = (save, stageId) => ({ money: save.kit.bestMoney[stageId] ?? 0, served: save.kit.bestServed[stageId] ?? 0 });

/** Books a finished 不打烊. Returns { coins, newBest, before } with `before` = the record it had to beat. */
export function applyEndless(save, stageId, result) {
  const before = endlessRecord(save, stageId);
  const money = Math.round(result.money);
  const extra = Math.round(result.money * ENDLESS.coinShare * (incomeShare(save) + legendPowers(save).endless)), coins = Math.round(result.money * ENDLESS.coinShare) + extra;
  save.coins += coins;
  save.kit.bestMoney[stageId] = Math.max(before.money, money);
  save.kit.bestServed[stageId] = Math.max(before.served, result.served);
  return { coins, extra, newBest: money > before.money, before };
}

/* ------------------------------------------------------------- one level */

/** Adds what the dishes have become to a loadout from save.js computeLoadout (changes and returns it): what they sell for, and what those of the kitchen do for the guests. */
export function addKit(loadout, save, stageId, data) {
  for (const recipe of data.STAGES[stageId].recipes) {
    const bonus = dishBonus(save, recipe, data);
    if (bonus > 0) loadout.priceAdd[recipe] = round10((loadout.priceAdd[recipe] ?? 0) + bonus);
  }
  const { wait, tip } = helpOf(save);
  loadout.patienceMul *= 1 + wait;
  loadout.tipMul *= 1 + tip;
  return loadout;
}

/**
 * The `powers` a level is played with (sim.js createSim), or null when none of it has started.
 * @param {Object<string, number>} [bought]  extra uses bought for this level, per skill
 * @param {{packetSure?: boolean, now?: number}} [options]  packetSure: one early red packet is certain (the lesson points at it); now: is there a 月卡
 */
export function levelPowers(save, level, data, bought = {}, { packetSure = false, now = 0 } = {}) {
  const skills = levelSkills(rulesId(level), data);
  const tempers = levelTempers(rulesId(level));
  const packets = reached(rulesId(level), PACKET.from, data);
  const ama = amaIn(save, level, data) ? { earn: AMA.earn } : null;
  if (!skills.length && !tempers.length && !packets && !ama) return null;
  return {
    skills: Object.fromEntries(broughtSkills(save, level, data, now).map((id) => {
      const { level: grown, uses, value, turns } = skillInfo(save, id), { passive } = SKILLS[id];
      return [id, { uses: uses + Math.min(bought[id] ?? 0, MAX_EXTRA_USES), value, turns, ...(passive && { passive: { wait: turns.wait ?? passive.wait, every: passive.every[grown - 1] } }) }];
    })),
    tempers: Object.fromEntries(tempers.map(({ id, told }) => { const { news, quickTipMul, ...rule } = TEMPERS[id]; return [id, told ? { ...rule, quickTipMul } : rule]; })),
    nerve: tempers.length ? NERVE : 0,
    ama,
    mate: level.id.startsWith(MATE.stage + '-') && !level.endless && reached(level.id, MATE.from, data) ? { portions: MATE.portions, wait: MATE.wait, every: MATE.every } : null,
    greet: reached(rulesId(level), GREET.from, data) ? GREET.patience : 0,
    regulars: reached(rulesId(level), REGULARS.from, data) ? { perLevel: REGULARS.perLevel, among: level.endless?.regularsAmong, tellAt: REGULARS.tellAt, packetTimes: REGULARS.packetTimes, people: levelRegulars(save, level) } : null,
    packet: packets ? {
      ...PACKET,
      ...(level.endless && { perLevel: level.endless.packets }),
      firstSure: packetSure || level.id === PACKET.from,     // the level that explains packets always has one early
      shardSkills: skills.filter((id) => skillInfo(save, id).need !== null),
    } : null,
  };
}

/* ------------------------------------------------- saves from before all this */

const CATCH_UP_SHARDS = 1;      // per level: a little more than an ordinary player has found by then

/**
 * For a save from before there were skills and bags: the shards its player would have found in the
 * levels played so far, evenly over the skills of each level, so that the later levels are as hard
 * as for everybody else. save.seen.newsDue asks for the sheet that says what is new (ui/news.js).
 * Once per save; true when the save was changed.
 */
export function catchUp(save, data) {
  if (save.seen.plus) return false;
  save.seen.plus = true;
  const played = allLevelIds(data).filter((id) => save.stars[id] > 0 && levelSkills(id, data).length);
  if (!played.length || Object.keys(save.kit.skillLv).length || Object.keys(save.kit.shards).length) return true;
  let turn = 0;
  for (const id of played) {
    const skills = levelSkills(id, data);
    for (let i = 0; i < CATCH_UP_SHARDS; i++) keepGift(save, { kind: 'shards', skill: skills[turn++ % skills.length], count: 1 });
  }
  save.seen.newsDue = true;
  return true;
}
