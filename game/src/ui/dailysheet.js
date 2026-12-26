// Two screens around the player's day: the sheet 天天有礼 (the gift of the day, the points with
// their four chests, the twelve tasks) and the stamina panel, which lies over whatever is showing.
// Same shape as the screens in menus.js: { el, render(params) }, redrawn by the shell (ui.js) after
// every change of the save.
//
// Each screen is a body that render() rebuilds and, on top of it, a reveal (what a gift or a chest
// held) that render() leaves alone: taking a gift changes the save, and the shell redraws the
// screen while the box is still shaking. Bars and stamps wait for the reveal to close (`shown`,
// `stamped`), so that the player sees his points and his stamina grow.
import { h, glyph, prefersLessMotion, shake } from './dom.js';
import { button, sheetBar, infoButton } from './parts.js';
import { picture, shape, flat, line, disc, dot, STAR, INK, CREAM, GOLD, RED, coinIcon, bagIcon, shardIcon, packetIcon, skillIcon } from './skillicons.js';
import { staminaIcon, chestIcon, homeIcon, gemIcon, pieceIcon, stockIcon } from './lifeicons.js';
import { giftRow, giftParts, bar, big, everySecond, clockText, longTime } from './lifeparts.js';
import { LOOK_SLOTS } from '../game/powers.js';
import { builtStageIds, canAffordUpgrade, homeStageId, stageOfLevel } from './venues.js';
import { levelNumber } from '../game/growth.js';
import { t } from '../lang/lang.js';

const OPEN_AT = 560;             // ms the box shakes before it opens
const CLOSE_GUARD = 380;         // the tap that hurries the box must not also put the gift away
const JADE = '#1FA67A', BLUE = '#3C73C8';

/* --------------------------------------------------------------- pictures */

/** The gift of the day: a red box with a gold ribbon, 'shut' or 'open'. */
function boxIcon(state = 'shut') {
  const body = shape('M8 24H40V41.5A2 2 0 0 1 38 43.5H10A2 2 0 0 1 8 41.5Z', RED, 2.4) + flat('M20.6 25.2H27.4V42.3H20.6Z', GOLD) + line('M20.6 25V42.5M27.4 25V42.5', INK, 1.4);
  if (state === 'open') {
    return picture('tkl-svg', flat('M10 24L4 8L15 15L18 3L24 13L30 3L33 15L44 8L38 24Z', '#FFE58A') + flat('M14 24L12 15L19 18L24 10L29 18L36 15L34 24Z', '#FFFDF3')
      + body + `<g transform="rotate(-24 9 22)">${shape('M5 15.5H37V24.5H5Z', '#F2554A', 2.4)}${flat('M17.6 16.7H24.4V23.3H17.6Z', GOLD)}</g>`);
  }
  return picture('tkl-svg', body + shape('M5 15.5H43V24.5H5Z', '#F2554A', 2.4) + flat('M20.6 16.7H27.4V23.3H20.6Z', GOLD)
    + shape('M24 15.5C16 15.5 9.5 11.5 12 6.5C14.5 2 22 6.5 24 15.5ZM24 15.5C32 15.5 38.5 11.5 36 6.5C33.5 2 26 6.5 24 15.5Z', GOLD, 2.3) + disc(24, 14.3, 3.1, '#FFE58A', 2));
}

/** 点心: a cup of kopi in its flowered cup, with toast. */
const snackIcon = () => picture('tkl-svg', line('M17 4c-2.6 3 2.6 5 0 8.5M25 3c-2.6 3 2.6 5 0 8.5', '#FFE9C2', 2.6)
  + shape('M27 19L41 14.5L45.5 28L31 34Z', '#D98B3A', 2.2) + flat('M29.6 20.4L39.8 17L43 26.6L32.4 30.9Z', '#FFD98F')
  + line('M34 20C41 18 42 30 33 29.5', INK, 6) + line('M34 20C41 18 42 30 33 29.5', CREAM, 2.2)
  + shape('M7 15.5H35.5C35.5 27 32 34.5 21.2 34.5S7 27 7 15.5Z', '#FFFDF3', 2.4) + `<ellipse cx="21.2" cy="15.7" rx="14.2" ry="4" fill="#5B2C12" stroke="${INK}" stroke-width="2.2"/>`
  + dot(15.5, 25, 2.2, JADE) + dot(21.5, 28, 2.4, RED) + dot(27.5, 25, 2.2, JADE)
  + shape('M3.5 37.5C8 34.5 35 34.5 39 37.5C36 43.5 7 43.5 3.5 37.5Z', '#FFFDF3', 2.3) + line('M9 39.2C15 41 28 41 33.5 39.2', JADE, 1.8));

