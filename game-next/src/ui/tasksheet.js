// 任务: what a day, a week and all his days ask of the player, and what they give for it. Four places at the foot: 签到 (once the fourteen days
// of 登录送礼 are over), 每日 and 每周 (tasks worth points, chests over the bar of the points), 成就 (each gives one prize). A tap on what shines takes it.
import { h, glyph, shake } from './dom.js';
import { page, top, main, progress } from './neat.js';
import { clay, big, everySecond, longTime } from './lifeparts.js';
import { moreIcon } from './skillicons.js';
import { giftTile } from './got.js';
import { rewardParts } from './dailysheet.js';
import { daysText } from './festsheet.js';
import { thing, key, done, row, clock, feet, takings } from './moreparts.js';
import { whereToSpend, homeStageId } from './venues.js';
import { levelNumber } from '../game/growth.js';
import { t } from '../lang/lang.js';

const DAY = 86400;
const inWords = (reward) => rewardParts(reward).map(([, much, name]) => `${name} ${much}`).join(t('、'));
/** What a chest shows: the 钻石 when there are any, and what comes with them small beside. */
const onTile = (reward) => { const all = rewardParts(reward), main_ = all.find(([, , name]) => name === t('钻石')) ?? all[0], more = all.find((one) => one !== main_); return [main_, more?.[0] ?? null]; };

