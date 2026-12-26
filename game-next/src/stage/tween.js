// Tiny animation scheduler for the 3D stage: time-boxed callbacks with easing.
// Deliberately minimal (no targets, no chaining): callers write the update function.

export const ease = {
  linear: (k) => k,
  out: (k) => 1 - (1 - k) * (1 - k) * (1 - k),
  in: (k) => k * k * k,
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  // overshoots a little before settling: things that "pop" into place
  back: (k) => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
  // 0 -> 1 -> 0: a single bump (squash, flash)
  bump: (k) => Math.sin(k * Math.PI),
};

export function createTweens() {
  let list = [];
  return {
    // update(e, k): e = eased progress, k = raw progress 0..1. done() runs once at the end.
    add({ dur, delay = 0, easing = ease.out, update, done }) {
      const tw = { t: -delay, dur: Math.max(1e-4, dur), easing, update, done, dead: false };
      list.push(tw);
      return tw;
    },
    cancel(tw) { if (tw) tw.dead = true; },
    update(dt) {
      // iterate over a snapshot: callbacks may add new tweens
      const now = list;
      for (const tw of now) {
        if (tw.dead) continue;
        tw.t += dt;
        if (tw.t < 0) continue;
        const k = Math.min(1, tw.t / tw.dur);
        if (tw.update) tw.update(tw.easing(k), k);
        if (k >= 1) { tw.dead = true; if (tw.done) tw.done(); }
      }
      if (list.some((tw) => tw.dead)) list = list.filter((tw) => !tw.dead);
    },
    clear() { for (const tw of list) tw.dead = true; list = []; },
    get count() { return list.length; },
  };
}
