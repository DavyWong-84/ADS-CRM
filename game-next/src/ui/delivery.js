// 外卖中心: three pages in one sheet. The lobby (who works, what is spent on being found), the run (above the town to look
// at, below everything to tap: new orders, bags, riders) and the bill with every layer of what an order costs.
// The rules and the run itself are in game/delivery.js; the pictures were drawn for these pages (assets/delivery).
import { h, glyph, prefersLessMotion } from './dom.js';
import { dishIcon, plainDish } from './dishes.js';
import { top, info, btn, main, heading, progress, pips, face as person, letter, plus as empty, win, pic, explain } from './neat.js';
import { countUp } from './bill.js';
import { t } from '../lang/lang.js';

const PIC = 'assets/delivery/';
const RIDER_COLOURS = ['#E5342B', '#FFC21C', '#2E7CE6', '#24A05A'], RIDER_ROWS = { right: 0, left: 1, up: 2, down: 3 };
const SIGNS = ['bag', 'ticket', 'helmet', 'sun', 'drizzle', 'storm', 'ads', 'rank', 'ride', 'deal'];       // places in signs.webp, five in a row
const SIGN_OF = { jam: 'helmet', big: 'bag', match: 'bag' };
const RIDER = { size: 122, x: 0.5, y: 0.7 };              // px of the picture a rider is wide; where he touches the ground in his square
const LATE_SOON = 10;                                     // seconds left: the number turns red
const POP_MS = 1700, BANNER_MS = 3200;

