// Two sheets: 福袋 (lucky bags, bought with the game's coins, so many a day) and 收藏 (what the
// player collects: skills and better ingredients; the wok and the clothes are on the 头家's own
// panel, heropanel.js). Same shape as the screens in menus.js: { el, render(params) }, opened and
// redrawn by the shell (ui.js).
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
import { pieceIcon } from './lifeicons.js';
import { kindText, longTime, everySecond } from './lifeparts.js';
import { SKILLS, SKILL_ORDER, GRADES, CRAFT_FROM, LOOKS, LOOK_SLOTS, RARITY_NAMES, WHOLE_PIECES, BAG, FREE_USES } from '../game/powers.js';
import { bagOpen, bagSize, bagCost, craftOpen, openSkills, skillInfo, materialInfo, craftGain, openIngredients, craftAll, upgradeAll } from '../game/collection.js';
import { ATTRS, gearState } from '../game/hero.js';
import { bagsLeft, secondsToMidnight, openingState, OPENING, dayOf } from '../game/daily.js';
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
  const left = () => bagsLeft(getSave(), on.now());

  function refusal({ reason, missing } = {}) {
    if (reason === 'coins') return t`还差 ${missing} 金币，开档赚一点再来`;
    return bagOpen(getSave(), data) && left() === 0 ? t('今天的福袋抽完了，明天再来！') : t('现在还不能抽');
  }

  function openBags(count, tapped) {
    const result = on.openBags(count);       // redraws this sheet before it returns
    if (result?.ok) { playOpening(result.gifts); return; }
    sfx('error');
    shake(tapped);
    toast(refusal(result ?? {}));
  }

  // The fourteen days of free bags (daily.js OPENING): today's are opened here, like bought ones.
  function freeBags(tapped) {
    const result = on.takeOpening();         // redraws this sheet before it returns
    if (result?.ok) { playOpening(result.gifts); return; }
    sfx('error');
    shake(tapped);
  }
  function openingRow(save) {
    const { open, taken, left: days, ready } = openingState(save, data, on.now());
    if (!open || (!days && !ready && save.opening.day !== dayOf(on.now()))) return null;
    const go = ready && button(t`免费抽 ${OPENING.bags} 包`, { variant: 'red', cls: 'tkx-free__go', onclick: () => freeBags(go) });
    if (go) go.dataset.tkx = 'free';
    return h('div', { class: 'tkx-free' + (ready ? ' is-ready' : '') },
      h('p', null, h('b', null, t`开张礼 ${taken}/${OPENING.days} 天`), h('small', null, ready ? t`今天的 ${OPENING.bags} 个免费福袋还没抽` : days ? t('今天的抽过了，明天还有') : t('十四天都拿完了'))),
      go || h('span', { class: 'tkx-free__done' }, glyph('check')));
  }

  function drawButton(count, again = false) {
    const missing = missingFor(count);
    const el = button(again ? t`再抽 ${count} 包` : t`抽 ${count} 包`, {
      variant: again ? 'paper' : 'yellow', cls: 'tkx-draw' + (missing ? ' is-short' : ''),
      onclick: again ? bagSheet.stage.guarded(() => openBags(count, el)) : () => openBags(count, el),
    });
    el.dataset.tkx = `${again ? 'again' : 'open'}-${count}`;
    if (missing) el.setAttribute('aria-disabled', 'true');
    el.append(h('span', { class: 'tkx-draw__price' }, h('i', { class: 'tk-coin' }), String(costOf(count))));
    if (missing) el.append(h('span', { class: 'tkx-draw__short' }, t`还差 ${missing} 金币`));
    return el;
  }

  const MANY = 5;                  // bags in one go, or what is left of the day's
  const bagsNow = (count) => h('span', { class: 'tkx-left__text' }, t('今天还能抽 '), h('b', null, String(count)), t(' 包'));

  // The day's bags in a row, those already opened as empty places.
  const dayRow = (count) => h('div', { class: 'tkx-left' }, h('p', null, bagsNow(count)),
    h('span', { class: 'tkx-left__row', 'aria-hidden': 'true' }, Array.from({ length: BAG.perDay }, (_, i) => h('i', { class: i < count ? 'is-on' : '' }, bagIcon()))));

  // The day's bags are gone. The clock runs; at midnight the sheet is drawn anew.
  function comeBack() {
    const clock = h('b', null, longTime(secondsToMidnight(on.now())));
    const el = h('div', { class: 'tkx-notice tkx-comeback' }, h('h3', null, t('明天再来！')), h('p', null, t('新的福袋还要等 '), clock));
    return { el, tick: () => { clock.textContent = longTime(secondsToMidnight(on.now())); } };
  }

  // What can be inside and how often, as it is in the table the bags are filled from.
  function oddsNote(save) {
    const size = bagSize(save, data), last = size === BAG.sizes[data.STAGE_ORDER.at(-1)];
    const { odds, coinSizes } = BAG, sum = coinSizes.reduce((n, { weight }) => n + weight, 0);
    const range = ([lo, hi]) => (lo === hi ? lo : `${lo}–${hi}`);
    const row = (icon, name, what, share) => h('li', { class: 'tkx-odds__row' },
      h('span', { class: 'tkx-odds__pic' }, icon), h('div', null, h('h4', null, name), what), h('b', null, `${share}%`));
    // what nobody needs any more is not in the bags: they hold something else instead
    const finished = Object.keys(LOOK_SLOTS).every((slot) => !gearState(save, slot).next) || (bagOpen(save, data) && openSkills(save, data).every((id) => skillInfo(save, id).need === null));
    const whole = Object.values(LOOKS).filter(({ rarity }) => rarity === 1).map(({ name }) => name).join(t('、'));
    return h('div', { class: 'tkx-odds' },
      h('h3', { class: 'tkx-odds__title' }, t('袋里有什么'), h('small', null, t('抽到的机会'))),
      h('ul', null,
        row(coinIcon(), t('金币'), h('dl', { class: 'tkx-odds__sizes' }, coinSizes.map(({ name, weight }, i) => [h('dt', null, name), h('dd', null, range(size.coins[i])), h('dd', null, `${(odds.coins * weight) / sum}%`)])), odds.coins),
        row(h('span', { class: 'tkx-minicard is-on' }, foodPicture('prawn')), t('食材卡'), h('p', null, t`一次 ${range(size.cards)} 张`), odds.card),
        row(shardIcon('freeze'), t('技能碎片'), h('p', null, t`一次 ${range(size.shards)} 片`), odds.shards),
        row(pieceIcon('wok'), t('镬和时装的碎片'), h('p', null, t`一次 ${range(BAG.pieces)} 片`), odds.pieces),
        row(lookIcon('enamel'), t('整件镬或时装'), h('p', null, words(whole)), odds.look)),
      h('p', null, words(t`镬和时装抽到的都是「${RARITY_NAMES[1]}」，集碎片慢慢升，可以一直升到「${RARITY_NAMES[3]}」。整件已经有了，就换成 ${WHOLE_PIECES} 片碎片。`)),
      finished && h('p', null, words(t('已经满级的不用再抽，会换成别的。'))),
      !last && h('p', null, words(t('店变大以后，福袋会贵一点，里面也更多。'))));
  }

  function drawBags() {
    const save = getSave(), { body } = bagSheet, top = body.querySelector('.tk-scroll')?.scrollTop ?? 0;
    const open = bagOpen(save, data), count = open ? left() : 0, gone = open && count === 0;
    const big = h('button', { class: 'tkx-bigbag tk-on', type: 'button', 'aria-label': t('抽 1 包福袋'), disabled: count === 0, onclick: () => openBags(1, big) },
      h('span', { class: 'tkx-rays' }), bagPicture(), gone && h('span', { class: 'tk-stamp tk-stamp--big tkx-gone' }, t('今天抽完了')));
    const again = gone ? comeBack() : null, free = openingRow(save);
    body.replaceChildren(
      sheetBar(t('福袋'), () => closeSheet(), coins(save.coins)),
      h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tkx-bagcol' + (free ? ' has-free' : '') },
        free,
        big,
        !open ? h('p', { class: 'tkx-notice' }, words(t`${placeOf(BAG.from)}开始有福袋。`))
          : gone ? again.el
            : [dayRow(count), h('div', { class: 'tkx-draws' + (count === 1 ? ' is-single' : '') }, drawButton(1), count > 1 && drawButton(Math.min(MANY, count)))],
        h('p', { class: 'tkx-nomoney' }, words(t('只用游戏里的金币，不用真钱。'))),
        oddsNote(save))));
    if (top) body.querySelector('.tk-scroll').scrollTop = top;
    if (open) everySecond(big, () => { if (left() !== count) drawBags(); else again?.tick(); });
  }

  /* -------------------------------------------------- what is on a gift card */
  // Gifts of one opening are all booked already. For its own line a card counts only what
  // it and the cards before it brought.
  const broughtLater = (gifts, at, field) => gifts.slice(at + 1).reduce((sum, gift) => sum + (gift[field] === gifts[at][field] ? gift.count ?? 0 : 0), 0);

  const lastOf = (gifts, at, field) => !gifts.slice(at + 1).some((gift) => gift[field] === gifts[at][field]);
  const enough = (text) => h('p', null, h('b', { class: 'tkx-good' }, words(text)));

  // A key on a card leads to the page where something can be done with what it holds now.
  const cardKey = (label, screen, params) => button(label, { variant: 'yellow', cls: 'tk-btn--small tkx-gift__key', onclick: bagSheet.stage.guarded(() => { bagSheet.stage.close(); show(screen, params); }) });

  // Each of these: { lines, key }, how far the player is with this skill, ingredient or slot.
  function shardLines(gifts, at) {
    const info = skillInfo(getSave(), gifts[at].skill), have = info.shards - broughtLater(gifts, at, 'skill');
    if (info.need === null) return { lines: [h('p', null, words(t('这个技能已经满级了。')))] };
    if (have < info.need) return { lines: [meter(have, info.need), h('p', null, words(t`再 ${info.need - have} 片升到 ${info.level + 1} 级`))] };
    return { lines: [meter(have, info.need), enough(t`够了！可以升到 ${info.level + 1} 级`)], key: lastOf(gifts, at, 'skill') && cardKey(t('去升级'), 'album', { tab: 'skills' }) };
  }

  function cardLines(gifts, at) {
    const save = getSave(), info = materialInfo(save, gifts[at].ingredient), have = info.cards - broughtLater(gifts, at, 'ingredient');
    if (info.need === null) return { lines: [h('p', null, words(t`已经是${GRADES[info.grade].name}了。`))] };
    const next = GRADES[info.grade + 1], bar = meter(have, info.need);
    if (!craftOpen(save, data)) return { lines: [bar, h('p', null, words(t`先收着，${placeOf(CRAFT_FROM)}开始能合成`))] };
    if (have < info.need) return { lines: [bar, h('p', null, words(t`再 ${info.need - have} 张合成${next.name}，菜价 +${percent(next.share)}`))] };
    return { lines: [bar, enough(t`够了！可以合成${next.name}`)], key: lastOf(gifts, at, 'ingredient') && cardKey(t('去合成'), 'album', { tab: 'materials' }) };
  }

  function pieceLines(gifts, at) {
    const { slot } = gifts[at], state = gearState(getSave(), slot), have = state.have - broughtLater(gifts, at, 'slot'), { next } = state;
    if (!next) return { lines: [h('p', null, words(t('已经满级了。')))] };
    const bar = meter(have, next.need), look = next.rarity > state.rarity && LOOKS[next.look].name;      // the step into a new kind changes the look
    if (have < next.need) return { lines: [bar, h('p', null, words(look ? t`再 ${next.need - have} 片换成「${look}」` : t`再 ${next.need - have} 片升到${kindText(next)}`))] };
    if (next.missing) {
      const { level, attr } = next.missing;
      return { lines: [bar, h('p', null, words(level ? t`碎片够了，头家 ${level} 级就能升` : t`碎片够了，${ATTRS[attr[0]].name} ${attr[1]} 点就能升`))] };
    }
    return { lines: [bar, enough(look ? t`够了！可以换成「${look}」` : t`够了！可以升到${kindText(next)}`)], key: lastOf(gifts, at, 'slot') && cardKey(t('去升级'), 'hero', { slot }) };
  }

  const amount = (count) => h('span', { class: 'tkx-amount' }, `×${count}`);
  const isBigWin = (gift) => gift.kind === 'coins' && gift.size === BAG.coinSizes.length - 1;
  const isWhole = (gift) => gift.kind === 'look' || !!gift.whole;            // also the one that comes as pieces because he has it
  const isPrize = (gift) => isBigWin(gift) || isWhole(gift);
  const rays = () => h('span', { class: 'tkx-rays' });
  const picture = (kind, ...content) => h('div', { class: `tkx-gift__pic is-${kind}` }, content);
  const prizeStamp = (text) => h('span', { class: 'tk-stamp tk-stamp--big tkx-gift__new' }, text);

  // The parts of a card for something that is collected: name, how many, how far.
  const collected = (name, unit, gift, { lines, key }, before = null) => [
    h('div', { class: 'tkx-gift__text' + (key ? ' is-ready' : '') }, before,
      h('h3', { class: 'tkx-gift__name' }, name, h('span', { class: 'tk-nowrap' }, unit, amount(gift.count))), lines),
    key];

  // What the wok or the clothes bring as they are now: 力量 +1，金币收入 +1.3%
  const givesText = ({ points, income }) => [...Object.entries(points).map(([id, n]) => `${ATTRS[id].name} +${n}`), income > 0 && t`金币收入 +${finePercent(income)}`].filter(Boolean).join(t('，'));

  function giftFront(gifts, at) {
    const gift = gifts[at];
    switch (gift.kind) {
      case 'coins':
        return [picture('coins', isBigWin(gift) && rays(), coinIcon(), isBigWin(gift) && prizeStamp(t('大奖！'))),
          h('div', { class: 'tkx-gift__text' },
            h('h3', { class: 'tkx-gift__name' }, h('span', { class: 'tk-nowrap' }, t('金币 '), h('span', { class: 'tkx-amount' }, `+${gift.amount}`))),
            h('p', null, words(isBigWin(gift) ? t('大奖！头家今天运气真好。') : t('放进钱箱，下次再用。'))))];
      case 'card':
        return [picture('card', framed(gift.ingredient, materialInfo(getSave(), gift.ingredient).grade)),
          ...collected(nameTag(data, gift.ingredient), t('食材卡 '), gift, cardLines(gifts, at))];
      case 'look': {
        const { slot, name } = LOOKS[gift.look], state = gearState(getSave(), slot);
        return [picture('look', rays(), lookPicture(gift.look), prizeStamp(t('整件！'))),
          h('div', { class: 'tkx-gift__text' },
            h('h3', { class: 'tkx-gift__name' }, name, h('span', { class: 'tkx-kind' }, kindText(state))),
            h('p', null, words(t`头家换上了！${givesText(state.gives)}`))),
          cardKey(t('去看看'), 'hero', { slot })];
      }
      case 'pieces': {
        const { piece } = LOOK_SLOTS[gift.slot], owned = LOOKS[gift.whole];
        return [owned ? picture('look', rays(), lookPicture(gift.whole), prizeStamp(t('整件！'))) : picture('pieces', pieceIcon(gift.slot)),
          ...collected(null, piece + ' ', gift, pieceLines(gifts, at), owned && h('p', { class: 'tkx-gift__whole' }, words(t('这件已经有了，换成'))))];
      }
      default:
        return [h('div', { class: 'tkx-gift__pic is-shards', style: { '--tkx-tone': SKILL_COLOURS[gift.skill] } }, shardIcon(gift.skill)),
          ...collected(h('span', { class: 'tk-nowrap' }, SKILLS[gift.skill].name), t('碎片 '), gift, shardLines(gifts, at))];
    }
  }

  // Over the cards: how many bags are left today, and the coins.
  const showTop = () => [left() > 0 ? bagsNow(left()) : h('span', { class: 'tkx-left__text' }, t('今天抽完了，明天再来')), coins(getSave().coins)];

  function playOpening(gifts) {
    const { stage } = bagSheet;
    const cards = gifts.map((gift, i) => h('li', { class: 'tkx-gift', style: { '--i': String(i) } },
      h('div', { class: 'tkx-gift__turn' },
        h('div', { class: 'tkx-gift__back' }, bagIcon()),
        h('div', { class: 'tkx-gift__front' + (isPrize(gift) ? ' is-prize' : '') }, giftFront(gifts, i)))));
    const more = Math.min(gifts.length > 1 ? MANY : 1, left());
    const layer = h('div', { class: 'tkx-show tkx-opening ' + (gifts.length > 1 ? 'is-many' : 'is-one') + (gifts.length > MANY ? ' is-lots' : ''), 'aria-live': 'polite' },
      h('div', { class: 'tkx-show__top' }, showTop()),
      h('div', { class: 'tkx-opening__bag', 'aria-hidden': 'true' }, h('span', { class: 'tkx-rays' }), bagPicture()),
      h('ul', { class: 'tkx-gifts' }, cards),
      h('div', { class: 'tkx-show__foot' },
        more > 0 && drawButton(more, true),
        button(t('好了'), { variant: 'red', onclick: stage.guarded(stage.close) })));
    const turn = (card, gift) => () => {
      card.classList.add('is-up');
      sfx(isPrize(gift) ? 'star' : gift.kind === 'coins' ? 'coin' : 'plop');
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
      // the save changed while gifts are showing: only the top line of that layer is out of date
      if (stage.layer) stage.layer.querySelector('.tkx-show__top').replaceChildren(...showTop());
    },
  };

  /* ================================================================== 收藏 */
  const albumSheet = sheet('tkx-album');
  let tab = null;

  const readySkills = (save) => openSkills(save, data).filter((id) => skillInfo(save, id).ready);
  const readyMaterials = (save) => (craftOpen(save, data) ? openIngredients(save, data).filter((id) => materialInfo(save, id).ready) : []);

  function albumTabs(save) {
    const ingredients = openIngredients(save, data);
    const meta = {
      skills: `${openSkills(save, data).length}/${SKILL_ORDER.length}`,
      materials: `${ingredients.filter((id) => materialInfo(save, id).grade > 0).length}/${ingredients.length}`,
    };
    const news = { skills: readySkills(save).length > 0 && t('有技能可以升级'), materials: readyMaterials(save).length > 0 && t('有食材可以合成') };
    const faces = { skills: skillIcon('boost'), materials: h('span', { class: 'tkx-minicard is-on' }, foodPicture(ingredients[0])) };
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
    h('p', { class: 'tk-sheet__lead' }, words(t`福袋和红包里有碎片，集够就能升级，最高 ${SKILLS.freeze.values.length} 级。每个技能每关免费用 1 次，${FREE_USES.slice(1).map((level, i) => t`${level} 级起送 ${i + 2} 次`).join(t('，'))}。`)),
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
        ? h('p', { class: 'tk-sheet__lead' }, words(t`福袋和红包里有食材卡。同一种集 ${fine.need} 张变${fine.name}，用它做的菜卖贵 ${percent(fine.share)}；再集 ${best.need} 张变${best.name}，卖贵 ${percent(best.share)}。`))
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
  const PAGES = { skills: skillsPage, materials: materialsPage };

  function drawAlbum() {
    const save = getSave(), { body } = albumSheet;
    const top = body.querySelector('.tk-scroll')?.scrollTop ?? 0;
    const sameTab = body.dataset.tab === tab;
    body.dataset.tab = tab;
    body.replaceChildren(...[
      sheetBar(t('收藏'), () => closeSheet()),
      albumTabs(save),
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

  return { bag, album };
}
