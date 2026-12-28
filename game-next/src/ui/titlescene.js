// The first page as a picture: the night street, the player's 头家 tossing the wok, two people eating, a cat asleep.
// The picture is made of layers (tools: Blender), so that everything moves a little; the shop behind him is the one
// the player has come to: the cart by the road, the 茶室, the 大炒, the 酒楼.
import { h } from './dom.js';
import { language } from '../lang/lang.js';
import { TITLE_LAYERS, TITLE_BULBS, LOGO_FIRE } from './titlelayers.js';

const place = ([left, top, wide, high]) => ({ left: left + '%', top: top + '%', width: wide + '%', height: high + '%' });
// Smaller than the asking for it: a link may hold 512 files
const SMALL = {
  tail: 'data:image/webp;base64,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',
};
const picture = (name) => SMALL[name] ?? `assets/title/${name}.webp`;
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
