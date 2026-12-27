// The rules of 外卖守店 (src/game/guard-data.js, guard-run.js, guard.js) and of 升星 (staff.js), as simtest.cjs runs them.
// Who plays here are the pretended hands of guardbot.cjs.
const assert = require('node:assert/strict');
const { playGuard } = require('./guardbot.cjs');

const DAY = 86400000;
module.exports = function guardTests(test, { tables, run, rules, delivery, staff, saves, hero, data, seededRandom }) {
  const { FOOD, FOOD_IDS, attacks, SKILLS, GUARD, FIRM } = tables, ATTACKS = FOOD_IDS.filter(attacks), PLAIN = ATTACKS.filter((id) => FOOD[id].role !== 'crit');
  const team = (points) => ({ sums: { strength: points, agility: points, craft: points, energy: points, charm: points }, good: {} }), dish = (id) => ({ id, grade: 0 });
  const play = (options, look) => playGuard({ run }, { rep: 300, team: team(300), focus: 'best', aims: 1, ...options }, look);
  const NOON = new Date(2026, 0, 5, 12).getTime();
  const learnt = (stage) => { const save = saves.defaultSave(), { levels } = data.STAGES.hawker; for (const level of levels.slice(0, stage)) save.stars[level.id] = 3; return save; };
  const crewed = (list) => { const save = saves.defaultSave(); save.staff.list = list.map(([face, grade, more = {}], i) => ({ id: i + 1, grade, perk: 'keeper', face, attr: 'craft', ...more })); save.staff.next = list.length + 1; return save; };

  test('外卖守店: 8, 12, 15 and 20 rounds, a level for nearly every round, bosses of every 5th and 10th stage, 2 to 20 places', () => {
    assert.deepEqual([1, 10, 11, 20, 21, 29, 30, 100].map(tables.roundsAt), [8, 8, 12, 12, 15, 15, 20, 20]);
    assert.deepEqual([1, 11, 21, 30].map(tables.levelsAt), [11, 14, 17, 20]);
    assert.deepEqual([0, 5, 45, 50, 100].map(tables.placesAt), [2, 4, 20, 20, 20]);
    assert.deepEqual([1, 5, 10, 30].map((n) => tables.bossesAt(n).length), [0, 1, 3, 3]);
    for (let n = 1; n <= GUARD.stages; n++) {
      assert.equal(!!tables.bossOf(n), n % 5 === 0, `${n}`);
      const { power, rep, tough, crowd, rate } = tables.stageAt(n);
      assert.ok([power, rep, tough, crowd, rate].every((one) => one > 0), `${n}`);
    }
    assert.deepEqual([45, 50, 55, 100].map((n) => tables.isFirm(tables.bossOf(n))), [false, true, true, true]);
    assert.equal(FIRM, 50);
  });

  test('外卖守店: every dish has one way to hit and one gift of its own, four steps to grow; only 暴击 dishes have a chance to crit', () => {
    assert.ok(ATTACKS.length >= 15, `${ATTACKS.length}`);
    for (const id of ATTACKS) {
      const { role, mode, feat, every, crit = 0, type } = FOOD[id];
      assert.ok(tables.ROLES[role] && mode && tables.FEATS[feat] && every > 0 && tables.TYPES[type], id);
      assert.equal(tables.EVOLVES[id].length, 4, id);
      assert.equal(crit > 0, role === 'crit', id);
    }
    // nobody is fed here: orders are delivered
    const words = JSON.stringify([tables.KINDS, tables.EVENTS, tables.BOSSES, FOOD, tables.FEATS, tables.EVOLVES, SKILLS, tables.FUSIONS, tables.ULTS, tables.SHOP]);
    assert.ok(!/喂|饱|食量/.test(words), words.match(/.{12}(喂|饱|食量).{6}/)?.[0]);
  });

  test('外卖守店: burning, smoke, cold and every other plain hit are never critical, whatever cards, staff and 大招 there are', () => {
    let hits = 0;
    for (let i = 0; i < PLAIN.length; i += 3) {
      const menu = ['roti', ...PLAIN.filter((id) => id !== 'roti').slice(i, i + 3), 'teh', 'bkt'].map(dish);
      play({ stage: 20, menu, seed: i + 1, team: team(900), rep: 5000, tough: 1.2, hero: Object.keys(tables.ULTS)[i % 4], skills: [{ id: 6, grade: 4, more: 0.5 }, { id: 0, grade: 4, more: 0.5 }, { id: 2, grade: 4, more: 0.5 }] }, (_, events) => {
        for (const e of events) if (e.type === 'hit') { hits++; assert.ok(!e.crit, menu.map(({ id }) => id).join()); }
      });
    }
    assert.ok(hits > 5000, `${hits}`);
    let crits = 0;
    play({ stage: 20, menu: ['roti', 'gulurou', 'currymee', 'kamheongcrab'].map(dish), rep: 5000, focus: 'gulurou' }, (_, events) => { for (const e of events) if (e.type === 'hit' && e.crit) { crits++; assert.ok(!e.soft); } });
    assert.ok(crits > 30, `${crits}`);
  });

  test('外卖守店: fire and smoke lie on one order side by side, each with its own layers', () => {
    let both = 0, layers = 0;
    play({ stage: 13, menu: ['roti', 'currymee', 'kamheongcrab', 'sambalprawn'].map(dish), rep: 5000, tough: 6, focus: null }, ({ state }) => { for (const m of [...state.mons, ...state.kings]) if (m.fire && m.smoke) { both++; layers = Math.max(layers, m.fire.n + m.smoke.n); } });
    assert.ok(both > 50 && layers >= 4, `${both} ${layers}`);
  });

  test('外卖守店: cold only slows, 晕眩 alone stands still, and who cannot see never comes through the door', () => {
    let cold = 0, dazed = 0, blind = 0;
    const was = new Map();
    play({ stage: 13, menu: ['roti', 'yeesang', 'kopi', 'kangkung'].map(dish), rep: 5000, tough: 5, focus: null, skills: [{ id: 9, grade: 4 }] }, ({ state }, events) => {
      for (const m of state.mons) {
        const before = was.get(m.id);
        if (m.slow > 0 && !(m.stun > 0)) { cold++; assert.ok(m.chill >= 0.15 && m.chill < 1, `${m.chill}`); if (before && before.slow > 0 && !(before.stun > 0) && !(m.back > 0)) assert.ok(Math.hypot(m.x - before.x, m.y - before.y) > 0 || m.hole > 0 || m.born < 0.5, 'stands still in the cold'); }
        if (m.stun > 0) dazed++;
        if (m.blind > 0) { blind++; assert.ok(Math.hypot(m.x, m.y) > 1.5, 'at the door'); }
        was.set(m.id, { x: m.x, y: m.y, slow: m.slow, stun: m.stun });
      }
    });
    assert.ok(cold > 200 && dazed > 50 && blind > 200, `${cold} ${dazed} ${blind}`);
  });

  test('外卖守店: bosses can be interrupted, are held only so long, and from the 50th stage on not at all; they are hurt all the same', () => {
    const menu = ['roti', 'cham', 'kopi', 'kangkung'].map(dish), watch = (stage) => {
      const seen = { held: 0, hurt: 0, breaks: 0, firm: 0, bosses: 0 };
      play({ stage, menu, rep: 50000, tough: stage === 10 ? 6 : 12, team: team(700), focus: 'cham', aims: 2, skills: [{ id: 5, grade: 4 }, { id: 1, grade: 4 }] }, ({ state }, events) => {
        for (const k of state.kings) { if (k.stun > 0 || k.slow > 0) seen.held++; if (k.hp < k.full) seen.hurt++; if (!k.done) seen.bosses++; }
        for (const { type } of events) { if (type === 'break') seen.breaks++; if (type === 'firm') seen.firm++; }
      });
      return seen;
    };
    const soft = watch(10), hard = watch(50);
    assert.ok(soft.held > 0 && soft.firm === 0 && soft.breaks > 0, JSON.stringify(soft));
    assert.ok(hard.held === 0 && hard.firm > 0 && hard.hurt > 100 && hard.breaks > 0, JSON.stringify(hard));
  });

  test('外卖守店: every dish on the menu hits something and delivers', () => {
    for (let i = 0; i < ATTACKS.length; i += 3) {
      const { guard } = play({ stage: 8, menu: ['roti', ...ATTACKS.filter((id) => id !== 'roti').slice(i, i + 3)].map(dish), rep: 5000, seed: i + 3, focus: null });
      for (const one of guard.state.dishes) assert.ok(one.dealt > 0 && one.sent > 0, one.id);
    }
  });

  test('外卖守店: the same seed gives the same run; one dish made strong gets through where a bit of everything does not', () => {
    const stage = 23, menu = ['roti', 'gulurou', 'carrotcake', 'friedrice', 'teh', 'bkt'].map(dish), { rep, power } = tables.stageAt(stage), go = (focus, seed) => play({ stage, menu, rep, team: team(power / 5), focus, seed, hero: 'mei', skills: [0, 8, 4].map((id) => ({ id, grade: 1 })) });
    const one = go('best', 4), two = go('best', 4);
    assert.deepEqual([one.sent, one.late, one.left, one.tips], [two.sent, two.late, two.left, two.tips]);
    const won = (focus) => [1, 2, 3, 4, 5, 6].reduce((sum, seed) => sum + go(focus, seed).won, 0), strong = won('gulurou'), mixed = won(null);
    assert.ok(strong > mixed + 1, `${strong} ${mixed}`);
  });

  test('外卖守店: it attacks by itself; a tap where nobody is changes nothing, and tapping well does not make it worse', () => {
    const menu = [tables.BASE, ...PLAIN.slice(0, 3)].map((id) => ({ ...dish(id), price: 6 })), how = { stage: 6, menu, rep: 100, team: team(60), skills: [] };
    // the same run, once with a finger that only ever taps the empty corner of the field
    const runOf = (tap) => { const guard = run.createGuard({ ...how, tough: 1.2, crowd: 0.9, seed: 5 }); let taps = 0; for (let i = 0; i < 2400 && !guard.state.over; i++) { guard.step(1 / 30); if (guard.state.pick) { guard.take(0); continue; } if (tap && i % 20 === 0) { guard.aim(0, 40, true); if (guard.state.aim.hits) taps++; } } return [guard.result().sent, Math.round(guard.state.rep), taps]; };
    assert.deepEqual(runOf(true), runOf(false));
    const sent = (aims) => { let sum = 0; for (let seed = 1; seed <= 5; seed++) sum += play({ ...how, aims, seed, tough: 1.3, crowd: 0.9 }).rep; return sum; }, alone = sent(0), pointed = sent(2);
    assert.ok(pointed > alone * 0.75, `${pointed} ${alone}`);
  });

  test('外卖守店: opens with three dishes that attack, on the tenth day; three tickets a day, six at most, more with a 月卡', () => {
    const save = learnt(5), { TRIAL } = rules, day = NOON;
    save.since = '2026-01-05';
    const at = (n) => rules.guardOpen(save, data, day + n * DAY);
    assert.deepEqual([at(0).need, at(0).have < 3, at(20).open], [3, true, false]);
    const more = learnt(8); more.since = '2026-01-05';
    assert.equal(rules.larder(more, data).attack.length, 4);
    assert.deepEqual([rules.guardOpen(more, data, day + 8 * DAY).open, rules.guardOpen(more, data, day + 9 * DAY).open], [!!TRIAL, true]);
    assert.deepEqual(rules.menuOf(more, data, 1).slice(0, 1), ['roti']);
    assert.deepEqual(delivery.ticketState(save, day), { have: 3, most: 6, day: 3 });
    for (let i = 0; i < 3; i++) assert.equal(delivery.takeTicket(save, day).ok, true);
    assert.equal(delivery.takeTicket(save, day).reason, 'tickets');
    assert.equal(delivery.ticketState(save, day - 3 * DAY).have, 0, 'a clock put back gives nothing');
    assert.equal(delivery.ticketState(save, day + 5 * DAY).have, 6);
    save.pass.month = '2026-02-01';
    assert.equal(delivery.ticketState(save, day + 6 * DAY).day, 5);
  });

  test('外卖守店: every fee is charged from the first day and comes down with its goal; the shop always gets less than at its own counter', () => {
    const save = saves.defaultSave(), none = rules.feeSteps(save), full = Object.fromEntries(tables.FEE_ORDER.map((id) => [id, tables.FEES[id].goals.length]));
    assert.ok(Object.values(none).every((step) => step === 0));
    for (const steps of [none, full]) for (const counter of [40, 400, 9000]) {
      const bill = rules.billOf({ counter, orders: counter / 8, tips: 0 }, steps);
      assert.ok(bill.net < bill.counter && bill.net > 0, JSON.stringify(bill));
      assert.ok(Math.abs(bill.food - rules.COSTS.reduce((sum, id) => sum + bill[id], 0) - bill.net) < 0.02);
    }
    for (const id of tables.FEE_ORDER) { const { steps } = tables.FEES[id]; assert.ok(steps.every((value, i) => !i || value < steps[i - 1]), id); }
  });

  test('外卖守店: a run is booked once: coins, exp for whoever was on duty, presents of a first win, and an S 小丑卡 on the 50th', () => {
    const save = crewed([[0, 4], [2, 3], [4, 2]]), random = seededRandom(5);
    save.guard.stage = 49;
    const result = { stage: 50, won: true, stars: 3, sent: 900, late: 0, best: 700, bosses: 3, rounds: 20, of: 20, counter: 5000, orders: 900, tips: 100, left: 1 }, booked = rules.applyGuard(save, random, result);
    assert.equal(save.coins, saves.defaultSave().coins + booked.coins);
    assert.deepEqual([save.guard.stage, save.guard.stars[50], save.guard.best, save.stock.jokerS], [50, 3, 700, 1]);
    assert.ok(booked.staff.length === 3 && save.staff.list.slice(0, 3).every(({ gx }) => gx === booked.exp));
    assert.ok(save.gems >= 90 && booked.gifts.some(({ what }) => what === 'staff'));
    const again = rules.applyGuard(save, random, result);
    assert.deepEqual([again.first, again.gifts.length, save.stock.jokerS], [false, 0, 1]);
  });

  test('升星: ten steps that ask for more and more, never whoever minds a shop or has stars; the gift and the 守店技能 grow, and it is kept', () => {
    const { STARS, starState, starFill, starReady, starUp, lockMember, legendOf, legendPowers } = staff, asks = STARS.steps.map(({ same, any }) => same + any);
    assert.deepEqual([asks, STARS.most], [[1, 1, 2, 2, 2, 2, 3, 3, 4, 5], 10]);
    assert.ok(STARS.plus.every((plus, i) => !i || plus > STARS.plus[i - 1]) && STARS.plus[10] === 0.5);
    const save = crewed([[0, 4], ...Array.from({ length: 8 }, () => [0, 4]), ...Array.from({ length: 33 }, (_, i) => [1 + (i % 11), 4]), [3, 3], [5, 4, { up: 2 }]]);
    save.staff.posts = { hawker: [10] };
    const plain = legendPowers(save).perfect, skill = () => rules.takenSkills(save, 1).find(({ id }) => id === 0);
    let used = 0;
    for (let star = 1; star <= 10; star++) {
      const before = save.staff.list.length, own = save.staff.list.filter(({ face }) => face === 0).length, picks = starFill(save, 1);
      assert.ok(starReady(save, 1) && starState(save, 1, picks).full, `${star}`);
      assert.deepEqual([starUp(save, 1, picks).ok, save.staff.list.find(({ id }) => id === 1).up], [true, star]);
      used += before - save.staff.list.length;
      assert.equal(own - save.staff.list.filter(({ face }) => face === 0).length, STARS.steps[star - 1].same, `${star}`);
    }
    assert.equal(used, 25);
    assert.ok(save.staff.list.some(({ id }) => id === 10) && save.staff.list.some(({ up }) => up === 2), 'who minds a shop or has stars stays');
    assert.deepEqual([starUp(save, 1, []).reason, starState(save, 1).need, starState(save, 43)], ['most', null, null]);
    assert.ok(Math.abs(legendPowers(save).perfect - plain * 1.5) < 1e-9);
    assert.equal(skill().more, 0.5);
    // whole things grow by whole ones
    assert.deepEqual([0, 5, 10].map((up) => [4, 7, 9, 11].map((face) => legendOf({ grade: 4, face, up }).by)), [[20, 4, 1, 1], [24, 4, 1, 1], [30, 6, 2, 2]]);
    // the card goes for one of them each time, for himself first
    const poor = crewed([[0, 4, { up: 5 }], [1, 4]]);
    assert.deepEqual([starFill(poor, 1), starReady(poor, 1), starUp(poor, 1, starFill(poor, 1)).reason], [[null, null], false, 'few'], 'the last one of a person never goes by himself');
    poor.stock.jokerS = 1;
    assert.deepEqual([starFill(poor, 1), starState(poor, 1, ['card', 'card']).full, starState(poor, 1, [2, 'card']).seats[0].who], [[null, null], false, null], 'nor the card; one card at most; only he himself in his own place');
    assert.deepEqual([starUp(poor, 1, ['card', 2]).ok, poor.stock.jokerS, poor.staff.list.length], [true, 0, 1]);
    // whoever there are most of goes first, he himself last, and nobody with a padlock, there or in a merging
    const many = crewed([[0, 4], [0, 4], [1, 4], [2, 4], [2, 4], [2, 4], [3, 4], [3, 4]]);
    assert.deepEqual([starFill(many, 1), lockMember(many, 4, true).ok, starFill(many, 1), starState(many, 1).others.find(({ one }) => one.id === 4).why], [[4], true, [5], 'lock']);
    for (const id of [5, 6, 7, 8]) lockMember(many, id, true);
    assert.deepEqual([starFill(many, 1), starUp(many, 1, [4]).ok, starState(many, 1, [2]).full], [[null], false, true], 'he himself is kept for the stars above');
    const low = crewed(Array.from({ length: 10 }, () => [1, 0]));
    assert.ok(staff.mergeState(low)[0].ready && lockMember(low, 3, true).ok && !staff.mergeState(low)[0].ready && lockMember(low, 3, false).ok && staff.mergeState(low)[0].ready);
    // what was stored comes back, and only an S has stars
    const items = new Map([['towkay.save.v1', JSON.stringify({ v: 1, staff: { next: 9, list: [{ id: 1, grade: 4, perk: 'keeper', face: 0, up: 7, lock: true }, { id: 2, grade: 3, perk: 'keeper', face: 0, up: 7 }, { id: 3, grade: 4, perk: 'keeper', face: 0, up: 77 }] } })]]);
    assert.deepEqual(saves.createStore({ getItem: (key) => items.get(key) ?? null, setItem: () => {}, removeItem: () => {} }).load().staff.list.map(({ up, lock }) => [up, lock]), [[7, true], [undefined, undefined], [10, undefined]]);
  });

  test('外卖守店: places go to the best, nobody comes more than twice, who rises keeps what he has learned', () => {
    const save = crewed([...Array.from({ length: 5 }, () => [0, 4]), [1, 3], [2, 2], [10, 4]]);
    save.guard.stage = 20;
    const { list, places } = rules.teamOf(save), here = list.filter(Boolean);
    assert.equal(places, tables.placesAt(20));
    assert.deepEqual([here.filter(({ face }) => face === 0).length, here.some(({ face }) => face === 10)], [2, false]);
    save.staff.list[0].gx = 5000;
    assert.ok(rules.levelOf(save.staff.list[0]).level > 20 && rules.trainTeam(save).ok && rules.freePoints(save.staff.list[0]) === 0);
    const fresh = rules.levelOf({ grade: 0, gx: 1e9 });
    assert.deepEqual([fresh.level, fresh.need], [20, 0]);
  });
};
