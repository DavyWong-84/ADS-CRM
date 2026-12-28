// 邮箱: what waits for the player until he takes it. Three kinds of letters: the stamina that would have come
// back while it was full, counted by the day and posted the next day, so many at most ('over'); what the
// cards of a member bring every day ('life', 'month': cards.js); and what two of the 厨神 send (staff.js
// LEGENDS): stamina every day ('stamina'), 燕窝 every week ('nest'), 外卖券 every day or two ('tapau'); what was reached in an event and not taken ('fest': fests.js), and the prize for a place in it ('rank': ranks.js).
//   save.mail = { day: '2026-12-26', at: 0, over: 12, box: [{ id: 'over', day: '2026-12-25', stamina: 60, gems?, coins?, nest? }] }
//     day, over: the day that is being counted and what it has so far; at: up to when it is counted
// Pure functions on the save; the stamina itself is daily.js.
import { staminaState, dayOf, weekOf, addStamina } from './daily.js';
import { cardLetters } from './cards.js';
import { legendPowers, addStock } from './staff.js';
import { giveGifts } from './fests.js';

export const MAIL = { perDay: 60, keep: 7 };          // twelve levels' worth a day; of each kind the letters of a week, newer ones throw away older ones

const post = (mail, letter) => { mail.box = [...mail.box, letter]; const own = mail.box.filter(({ id }) => id === letter.id); if (own.length > MAIL.keep) mail.box = mail.box.filter((one) => one !== own[0]); };

/** What the 厨神 send, today and this week: from the day the first of them is in the house. */
function legendLetters(save, now) {
  const { stamina, nest, ticket } = legendPowers(save), { sent } = save.staff, day = dayOf(now), week = weekOf(now), letters = [];
  if (stamina > 0 && day > sent.day) { sent.day = day; letters.push({ id: 'stamina', day, stamina }); }
  if (ticket > 0 && day > (sent.ticket ?? '')) {
    // counted by two days: an odd one comes every other day
    const count = Math.floor(ticket / 2) + (ticket % 2 && Math.round(Date.parse(day) / 86400000) % 2 ? 1 : 0);
    sent.ticket = day;
    if (count) letters.push({ id: 'tapau', day, stamina: 0, gifts: [{ kind: 'ticket', count }] });
  }
  if (nest > 0 && week > sent.week) { sent.week = week; letters.push({ id: 'nest', day, stamina: 0, nest }); }
  return letters;
}

/** Counts what has been lost since it was last asked, and posts what the days before today have. Before every change of the stamina. */
export function countOver(save, data, now) {
  const { mail, stamina } = save, day = dayOf(now);
  if (stamina.have !== null) {
    const { max, seconds } = staminaState(save, data, now);
    const fullAt = stamina.at + Math.max(0, max - stamina.have) * seconds * 1000, from = Math.max(fullAt, mail.at);
    const lost = Math.floor((now - from) / 1000 / seconds + 1e-6);
    if (lost > 0) { mail.over = Math.min(MAIL.perDay, mail.over + lost); mail.at = from + lost * seconds * 1000; }
  }
  if (!mail.day) mail.day = day;
  if (day > mail.day) {
    if (mail.over > 0) post(mail, { id: 'over', day: mail.day, stamina: mail.over });
    mail.day = day;
    mail.over = 0;
    mail.at = Math.max(mail.at, now);
  }
  for (const letter of [...cardLetters(save, now), ...legendLetters(save, now)]) post(mail, letter);
}

/** The letters that wait, newest first: [{ index, id, day, stamina }]; over: what will be posted tomorrow. */
export function mailState(save, data, now) {
  countOver(save, data, now);
  return { over: save.mail.over, most: MAIL.perDay, letters: save.mail.box.map((letter, index) => ({ ...letter, index })).reverse() };
}
export function takeMail(save, data, now) {
  countOver(save, data, now);
  const { box } = save.mail, sum = (what) => box.reduce((all, letter) => all + (letter[what] ?? 0), 0);
  if (!box.length) return { ok: false, reason: 'empty' };
  const stamina = sum('stamina'), gems = sum('gems'), coins = sum('coins'), nest = sum('nest');
  const gifts = box.flatMap((letter) => letter.gifts ?? []);
  save.mail.box = [];
  const into = addStamina(save, data, now, stamina);
  save.gems += gems;
  save.coins += coins;
  if (nest) addStock(save, 'nest', nest);
  return { ok: true, stamina: into, full: stamina > 0 && !into, gems, coins, nest, gifts: giveGifts(save, gifts) };
}
