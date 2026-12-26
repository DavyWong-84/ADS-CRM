// A hand-made "busy moment" for pages that show the stage without running the game
// (the art-style sample). Returns a fake game state the stage can display.

const dish = (recipe, ...mods) => ({ recipe, mods: mods.sort(), key: [recipe, ...mods.sort()].join('+') });
const slot = (i, state, contents, extra) => ({
  id: 'wok' + i, station: 'wok', index: i, state, contents, pending: [], addT: 1, cookT: 0, doneT: 0,
  perfect: false, match: null, next: [], dish: null, cleanT: 0, ...extra,
});

// Three woks at different moments, three customers in different moods, one dish kept warm.
export function demoScene(stage, { served = true } = {}) {
  const state = {
    phase: 'running', time: 0, money: 0, goal: [0, 0, 0], heat: 0.4, fever: 0, combo: 0,
    customers: [null, null, null],
    slots: [
      slot(0, 'cooking', ['prawn', 'kwayteow', 'sprout', 'egg'], { cookT: 0.6 }),
      slot(1, 'done', ['prawn', 'yellowmee', 'darksoy'], { doneT: 0.15 }),
      slot(2, 'building', ['egg', 'oyster']),
    ],
    holds: [null],
    flags: {},
  };
  [['uncle', 0.9], ['auntie', 0.4], ['student', 0.12]].forEach(([type, patience], pos) => {
    const c = { uid: pos + 1, type, pos, state: 'waiting', angry: false, patience, items: [{ ...dish('ckt'), served: false }], paid: 0 };
    state.customers[pos] = c;
    stage.onEvent({ type: 'customerArrive', customer: c });
  });
  stage.onEvent({ type: 'toHold', slotId: 'wok0', hold: 0, dish: dish('carrotcake', 'black') });
  if (served) stage.onEvent({ type: 'itemServed', uid: 1, pos: 0, index: 0, dish: dish('ckt', 'egg'), perfect: true, from: 'wok1' });
  return state;
}

export const DEMO_LOADOUT = { slots: { wok: 3 }, holds: 1, cookMul: 1, doneWindowMul: 1, patienceMul: 1, tipMul: 1, priceAdd: {}, feverTime: 8 };
