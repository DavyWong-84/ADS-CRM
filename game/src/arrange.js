// Arranging the trays: the player puts the ingredients where their fingers want them. Two trays
// change places, either by dragging one onto the other or by tapping one and then the other.
// main.js hands every finger on the canvas to this while the kitchen stands still; the trays
// themselves are moved by the stage (stage.trays).

const DRAG_PX = 10;      // a finger that moves less than this has tapped

/**
 * @param {{trays: object, sound: (name: string) => void, onChange: (order: string[]) => void}} ctx
 */
export function createArranger({ trays, sound, onChange }) {
  let held = null;       // the tray under the finger: { id, pointer, x, y, moved, over, again }
  let chosen = null;     // a tray that was tapped and waits for the one to change places with

  function swap(a, b) {
    chosen = null;
    onChange(trays.swap(a, b));
    sound('serve');
  }

  return {
    down(e) {
      if (held) return;                                     // one finger at a time
      const id = trays.at(e.clientX, e.clientY);
      if (!id) { chosen = null; trays.settle(); return; }
      if (chosen && chosen !== id) { swap(chosen, id); return; }
      held = { id, pointer: e.pointerId, x: e.clientX, y: e.clientY, moved: false, over: null, again: chosen === id };
      chosen = null;
      trays.lift(id);
      sound('tap');
    },
    move(e) {
      if (!held || e.pointerId !== held.pointer) return;
      if (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) < DRAG_PX) return;
      held.moved = true;
      held.over = trays.drag(held.id, e.clientX, e.clientY);
    },
    /** `lost`: the finger was taken away by the phone, not lifted by the player. */
    up(e, lost = false) {
      if (!held || e.pointerId !== held.pointer) return;
      const { id, over, moved, again } = held;
      held = null;
      if (!lost && moved && over) swap(id, over);
      else if (!lost && !moved && !again) chosen = id;      // stays lifted until the next tap
      else trays.settle();
    },
    reset(order) {
      held = null; chosen = null;
      trays.setOrder(order);
      onChange(order);
      sound('toss');
    },
    stop() { held = null; chosen = null; trays.settle(true); },
  };
}
