// Tutorial overlay: dims the screen around a soft spotlight on the step's target, points
// at it with a bouncing hand (when the step wants a tap there) and shows the step text in
// a speech bubble placed on the side of the target that has room. The whole layer ignores
// pointer events so a tap on the spotlighted thing still reaches the 3D scene; taps are
// observed on the window.
import { h, glyph, clamp, shake, prefersLessMotion } from './dom.js';
import { GAUGE } from './hudparts.js';
import { t } from '../lang/lang.js';

// Spotlight radius (CSS px at scale 1) by the kind of thing pointed at.
// The UI's own targets ('hud:*') come with a size and get a rounded window of that size instead.
const SPOT_RADIUS = { customer: 92, slot: 62, ingredient: 42, hold: 42 };
const HUD_SPOT_MARGIN = 8;
const HAND_SIZE = 46;
const EDGE = 12;               // minimum distance between the bubble and the screen edge
const MIN_READ_MS = 450;       // taps sooner than this after a step appears are ignored,
                               // so a quick double tap cannot skip a text unread
const FLASH_MS = 520;          // how long the spotlight lights up after a refused tap

/**
 * @param {{ on: object, hudAnchor: (key: string) => object|null }} ctx
 */
export function createCoach({ on, hudAnchor }) {
  const flash = h('i', { class: 'tk-coach__flash' });
  const hole = h('div', { class: 'tk-coach__hole' }, flash);
  // a step that speaks of two things (`also`) lights both: the dark is then one sheet with two windows cut out of it
  const dark = h('i', { class: 'tk-coach__dark' }), second = h('i', { class: 'tk-coach__second' });
  const hand = h('div', { class: 'tk-coach__hand' }, h('div', { class: 'tk-coach__finger' }, glyph('hand')));
  const text = h('p', { class: 'tk-coach__text' });
  const more = h('p', { class: 'tk-coach__more' }, t('点任意处继续'));
  const bubble = h('div', { class: 'tk-coach__bubble' }, h('span', { class: 'tk-coach__who' }, t('老头家')), text, more);
  const skip = h('button', { class: 'tk-coach__skip tk-on', type: 'button', onclick: () => on.tutorialSkip() }, t('跳过'));       // always at the same place, over every step
  const root = h('div', { class: 'tk-coach', hidden: true }, dark, hole, second, hand, bubble, skip);

  let stepId = null;
  let shownAt = 0;
  let box = null;                // { w, h, bubbleW, bubbleH }; null = measure on the next show()
  let last = '';                 // last written geometry, to skip identical frames

  new ResizeObserver(() => { box = null; }).observe(root);

  // A tap anywhere moves a "tap to continue" step on. A tap on one of the overlay's own
  // buttons (the pause button) has its own job and must not skip the text as well.
  function onPointerDown(e) {
    if (e.target instanceof Element && e.target.closest('.tk-root button')) return;
    if (performance.now() - shownAt >= MIN_READ_MS) on.tutorialTap();
  }

  /** `long`: a lesson of several steps, with 「跳过」. */
  function show(step, anchor, long = false) {
    if (step.id !== stepId) {
      if (stepId === null) window.addEventListener('pointerdown', onPointerDown, true);
      stepId = step.id;
      shownAt = performance.now();
      text.textContent = step.text ?? '';
      bubble.hidden = !step.text;          // a step without words: the hand and the light say it
      more.hidden = step.until !== 'tap';
      // a step the player can only wait through (allow: null) lights its target without
      // asking for a tap there
      hand.hidden = step.allow === null;
      skip.hidden = !long;
      root.hidden = false;
      box = null;
      last = '';
      // restart the entrance animation of the bubble for every step
      bubble.classList.remove('is-in');
      requestAnimationFrame(() => bubble.classList.add('is-in'));
    }
    if (!box) box = { w: root.clientWidth, h: root.clientHeight, bubbleW: bubble.offsetWidth, bubbleH: bubble.offsetHeight };

    const key = step.target;
    const target = key ? (key.startsWith('hud:') ? hudAnchor(key) : anchor(key)) : null;
    if (!target || !target.visible) { layoutPlain(); return; }

    const s = clamp(target.s ?? 1, 0.8, 1.6);
    const pan = GAUGE.shown && key.startsWith('slot:'), wide = pan ? Math.max(1, (target.k ?? 1) * 0.68) : 1;      // the light on a pan takes in its gauge
    const round = !target.w;                       // stage anchors are points, HUD parts are boxes
    const halfW = round ? SPOT_RADIUS[key.split(':')[0]] * s * wide : target.w / 2 + HUD_SPOT_MARGIN;
    const halfH = round ? halfW : target.h / 2 + HUD_SPOT_MARGIN;
    const below = target.y < box.h * 0.45;         // bubble goes below targets in the upper part
    const other = step.also ? hudAnchor(step.also) : null, two = !!other?.visible;
    const sig = `${Math.round(target.x)},${Math.round(target.y)},${Math.round(halfW)},${Math.round(halfH)}` + (two ? `,${Math.round(other.x)},${Math.round(other.y)},${Math.round(other.w)}` : '');
    if (sig === last) return;
    last = sig;

    root.classList.remove('is-plain');
    root.classList.toggle('is-two', two);
    if (two) {
      const w = other.w + 14, x = Math.max(3, other.x - w / 2), right = Math.min(box.w - 3, other.x + w / 2), top = other.y - other.h / 2 - 8, high = other.h + 16, r = 14, round_ = `a${r} ${r} 0 0 1`;
      second.style.cssText = `width:${right - x}px;height:${high}px;transform:translate3d(${x}px,${top}px,0)`;
      const card = `M${x + r} ${top}H${right - r}${round_} ${r} ${r}V${top + high - r}${round_} ${-r} ${r}H${x + r}${round_} ${-r} ${-r}V${top + r}${round_} ${r} ${-r}Z`;
      dark.style.clipPath = `path(evenodd, "M0 0H${box.w}V${box.h}H0Z M${target.x - halfW} ${target.y}a${halfW} ${halfH} 0 1 0 ${halfW * 2} 0a${halfW} ${halfH} 0 1 0 ${-halfW * 2} 0Z ${card}")`;
    }
    hole.style.width = halfW * 2 + 'px';
    hole.style.height = halfH * 2 + 'px';
    hole.style.borderRadius = round ? '50%' : '20px';
    hole.style.transform = `translate3d(${target.x - halfW}px,${target.y - halfH}px,0)`;

    const handY = pan ? target.y - HAND_SIZE * 0.7 : below ? target.y + halfH - 6 : target.y - halfH - HAND_SIZE + 6;
    hand.style.transform = `translate3d(${target.x - HAND_SIZE / 2}px,${handY}px,0)`;
    hand.classList.toggle('is-down', !below);

    const half = box.bubbleW / 2;
    const x = clamp(target.x, half + EDGE, box.w - half - EDGE);
    const wanted = pan ? target.y - halfH - box.bubbleH - 2 : below ? handY + HAND_SIZE + 10 : handY - 10 - box.bubbleH;
    const y = clamp(wanted, EDGE, box.h - box.bubbleH - EDGE);
    bubble.style.transform = `translate3d(${x - half}px,${y}px,0)`;
    bubble.style.setProperty('--tk-tail-x', clamp(target.x - (x - half), 26, box.bubbleW - 26) + 'px');
    bubble.dataset.tail = below && !pan ? 'up' : 'down';
  }

  // No target: an even dim and the bubble in the lower middle, clear of the customers.
  function layoutPlain() {
    if (last === 'plain') return;
    last = 'plain';
    root.classList.add('is-plain');
    bubble.style.transform = `translate3d(${(box.w - box.bubbleW) / 2}px,${Math.round(box.h * 0.56 - box.bubbleH / 2)}px,0)`;
    bubble.dataset.tail = 'none';
  }

  function hide() {
    if (stepId === null) return;
    stepId = null;
    root.hidden = true;
    window.removeEventListener('pointerdown', onPointerDown, true);
  }

  /**
   * The player tapped something the step does not allow: the bubble shakes and the
   * spotlight lights up, to pull the eye back to what the step asks for. With reduced
   * motion the bubble stays still. Does nothing while no step is showing.
   */
  function nudge() {
    if (stepId === null) return;
    shake(bubble);
    if (flash.animate) flash.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: prefersLessMotion() ? FLASH_MS * 1.5 : FLASH_MS });
  }

  return { el: root, show, hide, nudge };
}
