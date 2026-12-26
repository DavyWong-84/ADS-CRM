import re
def edit(p,pairs):
    s=open(p,encoding='utf-8').read()
    for a,b,*n in pairs:
        n=n[0] if n else 1
        assert s.count(a)==n,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
edit('src/game/staff.js',[
("gives: [['coins', 80]]","gives: [['coins', 0.4]]"),("gives: [['coins', 220]]","gives: [['coins', 1.1]]"),
("export const ERRANDS_A_DAY = 3;\n","export const ERRANDS_A_DAY = 3;\n// The coins of an errand are counted in draws (`bag`: the price of one now, collection.js drawPrice), so that they keep their worth.\nconst priced = (errand, bag) => ({ ...errand, gives: errand.gives.map(([what, count]) => [what, what === 'coins' ? Math.round((count * bag) / 10) * 10 : count]) });\n"),
("(they change every day, and in eight days each comes up three times). */\nexport function errandsToday(save, now) {","(they change every day, and in eight days each comes up three times). */\nexport function errandsToday(save, now, bag = 0) {"),
(".map((errand) => ({ ...errand, sent: done.includes(errand.id) }));",".map((errand) => ({ ...priced(errand, bag), sent: done.includes(errand.id) }));"),
("export function jobsState(save, now) {","export function jobsState(save, now, bag = 0) {"),
("gifts: errandGifts(errand, one) } : null;","gifts: errandGifts(priced(errand, bag), one) } : null;"),
("export function collectJob(save, now, index) {\n  const job = jobsState(save, now)","export function collectJob(save, now, index, bag) {\n  const job = jobsState(save, now, bag)"),
])
edit('src/life.js',[("staff.collectJob(save, now(), index)","staff.collectJob(save, now(), index, drawPrice(save, data))")])
edit('src/ui/staffsheet.js',[
("rules.errandsToday(save, on.now()).find(","rules.errandsToday(save, on.now(), bag()).find("),
("rules.jobsState(save, now);","rules.jobsState(save, now, bag());"),
("rules.errandsToday(save, now).map(","rules.errandsToday(save, now, bag()).map("),
("  const nameOf = (one) =>","  const bag = () => plus.collection.drawPrice(getSave(), data);\n  const nameOf = (one) =>"),
])
edit('tools/simtest.cjs',[
("staffOf.errandsToday(save, NOON), runner","staffOf.errandsToday(save, NOON, 1000), runner"),
("NOON + today[0].hours * HOUR, 0);","NOON + today[0].hours * HOUR, 0, 1000);"),
("staffOf.collectJob(save, now, job.index);","staffOf.collectJob(save, now, job.index, collection.drawPrice(save, data));"),
("    // seven days: every errand comes up three times\n    const week = Array.from({ length: 7 }","    // eight days: every errand comes up three times\n    const week = Array.from({ length: 8 }"),
])
