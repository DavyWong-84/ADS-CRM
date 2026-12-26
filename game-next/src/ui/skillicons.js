// Small colour pictures for what comes on top of cooking: skills, customer tempers, red
// packets, lucky bags, skill shards and (as stand-ins until the 3D pictures are there) the
// looks. Inline SVG on a 48 x 48 grid with a dark ink outline and flat colours, no gradients
// and no ids, so any number of them can stand on a page.
//
// Each picture has a silhouette of its own, not just a colour: an ice block with icicles, a
// flame, a bowl with a leaf, a pair of packets, a kitchen glove in a chef's hat.
import { svgEl } from './dom.js';

export const INK = '#2A1A14', CREAM = '#FFF4DC', GOLD = '#FFC832', GOLD_DARK = '#C98A06', RED = '#E5342B', RED_DARK = '#B01F19';

/** The colour of a skill, for its card, its button and its shards. */
export const SKILL_COLOURS = { freeze: '#2FA8E6', boost: '#FF7A1A', tea: '#2F9E4F', double: '#E5342B', helper: '#8A56DB' };

// The lit and the shaded faces of a shard in that colour.
const FACETS = {
  freeze: ['#A9E6FF', '#1C7DB5'], boost: ['#FFC08A', '#C94F06'], tea: ['#8FDD9A', '#1D6F36'],
  double: ['#FF9A8E', '#A31D18'], helper: ['#C9ABFF', '#5C33A3'],
};

export function picture(cls, body) {
  const svg = svgEl('svg', { viewBox: '0 0 48 48', class: `tk-icon ${cls}`, 'aria-hidden': 'true', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  svg.innerHTML = body;
  return svg;
}

// An outlined shape. `edge` is the width of the ink line.
export const shape = (d, fill, edge = 2.2) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${edge}"/>`;
export const flat = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
export const line = (d, colour, width, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" ${more}/>`;
export const disc = (cx, cy, r, fill, edge = 2.2) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${edge}"/>`;
export const dot = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
// A line with an ink edge of its own, for thin things that must read on any ground.
const cord = (d, colour, width) => line(d, INK, width + 2.8) + line(d, colour, width);
const turned = (angle, cx, cy, body) => `<g transform="rotate(${angle} ${cx} ${cy})">${body}</g>`;

export const STAR = (cx, cy, r) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.48 : r;
    return `${(cx + Math.cos(a) * k).toFixed(1)} ${(cy + Math.sin(a) * k).toFixed(1)}`;
  });
  return `M${points.join('L')}Z`;
};

// "×2" drawn as lines, so that it does not depend on a font. Centred on (cx, cy).
const timesTwo = (cx, cy, k, colour, width) =>
  line(`M${cx - 6.2 * k} ${cy - 1.6 * k}l${4.4 * k} ${4.4 * k}m0 ${-4.4 * k}l${-4.4 * k} ${4.4 * k}`
    + `M${cx + 0.8 * k} ${cy - 2.6 * k}c${0.2 * k} ${-3.4 * k} ${5.4 * k} ${-3.2 * k} ${5 * k} ${0.2 * k}c${-0.3 * k} ${2.4 * k} ${-3.6 * k} ${3.6 * k} ${-5.2 * k} ${6.4 * k}h${5.8 * k}`, colour, width);

/* ----------------------------------------------------------------- skills */

const FLAME = 'M24 46.5C11 46.5 3.5 40.5 3.5 31.5C3.5 25 6.5 21.5 2 13C8.5 15 12 19 12.5 24H35.5C36 19 42 14 39.5 4.5C46 10 47.5 19.5 45.5 27.5C46.5 40 37 46.5 24 46.5Z';
const LEAF = 'M25.5 22C22.5 10.5 30 3 44 3.5C45.5 14.5 38.5 22.5 25.5 22Z';

