// The in-level HUD: top bar (镬气 meter, money, customers, pause), order chits, cooking
// rings with their pills, 保温架 tags, the long-press ring and floating feedback.
// Everything is rebuilt from sim.state each frame, but DOM writes only happen when a value
// actually changed, and anything that follows a 3D anchor moves with a transform (no
// layout work per frame).
import { h, glyph, rm, clamp, shake, prefersLessMotion } from './dom.js';
import { variantIngredients, modLabels, ingredientName, nameTag, recipesTaking, kitchenPlan, extrasWanted, missingForSlot } from './dishes.js';
import { setSign, slipPaper, ringNode, ringOffset, GAUGE, gaugeTurn, holdTag, pressRing, flameMeter, burnText } from './hudparts.js';
import { LOOK_SHOWN } from '../upcoming.js';
import { shiftWord } from './venues.js';
import { BOSS, BOSSES } from '../game/boss.js';
import { createHappenClock, happenBanner, HAPPEN_MS } from './happening.js';
import { createMate } from './mate.js';
import { clay } from './lifeparts.js';
import { t } from '../lang/lang.js';

const GOAL_BAR_SHARE = 0.9;                   // where the 3-star tick sits on the goal bar
const FLOAT_LIFE_MS = 1500;                   // matches the tk-float-rise animation
const FLOAT_STACK = 30;                       // px (at scale 1) between two texts at the same spot
const FLOAT_STAGGER = 26;                     // every other counter position floats its texts this much higher
// The lowest row (counted up from the anchor) a text may start on. What a customer pays
// starts on the same rows whether a "刚刚好！" came before it or not, so that the amounts of
// two neighbours never end up on one line.
const FLOAT_ROW = { 'tk-float--money': 1, 'tk-float--tip': 2 };
const FLOAT_GAP = 6;                          // px kept free between the texts of two neighbours at the counter
const FLOAT_MIN_PX = 12;                      // a text shrunk to fit between its neighbours keeps this font size
const FEVER_BANNER_MS = 1700;                 // matches the tk-banner animation
const SLIP_BOOST = 1.1;                       // order chits are drawn a little larger than the scene's scale: they are the text players read most
const SLIP_GAP = 3;                           // px kept between neighbouring chits
const SLIP_EDGE = 4;                          // and between a chit and the screen edge
const SLIP_MIN_FIT = 0.8;                     // chits shrink at most this far when a full row cannot fit
const SLIP_TAIL_INSET = 14;                   // the corner pointing at the customer stays this far inside the paper
const BOSS_BANNER_MS = 1800, ROUND_BANNER_MS = 1100;
const SLIP_CLEAR = 10;                        // px between the top bar and the top of a chit
// The pill over a slot that is being filled: fixed parts and per-icon width, in px at scale 1.

// The top bar is laid out for a 390 x 760 px phone and grows with larger screens, so on a
// tablet it keeps its size next to the scene. Also used for the camera insets (ui.js).
const BAR_BASE_W = 390, BAR_BASE_H = 760, BAR_MAX_SCALE = 1.6;
export function hudScale(width, height) {
  return clamp(Math.min(width / BAR_BASE_W, height / BAR_BASE_H), 1, BAR_MAX_SCALE);
}

function bump(el) {
  if (prefersLessMotion() || !el.animate) return;
  el.animate([{ scale: '1' }, { scale: '1.18' }, { scale: '1' }], { duration: 260, easing: 'ease-out' });
}

// Moves an anchored element; skips the write when nothing changed since last frame.
function place(rec, x, y, s) {
  x = Math.round(x * 2) / 2;
  y = Math.round(y * 2) / 2;
  if (rec.x === x && rec.y === y && rec.s === s) return;
  rec.x = x; rec.y = y; rec.s = s;
  rec.el.style.transform = `translate3d(${x}px,${y}px,0) scale(${s})`;
}

function setShown(rec, shown) {
  if (rec.shown === shown) return;
  rec.shown = shown;
  rec.el.hidden = !shown;
}

const scaleOf = (a) => clamp(a.s ?? 1, 0.8, 1.7);

// Slot ids are the station type plus an index ('wok0', 'pot1').
const stationTypeOf = (slotId) => slotId.replace(/\d+$/, '');

// How many customers are given a dish before this one (the sim's rule: least patience first).
function placeInQueue(customers, customer) {
  let ahead = 0;
  for (const other of customers) {
    if (!other || other.state === 'leaving') continue;
    if (other.patience < customer.patience || (other.patience === customer.patience && other.uid < customer.uid)) ahead++;
  }
  return ahead;
}

/**
 * Moves the chits of one frame apart so that none overlaps its neighbour or leaves the
 * screen. `row` holds { x: wanted centre, half: half width }; x is rewritten in place.
 * @returns {number} the factor (<= 1) the chits must shrink by when they cannot all fit side by side
 */
function spreadRow(row, width) {
  if (!row.length) return 1;
  row.sort((p, q) => p.x - q.x);
  const last = row.length - 1;
  const room = width - 2 * SLIP_EDGE - last * SLIP_GAP;
  const fit = clamp(room / row.reduce((sum, r) => sum + 2 * r.half, 0), SLIP_MIN_FIT, 1);
  for (const r of row) r.half *= fit;
  const apart = (i) => row[i - 1].half + SLIP_GAP + row[i].half;
  // neighbours that overlap each give way by half the overlap...
  for (let pass = 0; pass < last; pass++) {
    for (let i = 1; i <= last; i++) {
      const over = row[i - 1].x + apart(i) - row[i].x;
      if (over > 0) { row[i - 1].x -= over / 2; row[i].x += over / 2; }
    }
  }
  // ...then the row is pulled back inside the screen from both ends
  row[0].x = Math.max(row[0].x, SLIP_EDGE + row[0].half);
  for (let i = 1; i <= last; i++) row[i].x = Math.max(row[i].x, row[i - 1].x + apart(i));
  row[last].x = Math.min(row[last].x, width - SLIP_EDGE - row[last].half);
  for (let i = last; i >= 1; i--) row[i - 1].x = Math.min(row[i - 1].x, row[i].x - apart(i));
  return fit;
}

const COINS_FLY_MS = 560, COINS_LEAD_MS = 45, ROLL = 9;      // coins on their way to the board; how fast its number runs after them (1/s)

const nothingShown = () => ({ money: -1, served: '', starsLit: -1, feverSecs: -1, combo: 0, goalScale: -1, heat: -1 });

/**
 * @param {{ data: object, icons: object, on: object, hintsOn: () => boolean, extras?: object|null }} ctx
 *   extras  the skill row, red packets and tempers (skillbar.js), or null
 */
