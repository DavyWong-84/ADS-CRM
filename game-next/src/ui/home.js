// The home page: the shop that is worked on in the middle of its street, presents and letters to its left, 抽卡 and what
// is bought for the shop to its right, the way to the next level under it and one button; below it the shops that earn
// by themselves, and the side games. And the window of one shop (钱箱, 看店, 扩建).
// What a building earns and what is open is asked from the rules (ctx.plus); this file shows it.
import { h, glyph, prefersLessMotion, clamp } from './dom.js';
import { page, top, pill, btn, main, cost, win, heading, progress, pic, face, plus as plusSeat, then, price } from './neat.js';
import { personPicture, facePicture, clay, big, longTime, clockText, everySecond } from './lifeparts.js';
import { stockIcon } from './lifeicons.js';
import { builtStageIds, stageOfLevel, stageAccess, levelOpen, starsIn } from './venues.js';
import { decorSlots, chestSlots, levelNumber } from '../game/growth.js';
import { BAG } from '../game/powers.js';
import { COURT_SHOWN, DELIVERY_SHOWN } from '../upcoming.js';
import { TOWN, GRAND_FROM, shopPicture } from './townplan.js';
import { TRIAL } from '../flags.js';
import { portrait } from './namecard.js';
import { t } from '../lang/lang.js';

const COINS_FLY_MS = 620, COINS_COUNT_MS = 450, MOST_COINS = 12;
const OPENING_AFTER_MS = 450, OPENING_MS = 2600;
const STEPS = 5, BEHIND = 2;             // of the road under the shop: how many stops, how many of them passed
const CONFETTI = ['#E85630', '#FFC942', '#1F8A58', '#7CC7FF', '#FFE8A8'];
const percent = (share) => `${Math.round(share * 1000) / 10}%`;

