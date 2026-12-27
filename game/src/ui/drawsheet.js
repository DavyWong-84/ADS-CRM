// 抽卡: the one page where something is drawn for coins. One row under the other, each for its own thing: 福袋
// (game/powers.js BAG), 员工 for coins and for 钻石 (staff.js HIRE), 建材 (CRATE). A new kind of draw is one more entry in DRAWS and KINDS: it
// becomes one more row. What is drawn bursts out over the whole screen; 「再抽」 goes on at once, a tap anywhere else
// leads back. Chances and explanations are behind the 「！」 of each row.
// The show is built once and stays (nt-stay): a draw changes the save, and the shell redraws the page while the show
// has only just begun; render() touches the rows only.
import { h, glyph, prefersLessMotion, shake } from './dom.js';
import { page, top, coinPill, gemPill, goBack, btn, pic, info, letter, sparks } from './neat.js';
import { ingredientIcon, ingredientName } from './dishes.js';
import { shardIcon, bagPicture, coinIcon } from './skillicons.js';
import { pieceIcon, staffIcon, stockIcon } from './lifeicons.js';
import { big, clay } from './lifeparts.js';
import { lookPicture } from './heropanel.js';
import { stageOfLevel } from './venues.js';
import { levelNumber } from '../game/growth.js';
import { t } from '../lang/lang.js';

export const DRAWS = ['bag', 'staff', 'fine', 'stock'];
// the show, in ms after the tap
const BURST_AT = 760, DEAL_AT = 900, TURN_AFTER = 420, TURN_EVERY = 130, PRIZE_WAIT = 420;
const GUARD_MS = 350;            // the tap that skips the show must not close it as well
const HURRY_MS = 700;            // taps that follow a skip or a close this quickly are the same impatience: they pay for nothing
const ROWS_OF_TEN = [3, 4, 3];

