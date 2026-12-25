// The in-level HUD: top bar (镬气 meter, money, customers, pause), order chits, cooking
// rings, 保温架 labels and floating feedback. Everything is rebuilt from sim.state each
// frame, but DOM writes only happen when a value actually changed, and anything that
// follows a 3D anchor moves with a transform (no layout work per frame).
import { h, glyph, rm, clamp } from './dom.js';
import { modLabels, ingredientName, ingredientIcon, progressByItem, missingForSlot } from './dishes.js';
import { slipPaper, ringNode, ringOffset, flameMeter, burnText } from './hudparts.js';
import { shiftWord } from './venues.js';

const GOAL_BAR_SHARE = 0.9;                   // where the 3-star tick sits on the goal bar
const FLOAT_LIFE_MS = 1500;                   // matches the tk-float-rise animation
const FEVER_BANNER_MS = 1700;                 // matches the tk-banner animation
const HEAT_NAME = '镬气';
const SLIP_BOOST = 1.1;                       // order chits are drawn a little larger than the scene's scale: they are the text players read most
const SLIP_GAP = 3;                           // px kept between neighbouring chits
const SLIP_EDGE = 4;                          // and between a chit and the screen edge
const SLIP_MIN_FIT = 0.8;                     // chits shrink at most this far when a full row cannot fit
const SLIP_TAIL_INSET = 14;                   // the corner pointing at the customer stays this far inside the paper
const SLIP_CLEAR = 10;                        // px between the top bar and the top of a chit
// The pill over a slot that is being filled: fixed parts and per-icon width, in px at scale 1.
const PILL_FIXED = 25, PILL_PIP = 10, PILL_ICON = 24, MAX_NEXT_ICONS = 3;

