// The rules of 外卖守店 (src/game/guard-data.js, guard-run.js, guard.js) and of 升星 (staff.js), as simtest.cjs runs them.
// Who plays here are the pretended hands of guardbot.cjs.
const assert = require('node:assert/strict');
const { playGuard } = require('./guardbot.cjs');

const DAY = 86400000;
module.exports = function guardTests(test, { tables, run, rules, delivery, staff, saves, hero, data, seededRandom }) {
  const { FOOD, FOOD_IDS, attacks, SKILLS, GUARD, FIRM } = tables, ATTACKS = FOOD_IDS.filter(attacks), PLAIN = ATTACKS.filter((id) => FOOD[id].role !== 'crit');
  const force = (hit = 100, guard = 0) => ({ hit, guard, trust: 300, cut: 0, crit: 0, hurt: 0, boss: 0 }), dish = (id) => ({ id, grade: 0 });
  const play = (options, look) => playGuard({ run }, { rep: 300, force: force(120), focus: 'best', aims: 1, ...options }, look);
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

  test('外卖守店: what comes to the door stands there and hits until it is beaten; (怪攻击 - 防御力) x (1 - 减伤), never under two fifths of it', () => {
    const { bitten, attackAt, KNOCK, KINDS, FORCE } = tables, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`);
    near(bitten(1000, { guard: 500 }), 500); near(bitten(1000, { guard: 500, cut: 0.2 }), 400); near(bitten(1000, { guard: 5000, cut: 0.2 }), 400); near(bitten(1000), 1000);
    assert.ok([10, 50, 99, 150, 400].every((n) => attackAt(n + 1) > attackAt(n)), 'it goes on rising, also after the last stage there is');
    // a shop whose dishes do nothing: one after the other comes, stays, and hits every three seconds with what its kind hits with
    const guard = run.createGuard({ stage: 2, menu: [dish('roti')], rep: 1e6, force: force(100, 5), tough: 1e6, seed: 4 }), { state } = guard, lost = [];
    for (let i = 0; i < 30 * 30 && !state.over; i++) { const before = state.rep, events = guard.step(1 / 30); if (state.pick) guard.take(0); if (events.some(({ type }) => type === 'late')) lost.push(before - state.rep); }
    const there = state.mons.filter((m) => m.door);
    assert.ok(there.length > 5 && state.late >= there.length && there.every((m) => Math.hypot(m.x, m.y) < 4.5), `${there.length} ${state.late}`);
    assert.ok(lost.length > state.late, 'each of them hits more than once'); near(lost[0], Math.max(attackAt(2) * KINDS.plain.late * FORCE.least, attackAt(2) * KINDS.plain.late - 5));
    assert.ok(KNOCK.every >= 2, 'time enough to beat it');
  });

  test('外卖守店: every dish has one way to hit and one gift of its own; two 变化 that only the cards bring, and three strong forms', () => {
    // nine ways to begin with, three from each of the first venues, and 飞饼 besides; the others wait for an update
    const nine = ATTACKS.filter((id) => id !== tables.BASE), home = (id) => data.STAGE_ORDER.findIndex((stage) => data.STAGES[stage].recipes?.includes(id));
    assert.deepEqual([nine.length, new Set(nine.map((id) => FOOD[id].way)).size, new Set(nine.map((id) => FOOD[id].mode)).size], [9, 9, 9]);
    assert.deepEqual([0, 1, 2].map((venue) => nine.filter((id) => home(id) === venue).length), [3, 3, 3]);
    // 单体 reaches furthest; what jumps on, and what hurts most, only a short way
    const far = (id) => tables.metres(FOOD[id].far);
    assert.deepEqual([far('ckt'), far('carrotcake'), FOOD.ckt.every, FOOD.ckt.hit], [120, 50, 3, 100]);
    assert.ok(nine.every((id) => !FOOD[id].later && far(id) <= far('ckt') && far(id) >= far('carrotcake')) && far('sambalprawn') <= 70 && far('cham') < 80);
    for (const id of ATTACKS) {
      const two = Object.entries(tables.CHANGES[id]);
      assert.ok(two.length === 2 && two.every(([stat, { name, rare, by, add }]) => name && rare === 2 && (by || add) && FOOD[id].tops[stat] === tables.MOST), id);
      assert.ok(Object.values(FOOD[id].tops).reduce((sum, n) => sum + n, 0) >= 20, `${id}: cards for every level of the longest run`);
      assert.deepEqual([tables.EVOLVES[id].length, two.every(([stat], i) => Object.keys(tables.EVOLVES[id][i][1])[0] === stat)], [3, true], id);
    }
    for (const id of ATTACKS) {
      const { role, mode, feat, every, type } = FOOD[id];
      assert.ok(tables.ROLES[role] && mode && tables.FEATS[feat] && every > 0 && tables.TYPES[type], id);
    }
    // nobody is fed here: orders are delivered
    const words = JSON.stringify([tables.KINDS, tables.EVENTS, tables.BOSSES, FOOD, tables.FEATS, tables.EVOLVES, SKILLS, tables.FUSIONS, tables.ULTS, tables.SHOP]);
    assert.ok(!/喂|饱|食量/.test(words), words.match(/.{12}(喂|饱|食量).{6}/)?.[0]);
  });

  test('外卖守店: every dish has a critical hit now and then, five in a hundred to begin with; 参巴虾 much more often; what goes on burning never', () => {
    const count = (id, stage = 12) => { let hits = 0, crits = 0; play({ stage, menu: ['roti', id].map(dish), rep: 5e5, tough: 1.6, gather: true, focus: null, skills: [] }, (guard, events) => { const { dishes } = guard.state, alone = dishes.some((one) => one.id === id); for (const one of dishes) { one.crit = tables.FOOD[one.id].crit ?? tables.CRIT.by; if (alone && one.id !== id) one.hit = one.every = 1e6; } for (const e of events) if (alone && e.type === 'hit') { if (e.soft) assert.ok(!e.crit); else if (e.n < 1e5) { hits++; if (e.crit) crits++; } } }); return crits / hits; };
    for (const id of ATTACKS) { const share = count(id), want = FOOD[id].crit ?? 0.05; assert.ok(share > want * 0.45 && share < want * 1.7, `${id} ${share}`); }
  });

  test('外卖守店: the number on a card is the how manieth of its dish; the fifth and the tenth bring three strong ones at once, all for that dish, and there are more cards after that', () => {
    const { createGuard } = run, guard = createGuard({ stage: 30, menu: ['roti', 'ckt', 'ohchien', 'carrotcake'].map(dish), force: force(400), rep: 9e5, tough: 0.5, seed: 3 }), { state } = guard, got = [];
    let d = null;
    for (let i = 0; i < 60000 && !state.over; i++) {
      guard.step(1 / 30);
      if (!state.pick) continue;
      // he begins with 飞饼 alone and picks the first dish of three; it comes with its first card
      if (!d) { assert.deepEqual([state.dishes.map(({ id }) => id), state.pick.map(({ from, dish }) => `${from} ${dish}`)], [['roti'], ['join ckt', 'join ohchien', 'join carrotcake']]); guard.take(0); d = state.dishes[1]; assert.deepEqual([d.id, d.cards], ['ckt', 1]); continue; }
const at = Math.max(0, state.pick.findIndex((card) => card.dish === 'ckt')), card = state.pick[at];
      if (card.dish === 'ckt') assert.deepEqual([card.have, card.evolves], [d.cards, [5, 10].includes(d.cards + 1)]);
      guard.take(at);
      // at once: nothing happens in between
      if (state.strong) { const t = state.t; guard.step(1 / 30); assert.ok(state.pick?.[0].from === 'strong' && state.t - t < 0.05); got.push([d.cards, state.pick.map(({ name }) => name).join()]); assert.ok(state.pick.length === 3 && state.pick.every((one) => one.dish === 'ckt' && one.to > one.was)); assert.equal(guard.take(got.length - 1).evolved, tables.evolvedName('ckt', got.length - 1)); assert.equal(d.cards, got.at(-1)[0] + 1, 'and it counts as one'); }
    }
    assert.deepEqual(got, [5, 10].map((n) => [n, tables.EVOLVES.ckt.map(([name]) => name).join()]));
    assert.ok(d.cards > 10 && d.burst >= 3 && d.split >= 4, `${d.cards} ${d.burst} ${d.split}`);
  });

  test('外卖守店: fire and smoke lie on one order side by side, each with its own layers', () => {
    let both = 0, layers = 0;
    play({ stage: 13, menu: ['roti', 'currymee', 'kamheongcrab', 'steamfish'].map(dish), rep: 5e5, tough: 6, gather: true, focus: null }, ({ state }) => { for (const m of [...state.mons, ...state.kings]) if (m.fire && m.smoke) { both++; layers = Math.max(layers, m.fire.n + m.smoke.n); } });
    assert.ok(both > 50 && layers >= 4, `${both} ${layers}`);
  });

  test('外卖守店: cold only slows, 晕眩 alone stands still, and who cannot see never comes through the door', () => {
    let cold = 0, dazed = 0, blind = 0;
    const was = new Map();
    play({ stage: 13, menu: ['roti', 'cham', 'kopi', 'kangkung'].map(dish), rep: 5e5, tough: 5, gather: true, focus: null, skills: [{ id: 9, grade: 4 }] }, ({ state }, events) => {
      for (const m of state.mons) {
        const before = was.get(m.id);
        if (m.slow > 0 && !(m.stun > 0)) { cold++; assert.ok(m.chill >= 0.15 && m.chill < 1, `${m.chill}`); if (before && before.slow > 0 && !(before.stun > 0) && !(m.back > 0)) assert.ok(Math.hypot(m.x - before.x, m.y - before.y) > 0 || m.hole > 0 || m.door || m.born < 0.5, 'stands still in the cold'); }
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
      play({ stage, menu, rep: 5e6, tough: stage === 10 ? 6 : 12, force: force(150), gather: true, focus: 'cham', aims: 2, skills: [{ id: 5, grade: 4 }, { id: 1, grade: 4 }] }, ({ state }, events) => {
        for (const k of state.kings) { if (k.stun > 0 || k.slow > 0) seen.held++; if (k.hp < k.full) seen.hurt++; if (!k.done) seen.bosses++; }
        for (const { type } of events) { if (type === 'break') seen.breaks++; if (type === 'firm') seen.firm++; }
      });
      return seen;
    };
    const soft = watch(10), hard = watch(50);
    assert.ok(soft.held > 0 && soft.firm === 0 && soft.breaks > 0, JSON.stringify(soft));
    assert.ok(hard.held === 0 && hard.firm > 0 && hard.hurt > 100 && hard.breaks > 0, JSON.stringify(hard));
  });

  test('外卖守店: a dish waits until somebody is within its own distance, and hits nobody far beyond it', () => {
    for (const id of ATTACKS.filter((one) => one !== tables.BASE)) {
      const { far, mode } = FOOD[id];
      let sent = 0, nearest = 99;
      play({ stage: 12, menu: ['roti', id].map(dish), rep: 5e5, tough: 1.2, gather: true, focus: 'roti', aims: 0 }, ({ state }, events) => {
        for (const e of events) if (e.type === 'send' && e.id === id) { sent++; assert.ok(nearest < far + 2, `${id} ${nearest}`); }
        nearest = Math.min(99, ...state.mons.map((m) => Math.hypot(m.x, m.y)), ...state.kings.map((m) => Math.hypot(m.x, m.y)));
        // where it goes itself (a ball, a whirlwind, a pool of fire) stays inside as well
        for (const h of state.hits) if (h.d.id === id && ['roll', 'twister', 'flip', 'blast'].includes(mode)) assert.ok(Math.hypot(h.x, h.y) < far + 2.5, `${id} ${Math.hypot(h.x, h.y)}`);
      });
      assert.ok(sent > 10, `${id} ${sent}`);
    }
  });

  test('外卖守店: 弹射 goes to one, two … five; ice passes through so many; the whirlwind draws them in; lightning goes on only when one is done', () => {
    const turns = new Set(), bolts = [];
    let through = 0, drawn = 0, apart = 0;
    const was = new Map();
    play({ stage: 14, menu: ['roti', 'carrotcake', 'cham', 'sambalprawn'].map(dish), rep: 5e5, tough: 1.4, gather: true, focus: 'roti', aims: 0 }, ({ state }) => {
      for (const h of state.hits) {
        if (h.mode === 'hop' && !h.seen) { h.seen = true; turns.add(h.left); }
        if (h.mode === 'lance') { through = Math.max(through, h.on.size); assert.ok(h.on.size <= FOOD.cham.through); }
        if (h.mode === 'bolt' && !h.seen) { h.seen = true; bolts.push(h.line.length); }
      }
    });
    assert.deepEqual([...turns].sort(), [1, 2, 3, 4, 5]);
    assert.ok(through >= 3 && Math.max(...bolts) > 1 && Math.max(...bolts) <= FOOD.sambalprawn.hops, `${through} ${Math.max(...bolts)}`);
    play({ stage: 12, menu: ['roti', 'kangkung'].map(dish), rep: 5e5, tough: 6, gather: true, focus: 'roti', aims: 0 }, ({ state }) => {
      const wind = state.hits.find((h) => h.mode === 'twister' && h.t > 0.6);
      if (wind) for (const m of state.mons) { const old = was.get(m.id), now = Math.hypot(m.x - wind.x, m.y - wind.y); if (old !== undefined && now < 4 && now > 1.4 && m.big < 1.8 && Math.hypot(m.x, m.y) > 6) { if (now < old) drawn++; else apart++; } was.set(m.id, now); } else was.clear();
    });
    assert.ok(drawn > apart * 2, `${drawn} ${apart}`);
  });

  test('外卖守店: it opens with 飞饼 alone and one of three; the others come on by a card, never more than are waiting, and each is counted from its first card', () => {
    const menu = ['roti', 'ckt', 'cham', 'gulurou', 'wantan', 'teh'].map(dish), seen = new Set();
    for (let seed = 1; seed <= 6; seed++) {
      let left = 5, first = true;
      const { guard } = play({ stage: 30, menu, rep: 9e5, tough: 0.4, seed, gather: true, focus: null }, ({ state }, events) => {
        if (first && state.pick) { first = false; assert.deepEqual([state.dishes.length, state.t < 0.1, state.pick.map(({ dish: id }) => id)], [1, true, ['ckt', 'cham', 'gulurou']]); }
        for (const card of state.pick ?? []) if (card.from === 'join') assert.ok(!state.dishes.some(({ id }) => id === card.dish) && state.pick.filter(({ from }) => from === 'join').length <= (state.dishes.length === 1 ? 3 : 1));
        for (const e of events) if (e.type === 'join') { left--; seen.add(e.id); const one = state.dishes.find(({ id }) => id === e.id); assert.equal(one.cards, attacks(e.id) ? 1 : 0, e.id); }
      });
      assert.deepEqual([left, guard.state.dishes.length, new Set(guard.state.dishes.map(({ id }) => id)).size], [0, 6, 6]);
    }
    assert.equal(seen.size, 5);
  });

  test('外卖守店: from the 11th stage on some orders run, and next to nothing hurts them then; cold, a whirlwind or 晕眩 ends it, and whoever is held is hurt much more', () => {
    const { SPRINT, TOGETHER, runnersAt } = tables, look = (stage, ids) => {
      const saw = { ran: 0, held: 0, mons: new Set() };
      play({ stage, menu: ['roti', ...ids].map(dish), rep: 9e5, tough: 2, gather: true, focus: null, aims: 0 }, ({ state }, events) => {
        for (const e of events) if (e.type === 'in' && e.runner) saw.mons.add(e);
        for (const m of state.mons) if (m.runs) { saw.ran++; if (!m.tired && (m.slow > 0 || m.stun > 0)) saw.held++; }
      });
      return { ...saw, mons: saw.mons.size };
    };
    assert.deepEqual([SPRINT.from, TOGETHER, runnersAt(SPRINT.from - 1), runnersAt(SPRINT.from) > 0, runnersAt(100) > runnersAt(20)], [11, 4, 0, true, true]);
    assert.equal(look(SPRINT.from - 1, ['ckt', 'cham']).ran, 0);
    const some = look(30, ['ckt', 'cham']);
    assert.ok(some.mons > 5 && some.ran > 50 && some.held === 0, JSON.stringify(some));
  });

  test('外卖守店: every dish on the menu hits something and delivers', () => {
    for (let i = 0; i < ATTACKS.length; i += 3) {
      const { guard } = play({ stage: 8, menu: ['roti', ...ATTACKS.filter((id) => id !== 'roti').slice(i, i + 3)].map(dish), rep: 5e5, seed: i + 3, gather: true, focus: null });
      for (const one of guard.state.dishes) assert.ok(one.dealt > 0 && one.sent > 0, one.id);
    }
  });

  test('外卖守店: the same seed gives the same run; one dish made strong gets through where a bit of everything does not', () => {
    // the orders of this stage at a hardness of the test's own, so that it stays the same test when the stages are measured anew: hard enough to need one strong dish
    const stage = 33, tough = 1.2, menu = ['roti', 'ckt', 'gulurou', 'carrotcake', 'teh', 'bkt'].map((id) => ({ ...dish(id), grade: id === 'roti' ? 0 : 2 })), { rep } = tables.stageAt(stage), first = {};
    const go = (focus, seed) => play({ stage, tough, menu, rep, lead: tables.leadOf(48), force: tables.forceAt(stage), focus, seed, hero: 'mei', skills: [0, 8, 4].map((id) => ({ id, grade: 2 })) }, (guard) => { const d = guard.state.dishes.find((one) => one.id === focus); if (d?.cards >= 11) first[seed] ??= guard.state.wave; });
    const one = go('ckt', 4), two = go('ckt', 4);
    assert.deepEqual([one.sent, one.late, one.left, one.tips], [two.sent, two.late, two.left, two.tips]);
    const seeds = [1, 2, 3, 4, 5, 6, 7, 8], strong = seeds.map((seed) => go('ckt', seed)), mixed = seeds.map((seed) => go(null, seed)), won = (all) => all.filter((o) => o.won).length, mean = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;
    assert.ok(won(strong) >= won(mixed) + 2, `${won(strong)} ${won(mixed)}`);
    // his eleventh card comes in the middle of the run, and it is the second half that the others do not get through
    const at = Object.values(first); assert.ok(at.length >= 6 && mean(at) <= 11.5, at.join(' '));
    assert.ok(mean(mixed.map((o) => o.wave)) > 9 && mean(strong.map((o) => o.wave)) > mean(mixed.map((o) => o.wave)) + 1, `${strong.map((o) => o.wave)} | ${mixed.map((o) => o.wave)}`);
  });

  test('外卖守店: it attacks by itself; a tap where nobody is changes nothing, and tapping well does not make it worse', () => {
    const menu = [tables.BASE, ...PLAIN.filter((id) => id !== tables.BASE).slice(0, 3)].map((id) => ({ ...dish(id), price: 6 })), how = { stage: 6, menu, rep: 900, force: force(110), skills: [] };
    // the same run, once with a finger that only ever taps the empty corner of the field
    const runOf = (tap) => { const guard = run.createGuard({ ...how, tough: 0.5, crowd: 0.9, seed: 5 }); let taps = 0; for (let i = 0; i < 2400 && !guard.state.over; i++) { guard.step(1 / 30); if (guard.state.pick) { guard.take(0); continue; } if (tap && i % 20 === 0) { guard.aim(0, 40, true); if (guard.state.aim.hits) taps++; } } return [guard.result().sent, Math.round(guard.state.rep), taps]; };
    assert.deepEqual(runOf(true), runOf(false));
    const sent = (aims) => { let sum = 0; for (let seed = 1; seed <= 16; seed++) sum += play({ ...how, aims, seed, tough: 0.45, crowd: 0.9 }).rep; return sum; }, alone = sent(0), pointed = sent(2);
    assert.ok(pointed > alone * 0.85, `${pointed} ${alone}`);
  });

  test('外卖守店: opens after the big guest of 1-10, with three dishes that attack; three tickets a day, six at most, more with a 月卡', () => {
    const save = learnt(5), day = NOON;
    assert.deepEqual([rules.guardOpen(save, data).need, rules.guardOpen(save, data).have < 3, rules.guardOpen(save, data).open, rules.guardShown(save)], [3, true, false, false]);
    const more = learnt(8), far = learnt(10);
    assert.equal(rules.larder(more, data).attack.length, 3);
    assert.deepEqual([rules.guardOpen(more, data).open, rules.guardShown(more), rules.guardOpen(far, data).open, rules.guardShown(far)], [false, false, true, true]);
    more.guard.fed = 5; assert.equal(rules.guardOpen(more, data).open, true, 'who has played it keeps it');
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
    assert.ok(save.gems >= 90 && booked.gifts.find(({ what }) => what === 'hire').count === tables.TICKETS.won && booked.gifts.find(({ what }) => what === 'hireTop').count >= tables.TICKETS.big);
    const again = rules.applyGuard(save, random, result);
    assert.deepEqual([again.first, again.gifts.filter(({ what }) => what !== 'hireTop').map(({ what }) => what), save.stock.jokerS], [false, ['hire'], 1]);
    // a run that was lost early brings nothing; the better ticket comes about once in ten runs, won or lost
    assert.deepEqual(rules.applyGuard(save, random, { ...result, won: false, stars: 0, rounds: 5 }).gifts, []);
    let top = 0;
    for (let i = 0; i < 2000; i++) top += rules.applyGuard(save, random, { ...result, won: i % 2 === 0, stars: 0, rounds: 10 }).gifts.filter(({ what }) => what === 'hireTop').length;
    assert.ok(top > 150 && top < 250, `${top} of 2000`);
  });

  test('外卖守店: one skill of the staff goes along at first, a second one after the big boss of the 10th stage, a third after the 20th', () => {
    const save = crewed([[0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [7, 3]]), at = (passed) => { save.guard.stage = passed; return rules.takenSkills(save, passed + 1).length; };
    assert.deepEqual([0, 9, 10, 19, 20, 60].map(tables.takesAt), [1, 1, 2, 2, 3, 3]);
    save.guard.take = []; assert.deepEqual([0, 9, 10, 19, 20, 60].map(at), [1, 1, 2, 2, 3, 3]);
    // whoever is chosen goes along, and takes the place of the one before
    save.guard.stage = 5; for (const id of rules.skillsOf(save).map((one) => one.id)) { if (!rules.takenSkills(save, 6).some((one) => one.id === id)) assert.ok(rules.chooseSkill(save, id, 6).ok); assert.deepEqual(rules.takenSkills(save, 6).map((one) => one.id), [id]); }
    // an old save that has chosen three keeps to what is open; the run that opens one says so, once
    save.guard.take = [0, 1, 2]; save.guard.stage = 9; assert.deepEqual(rules.takenSkills(save, 10).map((one) => one.id), [0]);
    const won = (stage) => rules.applyGuard(save, seededRandom(3), { stage, won: true, stars: 1, sent: 10, late: 0, best: 5, bosses: 1, rounds: 8, of: 8, counter: 50, orders: 10, tips: 0, left: 1 }).takes;
    assert.deepEqual([won(9), won(10), won(10)], [{ from: 1, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 2 }]);
  });

  test('外卖守店: every run lost on the stage that comes next makes the attacks 2 % stronger, 20 % at most, 30 with one card, 40 with both; a win begins anew', () => {
    const save = learnt(8), now = Date.parse('2027-03-01T12:00:00'), cards = (life, month) => Object.assign(save.pass, { life, month: month ? '2099-01-01' : '' });
    const book = (over) => rules.applyGuard(save, seededRandom(3), { stage: 1, won: false, left: false, stars: 0, rep: 0, full: 100, sent: 10, best: 3, late: 9, bosses: 0, level: 3, fused: 0, rounds: 4, of: 8, seconds: 80, counter: 50, orders: 10, tips: 0, dealt: [], ...over }, now), lead = () => rules.setUp(save, data, 1, 5, now).lead / rules.leadNow(save);
    save.guard.stage = 0; cards(false, false);
    assert.equal(lead(), 1);
    assert.deepEqual([book({}).rage, book({ left: true, rounds: 1 }).rage, book({ left: true, rounds: 3 }).rage, save.guard.lost], [{ from: 0, to: 0.02 }, null, { from: 0.02, to: 0.04 }, 2], 'who leaves at once has not tried');
    for (let i = 0; i < 40; i++) book({});
    const share = (life, month) => { cards(life, month); return Math.round((lead() - 1) * 100); };
    assert.deepEqual([share(false, false), share(true, false), share(false, true), share(true, true), rules.rageNow(save, 2, now)], [20, 30, 30, 40, 0]);
    assert.deepEqual([book({ won: true, stars: 1, rep: 50, rounds: 8 }).rage, save.guard.lost, save.guard.stage, book({}).rage, save.guard.lost], [null, 0, 1, null, 0], 'a stage that has been won gives nothing');
    assert.deepEqual([tables.readGuard({ lost: 7 }).lost, tables.readGuard({ lost: 700 }).lost, tables.readGuard({ lost: -1 }).lost], [7, 20, 0]);
  });

  test('外卖守店: ×1 and ×1.5 for everybody, ×2 with one card, ×3 with both; the same run comes out whatever the pace', () => {
    const save = learnt(8), now = Date.parse('2027-03-01T12:00:00'), open = (life, month, trial = 0) => { Object.assign(save.pass, { life, month: month ? '2099-01-01' : '', trial }); return rules.speedsOf(save, now).filter((one) => one.open).map(({ by }) => by); };
    assert.deepEqual([open(false, false), open(true, false), open(false, true), open(true, true), open(false, false, now + 3600e3)], [[1, 1.5], [1, 1.5, 2], [1, 1.5, 2], [1, 1.5, 2, 3], [1, 1.5, 2, 3]]);
  });

  test('升星: ten steps that ask for more and more, never whoever minds a shop or has stars; the gift and the 守店技能 grow, and it is kept', () => {
    const { STARS, starState, starFill, starReady, starUp, lockMember, legendOf, legendPowers } = staff, asks = STARS.steps.map(({ same, any }) => same + any);
    assert.deepEqual([asks, STARS.most], [[1, 1, 2, 2, 2, 2, 3, 3, 4, 5], 10]);
    assert.ok(STARS.plus.every((plus, i) => !i || plus > STARS.plus[i - 1]) && STARS.plus[10] === 0.5);
    const save = crewed([[0, 4], ...Array.from({ length: 8 }, () => [0, 4]), ...Array.from({ length: 33 }, (_, i) => [1 + (i % 11), 4]), [3, 3], [5, 4, { up: 2 }]]);
    save.staff.posts = { hawker: [10] }; save.coins = 1e9;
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
    const poor = crewed([[0, 4, { up: 5 }], [1, 4]]); poor.coins = 1e7;
    assert.deepEqual([starFill(poor, 1), starReady(poor, 1), starUp(poor, 1, starFill(poor, 1)).reason], [[null, null], false, 'few'], 'the last one of a person never goes by himself');
    poor.stock.jokerS = 1;
    assert.deepEqual([starFill(poor, 1), starState(poor, 1, ['card', 'card']).full, starState(poor, 1, [2, 'card']).seats[0].who], [[null, null], false, null], 'nor the card; one card at most; only he himself in his own place');
    assert.deepEqual([starUp(poor, 1, ['card', 2]).ok, poor.stock.jokerS, poor.staff.list.length], [true, 0, 1]);
    // whoever there are most of goes first, he himself last, and nobody with a padlock, there or in a merging
    const many = crewed([[0, 4], [0, 4], [1, 4], [2, 4], [2, 4], [2, 4], [3, 4], [3, 4]]);
    assert.deepEqual([starUp(many, 1, starFill(many, 1)).reason, starReady(many, 1)], ['coins', false]);
    many.coins = 1e7;
    assert.deepEqual([starFill(many, 1), lockMember(many, 4, true).ok, starFill(many, 1), starState(many, 1).others.find(({ one }) => one.id === 4).why], [[4], true, [5], 'lock']);
    for (const id of [5, 6, 7, 8]) lockMember(many, id, true);
    assert.deepEqual([starFill(many, 1), starUp(many, 1, [4]).ok, starState(many, 1, [2]).full], [[null], false, true], 'he himself is kept for the stars above');
    const low = crewed(Array.from({ length: 10 }, () => [1, 0]));
    assert.ok(staff.mergeState(low)[0].ready && lockMember(low, 3, true).ok && !staff.mergeState(low)[0].ready && lockMember(low, 3, false).ok && staff.mergeState(low)[0].ready);
    // what was stored comes back, and only an S has stars
    const items = new Map([['towkay.save.v2', JSON.stringify({ v: 1, staff: { next: 9, list: [{ id: 1, grade: 4, perk: 'keeper', face: 0, up: 7, lock: true }, { id: 2, grade: 3, perk: 'keeper', face: 0, up: 7 }, { id: 3, grade: 4, perk: 'keeper', face: 0, up: 77 }] } })]]);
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
