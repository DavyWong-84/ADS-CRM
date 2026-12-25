// Glue: boots the game, owns the main loop and passes things between the layers
// (rules in game/, 3D in stage/, DOM in ui/, sound in audio/). See game/types.js.
import * as data from './game/data.js';
import { createSim } from './game/sim.js';
import { createStore, computeLoadout, applyResult, buyUpgrade, upgradeState, nextLevelId, isUnlocked } from './game/save.js';
import { createTutorial } from './game/tutorial.js';
import { createStage } from './stage/stage.js';
import { createIcons } from './stage/icons.js';
import { createUI, uiInsets } from './ui/ui.js';
import { createAudio } from './audio/audio.js';
import { fontsReady } from './art/kit.js';

const $ = (id) => document.getElementById(id);
const app = $('app'), canvas = $('scene'), uiRoot = $('ui'), boot = $('boot');
const params = new URLSearchParams(location.search);

// On wide screens the game stays a phone-shaped column in the middle.
const MAX_ASPECT = 0.72;
const LONG_PRESS_MS = 520;
const HINT_LEVELS = 3; // the next ingredient is highlighted on the counter in a venue's first levels...
// ...and in every level that brings something new to cook (a dish, a request, a station)
const hintsFor = (level, index) => index < HINT_LEVELS || !!level.tutorial || !!(level.intro && (level.intro.dish || level.intro.mod));
const DUMP_TIP_GAP_MS = 9000;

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
const BUILT_STAGES = data.STAGE_ORDER.filter((id) => data.STAGES[id]);
const FIRST_STAGE = BUILT_STAGES[0];

const bootBar = boot.querySelector('.boot__fill');
const bootText = boot.querySelector('.boot__text');
const progress = (k, text) => { bootBar.style.transform = `scaleX(${k})`; if (text) bootText.textContent = text; };

const G = {
  mode: 'boot', // boot | menu | play
  paused: false,
  sim: null, tutorial: null, entry: null, ended: false,
  save: null, hintOn: false, press: null, resultTimer: 0, swallowTap: false,
  venue: null, // the stage whose shop stands behind the menus
  tallSlips: false, // the level in play has customers who order two dishes (taller order slips)
  stuck: null, stuckTipAt: 0, // a station holding something nobody can use, see stuckSlot()
  billShown: false, // the result bill covers the scene
};

let stage, ui, audio, icons, store;

// kept: what the previous version of this page handed over when it was replaced while open
async function start(kept) {
  progress(0.08, '生火中…');
  await fontsReady(Object.values(data.RECIPES).map((r) => r.name).join('') + Object.values(data.STAGES).map((st) => st.name + (st.sign || '')).join(''));
  store = createStore();
  // Progress handed over by the previous version of the page goes through the same
  // checks as a stored one: its shape may be older than this code.
  if (kept && kept.save && typeof kept.save === 'object') store.save(kept.save);
  G.save = store.load();

  audio = createAudio();
  audio.setEnabled({ sfx: G.save.settings.sfx, music: G.save.settings.music });
  audio.music(true); // starts at the first tap, if the music setting allows

  G.venue = homeVenue();
  stage = createStage({ canvas, styleName: data.STAGES[G.venue].style || 'night' });
  stage.onContextLost = pause;
  layout();
  progress(0.3, '搭档口…');
  await nextFrame();
  showStall();
  progress(0.55, '备料中…');
  await nextFrame();

  icons = createIcons({ data });
  await icons.warm({ data, stageDef: data.STAGES[G.venue], onProgress: (k) => progress(0.55 + k * 0.35) });
  icons.release();

  ui = createUI({ root: uiRoot, data, icons, audio, on: callbacks });
  ui.setSave(G.save);
  await ui.ready;
  progress(1, '开档！');

  G.mode = 'menu';
  app.dataset.screen = 'title';
  ui.show('title');
  boot.classList.add('boot--gone');
  setTimeout(() => boot.remove(), 600);

  if (hot && hot.snapshot) hot.snapshot(() => ({ save: G.save }));
  window.addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  bindInput();
  last = performance.now();
  requestAnimationFrame(tick);
  if (params.has('debug')) window.__tk = { G, stage, ui, data, anchor, startLevel }; // for automated play-tests
  window.__ready = true;
  warmOtherVenues();
}

