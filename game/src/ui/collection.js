// The two sheets the trial build adds: 福袋 (lucky bags, bought with the game's coins) and
// 收藏 (what the player owns: skills, better ingredients, looks). Same shape as the screens
// in menus.js: { el, render(params) }, opened and redrawn by the shell (ui.js).
//
// Each sheet is two layers. The body is rebuilt from the save on every render(), like the
// other sheets. A show (a bag being opened, cards being merged) plays in a layer of its own
// on top, which render() leaves alone: opening a bag changes the save, and the shell redraws
// the sheet while the bag is still shaking.
import { h, glyph, rm, iconNode, prefersLessMotion, shake } from './dom.js';
import { button, coins, sheetBar } from './parts.js';
import { ingredientIcon, ingredientName, nameTag, dishIcon, plainDish } from './dishes.js';
import { stageOfLevel } from './venues.js';
import { skillIcon, shardIcon, bagIcon, bagPicture, lookIcon, coinIcon, SKILL_COLOURS } from './skillicons.js';
import { SKILLS, SKILL_ORDER, GRADES, CRAFT_FROM, LOOKS, LOOK_SLOTS, RARITY_NAMES, BAG, FREE_USES } from '../game/powers.js';
import { bagOpen, bagSize, bagCost, craftOpen, openSkills, skillInfo, materialInfo, craftGain, openIngredients, ownsLook, worn } from '../game/collection.js';
import { isUnlocked } from '../game/save.js';
import { levelNumber } from '../game/growth.js';
import { t, localize, language } from '../lang/lang.js';

// The opening of a bag, in ms after the tap. The last card of five has turned at 2.2 s.
const BURST_AT = 560;            // the bag bursts, the cards fly out face down
const FIRST_CARD_AT = 900;
const CARD_EVERY = 240;
const CARD_TURN = 320;           // extras.css, .tkx-gift__turn
// Merging ingredient cards: they fly together, the better ingredient appears, then the prices.
const MERGE_AT = 720, PRICES_AT = 1250;
const BUTTON_GUARD = 350;        // the tap that skips a show must not press the button that appears under it

const TABS = localize({ skills: '技能', materials: '食材', looks: '装扮' });

/* ------------------------------------------------------------------ texts */

const percent = (share) => Math.round(share * 100) + '%';

let segmenter;                   // undefined: not asked for yet; null: this browser has none
// Names from the tables that a dictionary does not know as words: 上等, 双倍红包, 老铁镬.
const NAMES = [...GRADES, ...Object.values(SKILLS), ...Object.values(LOOKS)].map(({ name }) => name).concat(RARITY_NAMES.filter(Boolean));
const namesCut = new RegExp(NAMES.map((name) => [...name].join('\u200b?')).join('|'), 'g');
/**
 * Running text that wraps between words only: Chinese may break after any character, which
 * tears words and numbers apart in narrow columns. Words are found by the browser; without
 * that help the text wraps as usual.
 */
