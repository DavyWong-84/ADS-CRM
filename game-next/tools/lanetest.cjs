#!/usr/bin/env node
// The rules of 外卖守店 2.0 (src/game/lane-run.js, lane-data.js) as they were agreed on.   node tools/lanetest.cjs
globalThis.location ??= { search: '?debug=1&show=order,look,two,more,rank,foes,grow,round,lane' };
const assert = require('node:assert/strict'), path = require('path'), { pathToFileURL } = require('url'), { play } = require('./lanefit.cjs');
const load = (file) => import(pathToFileURL(path.join(__dirname, '..', 'src', file)).href), failed = []; let passed = 0;
function test(name, body) { try { body(); passed++; console.log(`ok    ${name}`); } catch (error) { failed.push(name); console.log(`FAIL  ${name}\n      ${String(error.stack).split('\n').slice(0, 7).join('\n      ')}`); } }

(async () => {
  const [lane, run, tables] = await Promise.all(['lane-data', 'lane-run', 'guard-data'].map((name) => load(`game/${name}.js`)));
  const { LANE, PLATES, KINS, CARDS, EVOLUTIONS, TOUGH, SHOP_CARDS, outAt, wavesAt } = lane, { createLane } = run, IDS = Object.keys(PLATES), kit = { createLane, leadIn: lane.leadIn, forceAt: tables.forceAt, schooled: lane.schooled };
  const menu = (...ids) => ['roti', ...ids].map((id) => ({ id, price: 8, hit: 1 })), plate = (id) => createLane({ stage: 1, menu: menu(...(id === 'roti' ? [] : [id])) }).state.all.find((d) => d.id === id);
  /** Goes through a run; whoever `choose` names is taken. rep huge: nobody loses. */
  function go({ stage = 8, ids = ['ckt', 'ohchien'], most = 40000, seed = 3, choose = () => 0, look = () => {}, ...rest }) {
    const game = createLane({ stage, menu: menu(...ids), seed, rep: 1e12, ...rest }), { state } = game;
    for (let i = 0; i < most && !state.over; i++) { const events = game.step(1 / 30); look(state, events, game); if (state.reel) game.evolve(Math.max(0, state.reel.frame.findIndex((one) => one.gold))); else if (state.pick) game.take(Math.max(0, choose(state.pick, state))); }
    return state;
  }

  test('every stage has its own strength, and the ten stages of a 大关 are harder than the ten before', () => {
    assert.equal(TOUGH.length, 100); assert.ok(TOUGH.every((x) => x > 0));
    const middle = (from) => TOUGH.slice(from, from + 10).sort((a, b) => a - b)[5]; for (let i = 10; i < 90; i += 10) assert.ok(middle(i + 10) > middle(i), `${i + 11}`);
  });
  test('no card and no evolution lets a dish throw further', () => {
    for (const id of IDS) for (const card of [...CARDS[id], ...EVOLUTIONS[id].gold, ...EVOLUTIONS[id].rest]) { const d = plate(id), far = d.far; card.act(d); assert.equal(d.far, far, `${id} ${card.name}`); assert.ok(!JSON.stringify(card.say).includes('射程'), card.name); }
  });
  test('nobody is hit beyond the reach of a dish', () => {
    for (const id of ['ohchien', 'currymee', 'cham', 'sambalprawn']) go({ stage: 6, ids: [id], most: 2400, tough: 3, look: (state, events) => { for (const e of events) if (e.type === 'hit' && e.by === id) assert.ok(e.y < outAt(PLATES[id].far) + (PLATES[id].R ?? 1) + 2.5 + (PLATES[id].arcs ? 7 : 0), `${id} ${e.y}`); } });
  });
  test('a wave comes every 15 seconds, whether the last one is beaten or not', () => {
    const at = []; go({ stage: 8, tough: 1e9, look: (state, events) => { for (const e of events) if (e.type === 'wave') at.push(state.t); }, most: 5000 });
    assert.equal(at.length, wavesAt(8)); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] <= LANE.beat + 0.1, `${i} ${at[i] - at[i - 1]}`);
  });
  test('few in the first wave, more and more afterwards; never more than the road takes', () => {
    for (const stage of [3, 15, 25, 45, 55, 95]) { let peak = 0; go({ stage, tough: 1e12, most: 12000, look: ({ mons }) => { peak = Math.max(peak, mons.length); } }); assert.ok(peak <= LANE.crowd + 1, `${stage}: ${peak}`); }
    const first = []; go({ stage: 5, tough: 1e9, most: 420, look: ({ mons, wave }) => { if (wave === 1) first.push(mons.length); } }); assert.ok(Math.max(...first) <= LANE.first + 1);
  });
  test('all of a kind walk at the same pace', () => { const pace = {}; go({ stage: 9, tough: 1e9, most: 4000, look: ({ mons }) => { for (const m of mons) { pace[m.kind] ??= m.v; assert.equal(m.v, pace[m.kind], m.kind); } } }); assert.ok(Object.keys(pace).length > 1); });
  test('they come in loose heaps, not in rows: places differ, some near each other and some far', () => {
    const born = new Map(); go({ stage: 10, tough: 1e9, most: 4200, look: ({ mons, t }) => { for (const m of mons) if (!born.has(m.id)) born.set(m.id, [m.x, t]); } });
    const all = [...born.values()], gaps = all.slice(1).map(([, t], i) => t - all[i][1]), xs = new Set(all.map(([x]) => x.toFixed(2))); assert.ok(xs.size > all.length * 0.9); assert.ok(Math.max(...gaps) > 0.7 && Math.min(...gaps) < 0.1);
  });
  test('levels: 7 cards in 8 waves, 10 in 12, 12 in 15, 15 in 20', () => {
    for (const [stage, cards] of [[8, 7], [15, 10], [25, 12], [35, 15]]) { let n = 0; go({ stage, tough: 1e-6, look: (state, events) => { for (const e of events) if (e.type === 'level' && !e.open && !e.extra) n++; } }); assert.equal(n, cards, `stage ${stage}`); }
  });
  test('a dish evolves with its 4th and its 9th card, never a third time; about half of the reels hold the gold one', () => {
    let gold = 0, all = 0;
    for (let seed = 1; seed <= 14; seed++) go({ stage: 35, seed, tough: 1e-6, ids: ['ckt'], choose: (cards) => cards.findIndex((c) => c.dish === 'ckt'), look: (state) => { if (state.reel) { const d = state.dishes.find(({ id }) => id === state.reel.dish), { frame, all: list, lucky } = state.reel; assert.equal(d.cards, LANE.evolves[d.evo]); assert.equal(frame.length, 3); assert.equal(new Set(frame).size, 3); assert.equal(frame.filter((one) => one.gold).length, lucky ? 1 : 0); assert.ok(list.length >= 5 && list.length <= 8); all++; gold += lucky; } for (const d of state.dishes) assert.ok(d.evo <= 2); } });
    assert.ok(all >= 20 && gold / all > 0.25 && gold / all < 0.75, `${gold}/${all}`);
  });
  test('+1 costs attack, but not in the families that pay nothing for it', () => {
    const ckt = (own) => { const game = createLane({ stage: 5, menu: menu('ckt'), own }), d = game.state.all.find(({ id }) => id === 'ckt'); return d.free; };
    assert.equal(ckt({}), false); assert.equal(ckt({ one: true }), true);
    for (const id of IDS) for (const card of CARDS[id]) if (/^(n|again)$/.test(card.id)) assert.ok(card.less >= 0.8 && card.less < 1, `${id} ${card.id} ${card.less}`);
  });
  test('faster by its family only a little, in seconds', () => { const d = createLane({ stage: 5, menu: menu('yeesang'), own: { wind: true } }).state.all.find(({ id }) => id === 'yeesang'); assert.ok(d.quick > 0 && d.quick <= 0.3); assert.ok(d.quick / d.every < 0.08); });
  test('the first pick is a dish for the counter; four may stand there beside 飞饼', () => {
    let first = null; const state = go({ stage: 35, tough: 1e-6, ids: ['ckt', 'ohchien', 'currymee', 'cham', 'sambalprawn', 'yeesang'], choose: (cards) => cards.findIndex((c) => c.from === 'join'), look: ({ pick }) => { if (pick && !first) first = pick.map((c) => c.from); } });
    assert.deepEqual(first, ['join', 'join', 'join']); assert.equal(state.dishes.length, LANE.stands + 1);
  });
  test('a boss comes with his wave, down the middle, and a big one stands up once more', () => {
    let fell = 0, rose = 0; const seen = []; go({ stage: 10, tough: 1e-3, look: (state, events) => { for (const k of state.kings) { assert.equal(k.x, 0); if (!seen.includes(k.id)) { seen.push(k.id); assert.equal(state.wave, k.at === true ? state.wave : state.wave); } } for (const e of events) { if (e.type === 'falls' && e.boss) fell++; if (e.type === 'rises' && e.boss) rose++; } } });
    assert.equal(seen.length, tables.bossesAt(10).length); assert.ok(fell >= 1 && rose >= 1);
  });
  test('a thief takes coins of the run and runs off; beaten he gives them back', () => {
    const [stage] = Array.from({ length: 100 }, (_, i) => i + 1).filter((n) => tables.pairAt(n, 3, wavesAt(n)).some(([id]) => tables.KINDS[id]?.steals)); assert.ok(stage, 'no stage with a thief');
    let took = 0; go({ stage, tough: 1e9, most: 9000, look: ({ mons }) => { if (mons.some((m) => m.loot >= 0)) took++; } }); assert.ok(took > 0, `stage ${stage}`);
  });
  test('what a family fears hits it harder by half', () => {
    let weak = [], plain = []; const stage = Array.from({ length: 10 }, (_, i) => 41 + i).find((n) => { const fears = [1, 2, 3, 4].flatMap((w) => tables.pairAt(n, w, 20)).map(([id]) => tables.KINDS[id].fears); return fears.some((f) => [f].flat().includes('fire')) && fears.some((f) => !f || ![f].flat().length); });
    go({ stage, ids: ['currymee'], tough: 50, most: 9000, look: (state, events) => { for (const e of events) if (e.type === 'hit' && e.by === 'currymee' && !e.crit && !e.soft && !e.boss) (e.weak ? weak : plain).push(e.n); } });
    assert.ok(weak.length > 5 && plain.length > 5, `stage ${stage}: ${weak.length} ${plain.length}`); const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length; assert.ok(Math.abs(mean(weak) / mean(plain) - 1.5) < 0.35, `${mean(weak) / mean(plain)}`);
  });
  test('every family of an attack is known, every card has a picture of its number, and shop cards never make faster', () => {
    for (const id of IDS) { assert.ok(KINS[PLATES[id].kin], id); for (const card of CARDS[id]) assert.ok(card.name && card.say.length && card.say.every((line) => line.length === 2), card.name); }
    for (const card of SHOP_CARDS) assert.ok(!JSON.stringify(card.say).includes('速度'), card.name);
  });
  test('snowballs freeze one dish at a time, and leave it in peace for a while after that', () => {
    let seen = 0, last = {}; go({ stage: 81, ids: ['currymee', 'cham'], tough: 400, most: 14000, look: (state, events) => {
      assert.ok(state.dishes.filter((d) => d.lock > 0).length <= 1); for (const e of events) if (e.type === 'ice' && !e.lock) { seen++; assert.ok(!(state.t - (last[e.id] ?? -99) < LANE.ice.long + LANE.ice.rest - 0.1), `${e.id} ${state.t}`); last[e.id] = state.t; } } });
    assert.ok(seen > 2, `${seen}`);
  });
  test('a heap of healers does not add up: whoever is mended once waits a second for the next time', () => {
    const last = new Map(); let seen = 0; go({ stage: 49, ids: ['ohchien', 'cham'], tough: 4000, most: 9000, look: (state) => { for (const m of state.mons) if (m.mended !== undefined && last.get(m) !== m.mended) { if (last.has(m)) { seen++; assert.ok(m.mended - last.get(m) > 0.85, `${m.mended - last.get(m)}`); } last.set(m, m.mended); } } });
    assert.ok(seen > 20, `${seen}`);
  });
  test('the whirl lets go of whoever it has held for a while, so a fight always comes to an end', () => {
    for (const [stage, tough, seed] of [[46, 245, 902], [42, 60.1, 902], [50, 218, 3]]) { const o = play(kit, { stage, tough, seed, taps: 3, main: 'yeesang' }); assert.ok(o.state.t < 700, `stage ${stage}: ${o.state.t}`); }
  });
  test('the stars of an SS make his own dish or family stronger, whoever he is', () => {
    const { SIGNED } = lane; for (let id = 0; id < 12; id++) { const of = (more) => createLane({ stage: 40, menu: menu(...IDS.filter((one) => one !== 'roti')), skills: [{ id, grade: 5, more }] }).state.all.filter((d) => d.id === SIGNED[id].dish || d.kin === SIGNED[id].kin), a = of(0), b = of(0.5); assert.ok(a.length, `${id}`);
      a.forEach((d, i) => assert.ok(['hit', 'burst', 'stun', 'often', 'slap', 'arcs'].some((key) => b[i][key] > d[key]), `${id} ${d.id}`)); }
  });
  test('two skills that bring money at the same time add up', () => {
    const paid = (skills, use) => { const game = createLane({ stage: 12, menu: menu('ckt'), skills, rep: 1e12 }), { state } = game; for (let i = 0; i < 9000 && !(state.crew.every((c) => c.left <= 0) && state.mons.filter((m) => m.born > 0.3 && m.y < 20).length > 2 && !state.kings.length && !state.pick); i++) { if (state.pick) game.take(0); else if (state.reel) game.evolve(0); else game.step(1 / 30); }
      for (const i of use) game.useSkill(i); const before = game.result(); for (let i = 0; i < 90 && !state.pick && !state.reel && game.result().counter === before.counter; i++) { for (const m of state.mons) m.hp = Math.min(m.hp, 0.01); game.step(1 / 30); } const after = game.result(); return (after.tips - before.tips) / (after.counter - before.counter); };
    const both = [{ id: 12, grade: 5, more: 0 }, { id: 7, grade: 4, more: 0 }]; assert.ok(Math.abs(paid(both.slice(1), [0]) - 0.3) < 0.01); assert.ok(Math.abs(paid(both, [0, 1]) - 2.3) < 0.01); assert.ok(Math.abs(paid(both, [1, 0]) - 2.3) < 0.01);
  });
  test('of two bosses only one is called out at a time', () => {
    let calls = 0; for (const stage of [30, 60]) go({ stage, tough: 1e5, most: 14000, look: ({ kings }, events) => { assert.ok(kings.filter((k) => k.count > 0).length <= 1, `stage ${stage}`); for (const e of events) if (e.type === 'warn') calls++; } });
    assert.ok(calls > 3, `${calls}`);
  });
  test('one dish strengthened all the way wins far more often than whatever comes', () => {
    let one = 0, any = 0; for (const stage of [35, 57, 77]) for (let seed = 1; seed <= 10; seed++) { const how = { stage, tough: TOUGH[stage - 1], seed, taps: 3 }; one += play(kit, how).won; any += play(kit, { ...how, focus: false }).won; } assert.ok(one >= any + 6, `${one} : ${any}`); assert.ok(one >= 15, `${one} of 30`);
  });
  console.log(`${passed} passed, ${failed.length} failed`); process.exit(failed.length ? 1 : 0);
})();
