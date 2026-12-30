// The game's DOM overlay (see the "ui.js" section of game/types.js). This file is the
// shell: it loads the stylesheet, owns which screen is showing and hands the work to
//   hud.js    the in-level HUD (drawn parts: hudparts.js)
//   menus.js  every other screen (the 怎么玩 guide: help.js)
//   coach.js  the tutorial overlay
// venues.js holds the rules of which venue and level is open; parts.js, dishes.js and
// dom.js are the shared builders.
//
// Screen model
//   base screens   title | who | home | map | intro | result | hud     exactly one is showing
//   pause          an overlay on top of the hud
//   sheets         kitchen | help | settings | draw | news | venue | hero | daily |
//                  stamina | gems | staff | card | mail | tryout    open on top of whatever is showing,
//                  also on top of each other (settings -> help); closing one returns to
//                  what is underneath
import { h } from './dom.js';
import { createHud, hudScale } from './hud.js';
import { createMenus } from './menus.js';
import { createCoach } from './coach.js';
import { createDock } from './dock.js';
import { createTouch } from './touch.js';
import { stageOfLevel } from './venues.js';
import { openedBy } from '../game/save.js';
import { levelNumber } from '../game/growth.js';
import { prefersLessMotion, seenAs } from './dom.js';
import { createShowMe } from './showme.js';
import { BRIGHT, KEYS_SHOWN, MIGHT_SHOWN, LOOK_SHOWN, ROUND_SHOWN, MORE_SHOWN } from '../upcoming.js';
import { clay, personPicture } from './lifeparts.js';
import { t } from '../lang/lang.js';

const BASE_SCREENS = ['title', 'who', 'home', 'journey', 'map', 'myshop', 'result', 'reward', 'hud'];
const SHEETS = ['intro', 'kitchen', 'help', 'settings', 'draw', 'news', 'building', 'guests', 'hero', 'daily', 'stamina', 'gems', 'staff', 'card', 'mail', 'starter', 'login', 'fest', 'pass', 'court', 'delivery', 'tryout', ...(MORE_SHOWN ? ['best', 'dailies', 'coinrun'] : [])];
// What used to be a page of its own and is now a part of another one.
const MOVED = {
  shop: (params) => ['kitchen', { ...params, tab: 'tools' }], recipes: (params) => ['kitchen', { ...params, tab: 'recipes' }], friends: () => ['kitchen', { tab: 'recipes' }],
  pack: () => ['hero', { tab: 'bag' }],
  album: ({ tab }) => (tab === 'materials' ? ['kitchen', { tab: 'food' }] : ['hero', {}]),
};
const BILL_HOLD_MS = 1100;       // the bill's buttons take no tap before its stars are on it
const TOAST_MS = [1500, 95, 3800];      // so long, and so long per character, but no longer than
const MIGHT_MS = 1900;           // 战斗力 +N
const DOUBLE_TAP_MS = 380, DOUBLE_TAP_PX = 24;
const TOAST_GAP = 8;           // px between the HUD's top bar and a toast shown during a level

// Body text uses the device's own Chinese font (see --tk-font-body in ui.css).
const FONT_LINKS = {
  'ZCOOL+KuaiLe': 'https://fonts.googleapis.com/css2?family=ZCOOL+KuaiLe&display=swap',
};

// Adds ui.css (and the display font, unless the page already links it). Resolves when
// the stylesheet is applied, or failed: the UI must never wait forever on the network.
// One more stylesheet, resolved when it applies (or cannot be had).
function loadSheet(href) {
  if (document.querySelector(`link[href="${href}"]`)?.sheet) return Promise.resolve();     // the screens are built anew for another language
  return new Promise((done) => {
    const link = h('link', { rel: 'stylesheet', href });
    link.addEventListener('load', done, { once: true });
    link.addEventListener('error', done, { once: true });
    document.head.append(link);
  });
}

function loadStyles() {
  for (const [family, href] of Object.entries(FONT_LINKS)) {
    if (!document.querySelector(`link[href*="${family}"]`)) {
      document.head.append(h('link', { rel: 'stylesheet', href }));
    }
  }
  const existing = document.querySelector('link[data-tk-ui]');
  if (existing) return existing.sheet ? Promise.resolve() : new Promise((done) => existing.addEventListener('load', done, { once: true }));
  return new Promise((done) => {
    const link = h('link', { rel: 'stylesheet', href: new URL('./ui.css', import.meta.url).href, 'data-tk-ui': true });
    link.addEventListener('load', done, { once: true });
    link.addEventListener('error', done, { once: true });
    document.head.append(link);
  });
}

