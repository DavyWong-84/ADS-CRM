// How hard the hundred stages of 外卖守店 are: finds `tough` for each with the pretended hands of guardbot.cjs, so that an ordinary
// player who strengthens one dish wins about as often as `goal` says. Run it in parts that work at the same time:
//   for i in 0 1 2 3; do node tools/guardfit.cjs $i/4 > part$i & done; wait; cat part? | node tools/guardfit.cjs table
// prints the lines for STAGES in src/game/guard-data.js. `check` instead of `fit` tries the numbers that are in there; `hands` shows what clumsy and good hands reach (won, 信誉 left).
const path = require('path'), { pathToFileURL } = require('url'), { playGuard } = require('./guardbot.cjs');
const root = path.join(__dirname, '..'), load = (file) => import(pathToFileURL(path.join(root, file)).href);
const between = (list, x) => { const i = list.findIndex(([at]) => at >= x); if (i < 0) return list.at(-1)[1]; if (i === 0) return list[0][1]; const [a, u] = list[i - 1], [b, v] = list[i]; return u + ((v - u) * (x - a)) / (b - a); };
// an ordinary player by the stage he is at: 战力 and 信誉 (three runs a day, staff in every shop he has, all points given), how good his food and his three skills are
const POWER = [[1, 60], [5, 180], [10, 350], [20, 900], [30, 1700], [40, 2600], [50, 3600], [60, 4200], [70, 4700], [80, 5300], [90, 5700], [100, 5900]], REP = [[1, 102], [10, 110], [20, 125], [30, 150], [40, 175], [50, 205], [60, 220], [70, 240], [80, 275], [90, 285], [100, 310]];
const FOOD_GRADE = [[1, 0], [20, 0.2], [50, 0.8], [100, 1.6]], SKILL_GRADE = [[1, 0], [12, 1], [30, 2], [60, 3], [100, 4]], LEVEL = [[1, 24], [20, 38], [40, 55], [60, 66], [80, 74], [100, 80]];
const FIRSTS = [0, 0.9, 0.8, 0.65, 0.45];      // the first four are won by who takes whatever card comes: so often
const crowdAt = (n) => Number(between([[1, 0.8], [10, 0.95], [40, 1.05], [100, 1.2]], n).toFixed(2));
const goalOf = (n) => (n < 5 ? FIRSTS[n] : n % 10 === 0 ? 0.5 : n % 5 === 0 ? 0.66 : between([[6, 0.88], [30, 0.8], [100, 0.7]], n));

