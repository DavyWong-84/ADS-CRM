import re,sys
G='/tmp/claude-0/s/131350770848/scratchpad/next/game/'
def ed(f,pairs):
    s=open(G+f).read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:70]); s=s.replace(a,b)
    open(G+f,'w').write(s)
ed('src/game/balance.js',[("/** The most that everything together may ever come to.","""/**
 * 厨神: what the gift of each of the twelve is worth, by grade from S up (staff.js LEGENDS says whose it is): the
 * first number is S, a grade above it takes the next one. None of them makes anything quicker, and like the talents they stand
 * outside the ceiling below: the stars never count on one.
 */
export const LEGEND = {
  perfect: [0.15],                                               // 「刚刚好」 lasts longer
  wait: [0.05], twice: [0.04], tip: [0.10],                      // as the attributes do
  best: [0.10],                                                  // the dearest dish of the level sells for more
  rescue: [1],                                                   // burnt dishes a level that come back by themselves
  xp: [0.05], endless: [0.20],                                   // experience of levels; coins of 不打烊
  income: [0.10], hours: [4],                                    // every venue: an hour's earnings, hours the till holds
  stamina: [20], nest: [1],                                      // by letter: a day, a week
};

/** The most that everything together may ever come to.""")])
ed('src/game/staff.js',[("// Nothing here costs real money; every price is in coins.\n","""//                  sent: { day: '', week: '' } }      sent: the last letters of the 厨神 who send something (mail.js)
// Nothing here costs real money; every price is in coins.
import { LEGEND } from './balance.js';
import { t } from '../lang/lang.js';
"""),
("""/** `price`: in lucky bags, like that of a 建材包""","""
/**
 * 厨神: from this grade on everybody is somebody, with a title and a gift of his own. By face, like STAFF_NAMES. A gift
 * works as soon as he is in the house, wherever he is; two of the same person count once. How much: balance.js LEGEND.
 */
export const LEGEND_FROM = 4;
const share = (part) => `${Math.round(part * 1000) / 10}%`;
export const LEGENDS = [
  { title: '火神', key: 'perfect', line: (by) => t`「刚刚好」的时间长 ${share(by)}` },
  { title: '花仙', key: 'wait', line: (by) => t`客人多等 ${share(by)}` },
  { title: '狮王', key: 'twice', line: (by) => t`${share(by)} 机会多出一份` },
  { title: '蝶后', key: 'tip', line: (by) => t`小费 +${share(by)}` },
  { title: '仙翁', key: 'stamina', line: (by) => t`每天多送 ${by} 体力` },
  { title: '财神', key: 'income', line: (by) => t`所有店每小时多赚 ${share(by)}` },
  { title: '龙王', key: 'best', line: (by) => t`每关最贵的菜贵 ${share(by)}` },
  { title: '算神', key: 'hours', line: (by) => t`所有店的钱箱多装 ${by} 小时` },
  { title: '星君', key: 'endless', line: (by) => t`「不打烊」金币 +${share(by)}` },
  { title: '凤凰', key: 'rescue', line: (by) => t`每关 ${by} 次，煮焦了自动救回` },
  { title: '鹤仙', key: 'xp', line: (by) => t`闯关经验 +${share(by)}` },
  { title: '月神', key: 'nest', line: (by) => t`每周多送 ${by} 个燕窝` },
];
/** { title, key, by, line } of a 厨神, line in words; null for everybody else. */
export function legendOf({ grade, face }) {
  if (grade < LEGEND_FROM) return null;
  const { title, key, line } = LEGENDS[face % LEGENDS.length], steps = LEGEND[key], by = steps[Math.min(grade - LEGEND_FROM, steps.length - 1)];
  return { title, key, by, line: line(by) };
}
/** What the 厨神 of the house do, by key of LEGEND: { perfect: 0.15, wait: 0, … }. */
export function legendPowers(save) {
  const all = Object.fromEntries(Object.keys(LEGEND).map((key) => [key, 0]));
  for (const one of save.staff.list) { const own = legendOf(one); if (own) all[own.key] = Math.max(all[own.key], own.by); }
  return all;
}

/** `price`: in lucky bags, like that of a 建材包"""),
("""/** The staff of a venue and what they add to it: { ids, income, hours }. */""","""/** The staff of a venue and what is added to it, by them and by the 厨神 who do something for every venue: { ids, income, hours }. */"""),
("""  let income = 0, hours = 0;
  for (const id of ids)""","""  let { income, hours } = legendPowers(save);
  for (const id of ids)"""),
])
ed('src/game/save.js',[("jobs: [], day: '', done: [] },      // staff.js","jobs: [], day: '', done: [], sent: { day: '', week: '' } },      // staff.js"),
("const { next, list, posts, jobs, day, done } = raw.staff,","const { next, list, posts, jobs, day, done, sent } = raw.staff, when = (id) => word(isRecord(sent) ? sent[id] : undefined) ?? '',"),
("done: Array.isArray(done) ? done.filter((id) => word(id) !== undefined) : [],\n","done: Array.isArray(done) ? done.filter((id) => word(id) !== undefined) : [], sent: { day: when('day'), week: when('week') },\n"),
("word(letter.id) !== undefined && count(letter.stamina) >= 1)","word(letter.id) !== undefined && (count(letter.stamina) >= 1 || count(letter.nest) >= 1))"),
(".map(({ id, day: sent, stamina, gems, coins }) => ({ id, day: word(sent) ?? '', stamina: count(stamina), ...(count(gems)",".map(({ id, day: sent, stamina, nest, gems, coins }) => ({ id, day: word(sent) ?? '', stamina: count(stamina) ?? 0, ...(count(nest) && { nest: count(nest) }), ...(count(gems)"),
])
ed('src/game/mail.js',[("// 邮箱: what waits for the player until he takes it. Two kinds of letters: the stamina that would have come\n// back while it was full, counted by the day and posted the next day, so many at most ('over'); and what\n// the cards of a member bring every day ('life', 'month': cards.js).","// 邮箱: what waits for the player until he takes it. Three kinds of letters: the stamina that would have come\n// back while it was full, counted by the day and posted the next day, so many at most ('over'); what the\n// cards of a member bring every day ('life', 'month': cards.js); and what two of the 厨神 send (staff.js\n// LEGENDS): stamina every day ('stamina'), 燕窝 every week ('nest')."),
("stamina: 60, gems?, coins? }] }","stamina: 60, gems?, coins?, nest? }] }"),
("import { STAMINA, staminaState, dayOf, addStamina } from './daily.js';","import { staminaState, dayOf, weekOf, addStamina } from './daily.js';" ),
("import { cardLetters } from './cards.js';","import { cardLetters } from './cards.js';\nimport { legendPowers, addStock } from './staff.js';"),
("/** Counts what has been lost","""/** What the 厨神 send, today and this week: from the day the first of them is in the house. */
function legendLetters(save, now) {
  const { stamina, nest } = legendPowers(save), { sent } = save.staff, day = dayOf(now), week = weekOf(now), letters = [];
  if (stamina > 0 && day > sent.day) { sent.day = day; letters.push({ id: 'stamina', day, stamina }); }
  if (nest > 0 && week > sent.week) { sent.week = week; letters.push({ id: 'nest', day, stamina: 0, nest }); }
  return letters;
}

/** Counts what has been lost"""),
("  for (const letter of cardLetters(save, now)) post(mail, letter);","  for (const letter of [...cardLetters(save, now), ...legendLetters(save, now)]) post(mail, letter);"),
("coins = sum('coins');\n","coins = sum('coins'), nest = sum('nest');\n"),
("  save.coins += coins;\n  return { ok: true, stamina, gems, coins };","  save.coins += coins;\n  if (nest) addStock(save, 'nest', nest);\n  return { ok: true, stamina, gems, coins, nest };"),
])
ed('src/game/hero.js',[("import { staffPoints } from './staff.js';","import { staffPoints, legendPowers } from './staff.js';"),
("/** { level, into, need }: how far","/** The same as a player gets it: more with 鹤仙 in the house (staff.js LEGENDS). */\nexport const levelXp = (save, run) => Math.round(playXp(run) * (1 + legendPowers(save).xp));\n\n/** { level, into, need }: how far"),
("/** Attributes and talent together, as a level gets them:","/** Attributes, talent and 厨神 together, as a level gets them:"),
("const all = heroEffects(save, data), born = talentState(save);","const all = heroEffects(save, data), born = talentState(save), legend = legendPowers(save);"),
("  if (born?.key === 'heat') all.heat = born.by;\n","  if (born?.key === 'heat') all.heat = born.by;\n  all.twice += legend.twice;\n  all.wait = (1 + all.wait) * (1 + legend.wait) - 1;\n  all.tip = (1 + all.tip) * (1 + legend.tip) - 1;\n"),
("  const { twice, quick, price, wait, tip, heat } = allEffects(save, data);\n","  const { twice, quick, price, wait, tip, heat } = allEffects(save, data), { perfect, best, rescue } = legendPowers(save);\n"),
("  loadout.twice = twice;\n","  loadout.twice = twice;\n  loadout.perfectMul = 1 + perfect;\n  loadout.bestMul = 1 + best;\n  loadout.rescue = rescue;\n"),
])
ed('src/game/pass.js',[("import { playXp, addXp, incomeShare }","import { levelXp, addXp, incomeShare }"),("const xp = playXp({ stars: SWEEP.stars","const xp = levelXp(save, { stars: SWEEP.stars")])
ed('src/life.js',[("hero.addXp(save, hero.playXp({ stars","hero.addXp(save, hero.levelXp(save, { stars")])
ed('src/game/collection.js',[("import { addStock, dealOf } from './staff.js';","import { addStock, dealOf, legendPowers } from './staff.js';"),
("ENDLESS.coinShare * incomeShare(save))","ENDLESS.coinShare * (incomeShare(save) + legendPowers(save).endless))")])
ed('src/game/sim.js',[("    heat: 0,\n    fever: 0,","    heat: 0,\n    perfectMul: loadout.perfectMul ?? 1,      // how much longer 「刚刚好」 lasts (火神)\n    rescues: loadout.rescue ?? 0,             // burnt dishes that still come back by themselves (凤凰)\n    fever: 0,"),
("  function dishPrice(dish) {","  // 龙王: the dearest dish of the level sells for more\n  const costOf = (id) => data.RECIPES[id].price + (loadout.priceAdd[id] || 0);\n  const dearest = (loadout.bestMul ?? 1) > 1 ? level.recipes.reduce((top, id) => (costOf(id) > costOf(top) ? id : top)) : null;\n\n  function dishPrice(dish) {"),
("+ modsPrice) * (loadout.priceMul ?? 1));","+ modsPrice) * (loadout.priceMul ?? 1) * (dish.recipe === dearest ? loadout.bestMul : 1));"),
("<= station.perfectWindow;","<= station.perfectWindow * state.perfectMul;"),
("        if (slot.doneT < 1) break;\n        slot.state = 'burnt';","        if (slot.doneT < 1) break;\n        if (state.rescues > 0) {\n          state.rescues--;\n          Object.assign(slot, { doneT: 0, perfect: true });\n          emit('rescue', { slotId: slot.id });\n          continue;\n        }\n        slot.state = 'burnt';"),
])
ed('src/ui/hud.js',[("ring.sawPerfect) { ring.sawPerfect = false; ring.perfectShare","ring.sawPerfect && slot.doneT > 0) { ring.sawPerfect = false; ring.perfectShare") if False else ("      perfectShare: station.heat ? station.perfectWindow / station.doneWindow : 1,","      perfectShare: station.heat ? Math.min(0.9, (station.perfectWindow * (lastState?.perfectMul ?? 1)) / station.doneWindow) : 1,"),
("      case 'toHold':\n        float(","      case 'rescue':\n        float('slot:' + evt.slotId, anchor, 'tk-float--perfect', t('救回来了！'));\n        break;\n      case 'toHold':\n        float("),
])
ed('src/stage/stage.js',[("      case 'burn': { const s = slotById(evt.slotId); if (s) particles.emit('smoke', above(s), { count: 12 }); break; }","      case 'burn': { const s = slotById(evt.slotId); if (s) particles.emit('smoke', above(s), { count: 12 }); break; }\n      case 'rescue': { const s = slotById(evt.slotId); if (s) particles.emit('sparkle', above(s), { count: 16 }); break; }")])
ed('src/main.js',[("twice: 'perfect',\n","twice: 'perfect', rescue: 'perfect',\n")])
