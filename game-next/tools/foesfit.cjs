// How hard the casts of src/game/foes.js are against the orders they take the place of (sharesAt in guard-data.js): for every stage the
// `tough` at which pretended hands win every second run, with the old ones and with the new; TOUGH in foes.js is what stands in STAGES
// times new / old. In parts at the same time: for i in 0 1 2 3; do node tools/foesfit.cjs $i/4 > part$i & done; wait; cat part? | node tools/foesfit.cjs table
//   ONLY=new: without the old ones once more (they stay as they are when the casts change).
//   lines: the same by drawing a line through runs at many toughs (steadier; foesline.py reads it: STANDS in foes.js)
//   same <root>  the runs without the casts are still those of another copy of the game      see <stages>  who gets how far, stars, seconds
globalThis.location = { search: `?debug=1&show=${process.argv[2] === 'same' ? '' : 'foes,grow,'}more,two` };
const path = require('path'), { pathToFileURL } = require('url'), { playGuard } = require('./guardbot.cjs');
const from = (root) => (file) => import(pathToFileURL(path.join(root, file)).href), ROOT = path.join(__dirname, '..');
const between = (list, x) => { const i = list.findIndex(([at]) => at >= x); if (i < 0) return list.at(-1)[1]; if (i === 0) return list[0][1]; const [a, u] = list[i - 1], [b, v] = list[i]; return u + ((v - u) * (x - a)) / (b - a); };
const FOOD_GRADE = [[1, 1], [10, 1.1], [15, 1.3], [18, 1.55], [22, 2], [100, 2]], SKILL_GRADE = [[1, 2.5], [10, 3], [35, 3.4], [80, 3.7], [90, 4], [100, 4]], STARS = [[80, 0], [100, 0.12]], LEVEL = [[1, 5], [5, 6], [10, 9], [100, 99]];
const HOLD = ['hold', 'holds'];
// about where every second run is won (the smoothed middles of `fit`): `lines` looks around there
const MIDDLE = [0.79, 0.78, 0.78, 0.81, 0.84, 0.87, 0.86, 0.79, 0.68, 0.58, 0.48, 0.42, 0.41, 0.42, 0.43, 0.47, 0.52, 0.59, 0.68, 0.83, 1.05, 1.23, 1.41, 1.51, 1.55, 1.5, 1.49, 1.51, 1.56, 1.62, 1.77, 1.89, 1.95, 1.98, 2.04, 2.0, 2.02, 2.06, 2.17, 2.26, 2.48, 2.73, 3.11, 3.43, 3.75, 3.75, 3.61, 3.29, 2.99, 2.67, 2.56, 2.46, 2.36, 2.29, 2.26, 2.13, 2.04, 2.06, 2.05, 2.14, 2.37, 2.6, 2.74, 2.93, 3.03, 2.97, 3.0, 3.18, 3.35, 3.47, 3.78, 3.98, 4.12, 4.26, 4.32, 4.19, 3.99, 3.73, 3.55, 3.47, 3.49, 3.66, 3.96, 4.17, 4.43, 4.46, 4.2, 3.66, 3.2, 2.75, 2.56, 2.57, 2.94, 3.4, 3.99, 4.41, 4.76, 4.75, 4.52, 4.29];