/** One of the little clay signs of the delivery centre. */
export const sign = (name, cls = '') => { const at = SIGNS.indexOf(name); return h('i', { class: `dlv-sign ${cls}`, 'aria-hidden': 'true', style: { 'background-image': `url("${PIC}signs.webp")`, 'background-position': `${(at % 5) * 25}% ${Math.floor(at / 5) * 100}%` } }); };
const ringgit = (rm) => rm.toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ',');
const clock = (seconds) => { const s = Math.max(0, Math.ceil(seconds)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const fitted = (word) => ({ '--letters': String(Math.max(4, [...word].reduce((sum, one) => sum + (one.charCodeAt(0) > 0x2e80 ? 1 : 0.58), 0))) });      // so many letters have to fit
const percent = (share) => `${Math.round(share * 1000) / 10}%`;

/** @param {object} ctx as for createMenus, */
export function createDelivery({ data, icons, on, sfx, toast, closeSheet, getSave, plus }) {
  const rules = plus.delivery, { DELIVERY, KINDS, PAY, PROMOS, PROMO_ORDER, WEATHER, EVENTS, OPENS, COOKS, RIDERS, BOX, CALL_RM, MAP, SHOP } = rules;
  const { GRADES } = plus.staff, nameOf = (one) => (one.temp ? t('临时工') : plus.staff.staffName(one));
  const pictureOf = (id) => dishIcon(data, icons, plainDish(id));
  const image = (name, cls = '') => h('img', { class: cls, src: `${PIC}${name}.webp`, alt: '', draggable: 'false' });
  const face = (one, size = 34) => person(one, { size });

  let run = null, bill = null, seed = 0, choosing = null;   // choosing: { where, index }, the window of who takes a place
  const newSeed = () => { seed = (Math.random() * 2147483647) | 1; };

  /* ----------------------------------------------------------------- lobby */

  const about = () => [
    t('接单 → 厨房煮好 → 点骑手送出去。手脚越快，单子来得越多；迟到赔一半。'),
    t`「神速」多拿 ${percent(DELIVERY.quick.more)}；中间没有迟到，每 ${DELIVERY.quick.row} 个神速就来一张金单。`,
    t`准时送到：金单多拿 ${percent(KINDS.gold.more)}，急单多拿 ${percent(KINDS.hurry.more)}；顺路单两袋一起送，多拿 ${percent(KINDS.pair.more)}。`,
    t`外卖价比店里贵 ${percent(PAY.markup - 1)}，平台抽成、税、广告、补贴都从里面扣，所以到手常常比店里卖还少。`,
    t`每天送 ${rules.ticketState(getSave(), on.now()).day} 张外卖券，开一档用 1 张。`,
    t('外卖中心每升一级，开放一样新东西。'),
  ];
  const promoAbout = () => [
    t('花得越多，看到你的客人越多，单子来得越快；厨房和骑手忙不过来就白花了。'),
    t('广告、排名、优惠：照外卖价扣。骑手补贴：每张单扣一次，下雨天骑手也比较肯来。'),
  ];

  function ticketPill() {
    const { have, most } = rules.ticketState(getSave(), on.now());
    return h('span', { class: 'nt-pill dlv-tickets', 'aria-label': t`外卖券 ${have} 张` }, sign('ticket'), h('b', null, `${have}/${most}`));
  }
  const ticketMark = () => h('span', { class: 'nt-cost' }, sign('ticket'), '1');
  function rankLine({ level, name, done, from, next }) {
    return [h('div', { class: 'dlv-rank' }, h('i', null, String(level)), h('b', null, name), h('small', null, next ? `${done}/${next.from}` : t`${done} 单`)), progress(next ? done - from : 1, next ? next.from - from : 1, 'is-green is-thin')];
  }
  const gives = (what, n) => rules.RANKS.flatMap((rank, i) => (rank.gives === what ? [i + 1] : []))[n];

  // a place in the kitchen or on a scooter: who has it, an empty one (a temp stands in), or the level that opens it
  function seat(where, one, i) {
    if (!one) return h('span', { class: 'dlv-seat is-shut' }, h('i', { class: 'dlv-shut' }, glyph('lock')), h('small', null, t`${gives(where, i - 2)} 级开`));
    const good = where === 'cooks' ? COOKS[one.grade] : RIDERS[one.grade];
    return h('button', { class: 'dlv-seat tk-on', type: 'button', 'aria-label': t`换人：${nameOf(one)}`, onclick: () => { sfx('tap'); choosing = { where, index: i }; lobby(); } },
      one.temp ? empty(46) : person(one, { size: 46 }), h('b', null, one.temp ? t('空位') : nameOf(one)),
      h('small', null, one.temp ? t('临时工') : where === 'riders' ? t`一趟 ${BOX[one.grade]} 袋` : good > 1 ? t`快 ${percent(good - 1)}` : GRADES[one.grade].name));
  }
  const PLACES = 4;
  const seats = (where, team) => h('div', { class: 'nt-card dlv-seats' }, Array.from({ length: PLACES }, (_, i) => seat(where, team[where][i], i)));

  // everybody who can take the place, best first
  function chooser({ where, index }) {
    const save = getSave(), team = rules.teamOf(save), now = team[where][index], people = rules.helpers(save, where), close = () => { choosing = null; lobby(); };
    const jobOf = (id) => (team.cooks.some((one) => one.id === id) ? t('在厨房') : team.riders.some((one) => one.id === id) ? t('在送餐') : null);
    const good = (one) => (where === 'cooks' ? (COOKS[one.grade] > 1 ? t`快 ${percent(COOKS[one.grade] - 1)}` : null) : t`${BOX[one.grade]} 袋`);
    const rows = GRADES.map((_, grade) => [grade, people.filter((one) => one.grade === grade)]).reverse().filter(([, list]) => list.length);
    return win(where === 'cooks' ? t('谁来煮？') : t('谁来送？'), close, rows.length ? h('div', { class: 'nt-card dlv-people' }, rows.map(([grade, list]) => h('div', null, letter(grade), h('div', null, list.map((one) =>
      h('button', { class: 'dlv-person tk-on' + (one.id === now?.id ? ' is-here' : jobOf(one.id) ? ' is-busy' : ''), type: 'button', 'aria-label': nameOf(one), onclick: () => { choosing = null; if (one.id === now?.id || !on.placeHelper(where, index, one.id)?.ok) lobby(); sfx('serve'); } },
        person(one, { size: 42, cls: one.id === now?.id ? 'is-picked' : '' }), h('small', null, jobOf(one.id) ?? good(one) ?? nameOf(one))))))))
      : h('p', { class: 'dlv-none' }, t('还没有员工，先请临时工顶着。去「抽卡」招聘员工，煮得更快、送得更多。')), { wide: 340 });
  }

  function promotion(centre) {
    const chosen = rules.promoFor(centre.level, getSave().delivery.promo), cost = (id, step) => (id === 'ride' ? `RM${PROMOS[id].cost[step]}` : percent(PROMOS[id].cost[step]));
    const none = Object.fromEntries(PROMO_ORDER.map((id) => [id, chosen[id] === null ? null : 0])), { rating } = getSave().delivery, guests = Math.round((rules.pullOf(chosen, rating) / rules.pullOf(none, rating)) * 100 - 100);
    const turn = (id, to) => { on.promote(id, to); sfx(to > chosen[id] ? 'plop' : 'tap'); };
    return [h('div', { class: 'nt-hd' }, h('h2', null, t('推广')), info(t('推广'), () => promoAbout().map((line) => h('p', null, line))), h('i', { class: 'nt-gap' }), h('span', null, t('客人'), ' ', h('b', null, `+${guests}%`))),
      h('div', { class: 'nt-card nt-rows dlv-promos' }, PROMO_ORDER.slice().sort((a, b) => OPENS[a] - OPENS[b]).map((id) => {
        const step = chosen[id], shut = step === null;
        return h('div', { class: shut ? 'is-shut' : '' }, sign(id), h('b', null, PROMOS[id].name), h('i', { class: 'nt-gap' }), shut ? h('small', { class: 'dlv-lock' }, glyph('lock'), t`${OPENS[id]} 级`)
          : [h('small', null, step ? (id === 'ride' ? t`每单 ${cost(id, step)}` : t`扣 ${cost(id, step)}`) : t('不花钱')), pips(step, 3), btn('−', { cls: 'dlv-turn', off: step < 1, name: t`少一点：${PROMOS[id].name}`, go: () => turn(id, step - 1) }), btn('+', { cls: 'dlv-turn', off: step > 2, name: t`多一点：${PROMOS[id].name}`, go: () => turn(id, step + 1) })]);
      }))];
  }

  const lessonDue = () => !getSave().seen.delivery;
  const windowed = (over) => { for (const old of page.el.querySelectorAll(':scope > .nt-dim')) old.remove(); if (over) page.el.append(over); };
  function lobby() {
    const save = getSave(), centre = rules.centreOf(save), { have } = rules.ticketState(save, on.now()), team = rules.teamOf(save), skies = rules.forecastOf(seed, lessonDue(), centre.level);
    const quick = team.cooks.reduce((sum, one) => sum + COOKS[one.grade], 0) / team.cooks.length - 1, bags = Math.max(...team.riders.map((one) => BOX[one.grade]));
    page.el.className = 'nt dlv';
    inside.className = 'nt-in';
    inside.replaceChildren(top(DELIVERY.name, { back: closeSheet, about: () => about().map((line) => h('p', null, line)), right: ticketPill() }),
      h('div', { class: 'nt-body' }, h('div', { class: 'nt-card dlv-shop' }, image('shift'), h('div', null, rankLine(centre), h('div', { class: 'dlv-forecast', 'aria-label': t('今天的天气') }, skies.map(({ id }, i) => [i > 0 && glyph('next'), h('span', null, sign(id), WEATHER[id].name)]).flat().filter(Boolean)))),
        heading(t('厨房'), quick > 0.004 && h('span', null, t('煮得快'), ' ', h('b', null, `+${percent(quick)}`))), seats('cooks', team),
        heading(t('骑手'), h('span', null, t('一趟最多'), ' ', h('b', null, t`${bags} 袋`))), seats('riders', team), promotion(centre)),
      h('div', { class: 'nt-foot dlv-foot' }, save.staff.list.length > 0 && btn(t('自动安排'), { cls: 'is-big', go: () => { on.placeHelpers(); sfx('serve'); toast(t('安排好了')); } }), main(have > 0 ? t('开档') : t('今天的券用完了'), begin, { cost: have > 0 && ticketMark(), off: have < 1 })));
    windowed(choosing && chooser(choosing));
  }

  /* --------------------------------------------------------------- the run */

  function begin() {
    if (run) return;
    const save = getSave(), lesson = lessonDue();
    if (!on.startDelivery().ok) { sfx('error'); toast(t('今天的券用完了')); return; }
    const centre = rules.centreOf(save), team = rules.teamOf(save), dishes = rules.dishesFor(save, data);
    run = { centre, lesson, paused: false, picked: null, last: performance.now(), raf: 0, skies: 0, shown: {} };
    run.shift = rules.createShift({ dishes, team, centre, promo: rules.promoFor(centre.level, save.delivery.promo), rating: save.delivery.rating, seed, lesson });
    buildRun();
    on.deliveryTune(true);
    run.raf = requestAnimationFrame(frame);
  }

  let el = null;                                            // the nodes of the run
  function buildRun() {
    const { state } = run.shift, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${MAP.w} ${MAP.h}`);
    svg.setAttribute('class', 'dlv-ways');
    el = {
      time: h('b'), money: h('b'), sky: h('div', { class: 'dlv-sky' }), ways: svg, pins: h('div', { class: 'dlv-pins' }), pops: h('div', { class: 'dlv-pops', 'aria-hidden': 'true' }),
      row: h('div', { class: 'dlv-row', 'aria-hidden': 'true' }, h('span', null, t('神速')), Array.from({ length: DELIVERY.quick.row }, () => h('i')), sign('bag')),
      jam: h('div', { class: 'dlv-jam', hidden: true }), banner: h('div', { class: 'dlv-banner', hidden: true }), hand: h('i', { class: 'dlv-hand', hidden: true }, glyph('hand')),
      offers: h('div', { class: 'dlv-offers', style: { '--most': run.centre.offers } }), bags: h('div', { class: 'dlv-bags', style: { '--bags': DELIVERY.shelf } }), riders: h('div', { class: 'dlv-riders', style: { '--riders': state.riders.length } }),
      movers: state.riders.map((_, i) => h('i', { class: 'dlv-mover', style: { 'background-image': `url("${PIC}riders.webp")` } })),
    };
    el.town = h('div', { class: 'dlv-town' }, image('map', 'dlv-town__pic'), el.jam, el.ways, h('div', { class: 'dlv-movers' }, el.movers), el.pins, el.pops);
    el.map = h('div', { class: 'dlv-map' }, h('div', { class: 'dlv-map__back', style: { 'background-image': `url("${PIC}map.webp")` } }), el.town, h('i', { class: 'dlv-rain' }), h('i', { class: 'dlv-dark' }), el.row, el.banner);
    windowed(null);
    page.el.className = 'nt dlv is-run';
    inside.className = 'dlv-in';
    inside.replaceChildren(
      el.map,
      h('header', { class: 'dlv-top' }, h('div', { class: 'dlv-time' }, glyph('clock'), el.time), h('div', { class: 'dlv-money' }, h('small', null, 'RM'), el.money), el.sky, h('button', { class: 'dlv-stop tk-on', type: 'button', 'aria-label': t('暂停'), onclick: pause }, glyph('pause'))),
      el.desk = h('div', { class: 'dlv-desk' + (state.riders.length > 2 ? ' has-crew' : '') }, el.offers, el.bags, el.riders, el.hand));
    run.keyed = { pins: new Map(), offers: new Map(), bags: new Map(), riders: [] };
    el.offers.replaceChildren(...Array.from({ length: run.centre.offers }, () => h('div', { class: 'dlv-slot' })));
    el.riders.replaceChildren(...state.riders.map((rider, i) => {
      const node = { status: h('small'), act: h('em') };
      node.el = h('button', { class: 'dlv-rider tk-on', type: 'button', style: { '--own': RIDER_COLOURS[i] }, onclick: () => tapRider(i) }, h('span', { class: 'dlv-rider__face' }, face(rider.who, 40), h('i', { class: 'dlv-helmet' })), h('span', { class: 'dlv-rider__text' }, h('b', { style: fitted(nameOf(rider.who)) }, nameOf(rider.who)), node.status), node.act);
      run.keyed.riders.push(node);
      return node.el;
    }));
    sizes.observe(el.map);
    layoutMap();
    showSky();
    draw();
  }

  // The town keeps its shape. Where the page is short its top (roofs) is cut off; where it is wide the town stands in the middle.
  function layoutMap() {
    if (!run) return;
    const { clientWidth: w, clientHeight: tall } = el.map;
    if (!w || !tall) return;
    const scale = Math.min(w / MAP.w, tall / 560), over = MAP.h * scale - tall;
    run.scale = scale;
    run.cut = (over > 0 ? over * 0.78 : 0) / scale;          // so much of the picture is above the edge
    el.town.style.width = `${MAP.w * scale}px`;
    el.town.style.height = `${MAP.h * scale}px`;
    el.town.style.left = `${(w - MAP.w * scale) / 2}px`;
    el.town.style.top = `${over > 0 ? -over * 0.78 : -over}px`;
    const size = Math.max(50, RIDER.size * scale);
    run.size = size;
    for (const node of el.movers) { node.style.width = node.style.height = `${size}px`; }
    el.town.style.setProperty('--town', String(scale));
  }
  const sizes = new ResizeObserver(() => { layoutMap(); if (run) moveRiders(); });

  function frame(now) {
    if (!run) return;
    run.raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - run.last) / 1000);
    run.last = now;
    if (run.paused || document.hidden || !page.el.isConnected) return;
    for (const event of run.shift.step(dt)) { happen(event); if (!run) return; }
    moveRiders();
    if ((run.wait = (run.wait ?? 0) - dt) <= 0) { run.wait = 0.12; draw(); }
  }

  function moveRiders() {
    run.shift.state.riders.forEach((rider, i) => {
      const node = el.movers[i], { size, scale } = run, parked = !rider.trip, x = rider.x + (parked ? (i - (run.shift.state.riders.length - 1) / 2) * 54 : 0), y = rider.y + (parked ? 12 : 0);
      node.style.transform = `translate(${(x * scale - size * RIDER.x).toFixed(1)}px, ${(y * scale - size * RIDER.y).toFixed(1)}px)`;
      node.style.zIndex = String(Math.round(y));
      const look = `${parked ? 'down' : rider.dir} ${rider.away}`;
      if (node.dataset.look !== look) { node.dataset.look = look; node.style.backgroundPosition = `${RIDER_ROWS[parked ? 'down' : rider.dir] * 100 / 3}% ${i * 100 / 3}%`; node.classList.toggle('is-away', rider.away); }
    });
  }

  const pickedFor = (i) => { const { state, suggest } = run.shift, own = run.picked?.filter((id) => state.orders.some((one) => one.id === id && one.state === 'ready')); return own?.length ? own.slice(0, state.riders[i].box) : suggest(i); };
  const firstFree = () => run.shift.state.riders.findIndex((rider) => !rider.trip && !rider.away);

  /** Everything but the riders on the map; about eight times a second, and only what has changed. */
  function draw() {
    const { shift, keyed } = run, { state } = shift, set = (node, text) => { if (node.textContent !== text) node.textContent = text; };
    set(el.time, clock(shift.left()));
    el.time.classList.toggle('is-soon', shift.left() < 20 && !state.waiting);
    set(el.money, ringgit(Math.max(0, state.money)));
    el.time.parentElement.classList.toggle('is-rush', state.rush);
    el.desk.classList.toggle('is-rush', state.rush);
    [...el.row.children].forEach((pip, i) => { if (pip.localName === 'i' && i <= DELIVERY.quick.row) pip.classList.toggle('is-on', i <= state.row); });
    const next = shift.skies()[1];
    if (next) set(run.skyLeft, String(Math.ceil(state.sky.left)));

    // new orders keep their place on the counter until they are taken or gone
    const slots = [...el.offers.children];
    for (const [id, card] of keyed.offers) if (!state.offers.some((one) => one.id === id)) { keyed.offers.delete(id); card.slot.replaceChildren(); card.slot.className = 'dlv-slot'; }
    for (const order of state.offers) {
      let card = keyed.offers.get(order.id);
      if (!card) {
        const slot = slots.find((one) => !one.classList.contains('is-full'));
        if (!slot) continue;
        card = { slot, bar: h('i') };
        slot.classList.add('is-full');
        slot.classList.toggle('is-big', order.big);
        slot.classList.toggle('is-poor', order.pay < 1);
        if (order.kind) slot.classList.add(`is-${order.kind}`);
        slot.replaceChildren(h('button', { class: 'dlv-offer tk-on', type: 'button', 'aria-label': t`接单：${order.spot.name}`, onclick: () => take(order.id) },
          h('span', { class: 'dlv-offer__wait' }, card.bar), h('i', { class: 'dlv-no' }, String(order.no)), order.kind && h('i', { class: 'dlv-kind' }, KINDS[order.kind].name), h('span', { class: 'dlv-offer__pic' }, pictureOf(order.dishes[0].id), order.dishes.length > 1 && h('b', null, `×${order.dishes.length}`)),
          h('span', { class: 'dlv-offer__spot', style: fitted(order.spot.name) }, order.spot.name), h('span', { class: 'dlv-offer__pay' }, h('small', null, 'RM'), order.pay.toFixed(1)), h('em', null, t('接单'))));
        keyed.offers.set(order.id, card);
      }
      const part = state.waiting ? 1 : order.wait / order.waits;
      card.bar.style.transform = `scaleX(${part.toFixed(3)})`;
      card.slot.classList.toggle('is-ending', part < 0.3);
    }

    // bags: numbered like the pins, what is ready first in time
    const free = firstFree(), go = free < 0 ? run.picked ?? [] : pickedFor(free), inside_ = state.orders.filter((one) => one.state !== 'out');
    for (const [id, bag] of keyed.bags) if (!inside_.some((one) => one.id === id)) { keyed.bags.delete(id); bag.el.remove(); }
    for (const order of inside_) {
      let bag = keyed.bags.get(order.id);
      if (!bag) {
        bag = { bar: h('i'), left: h('em'), who: h('span', { class: 'dlv-bag__who' }), cook: null };
        bag.el = h('button', { class: 'dlv-bag tk-on', type: 'button', 'aria-label': t`${order.no} 号袋`, onclick: () => tapBag(order.id) }, h('i', { class: 'dlv-no' }, String(order.no)), h('span', { class: 'dlv-bag__pic' }, pictureOf(order.dishes[0].id), sign('bag')), bag.who, h('span', { class: 'dlv-bag__bar' }, bag.bar), bag.left, h('i', { class: 'dlv-tick' }, glyph('check')));
        keyed.bags.set(order.id, bag);
        el.bags.append(bag.el);
      }
      const jobs = state.cooks.filter(({ job }) => job?.order === order.id), done = order.dishes.filter((one) => one.state === 'done').length + jobs.reduce((sum, { job }) => sum + 1 - Math.max(0, job.left) / job.total, 0);
      bag.bar.style.transform = `scaleX(${(done / order.dishes.length).toFixed(3)})`;
      const cook = jobs[0]?.who ?? null;
      if (bag.cook !== cook) { bag.cook = cook; bag.who.replaceChildren(...(cook ? [face(cook, 22)] : [])); }
      set(bag.left, order.left >= 0 ? `${Math.ceil(order.left)}"` : t('迟了'));
      if (order.kind) bag.el.classList.add(`is-${order.kind}`);
      bag.el.classList.toggle('is-ready', order.state === 'ready');
      bag.el.classList.toggle('is-picked', order.state === 'ready' && go.includes(order.id));
      bag.el.classList.toggle('is-soon', order.left < LATE_SOON);
    }
    el.offers.classList.toggle('is-shut', inside_.length >= DELIVERY.shelf);

    // riders
    const stuck = free < 0 && inside_.filter((one) => one.state === 'ready').length > 2;      // nobody to send: the button that calls one lights up
    state.riders.forEach((rider, i) => {
      const node = keyed.riders[i], count = rider.trip || rider.away ? 0 : pickedFor(i).length, open = rider.trip ? rider.trip.legs.filter(({ order }) => order !== null).length : 0;
      const look = rider.away ? (stuck ? 'away is-wanted' : 'away') : rider.trip ? 'out' : count ? 'go' : 'free';
      if (node.look !== look) { node.look = look; node.el.className = `dlv-rider tk-on is-${look}`; }
      set(node.status, rider.away ? t('下雨没来') : rider.trip ? (open ? t`还有 ${open} 单` : t('回来中')) : t`一趟 ${rider.box} 袋`);
      set(node.act, rider.away ? t`请他 RM${CALL_RM}` : rider.trip ? (open ? t('配送中') : t('回店')) : count ? t`送 ${count} 单` : t('空闲'));
    });

    drawPins(state, go);
    drawWays(state, free, go);
    if (run.lesson) teach(state);
  }

  function drawPins(state, go) {
    const { pins } = run.keyed, all = state.offers.concat(state.orders);
    for (const [id, pin] of pins) if (!all.some((one) => one.id === id)) { pins.delete(id); pin.remove(); }
    for (const order of all) {
      let pin = pins.get(order.id);
      if (!pin) {
        pin = h('i', { class: 'dlv-pin', style: { left: `${order.spot.x / MAP.w * 100}%`, top: `${order.spot.y / MAP.h * 100}%` } }, h('b', null, String(order.no)));
        pins.set(order.id, pin);
        el.pins.append(pin);
      }
      const look = `dlv-pin is-${order.state}` + (order.big ? ' is-big' : '') + (order.kind ? ` is-${order.kind}` : '') + (order.state !== 'offer' && order.left < LATE_SOON ? ' is-soon' : '') + (go.includes(order.id) ? ' is-picked' : '');
      if (pin.className !== look) pin.className = look;
      if (order.state === 'out') pin.style.setProperty('--own', RIDER_COLOURS[order.rider]);
    }
  }

  // the way of every rider in the colour of his helmet, and the way the ticked bags would take
  function drawWays(state, free, go) {
    const lines = state.riders.map((rider, i) => rider.trip && { colour: RIDER_COLOURS[i], points: [[rider.x, rider.y], ...rider.trip.legs.flatMap(({ points }, n) => (n ? points : points.slice(rider.trip.at + 1)))] }).filter(Boolean);
    if (free >= 0 && go.length) lines.push({ plan: true, points: run.shift.wayOf(go).flat() });
    const key = JSON.stringify([go, free, state.riders.map(({ trip }) => trip && [trip.legs.length, trip.at])]);
    if (run.ways === key) return;
    run.ways = key;
    el.ways.replaceChildren(...lines.flatMap(({ colour, points, plan }) => ['dlv-way__edge', 'dlv-way'].map((cls) => {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      line.setAttribute('points', points.map(([x, y]) => `${x},${y}`).join(' '));
      line.setAttribute('class', cls + (plan ? ' is-plan' : ''));
      if (colour && cls === 'dlv-way') line.style.stroke = colour;
      return line;
    })));
  }

  function showSky() {
    const { state, skies } = run.shift, { id } = state.sky, next = skies()[1];
    run.skyLeft = h('b');
    el.sky.replaceChildren(sign(id), h('span', null, WEATHER[id].name), next ? h('i', { class: 'dlv-sky__next' }, glyph('next'), sign(next.id), run.skyLeft) : '');
    el.sky.classList.toggle('has-next', !!next);
    el.map.classList.toggle('is-drizzle', id === 'drizzle');
    el.map.classList.toggle('is-storm', id === 'storm');
  }

  /* ---------------------------------------------------- what the player does */
  function take(id) {
    if (!run || run.paused) return;
    const res = run.shift.accept(id);
    if (!res.ok) { if (res.reason === 'shelf') { sfx('error'); banner('bag', t('架子满了，先送出去'), true); } return; }
    sfx('plop');
    on.knock(9);
    draw();
  }
  function tapBag(id) {
    if (!run || run.paused) return;
    const { state } = run.shift, order = state.orders.find((one) => one.id === id);
    if (!order) return;
    if (order.state !== 'ready') { sfx('tap'); banner('bag', t('还在煮')); return; }
    const free = firstFree(), box = state.riders[free]?.box ?? 4, now = free >= 0 ? pickedFor(free) : run.picked ?? [];
    let next = now.includes(id) ? now.filter((one) => one !== id) : [...now, id];
    if (next.length > box) next = next.slice(next.length - box);
    run.picked = next.length ? next : null;
    sfx(next.includes(id) ? 'plop' : 'tap');
    draw();
  }
  function tapRider(i) {
    if (!run || run.paused) return;
    const rider = run.shift.state.riders[i];
    if (rider.away) { run.shift.call(i); sfx('coin'); banner('ride', t`${nameOf(rider.who)}来了，多付 RM${CALL_RM}`); draw(); return; }
    if (rider.trip) { sfx('tap'); return; }
    const res = run.shift.send(i, pickedFor(i));
    if (!res.ok) { sfx('error'); banner('bag', run.shift.state.orders.length ? t('还没有煮好的') : t('先接一张单')); return; }
    run.picked = null;
    sfx('serve');
    on.knock(16);
    draw();
  }

  /* ----------------------------------------------------------- what happens */
  const WORDS = () => [t('好吃！'), t('还热的！'), t('真快！'), t('下次再叫！'), t('谢谢骑手！'), t('份量很足！')];
  function pop(spot, cls, ...inner) {
    const node = h('div', { class: `dlv-pop ${cls}`, style: { left: `${Math.min(88, Math.max(12, spot.x / MAP.w * 100))}%`, top: `${Math.max(spot.y, run.cut + 116 / run.scale) / MAP.h * 100}%` } }, inner);
    el.pops.append(node);
    setTimeout(() => node.remove(), POP_MS);
  }
  let bannerTimer = 0;
  function banner(icon, text, bad = false) {
    clearTimeout(bannerTimer);
    const { banner: node } = el;
    node.className = 'dlv-banner' + (bad ? ' is-bad' : '');
    node.replaceChildren(sign(icon), h('b', null, text));
    node.hidden = false;
    bannerTimer = setTimeout(() => { node.hidden = true; }, BANNER_MS);
  }
  function happen(event) {
    const { state } = run.shift;
    switch (event.type) {
      // many orders, few bells: one in a while, and always for a 金单
      case 'offer': if (event.kind === 'gold') { sfx('star'); banner('bag', t('金单来了！')); } else if (state.waiting || state.time - (run.rang ?? -9) > 2.4) { run.rang = state.time; sfx('arrive'); } break;
      case 'rush': banner('bag', t('饭点到了，单子加倍！')); sfx('happy'); break;
      case 'row': el.row.classList.remove('is-full'); void el.row.offsetWidth; el.row.classList.add('is-full'); sfx('levelup'); break;
      case 'ready': sfx('clink'); break;
      case 'sent': if (run.lesson) on.firstTime('delivery'); break;
      case 'brought':
        sfx(event.late ? 'reject' : 'coin');
        if (!event.late) on.knock(12);
        pop(event.spot, event.late ? 'is-late' : event.quick ? 'is-quick' : 'is-good', h('b', null, `+${ringgit(event.paid)}`), h('small', null, event.late ? t('迟到，赔一半') : event.quick ? t('神速！') : event.together ? t('顺路一起到！') : WORDS()[event.note % 6]));
        break;
      case 'lost': sfx('angry'); on.knock(45); pop(event.spot, 'is-lost', h('b', null, t('取消了'))); break;
      case 'sky': showSky(); banner(event.id, { sun: t('天晴了！骑手跑得快'), drizzle: t('下雨了，路滑，运费贵一点'), storm: t('大雨！单多，骑手难找') }[event.id], event.id !== 'sun'); sfx(event.id === 'sun' ? 'happy' : 'arrive'); break;
      case 'event':
        banner(SIGN_OF[event.id], EVENTS[event.id].text, event.id === 'jam');
        sfx(event.id === 'jam' ? 'reject' : 'star');
        if (event.id === 'jam') { el.jam.hidden = false; el.jam.style.top = `${state.event.street / MAP.h * 100}%`; }
        break;
      case 'eventEnd': el.jam.hidden = true; break;
      case 'over': finish(); break;
      default:
    }
  }

  // The first run: a hand on what comes next, until the first order is on its way.
  function teach(state) {
    const { offers, bags } = run.keyed, offer = state.offers[0], ready = state.orders.find((one) => one.state === 'ready');
    const at = state.trips ? null : offer && !state.orders.length ? offers.get(offer.id)?.slot : ready ? run.keyed.riders[Math.max(0, firstFree())].el : null;
    if (run.taught !== at) {
      run.taught = at;
      el.hand.hidden = !at;
      if (at) { const box = (at.querySelector('em') ?? at).getBoundingClientRect(), base = el.hand.parentElement.getBoundingClientRect(); el.hand.style.left = `${box.left - base.left + box.width * 0.72}px`; el.hand.style.top = `${Math.min(base.height - 44, box.top - base.top + box.height * 0.45)}px`; }
    }
    const say = state.trips ? null : offer && !state.orders.length ? t('有人叫外卖！点一下接单') : ready ? t('煮好了！点骑手送出去') : state.orders.length ? t('厨房在煮，等一下') : null;
    if (say !== run.said) {
      run.said = say;
      if (say) { banner('bag', say); clearTimeout(bannerTimer); } else { el.banner.hidden = true; }
    }
    if (state.trips && !run.told && state.riders.every(({ trip }) => !trip)) { run.told = true; banner('helmet', t('送得越快，单子越多')); }
  }

  function pause() {
    if (!run || run.paused) return;
    run.paused = true;
    sfx('tap');
    const back = () => { windowed(null); run.paused = false; run.last = performance.now(); };
    windowed(win(t('暂停'), back, [h('div', { class: 'dlv-pause' }, main(t('继续'), back), btn(t('现在收档'), { cls: 'is-big', go: () => { windowed(null); run.paused = false; run.shift.close(); finish(); } }))], { wide: 270 }));
  }

  function finish() {
    if (!run) return;
    const { shift, lesson } = run, result = shift.result();
    stop();
    if (lesson) on.firstTime('delivery');
    const booked = on.finishDelivery(result);
    bill = { result, booked };
    sfx(result.onTime > 0 ? 'win' : 'lose');
    newSeed();
    showBill();
  }
  function stop() {
    cancelAnimationFrame(run.raf);
    clearTimeout(bannerTimer);
    sizes.disconnect();
    windowed(null);
    run = null; el = null;
    on.deliveryTune(false);
  }

  /* -------------------------------------------------------------- the bill */

  const billAbout = () => [
    t`外卖价 = 店里的价钱 + ${percent(PAY.markup - 1)}。`,
    t`平台抽成 ${percent(PAY.commission[Math.min(PAY.commission.length - 1, rules.centreOf(getSave()).commission)])}（照优惠后的价钱算），抽成再加 ${percent(PAY.tax)} 服务税。外卖中心升级，抽成会降。`,
    t`每个包装盒 RM${PAY.box.toFixed(2)}。迟到：赔客人一半。`,
    t('客人付的运费和小费归骑手，不算你的收入。'),
    t('以上是照大马外卖平台公开的收费做的，数字取整。'),
  ];
  function showBill() {
    const { result, booked } = bill, save = getSave(), centre = rules.centreOf(save), { have } = rules.ticketState(save, on.now());
    const long = ['deal', 'kept', 'tax', 'ads', 'rank', 'ride', 'boxes', 'refund', 'called', 'bonus'].filter((id) => result[id] > 0.004).length > 7;
    const minus = (name, rm) => rm > 0.004 && h('div', { class: 'dlv-line' }, h('span', null, name), h('i', { class: 'nt-gap' }), h('b', null, `−${ringgit(rm)}`));
    const coins = h('b', null, '+0'), up = booked.to > booked.from, news = up ? Object.keys(OPENS).filter((id) => OPENS[id] > booked.from && OPENS[id] <= booked.to) : [];
    const nameOfNew = (id) => PROMOS[id]?.name ?? WEATHER[id]?.name ?? KINDS[id]?.name ?? { jam: t('塞车'), big: t('公司大单'), match: t('球赛夜') }[id];
    const lobbyAgain = () => { bill = null; page.render(); }, news_ = up && [centre.level > 1 && rules.RANKS[booked.to - 1].gives ? rules.GIVES[rules.RANKS[booked.to - 1].gives]() : null, ...news.map(nameOfNew)].filter(Boolean).join(' · ');
    page.el.className = 'nt dlv is-bill';
    page.el.style.setProperty('--behind', `url("${new URL(PIC + 'shift.webp', document.baseURI).href}")`);
    inside.replaceChildren();
    const over = win(null, lobbyAgain, [
      h('div', { class: 'dlv-bill__head' }, h('small', null, t('收档啦')), h('strong', null, `RM ${ringgit(result.net)}`), h('span', null, t('净收入'), result.orders > 0 && h('b', null, glyph('star'), result.rating.toFixed(1)))),
      h('div', { class: 'nt-card dlv-counts' }, [[result.onTime + result.late, t('送到')], [result.quick, t('神速')], [result.late + result.lost, t('迟到／取消'), result.late + result.lost > 0]].map(([n, name, bad]) => h('p', { class: bad ? 'is-bad' : '' }, h('b', null, String(n)), h('small', null, name)))),
      h('div', { class: 'nt-card dlv-lines' + (long ? ' is-long' : '') }, h('div', { class: 'dlv-line is-sum' }, h('span', null, t('外卖营业额')), info(t('账单'), () => billAbout().map((line) => h('p', null, line))), h('i', { class: 'nt-gap' }), h('b', null, ringgit(result.food))),
        minus(t('优惠'), result.deal), minus(t('平台抽成'), result.kept), minus(t('服务税'), result.tax), minus(t('广告'), result.ads), minus(t('排名'), result.rank), minus(t('骑手补贴'), result.ride), minus(t('包装盒'), result.boxes), minus(t('迟到赔偿'), result.refund), minus(t('加钱请骑手'), result.called),
        result.bonus > 0.004 && h('div', { class: 'dlv-line is-plus' }, h('span', null, t('快送奖金')), h('i', { class: 'nt-gap' }), h('b', null, `+${ringgit(result.bonus)}`)),
        h('div', { class: 'dlv-line is-net' }, h('span', null, t('到手')), h('i', { class: 'nt-gap' }), h('b', null, ringgit(result.net))), h('small', { class: 'dlv-beside' }, t`同样的菜在店里卖：RM ${ringgit(result.counter)}`)),
      h('div', { class: 'dlv-got' }, h('div', { class: 'nt-card dlv-got__coins' }, pic('coin'), coins), h('div', { class: 'nt-card dlv-got__rank' }, rankLine(centre))),
      up && h('div', { class: 'dlv-up' }, h('b', null, t`外卖中心 ${booked.to} 级！`), news_ && h('span', null, news_)),
    ], { wide: 320, cls: 'dlv-bill', foot: [btn(t('排班'), { cls: 'is-big', go: lobbyAgain }), main(have > 0 ? t('再开一档') : t('明天再来'), () => { if (have > 0) { bill = null; begin(); } else closeSheet(); }, { cost: have > 0 && ticketMark() })] });
    over.querySelector('.nt-win').prepend(image('cheer', 'dlv-cheer' + (long ? ' is-low' : '')));
    windowed(over);
    setTimeout(() => { if (coins.isConnected) { if (booked.coins > 0) sfx('coin'); countUp(coins, booked.coins); } if (up) sfx('levelup'); }, 500);
  }

  const inside = h('div', { class: 'dlv-in' });
  const page = {
    el: h('section', { class: 'nt dlv', hidden: true }, inside),
    // the shell draws again after every change of the save: a run and a bill stay as they are
    render() { if (!run && !bill) lobby(); },
    opened() { bill = null; choosing = null; newSeed(); page.render(); },
    // left half way (another page was opened): what was brought counts
    closed() {
      if (run) { const result = run.shift.result(); stop(); on.finishDelivery(result); }
      bill = null;
      choosing = null; windowed(null);
    },
  };
  return page;
}
