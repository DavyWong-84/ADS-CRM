// 建筑: the shops of the player, one at a time, and everything there is to do with them: the till, the regular levels (coins, for the
// income), 装修 (building materials and coins, for the looks: game/fitout.js), the look the building wears, and the way to the 装饰
// inside. The only page for all of this; one of the five places at the foot (dock.js).
// What a building earns and what is open is asked from the rules (ctx.plus); this file shows it.
import { h, glyph, prefersLessMotion, shake, seenAs } from './dom.js';
import { page, top, pill, btn, win, cost, chips, progress, pic, then, raise, raised, price, pulse, sparks, ticked } from './neat.js';
import { clay, big, longTime, everySecond, lacks } from './lifeparts.js';
import { stockIcon } from './lifeicons.js';
import { gotWindow, cheerFor } from './got.js';
import { builtStageIds, stageAccess, homeStageId } from './venues.js';
import { TOWN, shopPicture, buildingPicture } from './townplan.js';
import { lookPicture } from './heropanel.js';
import { LOOK_SHOWN } from '../upcoming.js';
import { t, language } from '../lang/lang.js';

const COINS_FLY_MS = 620, COINS_COUNT_MS = 450, MOST_COINS = 12;
const CHEER_MS = 1700;
const CONFETTI = ['#E85630', '#FFC942', '#1F8A58', '#7CC7FF', '#FFE8A8'];
const percent = (share) => (share > 0 ? '+' : '') + `${Math.round(share * 1000) / 10}%`;

/** Confetti and a word over something that has just become better. */
export function cheer(node, word, layer, ms = CHEER_MS) {
  const box = node.getBoundingClientRect(), area = layer.getBoundingClientRect(), k = seenAs(layer), at = { left: `${(box.left + box.width / 2 - area.left) / k}px`, top: `${(box.top + box.height * (LOOK_SHOWN && box.height < 120 * k ? -0.1 : 0.5) - area.top) / k}px` };
  if (!prefersLessMotion()) node.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.92, 0.84)', offset: 0.18 }, { transform: 'scale(1.05, 1.1)', offset: 0.48 }, { transform: 'scale(1)' }], { duration: 560, easing: 'ease-out' });
  const bits = prefersLessMotion() ? [] : Array.from({ length: 22 }, (_, i) => {
    const turn = (i / 22) * Math.PI * 2, out = 46 + ((i * 37) % 54);
    return h('i', { class: 'nh-confetti', style: { ...at, background: CONFETTI[i % CONFETTI.length], '--x': `${(Math.cos(turn) * out).toFixed(0)}px`, '--y': `${(Math.sin(turn) * out - 50).toFixed(0)}px`, '--turn': `${(i * 131) % 720 - 360}deg`, 'animation-delay': `${(i % 5) * 30}ms` } });
  });
  const all = [h('b', { class: 'nh-word', style: at }, word), ...bits];
  layer.append(...all);
  setTimeout(() => all.forEach((one) => one.remove()), ms);
}

