// The pages around a level in the bright look (upcoming.js BRIGHT): the stall with its blackboard before it, the bill after it.
// Above: a picture to look at. Below, within reach of the thumb: everything that is tapped.
import { h, glyph } from './dom.js';
import { t } from '../lang/lang.js';
import { dishPicture } from '../stage/foodpictures.js';

const PIC = 'assets/scenes/', STALLS = { hawker: 3, kopitiam: 0, daichow: 0, restaurant: 0 };       // venues whose front is drawn; at the first one it shows how many woks there are, up to three
const picture = (name, cls) => h('img', { class: cls, src: `${PIC}${name}.webp`, alt: '', draggable: 'false', decoding: 'async' });
// how wide a word is, in Chinese letters: Thai and Latin letters are about half as wide, and Thai vowels take no room at all
export const width = (text) => [...text].reduce((sum, c) => sum + (/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(c) ? 0 : c.charCodeAt(0) > 0x2E80 ? 1 : 0.56), 0);
export const fitted = (text) => ({ '--letters': Math.max(4, width(text)).toFixed(1) });

/** The purple bar at the top: back, the name of the page, and what stands on its right. */
export const topBar = (name, back, right = null) => h('header', { class: 'tkb-bar' },
  h('button', { class: 'tkb-round tk-on', type: 'button', 'aria-label': back.label, onclick: back.go }, glyph(back.icon ?? 'back')),
  h('h2', { class: 'tkb-bar__name', style: fitted(name) }, name),
  right ?? h('i', { class: 'tkb-bar__gap' }));

/** The 头家 beside the stall, which shows as many woks as he has. */
export function stallScene({ who, stageId, woks, sign }) {
  const most = STALLS[stageId];
  return h('div', { class: 'tkb-scene' + (most === undefined ? ' is-plain' : ''), 'aria-hidden': 'true' },
    most !== undefined && h('div', { class: `tkb-stall is-${stageId}` }, picture(`stall-${most ? Math.min(most, Math.max(1, woks)) : stageId}`, ''), h('b', { class: 'tkb-stall__sign', style: fitted(sign) }, sign), h('i', { class: 'tkb-stall__light' })),
    picture(`hero-${who}-point`, 'tkb-hero is-point'));
}

/** After the level: the 头家 holds up the dish that sold best; without a star he says "come on, once more". */
export function billScene({ who, dish, stars }) {
  const food = stars > 0 && dish ? dishPicture(dish) : null;
  return h('div', { class: 'tkb-scene is-bill', 'aria-hidden': 'true' },
    h('div', { class: 'tkb-cheer' + (stars ? ' is-glad' : '') },
      picture(`hero-${who}-${stars ? 'good' : 'try'}`, 'tkb-hero'),
      food && h('span', { class: 'tkb-served' }, h('img', { src: food, alt: '', draggable: 'false' }), h('i', { class: 'tkb-rays' }))));
}

export const redButton = (label, onclick, more = null) => h('button', { class: 'tkb-red tk-on', type: 'button', onclick }, h('span', null, label), more);
export const creamButton = (label, onclick, cls = '') => h('button', { class: `tkb-cream tk-on ${cls}`, type: 'button', onclick }, h('span', null, label));
export const yellowButton = (label, onclick, cls = '') => h('button', { class: `tkb-yellow tk-on ${cls}`, type: 'button', onclick }, label);