const TASK_ART = {
  gift: () => boxIcon(),
  play3: () => homeIcon('shop'),
  play10: () => homeIcon('shop'),
  star3: () => picture('tkl-svg', shape(STAR(12, 33, 10.5), GOLD, 2.2) + shape(STAR(36, 33, 10.5), GOLD, 2.2) + shape(STAR(24, 17, 14.5), '#FFD75E', 2.4) + flat(STAR(23.2, 16, 6.5), '#FFF1BF')),
  serve: () => picture('tkl-svg', shape('M5.5 45C5.5 33.5 13 28.5 24 28.5S42.5 33.5 42.5 45Z', BLUE, 2.4) + flat('M19 29.5H29L24 36.5Z', CREAM)
    + disc(24, 17.5, 11.5, '#FFD2B0', 2.4) + shape('M12.3 17C11 7.5 17.5 3.5 24.5 4C32 4.2 37 9 35.7 17C33 12 28 11 23 12.3C18.5 13.5 14.5 13.5 12.3 17Z', '#4A2C1C', 2.2)
    + dot(19.8, 19, 1.7, INK) + dot(28.2, 19, 1.7, INK) + line('M19.8 23.3C21.5 25.6 26.5 25.6 28.2 23.3', INK, 2)),
  // the ring of the pan, in its green moment
  perfect: () => picture('tkl-svg', disc(24, 24, 20.5, '#FFFDF3', 2.4) + `<circle cx="24" cy="24" r="16.4" fill="none" stroke="#C9BFA8" stroke-width="5.6"/>` + line('M24 7.6A16.4 16.4 0 1 1 8.6 29.6', JADE, 5.6) + line('M16.5 24.5L22 30L32 18.5', INK, 4.6)),
  combo: () => picture('tkl-svg', shape('M25 2.5C28 12 40.5 17 40.5 30A16.5 16 0 0 1 7.5 30C7.5 22 11.5 18.5 13.5 12C17 15.5 19 18 20.5 18.5C19.5 12.5 21.5 6.5 25 2.5Z', '#F4511E', 2.4)
    + flat('M24.6 44C17.5 44 13.6 39.5 14.2 33.8C14.6 29.6 17.4 27.4 17.8 24C20.4 25.6 21.6 27.2 22.4 29C24.4 26.6 26 23.6 25.4 20C31 23.6 34.6 28.4 34.4 34.6C34.2 40 30.4 44 24.6 44Z', '#FFC832')),
  packet: () => packetIcon(),
  skill: () => skillIcon('freeze'),
  spend: () => coinIcon(),
  // the moon is up and the shop still open
  endless: () => picture('tkl-svg', disc(24, 24, 20.5, '#4B3A9E', 2.4) + shape('M29.5 9.5A15.2 15.2 0 1 0 38.8 31A13 13 0 0 1 29.5 9.5Z', '#FFE054', 2.1) + flat(STAR(34.5, 18, 4.6), '#FFFDF3') + dot(12, 13.5, 1.5, '#FFFDF3')),
  // the till of a shop
  income: () => picture('tkl-svg', shape('M17 3.5H37V13H17Z', '#BFF2D5', 2.2) + line('M21.5 8.3H32.5', JADE, 2.6) + shape('M9.5 27L13.5 13H37.5L40.5 27Z', '#8FA9C4', 2.3)
    + line('M17.5 18H20M24 18H26.5M30.5 18H33M16.5 22.6H19.4M23.8 22.6H26.8M31 22.6H34', CREAM, 2.8) + shape('M4.5 27H43.5V43.5H4.5Z', '#D9E3EA', 2.4) + shape('M9 31.5H39V39.5H9Z', '#7C8FA0', 1.8) + disc(24, 35.5, 5.6, GOLD, 1.9)),
};

/** What a reward will be (daily.rewardOf), as [picture, word, amount]. The skill of a piece is not known before. */
const rewardParts = ({ stamina, coins, shards, bag, gems, pieces, nest }) => [
  bag > 0 && [bagIcon(), t('福袋'), `×${bag}`],
  shards > 0 && [shardIcon('any'), t('碎片'), `×${shards}`],
  pieces && [pieceIcon(pieces[0]), LOOK_SLOTS[pieces[0]].piece, `×${pieces[1]}`],
  coins > 0 && [coinIcon(), t('金币'), `+${big(coins)}`],
  stamina > 0 && [staminaIcon(), t('体力'), `+${stamina}`],
  gems > 0 && [gemIcon(), t('钻石'), `+${gems}`],
  nest > 0 && [stockIcon('nest'), t('燕窝'), `×${nest}`],
].filter(Boolean);
// ... and in a line of text that breaks between the things only
const rewardLine = (reward) => rewardParts(reward).map(([, word, amount], i, all) => [h('span', { class: 'tk-nowrap' }, `${word} ${amount}` + (i < all.length - 1 ? t('、') : '')), h('wbr')]);

/* ----------------------------------------------------------------- reveal */

