// The HUD's drawn parts as plain DOM builders: the order chit, the cooking ring, the tag
// of a kept dish, the long-press ring and the 镬气 flame. hud.js moves and animates them
// over the scene; help.js shows the same parts as still pictures, so the guide always
// looks like the game.
import { mateFace } from './mate.js';
import { h, glyph, svgEl, clamp } from './dom.js';
import { variantIngredients, modLabels, ingredientIcon, dishIcon, nameTag } from './dishes.js';
import { skillIcon } from './skillicons.js';
import { t, isLongName } from '../lang/lang.js';
import { LOOK_SHOWN } from '../upcoming.js';

// Two orders of the same dish with different wishes: each and its pan wear one sign, told apart by letter, shape and colour.
export function setSign(el, n) {
  if ((el.dataset.n ?? '') === String(n)) return;
  el.dataset.n = n; el.hidden = n === ''; el.textContent = n === '' ? '' : 'ABCD'[n % 4];
}

/* ------------------------------------------------------------ order chit */

// Chit widths at scale 1; keep in step with --tk-slip-w in ui.css. An order of two dishes
// is laid out as two columns on a wider chit instead of a chit twice as tall.
const SLIP_WIDTH = { single: 96, duo: 136 };
// The same with one big "next ingredient" instead of the row of small pictures.
const GUIDE_WIDTH = { single: 112, duo: 150 };
// In the picture kitchen every order is one board of the same width (flat.css).
const BOARD_WIDTH = { single: 124, duo: 124 };
// ... but the one of a customer who stands there alone, with a picture of everything that goes in
const ALONE_WIDTH = 190;

// several wishes share one narrow line: +蛋 +辣 and a cross before what is left out
const ADD = /^(?:加|เพิ่ม)/, LEAVE = /^(?:不要|ไม่ใส่)/;
const shortWish = (label) => (LEAVE.test(label) ? [h('i', { class: 'tk-stamp__no' }, glyph('cross')), label.replace(LEAVE, '')] : [label.replace(ADD, '+')]);

/**
 * The paper of an order chit.
 * @param {object[]} orderItems  the customer's OrderItems (one or two dishes)
 * @param {number} tilt          0..2, which way the paper hangs
 * @param {boolean} guide        show only the ingredient to put in now, large and by name, with
 *                               a row of dots for the whole list (venues with name tags)
 * @param {number} no           the order's number, which the wok it is cooked in wears too (picture kitchen only)
 * @returns {{paper: HTMLElement, width: number, patienceFill: HTMLElement,
 *            items: {el: HTMLElement, hints: {id: string, el: HTMLElement, ticked: boolean, next: boolean}[], showNext: (id: string|null) => void, served: boolean, tickSig: string|null}[]}}
 */
