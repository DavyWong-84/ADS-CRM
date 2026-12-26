// 大关地图: the road of all fifteen venues. On top Malaysia by night with a pin for each of them, below
// it the same road as a list. The first four are one shop that grows in the player's home town, 「老街」;
// the others are the venues still to come (game/coming.js), to be seen but not entered. A pin and its card
// belong together: tapping one lights the other, and while the list is scrolled the lit pin travels along.
import { h, glyph, svgEl, prefersLessMotion } from './dom.js';
import { iconButton } from './parts.js';
import { builtStageIds, starsIn } from './venues.js';
import { roundsDone, levelNumber } from '../game/growth.js';
import { picture, shape, flat, line, disc, dot, INK, CREAM, GOLD, RED } from './skillicons.js';
import { personPicture, bar } from './lifeparts.js';
import { homeIcon } from './lifeicons.js';
import { TOWN } from './townplan.js';
import { t } from '../lang/lang.js';

/* --------------------------------------------------------------- emblems */
// One small picture for each venue still to come, on the 48 x 48 grid of skillicons.js.
const cord = (d, colour, width) => line(d, INK, width + 2.6) + line(d, colour, width);
const turn = (angle, cx, cy, body) => `<g transform="rotate(${angle} ${cx} ${cy})">${body}</g>`;
const oval = (cx, cy, rx, ry, fill, edge = 2.2) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"` + (edge ? ` stroke="${INK}" stroke-width="${edge}"/>` : '/>');
const steam = (d) => line(d, 'rgba(255, 244, 220, 0.85)', 2.4);

const satay = (angle) => turn(angle, 24, 44, line('M24 40V3', INK, 4) + line('M24 40V3.6', '#F0CE8E', 1.9)
  + [5.5, 12.5, 19.5].map((y, i) => shape(`M19.8 ${y + 1}C19.5 ${y - 1} 28.5 ${y - 1.4} 28.4 ${y + 1}L28 ${y + 5}C27.6 ${y + 7} 20.4 ${y + 7} 20 ${y + 5}Z`, ['#D98032', '#C4662A', '#D98032'][i], 1.9) + line(`M22 ${y + 4.4}L26 ${y + 1.4}`, '#7A3512', 1.5)).join(''));