/**
 * Room the overlay needs over the 3D picture, in CSS px on top of the device safe areas.
 * These are the stage's camera-fit insets (stage.resize(w, h, safe)); measured from ui.css.
 *   hud          bottom edge of the HUD's top bar on a phone (see uiInsets for larger screens)
 *   slip         room over a customer's head, at scale 1, for the tallest chit with one dish
 *                (two requests and two rows of ingredients; a plain one needs 100)
 *   slipTall     the same for the tallest chit with two dishes; for levels with twoItems > 0
 *   titleTop     bottom edge of the title signboard
 *   titleBottom  height of the tagline, the 开档 button and the 怎么玩 button at the bottom of the title
 */
export const UI_INSETS = { hud: 44, slip: 146, slipTall: 170, titleTop: 216, titleBottom: 222 };

const BAR_TOP = 8;             // gap above the HUD's top bar; the bar below it grows with the screen
// ui.css drops the title's tagline on screens this short, to leave the stall some room
const SHORT_SCREEN = 700, TITLE_BOTTOM_SHORT = 156;

/**
 * UI_INSETS for a screen of the given size: the HUD's top bar is larger on tablets and
 * desktop (hud.js hudScale), so the camera has to leave more room for it there; the
 * title's foot is lower on short phones.
 */
export function uiInsets(width, height) {
  return {
    ...UI_INSETS,
    hud: Math.round(BAR_TOP + (UI_INSETS.hud - BAR_TOP) * hudScale(width, height)),
    titleBottom: height <= SHORT_SCREEN ? TITLE_BOTTOM_SHORT : UI_INSETS.titleBottom,
  };
}

const EMPTY_SAVE = { coins: 0, stars: {}, best: {}, upgrades: {}, settings: { sfx: true, music: true, hints: true, unlockAll: false }, seen: {} };

/** `plus`: what comes on top of cooking (src/plus.js). */
/** Nothing is cut in half (RULES.md 38). A list of even rows makes them as high as it takes to fill its place; of anything else the row that would
    be cut is held back. A small arrow below says that it goes on. */
