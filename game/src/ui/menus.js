// Every screen that is not the in-level HUD: title, map, level intro, pause, result bill,
// upgrade shop, recipe book and the settings sheet. Each screen is { el, render(params) };
// render() rebuilds the screen from the current save, so the shell (ui.js) can simply call
// it again whenever the save changes.
import { h, glyph, rm } from './dom.js';
import { variantIngredients, ingredientName, ingredientIcon, dishIcon, plainDish } from './dishes.js';

const TITLE = '头家来一碟';
const STAR_STAMP_FIRST_MS = 550;   // pause before the first star is stamped on the bill
const STAR_STAMP_EVERY_MS = 420;

const VERDICTS = [
  '今晚还不够本… 再开一次档？',
  '有赚到，继续加油！',
  '生意不错，起锅再准一点就满星。',
  '头家，今晚旺到爆！',
];

/**
 * @param {object} ctx
 *   data, icons, on            as given to createUI
 *   getSave() / getSettings()  current save and settings
 *   setSetting(key, value)     change a setting (updates the UI and tells main.js)
 *   show(screen, params)       the shell's show()
 *   closeSheet()               close the shop / recipes / settings sheet
 *   toast(text)
 *   sfx(name)                  play a UI sound if audio is available
 */
export function createMenus(ctx) {
  const { data, icons, on } = ctx;

  /* ------------------------------------------------------------ small parts */
  function button(label, { variant = 'paper', icon = null, onclick, disabled = false, cls = '' } = {}) {
    return h('button', { class: `tk-btn tk-btn--${variant} ${cls} tk-on`, type: 'button', onclick, disabled },
      icon && glyph(icon), h('span', null, label));
  }

  function iconButton(icon, label, onclick, cls = '') {
    return h('button', { class: `tk-iconbtn ${cls} tk-on`, type: 'button', 'aria-label': label, onclick }, glyph(icon));
  }

  // Round on/off button for a setting; a diagonal bar (CSS) marks "off".
  function settingToggle(key, icon, label) {
    const value = ctx.getSettings()[key];
    return h('button', {
      class: 'tk-iconbtn tk-toggle tk-on', type: 'button', 'aria-label': label, 'aria-pressed': String(value),
      onclick: () => ctx.setSetting(key, !value),
    }, glyph(icon));
  }

  function settingSwitch(key, icon, label, note) {
    const value = ctx.getSettings()[key];
    return h('button', {
      class: 'tk-switch tk-on', type: 'button', role: 'switch', 'aria-checked': String(value),
      onclick: () => ctx.setSetting(key, !value),
    },
      h('span', { class: 'tk-switch__icon' }, glyph(icon)),
      h('span', { class: 'tk-switch__text' }, h('b', null, label), note && h('small', null, note)),
      h('span', { class: 'tk-switch__knob' }, value ? '开' : '关'));
  }

  function coins(amount) {
    return h('div', { class: 'tk-coins', 'aria-label': `金币 ${amount}` }, h('i', { class: 'tk-coin' }), h('span', null, String(amount)));
  }

  function stars(count, cls = '') {
    return h('span', { class: `tk-stars ${cls}`, 'aria-label': `${count} 颗星` },
      [0, 1, 2].map((i) => h('i', { class: i < count ? 'is-on' : '' }, glyph('star'))));
  }

  // The ingredients of a dish in cooking order, each with its name: 虾 > 粿条 > 豆芽 (+ 鸡蛋).
  // `struck` names a base ingredient the dish leaves out, shown crossed out in its place.
  function steps(dish, struck = null) {
    const list = variantIngredients(data, dish);
    if (struck) list.splice(data.RECIPES[dish.recipe].steps.indexOf(struck), 0, { id: struck, extra: false, struck: true });
    return h('ol', { class: 'tk-steps' }, list.map((ing) =>
      h('li', { class: 'tk-step' + (ing.extra ? ' is-extra' : '') + (ing.struck ? ' is-struck' : '') },
        ingredientIcon(data, icons, ing.id),
        h('span', null, ingredientName(data, ing.id)))));
  }

  function stageOfLevel(levelId) {
    for (const [stageId, stage] of Object.entries(data.STAGES)) {
      const index = stage.levels.findIndex((l) => l.id === levelId);
      if (index >= 0) return { stageId, stage, index };
    }
    return null;
  }

  const starsOf = (levelId) => ctx.getSave().stars[levelId] ?? 0;
  const isUnlocked = (stage, index) => index === 0 || starsOf(stage.levels[index - 1].id) >= 1;
  const currentStageId = () => data.STAGE_ORDER.find((id) => data.STAGES[id]);

  /* ------------------------------------------------------------------ title */
  const title = {
    el: h('section', { class: 'tk-screen tk-title', hidden: true }),
    render() {
      this.el.replaceChildren(
        h('div', { class: 'tk-title__tools' },
          settingToggle('sfx', 'sound', '音效'),
          settingToggle('music', 'music', '音乐')),
        h('div', { class: 'tk-sign' },
          h('p', { class: 'tk-sign__strip' }, '夜市现炒 · 镬气十足'),
          h('h1', { class: 'tk-sign__name' }, TITLE)),
        h('div', { class: 'tk-title__foot' },
          h('p', { class: 'tk-neon' }, '从路边炒档到酒楼'),
          button('开档', { variant: 'red', cls: 'tk-btn--big', onclick: () => on.toMap() })));
    },
  };

  /* -------------------------------------------------------------------- map */
  const map = {
    el: h('section', { class: 'tk-screen tk-map', hidden: true }),
    render({ stageId = currentStageId() } = {}) {
      const stage = data.STAGES[stageId];
      const save = ctx.getSave();
      const earned = stage.levels.reduce((sum, l) => sum + starsOf(l.id), 0);
      const nextIndex = stage.levels.findIndex((l, i) => isUnlocked(stage, i) && starsOf(l.id) === 0);

      const plates = stage.levels.map((level, i) => {
        const open = isUnlocked(stage, i);
        const state = !open ? 'is-locked' : i === nextIndex ? 'is-next' : '';
        return h('li', null, h('button', {
          class: `tk-plate ${state} tk-on`, type: 'button',
          'aria-label': `第 ${i + 1} 关 ${level.name}` + (open ? '' : '（未解锁）'),
          onclick: () => (open ? ctx.show('intro', { level }) : ctx.toast('先在上一关拿到一颗星')),
        },
          h('span', { class: 'tk-plate__no' }, open ? String(i + 1) : glyph('lock')),
          h('span', { class: 'tk-plate__body' },
            h('span', { class: 'tk-plate__name' }, level.name),
            open ? stars(starsOf(level.id)) : h('span', { class: 'tk-plate__hint' }, `第 ${i + 1} 关`))));
      });

      const soon = Object.values(data.COMING_SOON).map((shop) =>
        h('li', { class: 'tk-shutter' },
          h('span', { class: 'tk-shutter__sign' }, shop.name),
          h('span', { class: 'tk-shutter__door' }, h('span', { class: 'tk-stamp tk-stamp--big' }, '即将开张')),
          h('span', { class: 'tk-shutter__sub' }, shop.sub)));

      this.el.replaceChildren(
        h('header', { class: 'tk-bar' },
          iconButton('back', '回到标题', () => on.toTitle()),
          coins(save.coins),
          h('span', { class: 'tk-bar__gap' }),
          button('升级', { variant: 'yellow', icon: 'upgrade', cls: 'tk-btn--small', onclick: () => on.openShop() }),
          button('菜谱', { variant: 'paper', icon: 'book', cls: 'tk-btn--small', onclick: () => on.openRecipes() }),
          iconButton('gear', '设置', () => ctx.show('settings'))),
        h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },
          h('div', { class: 'tk-stagehead' },
            h('div', null,
              h('h2', { class: 'tk-stagehead__name' }, stage.name),
              h('p', { class: 'tk-stagehead__sub' }, stage.sub)),
            h('div', { class: 'tk-stagehead__stars' }, glyph('star'), `${earned}/${stage.levels.length * 3}`)),
          h('ol', { class: 'tk-street' }, plates),
          h('h3', { class: 'tk-subhead' }, '下一站'),
          h('ul', { class: 'tk-soon' }, soon))));
    },
  };

  /* ------------------------------------------------------------------ intro */
  // The paper note pinned to the board when a level brings a new dish or a new request.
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
            h('p', { class: 'tk-note__sub' }, `${recipe.latin} · ${rm(recipe.price)}`))),
        h('p', { class: 'tk-note__text' }, '照这个顺序下料：'),
        steps(dish));
    }
    if (level.intro?.mod) {
      const [recipeId, modId] = level.intro.mod.split('.');
      const recipe = data.RECIPES[recipeId];
      const mod = recipe.mods[modId];
      const dish = { recipe: recipeId, mods: [modId], key: `${recipeId}+${modId}` };
      const how = mod.add
        ? `单子上盖着这个章，就在起锅前多放一份${ingredientName(data, mod.add)}。`
        : `单子上盖着这个章，就别放${ingredientName(data, mod.skip)}，其他照旧。`;
      return h('div', { class: 'tk-note' },
        h('span', { class: 'tk-note__tag' }, '新要求'),
        h('div', { class: 'tk-note__head' },
          h('span', { class: 'tk-stamp tk-stamp--big' }, mod.label),
          h('div', null,
            h('h3', { class: 'tk-note__name' }, `${recipe.name} · ${mod.label}`),
            mod.price > 0 && h('p', { class: 'tk-note__sub' }, `多收 ${rm(mod.price)}`))),
        h('p', { class: 'tk-note__text' }, how),
        steps(dish, mod.skip));
    }
    return null;
  }

  const intro = {
    el: h('section', { class: 'tk-screen tk-intro', hidden: true }),
    render({ level }) {
      const { index } = stageOfLevel(level.id);
      // each dish name is one unbreakable piece, so a long menu wraps between dishes
      const menu = level.recipes.map((id, i) => h('span', null, (i ? '、' : '') + data.RECIPES[id].name));
      this.el.replaceChildren(h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tk-col--middle' },
        h('div', { class: 'tk-board' },
          h('p', { class: 'tk-board__no' }, `第 ${index + 1} 关`),
          h('h2', { class: 'tk-board__name' }, level.name),
          h('ul', { class: 'tk-board__goals' }, level.stars.map((goal, i) =>
            h('li', null, stars(i + 1, 'tk-stars--chalk'), h('i', { class: 'tk-board__dots' }), h('b', null, rm(goal, 0))))),
          h('p', { class: 'tk-board__meta' }, h('span', null, `今晚 ${level.customers} 位客人`), ' · 卖', menu)),
        introNote(level),
        h('div', { class: 'tk-actions' },
          button('开档', { variant: 'red', cls: 'tk-btn--big', onclick: () => on.play(level.id) }),
          button('回地图', { variant: 'ghost', icon: 'back', onclick: () => on.toMap() })))));
    },
  };

  /* ------------------------------------------------------------------ pause */
  const pause = {
    el: h('section', { class: 'tk-overlay tk-pause', hidden: true }),
    render() {
      this.el.replaceChildren(h('div', { class: 'tk-panel' },
        h('h2', { class: 'tk-panel__title' }, '休息一下'),
        // hide the overlay right away; main.js un-freezes the level in on.resume()
        button('继续炒', { variant: 'red', icon: 'play', onclick: () => { ctx.show('hud'); on.resume(); } }),
        button('重新开档', { variant: 'paper', icon: 'retry', onclick: () => on.retry() }),
        button('看菜谱', { variant: 'paper', icon: 'book', onclick: () => on.openRecipes() }),
        button('回地图', { variant: 'ghost', icon: 'map', onclick: () => on.toMap() }),
        h('div', { class: 'tk-panel__toggles' },
          settingToggle('sfx', 'sound', '音效'),
          settingToggle('music', 'music', '音乐'),
          settingToggle('hints', 'bulb', '菜谱提示'))));
    },
  };

  /* ----------------------------------------------------------------- result */
  let stampTimers = [];

  const result = {
    el: h('section', { class: 'tk-screen tk-result', hidden: true }),
    render({ level, result: run, reward }) {
      stampTimers.forEach(clearTimeout);
      const { stage, index } = stageOfLevel(level.id);
      const nextLevel = stage.levels[index + 1];
      const canGoOn = nextLevel && (run.stars >= 1 || starsOf(level.id) >= 1);

      const stamps = [0, 1, 2].map((i) => h('i', { class: 'tk-starstamp' + (i < run.stars ? ' is-earned' : '') }, glyph('star')));
      // Stars are stamped one by one; each lands with its own sound.
      stampTimers = stamps.slice(0, run.stars).map((stamp, i) => setTimeout(() => {
        stamp.classList.add('is-stamped');
        ctx.sfx('star');
      }, STAR_STAMP_FIRST_MS + i * STAR_STAMP_EVERY_MS));

      const line = (label, value) => h('div', { class: 'tk-bill__line' }, h('dt', null, label), h('i'), h('dd', null, value));

      this.el.replaceChildren(h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tk-col--middle' },
        h('div', { class: 'tk-bill' },
          h('div', { class: 'tk-bill__head' }, h('b', null, TITLE), h('span', null, '收档单')),
          h('p', { class: 'tk-bill__level' }, `第 ${index + 1} 关 · ${level.name}`),
          h('div', { class: 'tk-bill__stars' }, stamps),
          h('p', { class: 'tk-bill__verdict' }, VERDICTS[run.stars]),
          h('dl', { class: 'tk-bill__lines' },
            line('上菜', `${run.served} 位`),
            line('跑掉', `${run.lost} 位`),
            line('刚刚好', `${run.perfects} 碟`),
            line('烧焦', `${run.burnt} 碟`),
            run.bestCombo >= 2 && line('最高连击', `×${run.bestCombo}`)),
          h('div', { class: 'tk-bill__total' }, h('span', null, '今晚收入'), h('b', null, rm(run.money))),
          h('div', { class: 'tk-bill__coins' },
            h('span', null, '金币'), h('i', { class: 'tk-coin' }), h('b', null, `+${reward.coins}`),
            reward.newBest && h('span', { class: 'tk-stamp tk-stamp--big tk-bill__best' }, '新纪录'))),
        h('div', { class: 'tk-actions' },
          canGoOn
            ? button('下一关', { variant: 'red', icon: 'next', cls: 'tk-btn--big', onclick: () => on.next() })
            : button('再来一次', { variant: 'red', icon: 'retry', cls: 'tk-btn--big', onclick: () => on.retry() }),
          h('div', { class: 'tk-actions__row' },
            canGoOn && button('再来一次', { variant: 'paper', icon: 'retry', onclick: () => on.retry() }),
            button('升级', { variant: 'yellow', icon: 'upgrade', onclick: () => on.openShop() }),
            button('地图', { variant: 'paper', icon: 'map', onclick: () => on.toMap() }))))));
    },
  };

  /* ------------------------------------------------------------------- shop */
  function sheetBar(titleText, right) {
    return h('header', { class: 'tk-bar' },
      iconButton('back', '返回', () => ctx.closeSheet()),
      h('h2', { class: 'tk-bar__title' }, titleText),
      h('span', { class: 'tk-bar__gap' }),
      right);
  }

  const shop = {
    el: h('section', { class: 'tk-sheet tk-shop', hidden: true }),
    render({ stageId = currentStageId() } = {}) {
      const save = ctx.getSave();
      const bought = save.upgrades[stageId] ?? {};
      const rows = data.UPGRADES[stageId].map((upgrade) => {
        const level = bought[upgrade.id] ?? 0;
        const next = upgrade.levels[level];
        const price = next
          ? h('button', {
            class: 'tk-price tk-on', type: 'button', disabled: save.coins < next.cost,
            'aria-label': `买${upgrade.name}，${next.cost} 金币`,
            onclick: () => on.buy(stageId, upgrade.id),
          }, h('i', { class: 'tk-coin' }), h('span', null, String(next.cost)))
          : h('span', { class: 'tk-price tk-price--max' }, '已满级');
        return h('li', { class: 'tk-upgrade' },
          h('div', { class: 'tk-upgrade__text' },
            h('h3', { class: 'tk-upgrade__name' }, upgrade.name,
              h('span', { class: 'tk-pips', 'aria-label': `${level}/${upgrade.levels.length} 级` },
                upgrade.levels.map((_, i) => h('i', { class: i < level ? 'is-on' : '' })))),
            h('p', { class: 'tk-upgrade__desc' }, upgrade.desc)),
          price);
      });
      this.el.replaceChildren(
        sheetBar('升级档口', coins(save.coins)),
        h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },
          h('p', { class: 'tk-sheet__lead' }, '每晚赚到的钱会换成金币，拿来添家当。'),
          h('ul', { class: 'tk-upgrades' }, rows))));
    },
  };

  /* ---------------------------------------------------------------- recipes */
  const recipes = {
    el: h('section', { class: 'tk-sheet tk-recipes', hidden: true }),
    render({ stageId = currentStageId() } = {}) {
      const stage = data.STAGES[stageId];
      const cards = stage.recipes.map((recipeId) => {
        const recipe = data.RECIPES[recipeId];
        const station = data.STATIONS[recipe.station];
        // A dish is known once a level that sells it is unlocked.
        const firstLevel = stage.levels.findIndex((l) => l.recipes.includes(recipeId));
        if (!isUnlocked(stage, firstLevel)) {
          return h('li', { class: 'tk-recipe is-unknown' },
            h('span', { class: 'tk-recipe__lock' }, glyph('lock')),
            h('div', null,
              h('h3', { class: 'tk-recipe__name' }, '还没学会的菜'),
              h('p', { class: 'tk-recipe__sub' }, `第 ${firstLevel + 1} 关开卖`)));
        }
        const dish = plainDish(recipeId);
        const mods = Object.values(recipe.mods).map((mod) =>
          h('li', null,
            h('span', { class: 'tk-stamp' }, mod.label),
            h('span', null,
              mod.add ? `多放${ingredientName(data, mod.add)}` : `不放${ingredientName(data, mod.skip)}`,
              mod.price > 0 && ` · +${rm(mod.price)}`)));
        return h('li', { class: 'tk-recipe' },
          h('div', { class: 'tk-recipe__head' },
            dishIcon(data, icons, dish),
            h('div', null,
              h('h3', { class: 'tk-recipe__name' }, recipe.name),
              h('p', { class: 'tk-recipe__sub' }, recipe.latin)),
            h('b', { class: 'tk-recipe__price' }, rm(recipe.price))),
          steps(dish),
          station.heat && h('p', { class: 'tk-recipe__cook' }, glyph('clock'), `${station.cookVerb} ${recipe.cook.toFixed(1)} 秒，熟了就${station.serveVerb}`),
          mods.length > 0 && h('ul', { class: 'tk-recipe__mods' }, mods));
      });
      this.el.replaceChildren(
        sheetBar('菜谱', null),
        h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },
          h('p', { class: 'tk-sheet__lead' }, '从左到右照顺序下料，带「+」的是客人加的料。'),
          h('ul', { class: 'tk-recipelist' }, cards))));
    },
  };

  /* --------------------------------------------------------------- settings */
  const settings = {
    el: h('section', { class: 'tk-overlay tk-settings', hidden: true }),
    render() {
      this.el.replaceChildren(h('div', { class: 'tk-panel' },
        h('h2', { class: 'tk-panel__title' }, '设置'),
        settingSwitch('sfx', 'sound', '音效'),
        settingSwitch('music', 'music', '音乐'),
        settingSwitch('hints', 'bulb', '菜谱提示', '在客人的单子上显示下料顺序'),
        button('好了', { variant: 'red', onclick: () => ctx.closeSheet() })));
    },
  };

  return { title, map, intro, pause, result, shop, recipes, settings };
}
