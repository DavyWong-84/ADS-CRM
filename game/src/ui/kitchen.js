// 后厨: one button of the dock for four pages that belong together: what he can do (技能), what he cooks
// with (食材), what he cooks (菜谱) and what lies in store (背包). Each page is a sheet of its own; the
// row of tabs under the title changes from one to the next, and the way back leads home from any of them.
import { h } from './dom.js';
import { t } from '../lang/lang.js';

const PAGES = () => [
  { id: 'skills', name: t('技能'), open: ['album', { tab: 'skills' }] },
  { id: 'materials', name: t('食材'), open: ['album', { tab: 'materials' }] },
  { id: 'recipes', name: t('菜谱'), open: ['recipes', { kitchen: true }] },
  { id: 'pack', name: t('背包'), open: ['pack'] },
];
/** `dots`: { id: text } for the pages where something waits. */
export const kitchenTabs = ({ show, closeSheet }, current, dots = {}) => h('nav', { class: 'tk-tabs', 'aria-label': t('后厨') }, PAGES().map(({ id, name, open }) =>
  h('button', { class: 'tk-tab tk-on' + (id === current ? ' is-current' : ''), type: 'button', 'aria-pressed': String(id === current), 'data-tkx': 'tab-' + id, onclick: () => { if (id === current) return; closeSheet(); show(...open); } },
    h('span', null, name), dots[id] && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': dots[id] }))));
