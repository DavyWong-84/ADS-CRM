// Small building blocks shared by the menu screens and the sheets.
import { h, glyph } from './dom.js';
import { big } from './lifeparts.js';
import { t } from '../lang/lang.js';

/**
 * `dot`: a short text for a red dot on the button's corner ("there is something new behind
 * this"); the text is what a screen reader says for it. null = no dot.
 */
export function button(label, { variant = 'paper', icon = null, onclick, disabled = false, cls = '', dot = null } = {}) {
  return h('button', { class: `tk-btn tk-btn--${variant} ${cls} tk-on`, type: 'button', onclick, disabled },
    icon && glyph(icon), h('span', null, label),
    dot && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': dot }));
}

export function iconButton(icon, label, onclick, cls = '') {
  return h('button', { class: `tk-iconbtn ${cls} tk-on`, type: 'button', 'aria-label': label, onclick }, glyph(icon));
}

export function coins(amount) {
  return h('div', { class: 'tk-coins', 'aria-label': t`金币 ${amount}` }, h('i', { class: 'tk-coin' }), h('span', null, big(amount)));
}

export function stars(count, cls = '') {
  return h('span', { class: `tk-stars ${cls}`, 'aria-label': t`${count} 颗星` },
    [0, 1, 2].map((i) => h('i', { class: i < count ? 'is-on' : '' }, glyph('star'))));
}

/** The top bar of a sheet: back arrow, title, and one optional thing on the right. */
export function sheetBar(titleText, onBack, right = null) {
  return h('header', { class: 'tk-bar' },
    iconButton('back', t('返回'), onBack),
    h('h2', { class: 'tk-bar__title' }, titleText),
    h('span', { class: 'tk-bar__gap' }),
    right);
}

/** One numbered step of a guide: { picture, title, text }. */
export const helpStep = ({ picture, title, text }, i) => h('li', { class: 'tk-helpstep' },
  h('span', { class: 'tk-helpstep__no' }, String(i + 1)),
  h('div', { class: 'tk-helpstep__pic' }, picture),
  h('div', { class: 'tk-helpstep__text' }, h('h3', null, title), h('p', null, text)));
