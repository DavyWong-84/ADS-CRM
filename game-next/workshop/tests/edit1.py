import re,io
def sub(path, pairs):
    s=open(path,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1, (path, s.count(a), a[:80])
        s=s.replace(a,b)
    open(path,'w',encoding='utf-8').write(s)
sub('src/game/staff.js',[
("(员工) who mind it. Staff come in five grades, are hired for coins, can be sent on errands, and three\n// of one grade can be trained into one of the next.","(员工) who mind it. Staff come in five grades, are drawn for coins, can be sent on errands, and ten\n// of one grade become one of the next (the two highest steps also ask for 燕窝)."),
("  neon: { name: '霓虹灯', from: 11 },\n};\nexport const MATERIAL_IDS = Object.keys(MATERIALS);",
"""  neon: { name: '霓虹灯', from: 11 },
  // 升级食材: no building asks for it. It is what the ten 师傅 (名厨) need besides themselves to become one
  // 名厨 (厨神), and comes from two places only: one of the errands, and the last chest of the week.
  nest: { name: '燕窝', from: null },
};
export const MATERIAL_IDS = Object.keys(MATERIALS).filter((id) => MATERIALS[id].from !== null);
/** Ten in one go cost a tenth less, whatever is drawn: bags, staff or materials. */
export const MANY = 10;
export const dealOf = (price, count) => (count >= MANY / 2 ? Math.round(price * count * 0.9) : price * count);"""),
("export const HIRE = { price: 300, perDay: 5, most: 40 };\n/** So many of one grade, all free, are trained into one of the next. */\nexport const TRAIN = 3;",
"""export const HIRE = { price: 300, perDay: 10, most: 99 };
/** So many of one grade, all free, become one of the next; `nest`: the 燕窝 that the step from this grade asks for besides. */
export const MERGE = { people: 10, nest: [0, 0, 5, 10] };"""),
("""/** Hires one for coins: mostly 学徒, a 厨神 once in two hundred. */
export function hire(save, now, random) {
  if (hiresLeft(save, now) < 1) return { ok: false, reason: 'limit' };
  if (save.staff.list.length >= HIRE.most) return { ok: false, reason: 'full' };
  if (save.coins < HIRE.price) return { ok: false, reason: 'coins', missing: HIRE.price - save.coins };
  save.coins -= HIRE.price;
  save.staff.hires++;
  const grade = byWeight(GRADES.map(({ odds }, i) => [i, odds]), random), perk = pick(Object.keys(PERKS), random);
  return { ok: true, price: HIRE.price, one: addMember(save, grade, perk, Math.floor(random() * STAFF_NAMES.length) % STAFF_NAMES.length) };
}""",
"""/** Draws `count` of them for coins: mostly 学徒, a 厨神 once in two hundred. @returns {{ ok, price?, list? }} */
export function hire(save, now, random, count = 1) {
  const price = dealOf(HIRE.price, count);
  if (hiresLeft(save, now) < count) return { ok: false, reason: 'limit' };
  if (save.staff.list.length + count > HIRE.most) return { ok: false, reason: 'full' };
  if (save.coins < price) return { ok: false, reason: 'coins', missing: price - save.coins };
  save.coins -= price;
  save.staff.hires += count;
  const list = Array.from({ length: count }, () => {
    const grade = byWeight(GRADES.map(({ odds }, i) => [i, odds]), random), perk = pick(Object.keys(PERKS), random);
    return addMember(save, grade, perk, Math.floor(random() * STAFF_NAMES.length) % STAFF_NAMES.length);
  });
  return { ok: true, price, list };
}"""),
("""/** Grades of which three are free to be trained into one of the next. */
export const trainable = (save) => GRADES.map((_, grade) => grade).filter((grade) => grade < GRADES.length - 1 && freeStaff(save).filter((one) => one.grade === grade).length >= TRAIN);
/** Three free ones of a grade become one of the next: he keeps the name and the perk of the first. */
export function train(save, grade) {
  const three = freeStaff(save).filter((one) => one.grade === grade).slice(0, TRAIN);
  if (grade >= GRADES.length - 1 || three.length < TRAIN) return { ok: false, reason: 'few' };
  save.staff.list = save.staff.list.filter((one) => !three.includes(one));
  return { ok: true, one: addMember(save, grade + 1, three[0].perk, three[0].face) };
}""",
"""/**
 * The four steps from a grade to the next: [{ grade, have, need, nest: { have, need } | null, times }]. have: the free
 * ones (whoever minds a venue or is on an errand is not taken); times: how often it can be done now.
 */
export function mergeState(save) {
  const free = freeStaff(save), nest = stockOf(save, 'nest');
  return MERGE.nest.map((need, grade) => {
    const have = free.filter((one) => one.grade === grade).length;
    return { grade, have, need: MERGE.people, nest: need ? { have: nest, need } : null, times: Math.min(Math.floor(have / MERGE.people), need ? Math.floor(nest / need) : Infinity) };
  });
}
export const mergeable = (save) => mergeState(save).filter(({ times }) => times > 0).map(({ grade }) => grade);
/** Ten free ones of a grade become one of the next: he keeps the name and the perk of the first. */
export function merge(save, grade) {
  const step = mergeState(save)[grade];
  if (!step?.times) return { ok: false, reason: step && step.have >= step.need ? 'nest' : 'few' };
  const ten = freeStaff(save).filter((one) => one.grade === grade).slice(0, MERGE.people);
  save.staff.list = save.staff.list.filter((one) => !ten.includes(one));
  if (step.nest) addStock(save, 'nest', -step.nest.need);
  return { ok: true, one: addMember(save, grade + 1, ten[0].perk, ten[0].face) };
}"""),
("""/** Buys one 建材包. @returns {{ ok, price?, gift?: { id, count, more: boolean } | { coins } }}  more: a 采购 found one more */
export function buyCrate(save, now, random) {
  if (cratesLeft(save, now) < 1) return { ok: false, reason: 'limit' };
  if (save.coins < CRATE.price) return { ok: false, reason: 'coins', missing: CRATE.price - save.coins };
  save.coins -= CRATE.price;
  save.staff.crates++;
  const inside""",
"""/** Draws `count` 建材包. @returns {{ ok, price?, gifts?: ({ id, count, more: boolean } | { coins })[] }}  more: a 采购 found one more */
export function buyCrates(save, now, random, count = 1) {
  const price = dealOf(CRATE.price, count);
  if (cratesLeft(save, now) < count) return { ok: false, reason: 'limit' };
  if (save.coins < price) return { ok: false, reason: 'coins', missing: price - save.coins };
  save.coins -= price;
  save.staff.crates += count;
  return { ok: true, price, gifts: Array.from({ length: count }, () => openCrate(save, random)) };
}
function openCrate(save, random) {
  const inside"""),
("    return { ok: true, price: CRATE.price, gift: { coins } };","    return { coins };"),
("  return { ok: true, price: CRATE.price, gift: { id: inside.id, count, more: count > inside.count } };","  return { id: inside.id, count, more: count > inside.count };"),
("  { id: 'bazaar', name: '去夜市淘货', hours: 8, gives: [['neon', 1], ['tile', 1]] },\n","  { id: 'bazaar', name: '去夜市淘货', hours: 8, gives: [['neon', 1], ['tile', 1]] },\n  { id: 'nest', name: '去燕屋采燕窝', hours: 8, gives: [['nest', 2]] },\n"),
("/** The three errands of the day (they change every day, and in a week each comes up three times). */","/** The three errands of the day (they change every day, and in eight days each comes up three times). */"),
])
sub('src/life.js',[
("    buyCrate: () => run((save) => staff.buyCrate(save, now(), random), ({ price }) => ({ spend: price })),\n    hireStaff: () => run((save) => staff.hire(save, now(), random), ({ price }) => ({ spend: price })),\n    trainStaff: (grade) => run((save) => staff.train(save, grade)),",
"    buyCrates: (count) => run((save) => staff.buyCrates(save, now(), random, count), ({ price }) => ({ spend: price })),\n    hireStaff: (count) => run((save) => staff.hire(save, now(), random, count), ({ price }) => ({ spend: price })),\n    mergeStaff: (grade) => run((save) => staff.merge(save, grade)),"),
])
sub('src/game/collection.js',[
("export const bagCost = (save, count, data) => { const { price, five } = bagSize(save, data); return count === 5 ? five : price * count; };","export const bagCost = (save, count, data) => dealOf(bagSize(save, data).price, count);"),
])
s=open('src/game/powers.js',encoding='utf-8').read(); s=re.sub(r"(price: \d+), five: \d+,",r"\1,",s); open('src/game/powers.js','w',encoding='utf-8').write(s)
