// 阿嬷, a hidden person who belongs to no grade and is in no draw. Every big guest who ends a round leaves one page of
// her old recipe book the first time he is won over; with AMA.pages of them she comes to stay. Taken along (a switch on
// the card before a level), she minds the woks: whatever a dish asks for may go in in any order (sim.js buildHeaps),
// but what that level sells brings in less.
//   save.seen.ama      she comes along
//   save.seen.amaCome  试玩版: she is there without the pages
import { wonOver } from './guestbook.js';

export const AMA = { pages: 10, earn: 0.8 };

/** Whether the big guest of this level has a page to leave. */
export const leavesPage = (save, level) => !!level.boss?.big && !wonOver(save, level.id);
export function pagesOf(save, data) {
  const found = Object.values(data.STAGES).flatMap(({ levels }) => levels).filter((level) => level.boss?.big && wonOver(save, level.id)).length;
  return Math.min(AMA.pages, found);
}
export const hasAma = (save, data) => save.seen.amaCome === true || pagesOf(save, data) >= AMA.pages;
/** Whether she is in this level: in the kitchens of the venues, not in the 美食中心 and not at the 外卖中心. */
export const amaIn = (save, level, data) => save.seen.ama === true && !level.like && hasAma(save, data);
export function takeAma(save, data, along) {
  if (!hasAma(save, data)) return { ok: false, reason: 'pages' };
  save.seen.ama = along === true;
  return { ok: true };
}
