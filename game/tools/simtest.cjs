#!/usr/bin/env node
// Tests of the game rules (src/game/sim.js, save.js, tutorial.js), a bot that plays every
// level through sim.hint(), and the table the star thresholds in data.js are calibrated
// with.
//
//   node tools/simtest.cjs             run every test and print the table; exit code 1 if a test fails
//   node tools/simtest.cjs --suggest   also print star thresholds worked out from the bot runs.
//                                      After changing level numbers, upgrade costs or rules:
//                                      paste them into data.js (STAGES.*.levels[].stars) and run again.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (file) => import(pathToFileURL(path.join(__dirname, '..', 'src', 'game', file)).href);

let data;
let createSim, levelVariants, variantSequences, dishIngredients;
let saves;
let createTutorial;
let stage;   // the hawker stall: the stage the rule tests run on

/* ---------------------------------------------------------------- harness */

const outcome = { passed: 0, failed: [] };

function test(name, body) {
  try {
    body();
    outcome.passed++;
  } catch (err) {
    outcome.failed.push(name);
    console.log(`FAIL  ${name}\n      ${String(err.stack || err).split('\n').slice(0, 8).join('\n      ')}`);
  }
}

function near(actual, expected, tolerance, what = 'value') {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${what}: expected ${expected} +/- ${tolerance}, got ${actual}`);
}

const mean = (list) => list.reduce((sum, x) => sum + x, 0) / list.length;
const round1 = (x) => Math.round(x * 10) / 10;

// Same generator as the sim's, for the bot's own dice and for picking test seeds.
function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* --------------------------------------------------------------- fixtures */

const DT = 0.05;            // frame length used by the tests, seconds
const EXACT = 1e-9;
const TICK = DT + EXACT;    // how far the time an event is seen at can be from its exact time
const CKT = ['prawn', 'kwayteow', 'sprout'];
const HOKKIEN = ['prawn', 'yellowmee', 'darksoy'];

const baseLoadout = () => saves.computeLoadout(saves.defaultSave(), 'hawker', data);

// A one-customer level that orders plain 炒粿条; tests change what they are about.
function testLevel(changes) {
  return {
    id: 'test', name: 'test', recipes: ['ckt'], mods: [], modChance: 0, twoItems: 0,
    customers: 1, arrive: [5, 5], maxWaiting: 1, patience: 40, types: ['uncle'], stars: [10, 20, 30],
    ...changes,
  };
}

// A running level plus the conveniences the tests need: a log of every event with the
// time it was seen (`at`), and short names for the actions.
function start(levelChanges = {}, { loadout = {}, seed = 1, content = {} } = {}) {
  const sim = createSim({
    level: testLevel(levelChanges), stage, data: { ...data, ...content },
    loadout: { ...baseLoadout(), ...loadout }, seed,
  });
  const events = [];
  const collect = () => { for (const evt of sim.drainEvents()) events.push({ at: sim.state.time, ...evt }); };
  const run = {
    sim,
    state: sim.state,
    events,
    wok: (i = 0) => sim.state.slots[i],
    of: (type) => events.filter((evt) => evt.type === type),
    tick(dt = DT) { sim.update(dt); collect(); },
    wait(seconds, dt = DT) {
      const end = sim.state.time + seconds - EXACT;
      while (sim.state.time < end) run.tick(dt);
    },
    until(condition, limit = 600) {
      const end = sim.state.time + limit;
      while (!condition()) {
        assert.ok(sim.state.time < end && sim.state.phase === 'running', 'the awaited condition never came');
        run.tick();
      }
    },
    untilEvent(type, n = 1) { run.until(() => run.of(type).length >= n); return run.of(type)[n - 1]; },
    tap(id) { const result = sim.tapIngredient(id); collect(); return result; },
    slot(id = 'wok0') { const result = sim.tapSlot(id); collect(); return result; },
    hold(i = 0) { const result = sim.tapHold(i); collect(); return result; },
    dump(id = 'wok0') { const result = sim.dump(id); collect(); return result; },
    // puts the ingredients in, commits and waits until the dish is done
    cook(ingredients, slotId = 'wok0') {
      for (const id of ingredients) assert.equal(run.tap(id).slotId, slotId, `${id} goes to ${slotId}`);
      assert.deepEqual(run.slot(slotId), { ok: true, action: 'cook' });
      run.until(() => sim.state.slots.find((slot) => slot.id === slotId).state === 'done');
    },
    // follows the hints without delay until one more customer has paid
    serveOne({ lateBy = 0 } = {}) {
      const paidBefore = run.of('customerPaid').length;
      while (run.of('customerPaid').length === paidBefore) {
        assert.equal(sim.state.phase, 'running', 'the level ended before a customer paid');
        const hint = sim.hint();
        if (!hint) { run.tick(); continue; }
        const servesFromFire = hint.kind === 'slot' && sim.state.slots.find((slot) => slot.id === hint.id).state === 'done';
        if (servesFromFire && lateBy) run.wait(lateBy);
        const result = act(sim, hint);
        collect();
        assert.ok(result.ok, `hint ${JSON.stringify(hint)} was refused: ${result.reason}`);
      }
      return run.of('customerPaid')[paidBefore];
    },
  };
  return run;
}

function act(sim, { kind, id }) {
  if (kind === 'ingredient') return sim.tapIngredient(id);
  if (kind === 'slot') return sim.tapSlot(id);
  if (kind === 'dump') return sim.dump(id);
  return sim.tapHold(id);
}

// The orders of the first customers of a level for a seed, without playing it.
function ordersOf(levelChanges, seed, content) {
  const run = start({ ...levelChanges, patience: 1000 }, { seed, content });
  const count = Math.min(run.state.customersTotal, levelChanges.maxWaiting ?? 1);
  run.untilEvent('customerArrive', count);
  return run.of('customerArrive').map((evt) => ({ type: evt.customer.type, keys: evt.customer.items.map((item) => item.key) }));
}

function findSeed(levelChanges, wanted, content) {
  for (let seed = 1; seed < 2000; seed++) if (wanted(ordersOf(levelChanges, seed, content))) return seed;
  throw new Error('no seed gives the wanted customers');
}

const allLevels = () => data.STAGE_ORDER.filter((id) => data.STAGES[id])
  .flatMap((stageId) => data.STAGES[stageId].levels.map((level) => ({ stageId, stage: data.STAGES[stageId], level })));

/* ------------------------------------------------------- tests: the recipe rule */

// Ingredient orders that complete more than one dish.
function sharedIngredientLists(variants) {
  const owner = new Map();
  const clashes = [];
  for (const variant of variants) {
    for (const sequence of variantSequences(variant)) {
      const list = `${variant.station}: ${sequence.join(' ')}`;
      if (owner.has(list) && owner.get(list) !== variant.key) clashes.push(`${list} = ${owner.get(list)} and ${variant.key}`);
      owner.set(list, variant.key);
    }
  }
  return clashes;
}

function recipeTests() {
  test('variants: each enabled recipe with each subset of the mods the level allows', () => {
    const level = testLevel({ recipes: ['ckt', 'hokkien'], mods: ['ckt.egg', 'ckt.spicy', 'ckt.noSprout'] });
    const variants = levelVariants(level, data);
    assert.deepEqual(variants.map((v) => v.key).sort(), [
      'ckt', 'ckt+egg', 'ckt+egg+noSprout', 'ckt+egg+noSprout+spicy', 'ckt+egg+spicy',
      'ckt+noSprout', 'ckt+noSprout+spicy', 'ckt+spicy', 'hokkien',
    ]);
    const loaded = variants.find((v) => v.key === 'ckt+egg+noSprout+spicy');
    assert.deepEqual(loaded.mods, ['egg', 'noSprout', 'spicy']);
    assert.deepEqual(loaded.base, ['prawn', 'kwayteow']);
    assert.deepEqual(loaded.extras, ['egg', 'sambal']);
    assert.equal(loaded.station, 'wok');
    assert.deepEqual(dishIngredients({ recipe: 'ckt', mods: ['egg', 'spicy'] }, data), ['prawn', 'kwayteow', 'sprout', 'egg', 'sambal']);
    assert.deepEqual(dishIngredients({ recipe: 'ckt', mods: ['noSprout'] }, data), ['prawn', 'kwayteow']);
  });

  test('variants: extras fit anywhere after the first base ingredient, never before it', () => {
    const one = variantSequences({ base: ['a', 'b', 'c'], extras: ['x'] }).map((s) => s.join(''));
    assert.deepEqual(one.sort(), ['abcx', 'abxc', 'axbc']);
    const two = variantSequences({ base: ['a', 'b', 'c'], extras: ['x', 'y'] });
    assert.equal(two.length, 12);
    assert.ok(two.every((s) => s[0] === 'a' && s.join('').replace(/[xy]/g, '') === 'abc'));
  });

  test('UNIQUENESS: no two variants of a level share an ingredient list', () => {
    for (const { level } of allLevels()) {
      assert.deepEqual(sharedIngredientLists(levelVariants(level, data)), [], level.id);
    }
    // and not even with every mod of every recipe switched on, so new levels are free to mix them
    for (const stageId of Object.keys(data.STAGES)) {
      const recipes = data.STAGES[stageId].recipes;
      const everything = testLevel({ recipes, mods: recipes.flatMap((r) => Object.keys(data.RECIPES[r].mods).map((m) => `${r}.${m}`)) });
      assert.deepEqual(sharedIngredientLists(levelVariants(everything, data)), [], `${stageId} with all mods`);
    }
  });

  test('UNIQUENESS: the check does catch a clash', () => {
    const RECIPES = {
      plain: { station: 'wok', steps: ['prawn', 'egg'], mods: { more: { add: 'sprout' } } },
      other: { station: 'wok', steps: ['prawn', 'sprout', 'egg'], mods: {} },
    };
    const level = testLevel({ recipes: ['plain', 'other'], mods: ['plain.more'] });
    assert.deepEqual(sharedIngredientLists(levelVariants(level, { ...data, RECIPES })), ['wok: prawn sprout egg = plain+more and other']);
  });

  test('prefix rule: an ingredient that fits no enabled dish is refused and ruins nothing', () => {
    const run = start();
    const wok = run.wok();
    assert.deepEqual(wok.next, ['prawn']);
    assert.deepEqual(run.tap('egg'), { ok: false, reason: 'not-used' });        // ckt.egg is not enabled here
    assert.deepEqual(run.tap('yellowmee'), { ok: false, reason: 'not-used' });  // nor is 福建面
    assert.deepEqual(run.tap('kwayteow'), { ok: false, reason: 'no-slot' });    // used, but not first
    assert.equal(wok.state, 'empty');
    assert.deepEqual(run.tap('prawn'), { ok: true, slotId: 'wok0', queued: false });
    assert.equal(wok.state, 'building');
    run.wait(1);
    assert.deepEqual(run.tap('sprout'), { ok: false, reason: 'no-slot' });      // 粿条 comes before 豆芽
    assert.deepEqual(run.tap('prawn'), { ok: false, reason: 'no-slot' });
    assert.deepEqual(wok.contents, ['prawn']);
    assert.deepEqual(wok.next, ['kwayteow']);
    assert.equal(wok.match, null);
    assert.ok(run.tap('kwayteow').ok);
    run.wait(1);
    assert.ok(run.tap('sprout').ok);
    assert.deepEqual(wok.contents, CKT);
    assert.equal(wok.match.key, 'ckt');
    assert.deepEqual(wok.next, []);
    assert.deepEqual(run.of('reject').map((evt) => `${evt.kind} ${evt.id} ${evt.reason}`), [
      'ingredient egg not-used', 'ingredient yellowmee not-used', 'ingredient kwayteow no-slot',
      'ingredient sprout no-slot', 'ingredient prawn no-slot',
    ]);
  });

  test('prefix rule: one first ingredient can still become several dishes', () => {
    const run = start({ recipes: ['ckt', 'hokkien'] });
    run.tap('prawn');
    assert.deepEqual(run.wok().next.sort(), ['kwayteow', 'yellowmee']);
    run.tap('yellowmee');
    assert.deepEqual(run.wok().next, ['darksoy']);
    run.tap('darksoy');
    assert.equal(run.wok().match.key, 'hokkien');
  });

  test('extras: accepted at any place after the first ingredient, once', () => {
    const places = [['prawn', 'egg', 'kwayteow', 'sprout'], ['prawn', 'kwayteow', 'egg', 'sprout'], ['prawn', 'kwayteow', 'sprout', 'egg']];
    for (const order of places) {
      const run = start({ mods: ['ckt.egg'] });
      for (const id of order) assert.ok(run.tap(id).ok, `${id} in ${order}`);
      assert.equal(run.wok().match.key, 'ckt+egg', String(order));
    }
    const run = start({ mods: ['ckt.egg'] });
    assert.equal(run.tap('egg').reason, 'no-slot', 'an extra is never the first ingredient');
    run.tap('prawn');
    assert.ok(run.tap('egg').ok);
    assert.equal(run.tap('egg').reason, 'no-slot', 'one 加蛋 is one egg');
  });

  test('skip mods: the dish is complete without the skipped ingredient, and mods combine', () => {
    const plain = start();
    plain.tap('prawn');
    plain.tap('kwayteow');
    assert.equal(plain.wok().match, null, 'without the mod two ingredients are not a dish');

    const run = start({ mods: ['ckt.noSprout', 'ckt.egg', 'ckt.spicy'] });
    run.tap('prawn');
    run.tap('kwayteow');
    assert.equal(run.wok().match.key, 'ckt+noSprout');
    run.tap('sambal');
    assert.equal(run.wok().match.key, 'ckt+noSprout+spicy');
    run.tap('egg');
    assert.equal(run.wok().match.key, 'ckt+egg+noSprout+spicy');
    assert.deepEqual(run.wok().match.mods, ['egg', 'noSprout', 'spicy']);
    run.tap('sprout');
    assert.equal(run.wok().match.key, 'ckt+egg+spicy', 'adding the sprouts after all makes the unskipped dish');
  });

  test('incomplete: tapping a half-built slot is refused and says what is missing', () => {
    const idle = start();
    idle.tap('prawn');
    assert.deepEqual(idle.slot(), { ok: false, reason: 'incomplete', missing: ['kwayteow', 'sprout'] });
    assert.deepEqual(idle.of('reject')[0].missing, ['kwayteow', 'sprout'], 'the event carries the list too');

    // with an order waiting, "missing" is about that order, not the shortest dish
    const run = start({ mods: ['ckt.egg'], modChance: 1 });
    run.untilEvent('customerArrive');
    run.tap('prawn');
    run.tap('kwayteow');
    assert.deepEqual(run.slot().missing, ['sprout', 'egg']);
    assert.deepEqual(run.sim.tapSlot('wok9'), { ok: false, reason: 'empty' });
  });
}

/* ---------------------------------------------------- tests: slots and timing */

function slotTests() {
  const { addTime, doneWindow, perfectWindow, cleanTime } = data.STATIONS.wok;
  const cktCook = data.RECIPES.ckt.cook;

  test('queued taps: fast taps wait their turn, none is lost', () => {
    const run = start();
    const taps = CKT.map((id) => run.tap(id));
    assert.deepEqual(taps.map((t) => t.queued), [false, true, true]);
    assert.deepEqual(run.wok().contents, ['prawn']);
    assert.deepEqual(run.wok().pending, ['kwayteow', 'sprout']);
    assert.equal(run.wok().addT, 0);
    assert.equal(run.wok().match.key, 'ckt', 'match already counts the queued taps');
    run.wait(3 * addTime + 0.2);
    assert.deepEqual(run.wok().contents, CKT);
    assert.deepEqual(run.wok().pending, []);
    assert.equal(run.wok().addT, 1);
    const adds = run.of('add');
    assert.deepEqual(adds.map((evt) => [evt.slotId, evt.ingredient, evt.index]), [['wok0', 'prawn', 0], ['wok0', 'kwayteow', 1], ['wok0', 'sprout', 2]]);
    adds.forEach((evt, i) => near(evt.at, i * addTime, TICK, `time of add ${i}`));
  });

  test('queued taps: a commit while ingredients settle is accepted and fires when they are in', () => {
    const run = start();
    CKT.forEach((id) => run.tap(id));
    assert.deepEqual(run.slot(), { ok: true, action: 'cook' });
    const wok = run.wok();
    assert.equal(wok.state, 'building');
    assert.equal(wok.dish.key, 'ckt', 'the committed dish is known at once');
    assert.equal(wok.match, null);
    assert.deepEqual(wok.next, []);
    assert.deepEqual(run.slot(), { ok: false, reason: 'cooking' });
    assert.deepEqual(run.tap('prawn'), { ok: false, reason: 'no-slot' }, 'a committed slot takes nothing more');
    assert.equal(run.of('cookStart').length, 0);
    const started = run.untilEvent('cookStart');
    near(started.at, 3 * addTime, TICK, 'cooking starts when the third ingredient has settled');
    assert.equal(started.dish.key, 'ckt');
    assert.equal(wok.state, 'cooking');
    assert.deepEqual(wok.contents, CKT);
    near(run.untilEvent('cookDone').at, 3 * addTime + cktCook, TICK, 'done time');
  });

  test('timing does not depend on the frame rate', () => {
    for (const dt of [0.1, 1 / 60, 0.013]) {
      const run = start();
      CKT.forEach((id) => run.tap(id));
      run.slot();
      while (run.of('burn').length === 0) run.tick(dt);
      near(run.of('cookStart')[0].at, 3 * addTime, dt + EXACT, `cook start at dt ${dt}`);
      near(run.of('cookDone')[0].at, 3 * addTime + cktCook, dt + EXACT, `done at dt ${dt}`);
      near(run.of('burn')[0].at, 3 * addTime + cktCook + doneWindow, dt + EXACT, `burn at dt ${dt}`);
    }
  });

  test('cooking: progress, done, the perfect window, burning, cleaning', () => {
    const run = start({ patience: 1000 });
    run.cook(CKT);
    const wok = run.wok();
    const doneAt = run.of('cookDone')[0].at;
    assert.equal(wok.cookT, 1);
    assert.equal(wok.dish.key, 'ckt');
    assert.equal(wok.perfect, true);
    run.wait(perfectWindow - 0.2);
    assert.equal(wok.perfect, true, 'still perfect just inside the window');
    run.wait(0.4);
    assert.equal(wok.perfect, false, 'no longer perfect just outside');
    assert.equal(wok.state, 'done');
    near(wok.doneT, (run.state.time - doneAt) / doneWindow, TICK / doneWindow, 'doneT');
    const burn = run.untilEvent('burn');
    near(burn.at - doneAt, doneWindow, TICK, 'burn time');
    assert.equal(wok.state, 'burnt');
    assert.equal(wok.dish, null);
    assert.equal(run.sim.result().burnt, 1);
    assert.deepEqual(run.sim.hint(), { kind: 'slot', id: 'wok0' }, 'trashing a burnt slot is the hint');
    assert.deepEqual(run.slot(), { ok: true, action: 'trash' });
    assert.equal(wok.state, 'cleaning');
    assert.deepEqual(wok.contents, []);
    assert.deepEqual(run.slot(), { ok: false, reason: 'cleaning' });
    assert.deepEqual(run.tap('prawn'), { ok: false, reason: 'no-slot' });
    const trashedAt = run.state.time;
    run.until(() => wok.state === 'empty');
    near(run.state.time - trashedAt, cleanTime, TICK, 'cleaning time');
    assert.deepEqual(run.of('trash').map((evt) => evt.slotId), ['wok0']);
    assert.ok(run.tap('prawn').ok);
  });

  test('burn window: upgrades stretch it, the perfect window stays', () => {
    const run = start({ patience: 1000 }, { loadout: { doneWindowMul: 2 } });
    run.cook(CKT);
    const doneAt = run.of('cookDone')[0].at;
    run.wait(perfectWindow + 0.2);
    assert.equal(run.wok().perfect, false);
    near(run.untilEvent('burn').at - doneAt, 2 * doneWindow, TICK, 'burn time');
  });

  test('flags.noBurn: nothing burns while it is set', () => {
    const run = start({ patience: 1000 });
    run.state.flags.noBurn = true;
    run.cook(CKT);
    run.wait(3 * doneWindow);
    assert.equal(run.wok().state, 'done');
    assert.equal(run.wok().perfect, true);
    assert.equal(run.wok().doneT, 0);
    run.state.flags.noBurn = false;
    run.untilEvent('burn');
  });

  test('cooking speed: recipe time x loadout.cookMul', () => {
    const run = start({ recipes: ['hokkien'] }, { loadout: { cookMul: 0.5 } });
    HOKKIEN.forEach((id) => run.tap(id));
    run.slot();
    const started = run.untilEvent('cookStart').at;
    run.wait(0.25 * data.RECIPES.hokkien.cook);
    near(run.wok().cookT, 0.5, 0.06, 'half way after a quarter of the recipe time');
    near(run.untilEvent('cookDone').at - started, 0.5 * data.RECIPES.hokkien.cook, TICK, 'cook time');
  });

  test('dump: throws away whatever is in the slot, then the slot is cleaned', () => {
    const run = start();
    assert.deepEqual(run.dump(), { ok: false, reason: 'empty' });
    run.tap('prawn');
    assert.deepEqual(run.dump(), { ok: true, action: 'trash' });
    assert.equal(run.wok().state, 'cleaning');
    assert.deepEqual(run.dump(), { ok: false, reason: 'cleaning' });
    run.until(() => run.wok().state === 'empty');

    CKT.forEach((id) => run.tap(id));
    run.slot();
    assert.ok(run.dump().ok, 'a committed dish that is still settling');
    assert.deepEqual([run.wok().contents, run.wok().pending, run.wok().dish], [[], [], null]);
    run.until(() => run.wok().state === 'empty');
    assert.equal(run.of('cookStart').length, 0);

    CKT.forEach((id) => run.tap(id));
    run.slot();
    run.until(() => run.wok().state === 'cooking');
    assert.ok(run.dump().ok, 'while cooking');
    run.until(() => run.wok().state === 'empty');
    assert.equal(run.of('cookDone').length, 0);
    assert.equal(run.of('trash').length, 3);
    assert.equal(run.state.heat, 0, 'dumping costs time, not 镬气');
  });

  test('routing: an ingredient goes to the slot whose order needs it', () => {
    const twoWoks = { loadout: { slots: { wok: 2 } } };
    const run = start({ customers: 2, maxWaiting: 2, arrive: [0.2, 0.2], patience: 1000 }, twoWoks);
    run.untilEvent('customerArrive', 2);
    assert.equal(run.tap('prawn').slotId, 'wok0');
    assert.equal(run.tap('prawn').slotId, 'wok1', 'the first wok cannot take a second prawn');
    assert.equal(run.tap('kwayteow').slotId, 'wok0', 'ties go to the lower index');
    assert.equal(run.tap('kwayteow').slotId, 'wok1');
    assert.equal(run.tap('sprout').slotId, 'wok0');
    run.slot('wok0');
    assert.equal(run.tap('sprout').slotId, 'wok1');
    assert.equal(run.tap('sprout').reason, 'no-slot');
  });

  test('routing: an extra goes into the order that asked for it, not into another wok', () => {
    const level = { recipes: ['ckt', 'ohchien'], mods: ['ckt.egg'], customers: 2, maxWaiting: 2, arrive: [0.2, 0.2], patience: 1000 };
    const twoWoks = { loadout: { slots: { wok: 2 } } };

    // one 炒粿条 and one 蚝煎: the egg starts the 蚝煎 instead of spoiling the finished 炒粿条
    let seed = findSeed(level, (orders) => orders[0].keys[0] === 'ckt' && orders[1].keys[0] === 'ohchien');
    let run = start(level, { ...twoWoks, seed });
    run.untilEvent('customerArrive', 2);
    CKT.forEach((id) => run.tap(id));
    assert.equal(run.tap('egg').slotId, 'wok1');
    assert.equal(run.wok(0).match.key, 'ckt');
    assert.deepEqual(run.wok(1).next, ['oyster']);

    // two 炒粿条加蛋: the egg belongs in the wok
    seed = findSeed({ ...level, modChance: 1 }, (orders) => orders[0].keys[0] === 'ckt+egg' && orders[1].keys[0] === 'ckt+egg');
    run = start({ ...level, modChance: 1 }, { ...twoWoks, seed });
    run.untilEvent('customerArrive', 2);
    CKT.forEach((id) => run.tap(id));
    assert.equal(run.tap('egg').slotId, 'wok0');
    assert.equal(run.wok(0).match.key, 'ckt+egg');

    // nobody there yet: the tap continues the dish that is under way
    run = start(level, twoWoks);
    CKT.forEach((id) => run.tap(id));
    assert.equal(run.tap('egg').slotId, 'wok0');
  });
}

/* ------------------------------------------------ tests: customers and money */

function customerTests() {
  const cktCook = data.RECIPES.ckt.cook;
  const fullTip = round1(data.RECIPES.ckt.price * 0.3 * 1.3);   // 安哥, full patience, perfect serve

  test('arrivals: first at 1.0 s, then a gap within level.arrive, only into a free position', () => {
    const level = { customers: 8, arrive: [2, 3], maxWaiting: 2, patience: 6 };
    for (const seed of [1, 2, 3, 4, 5]) {
      const run = start(level, { seed });
      let present = 0;
      let mostPresent = 0;
      while (run.state.phase === 'running') {
        run.tick();
        present = run.state.customers.filter(Boolean).length;
        mostPresent = Math.max(mostPresent, present);
      }
      const arrivals = run.of('customerArrive');
      const gone = run.of('customerGone').map((evt) => evt.at);
      assert.equal(arrivals.length, 8);
      assert.deepEqual(arrivals.map((evt) => evt.customer.uid), [1, 2, 3, 4, 5, 6, 7, 8]);
      near(arrivals[0].at, 1.0, TICK, 'first arrival');
      assert.ok(mostPresent <= 2, 'never more than maxWaiting at the counter');
      assert.ok(arrivals.every((evt) => evt.customer.pos < 2 && evt.customer.state === 'arriving' && evt.customer.patience === 1));
      let heldUp = 0;
      for (let i = 1; i < arrivals.length; i++) {
        const gap = arrivals[i].at - arrivals[i - 1].at;
        assert.ok(gap >= 2 - EXACT, `gap ${gap} is at least arrive[0]`);
        if (gap > 3 + TICK) {
          heldUp++;
          assert.ok(gone.some((at) => Math.abs(at - arrivals[i].at) < EXACT), 'a late customer comes the moment a position frees up');
        }
      }
      assert.ok(heldUp > 0, 'the test level does fill its counter');
    }
  });

  test('arrivals: a random free position', () => {
    const first = new Set();
    for (let seed = 1; seed <= 40; seed++) {
      const run = start({ customers: 3, maxWaiting: 3, arrive: [1, 1] }, { seed });
      run.untilEvent('customerArrive', 3);
      const positions = run.of('customerArrive').map((evt) => evt.customer.pos);
      assert.deepEqual([...positions].sort(), [0, 1, 2]);
      first.add(positions[0]);
    }
    assert.deepEqual([...first].sort(), [0, 1, 2]);
  });

  test('flags.noSpawn: nobody comes while it is set', () => {
    const run = start();
    run.state.flags.noSpawn = true;
    run.wait(5);
    assert.equal(run.of('customerArrive').length, 0);
    assert.equal(run.state.phase, 'running');
    run.state.flags.noSpawn = false;
    run.tick();
    assert.equal(run.of('customerArrive').length, 1);
  });

  test('orders: recipes, mods and second dishes follow the level odds', () => {
    const level = data.STAGES.hawker.levels.find((l) => l.twoItems > 0 && l.modChance > 0);
    const fast = { ...level, customers: 60, arrive: [0.1, 0.1], patience: 0.2 };
    const counts = { customers: 0, items: 0, two: 0, recipes: {}, types: {}, ckt: 0, cktEgg: 0 };
    for (let seed = 1; seed <= 150; seed++) {
      const run = start(fast, { seed });
      run.untilEvent('end');
      for (const { customer } of run.of('customerArrive')) {
        counts.customers++;
        counts.types[customer.type] = (counts.types[customer.type] || 0) + 1;
        assert.ok(customer.items.length === 1 || customer.items.length === 2);
        if (customer.items.length === 2) {
          counts.two++;
          assert.notEqual(customer.items[0].key, customer.items[1].key, 'the second dish differs from the first');
        }
        for (const item of customer.items) {
          counts.items++;
          counts.recipes[item.recipe] = (counts.recipes[item.recipe] || 0) + 1;
          assert.ok(level.recipes.includes(item.recipe));
          assert.ok(item.mods.every((mod) => level.mods.includes(`${item.recipe}.${mod}`)), `${item.key} only has allowed mods`);
          assert.deepEqual(item.mods, [...item.mods].sort());
          assert.equal(item.key, [item.recipe, ...item.mods].join('+'));
          assert.equal(item.served, false);
          if (item.recipe === 'ckt') { counts.ckt++; if (item.mods.includes('egg')) counts.cktEgg++; }
        }
      }
    }
    assert.equal(counts.customers, 150 * 60);
    near(counts.two / counts.customers, level.twoItems, 0.02, 'share of two-dish orders');
    near(counts.cktEgg / counts.ckt, level.modChance, 0.03, 'share of 炒粿条 with 加蛋');
    for (const recipe of level.recipes) near(counts.recipes[recipe] / counts.items, 1 / level.recipes.length, 0.03, `share of ${recipe}`);
    for (const type of level.types) near(counts.types[type] / counts.customers, 1 / level.types.length, 0.02, `share of ${type}`);
  });

  test('patience: starts after the 0.8 s walk, runs down over level x type x loadout seconds', () => {
    const run = start({ types: ['office'], patience: 40 }, { loadout: { patienceMul: 1.15 } });
    const patienceMax = 40 * data.CUSTOMER_TYPES.office.patience * 1.15;
    const arrive = run.untilEvent('customerArrive');
    const customer = run.state.customers[0];
    assert.equal(customer.uid, 1);
    run.wait(0.7);
    assert.equal(customer.state, 'arriving');
    assert.equal(customer.patience, 1);
    run.wait(10);
    assert.equal(customer.state, 'waiting');
    near(customer.patience, 1 - (run.state.time - arrive.at - 0.8) / patienceMax, EXACT, 'patience after 10 s');
    const lost = run.untilEvent('customerLost');
    near(lost.at - arrive.at, 0.8 + patienceMax, TICK, 'time until the customer gives up');
    assert.deepEqual([lost.uid, lost.pos], [1, 0]);
    assert.deepEqual([customer.state, customer.angry, customer.patience, customer.paid], ['leaving', true, 0, 0]);
    assert.deepEqual([run.state.lost, run.state.served, run.state.customersDone], [1, 0, 1]);
    assert.equal(run.state.phase, 'running', 'the level waits for the customer to walk away');
    const gone = run.untilEvent('customerGone');
    near(gone.at - lost.at, 1.0, TICK, 'leaving takes a second');
    assert.equal(run.state.customers[0], null);
  });

  test('flags.noPatience: nobody loses patience while it is set', () => {
    const run = start();
    run.state.flags.noPatience = true;
    run.wait(200);
    assert.equal(run.state.customers[0].patience, 1);
    run.state.flags.noPatience = false;
    run.wait(1);
    assert.ok(run.state.customers[0].patience < 1);
  });

  test('payment: price + mods + priceAdd, tip by patience, type, upgrades and a perfect serve', () => {
    const level = { mods: ['ckt.egg', 'ckt.spicy'], modChance: 1, types: ['tourist'] };
    const loadout = { priceAdd: { ckt: 2 }, tipMul: 1.25 };
    const price = data.RECIPES.ckt.price + 2 + data.RECIPES.ckt.mods.egg.price + data.RECIPES.ckt.mods.spicy.price;

    const run = start(level, { loadout });
    run.untilEvent('customerArrive');
    const customer = run.state.customers[0];
    assert.equal(customer.items[0].key, 'ckt+egg+spicy');
    run.cook([...CKT, 'egg', 'sambal']);
    const patience = customer.patience;
    assert.ok(patience < 1 && patience > 0.5);
    assert.deepEqual(run.slot(), { ok: true, action: 'serve', uid: 1 });
    const tip = round1(price * 0.3 * patience * data.CUSTOMER_TYPES.tourist.tip * 1.25 * 1.3);
    const paid = run.of('customerPaid')[0];
    assert.deepEqual(paid, { at: paid.at, type: 'customerPaid', uid: 1, pos: 0, amount: round1(price + tip), tip });
    const served = run.of('itemServed')[0];
    assert.deepEqual(served, { at: served.at, type: 'itemServed', uid: 1, pos: 0, index: 0, dish: { recipe: 'ckt', mods: ['egg', 'spicy'], key: 'ckt+egg+spicy' }, perfect: true, from: 'wok0' });
    assert.equal(run.state.money, paid.amount);
    assert.deepEqual([customer.paid, customer.state, customer.angry, customer.items[0].served], [paid.amount, 'leaving', false, true]);
    assert.deepEqual([run.state.served, run.state.customersDone], [1, 1]);
    assert.equal(run.wok().state, 'empty', 'the wok is free right after serving');

    // the same dish served after the perfect window: no x1.3
    const late = start(level, { loadout });
    late.untilEvent('customerArrive');
    late.cook([...CKT, 'egg', 'sambal']);
    late.wait(data.STATIONS.wok.perfectWindow + 0.5);
    const latePatience = late.state.customers[0].patience;
    late.slot();
    assert.equal(late.of('itemServed')[0].perfect, false);
    assert.equal(late.of('customerPaid')[0].tip, round1(price * 0.3 * latePatience * data.CUSTOMER_TYPES.tourist.tip * 1.25));
  });

  test('payment: a two-dish order pays once, after the second dish; the first gives patience back', () => {
    const run = start({ recipes: ['ckt', 'hokkien'], twoItems: 1, patience: 30 });
    run.untilEvent('customerArrive');
    const customer = run.state.customers[0];
    assert.equal(customer.items.length, 2);
    const steps = { ckt: CKT, hokkien: HOKKIEN };
    const [first, second] = customer.items.map((item) => item.recipe);
    run.wait(8);
    run.cook(steps[second]);          // the second dish of the order first: any order of serving is fine
    const before = customer.patience;
    assert.deepEqual(run.slot(), { ok: true, action: 'serve', uid: 1 });
    assert.equal(run.of('itemServed')[0].index, 1);
    assert.equal(run.of('customerPaid').length, 0);
    assert.equal(run.state.money, 0);
    assert.equal(customer.state, 'waiting');
    near(customer.patience, before + 0.2, EXACT, 'patience after the first dish');
    run.cook(steps[first]);
    const then = customer.patience;
    run.slot();
    const prices = [data.RECIPES[second].price, data.RECIPES[first].price];
    const tip = round1(prices[0] * 0.3 * before * 1.3 + prices[1] * 0.3 * then * 1.3);
    assert.deepEqual([run.of('customerPaid')[0].amount, run.of('customerPaid')[0].tip], [round1(prices[0] + prices[1] + tip), tip]);

    // the patience given back never goes over the maximum
    const quick = start({ recipes: ['ckt', 'hokkien'], twoItems: 1, patience: 1000 });
    quick.untilEvent('customerArrive');
    quick.cook(steps[quick.state.customers[0].items[0].recipe]);
    quick.slot();
    assert.equal(quick.state.customers[0].patience, 1);
  });

  test('serve targeting: the matching customer with the least patience left', () => {
    const CUSTOMER_TYPES = { calm: { name: 'calm', patience: 2, tip: 1 }, rushed: { name: 'rushed', patience: 0.5, tip: 1 } };
    const level = { customers: 2, maxWaiting: 2, arrive: [2, 2], types: ['calm', 'rushed'], patience: 40 };
    const seed = findSeed(level, (orders) => orders[0].type === 'calm' && orders[1].type === 'rushed', { CUSTOMER_TYPES });
    const run = start(level, { seed, content: { CUSTOMER_TYPES } });
    run.untilEvent('customerArrive', 2);
    run.cook(CKT);
    const [calm, rushed] = [1, 2].map((uid) => run.state.customers.find((c) => c && c.uid === uid));
    assert.ok(rushed.patience < calm.patience, 'the customer who came second is the less patient one');
    assert.deepEqual(run.slot(), { ok: true, action: 'serve', uid: 2 });
    run.cook(CKT);
    assert.deepEqual(run.slot(), { ok: true, action: 'serve', uid: 1 });
  });

  test('serve targeting: exactly the ordered dish, and only to a customer at the counter', () => {
    const run = start({ mods: ['ckt.egg'], modChance: 1, customers: 2, arrive: [30, 30], patience: 1000 });
    run.state.flags.noBurn = true;
    run.untilEvent('customerArrive');
    assert.equal(run.state.customers[0].items[0].key, 'ckt+egg');
    run.cook(CKT);
    assert.deepEqual(run.slot(), { ok: true, action: 'hold', hold: 0 }, 'a plain 炒粿条 is not what was ordered');
    run.cook(CKT);
    assert.deepEqual(run.slot(), { ok: false, reason: 'no-taker' }, 'and the 保温架 is full now');
    assert.deepEqual(run.hold(), { ok: false, reason: 'no-taker' });
    run.dump();
    run.until(() => run.wok().state === 'empty');
    run.cook([...CKT, 'egg']);
    assert.deepEqual(run.slot(), { ok: true, action: 'serve', uid: 1 });

    // the next customer wants the same; a dish finished before they reach the counter has to wait
    run.cook([...CKT, 'egg']);
    run.untilEvent('customerArrive', 2);
    assert.equal(run.state.customers[0].state, 'arriving');
    assert.deepEqual(run.slot(), { ok: false, reason: 'no-taker' });
    run.until(() => run.state.customers[0].state === 'waiting');
    assert.deepEqual(run.slot(), { ok: true, action: 'serve', uid: 2 });
  });

  test('保温架: keeps a dish and its perfect mark until someone wants it', () => {
    const run = start({ patience: 1000, types: ['uncle'] }, { loadout: { holds: 2 } });
    run.state.flags.noSpawn = true;
    assert.deepEqual(run.state.holds, [null, null]);
    run.cook(CKT);
    assert.deepEqual(run.sim.hint(), { kind: 'slot', id: 'wok0' }, 'the hint is to get a spare dish off the fire');
    assert.deepEqual(run.slot(), { ok: true, action: 'hold', hold: 0 });
    assert.deepEqual(run.state.holds[0], { recipe: 'ckt', mods: [], key: 'ckt', perfect: true });
    assert.deepEqual(run.of('toHold').map((evt) => [evt.slotId, evt.hold, evt.dish.key]), [['wok0', 0, 'ckt']]);
    assert.equal(run.wok().state, 'empty');
    run.cook(CKT);
    run.wait(data.STATIONS.wok.perfectWindow + 0.5);
    assert.deepEqual(run.slot(), { ok: true, action: 'hold', hold: 1 });
    assert.equal(run.state.holds[1].perfect, false);
    assert.deepEqual(run.hold(0), { ok: false, reason: 'no-taker' });
    assert.deepEqual(run.sim.tapHold(5), { ok: false, reason: 'empty' });
    run.wait(60);
    assert.equal(run.state.holds[0].perfect, true, 'a kept dish does not get worse');

    run.state.flags.noSpawn = false;
    run.untilEvent('customerArrive');
    assert.deepEqual(run.hold(0), { ok: false, reason: 'no-taker' }, 'not while the customer is still walking up');
    assert.equal(run.sim.hint(), null);
    run.until(() => run.state.customers[0].state === 'waiting');
    assert.deepEqual(run.sim.hint(), { kind: 'hold', id: 0 });
    assert.deepEqual(run.hold(0), { ok: true, action: 'serve', uid: 1 });
    const served = run.of('itemServed')[0];
    assert.deepEqual([served.from, served.perfect], ['hold:0', true]);
    assert.equal(run.of('customerPaid')[0].tip, fullTip, 'full patience, perfect');
    assert.equal(run.state.holds[0], null);

    assert.deepEqual(run.sim.dumpHold(0), { ok: false, reason: 'empty' });
    assert.deepEqual(run.sim.dumpHold(1), { ok: true });
    assert.deepEqual(run.state.holds, [null, null]);
    assert.deepEqual(run.sim.drainEvents().filter((evt) => evt.type === 'trash'), [{ type: 'trash', hold: 1 }]);
  });

  test('镬气: +0.16 perfect serve, +0.07 other serve, -0.3 burn, -0.2 lost customer, kept within 0..1', () => {
    const run = start({ customers: 6, arrive: [0.5, 0.5], patience: 14 });
    run.serveOne();
    run.serveOne();
    assert.equal(run.state.heat, 0.32);
    assert.equal(run.state.combo, 2);
    run.serveOne({ lateBy: data.STATIONS.wok.perfectWindow + 0.5 });
    assert.equal(run.state.heat, 0.39);
    assert.equal(run.state.combo, 0, 'a late serve ends the combo');
    assert.deepEqual(run.of('heat').map((evt) => [evt.value, evt.delta]), [[0.16, 0.16], [0.32, 0.16], [0.39, 0.07]]);

    run.untilEvent('customerArrive', 4);
    CKT.forEach((id) => run.tap(id));
    run.slot();
    run.untilEvent('burn');                       // customer 4 is still waiting when the dish burns
    assert.equal(run.state.heat, 0.09);
    run.untilEvent('customerLost');
    assert.equal(run.state.heat, 0, 'never below zero');
    assert.deepEqual(run.of('heat').slice(3).map((evt) => [evt.value, evt.delta]), [[0.09, -0.3], [0, -0.09]]);
    run.slot();                                   // trash
    run.serveOne();
    assert.equal(run.state.heat, 0.16);
    assert.equal(run.sim.result().bestCombo, 2);
    assert.equal(run.sim.result().perfects, 3);
  });

  test('镬气全开: starts at 1.0, lasts loadout.feverTime, faster cooking, double tips, nothing burns', () => {
    const feverTime = 11;
    const run = start({ customers: 12, arrive: [0.3, 0.3], patience: 1000 }, { loadout: { feverTime } });
    for (let i = 0; i < 6; i++) run.serveOne();
    assert.equal(run.state.heat, 0.96);
    assert.equal(run.state.fever, 0);
    near(run.of('cookDone')[5].at - run.of('cookStart')[5].at, cktCook, TICK, 'cooking time before the fever');
    const normalTip = run.serveOne().tip;         // the serve that fills the meter is still a normal one
    const started = run.of('feverStart');
    assert.equal(started.length, 1);
    assert.equal(run.state.heat, 1);
    assert.equal(run.state.fever, feverTime);
    assert.equal(normalTip, round1(data.RECIPES.ckt.price * 0.3 * run.state.customers[0].patience * 1.3));

    const paid = run.serveOne();
    near(run.of('cookDone')[7].at - run.of('cookStart')[7].at, cktCook * 0.6, TICK, 'cooking time in fever');
    assert.equal(paid.tip, round1(normalTip * 2), 'tips are doubled');
    assert.equal(run.state.heat, 1, 'serves do not move the meter during fever');

    run.untilEvent('customerArrive', 9);
    CKT.forEach((id) => run.tap(id));
    run.slot();
    run.until(() => run.wok().state === 'done');
    const doneAt = run.state.time;
    run.until(() => run.state.fever < 0.5);
    assert.ok(run.state.fever > 0 && run.state.time - doneAt > 1, 'the dish has been done for a while and the fever is still on');
    assert.equal(run.wok().doneT, 0, 'a finished dish does not move toward burning during fever');
    assert.equal(run.wok().perfect, true);
    run.until(() => run.state.fever === 0);
    const ended = run.of('feverEnd');
    assert.equal(ended.length, 1);
    near(ended[0].at - started[0].at, feverTime, TICK, 'length of the fever');
    assert.equal(run.state.heat, 0, 'the meter starts again from zero');
    assert.deepEqual(run.of('heat').slice(-1).map((evt) => [evt.value, evt.delta]), [[0, -1]]);
    const burn = run.untilEvent('burn');
    near(burn.at - ended[0].at, data.STATIONS.wok.doneWindow, TICK, 'the burn clock runs again after the fever');
  });

  test('level end: when the last customer has walked away; result and stars', () => {
    const money = data.RECIPES.ckt.price + fullTip;
    const run = start({ customers: 2, arrive: [1, 1], patience: 12, stars: [money - 1, money, money + 1] });
    run.state.flags.noPatience = true;
    assert.equal(run.serveOne().amount, money);
    run.state.flags.noPatience = false;
    run.untilEvent('customerLost');
    assert.equal(run.of('end').length, 0);
    const gone = run.untilEvent('customerGone', 2);
    const end = run.of('end');
    assert.equal(end.length, 1);
    assert.equal(end[0].at, gone.at);
    assert.equal(run.state.phase, 'ended');
    assert.equal(run.events[run.events.length - 1].type, 'end');
    const expected = { money, stars: 2, served: 1, lost: 1, perfects: 1, burnt: 0, bestCombo: 1, time: round1(run.state.time) };
    assert.deepEqual(end[0].result, expected);
    assert.deepEqual(run.sim.result(), expected);
    assert.deepEqual([run.state.customersTotal, run.state.customersDone, run.state.goal], [2, 2, [money - 1, money, money + 1]]);

    const time = run.state.time;
    run.tick();
    assert.equal(run.state.time, time, 'time stops');
    for (const result of [run.tap('prawn'), run.slot(), run.hold(), run.dump(), run.sim.dumpHold(0)]) {
      assert.deepEqual(result, { ok: false, reason: 'ended' });
    }
    assert.equal(run.sim.hint(), null);
    assert.equal(run.events[run.events.length - 1].type, 'end', 'nothing is reported after the end');
  });

  test('stars: one per threshold reached', () => {
    const money = data.RECIPES.ckt.price + fullTip;
    for (const [stars, expected] of [[[money + 0.1, 20, 30], 0], [[money, 20, 30], 1], [[1, money, 30], 2], [[1, 2, money], 3]]) {
      const run = start({ stars });
      run.state.flags.noPatience = true;
      run.serveOne();
      assert.equal(run.sim.result().stars, expected, String(stars));
    }
  });
}

/* ------------------------------------------------------ tests: hint and bot */

function hintTests() {
  test('hint: walks through an order step by step', () => {
    const run = start({ mods: ['ckt.egg'], modChance: 1 });
    assert.equal(run.sim.hint(), null, 'nothing to do before anyone is there');
    run.untilEvent('customerArrive');
    const seen = [];
    while (run.of('customerPaid').length === 0) {
      const hint = run.sim.hint();
      if (!hint) { run.tick(); continue; }
      seen.push(`${hint.kind}:${hint.id}`);
      assert.ok(act(run.sim, hint).ok);
      run.tick();
    }
    assert.deepEqual(seen, ['ingredient:prawn', 'ingredient:kwayteow', 'ingredient:sprout', 'ingredient:egg', 'slot:wok0', 'slot:wok0']);
  });

  test('hint: starts the next order in a free wok while the first one cooks', () => {
    const level = { recipes: ['ckt', 'hokkien'], customers: 2, maxWaiting: 2, arrive: [0.2, 0.2], patience: 1000 };
    const seed = findSeed(level, (orders) => orders[0].keys[0] === 'hokkien' && orders[1].keys[0] === 'ckt');
    const run = start(level, { seed, loadout: { slots: { wok: 2 } } });
    run.untilEvent('customerArrive', 2);
    run.until(() => run.state.customers.every((c) => !c || c.state === 'waiting'));
    const seen = [];
    for (let i = 0; i < 8; i++) {
      const hint = run.sim.hint();
      seen.push(`${hint.kind}:${hint.id}`);
      act(run.sim, hint);
    }
    // the customer who came first has waited longer, so the 福建面 comes first
    assert.deepEqual(seen, ['ingredient:prawn', 'ingredient:yellowmee', 'ingredient:darksoy', 'slot:wok0',
      'ingredient:prawn', 'ingredient:kwayteow', 'ingredient:sprout', 'slot:wok1']);
    assert.equal(run.sim.hint(), null, 'both orders are on their way');
    run.until(() => run.wok(0).state === 'done');
    // 炒粿条 cooks faster than 福建面, so the second wok has been done for longer
    assert.deepEqual(run.sim.hint(), { kind: 'slot', id: 'wok1' }, 'the dish closest to burning goes out first');
    assert.ok(run.slot('wok1').ok);
    assert.deepEqual(run.sim.hint(), { kind: 'slot', id: 'wok0' });
  });

  test('hint: no free slot and nothing to serve means no hint', () => {
    const run = start({ recipes: ['ckt', 'hokkien'], customers: 2, maxWaiting: 2, arrive: [0.2, 0.2], patience: 1000 });
    run.untilEvent('customerArrive', 2);
    const first = run.sim.hint();
    assert.deepEqual(first, { kind: 'ingredient', id: 'prawn' });
    for (let i = 0; i < 4; i++) act(run.sim, run.sim.hint());
    assert.equal(run.wok().dish !== null, true);
    assert.equal(run.sim.hint(), null);
  });
}

/* ------------------------------------------------------------ tests: save */

function saveTests() {
  const memoryStorage = () => {
    const items = new Map();
    return { items, getItem: (key) => (items.has(key) ? items.get(key) : null), setItem: (key, value) => { items.set(key, String(value)); } };
  };

  test('save: default save', () => {
    assert.deepEqual(saves.defaultSave(), {
      v: 1, coins: 0, stars: {}, best: {}, upgrades: {}, settings: { sfx: true, music: true, hints: true }, seen: {},
    });
    assert.notEqual(saves.defaultSave().stars, saves.defaultSave().stars, 'every call gives a fresh object');
  });

  test('save: store round trip under the key towkay.save.v1', () => {
    const storage = memoryStorage();
    const store = saves.createStore(storage);
    assert.deepEqual(store.load(), saves.defaultSave());
    const save = store.load();
    save.coins = 123;
    save.stars['hawker-1'] = 3;
    save.best['hawker-1'] = 54.2;
    save.upgrades.hawker = { wok: 1 };
    save.settings.music = false;
    save.seen.basics = true;
    store.save(save);
    assert.deepEqual([...storage.items.keys()], ['towkay.save.v1']);
    assert.deepEqual(saves.createStore(storage).load(), save, 'another store on the same storage reads it back');
    assert.notEqual(store.load(), save, 'load gives a copy');
  });

  test('save: broken or foreign stored data never throws and falls back to defaults', () => {
    const cases = ['', 'not json', 'null', '[]', '42', '{"v":2,"coins":50}', '{"coins":50}'];
    for (const text of cases) {
      const storage = memoryStorage();
      storage.items.set('towkay.save.v1', text);
      assert.deepEqual(saves.createStore(storage).load(), saves.defaultSave(), JSON.stringify(text));
    }
    const storage = memoryStorage();
    storage.items.set('towkay.save.v1', JSON.stringify({
      v: 1, coins: -5, stars: { a: 9, b: 'x', c: 2.7 }, best: { a: 'much', b: 12.5 }, upgrades: { hawker: { wok: 1.9, fire: -1 }, bad: 3 },
      settings: { sfx: 'yes', music: false }, seen: { tip: true, other: 1 }, junk: 1,
    }));
    assert.deepEqual(saves.createStore(storage).load(), {
      v: 1, coins: 0, stars: { a: 3, c: 2 }, best: { b: 12.5 }, upgrades: { hawker: { wok: 1 } },
      settings: { sfx: true, music: false, hints: true }, seen: { tip: true },
    });
  });

  test('save: storage that throws (or is missing) falls back to memory', () => {
    const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
    for (const storage of [broken, null, undefined]) {
      const store = saves.createStore(storage);   // undefined = the default: window.localStorage, absent here
      assert.deepEqual(store.load(), saves.defaultSave());
      const save = store.load();
      save.coins = 77;
      store.save(save);
      assert.equal(store.load().coins, 77, 'progress is kept for as long as the page lives');
    }
    const readOnly = { getItem: () => JSON.stringify({ ...saves.defaultSave(), coins: 5 }), setItem() { throw new Error('quota'); } };
    const store = saves.createStore(readOnly);
    const save = store.load();
    assert.equal(save.coins, 5);
    save.coins = 6;
    store.save(save);
    assert.equal(store.load().coins, 6, 'a write that failed is still what load returns');
    const circular = {};
    circular.self = circular;
    store.save(circular);
    assert.equal(store.load().coins, 6, 'something that cannot be stored is ignored');
  });

  test('loadout: the stage base, then every bought upgrade level', () => {
    const save = saves.defaultSave();
    assert.deepEqual(saves.computeLoadout(save, 'hawker', data), {
      slots: { wok: stage.stations[0].base }, holds: stage.baseHolds, cookMul: 1, doneWindowMul: 1, patienceMul: 1, tipMul: 1, priceAdd: {}, feverTime: 8,
    });
    const upgrades = data.UPGRADES.hawker;
    const effectOf = (id, level) => upgrades.find((u) => u.id === id).levels[level].effect;
    save.upgrades.hawker = { wok: 1, fire: 2, thick: 1, rack: 2, stools: 2, sign: 1, prawns: 1, hei: 1 };
    const loadout = saves.computeLoadout(save, 'hawker', data);
    assert.deepEqual(loadout.slots, { wok: 2 });
    assert.equal(loadout.holds, stage.baseHolds + 2);
    near(loadout.cookMul, effectOf('fire', 0).cookMul * effectOf('fire', 1).cookMul, EXACT);
    near(loadout.doneWindowMul, effectOf('thick', 0).doneWindowMul, EXACT);
    near(loadout.patienceMul, effectOf('stools', 0).patienceMul * effectOf('stools', 1).patienceMul, EXACT);
    near(loadout.tipMul, effectOf('sign', 0).tipMul, EXACT);
    assert.deepEqual(loadout.priceAdd, effectOf('prawns', 0).priceAdd);
    assert.equal(loadout.feverTime, 8 + effectOf('hei', 0).feverTime);

    save.upgrades.hawker = { wok: 9 };
    assert.deepEqual(saves.computeLoadout(save, 'hawker', data).slots, { wok: stage.stations[0].max }, 'never more woks than the stall has room for');
    assert.deepEqual(saves.computeLoadout(saves.defaultSave(), 'hawker', data).priceAdd, {}, 'loadouts do not share objects');
  });

  test('upgrades: state, buying, not enough coins, maxed out', () => {
    const save = saves.defaultSave();
    const wok = data.UPGRADES.hawker.find((u) => u.id === 'wok');
    const [first, second] = wok.levels.map((level) => level.cost);
    assert.deepEqual(saves.upgradeState(save, 'hawker', 'wok', data), { level: 0, max: 2, nextCost: first, affordable: false });
    assert.deepEqual(saves.buyUpgrade(save, 'hawker', 'wok', data), { ok: false, reason: 'coins' });
    assert.deepEqual(save.upgrades, {});
    save.coins = first + second + 5;
    assert.equal(saves.upgradeState(save, 'hawker', 'wok', data).affordable, true);
    assert.deepEqual(saves.buyUpgrade(save, 'hawker', 'wok', data), { ok: true });
    assert.deepEqual([save.coins, save.upgrades.hawker.wok], [second + 5, 1]);
    assert.deepEqual(saves.upgradeState(save, 'hawker', 'wok', data), { level: 1, max: 2, nextCost: second, affordable: true });
    assert.deepEqual(saves.buyUpgrade(save, 'hawker', 'wok', data), { ok: true });
    assert.deepEqual(saves.upgradeState(save, 'hawker', 'wok', data), { level: 2, max: 2, nextCost: null, affordable: false });
    assert.deepEqual(saves.buyUpgrade(save, 'hawker', 'wok', data), { ok: false, reason: 'max' });
    assert.deepEqual([save.coins, save.upgrades.hawker.wok], [5, 2]);
    assert.deepEqual(saves.computeLoadout(save, 'hawker', data).slots, { wok: 3 });
    assert.deepEqual(saves.buyUpgrade(save, 'hawker', 'nothing', data), { ok: false, reason: 'max' });
  });

  test('results: coins are the money rounded, stars and best only go up, replays pay again', () => {
    const save = saves.defaultSave();
    assert.deepEqual(saves.applyResult(save, 'hawker-1', { money: 41.5, stars: 2 }), { coins: 42, stars: 2, newBest: true, firstClear: true });
    assert.deepEqual([save.coins, save.stars['hawker-1'], save.best['hawker-1']], [42, 2, 41.5]);
    assert.deepEqual(saves.applyResult(save, 'hawker-1', { money: 30.4, stars: 1 }), { coins: 30, stars: 1, newBest: false, firstClear: false });
    assert.deepEqual([save.coins, save.stars['hawker-1'], save.best['hawker-1']], [72, 2, 41.5]);
    assert.deepEqual(saves.applyResult(save, 'hawker-1', { money: 50, stars: 3 }), { coins: 50, stars: 3, newBest: true, firstClear: false });
    assert.deepEqual([save.coins, save.stars['hawker-1'], save.best['hawker-1']], [122, 3, 50]);
    assert.deepEqual(saves.applyResult(save, 'hawker-2', { money: 12, stars: 0 }), { coins: 12, stars: 0, newBest: true, firstClear: false });
    assert.equal(save.stars['hawker-2'], 0);
    assert.deepEqual(saves.applyResult(save, 'hawker-2', { money: 40, stars: 1 }), { coins: 40, stars: 1, newBest: true, firstClear: true });
  });

  test('unlocking: the first level is open, each next one needs a star on the one before', () => {
    const ids = allLevels().map(({ level }) => level.id);
    const save = saves.defaultSave();
    assert.deepEqual(ids.filter((id) => saves.isUnlocked(save, id, data)), [ids[0]]);
    save.stars[ids[0]] = 0;
    assert.equal(saves.isUnlocked(save, ids[1], data), false, 'a played but failed level opens nothing');
    save.stars[ids[0]] = 1;
    save.stars[ids[1]] = 3;
    assert.deepEqual(ids.filter((id) => saves.isUnlocked(save, id, data)), ids.slice(0, 3));
    assert.equal(saves.isUnlocked(save, 'nowhere-1', data), false);
    ids.forEach((id, i) => assert.equal(saves.nextLevelId(id, data), ids[i + 1] ?? null));
    assert.equal(saves.nextLevelId('nowhere-1', data), null);
  });
}

/* -------------------------------------------------------- tests: tutorial */

const SIM_EVENTS = ['customerArrive', 'itemServed', 'customerPaid', 'customerLost', 'customerGone', 'add', 'reject',
  'cookStart', 'cookDone', 'burn', 'trash', 'toHold', 'heat', 'feverStart', 'feverEnd', 'end'];

// A level driven the way main.js drives it: the tutorial hears every sim event, the sim
// stands still while a "tap anywhere" step is up, and actions go through allows().
function guided(levelId, seed = 1) {
  const { level } = allLevels().find((entry) => entry.level.id === levelId);
  const sim = createSim({ level, stage, data, loadout: baseLoadout(), seed });
  const tutorial = createTutorial(data.TUTORIALS[level.tutorial], sim);
  const game = {
    sim,
    tutorial,
    frame() {
      tutorial.update(DT);
      if (!(tutorial.current && tutorial.current.until === 'tap')) sim.update(DT);
      for (const evt of sim.drainEvents()) tutorial.onEvent(evt);
    },
    until(condition, limit = 2000) {
      const end = sim.state.time + limit;
      for (let frames = 0; !condition(); frames++) {
        assert.ok(sim.state.time < end && frames < 1e6, 'the awaited condition never came');
        game.frame();
      }
    },
    // a game action as main.js routes it: refused outright unless the tutorial allows it
    tryAction(kind, id) {
      if (!tutorial.allows({ kind, id })) return null;
      return act(sim, { kind, id });
    },
    stepId: () => (tutorial.current ? tutorial.current.id : null),
  };
  return game;
}

function tutorialTests() {
  test('tutorial scripts: every step points at a real target and waits for a real event', () => {
    const anchors = [/^customer:\d+(:body)?$/, /^slot:[a-z]+\d+$/, /^hold:\d+$/, /^hud:(money|heat)$/];
    for (const [name, script] of Object.entries(data.TUTORIALS)) {
      const sim = createSim({ level: testLevel(), stage, data, loadout: baseLoadout(), seed: 1 });
      const probe = createTutorial({ ...script, steps: script.steps.map((step) => ({ ...step, waitFor: undefined })) }, sim);
      assert.ok(script.steps.length > 0, name);
      assert.equal(new Set(script.steps.map((step) => step.id)).size, script.steps.length, `${name}: step ids are unique`);
      for (const step of script.steps) {
        const where = `${name}.${step.id}`;
        assert.ok(typeof step.text === 'string' && step.text.length > 0, where);
        if (step.target !== null) {
          const ingredient = /^ingredient:(.+)$/.exec(step.target);
          assert.ok(ingredient ? data.INGREDIENTS[ingredient[1]] : anchors.some((shape) => shape.test(step.target)), `${where}: target ${step.target}`);
        }
        if (step.allow) assert.ok(['ingredient', 'slot', 'hold'].includes(step.allow.kind), `${where}: allow`);
        // the step must end on a tap, or on a sim event that exists: feed the machine each one
        assert.equal(probe.current.id, step.id, where);
        if (step.until === 'tap') probe.onTap();
        else for (const type of SIM_EVENTS) if (probe.current && probe.current.id === step.id) probe.onEvent({ ...step.until, type });
      }
      assert.equal(probe.done, true, `${name} can be finished`);
    }
    for (const { level } of allLevels()) {
      if (level.tutorial) assert.ok(data.TUTORIALS[level.tutorial], `${level.id}: tutorial ${level.tutorial} exists`);
    }
  });

  test('tutorial "basics": guides the first dish from order to payment on hawker-1', () => {
    const game = guided('hawker-1');
    const { sim, tutorial } = game;
    const script = data.TUTORIALS.basics;
    assert.deepEqual(sim.state.flags, { noPatience: true, noBurn: true, noSpawn: false });
    assert.equal(tutorial.current, null, 'the first step waits for the first customer');
    assert.equal(tutorial.done, false);
    assert.equal(game.tryAction('ingredient', 'prawn'), null, 'nothing may be cooked ahead of the guide');

    game.until(() => tutorial.current);
    assert.equal(game.stepId(), 'hello');
    assert.equal(sim.state.customers[0].items[0].key, 'ckt');
    const frozenAt = sim.state.time;
    for (let i = 0; i < 40; i++) game.frame();
    assert.equal(sim.state.time, frozenAt, 'the level stands still while a "tap anywhere" step is up');
    assert.equal(game.tryAction('ingredient', 'prawn'), null);
    tutorial.onTap();

    for (const id of CKT) {
      assert.equal(game.stepId(), id);
      assert.equal(tutorial.current.target, `ingredient:${id}`);
      for (const other of stage.trays) if (other !== id) assert.equal(game.tryAction('ingredient', other), null, `${other} during ${id}`);
      assert.equal(game.tryAction('slot', 'wok0'), null);
      game.frame();                                 // the tap that closed the last bubble is over
      tutorial.onTap();                             // taps do not skip an action step
      assert.equal(game.stepId(), id);
      assert.ok(game.tryAction('ingredient', id).ok);
      game.until(() => game.stepId() !== id);
    }

    assert.equal(game.stepId(), 'cook');
    assert.equal(game.tryAction('ingredient', 'prawn'), null);
    assert.equal(game.tryAction('dump', 'wok0'), null, 'throwing the dish away is not part of the lesson');
    assert.deepEqual(game.tryAction('slot', 'wok0'), { ok: true, action: 'cook' });
    game.until(() => game.stepId() !== 'cook');

    assert.equal(game.stepId(), 'wait');
    assert.equal(game.tryAction('slot', 'wok0'), null);
    game.until(() => game.stepId() !== 'wait');

    assert.equal(game.stepId(), 'serve');
    assert.equal(sim.state.slots[0].state, 'done');
    for (let i = 0; i < 400; i++) game.frame();     // a slow reader: 20 s later ...
    assert.equal(sim.state.slots[0].state, 'done', '... nothing has burnt');
    assert.equal(sim.state.customers[0].patience, 1, '... and the customer has not lost patience');
    assert.deepEqual(game.tryAction('slot', 'wok0'), { ok: true, action: 'serve', uid: 1 });
    game.until(() => game.stepId() !== 'serve');

    assert.equal(game.stepId(), 'paid');
    assert.ok(sim.state.money >= data.RECIPES.ckt.price);
    tutorial.onTap();
    assert.equal(game.stepId(), 'go');
    assert.equal(tutorial.done, false);
    tutorial.onTap();
    assert.equal(tutorial.current, null);
    assert.equal(tutorial.done, true);
    assert.deepEqual(sim.state.flags, { noPatience: false, noBurn: false, noSpawn: false }, 'script.after is applied');
    assert.equal(game.tryAction('ingredient', 'prawn'), null, 'the tap that closed the last bubble does not reach the game');
    game.frame();
    assert.ok(game.tryAction('ingredient', 'prawn').ok, 'from the next frame on everything is allowed');
    assert.ok(game.tryAction('dump', 'wok0'));
    assert.deepEqual(script.steps.map((step) => step.id), ['hello', ...CKT, 'cook', 'wait', 'serve', 'paid', 'go']);
  });

  test('tutorial "basics": the level cannot be failed', () => {
    const level = stage.levels[0];
    assert.equal(level.tutorial, 'basics');
    for (let seed = 1; seed <= 20; seed++) {
      const game = guided(level.id, seed);
      const { sim, tutorial } = game;
      // a player who does exactly what is asked, slowly, and then walks away from the phone
      while (!tutorial.done) {
        for (let i = 0; i < 60; i++) game.frame();
        const step = tutorial.current;
        if (!step) continue;
        if (step.until === 'tap') tutorial.onTap();
        else if (step.allow) game.tryAction(step.allow.kind, step.allow.id);
      }
      game.until(() => sim.state.phase === 'ended');
      const result = sim.result();
      assert.deepEqual([result.served, result.lost], [1, level.customers - 1]);
      assert.ok(result.stars >= 1, `seed ${seed}: RM ${result.money} after the guided dish alone is worth a star`);
    }
  });

  test('tutorial "timing" and "mods": tap-through cards before the level starts', () => {
    for (const levelId of ['hawker-2', 'hawker-4']) {
      const game = guided(levelId);
      const { sim, tutorial } = game;
      const steps = data.TUTORIALS[allLevels().find((entry) => entry.level.id === levelId).level.tutorial].steps;
      for (const step of steps) {
        assert.equal(game.stepId(), step.id);
        for (let i = 0; i < 20; i++) game.frame();
        assert.equal(sim.state.time, 0);
        assert.equal(game.tryAction('ingredient', 'prawn'), null);
        tutorial.onTap();
      }
      assert.equal(tutorial.done, true);
      game.frame();
      assert.ok(sim.state.time > 0);
      assert.ok(game.tryAction('ingredient', 'prawn').ok);
    }
  });

  test('tutorial: allow rules, waitFor, flags and callers that never report frames', () => {
    const sim = createSim({ level: testLevel(), stage, data, loadout: baseLoadout(), seed: 1 });
    const script = {
      flags: { noSpawn: true },
      steps: [
        { id: 'free', text: 'a', target: null, until: { type: 'cookStart' } },
        { id: 'none', text: 'b', target: null, until: { type: 'add', ingredient: 'prawn', slotId: 'wok0' }, allow: null },
        { id: 'late', text: 'c', target: null, until: 'tap', waitFor: { type: 'burn' } },
        { id: 'hold', text: 'd', target: 'hold:0', until: { type: 'serve' }, allow: { kind: 'hold', id: 0 } },
      ],
      after: { noSpawn: false, noBurn: true },
    };
    const tutorial = createTutorial(script, sim);
    assert.equal(sim.state.flags.noSpawn, true);
    assert.equal(tutorial.current.id, 'free');
    assert.equal(tutorial.allows({ kind: 'ingredient', id: 'prawn' }), true, 'an event step without `allow` leaves the game open');
    tutorial.onTap();
    tutorial.onEvent({ type: 'cookDone', slotId: 'wok0' });
    assert.equal(tutorial.current.id, 'free');
    tutorial.onEvent({ type: 'cookStart', slotId: 'wok0' });

    assert.equal(tutorial.current.id, 'none');
    assert.equal(tutorial.allows({ kind: 'ingredient', id: 'prawn' }), false, '`allow: null` closes it');
    tutorial.onEvent({ type: 'add', ingredient: 'prawn', slotId: 'wok1', index: 0 });
    tutorial.onEvent({ type: 'add', ingredient: 'egg', slotId: 'wok0', index: 0 });
    assert.equal(tutorial.current.id, 'none', 'every field of `until` has to match');
    tutorial.onEvent({ type: 'add', ingredient: 'prawn', slotId: 'wok0', index: 0 });

    assert.equal(tutorial.current, null, 'a step with waitFor is not shown yet');
    assert.equal(tutorial.done, false);
    assert.equal(tutorial.allows({ kind: 'slot', id: 'wok0' }), false);
    tutorial.onTap();
    tutorial.onEvent({ type: 'burn', slotId: 'wok0' });
    assert.equal(tutorial.current.id, 'late');
    assert.equal(tutorial.allows({ kind: 'slot', id: 'wok0' }), false, 'a tap step allows no game action');
    tutorial.onTap();

    assert.equal(tutorial.current.id, 'hold');
    assert.equal(tutorial.allows({ kind: 'hold', id: 0 }), true, 'update() was never called: no frame to wait for');
    assert.equal(tutorial.allows({ kind: 'hold', id: 1 }), false);
    assert.equal(tutorial.allows({ kind: 'slot', id: 0 }), false);
    tutorial.onEvent({ type: 'serve' });
    assert.equal(tutorial.current.id, 'hold', 'events are matched by the sim names');
    tutorial.onEvent({ type: 'itemServed', uid: 1 });
    assert.equal(tutorial.done, true);
    assert.equal(tutorial.current, null);
    assert.deepEqual(sim.state.flags, { noPatience: false, noBurn: true, noSpawn: false });
    assert.equal(tutorial.allows({ kind: 'dump', id: 'wok0' }), true);
    tutorial.onTap();
    tutorial.onEvent({ type: 'burn' });
    assert.equal(tutorial.done, true);

    const empty = createTutorial({ flags: { noBurn: true }, steps: [] }, sim);
    assert.equal(empty.done, true);
  });
}

/* --------------------------------------------------------------------- bot */

const BOT_DT = 0.05;
const LATE_SERVE = [1.5, 7];   // seconds a distracted player leaves a finished dish on the fire
const TIME_LIMIT = 1500;       // no level takes this long: the bot is stuck

// When the hint has nothing to offer although an order cannot even be started, something
// useless sits in a slot: a half-built dish nobody is waiting for, or a finished one.
function blockingSlot(sim) {
  const { slots, holds, customers } = sim.state;
  if (slots.some((slot) => slot.state === 'empty' || slot.state === 'cleaning')) return null;
  const short = new Map();   // dish key -> ordered minus on the way
  for (const customer of customers) {
    if (!customer || customer.state === 'leaving') continue;
    for (const item of customer.items) if (!item.served) short.set(item.key, (short.get(item.key) || 0) + 1);
  }
  const wanted = new Set(short.keys());
  for (const dish of [...holds, ...slots.map((slot) => slot.dish)]) {
    if (dish && short.has(dish.key)) short.set(dish.key, short.get(dish.key) - 1);
  }
  if (![...short.values()].some((n) => n > 0)) return null;
  return slots.find((slot) => slot.state === 'building' && !slot.dish)
    ?? slots.find((slot) => slot.state === 'done' && !wanted.has(slot.dish.key))
    ?? null;
}

/**
 * Plays one level by doing what sim.hint() says.
 * @param delay     seconds between two actions, and before reacting to new work
 * @param mistakes  chance per ingredient tap to hit a wrong tray (a wrong ingredient that
 *                  lands is dumped with the next action), and per finished dish to leave
 *                  it on the fire for a while
 */
function playLevel({ level, stage: levelStage, loadout, seed, delay, mistakes }) {
  const sim = createSim({ level, stage: levelStage, data, loadout, seed });
  const random = seededRandom(seed * 7919 + 17);
  const lateRolled = new Set();   // done slots the "left on the fire" dice were already rolled for
  let readyAt = delay;
  let idle = false;
  let botched = null;             // slot that took a wrong ingredient
  let refused = 0;

  while (sim.state.phase === 'running') {
    sim.update(BOT_DT);
    sim.drainEvents();
    const now = sim.state.time;
    if (now > TIME_LIMIT) throw new Error(`${level.id} seed ${seed}: the bot is stuck`);
    if (now < readyAt) continue;

    if (botched) {
      sim.dump(botched);
      botched = null;
      readyAt = now + delay;
      continue;
    }
    const hint = sim.hint();
    if (!hint) {
      const blocker = blockingSlot(sim);
      if (blocker) { sim.dump(blocker.id); readyAt = now + delay; } else { idle = true; }
      continue;
    }
    if (idle) {   // noticing that there is something to do takes a moment
      idle = false;
      readyAt = now + delay;
      continue;
    }

    if (hint.kind === 'ingredient' && random() < mistakes) {
      const others = levelStage.trays.filter((id) => id !== hint.id);
      const wrong = sim.tapIngredient(others[Math.floor(random() * others.length)]);
      if (wrong.ok) botched = wrong.slotId;
    } else if (hint.kind === 'slot') {
      const slot = sim.state.slots.find((s) => s.id === hint.id);
      if (slot.state === 'done' && !lateRolled.has(slot.id)) {
        lateRolled.add(slot.id);
        if (random() < mistakes) {
          readyAt = now + LATE_SERVE[0] + random() * (LATE_SERVE[1] - LATE_SERVE[0]);
          continue;
        }
      }
      if (!sim.tapSlot(hint.id).ok) refused++;
      if (slot.state !== 'done') lateRolled.delete(slot.id);
    } else if (!act(sim, hint).ok) {
      refused++;
    }
    readyAt = now + delay;
  }
  return { ...sim.result(), refused };
}

/* ------------------------------------------------- careers and calibration */

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const PLAYERS = [
  { name: 'strong', delay: 0.35, mistakes: 0 },
  { name: 'average', delay: 0.7, mistakes: 0.05 },
  { name: 'weak', delay: 1.2, mistakes: 0.12 },
];
const FIRST_BUY = 'wok';         // every player saves up for the second wok before anything else
const NOT_FOR_BOTS = ['rack'];   // the bot never cooks ahead, so more 保温架 places do nothing for it

// What a player buys between two levels: the second wok as soon as the coins are there,
// after that always the cheapest step on offer.
function shop(save, stageId) {
  const bought = [];
  for (;;) {
    const offers = data.UPGRADES[stageId]
      .filter((upgrade) => !NOT_FOR_BOTS.includes(upgrade.id))
      .map((upgrade) => ({ id: upgrade.id, ...saves.upgradeState(save, stageId, upgrade.id, data) }))
      .filter((offer) => offer.nextCost !== null);
    const firstBuy = offers.find((offer) => offer.id === FIRST_BUY && offer.level === 0);
    const pick = firstBuy ?? offers.reduce((best, offer) => (!best || offer.nextCost < best.nextCost ? offer : best), null);
    if (!pick || !pick.affordable) return bought;
    saves.buyUpgrade(save, stageId, pick.id, data);
    bought.push(pick.id);
  }
}

const starsFor = (level, money) => level.stars.filter((needed) => money >= needed).length;

// One player type going through every level once, buying upgrades on the way.
// Each level is played on all seeds with the upgrades owned at that point.
function career(player) {
  const save = saves.defaultSave();
  return allLevels().map(({ stageId, stage: levelStage, level }) => {
    const loadout = saves.computeLoadout(save, stageId, data);
    const owned = { ...save.upgrades[stageId] };
    const runs = SEEDS.map((seed) => playLevel({ level, stage: levelStage, loadout, seed, delay: player.delay, mistakes: player.mistakes }));
    const money = runs.map((run) => run.money);
    const average = round1(mean(money));
    saves.applyResult(save, level.id, { money: average, stars: starsFor(level, average) });
    const bought = shop(save, stageId);
    return {
      level, owned, bought, runs, money,
      average,
      stars: mean(money.map((rm) => starsFor(level, rm))),
      fewestStars: Math.min(...money.map((rm) => starsFor(level, rm))),
      lost: mean(runs.map((run) => run.lost)),
      burnt: mean(runs.map((run) => run.burnt)),
      seconds: mean(runs.map((run) => run.time)),
      coinsAfter: save.coins,
    };
  });
}

const pad = (text, width) => String(text).padStart(width);
const percentile = (sorted, share) => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))];

function printTable(careers) {
  const levels = careers[0].map((row) => row.level);
  console.log(`\nBot results per level: money RM (lowest-highest of ${SEEDS.length} seeds), average stars, customers lost per run`);
  console.log(`${'level'.padEnd(11)}${pad('cust', 5)}  ${PLAYERS.map((p) => `| ${`${p.name} ${p.delay}s ${Math.round(p.mistakes * 100)}%`.padEnd(31)}`).join('')}| stars in data.js`);
  levels.forEach((level, i) => {
    const cells = careers.map((rows) => {
      const row = rows[i];
      return `| ${pad(row.average.toFixed(1), 6)} (${pad(Math.min(...row.money).toFixed(0), 3)}-${pad(Math.max(...row.money).toFixed(0), 3)})  ${row.stars.toFixed(2)}*  ${pad(row.lost.toFixed(1), 4)} `;
    });
    console.log(`${level.id.padEnd(11)}${pad(level.customers, 5)}  ${cells.join('')}| ${level.stars.join(' / ')}`);
  });

  console.log('\nUpgrades bought after each level (coins left), second wok first, then the cheapest step:');
  levels.forEach((level, i) => {
    const cells = careers.map((rows) => `| ${`${rows[i].bought.join(' ') || '-'} (${rows[i].coinsAfter})`.padEnd(31)}`);
    console.log(`${level.id.padEnd(11)}${pad(`${Math.round(careers[1][i].seconds)}s`, 5)}  ${cells.join('')}|`);
  });
}

// Star thresholds from the bot runs: one star a weak player reaches with room to spare,
// two stars between the weak and the average player, three between average and strong
// but always a few percent under the strong player's worst run.
function suggestStars(careers) {
  const [strong, average, weak] = careers.map((rows) => rows.map((row) => [...row.money].sort((a, b) => a - b)));
  return strong.map((_, i) => {
    const one = Math.floor(Math.min(0.8 * mean(weak[i]), 0.95 * weak[i][0]));
    const two = Math.round((percentile(weak[i], 0.8) + percentile(average[i], 0.2)) / 2);
    const three = Math.floor(Math.min(0.97 * strong[i][0], (percentile(average[i], 0.8) + percentile(strong[i], 0.2)) / 2));
    return [one, Math.max(two, one + 1), Math.max(three, two + 1)];
  });
}

function calibrationTests(careers) {
  const [strong, average, weak] = careers;
  const levels = strong.map((row) => row.level);

  test('bot: a player who follows the hints without mistakes is never refused', () => {
    strong.forEach((row) => assert.equal(row.runs.reduce((sum, run) => sum + run.refused, 0), 0, row.level.id));
  });

  test('calibration: star thresholds rise within a level and from level to level', () => {
    levels.forEach((level, i) => {
      assert.ok(level.stars[0] < level.stars[1] && level.stars[1] < level.stars[2], `${level.id}: ${level.stars}`);
      if (i > 0) level.stars.forEach((needed, s) => assert.ok(needed > levels[i - 1].stars[s], `${level.id}: star ${s + 1} needs more than in ${levels[i - 1].id}`));
    });
  });

  test('calibration: a weak player gets about 1 star, an average player about 2, a strong player 3', () => {
    levels.forEach((level, i) => {
      assert.ok(weak[i].stars >= 0.8 && weak[i].stars <= 1.5, `${level.id}: weak player averages ${weak[i].stars} stars`);
      assert.ok(average[i].stars >= 1.6 && average[i].stars <= 2.5, `${level.id}: average player averages ${average[i].stars} stars`);
      assert.ok(strong[i].stars >= 2.9, `${level.id}: strong player averages ${strong[i].stars} stars`);
      assert.ok(strong[i].average >= level.stars[2] * 1.04, `${level.id}: the strong player clears 3 stars with a margin`);
    });
    weak.slice(0, 3).forEach((row) => assert.ok(row.fewestStars >= 1, `${row.level.id}: a weak player never fails one of the first three levels`));
  });

  test('calibration: the first star of the tutorial level is covered by the guided dish alone', () => {
    const level = levels[0];
    assert.ok(level.tutorial, 'the first level is the guided one');
    assert.ok(level.stars[0] <= Math.min(...level.recipes.map((recipe) => data.RECIPES[recipe].price)));
  });

  test('economy: an average player can buy the second wok after level 2 or 3, then about one upgrade per level', () => {
    const wokAfter = average.findIndex((row) => row.bought.includes(FIRST_BUY)) + 1;
    assert.ok(wokAfter === 2 || wokAfter === 3, `second wok bought after level ${wokAfter}`);
    const later = average.slice(wokAfter);
    const steps = later.reduce((sum, row) => sum + row.bought.length, 0);
    assert.ok(steps >= 0.7 * later.length && steps <= 1.5 * later.length, `${steps} upgrade steps in the ${later.length} levels after the wok`);
    assert.ok(later.every((row) => row.bought.length <= 2), 'never more than two steps after one level');
    const dry = later.map((row) => row.bought.length).join('').match(/0+/g) ?? [];
    assert.ok(dry.every((run) => run.length <= 1), 'never two levels in a row without an upgrade');
  });
}

/* -------------------------------------------------------------------- main */

async function main() {
  data = await load('data.js');
  ({ createSim, levelVariants, variantSequences, dishIngredients } = await load('sim.js'));
  saves = await load('save.js');
  ({ createTutorial } = await load('tutorial.js'));
  stage = data.STAGES.hawker;

  recipeTests();
  slotTests();
  customerTests();
  hintTests();
  saveTests();
  tutorialTests();

  test('determinism: the same seed and the same actions give the same run', () => {
    const level = stage.levels[6];
    const loadout = { ...baseLoadout(), slots: { wok: 2 } };
    const play = (seed) => {
      const log = [];
      const sim = createSim({ level, stage, data, loadout, seed });
      let readyAt = 0;
      while (sim.state.phase === 'running') {
        sim.update(BOT_DT);
        if (sim.state.time >= readyAt) {
          const hint = sim.hint();
          if (hint) { act(sim, hint); readyAt = sim.state.time + 0.5; }
        }
        log.push(...sim.drainEvents());
      }
      return JSON.stringify(log);
    };
    assert.equal(play(11), play(11));
    assert.notEqual(play(11), play(12));
    const customers = (log) => JSON.parse(log).filter((evt) => evt.type === 'customerArrive').map((evt) => [evt.customer.type, evt.customer.items.map((item) => item.key)]);
    const untouched = start(level, { seed: 11 });
    untouched.untilEvent('end');
    assert.deepEqual(customers(play(11)), customers(JSON.stringify(untouched.events)), 'who comes and what they order does not depend on the player');
  });

  const careers = PLAYERS.map(career);
  calibrationTests(careers);
  printTable(careers);
  if (process.argv.includes('--suggest')) {
    console.log('\nSuggested stars (paste into data.js where they differ):');
    suggestStars(careers).forEach((stars, i) => console.log(`${careers[0][i].level.id.padEnd(11)} stars: [${stars.join(', ')}],`));
  }

  console.log(`\n${outcome.passed} tests passed, ${outcome.failed.length} failed${outcome.failed.length ? `:\n  ${outcome.failed.join('\n  ')}` : ''}`);
  process.exit(outcome.failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
