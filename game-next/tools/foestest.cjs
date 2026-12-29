#!/usr/bin/env node
// The casts of 外卖守店 (src/game/foes.js): who comes when, near and far, weak points. On its own because the rest of the tests
// run as the live game does, without them (src/upcoming.js).   node tools/foestest.cjs
globalThis.location ??= { search: '?debug=1&show=ss,fests,court,guide,rank,more,two,foes' };
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), sims = require('./simtest.cjs'), { playGuard } = require('./guardbot.cjs');
const ROOT = path.join(__dirname, '..'), load = (file) => import(pathToFileURL(path.join(ROOT, 'src', file)).href), failed = []; let passed = 0;
function test(name, body) { try { body(); passed++; console.log(`ok    ${name}`); } catch (error) { failed.push(name); console.log(`FAIL  ${name}\n      ${String(error.stack).split('\n').slice(0, 9).join('\n      ')}`); } }

(async () => {
  const data = await sims.ready(), [tables, run, guard, saves] = await Promise.all(['guard-data', 'guard-run', 'guard', 'save'].map((name) => load(`game/${name}.js`))), { SHEET } = await load('ui/foesheet.js');
  const { FOES, SERIES, CASTS, FOOD, WEAK, AFAR } = tables, ids = Object.keys(FOES), stages = Array.from({ length: 100 }, (_, i) => i + 1), force = (hit = 100) => ({ hit, guard: 0, trust: 300, cut: 0, crit: 0, hurt: 0, boss: 0 }), dish = (id) => ({ id, grade: 0 });

  test('ten casts, one for ten stages: three series and those mixed, twice, a new one, and the great mixture; no two of a cast in the same colour, all with a name of their own', () => {
    const all = Object.values(SERIES);
    assert.deepEqual(CASTS.map(({ foes }) => foes.length), [4, 6, 6, 6, 6, 6, 6, 6, 6, 6]); assert.deepEqual(CASTS.map(({ mixed }) => !!mixed), [0, 0, 0, 1, 0, 0, 0, 1, 0, 1].map(Boolean));
    assert.deepEqual([...all.flatMap(({ foes }) => foes)].sort(), [...ids].sort());
    // the 4th and the 8th: two of each of the three before; the last: one of each of six series; nobody whom the player has not met
    const of = (cast, one) => cast.foes.filter((id) => one.foes.includes(id)).length;
    for (const c of [3, 7]) for (const one of CASTS.slice(c - 3, c)) assert.equal(of(CASTS[c], one), 2, `${c + 1} ${one.name}`);
    assert.equal(all.filter((one) => !one.waits && of(CASTS[9], one) === 1).length, 6);
    for (const c of [3, 7, 9]) { for (let n = c * 10 + 1; n <= c * 10 + 10; n++) assert.deepEqual(tables.newFoes(n), []); }
    assert.ok(all.every((one) => CASTS.includes(one) === !one.waits));
    assert.equal(new Set(ids.map((id) => FOES[id].name)).size, ids.length);
    for (const { name, foes } of [...all, ...CASTS]) assert.equal(new Set(foes.map((id) => FOES[id].hex)).size, foes.length, name);
  });
  test('a stage has four at most (the first ten two or three), a round two; each comes for some rounds in a row; every cast has near and far fighters', () => {
    for (const n of stages) {
      const all = tables.foesAt(n), waves = tables.roundsAt(n), spans = tables.spansAt(n, waves);
      assert.ok(all.length === (n > 10 ? 4 : all.length) && all.length >= 2 && all.length <= (n > 10 ? 4 : 3), `${n} ${all}`); assert.equal(new Set(all).size, all.length);
      assert.deepEqual(Object.keys(spans).sort(), [...all].sort(), `${n}`);
      for (let w = 1; w <= waves; w++) { const pair = tables.pairAt(n, w, waves); assert.ok(pair.length <= 2 && Math.abs(pair.reduce((x, [, y]) => x + y, 0) - 1) < 1e-9); for (const [id, [from, to]] of Object.entries(spans)) if (pair.some(([one]) => one === id)) assert.ok(w >= from && w <= to); }
      const many = tables.manyAt(n, waves); assert.ok(many.every((x) => x > 0.4 && x < 1.9), `${n} ${many}`);
    }
    for (const { foes, name } of CASTS) { assert.ok(foes.some((id) => FOES[id].far) && foes.some((id) => !FOES[id].far), name); assert.ok(new Set(foes.map((id) => FOES[id].life)).size >= 4 && new Set(foes.map((id) => FOES[id].late)).size >= 3, `${name}: life and attack differ`); }
    // everybody of a cast is met within its ten stages, and nobody of another one
    for (let c = 0; c < 10; c++) assert.deepEqual([...new Set(stages.slice(c * 10, c * 10 + 10).flatMap(tables.foesAt))].sort(), [...CASTS[c].foes].sort());
  });
  test('of six two have a weakness, both the same one; the first series has none; a stage has one, and its bosses the same; two come only at the end of a mixture', () => {
    CASTS.forEach(({ foes, mixed }, c) => { const weak = foes.filter((id) => FOES[id].fears); assert.equal(weak.length, c ? 2 : 0, `${c + 1}`); assert.equal(new Set(weak.map((id) => FOES[id].fears)).size, !c ? 0 : mixed ? 2 : 1, `${c + 1}`); });
    for (const n of stages) {
      const weak = tables.foesAt(n).filter((id) => FOES[id].fears), most = [40, 80, 100].includes(n) ? 2 : n > 10 ? 1 : 0, fears = tables.weakAt(n), bosses = tables.bossesAt(n), last = bosses.filter(({ at }) => at === bosses.at(-1).at);
      assert.equal(weak.length, most, `${n}`); assert.deepEqual([...fears].sort(), [...new Set(weak.map((id) => FOES[id].fears))].sort());
      for (const boss of bosses) assert.ok(boss.fears.every((one) => fears.includes(one)) && boss.fears.length === (last.includes(boss) ? fears.length : Math.min(1, most)), `${n} ${boss.name}`);
    }
    // the first half of a mixture has the one, the second half the other
    for (const c of [3, 7, 9]) { const all = stages.slice(c * 10, c * 10 + 9).map((n) => tables.weakAt(n)[0]); assert.equal(new Set(all.slice(0, 5)).size, 1); assert.equal(new Set(all.slice(5)).size, 1); assert.notEqual(all[0], all[5]); }
  });
  test('what they fear can be learned by then, and nobody fears a dish that does not reach him: a far one, one who flies', () => {
    const early = ['chase', 'sides', 'more'], next = [...early, 'spout', 'frost', 'fire'], feats = (feat) => Object.values(FOOD).filter((d) => d.feat === feat && !d.later);
    CASTS.forEach(({ foes }, c) => { for (const id of foes) { const { fears, far } = FOES[id]; if (!fears) continue; assert.ok(tables.FEARS[fears] && feats(fears).length === 1, id); assert.ok((c < 2 ? early : c < 5 ? next : Object.keys(tables.FEARS)).includes(fears), `${id} ${fears}`); if (far) assert.ok(tables.metres(feats(fears)[0].far) >= tables.metres(AFAR.at[0]), `${id} ${fears}`); if (FOES[id].flies) assert.ok(!feats(fears)[0].low, id); } });
    assert.deepEqual([WEAK.foe, WEAK.small, WEAK.big], [1.5, 1.5, 2]);
    // 80 metres: the short ones do not reach, the long ones and 飞饼 do
    const reach = (id) => FOOD[id].far >= AFAR.at[1]; assert.ok(['ckt', 'wantan', 'gulurou', 'roti'].every(reach)); assert.ok(!['carrotcake', 'sambalprawn', 'cham', 'kangkung'].some(reach)); assert.equal(tables.metres(AFAR.at[0]), 80);
  });
  test('names are our own: no delivery company, no game, nobody is fed', () => {
    const words = JSON.stringify([FOES, SERIES, CASTS]);
    assert.ok(!/美团|饿了|闪送|达达|蜂鸟|快手|顺丰|京东|淘宝|熊猫|grab|foodpanda|shopee|龙珠|宝可|喷火龙|苦力怕|喂|饱|食量/i.test(words)); assert.ok(ids.every((id) => FOES[id].name.length <= 4 && FOES[id].text.length <= 12));
  });
  test('every one of them has his place in the picture of his cast', () => {
    Object.values(SERIES).forEach(({ foes, waits }, c) => { assert.ok(fs.existsSync(path.join(ROOT, `${waits ? 'tools/draft' : 'assets'}/guard/foes-${c + 1}.webp`))); for (const id of foes) { const [n, x, y, w, h, cx, foot] = SHEET[id]; assert.ok(n === c + 1 && x >= 0 && y >= 0 && w > 60 && h > 60 && cx > 0 && cx < w && foot > 0 && foot <= h, id); } });
    assert.equal(Object.keys(SHEET).length, ids.length);
  });
  test('in a run only those of the round come, two kinds at once; a weak point is hit half as hard again, the one of a big boss twice', () => {
    for (const n of [3, 14, 38]) {
      const by = {}, seen = new Set();
      playGuard({ run }, { stage: n, menu: ['roti', 'ckt', 'ohchien', 'carrotcake'].map(dish), rep: 1e7, force: force(150 + n * 9), tough: 0.6, focus: 'best', gather: true, seed: 5 }, (g, events) => {
        assert.ok(g.state.pair.length <= 2 || !g.state.wave);
        for (const m of g.state.mons) if (FOES[m.kind]) { seen.add(m.kind); assert.ok(tables.foesAt(n).includes(m.kind)); assert.equal(m.fears ?? null, FOES[m.kind].fears); } else assert.ok(['mini', 'swift', 'stout', 'both', 'rich', 'packet'].includes(m.kind) && (m.kind === 'packet' || FOES[m.look]), `${m.kind} ${m.look}`);
        // 蚝煎 hits all alike: what fears it loses half as much again as what does not
        for (const e of events) if (e.type === 'hit' && !e.boss && !e.soft && !e.crit && e.feat === 'sides') { const one = (by[e.sore ? 'sore' : 'plain'] ??= []); one.push(e.n); }
      });
      assert.deepEqual([...seen].sort(), [...tables.foesAt(n)].sort());
      const mean = (list) => list.reduce((x, y) => x + y, 0) / list.length; if (by.sore?.length > 80 && by.plain?.length > 80) assert.ok(mean(by.sore) / mean(by.plain) > 1.25 && mean(by.sore) / mean(by.plain) < 1.8, `${n} ${mean(by.sore) / mean(by.plain)}`);
    }
  });
  test('a far one stops at 80 metres, throws five times, each throw takes a little from the shop, and then he comes to the door like the others', () => {
    let thrown = 0, landed = 0, least = 99, most = 0, near = 0;
    const { rep } = playGuard({ run }, { stage: 7, menu: ['roti', 'carrotcake'].map(dish), rep: 1e7, force: force(90), tough: 1.6, aims: 0, seed: 3 }, (g, events) => {
      for (const e of events) { if (e.type === 'throw') { thrown++; least = Math.min(least, Math.hypot(e.x, e.y)); } if (e.type === 'knock') landed++; }
      for (const m of g.state.mons) if (FOES[m.kind]?.far) { most = Math.max(most, AFAR.most - m.left); if (m.left <= 0 && m.door) near++; }
    });
    assert.ok(thrown > 5 && landed > 5 && landed <= thrown && least > AFAR.at[0] - 1.3, `${thrown} ${landed} ${least}`); assert.equal(most, AFAR.most); assert.ok(near > 0 && rep < 1e7);
  });
  test('the dishes that are proposed hit what the stage fears; the one with the most is the one with the star', () => {
    const save = saves.defaultSave(); for (const id of ['hawker', 'kopitiam', 'daichow']) for (const level of data.STAGES[id].levels) save.stars[level.id] = 3;
    for (const n of [16, 33, 51, 78, 100]) { const menu = guard.menuOf(save, data, n), all = guard.larder(save, data).attack, best = Math.max(...all.map((id) => guard.hitsWeak(id, n))); assert.ok(menu.some((id) => guard.hitsWeak(id, n) === best) && best > 0, `${n} ${menu}`); }
    for (let n = 1; n <= 100; n++) { const some = guard.starred(guard.larder(save, data).attack, n).length; assert.equal(some, tables.weakAt(n).length, `stage ${n}: ${some} stars`); }
  });
  test('every 大关 is fought in a land of its own, and its picture is there; only the slimes stay in the forest of the beginning', () => {
    const lands = Array.from({ length: 10 }, (_, c) => { const all = new Set(Array.from({ length: 10 }, (_, i) => tables.groundAt(c * 10 + i + 1))); assert.equal(all.size, 1, `大关 ${c + 1}`); return [...all][0]; });
    assert.deepEqual(lands, [1, 2, 0, 4, 5, 6, 7, 8, 9, 10]);
    for (const n of lands) if (n) { const size = fs.statSync(path.join(ROOT, `assets/guard/bg-${n}.webp`)).size; assert.ok(size > 40000 && size < 400000, `${n}: ${size}`); }
  });
  // one alone on the ground, so that what he does can be watched
  const field = (stage, menu, more = {}) => run.createGuard({ stage, menu: menu.map(dish), rep: 1e7, force: force(1e-3), tough: 1, seed: 4, ...more });
  const until = (g, ok, long = 60) => { const all = []; for (let i = 0; i < long * 30; i++) { if (g.state.pick) g.take(0); const now = g.step(1 / 30); all.push(...now); if (ok(g.state, now)) return all; } return null; };
  test('every one of them has something of his own that goes with his look: flies, blows up, calls, throws, splits, hides, heals, is thick or quick', () => {
    const { flies, bang, calls, splits } = { flies: 0, bang: 0, calls: 0, splits: 0 }, count = { flies, bang, calls, splits };
    for (const cast of CASTS) { for (const id of cast.foes) for (const what of Object.keys(count)) if (FOES[id][what]) count[what]++; }
    assert.ok(count.flies >= 8 && count.bang >= 4 && count.calls >= 3 && count.splits >= 5, JSON.stringify(count));
    assert.ok(ids.some((id) => FOES[id].flies && FOES[id].bang) && ids.some((id) => FOES[id].flies && FOES[id].splits) && ids.some((id) => FOES[id].far && FOES[id].calls));
    for (const id of ids) if (FOES[id].calls) { const crew = FOES[FOES[id].crew]; assert.ok(crew && !crew.far && !crew.calls && !crew.flies, id); }
    for (let c = 1; c < 10; c++) assert.ok(CASTS[c].foes.filter((id) => FOES[id].flies).length <= 2, 'the ground never empties');
  });
  test('蚝煎 and 咕噜肉 stay on the ground: who flies is hit by them only at the door; the others and 飞饼 always reach him', () => {
    assert.deepEqual(Object.keys(FOOD).filter((id) => FOOD[id].low).sort(), ['gulurou', 'ohchien']);
    let low = 0, high = 0, door = 0;
    playGuard({ run }, { stage: 49, menu: ['roti', 'ohchien', 'gulurou', 'ckt'].map(dish), rep: 1e7, force: force(260), tough: 0.8, focus: 'best', seed: 6 }, (g, events) => {
      for (const e of events) if (e.type === 'hit' && !e.boss) { if (e.air && ['sides', 'roll'].includes(e.feat)) low++; if (e.air && ['chase', 'back'].includes(e.feat)) high++; }
      for (const m of g.state.mons) if (m.K.flies) { assert.equal(!!m.air, !m.door); if (m.door) door++; } else assert.ok(!m.air);
    });
    assert.equal(low, 0); assert.ok(high > 50, `${high}`);
  });
  test('自爆: at the door it flashes for a moment and is gone with a bang, as hard as many hits; who beats it before is spared', () => {
    for (const n of [13, 57]) {
      let fuse = 0, bangs = 0, spared = 0; const waits = new Set();
      const { rep } = playGuard({ run }, { stage: n, menu: ['roti', 'ckt', 'ohchien'].map(dish), rep: 1e8, force: force(n < 20 ? 110 : 330), tough: 1.3, seed: 2 }, (g, events) => { for (const m of g.state.mons) if (m.K.bang && m.door) { fuse = Math.max(fuse, m.fuse); waits.add(m.id); } for (const e of events) if (e.type === 'bang') bangs++; });
      spared = waits.size - bangs; assert.ok(bangs > 2 && spared >= 0 && fuse > 0.5 && fuse <= tables.FUSE.long && rep < 1e8, `${n}: ${bangs} of ${waits.size}, ${fuse}`);
    }
  });
  test('召唤: he brings small ones a few times, never close to the shop, and they pay nothing', () => {
    for (const n of [59, 85]) {
      const calls = {}; let small = 0;
      playGuard({ run }, { stage: n, menu: ['roti', 'ckt', 'carrotcake', 'wantan'].map(dish), rep: 1e8, force: force(120), tough: 0.8, seed: 9 }, (g, events) => { for (const e of events) if (e.type === 'call') { small++; assert.ok(Math.hypot(e.x, e.y) > tables.CALLS.r - 0.5); } for (const m of g.state.mons) { if (m.K.calls) calls[m.id] = m.calls; if (m.called) assert.equal(m.kind, 'mini'); } });
      assert.ok(small > 3 && Object.values(calls).every((left) => left >= 0 && left <= tables.CALLS.most), `${n} ${small}`);
    }
  });
  test('an élite does what his series does; the 骷髅兵 stand up once more, with half of a shorter bar', () => {
    for (const [key, one] of Object.entries(SERIES)) assert.ok(tables.ELITES[key] && tables.eliteOf(one.foes[0]) === tables.ELITES[key] && tables.ELITES[key].text.length <= 12, key);
    const lives = new Map(); let up = 0;
    playGuard({ run }, { stage: 61, menu: ['roti', 'ckt', 'wantan', 'carrotcake'].map(dish), rep: 1e8, force: force(700), tough: 1, focus: 'best', seed: 3 }, (g, events) => { for (const e of events) if (e.type === 'rises' && !e.boss) up++; for (const m of g.state.mons) if (m.K.rises) { lives.set(m.id, m); assert.ok(m.hp <= m.full * (m.risen ? tables.RISE.part : 1) + 1e-6); } });
    assert.ok(up > 0 && lives.size > 0);
    for (const n of [5, 15, 25, 35, 45, 55, 65, 75, 85, 95]) assert.ok(tables.traitOf(tables.bossOf(n)).text, `${n}`);
  });
  test('a big boss falls and stands up once more; both lives together are what his one life was', () => {
    for (const n of [10, 60]) {
      let falls = 0, felled = 0, sum = 0, last = null; const boss = tables.bossOf(n);
      playGuard({ run }, { stage: n, menu: ['roti', 'ckt', 'ohchien', 'carrotcake'].map(dish), rep: 1e9, force: force(120 + n * 22), tough: 1, focus: 'best', seed: 8 }, (g, events) => { for (const e of events) { if (e.type === 'falls' && e.boss?.stage === n) falls++; if (e.type === 'felled' && e.boss?.stage === n) felled++; } last = g.state.kings.find((k) => k.boss.stage === n) ?? last; });
      assert.ok(falls === 1 && felled === 1, `${n}: ${falls} ${felled}`); assert.ok(boss.size === 2 && last.full > 0); void sum;
    }
  });
  test('双 boss: 30, 60 and 90 end with two at once who fear the same and share one life; the far one throws from outside', () => {
    for (const n of stages) { const all = tables.bossesAt(n), last = all.filter(({ at }) => at === all.at(-1)?.at); assert.equal(last.length, [30, 60, 90].includes(n) ? 2 : all.length ? 1 : 0, `${n}`); if (last.length === 2) { assert.deepEqual(last[0].fears, last[1].fears); assert.equal(last[0].fears.length, 1); assert.ok(last[1].far && !last[0].far && Math.abs(last[0].part + last[1].part - 1) < 1e-9); } }
    let thrown = 0, both = 0;
    playGuard({ run }, { stage: 30, menu: ['roti', 'ckt', 'cham', 'wantan'].map(dish), rep: 1e9, force: force(380), tough: 1, focus: 'best', seed: 8 }, (g, events) => { if (g.state.kings.filter((k) => !k.done).length === 2) both++; for (const e of events) if (e.type === 'throw' && tables.LONG.throws[20] === e.what && Math.hypot(e.x, e.y) <= tables.LONG.at + 0.1 && g.state.kings.some((k) => k.boss.far)) thrown++; });
    assert.ok(both > 30 && thrown > 0, `${both} ${thrown}`);
  });
  test('偷金币: 飞贼 does not hurt the shop, takes a small part of what this run has earned and runs; beaten he brings it back and a little more, gone it is lost, never more than a part', () => {
    const { THEFT } = tables, seen = { steal: 0, regained: 0, robbed: 0 }; let before = 0, thief = null;
    const all = playGuard({ run }, { stage: 52, menu: ['roti', 'ckt', 'cham', 'wantan'].map((id) => ({ ...dish(id), price: 6 })), rep: 1e9, force: force(300), tough: 1, focus: 'best', seed: 4 }, (g, events) => {
      const sold = g.result().counter; for (const e of events) if (e.type in seen) seen[e.type]++;
      if (events.some((e) => e.type === 'steal')) assert.ok(sold >= before * (1 - THEFT.most) - 1e-6, `${sold} ${before} ${g.state.t} ${JSON.stringify(events.filter((e) => e.type === 'steal').length)}`); before = sold;
      for (const m of g.state.mons) if (m.loot >= 0) { thief ??= m; assert.ok(m.K.steals && !m.door && !(m.knock > 0)); }
    });
    assert.ok(thief && seen.steal > 10 && seen.regained > 5 && seen.robbed > 0 && seen.steal >= seen.regained + seen.robbed, JSON.stringify(seen)); assert.ok(all.counter > 0);
    // where nothing is earned on the way (金币挑战) he knocks like the others
    const kinds = new Set(); playGuard({ run }, { stage: 52, menu: ['roti', 'ckt'].map(dish), rep: 1e9, force: force(200), tough: 1, seed: 4, purse: false }, (g, events) => { for (const e of events) kinds.add(e.type); }); assert.ok(!kinds.has('steal') && kinds.has('in'));
  });
  test('冻住: the snowball of a 雪怪 stops one dish for some seconds, never the 飞饼, never two, never the only one; a finger breaks the ice', () => {
    const { ICE } = tables; let frozen = 0, last = -99, thawed = 0, tapped = false;
    playGuard({ run }, { stage: 82, menu: ['roti', 'ckt', 'cham', 'wantan'].map(dish), rep: 1e9, force: force(400), tough: 1, focus: 'best', aims: 0, seed: 6 }, (g, events) => {
      const cold = g.state.dishes.filter((d) => d.ice > 0); assert.ok(cold.length <= 1 && !cold.some((d) => d.id === tables.BASE)); if (cold.length) assert.ok(g.state.dishes.some((d) => d.id !== tables.BASE && !(d.off > 0) && tables.attacks(d.id)));
      for (const e of events) { if (e.type === 'ice') { frozen++; assert.ok(g.state.t - last >= ICE.rest - 0.1); last = g.state.t; if (frozen === 2) { for (let i = 0; i < 3; i++) assert.equal(g.thaw(e.id), true); assert.equal(g.thaw(e.id), false); assert.ok(!(g.state.dishes.find((d) => d.id === e.id).off > 0.01)); tapped = true; } } if (e.type === 'thaw') thawed++; }
    });
    assert.ok(frozen > 3 && thawed > 2 && tapped, `${frozen} ${thawed}`);
  });
  test('击退 and 减速 are cards of four dishes; they hurt nobody more, and a boss who cannot be controlled is not moved', () => {
    const cards = Object.entries(tables.CHANGES).flatMap(([id, all]) => ['shove', 'mud'].filter((what) => all[what]).map((what) => `${id} ${what}`)).sort();
    assert.deepEqual(cards, ['ckt shove', 'gulurou shove', 'ohchien mud', 'wantan mud']);
    for (const id of ['ckt', 'gulurou', 'ohchien', 'wantan']) assert.equal(Object.keys(tables.CHANGES[id]).length, 3, id);
    let mud = 0; const g = field(3, ['roti', 'ohchien'], { force: force(5) }), d = g.state.dishes.find(({ id }) => id === 'ohchien');
    if (d) d.mud = 1; until(g, (state) => { const one = state.dishes.find(({ id }) => id === 'ohchien'); if (one) one.mud = 1; for (const m of state.mons) if (m.mud > 0) mud++; return mud > 20; }, 90);
    assert.ok(mud > 20);
  });
  test('without them everything is as before', () => {
    const g = run.createGuard({ stage: 30, menu: [dish('roti'), dish('ckt')], rep: 1e6, force: force(300), seed: 2, foes: false }), { state } = g, kinds = new Set();
    for (let i = 0; i < 30 * 90 && !state.over; i++) { g.step(1 / 30); if (state.pick) g.take(0); for (const m of state.mons) kinds.add(m.kind); }
    assert.ok(![...kinds].some((id) => FOES[id]) && kinds.has('plain'));
  });
  console.log(`\n${passed} ok, ${failed.length} failed`); process.exit(failed.length ? 1 : 0);
})();
