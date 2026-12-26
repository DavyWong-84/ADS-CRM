// Two sheets: 福袋 (lucky bags, bought with the game's coins, so many a day) and 收藏 (what the
// player collects: skills and better ingredients; the wok and the clothes are on the 头家's own
// panel, heropanel.js). Same shape as the screens in menus.js: { el, render(params) }, opened and
// redrawn by the shell (ui.js).
//
// Each sheet is two layers. The body is rebuilt from the save on every render(), like the
// other sheets. A show (a bag being opened, cards being merged) plays in a layer of its own
// on top, which render() leaves alone: opening a bag changes the save, and the shell redraws
// the sheet while the bag is still shaking.
import { h, glyph, rm, prefersLessMotion } from './dom.js';
import { button, sheetBar } from './parts.js';
import { ingredientIcon, ingredientName, nameTag, dishIcon, plainDish } from './dishes.js';
import { kitchenTabs } from './kitchen.js';
import { stageOfLevel } from './venues.js';
import { skillIcon, shardIcon, SKILL_COLOURS } from './skillicons.js';
import { SKILLS, SKILL_ORDER, GRADES, CRAFT_FROM, LOOKS, LOOK_SLOTS, RARITY_NAMES, FREE_USES } from '../game/powers.js';
import { craftOpen, openSkills, skillInfo, materialInfo, craftGain, openIngredients, craftAll, upgradeAll } from '../game/collection.js';
import { isUnlocked } from '../game/save.js';
import { levelNumber } from '../game/growth.js';
import { t, localize, language } from '../lang/lang.js';

// Merging ingredient cards: they fly together, the better ingredient appears, then the prices.
const MERGE_AT = 720, PRICES_AT = 1250;
const BUTTON_GUARD = 350;        // the tap that skips a show must not press the button that appears under it

const TABS = localize({ skills: '技能', materials: '食材' });

/* ------------------------------------------------------------------ texts */

const percent = (share) => Math.round(share * 100) + '%';
const finePercent = (share) => Math.round(share * 1000) / 10 + '%';       // 1.3%

let segmenter;                   // undefined: not asked for yet; null: this browser has none
// Names from the tables that a dictionary does not know as words: 上等, 双倍红包, 红珐琅镬.
const NAMES = [...GRADES, ...Object.values(SKILLS), ...Object.values(LOOKS)].map(({ name }) => name).concat(Object.values(LOOK_SLOTS).map(({ piece }) => piece), RARITY_NAMES.filter(Boolean));
const namesCut = new RegExp(NAMES.map((name) => [...name].join('\u200b?')).join('|'), 'g');
/**
 * Running text that wraps between words only: Chinese may break after any character, which
 * tears words and numbers apart in narrow columns. Words are found by the browser; without
 * that help the text wraps as usual.
 */
export function words(text) {
  if (language() !== 'zh') return h('span', { class: 'tkx-words' }, text.replace(/(\d%?) /g, '$1\u00a0'));     // the browser knows its words
  if (segmenter === undefined) segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;
  const glued = text.replace(/(\d%?) /g, '$1\u00a0').replace(/ (?=\d)/g, '\u00a0');     // 第 5 关, 6 秒
  if (!segmenter) return glued;
  let out = '';
  for (const { segment } of segmenter.segment(glued)) {
    const closes = /^[\s\u00a0，。、：；！？」』）%·]/.test(segment), opens = /[\s\u00a0「『（×+]$/.test(out);
    if (out && !closes && !opens) out += '\u200b';         // a place where the line may break
    out += segment;
  }
  return h('span', { class: 'tkx-words' }, out.replace(namesCut, (name) => name.replaceAll('\u200b', '')));
}

/* ------------------------------------------------------------------ shows */

/**
 * Plays a show in a layer over `body` (which is out of reach meanwhile).
 * script: [ms, fn] pairs in order of time. A tap runs what is left of it at once.
 */
