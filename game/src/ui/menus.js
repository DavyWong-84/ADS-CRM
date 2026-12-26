// Every screen that is not the in-level HUD: title, map, level intro, pause, result bill,
// upgrade shop, recipe book, the how-to-play guide and the settings sheet. Each screen is
// { el, render(params) }; render() rebuilds the screen from the current save, so the shell
// (ui.js) can simply call it again whenever the save changes.
//
// The game has several venues (stages). The map remembers which one it is showing; the
// shop, the recipe book and the guide open on that venue unless they are given another.
import { h, glyph, rm } from './dom.js';
import { variantIngredients, ingredientName, nameTag, ingredientIcon, dishIcon, plainDish } from './dishes.js';
import { button, iconButton, coins, stars, sheetBar } from './parts.js';
import { builtStageIds, stageOfLevel, starsIn, stageAccess, levelOpen, canAffordUpgrade, shiftWord, priceBonus, homeStageId } from './venues.js';
import { decorSlots, levelNumber } from '../game/growth.js';
import { createMyShop } from './myshop.js';
import { DECOR_NAMES } from '../art/front/names.js';
import { createHelp } from './help.js';

const TITLE = '头家来一碟';
const STAR_STAMP_FIRST_MS = 550;   // pause before the first star is stamped on the bill
const STAR_STAMP_EVERY_MS = 420;

// What one level of an upgrade gives, as a short tag. Multipliers read as percentages.
const percent = (mul) => Math.round(Math.abs(mul - 1) * 100) + '%';
const EFFECT_TAG = {
  holds: (n) => `保温架 +${n}`,
  cookMul: (mul) => `快 ${percent(mul)}`,
  doneWindowMul: (mul) => `耐放 +${percent(mul)}`,
  patienceMul: (mul) => `耐心 +${percent(mul)}`,
  tipMul: (mul) => `小费 +${percent(mul)}`,
  feverTime: (secs) => `镬气全开 +${secs} 秒`,
};

// RM2 for whole amounts, RM0.80 otherwise.
const tidyRm = (amount) => rm(amount, Number.isInteger(amount) ? 0 : 2);

/**
 * @param {object} ctx
 *   data, icons, on            as given to createUI
 *   getSave() / getSettings()  current save and settings
 *   setSetting(key, value)     change a setting (updates the UI and tells main.js)
 *   show(screen, params)       the shell's show()
 *   closeSheet()               close the sheet on top
 *   toast(text)
 *   sfx(name)                  play a UI sound if audio is available
 *   trial, giftLabel           the parts only the trial build has (src/trial.js), or null
 */
