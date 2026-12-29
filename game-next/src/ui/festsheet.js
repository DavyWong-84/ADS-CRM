// 活动 (game/fests.js): the three events that take turns, and the shop for 福袋积分, on one page. On top which of the
// four; below it the event itself: what brings points, how far one has come, its five rounds with their big prizes, and
// the five stages of the round that is looked at. One button takes all that waits.
import { h, glyph, shake, seenAs } from './dom.js';
import { page, top, win, btn, main, pic, face, progress, seg, tickMark } from './neat.js';
import { clay, everySecond, personPicture, facePicture, me, big, farText, lacks } from './lifeparts.js';
import { stockIcon, staffIcon, chestIcon } from './lifeicons.js';
import { moreIcon } from './skillicons.js';
import { bare, board, clock as moreClock, done as moreDone, feet as moreFeet, key, medal as moreMedal, ownRow, podium, row as moreRow, thing, things as moreThings } from './moreparts.js';
import { buildingPicture } from './townplan.js';
import { dishIcon, plainDish } from './dishes.js';
import { giftTile, gotWindow, cheerFor } from './got.js';
import { t, language } from '../lang/lang.js';
import { RANK_SHOWN, ORDER_SHOWN, LOOK_SHOWN, MORE_SHOWN, TWO_SHOWN } from '../upcoming.js';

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

/** The window for the dish that the 食材卡 of one's choice are for: any that he can cook. */
export const pickDish = ({ data, icons, plus, getSave, dish, want, close, choose }) => win(t('这些食材卡给哪道菜？'), close, h('div', { class: 'nf-people' }, plus.foodcourt.learnedDishes(getSave(), data).map((id) =>
  h('button', { class: 'tk-on' + (dish === id ? ' is-on' : ''), type: 'button', 'aria-pressed': String(dish === id), onclick: () => want(id) }, h('i', { class: 'nm-dish' }, dishIcon(data, icons, plainDish(id))), h('b', null, data.RECIPES[id].name)))), { wide: 356, cls: 'nf-pick', foot: btn(t`拿 ${getSave().login.cards} 张`, { kind: 'red', cls: 'is-big', off: !dish, go: choose }) });

