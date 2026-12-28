// The pictures of the home page and its sheets, in the style of skillicons.js: 48 x 48, a dark ink
// outline, flat colours. Each call builds a new element; its size is --tk-icon.
import { CREW_SHOWN, LOOK_SHOWN } from '../upcoming.js';
import { picture, shape, flat, line, disc, dot, STAR, INK, CREAM, GOLD, RED, clayPicture, moreIcon } from './skillicons.js';

const JADE = '#1FA67A', PURPLE = '#8A56DB';
/** One colour per attribute, for bars and tags. */
export const ATTR_COLOURS = { strength: '#E5342B', agility: '#2FA8E6', craft: '#FF9F1C', energy: '#1FA67A', charm: '#E0559B' };

/** 体力 */
export const staminaIcon = () => clayPicture('drum');
/** 钻石: a cut stone seen from the side */
export const gemIcon = () => clayPicture('gem');

/** Experience */
export const xpIcon = () => picture('tkl-svg', shape(STAR(24, 25, 21), '#7CC7FF', 2.6) + flat(STAR(23, 23.5, 11), '#E1F3FF'));

const ATTR_ART = {
  // a flexed arm
  strength: () => shape('M10 41C6 31 8 20 14 11C15.5 7 22 6.5 23.5 10.5C24.5 14 21.5 16 19.5 17C19 20.5 19.5 23.5 21 26C25 20.5 34 19 39 24.5C43.5 30 41.5 38 35.5 41.5C28 45 17 45 10 41Z', '#F3B184', 2.4)
    + line('M21 26C22.5 28.5 25 30 28 30', INK, 2) + line('M18.5 11.5H21.5', INK, 1.8) + flat('M13 38.5C10.5 32 11 25 14.5 18L16 26C16.5 31 15.5 35.5 13 38.5Z', '#FFD2B0'),
  // a ladle that leaves streaks behind
  agility: () => line('M5 14H17M3 23H14M7 32H16', '#BDE7FF', 3.4) + shape('M27 27L41 7.5L45 10.5L32 31Z', '#C98A4B', 2.2)
    + shape('M17 29C22 25.5 33 27.5 35.5 32.5C35 40 29 44 22.5 42.5C16.5 41 14.5 34 17 29Z', '#D9E3EA', 2.4) + `<ellipse cx="26" cy="31" rx="8" ry="2.9" fill="#7C8FA0" transform="rotate(12 26 31)"/>`,
  // a steaming plate
  craft: () => line('M17 5.5c-3 3.5 3 6 0 10M25 3.5c-3 4 3 6.5 0 11M33 5.5c-3 3.5 3 6 0 10', '#FFE9C2', 2.8)
    + shape('M12 30C12 21 17 18 24 18S36 21 36 30Z', '#FF9F1C', 2.4) + dot(20, 24, 1.9, RED) + dot(27, 22.5, 1.9, '#FFE08A') + dot(30, 27, 1.7, '#2F9E4F') + dot(17.5, 28, 1.5, '#2F9E4F')
    + shape('M4.5 30H43.5C42.5 38 35 42.5 24 42.5S5.5 38 4.5 30Z', CREAM, 2.4) + line('M10 35.5C17 38 31 38 38 35.5', RED, 2),
  // a drumstick, as 体力 itself is one
  energy: () => shape('M12.8 37.2C10 34.4 5.6 36.2 5 39.6C4.6 42 6.6 43.6 8.6 43.2C8.6 45.6 11.2 47 13.2 45.6C15.4 44 15.6 40.6 13.8 38.4L19 33.4L16.8 31.2Z', '#FFF6E3', 2.2)
    + shape('M16.2 32.4C12.2 24 13.6 13.8 21 7.6C28.6 1.4 39.4 3 43.2 11.4C46.8 19.6 42 29.8 33 33.6C27.6 35.8 21.4 36 16.2 32.4Z', '#E08A3C', 2.4)
    + flat('M19 20C20 13.6 25.4 8.8 31.6 8.8C26.8 11.6 23.2 15.4 22 21.4C21.4 24.2 18.4 23.8 19 20Z', '#FFC98A') + flat('M39.6 15.6C41.4 22.4 37 29 30.4 30.8C27 31.8 26.2 29.2 29.4 28C34.4 26 37.4 21.6 37.4 16C37.4 13.8 39 13.4 39.6 15.6Z', '#B9622A'),
  // a heart with a smile
  charm: () => shape('M24 43.5C10 34.5 4 26.5 5.5 17.5C7 9.5 18 7 24 15.5C30 7 41 9.5 42.5 17.5C44 26.5 38 34.5 24 43.5Z', '#FF7FB4', 2.5)
    + flat('M10 17.5C11 13.5 14 12 17 12.5C14 14 12 17 12 21Z', '#FFD3E5') + dot(18.5, 23, 2, INK) + dot(29.5, 23, 2, INK) + line('M17.5 28.5C20 33 28 33 30.5 28.5', INK, 2.4),
};
export const attrIcon = (id) => (LOOK_SHOWN ? (id === 'energy' ? clayPicture('drum') : moreIcon(id)) : picture('tkl-svg', ATTR_ART[id]()));

