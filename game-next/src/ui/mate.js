// Who helps, at the end of the counter: 阿嬷 (game/grandma.js), who stays all evening, and Ah Boy.
// Ah Boy (game/staff.js MATE) at the end of the counter: his face, and a dot for every portion he still does by
// himself in this level. Once he is through he goes; what he has put on the fire carries his face (hudparts.js ringNode).
import { h, prefersLessMotion } from './dom.js';
import { staffIcon, amaIcon } from './lifeicons.js';
import { MATE } from '../game/staff.js';

export const mateFace = () => staffIcon(MATE);

/** { el, frame(state, at) }; at = where the counter's edge is (the stage's anchor 'edge'). */
export function createMate() {
  const dots = h('b'), el = h('div', { class: 'tk-mate', 'aria-hidden': 'true', hidden: true }, h('u', null, mateFace()), dots);
  const ama = h('div', { class: 'tk-mate is-ama', 'aria-hidden': 'true', hidden: true }, h('u', null, amaIcon()));
  let shown = null, spot = null;
  return {
    els: [ama, el],
    start() { shown = spot = null; el.hidden = ama.hidden = true; el.classList.remove('is-gone'); },
    frame(state, at) {
      if (!at.visible) return;
      const y = at.y.toFixed(0);
      if (spot !== y) { spot = y; el.style.transform = ama.style.transform = `translateY(${y}px) translateY(-50%)`; ama.hidden = !state.anyOrder; ama.classList.toggle('is-second', !!state.mate); }
      if (!state.mate || shown === state.mate.left) return;
      const did = shown !== null;
      shown = state.mate.left;
      el.hidden = false;
      dots.replaceChildren(...Array.from({ length: shown }, () => h('i')));
      el.classList.toggle('is-gone', shown === 0);
      if (did && !prefersLessMotion()) el.firstChild.animate?.([{ transform: 'none' }, { transform: 'translateY(-9px) scale(1.12)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
    },
  };
}