function createShow(host, body) {
  let layer = null, left = [], timer = 0, overAt = 0;
  function close() {
    clearTimeout(timer);
    left = [];
    if (layer) layer.remove();
    layer = null;
    body.inert = false;
  }
  // Each beat waits for the one before it: when the phone is busy for a moment (a new
  // picture is being drawn) the show takes longer, it does not lose its middle.
  function wait(from) {
    timer = setTimeout(() => {
      const at = left[0][0];
      step();
      if (left.length) wait(at);
    }, left[0][0] - from);
  }
  function step() {
    left.shift()[1]();
    if (left.length) return;
    overAt = performance.now();
    layer.classList.add('is-over');
  }
  function skip() {
    clearTimeout(timer);
    while (left.length) step();
  }
  return {
    get layer() { return layer; },
    close, skip,
    start(el, script) {
      close();
      layer = el;
      left = script.slice();
      body.inert = true;
      host.append(el);
      el.addEventListener('click', skip);
      if (prefersLessMotion()) skip();
      else wait(0);
    },
    /** For the buttons of a show: deaf for a moment after they appear. */
    guarded: (action) => () => { if (!left.length && performance.now() - overAt >= BUTTON_GUARD) action(); },
  };
}

/* ------------------------------------------------------------------ parts */

const meter = (have, need, cls = '') =>
  h('span', { class: `tkx-meter ${have >= need ? 'is-full' : ''} ${cls}`, role: 'img', 'aria-label': `${have} / ${need}` },
    h('i', { style: { width: Math.min(1, have / need) * 100 + '%' } }), h('b', null, `${have}/${need}`));

/** Little stars flying off a place, `k` times as far and as large; they remove themselves. */
export function sparks(host, x, y, colours, k = 1) {
  if (prefersLessMotion()) return;
  const bits = Array.from({ length: 12 }, (_, i) => h('i', {
    class: 'tkx-spark', style: { '--a': `${i * 30 + (i % 2) * 12}deg`, '--far': `${(i % 2 ? 62 : 88) * k}px`, 'font-size': `${20 * k}px`, color: colours[i % colours.length] },
  }, glyph('star')));
  const box = h('div', { class: 'tkx-sparks', 'aria-hidden': 'true', style: { left: x + 'px', top: y + 'px' } }, bits);
  host.append(box);
  setTimeout(() => box.remove(), 900);
}

/**
 * @param {object} ctx
 *   data, icons      as given to createUI; icons.look?.(id) may give a picture of a look
 *   on               now(), openBags(count) -> { ok, reason?, missing?, gifts? }, upgradeSkill(id) -> { ok, level },
 *                    craft(id) -> { ok, grade }, craftAll() and upgradeAll() -> [{ id, from, to }];
 *                    each has changed and stored the save when it returns
 *   getSave()        the current save
 *   closeSheet(), show(screen, params), toast(text), sfx(name)
 * @returns {{bag: {el: HTMLElement, render: Function}, album: {el: HTMLElement, render: Function}}}
 */
