// 外卖: what a run costs (外卖券), from which day on it is there, and what the dishes are sold for. The runs themselves
// are 外卖守店: guard.js, guard-run.js, guard-data.js. Pure functions on the Save object.
//   save.since       the day the player began ('' = not known yet)
//   save.delivery { tickets, day: the day they were last handed out }
import { computeLoadout } from './save.js';
import { addKit } from './collection.js';
import { learnedDishes, homeOf } from './foodcourt.js';
import { dayOf } from './daily.js';
import { cardOn } from './cards.js';

const DAY = 86400000;
export const DELIVERY = {
  from: 10,                                          // opens on the tenth day
  tickets: { day: 3, month: 2, most: 6 },            // a day, more with a 月卡, and how many are kept
};

export function daysPlayed(save, now) { return save.since ? Math.round((Date.parse(dayOf(now)) - Date.parse(save.since)) / DAY) + 1 : 1; }

/** Hands out the tickets of the days since the last time. { have, most, day: how many a day } */
export function ticketState(save, now) {
  const own = save.delivery, month = cardOn(save, 'month', now) ? DELIVERY.tickets.month : 0, perDay = DELIVERY.tickets.day + month, most = DELIVERY.tickets.most + month, day = dayOf(now);
  if (day > own.day) {
    const days = own.day ? Math.round((Date.parse(day) - Date.parse(own.day)) / DAY) : 1;
    own.tickets = Math.max(own.tickets, Math.min(most, own.tickets + perDay * days));
    own.day = day;
  }
  return { have: own.tickets, most, day: perDay };
}
export function takeTicket(save, now) {
  if (ticketState(save, now).have < 1) return { ok: false, reason: 'tickets' };
  save.delivery.tickets--;
  return { ok: true };
}

/** The dishes the player has learned with their prices: what each costs in its own venue. */
export function dishesFor(save, data) {
  const loadouts = {}, own = (id) => (loadouts[id] ??= addKit(computeLoadout(save, id, data), save, id, data));
  return learnedDishes(save, data).map((id) => { const home = own(homeOf(id, data)); return { id, price: Math.round((data.RECIPES[id].price + (home.priceAdd[id] ?? 0)) * home.priceMul * 10) / 10 }; });
}
