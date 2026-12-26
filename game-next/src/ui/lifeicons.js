// The pictures of the home page and its sheets, in the style of skillicons.js: 48 x 48, a dark ink
// outline, flat colours. Each call builds a new element; its size is --tk-icon.
import { CREW_SHOWN } from '../upcoming.js';
import { picture, shape, flat, line, disc, dot, STAR, INK, CREAM, GOLD, RED } from './skillicons.js';

const JADE = '#1FA67A', PURPLE = '#8A56DB';
/** One colour per attribute, for bars and tags. */
export const ATTR_COLOURS = { strength: '#E5342B', agility: '#2FA8E6', craft: '#FF9F1C', energy: '#1FA67A', charm: '#E0559B' };

const BOLT = 'M27.5 3L9 27.5H21.5L18.5 45L39 19H26.5Z';
/** 体力 */
export const staminaIcon = () => picture('tkl-svg', shape(BOLT, '#5BE08A', 2.6) + flat('M25 8.5L14 24.5H18.5L27 9Z', '#D9FFE4') + flat('M22 42L36 21.5H31L22.8 33Z', '#1FA65A'));
/** 钻石: a cut stone seen from the side */
export const gemIcon = () => picture('tkl-svg',
  shape('M14 7H34L45 19L24 43L3 19Z', '#36C5F4', 2.6) + flat('M14 7H34L29.5 19H18.5Z', '#B8F0FF') + flat('M3 19H18.5L24 43Z', '#1E9BD6') + flat('M45 19H29.5L24 43Z', '#1784C0')
  + flat('M18.5 19H29.5L24 43Z', '#5AD6FF') + line('M3 19H45M14 7L18.5 19L24 43M34 7L29.5 19L24 43', INK, 1.6) + line('M9.5 15.5L15 9.5', '#FFFFFF', 2.2));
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
  // a full battery of green
  energy: () => shape('M11 11H37A4 4 0 0 1 41 15V41A4 4 0 0 1 37 45H11A4 4 0 0 1 7 41V15A4 4 0 0 1 11 11Z', '#EFFFF4', 2.4) + shape('M18 4.5H30V11H18Z', '#9DB3A6', 2.2)
    + flat('M10.5 23H37.5V38.5A3 3 0 0 1 34.5 41.5H13.5A3 3 0 0 1 10.5 38.5Z', JADE) + shape('M26.5 15L16 29.5H23L21 40L32.5 25H25.5Z', GOLD, 1.9),
  // a heart with a smile
  charm: () => shape('M24 43.5C10 34.5 4 26.5 5.5 17.5C7 9.5 18 7 24 15.5C30 7 41 9.5 42.5 17.5C44 26.5 38 34.5 24 43.5Z', '#FF7FB4', 2.5)
    + flat('M10 17.5C11 13.5 14 12 17 12.5C14 14 12 17 12 21Z', '#FFD3E5') + dot(18.5, 23, 2, INK) + dot(29.5, 23, 2, INK) + line('M17.5 28.5C20 33 28 33 30.5 28.5', INK, 2.4),
};
export const attrIcon = (id) => picture('tkl-svg', ATTR_ART[id]());

/** A treasure chest: 'shut', 'ready' (it glows) or 'open'. */
export function chestIcon(state = 'shut') {
  const body = shape('M6 25H42V41A2.5 2.5 0 0 1 39.5 43.5H8.5A2.5 2.5 0 0 1 6 41Z', '#B5651D', 2.4) + line('M14.5 26V42.5M33.5 26V42.5', GOLD, 3);
  if (state === 'open') {
    return picture('tkl-svg', shape('M6 25L9 8.5C9.4 6.5 11 5.5 13 5.5H35C37 5.5 38.6 6.5 39 8.5L42 25Z', '#7A3E10', 2.4) + flat('M10 24L12 11.5H36L38 24Z', '#4A2408')
      + flat('M12 24.5L17 17L22 21L26 15.5L31 21L36 18.5L37 24.5Z', GOLD) + body);
  }
  return picture('tkl-svg' + (state === 'ready' ? ' is-ready' : ''), shape('M6 25V17.5C6 10 11 6 17 6H31C37 6 42 10 42 17.5V25Z', '#D07A28', 2.4) + line('M14.5 7V24M33.5 7V24', GOLD, 3) + body
    + shape('M20 20.5H28V30.5A4 4 0 0 1 20 30.5Z', GOLD, 2.2) + dot(24, 26, 1.7, INK));
}

