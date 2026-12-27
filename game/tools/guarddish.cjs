// How strong each dish of 外卖守店 is when a player strengthens that one: how hard a run may be for it to be won every second time,
// on the four kinds of stages, against what 炒粿条, 蚝煎 and 炒萝卜糕 reach on average there. 1.00 = as good as those.
//   node tools/guarddish.cjs <dish,dish…> [stage of each kind: 11,12,13,14] [power] [信誉]
// The dish's own kinds (`good`) should come out a little above 1, the others a little below, none far away.
const path = require('path'), { pathToFileURL } = require('url'), { playGuard } = require('./guardbot.cjs');
const load = (file) => import(pathToFileURL(path.join(__dirname, '..', file)).href);
(async () => {
  const [ids, at = '11,12,13,14', power = '430', rep = '113'] = process.argv.slice(2), run = await load('src/game/guard-run.js'), data = await load('src/game/guard-data.js');
  for (const focus of ids.split(',')) {
    const found = [];
    for (const stage of at.split(',').map(Number)) {
      const menu = [...new Set([data.BASE, focus, 'ckt', 'ohchien', 'carrotcake'])].slice(0, 4).concat(['toast', 'teh']).map((id) => ({ id, price: 6 })), team = { sums: Object.fromEntries(['strength', 'agility', 'craft', 'energy', 'charm'].map((id) => [id, power / 5])), good: {} };
      let lo = 0.1, hi = 4;
      for (let i = 0; i < 6; i++) { const mid = Math.sqrt(lo * hi), count = i < 2 ? 5 : 9; let won = 0; for (let seed = 1; seed <= count; seed++) won += playGuard({ run }, { stage, menu, rep: Number(rep), focus, aims: 1, seed: seed + i * 10, skills: [], team, tough: mid }).won ? 1 : 0; if (won * 2 > count) lo = mid; else hi = mid; }
      found.push([data.traitAt(stage), Number(Math.sqrt(lo * hi).toFixed(3)), (data.FOOD[focus].good ?? []).includes(data.traitAt(stage))]);
    }
    console.log(JSON.stringify({ dish: focus, found }));
  }
})();