/** @param {object} ctx as for createMenus, with `dock` */
export function createBuilding(ctx) {
  const { data, on, sfx, toast, show, getSave, plus, dock } = ctx, { business, fitout, shopname } = plus, nameOf = (id) => shopname.shopName(getSave(), data, id);
  const stageIds = builtStageIds(data).filter((id) => TOWN.shops[id]);
  const shopOf = (id) => business.shopState(getSave(), id, on.now()), fitOf = (id) => fitout.fitState(getSave(), id, on.now());
  const access = (id) => stageAccess(data, getSave(), ctx.getSettings().unlockAll === true, id);

  /* ----------------------------------------------------- coins on their way */
  // The coin counter of a page. While coins fly to it from a till it still shows the old sum, then it counts up.
  function createPurse(layer) {
    let from = null, landed = 0;          // the sum before the coins came; when the first of them arrived
    const text = h('b'), el = pill('coin', text);
    function render() {
      const now = getSave().coins, part = from === null ? 1 : landed ? Math.min(1, (performance.now() - landed) / COINS_COUNT_MS) : 0;
      if (part >= 1) from = null;
      const shown = from === null ? now : from + (now - from) * part;
      text.textContent = big(shown);
      el.setAttribute('aria-label', t`金币 ${Math.floor(shown)}`);
      if (from !== null && landed) requestAnimationFrame(render);
    }
    function fly(start, amount) {
      const area = layer.getBoundingClientRect(), goal = (el.isConnected ? el : layer).getBoundingClientRect(), k = seenAs(layer);
      const x = (start.left + start.width / 2 - area.left) / k, y = (start.top + start.height / 2 - area.top) / k, dx = (goal.left - area.left) / k + 14 - x, dy = (goal.top - area.top) / k + 13 - y;
      const float = h('b', { class: 'nh-float', style: { left: x + 'px', top: y + start.height / 2 / k + 18 + 'px' } }, `+${big(amount)}`);
      layer.append(float);
      setTimeout(() => float.remove(), 1500);
      if (prefersLessMotion()) { from = null; render(); return; }
      const count = Math.min(MOST_COINS, 4 + Math.floor(Math.log2(amount + 1)));
      for (let i = 0; i < count; i++) {
        const coin = h('i', { class: 'nh-coin', style: { left: x + 'px', top: y + 'px' } }, clay('coin')), turn = Math.PI * (1 + (i + 0.5) / count), out = 24 + (i % 3) * 11;      // upwards
        layer.append(coin);
        coin.animate([
          { transform: 'translate(-50%, -50%) scale(0.4)' },
          { transform: `translate(-50%, -50%) translate(${Math.cos(turn) * out}px, ${Math.sin(turn) * out}px) scale(1.1)`, offset: 0.35, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
          { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(0.8)` },
        ], { duration: COINS_FLY_MS + i * 35, easing: 'ease-out', fill: 'forwards' });
        setTimeout(() => coin.remove(), COINS_FLY_MS + i * 35);
      }
      setTimeout(() => {
        landed = performance.now();
        render();
        el.animate([{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], { duration: 260, iterations: 2 });
      }, COINS_FLY_MS);
    }
    return { el, render, fly, hold: () => { from = getSave().coins; landed = 0; }, release: () => { from = null; render(); } };
  }


  /* --------------------------------------------------------------- the page */
  const { el, put, column } = page('nb'), fx = h('div', { class: 'nh-fx nt-stay' }), purse = createPurse(fx);
  el.append(fx);
  let at = null, tried = null, over = null, tick = null;           // the shop that is shown; a look that is only tried on; what was won
  let emptiedAt = -1e9;      // the second half of a double tap finds an empty till: nothing to say about it
  const picture = () => column.querySelector('.nb-stage__pic');

  // 终身卡: every till at once
  const every = () => plus.pass.owned(getSave()) && stageIds.filter((id) => shopOf(id)).length > 1;
  function collect(from) {
    const start = from.getBoundingClientRect();
    purse.hold();
    const all = every(), had = getSave().coins, res = all ? on.collectAll() : on.collectShop(at);
    if (!res.ok) { purse.release(); if (performance.now() - emptiedAt >= 1500) { sfx('error'); toast(t('钱箱还是空的，等一下再来收')); } return; }
    emptiedAt = performance.now();
    sfx('coin');
    purse.fly(start, getSave().coins - had);
  }

  const row = (icon, lines, act, cls = '') => h('li', { class: cls }, h('span', { class: 'nt-pic' }, pic(icon, null)), h('div', { class: 'nt-text' }, lines), act);

  function tillRow() {
    const sum = h('b'), when = h('span'), fill = progress(0, 1, 'is-thin'), take = btn(every() ? t('全部收') : t('收钱'), { kind: 'red', go: () => collect(take) });
    const line = LOOK_SHOWN ? h('li', { class: 'nb-till' }, h('span', { class: 'nt-pic' }, pic('cash', null), h('i', { class: 'nb-till__out', 'aria-hidden': 'true' }, Array.from({ length: 5 }, (_, i) => h('u', { style: { '--i': String(i) } }, clay('coin'))))), h('div', { class: 'nt-text' }, sum, fill), take) : row('cash', [sum, fill, when], take);
    tick = () => {
      const shop = shopOf(at), holds = business.shopState(getSave(), at, on.now() + (shop.fullIn + 1) * 1000).till;     // what will be in it once it is full
      sum.replaceChildren(...(LOOK_SHOWN ? [big(shop.till)] : [t('钱箱') + ' ' + big(shop.till), h('small', null, `/ ${big(holds)}`)]));
      fill.firstElementChild.style.width = `${(1 - shop.fullIn / (shop.hours * 3600)) * 100}%`;
      line.classList.toggle('is-full', shop.full);       // it swells and the coins come out (play.css): nobody has to be told
      if (!LOOK_SHOWN) when.textContent = shop.full ? t('装不下了，快收！') : t`${longTime(shop.fullIn)}后装满`;
      take.disabled = every() ? stageIds.every((id) => !(shopOf(id)?.till > 0)) : shop.till <= 0;
    };
    tick();
    return line;
  }

  // The regular levels: coins, and the 头家 and the staff it takes; more income.
  function growRow(shop) {
    const { next } = shop;
    if (!next) return row('e_roof', [h('b', null, t`升级 ${shop.level} 级`), h('span', null, t('每小时 '), h('b', null, big(shop.hour)))], h('span', { class: 'nt-tag is-green' }, ticked(), t('满级')));
    const act = !next.ready ? btn(t`头家 ${next.hero} 级`, { off: 'soft', go: () => { sfx('tap'); toast(t`头家 ${next.hero} 级才能升`); } })
      : !next.staff.ok ? btn(t`要 ${next.staff.need} 位员工`, { go: () => ctx.turnTo('staff', { post: at }) })
        : price(next.cost, getSave().coins, improve, t('升级'));
    if (LOOK_SHOWN) return row('e_roof', [raise(t('升级'), shop.level, next.level ?? shop.level + 1), raise(t('每小时'), big(shop.hour), big(next.hour))], act);
    return row('e_roof', [h('b', null, t('升级'), h('small', null, then(shop.level, next.level ?? shop.level + 1))), h('span', null, t('每小时 '), then(big(shop.hour), big(next.hour)), next.seat && h('b', { class: 'nt-up' }, t('+1 员工位')))], act);
  }
  function improve() {
    const was = shopOf(at), res = on.improveShop(at);
    if (!res.ok) { sfx('error'); toast(res.reason === 'coins' ? lacks('coins', res.missing, t`金币不够，还差 ${big(res.missing)}`) : res.reason === 'staff' ? t`要 ${res.need} 位员工看店才能升` : t('现在还不能升')); return; }
    sfx('buy');
    setTimeout(() => sfx('star'), 260);
    if (LOOK_SHOWN) { const now = shopOf(at); raised(el, { icon: clay('e_roof'), title: t('升级成功'), rows: [[t('等级'), was.level, now.level], [t('每小时'), big(was.hour), big(now.hour)]] }); cheer(picture(), '', fx); }
    else cheer(picture(), t`${res.level} 级！`, fx);
    counted(res);
  }

  // 装修: five steps a level, done by the materials that are put in; coins finish the level.
  function fitRow(fit) {
    if (fit.opens) return row('m_brick', [h('b', null, t('装修')), h('span', null, t('换新样子，收入也会加'))], h('span', { class: 'nt-tag' }, glyph('lock'), t`第 ${fit.opens} 天开放`), 'is-shut');
    const { hammers } = fit, early = LOOK_SHOWN && fit.puts > 0 && fit.ahead, put_ = (kind) => early && !kind ? h('button', { class: 'nb-put tk-on', type: 'button', 'aria-label': t`放 ${early.level} 级的`, onclick: putIn }, h('i', { class: 'nt-plus', style: { '--w': '38px' } })) : btn(early ? t`放 ${early.level} 级的` : t('放建材'), { kind, off: !fit.puts && 'soft', go: putIn });
    return h('li', { class: 'nb-fit' },
      h('div', { class: 'nb-fit__top' }, h('span', { class: 'nt-pic' }, pic('m_brick', null)),
        h('div', { class: 'nt-text' }, LOOK_SHOWN ? [raise(t('装修'), fit.level, fit.level + 1), raise(t('收入'), percent(fit.share), percent(fit.after))] : [h('b', null, t('装修'), h('small', null, then(fit.level, fit.level + 1))), h('span', null, t('收入 '), then(percent(fit.share), percent(fit.after)))]),
        !fit.full ? put_('red') : hammers && hammers.have < hammers.need ? btn(t('完成装修'), { off: 'soft', go: finish }) : price(fit.coins, getSave().coins, finish, t('完成装修'))),
      h('ol', { class: 'nb-steps' }, fitout.FIT_STEPS.map((name, i) => h('li', { class: i < fit.step ? 'is-done' : i === fit.step ? 'is-now' : '' }, h('i', null, i < fit.step && !LOOK_SHOWN ? glyph('check') : String(i + 1)), name))),
      h('div', { class: 'nb-mats' + (fit.full && fit.puts > 0 ? ' is-tight' : '') + (early ? ' is-ahead' : '') }, (early ? early.needs : fit.needs).map(({ id, need, in: has }) => h('span', { class: has >= need ? 'is-full' : '', 'data-mat': id, 'aria-label': t`${plus.staff.MATERIALS[id].name}：要 ${need}，放了 ${has}` }, pic(stockIcon(id), null), h('b', null, fit.full && fit.puts > 0 && !early ? `${need}` : `${has}/${need}`))),
        hammers && h('span', { class: 'nb-hammer' + (hammers.have >= hammers.need ? ' is-full' : ''), 'aria-label': t`金锤子：要 ${hammers.need}，有 ${hammers.have}` }, pic(stockIcon('hammer'), null), h('b', null, `${Math.min(hammers.have, hammers.need)}/${hammers.need}`)), fit.full && fit.puts > 0 && put_('')));
  }
  function putIn() {
    const res = on.fitPut(at);
    if (!res.ok) { sfx('error'); toast(res.reason === 'full' ? t('这一级的建材齐了') : t('没有建材了，打关卡会掉')); return; }
    sfx('add');
    for (const id of Object.keys(res.put)) pulse(column.querySelector(`[data-mat="${id}"]`), 1.2);
    if (res.step.to > res.step.from) { setTimeout(() => sfx('star'), 200); cheer(picture(), t`${fitout.FIT_STEPS[res.step.to - 1]}好了`, fx); }
    counted(res);
  }
  function finish() {
    const was = fitOf(at), res = on.fitDone(at);
    if (!res.ok) { sfx('error'); toast(res.reason === 'coins' ? lacks('coins', res.missing, t`金币不够，还差 ${big(res.missing)}`) : res.reason === 'hammers' ? lacks('hammer', res.missing, t`还差 ${res.missing} 把金锤子`) : t('建材还没放齐')); return; }
    sfx(res.look || res.outfit ? 'win' : 'buy');
    if (res.outfit) { over = { kind: 'look', look: res.outfit }; render_(); cheerFor(el); return; }
    if (!res.look) setTimeout(() => sfx('star'), 260);
    if (LOOK_SHOWN && !res.look) { const now = fitOf(at); raised(el, { icon: clay('m_brick'), title: t('装修好了'), rows: [[t('等级'), was.level, now.level], [t('收入'), percent(was.share), percent(now.share)]] }); cheer(picture(), '', fx); return void counted(res); }
    cheer(picture(), res.look ? t`${fitout.LOOK_NAMES[at][res.look]}！` : t`装修 ${res.level} 级！`, fx, res.look ? 2600 : CHEER_MS);
  }
  // points for the event that runs
  const counted = ({ fest }) => { if (fest > 0) setTimeout(() => toast(t`建筑节 +${fest} 分`), 500); };

  // What the building can wear, and what comes with the levels of 装修: a tap shows it, 「换上」 keeps it.
  function looks(fit) {
    const list = [...fit.looks, { ...fit.outfit, outfit: true }].sort((a, b) => a.at - b.at);
    return h('div', { class: 'nb-looks' }, list.map((one) => h('button', { class: 'nt-card tk-on' + ((tried ?? fit.looks.find(({ on: worn }) => worn).id) === one.id ? ' is-on' : '') + (one.own ? '' : ' is-shut'), type: 'button', 'aria-label': one.outfit ? t('老板时装') : t(one.name), onclick: () => tryOn(fit, one) },
      h('img', { src: one.outfit ? lookPicture(one.id) : buildingPicture(at, one.id), alt: '', draggable: 'false' }),
      h('small', null, one.own ? (one.outfit ? t('老板时装') : LOOK_SHOWN ? t(one.name).replace(/^ร้าน\u2060?/, '') : t(one.name)) : [glyph('lock'), LOOK_SHOWN ? t`${one.at} 级` : t`装修 ${one.at} 级`]))));
  }
  function tryOn(fit, one) {
    sfx('tap');
    if (one.outfit) { toast(one.own ? t('在「头家」里穿') : t`装修 ${one.at} 级送：老板时装`); return; }
    if (one.own) { tried = null; if (!one.on) { on.shopLook(at, one.id); sfx('star'); sparks(el, picture()); } else render_(); return; }
    tried = tried === one.id ? null : one.id;
    render_();
  }

  const about = () => [h('p', null, t('升级：用金币，每小时赚更多。')), h('p', null, t('装修：打关卡掉的建材，随时放进去；五步都好了，付金币就升一级，收入也会加。')), h('p', null, t('装修 5、10、20 级换一座新楼，15 级送老板时装。拿到的楼随时换。')), h('p', null, t('升级、装修和厨房里的厨具，也会加外卖的攻击力、防御力和信誉。'))];

  function stage(shop, fit) {
    const { need } = access(at), look = tried ?? fit?.looks.find(({ on: worn }) => worn).id, name = fit && tried !== null ? fit.looks.find(({ id }) => id === tried).name : null;
    return h('div', { class: 'nb-stage' }, h('i', { class: 'nh-street' }),
      h('button', { class: 'nb-stage__hit', type: 'button', tabindex: '-1', 'aria-hidden': 'true', onclick: (event) => { sfx('tap'); pulse(event.currentTarget.querySelector('.nb-stage__pic'), 1.04); } },
        h('div', { class: 'nb-stage__pic' }, h('img', { src: look ? buildingPicture(at, look) : shopPicture(at, null, !need), alt: '', draggable: 'false' }))),
      name && h('b', { class: 'nb-tried' }, t(name)),
      shop && h('button', { class: 'nb-plate tk-on', type: 'button', 'aria-label': t`店名：${nameOf(at)}，改名`, onclick: () => { sfx('tap'); over = { naming: true }; typed.value = nameOf(at); render_(); typed.focus(); typed.select(); } }, h('b', null, nameOf(at)), glyph('pen')),
      shop && h('span', { class: 'nb-hour' }, pic('coin', null), h('b', null, '+' + big(shop.hour)), LOOK_SHOWN ? t('/小时') : t('每小时')),
      !need && h('button', { class: 'nh-side__one nb-decor tk-on', type: 'button', onclick: () => show('myshop', { stageId: at }) }, pic('gift', null), h('span', null, t('装饰'))));
  }

  // The name over the door: what is typed is only ever read from `value` and handed to the rules (game/shopname.js).
  const typed = h('input', {
    class: 'tk-on nb-typed', type: 'text', maxlength: '24', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': t('店名'),
    onkeydown: (event) => { if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); rename(); } },
    oncontextmenu: (event) => event.stopPropagation(),
    oninput: (event) => { if (!event.isComposing) cut(); }, oncompositionend: () => cut(),
  });
  function cut() { if (shopname.tooLong(typed.value)) typed.value = shopname.tidyName(typed.value); }
  function rename() {
    const res = on.shopName(at, typed.value);
    if (!res.ok) {
      if (res.reason === 'same') { over = null; render_(); return; }
      sfx('error'); shake(typed);
      if (res.reason === 'gems') toast(lacks('gems', res.missing, t`还差 ${res.missing} 钻石`));
      return;
    }
    typed.blur(); over = null;
    render_();
    sfx('win');
    cheer(column.querySelector('.nb-plate'), nameOf(at), fx);
  }
  function nameWindow() {
    const gems = shopname.namePrice(getSave(), at), shut = () => { typed.blur(); over = null; render_(); };
    return win(t('改店名'), shut, [typed, h('p', { class: 'nb-room' }, t`最多 ${language() === 'th' ? shopname.NAMING.room : shopname.NAMING.room / 2} 个字`)], { wide: 300, foot: gems ? btn([t('改名'), cost('gem', gems)], { kind: 'red', cls: 'is-big', off: getSave().gems < gems && 'soft', go: rename }) : btn([t('改名'), h('small', null, t('第一次免费'))], { kind: 'red', cls: 'is-big', go: rename }) });
  }

  // Not trading yet: how far it is.
  function soon() {
    const { need } = access(at), { levels, name } = data.STAGES[at], early = plus.business.OPENS[at], all = early ?? levels.length, done = levels.slice(0, all).filter(({ id }) => getSave().stars[id] > 0).length;
    return h('div', { class: 'nt-card nb-soon' }, need && need.have < need.levels ? [h('b', null, glyph('lock'), t`先打完「${need.name}」`), progress(need.have, need.levels, 'is-green'), h('small', null, `${need.have}/${need.levels}`)]
      : [h('b', null, early ? t`打赢 ${plus.business.opensAt(data, at)} 就开张` : t`「${name}」的关卡都过了，就开张`), progress(done, all, 'is-green'), h('small', null, t('开张后每小时自己赚钱'))]);
  }

  function render_() {
    const save = getSave();
    at ??= stageIds.filter((id) => shopOf(id)).at(-1) ?? homeStageId(data, save);
    const shop = shopOf(at), fit = shop && fitOf(at);
    tick = null;
    purse.render();
    put([
      top(t('建筑'), { about, right: purse.el }),
      chips(stageIds.map((id) => ({ id, name: LOOK_SHOWN ? data.STAGES[id].name : nameOf(id), shut: access(id).open ? null : () => turn(id) })), at, turn),
      stage(shop, fit),
      shop ? [looks(fit), h('ul', { class: 'nt-card nt-rows nb-rows' }, tillRow(), growRow(shop), fitRow(fit))] : soon(),
    ], dock('building'), over?.naming ? nameWindow() : over && gotWindow({ data, icons: ctx.icons, gifts: [over], close: () => { over = null; render_(); } }));
  }
  function turn(id) { if (id === at) return; sfx('tap'); at = id; tried = null; render_(); }

  const building = {
    el,
    render({ stageId } = {}) {
      if (el.hidden) { tried = null; over = null; at = null; }
      if (stageId && stageId !== asked && stageIds.includes(stageId)) at = stageId;
      asked = stageId ?? null;
      render_();
    },
    closed() { fx.replaceChildren(); purse.release(); tick = null; asked = null; },
  };
  let asked = null;
  everySecond(el, () => tick?.());
  return { building };
}
