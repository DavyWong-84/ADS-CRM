// 抽卡: the one page where something is drawn for coins. One row under the other, each for its own thing: 福袋
// (game/powers.js BAG), 技能碎片 (SHARD_DRAW), 员工 for coins and for 钻石 (staff.js HIRE). A new kind of draw is one more entry in DRAWS and KINDS: it
// becomes one more row. What is drawn bursts out over the whole screen; 「再抽」 goes on at once, a tap anywhere else
// leads back. A row says how much is missing till something is certain; the chances are behind the one 「！」 of the page.
// The show is built once and stays (nt-stay): a draw changes the save, and the shell redraws the page while the show
// has only just begun; render() touches the rows only.
import { h, glyph, prefersLessMotion, shake } from './dom.js';
import { page, top, coinPill, gemPill, goBack, btn, pic, letter, sparks } from './neat.js';
import { ingredientIcon, ingredientName } from './dishes.js';
import { shardIcon, bagPicture, skillIcon } from './skillicons.js';
import { pieceIcon, staffIcon, stockIcon } from './lifeicons.js';
import { big, clay } from './lifeparts.js';
import { lookPicture } from './heropanel.js';
import { giftTile, giftIcon } from './got.js';
import { stageOfLevel } from './venues.js';
import { FESTS_SHOWN, LOOK_SHOWN } from '../upcoming.js';
import { levelNumber } from '../game/growth.js';
import { t } from '../lang/lang.js';

export const DRAWS = ['bag', 'skill', 'staff', 'fine'];
// the show, in ms after the tap
const BURST_AT = 760, DEAL_AT = 900, TURN_AFTER = 420, TURN_EVERY = 130, PRIZE_WAIT = 420;
const GUARD_MS = 350;            // the tap that skips the show must not close it as well
const HURRY_MS = 700;            // taps that follow a skip or a close this quickly are the same impatience: they pay for nothing
const ROWS_OF_TEN = [3, 4, 3];

