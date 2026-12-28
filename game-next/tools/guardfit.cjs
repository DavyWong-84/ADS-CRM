// How hard the hundred stages of 外卖守店 are: finds `tough` for each with the pretended hands of guardbot.cjs, so that an ordinary
// player who strengthens one dish wins about as often as `goal` says. Run it in parts that work at the same time:
//   for i in 0 1 2 3; do node tools/guardfit.cjs $i/4 > part$i & done; wait; cat part? | node tools/guardfit.cjs table
// prints the lines for STAGES in src/game/guard-data.js. `where` says in which round runs are lost; `check` instead of `fit` tries the numbers that are in there; `hands` shows what clumsy and good hands reach (won, 信誉 left).
const path = require('path'), { pathToFileURL } = require('url'), { playGuard } = require('./guardbot.cjs');
const root = path.join(__dirname, '..'), load = (file) => import(pathToFileURL(path.join(root, file)).href);
const between = (list, x) => { const i = list.findIndex(([at]) => at >= x); if (i < 0) return list.at(-1)[1]; if (i === 0) return list[0][1]; const [a, u] = list[i - 1], [b, v] = list[i]; return u + ((v - u) * (x - a)) / (b - a); };
// What a player has at the stage where he should be (tools/freeplayer.cjs, a year `json pace free` and `full`): the stage goes by the level of
// his 头家 (LEVEL: 40 at stage 25, 71 at stage 55 after half a year with both cards, 100 at stage 80 after a whole one). At one level the two of them are
// about as strong, he who never pays only comes there two and a half times as late; the better of the two counts here. From stage 80 on the level stands
// still, there is only what staff can still become: at the hundredth a dozen S on duty, the three who take a skill along with three stars.
// Not so the first twenty-three stages: 外卖 opens after 1-10, on the first day, so one gets there with hardly anything (level 6 at the fifth, 8 at the tenth, 16 at the fifteenth).
// Their `tough` was set by hand from whole years of freeplayer.cjs: up to the tenth nearly always won at once, also by who strengthens one dish and nothing else; then from a few tries each to about twenty. Do not take the numbers of `fit` for them.
const LEVEL = [[1, 5], [5, 15], [10, 24], [15, 29], [20, 35], [25, 40], [35, 50], [45, 61], [55, 71], [65, 84], [80, 100], [100, 100]];
const POWER = [[1, 130], [5, 170], [8, 500], [10, 700], [12, 950], [15, 1270], [18, 1720], [20, 1850], [22, 2210], [25, 2450], [28, 2780], [33, 2950], [35, 3130], [38, 3450], [40, 3730], [43, 4030], [50, 4100], [60, 4200], [80, 4450], [100, 6600]];
const REP = [[1, 110], [5, 111], [8, 121], [10, 124], [12, 133], [15, 138], [18, 149], [20, 168], [22, 176], [25, 185], [30, 191], [33, 218], [35, 229], [40, 247], [43, 277], [50, 290], [60, 310], [70, 330], [80, 345], [100, 390]];
const FOOD_GRADE = [[1, 1], [10, 1.1], [15, 1.3], [18, 1.55], [22, 2], [100, 2]], SKILL_GRADE = [[1, 2.5], [10, 3], [35, 3.4], [80, 3.7], [90, 4], [100, 4]], STARS = [[80, 0], [100, 0.12]];
// The first four are won by who takes whatever card comes. `tough` is looked for where every second run is won (that is where it can be measured best) and then
// raised by HARD: who comes to a stage at its level loses there more often than not, and gets through with a few levels more, better cards or one more star.
const FIRSTS = [0, 0.95, 0.9, 0.85, 0.75], HARD = [[5, 1], [8, 1.1], [10, 1.25], [12, 1.45], [15, 1.75], [20, 2.25], [25, 2.7], [35, 3.2], [55, 3.4], [80, 3.2], [100, 2.8]];
const crowdAt = (n) => Number(between([[1, 0.8], [10, 0.95], [40, 1.05], [100, 1.2]], n).toFixed(2));
const goalOf = (n) => (n < 5 ? FIRSTS[n] : n === 5 ? 0.75 : between([[6, 0.8], [9, 0.65], [11, 0.5], [100, 0.5]], n));

