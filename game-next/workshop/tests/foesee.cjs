// node foesee.cjs <root> <out dir> [size] [lang]: every kind of special order in one picture, the lobby of some stages and the window of their orders
const open = require('./lib.cjs'), fs = require('fs');
(async () => {
  const [root, out, size = '412x725', lang = 'zh'] = process.argv.slice(2), save = JSON.parse(fs.readFileSync(`${__dirname}/../tmpg/vip.json`));
  save.guard = { ...(save.guard ?? {}), stage: 95, stars: Object.fromEntries(Array.from({ length: 95 }, (_, i) => [i + 1, 3])) };
  const g = await open(root, { size, out, save, lang, scale: +(process.env.DPR || 1) });
  await g.show('delivery', {}, 1500); await g.shot('f1-lobby');
  await g.ev(() => document.querySelector('.gd-kinds')?.click()); await g.wait(500); await g.shot('f2-window');
  const told = await g.ev(async () => {
    const { createGuard } = await import('/src/game/guard-run.js'), { createGuardView } = await import('/src/ui/guardview.js'), d = await import('/src/game/guard-data.js');
    const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999'; document.body.append(canvas);
    const view = createGuardView(canvas); await view.load([], [...Object.keys(d.OPENS), 'mini', 'swift', 'stout', 'both']); view.resize();
    const guard = createGuard({ stage: 1, seed: 4, menu: [{ id: 'roti', price: 6, grade: 1 }], team: { sums: { strength: 1, agility: 1, craft: 1, energy: 1, charm: 1 }, good: {} }, rep: 1e6, tough: 50, screen: [canvas.clientWidth, canvas.clientHeight] }), { state } = guard;
    for (let i = 0; i < 30; i++) guard.step(1 / 60);
    state.mons.length = 0; const kinds = Object.keys(d.KINDS).filter((id) => !['packet'].includes(id));
    kinds.forEach((kind, i) => { const K = d.KINDS[kind], x = -7.5 + (i % 4) * 5, y = -12 + Math.floor(i / 4) * 5 + (Math.floor(i / 4) > 1 ? 4 : 0); state.mons.push({ id: i + 1, kind, body: i % 4, x, y, v: 0, big: K.size, hp: kind === 'angry' ? 40 : 100, full: 100, born: 2, hop: 0, step: i, white: 0, back: 0, slow: 0, chill: 1, stun: 0, rest: 0, blind: 0, sees: 0, fire: null, smoke: null, r: 9, seen: -9, orbit: 0, film: K.film ?? 0, cool: !!K.cool }); });
    view.draw(state, 0.01); return kinds.join(' ');
  });
  console.log(told); await g.shot('f3-kinds');
  await g.end();
})();