/** A treasure chest: 'shut', 'ready' (it glows) or 'open'. */
export const chestIcon = (state = 'shut') => clayPicture(state === 'open' ? 'chest-open' : 'chest');

/** Pieces of a wok (a broken one, with its ear) or of clothes (a cut of cloth with a button). */
export const pieceIcon = (slot) => clayPicture('p_' + slot);

const HOME_ART = {
  // a pin on the road: the fifteen venues
  road: () => line('M6 41C14 36 20 43 28 39S38 36 43 39', '#FFE1A0', 3.2, 'stroke-dasharray="5 4"') + shape('M24 37C15.5 26.5 11 21.5 11 15.5C11 8.5 16.8 4 24 4S37 8.5 37 15.5C37 21.5 32.500 26.5 24 37Z', RED, 2.4) + disc(24, 15.5, 5.2, CREAM, 2.2),
  // a folded street map with a flag
  map: () => shape('M4 12L17 7.5L31 12L44 7.5V37L31 41.5L17 37L4 41.5Z', '#FFF4DC', 2.4) + flat('M17 9.5L29.8 13.5V39L17 35Z', '#FFE1A0') + line('M9 32C14 24 20 33 25 24S36 25 38.5 16.5', RED, 2.6, 'stroke-dasharray="4 3.6"')
    + shape('M29 5V22', RED, 2.6) + shape('M29 5L41 9L29 13.5Z', RED, 2.2),
  // a day of the calendar
  daily: () => shape('M7 11H41A2.5 2.5 0 0 1 43.5 13.5V41A2.5 2.5 0 0 1 41 43.5H7A2.5 2.5 0 0 1 4.5 41V13.5A2.5 2.5 0 0 1 7 11Z', CREAM, 2.4) + flat('M6 12.5H42V20H6Z', RED) + line('M4.5 20.5H43.5', INK, 2.2)
    + line('M14 5.5V14M34 5.5V14', INK, 4.6) + line('M14 6V13M34 6V13', '#D9E3EA', 2) + line('M14.5 31.5L21.5 38L34 25.5', JADE, 4.6),
  // an album
  album: () => shape('M8 5H38A3 3 0 0 1 41 8V40A3 3 0 0 1 38 43H8Z', '#3C73C8', 2.4) + flat('M9.5 6.5H14V41.5H9.5Z', '#26508F') + shape(STAR(27.5, 24, 10.5), GOLD, 2) + line('M4.5 12H11M4.5 24H11M4.5 36H11', INK, 3),
  // a shopfront with an awning
  shop: () => shape('M8 20H40V43H8Z', '#FFE1A0', 2.4) + shape('M21 29H33V43H21Z', '#6B3A1E', 2.2) + shape('M11.5 27H18V35H11.5Z', '#9FDCFF', 2)
    + shape('M6 6H42L45 18C45 21.5 40 21.5 38 18.5C36.5 21.5 31 21.5 29 18.5C27.5 21.5 21 21.5 19.5 18.5C17.5 21.5 11.5 21.5 10 18.5C8 21.5 3 21.5 3 18Z', RED, 2.4) + flat('M14.5 7.5H20L19 17.5H10.8ZM28 7.5H33.5L37.2 17.5H29Z', CREAM),
  // the 头家's face under a paper hat
  hero: () => disc(24, 28, 15, '#F3B184', 2.4) + shape('M9.5 22C9 10 16 5 24 5S39 10 38.5 22C30 18.5 18 18.5 9.5 22Z', '#FFFDF3', 2.4) + line('M10 20C18 16.8 30 16.8 38 20', RED, 3) + dot(18.5, 29, 2, INK) + dot(29.5, 29, 2, INK)
    + line('M15 24.5L21 25M33 24.5L27 25', INK, 2.2) + line('M18 35.5C21 39 27 39 30 35.5', INK, 2.3),
  // a menu book
  recipes: () => shape('M24 11C19 7 12 6 5 6V38C12 38 19 39 24 43C29 39 36 38 43 38V6C36 6 29 7 24 11Z', CREAM, 2.4) + line('M24 11V42', INK, 2.2) + line('M10 14.5C13.5 14.8 16.5 15.5 19.5 17M10 21.5C13.5 21.8 16.5 22.5 19.5 24M38 14.5C34.5 14.8 31.5 15.5 28.5 17M38 21.5C34.5 21.8 31.5 22.5 28.5 24', RED, 2.4),
  friends: () => shape('M24 43.5C10 34.5 4 26.5 5.5 17.5C7 9.5 18 7 24 15.5C30 7 41 9.5 42.5 17.5C44 26.5 38 34.5 24 43.5Z', RED, 2.5) + flat('M10 17.5C11 13.5 14 12 17 12.5C14 14 12 17 12 21Z', '#FFB3AB'),
  tools: () => shape('M30 5L43 18L38 23L25 10ZM26 14L34 22L15 41C12.5 43.5 9.5 43.5 7 41S4.5 35.5 7 33Z', PURPLE, 2.4) + flat('M11 34L25.5 19.5L28 22L13 37Z', '#CDB0FF'),
};
/** 背包: a canvas knapsack with a pocket and a strap. */
export const packPicture = () => picture('tkl-svg', line('M17 11C17 3.500 31 3.500 31 11', INK, 5.4) + line('M17 11C17 4 31 4 31 11', '#8A5A2C', 2.4)
  + shape('M10 22C10 13 15 9 24 9S38 13 38 22V38A5 5 0 0 1 33 43H15A5 5 0 0 1 10 38Z', '#3DAE8B', 2.4) + shape('M10 25H6.500A2.500 2.500 0 0 0 4 27.500V36A2.500 2.500 0 0 0 6.500 38.500H10ZM38 25H41.500A2.500 2.500 0 0 1 44 27.500V36A2.500 2.500 0 0 1 41.500 38.500H38Z', '#2B8A6D', 2.2)
  + shape('M10.500 20C16 25.500 32 25.500 37.500 20C38 12.500 33 9 24 9S10 12.500 10.500 20Z', '#57CBA6', 2.2) + shape('M15.500 29H32.500V38.500H15.500Z', '#2B8A6D', 2.2) + shape('M21 21.500H27V28A3 3 0 0 1 21 28Z', GOLD, 2));
