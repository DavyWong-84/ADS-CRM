// What a day brings: the page 领奖 (the seven days, the free bags of the opening, the points with their chests, the
// twelve tasks) and the two windows 体力 and 钻石, which lie over whatever is showing. Same shape as every page:
// { el, render(params) }, redrawn by the shell (ui.js) after every change of the save.
import { LOOK_SHOWN } from '../upcoming.js';
import { h, glyph, shake } from './dom.js';
import { page, top, pill, gemPill, btn, main, win, heading, progress, pic, sparks } from './neat.js';
import { shardIcon } from './skillicons.js';
import { pieceIcon, stockIcon } from './lifeicons.js';
import { big, clay, everySecond, clockText, longTime } from './lifeparts.js';
import { giftTile, gotWindow, cheerFor } from './got.js';
import { ticketIcon } from './guard.js';
import { LOOK_SLOTS } from '../game/powers.js';
import { canAffordUpgrade, homeStageId, stageOfLevel } from './venues.js';
import { levelNumber } from '../game/growth.js';
import { t } from '../lang/lang.js';

/** What a reward will be (daily.rewardOf), as [picture, how much, name]. The skill of a piece is not known before. */
export const rewardParts = ({ stamina, coins, shards, bag, gems, pieces, nest, draws, gear }) => [
  bag > 0 && [clay('fubag'), String(bag), t('福袋券')],
  shards > 0 && [shardIcon('any'), String(shards), t('碎片')],
  draws > 0 && [stockIcon('shardTicket'), String(draws), t('技能碎片券')],
  gear > 0 && [pieceIcon('wok'), String(gear), t('装备碎片')],
  pieces && [pieceIcon(pieces[0]), String(pieces[1]), LOOK_SLOTS[pieces[0]].piece],
  coins > 0 && [clay('coin'), big(coins), t('金币')],
  stamina > 0 && [clay('drum'), String(stamina), t('体力')],
  gems > 0 && [clay('gem'), String(gems), t('钻石')],
  nest > 0 && [clay('e_nest'), String(nest), t('燕窝')],
].filter(Boolean);
// what stands on a small tile: the 钻石 when there are any, and what comes with them small in the corner
const onTile = (reward) => { const all = rewardParts(reward), gem = reward.gems > 0 ? all.find(([, , name]) => name === t('钻石')) : null, [icon, much] = gem ?? all[0], [besides] = gem ? all.filter((one) => one !== gem) : []; return { icon, much, besides: besides && h('s', null, besides[0]) }; };
const inWords = (reward) => rewardParts(reward).map(([, much, name]) => `${name} ${much}`).join(t('、'));

