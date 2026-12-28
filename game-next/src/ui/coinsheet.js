// 日常: the places where something can be earned every day, a poster for each; so far there is one, 金币挑战 (game/coinrun.js), with the page
// behind it: who waits there, which stage it is, what it is made for and what it pays. The run itself is that of 外卖 (guard.js).
import { h, glyph } from './dom.js';
import { page, top, btn, main, heading } from './neat.js';
import { clay, big } from './lifeparts.js';
import { bossPic } from './bosspic.js';
import { key, rays, thing, takings } from './moreparts.js';
import { t } from '../lang/lang.js';

/** @param {object} ctx  see createMenus (menus.js) */
export function createDailies({ data, icons, plus, on, getSave, closeSheet, show, toast, sfx }) {
  const { coinrun: rules } = plus, state = () => rules.coinState(getSave(), on.now()), number = (n) => n.toLocaleString('en-US');
  const money = (n, how) => thing([clay('coin'), big(n), t('金币')], how), whenOpen = () => t`外卖打赢第 ${rules.COINRUN.after} 关就开`;

  /* ------------------------------------------------------------- 日常 */
  const list = page('mo mo-dailies');
  const empty = () => h('div', { class: 'mo-poster is-empty' }, glyph('lock'));
  const dailies = { el: list.el, render() {
    const { open, left, first } = state();
    list.put([top(t('日常'), { back: closeSheet, about: () => h('p', null, t('每天都能来的挑战，半夜换新。以后会有更多。')) }),
      h('div', { class: 'mo-posters nt-body' }, h('div', { class: 'mo-poster is-coin' }, rays(), bossPic('dato', 'joy'), h('div', null, h('h3', null, rules.COINRUN.name), money(first), h('span', null, open ? t`剩 ${left} 次` : whenOpen())),
        key(open && !left ? t('明天再来') : t('挑战'), { kind: 'red', off: !(open && left) && 'soft', dot: open && left > 0, go: () => { if (!open) { sfx('error'); toast(whenOpen()); return; } show('coinrun'); } })), empty(), empty())]);
  } };

  /* --------------------------------------------------------- 金币挑战 */
  const run = page('mo mo-coinrun'), got = takings({ data, icons, el: run.el });
  const STEPS = 5;
  function draw() {
    const save = getSave(), { stage, won, all, left, first, coins, sweep, might } = state(), mine = plus.might.mightOf(save, data).fight, from = Math.max(1, Math.min(stage - 2, 100 - STEPS + 1));
    const go = () => { if (left) show('delivery', { coin: stage }); else { sfx('error'); toast(t('今天的次数用完了，明天再来')); } };
    const sweeping = () => { const res = on.coinSweep(); if (!res.ok) { sfx('error'); toast(t('今天的次数用完了，明天再来')); return; } sfx('coin'); got.show(res.gifts, draw); };
    run.put([top(rules.COINRUN.name, { back: closeSheet, about: () => [h('p', null, t`打法跟外卖一样，不用外卖券，只送金币。打赢才算一次，每天 ${rules.COINRUN.day} 次，输了不算。`), h('p', null, t('第一次打赢一关，金币是三倍。打赢过的关可以直接扫荡。'))] }),
      h('div', { class: 'mo-arena' }, h('img', { src: 'assets/title/bg-restaurant.webp', alt: '', draggable: 'false' }), bossPic('dato', 'ok'), h('b', { class: 'mo-arena__name' }, t('土豪老板')),
        h('nav', null, Array.from({ length: STEPS }, (_, i) => from + i).map((n) => h('span', { class: n <= won ? 'is-done' : n === stage ? 'is-on' : '', 'aria-label': t`第 ${n} 关` }, String(n))))),
      h('p', { class: 'mo-asked' }, h('b', null, t('外卖战力')), clay('might'), h('em', { class: mine >= might ? 'is-good' : '' }, number(mine)), h('b', null, t('建议')), h('span', null, number(might))),
      heading(t('奖励')), h('div', { class: 'mo-prize' }, !all && money(first, { first: t('首通') }), money(coins)), h('p', { class: 'mo-times' }, t`剩 ${left} 次`),
      h('div', { class: 'nt-foot mo-two' }, won > 0 && btn([h('b', null, t`扫第 ${won} 关`), h('span', { class: 'mo-pays' }, clay('coin'), `+${big(sweep)}`)], { kind: 'gold', cls: 'is-big mo-sweep', off: !left && 'soft', name: t`扫第 ${won} 关` + ` ${big(sweep)}`, go: sweeping }), main(t`打第 ${stage} 关`, go, { off: !left, cost: h('span', { class: 'mo-pays' }, clay('coin'), `+${big(all ? coins : first)}`) }))], null, got.window(draw));
  }
  const coinrun = { el: run.el, render() { if (run.el.hidden) got.clear(); draw(); }, closed() { got.clear(); } };
  return { dailies, coinrun };
}