export function createCollection({ data, icons, on, getSave, closeSheet, show, toast, sfx }) {
  /** 「茶室」第 15 关 */
  function placeOf(levelId) {
    const at = stageOfLevel(data, levelId);
    return at ? t`「${at.stage.name}」第 ${levelNumber(data, at.stageId, at.index)} 关` : t('后面的关卡');
  }

  // The 3D pictures of food and looks are drawn when they are first asked for, which costs a
  // phone a moment each. A page can show forty of them: it comes up at once with empty frames,
  // and those that were never drawn before follow one by one.
  const drawn = new Set();
  let waiting = [];
  const drawSoon = () => requestAnimationFrame(() => setTimeout(drawNext));     // the page is painted first
  function drawNext() {
    waiting = waiting.filter((one) => one.hole.isConnected);      // of a page left meanwhile
    if (!waiting.length) { icons.release?.(); return; }
    const { key, make } = waiting[0], same = waiting.filter((one) => one.key === key);
    waiting = waiting.filter((one) => one.key !== key);
    drawn.add(key);
    for (const { hole } of same) hole.replaceWith(make());
    if (waiting.length) drawSoon();
    else icons.release?.();        // gives the drawing context back until something new is asked for
  }
  function lazyPicture(key, make) {
    if (drawn.has(key)) return make();
    const hole = h('span', { class: 'tk-icon tkx-hole' });
    if (!waiting.length) drawSoon();
    waiting.push({ key, make, hole });
    return hole;
  }
  const foodPicture = (id) => lazyPicture('food:' + id, () => ingredientIcon(data, icons, id));
  const dishPicture = (id) => lazyPicture('dish:' + id, () => dishIcon(data, icons, plainDish(id)));
  /** An ingredient's picture in the frame of its grade: plain, silver-blue, gold. */
  const framed = (id, grade, cls = '') => h('div', { class: `tkx-frame is-g${grade} ${cls}` },
    foodPicture(id),
    grade > 0 && h('span', { class: 'tkx-frame__grade' }, GRADES[grade].name));

  // A sheet of this file: the section, its redrawn body, its show, and a place for sparks.
  function sheet(cls) {
    const body = h('div', { class: 'tkx-body' }), fx = h('div', { class: 'tkx-fx', 'aria-hidden': 'true' });
    const el = h('section', { class: `tk-sheet tkx-sheet ${cls}`, hidden: true }, body, fx);
    return { el, body, fx, stage: createShow(el, body) };
  }

  /* ================================================================== 收藏 */
  const albumSheet = sheet('tkx-album');
  let tab = null;

  const readySkills = (save) => openSkills(save, data).filter((id) => skillInfo(save, id).ready);
  const readyMaterials = (save) => (craftOpen(save, data) ? openIngredients(save, data).filter((id) => materialInfo(save, id).ready) : []);

  /* ----------------------------------------------------------------- 技能 */
  // Fifteen small steps in a row; the wide ones are the levels that bring another free use.
  const pips = (level, max) => h('span', { class: 'tk-pips tkx-steps', role: 'img', 'aria-label': t`等级 ${level}/${max}` },
    Array.from({ length: max }, (_, i) => h('i', { class: (i < level ? 'is-on' : '') + (i > 0 && FREE_USES.includes(i + 1) ? ' is-big' : '') })));

  function skillCard(save, id) {
    const skill = SKILLS[id], tone = { '--tkx-tone': SKILL_COLOURS[id] };
    if (!openSkills(save, data).includes(id)) {
      return h('li', { class: 'tkx-skill is-locked', style: tone },
        h('div', { class: 'tkx-skill__pic' }, skillIcon(id), h('span', { class: 'tkx-lock' }, glyph('lock'))),
        h('div', { class: 'tkx-skill__body' },
          h('h3', { class: 'tkx-skill__name' }, skill.name),
          h('p', null, words(t`${placeOf(skill.from)}开始有。`))));
    }
    const info = skillInfo(save, id), next = info.level + 1;
    const grow = info.need === null
      ? h('div', { class: 'tkx-skill__grow' }, h('span', { class: 'tkx-top' }, glyph('check'), t('已经满级')))
      : h('div', { class: 'tkx-skill__grow' },
        h('div', { class: 'tkx-skill__bar' },
          h('div', { class: 'tkx-skill__shards' }, shardIcon(id), meter(info.shards, info.need)),
          h('p', null,
            info.ready ? h('b', { class: 'tkx-good' }, t`可以升到 ${next} 级`) : h('span', { class: 'tk-nowrap' }, t('再 '), h('b', null, String(info.need - info.shards)), t` 片升到 ${next} 级`), ' ',
            h('span', { class: 'tkx-change' }, skill.gain(info.value), glyph('next'), h('b', null, skill.gain(info.next))),
            info.nextUses > info.uses && h('b', { class: 'tkx-good tkx-uses' }, t` 每关送 ${info.nextUses} 次！`))),
        info.ready && tagged(button(t('升级'), { variant: 'yellow', icon: 'upgrade', cls: 'tk-btn--small', onclick: () => upgradeSkill(id) }), 'up-' + id));
    return h('li', { class: 'tkx-skill' + (info.ready ? ' is-ready' : ''), 'data-skill': id, style: tone },
      h('div', { class: 'tkx-skill__pic' }, skillIcon(id)),
      h('div', { class: 'tkx-skill__body' },
        h('h3', { class: 'tkx-skill__name' }, skill.name, h('span', { class: 'tkx-level' }, h('b', null, t`${info.level} 级`), h('small', null, `/${info.max}`))),
        pips(info.level, info.max),
        info.uses > 1 && h('p', null, t`每关送 ${info.uses} 次`)),
      grow);
  }

  const tagged = (el, name) => { el.dataset.tkx = name; return el; };

  function upgradeSkill(id) {
    const result = on.upgradeSkill(id);
    if (!result?.ok) { sfx('error'); return; }
    drawAlbum();                             // the shell has usually done it already
    sfx('star');
    const pic = albumSheet.body.querySelector(`[data-skill="${id}"] .tkx-skill__pic`);
    if (!pic) return;
    const box = pic.getBoundingClientRect(), host = albumSheet.el.getBoundingClientRect();
    const x = box.left - host.left + box.width / 2, y = box.top - host.top + box.height / 2;
    const stamp = h('span', { class: 'tk-stamp tk-stamp--big tkx-levelup', style: { top: y + 'px' } }, t`升到 ${result.level} 级！`);
    albumSheet.fx.replaceChildren(stamp);
    sparks(albumSheet.fx, x, y, [SKILL_COLOURS[id], '#FFC832', '#FFF4DC']);
    setTimeout(() => stamp.remove(), 1500);
  }

  const skillsInfo = () => [h('ul', { class: 'tk-about' }, openSkills(getSave(), data).map((id) => h('li', null, h('b', null, SKILLS[id].name), h('span', null, SKILLS[id].line(skillInfo(getSave(), id).value))))), h('p', null, words(t`福袋和红包里有碎片，集够就能升级，最高 ${SKILLS.freeze.values.length} 级。每个技能每关免费用 1 次，${FREE_USES.slice(1).map((level, i) => t`${level} 级起送 ${i + 2} 次`).join(t('，'))}。`))];
  const skillsPage = (save) => [h('ul', { class: 'tkx-skills' }, SKILL_ORDER.map((id) => skillCard(save, id)))];

  /* ----------------------------------------------------------------- 食材 */
  // One slot per card that is needed, filled with the cards there are.
  const cardSlots = (id, info) => h('span', { class: 'tkx-slots', role: 'img', 'aria-label': t`食材卡 ${info.cards}/${info.need}` },
    Array.from({ length: info.need }, (_, i) => h('i', { class: 'tkx-minicard' + (i < info.cards ? ' is-on' : '') }, i < info.cards && foodPicture(id))));

  function materialTile(save, id) {
    const info = materialInfo(save, id), canCraft = craftOpen(save, data);
    const foot = info.need === null ? h('span', { class: 'tkx-top' }, glyph('check'), t('最高级了'))
      : info.ready && canCraft ? tagged(button(t('合成'), { variant: 'yellow', cls: 'tk-btn--small', onclick: () => craft(id) }), 'craft-' + id)
        : h('p', { class: 'tkx-material__need' }, info.ready ? words(t('集够了，先收着')) : words(t`再 ${info.need - info.cards} 张变${GRADES[info.grade + 1].name}`));
    return h('li', { class: 'tkx-material' + (info.ready && canCraft ? ' is-ready' : '') },
      framed(id, info.grade),
      h('div', { class: 'tkx-material__side' }, nameTag(data, id), info.need !== null && cardSlots(id, info)),
      foot);
  }

  // With the ingredients of more than one venue: small tiles, five in a row, so that all of them are on one page.
  function smallTile(save, id) {
    const info = materialInfo(save, id), ready = info.ready && craftOpen(save, data);
    const parts = [framed(id, info.grade), nameTag(data, id), info.need === null ? h('span', { class: 'tkx-top' }, glyph('check'))
      : ready ? h('b', { class: 'tkx-small__go' }, t('合成'))
        : h('span', { class: 'tkx-small__pips', role: 'img', 'aria-label': t`食材卡 ${info.cards}/${info.need}` }, Array.from({ length: info.need }, (_, i) => h('i', { class: i < info.cards ? 'is-on' : '' })))];
    return h('li', { class: 'tkx-small' + (ready ? ' is-ready' : '') }, ready ? tagged(h('button', { type: 'button', class: 'tk-on', onclick: () => craft(id) }, parts), 'craft-' + id) : h('div', null, parts));
  }

  const materialsInfo = () => { const [, fine, best] = GRADES; return h('p', null, words(t`福袋和红包里有食材卡。同一种集 ${fine.need} 张变${fine.name}，用它做的菜卖贵 ${percent(fine.share)}；再集 ${best.need} 张变${best.name}，卖贵 ${percent(best.share)}。`)); };
  function materialsPage(save) {
    // ready ones first, then those with cards, the finished ones last
    const rank = (id) => { const info = materialInfo(save, id); return info.need === null ? 3 : info.ready ? 0 : info.cards > 0 ? 1 : 2; };
    const ids = openIngredients(save, data).map((id, i) => ({ id, i, rank: rank(id) })).sort((a, b) => a.rank - b.rank || a.i - b.i).map(({ id }) => id);
    return [
      !craftOpen(save, data) && h('p', { class: 'tkx-notice' }, words(t`${placeOf(CRAFT_FROM)}开始可以合成。`)),
      ids.length > 12 ? h('ul', { class: 'tkx-smalls' }, ids.map((id) => smallTile(save, id))) : h('ul', { class: 'tkx-materials' }, ids.map((id) => materialTile(save, id))),
    ];
  }

  function craft(id) {
    const save = getSave(), before = materialInfo(save, id);
    const gain = craftGain(save, id, data);         // what one grade up brings: asked before it goes up
    const result = on.craft(id);
    if (!result?.ok) { sfx('error'); return; }
    drawAlbum();
    playMerge(id, before, result.grade, gain);
  }

  // Only dishes of venues the player can enter are listed by name; the others are counted.
  function dearerDishes(gain) {
    const save = getSave();
    const known = new Set(data.STAGE_ORDER.map((id) => data.STAGES[id]).filter((stage) => isUnlocked(save, stage.levels[0].id, data)).flatMap((stage) => stage.recipes));
    const listed = gain.filter(({ recipe }) => known.has(recipe)), later = gain.length - listed.length;
    return h('div', { class: 'tkx-dearer' },
      h('h4', null, t('用它做的菜卖贵了')),
      h('ul', null, listed.map(({ recipe, from, to }) => h('li', null,
        dishPicture(recipe),
        h('span', { class: 'tkx-dearer__name' }, data.RECIPES[recipe].name),
        h('span', { class: 'tkx-dearer__price' }, h('s', null, rm(from)), glyph('next'), h('b', null, rm(to)))))),
      later > 0 && h('p', null, words(t`以后开新店，还有 ${later} 道菜也会贵。`)));
  }

  function playMerge(id, before, grade, gain) {
    const { stage } = albumSheet, name = ingredientName(data, id);
    const flying = Array.from({ length: before.need }, (_, i) => h('span', { class: 'tkx-flycard', style: { '--a': `${(360 / before.need) * i - 90}deg`, '--i': String(i) } }, foodPicture(id)));
    const spot = h('div', { class: 'tkx-merge__spot' }, h('span', { class: 'tkx-rays' }), flying, framed(id, before.grade, 'is-old'), framed(id, grade, 'is-new'));
    const layer = h('div', { class: 'tkx-show tkx-merge', 'aria-live': 'polite' },
      h('div', { class: 'tkx-merge__in' },
        spot,
        h('h3', { class: 'tkx-merge__name' }, h('span', { class: 'tk-nowrap' }, name), h('span', { class: `tkx-grade is-g${grade}` }, GRADES[grade].name)),
        dearerDishes(gain)),
      h('div', { class: 'tkx-show__foot' }, button(t('好了'), { variant: 'red', onclick: stage.guarded(stage.close) })));
    sfx('toss');
    stage.start(layer, [
      [MERGE_AT, () => {
        layer.classList.add('is-merged');
        sfx('perfect');
        const box = spot.getBoundingClientRect(), host = layer.getBoundingClientRect();
        sparks(layer, box.left - host.left + box.width / 2, box.top - host.top + box.height / 2, grade > 1 ? ['#FFC832', '#FFF4DC'] : ['#9CCBF5', '#FFF4DC']);
      }],
      [PRICES_AT, () => { layer.classList.add('is-priced'); sfx('coin'); }],
    ]);
  }

  /* --------------------------------------------------------- all at once */
  // One tap for everything that is ready, there when more than one step waits.
  const ALL = {
    skills: { name: t('一键升级'), rule: upgradeAll, act: () => on.upgradeAll(), title: (n) => t`${n} 个技能升级了`,
      picture: ({ id, to }) => [h('span', { class: 'tkx-all__skill', style: { '--tkx-tone': SKILL_COLOURS[id] } }, skillIcon(id)), h('b', null, t`${to} 级`)] },
    materials: { name: t('一键合成'), rule: craftAll, act: () => on.craftAll(), title: (n) => t`${n} 种食材变高级了`,
      picture: ({ id, to }) => framed(id, to) },
  };
  function allButton(save) {
    const steps = ALL[tab].rule({ ...save, kit: structuredClone(save.kit) }, data).reduce((sum, { from, to }) => sum + to - from, 0);
    return steps > 1 && h('div', { class: 'tkx-all' }, tagged(button(ALL[tab].name, { variant: 'yellow', icon: 'upgrade', onclick: takeAll }), 'all'));
  }
  function takeAll() {
    const { stage } = albumSheet, { act, title, picture } = ALL[tab], done = act();
    if (!done?.length) { sfx('error'); return; }
    drawAlbum();
    const layer = h('div', { class: 'tkx-show tkx-allup', 'aria-live': 'polite' },
      h('div', { class: 'tkx-allup__in' },
        h('h3', { class: 'tkx-merge__name' }, title(done.length)),
        h('ul', { class: 'tkx-allup__list' + (done.length > 20 ? ' is-many' : done.length < 5 ? ' is-few' : '') }, done.map((one, i) => h('li', { style: { '--i': String(Math.min(i, 24)) } }, picture(one))))),
      h('div', { class: 'tkx-show__foot' }, button(t('好了'), { variant: 'red', onclick: stage.guarded(stage.close) })));
    stage.start(layer, [[250, () => { sfx('perfect'); }], [700, () => {}]]);
  }

  /* ------------------------------------------------------------ the album */
  const PAGES = { skills: skillsPage, materials: materialsPage }, ABOUT = { skills: skillsInfo, materials: materialsInfo };

  function drawAlbum() {
    const save = getSave(), { body } = albumSheet;
    const top = body.querySelector('.tk-scroll')?.scrollTop ?? 0;
    const sameTab = body.dataset.tab === tab;
    body.dataset.tab = tab;
    body.replaceChildren(...[
      sheetBar(t('后厨'), () => closeSheet(), null, ABOUT[tab]),
      kitchenTabs({ show, closeSheet }, tab, { skills: readySkills(save).length > 0 && t('有技能可以升级'), materials: readyMaterials(save).length > 0 && t('有食材可以合成') }),
      allButton(save),
      h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' }, PAGES[tab](save)))].filter(Boolean));
    if (sameTab && top) body.querySelector('.tk-scroll').scrollTop = top;
  }

  const album = {
    el: albumSheet.el,
    render({ tab: asked } = {}) {
      const save = getSave(), afresh = albumSheet.el.hidden;
      if (afresh) {
        albumSheet.stage.close();
        albumSheet.fx.replaceChildren();
        delete albumSheet.body.dataset.tab;    // start at the top of the list
        tab = null;
      }
      // without a wish: the tab where something can be done; one that is gone (looks): the first
      tab = asked ? (PAGES[asked] ? asked : 'skills') : tab ?? (!readySkills(save).length && readyMaterials(save).length ? 'materials' : 'skills');
      drawAlbum();
    },
  };

  return { album };
}