const EVEN_ROWS = '.mo-list, .mo-board, .nf-board, .nc-all, .mo-meals';
const INNER = [['.ns-people > .ns-cells', 88, 70, 112], ['.nk-ulist', 132, 104, 158]];       // which, how high a row is, at least, at most
function wholeRows(el, more) {
  const room = el.clientHeight, page = el.closest('.nt');
  if (!room || !page) return;
  if (el.matches(EVEN_ROWS) && el.children.length > 1) {
    const style = getComputedStyle(el), gap = parseFloat(style.rowGap) || 0, inner = room - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const usual = parseFloat(style.getPropertyValue('--usual')) || 60, least = parseFloat(style.getPropertyValue('--least')) || usual * 0.85, many = Math.max(1, Math.min(Math.round((inner + gap) / (usual + gap)), Math.floor((inner + gap) / (least + gap)))), lines = style.display === 'grid' ? Math.ceil(el.children.length / style.gridTemplateColumns.split(' ').length) : el.children.length, high = Math.floor(((inner + gap) / many - gap) * 4) / 4;
    el.style.setProperty('--row', `${lines >= many ? high : usual}px`);
  }
  const base = el.getBoundingClientRect(), k = base.height / (el.offsetHeight || 1) || 1, end = base.bottom, rows = [];
  // a grid of pictures within what scrolls: its rows as high as it takes for whole ones
  for (const [which, usual, least, most] of INNER) {
    const grid = el.querySelector(which), first = grid?.firstElementChild;
    if (!first || el.scrollTop >= 2) continue;
    const style = getComputedStyle(grid), gap = parseFloat(style.rowGap) || 0, place = (end - first.getBoundingClientRect().top) / k - 6, lines = Math.ceil(grid.children.length / Math.max(1, style.gridTemplateColumns.split(' ').length));
    let many = Math.max(1, Math.round((place + gap) / (usual + gap))); while (many > 1 && (place + gap) / many - gap < least) many--;
    const high = Math.floor((place + gap) / many - gap);
    grid.style.setProperty('--row', `${(lines > many || (lines === many && more)) && high >= least && high <= most ? high : usual}px`);
    more = el.scrollHeight - el.clientHeight > 8;
  }
  const walk = (node, deep) => { for (const one of node.children) { const at = one.getBoundingClientRect(), style = getComputedStyle(one); if (style.position === 'absolute' || !at.height || at.bottom < base.top) continue; if (at.top > end + 8 * k) { if (el.matches('.nx-paper')) continue; break; } const holds = !one.matches('button, article') && (at.height > base.height * 0.5 && one.children.length > 0 || deep < 3 && one.children.length > 3 && at.height > 90 && (style.display === 'grid' || (style.display === 'flex' && (style.flexDirection === 'column' || style.flexWrap === 'wrap')))); if (holds) walk(one, deep + 1); else rows.push(Object.assign(at, { node: one, head: one.matches('.nt-hd, h2, h3, .nt-sub') })); } };
  const few = el.matches('.nt-gotwin > .nt-in-win') && !el.querySelector('li:nth-child(17)');       // a gift of a few things stands free, its light around it
  if (more && !few) walk(el, 0);
  const within = el.matches('.nc-all') ? parseFloat(getComputedStyle(el).paddingBottom) + 8 : -6;       // a panel's own edge below its last row, and as much as a chosen one is raised
  if (el.matches('.nc-all')) for (const one of el.children) one.style.visibility = more && one.getBoundingClientRect().top > end - within * k - 1 ? 'hidden' : '';       // its panel's edge is drawn over the first line of the row that comes next
  const cut = rows.filter((at) => at.top < end - within * k - 1 && at.bottom > end + 3 * k && at.height < base.height * 0.5);
  let from = Math.min(...cut.map((at) => at.top));
  const over_ = rows.filter((at) => at.bottom <= from + 1).at(-1);                 // a heading does not stand there without what it is about
  if (over_ && over_.head) from = over_.top;
  const last = rows.filter((at) => at.bottom <= from + 1).at(-1), first = rows.find((at) => at.top === from), free = last ? (from - last.bottom) / k : 99;
  const air = first ? Math.max(...[first.node, first.node.firstElementChild].map((one) => { const style = one && getComputedStyle(one); return style && style.borderImageSource !== 'none' ? parseFloat(style.borderImageOutset) || 0 : 0; })) : 0;
  const hold = cut.length ? (end - from) / k + Math.max(3, Math.min(air + 1, free - 5)) : 0;
  if (hold) el.style.clipPath = `inset(-20px -20px ${hold.toFixed(1)}px -20px)`; else el.style.removeProperty('clip-path');
  let arrow = page.querySelector(':scope > .nt-down');
  const window_ = !!el.closest('.nt-dim, .ns-god'), wanted = more && !few && (window_ || !page.querySelector(':scope > .nt-dim'));
  if (!wanted) { if (arrow && (arrow.of === el || !arrow.of?.isConnected)) arrow.remove(); return; }
  if (!arrow) page.append(arrow = h('i', { class: 'nt-down', 'aria-hidden': 'true' }));
  const host = page.getBoundingClientRect(); arrow.of = el;
  arrow.classList.toggle('is-window', window_);
  arrow.style.left = `${(base.left + base.width / 2 - host.left) / k}px`; arrow.style.top = `${(end - host.top) / k - Math.max(0, hold - 8) + 3}px`;       // in the strip kept free for it (even.css .is-goes-on)
}
/** How wide the words and pictures of a key really are. */
function wordsWide(key) {
  const range = document.createRange(), walker = document.createTreeWalker(key, window.NodeFilter.SHOW_TEXT); let left = Infinity, right = -Infinity;
  const take = (at) => { if (at.width) { left = Math.min(left, at.left); right = Math.max(right, at.right); } };
  while (walker.nextNode()) { range.selectNodeContents(walker.currentNode); take(range.getBoundingClientRect()); }
  for (const picture of key.querySelectorAll(':scope > i, :scope > img, :scope > .tk-icon')) take(picture.getBoundingClientRect());
  return right > left ? (right - left) / seenAs(key) : 0;
}
/** Packs a bill (bill.js, guard.js) so that its paper and the picture above it both fit. */
function fitBill(box) {
  const paper = box.querySelector(':scope > .nx-paper'), hold = box.parentElement, hero = box.querySelector(':scope > .nx-hero');
  if (!paper || !hero || !box.offsetHeight) return;
  const safe = parseFloat(getComputedStyle(hold).getPropertyValue('--tk-safe-t')) || 0;
  const set = (full, size) => { box.classList.toggle('is-full', full); box.style.setProperty('--hero', size); hold.style.setProperty('--above', `${size ? Math.round(138 * size) + 8 : 0}px`); };
  const over = () => paper.scrollHeight - paper.clientHeight > 4, room = () => box.offsetTop - safe - 12;
  const large = hold.clientHeight <= 690 ? 0.78 : 1;
  box.classList.remove('is-over', 'is-quiet');
  set(false, large);
  if (!over() && room() >= 138 * large) return;
  if (!over() && room() >= 138 * 0.72) { set(false, Math.floor(room() / 1.38) / 100); return; }
  const packs = () => [large, 0.86, 0.72, 0.6].some((size) => { if (size > large) return false; set(true, size); return !over(); });
  if (packs()) return;
  box.classList.add('is-quiet'); if (packs()) return;       // the lines at the foot go first, and everything else stays in its order
  box.classList.replace('is-quiet', 'is-over');       // what is left over to draw along: the counts, not what was won
}
/** No bars at the side: what can be scrolled further down is marked is-goes-on, and its lower edge fades (ui.css). */
function markScrolls(root) {
  const mark = (el) => { const on = el.scrollHeight - el.scrollTop - el.clientHeight > 8; el.classList.toggle('is-goes-on', on); if (LOOK_SHOWN) wholeRows(el, on); };
  // the words of a key at the foot stay inside it: a size smaller where they would not (Thai, small phones)
  const fit = () => { if (LOOK_SHOWN) for (const key of root.querySelectorAll('.nt:not([hidden]) .nt-foot > .nt-btn')) { key.classList.remove('is-tight', 'is-tighter'); for (const step of ['is-tight', 'is-tighter']) if (key.clientWidth && wordsWide(key) > key.clientWidth - 18) key.classList.add(step); } };
  // a bill: 头家 stands whole above it. With much to say the paper is packed closer first, then he gets smaller; with no room left he stays away.
  const bills = () => { if (LOOK_SHOWN) for (const box of root.querySelectorAll('.nt:not([hidden]) .nx-win.has-sign')) fitBill(box); };
  const all = () => { fit(); bills(); lists(); }, lists = () => root.querySelectorAll(':is(.tk-sheet, .tk-screen, .nt):not([hidden]) :is(.tk-scroll, .nt-body, .nt-in-win, .tkd-ways, .tkx-merge__in, .nx-paper, .nc-all, .tk-settings .tk-panel)').forEach(mark);
  let due = false;
  const soon = () => { if (due) return; due = true; requestAnimationFrame(() => { due = false; all(); }); };
  let rest = 0;                                       // while it moves nothing is held back; when it stands still, whole rows again
  root.addEventListener('scroll', (event) => { const el = event.target; if (!(el instanceof Element)) return; if (LOOK_SHOWN) { el.style.removeProperty('clip-path'); clearTimeout(rest); rest = setTimeout(all, 130); } else mark(el); }, { capture: true, passive: true });
  new MutationObserver(soon).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  addEventListener('resize', soon);
  if (LOOK_SHOWN) { root.addEventListener('load', soon, true); root.addEventListener('animationend', soon, true); }      // a picture that came in, a window that has opened: measured anew
  soon();
}

