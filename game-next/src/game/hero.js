// The 头家 as a person: experience, level, the five attributes and what is worn or hangs in the
// shop. Tables first, then pure functions on the Save object (save.hero), like collection.js.
//
//   save.hero { who: 'mei', xp: 1250, spent: { strength: 6 } }
//
// The numbers (what a point does, where it ends, the road to level 100) are in balance.js.
import { MAX_LEVEL, POINTS_PER_LEVEL, ATTR_MAX, GEAR_MAX, DOUBLE_FROM, PER10, DECOR_POINTS, COOK_FLOOR, xpADay, PLAY_XP, TALENT, TALENT_STEPS, daysFor, levelCap } from './balance.js';
import { LOOKS, LOOK_SLOTS, GEAR_MAX_LEVEL, GEAR_PIECES, GEAR_NEEDS } from './powers.js';
import { staffPoints, legendPowers } from './staff.js';
import { ownedDecor, venuesDone } from './growth.js';
import { helpOf, bookShare } from './dishup.js';
import { t } from '../lang/lang.js';

export { MAX_LEVEL, POINTS_PER_LEVEL, ATTR_MAX, GEAR_MAX, DOUBLE_FROM } from './balance.js';

// Who the player is. Chosen once, before the first level (a save from before there was a choice: at the next
// visit). Everybody begins with 50 points, each with another strong side; the looks are in art/looks.js.
export const CHARACTERS = {
  chen: { name: '光头叔', nick: 'Uncle Botak', was: '摆摊十年的小贩', line: '闭着眼睛，我都炒得出镬气。', base: { strength: 12, agility: 10, craft: 16, energy: 7, charm: 5 } },
  lin: { name: '拉茶哥', nick: 'Boss Ravi', was: '嘛嘛档拉茶的老板', line: '茶拉得越高，朋友越多。', base: { strength: 6, agility: 8, craft: 8, energy: 12, charm: 16 } },
  mei: { name: '大力婶', nick: 'Aunty Power', was: '天天走巴刹的妈妈', line: '两篮菜？一只手就够了。', base: { strength: 16, agility: 6, craft: 10, energy: 12, charm: 6 } },
  hui: { name: '闪电姐', nick: 'Kak Laju', was: '送外卖存够本钱的骑手', line: '要快？你找对人了。', base: { strength: 7, agility: 16, craft: 5, energy: 14, charm: 8 } },
};
export const CHARACTER_ORDER = ['chen', 'lin', 'mei', 'hui'];
const NOBODY = { name: '头家', nick: '', was: '', line: '', base: { strength: 10, agility: 10, craft: 10, energy: 10, charm: 10 } };   // nobody chosen yet

export const ATTRS = {
  strength: { name: '力量', does: '有时一镬炒出两份', line: ({ twice }) => t`${share(twice)} 机会多出一份` },
  agility: { name: '敏捷', does: '煮得更快', line: ({ quick }) => t`煮快 ${share(quick)}` },
  craft: { name: '手艺', does: '菜更好吃，卖得更贵', line: ({ price }) => t`菜贵 ${share(price)}` },
  energy: { name: '精力', does: '体力更多，回得更快', line: ({ stamina, rest }) => t`体力上限 +${Math.round(stamina)}，回快 ${share(rest)}` },
  charm: { name: '魅力', does: '客人多等，小费更多', line: ({ wait, tip }) => t`多等 ${share(wait)}，小费 +${share(tip)}` },
};
export const ATTR_ORDER = ['strength', 'agility', 'craft', 'energy', 'charm'];

const share = (part) => `${Math.round(part * 1000) / 10}%`;

