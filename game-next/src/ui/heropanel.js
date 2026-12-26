// The panel of the player's figure: the 头家 on a lit stage in what he wears, his level, and three
// pages under him: 属性 (his attributes, what everything adds up to, the skills), 镬 and 时装 (what
// the gear gives, raising it, the looks to put on). The rules are in game/hero.js.
//
// Two layers, like collection.js: the body is rebuilt from the save on every render(); what flies,
// and the show of a new kind of gear, plays in layers of its own on top, which a redraw leaves alone.
import { h, glyph, prefersLessMotion, shake } from './dom.js';
import { button, coins, sheetBar } from './parts.js';
import { personPicture, bar, big, kindText } from './lifeparts.js';
import { attrIcon, pieceIcon, homeIcon, ATTR_COLOURS } from './lifeicons.js';
import { skillIcon, bagIcon, coinIcon } from './skillicons.js';
import { stageOpen, levelNumber } from '../game/growth.js';
import { stageOfLevel } from './venues.js';
import { t } from '../lang/lang.js';

/** The 头家 full length in an outfit, on a transparent ground (420 x 560). Made by tools/heroshots.cjs. */
/** A wok or a piece of clothing alone, on a transparent ground (256 x 256): any id of LOOKS. */
export const lookPicture = (id) => `assets/hero/${id}.webp`;

const ATTRS_PAGE = 'attrs', MORE_PAGE = 'more';      // 属性, and 天赋 with what it all comes to; the other pages are the gear's slots
const STEPS = [1, 5, Infinity];       // points a tap gives
const ASK_MS = 4500;                  // how long 重新分配 waits for its second tap
const BURST_AT = 750, DONE_AT = 1350; // the show of a new kind: the light bursts, the button works
const SWAY_MS = 7200;                 // after this the lamps and his breath (heropanel.css) are where they began

