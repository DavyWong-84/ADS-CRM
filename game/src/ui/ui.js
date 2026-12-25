// The game's DOM overlay (see the "ui.js" section of game/types.js). This file is the
// shell: it loads the stylesheet, owns which screen is showing and hands the work to
//   hud.js    the in-level HUD          menus.js  every other screen
//   coach.js  the tutorial overlay
//
// Screen model
//   base screens   title | map | intro | result | hud     exactly one is showing
//   pause          an overlay on top of the hud
//   sheets         shop | recipes | settings              open on top of whatever is showing;
//                  closing one returns to what is underneath
import { h } from './dom.js';
import { createHud } from './hud.js';
import { createMenus } from './menus.js';
import { createCoach } from './coach.js';

const BASE_SCREENS = ['title', 'map', 'intro', 'result', 'hud'];
const SHEETS = ['shop', 'recipes', 'settings'];
const TOAST_MS = 2200;

const FONT_LINKS = {
  'ZCOOL+KuaiLe': 'https://fonts.googleapis.com/css2?family=ZCOOL+KuaiLe&display=swap',
  'Noto+Sans+SC': 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&display=swap',
};

// Adds ui.css (and the two web fonts, unless the page already links them). Resolves when
// the stylesheet is applied, or failed: the UI must never wait forever on the network.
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
 *   hud          bottom edge of the HUD's top bar
 *   slip         an order chit for one dish with one request, at scale 1 (plain: 100)
 *   slipTall     the tallest chit: two dishes with requests (it may cover the customer's head)
 *   titleTop     bottom edge of the title signboard
 *   titleBottom  height of the tagline and the 开档 button at the bottom of the title
 */
export const UI_INSETS = { hud: 66, slip: 134, slipTall: 249, titleTop: 216, titleBottom: 170 };

const EMPTY_SAVE = { coins: 0, stars: {}, best: {}, upgrades: {}, settings: { sfx: true, music: true, hints: true }, seen: {} };

export function createUI({ root, data, icons, audio, on }) {
  let save = EMPTY_SAVE;
  let settings = { ...EMPTY_SAVE.settings };
  let base = null;               // { name, params } of the base screen showing
  let sheet = null;              // { name, params } of the open sheet
  let paused = false;
  let toastTimer = 0;

  const sfx = (name) => { if (audio) audio.play(name); };

  // Hidden until the stylesheet is in, so nothing is ever seen (or measured) unstyled.
  root.classList.add('tk-root');
  root.style.visibility = 'hidden';
  const ready = loadStyles().then(() => { root.style.visibility = ''; });

  const hud = createHud({ data, icons, on, hintsOn: () => settings.hints });
  const coach = createCoach({ on, hudAnchor: hud.anchorOf });
  const toastBox = h('div', { class: 'tk-toasts', 'aria-live': 'polite' });

  const menus = createMenus({
    data, icons, on, sfx,
    getSave: () => save,
    getSettings: () => settings,
    setSetting(key, value) {
      // Apply at once so the switch answers the tap; main.js persists it and may call setSave.
      settings = { ...settings, [key]: value };
      on.setting(key, value);
      refresh();
    },
    show: (screen, params) => show(screen, params),
    closeSheet,
    toast,
  });

  root.append(hud.el, menus.title.el, menus.map.el, menus.intro.el, menus.result.el,
    menus.pause.el, menus.shop.el, menus.recipes.el, menus.settings.el, coach.el, toastBox);

  // One place for the button click sound instead of a call in every handler.
  root.addEventListener('click', (e) => { if (e.target.closest('button')) sfx('click'); });

  // Re-render a screen in place, keeping the scroll position of its list.
  function rerender(screen, params) {
    const scroller = screen.el.querySelector('.tk-scroll');
    const top = scroller ? scroller.scrollTop : 0;
    screen.render(params);
    if (top) screen.el.querySelector('.tk-scroll').scrollTop = top;
  }

  // Redraw what is showing after the save or a setting changed. The result bill is left
  // alone: it shows one finished run and re-rendering would replay its stamps.
  function refresh() {
    if (base && (base.name === 'title' || base.name === 'map')) rerender(menus[base.name], base.params);
    if (paused) menus.pause.render();
    if (sheet) rerender(menus[sheet.name], sheet.params);
  }

  function setPaused(value) {
    paused = value;
    menus.pause.el.hidden = !value;
    if (value) menus.pause.render();
  }

  function closeSheet() {
    if (!sheet) return;
    menus[sheet.name].el.hidden = true;
    sheet = null;
    // A sheet opened with nothing underneath (e.g. straight from main.js) has nowhere to
    // return to: the map is the natural home.
    if (!base) on.toMap();
  }

  function show(screen, params = {}) {
    if (SHEETS.includes(screen)) {
      if (sheet) menus[sheet.name].el.hidden = true;
      sheet = { name: screen, params };
      menus[screen].render(params);
      menus[screen].el.hidden = false;
      return;
    }
    if (screen === 'pause') {
      setPaused(true);
      return;
    }
    if (!BASE_SCREENS.includes(screen)) throw new Error(`ui.show: unknown screen "${screen}"`);

    if (sheet) { menus[sheet.name].el.hidden = true; sheet = null; }
    setPaused(false);
    // show('hud') without a level returns to the level in progress (after pause);
    // with a level it starts a fresh HUD for a new run.
    const resumeHud = screen === 'hud' && !params.level && base?.name === 'hud';
    if (!resumeHud) {
      for (const name of BASE_SCREENS) {
        const el = name === 'hud' ? hud.el : menus[name].el;
        el.hidden = name !== screen;
      }
      if (screen === 'hud') hud.start();
      else menus[screen].render(params);
      base = { name: screen, params };
    }
    if (screen !== 'hud') coach.hide();
  }

  function toast(text) {
    clearTimeout(toastTimer);
    toastBox.replaceChildren(h('div', { class: 'tk-toast' }, text));
    toastTimer = setTimeout(() => toastBox.replaceChildren(), TOAST_MS);
  }

  return {
    /** Resolves when the stylesheet is applied; show() may be called before, the UI stays hidden until then. */
    ready,
    setSave(next) {
      save = next;
      settings = { ...next.settings };
      refresh();
    },
    show,
    hud: { frame: hud.frame, event: hud.event },
    tutorial: { show: coach.show, hide: coach.hide },
    toast,
    /** The UI's own tutorial targets ('hud:money', 'hud:heat') in the stage's anchor shape, or null. */
    anchor: hud.anchorOf,
  };
}
