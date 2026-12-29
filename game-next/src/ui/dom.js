// Small DOM toolkit shared by every UI module: element builder, the glyph set (inline
// SVG, so nothing is fetched and nothing depends on an emoji font), icon nodes with a
// fallback for missing art, money formatting and the one-off shake.

import { LOOK_SHOWN } from '../upcoming.js';

/**
 * h('div', { class: 'a b', onclick: fn, style: { left: '4px' }, 'aria-label': 'x' }, child, 'text', [more])
 * null / false children are skipped, so callers can write `cond && node`.
 */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue;
      if (key === 'class') el.className = value;
      else if (key === 'style') for (const [p, v] of Object.entries(value)) el.style.setProperty(p, v);
      else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
      else el.setAttribute(key, value === true ? '' : value);
    }
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const child of children) {
    if (child == null || child === false) continue;
    if (Array.isArray(child)) append(el, child);
    else el.append(child);
  }
}

// 24 x 24 glyphs drawn with currentColor. `fill` glyphs are solid shapes, the others
// are 2 px strokes.
const GLYPHS = {
  star: { fill: true, d: 'M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7-6.3-3.4-6.3 3.4 1.3-7L1.8 9.2l7.1-.9z' },
  pause: { fill: true, d: 'M6 4h4.2v16H6zM13.8 4H18v16h-4.2z' },
  play: { fill: true, d: 'M7 3.5v17l14-8.5z' },
  check: { d: 'M4 12.5l5.2 5.2L20 6.5' },
  cross: { d: 'M5.5 5.5l13 13M18.5 5.5l-13 13' },
  back: { d: 'M14.5 4.5L7 12l7.5 7.5' },
  next: { d: 'M9.5 4.5L17 12l-7.5 7.5' },
  retry: { d: 'M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.8 3.5v4.2h-4.2' },
  lock: { fill: true, d: 'M7.5 10V7.6a4.5 4.5 0 0 1 9 0V10h1.3c.7 0 1.2.5 1.2 1.2v8.1c0 .7-.5 1.2-1.2 1.2H6.2c-.7 0-1.2-.5-1.2-1.2v-8.1c0-.7.5-1.2 1.2-1.2zm2.3 0h4.4V7.6a2.2 2.2 0 0 0-4.4 0z' },
  gear: { d: 'M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1' },
  sound: { d: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11' },
  music: { d: 'M9 17.5V5.5l10-2v12M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z' },
  bulb: { d: 'M9 17.5h6M10 20.5h4M12 3a6 6 0 0 0-3.5 10.9c.5.4.8 1 .8 1.6h5.4c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3z' },
  book: { d: 'M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2zM12 6.5v13' },
  up: { d: 'M12 20V5M5.5 11.5L12 5l6.5 6.5' },
  pen: { d: 'M4 20l1-4.5L16 4.5a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.500 19zM14 6.500l3.500 3.500' },
  upgrade: { d: 'M12 20V7.5M6.5 12.5L12 7l5.5 5.5M5 3.5h14' },
  globe: { d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.6 2.5 3.9 5.5 3.9 9s-1.3 6.5-3.9 9c-2.6-2.5-3.9-5.5-3.9-9s1.3-6.5 3.9-9z' },
  swap: { d: 'M4 8.5h14M14 4.5l4 4-4 4M20 15.5H6M10 11.5l-4 4 4 4' },
  home: { d: 'M3.5 11.5L12 4l8.5 7.5M6 9.8V20h12V9.8M10 20v-5.5h4V20' },
  map: { d: 'M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13' },
  clock: { d: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2' },
  people: { fill: true, d: 'M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 20.5c0-4.2 3.6-7 8-7s8 2.8 8 7z' },
  flame: { fill: true, d: 'M12 1.5c1.5 4 6.5 6.5 6.5 12.5a6.5 6.5 0 0 1-13 0c0-3 1.5-4.5 2.5-7 1 2 1.7 2.8 2.7 3-.4-3 .2-6 1.3-8.5z' },
  anger: { d: 'M8 3.5v2.5a2 2 0 0 1-2 2H3.5M16 3.5v2.5a2 2 0 0 0 2 2h2.5M8 20.5V18a2 2 0 0 0-2-2H3.5M16 20.5V18a2 2 0 0 1 2-2h2.5' },
  help: { d: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM9.4 9.7a2.7 2.7 0 1 1 4 2.3c-.9.5-1.4 1.1-1.4 2M12 16.9v.2' },
  buzz: { d: 'M8 4.5h8v15H8zM10.8 16.8h2.4M4.8 8.5v7M2 10.5v3M19.2 8.5v7M22 10.5v3' },
  gift: { d: 'M4.5 11.5V20h15v-8.5M3 7.5h18v4H3zM12 7.5V20M12 7.5C9 7.5 6.6 6.3 7.3 4.4 8 2.6 11 3.6 12 7.5zM12 7.5c3 0 5.4-1.2 4.7-3.1C16 2.6 13 3.6 12 7.5z' },
  // A pointing hand, index finger up. Used by the tutorial; rotated with CSS.
  hand: { fill: true, stroke: true, d: 'M9.2 21.5c-1.4 0-2.6-.8-3.2-2l-2.3-4.8c-.4-.9.1-1.9 1-2.2.7-.2 1.5 0 2 .6l.8 1V4.3c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8v5.2c.3-.3.7-.5 1.2-.5.8 0 1.5.5 1.7 1.3.3-.3.7-.5 1.2-.5.9 0 1.6.6 1.8 1.4.2-.1.5-.2.8-.2 1 0 1.7.8 1.7 1.8v3.7c0 2.8-2.2 5-5 5z' },
};

const SVG_NS = 'http://www.w3.org/2000/svg';

/** An inline SVG glyph sized by the font size of its parent (1em), unless `size` is given. */
export function glyph(name, size) {
  const def = GLYPHS[name] ?? GLYPHS.star;      // a name nobody drew must not take a whole page down (tools/syntaxcheck.cjs looks for those)
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'tk-glyph');
  svg.setAttribute('data-g', name);
  svg.setAttribute('aria-hidden', 'true');
  if (size) { svg.style.width = size + 'px'; svg.style.height = size + 'px'; }
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', def.d);
  path.setAttribute('fill', def.fill ? 'currentColor' : 'none');
  if (!def.fill || def.stroke) {
    path.setAttribute('stroke', def.stroke ? 'var(--tk-ink)' : 'currentColor');
    path.setAttribute('stroke-width', def.stroke ? '1.2' : '2.2');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
  }
  svg.append(path);
  return svg;
}

export function svgEl(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
  return el;
}

// A stable hue per id, so a missing picture always falls back to the same colour.
function hueOf(id) {
  let n = 7;
  for (let i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) % 360;
  return n;
}

function discNode(id, name, extraClass) {
  return h('span', { class: `tk-icon tk-icon--disc ${extraClass}`, style: { '--tk-disc-hue': String(hueOf(id)) }, role: 'img', 'aria-label': name },
    name.slice(0, 1));
}

/**
 * A picture of an ingredient or a dish. `url` may be null (art not rendered yet) or may
 * fail to load: both end as a coloured disc with the first character of the name.
 * Sized by the CSS variable --tk-icon (set by the surrounding component).
 */
export function iconNode(url, id, name, extraClass = '') {
  if (!url) return discNode(id, name, extraClass);
  const img = h('img', { class: `tk-icon ${extraClass}`, src: url, alt: name, draggable: 'false' });
  img.addEventListener('error', () => img.replaceWith(discNode(id, name, extraClass)), { once: true });
  return img;
}

/** What something earns or costs, as text: two decimals for money that was earned, none for round targets. In the look of a game there is
    one kind of money, coins: a bare number, its coin stands beside it (neat.js cash). */
export function rm(amount, decimals = 2) {
  if (!LOOK_SHOWN) return 'RM' + amount.toFixed(decimals);
  const cents = Math.round(amount * 100) / 100;
  return !decimals ? String(Math.round(amount)) : Number.isInteger(cents) ? String(cents) : cents.toFixed(decimals).replace(/0$/, '');
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** True when the player asked the system for less motion: one-off animations are left out. */
export const prefersLessMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One-off shake that can be re-triggered at any time without touching classes or layout. */
export function shake(el) {
  if (prefersLessMotion() || !el.animate) return;
  el.animate(
    [{ translate: '0' }, { translate: '-6px 0' }, { translate: '6px 0' }, { translate: '-4px 0' }, { translate: '3px 0' }, { translate: '0' }],
    { duration: 320, easing: 'ease-out' });
}
/** How much larger something is seen than it is laid out: pages grow with the screen (main.js layout). What is measured is divided by it before it is written as a place. */
const grown = new WeakMap();
/** The rules of the looks that ask how high or wide the screen is: asked in the measure of the pages, which grow with a large screen (main.js layout). */
export function scaleMedia(z) {
  for (const sheet of document.styleSheets) {
    let list = grown.get(sheet);
    if (!list) { let rules; try { rules = [...sheet.cssRules]; } catch { continue; } if (!rules.length) continue; list = rules.filter((rule) => rule instanceof window.CSSMediaRule && /(?:height|width)\s*:\s*\d+px/.test(rule.media.mediaText)).map((rule) => ({ rule, said: rule.media.mediaText })); grown.set(sheet, list); }
    for (const { rule, said } of list) { const now = z === 1 ? said : said.replace(/(\d+(?:\.\d+)?)px/g, (_, n) => `${(n * z).toFixed(1)}px`); if (rule.media.mediaText !== now) rule.media.mediaText = now; }
  }
}
export const seenAs = (el) => el.getBoundingClientRect().width / el.offsetWidth || 1;
