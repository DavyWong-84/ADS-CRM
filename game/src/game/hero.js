// The 头家 as a person: experience, level, the five attributes and what is worn or hangs in the
// shop. Tables first, then pure functions on the Save object (save.hero), like collection.js.
//
//   save.hero { who: 'towkay', xp: 1250, spent: { strength: 6 } }
//
// How it is kept from running away: an attribute is full at ATTR_MAX points, the player's own and
// those of things worn or hung up (at most GEAR_MAX) together, and from HALF_FROM on a point does half as much.
// All points of an attribute are added first and turned into an effect once, never one on the other.
import { LOOKS, LOOK_SLOTS, GEAR_MAX_LEVEL, GEAR_PIECES, GEAR_NEEDS } from './powers.js';
import { ownedDecor } from './growth.js';
import { t } from '../lang/lang.js';

export const MAX_LEVEL = 100;
export const POINTS_PER_LEVEL = 2;
export const ATTR_MAX = 100, GEAR_MAX = 20, HALF_FROM = 50;
export const OWN_MAX = ATTR_MAX;       // heropanel.js, until it is rewritten

// Who the player is. Chosen once, before the first level (a save from before there was a choice: at the next
// visit). Everybody begins with 50 points, each with another strong side; the looks are in art/looks.js.
export const CHARACTERS = {
  chen: { name: '陈叔', was: '摆摊十年的小贩', line: '闭着眼睛，我都炒得出镬气。', base: { strength: 12, agility: 10, craft: 16, energy: 7, charm: 5 } },
  lin: { name: '林经理', was: '破产的经理', line: '公司没了，人缘还在。', base: { strength: 6, agility: 8, craft: 8, energy: 12, charm: 16 } },
  mei: { name: '美玲姐', was: '辞工创业的妈妈', line: '天还没亮就起身，早就习惯了。', base: { strength: 6, agility: 7, craft: 12, energy: 16, charm: 9 } },
  hui: { name: '小慧', was: '送外卖存够本钱的女生', line: '要快？你找对人了。', base: { strength: 13, agility: 16, craft: 4, energy: 10, charm: 7 } },
};
export const CHARACTER_ORDER = ['chen', 'lin', 'mei', 'hui'];
const NOBODY = { name: '头家', was: '', line: '', base: { strength: 10, agility: 10, craft: 10, energy: 10, charm: 10 } };   // nobody chosen yet

// `per10`: what ten points do up to HALF_FROM (half of it from there on).
export const ATTRS = {
  strength: { name: '力量', does: '有时一镬炒出两份', per10: { twice: 0.02 }, line: ({ twice }) => t`${share(twice)} 机会多出一份` },
  agility: { name: '敏捷', does: '煮得更快', per10: { quick: 0.02 }, line: ({ quick }) => t`煮快 ${share(quick)}` },
  craft: { name: '手艺', does: '菜更好吃，卖得更贵', per10: { price: 0.03 }, line: ({ price }) => t`菜贵 ${share(price)}` },
  energy: { name: '精力', does: '体力更多，回得更快', per10: { stamina: 5, rest: 0.02 }, line: ({ stamina, rest }) => t`体力上限 +${Math.round(stamina)}，回快 ${share(rest)}` },
  charm: { name: '魅力', does: '客人多等，小费更多', per10: { wait: 0.02, tip: 0.03 }, line: ({ wait, tip }) => t`多等 ${share(wait)}，小费 +${share(tip)}` },
};
export const ATTR_ORDER = ['strength', 'agility', 'craft', 'energy', 'charm'];
/** However it adds up with what the shop has bought: a dish never cooks in less than this share of its time. */
export const COOK_FLOOR = 0.6;

const share = (part) => `${Math.round(part * 1000) / 10}%`;

