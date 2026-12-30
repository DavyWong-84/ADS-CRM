// 外卖守店 2.0, the page of a run: what lies over the picture (laneview.js) and what a finger does. The rules are
// game/lane-run.js. guard.js opens it, keeps the clock of the pause and shows the bill afterwards; both share the big words.
//   left: how fast, how much every dish has done, nearer and further away, the 大招 of the 头家; right: every dish with its cards,
//   under them the families that help; at the foot the two of the staff, who are tapped themselves.
import { h, glyph, seenAs } from './dom.js';
import { dishIcon, plainDish } from './dishes.js';
import { goBack, main } from './neat.js';
import { clay, big, facePicture } from './lifeparts.js';
import { createLaneView, ZOOMS } from './laneview.js';
import { LANE, PLATES, HERO, KINS, outAt } from '../game/lane-data.js';
import { t } from '../lang/lang.js';

const BILL_AFTER = 1500, CARD_WAIT = 380, TAKEN = 0.4, SPIN = 3.1, AUTO = 0.9, PASSING = 17;
const SOUND = { bread: 'toss', fling: 'toss', flip: 'toss', blast: 'toss', lance: 'clink', bolt: 'clink', twist: 'pour' }, LOUD = { toss: 0.3, pour: 0.32, clink: 0.36 };
const svg = (inner) => { const box = h('i', { class: 'gl-sign', 'aria-hidden': 'true' }); box.innerHTML = `<svg viewBox="0 0 32 32">${inner}</svg>`; return box; };
const LINE = 'stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"', DARK = 'stroke="#4A2A1E"';
/** The families as pictures of their own shape. */
const SIGN = {
  one: `<path d="M4 15h20a10 10 0 0 1-20 0z" fill="#fff"/><path d="M24 16l6-4" ${LINE}/><path d="M9 11c-2-3 2-4 0-7M15 11c-2-3 2-4 0-7M21 11c-2-3 2-4 0-7" ${LINE}/>`,
  many: `<g ${LINE}><ellipse cx="16" cy="19" rx="13" ry="8"/></g><circle cx="10" cy="18" r="3" fill="#fff"/><circle cx="17" cy="15" r="3" fill="#fff"/><circle cx="21" cy="21" r="3" fill="#fff"/>`,
  fire: '<path d="M16 2c1 6 9 9 9 17a9 9 0 0 1-18 0c0-4 2-6 4-8 0 3 1 4 2 5 1-4 1-9 3-14z" fill="#fff"/><path d="M16 27a4.5 4.5 0 0 1-4.5-4.5c0-3 3-4 4-7 2 2 5 4 5 7A4.5 4.5 0 0 1 16 27z" fill="#F0612E"/>',
  ice: `<g ${LINE}><path d="M16 3v26M4.7 9.5l22.6 13M27.3 9.5l-22.6 13"/><path d="M12 5l4 4 4-4M12 27l4-4 4 4M5 14l5.5-1.5L9 7M27 18l-5.5 1.5L23 25M27 14l-5.5-1.5L23 7M5 18l5.5 1.5L9 25"/></g>`,
  bolt: '<path d="M19 2 6 18h8l-3 12 15-17h-9z" fill="#fff"/>',
  wind: `<g ${LINE}><path d="M3 11h16a4.5 4.5 0 1 0-4.5-4.5"/><path d="M3 17h22a4.5 4.5 0 1 1-4.5 4.5"/><path d="M3 23h11a3.5 3.5 0 1 1-3.5 3.5"/></g>`,
  all: '<path d="M16 3l4 8.5 9 1.1-6.7 6.3 1.8 9.1L16 23.4 7.9 28l1.8-9.1L3 12.6l9-1.1z" fill="#fff"/>',
};
const SUMS = `<path d="M3 28h26" ${DARK} stroke-width="3" stroke-linecap="round"/><rect x="5" y="18" width="6" height="8" rx="1.5" fill="#F6A623" ${DARK} stroke-width="2"/><rect x="13" y="12" width="6" height="14" rx="1.5" fill="#EE5A34" ${DARK} stroke-width="2"/><rect x="21" y="5" width="6" height="21" rx="1.5" fill="#3AA06E" ${DARK} stroke-width="2"/>`;
const LENS = (more) => `<path d="M20.5 20.5 28 28" ${DARK} stroke-width="6" stroke-linecap="round"/><path d="M21 21 27.5 27.5" stroke="#EE5A34" stroke-width="2.6" stroke-linecap="round"/><circle cx="13" cy="13" r="9.6" fill="#D9F1FF" ${DARK} stroke-width="2.6"/>${more.map((d) => `<path d="${d}" ${DARK} stroke-width="2.6" stroke-linecap="round"/>`).join('')}`;
const LENSES = [LENS(['M8.6 13h8.8']), LENS([]), LENS(['M8.6 13h8.8', 'M13 8.6v8.8'])];
export const kinSign = (kin) => svg(SIGN[kin] ?? SIGN.all);

