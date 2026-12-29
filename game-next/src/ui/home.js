// The home page: the shop that is worked on in the middle of its street, presents, letters and the side games at its sides, and the
// way to the next level under it with one button. The way to the levels is here and nowhere else; what a shop earns and wears is on
// the page 建筑 (building.js).
// What a building earns and what is open is asked from the rules (ctx.plus); this file shows it.
import { h, glyph, prefersLessMotion, clamp } from './dom.js';
import { page, top, pill, coinPill, main, cost, progress, pic, raised, ticked } from './neat.js';
import { personPicture, me, clay, clockText, everySecond, big } from './lifeparts.js';
import { builtStageIds, stageOfLevel, stageAccess, levelOpen, starsIn } from './venues.js';
import { decorSlots, chestSlots, levelNumber } from '../game/growth.js';
import { levelGate } from '../game/save.js';
import { BAG, SHARD_DRAW } from '../game/powers.js';
import { COURT_SHOWN, DELIVERY_SHOWN, FESTS_SHOWN, LOGIN_SHOWN, MIGHT_SHOWN, ORDER_SHOWN, LOOK_SHOWN, MORE_SHOWN, RANK_SHOWN } from '../upcoming.js';
import { moreIcon } from './skillicons.js';
import { TOWN, shopPicture } from './townplan.js';
import { cheer } from './building.js';
import { TRIAL } from '../flags.js';
import { portrait } from './namecard.js';
import { t } from '../lang/lang.js';
import { decorPic } from './decorpic.js';

const OPENING_AFTER_MS = 450, OPENING_MS = 2600;
const PICTURES_AFTER_MS = 1500;      // the pictures of the next level are fetched once the page itself is there
const STEPS = 5, BEHIND = 2;             // of the road under the shop: how many stops, how many of them passed

