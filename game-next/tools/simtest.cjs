#!/usr/bin/env node
// Tests of the game rules (src/game/sim.js, save.js, tutorial.js), a bot that plays every
// level through sim.hint(), and the table the star thresholds in data.js are calibrated
// with.
//
//   node tools/simtest.cjs             run every test and print the table; exit code 1 if a test fails
//   node tools/simtest.cjs --suggest   also print star thresholds worked out from the bot runs
//                                      (printed anyway when a calibration test fails).
//                                      After changing level numbers, upgrade costs or rules, or
//                                      adding a stage: paste them into the level tables
//                                      (STAGES.*.levels[].stars) and run again.
//   node tools/simtest.cjs --endless   only 不打烊, for tuning it
//   node tools/simtest.cjs --court     only 美食中心, for tuning it
//
// The players' careers run beside each other in worker threads (jobs), with the rule tests in the main one.
//
// The test players also use skills, red packets, lucky bags and better ingredients (powers.js), the
// way a sensible player does; one more plays without any of it and must still pass every level.
const assert = require('node:assert/strict');
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { pathToFileURL } = require('node:url');

const load = (file) => import(pathToFileURL(path.join(__dirname, '..', 'src', 'game', file)).href);

let data;
let createSim, levelVariants, dishIngredients;
let saves;
let growth;
let createTutorial;
let comingOf, powersOf, collection, bosses, guestbook, happens;   // skills, bags and the rest: their tables (powers.js), what is owned (collection.js)
let nameOf, fitOf, festsOf;            // 装修 of the shops (fitout.js), the events (fests.js)
let dishOf, loginOf, adsOf;            // 菜升级 (dishup.js), 登录送礼 (login.js), 看广告 +1 次 (ads.js)
let gemsOf, mailOf, unlocksOf;        // 钻石 (gems.js), the presents of what opens (unlocks.js)
let codesOf;                  // 礼包码 (codes.js)
let courtOf;                  // 美食中心 (foodcourt.js)
let deliveryOf, guardData, guardRun, guardOf;   // 外卖: the tickets and prices (delivery.js), 外卖守店 (guard-data.js, guard-run.js, guard.js)
let layouts, dims;            // how the counter is set out (layouts.js), its measures (art/dims.js)
let sheetOf, passOf, cardsOf, heroOf, dailyOf, businessOf, staffOf, lifeOf, grandmaOf;   // the 头家 (hero.js), stamina and tasks (daily.js), shops that trade (business.js), their staff and materials (staff.js)
let dishesOf;                      // which order the screen speaks of (ui/dishes.js)
let balance;                       // the numbers everything is measured by (balance.js)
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
function start(levelChanges = {}, { loadout = {}, seed = 1, content = {}, stall = stage, powers = null } = {}) {
  const sim = createSim({
    level: testLevel(levelChanges), stage: stall, data: { ...data, ...content },
    loadout: { ...baseLoadout(), ...loadout }, seed, powers,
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
function ordersOf(levelChanges, seed, world) {
  const run = start({ ...levelChanges, patience: 1000 }, { ...world, seed });
  const count = Math.min(run.state.customersTotal, levelChanges.maxWaiting ?? 1);
  run.untilEvent('customerArrive', count);
  return run.of('customerArrive').map((evt) => ({ type: evt.customer.type, keys: evt.customer.items.map((item) => item.key) }));
}

// `world`: the { content, stall } the level is started with, when it is not the hawker stall.
function findSeed(levelChanges, wanted, world) {
  for (let seed = 1; seed < 2000; seed++) if (wanted(ordersOf(levelChanges, seed, world))) return seed;
  throw new Error('no seed gives the wanted customers');
}

// The hawker stall plus the kinds of station it does not have: a counter that hands a
// drink over the moment it is put together, and a grill that burns sooner than the wok.
function withBarAndGrill() {
  return {
    stall: { ...stage, stations: [...stage.stations, { type: 'bar', base: 1, max: 1 }, { type: 'grill', base: 1, max: 1 }] },
    content: {
      STATIONS: {
        ...data.STATIONS,
        bar: { name: '水吧', heat: false, addTime: 0.3, cleanTime: 0 },
        grill: { name: '炭炉', heat: true, addTime: 0.3, doneWindow: 2, perfectWindow: 1, cleanTime: 0.5 },
      },
      RECIPES: {
        ...data.RECIPES,
        tea: { name: '茶', station: 'bar', price: 3, cook: 0, steps: ['tea', 'milk'], mods: { o: { label: '不要奶', skip: 'milk', price: -0.5 } } },
        toast: { name: '吐司', station: 'grill', price: 4, cook: 1, steps: ['bread'], mods: {} },
      },
    },
  };
}

// The stages that exist in the data tables, in the order the player meets them.
const builtStages = () => data.STAGE_ORDER.filter((id) => data.STAGES[id]);
const allLevels = () => builtStages()
  .flatMap((stageId) => data.STAGES[stageId].levels.map((level) => ({ stageId, stage: data.STAGES[stageId], level })));

/* ------------------------------------------------------- tests: the recipe rule */

// Ingredient orders that complete more than one dish.
function sharedIngredientLists(variants) {
  const owner = new Map();
  const clashes = [];
  for (const variant of variants) {
    const list = `${variant.station}: ${[...variant.base, ...variant.extras].join(' ')}`;
    if (owner.has(list) && owner.get(list) !== variant.key) clashes.push(`${list} = ${owner.get(list)} and ${variant.key}`);
    owner.set(list, variant.key);
  }
  return clashes;
}

function recipeTests() {
  test('content: every level can be played with what its stage has', () => {
    const ids = allLevels().map(({ level }) => level.id);
    assert.equal(new Set(ids).size, ids.length, 'level ids are unique');
    for (const { stage: levelStage, level } of allLevels()) {
      const stations = levelStage.stations.map((station) => station.type);
      for (const type of stations) assert.ok(data.STATIONS[type], `${level.id}: station ${type} is in STATIONS`);
      for (const id of level.recipes) {
        assert.ok(data.RECIPES[id], `${level.id}: recipe ${id} is in RECIPES`);
        assert.ok(levelStage.recipes.includes(id), `${level.id}: ${id} is on the menu of its stage`);
        assert.ok(stations.includes(data.RECIPES[id].station), `${level.id}: ${id} needs a ${data.RECIPES[id].station}`);
      }
      for (const entry of level.mods) {
        const [recipe, mod] = entry.split('.');
        assert.ok(data.RECIPES[recipe]?.mods[mod], `${level.id}: mod ${entry} is in RECIPES`);
      }
      for (const variant of levelVariants(level, data)) {
        for (const ingredient of [...variant.base, ...variant.extras]) {
          assert.ok(levelStage.trays.includes(ingredient), `${level.id}: ${variant.key} needs a tray of ${ingredient}`);
        }
      }
      for (const type of level.types) assert.ok(data.CUSTOMER_TYPES[type], `${level.id}: customer type ${type}`);
      assert.ok(level.recipes.length >= 1 && level.types.length >= 1, `${level.id}: something to order and someone to order it`);
      assert.ok(level.customers >= 1 && level.maxWaiting >= 1 && level.arrive[0] <= level.arrive[1], `${level.id}: customers and arrivals`);
    }
  });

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
      plain: { station: 'wok', steps: ['prawn', 'sprout'], mods: { more: { add: 'egg' } } },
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
    assert.deepEqual(run.tap('prawn'), { ok: true, slotId: 'wok0' });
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

  test('extras: they go in after all the steps, once', () => {
    const run = start({ mods: ['ckt.egg'] });
    assert.equal(run.tap('egg').reason, 'no-slot', 'an extra is never the first ingredient');
    for (const id of CKT) {
      assert.ok(run.tap(id).ok);
      if (id !== 'sprout') assert.equal(run.tap('egg').reason, 'no-slot', `not yet after ${id}`);
    }
    assert.ok(run.tap('egg').ok);
    assert.equal(run.wok().match.key, 'ckt+egg');
    assert.equal(run.tap('egg').reason, 'no-slot', 'one 加蛋 is one egg');
  });

  test('an ingredient whose turn has not come neither spoils the dish nor begins another', () => {
    // 不要豆芽 is on the menu as well: an egg after the noodles would make that dish, which nobody ordered; and the free wok could start 蚝煎
    const alone = (seed) => { const run = start({ recipes: ['ckt', 'ohchien'], mods: ['ckt.egg', 'ckt.noSprout'], modChance: 0.5, customers: 8, maxWaiting: 1, patience: 1000 }, { seed }); run.until(() => run.state.customers[0]?.state === 'waiting'); return run; };
    const run = Array.from({ length: 60 }, (_, i) => alone(i + 1)).find(({ state }) => state.customers[0].items.length === 1 && state.customers[0].items[0].key === 'ckt+egg');
    assert.ok(run, 'somebody wants the egg');
    run.tap('prawn'); run.tap('kwayteow');
    assert.equal(run.tap('egg').reason, 'no-slot');
    assert.ok(run.tap('sprout').ok);
    assert.ok(run.tap('egg').ok);
    assert.equal(run.wok().match.key, 'ckt+egg');
  });
}

/* ---------------------------------------------------- tests: slots and timing */

function slotTests() {
  const { addTime, doneWindow, perfectWindow, cleanTime } = data.STATIONS.wok;
  const cktCook = data.RECIPES.ckt.cook;

  test('fast taps: every one goes in at once, none is lost', () => {
    const run = start();
    const taps = CKT.map((id) => run.tap(id));
    assert.ok(taps.every((t) => t.ok));
    assert.deepEqual(run.wok().contents, CKT);
    assert.equal(run.wok().addT, 0);
    assert.equal(run.wok().match.key, 'ckt');
    run.wait(addTime + 0.1);
    assert.equal(run.wok().addT, 1);
    const adds = run.of('add');
    assert.deepEqual(adds.map((evt) => [evt.slotId, evt.ingredient, evt.index]), [['wok0', 'prawn', 0], ['wok0', 'kwayteow', 1], ['wok0', 'sprout', 2]]);
    adds.forEach((evt, i) => near(evt.at, 0, TICK, `time of add ${i}`));
  });

  test('fast taps: a commit while the last ingredient settles is accepted and fires when it is in', () => {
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
    near(started.at, addTime, TICK, 'cooking starts when the last ingredient has settled');
    assert.equal(started.dish.key, 'ckt');
    assert.equal(wok.state, 'cooking');
    assert.deepEqual(wok.contents, CKT);
    near(run.untilEvent('cookDone').at, addTime + cktCook, TICK, 'done time');
  });

  test('timing does not depend on the frame rate', () => {
    for (const dt of [0.1, 1 / 60, 0.013]) {
      const run = start();
      CKT.forEach((id) => run.tap(id));
      run.slot();
      while (run.of('burn').length === 0) run.tick(dt);
      near(run.of('cookStart')[0].at, addTime, dt + EXACT, `cook start at dt ${dt}`);
      near(run.of('cookDone')[0].at, addTime + cktCook, dt + EXACT, `done at dt ${dt}`);
      near(run.of('burn')[0].at, addTime + cktCook + doneWindow, dt + EXACT, `burn at dt ${dt}`);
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

  test('flags.noActions: the kitchen takes no action while it is set', () => {
    const run = start({ patience: 1000 }, { loadout: { holds: 1 } });
    run.cook(CKT);
    run.state.flags.noActions = true;
    const refusals = [run.tap('prawn'), run.slot('wok0'), run.hold(0), run.dump('wok0'), run.sim.dumpHold(0)];
    assert.deepEqual(refusals.map((result) => result.reason), ['locked', 'locked', 'locked', 'locked', 'locked']);
    run.tick();
    assert.equal(run.wok(0).state, 'done');
    assert.equal(run.of('reject').filter((evt) => evt.reason === 'locked').length, 5, 'refusals are events like any other');
    run.state.flags.noActions = false;
    assert.ok(run.slot('wok0').ok);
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

    // two 炒粿条加蛋 (of four customers, as each dish is ordered equally often): the egg belongs in the wok
    const allWithEgg = { ...level, customers: 4, modChance: 1 };
    seed = findSeed(allWithEgg, (orders) => orders[0].keys[0] === 'ckt+egg' && orders[1].keys[0] === 'ckt+egg');
    run = start(allWithEgg, { ...twoWoks, seed });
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
    const level = data.STAGES.daichow.levels.find((l) => l.twoItems > 0 && l.modChance > 0 && !l.boss);
    const fast = { ...level, customers: 60, arrive: [0.1, 0.1], patience: 0.2 };
    const counts = { customers: 0, items: 0, two: 0, recipes: {}, types: {}, asked: 0, got: 0 }, [dish, wish] = level.mods[0].split('.');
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
          if (item.recipe === dish) { counts.asked++; if (item.mods.includes(wish)) counts.got++; }
        }
      }
    }
    assert.equal(counts.customers, 150 * 60);
    near(counts.two / counts.customers, level.twoItems, 0.02, 'share of two-dish orders');
    near(counts.got / counts.asked, level.modChance, 0.03, `share of ${dish} with ${wish}`);
    for (const recipe of level.recipes) near(counts.recipes[recipe] / counts.items, 1 / level.recipes.length, 0.03, `share of ${recipe}`);
    for (const type of level.types) near(counts.types[type] / counts.customers, 1 / level.types.length, 0.02, `share of ${type}`);
  });

  test('orders: two dishes at once only from the third venue on, one order in ten there, one in twenty more with every venue, half at most', () => {
    assert.deepEqual([1, 2, 3, 4, 5, 10, 11, 15].map(balance.doublesAt), [0, 0, 0.1, 0.15, 0.2, 0.45, 0.5, 0.5]);
    data.STAGE_ORDER.forEach((id, i) => data.STAGES[id].levels.forEach((level) => assert.equal(level.twoItems, balance.doublesAt(i + 1), level.id)));
  });

  test('orders: the mix is dealt, so every run of a level holds the same customers and dishes', () => {
    const level = {
      recipes: ['ckt', 'hokkien', 'ohchien'], mods: ['ckt.egg'], modChance: 0.5, twoItems: 0.25,
      types: ['uncle', 'auntie', 'student', 'office'], arrive: [0.1, 0.1], patience: 0.2,
    };
    const count = (list) => list.reduce((counts, x) => ({ ...counts, [x]: (counts[x] || 0) + 1 }), {});
    const dealt = (customers, seed) => {
      const run = start({ ...level, customers }, { seed });
      run.untilEvent('end');
      const arrived = run.of('customerArrive').map((evt) => evt.customer);
      return {
        sequence: arrived.map((customer) => `${customer.type}:${customer.items.map((item) => item.key).join(',')}`).join(' '),
        types: count(arrived.map((customer) => customer.type)),
        dishes: count(arrived.flatMap((customer) => customer.items.map((item) => item.key))),
        doubles: arrived.filter((customer) => customer.items.length === 2).length,
      };
    };
    const sequences = new Set();
    for (let seed = 1; seed <= 30; seed++) {
      // 12 customers, a quarter of them with two dishes: 15 dishes, 5 of each recipe, half of the 炒粿条 (rounded) with egg
      const even = dealt(12, seed);
      assert.deepEqual(even.types, { uncle: 3, auntie: 3, student: 3, office: 3 });
      assert.deepEqual(even.dishes, { ckt: 2, 'ckt+egg': 3, hokkien: 5, ohchien: 5 });
      assert.equal(even.doubles, 3);
      sequences.add(even.sequence);
      // 10 customers do not divide evenly: the first types and recipes in the level's lists come up once more
      const odd = dealt(10, seed);
      assert.deepEqual(odd.types, { uncle: 3, auntie: 3, student: 2, office: 2 });
      assert.deepEqual(odd.dishes, { ckt: 2, 'ckt+egg': 3, hokkien: 4, ohchien: 4 });
      assert.equal(odd.doubles, 3);
    }
    assert.ok(sequences.size >= 29, 'who comes when and who orders what still differs from seed to seed');
  });

  test('orders: a level with a single dish has no double orders', () => {
    const run = start({ recipes: ['ckt'], twoItems: 0.5, customers: 6, arrive: [0.1, 0.1], patience: 0.2 });
    run.untilEvent('end');
    assert.deepEqual(run.of('customerArrive').map((evt) => evt.customer.items.map((item) => item.key)), new Array(6).fill(['ckt']));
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
    const seed = findSeed(level, (orders) => orders[0].type === 'calm' && orders[1].type === 'rushed', { content: { CUSTOMER_TYPES } });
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

  test('镬气全开: starts at 1.0, lasts loadout.feverTime, double tips, nothing burns, cooks no faster', () => {
    const feverTime = 16;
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
    near(run.of('cookDone')[7].at - run.of('cookStart')[7].at, cktCook, TICK, 'cooking time in fever');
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
    const expected = { money, stars: 2, served: 1, lost: 1, perfects: 1, burnt: 0, bestCombo: 1, dishes: { ckt: 1 }, time: round1(run.state.time), boss: null };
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

/* ------------------------------------------- tests: other kinds of station */

function stationTests() {
  const world = withBarAndGrill();
  const bar = (run) => run.state.slots.find((slot) => slot.id === 'bar0');
  const tea = world.content.RECIPES.tea;

  test('a station that does not cook: the dish is handed over the moment it is committed', () => {
    const run = start({ recipes: ['tea'], patience: 1000 }, world);
    run.untilEvent('customerArrive');
    run.until(() => run.state.customers[0].state === 'waiting');
    assert.deepEqual(run.sim.hint(), { kind: 'ingredient', id: 'tea' });
    assert.deepEqual(run.tap('tea'), { ok: true, slotId: 'bar0' });
    assert.deepEqual(run.slot('bar0'), { ok: false, reason: 'incomplete', missing: ['milk'] });
    assert.deepEqual(run.tap('milk'), { ok: true, slotId: 'bar0' });
    assert.deepEqual(run.sim.hint(), { kind: 'slot', id: 'bar0' });
    assert.deepEqual(run.slot('bar0'), { ok: true, action: 'serve', uid: 1 });
    assert.equal(run.of('itemServed').length, 0, 'it goes out when the milk is in');
    run.wait(2 * world.content.STATIONS.bar.addTime);
    assert.deepEqual(run.of('itemServed').map((evt) => [evt.dish.key, evt.perfect, evt.from]), [['tea', false, 'bar0']]);
    assert.equal(run.of('cookStart').length + run.of('cookDone').length, 0, 'nothing is cooked');
    assert.equal(bar(run).state, 'empty');
    assert.deepEqual(run.of('customerPaid').map((evt) => [evt.amount, evt.tip]), [[tea.price + 0.9, 0.9]]);
    assert.equal(run.state.heat, 0.07);
  });

  test('a station that does not cook: a drink nobody at the counter ordered is kept or refused', () => {
    const run = start({ recipes: ['tea'], mods: ['tea.o'], modChance: 1, patience: 1000 }, world);
    run.state.flags.noSpawn = true;
    run.tap('tea');
    run.tap('milk');
    run.wait(1);
    assert.deepEqual(run.slot('bar0'), { ok: true, action: 'hold', hold: 0 });
    assert.deepEqual(run.state.holds[0], { recipe: 'tea', mods: [], key: 'tea', perfect: false });
    assert.equal(bar(run).state, 'empty');
    run.tap('tea');
    run.tap('milk');
    run.wait(1);
    assert.deepEqual(run.slot('bar0'), { ok: false, reason: 'no-taker' }, 'the 保温架 is full');
    assert.deepEqual([bar(run).state, bar(run).match.key], ['building', 'tea'], 'the drink stays where it is');
    assert.deepEqual(run.dump('bar0'), { ok: true, action: 'trash' });
    assert.equal(bar(run).state, 'empty', 'a station without cleanTime is free again at once');

    // the customer wants it without milk: one ingredient is the whole order
    run.state.flags.noSpawn = false;
    run.untilEvent('customerArrive');
    assert.deepEqual(run.sim.hint(), { kind: 'ingredient', id: 'tea' });
    run.tap('tea');
    assert.equal(run.state.customers[0].state, 'arriving');
    assert.equal(run.sim.hint(), null, 'the drink is ready, its customer is not: nothing to do yet');
    assert.deepEqual(run.slot('bar0'), { ok: false, reason: 'no-taker' });
    run.until(() => run.state.customers[0].state === 'waiting');
    assert.deepEqual(run.sim.hint(), { kind: 'slot', id: 'bar0' });
    assert.deepEqual(run.slot('bar0'), { ok: true, action: 'serve', uid: 1 });
    assert.equal(run.of('customerPaid')[0].amount, round1((tea.price + tea.mods.o.price) * (1 + 0.3 * run.state.customers[0].patience)));
  });

  test('a station that does not cook: the customer leaves while the last ingredient settles', () => {
    const run = start({ recipes: ['tea'], patience: 3 }, { ...world, loadout: { holds: 0 } });
    run.untilEvent('customerArrive');
    run.until(() => run.state.customers[0].patience < 0.04);
    run.tap('tea');
    run.tap('milk');
    assert.deepEqual(run.slot('bar0'), { ok: true, action: 'serve', uid: 1 });
    run.untilEvent('customerLost');
    run.wait(1);
    assert.equal(run.of('itemServed').length, 0);
    assert.deepEqual(run.of('reject').map((evt) => [evt.kind, evt.id, evt.reason]), [['slot', 'bar0', 'no-taker']]);
    assert.deepEqual([bar(run).state, bar(run).dish, bar(run).match.key], ['building', null, 'tea'], 'the drink is still there, uncommitted');
  });

  test('combo: a dish that is not cooked neither counts as a perfect serve nor ends the run', () => {
    const level = { recipes: ['ckt', 'tea'], customers: 5, maxWaiting: 3, arrive: [0.2, 0.2], patience: 1000 };
    const keys = (orders) => orders.map((order) => order.keys[0]).join(' ');
    const run = start(level, { ...world, seed: findSeed(level, (orders) => keys(orders) === 'ckt tea ckt', world) });
    const everyoneWaits = (n) => () => run.state.customers.filter((customer) => customer && customer.state === 'waiting').length === n;
    const serveTea = () => {
      run.tap('tea');
      run.tap('milk');
      assert.equal(run.slot('bar0').action, 'serve');
      run.wait(1);
    };
    run.until(everyoneWaits(3));
    run.cook(CKT);
    run.slot();
    assert.deepEqual([run.state.combo, run.state.heat], [1, 0.16]);
    serveTea();
    assert.deepEqual([run.state.combo, run.state.heat], [1, 0.23], 'the tea leaves the run as it is');
    run.cook(CKT);
    run.slot();
    assert.deepEqual([run.state.combo, run.state.heat], [2, 0.39]);

    run.untilEvent('customerArrive', 5);   // the other tea and the third 炒粿条
    run.until(everyoneWaits(2));
    serveTea();
    assert.equal(run.state.combo, 2);
    run.cook(CKT);
    run.wait(data.STATIONS.wok.perfectWindow + 0.5);
    run.slot();
    assert.equal(run.state.combo, 0, 'a cooked dish that is served late does end it');
    assert.deepEqual(run.of('itemServed').map((evt) => [evt.dish.key, evt.perfect]),
      [['ckt', true], ['tea', false], ['ckt', true], ['tea', false], ['ckt', false]]);
    const { perfects, bestCombo } = run.sim.result();
    assert.deepEqual([perfects, bestCombo], [2, 2]);
  });

  test('hint: of two finished dishes, the one with the fewest seconds left goes out first', () => {
    const level = { recipes: ['ckt', 'toast'], customers: 2, maxWaiting: 2, arrive: [0.2, 0.2], patience: 1000 };
    const run = start(level, { ...world, seed: findSeed(level, (orders) => orders[0].keys[0] === 'ckt' && orders[1].keys[0] === 'toast', world) });
    run.untilEvent('customerArrive', 2);
    run.until(() => run.state.customers.every((customer) => !customer || customer.state === 'waiting'));
    run.cook(CKT);
    run.wait(1.5);   // a quarter of the wok's window is gone
    assert.equal(run.tap('bread').slotId, 'grill0');
    assert.deepEqual(run.slot('grill0'), { ok: true, action: 'cook' });
    run.until(() => run.state.slots.find((slot) => slot.id === 'grill0').state === 'done');
    run.wait(0.2);
    const [wok, grill] = ['wok0', 'grill0'].map((id) => run.state.slots.find((slot) => slot.id === id));
    assert.ok(wok.doneT > grill.doneT, 'the wok has used up the larger share of its window');
    assert.ok((1 - grill.doneT) * 2 < (1 - wok.doneT) * data.STATIONS.wok.doneWindow, 'but the grill burns first');
    assert.deepEqual(run.sim.hint(), { kind: 'slot', id: 'grill0' });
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

  test('hint: the order the screen speaks of is the one the hint cooks, whichever station the player filled last', () => {
    let asked = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const run = start({ recipes: ['ckt', 'hokkien'], customers: 8, maxWaiting: 3, arrive: [0.2, 0.6], patience: 1000 }, { seed, loadout: { slots: { wok: 2 } } });
      for (let i = 0; i < 6000 && run.state.phase === 'running'; i++) {
        const hint = run.sim.hint();
        if (hint?.kind === 'ingredient') {
          const { focus } = dishesOf.kitchenPlan(data, run.state);
          assert.ok(focus && focus.missing[0] === hint.id, `seed ${seed}: the hint says ${hint.id}, the card ${focus?.missing[0]}`);
          asked++;
        }
        // now and then the player begins something else than advised
        if (hint && i % 4 === 0) { if (i % 28 === 0 && hint.kind === 'ingredient') run.sim.tapIngredient('prawn'); else act(run.sim, hint); }
        run.tick();
      }
    }
    assert.ok(asked > 500, `${asked} times`);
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

// the part of a fresh save that belongs to the 头家, the day and the shops
const EMPTY_LIFE = {
  decor: {},
  hero: { who: null, xp: 0, spent: {}, talent: 1, face: null }, stamina: { have: null, at: 0 }, daily: { day: '', done: {}, chests: [], gift: false, snacks: 0, swaps: 0, runs: {} }, mail: { day: '', at: 0, over: 0, box: [] },
  gifts: 0, shops: {}, ever: { counts: {}, dishes: {} }, skip: 0, road: 90, pace: 2, ahead: 0,
  since: '', delivery: { tickets: 0, day: '' }, guard: { stage: 0, stars: {}, fed: 0, fry: 0, came: 0, best: 0, clean: 0, bosses: 0, lost: 0, take: [], menu: [], team: [], posts: {} }, gems: 0, week: { id: '', points: 0, chests: [] }, sheets: [], court: { best: 0, paid: 0, menu: [], day: '' }, pass: { life: false, month: '', sent: { life: '', month: '' }, trials: 0, trial: 0, clear: 0 }, login: { taken: 0, day: '', cards: 0 }, sweeps: 0, starter: { taken: 0, since: 0 }, deeds: {}, meals: { at: 0, box: [] }, offers: {}, shelf: { week: '', w: {}, month: '', m: {} }, coin: { won: 0 },
  stock: {}, staff: { next: 1, list: [], posts: {}, jobs: [], day: '', done: [], sent: { day: '', week: '' }, met: [], drawn: { star: 0, look: 0 } },
  fest: { from: '', n: 0, points: 0, stages: 0, rounds: 0, score: 0, picks: { A: 0, S: 0 }, lot: 0, lap: 0, bought: {} },
};

function saveTests() {
  const memoryStorage = () => {
    const items = new Map();
    return { items, getItem: (key) => (items.has(key) ? items.get(key) : null), setItem: (key, value) => { items.set(key, String(value)); }, removeItem: (key) => { items.delete(key); } };
  };

  test('save: default save', () => {
    assert.deepEqual(saves.defaultSave(), {
      v: 1, coins: 0, stars: {}, best: {}, upgrades: {}, settings: { sfx: true, music: true, buzz: true, hints: true, unlockAll: false, skipDraw: false, effects: true, guardSpeed: 1, laneZoom: 1, laneAuto: false, lang: '' }, seen: {}, trays: {}, layouts: {}, opened: [],
      kit: { bring: [], skillLv: {}, shards: {}, cards: {}, grades: {}, dishes: {}, gear: {}, pieces: {}, wear: {}, fancy: {}, hearts: {}, bestMoney: {}, bestServed: {}, guests: {} },
      ...EMPTY_LIFE,
    });
    assert.notEqual(saves.defaultSave().stars, saves.defaultSave().stars, 'every call gives a fresh object');
  });

  test('清零: whoever played before begins again from nothing, with the language and the sound he had; what he played stays where it was', () => {
    for (const [key, before] of [[saves.SAVE_KEY, 'towkay.save.v1'], [saves.TRIAL_SAVE_KEY, 'towkay.trial.v1']]) {
      const storage = memoryStorage(), old = JSON.stringify({ v: 1, coins: 900, gems: 70, stars: { 'hawker-1': 3 }, hero: { who: 'mei', xp: 5000 }, settings: { sfx: true, music: false, unlockAll: true, effects: false, lang: 'th' } });
      storage.items.set(before, old);
      const store = saves.createStore(storage, key), save = store.load(), fresh = saves.defaultSave();
      assert.deepEqual(save, { ...fresh, settings: { ...fresh.settings, music: false, effects: false, lang: 'th' } });
      save.coins = 12; save.settings.lang = ''; store.save(save);
      // from now on it is his new progress that counts, and the old one lies there untouched
      const again = saves.createStore(storage, key).load();
      assert.deepEqual([again.coins, again.settings.lang, storage.items.get(before)], [12, '', old]);
    }
    const storage = memoryStorage(); storage.items.set('towkay.save.v1', '{broken');
    assert.deepEqual(saves.createStore(storage).load(), saves.defaultSave());
  });

  test('save: store round trip under the key towkay.save.v2', () => {
    const storage = memoryStorage();
    const store = saves.createStore(storage);
    assert.deepEqual(store.load(), saves.defaultSave());
    const save = store.load();
    save.coins = 123;
    save.stars['hawker-1'] = 3;
    save.best['hawker-1'] = 54.2;
    save.upgrades.hawker = { wok: 1 };
    save.settings.music = false;
    save.settings.lang = 'th';
    save.seen.basics = true;
    store.save(save);
    assert.deepEqual([...storage.items.keys()], ['towkay.save.v2']);
    assert.deepEqual(saves.createStore(storage).load(), save, 'another store on the same storage reads it back');
    assert.notEqual(store.load(), save, 'load gives a copy');
  });

  test('save: the store knows whether progress outlasts the visit', () => {
    assert.equal(saves.createStore(memoryStorage()).persistent, true, 'a working storage keeps it');
    assert.equal(saves.createStore(null).persistent, false, 'no storage at all');
    const blocked = { getItem: () => { throw new Error('SecurityError'); }, setItem: () => { throw new Error('SecurityError'); }, removeItem: () => {} };
    assert.equal(saves.createStore(blocked).persistent, false, 'a storage that refuses');
    // a storage that fills up later: the first failed write is noticed, the session copy stays
    const filling = memoryStorage();
    const store = saves.createStore(filling);
    filling.setItem = () => { throw new Error('QuotaExceededError'); };
    const save = store.load();
    save.coins = 7;
    store.save(save);
    assert.equal(store.persistent, false);
    assert.equal(store.load().coins, 7, 'progress still lasts until the page closes');
  });

  test('save: broken or foreign stored data never throws and falls back to defaults', () => {
    const cases = ['', 'not json', 'null', '[]', '42', '{"v":2,"coins":50}', '{"coins":50}'];
    for (const text of cases) {
      const storage = memoryStorage();
      storage.items.set('towkay.save.v2', text);
      assert.deepEqual(saves.createStore(storage).load(), saves.defaultSave(), JSON.stringify(text));
    }
    const storage = memoryStorage();
    storage.items.set('towkay.save.v2', JSON.stringify({
      v: 1, coins: -5, stars: { a: 9, b: 'x', c: 2.7 }, best: { a: 'much', b: 12.5 }, upgrades: { hawker: { wok: 1.9, fire: -1 }, bad: 3 },
      settings: { sfx: 'yes', music: false }, decor: { 'hawker-3': 7, 'hawker-6': '1' }, seen: { tip: true, other: 1 }, trays: { hawker: ['egg', 5], kopitiam: 'kaya' }, layouts: { hawker: 'sides', kopitiam: 5, x: ['rows'] }, junk: 1,
      kit: { bring: ['tea', 7], skillLv: { freeze: 2, tea: 'x' }, shards: { freeze: 3.8 }, cards: 7, looks: { gold: true, x: 1 }, wear: { wok: 'gold', outfit: 3 }, sinceLook: -2 },
      hero: { who: 5, xp: 12.5, spent: { charm: 3, craft: -1 } }, stamina: { have: 'x', at: 7 }, daily: { day: '2026-01-02', done: { play: 2 }, chests: [true, 0], gift: 1, snacks: 2 }, mail: { day: '2026-01-01', over: 3.4, box: [{ id: 'over', stamina: 9 }, { id: 'over', stamina: 0 }, 7] },
      gifts: 3.2, shops: { hawker: { lv: 2, at: 5 }, kopitiam: { lv: 0, at: 5 }, x: 1 }, skip: -3, ever: { counts: { serve: 7.9, combo: 'x' }, dishes: [1] },
      stock: { brick: 4.6, wood: -1, x: 'y' }, staff: { next: 2, list: [{ id: 1, grade: 2, perk: 'buyer', face: 3, attr: 'charm' }, { id: 1, grade: 0, perk: 'keeper' }, { id: 7, grade: 9, perk: 'keeper' }, { id: 4, grade: 1, perk: 'x' }, { id: 5, grade: 0, perk: 'runner' }], posts: { hawker: [1, 9], x: 3 }, jobs: [{ task: 'yard', who: 5, until: 99 }, { task: 'yard', who: 8, until: 99 }], day: '2026-01-02', done: ['yard', 3], crates: 2.5, hires: 'x' },
    }));
    assert.deepEqual(saves.createStore(storage).load(), {
      v: 1, coins: 0, stars: { a: 3, c: 2 }, best: { b: 12.5 }, upgrades: { hawker: { wok: 1 } },
      settings: { sfx: true, music: false, buzz: true, hints: true, unlockAll: false, skipDraw: false, effects: true, guardSpeed: 1, laneZoom: 1, laneAuto: false, lang: '' }, pace: 1, ahead: 0, decor: {}, seen: { tip: true }, trays: { hawker: ['egg'] }, layouts: { hawker: 'sides' }, opened: null,
      kit: { bring: ['tea'], skillLv: { freeze: 2 }, shards: { freeze: 3 }, cards: {}, grades: {}, dishes: {}, gear: { wok: 20 }, pieces: {}, wear: { wok: 'gold' }, fancy: {}, hearts: {}, bestMoney: {}, bestServed: {}, guests: {} },
      hero: { who: null, xp: 12, spent: { charm: 3 }, talent: 1, face: null }, stamina: { have: null, at: 7 }, daily: { day: '2026-01-02', done: { play: 2 }, chests: [true, false], gift: false, snacks: 2, swaps: 0, runs: {} }, mail: { day: '2026-01-01', at: 0, over: 3, box: [{ id: 'over', day: '', stamina: 9 }] },
      gifts: 3, fest: EMPTY_LIFE.fest, shops: { hawker: { lv: 2, at: 5, fit: { lv: 0, in: {}, look: null } } }, ever: { counts: { serve: 7 }, dishes: {} }, skip: 0, road: 10,
      since: '', delivery: { tickets: 0, day: '' }, guard: { stage: 0, stars: {}, fed: 0, fry: 0, came: 0, best: 0, clean: 0, bosses: 0, lost: 0, take: [], menu: [], team: [], posts: {} }, gems: 0, week: { id: '', points: 0, chests: [] }, sheets: [], court: { best: 0, paid: 0, menu: [], day: '' }, pass: { life: false, month: '', sent: { life: '', month: '' }, trials: 0, trial: 0, clear: 0 }, login: { taken: 0, day: '', cards: 0 }, sweeps: 0, starter: { taken: 0, since: 0 }, deeds: {}, meals: { at: 0, box: [] }, offers: {}, shelf: { week: '', w: {}, month: '', m: {} }, coin: { won: 0 },
      stock: { brick: 4 }, staff: { next: 6, list: [{ id: 1, grade: 2, perk: 'buyer', face: 3, attr: 'charm' }, { id: 5, grade: 0, perk: 'runner', face: 0, attr: 'craft' }], posts: { hawker: [1] }, jobs: [{ task: 'yard', who: 5, until: 99 }], day: '2026-01-02', done: ['yard'], sent: { day: '', week: '' }, met: [], drawn: { star: 0, look: 0 } },
    });
  });

  test('trays: the player\'s own order is kept per venue; one that does not fit counts as none', () => {
    const storage = memoryStorage(), store = saves.createStore(storage), save = store.load();
    const table = data.STAGES.hawker.trays, own = [...table].reverse();
    assert.deepEqual(saves.trayOrder(save, 'hawker', data), table);
    save.trays.hawker = own;
    store.save(save);
    const again = saves.createStore(storage).load();
    assert.deepEqual(saves.trayOrder(again, 'hawker', data), own);
    assert.deepEqual(saves.trayOrder(again, 'kopitiam', data), data.STAGES.kopitiam.trays);
    for (const bad of [own.slice(1), [...own.slice(1), own[1]], [...own, 'extra']]) {
      again.trays.hawker = bad;
      assert.deepEqual(saves.trayOrder(again, 'hawker', data), table, bad.join());
    }
    assert.notEqual(saves.trayOrder(save, 'hawker', data), save.trays.hawker, 'a copy');
  });

  test('layouts: five, each given by a level that brings nothing else; an unknown or closed one counts as none', () => {
    const storage = memoryStorage(), store = saves.createStore(storage), save = store.load(), { LAYOUTS, LAYOUT_IDS } = layouts;
    assert.equal(LAYOUT_IDS.length, 5);
    assert.deepEqual(LAYOUT_IDS.filter((id) => layouts.layoutOpen(save, id, data)), ['rows']);
    const givers = LAYOUT_IDS.slice(1).map((id) => LAYOUTS[id].from), all = data.STAGES.hawker.levels.map(({ id }) => id);
    assert.deepEqual([...givers].sort((a, b) => all.indexOf(a) - all.indexOf(b)), givers, 'in the order of the levels');
    for (const id of givers) assert.ok(all.includes(id) && layouts.layoutFrom(id), id);
    save.layouts.hawker = 'sides';
    assert.equal(layouts.layoutOf(save, 'hawker', data), 'rows', 'not come yet');
    for (const id of all.slice(0, 10)) save.stars[id] = 1;
    store.save(save);
    const again = saves.createStore(storage).load();
    assert.equal(layouts.layoutOf(again, 'hawker', data), 'sides');
    assert.equal(layouts.layoutOf(again, 'kopitiam', data), 'rows', 'every venue has its own');
    again.layouts.hawker = 'constructor';
    assert.equal(layouts.layoutOf(again, 'hawker', data), 'rows');
  });

  test('layouts: everything stands on the counter, no tray lies on another and no two share a finger\'s room', () => {
    const { D } = dims, half = D.counterW / 2;
    for (const stageId of data.STAGE_ORDER) {
      const { stations, trays } = data.STAGES[stageId];
      for (const most of ['base', 'max']) {
        const types = stations.flatMap((one) => Array(one[most]).fill(one.type));
        for (const id of layouts.LAYOUT_IDS) {
          const set = layouts.setOut(id, Math.ceil(trays.length / 2), types), name = `${stageId} ${most} ${id}`;
          assert.equal(set.trays.length, trays.length, name);
          assert.equal(set.stations.length, types.length, name);
          for (const [x, z] of set.trays) {
            assert.ok(Math.abs(x) + set.w / 2 <= half + 0.01, `${name}: tray at ${x} over the side`);
            assert.ok(z + set.d / 2 <= D.counterZ1 + 0.01 && z - set.d / 2 >= D.counterZ0, `${name}: tray at ${z} over the edge`);
          }
          const apart = (a, b, w, d) => Math.abs(a[0] - b[0]) >= w - 0.011 || Math.abs(a[1] - b[1]) >= d - 0.011;
          set.trays.forEach((a, i) => set.trays.slice(i + 1).forEach((b) => {
            assert.ok(apart(a, b, set.w, set.d), `${name}: trays ${a} and ${b} overlap`);
            assert.ok(apart(a, b, set.reach[0] * 2, set.reach[1] * 2), `${name}: a finger between ${a} and ${b} could mean both`);
          }));
          set.stations.forEach((a, i) => set.stations.slice(i + 1).forEach((b, j) => {
            const w = (type) => dims.STATION_WIDTH[type] ?? D.stationW;
            assert.ok(apart(a, b, (w(types[i]) + w(types[i + 1 + j])) / 2, 0.6), `${name}: stoves ${a} and ${b} overlap`);
          }));
          for (const [i, [x]] of set.stations.entries()) assert.ok(Math.abs(x) + (dims.STATION_WIDTH[types[i]] ?? D.stationW) / 2 <= half + 0.01, `${name}: stove at ${x} over the side`);
        }
      }
    }
  });

  test('restar: old takings get the stars they are worth today, none is lost', () => {
    const save = saves.defaultSave(), [first, second, third] = data.STAGES.daichow.levels;
    Object.assign(save.best, { [first.id]: first.stars[1], [second.id]: second.stars[0] - 1, [third.id]: 1 });
    Object.assign(save.stars, { [first.id]: 1, [second.id]: 0, [third.id]: 3 });
    assert.equal(saves.restar(save, data), true);
    assert.deepEqual([first, second, third].map(({ id }) => save.stars[id]), [2, 0, 3]);
    assert.equal(saves.restar(save, data), false);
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
      slots: { wok: stage.stations[0].base }, holds: stage.baseHolds, cookMul: 1, doneWindowMul: 1, patienceMul: 1, tipMul: 1, priceMul: 1, priceAdd: {}, feverTime: 8,
    });
    const upgrades = data.UPGRADES.hawker;
    const effectOf = (id, level) => upgrades.find((u) => u.id === id).levels[level].effect;
    save.upgrades.hawker = { wok: 1, fire: 2, thick: 1, rack: 2, stools: 2, sign: 1, prawns: 1, hei: 1, secret: 3 };
    const loadout = saves.computeLoadout(save, 'hawker', data);
    assert.deepEqual(loadout.slots, { wok: 2 });
    assert.equal(loadout.holds, stage.baseHolds + 2);
    near(loadout.cookMul, effectOf('fire', 0).cookMul * effectOf('fire', 1).cookMul, EXACT);
    near(loadout.doneWindowMul, effectOf('thick', 0).doneWindowMul, EXACT);
    near(loadout.patienceMul, effectOf('stools', 0).patienceMul * effectOf('stools', 1).patienceMul, EXACT);
    near(loadout.tipMul, effectOf('sign', 0).tipMul, EXACT);
    assert.deepEqual(loadout.priceAdd, effectOf('prawns', 0).priceAdd);
    assert.equal(loadout.feverTime, 8 + effectOf('hei', 0).feverTime);
    near(loadout.priceMul, 1 + 3 * balance.SECRET.share, EXACT);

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
    // the third wok is for later: it waits for its level, and nobody needs it for the stars
    assert.deepEqual([saves.upgradeState(save, 'hawker', 'wok', data), saves.buyUpgrade(save, 'hawker', 'wok', data)], [{ level: 1, max: 2, nextCost: null, affordable: false }, { ok: false, reason: 'early' }]);
    assert.deepEqual([wok.levels[1].from, wok.levels[1].spare, saves.nextStep(save, 'hawker', wok, data).open], ['hawker-26', true, false]);
    save.ahead = 1000;
    for (const level of data.STAGES.hawker.levels.slice(0, 25)) save.stars[level.id] = 3;
    assert.deepEqual(saves.upgradeState(save, 'hawker', 'wok', data), { level: 1, max: 2, nextCost: second, affordable: true });
    assert.deepEqual(saves.buyUpgrade(save, 'hawker', 'wok', data), { ok: true });
    assert.deepEqual(saves.upgradeState(save, 'hawker', 'wok', data), { level: 2, max: 2, nextCost: null, affordable: false });
    assert.deepEqual(saves.buyUpgrade(save, 'hawker', 'wok', data), { ok: false, reason: 'max' });
    assert.deepEqual([save.coins, save.upgrades.hawker.wok], [5, 2]);
    assert.deepEqual(saves.computeLoadout(save, 'hawker', data).slots, { wok: 3 });
    assert.deepEqual(saves.buyUpgrade(save, 'hawker', 'nothing', data), { ok: false, reason: 'max' });
  });

  test('tools: many small steps that open along the venue, more of them in every further venue, together as much as is written beside them', () => {
    const count = (id) => data.UPGRADES[id].reduce((all, { levels }) => all + levels.length, 0), counts = data.STAGE_ORDER.map(count);
    assert.ok(counts[0] >= 60 && counts[1] > counts[0] && counts[2] > counts[1] && counts[3] >= counts[2], counts.join(' '));
    for (const stageId of data.STAGE_ORDER) {
      const { levels } = data.STAGES[stageId], at = (step) => (step.from ? levels.findIndex(({ id }) => id === step.from) : 0), opens = new Set();
      for (const { id, levels: steps } of data.UPGRADES[stageId]) {
        steps.forEach((step, i) => { assert.ok(at(step) >= 0 && (!i || (at(step) > at(steps[i - 1]) && step.cost >= steps[i - 1].cost)), `${stageId} ${id} step ${i + 1}`); opens.add(at(step)); });
      }
      // something new to raise all along the way: never five levels in a row without
      const list = [...opens].sort((a, b) => a - b);
      assert.ok(list.every((n, i) => !i || n - list[i - 1] <= 4) && list.at(-1) >= levels.length * 0.85 && list.at(-1) < levels.length, `${stageId}: ${list.join(' ')}`);
      const full = saves.defaultSave();
      full.upgrades[stageId] = Object.fromEntries(data.UPGRADES[stageId].map(({ id, levels: steps }) => [id, steps.length]));
      const all = saves.computeLoadout(full, stageId, data);
      near(all.cookMul, 0.72, 1e-6); near(all.doneWindowMul, 1.63, 1e-6); near(all.patienceMul, 1.32, 1e-6); near(all.tipMul, 1.5, 1e-6);
      assert.equal(all.holds, data.STAGES[stageId].baseHolds + 2);
    }
    // 一键升级 buys what is on sale and nothing that still waits
    const save = saves.defaultSave();
    save.coins = 1e6;
    const steps = saves.cheapestSteps(save, 'hawker', data);
    assert.deepEqual(steps.map(({ id }) => id), ['wok']);
    save.ahead = 1000;
    for (const level of data.STAGES.hawker.levels.slice(0, 9)) save.stars[level.id] = 3;
    for (const { id } of saves.cheapestSteps(save, 'hawker', data)) assert.ok(saves.buyUpgrade(save, 'hawker', id, data).ok, id);
    assert.ok(saves.upgradesOn(save, 'hawker', data).every((upgrade) => !saves.nextStep(save, 'hawker', upgrade, data)?.open));
  });

  test('tools of a save from before: what was bought counts for the same share of the way, once', () => {
    const save = saves.defaultSave();
    save.upgrades = { hawker: { wok: 2, fire: 1, thick: 2, rack: 1, prawns: 1, hei: 1, secret: 5 }, daichow: { fire: 2, fans: 1 } };
    assert.equal(saves.carryTools(save, data), true);
    assert.deepEqual(save.upgrades, { hawker: { wok: 2, fire: 5, thick: 10, rack: 1, prawns: 10, hei: 6, secret: 5 }, daichow: { fire: 20, fans: 10 } });
    assert.equal(saves.carryTools(save, data), false);
    assert.equal(save.upgrades.hawker.fire, 5);
  });

  test('菜升级: a level asks for the cards of what is in the dish and for coins, every ten levels bring a colour, and each colour asks for more', () => {
    const { TOP, PER_COLOUR, COLOURS, DISH, KINDS, stepCost, raiseDish, raiseMany, dishInfo, dishLevel, colourOf } = dishOf, save = saves.defaultSave();
    assert.deepEqual([TOP, PER_COLOUR, COLOURS.map(({ name }) => name).join(''), KINDS.map(({ id }) => Object.values(DISH).filter(({ kind }) => kind === id).length)], [50, 10, '白绿蓝紫金', [12, 6, 6]]);
    const costs = Array.from({ length: TOP - 1 }, (_, i) => stepCost(i + 1)), upTo = (level) => costs.slice(0, level - 1).reduce((all, { cards }) => all + cards, 0);
    assert.equal(stepCost(TOP), null);
    for (let c = 1; c < 5; c++) assert.ok(upTo(c * 10 + 1) > 2 * upTo((c - 1) * 10 + 1), `colour ${c}`);
    assert.deepEqual([colourOf(10), colourOf(11), colourOf(50)], [0, 1, 4]);
    assert.equal(raiseDish(save, 'ckt', data).reason, 'cards');
    const { needs, coins } = dishInfo(save, 'ckt', data);
    for (const { id, need } of needs) save.kit.cards[id] = need;
    assert.equal(raiseDish(save, 'ckt', data).reason, 'coins');
    save.coins = coins;
    assert.deepEqual([raiseDish(save, 'ckt', data).level, save.coins, needs.every(({ id }) => save.kit.cards[id] === 0), dishLevel(save, 'ckt')], [2, 0, true, 2]);
    // many at once stop at the next colour
    for (const { id } of needs) save.kit.cards[id] = 1e5;
    save.coins = 1e7;
    const many = raiseMany(save, 'ckt', data);
    assert.deepEqual([many.ok, many.level, many.colour, many.steps], [true, 11, 1, 9]);
    for (let i = 0; i < 9; i++) raiseMany(save, 'ckt', data);
    assert.deepEqual([dishLevel(save, 'ckt'), raiseDish(save, 'ckt', data).reason], [TOP, 'max']);
    // the grades of before come back as cards, once
    const old = saves.defaultSave(); old.kit.grades = { prawn: 2, egg: 1 };
    assert.deepEqual([dishOf.carryGrades(old), old.kit.cards.prawn, old.kit.cards.egg, dishOf.carryGrades(old)], [true, dishOf.PAID[2], dishOf.PAID[1], false]);
  });

  test('菜升级: what the whole book gives stays small beside what the shops earn', () => {
    const save = saves.defaultSave();
    save.kit.dishes = Object.fromEntries(Object.keys(dishOf.DISH).map((id) => [id, dishOf.TOP]));
    const help = dishOf.helpOf(save);
    assert.ok(help.shop + dishOf.bookShare(save) <= 0.2 && help.shop > 0, `店铺收入 +${help.shop} and ${dishOf.bookShare(save)}`);
    // a tip is a small part of what a dish brings: a third more of it is little money
    assert.ok([help.wait, help.xp].every((share) => share > 0 && share <= 0.2) && help.tip > 0 && help.tip <= 1 / 3, JSON.stringify(help));
  });

  test('登录送礼: fourteen days on which he comes, a missed one is not lost; a sure S on the seventh, one to choose on the last', () => {
    const save = finish(saves.defaultSave(), 'hawker'), random = seededRandom(3), { LOGIN, takeLogin, loginState, chooseCards } = loginOf, got = [];
    assert.equal(LOGIN.length, 14);
    for (let i = 0; i < 14; i++) {
      const now = NOON + i * 2 * DAY, had = dailyOf.staminaState(save, data, now).have, people = save.staff.list.length, one = takeLogin(save, data, now, random);
      assert.deepEqual([one.ok, one.day, takeLogin(save, data, now, random).reason], [true, i, 'taken']);
      assert.equal(dailyOf.staminaState(save, data, now).have - had, loginOf.EVERY.stamina, `day ${i + 1}`);
      if (i === 6) assert.deepEqual([save.staff.list.length - people, save.staff.list.at(-1).grade, save.staff.list.at(-1).face], [1, 4, loginOf.SURE_S]);
      if (i === 2) assert.ok(adsOf.adFree(save, now) && adsOf.adFree(save, now + 2.9 * DAY) && !adsOf.adFree(save, now + 3.1 * DAY));
      got.push(one);
    }
    assert.deepEqual([loginState(save, NOON + 40 * DAY).over, save.fest.picks.S, save.login.cards], [true, 1, 100]);
    const cards = chooseCards(save, data, 'ckt').gifts;
    assert.ok(cards.reduce((all, { count }) => all + count, 0) >= 100 && chooseCards(save, data, 'ckt').reason === 'gone');
  });

  test('每日任务 「领今天的免费礼物」: 登录送礼 is that gift while it runs, also when it was taken before there were tasks', () => {
    const save = finish(saves.defaultSave(), 'hawker'), on = lifeOf.createLife({ data, getSave: () => save, keep: () => {} }).callbacks, done = () => dailyOf.dailyState(save, data, on.now()).tasks.find(({ id }) => id === 'gift').done;
    assert.equal(done(), false); assert.ok(on.takeLogin().tasks.includes('gift') && done());
    save.daily.done = {}; dailyOf.note(save, data, on.now(), { play: 1 }); assert.ok(done());
    const later = finish(saves.defaultSave(), 'hawker'); dailyOf.note(later, data, NOON, { play: 1 }); assert.equal(dailyOf.dailyState(later, data, NOON).tasks[0].done, false);
  });

  test('看广告 +1 次: two a day at each of the six places, fresh every morning; with a card without an advertisement', () => {
    const save = finish(saves.defaultSave(), 'hawker'), { PLACES, takeAd, adState, ADS } = adsOf;
    assert.equal(PLACES.length, 6);
    const before = { tickets: save.delivery.tickets, coins: save.coins };
    for (const place of ['stamina', 'coins', 'ticket']) assert.deepEqual([takeAd(save, data, NOON, place).ok, takeAd(save, data, NOON, place).ok, takeAd(save, data, NOON, place).reason, adState(save, NOON, place).left], [true, true, 'limit', 0], place);
    assert.ok(save.delivery.tickets === before.tickets + 2 && save.coins > before.coins);
    // a sweep and a big guest come back only when some were used
    assert.equal(takeAd(save, data, NOON, 'sweep', 'hawker-3').reason, 'gone');
    dailyOf.today(save, NOON).runs['hawker-3'] = 7;
    assert.deepEqual([takeAd(save, data, NOON, 'sweep', 'hawker-3').ok, dailyOf.today(save, NOON).runs['hawker-3']], [true, 7 - ADS.sweeps]);
    assert.equal(adState(save, NOON, 'guest').free, false);
    cardsOf.turnOn(save, NOON, 'month');
    assert.equal(adState(save, NOON, 'guest').free, true);
    assert.equal(adState(save, NOON + DAY, 'coins').left, ADS.day);
  });

  test('外卖 opens one stage further with every level of the 头家', () => {
    const { waitsFor, nextStage, stageOpen } = guardOf, at = (level, won) => { const save = saveAt(level); save.guard.stage = won; return save; };
    assert.deepEqual([nextStage(at(1, 0)), nextStage(at(1, 1)), waitsFor(at(1, 2)), nextStage(at(1, 2))], [1, 2, { stage: 3, need: 2 }, 2]);
    assert.deepEqual([waitsFor(at(12, 12)), nextStage(at(12, 12)), stageOpen(at(12, 13), 14), waitsFor(at(12, 13))], [null, 13, false, { stage: 14, need: 13 }]);
  });

  test('招聘 opens after 1-20, or with the first shop; its tickets come with it', () => {
    const save = saves.defaultSave(), random = seededRandom(2);
    assert.equal(staffOf.hireOpen(save), false);
    save.stars[staffOf.HIRE_FROM] = 1;
    assert.equal(staffOf.hireOpen(save), true);
    unlocksOf.takePresents(save, data, NOON, random);
    assert.equal(staffOf.stockOf(save, 'hire'), 5);
  });

  test('results: coins are the money rounded, stars and best only go up, replays pay again', () => {
    const save = saves.defaultSave();
    assert.deepEqual(saves.applyResult(save, 'hawker-1', { money: 41.5, stars: 2 }), { coins: 42, extra: 0, stars: 2, newBest: true, hadBest: false, firstClear: true });
    assert.deepEqual([save.coins, save.stars['hawker-1'], save.best['hawker-1']], [42, 2, 41.5]);
    assert.deepEqual(saves.applyResult(save, 'hawker-1', { money: 30.4, stars: 1 }), { coins: 30, extra: 0, stars: 1, newBest: false, hadBest: true, firstClear: false });
    assert.deepEqual([save.coins, save.stars['hawker-1'], save.best['hawker-1']], [72, 2, 41.5]);
    assert.deepEqual(saves.applyResult(save, 'hawker-1', { money: 50, stars: 3 }), { coins: 50, extra: 0, stars: 3, newBest: true, hadBest: true, firstClear: false });
    assert.deepEqual([save.coins, save.stars['hawker-1'], save.best['hawker-1']], [122, 3, 50]);
    assert.deepEqual(saves.applyResult(save, 'hawker-2', { money: 12, stars: 0 }), { coins: 12, extra: 0, stars: 0, newBest: true, hadBest: false, firstClear: false });
    assert.equal(save.stars['hawker-2'], 0);
    assert.deepEqual(saves.applyResult(save, 'hawker-2', { money: 40, stars: 1 }), { coins: 40, extra: 0, stars: 1, newBest: true, hadBest: true, firstClear: true });
  });

  test('unlocking: the first level is open, each next one needs a star on the one before', () => {
    const ids = stage.levels.map((level) => level.id);
    const save = saves.defaultSave();
    assert.deepEqual(ids.filter((id) => saves.isUnlocked(save, id, data)), [ids[0]]);
    save.stars[ids[0]] = 0;
    assert.equal(saves.isUnlocked(save, ids[1], data), false, 'a played but failed level opens nothing');
    save.stars[ids[0]] = 1;
    save.stars[ids[1]] = 3;
    assert.deepEqual(ids.filter((id) => saves.isUnlocked(save, id, data)), ids.slice(0, 3));
    assert.equal(saves.isUnlocked(save, 'nowhere-1', data), false);

    const lookAround = saves.defaultSave();
    lookAround.settings.unlockAll = true;
    assert.deepEqual(ids.filter((id) => saves.isUnlocked(lookAround, id, data)), ids, 'the "unlock everything" setting opens every level');
    assert.equal(saves.isUnlocked(lookAround, 'nowhere-1', data), false);
  });

  test('unlocking: a further stage opens when the last level of the one before it has a star', () => {
    const ids = stage.levels.map((level) => level.id), last = ids[ids.length - 1];
    const cafe = { ...stage, unlock: { stage: 'hawker' }, levels: ['cafe-1', 'cafe-2'].map((id) => testLevel({ id })) };
    const world = { ...data, STAGES: { hawker: stage, cafe }, STAGE_ORDER: ['hawker', 'cafe', 'not-built'] };
    const open = (save) => [...ids, 'cafe-1', 'cafe-2'].filter((id) => saves.isUnlocked(save, id, world));
    const save = grownUp();
    for (const id of ids.slice(0, -1)) save.stars[id] = 3;
    assert.deepEqual(open(save), ids, 'all the stars of the levels before the last do not renovate the shop');
    save.stars[last] = 1;
    assert.deepEqual(open(save), [...ids, 'cafe-1']);
    save.stars['cafe-1'] = 2;
    assert.deepEqual(open(save), [...ids, 'cafe-1', 'cafe-2']);

    // a venue played under an earlier rule is not taken away again
    const early = grownUp();
    Object.assign(early.stars, { [ids[0]]: 1, 'cafe-1': 1 });
    assert.deepEqual(open(early), [...ids.slice(0, 2), 'cafe-1', 'cafe-2']);

    // without a rule, or with a rule about a stage that is not built, a stage is open from the start
    for (const unlock of [undefined, { stage: 'not-built' }]) {
      const free = { ...world, STAGES: { hawker: stage, cafe: { ...cafe, unlock } } };
      assert.equal(saves.isUnlocked(grownUp(), 'cafe-1', free), true);
      assert.equal(saves.isUnlocked(grownUp(), 'cafe-2', free), false);
    }
  });

  test('the shop grows: three levels bring a decoration, their stars its version', () => {
    const save = saves.defaultSave();
    for (const stageId of data.STAGE_ORDER) {
      const slots = growth.decorSlots(data, stageId);
      assert.deepEqual(slots.map((slot) => [slot.id, slot.at, slot.levels.map((level) => level.id)]),
        [3, 6, 9].map((n) => [`${stageId}-${n}`, n - 1, [n - 2, n - 1, n].map((k) => `${stageId}-${k}`)]));
    }
    const [first] = growth.decorSlots(data, 'hawker');
    const state = (...stars) => { stars.forEach((n, i) => { save.stars[`hawker-${i + 1}`] = n; }); return growth.decorState(save, first); };
    assert.deepEqual(state(0, 0, 0), { version: null, stars: 0, next: 3 });
    assert.deepEqual(state(3, 3, 0), { version: null, stars: 6, next: 3 }, 'all three levels have to be played through');
    for (const [stars, version, next] of [[[1, 1, 1], 0, 6], [[3, 1, 1], 0, 6], [[2, 2, 2], 1, 9], [[3, 3, 2], 1, 9], [[3, 3, 3], 2, null]]) {
      assert.deepEqual(state(...stars), { version, stars: stars.reduce((a, b) => a + b), next });
    }
    assert.deepEqual(growth.ownedDecor(save, data), { 'hawker-3': 2 });
  });

  test('the shop grows: every earned version may hang there; its points and a better one earned later do not depend on it', () => {
    const save = saves.defaultSave(), [slot] = growth.decorSlots(data, 'hawker'), hang = (version) => growth.hangDecor(save, data, slot.id, version), shown = () => [growth.shownVersion(save, slot), growth.shownDecor(save, data)[slot.id]];
    assert.deepEqual([hang(0), shown(), save.decor], [false, [null, undefined], {}], 'nothing earned, nothing to hang up');
    for (const n of [1, 2, 3]) save.stars[`hawker-${n}`] = 2;
    const points = JSON.stringify(heroOf.attributes(save, data));
    assert.deepEqual([hang(2), hang(-1), hang(0.5), hang(0), shown()], [false, false, false, true, [0, 0]]);
    assert.equal(JSON.stringify(heroOf.attributes(save, data)), points, 'the look alone changes');
    assert.deepEqual([hang(1), shown(), save.decor], [true, [1, 1], {}], 'back to the best one: no choice any more');
    for (const n of [1, 2, 3]) save.stars[`hawker-${n}`] = 3;
    assert.deepEqual(shown(), [2, 2]);
    // the choice is still there after the page was closed, and nonsense in a save is dropped
    hang(1);
    const items = new Map(), storage = { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => { items.set(key, String(value)); }, removeItem: (key) => { items.delete(key); } }, store = saves.createStore(storage);
    store.save({ ...save, decor: { ...save.decor, 'hawker-6': 9, 'hawker-9': 'x' } });
    assert.deepEqual(store.load().decor, { [slot.id]: 1 });
  });

  test('the shop grows: what one level changed in it', () => {
    const save = saves.defaultSave();
    const play = (id, stars) => { const before = { ...save.stars }; saves.applyResult(save, id, { money: 1, stars }); return growth.shopNews(before, save, id, data); };
    assert.equal(play('hawker-1', 1), null);
    assert.equal(play('hawker-2', 1), null);
    assert.equal(play('hawker-3', 0), null);
    assert.deepEqual(play('hawker-3', 1), { decor: { id: 'hawker-3', stageId: 'hawker', from: null, to: 0 }, grown: null });
    assert.equal(play('hawker-3', 1), null, 'the same again is no news');
    assert.equal(play('hawker-1', 3), null, 'five stars: still the ordinary one');
    assert.deepEqual(play('hawker-2', 3).decor, { id: 'hawker-3', stageId: 'hawker', from: 0, to: 1 }, 'a better version after a replay');
    assert.equal(play('hawker-2', 1), null, 'stars never go down');
    for (let n = 4; n <= 9; n++) play(`hawker-${n}`, 3);
    assert.deepEqual(growth.ownedDecor(save, data), { 'hawker-3': 1, 'hawker-6': 2, 'hawker-9': 2 });
    for (const n of [10, 12, 30, 39]) assert.equal(play(`hawker-${n}`, 3), null, 'the later rounds hang nothing up');
    assert.deepEqual(play('hawker-40', 1), { decor: null, grown: 'kopitiam' });
    assert.equal(play('hawker-40', 3), null);
  });

  test('the shop grows: only the last level of a venue brings the renovation', () => {
    const news = (stars, id, won) => growth.shopNews(stars, { ...saves.defaultSave(), stars: { ...stars, [id]: won } }, id, data);
    // with every level open a later venue can be played first: that renovates nothing
    for (const id of ['kopitiam-1', 'daichow-1', 'restaurant-5', 'restaurant-90', 'hawker-10']) assert.equal(news({ 'hawker-1': 2 }, id, 3), null, id);
    // and the renovation comes all the same once its level is won
    assert.equal(news({ 'kopitiam-1': 2 }, 'hawker-40', 1).grown, 'kopitiam');
    assert.equal(news({}, 'kopitiam-75', 1).grown, 'daichow');
    assert.equal(news({}, 'daichow-90', 2).grown, 'restaurant');
  });

  test('the shop grows: a venue that was open by an earlier rule stays open', () => {
    const storage = memoryStorage(), stars = { 'hawker-1': 3, 'hawker-2': 3, 'hawker-3': 2, 'hawker-4': 2 };
    const load = (raw) => { storage.items.set('towkay.save.v2', JSON.stringify({ v: 1, coins: 5, ...raw })); return saves.createStore(storage).load(); };
    // as main.js does it: the venues first, then the levels that wait for the 头家
    // ten stars, in the first version
    const save = load({ stars });
    assert.equal(save.opened, null, 'an old save says that it has not been asked');
    assert.equal(saves.isUnlocked(save, 'kopitiam-1', data), false);
    assert.equal(growth.keepOpened(save, data), true);
    assert.deepEqual([save.opened, save.road], [['kopitiam'], 90]);
    assert.equal(saves.keepPace(save, data), true);
    assert.equal(saves.isUnlocked(save, 'kopitiam-1', data), true);
    assert.equal(saves.isUnlocked(save, 'daichow-1', data), false);
    saves.createStore(storage).save(save);
    const again = saves.createStore(storage).load();
    assert.deepEqual(again.opened, ['kopitiam']);
    assert.equal(growth.keepOpened(again, data), false, 'asked once');
    const few = load({ stars: { 'hawker-1': 3, 'hawker-2': 3, 'hawker-3': 3 } });
    growth.keepOpened(few, data);
    assert.deepEqual(few.opened, []);
    // the tenth level, when a venue had no more than ten
    const tenth = load({ stars: { 'hawker-10': 1, 'kopitiam-10': 2 }, opened: [] });
    growth.keepOpened(tenth, data);
    assert.deepEqual(tenth.opened, ['kopitiam', 'daichow']);
    // and of a save from now on it opens nothing
    const now = saves.defaultSave();
    now.stars['hawker-10'] = 3;
    assert.equal(growth.keepOpened(now, data), false);
    assert.equal(saves.isUnlocked(now, 'kopitiam-1', data), false);
  });

  test('what starts at a level of the first venue is there for whoever has played on', () => {
    const save = saves.defaultSave();
    save.stars['hawker-10'] = 3;
    assert.equal(saves.cameTo(save, 'hawker-11', data), true);
    assert.equal(saves.cameTo(save, 'hawker-13', data), false);
    save.stars['kopitiam-1'] = 1;
    assert.equal(saves.cameTo(save, 'hawker-13', data), true);
    assert.equal(saves.cameTo(save, 'kopitiam-5', data), false);
  });

  test('chests of the later rounds: three levels fill one, their stars open its parts, each once', () => {
    for (const stageId of data.STAGE_ORDER) {
      const slots = growth.chestSlots(data, stageId), ends = balance.roundEnds(stageId);
      assert.ok(slots.every(({ levels }) => levels.length === 3) && new Set(slots.flatMap(({ levels }) => levels)).size === 3 * slots.length, stageId);
      assert.deepEqual([slots.length > 0, slots.every(({ levels }) => levels.every(({ boss }, i) => !boss || i === 2 || !ends.includes(levels[i].n)))], [true, true]);
      assert.equal(collection.CHESTS[stageId].length, ends.length, 'a row for every round');
    }
    const save = saves.defaultSave(), random = seededRandom(5), slot = growth.chestSlots(data, 'hawker')[0], [one, two, three] = slot.levels.map(({ id }) => id);
    const play = (id, stars) => { const before = { ...save.stars }; saves.applyResult(save, id, { money: 1, stars }); const had = save.coins, chest = collection.roundChest(save, before, id, data, random); return { ...chest, booked: save.coins - had }; };
    assert.deepEqual([play(one, 3).gifts, play(two, 3).gifts], [[], []]);
    const open = play(three, 1);
    assert.deepEqual([open.state, open.gifts.map(({ kind }) => kind)], [{ stars: 7, got: 2, next: 9 }, ['coins', 'shards']]);
    assert.ok(open.booked === open.gifts[0].amount && open.booked > 0, 'booked');
    assert.deepEqual(play(three, 1).gifts, [], 'only once');
    assert.deepEqual(play(three, 3).gifts.map(({ kind }) => kind), ['shards']);
    assert.equal(growth.roundsDone(save, 'hawker'), 0);
    for (const n of [10, 25]) save.stars[`hawker-${n}`] = 1;
    assert.equal(growth.roundsDone(save, 'hawker'), 2);
  });
  test('chests: every part of the table can be given, is booked, and building materials go where they lack', () => {
    const random = seededRandom(8), kinds = new Set();
    for (const stageId of data.STAGE_ORDER) for (const slot of growth.chestSlots(data, stageId)) {
      const save = saves.defaultSave(), before = {}, had = structuredClone(save);
      for (const level of slot.levels) save.stars[level.id] = 3;
      const { gifts } = collection.roundChest(save, before, slot.levels[2].id, data, random);
      assert.equal(gifts.length, 3, `${stageId} ${slot.at}`);
      for (const gift of gifts) {
        kinds.add(gift.kind);
        assert.ok(gift.kind !== 'card', 'no ingredient cards');
        if (gift.kind === 'staff') assert.ok(save.staff.list.some(({ grade, face }) => grade === gift.grade && face === gift.face));
        if (gift.kind === 'ticket') assert.ok(save.delivery.tickets > had.delivery.tickets);
        if (gift.kind === 'gems') assert.ok(save.gems > had.gems);
        if (gift.kind === 'stock') assert.ok(save.stock[gift.id] >= gift.count);
      }
    }
    assert.deepEqual([...kinds].sort(), ['coins', 'gems', 'pieces', 'shards', 'staff', 'stock', 'ticket']);
  });


  test('a level is called by its venue and its own number', () => {
    assert.equal(growth.levelNumber(data, 'hawker', 0), '1-1');
    assert.equal(growth.levelNumber(data, 'kopitiam', 2), '2-3');
    assert.equal(growth.levelNumber(data, 'restaurant', 29), '4-30');
  });

  test('next level: the one after in the order of play, across stages; none after the last', () => {
    const ids = allLevels().map(({ level }) => level.id);
    ids.forEach((id, i) => assert.equal(saves.nextLevelId(id, data), ids[i + 1] ?? null));
    assert.equal(saves.nextLevelId('nowhere-1', data), null);

    const cafe = { ...stage, levels: ['cafe-1', 'cafe-2'].map((id) => testLevel({ id })) };
    const world = { ...data, STAGES: { cafe, hawker: stage }, STAGE_ORDER: ['hawker', 'not-built', 'cafe'] };
    const last = stage.levels[stage.levels.length - 1].id;
    assert.deepEqual([last, 'cafe-1', 'cafe-2'].map((id) => saves.nextLevelId(id, world)), ['cafe-1', 'cafe-2', null]);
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

/* ------------------------------------------------- skills, bags and the rest */

const NO_PACKETS = { packet: null, tempers: {} };
const skillPack = (skills, more = {}) => ({ ...NO_PACKETS, skills, ...more });
const packetRules = (changes) => ({ ...powersOf.PACKET, firstSure: false, shardSkills: ['freeze'], cards: ['prawn'], ...changes });

function powerTests() {
  test('without powers a run is cooking only', () => {
    const run = start({ customers: 3 });
    assert.equal(run.state.skills, null);
    assert.deepEqual(run.sim.useSkill('freeze'), { ok: false, reason: 'unknown' });
    run.untilEvent('end');
    assert.equal(run.of('packet').length, 0);
    assert.ok(run.of('customerArrive').every((evt) => evt.customer.temper === null));
  });

  test('skill 冻结时间: patience, burning, arrivals and packets stand still, cooking goes on', () => {
    const run = start({ customers: 2, maxWaiting: 3, arrive: [3, 3] }, { powers: skillPack({ freeze: { uses: 1, value: 6 } }) });
    run.until(() => run.state.customers.some((c) => c?.state === 'waiting'));
    run.wait(1);
    const before = run.state.customers.find(Boolean).patience;
    assert.ok(run.sim.useSkill('freeze').ok);
    run.cook(CKT);
    run.wait(0.5);
    assert.equal(run.wok().doneT, 0, 'a finished dish does not get closer to burning');
    assert.equal(run.state.customers.find(Boolean).patience, before);
    run.until(() => run.of('skillEnd').length === 1);
    assert.equal(run.of('customerArrive').length, 1, 'nobody comes while time stands still');
    assert.deepEqual(run.sim.useSkill('freeze'), { ok: false, reason: 'none-left' });
    run.wait(1);
    assert.ok(run.state.customers.find(Boolean).patience < before);
    assert.ok(run.untilEvent('customerArrive', 2).at > 9.9, 'the next one comes later by the frozen seconds');
  });

  test('skill 猛火: what is done counts as just right while it runs, however long it has been on the fire; nothing cooks faster', () => {
    const late = (powers) => {
      const run = start({}, { powers });
      run.cook(CKT);
      const seconds = run.of('cookDone')[0].at - run.of('cookStart')[0].at;
      run.wait(data.STATIONS.wok.perfectWindow + 1);
      const before = run.state.slots[0].perfect;
      if (powers) { assert.ok(run.sim.useSkill('boost').ok); run.wait(DT); }
      return { seconds, before, perfect: run.state.slots[0].perfect };
    };
    const plain = late(null), hot = late(skillPack({ boost: { uses: 1, value: 30 } }));
    assert.deepEqual([plain.before, plain.perfect, hot.before, hot.perfect], [false, false, false, true]);
    near(hot.seconds, plain.seconds, EXACT);
  });

  test('skill 凉茶: patience back for everyone, refused when nobody needs it', () => {
    const run = start({ customers: 2, maxWaiting: 2, arrive: [1, 1] }, { powers: skillPack({ tea: { uses: 1, value: 0.4 } }) });
    assert.equal(run.sim.useSkill('tea').reason, 'not-needed');
    run.until(() => run.state.customers.every((c, i) => i > 1 || (c && c.patience < 0.5)));
    const before = run.state.customers.slice(0, 2).map((c) => c.patience);
    assert.ok(run.sim.useSkill('tea').ok);
    run.state.customers.slice(0, 2).forEach((c, i) => near(c.patience, before[i] + 0.4, EXACT));
    assert.equal(run.state.skills.uses.tea, 0);
  });

  test('skill 双倍红包: a dish served while it runs pays double', () => {
    const paid = (powers) => {
      const run = start({}, { powers });
      if (powers) run.sim.useSkill('double');
      return run.serveOne().amount;
    };
    near(paid(skillPack({ double: { uses: 1, value: 60 } })), 2 * paid(null), 0.11);
  });

  test('menus: two dishes in a level of the first venue, three in the second, four from the third on; every dish comes up in each round it is known in', () => {
    const { dishesAtOnce, roundEnds, roundStart } = balance;
    data.STAGE_ORDER.forEach((id, venue) => {
      const { levels, recipes } = data.STAGES[id];
      for (const level of levels) assert.ok(level.recipes.length <= dishesAtOnce(venue) && new Set(level.recipes).size === level.recipes.length, `${level.id}: ${level.recipes.length} dishes`);
      for (const round of roundEnds(id).keys()) for (const dish of round ? recipes : []) {
        const times = levels.slice(roundStart(id, round), roundEnds(id)[round]).filter((level) => level.recipes.includes(dish)).length;
        assert.ok(times >= 2, `${id}, round ${round + 1}: ${dish} comes up ${times} times`);
      }
    });
  });

  test('skill 帮手: works by himself on orders nobody has begun, one after the other, as many as his level says', () => {
    const { helper } = powersOf.SKILLS, passive = { wait: helper.passive.wait, every: helper.passive.every[0] };
    const kitchen = (value, more = {}) => start({ customers: 3, maxWaiting: 3, arrive: [1, 1], recipes: ['ckt', 'hokkien'], patience: 200, ...more }, { loadout: { slots: { wok: 2 } }, powers: skillPack({ helper: { uses: 1, value, passive } }) });
    const run = kitchen(2);
    assert.equal(run.state.skills.uses.helper, 2, 'the portions he does');
    assert.equal(run.sim.useSkill('helper').reason, 'by-itself');
    const { at: came } = run.untilEvent('customerArrive', 1);
    const { at: begun, slotId } = run.untilEvent('helped', 1);
    assert.ok(begun - came >= passive.wait - 0.05, 'the player has the first go');
    assert.equal(run.state.slots.find((slot) => slot.id === slotId).helped, true);
    const { at: fired } = run.untilEvent('cookStart', 1);
    const { at: done } = run.untilEvent('cookDone', 1);
    near(done - fired, data.RECIPES[run.state.slots.find((slot) => slot.id === slotId).dish.recipe].cook, 0.1, 'his portions cook like any other');
    const { at: second } = run.untilEvent('helped', 2);
    assert.ok(second - begun >= passive.every - 0.05, 'he takes a rest in between');
    run.wait(20);
    assert.equal(run.of('helped').length, 2, 'then he is done for this level');
    assert.equal(run.state.skills.uses.helper, 0);
  });

  test('skill 帮手: leaves alone what the player has begun', () => {
    const { helper } = powersOf.SKILLS, passive = { wait: helper.passive.wait, every: helper.passive.every[0] };
    const run = start({ customers: 1, maxWaiting: 1, arrive: [1, 1], recipes: ['ckt'], patience: 200 }, { loadout: { slots: { wok: 2 } }, powers: skillPack({ helper: { uses: 1, value: 3, passive } }) });
    run.untilEvent('customerArrive', 1);
    run.tap('prawn');
    run.wait(12);
    assert.equal(run.of('helped').length, 0);
  });

  test('Ah Boy: from 1-10 on he does two portions of every level of the first venue, before 帮手 does, and stays there as its first 帮厨', () => {
    const { MATE } = staffOf, save = saves.defaultSave(), mates = allLevels().filter(({ level }) => collection.levelPowers(save, level, data)?.mate).map(({ level }) => level.id);
    assert.deepEqual([mates.length, mates[0], mates.at(-1)], [31, MATE.from, 'hawker-40']);
    const { passive } = powersOf.SKILLS.helper, run = start({ customers: 4, maxWaiting: 3, arrive: [1, 1], recipes: ['ckt', 'hokkien'], patience: 300 }, { loadout: { slots: { wok: 3 } }, powers: { ...skillPack({ helper: { uses: 1, value: 1, passive } }), mate: { portions: 2, wait: MATE.wait, every: MATE.every } } });
    const { at: came } = run.untilEvent('customerArrive', 1), first = run.untilEvent('helped', 1), second = run.untilEvent('helped', 2);
    assert.ok(first.at - came >= MATE.wait - 0.05 && second.at - first.at >= MATE.every - 0.05);
    assert.equal(run.state.slots.find(({ id }) => id === second.slotId).helped, 'mate');
    assert.deepEqual([first.mate, second.mate, run.state.mate.left, run.state.skills.uses.helper], [true, true, 0, 1]);
    assert.equal(run.untilEvent('helped', 3).mate, false, 'then the skill');
    const { face, grade } = staffOf.welcome(save, 'hawker');
    assert.deepEqual([face, grade, staffOf.staffName({ face, grade })], [MATE.face, 1, '阿弟']);
  });

  test('阿嬷: a page from every big guest who ends a round, the first time only; with ten pages she comes, and only when taken along', () => {
    const { AMA, pagesOf, hasAma, amaIn, takeAma, leavesPage } = grandmaOf, save = saves.defaultSave(), ends = allLevels().map(({ level }) => level).filter((level) => level.boss?.big);
    assert.ok(ends.length >= AMA.pages, `${ends.length} pages in the game`);
    assert.equal(ends.filter((level) => leavesPage(save, level)).length, ends.length);
    allLevels().filter(({ level }) => level.boss && !level.boss.big).forEach(({ level }) => { save.kit.guests[level.id] = 90; });
    assert.equal(pagesOf(save, data), 0, 'the ones in the middle of a round have none');
    ends.slice(0, AMA.pages - 1).forEach((level) => { save.kit.guests[level.id] = 1; });
    assert.deepEqual([pagesOf(save, data), hasAma(save, data), takeAma(save, data, true).ok, leavesPage(save, ends[0])], [AMA.pages - 1, false, false, false]);
    save.kit.guests[ends[AMA.pages - 1].id] = 50;
    const later = ends[0], powers = () => collection.levelPowers(save, later, data)?.ama ?? null;
    assert.deepEqual([hasAma(save, data), powers()], [true, null], 'she stays at home until she is asked');
    assert.equal(takeAma(save, data, true).ok, true);
    assert.deepEqual(powers(), { earn: AMA.earn });
    assert.deepEqual(collection.levelPowers(save, data.STAGES.hawker.levels[0], data).ama, { earn: AMA.earn }, 'in the first levels as well');
    assert.equal(amaIn(save, { ...later, like: later.id }, data), false, 'not in the food court');
  });

  test('阿嬷 at the stove: every order of the ingredients makes the dish, nothing else goes in, and it brings in a fifth less', () => {
    const orders = (ids) => (ids.length < 2 ? [ids] : ids.flatMap((id, i) => orders([...ids.slice(0, i), ...ids.slice(i + 1)]).map((rest) => [id, ...rest])));
    const paid = (powers, ids) => {
      const run = start({ customers: 1, recipes: ['ckt'] }, { powers });
      run.untilEvent('customerArrive', 1);
      ids.forEach((id) => { const res = run.sim.tapIngredient(id); assert.ok(res.ok, `${ids.join(' ')}: ${id} ${res.reason ?? ''}`); });
      run.wait(2);
      const [slot] = run.state.slots;
      assert.equal(slot.match?.recipe, 'ckt', ids.join(' '));
      return run;
    };
    const steps = data.RECIPES.ckt.steps, along = { ...skillPack({}), ama: { earn: 0.8 } }, all = orders(steps);
    all.slice(0, 120).forEach((ids) => paid(along, ids));
    assert.equal(start({ customers: 1, recipes: ['ckt'] }).sim.tapIngredient(steps.at(-1)).ok, false, 'without her the order counts');
    const income = (powers) => { const run = start({ customers: 1, recipes: ['ckt'] }, { powers }); return run.serveOne().amount; }, plain = income(skillPack({})), less = income(along);
    assert.ok(Math.abs(less - plain * 0.8) < 0.11, `${less} of ${plain}`);
  });

  test('阿嬷: every level of the game can be cooked with her, in any order', () => {
    for (const { level, stage } of allLevels()) {
      const sim = createSim({ level, stage, data, loadout: baseLoadout(), seed: 5, powers: { ...skillPack({}), ama: { earn: 0.8 } } });
      for (let i = 0; i < 4000 && sim.state.phase !== 'ended' && sim.state.served < 6; i++) {
        if (i % 4 === 0) {
          const hint = sim.hint();
          if (hint?.kind === 'ingredient') {
            // the furthest ingredient of the dish first, not the next one
            const order = sim.state.customers.flatMap((c) => (c && c.state !== 'leaving' ? c.items.filter((item) => !item.served) : [])), slot = sim.state.slots.find((s) => s.state === 'building' && !s.dish);
            const wish = order.map((item) => [...data.RECIPES[item.recipe].steps].reverse()).flat().find((id) => slot?.next.includes(id));
            if (!(wish && sim.tapIngredient(wish).ok)) assert.ok(sim.tapIngredient(hint.id).ok, `${level.id}: ${hint.id}`);
          } else if (hint?.kind === 'slot') sim.tapSlot(hint.id); else if (hint?.kind === 'hold') sim.tapHold(hint.id);
        }
        sim.update(0.05);
      }
      assert.ok(sim.state.served >= Math.min(6, level.customers) || sim.state.phase === 'ended', `${level.id}: ${sim.state.served} served`);
    }
  });

  test('temper 赶时间: waits shorter and tips three times when served in time', () => {
    const { rush } = powersOf.TEMPERS;
    const served = (tempers, later) => {
      const run = start({ types: ['rider'], patience: 60 }, { powers: skillPack({}, { tempers }) });
      run.until(() => run.state.customers.some((c) => c?.state === 'waiting' && c.patience <= later));
      const { tip } = run.serveOne();
      return { tip, share: tip / run.of('itemServed')[0].patience || 0, run };
    };
    assert.equal(served({ rush }, 1).run.of('customerArrive')[0].customer.temper, 'rush');
    const gentle = { rush: { ...rush, patienceMul: 1 } };      // the same wait, so that only the tips differ
    near(served(gentle, 1).tip, 3 * served({}, 1).tip, 0.16);
    near(served(gentle, 0.35).tip, served({}, 0.35).tip, 0.06, 'a tip after a long wait');
    const wait = (tempers) => { const r = start({ types: ['rider'] }, { powers: skillPack({}, { tempers }) }); return r.untilEvent('customerLost').at; };
    near((wait({ rush }) - 1.8) / (wait({}) - 1.8), rush.patienceMul, 0.01);
  });

  test('tempers: every customer has one of their own, the riders are always in a hurry, and no two wait equally long', () => {
    const { TEMPERS, NERVE } = powersOf, level = (id) => allLevels().find((one) => one.level.id === id).level, save = saves.defaultSave();
    for (const [id, now] of [['hawker-5', []], ['hawker-30', []], ['daichow-30', []], ['restaurant-1', ['rush']], ['restaurant-30', ['rush']]]) assert.deepEqual(Object.keys(collection.levelPowers(save, level(id), data)?.tempers ?? {}), now, id);
    // what a quick plate is worth is told, and paid, from the level with the card on it
    assert.deepEqual(['restaurant-8', 'restaurant-9'].map((id) => collection.levelPowers(save, level(id), data).tempers.rush.quickTipMul), [undefined, 3]);
    const powers = skillPack({}, { nerve: NERVE, tempers: { rush: TEMPERS.rush, easy: TEMPERS.easy } }), waits = {}, all = [];
    for (let seed = 1; seed <= 60; seed++) {
      const run = start({ types: ['rider', 'uncle', 'student'], customers: 3, patience: 40 }, { powers, seed });
      run.untilEvent('end');
      for (const { at, uid } of run.of('customerLost')) {
        const came = run.of('customerArrive').find((evt) => evt.customer.uid === uid), { type, temper } = came.customer, seconds = at - came.at - 0.8;
        if (type === 'rider') assert.equal(temper, 'rush');
        (waits[temper] ??= []).push(seconds / data.CUSTOMER_TYPES[type].patience);
        all.push(Math.round(seconds * 100));
      }
    }
    const mean = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;
    near(mean(waits.rush), 40 * TEMPERS.rush.patienceMul, 1.5);
    near(mean(waits.easy), 40 * TEMPERS.easy.patienceMul, 2.5);
    near(mean(waits.null), 40, 1.5);
    assert.ok(new Set(all).size > all.length * 0.8, `${new Set(all).size} different waits among ${all.length}`);
  });

  test('temper 嘴刁: double tip for the right moment, none at all otherwise', () => {
    const { picky } = powersOf.TEMPERS;
    const first = (seed) => { const run = start({ types: ['tourist'] }, { powers: skillPack({}, { tempers: { picky } }), seed }); run.until(() => run.of('customerArrive').length); return run.of('customerArrive')[0].customer.temper; };
    const seed = Array.from({ length: 40 }, (_, i) => i + 1).find((n) => first(n) === 'picky');
    const tip = (tempers, lateBy) => start({ types: ['tourist'] }, { powers: skillPack({}, { tempers }), seed }).serveOne({ lateBy }).tip;
    near(tip({ picky }, 0), 2 * tip({}, 0), 0.11);
    assert.equal(tip({ picky }, 3), 0);
    assert.ok(tip({}, 3) > 0);
  });

  test('packets: at the latest every 4th good serve, never more than the limit, gone after a while, kept at closing time', () => {
    const rules = packetRules({ chance: 0, perfectBonus: 0, every: 4, perLevel: 2, seconds: 3 });
    const run = start({ customers: 16, arrive: [2, 2], patience: 90 }, { powers: skillPack({ freeze: { uses: 1, value: 6 } }, { packet: rules }) });
    for (let i = 0; i < 16; i++) run.serveOne();
    assert.equal(run.of('packet').length, 2);
    const paidAt = run.of('customerPaid').map((evt) => evt.uid);
    assert.deepEqual(run.of('packet').map((evt) => paidAt.indexOf(evt.uid)), [3, 7]);
    near(run.of('packetGone')[0].at - run.of('packet')[0].at, 3, 2 * DT);
    const last = start({ customers: 1 }, { powers: skillPack({}, { packet: packetRules({ firstSure: true, inside: { use: 0, shards: 0, card: 0, money: 1 } }) }) });
    const { amount } = last.serveOne();
    last.untilEvent('end');
    const [taken] = last.of('packetTaken');
    assert.equal(taken.gift.kind, 'money');
    near(last.state.money, amount + taken.gift.amount, 0.11);
  });

  test('packets: 双倍 doubles the money that is taken while it runs', () => {
    const run = start({ customers: 2, patience: 90 }, { powers: skillPack({ double: { uses: 1, value: 30 } }, { packet: packetRules({ firstSure: true, inside: { use: 0, shards: 0, card: 0, money: 1 } }) }) });
    const { uid } = run.serveOne();
    const before = run.state.money, inside = run.state.packets[0].gift.amount;
    assert.ok(run.sim.useSkill('double').ok);
    assert.ok(run.sim.tapPacket(uid).ok);
    near(run.state.money - before, 2 * inside, 0.01);
  });

  test('closing by hand ends the level once and keeps what was earned', () => {
    const run = start({ customers: 5, patience: 90 }, { powers: skillPack({ freeze: { uses: 1, value: 6 } }) });
    run.serveOne();
    const { money } = run.state;
    run.sim.close();
    run.sim.close();
    run.tick();
    assert.equal(run.of('end').length, 1);
    near(run.of('end')[0].result.money, money, 0.01);
  });

  test('packets: a tap takes it once; a use inside goes to the skill', () => {
    const run = start({ customers: 2 }, { powers: skillPack({ freeze: { uses: 1, value: 6 } }, { packet: packetRules({ firstSure: true, inside: { use: 1, shards: 0, card: 0, money: 0 } }) }) });
    const { uid } = run.serveOne();
    assert.ok(run.sim.tapPacket(uid).ok);
    assert.equal(run.sim.tapPacket(uid).reason, 'gone');
    assert.equal(run.state.skills.uses.freeze, 2);
  });

  test('greeting: once per customer, patience back, only where it is allowed', () => {
    const run = start({ patience: 20 }, { powers: skillPack({}, { greet: 0.15 }) });
    assert.equal(run.sim.greet(0).reason, 'nobody');
    run.until(() => run.state.customers[0]?.patience < 0.6);
    const before = run.state.customers[0].patience;
    assert.ok(run.sim.greet(0).ok);
    near(run.state.customers[0].patience, before + 0.15, EXACT);
    assert.equal(run.sim.greet(0).reason, 'greeted');
    const plain = start();
    plain.until(() => plain.state.customers[0]?.state === 'waiting');
    assert.equal(plain.sim.greet(0).reason, 'nobody');
  });

  test('regulars: the favourite dish, 老样子 kept from the hints, a big packet when remembered, none when asked', () => {
    const person = (secret) => ({ id: 'fook', type: 'uncle', seed: 1, hearts: 2, secret, recipe: 'hokkien' });
    const world = (secret) => ({ powers: skillPack({}, { greet: 0.15, regulars: { perLevel: 1, tellAt: 0.45, packetTimes: 2, people: [person(secret)] }, packet: packetRules({ chance: 0, perfectBonus: 0, every: 99, inside: { use: 0, shards: 0, card: 0, money: 1 } }) }) });
    const level = { customers: 3, recipes: ['ckt', 'hokkien'], arrive: [40, 40], patience: 90 };
    const meet = (secret) => {
      const run = start(level, world(secret));
      run.serveOne(); run.serveOne();
      run.until(() => run.state.customers.some((c) => c?.regular && c.state === 'waiting'));
      return run;
    };
    const known = meet(true);
    assert.equal(known.state.customers.find(Boolean).items[0].key, 'hokkien');
    assert.equal(known.sim.hint(), null, 'the game does not give it away');
    known.cook(HOKKIEN);
    known.slot();
    const [served] = known.of('regularServed');
    assert.deepEqual([served.id, served.remembered], ['fook', true]);
    assert.equal(known.of('packet').length, 1);
    known.sim.tapPacket(served.uid);
    known.tick();
    near(known.of('packetTaken')[0].gift.amount, 2 * Math.round(known.of('customerPaid')[2].amount / 1.25 * powersOf.PACKET.billShare), 3);
    const asked = meet(true);
    assert.ok(asked.sim.greet(asked.state.customers.findIndex(Boolean)).ok);
    asked.serveOne();
    assert.equal(asked.of('regularServed')[0].remembered, false);
    assert.equal(asked.of('packet').length, 0);
    const slow = meet(true);
    slow.untilEvent('revealed');
    assert.ok(slow.state.customers.find(Boolean).patience < 0.45 && slow.sim.hint() !== null);
    assert.ok(meet(false).sim.hint() !== null, 'a regular who is still new says what he wants');
    const save = saves.defaultSave();
    for (let i = 0; i < powersOf.REGULARS.maxHearts; i++) assert.equal(collection.befriend(save, 'fook'), i + 1);
    assert.equal(collection.befriend(save, 'fook'), null);
    Object.values(powersOf.REGULARS.people).forEach(({ likes, type, name }) => {
      assert.ok(data.CUSTOMER_TYPES[type], name);
      data.STAGE_ORDER.forEach((id) => assert.ok(likes.some((dish) => data.STAGES[id].recipes.includes(dish)), `${name} eats something at ${id}`));
    });
  });

  test('lesson about skills: use the skill, then take the packet; it waits for the player', () => {
    const { from: id, script } = powersOf.LESSON;
    const { level } = allLevels().find((entry) => entry.level.id === id);
    assert.equal(level.tutorial, undefined, 'the level has no other lesson');
    // a player who is further on gets it later: the packet it points at is sure there as well
    const later = data.STAGES.daichow.levels[3];
    assert.equal(collection.levelPowers(saves.defaultSave(), later, data).packet.firstSure, false);
    assert.equal(collection.levelPowers(saves.defaultSave(), later, data, {}, { packetSure: true }).packet.firstSure, true);
    const sim = createSim({ level, stage, data, loadout: baseLoadout(), seed: 3, powers: collection.levelPowers(saves.defaultSave(), level, data) });
    const tutorial = createTutorial(script, sim);
    const frames = (n) => { for (let i = 0; i < n; i++) { tutorial.update(DT); sim.update(DT); for (const evt of sim.drainEvents()) tutorial.onEvent(evt); } };
    while (!tutorial.current) frames(1);
    assert.equal(tutorial.current.id, 'freeze');
    assert.ok(!tutorial.allows({ kind: 'ingredient', id: 'prawn' }) && tutorial.allows({ kind: 'skill', id: 'freeze' }));
    assert.ok(sim.useSkill('freeze').ok);
    frames(1);
    assert.equal(tutorial.current, null);
    for (let i = 0; !tutorial.current && i < 20000; i++) { const hint = sim.hint(); if (hint) act(sim, hint); frames(1); }
    assert.equal(tutorial.current.id, 'packet');
    frames(Math.round(20 / DT));
    assert.equal(sim.state.packets.length > 0, true, 'it does not run away during the lesson');
    assert.ok(tutorial.allows({ kind: 'packet', id: 0 }));
    assert.ok(sim.tapPacket(sim.state.packets[0].uid).ok);
    frames(1);
    assert.ok(tutorial.done);
  });

  test('pacing: the first four levels are untouched, never two new things in one level, a quiet level in between', () => {
    const ids = allLevels().map(({ level }) => level.id);
    const firsts = ids.map((id) => Object.keys(collection.newIn(id)).length);
    ids.slice(0, 4).forEach((id) => assert.equal(collection.levelPowers(saves.defaultSave(), data.STAGES.hawker.levels.find((l) => l.id === id), data), null, id));
    assert.ok(firsts.every((n) => n <= 1), firsts.join());
    // 合成 is nothing to learn while cooking: it may follow another one
    const inPlay = ids.map((id) => Object.keys(collection.newIn(id)).filter((what) => what !== 'craft').length);
    inPlay.forEach((n, i) => assert.ok(!n || !inPlay[i + 1], `${ids[i]} and the level after it both bring something`));
    data.STAGE_ORDER.slice(1).forEach((id) => data.STAGES[id].levels.slice(0, 2).forEach((level) => assert.deepEqual(collection.newIn(level.id), {}, `${level.id}: a new venue is enough`)));
    const starts = [...Object.values(powersOf.SKILLS), powersOf.PACKET, powersOf.BAG, powersOf.GREET, powersOf.REGULARS, { from: powersOf.CRAFT_FROM }];
    starts.forEach(({ from }) => assert.ok(ids.includes(from), from));
    // tempers: not in the first three venues, then one or two in each, and whoever has them does come
    const road = [...data.STAGE_ORDER, ...comingOf.COMING.map(({ id }) => id)], { TEMPERS, TEMPERS_AT } = powersOf;
    assert.deepEqual(Object.keys(TEMPERS_AT), road.slice(3));
    assert.deepEqual([...new Set(Object.values(TEMPERS_AT).flat())].sort(), Object.keys(TEMPERS).sort());
    road.slice(3).forEach((id, i) => assert.ok(TEMPERS_AT[id].length === 1 || (i > 0 && TEMPERS_AT[id].length === 2), id));
    allLevels().forEach(({ level }) => collection.levelTempers(level.id).filter(({ news }) => news)
      .forEach(({ id }) => assert.ok(level.types.some((type) => data.CUSTOMER_TYPES[type].tempers[id]), `${level.id} has customers with the new temper`)));
  });

  test('collection: shards raise a skill, and a dish of a higher level is dearer', () => {
    const save = saves.defaultSave();
    collection.keepGift(save, { kind: 'shards', skill: 'freeze', count: powersOf.SHARDS_FOR_LEVEL[0] + 1 });
    assert.deepEqual(collection.upgradeSkill(save, 'freeze'), { ok: true, level: 2, price: 0 });
    assert.equal(save.kit.shards.freeze, 1);
    assert.equal(collection.skillInfo(save, 'freeze').value, powersOf.SKILLS.freeze.values[1]);
    assert.equal(collection.upgradeSkill(save, 'freeze').reason, 'shards');
    // a dish of level 11 sells for six percent more
    save.kit.dishes = { ckt: 11 };
    const plain = saves.computeLoadout(save, 'hawker', data), better = collection.addKit(saves.computeLoadout(save, 'hawker', data), save, 'hawker', data);
    near(better.priceAdd.ckt - (plain.priceAdd.ckt ?? 0), Math.round(data.RECIPES.ckt.price * 10 * dishOf.PRICE_STEP * 10) / 10, EXACT);
    // from level 20 on it asks for coins besides, more every time
    const from = balance.PRICES.skillFrom, price = balance.skillCoins(from);
    assert.ok(balance.skillCoins(from - 1) === 0 && price > 0 && Array.from({ length: 59 }, (_, i) => from + i).every((level) => balance.skillCoins(level + 1) >= balance.skillCoins(level)));
    save.kit.skillLv.freeze = from - 1; save.kit.shards.freeze = 1e6; save.stock.scroll = 0;
    // the step to 20, 40, 60 and 80 asks for 技能卷轴 besides
    assert.deepEqual([powersOf.SCROLLS, collection.skillInfo(save, 'freeze').scrolls, collection.upgradeSkill(save, 'freeze').reason], [{ 20: 1, 40: 3, 60: 8, 80: 16 }, { need: 1, have: 0 }, 'scrolls']);
    save.stock.scroll = 2;
    assert.deepEqual([collection.upgradeSkill(save, 'freeze').level, save.stock.scroll, collection.skillInfo(save, 'freeze').scrolls], [from, 1, null]);
    save.coins = price - 1;
    assert.deepEqual(collection.upgradeSkill(save, 'freeze'), { ok: false, reason: 'coins', missing: 1 });
    save.coins = price;
    assert.deepEqual([collection.upgradeSkill(save, 'freeze'), save.coins], [{ ok: true, level: from + 1, price }, 0]);
    save.kit.skillLv.freeze = powersOf.SKILL_TOP;
    assert.equal(collection.upgradeSkill(save, 'freeze').reason, 'max');
  });

  test('collection: all at once is the same as one by one, and takes only what is ready', () => {
    const save = saves.defaultSave(), early = saves.defaultSave(), first = powersOf.GRADES[1].need, all = first + powersOf.GRADES[2].need;
    for (const one of [save, early]) for (const id of ['prawn', 'egg', 'chive']) collection.keepGift(one, { kind: 'card', ingredient: id, count: { prawn: all + 1, egg: first + 1, chive: 2 }[id] });
    assert.deepEqual(collection.craftAll(early, data), [], 'not before it is open');
    assert.equal(early.kit.cards.prawn, all + 1);
    for (const id of data.STAGES.hawker.levels.map((level) => level.id)) save.stars[id] = 1;
    const done = Object.fromEntries(collection.craftAll(save, data).map((one) => [one.id, one]));
    assert.deepEqual(done, { prawn: { id: 'prawn', from: 0, to: 2 }, egg: { id: 'egg', from: 0, to: 1 } });
    assert.deepEqual([save.kit.cards.prawn, save.kit.cards.egg, save.kit.cards.chive], [1, 1, 2]);
    assert.deepEqual(collection.craftAll(save, data), []);
    const steps = powersOf.SHARDS_FOR_LEVEL;
    collection.keepGift(save, { kind: 'shards', skill: 'freeze', count: steps[0] + steps[1] + 1 });
    assert.deepEqual(collection.upgradeAll(save, data), [{ id: 'freeze', from: 1, to: 3 }]);
    assert.equal(save.kit.shards.freeze, 1);
  });

  test('skill levels: eighty for each, every one better than the one before and never cheaper; at 20, 40, 60 and 80 something more', () => {
    const { SKILLS, SHARDS_FOR_LEVEL, SKILL_ORDER, MAX_EXTRA_USES, SKILL_TOP, SKILL_WAS, skillGrade } = powersOf, all = SHARDS_FOR_LEVEL.reduce((sum, n) => sum + n, 0);
    assert.deepEqual([SKILL_TOP, SHARDS_FOR_LEVEL.length], [80, 79]);
    assert.ok(all > 23400 && all < 23900, `${all} shards`);
    SHARDS_FOR_LEVEL.forEach((need, i) => assert.ok(i === 0 || need >= SHARDS_FOR_LEVEL[i - 1], `level ${i + 2}`));
    const save = saves.defaultSave(), at = (id, lv) => { save.kit.skillLv[id] = lv; return collection.skillInfo(save, id); };
    for (const id of SKILL_ORDER) {
      const { values, gain, line } = SKILLS[id];
      assert.equal(values.length, 80, id);
      for (let lv = 1; lv <= 80; lv++) {
        const { value, next, nextTurn } = at(id, lv);
        if (lv < 80) { assert.ok(next >= value, `${id} level ${lv}`); assert.notEqual(gain(next, lv + 1), gain(value, lv), `${id} level ${lv}`); assert.equal(at(id, lv + 1).value, next); }
        assert.equal(nextTurn?.at ?? null, lv < 20 ? 20 : lv < 40 ? 40 : lv < 60 ? 60 : lv < 80 ? 80 : null);
        assert.ok(!/undefined|NaN|object/.test(line(value) + gain(value, lv) + (nextTurn?.say ?? '')), id);
      }
    }
    assert.deepEqual([1, 19, 20, 40, 60, 79, 80].map(skillGrade), [0, 0, 1, 2, 3, 3, 4]);
    assert.deepEqual([at('freeze', 39).turns, at('freeze', 40).turns, at('tea', 80).turns, at('helper', 80).turns], [{}, { calm: 0.01 }, { hold: 8 }, { wait: 1.5, safe: true }]);
    assert.deepEqual([at('freeze', 79).value, at('freeze', 80).value, at('helper', 19).value, at('helper', 20).value], [13.9, 17, 6, 8]);
    const { level } = allLevels().find((entry) => entry.level.id === 'hawker-10');
    const usesAt = (lv, bought) => { save.kit.skillLv.freeze = lv; return collection.levelPowers(save, level, data, bought).skills.freeze.uses; };
    assert.deepEqual([1, 19, 20, 59, 60].map((lv) => usesAt(lv)), [1, 1, 2, 2, 3]);
    assert.equal(usesAt(80, { freeze: 9 }), 3 + MAX_EXTRA_USES);
    // a save from when 15 was the top: what a skill does stays about what it was
    const old = saves.defaultSave(); old.pace = 1; old.kit.skillLv = { freeze: 8, boost: 15, tea: 1 };
    assert.ok(saves.keepPace(old, data));
    assert.deepEqual([old.kit.skillLv, saves.keepPace(old, data), SKILL_WAS.length], [{ freeze: 41, boost: 80, tea: 1 }, false, 15]);
    near(SKILLS.freeze.values[40], 10, 0.11);
  });

  test('skills at 40 and 80: 冻结 brings patience back, 猛火 fills the 镬气 faster, 凉茶 holds it, 双倍 pays the tip three times', () => {
    const run = (id, turns, extra = {}) => start({ customers: 2, patience: 60 }, { powers: skillPack({ [id]: { uses: 1, value: id === 'tea' ? 0.1 : 5, turns, ...extra } }) });
    const waits = (game) => game.state.customers.filter((c) => c?.state === 'waiting');
    const calmed = (id, turns) => { const game = run(id, turns); game.wait(12); const before = waits(game)[0].patience; assert.ok(game.sim.useSkill(id).ok); game.wait(3); return waits(game)[0].patience - before; };
    assert.ok(calmed('freeze', { calm: 0.01 }) > calmed('freeze', {}) + 0.02);
    assert.ok(calmed('tea', { hold: 4 }) > calmed('tea', {}) + 0.02);
  });

  test('drops: about one to three red packets in a level, a free skill use only now and then', () => {
    const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
    for (const id of ['hawker-9', 'kopitiam-8', 'daichow-7', 'restaurant-9']) {
      const { level, stage: levelStage, stageId } = allLevels().find((entry) => entry.level.id === id);
      const save = saves.defaultSave(), powers = collection.levelPowers(save, level, data), loadout = saves.computeLoadout(save, stageId, data);
      const gifts = seeds.map((seed) => playLevel({ level, stage: levelStage, loadout, seed, delay: 0.7, mistakes: 0.05, powers, skillSense: 0.25 }).gifts);
      const each = mean(gifts.map((list) => list.length)), uses = mean(gifts.map((list) => list.filter((gift) => gift.kind === 'use').length));
      const most = powersOf.PACKET.perLevel + powersOf.REGULARS.perLevel;
      assert.ok(gifts.every((list) => list.length <= most) && each >= 0.8 && each <= 4.5, `${id}: ${each} packets`);
      assert.ok(uses <= 0.8, `${id}: ${uses} free uses`);
    }
  });

  test('lucky bags: opened for 福袋券 only, follow the odds; a whole look is always 普通 and rare, whoever has it gets pieces', () => {
    const save = saves.defaultSave();
    save.settings.unlockAll = true;
    const random = seededRandom(99);
    save.coins = 50000; save.gems = 500;
    assert.deepEqual(collection.openBags(save, 1, data, random), { ok: false, reason: 'ticket', missing: 1 });
    staffOf.addStock(save, powersOf.BAG.ticket, 9);
    assert.deepEqual([collection.openBags(save, 10, data, random), save.coins, save.gems], [{ ok: false, reason: 'ticket', missing: 1 }, 50000, 500]);
    const { gifts } = collection.openBags(save, 5, data, random);
    assert.deepEqual([gifts.length, staffOf.stockOf(save, 'bagTicket'), save.coins, save.gems], [5, 4, 50000 + gifts.reduce((sum, gift) => sum + (gift.kind === 'coins' ? gift.amount : 0), 0), 500]);
    const counts = { coins: 0, pieces: 0, look: 0 };      // neither staff nor building materials nor shards: they have draws of their own
    save.kit.gear = {}; save.kit.pieces = {}; save.shops.hawker = { lv: 1, at: NOON };
    let whole = 0;
    for (let i = 0; i < 4000; i++) {
      if (i % 200 === 0) save.kit.pieces = {};      // so that there is always room for more
      const [gift] = collection.openBags(save, 1, data, random, { free: true }).gifts;
      if (gift.kind === 'look') { whole++; assert.equal(powersOf.LOOKS[gift.look].rarity, 1); }
      if (gift.whole) assert.equal(gift.count, powersOf.WHOLE_PIECES);
      counts[gift.whole ? 'look' : gift.kind]++;
    }
    assert.equal(whole, 2, 'one for each slot');
    for (const [kind, share] of Object.entries(powersOf.BAG.odds)) near(counts[kind] / 40, share, 2.5, `share of ${kind}`);
    assert.equal(Object.values(powersOf.BAG.odds).reduce((sum, share) => sum + share, 0), 100);
    assert.ok(powersOf.BAG.odds.look <= 2 && powersOf.BAG.odds.pieces >= 5 * powersOf.BAG.odds.look);
    // all the way up: pieces still come and wait for the next gear, whole looks do not; ten never hold more than so many coins
    save.kit.gear = { wok: powersOf.GEAR_MAX_LEVEL, outfit: powersOf.GEAR_MAX_LEVEL };
    for (const one of [save, saves.defaultSave()]) for (let i = 0; i < 200; i++) {
      const { gifts: ten } = collection.openBags(one, 10, data, random, { free: true });
      assert.ok(ten.filter(({ kind }) => kind === 'coins').length <= powersOf.BAG.mostCoins && ten.every(({ kind }) => kind in counts) && (one !== save || !ten.some(({ kind, whole: there }) => kind === 'look' || there)));
    }
  });

  test('技能碎片: a draw of their own, for tickets or 钻石, for skills that can still grow; whole cards, white and green, turn into shards; coins when none can', () => {
    const { SHARD_DRAW, SHARDS_FOR_LEVEL, SKILL_TOP } = powersOf, save = saves.defaultSave(), random = seededRandom(7), open = () => collection.openSkills(save, data);
    save.settings.unlockAll = true; save.coins = 1e6;
    assert.deepEqual([collection.drawShards(save, 1, data, random), SHARD_DRAW.sizes.reduce((sum, { weight }) => sum + weight, 0)], [{ ok: false, reason: 'gems', missing: 60 }, 100]);
    save.gems = 540;
    const { gifts } = collection.drawShards(save, 10, data, random);
    assert.ok(save.gems === 0 && save.coins === 1e6 && gifts.length === 10 && gifts.every(({ kind, skill, count, grade }) => kind === 'shards' && open().includes(skill) && count === { undefined: 5, 0: 10, 1: 30 }[grade]));
    assert.equal(Object.values(save.kit.shards).reduce((sum, n) => sum + n, 0), gifts.reduce((sum, { count }) => sum + count, 0));
    // tickets pay when there are enough for all of the draws
    staffOf.addStock(save, SHARD_DRAW.ticket, 11);
    assert.ok(collection.drawShards(save, 10, data, random).ok && collection.drawShards(save, 1, data, random).ok);
    assert.deepEqual([staffOf.stockOf(save, SHARD_DRAW.ticket), save.gems, collection.drawShards(save, 1, data, random).reason], [0, 0, 'gems']);
    // only one is not at the top: everything goes there; what is missing is what the page says
    save.kit.skillLv = Object.fromEntries(open().map((id) => [id, SKILL_TOP])); save.kit.skillLv.tea = 1; save.kit.shards = { tea: 1 }; save.gems = 1e6;
    assert.deepEqual(collection.skillsGrowing(save, data).map(({ id, missing }) => [id, missing]), [['tea', SHARDS_FOR_LEVEL[0] - 1]]);
    assert.ok(collection.drawShards(save, 10, data, random).gifts.every(({ skill }) => skill === 'tea'));
    save.kit.skillLv.tea = SKILL_TOP;
    const had = save.gems, rich = save.coins, last = collection.drawShards(save, 1, data, random);
    assert.ok(last.ok && save.gems === had - 60 && last.gifts[0].kind === 'coins' && save.coins === rich + last.gifts[0].amount && last.gifts[0].amount >= collection.drawPrice(save, data));
    let sum = 0;
    save.kit.skillLv = {}; save.gems = 1e9;
    for (let i = 0; i < 400; i++) for (const { count } of collection.drawShards(save, 10, data, random).gifts) sum += count;
    assert.ok(sum / 4000 > 6.6 && sum / 4000 < 7.9, `${sum / 4000} shards a draw`);
  });

  test('the price of a draw for coins grows with every round, and what a lucky bag holds with it', () => {
    const { BAG } = powersOf, save = grownUp(), middle = ([lo, hi]) => (lo + hi) / 2, seen = [];
    let before = null;
    for (const stageId of data.STAGE_ORDER) for (const [i, level] of data.STAGES[stageId].levels.entries()) {
      if (balance.roundEnds(stageId).some((_, round) => balance.roundStart(stageId, round) === i)) {
        const size = collection.bagSize(save, data), at = `${stageId} ${i + 1}`;
        seen.push(size.price);
        assert.equal(size.price, collection.drawPrice(save, data));
        assert.deepEqual([1, 5, 10].map((count) => collection.bagCost(save, count, data)), [1, 4.5, 9].map((n) => n * size.price), at);
        const back = BAG.odds.coins / 100 * size.coins.reduce((sum, range, n) => sum + BAG.coinSizes[n].weight / 100 * middle(range), 0);
        assert.ok(back > 0.25 * size.price && back < 0.45 * size.price, `${at}: ${back} of ${size.price} coins come back`);
        if (before) assert.ok(size.price > before.price, at);
        before = size;
      }
      save.stars[level.id] = 1;
    }
    assert.deepEqual(seen, BAG.prices, 'one price for each round');
  });

  test('looks: only a kind the gear has reached can be put on, and what the gear gives does not depend on it', () => {
    const save = saves.defaultSave();
    assert.equal(collection.wear(save, 'gold').reason, 'not-owned');
    assert.deepEqual([collection.worn(save, 'wok'), collection.worn(save, 'outfit')], ['iron', 'singlet']);
    collection.keepGift(save, { kind: 'look', look: 'enamel' });
    assert.deepEqual([collection.worn(save, 'wok'), save.kit.gear.wok], ['enamel', 1]);
    save.kit.gear.wok = 20;
    assert.ok(collection.wear(save, 'gold').ok && collection.wear(save, 'porcelain').ok);
    assert.equal(collection.worn(save, 'wok'), 'porcelain');
    assert.equal(heroOf.gear(save, data)[0].level, 20);
    save.kit.wear.wok = 'batik';
    assert.equal(collection.worn(save, 'wok'), 'gold', 'a value that makes no sense falls back to the best look');
    // 财神装 is kept back: the clothes still grow to 传说, in the best look there is, and a save that wore it wears that
    save.kit.gear.outfit = 19; save.kit.pieces.outfit = 9999; save.hero = { who: 'chen', xp: xpFor(100), spent: { charm: 90 } }; save.kit.wear.outfit = 'fortune';
    assert.ok(!powersOf.LOOKS.fortune && collection.worn(save, 'outfit') === 'batik');
    const { ok, level, look, newLook } = heroOf.raiseGear(save, 'outfit');
    assert.deepEqual([ok, level, look, newLook, heroOf.gearState(save, 'outfit').rarity], [true, 20, 'batik', true, 3]);
  });
}

/* ------------------------------------------ the 头家, the day, the shops */

const HOUR = 3600000, DAY = 24 * HOUR, NOON = new Date(2026, 0, 5, 12).getTime();
const xpFor = (level) => heroOf.XP_NEXT.slice(1, level).reduce((sum, xp) => sum + xp, 0);
const saveAt = (level, spent = {}) => { const save = saves.defaultSave(); save.hero = { who: null, xp: xpFor(level), spent }; return save; };
/** Somebody whose level opens every level there is (balance.js levelsOpen). */
const grownUp = (save = saves.defaultSave()) => { save.ahead = 1000; return save; };
const finish = (save, stageId, stars = 3) => { for (const level of data.STAGES[stageId].levels) save.stars[level.id] = stars; return save; };

function heroTests() {
  test('level: every one dearer than the one before up to 100 and from there on; two points each; past 100 only with ten venues finished', () => {
    const { XP_NEXT, MAX_LEVEL } = heroOf;
    for (let level = 2; level < 100; level++) assert.ok(XP_NEXT[level] >= XP_NEXT[level - 1] * 0.97, `level ${level}`);
    assert.ok(MAX_LEVEL === 150 && XP_NEXT.slice(100, MAX_LEVEL).every((xp, i) => xp >= XP_NEXT[99 + i] * 0.97 && xp < 2 * XP_NEXT[100]));
    const save = saves.defaultSave();
    assert.deepEqual(heroOf.heroLevel(save), { level: 1, into: 0, need: XP_NEXT[1] });
    assert.deepEqual(heroOf.addXp(save, XP_NEXT[1] + XP_NEXT[2]), { xp: XP_NEXT[1] + XP_NEXT[2], from: 1, to: 3, points: 4 });
    assert.equal(heroOf.freePoints(save), 4);
    heroOf.addXp(save, 1e7);
    assert.deepEqual(heroOf.heroLevel(save), { level: 100, into: 0, need: null });
    assert.equal(heroOf.freePoints(save), 198);
    assert.deepEqual([9, 10, 11, 14, 15, 99].map(balance.levelCap), [100, 110, 120, 150, 150, 150]);
  });

  test('the four to choose from: 50 points each, each with another strong side, and nobody is better off', () => {
    const { CHARACTERS, CHARACTER_ORDER, ATTR_ORDER } = heroOf, best = new Set();
    assert.deepEqual(Object.keys(CHARACTERS), CHARACTER_ORDER);
    for (const id of CHARACTER_ORDER) {
      const { base } = CHARACTERS[id], points = ATTR_ORDER.map((attr) => base[attr]);
      assert.equal(points.reduce((sum, n) => sum + n, 0), 50, id);
      assert.equal(Math.max(...points), 16, id);
      best.add(ATTR_ORDER[points.indexOf(16)]);
      const save = saveAt(1);
      assert.ok(!heroOf.chosen(save) && heroOf.choose(save, id).ok && heroOf.chosen(save));
      assert.deepEqual(ATTR_ORDER.map((attr) => heroOf.ownPoints(save, attr)), points);
      assert.equal(heroOf.choose(save, 'chen').reason, 'chosen', 'once and for all');
    }
    assert.equal(best.size, 4);
    // the same level, the same hands: what the four take lies within a few percent
    const { level, stage: venue, stageId } = allLevels()[14], takings = CHARACTER_ORDER.map((who) => {
      const save = saveAt(1);
      heroOf.choose(save, who);
      const loadout = heroOf.addHero(saves.computeLoadout(save, stageId, data), save, data);
      return mean(SEEDS.map((seed) => playLevel({ level, stage: venue, loadout, seed, delay: 0.7, mistakes: 0.05, powers: collection.levelPowers(save, level, data), skillSense: 0.25 }).money));
    });
    assert.ok(Math.max(...takings) / Math.min(...takings) < 1.06, takings.map(Math.round).join(' '));
    // points given before there was a choice: what no longer fits under the top is free again
    const old = saveAt(100, { charm: 90, craft: 20 }), free = heroOf.freePoints(old);
    heroOf.choose(old, 'lin');
    assert.deepEqual([heroOf.ownPoints(old, 'charm'), heroOf.ownPoints(old, 'craft'), heroOf.freePoints(old)], [100, 28, free + 6]);
  });

  test('attributes: ten each to begin with, at most 100 together, given points come back for coins', () => {
    const save = saveAt(100);
    assert.deepEqual(heroOf.ATTR_ORDER.map((id) => heroOf.ownPoints(save, id)), [10, 10, 10, 10, 10]);
    assert.deepEqual(heroOf.train(save, data, 'agility', 500), { ok: true, given: 90 });
    assert.equal(heroOf.train(save, data, 'agility').reason, 'max');
    assert.deepEqual(heroOf.train(save, data, 'strength', 500), { ok: true, given: 90 });
    assert.deepEqual(heroOf.train(save, data, 'charm', 500), { ok: true, given: 18 }, 'enough for two full ones, no more');
    assert.equal(heroOf.train(save, data, 'charm').reason, 'points');
    assert.equal(heroOf.retrain(save).reason, 'coins');
    save.coins = heroOf.resetPrice(save);
    assert.ok(heroOf.retrain(save).ok);
    assert.deepEqual([save.coins, heroOf.freePoints(save)], [0, 198]);
  });

  test('attributes: nothing runs away. Everything a player can ever have, all at once', () => {
    const save = saveAt(100, { agility: 90, strength: 90 });
    for (const stageId of data.STAGE_ORDER) finish(save, stageId);
    save.kit.gear = { wok: 30, outfit: 30 };
    const all = heroOf.attributes(save, data);
    for (const [id, { own, gear, gearAll, total }] of Object.entries(all)) {
      assert.ok(gear <= heroOf.GEAR_MAX && gearAll <= heroOf.GEAR_MAX, `${id}: ${gearAll} from gear`);
      assert.ok(total === own + gear && total <= heroOf.ATTR_MAX, id);
    }
    assert.equal(all.agility.gear, 0, 'no gear makes the 头家 faster');
    const effects = heroOf.heroEffects(save, data);
    near(effects.quick, balance.CEILING.quick, EXACT);
    for (const key of ['twice', 'quick', 'price', 'wait', 'tip']) assert.ok(effects[key] <= balance.CEILING[key] + EXACT, `${key}: ${effects[key]}`);
    assert.ok(effects.rest <= 0.15 + EXACT && effects.stamina <= 38, `${effects.rest} ${effects.stamina}`);
    for (const stageId of data.STAGE_ORDER) {
      save.upgrades[stageId] = Object.fromEntries(data.UPGRADES[stageId].map(({ id, levels }) => [id, levels.length]));
      const loadout = heroOf.addHero(saves.computeLoadout(save, stageId, data), save, data);
      assert.ok(loadout.cookMul >= balance.COOK_FLOOR, `${stageId}: ${loadout.cookMul}`);
      assert.ok(loadout.patienceMul < 1.75 && loadout.tipMul < 2.6 && loadout.priceMul < 1.27 + balance.SECRET.steps * balance.SECRET.share, `${stageId}: ${loadout.patienceMul} ${loadout.tipMul} ${loadout.priceMul}`);
    }
    near(heroOf.effectOf('agility', 50).quick, 0.05, EXACT);
    near(heroOf.effectOf('agility', 60).quick, 0.07, EXACT);     // from 50 on a point does twice as much
    near(heroOf.effectOf('agility', 100).quick, 0.15, EXACT);
  });

  test('gear: thirty levels, 普通 to 稀有 to 传说, each better than the last; a new kind asks for level and points', () => {
    const { GEAR_PIECES, GEAR_MAX_LEVEL, LOOK_SLOTS } = powersOf, save = saves.defaultSave();
    assert.equal(GEAR_PIECES.length, GEAR_MAX_LEVEL);
    GEAR_PIECES.forEach((need, i) => assert.ok(i === 0 || need >= GEAR_PIECES[i - 1]));
    assert.deepEqual([9, 10, 19, 20, 30].map((level) => Object.values(heroOf.gearKind(level)).join()), ['1,9', '2,0', '2,9', '3,0', '3,10']);
    for (const slot of Object.keys(LOOK_SLOTS)) {
      const worth = (level) => { const { points, income } = heroOf.gearGives(slot, level); return Object.values(points).reduce((sum, n) => sum + n, 0) + income * 1000; };
      for (let level = 1; level <= GEAR_MAX_LEVEL; level++) assert.ok(worth(level) > worth(level - 1), `${slot} ${level}`);
      assert.equal(heroOf.gearGives(slot, 30).points.agility, undefined);
    }
    assert.equal(heroOf.gearGives('outfit', 30).income, 0.1);
    save.kit.pieces.wok = 10;
    assert.deepEqual(heroOf.raiseGear(save, 'wok'), { ok: false, reason: 'needs', missing: { level: 5 } });
    save.hero.xp = xpFor(5);
    assert.deepEqual(heroOf.raiseGear(save, 'wok'), { ok: true, level: 1, look: 'enamel', newLook: true });
    assert.deepEqual(heroOf.raiseGear(save, 'wok'), { ok: false, reason: 'pieces', missing: 10 });
    save.kit.gear.wok = 9;
    save.kit.pieces.wok = 25;
    save.hero.xp = xpFor(30);
    assert.deepEqual(heroOf.raiseGear(save, 'wok').missing, { attr: ['strength', 25] });
    heroOf.train(save, data, 'strength', 15);
    assert.deepEqual(heroOf.raiseGear(save, 'wok'), { ok: true, level: 10, look: 'porcelain', newLook: true });
    assert.deepEqual([save.kit.pieces.wok, collection.worn(save, 'wok')], [5, 'porcelain']);
  });

  test('strength: now and then one go gives two portions, for whoever waits for the same dish or packed for half the price', () => {
    const two = start({ customers: 2, maxWaiting: 2, arrive: [1, 1], recipes: ['ckt'], modChance: 0, patience: 90 }, { loadout: { twice: 1 } });
    two.untilEvent('customerArrive', 2);
    two.wait(1);
    two.cook(CKT);
    assert.ok(two.sim.tapSlot('wok0').ok);
    two.wait(DT);
    assert.deepEqual([two.of('customerPaid').length, two.of('twice').length, two.of('twice')[0].uid], [2, 1, 2]);
    const one = start({}, { loadout: { twice: 1 } });
    const { amount } = one.serveOne();
    assert.equal(one.of('twice')[0].amount, round1(data.RECIPES.ckt.price / 2));
    near(one.state.money, amount + one.of('twice')[0].amount, 0.051);
    const never = start({});
    never.serveOne();
    assert.equal(never.of('twice').length, 0);
  });

  test('craft: dishes sell dearer by its share', () => {
    const paid = (priceMul) => start({}, { loadout: { priceMul } }).serveOne();
    const plain = paid(1), dear = paid(1.2);
    near(dear.amount - dear.tip, (plain.amount - plain.tip) * 1.2, 0.11);
  });

  test('clothes: a share more coins from every level', () => {
    const save = saves.defaultSave();
    save.kit.gear.outfit = 30;
    assert.deepEqual([saves.applyResult(save, 'hawker-1', { money: 200, stars: 1 }).coins, save.coins, save.best['hawker-1']], [220, 220, 200]);
  });
}

// The big guests (boss.js, sim.js, guestbook.js).
function bossTests() {
  const { BOSSES, CAST } = bosses, seated = allLevels().filter(({ level }) => level.boss);
  const at = (who, stageId = Object.keys(CAST).find((id) => CAST[id][who])) => seated.find(({ stageId: id, level }) => id === stageId && level.boss.who === who);
  const guest = (who, { stageId, patient = false, changes = {}, seed = 3 } = {}) => {
    const { stage: stall, level } = at(who, stageId);
    const run = start({ ...level, tutorial: null, customers: 1, arrive: [0.1, 0.1], patience: 30, ...changes }, { stall, seed, loadout: { slots: { wok: 3 }, holds: 3 } });
    run.state.flags.noPatience = true;
    // the ordinary customer first
    for (let i = 0; i < 4000 && run.state.boss.phase === null; i++) { const hint = run.sim.hint(); if (hint) act(run.sim, hint); run.tick(); }
    run.untilEvent('bossCome', 1); run.untilEvent('customerArrive', 1 + level.boss.cards); run.tick(1.5);
    run.state.flags.noPatience = patient;
    return run;
  };
  const cards = (run) => run.state.customers.filter((one) => one?.boss && one.state !== 'leaving');
  const finishAll = (run) => { for (let i = 0; i < 20000 && run.state.phase === 'running'; i++) { const hint = run.sim.hint(); if (hint) act(run.sim, hint); run.tick(); } };

  test('big guests: one in the middle and one at the end of every round, each with his own rule; every one has his picture and his line', () => {
    assert.equal(seated.length, 24);
    for (const stageId of data.STAGE_ORDER) {
      const mine = seated.filter((one) => one.stageId === stageId).map(({ level }) => level), ends = balance.roundEnds(stageId);
      assert.deepEqual(mine.filter(({ boss }) => boss.big).map(({ id }) => Number(id.split('-')[1])), ends, stageId);
      assert.equal(mine.length, 2 * ends.length);
      assert.equal(new Set(mine.map(({ boss }) => boss.who)).size, mine.length, 'nobody twice in a venue');
    }
    for (const [who, { name, line }] of Object.entries(BOSSES)) assert.ok(name && line && seated.some(({ level }) => level.boss.who === who), who);
    assert.equal(collection.endlessLevel('hawker', data).boss, null, 'nobody big in 不打烊');
  });
  test('big guests: he comes when the others are gone, puts his cards on the table and has one bar for all of them', () => {
    const run = guest('foreman'), mine = cards(run);
    assert.deepEqual([run.state.boss.phase, mine.length, run.state.customersTotal, run.of('bossCome').length], ['here', CAST.hawker.foreman[1], 2, 1]);
    const before = run.state.boss.left;
    run.tick(3);
    near(before - run.state.boss.left, 3 / CAST.hawker.foreman[0], 0.01, 'three seconds of his bar');
    assert.ok(cards(run).every(({ patience }) => patience === run.state.boss.left));
  });
  test('big guests: everything served and he is glad; he asks for as many rounds as his level says; money and cards are booked', () => {
    for (const [who, [, , rounds]] of Object.entries(CAST.hawker)) {
      const run = guest(who, { patient: true, stageId: 'hawker' });
      finishAll(run);
      const { boss, served, lost } = run.sim.result();
      assert.deepEqual([boss.who, boss.won, boss.taken, served, lost, run.of('bossRound').length, run.of('bossGlad').length], [who, true, 0, 2, 0, rounds - 1, 1]);
    }
  });
  test('big guests: his bar empty, he walks out and his order is taken off the takings, twice with 包租婆, never below nothing', () => {
    for (const [who, times] of [['piang', 1], ['landlady', 2]]) {
      const run = guest(who, { stageId: 'hawker' }), order = cards(run).flatMap(({ items }) => items).reduce((sum, { recipe, mods }) => sum + data.RECIPES[recipe].price + mods.reduce((more, mod) => more + (data.RECIPES[recipe].mods[mod].price ?? 0), 0), 0);
      run.state.money = 500;
      run.untilEvent('bossLeft');
      near(run.state.money, 500 - order * times, 0.11, who);
      near(run.state.boss.taken, run.state.boss.stake, EXACT);
      run.untilEvent('end');
      assert.deepEqual([run.sim.result().boss.won, run.sim.result().lost, run.sim.result().stars > 0], [false, 1, run.state.money >= run.state.goal[0]]);
      const poor = guest(who, { stageId: 'hawker' });
      poor.state.money = 1;
      poor.untilEvent('bossLeft');
      assert.equal(poor.state.money, 0);
    }
  });
  test('big guests: each of the rules', () => {
    const kinds = (who, stageId) => cards(guest(who, { stageId, patient: true })).map(({ items }) => items);
    assert.equal(new Set(kinds('foreman').flat().map(({ key }) => key)).size, 1, 'three times the same');
    assert.deepEqual(kinds('dato').map((items) => items.length), [2, 1, 1], 'one double card');
    for (const { stageId, level } of seated) if (data.STAGE_ORDER.indexOf(stageId) < 2) assert.ok(kinds(level.boss.who, stageId).every((items) => items.length === 1), `${level.id}: one dish a card in the first two venues`);
    const table = Object.values(CAST.hawker).map(([, cards, rounds]) => cards * rounds);
    assert.ok(table[0] <= 3 && table[1] <= 4 && Math.max(...table) === table.at(-1), 'he begins small');
    const free = at('kopi').level.recipes.filter((id) => at('kopi').level.mods.some((mod) => mod.startsWith(id + '.')));
    assert.ok(kinds('kopi').flat().every(({ recipe, mods }) => mods.length > 0 || !free.includes(recipe)), 'a wish with every dish');
    // 棋王: only the first card is served, whatever is ready
    const chess = guest('chess', { patient: true });
    finishAll(chess);
    const order = chess.of('itemServed').filter(({ pos }, i, all) => all.length - i <= 3).map(({ pos }) => pos);
    assert.deepEqual(order, [0, 1, 2]);
    // 改单: a dish nobody has begun becomes another one
    const rosie = guest('rosie'), had = JSON.stringify(cards(rosie).map(({ items }) => items.map(({ key }) => key)));
    rosie.untilEvent('bossChange');
    assert.notEqual(JSON.stringify(cards(rosie).map(({ items }) => items.map(({ key }) => key))), had);
  });
  test('big guests: three times a day once he was won over, wins and sweeps together; a lost evening does not count', () => {
    const save = finish(saves.defaultSave(), 'hawker'), { level } = at('piang'), random = seededRandom(4), meet = (won, left) => guestbook.guestDone(save, data, NOON, random, level, { boss: { who: 'piang', big: false, won, left, taken: won ? 0 : 20 } });
    save.pass.life = true;
    save.stamina = { have: 100, at: NOON };
    assert.deepEqual([guestbook.guestState(save, NOON, level).left, passOf.sweepState(save, data, NOON, level).ready], [Infinity, false]);
    assert.deepEqual([meet(false, 0).gift, guestbook.guestState(save, NOON, level).today], [null, 0]);
    const first = meet(true, 0.3);
    assert.deepEqual([first.first, first.gift.kind, first.gift.count, save.kit.cards[first.gift.ingredient]], [true, 'card', 3, 3]);
    assert.ok(bosses.dropsOf(level, data).includes(first.gift.ingredient));
    assert.deepEqual([meet(true, 0.6).gift.count, guestbook.guestState(save, NOON, level).left, guestbook.guestState(save, NOON, level).best], [2, 1, 0.6]);
    const swept = passOf.sweep(save, data, NOON, random, level, 3);
    assert.deepEqual([swept.reason, passOf.sweepState(save, data, NOON, level).times], ['stamina', 1]);
    assert.equal(passOf.sweep(save, data, NOON, random, level, 1).gifts.filter(({ kind }) => kind === 'card').reduce((sum, { count }) => sum + count, 0), 2, 'what he left at best');
    assert.equal(guestbook.guestState(save, NOON, level).left, 0);
    assert.equal(guestbook.guestState(save, NOON + DAY, level).left, 3);
  });
  test('big guests leave 钻石: 150 or 300 the first time he is won over, 100 for the first one of a day after that, by hand or swept; none when he walks out', () => {
    const save = finish(saves.defaultSave(), 'hawker'), { level } = at('piang'), random = seededRandom(4), { GEMS } = bosses;
    const big = data.STAGES.hawker.levels.find(({ boss }) => boss?.big), meet = (one, won, now = NOON) => guestbook.guestDone(save, data, now, random, one, { boss: { who: one.boss.who, big: one.boss.big, won, left: won ? 0.5 : 0, taken: won ? 0 : 20 } }).gems;
    save.pass.life = true; save.stamina = { have: 100, at: NOON }; save.gems = 0;
    assert.deepEqual([guestbook.gemsFor(save, NOON, level), guestbook.gemsFor(save, NOON, big)], GEMS.first);
    assert.deepEqual([meet(level, false), save.gems], [0, 0]);
    assert.deepEqual([meet(level, true), meet(level, true), save.gems], [150, 0, 150], 'the first time, and no more that day');
    assert.deepEqual([meet(big, true), save.gems], [300, 450]);
    assert.deepEqual([guestbook.gemsFor(save, NOON + DAY, level), meet(level, true, NOON + DAY), meet(level, true, NOON + DAY), save.gems], [GEMS.day, GEMS.day, 0, 450 + GEMS.day]);
    const swept = (now, times) => { save.stamina = { have: 100, at: now }; const had = save.gems, res = passOf.sweep(save, data, now, random, big, times), gave = res.gifts.filter(({ kind }) => kind === 'gems').reduce((sum, { count }) => sum + count, 0); assert.equal(save.gems - had, gave); return [res.ok, gave]; };
    assert.deepEqual(swept(NOON + DAY, 1), [true, 0], 'one a day, whoever it is');
    assert.deepEqual([swept(NOON + 2 * DAY, 2), swept(NOON + 2 * DAY, 1)], [[true, GEMS.day], [true, 0]]);
    // the first time ever always counts, however many came that day
    const others = data.STAGES.hawker.levels.filter((one) => one.boss && one !== level && one !== big);
    for (const one of others) assert.equal(meet(one, true, NOON + 2 * DAY), GEMS.first[one.boss.big ? 1 : 0], one.id);
    assert.deepEqual([level, big, ...others].map((one) => meet(one, true, NOON + 3 * DAY)), [GEMS.day, 0, 0, 0, 0, 0]);
    const plain = data.STAGES.hawker.levels.find(({ boss }) => !boss), before = save.gems;
    save.stamina = { have: 100, at: NOON + DAY };
    assert.ok(passOf.sweep(save, data, NOON + DAY, random, plain, 1).ok);
    assert.equal(save.gems, before, 'an ordinary level gives none');
  });
  test('ingredient cards: every ingredient of a venue has a big guest who leaves it, and nothing else in the game gives any', () => {
    for (const stageId of data.STAGE_ORDER) {
      const all = new Set(data.STAGES[stageId].recipes.flatMap((id) => data.RECIPES[id].steps)), given = seated.filter((one) => one.stageId === stageId).map(({ level }) => bosses.dropsOf(level, data));
      assert.deepEqual([...new Set(given.flat())].sort(), [...all].sort(), stageId);
      assert.ok(given.every((ids) => ids.length >= 2 && ids.length <= 3), stageId);
    }
    assert.ok(!('card' in powersOf.PACKET.inside) && !('card' in powersOf.BAG.odds));
  });
}

function dailyTests() {
  const { STAMINA } = dailyOf;
  test('stamina: a level takes 5, one a minute comes back up to the limit, gifts may go past it', () => {
    const save = saves.defaultSave(), at = (minutes) => NOON + minutes * 60000;
    const have = (minutes) => dailyOf.staminaState(save, data, at(minutes)).have;
    assert.deepEqual([have(0), dailyOf.staminaState(save, data, NOON).max], [120, 120]);
    assert.ok(dailyOf.spendStamina(save, data, at(0)).ok);
    assert.equal(have(0), 115);
    assert.equal(have(0.5), 115);
    // 精力 10: a minute is one per cent shorter
    assert.deepEqual([have(1), have(3), have(300)], [116, 118, 120]);
    for (let i = 0; i < 24; i++) assert.ok(dailyOf.spendStamina(save, data, at(300)).ok, `level ${i}`);
    assert.deepEqual(dailyOf.spendStamina(save, data, at(300)), { ok: false, reason: 'stamina', missing: 5 });
    dailyOf.addStamina(save, data, at(300), 160);
    assert.deepEqual([have(300), have(900)], [160, 160], 'more than the limit stays, and does not grow');
    dailyOf.spendStamina(save, data, at(900), 45);
    assert.equal(have(960), 120);
    assert.equal(have(-5000), 115, 'a clock set back takes nothing away');
    const strong = saveAt(100, { energy: 90 });
    assert.ok(dailyOf.staminaState(strong, data, NOON).max >= 150 && dailyOf.staminaState(strong, data, NOON).seconds > 48);
  });

  test('the gift of the day: once a day, seven kinds in turn, a missed day loses nothing', () => {
    const save = finish(saves.defaultSave(), 'hawker'), random = seededRandom(5);
    // its turn comes when the fourteen days of 登录送礼 are over
    assert.equal(dailyOf.giftState(save, NOON).ready, false);
    save.login.taken = loginOf.LOGIN.length;
    const first = dailyOf.takeGift(save, data, NOON, random);
    assert.deepEqual([first.ok, first.day, first.got[0]], [true, 0, { kind: 'stamina', count: 60 }]);
    assert.equal(dailyOf.takeGift(save, data, NOON + HOUR, random).reason, 'taken');
    assert.equal(dailyOf.takeGift(save, data, NOON + 5 * DAY, random).day, 1);
    for (let i = 6; i < 11; i++) assert.ok(dailyOf.takeGift(save, data, NOON + i * DAY, random).ok);
    assert.equal(dailyOf.giftState(save, NOON).ready, false, 'a clock set back brings no second gift');
    assert.deepEqual(dailyOf.giftState(save, NOON + 11 * DAY), { day: 0, ready: true });
  });

  test('the daily tasks: twelve of ten points, four chests; ten tasks open them all', () => {
    assert.equal(dailyOf.TASKS.length, 12);
    const save = finish(saves.defaultSave(), 'hawker'), random = seededRandom(5);
    assert.deepEqual(dailyOf.note(saves.defaultSave(), data, NOON, { play: 1 }), { tasks: [], xp: null }, 'not from the first level on');
    save.login.taken = loginOf.LOGIN.length;
    dailyOf.takeGift(save, data, NOON, random);
    const at = heroOf.heroLevel(save).level;
    const { tasks, xp } = dailyOf.note(save, data, NOON, { play: 3, star3: 2, combo: 9 });
    assert.deepEqual([tasks, xp.xp, xp.from >= at], [['play3', 'star3'], 2 * dailyOf.TASK_XP, true]);
    assert.equal(dailyOf.dailyState(save, data, NOON).points, 30);
    assert.equal(dailyOf.openChest(save, data, NOON, 1, random).reason, 'points');
    assert.deepEqual(dailyOf.openChest(save, data, NOON, 0, random).got, [{ kind: 'stamina', count: 60 }]);
    assert.equal(dailyOf.openChest(save, data, NOON, 0, random).reason, 'taken');
    dailyOf.note(save, data, NOON, { combo: 5, play: 7 });
    assert.deepEqual(dailyOf.dailyState(save, data, NOON).tasks.find(({ id }) => id === 'combo').have, 9, 'the best run counts, not the sum');
    for (const count of ['serve', 'perfect', 'combo', 'packet', 'skill', 'spend']) dailyOf.note(save, data, NOON, { [count]: 999 });
    assert.equal(dailyOf.dailyState(save, data, NOON).points, 100, 'without 不打烊 and the income');
    const last = dailyOf.openChest(save, data, NOON, 3, random).got;
    assert.deepEqual([last[0].id, last[0].count, staffOf.stockOf(save, 'shardTicket')], ['shardTicket', 1, 1]);
    assert.ok(dailyOf.dailyWaiting(save, data, NOON));
    assert.deepEqual([dailyOf.dailyState(save, data, NOON + DAY).points, dailyOf.dailyState(save, data, NOON + DAY).chests.some(({ taken }) => taken)], [0, false]);
  });

  test('the week: the points of its days add up; six ordinary days open all five chests', () => {
    const save = finish(saves.defaultSave(), 'hawker'), random = seededRandom(5);
    const MONDAY = new Date(2026, 0, 5, 12).getTime();
    const day = (i) => { for (const count of ['play', 'star3', 'serve', 'perfect', 'combo', 'packet', 'skill', 'spend']) dailyOf.note(save, data, MONDAY + i * DAY, { [count]: 999 }); };
    day(0);
    const first = dailyOf.weekState(save, data, MONDAY);
    assert.deepEqual([first.points, first.top, first.chests.map(({ ready }) => ready)], [90, 600, [false, false, false, false, false]]);
    assert.equal(dailyOf.openWeekChest(save, data, MONDAY, 0, random).reason, 'points');
    day(1);
    const gems = save.gems, got = dailyOf.openWeekChest(save, data, MONDAY + DAY, 0, random);
    assert.deepEqual([got.ok, save.gems - gems, got.got.some(({ kind }) => kind === 'gems')], [true, dailyOf.WEEK_CHESTS[0].gems, true]);
    assert.equal(dailyOf.openWeekChest(save, data, MONDAY + DAY, 0, random).reason, 'taken');
    for (let i = 2; i < 6; i++) day(i);
    assert.ok(dailyOf.weekState(save, data, MONDAY + 5 * DAY).points < 600, 'nine tasks a day: not yet on the sixth');
    dailyOf.takeGift(save, data, MONDAY + 5 * DAY, random);
    for (let i = 0; i < 6; i++) dailyOf.note(save, data, MONDAY + 5 * DAY, { endless: 1, income: 1 });
    const sixth = dailyOf.weekState(save, data, MONDAY + 5 * DAY);
    assert.ok(sixth.points >= 500, `on the sixth day: ${sixth.points}`);
    assert.deepEqual(dailyOf.weekState(save, data, MONDAY + 7 * DAY).points, 0, 'a new week begins empty');
    assert.equal(dailyOf.weekState(save, data, MONDAY + 6 * DAY).points, 0, 'and the clock set back does not bring the old one');
  });

  test('ten tasks a day fill the week on its sixth day', () => {
    const top = dailyOf.WEEK_CHESTS.at(-1).at;
    assert.ok(6 * 10 * dailyOf.TASK_POINTS >= top && 5 * 12 * dailyOf.TASK_POINTS <= top, 'six days of ten tasks: yes; five days, even of all twelve: only just');
  });

  test('钻石: given, never found; they buy stamina, coins and pieces, and no bag', () => {
    const save = finish(saves.defaultSave(), 'hawker'), random = seededRandom(5);
    save.gems = 12;
    const shelf = lifeOf.gems ?? null;
    assert.equal(shelf, null, 'the rules of the shelf are in gems.js, not in life.js');
    assert.ok(gemsOf.GEM_GOODS.every(({ reward }) => !reward.bag), 'no lucky bag for 钻石');
    dailyOf.spendStamina(save, data, NOON, 30);        // the 体力便当 is 吃点心: not sold when the stamina is full (below)
    const have = dailyOf.staminaState(save, data, NOON).have, bought = gemsOf.buyGood(save, data, NOON, 'stamina', random);
    assert.deepEqual([bought.ok, save.gems, dailyOf.staminaState(save, data, NOON).have - have], [true, 2, 60]);
    assert.deepEqual([gemsOf.buyGood(save, data, NOON, 'wok', random).reason, gemsOf.buyGood(save, data, NOON, 'wok', random).missing], ['gems', 58]);
    assert.equal(gemsOf.buyGood(save, data, NOON, 'nothing', random).reason, 'closed');
    const items = new Map(), store = saves.createStore({ getItem: (key) => items.get(key) ?? null, setItem: (key, value) => { items.set(key, String(value)); }, removeItem: (key) => { items.delete(key); } });
    store.save(save);
    assert.equal(store.load().gems, 2, 'kept in the save');
  });

  test('what opens brings its present, once: shards with a skill, 钻石 with the tasks, a venue and a shop', () => {
    const random = seededRandom(5), fresh = saves.defaultSave();
    assert.deepEqual(unlocksOf.takePresents(fresh, data, NOON, random), [], 'nothing is open at the start');
    const save = saves.defaultSave();
    // the first wok after 1-7 and the first clothes after 1-12; pieces for whoever has some already
    const dressed = saves.defaultSave(), looks = (list) => list.filter(({ kind }) => ['look', 'pieces'].includes(kind)).map(({ kind, look, slot, count }) => [kind, look ?? slot, count ?? 1]);
    for (const level of stage.levels.slice(0, 7)) dressed.stars[level.id] = 2;
    assert.deepEqual([looks(unlocksOf.takePresents(dressed, data, NOON, random)), dressed.kit.gear.wok, dressed.kit.wear.wok], [[['look', 'enamel', 1]], 1, 'enamel']);
    dressed.kit.gear.outfit = 4;
    for (const level of stage.levels.slice(0, 12)) dressed.stars[level.id] = 2;
    assert.deepEqual([looks(unlocksOf.takePresents(dressed, data, NOON, random)), dressed.kit.gear.outfit], [[['pieces', 'outfit', 10]], 4]);
    for (const level of stage.levels.slice(0, 6)) save.stars[level.id] = 2;        // the seventh level is reached
    const got = unlocksOf.takePresents(save, data, NOON, random);
    assert.ok(got.some(({ kind, count }) => kind === 'gems' && count === 100), JSON.stringify(got));
    assert.ok(got.some(({ kind }) => kind === 'shards'), 'the first skill is open by then');
    assert.deepEqual(unlocksOf.takePresents(save, data, NOON, random), [], 'once');
    const gems = save.gems, later = grownUp(finish(save, 'hawker'));
    unlocksOf.takePresents(later, data, NOON, random);
    assert.ok(later.gems >= gems + 100 && later.stock.brick >= 3, 'the second venue: 钻石 and the first building materials');
    // every star of a venue: one 小丑卡, once, and with one star less none
    const stars = saves.defaultSave();
    for (const level of stage.levels) stars.stars[level.id] = 3;
    stars.stars[stage.levels[4].id] = 2;
    unlocksOf.takePresents(stars, data, NOON, random);
    assert.equal(stars.stock.jokerA ?? 0, 0);
    stars.stars[stage.levels[4].id] = 3;
    assert.ok(unlocksOf.takePresents(stars, data, NOON, random).some(({ kind, id, count }) => kind === 'stock' && id === 'jokerA' && count === 1));
    assert.deepEqual([stars.stock.jokerA, unlocksOf.takePresents(stars, data, NOON, random).length], [1, 0]);
    // and it is in no draw, on no errand and in no chest
    const luck = saves.defaultSave(), draws = [];
    luck.coins = 1e9; luck.gems = 1e9; luck.stock.bagTicket = 1500;
    for (const level of [...stage.levels, ...data.STAGES.kopitiam.levels]) luck.stars[level.id] = 2;
    for (let i = 0; i < 300; i++) draws.push(...collection.openBags(luck, 5, data, random).gifts, ...collection.drawShards(luck, 10, data, random).gifts);
    assert.ok(draws.length >= 4500 && !JSON.stringify([draws, staffOf.ERRANDS, collection.CHEST, dailyOf.WEEK_CHESTS ?? null]).includes('jokerA') && !(luck.stock.jokerA > 0));
  });

  test('stamina for 钻石: 10 buy 60, three a day; not on a full stomach, not without 钻石, never for coins', () => {
    const save = finish(saves.defaultSave(), 'hawker');
    const hungry = (now = NOON) => dailyOf.spendStamina(save, data, now, dailyOf.staminaState(save, data, now).have);
    const state = (now = NOON) => [dailyOf.staminaState(save, data, now).have, save.gems, save.coins, dailyOf.snacksLeft(save, now)];
    assert.deepEqual(STAMINA.snack, { gives: 60, gems: 10, perDay: 3 });
    save.coins = 1e6;
    save.gems = 35;
    assert.equal(dailyOf.buySnack(save, data, NOON).reason, 'full', 'not on a full stomach');
    assert.deepEqual(state(), [dailyOf.staminaState(save, data, NOON).max, 35, 1e6, 3], 'and nothing is taken');
    for (let i = 0; i < STAMINA.snack.perDay; i++) {
      hungry();
      assert.deepEqual(dailyOf.buySnack(save, data, NOON), { ok: true, gems: 10, stamina: 60 });
      assert.deepEqual(state(), [60, 25 - 10 * i, 1e6, 2 - i], 'paid in 钻石, the coins stay');
    }
    hungry();
    assert.deepEqual(dailyOf.buySnack(save, data, NOON), { ok: false, reason: 'limit' });
    assert.deepEqual(state(), [0, 5, 1e6, 0]);
    assert.equal(dailyOf.dailyState(save, data, NOON).tasks.find(({ id }) => id === 'spend').have, 0, '钻石 are not coins spent');
    // the next day there are three again, and 5 钻石 are not enough for one
    assert.equal(dailyOf.snacksLeft(save, NOON + DAY), 3);
    hungry(NOON + DAY);
    assert.deepEqual(dailyOf.buySnack(save, data, NOON + DAY), { ok: false, reason: 'gems', missing: 5 });
    assert.deepEqual([...state(NOON + DAY), save.daily.snacks], [0, 5, 1e6, 3, 0], 'and nothing is taken');
    save.gems = 10;
    assert.ok(dailyOf.buySnack(save, data, NOON + DAY).ok);
    assert.deepEqual(state(NOON + DAY), [60, 0, 1e6, 2]);
    assert.equal(dailyOf.snacksLeft(save, NOON), 2, 'a clock set back does not bring the day back');
  });

  test('吃点心 and the 体力便当 of the shelf are one purchase: one price, one amount, one count for the day', () => {
    const save = finish(saves.defaultSave(), 'hawker'), random = seededRandom(5);
    const hungry = (now = NOON) => dailyOf.spendStamina(save, data, now, dailyOf.staminaState(save, data, now).have);
    const box = (now = NOON) => gemsOf.gemGoods(save, data, now).find(({ id }) => id === 'stamina');
    save.gems = 100;
    assert.deepEqual([box().gems, box().reward.stamina, box().left, box().over, box().short], [STAMINA.snack.gems, STAMINA.snack.gives, 3, false, 0]);
    assert.equal(gemsOf.buyGood(save, data, NOON, 'stamina', random).reason, 'full');
    hungry();
    assert.ok(dailyOf.buySnack(save, data, NOON).ok);                              // on the stamina panel
    assert.deepEqual([box().left, box().over, save.gems], [2, false, 90]);
    hungry();
    assert.deepEqual(gemsOf.buyGood(save, data, NOON, 'stamina', random), { ok: true, gems: 10, got: [{ kind: 'stamina', count: 60 }] });      // on the shelf
    assert.deepEqual([box().left, dailyOf.snacksLeft(save, NOON), save.daily.snacks, save.gems, dailyOf.staminaState(save, data, NOON).have], [1, 1, 2, 80, 60]);
    hungry();
    assert.ok(gemsOf.buyGood(save, data, NOON, 'stamina', random).ok);
    assert.deepEqual([box().left, box().over, box().open], [0, true, true]);
    hungry();
    assert.deepEqual([gemsOf.buyGood(save, data, NOON, 'stamina', random), dailyOf.buySnack(save, data, NOON)], [{ ok: false, reason: 'limit' }, { ok: false, reason: 'limit' }]);
    assert.deepEqual([save.gems, dailyOf.staminaState(save, data, NOON).have], [70, 0]);
    // what else is on the shelf has no count, and is sold as before
    save.gems = 160;
    assert.ok(gemsOf.gemGoods(save, data, NOON).every(({ id, left, over }) => id === 'stamina' || (left === null && over === false)));
    assert.ok(gemsOf.buyGood(save, data, NOON, 'wok', random).ok && gemsOf.buyGood(save, data, NOON, 'wok', random).ok);
    assert.deepEqual([save.gems, box().left], [40, 0]);
    // the day turns over: three again, here and there
    assert.deepEqual([box(NOON + DAY).left, box(NOON + DAY).over, dailyOf.snacksLeft(save, NOON + DAY)], [3, false, 3]);
    hungry(NOON + DAY);
    save.gems = 4;
    assert.deepEqual(gemsOf.buyGood(save, data, NOON + DAY, 'stamina', random), { ok: false, reason: 'gems', missing: 6 });
    assert.deepEqual([box(NOON + DAY).short, box(NOON + DAY).left, save.gems, dailyOf.staminaState(save, data, NOON + DAY).have], [6, 3, 4, 0]);
  });

  test('the callbacks of the two pages buy the same stamina; a refusal stores nothing', () => {
    const save = finish(saves.defaultSave(), 'hawker');
    let kept = 0;
    const on = lifeOf.createLife({ data, getSave: () => save, keep: () => { kept++; } }).callbacks;
    const have = () => dailyOf.staminaState(save, data, on.now()).have;
    save.gems = 25;
    assert.deepEqual([on.buySnack().reason, on.buyGood('stamina').reason, kept, save.gems], ['full', 'full', 0, 25]);
    dailyOf.spendStamina(save, data, on.now(), have());
    assert.deepEqual([on.buySnack().stamina, kept, save.gems, have()], [60, 1, 15, 60]);
    dailyOf.spendStamina(save, data, on.now(), have());
    assert.deepEqual([on.buyGood('stamina').got, kept, save.gems, have(), dailyOf.snacksLeft(save, on.now())], [[{ kind: 'stamina', count: 60 }], 2, 5, 60, 1]);
    dailyOf.spendStamina(save, data, on.now(), have());
    assert.deepEqual([on.buySnack(), on.buyGood('stamina'), kept, save.gems, have()], [{ ok: false, reason: 'gems', missing: 5 }, { ok: false, reason: 'gems', missing: 5 }, 2, 5, 0]);
  });

  test('a save from before stamina was sold for 钻石 loads: what was eaten today still counts, its coins stay', () => {
    const items = new Map(), storage = { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => { items.set(key, String(value)); }, removeItem: (key) => { items.delete(key); } };
    // as it was stored then: two 点心 bought with coins today, and a save older still that knows neither 钻石 nor 点心
    const stars = finish(saves.defaultSave(), 'hawker').stars, day = dailyOf.dayOf(NOON);
    items.set('towkay.save.v2', JSON.stringify({ v: 1, coins: 5000, gems: 25, stars, stamina: { have: 3, at: NOON }, daily: { day, done: { spend: 200 }, chests: [], gift: true, snacks: 2, bags: 1 } }));
    const save = saves.createStore(storage).load();
    assert.deepEqual([save.coins, save.gems, save.daily.snacks, dailyOf.snacksLeft(save, NOON), gemsOf.gemGoods(save, data, NOON)[0].left], [5000, 25, 2, 1, 1]);
    assert.deepEqual(dailyOf.buySnack(save, data, NOON), { ok: true, gems: 10, stamina: 60 });
    assert.deepEqual([save.coins, save.gems, dailyOf.staminaState(save, data, NOON).have, dailyOf.snacksLeft(save, NOON)], [5000, 15, 63, 0]);
    dailyOf.spendStamina(save, data, NOON, 60);
    assert.equal(gemsOf.buyGood(save, data, NOON, 'stamina', seededRandom(5)).reason, 'limit');
    assert.equal(dailyOf.snacksLeft(save, NOON + DAY), 3, 'and tomorrow is a day like any other');
    items.set('towkay.save.v2', JSON.stringify({ v: 1, coins: 5000, stars, stamina: { have: 3, at: NOON } }));
    const older = saves.createStore(storage).load();
    assert.deepEqual([older.gems, dailyOf.snacksLeft(older, NOON), dailyOf.buySnack(older, data, NOON)], [0, 3, { ok: false, reason: 'gems', missing: 10 }]);
    assert.deepEqual([older.coins, dailyOf.staminaState(older, data, NOON).have], [5000, 3], 'no 钻石: nothing is sold, and no coins are taken for it');
  });

  test('a piece of the first wok or clothes in three levels out of ten, played or swept, until both are at the top of 普通', () => {
    const save = saves.defaultSave(), random = seededRandom(5), { chance, upTo } = powersOf.GEAR_FOUND, all = 2 * powersOf.GEAR_PIECES.slice(1, upTo).reduce((sum, n) => sum + n, 0);
    assert.deepEqual(collection.findPieces(save, random, 100), [], 'nothing before he has one');
    save.kit.gear = { wok: 1, outfit: 1 }; save.kit.pieces = {};
    const some = collection.findPieces(save, random, 300), count = some.reduce((sum, one) => sum + one.count, 0);
    assert.ok(Math.abs(count / 300 - chance) < 0.08 && Math.abs(save.kit.pieces.wok - save.kit.pieces.outfit) <= 1, `${count}`);
    collection.findPieces(save, random, 5000);
    assert.deepEqual([save.kit.pieces.wok + save.kit.pieces.outfit, collection.findPieces(save, random, 500)], [all, []]);
  });

  test('换金币: three times a day for nothing, ten more for 钻石, more coins for a higher 头家', () => {
    const { SWAP } = gemsOf, save = finish(saves.defaultSave(), 'hawker'), state = (now = NOON) => gemsOf.swapState(save, now);
    assert.deepEqual([SWAP.free, SWAP.more], [3, 10]);
    save.gems = 22;
    const coins = save.coins, one = SWAP.coins(heroOf.heroLevel(save).level);
    for (let i = 0; i < 3; i++) { assert.deepEqual([state().free, state().gems], [3 - i, 0]); assert.ok(gemsOf.swapCoins(save, NOON).ok); }
    assert.deepEqual([save.gems, save.coins, state().free, state().more, state().gems], [22, coins + 3 * one, 0, 10, SWAP.gems]);
    assert.ok(gemsOf.swapCoins(save, NOON).ok);
    assert.deepEqual([save.gems, state().more, gemsOf.swapCoins(save, NOON)], [2, 9, { ok: false, reason: 'gems', missing: SWAP.gems - 2 }]);
    save.gems = 1000;
    for (let i = 0; i < 9; i++) assert.ok(gemsOf.swapCoins(save, NOON).ok);
    assert.deepEqual([state().free, state().more, gemsOf.swapCoins(save, NOON).reason], [0, 0, 'limit']);
    assert.deepEqual([state(NOON + DAY).free, state(NOON + DAY).more], [3, 10]);
    const steps = [1, 10, 30, 50, 70, 100].map(SWAP.coins);
    assert.ok(steps.every((n, i) => !i || n > steps[i - 1]), steps.join(' '));
  });

  test('终身卡: 扫荡 only with the card, on levels with three stars, for the stamina of each time, 10 at most', () => {
    const save = finish(saves.defaultSave(), 'hawker'), level = data.STAGES.hawker.levels[11], random = seededRandom(3);
    dailyOf.staminaState(save, data, NOON);
    save.stamina = { have: 62, at: NOON };
    const next = data.STAGES.hawker.levels[12];
    assert.equal(passOf.sweep(save, data, NOON, random, level, 1).reason, 'closed');
    save.pass.life = true;
    save.stars[level.id] = 2;
    assert.equal(passOf.sweep(save, data, NOON, random, level, 1).reason, 'stars');
    save.stars[level.id] = 3;
    assert.deepEqual(passOf.sweepState(save, data, NOON, level), { has: true, cards: 0, ready: true, left: 10, times: 10 });
    const before = { coins: save.coins, xp: save.hero.xp }, res = passOf.sweep(save, data, NOON, random, level, 25);
    assert.deepEqual([res.ok, res.times, save.stamina.have], [true, 10, 12], 'ten times for 50 stamina');
    assert.deepEqual([save.coins - before.coins, save.hero.xp - before.xp], [res.coins, res.xp]);
    assert.ok(res.coins >= 10 * level.stars[2] && res.xp === 10 * heroOf.playXp({ stars: 3 }));
    assert.ok(res.gifts.every(({ kind, count }) => kind === 'shards' && count > 0));
    assert.equal(passOf.sweep(save, data, NOON, random, level, 1).reason, 'day', 'ten a day');
    assert.equal(passOf.sweep(save, data, NOON, random, next, 3).reason, 'stamina', 'only stamina for two of another one');
    assert.ok(passOf.sweep(save, data, NOON, random, next, 2).ok);
    assert.deepEqual([passOf.sweep(save, data, NOON, random, next, 1).reason, passOf.sweep(save, data, NOON, random, next, 0).ok], ['stamina', false]);
    assert.equal(passOf.sweepState(save, data, NOON + DAY, level).left, 10, 'and the next day ten again');
    assert.equal(passOf.sweepState(save, data, NOON, collection.endlessLevel('hawker', data)).ready, false, '不打烊 cannot be swept');
  });

  test('终身卡: a swept level never brings more than one that is played well', () => {
    const save = finish(saves.defaultSave(), 'hawker'), random = seededRandom(9), level = data.STAGES.hawker.levels[20];
    save.pass.life = true;
    let coins = 0, shards = 0;
    for (let i = 0; i < 200; i++) { save.stamina = { have: 50, at: NOON }; save.daily.runs = {}; const res = passOf.sweep(save, data, NOON, random, level, 10); coins += res.coins; shards += res.gifts.filter(({ kind }) => kind === 'shards').reduce((sum, { count }) => sum + count, 0); }
    assert.equal(coins, 2000 * (level.stars[2] + Math.round(level.stars[2] * heroOf.incomeShare(save))));
    assert.ok(shards / 2000 < 1.2, `${shards / 2000} shards a level`);
  });

  test('终身卡: 一键收钱 empties every till, 一键派工 sends somebody on every errand that is left', () => {
    const save = finish(finish(saves.defaultSave(), 'hawker'), 'kopitiam');
    businessOf.openShops(save, data, NOON);
    const later = NOON + 5 * 3600 * 1000, tills = businessOf.shopsOpen(save, data).filter((id) => save.shops[id]);
    assert.ok(tills.length >= 2);
    assert.deepEqual([passOf.collectAll(save, data, later).reason, passOf.sendAll(save, later).reason], ['closed', 'closed']);
    save.pass.life = true;
    const should = tills.reduce((sum, id) => sum + businessOf.shopState(save, id, later).till, 0), had = save.coins, res = passOf.collectAll(save, data, later);
    assert.deepEqual([res.ok, res.coins, save.coins - had, res.shops.length], [true, should, should, tills.length]);
    assert.equal(passOf.collectAll(save, data, later).reason, 'empty');
    save.staff.list = [];
    assert.equal(passOf.sendAll(save, later).reason, 'nobody');
    for (let i = 0; i < 9; i++) staffOf.recruit(save, { grade: i % 3, perk: ['keeper', 'runner', 'buyer'][i % 3], face: i });
    const open = staffOf.errandsToday(save, later).filter(({ sent }) => !sent).length, sent = passOf.sendAll(save, later);
    assert.deepEqual([sent.ok, sent.sent, staffOf.jobsState(save, later).length], [true, open, open]);
    assert.equal(passOf.sendAll(save, later).reason, 'done');
    // once 外卖守店 is open its crew stays at home
    const other = finish(finish(saves.defaultSave(), 'hawker'), 'kopitiam'); other.pass.life = true;
    for (let i = 0; i < 12; i++) staffOf.recruit(other, { grade: 1 + (i % 3), perk: 'runner', face: i });
    const crew = guardOf.teamOf(other).list.filter(Boolean).map(({ id }) => id); assert.ok(crew.length > 0 && passOf.sendAll(other, later, data).sent > 0);
    assert.ok(staffOf.jobsState(other, later).every((job) => !crew.includes(job.one.id)) && guardOf.teamOf(other).list.filter(Boolean).every(({ id }) => crew.includes(id)));
  });
  test('体力: what does not fit is not said to have come', () => {
    const save = finish(saves.defaultSave(), 'hawker'); dailyOf.addStamina(save, data, NOON, 5000); const { have } = dailyOf.staminaState(save, data, NOON);
    assert.equal(dailyOf.addStamina(save, data, NOON, 60), 0); dailyOf.spendStamina(save, data, NOON, 20); assert.equal(dailyOf.addStamina(save, data, NOON, 60), 20); assert.equal(dailyOf.staminaState(save, data, NOON).have, have);
  });

  test('终身卡, 月卡: a gift at once and a letter every day he comes; the 月卡 ends after 30 days', () => {
    const save = finish(saves.defaultSave(), 'hawker'), { CARDS } = cardsOf, one = cardsOf.swapWorth(heroOf.heroLevel(save).level);
    const letters = (now) => mailOf.mailState(save, data, now).letters.filter(({ id }) => id !== 'over').map(({ id, gems, coins, stamina }) => [id, gems, coins, stamina]);
    const daily = (id) => [id, CARDS[id].daily.gems, CARDS[id].daily.coins * one, CARDS[id].daily.stamina], state = (now) => cardsOf.cardsState(save, now).map(({ on, left }) => [on, left]);
    save.stamina = { have: 5, at: NOON };
    assert.deepEqual([letters(NOON), state(NOON)], [[], [[false, null], [false, null]]]);
    const had = [save.gems, save.coins], got = cardsOf.openCard(save, data, NOON, 'life');
    assert.deepEqual([save.gems - had[0], save.coins - had[1], save.stamina.have], [CARDS.life.now.gems, CARDS.life.now.coins * one, 5 + CARDS.life.now.stamina]);
    assert.deepEqual(got.map(({ kind, count, amount }) => [kind, count ?? amount]), [['gems', CARDS.life.now.gems], ['coins', CARDS.life.now.coins * one], ['stamina', CARDS.life.now.stamina]]);
    cardsOf.openCard(save, data, NOON, 'month');
    assert.deepEqual(state(NOON), [[true, null], [true, 30]]);
    assert.deepEqual(letters(NOON), [daily('month'), daily('life')]);
    assert.equal(letters(NOON + 3600e3).length, 2, 'one a day');
    const before = [save.gems, save.coins], took = mailOf.takeMail(save, data, NOON);
    assert.deepEqual([took.gems, took.coins], [CARDS.life.daily.gems + CARDS.month.daily.gems, (CARDS.life.daily.coins + CARDS.month.daily.coins) * one]);
    assert.deepEqual([save.gems - before[0], save.coins - before[1], letters(NOON)], [took.gems, took.coins, []]);
    // away for days: one letter each on the day he comes back; the last day counts, the one after does not
    assert.deepEqual([letters(NOON + 5 * DAY).length, state(NOON + 5 * DAY)[1]], [2, [true, 25]]);
    mailOf.takeMail(save, data, NOON + 5 * DAY);
    assert.deepEqual([letters(NOON + 29 * DAY).length, state(NOON + 29 * DAY)[1]], [2, [true, 1]]);
    mailOf.takeMail(save, data, NOON + 29 * DAY);
    assert.deepEqual([letters(NOON + 30 * DAY), state(NOON + 30 * DAY)], [[daily('life')], [[true, null], [false, null]]]);
    // letters wait, a week of each kind; and a 月卡 bought while one runs is added to it
    for (let day = 31; day < 45; day++) letters(NOON + day * DAY);
    assert.equal(letters(NOON + 45 * DAY).length, mailOf.MAIL.keep);
    const again = saves.defaultSave();
    cardsOf.openCard(again, data, NOON, 'month'); cardsOf.openCard(again, data, NOON + DAY, 'month');
    assert.equal(cardsOf.cardsState(again, NOON + DAY)[1].left, 59);
    const stored = saves.cleanSave?.(JSON.parse(JSON.stringify(save)));
    if (stored) assert.deepEqual([stored.pass, stored.mail], [save.pass, save.mail]);
  });

  test('skills: one comes along, two with a 月卡; the last chosen stays, and a new one always comes in its own level', () => {
    const save = saves.defaultSave(), level = (id) => allLevels().find((one) => one.level.id === id).level, last = level('kopitiam-20'), { SKILLS, BRING } = powersOf;
    const brought = (one = last, now = NOON) => collection.broughtSkills(save, one, data, now);
    assert.equal(BRING, 1);
    assert.deepEqual([brought(), brought(level('hawker-1'))], [['freeze'], []], 'the first one, until something else is chosen');
    collection.bringSkill(save, 'tea');
    assert.deepEqual([brought(), Object.keys(collection.levelPowers(save, last, data, {}, { now: NOON }).skills)], [['tea'], ['tea']]);
    for (const [id, { from }] of Object.entries(SKILLS)) assert.deepEqual(brought(level(from)), [id], from);
    save.pass.month = dailyOf.dayOf(NOON + 3 * DAY);
    assert.deepEqual([brought(), brought(last, NOON + 4 * DAY)], [['freeze', 'tea'], ['tea']], 'as long as the card lasts');
    collection.bringSkill(save, 'double'); collection.bringSkill(save, 'boost');
    assert.deepEqual([...brought()].sort(), ['boost', 'double']);
    assert.equal(collection.bringSkill(save, 'x').ok, false);
    // the packets still hold shards of every skill that can grow
    assert.ok(collection.levelPowers(save, last, data, {}, { now: NOON }).packet.shardSkills.length > 2);
  });

  test('月卡: more stamina and more 换金币 can be bought in a day, as long as it lasts', () => {
    const save = finish(saves.defaultSave(), 'hawker'), { snacks, swaps } = cardsOf.CARDS.month;
    save.gems = 1000;
    const buy = (now) => { let n = 0; while (dailyOf.spendStamina(save, data, now, dailyOf.staminaState(save, data, now).have) && dailyOf.buySnack(save, data, now).ok) n++; return n; };
    const swap = (now) => { let n = 0; while (gemsOf.swapCoins(save, now).ok) n++; return n; };
    assert.deepEqual([buy(NOON), swap(NOON)], [STAMINA.snack.perDay, gemsOf.SWAP.free + gemsOf.SWAP.more]);
    save.pass.month = dailyOf.dayOf(NOON + 3 * DAY);
    assert.deepEqual([buy(NOON), swap(NOON)], [snacks, swaps], 'bought in the middle of a day: the difference');
    save.gems = 1000;
    assert.deepEqual([buy(NOON + DAY), swap(NOON + DAY)], [STAMINA.snack.perDay + snacks, gemsOf.SWAP.free + gemsOf.SWAP.more + swaps]);
    save.gems = 1000;
    assert.deepEqual([buy(NOON + 4 * DAY), swap(NOON + 4 * DAY)], [STAMINA.snack.perDay, gemsOf.SWAP.free + gemsOf.SWAP.more]);
  });

  test('终身卡, 月卡: they survive storing; the testers get them with their code, also those who used the code before', () => {
    const save = saves.defaultSave(), life = lifeOf.createLife({ data, getSave: () => save, keep: () => {} }), on = { begin: life.begin, now: life.callbacks.now };
    save.seen['code:tester1'] = true;
    on.begin(save);
    assert.deepEqual([save.pass.life, cardsOf.cardsState(save, on.now())[1].left], [true, 30]);
    const gems = save.gems;
    on.begin(save);
    assert.equal(save.gems, gems);
    assert.equal(cardsOf.cardsState(save, on.now())[1].left, 30, 'only once');
  });

  test('邮箱: what runs over while the stamina is full comes the next day, so many at most, and nothing is counted twice', () => {
    const { MAIL } = mailOf, save = finish(saves.defaultSave(), 'hawker'), after = (minutes) => NOON + minutes * 60000, look = (now) => mailOf.mailState(save, data, now);
    assert.deepEqual([look(NOON).letters, look(NOON).over], [[], 0], 'nothing before the first level was played');
    dailyOf.spendStamina(save, data, NOON, 20);
    assert.equal(look(after(10)).over, 0);
    const { seconds } = dailyOf.staminaState(save, data, NOON), full = (20 * seconds) / 60;
    assert.equal(look(after(full + (30 * seconds) / 60)).over, 30);
    assert.equal(look(after(full + (30 * seconds) / 60)).over, 30, 'asked twice, counted once');
    assert.deepEqual([look(after(400)).over, look(after(400)).letters], [MAIL.perDay, []]);
    // the next day: one letter, and the new day begins at nothing
    const next = look(NOON + DAY);
    assert.deepEqual([next.letters.map(({ stamina }) => stamina), next.letters[0].day], [[MAIL.perDay], dailyOf.dayOf(NOON)]);
    const have = dailyOf.staminaState(save, data, NOON + DAY).have;
    assert.deepEqual(mailOf.takeMail(save, data, NOON + DAY).stamina, MAIL.perDay);
    assert.equal(dailyOf.staminaState(save, data, NOON + DAY).have, have + MAIL.perDay, 'past the limit');
    assert.equal(mailOf.takeMail(save, data, NOON + DAY).reason, 'empty');
    // days away are one letter for the day that was counted, never a heap of them
    look(NOON + 20 * 86400000);
    assert.ok(look(NOON + 20 * 86400000).letters.length <= 1);
  });
}

/* ---------------------------------------------------------------- 礼包码 */

function codeTests() {
  const CODE = 'VIP888888';        // the testers' code; the game's source holds its hash only
  const PACK = { gems: 30000, coins: 1000000, stamina: 500, shards: 23900, cards: 2000, pieces: 800, stock: { brick: 250, wood: 120, tile: 60, neon: 20, nest: 30, jokerA: 3, jokerS: 2, hire: 50, hireTop: 30, shardTicket: 30, bagTicket: 50, hammer: 60, scroll: 60, token: 30, ember: 30 }, staff: [4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 0, 0, 3, 3, 3, 4, 4, 5], level: 60 };
  const everyFood = [...new Set(data.STAGE_ORDER.flatMap((id) => data.STAGES[id].recipes.flatMap((recipe) => data.RECIPES[recipe].steps)))], venues = data.STAGE_ORDER;
  const { SKILL_ORDER, LOOK_SLOTS } = powersOf, { MATERIAL_IDS } = staffOf;
  // in the second round of the stall, as a player is after a week or two
  const midSave = () => {
    const save = saves.defaultSave();
    for (const level of stage.levels.slice(0, 16)) save.stars[level.id] = 2;
    Object.assign(save, { coins: 3860, gems: 15, stamina: { have: 23, at: NOON }, stock: { brick: 2 } });
    save.hero = { who: 'mei', xp: xpFor(20) + 60, spent: { strength: 8, agility: 6, charm: 4 }, talent: 1, face: null };
    Object.assign(save.kit, { skillLv: { freeze: 2 }, shards: { freeze: 8, boost: 3 }, gear: { wok: 3 }, pieces: { wok: 15, outfit: 7 }, cards: { prawn: 3 } });
    save.seen.hero = true;
    return save;
  };
  const sum = (gifts, kind, item = () => true) => gifts.filter((gift) => gift.kind === kind && item(gift)).reduce((all, gift) => all + (gift.amount ?? gift.count), 0);
  const memory = () => { const items = new Map(); return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => { items.set(key, String(value)); }, removeItem: (key) => { items.delete(key); } }; };

  test('礼包码: the testers code gives its pack, all of it booked: 钻石, coins, stamina, shards of every skill, cards of every ingredient, pieces, materials, staff, level 60, 全部解锁, every venue trading', () => {
    const save = midSave(), before = JSON.parse(JSON.stringify(save)), had = dailyOf.staminaState(save, data, NOON).have;
    const res = codesOf.redeem(save, data, NOON, seededRandom(5), CODE);
    assert.deepEqual([res.ok, res.id, res.level, res.unlocked], [true, 'tester1', { from: 20, to: PACK.level }, true]);
    assert.deepEqual(res.gifts, [
      { kind: 'stamina', count: PACK.stamina }, { kind: 'gems', count: PACK.gems }, { kind: 'coins', amount: PACK.coins },
      ...SKILL_ORDER.map((skill) => ({ kind: 'shards', skill, count: PACK.shards })),
      ...everyFood.map((ingredient) => ({ kind: 'card', ingredient, count: PACK.cards })),
      ...Object.keys(LOOK_SLOTS).map((slot) => ({ kind: 'pieces', slot, count: PACK.pieces })),
      ...Object.entries(PACK.stock).map(([id, count]) => ({ kind: 'stock', id, count })),
      ...PACK.staff.map((grade) => ({ kind: 'staff', grade, count: 1 })),
    ]);
    // the save holds exactly what the gifts say
    assert.equal(save.gems - before.gems, PACK.gems);
    assert.equal(save.coins - before.coins, sum(res.gifts, 'coins'));
    assert.deepEqual([had, dailyOf.staminaState(save, data, NOON).have], [23, 23 + PACK.stamina]);
    for (const id of SKILL_ORDER) {
      const more = save.kit.shards[id] - (before.kit.shards[id] ?? 0);
      assert.deepEqual([more >= PACK.shards, more], [true, sum(res.gifts, 'shards', ({ skill }) => skill === id)], id);
    }
    for (const slot of Object.keys(LOOK_SLOTS)) {
      const more = save.kit.pieces[slot] - (before.kit.pieces[slot] ?? 0);
      assert.deepEqual([more >= PACK.pieces, more], [true, sum(res.gifts, 'pieces', (gift) => gift.slot === slot)], slot);
    }
    for (const id of Object.keys(PACK.stock)) assert.equal(save.stock[id] - (before.stock[id] ?? 0), sum(res.gifts, 'stock', (gift) => gift.id === id), id);
    // every venue trades, a first 学徒 in each; those who came are free, every name and two of the hidden ones and perk is met
    assert.deepEqual([businessOf.shopsOpen(before, data), res.shops, Object.keys(save.shops)], [[], venues, venues]);
    const free = staffOf.freeStaff(save), extra = 0;
    assert.deepEqual([PACK.staff.every((grade) => free.filter((one) => one.grade === grade).length >= PACK.staff.filter((other) => other === grade).length), save.staff.list.length, new Set(free.map(({ face }) => face)).size, new Set(free.map(({ perk }) => perk)).size], [true, PACK.staff.length + venues.length + extra, staffOf.STAFF_NAMES.length + 2, Object.keys(staffOf.PERKS).length]);
    assert.equal(businessOf.closeUnfinished(save, data), false, 'and they stay open when the game is started again');
    const cards = (kit) => Object.values(kit.cards).reduce((all, n) => all + n, 0);
    assert.equal(cards(save.kit) - cards(before.kit), sum(res.gifts, 'card'));
    // the 头家: level 40 to the point, and the points of the twenty levels are his to give
    assert.deepEqual(heroOf.heroLevel(save), { level: PACK.level, into: 0, need: heroOf.XP_NEXT[PACK.level] });
    assert.equal(heroOf.freePoints(save), (PACK.level - 1) * heroOf.POINTS_PER_LEVEL - 18);
    assert.ok(heroOf.train(save, data, 'craft', 5).ok && heroOf.freePoints(save) === (PACK.level - 1) * heroOf.POINTS_PER_LEVEL - 23, 'as after any level');
    // everything is open, and the switch says so
    assert.deepEqual([before.settings.unlockAll, save.settings.unlockAll], [false, true]);
    assert.ok(saves.isUnlocked(save, data.STAGES.restaurant.levels.at(-1).id, data) && collection.openSkills(save, data).length === SKILL_ORDER.length);
    assert.equal(save.seen['code:tester1'], true);
  });

  test('礼包码: stamina ends at its top, and the gift says what was really added', () => {
    const save = midSave();
    save.stamina = { have: 800, at: NOON };
    const res = codesOf.redeem(save, data, NOON, seededRandom(5), CODE), { most } = dailyOf.STAMINA;
    assert.deepEqual([dailyOf.staminaState(save, data, NOON).have, res.gifts.find(({ kind }) => kind === 'stamina')], [most, { kind: 'stamina', count: most - 800 }]);
    const full = midSave();
    full.stamina = { have: most, at: NOON };
    assert.equal(codesOf.redeem(full, data, NOON, seededRandom(5), CODE).gifts.some(({ kind }) => kind === 'stamina'), false, 'nothing fits: no line for it');
  });

  test('礼包码: typed any way (small letters, spaces, dashes, full-width); once per save; a wrong or an empty one changes nothing', () => {
    for (const typed of [' vip-888 888 ', 'vip888888', 'VIP 888-888', 'ＶＩＰ８８８８８８', 'Vip_888_888']) {
      assert.equal(codesOf.normalize(typed), CODE, JSON.stringify(typed));
      assert.equal(codesOf.redeem(midSave(), data, NOON, seededRandom(5), typed).ok, true, JSON.stringify(typed));
    }
    const save = midSave(), fresh = JSON.stringify(save);
    for (const typed of ['', '   ', ' - ', null, undefined]) assert.deepEqual(codesOf.redeem(save, data, NOON, seededRandom(5), typed), { ok: false, reason: 'empty' }, JSON.stringify(typed));
    for (const typed of ['VIP88888', 'VIP8888888', 'VIP888889', 'tester1', 'ＶＩＰ', '礼包码']) assert.deepEqual(codesOf.redeem(save, data, NOON, seededRandom(5), typed), { ok: false, reason: 'unknown' }, typed);
    assert.equal(JSON.stringify(save), fresh, 'nothing was touched');
    assert.ok(codesOf.redeem(save, data, NOON, seededRandom(5), CODE).ok);
    const taken = JSON.stringify(save);
    for (const typed of [CODE, ' vip-888 888 ']) assert.deepEqual(codesOf.redeem(save, data, NOON + DAY, seededRandom(6), typed), { ok: false, reason: 'used' });
    assert.equal(JSON.stringify(save), taken, 'the second time gives nothing');
  });

  test('新手礼: eighteen presents, each counted down from the one before, better and better, over after the last', () => {
    const { PARTS, PRESENTS, beginStarter, starterState, takeStarter } = starterOf, save = saves.defaultSave(), random = seededRandom(9), minute = 60000;
    assert.deepEqual(PARTS.map(({ after, gifts }) => [after, gifts.length]), [[15, 4], [30, 6], [60, 8]]);
    assert.equal(beginStarter(save, NOON), false, 'nobody chosen yet');
    assert.deepEqual([starterState(save, NOON).open, takeStarter(save, data, NOON, random).reason], [false, 'over']);
    heroOf.choose(save, 'mei');
    assert.deepEqual([beginStarter(save, NOON), beginStarter(save, NOON + 5)], [true, false], 'begins once');
    let now = NOON; const got = [];
    for (const [i, { after }] of PRESENTS.entries()) {
      assert.deepEqual([starterState(save, now).left, takeStarter(save, data, now + after * minute - 1000, random).reason], [after * 60, 'early'], `present ${i + 1}`);
      now += after * minute;
      const res = takeStarter(save, data, now, random);
      assert.deepEqual([res.ok, res.taken, save.starter], [true, i, { taken: i + 1, since: now }]);
      assert.ok(res.got.length > 0 && res.got.every(({ count, amount }) => (count ?? amount) > 0), `present ${i + 1} holds something`);
      got.push(res.got);
    }
    assert.deepEqual([starterState(save, now + DAY).open, takeStarter(save, data, now + DAY, random).reason], [false, 'over']);
    assert.deepEqual([save.sweeps, save.pass.trials], [11, 1]);
    assert.equal(got[10][0].kind, 'trial', 'the first of the hourly ones is the VIP card');
    assert.ok(got[17].some(({ kind, grade }) => kind === 'staff' && grade === 3) && got[17].length > 1, 'the last one: grade A and a chest');
    assert.equal(save.staff.list.filter(({ grade }) => grade === 3).length >= 1, true);
  });

  test('新手礼: a clock put back never makes the countdown longer, a full house gives 钻石 instead', () => {
    const { starterState, takeStarter } = starterOf, save = finish(saves.defaultSave(), 'hawker'), random = seededRandom(4);
    save.starter = { taken: 17, since: NOON + 9 * DAY };
    assert.equal(starterState(save, NOON).left, 3600);
    save.starter.since = NOON - DAY;
    while (staffOf.recruit(save, { grade: 0, perk: 'keeper', face: 0 }));
    const count = save.staff.list.length, gems = save.gems, res = takeStarter(save, data, NOON, random);
    assert.deepEqual([res.ok, save.staff.list.length], [true, count]);
    assert.ok(save.gems - gems >= 300);
  });

  test('VIP 8 小时卡: works like both cards for eight hours, one at a time; no letters come with it', () => {
    const { startTrial, canUse, cardOn, trialLeft, TRIAL_CARD } = cardsOf, save = saves.defaultSave(), hours = 3600000;
    assert.equal(startTrial(save, NOON).reason, 'none');
    save.pass.trials = 2;
    assert.ok(startTrial(save, NOON).ok);
    assert.deepEqual([TRIAL_CARD.hours, save.pass.trials, startTrial(save, NOON + 1000).reason, save.pass.trials], [8, 1, 'running', 1]);
    for (const id of ['life', 'month']) assert.deepEqual([canUse(save, id, NOON), cardOn(save, id, NOON), canUse(save, id, NOON + 8 * hours - 1000), canUse(save, id, NOON + 8 * hours)], [true, false, true, false], id);
    assert.deepEqual([trialLeft(save, NOON), trialLeft(save, NOON + 9 * hours)], [8 * 3600, 0]);
    assert.deepEqual([passOf.owned(save, NOON), passOf.owned(save, NOON + 9 * hours)], [true, false]);
    assert.ok(startTrial(save, NOON + 9 * hours).ok, 'the second one after the first is over');
  });

  test('扫荡卡: one level with three stars, once, without stamina and without the member card', () => {
    const save = finish(saves.defaultSave(), 'hawker'), level = data.STAGES.hawker.levels[11], random = seededRandom(3);
    dailyOf.staminaState(save, data, NOON);
    save.stamina = { have: 0, at: NOON };
    save.stars[level.id] = 3;
    assert.equal(passOf.sweep(save, data, NOON, random, level, 1, true).ok, false, 'no card');
    save.sweeps = 2;
    const coins = save.coins, res = passOf.sweep(save, data, NOON, random, level, 1, true);
    assert.deepEqual([res.ok, res.times, save.sweeps, save.stamina.have, save.coins - coins], [true, 1, 1, 0, res.coins]);
    save.stars[level.id] = 2;
    assert.deepEqual([passOf.sweep(save, data, NOON, random, level, 1, true).ok, save.sweeps], [false, 1]);
  });

  test('礼包码: what it gave and that it was taken are kept in the save', () => {
    const save = midSave(), storage = memory(), store = saves.createStore(storage);
    assert.ok(codesOf.redeem(save, data, NOON, seededRandom(5), CODE).ok);
    store.save(save);
    const again = saves.createStore(storage).load();
    assert.deepEqual(again, save, 'read back as it was written: nothing of the pack is lost');
    assert.deepEqual([again.seen['code:tester1'], again.settings.unlockAll, again.gems, heroOf.heroLevel(again).level, again.stock.neon], [true, true, 15 + PACK.gems, PACK.level, PACK.stock.neon]);
    assert.deepEqual(codesOf.redeem(again, data, NOON + DAY, seededRandom(5), CODE), { ok: false, reason: 'used' }, 'also after the game was closed');
  });

  test('礼包码: a 头家 above level 60 stays where he is; 全部解锁 that was on is not named again', () => {
    const save = midSave();
    save.hero.xp = xpFor(77) + 31;
    save.settings.unlockAll = true;
    const res = codesOf.redeem(save, data, NOON, seededRandom(5), CODE);
    assert.deepEqual([res.ok, res.level, res.unlocked, save.hero.xp, heroOf.heroLevel(save).level, save.settings.unlockAll], [true, undefined, undefined, xpFor(77) + 31, 77, true]);
    const exact = midSave();
    exact.hero.xp = xpFor(PACK.level);
    assert.deepEqual([codesOf.redeem(exact, data, NOON, seededRandom(5), CODE).level, exact.hero.xp], [undefined, xpFor(PACK.level)]);
  });

  test('礼包码: a brand-new player can take it at once, and every page still has its numbers', () => {
    for (const who of [null, ...heroOf.CHARACTER_ORDER]) for (const seed of [1, 2, 3]) {
      const save = saves.defaultSave(), random = seededRandom(seed);
      if (who) heroOf.choose(save, who);
      const full = dailyOf.staminaState(save, data, NOON).have;        // by his 精力
      const res = codesOf.redeem(save, data, NOON, random, CODE);
      assert.deepEqual([res.ok, res.level, res.unlocked, save.gems, heroOf.freePoints(save)], [true, { from: 1, to: PACK.level }, true, PACK.gems, (PACK.level - 1) * heroOf.POINTS_PER_LEVEL]);
      assert.equal(dailyOf.staminaState(save, data, NOON).have, full + PACK.stamina);
      // what the pages read
      save.coins = 1e9;             // what the last levels of a skill cost besides the shards
      for (const id of SKILL_ORDER) assert.ok(collection.skillInfo(save, id).ready && collection.upgradeSkill(save, id).ok, id);
      for (const id of collection.openIngredients(save, data)) assert.ok(collection.materialInfo(save, id).cards >= 0);
      for (const slot of Object.keys(LOOK_SLOTS)) {
        const gear = heroOf.gearState(save, slot);
        assert.ok(gear.have >= PACK.pieces && gear.next.ready && heroOf.raiseGear(save, slot).ok && LOOK_SLOTS[slot] && collection.worn(save, slot), slot);
      }
      assert.ok(Object.values(heroOf.attributes(save, data)).every(({ total }) => total >= 4 && total <= heroOf.ATTR_MAX));
      assert.ok(dailyOf.dailyState(save, data, NOON).tasks.length && gemsOf.gemGoods(save, data).every(({ open }) => open) && collection.bagSize(save, data) && collection.bagCost(save, 1, data) > 0);
      assert.deepEqual([businessOf.shopsOpen(save, data), staffOf.freeStaff(save).length >= PACK.staff.length], [venues, true], 'every venue trades, and there are hands for them');
      // what it brought is enough to take one skill, one ingredient and one piece of gear to the top
      for (let i = 0; i < 80 && collection.skillInfo(save, 'freeze').ready; i++) collection.upgradeSkill(save, 'freeze');
      assert.equal(collection.skillInfo(save, 'freeze').need, null);
      for (let i = 0; i < 5 && collection.materialInfo(save, everyFood[0]).ready; i++) assert.ok(collection.craft(save, everyFood[0]).ok);
      assert.equal(collection.materialInfo(save, everyFood[0]).need, null);
      assert.ok(unlocksOf.takePresents(save, data, NOON, random).length > 0 && unlocksOf.takePresents(save, data, NOON, random).length === 0, 'what it opened brings its presents once, as with the switch');
      // the switch can be turned off again: the save is as sound as before, with what it was given
      save.settings.unlockAll = false;
      assert.deepEqual([saves.isUnlocked(save, stage.levels[0].id, data), saves.isUnlocked(save, stage.levels[1].id, data), collection.openSkills(save, data), heroOf.heroLevel(save).level], [true, false, [], PACK.level]);
      const storage = memory();
      saves.createStore(storage).save(save);
      assert.deepEqual(saves.createStore(storage).load(), save);
    }
  });

  test('礼包码: the table names things the game has, and the code itself is not written in the game', () => {
    const packs = codesOf.codePacks(), fs = require('node:fs'), source = fs.readFileSync(path.join(__dirname, '..', 'src', 'game', 'codes.js'), 'utf8');
    assert.equal(new Set(packs.map(({ id }) => id)).size, packs.length, 'every code has an id of its own');
    for (const pack of packs) {
      assert.ok(Object.keys(pack.pieces ?? {}).every((slot) => LOOK_SLOTS[slot]) && Object.keys(pack.stock ?? {}).every((id) => staffOf.MATERIALS[id]), pack.id);
      assert.ok((pack.heroLevel ?? 1) <= heroOf.MAX_LEVEL && !('coins' in (pack.reward ?? {})), `${pack.id}: coins stand beside the reward table, as a plain number`);
    }
    assert.equal(codesOf.hashOf(codesOf.normalize(CODE)).length > 8 && /^[0-9a-z]+$/.test(codesOf.hashOf(CODE)), true);
    assert.equal(new RegExp(CODE, 'i').test(source) || /888\s*888/.test(source), false, 'only its hash');
  });

  test('礼包码: a long list of gifts is shown as few lines, each kind and thing once, the counts added up', () => {
    const lines = codesOf.mergeGifts([
      { kind: 'shards', skill: 'tea', count: 2 }, { kind: 'coins', amount: 40, size: 0 }, { kind: 'card', ingredient: 'egg', count: 1 }, { kind: 'stamina', count: 30 },
      { kind: 'pieces', slot: 'wok', count: 3 }, { kind: 'coins', amount: 388, size: 2 }, { kind: 'pieces', slot: 'wok', count: 10, whole: 'enamel' }, { kind: 'look', look: 'apron' },
      { kind: 'shards', skill: 'freeze', count: 4 }, { kind: 'shards', skill: 'tea', count: 3 }, { kind: 'gems', count: 5 }, { kind: 'stock', id: 'tile', count: 1 }, { kind: 'card', ingredient: 'egg', count: 2 },
    ]);
    assert.deepEqual(lines, [
      { kind: 'gems', count: 5 }, { kind: 'coins', amount: 428 }, { kind: 'stamina', count: 30 }, { kind: 'shards', skill: 'tea', count: 5 }, { kind: 'shards', skill: 'freeze', count: 4 },
      { kind: 'pieces', slot: 'wok', count: 13 }, { kind: 'stock', id: 'tile', count: 1 }, { kind: 'card', ingredient: 'egg', count: 3 }, { kind: 'look', look: 'apron' },
    ]);
    assert.deepEqual(codesOf.mergeGifts([...everyFood.slice(0, 8).map((ingredient) => ({ kind: 'card', ingredient, count: 2 })), { kind: 'staff', grade: 4, count: 1 }, { kind: 'staff', grade: 4, count: 1 }, { kind: 'staff', grade: 0, count: 1 }]),
      [{ kind: 'staff', grade: 4, count: 2 }, { kind: 'staff', grade: 0, count: 1 }, { kind: 'cards', count: 16 }], 'cards of many ingredients are one line, staff one line a grade');
    const save = midSave(), gifts = codesOf.redeem(save, data, NOON, seededRandom(5), CODE).gifts, merged = codesOf.mergeGifts(gifts);
    assert.ok(merged.length < 34 && new Set(merged.map((gift) => JSON.stringify([gift.kind, gift.skill ?? gift.slot ?? gift.id ?? gift.ingredient ?? gift.look ?? gift.grade]))).size === merged.length);
    assert.equal(sum(merged, 'coins') + sum(merged, 'shards') + sum(merged, 'pieces') + sum(merged, 'cards'), sum(gifts, 'coins') + sum(gifts, 'shards') + sum(gifts, 'pieces') + sum(gifts, 'card'));
    assert.equal(gifts.length, 3 + SKILL_ORDER.length + everyFood.length + 2 + Object.keys(PACK.stock).length + PACK.staff.length, 'the gifts themselves stay as they were booked');
  });

  test('礼包码: the home page takes it through life.js, and the save is stored only when something was given', () => {
    const save = midSave();
    let kept = 0;
    const { callbacks } = lifeOf.createLife({ data, getSave: () => save, keep: () => { kept++; }, random: seededRandom(5) });
    assert.deepEqual([callbacks.redeemCode('nothing').reason, callbacks.redeemCode('').reason, kept], ['unknown', 'empty', 0]);
    const res = callbacks.redeemCode(' vip-888 888 ');
    assert.deepEqual([res.ok, res.level.to, kept, heroOf.heroLevel(save).level], [true, PACK.level, 1, PACK.level]);
    assert.deepEqual([callbacks.redeemCode(CODE).reason, kept], ['used', 1]);
  });
}

function shopTests() {
  test('a finished venue trades: coins by the hour until the till is full, nothing is lost by collecting', () => {
    const save = saves.defaultSave();
    assert.deepEqual(businessOf.openShops(save, data, NOON), []);
    // the first shop opens after 1-25, no sooner
    for (const level of data.STAGES.hawker.levels.slice(0, 24)) save.stars[level.id] = 3;
    assert.deepEqual(businessOf.openShops(save, data, NOON), []);
    assert.equal(businessOf.shopState(save, 'hawker', NOON), null);
    save.stars['hawker-25'] = 1;
    // every other one when its venue is done
    for (const level of data.STAGES.kopitiam.levels.slice(0, 60)) save.stars[level.id] = 3;
    assert.deepEqual(businessOf.openShops(save, data, NOON), ['hawker']);
    // a first 学徒 minds it; no materials are given
    assert.deepEqual([save.staff.list.length, save.staff.posts.hawker.length, save.stock], [1, 1, {}]);
    assert.deepEqual(businessOf.openShops(save, data, NOON + HOUR), []);
    const { hour, hours } = businessOf.shopState(save, 'hawker', NOON);
    assert.equal(businessOf.shopState(save, 'kopitiam', NOON), null);
    assert.equal(businessOf.collect(save, 'hawker', NOON).reason, 'empty');
    let got = 0;
    for (let minutes = 7; minutes <= 420; minutes += 7) { const res = businessOf.collect(save, 'hawker', NOON + minutes * 60000); if (res.ok) got += res.coins; }
    assert.ok(Math.abs(got - 7 * hour) <= 1 && save.coins === got, `${got} of ${7 * hour}`);
    const late = businessOf.shopState(save, 'hawker', NOON + 9 * DAY);
    assert.deepEqual([late.till, late.full, late.fullIn], [hour * hours, true, 0]);
  });

  // staff of a grade, minding nothing
  const hired = (save, grade, perk = 'keeper', face = 0) => { const one = { id: save.staff.next++, grade, perk, face, attr: 'charm' }; save.staff.list.push(one); return one; };
  const stocked = (save, count = 999) => { for (const id of staffOf.MATERIAL_IDS) save.stock[id] = count; };

  test('buildings go up for coins, with the 头家 and with staff; what is in the till stays', () => {
    const save = finish(saveAt(1), 'hawker', 1);
    businessOf.openShops(save, data, NOON);
    save.coins = 1e9;
    assert.deepEqual(businessOf.improveShop(save, 'hawker', NOON), { ok: false, reason: 'hero', level: 5 });
    save.hero.xp = xpFor(100);
    stocked(save, 10);
    const { till } = businessOf.shopState(save, 'hawker', NOON + 3 * HOUR);
    assert.ok(businessOf.improveShop(save, 'hawker', NOON + 3 * HOUR).ok);
    assert.deepEqual([save.stock, save.shops.hawker.fit], [{ brick: 10, wood: 10, tile: 10, neon: 10 }, fitOf.freshFit()], 'materials are for the 装修');
    near(businessOf.shopState(save, 'hawker', NOON + 3 * HOUR).till, till, 1);
    stocked(save);
    let before = 0;
    while (businessOf.shopState(save, 'hawker', NOON).next) {
      const { next, level, staff } = businessOf.shopState(save, 'hawker', NOON);
      assert.ok(next.cost > before && next.hour > businessOf.shopState(save, 'hawker', NOON).hour);
      before = next.cost;
      // into a level with one more seat only with every seat taken
      if (!next.staff.ok) {
        assert.ok(next.seat && [6, 11, 16].includes(level + 1), `level ${level + 1}`);
        assert.deepEqual(businessOf.improveShop(save, 'hawker', NOON), { ok: false, reason: 'staff', need: staff.seats });
        assert.ok(staffOf.post(save, 'hawker', hired(save, 0, 'keeper', 1 + level / 5).id, level).ok);
      }
      assert.ok(businessOf.improveShop(save, 'hawker', NOON).ok);
    }
    assert.equal(save.shops.hawker.lv, businessOf.SHOP_MAX);
    assert.deepEqual([businessOf.shopState(save, 'hawker', NOON).staff.seats, save.staff.posts.hawker.length], [4, 3]);
    // all shops at their top, four 名厨 in each, never earn more in a day than forty-five times the third star of the last level (about thirty rounds of it)
    for (const id of data.STAGE_ORDER) { finish(save, id, 1); save.shops[id] = { lv: businessOf.SHOP_MAX, at: NOON }; save.staff.posts[id] = [0, 1, 2, 3].map(() => hired(save, 3).id); }
    const day = data.STAGE_ORDER.reduce((sum, id) => sum + businessOf.shopState(save, id, NOON).hour * 24, 0), last = data.STAGES[data.STAGE_ORDER.at(-1)].levels.at(-1);
    assert.ok(day < 45 * last.stars[2], `${day} coins a day, ${last.stars[2]} for the last level`);
  });

  test('talents: one for each of the four, small, raised with coins once the 头家 has the level', () => {
    const { TALENT, TALENT_STEPS } = balance, { CHARACTER_ORDER } = heroOf;
    assert.equal(heroOf.talentState(saveAt(1)), null, 'nobody chosen: no talent');
    const keys = new Set();
    for (const who of CHARACTER_ORDER) {
      const save = saveAt(1);
      heroOf.choose(save, who);
      const plain = heroOf.heroEffects(save, data), first = heroOf.talentState(save);
      keys.add(first.key);
      assert.deepEqual([first.level, first.max, first.by], [1, 5, TALENT[first.key][0]], who);
      // it reaches the level beside the attributes
      const stageId = data.STAGE_ORDER[0], bare = saves.computeLoadout(save, stageId, data), loadout = heroOf.addHero(saves.computeLoadout(save, stageId, data), save, data);
      const expected = { quick: [loadout.cookMul, bare.cookMul * (1 - plain.quick) * (1 - first.by)], tip: [loadout.tipMul, bare.tipMul * (1 + plain.tip) * (1 + first.by)],
        wait: [loadout.patienceMul, bare.patienceMul * (1 + plain.wait) * (1 + first.by)], heat: [loadout.heatMul, 1 + first.by] }[first.key];
      assert.ok(Math.abs(expected[0] - expected[1]) < 1e-9, `${who}: ${expected}`);
      if (first.key !== 'heat') assert.equal(loadout.heatMul, 1, who);
      // the next level: the 头家 must have the level, then the coins
      assert.deepEqual(heroOf.raiseTalent(save), { ok: false, reason: 'hero', need: TALENT_STEPS[1].hero });
      save.hero.xp = saveAt(100).hero.xp;
      save.coins = TALENT_STEPS[1].cost - 1;
      assert.deepEqual(heroOf.raiseTalent(save), { ok: false, reason: 'coins', missing: 1 });
      assert.equal(heroOf.talentReady(save), false);
      save.coins = TALENT_STEPS.slice(1).reduce((sum, step) => sum + step.cost, 0);
      for (let level = 2; level <= 5; level++) assert.deepEqual(heroOf.raiseTalent(save), { ok: true, level, price: TALENT_STEPS[level - 1].cost });
      assert.equal(save.coins, 0);
      const top = heroOf.talentState(save);
      assert.deepEqual([top.level, top.by, top.next], [5, TALENT[top.key][4], null]);
      assert.equal(heroOf.raiseTalent(save).reason, 'max');
      assert.ok(top.by <= 0.18 && top.by > first.by, 'small, and more than at the start');
      // kept by the save, and never past the top
      const items = new Map(), storage = { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => { items.set(key, String(value)); }, removeItem: (key) => { items.delete(key); } };
      const store = saves.createStore(storage);
      store.save(save);
      assert.equal(store.load().hero.talent, 5);
      store.save({ ...save, hero: { ...save.hero, talent: 99 } });
      assert.equal(saves.createStore(storage).load().hero.talent, 5);
    }
    assert.equal(keys.size, 4, 'four different talents');
    // the fastest cook there can be still keeps to the floor of the cooking time
    const fast = saveAt(100, { agility: 90 });
    heroOf.choose(fast, 'chen');
    fast.hero.talent = 5;
    const stageId = data.STAGE_ORDER.at(-1);
    for (const upgrade of data.UPGRADES[stageId]) fast.upgrades[stageId] = { ...fast.upgrades[stageId], [upgrade.id]: upgrade.levels.length };
    assert.ok(heroOf.addHero(saves.computeLoadout(fast, stageId, data), fast, data).cookMul >= balance.COOK_FLOOR - 1e-9);
  });

  test('staff: 推荐阵容 puts the best free people on every seat, nobody twice, and leaves the other venues alone', () => {
    const save = saves.createStore(null).load(), add = (grade, face) => staffOf.recruit(save, { grade, perk: 'keeper', face });
    assert.equal(staffOf.arrange(save, 'hawker', 11).reason, 'nobody');
    const low = add(0, 1), top = add(3, 2), same = add(3, 2), other = add(2, 4), away = add(4, 5);
    assert.ok(staffOf.post(save, 'kopitiam', away.id, 1).ok && staffOf.post(save, 'hawker', low.id, 11).ok);
    assert.ok(staffOf.arrange(save, 'hawker', 11).ok);
    assert.deepEqual([...save.staff.posts.hawker].sort((a, b) => a - b), [low.id, top.id, other.id]);
    assert.deepEqual(save.staff.posts.kopitiam, [away.id]);
    assert.equal(staffOf.whereabouts(save, same.id), null);
    assert.equal(staffOf.arrange(save, 'hawker', 11).reason, 'best');
    const better = add(3, 7); assert.ok(staffOf.arrange(save, 'hawker', 11).ok && save.staff.posts.hawker.includes(better.id) && !save.staff.posts.hawker.includes(low.id));
  });

  test('staff: a change of the team empties the till first, nobody is paid for hours he did not stand there', () => {
    // nine hours with the 学徒 who came with the shop (the till holds 8 + 1 hours), then the best there is steps in
    const start = () => { const save = finish(saveAt(1), 'hawker', 1); businessOf.openShops(save, data, Date.now()); save.skip = 9 * HOUR; return save; };
    const lifeFor = (save) => lifeOf.createLife({ data, getSave: () => save, keep: () => {} }).callbacks;
    {
      const save = start(), on = lifeFor(save), trainee = save.staff.posts.hawker[0], chef = hired(save, 4), earned = businessOf.shopState(save, 'hawker', on.now()).till, coins = save.coins;
      assert.ok(earned > 0);
      // swapping the two pays out what the 学徒 earned, not nine hours at the rate of the 厨神
      assert.equal(on.unpostStaff(trainee).coins, earned);
      assert.ok(on.postStaff('hawker', chef.id).ok);
      assert.deepEqual([save.coins, businessOf.shopState(save, 'hawker', on.now()).till, on.collectShop('hawker').reason], [coins + earned, 0, 'empty']);
      // and from now on the hours count with the new team
      save.skip += 2 * HOUR;
      near(businessOf.shopState(save, 'hawker', on.now()).till, 2 * Math.round(businessOf.SHOPS.hawker.hour * 1.24), 2);
    }
    {
      // taking somebody out loses nothing either
      const save = start(), on = lifeFor(save), earned = businessOf.shopState(save, 'hawker', on.now()).till, coins = save.coins;
      assert.ok(on.unpostStaff(save.staff.posts.hawker[0]).ok);
      assert.equal(save.coins, coins + earned);
      // a change that does not happen pays nothing out
      assert.deepEqual([on.unpostStaff(99).ok, on.postStaff('kopitiam', 1).ok, save.coins], [false, false, coins + earned]);
    }
    // a damaged save: grades are whole numbers, staff never add agility, and only one of the four counts as chosen
    const items = new Map(), storage = { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => { items.set(key, String(value)); }, removeItem: (key) => { items.delete(key); } };
    items.set('towkay.save.v2', JSON.stringify({ v: 1, hero: { who: 'constructor', xp: 5 }, staff: { next: 3, list: [{ id: 1, grade: 2.5, perk: 'keeper', face: 1, attr: 'agility' }], posts: { hawker: [1] }, jobs: [] } }));
    const odd = saves.createStore(storage).load();
    assert.deepEqual([odd.hero.who, odd.staff.list[0].grade, odd.staff.list[0].attr], [null, 2, 'craft']);
  });

  // The twelve 厨神: each has a gift of his own that works as soon as he is in the house; two of the same person count once.
  test('厨神: eighteen gifts, one each; what is not S has none, and the same person twice counts once', () => {
    const { LEGENDS, legendOf, legendPowers } = staffOf, { LEGEND } = balance, save = saveAt(1);
    assert.deepEqual([LEGENDS.length, new Set(LEGENDS.map(({ key }) => key)).size, new Set(LEGENDS.map(({ title }) => title)).size], [18, 18, 18]);
    assert.deepEqual(LEGENDS.flatMap(({ key, higher }) => [key, ...(higher ? [higher.key] : [])]).sort(), Object.keys(LEGEND).sort());
    assert.ok(!Object.keys(LEGEND).some((key) => ['quick', 'cook', 'speed'].includes(key)), 'nothing of it is about speed');
    for (const grade of [0, 1, 2, 3]) for (let face = 0; face < 12; face++) staffOf.recruit(save, { grade, perk: 'keeper', face });
    assert.ok(Object.values(legendPowers(save)).every((by) => by === 0) && legendOf(save.staff.list[0]) === null);
    for (let face = 0; face < 12; face++) for (const twice of [0, 1]) {
      staffOf.recruit(save, { grade: 4, perk: 'runner', face });
      const { key } = LEGENDS[face], own = legendOf({ grade: 4, face });
      assert.deepEqual([own.key, own.by, legendPowers(save)[key]], [key, LEGEND[key][0], LEGEND[key][0]], `${key} ${twice}`);
      assert.ok(/[\u3400-\u9fff]/.test(own.line) && !/undefined|NaN/.test(own.line), own.line);
    }
    // a grade above S would take the next number of the list, or keep the last one there is
    assert.equal(legendOf({ grade: 5, face: 0 }).by, LEGEND.perfect.at(-1));
  });
  test('厨神: in a level the heat stays right longer, one burnt dish comes back, the dearest dish sells for more', () => {
    const stageId = data.STAGE_ORDER[0], bare = saveAt(1), save = saveAt(1), { LEGEND } = balance;
    const loadoutOf = (one) => heroOf.addHero(saves.computeLoadout(one, stageId, data), one, data);
    const before = loadoutOf(bare);
    assert.deepEqual([before.perfectMul, before.bestMul, before.rescue], [1, 1, 0]);
    for (let face = 0; face < 12; face++) staffOf.recruit(save, { grade: 4, perk: 'keeper', face });
    const loadout = loadoutOf(save);
    near(loadout.perfectMul, 1 + LEGEND.perfect[0], 1e-9); near(loadout.bestMul, 1 + LEGEND.best[0], 1e-9);
    near(loadout.patienceMul / before.patienceMul, 1 + LEGEND.wait[0], 1e-9); near(loadout.tipMul / before.tipMul, 1 + LEGEND.tip[0], 1e-9);
    near(loadout.twice - before.twice, LEGEND.twice[0], 1e-9);
    assert.deepEqual([loadout.rescue, loadout.cookMul, loadout.priceMul], [LEGEND.rescue[0], before.cookMul, before.priceMul]);
    // a dish left on the fire: how long it is 「刚刚好」, and what becomes of it
    const leave = (extra) => {
      const run = start({ customers: 1, arrive: [1, 1], recipes: ['ckt'], modChance: 0, patience: 300 }, { loadout: extra });
      run.untilEvent('customerArrive', 1);
      run.cook(CKT);
      const from = run.state.time, slot = run.wok();
      let right = 0;
      while (run.of('burn').length === 0) { if (slot.state === 'done' && slot.perfect) right += DT; run.tick(); }
      return { right, whole: run.state.time - from, rescued: run.of('rescue').length };
    };
    const { perfectWindow, doneWindow } = data.STATIONS.wok, plain = leave({}), long = leave({ perfectMul: 1.15 }), saved = leave({ rescue: 1 });
    near(plain.right, perfectWindow, 0.1); near(long.right, perfectWindow * 1.15, 0.1); near(saved.right, perfectWindow * 2, 0.2);
    near(plain.whole, doneWindow, 0.1); near(long.whole, doneWindow, 0.1); near(saved.whole, doneWindow * 2, 0.2);
    assert.deepEqual([plain.rescued, saved.rescued], [0, 1], 'once a level, the next one burns');
    // 龙王: only the dearest dish of the level
    const takes = (first, other) => {       // the one customer orders the first of them
      const run = start({ recipes: [first, other] }, { loadout: { bestMul: 1.1 } }), { amount, tip } = run.serveOne();
      assert.equal(run.of('customerArrive')[0].customer.items[0].key, first);
      return round1(amount - (tip ?? 0));
    };
    assert.ok(data.RECIPES.ohchien.price > data.RECIPES.ckt.price);
    assert.deepEqual([takes('ckt', 'ohchien'), takes('ohchien', 'ckt')], [data.RECIPES.ckt.price, round1(data.RECIPES.ohchien.price * 1.1)]);
  });
  test('厨神: outside the kitchen: every till, experience, 不打烊, and letters by the day and the week', () => {
    const { LEGEND } = balance, only = (face) => { const save = finish(saveAt(1), 'hawker', 1); businessOf.openShops(save, data, NOON); save.staff.posts = {}; staffOf.recruit(save, { grade: 4, perk: 'buyer', face }); return save; };
    const faceOf = (key) => staffOf.LEGENDS.findIndex((one) => one.key === key), shop = (save) => businessOf.shopState(save, 'hawker', NOON), plain = shop(only(faceOf('tip')));
    assert.equal(shop(only(faceOf('income'))).hour, Math.round(plain.plain * (1 + LEGEND.income[0])));
    assert.equal(shop(only(faceOf('hours'))).hours, plain.hours + LEGEND.hours[0]);
    const run = { stars: 3, first: true };
    assert.deepEqual([heroOf.levelXp(only(faceOf('tip')), run), heroOf.levelXp(only(faceOf('xp')), run)], [heroOf.playXp(run), Math.round(heroOf.playXp(run) * (1 + LEGEND.xp[0]))]);
    const night = (save) => collection.applyEndless(save, 'hawker', { money: 1000, served: 40 }).coins;
    near(night(only(faceOf('endless'))) / night(only(faceOf('tip'))), 1 + LEGEND.endless[0], 0.01);
    // the letters: the day he comes, then one a day and one a week
    const send = only(faceOf('stamina')), weekly = only(faceOf('nest')), DAY_MS = 86400000, kinds = (save, now, id) => mailOf.mailState(save, data, now).letters.filter((letter) => letter.id === id).length;
    assert.deepEqual([kinds(send, NOON, 'stamina'), kinds(send, NOON + 60000, 'stamina'), kinds(send, NOON + DAY_MS, 'stamina')], [1, 1, 2]);
    assert.deepEqual([kinds(weekly, NOON, 'nest'), kinds(weekly, NOON + 7 * DAY_MS, 'nest'), kinds(weekly, NOON + 7 * DAY_MS + 60000, 'nest')], [1, 2, 2]);
    const nests = weekly.stock.nest ?? 0, took = mailOf.takeMail(weekly, data, NOON + 7 * DAY_MS);
    assert.deepEqual([took.nest, weekly.stock.nest], [2 * LEGEND.nest[0], nests + 2 * LEGEND.nest[0]]);
    // a letter with nothing but 燕窝 in it is still there after the page was closed
    const items = new Map(), storage = { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => { items.set(key, String(value)); }, removeItem: (key) => { items.delete(key); } };
    const box = only(faceOf('nest')), store = saves.createStore(storage); mailOf.mailState(box, data, NOON); store.save(box);
    const back = store.load();
    assert.deepEqual([back.mail.box, back.staff.sent], [box.mail.box, box.staff.sent]);
    // an old save knows of no letters yet
    items.clear(); delete box.staff.sent; store.save(box);
    assert.deepEqual(store.load().staff.sent, { day: '', week: '' });
  });

  test('staff: what they add where they mind a shop; ten of a grade, then six with some of the same person, make one of the next', () => {
    assert.deepEqual(staffOf.GRADES.map(({ income }) => income), [0.01, 0.02, 0.04, 0.1, 0.24, 0.35]);      // the owner's own numbers, and an SS
    const save = finish(saveAt(1), 'hawker', 1), random = seededRandom(5);
    businessOf.openShops(save, data, NOON);
    const plain = businessOf.shopState(save, 'hawker', NOON);
    assert.deepEqual([plain.hour, plain.plain, plain.hours], [Math.round(plain.plain * 1.02), businessOf.SHOPS.hawker.hour, 10]);      // Ah Boy, the 帮厨 who came with it, keeps the till
    // one seat at first: nobody else gets in
    const chef = hired(save, 4, 'buyer'), charm = heroOf.attributes(save, data).charm.gearAll;
    assert.equal(staffOf.post(save, 'hawker', chef.id, 1).reason, 'seats');
    assert.ok(staffOf.unpost(save, save.staff.posts.hawker[0]).ok && staffOf.post(save, 'hawker', chef.id, 1).ok);
    assert.equal(businessOf.shopState(save, 'hawker', NOON).hour, Math.round(plain.plain * 1.24));
    assert.deepEqual([staffOf.staffPoints(save), staffOf.buyerLuck(save)], [{ charm: 3 }, 0.3]);
    // his points count as gear does: never speed, and inside the limit of the gear
    assert.equal(heroOf.attributes(save, data).charm.gearAll, charm + 3);
    assert.ok(!staffOf.STAFF_ATTRS.includes('agility'));
    assert.equal(staffOf.post(save, 'hawker', chef.id, 1).reason, 'busy');
    // ten free 学徒 are one 帮厨; the one who minds a shop is not taken, and nobody goes unasked
    const { MERGE } = staffOf, free = (grade) => staffOf.freeStaff(save).filter((one) => one.grade === grade).length;
    for (let i = free(0); i < 9; i++) hired(save, 0, 'runner');
    assert.deepEqual([staffOf.mergeable(save), staffOf.merge(save, 0).reason], [[], 'few']);
    hired(save, 0, 'runner');
    assert.deepEqual(staffOf.mergeable(save), [0]);
    const before = save.staff.list.length, { one } = staffOf.merge(save, 0);
    assert.deepEqual([one.grade, save.staff.list.length, staffOf.merge(save, 0).ok], [1, before - 9, false]);
    // A and S: himself, one or two of the same person, and others to make six; 燕窝 besides; nothing comes after S
    assert.deepEqual([MERGE.people, MERGE.same, MERGE.nest], [[10, 10, 6, 6], [0, 0, 2, 3], [0, 0, 5, 5]]);
    const person = (grade, face) => staffOf.recruit(save, { grade, perk: 'keeper', face });
    for (const grade of [2, 3]) {
      const alike = MERGE.same[grade], step = () => staffOf.mergeState(save)[grade], left = () => staffOf.freeStaff(save).filter((one) => one.grade === grade);
      save.staff.list = save.staff.list.filter((one) => one.grade !== grade);
      for (let face = 0; face < 6; face++) person(grade, face);
      save.stock.nest = 5;
      assert.deepEqual([step().have, step().same, step().ready, staffOf.merge(save, grade).reason], [6, { have: 1, need: alike }, false, 'same']);      // six, but no two of one person
      for (let i = 1; i < alike; i++) person(grade, 3);
      person(grade, 5);
      save.stock.nest = 4;
      assert.deepEqual([staffOf.merge(save, grade).reason, staffOf.mergeable(save).includes(grade)], ['nest', false]);
      save.stock.nest = 5; save.coins = step().coins - 1;
      assert.deepEqual([staffOf.merge(save, grade), staffOf.mergeable(save).includes(grade)], [{ ok: false, reason: 'coins', missing: 1 }, false]);
      save.coins = 1e6;
      assert.ok(staffOf.mergeable(save).includes(grade));
      assert.equal(staffOf.merge(save, grade, 1).reason, 'same');          // there is only one of that person
      // the others: those there are fewest of go first, unless somebody else was picked
      const own = staffOf.party(save, grade, 3), wish = own.pool.at(-1), picked = staffOf.party(save, grade, 3, [wish.id]);
      assert.deepEqual([own.alike.map(({ face }) => face), own.any.length, new Set([...own.alike, ...own.any]).size], [Array(alike).fill(3), 6 - alike, 6]);
      assert.ok(own.any.every(({ face }) => face !== 3) && picked.any.includes(wish) && picked.any.length === own.any.length);
      const had = left().length, { one } = staffOf.merge(save, grade, 3, [wish.id]);
      assert.deepEqual([one.grade, one.face, save.stock.nest, left().length, left().includes(wish)], [grade + 1, 3, 0, had - 6, false]);
    }
    assert.equal(staffOf.merge(save, 4).ok, false);
    // 小丑卡: for one of the six that make a 厨神, whoever is missing, one each time; never for the one who rises, and not for a 名厨
    assert.deepEqual(MERGE.joker, [null, null, null, 'jokerA']);
    const chefs = (faces) => { save.staff.list = save.staff.list.filter((one) => one.grade !== 3); faces.forEach((face) => person(3, face)); save.stock.nest = 5; save.stock.jokerA = 2; };
    const best = () => staffOf.mergeState(save)[3];
    chefs([7, 7, 1, 2, 4]);         // one of the same person is missing
    assert.deepEqual([best().have, best().joker, best().ready, staffOf.merge(save, 3, 7).reason], [5, 2, true, 'few']);
    assert.deepEqual([staffOf.party(save, 3, 7).full, staffOf.party(save, 3, 7, [], true).joker, staffOf.party(save, 3, 7, [], true).full, staffOf.merge(save, 3, 1, [], true).reason], [false, 'same', true, 'same']);
    const risen = staffOf.merge(save, 3, 7, [], true);
    assert.deepEqual([risen.one.grade, risen.one.face, save.stock.jokerA, save.stock.nest, free(3)], [4, 7, 1, 0, 0]);
    chefs([7, 7, 7, 2, 4]);         // one of the others is missing
    assert.deepEqual([staffOf.party(save, 3, 7, [], true).joker, best().ready, staffOf.merge(save, 3, 7, [], true).ok, free(3)], ['any', true, true, 0]);
    chefs([7, 1, 2, 4, 5]);         // two are missing: one card is not enough, however many there are
    assert.deepEqual([best().ready, staffOf.merge(save, 3, 7, [], true).reason, save.stock.jokerA], [false, 'same', 2]);
    chefs([7, 7, 7, 1, 2, 4]);      // nobody is missing: it stays with the player unless he plays it, and then one more person does
    assert.deepEqual([staffOf.merge(save, 3, 7, [], true).ok, save.stock.jokerA, free(3)], [true, 1, 1]);
    chefs([7, 7, 1, 2, 4]); save.stock.jokerA = 0;
    assert.deepEqual([best().ready, staffOf.merge(save, 3, 7, [], true).reason], [false, 'joker']);
    save.staff.list = save.staff.list.filter((one) => one.grade !== 2); [7, 1, 2, 4, 5].forEach((face) => person(2, face)); save.stock.jokerA = 2;
    assert.deepEqual([staffOf.mergeState(save)[2].joker, staffOf.merge(save, 2, 7, [], true).reason], [null, 'joker']);
    // hiring: as many as there are coins for, ten are a tenth cheaper, and the house has room for so many
    const bag = 200, price = staffOf.hireCost(bag, 1);
    save.coins = price * 14 + 10;
    assert.equal(staffOf.hire(save, bag, random, 10).list.length, 10);
    for (let i = 0; i < 5; i++) assert.ok(staffOf.hire(save, bag, random).ok);
    assert.deepEqual([save.coins, staffOf.hire(save, bag, random).reason], [10, 'coins']);
    save.coins = 1e9;
    while (staffOf.hire(save, bag, random).ok);
    assert.deepEqual([save.staff.list.length, staffOf.hire(save, bag, random).reason], [staffOf.HIRE.most, 'full']);
    for (const how of ['coins', 'gems']) near(staffOf.HIRE[how].odds.reduce((sum, odds) => sum + odds, 0), 100, 1e-9);
  });

  test('two ways to hire: coins bring nobody above B, 钻石 up to an S; 300 each, 2700 for ten; the 30th without an S is one, the 200th brings clothes', () => {
    const save = finish(saveAt(1), 'hawker', 1), random = seededRandom(77), grades = { coins: new Set(), gems: new Set() }, { HIRE } = staffOf;
    const life = lifeOf.createLife({ data, getSave: () => save, keep: () => {}, random });
    assert.deepEqual([staffOf.hireCost(200, 1, 'gems'), staffOf.hireCost(9000, 10, 'gems')], [300, 2700]);
    save.gems = 299; save.coins = 1e9;
    assert.deepEqual(life.callbacks.hireStaff(1, 'gems'), { ok: false, reason: 'gems', missing: 1 });
    for (let i = 0; i < 300; i++) { save.staff.list = []; for (const one of life.callbacks.hireStaff(10).list) grades.coins.add(one.grade); }
    assert.deepEqual([Math.max(...grades.coins), save.gems, save.staff.drawn], [2, 299, { star: 0, look: 0 }]);
    save.gems = 1e7; save.kit.gear = {}; save.kit.pieces = {};
    let since = 0, draws = 0, looks = [], most = 0, stars = 0, good = 0;
    for (let i = 0; i < 400; i++) {
      save.staff.list = [];
      const before = save.gems, res = life.callbacks.hireStaff(i % 2 ? 10 : 1, 'gems');
      assert.equal(before - save.gems, i % 2 ? 2700 : 300);
      for (const one of res.list) {
        draws++; since++;
        if (one.kind) { looks.push([draws, one.kind, one.count ?? 0]); if (one.kind !== 'stock') assert.equal(one.whole ?? one.look, 'apron'); continue; }
        grades.gems.add(one.grade);
        if (one.grade === 3) good++;
        if (one.grade === 4) { most = Math.max(most, since); since = 0; stars++; }
      }
    }
    assert.deepEqual([[...grades.gems].sort(), most <= HIRE.gems.sure.star + 1, looks.length], [[1, 2, 3, 4], true, Math.floor(draws / 200)]);
    assert.ok(looks.every(([at], i) => at === (i + 1) * 200), JSON.stringify(looks.slice(0, 5)));
    assert.deepEqual([looks[0], looks[1]], [[200, 'look', 0], [400, 'pieces', 100]]);
    assert.ok(save.kit.gear.outfit >= 1 && save.kit.pieces.outfit >= 100);
    assert.ok(stars / draws > 0.034 && stars / draws < 0.045, `S ${stars} in ${draws}`);
    assert.ok(good / draws > 0.028 && good / draws < 0.052, `A ${good} in ${draws}`);
    // the count goes on where it was, whatever was stored; a save from before it begins at nothing
    const { star, look } = staffOf.sureIn(save);
    assert.deepEqual([star, look], [30 - save.staff.drawn.star, 200 - save.staff.drawn.look]);
    const items = new Map([['towkay.save.v2', JSON.stringify({ v: 1, staff: { next: 1, list: [], drawn: { star: 12, look: 'x' } } })]]);
    assert.deepEqual(saves.createStore({ getItem: (key) => items.get(key) ?? null, setItem: () => {}, removeItem: () => {} }).load().staff.drawn, { star: 12, look: 0 });
  });

  test('nobody minds a venue twice, of whatever grade; a save from before that rule is put right and paid', () => {
    const save = finish(saveAt(1), 'hawker', 1);
    businessOf.openShops(save, data, NOON);
    save.staff.list = []; save.staff.posts = {};
    const [one, twin, other, better] = [[0, 3], [0, 3], [0, 4], [2, 3]].map(([grade, face]) => hired(save, grade, 'keeper', face));
    assert.ok(staffOf.post(save, 'hawker', one.id, 20).ok);
    assert.deepEqual([staffOf.post(save, 'hawker', twin.id, 20).reason, staffOf.post(save, 'hawker', better.id, 20).reason, staffOf.post(save, 'hawker', other.id, 20).ok], ['twin', 'twin', true]);
    assert.deepEqual([staffOf.twinIn(save, 'hawker', 3), staffOf.twinIn(save, 'hawker', 3, one.id), staffOf.twinIn(save, 'hawker', 5)], [true, false, false]);
    assert.ok(staffOf.unpost(save, one.id).ok && staffOf.post(save, 'hawker', better.id, 20).ok, 'in the place of himself: yes');
    save.staff.posts.kopitiam = [];
    save.staff.posts.hawker = [one.id, other.id, better.id, twin.id];
    save.shops.hawker.at = Date.now() - 3 * 3600000;
    const coins = save.coins, life = lifeOf.createLife({ data, getSave: () => save, keep: () => {} });
    save.seen.home = save.seen['gift:delivery'] = true;
    assert.equal(life.begin(save), true);
    assert.deepEqual([save.staff.posts.hawker, staffOf.freeStaff(save).map(({ id }) => id).sort()], [[other.id, better.id], [one.id, twin.id].sort()]);
    assert.ok(save.coins > coins, 'what the four earned is paid');
    assert.equal(staffOf.partTwins(save, 'hawker').ok, false);
  });

  test('招聘券 pay for a draw as soon as there are enough of them for all of it, and count for the sure S', () => {
    const save = finish(saveAt(1), 'hawker', 1), random = seededRandom(5);
    save.coins = 0; save.gems = 0; save.staff.list = [];
    staffOf.addStock(save, 'hire', 11); staffOf.addStock(save, 'hireTop', 9);
    const { star } = save.staff.drawn;
    assert.ok(staffOf.hire(save, 200, random, 10).ok && staffOf.hire(save, 200, random, 1, 'gems').ok);
    assert.deepEqual([staffOf.stockOf(save, 'hire'), staffOf.stockOf(save, 'hireTop'), save.staff.drawn.star === star + 1 || save.staff.list.some(({ grade }) => grade === 4)], [1, 8, true]);
    assert.deepEqual([staffOf.hire(save, 200, random, 10, 'gems').reason, staffOf.hire(save, 200, random, 10).reason, staffOf.stockOf(save, 'hireTop')], ['gems', 'coins', 8], 'a part of a draw they never pay');
  });

  test('materials are found in the levels of a venue, for its own shop, and brought from errands; each errand once a day, a 跑腿 brings more', () => {
    const save = finish(saveAt(1), 'hawker', 1), random = seededRandom(9);
    save.shops = {};
    assert.deepEqual(fitOf.findMaterials(save, 'hawker', random, 500), [], 'nothing before a shop trades');
    businessOf.openShops(save, data, NOON);
    const minding = save.staff.posts.hawker[0];
    save.staff.posts = {}; save.stock = {};      // nobody there who buys well
    const found = fitOf.findMaterials(save, 'hawker', random, 4000), count = found.reduce((sum, one) => sum + one.count, 0);
    assert.deepEqual([found.map(({ id }) => id).sort(), found.every(({ kind, id, count: n }) => kind === 'stock' && save.stock[id] === n)], [['brick', 'neon', 'tile', 'wood'], true]);
    assert.ok(Math.abs(count / 4000 - fitOf.FOUND.chance) < 0.02, `${count} of 4000`);
    // as much of each as the next level of the 装修 asks for, what lies in it already counted
    save.shops.hawker.fit = { lv: 12, in: { brick: 9 }, look: null }; save.stock = {};
    const steps = fitOf.needsOf(13), many = fitOf.findMaterials(save, 'hawker', random, 6000), share = steps.map(({ id, need }) => ((many.find((one) => one.id === id)?.count ?? 0) + (id === 'brick' ? 9 : 0)) / need);
    assert.ok(Math.max(...share) - Math.min(...share) <= 1.01, JSON.stringify([steps, many]));
    save.stock = {}; save.shops.hawker.fit = fitOf.freshFit();
    // errands
    save.staff.posts = { hawker: [minding] };
    const today = staffOf.errandsToday(save, NOON, 1000), runner = { id: save.staff.next++, grade: 2, perk: 'runner', face: 1, attr: 'craft' };
    save.staff.list.push(runner);
    assert.equal(today.length, staffOf.ERRANDS_A_DAY);
    assert.equal(staffOf.sendOut(save, NOON, today[0].id, minding).reason, 'busy');
    assert.ok(staffOf.sendOut(save, NOON, today[0].id, runner.id).ok);
    assert.deepEqual([staffOf.sendOut(save, NOON, today[0].id, runner.id).reason, staffOf.sendOut(save, NOON, today[1].id, runner.id).reason], ['gone', 'busy']);
    assert.equal(staffOf.collectJob(save, NOON + 60000, 0).reason, 'early');
    const had = { coins: save.coins, stock: { ...save.stock } }, back = staffOf.collectJob(save, NOON + today[0].hours * HOUR, 0, 1000);
    assert.ok(back.ok && back.gifts.every(({ count }, i) => count > today[0].gives[i][1] && count <= today[0].gives[i][1] * 1.3 + 5), JSON.stringify(back.gifts));
    assert.ok(save.coins > had.coins || staffOf.MATERIAL_IDS.some((id) => (save.stock[id] ?? 0) > (had.stock[id] ?? 0)) || back.gifts.some(({ what }) => ['shards', 'stamina'].includes(what)));
    assert.equal(staffOf.whereabouts(save, runner.id), null);
    // eight days: every errand comes up three times
    const week = Array.from({ length: 8 }, (_, d) => staffOf.errandsToday(save, NOON + (d + 1) * DAY).map(({ id }) => id)).flat();
    for (const { id } of staffOf.ERRANDS) assert.equal(week.filter((other) => other === id).length, 3, id);
  });

  test('装修: materials go in at any time, coins when a level is done; new looks at 5, 10 and 20, the clothes of the 老板 at 15, and no end', () => {
    const { FIT, SHOP_LOOKS, OWNER_LOOKS, needsOf, coinsFor, hammersFor, fitState, putIn, finishFit, wearShopLook, lookOfShop, looksOf } = fitOf;
    // it opens on the thirtieth day, and each level asks for more than the one before
    const save = finish(saveAt(1), 'hawker', 1);
    assert.equal(fitState(save, 'hawker', NOON), null, 'no shop yet');
    businessOf.openShops(save, data, NOON);
    save.since = '2026-01-01';
    const day = (n) => new Date(2026, 0, n, 12).getTime(), now = day(FIT.from);
    stocked(save); save.coins = 1e9;
    assert.deepEqual([fitState(save, 'hawker', day(FIT.from - 1)).opens, putIn(save, 'hawker', day(FIT.from - 1)), finishFit(save, 'hawker', day(FIT.from - 1)).reason], [FIT.from, { ok: false, reason: 'day', day: FIT.from }, 'day']);
    for (let level = 1; level < 40; level++) for (const [i, { need }] of needsOf(level).entries()) assert.ok(needsOf(level + 1)[i].need >= need && coinsFor('hawker', level + 1) >= coinsFor('hawker', level));
    // a few of one kind: they are in, some steps are done, the level is not
    save.stock = { brick: 3 };
    const put = putIn(save, 'hawker', now);
    assert.deepEqual([put.ok, put.put, save.stock, finishFit(save, 'hawker', now).reason, putIn(save, 'hawker', now).reason], [true, { brick: 3 }, { brick: 0 }, 'stock', 'stock']);
    // all of it, with the coins short: the next levels can be filled already, many of them
    stocked(save); save.coins = 0;
    stocked(save, 1e6);
    let filled = 0;
    while (putIn(save, 'hawker', now).ok) filled++;
    const sums = Array.from({ length: FIT.ahead }, (_, i) => needsOf(i + 1)).flat().reduce((sum, { id, need }) => ({ ...sum, [id]: (sum[id] ?? 0) + need }), {});
    assert.deepEqual([filled, save.shops.hawker.fit.in, putIn(save, 'hawker', now).reason], [FIT.ahead, sums, 'full']);
    assert.deepEqual([fitState(save, 'hawker', now).step, finishFit(save, 'hawker', now)], [5, { ok: false, reason: 'coins', missing: coinsFor('hawker', 1) }]);
    // no level of the 头家 is asked for; what each level brings
    save.coins = 1e12; stocked(save, 1e6);
    const plain = businessOf.shopState(save, 'hawker', NOON).hour, got = [];
    assert.deepEqual([heroOf.heroLevel(save).level, lookOfShop(save, 'hawker')], [1, 'open']);
    save.stock.hammer = 0;
    for (let level = 1; level <= 24; level++) {
      while (!fitState(save, 'hawker', now).full) assert.ok(putIn(save, 'hawker', now).ok);
      // every fifth level asks for 金锤子 as well: one too few and nothing is paid
      const hammers = hammersFor(level);
      if (hammers) {
        save.stock.hammer = hammers - 1; const coins = save.coins;
        assert.deepEqual([fitState(save, 'hawker', now).ready, finishFit(save, 'hawker', now), save.coins], [false, { ok: false, reason: 'hammers', missing: 1 }, coins]);
        save.stock.hammer = hammers;
      } else assert.equal(fitState(save, 'hawker', now).hammers, null);
      const hour = businessOf.shopState(save, 'hawker', NOON).hour, res = finishFit(save, 'hawker', now);
      assert.deepEqual([res.ok, res.level, businessOf.shopState(save, 'hawker', NOON).hour > hour], [true, level, true]);
      if (res.look || res.outfit) got.push([level, res.look ?? res.outfit]);
      assert.equal(save.stock.hammer, 0, 'used up');
      if (res.look) assert.equal(lookOfShop(save, 'hawker'), res.look, 'the new one is put on at once');
    }
    assert.deepEqual(got, [[5, 'grand'], [10, 'rich'], [15, OWNER_LOOKS.hawker], [20, 'royal']]);
    assert.deepEqual([4, 5, 10, 15, 20, 25, 30].map(hammersFor), [0, 2, 4, 6, 10, 12, 14]);
    assert.ok(heroOf.ownsLook(save, OWNER_LOOKS.hawker) && !heroOf.ownsLook(save, OWNER_LOOKS.kopitiam));
    near(businessOf.shopState(save, 'hawker', NOON).hour / plain, (1.02 + 24 * FIT.share + FIT.wear) / 1.02, 0.02);
    // any look he has, also the old ones; kept by the save
    assert.ok(wearShopLook(save, 'hawker', 'grand').ok && !wearShopLook(save, 'kopitiam', 'open').ok && !wearShopLook(save, 'hawker', 'x').ok);
    const items = new Map(), storage = { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => { items.set(key, String(value)); }, removeItem: (key) => { items.delete(key); } }, store = saves.createStore(storage);
    store.save(save);
    const kept = (shops) => [shops.hawker.lv, shops.hawker.fit.lv, shops.hawker.fit.look, Object.entries(shops.hawker.fit.in).filter(([, n]) => n > 0)];
    assert.deepEqual([kept(store.load().shops), lookOfShop(store.load(), 'hawker')], [kept(save.shops), 'grand']);
    // the regular level stays beside it, and a shop from before keeps the look it had
    assert.deepEqual([businessOf.shopState(save, 'hawker', NOON).level, fitOf.readFit(undefined, 12).lv, fitOf.readFit(undefined, 10).lv, looksOf(5), SHOP_LOOKS.length], [1, 5, 0, ['open', 'grand'], 4]);
  });

  const memory = () => { const items = new Map(); return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => { items.set(key, String(value)); }, removeItem: (key) => { items.delete(key); } }; };
  test('金锤子: a big guest leaves one now and then, from the second venue on; a shop at 装修 4 brings the first two', () => {
    const save = finish(saveAt(30), 'hawker', 2), random = seededRandom(5), boss = (id) => data.STAGES[id].levels.find((level) => level.boss), plain = data.STAGES.kopitiam.levels.find((level) => !level.boss);
    assert.deepEqual(fitOf.findHammers(save, boss('kopitiam'), 'kopitiam', random, 500), [], 'no shop yet');
    businessOf.openShops(save, data, NOON); save.stock.hammer = 0;
    assert.deepEqual([fitOf.findHammers(save, plain, 'kopitiam', random, 500), fitOf.findHammers(save, boss('hawker'), 'hawker', random, 500)], [[], []]);
    const [found] = fitOf.findHammers(save, boss('kopitiam'), 'kopitiam', random, 5000);
    assert.deepEqual([found.id, save.stock.hammer], ['hammer', found.count]);
    assert.ok(Math.abs(found.count / 5000 - fitOf.FOUND.hammer) < 0.006, `${found.count}`);
    const present = (id) => unlocksOf.takePresents(save, data, NOON, random).filter((gift) => gift.id === id).reduce((sum, { count }) => sum + count, 0);
    present('hammer'); save.stock.hammer = 0; save.shops.hawker.fit = { lv: 4, in: {}, look: null };
    assert.deepEqual([present('hammer'), present('hammer'), save.stock.hammer], [fitOf.hammersFor(5), 0, 2]);
    // the skills: five 技能卷轴 when the first one has come near to what asks for them
    present('scroll'); save.stock.scroll = 0; save.kit.skillLv.tea = powersOf.SKILL_TURN - 5;
    assert.deepEqual([present('scroll'), present('scroll')], [powersOf.SKILL_ORDER.length, 0]);
  });

  test('店名: each shop has its own, the first change is free, then it costs 钻石; what is typed is made to fit, and it is kept', () => {
    const { NAMING, renameShop, shopName, namePrice, tidyName } = nameOf, save = finish(finish(saveAt(30), 'hawker', 1), 'kopitiam', 1);
    assert.equal(renameShop(save, data, 'hawker', '阿明档').reason, 'closed');
    businessOf.openShops(save, data, NOON); save.gems = 60;
    const own = data.STAGES.hawker.name;
    assert.deepEqual([shopName(save, data, 'hawker'), namePrice(save, 'hawker')], [own, 0]);
    assert.deepEqual([renameShop(save, data, 'hawker', '   ').reason, renameShop(save, data, 'hawker', own).reason], ['empty', 'same']);
    assert.deepEqual([renameShop(save, data, 'hawker', ' 阿明  炒档\n'), save.gems, namePrice(save, 'hawker'), namePrice(save, 'kopitiam')], [{ ok: true, name: '阿明 炒档', gems: 0 }, 60, NAMING.gems, 0]);
    assert.deepEqual([renameShop(save, data, 'hawker', 'Uncle Lim').ok, save.gems, renameShop(save, data, 'hawker', '再改')], [true, 60 - NAMING.gems, { ok: false, reason: 'gems', missing: 2 * NAMING.gems - 60 }]);
    assert.deepEqual([shopName(save, data, 'hawker'), shopName(save, data, 'kopitiam')], ['Uncle Lim', data.STAGES.kopitiam.name], 'the others keep theirs');
    assert.deepEqual(['一二三四五六七八', 'abcdefghijklmnop', 'ร้านป้าส้มอร่อยมากจริงๆนะ'].map((text) => [...tidyName(text)].length), [6, 12, [...tidyName('ร้านป้าส้มอร่อยมากจริงๆนะ')].length]);
    assert.ok(tidyName('ร้านป้าส้ม') === 'ร้านป้าส้ม' && tidyName('<b>') === '<b>' && tidyName(null) === '');
    const store = saves.createStore(memory()); store.save(save);
    assert.deepEqual([shopName(store.load(), data, 'hawker'), namePrice(store.load(), 'hawker')], ['Uncle Lim', NAMING.gems]);
  });

  test('外卖券: two a day for 钻石, three with a 月卡, and tomorrow again', () => {
    const { DELIVERY, ticketShop, buyTicket, ticketState } = deliveryOf, save = saveAt(10); save.since = '2026-01-01'; save.gems = 1000;
    const have = ticketState(save, NOON).have, { gems } = DELIVERY.buy;
    assert.deepEqual(ticketShop(save, NOON), { gems, left: 2, short: 0 });
    assert.deepEqual([buyTicket(save, NOON).ok, buyTicket(save, NOON).ok, buyTicket(save, NOON).reason, save.gems, ticketState(save, NOON).have], [true, true, 'limit', 1000 - 2 * gems, have + 2]);
    save.pass.month = dailyOf.dayOf(NOON + 20 * 86400000);
    assert.deepEqual([ticketShop(save, NOON).left, ticketShop(save, NOON + 86400000).left], [1, 3]);
    save.gems = gems - 1;
    assert.deepEqual([buyTicket(save, NOON + 86400000), save.gems], [{ ok: false, reason: 'gems', missing: 1 }, gems - 1]);
  });

  /* ------------------------------------------------ the events (fests.js) */

  const midSave = () => { const save = finish(saveAt(20), 'hawker', 2); businessOf.openShops(save, data, NOON); save.coins = 5000; stocked(save, 40); save.stock.jokerS = 0; return save; };
  const festive = (at = 0, day = 0) => {        // the event at place `at` has run for `day` days; { save, now }
    const { FEST } = festsOf, save = midSave(), now = new Date(2026, 4, 20, 12).getTime();
    save.fest = { ...festsOf.freshFest(), from: festsOf.shift(dailyOf.dayOf(now), -(at * FEST.days + day)), n: at };
    return { save, now };
  };
  const DAY_LATER = (now, days) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, 12).getTime(); };

  test('活动: the first begins on the eighth day of a player, a week each, 招聘 before 技能 before 建筑, round and round', () => {
    const { FEST, FESTS, festAt, settleFest, festShown, festState } = festsOf, start = new Date(2026, 2, 3, 12).getTime(), save = saves.defaultSave(), names = [];
    save.since = dailyOf.dayOf(start);
    assert.equal(festAt(save, start), null);
    assert.ok(settleFest(save, data, start));
    for (let day = 1; day <= 50; day++) {
      const now = DAY_LATER(start, day - 1); settleFest(save, data, now);
      const at = festAt(save, now);
      names.push(at.begun ? FESTS[at.at].id : null);
      assert.equal(festShown(save, now), day >= FEST.first - FEST.soon, `day ${day}`);
      assert.ok(at.left > 0 && at.left <= FEST.days * 86400, `day ${day}`);
    }
    const week = (id) => Array(7).fill(id);
    assert.deepEqual(names, [...week(null), ...week('hire'), ...week('skill'), ...week('build'), ...week('hire'), ...week('skill'), ...week('build'), 'hire']);
    // who has played for longer begins at once; a clock that is put back changes nothing
    const old = saves.defaultSave(); old.since = '2025-12-01'; settleFest(old, data, start);
    assert.deepEqual([festAt(old, start).begun, festAt(old, start).at], [true, 0]);
    settleFest(old, data, DAY_LATER(start, 8)); old.fest.points = 100;
    settleFest(old, data, start);
    assert.deepEqual([festState(old, start).at, festState(old, start).points], [1, 100]);
  });

  test('活动: only what the running event is about counts, and what is taken is what was reached, once', () => {
    const { STAGES, FESTS, festCount, takeFest, festState, stageGives, roundGives } = festsOf, { save, now } = festive(0), random = seededRandom(3);
    assert.deepEqual([festCount(save, now, { hire: 3, hireTop: 2, draw: 10, brick: 50, level: 1 }), save.fest.points], [65, 65]);
    assert.deepEqual([festState(save, now).reached, festState(save, now).waiting, festState(save, now).next], [1, 1, 90]);
    const had = { hire: save.stock.hire ?? 0, coins: save.coins }, first = takeFest(save, data, now, random);
    assert.ok(first.ok && save.stock.hire === had.hire + stageGives(0, 0).hire && save.coins > had.coins);
    assert.equal(takeFest(save, data, now, random).reason, 'none');
    // a whole round: its five stages and the round itself; of what the NEXT event uses, 福袋券 and the prize
    save.fest.points = STAGES[0][4];
    const before = { ...save.stock }, nest = roundGives(0, 0);
    assert.deepEqual([nest.shardTicket, nest.bagTicket, nest.nest], [50, 10, 10]);
    // every event has a big prize of its own kind: 招聘节 staff, 技能节 技能卷轴, 建筑节 金锤子
    assert.deepEqual([0, 1, 2].map((at) => FESTS[at].prizes.map((prize) => Object.keys(prize)[0]).join()), ['nest,jokerA,pickA,look,lotS', 'scroll,scroll,scroll,scroll,scroll', 'hammer,hammer,hammer,hammer,hammer']);
    assert.equal(festState(save, now).waiting, 5);
    assert.ok(takeFest(save, data, now, random).ok);
    for (const id of ['shardTicket', 'bagTicket', 'nest']) assert.equal(save.stock[id] - (before[id] ?? 0), nest[id], id);
    // all five rounds: an A to choose, an S by lot who is there at once, the limited look owned; and twelve of twelve can be had
    save.fest.points = 5000;
    const top = (grade) => save.staff.list.filter((one) => one.grade === grade).length, tops = top(4), all = takeFest(save, data, now, random);
    assert.deepEqual([all.ok, save.fest.picks, save.fest.lot, top(4) - tops, festState(save, now).owed, festState(save, now).waiting, festState(save, now).next, heroOf.ownsLook(save, festsOf.FEST.look)], [true, { A: 1, S: 0 }, 0, 1, 1, 0, null, true]);
    assert.ok(all.gifts.every((gift) => Number.isFinite(gift.count ?? gift.amount ?? 1)));
    const { one } = festsOf.choosePick(save, random, 'A', 7);
    assert.deepEqual([one.grade, one.face, save.fest.picks.A, festsOf.choosePick(save, random, 'A', 7).reason, festsOf.choosePick(save, random, 'S', 7).reason], [3, 7, 0, 'none', 'none']);
    save.fest.picks.S = 1;
    assert.deepEqual([festsOf.choosePick(save, random, 'S', 99).reason, festsOf.choosePick(save, random, 'S', 3).one.grade, save.fest.picks.S], ['who', 4, 0]);
    // every stage asks for more, every event gives in each stage and each round what the table promises, in goods the game has
    STAGES.flat().forEach((need, i, list) => assert.ok(!i || need > list[i - 1]));
    for (const at of [0, 1, 2]) {
      for (let i = 0; i < 25; i++) assert.ok(stageGives(at, i).coins > 0 && Object.keys(FESTS[at].stages[Math.floor(i / 5)][i % 5]).every((id) => staffOf.MATERIALS[id]), `${at} ${i}`);
      for (let i = 0; i < 5; i++) assert.ok(Object.keys(FESTS[at].rounds[i]).every((id) => (FESTS[(at + 1) % 3].counts[id === 'shardTicket' ? 'draw' : id] ?? 0) > 0), 'what the next event uses');
    }
  });

  test('活动: the picture that is tapped gives what is reached up to there, never more and never twice', () => {
    const { STAGES, takeFest, stageGives } = festsOf, { save, now } = festive(0), random = seededRandom(3), take = (only) => takeFest(save, data, now, random, only), at = () => [save.fest.stages, save.fest.rounds];
    save.fest.points = STAGES[0][4];
    const had = save.stock.hire ?? 0;
    assert.ok(take({ stage: 1 }).ok); assert.deepEqual(at(), [2, 0]);
    assert.equal((save.stock.hire ?? 0) - had, (stageGives(0, 0).hire ?? 0) + (stageGives(0, 1).hire ?? 0));
    assert.equal(take({ stage: 1 }).reason, 'none'); assert.equal(take({ stage: 7 }).ok, true); assert.deepEqual(at(), [5, 0]);
    assert.equal(take({ stage: 7 }).reason, 'none');
    const nest = save.stock.nest ?? 0;
    assert.ok(take({ round: 0 }).ok); assert.deepEqual([...at(), (save.stock.nest ?? 0) - nest], [5, 1, 10]); assert.equal(take({ round: 0 }).reason, 'none'); assert.equal(takeFest(save, data, now, random).reason, 'none');
  });

  test('活动: what was reached and not taken comes by letter when the event is over; the 积分 stay', () => {
    const { STAGES, settleFest, giftsIn, stageGives, takeFest, FEST } = festsOf, { save, now } = festive(0, 6), random = seededRandom(3), later = DAY_LATER(now, 1);
    save.fest.points = STAGES[1][4]; save.fest.score = 130; save.mail.box = [];
    assert.equal(settleFest(save, data, now), false);
    assert.ok(settleFest(save, data, later));
    assert.deepEqual([save.fest.points, save.fest.stages, save.fest.n, save.fest.score, takeFest(save, data, later, random).reason], [0, 0, 1, 130, 'none']);
    const letter = save.mail.box.find(({ id }) => id === 'fest'), before = { ...save.stock }, coins = save.coins;
    assert.ok(letter && letter.coins > 0 && letter.gifts.some(({ id, count }) => id === 'jokerA' && count === 1));
    const store = saves.createStore(memory()); store.save(save);
    assert.deepEqual([store.load().mail.box, store.load().fest], [save.mail.box, save.fest]);
    const took = mailOf.takeMail(save, data, later);
    assert.ok(took.ok !== false && save.stock.shardTicket - (before.shardTicket ?? 0) === 110 && save.stock.jokerA - (before.jokerA ?? 0) === 1 && save.coins - coins >= letter.coins);
    // a week later nothing is due: no empty letters
    settleFest(save, data, DAY_LATER(later, 7));
    assert.equal(save.mail.box.filter(({ id }) => id === 'fest').length, 0);
    // for the page: every reward can be shown, coins and all
    assert.deepEqual(giftsIn(save, data, stageGives(0, 0)).map(({ kind }) => kind), ['stock', 'coins', 'stamina']);
    assert.ok(FEST.days === 7);
  });

  test('福袋: opened for a 福袋券 it brings 10 积分 for sure, a rare thing now and then; the shop for 积分 counts what it sells', () => {
    const { LUCK, GOODS, FEST, luckyGift, buyScore, scoreShop } = festsOf, { save, now } = festive(0), random = seededRandom(11), got = {};
    for (let i = 0; i < 4000; i++) { const gift = luckyGift(save, random), id = gift ? gift.id ?? gift.look ?? 'pieces' : 'none'; got[id] = (got[id] ?? 0) + 1; }
    assert.equal(save.fest.score, 4000 * LUCK.score);
    assert.ok(Math.abs(got.none / 4000 - 0.94) < 0.015 && got.jokerA > got.jokerS && got.neon && got.hireTop && got[FEST.look] === 1 && got.pieces, JSON.stringify(got));
    save.fest.score = 1000;
    const had = save.stock.jokerS;
    assert.deepEqual([buyScore(save, now, 'jokerS').ok, save.stock.jokerS, save.fest.score, buyScore(save, now, 'jokerS').reason], [true, had + 1, 0, 'limit']);
    save.fest.score = 1e6;
    for (const { id, per } of GOODS) for (let i = id === 'jokerS' ? 1 : 0; i < (per ?? 15); i++) assert.ok(buyScore(save, now, id).ok, id);
    assert.deepEqual(scoreShop(save, now).filter(({ left }) => left === 0).map(({ id }) => id).sort(), ['jokerS', 'look', 'pickS', 'ticket']);
    assert.equal(save.fest.picks.S, 1, 'an S to choose, once while the events go round');
    // the next time round it is all there again
    assert.ok(scoreShop(save, DAY_LATER(now, 3 * FEST.days)).every(({ left }) => left !== 0));
    // the free bags of the first days bring none
    const free = midSave(); free.fest = { ...festsOf.freshFest(), from: '2026-01-01' }; free.stock.bagTicket = 0;
    collection.openBags(free, 10, data, random, { free: true });
    assert.equal(free.fest.score, 0);
  });

  test('a shop that traded before all its levels were done closes again, and its staff are free', () => {
    const save = saves.defaultSave();
    for (const level of data.STAGES.hawker.levels.slice(0, 10)) save.stars[level.id] = 2;
    save.shops.hawker = { lv: 3, at: NOON };
    save.staff.list.push({ id: 1, grade: 0, perk: 'keeper', face: 0, attr: 'craft' });
    save.staff.posts.hawker = [1];
    assert.ok(businessOf.closeUnfinished(save, data));
    assert.deepEqual([save.shops, save.staff.posts, businessOf.closeUnfinished(save, data)], [{}, {}, false]);
  });

  test('chests bring building materials when the shop is near: none in the first two rounds of the first venue', () => {
    const got = (stageId, round) => collection.CHESTS[stageId][round].some((part) => part.build);
    assert.deepEqual([got('hawker', 0), got('hawker', 1), got('hawker', 2)], [false, false, true]);
  });

}

// Five months of an ordinary player: 25 levels a day, ten or eleven tasks, the chests, the gift,
// ten lucky bags, the tills twice. `--life` prints how far he is.
const LIFE = { plays: 32, stars: [2, 2, 3, 2] };
const LIFE_DAYS = 160;
let lived = null;       // liveFor(LIFE_DAYS), worked out once in each thread
function liveFor(days) {
  const save = saves.defaultSave(), random = seededRandom(77), ids = builtStages().flatMap((id) => data.STAGES[id].levels.map((level) => ({ id, level }))), rows = [];
  for (let day = 0, played = 0; day < days; day++) {
    const morning = NOON + day * DAY, evening = morning + 9 * HOUR;
    businessOf.openShops(save, data, morning);
    dailyOf.takeGift(save, data, morning, random);
    for (let i = 0; i < LIFE.plays; i++) {
      // a few new levels a day, the rest are played again
      // ... every fourth of them one of the last big guests, for his cards
      const fresh = played < ids.length && balance.dayOf(played + 1) < day + 1, big = !fresh && i % 4 === 3 ? ids.slice(0, played).filter(({ level }) => level.boss).slice(-6).find(({ level }) => guestbook.guestState(save, evening, level).left > 0) : null;
      const { id: stageId, level } = big ?? ids[fresh ? played++ : Math.max(0, played - 1 - (i % 5))];
      if (level.boss) guestbook.guestDone(save, data, evening, random, level, { boss: { won: true, left: 0.7, taken: 0 } });
      const stars = LIFE.stars[i % LIFE.stars.length], first = !(save.stars[level.id] > 0);
      saves.applyResult(save, level.id, { money: level.stars[2] * (stars === 3 ? 1.05 : 0.7), stars });
      heroOf.addXp(save, heroOf.playXp({ stars, first }));
      dailyOf.note(save, data, evening, { play: 1, serve: level.customers, perfect: level.customers * 0.7, star3: stars === 3 ? 1 : 0, combo: 10, packet: 1, skill: 1 });
      for (const upgrade of saves.upgradesOn(save, stageId, data)) saves.buyUpgrade(save, stageId, upgrade.id, data);
    }
    for (const now of [morning, evening]) for (const id of businessOf.shopsOpen(save, data)) if (businessOf.collect(save, id, now).ok) dailyOf.note(save, data, now, { income: 1 });
    for (let i = 0; i < gemsOf.SWAP.free; i++) gemsOf.swapCoins(save, evening);
    dailyOf.CHESTS.forEach((_, i) => dailyOf.openChest(save, data, evening, i, random));
    // points: first what the gear asks for, then the rest evenly
    for (const id of ['strength', 'charm', 'agility', 'craft', 'energy']) heroOf.train(save, data, id, Math.max(0, Math.min(50, heroOf.heroLevel(save).level) - heroOf.ownPoints(save, id)));
    heroOf.train(save, data, 'agility', 99);
    for (const slot of Object.keys(powersOf.LOOK_SLOTS)) while (heroOf.raiseGear(save, slot).ok);
    for (const id of collection.openSkills(save, data)) while (collection.upgradeSkill(save, id).ok);
    // staff and materials, once a shop trades: errands morning and evening,
    // someone hired while a seat is empty or an errand has nobody, three of a grade trained into one
    const open = businessOf.shopsOpen(save, data).filter((id) => save.shops[id]), price = collection.drawPrice(save, data);
    if (open.length) {
      const seat = () => open.find((id) => { const { staff } = businessOf.shopState(save, id, evening); return staff.ids.length < staff.seats; });
      for (const now of [morning, evening]) {
        for (const job of staffOf.jobsState(save, now).reverse()) if (job.ready) staffOf.collectJob(save, now, job.index, collection.drawPrice(save, data));
        for (const errand of staffOf.errandsToday(save, now)) { const free = staffOf.freeStaff(save).sort((a, b) => (b.perk === 'runner') - (a.perk === 'runner') || b.grade - a.grade)[0]; if (free && !errand.sent) staffOf.sendOut(save, now, errand.id, free.id); }
      }
      while ((seat() || staffOf.freeStaff(save).length < staffOf.ERRANDS_A_DAY) && staffOf.hire(save, price, random).ok);
      for (const grade of [0, 1, 2, 3]) while (staffOf.merge(save, grade).ok);
      for (let id = seat(); id; id = seat()) { const best = staffOf.freeStaff(save).filter((one) => !staffOf.twinIn(save, id, one.face)).sort((a, b) => b.grade - a.grade)[0]; if (!best || !staffOf.post(save, id, best.id, businessOf.shopState(save, id, evening).level).ok) break; }
    }
    for (const id of [...data.STAGE_ORDER].reverse()) while (businessOf.improveShop(save, id, evening).ok);
    for (const id of open) { while (fitOf.putIn(save, id, evening).ok); while (fitOf.finishFit(save, id, evening).ok); }
    // the bags he has tickets for; what is left goes into staff, but for the next step of a building that only waits for coins
    const waiting = open.map((id) => businessOf.shopState(save, id, evening).next).filter((next) => next?.ready).map(({ cost }) => cost), keep = waiting.length ? Math.min(...waiting) : 0;
    let bags = 0, hires = 0;
    for (let more = true; more;) {
      more = false;
      if (collection.openBags(save, 1, data, random).ok) { more = true; bags++; }
      if (open.length && save.coins - keep >= price * 18 && staffOf.hire(save, price, random, 10).ok) { more = true; hires += 10; for (const grade of [0, 1, 2, 3]) while (staffOf.merge(save, grade).ok); }
    }
    rows.push({ bags, hires, day: day + 1, level: heroOf.heroLevel(save).level, gear: { ...save.kit.gear }, skills: powersOf.SKILL_ORDER.map((id) => save.kit.skillLv[id] ?? 1), shops: data.STAGE_ORDER.map((id) => save.shops[id]?.lv ?? 0), staff: staffOf.GRADES.map((_, grade) => save.staff.list.filter((one) => one.grade === grade).length), coins: save.coins, grades: Object.values(save.kit.grades).filter((grade) => grade === 2).length, save: structuredClone(save) });
  }
  return rows;
}

function lifeTest() {
  const rows = lived = liveFor(LIFE_DAYS), dayOf = (level) => rows.find((row) => row.level >= level)?.day ?? Infinity;
  if (process.argv.includes('--life')) {
    console.log('\n day  level  wok/clothes  skills            buildings        staff by grade   best ingredients  coins');
    for (const day of [1, 3, 7, 14, 21, 30, 45, 60, 75, 90, 105, 120, 135, 150]) {
      const row = rows[day - 1];
      console.log(`${pad(day, 4)}  ${pad(row.level, 5)}  ${pad(`${row.gear.wok ?? 0}/${row.gear.outfit ?? 0}`, 11)}  ${row.skills.join(' ').padEnd(16)}  ${row.shops.join(' ').padEnd(15)}  ${row.staff.join(' ').padEnd(15)}  ${pad(row.grades, 16)}  ${row.coins}  ${row.bags}+${row.hires}`);
    }
    console.log(`  level ${[20, 30, 40, 50, 60, 70].map((level) => `${level} on day ${dayOf(level)}`).join(', ')}`);
  }
  test('the curve of the table is that of him who buys everything: level 100 after a year; who never pays takes two to three times as long', () => {
    for (const n of [80, 115, 140]) { const { day, level } = balance.expectedAt(n), slower = dayOf(level) / day; assert.ok(slower > 1.8 && slower < 3, `level ${level} on day ${dayOf(level)}, ${slower} times ${day}`); }
    let days = 0;
    for (let level = 1; level < 100; level++) days += balance.daysFor(level);
    assert.equal(Math.round(days), 365);
  });

  test('the level of the 头家 opens the levels: a dozen from the start, some with nearly every step up, the tenth venue whole at 100', () => {
    const { levelsOpen, opensAt, levelsBefore } = balance;
    assert.deepEqual([levelsOpen(1), levelsOpen(100)], [12, levelsBefore(11)]);
    for (let level = 2; level <= 150; level++) assert.ok(levelsOpen(level) > levelsOpen(level - 1) || level === 2, `${level}`);
    for (const n of [1, 12, 13, 41, 116, 835, 900]) { const level = opensAt(n); assert.ok(levelsOpen(level) >= n && (level === 1 || levelsOpen(level - 1) < n), `${n}`); }
    // never behind the pace: who follows the curve finds every level open that he comes to
    for (let n = 1; n <= levelsBefore(11); n += 7) assert.ok(opensAt(n) <= balance.expectedAt(n).level + 1, `${n}`);
    const save = finish(saves.defaultSave(), 'hawker', 0), ids = data.STAGES.hawker.levels.map(({ id }) => id);
    for (const id of ids.slice(0, 12)) save.stars[id] = 3;
    assert.deepEqual([saves.isUnlocked(save, ids[12], data), saves.levelGate(save, data, 'hawker', 12)], [false, opensAt(13)]);
    save.hero.xp = xpFor(opensAt(13));
    assert.deepEqual([saves.isUnlocked(save, ids[12], data), saves.levelGate(save, data, 'hawker', 12)], [true, 0]);
    // whoever had come further by the old rule keeps his place and his level, and has a few open ahead of him
    const old = saves.defaultSave(); old.pace = 0;
    for (const id of ids) old.stars[id] = 2;
    old.stars['kopitiam-1'] = 1;
    assert.equal(saves.keepPace(old, data), true);
    assert.deepEqual([saves.isUnlocked(old, 'kopitiam-2', data), saves.levelGate(old, data, 'kopitiam', 5) === 0, saves.keepPace(old, data)], [true, true, false]);
  });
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
        // a step without words shows the hand alone: it has to point at something the player may tap, or wait
        assert.ok(typeof step.text === 'string' ? step.text.length > 0 : step.text === undefined && step.target !== null && step.until !== 'tap', where);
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

  test('lesson levels: the first customer orders what the lesson teaches', () => {
    let lessons = 0;
    for (const { stageId, stage: venue, level } of allLevels()) {
      const taught = level.tutorial && level.intro && (level.intro.dish || level.intro.mod);
      if (!taught) continue;
      lessons++;
      const [modRecipe, mod] = (level.intro.mod || '').split('.');
      for (let seed = 1; seed <= 40; seed++) {
        const sim = createSim({ level, stage: venue, data, loadout: saves.computeLoadout(saves.defaultSave(), stageId, data), seed });
        let first = null;
        for (let i = 0; i < 4000 && !first; i++) { sim.update(DT); first = sim.state.customers.find(Boolean); }
        const dishes = first.items;
        const fits = level.intro.dish
          ? dishes.some((dish) => dish.recipe === level.intro.dish)
          : dishes.some((dish) => dish.recipe === modRecipe && dish.mods.includes(mod));
        assert.ok(fits, `${level.id}, seed ${seed}: first order ${dishes.map((dish) => dish.key).join(' + ')}`);
      }
    }
    assert.ok(lessons >= 7, `${lessons} lesson levels with a card`);
    // the basics script has no card: its level sells one dish only
    assert.equal(guided('hawker-1').tutorial.open, false, 'the guided first level keeps the player by the hand');
  });

  test('tutorial "basics": guides the first dish from order to payment on hawker-1', () => {
    const game = guided('hawker-1');
    const { sim, tutorial } = game;
    const script = data.TUTORIALS.basics;
    assert.deepEqual(sim.state.flags, { noPatience: true, noBurn: true, noSpawn: false, noActions: true });
    assert.equal(tutorial.current, null, 'the first step waits for the first customer');
    assert.equal(tutorial.done, false);
    assert.equal(game.tryAction('ingredient', 'prawn'), null, 'nothing may be cooked ahead of the guide');
    // ... not even by a caller that asks allows() only while a step is up, as main.js does:
    // a prawn in the wok now and the "先下虾" step could never be done
    assert.equal(sim.tapIngredient('prawn').reason, 'locked');
    assert.equal(sim.state.slots[0].state, 'empty');

    game.until(() => tutorial.current);
    assert.equal(game.stepId(), 'prawn');
    assert.equal(sim.state.flags.noActions, false, 'the kitchen opens with the first bubble');
    assert.equal(sim.state.customers[0].items[0].key, 'ckt');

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

    assert.ok(sim.state.money >= data.RECIPES.ckt.price);
    assert.equal(tutorial.current, null, 'no more words once the first dish is paid for');
    assert.equal(tutorial.done, true);
    assert.deepEqual(sim.state.flags, { noPatience: false, noBurn: false, noSpawn: false, noActions: false }, 'script.after is applied');
    game.frame();
    assert.ok(game.tryAction('ingredient', 'prawn').ok, 'from the next frame on everything is allowed');
    assert.ok(game.tryAction('dump', 'wok0'));
    assert.deepEqual(script.steps.map((step) => step.id), [...CKT, 'cook', 'wait', 'serve']);
    assert.deepEqual(script.steps.filter((step) => step.text).map((step) => step.id), ['prawn', 'cook', 'serve'], 'three bubbles; the hand alone shows the rest');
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

  // The level-2 lessons comment on what the player has just done, so they wait with the
  // kitchen open (`free`); the level-4 lesson waits for the first customer, kitchen closed.
  test('tutorial "timing": each card waits for the thing it explains, and the player can cook meanwhile', () => {
    const game = guided('hawker-2');
    const { sim, tutorial } = game;
    const followHint = () => { const hint = sim.hint(); if (hint) game.tryAction(hint.kind, hint.id); };
    const playUntil = (stepId) => game.until(() => { if (game.stepId() !== stepId) followHint(); return game.stepId() === stepId; });

    assert.equal(game.stepId(), null, 'nothing is shown at second 0');
    assert.equal(sim.state.flags.noActions, false, 'the kitchen is open while the first card waits');
    assert.equal(tutorial.open, true, 'and the player is on his own: a long press may throw a dish away');
    playUntil('burn');
    assert.equal(tutorial.open, false, 'not while a card is up');
    assert.ok(sim.state.slots.some((slot) => slot.state === 'done'), 'the burn card comes with the first finished dish');
    const shownAt = sim.state.time;
    for (let i = 0; i < 20; i++) game.frame();
    assert.equal(sim.state.time, shownAt, 'time stands still while the card is up');
    assert.equal(game.tryAction('slot', 'wok0'), null, 'and the game takes no action');
    tutorial.onTap();
    game.frame();
    assert.equal(game.stepId(), null);
    assert.equal(tutorial.done, true, 'one card, and the level is the player\'s');
    game.frame();
    assert.ok(sim.state.time > shownAt);
  });

  test('the level with the first extra has no guided step: its card says it', () => {
    const level = stage.levels[3];
    assert.deepEqual([level.tutorial, level.intro.mod], [undefined, 'ckt.egg']);
    assert.equal(data.TUTORIALS.mods, undefined);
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
    assert.equal(sim.state.flags.noActions, true, 'and the kitchen is closed until it is');
    tutorial.onTap();
    tutorial.onEvent({ type: 'burn', slotId: 'wok0' });
    assert.equal(tutorial.current.id, 'late');
    assert.equal(sim.state.flags.noActions, false);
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
    assert.deepEqual(sim.state.flags, { noPatience: false, noBurn: true, noSpawn: false, noActions: false });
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

// Every way to put a dish of the level together: { station, key, sequence }.
const waysToBuild = (level) => levelVariants(level, data).map((variant) => ({ station: variant.station, key: variant.key, sequence: [...variant.base, ...variant.extras] }));

// When the hint has nothing to offer although an order cannot even be started, something
// useless sits in a slot of its station: a half-built dish nobody is waiting for, or a
// finished one.
function blockingSlot(sim, ways) {
  const { slots, holds, customers } = sim.state;
  const short = new Map();   // dish key -> ordered minus on the way
  for (const customer of customers) {
    if (!customer || customer.state === 'leaving') continue;
    for (const item of customer.items) if (!item.served) short.set(item.key, (short.get(item.key) || 0) + 1);
  }
  const wanted = new Set(short.keys());
  for (const dish of [...holds, ...slots.map((slot) => slot.dish)]) {
    if (dish && short.has(dish.key)) short.set(dish.key, short.get(dish.key) - 1);
  }
  const canBecomeShort = (slot) => {
    const inside = [...slot.contents, ...slot.pending];
    return ways.some((way) => way.station === slot.station && short.get(way.key) > 0
      && inside.every((ingredient, i) => way.sequence[i] === ingredient));
  };
  for (const [key, missing] of short) {
    if (missing <= 0) continue;
    const { station } = ways.find((way) => way.key === key);
    const there = slots.filter((slot) => slot.station === station);
    if (there.some((slot) => slot.state === 'empty' || slot.state === 'cleaning')) continue;
    const useless = there.find((slot) => slot.state === 'building' && !slot.dish && !canBecomeShort(slot))
      ?? there.find((slot) => slot.state === 'done' && !wanted.has(slot.dish.key));
    if (useless) return useless;
  }
  return null;
}

/**
 * Plays one level by doing what sim.hint() says.
 * @param delay     seconds between two actions, and before reacting to new work
 * @param mistakes  chance per ingredient tap to hit a wrong tray (a wrong ingredient that
 *                  lands is dumped with the next action), and per finished dish to leave
 *                  it on the fire for a while
 */
function playLevel({ level, stage: levelStage, loadout, seed, delay, mistakes, powers = null, skillSense = 0, plain = false }) {
  const sim = createSim({ level, stage: levelStage, data, loadout, seed, powers });
  const gifts = [], friends = [];
  const ways = waysToBuild(level);
  const random = seededRandom(seed * 7919 + 17);
  const lateRolled = new Set();   // done slots the "left on the fire" dice were already rolled for
  let readyAt = delay;
  let idle = false;
  let botched = null;             // slot that took a wrong ingredient
  let refused = 0;
  let falseAlarms = 0;            // sim.blocked() named a station although nothing was in the way
  let missedBlocks = 0;           // a half-built dish was in the way and sim.blocked() said nothing

  while (sim.state.phase === 'running') {
    sim.update(BOT_DT);
    for (const evt of sim.drainEvents()) {
      if (evt.type === 'packetTaken') gifts.push(evt.gift);
      if (evt.type === 'regularServed') friends.push(evt.id);
    }
    if (sim.state.phase !== 'running') break;     // closed in this very step
    const now = sim.state.time;
    if (now > TIME_LIMIT) throw new Error(`${level.id} seed ${seed}: the bot is stuck`);
    if (now < readyAt) continue;

    if (botched) {
      sim.dump(botched);
      botched = null;
      readyAt = now + delay;
      continue;
    }
    if (powers && !plain && useExtras(sim, random, skillSense)) { readyAt = now + delay; continue; }
    const hint = sim.hint();
    if (!hint) {
      const blocker = blockingSlot(sim, ways);
      // the game's own detector (it tells the player to empty a station) against this bot's rule
      const named = sim.blocked();
      if (named && !blocker) falseAlarms++;
      if (!named && blocker && blocker.state === 'building') missedBlocks++;
      if (blocker) { sim.dump(blocker.id); readyAt = now + delay; } else { idle = true; }
      continue;
    }
    if (sim.blocked()) falseAlarms++;   // never while there is something useful to do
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
  return { ...sim.result(), refused, falseAlarms, missedBlocks, gifts, friends };
}

// Skills and packets, used the way a sensible player does. `sense` is the chance per
// look at the counter to think of a skill. True when the bot spent this action on one.
function useExtras(sim, random, sense) {
  const { packets, skills, customers, slots } = sim.state;
  if (packets.length) return sim.tapPacket(packets[0].uid).ok;
  // a bot has no memory to test: it asks a regular what he wants
  const ask = customers.find((c) => c && c.state === 'waiting' && !c.greeted && (c.secret || c.patience < 0.5));
  if (ask && sim.greet(ask.pos).ok) return true;
  if (random() >= sense) return false;
  const waiting = customers.filter((c) => c && c.state === 'waiting');
  if (waiting.length < 2) return false;
  const lowest = Math.min(...waiting.map((c) => c.patience));
  const busy = slots.filter((slot) => slot.state === 'cooking' || slot.state === 'done').length;
  const wish = [
    ['tea', lowest < 0.4], ['freeze', lowest < 0.3], ['double', busy >= 2 || busy === slots.length],
    ['boost', busy >= 1],
  ].find(([id, now]) => now && skills.uses[id] > 0 && !(skills.on[id] > 0));
  return wish ? sim.useSkill(wish[0]).ok : false;
}

/* ------------------------------------------------- careers and calibration */

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const PLAYERS = [
  { name: 'strong', delay: 0.35, mistakes: 0, sense: 0.5 },
  { name: 'average', delay: 0.7, mistakes: 0.05, sense: 0.25 },
  { name: 'weak', delay: 1.2, mistakes: 0.12, sense: 0.1 },
];
// Ordinary hands, but never a skill, a packet, a bag or a word to a customer: must get through all the same.
const PLAIN_PLAYER = { name: 'plain', delay: 0.7, mistakes: 0.05, plain: true };
const FIRST_BUY = 'wok';         // every player saves up for the second wok before anything else
const NOT_FOR_BOTS = ['rack'];   // the bot never cooks ahead, so more 保温架 places do nothing for it

// What a player buys between two levels: the second wok as soon as the coins are there,
// after that always the cheapest step on offer.
function shop(save, stageId) {
  const bought = [];
  for (;;) {
    const offers = saves.upgradesOn(save, stageId, data)
      .filter((upgrade) => !NOT_FOR_BOTS.includes(upgrade.id) && !saves.nextStep(save, stageId, upgrade, data)?.spare)      // the third wok nobody needs
      .map((upgrade) => ({ id: upgrade.id, ...saves.upgradeState(save, stageId, upgrade.id, data) }))
      .filter((offer) => offer.nextCost !== null);
    const firstBuy = offers.find((offer) => offer.id === FIRST_BUY && offer.level === 0);
    const pick = firstBuy ?? offers.reduce((best, offer) => (!best || offer.nextCost < best.nextCost ? offer : best), null);
    if (!pick || !pick.affordable) return bought;
    saves.buyUpgrade(save, stageId, pick.id, data);
    bought.push(pick.id);
  }
}

// Has this venue nothing left to sell to a bot?
const soldOut = (save, stageId) => saves.upgradesOn(save, stageId, data).every((upgrade) => NOT_FOR_BOTS.includes(upgrade.id) || saves.upgradeState(save, stageId, upgrade.id, data).nextCost === null);

// Between two levels: keep what the packets held, open a lucky bag now and then,
// then raise whatever can be raised. A day has about eighteen levels and one ticket of each kind.
const DRAWS_A_LEVEL = 1 / 18, addTicket = (save) => staffOf.addStock(save, powersOf.SHARD_DRAW.ticket, 1);
function growKit(save, stageId, { gifts, friends }, random) {
  for (const gift of gifts) collection.keepGift(save, gift);
  for (const id of friends) collection.befriend(save, id);
  if (collection.bagOpen(save, data)) {
    // 福袋券 and 技能碎片券 as they come from the chests of a day and a week (daily.js), and a piece of gear now and then
    if (random() < DRAWS_A_LEVEL) collection.openBags(save, 1, data, random, { free: true });
    if (random() < DRAWS_A_LEVEL) { addTicket(save); collection.drawShards(save, 1, data, random); }
    collection.findPieces(save, random);
  }
  for (const id of collection.openSkills(save, data)) while (collection.upgradeSkill(save, id).ok);
}

// How many stars each player gets at his first visit, averaged over a venue: [least, most]. Three stars
// are for good hands in the first venue, and for good hands with a grown 头家 in the later ones.
const BANDS = { strong: [2.95, 3], average: [3, 3], weak: [1.6, 3] };
const within = (value, [least, most]) => value >= least && value <= most;

const starsFor = (level, money) => level.stars.filter((needed) => money >= needed).length;

// One player type going through every level once, buying upgrades on the way.
// Each level is played on all seeds with the upgrades owned at that point.
function career(player) {
  const save = saves.defaultSave();
  const bagDice = seededRandom(4711);
  return allLevels().map(({ stageId, stage: levelStage, level }, levelIndex) => {
    const loadout = saves.computeLoadout(save, stageId, data);
    collection.addKit(loadout, save, stageId, data);
    if (!player.plain) {
      const { hero, kit } = grownFor(levelIndex);
      save.hero = hero;
      save.kit.gear = kit.gear;
      heroOf.addHero(loadout, save, data);
    }
    const powers = collection.levelPowers(save, level, data);
    const owned = { ...save.upgrades[stageId] };
    const runs = SEEDS.map((seed) => playLevel({ level, stage: levelStage, loadout, seed, delay: player.delay, mistakes: player.mistakes, powers, skillSense: player.sense, plain: player.plain }));
    const money = runs.map((run) => run.money);
    const average = round1(mean(money));
    saves.applyResult(save, level.id, { money: average, stars: starsFor(level, average) });
    const bought = shop(save, stageId);
    if (!player.plain) { guestbook.guestDone(save, data, NOON, bagDice, level, runs[0]); growKit(save, stageId, runs[0], bagDice); }
    return {
      stageId, level, owned, bought, runs, money,
      average,
      stars: mean(money.map((rm) => starsFor(level, rm))),
      fewestStars: Math.min(...money.map((rm) => starsFor(level, rm))),
      lost: mean(runs.map((run) => run.lost)),
      burnt: mean(runs.map((run) => run.burnt)),
      seconds: mean(runs.map((run) => run.time)),
      coinsAfter: save.coins,
      skills: collection.openSkills(save, data).map((id) => collection.skillInfo(save, id).level),
      shards: powersOf.SKILL_ORDER.reduce((sum, id) => sum + (save.kit.shards[id] ?? 0) + powersOf.SHARDS_FOR_LEVEL.slice(0, (save.kit.skillLv[id] ?? 1) - 1).reduce((a, b) => a + b, 0), 0),
      soldOut: soldOut(save, stageId),
    };
  });
}

// What the ordinary player of liveFor has made of himself by the time he comes to a level for the
// first time: his level, points and gear on the morning of that day.
function grownFor(levelIndex) {
  const day = Math.floor(balance.dayOf(levelIndex + 1));
  return day === 0 ? saves.defaultSave() : structuredClone(lived[day - 1].save);
}

// Every level played by the three players with all that is owned after so many days.
const LATER = [14, 30, 60, 152];
const GROWTH_JOBS = [{ career: 0 }, { career: 1 }, { career: 2 }, { career: 3 }, ...[1, 2, 3].flatMap((at) => [0, 1, 2].map((who) => ({ later: LATER[at], who, seeds: 3 }))), { later: LATER.at(-1), who: 4, seeds: 3 }];
// Somebody who hardly plays: half asleep, a third of the taps wrong.
const SLEEPY_PLAYER = { name: 'sleepy', delay: 2.5, mistakes: 0.3, sense: 0 };
function laterRuns(day, player, seeds) {
  const { save } = lived[day - 1];
  return allLevels().map(({ stageId, stage: levelStage, level }) => {
    const loadout = heroOf.addHero(collection.addKit(saves.computeLoadout(save, stageId, data), save, stageId, data), save, data);
    const powers = collection.levelPowers(save, level, data);
    return mean(seeds.map((seed) => playLevel({ level, stage: levelStage, loadout, seed, delay: player.delay, mistakes: player.mistakes, powers, skillSense: player.sense }).money));
  });
}

// What comes by (happenings.js): the takings of ordinary hands with one, compared with the same runs without.
const HAPPEN_LEVELS = ['hawker-14', 'hawker-24', 'kopitiam-30', 'daichow-40', 'restaurant-41'];
function happeningTests(money = true) {
  const { HAPPENINGS, TOLD, HAPPENS, happeningIn, whatHappens } = happens, rows = allLevels().filter(({ level }) => HAPPEN_LEVELS.includes(level.id));
  const levelOf = (id) => allLevels().find(({ level }) => level.id === id).level;
  if (money) test('突发小事: every one is to the good for ordinary hands, none by much', () => {
    for (const id of Object.keys(HAPPENINGS)) {
      const shares = rows.map(({ stageId, stage: venue, level }) => {
        const save = saves.defaultSave(), loadout = saves.computeLoadout(save, stageId, data), powers = collection.levelPowers(save, level, data);
        const run = (happening) => SEEDS.slice(0, 12).map((seed) => playLevel({ level, stage: venue, loadout, seed, delay: 0.7, mistakes: 0.05, powers: happening ? { ...powers, happening } : powers, plain: true }));
        const [without, with_] = [run(null), run(happeningIn(id, level, data))];
        return { money: mean(with_.map((one) => one.money)) / mean(without.map((one) => one.money)), lost: mean(with_.map((one) => one.lost)) - mean(without.map((one) => one.lost)) };
      });
      const all = mean(shares.map(({ money }) => money));
      if (process.argv.includes('--happen')) console.log(`  ${id.padEnd(7)} x${all.toFixed(3)}   ${shares.map(({ money, lost }) => `${money.toFixed(2)} (${lost.toFixed(1)})`).join('  ')}`);
      assert.ok(all > 1.0 && all < 1.16, `${id}: x${all.toFixed(3)}`);
      assert.ok(Math.min(...shares.map(({ money }) => money)) > 0.96, `${id}: ${shares.map(({ money }) => money.toFixed(2)).join(' ')}`);
    }
  });
  test('突发小事: once in a level, for its time, and the guests it brings are served as well', () => {
    const { stage: venue, level } = rows[0], loadout = saves.computeLoadout(saves.defaultSave(), 'hawker', data), powers = collection.levelPowers(saves.defaultSave(), level, data);
    for (const id of Object.keys(HAPPENINGS)) {
      const happening = happeningIn(id, level, data), sim = createSim({ level, stage: venue, data, loadout, seed: 4, powers: { ...powers, happening } }), seen = [];
      for (let t = 0; t < 400 && sim.state.phase === 'running'; t += 0.05) { sim.update(0.05); for (const evt of sim.drainEvents()) if (/^happening/.test(evt.type)) seen.push([evt.type, evt.id, t]); }
      assert.deepEqual(seen.map(([type, what]) => `${type} ${what}`), [`happening ${id}`, `happeningEnd ${id}`]);
      assert.ok(Math.abs(seen[1][2] - seen[0][2] - happening.seconds) < 0.2, id);
      assert.equal(sim.state.customersDone, level.customers + (happening.guests ?? 0), id);
      assert.equal(sim.state.customersTotal, level.customers + (happening.guests ?? 0), id);
    }
    // time that stands still holds it as well
    const sim = createSim({ level, stage: venue, data, loadout, seed: 4, powers: { ...powers, skills: { freeze: { uses: 1, value: 5 } }, happening: happeningIn('rain', level, data) } });
    while (!sim.state.happening) sim.update(0.05);
    const { left } = sim.state.happening;
    sim.useSkill('freeze'); for (let i = 0; i < 40; i++) sim.update(0.05);
    assert.equal(sim.state.happening.left, left);
  });
  test('突发小事: where the story speaks of one it comes, elsewhere about one level in three, never where somebody learns or a big guest comes', () => {
    const save = saves.defaultSave(), dice = seededRandom(5), often = {};
    for (const [id, what] of Object.entries(TOLD)) { assert.equal(whatHappens(save, levelOf(id), data, dice)?.id, what, id); }
    let came = 0, asked = 0;
    for (const { level } of allLevels()) {
      const got = Array.from({ length: 30 }, () => whatHappens(save, level, data, dice));
      if (level.boss || level.tutorial || !collection.reached(level.id, HAPPENS.from, data)) { assert.ok(got.every((one) => one === null), level.id); continue; }
      if (TOLD[level.id]) continue;
      asked += 30; for (const one of got) if (one) { came++; often[one.id] = (often[one.id] ?? 0) + 1; }
    }
    assert.ok(Math.abs(came / asked - HAPPENS.chance) < 0.03, `${came} of ${asked}`);
    assert.ok(Object.keys(HAPPENINGS).every((id) => often[id] > came / 25), JSON.stringify(often));
    save.seen.happened = 'rain';
    assert.ok(Array.from({ length: 300 }, () => whatHappens(save, levelOf('hawker-14'), data, dice)?.id).every((id) => id !== 'rain'), 'not the same twice');
    assert.equal(happeningIn('dark', levelOf('hawker-32'), data).patience, undefined);
    assert.ok(happeningIn('dark', levelOf('daichow-12'), data).patience > 1, 'harder from the third venue on');
  });
}

// The big guests played by the three players with what they own when they first come to each of them.
function bossTable(tune = process.argv.includes('tune'), seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  const table = {};
  allLevels().forEach(({ stageId, stage: levelStage, level }, i) => {
    if (!level.boss) return;
    const save = grownFor(i), loadout = heroOf.addHero(collection.addKit(saves.computeLoadout(save, stageId, data), save, stageId, data), save, data), powers = collection.levelPowers(save, level, data);
    const play = (player, seconds, seed) => playLevel({ level: { ...level, boss: { ...level.boss, seconds } }, stage: levelStage, loadout, seed, delay: player.delay, mistakes: player.mistakes, powers, skillSense: player.sense });
    let { seconds } = level.boss;
    if (tune) {
      let [low, high] = [4, 150];
      const aim = bosses.AIM[stageId][Object.keys(bosses.CAST[stageId]).indexOf(level.boss.who)], left = (at) => mean([11, 12, 13, 14, 15, 16, 17, 18].flatMap((seed) => [play(PLAYERS[1], at, seed).boss.left, play(PLAYERS[2], at, seed).boss.left]));
      while (high - low > 0.5) { const at = (low + high) / 2; if (left(at) < aim) low = at; else high = at; }
      seconds = Math.round(high);
      (table[stageId] ??= []).push(`${level.boss.who}: [${seconds}, ${level.boss.cards}, ${level.boss.rounds}]`);
    }
    const cells = [...PLAYERS, SLEEPY_PLAYER].map((player) => {
      const runs = seeds.map((seed) => play(player, seconds, seed));
      return `${pad(runs.filter((run) => run.boss.won).length, 2)}/${seeds.length} ${pad(mean(runs.map((run) => run.boss.left)).toFixed(2), 5)} -${pad(mean(runs.map((run) => run.boss.taken)).toFixed(0), 3)} lost ${mean(runs.map((run) => run.lost)).toFixed(1)} ${pad(mean(runs.map((run) => run.time)).toFixed(0), 4)}s`;
    });
    console.log(`${level.id.padEnd(14)}${(level.boss.who + (level.boss.big ? '!' : '')).padEnd(10)}${pad(seconds, 3)}s  ${cells.join(' | ')}`);
  });
  for (const [stageId, rows] of Object.entries(table)) console.log(`  ${stageId}: { ${rows.join(', ')} },`);
}

// The careers cut down to one stage: the [strong, average, weak] rows of its levels.
const inStage = (careers, stageId) => careers.map((rows) => rows.filter((row) => row.stageId === stageId));

const pad = (text, width) => String(text).padStart(width);
const percentile = (sorted, share) => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))];

// 不打烊 with a few upgrades bought: how long the three players last. Rows: [stageId, name, seconds, served, money].
function endlessRuns() {
  return builtStages().flatMap((stageId) => PLAYERS.map((player) => {
    const save = saves.defaultSave();
    save.coins = 700;
    shop(save, stageId);
    const level = collection.endlessLevel(stageId, data);
    const loadout = saves.computeLoadout(save, stageId, data);
    const runs = SEEDS.slice(0, 5).map((seed) => playLevel({ level, stage: data.STAGES[stageId], loadout, seed, delay: player.delay, mistakes: player.mistakes, powers: collection.levelPowers(save, level, data), skillSense: player.sense }));
    return { stageId, name: player.name, seconds: mean(runs.map((run) => run.time)), served: mean(runs.map((run) => run.served)), money: mean(runs.map((run) => run.money)), lost: runs.map((run) => run.lost) };
  }));
}

function printTable(careers) {
  const rule = '-'.repeat(132);
  const eachLevel = (print) => careers[0].forEach((row, i) => {
    if (i > 0 && row.stageId !== careers[0][i - 1].stageId) console.log(rule);
    print(row.level, i);
  });

  console.log(`\nBot results per level: money RM (lowest-highest of ${SEEDS.length} seeds), average stars, customers lost per run`);
  console.log(`${'level'.padEnd(12)}${pad('cust', 4)}  ${PLAYERS.map((p) => `| ${`${p.name} ${p.delay}s ${Math.round(p.mistakes * 100)}%`.padEnd(31)}`).join('')}| stars in the data`);
  eachLevel((level, i) => {
    const cells = careers.map((rows) => {
      const row = rows[i];
      return `| ${pad(row.average.toFixed(1), 6)} (${pad(Math.min(...row.money).toFixed(0), 3)}-${pad(Math.max(...row.money).toFixed(0), 3)})  ${row.stars.toFixed(2)}*  ${pad(row.lost.toFixed(1), 4)} `;
    });
    console.log(`${level.id.padEnd(12)}${pad(level.customers, 4)}  ${cells.join('')}| ${level.stars.join(' / ')}`);
  });

  console.log('\nSkill levels after the last level of each venue (shards found so far):');
  for (const stageId of builtStages()) console.log(`${stageId.padEnd(12)}  ${inStage(careers, stageId).map((rows) => `| ${`${rows.at(-1).skills.join(' ')} (${rows.at(-1).shards})`.padEnd(31)}`).join('')}|`);

  console.log('\nUpgrades bought after each level (coins left), second wok first, then the cheapest step; and how long the average player needs:');
  eachLevel((level, i) => {
    const cells = careers.map((rows) => `| ${`${rows[i].bought.join(' ') || '-'} (${rows[i].coinsAfter})`.padEnd(31)}`);
    console.log(`${level.id.padEnd(12)}${pad(`${Math.round(careers[1][i].seconds)}s`, 4)}  ${cells.join('')}|`);
  });
}

// How the star thresholds follow from the bot runs (suggestStars): the ordinary player's takings at the first visit, with all
// that such a player has grown by then (grownFor), times the share balance.js askOf wants.
const GUIDED_DISH = 10;             // RM the one dish of the first level brings that the tutorial walks through: worth a star by itself
const UNDER_WORST = 1.015;          // the third star also sits this far under the ordinary player's worst run, with as much of the growth as
                                    // balance.js growthAsked counts on: orders that pay badly never cost it, nor in the first venue points never spent

// Star thresholds worked out from the bot runs, for every level: [{ level, stars }].
const suggestStars = (careers, plain) => careers[1].map(({ stageId, level, money }, i) => {
  if (i === 0) return { level, stars: [1, 2, 4].map((times) => times * GUIDED_DISH) };
  const wanted = mean(money) * balance.askOf(i + 1);
  const grown = Math.min(...money), bare = Math.min(grown, ...plain[i].money);
  return { level, stars: balance.starsFor(Math.min(wanted, (bare + (grown - bare) * balance.growthAsked(i + 1)) / UNDER_WORST)) };
});

// A save from before there were skills and bags (collection.js catchUp), at the door of a venue: its
// player goes on as well as one who had everything from the start.
function catchUpTests(plain) {
  test('older saves: shards for the levels played, once; the later levels are no harder for them', () => {
    const fresh = saves.defaultSave();
    assert.ok(collection.catchUp(fresh, data) && !fresh.seen.newsDue && !collection.catchUp(fresh, data), 'nothing for a beginner');
    for (const stageId of data.STAGE_ORDER.slice(1)) {
      const save = saves.defaultSave(), levels = data.STAGES[stageId].levels;
      for (const { level } of plain) { if (level.id === levels[0].id) break; save.stars[level.id] = 2; }
      assert.ok(collection.catchUp(save, data) && save.seen.newsDue && !collection.catchUp(save, data));
      const before = { ...save.kit.shards };
      for (const id of collection.openSkills(save, data)) while (collection.upgradeSkill(save, id).ok);
      if (process.argv.includes('--suggest')) console.log(`  caught up at ${stageId}: shards ${JSON.stringify(before)}, levels ${JSON.stringify(save.kit.skillLv)}`);
      const row = plain.find(({ level }) => level.id === levels[0].id);
      for (const level of levels.slice(0, 4)) {
        save.upgrades[stageId] = plain.find((one) => one.level === level).owned;
        const loadout = collection.addKit(saves.computeLoadout(save, stageId, data), save, stageId, data);
        const powers = collection.levelPowers(save, level, data);
        for (const seed of SEEDS) {
          const run = playLevel({ level, stage: data.STAGES[stageId], loadout, seed, delay: 0.7, mistakes: 0.05, powers, skillSense: 0.25 });
          assert.ok(starsFor(level, run.money) >= 1, `${level.id}, seed ${seed}: RM ${run.money}`);
        }
      }
      assert.ok(row);
    }
  });
}

function courtTests() {
  const { COURT, COURT_ID } = courtOf, every = builtStages().flatMap((id) => data.STAGES[id].recipes), DAY = 86400000, day = new Date(2026, 5, 1, 12).getTime();
  const all = () => { const save = saves.defaultSave(); for (const id of builtStages()) finish(save, id); return save; };
  const threes = (list, count, from = 0) => (count === 0 ? [[]] : list.slice(from).flatMap((id, i) => threes(list, count - 1, from + i + 1).map((rest) => [id, ...rest])));

  test('美食中心: opens with 2-5, with the dishes of the levels that were passed: three on the board, four from 3-1 on', () => {
    const save = saves.defaultSave();
    assert.equal(courtOf.courtOpen(save, data), false);
    assert.deepEqual(courtOf.learnedDishes(save, data), []);
    finish(save, 'hawker', 1);
    assert.equal(courtOf.courtOpen(save, data), false);
    for (let i = 1; i <= 4; i++) save.stars[`kopitiam-${i}`] = 1;
    assert.equal(courtOf.courtOpen(save, data), false, 'the 头家 is not that far');
    grownUp(save);
    assert.equal(courtOf.courtOpen(save, data), true);
    assert.equal(courtOf.learnedDishes(save, data).length, 7);
    for (const menu of [courtOf.menuOf(save, data), courtOf.menuOfDay(save, data, day).menu, courtOf.freshMenu(save, data, Math.random)]) assert.ok(menu.length === 3 && courtOf.checkMenu(menu, data, 3).ok, menu.join());
    finish(save, 'kopitiam', 1);
    assert.equal(courtOf.menuOf(save, data).length, COURT.dishes);
    assert.deepEqual(courtOf.learnedDishes(save, data), [...data.STAGES.hawker.recipes, ...data.STAGES.kopitiam.recipes]);
    save.stars['daichow-1'] = 1;
    assert.deepEqual(courtOf.learnedDishes(save, data).slice(-2).sort(), ['friedrice', 'kangkung']);
    assert.equal(courtOf.learnedDishes(all(), data).length, every.length);
  });

  test('美食中心: any four dishes fit on the counter and can be cooked', () => {
    for (const menu of threes(every, COURT.dishes)) {
      const check = courtOf.checkMenu(menu, data);
      assert.ok(check.ok, `${menu}: ${check.reason}`);
      const { stageDef } = courtOf.courtLevel(menu, data), standing = stageDef.stations.flatMap(({ type, base }) => Array(base).fill(type));
      assert.ok(standing.length <= COURT.places && standing.length >= 1, menu.join());
      assert.ok(standing.reduce((sum, type) => sum + dims.STATION_WIDTH[type], 0) <= dims.D.counterW + 1e-6, `${menu}: ${standing}`);
      assert.ok(stageDef.trays.length <= COURT.trays && stageDef.trays.length <= stageDef.trayCols * 2, menu.join());
      assert.equal(new Set(stageDef.trays).size, stageDef.trays.length);
      for (const id of menu) {
        assert.ok(stageDef.stations.some(({ type }) => type === data.RECIPES[id].station), `${menu}: no stove for ${id}`);
        assert.ok(data.RECIPES[id].steps.every((step) => stageDef.trays.includes(step)), `${menu}: no tray for ${id}`);
      }
    }
    assert.equal(courtOf.checkMenu(every.slice(0, 3), data).reason, 'few');
    assert.equal(courtOf.checkMenu(every.slice(0, 5), data).reason, 'many');
  });

  test('美食中心: no two dishes of any venues are made of the same things on the same stove', () => {
    const level = { recipes: every, mods: every.flatMap((id) => Object.keys(data.RECIPES[id].mods).map((mod) => `${id}.${mod}`)) };
    assert.deepEqual(sharedIngredientLists(levelVariants(level, data)), []);
  });

  test('小抄: one dish of a level after 1-2, one more with each card; the player says which, else the ones with the most steps', () => {
    const { sheetCount, sheetsFor, takeSheet, SHEET_FROM } = sheetOf, NOON = day, save = saves.defaultSave(), level = data.STAGES.daichow.levels[9];
    assert.deepEqual([sheetCount(save, NOON).count, sheetsFor(save, level, NOON, data)], [0, []]);
    assert.equal(takeSheet(save, level.recipes[0], level, NOON, data).ok, false);
    save.stars[SHEET_FROM] = 1;
    const steps = (id) => data.RECIPES[id].steps.length, [auto] = sheetsFor(save, level, NOON, data);
    assert.ok(level.recipes.every((id) => steps(id) <= steps(auto)));
    const [a, b, c] = level.recipes.filter((id) => id !== auto);
    assert.ok(takeSheet(save, a, level, NOON, data).ok);
    assert.deepEqual(sheetsFor(save, level, NOON, data), [a]);
    cardsOf.turnOn(save, NOON, 'month');
    assert.equal(sheetsFor(save, level, NOON, data).length, 2);
    takeSheet(save, b, level, NOON, data);
    cardsOf.turnOn(save, NOON, 'life');
    takeSheet(save, c, level, NOON, data);
    assert.deepEqual(sheetsFor(save, level, NOON, data), [c, b, a]);
    takeSheet(save, auto, level, NOON, data);
    assert.deepEqual(sheetsFor(save, level, NOON, data), [auto, c, b], 'the one chosen longest ago gives way');
    save.pass.life = false;
    assert.equal(sheetsFor(save, level, NOON + 40 * DAY, data).length, 1, 'without the cards the free one stays');
    assert.equal(sheetsFor(save, data.STAGES.hawker.levels[0], NOON, data).length, 1);
  });

  test('不打烊: as many dishes as a level of the venue has, others every day, and in a while all of them', () => {
    data.STAGE_ORDER.forEach((id, venue) => {
      const { recipes } = data.STAGES[id], seen = new Set(), days = Array.from({ length: recipes.length }, (_, i) => collection.endlessLevel(id, data, day + i * DAY));
      days.forEach((level, i) => {
        assert.equal(level.recipes.length, Math.min(recipes.length, balance.dishesAtOnce(venue)));
        assert.ok(level.mods.every((mod) => level.recipes.includes(mod.split('.')[0])));
        assert.deepEqual(collection.endlessLevel(id, data, day + i * DAY + 5 * 3600000).recipes, level.recipes);
        if (i) assert.notDeepEqual(level.recipes, days[i - 1].recipes);
        level.recipes.forEach((dish) => seen.add(dish));
      });
      assert.equal(seen.size, recipes.length);
    });
  });

  test('美食中心: 刷新 deals another menu every time, one that can be sold, from more than one venue as a rule', () => {
    const random = seededRandom(5), seen = new Set();
    for (const save of [courtPlayer(40, 2, 0.5), all()]) {
      let menu = courtOf.menuOf(save, data), mixed = 0;
      for (let i = 0; i < 80; i++) {
        const next = courtOf.freshMenu(save, data, random, menu);
        assert.ok(courtOf.checkMenu(next, data).ok, next.join());
        assert.ok(next.filter((id) => !menu.includes(id)).length >= 1, `${menu} -> ${next}`);
        if (new Set(next.map((id) => courtOf.homeOf(id, data))).size > 1) mixed++;
        seen.add([...next].sort().join());
        menu = next;
      }
      assert.ok(mixed >= 72, `${mixed} of 80 from several venues`);
    }
    assert.ok(seen.size > 120, `${seen.size} different menus`);
  });

  test('美食中心: the menu of the day is the same all day, another one the next, and always possible', () => {
    const seen = new Set();
    for (const save of [courtPlayer(40, 2, 0.5), all()]) for (let i = 0; i < 60; i++) {
      const { menu } = courtOf.menuOfDay(save, data, day + i * DAY);
      assert.deepEqual(courtOf.menuOfDay(save, data, day + i * DAY + 3 * 3600000).menu, menu);
      assert.ok(courtOf.checkMenu(menu, data).ok, menu.join());
      assert.ok(new Set(menu.map((id) => courtOf.homeOf(id, data))).size >= 2, `one venue only: ${menu}`);
      seen.add(menu.join());
    }
    assert.ok(seen.size > 80, `${seen.size} different ones in 120 days`);
  });

  test('美食中心: what the player chose last comes back; what no longer goes together does not', () => {
    const save = all(), mine = ['ckt', 'kopi', 'bkt', 'roastduck'];
    save.court.menu = mine;
    assert.deepEqual(courtOf.menuOf(save, data), mine);
    save.court.menu = ['ckt', 'kopi', 'nothing', 'roastduck'];
    assert.ok(courtOf.checkMenu(courtOf.menuOf(save, data), data).ok);
    const kept = saves.createStore({ text: JSON.stringify({ ...save, court: { best: 12.7, paid: -1, menu: ['ckt', 5], day: 3 } }), getItem() { return this.text; }, setItem() {}, removeItem() {} }).load();
    assert.deepEqual(kept.court, { best: 12, paid: 0, menu: ['ckt'], day: '' });
  });

  test('美食中心: dishes cost what they cost at home, the stoves are the best the player has', () => {
    const save = all(), entry = courtOf.courtLevel(['ckt', 'kopi', 'bkt', 'roastduck'], data);
    const plain = courtOf.courtLoadout(save, entry, data);
    assert.deepEqual([plain.cookMul, plain.priceMul, plain.priceAdd], [1, 1, {}]);
    for (const { id, levels } of data.UPGRADES.hawker) save.upgrades.hawker = { ...save.upgrades.hawker, [id]: levels.length };
    const home = saves.computeLoadout(save, 'hawker', data), grown = courtOf.courtLoadout(save, entry, data);
    assert.equal(grown.cookMul, home.cookMul);
    near(data.RECIPES.ckt.price + (grown.priceAdd.ckt ?? 0), (data.RECIPES.ckt.price + (home.priceAdd.ckt ?? 0)) * home.priceMul, 0.06);
    assert.equal(grown.priceAdd.roastduck, undefined);
  });

  test('美食中心: a floor is six customers served; rewards at every fifth floor, once; the menu of the day pays once a day', () => {
    const save = all(), random = seededRandom(3), level = { ...courtOf.courtLevel(['ckt', 'kopi', 'bkt', 'roastduck'], data).level };
    const run = (floor, now = day, today = false) => courtOf.applyCourt(save, data, now, { ...level, today }, { money: 100, served: floor * COURT.floor + 2 }, random);
    const kinds = (gifts) => gifts.map(({ kind }) => kind).sort();
    const first = run(4);
    assert.deepEqual([first.floor, first.newBest, first.coins, first.got], [4, true, Math.round(100 * COURT.coinShare), []]);
    assert.equal(courtOf.nextReward(save, data).floor, 5);
    const gems = save.gems;
    assert.deepEqual(kinds(run(11).got), ['gems', 'gems', 'stock', 'stock']);
    assert.deepEqual([courtOf.ticketsLeft(save, day), staffOf.stockOf(save, 'shardTicket')], [1, 3], 'one for each of the first three runs of a day');
    assert.equal(save.gems, gems + COURT.reward.gems + COURT.greatReward.gems);
    assert.equal(courtOf.nextReward(save, data).floor, 15);
    assert.deepEqual([run(14).got, save.court.best, run(14).today, courtOf.ticketsLeft(save, day)], [[], 14, [], 0]);
    assert.equal(run(9).newBest, false);
    assert.equal(kinds(run(15).got).length, 2);
    assert.deepEqual(kinds(run(3, day, true).today), ['stock']);
    assert.deepEqual(run(6, day, true).today, []);
    assert.deepEqual(kinds(run(3, day + DAY).today), ['stock']);
    assert.deepEqual(run(2, day + DAY, true).today, []);
    assert.deepEqual(kinds(run(3, day + DAY, true).today), ['stock', 'stock'], 'the menu of the day and a run');
    assert.equal(run(3, day, true).today.length, 1, 'a clock that was set back brings the ticket of a run at most');
    assert.equal(save.stars[COURT_ID], undefined);
  });

  test('美食中心: the kitchen runs by itself for any menu of a day', () => {
    const save = all();
    for (let i = 0; i < 6; i++) {
      const entry = courtOf.courtLevel(courtOf.menuOfDay(save, data, day + i * DAY).menu, data), loadout = heroOf.addHero(courtOf.courtLoadout(save, entry, data), save, data);
      const run = playLevel({ level: entry.level, stage: entry.stageDef, loadout, seed: i + 1, delay: 0.7, mistakes: 0.05, powers: collection.levelPowers(save, entry.level, data), skillSense: 0.2 });
      assert.deepEqual([run.refused, run.falseAlarms, run.missedBlocks], [0, 0, 0], entry.level.recipes.join());
      assert.ok(run.lost >= COURT.strikes && run.served > 0);
    }
  });
}

/* ------------------------------------------------------------- 外卖守店 */

const guardTests = () => require('./guardtest.cjs')(test, { tables: guardData, run: guardRun, rules: guardOf, delivery: deliveryOf, staff: staffOf, saves, hero: heroOf, data, seededRandom });

// 美食中心: menus of one venue, mixed ones, the cheapest and the dearest; the three players as they are on the day it opens and later.
const COURT_MENUS = [
  ['ckt', 'hokkien', 'ohchien', 'carrotcake'], ['toast', 'kopi', 'teh', 'eggs'], ['ckt', 'kopi', 'toast', 'wantan'], ['friedrice', 'kopi', 'currymee', 'bkt'],
  ['friedrice', 'gulurou', 'bkt', 'steamfish', 'kangkung'], ['ckt', 'teh', 'bkt', 'roastduck'], ['butterprawn', 'yeesang', 'peachbuns', 'roastcombo'], ['kamheongcrab', 'yeesang', 'kopi', 'roastduck', 'sambalprawn'],
];
function courtRuns(menus, stages, seeds = 5) {
  return stages.flatMap(({ name, make }) => menus.flatMap((menu) => PLAYERS.map((player) => {
    const save = make(), entry = courtOf.courtLevel(menu, data), loadout = heroOf.addHero(courtOf.courtLoadout(save, entry, data), save, data);
    const runs = SEEDS.slice(0, seeds).map((seed) => playLevel({ level: entry.level, stage: entry.stageDef, loadout, seed, delay: player.delay, mistakes: player.mistakes, powers: collection.levelPowers(save, entry.level, data), skillSense: player.sense }));
    const floors = runs.map(courtOf.floorsOf);
    return { when: name, menu, player: player.name, floors, floor: mean(floors), seconds: mean(runs.map((run) => run.time)), money: mean(runs.map((run) => run.money)), served: mean(runs.map((run) => run.served)), alarms: runs.reduce((sum, run) => sum + run.falseAlarms + run.missedBlocks, 0) };
  })));
}
// The player of one day: the levels of so many venues with three stars, their stoves bought, the points spent evenly.
function courtPlayer(heroLevel, venues, stoves) {
  const attrs = Object.keys(heroOf.ATTRS), points = (heroLevel - 1) * 2, save = saveAt(heroLevel, Object.fromEntries(attrs.map((id) => [id, Math.floor(points / attrs.length)])));
  save.hero.who = heroOf.CHARACTER_ORDER[0];
  for (const stageId of builtStages().slice(0, venues)) {
    finish(save, stageId);
    for (const { id, levels } of data.UPGRADES[stageId]) save.upgrades[stageId] = { ...save.upgrades[stageId], [id]: Math.round(levels.length * stoves) };
  }
  return save;
}
const COURT_DAYS = [{ name: 'opens', make: () => courtPlayer(40, 2, 0.7) }, { name: 'two months', make: () => courtPlayer(70, 4, 1) }];
function courtTable(rows) {
  for (const { when, menu, player, floor, seconds, money, served, alarms } of rows) console.log(`  ${when.padEnd(11)}${player.padEnd(9)}${floor.toFixed(1).padStart(5)} floors ${Math.round(seconds).toString().padStart(4)} s ${Math.round(served).toString().padStart(4)} served RM ${Math.round(money).toString().padStart(5)}${alarms ? ` ALARMS ${alarms}` : ''}  ${menu.join(' ')}`);
}

function courtBalance() {
  const rows = courtRuns(COURT_MENUS, COURT_DAYS, 3), floor = (when, player) => mean(rows.filter((row) => row.when === when && row.player === player).map((row) => row.floor));
  if (process.argv.includes('--suggest')) courtTable(rows);
  test('美食中心: some ten floors in five minutes for ordinary hands, more for good ones, more for a grown 头家', () => {
    for (const [when, least, most] of [['opens', 8, 12], ['two months', 10, 15]]) {
      assert.ok(floor(when, 'average') >= least && floor(when, 'average') <= most, `${when}: ${floor(when, 'average')}`);
      assert.ok(floor(when, 'strong') > floor(when, 'average') * 1.3 && floor(when, 'average') > floor(when, 'weak') * 1.5, when);
    }
    for (const row of rows) {
      assert.ok(row.floor < 35 && row.seconds < 480, `${row.menu}: ${row.floor} floors, ${row.seconds} s`);
      assert.equal(row.alarms, 0, `${row.menu}: false alarms`);
    }
    // no menu is so much better that the others are pointless
    for (const { name } of COURT_DAYS) {
      const some = rows.filter((row) => row.when === name && row.player === 'average').map((row) => row.floor);
      assert.ok(Math.max(...some) <= Math.min(...some) * 1.7, `${name}: ${some}`);
    }
  });
}

function endlessTests() {
  const rows = endlessRuns();
  if (process.argv.includes('--suggest')) for (const row of rows) console.log(`  不打烊 ${row.stageId} ${row.name}: ${Math.round(row.seconds)} s, ${row.served.toFixed(0)} served, RM ${row.money.toFixed(0)}`);
  test('不打烊: ends with the third lost customer, a better player lasts longer, nobody for ever', () => {
    for (const row of rows) {
      assert.ok(row.lost.every((lost) => lost >= 3), `${row.stageId} ${row.name}: ${row.lost}`);
      assert.ok(row.seconds >= 45 && row.seconds <= 900, `${row.stageId} ${row.name}: ${row.seconds} s`);
    }
    for (const stageId of builtStages()) {
      const [strong, average, weak] = rows.filter((row) => row.stageId === stageId).map((row) => row.money);
      assert.ok(strong > average && average > weak, `${stageId}: ${strong} ${average} ${weak}`);
    }
  });
}

function calibrationTests(careers, later) {
  test('bot: a player who follows the hints without mistakes is never refused', () => {
    careers[0].forEach((row) => assert.equal(row.runs.reduce((sum, run) => sum + run.refused, 0), 0, row.level.id));
  });

  test('blocked(): a station is named as in the way only when it is, for every kind of player', () => {
    for (const career of careers) {
      for (const row of career) {
        assert.equal(row.runs.reduce((sum, run) => sum + run.falseAlarms, 0), 0, `${row.level.id}: false alarms`);
        assert.equal(row.runs.reduce((sum, run) => sum + run.missedBlocks, 0), 0, `${row.level.id}: missed blocks`);
      }
    }
  });

  test('stars: each asks twice the takings of the one before, as in 50, 100, 200', () => {
    for (const { level: { id, stars: [one, two, three] } } of careers[0]) assert.ok(one > 0 && two === 2 * one && three === 2 * two, `${id}: ${[one, two, three]}`);
  });

  test('calibration: the guided first level cannot be failed, not even half asleep', () => {
    const { level, stageId } = careers[0][0];
    assert.ok(level.tutorial, 'the first level is the guided one');
    careers.forEach((rows, p) => assert.ok(rows[0].fewestStars >= 2, `${PLAYERS[p].name} player: at least 2 stars on every seed`));
    for (const seed of SEEDS) {
      const run = playLevel({ level, stage: data.STAGES[stageId], loadout: baseLoadout(), seed, delay: SLEEPY_PLAYER.delay, mistakes: SLEEPY_PLAYER.mistakes, powers: null, skillSense: 0 });
      assert.ok(starsFor(level, run.money) >= 1, `seed ${seed}: RM ${run.money}`);
    }
  });

  test('three stars: ordinary hands that keep up have them at the first visit, slow ones come back for them', () => {
    const [strong, average, weak] = careers;
    average.forEach((row) => assert.equal(row.fewestStars, 3, `${row.level.id}: 3 stars on every seed`));
    // the same hands with nothing but what the shop sells: no point spent, no gear, no skill, no word to a customer
    const firstVenue = balance.levelsIn('hawker');
    later.plain.slice(0, firstVenue).forEach((row) => assert.equal(row.fewestStars, 3, `${row.level.id}: without any growth, 3 stars on every seed`));
    later.plain.slice(firstVenue).forEach((row) => assert.ok(row.stars >= 2, `${row.level.id}: without any growth ${row.stars} stars`));
    const few = strong.filter((row) => row.fewestStars < 3).map((row) => row.level.id);       // the orders of a seed are not the same for both
    assert.ok(few.length <= strong.length * 0.05, `fast hands miss the third star on some seed in ${few}`);
    const firstVisit = (rows) => rows.filter((row) => row.stars >= 2.5).length / rows.length;
    assert.ok(firstVisit(weak) <= 0.85, `slow hands: mostly 3 stars in ${firstVisit(weak) * 100}% of the levels`);
    // of the levels an ordinary player has come to by then
    const share = (runs, day) => { const list = allLevels().filter((_, i) => balance.dayOf(i + 1) < day); return list.filter(({ level }, i) => starsFor(level, runs[i]) === 3).length / list.length; };
    const month = share(later.month, LATER[1]), two = share(later.twoMonths, LATER[2]);
    assert.ok(month >= 0.95, `a strong player after a month: 3 stars in ${month * 100}% of the levels`);
    assert.ok(two >= 0.95, `an average player after two months: 3 stars in ${two * 100}% of the levels`);
  });

  test('three stars never come by themselves: half asleep at the first visit nobody has them', () => {
    for (const { stageId, level } of allLevels().filter((_, i) => i > 0 && i % 7 === 0)) {
      const run = playLevel({ level, stage: data.STAGES[stageId], loadout: baseLoadout(), seed: 3, delay: SLEEPY_PLAYER.delay, mistakes: SLEEPY_PLAYER.mistakes, powers: null, skillSense: 0 });
      assert.ok(starsFor(level, run.money) < 3, `${level.id}: RM ${Math.round(run.money)} of ${level.stars[2]}`);
    }
  });

  builtStages().forEach((stageId, stageIndex) => {
    const rows = inStage(careers, stageId), [, average] = rows;

    test(`calibration, ${stageId}: stars at the first visit, and nobody fails`, () => {
      PLAYERS.forEach(({ name }, p) => {
        const got = mean(rows[p].map((row) => row.stars));
        assert.ok(within(got, BANDS[name]), `${name} player over the venue: ${got} stars`);
        rows[p].forEach((row) => assert.ok(row.fewestStars >= 1, `${row.level.id}: ${name} player`));
      });
      assert.ok(mean(rows[0].map((row) => row.stars)) > mean(rows[2].map((row) => row.stars)), 'good hands show');
    });

    // The first stage starts with empty pockets: the second wok comes first, and is within reach after level 2 or 3.
    // From then on something is raised all the way along: the steps open little by little (rounds.js venueTools).
    test(`economy, ${stageId}: an average player raises one or two tools a level, from the first level to the last${stageIndex === 0 ? '; the second wok after level 2 or 3' : ''}`, () => {
      if (stageIndex === 0) {
        const wokAfter = average.findIndex((row) => row.bought.includes(FIRST_BUY)) + 1;
        assert.ok(wokAfter === 2 || wokAfter === 3, `second wok bought after level ${wokAfter}`);
      }
      const count = (part) => part.reduce((sum, row) => sum + row.bought.length, 0), all = count(average), open = data.UPGRADES[stageId].reduce((sum, { levels }) => sum + levels.filter(({ spare }) => !spare).length, 0);
      if (process.argv.includes('--suggest')) console.log(`  ${stageId}: ${all} steps of ${open}, bought after levels ${average.flatMap((row, i) => row.bought.map(() => i + 1)).join(' ')}`);
      const third = Math.floor(average.length / 3), parts = [0, 1, 2].map((i) => count(average.slice(i * third, (i + 1) * third)) / third);
      assert.ok(parts.every((share) => share >= 0.7 && share <= 2.6), `steps a level in each third: ${parts.map((share) => share.toFixed(2)).join(' ')}`);
      assert.ok(all >= 0.9 * open, `${all} of ${open} steps are within his means`);
      assert.ok(average.every((row) => row.bought.length <= 6), 'never a heap of them after one level');
      // the last of them open a little before the end of the venue
      const dry = average.slice(0, Math.ceil(balance.TOOLS.end * average.length)).map((row) => (row.bought.length ? '1' : '0')).join('');
      assert.ok(!/0000/.test(dry), `never four levels in a row without: ${dry}`);
    });
  });
}

/* -------------------------------------------------------------------- main */

async function loadAll() {
  globalThis.location ??= { search: '?debug=1&show=court,guide,fests' };     // what waits for its day (upcoming.js) is tested too
  data = await load('data.js');
  ({ createSim, levelVariants, dishIngredients } = await load('sim.js'));
  saves = await load('save.js');
  growth = await load('growth.js');
  ({ createTutorial } = await load('tutorial.js'));
  powersOf = await load('powers.js');
  comingOf = await load('coming.js');
  collection = await load('collection.js');
  bosses = await load('boss.js');
  guestbook = await load('guestbook.js');
  happens = await load('happenings.js');
  heroOf = await load('hero.js');
  dishesOf = await load('../ui/dishes.js');
  balance = await load('balance.js');
  dailyOf = await load('daily.js');
  businessOf = await load('business.js');
  staffOf = await load('staff.js');
  fitOf = await load('fitout.js');
  nameOf = await load('shopname.js');
  festsOf = await load('fests.js');
  dishOf = await load('dishup.js');
  loginOf = await load('login.js');
  adsOf = await load('ads.js');
  grandmaOf = await load('grandma.js');
  lifeOf = await load('../life.js');
  gemsOf = await load('gems.js');
  mailOf = await load('mail.js');
  passOf = await load('pass.js');
  cardsOf = await load('cards.js');
  sheetOf = await load('cheatsheet.js');
  unlocksOf = await load('unlocks.js');
  codesOf = await load('codes.js');
  starterOf = await load('starter.js');
  courtOf = await load('foodcourt.js');
  deliveryOf = await load('delivery.js');
  guardData = await load('guard-data.js');
  guardRun = await load('guard-run.js');
  guardOf = await load('guard.js');
  layouts = await load('layouts.js');
  dims = await load('../art/dims.js');
  stage = data.STAGES.hawker;
}

// What takes long, each in a thread of its own: { career: index in EVERYBODY } or { later: day, who, seeds, stage? }.
const EVERYBODY = [...PLAYERS, PLAIN_PLAYER, SLEEPY_PLAYER];
const THREADS = Math.max(1, Math.min(4, require('node:os').availableParallelism() - 1));

if (!isMainThread) {
  loadAll().then(() => {
    lived = liveFor(LIFE_DAYS);
    parentPort.on('message', (job) => parentPort.postMessage('career' in job ? career(EVERYBODY[job.career]) : laterRuns(job.later, EVERYBODY[job.who], SEEDS.slice(0, job.seeds))));
    parentPort.postMessage('ready');
  });
}

function runJobs(jobs) {
  const results = new Array(jobs.length);
  let next = 0;
  return new Promise((resolve, reject) => {
    let running = Math.min(THREADS, jobs.length);
    for (let i = running; i > 0; i--) {
      const worker = new Worker(__filename);
      let at = -1;
      worker.on('error', reject);
      worker.on('message', (answer) => {
        if (at >= 0) results[at] = answer;
        at = next++;
        if (at < jobs.length) { worker.postMessage(jobs[at]); return; }
        worker.terminate();
        if (--running === 0) resolve(results);
      });
    }
  });
}
// A career from another thread names its levels: here they are the level objects of this one again.
const ownLevels = (rows) => rows.map((row, i) => ({ ...row, level: allLevels()[i].level }));

async function main() {
  await loadAll();

  if (process.argv.includes('--endless')) {   // only 不打烊, for tuning it
    endlessTests();
    console.log(outcome.failed.length ? 'failed' : 'passed');
    return;
  }
  if (process.argv.includes('--happen')) {    // only what comes by, for tuning it
    happeningTests();
    console.log(outcome.failed.length ? 'failed' : 'passed');
    return;
  }
  if (process.argv.includes('--boss')) {      // only the big guests, for tuning them: won, how content at the end, lost customers, seconds
    lifeTest();
    bossTable();
    return;
  }
  if (process.argv.includes('--guard')) {     // only 外卖守店 and 升星
    guardTests();
    console.log(`${outcome.passed ?? '?'} passed, ${outcome.failed.length} failed`, outcome.failed.map((one) => one.stack ?? one.error?.stack ?? JSON.stringify(one)).join('\n'));
    return;
  }
  if (process.argv.includes('--court')) {     // only 美食中心, for tuning it
    courtTable(courtRuns(COURT_MENUS, COURT_DAYS, 3));
    courtBalance();
    console.log(outcome.failed.length ? 'failed' : 'passed');
    return;
  }
  if (process.argv.includes('--rhythm')) {    // only what the average player buys after which level, for tuning prices: S three or more, 1 some, 0 nothing
    const [rows] = await runJobs([{ career: 1 }]);
    for (const stageId of builtStages()) console.log(stageId.padEnd(11), rows.filter((row) => row.stageId === stageId).map((row) => (row.bought.length > 2 ? 'S' : row.bought.length > 0 || row.soldOut ? '1' : '0')).join(''));
    process.exit(0);
  }
  // the long ones start first; the rule tests run meanwhile
  const JOBS = [{ career: 0 }, { career: 1 }, { career: 2 }, { career: 3 }, { later: LATER[1], who: 0, seeds: 3 }, { later: LATER[2], who: 1, seeds: 3 }, { later: LATER.at(-1), who: 4, seeds: 3 }];
  const quick = process.argv.includes('--rules');      // the rules alone, in seconds; before an update everything runs
  const growth = process.argv.includes('--growth'), jobs = quick ? null : runJobs(growth ? GROWTH_JOBS : JOBS);
  recipeTests();
  slotTests();
  customerTests();
  stationTests();
  hintTests();
  saveTests();
  tutorialTests();
  powerTests();
  heroTests();
  dailyTests();
  bossTests();
  happeningTests(!quick);
  codeTests();
  shopTests();
  lifeTest();
  courtTests();
  guardTests();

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

  if (growth) {      // takings of the players at their first visit and later
    const got = await jobs, first = got.slice(0, 3).map((rows) => rows.map((row) => row.average)), bare = got[3].map((row) => row.average), later = got.slice(4);
    console.log(`${'level'.padEnd(14)}plain | first visit: strong average weak | then, as shares of the strong player's first visit: ${GROWTH_JOBS.slice(4).map(({ later: day, who }) => `${EVERYBODY[who].name} ${day}`).join(', ')}`);
    allLevels().forEach(({ level }, i) => {
      const base = first[0][i], part = (value) => pad((value / base).toFixed(2), 5);
      console.log(`${level.id.padEnd(14)}${part(bare[i])} | ${pad(base.toFixed(0), 5)} ${first.map((rows) => part(rows[i])).join('')} | ${later.map((money) => part(money[i])).join('')}`);
    });
    return;
  }
  if (quick) {
    console.log(`\nrules only: ${outcome.passed} passed, ${outcome.failed.length} failed${outcome.failed.length ? `:\n  ${outcome.failed.join('\n  ')}` : ''}`);
    process.exit(outcome.failed.length ? 1 : 0);
  }
  const [strong, average, weak, bare, month, twoMonths, asleep] = await jobs;
  const careers = [strong, average, weak].map(ownLevels), plain = ownLevels(bare);
  const failedBefore = outcome.failed.length;
  calibrationTests(careers, { month, twoMonths, asleep, plain });
  test('nobody is stuck: ordinary hands pass every level without a skill, a packet or a bag', () => {
    const failed = plain.filter((row) => row.fewestStars < 1).map((row) => row.level.id);
    assert.deepEqual(failed, []);
  });
  catchUpTests(plain);
  endlessTests();
  courtBalance();
  printTable(careers);
  if (process.argv.includes('--suggest') || outcome.failed.length > failedBefore) {
    console.log('\nSuggested stars (paste them into the level tables where they differ, then run again):');
    for (const { level, stars } of suggestStars(careers, plain)) {
      const differs = stars.join() !== level.stars.join();
      console.log(`${level.id.padEnd(12)} stars: [${stars.join(', ')}],${differs ? `   // now ${level.stars.join(', ')}` : ''}`);
    }
  }

  console.log(`\n${outcome.passed} tests passed, ${outcome.failed.length} failed${outcome.failed.length ? `:\n  ${outcome.failed.join('\n  ')}` : ''}`);
  process.exit(outcome.failed.length ? 1 : 0);
}

module.exports = { ready: async () => { await loadAll(); return data; }, playLevel };       // for freeplayer.cjs
if (isMainThread && require.main === module) main().catch((err) => {
  console.error(err);
  process.exit(1);
});
