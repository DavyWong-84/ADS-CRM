// 活动 (game/fests.js): the three events that take turns, and the shop for 福袋积分, on one page. On top which of the
// four; below it the event itself: what brings points, how far one has come, its five rounds with their big prizes, and
// the five stages of the round that is looked at. One button takes all that waits.
import { h, glyph } from './dom.js';
import { page, top, win, btn, main, pic, face, progress } from './neat.js';
import { clay, everySecond, personPicture, me, big } from './lifeparts.js';
import { stockIcon, staffIcon } from './lifeicons.js';
import { buildingPicture } from './townplan.js';
import { giftTile, gotWindow, cheerFor } from './got.js';
import { t } from '../lang/lang.js';

const SHOP = 'score', HIDDEN_SHOWN = 5;          // whose shadow stands for them: the one with the chilies
const DAY = 86400;
// what stands beside the 头家 on the banner of each event
const BESIDE = { hire: () => clay('hiretop'), skill: () => clay('shardticket'), build: () => h('img', { src: buildingPicture('hawker', 'rich'), alt: '', draggable: 'false' }), [SHOP]: () => clay('score') };
const TAB_ICON = { hire: 'hire', skill: 'shardticket', build: 'm_brick', [SHOP]: 'score' };

/** 5 天 3 小时, 3 小时 20 分 */
export const daysText = (seconds) => (seconds >= DAY ? t`${Math.floor(seconds / DAY)} 天 ${Math.floor((seconds % DAY) / 3600)} 小时` : t`${Math.floor(seconds / 3600)} 小时 ${Math.floor((seconds % 3600) / 60)} 分`);

/** The window for one of the staff of his choice: any of the twelve, of that grade. */
export function pickStaff({ plus, getSave, letter, wanted, want, close, choose }) {
  const { STAFF_NAMES, legendOf, staffName } = plus.staff, grade = plus.fests.PICKS[letter];
  return win(t`选一位 ${letter} 级员工`, close, h('div', { class: 'nf-people' }, STAFF_NAMES.map((_, i) => {
    const one = { grade, face: i }, have = getSave().staff.list.filter((mine) => mine.grade === grade && mine.face === i).length;
    return h('button', { class: 'tk-on' + (wanted === i ? ' is-on' : ''), type: 'button', 'aria-pressed': String(wanted === i), onclick: () => want(i) }, face(one, { size: 52, count: have > 1 ? have : 0 }), h('b', null, staffName(one)), h('small', null, have ? t('已有') : legendOf(one)?.title ?? ''));
  })), { wide: 356, cls: 'nf-pick', foot: btn(t('就选这位'), { kind: 'red', cls: 'is-big', off: wanted === null, go: choose }) });
}

