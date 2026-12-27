// The first page as a picture: the player's 头家 tossing the wok at the cart, under the sign of the game.
// The picture is made of layers (tools: Blender), so that the fire flickers, the food hops and the sign swings.
import { h } from './dom.js';
import { language } from '../lang/lang.js';
import { TITLE_LAYERS } from './titlelayers.js';

const ORDER = ['bg', 'hero', 'wok', 'fire', 'fly'];
const place = ([left, top, wide, high]) => ({ left: left + '%', top: top + '%', width: wide + '%', height: high + '%' });
const layer = (name, cls) => h('img', { class: `tkt-layer is-${cls}`, src: `assets/title/${name}.webp`, alt: '', draggable: 'false', decoding: 'async', style: place(TITLE_LAYERS[name]) });

/** @param {string} who one of the four 头家 */
export const titleScene = (who) => h('div', { class: 'tkt-scene', 'aria-hidden': 'true' },
  h('div', { class: 'tkt-art' }, ORDER.map((name) => layer(name === 'hero' ? `hero-${who}` : name, name)), h('i', { class: 'tkt-steam' }), h('i', { class: 'tkt-steam' }), h('i', { class: 'tkt-steam' }),
    Array.from({ length: 9 }, (_, i) => h('i', { class: 'tkt-spark', style: { '--i': i } }))),
  h('i', { class: 'tkt-foot' }));

export const titleSign = (name, line) => h('h1', { class: 'tkt-sign' }, h('img', { src: `assets/title/sign-${language() === 'th' ? 'th' : 'zh'}.webp`, alt: `${name} · ${line}`, draggable: 'false' }));