const EMBLEMS = {
  // three sticks of satay over charcoal
  alor: () => satay(-27) + satay(27) + satay(0) + flat('M12 34C10 29 14.5 28.5 13.5 24C18 26.5 17 30 19.5 30.5C21 28 23.5 27.5 23.5 24C28 27 26.5 30 29.5 30.5C31 28.5 33.5 28 33.5 24.5C38 28 37 31 36 34Z', '#FF8A1E')
    + flat('M17 34C16 31 18.5 31 18.5 29C21 30.5 21 32 23 32.5C24.5 31 25.5 30.5 25.5 28.5C28.5 30.5 28 32 31 34Z', '#FFD95A') + shape('M4.5 33.5H43.5L39.5 43.5H8.5Z', '#5E6377') + flat('M8 35.4H40L39.3 37.3H8.7Z', '#FF7A3C') + line('M15 40.5H33', '#3E4254', 2),
  // poached chicken and bean sprouts
  ipoh: () => steam('M17 11C14 8 19 6 17 2.8M25 9C22 6 27 4 25 1M33 11C30 8 35 6 33 2.8') + oval(24, 33.5, 21.5, 10.5, '#7CC1E8') + oval(24, 32, 21.5, 10.5, CREAM) + oval(24, 31.5, 16.5, 7, '#E7D3A4', 0)
    + ['M8 27C12 21 16 24 20 20', 'M7.5 31C12 26 17 29 22 24.5', 'M10 34.5C14 30 18 33.5 23 29.5', 'M13 22.5C16 18.5 19 21 22 17.5'].map((d) => cord(d, '#FFFBEC', 1.9)).join('') + [[20.6, 19.4], [22.6, 24], [23.4, 29], [22.4, 17]].map(([x, y]) => disc(x, y, 1.9, '#F2C53A', 1.3)).join('')
    + [0, 1, 2].map((i) => shape(`M${25.5 + i * 5} ${21.5 + i * 2.2}C${27 + i * 5} ${17.8 + i * 2.2} ${32 + i * 5} ${17.6 + i * 2.2} ${33 + i * 3.6} ${21 + i * 2.4}L${30.6 + i * 3.8} ${32.5 + i * 0.8}L${25 + i * 4.4} ${33 + i}Z`, '#FFF1C9', 1.9) + line(`M${26.6 + i * 5} ${21.6 + i * 2.2}C${28 + i * 5} ${19.8 + i * 2.2} ${31 + i * 5} ${19.8 + i * 2.2} ${31.6 + i * 3.8} ${21.8 + i * 2.4}`, '#F0A92E', 2.1)).join('') + dot(16, 35.5, 1.4, '#3FA34D') + dot(27, 37, 1.4, '#3FA34D') + dot(21.5, 36.6, 1.2, RED),
  // a bowl of cendol
  penang: () => shape('M9 23C9 12 15.5 6.5 24 6.5S39 12 39 23Z', '#F3FBFF') + flat('M13 20C14 13.5 18 10 23 9.6C19 13 17.5 16.5 17 21Z', '#fff') + shape('M20 6.6C25 5 32.5 8.5 35.5 14C36.5 17 34 18.5 33 15.8C32.2 19.6 29 19.3 29 15.5C28 21 23.6 20.6 24.4 15.4C24.8 12 22.5 12.4 21.6 14C20 15.6 18 13.6 18.6 11C19 9 19 7.4 20 6.6Z', '#8E4A1C', 1.8)
    + ['M11.5 22.5C14 17.5 17 23.5 20 19', 'M20 23.5C22 19 25.5 24.5 28.5 20.5', 'M29 23.5C31.5 20 34 23.5 37 19.5'].map((d) => cord(d, '#54C868', 2.5)).join('') + disc(15.6, 24, 2.1, '#A82A36', 1.4) + disc(25, 24, 2.1, '#A82A36', 1.4) + disc(33.4, 24.2, 2.1, '#A82A36', 1.4)
    + shape('M5 24.5H43C42.4 35 35.5 42.5 24 42.5S5.6 35 5 24.5Z', '#FFF9EC') + line('M8.4 31C17 35 31 35 39.6 31', '#2E7FBF', 2.4) + dot(16, 38, 1.4, '#2E7FBF') + dot(24, 39.2, 1.4, '#2E7FBF') + dot(32, 38, 1.4, '#2E7FBF') + shape('M17 42H31L29.5 45.6H18.5Z', '#D9E6EE', 2),
  // rice rolled into balls
  melaka: () => steam('M15 8.5C12.6 6 17 4.4 15 1.8M33 8.5C30.6 6 35 4.4 33 1.8') + oval(24, 36, 21.5, 8.5, '#3E9C78') + oval(24, 34.4, 21.5, 8.5, '#BFE8CF') + [[24, 13.6], [16.5, 21.6], [31.5, 21.6], [9.8, 30], [24, 30.4], [38.2, 30]].map(([x, y]) => disc(x, y, 7.3, '#FFE7A6', 2) + flat(`M${x - 4.6} ${y - 0.6}C${x - 4.4} ${y - 4} ${x - 1.4} ${y - 5.4} ${x + 1} ${y - 5}C${x - 1.6} ${y - 3.8} ${x - 2.8} ${y - 2.4} ${x - 4.6} ${y - 0.6}Z`, '#FFFBEC') + line(`M${x + 1.6} ${y + 1.6}l1.8 -.7M${x - 1.6} ${y + 3.6}l1.8 .5M${x + 0.6} ${y - 1.6}l1.7 .3`, '#E0AE55', 1.3)).join('')
    + shape('M15 38.5C15 35.5 33 35.5 33 38.5C33 43.5 28.5 45.6 24 45.6S15 43.5 15 38.5Z', '#FFF9EC', 2) + oval(24, 38.4, 7, 1.9, '#E5452B', 0),
  // a crab on a house on stilts
  ketam: () => line('M10 32V46M24 34V46M38 32V46', INK, 5) + line('M10 32V45M24 34V45M38 32V45', '#B8793F', 2.4) + shape('M3.5 29.5H44.5V34.5H3.5Z', '#D59A56', 2) + line('M12 32H20M28 32H37', '#A5682F', 1.4) + flat('M2 41.5C6 39 9 44 13 41.5S20 39 24 41.5S31 44 35 41.5S42 39 46 41.5V47H2Z', '#3F8FD0') + line('M3 41.7C6 39.6 9 44 13 41.7S20 39.5 24 41.7S31 44 35 41.7S42 39.6 45 41.7', '#A9E0FF', 1.8)
    + cord('M13 24.5L7.5 28.4M14.6 27L11 30M35 24.5L40.5 28.4M33.4 27L37 30', '#E5432F', 2) + line('M19.5 13V9.6M28.5 13V9.6', INK, 2.4) + disc(19.5, 8.4, 2.9, '#fff', 1.7) + disc(28.5, 8.4, 2.9, '#fff', 1.7) + dot(20, 8.7, 1.3, INK) + dot(28, 8.7, 1.3, INK)
    + cord('M13 19C9.5 18.5 8 16.5 8 14M35 19C38.5 18.5 40 16.5 40 14', '#E5432F', 2.6) + shape('M8.6 15C3.4 14.4 1.6 8.6 5 4.2C5.6 6.6 6.6 7.8 8 8.4C8.2 6.4 9.4 4.4 11.8 3.6C14.4 8.6 13 14 8.6 15Z', '#F2553D', 2) + shape('M39.4 15C44.6 14.4 46.4 8.6 43 4.2C42.4 6.6 41.4 7.8 40 8.4C39.8 6.4 38.6 4.4 36.2 3.6C33.6 8.6 35 14 39.4 15Z', '#F2553D', 2)
    + shape('M11 20.5C11 14.5 17 12 24 12S37 14.5 37 20.5C37 26.5 31 30.4 24 30.4S11 26.5 11 20.5Z', '#F2553D', 2.2) + flat('M14.5 18.6C16 15.4 19.6 14.2 23.6 14.2C19.8 15.6 17.6 17.6 16.6 20.6Z', '#FF9C80') + line('M20.4 23.4C22 25.2 26 25.2 27.6 23.4', INK, 1.9),
  // the bare teeth of the mountain over the clouds
  gaya: () => disc(36, 11.5, 6.4, '#FFE08A', 2) + shape('M2.5 38L10 25L13.4 21.4L15 15.4L17.6 17.4L19 11.6L21.6 13.6L23.6 8.6L26 12.6L28.4 11.4L30.4 17L33 16.4L35 22L39 26.6L45.5 38Z', '#7F86B8') + flat('M23.6 10.6L25.6 14.4L28 13.4L29.8 18.8L32.4 18.4L34 23L38 27.8L43 36.6H28L25 29L26.6 23.4L23.4 18.8Z', '#575E94')
    + line('M15.8 18.6L14.6 25M20 14.6L18.8 22M24 12.6L23.4 18.6', '#C9CEEE', 1.7) + flat('M4 30.6C6 27.4 10 27.8 11.6 30C14 27 19 27.4 20.4 30.4C23 28 28 28.4 29.4 31C32 28.8 36.6 29.2 38 31.6C41 29.6 44.6 31.4 45 34L44 37H4Z', '#F4F2FF')
    + shape('M1.8 45C3 37.6 9.6 34.6 15 37.4C18.6 33.2 27 33.4 30 37.6C35.4 34 44.6 37 46.2 45Z', '#3F9A5C') + line('M10 41.6L12 39L14 41.6M22 41L24.4 38L26.8 41M35 42L37 39.4L39 42', '#1F6B45', 1.9),
  // dry noodles with roast pork
  kuching: () => cord('M31 21L45 5.4M27.6 19L40.4 3', '#C5703A', 2) + shape('M8 24C8 15 15 11.4 24 11.4S40 15 40 24Z', '#FFD972') + line('M11.6 21C15 15.4 19 21 22 16.4S29 20.6 32 16.8M12.4 24.4C16 19.6 20 25 24 20.4S32 24.6 36.6 20.4M17.6 14.8C20.6 12.8 24 15.4 27 13.4', '#D99A2B', 1.8)
    + [[13.4, 17.6, -14], [20.6, 14.6, -6], [28, 15, 6]].map(([x, y, a]) => turn(a, x, y, shape(`M${x - 4} ${y - 4}H${x + 3}C${x + 5} ${y - 4} ${x + 5} ${y + 4} ${x + 3} ${y + 4}H${x - 4}C${x - 5.6} ${y + 2} ${x - 5.6} ${y - 2} ${x - 4} ${y - 4}Z`, '#D8382C', 1.8) + flat(`M${x - 2.8} ${y - 2}H${x + 2.4}C${x + 3.2} ${y - 1} ${x + 3.2} ${y + 1} ${x + 2.4} ${y + 2}H${x - 2.8}Z`, '#FFC2A6'))).join('')
    + [[31, 21.4], [35, 22.6], [17, 22.4], [23, 22.8], [27.4, 22.2]].map(([x, y], i) => dot(x, y, 1.6, i % 2 ? '#7A3E1C' : '#3FA34D')).join('') + shape('M4.5 24H43.5C43 34.6 36 42 24 42S5 34.6 4.5 24Z', '#2F7F8F') + line('M7.6 29.4C16 33.6 32 33.6 40.4 29.4', CREAM, 2.4) + shape('M17 41.6H31L29.6 45.4H18.4Z', '#235F6E', 2),
  // the microphone
  ktv: () => turn(38, 24, 24, shape('M19.4 22H28.6L27 44.4C26.8 46.4 21.2 46.4 21 44.4Z', '#6B46C9') + line('M22.2 26L23 42', '#B79BFF', 1.9) + shape('M17.4 18.4H30.6V23.4H17.4Z', GOLD, 2) + disc(24, 10.4, 9.4, '#D7DDEA') + line('M17.4 5.6L29.6 17.6M15.6 9.6L25 19M21.6 2.6L32.4 13.2M30.6 5.6L18.4 17.6M32.4 9.6L23 19M26.4 2.6L15.6 13.2', '#8A93AD', 1.3) + flat('M18 8.6C18.8 5.4 21.4 3.8 24 3.8C21.8 5.6 20.6 7.6 20.2 10.2Z', '#fff'))
    + cord('M8.6 21.6V8.4L17 6V18.6', '#FF77B0', 2) + oval(6.8, 21.8, 3.2, 2.5, '#FF77B0', 1.6) + oval(15.2, 18.8, 3.2, 2.5, '#FF77B0', 1.6) + flat('M38.6 30.4L40 34L43.6 35.4L40 36.8L38.6 40.4L37.2 36.8L33.6 35.4L37.2 34Z', GOLD) + flat('M7 32L8 34.4L10.4 35.4L8 36.4L7 38.8L6 36.4L3.6 35.4L6 34.4Z', '#7CE0FF'),
  // a cable car in the clouds
  genting: () => shape('M1.8 45V36L12 24.6L18.4 31L29 18L46.2 37.4V45Z', '#3F8A62', 2) + flat('M29 20.4L44.4 38V43.4H30L26.4 33L29.6 27Z', '#2A6650') + line('M2 13.4L46 4.4', INK, 3.4) + line('M2 13.4L46 4.4', '#B7C0D6', 1.4) + line('M23 9V18', INK, 3.6) + disc(23, 9, 2.6, '#B7C0D6', 1.7)
    + shape('M12.4 18.6C12.4 16.4 14 15.4 16 15.4H30C32 15.4 33.6 16.4 33.6 18.6V30.4C33.6 33.4 31.4 35 29 35H17C14.6 35 12.4 33.4 12.4 30.4Z', RED, 2.3) + shape('M15.6 19H21.8V26H15.6ZM24.2 19H30.4V26H24.2Z', '#FFE9A6', 1.7) + line('M13.6 29.6H32.4', '#FFC832', 2.2)
    + flat('M1.6 45.4C0.6 40.4 5 38.4 8 40C9.6 36 16 36 17.6 39.6C21 37.6 25.6 39.4 26 42.2C28.6 39 35.6 39 37.2 42C40.6 39.6 46.4 41.4 46.4 45.4Z', '#F4F2FF') + line('M4 43.4C5.6 42 7.6 42 9 43.4M20 44C21.6 42.6 23.6 42.8 24.8 44', '#C5C2E6', 1.6),
  // the tower whose restaurant turns
  kltower: () => line('M24 1.6V10', INK, 3.6) + line('M24 2V10', '#E5432F', 1.5) + shape('M22.2 25H25.8L27.6 45H20.4Z', '#D9DEEC') + flat('M24.4 26H25.3L26.8 44H24.4Z', '#A5ADC8') + shape('M20.4 9.6H27.6L29.4 13.4H18.6Z', '#D9DEEC', 2) + shape('M14 13.4H34L36 19.4H12Z', '#F2553D', 2.1) + shape('M12 19.4H36C35.4 24.4 30 27.8 24 27.8S12.6 24.4 12 19.4Z', '#B7C0D6', 2.1) + line('M15.4 16.6H32.6', '#FFE27A', 2.4, 'stroke-dasharray="2.6 2.4" stroke-linecap="butt"') + line('M15.4 21.8H32.6', '#FFE27A', 2, 'stroke-dasharray="2.6 2.4" stroke-linecap="butt"')
    + cord('M7.4 14.4C2 17.6 2.6 23.4 9.4 26.6', '#FFC832', 2.2) + shape('M7.2 22.6L13.2 28L5.4 30.2Z', '#FFC832', 1.7) + cord('M40.6 26.6C46 23.4 45.4 17.6 38.6 14.4', '#FFC832', 2.2) + shape('M40.8 18.4L34.8 13L42.6 10.8Z', '#FFC832', 1.7)
    + shape('M3 45.4C6 40 12 40 14.6 42.4C17 39.4 22 40 24 42C26.6 39.4 32 39.6 33.6 42.4C37 40 42.4 40.6 45 45.4Z', '#3F9A5C', 2),
  // the tallest one in the country
  sky118: () => flat('M8.4 9L9.4 11.6L12 12.6L9.4 13.6L8.4 16.2L7.4 13.6L4.8 12.6L7.4 11.6Z', '#FFE27A') + flat('M39 17L39.8 19.2L42 20L39.8 20.8L39 23L38.2 20.8L36 20L38.2 19.2Z', '#FFE27A') + dot(35.6, 8, 1.3, '#FFE27A') + dot(12.6, 24, 1.2, '#FFE27A')
    + shape('M2.6 45.6V37.4H8.6V33.6H14.6V45.6ZM33 45.6V34.6H39V38.4H45.4V45.6Z', '#4B4A86', 2) + line('M5.6 41V41.1M8.8 41V41.1M11.8 37.4V37.5M11.8 41.4V41.5M36 38.4V38.5M36 42V42.1M39.2 42V42.1M42.4 42V42.1', '#FFD36A', 2.2)
    + line('M26 1.4V9', INK, 3) + shape('M26 4L29.2 12.6L28.2 24L30.6 33.6L29.6 45.6H17.8L16.6 33.6L19.4 23.4L18.6 14.6Z', '#8CC8F2', 2.1) + flat('M25.9 6.8L23.4 16.4L25.3 26.6L22.6 35.4L23.8 44.5H28.7L29.5 33.8L27.1 24.2L28.1 12.8Z', '#4C8BD0') + flat('M24.8 8.6L19.7 15L20.5 23.6L17.8 33.6L18.2 37.4L21.6 27.6L20.8 18.4Z', '#D3F0FF') + line('M23.4 16.4L25.3 26.6L22.6 35.4M20.4 23.6L25.3 26.6L27.2 24.4M19.8 15.2L23.4 16.4L28 13M17.8 34L22.6 35.4L29.4 33.8', '#fff', 1),
};