/** @param {object} ctx  see createMenus (menus.js) */
export function createDaily({ data, icons, on, plus, getSave, show, closeSheet, toast, sfx, dock, turnTo, adKey }) {
  // the button that costs something and the one for an advertisement, side by side
  const acts = (one, place) => { const ad = adKey(place); return ad ? h('div', { class: 'nt-acts' }, one, ad) : one; };
  const rules = plus.daily, { STAMINA, GIFTS, WEEK_CHESTS } = rules;
  const staminaNow = () => rules.staminaState(getSave(), data, on.now());
  const staminaPill = () => { const at = staminaNow(), pillEl = pill('drum', String(at.have), { label: t`体力 ${at.have}`, go: () => show('stamina') }); return pillEl; };

  /* ---------------------------------------------------------------- 领奖 */
  const { el, put } = page('ny-daily');
  let got = null;                // the gifts just taken, while their window is open
  const takers = () => {         // everything that can be taken right now, in the order it stands on the page
    const save = getSave(), now = on.now(), list = [];
    if (rules.giftState(save, now).ready) list.push(() => on.claimGift());
    if (rules.dailyOpen(save, data)) {
      rules.dailyState(save, data, now).chests.forEach(({ ready }, i) => ready && list.push(() => on.openChest(i)));
      rules.weekState(save, data, now).chests.forEach(({ ready }, i) => ready && list.push(() => on.openWeekChest(i)));
    }
    return list;
  };
  // the gift of the day is a task itself: its points may open one chest more, so it is asked again until nothing is left
  function take(list) {
    const gifts = [];
    for (const one of list) { const res = one(); if (res?.ok) gifts.push(...res.got); }
    if (list.all) for (let more = takers(); more.length; more = takers()) for (const one of more) { const res = one(); if (res?.ok) gifts.push(...res.got); }
    if (!gifts.length) { sfx('error'); return; }
    got = gifts;
    sfx('star');
    draw();
    cheerFor(el);
  }
  const takeAll = () => take(Object.assign(takers(), { all: true }));

  function days() {
    const save = getSave(), { day, ready } = rules.giftState(save, on.now()), taken = ready ? day : day || GIFTS.length;      // after the seventh gift the week stands there full until tomorrow
    return h('ol', { class: 'nt-card ny-days' }, GIFTS.map((gift, i) => {
      const reward = rules.rewardOf(save, data, gift), { icon, much, besides } = onTile(reward), now = i === day && ready;
      return h('li', { class: i < taken ? 'is-taken' : now ? 'is-now' : '' }, h(now ? 'button' : 'div', { ...(now ? { type: 'button', class: 'tk-on', onclick: () => take([() => on.claimGift()]) } : {}), 'aria-label': t`第 ${i + 1} 天` + ` ${inWords(reward)}` },
        h('span', null, now ? t('今天') : String(i + 1)), h('i', null, icon), h('b', null, much), besides, i < taken && h('u', null, glyph('check'))));
    }));
  }
  // a chest over the bar, at its place
  function chest({ at, ready, taken, reward }, whole, points, open) {
    const { icon, much, besides } = onTile(reward), label = t`${at} 分的宝箱` + ` ${inWords(reward)}`;
    const box = h('button', { class: 'tk-on' + (taken ? ' is-taken' : ready ? ' is-ready' : ''), type: 'button', style: { left: (at / whole) * 100 + '%' }, 'aria-label': label, onclick: () => {
      if (ready) { take([open]); return; }
      sfx('tap');
      if (!taken) { shake(box); toast(`${inWords(reward)} · ${t`还差 ${at - points} 分`}`); }
    } }, h('i', null, icon, taken && h('u', null, glyph('check'))), !taken && besides, h('span', null, String(at)), !taken && h('b', null, much));
    return box;
  }
  function points(state) {
    const week = rules.weekState(getSave(), data, on.now());
    return h('div', { class: 'nt-card ny-points' },
      h('div', { class: 'ny-line' }, h('b', { class: 'ny-now' }, String(state.points)), h('div', { class: 'ny-track' }, progress(state.points, 100), state.chests.map((one, i) => chest(one, 100, state.points, () => on.openChest(i))))),
      h('div', { class: 'ny-line is-week' }, h('span', { class: 'ny-now' }, t('本周'), h('b', null, String(week.points))), h('div', { class: 'ny-track' }, progress(week.points, week.top), week.chests.map((one, i) => chest(one, week.top, week.points, () => on.openWeekChest(i))))));
  }
  // Where a task is done. Coins go into the shop as long as they are enough for something there.
  const PLACES = {
    gift: () => (rules.loginRuns(getSave()) ? turnTo('login') : take([() => on.claimGift()])), income: () => turnTo('building'),
    spend: () => { const save = getSave(), stageId = homeStageId(data, save); if (!canAffordUpgrade(data, save, stageId) && plus.staff.hireOpen(save)) turnTo('draw', { kind: 'staff' }); else turnTo('kitchen', { tab: 'tools', stageId }); },
  };
  const opensAfter = (id) => (id === 'endless' ? plus.powers.ENDLESS.openAfter : plus.balance.levelsIn(data.STAGE_ORDER[0]));       // both are rules of the first venue
  function task({ id, text, have, goal, done, open }) {
    if (!open) return h('div', { class: 'nt-card ny-task is-shut' }, h('b', null, text), h('small', null, glyph('lock'), t`第 ${opensAfter(id)} 关过了就开`));
    if (done) return h('div', { class: 'nt-card ny-task is-done' }, h('b', null, text), h('u', { role: 'img', 'aria-label': t('做好了') }, glyph('check')));
    return h('button', { class: 'nt-card ny-task tk-on', type: 'button', onclick: () => { sfx('tap'); (PLACES[id] ?? (() => on.toMap()))(); } }, h('b', null, text), h('span', null, progress(have, goal, 'is-green is-thin'), h('small', null, `${big(have)}/${big(goal)}`)));
  }
  const about = () => [h('p', null, t('签到漏了一天没关系，明天接着拿。')), h('p', null, t`做好一件任务有 ${rules.TASK_POINTS} 分，分数够了就能开上面的宝箱。每天的分数加起来，就是本周的分数。`), h('p', null, t('任务每天半夜换新，本周的宝箱星期一换新。'))];

  function draw() {
    const save = getSave(), day = rules.dayOf(on.now()), open = rules.dailyOpen(save, data), state = rules.dailyState(save, data, on.now()), left = h('span');
    const tick = () => { if (rules.dayOf(on.now()) !== day) { draw(); return; } left.textContent = t`${longTime(rules.secondsToMidnight(on.now()))}后换新`; };
    tick();
    const from = stageOfLevel(data, rules.DAILY_FROM), waiting = takers().length;
    put([
      top(t('领奖'), { back: closeSheet, about, right: [staminaPill(), save.gems > 0 || open ? gemPill(save, show) : null] }),
      h('div', { class: 'nt-body' }, !rules.loginRuns(save) && days(), heading(t('任务'), !LOOK_SHOWN && open && left),
        open ? [points(state), h('div', { class: 'ny-tasks' }, state.tasks.map(task))] : h('p', { class: 'nt-card nt-none' }, glyph('lock'), ' ', t`第 ${levelNumber(data, from.stageId, from.index)} 关开始有任务`)),
      waiting > 0 && h('div', { class: 'nt-foot' }, main(t('全部领取'), takeAll)),
    ], dock(null), got && gotWindow({ data, icons, gifts: got, close: () => { got = null; draw(); } }));
    everySecond(left, tick);
    icons.release?.();
  }
  const daily = { el, render() { if (el.hidden) got = null; draw(); }, closed() { got = null; } };

  /* ---------------------------------------------------------------- 体力 */
  // Why 钻石 did not buy it: said the same way here and on the shelf of the diamonds.
  const refused = ({ reason, missing }) => (reason === 'gems' ? t`还差 ${missing} 颗钻石` : reason === 'full' ? t('体力是满的，先去开档') : reason === 'limit' ? t('今天吃饱了，明天再来') : t('现在用不上，晚一点再来'));
  const gemPrice = (name, gems, short, go) => { const button = btn(String(gems), { icon: 'gem', off: short && 'soft', name: t`${name}，${gems} 钻石`, go: () => go(button) }); return button; };
  const row = (icon, name, line, act, cls = '') => h('li', { class: cls }, h('i', { class: 'nt-pic' }, icon), h('div', { class: 'nt-text' }, h('b', null, name), line && h('span', null, line)), act);
  const leftToday = (amount, left) => [h('b', { class: 'nt-up' }, amount), h('span', null, LOOK_SHOWN ? t`剩 ${left} 次` : t`今天还有 ${left} 份`)];
  const over = page('is-over ny-stamina'), secondsUntil = ({ have, next, seconds }, count) => (next === null ? 0 : next + Math.max(0, count - have - 1) * seconds);
  let needed = false;
  function snackRow() {
    const left = rules.snacksLeft(getSave(), on.now()), { gives, gems } = STAMINA.snack, name = t('吃点心');
    if (left <= 0) return row(clay('court'), name, t('今天吃饱了，明天再来'), acts(null, 'stamina'), adKey('stamina') ? '' : 'is-over');
    return row(clay('court'), name, leftToday(`+${gives}`, left), acts(gemPrice(name, gems, getSave().gems < gems, (button) => {
      const res = on.buySnack();
      if (res.ok) { sfx('buy'); sparks(over.el, over.el.querySelector('.ny-have'), undefined, 1); return; }
      sfx('error'); shake(button); toast(refused(res));
    }), 'stamina'));
  }
  // not before the player has seen 钻石 (the rule of the pill at the top of the home page)
  const buys = () => getSave().gems > 0 || rules.dailyOpen(getSave(), data);
  function drawStamina() {
    const state = staminaNow(), enough = state.have >= STAMINA.level, full = state.next === null, day = rules.dayOf(on.now());
    const have = h('b'), next = h('span'), bar = progress(state.have, state.max, 'is-green');
    const say = (now) => { have.textContent = String(now.have); next.textContent = now.next === null ? t('满了') : needed && !enough ? t`再等 ${clockText(secondsUntil(now, STAMINA.level))} 就够开一档` : `${t`${clockText(now.next)} 后 +1`} · ${t`${longTime(secondsUntil(now, now.max))}后全满`}`; };
    const tick = () => {
      const now = staminaNow();         // ... and at midnight, when the 点心 of the day are there again
      if ((now.have >= STAMINA.level) !== enough || (now.next === null) !== full || now.max !== state.max || rules.dayOf(on.now()) !== day) { drawStamina(); return; }
      say(now); bar.firstChild.style.width = Math.min(100, (now.have / now.max) * 100) + '%';
    };
    say(state);
    over.put([], null, win(needed && !enough ? t('体力不够开档') : t('体力'), closeSheet, [
      h('div', { class: 'ny-have' }, pic('drum', null), h('div', null, h('p', null, have, h('small', null, `/${state.max}`), next), bar)),
      buys() && h('ul', { class: 'nt-card nt-rows' }, snackRow())], { wide: adKey('stamina') ? 344 : 300, foot: needed && enough && btn(t('够了，回去开档！'), { kind: 'red', cls: 'is-big', go: closeSheet }) }));
    everySecond(have, tick);
  }
  /** need: a level could not be started for lack of stamina */
  const stamina = { el: over.el, render({ need = false } = {}) { needed = !!need; drawStamina(); } };

  /* ---------------------------------------------------------------- 钻石 */
  // Stamina is bought in the window 体力 and nowhere else.
  const shelf = page('is-over ny-gems');
  function goodRow({ id, name, gems, reward, open, short, left, over: gone }) {
    const [[icon, much, what]] = rewardParts(reward);
    if (gone) return row(icon, name, t('今天吃饱了，明天再来'), null, 'is-over');
    return row(icon, name, left === null ? `${what} +${much}` : leftToday(`+${much}`, left), gemPrice(name, gems, short || !open, (button) => {
      const res = on.buyGood(id);
      if (res.ok) { sfx('buy'); toast(res.got.map((gift) => giftTile(data, icons, gift)).map(([, n, word]) => `${word} ${n}`).join(t('、'))); return; }
      sfx('error'); shake(button); toast(refused(res));
    }), open ? '' : 'is-over');
  }
  // 换金币: a few times a day for nothing, then for 钻石 (gems.js SWAP)
  function swapRow(save) {
    const { coins, free, more, gems: cost, short } = plus.gems.swapState(save, on.now()), left = free || more, name = t('换金币');
    if (!left) return row(clay('cash'), name, t('今天换完了，明天再来'), acts(null, 'coins'), adKey('coins') ? '' : 'is-over');
    const act = (button) => { const res = on.swapCoins(); if (res.ok) { sfx('coin'); toast(t`金币 +${big(res.coins)}`); return; } sfx('error'); if (button) shake(button); toast(refused(res)); };
    return row(clay('cash'), name, leftToday(`+${big(coins)}`, left), free ? btn(t('免费'), { kind: 'red', go: () => act(null) }) : acts(gemPrice(name, cost, short, act), 'coins'));
  }
  // 外卖券: two a day, for whoever has the 外卖 (delivery.js ticketShop)
  function ticketRow(save) {
    if (!plus.guard.guardOpen(save, data).open) return null;
    const { gems: cost, left, short } = plus.delivery.ticketShop(save, on.now()), name = t('外卖券');
    if (!left) return row(ticketIcon(), name, t('今天买完了，明天再来'), acts(null, 'ticket'), adKey('ticket') ? '' : 'is-over');
    return row(ticketIcon(), name, leftToday('+1', left), acts(gemPrice(name, cost, short, (button) => {
      const res = on.buyTicket();
      if (res.ok) { sfx('buy'); toast(t`外卖券 +${1}`); return; }
      sfx('error'); shake(button); toast(refused(res));
    }), 'ticket'));
  }
  const gems = {
    el: shelf.el,
    render() {
      const save = getSave(), day = rules.dayOf(on.now()), purse = h('span', { class: 'nt-pill' }, pic('gem', null), big(save.gems));
      shelf.put([], null, win(t('钻石'), closeSheet, [
        purse, h('ul', { class: 'nt-card nt-rows' }, swapRow(save), ticketRow(save), plus.gems.gemGoods(save, data, on.now()).filter(({ id }) => id !== 'stamina').map(goodRow)),
        h('p', { class: 'ny-soon' }, t('买钻石'), h('small', null, t('敬请期待'))),
        h('ul', { class: 'ny-packs' }, plus.gems.GEM_PACKS.map(({ gems: count }) => h('li', { class: 'nt-card' }, h('i', null, clay('gem')), h('b', null, String(count))))),
      ], { wide: 340, about: () => h('p', null, t('每天的任务、每周宝箱、大客人、7 天活动、外卖都会送钻石。')) }));
      everySecond(purse, () => { if (rules.dayOf(on.now()) !== day) gems.render(); });      // midnight: the 体力便当 of the day are there again
    },
  };
  return { daily, stamina, gems };
}
