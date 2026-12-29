// 设置: one window of lines: the language, the switches, a gift code (rules: game/codes.js), the way to the guide.
import { h, glyph, shake } from './dom.js';
import { page, win, btn } from './neat.js';
import { gotWindow, cheerFor } from './got.js';
import { clay } from './lifeparts.js';
import { TRIAL } from '../flags.js';
import { VERSION } from '../version.js';
import { t, LANGUAGES, language } from '../lang/lang.js';

const HOLD_MS = 400;             // a second tap of a hasty finger does not take (or close) anything

/** @param {object} ctx  see createMenus (menus.js); of `on`: language, replayTutorial, redeemCode */
export function createSettings({ data, icons, on, getSettings, setSetting, keepsProgress, show, closeSheet, toast, sfx, holdTaps = () => {} }) {
  const { el, put } = page('is-over nz-settings');
  let got = null;                // what the code brought (codes.js redeem), once one was taken
  const toggle = (key, icon, label) => {
    const on_ = getSettings()[key] === true;
    return h('button', { class: 'tk-on', type: 'button', role: 'switch', 'aria-checked': String(on_), onclick: () => setSetting(key, !on_) }, h('i', { class: 'nz-icon' }, glyph(icon)), h('b', null, label), h('i', { class: 'nz-knob' }));
  };
  // What is typed is only ever read from `value` and handed to the rules; it is never written into the page. The
  // line stays the same element, so that a redraw does not take away what is being typed.
  const input = h('input', {
    class: 'tk-on', type: 'text', maxlength: '24', autocapitalize: 'characters', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': t('礼包码'), placeholder: t('礼包码'),
    onkeydown: (event) => { if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); take(); } },
    oncontextmenu: (event) => event.stopPropagation(),       // the phone's own menu, to paste a code (main.js turns it off elsewhere)
  });
  function take() {
    holdTaps(HOLD_MS);
    const res = on.redeemCode(input.value);          // stores the save, which redraws this window, before it returns
    if (res.ok) { got = res; input.value = ''; input.blur(); sfx('win'); render(); cheerFor(el); return; }
    shake(input);
    if (res.reason === 'empty') { sfx('error'); input.focus(); return; }
    sfx('error');
    toast(res.reason === 'used' ? t('这个礼包码已经领过了') : t('没有这个礼包码'));
  }
  // what changes the game first, then the things
  const more = ({ level, unlocked, shops }) => [level && [clay('hat'), String(level.to), t('头家等级')], unlocked && [clay('map'), '', t('全部解锁')], shops && [clay('shop'), String(shops.length), t('新店开张')]].filter(Boolean);
  function render() {
    if (el.hidden) { got = null; input.value = ''; }
    const typing = document.activeElement === input;
    put([], null, got ? gotWindow({ data, icons, gifts: got.gifts, more: more(got), close: () => { holdTaps(HOLD_MS); got = null; render(); } }) : win(t('设置'), closeSheet, [
      h('div', { class: 'nt-seg nz-langs', role: 'group', 'aria-label': t('语言') }, Object.entries(LANGUAGES).map(([id, name]) => h('button', { class: 'tk-on' + (id === language() ? ' is-on' : ''), type: 'button', lang: id, 'aria-pressed': String(id === language()), onclick: () => { if (id !== language()) on.language(id); } }, name))),
      h('div', { class: 'nt-card nt-rows' },
        toggle('sfx', 'sound', t('音效')), toggle('music', 'music', t('音乐')), 'vibrate' in navigator && toggle('buzz', 'buzz', t('震动')), toggle('hints', 'bulb', t('单子上写下料顺序')), toggle('effects', 'flame', t('外卖特效')),
        (TRIAL || keepsProgress === false || getSettings().unlockAll) && toggle('unlockAll', 'lock', t('全部解锁（试玩用）')),
        h('div', { class: 'nz-code' }, h('i', { class: 'nz-icon' }, glyph('gift')), input, btn(t('领取'), { go: take }))),
      keepsProgress === false && h('p', { class: 'nz-warn' }, t('这个浏览器存不了进度：关掉页面后星星和金币会清零。想直接看后面的店，可以开「全部解锁」。')),
      h('div', { class: 'nz-links' }, btn(t('怎么玩'), { go: () => show('help') }),
        // only offered when the game can actually run the guided levels again
        on.replayTutorial && btn(t('重看教学'), { go: () => { on.replayTutorial(); toast(t('下次开档会再教一次')); } })),
      h('p', { class: 'nz-version' }, t`版本 ${VERSION}`),
    ], { wide: 320 }));
    if (typing && input.isConnected) input.focus();
  }
  return { settings: { el, render, closed() { got = null; input.blur(); } } };
}
