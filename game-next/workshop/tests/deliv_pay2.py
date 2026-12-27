import re
p='src/game/delivery.js'; s=open(p,encoding='utf-8').read()
def sub(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
i=s.index("/**\n * What an order costs, as on the delivery apps of Malaysia"); j=s.index("/** What the grade of a member")
s=s[:i]+"""/**
 * What an order costs, as on the delivery apps of Malaysia (no names; figures as published in 2026):
 *  the shop    sells 30 % above the price at its own counter. Off that go: what it gives away in offers, the platform's
 *              30 % (25 % for its best shops) of what is left, 8 % service tax on that, advertising, a better place in the
 *              list, its part of the ride, and the boxes. With everything on, 50 to 60 % is gone, as in real life.
 *  the guest   pays for the way (RM2.50 to RM7, by distance, more in rain, less with the shop's part), 6 % for the platform, and RM1 to RM3 when the order is small.
 *  the rider   gets what the way costs, whoever pays it, and every tip.
 */
export const PAY = {
  markup: 1.3, commission: [0.3, 0.29, 0.28, 0.27, 0.26, 0.25], tax: 0.08, box: 0.5,
  way: { from: 2.5, km: 0.9, most: 7, rain: 1.5 }, km: 0.1,                       // a metre of the picture stands for so many km
  platform: 0.06, small: { under: 15, fees: [[8, 3], [12, 2], [15, 1]] },
};
/**
 * What the owner decides before a run: how much to spend on being found, step 0 (nothing) to 3.
 *  cost  a share of the app price (`ride`: RM an order)      more  how many more people order for it
 */
export const PROMOS = {
  ads: { name: '广告', cost: [0, 0.03, 0.05, 0.08], more: [0, 0.13, 0.2, 0.27] },
  rank: { name: '排名', cost: [0, 0.02, 0.03, 0.05], more: [0, 0.1, 0.15, 0.21] },
  ride: { name: '骑手补贴', cost: [0, 1, 1.5, 2.5], more: [0, 0.1, 0.15, 0.22] },
  deal: { name: '优惠', cost: [0, 0.1, 0.15, 0.25], more: [0, 0.2, 0.3, 0.46] },
};
export const PROMO_ORDER = ['ads', 'rank', 'ride', 'deal'], PROMO_USUAL = 2;
const FOUND = 0.55;        // of the usual guests find the shop without any of it
const stepOf = (promo, id) => Math.min(3, Math.max(0, promo?.[id] ?? PROMO_USUAL));
/** How often people order, 1 = as usual. `rating`: 0 to 5, what the guests gave so far (a good shop stands higher in the list by itself). */
export const pullOf = (promo, rating = 4.5) => FOUND * (1 + PROMO_ORDER.reduce((sum, id) => sum + PROMOS[id].more[stepOf(promo, id)], 0)) * (1 + (rating - 4.5) * 0.2);
const cent = (rm) => Math.round(rm * 100 + 1e-7) / 100;
export const COSTS = ['deal', 'kept', 'tax', 'ads', 'rank', 'ride', 'boxes'];
/**
 * @param {number} counter  what the dishes cost at the shop's own counter, RM
 * @returns {{ counter, food, deal, kept, tax, ads, rank, ride, boxes, net, way, platform, small, guest }}  net: for the shop; guest: what the guest pays in all
 */
export function billOf(counter, { metres: long = 0, rain = false, level = 0, promo = null, count = 1 } = {}) {
  const of = (id) => PROMOS[id].cost[stepOf(promo, id)], food = cent(counter * PAY.markup), deal = cent(food * of('deal')), sold = food - deal;
  const kept = cent(sold * PAY.commission[Math.min(level, PAY.commission.length - 1)]), tax = cent(kept * PAY.tax), ads = cent(food * of('ads')), rank = cent(food * of('rank')), boxes = cent(PAY.box * count), { way: w } = PAY;
  const way = cent(Math.min(w.most, w.from + w.km * Math.max(0, long * PAY.km - 1)) + (rain ? w.rain : 0)), ride = Math.min(way, of('ride')), platform = cent(sold * PAY.platform), small = PAY.small.fees.find(([under]) => sold < under)?.[1] ?? 0;
  return { counter: cent(counter), food, deal, kept, tax, ads, rank, ride, boxes, net: cent(sold - kept - tax - ads - rank - ride - boxes), way, platform, small, guest: cent(sold + way - ride + platform + small) };
}

"""+s[j:]
sub("export function createShift({ dishes, team, centre, seed = 1, lesson = false }) {","export function createShift({ dishes, team, centre, promo = null, rating = 4.5, seed = 1, lesson = false }) {")
sub("@param {{ dishes: {id, price, time}[], team, centre, seed, lesson?: boolean }} options  lesson:","@param {{ dishes: {id, price, time}[], team, centre, promo, rating, seed, lesson?: boolean }} options  promo: { ads, rank, ride, deal } steps; lesson:")
sub("counter: 0, food: 0, kept: 0, tax: 0, money: 0, way: 0, tips: 0, refund: 0,","counter: 0, food: 0, ...Object.fromEntries(COSTS.map((key) => [key, 0])), money: 0, way: 0, tips: 0, refund: 0,")
sub("rain: state.event?.id === 'rain', level });","rain: state.event?.id === 'rain', level, promo, count: n });")
sub("paid = late ? cent(bill.net - bill.food * DELIVERY.late) : bill.net","back = late ? cent((bill.food - bill.deal) * DELIVERY.late) : 0, paid = cent(bill.net - back)")
sub("for (const key of ['counter', 'food', 'kept', 'tax', 'way']) state[key]","for (const key of ['counter', 'food', 'way', ...COSTS]) state[key]")
sub("    if (late) state.refund = cent(state.refund + bill.food * DELIVERY.late);      // half of it goes back to the guest\n","    state.refund = cent(state.refund + back);      // half of it goes back to the guest\n")
sub("next = between(DELIVERY.every) / quick ** 0.7; }","next = between(DELIVERY.every) / quick ** 0.7 / pull; }")
sub("  const quick = Math.max(","  const pull = pullOf(promo, rating);\n  const quick = Math.max(")
sub("counter: the same dishes at the counter, food, kept, tax, refund, net: for the shop;","counter: the same dishes at the counter, food, all of COSTS, refund, net: for the shop;")
sub("lost, counter, food, kept, tax, refund, money, way, tips, stars } = state;","lost, counter, food, refund, money, way, tips, stars } = state;")
sub("counter, food, kept, tax, refund, net:","counter, food, ...Object.fromEntries(COSTS.map((key) => [key, state[key]])), refund, net:")
open(p,'w',encoding='utf-8').write(s)
