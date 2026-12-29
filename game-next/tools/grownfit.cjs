// How much more the orders have to stand with the cards of guard-grow.js, so that a stage is as hard as it was (GROWN there): the same hands play the same run without them
// and with them, each at another tough; the two lines through how far they got (foesline.py's way) say how far the present GROWN is off.
//   for i in 0 1 2 3; do node tools/grownfit.cjs $i/4 [stages] > part$i & done; wait; node tools/grownfit.cjs next part?      prints the next GROWN (the present one put right)
//   The hands: three of four strengthen one dish, the fourth takes whatever comes; every second one in the first twenty stages.
//   env RUNS (24 a stage and side), SEED, FOCUS=0: all take whatever comes, 1: none does, G=<number>: this instead of GROWN
//   node tools/grownfit.cjs see <stages>     at the tough of the game: won of RUNS, and in which part of the run the lost ones ended, without | with
const fs = require('fs'), { table } = require('./foesfit.cjs'), { upsAt } = require('./growfit.cjs');
const MIDDLE = fs.readFileSync(require.resolve('./foesfit.cjs'), 'utf8').match(/const MIDDLE = (\[[^\]]+\])/)[1];
const listed = (text) => text.split(',').flatMap((x) => { const [a, b = a] = x.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
const RUNS = Number(process.env.RUNS ?? 24), SEED = Number(process.env.SEED ?? 0), only_ = process.env.FOCUS, focused = (n, k) => (only_ ? only_ !== '0' : n <= 20 ? k % 2 === 0 : k % 4 !== 3), middle = JSON.parse(MIDDLE);
async function main() {
  const [what, only = '1-100', ...files] = process.argv.slice(2);
  if (what === 'next') return next([only, ...files]);
  const { data, stage } = await table(), sees = what === 'see', [mine, of] = sees ? [0, 1] : what.split('/').map(Number);
  for (const [i, n] of listed(only).entries()) {
    if (i % of !== mine) continue;
    const one = stage(n), base = sees ? one.now * Number(process.env.T ?? 1) : (middle[n - 1] * one.now) / one.s.tough, ups = [upsAt(data, n, false), upsAt(data, n, true)], g = Number(process.env.G ?? data.GROWN[n - 1]), got = [[], []];
    for (let k = 0; k < RUNS; k++) for (const grow of [false, true]) {
      const x = sees ? 0 : ((k * 0.618034) % 1) * 2.2 - 1.1, o = one.play(k * 3 + 700 + (k % 3) + SEED, base * Math.exp(x), true, { focus: focused(n, k), grow, grown: grow ? g : 1, ups: ups[Number(grow)] });
      if (sees) got[Number(grow)].push(o); else console.log([n, grow ? 1 : 0, x.toFixed(3), (o.won ? 0.5 + (0.5 * o.rep) / o.full : (0.5 * o.wave) / one.waves).toFixed(3), o.won ? 1 : 0, o.level, g].join(' '));
    }
    if (sees) console.log(n, `x${g}`, got.map((all) => { const won = all.filter((o) => o.won), lost = all.filter((o) => !o.won), mean = (list, f) => (list.length ? list.reduce((sum, o) => sum + f(o), 0) / list.length : 0); return `${won.length}/${all.length} three ${won.filter((o) => o.stars === 3).length} left ${mean(won, (o) => o.rep / o.full).toFixed(2)} lost at ${mean(lost, (o) => o.wave / one.waves).toFixed(2)} ${Math.round(mean(all, (o) => o.seconds))}s`; }).join(' | '));
  }
}
/** The present numbers, put right: a line for each stage with its neighbours of the same ten (three on either side, the nearer the heavier), old and new with one slope. */
async function next(files) {
  const { data } = await table(), rows = {}, out = [...data.GROWN];
  for (const file of files) for (const line of fs.readFileSync(file, 'utf8').trim().split('\n')) { const p = line.split(' ').map(Number); if (p.length === 7) { (rows[p[0]] ??= []).push(p); out[p[0] - 1] = p[6]; } }
  for (let n = 1; n <= 100; n++) {
    const near = Object.entries(rows).flatMap(([m, list]) => { const off = Math.abs(m - n); return off <= 3 && Math.ceil(m / 10) === Math.ceil(n / 10) ? list.map((p) => [1 - off / 4, p[1], p[2], p[3]]) : []; });
    if (!near.length) continue;
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [0, 0, 0];
    for (const [w, now, x, score] of near) { const v = [1, now, x]; for (let i = 0; i < 3; i++) { B[i] += w * v[i] * score; for (let j = 0; j < 3; j++) A[i][j] += w * v[i] * v[j]; } }
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const q = A[j][i] / A[i][i]; A[j] = A[j].map((a, k) => a - q * A[i][k]); B[j] -= q * B[i]; }
    const X = [0, 0, 0]; for (let i = 2; i >= 0; i--) X[i] = (B[i] - A[i].slice(i + 1).reduce((sum, a, k) => sum + a * X[i + 1 + k], 0)) / A[i][i];
    const off = Math.max(-1.5, Math.min(1.5, X[1] / -X[2])), was = rows[n] ? rows[n][0][6] : null, now = rows[n]?.filter((p) => p[1]) ?? [], old = rows[n]?.filter((p) => !p[1]) ?? [];
    if (was) { out[n - 1] = Number((was * Math.exp(off * 1.25)).toPrecision(3)); console.error(n, `off x${Math.exp(off).toFixed(2)}`, `slope ${X[2].toFixed(2)}`, `won ${old.filter((p) => p[4]).length} ${now.filter((p) => p[4]).length} of ${now.length}`, `${was} → ${out[n - 1]}`); }
  }
  console.log(JSON.stringify(out));
}
main().catch((error) => { console.error(error); process.exit(1); });