/* ------------------------------------------------------------------- map */
// The picture is 390 x 304. Its two halves are laid out by longitude and latitude, each at a scale of its
// own, and the sea between them is far shorter than it is: left the peninsula, right Sarawak and Sabah.
const WIDTH = 390, HEIGHT = 304;
const WEST = { lon: 99.6, lat: 6.75, x: 10, y: 9, scale: 42 }, EAST = { lon: 109.6, lat: 7.3, x: 185, y: 161, scale: 20.7 };
function place([lon, lat]) {
  const half = lon < 106 ? WEST : EAST;
  return [half.x + (lon - half.lon) * half.scale, half.y + (half.lat - lat) * half.scale];
}
const at = (n) => n.toFixed(1);

/** A soft outline through a coast given as 'lon lat, lon lat ...'. */
function coast(text) {
  const points = text.split(',').map((pair) => place(pair.trim().split(' ').map(Number))), n = points.length, corner = (i) => points[(i + n) % n];
  return `M${points[0].map(at)}` + points.map((from, i) => {
    const to = corner(i + 1), before = corner(i - 1), after = corner(i + 2);
    return `C${at(from[0] + (to[0] - before[0]) / 7)} ${at(from[1] + (to[1] - before[1]) / 7)} ${at(to[0] - (after[0] - from[0]) / 7)} ${at(to[1] - (after[1] - from[1]) / 7)} ${to.map(at).join(' ')}`;
  }).join('') + 'Z';
}