/** @param {object} ctx as for createMenus, with `dock` */
export function createHome(ctx) {
  const { data, on, sfx, toast, show, getSave, plus, dock } = ctx;
  const { collection, business, daily, hero: heroRules } = plus;
  const stageIds = builtStageIds(data).filter((id) => TOWN.shops[id]);

  const unlockAll = () => ctx.getSettings().unlockAll === true;
  const starsOf = (level) => getSave().stars[level.id] ?? 0;
  const access = (stageId) => stageAccess(data, getSave(), unlockAll(), stageId);
  const shopOf = (stageId) => business.shopState(getSave(), stageId, on.now());

  /** The level to play next: the first open one without a star, then the first without all three, then 不打烊. */
  function nextLevel() {
    const open = stageIds.filter((id) => access(id).open).flatMap((id) => data.STAGES[id].levels.filter((_, i) => levelOpen(getSave(), unlockAll(), data.STAGES[id], i, data)));
    const level = open.find((one) => starsOf(one) === 0) ?? open.find((one) => starsOf(one) < 3);
    if (level) return level;
    const { stageId } = stageOfLevel(data, open.at(-1).id);
    return collection.endlessOpen(getSave(), stageId, data) ? collection.endlessLevel(stageId, data, on.now()) : open.at(-1);
  }

  /* --------------------------------------------------------------------- home */
  const { el, put, column } = page('nt-home'), fx = h('div', { class: 'nh-fx nt-stay' });
  el.append(fx);
  let ticks = [], day = null, opening = 0, fetching = 0;

  /** The first level that nobody but the level of the 头家 keeps shut: { stageId, stage, index, level } or null. */
  function waiting() {
    const save = getSave();
    for (const stageId of stageIds.filter((id) => access(id).open)) { const stage = data.STAGES[stageId], index = stage.levels.findIndex((one) => starsOf(one) === 0), level = index >= 0 && levelGate(save, data, stageId, index); if (index >= 0) return level ? { stageId, stage, index, level } : null; }
    return null;
  }

  // The road under the shop: what has been passed, where one stands, what comes. A tap leads onto the road itself: the one way to the levels.
  function road(level) {
    // the next one waits for the level of the 头家: the road stays, and says so
    const gated = ORDER_SHOWN && (level.endless || starsOf(level) >= 3) ? waiting() : null, { stageId, stage, index } = gated ?? stageOfLevel(data, level.id);
    if (level.endless && !gated) return h('button', { class: 'nh-road is-endless tk-on', type: 'button', onclick: () => on.toMap(stageId) }, pic('clock'), h('b', null, level.name));
    const first = clamp(index - BEHIND, 0, stage.levels.length - STEPS), ends = new Map([...decorSlots(data, stageId).map((slot) => [slot.levels.at(-1), () => decorPic(slot.id, 0, 'is-round')]), ...chestSlots(data, stageId).map((slot) => [slot.levels.at(-1), () => h('img', { src: 'assets/court/chest.webp', alt: '', draggable: 'false' })])]);
    return h('button', { class: 'nh-road tk-on', type: 'button', 'aria-label': t('闯关'), onclick: () => on.toMap(stageId) }, stage.levels.slice(first, first + STEPS).map((one, k) => {
      const i = first + k, done = starsOf(one) > 0, now = gated ? i === index : one === level, gift = !done && !now && ends.get(one);
      return [k > 0 && h('u', { class: starsOf(stage.levels[i - 1]) > 0 ? 'is-done' : '' }), h('span', { class: now ? 'is-now' + (gated ? ' is-shut' : '') : done ? 'is-done' : '' }, gift ? gift() : h('i', null, done && !now ? ticked() : now && gated && glyph('lock')), h('small', null, now && gated ? t`头家 ${gated.level} 级` : levelNumber(data, stageId, i)))];
    }));
  }

  const side = (icon, label, go, dot = null) => h('button', { class: 'nh-side__one tk-on', type: 'button', 'data-side': Array.isArray(icon) ? icon[0] : icon, onclick: go }, pic(Array.isArray(icon) ? icon[1] : icon, null), h('span', null, label), dot && h('i', { class: 'nt-dot', role: 'img', 'aria-label': dot }));

  // 新手礼: the time to the next one under its picture, until the last one is taken
  function starter() {
    const { open, ready } = plus.starter.starterState(getSave(), on.now());
    if (!open) return null;
    const one = side('chest', t('领取'), () => show('starter'), ready && t('有礼物可以拿')), text = one.querySelector('span');
    const tick = () => { const now = plus.starter.starterState(getSave(), on.now()); if (now.ready !== ready) home.render(); else if (!ready) text.textContent = clockText(now.left); };
    one.setAttribute('aria-label', t('新手礼'));
    one.classList.toggle('is-count', !ready);
    if (!ready) { tick(); ticks.push(tick); }
    return one;
  }
  // ... and while a VIP 8 小时卡 runs, how much of it is left
  function member() {
    const save = getSave(), left = plus.cards.trialLeft(save, on.now()), one = side('pass', t('会员卡'), () => show('pass'), !left && save.pass.trials > 0 && t('有卡可以用')), text = one.querySelector('span');
    const tick = () => { const now = plus.cards.trialLeft(getSave(), on.now()); if (!now) home.render(); else text.textContent = clockText(now); };
    if (left) { one.classList.add('is-count'); tick(); ticks.push(tick); }
    return one;
  }

  // 活动: the one that runs, by its name; before the first one begins how long it still takes
  function fest(save) {
    if (!FESTS_SHOWN || !plus.fests.festShown(save, on.now())) return null;
    const { at, begun, left, waiting, owed } = plus.fests.festState(save, on.now()), one = side('fest', begun ? plus.fests.FESTS[at].name : t`还有 ${Math.ceil(left / 86400)} 天`, () => show('fest'), (waiting > 0 || owed > 0 || (MORE_SHOWN && begun && plus.fests.packState(save, on.now()).some(({ ready }) => ready)) || (RANK_SHOWN && save.login.cards > 0)) && t('有礼物可以拿'));
    one.setAttribute('aria-label', t('活动'));
    return one;
  }

  // 抽卡, with a lock until the first bag; the dot: there are tickets to draw with
  const tickets = (save) => [BAG.ticket, SHARD_DRAW.ticket, ...(plus.staff.hireOpen(save) ? Object.values(plus.staff.HIRE).map(({ ticket }) => ticket) : [])].some((id) => plus.staff.stockOf(save, id) > 0);
  function draws(save) {
    if (collection.bagOpen(save, data)) return side('cards', t('抽卡'), () => show('draw'), tickets(save) && t('有券可以抽'));
    const { stageId, index } = stageOfLevel(data, BAG.from), one = side('cards', t('抽卡'), () => { sfx('error'); toast(t`「${t('抽卡')}」` + t`打到 ${levelNumber(data, stageId, index)} 就开`); });
    one.classList.add('is-shut');
    return one;
  }

  // The shop in its street: to be looked at. The 头家 hops when he is touched.
  function stage(level) {
    const save = getSave(), { stageId, stage: here } = stageOfLevel(data, level.id), shop = shopOf(stageId), who = heroRules.figureOf(save) ?? 'chen', stars = starsIn(save, here);
    return h('div', { class: 'nh-stage' }, h('i', { class: 'nh-street' }),
      h('div', { class: 'nh-now' }, h('b', null, here.name), !LOOK_SHOWN && stars > 0 && h('span', { role: 'img', 'aria-label': t`${stars} 颗星` }, glyph('star'), String(stars))),
      h('div', { class: 'nh-shop', 'data-shop': stageId, onclick: (event) => { sfx('tap'); hop(event.currentTarget.querySelector('.nh-shop__hero')); } },
        h('img', { class: 'nh-shop__pic', src: shopPicture(stageId, shop, true), alt: '', draggable: 'false' }), h('img', { class: 'nh-shop__hero', src: personPicture(who, heroRules.wornLook(save, 'outfit')), alt: '', draggable: 'false' })));
  }

  const hop = (node) => { if (!prefersLessMotion()) node.animate([{ translate: '0 0' }, { translate: '0 -16px', scale: '.97 1.04' }, { translate: '0 0', scale: '1.04 .95' }, { translate: '0 0' }], { duration: 420, easing: 'ease-out' }); };

  const staminaText = h('span'), playCost = cost('drum', daily.STAMINA.level);
  function tickStamina() {
    const { have, max } = daily.staminaState(getSave(), data, on.now());
    staminaText.replaceChildren(String(have), ...(have < max ? [h('small', null, `/${max}`)] : []));
    playCost.classList.toggle('is-short', have < daily.STAMINA.level);
  }

  const coinWaits = (save) => { const { open, left } = plus.coinrun.coinState(save, on.now()); return open && left > 0; };
  // Left: what there is to take, the lasting ones first, so that they keep their place when those of the first weeks go. Right: what costs something.
  function sides(save, { begun, dailyOpen, letters, offered }) {
    if (!begun) return [];
    const login = LOGIN_SHOWN && plus.login.loginState(save, on.now());
    if (MORE_SHOWN) return [h('div', { class: 'nh-side is-left' }, dailyOpen && side('daily', t('任务'), () => show('daily'), plus.tasksWaiting(plus, save, data, on.now()) && t('有礼物可以拿')), dailyOpen && side('mail', t('邮箱'), () => show('mail'), letters > 0 && t('有信')), dailyOpen && side(['best', moreIcon('cup')], t('最强榜'), () => show('best')),
      login && !login.over && side('login', t('登录送礼'), () => show('login'), login.ready && t('有礼物可以拿')), starter()),
    h('div', { class: 'nh-side is-right' }, draws(save), fest(save), plus.coinrun.coinState(save, on.now()).open && side(['dailies', 'cash'], t('日常'), () => show('dailies'), coinWaits(save) && t('可以挑战')), offered && member(), TRIAL && side('shard', t('试玩'), () => show('tryout')))];
    return [h('div', { class: 'nh-side is-left' }, dailyOpen && side('gift', t('领奖'), () => show('daily'), daily.dailyWaiting(save, data, on.now()) && t('有礼物可以拿')), dailyOpen && side('mail', t('邮箱'), () => show('mail'), letters > 0 && t('有信')),
      login && !login.over && side('login', t('登录送礼'), () => show('login'), login.ready && t('有礼物可以拿')), starter()),
    h('div', { class: 'nh-side is-right' }, draws(save), fest(save), offered && member(), TRIAL && side('shard', t('试玩'), () => show('tryout')))];
  }

  const home = {
    el,
    render() {
      const save = getSave(), level = nextLevel(), begun = Object.values(save.stars).some((count) => count > 0), who = heroRules.figureOf(save) ?? 'chen', mine = heroRules.heroLevel(save);
      const dailyOpen = daily.dailyOpen(save, data), letters = dailyOpen ? plus.mail.mailState(save, data, on.now()).letters.length : 0;
      const offered = plus.pass.offered(save, data) && (!MORE_SHOWN || save.pass.trials > 0 || plus.pass.owned?.(save) || (stageIds[1] && access(stageIds[1]).open));
      const court = COURT_SHOWN && plus.foodcourt.courtOpen(save, data) && side('court', plus.foodcourt.COURT.name, () => show('court'));
      const delivery = DELIVERY_SHOWN && plus.guard.guardShown(save) && side('delivery', plus.guardData.GUARD.name, () => show('delivery'));
      me.who = who;
      ticks = [];
      day = daily.dayOf(on.now());
      tickStamina();
      put([
        top(null, { left: [
          h('button', { class: 'nh-me tk-on', type: 'button', 'aria-label': t`头家 ${mine.level} 级`, onclick: () => show('card') }, portrait(plus, save, 34), begun && MIGHT_SHOWN && h('span', { class: 'nh-might', role: 'img', 'aria-label': t('战斗力') }, clay('might'), h('b', null, plus.might.mightOf(save, data).total.toLocaleString('en-US'))), h('span', null, h('b', null, t`${mine.level} 级`), progress(mine.need === null ? 1 : mine.into, mine.need ?? 1, 'is-blue is-thin'))),
          pill('drum', staminaText, { go: () => show('stamina'), label: t('体力'), more: MORE_SHOWN && begun && plus.meals.mealsWaiting(save, data, on.now()) ? h('i', { class: 'nt-dot', role: 'img', 'aria-label': t('有饭可以吃') }) : null })],
        right: [(save.gems > 0 || dailyOpen) && pill('gem', save.gems, { go: () => show('gems'), label: t`钻石 ${save.gems}`, more: [h('em', null, '+'), MORE_SHOWN && plus.gemsWaiting(plus, save, on.now()) && h('i', { class: 'nt-dot', role: 'img', 'aria-label': t('有礼物可以拿') })] }), coinPill(save), h('button', { class: 'nh-gear tk-on', type: 'button', 'aria-label': t('设置'), onclick: () => show('settings') }, clay('gear'))] }),
        ...(ORDER_SHOWN ? sides(save, { begun, dailyOpen, letters, offered }) : [h('div', { class: 'nh-side is-left' }, begun && starter(), begun && LOGIN_SHOWN && !plus.login.loginState(save, on.now()).over && side('login', t('登录送礼'), () => show('login'), plus.login.loginState(save, on.now()).ready && t('有礼物可以拿')), begun && dailyOpen && side('gift', t('领奖'), () => show('daily'), daily.dailyWaiting(save, data, on.now()) && t('有礼物可以拿')), begun && dailyOpen && side('mail', t('邮箱'), () => show('mail'), letters > 0 && t('有信')), begun && fest(save), delivery),
        h('div', { class: 'nh-side is-right' }, begun && draws(save), begun && offered && member(), court, TRIAL && side('shard', t('试玩'), () => show('tryout')))]),
        stage(level),
        h('div', { class: 'nh-go' }, begun && road(level), main(ORDER_SHOWN && level.endless ? t('不打烊') : t('开档'), () => show('intro', { level }), { cost: playCost }), ORDER_SHOWN && court && h('div', { class: 'nh-beside is-left' }, court), ORDER_SHOWN && delivery && h('div', { class: 'nh-beside is-right' }, delivery), !begun && h('i', { class: 'nh-hand' }, glyph('hand'))),
      ], dock('home'));
    },
    next: nextLevel,
    arrive() { opening = setTimeout(celebrate, OPENING_AFTER_MS); fetching = setTimeout(() => { const level = nextLevel(); if (level) on.prepare?.(level.id); }, PICTURES_AFTER_MS); },
    leave() { clearTimeout(opening); clearTimeout(fetching); fx.replaceChildren(); },
  };
  everySecond(el, () => {
    if (daily.dayOf(on.now()) !== day) { home.render(); return; }     // a new day has its own gift
    tickStamina();
    for (const tick of ticks) tick();
  });

  // Venues that began to trade since the player was here last. A window that lies over the page is read first.
  function celebrate() {
    if (el.parentElement.querySelector('.tk-sheets > :not([hidden])')) { opening = setTimeout(celebrate, OPENING_AFTER_MS); return; }
    const save = getSave();
    for (const [id, played] of [['delivery', save.guard.fed], ['court', save.court.best]]) { const button = () => el.querySelector(`[data-side="${id}"]`); if (button() && played < 1 && on.firstTime('opened:' + id)) { sfx('win'); cheer(button(), LOOK_SHOWN ? '' : t('开张！'), fx, OPENING_MS); button().classList.add('is-opened'); return; } }      // firstTime draws the page again
    const fresh = stageIds.filter((id) => shopOf(id) && on.firstTime('opened:' + id));      // only now: what is asked for here counts as seen
    if (!fresh.length) return;
    sfx('win');
    if (LOOK_SHOWN) {
      const id = fresh.at(-1), shop = shopOf(id);
      raised(el, { icon: h('img', { src: shopPicture(id, shop), alt: '' }), title: t('开张！'), rows: [[t('每小时'), 0, big(shop.hour)]] });
      cheer(el.querySelector('[data-place="building"]'), '', fx, OPENING_MS);
      return;
    }
    // the shop itself, or the place where it is looked after from now on
    cheer(column.querySelector(`[data-shop="${fresh.at(-1)}"]`) ?? el.querySelector('[data-place="building"]'), t('开张！'), fx, OPENING_MS);
  }
  return { home };
}
