// 美食中心: one window. Three or four learned dishes are put on the board (刷新 deals others, a tap on a dish exchanges
// one), or the menu of the day is taken; the floors reached and what the next chest holds stand above
// (game/foodcourt.js has the rules). The bill of a run is that of bill.js.
import { h, glyph, shake, prefersLessMotion } from './dom.js';
import { page, win, btn, main, cost, seg, pic, heading, tickMark } from './neat.js';
import { LOOK_SHOWN } from '../upcoming.js';
import { dishIcon, plainDish } from './dishes.js';
import { gemIcon, stockIcon } from './lifeicons.js';
import { shardIcon, skillIcon } from './skillicons.js';
import { t } from '../lang/lang.js';

/** @param {object} ctx as for createMenus, with `start` (levelstart.js: its shelf of skills) */
export function createCourt({ data, icons, on, sfx, toast, closeSheet, getSave, plus, start }) {
  const { COURT, learnedDishes, homeOf, kitchenFor, checkMenu, placesOf, menuOf, freshMenu, menuOfDay, courtLevel, nextReward } = plus.foodcourt, { STAMINA, staminaState } = plus.daily;
  const { el, put } = page('is-over nc-court');
  let menu = [], today = false, shelfOpen = false, busy = false;         // the player's own dishes; whether the menu of the day is on the board instead

  const places = () => placesOf(getSave(), data), daily = () => menuOfDay(getSave(), data, on.now()), shown = () => (today ? daily().menu : menu);
  const picture = (id) => dishIcon(data, icons, plainDish(id)), tick = () => tickMark();
  const prize = ({ gems, draws, nest }) => [gems > 0 && [gemIcon(), h('b', null, String(gems))], draws > 0 && [stockIcon('shardTicket'), h('b', null, String(draws))], nest > 0 && [stockIcon('nest'), h('b', null, String(nest))]];
  const about = () => [
    h('p', null, t`${COURT.floor} 位客人是一层，越高越快；跑掉 ${COURT.strikes} 位就收档。`),
    h('p', null, t`过第 ${COURT.every}、${COURT.every * 2}、${COURT.every * 3} 层……第一次都有奖。`),
    h('p', null, t('点「刷新」换一组菜；点下面的菜，换上那一样。')),
    h('p', null, t`过 ${COURT.tickets.floor} 层送 1 张技能碎片券，每天 ${COURT.tickets.runs} 张。今日菜单大家都一样，再多送 ${COURT.today.draws} 张，每天一次。`),
  ];

  // A dish on the board goes off it, another one comes on: in a free place, else in the place of the one from its own
  // stall, or of the first. They always find room (tools/simtest.cjs); should they not, a tap says why.
  function tap(id, node) {
    if (menu.includes(id)) menu = menu.filter((one) => one !== id);
    else {
      const at = menu.length < places() ? menu.length : Math.max(0, menu.findIndex((one) => homeOf(one, data) === homeOf(id, data)));
      const next = [...menu.slice(0, at), id, ...menu.slice(at + 1)], { full } = kitchenFor(next, data);
      if (full) { sfx('error'); shake(node); toast(full === 'stoves' ? t('炉灶摆不下了，换掉一样') : t('食材摆不下了，换掉一样')); return; }
      menu = next;
    }
    sfx(menu.includes(id) ? 'plop' : 'tap');
    render();
    if (menu.includes(id)) spin([menu.indexOf(id)]);
  }
  function spin(places) {
    if (prefersLessMotion()) return;
    const plates = el.querySelectorAll('.nc-slot .tk-icon');
    places.forEach((at, i) => plates[at]?.animate([{ scale: 0.4, rotate: '-40deg', opacity: 0 }, { scale: 1.12, rotate: '0deg', opacity: 1 }, { scale: 1 }], { duration: 280, delay: i * 60, fill: 'backwards', easing: 'ease-out' }));
  }
  // others that go together
  function deal() { menu = freshMenu(getSave(), data, Math.random, menu); sfx('plop'); render(); spin(menu.map((_, at) => at)); }

  function begin() {
    if (busy) return;
    busy = true; render();
    requestAnimationFrame(() => requestAnimationFrame(() => { const gone = el.hidden || on.playCourt(shown(), today) !== false; busy = false; if (!gone) render(); }));
  }
  function slot(i) {
    const id = shown()[i];
    return id ? h('button', { class: 'nc-slot tk-on', type: 'button', disabled: today, 'aria-label': t`拿掉${data.RECIPES[id].name}`, onclick: (event) => tap(id, event.currentTarget) }, picture(id), h('span', null, data.RECIPES[id].name)) : h('span', { class: 'nc-slot is-empty' }, h('i', null, '+'));
  }
  function render() {
    const save = getSave(), known = learnedDishes(save, data), { floor, reward } = nextReward(save, data), now = on.now(), day = today && daily();
    menu = menu.filter((id) => known.includes(id));
    const level = courtLevel(shown(), data, { today }).level, brought = plus.collection.broughtSkills(save, level, data, now), most = places(), missing = most - shown().length, price = cost('drum', STAMINA.level);
    price.classList.toggle('is-short', staminaState(save, data, now).have < STAMINA.level);
    const shelf = shelfOpen && start.shelf(level, render), close = () => { shelfOpen = false; render(); };
    put([], null, shelf ? win(t('带技能'), close, shelf, { wide: 340, foot: btn(t('好了'), { kind: 'red', cls: 'is-big', go: close }) })
      : win(COURT.name, closeSheet, [
        LOOK_SHOWN ? h('div', { class: 'nc-stage' }, h('img', { class: 'nc-stage__house', src: 'assets/court/house.webp', alt: '' }), h('b', { class: 'nc-stage__sign' }, t('美食中心')), h('p', { class: 'nc-stage__best' }, h('span', null, t('最高')), h('b', null, String(save.court.best)), h('span', null, t('层'))), h('div', { class: 'nc-stage__next' }, h('span', null, t`到 ${floor} 层`), h('img', { src: 'assets/ui/chest.webp', alt: '' }), h('div', null, prize(reward)))) :
        h('div', { class: 'nt-card nc-best' }, h('span', null, save.court.best > 0 ? [t('最高'), ' ', h('b', null, String(save.court.best)), ' ', t('层')] : t('还没有纪录')), h('i', { class: 'nt-gap' }), h('small', null, t`到 ${floor} 层`), h('img', { src: 'assets/ui/chest.webp', alt: '' }), prize(reward)),
        h('div', { class: 'nc-pick' }, !LOOK_SHOWN && h('b', null, t`选 ${most} 样菜来卖`), seg([{ id: false, name: t('自己选') }, { id: true, name: t('今日菜单'), dot: !daily().done && t('还有奖') }], today, (to) => { today = to; sfx('tap'); render(); })), LOOK_SHOWN && !today && heading(t`选 ${most} 样菜来卖`),
        h('div', { class: 'nc-slots', style: { '--n': String(most) } }, Array.from({ length: most }, (_, i) => slot(i))),
        today ? h('div', { class: 'nt-card nc-day' + (day.done ? ' is-done' : '') }, day.done ? [tick(), t('今天的奖拿到了')] : [t`过 ${day.floor} 层`, stockIcon('shardTicket'), h('b', null, `×${day.draws}`)])
          : h('div', { class: 'nt-card nc-all' }, known.map((id) => h('button', { class: 'tk-on' + (menu.includes(id) ? ' is-on' : ''), type: 'button', 'aria-pressed': String(menu.includes(id)), onclick: (event) => tap(id, event.currentTarget) }, h('i', null, picture(id), menu.includes(id) && tick()), h('span', null, data.RECIPES[id].name)))),
      ], { wide: 372, cls: 'nc-win' + (LOOK_SHOWN ? ' is-tall' : ''), about, foot: [brought.length > 0 && h('button', { class: 'nc-skill tk-on', type: 'button', 'aria-label': t('带技能'), onclick: () => { sfx('tap'); shelfOpen = true; render(); } }, skillIcon(brought.at(-1)), brought.length > 1 && h('em', null, String(brought.length))),
        !today && btn(t('刷新'), { cls: 'is-big', go: deal }), main(busy ? t('备料中…') : missing > 0 ? t`还差 ${missing} 样菜` : t('开档'), begin, { cost: missing > 0 ? null : price, off: !checkMenu(shown(), data, most).ok })] }));
    if (!LOOK_SHOWN) el.querySelector('.nc-win > header')?.prepend(h('img', { class: 'nc-house', src: 'assets/court/house.webp', alt: '' }));
  }
  // opened anew: the dishes chosen last
  return { court: { el, render, opened() { menu = menuOf(getSave(), data); today = false; shelfOpen = false; render(); }, closed() { shelfOpen = false; busy = false; } } };
}