const COASTS = [
  // the peninsula, from Perlis down the west coast, round Johor and up the east coast, back along the border
  '100.12 6.44, 100.32 6.1, 100.36 5.7, 100.37 5.4, 100.45 5.1, 100.6 4.8, 100.6 4.45, 100.66 4.15, 100.88 3.92, 101.05 3.68, 101.25 3.32, 101.33 2.98, 101.62 2.64, 101.84 2.42, 102.25 2.18, 102.6 1.98, 102.95 1.75, 103.35 1.5, 103.52 1.28, 103.78 1.46, 104.22 1.36, 104.22 1.75, 103.98 2.25, 103.66 2.6, 103.46 2.95, 103.46 3.45, 103.34 3.85, 103.46 4.25, 103.42 4.78, 103.15 5.32, 102.65 5.8, 102.12 6.24, 101.82 5.76, 101.5 5.86, 101.12 5.64, 101.06 6.05, 100.8 6.3, 100.46 6.52, 100.2 6.7',
  // Penang, Langkawi, Pangkor, Tioman, Ketam
  '100.19 5.45, 100.34 5.46, 100.31 5.27, 100.19 5.27', '99.68 6.44, 99.92 6.44, 99.9 6.24, 99.72 6.26', '104.12 2.88, 104.22 2.86, 104.2 2.72, 104.12 2.74',
  // Sarawak and Sabah: the coast from Tanjung Datu to the tip of Borneo and round to Tawau, back along the border
  '109.64 2.08, 109.95 1.78, 110.4 1.74, 110.85 1.52, 111.2 1.5, 111.2 2.2, 111.45 2.66, 112.2 2.96, 113.0 3.2, 113.5 3.75, 113.95 4.4, 114.4 4.68, 115.05 4.98, 115.4 5.1, 115.62 5.6, 116.02 5.98, 116.3 6.5, 116.72 7.04, 116.95 6.62, 117.25 6.95, 117.62 6.45, 118.1 5.86, 118.75 5.5, 119.25 5.2, 118.45 4.95, 118.6 4.5, 117.9 4.18, 117.1 4.3, 116.1 4.36, 115.65 4.1, 115.62 3.4, 115.2 2.85, 114.85 2.2, 114.6 1.5, 113.9 1.42, 113 1.55, 112.3 1.5, 111.8 1.02, 111.1 1.0, 110.55 0.86, 110.1 1.2, 109.8 1.5',
];
// What lies around it: Thailand, Sumatra, Singapore, Kalimantan, Brunei
const AROUND = ['99.1 7.6, 99.5 7.1, 99.95 6.66, 100.15 6.4, 100.8 5.9, 101.2 5.5, 101.8 5.7, 102.1 6.22, 101.75 6.55, 101.3 6.86, 100.95 7.0, 100.6 7.6', '94 5.6, 95.4 5.7, 97.5 5.2, 98.3 4.2, 99.3 3.32, 99.95 2.8, 100.5 2.32, 100.95 2.2, 101.4 2.06, 102 1.66, 102.4 1.2, 102.75 0.7, 102.9 -0.4, 94 -0.4',
  '103.64 1.24, 103.8 1.32, 104.0 1.26, 103.84 1.14', '109.35 1.2, 109.64 2.0, 110.6 1.3, 112 1.6, 114 1.9, 115.2 3.2, 115.9 4.2, 117.8 4.12, 117.5 3.4, 118 2.6, 118.2 1.6, 119 0.9, 119.2 -0.6, 109.5 -0.6, 109.3 0.4'];
const BRUNEI = '114.05 4.62, 114.4 4.72, 114.98 5.0, 115.1 4.6, 114.72 4.1, 114.35 4.3';
// Towns that only glow
const LIGHTS = [[100.38, 6.12], [100.72, 4.85], [101.06, 4.0], [102.24, 6.08], [103.08, 5.28], [103.28, 3.78], [102.6, 2.1], [103.72, 1.52], [102.5, 3.5], [103.3, 2.05], [111.85, 2.3], [113.05, 3.05], [114.0, 4.3], [117.95, 5.75], [118.2, 4.95], [117.85, 4.32], [116.2, 5.2], [111.6, 1.35]];
// The hills between the coasts, [longitude, latitude, size]
const HILLS = [[101.3, 5.25, 8], [101.42, 4.75, 9.5], [101.66, 4.3, 10], [101.8, 3.86, 8], [103.0, 4.12, 7], [102.9, 3.0, 6], [115.3, 3.6, 6.5], [114.9, 3.1, 6], [113.9, 2.3, 7], [112.9, 2.1, 6], [117.1, 5.1, 6.5], [116.5, 4.8, 6]];

const svg = (body, attrs = {}) => { const el = svgEl('svg', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, 'aria-hidden': 'true', 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...attrs }); el.innerHTML = body; return el; };
const hill = ([lon, lat, size]) => { const [x, y] = place([lon, lat]); return shape(`M${at(x - size)} ${at(y)}C${at(x - size * 0.5)} ${at(y - size * 0.5)} ${at(x - size * 0.35)} ${at(y - size * 1.15)} ${at(x)} ${at(y - size * 1.15)}S${at(x + size * 0.6)} ${at(y - size * 0.4)} ${at(x + size)} ${at(y)}Z`, '#357560', 1.3) + flat(`M${at(x + 0.6)} ${at(y - size * 1.05)}C${at(x + size * 0.4)} ${at(y - size)} ${at(x + size * 0.6)} ${at(y - size * 0.3)} ${at(x + size * 0.85)} ${at(y - 0.6)}H${at(x + size * 0.1)}C${at(x + size * 0.3)} ${at(y - size * 0.4)} ${at(x + size * 0.2)} ${at(y - size * 0.8)} ${at(x + 0.6)} ${at(y - size * 1.05)}Z`, '#28594F'); };
const light = (point) => { const [x, y] = place(point); return dot(at(x), at(y), 7, 'url(#tkj-glow)') + dot(at(x), at(y), 1.5, '#FFE9A8') + dot(at(x + 3.2), at(y + 1.4), 1, '#FFCF6B') + dot(at(x - 2.6), at(y + 2), 1, '#FFCF6B'); };
const wave = (x, y) => `M${x} ${y}q3 -3 6 0t6 0t6 0`;
const boat = (x, y) => flat(`M${x - 9} ${y + 5}q4.5 -2.6 9 0t9 0`, 'none', 'stroke="#7FB4E8" stroke-width="1.4" opacity=".7"') + shape(`M${x - 7} ${y}H${x + 8}L${x + 5} ${y + 4.6}H${x - 5}Z`, '#E5564A', 1.3) + shape(`M${x - 2} ${y - 5}H${x + 3}V${y}H${x - 2}Z`, CREAM, 1.2) + dot(x + 0.6, y - 2.4, 1.1, GOLD);

