// What each dish of 外卖守店 does by itself in a second, on a stand: to one order that stands alone, and to thirty that come in heaps.
//   node tools/guardrate.cjs            prints `rate: [one, many]` in pips of 1 to 5, for the window in which dishes are compared (guard-data.js RATES)
const path = require('path'), { pathToFileURL } = require('url'), load = (file) => import(pathToFileURL(path.join(__dirname, '..', file)).href);
(async () => {
  const { createGuard } = await load('src/game/guard-run.js'), data = await load('src/game/guard-data.js'), { sin, cos, PI } = Math;
  const HEAPS = [[0.4, 7.5], [2.1, 9], [3.6, 6.5], [5.2, 9.5]], many = Array.from({ length: 30 }, (_, i) => { const [a, r] = HEAPS[i % 4], ring = Math.floor(i / 4); return [cos(a) * r + cos(ring * 0.9) * (ring ? 1.5 : 0) * (1 + ring * 0.08), sin(a) * r + sin(ring * 0.9) * (ring ? 1.5 : 0) * (1 + ring * 0.08)]; });
  const stand = (id, places) => {
    const guard = createGuard({ stage: 1, seed: 5, tough: 1e6, crowd: 1, rep: 1e9, menu: [data.BASE, id].filter((one, i, all) => all.indexOf(one) === i).map((one) => ({ id: one, price: 6, grade: 0 })), team: { sums: { strength: 0, agility: 0, craft: 0, energy: 0, charm: 0 }, good: {} }, skills: [] }), { state } = guard;
    let first = null, from = 0;
    for (let t = 0; t < 70; t += 1 / 30) {
      guard.step(1 / 30);
      if (state.pick?.some((card) => card.from === 'join' && card.dish === id)) guard.take(state.pick.findIndex((card) => card.from === 'join' && card.dish === id));
      else if (state.pick) guard.take(state.pick.findIndex(({ from: what, shop }) => what === 'shop' && shop !== 'hit' && shop !== 'every') + 1 ? state.pick.findIndex(({ from: what, shop }) => what === 'shop' && shop !== 'hit' && shop !== 'every') : 0);
      if (!first && state.mons.length) { const one = state.mons.find(({ kind }) => kind === 'plain'); if (one) { first = places.map(([x, y], i) => ({ ...one, id: 9000 + i, x, y, r: Math.hypot(x, y), born: 1 })); from = t; } }
      if (!first) continue;
      if (first.at === undefined) { first.at = t; state.dishes.forEach((d) => { d.dealt = 0; }); }
      state.mons.length = 0; state.rifts.length = 0;
      first.forEach((m, i) => { m.x = places[i][0]; m.y = places[i][1]; m.r = Math.hypot(m.x, m.y); m.hp = m.full * (id === 'hokkien' ? 0.97 : 0.97); m.gone = false; m.chased = Math.min(3, m.chased ?? 0); state.mons.push(m); });
      if (t - from > 60) break;
    }
    return state.dishes.find((d) => d.id === id).dealt / 60;
  };
  const rows = data.FOOD_IDS.filter(data.attacks).map((id) => [id, stand(id, [[6, 5]]), stand(id, many)]);
  for (const [id, one, all] of rows) console.log(`${id.padEnd(13)} hit ${String(data.FOOD[id].burn ?? data.FOOD[id].hit).padStart(4)}  one ${one.toFixed(0).padStart(5)}  many ${all.toFixed(0).padStart(6)}  x${(all / one).toFixed(1)}`);
})();
