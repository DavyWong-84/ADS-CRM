// 员工 on one page (rules: game/staff.js): 看店 (the shops that trade and who minds them), 跑腿 (today's errands), 我的员工
// (everybody, best first, the same ones on one pile), and what can rise. An empty place is a 「+」: a tap asks who; a tap on
// somebody shows what he is good for and where he can go. One tap sends him, both ways round.
import { h, glyph } from './dom.js';
import { page, top, coinPill, btn, main, win, heading, progress, face, plus as emptySeat, letter, info, pic, explain } from './neat.js';
import { staffIcon, stockIcon, attrIcon, amaIcon } from './lifeicons.js';
import { big, clay, everySecond, clockText, longTime } from './lifeparts.js';
import { builtStageIds } from './venues.js';
import { shopPicture } from './townplan.js';
import { t } from '../lang/lang.js';

const percent = (share) => `${Math.round(share * 1000) / 10}%`;
const THINGS = { brick: 'm_brick', wood: 'm_wood', tile: 'm_tile', neon: 'm_neon', nest: 'e_nest', shards: 'shard', coins: 'coin', stamina: 'bolt' };

export function createStaff({ data, on, plus, getSave, show, toast, sfx, dock, turnTo }) {
  const grandma = plus.grandma, rules = plus.staff, { GRADES, PERKS, MATERIALS } = rules, ATTRS = plus.hero.ATTRS;
  const shopOf = (stageId) => plus.business.shopState(getSave(), stageId, on.now());
  const venues = () => builtStageIds(data).filter((id) => shopOf(id)), stageName = (id) => data.STAGES[id].name;
  const bag = () => plus.collection.drawPrice(getSave(), data);
  const plainName = (one) => rules.staffName(one), nameOf = (one) => rules.legendOf(one)?.title ?? plainName(one);
  const gradeName = (grade) => t`${GRADES[grade].letter} 级${GRADES[grade].name}`;
  const free = () => rules.freeStaff(getSave()), whereOf = (one) => rules.whereabouts(getSave(), one.id);
  const { el, put } = page('ns-staff');

  // the window: { ama: true } | { post, seat? } or { errand }: who goes there | { look: id } | { rise: grade, face, picked, card, lead } | { born: one }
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

  const things = (gives) => gives.map(([what, count]) => ({ what, count }));
  const short = (gifts) => { const { what, count } = gifts[0], all = gifts.reduce((sum, one) => sum + one.count, 0); return MATERIALS[what]?.from ? t`建材 ${all}` : what === 'coins' ? t`金币 ${big(count)}` : what === 'nest' ? t`燕窝 ${count}` : what === 'stamina' ? t`体力 ${count}` : t`碎片 ${count}`; };
  function errandCards() {
    const save = getSave(), now = on.now(), jobs = rules.jobsState(save, now, bag()), today = rules.errandsToday(save, now, bag());
    const card = (errand, gifts, job, done) => {
      const left = job && !job.ready && h('small', null, clockText(job.left));
      if (left) clocks.push({ el: left, job });
      return h('button', { class: 'nt-card ns-errand tk-on' + (job?.ready ? ' is-ready' : done ? ' is-done' : ''), type: 'button', disabled: done, 'aria-label': errand.name, onclick: () => (job?.ready ? takeBack(job) : job ? open({ look: job.one.id }) : open({ errand: errand.id })) },
        pic(clay(THINGS[gifts[0].what]), 'ns-errand__pic'), h('span', { class: 'ns-errand__who' }, job ? face(job.one, { size: 40 }) : done ? h('i', { class: 'ns-check' }, glyph('check')) : emptySeat(40), left),
        h('span', { class: 'ns-errand__text' }, h('b', null, short(gifts)), job?.ready ? h('em', null, t('领取')) : !job && h('small', null, done ? t('明天再来') : t`${errand.hours} 小时`)));
    };
    const old = jobs.filter(({ errand }) => !today.some(({ id, sent }) => id === errand.id && sent));
    return [...old.map((job) => card(job.errand, job.gifts, job)), ...today.map((errand) => { const job = errand.sent && jobs.find((one) => one.errand.id === errand.id); return card(errand, job ? job.gifts : things(errand.gives), job, errand.sent && !job); })];
  }

  // The same person of the same grade in the same place is one pile.
  function piles(list) {
    const all = new Map();
    for (const one of list) {
      const at = whereOf(one), key = `${one.grade}-${one.face}-${at ? one.id : ''}`;
      if (!all.has(key)) all.set(key, { one, at, ones: [] });
      all.get(key).ones.push(one);
    }
    return [...all.values()].sort((a, b) => b.one.grade - a.one.grade || !!b.at - !!a.at || b.ones.length - a.ones.length || a.one.face - b.one.face);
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
    return win(null, close, [
      h('div', { class: 'ns-one' }, h('span', { class: 'ns-one__face nt-ama' + (has ? '' : ' is-shadow') }, amaIcon()), h('div', null, h('h2', null, has ? t('阿嬷') : '？？？'), h('p', { class: 'ns-one__title' }, t('掌握古早味的人')), has && h('span', { class: 'nt-tag ' + (along ? 'is-green' : '') }, along ? t('跟着开档') : t('在家休息')))),
      h('div', { class: 'ns-goods' }, tile('kitchen', t('随便放'), t('下料不用照顺序')), tile('coin', `−${percent(1 - AMA.earn)}`, t('那一关的收入'), 'nt-down')),
      !has && h('div', { class: 'nt-card ns-step ns-pages' }, clay('page'), h('div', null, progress(pages, AMA.pages, 'is-green is-thin'), h('small', null, t`古早菜谱 ${pages}/${AMA.pages}，大客人留下的`))),
      has && h('div', { class: 'ns-acts' }, btn(along ? t('让她休息') : t('带她开档'), { kind: along ? '' : 'red', cls: 'is-big', go: () => { if (on.takeAma(!along).ok) { sfx(along ? 'tap' : 'serve'); render(); } } })),
    ], { wide: 300 });
  }

  // What can be made of what is there: every step that is ready; without one, the step that is nearest.
  function risingLines() {
    const steps = rules.mergeState(getSave()), ready = steps.filter((one) => one.ready), shown = ready.length ? ready : [best(steps.filter(({ have }) => have > 0), ({ have, need }) => Math.min(1, have / need))].filter(Boolean);
    return shown.map((step) => h('div', { class: 'ns-rise' }, letter(step.grade), h('b', null, `×${step.need}`), h('i', { class: 'nt-then' }, glyph('next')), letter(step.grade + 1), h('b', null, '×1'), h('i', { class: 'nt-gap' }), h('small', null, t`有 ${step.have} 个`),
      btn(t('升级'), { go: () => openRise(step.grade), dot: step.ready && t('可以升级'), off: !step.ready && 'soft' })));
  }

  function render(params) {
    // what the page was opened with counts once: after every change it is drawn again with the same `params`
    if (params && params !== asked) { over = params.post ? { post: params.post } : params.ama ? { ama: true } : null; asked = params; }
    const save = getSave(), all = save.staff.list, trading = venues(), shut = builtStageIds(data).filter((id) => !shopOf(id)), today = rules.errandsToday(save, on.now(), bag());
    clocks = [];
    put([
      top(t('员工'), { about, right: coinPill(save) }),
      h('div', { class: 'nt-body' },
        heading(t('看店'), h('span', null, t('一共每小时 '), h('b', null, big(trading.reduce((sum, id) => sum + shopOf(id).hour, 0))))),
        h('div', { class: 'ns-shops' }, trading.map(shopCard)), shut.length > 0 && h('div', { class: 'ns-shuts' }, shut.map((id) => h('span', { class: 'ns-shut' }, glyph('lock'), stageName(id)))),
        heading(t('跑腿'), h('span', null, t`今天 ${today.filter(({ sent }) => sent).length}/${today.length}`)),
        h('div', { class: 'ns-errands' }, errandCards()),
        h('div', { class: 'nt-hd' }, h('h2', null, t('我的员工')), h('span', null, t`${all.length} 人`)),
        h('div', { class: 'nt-card ns-people' },
          h('div', { class: 'ns-cells' }, amaCell(), piles(all).map((pile) => cell(pile, h('small', null, nameOf(pile.one)), () => open({ look: pile.one.id }))),
            h('button', { class: 'ns-cell is-hire tk-on', type: 'button', onclick: () => turnTo('draw', { kind: 'staff' }) }, h('i', null, clay('cards')), h('small', null, t('招人')))),
          risingLines())),
      h('div', { class: 'nt-foot' }, all.length ? main(t('自动排班'), everybody) : main(t('招人'), () => turnTo('draw', { kind: 'staff' }))),
    ], dock('staff'), windowNow());
  }

  /* ------------------------------------------------------------------ windows */
  function windowNow() {
    if (!over) return null;
    if (over.ama) return amaWindow();
    if (over.born) return bornWindow(over.born);
    if (over.rise !== undefined) return riseWindow();
    if (over.look) { const one = getSave().staff.list.find(({ id }) => id === over.look); return one ? lookWindow(one) : null; }
    return chooseWindow();
  }

  /** Who goes there: everybody by grade, what he would bring under his face, whoever is busy pale with where he is. */
  function chooseWindow() {
    const { post, errand: errandId, seat } = over, save = getSave(), errand = errandId && rules.errandsToday(save, on.now(), bag()).find(({ id }) => id === errandId), good = (one) => (post ? one.perk === 'keeper' : rules.worth(one).errand ?? 0);
    const able = (one) => !whereOf(one) && !(post && rules.twinIn(save, post, one.face, seat)), top_ = best(save.staff.list.filter(able), (one) => (post ? one.grade * 10 : 0) + Number(good(one)));
    const rows = GRADES.map((_, grade) => grade).reverse().map((grade) => [grade, piles(save.staff.list.filter((one) => one.grade === grade && one.id !== seat))]).filter(([, list]) => list.length);
    const under = (pile, one) => {
      const at = pile.at;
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
  function lookWindow(one) {
    const save = getSave(), own = rules.worth(one), legend = rules.legendOf(one), at = whereOf(one), step = rules.mergeState(save)[one.grade], job = at && !at.post && rules.jobsState(save, on.now(), bag()).find(({ one: who }) => who.id === one.id);
    const tile = (icon, value, words) => h('div', { class: 'nt-card ns-good' }, pic(icon, null), h('b', { class: 'nt-up' }, value), h('small', null, words));
    const go = (picture, name, more, act) => h('button', { class: 'ns-go tk-on', type: 'button', onclick: act }, picture, h('b', null, name), h('small', { class: more.startsWith('+') ? 'nt-up' : '' }, more));
    const shops = venues().filter((id) => { const { staff } = shopOf(id); return staff.ids.length < staff.seats && !rules.twinIn(save, id, one.face); }).map((id) => go(h('img', { src: shopPicture(id, shopOf(id)), alt: '', draggable: 'false' }), t`看${stageName(id)}`, '+' + percent(own.income), () => mind(id, one)));
    const errands = rules.errandsToday(save, on.now(), bag()).filter(({ sent }) => !sent).map((errand) => go(clay(THINGS[errand.gives[0][0]]), short(rules.errandGifts(errand, one)), t`${errand.hours} 小时`, () => run(errand.id, one)));
    const places = [...shops, ...errands];
    return win(null, close, [
      h('div', { class: 'ns-one' }, h('span', { class: `ns-one__face nt-g${one.grade}` }, staffIcon(one)),
        h('div', null, h('h2', null, letter(one.grade), plainName(one)), rules.titleOf(one) && h('p', { class: 'ns-one__title' }, rules.titleOf(one)), h('span', { class: 'nt-tag ' + (at ? '' : 'is-green') }, at ? (at.post ? t`在「${stageName(at.post)}」看店` : job?.ready ? t('回来了！') : t`还要 ${longTime(job?.left ?? 0)}`) : t('现在有空')))),
      legend && h('p', { class: 'ns-one__gift' }, legend.line),
      h('div', { class: 'ns-goods' }, tile('shop', '+' + percent(own.income), t('看店每小时')), own.attr && tile(attrIcon(own.attr), `+${own.points}`, t`头家${ATTRS[own.attr].name}`),
        own.hours ? tile('clock', t`+${own.hours} 小时`, t('钱箱多装')) : own.errand ? tile('e_market', '+' + percent(own.errand), t('跑腿多带')) : tile('m_brick', percent(own.crate), t('建材多 1 个'))),
      step && h('div', { class: 'nt-card ns-step' }, letter(one.grade), h('i', { class: 'nt-then' }, glyph('next')), letter(one.grade + 1), h('div', null, progress(step.have, step.need, 'is-green is-thin'), h('small', null, t`${GRADES[one.grade].letter} 级 ${step.have}/${step.need} 个`)), btn(t('升级'), { off: !step.have && 'soft', go: () => (step.have ? openRise(one.grade, at ? null : one.face) : toast(t('没有空闲的员工'))), dot: step.ready && t('可以升级') })),
      !at && places.length > 0 && [h('h3', { class: 'ns-where' }, t('去哪里？')), h('div', { class: 'ns-goes' }, places)],
      at?.post && h('div', { class: 'ns-acts' }, btn(t('休息'), { cls: 'is-big', go: () => rest(one) }), btn(t('换人'), { cls: 'is-big', go: () => open({ post: at.post, seat: one.id }) })),
      job?.ready && h('div', { class: 'ns-acts' }, btn(t('领取'), { kind: 'red', cls: 'is-big', go: () => { over = null; takeBack(job); } })),
    ]);
  }

  /** A few of one grade become one of the next: who rises, who goes for it, what else it asks. */
  function openRise(grade, who = null) {
    const people = rules.risers(getSave(), grade);
    open({ rise: grade, face: people.some(({ face: one }) => one === who) ? who : people[0]?.face ?? null, picked: [] });
  }
  function riseWindow() {
    const save = getSave(), { rise: grade, face: who } = over, steps = rules.mergeState(save), { need, same, nest, have, joker: cards } = steps[grade], people = rules.risers(save, grade);
    const change = (more) => { Object.assign(over, more); sfx('tap'); render(); }, up = grade + 1;
    const tabs = h('nav', { class: 'nt-seg ns-tabs' }, steps.map((step) => h('button', { class: 'tk-on' + (step.grade === grade ? ' is-on' : ''), type: 'button', 'aria-label': t`${GRADES[step.grade].letter} 升 ${GRADES[step.grade + 1].letter}`, onclick: () => step.grade !== grade && openRise(step.grade) }, letter(step.grade), h('i', { class: 'nt-then' }, '›'), letter(step.grade + 1), step.ready && step.grade !== grade && h('i', { class: 'nt-dot' }))));
    const title = [t('谁升级？')], shown = who === null ? null : { grade, face: who };
    // the 小丑卡 comes along by itself where somebody is missing without it; from then on it is as the player taps it
    const byCard = !!same && shown && cards > 0 && (over.card ?? (!rules.party(save, grade, who, over.picked).full && rules.party(save, grade, who, over.picked, true).full));
    const party = same && shown ? rules.party(save, grade, who, over.picked, byCard, over.lead) : null;
    const given = same ? [] : [...free().filter((one) => one.grade === grade)].sort((a, b) => (b.face === who) - (a.face === who)).slice(0, need), lead = party ? party.alike[0] : given[0];
    const next = shown && { ...lead, grade: up, face: who }, legend = next && rules.legendOf(next), enough = !nest || nest.have >= nest.need, ready = !!shown && enough && (same ? party.full : have >= need);
    const picture = (one, more, words, cls = '') => h('div', { class: cls }, h('span', { class: `ns-one__face nt-g${one.grade}` }, staffIcon(one)), h('b', null, plainName(one)), h('small', { class: more ? 'nt-up' : '' }, words));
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
        h('div', { class: 'nt-card ns-change' }, picture({ ...lead, grade, face: who }, false, t`看店 +${percent(GRADES[grade].income)}`), h('i', { class: 'nt-then' }, glyph('next')), picture(next, true, t`看店 +${percent(GRADES[up].income)}`, 'is-next')),
        legend ? h('p', { class: 'ns-one__gift' }, legend.line) : next.grade >= 2 && same && h('p', { class: 'ns-one__gift' }, attrIcon(next.attr), t`头家${ATTRS[next.attr].name} +${GRADES[up].points}`),
        h('h3', { class: 'ns-where' }, t('选谁')),
        h('div', { class: 'ns-cells' }, people.map(({ face: each, ones }) => h('button', { class: 'ns-cell tk-on', type: 'button', 'aria-pressed': String(each === who), 'aria-label': plainName(ones[0]), onclick: () => { delete over.card; delete over.lead; change({ face: each, picked: [] }); } }, face(ones[0], { count: ones.length, cls: each === who ? 'is-picked' : '' }), same && h('small', { class: ones.length < same.need ? 'nt-no' : 'nt-up' }, `${Math.min(ones.length, same.need)}/${same.need}`)))),
        h('div', { class: 'nt-hd' }, h('h2', null, t`用掉 ${need} 个 ${GRADES[grade].letter}`), h('i', { class: 'nt-gap' }), h('span', null, h('b', { class: have < need ? 'nt-no' : '' }, `${Math.min(have, need)}/${need}`))),
        same ? h('div', { class: 'ns-party' }, h('div', null, Array.from({ length: same.need }, (_, i) => (party.joker === 'same' && i === party.alike.length ? card() : seat(party.alike[i], !i && turnLead, t('自己')))), h('small', null, t('一样的'))),
          h('div', null, Array.from({ length: need - same.need }, (_, i) => (party.joker === 'any' && i === need - same.need - 1 ? card() : seat(party.any[i], () => swap(i), t('随意')))), h('small', null, t('随意'))))
          : h('div', { class: 'ns-ten' }, Array.from({ length: need }, (_, i) => seat(given[i]))),
        nest && h('div', { class: 'ns-extra' }, h('span', { class: 'nt-pill' }, pic(stockIcon('nest'), null), t('燕窝'), h('b', { class: enough ? 'nt-up' : 'nt-no' }, `${nest.have}/${nest.need}`)),
          cards !== null && h('button', { class: 'nt-pill tk-on' + (byCard ? ' is-on' : ''), type: 'button', disabled: !cards, 'aria-pressed': String(!!byCard), onclick: () => change({ card: !byCard }) }, pic(stockIcon('jokerA'), null), t('小丑卡'), h('b', null, byCard ? `1/${cards}` : `×${cards}`))),
      ] : h('div', { class: 'nt-none' }, t`没有空闲的 ${GRADES[grade].letter} 级员工`)],
      { low: true, about: aboutRise, foot: main(t('升级'), () => rise(grade, who, party, byCard), { off: !ready }) });
  }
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
    return win(null, close, h('div', { class: `ns-born nt-g${one.grade}` }, h('i', { class: 'ns-born__rays' }), h('span', { class: `ns-one__face nt-g${one.grade}` }, staffIcon(one)), h('h2', null, letter(one.grade), nameOf(one)), h('p', { class: 'nt-up' }, legend ? legend.line : t`看店 +${percent(GRADES[one.grade].income)}`),
      h('div', { class: 'ns-acts' }, steps[one.grade - 1].ready && btn(t('再升一位'), { cls: 'is-big', go: () => openRise(one.grade - 1) }), btn(t('好'), { kind: 'red', cls: 'is-big', go: close }))), { wide: 280 });
  }

  /* --------------------------------------------------------- what 「！」 says */
  const about = () => [
    h('p', null, t('员工看店，那间店每小时赚得更多。B 级师傅起还加头家的属性。')), h('p', null, t('同一间店不能放同一个人物，等级不同也不行。')),
    h('ul', null, GRADES.map(({ income, points }, grade) => h('li', null, letter(grade), h('b', null, gradeName(grade)), h('span', null, `+${percent(income)}` + (points ? t`，属性 +${points}` : ''))))),
    h('p', null, t('每件差事一天一次，明天换新的。派出去的员工要到回来才有空。')),
    h('p', null, btn(t('S 级厨神的能力'), { go: () => explain(el, gradeName(rules.LEGEND_FROM), legendList()) })),
  ];
  function legendList() {
    const mine = new Set(getSave().staff.list.filter((one) => rules.legendOf(one)).map((one) => one.face % rules.LEGENDS.length));
    return [h('p', null, t('每位有自己的能力，拥有就生效，不用看店。同一位只算一次。')), h('ul', null, rules.LEGENDS.map((_, who) => { const one = { grade: rules.LEGEND_FROM, face: who }, { title, line } = rules.legendOf(one); return h('li', { class: mine.has(who) ? '' : 'is-missing' }, face(one, { size: 34 }), h('b', null, title), h('span', null, line)); }))];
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