export function slipPaper(data, icons, orderItems, tilt = 0, guide = false, no = 0, board = no > 0, alone = false) {
  const duo = orderItems.length === 2;
  const items = orderItems.map((item) => {
    const hints = variantIngredients(data, item).map((ing) => ({
      id: ing.id, ticked: false, next: false,
      el: guide ? h('i', { class: 'tk-dot' }, alone && ingredientIcon(data, icons, ing.id), glyph('check')) : h('span', { class: 'tk-hint' + (ing.extra ? ' is-extra' : '') }, ingredientIcon(data, icons, ing.id), h('i', { class: 'tk-hint__tick' }, glyph('check'))),
    }));
    const name = data.RECIPES[item.recipe].name;
    // short requests first, so that two of them share a line and the chit stays low
    const stamps = modLabels(data, item).sort((a, b) => a.length - b.length);
    const sign = h('i', { class: 'tk-sign', hidden: true }), el = h('div', { class: 'tk-item' },
      h('div', { class: 'tk-item__head' },
        dishIcon(data, icons, item),
        h('div', { class: 'tk-item__name' + (isLongName(name) ? ' is-long' : '') }, name)),
      stamps.length > 0 && h('div', { class: 'tk-item__mods' + (stamps.length > 1 ? ' is-many' : '') + (stamps.length > 2 ? ' is-three' : ''), 'aria-label': stamps.join('，') }, stamps.map((label) => h('span', { class: 'tk-stamp' }, ...(stamps.length > 1 ? shortWish(label) : [label])))),
      !guide && h('div', { class: 'tk-item__hints' }, hints.map((hint) => hint.el)),
      h('i', { class: 'tk-item__done' }, glyph('check')), sign);
    let showNext = () => {};
    if (guide) {
      const picture = h('div', { class: 'tk-next__pic' }), tag = h('div', { class: 'tk-next__name' });
      const box = h('div', { class: 'tk-next' }, picture, h('div', { class: 'tk-next__side' }, h('div', { class: 'tk-dots' + (hints.length > 4 ? ' is-many' : '') }, hints.map((hint) => hint.el)), tag));
      showNext = (id) => {
        box.classList.toggle('is-all-in', !id);
        picture.replaceChildren(id ? ingredientIcon(data, icons, id) : glyph('check'));
        tag.replaceChildren(id ? nameTag(data, id) : t('料齐了'));
      };
      showNext(hints[0].id);
      el.append(box);
    }
    return { el, sign, hints, showNext, served: false, tickSig: null };
  });
  const patienceFill = h('i', { class: 'tk-patience__fill' });
  const paper = h('div', { class: `tk-slip__paper tk-slip__paper--${tilt}` + (duo ? ' tk-slip__paper--duo' : '') + (guide ? ' tk-slip__paper--guide' : '') + (alone ? ' is-alone' : '') },
    h('i', { class: 'tk-slip__clip' }),
    no > 0 && h('i', { class: 'tk-slip__no' }, String(no)),
    h('div', { class: 'tk-slip__items' }, items.map((it) => it.el)),
    h('div', { class: 'tk-patience' }, patienceFill));
  const widths = board ? BOARD_WIDTH : guide ? GUIDE_WIDTH : SLIP_WIDTH;
  return { paper, items, patienceFill, width: alone ? ALONE_WIDTH : duo ? widths.duo : widths.single };
}

/* ---------------------------------------------------------- cooking ring */

const RING_RADIUS = 40;                       // in the ring's 100 x 100 viewBox
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/** What the game says when a dish is left too long on this station. */
export function burnText(station) {
  return station.burnText ?? t('烧焦了！');
}

/**
 * The parts drawn over one cooking slot. A station that does not cook (heat: false) gets
 * no timer ring at all: its only call to action is to serve the finished drink.
 * `prompts` maps the ring's view to the word on its button. `dump` is the pill that takes
 * the place of the next-ingredient pill when the slot's contents are of no use to anyone.
 */
export function ringNode(station, gauge = false) {
  let arc = null, svg = null, needle = null;
  if (station.heat && gauge) { needle = svgEl('g', {}); svg = gaugeNode(needle); } else if (station.heat) {
    arc = svgEl('circle', { class: 'tk-ring__arc', cx: 50, cy: 50, r: RING_RADIUS, 'stroke-dasharray': RING_LENGTH, 'stroke-dashoffset': RING_LENGTH });
    svg = svgEl('svg', { class: 'tk-ring__svg', viewBox: '0 0 100 100', 'aria-hidden': 'true' });
    svg.append(svgEl('circle', { class: 'tk-ring__track', cx: 50, cy: 50, r: RING_RADIUS }), arc);
  }
  const pips = h('div', { class: 'tk-ring__pips' });
  const prompt = h('div', { class: 'tk-ring__prompt' });
  const sign = h('i', { class: 'tk-sign', hidden: true });
  const no = h('i', { class: 'tk-ring__no' });                               // whose order this is (picture kitchen)
  const dump = h('div', { class: 'tk-ring__dump' }, t('长按倒掉'));
  const hat = h('div', { class: 'tk-ring__hat' }, skillIcon('helper'), mateFace());        // 帮手 or 阿弟 has done this one
  const inner = h('div', { class: 'tk-ring__inner', 'data-heat': station.heat ? '1' : '0' },
    svg, hat, h('div', { class: 'tk-ring__build' }, pips), dump, prompt, no, sign, h('i', { class: 'tk-ring__spin' }));
  return {
    inner, arc, needle, pips, prompt, dump, no, sign,
    prompts: { ready: station.heat ? station.cookVerb : station.serveVerb, done: station.serveVerb, burnt: t('倒掉') },
  };
}