/** 邮箱: a red post box on its foot */
export const mailIcon = () => picture('tkl-svg', shape('M20.500 32H27.500V44H20.500Z', '#8A5A2C', 2.2) + shape('M5 33V18C5 11.500 9.500 8 15 8H33C38.500 8 43 11.500 43 18V33Z', RED, 2.4) + shape('M5 33V18C5 11.500 9.500 8 15 8S25 11.500 25 18V33Z', '#F4685F', 2.4)
  + line('M10.500 20H19.500', INK, 3) + shape('M33 21V12.500H40V17H35.500', GOLD, 2));
/** 终身卡: a golden card with a cook's hat on it */
export const passIcon = () => picture('tkl-svg', shape('M8 9H40A4 4 0 0 1 44 13V37A4 4 0 0 1 40 41H8A4 4 0 0 1 4 37V13A4 4 0 0 1 8 9Z', '#2B211B', 2.4) + `<path d="M9 11.800H39A2.200 2.200 0 0 1 41.200 14V36A2.200 2.200 0 0 1 39 38.200H9A2.200 2.200 0 0 1 6.800 36V14A2.200 2.200 0 0 1 9 11.800Z" fill="none" stroke="#F0C050" stroke-width="1.800"/>`
  + flat('M17 27C12 26 12 19 17 18.300C18 13.800 22.500 13.300 24 16C25.500 13.300 30 13.800 31 18.300C36 19 36 26 31 27L30.300 30.500H17.700Z', '#FFD66B') + flat('M17.500 32.200H30.500V35H17.500Z', '#FFD66B'));
