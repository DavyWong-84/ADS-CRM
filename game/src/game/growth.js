// How the player's one shop grows with the stars: from the street stall to the restaurant.
// Pure functions on a Save and the data tables; nothing here is stored, everything follows
// from save.stars, so a replay with more stars changes the shop at once.
//
//   - after the 3rd, 6th and 9th level of a venue the shop gets a decoration. Which version of
//     it hangs there depends on the stars of those three levels together (VERSION_STARS).
//   - the venue's last level is followed by the big renovation: the shop becomes the next venue.

const LEVELS_PER_DECOR = 3;
/** Stars of the three levels together that bring the ordinary, the better and the best version. */
export const VERSION_STARS = [3, 6, 9];
export const VERSION_NAMES = ['普通款', '升级款', '满星款'];

const starsOf = (save, level) => save.stars[level.id] ?? 0;

/**
 * The decorations of a venue, in the order they are earned.
 * @returns {{id: string, stageId: string, at: number, levels: object[]}[]}  at = index of the level that brings it
 */
export function decorSlots(data, stageId) {
  const { levels } = data.STAGES[stageId], slots = [];
  for (let end = LEVELS_PER_DECOR; end < levels.length; end += LEVELS_PER_DECOR) {
    slots.push({ id: `${stageId}-${end}`, stageId, at: end - 1, levels: levels.slice(end - LEVELS_PER_DECOR, end) });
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
/** The venues that were open by the rule of the first version (10 stars in the venue before), for saves from then. */
export function openedOnce(save, data) {
  return data.STAGE_ORDER.filter((id) => {
    const { unlock } = data.STAGES[id] ?? {}, from = unlock && data.STAGES[unlock.stage];
    return from && from.levels.reduce((sum, level) => sum + starsOf(save, level), 0) >= STARS_ONCE_ASKED;
  });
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

/** Levels are counted through all venues: the 茶室 starts with number 11. */
export function levelNumber(data, stageId, index) {
  let number = index + 1;
  for (const id of data.STAGE_ORDER) {
    if (id === stageId) break;
    number += data.STAGES[id] ? data.STAGES[id].levels.length : 0;
  }
  return number;
}
