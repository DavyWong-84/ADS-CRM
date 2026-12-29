// The way of a venue: a street that is walked along. The 头家 stands at the level to play next; behind him lie the
// stops that have been passed, each with its stars; a few more are to be seen ahead, and further on the street is
// lost in the haze: how long it is stays open. The street is one picture per venue (assets/road/<venue>.webp, four
// stops long) that joins on to itself.
import { h, glyph, prefersLessMotion, seenAs } from './dom.js';
import { page, win, btn, goBack, coinPill, pill, main, cost, chips, progress, pic, tickMark } from './neat.js';
import { DECOR_NAMES } from '../art/front/names.js';
import { decorSlots, chestSlots, decorState, shownVersion, levelNumber } from '../game/growth.js';
import { roundStart, bossLevels } from '../game/balance.js';
import { BOSSES, dropsOf } from '../game/boss.js';
import { bossPic } from './bosspic.js';
import { ingredientIcon, ingredientName } from './dishes.js';
import { shopPicture } from './townplan.js';
import { levelGate } from './venues.js';
import { ORDER_SHOWN, LOOK_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';
import { decorPic } from './decorpic.js';

const PIC = 'assets/road/', WIDE = 900, STEP = 400, SWAY = 200;      // px of the street's picture: its width, from stop to stop, how far the road swings
const AHEAD = 3;                          // stops shown beyond the next one
const STAND = ORDER_SHOWN ? 0.55 : 0.62;                       // where on the page the 头家 comes to stand, from the top
const WALK_MS = 1250, THEN_MS = 420, HOPS = 3;
const xOf = (p) => 0.5 + (SWAY / WIDE) * Math.cos(Math.PI * p);
const img = (src, cls = '') => h('img', { class: cls, src, alt: '', draggable: 'false', decoding: 'async' });

/**
 * @param {object} ctx as for createMenus
 * @param {object} of  what the menus know: starsOf, isLevelOpen, nextIn, accessOf, knownStage, stageIds, chestOf, endless
 */
export function createRoad(ctx, of) {
  const { data, icons, on, sfx, show, toast, getSave, closeSheet } = ctx, { STAMINA, staminaState } = ctx.plus.daily;
  const scroller = h('div', { class: 'nw-scroll' }), column = h('div', { class: 'nt-in' }), el = h('section', { class: 'nt nw-road', hidden: true }, scroller, h('i', { class: 'nw-fog' }), column);
  let frame = 0, timer = 0, stop = null, view = null;       // the walk that is going on; what the page shows

  const rowOf = (stageId) => [...decorSlots(data, stageId).map((slot) => ({ slot, decor: true })), ...chestSlots(data, stageId).map((slot) => ({ slot }))];
  const bossAt = (stageId) => new Set(bossLevels(stageId).map(([number]) => number));
  const place = (node, p, z = 0, aside = 0) => { node.style.setProperty('--x', ((xOf(p) + aside) * 100).toFixed(3) + '%'); node.style.setProperty('--p', p.toFixed(4)); node.style.zIndex = String(4000 - Math.round(p * 10) + z); return node; };
  const short = (gate) => Math.max(0, ctx.plus.hero.xpFor(gate) - getSave().hero.xp).toLocaleString('en-US');
  const start = (level) => { if (walking()) return; clearTimeout(timer); show('intro', { level }); };

  /** The level the 头家 needs for a stop of an open venue whose turn has come; 0 when it is not that. */
  const gateOf = (stageId, stage, i) => (of.accessOf(stageId).open && (i === 0 || of.starsOf(stage.levels[i - 1].id) > 0) ? levelGate(getSave(), data, stageId, i) : 0);
  /** A stop of the road: passed (its stars), the one to play, or still to come. */
  function plate(stageId, stage, i, now) {
    const level = stage.levels[i], stars = of.starsOf(level.id), open = of.isLevelOpen(stage, i), number = levelNumber(data, stageId, i), done = stars > 0, gate = !open && gateOf(stageId, stage, i);
    return place(h('button', { class: `nw-stop tk-on ${now ? 'is-now' : done ? 'is-done' : open ? 'is-open' : 'is-ahead'}`, type: 'button', 'data-i': i, 'aria-label': t`第 ${number} 关 ${level.name}` + (open ? '' : t('（未解锁）')),
      onclick: () => { if (walking()) return; if (open) start(level); else { sfx('tap'); toast(gate ? t`头家 ${gate} 级，就开 ${number}` + (ORDER_SHOWN ? ` · ${t`还差 ${short(gate)} 经验`}` : '') : t('先在上一关拿到一颗星')); } } },
      h('b', null, String(number)), done && !now && h('span', { class: 'nw-stars' }, [0, 1, 2].map((k) => h('i', { class: k < stars ? 'is-on' : '' }, glyph('star')))),
      gate ? h('em', null, glyph('lock'), t`${gate} 级`) : bossAt(stageId).has(i + 1) && !done && !now && h('u', null, glyph('flame'))), i);
  }

  /** What three levels bring together: a decoration for the shop, later a chest. */
  function gift({ slot, decor }, stageId, last) {
    let picture, got, go, label;
    if (decor) {
      const state = decorState(getSave(), slot); got = state.version !== null; label = DECOR_NAMES[slot.id].kind;
      picture = decorPic(slot.id, shownVersion(getSave(), slot) ?? 0);
      go = () => { sfx('tap'); toast(got ? t`${label}：已经拿到，在「建筑」里换` : t`${label}：过了这里就拿到`); };      // hung up on the page 建筑
    } else { const card = of.chestOf(slot); got = card.got > 0; label = t('宝箱'); picture = img(`assets/ui/${got ? 'chest-open' : 'chest'}.webp`); go = card.go; }
    return place(h('button', { class: `nw-gift tk-on${got ? ' is-got' : ''}${decor ? ' is-decor' : ''}`, type: 'button', 'aria-label': label, onclick: () => { if (!walking()) go(); } }, picture, got && tickMark()), last + 0.5, 1, (last % 2 ? 1 : -1) * 0.07);
  }
  /** Between two rounds: the name of the part of the story that begins there. */
  const chapter = (stageId, turn) => {
    const part = data.STORY[stageId]?.rounds[turn];
    return part && place(h('button', { class: 'nw-chapter tk-on', type: 'button', onclick: () => { sfx('tap'); toast(part.start); } }, part.title), roundStart(stageId, turn) - 0.5, 2);
  };
  /** Behind the last stop: the shop this one grows into. */
  function grown(stageId, at) {
    const next = of.stageIds[of.stageIds.indexOf(stageId) + 1];
    if (!next) return null;
    const open = of.accessOf(next).open;
    return place(h('button', { class: 'nt-card nw-next tk-on', type: 'button', onclick: () => { if (open) show('map', { stageId: next }); } }, img(shopPicture(next, null, true)), h('b', null, open ? t`进${data.STAGES[next].name}` : t`下一间：${data.STAGES[next].name}`), glyph(open ? 'next' : 'lock')), at, 2);
  }
  /** The 头家, who cooks where he stands. */
  const person = (level) => h('button', { class: 'nw-you tk-on', type: 'button', 'aria-label': t('开档'), onclick: () => start(level) }, h('span', null, img(`${PIC}hero-${ctx.plus.hero.figureOf(getSave()) ?? 'chen'}.webp`)));

  /* ---------------------------------------------------------------- walking */
  // the tap that cuts the walk short is not one on what lies under the finger
  let skipped = 0;
  const walking = () => stop !== null || performance.now() - skipped < 400;
  /** Puts the 头家 at p (a stop, or on the way to the next) and brings that part of the street into view. */
  function stand(p, hop = 0) { place(view.you, p, 5); view.you.style.setProperty('--hop', hop.toFixed(3)); look(p); }
  function look(p) {
    const box = scroller.getBoundingClientRect(), at = view.road.getBoundingClientRect(), under = parseFloat(getComputedStyle(view.pin).bottom);
    scroller.scrollTop = (at.bottom - box.top) / seenAs(scroller) + scroller.scrollTop - under - (p * STEP / WIDE) * view.road.clientWidth - scroller.clientHeight * STAND;
  }
  function walk(from, to, then) {
    const quick = prefersLessMotion(), started = performance.now(), passed = view.road.querySelector(`.nw-stop[data-i="${from}"]`), arrived = () => {
      stop = null; stand(to); el.classList.remove('is-walking');
      if (then) timer = setTimeout(then, quick ? 0 : THEN_MS);
    };
    el.classList.add('is-walking'); passed?.classList.add('is-fresh');
    stop = () => { cancelAnimationFrame(frame); arrived(); };
    if (quick) { stop(); return; }
    let hops = 0;
    const tick = (now) => {
      const u = Math.min(1, (now - started - 260) / WALK_MS), k = u <= 0 ? 0 : u * u * (3 - 2 * u), hop = u <= 0 ? 0 : Math.abs(Math.sin(u * Math.PI * HOPS));
      if (u > hops / HOPS) { hops += 1; sfx('step'); }
      stand(from + (to - from) * k, hop);
      if (u < 1) frame = requestAnimationFrame(tick); else arrived();
    };
    stand(from); frame = requestAnimationFrame(tick);
  }
  function skip() { if (stop) { skipped = performance.now(); stop(); } }

  const tool = (icon, label, go, dot = null) => h('button', { class: 'nh-side__one tk-on', type: 'button', onclick: go }, pic(icon, null), h('span', null, label), dot && h('i', { class: 'nt-dot', role: 'img', 'aria-label': dot }));

  /* ------------------------------------------------- the big guests of a venue */
  // Those the player has come to: whom they are, the cards they leave, how often they still come today.
  const guestsOf = (stageId) => { const { levels } = data.STAGES[stageId], stage = data.STAGES[stageId]; return bossLevels(stageId).map(([number]) => levels[number - 1]).filter((level) => of.isLevelOpen(stage, levels.indexOf(level))); };
  // the one to be won next stands on top, then those one has had, the best cards first; who comes no more today goes last
  const byTurn = (id) => { const save = getSave(), place = (level) => (ctx.plus.guestbook.guestState(save, on.now(), level).left <= 0 ? 2 : of.starsOf(level.id) > 0 ? 1 : 0), all = guestsOf(id), had = all.toReversed(); return [...all.filter((level) => place(level) === 0), ...had.filter((level) => place(level) === 1), ...had.filter((level) => place(level) === 2)]; };
  const list = page('is-over nw-guests');
  // all of them in one window, venue by venue: swept from here, or visited
  function guestRows(stageId) {
    const venues = of.stageIds.filter((id) => of.accessOf(id).open && guestsOf(id).length), id = venues.includes(stageId) ? stageId : venues.at(-1), levels = data.STAGES[id].levels, again = () => { if (!list.el.hidden) guestRows(id); }, host = () => list.el, everybody = venues.flatMap(guestsOf);
    const all = ctx.sweeps.sweepAll(everybody, host, again);
    list.put([], null, win(t('大客人'), closeSheet, [venues.length > 1 && chips(venues.map((one) => ({ id: one, name: data.STAGES[one].name })), id, guestRows),
      h('ul', { class: 'nt-card nt-rows' }, byTurn(id).map((level) => {
        const { left, most } = ctx.plus.guestbook.guestState(getSave(), on.now(), level), number = levelNumber(data, id, levels.indexOf(level));
        return h('li', { class: left > 0 ? '' : 'is-spent' }, bossPic(level.boss.who, 'ok'), h('div', { class: 'nt-text' }, h('b', null, BOSSES[level.boss.who].name), h('span', { class: 'nw-leaves' }, dropsOf(level, data).slice(0, 4).map((one) => h('i', { role: 'img', 'aria-label': ingredientName(data, one) }, ingredientIcon(data, icons, one))))),
          left > 0 && left <= most && ctx.sweeps.sweepKey(level, host, again),
          btn(left > 0 ? number : t('明天'), { kind: left > 0 && 'red', off: left <= 0 && 'soft', name: t`去第 ${number} 关`, go: () => { if (left > 0) show('intro', { level }); else { sfx('error'); toast(t('今天不来了，明天再请')); } } }));
      }))], { wide: 356, cls: 'nw-all', foot: all, about: () => h('p', null, t('大客人吃得满意，会留下食材卡。每位一天来 3 次。')) }));
  }
  const guests = {
    el: list.el,
    render({ stageId } = {}) {
      if (ORDER_SHOWN) { guestRows(stageId); return; }
      list.put([], null, win(t('大客人'), closeSheet, h('ul', { class: 'nt-card nt-rows' }, guestsOf(stageId).reverse().map((level) => {
        const { left, most } = ctx.plus.guestbook.guestState(getSave(), on.now(), level), number = levelNumber(data, stageId, data.STAGES[stageId].levels.indexOf(level));
        return h('li', null, bossPic(level.boss.who, 'ok'), h('div', { class: 'nt-text' }, h('b', null, BOSSES[level.boss.who].name), h('span', null, left <= most ? t`今天还会来 ${left} 次` : t('还没请到'))),
          h('span', { class: 'nw-leaves' }, dropsOf(level, data).slice(0, 4).map((id) => h('i', { role: 'img', 'aria-label': ingredientName(data, id) }, ingredientIcon(data, icons, id)))),
          btn(number, { kind: left > 0 && 'red', off: left <= 0 && 'soft', name: t`去第 ${number} 关`, go: () => { if (left > 0) show('intro', { level }); else { sfx('error'); toast(t('今天不来了，明天再请')); } } }));
      })), { wide: 340, about: () => h('p', null, t('大客人吃得满意，会留下食材卡。每位一天来 3 次。')) }));
    },
  };

  return {
    guests,
    el,
    /** walk: a level has just been passed and the one with this index comes next: he walks on to it; then: what opens when he has arrived. */
    render({ stageId, walk: to = 0, then = null } = {}) {
      this.leave();
      const id = of.knownStage(stageId), stage = data.STAGES[id], access = of.accessOf(id), save = getSave(), count = stage.levels.length, have = staminaState(save, data, on.now()).have;
      const next = !access.open ? 0 : to || of.nextIn(stage), wait = next < 0 ? stage.levels.findIndex(({ id: one }) => of.starsOf(one) === 0) : -1, furthest = Math.max(next, wait, access.open ? of.nextIn(stage) : 0), now = next >= 0 ? next : wait > 0 ? wait - 1 : wait === 0 ? 0 : count - 1, last = Math.min(count - 1, Math.max(now, furthest) + AHEAD), level = stage.levels[now];
      const stops = [], stars = stage.levels.reduce((sum, one) => sum + of.starsOf(one.id), 0);
      for (let i = last; i >= 0; i--) stops.push(plate(id, stage, i, access.open && i === next));
      const gifts = !access.open ? [] : rowOf(id).map((one) => ({ one, end: stage.levels.indexOf(one.slot.levels.at(-1)) })).filter(({ end }) => end <= last).map(({ one, end }) => gift(one, id, end));
      const chapters = [1, 2].filter((turn) => roundStart(id, turn) - 1 <= last).map((turn) => chapter(id, turn));
      const at = next < 0 && wait < 0 ? count : now, end = at >= count - 1 ? grown(id, count + 1.1) : null;       // everything passed: he stands behind the last stop
      const you = access.open ? person(level) : null, road = h('div', { class: 'nw-street', style: { '--stops': Math.max(last, at) + (end ? 2.45 : 1.25) } }, h('i', { class: 'nw-pave', style: { 'background-image': `url("${PIC}${id}.webp")` } }), chapters, gifts, stops, end, you);
      const pin = road.appendChild(place(h('i', { class: 'nw-pin' }), 0)), endless = of.endless(id), idle = ORDER_SHOWN && next < 0 && wait > 0 && endless && of.starsOf(level.id) === 3, price = cost('drum', STAMINA.level), shops = of.stageIds.map((one) => ({ id: one, name: data.STAGES[one].name, shut: of.accessOf(one).open ? null : () => { const { need } = of.accessOf(one); toast(t`「${need.name}」` + t`${need.levels} 关` + t('都过了，') + t`就大装修成「${data.STAGES[one].name}」`); } }));
      price.classList.toggle('is-short', have < STAMINA.level);
      view = { road, pin, you, at };
      scroller.replaceChildren(road);
      column.replaceChildren(...[
        h('header', { class: 'nt-top' }, h('h1', null, ctx.plus.shopname.shopName(getSave(), data, id)),
          access.open && h('button', { class: 'nt-tag is-star tk-on', type: 'button', 'aria-label': t`${stars} 颗星`, onclick: () => { sfx('tap'); toast(stars === count * 3 ? t('星星全部拿满，A 级小丑卡已经拿到') : t('星星全部拿满，送 1 张 A 级小丑卡')); } }, glyph('star'), String(stars)),
          h('i', { class: 'nt-gap' }), pill('drum', String(have), { go: () => show('stamina'), label: t('体力') }),!LOOK_SHOWN && coinPill(save)),
        shops.filter(({ shut }) => !shut).length > 1 && chips(shops, id, (one) => show('map', { stageId: one })),
        h('i', { class: 'nt-gap' }),
        !access.open && h('div', { class: 'nt-card nw-shut' }, img(shopPicture(id, null, true)), h('b', null, t`「${access.need.name}」` + t`${access.need.levels} 关` + t('都过了，') + t`就大装修成「${stage.name}」`), progress(access.need.have, access.need.levels, 'is-green'), h('small', null, `${access.need.have}/${access.need.levels}`)),
        !access.open && h('i', { class: 'nt-gap' }),
        h('div', { class: 'nt-foot nw-foot' },
          access.open && h('nav', { class: 'nh-side nw-tools is-left' }, endless && !idle && (next >= 0 || wait > 0) && tool('clock', endless.name, () => start(endless))),
          LOOK_SHOWN && access.open && btn([pic('map', null), t('地图')], { cls: 'is-big nw-map', go: () => show('journey', { stageId: id }) }),
          !access.open ? main(t`回${access.need.name}`, () => show('map', { stageId: access.need.stageId }))
            : next >= 0 || (wait > 0 && !idle) ? main(`${levelNumber(data, id, now)} ${t('开档')}`, () => start(level), { cost: price }) : endless ? main(endless.name, () => start(endless), { cost: price }) : main(t('回主页'), () => on.toHome()),
          access.open && h('nav', { class: 'nh-side nw-tools is-right' }, guestsOf(id).length > 0 && tool(bossPic('dato'), t('大客人'), () => show('guests', { stageId: id })), !LOOK_SHOWN && tool('map', t('地图'), () => show('journey')))),
        goBack(() => on.toHome(), { label: t('回主页') }),
      ].filter(Boolean));
      view.walk = to ? () => walk(to - 1, to, then) : null;
      if (view.walk) el.addEventListener('pointerdown', skip, { once: true });
    },
    arrive() {
      if (!view.you) { look(1); return; }
      stand(view.at);
      if (view.walk) view.walk();
    },
    leave() { cancelAnimationFrame(frame); clearTimeout(timer); stop = null; el.classList.remove('is-walking'); el.removeEventListener('pointerdown', skip); },
  };
}
