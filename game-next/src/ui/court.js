// 美食中心: the page where four learned dishes are put on the board (刷新 deals four others, a tap on a dish exchanges one), the bill of a
// run and the page with the chests of the floors (game/foodcourt.js has the rules). Above: the hall in the evening, to look at.
// Below, within reach of the thumb: the board, the dishes of one venue at a time, the way in. The frame is that of levelpages.js.
import { h, glyph, rm, shake, prefersLessMotion } from './dom.js';
import { infoWindow } from './parts.js';
import { dishIcon, plainDish } from './dishes.js';
import { clay, giftParts, giftRow } from './lifeparts.js';
import { gemIcon, stockIcon } from './lifeicons.js';
import { shardIcon, skillIcon, picture, shape, flat, line, disc, dot, GOLD, RED, CREAM, INK } from './skillicons.js';
import { topBar, billScene, redButton, creamButton, fitted } from './levelpages.js';
import { t } from '../lang/lang.js';

const PIC = 'assets/court/';

/** The food court on the home page: a stall with an awning, fork and spoon on its sign. */
export const courtIcon = () => picture('tkl-svg', shape('M8 20H40V43H8Z', CREAM, 2.4) + flat('M11 30H37V34H11Z', '#E3B27A') + shape('M4 9H44L41 22H7Z', RED, 2.4)
  + flat('M12.500 10.200H20L19.200 20.800H11Z', CREAM) + flat('M28 10.200H35.500L37 20.800H28.800Z', CREAM) + disc(24, 33, 7.600, GOLD, 2.2) + line('M21.500 29.200V37M26.500 29.200V37', INK, 1.900) + dot(26.500, 30.600, 1.900, INK));