/** @param {object} ctx  of createGuardSheet, and what the two pages share: fight() the run that is on, words { shout, ring, hint, lesson, speak }, pause, finish, purseAt */
export function createLanePage({ el, put, data, icons, plus, on, sfx, toast, getSave, getSettings, setSetting, lean, sizes, fight, words, pause, finish, purseAt, film }) {
  const { guard: rules, guardData: tables } = plus, { SKILLS, ULTS, KINDS } = tables, { shout, ring, hint, lesson, speak } = words;
  const roti = () => h('i', { class: 'gd-cut is-dish', 'aria-hidden': 'true' }), dishPic = (id) => (id === HERO ? roti() : dishIcon(data, icons, plainDish(id)));
  const number = (n) => Math.round(n).toLocaleString('en-US');

  /* --------------------------------------------------------------- the run */

  function start(n, how, again) {
    const canvas = h('canvas', { class: 'gd-canvas' }), g = { lane: true, n, how, canvas, still: false, over: 0, last: performance.now(), raf: 0, held: false, sounds: {}, clock: 0, shouts: [], money: 0, speed: speeds().find((by) => by === getSettings().guardSpeed) ?? 1, fresh: false };
    const view = createLaneView(canvas, { lean, zoom: ZOOMS[getSettings().laneZoom ?? 1] ?? 1, purse: () => (how.coin ? null : g.purse), got: () => { ui.purse.classList.remove('hit'); void ui.purse.offsetWidth; ui.purse.classList.add('hit'); } });
    const ui = { exp: h('i'), lv: h('b', { class: 'gl-lv' }), wave: h('b', { class: 'gl-wave' }), money: h('b'), hp: h('i'), hpn: h('b'), shout: h('div', { class: 'gd-shout', 'aria-live': 'polite' }), hint: h('div', { class: 'gd-hint', hidden: true }), over: h('div', { class: 'gl-over', hidden: true }), far: h('b', { class: 'gl-far', hidden: true }), sums: h('div', { class: 'gl-sums', hidden: true }) };
    ui.purse = h('div', { class: 'gd-purse gl-purse', hidden: !!how.coin }, clay('coin'), ui.money);
    ui.speed = h('button', { class: 'gl-key tk-on', type: 'button', 'aria-label': t('速度'), onclick: faster }, h('b', null, `×${g.speed}`));
    ui.data = h('button', { class: 'gl-key tk-on', type: 'button', 'aria-label': t('伤害'), onclick: () => { sfx('tap'); ui.sums.hidden = !ui.sums.hidden; g.summed = -9; sums(); } }, svg(SUMS));
    ui.lens = h('button', { class: 'gl-key tk-on', type: 'button', 'aria-label': t('远近'), onclick: nearer }, svg(LENSES[getSettings().laneZoom ?? 1]));
    ui.ult = h('button', { class: 'gl-ult tk-on', type: 'button', hidden: !how.hero, onclick: () => { if (g.guard?.useUlt()) ring('fever', 0.9); } }, h('i', { class: 'gl-ult__face' }, h('img', { src: facePicture(how.hero ?? 'chen'), alt: '', draggable: 'false' })), h('b', null, ULTS[how.hero]?.name ?? ''));
    ui.wait = h('div', { class: 'gd-wait' }, how.coin && h('b', null, plus.coinrun.COINRUN.name), h('b', null, t`第 ${n} 关`));
    ui.medals = new Map(how.menu.map(({ id }) => { const { hex, name } = PLATES[id], node = h('button', { class: 'gl-medal tk-on is-off', type: 'button', style: { '--c': hex }, 'aria-label': name, onclick: () => showFar(id) }, h('i', { class: 'gl-medal__rim' }), h('i', { class: 'gl-medal__plate' }), h('i', { class: 'gl-medal__pic' }, dishPic(id)), h('b')); return [id, node]; }));
    // the families that do something for a dish that is along, the strongest three
    const own = [...new Set(how.menu.map(({ id }) => PLATES[id].kin)), 'all'].filter((kin) => how.kin[kin] > 1).sort((a, b) => how.kin[b] - how.kin[a]).slice(0, 3);
    ui.aids = h('div', { class: 'gl-aids' }, own.map((kin) => h('button', { class: 'gl-aid tk-on', type: 'button', style: { '--c': KINS[kin].hex }, 'aria-label': KINS[kin].name, onclick: () => showKin(kin) }, h('i', null, dishPic(how.aids.find((one) => one.kin === kin).id)), kinSign(kin))));
    ui.seats = [0, 1].map((i) => h('button', { class: 'gl-seat tk-on', type: 'button', hidden: true, onclick: () => cry(i) }));
    ui.pause = goBack(pause, { label: t('暂停'), icon: 'pause', cls: 'is-pause' });
    ui.hpBox = h('div', { class: 'gl-hp' }, ui.hp, ui.hpn);
    Object.assign(g, { ui, view, place: () => layout(g) });
    el.className = 'nt gd is-run is-lane';
    put([], null, h('div', { class: 'gd-run gl-run' }, canvas, h('div', { class: 'gl-exp' }, ui.exp), ui.lv, ui.wave, ui.purse, h('div', { class: 'gl-left' }, ui.speed, ui.data, ui.lens), ui.ult, h('div', { class: 'gl-right' }, [...ui.medals.values()]), ui.aids, ui.hpBox, ui.seats, ui.far, ui.sums, ui.shout, ui.hint, ui.pause, ui.wait, ui.over));
    const bosses = how.bosses ?? tables.bossesAt(n), kinds = tables.crewAt(n), crew = [...how.skills.map(({ id }) => id), ...how.beside];
    Promise.all([view.load({ land: tables.groundAt(n), bosses, kinds, menu: how.menu.map(({ id }) => id), crew, hero: how.hero ?? 'chen', beside: how.beside }), new Promise((done) => setTimeout(done, 400))]).then(() => {
      if (fight() !== g) return;
      view.resize(); g.guard = rules.createLane(how);
      if (globalThis.__tk) globalThis.__tk.guard = g.guard;
      purseAt(); layout(g); ui.wait.remove(); g.last = performance.now();
    }).catch((error) => { if (globalThis.__tk) console.error(error); if (fight() !== g) return; ui.pause.replaceWith(goBack(pause)); ui.wait.replaceChildren(h('b', null, t('图片没载到')), main(t('再试一次'), () => again())); });
    // a finger on the road: whoever is there comes first and is hurt more, and the 头家 throws one
    const at = (event, tap) => { if (!g.guard || g.guard.state.pick || g.guard.state.reel || g.still) return; const box = canvas.getBoundingClientRect(), k = seenAs(canvas), px = (event.clientX - box.left) / k, py = (event.clientY - box.top) / k, king = tap && view.kingAt(px, py), { x, y } = king || view.spot(px, py); if (y < LANE.door - 2) return; g.guard.aim(x, y, tap); g.point = [x, y]; };
    canvas.addEventListener('pointerdown', (event) => { g.held = true; canvas.setPointerCapture?.(event.pointerId); at(event, true); hint(null); if (!ui.sums.hidden) ui.sums.hidden = true; });
    canvas.addEventListener('pointermove', (event) => { if (g.held) at(event, false); });
    for (const name of ['pointerup', 'pointercancel']) canvas.addEventListener(name, () => { g.held = false; });
    sizes.disconnect(); sizes.observe(canvas);
    g.raf = requestAnimationFrame(frame);
    return g;
  }
  /** What lies over the picture at its foot goes with it: on a tall phone it is further down. */
  function layout(g) {
    const { view, ui } = g, set = (node, x, y, w = null) => { node.style.left = `${x}px`; node.style.top = `${y}px`; if (w) node.style.width = `${w}px`; }, left = view.page(58, 609), right = view.page(354, 609);
    set(ui.hpBox, left.x, left.y, right.x - left.x);
    ui.seats.forEach((seat, i) => { const p = view.seat(i ? 'right' : 'left'), w = 84 * p.s; set(seat, p.x - w / 2, p.y - 96 * p.s, w); seat.style.height = `${104 * p.s}px`; seat.hidden = !g.guard || i >= g.guard.state.crew.length + g.how.beside.length; });
  }

  /* ---------------------------------------------------------------- the keys */

  const speeds = () => rules.speedsOf(getSave(), on.now()).filter(({ open }) => open).map(({ by }) => by);
  /** One tap, one step faster; after the fastest he has it begins again. */
  function faster() {
    const g = fight(), list = speeds(), i = list.indexOf(g.speed), by = list[(i + 1) % list.length];
    sfx('tap'); g.speed = by; setSetting('guardSpeed', by); g.ui.speed.firstChild.textContent = `×${by}`;
    if (i === list.length - 1 && by < 2 && list.at(-1) < 2 && on.firstTime('g:faster')) toast(t('有月卡或终身卡，就能 ×2'));
  }
  /** The next of the three views; a great boss does not fit into the nearest one: while he is there the key leaves it out. */
  function nearer() { const g = fight(), next = ((getSettings().laneZoom ?? 1) + 1) % ZOOMS.length, i = next === 2 && g.guard?.state.kings.some((m) => m.size === 2) ? 0 : next; sfx('tap'); setSetting('laneZoom', i); g.view.zoom(i); g.ui.lens.replaceChildren(svg(LENSES[i])); setTimeout(() => fight() === g && layout(g), 420); }
  function cry(i) {
    const g = fight(), { crew } = g.guard.state; if (g.still) return;
    if (!crew[i]) { toast(i && g.how.places < 2 ? t('打赢第 10 关，第二位才放技能') : t('S 级员工才有技能')); return; }
    if (!g.guard.useSkill(i)) sfx('tap');
  }
  /** The line of a dish on the road, its name and how far that is; the line of a dish never moves. */
  function showFar(id) {
    const g = fight(), { far, hex, name } = PLATES[id]; if (!g.guard) return;
    sfx('tap'); g.view.reachOf(far, hex);
    const p = g.view.place(0, outAt(far)), box = g.ui.far; box.hidden = false; box.replaceChildren(t`${name} ${far} 米`); box.style.top = `${p.y - 30}px`; clearTimeout(g.farOff); g.farOff = setTimeout(() => { box.hidden = true; }, 2400);
  }
  function showKin(kin) { const g = fight(), { name, own } = KINS[kin], more = Math.round((g.how.kin[kin] - 1) * 1000) / 10; sfx('tap'); toast(t`${name}的菜，伤害 +${more}%` + (g.how.own[kin] && own ? t('，') + own : '')); }
  function sums() {
    const { ui, guard } = fight(); if (ui.sums.hidden || !guard) return;
    const { dealt, hand } = guard.result(), list = dealt.filter(({ id }) => PLATES[id]).map(({ id, share }) => ({ share, hex: PLATES[id].hex, pic: () => dishPic(id) }));
    // what the 大招 and the skills of the staff did stands under the face of the 头家: so the shares are the whole
    if (hand >= 0.005) list.push({ share: hand, hex: '#E0A024', pic: () => h('img', { src: facePicture(fight().how.hero ?? 'chen'), alt: '', draggable: 'false' }) });
    ui.sums.replaceChildren(h('h3', null, t('伤害')), ...list.sort((a, b) => b.share - a.share).map(({ share, hex, pic }) => h('div', null, h('i', null, pic()), h('span', { style: { '--v': `${share * 100}%`, '--c': hex } }, h('i')), h('b', null, `${Math.round(share * 100)}%`))));
  }

  /* ------------------------------------------------------------- what is heard */

  const HEARS = {
    send: ({ mode }) => { const name = SOUND[mode]; if (name) ring(name, LOUD[name], 0.16); },
    done: () => ring('coin', 0.12, 0.18), knock: () => ring('reject', 0.3, 0.2), bite: () => { ring('angry', 0.9); on.knock?.(60); }, bang: () => { ring('angry', 1); on.knock?.(60); }, bolt: () => ring('perfect', 0.3, 0.2), burst: ({ kin }) => ring(kin === 'fire' ? 'pour' : 'plop', 0.34, 0.2),
    in: ({ bang, x, y }) => { if (bang) { ring('error', 0.5); lesson('g:bang', t('它要自爆了，快点它！'), x, y); } },
    wave: ({ n, last, fresh = [] }) => { const first = fresh.find((id) => on.firstTime('g:foe-' + id)); ring('xp', 0.5); if (last && n > 1) shout(t('最后一波'), '', 1.2); else if (first) shout(h('span', { class: 'is-name' }, KINDS[first].name), '', 1.3); },
    boss: ({ boss }) => { shout(h('span', { class: 'is-name' }, boss.name), '', 1.5, true); ring('angry', 0.9); },
    steal: ({ x, y }) => { ring('reject', 0.35); if (fight().how.coin) return; const { purse } = fight().ui; purse.classList.remove('is-robbed'); void purse.offsetWidth; purse.classList.add('is-robbed'); lesson('g:steal', t('飞贼偷了金币，快点它！'), x, y); },
    throw: ({ x, y }) => { ring('toss', 0.22); lesson('g:far', t('它站得远，点它！'), x, y); }, call: ({ x, y }) => { ring('arrive', 0.3); lesson('g:call', t('它会叫小兵，先打它！'), x, y); },
    falls: ({ boss, x, y }) => { ring('lid', boss ? 0.8 : 0.3); lesson('g:rise', t('它还有一条命！'), x, y); }, rises: ({ boss }) => ring('angry', boss ? 0.9 : 0.3), ice: ({ id }) => { ring('lid', 0.6); const p = fight().view.fire(id); if (p && on.firstTime('g:ice')) { hint(t('冻住了，等一下就好'), p); clearTimeout(fight().hinted); fight().hinted = setTimeout(() => fight() && hint(null), 5000); } },
    warn: () => { ring('error', 0.8); if (on.firstTime('g:warn')) hint(t('点 boss 3 下，打断他')); }, break: () => { shout(t('打断！'), '', 1.1, true); ring('perfect', 0.9); on.knock?.(40); hint(null); }, trick: () => { ring('angry', 1); on.knock?.(90); hint(null); },
    felled: () => { ring('win', 0.9); on.knock?.([40, 60, 40]); hint(null); }, life: () => { shout(t('老招牌，再开！'), '', 1.4, true); ring('fever', 0.9); }, mend: () => ring('happy', 0.6),
    join: ({ id }) => { shout(PLATES[id].name, '', 1, true); ring('perfect', 0.8); }, evolve: ({ id, step, gold }) => { shout(gold ? t('超级进化！') : t('进化！'), '', 1.4, true); ring('fever', 1); on.knock?.([40, 50, 60]); fight().ui.medals.get(id).classList.add('is-evo' + step); },
    skill: ({ who }) => { shout(SKILLS[who.id].name, '', 1.2, true); ring('happy', 0.8); }, ult: ({ ult }) => { shout(ult.name, '', 1.2, true); on.knock?.([30, 40, 30]); },
    level: ({ open }) => deal(!!open), over: ({ won }) => { fight().over = 0.001; ring(won ? 'win' : 'lose', 1); shout(won ? t('守住了！') : t('信誉没了'), '', 1.6, true); hint(null); },
  };
  function hear(events) { fight().view.hear(events); for (const e of events) HEARS[e.type]?.(e); }

  function frame(now) {
    const g = fight(); if (!g?.lane) return;
    g.raf = requestAnimationFrame(frame);
    const gone = now - g.last, dt = Math.min(0.05, gone / 1000); g.last = now;
    if (!g.guard || g.still) return;
    if (el.closest('.is-told')) { g.dealt = performance.now(); g.held = false; return; }      // 带教: it stands still while something is told
    const { state } = g.guard; g.clock += dt;
    if (state.pick || state.reel) { choosing(dt); hud(dt); return; }
    if (g.held && g.point) g.guard.aim(...g.point);
    // while a boss is about to do something it goes at the ordinary pace, so that a finger can keep up
    const by = state.kings.some((k) => k.count > 0) ? 1 : g.speed;
    for (let left = dt * by; left > 1e-6 && !state.pick && !state.reel && !g.over;) { const step = Math.min(0.05, left); left -= step; hear(g.guard.step(step)); if (fight() !== g) return; }
    g.view.draw(state, dt * by); hud(dt); g.view.pace(gone);
    if (g.near !== g.view.near()) { g.near = g.view.near(); layout(g); }      // the picture came nearer or went back: the people's keys go with them
    if (g.over) { g.over += dt; if (g.over * 1000 > BILL_AFTER) finish(); }
  }
  const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; }, setVar = (node, name, value) => { if (node[name] !== value) { node[name] = value; node.style.setProperty(name, value); } };
  function hud(dt) {
    const g = fight(), { guard, ui } = g, { state } = guard;
    setVar(ui.exp, '--v', `${Math.round(Math.min(1, state.exp / state.need) * 200) / 2}%`); setText(ui.lv, t`${state.level} 级`); setText(ui.wave, t`${Math.max(1, state.wave)}/${state.waves} 波`);
    setVar(ui.hp, '--v', `${Math.round((state.rep / state.full) * 200) / 2}%`); setText(ui.hpn, number(Math.ceil(state.rep))); ui.hpBox.classList.toggle('is-low', state.rep < state.full * 0.3);
    if ((g.beat = (g.beat ?? 0) + 1) % 10 === 0) g.sum = (g.worth ??= rules.purseOf(getSave(), g.n))(guard.result());
    g.money += ((g.sum ?? 0) - g.money) * Math.min(1, dt * 7); setText(ui.money, big(Math.round(g.money)));
    // five of them on the right: who is on the counter, then who may still come
    if (g.along !== state.dishes.length) { g.along = state.dishes.length; [...new Set([...state.dishes, ...state.all])].forEach((d, i) => { const node = ui.medals.get(d.id); node.style.order = String(i); node.hidden = i > LANE.stands; }); }
    for (const d of state.all) { const node = ui.medals.get(d.id), has = state.dishes.includes(d); if (node.has !== has) { node.has = has; node.classList.toggle('is-off', !has); } if (node.cards !== d.cards) { node.cards = d.cards; setText(node.lastChild, d.cards ? String(d.cards) : ''); const from = d.evo ? LANE.evolves[d.evo - 1] : 0, to = LANE.evolves[d.evo]; setVar(node, '--k', `${to ? Math.round(((d.cards - from) / (to - from)) * 100) : 100}%`); if (d.cards) { node.classList.remove('is-up'); void node.offsetWidth; node.classList.add('is-up'); } } }
    if (state.ult) { const k = 1 - state.ult.left / state.ult.every; setVar(ui.ult, '--k', `${Math.round(k * 100)}%`); ui.ult.classList.toggle('is-ready', k >= 1); }
    ui.seats.forEach((seat, i) => { const c = state.crew[i]; seat.classList.toggle('is-ready', !!c && c.left <= 0); });
    if (g.clock - (g.summed ?? -9) > 0.6) { g.summed = g.clock; sums(); }
    speak(dt);
  }

  /* ---------------------------------------------------- three cards, take one */

  const autoKey = () => { const key = h('button', { class: 'gl-auto tk-on', type: 'button', role: 'switch', 'aria-checked': String(!!getSettings().laneAuto), onclick: () => { sfx('tap'); setSetting('laneAuto', !getSettings().laneAuto); key.setAttribute('aria-checked', String(!!getSettings().laneAuto)); fight().dealt = performance.now(); } }, h('b', null, t('自动选择')), h('i')); return key; };
  const plain = (words) => words.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u2060]/g, '');       // Thai signs above and below a letter take no room of their own
  const strong = (much) => { const secs = /^(.*\d) (วิ)$/.exec(much); return h('strong', { class: !secs && /[^\d.,%×+−\s]/.test(much) && (plain(much).length > 4 || /[\u4E00-\u9FFF]{4}/.test(much)) ? 'is-long' : '' }, secs ? [secs[1], h('u', null, 'วินาที')] : much); };
  const lines = (say) => say.map(([what, much]) => [h('small', null, what), strong(much)]);
  function cardOf(card, i) {
    const shop = card.from === 'shop', join = card.from === 'join', hex = shop ? '#2B7FD8' : PLATES[card.dish].hex;
    return h('button', { class: 'gl-card tk-on' + (card.ripe ? ' is-ripe' : '') + (join ? ' is-join' : ''), type: 'button', style: { '--c': hex, '--i': String(i) }, onclick: (event) => choose(i, event.currentTarget) },
      card.ripe && h('em', null, t('可进化')), h('i', { class: 'gl-card__art' }, shop ? h('img', { src: 'assets/guard/ticket.webp', alt: '' }) : dishPic(card.dish)), !shop && h('i', { class: 'gl-card__kin', style: { '--c': KINS[PLATES[card.dish].kin].hex } }, kinSign(PLATES[card.dish].kin)),
      h('b', null, card.name), join ? [h('small', null, KINS[PLATES[card.dish].kin].name), strong(t('上桌'))] : lines(card.say), card.less < 0 && h('p', null, t`攻击 −${-card.less}%`));
  }
  function deal(first) {
    const g = fight(), { ui, guard } = g; g.held = false; g.chosen = null; g.dealt = performance.now(); g.first = first;
    ring('levelup', 0.7); ui.over.hidden = false; ui.over.className = 'gl-over';
    const film = h('i', { class: 'nt-ad__film' }, glyph('play'));
    ui.over.replaceChildren(h('h2', null, first ? t('先上哪一道？') : t('选一张')), h('div', { class: 'gl-hand' }, guard.state.pick.map(cardOf)), h('div', { class: 'gl-foot' }, autoKey(), !first && !guard.state.fresh && h('button', { class: 'nt-main tk-on gl-again', type: 'button', onclick: fresh }, h('span', null, film, t('刷新')))));
  }
  /** Three other cards, once a run, for an advertisement (none is connected yet: a card with a short countdown stands in; with a 月卡 or a 免广告卡 at once). */
  function fresh() {
    const g = fight(), done = () => { if (fight() === g && g.guard.again()) deal(false); };
    if (g.chosen !== null) return;
    film(el, done);
  }
  function choose(i, node) {
    const g = fight(); if (g.chosen !== null || performance.now() - g.dealt < CARD_WAIT) return;
    g.chosen = i; g.took = g.clock; ring('buy', 0.8, 0);
    for (const one of node.parentElement.children) one.classList.add(one === node ? 'is-chosen' : 'is-gone');
  }
  /** Which one he would take who lets it choose: what makes a dish evolve, then the dish that has the most cards already. */
  function best(cards) { const { state } = fight().guard, worth = (card) => (card.ripe ? 50 : 0) + (card.from === 'dish' ? card.count * 3 : card.from === 'join' ? (state.dishes.length < 3 ? 20 : 1) : card.id === 'mend' ? (state.rep < state.full * 0.5 ? 30 : 0) : 6) + (card.rare ?? 0); return cards.map((card, i) => [worth(card), i]).sort((a, b) => b[0] - a[0])[0][1]; }
  function choosing(dt) {
    const g = fight(), { state } = g.guard, auto = getSettings().laneAuto && performance.now() - g.dealt > AUTO * 1000, hand = g.ui.over.querySelector('.gl-hand');
    if (state.reel) { spinning(dt); return; }
    if (g.chosen === null) { if (auto && !el.querySelector('.nt-adbox')) { const i = best(state.pick); choose(i, hand.children[i]); } return; }
    if (g.clock - g.took < TAKEN) return;
    const card = state.pick[g.chosen]; g.chosen = null; g.guard.take(state.pick.indexOf(card));
    if (state.reel) { turn(); return; }
    close();
    if (card.from === 'dish') { const d = state.dishes.find(({ id }) => id === card.dish), goal = LANE.evolves[d.evo]; if (goal) g.view.tag(d.id, d.evo ? t`二次进化 ${d.cards}/${goal}` : t`进化 ${d.cards}/${goal}`, 2.4); }
    else if (card.from === 'shop') shout(card.name, '', 0.8);
  }
  function close() { const { ui } = fight(); ui.over.hidden = true; ui.over.replaceChildren(); fight().last = performance.now(); }

  /* ------------------------------------------------------------ the evolution */

  /** A reel that runs to the left, slower and slower, and stops with three gifts in the frame; one of them is taken. */
  function turn() {
    const g = fight(), { ui, guard } = g, { reel } = guard.state, d = guard.state.dishes.find(({ id }) => id === reel.dish), { hex } = PLATES[d.id];
    const gift = (one, key = null) => h(key === null ? 'div' : 'button', { class: 'gl-card is-gift' + (one.gold ? ' is-gold' : ''), style: { '--c': one.gold ? '#F6B21E' : '#3F87D9' }, ...(key === null ? {} : { type: 'button', onclick: (event) => grasp(key, event.currentTarget) }) }, h('i', { class: 'gl-card__art' }, dishPic(d.id)), h('b', null, one.name), lines(one.say));
    const pass = Array.from({ length: PASSING }, (_, i) => reel.all[(i * 5 + d.cards) % reel.all.length]), strip = h('div', { class: 'gl-strip' }, pass.map((one) => gift(one)), reel.frame.map((one, i) => gift(one, i)), [0, 1].map((i) => gift(reel.all.filter((one) => !reel.frame.includes(one) && !one.gold)[i] ?? reel.all[1])));
    ui.over.hidden = false; ui.over.className = 'gl-over is-reel'; g.spun = 0; g.chosen = null; g.stopped = false; ring('levelup', 0.9, 0);
    ui.over.replaceChildren(h('h2', null, reel.step > 1 ? t('二次进化') : t('进化')), h('div', { class: 'gl-star', style: { '--c': hex } }, h('i'), dishPic(d.id)), h('div', { class: 'gl-reel' }, strip, h('i', { class: 'gl-glass' })), h('div', { class: 'gl-foot' }, autoKey()));
    const one = strip.children[1].offsetLeft - strip.children[0].offsetLeft; g.reel = { strip, one, far: one * PASSING, last: 0 };
  }
  function spinning(dt) {
    const g = fight(), r = g.reel, { state } = g.guard, one = r.strip.children[1].offsetLeft - r.strip.children[0].offsetLeft;
    if (one !== r.one) { Object.assign(r, { one, far: one * PASSING }); if (g.stopped) r.strip.style.transform = `translateX(${-r.far}px)`; }      // the page has another width now
    if (!g.stopped) {
      g.spun += dt; const q = Math.min(1, g.spun / SPIN), way = r.far * (1 - (1 - q) ** 3.2); r.strip.style.transform = `translateX(${-way}px)`;
      const n = Math.floor(way / r.one + 0.5); if (n !== r.last) { r.last = n; ring('tap', 0.5, 0.05); }
      if (q >= 1) { g.stopped = true; g.dealt = performance.now(); g.ui.over.classList.add('is-stopped'); ring(state.reel.lucky ? 'fever' : 'perfect', 0.9, 0); if (state.reel.lucky) on.knock?.([30, 40, 30]); }
      return;
    }
    if (g.chosen === null) { if (getSettings().laneAuto && performance.now() - g.dealt > AUTO * 1000) { const i = Math.max(0, state.reel.frame.findIndex((one) => one.gold)); grasp(i, r.strip.children[PASSING + i]); } return; }
    if (g.clock - g.took < TAKEN) return;
    const i = g.chosen; g.chosen = null; g.guard.evolve(i); close();
  }
  function grasp(i, node) {
    const g = fight(); if (!g.stopped || g.chosen !== null || performance.now() - g.dealt < 250) return;
    g.chosen = i; g.took = g.clock; ring('buy', 0.8, 0); for (const one of node.parentElement.children) one.classList.add(one === node ? 'is-chosen' : 'is-gone');
  }
  return { start };
}
