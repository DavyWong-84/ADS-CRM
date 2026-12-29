#!/usr/bin/env node
// After a change in what the monsters of 外卖守店 can do: how much harder or easier a stage has become against another copy of the game, everything else the same.
// The same hands play the same run in both, each at another tough; the lines through how far they got say by how much STANDS (src/game/foes.js) has to be put right.
//   for i in 0 1 2 3; do node tools/foeshift.cjs $i/4 <other root> 51-70 > part$i & done; wait; node tools/foeshift.cjs next part?        env RUNS (24), SEED
globalThis.location = { search: '?debug=1&show=foes,grow,more,two' };
const fs = require('fs'), path = require('path'), { table } = require('./foesfit.cjs'), { upsAt } = require('./growfit.cjs');
const middle = JSON.parse(fs.readFileSync(require.resolve('./foesfit.cjs'), 'utf8').match(/const MIDDLE = (\[[^\]]+\])/)[1]), listed = (text) => text.split(',').flatMap((x) => { const [a, b = a] = x.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
const RUNS = Number(process.env.RUNS ?? 24), SEED = Number(process.env.SEED ?? 0), UP = Number(process.env.UP ?? 0.9);
async function main() {
  const [what, ...rest] = process.argv.slice(2);
  if (what === 'next') return next(rest);
  const [mine, of] = what.split('/').map(Number), both = [await table(path.resolve(rest[0])), await table()];
  for (const [i, n] of listed(rest[1]).entries()) {
    if (i % of !== mine) continue;
    for (let k = 0; k < RUNS; k++) for (const [side, { data, stage }] of both.entries()) {
      const one = stage(n), x = ((k * 0.618034) % 1) * 2.2 - 1.1 + UP, o = one.play(k * 3 + 700 + (k % 3) + SEED, ((middle[n - 1] * one.now) / one.s.tough) * Math.exp(x), true, { focus: k % 4 !== 3, grow: true, grown: data.GROWN[n - 1], ups: upsAt(data, n, true) });
      console.log([n, side, x.toFixed(3), (o.won ? 0.5 + (0.5 * o.rep) / o.full : (0.5 * o.wave) / one.waves).toFixed(3), o.won ? 1 : 0, o.seconds, Math.round(o.counter + o.tips)].join(' '));
    }
  }
}
/** Which tough the new side bears so that it gets as far as the old one: over the neighbours of the same ten (three on either side, the nearer the heavier), both with one slope. */
async function next(files) {
  const { data } = await table(), rows = {}, out = [...(await import(require('url').pathToFileURL(path.join(__dirname, '../src/game/foes.js')).href)).STANDS];
  for (const file of files) for (const line of fs.readFileSync(file, 'utf8').trim().split('\n')) { const p = line.split(' ').map(Number); if (p.length === 7) (rows[p[0]] ??= []).push(p); }
  for (let n = 1; n <= 100; n++) {
    if (!rows[n]) continue;
    const near = Object.entries(rows).flatMap(([m, list]) => { const off = Math.abs(m - n); return off <= 3 && Math.ceil(m / 10) === Math.ceil(n / 10) ? list.map((p) => [1 - off / 4, p[1], p[2], p[3]]) : []; }), A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [0, 0, 0];
    for (const [w, now, x, score] of near) { const v = [1, now, x]; for (let i = 0; i < 3; i++) { B[i] += w * v[i] * score; for (let j = 0; j < 3; j++) A[i][j] += w * v[i] * v[j]; } }
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const q = A[j][i] / A[i][i]; A[j] = A[j].map((a, k) => a - q * A[i][k]); B[j] -= q * B[i]; }
    const X = [0, 0, 0]; for (let i = 2; i >= 0; i--) X[i] = (B[i] - A[i].slice(i + 1).reduce((sum, a, k) => sum + a * X[i + 1 + k], 0)) / A[i][i];
    const by = Math.exp(Math.max(-1.5, Math.min(1.5, X[1] / -X[2]))), side = (s) => rows[n].filter((p) => p[1] === s), mean = (list, at) => list.reduce((sum, p) => sum + p[at], 0) / list.length, was = out[n - 1];
    out[n - 1] = Number((was * by).toPrecision(3)); console.error(`${n} x${by.toFixed(2)} won ${side(0).filter((p) => p[4]).length} ${side(1).filter((p) => p[4]).length} of ${side(1).length}, seconds ${Math.round(mean(side(0), 5))} ${Math.round(mean(side(1), 5))}, money ${Math.round(mean(side(0), 6))} ${Math.round(mean(side(1), 6))}, STANDS ${was} → ${out[n - 1]}`);
  }
  console.log(JSON.stringify(out)); void data;
}
main().catch((error) => { console.error(error); process.exit(1); });
