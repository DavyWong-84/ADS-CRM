// 终身卡 and 月卡 (game/cards.js, game/pass.js): the page with the two cards, the 扫荡 buttons on the card of a
// level and what they bring. They cannot be bought yet: the button says so until payment is connected.
import { h, glyph } from './dom.js';
import { page, top, btn, main, cost, heading, pic, ticked } from './neat.js';
import { GUIDE_SHOWN, LOOK_SHOWN } from '../upcoming.js';
import { sheetIcon, sweepIcon, manageIcon } from './lifeicons.js';
import { skillIcon, moreIcon } from './skillicons.js';
import { big, brief, clay, clockText, everySecond } from './lifeparts.js';
import { gotWindow, cheerFor, onceSeen } from './got.js';
import { thing } from './moreparts.js';
import { t } from '../lang/lang.js';

// The two emblems, drawn in gold: a cook's hat with a crown (for good), the moon over a cloud (a month).
const RING = (id) => `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="#FFF3BF"/><stop offset="0.42" stop-color="#EDBE55"/><stop offset="0.75" stop-color="#B0761E"/><stop offset="1" stop-color="#F3CE77"/></linearGradient>`
  + `<radialGradient id="${id}d" cx="0.5" cy="0.35" r="0.75"><stop offset="0" stop-color="var(--nv-disc)"/><stop offset="1" stop-color="var(--nv-deep)"/></radialGradient></defs>`
  + `<path d="M48 3L62 11.500L78 14L84.500 29L95 41.500L90 57L88 73L73.500 80L61.500 91L48 87.500L34.500 91L22.500 80L8 73L6 57L1 41.500L11.500 29L18 14L34 11.500Z" fill="url(#${id}g)"/><circle cx="48" cy="46.500" r="35.500" fill="url(#${id}d)" stroke="#5B3A0C" stroke-width="1.400"/><circle cx="48" cy="46.500" r="31.500" fill="none" stroke="url(#${id}g)" stroke-width="1.300" stroke-dasharray="1.500 3.200" stroke-linecap="round"/>`;
const EMBLEMS = {
  life: RING('tkvl') + '<g fill="url(#tkvlg)"><path d="M34 50C24 48.500 23 35.500 33.500 33.500C35 24 45 22 48 28C51 22 61 24 62.500 33.500C73 35.500 72 48.500 62 50L60.500 57.500H35.500Z"/><path d="M33 60.500L35.500 70.500H60.500L63 60.500L55.500 64.500L48 58.500L40.500 64.500Z"/></g>'
    + '<path d="M41.500 49V41.500M48 50V39.500M54.500 49V41.500" stroke="#5B3A0C" stroke-width="1.800" stroke-linecap="round" fill="none"/><g fill="#C8281E"><circle cx="48" cy="67" r="1.900"/><circle cx="41" cy="67.400" r="1.300"/><circle cx="55" cy="67.400" r="1.300"/></g>',
  month: RING('tkvm') + '<path d="M55.500 23.500A22.500 22.500 0 1 0 68.500 53.500A19 19 0 0 1 55.500 23.500Z" fill="url(#tkvmg)"/>'
    + '<path d="M36 70H70.500A6.800 6.800 0 0 0 71 56.500A8.600 8.600 0 0 0 55.500 53.500A7 7 0 0 0 44.500 58.500A5.900 5.900 0 0 0 36 70Z" fill="#8E1512" stroke="url(#tkvmg)" stroke-width="2.200" stroke-linejoin="round"/><path d="M53 63.500A4.300 4.300 0 1 1 60.500 61.500" fill="none" stroke="url(#tkvmg)" stroke-width="2" stroke-linecap="round"/>'
    + '<path d="M63 28L64.800 32.700L69.500 34.500L64.800 36.300L63 41L61.200 36.300L56.500 34.500L61.200 32.700Z" fill="#FFF3BF"/>',
};
const emblem = (id) => { if (LOOK_SHOWN) return h('span', { class: 'nv-emblem' }, moreIcon(id)); const box = h('span', { class: 'nv-emblem', 'aria-hidden': 'true' }); box.innerHTML = `<svg viewBox="0 0 96 94">${EMBLEMS[id]}</svg>`; return box; };