export function createMenus(ctx) {
  const { data, icons, on } = ctx;
  const stageIds = builtStageIds(data);
  const extra = ctx.trial ? ctx.trial.createTrialMenus(ctx) : null;

  // The venue the map shows: the one it was opened on last, or that of the level played since.
  // Before either (a fresh page load): the furthest venue the player has opened.
  let mapStageId = null;
  // A tap this soon after the level card appears is the second half of a double tap on 下一关.
  const INTRO_GUARD_MS = 450;
  // px left above the part of the road the map opens at: the foot of the part before shows
  const ARRIVE_GAP = 40;
  // px at the foot of the window over the map that the venue's name covers
  const STAGEHEAD_H = 40;

  /* ------------------------------------------------------------ progress */
  const unlockAll = () => ctx.getSettings().unlockAll === true;
  const starsOf = (levelId) => ctx.getSave().stars[levelId] ?? 0;
  const accessOf = (stageId) => stageAccess(data, ctx.getSave(), unlockAll(), stageId);
  const isLevelOpen = (stage, index) => levelOpen(ctx.getSave(), unlockAll(), stage, index);
  const knownStage = (stageId) => {
    if (stageId && data.STAGES[stageId]) return stageId;
    if (!mapStageId) mapStageId = homeStageId(data, ctx.getSave());   // the first venue is always open
    return mapStageId;
  };
  const priceOf = (stageId, recipeId) => data.RECIPES[recipeId].price + priceBonus(data, ctx.getSave(), stageId, recipeId)
    + (ctx.trial ? ctx.trial.collection.dishBonus(ctx.getSave(), recipeId, data) : 0);

  // Leaves the level screens for the map of one venue. main.js owns the way back to the
  // menus (it stops the level), so this goes through its callback.
  function goToVenue(stageId) {
    mapStageId = stageId;
    on.toMap(stageId);
  }

  /* ------------------------------------------------------------ small parts */
  // Round on/off button for a setting; a diagonal bar (CSS) marks "off". With a `caption`
  // the button carries its name under the round face: where three of them stand in a row,
  // the pictures alone do not say what they switch.
  function settingToggle(key, icon, label, caption = null) {
    const value = ctx.getSettings()[key] === true;
    const props = { type: 'button', 'aria-label': label, 'aria-pressed': String(value), onclick: () => ctx.setSetting(key, !value) };
    if (!caption) return h('button', { class: 'tk-iconbtn tk-toggle tk-on', ...props }, glyph(icon));
    return h('button', { class: 'tk-toggle tk-toggle--named tk-on', ...props },
      h('span', { class: 'tk-iconbtn' }, glyph(icon)), h('span', { class: 'tk-toggle__name' }, caption));
  }

  // The way into the upgrade shop of a venue. A red dot on it says that the coins are
  // enough for something there (not for a venue that is still closed: nothing bought there
  // would be of use yet). `open` replaces the default way of opening the shop.
  function shopButton(stageId, cls = '', open = () => on.openShop(stageId)) {
    const canBuy = accessOf(stageId).open && canAffordUpgrade(data, ctx.getSave(), stageId);
    return button('升级', { variant: 'yellow', icon: 'upgrade', cls, onclick: open, dot: canBuy ? '金币够买新的升级' : null });
  }

  function settingSwitch(key, icon, label, note, aside) {
    const value = ctx.getSettings()[key] === true;
    return h('button', {
      class: 'tk-switch tk-on', type: 'button', role: 'switch', 'aria-checked': String(value),
      onclick: () => ctx.setSetting(key, !value),
    },
      h('span', { class: 'tk-switch__icon' }, glyph(icon)),
      h('span', { class: 'tk-switch__text' }, h('b', null, label, aside && h('small', null, aside)), note && h('small', null, note)),
      h('span', { class: 'tk-switch__knob' }, value ? '开' : '关'));
  }

  // The ingredients of a dish in cooking order, each with its name: 虾 > 粿条 > 豆芽 (+ 鸡蛋).
  // `struck` names a base ingredient the dish leaves out, shown crossed out in its place.
  // Venues with name tags on their trays show the same tags here.
  function steps(dish, struck = null) {
    const tagged = stageIds.some((id) => data.STAGES[id].nameTags && data.STAGES[id].recipes.includes(dish.recipe));
    const list = variantIngredients(data, dish);
    if (struck) list.splice(data.RECIPES[dish.recipe].steps.indexOf(struck), 0, { id: struck, extra: false, struck: true });
    return h('ol', { class: 'tk-steps' }, list.map((ing) =>
      h('li', { class: 'tk-step' + (ing.extra ? ' is-extra' : '') + (ing.struck ? ' is-struck' : '') },
        ingredientIcon(data, icons, ing.id),
        tagged ? nameTag(data, ing.id) : h('span', null, ingredientName(data, ing.id)))));
  }

  // A list as running text that only wraps between its entries, never inside one. Each
  // entry keeps the separator after it; a space at the separator's end is where lines break.
  function unbroken(entries, separator) {
    const mark = separator.trimEnd();
    const space = separator.slice(mark.length) || null;
    return entries.map((entry, i) => [h('span', { class: 'tk-nowrap' }, entry + (i < entries.length - 1 ? mark : '')), space]);
  }

  // What happens after the ingredients are in, in the words of the dish's station.
  function cookLine(recipe) {
    const station = data.STATIONS[recipe.station];
    return station.heat
      ? h('p', { class: 'tk-recipe__cook' }, glyph('clock'), `${station.cookVerb} ${recipe.cook.toFixed(1)} 秒，好了就${station.serveVerb}`)
      : h('p', { class: 'tk-recipe__cook' }, glyph('check'), `不用等，料齐了点一下就${station.serveVerb}`);
  }

  /**
   * The venue switcher: one enamel plate per venue, with its star count or a lock.
   * Nothing is drawn while there is only one venue to choose from.
   */
  function venueTabs(ids, currentId, onPick) {
    if (ids.length < 2) return null;
    const save = ctx.getSave();
    return h('nav', { class: 'tk-venues', 'aria-label': '店面' }, ids.map((id) => {
      const stage = data.STAGES[id];
      const open = accessOf(id).open;
      const earned = starsIn(save, stage);
      return h('button', {
        class: 'tk-venue' + (id === currentId ? ' is-current' : '') + (open ? '' : ' is-locked') + ' tk-on',
        type: 'button', 'aria-pressed': String(id === currentId),
        'aria-label': stage.name + (open ? `，${earned} 颗星` : '，还没开张'),
        onclick: () => { if (id !== currentId) onPick(id); },
      },
        h('span', { class: 'tk-venue__name' }, stage.name),
        open
          ? h('span', { class: 'tk-venue__meta' }, glyph('star'), `${earned}/${stage.levels.length * 3}`)
          : h('span', { class: 'tk-venue__meta' }, glyph('lock'), '未开张'),
        // a venue the player has earned but not played yet
        open && stage.unlock && earned === 0 && h('span', { class: 'tk-venue__new' }, '新'));
    }));
  }

  // The switcher on the shop and the recipe book: venues that are open, plus the one showing.
  function sheetTabs(sheetName, currentId, params = {}) {
    const ids = stageIds.filter((id) => id === currentId || accessOf(id).open);
    return venueTabs(ids, currentId, (id) => ctx.show(sheetName, { ...params, stageId: id }));
  }

  const myShop = createMyShop({ ...ctx, stageIds, accessOf, venueTabs, knownStage: () => knownStage(null), isLevelOpen: (level) => { const { stage, index } = stageOfLevel(data, level.id); return isLevelOpen(stage, index); } });

  /* ------------------------------------------------------------------ title */
  const title = {
    el: h('section', { class: 'tk-screen tk-title', hidden: true }),
    render() {
      const windowEl = h('div', { class: 'tk-title__window' });
      this.el.replaceChildren(
        h('div', { class: 'tk-title__tools' },
          settingToggle('sfx', 'sound', '音效'),
          settingToggle('music', 'music', '音乐')),
        h('div', { class: 'tk-sign' },
          h('p', { class: 'tk-sign__strip' }, '夜市现炒 · 镬气十足'),
          h('h1', { class: 'tk-sign__name' }, TITLE)),
        ...(extra ? [extra.titleBadge()] : []),
        windowEl,
        h('div', { class: 'tk-title__foot' },
          h('p', { class: 'tk-neon' }, '从路边炒档到酒楼'),
          button('开档', { variant: 'red', cls: 'tk-btn--big', onclick: () => on.toMap() }),
          button('怎么玩', { variant: 'ghost', icon: 'help', cls: 'tk-btn--small', onclick: () => ctx.show('help') }),
          ctx.keepsProgress === false && h('p', { class: 'tk-warn' }, '这个浏览器存不了进度，关掉页面就要从头玩')));
      on.front({ stageId: homeStageId(data, ctx.getSave()), el: windowEl, look: 'shop' });
    },
  };

  /* -------------------------------------------------------------------- map */
  // A venue the shop has not grown into yet: a picture of what it will be, and in plain words
  // what brings it and how far the player has come.
  function closedVenue(stage, need) {
    const menu = unbroken(stage.recipes.map((id) => data.RECIPES[id].name), '、');
    return h('div', { class: 'tk-closed' },
      h('div', { class: 'tk-closed__note' },
        h('p', { class: 'tk-closed__rule' },
          h('span', { class: 'tk-nowrap' }, `「${need.name}」`, h('b', null, `${need.levels} 关`), '都过了，'),
          h('span', { class: 'tk-nowrap' }, `就大装修成「${stage.name}」`)),
        h('div', { class: 'tk-closed__meter' }, h('i', { style: { width: (need.have / need.levels) * 100 + '%' } })),
        h('p', { class: 'tk-closed__have' }, `已经过了 ${need.have} 关，还差 ${need.levels - need.have} 关`)),
      h('p', { class: 'tk-closed__menu' }, '到时候卖：', menu),
      button(`回「${need.name}」继续`, { variant: 'yellow', icon: 'back', onclick: () => ctx.show('map', { stageId: need.stageId }) }));
  }

  function levelPlate(stageId, stage, i, isNext) {
    const level = stage.levels[i], open = isLevelOpen(stage, i), number = levelNumber(data, stageId, i);
    return h('li', null, h('button', {
      class: `tk-plate ${open ? (isNext ? 'is-next' : '') : 'is-locked'} tk-on`, type: 'button',
      'aria-label': `第 ${number} 关 ${level.name}` + (open ? '' : '（未解锁）'),
      onclick: () => (open ? ctx.show('intro', { level }) : ctx.toast('先在上一关拿到一颗星')),
    },
      h('span', { class: 'tk-plate__no' }, String(number)),
      h('span', { class: 'tk-plate__name' }, level.name),
      open ? stars(starsOf(level.id)) : h('span', { class: 'tk-plate__hint' }, glyph('lock')),
      extra && extra.plateTag(level)));
  }

  // The levels of a venue as the shop grows by them: three plates, then what they bring; the last
  // level stands alone, with the renovation behind it.
  function levelRoad(stageId, stage) {
    const nextIndex = stage.levels.findIndex((l, i) => isLevelOpen(stage, i) && starsOf(l.id) === 0);
    const plate = (level) => { const i = stage.levels.indexOf(level); return levelPlate(stageId, stage, i, i === nextIndex); };
    const slots = decorSlots(data, stageId), rest = stage.levels.slice(slots.length ? slots[slots.length - 1].at + 1 : 0);
    return h('div', { class: 'tk-road' },
      slots.map((slot) => h('section', { class: 'tk-road__part' }, h('ol', { class: 'tk-road__levels' }, slot.levels.map(plate)), myShop.decorCard(slot))),
      h('section', { class: 'tk-road__part tk-road__part--last' }, h('ol', { class: 'tk-road__levels' }, rest.map(plate)), myShop.growCard(stageId)));
  }

  const map = {
    el: h('section', { class: 'tk-screen tk-map', hidden: true }),
    render({ stageId } = {}) {
      mapStageId = knownStage(stageId);
      const id = mapStageId;
      const stage = data.STAGES[id];
      const save = ctx.getSave();
      const access = accessOf(id);
      const earned = starsIn(save, stage);
      const total = stage.levels.length * 3;
      const windowEl = access.open ? myShop.mapWindow(id) : myShop.closedWindow(id);

      const soon = Object.values(data.COMING_SOON).map((shop) =>
        h('li', { class: 'tk-shutter' },
          h('span', { class: 'tk-shutter__sign' }, shop.name),
          h('span', { class: 'tk-shutter__door' }, h('span', { class: 'tk-stamp tk-stamp--big' }, '即将开张')),
          h('span', { class: 'tk-shutter__sub' }, unbroken(shop.sub.split(' · '), ' · '))));

      this.el.replaceChildren(
        h('header', { class: 'tk-bar' },
          iconButton('back', '回到标题', () => on.toTitle()),
          coins(save.coins),
          h('span', { class: 'tk-bar__gap' }),
          shopButton(id, 'tk-btn--small'),
          button('菜谱', { variant: 'paper', icon: 'book', cls: 'tk-btn--small', onclick: () => on.openRecipes(id) }),
          iconButton('gear', '设置', () => ctx.show('settings'))),
        venueTabs(stageIds, id, (next) => ctx.show('map', { stageId: next })),
        h('div', { class: 'tk-mapwindow' }, windowEl,
          h('div', { class: 'tk-stagehead' },
            h('h2', { class: 'tk-stagehead__name' }, stage.name),
            access.open && h('div', { class: 'tk-stagehead__stars' },
              earned === total && h('span', { class: 'tk-stamp tk-stamp--big' }, '满星'),
              glyph('star'), `${earned}/${total}`))),
        ...[extra && access.open && extra.mapRow()].filter(Boolean),
        h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },
          access.open ? levelRoad(id, stage) : closedVenue(stage, access.need),
          extra && access.open && extra.endlessPlate(id),
          soon.length > 0 && h('h3', { class: 'tk-subhead' }, '下一站'),
          soon.length > 0 && h('ul', { class: 'tk-soon' }, soon))));
      if (access.open) on.front({ stageId: id, el: windowEl, look: 'map', clip: true, foot: STAGEHEAD_H });
    },
    // The road is longer than the screen: it opens at the part with the level to play next.
    arrive() {
      const scroller = this.el.querySelector('.tk-scroll');
      const part = this.el.querySelector('.tk-plate.is-next')?.closest('.tk-road__part');
      if (!part || part === part.parentElement.firstElementChild) return;
      scroller.scrollTop += part.getBoundingClientRect().top - scroller.getBoundingClientRect().top - ARRIVE_GAP;
    },
  };

  /* ------------------------------------------------------------------ intro */
  // The paper notes pinned under the board: one when the level brings a new dish or a new
  // request, one when it comes with a word of advice (level.intro.tip).
  function tipNote(level) {
    if (!level.intro?.tip) return null;
    return h('div', { class: 'tk-note tk-note--tip' },
      h('span', { class: 'tk-note__tag' }, glyph('bulb'), '头家提示'),
      h('p', { class: 'tk-note__text' }, level.intro.tip));
  }

  function introNote(level) {
    if (level.intro?.dish) {
      const recipe = data.RECIPES[level.intro.dish];
      const dish = plainDish(level.intro.dish);
      return h('div', { class: 'tk-note' },
        h('span', { class: 'tk-note__tag' }, '新菜上档'),
        h('div', { class: 'tk-note__head' },
          dishIcon(data, icons, dish),
          h('div', null,
            h('h3', { class: 'tk-note__name' }, recipe.name),
            h('p', { class: 'tk-note__sub' }, `${recipe.latin} · ${rm(priceOf(stageOfLevel(data, level.id).stageId, level.intro.dish))}`))),
        h('p', { class: 'tk-note__text' }, `用${data.STATIONS[recipe.station].name}做，照这个顺序下料：`),
        steps(dish),
        cookLine(recipe));
    }
    if (level.intro?.mod) {
      const [recipeId, modId] = level.intro.mod.split('.');
      const recipe = data.RECIPES[recipeId];
      const station = data.STATIONS[recipe.station];
      const mod = recipe.mods[modId];
      const dish = { recipe: recipeId, mods: [modId], key: `${recipeId}+${modId}` };
      // an extra has to be in before the dish is committed: before cooking starts, or
      // before a drink is handed out. "After the other ingredients" is the one place for
      // it that is always right.
      const commitVerb = station.heat ? station.cookVerb : station.serveVerb;
      const how = mod.add
        ? ['单子上有这个章：', `下完料、${commitVerb}之前`, `多放一份${ingredientName(data, mod.add)}。`]
        : ['单子上有这个章：', `别放${ingredientName(data, mod.skip)}，`, '其他照旧。'];
      const price = mod.price > 0 ? `多收 ${rm(mod.price)}` : mod.price < 0 ? `少收 ${rm(-mod.price)}` : null;
      return h('div', { class: 'tk-note' },
        h('span', { class: 'tk-note__tag' }, '新要求'),
        h('div', { class: 'tk-note__head' },
          h('span', { class: 'tk-stamp tk-stamp--big' }, mod.label),
          h('div', null,
            // breaks between the dish and the request, never inside one of them
            h('h3', { class: 'tk-note__name' }, unbroken([recipe.name, mod.label], ' · ')),
            price && h('p', { class: 'tk-note__sub' }, price))),
        h('p', { class: 'tk-note__text' }, unbroken(how, '')),      // wraps between the clauses only
        steps(dish, mod.skip));
    }
    return null;
  }

  // The card is redrawn when something on it was bought: it stays where it was scrolled to.
  function rerenderIntro(level) {
    const top = intro.el.querySelector('.tk-scroll')?.scrollTop ?? 0;
    intro.render({ level });
    intro.el.querySelector('.tk-scroll').scrollTop = top;
  }

  const intro = {
    el: h('section', { class: 'tk-screen tk-intro', hidden: true }),
    render({ level }) {
      const { stageId, stage, index } = stageOfLevel(data, level.id);
      mapStageId = stageId;        // "back to the map" returns to this level's venue
      const menu = unbroken(level.recipes.map((id) => data.RECIPES[id].name), '、');
      const shownAt = performance.now();
      const begin = (how) => () => {
        if (performance.now() - shownAt < INTRO_GUARD_MS || startButton.classList.contains('is-busy')) return;
        // Building another venue's kitchen takes a moment: show it, and let that be painted first.
        startButton.classList.add('is-busy');
        startButton.querySelector('span').textContent = '备料中…';
        requestAnimationFrame(() => requestAnimationFrame(() => { if (!intro.el.hidden) on.play(level.id, how); }));
      };
      const startButton = button('开档', { variant: 'red', cls: 'tk-btn--big', onclick: begin() });
      // Not before a level has been played: until then there is nothing to have an opinion about.
      const played = Object.values(ctx.getSave().stars).some((count) => count > 0);
      this.el.replaceChildren(h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tk-col--middle' },
        level.endless ? extra.endlessBoard(level, stage) : h('div', { class: 'tk-board' },
          h('p', { class: 'tk-board__no' }, `${stage.name} · 第 ${levelNumber(data, stageId, index)} 关`),
          h('h2', { class: 'tk-board__name' }, level.name),
          h('ul', { class: 'tk-board__goals' }, level.stars.map((goal, i) =>
            h('li', null, stars(i + 1, 'tk-stars--chalk'), h('i', { class: 'tk-board__dots' }), h('b', null, rm(goal, 0))))),
          h('p', { class: 'tk-board__meta' }, h('span', { class: 'tk-nowrap' }, `${shiftWord(stage)} ${level.customers} 位客人`), ' · 卖', menu)),
        extra && extra.newNote(level),
        introNote(level),
        tipNote(level),
        extra && extra.shelf(level, () => rerenderIntro(level)),
        h('div', { class: 'tk-actions' },
          startButton,
          h('div', { class: 'tk-actions__row' },
            button('回地图', { variant: 'ghost', icon: 'back', onclick: () => on.toMap() }),
            played && button('摆食材', { variant: 'ghost', icon: 'swap', onclick: begin({ arrange: true }) }))))));
      this.fit();
    },
    // A new dish plus a tip can be taller than a short phone. The buttons then stick to the
    // foot of the screen (CSS, .is-long) while the notes scroll: the way into the level
    // must not hide below the fold.
    fit() {
      const scroller = this.el.querySelector('.tk-scroll');
      if (!scroller) return;
      this.el.classList.remove('is-long');     // measured without the sticky foot
      this.el.classList.toggle('is-long', scroller.scrollHeight > scroller.clientHeight + 1);
    },
  };
  // also when the screen is shown (it is rendered before it has a size) or the window changes
  new ResizeObserver(() => intro.fit()).observe(intro.el);

  /* ------------------------------------------------------------------ pause */
  let inEndless = false;         // the level in play is a 不打烊 (trial build)
  const pause = {
    el: h('section', { class: 'tk-overlay tk-pause', hidden: true }),
    render() {
      this.el.replaceChildren(h('div', { class: 'tk-panel' },
        h('h2', { class: 'tk-panel__title' }, '休息一下'),
        // hide the overlay right away; main.js un-freezes the level in on.resume()
        button('继续营业', { variant: 'red', icon: 'play', onclick: () => { ctx.show('hud'); on.resume(); } }),
        h('div', { class: 'tk-panel__row' },
          button('重新开档', { variant: 'paper', icon: 'retry', onclick: () => on.retry() }),
          // what is bought now is not on the counter of the level in play: the shop says so
          shopButton(mapStageId, '', () => ctx.show('shop', { stageId: mapStageId, midLevel: true }))),
        h('div', { class: 'tk-panel__row' },
          button('看菜谱', { variant: 'paper', icon: 'book', onclick: () => on.openRecipes(mapStageId) }),
          button('怎么玩', { variant: 'paper', icon: 'help', onclick: () => ctx.show('help', { stageId: mapStageId }) })),
        button('摆食材', { variant: 'paper', icon: 'swap', cls: 'tk-btn--small', onclick: () => on.arrange() }),
        // 不打烊 has no last customer: leaving it closes the shop and brings the bill (main.js)
        button(inEndless ? '收档算账' : '回地图', { variant: 'ghost', icon: inEndless ? 'star' : 'map', onclick: () => (inEndless ? on.closeShop() : on.toMap()) }),
        h('div', { class: 'tk-panel__toggles' },
          settingToggle('sfx', 'sound', '音效', '音效'),
          settingToggle('music', 'music', '音乐', '音乐'),
          settingToggle('hints', 'bulb', '菜谱提示', '提示'))));
    },
  };

  /* ------------------------------------------------------- arranging the trays */
  // A board over the customers; the trays below it are moved on the canvas (src/arrange.js).
  const arrange = {
    el: h('section', { class: 'tk-arrange', hidden: true }),
    render({ start = false } = {}) {
      this.el.replaceChildren(h('div', { class: 'tk-panel tk-arrange__board' },
        h('h2', { class: 'tk-panel__title' }, '摆食材'),
        h('p', null, '按住一盘，拖到你顺手的位置，两盘就会对调。'),
        h('div', { class: 'tk-panel__row' },
          button('恢复原样', { variant: 'paper', icon: 'retry', onclick: () => on.arrangeReset() }),
          button(start ? '摆好，开档' : '摆好了', { variant: 'red', icon: 'check', onclick: () => on.arrangeDone() }))));
    },
  };

  /* ----------------------------------------------------------------- result */
  let stampTimers = [];
  let billShop = null;           // the bill's 升级 button and its venue, to keep its dot up to date

  // One line for each number of stars. It speaks of this venue's shift and its main station.
  // A run without a slip that still fell short of three stars is told where the rest comes
  // from: the goals count on upgrades (dearer dishes, better tips), not on faster hands.
  function verdict(run, stage) {
    const starCount = run.stars;
    if (starCount > 0 && starCount < 3 && run.lost === 0 && run.burnt === 0 && run.perfects >= run.served) {
      return '零失误！到「升级」添装备，能赚更多。';
    }
    const shift = shiftWord(stage);
    const serveVerb = data.STATIONS[stage.stations[0].type].serveVerb;
    return [
      `${shift}还不够本… 再来一次？`,
      '有赚到，继续加油！',
      `生意不错，${serveVerb}再准一点就满星。`,
      `头家，${shift}旺到爆！`,
    ][starCount];
  }

  // What the next star takes, for a run that ended short of three: the takings it needs
  // and how much was missing.
  function nextStarLine(level, run) {
    const goal = level.stars[run.stars];
    if (goal === undefined) return null;
    return h('p', { class: 'tk-bill__next' },
      h('span', { class: 'tk-nowrap' }, glyph('star'), `${run.stars === 0 ? '第一' : '下一'}颗星 ${rm(goal, 0)}`), ' · ',
      h('span', { class: 'tk-nowrap' }, '还差 ', h('b', null, rm(goal - run.money))));
  }

  const result = {
    el: h('section', { class: 'tk-screen tk-result', hidden: true }),
    // The shell calls this when the bill is left: stars that were not stamped yet stay quiet.
    leave() {
      stampTimers.forEach(clearTimeout);
      stampTimers = [];
    },
    // The bill is not redrawn when the save changes (its stamps would replay); only the dot
    // on its 升级 button follows the coins.
    saveChanged() {
      if (extra) extra.refreshAlbumButton();
      if (!billShop?.el.isConnected) return;
      const fresh = shopButton(billShop.stageId);
      billShop.el.replaceWith(fresh);
      billShop.el = fresh;
    },
    render({ level, result: run, reward, gifts, news = null }) {
      this.leave();
      const { stageId, stage, index } = stageOfLevel(data, level.id);
      mapStageId = stageId;
      if (level.endless) { billShop = null; this.el.replaceChildren(extra.endlessBill({ level, stage, run, reward, gifts })); return; }
      const nextLevel = stage.levels[index + 1];
      const canGoOn = nextLevel && (run.stars >= 1 || starsOf(level.id) >= 1);
      const nextVenueId = stageIds[stageIds.indexOf(stageId) + 1];
      const moveOn = !nextLevel && nextVenueId && accessOf(nextVenueId).open ? nextVenueId : null;

      const stamps = [0, 1, 2].map((i) => h('i', { class: 'tk-starstamp' + (i < run.stars ? ' is-earned' : '') }, glyph('star')));
      // Stars are stamped one by one; each lands with its own sound.
      stampTimers = stamps.slice(0, run.stars).map((stamp, i) => setTimeout(() => {
        stamp.classList.add('is-stamped');
        ctx.sfx('star');
      }, STAR_STAMP_FIRST_MS + i * STAR_STAMP_EVERY_MS));

      const line = (label, value) => h('div', { class: 'tk-bill__line' }, h('dt', null, label), h('i'), h('dd', null, value));
      billShop = { el: shopButton(stageId), stageId };
      const retry = (big) => button('再来一次', { variant: big ? 'red' : 'paper', icon: 'retry', cls: big ? 'tk-btn--big' : '', onclick: () => on.retry() });
      // where the player goes from here; when the shop has got something new, he sees that first
      const onward = canGoOn ? { label: '下一关', icon: 'next', go: () => on.next() }
        : moveOn ? { label: `进${data.STAGES[moveOn].name}`, icon: 'next', go: () => goToVenue(moveOn) }
          : { label: '再来一次', icon: 'retry', go: () => on.retry() };
      const primary = news
        ? button(news.decor ? `看新${DECOR_NAMES[news.decor.id].kind}` : '大装修！', { variant: 'red', icon: 'next', cls: 'tk-btn--big', onclick: () => ctx.show('reward', { news, onward: { ...onward, map: () => on.toMap() } }) })
        : button(onward.label, { variant: 'red', icon: onward.icon, cls: 'tk-btn--big', onclick: onward.go });

      this.el.replaceChildren(h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tk-col--middle' },
        h('div', { class: 'tk-bill' },
          h('div', { class: 'tk-bill__head' }, h('b', null, TITLE), h('span', null, '收档单')),
          h('p', { class: 'tk-bill__level' }, `${stage.name} · 第 ${levelNumber(data, stageId, index)} 关 · ${level.name}`),
          h('div', { class: 'tk-bill__stars' }, stamps),
          nextStarLine(level, run),
          h('p', { class: 'tk-bill__verdict' }, verdict(run, stage)),
          h('dl', { class: 'tk-bill__lines' },
            line('上菜', `${run.served} 位`),
            line('跑掉', `${run.lost} 位`),
            line('刚刚好', `${run.perfects} 份`),
            line('做坏', `${run.burnt} 份`),
            run.bestCombo >= 2 && line('最高连击', `×${run.bestCombo}`)),
          h('div', { class: 'tk-bill__total' }, h('span', null, `${shiftWord(stage)}收入`), h('b', null, rm(run.money))),
          h('div', { class: 'tk-bill__coins' },
            h('span', null, '金币'), h('i', { class: 'tk-coin' }), h('b', null, `+${reward.coins}`),
            reward.newBest && h('span', { class: 'tk-stamp tk-stamp--big tk-bill__best' }, '新纪录')),
          myShop.billLine(level),
          extra && extra.billGifts(gifts)),
        h('div', { class: 'tk-actions' },
          primary,
          extra && extra.albumButton(),
          h('div', { class: 'tk-actions__row' },
            (canGoOn || moveOn) && retry(false),
            billShop.el,
            button('地图', { variant: 'paper', icon: 'map', onclick: () => on.toMap() }))))));
      this.fit();
    },
    // A bill with a new-venue plate can be taller than a short phone: its buttons then stay
    // at the foot of the screen (CSS, .is-long), as on the level card.
    fit() {
      const scroller = this.el.querySelector('.tk-scroll');
      if (!scroller) return;
      this.el.classList.remove('is-long');
      this.el.classList.toggle('is-long', scroller.scrollHeight > scroller.clientHeight + 1);
    },
  };

  new ResizeObserver(() => result.fit()).observe(result.el);

  /* ------------------------------------------------------------------- shop */
  // The tags for one level of an upgrade, e.g. 汤锅 +1 or 咖啡、拉茶、鸳鸯 +RM0.80.
  function effectTags(effect) {
    const tags = [];
    for (const [key, value] of Object.entries(effect)) {
      if (key === 'slots') {
        for (const [type, extra] of Object.entries(value)) tags.push(`${data.STATIONS[type].name} +${extra}`);
      } else if (key === 'priceAdd') {
        // dishes that go up by the same amount share one tag
        const byAmount = new Map();
        for (const [recipeId, amount] of Object.entries(value)) {
          byAmount.set(amount, [...(byAmount.get(amount) ?? []), data.RECIPES[recipeId].name]);
        }
        for (const [amount, names] of byAmount) tags.push(`${names.join('、')} +${tidyRm(amount)}`);
      } else if (EFFECT_TAG[key]) {
        tags.push(EFFECT_TAG[key](value));
      }
    }
    return tags;
  }

  const shop = {
    el: h('section', { class: 'tk-sheet tk-shop', hidden: true }),
    // `midLevel`: opened from the pause panel, with a level in play
    render({ stageId, midLevel = false } = {}) {
      const id = knownStage(stageId);
      const save = ctx.getSave();
      const bought = save.upgrades[id] ?? {};
      const rows = data.UPGRADES[id].map((upgrade) => {
        const level = bought[upgrade.id] ?? 0;
        const next = upgrade.levels[level];
        const price = next
          ? h('button', {
            class: 'tk-price tk-on', type: 'button', disabled: save.coins < next.cost,
            'aria-label': `买${upgrade.name}，${next.cost} 金币`,
            onclick: () => on.buy(id, upgrade.id),
          }, h('i', { class: 'tk-coin' }), h('span', null, String(next.cost)))
          : h('span', { class: 'tk-price tk-price--max' }, '已满级');
        return h('li', { class: 'tk-upgrade' },
          h('div', { class: 'tk-upgrade__text' },
            h('h3', { class: 'tk-upgrade__name' }, upgrade.name,
              h('span', { class: 'tk-pips', 'aria-label': `${level}/${upgrade.levels.length} 级` },
                upgrade.levels.map((_, i) => h('i', { class: i < level ? 'is-on' : '' })))),
            h('p', { class: 'tk-upgrade__desc' }, upgrade.desc),
            next && h('p', { class: 'tk-upgrade__tags' }, effectTags(next.effect).map((tag) => h('span', { class: 'tk-tag' }, tag)))),
          price);
      });
      // Trial build: a window on the shop itself, where what was bought drops in.
      this.lookAt = extra && !midLevel ? id : null;
      this.el.classList.toggle('has-window', this.lookAt !== null);
      this.el.replaceChildren(
        sheetBar('升级店面', () => ctx.closeSheet(), coins(save.coins)),
        ...[sheetTabs('shop', id, { midLevel }), this.lookAt && h('div', { class: 'tks-window' })].filter(Boolean),   // no tabs while a single venue is open
        h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },
          h('p', { class: 'tk-sheet__lead' }, `赚到的钱会换成金币，拿来给「${data.STAGES[id].name}」添家当。`,
            // the level in play keeps the counter it started with
            midLevel && h('b', { class: 'tk-nowrap' }, '现在买的，下次开档就用得上。')),
          h('ul', { class: 'tk-upgrades' }, rows))));
    },
    opened() { if (this.lookAt) on.look(this.lookAt, () => this.el.querySelector('.tks-window')?.getBoundingClientRect()); },
    closed() { if (this.lookAt) on.look(null); this.lookAt = null; },
  };

  /* ---------------------------------------------------------------- recipes */
  const stageIdOf = (stage) => stageIds.find((id) => data.STAGES[id] === stage);

  function recipeCard(stage, recipeId) {
    const recipe = data.RECIPES[recipeId];
    // A dish is known once a level that sells it is unlocked.
    const firstLevel = stage.levels.findIndex((l) => l.recipes.includes(recipeId));
    if (!isLevelOpen(stage, firstLevel)) {
      return h('li', { class: 'tk-recipe is-unknown' },
        h('span', { class: 'tk-recipe__lock' }, glyph('lock')),
        h('div', null,
          h('h3', { class: 'tk-recipe__name' }, '还没学会的菜'),
          h('p', { class: 'tk-recipe__sub' }, `第 ${levelNumber(data, stageIdOf(stage), firstLevel)} 关开卖`)));
    }
    const dish = plainDish(recipeId);
    const mods = Object.values(recipe.mods).map((mod) =>
      h('li', null,
        h('span', { class: 'tk-stamp' }, mod.label),
        h('span', null,
          mod.add ? `多放${ingredientName(data, mod.add)}` : `不放${ingredientName(data, mod.skip)}`,
          mod.price > 0 && ` · +${rm(mod.price)}`,
          mod.price < 0 && ` · −${rm(-mod.price)}`)));
    return h('li', { class: 'tk-recipe' },
      h('div', { class: 'tk-recipe__head' },
        dishIcon(data, icons, dish),
        h('div', null,
          h('h3', { class: 'tk-recipe__name' }, recipe.name),
          h('p', { class: 'tk-recipe__sub' }, `${recipe.latin} · ${data.STATIONS[recipe.station].name}`)),
        h('b', { class: 'tk-recipe__price' }, rm(priceOf(stageIdOf(stage), recipeId)))),
      steps(dish),
      cookLine(recipe),
      mods.length > 0 && h('ul', { class: 'tk-recipe__mods' }, mods));
  }

  const recipes = {
    el: h('section', { class: 'tk-sheet tk-recipes', hidden: true }),
    render({ stageId } = {}) {
      const id = knownStage(stageId);
      const stage = data.STAGES[id];
      // one chapter per station, in the order the stations stand on the counter
      const chapters = stage.stations.map(({ type }) => {
        const ids = stage.recipes.filter((recipeId) => data.RECIPES[recipeId].station === type);
        return ids.length > 0 && h('section', { class: 'tk-chapter' },
          h('h3', { class: 'tk-chapter__name' }, data.STATIONS[type].name, h('small', null, `${ids.length} 样`)),
          h('ul', { class: 'tk-recipelist' }, ids.map((recipeId) => recipeCard(stage, recipeId))));
      });
      this.el.replaceChildren(
        sheetBar('菜谱', () => ctx.closeSheet()),
        ...[sheetTabs('recipes', id)].filter(Boolean),
        h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },
          h('p', { class: 'tk-sheet__lead' }, '从左到右照顺序下料，带「+」的是客人加的料。'),
          chapters)));
    },
  };

  /* ------------------------------------------------------------------- help */
  const help = createHelp({ data, icons, closeSheet: ctx.closeSheet, stageIdOr: knownStage, moreSteps: extra ? extra.helpSteps : undefined });

  /* --------------------------------------------------------------- settings */
  const settings = {
    el: h('section', { class: 'tk-overlay tk-settings', hidden: true }),
    render() {
      this.el.replaceChildren(h('div', { class: 'tk-panel' },
        h('h2', { class: 'tk-panel__title' }, '设置'),
        settingSwitch('sfx', 'sound', '音效'),
        settingSwitch('music', 'music', '音乐'),
        settingSwitch('hints', 'bulb', '菜谱提示', '在客人的单子上显示下料顺序'),
        settingSwitch('unlockAll', 'lock', '全部解锁', '所有店面和关卡直接开放', '（试玩用）'),
        ctx.keepsProgress === false && h('p', { class: 'tk-warn' }, '这个浏览器存不了进度：关掉页面后星星和金币会清零。想直接看后面的店，可以开「全部解锁」。'),
        h('div', { class: 'tk-panel__row' },
          button('怎么玩', { variant: 'paper', icon: 'help', onclick: () => ctx.show('help') }),
          // only offered when the game can actually run the guided levels again
          on.replayTutorial && button('重看新手教学', { variant: 'paper', icon: 'retry', onclick: () => { on.replayTutorial(); ctx.toast('下次开档会再教一次'); } })),
        button('好了', { variant: 'red', onclick: () => ctx.closeSheet() })));
    },
  };

  /** The shell calls this when a level starts. */
  function levelStarted(level) {
    inEndless = !!level.endless;
    mapStageId = stageOfLevel(data, level.id).stageId;
  }

  // the trial build's sheets come with the others
  const more = ctx.trial ? { ...ctx.trial.createCollection(ctx), friends: ctx.trial.createFriends(ctx) } : {};
  return { title, map, ...myShop.screens, intro, pause, arrange, result, shop, recipes, help, settings, ...more, extra, levelStarted };
}