// What hangs or stands in the shop, by version (普通款, 升级款, 满星款). None of it adds 敏捷: how
// fast the 头家 cooks is up to the points he gives it himself (and the stoves of the shop).
export const DECOR_POINTS = [1, 2, 3];
export const DECOR_ATTR = {
  'hawker-3': 'charm', 'hawker-6': 'energy', 'hawker-9': 'charm',
  'kopitiam-3': 'craft', 'kopitiam-6': 'energy', 'kopitiam-9': 'craft',
  'daichow-3': 'craft', 'daichow-6': 'strength', 'daichow-9': 'charm',
  'restaurant-3': 'strength', 'restaurant-6': 'strength', 'restaurant-9': 'energy',
};

/* ------------------------------------------------------------------ level */

// The road to level 100, in days of an ordinary player: about 25 levels and all daily tasks a day
// (three quarters of an hour). [level, day it is reached on]; the wish was 50 after a month,
// 70 after two, 80 after three, 100 after five.
export const DAILY_XP = 540;
const DAYS_AT_50 = 30;
// Days a level takes: quicker than quick at first, then ever slower and never a sudden wall.
function daysFor(level) {
  if (level < 50) return DAYS_AT_50 * ((level / 49) ** 2 - ((level - 1) / 49) ** 2);
  if (level < 70) return 1.22 + (level - 50) * 0.034;
  if (level < 80) return 2.1 + (level - 70) * 0.12;
  return 3.25 - (level < 90 ? 0.15 : 0);
}
const roundXp = (xp) => (xp < 100 ? Math.max(5, Math.round(xp / 5) * 5) : Math.round(xp / 10) * 10);
/** XP_NEXT[n]: experience from level n to n + 1. */
export const XP_NEXT = Array.from({ length: MAX_LEVEL }, (_, level) => (level === 0 ? 0 : roundXp(daysFor(level) * DAILY_XP)));

/** What a finished level brings: more for more stars, a little even when it failed, extra the first time. */
export const PLAY_XP = { base: 8, star: 4, first: 20, endlessMax: 12 };
export function playXp({ stars = 0, first = false, endless = false, served = 0 }) {
  if (endless) return PLAY_XP.base + Math.min(PLAY_XP.endlessMax, Math.floor(served / 5));
  return PLAY_XP.base + PLAY_XP.star * stars + (first ? PLAY_XP.first : 0);
}

/** { level, into, need }: how far into the level; need is null at the top. */
export function heroLevel(save) {
  let into = save.hero.xp, level = 1;
  while (level < MAX_LEVEL && into >= XP_NEXT[level]) into -= XP_NEXT[level++];
  return level === MAX_LEVEL ? { level, into: 0, need: null } : { level, into, need: XP_NEXT[level] };
}

/** Books experience. @returns {{ xp: number, from: number, to: number, points: number }} levels before and after, new points */
export function addXp(save, xp) {
  const from = heroLevel(save).level;
  save.hero.xp += Math.round(xp);
  const to = heroLevel(save).level;
  return { xp: Math.round(xp), from, to, points: (to - from) * POINTS_PER_LEVEL };
}

/* ------------------------------------------------------------- attributes */

export const chosen = (save) => save.hero.who in CHARACTERS;
export const character = (save) => (chosen(save) ? CHARACTERS[save.hero.who] : NOBODY);
/** Whose looks to draw: the one chosen, or the first one. */
export const figureOf = (save) => (chosen(save) ? save.hero.who : CHARACTER_ORDER[0]);

/** The choice of the player's character, for good. Given points that no longer fit under the top are free again. */
export function choose(save, who) {
  if (!CHARACTERS[who]) return { ok: false, reason: 'unknown' };
  if (chosen(save)) return { ok: false, reason: 'chosen' };
  save.hero.who = who;
  for (const id of ATTR_ORDER) if (spentOn(save, id) > 0) save.hero.spent[id] = Math.min(spentOn(save, id), ATTR_MAX - CHARACTERS[who].base[id]);
  return { ok: true, who };
}

const spentOn = (save, id) => save.hero.spent[id] ?? 0;
/** The player's own points: those he began with and those he gave. */
export const ownPoints = (save, id) => Math.min(ATTR_MAX, character(save).base[id] + spentOn(save, id));
export const freePoints = (save) => Math.max(0, (heroLevel(save).level - 1) * POINTS_PER_LEVEL - ATTR_ORDER.reduce((sum, id) => sum + spentOn(save, id), 0));

