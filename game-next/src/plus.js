// What comes on top of cooking, in one place for main.js to hand on: skills, red packets, lucky
// bags, better ingredients, looks, regulars and 不打烊. When each of them begins is in game/powers.js.
export * as powers from './game/powers.js';
export * as collection from './game/collection.js';
export * as hero from './game/hero.js';
export * as daily from './game/daily.js';
export * as business from './game/business.js';
export * as coming from './game/coming.js';
export * as rounds from './game/rounds.js';
export * as balance from './game/balance.js';
export * as boss from './game/boss.js';
export * as happenings from './game/happenings.js';
export * as grandma from './game/grandma.js';
export * as guestbook from './game/guestbook.js';
export * as fitout from './game/fitout.js';
export * as fests from './game/fests.js';
export * as staff from './game/staff.js';
export * as gems from './game/gems.js';
export * as mail from './game/mail.js';
export * as pass from './game/pass.js';
export * as cards from './game/cards.js';
export * as starter from './game/starter.js';
export * as unlocks from './game/unlocks.js';
export * as codes from './game/codes.js';
export * as foodcourt from './game/foodcourt.js';
export * as delivery from './game/delivery.js';
export * as guard from './game/guard.js';
export * as guardData from './game/guard-data.js';
export * as portrait from './game/portrait.js';
export * as cheatsheet from './game/cheatsheet.js';
export { createLife } from './life.js';
export { createHome } from './ui/home.js';
export { createBuilding } from './ui/building.js';
export { createCourt } from './ui/court.js';
export { createGuardSheet } from './ui/guard.js';
export { createHeroPanel } from './ui/heropanel.js';
export { createWhoScreen } from './ui/whoscreen.js';
export { createDaily } from './ui/dailysheet.js';
export { createStarter } from './ui/startersheet.js';
export { createFest } from './ui/festsheet.js';
export { createMail } from './ui/mailsheet.js';
export { createNameCard } from './ui/namecard.js';
export { createPass } from './ui/passsheet.js';
export { createJourney } from './ui/journey.js';
export { createStaff } from './ui/staffsheet.js';
export { createSkillBar, SKILL_BAR_H } from './ui/skillbar.js';
export { createKitchen } from './ui/kitchen.js';
export { createDraw } from './ui/drawsheet.js';
export { createPlusMenus } from './ui/plusmenus.js';
export { createNews } from './ui/news.js';
export { customer } from './art/people.js';
export { group } from './art/kit.js';
export * as looks from './art/looks.js';
export { dressUpgrades } from './art/upgrades.js';

import { XP_NEXT } from './game/hero.js';
import { LOOK_SLOTS } from './game/powers.js';

export const STYLES = ['./ui/skillbar.css', './ui/bright.css', './ui/flat.css', './ui/life.css', './ui/neat.css', './ui/menus.css', './ui/road.css', './ui/levelstart.css', './ui/bill.css', './ui/pausemenu.css', './ui/cooking.css', './ui/home.css', './ui/building.css', './ui/who.css', './ui/heropanel.css', './ui/dailysheet.css', './ui/journey.css', './ui/passsheet.css', './ui/court.css', './ui/staff.css', './ui/kitchen.css', './ui/settings.css',  './ui/draw.css', './ui/bag.css', './ui/namecard.css', './ui/starter.css', './ui/fest.css', './ui/guard.css'].map((file) => new URL(file, import.meta.url).href);

// 试玩版 (flags.js) is for looking around: every level is open and there are coins to try things with.
const START_COINS = 800;

// The first round is done, so that its building trades, and the 头家 has points to give.
const START_LEVEL = 12, START_PIECES = 30, START_STARS = 2;

/** 试玩版 only. Called with the loaded save; true when something new was set out in it (once each). */
export function prepareSave(save, data) {
  const before = JSON.stringify(save.seen);
  if (!save.seen.trial) {
    save.seen.trial = true;
    save.settings.unlockAll = true;
    save.coins = START_COINS;
  }
  // the first venue is done, so that its building trades and the staff and materials are there to try
  if (!save.seen.trialShop) {
    save.seen.trialShop = true;
    for (const { id } of data.STAGES[data.STAGE_ORDER[0]].levels) save.stars[id] = Math.max(START_STARS, save.stars[id] ?? 0);
  }
  if (!save.seen.trialLife) {
    save.seen.trialLife = true;
    for (const { id } of data.STAGES[data.STAGE_ORDER[0]].levels) save.stars[id] = Math.max(START_STARS, save.stars[id] ?? 0);
    save.hero.xp = Math.max(save.hero.xp, XP_NEXT.slice(1, START_LEVEL).reduce((sum, xp) => sum + xp, 0));
    save.seen.hero = true;
    for (const slot of Object.keys(LOOK_SLOTS)) save.kit.pieces[slot] = Math.max(START_PIECES, save.kit.pieces[slot] ?? 0);
    save.coins += START_COINS;
  }
  return JSON.stringify(save.seen) !== before;
}
