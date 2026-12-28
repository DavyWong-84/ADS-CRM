#!/usr/bin/env node
// SS: how one is made, his stars, the hidden six, where the two materials come from, and what all that does in a level and in 外卖守店.
// On its own because the rest of the tests run as the live game does, without SS (src/upcoming.js).   node tools/sstest.cjs
globalThis.location ??= { search: '?debug=1&show=ss,fests,court,guide' };
const assert = require('node:assert/strict'), path = require('path'), { pathToFileURL } = require('url'), { playGuard } = require('./guardbot.cjs'), sims = require('./simtest.cjs');
const load = (file) => import(pathToFileURL(path.join(__dirname, '..', 'src', 'game', file)).href);
const NOON = new Date(2026, 0, 5, 12).getTime(), failed = []; let passed = 0;
const dice = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function test(name, body) { try { body(); passed++; console.log(`ok    ${name}`); } catch (error) { failed.push(name); console.log(`FAIL  ${name}\n      ${String(error.stack).split('\n').slice(0, 12).join('\n      ')}`); } }

(async () => {
  const data = await sims.ready(), [staff, balance, fests, saves, guard, tables, run, hero, growth, strength, might, collection] = await Promise.all(['staff.js', 'balance.js', 'fests.js', 'save.js', 'guard.js', 'guard-data.js', 'guard-run.js', 'hero.js', 'growth.js', 'strength.js', 'might.js', 'collection.js'].map(load));
  const { SS, LEGENDS, HIDDEN, RISE, HIGH_STARS, FACES } = staff, S = SS - 1, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
  const house = (list) => { const save = saves.defaultSave(); for (const level of data.STAGES.hawker.levels) save.stars[level.id] = 3; save.staff.list = list.map(([face, grade, up = 0, more = {}], i) => ({ id: i + 1, grade, perk: 'keeper', face, attr: 'craft', ...(up && { up }), ...more })); save.staff.next = list.length + 1; return save; };

  test('S → SS: five stars, ten 厨神令 (a hidden one: fifteen 传说火种) and a million coins; the stars above five are not lost', () => {
    for (const [face, id, count] of [[4, 'token', 10], [HIDDEN.from + 2, 'ember', 15]]) for (let up = 0; up <= 10; up++) {
      const save = house([[face, S, up, { gx: 77 }], [face, S]]); save.coins = 1000000;
      const refused = () => staff.rise(save, 1).reason;
      if (up < 5) { staff.addStock(save, id, count); assert.equal(refused(), 'stars'); continue; }
      staff.addStock(save, id === 'token' ? 'ember' : 'token', 99); staff.addStock(save, id, count - 1);
      assert.equal(refused(), id); staff.addStock(save, id, 1); save.coins--; assert.equal(refused(), 'coins'); save.coins++;
      assert.ok(staff.riseState(save, 1).ready && staff.rise(save, 1).ok);
      const [one, other] = save.staff.list;
      assert.deepEqual([one.grade, one.up ?? 0, one.gx, one.face, other.grade, save.coins, staff.stockOf(save, id)], [SS, [0, 1, 1, 2, 3, 3][up - 5], 77, face, S, 0, 0]);
      assert.equal(refused(), 'grade');
    }
  });
  test('SS: +35 % a shop, a hidden one +50; as an S +24 and +30; the attributes of the 头家 as before, a hidden one two of them', () => {
    const worth = (face, grade) => staff.worth({ face, grade, attr: 'craft', perk: 'keeper' });
    assert.deepEqual([worth(3, S), worth(13, S), worth(3, SS), worth(13, SS)].map(({ income, points, attrs }) => [income, points, attrs.length]), [[0.24, 3, 1], [0.3, 3, 2], [0.35, 3, 1], [0.5, 6, 2]]);
    for (let face = HIDDEN.from; face < FACES; face++) { const { attrs } = worth(face, SS); assert.ok(attrs.length === 2 && attrs[0] !== attrs[1] && !attrs.includes('agility'), `${face} ${attrs}`); }
  });
  test('SS: each of the eighteen has a gift of his own, stronger than as an S; twice the same person counts once', () => {
    assert.deepEqual([LEGENDS.length, FACES, new Set(LEGENDS.map(({ key }) => key)).size], [18, 18, 18]);
    LEGENDS.forEach(({ key }, face) => {
      const steps = balance.LEGEND[key], low = steps[0], high = steps.at(-1), as = (grade) => staff.legendOf({ grade, face });
      if (face === HIDDEN.from) { assert.deepEqual([as(S).key, as(S).by, as(SS).key, as(SS).by], ['cards', 1, 'double', 2]); return; }        // he does something else as an SS
      assert.deepEqual([as(S).by, as(SS).by], [low, high], key); assert.ok(high > low && /[\u3400-\u9fff]/.test(as(SS).line) && !/undefined|NaN/.test(as(S).line + as(SS).line), as(SS).line);
      assert.equal(staff.legendPowers(house([[face, S], [face, SS], [face, SS]]))[key], high, key);
    });
  });
  test('SS: five stars, with 2, 4, 6, 8, 10 S of any kind; ten in a hundred each', () => {
    assert.deepEqual([HIGH_STARS.most, HIGH_STARS.glow, HIGH_STARS.robe], [5, 3, 5]);
    const save = house([[0, SS], ...Array.from({ length: 34 }, (_, i) => [i % 12, S])]); save.coins = 1e9; let left = 34;
    for (let up = 0; up < 5; up++) {
      const state = staff.starState(save, 1); assert.deepEqual([state.need.any + (state.need.same ?? 0), state.coins, state.most], [(up + 1) * 2, (up + 1) * 300000, 5]);
      near(staff.starPlus(up, SS), up * 0.1);
      const picks = staff.starFill(save, 1), spare = save.staff.list.filter((one) => one.id !== 1 && !picks.includes(one.id)); for (let i = 0; i < picks.length; i++) picks[i] ??= spare.shift().id;
      assert.ok(staff.starUp(save, 1, picks).ok, `${up}`); left -= (up + 1) * 2; assert.deepEqual([save.staff.list.length - 1, save.staff.list[0].up], [left, up + 1]);
    }
    assert.equal(staff.starState(save, 1).need, null); near(staff.starPlus(5, SS), 0.5);
    const kept = saves.createStore({ getItem: () => null, setItem() {}, removeItem() {} }, 'x'); kept.save?.(save);
  });
  test('the hidden six: never drawn or merged; 3000 积分 bring one, none twice before all six are there', () => {
    const random = dice(4), save = house([]); save.coins = 1e12; save.gems = 1e9; const seen = new Set();
    for (let i = 0; i < 40; i++) { const res = staff.hire(save, 200, random, 10, 'gems'); for (const one of res.list) if (!one.look) assert.ok(one.face < HIDDEN.from && one.grade <= S); save.staff.list = []; }
    save.staff.list = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, grade: 3, perk: 'keeper', face: i % 2, attr: 'craft' })); save.staff.next = 13; staff.addStock(save, 'nest', 50);
    save.staff.list = []; save.fest.score = 3000 * 6 + 5;
    const goods = Object.fromEntries(fests.scoreShop(save, NOON).map(({ id, price }) => [id, price])); assert.deepEqual([goods.token, goods.ember, goods.hidden], [100, 150, 3000]);
    for (let i = 0; i < 6; i++) { const res = fests.buyScore(save, NOON, 'hidden', random); assert.ok(res.ok, res.reason); }
    for (const one of save.staff.list) { seen.add(one.face); assert.ok(one.grade === S && one.face >= HIDDEN.from); }
    assert.deepEqual([seen.size, save.fest.score, fests.buyScore(save, NOON, 'token', random).reason], [6, 5, 'score']);
    save.fest.score = 250; assert.ok(fests.buyScore(save, NOON, 'token', random).ok && fests.buyScore(save, NOON, 'ember', random).ok); assert.deepEqual([staff.stockOf(save, 'token'), staff.stockOf(save, 'ember'), save.fest.score], [1, 1, 0]);
  });
  test('辣椒佬 comes by himself: the boss of the 30th stage, 500 plates of 小炒, thirty in a row; once; a house that is full makes him wait', () => {
    const { COMES } = tables, random = dice(3), result = { stage: 30, won: true, stars: 2, sent: 900, late: 0, best: 40, bosses: 3, rounds: 20, of: 20, counter: 5000, orders: 900, tips: 0, left: 1, dealt: [{ id: 'ohchien', sent: 499 }, { id: 'ckt', sent: 80 }] };
    const save = house([[0, S]]); save.guard.stage = 29;
    assert.equal(guard.applyGuard(save, random, result).comer, null); assert.deepEqual(guard.comesState(save).fry, [499, 500]);
    save.staff.list = Array.from({ length: staff.HIRE.most }, (_, i) => ({ id: i + 1, grade: 0, perk: 'keeper', face: 0, attr: 'craft' })); save.staff.next = 200;
    assert.equal(guard.applyGuard(save, random, result).comer, null); save.staff.list.pop();
    const one = guard.applyGuard(save, random, result).comer; assert.ok(one && one.face === COMES.face && one.grade === S); save.staff.list.length = 5;
    assert.equal(guard.applyGuard(save, random, result).comer, null, 'once');
  });
  test('the big boss of every tenth stage leaves two 厨神令, the first time only', () => {
    const save = house([[0, S]]), random = dice(8), won = (stage) => { save.guard.stage = Math.max(save.guard.stage, stage - 1); return guard.applyGuard(save, random, { stage, won: true, stars: 1, sent: 10, late: 0, best: 5, bosses: 1, rounds: 8, of: 8, counter: 50, orders: 10, tips: 0, left: 1 }).gifts.filter(({ what }) => what === 'token').reduce((sum, { count }) => sum + count, 0); };
    assert.deepEqual([won(5), won(10), won(10), won(15), won(20), staff.stockOf(save, 'token')], [0, 2, 0, 0, 2, 4]);
  });
  test('外卖守店: one skill of an SS a run; another one takes its place; what they add to 暴击 is theirs who go along', () => {
    const save = house([[0, SS], [10, SS], [13, SS, 5], [1, S], [2, S], [7, S]]); save.guard.stage = 39;
    const high = () => guard.takenSkills(save, 40).filter(({ grade }) => grade === SS).map(({ id }) => id);
    assert.equal(high().length, 1);
    for (const id of [0, 10, 13, 0]) { if (guard.takenSkills(save, 40).some((one) => one.id === id)) continue; const res = guard.chooseSkill(save, id, 40); assert.ok(res.ok && res.taken); assert.deepEqual(high(), [id]); assert.ok(guard.takenSkills(save, 40).length <= 3); }
    // what they add by being on duty: ordinary SS against a boss, the hidden ones 暴击率 and 暴击伤害, every SS less lost by a hit; the best three count
    const { giftsOf, HIGHS } = strength, [plain, hidden, star] = [[0, SS], [13, SS, 5], [15, S]].map(([face, grade, up = 0]) => giftsOf({ face, grade, up }));
    near(plain.boss, 0.1); near(plain.cut, 0.047); assert.deepEqual([plain.crit, plain.hurt], [0, 0]); near(hidden.crit, 0.075); near(hidden.hurt, 0.45); assert.equal(hidden.boss, 0); near(star.crit, 0.03); near(star.hurt, 0.15); assert.deepEqual([star.lift, star.cut], [0, 0]);
    const of = (list) => { const one = house(list); one.guard.stage = 60; return guard.teamOf(one).force; }, three = of([[0, SS, 5], [1, SS, 5], [2, SS, 5]]), five = of([[0, SS, 5], [1, SS, 5], [2, SS, 5], [4, SS, 5], [5, SS, 5]]);
    near(three.cut, 0.2); near(five.cut, 0.2); near(three.boss, 0.4); assert.ok(HIGHS.most === 3 && of([[0, SS]]).hit > of([[0, S]]).hit);
  });
  test('外卖守店: a run with each of the eighteen ends well, his skill is seen, his 拿手菜 is on the menu, and no boss is burnt down by a skill', () => {
    const { FOOD, SIGNS, SKILLS, BOSS } = tables;
    for (let face = 0; face < FACES; face++) {
      const sign = SIGNS[face]?.dish, dishes = [...new Set([sign, 'ckt', 'ohchien', 'cham', 'toast'].filter(Boolean))].slice(0, 5).map((id) => ({ id, grade: 1, price: 9 })), seen = new Set();
      assert.ok(SKILLS[face] && (face >= HIDDEN.from ? !sign : FOOD[sign]), `${face}`);
      const out = playGuard({ run }, { stage: 30, rep: 90000, seed: face + 5, menu: dishes, skills: [{ id: face, grade: SS, more: 0.3 }], focus: 'best', aims: 1 }, (g, events) => { for (const e of events) if (e.type === 'skill') seen.add(e.who.id); });
      assert.ok(seen.has(face), `${SKILLS[face].name} was never used`);
      for (const key of ['rep', 'sent', 'best', 'counter']) assert.ok(Number.isFinite(out[key]) && out[key] >= 0, `${SKILLS[face].name}: ${key} ${out[key]}`);
      assert.ok(BOSS.fruit[2] <= 0.3 && BOSS.deep <= 0.25);
    }
  });
  test('战斗力: whatever goes up makes it higher; with all of it full 员工, 菜, 建筑 and 技能 weigh about the same with a team of S, and three SS of five stars make the staff the first', () => {
    const { FULL, strengthOf } = strength, skills = Object.keys(collection.openSkills ? Object.fromEntries(collection.openSkills({ ...house([[0, S]]), settings: { unlockAll: true } }, data).map((id) => [id, 1])) : {});
    const full = (grade, up) => { const save = house(Array.from({ length: 20 }, (_, i) => [[0, 1, 2, 4, 5, 6, 7, 8, 9, 11][i % 10], i < 3 ? grade : S, i < 3 ? up : 0, { gx: 1e9 }])); save.guard.stage = 99; guard.trainTeam(save); return save; };
    // what one source alone multiplies: attack x the root of what the shop can take
    const weigh = (save) => { const { rows } = strengthOf(save, guard.teamOf(save)), pick = (id, names) => [rows[id].base, rows[id].more].map((list) => list.filter(([name]) => names.includes(name)).reduce((sum, [, n]) => sum + n, 0)); return pick; };
    const s = weigh(full(S, 0)), ss = weigh(full(SS, 5)), staffHit = s('hit', ['员工力量'])[1]; near(s('trust', ['员工敏捷'])[0] > 0 ? 1 : 0, 1);
    assert.ok(staffHit > FULL.skill.hitMore * 0.7 && staffHit < FULL.skill.hitMore * 1.35, `${staffHit}`); assert.ok(ss('hit', ['员工力量'])[1] > staffHit * 1.6, `${ss('hit', ['员工力量'])[1]} ${staffHit}`);
    const save = house([[0, S], [1, S], [2, 2]]); save.guard.stage = 12; save.coins = 1e9; save.hero.xp = hero.xpFor(20); for (const id of ['ckt', 'ohchien', 'cham', 'bkt']) (save.kit.dishes ??= {})[id] = 5;
    let last = might.mightOf(save, data).total; const more = (what, change) => { change(); const now = might.mightOf(save, data).total; assert.ok(now > last, `${what}: ${last} ${now}`); last = now; };
    for (let i = 0; i < 3; i++) {
      more('dish', () => { save.kit.dishes.ckt++; }); more('aid', () => { save.kit.dishes.bkt += 3; }); more('skill', () => { const id = skills[i] ?? 'freeze'; save.kit.skillLv[id] = (save.kit.skillLv[id] ?? 1) + 2; });
      more('staff', () => { save.staff.list[i].gx = (save.staff.list[i].gx ?? 0) + 4000; guard.trainTeam(save); }); more('level', () => { save.hero.xp = hero.xpFor(hero.heroLevel(save).level + 1); });
      const id = data.STAGE_ORDER[0], tool = saves.upgradesOn(save, id, data).find((up) => saves.upgradeState(save, id, up.id, data).affordable); if (tool) more('tool', () => assert.ok(saves.buyUpgrade(save, id, tool.id, data).ok));
    }
    assert.ok(tables.stageAt(20).might > tables.stageAt(10).might);
  });
  test('in a level: 镬气大师 holds what would burn once, 榴莲王 brings one who pays more, 参巴女王 makes the tips of 镬气全开 bigger', () => {
    const stageId = data.STAGE_ORDER[0], level = data.STAGES[stageId].levels[8], loadoutOf = (list) => { const save = house(list); return hero.addHero(saves.computeLoadout(save, stageId, data), save, data); };
    const plain = loadoutOf([]), [calm, tips, lavish] = [14, 15, 16].map((face) => loadoutOf([[face, SS]]));
    assert.deepEqual([plain.calm || 0, calm.calm, plain.feverTip, tips.feverTip, plain.lavish || 0, lavish.lavish], [0, balance.LEGEND.calm[1], 1, 1 + balance.LEGEND.fever[1], 0, balance.LEGEND.lavish[1]]);
    const play = (loadout, seed) => sims.playLevel({ level, stage: data.STAGES[stageId], loadout, seed, delay: 1.1, mistakes: 0.05 });
    let more = 0, less = 0, burnt = [0, 0]; for (let seed = 1; seed <= 12; seed++) { const a = play(plain, seed), b = play(lavish, seed), c = play(calm, seed); more += b.money; less += a.money; assert.ok(Number.isFinite(b.money) && Number.isFinite(c.money)); burnt[0] += a.burnt ?? 0; burnt[1] += c.burnt ?? 0; }
    assert.ok(more > less * 1.02, `${more} ${less}`); assert.ok(burnt[1] <= burnt[0], burnt.join(' '));
  });
  test('a save with an SS comes back as it was: grade, up to five stars, the hidden faces from S on', () => {
    const items = new Map(), storage = { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => { items.set(key, value); }, removeItem: (key) => { items.delete(key); } }, store = saves.createStore(storage);
    const save = house([[3, SS, 5], [15, SS, 2], [17, S, 7], [13, 2]]); staff.addStock(save, 'token', 3); staff.addStock(save, 'ember', 4); store.save(save);
    const back = saves.createStore(storage).load(); assert.deepEqual(back.staff.list.map(({ face, grade, up = 0 }) => [face, grade, up]), [[3, SS, 5], [15, SS, 2], [17, S, 7], [1, 2, 0]]); assert.deepEqual([back.stock.token, back.stock.ember], [3, 4]);
  });
  console.log(`\nSS: ${passed} passed, ${failed.length} failed${failed.length ? `:\n  ${failed.join('\n  ')}` : ''}`);
  process.exit(failed.length ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
