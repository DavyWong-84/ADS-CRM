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

/** The 「！」 of a panel or a bar that is not a sheetBar. */
export const infoButton = (host, title, content) => h('button', { class: 'tk-info tk-on', type: 'button', 'aria-label': t`${title}：说明`, onclick: () => infoWindow(typeof host === 'function' ? host() : host, title, content()) }, '!');

/**
 * The top bar of a sheet: back arrow, title, and one optional thing on the right.
 * `info`: what explains this page, as nodes; it waits behind a 「！」 beside the title.
 */
export function sheetBar(titleText, onBack, right = null, info = null) {
  return h('header', { class: 'tk-bar' },
    iconButton('back', t('返回'), onBack),
    h('h2', { class: 'tk-bar__title' }, titleText),
    info && h('button', { class: 'tk-info tk-on', type: 'button', 'aria-label': t`${titleText}：说明`, onclick: (event) => infoWindow(event.currentTarget.closest('.tk-sheet, .tk-screen'), titleText, info()) }, '!'),
    h('span', { class: 'tk-bar__gap' }),
    right);
}

/** One numbered step of a guide: { picture, title, text }. */
export const helpStep = ({ picture, title, text }, i) => h('li', { class: 'tk-helpstep' },
  h('span', { class: 'tk-helpstep__no' }, String(i + 1)),
  h('div', { class: 'tk-helpstep__pic' }, picture),
  h('div', { class: 'tk-helpstep__text' }, h('h3', null, title), h('p', null, text)));

/** A paper note over a sheet or a screen, with what a 「！」 has to say. A tap beside it or on the cross puts it away. */
export function infoWindow(host, titleText, content) {
  const close = () => box.remove();
  const box = h('div', { class: 'tk-note-over', onclick: (event) => { if (event.target === box) close(); } },
    h('div', { class: 'tk-notewin', role: 'dialog', 'aria-modal': 'true', 'aria-label': titleText },
      h('header', null, h('h3', null, titleText), h('button', { class: 'tk-notewin__close tk-on', type: 'button', 'aria-label': t('关闭'), onclick: close }, glyph('cross'))),
      h('div', { class: 'tk-notewin__in' }, content)));
  host.querySelector(':scope > .tk-note-over')?.remove();
  host.append(box);
}