// A wind rose in the empty corner
const compass = (x, y) => `<g opacity=".8">${line(`M${x - 17} ${y}a17 17 0 1 0 34 0a17 17 0 1 0 -34 0`, '#5B7FC4', 1.3, 'stroke-dasharray="2 3.4"')}${flat(`M${x} ${y - 21}L${x + 4} ${y - 4}L${x + 21} ${y}L${x + 4} ${y + 4}L${x} ${y + 21}L${x - 4} ${y + 4}L${x - 21} ${y}L${x - 4} ${y - 4}Z`, '#6E8FD0')}${flat(`M${x} ${y - 21}L${x + 4} ${y - 4}L${x} ${y}L${x - 4} ${y - 4}Z`, '#F2553D')}</g>`;

/** Where the five venues in and around Kuala Lumpur stand in the lens: too close together for the map itself. */
const LENS = { x: 190, y: 7, width: 194, height: 134, venues: { alor: [291, 121], ktv: [347, 115], genting: [347, 53], kltower: [266, 66], sky118: [226, 122] } };
const KL = place([101.7, 3.15]);

// The city under the lens: the tower on its hill, the tallest one, a street of lanterns, the highland behind.
function lensArt() {
  const { x, y, width, height } = LENS, block = (bx, top, w, base, fill) => shape(`M${bx} ${base}V${top}H${bx + w}V${base}Z`, fill, 1.2);
  const windows = (bx, top, columns, rows) => line(Array.from({ length: columns * rows }, (_, i) => `M${bx + (i % columns) * 4} ${top + Math.floor(i / columns) * 5}v.1`).join(''), '#FFD36A', 1.7);
  return `<clipPath id="tkj-lens"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="30"/></clipPath>`
    + flat(`M${KL.map(at).join(' ')}L${x + 1} ${y + 82}L${x + 20} ${y + height - 3}Z`, '#FFE7A6', 'opacity=".3"')
    + `<rect x="${x}" y="${y + 4}" width="${width}" height="${height}" rx="30" fill="#0E0A22" stroke="#0E0A22" stroke-width="9"/>`
    + `<g clip-path="url(#tkj-lens)"><rect x="${x}" y="${y}" width="${width}" height="${height}" fill="#372C72"/>`
    + dot(212, 34, 9, '#FFEDB8') + dot(208.6, 32, 8, '#372C72') + line('M240 20v.1M286 24v.1M300 16v.1M226 52v.1M252 44v.1M282 42v.1', '#FFF4DC', 1.8)
    + flat('M284 80C300 62 306 60 314 52C322 42 330 40 340 46C352 34 366 40 386 26V90H284Z', '#2F7A60') + flat('M340 48C352 36 366 42 386 28V90H352C356 72 346 62 340 48Z', '#27624F')
    + flat('M187 78C214 66 238 74 262 70S316 66 340 74S372 70 386 72V142H187Z', '#463A8C') + flat('M187 100C220 92 260 102 300 96S360 98 386 92V142H187Z', '#53459E')
    + line('M306 63L386 18', INK, 2.6) + line('M306 63L386 18', '#D9DEEC', 1.1) + shape('M364.6 33.6H375.4V42.4H364.6Z', RED, 1.4) + line('M370 27.4V33', INK, 1.6) + line('M367 37.4H373', '#FFE9A6', 2.4)
    // roads
    + line('M184 131C230 127 262 131 300 127S356 123 390 125M214 142C226 122 240 98 262 72M300 127C314 106 330 98 366 62M187 96C230 88 300 96 390 86', '#3B2F7E', 6) + line('M184 131C230 127 262 131 300 127S356 123 390 125M214 142C226 122 240 98 262 72M300 127C314 106 330 98 366 62M187 96C230 88 300 96 390 86', '#7B69CE', 1.2)
    // the tower on its hill
    + flat('M232 72C236 62 246 60 251 60S264 64 268 74Z', '#2F7A60') + shape('M247.4 34H250.6L252 64H246Z', '#E3E6F2', 1.2) + line('M249 12V22', INK, 2.2) + line('M249 12.6V22', RED, 1) + shape('M242.6 24H255.4L256.6 28.4H241.4Z', RED, 1.3) + shape('M241.4 28.4H256.6C256 32.4 252.6 34.8 249 34.8S242 32.4 241.4 28.4Z', '#C3CADC', 1.3) + line('M244 26.4H254.4', '#FFE27A', 1.4, 'stroke-dasharray="1.6 1.4" stroke-linecap="butt"')
    // houses, then the tallest one
    + block(192, 104, 9, 126, '#5E4FA8') + windows(194.6, 108, 2, 3) + block(262, 92, 10, 112, '#5E4FA8') + windows(265, 96, 2, 3) + block(272, 98, 9, 112, '#7462C4') + windows(274.8, 102, 2, 2) + block(308, 84, 9, 104, '#5E4FA8') + windows(310.8, 88, 2, 3) + block(376, 92, 12, 118, '#5E4FA8') + windows(379, 96, 2, 4)
    + line('M207 44V54', INK, 2) + shape('M207 50L210 58L209 72L212 86L211 128H200L199 86L203 72L202.4 60Z', '#8CC8F2', 1.5) + flat('M207 53L205 64L207.4 76L204.6 90L205.4 127H210.3L211 86L208 72L209 58.4Z', '#4C8BD0') + line('M203 73L207.4 76L208.4 72M199.6 87L204.6 90L211.4 86M200 106L205 108L211 104', '#fff', 0.9)
    // the street of lanterns and stalls
    + line('M262 104C272 109 280 109 290 104S308 99 318 104', '#1B1535', 1.2) + [266, 274, 282, 298, 306, 314].map((lx, i) => dot(lx, [106, 108, 107.4, 101.6, 100.6, 102.4][i], 2.3, i % 2 ? GOLD : '#FF6A4D')).join('')
    + [[268, '#E5342B'], [306, '#1FA67A']].map(([sx, colour]) => shape(`M${sx} 122H${sx + 14}V130H${sx}Z`, CREAM, 1.2) + shape(`M${sx - 2} 122L${sx + 1} 116H${sx + 13}L${sx + 16} 122Z`, colour, 1.2) + line(`M${sx + 5} 117V121.4M${sx + 10} 117V121.4`, CREAM, 1.6)).join('')
    + shape('M362 104H374V121H362Z', '#7C2E8F', 1.3) + shape('M360.6 99H375.4V106H360.6Z', '#FF77B0', 1.3) + line('M364 102.6H372', '#fff', 1.5) + dot(368, 113.6, 2.4, '#7CE0FF') + '</g>'
    + `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="30" fill="none" stroke="${INK}" stroke-width="8"/><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="30" fill="none" stroke="${GOLD}" stroke-width="4"/><rect x="${x + 3}" y="${y + 3}" width="${width - 6}" height="${height - 6}" rx="27" fill="none" stroke="#fff" stroke-width="1" opacity=".5"/>`;
}