// 天赋: what each of them is born with. Level 1 from the first day; the levels after it cost coins and
// ask a level of the 头家 (balance.js TALENT, TALENT_STEPS). save.hero.talent holds the level.
export const TALENTS = {
  chen: { name: '十年老手', key: 'quick', line: (by) => t`煮快 ${share(by)}` },
  lin: { name: '人缘好', key: 'tip', line: (by) => t`小费 +${share(by)}` },
  mei: { name: '贴心', key: 'wait', line: (by) => t`客人多等 ${share(by)}` },
  hui: { name: '快手快脚', key: 'heat', line: (by) => t`镬气涨快 ${share(by)}` },
};
export const TALENT_MAX = TALENT_STEPS.length;
/** What the talent of one of the four does at a level, in words. */
export const talentLine = (who, level = 1) => TALENTS[who].line(TALENT[TALENTS[who].key][level - 1]);

// What hangs or stands in the shop, by version (普通款, 升级款, 满星款). None of it adds 敏捷: how
// fast the 头家 cooks is up to the points he gives it himself (and the stoves of the shop).
export const DECOR_ATTR = {
  'hawker-3': 'charm', 'hawker-6': 'energy', 'hawker-9': 'charm',
  'kopitiam-3': 'craft', 'kopitiam-6': 'energy', 'kopitiam-9': 'craft',
  'daichow-3': 'craft', 'daichow-6': 'strength', 'daichow-9': 'charm',
  'restaurant-3': 'strength', 'restaurant-6': 'strength', 'restaurant-9': 'energy',
};

/* ------------------------------------------------------------------ level */

const roundXp = (xp) => (xp < 100 ? Math.max(5, Math.round(xp / 5) * 5) : Math.round(xp / 10) * 10);
/** XP_NEXT[n]: experience from level n to n + 1. */
export const XP_NEXT = Array.from({ length: MAX_LEVEL }, (_, level) => (level === 0 ? 0 : roundXp(daysFor(level) * xpADay(level))));

export function playXp({ stars = 0, first = false, endless = false, served = 0 }) {
  if (endless) return PLAY_XP.base + Math.min(PLAY_XP.endlessMax, Math.floor(served / 5));
  return PLAY_XP.base + PLAY_XP.star * stars + (first ? PLAY_XP.first : 0);
}

/** The same as a player gets it: more with 鹤仙 in the house (staff.js LEGENDS). */
export const levelXp = (save, run) => Math.round(playXp(run) * (1 + legendPowers(save).xp + helpOf(save).xp));

/** Experience it takes from nothing to a level. */
export const xpFor = (level) => XP_NEXT.slice(1, level).reduce((sum, xp) => sum + xp, 0);
const FIRST_CAP = levelCap(0);
/** The highest level for this player: a hundred, and ten more with every venue finished from the tenth on. */
export const topLevel = (save) => levelCap(venuesDone(save));
/** { level, into, need }: how far into the level; need is null at the top. */
export function heroLevel(save) {
  let into = save.hero.xp, level = 1;
  while (level < FIRST_CAP && into >= XP_NEXT[level]) into -= XP_NEXT[level++];
  if (level < FIRST_CAP) return { level, into, need: XP_NEXT[level] };
  const top = topLevel(save);
  while (level < top && into >= XP_NEXT[level]) into -= XP_NEXT[level++];
  return level === top ? { level, into: 0, need: null } : { level, into, need: XP_NEXT[level] };
}