/** @param {object} ctx  see createMenus (menus.js) */
export function createFest({ data, icons, plus, on, getSave, closeSheet, turnTo, leadBack, toast, sfx }) {
  const { FESTS, FEST, STAGES, PER_ROUND, ROUNDS, PICKS, LUCK, BAGS, festState, stageGives, roundGives, giftsIn, savedFor, scoreShop, shift, asTickets, TICKET } = plus.fests, { STAFF_NAMES, GRADES, legendOf, staffName } = plus.staff;
  const { el, put } = page('nf-fest');
  const { RANK, PRIZES, fromOf, prizeAt, prizeOf, standing } = plus.ranks;
  let part = 'stages', tab = null, round = null, prizes = false, got = null, picking = null, wanted = null, dish = null, dishes = false;          // tab: the place of an event, or SHOP; null: the one that runs; picking: A | S, the staff that is being chosen

  const tagged = (icon, grade) => h('span', { class: 'nt-tagged is-' + GRADES[grade].letter }, icon, h('em', null, GRADES[grade].letter));
  // 隐藏员工 of the shop: which of the six is not known before
  const tileOf = (gift) => (gift.kind === 'secret' ? [face({ grade: PICKS.S, face: 12 + HIDDEN_SHOWN }, { size: 52, cls: 'is-secret' }), '', t('隐藏员工 随机')] : gift.kind === 'pick' ? [tagged(staffIcon({ grade: gift.grade, face: 4 }), gift.grade), '', t`自选 ${GRADES[gift.grade].letter} 级员工`] : gift.kind === 'lot' ? [tagged(clay('hat'), gift.grade), '', t`随机 ${GRADES[gift.grade].letter} 级员工`] : giftTile(data, icons, gift));
  // how far one is: in tickets where tickets are what counts, else in points
  const inTickets = (at) => LOOK_SHOWN && !!FESTS[at].ticket, far = (at, points) => (LOOK_SHOWN ? asTickets(at, points) : points);
  const things = (gifts) => gifts.map((gift) => { const [icon, much, name] = tileOf(gift); return h('span', { class: 'nf-thing', role: 'img', 'aria-label': `${name} ${much}` }, h('i', null, icon), much !== '' && h('b', null, LOOK_SHOWN ? bare(much) : much.replace(/^[×+]/, ''))); });
  const inside = (reward) => giftsIn(getSave(), data, reward);
  // ... and behind the 福袋 the 积分 that are sure to be in them
  const whole = (at, r) => {
    const gifts = inside(roundGives(at, r)), row = things(gifts), much = BAGS[r] * LUCK.score;
    if (!LOOK_SHOWN) row.splice(gifts.findIndex(({ id }) => id === 'bagTicket') + 1, 0, h('span', { class: 'nf-thing nf-from', role: 'img', 'aria-label': t`开完得 ${much} 福袋积分` }, h('i', null, clay('score')), h('b', null, `+${much}`)));
    return row;
  };
  const COUNTED = { hire: [() => stockIcon('hire'), t('普通招聘')], hireTop: [() => stockIcon('hireTop'), t('高级招聘')], draw: [() => stockIcon('shardTicket'), t('抽技能碎片')], brick: [() => stockIcon('brick'), t('砖')], wood: [() => stockIcon('wood'), t('木料')], tile: [() => stockIcon('tile'), t('瓦片')], neon: [() => stockIcon('neon'), t('霓虹灯')], level: [() => clay('e_roof'), t('店铺升 1 级')] };

  const about = () => h('ul', null, [
    [t('轮流开'), TWO_SHOWN ? t`两个活动轮流开，每个 ${FEST.days} 天，张数从 0 算起。` : t`三个活动一个接一个，每个 ${FEST.days} 天，积分从 0 算起。`],
    TWO_SHOWN ? [t('怎么算'), t('招聘节数招聘券：1 张高级算 5 张普通，用钻石招聘也算，用金币不算。技能节数技能碎片券。没轮到的先囤着。')] : LOOK_SHOWN ? [t('怎么算'), t('招聘节数招聘券：1 张高级算 5 张普通，用钻石招聘也算，用金币不算。技能节数技能碎片券。建筑节装修和升级店铺就有分。没轮到的先囤着。')] : [t('怎么拿分'), t('用券或钻石招聘、抽技能碎片、装修和升级店铺，在对的活动里做就有分；用金币招聘没有分。没轮到的先囤着。')],
    [t('奖励'), t`每个阶段领一份；${PER_ROUND} 个阶段是一回合，满一回合再领大奖。没领的会寄到邮箱。`],
    ...(RANK_SHOWN ? [[t('排名'), TWO_SHOWN ? t`和同一周开始玩的人比谁用得多，满 ${asTickets(0, RANK.least)} 张才上榜。一样多，先到的排前面。活动结束，前 ${PRIZES.at(-1).to} 名的奖寄到邮箱。` : t`和同一周开始玩的人比积分，满 ${RANK.least} 分才上榜。分数一样，先到的排前面。活动结束，前 ${PRIZES.at(-1).to} 名的奖寄到邮箱。`]] : []),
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
  /** The pictures of a goal are its key: they fly off into the bag. */
  function takeGoal(only, tapped) {
    const flying = [...tapped.querySelectorAll('.nf-thing')].map((one) => [one, one.getBoundingClientRect()]), area = el.getBoundingClientRect(), k = seenAs(el), res = on.festTake(only);
    if (!res.ok) { sfx('error'); if (res.reason === 'full') toast(t('员工住满了，先去合成')); return; }
    if (only.round !== undefined) { sfx('win'); got = res.gifts.length ? res.gifts : null; picking = toPick(); round = null; draw(); cheerFor(el); return; }
    sfx('star');
    draw();
    flying.forEach(([one, at], i) => { one.classList.add('is-flying'); Object.assign(one.style, { left: `${(at.left - area.left) / k}px`, top: `${(at.top - area.top) / k}px`, 'animation-delay': `${i * 70}ms` }); one.addEventListener('animationend', () => one.remove()); el.append(one); });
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
  /** 食材卡 of one's choice, from a letter of 排名. */
  const cards = () => RANK_SHOWN && getSave().login.cards > 0;
  function chooseDish() {
    const res = on.chooseCards(dish);
    if (!res.ok) { sfx('error'); toast(t('先选一道菜')); return; }
    sfx('star'); dishes = false; dish = null; got = res.gifts;
    draw(); cheerFor(el);
  }
  const dishWindow = () => pickDish({ data, icons, plus, getSave, dish, want: (id) => { dish = id; sfx('tap'); draw(); }, close: () => { dishes = false; dish = null; draw(); }, choose: chooseDish });
  const pickWindow = () => pickStaff({ plus, getSave, letter: picking, wanted, want: (i) => { wanted = i; sfx('tap'); draw(); }, close: () => { picking = null; wanted = null; draw(); }, choose });

  /* ------------------------------------------------------------------ the page */
  const tabs = (state, now) => h('nav', { class: 'nf-tabs' }, [...FESTS.map(({ id, name }, i) => {
    const away = (i - state.at + FESTS.length) % FESTS.length, runs = !away && state.begun, from = shift(getSave().fest.from, (state.n + away) * FEST.days).split('-').map(Number);
    return [i, id, name, runs ? t('进行中') : LOOK_SHOWN ? t`${from[1]} 月 ${from[2]} 日起` : t`${from[1]} 月 ${from[2]} 日`, runs, runs && state.waiting > 0];
  }), [SHOP, SHOP, t('积分商店'), big(getSave().fest.score), false, false]].map(([key, id, name, under, runs, dot]) =>
    h('button', { class: 'tk-on' + (key === now ? ' is-on' : '') + (runs ? ' is-running' : ''), type: 'button', 'aria-pressed': String(key === now), onclick: () => { if (key === now) return; tab = key; round = null; sfx('tap'); draw(); } }, pic(TAB_ICON[id], null), h('b', null, LOOK_SHOWN && language() === 'th' ? name.replace(/เทศ\u2060?กาล\u2060?/, '') : name), h('small', null, under), dot && h('i', { class: 'nt-dot', role: 'img', 'aria-label': t('有礼物可以拿') }))));

  const banner = (id, title, under, facts) => h('div', { class: 'nf-banner is-' + id }, h('i', { class: 'nf-rays' }), h('i', { class: 'nf-beside' }, BESIDE[id]()), h('img', { class: 'nf-host', src: personPicture(me.who, FEST.look), alt: '', draggable: 'false' }),
    h('div', { class: 'nf-say' }, h('h2', null, title), under, facts));

  /* ------------------------------------------------------------------ 排名 */
  const range = (i) => (fromOf(i) === PRIZES[i].to ? String(PRIZES[i].to) : `${fromOf(i)}–${PRIZES[i].to}`);
  const short = (n) => (n < 10000 ? String(n) : language() === 'th' ? `${n / 1000}K` : t`${n / 10000}万`);
  const medal = (place, text = String(place)) => h('b', { class: 'nf-medal' + (place <= 3 ? ' is-' + place : '') }, text);
  const myBoard = (state) => standing(plus.rankboard.board(getSave(), on.now()), { name: plus.shopname.shopName(getSave(), data, 'hawker'), who: me.who, points: state.points, at: 0 });
  const headOf = ({ who, name }) => h('i', { class: 'nf-head' }, h('img', { src: facePicture(who), alt: '', draggable: 'false' }));
  /** Who stands where: the first three on their steps, the rest as a list, and always in sight at the foot: oneself. */
  function rankPage(state) {
    const much = (points) => big(far(state.at, points)), counted = inTickets(state.at);
    const { rows, mine, next } = myBoard(state), three = [rows[1], rows[0], rows[2]];
    return [
      h('div', { class: 'nf-three' }, plus.rankboard.SAMPLE && h('small', { class: 'nf-sample' }, t('示范')), three.map((row) => row && h('div', { class: 'is-' + row.place + (row.mine ? ' is-me' : '') }, headOf(row), h('u', null, row.place), h('b', null, row.name), h('span', null, much(row.points))))),
      h('ol', { class: 'nt-card nf-board nt-body' }, rows.slice(3, 100).map((row) => h('li', { class: row.mine ? 'is-me' : '' }, medal(row.place), headOf(row), h('b', null, row.name), h('span', null, much(row.points))))),
      h('div', { class: 'nt-foot nf-mine' }, h('div', null, medal(mine?.place ?? 99, mine ? String(mine.place) : '–'), headOf({ who: me.who }), h('span', null, h('b', null, plus.shopname.shopName(getSave(), data, 'hawker')), next && h('small', null, counted ? (next.place ? t`再用 ${Math.max(1, Math.ceil(next.points / TICKET))} 张进前 ${next.place}` : t`再用 ${Math.max(1, Math.ceil(next.points / TICKET))} 张上榜`) : next.place ? t`再 ${next.points} 分进前 ${next.place}` : t`再 ${next.points} 分上榜`)), h('em', null, much(state.points), h('small', null, counted ? t('张') : t('分'))))),
    ];
  }
  /** ... in the window behind the chest, a row for each prize with its four pictures. */
  function prizeTable(state) {
    const mine = prizeAt(myBoard(state).mine?.place ?? 0);
    return h('ul', { class: 'mo-prizes' }, PRIZES.map((_, i) => {
      const { gems, cards: food, money, pickS, lotS, pickA, hireTop, scroll, hammer } = prizeOf(state.at, i, state.n);
      const last = pickS ? [tagged(staffIcon({ grade: PICKS.S, face: 4 }), PICKS.S), t('自选'), t`自选 ${'S'} 级员工`] : lotS ? [tagged(clay('hat'), PICKS.S), t('随机'), t`随机 ${'S'} 级员工`] : pickA ? [tagged(staffIcon({ grade: PICKS.A, face: 4 }), PICKS.A), String(pickA), t`自选 ${'A'} 级员工`] : hireTop ? [stockIcon('hireTop'), String(hireTop), t('高级招聘')] : [stockIcon(scroll ? 'scroll' : 'hammer'), String(scroll ?? hammer), scroll ? t('技能卷轴') : t('金锤子')];
      return moreRow(i === mine ? 'is-me' : '', moreMedal(fromOf(i) === PRIZES[i].to ? PRIZES[i].to : 9, range(i)), h('div', { class: 'mo-things' }, [[clay('gem'), String(gems), t('钻石')], [clay('cards'), String(food), t('食材卡')], [clay('coin'), short(money), t('金币')], last].map((one) => thing(one))));
    }));
  }
  const withKey = (node, keys) => { if (keys) node.append(keys); return node; };
  /** What the eight prizes are; the one he would get now is marked. */
  function prizePage(state, at, runs) {
    const mine = runs ? prizeAt(myBoard(state).mine?.place ?? 0) : -1, n = state.n + ((at - state.at + FESTS.length) % FESTS.length);
    const thing = (icon, text, label) => h('span', { class: 'nf-thing', role: 'img', 'aria-label': `${label} ${text}` }, h('i', null, icon), h('b', null, text));
    return [h('ul', { class: 'nt-card nf-prizes' }, PRIZES.map((_, i) => {
      const { gems, cards, money, pickS, lotS, pickA, hireTop, scroll, hammer } = prizeOf(at, i, n);
      return h('li', { class: i === mine ? 'is-me' : '' }, medal(fromOf(i), range(i)), thing(clay('gem'), String(gems), t('钻石')), thing(clay('cards'), String(cards), t('食材卡')), thing(clay('coin'), short(money), t('金币')),
        pickS ? thing(tagged(staffIcon({ grade: PICKS.S, face: 4 }), PICKS.S), t('自选'), t`自选 ${'S'} 级员工`) : lotS ? thing(tagged(clay('hat'), PICKS.S), t('随机'), t`随机 ${'S'} 级员工`) : pickA ? thing(tagged(staffIcon({ grade: PICKS.A, face: 4 }), PICKS.A), `×${pickA}`, t`自选 ${'A'} 级员工`)
          : hireTop ? thing(stockIcon('hireTop'), String(hireTop), t('高级招聘')) : thing(stockIcon(scroll ? 'scroll' : 'hammer'), String(scroll ?? hammer), scroll ? t('技能卷轴') : t('金锤子')));
    }))];
  }

  // The foot of an event: what there is to take, and the way to where its points are made.
  const WAYS = { hire: [t('去招聘'), 'draw', { kind: 'staff' }], skill: [t('去抽技能碎片'), 'draw', { kind: 'skill' }], build: [t('去装修'), 'building', {}] };
  /* the places at the foot in Davy's second batch: 目标, 排名, 礼包; what leads to the draws stands in the picture on top */
  const places = (state, at, runs, now) => { const save = getSave(), has = runs && plus.fests.packState(save, on.now()).length > 0; return moreFeet([{ id: 'stages', icon: clay('fest'), name: t('目标'), dot: runs && (state.waiting > 0 || state.owed > 0) }, RANK_SHOWN && { id: runs ? 'rank' : 'prizes', icon: moreIcon('cup'), name: runs ? t('排名') : t('排名奖励') }, has && { id: 'packs', icon: clay('gift'), name: t('礼包'), dot: plus.fests.packState(save, on.now()).some(({ ready }) => ready) }], now, (id) => { part = id; sfx('tap'); draw(); el.querySelector('.nt-body')?.scrollTo(0, 0); }); };
  /* what waits is taken with the key in the picture on top, so that the page under it never moves; with nothing to take it leads to the draws */
  const topKey = (state, id, runs) => {
    const waits = runs && state.waiting > 0, pick = !waits && toPick(), one = (words, go) => (LOOK_SHOWN ? h('div', { class: 'nt-foot is-above' }, main(words, go, { dot: true })) : h('div', { class: 'mo-band__keys' }, key(words, { kind: 'red', dot: true, go })));
    return waits || (state.owed > 0 && !pick) ? one(t('全部领取'), take) : pick ? one(t`选 ${pick} 级员工`, () => { picking = pick; draw(); }) : cards() ? one(t('选一道菜'), () => { dishes = true; sfx('tap'); draw(); }) : LOOK_SHOWN ? null : wayKey(id, runs);
  };
  const wayKey = (id, runs) => { const way = runs && (id !== 'hire' || plus.staff.hireOpen(getSave())) && WAYS[id]; return way && h('div', { class: 'mo-band__keys' }, key(way[0], { kind: 'red', go: () => { sfx('tap'); turnTo(way[1], way[2]); leadBack('fest', null); } })); };
  /** Who stands where, on the podium and below it, oneself always in sight with the chest that shows what the places bring. */
  function podiumPage(state, clock) {
    const { rows, mine, next } = myBoard(state), icon = () => (inTickets(state.at) ? stockIcon(FESTS[state.at].ticket) : clay('score')), much = ({ points }) => [icon(), big(far(state.at, points))], name = plus.shopname.shopName(getSave(), data, 'hawker');
    const more = next && (inTickets(state.at) ? (next.place ? t`再用 ${Math.max(1, Math.ceil(next.points / TICKET))} 张进前 ${next.place}` : t`再用 ${Math.max(1, Math.ceil(next.points / TICKET))} 张上榜`) : next.place ? t`再 ${next.points} 分进前 ${next.place}` : t`再 ${next.points} 分上榜`);
    return [podium(rows, much, [moreClock(clock), plus.rankboard.SAMPLE && h('b', { class: 'mo-sample' }, t('示范'))]), board(rows.slice(3, 100), much),
      ownRow(mine?.place, more || name, much(state), h('button', { class: 'mo-chest tk-on', type: 'button', onclick: () => { prizes = true; sfx('tap'); draw(); } }, chestIcon('shut'), h('b', null, t('排名奖励'))))];
  }
  /** 礼包 of the event: one for nothing every day, the others for 钻石, three of each while it runs. */
  function packsPage() {
    const save = getSave();
    return [h('ul', { class: 'mo-list nt-body' }, [...plus.fests.packState(save, on.now())].sort((a, b) => (LOOK_SHOWN ? !a.left - !b.left : 0)).map(({ id, gems, left, short, ready, gifts }) => {
      const tiles = moreThings(data, icons, gifts), buy = (event) => { const res = on.buyPack(id); if (res.ok) { sfx('buy'); got = res.gifts; draw(); cheerFor(el); return; } sfx('error'); shake(event.currentTarget); toast(res.reason === 'gems' ? lacks('gems', res.missing, t`还差 ${res.missing} 颗钻石`) : t('这次买完了')); };
      if (!left) return moreRow('mo-pack is-done', tiles, moreDone());
      return moreRow('mo-pack' + (gems ? '' : ' is-free'), tiles, h('div', { class: 'mo-buy' }, h('span', null, gems ? t`剩 ${left} 次` : t('每天 1 次')), gems ? key(String(gems), { icon: 'gem', off: short && 'soft', name: `${gems} ${t('钻石')}`, go: buy }) : key(t('免费'), { kind: 'red', dot: ready, go: buy })));
    }))];
  }
  function feet(state, id, runs, now) {
    if (MORE_SHOWN) {
      return [places(state, state.at, runs, now)];
    }
    if (now !== 'stages') return null;
    const way = runs && (id !== 'hire' || plus.staff.hireOpen(getSave())) && WAYS[id], go = () => { sfx('tap'); turnTo(way[1], way[2]); }, waits = state.waiting > 0 && runs, pick = !waits && toPick();
    const take_ = (waits && !(LOOK_SHOWN && state.waiting < 2)) || (state.owed > 0 && !pick) ? main(t('全部领取'), take, { dot: true }) : pick ? main(t`选一位 ${pick} 级员工`, () => { picking = pick; draw(); }, { dot: true }) : cards() ? main(t`选一道菜，拿 ${getSave().login.cards} 张食材卡`, () => { dishes = true; sfx('tap'); draw(); }, { dot: true }) : null;
    return (take_ || way) && h('div', { class: 'nt-foot' }, way && take_ && btn(way[0], { cls: 'is-big', go }), take_ ?? main(way[0], go));
  }

  /** The goals of a round, one under the other, and its big prize: what is asked for, how far that is, and the pictures of what it gives. Pictures that shine are taken with a tap. */
  function goals(at, r, points, reached, stages, rounds) {
    const row = (cls, taken, come, what, reward, only, ready = come && !taken) => h('li', { class: cls + (taken ? ' is-taken' : ready ? ' is-ready' : '') }, what,
      h(ready ? 'button' : 'div', { class: 'nf-gifts' + (ready ? ' tk-on' : ''), ...(ready && { type: 'button', 'aria-label': t('领取'), onclick: (event) => takeGoal(only, event.currentTarget) }) }, reward, taken && tickMark()));
    const asked = (need) => (FESTS[at].ticket === 'hire' && inTickets(at) ? t`用满 ${far(at, need)} 张招聘券` : inTickets(at) ? t`用满 ${far(at, need)} 张技能碎片券` : t`满 ${need} 分`), end = (r + 1) * PER_ROUND;
    const full = Math.max(0, Math.min(PER_ROUND, reached - r * PER_ROUND));
    return h('ul', { class: 'nf-goals' }, row('nf-goal nf-whole', r < rounds, reached >= end, h('div', { class: 'nf-goal__whole' }, h('b', null, t('大奖')), h('span', null, `${full}/${PER_ROUND}`)), whole(at, r), { round: r }),
      STAGES[r].map((need, k) => { const i = r * PER_ROUND + k; return row('nf-goal', i < stages, i < reached, h('div', { class: 'nf-goal__what' }, h('b', null, asked(need)), progress(Math.min(points, need), need, points >= need ? 'is-green' : ''), h('span', null, LOOK_SHOWN ? farText(far(at, Math.min(points, need)), far(at, need)) : `${big(far(at, Math.min(points, need)))}/${big(far(at, need))}`)), things(inside(stageGives(at, i))), { stage: i }); }));
  }

  /** An event: the one that runs, or one that is still to come (then it can only be looked at). */
  function festPage(state, at) {
    const save = getSave(), { id, name, counts } = FESTS[at], runs = at === state.at && state.begun, { points, reached, stages, rounds } = runs ? state : { points: 0, reached: 0, stages: 0, rounds: 0 };
    const all = STAGES.flat(), here = Math.min(ROUNDS - 1, runs && state.waiting > 0 ? Math.min(rounds, Math.floor(stages / PER_ROUND)) : Math.floor(reached / PER_ROUND)), shown = round ?? here, next = all[reached] ?? null, last = reached ? all[reached - 1] : 0, saved = savedFor(save, at);
    const away = (at - state.at + FESTS.length) % FESTS.length, left = runs ? state.left : state.left + (state.begun ? away - 1 : away) * FEST.days * DAY, clock = h('b', null), since = performance.now();
    const now = part === 'packs' ? (MORE_SHOWN && runs ? 'packs' : 'stages') : !RANK_SHOWN ? 'stages' : part === 'rank' && !runs ? 'prizes' : part === 'prizes' && runs && MORE_SHOWN ? 'rank' : part;
    const tick = () => { clock.textContent = daysText(Math.max(0, left - (performance.now() - since) / 1000)); };
    tick(); everySecond(clock, tick);
    if (MORE_SHOWN && now === 'rank') return [podiumPage(state, clock), feet(state, id, runs, now)].flat();
    return [
      MORE_SHOWN ? withKey(banner(id, name, h('p', { class: 'nf-left' }, glyph('clock'), LOOK_SHOWN ? '' : runs ? t('还剩') : t('还有'), ' ', clock, !runs && ' ' + t('开始')), h('p', { class: 'nf-used' }, h('i', null, stockIcon(FESTS[at].ticket ?? 'brick')), inTickets(at) ? t`已用 ${big(far(at, points))} 张` : String(points))), LOOK_SHOWN ? wayKey(id, runs) : topKey(state, id, runs)) : banner(id, name, h('p', { class: 'nf-left' }, glyph('clock'), runs ? t('还剩') : t('还有'), ' ', clock, !runs && ' ' + t('开始')),
        inTickets(at) ? h('p', { class: 'nf-used' }, h('i', null, stockIcon(FESTS[at].ticket)), t`已用 ${big(far(at, points))} 张`) : h('ul', { class: 'nf-counts' }, Object.entries(counts).map(([what, worth]) => h('li', { 'aria-label': inTickets(at) ? t`${COUNTED[what][1]} 算 ${far(at, worth)} 张` : t`${COUNTED[what][1]} +${worth} 分` }, h('i', null, COUNTED[what][0]()), inTickets(at) ? t`${far(at, worth)} 张` : `+${worth}`)))),
      RANK_SHOWN && !MORE_SHOWN && seg([{ id: 'stages', name: t('阶段奖励'), dot: runs && state.waiting > 0 && now !== 'stages' ? t('有礼物可以拿') : null }, runs && { id: 'rank', name: t('排名') }, { id: 'prizes', name: t('排名奖励') }].filter(Boolean), now, (id) => { part = id; sfx('tap'); draw(); }),
      ...(now === 'packs' ? packsPage() : now === 'rank' ? rankPage(state) : now === 'prizes' ? prizePage(state, at, runs) : [
      LOOK_SHOWN ? null : h('div', { class: 'nf-far' }, h('div', null, h('b', null, big(points)), h('span', null, t('分')), h('i', { class: 'nt-gap' }), saved > 0 && h('span', { class: 'nf-saved' }, t`手上的够 ${big(saved)} 分`), runs && h('span', null, next ? t`再 ${next - points} 分` : t('全部拿到了'))), progress(next ? points - last : 1, next ? next - last : 1)),
      h('div', { class: 'nf-rounds' }, STAGES.map((_, r) => {
        const done = r < rounds, prize = tileOf(inside(FESTS[at].prizes[r])[0]), many = Number(prize[1].slice(1)) > 1 && prize[1];
        return h('button', { class: 'tk-on' + (r === shown ? ' is-on' : '') + (done ? ' is-done' : ''), type: 'button', 'aria-pressed': String(r === shown), 'aria-label': t`第 ${r + 1} 回合` + `：${prize[2]}`, onclick: () => { round = r; sfx('tap'); draw(); } }, h('i', null, prize[0], many && !done && h('em', null, many), done && tickMark()), h('small', null, t`回合 ${r + 1}`));
      })),
      LOOK_SHOWN ? goals(at, shown, points, reached, stages, rounds) : h('ul', { class: 'nt-card nf-stages' }, STAGES[shown].map((need, k) => {
        const i = shown * PER_ROUND + k, taken = i < stages, ready = !taken && i < reached;
        return h('li', { class: taken ? 'is-taken' : ready ? 'is-ready' : '' }, h('b', { class: 'nf-need' }, inTickets(at) ? t`${far(at, need)} 张` : need), things(inside(stageGives(at, i))), taken ? tickMark() : h('u', { class: 'nf-wait' }));
      }), h('li', { class: 'nf-whole' + (shown < rounds ? ' is-taken' : reached >= (shown + 1) * PER_ROUND ? ' is-ready' : '') }, h('b', { class: 'nf-need' }, t('大奖')), whole(at, shown), shown < rounds ? tickMark() : h('u', { class: 'nf-wait' })))]),
      LOOK_SHOWN && MORE_SHOWN && now === 'stages' && topKey(state, id, runs),
      ORDER_SHOWN ? feet(state, id, runs, now) : now === 'stages' && ((state.waiting > 0 && runs) || state.owed > 0 || cards()) ? h('div', { class: 'nt-foot' }, cards() && !toPick() && !(state.waiting > 0 && runs) && !state.owed ? main(t`选一道菜，拿 ${getSave().login.cards} 张食材卡`, () => { dishes = true; sfx('tap'); draw(); }, { dot: true }) : (state.waiting > 0 && runs) || !toPick() ? main(t('全部领取'), take, { dot: true }) : main(t`选一位 ${toPick()} 级员工`, () => { picking = toPick(); draw(); }, { dot: true })) : null,
    ];
  }

  function shopPage() {
    const save = getSave();
    return [
      banner(SHOP, t('积分商店'), h('p', { class: 'nf-left is-big' }, clay('score'), h('b', null, big(save.fest.score))), h('p', { class: 'nf-how' }, clay('fubag'), t`开 1 个福袋 +${LUCK.score}`)),
      h('ul', { class: 'nf-goods' }, scoreShop(save, on.now()).map(({ id, price, left, ready }) => {
        const [icon, , name] = tileOf(id === 'look' ? { kind: 'look', look: FEST.look } : id === 'pickS' ? { kind: 'pick', grade: PICKS.S } : id === 'ticket' ? { kind: 'ticket', count: 1 } : id === 'hidden' ? { kind: 'secret' } : { kind: 'stock', id, count: 1 });
        return h('li', { class: 'nt-card' + (left === 0 ? ' is-out' : '') }, h('i', null, icon), h('b', null, name), h('small', null, left === null ? '' : LOOK_SHOWN ? t`剩 ${left}` : t`还能换 ${left} 次`),
          h('button', { class: 'nt-btn tk-on ' + (ready ? 'is-gold' : 'is-off'), type: 'button', 'aria-label': t`用 ${price} 积分换${name}`, onclick: () => buy(id) }, pic('score', null), String(price)));
      })),
    ];
  }

  function draw() {
    const state = festState(getSave(), on.now());
    if (!state) { closeSheet(); return; }
    const at = tab ?? state.at;
    put([top(t('活动'), { back: closeSheet, about }), tabs(state, at), ...(at === SHOP ? shopPage() : festPage(state, at))].filter(Boolean), null,
      got ? gotWindow({ data, icons, gifts: got, close: () => { got = null; draw(); } }) : prizes ? win(t('排名奖励'), () => { prizes = false; draw(); }, prizeTable(state), { wide: 388, cls: 'nf-prizewin' }) : picking ? pickWindow() : dishes && cards() ? dishWindow() : null);
    icons.release?.();
  }
  return { fest: { el, render(params = null) { if (el.hidden) { got = null; prizes = false; picking = null; round = null; wanted = null; dishes = false; dish = null; tab = params?.tab ?? null; part = params?.part ?? 'stages'; } draw(); }, closed() { got = null; tab = null; round = null; } } };
}
