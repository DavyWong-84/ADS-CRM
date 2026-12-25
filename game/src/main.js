// Glue: boots the game, owns the main loop and passes things between the layers
// (rules in game/, 3D in stage/, DOM in ui/, sound in audio/). See game/types.js.
import * as data from './game/data.js';
import { createSim } from './game/sim.js';
import { createStore, computeLoadout, applyResult, buyUpgrade, nextLevelId } from './game/save.js';
import { createTutorial } from './game/tutorial.js';
import { createStage } from './stage/stage.js';
import { createIcons } from './stage/icons.js';
import { createUI, UI_INSETS } from './ui/ui.js';
import { createAudio } from './audio/audio.js';
import { fontsReady } from './art/kit.js';

const $ = (id) => document.getElementById(id);
const app = $('app'), canvas = $('scene'), uiRoot = $('ui'), boot = $('boot');
const params = new URLSearchParams(location.search);

// On wide screens the game stays a phone-shaped column in the middle.
const MAX_ASPECT = 0.72;
const LONG_PRESS_MS = 520;
const HINT_LEVELS = 3; // the next ingredient is highlighted on the counter in the first levels

/* ------------------------------------------------------------------ boot */

const LEVELS = new Map();
for (const [stageId, stageDef] of Object.entries(data.STAGES)) {
  stageDef.levels.forEach((level, index) => LEVELS.set(level.id, { stageId, stageDef, level, index }));
}
const FIRST_STAGE = data.STAGE_ORDER.find((id) => data.STAGES[id]);

const bootBar = boot.querySelector('.boot__fill');
const bootText = boot.querySelector('.boot__text');
const progress = (k, text) => { bootBar.style.transform = `scaleX(${k})`; if (text) bootText.textContent = text; };

const G = {
  mode: 'boot', // boot | menu | play
  paused: false,
  sim: null, tutorial: null, entry: null, ended: false,
  save: null, hintOn: false, press: null, resultTimer: 0,
};

let stage, ui, audio, icons, store;

// kept: what the previous version of this page handed over when it was replaced while open
async function start(kept) {
  progress(0.08, '生火中…');
  await fontsReady(Object.values(data.RECIPES).map((r) => r.name).join('') + Object.values(data.STAGES).map((st) => st.name + (st.sign || '')).join(''));
  store = createStore();
  G.save = (kept && kept.save) || store.load();

  audio = createAudio();
  audio.setEnabled({ sfx: G.save.settings.sfx, music: G.save.settings.music });
  audio.music(true); // starts at the first tap, if the music setting allows

  stage = createStage({ canvas, styleName: 'night' });
  layout();
  progress(0.3, '搭档口…');
  await nextFrame();
  showStall();
  progress(0.55, '备料中…');
  await nextFrame();

  icons = createIcons();
  await icons.warm({ data, stageDef: data.STAGES[FIRST_STAGE], onProgress: (k) => progress(0.55 + k * 0.35) });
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
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

/* ---------------------------------------------------------------- layout */

function safeInsets() {
  const cs = getComputedStyle($('safe'));
  return { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
}

function layout() {
  const W = window.innerWidth, H = window.innerHeight;
  const w = Math.min(W, Math.round(H * MAX_ASPECT));
  app.style.width = w + 'px';
  if (!stage) return;
  const inset = safeInsets();
  // room the overlay needs: the top bar and one order slip above the customers while
  // cooking, the name board and the start button around the stall on the title screen
  stage.resize(w, H, {
    top: inset.top, bottom: inset.bottom, hud: UI_INSETS.hud, slip: UI_INSETS.slip,
    titleTop: UI_INSETS.titleTop + (w > 430 ? 20 : 0), titleBottom: UI_INSETS.titleBottom,
  });
}

/* --------------------------------------------------------------- screens */

// The stall as a backdrop for the title screen and menus.
function showStall() {
  const stageId = (G.entry && G.entry.stageId) || FIRST_STAGE;
  const stageDef = data.STAGES[stageId];
  stage.load({ stageId, stageDef, level: null, loadout: computeLoadout(G.save, stageId, data), data });
  stage.setAmbient(true);
  stage.setView('title', { immediate: G.mode === 'boot' });
}

function stopLevel() {
  clearTimeout(G.resultTimer);
  if (G.sim) for (const s of G.sim.state.slots) audio.setLoop('sizzle', s.id, false);
  audio.setLoop('fever', 'main', false);
  G.sim = null; G.tutorial = null; G.ended = false; G.paused = false; G.press = null;
  if (ui) ui.tutorial.hide();
}

function startLevel(levelId) {
  const entry = LEVELS.get(levelId);
  if (!entry) return;
  stopLevel();
  G.entry = entry;
  const { stageId, stageDef, level, index } = entry;
  const loadout = computeLoadout(G.save, stageId, data);
  const seed = Number(params.get('seed')) || (Date.now() % 2147483647) || 1;
  G.sim = createSim({ level, stage: stageDef, data, loadout, seed });
  const script = level.tutorial && data.TUTORIALS[level.tutorial];
  const seenKey = 'tut:' + level.tutorial;
  G.tutorial = script && !G.save.seen[seenKey] ? createTutorial(script, G.sim) : null;
  G.hintOn = G.save.settings.hints && index < HINT_LEVELS;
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
  for (const s of G.sim.state.slots) audio.setLoop('sizzle', s.id, false);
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
    if (G.mode === 'play' && G.ended) ui.show('result', { level, result, reward });
  }, 1500);
}