// The furthest venue the player has opened: its shop is the one shown behind the menus.
function homeVenue() {
  let home = FIRST_STAGE;
  for (const id of BUILT_STAGES) {
    const levels = data.STAGES[id].levels;
    const played = levels.some((level) => (G.save.stars[level.id] ?? 0) > 0);
    // "unlock everything" is for looking around: it does not move the player's home
    const reached = isUnlocked({ ...G.save, settings: { ...G.save.settings, unlockAll: false } }, levels[0].id, data);
    if (played || reached) home = id;
  }
  return home;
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
  const W = window.innerWidth, H = window.innerHeight;
  if (sideways.matches) pause();
  const w = Math.min(W, Math.round(H * MAX_ASPECT));
  app.style.width = w + 'px';
  if (!stage) return;
  const inset = safeInsets(), room = uiInsets(w, H);
  // room the overlay needs: the top bar and one order slip above the customers while
  // cooking, the name board and the start button around the stall on the title screen
  stage.resize(w, H, {
    top: inset.top, bottom: inset.bottom, hud: room.hud, slip: G.tallSlips ? room.slipTall : room.slip,
    titleTop: room.titleTop + (w > 430 ? 20 : 0), titleBottom: room.titleBottom,
  });
}

/* --------------------------------------------------------------- screens */

// The player's shop as a backdrop for the title screen and menus.
function showStall() {
  speed.settle = 1;
  const stageId = G.venue, stageDef = data.STAGES[stageId];
  audio.music(true, stageId); // each venue has its own tune
  stage.load({ stageId, stageDef, level: null, loadout: computeLoadout(G.save, stageId, data), data });
  stage.setAmbient(true);
  stage.setView('title', { immediate: G.mode === 'boot' });
}

function stopLevel() {
  clearTimeout(G.resultTimer);
  cookingLoops(false);
  audio.setLoop('fever', 'main', false);
  G.sim = null; G.tutorial = null; G.ended = false; G.paused = false; G.press = null; G.stuck = null; G.billShown = false;
  if (ui) ui.tutorial.hide();
}

function startLevel(levelId) {
  const entry = LEVELS.get(levelId);
  if (!entry) return;
  stopLevel();
  G.entry = entry;
  G.venue = entry.stageId;
  const { stageId, stageDef, level, index } = entry;
  const loadout = computeLoadout(G.save, stageId, data);
  const seed = Number(params.get('seed')) || (Date.now() % 2147483647) || 1;
  G.sim = createSim({ level, stage: stageDef, data, loadout, seed });
  const script = level.tutorial && data.TUTORIALS[level.tutorial];
  const seenKey = 'tut:' + level.tutorial;
  G.tutorial = script && !G.save.seen[seenKey] ? createTutorial(script, G.sim) : null;
  G.hintOn = G.save.settings.hints && hintsFor(level, index);
  speed.settle = 1;
  const tall = level.twoItems > 0;
  if (tall !== G.tallSlips) { G.tallSlips = tall; layout(); }
  audio.music(true, stageId);
  stage.load({ stageId, stageDef, level, loadout, data });
  stage.setView('play');
  G.mode = 'play';
  app.dataset.screen = 'hud';
  ui.show('hud', { level, stage: stageDef });
}

function toMenu(screen, screenParams) {
  const wasPlaying = G.mode === 'play';
  stopLevel();
  G.mode = 'menu';
  if (wasPlaying || !stage.loaded) showStall(); else stage.setView('title');
  app.dataset.screen = screen;
  ui.show(screen, screenParams);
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
  const reward = applyResult(G.save, level.id, result);
  if (G.tutorial && G.tutorial.done) G.save.seen['tut:' + level.tutorial] = true;
  store.save(G.save);
  ui.setSave(G.save);
  audio.setLoop('fever', 'main', false);
  audio.play(result.stars > 0 ? 'win' : 'lose');
  G.resultTimer = setTimeout(() => {
    if (G.mode !== 'play' || !G.ended) return;
    ui.show('result', { level, result, reward });
    G.billShown = true;
    // the first time the coins are enough for something, say where they can be spent
    const stageId = G.entry.stageId;
    const canBuy = (data.UPGRADES[stageId] || []).some((u) => upgradeState(G.save, stageId, u.id, data).affordable);
    if (canBuy) tipOnce('shopTip', '金币够了！点「升级」给档口添点装备');
  }, 1500);
}

