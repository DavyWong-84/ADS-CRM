// Step machine for guided levels. Contract: ./types.js ("tutorial.js"). Pure logic: it
// is told about sim events, taps and frames, and answers which step to show and which
// game action the player may take. The scripts live in data.js (TUTORIALS).

// Scripts may name the moment a dish reaches a customer 'serve'; the sim event for it
// is 'itemServed'.
const EVENT_NAMES = { serve: 'itemServed' };

// True when the event has the pattern's type and every other field of the pattern.
function matches(evt, pattern) {
  return Object.entries(pattern).every(([field, value]) =>
    evt[field] === (field === 'type' ? EVENT_NAMES[value] ?? value : value));
}

/**
 * @param {{flags?: object, steps: object[], after?: object}} script  a TUTORIALS entry
 * @param {{state: {flags: object}}} sim  the level being guided
 */
export function createTutorial(script, sim) {
  const { steps } = script;
  let index = 0;         // the step being shown or waited for; steps.length once finished
  let shown = false;     // false while that step still waits for its `waitFor` event
  let ticking = false;   // update() has been called at least once
  let quiet = false;     // a bubble was just tapped away (see onTap)

  const isDone = () => index >= steps.length;

  // While a step waits for its `waitFor` event the kitchen is closed (a sim flag, so it
  // holds whoever forwards the taps): a player who cooks ahead of the first bubble would
  // leave the guided steps asking for ingredients the wok can no longer take.
  // A step marked `free` waits with the kitchen open: its bubble comments on something
  // the player does (the first finished dish), so the player has to be able to do it.
  const waitsFreely = () => !isDone() && !shown && steps[index].free === true;
  function setShown(value) {
    shown = value;
    sim.state.flags.noActions = !shown && !waitsFreely();
  }

  function enterStep() {
    if (isDone()) Object.assign(sim.state.flags, script.after);
    else setShown(!steps[index].waitFor);
  }

  function onEvent(evt) {
    if (isDone()) return;
    const step = steps[index];
    if (!shown) {
      if (matches(evt, step.waitFor)) setShown(true);
    } else if (step.until !== 'tap' && matches(evt, step.until)) {
      index++;
      enterStep();
    }
  }

  // A tap anywhere on the screen. The same tap usually also lands on something in the
  // game, and must not act there as well: actions stay blocked until the next frame.
  // That only works for a caller that reports frames, hence `ticking`.
  function onTap() {
    if (isDone() || !shown || steps[index].until !== 'tap') return;
    index++;
    enterStep();
    quiet = ticking;
  }

  function allows({ kind, id }) {
    if (quiet) return false;
    if (isDone()) return true;
    if (!shown) return waitsFreely();   // the kitchen is closed, see setShown
    const { until, allow } = steps[index];
    if (allow === undefined) return until !== 'tap';
    return allow !== null && allow.kind === kind && allow.id === id;
  }

  /** 「跳过」: the lesson is over, the kitchen is his. */
  function skip() {
    index = steps.length;
    enterStep();
    sim.state.flags.noActions = false;
  }

  // Called once per frame; the machine needs the frame boundary, not the time.
  function update() {
    ticking = true;
    quiet = false;
  }

  Object.assign(sim.state.flags, script.flags);
  enterStep();

  return {
    get current() { return isDone() || !shown ? null : steps[index]; },
    get done() { return isDone(); },
    /** True once the player cooks unguided: the script is over, or waits with the kitchen open. */
    get open() { return isDone() || waitsFreely(); },
    onEvent,
    onTap,
    allows,
    update,
    skip,
    /** More than one bubble that is tapped away: it can be skipped. */
    long: steps.length > 1,
  };
}