export function createHeroPanel({ data, on, plus, getSave, closeSheet, show, toast, sfx }) {
  const { hero, collection } = plus, { ATTRS, ATTR_ORDER } = hero;
  const { LOOKS, LOOK_SLOTS, RARITY_NAMES, SKILLS, GEAR_NEEDS, BAG } = plus.powers;
  const FULL = hero.ATTR_MAX;                      // the length of an attribute's bar: full is full, gear included
  const figurePicture = (outfit) => personPicture(hero.figureOf(getSave()), outfit);
  const FIRST_PIECE = { wok: t('打一口新镬'), outfit: t('做一套新衣') };

  let opened, page = ATTRS_PAGE, step = 1, asking = false, askTimer = 0, stopShow = null;
  const body = h('div', { class: 'tkp-body' }), fx = h('div', { class: 'tkp-fx', 'aria-hidden': 'true' });
  const el = h('section', { class: 'tk-sheet tkp-hero', hidden: true }, body, fx);
  // kept from one redraw to the next, so that the figure never blinks
  const figure = h('img', { class: 'tkp-figure__img', alt: '', draggable: 'false' });
  const backdrop = h('div', { class: 'tkp-stage__back' });

  const percent = (part) => `${Math.round(part * 1000) / 10}%`;
  const picture = (id, cls = '') => h('img', { class: `tkp-look ${cls}`, src: lookPicture(id), alt: '', draggable: 'false', decoding: 'sync' });
  const kindTag = (rarity) => h('span', { class: `tkp-kind is-r${rarity}` }, rarity ? RARITY_NAMES[rarity] : t('原装'));
  const dot = (label) => h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': label });
  const $ = (selector) => body.querySelector(selector);
  /** A text with its number set larger. */
  function withNumber(text, number) {
    const at = text.indexOf(String(number));
    return at < 0 ? text : [text.slice(0, at), h('b', null, String(number)), text.slice(at + String(number).length)];
  }

  /** Draws the body again where it stands (a page or a switch was tapped; the save is the same). */
  function redraw({ keep = true } = {}) {
    const top = $('.tk-scroll')?.scrollTop ?? 0;
    draw();
    if (keep) $('.tk-scroll').scrollTop = top;
  }
  function turnTo(next) {
    if (page === next) return;
    page = next;
    asking = false;
    redraw();
    showButton();
  }
  /** On a short phone the raise button may lie under the edge of the screen. */
  function showButton() {
    const end = $('.tkp-gear__go'), scroll = $('.tk-scroll');
    if (!end) return;
    const below = end.getBoundingClientRect().bottom + 12 - scroll.getBoundingClientRect().bottom;
    if (below > 0) scroll.scrollBy({ top: below, behavior: prefersLessMotion() ? 'auto' : 'smooth' });
  }

  /* ------------------------------------------------------------------ stage */
  function slotButton(save, slot) {
    const state = hero.gearState(save, slot), { next } = state, name = LOOK_SLOTS[slot].name;
    return h('button', {
      class: `tkp-slot tkp-slot--${slot} is-r${state.rarity} tk-on` + (page === slot ? ' is-current' : ''), type: 'button',
      'aria-label': t`${name}，${kindText(state)}`, 'aria-pressed': String(page === slot), onclick: () => turnTo(page === slot ? ATTRS_PAGE : slot),
    },
      h('span', { class: 'tkp-slot__name' }, name),
      picture(hero.wornLook(save, slot)),
      h('span', { class: 'tkp-slot__level' }, kindText(state)),
      next && h('span', { class: 'tkp-slot__pieces' + (next.ready ? ' is-full' : '') }, h('i', { style: { width: `${Math.min(1, state.have / next.need) * 100}%` } })),
      next?.ready && dot(t`${name}可以升级`));
  }

  function hop() {
    if (!prefersLessMotion()) figure.animate([{ transform: 'none' }, { transform: 'scale(1.06, 0.92)' }, { transform: 'translateY(-9%) scale(0.97, 1.05)' }, { transform: 'scale(1.05, 0.94)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
  }

  function stage(save) {
    const outfit = hero.wornLook(save, 'outfit'), src = figurePicture(outfit);
    if (figure.getAttribute('src') !== src) figure.src = src;
    // his own shop behind him, as far as it has grown
    backdrop.style.backgroundImage = `url(assets/front/${data.STAGE_ORDER.filter((id) => stageOpen(save, id, data)).at(-1)}.webp)`;
    // the lamps and the breath go on where they were before the redraw
    const now = { '--now': `-${Math.round(performance.now() % SWAY_MS)}ms` };
    return h('div', { class: `tkp-stage is-r${LOOKS[outfit].rarity}`, style: now },
      backdrop,
      h('div', { class: 'tkp-stage__beam', 'aria-hidden': 'true' }),
      h('div', { class: 'tkp-stage__lamps', 'aria-hidden': 'true' }, Array.from({ length: 9 }, () => h('i'))),
      h('div', { class: 'tkp-stage__floor', 'aria-hidden': 'true' }),
      h('button', { class: 'tkp-figure tk-on', type: 'button', 'aria-label': t`${hero.character(save).name}，穿着${LOOKS[outfit].name}`, onclick: hop }, figure),
      slotButton(save, 'wok'), slotButton(save, 'outfit'));
  }

  function plate(save) {
    const { level, into, need } = hero.heroLevel(save), { name, was } = hero.character(save);
    return h('div', { class: 'tkp-id' },
      h('div', { class: 'tkp-level' + (level > 99 ? ' is-long' : ''), role: 'img', 'aria-label': t`${level} 级` }, h('b', null, String(level)), h('small', null, t('级'))),
      h('div', { class: 'tkp-id__body' },
        h('div', { class: 'tkp-id__row' }, h('h3', { class: 'tkp-id__name' }, name), was && h('small', { class: 'tkp-id__was' }, was)),
        need === null ? bar(1, 1, 'tkp-xp is-max', t('满级')) : bar(into, need, 'tkp-xp', t`经验 ${into} / ${need}`)));
  }

  function pages(save) {
    const free = hero.freePoints(save), ready = (slot) => hero.gearState(save, slot).next?.ready;
    const tab = (id, name, icon, news) => h('button', { class: 'tkp-page tk-on' + (id === page ? ' is-current' : ''), type: 'button', 'aria-pressed': String(id === page), onclick: () => turnTo(id) }, icon, h('span', null, name), news);
    return h('nav', { class: 'tkp-pages', 'aria-label': hero.character(save).name },
      tab(ATTRS_PAGE, t('属性'), homeIcon('hero'), free > 0 && h('i', { class: 'tkp-badge', 'aria-label': t`还有 ${free} 点没加` }, String(free))),
      tab(MORE_PAGE, t('天赋'), h('span', { class: 'tkp-page__star' }, glyph('star'))),
      Object.entries(LOOK_SLOTS).filter(([slot]) => page === slot || collection.bagOpen(save, data)).map(([slot, { name }]) => tab(slot, name, picture(hero.wornLook(save, slot)), ready(slot) && dot(t`${name}可以升级`))));
  }

  /* -------------------------------------------------------------- 属性 page */
  function give(id, count) {
    const res = on.train(id, count);       // stored and redrawn when it returns
    if (!res.ok) { sfx('error'); return; }
    sfx('plop');
    const row = $(`[data-attr="${id}"]`);
    pulse(row.querySelector('.tkl-svg'));
    fly(row.querySelector('.tkp-attr__value'), `+${res.given}`);
  }

  function attrRow(id, { own, gear, total, max, effect }, free) {
    const count = Math.min(step, free, hero.ATTR_MAX - total), part = (points) => `${(points / FULL) * 100}%`;
    return h('li', { class: 'tkp-attr', 'data-attr': id, style: { '--tkp-c': ATTR_COLOURS[id] } },
      attrIcon(id),
      h('div', { class: 'tkp-attr__body' },
        h('div', { class: 'tkp-attr__head' }, h('b', null, ATTRS[id].name),
          h('div', { class: 'tkp-attr__bar', role: 'img', 'aria-label': t`自己 ${own} 点，装备和装饰 ${gear} 点` },
            h('i', { class: 'is-own', style: { width: part(own) } }), gear > 0 && h('i', { class: 'is-gear', style: { left: part(own), width: part(gear) } }), h('i', { class: 'is-bend', style: { left: part(hero.DOUBLE_FROM) } })),
          h('span', { class: 'tkp-attr__value' }, String(own), gear > 0 && h('i', null, `+${gear}`)))),
      free > 0 && (max ? h('span', { class: 'tkp-attr__full' }, t('加满'))
        : h('button', { class: 'tk-btn tk-btn--yellow tkp-plus tk-on', type: 'button', 'aria-label': t`${ATTRS[id].name}加 ${count} 点`, onclick: () => give(id, count) }, h('span', null, `+${count}`))));
  }

  function askRetrain(tapped) {
    const save = getSave(), short = hero.resetPrice(save) - save.coins;
    clearTimeout(askTimer);
    if (short > 0) {
      sfx('error');
      shake(tapped);
      toast(t`还差 ${short} 金币`);
      return;
    }
    if (!asking) {
      asking = true;
      askTimer = setTimeout(() => { asking = false; if (!el.hidden) redraw(); }, ASK_MS);
      redraw();
      return;
    }
    asking = false;
    if (!on.retrain().ok) { sfx('error'); return; }
    sfx('buy');
    $('.tkp-points')?.scrollIntoView({ block: 'nearest' });
    toast(t`${hero.freePoints(getSave())} 点都拿回来了，重新加吧`);
  }

  // The points and the five rows: all of it on one screen. What the person was born with, what it all
  // comes to and the small print are the 天赋 page.
  function attrsPage(save) {
    const free = hero.freePoints(save), all = hero.attributes(save, data);
    return [
      free > 0 && h('div', { class: 'tkp-points' },
        h('p', null, withNumber(t`还有 ${free} 点没加`, free)),
        free > 1 && h('div', { class: 'tkp-steps', role: 'group', 'aria-label': t('一次加几点') }, STEPS.map((n) =>
          h('button', { class: 'tk-on' + (n === step ? ' is-current' : ''), type: 'button', 'aria-pressed': String(n === step), onclick: () => { step = n; redraw(); } }, n === Infinity ? t('全部') : `×${n}`)))),
      h('ul', { class: 'tkp-attrs' + (free > 0 ? '' : ' is-quiet') }, ATTR_ORDER.map((id) => attrRow(id, all[id], free)))];
  }
  function morePage(save) {
    const price = hero.resetPrice(save);
    const reset = price > 0 && h('button', { class: `tk-btn tk-btn--small ${asking ? 'tk-btn--red' : 'tk-btn--ghost'} tkp-reset tk-on`, type: 'button', onclick: () => askRetrain(reset) },
      h('span', null, asking ? t('再点一次就拿回来') : t('重新分配')), h('span', { class: 'tkp-price' }, h('i', { class: 'tk-coin' }), big(price)));
    return [talentCard(save), totals(save), skills(save), h('div', { class: 'tkp-rule' }, reset)];
  }
  // Behind the 「！」: what each attribute does as he is now, and how the points work.
  function about() {
    const all = hero.attributes(getSave(), data);
    return [
      h('ul', { class: 'tkp-about' }, ATTR_ORDER.map((id) => h('li', null, attrIcon(id), h('b', null, ATTRS[id].name), h('span', null, ATTRS[id].line(all[id].effect))))),
      h('p', null, t`每升一级得 ${hero.POINTS_PER_LEVEL} 点，过了 ${hero.DOUBLE_FROM} 点效果加倍。`),
      h('p', null, t`镬、时装、店里的装饰和看店的员工也会加，每样最多 ${hero.GEAR_MAX} 点；一样属性 ${hero.ATTR_MAX} 点就满。`)];
  }

  // 天赋: what this person was born with, its level, and the next one for coins.
  function talentCard(save) {
    const talent = hero.talentState(save);
    if (!talent) return null;
    const { next } = talent, short = next && save.coins < next.cost;
    const raise = () => {
      const res = on.raiseTalent();
      if (!res.ok) { sfx('error'); toast(res.reason === 'coins' ? t`金币不够，还差 ${big(res.missing)}` : res.reason === 'hero' ? t`头家 ${res.need} 级才能强化` : t('天赋已经满级')); return; }
      sfx('buy');
      toast(t`天赋「${talent.name}」到 ${res.level} 级了`);
      redraw();
    };
    return h('section', { class: 'tkp-talent' },
      h('span', { class: 'tkp-talent__pic' }, glyph('star')),
      h('div', { class: 'tkp-talent__text' },
        h('h3', null, t`天赋：${talent.name}`, h('small', null, t`${talent.level}/${talent.max} 级`)),
        h('p', null, talent.line, next && h('em', null, ' → ', next.line))),
      !next ? h('span', { class: 'tkp-talent__full' }, t('满级'))
        : !next.ready ? h('span', { class: 'tkp-talent__wait' }, glyph('lock'), t`头家 ${next.hero} 级`)
        : h('button', { class: 'tk-btn tk-btn--small tk-btn--yellow tk-on' + (short ? ' is-short' : ''), type: 'button', onclick: raise }, h('span', null, t('强化')), h('span', { class: 'tkp-price' }, h('i', { class: 'tk-coin' }), big(next.cost))));
  }

  // What it all comes to, on one sheet of paper: in a level, and between the levels.
  function totals(save) {
    const { twice, quick, price, wait, tip, stamina, rest, heat } = hero.allEffects(save, data), income = hero.incomeShare(save);
    const lines = [
      [attrIcon('strength'), t('多出一份'), twice, percent(twice)], [attrIcon('agility'), t('煮得快'), quick, percent(quick)],
      [attrIcon('craft'), t('菜卖贵'), price, `+${percent(price)}`], [attrIcon('charm'), t('客人多等'), wait, `+${percent(wait)}`],
      [attrIcon('charm'), t('小费'), tip, `+${percent(tip)}`], [coinIcon(), t('金币收入'), income, `+${percent(income)}`],
      [glyph('flame'), t('镬气涨快'), heat, `+${percent(heat)}`],
      [attrIcon('energy'), t('体力上限'), Math.round(stamina), `+${Math.round(stamina)}`], [attrIcon('energy'), t('体力回快'), rest, percent(rest)],
    ].filter(([, , value]) => value > 0);
    return lines.length > 0 && h('section', { class: 'tkp-total' },
      h('h3', null, t('总加成')),
      h('dl', null, lines.map(([icon, name, , text]) => h('div', null, icon, h('dt', null, name), h('dd', null, text)))));
  }

  function skills(save) {
    const ids = collection.openSkills(save, data);
    return ids.length > 0 && h('section', { class: 'tkp-skills' },
      h('h3', { class: 'tkp-head' }, t('技能')),
      h('div', { class: 'tkp-skills__row' }, ids.map((id) => {
        const { level, ready } = collection.skillInfo(save, id);
        return h('button', { class: 'tkp-skill tk-on', type: 'button', 'aria-label': t`${SKILLS[id].name}，${level} 级`, onclick: () => show('album', { tab: 'skills' }) },
          skillIcon(id), h('b', null, t`${level} 级`), h('span', null, SKILLS[id].short), ready && dot(t('有技能可以升级')));
      })));
  }

  /* -------------------------------------------------------- 镬 and 时装 page */
  // What the gear gives, as [icon, name, now, then, text].
  function gives(slot, now, next) {
    const points = ATTR_ORDER.filter((id) => now.points[id] || next?.points[id]).map((id) => ({ icon: attrIcon(id), name: ATTRS[id].name, now: now.points[id] ?? 0, next: next?.points[id] ?? 0, text: (n) => `+${n}` }));
    return now.income || next?.income ? [{ icon: coinIcon(), name: t('金币收入'), now: now.income, next: next?.income ?? 0, text: (n) => `+${percent(n)}` }, ...points] : points;
  }
  const giveCells = (slot, state) => h('ul', { class: 'tkp-gives' }, gives(slot, state.gives, state.next?.gives).map(({ icon, name, now, next, text }) =>
    h('li', { class: state.next && next !== now ? 'is-up' : '' }, icon, h('span', null, name),
      h('b', null, state.next && next !== now ? [now ? h('s', null, text(now)) : null, now ? glyph('next') : null, h('em', null, text(next))] : text(now)))));

  // 普通 1-9, 稀有 0-9, 传说 0-10: ten steps lead on to the next kind
  const road = ({ rarity, step: at, next }) => h('div', { class: 'tkp-road', 'aria-hidden': 'true' },
    Array.from({ length: 10 }, (_, i) => h('i', { class: i < at ? 'is-on' : '' })), next && rarity < 3 && h('span', { class: `tkp-kind is-r${rarity + 1}` }, RARITY_NAMES[rarity + 1]));

  function lacking(save, slot, { have, next }) {
    if (next.missing?.level) return t`头家要先到 ${next.missing.level} 级`;
    if (next.missing?.attr) return t`${ATTRS[next.missing.attr[0]].name}要先加到 ${next.missing.attr[1]} 点`;
    return t`还差 ${next.need - have} 片${LOOK_SLOTS[slot].piece}`;
  }

  function raise(slot, tapped) {
    const before = hero.gearState(getSave(), slot);
    if (!before.next.ready) {
      sfx('error');
      shake(tapped);
      toast(lacking(getSave(), slot, before));
      return;
    }
    const res = on.raiseGear(slot);         // stored and redrawn when it returns
    if (!res.ok) { sfx('error'); return; }
    if (res.newLook) { newKind(slot, before, hero.gearState(getSave(), slot)); return; }
    sfx('buy');
    const pic = $('.tkp-gear__pic');
    pulse(pic.querySelector('img'), 1.22);
    pulse($(`.tkp-slot--${slot} img`), 1.22);
    if (!prefersLessMotion()) pic.animate([{ filter: 'brightness(1.9)' }, { filter: 'none' }], { duration: 480, easing: 'ease-out' });
    sparks(pic, ['#FFC832', '#FFF4DC', '#7CE0B4']);
    fly(pic, t('升级！'));
  }

  function needs(save, slot, next) {
    const asked = GEAR_NEEDS[next.level];
    if (!asked) return null;
    const { attr } = LOOK_SLOTS[slot], need = (ok, icon, text) => h('li', { class: ok ? 'is-done' : '' }, icon, h('span', null, text.replace(/(\d) /g, '$1\u00a0')), glyph(ok ? 'check' : 'cross'));
    return h('ul', { class: 'tkp-needs' },
      asked.level && need(!next.missing?.level, homeIcon('hero'), t`头家 ${asked.level} 级`),
      asked.points && need(!next.missing?.attr, attrIcon(attr), t`自己的${ATTRS[attr].name} ${asked.points} 点`));
  }

  // Where the pieces come from: a short way to the bags at the end of the bar; before the bags open, one small line.
  function whereFrom() {
    if (collection.bagOpen(getSave(), data)) {
      return h('button', { class: 'tkp-from tk-on', type: 'button', 'aria-label': t('碎片从福袋抽'), onclick: () => show('draw', { kind: 'bag' }) }, bagIcon(), h('b', null, t('去抽'), glyph('next')));
    }
    const at = stageOfLevel(data, BAG.from);
    return h('p', { class: 'tkp-from' }, bagIcon(), h('span', null, t`碎片从福袋抽，第 ${levelNumber(data, at.stageId, at.index)} 关起开放`));
  }

  function gearPage(save, slot) {
    const state = hero.gearState(save, slot), { next, rarity, have } = state, { piece } = LOOK_SLOTS[slot];
    const go = next && h('button', { class: 'tk-btn tk-btn--red tkp-raise tk-on' + (next.ready ? '' : ' is-short'), type: 'button', 'aria-disabled': next.ready ? null : 'true', onclick: () => raise(slot, go) },
      glyph('upgrade'), h('span', null, !rarity ? FIRST_PIECE[slot] : next.rarity > rarity ? t`升到「${RARITY_NAMES[next.rarity]}」` : t('升级')));
    const from = next && whereFrom();
    return [
      h('section', { class: `tkp-gear is-r${rarity}` },
        h('div', { class: 'tkp-gear__top' },
          h('div', { class: 'tkp-gear__pic' }, picture(state.look)),
          h('div', { class: 'tkp-gear__id' },
            h('h3', null, LOOKS[state.look].name),
            rarity ? h('p', { class: `tkp-kind is-r${rarity}` }, kindText(state)) : kindTag(0),
            rarity > 0 && road(state))),
        giveCells(slot, state),
        next ? h('div', { class: 'tkp-gear__go' },
          needs(save, slot, next),
          h('div', { class: 'tkp-pieces' }, pieceIcon(slot), h('span', null, piece), bar(have, next.need, have >= next.need ? 'is-full' : '', `${have} / ${next.need}`), !next.ready && from?.tagName === 'BUTTON' && from),
          from?.tagName === 'P' && from,
          go) : h('p', { class: 'tkp-top' }, h('span', { class: 'tk-stamp tk-stamp--big' }, t('满级')))),
      wardrobe(save, slot)];
  }

  /** The looks of a slot: a tap puts one on. What the gear gives does not depend on it. */
  function wardrobe(save, slot) {
    const worn = hero.wornLook(save, slot);
    return h('section', { class: 'tkp-ward' },
      h('h3', { class: 'tkp-head' }, slot === 'wok' ? t('换一口镬') : t('换一套衣服'), h('small', null, t('只换样子，加成不变'))),
      h('div', { class: 'tkp-ward__row' }, Object.keys(LOOKS).filter((id) => LOOKS[id].slot === slot).map((id) => {
        const { name, rarity } = LOOKS[id], own = hero.ownsLook(save, id);
        const inside = [h('span', { class: 'tkp-item__pic' }, picture(id), !own && glyph('lock')), h('b', null, name)];
        if (!own) return h('div', { class: `tkp-item is-r${rarity} is-locked` }, inside, h('small', null, t`${RARITY_NAMES[rarity]}才有`));
        return h('button', { class: `tkp-item is-r${rarity} tk-on` + (id === worn ? ' is-worn' : ''), type: 'button', 'aria-pressed': String(id === worn), onclick: () => putOn(id) },
          inside, h('small', null, id === worn ? [glyph('check'), t('使用中')] : t('换上')));
      })));
  }

  function putOn(id) {
    const { slot } = LOOKS[id];
    if (hero.wornLook(getSave(), slot) === id || !on.wear(id).ok) return;
    sfx('happy');
    $('.tk-scroll').scrollTo({ top: 0, behavior: prefersLessMotion() ? 'auto' : 'smooth' });      // to see it on him
    if (slot === 'outfit') hop(); else pulse($('.tkp-slot--wok img'), 1.22);
  }

  /* ------------------------------------------------------------ what flies */
  function pulse(node, k = 1.3) {
    if (!prefersLessMotion()) node.animate([{ scale: 1 }, { scale: k }, { scale: 0.95 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
  }
  /** Something short-lived over the middle of a node; it removes itself. */
  function over(node, cls, children, ms, host = fx) {
    if (prefersLessMotion()) return;
    const at = node.getBoundingClientRect(), box = el.getBoundingClientRect();
    const one = h('div', { class: cls, style: { left: `${at.left + at.width / 2 - box.left}px`, top: `${at.top + at.height / 2 - box.top}px` } }, children);
    host.append(one);
    setTimeout(() => one.remove(), ms);
  }
  const fly = (node, text) => over(node, 'tkp-fly', text, 900);
  const sparks = (node, colours, k = 1, host = fx) => over(node, 'tkp-sparks', Array.from({ length: 14 }, (_, i) =>
    h('i', { style: { '--a': `${i * (360 / 14) + (i % 2) * 9}deg`, '--far': `${(i % 2 ? 66 : 96) * k}px`, 'font-size': `${18 * k}px`, color: colours[i % colours.length] } }, glyph('star'))), 1000, host);

  /** The gear has become a new kind: the old one glows, bursts, and the new one stands there. */
  function newKind(slot, before, after) {
    stopShow?.();
    const face = (id) => (slot === 'outfit' ? figurePicture(id) : lookPicture(id));
    const done = button(t('好了'), { variant: 'yellow', cls: 'tkp-show__done', onclick: () => { if (layer.classList.contains('is-done')) stopShow?.(); } });
    const pic = h('div', { class: `tkp-show__pic is-${slot}` }, h('img', { class: 'is-old', src: face(before.look), alt: '' }), h('img', { class: 'is-new', src: face(after.look), alt: LOOKS[after.look].name }));
    const layer = h('div', { class: `tkp-show is-r${after.rarity} tk-on`, role: 'dialog', 'aria-label': LOOKS[after.look].name },
      h('div', { class: 'tkp-show__stand' }, h('div', { class: 'tkp-show__rays' }), h('div', { class: 'tkp-show__flash' }), pic, h('span', { class: 'tk-stamp tk-stamp--big tkp-show__stamp' }, before.rarity ? RARITY_NAMES[after.rarity] : t('新！'))),
      h('div', { class: 'tkp-show__foot' }, h('h3', null, LOOKS[after.look].name), giveCells(slot, { gives: before.gives, next: { gives: after.gives } }), done));
    const timers = [];
    const burst = () => {
      if (layer.classList.contains('is-burst')) return;
      layer.classList.add('is-burst');
      sfx('win');
      sparks(pic, ['#FFC832', '#FFF4DC', '#FF8A7E', '#7CC7FF'], 2, layer);
    };
    const end = () => { timers.forEach(clearTimeout); burst(); layer.classList.add('is-done'); };
    stopShow = () => { timers.forEach(clearTimeout); layer.remove(); body.inert = false; stopShow = null; };
    layer.addEventListener('click', (e) => { if (!layer.classList.contains('is-done') && !done.contains(e.target)) end(); });
    body.inert = true;
    el.append(layer);
    if (prefersLessMotion()) { end(); return; }
    sfx('fever');
    timers.push(setTimeout(burst, BURST_AT), setTimeout(end, DONE_AT));
  }

  /* ------------------------------------------------------------------ sheet */
  function draw() {
    const save = getSave();
    body.replaceChildren(
      sheetBar(t('头家'), () => closeSheet(), coins(save.coins), about),
      h('div', { class: 'tk-scroll' }, h('div', { class: 'tkp-col' },
        stage(save), plate(save), pages(save),
        h('div', { class: 'tkp-page__in' }, page === ATTRS_PAGE ? attrsPage(save) : page === MORE_PAGE ? morePage(save) : gearPage(save, page)))));
  }

  return {
    hero: {
      el,
      /** slot: 'wok' or 'outfit' opens its page. The shell hands the same params over on every redraw. */
      render(params) {
        if (params !== opened) {
          opened = params;
          page = LOOK_SLOTS[params?.slot] ? params.slot : params?.page === MORE_PAGE ? MORE_PAGE : ATTRS_PAGE;
          asking = false;
          stopShow?.();
        }
        draw();
      },
      opened: showButton,
      closed() {
        clearTimeout(askTimer);
        asking = false;
        stopShow?.();
        fx.replaceChildren();
      },
    },
  };
}