export function createHud({ data, icons, on, hintsOn, extras = null }) {
  /* ---------------------------------------------------------------- top bar */
  // 镬气 lives in the bar's left corner: the one place that never covers a customer, an
  // order chit, a station or the plates waiting on the pass. Its text block shows the
  // meter's name (or the 镬气全开 countdown) and, under it, the run of perfect serves.
  const flame = flameMeter('hud');
  const heatLabel = h('span', { class: 'tk-heat__label' }, t('镬气'));
  const comboBox = h('span', { class: 'tk-heat__combo', hidden: true });
  const heatFill = h('i');
  const heatBox = h('div', { class: 'tk-heat', role: 'img', 'aria-label': t('镬气') },
    flame.svg, h('div', { class: 'tk-heat__text' }, heatLabel, comboBox, h('span', { class: 'tk-heat__bar' }, heatFill)));

  const moneyValue = h('span', { class: 'tk-money__val' }, LOOK_SHOWN ? '0' : '0.00');
  const goalFill = h('i', { class: 'tk-goal__fill' });
  const goalTicks = [0, 1, 2].map(() => h('i', { class: 'tk-goal__tick' }, glyph('star')));
  const moneyBox = h('div', { class: 'tk-money' },
    h('div', { class: 'tk-money__row' }, h('span', { class: 'tk-money__cur' }, LOOK_SHOWN ? clay('coin') : data.CURRENCY), moneyValue),
    h('div', { class: 'tk-goal' }, h('div', { class: 'tk-goal__track' }, goalFill), goalTicks));
  const servedValue = h('span', { class: 'tk-served__val' }, '0/0');
  const topbar = h('div', { class: 'tk-topbar' },
    heatBox,
    moneyBox,
    h('div', { class: 'tk-served', 'aria-label': t('已上菜的客人') }, glyph('people'), servedValue),
    h('button', { class: 'tk-iconbtn tk-on', type: 'button', 'aria-label': t('暂停'), onclick: () => on.pause() }, glyph('pause')));

  /* ----------------------------------------------------------------- layers */
  const ringLayer = h('div', { class: 'tk-layer' });
  const holdLayer = h('div', { class: 'tk-layer' });
  const tagLayer = h('div', { class: 'tk-layer tk-tags' });
  const slipLayer = h('div', { class: 'tk-layer' });
  const floatLayer = h('div', { class: 'tk-layer' });
  const feverEdge = h('div', { class: 'tk-fever-edge' });
  const bannerBox = h('div', { class: 'tk-banner-box' });
  // the ring of a long press: one for the whole HUD, moved to whatever the finger is on
  const press = { ...pressRing(), shown: false };
  // how content the big guest is (sim.state.boss): his name, the rounds still to come, and what his leaving would cost once it gets close
  const bossFill = h('i'), bossName = h('b'), bossRounds = h('em'), bossStake = h('small');
  const bossBar = h('div', { class: 'tk-boss', hidden: true }, h('u', null, bossFill), bossStake, bossName, bossRounds);
  let bossShown = '';
  const mate = createMate();                      // who helps in the first venue
  const happenClock = createHappenClock();       // what comes by, and for how long
  let happens = null;                             // its rule (powers.happening)
  const root = h('div', { class: 'tk-hud', hidden: true },
    // station pills over the name tags of kept dishes: the tag hangs into their band
    feverEdge, tagLayer, holdLayer, ringLayer, h('div', { class: 'tk-layer' }, press.el), happenClock.el, mate.els, slipLayer, extras && extras.layers, topbar, bossBar, floatLayer, bannerBox);

  /* ------------------------------------------------------------------ state */
  let flat = false;              // the picture kitchen (stage/flatstage.js) is behind the overlay
  let stage = null;              // the StageDef of the level being played (for its wording)
  let level = null;              // its LevelDef (which dishes and requests are on, for the messages)
  let lastState = null;          // the sim state seen last frame; null = a new run starts with the next frame
  let lastAnchor = null;         // where things stand, as of the last frame
  let lastTime = 0;              // its time, to notice a restarted sim (time jumps back)
  let size = null;               // { w, h, top } of the HUD; null = measure on the next frame
  let hudAnchors = null;         // cached positions of 'hud:money' / 'hud:heat'
  let shown = nothingShown();    // what the DOM currently displays, to skip writes that change nothing
  let feverOn = false, feverMax = 0, ended = false;
  let rolled = 0, holdMoney = 0, lastFrame = 0, paidSoFar = 0;     // the sum the board shows while coins fly there, and until when it waits for them
  let hintsShown = null;
  let guided = [], guideSig = '', focusKey = '', numbered = false;     // the one order the screen speaks of (frameGuide)
  let boardOpen = false;      // ... but for as long as the player arranges the trays the board speaks (markForBoard)
  let kitchen = null, kitchenSig = '';   // which order each slot and kept dish is for (dishes.js kitchenPlan)
  let tickedFor = null;          // the kitchen plan the chits' ticks were last worked out from
  const slips = [];              // per counter position
  let rings = new Map();         // slot id -> ring record
  const holds = [];              // per 保温架 place
  let trayTags = [];             // the name tags on the trays of this level's ingredients
  const floatStacks = new Map(); // anchor key -> { until, n } so texts at one spot do not overlap
  let refusal = null;            // { el, key } of the "you cannot do that" text on screen, if any

  new ResizeObserver(() => { size = null; hudAnchors = null; }).observe(root);

  function measure() {
    const box = root.getBoundingClientRect();
    root.style.setProperty('--tk-hud-k', String(hudScale(box.width, box.height)));
    size = { w: box.width, h: box.height, top: topbar.getBoundingClientRect().bottom - box.top };
  }

  function resetRun(state) {
    shown = nothingShown();
    feverOn = false; feverMax = 0; ended = false;
    rolled = state.money; holdMoney = 0; paidSoFar = 0;
    kitchen = null; kitchenSig = ''; tickedFor = null;
    root.classList.remove('is-fever', 'is-ended');
    heatLabel.textContent = t('镬气');
    comboBox.hidden = true;
    ringLayer.replaceChildren(); holdLayer.replaceChildren(); slipLayer.replaceChildren();
    buildTrayTags();
    floatLayer.replaceChildren(); bannerBox.replaceChildren();
    rings = new Map(); slips.length = 0; holds.length = 0; floatStacks.clear(); refusal = null;
    const [, , top] = state.goal;
    if (extras) extras.resetTopbar(level, moneyBox);
    goalTicks.forEach((tick, i) => { tick.style.left = (state.goal[i] / top) * GOAL_BAR_SHARE * 100 + '%'; });
  }

  /* ------------------------------------------------- name tags on the trays */
  // Every tray that is open today says what is in it, in the ingredient's own colour. The
  // covered ones do so only while the player arranges the trays (ui.css .is-arranging).
  function buildTrayTags() {
    const inUse = (id) => recipesTaking(data, level, id).length > 0;
    trayTags = (stage?.nameTags ? stage.trays : []).map((id) => ({ id, el: h('div', { class: 'tk-traytag' + (inUse(id) ? '' : ' is-idle') }, nameTag(data, id)), shown: true }));
    tagLayer.replaceChildren(...trayTags.map((rec) => rec.el));
  }

  // On the arranging board one dish is looked at: its trays carry the number of their step (menus.js dishRow).
  // steps: [{ id, mark, extra }], or null when the board goes.
  function markTrays(steps, blue = false) {
    for (const rec of trayTags) {
      const at = steps ? steps.findIndex(({ id }) => id === rec.id) : -1;
      rec.el.classList.toggle('is-guide', blue && at >= 0);
      rec.el.classList.toggle('is-next', blue && at === 0 && steps[0].mark !== '');      // with 阿嬷 at the stove none comes first
      const step = steps?.find(({ id }) => id === rec.id);
      rec.el.classList.toggle('is-marked', !!step);
      rec.el.classList.toggle('is-other', !!steps && !step);
      rec.el.querySelector('.tk-traytag__mark')?.remove();
      if (step) rec.el.append(h('i', { class: 'tk-traytag__mark' + (step.extra ? ' is-extra' : '') }, step.mark));
    }
  }

  // One thing at a time: only one order is spoken of, the one that the station touched last is being filled for (dishes.js
  // focus). It is blue at the counter. With a 小抄 for the dish its trays carry the numbers of their steps, and what is in
  // already loses its number; without one the card says what goes in next. The stations say no names of their own.
  function frameGuide(state, plan) {
    if (boardOpen) return;
    const { focus } = plan, sheet = !!focus && guided.includes(focus.item.recipe) && !secretOf(state, focus.item);
    const sig = focus ? focus.key + ':' + (sheet ? focus.missing.join() : '-') : '';
    if (sig === guideSig) return;
    guideSig = sig;
    focusKey = focus?.key ?? '';
    const steps = [], rest = sheet ? [...focus.missing] : [];
    if (sheet) variantIngredients(data, focus.item).forEach(({ id }, i, all) => {
      // the same thing twice in one dish: the later step is the one still open
      const at = rest.indexOf(id), later = all.slice(i + 1).filter((one) => one.id === id).length;
      if (at >= 0 && rest.filter((one) => one === id).length > later) { rest.splice(at, 1); steps.push({ id, mark: state.anyOrder ? '' : String(i + 1) }); }
    });
    if (steps.length) markTrays(steps, true); else if (numbered) markTrays(null);
    numbered = steps.length > 0;
  }
  const secretOf = (state, item) => state.customers.some((customer) => customer?.secret && customer.items.includes(item));

  function frameTrayTags(anchor) {
    for (const rec of trayTags) {
      const a = anchor(`ingredient:${rec.id}:tag`);
      setShown(rec, a.visible);
      if (rec.shown) place(rec, a.x, a.y, scaleOf(a));
    }
  }

  /* --------------------------------------------------------------- top bar */
  function frameTopbar(state) {
    const now = performance.now(), dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    if (state.phase === 'ended' || state.money < rolled) rolled = state.money;
    else if (rolled < state.money && now >= holdMoney) rolled = state.money - rolled < 0.05 ? state.money : rolled + (state.money - rolled) * Math.min(1, dt * ROLL);
    showMoney(state, rolled);
    if (level.endless) { extras.frameLives(state, servedValue, level.endless.strikes); return; }
    const served = `${state.served}/${state.customersTotal}`;
    if (served !== shown.served) { shown.served = served; servedValue.replaceChildren(String(state.served), h('em', null, `/${state.customersTotal}`)); }
  }

  // Everything on the board that follows the money: the number, the bar and its stars.
  function showMoney(state, money) {
    if (money !== shown.money) {
      shown.money = money;
      // four figures fill the board on a narrow phone: the cents go
      moneyValue.textContent = LOOK_SHOWN || money >= 1000 ? money.toFixed(0) : money.toFixed(2);
      moneyValue.classList.toggle('is-long', moneyValue.textContent.length > 5);
      const scale = clamp(level.court ? (state.served % level.endless.wave) / level.endless.wave : level.endless ? money / Math.max(level.record, 1) : (money / state.goal[2]) * GOAL_BAR_SHARE, 0, 1);
      if (scale !== shown.goalScale) { shown.goalScale = scale; goalFill.style.transform = `scaleX(${scale})`; }
      const lit = state.goal.filter((g) => money >= g).length;
      if (lit !== shown.starsLit) {
        goalTicks.forEach((tick, i) => {
          const isLit = i < lit;
          if (isLit && !tick.classList.contains('is-lit') && shown.starsLit >= 0) bump(tick);
          tick.classList.toggle('is-lit', isLit);
        });
        shown.starsLit = lit;
      }
    }
  }

  // Coins jump from whoever paid to the board, which starts counting when the first one is there.
  function coinsFrom(key, anchor, count) {
    const a = anchor(key);
    if (!a.visible || !size || prefersLessMotion()) return;
    const at = anchorOf('hud:money'), s = Math.max(1, scaleOf(a)), dx = at.x - (at.w ?? 0) * 0.36 - a.x, dy = at.y - a.y;
    holdMoney = performance.now() + COINS_FLY_MS;
    for (let i = 0; i < count; i++) {
      const coin = h('i', { class: 'tk-coin tk-flycoin', style: { left: a.x + 'px', top: a.y + 'px' } }), turn = Math.PI * (1 + (i + 0.5) / count), out = (34 + (i % 3) * 14) * s;
      floatLayer.append(coin);
      const flight = coin.animate([
        { transform: 'translate(-50%, -50%) scale(0.4)' },
        { transform: `translate(-50%, -50%) translate(${Math.cos(turn) * out}px, ${Math.sin(turn) * out}px) scale(${1.25 * s})`, offset: 0.38, easing: 'cubic-bezier(0.5, 0, 0.85, 0.6)' },
        { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(0.75)` },
      ], { duration: COINS_FLY_MS + i * COINS_LEAD_MS, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)', fill: 'forwards' });
      flight.onfinish = () => { coin.remove(); if (i % 2 === 0) bump(moneyBox); };
    }
  }

  // The big word over a dish that left the fire at the right moment, with the run it is part of.
  function praise(key, anchor, combo) {
    const el = float(key, anchor, 'tk-float--great', h('i', { class: 'tk-great__rays' }), h('b', null, t('刚刚好！')), combo > 1 && h('small', null, '×' + combo));
    if (el) el.classList.add('is-great');
  }

  /* ----------------------------------------------------------- 镬气 / fever */
  function frameHeat(state) {
    const fever = state.fever > 0;
    if (fever !== feverOn) {
      feverOn = fever;
      root.classList.toggle('is-fever', fever);
      if (fever) {
        feverMax = state.fever;
        showBanner(t('镬气全开！'), 'tk-banner--fever', LOOK_SHOWN ? 1000 : FEVER_BANNER_MS);
      } else {
        heatLabel.textContent = t('镬气');
        shown.feverSecs = -1;
      }
    }
    let fill = state.heat;
    if (fever) {
      // During fever the flame becomes the countdown: it drains as the seconds run out.
      feverMax = Math.max(feverMax, state.fever);
      fill = state.fever / feverMax;
      const secs = Math.ceil(state.fever);
      if (secs !== shown.feverSecs) { shown.feverSecs = secs; heatLabel.textContent = t`全开 ${secs}`; }
    }
    flame.fillTo(fill);
    const full = Math.round(clamp(fill, 0, 1) * 50) / 50;
    if (full !== shown.heat) { shown.heat = full; heatFill.style.transform = `scaleX(${full})`; }

    const combo = state.combo >= 2 ? state.combo : 0;
    if (combo !== shown.combo) {
      shown.combo = combo;
      comboBox.hidden = !combo;
      if (combo) { comboBox.textContent = t`${combo}连击`; bump(comboBox); }
    }
  }

  function showBanner(text, cls, lifeMs, style = null, top = size ? size.top + 36 : 0) {
    const banner = h('div', { class: `tk-banner ${cls}`, style }, text), his = /--(boss|round|glad|gone|happen)/.test(cls);
    const low = LOOK_SHOWN && /--fever/.test(cls) && size && lastAnchor?.('customer:0').near ? lastAnchor('edge').y - 8 : 0;       // on the counter, clear of the orders and the faces
    bannerBox.classList.toggle('is-high', his || low > 0);      // what is said of the big guest stands over his head, not on his face
    bannerBox.style.paddingTop = low > 0 ? `${low}px` : his && size ? `${top}px` : '';
    bannerBox.replaceChildren(banner);          // one at a time: two on top of each other cannot be read
    if (lifeMs) setTimeout(() => banner.remove(), lifeMs);
  }

  /* ------------------------------------------------------------ order chits */
  // A name that is too long for its card is set smaller; measured once for each.
  const nameSizes = new Map();
  function fitNames(paper) {
    for (const name of paper.querySelectorAll('.tk-item__name')) {
      const text = name.textContent;
      if (!nameSizes.has(text)) nameSizes.set(text, name.scrollWidth > name.clientWidth ? Math.max(8.5, Math.floor(24 * name.clientWidth / name.scrollWidth) / 2) : 0);
      if (nameSizes.get(text)) name.style.setProperty('font-size', nameSizes.get(text) + 'px', 'important');
    }
  }
  // cards are numbered only for the big guest who wants them in turn (game/boss.js rules.steps)
  const inTurn = () => flat && !!lastState?.boss && !!BOSSES[lastState.boss.who]?.rules.steps;
  function buildSlip(customer, alone = null) {
    const { paper, items, patienceFill, width } = slipPaper(data, icons, customer.items, customer.pos % 3, !!stage?.nameTags, inTurn() ? customer.pos + 1 : 0, flat, !!alone);
    if (extras) extras.dressSlip(paper, customer);
    const el = h('div', { class: 'tk-slip' + (customer.boss ? ' is-boss' : '') }, paper);
    slipLayer.append(el);
    if (flat) fitNames(paper);
    return { el, paper, items, patienceFill, width, uid: customer.uid, height: 0, patience: -1, mood: '', gone: false, shown: true, dx: 0 };
  }

  // Slides the paper sideways from the point above its customer (px at the chit's own
  // scale); the corner that points at the customer stays where it is.
  function shiftPaper(slip, dx) {
    dx = Math.round(dx * 2) / 2;
    if (dx === slip.dx) return;
    slip.dx = dx;
    slip.paper.style.setProperty('--tk-dx', dx + 'px');
  }

  function frameSlips(state, anchor, plan) {
    const hints = hintsOn();
    if (hints !== hintsShown) {
      hintsShown = hints;
      slipLayer.classList.toggle('is-hintless', !hints);
      for (const slip of slips) if (slip) slip.height = 0;   // chits change height with the hint row
      tickedFor = null;                                      // and the ticks are worked out afresh
    }
    // the ticks only change when the kitchen plan does
    const progress = hints && plan !== tickedFor ? plan.have : null;
    if (progress) tickedFor = plan;

    const row = [], his = [];      // the chits on screen this frame; those of the big guest
    for (let pos = 0; pos < state.customers.length; pos++) {
      const customer = state.customers[pos];
      let slip = slips[pos];
      if (slip && (!customer || customer.uid !== slip.uid)) { slip.el.remove(); slip = slips[pos] = null; }
      if (!customer) continue;
      if (!slip) slip = slips[pos] = buildSlip(customer, anchor('customer:' + pos).alone);

      slip.items.forEach((rec, index) => {
        const item = customer.items[index];
        if (item.served !== rec.served) { rec.served = item.served; rec.el.classList.toggle('is-served', rec.served); }
        if (progress) {
          const key = `${customer.uid}:${index}`;
          tickHints(rec, item, progress.get(key) ?? []);
        }
        setSign(rec.sign, item.served || customer.secret ? '' : signs.get(item.key) ?? '');
        // what a dish says of itself: the one in hand its next ingredient, or only its name while the trays carry the
        // numbers; all others nothing but their names
        const key = `${customer.uid}:${index}`, mine = focusKey === key;
        const mode = item.served ? '' : (plan.have.get(key)?.length ?? 0) >= rec.hints.length ? 'in' : mine ? (numbered || !hints ? 'numbers' : 'next') : 'wait';
        if (mode !== rec.mode || mine !== rec.focus) {
          rec.mode = mode;
          rec.focus = mine;
          rec.el.dataset.mode = mode;
          rec.el.classList.toggle('is-focus', mine);
          slip.paper.classList.toggle('is-focus', slip.items.some((one) => one.focus));
        }
      });

      const leaving = customer.state === 'leaving';
      if (leaving !== slip.gone) { slip.gone = leaving; slip.el.classList.toggle('is-gone', leaving); }

      if (Math.abs(customer.patience - slip.patience) > 0.004) {
        slip.patience = customer.patience;
        slip.patienceFill.style.transform = `scaleX(${clamp(customer.patience, 0, 1)})`;
        const mood = customer.patience > 0.5 ? 'ok' : customer.patience > 0.22 ? 'warn' : 'low';
        if (mood !== slip.mood) { slip.mood = mood; slip.paper.dataset.mood = mood; }
      }

      if (customer.boss) { if (!slip.height) slip.height = slip.paper.offsetHeight; his[pos] = slip; continue; }
      const a = anchor('customer:' + pos);
      setShown(slip, a.visible);
      if (!a.visible) continue;
      if (!slip.height) slip.height = slip.paper.offsetHeight;   // one layout read per new chit
      const s = scaleOf(a) * SLIP_BOOST;
      if (a.alone) { const scale = a.alone.w / slip.width; place(slip, a.alone.x, a.y, Math.round(scale * 1000) / 1000); continue; }   // beside him
      row.push({ slip, a, s, x: a.x, half: slip.width * s / 2 });
    }

    // Each chit wants to hang right above its customer; where two would overlap (a
    // two-dish chit is wider than the gap between customers) they move apart, and each
    // keeps pointing at its own customer.
    if (his.length) placeBossSlips(his, anchor);
    else if (bossColumn) { bossColumn = 0; bossTops = []; }
    const fit = spreadRow(row, size.w);
    for (const { slip, a, s, x } of row) {
      const scale = Math.round(s * fit * 1000) / 1000;
      const reach = (slip.width / 2 - SLIP_TAIL_INSET) * scale;
      const tailX = clamp(a.x, x - reach, x + reach);
      const under = size.top + SLIP_CLEAR + slip.height * scale, y = flat && !a.near ? under : Math.max(a.y, under);   // right over the head, or hung side by side under the top bar
      place(slip, tailX, y, scale);
      shiftPaper(slip, (x - tailX) / scale);
    }
  }

  // His cards stand on both sides of him: of three 1 and 2 on the left, one under the other, 3 on the right; of two one on each side.
  const BOSS_BAR = 30, CARD_GAP = 9;        // px the bar takes under the top bar; between his cards
  function placeBossSlips(his, anchor) {
    const { visible, left, right, bottom } = anchor('boss:body');
    if (!visible) return;
    const wide = right - left, top = size.top + BOSS_BAR + 8, pair = lastState.boss.cards === 2, column = Math.max((his[0]?.height ?? 0) + (pair ? 0 : his[1]?.height ?? 0), bossColumn);
    bossColumn = column;                     // a card that is done does not make the others jump
    const width = his.find(Boolean).width, scale = Math.round(Math.min(1.25, Math.max(wide * 0.3, 106) / width, (bottom - top - CARD_GAP - 4) / column) * 1000) / 1000, half = width * scale / 2;
    his.forEach((slip, pos) => {
      const onRight = pos === 2 || (pair && pos === 1);
      if (!onRight && slip.height) bossTops[pos] = slip.height * scale + CARD_GAP;
      const from = pos === 1 && !pair ? top + (bossTops[0] ?? 0) : top;
      setShown(slip, true);
      place(slip, onRight ? right - 8 - half : left + 8 + half, from + slip.height * scale, scale);
    });
  }
  let bossColumn = 0, bossTops = [];

  function frameBoss(state) {
    const boss = state.boss, on = !!boss && (boss.phase === 'comes' || boss.phase === 'here');
    if (bossBar.hidden === on) {
      bossBar.hidden = !on;
      if (on) { bossName.textContent = BOSSES[boss.who].name; bossBar.style.top = `${size.top + 5}px`; bossShown = ''; }
    }
    if (!on) return;
    const full = Math.round((boss.phase === 'comes' ? BOSS.start : boss.left) * 200) / 200, mood = full > 0.5 ? 'ok' : full > 0.25 ? 'warn' : 'low', sig = `${full}|${boss.round}|${boss.stake}`;
    if (sig === bossShown) return;
    bossShown = sig;
    bossFill.style.transform = `scaleX(${full})`;
    bossBar.dataset.mood = mood;
    bossStake.textContent = mood === 'low' ? t`跑了 −${rm(Math.min(state.money, boss.stake), 0)}` : '';
    if (bossRounds.childElementCount !== (boss.rounds > 1 ? boss.rounds : 0)) bossRounds.replaceChildren(...Array.from({ length: boss.rounds > 1 ? boss.rounds : 0 }, () => h('i')));
    [...bossRounds.children].forEach((pip, i) => pip.classList.toggle('is-done', i < boss.round));
  }

  function tickHints(rec, item, have) {
    const sig = have.join() + item.served;
    if (sig === rec.tickSig) return;
    rec.tickSig = sig;
    const left = have.slice();
    let nextFound = item.served;
    let nextId = null;
    for (const hint of rec.hints) {
      const at = left.indexOf(hint.id);
      if (at >= 0) left.splice(at, 1);
      const ticked = at >= 0;
      if (ticked !== hint.ticked) { hint.ticked = ticked; hint.el.classList.toggle('is-in', ticked); }
      // the first ingredient still missing is the one to put in now: it lights up
      const next = !ticked && !nextFound;
      if (next) { nextFound = true; nextId = hint.id; }
      if (next !== hint.next) { hint.next = next; hint.el.classList.toggle('is-next', next); }
    }
    if (!item.served) rec.showNext(nextId);
  }

  /* ------------------------------------------------ orders versus the kitchen */
  // Everything the matching of orders and kitchen depends on, as one cheap string:
  // recomputing the matching only when this changes keeps the per-frame cost flat.
  function kitchenSignature(state) {
    let sig = `${state.touched}|`;
    for (const slot of state.slots) {
      sig += slot.state + ':' + slot.contents.join() + '+' + slot.pending.join()
        + (slot.match ? '~' + slot.match.key : '') + (slot.dish ? '=' + slot.dish.key : '') + '|';
    }
    for (const held of state.holds) sig += (held ? held.key : '') + '|';
    for (const customer of state.customers) {
      if (!customer) { sig += '-|'; continue; }
      sig += customer.uid + customer.state;
      for (const item of customer.items) sig += item.served ? '1' : '0';
      // the more urgent customer is served first: the place in that queue is part of the plan
      if (customer.state !== 'leaving') sig += '#' + placeInQueue(state.customers, customer);
      sig += '|';
    }
    return sig;
  }

  // The plan the pills on the slots, the 上菜 pills and the chits' ticks are all read from,
  // so they never contradict each other.
  function planKitchen(state) {
    const sig = kitchenSignature(state);
    if (sig !== kitchenSig || !kitchen) { kitchenSig = sig; kitchen = kitchenPlan(data, state); }
    return kitchen;
  }

  /* ---------------------------------------------------------- cooking rings */
  function buildRing(slot) {
    const station = data.STATIONS[slot.station];
    const parts = ringNode(station, flat && GAUGE.shown);
    const el = h('div', { class: 'tk-ring' }, parts.inner);
    ringLayer.append(el);
    return {
      ...parts, el, shown: true, heat: station.heat,
      view: '', offset: -1, phase: '', turn: null, late: station.lateText ?? t('快焦了！'),
      call: '', say: '', kitchen: null, dumping: false,
      // Share of the done window that still counts as perfect. Starts from the data table and
      // is corrected the first time the sim's own `perfect` flag drops (upgrades stretch the window).
      perfectShare: station.heat ? Math.min(0.9, (station.perfectWindow * (lastState?.perfectMul ?? 1)) / station.doneWindow) : 1,
      sawPerfect: false,
    };
  }

  function setArc(ring, fraction) {
    if (!ring.arc) return;
    const offset = ringOffset(fraction);
    if (offset !== ring.offset) { ring.offset = offset; ring.arc.setAttribute('stroke-dashoffset', offset); }
  }

  // from: where on the gauge this part of the cooking begins, to: where it ends, k: how far it is
  function setGauge(ring, from, to, k) {
    if (!ring.needle) return;
    const turn = gaugeTurn(from + (to - from) * clamp(k, 0, 1));
    if (turn !== ring.turn) { ring.turn = turn; ring.needle.setAttribute('transform', `rotate(${turn} 50 50)`); }
  }

  // What the pill under a slot says, as [call, text]. Usually it is the station's verb for
  // the view (call ''). Two calls tell the player that a tap is not what is needed:
  //   short  the dish is complete, but the order it is for wants something more in it: nothing to tap here yet
  //   idle   a finished dish (or a mixed drink) nobody is here for, and no free 保温架 place
  function promptOf(ring, slot, view, plan) {
    const canLeave = (dish) => plan.wanted.has(dish.key) || plan.freeHold;
    if (view === 'ready' && slot.match) {
      const extras = extrasWanted(plan, slot);
      if (extras.length) return ['short', ''];
      if (!ring.heat && !canLeave(slot.match)) return ['idle', t('没人点')];
    } else if (view === 'done' && slot.dish && !canLeave(slot.dish)) {
      return ['idle', t('没人点')];
    }
    if (ring.needle && view === 'cooking') return ['', ring.phase === 'soon' ? t('快好了') : ''];
    if (ring.needle && view === 'done' && (ring.phase === 'late' || ring.phase === 'danger')) return ['', ring.late];
    return ['', ring.prompts[view] ?? ''];
  }

  function setPrompt(ring, call, text) {
    if (call !== ring.call) { ring.call = call; ring.inner.dataset.call = call; }
    if (text !== ring.say) { ring.say = text; ring.prompt.textContent = text; }
  }

  // `dump`: main.js says that nobody can use what is in this slot.
  function frameRing(ring, slot, plan, dump) {
    // A station that does not cook only ever asks for its finished drink to be served,
    // also in the moment between the tap and the last ingredient settling.
    const ready = slot.state === 'building' && (slot.match != null || (!ring.heat && slot.dish != null));
    const view = ready ? 'ready' : slot.state;
    // the pill's words depend on the view and on who is waiting for what; with the gauge also on how long it has been done
    if (view !== ring.view || plan !== ring.kitchen || ring.saidIn !== ring.phase) {
      ring.saidIn = ring.phase;
      ring.kitchen = plan;
      setPrompt(ring, ...promptOf(ring, slot, view, plan));
    }
    if (view !== ring.view) {
      ring.view = view;
      ring.inner.dataset.view = view;
      ring.sawPerfect = false;
      if (view !== 'done') setPhase(ring, '');
    }
    const helped = slot.helped === 'mate' ? 'mate' : slot.helped ? '1' : '0';
    if (helped !== ring.helped) { ring.helped = helped; ring.inner.dataset.helped = helped; }
    // a burnt dish already says 倒掉
    const dumping = dump && (slot.state === 'building' || slot.state === 'cooking' || slot.state === 'done');
    if (dumping !== ring.dumping) { ring.dumping = dumping; ring.inner.dataset.dump = dumping ? '1' : '0'; }

    if (slot.state === 'building' || !ring.heat) return;      // the card and the trays say what goes in; nothing to time
    if (slot.state === 'cooking') {
      setArc(ring, slot.cookT);
      setGauge(ring, 0, GAUGE.just, slot.cookT);
      if (ring.needle) setPhase(ring, slot.cookT > 0.74 ? 'soon' : '');
    } else if (slot.state === 'done') {
      if (slot.perfect) {
        ring.sawPerfect = true;
        setPhase(ring, 'perfect');
        setArc(ring, 1 - slot.doneT / ring.perfectShare);
        setGauge(ring, GAUGE.just, GAUGE.late, slot.doneT / ring.perfectShare);
      } else {
        if (ring.sawPerfect) { ring.sawPerfect = false; ring.perfectShare = clamp(slot.doneT, 0.05, 0.9); }
        const left = 1 - (slot.doneT - ring.perfectShare) / (1 - ring.perfectShare);
        setPhase(ring, left < 0.4 ? 'danger' : 'late');
        setArc(ring, left);
        setGauge(ring, GAUGE.late, 1, 1 - left);
      }
    }
  }

  function setPhase(ring, phase) {
    if (phase === ring.phase) return;
    ring.phase = phase;
    ring.inner.dataset.phase = phase;
  }

  // Orders that are easily mixed up: the same dish, wanted in different ways at the same time.
  const signs = new Map();       // key of the dish with its wishes -> which sign
  let signsFor = null;
  function frameSigns(state, plan) {
    if (plan === signsFor) return;
    signsFor = plan;
    const dishes = new Map();
    for (const customer of state.customers) if (customer && customer.state !== 'leaving' && !customer.secret) for (const item of customer.items) if (!item.served) dishes.set(item.recipe, (dishes.get(item.recipe) ?? new Set()).add(item.key));
    const alike = LOOK_SHOWN && !inTurn() ? [...dishes.values()].filter((keys) => keys.size > 1).flatMap((keys) => [...keys]) : [];
    for (const key of signs.keys()) if (!alike.includes(key)) signs.delete(key);
    for (const key of alike) if (!signs.has(key)) { const taken = [...signs.values()]; signs.set(key, [0, 1, 2, 3].find((n) => !taken.includes(n)) ?? 0); }
    if (signs.size) on.tipOnce?.('signs', t('单子很像，认记号放锅！'));
  }

  function frameRings(state, anchor, plan, dumpId) {
    const spots = state.slots.map((slot) => anchor('slot:' + slot.id));
    state.slots.forEach((slot, i) => {
      let ring = rings.get(slot.id);
      if (!ring) rings.set(slot.id, ring = buildRing(slot));
      const a = spots[i];
      const s = scaleOf(a);
      frameRing(ring, slot, plan, slot.id === dumpId);
      setShown(ring, a.visible && slot.state !== 'empty');
      if (ring.shown) setSign(ring.sign, signs.get(slot.dish?.key ?? plan.targets.get(slot.id)?.key) ?? '');
      if (flat) { const pos = inTurn() ? plan.serves.get(slot.id) : null, no = pos == null ? '' : String(pos + 1); if (no !== ring.noShown) { ring.noShown = no; ring.no.textContent = no; } }
      if (ring.wok !== a.k && a.k) { ring.wok = a.k; ring.inner.style.setProperty('--wok', a.k); ring.inner.classList.toggle('is-behind', !!a.over); }
      if (ring.shown) place(ring, a.x, a.y, s);
      // the sign under a pot (上桌) lies over the ring of the pot in front of it, never under it
      const over = String(Math.max(1, 3000 - Math.round(a.y))); if (ring.shown && ring.over !== over) { ring.over = over; ring.el.style.zIndex = over; }
    });
  }

  /* ---------------------------------------------------------------- 保温架 */
  function frameHolds(state, anchor, plan) {
    for (let i = 0; i < state.holds.length; i++) {
      const held = state.holds[i];
      let rec = holds[i];
      if (!rec) {
        rec = holds[i] = { ...holdTag(), key: '', wanted: false, shown: false };
        holdLayer.append(rec.el);
      }
      const key = held ? held.key : '';
      if (key !== rec.key) {
        rec.key = key;
        if (held) {
          rec.label.replaceChildren(
            h('span', { class: 'tk-hold__name' }, data.RECIPES[held.recipe].name),
            ...modLabels(data, held).map((label) => h('span', { class: 'tk-stamp tk-stamp--small' }, label)));
        }
      }
      // somebody at the counter waits for exactly this: the plate asks to be tapped
      const wanted = !!held && plan.servable.has(held.key);
      if (wanted !== rec.wanted) { rec.wanted = wanted; rec.el.classList.toggle('is-wanted', wanted); }
      const a = anchor('hold:' + i);
      setShown(rec, !!held && a.visible);
      if (rec.shown) place(rec, a.x, a.y, scaleOf(a));
    }
  }

  /* ------------------------------------------------------------ long press */
  // `held`: { key, k } while a finger rests on a slot or a kept dish (k = 0..1 of the time
  // it takes to throw the thing away), else null.
  function framePress(held, anchor) {
    const a = held ? anchor(held.key) : null;
    setShown(press, !!a && a.visible);
    if (!press.shown) return;
    place(press, a.x, a.y, scaleOf(a));
    press.fillTo(held.k);
  }

  /* ----------------------------------------------------- floating feedback */
  // Texts at the same anchor within a short time stack upward instead of overlapping.
  // `from`: the lowest row this text may take.
  function stackOffset(key, from) {
    const now = performance.now();
    const stack = floatStacks.get(key);
    const n = stack && stack.until > now ? Math.max(stack.n + 1, from) : from;
    floatStacks.set(key, { until: now + 700, n });
    return n * FLOAT_STACK;
  }

  // How wide a text at `key` may be: over a customer, the distance to the next place at the
  // counter. (Texts at the stations come one at a time, see the 'reject' event.)
  function floatRoom(key, anchor, a) {
    const [kind, pos, part] = key.split(':');
    if (kind !== 'customer') return Infinity;
    let room = Infinity;
    for (const step of [-1, 1]) {
      const next = anchor(`customer:${Number(pos) + step}${part ? ':' + part : ''}`);
      if (next.visible) room = Math.min(room, Math.abs(next.x - a.x) - FLOAT_GAP);
    }
    return room;
  }

  const lowFloats = new Map();
  // Returns the text's element, or null when its anchor is off screen.
  function float(key, anchor, cls, ...content) {
    const a = anchor(key);
    if (!a.visible || !size) return null;
    const inner = h('div', { class: `tk-float__in ${cls}` }, content);
    const el = h('div', { class: 'tk-float' }, inner);
    floatLayer.append(el);
    // Texts never get smaller than on a phone, and grow with the scene on larger screens.
    const full = Math.max(1, scaleOf(a));
    // One layout read per text (texts are rare, unlike frames) for the two rules below.
    const width = inner.offsetWidth * full;
    // Neighbours at the counter often pay within the same second, and an amount is wider than
    // the gap between two of them. So a text is shrunk until it fits into that gap (two
    // neighbours' texts can then never run into each other, whatever lines they are on) ...
    const least = FLOAT_MIN_PX / (parseFloat(getComputedStyle(inner).fontSize) * full);
    const s = full * clamp(floatRoom(key, anchor, a) / width, Math.min(least, 1), 1);
    // ... and every other position floats its texts a little higher, which keeps two
    // neighbours' amounts from reading as one line.
    const lift = key.startsWith('customer:') && Number(key.split(':')[1]) % 2 === 1 ? FLOAT_STAGGER : 0;
    const half = inner.offsetWidth * s / 2 + 6;       // long texts stay on screen
    const x = clamp(a.x, half, size.w - half);
    // what a guest pays or says stands before him, under his order: one text at a time in each of two rows
    const said = LOOK_SHOWN && key.startsWith('customer:') && a.near !== undefined && anchor('edge').y;
    if (said) { inner.classList.add('is-low'); const row = cls.includes('--money') ? 'pay' : 'say', old = lowFloats.get(key + row); old?.remove(); lowFloats.set(key + row, el); }
    const y = said ? said - (cls.includes('--money') ? 16 : 46) : Math.max(a.y - (stackOffset(key, FLOAT_ROW[cls] ?? 0) + lift) * full, size.top + 30);
    el.style.transform = `translate3d(${x}px,${y}px,0) scale(${s})`;
    setTimeout(() => el.remove(), FLOAT_LIFE_MS);
    return el;
  }

  // Only the latest refusal is shown: the answer to an older tap is out of date, and two of
  // them at neighbouring trays would cover each other.
  function refuse(key, anchor, text) {
    if (refusal) {
      refusal.el.remove();
      floatStacks.delete(refusal.key);
    }
    const el = float(key, anchor, 'tk-float--reject', text);
    refusal = el ? { el, key } : null;
  }

  // What frees a station soonest, for the "…没空" message.
  function howToFree(slots, plan) {
    const done = slots.find((slot) => slot.state === 'done' && (plan.wanted.has(slot.dish.key) || plan.freeHold));
    if (done) return t`先${data.STATIONS[done.station].serveVerb}`;
    if (slots.some((slot) => slot.state === 'burnt')) return t('先倒掉');
    if (slots.some((slot) => slot.state === 'building' && !slot.dish)) return t('先做完这一份');
    return slots.some((slot) => slot.state === 'done') ? t('长按倒掉') : t('等一下');
  }

  // An ingredient no station can take right now: why, and what to do about it. The reason
  // is read off the stations it could go to (the sim only says "no slot"):
  //   1. it belongs in a dish that is under way, but another ingredient goes in first
  //   2. it would start a new dish, or nothing is open, and no station is free
  //   3. it does not go with what is in the station
  //   4. a station is empty, but no dish starts with this
  function noSlotText(id) {
    const recipes = level ? recipesTaking(data, level, id) : [];
    const types = new Set(recipes.map((recipe) => recipe.station));
    const slots = lastState ? lastState.slots.filter((slot) => types.has(slot.station)) : [];
    if (!slots.length) return t('现在不能下这个');
    const plan = planKitchen(lastState);
    const then = (next) => t` · 先下${ingredientName(data, next)}`;
    const open = slots.filter((slot) => slot.state === 'building' && !slot.dish);

    const early = open.find((slot) => plan.targets.get(slot.id)?.missing.includes(id));
    if (early) return t('顺序不对') + then(plan.targets.get(early.id).missing[0]);

    const startsDish = recipes.some((recipe) => recipe.steps[0] === id);
    const isFree = slots.some((slot) => slot.state === 'empty');
    if (!isFree && (startsDish || !open.length)) return t`${data.STATIONS[slots[0].station].name}没空 · ${howToFree(slots, plan)}`;

    // an order these stations could make, with nothing on its way: the most urgent one
    const unmade = plan.uncovered.find((item) => types.has(data.RECIPES[item.recipe].station));
    if (open.length) {
      const slot = open.find((candidate) => plan.targets.has(candidate.id)) ?? open[0];
      const station = data.STATIONS[slot.station];
      const target = plan.targets.get(slot.id);
      // what is in there fits no waiting order, and somebody waits for something else
      if (!target && unmade) return t`料不对 · 长按${station.name}倒掉`;
      const [next] = target ? target.missing : (slot.match ? [] : slot.next);
      return next ? t('料不对') + then(next) : t`料齐了 · 先${station.heat ? station.cookVerb : station.serveVerb}`;
    }
    // the dish it is most likely meant for: one somebody waits for, if there is one
    const ordered = plan.uncovered.map((item) => data.RECIPES[item.recipe]).find((recipe) => recipes.includes(recipe));
    return t('顺序不对') + then((ordered ?? recipes[0]).steps[0]);
  }

  // A finished dish (or a kept one, or a drink about to be poured) that cannot be handed to anybody.
  function noTakerText(evt) {
    const slot = evt.kind === 'slot' ? lastState?.slots.find((candidate) => candidate.id === evt.id) : null;
    const dish = slot ? slot.dish ?? slot.match : lastState?.holds[evt.id];
    // its customer is still walking up to the counter
    if (dish && planKitchen(lastState).wanted.has(dish.key)) return lastState.boss?.phase === 'here' && BOSSES[lastState.boss.who].rules.steps ? t('他要照 1、2、3 上菜') : t('客人还没到 · 等一下');
    if (evt.reason === 'not-fresh') return t('他只吃刚起镬的');
    if (evt.kind === 'hold') return t('还没人点 · 长按可倒掉');
    // nobody is waiting for it and it cannot be kept either
    return lastState?.holds.length ? t('保温架满了 · 长按倒掉') : t('没人点这个 · 长按倒掉');
  }

  // Why a tap was refused and what to do instead, in the words of the station it happened at.
  function rejectText(evt) {
    if (evt.kind === 'ingredient') {
      if (evt.reason === 'no-slot') return noSlotText(evt.id);
      if (evt.reason === 'not-used') return t`${stage ? shiftWord(stage) : ''}用不到这个`;
      return null;
    }
    if (evt.reason === 'no-taker' || evt.reason === 'not-fresh') return noTakerText(evt);
    if (evt.kind !== 'slot') return null;
    const station = data.STATIONS[stationTypeOf(String(evt.id))];
    switch (evt.reason) {
      case 'incomplete': {
        const slot = lastState?.slots.find((s) => s.id === evt.id);
        const missing = evt.missing ?? (slot ? missingForSlot(data, lastState, slot) : []);
        return missing.length ? t`还差：${missing.map((id) => ingredientName(data, id)).join(t('、'))}` : t('料还没下完');
      }
      case 'empty': return station ? t`${station.name}还是空的` : null;
      case 'cooking': return t('还没好');
      case 'cleaning': return station ? t`${station.name}还在清理` : null;
      default: return null;
    }
  }

  function event(evt, anchor) {
    if (extras) extras.event(evt, anchor, { float, banner: showBanner });
    switch (evt.type) {
      case 'customerPaid': {
        const key = `customer:${evt.pos}:body`;
        // whole coins, and all of them together what the board says
        const before = Math.round(paidSoFar); paidSoFar += evt.amount;
        float(key, anchor, 'tk-float--money', '+' + (LOOK_SHOWN ? Math.max(1, Math.round(paidSoFar) - before) : rm(evt.amount)));
        coinsFrom(key, anchor, evt.tip > 0 ? 7 : 5);
        if (evt.tip > 0 && !LOOK_SHOWN) float(key, anchor, 'tk-float--tip', t`小费 +${rm(evt.tip)}`);
        break;
      }
      case 'itemServed':
        if (evt.perfect) praise(/^hold:/.test(evt.from ?? '') ? evt.from : 'slot:' + evt.from, anchor, lastState?.combo ?? 0);
        break;
      case 'happening':
        if (happens) showBanner(happenBanner(happens), 'tk-banner--happen', HAPPEN_MS, null, anchor('customer:0').near ? anchor('edge').y - 64 : Math.max(size.top + 60, anchor('edge').y - 112));      // over the customers, under their cards
        break;
      case 'bossCome': {
        const { name, line } = BOSSES[evt.who];
        showBanner([h('small', null, t('大客人来了')), h('b', null, name), h('span', null, line)], 'tk-banner--boss', BOSS_BANNER_MS);
        break;
      }
      case 'bossRound':
        showBanner(t`第 ${evt.round + 1} 轮`, 'tk-banner--round', ROUND_BANNER_MS);
        break;
      case 'bossGlad':
        showBanner(t('吃得满意！'), 'tk-banner--glad', BOSS_BANNER_MS);
        break;
      case 'bossLeft':
        showBanner([t('不等了！'), evt.taken > 0 && h('b', null, `−${rm(evt.taken, 0)}`)], 'tk-banner--gone', BOSS_BANNER_MS);
        break;
      case 'bossChange':          // the card is written again
        if (slips[evt.pos]) slips[evt.pos].uid = null;
        float('customer:0', anchor, 'tk-float--lost', t('改单！'));
        break;
      case 'customerLost':
        float(`customer:${evt.pos}`, anchor, 'tk-float--lost', glyph('anger'), t('不等了！'));
        break;
      case 'burn': {
        const station = data.STATIONS[stationTypeOf(evt.slotId)];
        if (station) float('slot:' + evt.slotId, anchor, 'tk-float--burn', burnText(station));
        if (rings.has(evt.slotId)) shake(rings.get(evt.slotId).inner);
        break;
      }
      case 'rescue':
        float('slot:' + evt.slotId, anchor, 'tk-float--perfect', t('救回来了！'));
        break;
      case 'calm':
        float('slot:' + evt.slotId, anchor, 'tk-float--perfect', t`${evt.seconds} 秒不会焦`);
        break;
      case 'toHold':
        float('hold:' + evt.hold, anchor, 'tk-float--note', t('先放保温架'));
        break;
      case 'reject': {
        const text = rejectText(evt);
        if (evt.kind === 'slot' && rings.has(evt.id)) shake(rings.get(evt.id).inner);
        if (text) refuse(`${evt.kind}:${evt.id}`, anchor, text);
        break;
      }
      case 'heat':
        if (evt.delta > 0) bump(flame.svg);
        break;
      default:
        break;
    }
  }

  /* ------------------------------------------------------------------ frame */
  /**
   * @param {object} state    sim.state
   * @param {(key: string) => object} anchor
   * @param {{dump?: string|null, press?: {key: string, k: number}|null}} [extra]  from main.js:
   *   dump   id of a slot whose contents no waiting customer can use (it gets the 长按倒掉 pill)
   *   press  a finger is resting on the thing at anchor `key`; k = 0..1 of the long press
   */
  function frame(state, anchor, extra) {
    if (!lastState || state.time < lastTime) resetRun(state);
    lastState = state;
    lastAnchor = anchor;
    lastTime = state.time;
    if (!size) measure();
    const plan = planKitchen(state);
    frameTopbar(state);
    frameHeat(state);
    frameSigns(state, plan);
    frameRings(state, anchor, plan, extra?.dump ?? null);
    frameHolds(state, anchor, plan);
    frameGuide(state, plan);
    frameTrayTags(anchor);
    frameSlips(state, anchor, plan);
    frameBoss(state);
    if (happens) happenClock.frame(state, happens, anchor('edge'));
    mate.frame(state, anchor('edge'));
    framePress(extra?.press ?? null, anchor);
    if (extras) extras.frame(state, anchor);
    if (state.phase === 'ended' && !ended) {
      ended = true;
      root.classList.add('is-ended');
      showBanner(t('收档啦'), 'tk-banner--end', 0);
    }
  }

  // Positions of the HUD's own tutorial targets: the stage's anchor shape plus the size
  // of the part (w, h), so the tutorial can light the whole thing.
  function anchorOf(key) {
    if (key.startsWith('hud:slip:')) {
      const slip = slips[Number(key.slice(9))];
      if (!slip || root.hidden || slip.el.hidden) return null;
      const base = root.getBoundingClientRect(), box = slip.paper.getBoundingClientRect();
      return { x: box.left - base.left + box.width / 2, y: box.top - base.top + box.height / 2, w: box.width, h: box.height, s: 1, visible: true };
    }
    if (extras && (key.startsWith('hud:skill:') || key === 'hud:packet')) return extras.anchorOf(key);
    if (!hudAnchors) {
      const base = root.getBoundingClientRect();
      const centre = (el) => {
        const box = el.getBoundingClientRect();
        return { x: box.left - base.left + box.width / 2, y: box.top - base.top + box.height / 2, w: box.width, h: box.height, s: 1, visible: !root.hidden };
      };
      hudAnchors = { 'hud:money': centre(moneyBox), 'hud:heat': centre(heatBox) };
    }
    return hudAnchors[key] ?? null;
  }

  /**
   * Called when a level starts: the next frame() rebuilds everything for the new run.
   * @param {object} stageDef  the venue being played; its wording is used in the HUD's messages
   * @param {object} levelDef  the level; its dishes and requests decide what a refused tap is told
   * @param {object|null} play  the `powers` of the run, null when it has none
   * @param {string[]} sheets  the dishes the player has a 小抄 for
   * @param {boolean} pictures  the picture kitchen is behind the overlay
   */
  function start(stageDef, levelDef, play = null, sheets = [], pictures = false) {
    guided = sheets;
    guideSig = focusKey = '';
    numbered = false;
    if (extras) extras.start(play, root);
    stage = stageDef;
    flat = pictures;
    level = levelDef;
    happens = play?.happening ?? null;
    happenClock.el.hidden = true;
    mate.start();
    lastState = null;
    hudAnchors = null;
    size = null;
  }

  // the arranging board marks trays of its own: afterwards the numbers are put back
  const markForBoard = (steps) => { boardOpen = !!steps; markTrays(steps); guideSig = null; numbered = false; };
  return { el: root, start, frame, event, anchorOf, markTrays: markForBoard, get numbered() { return numbered; } };
}
