// 美食中心: the page where four learned dishes are put on the board (刷新 deals four others, a tap on a dish exchanges one), and the bill of a run
// (game/foodcourt.js has the rules). Its own look: a bright hall in the daytime. One screen from top to bottom:
// the hall with the best floor and the next prize, the menu board, a row of stalls (one for each venue, with the
// dishes learned there), and the way in. Under the menu of the day the other dishes are pale.
import { h, glyph, rm, shake, prefersLessMotion } from './dom.js';
import { button, coins, sheetBar, infoWindow } from './parts.js';
import { dishIcon, plainDish } from './dishes.js';
import { big, giftRow } from './lifeparts.js';
import { gemIcon, stockIcon } from './lifeicons.js';
import { coinIcon, shardIcon, skillIcon, picture, shape, flat, line, disc, dot, GOLD, RED, CREAM, INK } from './skillicons.js';
import { t } from '../lang/lang.js';

const HALL = 'assets/court/hall.webp';                        // made by dev/courtpic.html
const AWNINGS = { hawker: '#E5342B', kopitiam: '#1FA67A', daichow: '#F08A3C', restaurant: '#9C2F4F' };
const MANY_AT_ONCE = 7;                                        // dishes side by side in a stall

/** The food court on the home page: a stall with an awning, fork and spoon on its sign. */
export const courtIcon = () => picture('tkl-svg', shape('M8 20H40V43H8Z', CREAM, 2.4) + flat('M11 30H37V34H11Z', '#E3B27A') + shape('M4 9H44L41 22H7Z', RED, 2.4)
  + flat('M12.500 10.200H20L19.200 20.800H11Z', CREAM) + flat('M28 10.200H35.500L37 20.800H28.800Z', CREAM) + disc(24, 33, 7.600, GOLD, 2.2) + line('M21.500 29.200V37M26.500 29.200V37', INK, 1.900) + dot(26.500, 30.600, 1.900, INK));