const packetShape = (x, y, body, flap) =>
  shape(`M${x + 3} ${y}h19a3 3 0 0 1 3 3v29a3 3 0 0 1-3 3h-19a3 3 0 0 1-3-3v-29a3 3 0 0 1 3-3Z`, body)
  + `<path d="M${x + 1} ${y + 3.5}c5 9 18 9 23 0" fill="${flap}" stroke="${GOLD}" stroke-width="1.8"/>`;

const SKILL_ART = {
  // a clock frozen into a block of ice, icicles hanging off it
  freeze: () =>
    shape('M8 9L14 4H38L43 9V33L40.5 42L36.5 35.5L31.5 46L26.5 36.5L21 43.5L16.5 36L11.5 45L5 32Z', '#8ADAFB', 2.4)
    + flat('M9.5 9.5L14.5 5.5H37.5L41.5 9.5Z', '#E6F9FF')
    + flat('M38.5 11H41.7V32.5L40 37L38.5 33.5Z', '#4DB9EA')
    + disc(24, 22, 10.6, '#FFFDF3', 2.4)
    + line('M24 15.5V22L28.8 25', INK, 2.8)
    + line('M9.8 14.5V25', '#FFFFFF', 2.4) + line('M12.5 29.5L18 35', '#FFFFFF', 2.2),
  // a fire that licks up the sides of the wok it heats
  boost: () =>
    cord('M11 9.5L4.5 3.5', '#C98A5A', 3.4)
    + shape(FLAME, '#F4511E', 2.4)
    + shape('M8.5 9H39C38.2 19.5 32.5 26 23.8 26C15 26 9.3 19.5 8.5 9Z', '#4B4560', 2.4)
    + line('M12.5 11.8H35', '#8E88A8', 2)
    + flat('M24 45.2C12 45.2 6.5 40.5 7 33.5C7.4 28.5 11 26.5 10 20.5C14 22.5 16.5 25.5 17.3 29C19.5 26 22.5 23.5 21.5 17.5C27 20.5 29.5 25 29.5 28.5C32 27 34.5 24.5 34.2 19.5C39.5 24 41.5 29 41 34.5C40.3 41.5 34.5 45.2 24 45.2Z', '#FF9A1F')
    + flat('M24 45C16.5 45 12.6 41.3 13 36.6C13.3 33.4 15.6 32 15.8 29.4C18 30.8 19 32.2 19.6 34C21.4 31.6 23.6 30 23.4 26.4C27 29 28.4 31.6 28.2 34C30 33 31.4 31.6 31.8 29.4C34.4 31.6 35.6 34 35.2 37C34.6 41.6 31 45 24 45Z', '#FFE054'),
  // cooling herbal tea: a white bowl of dark tea, a big green leaf, steam
  tea: () =>
    cord('M9 17C5.5 13 11.5 10.5 8.5 6', '#FFFFFF', 2.4) + cord('M18 16C14.5 11.5 20.5 8.5 17.5 3.5', '#FFFFFF', 2.4)
    + shape(LEAF, '#49BF60') + line('M28 19.5L39 8.5', '#1D6F36', 2)
    + shape('M3.5 25.5H44.5C44 35 37.5 41 31 42.5V46H17V42.5C10.5 41 4 35 3.5 25.5Z', '#FFFDF3', 2.4)
    + line('M9 35.5C16 39.5 32 39.5 39 35.5', '#2F9E4F', 2.6)
    + `<ellipse cx="24" cy="25.5" rx="20.5" ry="5.6" fill="#5B2C12" stroke="${INK}" stroke-width="2.4"/>`
    + line('M11.5 24.8C16 22.6 24 22.3 29 23', '#A9683A', 1.8),
  // two red packets, and a gold coin that says it: x2
  double: () =>
    turned(-15, 18, 24, packetShape(3.5, 6.5, RED_DARK, '#8E1510'))
    + turned(7, 26, 22, packetShape(14, 3, RED, '#C9271F'))
    + disc(33.5, 34.5, 12, GOLD, 2.4) + `<circle cx="33.5" cy="34.5" r="9.3" fill="none" stroke="${GOLD_DARK}" stroke-width="1.3"/>`
    + timesTwo(33.7, 35, 1.12, INK, 2.8),
  // a helping hand: a kitchen glove in a chef's hat
  helper: () =>
    shape('M13 44V31.5C9.5 33.5 4.5 32.5 3.5 28.5C2.8 25 6 22.8 9 24L13.5 25.5V20H35.5V33C35.5 36 34.5 37 34.5 39.5V44Z', '#8A56DB', 2.4)
    + flat('M31 22H33.8V33C33.8 35 32.8 36.5 32.8 39H30C30 33 31.3 30 31 22Z', '#6B3CBB')
    + shape('M11.5 39H36.5V46.5H11.5Z', CREAM, 2.4)
    + shape('M13 21.5C5.5 20.5 5.5 10.5 13 10C14 3 23 0.5 27.5 4.8C34 1.5 41.5 6 40 12.5C42.5 17 39.5 21 36 21.5Z', '#FFFFFF', 2.4)
    + line('M20 12V17M28.5 12V17', '#C9BFD9', 2.2)
    + dot(20, 27.5, 1.9, INK) + dot(29, 27.5, 1.9, INK) + line('M21.5 31.8C23 34 26 34 27.5 31.8', INK, 2.2),
};

