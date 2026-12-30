// 员工 on one page (rules: game/staff.js): 看店 (the shops that trade and who minds them), 跑腿 (today's errands), 我的员工
// (everybody, best first, the same ones on one pile), and what can rise. An empty place is a 「+」: a tap asks who; a tap on
// somebody shows what he is good for and where he can go. One tap sends him, both ways round.
import { h, glyph, prefersLessMotion, seenAs } from './dom.js';
import { page, top, coinPill, btn, main, win, heading, progress, chips, face, plus as emptySeat, sub, letter, info, pic, explain, sparks, goBack, cost as costTag, raise, then as then_, raised } from './neat.js';
import { staffIcon, staffLarge, LIGHTS, stockIcon, attrIcon, amaIcon } from './lifeicons.js';
import { dishIcon, plainDish } from './dishes.js';
import { moreIcon } from './skillicons.js';
import { kindIcon } from './feats.js';
import { radar } from './radar.js';
import { SS_SHOWN, ORDER_SHOWN, LOOK_SHOWN, ONE_SHOWN, LANE_SHOWN } from '../upcoming.js';
import { big, clay, everySecond, clockText, longTime } from './lifeparts.js';
import { builtStageIds } from './venues.js';
import { shopPicture } from './townplan.js';
import { t } from '../lang/lang.js';

const percent = (share) => `${Math.round(share * 1000) / 10}%`;
const THINGS = { brick: 'm_brick', wood: 'm_wood', tile: 'm_tile', neon: 'm_neon', nest: 'e_nest', shards: 'shard', coins: 'coin', stamina: 'drum' };

