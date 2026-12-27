// 选一位头家: shown once, before the first level (or at the next visit of a player from before there was a
// choice). Four people side by side, 50 points each, spread differently: a tap lights one and says in one card
// who that is, what is strong and what the talent does. The rules are in game/hero.js.
import { h, prefersLessMotion } from './dom.js';
import { personPicture } from './lifeparts.js';
import { attrIcon } from './lifeicons.js';
import { page, main } from './neat.js';
import { t } from '../lang/lang.js';

export function createWhoScreen({ on, plus }) {
  const { CHARACTERS, CHARACTER_ORDER, ATTR_ORDER, ATTRS, TALENTS, talentLine } = plus.hero;
  const { el, put } = page('ng-page');
  let who = CHARACTER_ORDER[0];

  function choose(id) {
    if (id === who) return;
    who = id;
    render();
    const figure = el.querySelector('.ng-one.is-on img');
    if (!prefersLessMotion()) figure.animate([{ translate: '0 0' }, { translate: '0 -12px' }, { translate: '0 0' }], { duration: 320, easing: 'ease-out' });
  }

  function render() {
    const { name, was, base } = CHARACTERS[who], strong = ATTR_ORDER.reduce((most, attr) => (base[attr] > base[most] ? attr : most));
    put([
      h('div', { class: 'ng-who' },
        h('h1', null, t('先选一位头家')),
        h('div', { class: 'ng-four', role: 'group', 'aria-label': t('先选一位头家') }, CHARACTER_ORDER.map((id) =>
          h('button', { class: 'ng-one tk-on' + (id === who ? ' is-on' : ''), type: 'button', 'aria-pressed': String(id === who), 'aria-label': `${CHARACTERS[id].name}，${CHARACTERS[id].was}`, onclick: () => choose(id) },
            h('img', { src: personPicture(id), alt: '', draggable: 'false', decoding: 'sync' }), h('b', null, CHARACTERS[id].name)))),
        h('div', { class: 'nt-card ng-card' },
          h('h2', null, name, h('small', null, was)),
          h('div', { class: 'ng-attrs' }, ATTR_ORDER.map((id) => h('div', { class: id === strong ? 'is-best' : '' }, attrIcon(id), h('b', null, String(base[id])), h('span', null, ATTRS[id].name)))),
          h('p', null, h('b', null, t`${ATTRS[strong].name}最高`), ATTRS[strong].does),
          h('p', null, h('b', null, t`天赋：${TALENTS[who].name}`), talentLine(who))),
        h('p', { class: 'ng-once' }, t('确定后不能更换')),
        main(t`就选${name}`, () => on.chooseWho(who))),
    ]);
  }

  return { el, render };
}