/** Shows what was in a box or a chest, over `host`; `body` is out of reach meanwhile. `after` runs once it is put away. */
function createReveal(host, body, data, sfx, after, held = () => {}) {
  let layer = null, timer = 0, openedAt = 0, expected = false;
  function open() {
    clearTimeout(timer);
    openedAt = performance.now();
    layer.classList.add('is-open');
    sfx('star');
  }
  function drop() {
    clearTimeout(timer);
    layer?.remove();
    layer = null;
    expected = body.inert = false;
  }
  function tapped() {
    if (!openedAt) open();
    else if (performance.now() - openedAt >= CLOSE_GUARD) { drop(); after(); held(); }
  }
  return {
    get showing() { return expected || layer !== null; },
    /** Something is about to be taken: the redraw that comes with it already waits for the reveal. */
    expect() { expected = true; },
    drop,
    /** `bagged`: how many of the gifts, the last ones, come out of lucky bags */
    show({ title, shut, opened, gifts, bagged = 0 }) {
      drop();
      openedAt = 0;
      const sparks = Array.from({ length: 12 }, (_, i) => h('i', { style: { '--a': `${i * 30 + (i % 2) * 11}deg`, '--far': `${i % 2 ? 118 : 158}px` } }, glyph('star')));
      layer = h('div', { class: 'tkd-reveal tk-on', role: 'dialog', 'aria-label': title, onclick: tapped },
        h('p', { class: 'tkd-reveal__title' }, title),
        h('div', { class: 'tkd-reveal__stage', 'aria-hidden': 'true' },
          h('span', { class: 'tkd-rays' }), h('span', { class: 'tkd-reveal__shut' }, shut), h('span', { class: 'tkd-reveal__open' }, opened), h('span', { class: 'tkd-sparks' }, sparks)),
        h('div', { class: 'tkd-reveal__got', 'aria-live': 'polite' }, giftRow(data, gifts.slice(0, gifts.length - bagged)),
          bagged > 0 && [h('p', null, bagIcon(), t('福袋里有')), giftRow(data, gifts.slice(-bagged))]),
        button(t('收下'), { variant: 'red', cls: 'tkd-reveal__ok' }));
      body.inert = true;
      host.append(layer);
      if (prefersLessMotion()) open();
      else timer = setTimeout(open, OPEN_AT);
    },
  };
}

/** A bar's fill goes from what the player saw last to what it is now. */
function grow(fill, from, to, seen) {
  fill.style.width = from + '%';
  requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = to + '%'; seen(); }));
}
const share = (part, whole) => Math.min(100, Math.max(0, (part / whole) * 100));

/* ================================================================ screens */

/**
 * @param {object} ctx  see createMenus (menus.js); of `on`: now, claimGift, openChest, buySnack, toMap, toHome, openShop
 * @returns {{ daily: { el, render, closed }, stamina: { el, render, closed }, gems: { el, render } }}
 */
