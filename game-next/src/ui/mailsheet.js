// 邮箱: the letters that wait (game/mail.js), in a window over the page.
import { LOOK_SHOWN } from '../upcoming.js';
import { h } from './dom.js';
import { page, win, btn, pic } from './neat.js';
import { passIcon, monthIcon, staffIcon } from './lifeicons.js';
import { big, clay } from './lifeparts.js';
import { gotWindow, cheerFor } from './got.js';
import { t } from '../lang/lang.js';

/** @param {object} ctx  see createMenus (menus.js) */
export function createMail({ data, icons, plus, on, getSave, closeSheet, show, sfx }) {
  const { el, put } = page('is-over nm-mail');
  // the 厨神 who send something write themselves
  const { LEGENDS, LEGEND_FROM, calledOf: CALLED } = plus.staff, legend = (key) => { const face = LEGENDS.findIndex((one) => one.key === key); return [() => staffIcon({ grade: LEGEND_FROM, face }), CALLED({ grade: LEGEND_FROM, face })]; };
  const KINDS = { rank: [() => clay('fest'), t('排名奖励')], fest: [() => clay('fest'), t('活动没领的奖励')], over: [() => clay('drum'), t('溢出的体力')], life: [passIcon, t('终身卡')], month: [monthIcon, t('月卡')], stamina: legend('stamina'), nest: legend('nest'), tapau: legend('ticket') };
  const about = () => h('p', null, t`体力满了以后继续回的，第二天寄到这里，一天最多 ${plus.mail.MAIL.perDay} 点。`);
  let got = null;
  function take() {
    const res = on.takeMail();
    if (!res.ok) { sfx('error'); return; }
    sfx('star');
    got = [res.gems && { kind: 'gems', count: res.gems }, res.coins && { kind: 'coins', amount: res.coins }, (res.stamina || res.full) && { kind: 'stamina', count: res.stamina }, res.nest && { kind: 'stock', id: 'nest', count: res.nest }, ...(res.gifts ?? [])].filter(Boolean);
    render();
    cheerFor(el);
  }
  function letterRow({ id, day, stamina, gems, coins, nest, place, fest, gifts = [] }) {
    const [, m, d] = day.split('-').map(Number), [icon, name] = KINDS[id] ?? KINDS.over;
    const inside = gifts.length ? [['gift', `×${gifts.length + (coins > 0) + (stamina > 0)}`]] : [gems && ['gem', String(gems)], coins && ['coin', big(coins)], stamina && ['drum', String(stamina)], nest && ['e_nest', String(nest)]].filter(Boolean);
    return h('li', null, h('i', { class: 'nt-pic' }, icon()), h('div', { class: 'nt-text' }, h('b', null, place ? t`${plus.fests.FESTS[fest].name}第 ${place} 名` : name), !LOOK_SHOWN && h('span', null, t`${m} 月 ${d} 日`)), h('span', { class: 'nm-in' }, inside.map(([picture, much]) => h('b', null, pic(picture, null), much))));
  }
  function render() {
    if (el.hidden) got = null;
    const { letters, over } = plus.mail.mailState(getSave(), data, on.now());
    put([], null, got ? gotWindow({ data, icons, gifts: got, close: () => { const { fest, login } = getSave(), choose = got.some(({ kind }) => ['pick', 'lot', 'cards'].includes(kind)) && (fest.picks.S + fest.picks.A + fest.lot + (login.cards ?? 0) > 0); got = null; closeSheet(); if (choose) show('fest'); } }) : win(t('邮箱'), closeSheet, [
      letters.length ? h('ul', { class: 'nt-card nt-rows' }, letters.map(letterRow)) : h('p', { class: 'nt-none' }, h('i', { class: 'nm-none' }, clay('mail')), t('没有信')),
      over > 0 && h('p', { class: 'nm-over' }, pic('drum'), t`明天寄来 +${over}`),
    ], { wide: 330, about, foot: letters.length > 0 && btn(t('全部领取'), { kind: 'red', cls: 'is-big', go: take }) }));
  }
  return { mail: { el, render } };
}
