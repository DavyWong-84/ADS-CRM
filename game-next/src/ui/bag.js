// 背包: everything the player has collected, in one grid of cells on the page of the 头家: building materials, shards,
// pieces, cards. Coins and 钻石 are not in it, they stand at the top; the staff have their own page. Only what is
// there takes a cell; a tap says what it is and goes where it is used.
import { h } from './dom.js';
import { win, btn } from './neat.js';
import { shardIcon } from './skillicons.js';
import { pieceIcon, stockIcon, sweepIcon } from './lifeicons.js';
import { ingredientIcon, ingredientName } from './dishes.js';
import { big, clay } from './lifeparts.js';
import { DISH_SHOWN, LOOK_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

const COLUMNS = 6, ROWS = 4;             // so many rows stand there even when they are empty

/** @param {object} ctx  see createMenus (menus.js) */
export function createBag({ data, icons, plus, on, show, turnTo, leadBack }) {
  const { SKILLS, SKILL_ORDER, LOOK_SLOTS } = plus.powers, { MATERIALS, MATERIAL_IDS, stockOf } = plus.staff;
  // { id, icon, name, count, use: what it is for, go: the page where that is }
  const things = (save) => [
    ...[['hireTop', 'fine'], ['hire', 'staff'], ['shardTicket', 'skill'], ['bagTicket', 'bag']].map(([id, kind]) => ({ id, icon: () => stockIcon(id), name: MATERIALS[id].name, count: stockOf(save, id), use: kind === 'bag' ? t('抽 1 个福袋，存多久都可以') : kind === 'skill' ? t('抽 1 次技能碎片，存多久都可以') : t('抽 1 位员工，存多久都可以'), go: ['draw', { kind }] })),
    ...[...MATERIAL_IDS, 'hammer', 'scroll', 'nest', 'jokerA', 'jokerS', 'token', 'ember'].map((id) => ({ id, icon: () => stockIcon(id), name: MATERIALS[id].name, count: stockOf(save, id),
      ...(MATERIAL_IDS.includes(id) ? { use: t('装修店铺用的'), go: ['building', {}] } : id === 'hammer' ? { use: t('装修升到 5、10、15、20 级要用'), go: ['building', {}] } : id === 'scroll' ? { use: t('技能升到 20、40、60、80 级要用'), go: ['hero', {}] } : ['token', 'ember'].includes(id) ? { use: id === 'token' ? t('S 级升 SS 级用的') : t('隐藏员工 S 级升 SS 级用的'), go: ['staff', {}] } : { use: id === 'jokerS' ? t('S 级升星时顶 1 张') : t('员工升 A 级、S 级用的'), go: ['staff', id === 'jokerS' && LOOK_SHOWN ? {} : { tab: 'merge' }] }) })),
    ...SKILL_ORDER.map((id) => ({ id, icon: () => shardIcon(id), name: t`${SKILLS[id].short}碎片`, count: save.kit.shards[id] ?? 0, use: t`升级技能「${SKILLS[id].name}」用的`, go: ['hero', { skill: id }] })),
    ...Object.keys(LOOK_SLOTS).map((slot) => ({ id: slot, icon: () => pieceIcon(slot), name: LOOK_SLOTS[slot].piece, count: save.kit.pieces[slot] ?? 0, use: slot === 'wok' ? t('升级镬用的') : t('升级衣服用的'), go: ['hero', { slot }] })),
    ...Object.entries(save.kit.cards).map(([id, count]) => ({ id: 'card:' + id, icon: () => ingredientIcon(data, icons, id), name: t`${ingredientName(data, id)}卡`, count, use: DISH_SHOWN ? t('大客人留下的，菜升级用') : t('大客人留下的，合成更好的食材用'), go: ['kitchen', { tab: DISH_SHOWN ? 'recipes' : 'food' }] })),
    { id: 'sweeps', icon: () => sweepIcon(), name: t('扫荡卡'), count: save.sweeps, use: t('拿过三颗星的关卡，扫一次不用体力'), map: true },
    { id: 'trial', icon: () => clay('pass'), name: t`VIP ${plus.cards.TRIAL_CARD.hours} 小时卡`, count: save.pass.trials, use: t('试用终身卡和月卡的功能'), sheet: 'pass' },
  ].filter(({ count }) => count > 0);

  function grid(save, open) {
    const all = things(save), cells = Math.max(COLUMNS * ROWS, Math.ceil(all.length / COLUMNS) * COLUMNS);
    return h('div', { class: 'nb-grid' }, Array.from({ length: cells }, (_, i) => {
      const one = all[i];
      return one ? h('button', { class: 'tk-on', type: 'button', 'aria-label': `${one.name} ×${one.count}`, onclick: () => open(one.id) }, h('i', null, one.icon()), h('b', null, big(one.count))) : h('span');
    }));
  }
  function thingWindow(save, id, close) {
    const one = things(save).find((thing) => thing.id === id);
    if (!one) return null;
    return win(one.name, close, h('div', { class: 'nb-one' }, LOOK_SHOWN && h('i', { class: 'nb-one__rays' }), LOOK_SHOWN && h('i', { class: 'nb-one__stand' }, clay('podium')), h('i', null, one.icon()), h('div', null, h('p', null, t('有 '), h('b', null, big(one.count))), h('small', null, one.use))), { wide: 270, foot: btn(t('去用'), { kind: 'red', cls: 'is-big', go: () => { close(); if (one.map) on.toMap(); else if (one.sheet) show(one.sheet); else { turnTo(...one.go); if (LOOK_SHOWN && one.go[0] !== 'hero') leadBack('hero', { tab: 'bag' }); } } }) });
  }
  return { grid, thingWindow };
}