// The top bar is laid out for a 390 x 760 px phone and grows with larger screens, so on a
// tablet it keeps its size next to the scene. Also used for the camera insets (ui.js).
const BAR_BASE_W = 390, BAR_BASE_H = 760, BAR_MAX_SCALE = 1.6;
export function hudScale(width, height) {
  return clamp(Math.min(width / BAR_BASE_W, height / BAR_BASE_H), 1, BAR_MAX_SCALE);
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// One-off shake that can be re-triggered at any time without touching classes or layout.
function shake(el) {
  if (reducedMotion.matches || !el.animate) return;
  el.animate(
    [{ translate: '0' }, { translate: '-6px 0' }, { translate: '6px 0' }, { translate: '-4px 0' }, { translate: '3px 0' }, { translate: '0' }],
    { duration: 320, easing: 'ease-out' });
}

function bump(el) {
  if (reducedMotion.matches || !el.animate) return;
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

const nothingShown = () => ({ money: -1, served: '', starsLit: -1, feverSecs: -1, combo: 0, goalScale: -1 });

/**
 * @param {{ data: object, icons: object, on: object, hintsOn: () => boolean }} ctx
 */
export function createHud({ data, icons, on, hintsOn }) {
  /* ---------------------------------------------------------------- top bar */
  // 镬气 lives in the bar's left corner: the one place that never covers a customer, an
  // order chit, a station or the plates waiting on the pass. Its text block shows the
  // meter's name (or the 镬气全开 countdown) and, under it, the run of perfect serves.
  const flame = flameMeter('hud');
  const heatLabel = h('span', { class: 'tk-heat__label' }, HEAT_NAME);
  const comboBox = h('span', { class: 'tk-heat__combo', hidden: true });
  const heatBox = h('div', { class: 'tk-heat', role: 'img', 'aria-label': HEAT_NAME },
    flame.svg, h('div', { class: 'tk-heat__text' }, heatLabel, comboBox));

  const moneyValue = h('span', { class: 'tk-money__val' }, '0.00');
  const goalFill = h('i', { class: 'tk-goal__fill' });
  const goalTicks = [0, 1, 2].map(() => h('i', { class: 'tk-goal__tick' }, glyph('star')));
  const moneyBox = h('div', { class: 'tk-money' },
    h('div', { class: 'tk-money__row' }, h('span', { class: 'tk-money__cur' }, data.CURRENCY), moneyValue),
    h('div', { class: 'tk-goal' }, h('div', { class: 'tk-goal__track' }, goalFill), goalTicks));
  const servedValue = h('span', { class: 'tk-served__val' }, '0/0');
  const topbar = h('div', { class: 'tk-topbar' },
    heatBox,
    moneyBox,
    h('div', { class: 'tk-served', 'aria-label': '已上菜的客人' }, glyph('people'), servedValue),
    h('button', { class: 'tk-iconbtn tk-on', type: 'button', 'aria-label': '暂停', onclick: () => on.pause() }, glyph('pause')));

  /* ----------------------------------------------------------------- layers */
  const ringLayer = h('div', { class: 'tk-layer' });
  const holdLayer = h('div', { class: 'tk-layer' });
  const slipLayer = h('div', { class: 'tk-layer' });
  const floatLayer = h('div', { class: 'tk-layer' });
  const feverEdge = h('div', { class: 'tk-fever-edge' });
  const bannerBox = h('div', { class: 'tk-banner-box' });
  const root = h('div', { class: 'tk-hud', hidden: true },
    feverEdge, ringLayer, holdLayer, slipLayer, topbar, floatLayer, bannerBox);

  /* ------------------------------------------------------------------ state */
  let stage = null;              // the StageDef of the level being played (for its wording)
  let lastState = null;          // the sim state seen last frame; null = a new run starts with the next frame
  let lastTime = 0;              // its time, to notice a restarted sim (time jumps back)
  let size = null;               // { w, h, top } of the HUD; null = measure on the next frame
  let hudAnchors = null;         // cached positions of 'hud:money' / 'hud:heat'
  let shown = nothingShown();    // what the DOM currently displays, to skip writes that change nothing
  let feverOn = false, feverMax = 0, ended = false;
  let hintsShown = null, hintSig = '';
  const slips = [];              // per counter position
  let rings = new Map();         // slot id -> ring record
  const holds = [];              // per 保温架 place
  const floatStacks = new Map(); // anchor key -> { until, n } so texts at one spot do not overlap

  new ResizeObserver(() => { size = null; hudAnchors = null; }).observe(root);

  function measure() {
    const box = root.getBoundingClientRect();
    root.style.setProperty('--tk-hud-k', String(hudScale(box.width, box.height)));
    size = { w: box.width, h: box.height, top: topbar.getBoundingClientRect().bottom - box.top };
  }

  function resetRun(state) {
    shown = nothingShown();
    feverOn = false; feverMax = 0; ended = false; hintSig = '';
    root.classList.remove('is-fever', 'is-ended');
    heatLabel.textContent = HEAT_NAME;
    comboBox.hidden = true;
    ringLayer.replaceChildren(); holdLayer.replaceChildren(); slipLayer.replaceChildren();
    floatLayer.replaceChildren(); bannerBox.replaceChildren();
    rings = new Map(); slips.length = 0; holds.length = 0; floatStacks.clear();
    const [, , top] = state.goal;
    goalTicks.forEach((tick, i) => { tick.style.left = (state.goal[i] / top) * GOAL_BAR_SHARE * 100 + '%'; });
  }

  /* --------------------------------------------------------------- top bar */
  function frameTopbar(state) {
    if (state.money !== shown.money) {
      if (shown.money >= 0 && state.money > shown.money) bump(moneyValue);
      shown.money = state.money;
      moneyValue.textContent = state.money.toFixed(2);
      const scale = clamp((state.money / state.goal[2]) * GOAL_BAR_SHARE, 0, 1);
      if (scale !== shown.goalScale) { shown.goalScale = scale; goalFill.style.transform = `scaleX(${scale})`; }
      const lit = state.goal.filter((g) => state.money >= g).length;
      if (lit !== shown.starsLit) {
        goalTicks.forEach((tick, i) => {
          const isLit = i < lit;
          if (isLit && !tick.classList.contains('is-lit') && shown.starsLit >= 0) bump(tick);
          tick.classList.toggle('is-lit', isLit);
        });
        shown.starsLit = lit;
      }
    }
    const served = `${state.served}/${state.customersTotal}`;
    if (served !== shown.served) { shown.served = served; servedValue.textContent = served; }
  }

  /* ----------------------------------------------------------- 镬气 / fever */
  function frameHeat(state) {
    const fever = state.fever > 0;
    if (fever !== feverOn) {
      feverOn = fever;
      root.classList.toggle('is-fever', fever);
      if (fever) {
        feverMax = state.fever;
        showBanner(`${HEAT_NAME}全开!`, 'tk-banner--fever', FEVER_BANNER_MS);
      } else {
        heatLabel.textContent = HEAT_NAME;
        shown.feverSecs = -1;
      }
    }
    let level = state.heat;
    if (fever) {
      // During fever the flame becomes the countdown: it drains as the seconds run out.
      feverMax = Math.max(feverMax, state.fever);
      level = state.fever / feverMax;
      const secs = Math.ceil(state.fever);
      if (secs !== shown.feverSecs) { shown.feverSecs = secs; heatLabel.textContent = `全开 ${secs}`; }
    }
    flame.fillTo(level);

    const combo = state.combo >= 2 ? state.combo : 0;
    if (combo !== shown.combo) {
      shown.combo = combo;
      comboBox.hidden = !combo;
      if (combo) { comboBox.textContent = `${combo}连击`; bump(comboBox); }
    }
  }

  function showBanner(text, cls, lifeMs) {
    const banner = h('div', { class: `tk-banner ${cls}` }, text);
    bannerBox.append(banner);
    if (lifeMs) setTimeout(() => banner.remove(), lifeMs);
  }

  /* ------------------------------------------------------------ order chits */
  function buildSlip(customer) {
    const { paper, items, patienceFill, width } = slipPaper(data, icons, customer.items, customer.pos % 3);
    const el = h('div', { class: 'tk-slip' }, paper);
    slipLayer.append(el);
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

  function frameSlips(state, anchor) {
    const hints = hintsOn();
    if (hints !== hintsShown) {
      hintsShown = hints;
      slipLayer.classList.toggle('is-hintless', !hints);
      for (const slip of slips) if (slip) slip.height = 0;   // chits change height with the hint row
      hintSig = '';                                          // and the ticks are worked out afresh
    }
    let progress = null;
    if (hints) {
      const sig = hintSignature(state);
      if (sig !== hintSig) { hintSig = sig; progress = progressByItem(data, state); }
    }

    const row = [];                // the chits on screen this frame
    for (let pos = 0; pos < state.customers.length; pos++) {
      const customer = state.customers[pos];
      let slip = slips[pos];
      if (slip && (!customer || customer.uid !== slip.uid)) { slip.el.remove(); slip = slips[pos] = null; }
      if (!customer) continue;
      if (!slip) slip = slips[pos] = buildSlip(customer);

      slip.items.forEach((rec, index) => {
        const item = customer.items[index];
        if (item.served !== rec.served) { rec.served = item.served; rec.el.classList.toggle('is-served', rec.served); }
        if (progress) tickHints(rec, item, progress.get(`${customer.uid}:${index}`) ?? []);
      });

      const leaving = customer.state === 'leaving';
      if (leaving !== slip.gone) { slip.gone = leaving; slip.el.classList.toggle('is-gone', leaving); }

      if (Math.abs(customer.patience - slip.patience) > 0.004) {
        slip.patience = customer.patience;
        slip.patienceFill.style.transform = `scaleX(${clamp(customer.patience, 0, 1)})`;
        const mood = customer.patience > 0.5 ? 'ok' : customer.patience > 0.22 ? 'warn' : 'low';
        if (mood !== slip.mood) { slip.mood = mood; slip.paper.dataset.mood = mood; }
      }

      const a = anchor('customer:' + pos);
      setShown(slip, a.visible);
      if (!a.visible) continue;
      if (!slip.height) slip.height = slip.paper.offsetHeight;   // one layout read per new chit
      const s = scaleOf(a) * SLIP_BOOST;
      row.push({ slip, a, s, x: a.x, half: slip.width * s / 2 });
    }

    // Each chit wants to hang right above its customer; where two would overlap (a
    // two-dish chit is wider than the gap between customers) they move apart, and each
    // keeps pointing at its own customer.
    const fit = spreadRow(row, size.w);
    for (const { slip, a, s, x } of row) {
      const scale = Math.round(s * fit * 1000) / 1000;
      const reach = (slip.width / 2 - SLIP_TAIL_INSET) * scale;
      const tailX = clamp(a.x, x - reach, x + reach);
      const y = Math.max(a.y, size.top + SLIP_CLEAR + slip.height * scale);  // never slide under the top bar
      place(slip, tailX, y, scale);
      shiftPaper(slip, (x - tailX) / scale);
    }
  }

  function tickHints(rec, item, have) {
    const sig = have.join() + item.served;
    if (sig === rec.tickSig) return;
    rec.tickSig = sig;
    const left = have.slice();
    let nextFound = item.served;
    for (const hint of rec.hints) {
      const at = left.indexOf(hint.id);
      if (at >= 0) left.splice(at, 1);
      const ticked = at >= 0;
      if (ticked !== hint.ticked) { hint.ticked = ticked; hint.el.classList.toggle('is-in', ticked); }
      // the first ingredient still missing is the one to put in now: it lights up
      const next = !ticked && !nextFound;
      if (next) nextFound = true;
      if (next !== hint.next) { hint.next = next; hint.el.classList.toggle('is-next', next); }
    }
  }

  // Everything the hint ticks depend on, as one cheap string: recomputing the matching
  // only when this changes keeps the per-frame cost flat.
  function hintSignature(state) {
    let sig = '';
    for (const slot of state.slots) sig += slot.state + ':' + slot.contents.join() + (slot.dish ? '=' + slot.dish.key : '') + '|';
    for (const held of state.holds) sig += (held ? held.key : '') + '|';
    for (const customer of state.customers) {
      if (!customer) { sig += '-|'; continue; }
      sig += customer.uid + customer.state;
      for (const item of customer.items) sig += item.served ? '1' : '0';
      sig += '|';
    }
    return sig;
  }

  /* ---------------------------------------------------------- cooking rings */
  function buildRing(slot) {
    const station = data.STATIONS[slot.station];
    const parts = ringNode(station);
    const el = h('div', { class: 'tk-ring' }, parts.inner);
    ringLayer.append(el);
    return {
      ...parts, el, shown: true, heat: station.heat,
      view: '', pipSig: '', nextSig: '', offset: -1, phase: '',
      // Share of the done window that still counts as perfect. Starts from the data table and
      // is corrected the first time the sim's own `perfect` flag drops (upgrades stretch the window).
      perfectShare: station.heat ? station.perfectWindow / station.doneWindow : 1,
      sawPerfect: false,
    };
  }

  function setArc(ring, fraction) {
    const offset = ringOffset(fraction);
    if (offset !== ring.offset) { ring.offset = offset; ring.arc.setAttribute('stroke-dashoffset', offset); }
  }

  // `room`: px (at scale 1) to the nearest neighbouring slot, which the pill must not exceed.
  function frameRing(ring, slot, room) {
    // A station that does not cook only ever asks for its finished drink to be served,
    // also in the moment between the tap and the last ingredient settling.
    const ready = slot.state === 'building' && (slot.match != null || (!ring.heat && slot.dish != null));
    const view = ready ? 'ready' : slot.state;
    if (view !== ring.view) {
      ring.view = view;
      ring.inner.dataset.view = view;
      ring.prompt.textContent = ring.prompts[view] ?? '';
      ring.sawPerfect = false;
      if (view !== 'done') setPhase(ring, '');
    }

    if (slot.state === 'building') {
      const pipCount = slot.contents.length + slot.pending.length;
      const pipSig = slot.contents.length + '+' + slot.pending.length;
      if (pipSig !== ring.pipSig) {
        ring.pipSig = pipSig;
        ring.pips.replaceChildren(
          ...slot.contents.map(() => h('i', { class: 'tk-pip' })),
          ...slot.pending.map(() => h('i', { class: 'tk-pip is-pending' })));
      }
      const iconRoom = Math.floor((room - PILL_FIXED - pipCount * PILL_PIP) / PILL_ICON);
      const next = slot.next.slice(0, clamp(iconRoom, 1, MAX_NEXT_ICONS));
      const nextSig = next.join();
      if (nextSig !== ring.nextSig) {
        ring.nextSig = nextSig;
        ring.nextBox.replaceChildren(...next.map((id) => ingredientIcon(data, icons, id)));
      }
    } else if (!ring.heat) {
      return;                      // nothing to time
    } else if (slot.state === 'cooking') {
      setArc(ring, slot.cookT);
    } else if (slot.state === 'done') {
      if (slot.perfect) {
        ring.sawPerfect = true;
        setPhase(ring, 'perfect');
        setArc(ring, 1 - slot.doneT / ring.perfectShare);
      } else {
        if (ring.sawPerfect) { ring.sawPerfect = false; ring.perfectShare = clamp(slot.doneT, 0.05, 0.9); }
        const left = 1 - (slot.doneT - ring.perfectShare) / (1 - ring.perfectShare);
        setPhase(ring, left < 0.4 ? 'danger' : 'late');
        setArc(ring, left);
      }
    }
  }

  function setPhase(ring, phase) {
    if (phase === ring.phase) return;
    ring.phase = phase;
    ring.inner.dataset.phase = phase;
  }

  function frameRings(state, anchor) {
    const spots = state.slots.map((slot) => anchor('slot:' + slot.id));
    state.slots.forEach((slot, i) => {
      let ring = rings.get(slot.id);
      if (!ring) rings.set(slot.id, ring = buildRing(slot));
      const a = spots[i];
      const s = scaleOf(a);
      let room = Infinity;
      for (const other of spots) {
        if (other !== a && other.visible) room = Math.min(room, Math.abs(other.x - a.x) / s);
      }
      frameRing(ring, slot, room);
      setShown(ring, a.visible && slot.state !== 'empty');
      if (ring.shown) place(ring, a.x, a.y, s);
    });
  }

  /* ---------------------------------------------------------------- 保温架 */
  function frameHolds(state, anchor) {
    for (let i = 0; i < state.holds.length; i++) {
      const held = state.holds[i];
      let rec = holds[i];
      if (!rec) {
        rec = holds[i] = { el: h('div', { class: 'tk-hold', hidden: true }, h('div', { class: 'tk-hold__label' })), key: '', shown: false };
        holdLayer.append(rec.el);
      }
      const key = held ? held.key : '';
      if (key !== rec.key) {
        rec.key = key;
        if (held) {
          rec.el.firstChild.replaceChildren(
            h('span', { class: 'tk-hold__name' }, data.RECIPES[held.recipe].name),
            ...modLabels(data, held).map((label) => h('span', { class: 'tk-stamp tk-stamp--small' }, label)));
        }
      }
      const a = anchor('hold:' + i);
      setShown(rec, !!held && a.visible);
      if (rec.shown) place(rec, a.x, a.y, scaleOf(a));
    }
  }

  /* ----------------------------------------------------- floating feedback */
  // Texts at the same anchor within a short time stack upward instead of overlapping.
  function stackOffset(key) {
    const now = performance.now();
    const stack = floatStacks.get(key);
    if (stack && stack.until > now) { stack.n += 1; stack.until = now + 700; return stack.n * 30; }
    floatStacks.set(key, { until: now + 700, n: 0 });
    return 0;
  }

  function float(key, anchor, cls, ...content) {
    const a = anchor(key);
    if (!a.visible || !size) return;
    const el = h('div', { class: 'tk-float' }, h('div', { class: `tk-float__in ${cls}` }, content));
    floatLayer.append(el);
    // Texts never get smaller than on a phone, and grow with the scene on larger screens.
    const s = Math.max(1, scaleOf(a));
    // One layout read per text (texts are rare, unlike frames) keeps long ones on screen.
    const half = el.firstChild.offsetWidth * s / 2 + 6;
    const x = clamp(a.x, half, size.w - half);
    const y = Math.max(a.y - stackOffset(key) * s, size.top + 30);
    el.style.transform = `translate3d(${x}px,${y}px,0) scale(${s})`;
    setTimeout(() => el.remove(), FLOAT_LIFE_MS);
  }

  // Why a tap was refused, in the words of the station it happened at.
  function rejectText(evt) {
    if (evt.kind === 'ingredient') {
      if (evt.reason === 'no-slot') return '现在不能下这个';
      if (evt.reason === 'not-used') return `${stage ? shiftWord(stage) : ''}用不到这个`;
      return null;
    }
    if (evt.reason === 'no-taker') return '没有人点这个';
    if (evt.kind !== 'slot') return null;
    const station = data.STATIONS[stationTypeOf(String(evt.id))];
    switch (evt.reason) {
      case 'incomplete': {
        const slot = lastState?.slots.find((s) => s.id === evt.id);
        const missing = evt.missing ?? (slot ? missingForSlot(data, lastState, slot) : []);
        return missing.length ? '还差: ' + missing.map((id) => ingredientName(data, id)).join('、') : '料还没下完';
      }
      case 'empty': return station ? `${station.name}还是空的` : null;
      case 'cooking': return '还没好';
      case 'cleaning': return station ? `${station.name}还在清理` : null;
      default: return null;
    }
  }

  function event(evt, anchor) {
    switch (evt.type) {
      case 'customerPaid': {
        const key = `customer:${evt.pos}:body`;
        float(key, anchor, 'tk-float--money', '+' + rm(evt.amount));
        if (evt.tip > 0) float(key, anchor, 'tk-float--tip', '小费 +' + rm(evt.tip));
        break;
      }
      case 'itemServed':
        if (evt.perfect) float(`customer:${evt.pos}:body`, anchor, 'tk-float--perfect', '刚刚好!');
        break;
      case 'customerLost':
        float(`customer:${evt.pos}`, anchor, 'tk-float--lost', glyph('anger'), '不等了!');
        break;
      case 'burn': {
        const station = data.STATIONS[stationTypeOf(evt.slotId)];
        if (station) float('slot:' + evt.slotId, anchor, 'tk-float--burn', burnText(station));
        if (rings.has(evt.slotId)) shake(rings.get(evt.slotId).inner);
        break;
      }
      case 'toHold':
        float('hold:' + evt.hold, anchor, 'tk-float--note', '先放保温架');
        break;
      case 'reject': {
        const text = rejectText(evt);
        if (evt.kind === 'slot' && rings.has(evt.id)) shake(rings.get(evt.id).inner);
        if (text) float(`${evt.kind}:${evt.id}`, anchor, 'tk-float--reject', text);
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
  function frame(state, anchor) {
    if (!lastState || state.time < lastTime) resetRun(state);
    lastState = state;
    lastTime = state.time;
    if (!size) measure();
    frameTopbar(state);
    frameHeat(state);
    frameRings(state, anchor);
    frameHolds(state, anchor);
    frameSlips(state, anchor);
    if (state.phase === 'ended' && !ended) {
      ended = true;
      root.classList.add('is-ended');
      showBanner('收档啦', 'tk-banner--end', 0);
    }
  }

  // Positions of the HUD's own tutorial targets: the stage's anchor shape plus the size
  // of the part (w, h), so the tutorial can light the whole thing.
  function anchorOf(key) {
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
   */
  function start(stageDef) {
    stage = stageDef;
    lastState = null;
    hudAnchors = null;
    size = null;
  }

  return { el: root, start, frame, event, anchorOf };
}
