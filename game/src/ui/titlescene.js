// The first page as a picture: the night street, the player's 头家 tossing the wok, two people eating, a cat asleep.
// The picture is made of layers (tools: Blender), so that everything moves a little; the shop behind him is the one
// the player has come to: the cart by the road, the 茶室, the 大炒, the 酒楼.
import { h } from './dom.js';
import { language } from '../lang/lang.js';
import { TITLE_LAYERS, TITLE_BULBS, LOGO_FIRE } from './titlelayers.js';

const place = ([left, top, wide, high]) => ({ left: left + '%', top: top + '%', width: wide + '%', height: high + '%' });
const picture = (name) => `assets/title/${name}.webp`;
const layer = (name, cls = name) => h('img', { class: `tkt-layer is-${cls}`, src: picture(name), alt: '', draggable: 'false', decoding: 'async', style: place(TITLE_LAYERS[name]) });
const many = (n, cls) => Array.from({ length: n }, (_, i) => h('i', { class: cls, style: { '--i': i } }));

/** @param {string} who one of the four 头家   @param {string} venue where he has come to (one that has no picture yet shows the cart) */
export function titleScene(who, venue) {
  const at = TITLE_LAYERS[`cart-${venue}`] ? venue : 'hawker';
  return h('div', { class: 'tkt-scene', 'aria-hidden': 'true' },
    h('div', { class: 'tkt-art' },
      h('img', { class: 'tkt-back', src: picture(`bg-${at}`), alt: '', draggable: 'false', decoding: 'async' }),
      TITLE_BULBS.map(([left, top], i) => h('i', { class: 'tkt-bulb', style: { left: left + '%', top: top + '%', '--i': i } })),
      h('img', { class: 'tkt-ride', src: picture('ride'), alt: '', draggable: 'false', decoding: 'async' }),
      layer(`hero-${who}`, 'hero'), layer(`cart-${at}`, 'cart'), layer('wok'), layer('fire'), layer('fly'), many(3, 'tkt-steam'), many(9, 'tkt-spark'),
      layer('guest2'), layer('guest1'), layer('tail'), layer('cat'), h('b', { class: 'tkt-sleep' }, 'z', h('b', null, 'z')), layer('blossom')),
    h('i', { class: 'tkt-foot' }));
}

/** The name of the game in fat letters, a flame behind them. */
export function titleSign(name) {
  const l = language() === 'th' ? 'th' : 'zh';
  return h('h1', { class: `tkt-sign is-${l}` },
    h('img', { class: 'tkt-sign__fire', src: picture(`logofire-${l}`), alt: '', draggable: 'false', style: place(LOGO_FIRE[l]) }),
    h('img', { class: 'tkt-sign__name', src: picture(`logo-${l}`), alt: name, draggable: 'false' }));
}
