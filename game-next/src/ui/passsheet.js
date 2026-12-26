// 终身卡 and 月卡 (game/cards.js, game/pass.js): the page with the two cards, the 扫荡 buttons on the card of a
// level and what they bring. They cannot be bought yet: the button says so until payment is connected.
import { h, glyph } from './dom.js';
import { button, sheetBar, infoWindow } from './parts.js';
import { GUIDE_SHOWN } from '../upcoming.js';
import { staminaIcon, gemIcon, sheetIcon, sweepIcon, cashIcon, manageIcon, xpIcon } from './lifeicons.js';
import { coinIcon, skillIcon } from './skillicons.js';
import { giftRow, big } from './lifeparts.js';
import { t } from '../lang/lang.js';

// The two emblems, drawn in gold: a cook's hat with a crown (for good), the moon over a cloud (a month).
const RING = (id) => `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="#FFF3BF"/><stop offset="0.42" stop-color="#EDBE55"/><stop offset="0.75" stop-color="#B0761E"/><stop offset="1" stop-color="#F3CE77"/></linearGradient>`
  + `<radialGradient id="${id}d" cx="0.5" cy="0.35" r="0.75"><stop offset="0" stop-color="var(--tkv-disc)"/><stop offset="1" stop-color="var(--tkv-deep)"/></radialGradient></defs>`
  + `<path d="M48 3L62 11.500L78 14L84.500 29L95 41.500L90 57L88 73L73.500 80L61.500 91L48 87.500L34.500 91L22.500 80L8 73L6 57L1 41.500L11.500 29L18 14L34 11.500Z" fill="url(#${id}g)"/><circle cx="48" cy="46.500" r="35.500" fill="url(#${id}d)" stroke="#5B3A0C" stroke-width="1.400"/><circle cx="48" cy="46.500" r="31.500" fill="none" stroke="url(#${id}g)" stroke-width="1.300" stroke-dasharray="1.500 3.200" stroke-linecap="round"/>`;
const EMBLEMS = {
  life: RING('tkvl') + '<g fill="url(#tkvlg)"><path d="M34 50C24 48.500 23 35.500 33.500 33.500C35 24 45 22 48 28C51 22 61 24 62.500 33.500C73 35.500 72 48.500 62 50L60.500 57.500H35.500Z"/><path d="M33 60.500L35.500 70.500H60.500L63 60.500L55.500 64.500L48 58.500L40.500 64.500Z"/></g>'
    + '<path d="M41.500 49V41.500M48 50V39.500M54.500 49V41.500" stroke="#5B3A0C" stroke-width="1.800" stroke-linecap="round" fill="none"/><g fill="#C8281E"><circle cx="48" cy="67" r="1.900"/><circle cx="41" cy="67.400" r="1.300"/><circle cx="55" cy="67.400" r="1.300"/></g>',
  month: RING('tkvm') + '<path d="M55.500 23.500A22.500 22.500 0 1 0 68.500 53.500A19 19 0 0 1 55.500 23.500Z" fill="url(#tkvmg)"/>'
    + '<path d="M36 70H70.500A6.800 6.800 0 0 0 71 56.500A8.600 8.600 0 0 0 55.500 53.500A7 7 0 0 0 44.500 58.500A5.900 5.900 0 0 0 36 70Z" fill="#8E1512" stroke="url(#tkvmg)" stroke-width="2.200" stroke-linejoin="round"/><path d="M53 63.500A4.300 4.300 0 1 1 60.500 61.500" fill="none" stroke="url(#tkvmg)" stroke-width="2" stroke-linecap="round"/>'
    + '<path d="M63 28L64.800 32.700L69.500 34.500L64.800 36.300L63 41L61.200 36.300L56.500 34.500L61.200 32.700Z" fill="#FFF3BF"/>',
};
const emblem = (id) => { const box = h('span', { class: 'tkv-emblem', 'aria-hidden': 'true' }); box.innerHTML = `<svg viewBox="0 0 96 94">${EMBLEMS[id]}</svg>`; return box; };

