// The home page: the street with the four venues (TOWN), the way into the next level, and the dock
// with everything else; and the sheet of one venue that trades. What a building earns, what is
// open and where a red dot belongs is asked from the rules (ctx.plus); this file shows it.
import { h, glyph, prefersLessMotion } from './dom.js';
import { button, iconButton, sheetBar } from './parts.js';
import { personPicture, facePicture, clay, big, clockText, longTime, everySecond, bar } from './lifeparts.js';
import { homeIcon, staminaIcon, staffIcon, stockIcon, manageIcon, gemIcon, presentIcon, mailIcon, GRADE_COLOURS, passIcon, cashIcon } from './lifeicons.js';
import { bagIcon, coinIcon, lookIcon, picture, shape, flat, line, disc, dot, GOLD, INK } from './skillicons.js';
import { courtIcon } from './court.js';
import { builtStageIds, stageOfLevel, stageAccess, levelOpen } from './venues.js';
import { levelNumber } from '../game/growth.js';
import { cameTo } from '../game/save.js';
import { BRIGHT, COURT_SHOWN, DELIVERY_SHOWN } from '../upcoming.js';
import { redButton, fitted } from './levelpages.js';
import { TOWN } from './townplan.js';
import { TRIAL } from '../flags.js';
import { t } from '../lang/lang.js';

const HERO_FROM = 'hawker-3';           // the level from which on the 头家's page is there
const GRAND_FROM = 11;                 // building level from which the larger picture stands there
const WORTH = 0.25;                    // from this share of its room on a till calls to be emptied
const COINS_FLY_MS = 620, COINS_COUNT_MS = 450, MOST_COINS = 12;
const OPENING_AFTER_MS = 450, OPENING_MS = 3200;
// a cash box with a coin going in
const tillIcon = () => picture('tkl-svg', disc(24, 11, 8.5, GOLD) + shape('M7 18H41A3 3 0 0 1 44 21V41A3 3 0 0 1 41 44H7A3 3 0 0 1 4 41V21A3 3 0 0 1 7 18Z', '#3C73C8', 2.4)
  + flat('M6 27H42V20.5H6Z', '#7FAEEE') + line('M15 22.5H33', INK, 3.4) + shape('M19.5 30.5H28.5V38H19.5Z', GOLD, 2) + dot(24, 34, 1.5, INK));
const CONFETTI = ['#E5342B', '#FFC832', '#1FA67A', '#7CC7FF', '#FFF4DC'];

// in the evening look the buttons carry little clay things (assets/ui)
const art = (name, drawn) => (BRIGHT ? clay(name) : drawn());