/* ---------------------------------------------------------------- tempers */

const TEMPER_ART = {
  // an alarm clock running for it
  rush: () =>
    line('M2 15H8M1 23H7M3 31H8.5', RED_DARK, 2.8)
    + cord('M21 34L15 41L9.5 40', '#FFB48C', 2.6) + cord('M31 34L35 39.5L41 37', '#FFB48C', 2.6)
    + line('M9.5 41L8 37M41 38.5L43.5 34.5', INK, 5)
    + shape('M14.5 13.5C11.5 7.5 17.5 3 22 6.5Z', GOLD) + shape('M37.5 13.5C40.5 7.5 34.5 3 30 6.5Z', GOLD)
    + disc(26, 21.5, 14.2, RED, 2.4) + disc(26, 21.5, 9.8, '#FFFDF3', 1.8)
    + line('M26 15.5V21.5L30.5 19', INK, 2.8),
  // a cup of tea with all the time in the world
  easy: () =>
    line('M17 13C14 10 20 8 17 4M26 13C23 10 29 8 26 4', '#FFFFFF', 2.8)
    + `<path d="M33 21H38A5.5 5.5 0 0 1 38 32H32" fill="none" stroke="${INK}" stroke-width="6"/><path d="M33 21H38A5.5 5.5 0 0 1 38 32H32" fill="none" stroke="#FFF4DC" stroke-width="2.4"/>`
    + shape('M8 17H35V27A11 11 0 0 1 24 38H19A11 11 0 0 1 8 27Z', '#FFF4DC') + shape('M11 20H32V23.5H11Z', '#C98A4B', 1.8) + line('M6 42.5H37', INK, 4),
  // a hard-to-please face: one eyebrow up, tongue out for the taste, a star to give
  picky: () =>
    disc(22.5, 24, 19.5, '#FFD27A', 2.4)
    + line('M8.8 15.5L17.5 17.5', INK, 3.2) + line('M25.5 11.5C28 7.8 33 7.8 35.8 11.2', INK, 3.2)
    + line('M11 22.5H18', INK, 3.2)
    + `<ellipse cx="30.5" cy="20.5" rx="4.4" ry="5" fill="#FFFFFF" stroke="${INK}" stroke-width="1.8"/>` + dot(31.5, 21.5, 2.2, INK)
    + line('M12.5 32.5C16 30 23 30 27.5 32', INK, 2.8)
    + shape('M15.8 31.5V36.5A4 4 0 0 0 23.8 36.5V31Z', '#F0566A', 2)
    + shape(STAR(37, 36.5, 10.5), GOLD, 2.2),
};

/* ----------------------------------------------------------------- shards */