/** @param {object} ctx as for createMenus, with `dock` */
export function createHome(ctx) {
  const { data, on, sfx, toast, show, closeSheet, getSave, plus, dock } = ctx;
  const { collection, business, daily, hero: heroRules } = plus;
  const stageIds = builtStageIds(data).filter((id) => TOWN.shops[id]);

  const unlockAll = () => ctx.getSettings().unlockAll === true;
  const starsOf = (level) => getSave().stars[level.id] ?? 0;
  const access = (stageId) => stageAccess(data, getSave(), unlockAll(), stageId);
  const shopOf = (stageId) => business.shopState(getSave(), stageId, on.now());

  /** The level to play next: the first open one without a star, then the first without all three, then 不打烊. */
  function nextLevel() {
    const open = stageIds.filter((id) => access(id).open).flatMap((id) => data.STAGES[id].levels.filter((_, i) => levelOpen(getSave(), unlockAll(), data.STAGES[id], i)));
    const level = open.find((one) => starsOf(one) === 0) ?? open.find((one) => starsOf(one) < 3);
    if (level) return level;
    const { stageId } = stageOfLevel(data, open.at(-1).id);
    return collection.endlessOpen(getSave(), stageId, data) ? collection.endlessLevel(stageId, data, on.now()) : open.at(-1);
  }

  /* ----------------------------------------------------- coins on their way */
  // The coin counter of a page. While coins fly to it from a till it still shows the old sum, then it counts up.
  function createPurse(layer) {
    let from = null, landed = 0;          // the sum before the coins came; when the first of them arrived
    const text = h('b'), el = pill('coin', text);
    function render() {
      const now = getSave().coins, part = from === null ? 1 : landed ? Math.min(1, (performance.now() - landed) / COINS_COUNT_MS) : 0;
      if (part >= 1) from = null;
      const shown = from === null ? now : from + (now - from) * part;
      text.textContent = big(shown);
      el.setAttribute('aria-label', t`金币 ${Math.floor(shown)}`);
      if (from !== null && landed) requestAnimationFrame(render);
    }
    function fly(start, amount) {
      const area = layer.getBoundingClientRect(), goal = (el.isConnected ? el : layer).getBoundingClientRect();
      const x = start.left + start.width / 2 - area.left, y = start.top + start.height / 2 - area.top, dx = goal.left + 14 - area.left - x, dy = goal.top + 13 - area.top - y;
      const float = h('b', { class: 'nh-float', style: { left: x + 'px', top: y + start.height / 2 + 18 + 'px' } }, `+${big(amount)}`);
      layer.append(float);
      setTimeout(() => float.remove(), 1500);
      if (prefersLessMotion()) { from = null; render(); return; }
      const count = Math.min(MOST_COINS, 4 + Math.floor(Math.log2(amount + 1)));
      for (let i = 0; i < count; i++) {
        const coin = h('i', { class: 'nh-coin', style: { left: x + 'px', top: y + 'px' } }, clay('coin')), turn = Math.PI * (1 + (i + 0.5) / count), out = 24 + (i % 3) * 11;      // upwards
        layer.append(coin);
        coin.animate([
          { transform: 'translate(-50%, -50%) scale(0.4)' },
          { transform: `translate(-50%, -50%) translate(${Math.cos(turn) * out}px, ${Math.sin(turn) * out}px) scale(1.1)`, offset: 0.35, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
          { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(0.8)` },
        ], { duration: COINS_FLY_MS + i * 35, easing: 'ease-out', fill: 'forwards' });
        setTimeout(() => coin.remove(), COINS_FLY_MS + i * 35);
      }
      setTimeout(() => {
        landed = performance.now();
        render();
        el.animate([{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], { duration: 260, iterations: 2 });
      }, COINS_FLY_MS);
    }
    return { el, render, fly, hold: () => { from = getSave().coins; landed = 0; }, release: () => { from = null; render(); } };
  }

  let emptiedAt = -1e9;      // the second half of a double tap finds an empty till: nothing to say about it
  const nothing = () => { if (performance.now() - emptiedAt < 1500) return; sfx('error'); toast(t('钱箱还是空的，等一下再来收')); };
  // 终身卡: every till at once, coins from each of them.
  function collectEvery() {
    if (!plus.pass.owned(getSave())) { sfx('tap'); show('pass'); return; }
    const starts = tills.map(({ stageId, el }) => [stageId, el.getBoundingClientRect(), shopOf(stageId)?.till ?? 0]);
    purse.hold();
    const res = on.collectAll();
    if (!res.ok) { purse.release(); nothing(); return; }
    emptiedAt = performance.now();
    sfx('coin');
    for (const [stageId, start, much] of starts) if (res.shops.includes(stageId)) purse.fly(start, much);
  }
  // Empties a till; `from` is what was tapped.
  function collectTill(stageId, from, into) {
    const start = from.getBoundingClientRect();
    into.hold();
    const res = on.collectShop(stageId);
    if (!res.ok) { into.release(); nothing(); return; }
    emptiedAt = performance.now();
    sfx('coin');
    into.fly(start, res.coins);
  }

  /* --------------------------------------------------------------------- home */
  const { el, put, column } = page('nt-home'), fx = h('div', { class: 'nh-fx nt-stay' }), purse = createPurse(fx);
  el.append(fx);
  let tills = [], ticks = [], day = null, opening = 0;

  /** The coins that wait in a shop, hanging over it: a tap takes them. */
  function bubble(stageId) {
    const text = h('b'), one = h('button', { class: 'nh-bubble tk-on', type: 'button', onclick: (event) => { event.stopPropagation(); collectTill(stageId, one, purse); } }, pic('coin', null), text);
    const tick = () => { const { till, full } = shopOf(stageId); one.hidden = !till; text.textContent = big(till); one.classList.toggle('is-full', full); one.setAttribute('aria-label', t`${data.STAGES[stageId].name}：收 ${till} 金币`); };
    tick(); ticks.push(tick); tills.push({ stageId, el: one });
    return one;
  }

  // The road under the shop: what has been passed, where one stands, what comes. A tap leads onto the road itself.
  function road(level) {
    const { stageId, stage, index } = stageOfLevel(data, level.id);
    if (level.endless) return h('button', { class: 'nh-road is-endless tk-on', type: 'button', onclick: () => on.toMap(stageId) }, pic('clock'), h('b', null, level.name));
    const first = clamp(index - BEHIND, 0, stage.levels.length - STEPS), ends = new Map([...decorSlots(data, stageId).map((slot) => [slot.levels.at(-1), `assets/decor/${slot.id}-0.webp`]), ...[1, 2].flatMap((part) => chestSlots(data, stageId, part)).map((slot) => [slot.levels.at(-1), 'assets/court/chest.webp'])]);
    return h('button', { class: 'nh-road tk-on', type: 'button', 'aria-label': t('闯关'), onclick: () => on.toMap(stageId) }, stage.levels.slice(first, first + STEPS).map((one, k) => {
      const i = first + k, done = starsOf(one) > 0, now = one === level, gift = !done && !now && ends.get(one);
      return [k > 0 && h('u', { class: starsOf(stage.levels[i - 1]) > 0 ? 'is-done' : '' }), h('span', { class: now ? 'is-now' : done ? 'is-done' : '' }, gift ? h('img', { class: gift.includes('/decor/') ? 'is-round' : '', src: gift, alt: '', draggable: 'false' }) : h('i', null, done && !now && glyph('check')), h('small', null, levelNumber(data, stageId, i)))];
    }));
  }

  const side = (icon, label, go, dot = null) => h('button', { class: 'nh-side__one tk-on', type: 'button', onclick: go }, pic(icon, null), h('span', null, label), dot && h('i', { class: 'nt-dot', role: 'img', 'aria-label': dot }));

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

  // 抽卡, with a lock until the first bag; the dot: the free ones of the day are still there
  function draws(save, free) {
    if (collection.bagOpen(save, data)) return side('cards', t('抽卡'), () => show('draw'), free && t('今天的免费福袋还没抽'));
    const { stageId, index } = stageOfLevel(data, BAG.from), one = side('cards', t('抽卡'), () => { sfx('error'); toast(t`「${t('抽卡')}」` + t`第 ${levelNumber(data, stageId, index)} 关开`); });
    one.classList.add('is-shut');
    return one;
  }

  function lot(stageId) {
    const stage = data.STAGES[stageId], shop = shopOf(stageId), { open, need } = access(stageId);
    const closed = () => { sfx('tap'); toast(t`「${need.name}」` + t`${need.levels} 关` + t('都过了，') + t`就大装修成「${stage.name}」`); };
    return h('div', { class: 'nh-lot' + (shop ? '' : open ? ' is-site' : ' is-shut'), 'data-shop': stageId },
      h('button', { class: 'nh-lot__go tk-on', type: 'button', onclick: () => (shop ? show('venue', { stageId }) : open || !need ? on.toMap(stageId) : closed()) },
        h('img', { src: shopPicture(stageId, shop), alt: '', draggable: 'false' }), h('b', null, !open && !shop && glyph('lock'), stage.name)),
      shop && bubble(stageId));
  }

  function stage(level, low) {
    const save = getSave(), { stageId, stage: here } = stageOfLevel(data, level.id), shop = shopOf(stageId), who = heroRules.figureOf(save) ?? 'chen', stars = starsIn(save, here);
    return h('div', { class: 'nh-stage' + (low ? ' is-low' : '') }, h('i', { class: 'nh-street' }),
      h('div', { class: 'nh-now' }, h('b', null, here.name), stars > 0 && h('span', { role: 'img', 'aria-label': t`${stars} 颗星` }, glyph('star'), String(stars))),
      h('button', { class: 'nh-shop tk-on', type: 'button', 'aria-label': here.name, 'data-shop': stageId, onclick: () => (shop ? show('venue', { stageId }) : on.toMap(stageId)) },
        h('img', { class: 'nh-shop__pic', src: shopPicture(stageId, shop, true), alt: '', draggable: 'false' }), h('img', { class: 'nh-shop__hero', src: personPicture(who, heroRules.wornLook(save, 'outfit')), alt: '', draggable: 'false' })),
      shop && bubble(stageId));
  }

  const staminaText = h('span'), playCost = cost('bolt', daily.STAMINA.level);
  function tickStamina() {
    const { have, max } = daily.staminaState(getSave(), data, on.now());
    staminaText.replaceChildren(String(have), ...(have < max ? [h('small', null, `/${max}`)] : []));
    playCost.classList.toggle('is-short', have < daily.STAMINA.level);
  }

  const home = {
    el,
    render() {
      const save = getSave(), level = nextLevel(), current = stageOfLevel(data, level.id).stageId, begun = Object.values(save.stars).some((count) => count > 0), who = heroRules.figureOf(save) ?? 'chen', mine = heroRules.heroLevel(save);
      const opened = daily.openingState(save, data, on.now()), dailyOpen = daily.dailyOpen(save, data), letters = dailyOpen ? plus.mail.mailState(save, data, on.now()).letters.length : 0;
      const others = stageIds.filter((id) => id !== current), trading = stageIds.filter((id) => shopOf(id)), offered = plus.pass.offered(save, data);
      const court = COURT_SHOWN && plus.foodcourt.courtOpen(save, data) && side('court', plus.foodcourt.COURT.name, () => show('court'));
      const delivery = DELIVERY_SHOWN && plus.delivery.deliveryOpen(save, data, on.now()) && side('delivery', plus.delivery.DELIVERY.name, () => show('delivery'));
      ticks = []; tills = [];
      day = daily.dayOf(on.now());
      purse.render(); tickStamina();
      const inBiz = trading.length > 0;
      put([
        top(null, { left: [
          h('button', { class: 'nh-me tk-on', type: 'button', 'aria-label': t`头家 ${mine.level} 级`, onclick: () => show('card') }, portrait(plus, save, 34), h('span', null, h('b', null, t`${mine.level} 级`), progress(mine.need === null ? 1 : mine.into, mine.need ?? 1, 'is-blue is-thin'))),
          pill('bolt', staminaText, { go: () => show('stamina'), label: t('体力') })],
        right: [(save.gems > 0 || dailyOpen) && pill('gem', save.gems, { go: () => show('gems'), label: t`钻石 ${save.gems}`, more: h('em', null, '+') }), purse.el, h('button', { class: 'nh-gear tk-on', type: 'button', 'aria-label': t('设置'), onclick: () => show('settings') }, clay('gear'))] }),
        h('div', { class: 'nh-side is-left' }, begun && starter(), begun && (dailyOpen || opened.open) && side('gift', t('领奖'), () => show('daily'), (opened.ready || (dailyOpen && daily.dailyWaiting(save, data, on.now()))) && t('有礼物可以拿')), begun && dailyOpen && side('mail', t('邮箱'), () => show('mail'), letters > 0 && t('有信')), delivery),
        h('div', { class: 'nh-side is-right' }, begun && draws(save, opened.ready), begun && offered && member(), begun && side('shop', t('装饰'), () => show('myshop', { stageId: current })), court, TRIAL && side('shard', t('试玩'), () => show('tryout'))),
        stage(level, inBiz),
        h('div', { class: 'nh-go' }, begun && road(level), main(t('开档'), () => show('intro', { level }), { cost: playCost }), !begun && h('i', { class: 'nh-hand' }, glyph('hand'))),
        inBiz && h('div', { class: 'nh-biz' },
          heading(t('我的生意'), h('span', null, t('每小时 '), h('b', null, '+' + big(trading.reduce((sum, id) => sum + shopOf(id).hour, 0)))), offered && btn([!plus.pass.owned(save) && glyph('lock'), t('全部收')], { kind: 'gold', go: collectEvery })),
          h('div', { class: 'nh-lots' }, others.map(lot))),
      ], dock('home'));
    },
    next: nextLevel,
    arrive() { opening = setTimeout(celebrate, OPENING_AFTER_MS); },
    leave() { clearTimeout(opening); fx.replaceChildren(); },
  };
  everySecond(el, () => {
    if (daily.dayOf(on.now()) !== day) { home.render(); return; }     // a new day has its own gift
    tickStamina();
    for (const tick of ticks) tick();
  });

  // Venues that began to trade since the player was here last. A window that lies over the page is read first.
  function celebrate() {
    if (el.parentElement.querySelector('.tk-sheets > :not([hidden])')) { opening = setTimeout(celebrate, OPENING_AFTER_MS); return; }
    const fresh = stageIds.filter((id) => shopOf(id) && on.firstTime('opened:' + id));
    if (!fresh.length) return;
    sfx('win');
    for (const id of fresh) { const at = column.querySelector(`[data-shop="${id}"]`); if (at) cheer(at, t('开张！'), fx); }
  }
  /** Confetti and a word over something that has just become better. */
  function cheer(node, word, layer, ms = OPENING_MS) {
    const box = node.getBoundingClientRect(), area = layer.getBoundingClientRect(), at = { left: `${box.left + box.width / 2 - area.left}px`, top: `${box.top + box.height / 2 - area.top}px` };
    if (!prefersLessMotion()) node.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.92, 0.84)', offset: 0.18 }, { transform: 'scale(1.05, 1.1)', offset: 0.48 }, { transform: 'scale(1)' }], { duration: 560, easing: 'ease-out' });
    const bits = prefersLessMotion() ? [] : Array.from({ length: 22 }, (_, i) => {
      const turn = (i / 22) * Math.PI * 2, out = 46 + ((i * 37) % 54);
      return h('i', { class: 'nh-confetti', style: { ...at, background: CONFETTI[i % CONFETTI.length], '--x': `${(Math.cos(turn) * out).toFixed(0)}px`, '--y': `${(Math.sin(turn) * out - 50).toFixed(0)}px`, '--turn': `${(i * 131) % 720 - 360}deg`, 'animation-delay': `${(i % 5) * 30}ms` } });
    });
    const all = [h('b', { class: 'nh-word', style: at }, word), ...bits];
    layer.append(...all);
    setTimeout(() => all.forEach((one) => one.remove()), ms);
  }

  /* -------------------------------------------------------- the window of one shop */
  const sheet = page('is-over nh-venue'), venueFx = h('div', { class: 'nh-fx nt-stay' }), venuePurse = createPurse(venueFx);
  sheet.column.remove(); sheet.el.append(venueFx);
  let venueTick = null;

  function tillRow(stageId) {
    const sum = h('b'), when = h('span'), fill = progress(0, 1, 'is-thin'), take = btn(t('收钱'), { kind: 'red', go: () => collectTill(stageId, row, venuePurse) });
    const row = h('li', null, h('span', { class: 'nt-pic' }, clay('cash')), h('div', { class: 'nt-text' }, sum, fill, when), take);
    venueTick = () => {
      const shop = shopOf(stageId), holds = business.shopState(getSave(), stageId, on.now() + (shop.fullIn + 1) * 1000).till;     // what will be in it once it is full
      sum.replaceChildren(t('钱箱') + ' ' + big(shop.till), h('small', null, `/ ${big(holds)}`));
      fill.firstElementChild.style.width = `${(1 - shop.fullIn / (shop.hours * 3600)) * 100}%`;
      when.textContent = shop.full ? t('装不下了，快收！') : t`${longTime(shop.fullIn)}后装满`;
      take.disabled = shop.till <= 0;
    };
    venueTick();
    return row;
  }
  function teamRow(stageId, shop) {
    const save = getSave(), { ids, seats, income, hours } = shop.staff, crew = ids.map((id) => save.staff.list.find((one) => one.id === id)).filter(Boolean), go = () => show('staff', { post: stageId });
    return h('li', null, h('span', { class: 'nt-pic' }, clay('staff')),
      h('div', { class: 'nt-text' }, h('b', null, t('看店')), h('span', null, income > 0 ? [t('收入 '), h('b', { class: 'nt-up' }, `+${percent(income)}`)] : t('还没有人'), hours > 0 && t`钱箱 +${hours} 小时`)),
      h('button', { class: 'nh-seats tk-on', type: 'button', 'aria-label': t('安排员工'), onclick: go }, crew.map((one) => face(one, { size: 34 })), crew.length < seats && plusSeat(34)));
  }
  // What the next level of the building brings, and its price or what is still missing.
  function growRow(stageId, shop) {
    const { next } = shop;
    if (!next) return h('li', null, h('span', { class: 'nt-pic' }, clay('shop')), h('div', { class: 'nt-text' }, h('b', null, t('建到顶了')), h('span', null, t('这间店已经是最高级'))), h('span', { class: 'nt-tag is-green' }, glyph('check'), t('满级')));
    const lacks = next.needs.find(({ need, have }) => have < need);
    const act = !next.ready ? btn(t`头家 ${next.hero} 级`, { off: 'soft', go: () => { closeSheet(); ctx.turnTo('hero'); } })
      : !next.staff.ok ? btn(t`要 ${next.staff.need} 位员工`, { go: () => show('staff', { post: stageId }) })
        : lacks ? btn(t('拿建材'), { go: () => { closeSheet(); ctx.turnTo('draw', { kind: 'stock' }); } })
          : price(next.cost, getSave().coins, () => improve(stageId), t('扩建'));
    return h('li', { class: 'nh-grow' }, h('span', { class: 'nt-pic' }, clay('e_roof')),
      h('div', { class: 'nt-text' }, h('b', null, t`扩建到 ${shop.level + 1} 级`), h('span', null, t('每小时 '), then(big(shop.hour), big(next.hour)), next.seat && h('b', { class: 'nt-up' }, t('+1 员工位'))),
        h('span', { class: 'nh-needs' }, next.needs.map(({ id, need, have }) => h('em', { class: have < need ? 'nt-no' : '', 'aria-label': t`${plus.staff.MATERIALS[id].name}：要 ${need}，有 ${have}` }, pic(stockIcon(id)), `${have}/${need}`)))), act);
  }
  function improve(stageId) {
    const before = shopOf(stageId), res = on.improveShop(stageId);
    if (!res.ok) { sfx('error'); toast(res.reason === 'coins' ? t`金币不够，还差 ${big(res.missing)}` : res.reason === 'stock' ? t('建材不够，还不能扩建') : res.reason === 'staff' ? t`要 ${res.need} 位员工看店才能扩建` : t('现在还不能扩建')); return; }
    sfx('buy');
    setTimeout(() => sfx('star'), 260);
    cheer(sheet.el.querySelector('.nh-venue__pic'), before.level < GRAND_FROM && res.level >= GRAND_FROM ? t('大变样！') : t`${res.level} 级！`, venueFx, 1700);
  }
  const venue = {
    el: sheet.el,
    render({ stageId } = {}) {
      const id = data.STAGES[stageId] ? stageId : stageIds[0], stage = data.STAGES[id], shop = shopOf(id);
      if (!shop) { venueTick = null; return; }
      const way = (icon, label, go) => h('button', { class: 'nt-card tk-on', type: 'button', onclick: go }, pic(icon, null), h('span', null, label));
      const over = win(null, closeSheet, [
        h('div', { class: 'nh-venue__head' }, h('img', { class: 'nh-venue__pic', src: shopPicture(id, shop), alt: '', draggable: 'false' }),
          h('div', null, h('h2', null, stage.name, h('span', { class: 'nt-tag is-green' }, t`${shop.level} 级`)), h('p', null, t('每小时 '), pic('coin'), h('b', null, big(shop.hour)), shop.more > 0 && h('b', { class: 'nt-up' }, `+${percent(shop.more)}`)))),
        h('ul', { class: 'nt-card nt-rows' }, tillRow(id), teamRow(id, shop), growRow(id, shop)),
        h('div', { class: 'nh-ways' }, way('map', t('闯关'), () => on.toMap(id)), way('kitchen', t('厨具'), () => { closeSheet(); ctx.turnTo('kitchen', { tab: 'tools', stageId: id }); }), way('e_learn', t('菜谱'), () => { closeSheet(); ctx.turnTo('kitchen', { tab: 'recipes', stageId: id }); }), way('gift', t('装饰'), () => show('myshop', { stageId: id }))),
      ], { low: true });
      const again = !!sheet.el.querySelector(':scope > .nt-dim');
      sheet.el.querySelector(':scope > .nt-dim')?.remove();
      sheet.el.classList.toggle('nt-still', again);
      sheet.el.prepend(over);
      over.querySelector('.nh-venue__head').append(venuePurse.el);
      venuePurse.render();
    },
    closed() { venueFx.replaceChildren(); venueTick = null; sheet.el.querySelector(':scope > .nt-dim')?.remove(); },
  };
  everySecond(venue.el, () => venueTick?.());

  return { home, venue };
}
