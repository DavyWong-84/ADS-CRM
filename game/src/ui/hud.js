// The in-level HUD: top bar, 镬气 meter, order chits, cooking rings, 保温架 labels and
// floating feedback. Everything is rebuilt from sim.state each frame, but DOM writes only
// happen when a value actually changed, and anything that follows a 3D anchor moves with a
// transform (no layout work per frame).
import { h, glyph, svgEl, rm, clamp } from './dom.js';
import { variantIngredients, modLabels, ingredientName, ingredientIcon, dishIcon, progressByItem, missingForSlot } from './dishes.js';

const RING_RADIUS = 40;                       // in the ring's 100 x 100 viewBox
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const FLAME_TOP = 3, FLAME_BOTTOM = 59;       // y extent of the flame path in its viewBox
const GOAL_BAR_SHARE = 0.9;                   // where the 3-star tick sits on the goal bar
const FLOAT_LIFE_MS = 1500;                   // matches the tk-float-rise animation
const FEVER_BANNER_MS = 1700;                 // matches the tk-banner animation
const MAX_NEXT_ICONS = 3;                    // more would push the pill off the screen edge
const HEAT_EDGE = 34;                         // closest the 镬气 meter's centre gets to the left edge
const HEAT_REACH = 124;                       // how far left of the first customer it stands on wide screens
const SLIP_BOOST = 1.1;                       // order chits are drawn a little larger than the scene's scale: they are the text players read most
const SLIP_WIDTH = 96;                        // order chit width at scale 1; keep in step with --tk-slip-w in ui.css

const REJECT_TEXT = {
  ingredient: { 'no-slot': '现在不能下这个', 'not-used': '今晚用不到这个' },
  slot: { empty: '镬里还没下料', cooking: '还没熟', 'no-taker': '没有人点这个', cleaning: '还在洗镬' },
  hold: { 'no-taker': '没有人点这个' },
};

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

const scaleOf = (a) => clamp(a.s ?? 1, 0.8, 1.6);

const nothingShown = () => ({ money: -1, served: '', starsLit: -1, heatY: -1, feverSecs: -1, combo: 0, goalScale: -1 });

/**
 * @param {{ data: object, icons: object, on: object, hintsOn: () => boolean }} ctx
 */
