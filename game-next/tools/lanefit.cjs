// Pretended hands for 外卖守店 2.0 (src/game/lane-run.js), and how hard its stages are.
//   node tools/lanefit.cjs look 5 [runs]     one stage: how often it is won, how full the road is, when the cards come
//   node tools/lanefit.cjs fit 1-10 [part]   finds `tough` (TOUGH in lane-data.js) for each: won by a slow player who strengthens one dish about as often as `goal`
//   node tools/lanefit.cjs dishes 8          how strong each attack is against the others
const path = require('path'), { pathToFileURL } = require('url');
const root = path.join(__dirname, '..'), load = (file) => import(pathToFileURL(path.join(root, file)).href);
globalThis.location ??= { search: '?debug=1&show=order,look,two,more,rank,foes,grow,round,lane' };
/** Which attacks a player has learned by a stage (LEARNED below), and the level of his 头家 and of those dishes (菜升级: some cards open late). */
const LEARNED = [['ckt', 1], ['ohchien', 1], ['currymee', 11], ['cham', 11], ['sambalprawn', 21], ['yeesang', 31]], LEVEL = (n) => 6 + n * 0.95, SCHOOL = (n) => Math.min(50, Math.round(1 + n));
/** What the aid dishes he has learned by then add to each family (菜系): they are a good deal behind the dishes he attacks with. */
const HELPS = [['one', 1], ['many', 1], ['one', 11], ['many', 11], ['fire', 11], ['ice', 11], ['ice', 12], ['one', 21], ['fire', 21], ['ice', 23], ['bolt', 21], ['bolt', 22], ['many', 34], ['fire', 32], ['wind', 33], ['wind', 31], ['all', 34], ['all', 36]];
const kinAt = (n) => { const kin = {}; for (const [id, from] of HELPS) if (n >= from) kin[id] = (kin[id] ?? 1) + (id === 'all' ? 0.003 : 0.004) * 0.6 * SCHOOL(n - from + 1); return kin; };
/** hands: { focus: strengthens one dish (true) or takes whatever comes (false), taps: seconds between two taps, late: how long he looks at the cards } */
function play({ createLane, leadIn, forceAt, schooled }, { stage, tough, seed = 1, focus = true, taps = 2.2, main = null, dt = 1 / 30, skills = [], hero = 'chen', ...rest }, look) {
  const mix = seed * 7919 + 13, known = LEARNED.filter(([, at]) => stage >= at).map(([id]) => id), first = main && main !== 'roti' ? main : known[mix % known.length], others = known.filter((id) => id !== first); while (others.length > 4) others.splice((mix >> 3) % others.length, 1);        // five go along; the first of them is sure to be offered at once
  const menu = ['roti', first, ...others].map((id) => { const up = id === 'roti' ? undefined : { crit: 0, lure: 1, ...schooled(id, SCHOOL(stage)) }; return { id, price: 8, hit: up ? up.hit : 1, up }; });
  const game = createLane({ stage, menu, seed, tough, force: forceAt(stage), rep: forceAt(stage).trust, lead: leadIn(LEVEL(stage)), kin: kinAt(stage), hero, skills, ...rest }), { state } = game;
  let roll = seed * 9301 + 49297, wait = 1, peak = 0, sum = 0, ticks = 0, want = main, most = 0; const rnd = () => (roll = (roll * 16807) % 2147483647) / 2147483647, marks = [];
  while (!state.over && ticks < 60000) {
    const events = game.step(dt); ticks++; look?.(game, events); for (const e of events) if (e.type === 'hit' && e.n > most) most = e.n;
    if (state.reel) { const { frame } = state.reel, i = frame.findIndex((one) => one.gold); marks.push(['evo', state.wave, state.t]); game.evolve(i < 0 ? Math.floor(rnd() * frame.length) : i); continue; }
    if (state.pick) {
      marks.push(['card', state.wave, state.t]);
      if (!want && focus) want = state.pick.find(({ from }) => from === 'join')?.dish ?? 'roti';
      const worth = (c) => (!focus ? rnd() : c.from === 'join' ? (c.dish === want ? 9 : state.dishes.length < 3 ? 3 : 0.5) : c.from === 'shop' ? (c.id === 'mend' ? (state.rep < state.full * 0.5 ? 8 : 0.4) : 2.5) : c.dish === want ? 5 + c.rare + rnd() * 0.5 : 1 + rnd());
      game.take(state.pick.map((c, i) => [worth(c), i]).sort((a, b) => b[0] - a[0])[0][1]); continue;
    }
    peak = Math.max(peak, state.mons.length); sum += state.mons.length;
    if (state.ult?.left <= 0 && (state.kings.length || state.mons.filter((m) => m.y < -8).length > 5)) game.useUlt();
    state.crew.forEach((c, i) => { if (c.left <= 0 && state.mons.length > 6) game.useSkill(i); });
    if (taps && (wait -= dt) <= 0) { wait = taps; const k = state.kings.find((one) => one.count > 0); if (k) { wait = 0.6; if (rnd() < 0.8) game.aim(k.x, k.y, true); } else { const near = [...state.mons].filter((m) => m.y < 5).sort((a, b) => a.y - b.y)[0]; if (near) game.aim(near.x, near.y, true); } }
  }
  return { ...game.result(), wave: state.wave, peak, mean: sum / ticks, marks, most, state };
}
module.exports = { play };
async function main() {
  const [what = 'look', range = '5', extra = '24'] = process.argv.slice(2), [a, b = a] = range.split('-').map(Number);
  const lane = await load('src/game/lane-data.js'), run = await load('src/game/lane-run.js'), data = await load('src/game/guard-data.js'), kit = { createLane: run.createLane, leadIn: lane.leadIn, forceAt: data.forceAt, schooled: lane.schooled };
  const many = (stage, tough, n, how = {}, from = 0) => { const all = Array.from({ length: n }, (_, i) => play(kit, { stage, tough, seed: from + i + 1, ...how })), mean = (f) => all.reduce((s, o) => s + f(o), 0) / n; return { all, won: mean((o) => o.won), rep: mean((o) => (o.won ? o.rep / o.full : 0)), stars: mean((o) => o.stars === 3), seconds: mean((o) => o.seconds), peak: mean((o) => o.peak), mean: mean((o) => o.mean), level: mean((o) => o.level), sent: mean((o) => o.sent), best: mean((o) => o.best) }; };
  for (let stage = a; stage <= b; stage++) {
    const tough = Number(process.env.TOUGH ?? lane.toughAt(stage));
    if (what === 'look') {
      const say = (name, how) => { const r = many(stage, tough, Number(extra), how); console.log(`${stage} ${name}: won ${(r.won * 100).toFixed(0)}% rep ${(r.rep * 100).toFixed(0)}% three ${(r.stars * 100).toFixed(0)}% sec ${r.seconds.toFixed(0)} peak ${r.peak.toFixed(0)} mean ${r.mean.toFixed(1)} level ${r.level.toFixed(1)} sent ${r.sent.toFixed(0)} lost in ${r.all.filter((o) => !o.won).map((o) => o.wave).join(' ')}`); return r; };
      const r = say('slow, one dish', { taps: 3 }), one = r.all[0]; console.log('   cards at', one.marks.map(([k, w, t]) => `${k === 'evo' ? '*' : ''}${t.toFixed(0)}(${w})`).join(' '), '| dealt', one.dealt.map((d) => `${d.id} ${(d.share * 100).toFixed(0)}% ${d.cards}c ${d.evo}e`).join(', '));
      say('no taps, one dish', { taps: 0 }); say('quick, one dish', { taps: 1 }); say('slow, any card', { taps: 3, focus: false });
    }
    if (what === 'fit') {
      const kind = stage % 10 === 0 ? 2 : stage % 5 === 0 ? 1 : 0, goal = stage < 5 ? 0.94 : stage < 10 ? 0.85 : stage === 10 ? 0.72 : (stage < 31 ? [0.88, 0.8, 0.7] : stage < 61 ? [0.8, 0.72, 0.62] : [0.72, 0.65, 0.55])[kind], strong = (n) => data.forceAt(n).hit * lane.leadIn(LEVEL(n)); let at = Math.log(process.env.GUESS ? 0.6 * strong(stage) / strong(10) : tough), n = 0, sum = 0;
      const near = !!process.env.NEAR; for (let i = 0; i < (near ? 60 : 90); i++) { const o = play(kit, { stage, tough: Math.exp(at), seed: 500 + i, taps: 3 }), step = i < (near ? 8 : 24) ? 0.4 : 0.14; at += o.won ? step * (1 - goal) : -step * goal; if (i >= (near ? 16 : 40)) { sum += at; n++; } }
      const found = Math.exp(sum / n), r = many(stage, found, 24, { taps: 3 }, 900), any = many(stage, found, 16, { taps: 3, focus: false }, 900); console.log(JSON.stringify({ stage, tough: Number(found.toPrecision(3)), won: r.won, rep: Number(r.rep.toFixed(2)), three: Number(r.stars.toFixed(2)), any: any.won, seconds: Math.round(r.seconds), peak: Math.round(r.peak), most: Math.round(Math.max(...r.all.map((o) => o.most))), level: Number(r.level.toFixed(1)) }));
    }
    if (what === 'dishes') for (const main of ['roti', ...LEARNED.filter(([, at]) => stage >= at).map(([id]) => id)]) { let at = Math.log(tough), n = 0, sum = 0; for (let i = 0; i < 96; i++) { const o = play(kit, { stage, tough: Math.exp(at), seed: 50 + i, taps: 3, main }), step = i < 12 ? 0.6 : i < 32 ? 0.3 : 0.14; at += o.won ? step / 2 : -step / 2; if (i >= 32) { sum += at; n++; } } console.log(stage, main, Math.exp(sum / n).toPrecision(3)); }
  }
}
if (require.main === module) main();