/* The gauge along the back rim of a pan, where no finger covers it (LOOK_SHOWN): a needle runs from left to right through four fields, still cooking,
   just right, late, nearly burnt. Each has its own width, whatever the time it takes, and just right is also the one with stripes. */
export const GAUGE = { shown: LOOK_SHOWN, just: 0.5, late: 0.77, danger: 0.9 };
const GAUGE_FROM = 194, GAUGE_SWEEP = 152, GAUGE_R = 44;
const onGauge = (f, r = GAUGE_R) => { const a = (GAUGE_FROM + GAUGE_SWEEP * f) * Math.PI / 180; return `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`; };
const gaugeArc = (from, to, cls) => svgEl('path', { class: cls, d: `M${onGauge(from)}A${GAUGE_R} ${GAUGE_R} 0 0 1 ${onGauge(to)}` });
function gaugeNode(needle) {
  const svg = svgEl('svg', { class: 'tk-ring__svg tk-gauge', viewBox: '0 0 100 100', 'aria-hidden': 'true' }), { just, late, danger } = GAUGE;
  const stripes = Array.from({ length: 6 }, (_, i) => { const f = just + (late - just) * (i + 0.7) / 6.4; return `M${onGauge(f, GAUGE_R - 2.6)}L${onGauge(f + 0.012, GAUGE_R + 2.6)}`; }).join('');
  // drawn over the middle of the back rim, turned to its place by hud.js setGauge
  needle.append(svgEl('path', { class: 'tk-gauge__needle', d: 'M50 10.500L43.800 -2Q50 -5.500 56.200 -2Z' }));
  svg.append(...['rim', 'gold', 'bed'].map((part) => gaugeArc(0, 1, 'tk-gauge__' + part)), gaugeArc(late, danger, 'is-late'), gaugeArc(danger, 1, 'is-danger'), gaugeArc(just, late, 'is-just'), svgEl('path', { class: 'tk-gauge__stripes', d: stripes }), needle);
  return svg;
}
/** The turn that brings the needle to `fraction` of the gauge, in whole degrees. */
export const gaugeTurn = (fraction) => Math.round(GAUGE_FROM + GAUGE_SWEEP * clamp(fraction, 0, 1) - 270);

/** Dash offset that shows `fraction` (0..1) of the ring, rounded so tiny changes write (and paint) nothing. */
export function ringOffset(fraction) {
  return Math.round(RING_LENGTH * (1 - clamp(fraction, 0, 1)) / 1.5) * 1.5;
}

/* ------------------------------------------------------------- 保温架 tag */

/**
 * What is drawn over one 保温架 place: a tag under the plate that names the kept dish and,
 * over the plate, the pill that asks for it to be served (shown by hud.js while somebody
 * at the counter waits for this dish).
 * @returns {{el: HTMLElement, label: HTMLElement}}  fill `label` with the dish's name and requests
 */
export function holdTag() {
  const label = h('div', { class: 'tk-hold__label' });
  const el = h('div', { class: 'tk-hold', hidden: true }, h('div', { class: 'tk-hold__serve' }, t('上菜')), label);
  return { el, label };
}

/* ------------------------------------------------------------ long press */

const PRESS_SIZE = 64;                        // px at scale 1; the ring is drawn around the finger
const PRESS_RADIUS = 26;
const PRESS_LENGTH = 2 * Math.PI * PRESS_RADIUS;

/**
 * The ring that closes while a finger is held on a station or on a kept dish: when it is
 * full, the thing is thrown away.
 * @returns {{el: HTMLElement, fillTo: (k: number) => void}}  fillTo(0..1) may be called every frame
 */