export function createHud({ data, icons, on, hintsOn }) {
  /* ---------------------------------------------------------------- top bar */
  const moneyValue = h('span', { class: 'tk-money__val' }, '0.00');
  const goalFill = h('i', { class: 'tk-goal__fill' });
  const goalTicks = [0, 1, 2].map(() => h('i', { class: 'tk-goal__tick' }, glyph('star')));
  const moneyBox = h('div', { class: 'tk-money' },
    h('div', { class: 'tk-money__row' }, h('span', { class: 'tk-money__cur' }, data.CURRENCY), moneyValue),
    h('div', { class: 'tk-goal' }, h('div', { class: 'tk-goal__track' }, goalFill), goalTicks));
  const servedValue = h('span', { class: 'tk-served__val' }, '0/0');
  const topbar = h('div', { class: 'tk-topbar' },
    moneyBox,
    h('div', { class: 'tk-served', 'aria-label': '已上菜的客人' }, glyph('people'), servedValue),
    h('button', { class: 'tk-iconbtn tk-on', type: 'button', 'aria-label': '暂停', onclick: () => on.pause() }, glyph('pause')));

  /* ------------------------------------------------------------- 镬气 meter */
  const flamePath = 'M22 3c2.5 8 7 11 11 17 3 4.5 6 9 6 16.5C39 49 31.5 59 22 59S5 49 5 36.5c0-6 2.5-9.5 4.5-14 1.5 3.5 3 5.5 5.5 6.5-1-8 2-17 7-26z';
  const flameFill = svgEl('rect', { class: 'tk-heat__fill', x: 0, y: FLAME_BOTTOM, width: 44, height: 62, 'clip-path': 'url(#tk-flame-clip)' });
  const flameSvg = svgEl('svg', { class: 'tk-heat__flame', viewBox: '0 0 44 62', 'aria-hidden': 'true' });
  const clip = svgEl('clipPath', { id: 'tk-flame-clip' });
  clip.append(svgEl('path', { d: flamePath }));
  // hot at the tip: the fill runs yellow -> amber -> red from the bottom up
  const grad = svgEl('linearGradient', { id: 'tk-flame-grad', gradientUnits: 'userSpaceOnUse', x1: 0, y1: FLAME_BOTTOM, x2: 0, y2: FLAME_TOP });
  grad.append(svgEl('stop', { offset: 0, 'stop-color': '#FFC832' }), svgEl('stop', { offset: 0.55, 'stop-color': '#FF9F1C' }), svgEl('stop', { offset: 1, 'stop-color': '#E5342B' }));
  flameSvg.append(clip, grad, svgEl('path', { class: 'tk-heat__back', d: flamePath }), flameFill, svgEl('path', { class: 'tk-heat__rim', d: flamePath }));
  const heatLabel = h('div', { class: 'tk-heat__label' }, '镬气');
  const comboBox = h('div', { class: 'tk-combo', hidden: true });
  const heatBox = h('div', { class: 'tk-heat' }, flameSvg, heatLabel, comboBox);
  const heat = { el: heatBox };  // moved like the other anchored parts, see frameHeat

  /* ----------------------------------------------------------------- layers */
  const ringLayer = h('div', { class: 'tk-layer' });
  const holdLayer = h('div', { class: 'tk-layer' });
  const slipLayer = h('div', { class: 'tk-layer' });
  const floatLayer = h('div', { class: 'tk-layer' });
  const feverEdge = h('div', { class: 'tk-fever-edge' });
  const bannerBox = h('div', { class: 'tk-banner-box' });
  const root = h('div', { class: 'tk-hud', hidden: true },
    feverEdge, ringLayer, holdLayer, slipLayer, topbar, heatBox, floatLayer, bannerBox);

  /* ------------------------------------------------------------------ state */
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
    size = { w: box.width, h: box.height, top: topbar.getBoundingClientRect().bottom - box.top };
  }

  function resetRun(state) {
    shown = nothingShown();
    feverOn = false; feverMax = 0; ended = false; hintSig = '';
    root.classList.remove('is-fever', 'is-ended');
    heatLabel.textContent = '镬气';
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
  function frameHeat(state, anchor) {
    // The meter stands on the left edge beside the first customer: the one strip of the
    // picture that neither the order chits nor the counter need.
    const beside = anchor('customer:0:body');
    if (beside.visible) {
      const s = scaleOf(beside);
      const before = heat.y;
      place(heat, Math.max(HEAT_EDGE, beside.x - HEAT_REACH * s), beside.y, s);
      if (heat.y !== before) hudAnchors = null;
    }

    const fever = state.fever > 0;
    if (fever !== feverOn) {
      feverOn = fever;
      root.classList.toggle('is-fever', fever);
      if (fever) {
        feverMax = state.fever;
        showBanner('镬气全开!', 'tk-banner--fever', FEVER_BANNER_MS);
      } else {
        heatLabel.textContent = '镬气';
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
    const y = Math.round((FLAME_BOTTOM - (FLAME_BOTTOM - FLAME_TOP) * clamp(level, 0, 1)) * 4) / 4;
    if (y !== shown.heatY) { shown.heatY = y; flameFill.setAttribute('y', y); }

    const combo = state.combo >= 2 ? state.combo : 0;
    if (combo !== shown.combo) {
      shown.combo = combo;
      comboBox.hidden = !combo;
      if (combo) { comboBox.textContent = `连击 ×${combo}`; bump(comboBox); }
    }
  }

  function showBanner(text, cls, lifeMs) {
    const banner = h('div', { class: `tk-banner ${cls}` }, text);
    bannerBox.append(banner);
    if (lifeMs) setTimeout(() => banner.remove(), lifeMs);
  }

  /* ------------------------------------------------------------ order chits */
  function buildSlip(customer) {
    const items = customer.items.map((item) => {
      const hints = variantIngredients(data, item).map((ing) => ({
        id: ing.id, ticked: false, next: false,
        el: h('span', { class: 'tk-hint' + (ing.extra ? ' is-extra' : '') }, ingredientIcon(data, icons, ing.id), h('i', { class: 'tk-hint__tick' }, glyph('check'))),
      }));
      const name = data.RECIPES[item.recipe].name;
      const el = h('div', { class: 'tk-item' },
        h('div', { class: 'tk-item__head' },
          dishIcon(data, icons, item),
          h('div', { class: 'tk-item__name' + (name.length > 3 ? ' is-long' : '') }, name)),
        item.mods.length > 0 && h('div', { class: 'tk-item__mods' }, modLabels(data, item).map((label) => h('span', { class: 'tk-stamp' }, label))),
        h('div', { class: 'tk-item__hints' }, hints.map((hint) => hint.el)),
        h('i', { class: 'tk-item__done' }, glyph('check')));
      return { el, hints, served: false, tickSig: null };
    });
    const patienceFill = h('i', { class: 'tk-patience__fill' });
    const paper = h('div', { class: `tk-slip__paper tk-slip__paper--${customer.pos % 3}` },
      h('i', { class: 'tk-slip__clip' }),
      items.map((it) => it.el),
      h('div', { class: 'tk-patience' }, patienceFill));
    const el = h('div', { class: 'tk-slip' }, paper);
    slipLayer.append(el);
    return { el, paper, items, patienceFill, uid: customer.uid, height: 0, patience: -1, mood: '', gone: false, shown: true };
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
      const halfWidth = SLIP_WIDTH * s / 2;
      const x = clamp(a.x, halfWidth + 4, size.w - halfWidth - 4);
      const y = Math.max(a.y, size.top + 10 + slip.height * s);  // never slide under the top bar
      place(slip, x, y, s);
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
    const arc = svgEl('circle', { class: 'tk-ring__arc', cx: 50, cy: 50, r: RING_RADIUS, 'stroke-dasharray': RING_LENGTH, 'stroke-dashoffset': RING_LENGTH });
    const svg = svgEl('svg', { class: 'tk-ring__svg', viewBox: '0 0 100 100', 'aria-hidden': 'true' });
    svg.append(svgEl('circle', { class: 'tk-ring__track', cx: 50, cy: 50, r: RING_RADIUS }), arc);
    const pips = h('div', { class: 'tk-ring__pips' });
    const nextBox = h('div', { class: 'tk-ring__next' });
    const prompt = h('div', { class: 'tk-ring__prompt' });
    const inner = h('div', { class: 'tk-ring__inner' },
      svg, h('div', { class: 'tk-ring__build' }, pips, nextBox), prompt, h('i', { class: 'tk-ring__spin' }));
    const el = h('div', { class: 'tk-ring' }, inner);
    ringLayer.append(el);
    return {
      el, inner, arc, pips, nextBox, prompt, shown: true,
      prompts: { ready: station.heat ? station.cookVerb : station.serveVerb, done: station.serveVerb, burnt: '倒掉' },
      view: '', pipSig: '', nextSig: '', offset: -1, phase: '',
      // Share of the done window that still counts as perfect. Starts from the data table and
      // is corrected the first time the sim's own `perfect` flag drops (upgrades stretch the window).
      perfectShare: station.heat ? station.perfectWindow / station.doneWindow : 1,
      sawPerfect: false,
    };
  }

  function setArc(ring, fraction) {
    const offset = Math.round(RING_LENGTH * (1 - clamp(fraction, 0, 1)) * 2) / 2;
    if (offset !== ring.offset) { ring.offset = offset; ring.arc.setAttribute('stroke-dashoffset', offset); }
  }

  function frameRing(ring, slot) {
    const ready = slot.state === 'building' && slot.match != null;
    const view = ready ? 'ready' : slot.state;
    if (view !== ring.view) {
      ring.view = view;
      ring.inner.dataset.view = view;
      ring.prompt.textContent = ring.prompts[view] ?? '';
      ring.sawPerfect = false;
      if (view !== 'done') setPhase(ring, '');
    }

    if (slot.state === 'building') {
      const pipSig = slot.contents.length + '+' + slot.pending.length;
      if (pipSig !== ring.pipSig) {
        ring.pipSig = pipSig;
        ring.pips.replaceChildren(
          ...slot.contents.map(() => h('i', { class: 'tk-pip' })),
          ...slot.pending.map(() => h('i', { class: 'tk-pip is-pending' })));
      }
      const nextSig = slot.next.join();
      if (nextSig !== ring.nextSig) {
        ring.nextSig = nextSig;
        ring.nextBox.replaceChildren(...slot.next.slice(0, MAX_NEXT_ICONS).map((id) => ingredientIcon(data, icons, id)));
      }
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
    for (const slot of state.slots) {
      let ring = rings.get(slot.id);
      if (!ring) rings.set(slot.id, ring = buildRing(slot));
      frameRing(ring, slot);
      const a = anchor('slot:' + slot.id);
      setShown(ring, a.visible && slot.state !== 'empty');
      if (ring.shown) place(ring, a.x, a.y, scaleOf(a));
    }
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
    // One layout read per text (texts are rare, unlike frames) keeps long ones on screen.
    const half = el.firstChild.offsetWidth / 2 + 6;
    const x = clamp(a.x, half, size.w - half);
    const y = Math.max(a.y - stackOffset(key), size.top + 30);
    el.style.transform = `translate3d(${x}px,${y}px,0)`;
    setTimeout(() => el.remove(), FLOAT_LIFE_MS);
  }

  function rejectText(evt) {
    if (evt.kind === 'slot' && evt.reason === 'incomplete') {
      const slot = lastState?.slots.find((s) => s.id === evt.id);
      const missing = evt.missing ?? (slot ? missingForSlot(data, lastState, slot) : []);
      return missing.length ? '还差: ' + missing.map((id) => ingredientName(data, id)).join('、') : '料还没下完';
    }
    return REJECT_TEXT[evt.kind]?.[evt.reason] ?? null;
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
      case 'burn':
        float('slot:' + evt.slotId, anchor, 'tk-float--burn', '烧焦了!');
        if (rings.has(evt.slotId)) shake(rings.get(evt.slotId).inner);
        break;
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
        if (evt.delta > 0) bump(flameSvg);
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
    frameHeat(state, anchor);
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

  /** Called when a level starts: the next frame() rebuilds everything for the new run. */
  function start() {
    lastState = null;
    hudAnchors = null;
    size = null;
  }

  return { el: root, start, frame, event, anchorOf };
}
