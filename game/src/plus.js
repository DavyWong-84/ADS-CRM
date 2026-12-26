// What comes on top of cooking, in one place for main.js to hand on: skills, red packets, lucky
// bags, better ingredients, looks, regulars and 不打烊. When each of them begins is in game/powers.js.
export * as powers from './game/powers.js';
export * as collection from './game/collection.js';
export { createSkillBar, SKILL_BAR_H } from './ui/skillbar.js';
export { createCollection } from './ui/collection.js';
export { createFriends } from './ui/friends.js';
export { createPlusMenus } from './ui/plusmenus.js';
export { createNews } from './ui/news.js';
export { customer } from './art/people.js';
export { group } from './art/kit.js';
export * as looks from './art/looks.js';
export { dressUpgrades } from './art/upgrades.js';

export const STYLES = ['./ui/skillbar.css', './ui/extras.css'].map((file) => new URL(file, import.meta.url).href);

// 试玩版 (flags.js) is for looking around: every level is open and there are coins to try things with.
const START_COINS = 800;

/** 试玩版 only. Called with the loaded save; true when this is the first visit (the save was changed). */
export function prepareSave(save) {
  if (save.seen.trial) return false;
  save.seen.trial = true;
  save.settings.unlockAll = true;
  save.coins = START_COINS;
  return true;
}
