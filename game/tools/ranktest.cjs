#!/usr/bin/env node
// 排名: who stands where, what a place brings, the letter at the end of an event and what comes out of it. On its own because the
// rest of the tests run as the live game does, without it (src/upcoming.js).   node tools/ranktest.cjs
globalThis.location ??= { search: '?debug=1&show=ss,fests,court,guide,rank' };
const assert = require('node:assert/strict'), path = require('path'), { pathToFileURL } = require('url'), sims = require('./simtest.cjs');
const load = (file) => import(pathToFileURL(path.join(__dirname, '..', 'src', file)).href), DAY = 86400000, START = new Date(2026, 0, 5, 12).getTime(), failed = []; let passed = 0;
function test(name, body) { try { body(); passed++; console.log(`ok    ${name}`); } catch (error) { failed.push(name); console.log(`FAIL  ${name}\n      ${String(error.stack).split('\n').slice(0, 9).join('\n      ')}`); } }

(async () => {
  const data = await sims.ready(), [ranks, boards, fests, saves, login, staff] = await Promise.all(['game/ranks.js', 'game/rankboard.js', 'game/fests.js', 'game/save.js', 'game/login.js', 'game/staff.js'].map(load)), { RANK, PRIZES, standing, prizeAt, prizeOf, rankLetter } = ranks;
  const others = (...points) => points.map((p, i) => ({ name: 'x' + i, who: 'chen', points: p, at: i }));
  const store = () => { const items = new Map(); return saves.createStore({ getItem: (key) => items.get(key) ?? null, setItem: (key, value) => { items.set(key, value); }, removeItem: (key) => { items.delete(key); } }); };

  test('eight prizes without a gap from 1 to 100, each better than the next', () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 10, 11, 20, 21, 50, 51, 100, 101, 0].map(prizeAt), [0, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, -1, -1]);
    for (let i = 1; i < PRIZES.length; i++) for (const key of ['gems', 'cards', 'coins', 'rare']) assert.ok(PRIZES[i][key] < PRIZES[i - 1][key], `${i} ${key}`);
    assert.ok(PRIZES.at(-1).gems >= 100);
  });
  test('each event brings its own kind of thing; coins grow by the month and stop after a year', () => {
    assert.deepEqual([prizeOf(0, 0).pickS, prizeOf(1, 0).scroll, prizeOf(2, 0).hammer, prizeOf(1, 0).pickS, prizeOf(0, 0).hammer], [1, 10, 10, undefined, undefined]);
    assert.equal(prizeOf(0, 0, 0).money, 50000); assert.equal(prizeOf(0, 0, 4).money, 100000); assert.equal(prizeOf(0, 0, 500).money, 600000);
  });
  test('the board: under 300 points nobody is on it; equal points: who was first; how much is missing to the next prize is enough to get there', () => {
    const low = standing(others(500, 299), { points: 200 }); assert.deepEqual([low.rows.length, low.mine, low.next.points], [1, null, 100]);
    assert.equal(standing(others(500, 400), { points: 400, at: 99 }).mine.place, 3);
    const field = others(...Array.from({ length: 150 }, (_, i) => 4000 - i * 20));
    for (const points of [300, 1100, 2100, 3050, 3640, 3900, 3985, 4000, 9999]) {
      const { mine, next } = standing(field, { points, at: 999 });
      if (!next) { assert.equal(mine.place, 1); continue; }
      const then = standing(field, { points: points + next.points, at: 999 }), before = standing(field, { points: points + next.points - 1, at: 999 });
      assert.ok(then.mine.place <= next.place && (!before.mine || before.mine.place > next.place), `${points}: ${JSON.stringify(next)} -> ${then.mine.place}, ${before.mine?.place}`);
    }
    assert.equal(standing(others(...Array(400).fill(900)), { points: 5000 }).rows.length, RANK.room);
  });
  test('the made-up board: no name twice, points only grow, and at the end they stand as the letter counts them', () => {
    const save = saves.defaultSave(); save.fest = { ...fests.freshFest(), from: fests.shift ? new Date(START).toISOString().slice(0, 10) : '', n: 0, points: 900 };
    const names = boards.board(save, START).map(({ name }) => name); assert.equal(new Set(names).size, names.length);
    let last = null; for (let d = 0; d < 7; d++) { const now = boards.board(save, START + d * DAY).map(({ points }) => points); if (last) now.forEach((points, i) => assert.ok(points >= last[i])); last = now; }
    boards.board(save, START, { over: true }).forEach(({ points }, i) => assert.ok(points >= last[i]));
  });
  test('the letter: what is on the page is in it, it survives being saved, and all of it arrives', () => {
    for (let at = 0; at < 3; at++) PRIZES.forEach(({ to }, i) => {
      const letter = rankLetter(at, to, '2026-01-12'), prize = prizeOf(at, i, at), box = store(), save = saves.defaultSave(); save.mail.box = [letter]; box.save(save);
      const back = box.load(); assert.deepEqual(back.mail.box, [letter], `${at} ${i}`);
      const was = structuredClone(back);
      fests.giveGifts(back, letter.gifts);
      assert.equal(back.gems - was.gems, prize.gems); assert.equal(back.login.cards - (was.login.cards ?? 0), prize.cards); assert.equal(letter.coins, prize.money);
      assert.deepEqual([back.fest.picks.S, back.fest.picks.A, back.fest.lot], [prize.pickS ?? 0, prize.pickA ?? 0, prize.lotS ?? 0]);
      for (const id of ['hireTop', 'scroll', 'hammer']) assert.equal(staff.stockOf(back, id) - staff.stockOf(was, id), prize[id] ?? 0, `${at} ${i} ${id}`);
    });
    assert.equal(rankLetter(0, 101, ''), null); assert.equal(rankLetter(0, 0, ''), null);
    const save = saves.defaultSave(); save.login.cards = 500; const dish = Object.keys(data.RECIPES)[0], { ok, gifts } = login.chooseCards(save, data, dish); assert.ok(ok && gifts.reduce((sum, { count }) => sum + count, 0) >= 500 && save.login.cards === 0);
  });
  console.log(`\nranks: ${passed} passed, ${failed.length} failed${failed.length ? `:\n  ${failed.join('\n  ')}` : ''}`);
  process.exit(failed.length ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
