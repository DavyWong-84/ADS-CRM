// Drafts (Davy, 2026-12-28: 参考他们怎样放): the pages he sent pictures of, in the look of the game. Pictures only: not part of the game, nothing behind the keys.
// Loaded by S/next/draftsee.cjs into the running game: window.__draft(name) puts one of them on top.
import { h, glyph } from '../../src/ui/dom.js';
import { page, top, win, btn, main, pic, progress, heading } from '../../src/ui/neat.js';
import { clay, facePicture, personPicture, me, big } from '../../src/ui/lifeparts.js';
import { stockIcon, staffIcon, chestIcon } from '../../src/ui/lifeicons.js';
import { bossPic } from '../../src/ui/bosspic.js';
import { dishPicture } from '../../src/stage/foodpictures.js';
import { ticketIcon } from '../../src/ui/guard.js';

const no = () => {};
const drawn = (name) => h('img', { class: 'tk-icon tkl-clay', src: `tools/draft/${name}.webp`, alt: '', draggable: 'false' });
const tagged = (icon, letter) => h('span', { class: 'nt-tagged is-' + letter }, icon, h('em', null, letter));
/* ------------------------------------------------------------ pieces */
const ICON = { coins: () => clay('coin'), gems: () => clay('gem'), hire: () => stockIcon('hire'), hireTop: () => stockIcon('hireTop'), shard: () => stockIcon('shardTicket'), bag: () => clay('fubag'), stamina: () => clay('drum'), ticket: () => ticketIcon(), jokerA: () => tagged(stockIcon('jokerA'), 'A'), jokerS: () => tagged(stockIcon('jokerS'), 'S'), nest: () => stockIcon('nest'), point: () => drawn('star'), cards: () => clay('cards'), scroll: () => stockIcon('scroll'), token: () => stockIcon('token'), pickS: () => tagged(staffIcon({ grade: 4, face: 4 }), 'S'), lotS: () => tagged(clay('hat'), 'S'), pickA: () => tagged(staffIcon({ grade: 3, face: 4 }), 'A') };
const short = (n) => (typeof n === 'number' ? (n >= 100000 ? `${n / 10000}万` : String(n)) : n);
/** A thing one gets: its picture, the number in the corner; taken: a tick; lock: not bought. */
const tile = ([id, n], { taken = false, lock = false, first = false, cls = '' } = {}) => h('span', { class: `dz-tile ${cls}` + (taken ? ' is-taken' : '') + (lock ? ' is-lock' : '') }, h('i', null, ICON[id]()), h('b', null, short(n)), first && h('u', null, '首通'), taken && h('s', null, glyph('check')), lock && h('s', null, glyph('lock')));
const tiles = (list, how) => h('div', { class: 'dz-tiles' }, list.map((one) => tile(one, how)));
const key = (label, { kind = 'gold', icon = null, dot = false, cls = '' } = {}) => btn(label, { kind, icon, dot: dot ? '有' : null, cls: 'dz-key ' + cls, go: no });
/** The row at the foot: the way back on the left, then the pages of this place as pictures. */
const feet = (list, now) => h('nav', { class: 'nt-foot dz-feet' }, list.map(([id, icon, name, dot]) => h('button', { class: 'tk-on' + (id === now ? ' is-on' : ''), type: 'button' }, h('i', null, icon), h('b', null, name), dot && h('i', { class: 'nt-dot' }))));
const rays = () => h('i', { class: 'nf-rays' });
const banner = (cls, title, lines, { beside = null, keys = null, host = true } = {}) => h('div', { class: 'nf-banner dz-banner ' + cls }, rays(), beside && h('i', { class: 'nf-beside' }, beside), host && h('img', { class: 'nf-host', src: personPicture(me.who, 'chefgold'), alt: '', draggable: 'false' }),
  h('div', { class: 'nf-say' }, h('h2', null, title), lines), keys && h('div', { class: 'dz-banner__keys' }, keys));