/** Books experience. @returns {{ xp: number, from: number, to: number, points: number }} levels before and after, new points */
export function addXp(save, xp) {
  const from = heroLevel(save).level;
  save.hero.xp += Math.round(xp);
  const { level: to, need } = heroLevel(save);
  if (need === null) save.hero.xp = xpFor(to);          // at the top nothing piles up for later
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
/** 自动加点: every point that is left goes to whichever attribute is lowest just then. { ok, given: { id: points } } */
export function trainAll(save, data) {
  const given = {}, full = new Set();
  while (freePoints(save) > 0 && full.size < ATTR_ORDER.length) {
    const id = ATTR_ORDER.filter((one) => !full.has(one)).reduce((low, one) => (ownPoints(save, one) < ownPoints(save, low) ? one : low));
    if (train(save, data, id).ok) given[id] = (given[id] ?? 0) + 1; else full.add(id);
  }
  return { ok: Object.keys(given).length > 0, given };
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
/** The best look there is for a slot up to a kind. */
const lookOf = (slot, rarity) => Object.keys(LOOKS).filter((id) => LOOKS[id].slot === slot && !LOOKS[id].from && LOOKS[id].rarity <= rarity).at(-1);

/** What a slot's gear adds at a level: { points: { strength: 2 }, income: 0.04 } (only what it really adds). */
export function gearGives(slot, level) {
  const { points, income } = LOOK_SLOTS[slot].gives(level);
  return { points: Object.fromEntries(Object.entries(points).filter(([, n]) => n > 0)), income: Math.round(income * 1000) / 1000 };
}

/** A look can be put on once the gear has come as far as its kind, a limited one once it was given. */
export const ownsLook = (save, id) => (LOOKS[id].from ? save.kit.fancy[id] === true : LOOKS[id].rarity <= gearKind(gearLevel(save, LOOKS[id].slot)).rarity);
/** The look worn in a slot: the one the player chose, else the best one. What the gear gives does not depend on it. */
export function wornLook(save, slot) {
  const chosen = save.kit.wear[slot];
  return LOOKS[chosen]?.slot === slot && ownsLook(save, chosen) ? chosen : lookOf(slot, gearKind(gearLevel(save, slot)).rarity);
}

/** The share of coins that come on top because of what the 头家 wears, and because of all the levels of his dishes (dishup.js 菜谱总等级), e.g. 0.06. */
export const incomeShare = (save) => Math.round((bookShare(save) + gearGives('outfit', gearLevel(save, 'outfit')).income + Object.keys(save.kit.fancy).reduce((sum, id) => sum + (LOOKS[id]?.income ?? 0), 0)) * 1000) / 1000;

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

/** Everything that adds points: [{ kind: 'wear', slot, level, points: { charm: 4 } }, { kind: 'decor', id, version, points }, { kind: 'staff', points }]. */
export function gear(save, data) {
  const worn = Object.keys(LOOK_SLOTS).map((slot) => ({ kind: 'wear', slot, level: gearLevel(save, slot), points: gearGives(slot, gearLevel(save, slot)).points }));
  const decor = Object.entries(ownedDecor(save, data)).map(([id, version]) => ({ kind: 'decor', id, version, points: { [DECOR_ATTR[id]]: DECOR_POINTS[version] } }));
  return [...worn, ...decor, { kind: 'staff', points: staffPoints(save) }].filter(({ points }) => Object.keys(points).length);
}

const strengthOf = (points) => Math.min(points, DOUBLE_FROM) / 10 + Math.max(0, points - DOUBLE_FROM) / 5;
/** What so many points of an attribute do, e.g. { quick: 0.1 }. */
export const effectOf = (id, points) => Object.fromEntries(Object.entries(PER10[id]).map(([key, value]) => [key, value * strengthOf(points)]));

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

/** { id, name, key, level, max, by, line, next: { by, line, cost, hero, ready } | null }; null as long as nobody is chosen. */
export function talentState(save) {
  if (!chosen(save)) return null;
  const id = save.hero.who, talent = TALENTS[id], level = Math.min(TALENT_MAX, Math.max(1, save.hero.talent ?? 1)), step = TALENT_STEPS[level] ?? null;
  return {
    id, name: talent.name, key: talent.key, level, max: TALENT_MAX, by: TALENT[talent.key][level - 1], line: talentLine(id, level),
    next: step && { by: TALENT[talent.key][level], line: talentLine(id, level + 1), cost: step.cost, hero: step.hero, ready: heroLevel(save).level >= step.hero },
  };
}
/** Pays the coins and takes the talent up one level. */
export function raiseTalent(save) {
  const state = talentState(save);
  if (!state?.next) return { ok: false, reason: 'max' };
  if (!state.next.ready) return { ok: false, reason: 'hero', need: state.next.hero };
  if (save.coins < state.next.cost) return { ok: false, reason: 'coins', missing: state.next.cost - save.coins };
  save.coins -= state.next.cost;
  save.hero.talent = state.level + 1;
  return { ok: true, level: state.level + 1, price: state.next.cost };
}
export const talentReady = (save) => { const next = talentState(save)?.next; return !!next && next.ready && save.coins >= next.cost; };

/** Attributes, talent and 厨神 together, as a level gets them: { twice, quick, price, stamina, rest, wait, tip, heat }. */
export function allEffects(save, data) {
  const all = heroEffects(save, data), born = talentState(save), legend = legendPowers(save);
  all.heat = 0;
  if (born?.key === 'quick') all.quick = 1 - (1 - all.quick) * (1 - born.by);
  if (born?.key === 'wait') all.wait = (1 + all.wait) * (1 + born.by) - 1;
  if (born?.key === 'tip') all.tip = (1 + all.tip) * (1 + born.by) - 1;
  if (born?.key === 'heat') all.heat = born.by;
  all.twice += legend.twice;
  all.wait = (1 + all.wait) * (1 + legend.wait) - 1;
  all.tip = (1 + all.tip) * (1 + legend.tip) - 1;
  return all;
}

/** Adds the 头家 to a loadout from save.js computeLoadout (changes and returns it). */
export function addHero(loadout, save, data) {
  const { twice, quick, price, wait, tip, heat } = allEffects(save, data), { perfect, best, rescue, calm, fever, lavish } = legendPowers(save);
  loadout.heatMul = 1 + heat;
  loadout.cookMul = Math.max(Math.min(loadout.cookMul, COOK_FLOOR), loadout.cookMul * (1 - quick));
  loadout.patienceMul *= 1 + wait;
  loadout.tipMul *= 1 + tip;
  loadout.priceMul += price;
  loadout.twice = twice;
  loadout.perfectMul = 1 + perfect;
  loadout.bestMul = 1 + best;
  loadout.rescue = rescue;
  loadout.calm = calm;
  loadout.feverTip = 1 + fever;
  loadout.lavish = lavish;
  return loadout;
}

// Days from one level to the next as they were before, at 660 experience a day: while a venue had thirty levels and a hundred was the end of
// everything (`old`), and then while a hundred took nine months of an ordinary player.
const ONCE = 660, daysOnce = (level) => (level < 50 ? 30 * ((level / 49) ** 2 - ((level - 1) / 49) ** 2) : level < 70 ? 1.22 + (level - 50) * 0.034 : level < 80 ? 2.1 + (level - 70) * 0.12 : level < 90 ? 3.1 : 3.25);
const daysThen = (level) => (835 / 3) * ((level / 99) ** 2 - ((level - 1) / 99) ** 2);
/** For saves from then: the level stays what it was, and so does the way already gone in it. True when the save was changed. */
export function keepLevel(save, old) {
  const days = old ? daysOnce : daysThen, need = (level) => roundXp(days(level) * ONCE);
  let into = save.hero.xp, level = 1;
  for (; level < FIRST_CAP && into >= need(level); level++) into -= need(level);
  if (!(save.hero.xp > 0)) return false;
  save.hero.xp = xpFor(level) + (level < FIRST_CAP ? Math.floor((into / need(level)) * XP_NEXT[level]) : 0);
  return true;
}

/** For a save from before there were levels: the experience of the levels played so far. Once; true when the save was changed. */
export function heroCatchUp(save) {
  if (save.seen.hero) return false;
  save.seen.hero = true;
  for (const stars of Object.values(save.stars)) if (stars > 0) save.hero.xp += playXp({ stars, first: true });
  return true;
}
