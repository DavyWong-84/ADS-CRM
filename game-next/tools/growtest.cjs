#!/usr/bin/env node
// What a dish of 外卖守店 grows into (src/game/guard-grow.js): cards that come one after the other, the 飞饼 that takes something from a dish,
// 终极版 at the tenth card, and what a dish learns by its level. On its own, as foestest.cjs: the live game plays without them.   node tools/growtest.cjs
globalThis.location ??= { search: '?debug=1&show=ss,fests,court,guide,rank,more,two,foes,grow' };
const assert = require('node:assert/strict'), path = require('path'), { pathToFileURL } = require('url'), sims = require('./simtest.cjs');
const load = (file) => import(pathToFileURL(path.join(__dirname, '..', 'src', file)).href), failed = []; let passed = 0;
function test(name, body) { try { body(); passed++; console.log(`ok    ${name}`); } catch (error) { failed.push(name); console.log(`FAIL  ${name}\n      ${String(error.stack).split('\n').slice(0, 9).join('\n      ')}`); } }

(async () => {
  await sims.ready(); const [tables, run, guard, saves] = await Promise.all(['guard-data', 'guard-run', 'guard', 'save'].map((name) => load(`game/${name}.js`)));
  const { CHAINS, CHANGES, EVOLVES, LAST, MIXES, MIX, GROWS, AT, GROWN, GUARD, FOOD_IDS, attacks, rungsOf, learned } = tables, ALL = Object.keys(CHAINS), TOP = 50;
  const force = { hit: 400, guard: 0, trust: 300, cut: 0, crit: 0, hurt: 0, boss: 0 }, dish = (id, level = 1) => ({ id, grade: 0, up: { ...learned(id, level), gift: learned(id, level).gifts } });
  /** A run in which `choose(cards, state)` says which card he takes; `look` sees every step. */
  function play({ stage = 45, menu, seed = 5, tough = 0.02, most = 40000 }, choose, look = () => {}) {
    const one = run.createGuard({ stage, menu, force, rep: 9e6, tough, seed }), { state } = one;
    for (let i = 0; i < most && !state.over; i++) { const events = one.step(1 / 30) ?? []; look(state, events, one); if (state.pick) one.take(Math.max(0, choose(state.pick, state))); }
    return state;
  }
  const prefer = (id, ...from) => (cards, state) => { const on = state.dishes.some((d) => d.id === id); if (!on) return cards.findIndex((c) => c.dish === id); for (const f of from) { const at = cards.findIndex((c) => c.dish === id && c.from === f); if (at >= 0) return at; } const at = cards.findIndex((c) => c.dish === id); return at >= 0 ? at : 0; };

  test('every dish that attacks has two new cards, one after the other, a 终极版 with three red cards, and ten steps to learn', () => {
    const mains = FOOD_IDS.filter((id) => attacks(id) && EVOLVES[id] && id !== 'roti');
    assert.deepEqual([...ALL].sort(), [...mains].sort()); assert.deepEqual(Object.keys(GROWS).sort(), [...ALL].sort()); assert.deepEqual(Object.keys(LAST).sort(), [...ALL, 'roti'].sort());
    const names = [];
    for (const id of ALL) {
      const [[a, one], [b, two], ...rest] = Object.entries(CHAINS[id]); assert.equal(rest.length, 0); assert.ok(one.after in CHANGES[id], `${id} ${one.after}`); assert.equal(two.after, a); names.push(one.name, two.name, LAST[id].name);
      const rungs = rungsOf(id); assert.deepEqual(rungs.map(({ level }) => level), AT); assert.deepEqual(rungs.map(({ kind }) => kind), ['more', 'card', 'more', 'card', 'more', 'gift', 'more', 'last', 'last', 'gift']);
      for (const { kind, stat } of rungs) if (kind === 'more') assert.ok(stat in CHANGES[id] || stat in CHAINS[id], `${id} ${stat}`);
      assert.equal(LAST[id].picks.length, 3); assert.ok(b);
    }
    assert.equal(new Set(names).size, names.length);
  });
  test('what a dish has learned never shrinks: nothing at 1, the first card at 11, the second at 21, a card for nothing at 31, two at 50', () => {
    for (const id of ALL) {
      const at = (level) => learned(id, level), none = at(1); assert.deepEqual([none.opens, none.gifts, none.lasts.length, none.ease.length, Object.keys(none.plus).length], [0, 0, 0, 0, 0]);
      assert.deepEqual([10, 11, 20, 21, TOP].map((l) => at(l).opens), [0, 1, 1, 2, 2]); assert.deepEqual([30, 31, 49, TOP].map((l) => at(l).gifts), [0, 1, 1, 2]); assert.deepEqual([40, 41, 45].map((l) => at(l).lasts.length), [0, 1, 2]);
    }
  });
  test('a card comes only after the one before it was taken, a single time, and only when the dish has learned it', () => {
    for (const id of ALL) for (const [level, opens] of [[1, 0], [15, 1], [TOP, 2]]) {
      const chain = Object.entries(CHAINS[id]), seen = new Set(), taken = {};
      play({ menu: [dish('roti'), dish(id, level)], stage: 90 }, (cards, state) => {
        const d = state.dishes.find((one) => one.id === id);
        for (const c of cards) if (c.from === 'dish' && c.dish === id && c.stat in CHAINS[id]) { seen.add(c.stat); assert.ok((d.had[CHAINS[id][c.stat].after] ?? 0) > 0, `${id} ${c.stat} before ${CHAINS[id][c.stat].after}`); assert.ok(!taken[c.stat], `${id} ${c.stat} twice`); }
        const want = [...chain.map(([stat]) => stat).reverse(), chain[0][1].after]; let at = -1;
        for (const stat of want) if (at < 0) at = cards.findIndex((c) => c.dish === id && c.stat === stat && c.from === 'dish');
        if (at < 0) at = prefer(id, 'dish')(cards, state);
        if (cards[at]?.from === 'dish' && cards[at].stat in CHAINS[id]) taken[cards[at].stat] = 1;
        return at;
      });
      assert.ok(seen.size <= opens, `${id} at ${level}: ${[...seen]}`); if (opens === 2) assert.ok(seen.size >= 1, `${id} never`);
    }
  });
  test('the fifth card brings the three strong ones, the tenth the red ones, for everybody, whatever the level of the dish; both count as a card', () => {
    for (const id of [...ALL, 'roti']) {
      const got = []; let last = null;
      const state = play({ menu: id === 'roti' ? [dish('roti'), dish('ckt')] : [dish('roti'), dish(id)], stage: 90 }, (cards, s) => { const d = s.dishes.find((one) => one.id === id); if (['strong', 'last'].includes(cards[0].from) && cards[0].dish === id) { got.push([cards[0].from, d.cards, cards.length]); assert.ok(cards.every((c) => c.dish === id && (c.stat === 'every' ? c.to < c.was : c.to > c.was)), `${id} ${cards.map((c) => `${c.was}>${c.to}`)}`); return 0; } return prefer(id, 'dish')(cards, s); });
      last = state.dishes.find((one) => one.id === id);
      assert.deepEqual(got, [['strong', 5, 3], ['last', 10, 3]], id); assert.ok(last.last && last.called === LAST[id].name && last.cards >= 11, `${id} ${last.called}`);
    }
  });
  test('every 终极版 hits, and nothing in it is out of the numbers', () => {
    for (const id of [...ALL, 'roti']) {
      let hits = 0, sum = 0;
      play({ menu: id === 'roti' ? [dish('roti'), dish('ckt')] : [dish('roti'), dish(id, TOP)], stage: 90, tough: 4 }, prefer(id, 'last', 'strong', 'dish'), (state, events) => { const d = state.dishes.find((one) => one.id === id); if (!d?.last) return; for (const e of events) if (e.type === 'hit') { assert.ok(Number.isFinite(e.n), `${id} ${e.n}`); hits++; sum += e.n; } for (const m of state.mons) assert.ok([m.x, m.y, m.hp].every(Number.isFinite), id); });
      assert.ok(hits > 200 && sum > 0, `${id} ${hits}`);
    }
  });
  test('the 飞饼 takes something from one dish that is on with two cards or more, and from one only', () => {
    for (const id of Object.keys(MIXES)) {
      const took = [], others = Object.keys(MIXES).filter((one) => one !== id);
      const state = play({ menu: [dish('roti'), dish(id), ...others.map((one) => dish(one))], stage: 90 }, (cards, s) => {
        for (const c of cards) if (c.from === 'mix') { assert.equal(took.length, 0, 'a second one'); assert.ok(s.dishes.find((d) => d.id === c.mix).cards >= MIX.cards); }
        const at = cards.findIndex((c) => c.from === 'mix' && c.mix === id); if (at >= 0) { took.push(id); return at; }
        const own = cards.findIndex((c) => c.from !== 'mix' && c.dish === id); return own >= 0 ? own : Math.max(0, cards.findIndex((c) => c.from !== 'mix'));
      });
      assert.deepEqual([took, state.dishes[0].mix], [[id], id]);
    }
  });
  test('gifts lie in the dish as it comes on', () => {
    for (const [level, cards] of [[1, 1], [31, 2], [TOP, 3]]) { let d = null; play({ menu: [dish('roti'), dish('ckt', level)], most: 4000 }, (all, s) => { d ??= null; return prefer('ckt', 'dish')(all, s); }, (state) => { d ??= state.dishes.find(({ id }) => id === 'ckt') && { ...state.dishes.find(({ id }) => id === 'ckt') }; }); assert.equal(d.cards, cards, `${level}`); }
  });
  test('the extra toughness of the orders goes up and down gently from stage to stage', () => {
    assert.equal(GROWN.length, GUARD.stages); for (const [i, n] of GROWN.entries()) { assert.ok(n >= 0.95 && n < 12, `${i + 1} ${n}`); if (i) assert.ok(n / GROWN[i - 1] < 1.3 && n / GROWN[i - 1] > 0.75, `${i + 1} ${n}`); }
  });
  test('the level of a dish in the save is what counts', () => {
    const save = saves.defaultSave(), at = (level) => { save.kit.dishes = { ...save.kit.dishes, ckt: level }; return guard.dishUp(save, 'ckt'); };
    assert.deepEqual([1, 11, 21, 31, 50].map((l) => [at(l).opens, at(l).gift]), [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]]);
  });
  console.log(`${passed} ok, ${failed.length} failed`); process.exitCode = failed.length ? 1 : 0;
})();
