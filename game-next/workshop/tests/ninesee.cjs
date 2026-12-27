// node ninesee.cjs <root> <out dir> [cards] [dish,dish] [stage] : each dish alone in a busy round, one picture of each while it does what it does
const open = require('./lib.cjs'), fs = require('fs');
(async () => {
  const [root, out, cards = '2', only = '', stage = '12'] = process.argv.slice(2), save = JSON.parse(fs.readFileSync(`${__dirname}/../tmpg/vip.json`));
  const g = await open(root, { size: '412x725', out, save, scale: +(process.env.DPR || 1) });
  const ids = only ? only.split(',') : await g.ev(async () => { const d = await import('/src/game/guard-data.js'); return d.FOOD_IDS.filter((id) => d.attacks(id) && id !== d.BASE); });
  for (const id of ids) {
    const told = await g.ev(async ([id, cards, stage]) => {
      const { createGuard } = await import('/src/game/guard-run.js'), { createGuardView } = await import('/src/ui/guardview.js'), d = await import('/src/game/guard-data.js');
      document.querySelector('#nine')?.remove();
      const canvas = document.createElement('canvas'); canvas.id = 'nine'; canvas.style.cssText = 'position:fixed;inset:0;width:412px;height:725px;z-index:99999'; document.body.append(canvas);
      const view = createGuardView(canvas); await view.load(d.bossesAt(stage), []); view.resize();
      const guard = createGuard({ stage, seed: 4, menu: [d.BASE, id].map((one) => ({ id: one, price: 6, grade: 1 })), team: { sums: { strength: 80, agility: 80, craft: 80, energy: 80, charm: 80 }, good: {} }, rep: 1e6, tough: 1.2, screen: [412, 725] }), { state } = guard;
      let had = 0; const mine = () => state.hits.filter((h) => h.d.id === id && !(h.delay > 0)), GOOD = { fling: 0.12, flip: 1.0, hop: 0.35, spout: 0.9, lance: 0.42, blast: 0.55, roll: 0.75, twister: 1.7, bolt: 0.05 };
      for (let i = 0; i < 9000; i++) {
        const events = guard.step(1 / 60);
        if (state.pick) { const at = state.pick.findIndex((c) => c.dish === id), k = had < cards && at >= 0 ? (had++, at) : Math.max(0, state.pick.findIndex((c) => c.from === 'shop')); guard.take(k); continue; }
        view.hear(events); if (i % 2 === 0) view.draw(state, 1 / 30);
        const h = mine()[0];
        if (state.t > 38 && state.mons.length > 26 && h && h.t >= (GOOD[d.FOOD[id].mode] ?? 0.4) && h.t < (GOOD[d.FOOD[id].mode] ?? 0.4) + 0.1 && (d.FOOD[id].mode !== 'bolt' || h.line.length > 2)) break;
      }
      view.draw(state, 0.001);
      return `${id}: ${state.t.toFixed(0)}s ${state.mons.length} orders, ${mine().length} flying`;
    }, [id, +cards, +stage]);
    console.log(told); await g.shot(id);
  }
  await g.end();
})();
