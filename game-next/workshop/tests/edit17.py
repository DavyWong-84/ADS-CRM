def edit(p,pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
edit('src/game/sim.js',[
("    seatRoll: random(),\n    temperRoll: random(),\n    nerve: random() * 2 - 1,\n","    seatRoll: random(),\n"),
("  if (powers?.regulars) seatRegulars(","  const moods = seededRandom(seed * 31 + 9);          // whose temper it is, and how much longer or shorter each one waits\n  for (const plan of arrivals) { plan.temperRoll = moods(); plan.nerve = moods() * 2 - 1; }\n  if (powers?.regulars) seatRegulars("),
("* (tempered ? 1 + NERVE * plan.nerve : 1),","* (1 + (powers?.nerve ?? 0) * plan.nerve),"),
])
edit('src/game/collection.js',[
("    greet: reached(rulesId(level), GREET.from, data) ? GREET.patience : 0,","    nerve: tempers.length ? NERVE : 0,\n    greet: reached(rulesId(level), GREET.from, data) ? GREET.patience : 0,"),
])
s=open('src/game/collection.js',encoding='utf-8').read(); import re
m=re.search(r"import \{([^}]*TEMPERS[^}]*)\} from './powers.js'",s); s=s.replace(m[1],m[1].replace('TEMPERS','NERVE, TEMPERS')); open('src/game/collection.js','w',encoding='utf-8').write(s)
edit('tools/simtest.cjs',[
("""    const served = (tempers, later) => {
      const run = start({ types: ['office'], patience: 60 }""","""    const served = (tempers, later) => {
      const run = start({ types: ['rider'], patience: 60 }"""),
("const r = start({ types: ['office'] }, { powers: skillPack({}, { tempers }) }); return r.untilEvent('customerLost').at; };","const r = start({ types: ['rider'] }, { powers: skillPack({}, { tempers }) }); return r.untilEvent('customerLost').at; };"),
("    near((wait({ rush }) - 1.8) / (wait({}) - 1.8), rush.patienceMul, 0.01);\n  });\n","""    near((wait({ rush }) - 1.8) / (wait({}) - 1.8), rush.patienceMul, 0.01);
  });

  test('tempers: every customer has one of their own, the riders are always in a hurry, and no two wait equally long', () => {
    const { TEMPERS, NERVE } = powersOf, level = (id) => data.STAGES.hawker.levels.find((one) => one.id === id), save = saves.defaultSave();
    for (const [id, now] of [['hawker-4', []], ['hawker-5', ['rush', 'easy']], ['hawker-29', ['rush', 'easy', 'picky']]]) assert.deepEqual(Object.keys(collection.levelPowers(save, level(id), data)?.tempers ?? {}), now, id);
    // what a quick plate is worth is told, and paid, from the level with the card on it
    assert.deepEqual(['hawker-18', 'hawker-19'].map((id) => collection.levelPowers(save, level(id), data).tempers.rush.quickTipMul), [undefined, 3]);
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
"""),
("const tip = (tempers, lateBy) => start({ types: ['tourist'] }, { powers: skillPack({}, { tempers }) }).serveOne({ lateBy }).tip;","const first = (seed) => { const run = start({ types: ['tourist'] }, { powers: skillPack({}, { tempers: { picky } }), seed }); run.until(() => run.of('customerArrive').length); return run.of('customerArrive')[0].customer.temper; };\n    const seed = Array.from({ length: 40 }, (_, i) => i + 1).find((n) => first(n) === 'picky');\n    const tip = (tempers, lateBy) => start({ types: ['tourist'] }, { powers: skillPack({}, { tempers }), seed }).serveOne({ lateBy }).tip;"),
("    Object.values(powersOf.TEMPERS).forEach(({ from, types }) => {\n      const { level } = allLevels().find((entry) => entry.level.id === from);\n      assert.ok(types.some((type) => level.types.includes(type)), `${from} has customers with the new temper`);",
 "    Object.entries(powersOf.TEMPERS).forEach(([temper, { from, news }]) => {\n      const { level } = allLevels().find((entry) => entry.level.id === (news ?? from));\n      assert.ok(level.types.some((type) => data.CUSTOMER_TYPES[type].tempers[temper]), `${level.id} has customers with the new temper`);"),
])