/** @param {object} ctx as for createMenus, with `extra` (plusmenus.js) */
export function createCourt({ data, icons, on, sfx, toast, show, closeSheet, getSave, plus, extra }) {
  const { COURT, courtOpen, learnedDishes, homeOf, kitchenFor, checkMenu, menuOf, freshMenu, menuOfDay, courtLevel, nextReward } = plus.foodcourt;
  let menu = [], today = false;            // the player's own board; whether the menu of the day is on it instead
  let venue = null;                        // whose dishes are laid out under the board

  const daily = () => menuOfDay(getSave(), data, on.now());
  const shown = () => (today ? daily().menu : menu);
  const pictureOf = (id) => dishIcon(data, icons, plainDish(id));
  const image = (name, cls = '') => h('img', { class: cls, src: `${PIC}${name}.webp`, alt: '', draggable: 'false' });

  /** A reward as small pictures with numbers: 钻石 5, 碎片 3, 燕窝 1. */
  const prize = ({ gems, shards, nest }) => h('span', { class: 'tkc-prize' }, gems > 0 && [gemIcon(), h('b', null, String(gems))], shards > 0 && [shardIcon('freeze'), h('b', null, String(shards))], nest > 0 && [stockIcon('nest'), h('b', null, String(nest))]);

  const info = () => [
    h('p', null, t`${COURT.floor} 位客人是一层，越高越快；跑掉 ${COURT.strikes} 位就收档。`),
    h('p', null, t`过第 ${COURT.every}、${COURT.every * 2}、${COURT.every * 3} 层……第一次都有奖。`),
    h('p', null, t('点「刷新」换一组菜；点下面的菜，换上那一样。')),
    h('p', null, t`今日菜单大家都一样，过 ${COURT.today.floor} 层送 ${COURT.today.shards} 片技能碎片，每天一次。`),
  ];

  /* ------------------------------------------------------------- the hall */
  // The picture keeps its shape and stands in the middle; the name is on its red board.
  function hall() {
    const save = getSave(), { floor, reward } = nextReward(save, data);
    return h('div', { class: 'tkc-hall' },
      h('div', { class: 'tkc-hall__pic' }, image('hall'), h('b', { style: fitted(COURT.name) }, COURT.name)),
      h('button', { class: 'tkc-info tk-on', type: 'button', 'aria-label': t`${COURT.name}：说明`, onclick: () => infoWindow(page.el, COURT.name, info()) }, '!'),
      h('span', { class: 'tkc-best' }, save.court.best > 0 ? [t('最高'), h('b', null, t`${save.court.best} 层`)] : t('还没有纪录')),
      h('button', { class: 'tkc-next tk-on', type: 'button', onclick: () => { sfx('tap'); openTower(); } }, h('b', null, t`${floor} 层`), prize(reward), image('chest')));
  }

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
    const plates = page.el.querySelectorAll('.tkc-slot:not(.is-deal) .tk-icon');
    places.forEach((at, i) => plates[at]?.animate([{ scale: 0.4, rotate: '-40deg', opacity: 0 }, { scale: 1.12, rotate: '0deg', opacity: 1 }, { scale: 1 }], { duration: 280, delay: i * 60, fill: 'backwards', easing: 'ease-out' }));
  }

  // four others that go together
  function deal() {
    menu = freshMenu(getSave(), data, Math.random, menu);
    sfx('plop');
    page.render();
    spin(menu.map((_, at) => at));
  }

  const done = () => h('i', { class: 'tkc-check' }, glyph('check'));
  function slot(i) {
    const id = shown()[i];
    if (!id) return h('li', { class: 'tkc-slot is-empty' }, h('i', null, '+'), h('span', { class: 'tkc-slot__name' }));
    const { name } = data.RECIPES[id];
    return h('li', { class: 'tkc-slot' }, h('button', { class: 'tkc-card tk-on', type: 'button', disabled: today, 'aria-label': t`拿掉${name}`, onclick: (e) => tap(id, e.currentTarget) },
      pictureOf(id), !today && done(), h('span', { class: 'tkc-slot__name', style: fitted(name) }, name)));
  }
  const refresh = () => h('li', { class: 'tkc-slot is-deal' }, h('button', { class: 'tkc-card tk-on', type: 'button', onclick: deal }, glyph('retry'), h('span', { class: 'tkc-slot__name' }, t('刷新'))));

  function tabs() {
    const tab = (day, name) => h('button', { class: 'tkc-tab tk-on' + (today === day ? ' is-on' : ''), type: 'button', role: 'tab', 'aria-selected': String(today === day), onclick: () => { if (today !== day) { today = day; sfx('tap'); page.render(); } } }, name);
    return h('div', { class: 'tkc-tabs', role: 'tablist' }, tab(false, t('自己配')), tab(true, t('今日菜单')),
      h('span', { class: 'tkc-count' }, t('已选 '), h('b', null, String(shown().length)), `/${COURT.dishes}`));
  }

  // one venue at a time: its name lights up, its dishes lie below
  function stalls(known) {
    const with_ = data.STAGE_ORDER.filter((id) => known.some((dish) => homeOf(dish, data) === id));
    if (!with_.includes(venue)) venue = with_[with_.length - 1];
    return [
      h('div', { class: 'tkc-stalls', role: 'tablist' }, with_.map((id) => h('button', { class: 'tkc-stall tk-on' + (id === venue ? ' is-on' : ''), type: 'button', role: 'tab', 'aria-selected': String(id === venue), onclick: () => { if (venue !== id) { venue = id; sfx('tap'); page.render(); } } }, data.STAGES[id].name))),
      h('ul', { class: 'tkc-dishes' }, known.filter((id) => homeOf(id, data) === venue).map((id) => {
        const { name } = data.RECIPES[id], taken = menu.includes(id);
        return h('li', null, h('button', { class: 'tkc-card tkc-dish tk-on' + (taken ? ' is-taken' : ''), type: 'button', 'aria-pressed': String(taken), onclick: (e) => tap(id, e.currentTarget) },
          pictureOf(id), taken && done(), h('span', { class: 'tkc-dish__name', style: fitted(name) }, name)));
      }))];
  }

  // the menu of the day: four large cards, and what it brings
  function dayStrip() {
    const { done: got, floor, shards } = daily();
    return h('p', { class: 'tkc-strip' + (got ? ' is-done' : '') }, got ? [glyph('check'), t('今天的奖拿到了')] : [t`过 ${floor} 层`, shardIcon('freeze'), h('b', null, `×${shards}`)]);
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
    const start = redButton(missing > 0 ? t`还差 ${missing} 样菜` : t('开档'), () => {
      if (start.classList.contains('is-busy')) return;
      start.classList.add('is-busy');
      start.querySelector('span').textContent = t('备料中…');
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!page.el.hidden && on.playCourt(shown(), today) === false) page.render(); }));
    }, check.ok && extra.levelPrice());
    start.classList.add('tkc-go');
    start.disabled = !check.ok;
    return start;
  }
  function staminaPill() {
    const { have, max } = plus.daily.staminaState(getSave(), data, on.now());
    return h('button', { class: 'tkc-stamina tk-on', type: 'button', 'aria-label': t('体力'), onclick: () => show('stamina') }, clay('bolt'), h('b', null, `${have}/${max}`));
  }

  /* -------------------------------------------------------------- the floors */
  // Several gifts of one kind are one picture with the sum.
  function prizes(gifts) {
    const kinds = new Map();
    for (const gift of gifts) {
      const key = [gift.kind, gift.skill, gift.id, gift.slot].join(), was = kinds.get(key);
      if (was) was.count += gift.count ?? 0; else kinds.set(key, { ...gift });
    }
    return h('ul', { class: 'tkc-prizes' }, [...kinds.values()].map((gift) => {
      const [icon, text] = giftParts(data, gift), clays = { gems: 'gem', stock: gift.id === 'nest' ? 'e_nest' : null, coins: 'coin' };
      const [, name, count] = /^(.*?)\s*([+×].*)$/.exec(text) ?? [null, text, ''];
      return h('li', null, clays[gift.kind] ? clay(clays[gift.kind]) : icon, h('span', null, gift.any ? t('技能碎片') : name), h('b', null, count));
    }));
  }
  /** The building cut open: this floor with its chest, and the next two. open: the chest is being emptied. */
  function tower({ floor, open, title, content, back, foot }) {
    return [topBar(t('楼层奖励'), back),
      h('div', { class: 'tkc-tower' }, h('div', { class: 'tkc-tower__pic' }, image('tower')), [2, 1, 0].map((up) => h('div', { class: `tkc-flag is-${up}` + (up ? '' : ' is-now') },
        !(up === 0 && open) && glyph('lock'), h('b', null, t`${floor + up * COURT.every} 层`), image(up === 0 && open ? 'chest-open' : 'chest', 'tkc-flag__chest')))),
      h('div', { class: 'tkc-reward' }, h('h3', null, open && done(), title), content),
      h('div', { class: 'tkb-foot' }, foot)];
  }
  function openTower() {
    const { floor, reward } = nextReward(getSave(), data), close = () => { sfx('tap'); page.el.querySelector(':scope > .tkc-over')?.remove(); };
    const gifts = [reward.gems > 0 && { kind: 'gems', count: reward.gems }, reward.shards > 0 && { kind: 'shards', skill: 'freeze', count: reward.shards, any: true }       /* which skill they are for is only known when they come */, reward.nest > 0 && { kind: 'stock', id: 'nest', count: reward.nest }].filter(Boolean);
    page.el.append(h('div', { class: 'tkc-over' }, tower({ floor, open: false, title: t`第一次到第 ${floor} 层`, content: prizes(gifts), back: { label: t('返回'), go: close }, foot: creamButton(t('知道了'), close) })));
  }

  const inside = h('div', { class: 'tkc-in' });
  const page = {
    el: h('section', { class: 'tk-sheet tkc', hidden: true }, inside),
    render() {
      const known = learnedDishes(getSave(), data);
      menu = menu.filter((id) => known.includes(id));
      inside.replaceChildren(
        topBar(COURT.name, { label: t('返回'), go: closeSheet }, staminaPill()),
        hall(),
        h('div', { class: 'tkc-board' + (today ? ' is-today' : '') }, tabs(),
          h('div', { class: 'tkc-board__in' }, today && dayStrip(),
            h('ul', { class: 'tkc-slots' }, Array.from({ length: COURT.dishes }, (_, i) => slot(i)), !today && refresh()),
            !today && stalls(known))),
        h('div', { class: 'tkb-foot tkc-foot' }, skillButton(), startButton()));
    },
    // opened anew: the dishes chosen last
    opened() { menu = menuOf(getSave(), data); today = false; page.render(); },
    closed() { for (const over of page.el.querySelectorAll(':scope > :is(.tk-note-over, .tkc-over)')) over.remove(); },
  };

  /* ---------------------------------------------------------------- the bill */
  /**
   * After a run. Floors reached for the first time are shown first, with their chest open; then the bill.
   * @param {{ put: (nodes: Node[]) => void, later: Function }} how  what is on the screen; something that happens a little later
   */
  function courtBill({ level: played, run, reward, gifts, gained }, { put, later }) {
    const { floor, before, newBest, got, today: bonus } = reward, save = getSave();
    const best = Object.entries(run.dishes ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0] ?? played.recipes[0];
    const bill = () => {
      const next = nextReward(save, data), coinsGot = h('b', null, '+0');
      later(() => { if (reward.coins > 0) sfx('coin'); extra.countUp(coinsGot, reward.coins); }, 500);
      const row = (name, value) => h('div', { class: 'tkb-line' }, h('span', null, name), h('b', null, value));
      put([topBar(t('收档啦'), { label: t('主页'), icon: 'home', go: () => on.toHome() }),
        h('div', { class: 'tk-scroll' },
          billScene({ who: plus.hero.figureOf(save), dish: best, stars: floor > 0 ? 1 : 0 }),
          h('div', { class: 'tkb-sheet tkc-bill' },
            h('p', { class: 'tkc-floors' }, h('small', null, t('过了')), h('b', null, String(floor)), h('small', null, t('层')), newBest && h('em', { class: 'tkb-best' }, t('新纪录'))),
            h('div', { class: 'tkb-receipt' },
              h('h3', { style: fitted(COURT.name) }, played.today ? t('今日菜单') : COURT.name),
              h('div', { class: 'tkb-line is-sum' }, h('span', null, t('收入')), h('b', null, rm(run.money, 0))),
              h('div', { class: 'tkb-near' }, h('span', null, t`第 ${next.floor} 层有宝箱`), h('div', { class: 'tkb-near__bar' }, h('i', { style: { '--share': Math.round(Math.min(1, save.court.best / next.floor) * 100) + '%' } }), h('b', null, `${save.court.best}/${next.floor}`))),
              h('div', { class: 'tkb-counts' }, row(t('以前最高'), before > 0 ? t`${before} 层` : '—'), row(t('上菜'), t`${run.served} 位`))),
            h('div', { class: 'tkb-got' }, h('div', { class: 'tkb-got__coins' }, h('i', { class: 'tk-coin' }), coinsGot), extra.billLife(reward, gained, later)),
            bonus.length > 0 && giftRow(data, bonus),
            extra.billGifts(gifts))),
        h('div', { class: 'tkb-foot is-bill' }, creamButton(t('换菜单'), () => on.toCourt()), redButton(t('再来一次'), () => on.retry()))]);
    };
    if (!got.length) { bill(); return; }
    const reached = Math.floor(floor / COURT.every) * COURT.every;
    later(() => sfx('star'), 350);
    put(tower({ floor: reached, open: true, title: t`第一次到第 ${reached} 层`, content: prizes(got), back: { label: t('主页'), icon: 'home', go: () => on.toHome() }, foot: redButton(t('领取奖励'), () => { sfx('coin'); bill(); }) }));
  }

  return { court: page, courtBill, open: () => courtOpen(getSave(), data) };
}