/** 月卡: the red card, a moon on it */
export const monthIcon = () => picture('tkl-svg', shape('M8 9H40A4 4 0 0 1 44 13V37A4 4 0 0 1 40 41H8A4 4 0 0 1 4 37V13A4 4 0 0 1 8 9Z', '#B4231C', 2.4) + `<path d="M9 11.800H39A2.200 2.200 0 0 1 41.200 14V36A2.200 2.200 0 0 1 39 38.200H9A2.200 2.200 0 0 1 6.800 36V14A2.200 2.200 0 0 1 9 11.800Z" fill="none" stroke="#F0C050" stroke-width="1.800"/>`
  + flat('M27.500 14.500A10.800 10.800 0 1 0 34 29A9.200 9.200 0 0 1 27.500 14.500Z', '#FFD66B'));
/** 扫荡: a broom over the coins of a level */
/** 小抄: a note with the blue steps 1, 2, 3. */
export const sheetIcon = () => (LOOK_SHOWN && moreIcon('sheet')) || picture('tkl-svg', shape('M9 5H33L40 12V43H9Z', '#FFF4DC', 2.4) + shape('M33 5V12H40Z', '#EAD9B0', 1.8)
  + [14.5, 24.5, 34.5].map((y, i) => disc(16.500, y, 4.300, '#1E78E6', 0) + line(`M25 ${y}H${[33, 35, 31][i]}`, INK, 2.200)).join('')
  + line('M15.700 12.700L16.900 12.100V17M15 23.200C15.600 21.700 18.200 22 17.900 23.700C17.700 24.900 16.200 25.500 15 26.900H18.200M15.100 32.400H18L16.400 34.300C18.800 34.300 18.600 37.300 16.300 37.100C15.700 37.050 15.200 36.800 14.900 36.400', '#fff', 1.250));