// The skill's mark on its shard: one white shape with an ink edge, centred on (24, 25).
const MARKS = {
  freeze: cordMark('M24 16V34M16.2 20.5L31.8 29.5M31.8 20.5L16.2 29.5'),
  boost: `<path d="M24 35.5C18 35.5 14.5 31.5 15.5 26.5C16 23.5 18.5 21.5 18.5 18C20.5 19 21.5 20.5 22 22C23.5 19.5 24.8 17.5 24.2 14C29.5 17.5 33.5 22 32.7 27.5C32 32.5 29 35.5 24 35.5Z" fill="#fff" stroke="${INK}" stroke-width="2"/>`,
  tea: `<path d="M16 33.5C13 22 20 15.5 33.5 16.5C34.5 28 28 35 16 33.5Z" fill="#fff" stroke="${INK}" stroke-width="2"/>` + `<path d="M17.5 32L28 21.5" fill="none" stroke="${INK}" stroke-width="2"/>`,
  double: timesTwo(24, 25.5, 1.5, INK, 6.4) + timesTwo(24, 25.5, 1.5, '#fff', 3.2),
  helper: `<path d="M17 27.5C11.5 26.5 12 19 17.5 19C18.5 14.5 24.5 13.5 27 16.5C31.5 14.5 36 18.5 34.5 22.5C35.5 25.5 33.5 27.5 31.5 27.5V34H17Z" fill="#fff" stroke="${INK}" stroke-width="2"/>` + `<path d="M17.5 30.5H31" fill="none" stroke="${INK}" stroke-width="1.8"/>`,
};
function cordMark(d) {
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="6.4"/><path d="${d}" fill="none" stroke="#fff" stroke-width="3.2"/>`;
}

/* ------------------------------------------------------------------ looks */

const wokArt = (body, rim, more = '') => () =>
  line('M5.5 20.5C1 20 1 27.5 6.5 27M42.5 20.5C47 20 47 27.5 41.5 27', INK, 5.4) + line('M5.5 20.5C1 20 1 27.5 6.5 27M42.5 20.5C47 20 47 27.5 41.5 27', rim, 2.2)
  + shape('M4 18.5C5 32 12.5 40.5 24 40.5C35.5 40.5 43 32 44 18.5Z', body, 2.4) + more
  + `<ellipse cx="24" cy="18.5" rx="20" ry="7" fill="${rim}" stroke="${INK}" stroke-width="2.4"/><ellipse cx="24" cy="19.3" rx="15.5" ry="4.6" fill="${INK}" opacity="0.55"/>`;

const SHIRT = 'M16 6L4.5 12.5L8 23L12.5 21V43H35.5V21L40 23L43.5 12.5L32 6C30 10.5 18 10.5 16 6Z';
const flower = (x, y, colour) => [0, 72, 144, 216, 288].map((a) => dot((x + 2.4 * Math.sin(a * Math.PI / 180)).toFixed(1), (y - 2.4 * Math.cos(a * Math.PI / 180)).toFixed(1), 1.7, colour)).join('') + dot(x, y, 1.3, GOLD);

const LOOK_ART = {
  iron: wokArt('#4B4560', '#7D7794', line('M11 30C14 34.5 18 36.5 22 37', '#8E88A8', 2.2)),
  enamel: wokArt('#E5342B', '#FF8A7E', line('M10.5 29C13 33.5 17 36 21 36.5', '#FFB3AB', 2.4)),
  porcelain: wokArt('#F6FAFF', '#DCE8FA', line('M8 26.5C12 29.5 14 24.5 18 27.5S24 31 28 27.5S36 29.5 40 26.5M16 34.5C20 32 28 32 32 34.5', '#2A62C9', 2.4) + dot(24, 34.5, 2.4, '#2A62C9')),
  gold: wokArt('#FFC832', '#FFE58A', line('M10.5 29C13 33.5 17 36 21 36.5', '#FFF3C2', 2.6) + flat(STAR(31, 31, 4.5), '#FFF3C2')),
  singlet: () => shape('M15 5V13C15 18 12 20.5 9.5 22V43.5H38.5V22C36 20.5 33 18 33 13V5H28C28 15.5 20 15.5 20 5Z', '#FFFFFF', 2.4) + line('M16.5 26V40M24 24V40M31.5 26V40', '#D5D9E6', 2),
  apron: () => cord('M16 14C13 2 35 2 32 14', '#B01F19', 2) + shape('M15.5 13H32.5V22L41 25V43.5H7V25L15.5 22Z', '#E5342B', 2.4) + shape('M15 29H33V38H15Z', '#C9271F', 2) + line('M19 18H29', GOLD, 2.6),
  batik: () => shape(SHIRT, '#157A86', 2.4) + flower(18, 17.5, '#FFD9A0') + flower(30, 24, '#FFD9A0') + flower(18.5, 31.5, '#FFD9A0') + flower(30, 37.5, '#FFD9A0') + line('M24 10.5V42', '#0C4E57', 1.8),
  // the God of Fortune's robe and his winged hat
  fortune: () => line('M5.5 8.5H42.5', INK, 6) + line('M6 8.5H42', GOLD, 2.6)
    + shape('M16.5 13L2.5 29L10.5 36L14 32V45.5H34V32L37.5 36L45.5 29L31.5 13Z', '#D8261E', 2.4) + line('M4.5 30L11 35M43.5 30L37 35M15 42.5H33M24 16V24', GOLD, 2.6)
    + disc(24, 30, 6.8, GOLD, 2) + shape('M21.3 27.3H26.7V32.7H21.3Z', '#D8261E', 1.4)
    + shape('M16 13.5V6.5C16 1.5 32 1.5 32 6.5V13.5Z', '#2F2A44', 2.4) + dot(24, 8.3, 2.8, GOLD),
};

/* ---------------------------------------------------------------- exports */

/** The picture of a skill: freeze | boost | tea | double | helper. */
export const skillIcon = (id) => picture('tkx-svg', (SKILL_ART[id] ?? SKILL_ART.boost)());

/** The mark of a customer with a temper: rush | easy | picky. */
export const temperIcon = (id) => picture('tkx-svg', (TEMPER_ART[id] ?? TEMPER_ART.rush)());

/** A splinter of crystal in the skill's colour, with the skill's mark on it. */
export function shardIcon(id) {
  const [light, dark] = FACETS[id] ?? FACETS.freeze;
  return picture('tkx-svg',
    shape('M27 1.5L41.5 13L43 30L28.5 46.5L9.5 39L5 18Z', SKILL_COLOURS[id] ?? SKILL_COLOURS.freeze, 2.4)
    + flat('M27 3.2L40 13.5L27.5 15.5L7 18.5Z', light) + flat('M40.2 14.5L41.5 29.5L28.5 44.5L33 27Z', dark)
    + line('M27 3.5L27.5 15.5', '#fff', 1.4, 'opacity="0.7"')
    + (MARKS[id] ?? ''));
}

/** A red packet, as a happy customer leaves it on the counter. */
export const packetIcon = () => picture('tkx-svg',
  shape('M12.5 2.5H35.5A3 3 0 0 1 38.5 5.5V42.5A3 3 0 0 1 35.5 45.5H12.5A3 3 0 0 1 9.5 42.5V5.5A3 3 0 0 1 12.5 2.5Z', RED, 2.4)
  + `<path d="M10.8 5.5C14 17 34 17 37.2 5.5V4.8C37 4 36.3 3.7 35.5 3.7H12.5C11.7 3.7 11 4 10.8 4.8Z" fill="#C9271F" stroke="${GOLD}" stroke-width="1.8"/>`
  + disc(24, 15.5, 5.6, GOLD, 2)
  + shape('M24 24.5L32 32.5L24 40.5L16 32.5Z', GOLD, 1.8) + flat('M24 28.5L28 32.5L24 36.5L20 32.5Z', RED));

/** A lucky bag: red cloth, gathered at the neck with a gold string. */
export const bagIcon = () => picture('tkx-svg',
  shape('M15.5 15C11 8.5 12.5 3 17 2.5L20.5 5L24 2L27.5 5L31 2.5C35.5 3 37 8.5 32.5 15Z', '#F2554A', 2.4)
  + shape('M18 15.5H30C38.5 20 44.5 28 44.5 35C44.5 42.5 36 46.2 24 46.2S3.5 42.5 3.5 35C3.5 28 9.5 20 18 15.5Z', RED, 2.4)
  + line('M9 33C9.5 28.5 12 25 15 22.5', '#FF8A7E', 2.6)
  + cord('M31 17L37.5 24M31 17L41 19', GOLD, 2.4) + cord('M15 15.5H33', GOLD, 3)
  + shape('M24 22.5L33 32L24 41.5L15 32Z', GOLD, 2) + flat('M24 27L28.7 32L24 37L19.3 32Z', RED));

/** A game coin, the same gold as the coin counter's. */
export const coinIcon = () => picture('tkx-svg',
  disc(24, 24, 20.5, GOLD, 2.6) + `<circle cx="24" cy="24" r="15.5" fill="#FFDD73" stroke="${GOLD_DARK}" stroke-width="2.2"/>` + flat(STAR(24, 24.5, 9.5), GOLD_DARK)
  + line('M9.5 19C11 13.5 14 10.8 17.5 9.2', '#FFF6D0', 2.6));

/** A drawn stand-in for a look (powers.js LOOKS) while its 3D picture is not there. */
export const lookIcon = (id) => picture('tkx-svg', (LOOK_ART[id] ?? LOOK_ART.iron)());

/** The large lucky bag of the 福袋 sheet (200 x 210), drawn with more care than bagIcon(). */
export function bagPicture() {
  const svg = svgEl('svg', { viewBox: '0 0 200 210', class: 'tkx-bagpic', 'aria-hidden': 'true', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  svg.innerHTML =
    // the ruffle over the string, open at the top
    shape('M70 64C50 44 46 22 60 12C68 22 78 22 84 10C92 20 108 20 116 10C122 22 132 22 140 12C154 22 150 44 130 64Z', '#F2554A', 5)
    + line('M82 58C76 46 74 38 76 28M100 58V26M118 58C124 46 126 38 124 28', RED_DARK, 4)
    // the belly
    + shape('M76 66H124C166 82 190 118 190 150C190 188 156 204 100 204S10 188 10 150C10 118 34 82 76 66Z', RED, 5)
    + flat('M16 158C22 184 54 198 100 198S178 184 184 158C188 190 152 201.5 100 201.5S12 190 16 158Z', RED_DARK)
    + line('M27 148C27 122 42 100 62 88', '#FF8A7E', 7) + line('M31 164L32 166', '#FF8A7E', 7)
    + line('M84 78C76 86 70 94 67 102M116 78C124 86 130 94 133 102', RED_DARK, 4)
    // the string: a band, two loops, two tassels
    + cord('M118 66C138 78 150 96 152 112', GOLD, 5) + cord('M122 64C146 70 164 84 172 96', GOLD, 5)
    + shape('M146 110H159L163 130H143Z', GOLD, 3.4) + shape('M167 94L178 90L187 108L170 115Z', GOLD, 3.4)
    + shape('M64 57H136C142 57 142 72 136 72H64C58 72 58 57 64 57Z', GOLD, 4.4) + line('M68 61.5H128', '#FFE99A', 3)
    + shape('M118 64C126 44 150 44 146 58C144 66 130 68 118 64ZM118 64C108 46 86 46 90 58C92 66 106 68 118 64Z', '#FFD75E', 4) + disc(118, 64, 7, GOLD, 4)
    // the gold plate with its character
    + disc(98, 144, 40, GOLD, 4.4) + `<circle cx="98" cy="144" r="33" fill="#FFF0BD" stroke="${GOLD_DARK}" stroke-width="2.4"/>`
    + `<text x="98" y="162" text-anchor="middle" font-size="50" fill="${RED}" style="font-family: var(--tk-font-sign)">福</text>`;
  return svg;
}
