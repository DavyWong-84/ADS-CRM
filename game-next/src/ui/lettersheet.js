// 邮箱 as a page of its own: a letter for each thing that waits (game/mail.js), who it is from, the day, and what is in it. All of them are taken at once.
import { h } from './dom.js';
import { page, top, main } from './neat.js';
import { clay, big } from './lifeparts.js';
import { passIcon, monthIcon, staffIcon } from './lifeicons.js';
import { giftTile } from './got.js';
import { row, thing, takings } from './moreparts.js';
import { t } from '../lang/lang.js';

/** @param {object} ctx  see createMenus (menus.js) */
export function createLetters({ data, icons, plus, on, getSave, closeSheet, show, sfx }) {
  const { el, put } = page('mo mo-mail'), got = takings({ data, icons, el }), { LEGENDS, LEGEND_FROM, calledOf: CALLED } = plus.staff;
  // the 厨神 who send something write themselves
  const legend = (key) => { const face = LEGENDS.findIndex((one) => one.key === key); return [() => staffIcon({ grade: LEGEND_FROM, face }), CALLED({ grade: LEGEND_FROM, face })]; };
  const KINDS = { rank: [() => clay('fest'), t('排名奖励')], fest: [() => clay('fest'), t('活动没领的奖励')], over: [() => clay('mail'), t('溢出的体力')], life: [passIcon, t('终身卡')], month: [monthIcon, t('月卡')], stamina: legend('stamina'), nest: legend('nest'), tapau: legend('ticket') };
  let choose = false;          // among the gifts was one to choose from: that is done on the page 活动
  const about = () => h('p', null, t`体力满了以后继续回的，第二天寄到这里，一天最多 ${plus.mail.MAIL.perDay} 点。`);
  const redraw = () => { if (!got.window(redraw) && choose) { choose = false; closeSheet(); show('fest'); return; } draw(); };
  function take() {
    const res = on.takeMail();
    if (!res.ok) { sfx('error'); return; }
    sfx('star');
    const gifts = [res.gems && { kind: 'gems', count: res.gems }, res.coins && { kind: 'coins', amount: res.coins }, (res.stamina || res.full) && { kind: 'stamina', count: res.stamina }, res.nest && { kind: 'stock', id: 'nest', count: res.nest }, ...(res.gifts ?? [])].filter(Boolean), { fest, login } = getSave();
    choose = gifts.some(({ kind }) => ['pick', 'lot', 'cards'].includes(kind)) && fest.picks.S + fest.picks.A + fest.lot + (login.cards ?? 0) > 0;
    got.show(gifts, redraw);
  }
  function letter({ id, day, stamina, gems, coins, nest, place, fest, gifts = [] }) {
    const [, m, d] = day.split('-').map(Number), [icon, name] = KINDS[id] ?? KINDS.over;
    const inside = [...gifts.map((gift) => giftTile(data, icons, gift)), gems && [clay('gem'), String(gems), t('钻石')], coins && [clay('coin'), big(coins), t('金币')], stamina && [clay('drum'), String(stamina), t('体力')], nest && [clay('e_nest'), String(nest), t('燕窝')]].filter(Boolean);
    return row('mo-letter', h('i', { class: 'mo-letter__pic' }, icon()), h('div', null, h('b', null, place ? t`${plus.fests.FESTS[fest].name}第 ${place} 名` : name), m && h('span', null, t`${m} 月 ${d} 日`)), h('div', { class: 'mo-things' }, inside.slice(0, 3).map((one) => thing(one))));
  }
  function draw() {
    const { letters, over } = plus.mail.mailState(getSave(), data, on.now());
    put([top(t('邮箱'), { back: closeSheet, about }), letters.length ? h('ul', { class: 'mo-list nt-body' }, letters.map(letter)) : h('div', { class: 'mo-none nt-body' }, clay('mail'), h('b', null, t('没有信'))),
      over > 0 && h('p', { class: 'mo-coming' }, clay('drum'), h('b', null, `+${over}`), t('明天寄来')), h('div', { class: 'nt-foot' + (letters.length ? '' : ' is-bare') }, letters.length > 0 && main(t('全部领取'), take))], null, got.window(redraw));
    icons.release?.();
  }
  return { mail: { el, render() { if (el.hidden) got.clear(); draw(); }, closed() { got.clear(); } } };
}