// What the towns are known for, small, beside their pins.
const SIGHTS = {
  // the bridge to the island
  penang: ([x, y]) => line(`M${x + 1} ${y + 5.6}L${x + 13} ${y + 8.6}`, INK, 3) + line(`M${x + 1} ${y + 5.6}L${x + 13} ${y + 8.6}`, '#FFE1A0', 1.2) + line(`M${x + 5} ${y + 7}v-5M${x + 9} ${y + 8}v-5`, INK, 1.5),
  // limestone
  ipoh: ([x, y]) => shape(`M${x + 9} ${y + 3}V${y - 6}C${x + 9} ${y - 10} ${x + 14} ${y - 10} ${x + 14} ${y - 5}V${y - 12}C${x + 14} ${y - 16} ${x + 20} ${y - 16} ${x + 20} ${y - 12}V${y - 6}C${x + 21} ${y - 9} ${x + 25} ${y - 8} ${x + 25} ${y - 4}V${y + 3}Z`, '#A9B4C9', 1.4) + line(`M${x + 17} ${y - 11}V${y - 4}M${x + 11.6} ${y - 5}V${y}M${x + 22.4} ${y - 4}V${y}`, '#76829E', 1.3) + flat(`M${x + 9} ${y + 3.6}C${x + 11} ${y - 0.6} ${x + 15} ${y + 1} ${x + 16} ${y + 1}S${x + 23} ${y - 1} ${x + 25} ${y + 3.6}Z`, '#5DB37E'),
  // the red town hall
  melaka: ([x, y]) => shape(`M${x + 9} ${y - 1}V${y - 9}H${x + 25}V${y - 1}Z`, '#D8452F', 1.3) + shape(`M${x + 7.6} ${y - 8.6}L${x + 11} ${y - 13}H${x + 23}L${x + 26.4} ${y - 8.6}Z`, '#8E3B24', 1.3) + shape(`M${x + 14.4} ${y - 12}V${y - 19}H${x + 19.6}V${y - 12}Z`, '#D8452F', 1.3) + shape(`M${x + 13.4} ${y - 18.6}L${x + 17} ${y - 23}L${x + 20.6} ${y - 18.6}Z`, CREAM, 1.2) + line(`M${x + 12.6} ${y - 5.4}v1.4M${x + 17} ${y - 5.4}v3M${x + 21.4} ${y - 5.4}v1.4`, '#FFE9A6', 1.8),
  // huts on stilts
  ketam: ([x, y]) => shape(`M${x - 23} ${y + 2}V${y - 4}L${x - 18} ${y - 8.6}L${x - 13} ${y - 4}V${y + 2}Z`, '#D59A56', 1.3) + line(`M${x - 22} ${y + 3}v4M${x - 18} ${y + 3}v4M${x - 14} ${y + 3}v4`, INK, 1.5) + dot(x - 18, y - 2, 1.4, '#FFE27A'),
  // the mountain
  gaya: ([x, y]) => shape(`M${x + 6} ${y + 6}L${x + 13} ${y - 6}L${x + 15} ${y - 11}L${x + 17} ${y - 9}L${x + 19} ${y - 14}L${x + 21.4} ${y - 10}L${x + 23.4} ${y - 11.4}L${x + 26} ${y - 5}L${x + 33} ${y + 6}Z`, '#8D95C8', 1.4) + flat(`M${x + 19} ${y - 12.4}L${x + 21} ${y - 8.6}L${x + 23} ${y - 9.6}L${x + 25} ${y - 4.4}L${x + 31.4} ${y + 5.2}H${x + 21}L${x + 21.4} ${y - 2}Z`, '#5D659C') + flat(`M${x + 6.4} ${y + 6}C${x + 8} ${y + 1.6} ${x + 12} ${y + 1.4} ${x + 14} ${y + 3.6}C${x + 17} ${y + 0.4} ${x + 22} ${y + 0.6} ${x + 24} ${y + 3.4}C${x + 27} ${y + 1.4} ${x + 32} ${y + 2.4} ${x + 32.8} ${y + 6}Z`, '#F4F2FF'),
  // a sampan on the river
  kuching: ([x, y]) => line(`M${x + 6} ${y - 12}C${x + 10} ${y - 5} ${x + 4} ${y - 2} ${x + 12} ${y + 5}`, '#5FA8E0', 2.4) + shape(`M${x + 5} ${y - 1}C${x + 9} ${y + 2} ${x + 17} ${y + 2} ${x + 21} ${y - 1}C${x + 20} ${y + 4} ${x + 7} ${y + 4} ${x + 5} ${y - 1}Z`, '#B8793F', 1.3) + shape(`M${x + 9} ${y}C${x + 9} ${y - 6} ${x + 17} ${y - 6} ${x + 17} ${y}Z`, '#E8C27A', 1.3),
};

/** The map without its pins. `road`: the way from venue to venue, see wayThrough. */
function mapArt(venues, road) {
  const lands = COASTS.map(coast).join(''), way = (d) => line(d, '#1B1535', 4.6, 'opacity=".55"') + line(d, '#FFD98A', 2.4, 'stroke-dasharray=".1 5.6"');
  return svg(
    '<radialGradient id="tkj-glow"><stop offset="0" stop-color="#FFC766" stop-opacity=".75"/><stop offset="1" stop-color="#FFB347" stop-opacity="0"/></radialGradient>'
    + line([[10, 104], [18, 132], [40, 178], [212, 184], [252, 166], [234, 212], [214, 206], [286, 180], [362, 160], [262, 200], [22, 44], [118, 236]].map(([x, y]) => wave(x, y)).join(''), '#5B7FC4', 1.4, 'opacity=".55"')
    + flat(AROUND.map(coast).join(''), '#2B3266', 'stroke="#232A58" stroke-width="1.5"')
    + `<g transform="translate(0 5)">${flat(lands, '#173B44', `stroke="${INK}" stroke-width="3.4"`)}</g>` + flat(lands, '#4C9272', `stroke="${INK}" stroke-width="2.4"`) + flat(lands, 'none', 'stroke="#8FD3A0" stroke-width="1" opacity=".55" transform="translate(0 1)"')
    + flat(coast(BRUNEI), '#2B3266', `stroke="${INK}" stroke-width="1.2"`)
    + HILLS.map(hill).join('') + LIGHTS.map(light).join('') + boat(236, 176) + boat(24, 196) + compass(40, 262)
    + dot(...KL.map(at), 24, 'url(#tkj-glow)') + venues.filter((venue) => SIGHTS[venue.id] && venue.at).map(({ id, at: where }) => { const [x, y] = place(where); return dot(at(x), at(y), 14, 'url(#tkj-glow)') + SIGHTS[id]([Math.round(x), Math.round(y)]); }).join('')
    + way(road.west) + way(road.east) + line(road.flights, '#1B1535', 3.4, 'opacity=".4"') + line(road.flights, '#BFE3FF', 1.6, 'stroke-dasharray="5 4"')
    + lensArt() + way(road.lens) + dot(...KL.map(at), 4.6, INK) + dot(...KL.map(at), 3, GOLD));
}

