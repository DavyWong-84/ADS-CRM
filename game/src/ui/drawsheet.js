// 抽卡: the one page where something is drawn for coins. One big row under the other, each for its own thing:
// 福袋 (game/powers.js BAG), 员工 (staff.js HIRE), 建材 (CRATE). Three rows fill the page; a new kind of draw
// is one more entry in DRAWS and KINDS: it becomes one more row, and the list scrolls.
// A draw opens the show over the whole screen: what is drawn bursts out there. Then 「再抽」 goes on at once,
// a tap anywhere else leads back to the rows. Chances and explanations are behind the 「！」 of each row.
// Same shape as the other sheets: { el, render(params) }. The show is built once: a draw changes the
// save, and the shell redraws the sheet while the show has only just begun; render() touches the rows only.
import { h, glyph, prefersLessMotion, shake } from './dom.js';
import { coins, sheetBar, infoWindow } from './parts.js';
import { ingredientIcon, ingredientName } from './dishes.js';
import { shardIcon, bagIcon, bagPicture, coinIcon, lookIcon, SKILL_COLOURS } from './skillicons.js';
import { pieceIcon, staffIcon, hatIcon, stockIcon, crateIcon, cardIcon, GRADE_COLOURS } from './lifeicons.js';
import { big } from './lifeparts.js';
import { sparks, words } from './collection.js';
import { stageOfLevel } from './venues.js';
import { levelNumber, stageOpen } from '../game/growth.js';
import { t } from '../lang/lang.js';

export const DRAWS = ['bag', 'staff', 'stock'];
// the show, in ms after the tap
const BURST_AT = 760, DEAL_AT = 900, TURN_AFTER = 420, TURN_EVERY = 130, PRIZE_WAIT = 420;
const GUARD_MS = 350;            // the tap that skips the show must not close it as well
const HURRY_MS = 700;            // taps that follow a skip or a close this quickly are the same impatience: they pay for nothing
const ROWS_OF_TEN = [3, 4, 3];