/** A stage with everything an ordinary player brings to it. play(seed, tough, foes, { aims, focus, own, holds }) */
async function table(root = ROOT) {
  const load = from(root), data = await load('src/game/guard-data.js'), run = await load('src/game/guard-run.js'), { STAGES, STAGE_ORDER, RECIPES } = await load('src/game/data.js');
  // the dishes he has learned by then: the first from the fourth venue's side come late (freeplayer.cjs)
  const known = (n) => STAGE_ORDER.slice(0, n <= 20 ? 1 : n <= 40 ? 2 : 3).flatMap((id) => STAGES[id].recipes).filter((id) => data.FOOD[id] && !data.FOOD[id].later);
  return { data, run, stage(n) {
    const s = data.stageAt(n, false), force = data.forceAt(n), all = known(n), trait = data.traitAt(n), help = n >= data.SPRINT.from ? all.find((id) => HOLD.includes(data.FOOD[id].role)) : null, aid = all.filter((id) => !data.attacks(id)).slice(0, 2), faces = [[0, 8, 4], [6, 1, 2], [11, 7, 4], [9, 2, 5]];
    const waves = data.roundsAt(n), sore = (id) => { let sum = 0; if (data.pairAt) for (let w = 1; w <= waves; w++) for (const [kind, share] of data.pairAt(n, w, waves)) if (data.FOES[kind].fears === data.FOOD[id].feat) sum += share / waves; return sum + (data.bossOf(n)?.fears.includes(data.FOOD[id].feat) ? 0.3 : 0); };
    const worth = (id, foes) => (foes ? 8 * sore(id) : data.FOOD[id].good?.includes(trait) ? 4 : 0) + (['one', 'crit'].includes(data.FOOD[id].role) && data.bossOf(n) ? 2 : 0), order = (foes) => all.filter(data.attacks).sort((a, b) => worth(b, foes) - worth(a, foes) || all.indexOf(a) - all.indexOf(b));
    const lead = data.leadOf(between(LEVEL, n)), food = between(FOOD_GRADE, n), skill = between(SKILL_GRADE, n), more = between(STARS, n);
    return { s, now: data.stageAt(n, true).tough, waves, order, sore, play(seed, tough, foes, { aims = 1, focus = true, own = null, look, grow = false, grown = 1, ups } = {}) {
      const attack = order(foes), first = own ?? attack[seed % Math.min(3, attack.length)], rest = attack.filter((id) => id !== first), three = help && ![first, ...rest.slice(0, 2)].some((id) => HOLD.includes(data.FOOD[id].role)) ? [first, rest[0], help] : [first, ...rest.slice(0, 2)];
      const menu = [data.BASE, ...three, ...aid].map((id) => ({ id, price: data.FOOD[id].price ?? RECIPES[id].price, grade: id === data.BASE ? 0 : food, ...(ups && { up: ups(id) }) }));
      return playGuard({ run }, { stage: n, foes, grow, grown, tough, lead, crowd: s.crowd, usual: s.rep, menu, force, rep: s.rep, skills: (n < 3 ? [] : faces[seed % 4].slice(0, data.takesAt(n - 1))).map((id, i) => ({ id, grade: Math.min(4, Math.floor(skill + ((seed + i) % 3) / 3)), more })), hero: ['chen', 'lin', 'mei', 'hui'][(seed >> 1) % 4], seed: seed + n * 101, focus: focus ? first : null, aims, dt: 1 / Number(process.env.HZ ?? 20) }, look);
    } };
  } };
}
/** The tough at which every second run is won: up after one that was won, down after one that was lost. */
function middle(one, foes, from, runs, how) {
  let at = Math.log(from), step = 0.6, last = 0, sum = 0, n = 0;
  for (let i = 0; i < runs; i++) { const by = one.play(i * 3 + 700 + (i % 3), Math.exp(at), foes, how).won ? 1 : -1; if (last && by !== last) step = Math.max(0.16, step * 0.72); last = by; at += by * step; if (i >= runs * 0.3) { sum += at; n++; } }
  return Math.exp(sum / n);
}
async function main() {
  const [part = '0/1', what = 'fit', only = ''] = process.argv.slice(2);
  if (part === 'same') {
    const a = await table(), b = await table(path.resolve(what));
    for (const n of [2, 7, 12, 23, 33, 47, 62, 71, 88, 95]) { const x = a.stage(n).play(5, a.data.stageAt(n, false).tough * 0.5, false), y = b.stage(n).play(5, a.data.stageAt(n, false).tough * 0.5, false), say = (o) => [o.won, o.rep, o.sent, o.best, o.seconds, o.level, Math.round(o.counter)].join(' '); console.log(n, say(x) === say(y) ? 'same' : 'DIFFERENT', say(x), '|', say(y)); }
    return;
  }
  if (part === 'table') return print((await table()).data);
  const [mine, of] = part.split('/').map(Number), { stage } = await table(), stages = only ? only.split(',').flatMap((x) => { const [a, b = a] = x.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }) : Array.from({ length: 100 }, (_, i) => i + 1);
  for (const [i, n] of stages.entries()) {
    if (i % of !== mine) continue;
    const one = stage(n), { tough } = one.s, waves = one.waves, runs = Number(process.env.RUNS ?? 32), k = Number(process.env.K ?? 0.5);
    if (what === 'fit') { const a = middle(one, false, tough * k, runs), b = middle(one, true, tough * k, runs); console.log(JSON.stringify({ n, old: Number(a.toPrecision(3)), now: Number(b.toPrecision(3)), by: Number((b / a).toPrecision(3)) })); }
    if (what === 'see') {
      const many = Number(process.env.RUNS ?? 12), line = (foes, how, t) => { const all = Array.from({ length: many }, (_, i) => one.play(i + 40, t, foes, how)), won = all.filter((o) => o.won), mean = (f, list = all) => list.reduce((sum, o) => sum + f(o), 0) / Math.max(1, list.length); return `${won.length}/${many} three ${won.filter((o) => o.stars === 3).length} left ${mean((o) => o.rep / o.full, won).toFixed(2)} ${Math.round(mean((o) => o.seconds))}s sent ${Math.round(mean((o) => o.sent))} peak ${Math.round(mean((o) => o.peak))} level ${mean((o) => o.level).toFixed(1)}`; };
      const now = Number(process.env.T ?? 1) * one.now; console.log(`${n} old ${line(false, {}, tough * k)} | new ${line(true, {}, now * k)}`);
    }
    // every run at another tough, old and new with the same hands: how far each got (0 lost at once, 0.5 just held, 1 nothing lost); foesline.py draws the lines through them
    if (what === 'lines') for (let i = 0; i < runs; i++) for (const foes of process.env.ONLY === 'new' ? [true] : [false, true]) { const x = ((i * 0.618034) % 1) * 2 - 1 + (foes ? Math.log(one.now / tough) : 0), o = one.play(i * 3 + 700 + (i % 3) + Number(process.env.SEED ?? 0), MIDDLE[n - 1] * Math.exp(x), foes); console.log([n, foes ? 1 : 0, x.toFixed(3), (o.won ? 0.5 + (0.5 * o.rep) / o.full : (0.5 * o.wave) / waves).toFixed(3), o.won ? 1 : 0, o.level, o.stars ?? 0, Math.round(o.seconds)].join(' ')); }
    if (what === 'dishes') console.log(n, one.order(true).map((id) => `${id} ${one.sore(id).toFixed(2)} ${middle(one, true, tough * k, runs, { own: id }).toPrecision(3)}`).join(' | '));
  }
}
function print(data) {
  const found = require('fs').readFileSync(0, 'utf8').trim().split('\n').map((line) => JSON.parse(line)), by = Object.fromEntries(found.map((o) => [o.n, o.by]));
  console.log(`[${Array.from({ length: 100 }, (_, i) => Number(by[i + 1] ?? 1).toPrecision(3)).map(Number).join(', ')}]`);
}
module.exports = { table, middle, between };
if (require.main === module) main().catch((error) => { console.error(error); process.exit(1); });