function words(text) {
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

const rarityTag = (rarity) => h('span', { class: `tkx-rarity is-r${rarity}` }, rarity === 0 ? t('原装') : RARITY_NAMES[rarity]);

/** Little stars flying off a place, `k` times as far and as large; they remove themselves. */
function sparks(host, x, y, colours, k = 1) {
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
 *   on               openBags(count) -> { ok, reason?, missing?, gifts? }, upgradeSkill(id) -> { ok, level },
 *                    craft(id) -> { ok, grade }, wear(id); each has changed and stored the save when it returns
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
  function lookPicture(id) {
    if (!icons.look) return lookIcon(id);
    return lazyPicture('look:' + id, () => {
      const url = icons.look(id);
      return url ? iconNode(url, id, LOOKS[id].name) : lookIcon(id);
    });
  }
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

  /* ================================================================== 福袋 */
  const bagSheet = sheet('tkx-bags');
  const costOf = (count) => bagCost(getSave(), count, data);
  const missingFor = (count) => Math.max(0, costOf(count) - getSave().coins);

  function openBags(count, tapped) {
    if (missingFor(count) > 0) {
      sfx('error');
      shake(tapped);
      toast(t`还差 ${missingFor(count)} 金币，开档赚一点再来`);
      return;
    }
    const result = on.openBags(count);      // redraws this sheet before it returns
    if (!result?.ok) {
      toast(result?.missing ? t`还差 ${result.missing} 金币` : t('现在还不能抽'));
      return;
    }
    playOpening(result.gifts);
  }

  function drawButton(count, again = false) {
    const missing = missingFor(count);
    const el = button(again ? t`再抽 ${count} 个` : t`抽 ${count} 个`, {
      variant: again ? 'paper' : 'yellow', cls: 'tkx-draw' + (missing ? ' is-short' : ''),
      onclick: again ? bagSheet.stage.guarded(() => openBags(count, el)) : () => openBags(count, el),
    });
    el.dataset.tkx = `${again ? 'again' : 'open'}-${count}`;
    if (missing) el.setAttribute('aria-disabled', 'true');
    el.append(h('span', { class: 'tkx-draw__price' }, h('i', { class: 'tk-coin' }), String(costOf(count))));
    if (missing) el.append(h('span', { class: 'tkx-draw__short' }, t`还差 ${missing} 金币`));
    return el;
  }

  // How far the promise is: at the latest the bag number BAG.lookEvery holds a look.
  function promise(save) {
    const opened = Math.min(save.kit.sinceLook ?? 0, BAG.lookEvery - 1), left = BAG.lookEvery - opened;
    const complete = Object.keys(LOOKS).every((id) => ownsLook(save, id));
    return h('div', { class: 'tkx-promise' },
      h('div', { class: 'tkx-promise__row' }, meter(opened, BAG.lookEvery), h('i', { 'aria-hidden': 'true' }, lookIcon('fortune'))),
      h('p', null, complete
        ? words(t`装扮你都有了，再抽到会换成 ${bagSize(save, data).double} 片技能碎片。`)
        : left === 1 ? words(t('下一个一定有装扮！')) : words(t`最迟第 ${BAG.lookEvery} 个一定有装扮，还差 ${left} 个。`)));
  }

  // What can be inside, as it is in the table the bags are filled from.
  function oddsNote(save) {
    const size = bagSize(save, data), last = size === BAG.sizes[data.STAGE_ORDER.at(-1)];
    const weights = Object.entries(BAG.rarityWeights), sum = weights.reduce((n, [, weight]) => n + weight, 0);
    const cell = (icon, name, odds) => h('li', null, icon, h('span', null, name), h('b', null, `${odds}%`));
    const range = ([lo, hi]) => (lo === hi ? lo : `${lo}–${hi}`);
    return h('div', { class: 'tkx-odds' },
      h('h3', { class: 'tkx-odds__title' }, t('袋里有什么')),
      h('ul', { class: 'tkx-odds__row' },
        cell(coinIcon(), t('金币'), BAG.odds.coins),
        cell(shardIcon('freeze'), t('技能碎片'), BAG.odds.shards),
        cell(h('span', { class: 'tkx-minicard is-on' }, foodPicture('prawn')), t('食材卡'), BAG.odds.card),
        cell(lookIcon('enamel'), t('装扮'), BAG.odds.look)),
      h('p', null, words(t`金币：${BAG.coinSizes.map(({ name, weight }, i) => t`${name} ${range(size.coins[i])}（${weight}%）`).join(t('，'))}。`)),
      h('p', null, words(t`碎片一次 ${range(size.shards)} 片，食材卡 ${range(size.cards)} 张。`)),
      h('p', null, words(t`装扮：${weights.map(([rarity, weight]) => `${RARITY_NAMES[rarity]} ${percent(weight / sum)}`).join(t('，'))}。已经有的，换成 ${size.double} 片碎片。`)),
      !last && h('p', null, words(t('店变大以后，福袋会贵一点，里面也更多。'))));
  }

  function drawBags() {
    const save = getSave();
    const open = bagOpen(save, data);
    const big = h('button', { class: 'tkx-bigbag tk-on', type: 'button', 'aria-label': t('抽 1 个福袋'), disabled: !open, onclick: () => openBags(1, big) },
      h('span', { class: 'tkx-rays' }), bagPicture());
    bagSheet.body.replaceChildren(
      sheetBar(t('福袋'), () => closeSheet(), coins(save.coins)),
      h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tkx-bagcol' },
        big,
        open
          ? h('div', { class: 'tkx-draws' }, drawButton(1), drawButton(5))
          : h('p', { class: 'tkx-notice' }, words(t`${placeOf(BAG.from)}开始有福袋。`)),
        h('p', { class: 'tkx-nomoney' }, words(t('只用游戏里的金币，不用真钱。'))),
        open && promise(save),
        oddsNote(save))));
  }

  /* -------------------------------------------------- what is on a gift card */
  // Gifts of one opening are all booked already. For its own line a card counts only what
  // it and the cards before it brought.
  const broughtLater = (gifts, at, field) => gifts.slice(at + 1).reduce((sum, gift) => sum + (gift[field] === gifts[at][field] ? gift.count ?? 0 : 0), 0);

  function shardLines(gifts, at) {
    const info = skillInfo(getSave(), gifts[at].skill), have = info.shards - broughtLater(gifts, at, 'skill');
    if (info.need === null) return [h('p', null, words(t('这个技能已经满级了。')))];
    return [meter(have, info.need), h('p', null, have >= info.need
      ? h('b', { class: 'tkx-good' }, words(t`够了！可以升到 ${info.level + 1} 级`))
      : words(t`再 ${info.need - have} 片升到 ${info.level + 1} 级`))];
  }

  function cardLines(gifts, at) {
    const save = getSave(), info = materialInfo(save, gifts[at].ingredient), have = info.cards - broughtLater(gifts, at, 'ingredient');
    if (info.need === null) return [h('p', null, words(t`已经是${GRADES[info.grade].name}了。`))];
    const next = GRADES[info.grade + 1];
    const text = !craftOpen(save, data) ? words(t`先收着，${placeOf(CRAFT_FROM)}开始能合成`)
      : have >= info.need ? h('b', { class: 'tkx-good' }, words(t`够了！可以合成${next.name}`))
        : words(t`再 ${info.need - have} 张合成${next.name}，菜价 +${percent(next.share)}`);
    return [meter(have, info.need), h('p', null, text)];
  }

  const amount = (count) => h('span', { class: 'tkx-amount' }, `×${count}`);

  const isBigWin = (gift) => gift.kind === 'coins' && gift.size === BAG.coinSizes.length - 1;

  function giftFront(gifts, at) {
    const gift = gifts[at];
    if (gift.kind === 'coins') {
      return [h('div', { class: 'tkx-gift__pic is-coins' }, isBigWin(gift) && h('span', { class: 'tkx-rays' }), coinIcon()),
        h('div', { class: 'tkx-gift__text' },
          h('h3', { class: 'tkx-gift__name' }, h('span', { class: 'tk-nowrap' }, t('金币 '), h('span', { class: 'tkx-amount' }, `+${gift.amount}`))),
          h('p', null, words(isBigWin(gift) ? t('大奖！头家今天运气真好。') : t('放进钱箱，下次再用。')))),
        isBigWin(gift) && h('span', { class: 'tk-stamp tk-stamp--big tkx-gift__new' }, t('大奖！'))];
    }
    if (gift.kind === 'card') {
      return [h('div', { class: 'tkx-gift__pic is-card' }, framed(gift.ingredient, materialInfo(getSave(), gift.ingredient).grade)),
        h('div', { class: 'tkx-gift__text' },
          h('h3', { class: 'tkx-gift__name' }, nameTag(data, gift.ingredient), h('span', { class: 'tk-nowrap' }, t('食材卡 '), amount(gift.count))),
          cardLines(gifts, at))];
    }
    if (gift.kind === 'look' && gift.isNew) {
      const look = LOOKS[gift.look];
      return [h('div', { class: `tkx-gift__pic is-look is-r${look.rarity}` }, h('span', { class: 'tkx-rays' }), lookPicture(gift.look)),
        h('div', { class: 'tkx-gift__text' },
          h('h3', { class: 'tkx-gift__name' }, look.name, rarityTag(look.rarity)),
          h('p', null, words(look.line))),
        h('span', { class: 'tk-stamp tk-stamp--big tkx-gift__new' }, t('新！'))];
    }
    // shards, also those a look turns into that the player already has
    const double = gift.kind === 'look';
    return [h('div', { class: 'tkx-gift__pic is-shards', style: { '--tkx-tone': SKILL_COLOURS[gift.skill] } }, shardIcon(gift.skill)),
      h('div', { class: 'tkx-gift__text' },
        double && h('p', { class: 'tkx-gift__double' }, words(t`「${LOOKS[gift.look].name}」已经有了，换成`)),
        h('h3', { class: 'tkx-gift__name' }, h('span', { class: 'tk-nowrap' }, SKILLS[gift.skill].name), h('span', { class: 'tk-nowrap' }, t('碎片 '), amount(gift.count))),
        shardLines(gifts, at))];
  }

  // 去看看 leads to the tab where something can be done with these gifts.
  function tabFor(gifts) {
    const save = getSave();
    if (gifts.some((gift) => gift.kind === 'look' && gift.isNew)) return 'looks';
    if (gifts.some((gift) => gift.skill && skillInfo(save, gift.skill).ready)) return 'skills';
    if (craftOpen(save, data) && gifts.some((gift) => gift.kind === 'card' && materialInfo(save, gift.ingredient).ready)) return 'materials';
    return gifts.find((gift) => gift.kind !== 'coins').kind === 'card' ? 'materials' : 'skills';
  }

  function playOpening(gifts) {
    const { stage } = bagSheet;
    const cards = gifts.map((gift, i) => h('li', { class: 'tkx-gift', style: { '--i': String(i) } },
      h('div', { class: 'tkx-gift__turn' },
        h('div', { class: 'tkx-gift__back' }, bagIcon()),
        h('div', { class: 'tkx-gift__front' + (gift.kind === 'look' && gift.isNew ? ` is-r${LOOKS[gift.look].rarity}` : isBigWin(gift) ? ' is-r3' : '') }, giftFront(gifts, i)))));
    const layer = h('div', { class: 'tkx-show tkx-opening ' + (gifts.length > 1 ? 'is-many' : 'is-one'), 'aria-live': 'polite' },
      h('div', { class: 'tkx-show__top' }, coins(getSave().coins)),
      h('div', { class: 'tkx-opening__bag', 'aria-hidden': 'true' }, h('span', { class: 'tkx-rays' }), bagPicture()),
      h('ul', { class: 'tkx-gifts' }, cards),
      h('div', { class: 'tkx-show__foot' },
        drawButton(gifts.length === 5 ? 5 : 1, true),
        gifts.some((gift) => gift.kind !== 'coins') && button(t('去看看'), { variant: 'yellow', onclick: stage.guarded(() => { const tab = tabFor(gifts); stage.close(); show('album', { tab }); }) }),
        button(t('好了'), { variant: 'red', onclick: stage.guarded(stage.close) })));
    const turn = (card, gift) => () => {
      card.classList.add('is-up');
      sfx((gift.kind === 'look' && gift.isNew) || isBigWin(gift) ? 'star' : gift.kind === 'coins' ? 'coin' : 'plop');
    };
    const burst = () => {
      layer.classList.add('is-burst');
      sfx('fever');
      const box = layer.getBoundingClientRect();
      sparks(layer, box.width / 2, box.height * 0.42, ['#FFC832', '#FFF4DC', '#FF8A7E'], 1.8);
    };
    sfx('clink');
    stage.start(layer, [
      [BURST_AT, burst],
      ...cards.map((card, i) => [FIRST_CARD_AT + i * CARD_EVERY, turn(card, gifts[i])]),
      [FIRST_CARD_AT + (cards.length - 1) * CARD_EVERY + CARD_TURN, () => {}],
    ]);
  }

  const bag = {
    el: bagSheet.el,
    render() {
      const { stage, el } = bagSheet;
      if (el.hidden) stage.close();          // opened afresh by the shell, not redrawn
      drawBags();
      // the save changed while gifts are showing: only the coins on that layer are out of date
      if (stage.layer) stage.layer.querySelector('.tkx-show__top').replaceChildren(coins(getSave().coins));
    },
  };

  /* ================================================================== 收藏 */
  const albumSheet = sheet('tkx-album');
  let tab = null;

  const readySkills = (save) => openSkills(save, data).filter((id) => skillInfo(save, id).ready);
  const readyMaterials = (save) => (craftOpen(save, data) ? openIngredients(save, data).filter((id) => materialInfo(save, id).ready) : []);

  function albumTabs(save) {
    const ingredients = openIngredients(save, data), looks = Object.keys(LOOKS);
    const meta = {
      skills: `${openSkills(save, data).length}/${SKILL_ORDER.length}`,
      materials: `${ingredients.filter((id) => materialInfo(save, id).grade > 0).length}/${ingredients.length}`,
      looks: `${looks.filter((id) => ownsLook(save, id)).length}/${looks.length}`,
    };
    const news = { skills: readySkills(save).length > 0 && t('有技能可以升级'), materials: readyMaterials(save).length > 0 && t('有食材可以合成') };
    const faces = { skills: skillIcon('boost'), materials: h('span', { class: 'tkx-minicard is-on' }, foodPicture(ingredients[0])), looks: lookIcon('batik') };
    return h('nav', { class: 'tk-venues tkx-tabs', 'aria-label': t('收藏') }, Object.entries(TABS).map(([id, name]) =>
      h('button', {
        class: 'tk-venue tkx-tab tk-on' + (id === tab ? ' is-current' : ''), type: 'button', 'aria-pressed': String(id === tab), 'data-tkx': 'tab-' + id,
        // through the shell, so that it knows the tab when it redraws the sheet
        onclick: () => { if (id !== tab) show('album', { tab: id }); },
      },
        faces[id],
        h('span', { class: 'tkx-tab__text' }, h('span', { class: 'tk-venue__name' }, name), h('span', { class: 'tk-venue__meta' }, meta[id])),
        news[id] && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': news[id] }))));
  }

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
        h('p', null, words(skill.line(info.value) + (info.uses > 1 ? t`每关送 ${info.uses} 次。` : '')))),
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

  const skillsPage = (save) => [
    h('p', { class: 'tk-sheet__lead' }, words(t`集够碎片就能升级，最高 ${SKILLS.freeze.values.length} 级。每一关每样送 1 次，${FREE_USES.slice(1).map((level, i) => t`${level} 级起送 ${i + 2} 次`).join(t('，'))}。`)),
    h('ul', { class: 'tkx-skills' }, SKILL_ORDER.map((id) => skillCard(save, id))),
  ];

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

  function materialsPage(save) {
    // ready ones first, then those with cards, the finished ones last
    const rank = (id) => { const info = materialInfo(save, id); return info.need === null ? 3 : info.ready ? 0 : info.cards > 0 ? 1 : 2; };
    const ids = openIngredients(save, data).map((id, i) => ({ id, i, rank: rank(id) })).sort((a, b) => a.rank - b.rank || a.i - b.i).map(({ id }) => id);
    const [, fine, best] = GRADES;
    return [
      craftOpen(save, data)
        ? h('p', { class: 'tk-sheet__lead' }, words(t`同一种食材集 ${fine.need} 张卡变${fine.name}，用它做的菜卖贵 ${percent(fine.share)}。再集 ${best.need} 张变${best.name}，卖贵 ${percent(best.share)}。`))
        : h('p', { class: 'tkx-notice' }, words(t`${placeOf(CRAFT_FROM)}开始可以合成。现在拿到的食材卡，先帮你收着。`)),
      h('ul', { class: 'tkx-materials' }, ids.map((id) => materialTile(save, id))),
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

  /* ----------------------------------------------------------------- 装扮 */
  function lookTile(save, id) {
    const look = LOOKS[id], owned = ownsLook(save, id), inUse = owned && worn(save, look.slot) === id;
    const foot = !owned ? h('p', { class: 'tkx-look__from' }, bagIcon(), t('从福袋抽'))
      : inUse ? h('span', { class: 'tkx-top' }, glyph('check'), t('使用中'))
        : tagged(button(t('使用'), { variant: 'paper', cls: 'tk-btn--small', onclick: () => wearLook(id) }), 'wear-' + id);
    return h('li', { class: `tkx-look is-r${look.rarity}` + (owned ? '' : ' is-missing') + (inUse ? ' is-worn' : ''), 'data-look': id },
      h('div', { class: 'tkx-look__pic' }, owned && look.rarity === 3 && h('span', { class: 'tkx-rays' }), lookPicture(id), rarityTag(look.rarity)),
      h('h4', { class: 'tkx-look__name' }, look.name),
      h('p', { class: 'tkx-look__line' }, words(look.line)),
      foot);
  }

  function wearLook(id) {
    on.wear(id);
    drawAlbum();
    const pic = albumSheet.body.querySelector(`[data-look="${id}"] .tk-icon`);
    if (pic?.animate && !prefersLessMotion()) pic.animate([{ scale: '1' }, { scale: '1.18' }, { scale: '0.96' }, { scale: '1' }], { duration: 380, easing: 'ease-out' });
  }

  const looksPage = (save) => [
    h('p', { class: 'tk-sheet__lead' }, words(t('换一换，摊子和头家都不一样，还会帮点小忙。'))),
    Object.entries(LOOK_SLOTS).map(([slot, { name }]) => {
      const ids = Object.keys(LOOKS).filter((id) => LOOKS[id].slot === slot);
      return h('section', { class: 'tk-chapter' },
        h('h3', { class: 'tk-chapter__name' }, name, h('small', null, `${ids.filter((id) => ownsLook(save, id)).length}/${ids.length}`)),
        h('ul', { class: 'tkx-looks' }, ids.map((id) => lookTile(save, id))));
    }),
  ];

  /* ------------------------------------------------------------ the album */
  const PAGES = { skills: skillsPage, materials: materialsPage, looks: looksPage };

  function drawAlbum() {
    const save = getSave(), { body } = albumSheet;
    const top = body.querySelector('.tk-scroll')?.scrollTop ?? 0;
    const sameTab = body.dataset.tab === tab;
    body.dataset.tab = tab;
    body.replaceChildren(
      sheetBar(t('收藏'), () => closeSheet()),
      albumTabs(save),
      h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' }, PAGES[tab](save))));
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
      // without a wish: the tab where something can be done
      tab = PAGES[asked] ? asked : tab ?? (!readySkills(save).length && readyMaterials(save).length ? 'materials' : 'skills');
      drawAlbum();
    },
  };

  return { bag, album };
}
