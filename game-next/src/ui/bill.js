// After a level: one window over the kitchen, with the 头家 looking over its edge. The stars, what was taken, what
// was got, one thing that would help, and the way on. The same window tells of a 不打烊 and of a run in the 美食中心.
import { h, glyph, rm, prefersLessMotion } from './dom.js';
import { page, goBack, btn, main, progress, pic } from './neat.js';
import { giftTile } from './got.js';
import { clay } from './lifeparts.js';
import { mergeGifts } from '../game/codes.js';
import { stageOfLevel, levelGate } from './venues.js';
import { packetIcon } from './skillicons.js';
import { BOSSES } from '../game/boss.js';
import { bossPic } from './bosspic.js';
import { levelNumber } from '../game/growth.js';
import { upgradesOn, nextStep } from '../game/save.js';
import { DECOR_NAMES } from '../art/front/names.js';
import { VERSION_NAMES } from '../game/growth.js';
import { t } from '../lang/lang.js';
import { LOOK_SHOWN, MORE_SHOWN, ORDER_SHOWN } from '../upcoming.js';

const STAR_FIRST_MS = 550, STAR_EVERY_MS = 420, COINS_AT_MS = 350, XP_AT_MS = 1500, XP_FULL_MS = 700;

/** A number that runs up to its value. */
export function countUp(el, to, text = (n) => `+${n}`, ms = 750) {
  if (prefersLessMotion() || to <= 0) { el.textContent = text(to); return; }
  const from = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - from) / ms);
    el.textContent = text(Math.round(to * (1 - (1 - k) ** 3)));
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * @param {object} ctx  see createMenus (menus.js)
 * @param {object} of   stageIds, accessOf, starsOf, goTo(stageId), played(stageId)
 */