const callbacks = {
  play: (levelId) => startLevel(levelId),
  retry: () => G.entry && startLevel(G.entry.level.id),
  next: () => {
    const id = G.entry && nextLevelId(G.entry.level.id, data);
    // the next level may be the first of a venue that is still closed: the map explains what it needs
    if (id && isUnlocked(G.save, id, data)) ui.show('intro', { level: LEVELS.get(id).level });
    else toMenu('map', id ? { stageId: LEVELS.get(id).stageId } : undefined);
  },
  toMap: (stageId) => toMenu('map', stageId && data.STAGES[stageId] ? { stageId } : undefined),
  toTitle: () => toMenu('title'),
  openShop: (stageId) => ui.show('shop', { stageId: stageId || G.venue }),
  openRecipes: (stageId) => ui.show('recipes', { stageId: stageId || G.venue }),
  buy: (stageId, upgradeId) => {
    const res = buyUpgrade(G.save, stageId, upgradeId, data);
    audio.play(res.ok ? 'buy' : 'error');
    if (!res.ok) return;
    store.save(G.save);
    ui.setSave(G.save);
    // the new burner / shelf appears right away, in the shop it was bought for
    if (G.mode === 'menu' && data.STAGES[stageId]) { G.venue = stageId; showStall(); }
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
  // the guided first steps run again the next time their levels are played
  replayTutorial: () => {
    for (const key of Object.keys(G.save.seen)) if (key.startsWith('tut:')) delete G.save.seen[key];
    store.save(G.save);
  },
  tutorialTap: () => {
    const step = G.tutorial && G.tutorial.current;
    if (!step || step.until !== 'tap') return;
    G.tutorial.onTap();
    G.swallowTap = true; // until the next frame, see the canvas pointerdown handler
  },
};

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
  return sim.tapHold(hit.id);
}