/** Gives up to `count` points to an attribute, never more than still count for something. */
export function train(save, data, id, count = 1) {
  if (!ATTRS[id]) return { ok: false, reason: 'unknown' };
  const room = ATTR_MAX - attributes(save, data)[id].total, give = Math.min(count, room, freePoints(save));
  if (give <= 0) return { ok: false, reason: room <= 0 ? 'max' : 'points' };
  save.hero.spent[id] = spentOn(save, id) + give;
  return { ok: true, given: give };
}

const RESET_PRICE = 20;       // coins per point that was given
export const resetPrice = (save) => ATTR_ORDER.reduce((sum, id) => sum + spentOn(save, id), 0) * RESET_PRICE;
/** Takes all given points back, for coins. */
export function retrain(save) {
  const price = resetPrice(save);
  if (price === 0) return { ok: false, reason: 'nothing' };
  if (save.coins < price) return { ok: false, reason: 'coins', missing: price - save.coins };
  save.coins -= price;
  save.hero.spent = {};
  return { ok: true, price };
}

/* ------------------------------------------------------------------- gear */

// A slot's gear has one level (save.kit.gear): 0 nothing yet, 1-9 普通, 10-19 稀有 0-9, 20-30 传说 0-10.
export const gearLevel = (save, slot) => Math.min(GEAR_MAX_LEVEL, save.kit.gear[slot] ?? 0);
/** { rarity, step }: 稀有 3 级 is { rarity: 2, step: 3 }. */
export const gearKind = (level) => (level === 0 ? { rarity: 0, step: 0 } : level < 10 ? { rarity: 1, step: level } : level < 20 ? { rarity: 2, step: level - 10 } : { rarity: 3, step: level - 20 });
const lookOf = (slot, rarity) => Object.keys(LOOKS).find((id) => LOOKS[id].slot === slot && LOOKS[id].rarity === rarity);

/** What a slot's gear adds at a level: { points: { strength: 2 }, income: 0.04 } (only what it really adds). */
export function gearGives(slot, level) {
  const { points, income } = LOOK_SLOTS[slot].gives(level);
  return { points: Object.fromEntries(Object.entries(points).filter(([, n]) => n > 0)), income: Math.round(income * 1000) / 1000 };
}

/** A look can be put on once the gear has come as far as its kind. */
export const ownsLook = (save, id) => LOOKS[id].rarity <= gearKind(gearLevel(save, LOOKS[id].slot)).rarity;
/** The look worn in a slot: the one the player chose, else the best one. What the gear gives does not depend on it. */
export function wornLook(save, slot) {
  const chosen = save.kit.wear[slot];
  return LOOKS[chosen]?.slot === slot && ownsLook(save, chosen) ? chosen : lookOf(slot, gearKind(gearLevel(save, slot)).rarity);
}

/** The share of coins that come on top because of what the 头家 wears, e.g. 0.06. */
export const incomeShare = (save) => gearGives('outfit', gearLevel(save, 'outfit')).income;

/**
 * A slot's gear and its next level:
 * { level, max, rarity, step, look, gives, have, next: { level, rarity, step, look, gives, need, missing, ready } | null }
 * have = pieces; missing = { level?: 30, attr?: ['strength', 25] } what the 头家 still lacks, or null.
 */
export function gearState(save, slot) {
  const level = gearLevel(save, slot), have = save.kit.pieces[slot] ?? 0;
  const at = (n) => { const kind = gearKind(n); return { level: n, ...kind, look: lookOf(slot, kind.rarity), gives: gearGives(slot, n) }; };
  if (level === GEAR_MAX_LEVEL) return { ...at(level), max: GEAR_MAX_LEVEL, have, next: null };
  const need = GEAR_PIECES[level], asked = GEAR_NEEDS[level + 1] ?? {}, { attr } = LOOK_SLOTS[slot], missing = {};
  if (asked.level && heroLevel(save).level < asked.level) missing.level = asked.level;
  if (asked.points && ownPoints(save, attr) < asked.points) missing.attr = [attr, asked.points];
  const short = Object.keys(missing).length ? missing : null;
  return { ...at(level), max: GEAR_MAX_LEVEL, have, next: { ...at(level + 1), need, missing: short, ready: have >= need && !short } };
}

