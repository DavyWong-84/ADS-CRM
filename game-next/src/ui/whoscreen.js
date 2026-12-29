// 选一位头家: shown once, before the first level (or at the next visit of a player from before there was a
// choice). One of the four stands large on a round stone with his name on it, the next ones wait behind him;
// a swipe, the arrows or the four heads below turn to another. Under them the 50 points he begins with (the
// strongest in red) and what he is born with. The rules are in game/hero.js.
import { h, glyph, prefersLessMotion } from './dom.js';
import { personPicture, facePicture } from './lifeparts.js';
import { attrIcon } from './lifeicons.js';
import { page, main, heading, info } from './neat.js';
import { radar } from './radar.js';
import { LOOK_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

const SWIPE = 36;                                  // px a finger has to go sideways to turn

export function createWhoScreen({ on, plus }) {
  const { CHARACTERS, CHARACTER_ORDER, ATTR_ORDER, ATTRS, TALENTS, talentLine } = plus.hero;
  const { el, put } = page('ng-page');
  const at = (step) => CHARACTER_ORDER[(CHARACTER_ORDER.indexOf(who) + step + CHARACTER_ORDER.length) % CHARACTER_ORDER.length];
  let who = CHARACTER_ORDER[0], from = null;

  function choose(id, side = Math.sign(CHARACTER_ORDER.indexOf(id) - CHARACTER_ORDER.indexOf(who))) {
    if (id === who) return;
    who = id;
    render();
    if (prefersLessMotion()) return;
    el.querySelector('.ng-big').animate([{ translate: `${side * 46}px 0`, scale: 0.86, opacity: 0.2 }, { translate: '0 -9px', scale: 1.02, opacity: 1, offset: 0.62 }, { translate: '0 0', scale: 1 }], { duration: 380, easing: 'cubic-bezier(.3, .7, .4, 1)' });
    el.querySelector('.ng-name').animate([{ scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 260, easing: 'ease-out' });
  }

  const person = (id, cls) => h('img', { class: cls, src: personPicture(id), alt: '', draggable: 'false', decoding: 'sync' });
  const turn = (step, name) => h('button', { class: 'ng-turn tk-on ' + (step < 0 ? 'is-left' : 'is-right'), type: 'button', 'aria-label': name, onclick: () => choose(at(step), step) }, glyph(step < 0 ? 'back' : 'next'));
  const about = () => [h('div', { class: 'ng-about' }, ATTR_ORDER.map((id) => h('p', null, attrIcon(id), h('b', null, ATTRS[id].name), h('span', null, ATTRS[id].does)))),
    h('p', null, h('b', null, t`天赋：${TALENTS[who].name}`), ' ', talentLine(who))];

  function render() {
    const { name, nick, was, base } = CHARACTERS[who], strong = ATTR_ORDER.reduce((most, attr) => (base[attr] > base[most] ? attr : most));
    put([
      h('i', { class: 'ng-street' }),
      h('h1', { class: 'ng-title' }, t('先选一位头家')),
      h('div', { class: 'ng-stage', onpointerdown: (event) => { from = event.clientX; }, onpointerup: (event) => { const way = from === null ? 0 : event.clientX - from; from = null; if (Math.abs(way) > SWIPE) choose(at(way < 0 ? 1 : -1), way < 0 ? 1 : -1); }, onpointercancel: () => { from = null; } },
        person(at(-1), 'ng-side is-left'), person(at(1), 'ng-side is-right'),
        h('div', { class: 'ng-stand' }, h('img', { class: 'ng-stone', src: 'assets/hero/stand.webp', alt: '', draggable: 'false' }), person(who, 'ng-big'), h('b', { class: 'ng-name' }, name, h('small', null, nick))),
        turn(-1, t('上一位')), turn(1, t('下一位'))),
      h('div', { class: 'ng-panel' + (LOOK_SHOWN ? ' is-web' : '') },
        h('div', { class: 'ng-four', role: 'group', 'aria-label': t('先选一位头家') }, CHARACTER_ORDER.map((id) =>
          h('button', { class: 'tk-on' + (id === who ? ' is-on' : ''), type: 'button', 'aria-pressed': String(id === who), 'aria-label': `${CHARACTERS[id].name}，${CHARACTERS[id].was}`, onclick: () => choose(id) },
            h('img', { src: facePicture(id), alt: '', draggable: 'false', decoding: 'sync' }), h('b', null, CHARACTERS[id].name)))),
        LOOK_SHOWN ? radar(ATTR_ORDER.map((id) => ({ id, icon: attrIcon(id), name: ATTRS[id].name, value: base[id] })), { full: 20, bend: 1, key: 'who' }) : h('div', { class: 'ng-attrs' }, ATTR_ORDER.map((id) => h('div', { class: id === strong ? 'is-best' : '', 'aria-label': `${ATTRS[id].name} ${base[id]}` }, attrIcon(id), h('b', null, String(base[id]))))),
        LOOK_SHOWN ? heading([TALENTS[who].name, info(`${name}（${was}）`, about)]) : h('p', { class: 'ng-gift' }, h('b', null, TALENTS[who].name), h('i', null, '·'), h('span', null, talentLine(who)), info(`${name}（${was}）`, about)),
        h('p', { class: 'ng-once' }, glyph('lock'), t('确定后不能更换')),
        main(t`就选${name}`, () => on.chooseWho(who))),
    ]);
  }

  return { el, render };
}
