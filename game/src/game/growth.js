// How the player's one shop grows with the stars: from the street stall to the restaurant.
// Pure functions on a Save and the data tables; what the player has is not stored, it follows
// from save.stars, so a replay with more stars changes the shop at once. Only which of the earned
// versions hangs there is the player's choice (save.decor).
//
//   - a venue has three rounds of ten levels (balance.js). Every third level of a round brings something,
//     how much of it depends on the stars of those three levels together (VERSION_STARS): in the first
//     round a decoration for the shop, in the two after it a chest (collection.js roundChest).
//   - the first round done, the venue begins to trade (business.js), each further one makes it earn more.
//   - the venue's last level is followed by the big renovation: the shop becomes the next venue.
import { LEVELS_IN_ROUND, LEVELS_IN_VENUE } from './balance.js';

const LEVELS_PER_DECOR = 3;
/** Stars of the three levels together that bring the ordinary, the better and the best version. */
export const VERSION_STARS = [3, 6, 9];
export const VERSION_NAMES = ['普通款', '升级款', '满星款'];

const starsOf = (save, level) => save.stars[level.id] ?? 0;

/**
 * The decorations of a venue, in the order they are earned.
 * @returns {{id: string, stageId: string, at: number, levels: object[]}[]}  at = index of the level that brings it
 */
export const decorSlots = (data, stageId) => partsOf(data, stageId, 0);
/** The chests of its second and third round, in the same shape. */
export const chestSlots = (data, stageId, round) => partsOf(data, stageId, round);

function partsOf(data, stageId, round) {
  const from = round * LEVELS_IN_ROUND, levels = data.STAGES[stageId].levels.slice(from, from + LEVELS_IN_ROUND), slots = [];
  for (let end = LEVELS_PER_DECOR; end < levels.length; end += LEVELS_PER_DECOR) {
    slots.push({ id: `${stageId}-${from + end}`, stageId, at: from + end - 1, levels: levels.slice(end - LEVELS_PER_DECOR, end) });
  }
  return slots;
}

/**
 * What the player has of one decoration.
 *   version  null (not earned yet: each of the three levels needs a star), 0, 1 or 2
 *   stars    of its three levels together
 *   next     how many stars the version above asks for, or null
 */
export function decorState(save, slot) {
  const stars = slot.levels.reduce((sum, level) => sum + starsOf(save, level), 0);
  const earned = slot.levels.every((level) => starsOf(save, level) > 0);
  const version = earned ? VERSION_STARS.filter((need) => stars >= need).length - 1 : null;
  return { version, stars, next: VERSION_STARS[version === null ? 0 : version + 1] ?? null };
}

/** Every decoration the player owns: { 'hawker-3': version, ... }. */
export function ownedDecor(save, data) {
  const owned = {};
  for (const stageId of data.STAGE_ORDER) {
    if (!data.STAGES[stageId]) continue;
    for (const slot of decorSlots(data, stageId)) {
      const { version } = decorState(save, slot);
      if (version !== null) owned[slot.id] = version;
    }
  }
  return owned;
}

/** The version of a decoration that hangs in the shop: the one the player chose, else the best one earned; null = none yet. */
export function shownVersion(save, slot) {
  const { version } = decorState(save, slot), chosen = save.decor?.[slot.id];
  return version === null ? null : Math.min(version, chosen ?? version);
}
/** Every decoration as it hangs in the shop. What it adds to the 头家 goes by the best one earned (ownedDecor), whatever hangs there. */
export function shownDecor(save, data) {
  const owned = ownedDecor(save, data);
  for (const id of Object.keys(owned)) owned[id] = Math.min(owned[id], save.decor?.[id] ?? owned[id]);
  return owned;
}
/** Hangs up an earned version. The best one is no choice of its own, so that a better one earned later comes up by itself. */
export function hangDecor(save, data, id, version) {
  const best = ownedDecor(save, data)[id];
  if (best === undefined || !Number.isInteger(version) || version < 0 || version > best) return false;
  if (version === best) delete save.decor[id]; else save.decor[id] = version;
  return true;
}

