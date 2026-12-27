// What comes by in a level (game/happenings.js), on the overlay: what is called out when it comes, and the small clock
// at the edge of the counter while it lasts. In the kitchen itself: stage/flatstage.js.
import { h } from './dom.js';

export const HAPPEN_SHEET = './assets/ui/happen.webp';          // 4 x 2 pictures of 4 : 3, in this order
const ORDER = ['rain', 'match', 'bus', 'payday', 'live', 'lion', 'durian', 'dark'];
export const HAPPEN_MS = 2300;                                 // matches tk-happen-in (cooking.css)

/** One of the pictures, as wide as its class makes it. */
export function happenPic(id, cls = '') {
  const at = ORDER.indexOf(id);
  return h('i', { class: 'tk-hp ' + cls, 'aria-hidden': 'true', style: { 'background-image': `url("${new URL(HAPPEN_SHEET, document.baseURI).href}")`, 'background-position': `${(at % 4) * 100 / 3}% ${Math.floor(at / 4) * 100}%` } });
}

export const happenBanner = ({ id, name, line }) => [happenPic(id), h('span', null, h('b', null, name), h('small', null, line))];

/** The clock: { el, frame(state, rule, at) }; at = where the counter's edge is (the stage's anchor 'edge'). */
export function createHappenClock() {
  const pic = h('u'), tag = h('b'), el = h('div', { class: 'tk-happen', hidden: true }, pic, tag);
  let shown = null, step = -1;
  return {
    el,
    frame(state, rule, at) {
      const now = rule?.tag && state.happening && at.visible ? state.happening : null;
      if (shown !== now?.id) {
        shown = now?.id;
        el.hidden = !now;
        if (now) { pic.replaceChildren(happenPic(now.id)); tag.textContent = rule.tag; }
        step = -1;
      }
      if (!now) return;
      el.style.transform = `translate(6px, ${at.y.toFixed(0)}px) translateY(-50%)`;
      const left = Math.ceil(now.left / now.total * 90);
      if (left !== step) { step = left; pic.style.setProperty('--left', `${left * 4}deg`); el.classList.toggle('is-late', now.left < 4); }
    },
  };
}
