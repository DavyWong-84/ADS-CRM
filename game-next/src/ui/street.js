// The level page in the bright look (upcoming.js BRIGHT): a street that is walked along. The shop's stall stands at
// the level to play next, with the 头家 cooking; behind it lie the stops that have been passed, each with its stars;
// two stops ahead somebody is hungry already, and further on the street is lost in the haze: how long it is stays open.
// The street is one picture per venue (assets/road/<venue>.webp, four stops long) that joins on to itself.
import { h, glyph, prefersLessMotion } from './dom.js';
import { t } from '../lang/lang.js';
import { dishPicture } from '../stage/foodpictures.js';
import { topBar, redButton, yellowButton, fitted } from './levelpages.js';
import { clay, big } from './lifeparts.js';
import { DECOR_NAMES } from '../art/front/names.js';
import { decorSlots, chestSlots, decorState, shownVersion, levelNumber } from '../game/growth.js';
import { LEVELS_IN_ROUND } from '../game/balance.js';

const PIC = 'assets/road/', WIDE = 900, STEP = 400, SWAY = 200, PIECE = 4;      // px of the street's picture: its width, from stop to stop, how far the road swings, stops in one piece
const AHEAD = 2;                          // stops shown beyond the next one
const STAND = 0.57;                        // where on the page the stall comes to stand, from the top
const WALK_MS = 1250, THEN_MS = 420, HOPS = 3;
const xOf = (p) => 0.5 + (SWAY / WIDE) * Math.cos(Math.PI * p);
const img = (name, cls = '') => h('img', { class: cls, src: `${PIC}${name}.webp`, alt: '', draggable: 'false', decoding: 'async' });

/**
 * @param {object} ctx as for createMenus
 * @param {object} of  what the menus know: starsOf, isLevelOpen, nextIn, accessOf, knownStage, closedVenue, canBuy, jokerPrize, endless, signOf
 */