export function createStaff({ data, icons, on, plus, getSave, show, toast, sfx, dock, turnTo, adKey }) {
  const grandma = plus.grandma, rules = plus.staff, guard = plus.guard, { GRADES, MATERIALS } = rules, { ATTRS, ATTR_ORDER } = plus.hero;
  const shopOf = (stageId) => plus.business.shopState(getSave(), stageId, on.now());
  const venues = () => builtStageIds(data).filter((id) => shopOf(id)), stageName = (id) => plus.shopname.shopName(getSave(), data, id);
  const bag = () => plus.collection.drawPrice(getSave(), data);
  const plainName = (one) => rules.staffName(one), nameOf = (one) => rules.calledOf(one);
  const gradeName = (grade) => t`${GRADES[grade].letter} 级${GRADES[grade].name}`;
  const free = () => rules.freeStaff(getSave()), whereOf = (one) => rules.whereabouts(getSave(), one.id);
  const { el, put } = page('ns-staff');

  // the window: { ama: true } | { post, seat? } or { errand }: who goes there | { look: id } | { star: id, picks, seat?, sure?, lit? } | { rise: grade, face, picked, card, lead } | { look: id, up: true } the way to SS | { born: one }
  let over = null, clocks = [], asked = null;
  const open = (next) => { over = next; sfx('tap'); render(); }, close = () => { over = null; render(); };

  /* ------------------------------------------------------------- going places */
  const tillNote = (res) => (res.coins ? t`，钱箱的 ${big(res.coins)} 金币先收了` : '');   // a till is emptied when its team changes (life.js)
  function mind(stageId, one, seat = null) {
    if (rules.twinIn(getSave(), stageId, one.face, seat)) { sfx('error'); toast(t`${plainName(one)}已经在这间店了`); return; }
    over = null;
    const before = seat ? on.unpostStaff(seat) : null, res = on.postStaff(stageId, one.id);
    if (!res.ok) { sfx('error'); toast(res.reason === 'seats' ? t('这间店的位置满了') : t('这位员工现在没空')); return; }
    res.coins = (res.coins ?? 0) + (before?.coins ?? 0);
    sfx('buy'); toast(t`${nameOf(one)}去「${stageName(stageId)}」看店了` + tillNote(res));
  }
  function run(errand, one) {
    over = null;
    const res = on.sendStaff(errand, one.id);
    if (!res.ok) { sfx('error'); toast(res.reason === 'gone' ? t('这件事今天已经有人去了') : t('这位员工现在没空')); return; }
    sfx('buy'); toast(t`${nameOf(one)}出门了`);
  }
  function rest(one) {
    over = null;
    const res = on.unpostStaff(one.id);
    if (res.ok) { sfx('tap'); toast(t`${nameOf(one)}回来了，现在空闲` + tillNote(res)); }
  }
  const giftText = ({ what, count }) => (what === 'coins' ? t`金币 ${count}` : what === 'stamina' ? t`体力 +${count}` : what === 'shards' ? t`技能碎片 ×${count}` : `${MATERIALS[what].name} ×${count}`);
  function takeBack(job) {
    const res = on.collectErrand(job.index);
    if (res.ok) { sfx('star'); toast(t`${nameOf(job.one)}回来了：${res.gifts.map(giftText).join(t('、'))}`); }
  }
  // 自动排班: the best of the free ones on every seat; whoever has the 终身卡 sends the rest on the errands too.
  function everybody() {
    let changed = 0, coins = 0;
    for (const id of venues()) { const res = on.arrangeStaff(id); if (res.ok) { changed += 1; coins += res.coins ?? 0; } }
    const sent = plus.pass.owned(getSave()) ? on.sendAll() : null;
    if (changed || sent?.ok) { sfx('serve'); toast([changed && t('安排好了') + tillNote({ coins }), sent?.ok && t`派了 ${sent.sent} 位`].filter(Boolean).join(' · ')); return; }
    sfx('tap'); toast(free().length ? t('已经是最好的阵容了') : t('没有空闲的员工'));
  }

  /* --------------------------------------------------------------------- page */
  const best = (list, value) => list.reduce((top, one) => (top && value(top) >= value(one) ? top : one), null);
  function shopCard(stageId) {
    const shop = shopOf(stageId), save = getSave(), crew = shop.staff.ids.map((id) => save.staff.list.find((one) => one.id === id)).filter(Boolean);
    const next = best(free().filter((one) => !rules.twinIn(save, stageId, one.face)), (one) => one.grade);
    return h('div', { class: 'nt-card ns-shop' },
      h('div', { class: 'ns-shop__head' }, h('img', { src: shopPicture(stageId, shop), alt: '', draggable: 'false' }), h('div', null, h('b', null, stageName(stageId)), h('span', null, pic('coin'), h('b', { class: 'nt-up' }, big(shop.hour)), h('small', null, t('/小时'))))),
      h('div', { class: 'ns-seats' }, Array.from({ length: shop.staff.seats }, (_, i) => crew[i]
        ? h('button', { class: 'tk-on', type: 'button', 'aria-label': t`${nameOf(crew[i])}，换人或叫回来`, onclick: () => open({ look: crew[i].id }) }, face(crew[i], { size: 40 }), h('small', { class: 'nt-up' }, '+' + percent(rules.worth(crew[i]).income)))
        : h('button', { class: 'tk-on', type: 'button', 'aria-label': t('空位，安排员工'), onclick: () => open({ post: stageId }) }, emptySeat(40), h('small', { class: 'nt-up' }, next && i === crew.length ? '+' + percent(rules.worth(next).income) : ' ')))));
  }

  // The shop that is looked at, as a scene: its street, and who minds it standing in front, an empty place as a 「+」.
  let shown = null;
  const PLACES = 5;
  function scene(trading) {
    if (!trading.includes(shown)) shown = trading[0];
    const shop = shopOf(shown), save = getSave(), crew = shop.staff.ids.map((id) => save.staff.list.find((one) => one.id === id)).filter(Boolean);
    const stand = (one) => h('button', { class: `ns-stand tk-on nt-g${one.grade}`, type: 'button', 'aria-label': t`${nameOf(one)}，换人或叫回来`, onclick: () => open({ look: one.id }) },
      one.grade >= 4 ? h('i', { class: 'is-large', style: staffLarge(one) }) : h('i', null, staffIcon(one)), h('em', { class: 'ns-stand__grade' }, letter(one.grade)), h('span', null, h('b', null, nameOf(one))), h('b', { class: 'nt-up' }, '+' + percent(rules.worth(one).income)));
    const empty = () => h('button', { class: 'ns-stand is-empty tk-on', type: 'button', 'aria-label': t('空位，安排员工'), onclick: () => open({ post: shown }) }, emptySeat(46), h('span', null, h('b', null, t('空位'))));
    return h('div', { class: 'ns-scene is-' + Math.min(PLACES, shop.staff.seats), style: { 'background-image': `url(assets/title/bg-${shown}.webp)` } },
      h('p', { class: 'ns-scene__hour' }, pic('coin'), h('b', null, big(shop.hour)), t('/小时')),
      h('div', { class: 'ns-scene__crew' }, Array.from({ length: shop.staff.seats }, (_, i) => (crew[i] ? stand(crew[i]) : empty()))));
  }
  const shopTabs = (trading, shut) => chips([...trading, ...shut].map((id) => ({ id, name: LOOK_SHOWN ? data.STAGES[id].name : stageName(id), shut: shut.includes(id) && (() => { sfx('error'); const at = plus.business.opensAt(data, id); toast(at ? t`打赢 ${at} 就开张` : t`「${stageName(id)}」都过关了才开张`); }) })), shown, (id) => { shown = id; sfx('tap'); render(); });

  const things = (gives) => gives.map(([what, count]) => ({ what, count }));
  const short = (gifts) => { const { what, count } = gifts[0], all = gifts.reduce((sum, one) => sum + one.count, 0); return MATERIALS[what]?.from ? t`建材 ${all}` : what === 'coins' ? (LOOK_SHOWN ? big(count) : t`金币 ${big(count)}`) : what === 'nest' ? t`燕窝 ${count}` : what === 'stamina' ? t`体力 ${count}` : t`碎片 ${count}`; };
  function errandCards() {
    const save = getSave(), now = on.now(), jobs = rules.jobsState(save, now, bag()), today = rules.errandsToday(save, now, bag());
    const card = (errand, gifts, job, done) => {
      const again = done && adKey('errand', { what: errand.id, plain: true });
      const left = job && !job.ready && h('small', null, clockText(job.left));
      if (left) clocks.push({ el: left, job });
      return h('button', { class: 'nt-card ns-errand tk-on' + (job?.ready ? ' is-ready' : done && !again ? ' is-done' : ''), type: 'button', disabled: done && !again, 'aria-label': errand.name, onclick: () => (again ? again.click() : job?.ready ? takeBack(job) : job ? open({ look: job.one.id }) : open({ errand: errand.id })) },
        h('i', { class: 'nt-i ns-errand__pic' }, clay(THINGS[gifts[0].what]), LOOK_SHOWN && h('b', { class: 'nt-lv' }, big(gifts.reduce((sum, one) => sum + one.count, 0)))), h('span', { class: 'ns-errand__who' }, job ? face(job.one, { size: 40 }) : again ? null : done ? (LOOK_SHOWN ? null : h('i', { class: 'ns-check' }, glyph('check'))) : emptySeat(40), left),
        h('span', { class: 'ns-errand__text' }, !LOOK_SHOWN && h('b', null, short(gifts)), job?.ready ? h('em', null, t('领取')) : !job && h('small', null, done && !again ? t('明天再来') : t`${errand.hours} 小时`)), again);
    };
    const old = jobs.filter(({ errand }) => !today.some(({ id, sent }) => id === errand.id && sent));
    return [...old.map((job) => card(job.errand, job.gifts, job)), ...today.map((errand) => { const job = errand.sent && jobs.find((one) => one.errand.id === errand.id); return card(errand, job ? job.gifts : things(errand.gives), job, errand.sent && !job); })];
  }

  // The same person of the same grade in the same place is one pile.
  function piles(list) {
    const all = new Map();
    for (const one of list) {
      const at = whereOf(one), key = `${one.grade}-${one.face}-${at || one.up ? one.id : ''}`;
      if (!all.has(key)) all.set(key, { one, at, ones: [] });
      all.get(key).ones.push(one);
    }
    return [...all.values()].sort((a, b) => b.one.grade - a.one.grade || (b.one.up ?? 0) - (a.one.up ?? 0) || !!b.at - !!a.at || b.ones.length - a.ones.length || a.one.face - b.one.face);
  }
  const place = (at) => at && clay(at.post ? 'shop' : 'e_market');
  const cell = ({ one, at, ones }, under, go, cls = '') => h('button', { class: 'ns-cell tk-on ' + cls, type: 'button', 'aria-label': `${gradeName(one.grade)} ${nameOf(one)}` + (ones.length > 1 ? ` ×${ones.length}` : ''), onclick: go }, face(one, { count: ones.length, at: place(at), cls: at ? 'is-away' : '' }), under);

  /** 阿嬷 (game/grandma.js) before all others; as long as pages are missing only her shadow, and nothing at all before the first. */
  function amaCell() {
    const save = getSave(), has = grandma.hasAma(save, data), pages = grandma.pagesOf(save, data), need = grandma.AMA.pages;
    return (has || pages > 0) && h('button', { class: 'ns-cell ns-ama tk-on' + (has ? '' : ' is-shadow'), type: 'button', 'aria-label': has ? t('阿嬷') : t`古早菜谱 ${pages}/${need}`, onclick: () => open({ ama: true }) },
      h('span', { class: 'nt-face nt-ama' }, h('i', null, amaIcon()), has && h('em', null, glyph('star')), !has && h('u', null, `${pages}/${need}`)), h('small', null, has ? t('阿嬷') : '？？？'));
  }
  function amaWindow() {
    const save = getSave(), { AMA } = grandma, has = grandma.hasAma(save, data), pages = grandma.pagesOf(save, data), along = save.seen.ama === true, tile = (icon, value, words, cls = 'nt-up') => h('div', { class: 'nt-card ns-good' }, pic(icon, null), h('b', { class: cls }, value), h('small', null, words));
    return win(LOOK_SHOWN ? (has ? t('阿嬷') : '？？？') : null, close, [
      h('div', { class: 'ns-one' }, h('span', { class: 'ns-one__face nt-ama' + (has ? '' : ' is-shadow') }, amaIcon()), h('div', null, !LOOK_SHOWN && h('h2', null, has ? t('阿嬷') : '？？？'), h('p', { class: 'ns-one__title' }, t('掌握古早味的人')), has && h('span', { class: 'nt-tag ' + (along ? 'is-green' : '') }, along ? t('跟着开档') : t('在家休息')))),
      h('div', { class: 'ns-goods' }, tile('kitchen', t('随便放'), t('下料不用照顺序')), tile('coin', `−${percent(1 - AMA.earn)}`, t('那一关的收入'), 'nt-down')),
      !has && h('div', { class: 'nt-card ns-step ns-pages' }, clay('page'), h('div', null, progress(pages, AMA.pages, 'is-green is-thin'), h('small', null, LOOK_SHOWN ? t`古早菜谱 ${pages}/${AMA.pages}` : t`古早菜谱 ${pages}/${AMA.pages}，大客人留下的`))),
      has && h('div', { class: 'ns-acts' }, btn(along ? t('让她休息') : t('带她开档'), { kind: along ? '' : 'red', cls: 'is-big', go: () => { if (on.takeAma(!along).ok) { sfx(along ? 'tap' : 'serve'); render(); } } })),
    ], { wide: 300, about: LOOK_SHOWN && !has && (() => h('p', null, t`古早菜谱 ${pages}/${AMA.pages}，大客人留下的`)) });
  }

  // What can be made of what is there: every step that is ready; without one, the step that is nearest.
  function risingLines() {
    const steps = rules.mergeState(getSave()), ready = steps.filter((one) => one.ready), shown = ready.length ? ready : [best(steps.filter(({ have }) => have > 0), ({ have, need }) => Math.min(1, have / need))].filter(Boolean);
    return shown.map((step) => h('div', { class: 'ns-rise' }, letter(step.grade), h('b', null, `×${step.need}`), h('i', { class: 'nt-then' }, glyph('next')), letter(step.grade + 1), h('b', null, '×1'), h('i', { class: 'nt-gap' }), h('small', null, t`有 ${step.have} 个`),
      btn(t('升级'), { go: () => openRise(step.grade), dot: step.ready && t('可以升级'), off: !step.ready && 'soft' })));
  }

  // one key for every step: the highest that is ready, else the nearest; the others are the tabs of the window
  function riseKey() {
    const steps = rules.mergeState(getSave()), ready = steps.filter((one) => one.ready), step = ready.at(-1) ?? best(steps.filter(({ have }) => have > 0), ({ have, need }) => Math.min(1, have / need));
    return step && btn(t('升级'), { cls: 'is-big ns-risekey', kind: ready.length && !LOOK_SHOWN ? 'gold' : '', go: () => openRise(step.grade), dot: ready.length > 0 && t('可以升级') });
  }

  function render(params) {
    // what the page was opened with counts once: after every change it is drawn again with the same `params`
    if (params && params !== asked) { over = params.post ? { post: params.post } : params.ama ? { ama: true } : null; asked = params; if (ORDER_SHOWN && params.tab === 'merge') { const step = rules.mergeState(getSave()).find(({ ready }) => ready); if (step) { openRise(step.grade); return; } } }
    const save = getSave(), all = save.staff.list, trading = venues(), shut = builtStageIds(data).filter((id) => !shopOf(id)), today = rules.errandsToday(save, on.now(), bag());
    clocks = [];
    put([
      top(t('员工'), { about, right: coinPill(save) }), LOOK_SHOWN && trading.length > 0 && [scene(trading), shopTabs(trading, shut)],
      h('div', { class: 'nt-body' },
        !(LOOK_SHOWN && trading.length) && [heading(t('看店'), h('span', null, t('一共每小时 '), h('b', null, big(trading.reduce((sum, id) => sum + shopOf(id).hour, 0))))),
          h('div', { class: 'ns-shops' }, trading.map(shopCard)), shut.length > 0 && h('div', { class: 'ns-shuts' }, shut.map((id) => h('span', { class: 'ns-shut' }, glyph('lock'), stageName(id))))],
        heading(t('跑腿'), !LOOK_SHOWN && h('span', null, t`今天 ${today.filter(({ sent }) => sent).length}/${today.length}`)),
        h('div', { class: 'ns-errands' }, errandCards()),
        h('div', { class: 'nt-hd' }, h('h2', null, t('我的员工')), !LOOK_SHOWN && h('span', null, t`${all.length} 人`)),
        ORDER_SHOWN && !LOOK_SHOWN && all.length > 0 && h('div', { class: 'nt-card ns-rises' }, risingLines()),
        h('div', { class: 'nt-card ns-people' },
          h('div', { class: 'ns-cells' }, amaCell(), piles(all).map((pile) => cell(pile, h('small', null, nameOf(pile.one)), () => open({ look: pile.one.id })))),
          !ORDER_SHOWN && !LOOK_SHOWN && risingLines())),
      h('div', { class: 'nt-foot' }, all.length ? [LOOK_SHOWN && riseKey(), main(t('自动排班'), everybody)] : main(t('招人'), () => turnTo('draw', { kind: 'staff' }))),
    ], dock('staff'), windowNow());
  }

  /* ------------------------------------------------------------------ windows */
  function windowNow() {
    if (!over) return null;
    if (over.ama) return amaWindow();
    if (over.born) return bornWindow(over.born);
    if (over.rise !== undefined) return riseWindow();
    const id = over.look ?? over.star;
    if (id) { const one = getSave().staff.list.find((each) => each.id === id); return !one ? null : rules.legendOf(one) ? godPage(one) : LOOK_SHOWN ? win(plainName(one), close, aboutPart(one), { wide: 392 }) : win(null, close, aboutPart(one)); }
    return chooseWindow();
  }

  /** Who goes there: everybody by grade, what he would bring under his face, whoever is busy pale with where he is. */
  function chooseWindow() {
    const { post, errand: errandId, seat } = over, save = getSave(), errand = errandId && rules.errandsToday(save, on.now(), bag()).find(({ id }) => id === errandId), good = (one) => (post ? one.perk === 'keeper' : rules.worth(one).errand ?? 0);
    const able = (one) => !whereOf(one) && !(post && rules.twinIn(save, post, one.face, seat)), top_ = best(save.staff.list.filter(able), (one) => (post ? one.grade * 10 : 0) + Number(good(one)));
    const rows = GRADES.map((_, grade) => grade).reverse().map((grade) => [grade, piles(save.staff.list.filter((one) => one.grade === grade && one.id !== seat))]).filter(([, list]) => list.length);
    const under = (pile, one) => {
      const at = pile.at, worth = !at && able(one) && (post ? rules.worth(one).income : rules.worth(one).errand);
      if (LOOK_SHOWN) return [h('small', null, nameOf(one)), worth > 0 && h('small', { class: 'nt-up' }, '+' + percent(worth))];
      if (at) return h('small', null, at.post ? (at.post === post ? t('在这里') : t`看${stageName(at.post)}`) : t('跑腿中'));
      if (!able(one)) return h('small', null, t('在这里'));
      const more = post ? rules.worth(one).income : rules.worth(one).errand;
      return more ? h('small', { class: 'nt-up' }, '+' + percent(more)) : h('small', null, nameOf(one));
    };
    return win(errand ? t`${errand.name}：派谁？` : t`谁去${stageName(post)}看店？`, close, rows.length ? h('div', { class: 'nt-card ns-choose' }, rows.map(([grade, list]) => h('div', { class: 'ns-choose__row' }, letter(grade), h('div', null, list.map((pile) => {
      const one = best(pile.ones, (each) => Number(good(each))), away = pile.at || !able(one);
      return cell({ ...pile, one }, under(pile, one), () => (pile.at ? (sfx('error'), toast(pile.at.post ? t`正在「${stageName(pile.at.post)}」看店` : t('还在外面跑腿'))) : post ? mind(post, one, seat) : run(errandId, one)), (away ? 'is-off' : '') + (one === top_ ? ' is-best' : ''));
    }))))) : h('div', { class: 'nt-none' }, h('p', null, t('还没有员工'))), { low: true, icon: errand ? clay(THINGS[errand.gives[0][0]]) : h('img', { src: shopPicture(post, shopOf(post)), alt: '' }),
      foot: !save.staff.list.some(able) && main(t('招人'), () => turnTo('draw', { kind: 'staff' })) });
  }

  /** One of them: what he is good for, how he rises, and where he can go. */
  function aboutPart(one) {
    const save = getSave(), own = rules.worth(one), legend = rules.legendOf(one), at = whereOf(one), step = rules.mergeState(save)[one.grade], skill = guard?.canGuard(one) && (!LANE_SHOWN || one.grade >= rules.SS - 1) && plus.guardData?.SKILLS[one.face], sign = one.grade >= rules.SS && plus.guardData?.SIGNS[one.face], gifts = dutyText(one), job = at && !at.post && rules.jobsState(save, on.now(), bag()).find(({ one: who }) => who.id === one.id);
    const tile = (icon, value, words) => h('div', { class: 'nt-card ns-good' }, pic(icon, null), h('b', { class: 'nt-up' }, value), h('small', null, words));
    const go = (picture, name, more, act) => h('button', { class: 'ns-go tk-on', type: 'button', onclick: act }, picture, h('b', null, name), h('small', { class: more.startsWith('+') ? 'nt-up' : '' }, more));
    const shops = venues().filter((id) => { const { staff } = shopOf(id); return staff.ids.length < staff.seats && !rules.twinIn(save, id, one.face); }).map((id) => go(h('img', { src: shopPicture(id, shopOf(id)), alt: '', draggable: 'false' }), t`看${stageName(id)}`, '+' + percent(own.income), () => mind(id, one)));
    const errands = rules.errandsToday(save, on.now(), bag()).filter(({ sent }) => !sent).map((errand) => go(clay(THINGS[errand.gives[0][0]]), short(rules.errandGifts(errand, one)), t`${errand.hours} 小时`, () => run(errand.id, one)));
    const places = [...shops, ...errands];
    const tag = h('span', { class: 'nt-tag ' + (at ? '' : 'is-green') }, at ? (at.post ? t`在「${stageName(at.post)}」看店` : job?.ready ? t('回来了！') : t`还要 ${longTime(job?.left ?? 0)}`) : t('现在有空'));
    // in the look of a game: what he is strong in as a figure with five corners, what he can do as pictures; a tap says more
    const can = (icon, name, words, up = false) => h('button', { class: 'ns-can tk-on', type: 'button', 'aria-label': `${name} ${words}`, onclick: () => { sfx('tap'); explain(el, name, h('p', null, words)); } }, pic(icon, null), h('b', { class: up ? 'nt-up' : '' }, name));
    const cans = () => [can('shop', '+' + percent(own.income), `${t('看店每小时')} +${percent(own.income)}`, true), own.attrs.map((id) => can(attrIcon(id), `+${own.points}`, `${t`头家${ATTRS[id].name}`} +${own.points}`, true)),
      own.hours ? can('clock', `+${own.hours}`, `${t('钱箱多装')} ${t`+${own.hours} 小时`}`, true) : own.errand ? can('e_market', '+' + percent(own.errand), `${t('跑腿多带')} +${percent(own.errand)}`, true) : can('m_brick', percent(own.crate), `${t('建材双份')} ${percent(own.crate)}`, true),
      legend && can(moreIcon('star'), t('店铺技能'), legend.line), skill && can(kindIcon(skill), skill.name, skill.text(skill.by[one.grade] * (1 + rules.starPlus(one.up ?? 0, one.grade)), skill.many?.[one.grade])), sign && can(dishPic(sign.dish), dishName(sign.dish), sign.text), gifts && can(clay('s_boost'), t('外卖上场'), gifts)];
    const figure = () => { const has = guard.attrsOf(one); return radar(ATTR_ORDER.map((id) => ({ id, icon: attrIcon(id), name: ATTRS[id].name, value: has[id], text: Math.floor(has[id]) })), { full: guard.rimOf(one), bend: 0.8, key: 'g' + one.id }); };
    return [
      !legend && h('div', { class: 'ns-one' }, h('span', { class: `ns-one__face nt-g${one.grade}` }, staffIcon(one)),
        h('div', null, h('h2', null, letter(one.grade), !LOOK_SHOWN && plainName(one), padlock(one)), rules.titleOf(one) && h('p', { class: 'ns-one__title' }, rules.titleOf(one)), tag)),
      LOOK_SHOWN && h('div', { class: 'ns-able' + (guard?.canGuard(one) ? '' : ' is-flat') }, guard?.canGuard(one) && figure(), h('div', { class: 'ns-cans' }, cans())),
      !LOOK_SHOWN && legend && h('div', { class: 'nt-card ns-gifts' }, h('p', null, h('small', null, t('店铺技能')), h('b', { class: 'nt-up' }, legend.line)), skill && h('p', null, h('small', null, LOOK_SHOWN ? skill.name : t`守店「${skill.name}」`), h('b', { class: 'nt-up' }, skill.text(skill.by[one.grade] * (1 + rules.starPlus(one.up ?? 0, one.grade)), skill.many?.[one.grade]))),
        sign && h('p', { class: 'ns-sign' }, h('small', null, LOOK_SHOWN ? dishName(sign.dish) : t`拿手菜「${dishName(sign.dish)}」`), h('b', { class: 'nt-up' }, sign.text)),
        gifts && h('p', null, h('small', null, t('外卖上场')), h('b', { class: 'nt-up' }, gifts))),
      !LOOK_SHOWN && h('div', { class: 'ns-goods' + (own.attrs.length > 1 ? ' is-four' : '') }, tile('shop', '+' + percent(own.income), t('看店每小时')), own.attrs.map((id) => tile(attrIcon(id), `+${own.points}`, t`头家${ATTRS[id].name}`)),
        own.hours ? tile('clock', t`+${own.hours} 小时`, t('钱箱多装')) : own.errand ? tile('e_market', '+' + percent(own.errand), t('跑腿多带')) : tile('m_brick', percent(own.crate), t('建材双份'))),
      highPart(one),
      step && h('div', { class: 'nt-card ns-step' }, letter(one.grade), h('i', { class: 'nt-then' }, glyph('next')), letter(one.grade + 1), h('div', null, progress(step.have, step.need, 'is-green is-thin'), h('small', null, t`${GRADES[one.grade].letter} 级 ${step.have}/${step.need} 位`)), btn(t('升级'), { off: !step.have && 'soft', go: () => (step.have ? openRise(one.grade, at ? null : one.face) : toast(t('没有空闲的员工'))), dot: step.ready && t('可以升级') })),
      !at && places.length > 0 && [sub(t('去哪里？'), !LOOK_SHOWN && legend && tag), h('div', { class: 'ns-goes' }, places)],
      legend && at && (LOOK_SHOWN ? h('div', { class: 'nt-card ns-now' }, h('b', null, tag.textContent), at.post && [btn(t('休息'), { go: () => rest(one) }), btn(t('换人'), { go: () => open({ post: at.post, seat: one.id }) })], job?.ready && btn(t('领取'), { kind: 'red', go: () => { over = null; takeBack(job); } })) : h('p', { class: 'ns-at' }, tag)),
      at?.post && !(LOOK_SHOWN && legend) && h('div', { class: 'ns-acts' }, btn(t('休息'), { cls: 'is-big', go: () => rest(one) }), btn(t('换人'), { cls: 'is-big', go: () => open({ post: at.post, seat: one.id }) })),
      job?.ready && !(LOOK_SHOWN && legend) && h('div', { class: 'ns-acts' }, btn(t('领取'), { kind: 'red', cls: 'is-big', go: () => { over = null; takeBack(job); } })),
    ];
  }

  const dishName = (id) => plus.guardData.FOOD[id].name, round = (n) => percent(Math.round(n * 100) / 100);
  /** What he brings to 外卖 by being on duty there (strength.js giftsOf); '' for whoever brings nothing of his own. */
  const dutyText = (one) => { const gift = plus.strength?.giftsOf(one); return gift ? [gift.boss > 0 && t`打 boss +${round(gift.boss)}`, gift.crit > 0 && t`暴击率 +${round(gift.crit)}`, gift.hurt > 0 && t`暴击伤害 +${round(gift.hurt)}`, gift.cut > 0 && t`减伤 ${round(gift.cut)}`].filter(Boolean).join(t('，')) : ''; };
  /** On the page of every S: what he looks like as an SS, and how far it is. */
  function highPart(one) {
    const state = rules.riseState(getSave(), one.id);
    if (!state) return null;
    const { up, stars, material, have, need, ready } = state;
    return h('button', { class: 'nt-card ns-high tk-on', type: 'button', 'aria-label': t('升 SS 级'), onclick: () => { over = { look: one.id, up: true }; sfx('tap'); render(); } },
      h('span', { class: 'ns-high__face' }, staffIcon({ grade: rules.SS, face: one.face })), h('span', { class: 'ns-high__way' }, h('b', null, letter(one.grade), h('i', { class: 'nt-then' }, glyph('next')), letter(rules.SS)),
        h('span', null, h('i', { class: 'is-star' }, glyph('star')), progress(up, stars, 'is-thin'), h('small', { class: up >= stars ? 'nt-up' : '' }, `${Math.min(up, stars)}/${stars}`)), h('span', null, pic(stockIcon(material), null), progress(have, need, 'is-thin is-red'), h('small', { class: have >= need ? 'nt-up' : '' }, `${Math.min(have, need)}/${need}`))),
      h('u', null, glyph('next')), ready && h('i', { class: 'nt-dot' }));
  }
  /** S → SS: what changes, and what it asks. */
  function highWindow(one) {
    const state = rules.riseState(getSave(), one.id), back = () => { over = { look: one.id }; render(); };
    if (!state) return null;
    const { up, stars, material, have, need, coins, keeps } = state, next = { ...one, grade: rules.SS, up: keeps }, now = rules.legendOf(one), then = rules.legendOf(next), a = rules.worth(one), b = rules.worth(next), sign = plus.guardData?.SIGNS[one.face];
    const gifts = dutyText(next), before = dutyText(one), same = now.key === then.key && around(now.line) === around(then.line);
    const skill = plus.guardData?.SKILLS[one.face], fresh = skill && !guard?.canGuard(one), says = (who) => skill.text(skill.by[who.grade] * (1 + rules.starPlus(who.up ?? 0, who.grade)), skill.many?.[who.grade]);
    const row = (icon, words, line, from, to) => h('li', null, pic(icon, null), h('div', null, h('b', null, words), line && h('small', null, line)), LOOK_SHOWN && from && to ? then_(from, to) : [from && [h('span', null, from), h('i', { class: 'nt-then' }, glyph('next'))], to && h('b', { class: 'nt-up' }, to)]);
    const thing = (icon, name, mine, wants) => h('div', { class: mine >= wants ? 'is-there' : '' }, pic(icon, null), h('b', { class: mine >= wants ? 'nt-up' : 'nt-no' }, LOOK_SHOWN && icon === 'coin' ? big(wants) : `${big(mine)}/${big(wants)}`), h('small', null, name));
    const missing = up < stars ? t`先升到 ${stars} 星` : have < need ? t`${rules.MATERIALS[material].name}还差 ${need - have} 个` : null;
    return win(t`${nameOf(one)}升 SS 级`, back, [
      h('div', { class: 'ns-change is-high' }, h('div', null, h('span', { class: 'ns-one__face nt-g4' }, staffIcon(one)), letter(one.grade)), h('i', { class: 'nt-then' }, glyph('next')), h('div', { class: 'is-next' }, h('span', { class: 'ns-one__face nt-g5' }, staffIcon(next)), letter(rules.SS))),
      h('ul', { class: 'nt-card ns-gains' },
        sign && row(dishPic(sign.dish), t`拿手菜「${dishName(sign.dish)}」`, sign.text, null, t('新')),
        fresh ? row('delivery', t`守店「${skill.name}」`, says(next), null, t('新')) : skill && row('delivery', t`守店「${skill.name}」`, says(next)),
        gifts && row(clay('s_boost'), t('外卖上场'), gifts, null, before ? null : t('新')),
        row('shop', t('店铺技能'), same ? around(now.line) : then.line, same && numberIn(now.line), same && numberIn(then.line)),
        row('coin', t('看店每小时'), null, '+' + percent(a.income), '+' + percent(b.income)),
        b.points > a.points && row(attrIcon(b.attrs[0]), b.attrs.map((id) => t`头家${ATTRS[id].name}`).join(' · '), null, `+${a.points}`, `+${b.points}`)),
      h('div', { class: 'ns-asks' }, thing(h('i', { class: 'is-star' }, glyph('star')), t('本人的星'), up, stars), thing(stockIcon(material), rules.MATERIALS[material].name, have, need), thing('coin', t('金币'), getSave().coins, coins)),
      keeps > 0 && h('p', { class: 'ns-keeps' }, t`多出来的星不会浪费：升完就有 ${keeps} 星`),
    ], { low: true, about: () => aboutHigh(one), foot: main(missing ?? t('升 SS'), () => (tooDear(coins) ? null : goHigh(one)), { off: !!missing || dear(coins), cost: !missing && coinTag(coins) }) });
  }
  const dishPic = (id) => dishIcon(data, icons, plainDish(id));
  function goHigh(one) {
    const own = (who) => [rules.worth(who).income, guard?.canGuard?.(who) && guard.powerOf(who)], [income, power] = own(one), res = on.riseStaff(one.id);
    if (!res.ok) { sfx('error'); return; }
    over = { look: one.id, lit: true, fresh: true }; sfx('fever'); render();
    const now = getSave().staff.list.find(({ id }) => id === one.id);
    if (now) { const [more, stronger] = own(now); raised(el, { icon: staffIcon(now), title: t('升到 SS 级'), rows: [[t('等级'), 'S', 'SS'], [t('看店每小时'), `+${percent(income)}`, `+${percent(more)}`], stronger && [t('属性分'), power || 0, stronger]] }); }
    const god = el.querySelector('.ns-god');
    if (!god || prefersLessMotion()) return;
    for (const ms of [480, 760, 1050]) setTimeout(() => god.isConnected && sparks(god, god.querySelector('.ns-god__self'), ['#FFC832', '#E8533A', '#fff'], 1.8), ms);
  }
  const aboutHigh = (one) => { const { twelve, hidden } = rules.RISE, own = rules.isHidden(one) ? hidden : twelve, price = plus.fests?.GOODS.find(({ id }) => id === own.id)?.price; return [
    h('p', null, h('b', null, rules.MATERIALS[own.id].name), own === twelve ? t`：积分商店 ${price} 积分 1 个；外卖每 10 关的大 boss，第一次打赢送 ${plus.guardData.TOKENS} 个。` : t`：积分商店 ${price} 积分 1 个；第三大关起打赢大客人，有机会掉。`),
    h('p', null, t`星和本人都不会用掉：S 级 5 星以上的星，升完换成 SS 的星（6、7 星 = 1 星，8 星 = 2 星，9、10 星 = 3 星）。`),
    h('p', null, t('SS 级最高 5 星，每颗星所有能力加 10%。3 星有自己的特效，5 星换自己的衣服。')),
    h('p', null, t('外卖每场最多带 1 位 SS 级的技能，拿手菜要带上他才有。他一上场，全部员工的加成也更高：最多算 3 位 SS。'))]; };

  /** A few of one grade become one of the next: who rises, who goes for it, what else it asks. */
  function openRise(grade, who = null) {
    const people = rules.risers(getSave(), grade);
    open({ rise: grade, face: people.some(({ face: one }) => one === who) ? who : people[0]?.face ?? null, picked: [] });
  }
  function riseWindow() {
    const save = getSave(), { rise: grade, face: who } = over, steps = rules.mergeState(save), { need, same, nest, have, joker: cards, coins } = steps[grade], people = rules.risers(save, grade);
    const change = (more) => { Object.assign(over, more); sfx('tap'); render(); }, up = grade + 1;
    const tabs = h('nav', { class: 'nt-seg ns-tabs' }, steps.map((step) => h('button', { class: 'tk-on' + (step.grade === grade ? ' is-on' : ''), type: 'button', 'aria-label': t`${GRADES[step.grade].letter} 升 ${GRADES[step.grade + 1].letter}`, onclick: () => step.grade !== grade && openRise(step.grade) }, letter(step.grade), h('i', { class: 'nt-then' }, '›'), letter(step.grade + 1), step.ready && step.grade !== grade && h('i', { class: 'nt-dot' }))));
    const title = [t('谁升级？')], shown = who === null ? null : { grade, face: who };
    // the 小丑卡 comes along by itself where somebody is missing without it; from then on it is as the player taps it
    const byCard = !!same && shown && cards > 0 && (over.card ?? (!rules.party(save, grade, who, over.picked).full && rules.party(save, grade, who, over.picked, true).full));
    const party = same && shown ? rules.party(save, grade, who, over.picked, byCard, over.lead) : null;
    const given = same ? [] : [...rules.spareStaff(getSave()).filter((one) => one.grade === grade)].sort((a, b) => (b.face === who) - (a.face === who)).slice(0, need), lead = party ? party.alike[0] : given[0];
    const next = shown && { ...lead, grade: up, face: who }, legend = next && rules.legendOf(next), enough = !nest || nest.have >= nest.need, ready = !!shown && enough && (same ? party.full : have >= need);
    const picture = (one, more, words, cls = '') => h('div', { class: cls }, h('span', { class: `ns-one__face nt-g${one.grade}` }, staffIcon(one)), h('b', null, LOOK_SHOWN ? nameOf(one) : plainName(one)), h('small', { class: more ? 'nt-up' : '' }, words));
    // another one instead of this one: the next in the row who does not go yet
    const swap = (at) => {
      const from = party.pool.indexOf(party.any[at]), other = [...party.pool.slice(from + 1), ...party.pool.slice(0, from)].find((one) => !party.any.includes(one));
      if (!other) { sfx('error'); return; }
      change({ picked: party.any.map((one, i) => (i === at ? other.id : one.id)) });
    };
    const card = () => h('button', { class: 'tk-on ns-joker', type: 'button', 'aria-label': t('小丑卡，点一下收回'), onclick: () => change({ card: false }) }, stockIcon('jokerA'));
    const seat = (one, go, label) => (one ? (go ? h('button', { class: 'tk-on', type: 'button', 'aria-label': t`${label}：${plainName(one)}，点一下换人`, onclick: go }, face(one, { size: 36 })) : face(one, { size: 36 })) : h('i', { class: 'ns-miss' }));
    const turnLead = party?.own.length > 1 && (() => change({ lead: party.own[(party.own.indexOf(party.alike[0]) + 1) % party.own.length].id }));
    return win(title, close, [
      tabs,
      shown ? [
        LOOK_SHOWN ? [h('div', { class: 'nt-card ns-change' }, picture({ ...lead, grade, face: who }, false, ''), h('i', { class: 'nt-then' }), picture(next, true, '', 'is-next')),
          h('div', { class: 'nt-card ns-raises' }, raise(t('看店收入'), `+${percent(GRADES[grade].income)}`, `+${percent(GRADES[up].income)}`), up >= 2 && same && ATTRS[next.attr] && raise(t`头家${ATTRS[next.attr].name}`, `+${GRADES[grade].points}`, `+${GRADES[up].points}`)), legend && h('p', { class: 'ns-one__gift' }, legend.line)]
        : [h('div', { class: 'nt-card ns-change' }, picture({ ...lead, grade, face: who }, false, t`看店 +${percent(GRADES[grade].income)}`), h('i', { class: 'nt-then' }, glyph('next')), picture(next, true, t`看店 +${percent(GRADES[up].income)}`, 'is-next')),
        legend ? h('p', { class: 'ns-one__gift' }, legend.line) : next.grade >= 2 && same && h('p', { class: 'ns-one__gift' }, attrIcon(next.attr), t`头家${ATTRS[next.attr].name} +${GRADES[up].points}`)],
        ...((rows) => (LOOK_SHOWN ? [rows[2], rows[3], rows[0], rows[1]] : rows))([sub(t('选谁')),
        h('div', { class: 'ns-cells' }, people.map(({ face: each, ones }) => h('button', { class: 'ns-cell tk-on', type: 'button', 'aria-pressed': String(each === who), 'aria-label': plainName(ones[0]), onclick: () => { delete over.card; delete over.lead; change({ face: each, picked: [] }); } }, face(ones[0], { count: ones.length, cls: each === who ? 'is-picked' : '' }), same && h('small', { class: ones.length < same.need ? 'nt-no' : 'nt-up' }, `${Math.min(ones.length, same.need)}/${same.need}`)))),
        h('div', { class: 'nt-hd' }, h('h2', null, t`用掉 ${need} 位 ${GRADES[grade].letter}`), h('i', { class: 'nt-gap' }), h('span', null, h('b', { class: have < need ? 'nt-no' : '' }, `${Math.min(have, need)}/${need}`))),
        same ? h('div', { class: 'ns-party' }, h('div', null, Array.from({ length: same.need }, (_, i) => (party.joker === 'same' && i === party.alike.length ? card() : seat(party.alike[i], !i && turnLead, t('自己')))), h('small', null, t('一样的'))),
          h('div', null, Array.from({ length: need - same.need }, (_, i) => (party.joker === 'any' && i === need - same.need - 1 ? card() : seat(party.any[i], () => swap(i), t('随意')))), h('small', null, t('随意'))),
          LOOK_SHOWN && nest && h('div', { class: 'is-thing' }, h('span', { class: enough ? '' : 'is-short' }, stockIcon('nest'), h('b', null, `${nest.have}/${nest.need}`)), h('small', null, t('燕窝'))),
          LOOK_SHOWN && nest && cards !== null && h('div', { class: 'is-thing' }, h('button', { class: 'tk-on' + (byCard ? ' is-on' : ''), type: 'button', disabled: !cards, 'aria-label': t('小丑卡'), 'aria-pressed': String(!!byCard), onclick: () => change({ card: !byCard }) }, stockIcon('jokerA'), h('b', null, String(cards))), h('small', null, t('小丑卡'))))
          : h('div', { class: 'ns-ten' }, Array.from({ length: need }, (_, i) => seat(given[i])))]),
        !LOOK_SHOWN && nest && h('div', { class: 'ns-extra' }, h('span', { class: 'nt-pill' }, pic(stockIcon('nest'), null), t('燕窝'), h('b', { class: enough ? 'nt-up' : 'nt-no' }, `${nest.have}/${nest.need}`)),
          cards !== null && h('button', { class: 'nt-pill tk-on' + (byCard ? ' is-on' : ''), type: 'button', disabled: !cards, 'aria-pressed': String(!!byCard), onclick: () => change({ card: !byCard }) }, pic(stockIcon('jokerA'), null), t('小丑卡'), h('b', null, byCard ? `1/${cards}` : `×${cards}`))),
      ] : h('div', { class: 'nt-none' }, t`没有空闲的 ${GRADES[grade].letter} 级员工`)],
      { low: true, cls: LOOK_SHOWN ? 'is-tall' : '', about: aboutRise, foot: main(!LOOK_SHOWN || ready || !shown ? t('升级') : !enough ? t`还差 ${nest.need - nest.have} 碗燕窝` : t('人数不够'), () => (tooDear(coins) ? null : rise(grade, who, party, byCard)), { off: !ready || dear(coins), cost: coins > 0 && coinTag(coins) }) });
  }
  /* ------------------------------------------------------------ 升星 of an S */
  const starRow = (up, next = false, most = rules.STARS.most) => h('span', { class: 'ns-stars', role: 'img', 'aria-label': t`${up} 星` }, Array.from({ length: most }, (_, i) => h('i', { class: i < up ? 'is-on' : next && i === up ? 'is-next' : '' }, glyph('star'))));
  /** The S in the house, each once, the one with the most stars (whoever is looked at in his place): what the arrows turn through. */
  function godsNow(id) {
    const all = getSave().staff.list.filter((one) => rules.legendOf(one)), shown = all.find((one) => one.id === id), faces = [...new Set(all.map(({ face: who }) => who))].sort((a, b) => a - b);
    return faces.map((who) => (shown?.face === who ? shown : best(all.filter((one) => one.face === who), (one) => (one.up ?? 0) + (whereOf(one) ? 0.5 : 0))));
  }
  const numberIn = (line) => line.match(/[+−]?\d[\d.]*\s?%?/g)?.at(-1).trim() ?? line, around = (line) => line.replace(numberIn(line), '').replace(/\s+/g, ' ').trim();
  const padlock = (one) => h('button', { class: 'ns-lock tk-on' + (one.lock ? ' is-on' : ''), type: 'button', 'aria-pressed': String(!!one.lock), 'aria-label': one.lock ? t('已锁住，点一下解锁') : t('锁住，不会被用掉'), onclick: () => { on.lockStaff(one.id, !one.lock); sfx('tap'); render(); toast(one.lock ? t('锁住了，升级和升星都不会用掉') : t('解锁了')); } }, glyph('lock'));
  /** One S on a page of his own: himself large, below what he does, or how his next star comes. */
  function godPage(one) {
    const gods = godsNow(one.id), at = gods.indexOf(one), { up = 0 } = one, star = !!over.star, state = rules.starState(getSave(), one.id, over.picks), most = !state.need, next = { ...one, up: up + 1 }, lit = over.lit;
    const turn = (step) => open({ [star ? 'star' : 'look']: gods[(at + step + gods.length) % gods.length].id });
    const arrow = (step, name) => gods.length > 1 && h('button', { class: `ns-turn tk-on ${step < 0 ? 'is-left' : 'is-right'}`, type: 'button', 'aria-label': name, onclick: () => turn(step) }, glyph(step < 0 ? 'back' : 'next'));
    const power = guard?.canGuard(one) && guard.powerOf(one), arrowTo = () => h('i', { class: 'nt-then' }, glyph('next')), empty = state.seats.some(({ who, card }) => !who && !card);
    const high = one.grade >= rules.SS, { most: tops, glow } = rules.starsOf(one.grade);
    return h('div', { class: 'ns-god' + (high ? ' is-ss' : '') + (high && up >= glow ? ' is-glow' : '') + (lit ? ' is-shine' + (most ? ' is-most' : '') : '') },
      h('div', { class: 'ns-god__stage' }, h('i', { class: 'ns-god__rays' }), h('i', { class: 'ns-god__ring' }), h('i', { class: 'ns-god__wave' }), high && up >= glow && h('i', { class: 'ns-god__glow', style: { '--c': LIGHTS[one.face] } }, Array.from({ length: 12 }, (_, i) => h('b', { style: { '--i': String(i) } }))),
        h('i', { class: 'ns-god__self', role: 'img', 'aria-label': nameOf(one), style: staffLarge(one) }),
        arrow(-1, t('上一位')), arrow(1, t('下一位'))),
      h('div', { class: 'ns-god__sheet' },
        h('div', { class: 'ns-god__name' }, letter(one.grade), h('h2', null, nameOf(one)), !LOOK_SHOWN && plainName(one) !== nameOf(one) && h('small', null, plainName(one)), padlock(one)), starRow(up, star && !most, tops),
        h('p', { class: 'ns-god__line' }, star && !most ? !LOOK_SHOWN && [h('span', null, t`${up} 星`), arrowTo(), h('b', { class: 'is-gold' }, t`${up + 1} 星`)] : most ? h('b', { class: 'is-gold' }, t('已满星')) : null,
          power && h('span', { class: 'ns-power' }, t('属性分'), h('b', null, String(power)), star && !most && [arrowTo(), h('b', { class: 'nt-up' }, String(guard.powerOf(next)))])),
        h('div', { class: 'nt-in-win' }, star ? starPart(one, state) : aboutPart(one)),
        h('div', { class: 'nt-foot' }, !star ? main(most ? t('已满星') : t('升星'), () => open({ star: one.id }), { off: most, dot: !most && rules.starReady(getSave(), one.id) })
          : most ? main(t('返回员工'), close) : empty ? main(t('一键放入'), () => fill(one, state)) : main(t`升至 ${up + 1} 星`, () => { over = { ...over, lit: false, sure: true }; sfx('tap'); render(); }, LOOK_SHOWN ? { off: dear(state.coins), cost: coinTag(state.coins) } : {}))),
      goBack(close, { label: t('关闭'), icon: 'cross' }),
      star && over.seat !== undefined && !most && pickWindow(one, state), star && over.sure && state.full && sureWindow(one, state), over.up && highWindow(one));
  }
  const picksNow = (state) => state.seats.map(({ who, card }) => (card ? 'card' : who?.id ?? null));
  const lay = (picks, more = {}) => { over = { star: over.star, picks, ...more }; sfx('tap'); render(); };
  /** One tap for all the empty places; who has to be put in on purpose is said. */
  function fill(one, state) {
    const picks = rules.starFill(getSave(), one.id, picksNow(state)), after = rules.starState(getSave(), one.id, picks), left = after.seats.filter(({ who, card }) => !who && !card);
    lay(picks);
    if (!left.length) return;
    const chosen = new Set(picks), spare = after.others.some(({ one: who, why }) => !why && !chosen.has(who.id) && left.some(({ same }) => !same || who.face === one.face)) || (after.cards > 0 && !chosen.has('card'));
    sfx('error'); toast(spare ? t('最后一张、本体和小丑卡要自己点选') : t`还缺 ${left.length} 位 S`);
  }
  /** What the next star brings, and the places for those who go for it. */
  function starPart(one, state) {
    const { need, up, seats, cards, most } = state, { grade } = one, high = grade >= rules.SS, now = rules.legendOf(one), then = rules.legendOf({ ...one, up: Math.min(most, up + 1) }), skill = guard?.canGuard(one) && plus.guardData?.SKILLS[one.face], sign = high && plus.guardData?.SIGNS[one.face], plusNow = `+${percent(rules.starPlus(up, grade))}`, plusThen = `+${percent(rules.starPlus(up + 1, grade))}`, { glow, robe } = rules.starsOf(grade), gift = !need ? null : up + 1 === glow ? t('自己的特效') : up + 1 === robe ? t('自己的衣服') : null;
    // what is counted in whole ones does not grow with every star: then it says with which one
    const later = now.by >= 1 && now.by === then.by && need ? Array.from({ length: most - up }, (_, i) => up + 1 + i).find((n) => rules.legendOf({ ...one, up: n }).by > now.by) : null;
    const row = (icon, words, line, from, to) => h('div', { class: 'ns-more' }, pic(icon, 'ns-more__icon'), h('div', null, h('b', null, words), h('small', null, line)), LOOK_SHOWN && need && from ? then_(from, to) : [need && from && [h('span', null, from), h('i', { class: 'nt-then' }, glyph('next'))], h('b', { class: 'nt-up' }, need ? to : from ?? to)]);
    const card = h('div', { class: 'nt-card ns-mores' },
      now.by >= 1 ? row('shop', t('店铺技能'), around(now.line), later ? null : numberIn(now.line), later ? t`${later} 星再加` : numberIn(then.line)) : LOOK_SHOWN ? row('shop', t('店铺技能'), around(now.line), numberIn(now.line), numberIn(then.line)) : row('shop', t('店铺技能'), now.line, plusNow, plusThen),
      skill && row('delivery', t('守店技能'), skill.name, plusNow, plusThen), sign && row(dishPic(sign.dish), t('拿手菜'), dishName(sign.dish), plusNow, plusThen),
      gift && h('div', { class: 'ns-more is-gift' }, pic(h('i', { class: 'is-star' }, glyph('star')), 'ns-more__icon'), h('div', null, h('b', null, t`${up + 1} 星送${gift}`))));
    if (!need) return [card, h('div', { class: 'nt-card ns-full' }, glyph('star'), h('b', null, t('能力都加到顶了')))];
    const picks = picksNow(state), at = picks.indexOf('card'), taken = picks.filter((pick) => pick !== null).length, without = (k) => picks.map((pick, i) => (i === k ? null : pick));
    const useCard = () => { const free = picks.indexOf(null); lay(picks.map((pick, i) => (i === (free >= 0 ? free : need.same ? need.same - 1 : 0) ? 'card' : pick))); };
    const seat = ({ same, who, card: byCard }, i) => h('button', { class: 'ns-seat tk-on' + (who || byCard ? ' is-in' : ''), type: 'button', 'aria-label': (same ? t('同名 S') : t('任意 S')) + (who ? `：${nameOf(who)}` : byCard ? `：${t('小丑卡')}` : ''), onclick: () => lay(picks, { seat: i }) }, byCard ? stockIcon('jokerS') : who ? staffIcon(who) : [same && h('i', { class: 'is-shade' }, staffIcon(one)), h('i', { class: 'nt-plus' })]);
    const group = (from, count, words, cls) => count > 0 && h('div', { class: 'ns-group ' + cls, style: { 'flex-grow': String(count) } }, h('small', null, words), h('div', null, seats.slice(from, from + count).map((own, i) => seat(own, from + i))));
    return [card, h('div', { class: 'nt-card ns-stuff' },
      h('div', { class: 'ns-stuff__top' }, h('b', null, t('升星材料')), h('span', { class: taken === seats.length ? 'nt-up' : '' }, `${taken} / ${seats.length}`), info(t('升星'), () => aboutStars(grade)), h('i', { class: 'nt-gap' }), taken > 0 && h('button', { class: 'ns-clear tk-on', type: 'button', onclick: () => lay([]) }, t('清空'))),
      h('div', { class: 'ns-groups' }, group(0, need.same, t`同名 S × ${need.same}`, 'is-same'), group(need.same, need.any, t`任意 S × ${need.any}`, '')),
      (cards > 0 || at >= 0) && h('button', { class: 'ns-usecard tk-on', type: 'button', onclick: () => (at >= 0 ? lay(without(at)) : useCard()) }, stockIcon('jokerS'), h('span', null, at >= 0 ? t('已使用 1 张小丑卡') : t`小丑卡可替 1 张（有 ${cards}）`), h('b', null, at >= 0 ? t('取回') : t('使用'), at < 0 && glyph('next'))))];
  }
  const WHY = { post: () => t('看店中'), job: () => t('派工中'), up: () => t('有星'), lock: () => t('锁住了') };
  /** Who goes into this place: everybody there is of that grade, one of each person, and why somebody can not. */
  function pickWindow(one, state) {
    const k = over.seat, { same, who, card } = state.seats[k], picks = picksNow(state), put = (pick) => lay(picks.map((own, i) => (i === k ? pick : own === pick ? null : own)));
    const people = new Map();
    for (const other of state.others) if (!same || other.one.face === one.face) people.set(other.one.face, [...(people.get(other.one.face) ?? []), other]);
    const cells = [...people.values()].map((all) => {
      const free = all.filter(({ one: other, why }) => !why && !picks.includes(other.id)).map(({ one: other }) => other).sort((a, b) => (a.gx ?? 0) - (b.gx ?? 0)), here = all.find(({ one: other }) => other.id === who?.id)?.one, shown = here ?? free[0] ?? all[0].one, off = !here && !free.length;
      return { rank: here ? 1e3 : free.length, node: h('button', { class: 'ns-cell tk-on' + (here ? ' is-here' : '') + (off ? ' is-off' : ''), type: 'button', disabled: off, 'aria-label': nameOf(shown), onclick: () => put(here ? null : free[0].id) }, face(shown, { size: 46 }), h('small', null, off ? (WHY[all.find(({ why }) => why)?.why]?.() ?? t('已放入')) : nameOf(shown)), h('u', { class: here ? 'is-on' : '' }, here ? '✓' : free.length)) };
    }).sort((a, b) => b.rank - a.rank).map(({ node }) => node);
    if (state.cards > 0) cells.push(h('button', { class: 'ns-cell tk-on' + (card ? ' is-here' : ''), type: 'button', onclick: () => put(card ? null : 'card') }, h('span', { class: 'ns-jok' }, stockIcon('jokerS')), h('small', null, t('小丑卡')), h('u', { class: card ? 'is-on' : '' }, card ? '✓' : state.cards)));
    return win(same ? t`选同名的 ${nameOf(one)}` : t('选任意 S'), () => lay(picks), cells.length ? h('div', { class: 'ns-cells ns-picks' }, cells) : h('div', { class: 'nt-none' }, t`没有别的 ${nameOf(one)}`),
      { low: true, foot: (who || card) && main(t('拿出来'), () => put(null)) });
  }
  /** Once more before they go: who, how many, and that they do not come back. */
  function sureWindow(one, state) {
    const next = state.up + 1, people = new Map(), power = guard?.canGuard(one) && ((who) => guard.powerOf(who));
    for (const { who } of state.seats) if (who) people.set(who.face, [...(people.get(who.face) ?? []), who]);
    const cards = state.seats.filter(({ card }) => card).length, gone = state.seats.length - cards;
    return win(t('确认升星'), () => lay(picksNow(state)), h('div', { class: 'ns-sure' },
      LOOK_SHOWN ? [h('div', { class: 'ns-sure__stars' }, h('i', null, String(state.up)), h('i', { class: 'nt-then' }), h('i', { class: 'is-next' }, String(next))), power && h('div', { class: 'nt-card ns-raises' }, raise(t('属性分'), String(power(one)), String(power({ ...one, up: next }))))] : h('p', { class: 'ns-sure__up' }, `${nameOf(one)} `, t`${state.up} 星`, h('i', { class: 'nt-then' }, glyph('next')), h('b', null, t`${next} 星`)),
      h('p', null, h('b', null, cards ? (gone ? t`会用掉 ${gone} 位 S 和 1 张小丑卡` : t('会用掉 1 张小丑卡')) : t`会用掉 ${gone} 位 S`)),
      h('div', { class: 'ns-cells' }, [...people.values()].map((all) => h('span', { class: 'ns-cell' }, face(all[0], { size: 46 }), h('small', null, `${nameOf(all[0])} ×${all.length}`))), cards > 0 && h('span', { class: 'ns-cell' }, h('span', { class: 'ns-jok' }, stockIcon('jokerS')), h('small', null, `${t('小丑卡')} ×1`))),
      h('p', { class: 'nt-no' }, t('用掉后拿不回来'))), { low: true, foot: main(t('确认升星'), () => (tooDear(state.coins) ? null : starUp(one, state)), { off: dear(state.coins), cost: coinTag(state.coins) }) });
  }
  /** It happens: those who go fly to him as light, he jumps, the star falls into its place, the numbers run up. One second and a half. */
  function starUp(one, state) {
    const still = prefersLessMotion(), old = still ? [] : [...el.querySelectorAll('.ns-seat.is-in')].map((seat) => ({ box: seat.getBoundingClientRect(), picture: seat.firstElementChild.cloneNode(true) }));
    const res = on.starStaff(one.id, picksNow(state));
    if (!res.ok) { sfx('error'); over = { star: one.id }; render(); return; }
    over = { star: one.id, picks: [], lit: true }; sfx('buy'); render();
    const god = el.querySelector('.ns-god'), self = god.querySelector('.ns-god__self').getBoundingClientRect(), area = god.getBoundingClientRect(), k = seenAs(god), up = res.one.up, star = god.querySelectorAll('.ns-stars i')[up - 1];
    const shown = () => raised(el, { icon: staffIcon(res.one), title: t('升星成功'), rows: [[t('星'), up - 1, up], [t('加成'), `+${percent(rules.starPlus(up - 1, one.grade))}`, `+${percent(rules.starPlus(up, one.grade))}`], guard?.canGuard?.(one) && [t('属性分'), guard.powerOf({ ...res.one, up: up - 1 }), guard.powerOf(res.one)]] });
    if (still) { sfx('fever'); shown(); return; }
    old.forEach(({ box, picture }, i) => {
      const fly = h('i', { class: 'ns-fly', style: { left: `${(box.left - area.left) / k}px`, top: `${(box.top - area.top) / k}px`, width: `${box.width / k}px`, height: `${box.height / k}px` } }, picture), x = (self.left + self.width / 2 - box.left - box.width / 2) / k, y = (self.top + self.height * 0.6 - box.top - box.height / 2) / k;
      god.append(fly);
      fly.animate([{ translate: '0 0', scale: 1 }, { translate: `${x * 0.25}px ${y * 0.35 - 30}px`, scale: 0.9, offset: 0.4 }, { translate: `${x}px ${y}px`, scale: 0.25, opacity: 0.4 }], { duration: 440, delay: i * 45, easing: 'ease-in', fill: 'both' }).onfinish = () => fly.remove();
    });
    const later = (ms, what) => setTimeout(() => god.isConnected && what(), ms);
    later(620, () => { sfx('fever'); sparks(god, god.querySelector('.ns-god__self'), undefined, 1.7); });
    later(900, () => sparks(god, star, undefined, 0.8)); later(1500, shown);
    // the numbers run from what they were to what they are
    const rows = [...god.querySelectorAll('.ns-more')].map((row) => row.querySelector(':scope > span') ?? row.querySelector(':scope > .nt-up')), before = rules.starPlus(up - 1, one.grade) * 100, after = rules.starPlus(up, one.grade) * 100;
    const power = god.querySelector('.ns-power > b'), from = power && guard.powerOf({ ...res.one, up: up - 1 }), to = power && Number(power.textContent), run = rows.filter((node) => node?.textContent === `+${percent(rules.starPlus(up, one.grade))}`), began = performance.now() + 850;
    const count = (now) => {
      if (!god.isConnected) return;
      const part = Math.min(1, Math.max(0, (now - began) / 550));
      for (const node of run) { node.textContent = `+${Math.round(before + (after - before) * part)}%`; node.classList.toggle('is-up', part < 1); }
      if (power) { power.textContent = String(Math.round(from + (to - from) * part)); power.classList.toggle('is-up', part < 1); }
      if (part < 1) requestAnimationFrame(count);
    };
    count(performance.now());
    if (up >= rules.starsOf(one.grade).most) for (const [ms, sel] of [[1000, '.ns-turn.is-left'], [1150, '.ns-turn.is-right'], [1300, '.ns-god__self']]) later(ms, () => sparks(god, god.querySelector(sel) ?? star, ['#FFC832', '#E8533A', '#3FB27F', '#8654BC'], 1.6));
  }
  const aboutStars = (grade) => (grade >= rules.SS ? [
    h('p', null, t('SS 级最高 5 星，用 S 级员工来升，哪一位都可以。每颗星所有能力加 10%。')),
    h('ul', null, rules.HIGH_STARS.steps.map(({ any }, i) => h('li', null, h('b', null, t`${i + 1} 星`), h('span', null, t`任意 ${any}` + (i + 1 === rules.HIGH_STARS.glow ? t('，送自己的特效') : !ONE_SHOWN && i + 1 === rules.HIGH_STARS.robe ? t('，送自己的衣服') : '')), h('span', { class: 'nt-up' }, `+${percent(rules.starPlus(i + 1, grade))}`)))),
    h('p', null, t('看店中、派工中、有星和锁住的不会用到。')),
  ] : [
    h('p', null, t('S 级最高 10 星，越往上要的人越多。店铺技能和外卖守店的技能一起加强。')),
    h('ul', null, rules.STARS.steps.map(({ same, any }, i) => h('li', null, h('b', null, t`${i + 1} 星`), h('span', null, same ? t`同名 ${same} + 任意 ${any}` : t`任意 ${any}`), h('span', { class: 'nt-up' }, `+${percent(rules.starPlus(i + 1))}`)))),
    h('p', null, t('「同名」要同一位 S，「任意」哪一位 S 都可以。看店中、派工中、有星和锁住的不会用到。')),
    h('p', null, t('一键放入先用重复最多的，每位留下最后一张，本体也留给后面的星。')),
    h('p', null, h('b', null, t('S 级小丑卡')), t('：每次顶 1 张，同名也可以。守店第 50 关和第 100 关第一次守住就送。')),
  ]);

  /** Says how many coins are missing; false: there are enough. */
  const lacks = (coins) => LOOK_SHOWN && coins > getSave().coins, dear = (coins) => lacks(coins) && 'soft', coinTag = (coins) => { const tag = costTag('coin', big(coins)); if (lacks(coins)) tag.querySelector('b').className = 'nt-no'; return tag; };
  const tooDear = (coins) => { const missing = coins - getSave().coins; if (missing > 0) { sfx('error'); toast(lacks('coins', missing, t`金币不够，还差 ${big(missing)}`)); } return missing > 0; };
  function rise(grade, who, party, card) {
    const res = on.mergeStaff(grade, who, party ? party.any.map(({ id }) => id) : [], card, over?.lead);
    if (!res.ok) { sfx('error'); return; }
    over = { born: res.one };
    sfx(res.one.grade >= 3 ? 'fever' : 'star');
    render();
  }
  /** Who came out of it. */
  function bornWindow(one) {
    const legend = rules.legendOf(one), steps = rules.mergeState(getSave());
    return win(null, close, h('div', { class: `ns-born nt-g${one.grade}` }, h('i', { class: 'ns-born__rays' }), h('span', { class: `ns-one__face nt-g${one.grade}` }, staffIcon(one)), LOOK_SHOWN && one.grade > 0 && [h('i', { class: 'ns-born__was', 'aria-hidden': 'true' }, h('span', { class: 'ns-one__face', style: { '--src': `var(--k-grade-g${one.grade - 1})` } }, staffIcon({ ...one, grade: one.grade - 1 }))), h('i', { class: 'ns-born__ring', 'aria-hidden': 'true' })], h('h2', null, letter(one.grade), nameOf(one)), LOOK_SHOWN && one.grade > 0 ? h('div', { class: 'nt-card ns-raises' }, raise(t('看店收入'), `+${percent(GRADES[one.grade - 1].income)}`, `+${percent(GRADES[one.grade].income)}`), one.grade >= 2 && ATTRS[one.attr] && raise(t`头家${ATTRS[one.attr].name}`, `+${GRADES[one.grade - 1].points}`, `+${GRADES[one.grade].points}`), legend && h('p', { class: 'ns-born__line' }, legend.line)) : h('p', { class: 'nt-up' }, legend ? legend.line : t`看店 +${percent(GRADES[one.grade].income)}`),
      h('div', { class: 'ns-acts' }, steps[one.grade - 1]?.ready && btn(t('再升一位'), { cls: 'is-big', go: () => openRise(one.grade - 1) }), btn(t('好'), { kind: 'red', cls: 'is-big', go: close }))), { wide: LOOK_SHOWN ? 330 : 280 });
  }

  /* --------------------------------------------------------- what 「！」 says */
  const about = () => [
    h('p', null, t('员工看店，那间店每小时赚得更多。B 级师傅起还加头家的属性。')), h('p', null, t('同一间店不能放同一个人物，等级不同也不行。')),
    h('ul', null, GRADES.slice(0, SS_SHOWN ? rules.SS + 1 : rules.SS).map(({ income, points }, grade) => h('li', null, letter(grade), h('b', null, gradeName(grade)), h('span', null, `+${percent(income)}` + (points ? t`，属性 +${points}` : ''))))),
    h('p', null, t('每件差事一天一次，明天换新的。派出去的员工要到回来才有空。')),
    h('p', null, btn(t('S 级厨神的能力'), { go: () => explain(el, gradeName(rules.LEGEND_FROM), legendList()) })),
  ];
  function legendList() {
    const save = getSave(), mine = new Map();
    for (const one of save.staff.list) if (rules.legendOf(one) && !((mine.get(one.face)?.grade ?? 0) >= one.grade)) mine.set(one.face, one);
    const row = (who, more) => { const own = mine.get(who), one = own ?? { grade: rules.LEGEND_FROM, face: who }, { line } = rules.legendOf(one), title = nameOf(one); return h('li', { class: own ? '' : 'is-missing' }, face(one, { size: 34, cls: !own && who >= rules.HIDDEN.from ? 'is-secret' : '' }), h('b', null, title), h('span', null, line, !own && more)); };
    const all = Array.from({ length: rules.FACES }, (_, who) => who), price = plus.fests?.GOODS.find(({ id }) => id === 'hidden')?.price;
    return [h('p', null, t('每位有自己的能力，拥有就生效，不用看店。同一位只算一次。')), h('ul', null, all.filter((who) => who < rules.HIDDEN.from).map((who) => row(who))),
      SS_SHOWN && [h('p', null, h('b', null, t('隐藏员工')), t`：抽卡抽不到。积分商店 ${price} 积分随机 1 位。`), h('ul', null, all.filter((who) => who >= rules.HIDDEN.from).map((who) => row(who, who === plus.guardData?.COMES.face && comesPart())))]];
  }
  /** 辣椒佬 comes by himself: how far that is. */
  function comesPart() {
    const { stage, fry, best: long, came } = guard.comesState(getSave());
    return !came && h('em', { class: 'ns-comes' }, [[t`外卖第 ${stage[1]} 关 boss`, stage], [t`小炒 ${fry[1]} 份`, fry], [t`连击 ${long[1]}`, long]].map(([words, [have, need]]) => h('i', { class: have >= need ? 'nt-up' : '' }, `${words} ${have}/${need}`)));
  }
  const aboutRise = () => [h('p', null, t('同一级的空闲员工，够数就合成 1 位高一级的。看店和派工中的不会用到。')),
    [2, 3].map((grade) => h('p', null, t`升 ${GRADES[grade + 1].letter} 级：自己 + ${rules.MERGE.same[grade] - 1} 位一样的 + ${rules.MERGE.people[grade] - rules.MERGE.same[grade]} 位随意的。`)),
    h('p', null, t('「一样」是同一级的同一位员工。随意的那几位，点一下可以换人。')), h('p', null, t('升 A 级和 S 级还要燕窝：派工「去燕屋采燕窝」和每周最后一个宝箱才有。')),
    h('p', null, h('b', null, t('A 级小丑卡')), t('：升 S 级时可以当任何一位 A 级员工，每次最多用 1 张。一个大关的星星全部拿满，就送 1 张。'))];

  // errands under way count down; when one is back the page shows it
  everySecond(el, () => {
    if (!clocks.length) return;
    if (clocks.some(({ job }) => job.left - 1 <= 0)) { render(); return; }
    for (const { el: text, job } of clocks) { job.left = Math.max(0, job.left - 1); text.textContent = clockText(job.left); }
  });
  return { staff: { el, render, closed() { over = null; asked = null; } } };
}