/** Pieces of a wok or of clothes. */
export const pieceIcon = (slot) => picture('tkl-svg', shape('M11 6L30 3.5L44 16L40 36L22 45L5 33L4 18Z', slot === 'wok' ? '#FFB86B' : '#D9A6FF', 2.5) + flat('M11 8.5L29 6L20 16L7.5 19Z', 'rgba(255,255,255,0.65)')
  + (slot === 'wok'
    ? shape('M13 21H35C34.5 30 30.5 34 24 34S13.5 30 13 21Z', '#4A4F57', 2) + line('M10 21H38', INK, 3) + line('M36 21L41.5 18', INK, 3)
    : shape('M17.5 14L21 12.5C22 15.5 26 15.5 27 12.5L30.5 14L36 20.5L32 24L30 22V35H18V22L16 24L12 20.5Z', RED, 2)));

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
export const sheetIcon = () => picture('tkl-svg', shape('M9 5H33L40 12V43H9Z', '#FFF4DC', 2.4) + shape('M33 5V12H40Z', '#EAD9B0', 1.8)
  + [14.5, 24.5, 34.5].map((y, i) => disc(16.500, y, 4.300, '#1E78E6', 0) + line(`M25 ${y}H${[33, 35, 31][i]}`, INK, 2.200)).join('')
  + line('M15.700 12.700L16.900 12.100V17M15 23.200C15.600 21.700 18.200 22 17.900 23.700C17.700 24.900 16.200 25.500 15 26.900H18.200M15.100 32.400H18L16.400 34.300C18.800 34.300 18.600 37.300 16.300 37.100C15.700 37.050 15.200 36.800 14.900 36.400', '#fff', 1.250));
export const sweepIcon = () => picture('tkl-svg', `<g transform="rotate(38 24 24)">${shape('M21.500 -1H26.500V22H21.500Z', '#B97B3E', 2.2)}${shape('M17 21H31V27H17Z', RED, 2.2)}${shape('M16.500 27H31.500L35.500 44H12.500Z', GOLD, 2.4)}${line('M20 31L18.500 43M24 31V43M28 31L29.500 43', INK, 1.7)}</g>` + shape(STAR(37, 36, 7.500), '#FFE48A', 2));
/** 收钱: an open till with coins */
export const cashIcon = () => picture('tkl-svg', disc(17, 15, 8, GOLD, 2.2) + disc(31, 15, 8, GOLD, 2.2) + disc(24, 10.500, 8, '#FFE08A', 2.2) + shape('M5 21H43V42H5Z', JADE, 2.4) + shape('M3 18.500H45V26H3Z', '#57CBA6', 2.4) + disc(24, 34, 4.600, CREAM, 2));
/** 开张礼: a red present with a yellow ribbon */
export const presentIcon = () => picture('tkl-svg', shape('M7 22H41V43H7Z', RED, 2.4) + shape('M4 14H44V23H4Z', '#F4685F', 2.4) + shape('M20 14H28V43H20Z', GOLD, 2.2) + shape('M24 14C16 14 11.500 11 13 7S21.500 5.500 24 14C26.500 5.500 33.500 3 35 7S32 14 24 14Z', GOLD, 2.3));
/** 食材卡: two cards, a leaf on the upper one. */
export const cardIcon = () => picture('tkl-svg', `<g transform="rotate(-13 24 24)">${shape('M8 9H29V38H8Z', '#F2B46A', 2.4)}</g>` + shape('M18 9.500H41V42H18Z', CREAM, 2.4)
  + shape('M29.500 34C22 30 22.500 21.500 32.500 17.500C38.500 24.500 37 32 29.500 34Z', JADE, 2.2) + line('M29.500 35.500C29.500 29 30.500 25 32.500 21.500', INK, 1.6));
/** map | daily | album | shop | hero | recipes | friends | tools */
export const homeIcon = (id) => picture('tkl-svg', HOME_ART[id]());

/* ------------------------------------------------- staff and building materials */

/** The colour of a grade of staff, white to gold: the band of the hat, the edge of the card. */
export const JOKER_COLOUR = '#B99BEA';
export const GRADE_COLOURS = CREW_SHOWN ? ['#F1EDE4', '#86DBB2', '#8CC0F4', '#B99BEA', '#F2A100'] : ['#E4DED0', '#7FD9AE', '#FFD24A', '#F58A7C', '#F2A100'];
/** A cook's hat with the red band: somebody from the kitchen, nobody knows who yet. */
export const hatIcon = () => picture('tkl-svg', shape('M12.500 28C5 26.500 4 14.500 12.500 13C14 5.500 21.500 4 24 8.500C26.500 4 34 5.500 35.500 13C44 14.500 43 26.500 35.500 28Z', '#FFFDF3', 2.4) + line('M19 20V27M24 18V27M29 20V27', '#D9CFBC', 1.8, 'stroke-linecap="round"') + shape('M11.500 27H36.500V38.500H11.500Z', RED, 2.4));
/** A member of staff, head and shoulders (assets/staff, drawn by dev/staff): twelve people as in STAFF_NAMES, each in the clothes of the five grades. */
export function staffIcon({ grade, face }) {
  const pic = document.createElement('img');
  Object.assign(pic, { className: 'tk-icon tkl-staff' + (grade === 4 ? ' is-s' : ''), src: `assets/staff/${face % 12}-${grade}.webp`, alt: '', draggable: false });
  return pic;
}

