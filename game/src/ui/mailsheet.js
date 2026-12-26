// 邮箱: the letters that wait (game/mail.js). A panel over the page, like 体力 and 钻石.
import { h } from './dom.js';
import { button, infoButton } from './parts.js';
import { staminaIcon, mailIcon, gemIcon, passIcon, monthIcon, staffIcon, stockIcon } from './lifeicons.js';
import { coinIcon } from './skillicons.js';
import { big } from './lifeparts.js';
import { t } from '../lang/lang.js';

/** @param {object} ctx  see createMenus (menus.js) */
export function createMail({ data, plus, on, getSave, closeSheet, toast, sfx }) {
  const panel = h('div', { class: 'tk-panel tkd-panel' }), el = h('section', { class: 'tk-overlay tkd-mail', hidden: true }, panel);
  // the 厨神 who send something write themselves
  const { LEGENDS, LEGEND_FROM } = plus.staff, legend = (key) => { const face = LEGENDS.findIndex((one) => one.key === key); return [() => staffIcon({ grade: LEGEND_FROM, face }), LEGENDS[face].title]; };
  const KINDS = { over: [staminaIcon, t('溢出的体力')], life: [passIcon, t('终身卡')], month: [monthIcon, t('月卡')], stamina: legend('stamina'), nest: legend('nest') };
  const about = () => h('p', null, t`体力满了以后继续回的，第二天寄到这里，一天最多 ${plus.mail.MAIL.perDay} 点。`);
  function take() {
    const res = on.takeMail();
    if (!res.ok) { sfx('error'); return; }
    sfx('star');
    toast([res.stamina && t`体力 +${res.stamina}`, res.coins && t`金币 +${big(res.coins)}`, res.gems && t`钻石 +${res.gems}`, res.nest && t`燕窝 ×${res.nest}`].filter(Boolean).join('  '));
  }
  function letterRow({ id, day, stamina, gems, coins, nest }) {
    const [, m, d] = day.split('-').map(Number), [icon, name] = KINDS[id] ?? KINDS.over;
    const inside = [gems && [gemIcon(), String(gems)], coins && [coinIcon(), big(coins)], stamina && [staminaIcon(), String(stamina)], nest && [stockIcon('nest'), String(nest)]].filter(Boolean);
    return h('li', { class: 'tkd-way tkd-letter' }, h('span', { class: 'tkd-way__icon' }, icon()), h('span', { class: 'tkd-way__text' }, h('b', null, name), h('small', null, t`${m} 月 ${d} 日`)),
      h('span', { class: 'tkd-letter__in' }, inside.map(([picture, much]) => h('span', null, picture, h('b', null, much)))));
  }
  function render() {
    const { letters, over } = plus.mail.mailState(getSave(), data, on.now());
    panel.replaceChildren(
      h('h2', { class: 'tk-panel__title tkd-mail__title' }, t('邮箱'), infoButton(el, t('邮箱'), about)),
      letters.length ? h('ul', { class: 'tkd-ways' }, letters.map(letterRow))
        : h('p', { class: 'tkd-mail__none' }, mailIcon(), t('没有信')),
      over > 0 && h('p', { class: 'tkd-mail__over' }, staminaIcon(), t`明天寄来 +${over}`),
      letters.length ? button(t('全部领取'), { variant: 'red', onclick: take }) : button(t('好了'), { variant: 'ghost', onclick: () => closeSheet() }));
    panel.replaceChildren(...[...panel.childNodes].filter((node) => node.nodeType !== 3 || node.textContent !== 'false'));
  }
  el.addEventListener('click', (event) => { if (event.target === el) closeSheet(); });
  return { mail: { el, render } };
}