const left = (text) => h('p', { class: 'nf-left' }, glyph('clock'), text);
const row = (cls, ...inside) => h('li', { class: 'dz-row ' + cls }, inside);
const FEST = [['goals', clay('fest'), '目标', false], ['rank', drawn('cup'), '排名', false], ['packs', clay('gift'), '礼包', true], ['pass', passMedal(), '战令', true]];
function passMedal() { return clay('page'); }

/* ---------------------------------------------------- 活动: 目标, 礼包, 战令, 排名 */
const festTop = () => { const real = document.querySelector('.nf-fest .nf-tabs').cloneNode(true); return [top('活动', { back: no, about: () => '' }), real]; };
const PACKS = [
  ['每日免费', [['hire', 2], ['coins', 1000]], '每天 1 次', '免费', null, true],
  ['招聘礼包 1', [['hire', 5], ['coins', 3000]], '剩 3 次', '100', 'gem'],
  ['招聘礼包 2', [['hireTop', 3], ['hire', 10], ['coins', 10000]], '剩 3 次', '500', 'gem'],
  ['招聘礼包 3', [['gems', 300], ['hireTop', 3], ['hire', 10], ['coins', 10000], ['bag', 5]], '剩 3 次', 'US$4.99', null],
  ['招聘礼包 4', [['hireTop', 6], ['hire', 20], ['coins', 20000]], '剩 3 次', '1000', 'gem'],
  ['招聘礼包 5', [['gems', 680], ['hireTop', 6], ['hire', 20], ['coins', 20000], ['bag', 10]], '剩 3 次', 'US$9.99', null],
];
const PASS = [[0, ['coins', 3000], ['gems', 300], ['gems', 680]], [60, ['hire', 2], ['hire', 5], ['hireTop', 2]], [120, ['coins', 3000], ['hire', 5], ['hireTop', 2]], [180, ['hire', 2], ['ticket', 2], ['hireTop', 2]], [240, ['stamina', 60], ['hire', 5], ['hireTop', 2]],
  [300, ['hire', 3], ['hireTop', 2], ['hireTop', 3]], [360, ['coins', 5000], ['hire', 5], ['hireTop', 3]], [420, ['hire', 3], ['bag', 3], ['bag', 5]], [480, ['ticket', 2], ['hire', 10], ['hireTop', 3]], [540, ['gems', 100], ['hireTop', 3], ['jokerA', 1]]];
const PRIZES = [['1', 1000, 500, 100000, ['pickS', '自选']], ['2', 800, 400, 80000, ['lotS', '随机']], ['3', 600, 350, 60000, ['lotS', '随机']], ['4–5', 500, 300, 50000, ['pickA', 2]], ['6–10', 400, 250, 40000, ['pickA', 1]], ['11–20', 300, 200, 30000, ['hireTop', 15]], ['21–50', 200, 150, 20000, ['hireTop', 10]], ['51–100', 100, 100, 10000, ['hireTop', 5]]];
const PEOPLE = [['金满楼', 'lin', 'owner-restaurant', 618], ['一鼎香', 'mei', 'owner-kopitiam', 542], ['老街大炒', 'hui', 'owner-daichow', 497], ['旺记炒粿条', 'chen', '', 455], ['福气满满', 'mei', '', 431], ['三兄弟', 'lin', '', 402], ['头家娘', 'hui', '', 388], ['巷口小炒', 'chen', '', 361]];
const medal = (place) => h('b', { class: 'dz-medal' + (/^[123]$/.test(place) ? ' is-' + place : '') }, place);
const step = ([name, who, look, n], place, icon, format = big) => h('div', { class: 'dz-step is-' + place }, h('img', { src: personPicture(who, look), alt: '', draggable: 'false' }), h('div', null, medal(String(place)), h('b', null, name), h('span', null, icon, format(n))));
const stage = (people, icon, format, right = null) => h('div', { class: 'dz-stage' }, rays(), right, step(people[1], 2, icon(), format), step(people[0], 1, icon(), format), step(people[2], 3, icon(), format));
const board = (people, icon, format = big) => h('ol', { class: 'dz-board nt-body' }, people.slice(3).map(([name, who, , n], i) => row('', medal(String(i + 4)), h('i', { class: 'dz-head' }, h('img', { src: facePicture(who), alt: '' })), h('b', null, name), h('span', { class: 'dz-much' }, icon(), format(n)))));
const mine = (place, icon, n, chest) => h('div', { class: 'dz-row dz-mine' }, medal(place), h('i', { class: 'dz-head' }, h('img', { src: facePicture(me.who), alt: '' })), h('div', null, h('b', null, '一锅端'), h('span', { class: 'dz-much' }, icon(), n)), chest && h('button', { class: 'dz-chest tk-on', type: 'button' }, chestIcon(), h('b', null, '排名奖励')));

