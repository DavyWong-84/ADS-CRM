// 三餐: three times a day, always at the same hours, a meal is put by for the 头家. It waits until he eats it, a month's worth
// at most ten days, so that whoever has no time today loses nothing.
//   save.meals { at: 61839, box: [0, 1, 2] }      at: the last meal that was put by, counted from the first day of all; box: which ones wait
// `now` is handed in (daily.js clock()); the hours are those of the place he is in.
import { addStamina, staminaState, STAMINA } from './daily.js';

export const MEALS = { gives: 30, most: 30 };
/** dish: whose picture it has. */
export const KINDS = [{ id: 'breakfast', name: '早餐', hour: 8, dish: 'toast' }, { id: 'lunch', name: '午餐', hour: 12, dish: 'ckt' }, { id: 'dinner', name: '晚餐', hour: 19, dish: 'friedrice' }];
const DAY = KINDS.length;

const dayNumber = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
/** The number of the last meal whose hour has come. */
export const lastMeal = (now) => { const d = new Date(now), come = KINDS.filter(({ hour }) => d.getHours() >= hour).length; return dayNumber(d) * DAY + come - 1; };

/** Puts by what has come since the last time; the first one waits from the beginning. True when the save was changed. */
export function settleMeals(save, now) {
  const own = save.meals, at = lastMeal(now);
  if (own.at === 0) { own.at = at; own.box = [((at % DAY) + DAY) % DAY]; return true; }
  if (at <= own.at) return false;            // (a clock that was set back brings nothing)
  for (let n = Math.max(own.at + 1, at - MEALS.most * 2); n <= at && own.box.length < MEALS.most; n++) own.box.push(n % DAY);
  own.at = at;
  return true;
}

/** { box: [kind of KINDS], most, gives, next: { kind, seconds } } */
export function mealState(save, now) {
  settleMeals(save, now);
  const d = new Date(now), i = KINDS.findIndex(({ hour }) => d.getHours() < hour), kind = KINDS[Math.max(0, i)];          // none left today: the first one of tomorrow
  const when = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (i < 0 ? 1 : 0), kind.hour);
  return { box: save.meals.box.map((n) => KINDS[n]), most: MEALS.most, gives: MEALS.gives, next: { ...kind, seconds: Math.max(0, Math.round((when - d) / 1000)) } };
}
/** Would a meal do him good? Then the pill of the stamina has its dot. */
export const mealsWaiting = (save, data, now) => { settleMeals(save, now); const { have, max } = staminaState(save, data, now); return save.meals.box.length > 0 && have < max; };

/** Eats one of them, or as many as go in. */
export function eatMeals(save, data, now, index = null) {
  settleMeals(save, now);
  const { box } = save.meals, room = Math.floor((STAMINA.most - staminaState(save, data, now).have) / MEALS.gives);
  if (!box.length || (index !== null && box[index] === undefined)) return { ok: false, reason: 'empty' };
  if (room < 1) return { ok: false, reason: 'full' };
  const count = index === null ? Math.min(room, box.length) : 1;
  if (index === null) box.splice(0, count); else box.splice(index, 1);
  return { ok: true, count, stamina: addStamina(save, data, now, count * MEALS.gives) };
}

/** For the save that was read. */
export const readMeals = (raw) => { const ok = typeof raw === 'object' && raw !== null; return { at: ok && Number.isInteger(raw.at) && raw.at > 0 ? raw.at : 0, box: ok && Array.isArray(raw.box) ? raw.box.filter((i) => Number.isInteger(i) && i >= 0 && i < DAY).slice(0, MEALS.most) : [] }; };