export const sweepIcon = () => (LOOK_SHOWN && moreIcon('broom')) || picture('tkl-svg', `<g transform="rotate(38 24 24)">${shape('M21.500 -1H26.500V22H21.500Z', '#B97B3E', 2.2)}${shape('M17 21H31V27H17Z', RED, 2.2)}${shape('M16.500 27H31.500L35.500 44H12.500Z', GOLD, 2.4)}${line('M20 31L18.500 43M24 31V43M28 31L29.500 43', INK, 1.7)}</g>` + shape(STAR(37, 36, 7.500), '#FFE48A', 2));
/** 收钱: an open till with coins */
export const cashIcon = () => picture('tkl-svg', disc(17, 15, 8, GOLD, 2.2) + disc(31, 15, 8, GOLD, 2.2) + disc(24, 10.500, 8, '#FFE08A', 2.2) + shape('M5 21H43V42H5Z', JADE, 2.4) + shape('M3 18.500H45V26H3Z', '#57CBA6', 2.4) + disc(24, 34, 4.600, CREAM, 2));
/** 开张礼: a red present with a yellow ribbon */
export const presentIcon = () => picture('tkl-svg', shape('M7 22H41V43H7Z', RED, 2.4) + shape('M4 14H44V23H4Z', '#F4685F', 2.4) + shape('M20 14H28V43H20Z', GOLD, 2.2) + shape('M24 14C16 14 11.500 11 13 7S21.500 5.500 24 14C26.500 5.500 33.500 3 35 7S32 14 24 14Z', GOLD, 2.3));
/** 食材卡: two cards, a leaf on the upper one. */
export const cardIcon = () => picture('tkl-svg', `<g transform="rotate(-13 24 24)">${shape('M8 9H29V38H8Z', '#F2B46A', 2.4)}</g>` + shape('M18 9.500H41V42H18Z', CREAM, 2.4)
  + shape('M29.500 34C22 30 22.500 21.500 32.500 17.500C38.500 24.500 37 32 29.500 34Z', JADE, 2.2) + line('M29.500 35.500C29.500 29 30.500 25 32.500 21.500', INK, 1.6));
/** map | daily | album | shop | hero | recipes | friends | tools */
export const homeIcon = (id) => (LOOK_SHOWN && (id === 'hero' || id === 'shop') ? clayPicture(id === 'hero' ? 'hat' : 'shop') : picture('tkl-svg', HOME_ART[id]()));

/* ------------------------------------------------- staff and building materials */

/** The colour of a grade of staff, white to gold: the band of the hat, the edge of the card. */
export const JOKER_COLOUR = '#B99BEA', JOKER_GOLD = '#F2B632';
export const GRADE_COLOURS = CREW_SHOWN ? ['#F1EDE4', '#86DBB2', '#8CC0F4', '#B99BEA', '#F2A100', '#E0483C'] : ['#E4DED0', '#7FD9AE', '#FFD24A', '#F58A7C', '#F2A100', '#E0483C'];
/** A cook's hat with the red band: somebody from the kitchen, nobody knows who yet. */
export const hatIcon = () => picture('tkl-svg', shape('M12.500 28C5 26.500 4 14.500 12.500 13C14 5.500 21.500 4 24 8.500C26.500 4 34 5.500 35.500 13C44 14.500 43 26.500 35.500 28Z', '#FFFDF3', 2.4) + line('M19 20V27M24 18V27M29 20V27', '#D9CFBC', 1.8, 'stroke-linecap="round"') + shape('M11.500 27H36.500V38.500H11.500Z', RED, 2.4));
// assets/staff/high.webp: seven in a row; the twelve as SS, the hidden six as S, as SS, and all eighteen in what an SS wears from the fifth star on
const HIGH = { wide: 7, tall: 6, robe: 5 }, EMPTY = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='208' height='208'/%3E";
const highCell = ({ grade, face, up = 0 }) => (grade < 5 ? face : up >= HIGH.robe ? 24 + face : face < 12 ? face : face + 6);
/** A member of staff, head and shoulders (assets/staff, drawn by dev/staff): the people as in staff.js FACES, each in the clothes of his grade. */
export function staffIcon({ grade, face, up }) {
  const pic = document.createElement('img'), high = grade > 4 || face >= 12;
  Object.assign(pic, { className: 'tk-icon tkl-staff', src: high ? EMPTY : `assets/staff/${face}-${grade}.webp`, alt: '', draggable: false });
  if (high) { const at = highCell({ grade, face, up }); Object.assign(pic.style, { backgroundImage: 'url(assets/staff/high.webp)', backgroundSize: `${HIGH.wide * 100}% ${HIGH.tall * 100}%`, backgroundPosition: `${((at % HIGH.wide) / (HIGH.wide - 1)) * 100}% ${(Math.floor(at / HIGH.wide) / (HIGH.tall - 1)) * 100}%` }); }
  return pic;
}
/** The light of his own an SS has from the third star on, by face: around him on his page, behind his 拿手菜 in 外卖守店. */
export const LIGHTS = ['#FF7A2E', '#FF9AD0', '#FFC83A', '#E58CFF', '#9FE08A', '#FFD34D', '#5CC4F2', '#8FB6FF', '#FFF0A0', '#FF8A5A', '#FFB03C', '#8DE0A0', '#FFD34D', '#E0A060', '#FF8A2E', '#FF5A3C', '#C8E05A', '#FF4A2E'];
/** The same one large, for a page of his own: what the style of the element is that shows him. */
export function staffLarge({ grade, face, up = 0 }) {
  const [sheet, wide, tall, at] = grade > 4 && up >= HIGH.robe ? ['gods-s5', 6, 3, face] : face >= 12 ? ['gods-hid', 4, 3, face - 12 + (grade > 4 ? 6 : 0)] : [grade > 4 ? 'gods-ss' : 'gods', 4, 3, face];
  return { 'background-image': `url(assets/staff/${sheet}.webp)`, 'background-size': `${wide * 100}% ${tall * 100}%`, 'background-position': `${((at % wide) / (wide - 1)) * 100}% ${(Math.floor(at / wide) / (tall - 1)) * 100}%` };
}

