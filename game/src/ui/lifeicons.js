// The pictures of the home page and its sheets, in the style of skillicons.js: 48 x 48, a dark ink
// outline, flat colours. Each call builds a new element; its size is --tk-icon.
import { picture, shape, flat, line, disc, dot, STAR, INK, CREAM, GOLD, RED } from './skillicons.js';

const JADE = '#1FA67A', PURPLE = '#8A56DB';
/** One colour per attribute, for bars and tags. */
export const ATTR_COLOURS = { strength: '#E5342B', agility: '#2FA8E6', craft: '#FF9F1C', energy: '#1FA67A', charm: '#E0559B' };

const BOLT = 'M27.5 3L9 27.5H21.5L18.5 45L39 19H26.5Z';
/** 体力 */
export const staminaIcon = () => picture('tkl-svg', shape(BOLT, '#5BE08A', 2.6) + flat('M25 8.5L14 24.5H18.5L27 9Z', '#D9FFE4') + flat('M22 42L36 21.5H31L22.8 33Z', '#1FA65A'));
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
/** map | daily | album | shop | hero | recipes | friends | tools */
export const homeIcon = (id) => picture('tkl-svg', HOME_ART[id]());
