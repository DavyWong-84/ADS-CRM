// 看广告 +1 次: wherever something can be done only so many times a day, once more for watching an advertisement, two of them a
// day at each place. With a 月卡 or a 免广告卡 nothing is shown, a tap gives it. No advertisement is connected yet.
//   save.daily.runs { 'ad:stamina': 1 }     today: how many were used at each place
//   save.pass.clear = ms                    until when a 免广告卡 runs (0: none)
// Pure rules on the save, like the rest of game/.
import { today, addStamina, STAMINA } from './daily.js';
import { canUse } from './cards.js';
import { swapState } from './gems.js';

export const ADS = { day: 2, sweeps: 5, clear: 3 };        // a day at each place; sweeps that one gives; days of a 免广告卡
/** 体力, 换金币, 外卖券, 大客人, 扫荡, 跑腿 */
export const PLACES = ['stamina', 'coins', 'ticket', 'guest', 'sweep', 'errand'];

/** Seconds that a 免广告卡 still runs. */
export const clearLeft = (save, now) => Math.max(0, Math.ceil(((save.pass.clear ?? 0) - now) / 1000));
export const adFree = (save, now) => canUse(save, 'month', now) || clearLeft(save, now) > 0;
/** Turns one on; the days of one that still runs are kept. */
export function startClear(save, now, days = ADS.clear) { save.pass.clear = Math.max(now, save.pass.clear ?? 0) + days * 86400000; }

const key = (place) => 'ad:' + place;
/** { left: how often today, free: without an advertisement } */
export const adState = (save, now, place) => ({ left: Math.max(0, ADS.day - (today(save, now).runs[key(place)] ?? 0)), free: adFree(save, now) });

/** After it was watched. `what`: the level of 大客人 and 扫荡, the errand of 跑腿. */
export function takeAd(save, data, now, place, what = null) {
  if (!PLACES.includes(place)) return { ok: false, reason: 'gone' };
  if (!adState(save, now, place).left) return { ok: false, reason: 'limit' };
  const { runs } = today(save, now), done = (gifts) => { runs[key(place)] = (runs[key(place)] ?? 0) + 1; return { ok: true, gifts }; };
  if (place === 'stamina') { addStamina(save, data, now, STAMINA.snack.gives); return done([{ kind: 'stamina', count: STAMINA.snack.gives }]); }
  if (place === 'coins') { const { coins } = swapState(save, now); save.coins += coins; return done([{ kind: 'coins', amount: coins }]); }
  if (place === 'ticket') { save.delivery.tickets++; return done([{ kind: 'ticket', count: 1 }]); }
  if (place === 'errand') {
    const at = save.staff.done.indexOf(what);
    if (at < 0 || save.staff.jobs.some(({ task }) => task === what)) return { ok: false, reason: 'gone' };
    save.staff.done.splice(at, 1);
    return done([]);
  }
  if (!what || !(runs[what] > 0)) return { ok: false, reason: 'gone' };
  runs[what] = Math.max(0, runs[what] - (place === 'sweep' ? ADS.sweeps : 1));
  return done([]);
}