export function createDaily({ data, on, plus, getSave, show, closeSheet, toast, sfx, holdTaps = () => {} }) {
  const rules = plus.daily, { STAMINA, GIFTS, TASK_POINTS, TASK_XP, WEEK_CHESTS, OPENING } = rules;
  const staminaNow = () => rules.staminaState(getSave(), data, on.now());
  const firstVenue = () => data.STAGES[builtStageIds(data)[0]];

  // Taking a gift or a chest: the same on the sheet and on the stamina panel.
  function takeGift(reveal, then = () => {}) {
    const { day } = rules.giftState(getSave(), on.now());
    reveal.expect();
    const res = on.claimGift();            // redraws the screen before it returns
    if (!res.ok) { reveal.drop(); toast(t('今天的已经拿了，明天再来')); return; }
    then(res);
    reveal.show({ title: t`第 ${day + 1} 天的礼物`, shut: boxIcon(), opened: boxIcon('open'), gifts: res.got, bagged: GIFTS[day].bag });
  }
  function takeChest(index, reveal, then = () => {}) {
    const { at } = rules.dailyState(getSave(), data, on.now()).chests[index];
    reveal.expect();
    const res = on.openChest(index);
    if (!res.ok) { reveal.drop(); return; }
    then(res);
    reveal.show({ title: t`${at} 分的宝箱`, shut: chestIcon('ready'), opened: chestIcon('open'), gifts: res.got });
  }
  function takeWeekChest(index, reveal, then = () => {}) {
    const { at } = rules.weekState(getSave(), data, on.now()).chests[index];
    reveal.expect();
    const res = on.openWeekChest(index);
    if (!res.ok) { reveal.drop(); return; }
    then(res);
    reveal.show({ title: t`本周 ${at} 分的宝箱`, shut: chestIcon('ready'), opened: chestIcon('open'), gifts: res.got, bagged: WEEK_CHESTS[index].bag ?? 0 });
  }

  /* ========================================================= 天天有礼 */
  const dailyBody = h('div', { class: 'tkd-body' });
  const dailyEl = h('section', { class: 'tk-sheet tkd-daily', hidden: true }, dailyBody);
  let shownPoints = 0;           // the points the player has seen the bar at; it fills when the sheet opens
  let stamped = null;            // what has just been taken ('gift', the number of a chest, 'w' + that of a chest of the week): its stamp comes down once
  let tab = 'tasks';             // 'tasks' (today's points, the week, the tasks) or 'gift' (the seven days, the fourteen days of bags)
  const dailyReveal = createReveal(dailyEl, dailyBody, data, sfx, () => { drawDaily(); stamped = null; }, holdTaps);

  /* ----------------------------------------------------- the gift */
  function giftPart() {
    const { day, ready } = rules.giftState(getSave(), on.now());
    const taken = ready ? day : day || GIFTS.length;      // after the seventh gift the week stands there full until tomorrow
    const last = GIFTS.length - 1, special = day === last;
    const leaf = (gift, i) => {
      const [[icon]] = rewardParts(gift), state = i < taken ? 'is-taken' : i === day && ready ? 'is-today' : i === day && taken < GIFTS.length ? 'is-next' : '';
      return h('li', { class: `tkd-leaf ${state} ${i === last ? 'is-last' : ''}`, 'aria-label': t`第 ${i + 1} 天` },
        h('b', null, String(i + 1)), icon,
        i < taken && h('span', { class: 'tkd-leaf__stamp' + (stamped === 'gift' && !dailyReveal.showing && i === taken - 1 ? ' is-fresh' : '') }, glyph('check')));
    };
    const parts = rewardParts(rules.rewardOf(getSave(), data, GIFTS[day]));
    return h('section', { class: 'tkd-gift' },
      h('div', { class: 'tkd-head' }, h('h3', null, t('今天的礼物')), h('p', null, t('漏一天没关系，接着拿'))),
      h('ol', { class: 'tkd-week' }, GIFTS.map(leaf)),
      ready
        ? h('div', { class: 'tkd-today' + (special ? ' is-last' : ''), style: { '--day': String(day) } },
          h('div', { class: 'tkd-today__strip' }, h('b', null, t`第 ${day + 1} 天`), h('span', null, special ? t('大礼来了！') : t('今天送你'))),
          h('div', { class: 'tkd-today__in' },
            h('ul', { class: 'tkd-today__gifts' }, parts.map(([icon, word, amount]) => h('li', null, icon, h('b', null, amount), h('span', null, word)))),
            button(t('领取'), { variant: 'red', cls: 'tkd-claim', onclick: () => takeGift(dailyReveal, () => { stamped = 'gift'; }) })))
        : h('p', { class: 'tkd-tomorrow' }, glyph('check'), h('span', null, h('b', null, t('今天的拿了')), h('span', null, t('明天有：'), rewardLine(rules.rewardOf(getSave(), data, GIFTS[day]))))));
  }

  /* --------------------------------------------- the points and chests */
  function chestButton({ at, ready, taken, reward }, index, points) {
    const [[icon, word, amount]] = rewardParts(reward), state = taken ? 'open' : ready ? 'ready' : 'shut';
    const label = t`${at} 分的宝箱` + ` ${word} ${amount}`;
    const fresh = stamped === index && !dailyReveal.showing;
    const chest = taken
      ? h('span', { class: 'tkd-chest__box' + (fresh ? ' is-fresh' : ''), role: 'img', 'aria-label': label }, chestIcon(state), h('i', { class: 'tkd-chest__done' }, glyph('check')))
      : h('button', {
        class: 'tkd-chest__box tk-on', type: 'button', 'aria-label': label,
        onclick: () => {
          if (ready) { takeChest(index, dailyReveal, () => { stamped = index; }); return; }
          shake(chest);
          toast(t`还差 ${at - points} 分，做任务就有`);
        },
      }, chestIcon(state));
    return h('li', { class: `tkd-chest is-${state}`, style: { left: at + '%' } }, chest,
      h('b', { class: 'tkd-chest__at' }, String(at)),
      h('span', { class: 'tkd-chest__holds' }, h('span', null, word), h('b', null, icon, amount)));
  }

  function pointsPart({ points, chests }) {
    const next = chests.find(({ at }) => points < at), whole = chests.at(-1).at;
    const fill = h('i');
    if (shownPoints > points) shownPoints = points;        // a new day
    if (dailyReveal.showing) fill.style.width = share(shownPoints, whole) + '%';
    else grow(fill, share(shownPoints, whole), share(points, whole), () => { shownPoints = points; });
    return h('section', { class: 'tkd-points' },
      h('div', { class: 'tkd-points__head' },
        h('h3', null, t('今天的分数')),
        h('p', { class: 'tkd-points__now' }, h('b', null, String(points)), t('分')),
        h('p', { class: 'tkd-points__hint' }, chests.some(({ ready }) => ready) ? h('b', null, t('有宝箱可以开！')) : next ? t`再 ${next.at - points} 分开宝箱` : t('四个宝箱都开了'))),
      h('div', { class: 'tkd-track' }, h('div', { class: 'tkd-track__bar' }, fill), h('ol', null, chests.map((chest, i) => chestButton(chest, i, points)))),
      weekPart());
  }

  // The week: the points of its days add up to five chests. One line under today's.
  function weekChest({ at, ready, taken, reward }, index, { points, top }) {
    const state = taken ? 'open' : ready ? 'ready' : 'shut', holds = rewardParts(reward).map(([, word, amount]) => `${word} ${amount}`).join(t('、'));
    const label = t`本周 ${at} 分的宝箱` + ` ${holds}`, fresh = stamped === 'w' + index && !dailyReveal.showing;
    const chest = taken
      ? h('span', { class: 'tkd-wchest__box' + (fresh ? ' is-fresh' : ''), role: 'img', 'aria-label': label }, chestIcon(state), h('i', { class: 'tkd-chest__done' }, glyph('check')))
      : h('button', {
        class: 'tkd-wchest__box tk-on', type: 'button', 'aria-label': label,
        onclick: () => {
          if (ready) { takeWeekChest(index, dailyReveal, () => { stamped = 'w' + index; }); return; }
          shake(chest);
          toast(`${holds} · ` + t`还差 ${at - points} 分，做任务就有`);
        },
      }, chestIcon(state));
    return h('li', { class: `tkd-wchest is-${state}`, style: { left: (at / top) * 100 + '%' } }, chest, h('b', null, String(at)));
  }
  function weekPart() {
    const week = rules.weekState(getSave(), data, on.now()), fill = h('i', { style: { width: share(week.points, week.top) + '%' } });
    return h('div', { class: 'tkd-weekrow' },
      h('p', { class: 'tkd-weekrow__head' }, h('b', null, t('本周')), h('span', null, `${week.points}/${week.top}`)),
      h('div', { class: 'tkd-wtrack' }, h('div', { class: 'tkd-track__bar' }, fill), h('ol', null, week.chests.map((chest, i) => weekChest(chest, i, week)))));
  }

  /* ----------------------------------------------------- the tasks */
  // Where a task is done. Coins go in the shop as long as they are enough for something there.
  const spendThere = () => {
    const save = getSave(), stageId = homeStageId(data, save);
    if (!canAffordUpgrade(data, save, stageId) && plus.collection.bagOpen(save, data)) show('draw', { kind: 'bag' });
    else on.openShop(stageId);
  };
  const PLACES = { gift: () => { tab = 'gift'; drawDaily(); }, spend: spendThere, income: () => on.toHome() };
  const goTo = (id) => (PLACES[id] ?? (() => on.toMap()))();
  // the level after which it can be done; both are rules of the first venue
  const opensAfter = (id) => (id === 'endless' ? plus.powers.ENDLESS.openAfter : plus.balance.LEVELS_IN_ROUND);

  function taskRow({ id, text, have, goal, done, open }) {
    const icon = h('span', { class: 'tkd-task__icon' }, TASK_ART[id]?.() ?? homeIcon('daily'));
    if (!open) return h('li', { class: 'tkd-task is-closed' }, icon, h('span', { class: 'tkd-task__body' }, h('span', { class: 'tkd-task__text' }, text), h('small', null, glyph('lock'), t`第 ${opensAfter(id)} 关过了就开`)));
    if (done) return h('li', { class: 'tkd-task is-done' }, icon, h('span', { class: 'tkd-task__body' }, h('span', { class: 'tkd-task__text' }, text)), h('i', { class: 'tkd-task__tick', role: 'img', 'aria-label': t('做好了') }, glyph('check')));
    return h('li', null, h('button', { class: 'tkd-task tk-on', type: 'button', onclick: () => goTo(id) },
      icon,
      h('span', { class: 'tkd-task__body' }, h('span', { class: 'tkd-task__text' }, text),
        h('span', { class: 'tkd-task__bar' }, bar(have, goal), h('small', null, `${have}/${goal}`)))));
  }

  function tasksPart(tasks) {
    // the nearest to its end first, what is done after them, what is not open yet last
    const rank = ({ open, done }) => (!open ? 2 : done ? 1 : 0);
    const sorted = [...tasks].sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? b.have / b.goal - a.have / a.goal : 0));
    const left = tasks.filter((task) => task.open && !task.done).length;
    return h('section', { class: 'tkd-listwrap' },
      h('div', { class: 'tkd-list__clip' }, h('h3', null, t('今天的单子'))),
      h('div', { class: 'tkd-list' },
        !left && h('p', { class: 'tkd-list__lead' }, t('全部做好了，头家厉害！')),
        h('ul', null, sorted.map(taskRow))));
  }

  // The fourteen days of free bags are taken where bags are opened; here is how far they are.
  function openingPart() {
    const { open, taken, left, ready } = rules.openingState(getSave(), data, on.now());
    if (!left && !open) return null;
    const at = stageOfLevel(data, plus.powers.BAG.from);
    return h(open && left ? 'button' : 'div', { class: 'tkd-opening tk-on' + (ready ? ' is-ready' : ''), ...(open && left ? { type: 'button', onclick: () => show('draw', { kind: 'bag' }) } : {}) },
      h('span', { class: 'tkd-opening__pic' }, bagIcon()),
      h('span', { class: 'tkd-opening__text' }, h('b', null, t`开张礼：${OPENING.days} 天，每天 ${OPENING.bags} 个免费福袋`),
        h('small', null, !open ? [glyph('lock'), t`第 ${levelNumber(data, at.stageId, at.index)} 关起开放`] : !left ? t('十四天都拿完了') : ready ? t`第 ${taken + 1} 天的还没抽` : t`拿了 ${taken} 天，明天再来`)),
      open && left > 0 && h('span', { class: 'tkd-opening__go' }, ready ? t('去抽') : `${taken}/${OPENING.days}`, glyph('next')));
  }

  // Before the level from which on there are tasks: what is coming, and when.
  function closedPart() {
    const at = stageOfLevel(data, rules.DAILY_FROM);
    return h('section', { class: 'tkd-soon' },
      h('div', { class: 'tkd-soon__chests', 'aria-hidden': 'true' }, rules.CHESTS.map(() => chestIcon())),
      h('h3', null, t('每天的任务和宝箱')),
      h('p', { class: 'tkd-soon__when' }, glyph('lock'), t`第 ${levelNumber(data, at.stageId, at.index)} 关起开放`),
      button(t('去闯关'), { variant: 'yellow', icon: 'map', onclick: () => on.toMap() }));
  }

  /* ------------------------------------------------------ the sheet */
  function pages(open) {
    const save = getSave(), now = on.now();
    const chest = open && (rules.dailyState(save, data, now).chests.some(({ ready }) => ready) || rules.weekState(save, data, now).chests.some(({ ready }) => ready));
    const one = (id, icon, name, news) => h('button', { class: 'tkd-tab tk-on' + (tab === id ? ' is-current' : ''), type: 'button', 'aria-pressed': String(tab === id), onclick: () => { if (tab !== id) { tab = id; drawDaily(); } } },
      icon, h('span', null, name), news && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': news }));
    return h('nav', { class: 'tkd-tabs' },
      one('tasks', homeIcon('daily'), t('任务'), chest && t('有宝箱可以开！')),
      one('gift', boxIcon(), t('签到'), rules.giftState(save, now).ready && t('有礼物可以拿')));
  }

  function drawDaily() {
    const save = getSave(), day = rules.dayOf(on.now());
    const open = rules.dailyOpen(save, data), state = rules.dailyState(save, data, on.now());
    const have = h('b'), left = h('b');
    const tick = () => {
      if (rules.dayOf(on.now()) !== day) { drawDaily(); return; }        // midnight: a new sheet
      const now = staminaNow();
      have.textContent = `${now.have}/${now.max}`;
      left.textContent = longTime(rules.secondsToMidnight(on.now()));
    };
    tick();
    const reset = h('p', { class: 'tkd-reset' }, glyph('clock'), h('span', null, open && tab === 'tasks' ? t('任务和宝箱换新：') : t('下一份礼物：')), left);
    dailyBody.replaceChildren(
      sheetBar(t('天天有礼'), () => closeSheet(), h('button', { class: 'tkd-chip tk-on', type: 'button', 'aria-label': t('体力'), onclick: () => show('stamina') }, staminaIcon(), have)),
      pages(open),
      h('div', { class: 'tk-scroll' }, h('div', { class: `tk-col tkd-col is-${tab}` },
        tab === 'gift' ? [giftPart(), openingPart(), reset]
          : open ? [pointsPart(state), tasksPart(state.tasks), reset] : closedPart())));
    everySecond(left, tick);
  }

  const daily = {
    el: dailyEl,
    render(params) {
      if (dailyEl.hidden) {        // opened afresh, not redrawn: on the page where something waits
        dailyReveal.drop(); stamped = null; shownPoints = 0;
        tab = rules.giftState(getSave(), on.now()).ready || !rules.dailyOpen(getSave(), data) || params?.tab === 'gift' ? 'gift' : 'tasks';
      }
      drawDaily();
    },
    closed() { dailyReveal.drop(); },
  };

  /* ============================================================ 体力 */
  const panel = h('div', { class: 'tk-panel tkd-panel' });
  const staminaEl = h('section', { class: 'tk-overlay tkd-stamina', hidden: true }, panel);
  let shownStamina = null, needed = false;
  const staminaReveal = createReveal(staminaEl, panel, data, sfx, () => drawStamina(), holdTaps);

  const secondsUntil = ({ have, next, seconds }, count) => (next === null ? 0 : next + Math.max(0, count - have - 1) * seconds);

  /** One way to more stamina: picture, what it is, what it gives, and the button. */
  const way = (icon, name, line, act, cls = '') => h('li', { class: 'tkd-way ' + cls }, h('span', { class: 'tkd-way__icon' }, icon),
    h('span', { class: 'tkd-way__text' }, h('b', null, name), h('small', null, line)), act);

  /** A button with its price in 钻石; `dim`: it cannot be bought right now. `act(button)` on a tap. */
  function gemButton(name, gems, dim, act) {
    const buy = h('button', { class: 'tk-btn tk-btn--small tk-btn--yellow tkd-way__buy tk-on' + (dim ? ' is-short' : ''), type: 'button', 'aria-label': t`${name}，${gems} 钻石`, onclick: () => act(buy) },
      gemIcon(), h('span', null, String(gems)));
    return buy;
  }
  // Why 钻石 did not buy it: said the same way here and on the diamond shelf.
  const refused = ({ reason, missing }) => (reason === 'gems' ? t`还差 ${missing} 颗钻石` : reason === 'full' ? t('体力是满的，先去开档')
    : reason === 'limit' ? t('今天吃饱了，明天再来') : t('现在用不上，晚一点再来'));
  const leftToday = (amount, left) => h('span', null, h('em', null, amount), h('span', { class: 'tk-nowrap' }, t`今天还有 ${left} 份`));

  // The one way to buy stamina (daily.js buySnack): for 钻石, a few a day. The 体力便当 of the diamond shelf is the same purchase.
  function snackWay() {
    const left = rules.snacksLeft(getSave(), on.now()), { gives, gems } = STAMINA.snack;
    if (left <= 0) return way(snackIcon(), t('吃点心'), t('今天吃饱了，明天再来'), null, 'is-over');
    return way(snackIcon(), t('吃点心'), leftToday(t`体力 +${gives}`, left), gemButton(t('吃点心'), gems, getSave().gems < gems, (buy) => {
      const res = on.buySnack();
      if (res.ok) { sfx('buy'); rise(`+${res.stamina}`); holdTaps(400); return; }
      sfx('error');
      shake(buy);
      toast(refused(res));
    }));
  }

  function ways() {
    const save = getSave(), now = on.now(), gift = rules.giftState(save, now), list = [];
    if (gift.ready) {
      list.push(way(boxIcon(), t('今天的礼物'), h('em', null, rewardLine(rules.rewardOf(save, data, GIFTS[gift.day]))),
        button(t('领取'), { variant: 'red', cls: 'tk-btn--small', onclick: () => takeGift(staminaReveal) }), 'is-free'));
    }
    if (rules.dailyOpen(save, data)) {
      const { points, chests } = rules.dailyState(save, data, now);
      chests.forEach((chest, i) => {
        if (chest.ready && chest.reward.stamina > 0) list.push(way(chestIcon('ready'), t`${chest.at} 分的宝箱`, h('em', null, t`体力 +${chest.reward.stamina}`), button(t('打开'), { variant: 'red', cls: 'tk-btn--small', onclick: () => takeChest(i, staminaReveal) }), 'is-free'));
      });
      // nothing to take right now: how far the next one is
      const next = !list.length && chests.find((chest) => points < chest.at && chest.reward.stamina > 0);
      if (next) {
        list.push(way(chestIcon(), t`任务再 ${next.at - points} 分`, h('em', null, t`体力 +${next.reward.stamina}`),
          button(t('去看看'), { variant: 'paper', cls: 'tk-btn--small', onclick: () => { closeSheet(); show('daily'); } })));
      }
    }
    // not before the player has seen 钻石 (the rule of the pill at the top of the home page)
    return save.gems > 0 || rules.dailyOpen(save, data) ? [...list, snackWay()] : list;
  }

  // "+60" goes up beside the number.
  function rise(text) {
    if (prefersLessMotion()) return;
    const place = panel.querySelector('.tkd-meter__number').getBoundingClientRect(), home = staminaEl.getBoundingClientRect();
    const el = h('span', { class: 'tkd-rise', 'aria-hidden': 'true', style: { left: place.right - home.left + 'px', top: place.top - home.top + 'px' } }, text);
    staminaEl.append(el);
    setTimeout(() => el.remove(), 1000);
  }

  function drawStamina() {
    const state = staminaNow(), enough = state.have >= STAMINA.level, full = state.next === null, day = rules.dayOf(on.now());
    const have = h('b', { class: 'tkd-meter__have' }), fill = h('i'), next = h('span'), whole = h('span');
    const put = (now) => {
      have.textContent = String(now.have);
      if (now.next === null) return;
      next.textContent = needed && !enough ? t`再等 ${clockText(secondsUntil(now, STAMINA.level))} 就够开一档` : t`${clockText(now.next)} 后 +1`;
      whole.textContent = t`${longTime(secondsUntil(now, now.max))}后全满`;
    };
    const tick = () => {
      const now = staminaNow();
      // ... and at midnight, when the 点心 of the day are there again
      if ((now.have >= STAMINA.level) !== enough || (now.next === null) !== full || now.max !== state.max || rules.dayOf(on.now()) !== day) { drawStamina(); return; }
      put(now);
      fill.style.width = share(now.have, now.max) + '%';
    };
    put(state);
    const from = shownStamina ?? state.have;
    if (staminaReveal.showing) { fill.style.width = share(from, state.max) + '%'; have.textContent = String(from); }
    else grow(fill, share(from, state.max), share(state.have, state.max), () => { shownStamina = state.have; });
    const top = panel.querySelector('.tkd-ways')?.scrollTop ?? 0;
    panel.replaceChildren(
      h('h2', { class: 'tk-panel__title' }, needed && !enough ? t('体力不够开档') : t('体力')),
      h('div', { class: 'tkd-meter' + (enough ? '' : ' is-low') },
        h('p', { class: 'tkd-meter__number' }, staminaIcon(), have, h('span', null, `/${state.max}`)),
        h('div', { class: 'tkd-meter__bar', role: 'img', 'aria-label': `${state.have}/${state.max}` }, fill),
        h('p', { class: 'tkd-meter__times' }, full ? h('span', null, t('满满的，去开档！')) : [glyph('clock'), next, needed && !enough ? null : whole]),
        h('p', { class: 'tkd-meter__cost' }, homeIcon('shop'), t`每关 ${STAMINA.level} 点`)),
      h('ul', { class: 'tkd-ways' }, ways()),
      button(needed && enough ? t('够了，回去开档！') : t('好了'), { variant: needed && enough ? 'red' : 'ghost', icon: needed && enough ? 'play' : null, onclick: () => closeSheet() }));
    if (top) panel.querySelector('.tkd-ways').scrollTop = top;
    everySecond(have, tick);
  }

  const stamina = {
    el: staminaEl,
    /** need: a level could not be started for lack of stamina */
    render({ need = false } = {}) {
      if (staminaEl.hidden) { staminaReveal.drop(); shownStamina = null; }
      needed = !!need;
      drawStamina();
    },
    closed() { staminaReveal.drop(); },
  };

  /* ============================================================ 钻石 */
  const gemPanel = h('div', { class: 'tk-panel tkd-panel tkd-gempanel' });
  const gemsEl = h('section', { class: 'tk-overlay tkd-gems', hidden: true }, gemPanel);

  function goodRow({ id, name, gems, reward, open, short, left, over }) {
    const [[icon, , amount]] = rewardParts(reward);
    if (over) return way(icon, name, t('今天吃饱了，明天再来'), null, 'is-over');
    return way(icon, name, left === null ? h('em', null, amount) : leftToday(amount, left), gemButton(name, gems, short || !open, (buy) => {
      const res = on.buyGood(id);
      if (res.ok) { sfx('buy'); holdTaps(400); toast(res.got.map((gift) => giftParts(data, gift)[1]).join(t('、'))); return; }
      sfx('error');
      shake(buy);
      toast(refused(res));
    }), open ? '' : 'is-over');
  }
  // 换金币: a few times a day for nothing, then for 钻石 (gems.js SWAP)
  function swapRow(save) {
    const { coins, free, more, gems: price, short } = plus.gems.swapState(save, on.now()), left = free || more;
    const act = (buy) => {
      const res = on.swapCoins();
      if (res.ok) { sfx('coin'); toast(t`金币 +${big(res.coins)}`); return; }
      sfx('error');
      shake(buy);
      toast(refused(res));
    };
    const take = free ? button(t('免费'), { variant: 'red', cls: 'tk-btn--small tkd-way__buy', onclick: () => act(take) }) : gemButton(t('换金币'), price, short, act);
    return left ? way(coinIcon(), t('换金币'), leftToday(`+${big(coins)}`, left), take) : way(coinIcon(), t('换金币'), t('今天换完了，明天再来'), null, 'is-over');
  }
  const gems = {
    el: gemsEl,
    render() {
      const save = getSave(), top = gemPanel.querySelector('.tkd-ways')?.scrollTop ?? 0, day = rules.dayOf(on.now());
      const purse = h('p', { class: 'tkd-gemcount' }, gemIcon(), h('b', null, String(save.gems)));
      gemPanel.replaceChildren(
        h('h2', { class: 'tk-panel__title tkd-mail__title' }, t('钻石'), infoButton(gemsEl, t('钻石'), () => h('p', null, t('每周宝箱、签到第 7 天、新店开张都会送钻石。')))),
        purse,
        h('ul', { class: 'tkd-ways' }, swapRow(save), plus.gems.gemGoods(save, data, on.now()).map(goodRow)),
        h('div', { class: 'tkd-packs' }, h('h3', null, t('买钻石')),
          h('ul', null, plus.gems.GEM_PACKS.map(({ gems: count }) => h('li', null, gemIcon(), h('b', null, `×${count}`)))),
          h('p', null, t('还没开放，敬请期待。'))),
        button(t('好了'), { variant: 'ghost', onclick: () => closeSheet() }));
      if (top) gemPanel.querySelector('.tkd-ways').scrollTop = top;
      everySecond(purse, () => { if (rules.dayOf(on.now()) !== day) gems.render(); });      // midnight: the 体力便当 of the day are there again
    },
  };

  return { daily, stamina, gems };
}