/** @param {object} ctx  see createMenus (menus.js) */
export function createPass({ data, plus, on, getSave, closeSheet, show, toast, sfx }) {
  const rules = plus.pass, { STAMINA } = plus.daily, { SWAP } = plus.gems;
  const sheet = () => (GUIDE_SHOWN ? [[sheetIcon(), t('每关小抄'), '+1']] : []);
  // what only this card can do: [icon, words]
  const OWN = {
    life: () => [[sweepIcon(), t('一键扫荡')], [cashIcon(), t('一键收钱')], [manageIcon(), t('一键派工')], ...sheet()],
    month: ({ snacks, swaps, skills }) => [[skillIcon('boost'), t('每关带技能'), `+${skills}`], [staminaIcon(), t('每天买体力'), `+${snacks}`], [coinIcon(), t('每天换金币'), `+${swaps}`], ...sheet()],
  };
  const about = () => h('ul', { class: 'tk-about' }, [
    [t('一键扫荡'), t`拿过三颗星的关卡，不用再煮，直接拿奖励。每次一样用 ${STAMINA.level} 点体力。`],
    [t('一键收钱'), t('全部店的钱箱，一下收完。')],
    [t('一键派工'), t('今天的差事，一下派完。')],
    [t('月卡'), t`每一关可以带 ${plus.powers.BRING + plus.cards.CARDS.month.skills} 个技能。体力每天可以买 ${STAMINA.snack.perDay + plus.cards.CARDS.month.snacks} 份，金币可以用钻石换 ${SWAP.more + plus.cards.CARDS.month.swaps} 次。`],
    ...(GUIDE_SHOWN ? [[t('每关小抄'), t('客人点到这道菜，要下的料就变蓝，还有 1、2、3 的先后。人人有 1 道菜，每张卡多 1 道。')]] : []),
    [t('每天得'), t('每天进来，礼物就寄到邮箱。头家等级越高，金币越多。')],
  ].map(([name, text]) => h('li', null, h('b', null, name), h('span', null, text))));

  const NAMES = { life: t('终身卡'), month: t('月卡') };
  const gifts = ({ gems, coins, stamina }) => h('span', { class: 'tkv-gifts' }, [[gemIcon(), String(gems)], [coinIcon(), big(coins)], [staminaIcon(), String(stamina)]]
    .map(([icon, much]) => h('span', { class: 'tkv-gift' }, icon, h('b', null, much))));
  const card = (one) => h('article', { class: `tkv-card tkv-card--${one.id}` + (one.on ? ' is-on' : ''), 'aria-label': NAMES[one.id] },
    h('header', { class: 'tkv-head' }, emblem(one.id),
      h('span', { class: 'tkv-name' }, h('b', null, NAMES[one.id]), h('small', null, one.days ? (one.on ? t`还有 ${one.left} 天` : t`${one.days} 天`) : t('永久'))),
      one.on ? h('i', { class: 'tkv-on' }, glyph('check'), t('已开通')) : h('button', { class: 'tkv-buy', type: 'button', disabled: true }, t('敬请期待'))),
    h('dl', { class: 'tkv-rows' },
      h('div', null, h('dt', null, t('马上得')), h('dd', null, gifts(one.now))),
      h('div', null, h('dt', null, t('每天得')), h('dd', null, gifts(one.daily)))),
    h('ul', { class: 'tkv-own' }, OWN[one.id](one).map(([icon, words, plusText]) => h('li', null, icon, h('span', null, words, plusText && h('b', null, plusText))))));

  const el = h('section', { class: 'tk-sheet tkv', hidden: true });
  function render() {
    el.replaceChildren(
      sheetBar(t('会员卡'), closeSheet, null, about),
      h('div', { class: 'tkv-page' }, plus.cards.cardsState(getSave(), on.now()).map(card)));
  }

  /* ------------------------------------------------- on the card of a level */
  // 「扫 1 次」 and 「扫 10 次」, or as often as the stamina lasts. null: not for this level.
  function sweepRow(level, host) {
    const save = getSave();
    if (!rules.offered(save, data)) return null;
    const { has, ready, times } = rules.sweepState(save, data, on.now(), level);
    if (!ready) return null;
    const many = has && times > 1 ? times : rules.SWEEP.many;
    const one = (count) => {
      const label = t`扫 ${count} 次`;
      return h('button', { class: 'tk-btn tk-btn--paper tkv-sweep tk-on' + (has && count > times ? ' is-short' : ''), type: 'button', 'aria-label': has ? label : label + t('，') + t('终身卡'), onclick: () => go(level, count, host) },
        h('b', null, !has && glyph('lock'), label), h('span', null, staminaIcon(), String(STAMINA.level * count)));
    };
    return h('div', { class: 'tkv-sweeps' }, one(1), one(many));
  }
  // how often there is stamina for it changes with every sweep
  const refresh = (level, host) => host().querySelector('.tkv-sweeps')?.replaceWith(sweepRow(level, host));
  function go(level, count, host) {
    const save = getSave(), { has, times } = rules.sweepState(save, data, on.now(), level);
    if (!has) { sfx('tap'); show('pass'); return; }
    if (count > times) { sfx('error'); show('stamina', { need: true }); return; }
    const res = on.sweep(level.id, count);
    if (!res.ok) { sfx('error'); return; }
    sfx('win');
    refresh(level, host);
    const left = rules.sweepState(getSave(), data, on.now(), level).times, again = Math.min(count, left);
    infoWindow(host(), t`扫了 ${res.times} 次`, h('div', { class: 'tkv-got' },
      h('p', { class: 'tkv-got__sum' }, h('span', null, coinIcon(), h('b', null, `+${big(res.coins)}`)), h('span', null, xpIcon(), h('b', null, `+${res.xp}`))),
      res.gifts.length > 0 && giftRow(data, res.gifts),
      again > 0 && button(t`再扫 ${again} 次`, { variant: 'yellow', onclick: () => go(level, again, host) })));
  }

  return { pass: { el, render }, sweepRow };
}
