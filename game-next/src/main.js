// Glue: boots the game, owns the main loop and passes things between the layers
// (rules in game/, 3D in stage/, DOM in ui/, sound in audio/). See game/types.js.
import * as data from './game/data.js';
import { createSim } from './game/sim.js';
import { createStore, keepPace, computeLoadout, applyResult, restar, trayOrder, buyUpgrade, upgradeState, nextLevelId, isUnlocked, SAVE_KEY, TRIAL_SAVE_KEY, cheapestSteps } from './game/save.js';
import { shownDecor, hangDecor, shopNews, keepOpened, VERSION_NAMES } from './game/growth.js';
import * as plus from './plus.js';
import { TRIAL } from './flags.js';
import { createTutorial } from './game/tutorial.js';
import { createDishLesson } from './game/dishlesson.js';
import { createStage } from './stage/stage.js';
import { createKitchen } from './stage/flatstage.js';
import { BRIGHT, LOOK_SHOWN } from './upcoming.js';
import { createArranger } from './arrange.js';
import { LAYOUTS, layoutOf, layoutOpen } from './game/layouts.js';
import { createIcons } from './stage/icons.js';
import { createUI, uiInsets } from './ui/ui.js';
import { scaleMedia } from './ui/dom.js';
import { tellAgain } from './ui/showme.js';
import { homeStageId } from './ui/venues.js';
import { createAudio } from './audio/audio.js';
import { fontsReady } from './art/kit.js';
import { TEXT as FRONT_TEXT } from './art/front/front.js';
import { COURT_TEXT } from './art/foodcourt.js';
import { t, localize, setLanguage, firstLanguage } from './lang/lang.js';
import { DECOR_NAMES } from './art/front/names.js';

const $ = (id) => document.getElementById(id);
const app = $('app'), canvas = $('scene'), boot = $('boot');
const params = new URLSearchParams(location.search);

// On wide screens the game stays a phone-shaped column in the middle.
const MAX_ASPECT = LOOK_SHOWN ? 0.76 : 0.72;
const PAGE_W = 412, PAGE_H = 725, PAGE_MOST = 1.6;       // the pages are laid out for a phone of this size; on a larger screen they grow with it (even.css --z)
const LONG_PRESS_MS = 520;
const HINT_LEVELS = 3; // the next ingredient is highlighted on the counter in a venue's first levels...
// ...and in every level that brings something new to cook (a dish, a request, a station)
const DISHES_TAUGHT = 3;     // new dishes of a venue whose first helping is made together (game/dishlesson.js)
const hintsFor = (level, index) => index < HINT_LEVELS || !!level.tutorial || !!(level.intro && (level.intro.dish || level.intro.mod));
const DUMP_TIP_GAP_MS = 9000;
const COURT_TUNE = 'kopitiam';

// How each kind of station sounds: `loop` while it cooks, `start` when the cook sets it
// going, `add` when an ingredient lands in it, `serve` when its dish goes out. A missing
// entry means the general sound. The sound module ignores names it does not have.
const STATION_SOUND = {
  wok: { loop: 'sizzle', start: 'toss' },
  grill: { loop: 'coals', start: 'tap' },
  pot: { loop: 'boil', start: 'tap', add: 'plop' },
  claypot: { loop: 'boil', start: 'lid', add: 'plop' },
  steamer: { loop: 'steam', start: 'lid' },
  bar: { add: 'pour', serve: 'clink' },
  roaster: { loop: 'coals', start: 'tap' },
  platter: { serve: 'clink' },
};
const soundOf = (station) => STATION_SOUND[station] || {};
// every cooking loop of the level, on or off: what a slot does decides
function cookingLoops(on) {
  if (!G.sim) return;
  for (const s of G.sim.state.slots) {
    const { loop } = soundOf(s.station);
    if (loop) audio.setLoop(loop, s.id, on && s.state === 'cooking');
  }
}

/* ------------------------------------------------------------------ boot */

const LEVELS = new Map();
for (const [stageId, stageDef] of Object.entries(data.STAGES)) {
  stageDef.levels.forEach((level, index) => LEVELS.set(level.id, { stageId, stageDef, level, index }));
}
const BUILT_STAGES = data.STAGE_ORDER.filter((id) => data.STAGES[id]), FIRST_LEVEL = data.STAGES[BUILT_STAGES[0]].levels[0].id;

const bootBar = boot.querySelector('.boot__fill');
const bootText = boot.querySelector('.boot__text');
const progress = (k, text) => { bootBar.style.transform = `scaleX(${k})`; if (text) bootText.textContent = text; };

const G = {
  mode: 'boot', // boot | menu | play
  paused: false,
  sim: null, tutorial: null, entry: null, ended: false,
  save: null, hintOn: false, press: null, resultTimer: 0, swallowTap: false,
  venue: null, // the stage whose shop stands behind the menus
  seenUpgrades: {}, // per venue, the upgrades that stood in the shop when it was last shown
  lesson: null, gifts: [], // the level's lesson, what its red packets held
  skillRow: false, // the level in play has a row of skill buttons under the trays
  tallSlips: false, // the level in play has customers who order two dishes (taller order slips)
  stuck: null, stuckTipAt: 0, // a station holding something nobody can use, see stuckSlot()
  billShown: false, // the result bill covers the scene
  arranger: null,  // while the player arranges the trays: takes the fingers (src/arrange.js)
  arrangeThen: null, // what follows: 'start' = the level begins, 'pause' = back to the pause panel
  paidUses: {},    // extra skill uses paid for the level in play
  paidPrice: 0,    // ... and what they cost
  skillsUsed: 0,   // skills used in it, for the daily tasks
  front: null,     // the shop seen from the street: { stageId, el, look, clip, foot }, el = the window a menu leaves for it
  looking: null,   // the shop page is open; gives the rectangle its window leaves free
};

let stage, ui, audio, icons, store;
// stamina, daily tasks, the shops that trade, the 头家's level: what goes on between the levels
const life = plus.createLife({ data, getSave: () => G.save, keep: () => keep(null) });

// The names and lines of the game's tables follow the language; the shop's signs stay Chinese.
const PAINTED = ['sign'];
function localizeTables(...modules) {
  for (const tables of modules) for (const table of Object.values(tables)) if (table && typeof table === 'object') localize(table, PAINTED);
}

// 不打烊, the level without an end, one per venue; its name is written in the language of the moment.
function addEndless() {
  for (const stageId of BUILT_STAGES) {
    const level = plus.collection.endlessLevel(stageId, data, life.now());
    LEVELS.set(level.id, { stageId, stageDef: data.STAGES[stageId], level, index: data.STAGES[stageId].levels.length });
  }
}

