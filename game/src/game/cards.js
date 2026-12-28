// The two cards of a member: 终身卡 (for good) and 月卡 (30 days). Each gives something at once, something
// every day (a letter in the 邮箱, mail.js) and something of its own: the 终身卡 saves time (pass.js), the
// 月卡 lets him buy more in a day. Neither can be bought yet; nothing here knows of a payment.
// A VIP 8 小时卡 lets a player try what both can do, without their presents: it is kept until he turns it on.
//   save.pass = { life: false, month: '', sent: { life: '', month: '' }, trials: 0, trial: 0 }
//     trials: VIP 8 小时卡 he has, trial: ms until which one of them runs (0: none)
//     month: the last day it is good for ('': none), sent: the day of its last letter
// Pure rules on the save. daily.js, gems.js and mail.js ask this file; it asks daily.js for the day and for
// the stamina.
import { heroLevel } from './hero.js';
import { dayOf, addStamina } from './daily.js';

const DAY = 86400000;

// Coins go by the level of the 头家, `coins` times what one 换金币 gives (gems.js SWAP).
export const CARDS = {
  life: { now: { gems: 680, coins: 10, stamina: 120 }, daily: { gems: 100, coins: 2, stamina: 60 } },
  month: { days: 30, now: { gems: 300, coins: 5, stamina: 120 }, daily: { gems: 100, coins: 3, stamina: 60 }, snacks: 2, swaps: 5, skills: 1 },
};
export const CARD_IDS = ['life', 'month'];
/** What one 换金币 gives: about what three levels pay a player who has come that far. */
export const swapWorth = (level) => Math.round((level * level * 1.2 + level * 20 + 100) / 10) * 10;

export const cardOn = (save, id, now) => (id === 'life' ? save.pass.life === true : !!save.pass.month && save.pass.month >= dayOf(now));

export const TRIAL_CARD = { hours: 8 };
/** Seconds that a VIP 8 小时卡 still runs. */
export const trialLeft = (save, now) => Math.max(0, Math.min(TRIAL_CARD.hours * 3600, Math.ceil((save.pass.trial - now) / 1000)));
/** Can he do what this card can do? With the card itself or a VIP 8 小时卡. */
export const canUse = (save, id, now) => cardOn(save, id, now) || trialLeft(save, now) > 0;
/** Turns a VIP 8 小时卡 on. Not while one is running: its hours would be lost. */
export function startTrial(save, now) {
  if (!save.pass.trials) return { ok: false, reason: 'none' };
  if (trialLeft(save, now) > 0) return { ok: false, reason: 'running' };
  save.pass.trials--;
  save.pass.trial = now + TRIAL_CARD.hours * 3600000;
  return { ok: true };
}
const worth = (save, { gems, coins, stamina }) => ({ gems, coins: swapWorth(heroLevel(save).level) * coins, stamina });

/** What the page shows: [{ id, on, left: days that are left (null: for good), now, daily: { gems, coins, stamina }, snacks, swaps, skills }] */
export const cardsState = (save, now) => CARD_IDS.map((id) => {
  const card = CARDS[id], on = cardOn(save, id, now);
  const left = id === 'month' && on ? Math.round((Date.parse(save.pass.month) - Date.parse(dayOf(now))) / DAY) + 1 : null;
  return { id, days: card.days ?? null, on, left, now: worth(save, card.now), daily: worth(save, card.daily), snacks: card.snacks ?? 0, swaps: card.swaps ?? 0, skills: card.skills ?? 0 };
});

/** Turns a card on, a 月卡 for `days` (30); one that still runs gets them on top. */
export function turnOn(save, now, id, days = CARDS.month.days) {
  if (id === 'life') save.pass.life = true;
  else {
    const from = cardOn(save, id, now) ? Date.parse(save.pass.month + 'T12:00:00') + DAY : now;
    save.pass.month = dayOf(from + (days - 1) * DAY);
  }
}
/** A card is bought: it is turned on, and what it gives at once is booked. Returns that as gifts (ui/lifeparts.js giftParts). */
export function openCard(save, data, now, id) {
  turnOn(save, now, id);
  const { gems, coins, stamina } = worth(save, CARDS[id].now);
  save.gems += gems;
  save.coins += coins;
  addStamina(save, data, now, stamina);
  return [{ kind: 'gems', count: gems }, { kind: 'coins', amount: coins }, { kind: 'stamina', count: stamina }];
}

/** The letters of today that are not written yet: [{ id, day, gems, coins, stamina }]. One a day, on the days he comes. */
export function cardLetters(save, now) {
  const day = dayOf(now);
  return CARD_IDS.filter((id) => cardOn(save, id, now) && save.pass.sent[id] < day).map((id) => { save.pass.sent[id] = day; return { id, day, ...worth(save, CARDS[id].daily) }; });
}

/** How much more may be bought today, and how many more skills come along into a level: { snacks, swaps, skills }. */
export const cardExtras = (save, now) => { const { snacks, swaps, skills } = CARDS.month; return canUse(save, 'month', now) ? { snacks, swaps, skills } : { snacks: 0, swaps: 0, skills: 0 }; };