export function createDraw({ data, icons, on, plus, getSave, show, closeSheet, toast, sfx }) {
  const { collection, daily, staff } = plus, { BAG, SKILLS, LOOKS, LOOK_SLOTS, RARITY_NAMES, WHOLE_PIECES } = plus.powers;
  const { GRADES, MATERIALS, CRATE, HIRE, MANY } = staff;
  const trades = () => Object.keys(getSave().shops).length > 0;
  const percent = (n) => `${n}%`;

  /* --------------------------------------------------------------- the kinds */
  // cost and act(count): { ok, reason?, missing?, gifts }; tile(gift): { icon, name, prize (0, 1, 2), go? }
  const KINDS = {
    bag: {
      name: t('福袋'), picture: bagPicture, icon: bagIcon,
      closed: () => { if (collection.bagOpen(getSave(), data)) return null; const at = stageOfLevel(data, BAG.from); return t`第 ${levelNumber(data, at.stageId, at.index)} 关开`; },
      cost: (count) => collection.bagCost(getSave(), count, data),
      free: () => collection.bagOpen(getSave(), data) && daily.openingState(getSave(), data, on.now()).ready && daily.OPENING.bags,
      act: (count) => on.openBags(count), actFree: () => on.takeOpening(),
      tile(gift) {
        switch (gift.kind) {
          case 'coins': return { icon: coinIcon(), name: `+${big(gift.amount)}`, prize: gift.size === BAG.coinSizes.length - 1 ? 2 : 0, tone: '#F2B933' };
          case 'card': return { icon: ingredientIcon(data, icons, gift.ingredient), name: `${ingredientName(data, gift.ingredient)} ×${gift.count}`, prize: 0, tone: '#EBD2A4', food: true };
          case 'look': return { icon: lookPart(gift.look), name: LOOKS[gift.look].name, prize: 2, tone: '#F0A81A' };
          case 'pieces': return gift.whole ? { icon: lookPart(gift.whole), name: `${LOOK_SLOTS[gift.slot].piece} ×${gift.count}`, prize: 2, tone: '#F0A81A' }
            : { icon: pieceIcon(gift.slot), name: `${LOOK_SLOTS[gift.slot].piece} ×${gift.count}`, prize: 0, tone: '#D9CBEF' };
          default: return { icon: shardIcon(gift.skill), name: `${SKILLS[gift.skill].short} ×${gift.count}`, prize: 0, tone: SKILL_COLOURS[gift.skill] };
        }
      },
      info: bagInfo,
    },
    staff: {
      name: t('员工'), picture: () => staffIcon({ grade: 4, face: 4 }), icon: hatIcon,
      closed: () => (trades() ? null : t`第 ${levelNumber(data, data.STAGE_ORDER[0], plus.balance.LEVELS_IN_VENUE - 1)} 关开`),
      cost: (count) => staff.dealOf(HIRE.price * collection.drawPrice(getSave(), data), count),
      act: (count) => { const res = on.hireStaff(count); return res.ok ? { ...res, gifts: res.list } : res; },
      tile: (one) => ({ icon: staffIcon(one), name: staff.legendOf(one)?.title ?? staff.STAFF_NAMES[one.face % staff.STAFF_NAMES.length], prize: one.grade >= 3 ? 2 : one.grade === 2 ? 1 : 0, tone: GRADE_COLOURS[one.grade], letter: GRADES[one.grade].letter }),
      info: staffInfo,
    },
    stock: {
      name: t('建材'), picture: crateIcon, icon: crateIcon,
      closed: () => (trades() ? null : t`第 ${levelNumber(data, data.STAGE_ORDER[0], plus.balance.LEVELS_IN_VENUE - 1)} 关开`),
      cost: (count) => staff.dealOf(CRATE.price * collection.drawPrice(getSave(), data), count),
      act: (count) => on.buyCrates(count),
      tile: (gift) => (gift.coins ? { icon: coinIcon(), name: `+${gift.coins}`, prize: 0, tone: '#F2B933' }
        : { icon: stockIcon(gift.id), name: `${MATERIALS[gift.id].name} ×${gift.count}`, prize: gift.id === 'neon' ? 1 : 0, tone: '#EBD2A4' }),
      info: stockInfo,
    },
  };
  function lookPart(id) {
    const url = icons.look?.(id);
    return url ? h('img', { class: 'tk-icon', src: url, alt: '', draggable: 'false' }) : lookIcon(id);
  }

  /* ----------------------------------------------------------- behind the ! */
  const oddsList = (rows) => h('ul', { class: 'tkd3-odds' }, rows.map(([icon, name, what, share]) => h('li', null, h('span', { class: 'tkd3-odds__pic' }, icon), h('b', null, name), h('span', null, what), h('em', null, share))));
  const range = ([lo, hi]) => (lo === hi ? String(lo) : `${lo}–${hi}`);
  const noMoney = () => h('p', { class: 'tkd3-small' }, words(t('只用游戏里的金币，不用真钱。一次抽 10 个打九折，关卡越后面价钱越高。')));
  function bagInfo() {
    const size = collection.bagSize(getSave(), data), { odds, coinSizes } = BAG, sum = coinSizes.reduce((n, { weight }) => n + weight, 0);
    return [
      oddsList([
        ...coinSizes.map(({ name, weight }, i) => [coinIcon(), i ? t`金币${name}` : t('金币小包'), range(size.coins[i]), percent((odds.coins * weight) / sum)]),
        [cardIcon(), t('食材卡'), `×${range(size.cards)}`, percent(odds.card)],
        [shardIcon('freeze'), t('技能碎片'), `×${range(size.shards)}`, percent(odds.shards)],
        [pieceIcon('wok'), t('镬和时装的碎片'), `×${range(BAG.pieces)}`, percent(odds.pieces)],
        [lookIcon('enamel'), t('整件镬或时装'), RARITY_NAMES[1], percent(odds.look)],
      ]),
      h('p', null, words(t`整件已经有了，就换成 ${WHOLE_PIECES} 片碎片。`)), noMoney()];
  }
  function staffInfo() {
    return [
      oddsList(GRADES.map(({ letter, name, odds, income, points }, grade) => [staffIcon({ grade, face: grade }), t`${letter} 级${name}`, `+${Math.round(income * 100)}%` + (points ? t`，属性 +${points}` : ''), percent(odds)])),
      h('p', null, words(t('+% 是看店时那间店每小时多赚的。同级员工可以合成高一级的。'))), noMoney()];
  }
  function stockInfo() {
    return [
      oddsList(CRATE.odds.map(([inside, weight]) => [inside.coins ? coinIcon() : stockIcon(inside.id), inside.coins ? t('金币') : MATERIALS[inside.id].name, inside.coins ? range(inside.coins.map((share) => share * collection.drawPrice(getSave(), data))) : `×${inside.count}`, percent(weight)])),
      h('p', null, words(t('扩建店面要用建材。'))), noMoney()];
  }
  const openInfo = (kind) => { sfx('tap'); infoWindow(el, KINDS[kind].name, KINDS[kind].info()); };

  /* -------------------------------------------------------------- the stage */
  const backdrop = h('div', { class: 'tkp-stage__back' }), field = h('div', { class: 'tkd3-field', 'aria-live': 'polite' });
  const idle = h('div', { class: 'tkd3-idle', 'aria-hidden': 'true' });
  const stage = h('div', { class: 'tkp-stage tkd3-stage' }, backdrop,
    h('div', { class: 'tkp-stage__beam', 'aria-hidden': 'true' }),
    h('div', { class: 'tkp-stage__lamps', 'aria-hidden': 'true' }, Array.from({ length: 9 }, () => h('i'))),
    h('div', { class: 'tkp-stage__floor', 'aria-hidden': 'true' }), idle, field);
  const purse = h('div', { class: 'tkd3-purse' }), after = h('div', { class: 'tkd3-after' });
  // 「跳过动效」: ticked, the result lies there at once; the game remembers it. It stands on both pages.
  const skipping = () => getSave().settings.skipDraw === true;
  const skipBox = () => h('button', { class: 'tkd3-skip tk-on', type: 'button', role: 'checkbox', 'aria-checked': String(skipping()), onclick: () => {
    on.setting('skipDraw', !skipping());
    sfx('tap');
    for (const box of el.querySelectorAll('.tkd3-skip')) box.setAttribute('aria-checked', String(skipping()));
  } }, h('i', null, glyph('check')), t('跳过动效'));
  const corner = h('div', { class: 'tkd3-corner' });
  const showing = h('div', { class: 'tkd3-show', hidden: true }, stage, corner, purse, after);
  let hurried = 0;               // when the last impatient tap was
  const inHurry = () => { const now = performance.now(), yes = now - hurried < HURRY_MS; if (yes) hurried = now; return yes; };
  let steps = [], timer = 0, overAt = 0, last = null;            // last: { kind, count }, for 「再抽」
  const busy = () => steps.length > 0;
  function setIdle(kind) { idle.className = `tkd3-idle is-${kind}`; idle.replaceChildren(h('span', { class: 'tkx-rays' }), KINDS[kind].picture()); }

  function step() {
    steps.shift()[1]();
    if (!steps.length) { overAt = performance.now(); showing.classList.remove('is-drawing'); drawAfter(); }
  }
  // each beat waits for the one before it: a busy phone makes the show longer, never skips its middle
  function wait(from) { timer = setTimeout(() => { const at = steps[0][0]; step(); if (steps.length) wait(at); }, steps[0][0] - from); }
  function skip() { clearTimeout(timer); while (steps.length) step(); }
  function clear() { clearTimeout(timer); steps = []; showing.classList.remove('is-drawing', 'is-still'); corner.replaceChildren(); stage.className = 'tkp-stage tkd3-stage'; field.replaceChildren(); after.replaceChildren(); }
  function leave() { clear(); showing.hidden = true; drawRows(); }
  /** Under what came out: once more the same, or back to the rows. */
  function drawAfter() {
    const { kind, count } = last;
    purse.replaceChildren(coins(getSave().coins));
    corner.replaceChildren(skipBox());
    after.replaceChildren(h('button', { class: 'tk-btn tk-btn--paper tkd3-back tk-on', type: 'button', onclick: leave }, t('返回')), drawButton(kind, count, 'yellow', { again: true }));
  }

  function play(kind, count, gifts) {
    clear();
    last = { kind, count };
    setIdle(kind);
    purse.replaceChildren(coins(getSave().coins));
    showing.hidden = false;
    const still = skipping() || prefersLessMotion();
    const tiles = gifts.map((gift) => KINDS[kind].tile(gift)), best = Math.max(...tiles.map(({ prize }) => prize));
    // where a card flies to from the middle of the show, in cards: ten lie in three rows
    const place = (i) => { if (tiles.length !== 10) return [0, 0]; let row = 0, at = i; while (at >= ROWS_OF_TEN[row]) at -= ROWS_OF_TEN[row++]; return [(ROWS_OF_TEN[row] - 1) / 2 - at, 1 - row]; };
    const cards = tiles.map(({ icon, name, prize, tone, letter, food }, i) => h('div', { class: `tkd3-card is-p${prize}`, style: { '--i': String(i), '--dx': String(place(i)[0]), '--dy': String(place(i)[1]), '--tone': tone, '--turn': `${((i * 47) % 30) - 15}deg` } },
      h('div', { class: 'tkd3-card__turn' },
        h('div', { class: 'tkd3-card__back' }, KINDS[kind].icon()),
        h('div', { class: 'tkd3-card__front' },
          h('span', { class: 'tkd3-card__pic' + (food ? ' is-food' : '') }, prize === 2 && h('span', { class: 'tkx-rays' }), icon), h('b', null, name),
          letter && h('i', { class: 'tkm-letter', style: { '--grade': tone } }, letter)))));
    const grid = h('div', { class: 'tkd3-grid ' + (cards.length === 1 ? 'is-one' : '') }, cards);
    field.replaceChildren(h('i', { class: 'tkd3-ring' }), h('i', { class: 'tkd3-ring is-late' }), h('i', { class: 'tkd3-flash' }), grid);
    stage.classList.add('is-charging', `is-best${best}`);
    if (still) {        // everything at once and in silence, but for one sound
      showing.classList.add('is-still');
      stage.classList.replace('is-charging', 'is-burst');
      stage.classList.add('is-dealt');
      for (const card of cards) card.classList.add('is-up');
      sfx(best ? 'star' : 'plop');
      overAt = performance.now();
      drawAfter();
      return;
    }
    showing.classList.add('is-drawing');
    sfx('clink');
    const around = (node, colours, k) => { const area = stage.getBoundingClientRect(), box = node.getBoundingClientRect(); sparks(field, box.left - area.left + box.width / 2, box.top - area.top + box.height / 2, colours, k); };
    let at = DEAL_AT + TURN_AFTER;
    steps = [
      [BURST_AT, () => { stage.classList.replace('is-charging', 'is-burst'); sfx('fever'); around(idle, ['#FFC832', '#FFF4DC', best === 2 ? '#FF8A7E' : '#FFC832'], best === 2 ? 2.4 : 1.7); }],
      [DEAL_AT, () => { stage.classList.add('is-dealt'); }],
      ...cards.map((card, i) => {
        const { prize } = tiles[i];
        if (i) at += TURN_EVERY;
        if (prize === 2) at += PRIZE_WAIT;
        return [at, () => {
          card.classList.add('is-up');
          sfx(prize ? 'star' : 'plop');
          if (prize) around(card, prize === 2 ? ['#FFC832', '#FFF4DC', '#FF8A7E'] : ['#FFC832', '#FFF4DC'], prize === 2 ? 1.3 : 0.8);
          if (prize === 2) stage.animate([{ transform: 'none' }, { transform: 'translate(-3px, 2px)' }, { transform: 'translate(3px, -2px)' }, { transform: 'none' }], { duration: 160, iterations: 2 });
        }];
      }),
      [at + 340, () => {}],
    ];
    wait(0);
  }

  function draw(kind, count, tapped, free = false) {
    if (busy() || performance.now() - overAt < GUARD_MS || inHurry()) return;
    const rule = KINDS[kind], res = free ? rule.actFree() : rule.act(count);      // stored, and this sheet redrawn, when it returns
    if (res?.ok) { play(kind, free ? MANY : count, res.gifts); return; }
    sfx('error');
    shake(tapped);
    if (res?.reason === 'coins') toast(t`金币不够，还差 ${big(res.missing)}`);
    else if (res?.reason === 'full') { toast(t('员工住满了，先去合成')); leave(); show('staff', { tab: 'merge' }); }
  }

  /* --------------------------------------------------------------- the rows */
  const rowsBox = h('ul', { class: 'tkd3-rows' });
  function drawButton(kind, count, variant, { free = false, again = false } = {}) {
    const rule = KINDS[kind], price = free ? 0 : rule.cost(count), short = price > getSave().coins;
    const el = h('button', { class: `tk-btn tk-btn--${free ? 'red' : variant} tkd3-go tk-on` + (short ? ' is-short' : ''), type: 'button', 'aria-label': free ? t`${rule.name}，免费抽 ${count} 个` : t`${rule.name}，抽 ${count} 个，${price} 金币`, onclick: () => draw(kind, count, el, free) },
      !again && h('i', { class: 'tkd3-go__pic', 'aria-hidden': 'true' }, Array.from({ length: count > 1 ? 3 : 1 }, () => rule.icon())),
      h('b', null, again ? t`再抽 ${count}` : t`抽 ${count}`), h('span', null, free ? t('免费') : [coinIcon(), big(price)]));
    return el;
  }
  function kindRow(kind) {
    const rule = KINDS[kind], closed = rule.closed(), free = !closed && rule.free?.();
    return h('li', { class: `tkd3-kind is-${kind}` + (closed ? ' is-closed' : ''), 'data-kind': kind },
      h('div', { class: 'tkd3-kind__pic' }, h('span', { class: 'tkx-rays' }), rule.picture()),
      h('h3', null, rule.name),
      h('button', { class: 'tkd3-info tk-on', type: 'button', 'aria-label': t`${rule.name}：概率和说明`, onclick: () => openInfo(kind) }, '!'),
      closed ? h('p', { class: 'tkd3-kind__when' }, glyph('lock'), closed)
        : h('div', { class: 'tkd3-kind__go' }, drawButton(kind, 1, 'paper'), free ? drawButton(kind, free, 'red', { free: true }) : drawButton(kind, MANY, 'yellow')));
  }
  function drawRows() {
    top.replaceChildren(sheetBar(t('抽卡'), closeSheet, h('div', { class: 'tkd3-right' }, skipBox(), coins(getSave().coins))));
    rowsBox.replaceChildren(...DRAWS.map(kindRow));
  }

  const top = h('div'), el = h('section', { class: 'tk-sheet tkd3', hidden: true }, top, rowsBox, showing);
  // a tap anywhere hurries the show on; once it is over, it leads back
  showing.addEventListener('click', (event) => {
    if (busy()) { event.stopPropagation(); skip(); hurried = performance.now(); }
    else if (!event.target.closest('button') && performance.now() - overAt > GUARD_MS && !inHurry()) { leave(); hurried = performance.now(); }
  }, { capture: true });

  function render({ kind } = {}) {
    if (el.hidden) {
      clear();
      showing.hidden = true;
      const save = getSave();
      backdrop.style.backgroundImage = `url(assets/front/${data.STAGE_ORDER.filter((id) => stageOpen(save, id, data)).at(-1)}.webp)`;
    }
    drawRows();
    if (kind) rowsBox.querySelector(`[data-kind="${kind}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }
  return { draw: { el, render, closed: clear } };
}
