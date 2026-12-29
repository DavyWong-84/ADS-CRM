// How much stronger the cards of guard-grow.js make each dish: how hard a stage may be for a player who strengthens that dish alone to win every
// second time, with everything an ordinary player brings there (foesfit.cjs), his dishes at the level they have by then.
//   node tools/growfit.cjs <dish,dish…> <old|new> [stages: 12,30,50,85]       RUNS=24
const { table, middle, between } = require('./foesfit.cjs');
// the level of the dishes he takes along, by the stage (freeplayer.cjs)
const LEVELS = [[1, 1], [10, 10], [20, 17], [26, 21], [35, 26], [60, 36], [100, 45]];
/** What such a dish has: with the 本领 of guard-grow.js or, as it was, with what the colours alone gave. */
function upsAt(data, n, grow) {
  const level = Math.floor(between(LEVELS, n)), colour = Math.floor((level - 1) / 10);
  return (id) => (id === data.BASE || !data.attacks(id) ? null : { crit: colour >= 1 ? 0.03 : 0, lure: colour >= 2 ? 1.35 : 1, shine: 0, gift: grow ? data.learned(id, level).gifts : colour >= 4, ...(grow && data.learned(id, level)) });
}
async function main() {
  const [ids, mode = 'new', stages = '12,30,50,85'] = process.argv.slice(2), { data, stage } = await table(), grow = mode !== 'old';
  for (const own of ids.split(',')) console.log(own.padEnd(12), mode, stages.split(',').map(Number).map((n) => { const one = stage(n); return middle(one, true, one.now * 0.5, Number(process.env.RUNS ?? 24), { own, grow, ups: upsAt(data, n, grow) }).toPrecision(3).padStart(6); }).join(' '));
}
module.exports = { upsAt };
if (require.main === module) main().catch((error) => { console.error(error); process.exit(1); });
