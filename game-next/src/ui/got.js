// What was got: the window that shows the things of a gift, a chest, a sweep or a code, each kind once.
import { h } from './dom.js';
import { win, btn, sparks } from './neat.js';
import { big, clay } from './lifeparts.js';
import { SKILLS, LOOKS, LOOK_SLOTS } from '../game/powers.js';
import { MATERIALS, GRADES, staffName } from '../game/staff.js';
import { mergeGifts } from '../game/codes.js';
import { shardIcon } from './skillicons.js';
import { pieceIcon, stockIcon, staffIcon, sweepIcon } from './lifeicons.js';
import { TRIAL_CARD } from '../game/cards.js';
import { ingredientIcon, ingredientName } from './dishes.js';
import { LOOK_SHOWN } from '../upcoming.js';
import { ticketIcon } from './guard.js';
import { clearIcon } from './loginsheet.js';
import { lookPicture } from './heropanel.js';
import { t } from '../lang/lang.js';

/** Something of the stock as a picture; the two 小丑卡 look alike, so they carry their letter. */
export const giftIcon = (id) => (id === 'jokerA' || id === 'jokerS' ? h('span', { class: 'nt-tagged is-' + id }, stockIcon(id), h('em', null, id.at(-1))) : stockIcon(id));

/** One thing: [picture, how much, its name]. */
export function giftTile(data, icons, gift) {
  switch (gift.kind) {
    case 'stamina': return [clay('drum'), gift.count > 0 ? `+${gift.count}` : t('已满'), t('体力')];
    case 'coins': return [clay('coin'), `+${big(gift.amount)}`, t('金币')];
    case 'gems': return [clay('gem'), `+${gift.count}`, t('钻石')];
    case 'xp': return [clay('hat'), `+${gift.count}`, t('经验')];
    case 'shards': return [shardIcon(gift.skill), `×${gift.count}`, SKILLS[gift.skill].short];
    case 'card': return [ingredientIcon(data, icons, gift.ingredient), `×${gift.count}`, ingredientName(data, gift.ingredient)];
    case 'cards': return [clay('baskets'), `×${gift.count}`, t('食材卡')];
    case 'pieces': return [pieceIcon(gift.slot), `×${gift.count}`, LOOK_SLOTS[gift.slot].piece];
    case 'look': return [h('img', { src: lookPicture(gift.look), alt: '', draggable: 'false' }), LOOKS[gift.look].from ? t`收入 +${LOOKS[gift.look].income * 100}%` : '', LOOKS[gift.look].name];
    case 'bag': return [clay('fubag'), `×${gift.count}`, t('福袋券')];
    case 'staff': return [staffIcon({ grade: gift.grade, face: gift.face ?? gift.grade }), `×${gift.count}`, LOOK_SHOWN && gift.face !== undefined && gift.face !== null && gift.count === 1 ? staffName({ grade: gift.grade, face: gift.face }) : t`${GRADES[gift.grade].letter} 级${GRADES[gift.grade].name}`];
    case 'stock': return [giftIcon(gift.id), `×${gift.count}`, MATERIALS[gift.id].name];
    case 'sweeps': return [sweepIcon(), `×${gift.count}`, t('扫荡卡')];
    case 'ticket': return [ticketIcon(), `×${gift.count}`, t('外卖券')];
    case 'clear': return [clearIcon(), t`${gift.count} 天`, t('免广告卡')];
    case 'month': return [clay('pass'), t`${gift.count} 天`, t('月卡')];
    case 'pick': return [h('span', { class: 'nt-tagged is-' + GRADES[gift.grade].letter }, staffIcon({ grade: gift.grade, face: 4 }), h('em', null, GRADES[gift.grade].letter)), `×${gift.count}`, t`自选 ${GRADES[gift.grade].letter} 级员工`];
    case 'lot': return [h('span', { class: 'nt-tagged is-' + GRADES[gift.grade].letter }, clay('hat'), h('em', null, GRADES[gift.grade].letter)), `×${gift.count}`, t`随机 ${GRADES[gift.grade].letter} 级员工`];
    case 'trial': return [clay('pass'), `×${gift.count}`, t`VIP ${TRIAL_CARD.hours} 小时卡`];
    default: return [clay('gift'), gift.text ?? '', gift.name ?? ''];
  }
}
/** Tiles of [picture, how much, name]. */
export const tiles = (list, cls = '') => h('ul', { class: 'nt-things ' + cls }, list.map(([icon, much, name], i) => h('li', { style: { '--i': String(Math.min(i, 14)) } }, h('i', null, icon), much !== '' && h('b', null, much), h('small', null, name))));

/** The window. `more`: tiles that come before the gifts (a level, a shop that opened). It asks for nothing but to be put away. */
const SEEN_MS = 520;       // so long a hasty second tap does not put it away unseen
/** What a key of such a window does, but not before the window has been seen. */
export const onceSeen = (act) => { const since = performance.now(); return LOOK_SHOWN ? () => { if (performance.now() - since > SEEN_MS) act(); } : act; };
export function gotWindow({ data, icons, title = t('领到了'), gifts, more = [], close: away, foot = null }) {
  const close = away && onceSeen(away);
  if (LOOK_SHOWN) document.querySelector('.tk-toasts')?.replaceChildren();      // a word from before would lie over what was got
  const box = win(title, close, [LOOK_SHOWN && h('i', { class: 'nt-raised__rays', 'aria-hidden': 'true' }), tiles([...more, ...mergeGifts(gifts).map((gift) => giftTile(data, icons, gift))], 'is-got')], { cls: 'nt-gotwin', foot: foot ?? btn(t('收下'), { kind: 'red', cls: 'is-big', go: close }) });
  if (LOOK_SHOWN && close && !foot) box.addEventListener('click', (event) => { if (!event.target.closest('button')) close(); });      // a tap anywhere takes it
  return box;
}
/** ... with its little stars, once it stands there. */
export const cheerFor = (el) => requestAnimationFrame(() => { const at = el.querySelector('.nt-gotwin .nt-things'); if (at) sparks(el, at, ['#F5B21E', '#fff', '#E85630'], 2); });