async function main() {
  const [part = '0/1', what = 'fit', only = ''] = process.argv.slice(2);
  const data = await load('src/game/guard-data.js'), run = await load('src/game/guard-run.js'), { DISHES_BY_VENUE, order } = await dishes(), { swapWorth } = await load('src/game/cards.js'), guard = await load('src/game/guard.js');
  if (part === 'table') return table(data);
  const [mine, of] = part.split('/').map(Number), stages = only ? only.split(',').map(Number) : Array.from({ length: 100 }, (_, i) => i + 1);
  for (const stage of stages) {
    if ((stage + Math.floor((stage - 1) / 4)) % of !== mine) continue;
    const power = Math.round(between(POWER, stage)), rep = Math.round(between(REP, stage)), grade = Math.floor(between(SKILL_GRADE, stage)), food = between(FOOD_GRADE, stage), trait = data.traitAt(stage);
    const known = DISHES_BY_VENUE.slice(0, data.venueAt(stage)).flat().filter((id) => data.FOOD[id]), worth = (id) => (data.FOOD[id].good?.includes(trait) ? 4 : 0) + (['one', 'crit'].includes(data.FOOD[id].role) && data.bossOf(stage) ? 2 : 0);
    const attack = known.filter(data.attacks).sort((a, b) => worth(b) - worth(a) || known.indexOf(a) - known.indexOf(b)), aid = known.filter((id) => !data.attacks(id)).slice(0, 2);
    const faces = [[0, 8, 4], [6, 1, 2], [11, 7, 4], [9, 2, 5]], crowd = crowdAt(stage);
    const team = { sums: Object.fromEntries(order.map((id) => [id, power / 5])), good: {} };
    // each run another choice of what he takes along: some fit well, some less
    const play = (seed, tough, focus, aims) => { const first = attack[seed % Math.min(3, attack.length)], rest = attack.filter((id) => id !== first), menu = [data.BASE, first, ...rest.slice(0, 2), ...aid].map((id) => ({ id, price: data.FOOD[id].price ?? PRICE[id], grade: food })); return playGuard({ run }, { stage, tough, crowd, usual: rep, menu, team, rep, skills: (stage < 3 ? [] : faces[seed % 4].slice(0, stage < 8 ? 2 : 3)).map((id) => ({ id, grade })), hero: ['chen', 'lin', 'mei', 'hui'][(seed >> 1) % 4], seed: seed + stage * 101, focus: focus ? first : null, aims, dt: 1 / Number(process.env.HZ ?? 20) }); };
    const rate = (tough, count, focus = true, aims = 1, from = 0) => { const all = Array.from({ length: count }, (_, i) => play(i + from, tough, focus, aims)), mean = (f) => all.reduce((sum, one) => sum + f(one), 0) / count; return { won: mean((o) => o.won), rep: mean((o) => (o.won ? o.rep / o.full : 0)), three: mean((o) => o.stars === 3), seconds: mean((o) => o.seconds), sent: mean((o) => o.sent), best: mean((o) => o.best), peak: mean((o) => o.peak), counter: mean((o) => o.counter), tips: mean((o) => o.tips), orders: mean((o) => o.orders), exp: mean((o) => o.level) }; };
    let tough = data.stageAt(stage).tough;
    if (what === 'hands') { const say = (focus, aims) => { const r = rate(tough, 16, focus, aims, 700); return `${r.won.toFixed(2)} (${r.rep.toFixed(2)})`; }; console.log(`stage ${stage} tough ${tough}: takes any card: wild ${say(false, -1)} never ${say(false, 0)} ordinary ${say(false, 1)} | one dish: wild ${say(true, -1)} never ${say(true, 0)} ordinary ${say(true, 1)} well ${say(true, 2)}`); continue; }
    if (what === 'fit') {
      let lo = tough / 2.4, hi = tough * 2.4;      // from what is in there now
      for (let i = 0; i < 5; i++) { const mid = Math.sqrt(lo * hi), { won } = rate(mid, i < 2 ? 6 : 14, stage > 4, 1, i * 14); if (won > goalOf(stage)) lo = mid; else hi = mid; }
      tough = Number(Math.sqrt(lo * hi).toFixed(3));
    }
    const usual = rate(tough, 16, true, 1, 300), mixed = rate(tough, 10, false, 1, 400), best = rate(tough, 8, true, 2, 500), net = guard.billOf(usual, Object.fromEntries(data.FEE_ORDER.map((id) => [id, 0])), data.teamPowers(team.sums).price).net;
    console.log(JSON.stringify({ stage, power, rep, tough, crowd, rate: Number(((0.5 * swapWorth(Math.round(between(LEVEL, stage)))) / (net * 1.3)).toPrecision(3)), won: usual.won, goal: goalOf(stage), mixed: mixed.won, clever: best.won, three: usual.three, left: Number(usual.rep.toFixed(2)), seconds: Math.round(usual.seconds), sent: Math.round(usual.sent), best: Math.round(usual.best), peak: Math.round(usual.peak), level: Number(usual.exp.toFixed(1)), net: Math.round(net) }));
  }
}
const PRICE = {};
async function dishes() {
  const { STAGES, STAGE_ORDER, RECIPES } = await load('src/game/data.js'), { ATTR_ORDER } = await load('src/game/hero.js');
  for (const [id, { price }] of Object.entries(RECIPES)) PRICE[id] = price;
  return { DISHES_BY_VENUE: STAGE_ORDER.slice(0, 4).map((id) => STAGES[id].recipes), order: ATTR_ORDER };
}
/** Smooths what was found: neighbours that are alike in kind (the same trait, a boss or none) pull each other. Stages that were left out (a list of some is quicker) get what their neighbours have. */
function table(data) {
  const found = require('fs').readFileSync(0, 'utf8').trim().split('\n').map((line) => JSON.parse(line)), kind = (n) => (n % 10 === 0 ? 'big' : n % 5 === 0 ? 'small' : data.traitAt(n));
  const near = (n, key, wide = 9) => { let sum = 0, all = 0; for (const o of found) if (kind(o.stage) === kind(n)) { const w = Math.exp(-(((o.stage - n) / wide) ** 2)) + 1e-9; sum += w * Math.log(o[key]); all += w; } return Number(Math.exp(sum / all).toPrecision(3)); };
  const rows = { power: (n) => Math.round(between(POWER, n)), rep: (n) => Math.round(between(REP, n)), tough: (n) => near(n, 'tough'), crowd: (n) => crowdAt(n), rate: (n) => near(n, 'rate', 5) };
  for (const [key, f] of Object.entries(rows)) console.log(`  ${key}: [${Array.from({ length: 100 }, (_, i) => f(i + 1)).join(', ')}],`);
}
main().catch((error) => { console.error(error); process.exit(1); });