const DRAFTS = {
  goals() {
    // the page as it stands, its key moved into the banner, the pages of the event at its foot
    document.querySelector('.nf-fest .nt-seg')?.remove();
    const real = document.querySelector('.nf-fest'), banner = real.querySelector('.nf-banner'); real.querySelector('.nt-foot')?.replaceWith(feet(FEST, 'goals'));
    banner.classList.add('dz-banner'); banner.append(h('div', { class: 'dz-banner__keys' }, btn('去招聘', { kind: 'red', cls: 'dz-key', go: no })));
    return null;
  },
  rank: () => [...festTop(), stage(PEOPLE, () => stockIcon('hire'), big, h('p', { class: 'dz-left' }, glyph('clock'), '4 天 9 小时')), board(PEOPLE, () => stockIcon('hire')), mine('27', () => stockIcon('hire'), '158', true), feet(FEST, 'rank')],
  packs: () => [...festTop(), banner('is-hire', '招聘礼包', [left('还剩 4 天 9 小时')], { beside: clay('gift') }), h('ul', { class: 'dz-list nt-body' }, PACKS.map(([, list, times, cost, icon, free]) => row('dz-pack' + (free ? ' is-free' : cost.startsWith('US') ? ' is-money' : ''), tiles(list), h('div', { class: 'dz-buy' }, h('span', null, times), key(cost, { kind: free ? 'red' : 'gold', icon, dot: free }))))), feet(FEST, 'packs')],
  pass: () => [...festTop(), banner('is-hire dz-pass', '招聘战令', [left('还剩 4 天 9 小时'), h('p', { class: 'nf-used' }, h('i', null, clay('drum')), '已用 270')], { beside: clay('page'), host: false, keys: [h('div', null, h('b', null, '高级'), key('US$4.99')), h('div', null, h('b', null, '尊贵'), key('US$9.99'))] }),
    h('div', { class: 'dz-cols' }, ['用体力', '免费', '高级', '尊贵'].map((name, i) => h('b', { class: 'is-' + i }, name))),
    h('ol', { class: 'dz-road nt-body' }, PASS.map(([at, free, high, top_], i) => h('li', { class: at <= 270 ? 'is-on' : '' }, h('u', null, String(at)), tile(free, { taken: i < 4, cls: i === 4 ? 'is-ready' : '' }), tile(high, { lock: true }), tile(top_, { lock: true })))), feet(FEST, 'pass')],
  prizes: () => { const under = DRAFTS.rank(); return { parts: under, over: win('排名奖励', no, h('ul', { class: 'dz-prizes' }, PRIZES.map(([place, gems, cards, coins, last], i) => row(i === 6 ? 'is-me' : '', medal(place), tiles([['gems', gems], ['cards', cards], ['coins', `${coins / 10000}万`], last])))), { wide: 384, cls: 'dz-win' }) }; },

  /* ---------------------------------------------------- 任务 */
  daily: () => [top('任务', { back: no, about: () => '' }), score('40', 100, [[30, ['stamina', 60], true], [60, ['gems', 100]], [80, ['stamina', 60]], [100, ['shard', 1]]], 40, '6 小时 12 分后换新'), h('ul', { class: 'dz-list nt-body' }, [['领今天的免费礼物', 1, 1], ['开档 3 次', 3, 3], ['拿 2 次三颗星', 2, 2], ['招呼 80 位客人', 80, 80], ['开档 10 次', 4, 10], ['「刚刚好」上菜 50 份', 31, 50], ['一关里连击 10 次', 7, 10], ['拿 4 个红包', 1, 4], ['用 5 次技能', 2, 5]].sort((a, b) => (a[1] >= a[2]) - (b[1] >= b[2])).map((one) => task(one, ['point', 10]))), feet(TASKS, 'daily')],
  weekly: () => [top('任务', { back: no, about: () => '' }), score('250', 600, [[100, ['gems', 100], true], [200, ['gems', 100], true], [300, ['gems', 100]], [450, ['gems', 100]], [600, ['gems', 100]]], 250, '3 天 6 小时后换新'), h('ul', { class: 'dz-list nt-body' }, [['打赢 40 关', 22, 40], ['拿 15 次三颗星', 9, 15], ['招待 5 位大客人', 2, 5], ['外卖打赢 7 次', 3, 7], ['用 20 张招聘券', 14, 20], ['抽 20 次技能碎片', 6, 20], ['菜升级 5 次', 1, 5], ['花 50,000 金币', 21300, 50000]].map((one) => task(one, ['point', 10]))), feet(TASKS, 'weekly')],
  deeds: () => [top('任务', { back: no, about: () => '' }), h('ul', { class: 'dz-list is-deeds nt-body' }, DEEDS.map(([name, have, goal, prize]) => task([name, have, goal], prize, true))), feet(TASKS, 'deeds')],

  /* ---------------------------------------------------- 体力 */
  meals: () => { const meal = (name, dish, when = null) => h('button', { class: 'dz-meal tk-on' + (when ? ' is-later' : ''), type: 'button' }, h('b', null, name), h('i', null, h('img', { src: dishPicture(dish), alt: '' })), h('span', null, clay('drum'), when ?? '+30'));
    const day = [['早餐', 'toast'], ['午餐', 'ckt'], ['晚餐', 'friedrice']];
    return [top('体力', { back: no, about: () => '' }), h('div', { class: 'nf-banner dz-banner is-food' }, rays(), h('img', { class: 'nf-host', src: personPicture(me.who, 'owner-hawker'), alt: '' }), h('div', { class: 'nf-say' }, h('h2', null, '三餐'), h('p', { class: 'dz-stamina' }, clay('drum'), h('b', null, '86'), '/120'), h('div', { class: 'dz-stamina__bar' }, progress(86, 120, 'is-green')))),
      heading('存着的饭'), h('div', { class: 'dz-kept' }, progress(11, 30), h('b', null, '11/30')),
      h('div', { class: 'dz-meals nt-body' }, meal('晚餐', 'friedrice', '19:00'), Array.from({ length: 11 }, (_, i) => day[(i + 1) % 3 === 2 ? 0 : (i + 1) % 3 === 0 ? 2 : 1]).map(([name, dish]) => meal(name, dish))), h('div', { class: 'nt-foot' }, main('全部领取', no))]; },

  /* ---------------------------------------------------- 最强榜 */
  best: () => { const list = [['金满楼', 'lin', 'owner-restaurant', 158420], ['香满街', 'mei', 'chefgold', 141300], ['三兄弟', 'chen', 'owner-daichow', 126880], ['老街大炒', 'hui', '', 98450], ['大树脚', 'chen', '', 87210], ['头家娘', 'mei', '', 76040], ['来吃啦', 'lin', '', 61990], ['巷口小炒', 'chen', '', 52300]], comma = (n) => n.toLocaleString('en');
    return [top('最强榜', { back: no, about: () => '' }), stage(list, () => clay('might'), comma), board(list, () => clay('might'), comma), mine('41', () => clay('might'), '33,177', false), feet([['might', clay('might'), '战斗力'], ['road', clay('map'), '闯关'], ['guard', clay('delivery'), '外卖'], ['level', clay('hat'), '头家等级']], 'might')]; },

  /* ---------------------------------------------------- 日常 */
  dailies: () => [top('日常', { back: no, about: () => '' }), h('div', { class: 'dz-cards nt-body' }, h('div', { class: 'dz-big' }, rays(), bossPic('dato', 'joy'), h('div', null, h('h3', null, '金币挑战'), tiles([['coins', 8200]]), h('span', null, '剩 3 次'), key('挑战', { kind: 'red', dot: true }))), h('div', { class: 'dz-big is-empty' }, glyph('lock')), h('div', { class: 'dz-big is-empty' }, glyph('lock'))), h('div', { class: 'nt-foot is-bare' })],
  gold: () => [top('金币挑战', { back: no, about: () => '' }), h('div', { class: 'dz-arena' }, h('img', { src: 'assets/title/bg-restaurant.webp', alt: '' }), bossPic('dato', 'ok'), h('b', { class: 'dz-arena__name' }, '土豪老板'), h('nav', null, [22, 23, 24, 25, 26].map((n) => h('span', { class: n < 24 ? 'is-done' : n === 24 ? 'is-on' : '' }, String(n))))),
    h('p', { class: 'dz-asked' }, h('b', null, '推荐战斗力'), clay('might'), h('em', null, '33,177'), '/36,000'), heading('奖励'), h('div', { class: 'dz-prize' }, tile(['coins', 27000], { first: true }), tile(['coins', 9000])), h('p', { class: 'dz-times' }, '剩 3 次'),
    h('div', { class: 'nt-foot dz-two' }, btn('扫荡 23', { cls: 'is-big', go: no }), main('挑战', no))],

  /* ---------------------------------------------------- 邮箱, 钻石 */
  mail: () => [top('邮箱', { back: no, about: () => '' }), h('ul', { class: 'dz-list is-mail nt-body' }, [['招聘节第 27 名', '12 月 28 日', ['gems', 200]], ['活动没领的奖励', '12 月 26 日', ['bag', 10]], ['溢出的体力', '12 月 28 日', ['stamina', 60]], ['月卡', '12 月 28 日', ['gems', 100]], ['终身卡', '12 月 28 日', ['coins', 5000]], ['花仙送的', '12 月 27 日', ['stamina', 60]]].map(([name, day, gift]) => row('', h('i', { class: 'dz-letter' }, clay('mail')), h('div', null, h('b', null, name), h('span', null, day)), tile(gift)))), h('div', { class: 'nt-foot' }, main('全部领取', no))],
  gems: () => [top('钻石', { back: no, about: () => '' }), banner('is-gems', '钻石礼包', [left('6 小时 12 分后换新'), h('p', { class: 'nf-used' }, h('i', null, clay('gem')), '1650')], { beside: clay('gem'), host: false }), h('ul', { class: 'dz-list nt-body' }, [['金币', [['coins', 2400]], '剩 3 次', '免费', null, true], ['金币', [['coins', 2400]], '剩 2 次', '看广告', null], ['金币', [['coins', 2400]], '剩 10 次', '20', 'gem'], ['外卖券', [['ticket', 1]], '剩 2 次', '40', 'gem'], ['外卖券', [['ticket', 1]], '剩 2 次', '看广告', null]].map(([, list, times, cost, icon, free]) => row('dz-pack' + (free ? ' is-free' : ''), tiles(list), h('div', { class: 'dz-buy' }, h('span', null, times), key(cost, { kind: free ? 'red' : cost === '看广告' ? '' : 'gold', icon, dot: free }))))), feet(GEMS, 'day')],

  /** 关卡礼包: one opens with the end of every part of the road, each can be bought once, for 钻石. */
  offers: () => [top('钻石', { back: no, about: () => '' }), h('div', { class: 'dz-stages nt-body' }, [
    ['1-25 礼包', 'mei', 'owner-kopitiam', [['hireTop', 1], ['hire', 5]], '300', 'done'],
    ['1-40 礼包', 'chen', 'owner-hawker', [['hireTop', 2], ['shard', 5], ['coins', 12000]], '600', 'open'],
    ['2-20 礼包', 'lin', 'owner-daichow', [['hireTop', 3], ['shard', 10], ['coins', 20000]], '900', 'shut'],
  ].map(([name, who, look, list, cost, state]) => h('div', { class: 'dz-offer is-' + state }, rays(), h('img', { class: 'dz-offer__who', src: personPicture(who, look), alt: '' }), h('i', { class: 'dz-offer__chest' }, clay(state === 'done' ? 'chest-open' : 'chest')), h('h3', null, name), h('div', { class: 'dz-offer__what' }, tiles(list), state === 'done' ? h('u', { class: 'dz-ok' }, glyph('check')) : [h('span', null, state === 'shut' ? '打赢 2-20 就开' : '只能买 1 次'), key(cost, { kind: 'gold', icon: 'gem', dot: state === 'open' })])))), feet(GEMS, 'stage')],

  /* ---------------------------------------------------- 外卖: three chests over the key */
  lobby() {
    const foot = document.querySelector('.nt.gd:not([hidden]) .nt-foot'), stars = document.querySelectorAll('.gd-stars .is-on').length;
    foot.before(h('div', { class: 'dz-three' }, progress(stars, 3, 'is-green'), [['守住'], ['信誉剩一半'], ['信誉全满']].map(([name], i) => h('div', { class: i < stars ? 'is-open' : '' }, chestIcon(i < stars ? 'open' : 'shut'), h('b', null, name)))));
    return null;
  },
};
const GEMS = [['day', clay('daily'), '每日', true], ['week', clay('gift'), '每周'], ['month', clay('chest'), '每月'], ['stage', clay('map'), '关卡', true], ['buy', clay('gem'), '充值']];
const TASKS = [['sign', clay('login'), '签到'], ['daily', clay('daily'), '每日', true], ['weekly', clay('page'), '每周'], ['deeds', drawn('cup'), '成就', true]];
const along = (chests, have) => { let from = 0; for (let i = 0; i < chests.length; i++) { const at = chests[i][0]; if (have < at) return ((i + (have - from) / (at - from)) / chests.length) * 100; from = at; } return 100; };
const score = (now, whole, chests, have, until) => h('div', { class: 'dz-score' }, h('div', { class: 'dz-score__sum' }, drawn('star'), h('b', null, now)), h('div', { class: 'dz-score__bar' }, progress(along(chests, have), 100), chests.map(([at, gift, taken], i) => h('div', { class: 'dz-score__one' + (taken ? ' is-taken' : at <= have ? ' is-ready' : ''), style: { left: ((i + 1) / chests.length) * 100 + '%' } }, tile(gift, { taken }), h('b', null, String(at))))), h('p', null, glyph('clock'), until));
const task = ([name, have, goal], prize, deed = false) => { const done = have >= goal; return row('dz-task' + (done ? ' is-done' : ''), tile(prize), h('div', null, h('b', null, name), progress(Math.min(have, goal), goal, done ? 'is-green' : ''), h('span', null, `${big(have)}/${big(goal)}`)), done && !deed ? h('u', { class: 'dz-ok' }, glyph('check')) : key(done ? '领取' : '去做', { kind: done ? 'red' : 'gold', dot: done })); };
const DEEDS = [['打赢 100 关', 100, 100, ['gems', 200]], ['头家到 30 级', 25, 30, ['gems', 200]], ['拿 300 颗星', 249, 300, ['gems', 150]], ['外卖打到第 30 关', 27, 30, ['hireTop', 3]], ['招待 60 次大客人', 41, 60, ['gems', 150]], ['招呼 10,000 位客人', 6240, 10000, ['gems', 200]], ['一关里连击 40 次', 28, 40, ['gems', 100]], ['3 道菜升到 10 级', 1, 3, ['gems', 150]], ['技能升到 60 级', 46, 60, ['scroll', 2]], ['员工招到 12 位 S 级', 9, 12, ['jokerA', 1]]];

window.__draft = (name) => {
  document.querySelector('.dz')?.remove();
  const made = DRAFTS[name]();
  if (!made) return;
  const { el, put } = page('dz dz-' + name), parts = made.parts ?? made;
  document.querySelector('.tk-sheets').append(el); el.hidden = false; put(parts, null, made.over ?? null);
  // the way back stands left of the pages at the foot
  
};
