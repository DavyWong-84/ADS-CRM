// What a shop is called. Every shop has its name (data STAGES name) until the player gives it one of his own: the first time for
// nothing, from then on for 钻石, each shop on its own.
//   save.shops[id] { …, name: 'Uncle Lim 茶室', named: 1 }     named: how often it was changed
export const NAMING = { gems: 50, room: 12 };       // room: a Chinese character takes two of these, a letter one

const wide = (sign) => (/[\u1100-\uffff]/.test(sign) || sign.length > 1 ? 2 : 1);
const isMark = (sign) => /\p{M}/u.test(sign);      // what stands over or under a letter (Thai) takes no room
/** More than there is room for. */
export const tooLong = (text) => [...text].reduce((sum, sign) => sum + (isMark(sign) ? 0 : wide(sign)), 0) > NAMING.room;
/** What was typed, as it can hang over a shop: one line, no more than there is room for. */
export function tidyName(text) {
  let room = NAMING.room;
  const whole = [...String(text ?? '').replace(/[\p{C}\s]+/gu, ' ').trim()], kept = [];
  for (const sign of whole) { room -= isMark(sign) ? 0 : wide(sign); if (room < 0) break; kept.push(sign); }
  return kept.join('').trim();
}
export const shopName = (save, data, id) => save.shops[id]?.name ?? data.STAGES[id].name;
/** What it costs now; 0: the first time. */
export const namePrice = (save, id) => (save.shops[id]?.named ? NAMING.gems : 0);

export function renameShop(save, data, id, text) {
  const shop = save.shops[id], name = tidyName(text), gems = namePrice(save, id);
  if (!shop) return { ok: false, reason: 'closed' };
  if (!name) return { ok: false, reason: 'empty' };
  if (name === shopName(save, data, id)) return { ok: false, reason: 'same' };
  if (save.gems < gems) return { ok: false, reason: 'gems', missing: gems - save.gems };
  save.gems -= gems;
  shop.name = name;
  shop.named = (shop.named ?? 0) + 1;
  return { ok: true, name, gems };
}
/** What a stored save may hold. */
export function readName(raw) {
  const name = typeof raw.name === 'string' ? tidyName(raw.name) : '';
  return { ...(name && { name }), ...(Number.isFinite(raw.named) && raw.named >= 1 && { named: Math.floor(raw.named) }) };
}