export function createBill(ctx, of) {
  const { data, icons, on, plus, getSave, show, sfx } = ctx, { hero, foodcourt } = plus, { ENDLESS } = plus.powers;
  const { el, put } = page('nx-bill');
  let timers = [], tip = null;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  /* ------------------------------------------------------- what was got */
  const tile = ([picture, much, name], more = null) => h('li', null, h('i', null, picture), h('b', null, much), h('small', null, name), more);
  function coinTile(coins) {
    const out = tile([pic('coin', null), '+0', t('金币')]);
    later(() => { if (coins > 0) sfx('coin'); countUp(out.querySelector('b'), coins); }, COINS_AT_MS);
    return out;
  }
  // The experience: its bar stands where it stood before the level and fills before the player's eyes; at a new
  // level it runs full and the whole screen cheers (ui.js levelUp).
  function xpTile(gained) {
    if (!gained) return null;
    const save = getSave(), after = hero.heroLevel(save), before = hero.heroLevel({ hero: { xp: Math.max(0, save.hero.xp - gained.xp) } });
    const share = ({ into, need }) => `${need ? Math.min(100, (into / need) * 100) : 100}%`;
    const bar = progress(0, 1, 'is-blue is-thin'), fill = bar.firstChild, out = tile([pic('hat', null), '+0', t`头家 ${before.level} 级`], bar);
    fill.style.width = share(before);
    later(() => {
      out.classList.add('is-gaining'); sfx('xp');
      countUp(out.querySelector('b'), gained.xp);
      if (after.level === before.level) { fill.style.width = share(after); return; }
      fill.style.width = '100%';
      later(() => {
        out.querySelector('small').textContent = t`头家 ${after.level} 级`;
        fill.style.transition = 'none'; fill.style.width = '0%'; void fill.offsetWidth; fill.style.transition = ''; fill.style.width = share(after);
        ctx.levelUp(after.level, gained.points);
      }, XP_FULL_MS);
    }, XP_AT_MS);
    return out;
  }
  const thingsOf = (gifts, gained) => [...(gifts ?? []).filter(({ kind }) => !['money', 'use'].includes(kind)), ...(gained?.guest?.gems ? [{ kind: 'gems', count: gained.guest.gems }] : []), ...(gained?.chest?.gifts ?? []), ...(gained?.presents ?? [])];
  /** All the coins in one tile: the takings and what lay in a chest. */
  const coinsOf = (coins, gifts, gained) => coinTile(coins + (LOOK_SHOWN ? thingsOf(gifts, gained).reduce((sum, { kind, amount }) => sum + (kind === 'coins' ? amount : 0), 0) : 0));
  /** The red packets, the chest of three levels, the 钻石 of a big guest, what came with a thing that opened. */
  function giftTiles(gifts, gained) {
    const tips = (gifts ?? []).filter(({ kind }) => kind === 'money').reduce((sum, { amount }) => sum + amount, 0);
    const things = thingsOf(gifts, gained).filter(({ kind }) => !LOOK_SHOWN || kind !== 'coins');
    return [tips > 0 && tile([packetIcon(), rm(tips, 0), t('红包')]), ...mergeGifts(things).map((gift) => tile(giftTile(data, icons, gift)))];
  }
  /** The big guest: content, with the cards he leaves; or gone, with what that took off the takings. */
  function bossRow(guest) {
    if (!guest) return null;
    const { who, won, left, taken, gift } = guest, card = gift && giftTile(data, icons, gift);
    return h('div', { class: 'nx-boss' + (won ? '' : ' is-gone') }, bossPic(who, won ? 'joy' : 'mad'), h('div', null, h('b', null, BOSSES[who].name), h('span', null, won ? t`吃得满意 ${Math.round(left * 100)}%` : t('等不及，走了'))),
      won ? card && h('p', null, h('i', null, card[0]), h('b', null, card[1]), h('small', null, gift.kind === 'card' ? t`${card[2]}卡` : t`${card[2]}碎片`)) : taken > 0 && h('em', null, `−${rm(taken, 0)}`));
  }
  /** A page of 阿嬷's recipe book (game/grandma.js). */
  const pageTile = (page) => page && tile([clay('page'), `${page.have}/${page.need}`, t('古早菜谱')]);
  const decorTile = (decor) => decor && tile([h('img', { src: `assets/decor/${decor.id}-${decor.to}.webp`, alt: '' }), VERSION_NAMES[decor.to], DECOR_NAMES[decor.id].kind]);
  const notes = (gained) => [gained?.tasks.length > 0 && h('span', { class: 'nt-tag is-green' }, glyph('check'), MORE_SHOWN ? t`完成 ${gained.tasks.length} 个任务` : t`每日任务 ${gained.tasks.length} 个`), ...(gained?.opened ?? []).map((id) => h('span', { class: 'nt-tag is-star' }, t`「${data.STAGES[id].name}」开张了！`)), ...(gained?.places ?? []).map((name) => h('span', { class: 'nt-tag is-star' }, t`「${name}」开张了！`))];

  /* ------------------------------------------------- one thing that helps */
  function tipRow({ stageId, bought = false }) {
    const save = getSave(), one = upgradesOn(save, stageId, data).map((up) => ({ ...up, next: nextStep(save, stageId, up, data) })).find(({ next }) => next?.open && !next.spare && next.cost <= save.coins);
    if (bought) return h('div', { class: 'nx-tip is-done' }, h('span', null, t('升级好了')), h('u', null, glyph('check')));
    return one ? h('div', { class: 'nx-tip' }, pic('kitchen', null), h('span', null, t`${one.name}可以升级`), btn(String(one.next.cost), { kind: 'gold', icon: 'coin', name: t`升级「${one.name}」，${one.next.cost} 金币`, go: () => { tip.bought = true; on.buy(stageId, one.id); } })) : null;
  }

  /* ----------------------------------------------------------- the window */
  function sheet({ stars = null, name, why = null, amount, unit = null, best = false, bar = null, near = null, facts, boss = null, got, notes: lines = [], tip: helps = null, foot, happy, house = true }) {
    const stamps = stars === null ? null : [0, 1, 2].map((i) => h('i', { class: 'nx-star' }, glyph('star')));
    stamps?.slice(0, stars).forEach((stamp, i) => later(() => { stamp.classList.add('is-on'); sfx('star'); }, STAR_FIRST_MS + i * STAR_EVERY_MS));
    const sum = h('b', null, typeof amount === 'number' ? rm(0, 0) : amount), told = lines.filter(Boolean), helpEl = helps && tipRow(helps);
    if (typeof amount === 'number') later(() => countUp(sum, amount, (n) => rm(n, 0), 900), 120);
    tip = helpEl && { ...helps, el: helpEl };
    put([], null, h('div', { class: 'nx-hold' }, h('div', { class: 'nx-win nt-win' },
      h('img', { class: 'nx-hero', src: `assets/scenes/hero-${hero.figureOf(getSave()) ?? 'chen'}-${happy ? 'good' : 'try'}.webp`, alt: '', draggable: 'false' }),
      h('div', { class: 'nx-paper' },
        stamps && h('div', { class: 'nx-stars' }, stamps),
        h('p', { class: 'nx-name' }, name), why && h('p', { class: 'nx-why' }, why), h('p', { class: 'nx-sum' }, sum, unit, best && h('span', { class: 'nt-tag is-red' }, t('新纪录'))),
        bar && progress(bar[0], bar[1]), near && h('p', { class: 'nx-near' }, near),
        h('div', { class: 'nt-card nx-facts' }, facts.map(([value, label, bad]) => h('div', { class: bad ? 'is-bad' : '' }, h('b', null, String(value)), h('span', null, label)))),
        boss, h('ul', { class: 'nx-got' }, got.flat().filter(Boolean)),
        told.length > 0 && h('div', { class: 'nx-notes' }, told),
        helpEl)), h('div', { class: 'nt-foot nx-foot' }, foot), house && goBack(() => on.toHome(), { label: t('主页'), icon: 'home' })));
  }
  const again = (label = t('再来')) => btn(label, { cls: 'is-big', go: () => on.retry() });

  function ofLevel({ level, result: run, reward, gifts, news, gained }) {
    const { stageId, stage, index } = stageOfLevel(data, level.id), nextLevel = stage.levels[index + 1], nextVenue = of.stageIds[of.stageIds.indexOf(stageId) + 1];
    of.played(stageId);
    const passed = run.stars >= 1 || of.starsOf(level.id) >= 1, gate = nextLevel && passed ? levelGate(getSave(), data, stageId, index + 1) : 0, canGoOn = nextLevel && passed && !gate, moveOn = !nextLevel && nextVenue && of.accessOf(nextVenue).open ? nextVenue : null, goal = level.stars[run.stars];
    // after the very first level he sees the page of the house for the first time
    const first = !ORDER_SHOWN && canGoOn && stageId === of.stageIds[0] && index === 0 && Object.values(getSave().stars).filter((n) => n > 0).length === 1;
    const onward = first ? { label: t('回主页'), go: () => on.toHome() } : canGoOn ? { label: t('下一关'), go: () => on.next() } : moveOn ? { label: t`进${data.STAGES[moveOn].name}`, go: () => of.goTo(moveOn) } : { label: t('再来一次'), go: () => on.retry() };
    // the shop has grown into the next one: he sees that first
    const go = news?.grown ? () => show('reward', { news: { decor: null, grown: news.grown }, onward: { ...onward, map: () => on.toMap() } }) : onward.go;
    sheet({ stars: run.stars, happy: run.stars > 0, name: `${levelNumber(data, stageId, index)} ${level.name}`, amount: Math.round(run.money), best: reward.newBest && reward.hadBest,
      bar: goal !== undefined && [run.money, goal], near: goal !== undefined && [t`再 ${rm(Math.max(1, Math.ceil(goal - run.money)), 0)} 就一颗星`, t`再 ${rm(Math.max(1, Math.ceil(goal - run.money)), 0)} 就两颗星`, t`再 ${rm(Math.max(1, Math.ceil(goal - run.money)), 0)} 就三颗星`][run.stars],
      facts: [[run.served, t('上菜')], [run.lost, t('跑掉'), run.lost > 0], [run.burnt, t('烧焦'), run.burnt > 0]],
      boss: bossRow(gained?.guest), got: [coinsOf(reward.coins, gifts, gained), xpTile(gained), pageTile(gained?.page), decorTile(news?.decor), giftTiles(gifts, gained)], notes: [gate > 0 && h('span', { class: 'nt-tag is-star' }, glyph('lock'), t`头家 ${gate} 级，就开 ${levelNumber(data, stageId, index + 1)}`), ...notes(gained)],
      tip: goal === undefined ? null : { stageId }, foot: gained?.page?.came ? [btn(onward.label, { cls: 'is-big', go }), main(t('去见阿嬷'), () => ctx.turnTo('staff', { ama: true }))] : [(canGoOn || moveOn) && again(), main(onward.label, go)] });
  }
  function ofEndless({ level, result: run, reward, gifts, gained }) {
    const stageId = level.id.replace(/-endless$/, ''), time = Math.round(run.time), before = reward.before.money;
    of.played(stageId);
    sheet({ happy: run.served > 0, name: `${data.STAGES[stageId].name} · ${ENDLESS.name}`, amount: Math.round(run.money), best: reward.newBest,
      bar: before > 0 && !reward.newBest && [run.money, before], near: before > 0 && !reward.newBest && t`离纪录还差 ${rm(Math.max(1, before - Math.round(run.money)), 0)}`,
      facts: [[`${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`, t('撑了')], [run.served, t('上菜')], [run.perfects, t('刚刚好')]],
      got: [coinsOf(reward.coins, gifts, gained), xpTile(gained), giftTiles(gifts, gained)], notes: notes(gained), foot: main(t('再来一次'), () => on.retry()) });
  }
  function ofCourt({ level, result: run, reward, gifts, gained }) {
    const { floor, before, newBest, got, today } = reward, save = getSave(), next = foodcourt.nextReward(save, data), reached = Math.floor(floor / foodcourt.COURT.every) * foodcourt.COURT.every;
    const over = LOOK_SHOWN && run.lost >= level.endless.strikes && t`${run.lost} 位客人等不及跑掉，收摊了`;
    sheet({ happy: floor > 0, name: level.today ? t('今日菜单') : foodcourt.COURT.name, why: over, amount: String(floor), unit: h('small', null, t('层')), best: newBest,
      bar: [save.court.best, next.floor], near: t`第 ${next.floor} 层有宝箱`,
      facts: [[before > 0 ? before : '—', t('以前最高')], [run.served, t('上菜')], [rm(run.money, 0), t('收入')]],
      got: [coinsOf(reward.coins, [...got, ...today, ...(gifts ?? [])], gained), xpTile(gained), giftTiles([...got, ...today, ...(gifts ?? [])], gained)], notes: [got.length > 0 && h('span', { class: 'nt-tag is-star' }, t`第一次到第 ${reached} 层`), ...notes(gained)],
      foot: [btn(t('换菜单'), { cls: 'is-big', go: () => on.toCourt() }), main(t('再来一次'), () => on.retry())] });
  }

  return {
    el,
    render(params) {
      this.leave();
      const { level } = params, room = level.court ? 'court' : level.id.split('-')[0];
      el.style.setProperty('--room', `url("${new URL('assets/kitchen/' + (room === 'hawker' ? 'street' : 'room-' + room) + '.webp', document.baseURI).href}")`);
      (level.court ? ofCourt : level.endless ? ofEndless : ofLevel)(params);
    },
    // left: what has not happened yet stays quiet
    leave() { timers.forEach(clearTimeout); timers = []; },
    // the bill is not drawn anew when the save changes (its stars would come again): only what may be bought on it
    saveChanged() { if (!tip?.el.isConnected) return; const fresh = tipRow(tip); if (fresh) { tip.el.replaceWith(fresh); tip.el = fresh; } else tip.el.remove(); },
  };
}