export function createDraw({ data, icons, on, plus, getSave, show, closeSheet, toast, sfx, dock, turnTo }) {
  const { collection, daily, staff } = plus, { BAG, SHARD_DRAW, SKILLS, SKILL_ORDER, LOOKS, LOOK_SLOTS } = plus.powers;
  const { GRADES, HIRE, MANY } = staff;
  const { el, put } = page('nd-draw');
  const lookPart = (id) => h('img', { src: lookPicture(id), alt: '', draggable: 'false' });
  const bagFrom = () => { const at = stageOfLevel(data, BAG.from); return t`第 ${levelNumber(data, at.stageId, at.index)} 关开`; };
  const hireFrom = () => { if (staff.hireOpen(getSave())) return null; const at = stageOfLevel(data, staff.HIRE_FROM); return t`打赢第 ${levelNumber(data, at.stageId, at.index)} 关就开`; };
  // what a row says: how much is missing till the next thing, a picture and a few words
  const till = (icon, missing) => (missing ? [icon, t`还差 ${missing}`] : [icon, h('b', { class: 'nt-up' }, t('可以升级'))]);
  const someone = (grade, face) => h('i', { class: `nd-one nt-g${grade}` }, staffIcon({ grade, face }), h('em', null, GRADES[grade].letter));

  // what stands on the poster of a draw: [node, x from the middle in parts of a hundred, width, how high, in front]; light: in a ball of light
  const put_ = (node, x, w, b = 0, z = 1, cls = '') => h('i', { class: cls, style: { '--x': String(x), '--w': w + 'px', '--b': b + 'px', '--z': String(z) } }, node);
  const light = (node, x, w, b) => put_(node, x, w, b, 1, 'is-light');
  const stands = (list) => list.map(([grade, face, x, w, z]) => h('i', { class: `is-one nt-g${grade}`, style: { '--x': String(x), '--w': w + 'px', '--z': String(z) } }, staffIcon({ grade, face }), h('em', null, GRADES[grade].letter)));

  const person = (one) => ({ icon: staffIcon(one), name: staff.legendOf(one)?.title ?? staff.staffName(one), prize: one.grade >= 3 ? 2 : one.grade === 2 ? 1 : 0, grade: one.grade });
  const hiring = (how, faces) => ({
    pay: how, ticket: HIRE[how].ticket, opens: () => stockIcon(HIRE[how].ticket), most: HIRE[how].odds.findLastIndex((odds) => odds > 0), icon: () => clay('hat'), inside: () => faces.map(([grade, face]) => someone(grade, face)), closed: hireFrom,
    cost: (count) => staff.hireCost(collection.drawPrice(getSave(), data), count, how),
    act: (count) => { const res = on.hireStaff(count, how); return res.ok ? { ...res, gifts: res.list } : res; },
    tile: (one) => (one.kind ? KINDS.bag.tile(one) : person(one)),
  });

  /* --------------------------------------------------------------- the kinds */
  // pay: 'gems', or else coins; most: the highest grade that comes; inside(): what can come out, some pictures; act(count): { ok, reason?, missing?, gifts }; tile(gift): { icon, name, prize (0, 1, 2), grade? }
  const KINDS = {
    bag: {
      name: t('福袋'), picture: bagPicture, icon: bagPicture,
      poster: () => [light(giftIcon('jokerA'), -42, 46, 14), light(clay('score'), -23, 38, 46), put_(clay('fubag'), 2, 84, 5, 3), light(giftIcon('jokerS'), 31, 50, 32), light(lookPart(plus.fests.FEST.look), 44, 40, 2), light(clay('coin'), 24, 32, 5)],
      inside: () => (FESTS_SHOWN ? [clay('score'), giftIcon('jokerS'), lookPart(plus.fests.FEST.look), giftIcon('jokerA'), pieceIcon('wok'), clay('coin')] : [clay('coin'), pieceIcon('wok'), pieceIcon('outfit'), lookPart('enamel'), lookPart('apron')]),
      closed: () => (collection.bagOpen(getSave(), data) ? null : bagFrom()),
      pay: 'ticket', ticket: BAG.ticket, cost: (count) => count,
      sure: () => { const near = collection.gearNear(getSave(), (slot) => plus.hero.gearState(getSave(), slot).next?.ready); return [near && till(pieceIcon(near.slot), near.missing)].filter(Boolean); },
      act: (count) => on.openBags(count),
      tile(gift) {
        switch (gift.kind) {
          case 'coins': return { icon: clay('coin'), name: `+${big(gift.amount)}`, prize: gift.size === BAG.coinSizes.length - 1 ? 2 : 0 };
          case 'card': return { icon: ingredientIcon(data, icons, gift.ingredient), name: `${ingredientName(data, gift.ingredient)} ×${gift.count}`, prize: 0 };
          case 'look': return { icon: lookPart(gift.look), name: LOOKS[gift.look].name, prize: 2 };
          case 'pieces': return gift.whole ? { icon: lookPart(gift.whole), name: `${LOOK_SLOTS[gift.slot].piece} ×${gift.count}`, prize: 2 } : { icon: pieceIcon(gift.slot), name: `${LOOK_SLOTS[gift.slot].piece} ×${gift.count}`, prize: 0 };
          case 'stock': { const [icon, , name] = giftTile(data, icons, gift); return { icon, name, prize: gift.id === 'neon' ? 1 : 2 }; }         // one of the rare ones (fests.js LUCK)
          default: return { icon: shardIcon(gift.skill), name: `${SKILLS[gift.skill].short} ×${gift.count}`, prize: 0 };
        }
      },
    },
    skill: {
      name: t('技能碎片'), picture: () => (LOOK_SHOWN ? clay('shard') : skillIcon('boost')), icon: () => shardIcon('freeze'),
      poster: () => [light(shardIcon('boost'), -43, 42, 8), light(shardIcon('freeze'), -27, 46, 40), put_(clay('shard'), 2, 84, 5, 3), light(shardIcon('tea'), 29, 44, 42), light(shardIcon('double'), 45, 40, 6), light(shardIcon('helper'), 25, 34, 4)],
      inside: () => SKILL_ORDER.map((id) => shardIcon(id)),
      closed: () => (collection.bagOpen(getSave(), data) ? null : bagFrom()),
      pay: 'gems', ticket: SHARD_DRAW.ticket, cost: collection.shardCost,
      sure: () => collection.skillsGrowing(getSave(), data).slice(0, 2).map(({ id, missing }) => till(shardIcon(id), missing)),
      act: (count) => on.drawShards(count),
      // a whole card shows the skill itself in the colour of the card, and what it turned into
      tile: (gift) => (gift.kind === 'coins' ? { icon: clay('coin'), name: `+${big(gift.amount)}`, prize: gift.size } : { icon: gift.grade === undefined ? shardIcon(gift.skill) : LOOK_SHOWN ? shardIcon(gift.skill) : h('i', { class: `nd-skill nt-g${gift.grade}` }, skillIcon(gift.skill)), name: `${SKILLS[gift.skill].short} ×${gift.count}`, prize: gift.size ?? 0, tint: gift.grade }),
    },
    staff: { sure: () => { const near = staff.mergeState(getSave()).slice(0, 2).map(({ grade, have, need }) => ({ grade, missing: Math.max(0, need - have) })).sort((a, b) => a.missing - b.missing)[0]; return near.missing ? [[letter(near.grade), t`还差 ${near.missing}`, glyph('next'), letter(near.grade + 1)]] : [[letter(near.grade), glyph('next'), letter(near.grade + 1), h('b', { class: 'nt-up' }, t('可以合成'))]]; }, name: t('普通招聘'), poster: () => stands([[0, 8, -38, 76, 1], [1, 5, -13, 82, 2], [2, 7, 13, 88, 3], [1, 1, 38, 76, 4]]), picture: () => staffIcon({ grade: 2, face: 7 }), ...hiring('coins', [[2, 0], [1, 7], [1, 5], [0, 8], [0, 9]]) },
    fine: { sure: () => { const left = staff.sureIn(getSave()); return [[t`再 ${left.star} 抽`, letter(4)], [t`再 ${left.look} 抽`, lookPart('apron')]]; }, name: t('高级招聘'), poster: () => stands([[3, 1, -34, 82, 1], [4, 4, 0, 94, 3], [4, 9, 34, 88, 2]]), picture: () => staffIcon({ grade: 4, face: 4 }), ...hiring('gems', [[4, 6], [3, 1], [3, 11], [2, 5], [1, 2]]) },
  };

  /* ----------------------------------------------------------- behind the ! */
  // of every draw one line: what is in it, and how often in a hundred
  function bagChances() {
    const { odds } = BAG;
    if (!FESTS_SHOWN) return [[clay('coin'), odds.coins], [pieceIcon('wok'), odds.pieces], [lookPart('enamel'), odds.look]];
    // the rare ones first; what is in a bag else shares the rest
    const { LUCK, FEST } = plus.fests, rare = LUCK.odds.flatMap(({ weight, of }) => of.map((one) => [one.look ? lookPart(FEST.look) : giftIcon(one.stock), weight / of.length])), rest = 1 - LUCK.odds.reduce((sum, { weight }) => sum + weight, 0) / 100;
    return [...rare, [clay('coin'), odds.coins * rest], [pieceIcon('wok'), odds.pieces * rest], [lookPart('enamel'), odds.look * rest]].map(([icon, share]) => [icon, Math.round(share * 10) / 10]);
  }
  function chances() {
    const people = (how) => HIRE[how].odds.map((share, grade) => share > 0 && [letter(grade), share]).filter(Boolean).reverse();
    const lines = { skill: SHARD_DRAW.sizes.map(({ count, grade, weight }) => [h('span', { class: 'nd-times' }, grade === undefined ? shardIcon('freeze') : h('i', { class: `nd-skill nt-g${grade}` }, skillIcon('freeze')), h('em', null, `×${count}`)), weight]), bag: bagChances(), staff: people('coins'), fine: people('gems') };
    return h('ul', { class: 'nd-chance' }, DRAWS.map((kind) => h('li', null, h('b', null, KINDS[kind].name), h('div', null, lines[kind].map(([icon, share]) => h('span', null, h('i', null, icon), `${share}%`))))));
  }

  /* --------------------------------------------------------------- the show */
  const idle = h('div', { class: 'nd-idle', 'aria-hidden': 'true' }), field = h('div', { class: 'nd-field', 'aria-live': 'polite' }), after = h('div', { class: 'nd-after' }), purse = h('div', { class: 'nd-purse' }), tick = h('div', { class: 'nd-tick' }), sign = LOOK_SHOWN && h('h2', { class: 'nd-sign' }), brought = LOOK_SHOWN && h('div', { class: 'nd-brought' });
  const showing = h('div', { class: 'nd-show nt-stay', hidden: true }, h('i', { class: 'nd-rays' }), idle, h('i', { class: 'nd-ring' }), h('i', { class: 'nd-ring is-late' }), h('i', { class: 'nd-flash' }), field, sign, brought, purse, after, tick);
  el.append(showing);
  // 「跳过动画」: ticked, the result lies there at once; the game remembers it.
  const skipping = () => getSave().settings.skipDraw === true;
  const skipBox = () => h('button', { class: 'nd-skip tk-on', type: 'button', role: 'checkbox', 'aria-checked': String(skipping()), onclick: () => { on.setting('skipDraw', !skipping()); sfx('tap'); tick.replaceChildren(skipBox()); if (busy()) skip(); } }, h('i', null, glyph('check')), t('跳过动画'));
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
  function clear() { clearTimeout(timer); steps = []; showing.className = 'nd-show nt-stay'; field.replaceChildren(); after.replaceChildren(); brought?.replaceChildren?.(); showing.querySelector('.nt-back')?.remove(); }
  // a second tap on the way out would hit what lies under the arrow
  function leave() { clear(); showing.hidden = true; el.style.pointerEvents = 'none'; setTimeout(() => { el.style.pointerEvents = ''; }, GUARD_MS); render(); }
  // 招聘券 pay for a draw as soon as there are enough of them for all of it
  const onlyTickets = (kind) => KINDS[kind].pay === 'ticket', short = (kind, count, price) => (onlyTickets(kind) ? staff.stockOf(getSave(), KINDS[kind].ticket) < count : price > has(kind));
  const byTicket = (kind, count) => !!KINDS[kind].ticket && (onlyTickets(kind) || staff.stockOf(getSave(), KINDS[kind].ticket) >= count);
  const inGems = (kind) => KINDS[kind].pay === 'gems', has = (kind) => getSave()[inGems(kind) ? 'gems' : 'coins'], coin = (kind) => pic(inGems(kind) ? 'gem' : 'coin', null);
  const purseOf = (kind) => (onlyTickets(kind) ? null : inGems(kind) ? gemPill(getSave(), show) : coinPill(getSave()));
  /** What the draw brought for the event that runs: tickets where it counts tickets. */
  const festGot = (points) => { const { at } = plus.fests.festAt(getSave(), on.now()), { name, ticket } = plus.fests.FESTS[at]; return LOOK_SHOWN && ticket ? t`${name} +${plus.fests.asTickets(at, points)} 张` : t`${name} +${points} 分`; };
  /** Under what came out: once more the same, or back to the rows. */
  function drawAfter() {
    const { kind, count } = last, rule = KINDS[kind], ticket = byTicket(kind, count), price = ticket ? 0 : rule.cost(count);
    const points = [last.fest > 0 && h('span', { class: 'nd-points' }, clay('fest'), festGot(last.fest)), last.score > 0 && h('span', { class: 'nd-points' }, clay('score'), t`积分 +${last.score}`)].filter(Boolean);
    if (LOOK_SHOWN) brought.replaceChildren(...points);
    purse.replaceChildren(...[...(LOOK_SHOWN ? [] : points), purseOf(kind)].filter(Boolean));
    const again = h('button', { class: 'nt-btn is-big is-gold tk-on' + (short(kind, count, price) ? ' is-off' : ''), type: 'button', onclick: () => {
      if (!asks) { draw(kind, count, again); return; }
      if (performance.now() - overAt < GUARD_MS) return;
      asks = false; overAt = hurried = performance.now(); sfx('tap'); again.classList.add('is-asked');       // a row of quick taps pays nothing
      after.prepend(h('p', { class: 'nd-ask' }, inGems(kind) ? t('券用完了，再点一下就用钻石') : t('券用完了，再点一下就用金币')));
    } }, LOOK_SHOWN ? [h('b', null, t`再抽 ${count} 次`), h('span', null, ticket ? stockIcon(rule.ticket) : coin(kind), ticket ? h('em', null, big(staff.stockOf(getSave(), rule.ticket))) : big(price), ticket && '/' + count)] : [t`再抽 ${count}`, ticket ? stockIcon(rule.ticket) : coin(kind), big(ticket ? count : price)]);
    let asks = last.ticket && !ticket;            // paid with tickets until now, and the same key would take 钻石 or coins
    after.replaceChildren(again); showing.querySelector('.nt-back')?.remove(); showing.append(goBack(leave));
  }
  function play(kind, count, gifts, more = {}) {
    clear();
    last = { kind, count, ...more };        // more: the points it brought for the event, and 福袋积分
    idle.replaceChildren(LOOK_SHOWN && KINDS[kind].opens ? KINDS[kind].opens() : KINDS[kind].picture());
    showing.dataset.kind = kind;
    purse.replaceChildren(...[purseOf(kind)].filter(Boolean)); if (sign) sign.textContent = KINDS[kind].name;
    showing.hidden = false; tick.replaceChildren(skipBox());
    const tiles = gifts.map((gift) => KINDS[kind].tile(gift)), best = Math.max(...tiles.map(({ prize }) => prize));
    // where a card flies to from the middle of the show, in cards: ten lie in three rows
    const place = (i) => { if (tiles.length !== 10) return [0, 0]; let row = 0, at = i; while (at >= ROWS_OF_TEN[row]) at -= ROWS_OF_TEN[row++]; return [(ROWS_OF_TEN[row] - 1) / 2 - at, 1 - row]; };
    const cards = tiles.map(({ icon, name, prize, grade, tint }, i) => h('div', { class: `nd-card is-p${prize}` + (grade !== undefined ? ` is-person nt-g${grade}` : tint !== undefined && LOOK_SHOWN ? ` is-tinted nt-g${tint}` : ''), style: { '--i': String(i), '--dx': String(place(i)[0]), '--dy': String(place(i)[1]), '--turn': `${((i * 47) % 30) - 15}deg` } },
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
  function draw(kind, count, tapped) {
    if (busy() || performance.now() - overAt < GUARD_MS || inHurry()) return;
    const rule = KINDS[kind], ticket = byTicket(kind, count), res = rule.act(count);      // stored, and this page redrawn, when it returns
    if (res?.ok) { play(kind, count, res.gifts, { ticket, fest: res.fest, score: kind === 'bag' && FESTS_SHOWN ? plus.fests.LUCK.score * count : 0 }); return; }
    sfx('error');
    shake(tapped);
    if (res?.reason === 'coins') toast(t`金币不够，还差 ${big(res.missing)}`);
    else if (res?.reason === 'ticket') toast(t`福袋券不够，还差 ${res.missing} 张`);
    else if (res?.reason === 'gems') toast(t`还差 ${res.missing} 颗钻石`);
    else if (res?.reason === 'full') { toast(t('员工住满了，先去合成')); clear(); showing.hidden = true; turnTo('staff', { tab: 'merge' }); }
  }
  // a tap anywhere hurries the show on; once it is over, it leads back
  showing.addEventListener('click', (event) => {
    if (event.target.closest('.nd-skip')) return;
    if (busy()) { event.stopPropagation(); skip(); hurried = performance.now(); }
    else if (!event.target.closest('button') && performance.now() - overAt > GUARD_MS && !inHurry()) { leave(); hurried = performance.now(); }
  }, { capture: true });

  /* --------------------------------------------------------------- the rows */
  function drawButton(kind, count, look) {
    const rule = KINDS[kind], ticket = byTicket(kind, count), price = ticket ? 0 : rule.cost(count), button = h('button', { class: `nt-btn ${look} tk-on` + (short(kind, count, price) ? ' is-off' : ''), type: 'button', 'aria-label': ticket ? t`${rule.name}，抽 ${count} 个，用 ${count} 张券` : inGems(kind) ? t`${rule.name}，抽 ${count} 个，${price} 钻石` : t`${rule.name}，抽 ${count} 个，${price} 金币`, onclick: () => draw(kind, count, button) },
      h('b', null, LOOK_SHOWN ? t`抽 ${count} 次` : t`抽 ${count}`), ticket && LOOK_SHOWN ? h('span', { class: 'nd-ticket' }, stockIcon(rule.ticket), h('em', { class: staff.stockOf(getSave(), rule.ticket) < count ? 'is-short' : '' }, big(staff.stockOf(getSave(), rule.ticket))), '/' + count) : ticket ? h('span', { class: 'nd-ticket' }, stockIcon(rule.ticket), count) : h('span', null, coin(kind), big(price)));
    return button;
  }
  function kindRow(kind) {
    const rule = KINDS[kind], held = rule.ticket ? staff.stockOf(getSave(), rule.ticket) : 0, closed = rule.closed(), sure = closed || (LOOK_SHOWN && kind !== 'fine') ? [] : rule.sure?.() ?? [];
    const keys = h('div', { class: 'nd-row__go' }, closed ? h('p', { class: 'nd-when' }, glyph('lock'), closed) : [drawButton(kind, 1, LOOK_SHOWN ? 'is-gold' : ''), drawButton(kind, MANY, 'is-gold')]);
    if (LOOK_SHOWN) return h('li', { class: `nd-poster is-${kind}` + (closed ? ' is-closed' : ''), 'data-kind': kind }, h('div', { class: 'nd-poster__art' }, h('i', { class: 'nd-poster__rays' }), h('div', { class: 'nd-poster__show', 'aria-hidden': 'true' }, rule.poster()), h('h2', null, rule.name), sure.length > 0 && h('p', { class: 'nd-poster__till' }, sure.map((part) => h('span', null, part)))), keys);
    return h('li', { class: `nt-card nd-row is-${kind}` + (closed ? ' is-closed' : ''), 'data-kind': kind }, h('i', { class: 'nd-row__pic' }, rule.picture()),
      h('div', null, h('h2', null, rule.name, rule.most !== undefined && h('small', { class: 'nd-most' }, t('最高'), letter(rule.most)), held > 0 && h('small', { class: 'nd-have' }, stockIcon(rule.ticket), big(held))), h('div', { class: 'nd-inside' }, rule.inside().map((one) => h('i', null, one))),
        sure.length > 0 && h('p', { class: 'nd-sure' }, sure.map((part) => h('span', null, part)))),
      keys);
  }
  function render(params = null) {
    if (el.hidden) { clear(); showing.hidden = true; }
    const save = getSave();
    put([top(t('抽卡'), { back: closeSheet, about: chances, right: [gemPill(save, show), coinPill(save)] }), h('div', { class: 'nt-body' }, h('ul', { class: LOOK_SHOWN ? 'nd-posters' : 'nd-rows' }, DRAWS.map(kindRow)))], dock(null));
    if (params?.kind) el.querySelector(`[data-kind="${params.kind}"]`)?.scrollIntoView?.({ block: 'nearest' });
    icons.release?.();
  }
  return { draw: { el, render, closed() { clear(); showing.hidden = true; } } };
}