// The level that is followed by the renovation into this venue; null when it needs none.
function levelBefore(stageId, data) {
  const { unlock } = data.STAGES[stageId], from = unlock && data.STAGES[unlock.stage];
  return from ? from.levels[from.levels.length - 1] : null;
}

/**
 * Has the shop grown into this venue? It has once the last level of the venue named in its
 * `unlock: { stage }` rule has a star. A venue without a rule is open from the start, and one
 * that was open or played already stays open whatever the rule says now.
 */
export function stageOpen(save, stageId, data) {
  const last = levelBefore(stageId, data);
  if (!last || starsOf(save, last) > 0 || (save.opened && save.opened.includes(stageId))) return true;
  return data.STAGES[stageId].levels.some((level) => starsOf(save, level) > 0);
}

const STARS_ONCE_ASKED = 10;
/**
 * For saves from before: the venues that were open by the rule of that time stay open. In the first
 * version ten stars in the venue before opened one, later its tenth level, when it had no more than ten.
 * True when the save was changed.
 */
export function keepOpened(save, data) {
  if (save.opened && save.road >= LEVELS_IN_VENUE) return false;
  const open = data.STAGE_ORDER.filter((id) => {
    const { unlock } = data.STAGES[id] ?? {}, from = unlock && data.STAGES[unlock.stage]?.levels.slice(0, LEVELS_IN_ROUND);
    if (!from) return false;
    return (!save.opened && from.reduce((sum, level) => sum + starsOf(save, level), 0) >= STARS_ONCE_ASKED) || starsOf(save, from.at(-1)) > 0;
  });
  save.opened = [...new Set([...(save.opened ?? []), ...open])];
  save.road = LEVELS_IN_VENUE;
  return true;
}

/**
 * How many rounds of a venue are done (their last level has a star): 0 to 3. Levels are named by the venue
 * and their number in it.
 */
export function roundsDone(save, stageId) {
  let done = 0;
  while (save.stars[`${stageId}-${(done + 1) * LEVELS_IN_ROUND}`] > 0) done++;
  return done;
}

/**
 * What a chest holds by now: { stars, got }, got = how many of its three parts (VERSION_STARS), and next, the stars the next one asks for.
 * Like a decoration it opens once each of its levels has a star.
 */
export function chestState(save, slot) {
  const { version, stars, next } = decorState(save, slot);
  return { stars, got: version === null ? 0 : version + 1, next };
}

/**
 * What one finished level changed in the shop, from the stars before and after it:
 * a decoration that is new or was swapped for a better one, and the venue the shop now
 * grows into (the first star in the last level before it). null when nothing changed.
 * @returns {{decor: {id: string, stageId: string, from: number|null, to: number}|null, grown: string|null}|null}
 */
export function shopNews(starsBefore, save, levelId, data) {
  const before = { stars: starsBefore };
  let decor = null, grown = null;
  for (const stageId of data.STAGE_ORDER) {
    if (!data.STAGES[stageId]) continue;
    for (const slot of decorSlots(data, stageId)) {
      if (!slot.levels.some((level) => level.id === levelId)) continue;
      const from = decorState(before, slot).version, to = decorState(save, slot).version;
      if (to !== null && to !== from) decor = { id: slot.id, stageId, from, to };
    }
    const last = levelBefore(stageId, data);
    if (last && last.id === levelId && starsOf(before, last) === 0 && starsOf(save, last) > 0) grown = stageId;
  }
  return decor || grown ? { decor, grown } : null;
}

/** Levels are counted through all venues: the 茶室 starts with number 31. */
export function levelNumber(data, stageId, index) {
  let number = index + 1;
  for (const id of data.STAGE_ORDER) {
    if (id === stageId) break;
    number += data.STAGES[id] ? data.STAGES[id].levels.length : 0;
  }
  return number;
}