async function main() {
  const power_ = Number(process.env.POWER ?? 0), [part = '0/1', what = 'fit', only = ''] = process.argv.slice(2);
  const data = await load('src/game/guard-data.js'), run = await load('src/game/guard-run.js'), { DISHES_BY_VENUE, order } = await dishes(), { swapWorth } = await load('src/game/cards.js'), guard = await load('src/game/guard.js');
  if (part === 'table') return table(data);
  if (process.env.BOSSK) data.BOSS.life = data.BOSS.life.map((x) => x * Number(process.env.BOSSK));
  const [mine, of] = part.split('/').map(Number), stages = only ? only.split(',').map(Number) : Array.from({ length: 100 }, (_, i) => i + 1);
  for (const stage of stages) {
    if ((stage + Math.floor((stage - 1) / 4)) % of !== mine) continue;
    const power = power_ || Math.round(between(POWER, stage)), rep = Math.round(between(REP, stage)), skill = between(SKILL_GRADE, stage), more = between(STARS, stage), lead = data.leadOf(between(LEVEL, stage)), food = between(FOOD_GRADE, stage), trait = data.traitAt(stage);
    const known = DISHES_BY_VENUE.slice(0, data.venueAt(stage)).flat().filter((id) => data.FOOD[id] && !data.FOOD[id].later), worth = (id) => (data.FOOD[id].good?.includes(trait) ? 4 : 0) + (['one', 'crit'].includes(data.FOOD[id].role) && data.bossOf(stage) ? 2 : 0);
    const attack = known.filter(data.attacks).sort((a, b) => worth(b) - worth(a) || known.indexOf(a) - known.indexOf(b)), aid = known.filter((id) => !data.attacks(id)).slice(0, 2);
    const faces = [[0, 8, 4], [6, 1, 2], [11, 7, 4], [9, 2, 5]], crowd = crowdAt(stage);
    const team = { sums: Object.fromEntries(order.map((id) => [id, power / 5])), good: {} };
    // each run another choice of what he takes along: some fit well, some less
    const holding = (id) => ['hold', 'holds'].includes(data.FOOD[id].role), help = stage >= data.SPRINT.from && attack.find(holding);
    const play = (seed, tough, focus, aims, own = null, { holds = true, look, crew = null, helps = aid } = {}) => { const first = own ?? attack[seed % Math.min(3, attack.length)], rest = attack.filter((id) => id !== first), two = rest.slice(0, 2), three = help && ![first, ...two].some(holding) ? [first, two[0], help] : [first, ...two], menu = [data.BASE, ...(first === data.BASE ? rest.slice(0, 3) : three), ...helps].map((id) => ({ id, price: data.FOOD[id].price ?? PRICE[id], grade: id === data.BASE ? 0 : food })); return playGuard({ run }, { stage, tough, lead, crowd, usual: rep, menu, team, rep, skills: crew ?? (stage < 3 ? [] : faces[seed % 4].slice(0, data.takesAt(stage - 1))).map((id, i) => ({ id, grade: Math.min(4, Math.floor(skill + ((seed + i) % 3) / 3)), more })), hero: ['chen', 'lin', 'mei', 'hui'][(seed >> 1) % 4], seed: seed + stage * 101, focus: focus ? first : null, holds, aims, dt: 1 / Number(process.env.HZ ?? 20) }, look); };
    const rate = (tough, count, focus = true, aims = 1, from = 0) => { const all = Array.from({ length: count }, (_, i) => play(i + from, tough, focus, aims)), mean = (f) => all.reduce((sum, one) => sum + f(one), 0) / count; return { won: mean((o) => o.won), rep: mean((o) => (o.won ? o.rep / o.full : 0)), three: mean((o) => o.stars === 3), seconds: mean((o) => o.seconds), sent: mean((o) => o.sent), best: mean((o) => o.best), peak: mean((o) => o.peak), counter: mean((o) => o.counter), tips: mean((o) => o.tips), orders: mean((o) => o.orders), exp: mean((o) => o.level) }; };
    let tough = data.stageAt(stage).tough;
    if (what === 'hands') { const say = (focus, aims) => { const r = rate(tough, 16, focus, aims, 700); return `${r.won.toFixed(2)} (${r.rep.toFixed(2)})`; }; console.log(`stage ${stage} tough ${tough}: takes any card: wild ${say(false, -1)} never ${say(false, 0)} ordinary ${say(false, 1)} | one dish: wild ${say(true, -1)} never ${say(true, 0)} ordinary ${say(true, 1)} well ${say(true, 2)}`); continue; }
    if (what === 'where') {
      const say = (count, from, k, focus, more) => { const all = Array.from({ length: count }, (_, i) => play(i + from, tough * k, focus, 1, null, more)), ends = all.filter((o) => !o.won).map((o) => o.wave).sort((a, b) => a - b); return `${count - ends.length}/${count} (${ends.join(' ')})`; };
      for (const k of (process.env.KS ?? '0.6,0.8,1,1.25').split(',').map(Number)) console.log(`stage ${stage} tough ${(tough * k).toPrecision(3)}: one dish ${help ? 'and one that holds ' : ''}${say(16, 40, k, true)} | ${help ? `without that ${say(16, 40, k, true, { holds: false })} | ` : ''}mixed ${say(10, 90, k, false)}`);
      continue;
    }
    if (what === 'control' && help) {      // how much harder an evening he can hold who brings on a dish that holds them back, than one who does not; only with a dish that does not do so itself
      const mine = attack.filter((id) => !holding(id)).slice(0, 3), climb = (holds) => { let at = Math.log(tough * Number(process.env.KS ?? 0.1)), step = 0.5, last = 0, sum = 0, n = 0; const ends = []; for (let i = 0; i < 40; i++) { const o = play(i * 3 + 700, Math.exp(at), true, 1, mine[i % mine.length], { holds }); if (!o.won) ends.push(o.wave); const by = o.won ? 1 : -1; if (last && by !== last) step = Math.max(0.14, step * 0.7); last = by; at += by * step; if (i >= 14) { sum += at; n++; } } return [Math.exp(sum / n), ends.sort((a, b) => a - b)]; };
      const [a, ea] = climb(true), [b, eb] = climb(false);
      console.log(`stage ${stage}: with ${a.toPrecision(3)}, without ${b.toPrecision(3)}, x${(a / b).toFixed(2)} | lost in ${ea.join(' ')} | ${eb.join(' ')}`);
      continue;
    }
    if (what === 'ss') {      // how much harder an evening he can hold with an SS than with the same one as an S of five stars: an SS without and with five stars of his own; the hidden ones as S, SS, SS of five stars. FACES=0,12
      for (const face of (process.env.FACES ?? Object.keys(data.SKILLS).join(',')).split(',').map(Number)) {
        const sign = data.SIGNS[face]?.dish, own = sign && data.attacks(sign) ? sign : 'ckt', helps = sign && !data.attacks(sign) ? [sign, sign === 'teh' ? 'toast' : 'teh'] : aid, pair = [8, 4, 2].filter((id) => id !== face).slice(0, 2).map((id) => ({ id, grade: 4, more: 0.2 })), runs = Number(process.env.RUNS ?? 40);
        const climb = (crew) => { let at = Math.log(tough * Number(process.env.KS ?? 0.3)), step = 0.5, last = 0, sum = 0, n = 0, burnt = 0; for (let i = 0; i < runs; i++) { const o = play(i * 3 + 700, Math.exp(at), true, 1, own, { crew, helps }), by = o.won ? 1 : -1; burnt += o.seconds; if (last && by !== last) step = Math.max(0.14, step * 0.7); last = by; at += by * step; if (i >= runs * 0.35) { sum += at; n++; } } return Math.exp(sum / n); };
        const base = climb([{ id: 1, grade: 4, more: 0.2 }, ...pair].filter((one, i, all) => all.findIndex(({ id }) => id === one.id) === i)), ways = face >= 12 ? [['S', 4, 0], ['S5', 4, 0.2], ['SS', 5, 0], ['SS5', 5, 0.5]] : [['S5', 4, 0.2], ['SS', 5, 0], ['SS5', 5, 0.5]];
        console.log(`stage ${stage} ${String(face).padStart(2)} ${data.SKILLS[face].name} (${own}): ${ways.map(([name, grade, more]) => `${name} x${(climb([{ id: face, grade, more }, ...pair]) / base).toFixed(2)}`).join('  ')}   against 甜笑迷人 S5 ${base.toPrecision(3)}`);
      }
      continue;
    }
    if (what === 'runners' && help) {      // how many of those that run get in, with and without a dish that holds them back
      for (const holds of [true, false]) { let in_ = 0, ran = 0, held = 0, all = 0, won = 0; const at = []; for (let i = 0; i < 12; i++) { const seen = new Set(), over = new Set(); let on = 0; won += play(i + 40, tough * Number(process.env.KS ?? 1), true, 1, null, { holds, look: (g, events) => { for (const m of g.state.mons) if (m.runner && !seen.has(m)) seen.add(m); for (const m of seen) if (m.tired) over.add(m); for (const e of events) { if (e.type === 'in') { all++; if (e.runner) in_++; } if (e.type === 'join' && holding(e.id)) on = g.state.wave; } } }).won; ran += seen.size; held += over.size; at.push(on); } console.log(`stage ${stage} ${holds ? 'with' : 'without'}: won ${won}/12, got in ${Math.round(all / 12)} of them ${Math.round(in_ / 12)} runners; ran ${Math.round(ran / 12)}, held ${Math.round(held / 12)}; came on in round ${at.join(' ')}`); }
      continue;
    }
    if (what === 'numbers') {      // what stands over the orders: the middle one and the biggest of a run, ordinary and critical, of those that are not fire
      const all = [], crits = [], tops = [];
      for (let i = 0; i < 12; i++) { let top = [0, 0]; const best = {}; play(i + 40, tough * Number(process.env.KS ?? 1), true, 1, null, { look: (g, events) => { for (const e of events) if (e.type === 'hit' && !e.soft) { (e.crit ? crits : all).push(e.n); const at = e.crit ? 1 : 0; if (e.n > top[at]) { top[at] = e.n; best[at] = e.feat; } } } }); tops.push([...top, best[1]]); }
      const mid = (list, at) => [...list].sort((a, b) => a - b)[Math.floor(list.length * at)];
      console.log(`stage ${stage} power ${power}: ordinary ${mid(all, 0.5)}, one of ten over ${mid(all, 0.9)}, most ${tops.map(([a]) => a).sort((a, b) => a - b).join(' ')} | critical ${mid(crits, 0.5)}, ${mid(crits, 0.9)}, most ${tops.map(([, b, c]) => b + (c ?? '')).join(' ')}`);
      continue;
    }
    if (what === 'dishes') {      // how strong each is, with all that comes along by then: up a step after a run that was won, down after one that was lost
      for (const id of [...attack, data.BASE]) { let k = Math.log(tough * 0.6), sum = 0, n = 0; for (let i = 0; i < 16; i++) { k += play(i * 7 + 2000, Math.exp(k), true, 1, id).won ? 0.3 : -0.3; if (i > 4) { sum += k; n++; } } console.log(JSON.stringify({ stage, dish: id, trait, good: !!data.FOOD[id].good?.includes(trait), tough: Number(Math.exp(sum / n).toPrecision(3)) })); }
      continue;
    }
    if (what === 'who') { for (let i = 0; i < 48; i++) { const o = play(i + 1000, tough * Number(process.env.KS ?? 1), true, 1), d = o.guard.state.dishes.reduce((best, one) => (one.cards > best.cards ? one : best)); console.log(JSON.stringify({ stage, dish: d.id, won: o.won, wave: o.wave, cards: d.cards, strong: d.strong ?? [], n: d.n, hit: Math.round(d.hit), every: +d.every.toFixed(2) })); } continue; }
    if (what === 'fit') {
      // a little harder after a run that was won, a little easier after one that was lost, so that it comes to stand where the goal is; from what is in there now
      const goal = Math.min(0.97, goalOf(stage)); let at = Math.log((tough * Number(process.env.KS ?? 1)) / 1.6), sum = 0, n = 0;
      for (let i = 0; i < 48; i++) { const step = i < 14 ? 0.5 : 0.26; at += play(i, Math.exp(at), stage > 4, 1).won ? step * (1 - goal) : -step * goal; if (i >= 18) { sum += at; n++; } }
      tough = Number((Math.exp(sum / n) * between(HARD, stage)).toFixed(3));
    }
    const usual = rate(tough, 16, true, 1, 300), mixed = rate(tough, process.env.QUICK ? 1 : 10, false, 1, 400), best = rate(tough, process.env.QUICK ? 1 : 8, true, 2, 500), net = guard.billOf(usual, Object.fromEntries(data.FEE_ORDER.map((id) => [id, 0])), data.teamPowers(team.sums).price).net;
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
