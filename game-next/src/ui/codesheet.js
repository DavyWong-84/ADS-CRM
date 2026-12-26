// 礼包码: a small panel over the settings where a gift code is typed in (rules: game/codes.js). Same
// shape as the other sheets: { el, render() }, redrawn by the shell (ui.js) after every change of the save.
// It shows either the line to type in, or what the code brought; the line itself stays the same element,
// so that a redraw does not take away what is being typed.
import { h, glyph, shake } from './dom.js';
import { button } from './parts.js';
import { giftParts } from './lifeparts.js';
import { homeIcon, manageIcon } from './lifeicons.js';
import { t } from '../lang/lang.js';

const HOLD_MS = 400;             // a second tap of a hasty finger does not take (or close) anything

/**
 * @param {object} ctx  see createMenus (menus.js); of `on`: redeemCode
 * @returns {{ giftcode: { el, render } }}
 */
export function createCodeSheet({ data, on, plus, closeSheet, toast, sfx, holdTaps = () => {} }) {
  const panel = h('div', { class: 'tk-panel tkc-panel' });
  const el = h('section', { class: 'tk-overlay tkc-code', hidden: true }, panel);
  let got = null;                // what the code brought (codes.js redeem), once one was taken

  // What is typed is only ever read from `value` and handed to the rules; it is never written into the page.
  const input = h('input', {
    class: 'tkc-input tk-on', type: 'text', maxlength: '24', autocapitalize: 'characters', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false',
    enterkeyhint: 'done', 'aria-label': t('礼包码'),
    onkeydown: (event) => { if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); take(); } },
    oncontextmenu: (event) => event.stopPropagation(),       // the phone's own menu, to paste a code (main.js turns it off elsewhere)
  });

  function take() {
    holdTaps(HOLD_MS);
    const res = on.redeemCode(input.value);          // stores the save, which redraws this sheet, before it returns
    if (res.ok) {
      got = res;
      input.value = '';
      input.blur();
      sfx('win');
      draw();
      return;
    }
    shake(input);
    if (res.reason === 'empty') return;
    sfx('error');
    toast(res.reason === 'used' ? t('这个礼包码已经领过了') : t('没有这个礼包码'));
  }

  /** What was got, as [picture, text] lines: first what changes the game, then the things, each kind once. */
  const lines = ({ gifts, level, unlocked, shops }) => [
    level && [homeIcon('hero'), t`头家 ${level.to} 级`, 'is-big'],
    unlocked && [h('span', { class: 'tkc-lock' }, glyph('lock')), t('全部解锁'), 'is-big'],
    shops && [manageIcon(), t`${shops.length} 间店开张`, 'is-big'],
    ...plus.codes.mergeGifts(gifts).map((gift) => giftParts(data, gift)),
  ].filter((line) => line && line.length);

  function draw() {
    const title = h('h2', { class: 'tk-panel__title' }, t('礼包码'));
    el.classList.toggle('is-got', got !== null);
    if (!got) {
      if (input.parentNode === panel) return;          // it stands there already: the line keeps its text and the finger its place in it
      panel.replaceChildren(title, input, h('div', { class: 'tk-panel__row tkc-acts' },
        button(t('返回'), { variant: 'ghost', onclick: () => closeSheet() }),
        button(t('领取'), { variant: 'red', cls: 'tkc-take', onclick: take })));
      return;
    }
    const top = panel.querySelector('.tkc-got')?.scrollTop ?? 0;
    const list = h('ul', { class: 'tkc-got', 'aria-live': 'polite' }, lines(got).map(([icon, text, cls = '']) => h('li', { class: 'tkc-line ' + cls }, icon, h('span', null, text))));
    panel.replaceChildren(title, list, button(t('好'), { variant: 'red', onclick: () => { holdTaps(HOLD_MS); closeSheet(); } }));
    if (top) list.scrollTop = top;
    // a list that goes on below fades out at its foot (ui.css is-goes-on; the shell marks it again when it is scrolled)
    requestAnimationFrame(() => list.classList.toggle('is-goes-on', list.scrollHeight - list.scrollTop - list.clientHeight > 8));
  }

  return {
    giftcode: {
      el,
      render() {
        if (el.hidden) { got = null; input.value = ''; }        // opened afresh, not redrawn
        draw();
      },
    },
  };
}