/** @param {object} ctx  see createMenus (menus.js) */
export function createTasks({ data, icons, on, plus, getSave, closeSheet, toast, sfx, turnTo, leadBack }) {
  const { daily: rules, deeds, offers } = plus, { el, put } = page('mo mo-tasks'), got = takings({ data, icons, el });
  let tab = null;

  /* What can be taken right now, by the place it stands on: functions that take it. */
  const waiting = {
    sign: () => (rules.giftState(getSave(), on.now()).ready ? [() => on.claimGift()] : []),
    daily: () => rules.dailyState(getSave(), data, on.now()).chests.flatMap(({ ready }, i) => (ready ? [() => on.openChest(i)] : [])),
    weekly: () => rules.weekState(getSave(), data, on.now()).chests.flatMap(({ ready }, i) => (ready ? [() => on.openWeekChest(i)] : [])),
    deeds: () => deeds.deedsState(getSave()).flatMap(({ ready, id }) => (ready ? [() => on.takeDeed(id)] : [])),
  };
  const places = () => [!rules.loginRuns(getSave()) && ['sign', clay('login'), t('签到')], ['daily', clay('daily'), t('每日')], ['weekly', clay('page'), t('每周')], ['deeds', moreIcon('cup'), t('成就')]].filter(Boolean);
  function take(list) {
    const gifts = [];
    for (const one of list) { const res = one(); if (res?.ok) gifts.push(...(res.got ?? res.gifts ?? [])); }
    if (!gifts.length) { sfx('error'); return; }
    sfx('star');
    got.show(gifts, draw);
  }
  const allKey = () => { const list = waiting[tab](); return list.length > 1 && key(t('全部领取'), { kind: 'red', dot: true, go: () => take(waiting[tab]()) }); };

  /* ------------------------------------------------------ where 「去做」 leads */
  const toMap = () => on.toMap(), toDraw = (kind) => () => turnTo('draw', { kind });
  const shopping = () => turnTo(...whereToSpend(data, plus, getSave(), on.now()));
  const PLACES = {
    gift: () => (rules.loginRuns(getSave()) ? turnTo('login') : (sfx('tap'), tab = 'sign', draw())), income: () => turnTo('building'), spend: shopping, map: toMap, hero: () => turnTo('hero'), kitchen: () => turnTo('kitchen', { tab: 'recipes' }), delivery: () => turnTo('delivery'),
    hire: toDraw('staff'), draw: toDraw('skill'), dish: () => turnTo('kitchen', { tab: 'recipes' }), guard: () => turnTo('delivery'), guest: () => turnTo('guests', { stageId: homeStageId(data, getSave()) }), guests: () => turnTo('guests', { stageId: homeStageId(data, getSave()) }),
  };
  const goDo = (where) => key(t('去做'), { go: () => { const from = tab; sfx('tap'); (PLACES[where] ?? toMap)(); if (el.hidden) leadBack('daily', { tab: from }); } });

  /* ---------------------------------------------------------- 每日, 每周 */
  // The chests stand at even distances, whatever their points are; the bar fills from one to the next.
  const along = (chests, have) => { let from = 0; for (const [i, { at }] of chests.entries()) { if (have < at) return ((i + (have - from) / (at - from)) / chests.length) * 100; from = at; } return 100; };
  function score(points, chests, open, until) {
    return h('div', { class: 'mo-score' }, h('div', { class: 'mo-score__sum' }, moreIcon('star'), h('b', null, String(points))), clock(until), allKey(),
      h('div', { class: 'mo-score__bar' }, progress(along(chests, points), 100), chests.map(({ at, ready, taken, reward }, i) => {
        const [first, besides] = onTile(reward), go = ready ? () => take([() => open(i)]) : taken ? null : (node) => { sfx('tap'); shake(node); toast(`${inWords(reward)} · ${t`还差 ${at - points} 分`}`); };
        return h('div', { class: 'mo-score__one' + (taken ? ' is-taken' : ready ? ' is-ready' : ''), style: { left: `${((i + 1) / chests.length) * 100}%` } }, thing(first, { taken, ready, besides, go }), h('b', null, String(at)));
      })));
  }
  const worth = (n) => thing([moreIcon('star'), String(n), t('分')]);
  const text = (name, have, goal, full) => h('div', { class: 'mo-task__text' }, h('b', null, name), progress(Math.min(have, goal), goal, full ? 'is-green' : ''), h('span', null, `${big(have)}/${big(goal)}`));
  const opensAfter = (id) => (id === 'endless' ? plus.powers.ENDLESS.openAfter : plus.balance.levelsIn(data.STAGE_ORDER[0])) - 1;       // both are rules of the first venue
  function task({ id, text: name, have, goal, done: is, open = true }) {
    if (!open) return row('mo-task is-shut', worth(rules.TASK_POINTS), h('div', { class: 'mo-task__text' }, h('b', null, name)), h('span', { class: 'mo-lock' }, glyph('lock'), levelNumber(data, data.STAGE_ORDER[0], opensAfter(id))));
    return row('mo-task' + (is ? ' is-done' : ''), worth(rules.TASK_POINTS), text(name, have, goal, is), is ? done() : goDo(id));
  }
  /** What is still to do, the nearest first; what is not open yet; what is done. */
  const sorted = (tasks) => { const rank = (one) => (one.done ? -1 : one.open === false ? 0 : 1 + one.have / one.goal); return [...tasks].sort((a, b) => rank(b) - rank(a)); };
  const list = (...rows) => h('ul', { class: 'mo-list nt-body' }, rows);

  const PAGES = {
    /** Seven days, the seventh the largest. */
    sign(save) {
      const { day, ready } = rules.giftState(save, on.now()), taken = ready ? day : day || rules.GIFTS.length;      // after the seventh gift the week stands there full until tomorrow
      return [h('ol', { class: 'mo-days nt-body' }, rules.GIFTS.map((gift, i) => {
        const reward = rules.rewardOf(save, data, gift), parts = rewardParts(reward), now = i === day && ready;
        return h('li', { class: i < taken ? 'is-taken' : now ? 'is-ready' : '' }, h(now ? 'button' : 'div', { class: now ? 'tk-on' : '', ...(now ? { type: 'button', onclick: () => take(waiting.sign()) } : {}), 'aria-label': t`第 ${i + 1} 天` + ` ${inWords(reward)}` },
          h('b', null, now ? t('今天') : t`第 ${i + 1} 天`), h('div', null, parts.map(([icon, much]) => h('span', null, h('i', null, icon), h('u', null, much)))), i < taken && h('em', null, glyph('check'))));
      })), ready && h('div', { class: 'mo-take' }, main(t('领取'), () => take(waiting.sign()), { dot: true }))];
    },
    daily(save, until) {
      const { points, tasks, chests } = rules.dailyState(save, data, on.now());
      return [score(points, chests, (i) => on.openChest(i), until), list(sorted(tasks).map(task))];
    },
    weekly(save, until) {
      const { points, chests } = rules.weekState(save, data, on.now());
      return [score(points, chests, (i) => on.openWeekChest(i), until), list(sorted(rules.weekTasks(save, data, on.now())).map(task))];
    },
    deeds(save) {
      return [waiting.deeds().length > 1 && h('div', { class: 'mo-take is-top' }, main(t('全部领取'), () => take(waiting.deeds()), { dot: true })), list(deeds.deedsState(save).map(({ id, text: name, have, goal, ready, taken, gifts, go }) => {
        const take_ = () => take([() => on.takeDeed(id)]);
        return row('mo-task is-deed' + (taken ? ' is-done' : ''), thing(giftTile(data, icons, gifts[0]), { ready, go: ready ? take_ : null }), text(name, have, goal, have >= goal), taken ? done() : ready ? key(t('领取'), { kind: 'red', dot: true, go: take_ }) : goDo(go));
      }))];
    },
  };

  const about = () => [
    ['daily', 'weekly'].includes(tab) && h('p', null, t`做好一件任务有 ${rules.TASK_POINTS} 分，分数够了就能开上面的宝箱。每天的分数加起来，就是本周的分数。`),
    ['daily', 'weekly'].includes(tab) && h('p', null, t('任务每天半夜换新，本周的宝箱星期一换新。')), tab === 'sign' && h('p', null, t('签到漏了一天没关系，明天接着拿。')), tab === 'deeds' && h('p', null, t('成就不会过期，做到了随时来拿。以前做过的也算。')),
  ];
  function draw() {
    const save = getSave(), list_ = places(), dots = Object.fromEntries(list_.map(([id]) => [id, waiting[id]().length > 0])), day = rules.dayOf(on.now()), until = h('span');
    if (!list_.some(([id]) => id === tab)) tab = list_.find(([id]) => dots[id])?.[0] ?? 'daily';
    const tick = () => { if (rules.dayOf(on.now()) !== day) { draw(); return; } const left = tab === 'weekly' ? offers.shelfLeft(on.now(), 'week') : rules.secondsToMidnight(on.now()); until.textContent = t`${left >= DAY ? daysText(left) : longTime(left)}后换新`; };
    tick();
    put([top(t('任务'), { back: closeSheet, about }), PAGES[tab](save, until), feet(list_.map(([id, icon, name]) => ({ id, icon, name, dot: dots[id] })), tab, (id) => { tab = id; sfx('tap'); draw(); el.querySelector('.nt-body').scrollTop = 0; })], null, got.window(draw));
    everySecond(until, tick);
    icons.release?.();
  }
  return { daily: { el, render(params = null) { if (el.hidden) { got.clear(); tab = params?.tab ?? null; } draw(); }, closed() { got.clear(); tab = null; } } };
}

/** Is there anything on it to take? The dot at the picture that leads there. */
export const tasksWaiting = (plus, save, data, now) => plus.daily.dailyWaiting(save, data, now) || (plus.daily.dailyOpen(save, data) && plus.deeds.deedsWaiting(save));
