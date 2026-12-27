f='/tmp/claude-0/s/131350770848/scratchpad/next/game/tools/simtest.cjs'
s=open(f).read()
a="  test('staff: what they add where they mind a shop, ten, then five of a grade make one of the next', () => {"
assert s.count(a)==1
new = r"""  // The twelve 厨神: each has a gift of his own that works as soon as he is in the house; two of the same person count once.
  test('厨神: twelve gifts, one each; what is not S has none, and the same person twice counts once', () => {
    const { LEGENDS, legendOf, legendPowers } = staffOf, { LEGEND } = balance, save = saveAt(1);
    assert.deepEqual([LEGENDS.length, new Set(LEGENDS.map(({ key }) => key)).size, new Set(LEGENDS.map(({ title }) => title)).size], [12, 12, 12]);
    assert.deepEqual([...LEGENDS.map(({ key }) => key)].sort(), Object.keys(LEGEND).sort());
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
      const run = start({ customers: 1, arrive: [1, 1], recipes: ['ckt'], modChance: 0, patience: 300 }, { loadout: extra }), slot = run.state.slots[0];
      let right = 0, dish = false, burnt = 0;
      for (const id of data.RECIPES.ckt.steps) { run.sim.tapIngredient(id); run.for(1); }
      run.sim.tapSlot(slot.id);
      for (let i = 0; i < 3000 && burnt === 0; i++) { run.sim.update(0.02); if (slot.state === 'done' && slot.perfect) right += 0.02; dish = dish || slot.state === 'done'; burnt = run.of('burn').length; }
      return { right, dish, burnt, rescued: run.of('rescue').length };
    };
    const { perfectWindow } = data.STATIONS.wok, plain = leave({}), long = leave({ perfectMul: 1.15 }), saved = leave({ rescue: 1 });
    assert.ok(plain.dish, 'a dish was cooked');
    near(plain.right, perfectWindow, 0.05); near(long.right, perfectWindow * 1.15, 0.05);
    assert.deepEqual([plain.burnt, plain.rescued, saved.rescued, saved.burnt], [1, 0, 1, 1], 'once a level, the next one burns');
    near(saved.right, perfectWindow * 2, 0.1);
    // only the dearest dish of the level
    const bill = (recipe, bestMul) => { const run = start({ customers: 1, arrive: [1, 1], recipes: ['ckt', 'ohchien'], modChance: 0, patience: 300 }, { loadout: { bestMul } }); return run.sim.dishPrice?.({ recipe, mods: [] }); };
    if (bill('ckt', 1) !== undefined) assert.deepEqual([bill('ckt', 1.1), bill('ohchien', 1.1)], [bill('ckt', 1), round1(bill('ohchien', 1) * 1.1)]);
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

"""
s=s.replace(a,new+a); open(f,'w').write(s)