/** 阿嬷 (game/grandma.js), who has no grade. */
export function amaIcon() {
  const pic = document.createElement('img');
  Object.assign(pic, { className: 'tk-icon tkl-staff', src: 'assets/staff/ama.webp', alt: '', draggable: false });
  return pic;
}

/** 小丑卡: the jester (assets/staff) on a card of the colour of its grade; the one for the 厨神 is dressed in gold and wears a crown. */
export function jokerIcon(id = 'jokerA') {
  const pic = document.createElement('img');
  Object.assign(pic, { className: 'tk-icon tkl-joker', src: `assets/staff/${id === 'jokerS' ? 'jokerS' : 'joker'}.webp`, alt: '', draggable: false });
  pic.style.setProperty('--grade', id === 'jokerS' ? JOKER_GOLD : JOKER_COLOUR);
  return pic;
}
const CLAY_STOCK = { brick: 'm_brick', wood: 'm_wood', tile: 'm_tile', neon: 'm_neon', nest: 'e_nest', hire: 'hire', hireTop: 'hiretop', shardTicket: 'shardticket', bagTicket: 'fubag', hammer: 'hammer', scroll: 'scroll', token: 'token', ember: 'ember' };
export const stockIcon = (id) => (id === 'jokerA' || id === 'jokerS' ? jokerIcon(id) : clayPicture(CLAY_STOCK[id]));

/** 经营: a clipboard with ticks. */
export const manageIcon = () => (LOOK_SHOWN && moreIcon('board')) || picture('tkl-svg', shape('M9 8H39A2.500 2.500 0 0 1 41.500 10.500V41A2.500 2.500 0 0 1 39 43.500H9A2.500 2.500 0 0 1 6.500 41V10.500A2.500 2.500 0 0 1 9 8Z', '#FFF4DC', 2.4) + shape('M17 4.500H31V11.500H17Z', GOLD, 2.2)
  + line('M12.500 20L15.500 23L20.500 17M12.500 31L15.500 34L20.500 28', JADE, 2.8, 'stroke-linecap="round" stroke-linejoin="round"') + line('M25 20.500H35.500M25 31.500H35.500', INK, 2.4, 'stroke-linecap="round"'));