const callbacks = {
  play: (levelId) => startLevel(levelId),
  retry: () => G.entry && startLevel(G.entry.level.id),
  next: () => {
    const id = G.entry && nextLevelId(G.entry.level.id, data);
    if (id) ui.show('intro', { level: LEVELS.get(id).level }); else toMenu('map');
  },
  toMap: () => toMenu('map'),
  toTitle: () => toMenu('title'),
  openShop: () => ui.show('shop', { stageId: (G.entry && G.entry.stageId) || FIRST_STAGE }),
  openRecipes: () => ui.show('recipes', { stageId: (G.entry && G.entry.stageId) || FIRST_STAGE }),
  buy: (stageId, upgradeId) => {
    const res = buyUpgrade(G.save, stageId, upgradeId, data);
    audio.play(res.ok ? 'buy' : 'error');
    if (!res.ok) return;
    store.save(G.save);
    ui.setSave(G.save);
    if (G.mode === 'menu') showStall(); // the new wok / shelf appears on the stall right away
  },
  pause,
  resume: () => { G.paused = false; ui.show('hud'); },
  setting: (key, value) => {
    G.save.settings[key] = value;
    store.save(G.save);
    audio.setEnabled({ sfx: G.save.settings.sfx, music: G.save.settings.music });
    if (key === 'hints' && G.entry) G.hintOn = value && G.entry.index < HINT_LEVELS;
  },
  tutorialTap: () => {
    const step = G.tutorial && G.tutorial.current;
    if (step && step.until === 'tap') G.tutorial.onTap();
  },
};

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
    const step = G.tutorial && G.tutorial.current;
    if (step && step.until === 'tap') return; // the tutorial overlay takes this tap
    const hit = stage.pick(e.clientX, e.clientY);
    if (!hit) return;
    if (G.tutorial && !G.tutorial.done && step && !G.tutorial.allows(hit)) { audio.play('error'); return; }
    const res = act(hit);
    if (res.ok) audio.play(hit.kind === 'ingredient' ? 'tap' : res.action === 'cook' ? 'toss' : 'tap');
    else {
      audio.play('reject');
      if (res.reason === 'no-taker' && !G.save.seen.dumpTip) {
        G.save.seen.dumpTip = true;
        store.save(G.save);
        ui.toast('没有客人点这个。长按镬可以倒掉重来');
      }
    }
    // holding a finger on a wok or a warming plate throws its contents away
    if (hit.kind !== 'ingredient') G.press = { hit, at: performance.now(), x: e.clientX, y: e.clientY };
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

function checkLongPress(now) {
  const p = G.press;
  if (!p || now - p.at < LONG_PRESS_MS) return;
  G.press = null;
  if (G.tutorial && !G.tutorial.done) return;
  const res = p.hit.kind === 'slot' ? G.sim.dump(p.hit.id) : G.sim.dumpHold(p.hit.id);
  if (res && res.ok) audio.play('trash');
}

/* ------------------------------------------------------------------ loop */

const SOUND_FOR = {
  customerArrive: 'arrive', add: 'add', cookDone: 'star', burn: 'burn', trash: 'trash',
  customerPaid: 'coin', customerLost: 'angry', feverStart: 'fever', feverEnd: 'feverEnd', toHold: 'serve',
};

function handle(evt) {
  stage.onEvent(evt);
  ui.hud.event(evt, anchor);
  if (G.tutorial) G.tutorial.onEvent(evt);
  if (evt.type === 'itemServed') audio.play(evt.perfect ? 'perfect' : 'serve');
  else if (SOUND_FOR[evt.type]) audio.play(SOUND_FOR[evt.type]);
  if (evt.type === 'customerPaid') audio.play('happy');
  if (evt.type === 'feverStart') audio.setLoop('fever', 'main', true);
  if (evt.type === 'feverEnd') audio.setLoop('fever', 'main', false);
  if (evt.type === 'end' && !G.ended) { G.ended = true; finishLevel(); }
}

// The UI knows where its own widgets are; everything else comes from the 3D stage.
function anchor(key) {
  if (key.startsWith('hud:')) return (ui.anchor && ui.anchor(key)) || { x: 0, y: 0, s: 1, visible: false };
  return stage.anchor(key);
}

let last = 0, slow = 0, frames = 0, qualityStep = 0;
const QUALITY = [{ dpr: 1.5 }, { dpr: 1.25 }, { dpr: 1, shadows: false }];

// Phones that cannot keep up get a lighter picture instead of a slow game.
function watchSpeed(ms) {
  if (params.get('q') === 'high' || qualityStep >= QUALITY.length) return;
  frames++;
  if (ms > 30) slow++;
  if (frames < 120) return;
  if (slow > 70) {
    const step = QUALITY[qualityStep++];
    // never sharper than the screen itself
    stage.setQuality({ ...step, dpr: Math.min(step.dpr, window.devicePixelRatio || 1) });
  }
  frames = 0; slow = 0;
}

function tick(now) {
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
    const state = G.sim.state;
    for (const s of state.slots) audio.setLoop('sizzle', s.id, s.state === 'cooking');
    stage.setHint(G.hintOn && !G.ended ? G.sim.hint() : null);
  }
  stage.frame(playing ? G.sim.state : null, G.paused ? 0 : dt);
  stage.render();
  if (playing) {
    ui.hud.frame(G.sim.state, anchor);
    const step = G.tutorial && !G.tutorial.done && G.tutorial.current;
    if (step && !G.paused) ui.tutorial.show(step, anchor); else ui.tutorial.hide();
  }
  if (!document.hidden) watchSpeed(ms);
  requestAnimationFrame(tick);
}

const hot = window.claude && window.claude.hot;
const begin = (kept) => start(kept || {}).catch((e) => {
  console.error('[boot] ' + ((e && e.stack) || e));
  bootText.textContent = '加载失败，请刷新页面再试';
  window.__ready = true;
  window.__failed = true;
});
if (hot && hot.ready) hot.ready(begin); else begin(hot && hot.data);