export function pressRing() {
  const arc = svgEl('circle', { class: 'tk-press__arc', cx: PRESS_SIZE / 2, cy: PRESS_SIZE / 2, r: PRESS_RADIUS, 'stroke-dasharray': PRESS_LENGTH, 'stroke-dashoffset': PRESS_LENGTH });
  const svg = svgEl('svg', { class: 'tk-press__svg', viewBox: `0 0 ${PRESS_SIZE} ${PRESS_SIZE}`, 'aria-hidden': 'true' });
  svg.append(svgEl('circle', { class: 'tk-press__track', cx: PRESS_SIZE / 2, cy: PRESS_SIZE / 2, r: PRESS_RADIUS }), arc);
  let shownOffset = PRESS_LENGTH;
  return {
    el: h('div', { class: 'tk-press', hidden: true }, svg),
    fillTo(k) {
      const offset = Math.round(PRESS_LENGTH * (1 - clamp(k, 0, 1)) * 2) / 2;
      if (offset === shownOffset) return;
      shownOffset = offset;
      arc.setAttribute('stroke-dashoffset', offset);
    },
  };
}

/* ------------------------------------------------------------ 镬气 flame */

const FLAME_PATH = 'M22 3c2.5 8 7 11 11 17 3 4.5 6 9 6 16.5C39 49 31.5 59 22 59S5 49 5 36.5c0-6 2.5-9.5 4.5-14 1.5 3.5 3 5.5 5.5 6.5-1-8 2-17 7-26z';
const FLAME_TOP = 3, FLAME_BOTTOM = 59;       // y extent of the flame path in its viewBox

/**
 * A flame that fills from the bottom. `id` keeps the SVG ids of several flames on one page apart.
 * @returns {{svg: SVGElement, fillTo: (level: number) => void}}  fillTo(0..1) may be called every frame
 */
export function flameMeter(id) {
  // the flame of the skills, made of clay like every other picture: dark at first, and it lights up from below
  if (LOOK_SHOWN) {
    const lit = h('i', { class: 'is-lit' }, skillIcon('boost')), svg = h('span', { class: 'tk-heat__flame is-clay', 'aria-hidden': 'true' }, h('i', null, skillIcon('boost')), lit);
    let shown = -1;
    return { svg, fillTo(level) { const part = Math.round(clamp(level, 0, 1) * 50) / 50; if (part !== shown) { shown = part; lit.style.clipPath = `inset(${((1 - part) * 100).toFixed(0)}% 0 0 0)`; } } };
  }
  const clipId = `tk-flame-clip-${id}`, gradId = `tk-flame-grad-${id}`;
  const fill = svgEl('rect', { class: 'tk-heat__fill', x: 0, y: FLAME_BOTTOM, width: 44, height: 62, 'clip-path': `url(#${clipId})`, fill: `url(#${gradId})` });
  const svg = svgEl('svg', { class: 'tk-heat__flame', viewBox: '0 0 44 62', 'aria-hidden': 'true' });
  const clip = svgEl('clipPath', { id: clipId });
  clip.append(svgEl('path', { d: FLAME_PATH }));
  // hot at the tip: the fill runs yellow -> amber -> red from the bottom up
  const grad = svgEl('linearGradient', { id: gradId, gradientUnits: 'userSpaceOnUse', x1: 0, y1: FLAME_BOTTOM, x2: 0, y2: FLAME_TOP });
  grad.append(svgEl('stop', { offset: 0, 'stop-color': '#FFC832' }), svgEl('stop', { offset: 0.55, 'stop-color': '#FF9F1C' }), svgEl('stop', { offset: 1, 'stop-color': '#E5342B' }));
  svg.append(clip, grad, svgEl('path', { class: 'tk-heat__back', d: FLAME_PATH }), fill, svgEl('path', { class: 'tk-heat__rim', d: FLAME_PATH }));
  let shownY = FLAME_BOTTOM;
  return {
    svg,
    fillTo(level) {
      const y = Math.round((FLAME_BOTTOM - (FLAME_BOTTOM - FLAME_TOP) * clamp(level, 0, 1)) * 4) / 4;
      if (y === shownY) return;
      shownY = y;
      fill.setAttribute('y', y);
    },
  };
}
