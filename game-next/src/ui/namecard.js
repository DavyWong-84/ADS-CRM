// 名片: what a tap on the picture at the top left shows. To look at, not to work with: how far the next level is, what
// he wears, what he was born with, and the other pictures he can choose. What is raised is raised on the page 头家.
import { h, glyph } from './dom.js';
import { page, win, progress, face as faceOf } from './neat.js';
import { facePicture, personPicture } from './lifeparts.js';
import { lookPicture } from './heropanel.js';
import { t } from '../lang/lang.js';

/** The picture itself: { size }. */
export function portrait(plus, save, size) {
  const chosen = save.hero.face, { hero } = plus, who = hero.figureOf(save);
  if (chosen) return faceOf(chosen, { size, cls: 'nr-face' });
  return h('span', { class: 'nr-me', style: { '--w': size + 'px' } }, h('img', who ? { src: personPicture(who, hero.wornLook(save, 'outfit')), alt: '', draggable: 'false' } : { class: 'is-face', src: facePicture('chen'), alt: '', draggable: 'false' }));
}

/** @param {object} ctx  see createMenus (menus.js); of `on`: portrait(face) */
export function createNameCard({ data, plus, on, getSave, closeSheet, sfx }) {
  const { hero, powers } = plus, { LOOKS, RARITY_NAMES } = powers, { el, put } = page('is-over nr-card');
  let choosing = false;
  const kind = ({ rarity, step }) => (rarity ? t`${RARITY_NAMES[rarity]} ${step} 级` : t('原装'));
  const fact = (picture, name, value, cls = '') => h('li', null, h('i', null, picture), h('span', null, name), h('b', { class: cls }, value));
  const turn = (to) => { choosing = to; sfx('tap'); render(); };
  function pick(face) {
    if (!on.portrait(face).ok) { sfx('error'); return; }
    sfx('happy');
    choosing = false;
    render();
  }
  function pictures(save) {
    const chosen = save.hero.face, all = plus.portrait.portraits(save), cell = (inside, on_, label, go) => h('button', { class: 'tk-on' + (on_ ? ' is-on' : ''), type: 'button', 'aria-label': label, 'aria-pressed': String(on_), onclick: go }, inside, on_ && h('u', null, glyph('check')));
    return h('div', { class: 'nr-pictures' }, cell(portrait(plus, { ...save, hero: { ...save.hero, face: null } }, 52), !chosen, hero.character(save)?.name ?? t('头家'), () => pick(null)),
      all.map((one) => cell(faceOf(one, { size: 52 }), chosen?.face === one.face, plus.staff.staffName(one), () => pick(one.face))));
  }
  function render() {
    if (el.hidden) choosing = false;
    const save = getSave(), { level, into, need } = hero.heroLevel(save), left = need === null ? 0 : need - into, talent = hero.talentState(save), gear = (slot) => hero.gearState(save, slot);
    const more = Math.ceil(left / hero.levelXp(save, { stars: 3, first: true, endless: false, served: 0 })), earns = (1 + hero.allEffects(save, data).price) * (1 + hero.incomeShare(save)) - 1;
    if (choosing) { put([], null, win(t('换头像'), () => turn(false), pictures(save), { wide: 320 })); return; }
    put([], null, win(null, closeSheet, [
      h('div', { class: 'nr-top' }, h('button', { class: 'nr-change tk-on', type: 'button', onclick: () => turn(true) }, portrait(plus, save, 68), h('span', null, t('换头像'))),
        h('div', null, h('h2', null, hero.character(save)?.name ?? t('头家'), h('b', null, t`${level} 级`)), progress(need === null ? 1 : into, need ?? 1, 'is-blue'),
          h('p', null, need === null ? t('满级') : [t`还差 ${left} 经验`, h('span', null, t`大约再打 ${more} 关`)]))),
      h('ul', { class: 'nt-card nt-rows nr-facts' },
        ['wok', 'outfit'].map((slot) => fact(h('img', { src: lookPicture(hero.wornLook(save, slot)), alt: '', draggable: 'false' }), LOOKS[hero.wornLook(save, slot)].name, kind(gear(slot)))),
        talent && fact(glyph('star'), talent.name, t`天赋 ${talent.level} 级`),
        fact(h('img', { src: 'assets/ui/coin.webp', alt: '', draggable: 'false' }), t('每道菜多赚'), `+${Math.round(earns * 1000) / 10}%`, 'nt-up')),
    ], { wide: 310, cls: 'nr-win' }));
  }
  return { card: { el, render } };
}
