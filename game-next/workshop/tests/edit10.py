def edit(p,pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
edit('src/game/staff.js',[
("/** So many of one grade, all free, become one of the next; `nest`: the 燕窝 that the step from this grade asks for besides. */\nexport const MERGE = { people: 10, nest: [0, 0, 5, 10] };","/** By the grade that is given: so many of it, all free, become one of the next; `nest`: the 燕窝 that step asks for besides. */\nexport const MERGE = { people: [10, 10, 5, 5], nest: [0, 0, 5, 5] };"),
("return { grade, have, need: MERGE.people, nest: need ? { have: nest, need } : null, times: Math.min(Math.floor(have / MERGE.people), need ? Math.floor(nest / need) : Infinity) };","const people = MERGE.people[grade];\n    return { grade, have, need: people, nest: need ? { have: nest, need } : null, times: Math.min(Math.floor(have / people), need ? Math.floor(nest / need) : Infinity) };"),
("/** Ten free ones of a grade become one of the next: he keeps","/** The free ones of a grade become one of the next: he keeps"),
("  const ten = freeStaff(save).filter((one) => one.grade === grade).slice(0, MERGE.people);\n  save.staff.list = save.staff.list.filter((one) => !ten.includes(one));","  const given = freeStaff(save).filter((one) => one.grade === grade).slice(0, step.need);\n  save.staff.list = save.staff.list.filter((one) => !given.includes(one));"),
("ten[0].perk, ten[0].face","given[0].perk, given[0].face"),
])
edit('src/ui/staffsheet.js',[
("h('p', null, t`${MERGE.people} 位同一级的空闲员工，合成 1 位高一级的。看店和派工中的不会用到。`)","h('p', null, t('同一级的空闲员工，够数就合成 1 位高一级的。看店和派工中的不会用到。'))"),
("MATERIALS, MERGE, STAFF_NAMES","MATERIALS, STAFF_NAMES"),
])
edit('src/ui/drawsheet.js',[("words(t`+% 是看店时那间店每小时多赚的。10 个同级员工可以合成 1 个高一级的。`)","words(t('+% 是看店时那间店每小时多赚的。同级员工可以合成高一级的。'))")])
p='tools/simtest.cjs'; s=open(p,encoding='utf-8').read()
s=s.replace("gift: false, snacks: 0, bags: 0 },","gift: false, snacks: 0, swaps: 0 }, mail: { day: '', at: 0, over: 0, box: [] },")
s=s.replace("gift: false, snacks: 2, bags: 0 },","gift: false, snacks: 2, swaps: 0 }, mail: { day: '2026-01-01', at: 0, over: 3, box: [{ id: 'over', day: '', stamina: 9 }] },")
s=s.replace("chests: [true, 0], gift: 1, snacks: 2 },\n","chests: [true, 0], gift: 1, snacks: 2 }, mail: { day: '2026-01-01', over: 3.4, box: [{ id: 'over', stamina: 9 }, { id: 'over', stamina: 0 }, 7] },\n",1)
s=s.replace("done: [], crates: 0, hires: 0 },","done: [] },").replace("done: ['yard'], crates: 2, hires: 0 },","done: ['yard'] },")
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("const small = powersOf.BAG.sizes.hawker, { gifts }","const { gifts }")
one("1000 - small.five + gifts","1000 - 4 * powersOf.BAG.prices[0] + gifts") if False else one("assert.equal(save.coins, 1000 - small.five + gifts.reduce(","assert.equal(save.coins, had - staffOf.dealOf(5 * 0 + price, 5) + gifts.reduce(")
one("dealOf(5 * 0 + price, 5)","dealOf(price, 5)")
one("    save.coins = 1000;\n    const { gifts } = collection.openBags(save, 5, data, random);","    const price = collection.drawPrice(save, data), had = save.coins = 50000, { gifts } = collection.openBags(save, 5, data, random);")
i=s.index("  test('lucky bags grow with the shop:"); j=s.index("  test('looks: only a kind the gear has reached",i)
s=s[:i]+"""  test('lucky bags grow with the shop: dearer with every ten levels, fuller with every venue, and never worth opening for the coins alone', () => {
    const { BAG } = powersOf, save = saves.defaultSave(), middle = ([lo, hi]) => (lo + hi) / 2, seen = [];
    let before = null;
    for (const stageId of data.STAGE_ORDER) for (const [i, level] of data.STAGES[stageId].levels.entries()) {
      if (i % 10 === 0) {
        const size = collection.bagSize(save, data), at = `${stageId} ${i + 1}`;
        seen.push(size.price);
        assert.equal(size.price, collection.drawPrice(save, data));
        assert.deepEqual([1, 5, 10].map((count) => collection.bagCost(save, count, data)), [1, 4.5, 9].map((n) => n * size.price), at);
        const back = BAG.odds.coins / 100 * size.coins.reduce((sum, range, n) => sum + BAG.coinSizes[n].weight / 100 * middle(range), 0);
        assert.ok(back > 0.25 * size.price && back < 0.45 * size.price, `${at}: ${back} of ${size.price} coins come back`);
        if (before) assert.ok(size.price > before.price && middle(size.shards) >= middle(before.shards), at);
        before = size;
      }
      save.stars[level.id] = 1;
    }
    assert.deepEqual(seen, BAG.prices, 'one price for each round of ten');
  });

"""+s[j:]
one("[have(0), dailyOf.staminaState(save, data, NOON).max], [60, 60]","[have(0), dailyOf.staminaState(save, data, NOON).max], [120, 120]")
one("    assert.equal(have(0), 55);\n    assert.equal(have(0.5), 55);","    assert.equal(have(0), 115);\n    assert.equal(have(0.5), 115);")
one("[have(1), have(3), have(300)], [56, 58, 60]);\n    for (let i = 0; i < 12; i++)","[have(1), have(3), have(300)], [116, 118, 120]);\n    for (let i = 0; i < 24; i++)")
one("dailyOf.addStamina(save, data, at(300), 100);\n    assert.deepEqual([have(300), have(900)], [100, 100],","dailyOf.addStamina(save, data, at(300), 160);\n    assert.deepEqual([have(300), have(900)], [160, 160],")
one("dailyOf.spendStamina(save, data, at(900), 45);\n    assert.equal(have(960), 60);\n    assert.equal(have(-5000), 55,","dailyOf.spendStamina(save, data, at(900), 45);\n    assert.equal(have(960), 120);\n    assert.equal(have(-5000), 115,")
one("dailyOf.staminaState(strong, data, NOON).max >= 90","dailyOf.staminaState(strong, data, NOON).max >= 150")
one("    assert.equal(dailyOf.bagsLeft(save, NOON), dailyOf.bagsLeft(finish(saves.defaultSave(), 'hawker'), NOON), 'not among the bags of the day');\n","")
one("[gemsOf.buyGood(save, data, NOON, 'coins', random).reason, gemsOf.buyGood(save, data, NOON, 'coins', random).missing], ['gems', 8]","[gemsOf.buyGood(save, data, NOON, 'shards', random).reason, gemsOf.buyGood(save, data, NOON, 'shards', random).missing], ['gems', 13]")
one("gemsOf.buyGood(save, data, NOON, 'coins', random).ok && gemsOf.buyGood(save, data, NOON, 'coins', random).ok);\n    assert.deepEqual([save.gems, box().left], [50, 0]);","gemsOf.buyGood(save, data, NOON, 'shards', random).ok && gemsOf.buyGood(save, data, NOON, 'shards', random).ok);\n    assert.deepEqual([save.gems, box().left], [40, 0]);")
i=s.index("  test('lucky bags: only so many a day, for coins and never for 钻石'"); j=s.index("}\n",s.index("钻石 buy no bag",i)); j=s.index("\n",s.index("  });",i))+1
s=s[:i]+"""  test('draws: as many as there are coins for, no count for the day, and never for 钻石', () => {
    const save = finish(saves.defaultSave(), 'hawker'), random = seededRandom(5);
    save.coins = 1e7;
    save.gems = 500;
    for (let i = 0; i < 12; i++) assert.equal(dailyOf.buyBags(save, 10, data, NOON, random).gifts.length, 10);
    save.coins = 0;
    assert.equal(dailyOf.buyBags(save, 1, data, NOON, random).reason, 'coins');
    assert.equal(save.gems, 500, '钻石 buy no bag');
  });

  test('换金币: three times a day for nothing, ten more for 钻石, more coins for a higher 头家', () => {
    const { SWAP } = gemsOf, save = finish(saves.defaultSave(), 'hawker'), state = (now = NOON) => gemsOf.swapState(save, now);
    assert.deepEqual([SWAP.free, SWAP.more], [3, 10]);
    save.gems = 7;
    const coins = save.coins, one = SWAP.coins(heroOf.heroLevel(save).level);
    for (let i = 0; i < 3; i++) { assert.deepEqual([state().free, state().gems], [3 - i, 0]); assert.ok(gemsOf.swapCoins(save, NOON).ok); }
    assert.deepEqual([save.gems, save.coins, state().free, state().more, state().gems], [7, coins + 3 * one, 0, 10, SWAP.gems]);
    assert.ok(gemsOf.swapCoins(save, NOON).ok);
    assert.deepEqual([save.gems, state().more, gemsOf.swapCoins(save, NOON)], [2, 9, { ok: false, reason: 'gems', missing: SWAP.gems - 2 }]);
    save.gems = 1000;
    for (let i = 0; i < 9; i++) assert.ok(gemsOf.swapCoins(save, NOON).ok);
    assert.deepEqual([state().free, state().more, gemsOf.swapCoins(save, NOON).reason], [0, 0, 'limit']);
    assert.deepEqual([state(NOON + DAY).free, state(NOON + DAY).more], [3, 10]);
    const steps = [1, 10, 30, 50, 70, 100].map(SWAP.coins);
    assert.ok(steps.every((n, i) => !i || n > steps[i - 1]), steps.join(' '));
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
    look(NOON + 20 * DAY);
    assert.ok(look(NOON + 20 * DAY).letters.length <= 1);
  });
"""+s[j:]
one("three of a grade make one of the next'","ten, then five of a grade make one of the next'")
i=s.index("    // three free 学徒 are one 帮厨"); j=s.index("    near(staffOf.GRADES.reduce(",i)
s=s[:i]+"""    // ten free 学徒 are one 帮厨; the one who minds a shop is not taken, and nobody goes unasked
    const { MERGE } = staffOf, free = (grade) => staffOf.freeStaff(save).filter((one) => one.grade === grade).length;
    for (let i = free(0); i < 9; i++) hired(save, 0, 'runner');
    assert.deepEqual([staffOf.mergeable(save), staffOf.merge(save, 0).reason], [[], 'few']);
    hired(save, 0, 'runner');
    assert.deepEqual(staffOf.mergeable(save), [0]);
    const before = save.staff.list.length, { one } = staffOf.merge(save, 0);
    assert.deepEqual([one.grade, save.staff.list.length, staffOf.merge(save, 0).ok], [1, before - 9, false]);
    // A and S: five each, and 燕窝 besides; nothing comes after S
    assert.deepEqual([MERGE.people, MERGE.nest], [[10, 10, 5, 5], [0, 0, 5, 5]]);
    for (const grade of [2, 3]) {
      for (let i = free(grade); i < 5; i++) hired(save, grade);
      save.stock.nest = 4;
      assert.equal(staffOf.merge(save, grade).reason, 'nest');
      save.stock.nest = 5;
      assert.deepEqual([staffOf.merge(save, grade).one.grade, save.stock.nest, free(grade)], [grade + 1, 0, 0]);
    }
    assert.equal(staffOf.merge(save, 4).ok, false);
    // hiring: as many as there are coins for, ten are a tenth cheaper, and the house has room for so many
    const bag = 200, price = staffOf.HIRE.price * bag;
    save.coins = price * 14 + 10;
    assert.equal(staffOf.hire(save, bag, random, 10).list.length, 10);
    for (let i = 0; i < 5; i++) assert.ok(staffOf.hire(save, bag, random).ok);
    assert.deepEqual([save.coins, staffOf.hire(save, bag, random).reason], [10, 'coins']);
    save.coins = 1e9;
    while (staffOf.hire(save, bag, random).ok);
    assert.deepEqual([save.staff.list.length, staffOf.hire(save, bag, random).reason], [staffOf.HIRE.most, 'full']);
"""+s[j:]
one("""    save.coins = staffOf.CRATE.price * 12;
    let bought = 0;
    while (staffOf.buyCrate(save, NOON, random).ok) bought++;
    assert.deepEqual([bought, staffOf.buyCrate(save, NOON, random).reason, staffOf.cratesLeft(save, NOON + DAY)], [staffOf.CRATE.perDay, 'limit', staffOf.CRATE.perDay]);
""","""    save.coins = staffOf.CRATE.price * 200 * 9;
    assert.equal(staffOf.buyCrates(save, 200, random, 10).gifts.length, 10);
    save.coins = 0;
    assert.equal(staffOf.buyCrates(save, 200, random).reason, 'coins');
""")
one("while ((seat() || staffOf.freeStaff(save).length","while ((seat() || staffOf.freeStaff(save).length")
one("let gemsOf, unlocksOf;","let gemsOf, mailOf, unlocksOf;")
open(p,'w',encoding='utf-8').write(s)
