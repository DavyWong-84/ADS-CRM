// Pretended hands for 外卖守店 (src/game/guard-run.js): used by simtest.cjs and guardfit.cjs.
// focus: strengthens one dish and nothing else (its id, 'best' for the one it has had most of, or null: takes whatever comes);
// aims: how well it points: -1 taps wildly round the shop, 0 never, 1 ordinary, 2 very well (minds those who are nearly there). The 大招 as soon as it helps.
function worth(card, focus, state, roll) {
  if (card.from === 'fusion') return 50;
  if (card.from === 'dish') return focus && card.dish === focus ? 40 + roll() : focus ? 6 + card.rare + roll() * 2 : 5 + roll() * 9;
  if (card.from === 'shop') return card.shop === 'mend' ? (state.rep < state.full * 0.5 ? 45 : 2) : 8 + roll() * (focus ? 2 : 6);
  return 7 + roll() * (focus ? 2 : 6);
}
function playGuard({ run: { createGuard, dice } }, { focus = 'best', aims = 1, seed = 1, dt = 1 / 30, ...options }, look) {
  const guard = createGuard({ ...options, seed }), { state } = guard, roll = dice(seed * 31 + 7);
  let wait = 1, ticks = 0, peak = 0, seen = 0, slowest = 0;
  while (!state.over && ticks < 20000) {
    const events = guard.step(dt);
    ticks++;
    look?.(guard, events);
    if (state.pick) {
      const had = [...state.dishes].sort((a, b) => b.cards - a.cards)[0], on = focus === 'best' ? (had.cards ? had.id : state.pick.find((card) => card.from === 'dish')?.dish) : focus;
      guard.take(state.pick.map((card, i) => [worth(card, on, state, roll), i]).sort((a, b) => b[0] - a[0])[0][1]);
      continue;
    }
    peak = Math.max(peak, state.mons.length); seen += state.mons.length;
    if (!aims) continue;
    if (aims < 0) { if ((wait -= dt) <= 0) { wait = 0.5; const a = state.t * 4.8; guard.aim(Math.cos(a) * 7, Math.sin(a) * 8.4, true); } continue; }      // taps round in a circle, without looking
    if (state.ult?.left <= 0 && (state.kings.length || state.mons.length > 45 || state.rep < state.full * 0.5)) guard.useUlt();
    if ((wait -= dt) > 0) continue;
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
