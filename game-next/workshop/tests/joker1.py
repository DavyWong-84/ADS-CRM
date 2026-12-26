import re,shutil
R='/tmp/claude-0/s/131350770848/scratchpad/next/game/'
shutil.copy('/tmp/claude-0/s/131350770848/scratchpad/clay/game2/joker.webp',R+'assets/staff/joker.webp')
def ed(f,*pairs):
    p=R+f; s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
ed('src/game/staff.js',
("  nest: { name: '燕窝', from: null },\n","  nest: { name: '燕窝', from: null },\n  // 小丑卡: stands in for anybody of its grade when 厨神 are made (MERGE). One for each venue with all of its stars (unlocks.js).\n  jokerA: { name: 'A 级小丑卡', from: null },\n"),
(" * same person, the one who rises among them (0: anybody will do); `nest`: the 燕窝 that step asks for besides.\n */"," * same person, the one who rises among them (0: anybody will do); `nest`: the 燕窝 that step asks for besides; `joker`: the\n * 小丑卡 that may go in the place of one of them, whoever it is, but never of the one who rises: one card each time.\n */"),
("nest: [0, 0, 5, 5] };","nest: [0, 0, 5, 5], joker: [null, null, null, 'jokerA'] };"),
(" * The four steps from a grade to the next: [{ grade, have, need, same: { have, need } | null, nest: { have, need } | null,\n * ready }]. have: the free ones (whoever minds a venue or is on an errand is not taken); same: the most there are of one person.\n",
 " * The four steps from a grade to the next: [{ grade, have, need, same: { have, need } | null, nest: { have, need } | null,\n * joker, ready }]. have: the free ones (whoever minds a venue or is on an errand is not taken); same: the most there are of one\n * person; joker: how many cards there are for this step, null when it takes none; ready: with the help of a card, if there is one.\n"),
("""    return { grade, have, need: people, same: alike ? { have: most, need: alike } : null, nest: need ? { have: nest, need } : null, ready: have >= people && most >= alike && nest >= need };""",
"""    const joker = MERGE.joker[grade] ? stockOf(save, MERGE.joker[grade]) : null, help = joker > 0 && most > 0 ? 1 : 0;
    return { grade, have, need: people, same: alike ? { have: most, need: alike } : null, nest: need ? { have: nest, need } : null, joker, ready: have + help >= people && most + help >= alike && nest >= need };"""),
(" * Who goes when a person rises: { alike: [himself, the same ones], any: [the others], pool }. pool:"," * Who goes when a person rises: { alike: [himself, the same ones], any: [the others], pool, joker, full }. pool:"),
("nobody's pair is broken up without need; `picked`: ids chosen for them.\n */","nobody's pair is broken up without need; `picked`: ids chosen for them. `card`: a 小丑卡 goes too; joker: in whose place,\n * 'same' (when there are too few of him) or 'any'; full: nobody is missing.\n */"),
("export function party(save, grade, face, picked = []) {","export function party(save, grade, face, picked = [], card = false) {"),
("alike = own.slice(0, MERGE.same[grade]);\n","alike = own.slice(0, MERGE.same[grade]);\n  const joker = !card || !own.length ? null : alike.length < MERGE.same[grade] ? 'same' : 'any', others = MERGE.people[grade] - MERGE.same[grade] - (joker === 'any' ? 1 : 0);\n"),
("  return { alike, any: [...wanted, ...rest].slice(0, MERGE.people[grade] - MERGE.same[grade]), pool };","  const any = [...wanted, ...rest].slice(0, others);\n  return { alike, any, pool, joker, full: alike.length + (joker === 'same' ? 1 : 0) === MERGE.same[grade] && any.length === others };"),
("For 名厨 and 厨神 `face` says who rises, `picked` who the others are. */\nexport function merge(save, grade, face, picked) {\n  const step = mergeState(save)[grade];\n  if (!step || step.have < step.need) return { ok: false, reason: 'few' };\n",
 "For 名厨 and 厨神 `face` says who rises, `picked` who the others are, `card` that a 小丑卡 goes for one of them. */\nexport function merge(save, grade, face, picked, card = false) {\n  const step = mergeState(save)[grade], help = card ? 1 : 0;\n  if (card && !(step?.joker > 0)) return { ok: false, reason: 'joker' };\n  if (!step || step.have + help < step.need) return { ok: false, reason: 'few' };\n"),
("const { alike, any } = step.same ? party(save, grade, face ?? risers(save, grade)[0].face, picked) :","const { alike, any, full } = step.same ? party(save, grade, face ?? risers(save, grade)[0]?.face, picked, card) :"),
("slice(0, step.need) };\n  const given","slice(0, step.need), full: true };\n  const given"),
("if (step.same && alike.length < step.same.need) return","if (!full) return"),
("  if (step.nest) addStock(save, 'nest', -step.nest.need);\n","  if (step.nest) addStock(save, 'nest', -step.nest.need);\n  if (card) addStock(save, MERGE.joker[grade], -1);\n"),
)
ed('src/game/unlocks.js',
("    ...venues.map((id) => ({ id: 'shop:' + id,","    // every star of a venue: the only 小丑卡 it has to give\n    ...venues.map((id) => ({ id: 'stars:' + id, when: (save) => allStars(save, data.STAGES[id]), reward: { stock: [['jokerA', 1]] } })),\n    ...venues.map((id) => ({ id: 'shop:' + id,"),
("/** [{ id, reward }] of everything","/** Three stars in each level of a venue. */\nexport const allStars = (save, stage) => stage.levels.every(({ id }) => save.stars[id] === 3);\n\n/** [{ id, reward }] of everything"),
)
ed('src/life.js',("mergeStaff: (grade, face, picked) => run((save) => staff.merge(save, grade, face, picked)),","mergeStaff: (grade, face, picked, card) => run((save) => staff.merge(save, grade, face, picked, card)),"))
ed('src/game/codes.js',
("neon: 20 },\n    staff: [","neon: 20, nest: 30, jokerA: 3 },\n    staff: ["),
(" *   staff       [grade, perk] of each who comes to work (staff.js GRADES, PERKS); their faces go round by turns\n"," *   staff       [grade, perk, face] of each who comes to work (staff.js GRADES, PERKS); without a face they go round by turns\n"),
("[0, 'runner'], [0, 'buyer'],\n    ],","[0, 'runner'], [0, 'buyer'],\n      // with two of the 名厨 above and a 小丑卡: one more 厨神 to make\n      [3, 'keeper', 2], [3, 'runner', 6], [3, 'buyer', 9],\n    ],"),
("forEach(([grade, perk], face) =>","forEach(([grade, perk, own], turn) =>"),
("face: face % STAFF_NAMES.length }))","face: own ?? turn % STAFF_NAMES.length }))"),
)
