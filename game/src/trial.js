// Everything only the trial build (试玩版) has, in one place: main.js loads this module when
// flags.js says so and hands it on. The game itself never loads any of it.
export * as powers from './game/powers.js';
export * as collection from './game/collection.js';
export { createSkillBar, SKILL_BAR_H } from './ui/skillbar.js';
export { createCollection } from './ui/collection.js';
export { createFriends } from './ui/friends.js';
export { createTrialMenus } from './ui/trialmenus.js';
export { customer } from './art/people.js';
export { group } from './art/kit.js';
export * as looks from './art/looks.js';
export { dressUpgrades } from './art/upgrades.js';

/** The texts of the modules above in the other languages (lang/lang.js). */
export const LANGUAGE_TABLES = { th: () => import('./lang/th-trial.js') };

export const STYLES = ['./ui/skillbar.css', './ui/extras.css'].map((file) => new URL(file, import.meta.url).href);

// The trial is for looking around: every level is open and there are coins to try things with.
const START_COINS = 800;

/** Called with the loaded save; true when this is the first visit (the save was changed). */
export function prepareSave(save) {
  if (save.seen.trial) return false;
  save.seen.trial = true;
  save.settings.unlockAll = true;
  save.coins = START_COINS;
  return true;
}