/** @param {object} ctx as for createMenus, with `extra` (plusmenus.js) */
export function createHome(ctx) {
  const { data, on, sfx, toast, show, closeSheet, getSave, plus } = ctx;
  const { collection, business, daily, hero: heroRules, powers } = plus;
  const stageIds = builtStageIds(data).filter((id) => TOWN.shops[id]);

  const unlockAll = () => ctx.getSettings().unlockAll === true;
  const starsOf = (level) => getSave().stars[level.id] ?? 0;
  const isOpen = (stageId) => stageAccess(data, getSave(), unlockAll(), stageId).open;
  const numberOf = (levelId) => { const { stageId, index } = stageOfLevel(data, levelId); return levelNumber(data, stageId, index); };
  /** How full a till is, 0 to 1. */
  const filled = (shop) => 1 - shop.fullIn / (shop.hours * 3600);
  const worthIt = (shop) => shop.full || filled(shop) >= WORTH;
  const pictureOf = (stageId, shop) => TOWN.shops[stageId][!shop ? 'site' : shop.level >= GRAND_FROM ? 'grand' : 'open'];

  /** The level to play next: the first open one without a star, then the first without all three, then 不打烊. */
  function nextLevel() {
    const open = stageIds.filter(isOpen).flatMap((id) => data.STAGES[id].levels.filter((_, i) => levelOpen(getSave(), unlockAll(), data.STAGES[id], i)));
    const level = open.find((one) => starsOf(one) === 0) ?? open.find((one) => starsOf(one) < 3);
    if (level) return level;
    const { stageId } = stageOfLevel(data, open.at(-1).id);
    return collection.endlessOpen(getSave(), stageId, data) ? collection.endlessLevel(stageId, data, on.now()) : open.at(-1);
  }

  /* ----------------------------------------------------- coins on their way */
  // The coin counter of a screen. While coins fly to it from a till it still shows the old sum, then it counts up.
  function createPurse(layer) {
    let from = null, landed = 0;          // the sum before the coins came; when the first of them arrived
    const text = h('b'), el = h('div', { class: 'tkh-purse' }, art('coin', coinIcon), text);
    function render() {
      const now = getSave().coins, part = from === null ? 1 : landed ? Math.min(1, (performance.now() - landed) / COINS_COUNT_MS) : 0;
      if (part >= 1) from = null;
      const shown = from === null ? now : from + (now - from) * part;
      text.textContent = big(shown);
      el.setAttribute('aria-label', t`金币 ${Math.floor(shown)}`);
      if (from !== null && landed) requestAnimationFrame(render);
    }
    function fly(start, amount) {
      const area = layer.getBoundingClientRect(), goal = el.firstElementChild.getBoundingClientRect();
      const x = start.left + start.width / 2 - area.left, y = start.top + start.height / 2 - area.top, dx = goal.left + goal.width / 2 - area.left - x, dy = goal.top + goal.height / 2 - area.top - y;
      const float = h('b', { class: 'tkh-float', style: { left: x + 'px', top: y + start.height / 2 + 26 + 'px' } }, `+${big(amount)}`);
      layer.append(float);
      setTimeout(() => float.remove(), 1500);
      if (prefersLessMotion()) { from = null; render(); return; }
      const count = Math.min(MOST_COINS, 4 + Math.floor(Math.log2(amount + 1)));
      for (let i = 0; i < count; i++) {
        const coin = h('i', { class: 'tk-coin tkh-flying', style: { left: x + 'px', top: y + 'px' } }), turn = Math.PI * (1 + (i + 0.5) / count), out = 30 + (i % 3) * 13;      // upwards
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
        el.animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 260, iterations: 2 });
      }, COINS_FLY_MS);
    }
    return { el, render, fly, hold: () => { from = getSave().coins; landed = 0; }, release: () => { from = null; render(); } };
  }

  let emptiedAt = -1e9;      // the second half of a double tap finds an empty till: nothing to say about it
  // 终身卡: every till at once, coins from each of them.
  function collectEvery() {
    const starts = lots.filter(({ stageId }) => business.shopState(getSave(), stageId, on.now())?.till > 0).map(({ stageId, till }) => [stageId, till.getBoundingClientRect(), business.shopState(getSave(), stageId, on.now()).till]);
    purse.hold();
    const res = on.collectAll();
    if (!res.ok) { purse.release(); if (performance.now() - emptiedAt < 1500) return; sfx('error'); toast(t('钱箱还是空的，等一下再来收')); return; }
    emptiedAt = performance.now();
    sfx('coin');
    for (const [stageId, start, much] of starts) if (res.shops.includes(stageId)) purse.fly(start, much);
  }

  // Empties a till; `from` is what was tapped.
  function collectTill(stageId, from, purse) {
    const start = from.getBoundingClientRect();
    purse.hold();
    const res = on.collectShop(stageId);
    if (!res.ok) { purse.release(); if (performance.now() - emptiedAt < 1500) return; sfx('error'); toast(t('钱箱还是空的，等一下再来收')); return; }
    emptiedAt = performance.now();
    sfx('coin');
    purse.fly(start, res.coins);
    if (res.tasks) toast(t`每日任务完成：${daily.TASKS.find(({ id }) => id === res.tasks[0]).text}`);
  }

  /* ------------------------------------------------------------------- dock */
  // What stands at the foot of the page, from left to right. One more thing to offer = one more line:
  // `from`: the level that opens it (null: always there), `dot`: the text of its red dot, or false.
  const kitReady = (save) => collection.openSkills(save, data).some((id) => collection.skillInfo(save, id).ready)
    || (collection.craftOpen(save, data) && collection.openIngredients(save, data).some((id) => collection.materialInfo(save, id).ready));
  const unlocked = (from) => (save) => cameTo(save, from, data);
  // Five and no more: what is done every day, the way into the levels in the middle. What belongs together
  // is one button: 后厨 = 技能, 食材, 菜谱 and 背包 (kitchen.js); 抽卡 = 福袋, 员工 and 建材 (drawsheet.js).
  const DOCK = [
    { id: 'hero', icon: () => art('hat', () => homeIcon('hero')), label: t('头家'), from: HERO_FROM, open: unlocked(HERO_FROM), dot: (save) => (heroRules.freePoints(save) > 0 ? t('有点数可以加') : heroRules.gearReady(save) && t('有东西可以升级')), go: () => show('hero') },
    { id: 'staff', icon: () => art('staff', manageIcon), label: t('员工'), when: t`第 ${levelNumber(data, stageIds[0], plus.balance.LEVELS_IN_VENUE - 1)} 关开`, from: null, open: (save) => Object.keys(save.shops).length > 0, closed: () => t`${data.STAGES[stageIds[0]].name}${plus.balance.LEVELS_IN_VENUE} 关都过了，就能请员工`, dot: (save) => (plus.staff.staffWaiting(save, on.now()) ? t('有人回来了') : plus.staff.mergeable(save).length > 0 && t('可以合成')), go: () => show('staff') },
    { id: 'map', icon: () => art('map', () => homeIcon('map')), label: t('闯关'), from: null, open: () => true, dot: () => false, go: () => on.toMap() },
    { id: 'kitchen', icon: () => art('kitchen', () => homeIcon('album')), label: t('后厨'), from: powers.SKILLS.freeze.from, open: unlocked(powers.SKILLS.freeze.from), dot: (save) => kitReady(save) && t('有东西可以升级'), go: () => show('album') },
    { id: 'draw', icon: () => art('cards', bagIcon), label: t('抽卡'), from: powers.BAG.from, open: (save) => collection.bagOpen(save, data), dot: (save) => daily.openingState(save, data, on.now()).ready && t('今天的免费福袋还没抽'), go: () => show('draw') },
  ];
  const enter = ({ open, from, label, closed, go }) => {
    if (open(getSave())) { go(); return; }
    sfx('error');
    toast(closed ? closed() : t`「${label}」第 ${numberOf(from)} 关起开放`);
  };

  function dockButton(entry) {
    const { id, icon, label, from, open, dot } = entry, save = getSave(), isOpenNow = open(save), waiting = isOpenNow && dot(save), when = !isOpenNow && (entry.when ?? t`第 ${numberOf(from)} 关开`);
    return h('button', { class: `tkh-dock__one is-${id} tk-on` + (isOpenNow ? '' : ' is-closed'), type: 'button', 'aria-label': when ? label + t('，') + when : label, onclick: () => enter(entry) },
      icon(), h('b', null, label),
      when && [h('small', null, when), h('i', { class: 'tkh-dock__lock' }, glyph('lock'))],
      waiting && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': waiting }));
  }

  /* ---------------------------------------------------------------- the street */
  const fx = h('div', { class: 'tkh-fx' }), purse = createPurse(fx);
  const top = h('header', { class: 'tkh-top' }), left = h('nav', { class: 'tkh-side is-left', 'aria-label': t('活动') }), right = h('nav', { class: 'tkh-side is-right', 'aria-label': t('店里') }), foot = h('div', { class: 'tkh-foot' });

  // One venue in the street. Its elements stay the same ones, so that nothing starts over on a redraw.
  function createLot(stageId) {
    const stage = data.STAGES[stageId], state = () => business.shopState(getSave(), stageId, on.now());
    const pic = h('img', { class: 'tkh-lot__pic', alt: '', draggable: 'false' }), life = h('i', { class: 'tkh-lot__life' }, h('i'), h('i'), h('i'));
    const plate = h('span', { class: 'tkh-plate' }), here = h('i', { class: 'tkh-here', hidden: true });      // here: the 头家's face over the shop they work on
    const closed = () => { const { need } = stageAccess(data, getSave(), unlockAll(), stageId); return need && t`「${need.name}」` + t`${need.levels} 关` + t('都过了，') + t`就大装修成「${stage.name}」`; };
    const el = h('button', { class: 'tkh-lot tk-on', type: 'button', onclick: () => (state() ? show('venue', { stageId }) : isOpen(stageId) || !closed() ? on.toMap(stageId) : toast(closed())) }, pic, life, here, plate);
    const amount = h('b'), coin = h('span', { class: 'tkh-till__coin' }, coinIcon(), coinIcon());
    const till = h('button', { class: 'tkh-till tk-on', type: 'button', onclick: () => collectTill(stageId, coin, purse) }, coin, amount, h('i', { class: 'tkh-till__full' }, t('满了')));

    function tick() {
      const shop = state();
      till.hidden = !shop;
      if (!shop) return;
      amount.textContent = shop.till ? big(shop.till) : '';
      till.style.setProperty('--fill', filled(shop).toFixed(3));
      till.classList.toggle('is-ready', worthIt(shop));
      till.classList.toggle('is-full', shop.full);
      till.setAttribute('aria-label', t`${stage.name}：收 ${shop.till} 金币`);
    }
    function render(currentId) {
      const shop = state(), open = isOpen(stageId), have = stage.levels.filter((level) => starsOf(level) > 0).length, source = pictureOf(stageId, shop);
      el.className = 'tkh-lot tk-on ' + (shop ? 'is-trading' : open ? 'is-site' : 'is-locked') + (stageId === currentId ? ' is-current' : '');
      pic.hidden = !open && !shop;
      if (!pic.hidden && pic.getAttribute('src') !== source) pic.src = source;
      plate.replaceChildren(...(shop ? [h('b', null, stage.name), h('em', null, t`${shop.level} 级`)]
        : open ? [h('b', null, stage.name), h('span', { class: 'tkh-plate__done' }, !BRIGHT && bar(have, stage.levels.length), `${have}/${stage.levels.length}`)]
          : [glyph('lock'), h('b', null, BRIGHT ? stage.name : t('未开张'))]));
      here.hidden = !(BRIGHT && !shop && stageId === currentId);
      if (!here.hidden) here.replaceChildren(h('img', { src: facePicture(heroRules.figureOf(getSave()) ?? 'chen'), alt: '', draggable: 'false' }));
      el.setAttribute('aria-label', stage.name + t('，') + (shop ? t`${shop.level} 级` : open ? `${have}/${stage.levels.length}` : t('未开张')));
      tick();
    }
    return { stageId, el, pic, plate, here, till, tick, render, plan: TOWN.shops[stageId] };
  }
  // those further up the street stand behind the others
  const lots = stageIds.map(createLot).sort((a, b) => a.plan.name[1] - b.plan.name[1]);
  const cloud = () => h('i', { class: 'tkh-cloud' }, h('i'), h('i'), h('i'));
  const town = h('div', { class: 'tkh-town' }, h('img', { class: 'tkh-town__pic', src: TOWN.picture, alt: '', draggable: 'false' }), cloud(), cloud(), lots.map((lot) => lot.el), lots.map((lot) => lot.till));
  const street = h('div', { class: 'tkh-street' }, town, left, right);

  /* ------------------------------------------------------------------- layout */
  const px = (el, box) => { for (const [side, value] of Object.entries(box)) el.style.setProperty(side, value.toFixed(1) + 'px'); };
  const inStreet = (el) => { const r = el.getBoundingClientRect(), area = street.getBoundingClientRect(); return { left: r.left - area.left, top: r.top - area.top, right: r.right - area.left, bottom: r.bottom - area.top }; };
  const shared = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

  // The street covers the screen; its shops come to stand between the top bar and the buttons.
  function layout() {
    const { clientWidth: width, clientHeight: height } = street;
    if (!width || !height || !foot.offsetHeight) return;
    const from = inStreet(top).bottom, to = inStreet(foot).top, k = Math.max(width / TOWN.width, height / TOWN.height);
    const [first, last] = TOWN.focus.map((y) => y * k), room = to - from;
    // where there is too little room the feet of the shops show, with their names
    const want = last - first <= room ? from + (room - last + first) / 2 - first : to - last;
    const y = Math.min(0, Math.max(height - TOWN.height * k, want)), x = (width - TOWN.width * k) / 2;
    px(town, { left: x, top: y, width: TOWN.width * k, height: TOWN.height * k });
    for (const { plan, el, plate } of lots) {
      const [left, up, wide, high] = plan.box;
      px(el, { left: left * k, top: up * k, width: wide * k, height: high * k });
      px(plate, { left: (plan.name[0] - left) * k, top: Math.min(plan.name[1] * k, to - y - plate.offsetHeight + (BRIGHT ? -3 : 7)) - up * k });      // never behind the big button
    }
    for (const column of [left, right]) column.style.top = `${from + 8}px`;
    // on a low screen the buttons at the side reach down to a sign: it moves out of their way
    if (BRIGHT) for (const { plan, plate } of lots) {
      const name = inStreet(plate), wide = name.right - name.left;
      const shift = shared(name, inStreet(right)) ? inStreet(right).left - name.right - 3 : shared(name, inStreet(left)) ? inStreet(left).right - name.left + 3 : 0;
      if (shift && name.left + shift > 2 && name.left + shift + wide < width - 2) px(plate, { left: (plan.name[0] - plan.box[0]) * k + shift });
    }
    // the tills hang over the roofs: never under the top bar, never over the name of the shop behind
    const plates = lots.map(({ plate }) => inStreet(plate));
    for (const { plan, till } of lots) {
      const wide = till.offsetWidth, high = till.offsetHeight, left = x + plan.top[0] * k - wide / 2;
      let low = Math.max(y + plan.top[1] * k, from + high + 4);
      for (const name of plates) if (shared(name, { left, right: left + wide, top: low - high, bottom: low })) low = name.bottom + high + 12;
      px(till, { left: plan.top[0] * k, top: low - y });
    }
    // the pin with the face: beside the buttons at the sides, over the roof or the sign it would cover
    for (const { plan, here } of lots) {
      if (here.hidden) continue;
      const [sideL, sideR] = [left, right].map(inStreet), up = plan.box[1] * k + y, box = { left: x + plan.top[0] * k - 27, right: x + plan.top[0] * k + 27, bottom: Math.max(y + plan.top[1] * k, from + 66) };
      box.top = box.bottom - 60;
      const covered = plates.find((name) => shared(name, box));
      if (covered) box.bottom = Math.min(covered.bottom + 66, box.bottom + 40);
      const shift = shared(sideR, box) ? sideR.left - box.right - 2 : shared(sideL, box) ? sideL.right - box.left + 2 : 0;
      px(here, { left: (plan.top[0] - plan.box[0]) * k + shift, top: box.bottom - up });
    }
  }

  /* --------------------------------------------------------------------- home */
  const have = h('b'), nextPoint = h('small'), price = h('span', { class: 'tkh-play__price' }, art('bolt', staminaIcon), h('b', null, String(daily.STAMINA.level)), h('small', null, t('不够')));
  let opening = 0, day = null;

  function levelRing() {
    const { level, into, need } = heroRules.heroLevel(getSave()), entry = DOCK.find(({ id }) => id === 'hero');
    return h('button', { class: 'tkh-level tk-on', type: 'button', style: { '--part': (need ? into / need : 1).toFixed(3) }, 'aria-label': t`头家 ${level} 级`, onclick: () => enter(entry) },
      h('span', { class: 'tkh-level__face' }, heroRules.figureOf(getSave()) ? h('img', { src: BRIGHT ? facePicture(heroRules.figureOf(getSave())) : personPicture(heroRules.figureOf(getSave()), heroRules.wornLook(getSave(), 'outfit')), alt: '', draggable: 'false' }) : homeIcon('hero')), h('b', null, t`${level} 级`));
  }

  function staminaPill() {
    return h('button', { class: 'tkh-stamina tk-on', type: 'button', 'aria-label': t('体力'), onclick: () => show('stamina') },
      art('bolt', staminaIcon), h('span', { class: 'tkh-stamina__text' }, have, nextPoint), h('i', { class: 'tkh-plus' }, '+'));
  }
  // 钻石: there from the day the first of them can be earned
  const gemPill = () => (getSave().gems > 0 || daily.dailyOpen(getSave(), data)) && h('button', { class: 'tkh-gems tk-on', type: 'button', 'aria-label': t`钻石 ${getSave().gems}`, onclick: () => show('gems') },
    art('gem', gemIcon), h('b', null, big(getSave().gems)));
  function tickStamina() {
    const state = daily.staminaState(getSave(), data, on.now());
    have.textContent = `${state.have}/${state.max}`;
    nextPoint.textContent = state.next === null ? t('满了') : t`${clockText(state.next)} 后 +1`;
    price.classList.toggle('is-short', state.have < daily.STAMINA.level);
  }

  function playButton(level) {
    const { stageId, stage, index } = stageOfLevel(data, level.id);
    if (BRIGHT) {
      const words = level.endless ? `${level.name} · ${stage.name}` : t`第 ${levelNumber(data, stageId, index)} 关` + ' · ' + level.name, go = redButton(words, () => show('intro', { level }), price);
      go.classList.add('tkh-go');
      go.firstElementChild.style.setProperty('--letters', fitted(words)['--letters']);
      return go;
    }
    return h('button', { class: 'tkh-play tk-on', type: 'button', onclick: () => show('intro', { level }) },
      h('span', { class: 'tkh-play__go' }, glyph('play')),
      h('span', { class: 'tkh-play__text' }, h('b', null, level.endless ? level.name : t`第 ${levelNumber(data, stageId, index)} 关`), h('span', null, level.endless ? stage.name : level.name)),
      price);
  }

  const sideButton = (icon, label, go, dot = false) => h('button', { class: 'tkh-side__one tk-on', type: 'button', onclick: go }, h('span', null, icon), h('b', null, label), dot && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': dot }));

  const home = {
    el: h('section', { class: 'tk-screen tkh-home' + (BRIGHT ? ' is-dusk' : ''), hidden: true }, street, top, fx, foot),
    render() {
      const save = getSave(), level = nextLevel(), current = stageOfLevel(data, level.id).stageId, begun = Object.values(save.stars).some((count) => count > 0);
      const gems = gemPill();
      top.classList.toggle('has-gems', !!gems);          // four things in the row: they stand closer
      top.replaceChildren(...[levelRing(), staminaPill(), gems, purse.el, iconButton('gear', t('设置'), () => show('settings'), 'tkh-gear')].filter(Boolean));
      if (TRIAL) top.append(h('button', { class: 'tkh-try tk-on', type: 'button', onclick: () => show('tryout') }, h('span', null, t('试玩'))));
      purse.render();
      tickStamina();
      day = daily.dayOf(on.now());
      for (const lot of lots) lot.render(current);
      // whoever has not cooked yet has one thing to press
      // at the left what goes on today, at the right the house itself
      const opened = daily.openingState(save, data, on.now()), letters = plus.mail.mailState(save, data, on.now()).letters.length;
      left.replaceChildren(...(begun ? [
        daily.dailyOpen(save, data) && sideButton(art('daily', () => homeIcon('daily')), t('每日'), () => show('daily'), daily.dailyWaiting(save, data, on.now()) && t('有礼物可以拿')),
        opened.open && sideButton(art('gift', presentIcon), t('开张礼'), () => show('daily', { tab: 'gift' }), opened.ready && t('今天的免费福袋还没抽')),
        DELIVERY_SHOWN && plus.delivery.deliveryOpen(save, data, on.now()) && sideButton(clay('delivery'), plus.delivery.DELIVERY.name, () => show('delivery')),
        daily.dailyOpen(save, data) && sideButton(art('mail', mailIcon), t('邮箱'), () => show('mail'), letters > 0 && t('有信')),
      ].filter(Boolean) : []));
      right.replaceChildren(...(begun ? [
        COURT_SHOWN && plus.foodcourt.courtOpen(save, data) && sideButton(art('court', courtIcon), plus.foodcourt.COURT.name, () => show('court')),
        sideButton(art('shop', () => homeIcon('shop')), t('我的店'), () => show('myshop')),
        collection.regularsOpen(save, data) && sideButton(art('friends', () => homeIcon('friends')), t('熟客'), () => show('friends')),
        plus.pass.offered(save, data) && sideButton(art('pass', passIcon), t('会员卡'), () => show('pass')),
        plus.pass.owned(save) && lots.some(({ stageId }) => save.shops[stageId]) && sideButton(art('cash', cashIcon), t('收钱'), collectEvery),
      ].filter(Boolean) : []));
      foot.replaceChildren(playButton(level), ...(begun ? [] : [h('i', { class: 'tkh-hand' }, glyph('hand'))]), h('nav', { class: 'tkh-dock' }, DOCK.map(dockButton)));
      layout();
    },
    next: nextLevel,
    arrive() { opening = setTimeout(celebrate, OPENING_AFTER_MS); },
    leave() { clearTimeout(opening); fx.replaceChildren(); },
  };
  // when the page is shown (it is drawn before it has a size) or the screen turns
  const sizes = new ResizeObserver(layout);
  for (const el of [street, top, foot]) sizes.observe(el);
  everySecond(home.el, () => {
    if (daily.dayOf(on.now()) !== day) { home.render(); return; }     // a new day has its own gift
    tickStamina();
    for (const lot of lots) lot.tick();
  });

  // Venues that began to trade since the player was here last. A sheet that lies over the street is read first.
  function celebrate() {
    if (home.el.parentElement.querySelector('.tk-sheets > :not([hidden])')) { opening = setTimeout(celebrate, OPENING_AFTER_MS); return; }
    const fresh = lots.filter(({ stageId }) => business.shopState(getSave(), stageId, on.now()) && on.firstTime('opened:' + stageId));
    if (!fresh.length) return;
    sfx('win');
    for (const { el } of fresh) {
      const { left, top: up, right, bottom } = inStreet(el), at = { left: `${(left + right) / 2}px`, top: `${(up + bottom) / 2}px` };
      if (!prefersLessMotion()) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.9, 0.8)', offset: 0.15 }, { transform: 'scale(1.06, 1.14)', offset: 0.45 }, { transform: 'scale(0.98, 0.97)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 620, easing: 'ease-out' });
      const burst = [h('span', { class: 'tkh-opening', style: at }, h('span', { class: 'tk-stamp tk-stamp--big' }, t('开张！'))), ...confetti(at)];
      fx.append(...burst);
      setTimeout(() => burst.forEach((one) => one.remove()), OPENING_MS);
    }
  }

  function confetti(at) {
    if (prefersLessMotion()) return [];
    return Array.from({ length: 26 }, (_, i) => {
      const turn = (i / 26) * Math.PI * 2, out = 60 + ((i * 37) % 70);
      return h('i', { class: 'tkh-confetti', style: { ...at, background: CONFETTI[i % CONFETTI.length], '--x': `${(Math.cos(turn) * out).toFixed(0)}px`, '--y': `${(Math.sin(turn) * out - 70).toFixed(0)}px`, '--turn': `${(i * 131) % 720 - 360}deg`, 'animation-delay': `${(i % 5) * 30}ms` } });
    });
  }

  /* -------------------------------------------------------- one venue that trades */
  const venueFx = h('div', { class: 'tkh-fx' }), venuePurse = createPurse(venueFx);
  let venueTick = null, venueId = null;

  // The building in its place in the street, as large as the window over the cards allows.
  const sceneTown = h('img', { src: TOWN.picture, alt: '', draggable: 'false' }), scenePic = h('img', { class: 'tkh-show__pic', alt: '', draggable: 'false' });
  const scene = h('div', { class: 'tkh-show__scene' }, sceneTown, scenePic);
  function placeScene() {
    const { clientWidth: width, clientHeight: height } = scene;
    if (!width || !height || !venueId) return;
    const [left, up, wide, high] = TOWN.shops[venueId].box, k = Math.max(width / TOWN.width, Math.min(width / wide, height / high));
    const x = Math.min(0, Math.max(width - TOWN.width * k, (width - wide * k) / 2 - left * k)), y = Math.min(0, Math.max(height - TOWN.height * k, (height - high * k) / 2 - up * k));
    px(sceneTown, { left: x, top: y, width: TOWN.width * k, height: TOWN.height * k });
    px(scenePic, { left: x + left * k, top: y + up * k, width: wide * k, height: high * k });
  }
  new ResizeObserver(placeScene).observe(scene);

  function tillCard(stageId) {
    const amount = h('b'), holds = h('span'), when = h('p'), fill = bar(0, 1, 'tkh-tillcard__bar'), full = h('span', { class: 'tk-stamp tk-stamp--big' }, t('满了')), coin = h('span', { class: 'tkh-till__coin' }, coinIcon(), coinIcon());
    const take = button(t('收钱'), { variant: 'red', onclick: () => collectTill(stageId, coin, venuePurse) });
    const el = h('div', { class: 'tkh-card tkh-tillcard' }, coin,
      h('div', { class: 'tkh-tillcard__text' }, h('p', { class: 'tkh-tillcard__sum' }, amount, holds), fill, when), full, take);
    function tick() {
      const shop = business.shopState(getSave(), stageId, on.now()), part = filled(shop);
      amount.textContent = big(shop.till);
      holds.textContent = `/ ${big(business.shopState(getSave(), stageId, on.now() + (shop.fullIn + 1) * 1000).till)}`;     // what will be in it once it is full
      coin.style.setProperty('--fill', part.toFixed(3));
      fill.firstElementChild.style.width = `${part * 100}%`;
      when.textContent = shop.full ? t('装不下了，快收！') : t`${longTime(shop.fullIn)}后装满`;
      el.classList.toggle('is-full', shop.full);
      take.disabled = shop.till <= 0;
    }
    tick();
    return { el, tick };
  }

  // What the next level of the building brings, and its price or what is still missing.
  function improveCard(stageId, shop) {
    const { next } = shop, short = next && next.cost - getSave().coins;
    if (!next) return h('div', { class: 'tkh-card tkh-top-card' }, h('span', { class: 'tk-stamp tk-stamp--big' }, t('建到顶了')), h('p', null, t('这间店已经是最高级，天天帮你赚钱。')));
    const gain = (icon, label, now, then) => h('div', { class: 'tkh-gain' }, icon, h('small', null, label), h('b', null, now, then && [glyph('next'), h('em', null, then)]));
    return h('div', { class: 'tkh-card tkh-improve' },
      h('h3', null, t`扩建到 ${shop.level + 1} 级`),
      h('div', { class: 'tkh-gains' },
        gain(coinIcon(), t('每小时'), big(shop.hour), big(next.hour)),
        gain(tillIcon(), t('钱箱能装'), next.hours === shop.hours ? t`${shop.hours} 小时` : shop.hours, next.hours === shop.hours ? null : t`${next.hours} 小时`)),
      h('div', { class: 'tkh-stockrow' }, next.needs.map(({ id, need, have }) => h('span', { class: 'tkh-stockneed' + (have < need ? ' is-short' : ''), 'aria-label': t`${plus.staff.MATERIALS[id].name}：要 ${need}，有 ${have}` }, stockIcon(id), `${have}/${need}`)),
        next.seat && h('span', { class: 'tkh-stockneed' }, homeIcon('hero'), t('多 1 个员工位'))),
      !next.ready ? null
        : !next.staff.ok ? h('button', { class: 'tkh-needs tk-on', type: 'button', onclick: () => show('staff', { tab: 'team', post: stageId }) }, manageIcon(), h('span', null, h('b', null, t`要 ${next.staff.need} 位员工看店才能扩建`), h('small', null, t`现在 ${next.staff.have} 位，点这里安排`)), glyph('next'))
        : !next.stocked ? h('button', { class: 'tkh-needs tk-on', type: 'button', onclick: () => show('draw', { kind: 'stock' }) }, stockIcon(next.needs.find(({ need, have }) => have < need).id), h('span', null, h('b', null, t('建材不够，还不能扩建')), h('small', null, t('点这里买建材包，派工也能拿到'))), glyph('next'))
        : null,
      next.ready && next.staff.ok && next.stocked
        ? h('button', { class: 'tk-btn tk-btn--yellow tkh-build tk-on' + (short > 0 ? ' is-short' : ''), type: 'button', onclick: () => improve(stageId) }, h('span', null, t('扩建')), coinIcon(), h('b', null, big(next.cost)), short > 0 && h('small', null, t`还差 ${big(short)}`))
        : next.ready ? null : h('button', { class: 'tkh-needs tk-on', type: 'button', onclick: () => show('hero') }, homeIcon('hero'), h('span', null, h('b', null, t`头家 ${next.hero} 级才能扩建`), h('small', null, t`现在 ${heroRules.heroLevel(getSave()).level} 级，多闯关就会升`)), glyph('lock')));
  }
  // Who minds the venue: its seats, and what they add.
  function teamCard(stageId, shop) {
    const save = getSave(), { ids, seats, income, hours } = shop.staff, add = [income > 0 && t`每小时 +${percent(income)}`, hours > 0 && t`钱箱 +${hours} 小时`].filter(Boolean).join(t('，'));
    return h('div', { class: 'tkh-card tkh-team' },
      h('h3', null, t`看店的员工 ${ids.length}/${seats}`, add && h('small', null, add)),
      h('div', { class: 'tkh-team__seats' }, Array.from({ length: seats }, (_, i) => {
        const one = save.staff.list.find(({ id }) => id === ids[i]);
        return one ? h('span', { class: 'tkh-team__seat', style: { '--grade': GRADE_COLOURS[one.grade] } }, staffIcon(one), h('i', { class: 'tkm-letter' }, plus.staff.GRADES[one.grade].letter)) : h('span', { class: 'tkh-team__seat is-free' }, '+');
      })),
      button(t('安排'), { variant: 'paper', cls: 'tk-btn--small', onclick: () => show('staff', { tab: 'team', post: ids.length < seats ? stageId : undefined }) }));
  }
  function improve(stageId) {
    const before = business.shopState(getSave(), stageId, on.now()), res = on.improveShop(stageId);
    if (!res.ok) { sfx('error'); toast(res.reason === 'coins' ? t`金币不够，还差 ${big(res.missing)}` : res.reason === 'stock' ? t('建材不够，还不能扩建') : res.reason === 'staff' ? t`要 ${res.need} 位员工看店才能扩建` : t('现在还不能扩建')); return; }
    sfx('buy');
    setTimeout(() => sfx('star'), 260);
    // the sheet was drawn anew by now, with the building as it is
    const pic = scenePic, at = scene.getBoundingClientRect(), area = venueFx.getBoundingClientRect(), centre = { left: `${at.left + at.width / 2 - area.left}px`, top: `${at.top + at.height / 2 - area.top}px` };
    if (!prefersLessMotion()) pic.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.94, 0.86)', offset: 0.2 }, { transform: 'scale(1.05, 1.12)', offset: 0.5 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
    const cheer = [h('span', { class: 'tkh-opening', style: centre }, h('span', { class: 'tk-stamp tk-stamp--big' }, before.level < GRAND_FROM && res.level >= GRAND_FROM ? t('大变样！') : t`${res.level} 级！`)), ...confetti(centre)];
    venueFx.append(...cheer);
    setTimeout(() => cheer.forEach((one) => one.remove()), 1700);
  }

  const venueBody = h('div', { class: 'tkh-venue__body' });
  const venue = {
    el: h('section', { class: 'tk-sheet tkh-venue', hidden: true }, venueBody, venueFx),
    render({ stageId } = {}) {
      const id = data.STAGES[stageId] ? stageId : stageIds[0];
      if (id !== venueId) venueFx.replaceChildren();       // what still flies belongs to the venue before
      venueId = id;
      const stage = data.STAGES[id], shop = business.shopState(getSave(), id, on.now()), till = shop && tillCard(id);
      venueTick = till && till.tick;
      venueBody.replaceChildren(
        sheetBar(stage.name, closeSheet, venuePurse.el),
        h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tkh-venue__col' },
          h('div', { class: 'tkh-show' + (shop ? '' : ' is-site') }, scene,
            shop && h('div', { class: 'tkh-show__level' }, h('b', null, t`${shop.level} 级`), bar(shop.level, shop.max), h('small', null, t`最高 ${shop.max} 级`)),
            shop && h('div', { class: 'tkh-show__hour' }, coinIcon(), h('p', null, h('b', null, big(shop.hour)), h('small', null, t('每小时'))),
              shop.more > 0 && h('span', { class: 'tkh-show__more', 'aria-label': t`头家的衣服多赚 ${percent(shop.more)}` }, lookIcon(heroRules.wornLook(getSave(), 'outfit')), `+${percent(shop.more)}`))),
          till ? till.el : h('p', { class: 'tkh-card' }, t`这里的 ${plus.balance.LEVELS_IN_VENUE} 关都过了，这间店才开张，自己做生意。`),
          shop && teamCard(id, shop),
          shop && improveCard(id, shop),
          h('div', { class: 'tkh-ways' },
            button(t('去闯关'), { variant: 'paper', icon: 'map', cls: 'tk-btn--small', onclick: () => on.toMap(id) }),
            button(t('升级厨房'), { variant: 'paper', icon: 'upgrade', cls: 'tk-btn--small', onclick: () => on.openShop(id) })))));
      if (scenePic.getAttribute('src') !== pictureOf(id, shop)) scenePic.src = pictureOf(id, shop);
      placeScene();
      venuePurse.render();
    },
    closed() { venueFx.replaceChildren(); },
  };
  const percent = (share) => `${Math.round(share * 1000) / 10}%`;
  everySecond(venue.el, () => venueTick?.());

  return { home, venue };
}
