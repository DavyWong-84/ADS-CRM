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
import { decorSlots, chestSlots, levelNumber } from '../game/growth.js';
import { LEVELS_IN_ROUND, ROUNDS, VENUES } from '../game/balance.js';
import { THEMES, roundOf } from '../game/rounds.js';
import { upgradesOn } from '../game/save.js';
import { createMyShop } from './myshop.js';
import { kitchenTabs } from './kitchen.js';
import { DECOR_NAMES } from '../art/front/names.js';
import { createHelp } from './help.js';
import { layoutPicker } from './layouts.js';
import { TRIAL } from '../flags.js';
import { BRIGHT } from '../upcoming.js';
import { titleScene, titleSign } from './titlescene.js';
import { topBar, stallScene, billScene, redButton, creamButton, yellowButton, fitted, width } from './levelpages.js';
import { createStreet } from './street.js';
import { computeLoadout } from '../game/save.js';
import { VERSION } from '../version.js';
import { t, LANGUAGES, language, otherLanguages } from '../lang/lang.js';

const STAR_STAMP_FIRST_MS = 550;   // pause before the first star is stamped on the bill
const STAR_STAMP_EVERY_MS = 420;
const COINS_AT_MS = 350;           // when the coins of the bill begin to run up

// What one level of an upgrade gives, as a short tag. Multipliers read as percentages.
const percent = (mul) => Math.round(Math.abs(mul - 1) * 100) + '%';
const PIPS_MOST = 4;             // an upgrade with more levels says how many in figures
const EFFECT_TAG = {
  holds: (n) => t`保温架 +${n}`,
  cookMul: (mul) => t`快 ${percent(mul)}`,
  doneWindowMul: (mul) => t`耐放 +${percent(mul)}`,
  patienceMul: (mul) => t`耐心 +${percent(mul)}`,
  tipMul: (mul) => t`小费 +${percent(mul)}`,
  feverTime: (secs) => t`镬气全开 +${secs} 秒`,
  priceMul: (share) => t`全部菜 +${Math.round(share * 100)}%`,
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
 *   plus, giftLabel            what comes on top of cooking (src/plus.js)
 */
export function createMenus(ctx) {
  const { data, icons, on } = ctx;
  const stageIds = builtStageIds(data);
  const extra = ctx.plus.createPlusMenus(ctx);
  const passCard = ctx.plus.createPass(ctx);

  // The venue the map shows: the one it was opened on last, or that of the level played since.
  // Before either (a fresh page load): the furthest venue the player has opened.
  let mapStageId = null;
  // A tap this soon after the level card appears is the second half of a double tap on 下一关.
  const INTRO_GUARD_MS = 450;
  // px left above the part of the road the map opens at: the foot of the part before shows
  const ARRIVE_GAP = 40;
  // px at the foot of the window over the map that the venue's name covers
  const STAGEHEAD_H = 40, STORY_H = 30;      // the venue's name over the picture, and the line of its story under it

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
    + ctx.plus.collection.dishBonus(ctx.getSave(), recipeId, data);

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
    return button(t('升级'), { variant: 'yellow', icon: 'upgrade', cls, onclick: open, dot: canBuy ? t('金币够买新的升级') : null });
  }

  function settingSwitch(key, icon, label, note, aside) {
    const value = ctx.getSettings()[key] === true;
    return h('button', {
      class: 'tk-switch tk-on', type: 'button', role: 'switch', 'aria-checked': String(value),
      onclick: () => ctx.setSetting(key, !value),
    },
      h('span', { class: 'tk-switch__icon' }, glyph(icon)),
      h('span', { class: 'tk-switch__text' }, h('b', null, label, aside && h('small', null, aside)), note && h('small', null, note)),
      h('span', { class: 'tk-switch__knob' }, value ? t('开') : t('关')));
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
      ? h('p', { class: 'tk-recipe__cook' }, glyph('clock'), t`${station.cookVerb} ${recipe.cook.toFixed(1)} 秒，好了就${station.serveVerb}`)
      : h('p', { class: 'tk-recipe__cook' }, glyph('check'), t`不用等，料齐了点一下就${station.serveVerb}`);
  }

  /**
   * The venue switcher: one enamel plate per venue, with its star count or a lock.
   * Nothing is drawn while there is only one venue to choose from.
   */
  function venueTabs(ids, currentId, onPick) {
    if (ids.length < 2) return null;
    const save = ctx.getSave();
    return h('nav', { class: 'tk-venues', 'aria-label': t('店面') }, ids.map((id) => {
      const stage = data.STAGES[id];
      const open = accessOf(id).open;
      const earned = starsIn(save, stage);
      return h('button', {
        class: 'tk-venue' + (id === currentId ? ' is-current' : '') + (open ? '' : ' is-locked') + ' tk-on',
        type: 'button', 'aria-pressed': String(id === currentId),
        'aria-label': stage.name + (open ? t`，${earned} 颗星` : t('，还没开张')),
        onclick: () => { if (id !== currentId) onPick(id); },
      },
        h('span', { class: 'tk-venue__name' }, stage.name),
        open
          ? h('span', { class: 'tk-venue__meta' }, glyph('star'), `${earned}/${stage.levels.length * 3}`)
          : h('span', { class: 'tk-venue__meta' }, glyph('lock'), t('未开张')),
        // a venue the player has earned but not played yet
        open && stage.unlock && earned === 0 && h('span', { class: 'tk-venue__new' }, t('新')));
    }));
  }

  // The switcher on the shop and the recipe book: venues that are open, plus the one showing.
  function sheetTabs(sheetName, currentId, params = {}) {
    const ids = stageIds.filter((id) => id === currentId || accessOf(id).open);
    return venueTabs(ids, currentId, (id) => ctx.show(sheetName, { ...params, stageId: id }));
  }

  const myShop = createMyShop({ ...ctx, stageIds, accessOf, venueTabs, knownStage: () => knownStage(null), isLevelOpen: (level) => { const { stage, index } = stageOfLevel(data, level.id); return isLevelOpen(stage, index); } });

  /* ------------------------------------------------------------------ title */
  // The bright look: the 头家 at the cart as a picture (titlescene.js), one button, and where the game stands.
  function brightTitle(el) {
    const save = ctx.getSave(), next = more.home.next(), { stageId, stage, index } = stageOfLevel(data, next.id), begun = Object.values(save.stars).some((count) => count > 0);
    el.classList.add('is-bright');
    el.replaceChildren(titleScene(ctx.plus.hero.figureOf(save)), titleSign(t('头家来一碟'), t('夜市现炒 · 镬气十足')),
      h('div', { class: 'tkt-bar' },
        h('button', { class: 'tkt-help tk-on', type: 'button', onclick: () => ctx.show('help') }, h('i', null, '?'), t('怎么玩')), h('i', { class: 'tkt-gap' }),
        otherLanguages().map((id) => h('button', { class: 'tk-langbtn tk-on', type: 'button', lang: id, onclick: () => on.language(id) }, LANGUAGES[id])),
        settingToggle('sfx', 'sound', t('音效')), settingToggle('music', 'music', t('音乐'))),
      h('div', { class: 'tkt-go' },
        h('button', { class: 'tkb-red tk-on', type: 'button', onclick: () => on.toHome() }, begun ? t('继续开档') : t('开档')),
        h('p', { class: 'tkt-go__line' }, TRIAL ? t('试玩版') + ' · ' : '', begun ? stage.name + (next.endless ? '' : ` · ${levelNumber(data, stageId, index)}`) : t('从路边炒档到酒楼')),
        ctx.keepsProgress === false && h('p', { class: 'tk-warn' }, t('这个浏览器存不了进度，关掉页面就要从头玩'))));
  }
  const title = {
    el: h('section', { class: 'tk-screen tk-title', hidden: true }),
    render() {
      if (BRIGHT) { brightTitle(this.el); return; }
      const windowEl = h('div', { class: 'tk-title__window' });
      this.el.replaceChildren(
        h('div', { class: 'tk-title__tools' },
          // every other language by its own name, so that whoever needs it can read it
          otherLanguages().map((id) => h('button', { class: 'tk-langbtn tk-on', type: 'button', lang: id, onclick: () => on.language(id) }, glyph('globe'), LANGUAGES[id])),
          settingToggle('sfx', 'sound', t('音效')),
          settingToggle('music', 'music', t('音乐'))),
        h('div', { class: 'tk-sign' },
          h('p', { class: 'tk-sign__strip' }, t('夜市现炒 · 镬气十足')),
          h('h1', { class: 'tk-sign__name' }, t('头家来一碟'))),
        ...(TRIAL ? [extra.titleBadge()] : []),
        windowEl,
        h('div', { class: 'tk-title__foot' },
          h('p', { class: 'tk-neon' }, t('从路边炒档到酒楼')),
          button(t('开档'), { variant: 'red', cls: 'tk-btn--big', onclick: () => on.toHome() }),
          button(t('怎么玩'), { variant: 'ghost', icon: 'help', cls: 'tk-btn--small', onclick: () => ctx.show('help') }),
          ctx.keepsProgress === false && h('p', { class: 'tk-warn' }, t('这个浏览器存不了进度，关掉页面就要从头玩'))));
      on.front({ stageId: homeStageId(data, ctx.getSave()), el: windowEl, look: 'shop' });
    },
  };

  /* -------------------------------------------------------------------- map */
  // A venue the shop has not grown into yet: a picture of what it will be, and in plain words
  // what brings it and how far the player has come.
  function closedVenue(stage, need) {
    const menu = unbroken(stage.recipes.map((id) => data.RECIPES[id].name), t('、'));
    return h('div', { class: 'tk-closed' },
      h('div', { class: 'tk-closed__note' },
        h('p', { class: 'tk-closed__rule' },
          h('span', { class: 'tk-nowrap' }, t`「${need.name}」`, h('b', null, t`${need.levels} 关`), t('都过了，')),
          h('span', { class: 'tk-nowrap' }, t`就大装修成「${stage.name}」`)),
        h('div', { class: 'tk-closed__meter' }, h('i', { style: { width: (need.have / need.levels) * 100 + '%' } })),
        h('p', { class: 'tk-closed__have' }, t`已经过了 ${need.have} 关，还差 ${need.levels - need.have} 关`)),
      h('p', { class: 'tk-closed__menu' }, t('到时候卖：'), menu),
      button(t`回「${need.name}」继续`, { variant: 'yellow', icon: 'back', onclick: () => ctx.show('map', { stageId: need.stageId }) }));
  }

  function levelPlate(stageId, stage, i, isNext) {
    const level = stage.levels[i], open = isLevelOpen(stage, i), number = levelNumber(data, stageId, i);
    return h('li', null, h('button', {
      class: `tk-plate ${open ? (isNext ? 'is-next' : '') : 'is-locked'} tk-on`, type: 'button',
      'aria-label': t`第 ${number} 关 ${level.name}` + (open ? '' : t('（未解锁）')),
      onclick: () => (open ? ctx.show('intro', { level }) : ctx.toast(t('先在上一关拿到一颗星'))),
    },
      h('span', { class: 'tk-plate__no' }, String(number)),
      h('span', { class: 'tk-plate__name' + (level.name.length > 6 ? ' is-long' : '') }, level.name),
      open ? stars(starsOf(level.id)) : h('span', { class: 'tk-plate__hint' }, glyph('lock')),
      extra.plateTag(level)));
  }

  // The level to play next in a venue (-1: none), and the round the map opens at.
  const nextIn = (stage) => stage.levels.findIndex((l, i) => isLevelOpen(stage, i) && starsOf(l.id) === 0);
  const roundNow = (stage) => { const next = nextIn(stage); return roundOf(next < 0 ? stage.levels.length - 1 : next); };
  let mapRound = null;         // { stageId, round }: the round the player turned to; forgotten when the map is left

  // The three rounds of a venue, each with its stars.
  function roundTabs(stageId, stage, shown) {
    return h('nav', { class: 'tk-rounds', 'aria-label': t('第几轮') }, Array.from({ length: ROUNDS }, (_, round) => {
      const first = round * LEVELS_IN_ROUND, levels = stage.levels.slice(first, first + LEVELS_IN_ROUND), open = isLevelOpen(stage, first);
      const earned = levels.reduce((sum, level) => sum + starsOf(level.id), 0);
      return h('button', {
        class: 'tk-round tk-on' + (round === shown ? ' is-current' : '') + (open ? '' : ' is-locked'), type: 'button', 'aria-pressed': String(round === shown),
        onclick: () => { if (round !== shown) ctx.show('map', { stageId, round }); },
      },
        h('b', null, data.STORY[stageId]?.rounds[round]?.title ?? t`第 ${round + 1} 轮`),
        open ? h('span', null, glyph('star'), `${earned}/${levels.length * 3}`) : h('span', null, glyph('lock'), t`过第 ${levelNumber(data, stageId, first - 1)} 关`));
    }));
  }

  // Where the story of the shown round stands: why it began, what it is after, how it ended.
  function chapterLine(stageId, stage, round) {
    const chapter = data.STORY[stageId]?.rounds[round], first = round * LEVELS_IN_ROUND;
    if (!chapter || !isLevelOpen(stage, first)) return null;
    const passed = stage.levels.slice(first, first + LEVELS_IN_ROUND).filter((level) => starsOf(level.id) > 0).length;
    return h('p', { class: 'tk-stagehead__story' }, passed === LEVELS_IN_ROUND ? chapter.end : passed === 0 ? chapter.start : [h('b', null, t('目标：')), chapter.goal]);
  }

  // One round of a venue: three plates, then what they bring (a decoration in the first round, a chest
  // after it); the round's last level stands alone, with what the finished round brings behind it.
  function levelRoad(stageId, stage, round) {
    const nextIndex = nextIn(stage);
    const plate = (level) => { const i = stage.levels.indexOf(level); return levelPlate(stageId, stage, i, i === nextIndex); };
    const slots = round === 0 ? decorSlots(data, stageId) : chestSlots(data, stageId, round);
    return h('div', { class: 'tk-road' },
      slots.map((slot) => h('section', { class: 'tk-road__part' }, h('ol', { class: 'tk-road__levels' }, slot.levels.map(plate)), round === 0 ? myShop.decorCard(slot) : extra.chestCard(slot))),
      h('section', { class: 'tk-road__part tk-road__part--last' }, h('ol', { class: 'tk-road__levels' }, plate(stage.levels[(round + 1) * LEVELS_IN_ROUND - 1])),
        extra.roundCard(stageId, round), round === ROUNDS - 1 && myShop.growCard(stageId)));
  }

  // in the bright look the levels lie along a street (street.js)
  const map = BRIGHT ? createStreet(ctx, { starsOf, isLevelOpen, nextIn, accessOf, closedVenue, jokerPrize: extra.jokerPrize, chestOf: extra.chestOf, growCard: myShop.growCard,
    knownStage: (stageId) => (mapStageId = knownStage(stageId)), canBuy: (id) => canAffordUpgrade(data, ctx.getSave(), id), signOf: (id) => data.STAGES[id].name,
    endless: (id) => (ctx.plus.collection.endlessOpen(ctx.getSave(), id, data) ? ctx.plus.collection.endlessLevel(id, data, on.now()) : null) }) : {
    el: h('section', { class: 'tk-screen tk-map', hidden: true }),
    render({ stageId, round } = {}) {
      mapStageId = knownStage(stageId);
      const id = mapStageId;
      const stage = data.STAGES[id];
      const save = ctx.getSave();
      const access = accessOf(id);
      const earned = starsIn(save, stage);
      const total = stage.levels.length * 3;
      const windowEl = access.open ? myShop.mapWindow(id) : myShop.closedWindow(id);

      if (round !== undefined) mapRound = { stageId: id, round };
      const shown = mapRound?.stageId === id ? mapRound.round : roundNow(stage);
      const story = access.open ? chapterLine(id, stage, shown) : null;

      this.el.replaceChildren(
        h('header', { class: 'tk-bar' },
          iconButton('back', t('回主页'), () => on.toHome()),
          coins(save.coins),
          h('span', { class: 'tk-bar__gap' }),
          shopButton(id, 'tk-btn--small'),
          button(t('菜谱'), { variant: 'paper', icon: 'book', cls: 'tk-btn--small', onclick: () => on.openRecipes(id) }),
          iconButton('gear', t('设置'), () => ctx.show('settings'))),
        venueTabs(stageIds, id, (next) => ctx.show('map', { stageId: next })),
        h('div', { class: 'tk-mapwindow' }, windowEl,
          h('div', { class: 'tk-stagehead' + (story ? ' has-story' : '') },
            h('h2', { class: 'tk-stagehead__name' }, stage.name),
            access.open && h('div', { class: 'tk-stagehead__stars' },
              earned === total && h('span', { class: 'tk-stamp tk-stamp--big' }, t('满星')),
              glyph('star'), `${earned}/${total}`, extra.jokerPrize(earned === total)),
            story)),
        access.open ? roundTabs(id, stage, shown) : '',       // (replaceChildren would write a bare false out)
        h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },
          access.open ? levelRoad(id, stage, shown) : closedVenue(stage, access.need),
          h('div', { class: 'tk-mapfoot' },
            access.open && extra.endlessPlate(id),
            // the whole road: fifteen venues, the later ones still to come
            h('button', { class: 'tk-allroad tk-on', type: 'button', onclick: () => ctx.show('journey') },
              glyph('map'), h('span', null, h('b', null, t('大关地图')), h('small', null, t`一共 ${VENUES} 个大关，后面的陆续开张`)), glyph('next'))))));
      if (access.open) on.front({ stageId: id, el: windowEl, look: 'map', clip: true, foot: STAGEHEAD_H + (story ? STORY_H : 0) });
    },
    leave() { mapRound = null; },
    // On a short screen the road can be longer than its room: it opens at the part with the level to play next.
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
      h('span', { class: 'tk-note__tag' }, glyph('bulb'), t('头家提示')),
      h('p', { class: 'tk-note__text' }, level.intro.tip));
  }

  function introNote(level) {
    if (level.intro?.dish) {
      const recipe = data.RECIPES[level.intro.dish];
      const dish = plainDish(level.intro.dish);
      return h('div', { class: 'tk-note' },
        h('span', { class: 'tk-note__tag' }, t('新菜上档')),
        h('div', { class: 'tk-note__head' },
          dishIcon(data, icons, dish),
          h('div', null,
            h('h3', { class: 'tk-note__name' }, recipe.name),
            h('p', { class: 'tk-note__sub' }, `${BRIGHT ? '' : recipe.latin + ' · '}${rm(priceOf(stageOfLevel(data, level.id).stageId, level.intro.dish))}`))),
        h('p', { class: 'tk-note__text' }, t`用${data.STATIONS[recipe.station].name}做，照这个顺序下料：`),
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
        ? [t('单子上有这个章：'), t`下完料、${commitVerb}之前`, t`多放一份${ingredientName(data, mod.add)}。`]
        : [t('单子上有这个章：'), t`别放${ingredientName(data, mod.skip)}，`, t('其他照旧。')];
      const price = mod.price > 0 ? t`多收 ${rm(mod.price)}` : mod.price < 0 ? t`少收 ${rm(-mod.price)}` : null;
      return h('div', { class: 'tk-note' },
        h('span', { class: 'tk-note__tag' }, t('新要求')),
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
    intro.render({ level, again: true });
    intro.el.querySelector('.tk-scroll').scrollTop = top;
  }

  // 「加炉头」 on the board of a level: one tap buys the second wok where it is needed, and the stall above shows it.
  const woksOf = (stageId) => computeLoadout(ctx.getSave(), stageId, data).slots.wok ?? 1;
  const WOK_FROM = 'hawker-5';           // the level whose story asks for it
  let wokJustBought = null;
  function wokOffer(level, stageId, rerender) {
    const save = ctx.getSave(), upgrade = upgradesOn(save, stageId, data).find((one) => one.levels.some(({ effect }) => effect.slots?.wok)), has = save.upgrades[stageId]?.[upgrade?.id] ?? 0, next = upgrade?.levels[has];
    const ready = wokJustBought === level.id;
    if (!upgrade || level.endless || (!ready && (!next || (level.id === WOK_FROM ? has > 0 : save.coins < next.cost || !starsOf(WOK_FROM))))) return null;
    const pic = h('img', { class: 'tkb-offer__pic', src: 'assets/kitchen/wok-iron.webp', alt: '' });
    if (ready) return h('div', { class: 'tkb-offer is-ready' }, pic, h('b', null, has > 1 ? t('三镬已就绪') : t('双镬已就绪')), glyph('check'));
    return h('div', { class: 'tkb-offer' }, h('b', null, upgrade.name), pic, h('button', { class: 'tkb-yellow tk-on' + (save.coins < next.cost ? ' is-poor' : ''), type: 'button', 'aria-label': t`买${upgrade.name}，${next.cost} 金币`,
      onclick: () => {
        if (save.coins < next.cost) { ctx.sfx('error'); ctx.toast(t`金币不够，还差 ${next.cost - save.coins}`); return; }
        wokJustBought = level.id;
        on.buy(stageId, upgrade.id);
        rerender();
      } }, '+1', h('i', { class: 'tk-coin' }), String(next.cost)));
  }

  const intro = {
    el: h('section', { class: 'tk-screen tk-intro', hidden: true }),
    render({ level, again = false }) {
      const { stageId, stage, index } = stageOfLevel(data, level.id);
      mapStageId = stageId;        // "back to the map" returns to this level's venue
      if (!again) wokJustBought = null;
      const menu = unbroken(level.recipes.map((id) => data.RECIPES[id].name), t('、'));
      const shownAt = again ? -Infinity : performance.now();      // the guard is for a card that just came up, not for one redrawn after a choice
      const begin = (how) => () => {
        if (performance.now() - shownAt < INTRO_GUARD_MS || startButton.classList.contains('is-busy')) return;
        // Building another venue's kitchen takes a moment: show it, and let that be painted first.
        startButton.classList.add('is-busy');
        startButton.querySelector('span').textContent = t('备料中…');
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (intro.el.hidden || on.play(level.id, how) !== false) return;
          intro.render({ level, again: true });     // not enough stamina: the card is as before
        }));
      };
      const startButton = BRIGHT ? redButton(t('开档'), begin(), extra.levelPrice()) : button(t('开档'), { variant: 'red', cls: 'tk-btn--big', onclick: begin() });
      if (!BRIGHT) startButton.append(extra.levelPrice());
      // Not before a level has been played: until then there is nothing to have an opinion about.
      const played = Object.values(ctx.getSave().stars).some((count) => count > 0);
      if (BRIGHT) {
        const back = () => (level.endless ? on.toMap() : on.toMap(stageId, roundOf(index))), redraw = () => rerenderIntro(level), names = level.recipes.map((id) => data.RECIPES[id].name), sweeps = passCard.sweepRow(level, () => intro.el), fresh = starsOf(level.id) === 0 ? [extra.newNote(level), introNote(level)].filter(Boolean) : [];
        const offer = fresh.length && level.id !== WOK_FROM ? null : wokOffer(level, stageId, redraw), notes = [...fresh, starsOf(level.id) === 0 && !offer && tipNote(level)];
        this.el.classList.add('is-bright');
        this.el.classList.toggle('has-notes', fresh.length > 0 || !!sweeps);
        this.el.replaceChildren(
          topBar(stage.name, { label: t('回地图'), go: back }, coins(ctx.getSave().coins)),
          h('div', { class: 'tk-scroll' },
            stallScene({ who: ctx.plus.hero.figureOf(ctx.getSave()), stageId, woks: woksOf(stageId), sign: width(names.slice(0, 2).join(' · ')) > 13 ? names[0] : names.slice(0, 2).join(' · ') }),
            level.endless ? extra.endlessBoard(level, stage) : h('div', { class: 'tk-board' },
              h('h2', { class: 'tk-board__name', style: fitted(`${levelNumber(data, stageId, index)} · ${level.name}`) }, h('b', null, levelNumber(data, stageId, index)), ' · ', level.name),
              h('p', { class: 'tkb-chalk' }, t`${shiftWord(stage)} ${level.customers} 位客人`, level.theme ? h('small', { class: 'tk-board__theme' }, THEMES[level.theme].name) : (index + 1) % LEVELS_IN_ROUND === 0 && h('small', { class: 'tk-board__theme is-dare' }, t('挑战关'))),
              level.story && h('p', { class: 'tk-board__story' }, level.story),
              h('ul', { class: 'tk-board__goals' }, level.stars.map((goal, i) => h('li', null, h('span', { class: 'tkb-goal' }, Array.from({ length: i + 1 }, () => glyph('star'))), h('i', { class: 'tk-board__dots' }), h('b', null, rm(goal, 0))))),
              offer),
            h('div', { class: 'tkb-extras' },
              notes,
              extra.kit(level, () => intro.el),
              sweeps)),
          h('div', { class: 'tkb-foot' }, startButton, played && creamButton(t('摆食材'), begin({ arrange: true }))));
        return;
      }
      this.el.replaceChildren(h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tk-col--middle' },
        level.endless ? extra.endlessBoard(level, stage) : h('div', { class: 'tk-board' },
          h('p', { class: 'tk-board__no' }, t`${stage.name} · 第 ${levelNumber(data, stageId, index)} 关`),
          h('h2', { class: 'tk-board__name' }, level.name, level.theme && h('small', { class: 'tk-board__theme' }, THEMES[level.theme].name)),
          level.story && h('p', { class: 'tk-board__story' }, level.story),
          h('ul', { class: 'tk-board__goals' }, level.stars.map((goal, i) =>
            h('li', null, stars(i + 1, 'tk-stars--chalk'), h('i', { class: 'tk-board__dots' }), h('b', null, rm(goal, 0))))),
          h('p', { class: 'tk-board__meta' }, h('span', { class: 'tk-nowrap' }, t`${shiftWord(stage)} ${level.customers} 位客人`), t(' · 卖'), menu)),
        // what is new and the advice: for the first time; whoever has been here knows
        starsOf(level.id) === 0 && [extra.newNote(level), introNote(level), tipNote(level)],
        extra.sheets(level, () => rerenderIntro(level)),
        extra.shelf(level, () => rerenderIntro(level)),
        h('div', { class: 'tk-actions' },
          startButton,
          passCard.sweepRow(level, () => intro.el),
          h('div', { class: 'tk-actions__row' },
            button(t('回地图'), { variant: 'ghost', icon: 'back', onclick: () => (level.endless ? on.toMap() : on.toMap(stageId, roundOf(index))) }),
            played && button(t('摆食材'), { variant: 'ghost', icon: 'swap', onclick: begin({ arrange: true }) }))))));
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
  let inEndless = false, inCourt = null;         // the level in play is a 不打烊; it is 美食中心 (the level)
  const pause = {
    el: h('section', { class: 'tk-overlay tk-pause', hidden: true }),
    render() {
      this.el.replaceChildren(h('div', { class: 'tk-panel' },
        h('h2', { class: 'tk-panel__title' }, t('休息一下')),
        // hide the overlay right away; main.js un-freezes the level in on.resume()
        button(t('继续营业'), { variant: 'red', icon: 'play', onclick: () => { ctx.show('hud'); on.resume(); } }),
        h('div', { class: 'tk-panel__row' },
          button(t('重新开档'), { variant: 'paper', icon: 'retry', onclick: () => on.retry() }),
          // what is bought now is not on the counter of the level in play: the shop says so
          !inCourt && shopButton(mapStageId, '', () => ctx.show('shop', { stageId: mapStageId, midLevel: true }))),
        h('div', { class: 'tk-panel__row' },
          button(t('看菜谱'), { variant: 'paper', icon: 'book', onclick: () => (inCourt ? ctx.show('recipes', { dishes: inCourt.recipes }) : on.openRecipes(mapStageId)) }),
          button(t('怎么玩'), { variant: 'paper', icon: 'help', onclick: () => ctx.show('help', { stageId: mapStageId }) })),
        button(t('摆食材'), { variant: 'paper', icon: 'swap', cls: 'tk-btn--small', onclick: () => on.arrange() }),
        // 不打烊 has no last customer: leaving it closes the shop and brings the bill (main.js)
        button(inEndless ? t('收档算账') : t('回主页'), { variant: 'ghost', icon: inEndless ? 'star' : 'home', onclick: () => (inEndless ? on.closeShop() : on.toHome()) }),
        h('div', { class: 'tk-panel__toggles' },
          settingToggle('sfx', 'sound', t('音效'), t('音效')),
          settingToggle('music', 'music', t('音乐'), t('音乐')),
          settingToggle('hints', 'bulb', t('菜谱提示'), t('提示')))));
    },
  };

  /* ------------------------------------------------------- arranging the trays */
  // How a tray is moved, shown by a hand that goes from one tray to the next, over and over, until the
  // player puts a finger down. It lies over the canvas and takes no touches.
  function dragHand(screen, { from, to }) {
    const hand = h('i', { class: 'tk-arrange__hand', 'aria-hidden': 'true', style: { '--x0': from.x + 'px', '--y0': from.y + 'px', '--x1': to.x + 'px', '--y1': to.y + 'px' } }, glyph('hand'));
    const away = (event) => {
      if (hand.isConnected && event.target.closest && event.target.closest('button')) return;
      hand.remove();
      window.removeEventListener('pointerdown', away, true);
    };
    window.addEventListener('pointerdown', away, true);
    return hand;
  }
  function dishRow(level, chosen, choose) {
    const recipe = data.RECIPES[chosen], mods = level.mods.filter((mod) => mod.startsWith(chosen + '.')).map((mod) => mod.slice(chosen.length + 1));
    // what a customer may want left out is still a step; what may come on top is marked with a plus
    const steps = variantIngredients(data, { recipe: chosen, mods: mods.filter((mod) => recipe.mods[mod].add) }).map((step, i) => ({ ...step, mark: step.extra ? '+' : String(i + 1) }));
    ctx.markTrays(steps);
    return h('div', { class: 'tk-dishrow' },
      h('div', { class: 'tk-dishrow__all', role: 'radiogroup', 'aria-label': t('这一关的菜') }, level.recipes.map((id) => h('button', { class: 'tk-dishrow__one tk-on' + (id === chosen ? ' is-on' : ''), type: 'button', role: 'radio', 'aria-checked': String(id === chosen), 'aria-label': data.RECIPES[id].name, onclick: () => choose(id) },
        dishIcon(data, icons, plainDish(id))))),
      h('div', { class: 'tk-dishrow__steps' }, h('b', null, recipe.name), steps.map(({ id, mark, extra }) => h('span', { class: 'tk-traymark' + (extra ? ' is-extra' : '') }, h('i', null, mark), nameTag(data, id)))));
  }

  // A board over the customers; the trays below it are moved on the canvas (src/arrange.js).
  // On it stand the dishes of this level: the chosen one says what goes in, in order, and the trays it needs
  // carry the same numbers (hud.js markTrays), so that they can be put within reach.
  const arrange = {
    el: h('section', { class: 'tk-arrange', hidden: true }),
    render({ start = false, demo = null, stageId, level, stageDef, chosen = level?.recipes[0] } = {}) {
      const again = (more) => this.render({ start, stageId, level, stageDef, chosen, ...more });
      this.el.replaceChildren(demo ? dragHand(this.el, demo) : '', h('div', { class: 'tk-panel tk-arrange__board' },
        h('h2', { class: 'tk-panel__title' }, t('摆食材')),
        level && dishRow(level, chosen, (id) => { ctx.sfx('tap'); again({ chosen: id }); }),
        layoutPicker(ctx.getSave(), stageId, data, (id) => { if (on.layOut(id)) again(); }, stageDef),
        h('div', { class: 'tk-panel__row' },
          button(t('恢复原样'), { variant: 'paper', icon: 'retry', onclick: () => on.arrangeReset() }),
          button(start ? t('摆好，开档') : t('摆好了'), { variant: 'red', icon: 'check', onclick: () => on.arrangeDone() }))));
    },
  };

  /* ----------------------------------------------------------------- result */
  let stampTimers = [];
  let billShop = null;           // a 升级 button on the bill and its venue, to keep its dot up to date (the bill has none now)

  function nextStarLine(level, run) {
    const goal = level.stars[run.stars];
    if (goal === undefined) return null;
    return h('p', { class: 'tk-bill__next' },
      h('span', { class: 'tk-nowrap' }, glyph('star'), run.stars === 0 ? t`第一颗星 ${rm(goal, 0)}` : t`下一颗星 ${rm(goal, 0)}`), ' · ',
      h('span', { class: 'tk-nowrap' }, t('还差 '), h('b', null, rm(goal - run.money))));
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
      extra.refreshGrowButton();
      if (!billShop?.el.isConnected) return;
      const fresh = shopButton(billShop.stageId);
      billShop.el.replaceWith(fresh);
      billShop.el = fresh;
    },
    render({ level, result: run, reward, gifts, news = null, gained = null }) {
      this.leave();
      this.el.classList.remove('is-bright');
      stampTimers = [];
      const later = (fn, ms) => { stampTimers.push(setTimeout(fn, ms)); };
      const put = (nodes) => this.el.replaceChildren(...nodes);
      if (level.court) { billShop = null; this.el.classList.add('is-bright'); foodCourt.courtBill({ level, run, reward, gifts, gained }, { put, later }); return; }
      const { stageId, stage, index } = stageOfLevel(data, level.id);
      mapStageId = stageId;
      if (level.endless) { billShop = null; this.el.classList.toggle('is-bright', BRIGHT); put([extra[BRIGHT ? 'brightEndlessBill' : 'endlessBill']({ level, stage, run, reward, gifts, gained }, later)].flat()); return; }
      const nextLevel = stage.levels[index + 1];
      const canGoOn = nextLevel && (run.stars >= 1 || starsOf(level.id) >= 1);
      const nextVenueId = stageIds[stageIds.indexOf(stageId) + 1];
      const moveOn = !nextLevel && nextVenueId && accessOf(nextVenueId).open ? nextVenueId : null;

      // What moves on the bill, one thing after the other: the stars are stamped, the coins run up, then
      // the experience (plusmenus.js billLife). Leaving the bill stops what has not happened yet.
      const stamps = [0, 1, 2].map((i) => h('i', { class: 'tk-starstamp' + (i < run.stars ? ' is-earned' : '') }, glyph('star')));
      stamps.slice(0, run.stars).forEach((stamp, i) => later(() => {
        stamp.classList.add('is-stamped');
        ctx.sfx('star');
      }, STAR_STAMP_FIRST_MS + i * STAR_STAMP_EVERY_MS));
      const coinsGot = h('b', null, '+0');
      later(() => { if (reward.coins > 0) ctx.sfx('coin'); extra.countUp(coinsGot, reward.coins); }, COINS_AT_MS);

      billShop = null;
      const retry = (big) => button(t('再来一次'), { variant: big ? 'red' : 'paper', icon: 'retry', cls: big ? 'tk-btn--big' : '', onclick: () => on.retry() });
      // where the player goes from here; when the shop has got something new, he sees that first
      const onward = canGoOn ? { label: t('下一关'), icon: 'next', go: () => on.next() }
        : moveOn ? { label: t`进${data.STAGES[moveOn].name}`, icon: 'next', go: () => goToVenue(moveOn) }
          : { label: t('再来一次'), icon: 'retry', go: () => on.retry() };
      const primary = news
        ? button(onward.label, { variant: 'red', icon: onward.icon, cls: 'tk-btn--big', onclick: () => ctx.show('reward', { news, onward: { ...onward, map: () => on.toMap() } }) })
        : button(onward.label, { variant: 'red', icon: onward.icon, cls: 'tk-btn--big', onclick: onward.go });
      if (BRIGHT) {
        const goal = level.stars[run.stars], best = Object.entries(run.dishes ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0] ?? level.recipes[0], save = ctx.getSave();
        const line = (name, value) => h('div', { class: 'tkb-line' }, h('span', null, name), h('b', null, value));
        // One thing that would help, and only while a star is missing and it can be paid for.
        const help = goal === undefined ? null : upgradesOn(save, stageId, data).map((one) => ({ ...one, next: one.levels[save.upgrades[stageId]?.[one.id] ?? 0] })).find(({ next }) => next && next.cost <= save.coins);
        this.el.classList.add('is-bright');
        this.el.replaceChildren(
          topBar(t('收档啦'), { label: t('主页'), icon: 'home', go: () => on.toHome() }),
          h('div', { class: 'tk-scroll' },
            billScene({ who: ctx.plus.hero.figureOf(save), dish: best, stars: run.stars }),
            h('div', { class: 'tkb-sheet' },
              h('div', { class: 'tk-bill__stars' }, stamps),
              h('div', { class: 'tkb-receipt' },
                h('h3', { style: fitted(`${levelNumber(data, stageId, index)} · ${level.name}`) }, `${levelNumber(data, stageId, index)} · ${level.name}`),
                h('div', { class: 'tkb-line is-sum' }, h('span', null, t('营业额')), reward.newBest && reward.hadBest && h('em', { class: 'tkb-best' }, t('新纪录')), h('b', null, rm(run.money, 0))),
                goal !== undefined && h('div', { class: 'tkb-near' }, h('span', null, [t('距离一星还差'), t('距离二星还差'), t('距离三星还差')][run.stars], ' ', h('b', null, rm(Math.max(1, Math.ceil(goal - run.money)), 0))), h('div', { class: 'tkb-near__bar' }, h('i', { style: { '--share': Math.min(99, Math.floor((run.money / goal) * 100)) + '%' } }), h('b', null, Math.min(99, Math.floor((run.money / goal) * 100)) + '%'))),
                h('div', { class: 'tkb-counts' }, line(t('上菜'), t`${run.served} 位`), line(t('跑掉'), t`${run.lost} 位`), line(t('烧焦'), t`${run.burnt} 份`))),
              h('div', { class: 'tkb-got' }, h('div', { class: 'tkb-got__coins' }, h('i', { class: 'tk-coin' }), coinsGot), extra.billLife(reward, gained, later)),
              extra.billGifts(gifts),
              help && h('div', { class: 'tkb-tip' }, h('img', { src: 'assets/kitchen/wok-iron.webp', alt: '' }), h('span', null, t`试试升级「${help.name}」`), yellowButton(t('去升级'), () => ctx.show('shop', { stageId }))))),
          h('div', { class: 'tkb-foot is-bill' }, (canGoOn || moveOn) && creamButton(t('再来一次'), () => on.retry()),
            redButton(onward.label, news ? () => ctx.show('reward', { news, onward: { ...onward, map: () => on.toMap() } }) : onward.go)));
        return;
      }
      // how the shift went, in one quiet line
      const went = [`${t('上菜')} ${t`${run.served} 位`}`, run.lost > 0 && `${t('跑掉')} ${t`${run.lost} 位`}`, run.perfects > 0 && `${t('刚刚好')} ${t`${run.perfects} 份`}`].filter(Boolean).join(' · ');

      // The bill tells what the level brought and offers one way on. Nothing here sends the player off to
      // spend points or coins: who wants that knows where the home page is.
      this.el.replaceChildren(h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tk-col--middle' },
        h('div', { class: 'tk-bill' },
          h('div', { class: 'tk-bill__head' }, h('b', null, t('头家来一碟')), h('span', null, t('收档单'))),
          h('p', { class: 'tk-bill__level' }, t`${stage.name} · 第 ${levelNumber(data, stageId, index)} 关 · ${level.name}`),
          h('div', { class: 'tk-bill__stars' }, stamps),
          nextStarLine(level, run),
          h('p', { class: 'tk-bill__went' }, went),
          h('div', { class: 'tk-bill__total' }, h('span', null, t`${shiftWord(stage)}收入`), h('b', null, rm(run.money))),
          h('div', { class: 'tk-bill__coins' },
            h('span', null, t('金币')), h('i', { class: 'tk-coin' }), coinsGot,
            reward.newBest && reward.hadBest && h('span', { class: 'tk-stamp tk-stamp--big tk-bill__best' }, t('新纪录'))),
          extra.billLife(reward, gained, later),
          extra.billGifts(gifts)),
        h('div', { class: 'tk-actions' },
          primary,
          h('div', { class: 'tk-actions__row' },
            (canGoOn || moveOn) && retry(false),
            button(t('主页'), { variant: 'paper', icon: 'home', onclick: () => on.toHome() }))))));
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
        for (const [amount, names] of byAmount) tags.push(`${names.join(t('、'))} +${tidyRm(amount)}`);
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
      const rows = upgradesOn(save, id, data).map((upgrade) => {
        const level = bought[upgrade.id] ?? 0;
        const next = upgrade.levels[level];
        const price = next
          ? h('button', {
            class: 'tk-price tk-on', type: 'button', disabled: save.coins < next.cost,
            'aria-label': t`买${upgrade.name}，${next.cost} 金币`,
            onclick: () => on.buy(id, upgrade.id),
          }, h('i', { class: 'tk-coin' }), h('span', null, String(next.cost)))
          : h('span', { class: 'tk-price tk-price--max' }, t('已满级'));
        return h('li', { class: 'tk-upgrade' },
          h('div', { class: 'tk-upgrade__text' },
            h('h3', { class: 'tk-upgrade__name' }, upgrade.name,
              upgrade.levels.length > PIPS_MOST ? h('span', { class: 'tk-tag' }, t`${level}/${upgrade.levels.length} 级`)
                : h('span', { class: 'tk-pips', 'aria-label': t`${level}/${upgrade.levels.length} 级` },
                  upgrade.levels.map((_, i) => h('i', { class: i < level ? 'is-on' : '' })))),
            next && h('p', { class: 'tk-upgrade__tags' }, effectTags(next.effect).map((tag) => h('span', { class: 'tk-tag' }, tag)))),
          price);
      });
      const about = () => [h('ul', { class: 'tk-about' }, upgradesOn(save, id, data).map(({ name, desc }) => h('li', null, h('b', null, name), h('span', null, desc)))), midLevel && h('p', null, t('现在买的，下次开档就用得上。'))];      // the level in play keeps the counter it started with
      // A window on the shop itself, where what was bought drops in.
      this.lookAt = midLevel ? null : id;
      this.el.classList.toggle('has-window', this.lookAt !== null);
      this.el.replaceChildren(
        sheetBar(t('升级店面'), () => ctx.closeSheet(), coins(save.coins), about),
        ...[sheetTabs('shop', id, { midLevel }), this.lookAt && h('div', { class: 'tks-window' })].filter(Boolean),   // no tabs while a single venue is open
        h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },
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
          h('h3', { class: 'tk-recipe__name' }, t('还没学会的菜')),
          h('p', { class: 'tk-recipe__sub' }, t`第 ${levelNumber(data, stageIdOf(stage), firstLevel)} 关开卖`)));
    }
    const dish = plainDish(recipeId);
    const mods = Object.values(recipe.mods).map((mod) =>
      h('li', null,
        h('span', { class: 'tk-stamp' }, mod.label),
        h('span', null,
          mod.add ? t`多放${ingredientName(data, mod.add)}` : t`不放${ingredientName(data, mod.skip)}`,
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
    // dishes: only these, as sold in 美食中心
    render({ stageId, kitchen = false, dishes = null } = {}) {
      if (dishes) {
        const home = (id) => data.STAGES[stageIds.find((one) => data.STAGES[one].recipes.includes(id))];
        this.el.replaceChildren(sheetBar(t('菜谱'), () => ctx.closeSheet()), h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' }, h('ul', { class: 'tk-recipelist' }, dishes.map((id) => recipeCard(home(id), id))))));
        return;
      }
      const id = knownStage(stageId);
      const stage = data.STAGES[id];
      // one chapter per station, in the order the stations stand on the counter
      const chapters = stage.stations.map(({ type }) => {
        const ids = stage.recipes.filter((recipeId) => data.RECIPES[recipeId].station === type);
        return ids.length > 0 && h('section', { class: 'tk-chapter' },
          h('h3', { class: 'tk-chapter__name' }, data.STATIONS[type].name, h('small', null, t`${ids.length} 样`)),
          h('ul', { class: 'tk-recipelist' }, ids.map((recipeId) => recipeCard(stage, recipeId))));
      });
      this.el.replaceChildren(
        sheetBar(kitchen ? t('后厨') : t('菜谱'), () => ctx.closeSheet(), null, () => h('p', null, t('从左到右照顺序下料，带「+」的是客人加的料。'))),
        ...[kitchen && kitchenTabs(ctx, 'recipes'), sheetTabs('recipes', id, { kitchen })].filter(Boolean),
        h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },
          chapters)));
    },
  };

  /* ------------------------------------------------------------------- help */
  const help = createHelp({ data, icons, closeSheet: ctx.closeSheet, stageIdOr: knownStage, moreSteps: extra.helpSteps });

  /* --------------------------------------------------------------- settings */
  const settings = {
    el: h('section', { class: 'tk-overlay tk-settings', hidden: true }),
    render() {
      this.el.replaceChildren(h('div', { class: 'tk-panel' },
        h('h2', { class: 'tk-panel__title' }, t('设置')),
        h('div', { class: 'tk-langs', role: 'group', 'aria-label': t('语言') }, glyph('globe'),
          Object.entries(LANGUAGES).map(([id, name]) => h('button', {
            class: 'tk-langs__one tk-on' + (id === language() ? ' is-current' : ''), type: 'button', lang: id, 'aria-pressed': String(id === language()),
            onclick: () => { if (id !== language()) on.language(id); },
          }, name))),
        settingSwitch('sfx', 'sound', t('音效')),
        settingSwitch('music', 'music', t('音乐')),
        'vibrate' in navigator && settingSwitch('buzz', 'buzz', t('震动')),
        settingSwitch('hints', 'bulb', t('菜谱提示'), t('在客人的单子上显示下料顺序')),
        (TRIAL || ctx.keepsProgress === false || ctx.getSettings().unlockAll) && settingSwitch('unlockAll', 'lock', t('全部解锁'), t('所有店面和关卡直接开放'), t('（试玩用）')),
        // 礼包码 (codesheet.js): the whole line opens the panel where a code is typed
        h('button', { class: 'tk-switch tk-switch--go tk-on', type: 'button', onclick: () => ctx.show('giftcode') },
          h('span', { class: 'tk-switch__icon' }, glyph('gift')), h('span', { class: 'tk-switch__text' }, h('b', null, t('礼包码'))), h('span', { class: 'tk-switch__knob' }, t('输入'))),
        ctx.keepsProgress === false && h('p', { class: 'tk-warn' }, t('这个浏览器存不了进度：关掉页面后星星和金币会清零。想直接看后面的店，可以开「全部解锁」。')),
        h('div', { class: 'tk-panel__row' },
          button(t('怎么玩'), { variant: 'paper', icon: 'help', onclick: () => ctx.show('help') }),
          // only offered when the game can actually run the guided levels again
          on.replayTutorial && button(t('重看新手教学'), { variant: 'paper', icon: 'retry', onclick: () => { on.replayTutorial(); ctx.toast(t('下次开档会再教一次')); } })),
        button(t('好了'), { variant: 'red', onclick: () => ctx.closeSheet() }),
        h('p', { class: 'tk-build' }, t`版本 ${VERSION}`)));
    },
  };

  /** The shell calls this when a level starts. */
  function levelStarted(level) {
    inEndless = !!level.endless;
    inCourt = level.court ? level : null;
    if (!inCourt) mapStageId = stageOfLevel(data, level.id).stageId;
  }

  // the sheets of what comes on top of cooking
  const foodCourt = ctx.plus.createCourt({ ...ctx, extra });
  const more = { court: foodCourt.court, delivery: ctx.plus.createDelivery({ ...ctx, extra }), ...ctx.plus.createCollection(ctx), friends: ctx.plus.createFriends(ctx), news: ctx.plus.createNews({ ...ctx, steps: extra.helpSteps }), ...ctx.plus.createHome({ ...ctx, extra }), ...ctx.plus.createHeroPanel(ctx), who: ctx.plus.createWhoScreen(ctx), ...ctx.plus.createDaily(ctx), pass: passCard.pass, ...ctx.plus.createCodeSheet(ctx), ...ctx.plus.createPackSheet(ctx), journey: ctx.plus.createJourney({ ...ctx, accessOf }), ...ctx.plus.createStaff(ctx), ...ctx.plus.createDraw(ctx), ...ctx.plus.createMail(ctx), tryout: extra.tryout };
  return { title, map, ...myShop.screens, intro, pause, arrange, result, shop, recipes, help, settings, ...more, extra, levelStarted };
}
