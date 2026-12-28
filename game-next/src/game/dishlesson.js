// The first helping of a new dish, made together. The bubbles follow the kitchen's own hint
// (sim.hint), so they fit every venue and never ask for something the kitchen cannot take; nothing
// is forbidden meanwhile. Same shape as the step machine of tutorial.js, so the game drives both alike.
import { t } from '../lang/lang.js';

const MOST_SERVED = 3;     // the lesson ends here at the latest, whatever was cooked

/**
 * @param {{sim: object, data: object, recipe: string}} o  the level being played, the game's tables, the new dish
 */
export function createDishLesson({ sim, data, recipe }) {
  const name = data.RECIPES[recipe].name, flags = sim.state.flags;
  let phase = 'wait';      // wait (for the first customer) | hello | guide | done
  let served = 0, quiet = false, ticking = false, kept = null, seat = 0;      // seat: where the first customer sits

  const step = (id, text, target, more = {}) => (kept && kept.id === id ? kept : (kept = { id, text, target, until: { type: 'never' }, ...more }));
  const slotOf = (id) => sim.state.slots.find((slot) => slot.id === id);
  function guide() {
    const hint = sim.hint();
    if (hint && hint.kind === 'ingredient') return step('dish:add:' + hint.id, '', 'ingredient:' + hint.id);
    if (hint && hint.kind === 'slot') {
      const slot = slotOf(hint.id), station = data.STATIONS[slot.station];
      if (slot.state === 'done') return step('dish:serve:' + slot.id, t`好了！点一下，${station.serveVerb ?? t('上菜')}。`, 'slot:' + slot.id);
      return station.heat ? step('dish:cook:' + slot.id, t`料齐了！点一下，${station.cookVerb ?? t('开煮')}。`, 'slot:' + slot.id)
        : step('dish:out:' + slot.id, t('做好了！点一下，端给客人。'), 'slot:' + slot.id);
    }
    if (hint && hint.kind === 'hold') return step('dish:hold:' + hint.id, t('这一份在保温架上，点一下端给客人。'), 'hold:' + hint.id);
    const cooking = sim.state.slots.find((slot) => slot.state === 'cooking');
    return cooking ? step('dish:wait:' + cooking.id, '', 'slot:' + cooking.id, { allow: null }) : null;
  }
  const finish = () => { phase = 'done'; flags.noBurn = false; flags.noPatience = false; };

  // nobody loses patience and nothing burns while the dish is being learnt
  flags.noBurn = true;
  flags.noPatience = true;

  return {
    get current() {
      if (phase === 'hello') return step('dish:hello', t`新菜来了：「${name}」！第一份我带你做，照着亮着的那一样点就行。`, 'customer:' + seat, { until: 'tap' });
      if (phase === 'guide') return guide();
      return null;
    },
    get done() { return phase === 'done'; },
    get open() { return true; },
    onEvent(evt) {
      if (phase === 'wait' && evt.type === 'customerArrive') { phase = 'hello'; seat = evt.customer?.pos ?? 0; }
      else if (evt.type === 'itemServed' && (phase === 'guide' || phase === 'hello')) {
        served++;
        if (evt.dish.recipe === recipe || served >= MOST_SERVED) finish();   // no more words: the coins say it
      }
    },
    onTap() {
      if (phase !== 'hello') return;
      phase = 'guide';
      quiet = ticking;     // the tap that sends a bubble away does not also cook
    },
    allows: () => !quiet,
    skip: finish,
    long: true,
    update() { ticking = true; quiet = false; },
  };
}