const CHEER_MS = 2300;             // how long a level-up stays without a tap
const CHEER_COLOURS = ['#FFD65C', '#FF6B5E', '#7CC7FF', '#8FE388', '#FFF6E0'];

export function createUI({ root, data, icons, audio, on, keepsProgress = true, plus }) {
  let save = EMPTY_SAVE;
  let settings = { ...EMPTY_SAVE.settings };
  let base = null;               // { name, params } of the base screen showing
  let sheets = [];               // { name, params } of the open sheets, bottom to top
  let paused = false;
  let toastTimer = 0;
  let toastAt = -1e9;

  const sfx = (name, how) => { if (audio) audio.play(name, how ?? undefined); };

  // Hidden until the stylesheet is in, so nothing is ever seen (or measured) unstyled.
  root.classList.add('tk-root');
  root.classList.toggle('is-lit', BRIGHT);
  root.classList.toggle('has-keys', KEYS_SHOWN);
  root.classList.toggle('is-game', LOOK_SHOWN);
  root.classList.toggle('is-round', ROUND_SHOWN);
  markScrolls(root);
  root.style.visibility = 'hidden';
  const ready = Promise.all([loadStyles(), loadSheet(new URL('./myshop.css', import.meta.url).href), ...plus.STYLES.map(loadSheet)]).then(() => { root.style.visibility = ''; });

  const extras = plus.createSkillBar({ data, on, powers: plus.powers });
  const hud = createHud({ data, icons, on, hintsOn: () => settings.hints, extras });
  const coach = createCoach({ on, hudAnchor: hud.anchorOf });
  const toastBox = h('div', { class: 'tk-toasts', 'aria-live': 'polite' });

  // A level of the hero is a moment: rays, confetti and a fanfare over whatever is showing. It asks
  // nothing of the player and goes by itself; a tap sends it away sooner.
  const cheerBox = h('div', { class: 'tk-levelup', hidden: true });
  let cheerTimer = 0;
  const endCheer = () => { clearTimeout(cheerTimer); cheerBox.hidden = true; cheerBox.replaceChildren(); };
  cheerBox.addEventListener('pointerdown', () => { endCheer(); holdTaps(); });       // the tap that sends it away does nothing else
  let cheerWaits = null;       // { level, points }: another moment is on (what was got, a sign, a new face): this one comes after it
  const busy = () => [...root.querySelectorAll('.nt-dim, .nt-raised, .nd-show, .tk-might')].some((node) => node.getClientRects().length > 0);
  function levelUp(level, points) {
    if (LOOK_SHOWN && base?.name !== 'result' && busy()) {
      const first = !cheerWaits;
      cheerWaits = { level, points: points + (cheerWaits?.points ?? 0) };
      const wait = () => { if (busy()) { setTimeout(wait, 200); return; } const next = cheerWaits; cheerWaits = null; levelUp(next.level, next.points); };
      if (first) setTimeout(wait, 200);
      return;
    }
    clearTimeout(cheerTimer);
    const opened = openedBy(save, data, level - points / plus.hero.POINTS_PER_LEVEL, level), codes = opened && [...new Set([opened.from, opened.to].map(({ stageId, index }) => levelNumber(data, stageId, index)))];
    const bits = prefersLessMotion() ? [] : Array.from({ length: 34 }, (_, i) => {
      const turn = (i / 34) * Math.PI * 2, out = 90 + ((i * 53) % 110);
      return h('i', { class: 'tk-levelup__bit', style: { background: CHEER_COLOURS[i % CHEER_COLOURS.length], '--x': `${Math.round(Math.cos(turn) * out)}px`, '--y': `${Math.round(Math.sin(turn) * out - 60)}px`, '--turn': `${(i * 131) % 720 - 360}deg`, 'animation-delay': `${(i % 6) * 28}ms` } });
    });
    if (LOOK_SHOWN) {
      const from = level - points / plus.hero.POINTS_PER_LEVEL, row = (name, was, now) => h('p', null, h('span', null, name), h('s', null, was), h('i', { class: 'nt-then' }), h('b', null, now));
      cheerBox.replaceChildren(h('i', { class: 'tk-levelup__rays' }), ...bits, h('div', { class: 'tk-levelup__sign' }, h('img', { src: personPicture(plus.hero.figureOf(save), plus.hero.wornLook(save, 'outfit')), alt: '', draggable: 'false' }), h('h2', null, t('头家升级')),
        h('div', null, row(t('等级'), String(from), String(level)), h('p', { class: 'is-one' }, h('span', null, t('技能点')), h('b', null, `+${points}`)), codes && h('p', { class: 'is-one' }, h('span', null, t('新关卡')), h('b', null, codes.join(' ~ '))))));
    } else cheerBox.replaceChildren(h('i', { class: 'tk-levelup__rays' }), ...bits,
      h('div', { class: 'tk-levelup__card' }, h('small', null, t('升级！')), h('b', null, t`头家 ${level} 级`), codes && h('span', null, t`新开 ${codes.join(' ~ ')}`)));
    cheerBox.hidden = false;
    sfx('levelup');
    cheerTimer = setTimeout(endCheer, CHEER_MS);
  }
  // Experience from outside a level (a daily task, a chest): a chip that rises and fades.
  const xpBox = h('div', { class: 'tk-xpchips', 'aria-hidden': 'true' });
  let xpWaits = 0;             // with the look of a game: said after the sign of what was raised, not over it
  const signOn = () => LOOK_SHOWN && [...root.querySelectorAll('.nt-raised, .ns-born, .nd-show')].some((node) => node.getClientRects().length > 0);
  function xpChip(amount) {
    if (signOn() || (LOOK_SHOWN && !mightBox.hidden)) { const first = !xpWaits; xpWaits += amount; const wait = () => { if (signOn() || !mightBox.hidden) { setTimeout(wait, 150); return; } const sum = xpWaits; xpWaits = 0; xpChip(sum); }; if (first) setTimeout(wait, 150); return; }
    const chip = h('b', { class: 'tk-xpchip' }, t`经验 +${amount}`);
    xpBox.replaceChildren(chip);
    sfx('xp');
    setTimeout(() => chip.remove(), 1600);
  }
  // The hero's level and experience as last seen. In a level and on its bill nothing is said here: the
  // bill shows both itself (plusmenus.js billLife). Nor over the sheet of a gift code, which lists the level it brought.
  let heroSeen = null;
  function watchHero() {
    if (!save.hero) return;
    const before = heroSeen, { level } = plus.hero.heroLevel(save), xp = save.hero.xp;
    heroSeen = { level, xp };
    if (!before || xp <= before.xp || !base || base.name === 'hud' || base.name === 'result' || base.name === 'title' || base.name === 'who' || sheets.some(({ name }) => name === 'settings')) return;
    if (LOOK_SHOWN) setTimeout(() => xpChip(xp - before.xp), 90); else xpChip(xp - before.xp);
    if (level > before.level) setTimeout(() => levelUp(level, (level - before.level) * plus.hero.POINTS_PER_LEVEL), 450);
  }

  // One of the five places at the foot (dock.js): 'home' is the page itself, the others lie over it. No page in between is seen.
  function turnTo(id, params = {}) {
    if (base?.name !== 'home') on.toHome();
    closeAllSheets();
    if (id !== 'home') openSheet(id, params);
    holdTaps();
  }
  const dock = createDock({ data, plus, on, getSave: () => save, toast: (text) => toast(text), sfx, turnTo, wayBack: () => LOOK_SHOWN && cameFrom && base?.name === 'home' && sheets.length === 1 && closeSheet });

  const menus = createMenus({
    dock, turnTo, leadBack: (name, params) => leadBack(name, params),
    data, icons, on, sfx, plus, giftLabel: extras.giftLabel,
    holdTaps: (ms) => holdTaps(ms),
    markTrays: (steps) => hud.markTrays(steps),
    getSave: () => save,
    getSettings: () => settings,
    keepsProgress,                 // false: this browser forgets the save when the page closes
    setSetting(key, value) {
      // Apply at once so the switch answers the tap; main.js persists it and may call setSave.
      settings = { ...settings, [key]: value };
      on.setting(key, value);
      refresh();
    },
    show: (screen, params) => show(screen, params),
    closeSheet,
    toast,
    levelUp,
  });

  // Sheets live in their own layer; the one opened last is moved to its end, so it is on top.
  const sheetLayer = h('div', { class: 'tk-sheets' }, SHEETS.map((name) => menus[name].el));
  root.append(hud.el, menus.title.el, menus.who.el, menus.home.el, menus.journey.el, menus.map.el, menus.myshop.el, menus.result.el, menus.reward.el,
    menus.pause.el, menus.arrange.el, sheetLayer, coach.el, toastBox, xpBox, cheerBox);
  // 带教 (showme.js): told on the page that lies on top; not while cooking, on a bill or under a cheer
  const showMe = createShowMe({ root, getSave: () => save, sfx, keep: (keys) => on.told(keys),
    where: () => { const name = sheets.at(-1)?.name ?? (base?.name === 'home' ? 'home' : null); return !name || paused || !cheerBox.hidden || (LOOK_SHOWN && root.querySelector('.nt-raised:not(.is-gone)')) ? null : { name, el: menus[name].el }; } });
  coach.el.after(showMe.el);

  // One place for the button click sound instead of a call in every handler.
  // Four tones of the same sound: deep for the one red key, light for a place in a row, lower for the way back.
  const tone = (el) => (!LOOK_SHOWN ? null : { rate: el.matches('.nt-main') ? .86 : el.matches('.nt-back') ? .78 : el.closest('.nt-nav, .nt-seg, .nt-chips, .nf-tabs, .mo-feet') ? 1.22 : 1 });
  root.addEventListener('click', (e) => { const el = e.target.closest('button'); if (el) sfx('click', tone(el)); });
  if (LOOK_SHOWN) createTouch({ root, sfx, knock: (pattern) => on.knock?.(pattern), quiet: () => base?.name === 'hud' });
  // A double tap is one tap: when the first one has changed what lies under the finger, the second does not
  // press the big button that is there now (the next step to buy, a window that opens again).
  let lastTap = { at: -1e9, x: 0, y: 0, on: null };
  window.addEventListener('click', (e) => {
    const on = root.contains(e.target) ? e.target.closest('button') : null, now = LOOK_SHOWN && e.timeStamp > 0 ? e.timeStamp : performance.now(), near = Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < DOUBLE_TAP_PX;
    const again = now - lastTap.at < DOUBLE_TAP_MS && near && e.detail > 0;
    if (again && on && on !== lastTap.on && on.matches('.tk-btn, .nt-btn, .nt-main, [data-once]' + (LOOK_SHOWN ? ', .nt-back, .nt-nav button, .mo-feet button' : ''))) { e.stopPropagation(); e.preventDefault(); return; }
    lastTap = { at: now, x: e.clientX, y: e.clientY, on };
  }, { capture: true });

  // Re-render a screen in place, keeping the scroll position of its list.
  function rerender(screen, params) {
    const scroller = screen.el.querySelector('.tk-scroll');
    const top = scroller ? scroller.scrollTop : 0;
    screen.render(params);
    if (top) screen.el.querySelector('.tk-scroll').scrollTop = top;
  }

  // Redraw what is showing after the save or a setting changed. The result bill is left
  // alone: it shows one finished run and re-rendering would replay its stamps (it only
  // updates the dot on its 升级 button).
  function refresh() {
    if (base && ['title', 'home', 'journey', 'map', 'myshop'].includes(base.name)) rerender(menus[base.name], base.params);
    if (base && base.name === 'result') menus.result.saveChanged();
    if (paused) menus.pause.render();
    for (const sheet of sheets) rerender(menus[sheet.name], sheet.params);
  }

  function setPaused(value) {
    paused = value;
    menus.pause.el.hidden = !value;
    coach.el.classList.toggle('is-away', value);          // the tutorial does not talk over the pause window
    if (value) menus.pause.render();
  }

  // The player arranges the trays: the kitchen stands still, only the trays and their names show.
  function setArranging(value, params) {
    root.classList.toggle('is-arranging', value);
    menus.arrange.el.hidden = !value;
    if (!value) hud.markTrays(null);
    if (value) { toastBox.replaceChildren(); menus.arrange.render(params); }     // the board stands where toasts appear
  }

  // a word said on the page before stays there; what a tap has just said about itself is kept
  // (and so it does with the next key that is pressed: it would lie over the title of what opens)
  if (LOOK_SHOWN) root.addEventListener('click', (e) => { if (base?.name !== 'hud' && e.target.closest('button')) hushOld(); }, { capture: true });
  const hushOld = () => { if (LOOK_SHOWN && performance.now() - toastAt > 400) toastBox.replaceChildren(); };
  // Where 「去做」 and 「去招聘」 lead away from: the back key of the page they open leads there again.
  let cameFrom = null;
  let mapFrom = null;      // the same for the map, which is no sheet: gone as soon as another page than 主页 follows
  const leadBack = (name, params) => { cameFrom = MORE_SHOWN && base?.name === 'home' && sheets.length ? { name, params } : null; if (MORE_SHOWN && base?.name === 'map' && !sheets.length) mapFrom = { name, params }; if (LOOK_SHOWN && cameFrom && sheets.length === 1) menus[sheets[0].name].render(); };

  function openSheet(name, params) {
    hushOld();
    // A sheet is open at most once: showing it again (the shop for another venue) redraws
    // it with the new params and brings it to the top.
    sheets = sheets.filter((sheet) => sheet.name !== name);
    sheets.push({ name, params });
    const { el } = menus[name];
    menus[name].render(params);
    el.hidden = false;
    if (sheetLayer.lastElementChild !== el) sheetLayer.append(el);
    menus[name].opened?.();
    holdTaps();
  }

  /** Closes the sheet on top and returns to what is underneath. */
  function closeSheet() {
    const top = sheets.pop();
    if (!top) return;
    menus[top.name].el.hidden = true;
    menus[top.name].closed?.();
    hushOld();
    holdTaps();
    if (!sheets.length && cameFrom && base?.name === 'home') { const { name, params } = cameFrom; cameFrom = null; openSheet(name, params); return; }
    // A sheet opened with nothing underneath (e.g. straight from main.js) has nowhere to
    // return to: the home page is the natural place.
    if (!sheets.length && !base) on.toHome();
  }

  function closeAllSheets() {
    for (const sheet of sheets) { menus[sheet.name].el.hidden = true; menus[sheet.name].closed?.(); }
    sheets = [];
    cameFrom = null;
  }

  // A second tap of a hasty finger must not land on whatever has just appeared under it.
  let tapTimer = 0;
  let heldUntil = 0;
  function holdTaps(ms = LOOK_SHOWN ? 170 : 300) {
    const until = performance.now() + ms;
    if (until <= heldUntil) return;            // a longer hold is running
    heldUntil = until;
    root.classList.add('is-changing');
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => root.classList.remove('is-changing'), ms);
  }

  // 战斗力 +N: said where he raised something, over whatever page that is. Two raises in a row are one plate that counts on.
  // What a level brings is not said: the bill has its own cheers. mightOf is worked out once for all that a tap changes.
  const mightBox = h('div', { class: 'tk-might', 'aria-live': 'polite', hidden: true });
  toastBox.before(mightBox);
  let might = null, mightDue = 0, mightTimer = 0, mightSum = 0;
  function watchMight() {
    if (!MIGHT_SHOWN || !plus.might) return;
    clearTimeout(mightDue);
    const say = () => {
      if (!save?.hero.who || base?.name === 'hud') return;
      if (signOn()) { mightDue = setTimeout(say, 150); return; }
      const now = plus.might.mightOf(save, data).total, more = might === null ? 0 : now - might;
      might = now;
      if (more < 1 || !(sheets.length || base?.name === 'myshop') || root.querySelector('.gd-bill')?.getClientRects().length) return;
      mightSum = mightBox.hidden ? more : mightSum + more;
      mightBox.replaceChildren(h('div', { class: 'tk-might__plate' }, clay('might'), h('span', null, t('战斗力')), h('b', null, now.toLocaleString('en-US')), h('u', null, '+' + mightSum.toLocaleString('en-US'))));
      mightBox.hidden = false;
      hush(mightBox);
      clearTimeout(mightTimer);
      mightTimer = setTimeout(() => { mightBox.hidden = true; }, MIGHT_MS);
    };
    mightDue = setTimeout(say, 60);
  }

  function show(screen, params = {}) {
    if (performance.now() - toastAt > 400) toastBox.replaceChildren();       // what was said on the page before stays there
    if (MOVED[screen]) { const [name, part] = MOVED[screen](params); show(name, { ...part, away: base?.name !== 'home' || sheets.length > 0 }); return; }
    if (SHEETS.includes(screen)) {
      openSheet(screen, params);
      return;
    }
    if (screen === 'pause') {
      setArranging(false);
      setPaused(true);
      return;
    }
    if (screen === 'arrange') {
      setPaused(false);
      setArranging(true, params);
      return;
    }
    if (!BASE_SCREENS.includes(screen)) throw new Error(`ui.show: unknown screen "${screen}"`);

    closeAllSheets();
    setPaused(false);
    setArranging(false);
    // show('hud') without a level returns to the level in progress (after pause);
    // with a level it starts a fresh HUD for a new run.
    const resumeHud = screen === 'hud' && !params.level && base?.name === 'hud';
    if (!resumeHud) {
      // a screen with timers of its own (the bill stamps its stars one by one) stops them
      if (base && menus[base.name]?.leave) menus[base.name].leave();
      for (const name of BASE_SCREENS) {
        const el = name === 'hud' ? hud.el : menus[name].el;
        el.hidden = name !== screen;
      }
      // the bill comes up under a hand that was cooking a moment ago: its buttons wait until it has been seen
      holdTaps(screen === 'result' ? BILL_HOLD_MS : LOOK_SHOWN ? 170 : 300);
      if (screen === 'reward') toastBox.replaceChildren();     // a tip left over from the bill: this moment is about the shop
      if (screen === 'hud') {
        hud.start(params.stage ?? stageOfLevel(data, params.level.id).stage, params.level, params.powers ?? null, params.sheets ?? [], !!params.flat);
        menus.levelStarted(params.level);
      } else {
        menus[screen].render(params);
        menus[screen].arrive?.();
      }
      const back = screen === 'home' && base?.name === 'map' && mapFrom;
      if (screen !== 'map') mapFrom = null;
      base = { name: screen, params };
      if (back) openSheet(back.name, back.params);
    }
    if (screen !== 'hud') coach.hide();
  }

  // On the menus a toast sits near the foot of the screen. Three screens have their busiest
  // place there, so on them it goes to the top instead (px below the safe area): during a
  // level, right under the HUD's top bar and clear of the ingredient trays; on the bill and
  // on a level's card, clear of the buttons (the tip about 升级 must not cover that button).
  function toastTop() {
    if (sheets.length || paused) {                   // a sheet or panel has its buttons at the foot
      // a page keeps its title: what is called out stands right below it
      const on = LOOK_SHOWN && !paused && sheets.length ? menus[sheets.at(-1).name].el : null, bar = on?.querySelector('.nt-top')?.getBoundingClientRect(), over = on?.querySelector(':scope > .nt-dim .nt-win')?.getBoundingClientRect();
      return bar?.height && !(over?.top < bar.bottom + 40) ? Math.round((bar.bottom - root.getBoundingClientRect().top) / seenAs(root)) + 2 : TOAST_GAP;
    }
    if (base?.name === 'hud') return uiInsets(root.clientWidth, root.clientHeight).hud + TOAST_GAP;
    if (base?.name === 'home') return LOOK_SHOWN ? Math.round(root.clientHeight * .3) : 62;     // under the top bar, clear of the big button
    return base?.name === 'result' ? TOAST_GAP : null;
  }

  // What is called out has no board of its own: a page's title it would stand on makes way for it.
  function hush(box) {
    if (!LOOK_SHOWN) return;
    const said = (box.querySelector('.tk-toast, .tk-might__plate') ?? box).getBoundingClientRect();
    for (const title of root.querySelectorAll('.nt-top > :is(h1, .nt-pill, .nt-info, .nt-tag), .nt-win > :first-child > h2')) {
      const at = title.getBoundingClientRect();
      title.classList.toggle('is-hushed', at.width > 0 && at.top < said.bottom && at.bottom > said.top && at.left < said.right + 4 && at.right > said.left - 4);
    }
  }

  function toast(text) {
    clearTimeout(toastTimer);
    const top = toastTop();
    toastBox.classList.toggle('is-top', top !== null);
    toastBox.style.top = top === null ? '' : `calc(var(--tk-safe-t) + ${top}px)`;
    toastBox.replaceChildren(h('div', { class: 'tk-toast' }, text));
    hush(toastBox);
    toastAt = performance.now();
    toastTimer = setTimeout(() => toastBox.replaceChildren(), Math.min(TOAST_MS[2], TOAST_MS[0] + TOAST_MS[1] * String(text).length));
  }

  return {
    /** Resolves when the stylesheet is applied; show() may be called before, the UI stays hidden until then. */
    ready,
    /** What is on screen, to be shown again by screens built for another language. */
    get here() { return { ...base, sheets: [...sheets] }; },
    setSave(next) {
      save = next;
      settings = { ...next.settings };
      watchHero();
      watchMight();
      refresh();
    },
    show,
    /** The extra skill uses chosen on a level's card and their price, handed over when it starts. */
    takeBought: (levelId) => menus.takeBought(levelId),
    hud: { frame: hud.frame, event: hud.event },
    /** Something opaque lies over the screen: a sheet or the pause panel. */
    get covered() { return sheets.length > 0 || paused; },
    tutorial: { show: (step, anchor, long) => { if (base?.name === 'hud') coach.show(step, anchor, long); },      // never over the bill
      hide: coach.hide, nudge: coach.nudge },
    toast,
    /** The UI's own tutorial targets ('hud:money', 'hud:heat') in the stage's anchor shape, or null. */
    anchor: hud.anchorOf,
  };
}
