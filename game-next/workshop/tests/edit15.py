def edit(p,pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
edit('src/game/data.js',[("""// patience / tip are multipliers on the level's base values.
export const CUSTOMER_TYPES = {
  uncle: { name: '安哥', patience: 1.0, tip: 1.0 },
  auntie: { name: '安娣', patience: 1.05, tip: 0.8 },
  office: { name: '上班族', patience: 0.8, tip: 1.4 },
  student: { name: '学生', patience: 1.1, tip: 0.6 },
  grandma: { name: '阿嫲', patience: 1.35, tip: 0.9 },
  rider: { name: '外卖骑手', patience: 0.65, tip: 1.1 },
  tourist: { name: '游客', patience: 1.2, tip: 1.8 },
  kid: { name: '小朋友', patience: 0.9, tip: 0.5 },
};""","""// patience / tip are multipliers on the level's base values. tempers: how likely one of them is in that
// temper (powers.js TEMPERS); what is left over is an ordinary customer.
export const CUSTOMER_TYPES = {
  uncle: { name: '安哥', patience: 1.0, tip: 1.0, tempers: { rush: 0.1, easy: 0.3 } },
  auntie: { name: '安娣', patience: 1.0, tip: 0.8, tempers: { rush: 0.25, easy: 0.15 } },
  office: { name: '上班族', patience: 0.95, tip: 1.4, tempers: { rush: 0.7 } },
  student: { name: '学生', patience: 1.05, tip: 0.6, tempers: { rush: 0.15, easy: 0.3 } },
  grandma: { name: '阿嫲', patience: 1.15, tip: 0.9, tempers: { picky: 0.4, easy: 0.5 } },
  rider: { name: '外卖骑手', patience: 0.95, tip: 1.1, tempers: { rush: 1 } },
  tourist: { name: '游客', patience: 1.1, tip: 1.8, tempers: { picky: 0.5, easy: 0.35 } },
  kid: { name: '小朋友', patience: 0.95, tip: 0.5, tempers: { rush: 0.5 } },
};""")])
edit('src/game/powers.js',[("""// Difficulty by the kind of customer. Which customers have a temper follows from their type.
export const TEMPERS = {
  rush: {
    name: '赶时间', from: 'hawker-19', types: ['office', 'rider'], patienceMul: 0.85, quickTipMul: 3, quickPatience: 0.4,""","""// Every customer has a temper of their own: how likely which one is follows from the type (data.js
// CUSTOMER_TYPES), and nobody waits exactly as long as the next one (NERVE). `from`: the level they begin
// in; `news`: the level whose card says what the temper pays, and from which it does.
export const NERVE = 0.1;
export const TEMPERS = {
  rush: {
    name: '赶时间', from: 'hawker-5', news: 'hawker-19', patienceMul: 0.65, quickTipMul: 3, quickPatience: 0.4,"""),
("""  picky: {
    name: '嘴刁', from: 'hawker-29', types: ['tourist', 'grandma'], perfectTipMul: 2,""","""  easy: { name: '慢慢来', from: 'hawker-5', patienceMul: 1.4 },
  picky: {
    name: '嘴刁', from: 'hawker-29', news: 'hawker-29', perfectTipMul: 2,""")])
edit('src/game/collection.js',[
("if (temper.from === levelId) out.temper = id;","if (temper.news === levelId) out.temper = id;"),
("    tempers: Object.fromEntries(tempers.map((id) => [id, TEMPERS[id]])),","    tempers: Object.fromEntries(tempers.map((id) => { const { news, quickTipMul, ...rule } = TEMPERS[id]; return [id, news && reached(rulesId(level), news, data) ? { ...rule, quickTipMul } : rule]; })),"),
])
edit('src/game/sim.js',[
("    dishes,\n    seatRoll: random(),\n","    dishes,\n    seatRoll: random(),\n    temperRoll: random(),\n    nerve: random() * 2 - 1,\n"),
("temper: plan.regular ? null : temperOf(plan.type),","temper: plan.regular ? null : temperOf(plan.type, plan.temperRoll),"),
("        * (powers?.tempers[customer.temper]?.patienceMul ?? 1),","        * (powers?.tempers[customer.temper]?.patienceMul ?? 1) * (tempered ? 1 + NERVE * plan.nerve : 1),"),
("""  // A type can have a temper once the level is far enough (powers.js TEMPERS); null = none.
  function temperOf(type) {
    return Object.keys(powers?.tempers ?? {}).find((id) => powers.tempers[id].types.includes(type)) ?? null;
""","""  // The tempers begin once the level is far enough (powers.js TEMPERS); null = an ordinary customer.
  function temperOf(type, roll) {
    let from = 0;
    for (const [id, share] of Object.entries(data.CUSTOMER_TYPES[type].tempers ?? {})) {
      if (powers?.tempers[id] && roll >= from && roll < from + share) return id;
      from += share;
    }
    return null;
"""),
])
edit('src/stage/stage.js',[("setMood(a, a.greet > 0 ? 'happy' : c.patience > 0.5 ? 'neutral' : c.patience > 0.22 ? 'impatient' : 'angry');","const calm = c.temper === 'rush' ? 0.78 : c.temper === 'easy' ? 0.36 : 0.5;      // whoever is in a hurry shows it at once\n          setMood(a, a.greet > 0 ? 'happy' : c.patience > calm ? 'neutral' : c.patience > 0.22 ? 'impatient' : 'angry');")])
edit('src/ui/skillicons.js',[("  // a hard-to-please face:","""  // a cup of tea with all the time in the world
  easy: () =>
    line('M17 13C14 10 20 8 17 4M26 13C23 10 29 8 26 4', '#FFFFFF', 2.8)
    + `<path d="M33 21H38A5.5 5.5 0 0 1 38 32H32" fill="none" stroke="${INK}" stroke-width="6"/><path d="M33 21H38A5.5 5.5 0 0 1 38 32H32" fill="none" stroke="#FFF4DC" stroke-width="2.4"/>`
    + shape('M8 17H35V27A11 11 0 0 1 24 38H19A11 11 0 0 1 8 27Z', '#FFF4DC') + shape('M11 20H32V23.5H11Z', '#C98A4B', 1.8) + line('M6 42.5H37', INK, 4),
  // a hard-to-please face:"""),
("/** The mark of a customer with a temper: rush | picky. */","/** The mark of a customer with a temper: rush | easy | picky. */")])
edit('src/ui/skillbar.css',[(".tks-temper--picky { background: #6A3FB5; }",""".tks-temper--picky { background: #6A3FB5; }
.tks-temper--easy { background: #17835F; }
.tks-temper--rush svg { animation: tks-tick 1.1s ease-in-out infinite; }
@keyframes tks-tick { 0%, 60%, 100% { rotate: 0deg; } 68%, 84% { rotate: 14deg; } 76%, 92% { rotate: -14deg; } }""")])
p='src/game/sim.js'; s=open(p,encoding='utf-8').read()
import re
print(re.findall(r"^import .*$",s,re.M)); 
