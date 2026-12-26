// 小抄: the order of a dish that has one, and its trays, turn blue, and the trays carry the numbers of their steps
// (hud.js frameGuide). It works by itself. How many dishes of a level have one: one for everybody from SHEET_FROM
// on, one more with the 月卡, one more with the 终身卡. Which ones, the player says on the card of the level and may
// change it at any time; as long as he says nothing, those with the most steps.
//   save.sheets   ids of the dishes he chose, the latest last
import { GUIDE_SHOWN } from '../upcoming.js';
import { CARD_IDS, cardOn } from './cards.js';

export const SHEET_FROM = 'hawker-2';     // passed: the first one is there

/** How many dishes of a level have one, and how many could: { count, most }. */
export function sheetCount(save, now) {
  const first = GUIDE_SHOWN && save.stars[SHEET_FROM] > 0;
  return { count: first ? 1 + CARD_IDS.filter((id) => cardOn(save, id, now)).length : 0, most: 1 + CARD_IDS.length };
}

/** The dishes of a level that are shown in blue. */
export function sheetsFor(save, level, now, data) {
  const { count } = sheetCount(save, now), own = [...save.sheets].reverse().filter((id) => level.recipes.includes(id));
  const steps = (id) => data.RECIPES[id].steps.length, rest = level.recipes.filter((id) => !own.includes(id)).sort((a, b) => steps(b) - steps(a));
  return [...own, ...rest].slice(0, count);
}

/** The player wants it for this dish: the one of the level he chose longest ago gives way. */
export function takeSheet(save, recipe, level, now, data) {
  if (!level.recipes.includes(recipe) || !sheetCount(save, now).count) return { ok: false, reason: 'none' };
  const kept = sheetsFor(save, level, now, data).filter((id) => id !== recipe).reverse();      // what he sees now is what he has chosen
  save.sheets = [...save.sheets.filter((id) => id !== recipe && !kept.includes(id)), ...kept, recipe];
  return { ok: true };
}
