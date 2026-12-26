// 背包: everything the player has collected, on one page: shards, pieces, cards, building materials, staff.
// Coins and 钻石 are not in it, they stand at the top of the game. Only what is there is shown, and every
// tile opens the page where the thing is used. Same shape as the other sheets: { el, render() }, redrawn
// by the shell (ui.js) after every change of the save.
import { h } from './dom.js';
import { sheetBar } from './parts.js';
import { kitchenTabs } from './kitchen.js';
import { shardIcon } from './skillicons.js';
import { pieceIcon, stockIcon, staffIcon, cardIcon, packPicture, GRADE_COLOURS } from './lifeicons.js';
import { big } from './lifeparts.js';
import { t } from '../lang/lang.js';

/**
 * What is in the backpack: [{ id, title, things: [{ id, icon, name, count, open: [sheet, params], colour? }] }],
 * without what the player has none of.
 */
function packSections(save, plus) {
  const { SKILLS, SKILL_ORDER, LOOK_SLOTS } = plus.powers, { MATERIALS, MATERIAL_IDS, GRADES, stockOf } = plus.staff, { kit } = save;
  const cards = Object.values(kit.cards).reduce((sum, count) => sum + count, 0);
  return [
    { id: 'shards', title: t('碎片'), things: [
      ...SKILL_ORDER.map((id) => ({ id, icon: () => shardIcon(id), name: SKILLS[id].short, count: kit.shards[id] ?? 0, open: ['album', { tab: 'skills' }] })),
      ...Object.keys(LOOK_SLOTS).map((slot) => ({ id: slot, icon: () => pieceIcon(slot), name: LOOK_SLOTS[slot].name, count: kit.pieces[slot] ?? 0, open: ['hero', { slot }] })),
      { id: 'cards', icon: cardIcon, name: t('食材卡'), count: cards, open: ['album', { tab: 'materials' }] },
    ] },
    { id: 'stock', title: t('建材'), things: [...MATERIAL_IDS, 'nest', 'jokerA'].map((id) => ({ id, icon: () => stockIcon(id), name: MATERIALS[id].name, count: stockOf(save, id), open: !MATERIAL_IDS.includes(id) ? ['staff', { tab: 'merge' }] : ['draw', { kind: 'stock' }] })) },
    { id: 'staff', title: t('员工'), things: GRADES.map(({ letter, name }, grade) => ({
      id: 'grade' + grade, icon: () => staffIcon({ grade, face: grade }), name, letter, colour: GRADE_COLOURS[grade],
      count: save.staff.list.filter((one) => one.grade === grade).length, open: ['staff', { tab: 'team' }],
    })).reverse() },
  ].map((section) => ({ ...section, things: section.things.filter(({ count }) => count > 0) })).filter(({ things }) => things.length > 0);
}

/** @param {object} ctx  see createMenus (menus.js) */
export function createPackSheet({ plus, getSave, show, closeSheet }) {
  const body = h('div', { class: 'tkb-body' }), el = h('section', { class: 'tk-sheet tkb-pack', hidden: true }, body);

  const tile = ({ id, icon, name, letter, count, colour, open }) => h('button', {
    class: `tkb-tile is-${id} tk-on`, type: 'button', style: colour ? { '--grade': colour } : {}, 'aria-label': `${name} ×${count}`, onclick: () => show(...open),
  }, h('span', { class: 'tkb-tile__pic' }, icon(), letter && h('i', { class: 'tkm-letter' }, letter)), h('b', null, big(count)), h('small', null, name));

  function render() {
    const sections = packSections(getSave(), plus), top = body.querySelector('.tk-scroll')?.scrollTop ?? 0;
    body.replaceChildren(
      sheetBar(t('后厨'), closeSheet),
      kitchenTabs({ show, closeSheet }, 'pack'),
      h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tkb-col' }, sections.length
        ? sections.map(({ id, title, things }) => h('section', { class: `tkb-part is-${id}` }, h('h3', { class: 'tkb-title' }, title), h('div', { class: 'tkb-grid' }, things.map(tile))))
        : h('p', { class: 'tkb-none' }, packPicture(), h('span', null, t('背包还是空的'))))));
    body.querySelector('.tk-scroll').scrollTop = top;
  }
  return { pack: { el, render } };
}