/** @param {object} ctx  see createMenus (menus.js) */
export function createPass({ data, icons, plus, on, getSave, closeSheet, show, toast, sfx, adKey }) {
  const { RAGE, rageOf } = plus.guardData, share = (part) => `${Math.round(part * 100)}%`;
  const rules = plus.pass, { STAMINA } = plus.daily, { SWAP } = plus.gems;
  const ticket = () => h('img', { src: 'assets/guard/ticket.webp', alt: '', draggable: 'false' });
  const sheet = () => [...(GUIDE_SHOWN ? [[sheetIcon(), t('每关小抄'), '+1']] : []), [clay('delivery'), t('外卖加速'), '×2']];
  // what only this card can do: [icon, words, how much more]
  const OWN = {
    life: () => [[sweepIcon(), t('一键扫荡')], [clay('cash'), t('一键收钱')], [manageIcon(), t('一键派工')], ...sheet()],
    month: ({ snacks, swaps, skills }) => [[skillIcon('boost'), t('带技能'), `+${skills}`], [clay('drum'), t('买体力'), `+${snacks}`], [clay('coin'), t('换金币'), `+${swaps}`], [ticket(), t('买外卖券'), `+${plus.delivery.DELIVERY.buy.month}`], ...sheet()],
  };
  const about = () => h('ul', null, [
    [t('一键扫荡'), t`拿过三颗星的关卡，不用再煮，直接拿奖励。每次一样用 ${STAMINA.level} 点体力。`],
    [t('一键收钱'), t('全部店的钱箱，一下收完。')],
    [t('一键派工'), t('今天的差事，一下派完。')],
    [t('月卡'), t`每一关可以带 ${plus.powers.BRING + plus.cards.CARDS.month.skills} 个技能。体力每天可以买 ${STAMINA.snack.perDay + plus.cards.CARDS.month.snacks} 份，金币可以用钻石换 ${SWAP.more + plus.cards.CARDS.month.swaps} 次。外卖券每天多送 ${plus.delivery.DELIVERY.tickets.month} 张，还可以多买 ${plus.delivery.DELIVERY.buy.month} 张。`],
    ...(GUIDE_SHOWN ? [[t('每关小抄'), t('客人点到这道菜，要下的料就变蓝，还有 1、2、3 的先后。人人有 1 道菜，每张卡多 1 道。')]] : []),
    [t('外卖加速'), t`人人都有 ×1.5。有一张卡开 ×2，两张都有开 ×3。同一关每输一场，攻击 +${share(RAGE.by)}：最高 ${share(rageOf(99, 0))}，一张卡 ${share(rageOf(99, 1))}，两张卡 ${share(rageOf(99, 2))}。`],
    [t('每天得'), t('每天进来，礼物就寄到邮箱。头家等级越高，金币越多。')],
  ].map(([name, text]) => h('li', null, h('b', null, name), h('span', null, text))));

  const NAMES = { life: t('终身卡'), month: t('月卡') };
  const gifts = (name, { gems, coins, stamina }) => h('div', { class: 'nv-gifts' }, h('span', null, name), [['gem', String(gems)], ['coin', big(coins)], ['drum', String(stamina)]].map(([icon, much]) => h('b', null, pic(icon, null), much)));
  const boxes = (name, { gems, coins, stamina }) => h('div', null, heading(name), h('div', { class: 'mo-things' }, [['gem', gems], ['coin', coins], ['drum', stamina]].map(([icon, much]) => thing([clay(icon), brief(much)]))));
  const card = (one) => h('article', { class: `nt-card nv-card is-${one.id}`, 'aria-label': NAMES[one.id] },
    h('header', null, emblem(one.id), h('h2', null, NAMES[one.id], h('small', null, one.days ? (one.on ? t`还有 ${one.left} 天` : t`${one.days} 天`) : t('永久'))),
      one.on ? h('b', { class: 'nv-on' }, ticked(), t('已开通')) : h('b', { class: 'nv-soon' }, LOOK_SHOWN && glyph('lock'), t('敬请期待'))),
    LOOK_SHOWN ? h('div', { class: 'nv-boxes' }, boxes(t('马上得'), one.now), boxes(t('每天得'), one.daily)) : [gifts(t('马上得'), one.now), gifts(t('每天得'), one.daily)],
    h('ul', null, OWN[one.id](one).map(([icon, words, more]) => h('li', null, h('i', null, icon, more && h('em', null, more)), words))));

  const { el, put } = page('nv-pass');
  // VIP 8 小时卡: the ones he has, or how long the one that runs still lasts
  function trialRow() {
    const save = getSave(), left = plus.cards.trialLeft(save, on.now()), { trials } = save.pass, { hours } = plus.cards.TRIAL_CARD, count = h('b', { class: 'ne-count' });
    if (!left && !trials) return null;
    if (left) { const tick = () => { const now = plus.cards.trialLeft(getSave(), on.now()); if (now) count.textContent = clockText(now); else render(); }; tick(); everySecond(count, tick); }
    const use = () => { const res = on.startTrial(); if (!res.ok) { sfx('error'); return; } sfx('win'); render(); };
    return h('div', { class: 'nt-card nv-trial' }, h('i', { class: 'nt-pic' }, clay('pass')), h('div', { class: 'nt-text' }, h('b', null, t`VIP ${hours} 小时卡`), h('span', null, left ? t('两张卡的功能都能用') : t`有 ${trials} 张`)), left ? count : btn(t('使用'), { kind: 'red', go: use }));
  }
  const render = () => put([top(t('会员卡'), { back: closeSheet, about }), h('div', { class: 'nt-body' }, trialRow(), plus.cards.cardsState(getSave(), on.now()).map(card))]);

  /* ------------------------------------------------- on the card of a level */
  // 「扫 1 次」 and 「扫 10 次」, or as often as the stamina lasts. null: not for this level. `host()`: the page (.nt) it stands on.
  function sweepRow(level, host, redraw = null) {
    const save = getSave();
    if (!rules.offered(save, data) && !save.sweeps) return null;
    const { has, ready, left, times, cards } = rules.sweepState(save, data, on.now(), level);
    if (!ready) return null;
    if (!left) return level.boss ? null : h('div', { class: 'nv-sweeps' }, adKey('sweep', { what: level.id, give: `+${plus.ads.ADS.sweeps}`, wide: true, then: () => refresh(level, host, redraw) }) ?? h('span', { class: 'nv-spent' }, t('今天扫完了，明天再来')));
    const many = has && times > 1 ? times : Math.max(1, Math.min(left, rules.SWEEP.many));
    const one = (count) => btn([!has && h('span', { class: 'nv-lock' }, glyph('lock')), t`扫 ${count} 次`, pic('drum', null), h('small', null, String(STAMINA.level * count))], { off: has && count > times && 'soft', name: has ? null : t`扫 ${count} 次` + t('，') + t('终身卡'), go: () => go(level, count, host, false, redraw) });
    const withCard = () => btn([t`扫 ${1} 次`, pic(sweepIcon(), null), h('small', null, `×${cards}`)], { name: t('用一张扫荡卡'), go: () => go(level, 1, host, true, redraw) });
    return h('div', { class: 'nv-sweeps' }, cards > 0 ? withCard() : one(1), many > 1 && one(many));
  }
  // how often there is stamina for it changes with every sweep
  const refresh = (level, host, redraw) => { if (redraw) redraw(); else host().querySelector('.nv-sweeps')?.replaceWith(sweepRow(level, host) ?? ''); };
  function go(level, count, host, card = false, redraw = null) {
    const { has, times } = rules.sweepState(getSave(), data, on.now(), level);
    if (!has && !card) { sfx('tap'); show('pass'); return; }
    if (!card && count > times) { sfx('error'); show('stamina', { need: true }); return; }
    const res = on.sweep(level.id, count, card);
    if (!res.ok) { sfx('error'); return; }
    sfx('win');
    refresh(level, host, redraw);
    const place = host(), after = rules.sweepState(getSave(), data, on.now(), level), again = card ? Math.min(1, after.cards) : Math.min(count, after.times), close = onceSeen(() => box.remove());
    place.querySelector(':scope > .nt-dim.is-sweep')?.remove();
    const box = gotWindow({ data, icons, title: t`扫了 ${res.times} 次`, close, more: [[clay('coin'), `+${big(res.coins)}`, t('金币')], [clay('hat'), `+${res.xp}`, t('经验')]], gifts: res.gifts,
      foot: [btn(t('收下'), { kind: again ? '' : 'red', cls: 'is-big', go: close }), again > 0 && btn(t`再扫 ${again} 次`, { kind: 'red', cls: 'is-big', go: onceSeen(() => go(level, again, host, card, redraw)) })] });
    box.classList.add('is-sweep', 'nt-explain');
    place.append(box);
    cheerFor(place);
  }
  // the big guests in one window: a key per guest, and for the 终身卡 all of them at once. A 扫荡卡 is good for one.
  function sweepKey(level, host, redraw) {
    const { has, ready, left, times, cards } = rules.sweepState(getSave(), data, on.now(), level);
    if (!ready || !left || (!has && !cards)) return null;
    const count = has ? left : 1;
    return btn([t`扫 ${count} 次`, !has && pic(sweepIcon(), null)], { cls: 'nv-quick', name: has ? null : t('用一张扫荡卡'), off: has && !times && 'soft', go: () => go(level, has && times ? Math.min(left, times) : count, host, !has, redraw) });
  }
  function sweepAll(levels, host, redraw) {
    const life = rules.owned(getSave(), on.now()), open = levels.map((level) => ({ level, ...rules.sweepState(getSave(), data, on.now(), level) })).filter(({ ready, left }) => ready && left > 0), count = open.reduce((sum, { left }) => sum + left, 0);
    if (!open.length || !rules.offered(getSave(), data)) return null;
    const words = h('span', { class: 'nv-all' }, !life && glyph('lock'), t`全部扫 ${count} 次`);
    if (!life) return btn(words, { cls: 'is-big', name: t`全部扫 ${count} 次` + t('，') + t('终身卡'), go: () => show('pass') });
    return main(words, () => {
      const sum = { times: 0, coins: 0, xp: 0, gifts: new Map() };
      for (const { level } of open) {
        const { times } = rules.sweepState(getSave(), data, on.now(), level), res = times > 0 && on.sweep(level.id, times);
        if (!res?.ok) break;
        sum.times += res.times; sum.coins += res.coins; sum.xp += res.xp;
        for (const gift of res.gifts) { const key = gift.kind + (gift.skill ?? gift.ingredient ?? gift.slot ?? gift.id), same = sum.gifts.get(key); if (same) same.count += gift.count; else sum.gifts.set(key, { ...gift }); }
      }
      if (!sum.times) { sfx('error'); show('stamina', { need: true }); return; }
      sfx('win'); redraw();
      const place = host(), close = onceSeen(() => box.remove()), box = gotWindow({ data, icons, title: t`扫了 ${sum.times} 次`, close, more: [[clay('coin'), `+${big(sum.coins)}`, t('金币')], [clay('hat'), `+${sum.xp}`, t('经验')]], gifts: [...sum.gifts.values()], foot: [btn(t('收下'), { kind: 'red', cls: 'is-big', go: close })] });
      box.classList.add('is-sweep', 'nt-explain'); place.append(box); cheerFor(place);
    }, { cost: cost('drum', STAMINA.level * count) });
  }
  return { pass: { el, render }, sweepRow, sweepKey, sweepAll };
}