const STOCK_ART = {
  // 砖头: three courses of red brick
  brick: () => shape('M5 12H43V38H5Z', '#D2603A', 2.4) + line('M5 20.7H43M5 29.300H43M17 12V20.7M31 12V20.7M11 20.7V29.300M24 20.7V29.300M37 20.7V29.300M17 29.300V38M31 29.300V38', INK, 1.8),
  // 木料: two planks, one across the other
  wood: () => `<g transform="rotate(-20 24 24)">${shape('M4 14H44V22.500H4Z', '#D9A45B', 2.4)}${line('M10 18.2H21M27 18.2H38', '#A86B35', 1.6)}</g><g transform="rotate(16 24 28)">${shape('M4 25H44V33.500H4Z', '#B97B3E', 2.4)}${line('M9 29.200H19M30 29.200H39', '#7A4A22', 1.6)}</g>`,
  // 瓦片: a curved roof tile on its row
  tile: () => shape('M5 31C5 19.500 13.500 11 24 11S43 19.500 43 31Z', '#C8553D', 2.4) + line('M14.500 31C14.500 24.500 18.700 19.500 24 19.500S33.500 24.500 33.500 31', INK, 2) + shape('M3 31H45V38.500H3Z', '#8E3526', 2.4),
  // 霓虹灯: a sign board with glowing tubes
  neon: () => shape('M9 8H39A3 3 0 0 1 42 11V31A3 3 0 0 1 39 34H9A3 3 0 0 1 6 31V11A3 3 0 0 1 9 8Z', '#2A1B4D', 2.4) + line('M13.500 27V15L19.500 27V15', '#FF5FA2', 2.8, 'stroke-linecap="round" stroke-linejoin="round"')
    + line('M25 15H33M25 21H31M25 27H33M25 15V27', '#5BE0E6', 2.8, 'stroke-linecap="round"') + line('M17 34V42M31 34V42', INK, 2.4),
  // 燕窝: a pale nest of threads in a blue bowl
  nest: () => shape('M9 23C9 13.500 15.500 8 24 8S39 13.500 39 23Z', '#FFF4DC', 2.4) + line('M13 20C17 12.500 23 11.500 28 13M16 22C20 15.500 28 14.500 35 19.500M22 22C26 18.500 31 18.500 35.500 22.500', '#D8B878', 1.9, 'stroke-linecap="round"')
    + shape('M4.500 22.500H43.500C43.500 33 36.500 39.500 24 39.500S4.500 33 4.500 22.500Z', '#3C73C8', 2.4) + flat('M7.500 25H40.500C40.200 26.700 39.700 28.200 39 29.500H9C8.300 28.200 7.800 26.700 7.500 25Z', '#7FAEEE') + shape('M16.500 39H31.500V43.500H16.500Z', '#26508F', 2.2),
};
/** 小丑卡: the jester (assets/staff) on a card of the colour of its grade. */
export function jokerIcon() {
  const pic = document.createElement('img');
  Object.assign(pic, { className: 'tk-icon tkl-joker', src: 'assets/staff/joker.webp', alt: '', draggable: false });
  pic.style.setProperty('--grade', JOKER_COLOUR);
  return pic;
}
export const stockIcon = (id) => (id === 'jokerA' ? jokerIcon() : picture('tkl-svg', STOCK_ART[id]()));
/** 建材包: a wooden crate. */
export const crateIcon = () => picture('tkl-svg', shape('M5 15H43V41H5Z', '#D9A45B', 2.4) + line('M5 23.700H43M5 32.300H43', '#A86B35', 2) + shape('M5 15L11 8H37L43 15Z', '#EBC078', 2.4)
  + shape('M19 20H29V36H19Z', '#B97B3E', 2) + line('M24 20V36', INK, 1.6));
/** 经营: a clipboard with ticks. */
export const manageIcon = () => picture('tkl-svg', shape('M9 8H39A2.500 2.500 0 0 1 41.500 10.500V41A2.500 2.500 0 0 1 39 43.500H9A2.500 2.500 0 0 1 6.500 41V10.500A2.500 2.500 0 0 1 9 8Z', '#FFF4DC', 2.4) + shape('M17 4.500H31V11.500H17Z', GOLD, 2.2)
  + line('M12.500 20L15.500 23L20.500 17M12.500 31L15.500 34L20.500 28', JADE, 2.8, 'stroke-linecap="round" stroke-linejoin="round"') + line('M25 20.500H35.500M25 31.500H35.500', INK, 2.4, 'stroke-linecap="round"'));