/* ---------------------------------------------------------------- screen */
const HOME_TOWN = [143, 99];                 // foot of the sign of 「老街」 on the map: no real town, just inland
const GATES = { west: [LENS.x + 8, LENS.y + 122], south: [268, LENS.y + LENS.height + 3] };       // where a road and a flight come into the lens
// How far the way to a venue swings out, in px to its right hand
const BENDS = { alor: 5, ipoh: -5, penang: 6, melaka: 32, ketam: -7, gaya: 15, kuching: -6, ktv: 26, genting: -10, kltower: 12, sky118: 10 };
const ARRIVE_GAP = 22;                       // px of the card before that show above the player's own

const spotOf = ({ id, at: where }) => LENS.venues[id] ?? (where ? place(where) : null);
const curve = ([x1, y1], [x2, y2], bend = 0) => {
  const long = Math.hypot(x2 - x1, y2 - y1) || 1, x = (x1 + x2) / 2 - ((y2 - y1) / long) * bend * 2, y = (y1 + y2) / 2 + ((x2 - x1) / long) * bend * 2;
  return `M${at(x1)} ${at(y1)}Q${at(x)} ${at(y)} ${at(x2)} ${at(y2)}`;
};

/** The way through all venues in their order: roads on land and in the lens, flights over the sea. */
function wayThrough(venues) {
  const way = { west: '', east: '', lens: '', flights: '' }, inLens = ({ id }) => id in LENS.venues, inEast = ({ at: where }) => where?.[0] > 106;
  venues.forEach((to, i) => {
    const from = venues[i - 1], a = from && spotOf(from), b = spotOf(to), bend = BENDS[to.id];
    if (!b) return;
    if (!a) way.west += curve(HOME_TOWN, KL, -4);
    if (inLens(to) && (!a || !inLens(from))) {
      if (from && inEast(from)) { way.flights += curve(a, GATES.south, bend); way.lens += curve(GATES.south, b, -8); }
      else { way.west += curve(KL, GATES.west); way.lens += curve(GATES.west, b, bend); }
    } else if (inLens(to)) way.lens += curve(a, b, bend);
    else if (from && inLens(from)) way.west += curve(KL, b, bend);
    else if (from && inEast(from) !== inEast(to)) { way.west += curve(a, KL, -4); way.flights += curve(KL, b, bend); }
    else if (a) way[inEast(to) ? 'east' : 'west'] += curve(a, b, bend);
  });
  return way;
}

