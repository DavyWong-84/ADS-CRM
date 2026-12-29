// Pretended hands for 外卖守店 (src/game/guard-run.js): used by simtest.cjs and guardfit.cjs.
// focus: strengthens one dish and nothing else until it has ten cards (its id, 'best' for the first it can have, or null: takes whatever comes);
// holds: brings on a dish that holds them back as soon as one comes up, from the stage on where orders run, and gives it what the first one no longer needs (false: never);
// gather: brings on every dish of the menu before anything else (for a look at how they work);
// aims: how well it points: -1 taps wildly round the shop, 0 never, 1 ordinary, 2 very well (minds those who are nearly there). The 大招 as soon as it helps.
const FULL = 10, HOLDS = ['hold', 'holds'];   // as in guard-data.js
function worth(card, focus, holds, state, roll) {
  if (card.from === 'fusion') return 50;
  const main = state.dishes.find(({ id }) => id === focus), role = (id) => [...state.dishes, ...state.pool].find((d) => d.id === id)?.role;
  if (card.from === 'join') return !focus ? 5 + roll() * 9 : card.dish === focus ? 60 : holds && HOLDS.includes(role(card.dish)) && !state.dishes.some((d) => HOLDS.includes(d.role)) ? 45 : main?.cards >= FULL ? 14 : 4;
  if (card.from === 'dish') return !focus ? 5 + roll() * 9 : card.dish === focus ? (main.cards < FULL ? 40 : 20) + roll() : (main?.cards >= FULL && HOLDS.includes(role(card.dish)) ? 30 : 6) + card.rare + roll() * 2;
  if (card.from === 'shop') return card.shop === 'mend' ? (state.rep < state.full * 0.5 ? 45 : 2) : 8 + roll() * (focus ? 2 : 6);
  return 7 + roll() * (focus ? 2 : 6);
}
function playGuard({ run: { createGuard, dice } }, { focus = 'best', holds = true, gather = false, aims = 1, seed = 1, dt = 1 / 30, ...options }, look) {
  const guard = createGuard({ ...options, seed }), { state } = guard, roll = dice(seed * 31 + 7);
  let wait = 1, ticks = 0, peak = 0, seen = 0, slowest = 0;
  while (!state.over && ticks < 20000) {
    const events = guard.step(dt);
    ticks++;
    look?.(guard, events);
    if (state.pick) {
      if (focus === 'best') focus = state.pick.find(({ from }) => from === 'join')?.dish ?? null;
      guard.take(state.pick.map((card, i) => [gather && card.from === 'join' ? 99 : worth(card, focus, holds, state, roll), i]).sort((x, y) => y[0] - x[0])[0][1]);
      continue;
    }
    peak = Math.max(peak, state.mons.length); seen += state.mons.length;
    if (!aims) continue;
    if (aims < 0) { if ((wait -= dt) <= 0) { wait = 0.5; const a = state.t * 4.8; guard.aim(Math.cos(a) * 7, Math.sin(a) * 8.4, true); } continue; }      // taps round in a circle, without looking
    if (state.ult?.left <= 0 && (state.kings.length || state.mons.length > 45 || state.rep < state.full * 0.5)) guard.useUlt();
    if ((wait -= dt) > 0) continue;
    const cold = state.dishes.find((d) => d.ice > 0 && d.ice < 3.4);      // a finger breaks the ice, as soon as it is seen
    if (cold) { wait = 0.35; guard.thaw(cold.id); continue; }
    const king = state.kings.find((k) => k.count > 0 && !k.done);
    if (king) { wait = 0.45; if (roll() < (aims > 1 ? 1 : 0.8)) guard.aim(king.x, king.y, true); continue; }
    wait = aims > 1 ? 0.8 : 1.8;
    // where it is thickest near the shop; an ordinary player sees that roughly
    let best = null, top = 0;
    for (let i = 0; i < state.mons.length; i += 3) { const m = state.mons[i]; if (m.r > (aims > 1 ? 11.5 : 14)) continue; let s = 0; for (const o of state.mons) if (Math.abs(o.x - m.x) < 3.4 && Math.abs(o.y - m.y) < 3.4) s += (17 - o.r) * o.big; if (s > top) { top = s; best = m; } }
    if (best && top > 30) guard.aim(best.x + (roll() - 0.5) * (aims > 1 ? 0.8 : 2.6), best.y + (roll() - 0.5) * (aims > 1 ? 0.8 : 2.6));
  }
  return { ...guard.result(), wave: state.wave, peak, seen: seen / ticks, guard };
}
module.exports = { playGuard };