// The screens, in the language of the moment. Built again they take the place of the old ones.
async function buildScreens() {
  const old = $('ui'), root = ui ? old.cloneNode(false) : old, here = ui && ui.here;
  if (ui) old.after(root);
  const next = createUI({ root, data, icons, audio, on: callbacks, keepsProgress: store.persistent, plus });
  next.setSave(G.save);
  await next.ready;
  ui = next;
  if (LOOK_SHOWN) scaleMedia(parseFloat(app.style.getPropertyValue('--z')) || 1);
  if (!here) return;
  old.remove();
  ui.show(here.name, here.params);
  for (const { name, params: with_ } of here.sheets) ui.show(name, with_);
}

// kept: what the previous version of this page handed over when it was replaced while open
async function start(kept) {
  const names = Object.values(data.RECIPES).map((r) => r.name).join('');     // for the menu boards, before they are translated
  localizeTables(data, { DECOR_NAMES, VERSION_NAMES }, plus.powers, plus.hero, plus.daily, plus.rounds, plus.coming, plus.staff, plus.gems, { LAYOUTS, COURT: plus.foodcourt.COURT }, plus.guardData, plus.boss, plus.happenings, { FESTS: plus.fests.FESTS, LOOK_NAMES: plus.fitout.LOOK_NAMES, FIT_STEPS: plus.fitout.FIT_STEPS }, { COLOURS: plus.dishup.COLOURS, KINDS: plus.dishup.KINDS }, plus.lane, { DEEDS: plus.deeds.DEEDS, MEALS: plus.meals.KINDS, COINRUN: plus.coinrun.COINRUN, COIN_BOSS: plus.coinrun.COIN_BOSS });
  await setLanguage(firstLanguage()).catch(() => {});     // without its table the game speaks Chinese
  progress(0.08, t('生火中…'));
  await fontsReady(names + Object.values(data.STAGES).map((st) => st.name + (st.sign || '')).join('') + FRONT_TEXT + COURT_TEXT);
  const key = TRIAL ? TRIAL_SAVE_KEY : SAVE_KEY;
  store = createStore(undefined, key);
  // Progress handed over by the previous version of the page goes through the same
  // checks as a stored one: its shape may be older than this code.
  if (kept && kept.key === key && kept.save && typeof kept.save === 'object') store.save(kept.save);
  G.save = store.load();
  addEndless();
  const road = G.save.road;
  if (keepOpened(G.save, data)) { if (G.save.road !== road) { keepPace(G.save, data, true); plus.collection.keepCards(G.save); } store.save(G.save); }     // a save from before the shop grew, or from when a venue had ten or thirty levels
  if (keepPace(G.save, data)) store.save(G.save);     // from when level 100 took nine months and no level waited for the 头家
  if (plus.collection.catchUp(G.save, data)) store.save(G.save);     // a save from before there were skills and bags
  if (restar(G.save, data)) store.save(G.save);     // the star targets were lowered since
  if (life.begin(G.save)) store.save(G.save);     // the levels played before there was a home page count, finished venues trade
  if (G.save.settings.lang) await setLanguage(G.save.settings.lang).catch(() => {});

  audio = createAudio();
  audio.setEnabled({ sfx: G.save.settings.sfx, music: G.save.settings.music });
  audio.music(true, 'home'); // starts at the first tap, if the music setting allows

  G.venue = homeStageId(data, G.save); // its shop is the one shown behind the menus
  stage = createStage({ canvas, styleName: data.STAGES[G.venue].style || 'night' });
  if (BRIGHT) stage = createKitchen(stage, { host: app, before: canvas.nextSibling });
  stage.onContextLost = pause;
  stage.showFront(true);
  layout();
  progress(0.2, t('备料中…'));
  await nextFrame();

  icons = createIcons({ data });
  icons.look = (id) => icons.portrait('look:' + id, () => plus.looks.lookObject(id));
  await icons.warm({ data, stageDef: data.STAGES[G.venue], onProgress: (k) => progress(0.2 + k * 0.4) });
  icons.release();

  await buildScreens();
  progress(0.65, t('搭档口…'));
  await nextFrame();

  G.mode = 'menu';
  app.dataset.screen = 'title';
  ui.show('title');
  await G.frontReady;
  progress(1, t('开档！'));
  boot.classList.add('boot--gone');
  setTimeout(() => boot.remove(), 600);

  if (hot && hot.snapshot) hot.snapshot(() => ({ key, save: G.save }));
  window.addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  bindInput();
  last = performance.now();
  requestAnimationFrame(tick);
  if (params.has('debug')) window.__tk = { G, stage, get ui() { return ui; }, data, anchor, startLevel }; // for automated play-tests
  window.__ready = true;
  warmOtherVenues();
}