export function createDraw({ data, icons, on, plus, getSave, show, closeSheet, toast, sfx, dock, turnTo }) {
  const { collection, daily, staff } = plus, { BAG, SKILLS, LOOKS, LOOK_SLOTS, RARITY_NAMES, WHOLE_PIECES } = plus.powers;
  const { GRADES, MATERIALS, CRATE, HIRE, MANY } = staff;
  const { el, put } = page('nd-draw');
  const trades = () => Object.keys(getSave().shops).length > 0;
  const percent = (n) => `${n}%`, lookPart = (id) => h('img', { src: lookPicture(id), alt: '', draggable: 'false' });
  const bagFrom = () => { const at = stageOfLevel(data, BAG.from); return t`第 ${levelNumber(data, at.stageId, at.index)} 关开`; };
  const shopFrom = () => (trades() ? null : t`第 ${levelNumber(data, data.STAGE_ORDER[0], plus.balance.levelsIn(data.STAGE_ORDER[0]) - 1)} 关开`);
  const someone = (grade, face) => h('i', { class: `nd-one nt-g${grade}` }, staffIcon({ grade, face }), h('em', null, GRADES[grade].letter));

  const person = (one) => ({ icon: staffIcon(one), name: staff.legendOf(one)?.title ?? staff.staffName(one), prize: one.grade >= 3 ? 2 : one.grade === 2 ? 1 : 0, grade: one.grade });
  const hiring = (how, faces) => ({
    pay: how, most: HIRE[how].odds.findLastIndex((odds) => odds > 0), icon: () => clay('hat'), inside: () => faces.map(([grade, face]) => someone(grade, face)), closed: shopFrom,
    cost: (count) => staff.hireCost(collection.drawPrice(getSave(), data), count, how),
    act: (count) => { const res = on.hireStaff(count, how); return res.ok ? { ...res, gifts: res.list } : res; },
    tile: (one) => (one.kind ? KINDS.bag.tile(one) : person(one)), about: () => staffAbout(how),
  });

  /* --------------------------------------------------------------- the kinds */
  // pay: 'gems', or else coins; most: the highest grade that comes; inside(): what can come out, some pictures; act(count): { ok, reason?, missing?, gifts }; tile(gift): { icon, name, prize (0, 1, 2), grade? }
  const KINDS = {
    bag: {
      name: t('福袋'), picture: bagPicture, icon: bagPicture,
      inside: () => [clay('coin'), ingredientIcon(data, icons, 'prawn'), shardIcon('freeze'), lookPart('enamel'), lookPart('apron')],
      closed: () => (collection.bagOpen(getSave(), data) ? null : bagFrom()),
      cost: (count) => collection.bagCost(getSave(), count, data),
      free: () => collection.bagOpen(getSave(), data) && daily.openingState(getSave(), data, on.now()).ready && daily.OPENING.bags,
      act: (count) => on.openBags(count), actFree: () => on.takeOpening(),
      tile(gift) {
        switch (gift.kind) {
          case 'coins': return { icon: clay('coin'), name: `+${big(gift.amount)}`, prize: gift.size === BAG.coinSizes.length - 1 ? 2 : 0 };
          case 'card': return { icon: ingredientIcon(data, icons, gift.ingredient), name: `${ingredientName(data, gift.ingredient)} ×${gift.count}`, prize: 0 };
          case 'look': return { icon: lookPart(gift.look), name: LOOKS[gift.look].name, prize: 2 };
          case 'pieces': return gift.whole ? { icon: lookPart(gift.whole), name: `${LOOK_SLOTS[gift.slot].piece} ×${gift.count}`, prize: 2 } : { icon: pieceIcon(gift.slot), name: `${LOOK_SLOTS[gift.slot].piece} ×${gift.count}`, prize: 0 };
          case 'staff': return person(gift);
          case 'stock': return { icon: stockIcon(gift.id), name: `${MATERIALS[gift.id].name} ×${gift.count}`, prize: 0 };
          default: return { icon: shardIcon(gift.skill), name: `${SKILLS[gift.skill].short} ×${gift.count}`, prize: 0 };
        }
      },
      about: bagAbout,
    },
    staff: { name: t('普通招聘'), picture: () => staffIcon({ grade: 2, face: 7 }), ...hiring('coins', [[2, 0], [1, 7], [1, 5], [0, 8], [0, 9]]) },
    fine: { sure: () => { const left = staff.sureIn(getSave()); return [[t`${left.star} 抽内必得`, letter(4)], [t`${left.look} 抽内必得`, t('时装')]]; }, name: t('高级招聘'), picture: () => staffIcon({ grade: 4, face: 4 }), ...hiring('gems', [[4, 6], [3, 1], [3, 11], [2, 5], [1, 2]]) },
    stock: {
      name: t('建材'), picture: () => clay('e_yard'), icon: () => clay('e_yard'),
      inside: () => ['m_brick', 'm_wood', 'm_tile', 'm_neon', 'coin'].map(clay),
      closed: shopFrom, cost: (count) => staff.dealOf(CRATE.price * collection.drawPrice(getSave(), data), count),
      act: (count) => on.buyCrates(count),
      tile: (gift) => (gift.coins ? { icon: clay('coin'), name: `+${big(gift.coins)}`, prize: 0 } : { icon: stockIcon(gift.id), name: `${MATERIALS[gift.id].name} ×${gift.count}`, prize: gift.id === 'neon' ? 1 : 0 }),
      about: stockAbout,
    },
  };

  /* ----------------------------------------------------------- behind the ! */
  const odds = (rows) => h('ul', { class: 'nd-odds' }, rows.map(([icon, name, what, share]) => h('li', null, h('i', { class: 'nt-i' }, icon), h('b', null, name), h('span', null, what), h('em', null, share))));
  const range = ([lo, hi]) => (lo === hi ? String(lo) : `${lo}–${hi}`);
  const noMoney = () => h('p', { class: 'nt-s' }, t('只用游戏里的金币，不用真钱。一次抽 10 个打九折，关卡越后面价钱越高。')), noMoneyGems = () => h('p', { class: 'nt-s' }, t('只用玩游戏拿到的钻石，不用真钱。一次抽 10 个打九折。'));
  function bagAbout() {
    const size = collection.bagSize(getSave(), data), { odds: parts, coinSizes } = BAG, sum = coinSizes.reduce((n, { weight }) => n + weight, 0);
    return [odds([
      ...coinSizes.map(({ name, weight }, i) => [coinIcon(), i ? t`金币${name}` : t('金币小包'), range(size.coins[i]), percent((parts.coins * weight) / sum)]),
      [shardIcon('freeze'), t('技能碎片'), `×${range(size.shards)}`, percent(parts.shards)],
      [pieceIcon('wok'), t('镬和时装的碎片'), `×${range(BAG.pieces)}`, percent(parts.pieces)], [lookPart('enamel'), t('整件镬或时装'), RARITY_NAMES[1], percent(parts.look)],
      [staffIcon({ grade: 1, face: 7 }), t('员工'), t`最高 ${GRADES[2].letter} 级`, percent(parts.staff)], [clay('e_yard'), t('建材'), '×1–3', percent(parts.stock)],
    ]), h('p', null, t`一次抽 10 个，金币最多 ${BAG.mostCoins} 个。开了店，才会抽到员工和建材；碎片都够了，就换成员工和建材。整件已经有了，就换成 ${WHOLE_PIECES} 片碎片。`), noMoney()];
  }
  function staffAbout(how) {
    return [odds(GRADES.map(({ letter: sign, name, income, points }, grade) => [staffIcon({ grade, face: grade }), t`${sign} 级${name}`, `+${Math.round(income * 100)}%` + (points ? t`，属性 +${points}` : ''), percent(HIRE[how].odds[grade])]).filter((_, grade) => HIRE[how].odds[grade] > 0)),
      h('p', null, t('+% 是看店时那间店每小时多赚的。同级员工可以合成高一级的，升谁可以自己选。')), how === 'gems' && h('p', null, t`连抽 ${HIRE.gems.sure.star} 次，必得一位 S 级；连抽 ${HIRE.gems.sure.look} 次，送一件基础时装，可以一路升级（已经有了，就送时装碎片 100 片）。`), how === 'gems' ? noMoneyGems() : noMoney()];
  }
  function stockAbout() {
    return [odds(CRATE.odds.map(([inside, weight]) => [inside.coins ? coinIcon() : stockIcon(inside.id), inside.coins ? t('金币') : MATERIALS[inside.id].name, inside.coins ? range(inside.coins.map((share) => share * collection.drawPrice(getSave(), data))) : `×${inside.count}`, percent(weight)])),
      h('p', null, t('扩建店面要用建材。')), noMoney()];
  }

  /* --------------------------------------------------------------- the show */
  const idle = h('div', { class: 'nd-idle', 'aria-hidden': 'true' }), field = h('div', { class: 'nd-field', 'aria-live': 'polite' }), after = h('div', { class: 'nd-after' }), purse = h('div', { class: 'nd-purse' });
  const showing = h('div', { class: 'nd-show nt-stay', hidden: true }, h('i', { class: 'nd-rays' }), idle, h('i', { class: 'nd-ring' }), h('i', { class: 'nd-ring is-late' }), h('i', { class: 'nd-flash' }), field, purse, after);
  el.append(showing);
  // 「跳过动画」: ticked, the result lies there at once; the game remembers it.
  const skipping = () => getSave().settings.skipDraw === true;
  const skipBox = () => h('button', { class: 'nd-skip tk-on', type: 'button', role: 'checkbox', 'aria-checked': String(skipping()), onclick: () => { on.setting('skipDraw', !skipping()); sfx('tap'); render(); } }, h('i', null, glyph('check')), t('跳过动画'));
  let hurried = 0;               // when the last impatient tap was
  const inHurry = () => { const now = performance.now(), yes = now - hurried < HURRY_MS; if (yes) hurried = now; return yes; };
  let steps = [], timer = 0, overAt = 0, last = null;            // last: { kind, count }, for 「再抽」
  const busy = () => steps.length > 0;

  function step() {
    steps.shift()[1]();
    if (!steps.length) { overAt = performance.now(); drawAfter(); }
  }
  // each beat waits for the one before it: a busy phone makes the show longer, never skips its middle
  function wait(from) { timer = setTimeout(() => { const at = steps[0][0]; step(); if (steps.length) wait(at); }, steps[0][0] - from); }
  function skip() { clearTimeout(timer); while (steps.length) step(); }
  function clear() { clearTimeout(timer); steps = []; showing.className = 'nd-show nt-stay'; field.replaceChildren(); after.replaceChildren(); showing.querySelector('.nt-back')?.remove(); }
  function leave() { clear(); showing.hidden = true; render(); }
  const inGems = (kind) => KINDS[kind].pay === 'gems', has = (kind) => getSave()[inGems(kind) ? 'gems' : 'coins'], coin = (kind) => pic(inGems(kind) ? 'gem' : 'coin', null);
  const purseOf = (kind) => (inGems(kind) ? gemPill(getSave(), show) : coinPill(getSave()));
  /** Under what came out: once more the same, or back to the rows. */
  function drawAfter() {
    const { kind, count } = last, rule = KINDS[kind], price = rule.cost(count);
    purse.replaceChildren(purseOf(kind));
    const again = h('button', { class: 'nt-btn is-big is-gold tk-on' + (price > has(kind) ? ' is-off' : ''), type: 'button', onclick: () => draw(kind, count, again) }, t`再抽 ${count}`, coin(kind), big(price));
    after.replaceChildren(again); showing.querySelector('.nt-back')?.remove(); showing.append(goBack(leave));
  }
  function play(kind, count, gifts) {
    clear();
    last = { kind, count };
    idle.replaceChildren(KINDS[kind].picture());
    purse.replaceChildren(purseOf(kind));
    showing.hidden = false;
    const tiles = gifts.map((gift) => KINDS[kind].tile(gift)), best = Math.max(...tiles.map(({ prize }) => prize));
    // where a card flies to from the middle of the show, in cards: ten lie in three rows
    const place = (i) => { if (tiles.length !== 10) return [0, 0]; let row = 0, at = i; while (at >= ROWS_OF_TEN[row]) at -= ROWS_OF_TEN[row++]; return [(ROWS_OF_TEN[row] - 1) / 2 - at, 1 - row]; };
    const cards = tiles.map(({ icon, name, prize, grade }, i) => h('div', { class: `nd-card is-p${prize}` + (grade === undefined ? '' : ` is-person nt-g${grade}`), style: { '--i': String(i), '--dx': String(place(i)[0]), '--dy': String(place(i)[1]), '--turn': `${((i * 47) % 30) - 15}deg` } },
      h('div', { class: 'nd-card__turn' }, h('div', { class: 'nd-card__back' }, KINDS[kind].icon()),
        h('div', { class: 'nd-card__front' }, h('span', null, prize === 2 && h('i', { class: 'nd-shine' }), icon), h('b', null, name), grade !== undefined && letter(grade)))));
    field.replaceChildren(h('div', { class: 'nd-grid' + (cards.length === 1 ? ' is-one' : '') }, cards));
    if (skipping() || prefersLessMotion()) {        // everything at once and in silence, but for one sound
      showing.classList.add('is-still', 'is-burst', 'is-dealt', `is-best${best}`);
      for (const card of cards) card.classList.add('is-up');
      sfx(best ? 'star' : 'plop');
      overAt = performance.now();
      drawAfter();
      return;
    }
    showing.classList.add('is-charging', `is-best${best}`);
    sfx('clink');
    let at = DEAL_AT + TURN_AFTER;
    steps = [
      [BURST_AT, () => { showing.classList.replace('is-charging', 'is-burst'); sfx('fever'); sparks(showing, idle, best === 2 ? ['#F5B21E', '#fff', '#E85630'] : ['#F5B21E', '#fff'], best === 2 ? 3 : 2); }],
      [DEAL_AT, () => { showing.classList.add('is-dealt'); }],
      ...cards.map((card, i) => {
        const { prize } = tiles[i];
        if (i) at += TURN_EVERY;
        if (prize === 2) at += PRIZE_WAIT;
        return [at, () => {
          card.classList.add('is-up');
          sfx(prize ? 'star' : 'plop');
          if (prize) sparks(showing, card, prize === 2 ? ['#F5B21E', '#fff', '#E85630'] : ['#F5B21E', '#fff'], prize === 2 ? 1.5 : 0.9);
          if (prize === 2) field.animate([{ transform: 'none' }, { transform: 'translate(-3px, 2px)' }, { transform: 'translate(3px, -2px)' }, { transform: 'none' }], { duration: 160, iterations: 2 });
        }];
      }),
      [at + 340, () => {}],
    ];
    wait(0);
  }
  function draw(kind, count, tapped, free = false) {
    if (busy() || performance.now() - overAt < GUARD_MS || inHurry()) return;
    const rule = KINDS[kind], res = free ? rule.actFree() : rule.act(count);      // stored, and this page redrawn, when it returns
    if (res?.ok) { play(kind, free ? MANY : count, res.gifts); return; }
    sfx('error');
    shake(tapped);
    if (res?.reason === 'coins') toast(t`金币不够，还差 ${big(res.missing)}`);
    else if (res?.reason === 'gems') toast(t`还差 ${res.missing} 颗钻石`);
    else if (res?.reason === 'full') { toast(t('员工住满了，先去合成')); clear(); showing.hidden = true; turnTo('staff', { tab: 'merge' }); }
  }
  // a tap anywhere hurries the show on; once it is over, it leads back
  showing.addEventListener('click', (event) => {
    if (busy()) { event.stopPropagation(); skip(); hurried = performance.now(); }
    else if (!event.target.closest('button') && performance.now() - overAt > GUARD_MS && !inHurry()) { leave(); hurried = performance.now(); }
  }, { capture: true });

  /* --------------------------------------------------------------- the rows */
  function drawButton(kind, count, look, free = false) {
    const rule = KINDS[kind], price = free ? 0 : rule.cost(count), button = h('button', { class: `nt-btn ${look} tk-on` + (price > has(kind) ? ' is-off' : ''), type: 'button', 'aria-label': free ? t`${rule.name}，免费抽 ${count} 个` : inGems(kind) ? t`${rule.name}，抽 ${count} 个，${price} 钻石` : t`${rule.name}，抽 ${count} 个，${price} 金币`, onclick: () => draw(kind, count, button, free) },
      t`抽 ${count}`, free ? h('span', { class: 'nd-free' }, t('免费')) : [coin(kind), big(price)]);
    return button;
  }
  function kindRow(kind) {
    const rule = KINDS[kind], closed = rule.closed(), free = !closed && rule.free?.();
    return h('li', { class: `nt-card nd-row is-${kind}` + (closed ? ' is-closed' : ''), 'data-kind': kind }, h('i', { class: 'nd-row__pic' }, rule.picture()),
      h('div', null, h('h2', null, rule.name, rule.most !== undefined && h('small', { class: 'nd-most' }, t('最高'), letter(rule.most)), info(rule.name, rule.about)), h('div', { class: 'nd-inside' }, rule.inside().map((one) => h('i', null, one)))),
      h('div', { class: 'nd-row__go' }, closed ? h('p', { class: 'nd-when' }, glyph('lock'), closed) : [rule.sure && h('p', { class: 'nd-sure' }, rule.sure().map((part) => h('span', null, part))), drawButton(kind, 1, ''), free ? drawButton(kind, free, 'is-red', true) : drawButton(kind, MANY, 'is-gold')]));
  }
  function render(params = null) {
    if (el.hidden) { clear(); showing.hidden = true; }
    const save = getSave();
    put([top(t('抽卡'), { back: closeSheet, right: [gemPill(save, show), coinPill(save)] }), h('div', { class: 'nt-body' }, h('ul', { class: 'nd-rows' }, DRAWS.map(kindRow)), skipBox())], dock(null));
    if (params?.kind) el.querySelector(`[data-kind="${params.kind}"]`)?.scrollIntoView?.({ block: 'nearest' });
    icons.release?.();
  }
  return { draw: { el, render, closed() { clear(); showing.hidden = true; } } };
}
