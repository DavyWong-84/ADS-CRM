// 外卖中心: three pages in one sheet. The lobby (who works, what is spent on being found), the run (above the town to look
// at, below everything to tap: new orders, bags, riders) and the bill with every layer of what an order costs.
// The rules and the run itself are in game/delivery.js; the pictures were drawn for these pages (assets/delivery).
import { h, glyph, prefersLessMotion } from './dom.js';
import { infoWindow } from './parts.js';
import { dishIcon, plainDish } from './dishes.js';
import { staffIcon, GRADE_COLOURS } from './lifeicons.js';
import { clay, big } from './lifeparts.js';
import { topBar, redButton, creamButton, yellowButton, fitted } from './levelpages.js';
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
const percent = (share) => `${Math.round(share * 1000) / 10}%`;

/** @param {object} ctx as for createMenus, with `extra` (plusmenus.js) */
export function createDelivery({ data, icons, on, sfx, toast, closeSheet, getSave, plus, extra }) {
  const rules = plus.delivery, { DELIVERY, PAY, PROMOS, PROMO_ORDER, WEATHER, EVENTS, OPENS, COOKS, RIDERS, BOX, CALL_RM, MAP, SHOP } = rules;
  const { GRADES } = plus.staff, nameOf = (one) => (one.temp ? t('临时工') : plus.staff.staffName(one));
  const pictureOf = (id) => dishIcon(data, icons, plainDish(id));
  const image = (name, cls = '') => h('img', { class: cls, src: `${PIC}${name}.webp`, alt: '', draggable: 'false' });
  const face = (one, cls = '') => h('span', { class: 'dlv-face ' + cls, style: { '--grade': GRADE_COLOURS[one.grade] } }, staffIcon(one));
  const letter = (one) => h('i', { class: 'dlv-letter', style: { '--grade': GRADE_COLOURS[one.grade] } }, GRADES[one.grade].letter);
  const infoButton = (title, lines) => h('button', { class: 'tkc-info tk-on', type: 'button', 'aria-label': t`${title}：说明`, onclick: () => infoWindow(page.el, title, lines().map((line) => h('p', null, line))) }, '!');

  let tab = 'team', run = null, bill = null, seed = 0;
  const newSeed = () => { seed = (Math.random() * 2147483647) | 1; };

  /* ----------------------------------------------------------------- lobby */

  const about = () => [
    t('接单 → 厨房煮好 → 点骑手送出去。越早送到，骑手小费越多；迟到赔一半。'),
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
    return h('div', { class: 'dlv-tickets', 'aria-label': t`外卖券 ${have} 张` }, sign('ticket'), h('b', null, `${have}/${most}`));
  }

  function forecast(centre) {
    const skies = rules.forecastOf(seed, lessonDue(), centre.level);
    return h('div', { class: 'dlv-forecast', 'aria-label': t('今天的天气') }, skies.map(({ id }, i) => [i > 0 && glyph('next'), h('span', null, sign(id), h('small', null, WEATHER[id].name))]));
  }

  function rankStrip(centre) {
    const { level, name, done, from, next } = centre, share = next ? (done - from) / (next.from - from) : 1;
    return h('div', { class: 'dlv-rank' }, h('b', { class: 'dlv-rank__no' }, String(level)), h('span', null, name),
      h('div', { class: 'dlv-rank__bar' }, h('i', { style: { width: `${Math.round(share * 100)}%` } }), h('em', null, next ? `${done}/${next.from}` : t`${done} 单`)));
  }

  function seat(where, one, i) {
    const good = where === 'cooks' ? COOKS[one.grade] : RIDERS[one.grade];
    return h('li', null, h('button', { class: 'dlv-seat tk-on', type: 'button', 'aria-label': t`换人：${nameOf(one)}`, onclick: () => { sfx('tap'); choose(where, i); } },
      face(one), one.temp ? null : letter(one), where === 'riders' && h('i', { class: 'dlv-helmet', style: { '--own': RIDER_COLOURS[i] } }), h('b', { style: fitted(nameOf(one)) }, nameOf(one)),
      h('small', null, where === 'riders' ? t`一趟 ${BOX[one.grade]} 袋` : good > 1 ? t`快 ${percent(good - 1)}` : one.temp ? t('顶班') : GRADES[one.grade].name), h('i', { class: 'dlv-swap' }, glyph('swap'))));
  }
  function teamPage(centre) {
    const team = rules.teamOf(getSave()), row = (where, name) => [
      h('h3', { class: 'dlv-head' }, h('span', null, name), where === 'cooks' && yellowButton(t('自动排班'), () => { on.placeHelpers(); sfx('serve'); toast(t('安排好了')); }, 'dlv-small')),
      h('ul', { class: 'dlv-seats', style: { '--seats': Math.max(3, centre[where]) } }, team[where].map((one, i) => seat(where, one, i)), centre[where] < 3 && h('li', { class: 'dlv-later' }, glyph('lock'), t`${rules.RANKS.findIndex(({ gives }) => gives === where) + 1} 级开放`))];
    return [row('cooks', t('厨房')), row('riders', t('骑手'))];
  }
  // everybody who can take the place, best first
  function choose(where, index) {
    const save = getSave(), team = rules.teamOf(save), now = team[where][index], jobOf = (id) => (team.cooks.some((one) => one.id === id) ? t('在厨房') : team.riders.some((one) => one.id === id) ? t('在送餐') : null);
    const people = rules.helpers(save, where);
    infoWindow(page.el, where === 'cooks' ? t('谁来煮？') : t('谁来送？'), !people.length ? h('p', null, t('还没有员工，先请临时工顶着。去「抽卡」招聘员工，煮得更快、送得更多。'))
      : h('ul', { class: 'dlv-people' }, people.map((one) => h('li', null, h('button', { class: 'dlv-person tk-on' + (one.id === now.id ? ' is-here' : ''), type: 'button', onclick: () => {
        if (one.id !== now.id) on.placeHelper(where, index, one.id);
        sfx('serve');
        page.el.querySelector(':scope > .tk-note-over')?.remove();
      } }, face(one), letter(one), h('span', null, h('b', null, nameOf(one)), h('small', null, [where === 'cooks' ? (COOKS[one.grade] > 1 ? t`煮得快 ${percent(COOKS[one.grade] - 1)}` : GRADES[one.grade].name) : t`一趟 ${BOX[one.grade]} 袋`, where === 'riders' && RIDERS[one.grade] > 1 && t`骑得快 ${percent(RIDERS[one.grade] - 1)}`].filter(Boolean).join(' · '))),
      one.id === now.id ? glyph('check') : jobOf(one.id) && h('em', null, jobOf(one.id)))))));
  }

  const STEPS = () => [t('不开'), t('小'), t('中'), t('大')];
  function promoPage(centre) {
    const chosen = rules.promoFor(centre.level, getSave().delivery.promo), cost = (id, step) => (id === 'ride' ? `RM${PROMOS[id].cost[step]}` : percent(PROMOS[id].cost[step]));
    const guests = Math.round(rules.pullOf(chosen, getSave().delivery.rating) / rules.pullOf({ ads: 0, rank: 0, ride: 0, deal: 0, ...Object.fromEntries(PROMO_ORDER.filter((id) => chosen[id] === null).map((id) => [id, null])) }, getSave().delivery.rating) * 100 - 100);
    return h('div', { class: 'dlv-promos' }, PROMO_ORDER.slice().sort((a, b) => OPENS[a] - OPENS[b]).map((id) => {
      const step = chosen[id], shut = step === null, price = shut ? '' : step ? (id === 'ride' ? t`每单 ${cost(id, step)}` : t`扣 ${cost(id, step)}`) : t('不花钱');
      return h('div', { class: 'dlv-promo' + (shut ? ' is-shut' : '') }, sign(id), h('div', { class: 'dlv-promo__name' }, h('b', { style: fitted(PROMOS[id].name) }, PROMOS[id].name), shut ? null : h('small', { style: fitted(price) }, price)),
        shut ? h('span', { class: 'dlv-promo__lock' }, glyph('lock'), t`${OPENS[id]} 级开放`)
          : h('div', { class: 'dlv-steps', role: 'group', 'aria-label': PROMOS[id].name }, STEPS().map((name, i) => h('button', { class: 'dlv-step tk-on' + (i === step ? ' is-on' : ''), type: 'button', 'aria-pressed': String(i === step), onclick: () => { if (i !== step) { on.promote(id, i); sfx(i > step ? 'plop' : 'tap'); } } }, name))));
    }),
    h('p', { class: 'dlv-more' }, clay('staff'), h('span', null, t('客人')), h('b', null, `+${guests}%`), infoButton(t('推广'), promoAbout)));
  }

  const lessonDue = () => !getSave().seen.delivery;
  function lobby() {
    const save = getSave(), centre = rules.centreOf(save), { have } = rules.ticketState(save, on.now()), promos = centre.level >= OPENS.deal;
    if (!promos) tab = 'team';
    const go = redButton(have > 0 ? t('开档') : t('今天的券用完了'), begin, have > 0 && h('span', { class: 'dlv-price' }, sign('ticket'), '1'));
    go.classList.add('dlv-go');
    go.disabled = have < 1;
    const turn = (to, name) => h('button', { class: 'tkc-tab tk-on' + (tab === to ? ' is-on' : ''), type: 'button', role: 'tab', 'aria-selected': String(tab === to), onclick: () => { if (tab !== to) { tab = to; sfx('tap'); page.render(); } } }, name);
    inside.className = 'dlv-in';
    inside.replaceChildren(
      topBar(DELIVERY.name, { label: t('返回'), go: closeSheet }, ticketPill()),
      h('div', { class: 'dlv-scene' }, h('div', { class: 'dlv-scene__pic', style: { 'background-image': `url("${PIC}shift.webp")` } }), infoButton(DELIVERY.name, about), forecast(centre)),
      h('div', { class: 'dlv-board' }, rankStrip(centre),
        promos && h('div', { class: 'tkc-tabs dlv-tabs', role: 'tablist' }, turn('team', t('排班')), turn('promo', t('推广'))),
        h('div', { class: 'tkc-board__in dlv-page' + (promos ? '' : ' is-alone') }, tab === 'team' ? teamPage(centre) : promoPage(centre))),
      h('div', { class: 'tkb-foot tkc-foot' }, go));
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
      jam: h('div', { class: 'dlv-jam', hidden: true }), banner: h('div', { class: 'dlv-banner', hidden: true }), hand: h('i', { class: 'dlv-hand', hidden: true }, glyph('hand')),
      offers: h('div', { class: 'dlv-offers', style: { '--most': run.centre.offers } }), bags: h('div', { class: 'dlv-bags', style: { '--bags': DELIVERY.shelf } }), riders: h('div', { class: 'dlv-riders', style: { '--riders': state.riders.length } }),
      movers: state.riders.map((_, i) => h('i', { class: 'dlv-mover', style: { 'background-image': `url("${PIC}riders.webp")` } })),
    };
    el.town = h('div', { class: 'dlv-town' }, image('map', 'dlv-town__pic'), el.jam, el.ways, h('div', { class: 'dlv-movers' }, el.movers), el.pins, el.pops);
    el.map = h('div', { class: 'dlv-map' }, h('div', { class: 'dlv-map__back', style: { 'background-image': `url("${PIC}map.webp")` } }), el.town, h('i', { class: 'dlv-rain' }), h('i', { class: 'dlv-dark' }), el.banner);
    inside.className = 'dlv-in is-run';
    inside.replaceChildren(
      h('header', { class: 'dlv-top' }, h('button', { class: 'tkb-round tk-on', type: 'button', 'aria-label': t('暂停'), onclick: pause }, glyph('pause')),
        h('div', { class: 'dlv-time' }, clay('clock'), el.time), el.sky, h('div', { class: 'dlv-money' }, 'RM', el.money)),
      el.map,
      h('div', { class: 'dlv-desk' + (state.riders.length > 2 ? ' has-crew' : '') }, el.offers, el.bags, el.riders, el.hand));
    run.keyed = { pins: new Map(), offers: new Map(), bags: new Map(), riders: [] };
    el.offers.replaceChildren(...Array.from({ length: run.centre.offers }, () => h('div', { class: 'dlv-slot' })));
    el.riders.replaceChildren(...state.riders.map((rider, i) => {
      const node = { status: h('small'), act: h('em') };
      node.el = h('button', { class: 'dlv-rider tk-on', type: 'button', style: { '--own': RIDER_COLOURS[i] }, onclick: () => tapRider(i) }, h('span', { class: 'dlv-rider__face' }, face(rider.who), h('i', { class: 'dlv-helmet' })), h('span', { class: 'dlv-rider__text' }, h('b', { style: fitted(nameOf(rider.who)) }, nameOf(rider.who)), node.status), node.act);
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
    el.town.style.top = `${over > 0 ? -over * 0.78 : -over / 2}px`;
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
    const next = shift.skies()[1];
    if (next) set(run.skyLeft, String(Math.ceil(state.sky.left)));

    // new orders keep their place on the counter until they are taken or gone
    const slots = [...el.offers.children];
    for (const [id, card] of keyed.offers) if (!state.offers.some((one) => one.id === id)) { keyed.offers.delete(id); card.slot.replaceChildren(); card.slot.classList.remove('is-full', 'is-big', 'is-poor'); }
    for (const order of state.offers) {
      let card = keyed.offers.get(order.id);
      if (!card) {
        const slot = slots.find((one) => !one.classList.contains('is-full'));
        if (!slot) continue;
        card = { slot, bar: h('i') };
        slot.classList.add('is-full');
        slot.classList.toggle('is-big', order.big);
        slot.classList.toggle('is-poor', order.pay < 1);
        slot.replaceChildren(h('button', { class: 'dlv-offer tk-on', type: 'button', 'aria-label': t`接单：${order.spot.name}`, onclick: () => take(order.id) },
          h('span', { class: 'dlv-offer__wait' }, card.bar), h('i', { class: 'dlv-no' }, String(order.no)), h('span', { class: 'dlv-offer__pic' }, pictureOf(order.dishes[0].id), order.dishes.length > 1 && h('b', null, `×${order.dishes.length}`)),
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
      if (bag.cook !== cook) { bag.cook = cook; bag.who.replaceChildren(...(cook ? [face(cook)] : [])); }
      set(bag.left, order.left >= 0 ? `${Math.ceil(order.left)}"` : t('迟了'));
      bag.el.classList.toggle('is-ready', order.state === 'ready');
      bag.el.classList.toggle('is-picked', order.state === 'ready' && go.includes(order.id));
      bag.el.classList.toggle('is-soon', order.left < LATE_SOON);
    }
    el.offers.classList.toggle('is-shut', inside_.length >= DELIVERY.shelf);

    // riders
    state.riders.forEach((rider, i) => {
      const node = keyed.riders[i], count = rider.trip || rider.away ? 0 : pickedFor(i).length, open = rider.trip ? rider.trip.legs.filter(({ order }) => order !== null).length : 0;
      const look = rider.away ? 'away' : rider.trip ? 'out' : count ? 'go' : 'free';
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
      const look = `dlv-pin is-${order.state}` + (order.big ? ' is-big' : '') + (order.state !== 'offer' && order.left < LATE_SOON ? ' is-soon' : '') + (go.includes(order.id) ? ' is-picked' : '');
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
    const node = h('div', { class: `dlv-pop ${cls}`, style: { left: `${Math.min(88, Math.max(12, spot.x / MAP.w * 100))}%`, top: `${Math.max(spot.y, run.cut + 96 / run.scale) / MAP.h * 100}%` } }, inner);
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
      case 'offer': if (state.time > 1 || state.waiting) sfx('arrive'); break;
      case 'ready': sfx('clink'); break;
      case 'sent': if (run.lesson) on.firstTime('delivery'); break;
      case 'brought':
        sfx(event.late ? 'reject' : 'coin');
        if (!event.late) on.knock(12);
        pop(event.spot, event.late ? 'is-late' : 'is-good', h('b', null, `+${ringgit(event.paid)}`), h('small', null, event.late ? t('迟到，赔一半') : [event.tip > 0 ? t`小费 ${event.tip.toFixed(1)}` : WORDS()[event.note % 6]]));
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
    if (state.trips && !run.told && state.riders.every(({ trip }) => !trip)) { run.told = true; banner('helmet', t('越快送到，小费越多')); }
  }

  function pause() {
    if (!run || run.paused) return;
    run.paused = true;
    sfx('tap');
    const back = () => { box.remove(); run.paused = false; run.last = performance.now(); };
    const box = h('div', { class: 'dlv-pause' }, h('div', { class: 'dlv-pause__in' }, h('h3', null, t('暂停')), redButton(t('继续'), back), creamButton(t('现在收档'), () => { box.remove(); run.paused = false; run.shift.close(); finish(); })));
    page.el.append(box);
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
    page.el.querySelector(':scope > .dlv-pause')?.remove();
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
    const minus = (name, rm) => rm > 0.004 && h('div', { class: 'dlv-line' }, h('span', null, name), h('b', null, `−${ringgit(rm)}`));
    const coins = h('b', null, '+0'), up = booked.to > booked.from, news = up ? Object.keys(OPENS).filter((id) => OPENS[id] > booked.from && OPENS[id] <= booked.to) : [];
    const nameOfNew = (id) => PROMOS[id]?.name ?? WEATHER[id]?.name ?? { jam: t('塞车'), big: t('公司大单'), match: t('球赛夜') }[id];
    const again = redButton(have > 0 ? t('再开一档') : t('明天再来'), () => { if (have > 0) { bill = null; begin(); } else closeSheet(); }, have > 0 && h('span', { class: 'dlv-price' }, sign('ticket'), '1'));
    inside.className = 'dlv-in is-bill';
    inside.replaceChildren(...[
      topBar(t('收档啦'), { label: t('返回'), go: () => { bill = null; page.render(); } }, ticketPill()),
      h('div', { class: 'dlv-cheer', 'aria-hidden': 'true' }, image('cheer'), result.orders > 0 && h('span', { class: 'dlv-stars' }, h('i', { class: 'tk-glyphstar' }, glyph('star')), result.rating.toFixed(1))),
      h('div', { class: 'dlv-receipt' }, infoButton(t('账单'), billAbout),
        h('h3', null, t('今晚战绩')),
        h('div', { class: 'dlv-counts' }, h('p', null, h('b', null, String(result.onTime + result.late)), t('送到')), h('p', null, h('b', null, String(result.onTime)), t('准时')), h('p', { class: result.late + result.lost ? 'is-bad' : '' }, h('b', null, String(result.late + result.lost)), t('迟到／取消'))),
        h('div', { class: 'dlv-lines' },
          h('div', { class: 'dlv-line is-sum' }, h('span', null, t('外卖营业额')), h('b', null, `RM ${ringgit(result.food)}`)),
          minus(t('优惠'), result.deal), minus(t('平台抽成'), result.kept), minus(t('服务税'), result.tax), minus(t('广告'), result.ads), minus(t('排名'), result.rank), minus(t('骑手补贴'), result.ride), minus(t('包装盒'), result.boxes), minus(t('迟到赔偿'), result.refund), minus(t('加钱请骑手'), result.called)),
        h('div', { class: 'dlv-net' }, h('span', null, t('净收入')), h('b', null, `RM ${ringgit(result.net)}`)),
        h('p', { class: 'dlv-beside' }, t`同样的菜在店里卖：RM ${ringgit(result.counter)}`)),
      h('div', { class: 'dlv-got' }, h('div', { class: 'dlv-got__coins' }, clay('coin'), coins), rankStrip(centre)),
      up && h('div', { class: 'dlv-up' }, h('b', null, t`外卖中心 ${booked.to} 级！`), h('span', null, [centre.level > 1 && rules.RANKS[booked.to - 1].gives ? rules.GIVES[rules.RANKS[booked.to - 1].gives]() : null, ...news.map(nameOfNew)].filter(Boolean).join(' · '))),
      h('div', { class: 'tkb-foot is-bill' }, creamButton(t('排班'), () => { bill = null; page.render(); }), again)].filter(Boolean));
    setTimeout(() => { if (coins.isConnected) { if (booked.coins > 0) sfx('coin'); extra.countUp(coins, booked.coins); } if (up) sfx('levelup'); }, 500);
  }

  const inside = h('div', { class: 'dlv-in' });
  const page = {
    el: h('section', { class: 'tk-sheet dlv', hidden: true }, inside),
    // the shell draws again after every change of the save: a run and a bill stay as they are
    render() { if (!run && !bill) lobby(); },
    opened() { bill = null; newSeed(); page.render(); },
    // left half way (another page was opened): what was brought counts
    closed() {
      if (run) { const result = run.shift.result(); stop(); on.finishDelivery(result); }
      bill = null;
      for (const over of page.el.querySelectorAll(':scope > .tk-note-over')) over.remove();
    },
  };
  return page;
}