/** @param {object} ctx  see createMenus (menus.js) */
export function createFest({ data, icons, plus, on, getSave, closeSheet, toast, sfx }) {
  const { FESTS, FEST, STAGES, PER_ROUND, ROUNDS, PICKS, LUCK, BAGS, festState, stageGives, roundGives, giftsIn, savedFor, scoreShop, shift } = plus.fests, { STAFF_NAMES, GRADES, legendOf, staffName } = plus.staff;
  const { el, put } = page('nf-fest');
  let tab = null, round = null, got = null, picking = null, wanted = null;          // tab: the place of an event, or SHOP; null: the one that runs; picking: A | S, the staff that is being chosen

  const tagged = (icon, grade) => h('span', { class: 'nt-tagged is-' + GRADES[grade].letter }, icon, h('em', null, GRADES[grade].letter));
  // 隐藏员工 of the shop: which of the six is not known before
  const tileOf = (gift) => (gift.kind === 'secret' ? [face({ grade: PICKS.S, face: 12 + HIDDEN_SHOWN }, { size: 52, cls: 'is-secret' }), '', t('隐藏员工 随机')] : gift.kind === 'pick' ? [tagged(staffIcon({ grade: gift.grade, face: 4 }), gift.grade), '', t`自选 ${GRADES[gift.grade].letter} 级员工`] : gift.kind === 'lot' ? [tagged(clay('hat'), gift.grade), '', t`随机 ${GRADES[gift.grade].letter} 级员工`] : giftTile(data, icons, gift));
  const things = (gifts) => gifts.map((gift) => { const [icon, much, name] = tileOf(gift); return h('span', { class: 'nf-thing', role: 'img', 'aria-label': `${name} ${much}` }, h('i', null, icon), much !== '' && h('b', null, much.replace(/^[×+]/, ''))); });
  const inside = (reward) => giftsIn(getSave(), data, reward);
  // ... and behind the 福袋 the 积分 that are sure to be in them
  const whole = (at, r) => {
    const gifts = inside(roundGives(at, r)), row = things(gifts), much = BAGS[r] * LUCK.score;
    row.splice(gifts.findIndex(({ id }) => id === 'bagTicket') + 1, 0, h('span', { class: 'nf-thing nf-from', role: 'img', 'aria-label': t`开完得 ${much} 福袋积分` }, h('i', null, clay('score')), h('b', null, `+${much}`)));
    return row;
  };
  const COUNTED = { hire: [() => stockIcon('hire'), t('普通招聘')], hireTop: [() => stockIcon('hireTop'), t('高级招聘')], draw: [() => stockIcon('shardTicket'), t('抽技能碎片')], brick: [() => stockIcon('brick'), t('砖')], wood: [() => stockIcon('wood'), t('木料')], tile: [() => stockIcon('tile'), t('瓦片')], neon: [() => stockIcon('neon'), t('霓虹灯')], level: [() => clay('e_roof'), t('店铺升 1 级')] };

  const about = () => h('ul', null, [
    [t('轮流开'), t`三个活动一个接一个，每个 ${FEST.days} 天，积分从 0 算起。`],
    [t('怎么拿分'), t('招聘、抽技能碎片、装修和升级店铺，在对的活动里做就有分。没轮到的先囤着。')],
    [t('奖励'), t`每个阶段领一份；${PER_ROUND} 个阶段是一回合，满一回合再领大奖。没领的会寄到邮箱。`],
    [t('福袋积分'), t`每开一个福袋得 ${LUCK.score} 分，不会过期。`],
  ].map(([name, text]) => h('li', null, h('b', null, name), h('span', null, text))));

  /* ------------------------------------------------------------- what is taken */
  function take() {
    const res = on.festTake();
    if (!res.ok) { sfx('error'); if (res.reason === 'full') toast(t('员工住满了，先去合成')); return; }
    sfx('star');
    got = res.gifts.length ? res.gifts : null; picking = toPick(); round = null;
    draw();
    cheerFor(el);
  }
  const toPick = () => Object.keys(PICKS).find((letter) => getSave().fest.picks[letter] > 0) ?? null;
  function choose() {
    const res = on.festPick(picking, wanted);
    if (!res.ok) { sfx('error'); toast(res.reason === 'full' ? t('员工住满了，先去合成') : t('先选一位')); return; }
    sfx('win');
    got = [{ kind: 'staff', grade: PICKS[picking], face: wanted, count: 1 }]; wanted = null; picking = toPick();
    draw();
    cheerFor(el);
  }
  function buy(id, tapped) {
    const res = on.festBuy(id);
    if (res.ok) { sfx('buy'); if (res.gifts.length) got = res.gifts; else picking = toPick(); draw(); cheerFor(el); return; }
    sfx('error');
    toast(res.reason === 'limit' ? t('这一轮换完了') : res.reason === 'full' ? t('员工住满了，先去合成') : t`还差 ${res.missing} 分`);
  }
  const pickWindow = () => pickStaff({ plus, getSave, letter: picking, wanted, want: (i) => { wanted = i; sfx('tap'); draw(); }, close: () => { picking = null; wanted = null; draw(); }, choose });

  /* ------------------------------------------------------------------ the page */
  const tabs = (state, now) => h('nav', { class: 'nf-tabs' }, [...FESTS.map(({ id, name }, i) => {
    const away = (i - state.at + FESTS.length) % FESTS.length, runs = !away && state.begun, from = shift(getSave().fest.from, (state.n + away) * FEST.days).split('-').map(Number);
    return [i, id, name, runs ? t('进行中') : t`${from[1]} 月 ${from[2]} 日`, runs, runs && state.waiting > 0];
  }), [SHOP, SHOP, t('积分商店'), big(getSave().fest.score), false, false]].map(([key, id, name, under, runs, dot]) =>
    h('button', { class: 'tk-on' + (key === now ? ' is-on' : '') + (runs ? ' is-running' : ''), type: 'button', 'aria-pressed': String(key === now), onclick: () => { if (key === now) return; tab = key; round = null; sfx('tap'); draw(); } }, pic(TAB_ICON[id], null), h('b', null, name), h('small', null, under), dot && h('i', { class: 'nt-dot', role: 'img', 'aria-label': t('有礼物可以拿') }))));

  const banner = (id, title, under, facts) => h('div', { class: 'nf-banner is-' + id }, h('i', { class: 'nf-rays' }), h('i', { class: 'nf-beside' }, BESIDE[id]()), h('img', { class: 'nf-host', src: personPicture(me.who, FEST.look), alt: '', draggable: 'false' }),
    h('div', { class: 'nf-say' }, h('h2', null, title), under, facts));

  /** An event: the one that runs, or one that is still to come (then it can only be looked at). */
  function festPage(state, at) {
    const save = getSave(), { id, name, counts } = FESTS[at], runs = at === state.at && state.begun, { points, reached, stages, rounds } = runs ? state : { points: 0, reached: 0, stages: 0, rounds: 0 };
    const all = STAGES.flat(), here = Math.min(ROUNDS - 1, Math.floor((runs && state.waiting > 0 ? stages : reached) / PER_ROUND)), shown = round ?? here, next = all[reached] ?? null, last = reached ? all[reached - 1] : 0, saved = savedFor(save, at);
    const away = (at - state.at + FESTS.length) % FESTS.length, left = runs ? state.left : state.left + (state.begun ? away - 1 : away) * FEST.days * DAY, clock = h('b', null), since = performance.now();
    const tick = () => { clock.textContent = daysText(Math.max(0, left - (performance.now() - since) / 1000)); };
    tick(); everySecond(clock, tick);
    return [
      banner(id, name, h('p', { class: 'nf-left' }, glyph('clock'), runs ? t('还剩') : t('还有'), ' ', clock, !runs && ' ' + t('开始')),
        h('ul', { class: 'nf-counts' }, Object.entries(counts).map(([what, worth]) => h('li', { 'aria-label': t`${COUNTED[what][1]} +${worth} 分` }, h('i', null, COUNTED[what][0]()), `+${worth}`)))),
      h('div', { class: 'nf-far' }, h('div', null, h('b', null, big(points)), h('span', null, t('分')), h('i', { class: 'nt-gap' }), saved > 0 && h('span', { class: 'nf-saved' }, t`手上的够 ${big(saved)} 分`), runs && h('span', null, next ? t`再 ${next - points} 分` : t('全部拿到了'))), progress(next ? points - last : 1, next ? next - last : 1)),
      h('div', { class: 'nf-rounds' }, STAGES.map((_, r) => {
        const done = r < rounds, prize = tileOf(inside(FESTS[at].prizes[r])[0]), many = Number(prize[1].slice(1)) > 1 && prize[1];
        return h('button', { class: 'tk-on' + (r === shown ? ' is-on' : '') + (done ? ' is-done' : ''), type: 'button', 'aria-pressed': String(r === shown), 'aria-label': t`第 ${r + 1} 回合` + `：${prize[2]}`, onclick: () => { round = r; sfx('tap'); draw(); } }, h('i', null, prize[0], many && !done && h('em', null, many), done && h('u', null, glyph('check'))), h('small', null, t`回合 ${r + 1}`));
      })),
      h('ul', { class: 'nt-card nf-stages' }, STAGES[shown].map((need, k) => {
        const i = shown * PER_ROUND + k, taken = i < stages, ready = !taken && i < reached;
        return h('li', { class: taken ? 'is-taken' : ready ? 'is-ready' : '' }, h('b', { class: 'nf-need' }, need), things(inside(stageGives(at, i))), taken ? h('u', null, glyph('check')) : h('u', { class: 'nf-wait' }));
      }), h('li', { class: 'nf-whole' + (shown < rounds ? ' is-taken' : reached >= (shown + 1) * PER_ROUND ? ' is-ready' : '') }, h('b', { class: 'nf-need' }, t('大奖')), whole(at, shown), shown < rounds ? h('u', null, glyph('check')) : h('u', { class: 'nf-wait' }))),
      (state.waiting > 0 && runs) || state.owed > 0 ? h('div', { class: 'nt-foot' }, (state.waiting > 0 && runs) || !toPick() ? main(t('全部领取'), take, { dot: true }) : main(t`选一位 ${toPick()} 级员工`, () => { picking = toPick(); draw(); }, { dot: true })) : null,
    ];
  }

  function shopPage() {
    const save = getSave();
    return [
      banner(SHOP, t('积分商店'), h('p', { class: 'nf-left is-big' }, clay('score'), h('b', null, big(save.fest.score))), h('p', { class: 'nf-how' }, clay('fubag'), t`开 1 个福袋 +${LUCK.score}`)),
      h('ul', { class: 'nf-goods' }, scoreShop(save, on.now()).map(({ id, price, left, ready }) => {
        const [icon, , name] = tileOf(id === 'look' ? { kind: 'look', look: FEST.look } : id === 'pickS' ? { kind: 'pick', grade: PICKS.S } : id === 'ticket' ? { kind: 'ticket', count: 1 } : id === 'hidden' ? { kind: 'secret' } : { kind: 'stock', id, count: 1 });
        return h('li', { class: 'nt-card' + (left === 0 ? ' is-out' : '') }, h('i', null, icon), h('b', null, name), h('small', null, left === null ? '' : t`还能换 ${left} 次`),
          h('button', { class: 'nt-btn tk-on ' + (ready ? 'is-gold' : 'is-off'), type: 'button', 'aria-label': t`用 ${price} 积分换${name}`, onclick: () => buy(id) }, pic('score', null), String(price)));
      })),
    ];
  }

  function draw() {
    const state = festState(getSave(), on.now());
    if (!state) { closeSheet(); return; }
    const at = tab ?? state.at;
    put([top(t('活动'), { back: closeSheet, about }), tabs(state, at), ...(at === SHOP ? shopPage() : festPage(state, at))].filter(Boolean), null,
      got ? gotWindow({ data, icons, gifts: got, close: () => { got = null; draw(); } }) : picking ? pickWindow() : null);
    icons.release?.();
  }
  return { fest: { el, render(params = null) { if (el.hidden) { got = null; picking = null; round = null; wanted = null; tab = params?.tab ?? null; } draw(); }, closed() { got = null; tab = null; round = null; } } };
}
