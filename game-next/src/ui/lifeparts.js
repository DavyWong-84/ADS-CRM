// Builders shared by the home page and its sheets (home.js, heropanel.js, dailysheet.js) and by the
// screens that show stamina, experience or what a gift held.
import { h } from './dom.js';
import { SKILLS, LOOKS, LOOK_SLOTS, RARITY_NAMES } from '../game/powers.js';
import { shardIcon, coinIcon, bagIcon, lookIcon } from './skillicons.js';
import { staminaIcon, pieceIcon, gemIcon, stockIcon, staffIcon, homeIcon } from './lifeicons.js';
import { MATERIALS, GRADES } from '../game/staff.js';
import { nameTag } from './dishes.js';
import { t, language } from '../lang/lang.js';

/** The same people as clay figures: standing on their platform, and head and shoulders. */
export const standPicture = (who) => `assets/who/${who}.webp`;
export const facePicture = (who) => `assets/who/${who}-face.webp`;
/** A little clay thing for a button (assets/ui). */
export const clay = (name) => h('img', { class: 'tk-icon tkl-clay', src: `assets/ui/${name}.webp`, alt: '', draggable: 'false' });
/** One of the four (game/hero.js CHARACTERS), full length in an outfit, on a transparent ground (420 x 560). Made by tools/heroshots.cjs. */
export const personPicture = (who, outfit = 'singlet') => `assets/hero/${who}/figure-${outfit}.webp`;

/** A large number in few characters: 9800, 12.5万, 1.2百万 → 120万 (in Thai 125K, 1.2M). */
export function big(n) {
  const whole = Math.floor(n), cut = (value) => String(value >= 100 ? Math.floor(value) : Math.floor(value * 10) / 10);
  if (language() === 'th') return whole < 100000 ? String(whole) : whole < 1e6 ? cut(whole / 1000) + 'K' : cut(whole / 1e6) + 'M';
  return whole < 100000 ? String(whole) : whole < 1e8 ? cut(whole / 1e4) + '万' : cut(whole / 1e8) + '亿';
}

/** 0:47, 12:05, 3:20:00 */
export function clockText(seconds) {
  const s = Math.max(0, Math.ceil(seconds)), two = (n) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}
/** 3 小时 20 分, 45 分 */
export function longTime(seconds) {
  const minutes = Math.max(1, Math.round(seconds / 60)), hours = Math.floor(minutes / 60), rest = minutes % 60;
  return !hours ? t`${rest} 分钟` : rest ? t`${hours} 小时 ${rest} 分` : t`${hours} 小时`;
}

/**
 * Calls `tick` once a second as long as `el` is in the page, and not while it is hidden. For numbers
 * that move by themselves (stamina, a till): `tick` changes texts, it does not build the screen anew.
 */
export function everySecond(el, tick) {
  const timer = setInterval(() => {
    if (!el.isConnected) { clearInterval(timer); return; }
    if (el.checkVisibility ? el.checkVisibility() : el.offsetParent) tick();
  }, 1000);
}

/** 稀有 3 级, 普通 1 级; level as in hero.js gearLevel. */
export const kindText = ({ rarity, step }) => (rarity ? t`${RARITY_NAMES[rarity]} ${step} 级` : t('原装'));

/** One thing a gift, a chest or a bag held, as [picture, text]. */
export function giftParts(data, gift) {
  switch (gift.kind) {
    case 'stamina': return [staminaIcon(), t`体力 +${gift.count}`];
    case 'coins': return [coinIcon(), t`金币 +${big(gift.amount)}`];
    case 'shards': return [shardIcon(gift.skill), t`${SKILLS[gift.skill].short}碎片 ×${gift.count}`];
    case 'card': return [nameTag(data, gift.ingredient), t`食材卡 ×${gift.count}`];
    case 'pieces': return [pieceIcon(gift.slot), t`${LOOK_SLOTS[gift.slot].piece} ×${gift.count}`];
    case 'look': return [lookIcon(gift.look), LOOKS[gift.look].name];
    case 'bag': return [bagIcon(), t`福袋 ×${gift.count}`];
    case 'gems': return [gemIcon(), t`钻石 +${gift.count}`];
    case 'cards': return [homeIcon('album'), t`食材卡 ×${gift.count}`];            // of many ingredients at once
    case 'staff': return [staffIcon({ grade: gift.grade, face: gift.grade }), t`${GRADES[gift.grade].letter} 级${GRADES[gift.grade].name}` + ` ×${gift.count}`];
    case 'stock': return [stockIcon(gift.id), `${MATERIALS[gift.id].name} ×${gift.count}`];
    default: return [];
  }
}
/** A row of what was got: [{ kind, ... }]. */
export const giftRow = (data, gifts) => h('ul', { class: 'tkl-gifts' }, gifts.map((gift) => { const [icon, text] = giftParts(data, gift); return h('li', { class: 'tkl-gift' }, icon, h('span', null, text)); }));

/** A bar that fills: part of whole, with an optional text on it. */
export const bar = (part, whole, cls = '', text = null) => h('div', { class: 'tkl-bar ' + cls },
  h('i', { style: { width: `${Math.min(100, Math.max(0, (part / whole) * 100))}%` } }), text !== null && h('span', null, text));
