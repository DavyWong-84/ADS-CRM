// Pretended hands for 外卖守店 (src/game/guard-run.js): used by simtest.cjs and guardfit.cjs.
const HANDS = { quick: 0.55, usual: 0.85, slow: 1.25, mash: 0.25 };

/** What a player thinks of a card. */
function worth(card, { state, boss }, roll) {
  const taken = state.cards[card.id] ?? 0;
  if (card.id === 'rep') return state.rep < state.full * 0.45 ? 9 : card.good;
  if (['calm', 'hot'].includes(card.id) && !boss) return 0;
  return card.good + (card.own !== undefined ? 0.4 : 0) - taken * 0.5 + roll() * 2;
}

/** Plays a run to its end. rules: guard-run.js and guard-data.js; how: { hands, seed, … what createGuard takes }. */
function playGuard({ run: { createGuard, dice }, data: { GUARD, KINDS, BOSS } }, { hands = 'usual', seed = 1, ...options }, look) {
  const guard = createGuard({ ...options, seed }), { state } = guard, roll = dice(seed * 31 + 7), pace = HANDS[hands], boss = options.stage % 5 === 0;
  let next = 0.5, held = null, peak = 0, seen = 0, ticks = 0;
  const dt = 0.05, isBoss = (one) => !!KINDS[one.kind].boss;
  while (!state.over && ticks < 40000) {
    const events = guard.step(dt);
    look?.(guard, events);
    ticks++;
    if (state.pick) { const best = state.pick.map((card, i) => [hands === 'mash' ? roll() : worth(card, { state, boss }, roll), i]).sort((a, b) => b[0] - a[0])[0][1]; guard.take(best); continue; }
    seen += state.orders.length; peak = Math.max(peak, state.orders.length);
    if ((next -= dt) > 0) continue;
    if (hands === 'mash') { next = pace * (0.8 + roll() * 0.4); guard.send(Math.floor(roll() * state.dishes.length)); continue; }
    if (!state.orders.length) continue;
    // the finger is still down on the dish the last one needs more of
    if (held !== null) { const more = guard.send(held); held = null; if (more.ok) { const one = state.orders.find(({ id }) => id === more.to); next = GUARD.hold; if (one && !isBoss(one) && one.need - one.coming > 0.02 && one.dish !== null) held = state.dishes.findIndex((_, i) => i === one.dish); continue; } }
    const slow = state.rain ? 1.05 : 1;
    if (state.rush >= state.rushNeed && state.orders.length >= 3) { guard.rush(); next = pace * slow; continue; }
    if (state.boost.wild && state.orders.length >= 8) { guard.wild(); next = 0.3; continue; }
    if (state.crazy > 0) { guard.send(0); next = GUARD.hold; continue; }
    const can = (one) => { const dish = state.dishes[one.dish]; return dish.stock > 0 && !(dish.seal > 0) && !(one.hidden > 0) && one.need - one.coming > 0.02 && !(isBoss(one) && one.coming > 0) && one.t > 0.4 && !(one.veil && one.t / one.W < 0.5); };
    const free = state.orders.filter(can).sort((a, b) => (a.W - a.t) - (b.W - b.t)), roar = free.find((one) => one.act?.roar && one.wait < BOSS.warn && one.since > 0.8);
    const one = roar ?? free[0];
    if (!one) continue;
    next = pace * slow * (0.8 + roll() * 0.4);
    const dish = roll() < 0.03 ? Math.floor(roll() * state.dishes.length) : one.dish, sent = guard.send(dish);
    if (sent.ok && !sent.wrong && !isBoss(one) && dish === one.dish && one.need - one.coming > 0.02) { held = dish; next = GUARD.hold; }
  }
  return { ...guard.result(), peak, seen: seen / ticks, trace: guard.trace, guard };
}
module.exports = { HANDS, playGuard };