/** @param {object} ctx as for createMenus, with `extra` (plusmenus.js) */
export function createCourt({ data, icons, on, sfx, toast, show, closeSheet, getSave, plus, extra }) {
  const { COURT, courtOpen, learnedDishes, homeOf, kitchenFor, checkMenu, menuOf, freshMenu, menuOfDay, courtLevel, nextReward } = plus.foodcourt;
  let menu = [], today = false;            // the player's own board; whether the menu of the day is on it instead

  const daily = () => menuOfDay(getSave(), data, on.now());
  const shown = () => (today ? daily().menu : menu);
  const pictureOf = (id) => dishIcon(data, icons, plainDish(id));

  /** A reward as small pictures with numbers: 钻石 5, 碎片 3, 燕窝 1. */
  const prize = ({ gems, shards, nest }) => h('span', { class: 'tkc-prize' }, gems > 0 && [gemIcon(), h('b', null, String(gems))], shards > 0 && [shardIcon('freeze'), h('b', null, String(shards))], nest > 0 && [stockIcon('nest'), h('b', null, String(nest))]);

  const info = () => [
    h('p', null, t`${COURT.floor} 位客人是一层，越高越快；跑掉 ${COURT.strikes} 位就收档。`),
    h('p', null, t`过第 ${COURT.every}、${COURT.every * 2}、${COURT.every * 3} 层……第一次都有奖。`),
    h('p', null, t('点「刷新」换一组菜；点下面的菜，换上那一样。')),
    h('p', null, t`今日菜单大家都一样，过 ${COURT.today.floor} 层送 ${COURT.today.shards} 片技能碎片，每天一次。`),
  ];

  /* ------------------------------------------------------------ the board */
  // A dish on the board goes off it, another one comes on: in a free place, else in the place of the one from its own
  // stall, or of the first. Four dishes always find room (tools/simtest.cjs); should they not, a tap says why.
  function tap(id, node) {
    if (today) { sfx('error'); toast(t('今日菜单不能换')); return; }
    if (menu.includes(id)) menu = menu.filter((one) => one !== id);
    else {
      const place = menu.length < COURT.dishes ? menu.length : Math.max(0, menu.findIndex((one) => homeOf(one, data) === homeOf(id, data)));
      const next = [...menu.slice(0, place), id, ...menu.slice(place + 1)], { full } = kitchenFor(next, data);
      if (full) { sfx('error'); shake(node); toast(full === 'stoves' ? t('炉灶摆不下了，换掉一样') : t('食材摆不下了，换掉一样')); return; }
      menu = next;
    }
    sfx(menu.includes(id) ? 'plop' : 'tap');
    page.render();
    if (menu.includes(id)) spin([menu.indexOf(id)]);
  }

  function spin(places) {
    if (prefersLessMotion()) return;
    const plates = page.el.querySelectorAll('.tkc-slot:not(.is-deal) .tkc-slot__plate');
    places.forEach((at, i) => plates[at]?.animate([{ scale: 0.4, rotate: '-40deg', opacity: 0 }, { scale: 1.08, rotate: '0deg', opacity: 1 }, { scale: 1 }], { duration: 280, delay: i * 60, fill: 'backwards', easing: 'ease-out' }));
  }

  // four others that go together
  function deal() {
    menu = freshMenu(getSave(), data, Math.random, menu);
    sfx('plop');
    page.render();
    spin(menu.map((_, at) => at));
  }

  function slot(i) {
    const id = shown()[i];
    if (!id) return h('li', { class: 'tkc-slot is-empty' }, h('span', { class: 'tkc-slot__plate' }, h('i', null, '+')), h('span', { class: 'tkc-slot__name' }));
    return h('li', { class: 'tkc-slot' }, h('button', { class: 'tkc-slot__one tk-on', type: 'button', disabled: today, 'aria-label': t`拿掉${data.RECIPES[id].name}`, onclick: (e) => tap(id, e.currentTarget) },
      h('span', { class: 'tkc-slot__plate' }, pictureOf(id), !today && h('i', { class: 'tkc-slot__off' }, glyph('cross'))), h('span', { class: 'tkc-slot__name' }, data.RECIPES[id].name)));
  }

  function board() {
    const { done, shards } = daily();
    const tab = (day, ...content) => h('button', { class: 'tkc-tab tk-on' + (today === day ? ' is-on' : ''), type: 'button', role: 'tab', 'aria-selected': String(today === day), onclick: () => { if (today !== day) { today = day; sfx('tap'); page.render(); } } }, content);
    return h('div', { class: 'tkc-board' },
      h('div', { class: 'tkc-tabs', role: 'tablist' }, tab(false, h('span', null, t('自己配'))), tab(true, h('span', null, t('今日菜单')), done ? h('i', { class: 'tkc-tab__done' }, glyph('check')) : h('i', { class: 'tkc-tab__prize' }, shardIcon('freeze'), `×${shards}`))),
      h('ul', { class: 'tkc-slots' }, Array.from({ length: COURT.dishes }, (_, i) => slot(i)), !today && h('li', { class: 'tkc-slot is-deal' }, h('button', { class: 'tkc-slot__one tk-on', type: 'button', onclick: deal },
        h('span', { class: 'tkc-slot__plate' }, glyph('retry')), h('span', { class: 'tkc-slot__name' }, t('刷新'))))));
  }

  /* ----------------------------------------------------------- the stalls */
  function stall(stageId, ids) {
    return h('section', { class: 'tkc-stall', style: { '--awning': AWNINGS[stageId] ?? RED } },
      h('h3', { class: 'tkc-stall__sign' }, h('span', null, data.STAGES[stageId].name)),
      h('ul', { class: 'tkc-stall__row' }, ids.map((id) => {
        const taken = shown().includes(id), pale = !taken && today;
        return h('li', null, h('button', { class: 'tkc-dish tk-on' + (taken ? ' is-taken' : pale ? ' is-pale' : ''), type: 'button', 'aria-pressed': String(taken), onclick: (e) => tap(id, e.currentTarget) },
          h('span', { class: 'tkc-dish__pic' }, pictureOf(id), taken && h('i', null, glyph('check'))), h('span', { class: 'tkc-dish__name' }, data.RECIPES[id].name)));
      })));
  }

  /* -------------------------------------------------------------- the way in */
  const level = () => courtLevel(shown(), data, { today }).level;
  // the skills that come along: a small button here, the shelf of a level card in a window
  function skillButton() {
    const save = getSave(), taken = plus.collection.broughtSkills(save, level(), data, on.now());
    if (!taken.length) return null;
    return h('button', { class: 'tkc-skill tk-on', type: 'button', 'aria-label': t('带技能'), onclick: () => { sfx('tap'); openShelf(); } }, taken.map((id) => skillIcon(id)), h('i', null, glyph('swap')));
  }
  function openShelf() {
    const fill = () => extra.shelf(level(), () => { const box = page.el.querySelector('.tk-notewin__in'); if (box) box.replaceChildren(fill()); page.render(); });
    infoWindow(page.el, t('带技能'), fill());
  }
  function startButton() {
    const check = checkMenu(shown(), data), missing = COURT.dishes - shown().length;
    const start = button(missing > 0 ? t`还差 ${missing} 样菜` : t('开档'), { variant: 'red', cls: 'tk-btn--big tkc-go', disabled: !check.ok, onclick: () => {
      if (start.classList.contains('is-busy')) return;
      start.classList.add('is-busy');
      start.querySelector('span').textContent = t('备料中…');
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!page.el.hidden && on.playCourt(shown(), today) === false) page.render(); }));
    } });
    if (check.ok) start.append(extra.levelPrice());
    return start;
  }

  const inside = h('div', { class: 'tkc-in' });
  const page = {
    el: h('section', { class: 'tk-sheet tkc', hidden: true }, inside),
    render() {
      const save = getSave(), known = learnedDishes(save, data), { floor, reward } = nextReward(save, data);
      menu = menu.filter((id) => known.includes(id));
      const top = inside.querySelector('.tkc-stalls')?.scrollTop ?? 0;
      inside.replaceChildren(
        sheetBar(COURT.name, closeSheet, h('div', { class: 'tkc-purse' }, h('span', { class: 'tkc-gems' }, gemIcon(), h('b', null, big(save.gems))), coins(save.coins)), info),
        h('div', { class: 'tkc-hall' }, h('img', { src: HALL, alt: '', draggable: 'false' }),
          h('span', { class: 'tkc-best' }, save.court.best > 0 ? [t('最高'), h('b', null, t`${save.court.best} 层`)] : t('还没有纪录')),
          h('span', { class: 'tkc-next' }, h('b', null, t`${floor} 层`), prize(reward))),
        board(),
        h('div', { class: 'tkc-stalls tk-scroll' }, data.STAGE_ORDER.map((stageId) => { const ids = known.filter((id) => homeOf(id, data) === stageId); return ids.length > 0 && stall(stageId, ids); })),
        h('div', { class: 'tkc-foot' }, skillButton(), startButton()));
      inside.querySelector('.tkc-stalls').scrollTop = top;
      inside.style.setProperty('--most', String(MANY_AT_ONCE));
    },
    // opened anew: the dishes chosen last
    opened() { menu = menuOf(getSave(), data); today = false; page.render(); },
    closed() { page.el.querySelector(':scope > .tk-note-over')?.remove(); },
  };

  /* ---------------------------------------------------------------- the bill */
  function courtBill({ level: played, run, reward, gifts, gained }) {
    const { floor, before, newBest, got, today: bonus } = reward;
    const row = (label, value) => h('div', { class: 'tk-bill__line' }, h('dt', null, label), h('i'), h('dd', null, value));
    return h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tk-col--middle' },
      h('div', { class: 'tk-bill tkc-bill' },
        h('div', { class: 'tk-bill__head' }, h('b', null, COURT.name), h('span', null, played.today ? t('今日菜单') : t('收档单'))),
        h('div', { class: 'tkc-floors' }, h('small', null, t('过了')), h('b', null, String(floor)), h('small', null, t('层')), newBest && h('span', { class: 'tk-stamp tk-stamp--big tk-bill__best' }, t('新纪录'))),
        h('dl', { class: 'tk-bill__lines' },
          row(t('以前最高'), before > 0 ? t`${before} 层` : '—'), row(t('上菜'), t`${run.served} 位`), row(t('收入'), rm(run.money))),
        h('div', { class: 'tk-bill__coins' }, h('span', null, t('金币')), h('i', { class: 'tk-coin' }), h('b', null, `+${reward.coins}`)),
        (got.length > 0 || bonus.length > 0) && h('div', { class: 'tkc-got' }, giftRow(data, [...got, ...bonus])),
        extra.billLife(reward, gained),
        extra.billGifts(gifts)),
      h('div', { class: 'tk-actions' },
        button(t('再来一次'), { variant: 'red', icon: 'retry', cls: 'tk-btn--big', onclick: () => on.retry() }),
        h('div', { class: 'tk-actions__row' },
          button(t('换菜单'), { variant: 'paper', icon: 'swap', onclick: () => on.toCourt() }),
          button(t('主页'), { variant: 'paper', icon: 'home', onclick: () => on.toHome() })))));
  }

  return { court: page, courtBill, open: () => courtOpen(getSave(), data) };
}