export function createJourney({ data, on, plus, toast, getSave, accessOf }) {
  const { VENUES, ROUNDS, LEVELS_IN_ROUND, LEVELS_IN_VENUE } = plus.balance;
  const built = builtStageIds(data).map((id, i) => ({ id, n: i + 1, at: data.STAGES[id].at })), coming = plus.coming.comingVenues();
  const venues = [...built, ...coming], inTown = built.filter((venue) => !spotOf(venue));
  const el = h('section', { class: 'tk-screen tkj-journey', hidden: true });
  const starsOf = (level) => getSave().stars[level.id] ?? 0;

  let map = null;                            // the picture, drawn once
  let lit = null;                            // number of the venue whose pin and card are lit
  let travels = false;                       // the lit pin goes along with the list: only while a finger scrolls it

  /** The venue and the level the player is at: the first open one without a star, or the last there is. */
  function whereabouts() {
    const open = built.filter(({ id }) => accessOf(id).open).flatMap((venue) => data.STAGES[venue.id].levels.map((level, i) => ({ venue, level, number: levelNumber(data, venue.id, i) })));
    const next = open.find(({ level }) => starsOf(level) === 0);
    return { venue: (next ?? open.find(({ level }) => starsOf(level) < 3) ?? open.at(-1)).venue, number: (next ?? open.at(-1)).number };
  }

  /* ------------------------------------------------------------------ pins */
  const nameOf = (venue) => venue.name ?? data.STAGES[venue.id].name;

  function light(n) {
    lit = n;
    for (const node of el.querySelectorAll('[data-n]')) node.classList.toggle('is-lit', Number(node.dataset.n) === n);
    el.querySelector('.tkj-town').classList.toggle('is-lit', inTown.some((venue) => venue.n === n));
  }
  const cardOf = (n) => el.querySelector(`.tkj-card[data-n="${n}"]`);
  const hop = (node) => { if (node?.animate && !prefersLessMotion()) node.animate([{ translate: '0 0' }, { translate: '0 -9px' }, { translate: '0 0' }, { translate: '0 -4px' }, { translate: '0 0' }], { duration: 460, easing: 'ease-out' }); };

  function goTo(n) {
    const scroller = el.querySelector('.tk-scroll'), card = cardOf(n);
    travels = false;
    light(n);
    hop(el.querySelector(`.tkj-pin[data-n="${n}"], .tkj-town.is-lit`));
    scroller.scrollTo({ top: card.offsetTop - (scroller.clientHeight - card.offsetHeight) / 2, behavior: prefersLessMotion() ? 'auto' : 'smooth' });
  }

  function pin(venue) {
    const [x, y] = spotOf(venue), name = nameOf(venue);
    return h('button', {
      class: `tkj-pin tkj-pin--${venue.id} tk-on` + (venue.plan ? '' : ' is-built'), type: 'button', 'data-n': venue.n, 'aria-label': `${venue.n} ${name}`,
      style: { left: `${(x / WIDTH) * 100}%`, top: `${(y / HEIGHT) * 100}%`, '--side': (x / WIDTH).toFixed(2) }, onclick: () => goTo(venue.n),
    },
      h('span', { class: 'tkj-pin__head' }, String(venue.n)),
      !LENS.venues[venue.id] && h('span', { class: 'tkj-pin__town' }, venue.place ?? name),
      h('span', { class: 'tkj-pin__name' }, name));
  }

  // The player's home town: the shop as it is now, and a number for each of its venues.
  function town(here) {
    const shop = inTown.includes(here) ? here : inTown.at(-1);
    return h('button', {
      class: 'tkj-town tk-on', type: 'button', 'aria-label': `${t('老街')} ${inTown[0].n}–${inTown.at(-1).n}`,
      style: { left: `${(HOME_TOWN[0] / WIDTH) * 100}%`, top: `${(HOME_TOWN[1] / HEIGHT) * 100}%` }, onclick: () => goTo(shop.n),
    },
      h('img', { class: 'tkj-town__shop', src: pictureOf(shop.id), alt: '', draggable: 'false', decoding: 'sync' }),
      face('tkj-town__me'),
      h('span', { class: 'tkj-town__sign' }, h('b', null, t('老街')), h('span', null, inTown.map(({ id, n }) => h('i', { class: accessOf(id).open ? 'is-open' : '', 'data-n': n }, String(n))))));
  }

  /* ----------------------------------------------------------------- cards */
  const face = (cls) => h('span', { class: `tkj-face ${cls}` }, h('img', { src: personPicture(getSave().hero.who ?? plus.hero.CHARACTER_ORDER[0]), alt: '', draggable: 'false', decoding: 'sync' }));
  // like on the home page: scaffolding until the venue trades, which it does from its first finished round on
  const pictureOf = (id) => TOWN.shops[id][roundsDone(getSave(), id) >= ROUNDS ? 'open' : 'site'];
  const dishes = (names) => h('span', { class: 'tkj-dishes' }, names.map((name, i) => [h('span', { class: 'tk-nowrap' }, i < names.length - 1 ? `${name} ·` : name), ' ']));
  const levels = ([first, last]) => h('span', { class: 'tkj-levels' }, t`第 ${first}–${last} 关`);
  const emblem = (id) => picture('tkj-emblem', EMBLEMS[id]?.() ?? '');
  const number = (n) => h('b', { class: 'tkj-no' }, String(n));

  // One mark for each round of ten levels: filled as far as it is played, ticked when it is done.
  const rounds = (stage) => h('span', { class: 'tkj-rounds' }, Array.from({ length: ROUNDS }, (_, i) => {
    const played = stage.levels.slice(i * LEVELS_IN_ROUND, (i + 1) * LEVELS_IN_ROUND).filter((level) => starsOf(level) > 0).length;
    return played === LEVELS_IN_ROUND ? h('i', { class: 'is-done' }, glyph('check')) : h('i', { style: { '--part': played / LEVELS_IN_ROUND } });
  }));

  function builtCard({ id, n }, here) {
    const stage = data.STAGES[id], { open, need } = accessOf(id), stars = starsIn(getSave(), stage), most = stage.levels.length * 3, first = levelNumber(data, id, 0);
    const done = roundsDone(getSave(), id) === ROUNDS, isHere = open && here.id === id;
    return h('button', { class: `tkj-card ${open ? (isHere ? 'is-here' : 'is-open') : 'is-locked'} tk-on`, type: 'button', 'data-n': n, onclick: () => on.toMap(id) },
      number(n),
      h('span', { class: 'tkj-pic' }, TOWN.shops[id] ? h('img', { src: pictureOf(id), alt: '', draggable: 'false', decoding: 'async' }) : emblem(id), done && h('span', { class: 'tk-stamp tkj-done' }, stars === most ? t('满星') : t('通关')), isHere && face('tkj-pic__me')),
      h('span', { class: 'tkj-text' },
        h('span', { class: 'tkj-head' }, h('b', { class: 'tkj-name' }, stage.name), open ? h('span', { class: 'tkj-stars' }, glyph('star'), h('b', null, String(stars)), `/${most}`) : h('span', { class: 'tkj-lock' }, glyph('lock'))),
        dishes(stage.recipes.map((recipe) => data.RECIPES[recipe].name)),
        open
          ? h('span', { class: 'tkj-foot' }, levels([first, first + stage.levels.length - 1]), rounds(stage), isHere && h('span', { class: 'tkj-go' }, t('去闯关'), glyph('play')))
          : [h('span', { class: 'tkj-foot' }, levels([first, first + stage.levels.length - 1])),
            h('span', { class: 'tkj-need' }, t`先过完「${need.name}」${need.levels} 关`, bar(need.have, need.levels, '', `${need.have}/${need.levels}`))]));
  }

  function comingCard(venue) {
    const { id, n, name, scene, plan } = venue;
    return h('button', { class: 'tkj-card is-coming tk-on', type: 'button', 'data-n': n, onclick: () => { travels = false; light(n); hop(el.querySelector(`.tkj-pin[data-n="${n}"]`)); toast(t`「${name}」还没开张，等更新就来`); } },
      number(n),
      h('span', { class: 'tkj-pic tkj-pic--shop' }, emblem(id), h('i', { class: 'tkj-shutter' })),
      h('span', { class: 'tkj-text' },
        h('span', { class: 'tkj-place' }, venue.place),
        h('span', { class: 'tkj-head' }, h('b', { class: 'tkj-name' }, name), h('span', { class: 'tk-stamp tkj-wait' }, t('等更新'))),
        h('span', { class: 'tkj-scene' }, scene),
        dishes(venue.dishes),
        h('span', { class: 'tkj-foot' }, levels(plan.levels), h('span', { class: 'tkj-hero' }, homeIcon('hero'), t`大约 ${plan.hero[0]}–${plan.hero[1]} 级`))));
  }

  /* ------------------------------------------------------------- the whole */
  // While the list is scrolled the lit pin follows: the card at a line that runs down the window as the list runs up, so that each has its turn.
  function follow(scroller) {
    const most = scroller.scrollHeight - scroller.clientHeight, line = scroller.scrollTop + scroller.clientHeight * Math.min(1, scroller.scrollTop / Math.max(1, most));
    const cards = [...scroller.querySelectorAll('.tkj-card')], card = cards.filter((one) => one.offsetTop <= line).at(-1) ?? cards[0];
    if (Number(card.dataset.n) !== lit) light(Number(card.dataset.n));
  }

  function render() {
    const { venue: here, number: levelNo } = whereabouts();
    map ??= mapArt(venues, wayThrough(venues));
    let waiting = false;
    const begin = () => { travels = true; };
    el.replaceChildren(
      h('header', { class: 'tk-bar tkj-bar' }, iconButton('back', t('回主页'), () => on.toHome()), h('h2', { class: 'tk-bar__title' }, t('大关地图')), h('span', { class: 'tk-bar__gap' }),
        h('span', { class: 'tkj-far' }, h('b', null, t`第 ${levelNo} 关`), ` / ${VENUES * LEVELS_IN_VENUE}`)),
      h('div', { class: 'tkj-sea' }, h('div', { class: 'tkj-map', style: { '--ratio': `${WIDTH} / ${HEIGHT}` } }, map,
        h('span', { class: 'tkj-lens' }, coming.find(({ id }) => LENS.venues[id])?.place),
        town(here), venues.filter(spotOf).map(pin))),
      h('div', {
        class: 'tk-scroll tkj-list', onpointerdown: begin, onwheel: begin,
        onscroll: (e) => { if (!travels || waiting) return; waiting = true; const scroller = e.currentTarget; requestAnimationFrame(() => { waiting = false; if (travels) follow(scroller); }); },
      }, h('div', { class: 'tk-col tkj-col' },
        built.map((venue) => builtCard(venue, here)),
        coming.length > 0 && h('h3', { class: 'tkj-next' }, h('b', null, t('走出老街')), h('span', null, t`还有 ${coming.length} 站，等更新`)),
        coming.map(comingCard))));
    light(lit ?? here.n);
  }

  return {
    el, render,
    arrive() {
      const { venue } = whereabouts(), card = cardOf(venue.n);
      travels = false;
      light(venue.n);
      el.querySelector('.tk-scroll').scrollTop = venue.n === 1 ? 0 : card.offsetTop - ARRIVE_GAP;
    },
  };
}
