p='src/game/delivery.js'; s=open(p,encoding='utf-8').read()
def sub(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
sub("""  fee: [2, 4, 7], tip: 0.2, fuel: 0.04, late: 0.5, grace: 22, refund: 3,     // RM; tips when it comes early; a metre; what is left of the price when late; so late it is not wanted any more
""","""  tip: 0.12, late: 0.5, grace: 22,                   // tips when it comes early; what is left of the price when late; so late (seconds) that it is not wanted any more
""")
sub("""/** What the grade of a member""","""/**
 * What an order costs, as on the delivery apps of Malaysia (no names; figures as published in 2026):
 *  the shop    sells 30 % above the price at its own counter; the platform keeps 30 % of that (25 % for its best shops) and
 *              8 % service tax on what it keeps. What is left is always less than the same dish brings at the counter.
 *  the guest   pays for the way (RM2.50 to RM7, by distance, more in rain), 6 % for the platform, and RM1 to RM3 when the order is small.
 *  the rider   gets what is paid for the way, and every tip.
 */
export const PAY = {
  markup: 1.3, commission: [0.3, 0.29, 0.28, 0.27, 0.26, 0.25], tax: 0.08,
  way: { from: 2.5, km: 0.9, most: 7, rain: 1.5 }, km: 0.1,                       // a metre of the picture stands for so many km
  platform: 0.06, small: { under: 15, fees: [[8, 3], [12, 2], [15, 1]] },
};
const cent = (rm) => Math.round(rm * 100 + 1e-7) / 100;
/**
 * @param {number} counter  what the dishes cost at the shop's own counter, RM
 * @returns {{ counter, food, kept, tax, net, way, platform, small, guest }}  net: for the shop; guest: what the guest pays in all
 */
export function billOf(counter, { metres: long = 0, rain = false, level = 0 } = {}) {
  const food = cent(counter * PAY.markup), kept = cent(food * PAY.commission[Math.min(level, PAY.commission.length - 1)]), tax = cent(kept * PAY.tax), { way: w } = PAY;
  const way = cent(Math.min(w.most, w.from + w.km * Math.max(0, long * PAY.km - 1)) + (rain ? w.rain : 0)), platform = cent(food * PAY.platform), small = PAY.small.fees.find(([under]) => food < under)?.[1] ?? 0;
  return { counter: cent(counter), food, kept, tax, net: cent(food - kept - tax), way, platform, small, guest: cent(food + way + platform + small) };
}

/** What the grade of a member""")
sub("{ from: 190, name: '风雨不改', gives: 'fee' }","{ from: 190, name: '风雨不改', gives: 'commission' }")
sub("{ from: 70, name: '准时达人', gives: 'tip' }","{ from: 70, name: '准时达人', gives: 'commission' }")
sub("{ from: 750, name: '外卖大王', gives: 'income' }","{ from: 750, name: '外卖大王', gives: 'commission' }")
sub("tip: () => t('小费 +30%'), fee: () => t('配送费 +25%'), income: () => t('收入 +10%'),","commission: () => t('平台少抽 1%'),")
sub("tip: 1 + 0.3 * has('tip'), fee: 1 + 0.25 * has('fee'), income: 1 + 0.1 * has('income'),","commission: has('commission'),")
sub("/** { level, name, done, next: { from, gives } | null, offers, cooks, riders, tip, fee, income } */","/** { level, name, done, next: { from, gives } | null, offers, cooks, riders, commission: how many steps the platform has come down } */")
sub("管账 brings in more","管账 gets the platform one step further down")
sub("keeper: 0.03","keeper: 1")
sub("  const share = (1 + PERK.keeper * keepers) * centre.income;\n","  const level = centre.commission + PERK.keeper * Math.min(2, keepers);\n")
sub("money: 0, tips: 0, fuel: 0, refund: 0,","counter: 0, food: 0, kept: 0, tax: 0, money: 0, way: 0, tips: 0, refund: 0,")
sub("times, fee = DELIVERY.fee[at.far] * centre.fee;","times, bill = billOf(food, { metres: way, rain: state.event?.id === 'rain', level });")
sub("pay: round(food + fee), limit","bill, pay: bill.net, limit")
sub("const paid = round(order.pay * share * (late ? DELIVERY.late : 1)), tip = late || early < 0.2 ? 0 : round(order.pay * DELIVERY.tip * centre.tip * ","const { bill } = order, paid = late ? cent(bill.net - bill.food * DELIVERY.late) : bill.net, tip = late || early < 0.2 ? 0 : round(bill.food * DELIVERY.tip * ")
sub("    state.money += paid; state.tips += tip; state.stars.push(stars);\n","    for (const key of ['counter', 'food', 'kept', 'tax', 'way']) state[key] = cent(state[key] + bill[key]);\n    if (late) state.refund = cent(state.refund + bill.food * DELIVERY.late);      // half of it goes back to the guest\n    state.money = cent(state.money + paid); state.tips += tip; state.stars.push(stars);\n")
sub("state.lost++; state.refund += DELIVERY.refund; state.stars.push(1);","state.lost++; state.stars.push(1);")
sub("    state.fuel += legs.reduce((sum, { length }) => sum + length, 0) * DELIVERY.fuel;\n","")
sub("  /** The bill: { orders, onTime, late, lost, money, tips, fuel, refund, net, rating (0 to 5) } */","  /** The bill: { orders, onTime, late, lost, counter: the same dishes at the counter, food, kept, tax, refund, net: for the shop; way, tips: for the riders; rating (0 to 5) } */")
sub("const { onTime, late, lost, money, tips, fuel, refund, stars } = state;","const { onTime, late, lost, counter, food, kept, tax, refund, money, way, tips, stars } = state;")
sub("money: round(money), tips: round(tips), fuel: round(fuel), refund, net: Math.max(0, round(money + tips - fuel - refund)),","counter, food, kept, tax, refund, net: Math.max(0, cent(money)), way, tips: cent(tips),")
open(p,'w',encoding='utf-8').write(s)