function bindInput() {
  canvas.addEventListener('pointerdown', (e) => {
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
    if (res.ok) {
      const station = hit.kind === 'slot' && res.action === 'cook' ? G.sim.state.slots.find((s) => s.id === hit.id).station : null;
      audio.play(station ? soundOf(station).start || 'tap' : 'tap');
    } else {
      audio.play('reject');
      if (res.reason === 'no-taker') dumpTip('没有客人点这个。长按它可以倒掉重来');
    }
    // Holding a finger on a station or a kept dish throws it away. Only a press that did
    // nothing else may do that: a slow tap that started the cooking must not dump the dish.
    if (hit.kind !== 'ingredient' && !res.ok && canDump(hit)) G.press = { hit, at: performance.now(), x: e.clientX, y: e.clientY };
  });
  const release = () => { G.press = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', release);
  canvas.addEventListener('pointermove', (e) => {
    if (G.press && Math.hypot(e.clientX - G.press.x, e.clientY - G.press.y) > 24) G.press = null;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // sound may only start from a finger-up or a click (a touch that is still down does not count)
  for (const type of ['pointerup', 'click']) window.addEventListener(type, () => audio.unlock(), { capture: true });
}

// Is there anything under this press that a long press would throw away?
function canDump(hit) {
  if (G.tutorial && !G.tutorial.done) return false;
  const state = G.sim.state;
  if (hit.kind === 'hold') return !!state.holds[hit.id];
  const slot = state.slots.find((s) => s.id === hit.id);
  return !!slot && slot.state !== 'empty' && slot.state !== 'cleaning';
}

function checkLongPress(now) {
  const p = G.press;
  if (!p || now - p.at < LONG_PRESS_MS) return;
  G.press = null;
  if (G.tutorial && !G.tutorial.done) return;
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

// The id of a station that holds something no waiting customer can use while an order is
// still open and nothing else can be done for it: the player put in a wrong ingredient
// and has to throw it away. null when the kitchen is not blocked.
function stuckSlot() {
  const sim = G.sim, state = sim.state;
  if (G.ended || (G.tutorial && !G.tutorial.done) || sim.hint()) return null;
  // dishes on the way: committed, cooking or finished in a station, or kept on the shelf
  const onTheWay = [];
  for (const s of state.slots) if (s.dish) onTheWay.push(s.dish.key);
  for (const h of state.holds) if (h) onTheWay.push((h.dish || h).key);
  for (const c of state.customers) {
    if (!c || c.state === 'leaving') continue;
    for (const item of c.items) {
      if (item.served) continue;
      const at = onTheWay.indexOf(item.key);
      if (at >= 0) { onTheWay.splice(at, 1); continue; }
      // nothing is being made for this order: a half-filled station of its kind is in the way
      const station = data.RECIPES[item.recipe].station;
      const blocked = state.slots.find((s) => s.station === station && s.state === 'building' && !s.dish && s.contents.length);
      if (blocked) return blocked.id;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ loop */

const SOUND_FOR = {
  customerArrive: 'arrive', cookDone: 'star', burn: 'burn', trash: 'trash',
  customerPaid: 'coin', customerLost: 'angry', feverStart: 'fever', feverEnd: 'feverEnd', toHold: 'serve',
};
// the station a sim event's slot id belongs to ('hold:1' and unknown ids have none)
const stationOfSlot = (slotId) => (G.sim.state.slots.find((s) => s.id === slotId) || {}).station;

function handle(evt) {
  stage.onEvent(evt);
  ui.hud.event(evt, anchor);
  if (G.tutorial) G.tutorial.onEvent(evt);
  if (evt.type === 'itemServed') audio.play(evt.perfect ? 'perfect' : soundOf(stationOfSlot(evt.from)).serve || 'serve');
  else if (evt.type === 'add') audio.play(soundOf(stationOfSlot(evt.slotId)).add || 'add');
  else if (SOUND_FOR[evt.type]) audio.play(SOUND_FOR[evt.type]);
  if (evt.type === 'customerPaid') audio.play('happy');
  if (evt.type === 'toHold') tipOnce('holdTip', '先放上保温架。有客人点这道菜时，点一下它就能上菜');
  if (evt.type === 'feverStart') audio.setLoop('fever', 'main', true);
  if (evt.type === 'feverEnd') audio.setLoop('fever', 'main', false);
  if (evt.type === 'end' && !G.ended) { G.ended = true; finishLevel(); }
}

// The UI knows where its own widgets are; everything else comes from the 3D stage.
function anchor(key) {
  if (key.startsWith('hud:')) return (ui.anchor && ui.anchor(key)) || { x: 0, y: 0, s: 1, visible: false };
  return stage.anchor(key);
}

let last = 0, qualityStep = 0;
const QUALITY = [{ dpr: 1.5 }, { dpr: 1.25 }, { dpr: 1, shadows: false }];
const SPEED_WINDOW_MS = 2000;
// Below this the game feels slow. A phone that caps its screen at 30 frames a second
// stays above it and keeps the full picture.
const SLOW_FPS = 26;
const speed = { frames: 0, ms: 0, slowWindows: 0, settle: 2 };

// Phones that cannot keep up get a lighter picture instead of a slow game: two slow
// two-second windows in a row take one step down.
function watchSpeed(ms) {
  if (params.get('q') === 'high' || qualityStep >= QUALITY.length) return;
  speed.frames++;
  speed.ms += ms;
  if (speed.ms < SPEED_WINDOW_MS) return;
  const fps = (speed.frames * 1000) / speed.ms;
  speed.frames = 0; speed.ms = 0;
  if (speed.settle > 0) { speed.settle--; return; } // building a scene stutters once: not the phone's speed
  speed.slowWindows = fps < SLOW_FPS ? speed.slowWindows + 1 : 0;
  if (speed.slowWindows < 2) return;
  speed.slowWindows = 0;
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
    const frozen = step && step.until === 'tap';
    simDt = frozen ? 0 : dt;
    if (simDt) G.sim.update(simDt);
    if (G.tutorial) G.tutorial.update(dt);
    for (const evt of G.sim.drainEvents()) handle(evt);
    checkLongPress(now);
    // a finished lesson is not repeated, even when the player leaves before the level ends
    if (G.tutorial && G.tutorial.done && !G.save.seen['tut:' + G.entry.level.tutorial]) {
      G.save.seen['tut:' + G.entry.level.tutorial] = true;
      store.save(G.save);
    }
    const stuck = stuckSlot();
    if (stuck && stuck !== G.stuck) dumpTip('料放错了？长按灶台可以倒掉重来');
    G.stuck = stuck;
    // once the level is over the kitchen falls silent, whatever was still on the fire
    cookingLoops(!G.ended);
    stage.setHint(G.hintOn && !G.ended ? G.sim.hint() : null);
  }
  G.swallowTap = false;
  // Behind the map, a level's intro and the bill the scene is almost blacked out: draw it
  // only every few frames there, which spares the phone's battery while the player reads.
  const covered = (G.mode === 'menu' && app.dataset.screen !== 'title') || G.billShown;
  const sceneDt = G.paused ? 0 : dt;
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
    if (step && !G.paused) ui.tutorial.show(step, anchor); else ui.tutorial.hide();
  }
  if (!document.hidden) watchSpeed(ms);
}

const hot = window.claude && window.claude.hot;
const begin = (kept) => start(kept || {}).catch((e) => {
  console.error('[boot] ' + ((e && e.stack) || e));
  bootText.textContent = '加载失败，请刷新页面再试';
  window.__ready = true;
  window.__failed = true;
});
if (hot && hot.ready) hot.ready(begin); else begin(hot && hot.data);
