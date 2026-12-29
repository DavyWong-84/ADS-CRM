// What a finger feels: whatever can be tapped goes down under it at once, comes up again with a little spring, and a few sparks
// fly where it was. A key that cannot be pressed shakes its head. One place for all pages, so that nothing is ever tapped in vain.
import { h, prefersLessMotion } from './dom.js';

const DOWN = { duration: 70, easing: 'ease-out', fill: 'forwards' }, SLIP_PX = 12, LEAST_DOWN_MS = 60, AFTER_MS = 40;
const TAPPED = 'button, [role="button"], [data-tap]', CELLS = '.mo-thing, .nm-one, .ne-one, .mo-days > li, .ny-days > li';
/** Large things go down less, small ones more: the way it looks to a finger is the same. */
const depth = ({ width, height }) => 1 - Math.min(.1, Math.max(.035, 7 / Math.max(width, height)));

export function createTouch({ root, sfx, knock = () => {}, quiet = () => false }) {
  const layer = h('div', { class: 'tk-touch', 'aria-hidden': 'true' }), adds = 'composite' in (window.KeyframeEffect?.prototype ?? {});
  root.append(layer);
  let held = null;
  const move = (el, frames, how) => el.animate(frames, { ...how, composite: adds ? 'add' : 'replace' });
  const still = () => prefersLessMotion() || !adds;

  function press(el, event) {
    const box = el.getBoundingClientRect();
    held = { el, box, at: performance.now(), x: event.clientX, y: event.clientY, id: event.pointerId, k: depth(box) };
    held.run = move(el, still() ? [{ filter: 'brightness(.92)' }] : [{ transform: `translateY(2px) scale(${held.k})`, filter: 'brightness(.94)' }], DOWN);
    knock(6);
  }
  function spring(el, k) {
    if (!still()) move(el, [{ transform: `scale(${k})` }, { transform: 'scale(1.045)', offset: .45 }, { transform: 'scale(.99)', offset: .75 }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  }
  /** Lets it go. tapped: false when the finger slid away or the page was pulled. */
  function release(tapped) {
    const was = held;
    held = null;
    if (!was) return;
    setTimeout(() => {
      was.run.cancel();
      if (!tapped) return;
      // the tap has most likely drawn the page anew: what now lies in the same place is what was pressed
      let el = was.el;
      if (!el.isConnected) {
        const { left, top, width, height } = was.box, now = document.elementFromPoint(left + width / 2, top + height / 2)?.closest(TAPPED), box = now && root.contains(now) && now.getBoundingClientRect();
        el = box && Math.abs(box.left - left) < 14 && Math.abs(box.top - top) < 14 && Math.abs(box.width - width) < 30 ? now : null;
      }
      if (el) spring(el, was.k);
    }, Math.max(AFTER_MS, LEAST_DOWN_MS - (performance.now() - was.at)));
  }
  function shake(el) {
    sfx('reject');
    knock([10, 40, 10]);
    if (!still()) move(el, [0, -5, 5, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 280, easing: 'ease-out' });
  }
  function sparks(x, y) {
    if (still() || layer.childElementCount > 4) return;
    const area = root.getBoundingClientRect(), box = h('i', { style: { left: `${x - area.left}px`, top: `${y - area.top}px` } }, h('u', null), Array.from({ length: 5 }, (_, i) => h('b', { style: { '--a': `${i * 72 + Math.random() * 30}deg` } })));
    layer.append(box);
    setTimeout(() => box.remove(), 420);
  }

  /** What was just taken leaves its place: the pictures that shone before the tap and are gone after it fly up and away; the place stays, empty. */
  function leaving() {
    const page = [...root.querySelectorAll('.nt')].reverse().find((one) => !one.hidden && one.querySelector(CELLS));
    if (!page || still()) return;
    const list = () => [...page.querySelectorAll(CELLS)], isTaken = (cell) => !!cell.closest('.is-taken'), before = list().map((cell) => ({ taken: isTaken(cell), pictures: [...cell.querySelectorAll('i > :is(img, svg), i > .tk-icon')].filter((one) => !one.closest('s')).slice(0, 4).map((one) => [one, one.getBoundingClientRect()]) }));
    setTimeout(() => {
      if (!page.isConnected || page.hidden) return;
      const area = root.getBoundingClientRect(), now = list();
      if (now.length !== before.length) return;
      let n = 0;
      now.forEach((cell, i) => {
        if (before[i].taken || !isTaken(cell)) return;
        for (const [one, box] of before[i].pictures) {
          if (!box.width || n > 11) continue;
          const copy = one.cloneNode(true);
          Object.assign(copy.style, { position: 'absolute', left: `${box.left - area.left}px`, top: `${box.top - area.top}px`, width: `${box.width}px`, height: `${box.height}px`, margin: 0 });
          layer.append(copy);
          copy.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-26px) scale(1.4)', opacity: 1, offset: 0.4 }, { transform: 'translateY(-150px) scale(.5)', opacity: 0 }], { duration: 620, delay: n++ * 55, easing: 'cubic-bezier(.3, .1, .5, 1)', fill: 'both' }).finished.then(() => copy.remove(), () => copy.remove());
        }
      });
    });
  }
  root.addEventListener('click', leaving, { capture: true, passive: true });

  window.addEventListener('pointerdown', (event) => {
    if (event.button > 0 || held || !root.contains(event.target)) return;
    const el = event.target.closest(TAPPED);
    if (!el || root.classList.contains('is-changing')) return;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') { shake(el); return; }
    press(el, event);
  }, { capture: true, passive: true });
  window.addEventListener('pointermove', (event) => { if (held && event.pointerId === held.id && Math.hypot(event.clientX - held.x, event.clientY - held.y) > SLIP_PX) release(false); }, { capture: true, passive: true });
  window.addEventListener('pointercancel', () => release(false), { capture: true, passive: true });
  window.addEventListener('pointerup', (event) => { if (held && event.pointerId === held.id) { if (!quiet()) sparks(event.clientX, event.clientY); release(true); } }, { capture: true, passive: true });
  return { shake };
}
