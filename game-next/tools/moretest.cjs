#!/usr/bin/env node
// Davy's second batch: 任务 of the week, 成就, 三餐, 关卡礼包, the shelf, 礼包 of an event, 金币挑战. On its own because the rest of the tests
// run as the live game does, without it (src/upcoming.js).   node tools/moretest.cjs [--runs N]      --runs: how often 金币挑战 is won, by stage
globalThis.location ??= { search: '?debug=1&show=ss,fests,court,guide,rank,more,two' };
const assert = require('node:assert/strict'), path = require('path'), { pathToFileURL } = require('url'), sims = require('./simtest.cjs'), { playGuard } = require('./guardbot.cjs');
const load = (file) => import(pathToFileURL(path.join(__dirname, '..', 'src', file)).href), DAY = 86400000, START = new Date(2026, 0, 5, 12).getTime(), failed = []; let passed = 0;
function test(name, body) { try { body(); passed++; console.log(`ok    ${name}`); } catch (error) { failed.push(name); console.log(`FAIL  ${name}\n      ${String(error.stack).split('\n').slice(0, 9).join('\n      ')}`); } }

(async () => {
  const data = await sims.ready(), names = ['daily', 'deeds', 'meals', 'offers', 'fests', 'coinrun', 'save', 'staff', 'guard', 'guard-data', 'guard-run', 'rankboard', 'gems', 'cards'];
  const [daily, deeds, meals, offers, fests, coin, saves, staff, guard, tables, run, boards] = await Promise.all(names.map((name) => load(`game/${name}.js`))), { createLife } = await load('life.js');
  const store = () => { const items = new Map(); return saves.createStore({ getItem: (key) => items.get(key) ?? null, setItem: (key, value) => { items.set(key, value); }, removeItem: (key) => { items.delete(key); } }); };
  const again = (save) => { const box = store(); box.save(save); return box.load(); };
  const upTo = (stageId, n, save = saves.defaultSave()) => { for (const id of data.STAGE_ORDER) { for (const [i, level] of data.STAGES[id].levels.entries()) { if (id === stageId && i >= n) return save; save.stars[level.id] = 3; } if (id === stageId) return save; } return save; };

  if (process.argv.includes('--runs')) {
    const times = Number(process.argv[process.argv.indexOf('--runs') + 1]) || 20, menu = (n) => tables.FOOD_IDS.filter((id) => n >= 1).map((id) => ({ id, grade: 1 }));
    for (const n of [1, 3, 5, 8, 10, 15, 20, 24, 30, 40, 50, 60, 80, 100]) {
      const own = menu(n), show = [];
      for (const [who, how] of [['strengthens one', { focus: 'best', aims: 1 }], ['takes anything', { focus: null, aims: 1 }], ['looks on', { focus: null, aims: 0 }]]) {
        let won = 0, secs = 0, stars = 0;
        for (let seed = 1; seed <= times; seed++) { const pick = [own.find(({ id }) => id === tables.BASE), ...own.filter(({ id }) => id !== tables.BASE && tables.attacks(id)).slice((seed % 3), (seed % 3) + 3), ...own.filter(({ id }) => !tables.attacks(id)).slice(0, 2)].filter(Boolean); const res = playGuard({ run }, { stage: n, menu: pick, seed, rounds: coin.COINRUN.rounds, levels: coin.COINRUN.levels, bosses: [coin.bossAt(n)], tough: tables.stageAt(n).tough * coin.COINRUN.soft, ...how }); won += res.won; stars += res.stars; secs += res.seconds; }
        show.push(`${who} ${String(Math.round((won / times) * 100)).padStart(3)} % (${Math.round(secs / times)} s)`);
      }
      console.log(String(n).padStart(3), String(coin.coinsAt(n)).padStart(7), show.join('  '));
    }
    return;
  }

  test('a new save and one from before have everything; what is stored comes back the same', () => {
    const save = saves.defaultSave(); assert.deepEqual(again(save), save);
    Object.assign(save, { deeds: { win100: true }, meals: { at: 60000, box: [0, 2] }, offers: { 'hawker-10': true }, shelf: { week: '2026-01-05', w: { hire: 2 }, month: '2026-01', m: {} }, coin: { won: 12 }, week: { id: '2026-01-05', points: 40, chests: [true], done: { win: 3 }, spend: 10000 } });
    assert.deepEqual(again(save), save);
    const odd = again({ ...save, deeds: { win100: 1 }, meals: { at: -4, box: [7, 'x', 1] }, offers: [], shelf: 'x', coin: { won: 1e9 } });
    assert.deepEqual([odd.deeds, odd.meals, odd.offers, odd.shelf, odd.coin.won], [{}, { at: 0, box: [1] }, {}, offers.readShelf(null), 100]);
  });
  test('the week: tasks count what was done, each once ten points; what is not open is not there; a new week begins empty', () => {
    const early = upTo('hawker', 8), late = upTo('kopitiam', 20); late.hero.xp = 1e6;
    const ids = (save) => daily.weekTasks(save, data, START).map(({ id }) => id);
    assert.ok(!ids(early).includes('hire') && !ids(early).includes('guard') && ids(early).includes('win')); assert.equal(ids(late).length, daily.WEEK_TASKS.length);
    assert.equal(daily.weekTasks(late, data, START).find(({ id }) => id === 'spend').goal, 50000);
    const res = daily.note(late, data, START, { win: 39 }); assert.deepEqual(res.tasks.filter((id) => id.startsWith('week')), []);
    assert.deepEqual(daily.note(late, data, START, { win: 1 }).tasks.filter((id) => id.startsWith('week')), ['week:win']); assert.equal(late.week.points, 10);
    assert.deepEqual(daily.note(late, data, START, { win: 5 }).tasks, []); assert.equal(late.week.points, 10);
    daily.week(late, START + 7 * DAY); assert.deepEqual([late.week.points, late.week.done], [0, {}]);
    const old = upTo('hawker', 10); old.week = { id: daily.weekOf(START), points: 120, chests: [true] }; daily.weekTasks(old, data, START); assert.deepEqual([old.week.points, old.week.done, old.week.spend], [120, {}, 2000]);
  });
  test('half an hour a day opens the last chest of the week', () => {
    // 80 points a day is what 30 minutes bring (S/ux: 550 in a week with a day of rest), and half of the tasks of the week
    assert.ok(550 + 5 * daily.TASK_POINTS >= daily.WEEK_CHESTS.at(-1).at);
  });
  test('成就: ten, each taken once, everything arrives; what waits stands first and what is behind him last', () => {
    const save = upTo('kopitiam', 60); assert.equal(deeds.DEEDS.length, 10);
    assert.ok(deeds.deedsWaiting(save)); assert.equal(deeds.deedsState(save)[0].ready, true);
    const gems = save.gems; assert.deepEqual(deeds.takeDeed(save, 'win100').ok, true); assert.equal(save.gems - gems, 200); assert.equal(deeds.takeDeed(save, 'win100').reason, 'taken'); assert.equal(deeds.takeDeed(save, 'level30').reason, 'goal');
    assert.equal(deeds.deedsState(save).at(-1).id, 'win100');
    save.kit.skillLv.freeze = 60; save.guard.stage = 30; deeds.takeDeed(save, 'skill60'); deeds.takeDeed(save, 'guard30'); assert.deepEqual([staff.stockOf(save, 'scroll'), staff.stockOf(save, 'hireTop')], [2, 3]);
    for (const { goal, have } of deeds.DEEDS) assert.ok(goal > 0 && Number.isFinite(have(saves.defaultSave())));
  });
  test('三餐: one waits at the start, three a day after it, thirty at most; eating never throws one away', () => {
    const save = saves.defaultSave(), at = (day, hour) => new Date(2026, 0, 5 + day, hour).getTime();
    assert.deepEqual(meals.mealState(save, at(0, 9)).box.map(({ id }) => id), ['breakfast']); assert.equal(meals.mealState(save, at(0, 9)).next.id, 'lunch'); assert.equal(meals.mealState(save, at(0, 9)).next.seconds, 3 * 3600);
    assert.equal(meals.mealState(save, at(0, 7)).next.id, 'breakfast'); assert.equal(meals.mealState(save, at(0, 7)).next.seconds, 3600); assert.equal(meals.mealState(save, at(0, 23)).next.seconds, 9 * 3600);
    assert.equal(meals.mealState(save, at(0, 12)).box.length, 3); assert.equal(meals.mealState(save, at(1, 20)).box.length, 6); assert.equal(meals.mealState(save, at(0, 5)).box.length, 6);
    assert.equal(meals.mealState(save, at(60, 12)).box.length, 30);
    save.stamina = { have: 100, at: at(60, 12) }; const one = meals.eatMeals(save, data, at(60, 12), 0); assert.deepEqual([one.count, one.stamina, save.meals.box.length], [1, 30, 29]);
    const all = meals.eatMeals(save, data, at(60, 12)); assert.equal(all.count, 28); assert.equal(all.stamina, 28 * 30); assert.equal(save.meals.box.length, 1); assert.equal(meals.eatMeals(save, data, at(60, 12)).reason, 'full');
  });
  test('关卡礼包 and the shelf: at half of their worth or below, once, only with enough 钻石', () => {
    const worth = { hireTop: 300, hire: 60, shardTicket: 60, hammer: 180, scroll: 180, jokerA: 600, ticket: 40 }, of = (gift) => (gift.kind === 'stock' ? worth[gift.id] * gift.count : gift.kind === 'ticket' ? 40 * gift.count : gift.kind === 'coins' ? gift.amount / (gift.amount > 12000 ? 75 : 49) : 0);
    for (const { at, gems, gifts } of offers.OFFERS) { const sum = gifts.reduce((all, gift) => all + of(gift), 0); assert.ok(gems <= sum * 0.53, `${at} ${gems} of ${sum}`); const [id, n] = at.split('-'); assert.ok(data.STAGES[id].levels[n - 1], at); }
    for (const list of Object.values(offers.SHELF)) for (const { id, gems, gift } of list) if (of(gift)) assert.ok(gems <= of(gift) / 2, id);
    const save = upTo('hawker', 25); save.gems = 400;
    assert.equal(offers.buyOffer(save, 'hawker-40').reason, 'closed'); assert.ok(offers.buyOffer(save, 'hawker-25').ok); assert.deepEqual([save.gems, staff.stockOf(save, 'hire')], [100, 5]); assert.equal(offers.buyOffer(save, 'hawker-25').reason, 'taken'); assert.equal(offers.buyOffer(save, 'hawker-10').missing, 50);
    assert.deepEqual(offers.offersShown(save).map(({ at }) => at), ['hawker-10', 'hawker-25', 'hawker-40']);
    save.gems = 5000; assert.ok(offers.buyShelf(save, START, 'week', 'freeHire').ok); assert.equal(offers.buyShelf(save, START, 'week', 'freeHire').reason, 'limit'); assert.equal(save.gems, 5000);
    offers.buyShelf(save, START, 'week', 'hire'); offers.buyShelf(save, START, 'week', 'hire'); assert.equal(offers.buyShelf(save, START, 'week', 'hire').reason, 'limit'); assert.ok(offers.buyShelf(save, START + 7 * DAY, 'week', 'hire').ok);
    assert.ok(offers.buyShelf(save, START, 'month', 'hammer').ok); assert.equal(offers.buyShelf(save, START + 7 * DAY, 'month', 'hammer').reason, 'limit'); assert.ok(offers.buyShelf(save, START + 40 * DAY, 'month', 'hammer').ok);
  });
  test('礼包 of an event: the present once a day, the others three times while it runs, then anew', () => {
    const save = upTo('hawker', 30), week = (n, day = 0) => START + (7 * n + day) * DAY; save.gems = 1e5; save.fest = { ...fests.freshFest(), from: daily.dayOf(START) };
    assert.equal(fests.packState(save, week(0)).length, 4); assert.ok(fests.buyPack(save, week(0), 'day').ok); assert.equal(fests.buyPack(save, week(0), 'day').reason, 'limit'); assert.ok(fests.buyPack(save, week(0, 1), 'day').ok); assert.equal(save.gems, 1e5);
    for (let i = 0; i < 3; i++) assert.ok(fests.buyPack(save, week(0), 'two').ok); assert.equal(fests.buyPack(save, week(0), 'two').reason, 'limit'); assert.equal(staff.stockOf(save, 'hireTop'), 9);
    assert.deepEqual(again(save).fest, save.fest);
    fests.settleFest(save, data, week(1)); assert.equal(fests.packState(save, week(1)).find(({ id }) => id === 'two').gifts[0].id, 'shardTicket'); assert.ok(fests.buyPack(save, week(1), 'two').ok);
  });
  test('金币挑战: three wins a day, a loss costs nothing, the first win pays three times; it follows the 外卖 of the player', () => {
    const save = saves.defaultSave(), over = (stage, won) => coin.applyCoin(save, { stage, won }, START); assert.equal(coin.coinState(save, START).open, false);
    save.guard.stage = 5; assert.deepEqual([coin.coinState(save, START).open, coin.coinState(save, START).stage], [true, 1]);
    assert.deepEqual([over(1, false).coins, coin.coinState(save, START).left], [0, 3]); assert.equal(over(1, true).coins, 3 * coin.coinsAt(1)); assert.equal(coin.sweepCoin(save, START).coins, coin.coinsAt(1)); over(2, true); assert.equal(over(3, true).coins, 0); assert.equal(coin.sweepCoin(save, START).reason, 'limit');
    assert.equal(save.coins, 3 * coin.coinsAt(1) + coin.coinsAt(1) + 3 * coin.coinsAt(2)); assert.ok(coin.sweepCoin(save, START + DAY).ok);
    save.guard.stage = 40; assert.deepEqual([coin.coinState(save, START).stage, coin.coinState(save, START).won], [36, 35]); save.guard.stage = 100; save.coin.won = 100; assert.ok(coin.coinState(save, START).all);
  });
  test('最强榜: a hundred and the player, from the best down, no gap', () => {
    for (const kind of boards.BESTS) { const rows = boards.strongest(kind, 1, { name: 'me', who: 'chen' }, { levels: 295, might: (n) => tables.stageAt(n).might }); assert.equal(rows.length, 101); assert.ok(rows.at(-1).mine); for (let i = 1; i < rows.length; i++) assert.ok(rows[i].value <= rows[i - 1].value); assert.ok(boards.strongest(kind, 1e9, { name: 'me', who: 'chen' }, { levels: 295, might: () => 5 })[0].mine); }
  });
  test('through the callbacks of the game: counted, booked, stored', () => {
    let kept = 0; const save = upTo('kopitiam', 30), life = createLife({ data, getSave: () => save, keep: () => { kept++; }, random: () => 0.4 }), on = life.callbacks; life.begin(save); save.gems = 1e5; save.guard.stage = 12; save.coins = 1e6; staff.addStock(save, 'hire', 10);
    assert.ok(on.hireStaff(10, 'coins').ok); on.takeDeed('serve10k'); assert.ok(on.eatMeals().ok || on.eatMeals().reason === 'full'); assert.ok(on.buyOffer('hawker-10').ok); assert.ok(on.buyShelf('month', 'scroll').ok); assert.ok(on.coinDone({ stage: 8, won: true }).coins > 0); assert.ok(on.coinSweep().ok);
    on.guardDone({ stage: 1, won: true, stars: 3, best: 1, sent: 5, bosses: 0, late: 0, rounds: 8, of: 8, counter: 5, orders: 1, tips: 0, dealt: [] }); assert.equal(save.week.done.guard, 1); assert.ok(save.week.done.hire > 0); assert.equal(save.ever.counts.guard, 1);
    life.raised({ steps: 3, price: 500 }); assert.equal(save.week.done.dish, 3); assert.ok(kept > 6);
  });
  console.log(`${passed} passed, ${failed.length} failed`); process.exitCode = failed.length ? 1 : 0;
})();
