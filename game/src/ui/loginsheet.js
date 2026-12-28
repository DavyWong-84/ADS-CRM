// 登录送礼 (game/login.js): the fourteen days on two pages, a week each. On top who comes at the end of it, below six
// days and the seventh, and one button for what waits today.
import { h, glyph } from './dom.js';
import { page, top, main, seg, letter, face, pic, win, btn } from './neat.js';
import { clay, big, everySecond, longTime } from './lifeparts.js';
import { staffLarge } from './lifeicons.js';
import { giftIcon, giftTile, gotWindow, cheerFor } from './got.js';
import { ticketIcon } from './guard.js';
import { dishIcon, plainDish } from './dishes.js';
import { pickStaff } from './festsheet.js';
import { t } from '../lang/lang.js';

const S = 4, WEEK = 7, OTHERS = [5, 0, 8];                  // OTHERS: who stands for 自选 on the second page
/** 免广告卡: a screen that is struck out. */
export const clearIcon = () => h('span', { class: 'nm-clear' }, glyph('play'), h('i'));
const monthIcon = () => h('span', { class: 'ne-vip' }, clay('pass'), h('em', null, t('月卡')));

/** @param {object} ctx  see createMenus (menus.js) */
export function createLogin({ data, icons, plus, on, getSave, closeSheet, toast, sfx }) {
  const { LOGIN, EVERY, loginState, giftOf } = plus.login, { MATERIALS, staffName, titleOf, legendOf } = plus.staff, { SKILLS } = plus.guardData;
  const { el, put } = page('nm-login');
  let week = null, got = null, wanted = null, picking = false, taking = false;
  /** 食材卡 that were given and wait for the dish he wants them for. */
  const waits = () => getSave().login.cards;
  let dish = null, dishes = false;
  function chooseDish() {
    const res = on.chooseCards(dish);
    if (!res.ok) { sfx('error'); toast(t('先选一道菜')); return; }
    sfx('star'); dishes = false; dish = null; got = res.gifts;
    draw(); cheerFor(el);
  }
  const dishWindow = () => win(t('这些食材卡给哪道菜？'), () => { dishes = false; draw(); }, h('div', { class: 'nf-people' }, plus.foodcourt.learnedDishes(getSave(), data).map((id) =>
    h('button', { class: 'tk-on' + (dish === id ? ' is-on' : ''), type: 'button', 'aria-pressed': String(dish === id), onclick: () => { dish = id; sfx('tap'); draw(); } }, h('i', { class: 'nm-dish' }, dishIcon(data, icons, plainDish(id))), h('b', null, data.RECIPES[id].name)))), { wide: 356, cls: 'nf-pick', foot: btn(t`拿 ${waits()} 张`, { kind: 'red', cls: 'is-big', off: !dish, go: chooseDish }) });

  // [picture, how much, name]
  function tile(i) {
    const { gems, coins, stock, tickets, clear, month, cards, star, pick } = giftOf(getSave(), i);
    if (gems) return [clay('gem'), String(gems), t('钻石')];
    if (coins) return [clay('coin'), big(coins), t('金币')];
    if (stock) return [giftIcon(stock[0]), `×${stock[1]}`, MATERIALS[stock[0]].name];
    if (tickets) return [ticketIcon(), `×${tickets}`, t('外卖券')];
    if (clear) return [clearIcon(), t`${clear} 天`, t('免广告卡')];
    if (month) return [monthIcon(), t`${month} 天`, t('月卡')];
    if (cards) return [clay('baskets'), `×${cards}`, t('食材卡 自选')];
    if (pick) return [face({ grade: S, face: OTHERS[1] }, { size: 60 }), '', t('S 级员工 自选')];
    return [face({ grade: S, face: star }, { size: 60 }), '', titleOf({ grade: S, face: star })];
  }
  const inWords = (i) => { const [, much, name] = tile(i); return `${name} ${much}`.trim(); };

  function take() {
    taking = true;                                   // the save changes and the page is drawn again before what came of it is known here
    const res = on.takeLogin();
    taking = false;
    if (!res.ok) { sfx('error'); if (res.reason === 'full') toast(t('员工住满了，先去合成')); return; }
    sfx('star');
    got = res.got; dishes = waits() > 0; picking = getSave().fest.picks.S > 0 && res.day === LOGIN.length - 1;
    draw();
    cheerFor(el);
  }
  function choose() {
    const res = on.festPick('S', wanted);
    if (!res.ok) { sfx('error'); toast(res.reason === 'full' ? t('员工住满了，先去合成') : t('先选一位')); return; }
    sfx('win'); picking = false; got = [{ kind: 'staff', grade: S, face: wanted, count: 1 }]; wanted = null;
    draw(); cheerFor(el);
  }

  function banner(at) {
    const who = LOGIN[WEEK - 1].star, one = { grade: S, face: who };
    if (at) return h('div', { class: 'nm-banner is-pick' }, h('i', { class: 'nm-rays' }), h('div', { class: 'nm-three' }, OTHERS.map((f) => h('i', { style: staffLarge({ grade: S, face: f }) }))),
      h('div', { class: 'nm-say' }, h('span', { class: 'nm-day' }, t`第 ${LOGIN.length} 天`), h('h2', null, letter(S), t('任选一位')), h('p', null, t('十二位 S 级，喜欢谁就带谁走'))));
    return h('div', { class: 'nm-banner' }, h('i', { class: 'nm-rays' }), h('i', { class: 'nm-self', role: 'img', 'aria-label': titleOf(one), style: staffLarge(one) }),
      h('div', { class: 'nm-say' }, h('span', { class: 'nm-day' }, t`第 ${WEEK} 天`), h('h2', null, letter(S), titleOf(one)),
        h('p', null, pic('shop', null), legendOf(one).line), h('p', null, pic('delivery', null), SKILLS[who].text(SKILLS[who].by[S], SKILLS[who].many[S]))));
  }

  function draw() {
    const save = getSave(), state = loginState(save, on.now()), next = state.taken, here = Math.min(1, Math.floor((state.ready ? next : Math.max(0, next - 1)) / WEEK)), at = week ?? here, day = plus.daily.dayOf(on.now());
    if (state.over && !got && !picking && !waits() && !taking) { closeSheet(); return; }
    const wait = h('p', { class: 'nm-wait' }), tick = () => { if (plus.daily.dayOf(on.now()) !== day) { draw(); return; } wait.textContent = t`${longTime(plus.daily.secondsToMidnight(on.now()))}后可以拿下一份`; };
    const cell = (i) => {
      const [icon, much, name] = tile(i), taken = i < next, now = i === next && state.ready, last = i % WEEK === WEEK - 1;
      return h(now ? 'button' : 'div', { class: 'nm-one' + (last ? ' is-last' : '') + (taken ? ' is-taken' : now ? ' is-now tk-on' : ''), 'aria-label': t`第 ${i + 1} 天` + ` ${inWords(i)}`, ...(now ? { type: 'button', onclick: take } : {}) },
        h('span', { class: 'nm-n' }, now ? t('今天') : t`第 ${i + 1} 天`), h('i', { class: 'nm-pic' }, icon), h('span', { class: 'nm-what' }, h('b', null, name), much && h('em', null, much)), taken && h('u', null, glyph('check')));
    };
    put([
      top(t('登录送礼'), { back: closeSheet, about: () => [h('p', null, t`来玩的每一天送一份，一共 ${LOGIN.length} 份。漏了一天没关系，下次接着拿。`), h('p', null, t`每一份另外加 ${EVERY.stamina} 体力。`), h('p', null, t('免广告卡和月卡，领的时候就开始算。'))] }),
      seg([{ id: 0, name: t`第 ${1}–${WEEK} 天`, dot: at !== 0 && here === 0 && state.ready && t('有礼物可以拿') }, { id: 1, name: t`第 ${WEEK + 1}–${LOGIN.length} 天`, dot: at !== 1 && here === 1 && state.ready && t('有礼物可以拿') }], at, (id) => { week = id; sfx('tap'); draw(); }),
      banner(at),
      h('div', { class: 'nm-days' }, Array.from({ length: WEEK }, (_, k) => cell(at * WEEK + k))),
      h('p', { class: 'nm-every' }, pic('drum', null), t`每天再加 ${EVERY.stamina} 体力`),
      h('div', { class: 'nt-foot' }, state.ready ? main(t`领取第 ${next + 1} 天`, take, { dot: true }) : waits() ? main(t('选一道菜'), () => { dishes = true; sfx('tap'); draw(); }, { dot: true }) : wait),
    ], null, got ? gotWindow({ data, icons, gifts: got, close: () => { got = null; draw(); } }) : picking ? pickStaff({ plus, getSave, letter: 'S', wanted, want: (i) => { wanted = i; sfx('tap'); draw(); }, close: () => { picking = false; draw(); }, choose }) : dishes && waits() ? dishWindow() : null);
    icons.release?.();
    if (!state.ready) { tick(); everySecond(wait, tick); }
  }
  return { login: { el, render() { if (el.hidden) { week = null; got = null; picking = getSave().fest.picks.S > 0 && getSave().login.taken >= LOGIN.length; } draw(); }, closed() { got = null; week = null; picking = false; dishes = false; dish = null; wanted = null; } } };
}