export function createStreet(ctx, of) {
  const { data, on, sfx } = ctx;
  const el = h('section', { class: 'tk-screen tkr-page is-dusk', hidden: true });
  let frame = 0, timer = 0, stop = null, view = null;       // the walk that is going on; what the page shows

  const rowOf = (stageId) => [...decorSlots(data, stageId).map((slot) => ({ slot, decor: true })), ...chestSlots(data, stageId, 1).map((slot) => ({ slot })), ...chestSlots(data, stageId, 2).map((slot) => ({ slot }))];
  const place = (node, p, z = 0, aside = 0) => { node.style.setProperty('--x', ((xOf(p) + aside) * 100).toFixed(3) + '%'); node.style.setProperty('--p', p.toFixed(4)); node.style.zIndex = String(400 - Math.round(p * 10) + z); return node; };

  /** A stop of the road: passed (its number and stars), or still to come (its number, and what they will ask for). */
  function plate(stageId, stage, i, next) {
    const level = stage.levels[i], stars = of.starsOf(level.id), open = of.isLevelOpen(stage, i), number = levelNumber(data, stageId, i), done = stars > 0;
    const wish = !done && i > next ? dishPicture(level.intro?.dish ?? level.recipes[(i * 3) % level.recipes.length]) : null, hard = (i + 1) % LEVELS_IN_ROUND === 0;
    return place(h('button', { class: `tkr-stop tk-on ${done ? 'is-done' : open ? 'is-open' : 'is-ahead'}` + (hard ? ' is-hard' : ''), type: 'button', 'data-i': i, 'aria-label': t`第 ${number} 关 ${level.name}` + (open ? '' : t('（未解锁）')),
      onclick: () => { if (walking()) return; if (open) ctx.show('intro', { level }); else { sfx('tap'); ctx.toast(t('先在上一关拿到一颗星')); } } },
      img(done || open ? 'plate-gold' : 'plate-dull', 'tkr-stop__plate'), h('b', null, String(number)),
      done && h('span', { class: 'tkr-stars' }, [0, 1, 2].map((k) => h('i', { class: k < stars ? 'is-on' : '' }, glyph('star')))),
      wish && h('span', { class: 'tkr-wish' + (level.intro?.dish ? ' is-new' : '') }, h('img', { src: wish, alt: '', draggable: 'false' })),
      hard && !done && h('span', { class: 'tkr-hard' }, glyph('flame'))), i);
  }

  /** What three levels bring together: a decoration for the shop, later a chest. */
  function gift({ slot, decor }, stageId, last) {
    let pic, got, go;
    if (decor) {
      const state = decorState(ctx.getSave(), slot), hung = shownVersion(ctx.getSave(), slot); got = state.version !== null;
      pic = h('img', { class: 'tkr-gift__decor', src: `assets/decor/${slot.id}-${hung ?? 0}.webp`, alt: DECOR_NAMES[slot.id].kind, draggable: 'false' });
      go = () => ctx.show('myshop', { stageId, slotId: slot.id });
    } else { const card = of.chestOf(slot); got = card.got > 0; pic = h('img', { class: 'tkr-gift__chest', src: `assets/court/${got ? 'chest-open' : 'chest'}.webp`, alt: t('宝箱'), draggable: 'false' }); go = card.go; }
    return place(h('button', { class: `tkr-gift tk-on${got ? ' is-got' : ''}${decor ? ' is-decor' : ''}`, type: 'button', onclick: () => { if (!walking()) go(); } }, pic, got && glyph('check')), last + 0.5, 1, (last % 2 ? 1 : -1) * 0.07);
  }

  /** Between two rounds of ten: the name of the part of the story that begins there. */
  const chapter = (stageId, round) => {
    const part = data.STORY[stageId]?.rounds[round];
    return part && place(h('button', { class: 'tkr-chapter tk-on', type: 'button', onclick: () => { sfx('tap'); ctx.toast(part.start); } }, h('b', null, part.title)), round * LEVELS_IN_ROUND - 0.5, 2);
  };

  /** The stall of the shop with its 头家, at the level to play. */
  function shop(stageId, level) {
    const sign = of.signOf(stageId);
    return h('button', { class: `tkr-shop is-${stageId} tk-on`, type: 'button', 'aria-label': t('开档'), onclick: () => { if (!walking()) ctx.show('intro', { level }); } },
      h('span', { class: 'tkr-shop__hop' }, img(`stall-${stageId}`, 'tkr-shop__stall'), h('b', { class: 'tkr-shop__sign', style: fitted(sign) }, sign), h('i', { class: 'tkr-steam' }), h('i', { class: 'tkr-steam is-two' }),
        h('i', { class: 'tkr-shop__shade' }), img(`hero-${ctx.plus.hero.figureOf(ctx.getSave())}`, 'tkr-shop__hero')));
  }

  const side = (icon, label, go, dot = null) => h('button', { class: 'tkh-side__one tk-on', type: 'button', onclick: go }, h('span', null, icon), h('b', null, label), dot && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': dot }));
  const price = () => { const { have } = ctx.plus.daily.staminaState(ctx.getSave(), data, on.now()), cost = ctx.plus.daily.STAMINA.level; return h('span', { class: 'tkh-play__price' + (have < cost ? ' is-short' : '') }, clay('bolt'), h('b', null, String(cost)), h('small', null, t('不够'))); };
  const bigButton = (words, go, more = null) => { const b = redButton(words, go, more); b.classList.add('tkh-go'); b.firstElementChild.style.setProperty('--letters', fitted(words)['--letters']); return b; };

  /* ---------------------------------------------------------------- walking */
  // the tap that cuts the walk short is not one on what lies under the finger
  let skipped = 0;
  const walking = () => stop !== null || performance.now() - skipped < 400;
  /** Puts the stall at p (a stop, or on the way to the next) and brings that part of the street into view. */
  function stand(p, hop = 0) {
    place(view.shop, p, 5); view.shop.style.setProperty('--hop', hop.toFixed(3));
    look(p);
  }
  function look(p) {
    const box = view.scroller.getBoundingClientRect(), at = view.road.getBoundingClientRect(), under = parseFloat(getComputedStyle(view.pin).bottom);
    view.scroller.scrollTop = at.bottom - box.top + view.scroller.scrollTop - under - (p * STEP / WIDE) * view.road.clientWidth - view.scroller.clientHeight * (view.ends ? STAND + 0.07 : STAND);
  }
  function walk(from, to, then) {
    const quick = prefersLessMotion(), started = performance.now(), passed = view.road.querySelector(`.tkr-stop[data-i="${from}"]`), arrived = () => {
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

  return {
    el,
    /** walk: a level has just been passed and the one with this index comes next: the stall rolls on to it; then: what opens when it has arrived. */
    render({ stageId, walk: to = 0, then = null } = {}) {
      this.leave();
      const id = of.knownStage(stageId), stage = data.STAGES[id], access = of.accessOf(id), save = ctx.getSave(), count = stage.levels.length;
      const next = !access.open ? 0 : to || of.nextIn(stage), furthest = Math.max(next, access.open ? of.nextIn(stage) : 0), now = next < 0 ? count - 1 : next, last = Math.min(count - 1, Math.max(now, furthest) + AHEAD), level = stage.levels[now];
      const stops = [], stars = stage.levels.reduce((sum, one) => sum + of.starsOf(one.id), 0);
      for (let i = last; i >= 0; i--) if (!(access.open && i === next)) stops.push(plate(id, stage, i, access.open ? now : -1));
      const gifts = !access.open ? [] : rowOf(id).map((one) => ({ one, end: stage.levels.indexOf(one.slot.levels.at(-1)) })).filter(({ end }) => end <= last).map(({ one, end }) => gift(one, id, end));
      const chapters = [1, 2].filter((round) => round * LEVELS_IN_ROUND - 1 <= last).map((round) => chapter(id, round));
      const at = next < 0 ? count : now, after = at >= count - 1 ? of.growCard(id) : null;       // everything passed: the stall stands behind the last stop
      const stall = access.open ? shop(id, level) : null, road = h('div', { class: 'tkr-road', style: { '--stops': Math.max(last, at) + (after ? 2.1 : 1.25) } }, h('i', { class: 'tkr-pave', style: { 'background-image': `url("${PIC}${id}.webp")` } }), chapters, gifts, stops, after && place(h('div', { class: 'tkr-end' }, after), at + 1.12, 3, 0.5 - xOf(at + 1.12)), stall);
      const pin = road.appendChild(place(h('i', { class: 'tkr-pin' }), 0)), scroller = h('div', { class: 'tkr-scroll' }, road), openEndless = of.endless(id);
      view = { road, scroller, pin, shop: stall, at, ends: !!after };
      el.className = `tk-screen tkr-page is-dusk is-${id}` + (access.open ? '' : ' is-closed') + (after ? ' is-end' : '');
      el.replaceChildren(scroller, h('i', { class: 'tkr-fog' }),
        topBar(stage.name, { label: t('回主页'), go: () => on.toHome() }, h('div', { class: 'tkh-purse', 'aria-label': t`金币 ${save.coins}` }, clay('coin'), h('b', null, big(save.coins)))),
        ...(access.open ? [
          h('div', { class: 'tkr-top' }, h('span', { class: 'tkr-count', role: 'img', 'aria-label': t`${stars} 颗星` }, glyph('star'), String(stars)), of.jokerPrize(stars === count * 3),
            next >= 0 && level.story && h('p', { class: 'tkr-tale' }, level.story)),
          h('div', { class: 'tkr-foot' },
            h('nav', { class: 'tkr-tools', 'aria-label': t('店里') }, side(clay('map'), t('换店'), () => ctx.show('journey')), side(clay('shop'), t('我的店'), () => ctx.show('myshop', { stageId: id })), side(clay('e_learn'), t('菜谱'), () => on.openRecipes(id)),
              openEndless && side(clay('clock'), openEndless.name, () => ctx.show('intro', { level: openEndless })), side(clay('kitchen'), t('升级'), () => on.openShop(id), of.canBuy(id) ? t('金币够买新的升级') : null)),
            next >= 0 ? bigButton(t`第 ${levelNumber(data, id, now)} 关` + ' · ' + level.name, () => { if (!walking()) { clearTimeout(timer); ctx.show('intro', { level }); } }, price())
              : openEndless ? bigButton(`${openEndless.name} · ${stage.name}`, () => ctx.show('intro', { level: openEndless }), price()) : bigButton(t('回主页'), () => on.toHome())),
        ] : [h('div', { class: 'tkr-shut' }, of.closedVenue(stage, access.need))]));
      view.walk = to ? () => walk(to - 1, to, then) : null;
      if (view.walk) el.addEventListener('pointerdown', skip, { once: true });
    },
    arrive() {
      if (!view.shop) { look(1); return; }
      stand(view.at);
      if (view.walk) view.walk();
    },
    leave() { cancelAnimationFrame(frame); clearTimeout(timer); stop = null; el.classList.remove('is-walking'); el.removeEventListener('pointerdown', skip); },
  };
  function skip() { if (stop) { skipped = performance.now(); stop(); } }
}