/** Pays the pieces and takes a slot's gear up one level; a new kind is put on at once. */
export function raiseGear(save, slot) {
  const { have, rarity, next } = gearState(save, slot);
  if (!next) return { ok: false, reason: 'max' };
  if (!next.ready) return next.missing ? { ok: false, reason: 'needs', missing: next.missing } : { ok: false, reason: 'pieces', missing: next.need - have };
  save.kit.pieces[slot] = have - next.need;
  save.kit.gear[slot] = next.level;
  const newLook = next.rarity > rarity;
  if (newLook) save.kit.wear[slot] = next.look;
  return { ok: true, level: next.level, look: next.look, newLook };
}
export const gearReady = (save) => Object.keys(LOOK_SLOTS).some((slot) => gearState(save, slot).next?.ready === true);

/** Everything that adds points: [{ kind: 'wear', slot, level, points: { charm: 4 } }, { kind: 'decor', id, version, points }]. */
export function gear(save, data) {
  const worn = Object.keys(LOOK_SLOTS).map((slot) => ({ kind: 'wear', slot, level: gearLevel(save, slot), points: gearGives(slot, gearLevel(save, slot)).points }));
  const decor = Object.entries(ownedDecor(save, data)).map(([id, version]) => ({ kind: 'decor', id, version, points: { [DECOR_ATTR[id]]: DECOR_POINTS[version] } }));
  return [...worn, ...decor].filter(({ points }) => Object.keys(points).length);
}

const strengthOf = (points) => Math.min(points, HALF_FROM) / 10 + Math.max(0, points - HALF_FROM) / 20;
/** What so many points of an attribute do, e.g. { quick: 0.1 }. */
export const effectOf = (id, points) => Object.fromEntries(Object.entries(ATTRS[id].per10).map(([key, value]) => [key, value * strengthOf(points)]));

/**
 * The five attributes as they stand: { own, gear, gearAll, total, max, effect }. `gear` is what counts
 * of `gearAll` (at most GEAR_MAX, and never past ATTR_MAX); `max`: the attribute is full.
 */
export function attributes(save, data) {
  const extra = {};
  for (const { points } of gear(save, data)) for (const [id, n] of Object.entries(points)) extra[id] = (extra[id] ?? 0) + n;
  return Object.fromEntries(ATTR_ORDER.map((id) => {
    const own = ownPoints(save, id), gearAll = extra[id] ?? 0, worn = Math.min(GEAR_MAX, gearAll, ATTR_MAX - own), total = own + worn;
    return [id, { own, gear: worn, gearAll, total, max: total >= ATTR_MAX, effect: effectOf(id, total) }];
  }));
}

/** All effects in one object: { twice, quick, price, stamina, rest, wait, tip }. */
export const heroEffects = (save, data) => Object.assign({}, ...Object.values(attributes(save, data)).map(({ effect }) => effect));

/** Adds the 头家 to a loadout from save.js computeLoadout (changes and returns it). */
export function addHero(loadout, save, data) {
  const { twice, quick, price, wait, tip } = heroEffects(save, data);
  loadout.cookMul = Math.max(Math.min(loadout.cookMul, COOK_FLOOR), loadout.cookMul * (1 - quick));
  loadout.patienceMul *= 1 + wait;
  loadout.tipMul *= 1 + tip;
  loadout.priceMul = (loadout.priceMul ?? 1) * (1 + price);
  loadout.twice = twice;
  return loadout;
}

/** For a save from before there were levels: the experience of the levels played so far. Once; true when the save was changed. */
export function heroCatchUp(save) {
  if (save.seen.hero) return false;
  save.seen.hero = true;
  for (const stars of Object.values(save.stars)) if (stars > 0) save.hero.xp += playXp({ stars, first: true });
  return true;
}
