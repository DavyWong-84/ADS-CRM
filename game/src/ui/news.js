// 店里添了新东西: shown once to a player who already had stars before there were skills, bags and
// the rest (game/collection.js catchUp). It explains what is open by now, with the steps of the 怎么玩
// sheet, and says which skill shards were made up for.
import { h } from './dom.js';
import { button, sheetBar, helpStep } from './parts.js';
import { skillIcon } from './skillicons.js';
import { t } from '../lang/lang.js';

/** @param {{ getSave: Function, closeSheet: Function, on: object, plus: object, steps: () => object[] }} ctx */
export function createNews({ getSave, closeSheet, on, plus, steps }) {
  const el = h('section', { class: 'tk-sheet tk-help', hidden: true });

  function render() {
    // newsHome: skills and bags were explained to this player before, only the home page is new
    const { kit: { shards }, seen } = getSave(), onlyHome = seen.newsHome === true;
    const given = plus.powers.SKILL_ORDER.filter((id) => !onlyHome && shards[id] > 0);
    el.replaceChildren(
      sheetBar(onlyHome ? t('现在有主页了') : t('店里添了新东西'), closeSheet),
      h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },
        given.length > 0 && h('div', { class: 'tk-note tks-newsgift' },
          h('p', { class: 'tk-note__text' }, t('以前过的关，技能碎片都补给你了。到主页的「后厨」里升级：')),
          h('ul', { class: 'tks-newsgift__row' }, given.map((id) => h('li', null, skillIcon(id), h('b', null, `×${shards[id]}`))))),
        h('ol', { class: 'tk-helplist' }, steps().filter((step) => step.home || !onlyHome).map(helpStep)),
        h('div', { class: 'tk-actions' }, button(t('明白了'), { variant: 'red', onclick: closeSheet })))));
  }

  return { el, render, closed: () => on.newsRead() };
}