// Pictures for the other venues' menus are drawn once the title screen is up, a few per
// idle moment, so the first screen does not wait for them.
async function warmOtherVenues() {
  for (const id of BUILT_STAGES) {
    if (id === G.venue) continue;
    await new Promise((r) => setTimeout(r, 400));
    await icons.warm({ data, stageDef: data.STAGES[id] });
  }
  icons.release();
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

/* ---------------------------------------------------------------- layout */

function safeInsets() {
  const cs = getComputedStyle($('safe'));
  return { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
}

// a phone lying on its side: index.html covers the game with a "turn me" card
const sideways = window.matchMedia('(orientation: landscape) and (max-height: 500px)');

function layout() {
  // While the shop page is open the stall is framed in the window it leaves free.
  const hole = G.looking && G.looking();
  if (hole && stage) {
    const { width, height } = app.getBoundingClientRect();
    stage.setView('shop', { immediate: true });
    stage.resize(width, height, { titleTop: hole.top, titleBottom: height - hole.bottom });
    return;
  }
  const W = window.innerWidth, H = window.innerHeight;
  if (sideways.matches) pause();
  const w = Math.min(W, Math.round(H * MAX_ASPECT));
  app.style.width = w + 'px'; app.style.setProperty('--app-w', w + 'px');
  if (LOOK_SHOWN) { const z = Math.max(1, Math.min(w / PAGE_W, H / PAGE_H, PAGE_MOST)); app.style.setProperty('--z', z.toFixed(3)); app.style.setProperty('--page-w', w / z + 'px'); app.style.setProperty('--vh', H / z / 100 + 'px'); if (ui) scaleMedia(z); }
  if (!stage) return;
  const inset = safeInsets(), room = uiInsets(w, H);
  // room the overlay needs: the top bar and one order slip above the customers while
  // cooking, the name board and the start button around the stall on the title screen
  stage.resize(w, H, {
    top: inset.top, bottom: inset.bottom + (G.skillRow ? plus.SKILL_BAR_H : 0), hud: room.hud, slip: G.tallSlips ? room.slipTall : room.slip,
    titleTop: room.titleTop + (w > 430 ? 20 : 0), titleBottom: room.titleBottom,
  });
  if (G.front) frameFront(true);
}

/* --------------------------------------------------------------- screens */

// The shop seen from the street, in the window a menu screen leaves for it (el). look = 'shop', 'map'
// or the decoration to go close to (stage/shopfront.js); decor = versions shown in place of the player's own ({ id: version
// or null }). Resolves to true once it stands there and nothing else was asked for meanwhile.
function showFront({ stageId, el, look, decor = {}, clip = false, foot = 0 }) {
  if (G.mode === 'play') { stopLevel(); G.mode = 'menu'; }     // the bill was left for a reward
  const moved = !G.front || G.front.stageId !== stageId || G.front.clip !== clip;
  G.front = { stageId, el, look, clip, foot };
  G.venue = stageId;
  if (G.frontBroken) { if (G.stall !== stageId) showStall(); return G.frontReady = Promise.resolve(false); }
  if (!G.looking) stage.showFront(true);
  const owned = { ...shownDecor(G.save, data), ...decor };
  for (const id of Object.keys(owned)) if (owned[id] === null) delete owned[id];
  const outfit = plus.collection.worn(G.save, 'outfit'), who = plus.hero.figureOf(G.save);
  const state = { stage: stageId, decor: owned, look: `${who} ${outfit}`, boss: () => plus.looks.boss(outfit, who) };
  const wait = !stage.front.shows(state);
  if (wait) { app.classList.add('is-building'); speed.settle = 1; }
  frameFront(moved || wait);
  G.frontReady = stage.front.show(state).then((ok) => {
    if (ok) app.classList.remove('is-building');
    return ok;
  }, (e) => {
    // the menus work without it: the counter stands behind them, as it does while cooking
    console.error('[front] ' + ((e && e.stack) || e));
    G.frontBroken = true;
    app.classList.remove('is-building');
    if (G.mode !== 'play') showStall();     // a level may have begun meanwhile: its kitchen stays
    return false;
  });
  return G.frontReady;
}

function frameFront(immediate) {
  const { el, look, clip, foot } = G.front, box = el.getBoundingClientRect(), base = app.getBoundingClientRect();
  if (box.width < 1 || box.height < 1) return;     // its screen is hidden
  stage.front.frameIn({ x: box.left - base.left, y: box.top - base.top, w: box.width, h: box.height }, look, { immediate, clip, foot });
}

// The counter as a backdrop: for the shop page, whose upgrades stand on it.
function showStall() {
  stage.showFront(false);
  speed.settle = 1;
  const stageId = G.stall = G.venue, stageDef = data.STAGES[stageId];     // G.stall: whose counter stands there empty
  stage.load({ stageId, stageDef, level: null, loadout: computeLoadout(G.save, stageId, data), data, makeWok: chosenWok(), upgrades: shownUpgrades(stageId), trayOrder: trayOrder(G.save, stageId, data), layout: layoutOf(G.save, stageId, data) });
  // on the title the 头家 stands in the middle, in the clothes the player put on
  stage.setAmbient(true, { types: ['auntie', 'uncle', 'student'], makeHost: () => plus.looks.boss(plus.collection.worn(G.save, 'outfit'), plus.hero.figureOf(G.save)) });
  stage.setView(G.looking ? 'shop' : 'title', { immediate: G.mode === 'boot' });
}

function stopLevel() {
  // a 不打烊 left half way counts as it stands
  if (G.sim && !G.ended && G.entry.level.endless) {
    const run = G.sim.result(), reward = bookEndless(run), { coins } = reward;
    life.finished({ level: G.entry.level, stageId: G.entry.stageId, starsBefore: G.save.stars, result: run, reward, packets: G.gifts.length, skills: G.skillsUsed });
    keep(null);
    if (coins > 0) setTimeout(() => ui.toast(t`上一轮也算数，+${coins} 金币`), 0);     // once the next screen is up: a toast finds its place by it
  }
  clearTimeout(G.resultTimer);
  cookingLoops(false);
  audio.setLoop('fever', 'main', false);
  G.sim = null; G.tutorial = null; G.ended = false; G.paused = false; G.press = null; G.stuck = null; G.billShown = false; G.arranger = null;
  if (ui) ui.tutorial.hide();
}

// 不打烊 and 美食中心 are booked in their own ways.
const bookEndless = (result) => (G.entry.level.court ? plus.foodcourt.applyCourt(G.save, data, life.now(), G.entry.level, result, Math.random)
  : plus.collection.applyEndless(G.save, G.entry.stageId, result));

// paidUses: extra skill uses that were paid for already
// The pictures of a level: fetched as soon as it is likely to be played (its window is open, or it is the next one).
function preparePictures(entry, powers = null) {
  if (!entry) return Promise.resolve();
  const { stageId, stageDef, level } = entry, guest = powers?.happening?.type;
  return stage.prepare({ stageId, stageDef, level, data, wok: plus.collection.worn(G.save, 'wok'), types: [...(powers?.regulars?.people ?? []).map(({ type }) => type), ...(guest ? [guest] : [])], happening: !!powers?.happening });
}

// The kitchen's clock stands still until they are there, but no longer than this.
const PICTURES_MS = 3000;
function waitForPictures(ready) {
  const wait = G.fetching = { until: performance.now() + PICTURES_MS };
  ready.then(() => { if (G.fetching === wait) G.fetching = null; });
}

function startLevel(levelId, paidUses = {}) {
  if (levelId.endsWith('-endless')) addEndless();     // the menu of today, should midnight have passed
  const entry = LEVELS.get(levelId);
  if (!entry) return;
  stopLevel();
  G.entry = entry;
  const { stageId, stageDef, level, index } = entry, { court } = level;
  if (!court) G.venue = stageId;
  // what the player owns changes the loadout, and skills come along
  const kit = plus.collection, loadout = court ? plus.foodcourt.courtLoadout(G.save, entry, data) : computeLoadout(G.save, stageId, data);
  if (!court) kit.addKit(loadout, G.save, stageId, data);
  plus.hero.addHero(loadout, G.save, data);
  const bought = ui.takeBought(levelId);
  if (bought.price > 0 && bought.price <= G.save.coins) {
    G.save.coins -= bought.price;
    life.spent(bought.price);
    keep(null);
    paidUses = bought.uses;
  }
  G.paidPrice = bought.price > 0 && paidUses === bought.uses ? bought.price : 0;
  G.paidUses = paidUses;
  G.lesson = lessonOf(level);
  const powers = kit.levelPowers(G.save, level, data, paidUses, { packetSure: !!G.lesson && G.lesson.packet === true, now: life.callbacks.now() });
  if (powers && G.lesson) powers.ama = null;            // the lesson shows the order
  if (powers && !court && !G.lesson) powers.happening = params.get('happen') && !level.boss ? plus.happenings.happeningIn(params.get('happen'), level, data) : plus.happenings.whatHappens(G.save, level, data, Math.random);
  if (level.endless) level.record = court ? 0 : kit.endlessRecord(G.save, stageId).money;
  G.gifts = [];
  G.skillsUsed = 0;
  G.helped = false;
  const seed = Number(params.get('seed')) || (Date.now() % 2147483647) || 1;
  // with a lesson about a dish the first customer orders it (sim.js lessonFirst)
  G.sim = createSim({ level: G.lesson && G.lesson.dish ? { ...level, tutorial: 'dish' } : level, stage: stageDef, data, loadout, seed, powers });
  G.tutorial = !G.lesson ? null : G.lesson.dish ? createDishLesson({ sim: G.sim, data, recipe: G.lesson.dish }) : createTutorial(G.lesson.script, G.sim);
  G.hintOn = G.save.settings.hints && hintsFor(level, index);
  speed.settle = 1;
  const tall = level.twoItems > 0;
  const row = !!powers && Object.keys(powers.skills).length > 0;
  if (tall !== G.tallSlips || row !== G.skillRow) { G.tallSlips = tall; G.skillRow = row; layout(); }
  audio.music(true, court ? COURT_TUNE : stageId);          // each venue has its own tune
  stage.showFront(false);
  G.stall = null;
  waitForPictures(preparePictures(entry, powers));
  stage.load({ stageId, stageDef, level, loadout, data, makeWok: chosenWok(), upgrades: shownUpgrades(stageId), greets: !!(powers && powers.greet), trayOrder: court ? plus.foodcourt.courtTrays(G.save, entry) : trayOrder(G.save, stageId, data), layout: layoutOf(G.save, stageId, data), wok: plus.collection.worn(G.save, 'wok') });
  app.classList.toggle('is-flat', !!stage.flat);
  stage.setView('play');
  G.mode = 'play';
  app.dataset.screen = 'hud';
  ui.show('hud', { level, stage: stageDef, flat: !!stage.flat, powers, sheets: plus.cheatsheet.sheetsFor(G.save, level, life.now(), data) });
}

// The kitchen stands still and the player moves the trays about. then: see G.arrangeThen.
function arrangeTrays(then) {
  if (G.mode !== 'play' || G.ended) return;
  const { stageId } = G.entry;
  G.paused = true;
  G.arrangeThen = then;
  G.arranger = createArranger({
    trays: stage.trays, sound: (name) => audio.play(name),
    onChange: (order) => { G.save.trays[stageId] = order; G.save.seen.trayTip = true; G.save.seen.trayMoved = true; keep(null); },
  });
  // until the player has moved a tray once, a hand shows how: from the first tray to the one beside it
  const [from, to] = (G.save.trays[stageId] || G.entry.stageDef.trays).map((id) => anchor('ingredient:' + id)).filter((at) => at.visible);
  const demo = !G.save.seen.trayMoved && from && to ? { from, to } : null;
  ui.show('arrange', { start: then === 'start', demo, stageId, level: G.entry.level, stageDef: G.entry.stageDef });
}

// The guided steps a level begins with, or null: its own, or the lesson about skills and red packets
// in the first level played that has them.
function lessonOf(level) {
  if (level.endless) return null;
  const { LESSON } = plus.powers;
  const own = level.tutorial && { script: data.TUTORIALS[level.tutorial], seenKey: 'tut:' + level.tutorial };
  if (own && !G.save.seen[own.seenKey]) return own;
  const skills = { script: LESSON.script, seenKey: 'tut:' + LESSON.key, packet: true };
  if (!G.save.seen[skills.seenKey] && plus.collection.reached(level.id, LESSON.from, data)
    && plus.collection.broughtSkills(G.save, level, data, life.callbacks.now()).includes(LESSON.skill)) return skills;
  // a new dish: its first helping is made together, once, by a player who has not passed this level yet
  // (the first few of a venue only: after those the player knows how its kitchen works)
  const dish = !level.tutorial && level.intro && level.intro.dish;
  if (!dish || G.save.seen['dish:' + dish] || G.save.stars[level.id] > 0) return null;
  const nth = G.entry.stageDef.levels.filter((l) => !l.tutorial && l.intro && l.intro.dish).findIndex((l) => l.id === level.id);
  return nth >= 0 && nth < DISHES_TAUGHT ? { dish, seenKey: 'dish:' + dish } : null;
}

// The bought upgrades of a venue as things in the shop. What was bought since the
// shop was last shown drops in, once.
function shownUpgrades(stageId) {
  const owned = { ...G.save.upgrades[stageId] };
  const before = G.seenUpgrades[stageId] ?? owned;
  G.seenUpgrades[stageId] = owned;
  return { owned, fresh: Object.keys(owned).filter((id) => owned[id] > (before[id] ?? 0)), dress: plus.dressUpgrades };
}

// The wok the player has chosen.
const chosenWok = () => () => plus.looks.wokLook(plus.collection.worn(G.save, 'wok'));

function toMenu(screen, screenParams) {
  stopLevel();
  G.mode = 'menu';
  if (screen === 'home' && !plus.hero.chosen(G.save)) screen = 'who';     // first of all: who the player is
  if (!G.frontBroken) stage.showFront(true);
  app.dataset.screen = screen;
  if (screen !== 'intro') audio.music(true, 'home');       // the menus have a tune of their own; between two levels the venue's goes on
  ui.show(screen, screenParams);
  if (screen === 'home' && G.save.seen.newsDue) ui.show('news');
}

function pause() {
  if (G.mode !== 'play' || G.paused || G.ended) return;
  G.paused = true;
  cookingLoops(false);
  audio.setLoop('fever', 'main', false);
  ui.show('pause');
}

function finishLevel() {
  const { level } = G.entry;
  const result = G.sim.result();
  const starsBefore = { ...G.save.stars };
  const reward = level.endless ? bookEndless(result) : applyResult(G.save, level.id, result);
  if (G.tutorial && G.tutorial.done) G.save.seen[G.lesson.seenKey] = true;
  const news = shopNews(starsBefore, G.save, level.id, data);
  if (news?.decor) { news.decor.hung = G.save.decor[news.decor.id]; delete G.save.decor[news.decor.id]; }     // the better one goes up in place of what was chosen
  const gained = life.finished({ level, stageId: G.entry.stageId, starsBefore, result, reward, packets: G.gifts.length, skills: G.skillsUsed });
  store.save(G.save);
  ui.setSave(G.save);
  audio.setLoop('fever', 'main', false);
  audio.play((level.endless ? reward.newBest : result.stars > 0) ? 'win' : 'lose');
  G.resultTimer = setTimeout(() => {
    if (G.mode !== 'play' || !G.ended) return;
    ui.show('result', { level, result, reward, gifts: G.gifts, news, gained });
    G.billShown = true;
  }, 1500);
}

// A level costs stamina when it begins. Without enough of it the panel opens that says how to get some.
function payStamina() {
  if (life.payForLevel()) { keep(null); return true; }
  audio.play('error');
  ui.show('stamina', { need: true });
  return false;
}

// A big guest who was won over comes three times a day at most (game/guestbook.js); before that, as often as it takes.
function stillComes(levelId) {
  const level = LEVELS.get(levelId)?.level;
  if (!level?.boss || plus.guestbook.guestState(G.save, Date.now(), level).left > 0) return true;
  audio.play('error');
  ui.toast(t`${plus.boss.BOSSES[level.boss.who].name}今天不来了，明天再来`);
  return false;
}

const callbacks = {
  prepare: (levelId) => { preparePictures(LEVELS.get(levelId)); },
  ...life.callbacks,
  chooseWho: (who) => {
    const res = life.callbacks.chooseWho(who);
    // a new player cooks at once; the page of the house comes after the first level
    if (res.ok) { audio.play('star'); if (Object.values(G.save.stars).some((n) => n > 0) || !callbacks.play(FIRST_LEVEL)) toMenu('home'); }
    return res;
  },
  play: (levelId, { arrange = false } = {}) => {
    if (!stillComes(levelId) || !payStamina()) return false;
    if (arrange) G.save.seen.trayTip = true;    // the player knows where it is
    startLevel(levelId);
    if (arrange) arrangeTrays('start');
    return true;
  },
  // 美食中心: the kitchen is built for the dishes on the board
  playCourt: (dishes, today) => {
    if (!payStamina()) return false;
    if (!today) G.save.court.menu = [...dishes];
    const made = plus.foodcourt.courtLevel(dishes, data, { today });
    LEVELS.set(made.level.id, { ...made, index: 0 });
    startLevel(made.level.id);
    return true;
  },
  toCourt: () => { toMenu('home'); ui.show('court'); },
  // 外卖守店 has the tune of the 大炒 while the orders come in
  deliveryTune: (busy) => audio.music(true, busy ? 'daichow' : 'home'),
  knock: (pattern) => { if (G.save.settings.buzz && navigator.vibrate) navigator.vibrate(pattern); },
  arrange: () => arrangeTrays('pause'),
  arrangeReset: () => G.arranger && G.arranger.reset([...G.entry.stageDef.trays]),
  // 阵型: the whole counter is set out in another way, and stays so in this venue
  layOut: (id) => {
    if (!G.arranger || !layoutOpen(G.save, id, data)) return false;
    G.arranger.stop();
    G.save.layouts[G.entry.stageId] = id;
    keep(null);
    stage.trays.layOut(id);
    audio.play('toss');
    return true;
  },
  // 摆食材 before a level, and thought better of it: back to the card of the level, and the stamina with him
  arrangeLeave: () => {
    if (!G.arranger || G.arrangeThen !== 'start') return;
    const { level, stageId } = G.entry;
    G.arranger.stop();
    G.arranger = null;
    life.refundLevel();
    G.save.coins += G.paidPrice;
    keep(null);
    toMenu('home');
    ui.show('map', { stageId });
    ui.show('intro', { level });
  },
  arrangeDone: () => {
    if (!G.arranger) return;
    G.arranger.stop();
    G.arranger = null;
    if (G.arrangeThen === 'start') callbacks.resume(); else ui.show('pause');
  },
  retry: () => {
    if (!G.entry) return;
    // begun again before its end: the stamina and the extra skill uses paid for it are still the player's
    const again = G.mode === 'play' && !G.ended;
    if (again || (stillComes(G.entry.level.id) && payStamina())) startLevel(G.entry.level.id, again ? G.paidUses : {});
  },
  // 不打烊, when the player has had enough: the bill as after three lost customers
  closeShop: () => {
    G.paused = false;
    ui.show('hud');
    G.sim.close();
  },
  next: () => {
    const id = G.entry && nextLevelId(G.entry.level.id, data);
    // the next level may be the first of a venue that is still closed: the map explains what it needs
    if (id && isUnlocked(G.save, id, data)) {
      const entry = LEVELS.get(id), intro = () => ui.show('intro', { level: entry.level });
      // in the bright look the stall rolls on to the next stop of the street first
      if (BRIGHT && entry.index > 0) toMenu('map', { stageId: entry.stageId, walk: entry.index, then: intro }); else intro();
    }
    else toMenu('map', id ? { stageId: LEVELS.get(id).stageId } : undefined);
  },
  toMap: (stageId, round) => toMenu('map', stageId && data.STAGES[stageId] ? { stageId, round } : undefined),
  toHome: () => {
    // left before anything was served: the stamina this level cost comes back
    if (G.mode === 'play' && !G.ended && G.sim && G.sim.state.served === 0) { life.refundLevel(); keep(null); }
    toMenu('home');
  },
  toTitle: () => toMenu('title'),
  front: showFront,
  // another version of a decoration is hung up in the window, to look at or because it was earned
  tryDecor: async (id, version) => {
    audio.play('add');
    if (await G.frontReady) await stage.front.setDecor(id, version, { drop: true });     // tapped while the shop is still being put up: once it stands
  },
  // one of the player's own is chosen, and stays
  hangDecor: (id, version) => { if (hangDecor(G.save, data, id, version)) { keep(null); callbacks.tryDecor(id, version); } },
  buy: (stageId, upgradeId) => {
    const { nextCost } = upgradeState(G.save, stageId, upgradeId, data), res = buyUpgrade(G.save, stageId, upgradeId, data);
    audio.play(res.ok ? 'buy' : 'error');
    if (!res.ok) return;
    life.spent(nextCost);
    store.save(G.save);
    ui.setSave(G.save);
    // the new burner / shelf appears right away, in the shop it was bought for
    if (G.looking && G.mode === 'menu' && data.STAGES[stageId]) { G.venue = stageId; showStall(); }
  },
  // 一键升级: the cheapest step first, as long as there are coins. How many steps it was.
  buyAll: (stageId) => {
    const steps = cheapestSteps(G.save, stageId, data);
    for (const { id, cost } of steps) { buyUpgrade(G.save, stageId, id, data); life.spent(cost); }
    audio.play(steps.length ? 'buy' : 'error');
    if (steps.length) keep(null);
    return steps.length;
  },
  // The shop page (whereAt gives the rectangle of its window), or null when it closes.
  look: (stageId, whereAt = null) => {
    if (G.mode === 'play' && !G.billShown) return;     // never while a level is being played
    G.looking = whereAt;
    app.classList.toggle('is-looking', !!whereAt);
    if (whereAt) {
      const fromBill = G.mode === 'play';
      if (fromBill) { stopLevel(); G.mode = 'menu'; app.dataset.screen = 'result'; }     // the bill stays, its kitchen is cleared
      G.venue = stageId;
      showStall();
    } else {
      stage.setView('title', { immediate: true });
      if (app.dataset.screen !== 'result' && !G.frontBroken) stage.showFront(true);
      // another venue's counter may have been looked at: back to the one on the screen
      if (app.dataset.screen !== 'result' && G.front) G.venue = G.front.stageId;
    }
    layout();
  },
  pause,
  resume: () => {
    G.paused = false;
    if (G.sim && G.sim.state.fever > 0) audio.setLoop('fever', 'main', true);
    ui.show('hud');
  },
  setting: (key, value) => {
    G.save.settings[key] = value;
    store.save(G.save);
    audio.setEnabled({ sfx: G.save.settings.sfx, music: G.save.settings.music });
    if (key === 'hints' && G.entry) G.hintOn = value && hintsFor(G.entry.level, G.entry.index);
  },
  // Another language: only offered on the title and in the settings, never while a level is played.
  language: async (id) => {
    try {
      await setLanguage(id);
    } catch {
      ui.toast(t('换不了语言，请检查网络'));
      return;
    }
    G.save.settings.lang = id;
    store.save(G.save);
    addEndless();
    await buildScreens();
  },
  // the guided first steps run again the next time their levels are played
  replayTutorial: () => {
    for (const key of Object.keys(G.save.seen)) if (key.startsWith('tut:')) delete G.save.seen[key];
    tellAgain(G.save);
    store.save(G.save);
  },
  takeAma: (along) => { const res = plus.grandma.takeAma(G.save, data, along); if (res.ok) keep(null); return res; },
  takeSheet: (recipe, level) => { const res = plus.cheatsheet.takeSheet(G.save, recipe, level, life.now(), data); if (res.ok) { audio.play('perfect'); keep(null); } return res; },
  // Skills and packets during a level, bags and the collection between levels.
  useSkill: (id) => extraAct({ kind: 'skill', id }, () => G.sim.useSkill(id)),
  tapPacket: (uid) => extraAct({ kind: 'packet', id: 0 }, () => G.sim.tapPacket(uid)),
  // (the sheets play the sound of these two themselves)
  upgradeSkill: (id) => { const res = plus.collection.upgradeSkill(G.save, id); if (res.ok) keep(null); return res; },
  craft: (id) => { const res = plus.collection.craft(G.save, id); if (res.ok) keep(null); return res; },
  raiseDish: (id) => { const res = plus.dishup.raiseDish(G.save, id, data); if (res.ok) { life.raised(res); keep(null); } return res; },
  raiseMany: (id) => { const res = plus.dishup.raiseMany(G.save, id, data); if (res.ok) { life.raised(res); keep(null); } return res; },
  craftAll: () => { const done = plus.collection.craftAll(G.save, data); if (done.length) keep(null); return done; },
  upgradeAll: () => { const done = plus.collection.upgradeAll(G.save, data); if (done.length) keep(null); return done; },
  wear: (id) => {
    const res = plus.collection.wear(G.save, id);
    if (res.ok) { keep('buy'); if (G.looking) showStall(); }
    return res;
  },
  portrait: (face) => { const res = plus.portrait.choosePortrait(G.save, face); if (res.ok) keep(null); return res; },
  newsRead: () => {
    if (!G.save.seen.newsDue) return;
    delete G.save.seen.newsDue;
    delete G.save.seen.newsHome;
    keep(null);
  },
  tutorialTap: () => {
    const step = G.tutorial && G.tutorial.current;
    if (!step || step.until !== 'tap') return;
    G.tutorial.onTap();
    G.swallowTap = true; // until the next frame, see the canvas pointerdown handler
  },
  tipOnce,
  tutorialSkip: () => { if (G.tutorial && !G.tutorial.done) { G.tutorial.skip(); audio.play('tap'); } },      // frame() writes down that it was seen
};

function keep(sound) {
  store.save(G.save);
  ui.setSave(G.save);
  if (sound) audio.play(sound);
  return true;
}

// A skill button or a red packet: buttons of the overlay, so their taps do not come through
// the canvas. The same rules hold as for a tap in the kitchen.
function extraAct(hit, action) {
  if (G.mode !== 'play' || G.paused || G.ended || G.swallowTap) return;
  const step = G.tutorial && G.tutorial.current;
  if (G.tutorial && !G.tutorial.allows(hit)) {
    if (step) { audio.play('error'); ui.tutorial.nudge(); }
    return;
  }
  if (!action().ok) audio.play('reject');
}

// A hint the player needs once: shown the first time the situation comes up.
function tipOnce(key, text) {
  if (G.save.seen[key] || (G.tutorial && !G.tutorial.done)) return;
  G.save.seen[key] = true;
  store.save(G.save);
  ui.toast(text);
}

/* ----------------------------------------------------------------- input */

function act(hit) {
  const sim = G.sim;
  if (hit.kind === 'ingredient') return sim.tapIngredient(hit.id);
  if (hit.kind === 'slot') return sim.tapSlot(hit.id);
  if (hit.kind === 'customer') return sim.greet(hit.id === 'boss' ? bossSeat(sim) : hit.id);
  return sim.tapHold(hit.id);
}

// The big guest sits alone but his cards count as customers: any that still waits stands for him.
function bossSeat(sim) {
  return sim.state.customers.findIndex((customer) => customer?.boss && customer.state === 'waiting');
}

function bindInput() {
  canvas.addEventListener('pointerdown', (e) => {
    if (G.arranger) {
      try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger is gone already */ }
      G.arranger.down(e);
      return;
    }
    if (G.mode !== 'play' || G.paused || G.ended) return;
    if (G.swallowTap) return; // this tap closed a tutorial bubble: it must not also act in the kitchen
    const step = G.tutorial && G.tutorial.current;
    if (step && step.until === 'tap') return; // the tutorial overlay takes this tap
    const hit = stage.pick(e.clientX, e.clientY);
    if (!hit) return;
    // the tutorial decides what may be touched, also in the moments between two bubbles
    if (G.tutorial && !G.tutorial.allows(hit)) {
      if (step) { audio.play('error'); if (ui.tutorial.nudge) ui.tutorial.nudge(); }
      return;
    }
    const res = act(hit);
    for (const evt of G.sim.drainEvents()) handle(evt);          // shown at once, not one picture later
    if (res.ok) {
      const station = hit.kind === 'slot' && res.action === 'cook' ? G.sim.state.slots.find((s) => s.id === hit.id).station : null;
      audio.play(station ? soundOf(station).start || 'tap' : 'tap');
    } else {
      audio.play('reject');
      if (res.reason === 'no-taker') dumpTip(t('没有客人点这个。长按它可以倒掉重来'));
    }
    // Holding a finger on a station or a kept dish throws it away. Only a press that did
    // nothing else may do that: a slow tap that started the cooking must not dump the dish.
    if ((hit.kind === 'slot' || hit.kind === 'hold') && !res.ok && canDump(hit)) G.press = { hit, at: performance.now(), x: e.clientX, y: e.clientY, pointer: e.pointerId };
  });
  // only the finger that holds may end the hold: the other thumb is free to keep cooking
  const release = (e) => {
    if (G.arranger && e.type !== 'pointerleave') G.arranger.up(e, e.type === 'pointercancel');
    if (G.press && e.pointerId === G.press.pointer) G.press = null;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', release);
  canvas.addEventListener('pointermove', (e) => {
    if (G.arranger) G.arranger.move(e);
    if (G.press && e.pointerId === G.press.pointer && Math.hypot(e.clientX - G.press.x, e.clientY - G.press.y) > 24) G.press = null;
  });
  // no browser menu on a long press, in the kitchen or on a picture in the menus
  app.addEventListener('contextmenu', (e) => e.preventDefault());
  // sound may only start from a finger-up or a click (a touch that is still down does not count)
  for (const type of ['pointerup', 'click']) window.addEventListener(type, () => audio.unlock(), { capture: true });
}

// Is there anything under this press that a long press would throw away?
function canDump(hit) {
  if (G.tutorial && !G.tutorial.open) return false;
  const state = G.sim.state;
  if (hit.kind === 'hold') return !!state.holds[hit.id];
  const slot = state.slots.find((s) => s.id === hit.id);
  return !!slot && slot.state !== 'empty' && slot.state !== 'cleaning';
}

function checkLongPress(now) {
  const p = G.press;
  if (!p || now - p.at < LONG_PRESS_MS) return;
  G.press = null;
  if (G.tutorial && !G.tutorial.open) return;
  const res = p.hit.kind === 'slot' ? G.sim.dump(p.hit.id) : G.sim.dumpHold(p.hit.id);
  if (!res || !res.ok) return;
  audio.play('trash');
  if (!G.save.seen.dumped) { G.save.seen.dumped = true; store.save(G.save); }
}

// How to throw something away is easy to miss: say it whenever it would help, until the
// player has done it once (and not more often than every few seconds).
function dumpTip(text) {
  const now = performance.now();
  if (G.save.seen.dumped || (G.tutorial && !G.tutorial.done) || now - G.stuckTipAt < DUMP_TIP_GAP_MS) return;
  G.stuckTipAt = now;
  ui.toast(text);
}

// The id of a station that is in the way: it holds something no open order can use while
// an order of its kind cannot be started (game/sim.js blocked()). The player put in a wrong
// ingredient and has to throw it away. null when the kitchen is not blocked.
function stuckSlot() {
  if (G.ended || (G.tutorial && !G.tutorial.done)) return null;
  return G.sim.blocked();
}

/* ------------------------------------------------------------------ loop */

const SOUND_FOR = {
  customerArrive: 'arrive', cookDone: 'star', burn: 'burn', trash: 'trash',
  customerPaid: 'coin', customerLost: 'angry', feverStart: 'fever', feverEnd: 'feverEnd', toHold: 'serve',
  skill: 'perfect', skillEnd: 'feverEnd', packet: 'arrive', packetTaken: 'buy', greet: 'happy', regularServed: 'star', wave: 'fever', twice: 'perfect', rescue: 'perfect', calm: 'perfect',
  happening: 'arrive', bossCome: 'fever', bossRound: 'arrive', bossChange: 'arrive', bossGlad: 'win', bossLeft: 'angry',
};
// the station a sim event's slot id belongs to ('hold:1' and unknown ids have none)
const stationOfSlot = (slotId) => (G.sim.state.slots.find((s) => s.id === slotId) || {}).station;

// A phone that can gives a short knock with what the fingers do: most of it so light that it is only just felt.
const BUZZ = { add: 9, cookStart: 16, burn: [40, 50, 60], customerLost: 45, bossCome: [30, 60, 30], bossLeft: [60, 50, 90], feverStart: [18, 40, 18, 40, 30] };
function buzz(evt) {
  if (!G.save.settings.buzz || !navigator.vibrate) return;
  const knock = evt.type === 'itemServed' ? (evt.perfect ? [14, 40, 22] : 14) : BUZZ[evt.type];
  if (knock) navigator.vibrate(knock);
}

function handle(evt) {
  buzz(evt);
  stage.onEvent(evt);
  ui.hud.event(evt, anchor);
  if (G.tutorial) G.tutorial.onEvent(evt);
  if (evt.type === 'itemServed') audio.play(evt.perfect ? 'perfect' : soundOf(stationOfSlot(evt.from)).serve || 'serve');
  else if (evt.type === 'add') audio.play(soundOf(stationOfSlot(evt.slotId)).add || 'add');
  else if (SOUND_FOR[evt.type]) audio.play(SOUND_FOR[evt.type]);
  if (evt.type === 'helped' && !evt.mate && !G.helped) { G.helped = true; G.skillsUsed++; }     // a skill that works by itself was used as well
  if (evt.type === 'customerPaid') audio.play('happy');
  if (evt.type === 'regularServed') {
    plus.collection.befriend(G.save, evt.id);
    store.save(G.save);
  }
  if (evt.type === 'packetTaken') {     // what lasts beyond the level is kept at once, whatever happens to the run
    G.gifts.push(evt.gift);
    plus.collection.keepGift(G.save, evt.gift);
    store.save(G.save);
  }
  if (evt.type === 'happening') G.save.seen.happened = evt.id;          // the next one is another
  if (evt.type === 'skill') G.skillsUsed++;
  if (evt.type === 'toHold') tipOnce('holdTip', t('先放上保温架。有客人点这道菜时，点一下它就能上菜'));
  if (evt.type === 'feverStart') audio.setLoop('fever', 'main', true);
  if (evt.type === 'feverEnd') audio.setLoop('fever', 'main', false);
  if (evt.type === 'end' && !G.ended) { G.ended = true; finishLevel(); }
}

// The UI knows where its own widgets are; everything else comes from the 3D stage.
function anchor(key) {
  if (key.startsWith('hud:')) return (ui.anchor && ui.anchor(key)) || { x: 0, y: 0, s: 1, visible: false };
  return stage.anchor(key);
}

let last = 0, qualityStep = 0, frontStep = 0;
const FRONT_DPR = [1.5, 1.25, 1];
const QUALITY = [{ dpr: 1.5 }, { dpr: 1.25 }, { dpr: 1, shadows: false }];
const SPEED_WINDOW_MS = 2000;
// Below this the game feels slow. A phone that caps its screen at 30 frames a second
// stays above it and keeps the full picture.
const SLOW_FPS = 26;
const speed = { frames: 0, ms: 0, slowWindows: 0, settle: 2 };

// Phones that cannot keep up get a lighter picture instead of a slow game: two slow
// two-second windows in a row take one step down.
function watchSpeed(ms) {
  if (params.get('q') === 'high' || (!stage.atFront && qualityStep >= QUALITY.length)) return;
  speed.frames++;
  speed.ms += ms;
  if (speed.ms < SPEED_WINDOW_MS) return;
  const fps = (speed.frames * 1000) / speed.ms;
  speed.frames = 0; speed.ms = 0;
  if (speed.settle > 0) { speed.settle--; return; } // building a scene stutters once: not the phone's speed
  speed.slowWindows = fps < SLOW_FPS ? speed.slowWindows + 1 : 0;
  if (speed.slowWindows < 2) return;
  speed.slowWindows = 0;
  // the menus' picture says nothing about the kitchen's: it only makes itself lighter
  if (stage.atFront) { if (frontStep < FRONT_DPR.length) stage.setFrontDpr(FRONT_DPR[frontStep++]); return; }
  const step = QUALITY[qualityStep++];
  // never sharper than the screen itself
  stage.setQuality({ ...step, dpr: Math.min(step.dpr, window.devicePixelRatio || 1) });
}

// One frame. A fault in it is reported once and the next frame is still asked for: a
// single bad frame must not leave the player with a frozen picture.
let frameFaults = 0;
const DIMMED_EVERY = 4;
const dimmed = { skipped: 0, dt: 0 };

function tick(now) {
  try {
    frame(now);
  } catch (e) {
    if (frameFaults++ < 3) console.error('[frame] ' + ((e && e.stack) || e));
  }
  requestAnimationFrame(tick);
}

function frame(now) {
  const ms = now - last;
  const dt = Math.min(0.1, Math.max(0, ms / 1000));
  last = now;
  const playing = G.mode === 'play' && G.sim;
  let simDt = 0;
  if (playing && !G.paused) {
    const step = G.tutorial && G.tutorial.current;
    const frozen = step && (step.until === 'tap' || step.still === true);      // still: only one thing can be tapped
    G.sim.state.flags.noHelp = !!G.tutorial && !G.tutorial.done;              // 帮手 stays out of a lesson
    if (G.fetching && now > G.fetching.until) G.fetching = null;
    simDt = frozen || G.fetching ? 0 : dt;
    if (simDt) G.sim.update(simDt);
    if (G.tutorial) G.tutorial.update(dt);
    for (const evt of G.sim.drainEvents()) handle(evt);
    checkLongPress(now);
    // a finished lesson is not repeated, even when the player leaves before the level ends
    if (G.tutorial && G.tutorial.done && !G.save.seen[G.lesson.seenKey]) {
      G.save.seen[G.lesson.seenKey] = true;
      store.save(G.save);
    }
    const stuck = stuckSlot();
    if (stuck && stuck !== G.stuck) {
      const station = data.STATIONS[stationOfSlot(stuck)];
      dumpTip(t`料放错了？长按${(station && station.name) || t('灶台')}可以倒掉重来`);
    }
    G.stuck = stuck;
    // once the level is over the kitchen falls silent, whatever was still on the fire
    cookingLoops(!G.ended);
    const hint = G.hintOn && !G.ended ? G.sim.hint() : null;
    stage.setHint(hint?.kind === 'ingredient' && ui.hud.numbered ? null : hint);      // the numbers on the trays say it already
  }
  G.swallowTap = false;
  if (stage.atFront) {
    // the shop from the street moves little: a picture is drawn when it has changed and can be seen
    const seen = G.front && G.front.el.isConnected && !G.front.el.closest('[hidden]') && !ui.covered;
    if (stage.front.frame(dt) && seen) stage.render();
    if (!document.hidden) watchSpeed(ms);
    return;
  }
  // Behind a level's intro and the bill the scene is almost blacked out: draw it
  // only every few frames there, which spares the phone's battery while the player reads.
  // A paused scene stands still, so it gets the same treatment.
  const covered = !G.looking && !G.arranger && ((G.mode === 'menu' && app.dataset.screen !== 'title') || G.billShown || G.paused);
  const sceneDt = G.paused && !G.arranger ? 0 : dt;
  dimmed.dt += sceneDt;
  if (!covered || ++dimmed.skipped >= DIMMED_EVERY) {
    stage.frame(playing ? G.sim.state : null, covered ? dimmed.dt : sceneDt, { closed: G.ended });
    stage.render();
    dimmed.skipped = 0; dimmed.dt = 0;
  }
  if (playing) {
    const p = G.press;
    const press = p && !G.paused ? { key: (p.hit.kind === 'slot' ? 'slot:' : 'hold:') + p.hit.id, k: Math.min(1, (now - p.at) / LONG_PRESS_MS) } : null;
    ui.hud.frame(G.sim.state, anchor, { dump: G.paused ? null : G.stuck, press });
    const step = G.tutorial && !G.tutorial.done && G.tutorial.current;
    if (step && !G.paused) ui.tutorial.show(step, anchor, G.tutorial.long); else ui.tutorial.hide();
  }
  if (!document.hidden) watchSpeed(ms);
}

// three.js needs WebGL 2. Without it a refresh cannot help, and the player is told so.
function canDraw3d() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

const hot = window.claude && window.claude.hot;
const begin = (kept) => start(kept || {}).catch((e) => {
  console.error('[boot] ' + ((e && e.stack) || e));
  bootText.textContent = canDraw3d() ? t('加载失败，请刷新页面再试') : t('这个浏览器开不了 3D 画面，请换用新版 Chrome 打开');
  window.__ready = true;
  window.__failed = true;
});
if (hot && hot.ready) hot.ready(begin); else begin(hot && hot.data);
