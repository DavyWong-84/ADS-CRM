// 名片: what a tap on the picture at the top left shows. To look at, not to work with: how far the next level is, what
// he wears, what he was born with, and the other pictures he can choose. What is raised is raised on the page 头家.
import { h, glyph } from './dom.js';
import { page, win, meter, face as faceOf } from './neat.js';
import { facePicture, clay } from './lifeparts.js';
import { lookPicture } from './heropanel.js';
import { MIGHT_SHOWN, LOOK_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

/** The picture itself: { size }. */
export function portrait(plus, save, size) {
  const chosen = save.hero.face, { hero } = plus, who = hero.figureOf(save);
  if (chosen) return faceOf(chosen, { size, cls: 'nr-face' });
  return h('span', { class: 'nr-me', style: { '--w': size + 'px' } }, h('img', { src: facePicture(who ?? 'chen'), alt: '', draggable: 'false' }));
}

/** @param {object} ctx  see createMenus (menus.js); of `on`: portrait(face) */
export function createNameCard({ data, plus, on, getSave, closeSheet, sfx }) {
  const { hero, powers } = plus, { LOOKS, RARITY_NAMES } = powers, { el, put } = page('is-over nr-card');
  let choosing = false, chosenRow = null;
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
  // 战斗力 and what it is made of. A tap on a value: the line at the foot, always as high, says where it comes from.
  const shownAs = (value, unit) => (unit.endsWith('%') ? `${unit === '+%' && value > 0 ? '+' : ''}${(value * 100).toFixed(value > 0 && value < 0.1 ? 1 : 0)}%` : Math.round(value).toLocaleString('en-US'));
  function whole(save, { level, into, need, left, more, talent, gear }) {
    const might = plus.might.mightOf(save, data), n = (value) => value.toLocaleString('en-US'), rows = might.groups.flatMap((group) => group.rows), now = rows.find(({ id }) => id === chosenRow) ?? (LOOK_SHOWN ? might.groups[1]?.rows[0] : undefined);
    const tap = (id) => { chosenRow = chosenRow === id ? null : id; sfx('tap'); render(); };
    return [
      h('div', { class: 'nr-top' }, h('button', { class: 'nr-change tk-on', type: 'button', onclick: () => turn(true) }, portrait(plus, save, 62), h('span', null, t('换头像'))),
        h('div', null, h('h2', null, hero.character(save)?.name ?? t('头家'), h('b', null, t`${level} 级`)), meter(need === null ? 1 : into, need ?? 1, LOOK_SHOWN && need !== null && `${into}/${need}`, 'is-blue'),
          h('p', null, need === null ? t('满级') : [!LOOK_SHOWN && t`还差 ${left} 经验`, h('span', null, LOOK_SHOWN ? t`再打 ${more} 关升级` : t`大约再打 ${more} 关`)]))),
      h('div', { class: 'nr-might' }, clay('might'), h('div', null, h('span', null, t('战斗力')), h('b', null, n(might.total))), h('p', null, h('span', null, t('外卖')), h('b', null, n(might.fight)), h('span', null, t('煮菜')), h('b', null, n(might.cook)))),
      h('ul', { class: 'nr-gear' }, ['wok', 'outfit'].map((slot) => h('li', null, h('img', { src: lookPicture(hero.wornLook(save, slot), hero.figureOf(save)), alt: '', draggable: 'false' }), h('span', null, kind(gear(slot))))), talent && h('li', null, h('i', null, glyph('star')), h('span', null, t`天赋 ${talent.level} 级`))),
      might.groups.map(({ id, name, rows: list }) => h('section', { class: 'nr-group is-' + id }, h('h3', null, name),
        h('div', null, list.map((one) => h('button', { class: 'tk-on' + ((LOOK_SHOWN ? one === now : one.id === chosenRow) ? ' is-on' : '') + (one.value ? '' : ' is-none'), type: 'button', 'aria-pressed': String(one.id === chosenRow), onclick: () => tap(one.id) }, h('span', null, one.name), h('b', null, shownAs(one.value, one.unit))))))),
      h('div', { class: 'nr-from' }, now ? [h('b', null, now.name), now.from.length ? now.from.map(({ name, value, unit = now.unit }) => h('span', null, name + ' ', h('b', null, shownAs(value, unit)))) : h('span', null, t('还没有'))] : !LOOK_SHOWN && h('span', { class: 'is-hint' }, t('点一个数字，看它从哪里来'))),
    ];
  }
  function render() {
    if (el.hidden) { choosing = false; chosenRow = null; }
    const save = getSave(), { level, into, need } = hero.heroLevel(save), left = need === null ? 0 : need - into, talent = hero.talentState(save), gear = (slot) => hero.gearState(save, slot);
    const more = Math.ceil(left / hero.levelXp(save, { stars: 3, first: true, endless: false, served: 0 })), earns = (1 + hero.allEffects(save, data).price) * (1 + hero.incomeShare(save)) - 1;
    if (choosing) { put([], null, win(t('换头像'), () => turn(false), pictures(save), { wide: 320 })); return; }
    if (MIGHT_SHOWN) { put([], null, win(LOOK_SHOWN ? t('详细属性') : null, closeSheet, whole(save, { level, into, need, left, more, talent, gear }), { wide: 372, cls: 'nr-win is-whole' })); return; }
    put([], null, win(null, closeSheet, [
      h('div', { class: 'nr-top' }, h('button', { class: 'nr-change tk-on', type: 'button', onclick: () => turn(true) }, portrait(plus, save, 68), h('span', null, t('换头像'))),
        h('div', null, h('h2', null, hero.character(save)?.name ?? t('头家'), h('b', null, t`${level} 级`)), meter(need === null ? 1 : into, need ?? 1, LOOK_SHOWN && need !== null && `${into}/${need}`, 'is-blue'),
          h('p', null, need === null ? t('满级') : [!LOOK_SHOWN && t`还差 ${left} 经验`, h('span', null, LOOK_SHOWN ? t`再打 ${more} 关升级` : t`大约再打 ${more} 关`)]))),
      h('ul', { class: 'nt-card nt-rows nr-facts' },
        ['wok', 'outfit'].map((slot) => fact(h('img', { src: lookPicture(hero.wornLook(save, slot), hero.figureOf(save)), alt: '', draggable: 'false' }), LOOKS[hero.wornLook(save, slot)].name, kind(gear(slot)))),
        talent && fact(glyph('star'), talent.name, t`天赋 ${talent.level} 级`),
        fact(h('img', { src: 'assets/ui/coin.webp', alt: '', draggable: 'false' }), t('每道菜多赚'), `+${Math.round(earns * 1000) / 10}%`, 'nt-up')),
    ], { wide: 310, cls: 'nr-win' }));
  }
  return { card: { el, render } };
}
