def sub(path, pairs):
    s=open(path,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1, (path, s.count(a), a[:90])
        s=s.replace(a,b)
    open(path,'w',encoding='utf-8').write(s)
sub('src/game/powers.js',[("prices: [100, 200, 400, 500, 600, 800, 1000, 1500, 2000, 2500, 3000, 4000],","prices: [200, 400, 800, 1000, 1500, 2000, 3000, 5000, 7000, 9000, 12000, 15000],"),
("so a bag costs about what one good level of that round pays (tools/simtest.cjs --life).","so the prices are set by a player who puts all he has into them (tools/simtest.cjs --life).")])
sub('src/game/balance.js',[("export const DAILY_XP = 540;                                     // of an ordinary player: about 25 levels and all daily tasks, three quarters of an hour","export const DAILY_XP = 660;                                     // of an ordinary player: about 32 levels and all daily tasks, an hour")])
sub('tools/simtest.cjs',[("const LIFE = { plays: 25,","const LIFE = { plays: 32,")])
sub('src/game/daily.js',[
("  max: 55, level: 5, seconds: 60,      // with the ten 精力 everybody begins with: 60","  max: 115, level: 5, seconds: 60,     // with the ten 精力 everybody begins with: 120, enough for 24 levels"),
])
sub('src/game/save.js',[("    gifts: 0,\n","    gifts: 0,\n    mail: { day: '', at: 0, over: 0, box: [] },                        // mail.js: stamina that ran over, posted the next day\n"),
("  save.gifts = count(raw.gifts) ?? 0;\n","  save.gifts = count(raw.gifts) ?? 0;\n  if (isRecord(raw.mail)) {\n    const { day, at, over, box } = raw.mail;\n    save.mail = { day: word(day) ?? '', at: amount(at) ?? 0, over: count(over) ?? 0, box: (Array.isArray(box) ? box : []).filter((letter) => isRecord(letter) && word(letter.id) !== undefined && count(letter.stamina) >= 1).map(({ id, day: sent, stamina }) => ({ id, day: word(sent) ?? '', stamina: count(stamina) })) };\n  }\n"),
])
sub('src/life.js',[
("import * as staff from './game/staff.js';","import * as staff from './game/staff.js';\nimport { countOver, takeMail } from './game/mail.js';"),
("    buySnack: () => run((save) => daily.buySnack(save, data, now())),","    buySnack: () => run((save) => daily.buySnack(save, data, now())),\n    swapCoins: () => run((save) => swapCoins(save, now())),\n    takeMail: () => run((save) => takeMail(save, data, now())),"),
("import { buyGood } from './game/gems.js';","import { buyGood, swapCoins } from './game/gems.js';"),
("  const run = (rule, counts) => {\n","  const run = (rule, counts) => {\n    countOver(getSave(), data, now());         // before anything touches the stamina\n"),
("  const payForLevel = () => daily.spendStamina(getSave(), data, now()).ok;","  const payForLevel = () => { countOver(getSave(), data, now()); return daily.spendStamina(getSave(), data, now()).ok; };"),
])
sub('src/plus.js',[("export * as gems from './game/gems.js';","export * as gems from './game/gems.js';\nexport * as mail from './game/mail.js';"),
("export { createPackSheet } from './ui/packsheet.js';","export { createPackSheet } from './ui/packsheet.js';\nexport { createMail } from './ui/mailsheet.js';")])
sub('src/ui/ui.js',[("'staff', 'pack', 'tryout']","'staff', 'pack', 'mail', 'tryout']")])
# draw page without limits
s=open('src/ui/drawsheet.js',encoding='utf-8').read()
import re
for a,b in [
("  // left: how many today; act(count): { ok, reason?, missing?, gifts }; tile(gift)","  // cost and act(count): { ok, reason?, missing?, gifts }; tile(gift)"),
("      left: () => daily.bagsLeft(getSave(), on.now()), cost: (count) => collection.bagCost(getSave(), count, data),","      cost: (count) => collection.bagCost(getSave(), count, data),"),
("      left: () => staff.hiresLeft(getSave(), on.now()), cost: (count) => staff.dealOf(HIRE.price, count),","      cost: (count) => staff.dealOf(HIRE.price * collection.drawPrice(getSave(), data), count),"),
("      left: () => staff.cratesLeft(getSave(), on.now()), cost: (count) => staff.dealOf(CRATE.price, count),","      cost: (count) => staff.dealOf(CRATE.price * collection.drawPrice(getSave(), data), count),"),
("words(t('只用游戏里的金币，不用真钱。每样一天 10 次，一次抽 10 个打九折。'))","words(t('只用游戏里的金币，不用真钱。一次抽 10 个打九折，关卡越后面价钱越高。'))"),
("    else toast(t('今天抽完了，明天再来'));\n",""),
("left = closed ? 0 : rule.left(), free = !closed && rule.free?.(), many = Math.min(MANY, left);","free = !closed && rule.free?.();"),
("""        : [h('p', { class: 'tkd3-kind__left' }, left > 0 || free ? t`今天 ${left}/${BAG.perDay}` : t`${longTime(daily.secondsToMidnight(on.now()))}后`),
          free ? drawButton(kind, free, 'red', true) : many > 1 ? drawButton(kind, many, 'yellow') : null,
          left > 0 ? drawButton(kind, 1, 'paper') : !free && h('span', { class: 'tk-stamp tkd3-kind__gone' }, t('今天抽完了'))]);""",
"""        : [drawButton(kind, 1, 'paper'), free ? drawButton(kind, free, 'red', true) : drawButton(kind, MANY, 'yellow')]);"""),
("DRAWS.find((id) => !KINDS[id].closed() && (KINDS[id].left() || KINDS[id].free?.())) ?? 'bag'","'bag'"),
("import { big, longTime } from './lifeparts.js';","import { big } from './lifeparts.js';"),
("inside.coins ? range(inside.coins)","inside.coins ? range(inside.coins.map((share) => share * collection.drawPrice(getSave(), data)))"),
]:
    assert s.count(a)==1,a[:80]; s=s.replace(a,b)
open('src/ui/drawsheet.js','w',encoding='utf-8').write(s)
s=open('src/ui/draw.css',encoding='utf-8').read(); s=s.replace(".tkd3-kind__gone { margin: auto 0; }\n",""); open('src/ui/draw.css','w',encoding='utf-8').write(s)
