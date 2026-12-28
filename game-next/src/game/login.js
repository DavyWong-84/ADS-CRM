// 登录送礼: something for each of the first fourteen days on which the player comes, on days in a row or not; after the
// fourteenth it is over and the seven days of 领奖 (daily.js GIFTS) go on in its place.
//   save.login = { taken: 0..14, day: '' }     day: the one on which the last was taken
import { dayOf, addStamina } from './daily.js';
import { swapWorth, turnOn } from './cards.js';
import { heroLevel } from './hero.js';
import { recruit, addStock, PERKS } from './staff.js';
import { startClear } from './ads.js';
import { cardsFor } from './dishup.js';

const S = 4;
export const EVERY = { stamina: 60 };                    // comes with each of them
export const SURE_S = 1;                                 // whom the seventh day brings: 花仙
// gems, swaps (coins, so many times one 换金币), stock [id, count], tickets (外卖券), clear (免广告卡, days), month (月卡, days), cards (食材卡 for a dish of his choice), star (this S), pick (an S of his choice)
export const LOGIN = [
  { gems: 200 }, { swaps: 5 }, { clear: 3 }, { tickets: 3 }, { stock: ['shardTicket', 10] }, { stock: ['bagTicket', 10] }, { star: SURE_S },
  { stock: ['hire', 20] }, { month: 3 }, { stock: ['hireTop', 5] }, { cards: 100 }, { gems: 500 }, { stock: ['shardTicket', 20] }, { pick: 1 },
];
/** { taken, ready, over } */
export function loginState(save, now) {
  const { taken, day } = save.login, over = taken >= LOGIN.length;
  return { taken, over, ready: !over && day < dayOf(now) };
}
/** What a day gives, with the coins of now. */
export const giftOf = (save, i) => { const gift = LOGIN[i]; return gift.swaps ? { coins: swapWorth(heroLevel(save).level) * gift.swaps } : gift; };

export function takeLogin(save, data, now, random) {
  const { taken, ready } = loginState(save, now);
  if (!ready) return { ok: false, reason: 'taken' };
  const gift = giftOf(save, taken), got = [];
  if (gift.star !== undefined || gift.pick) {
    if (gift.pick) save.fest.picks.S = (save.fest.picks.S ?? 0) + 1;
    else {
      const perks = Object.keys(PERKS), one = recruit(save, { grade: S, perk: perks[Math.floor(random() * perks.length) % perks.length], face: gift.star });
      if (!one) return { ok: false, reason: 'full' };
      got.push({ kind: 'staff', grade: S, face: gift.star, count: 1 });
    }
  }
  if (gift.gems) { save.gems += gift.gems; got.push({ kind: 'gems', count: gift.gems }); }
  if (gift.coins) { save.coins += gift.coins; got.push({ kind: 'coins', amount: gift.coins }); }
  if (gift.stock) { addStock(save, gift.stock[0], gift.stock[1]); got.push({ kind: 'stock', id: gift.stock[0], count: gift.stock[1] }); }
  if (gift.tickets) { save.delivery.tickets += gift.tickets; got.push({ kind: 'ticket', count: gift.tickets }); }
  if (gift.cards) { save.login.cards = (save.login.cards ?? 0) + gift.cards; }
  if (gift.clear) { startClear(save, now, gift.clear); got.push({ kind: 'clear', count: gift.clear }); }
  if (gift.month) { turnOn(save, now, 'month', gift.month); got.push({ kind: 'month', count: gift.month }); }
  addStamina(save, data, now, EVERY.stamina);
  got.push({ kind: 'stamina', count: EVERY.stamina });
  save.login.taken = taken + 1; save.login.day = dayOf(now);
  return { ok: true, day: taken, got };
}

/** The 食材卡 that were given and wait for a dish. */
export function chooseCards(save, data, id) {
  const count = save.login.cards;
  if (!count || !data.RECIPES[id]) return { ok: false, reason: 'gone' };
  save.login.cards = 0;
  return { ok: true, gifts: cardsFor(save, id, count, data) };
}
