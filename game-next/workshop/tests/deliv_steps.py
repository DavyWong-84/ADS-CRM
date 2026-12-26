p='src/game/delivery.js'; s=open(p,encoding='utf-8').read()
def sub(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
import re
i=s.index("export const RANKS = ["); j=s.index("];",i)
s=s[:i]+"""export const RANKS = [
  { from: 0, name: '外卖新手' }, { from: 15, name: '街坊帮手', gives: 'offers' }, { from: 60, name: '小区熟面孔', gives: 'cooks' }, { from: 130, name: '准时达人', gives: 'commission' },
  { from: 220, name: '车队队长', gives: 'riders' }, { from: 340, name: '风雨不改', gives: 'commission' }, { from: 500, name: '大单高手', gives: 'cooks' }, { from: 720, name: '全城跑透', gives: 'offers' },
  { from: 1000, name: '金牌车队', gives: 'riders' }, { from: 1400, name: '外卖大王', gives: 'commission' },
"""+s[j:]
sub("export const GIVES = {","""/** One new thing a level, never all at once: the level of the centre from which each is there. What is not open yet costs nothing, and the platform sends a new shop its guests for free. */
export const OPENS = { deal: 2, drizzle: 3, ads: 4, jam: 4, storm: 5, ride: 5, rank: 6, big: 7, match: 8 };
const FAR = [0, 1, 1, 2], EASY = [1.3, 1.2, 1.12, 1.06];                    // how far away people order, and how much longer they wait, on the first levels
export const opensAt = (level) => Object.keys(OPENS).filter((id) => OPENS[id] === level);
export const GIVES = {""")
sub("const stepOf = (promo, id) => Math.min(3, Math.max(0, promo?.[id] ?? PROMO_USUAL));","""const stepOf = (promo, id) => Math.min(3, Math.max(0, promo?.[id] ?? PROMO_USUAL));      // null: not open yet
const costOf = (promo, id) => (promo?.[id] === null ? 0 : PROMOS[id].cost[stepOf(promo, id)]);
/** What was chosen, with null for whatever the centre is too young for. */
export const promoFor = (level, chosen) => Object.fromEntries(['ads', 'rank', 'ride', 'deal'].map((id) => [id, level < OPENS[id] ? null : stepOf(chosen, id)]));""")
sub("PROMOS[id].more[stepOf(promo, id)], 0)","PROMOS[id].more[promo?.[id] === null ? PROMO_USUAL : stepOf(promo, id)], 0)")
sub("const of = (id) => PROMOS[id].cost[stepOf(promo, id)], food","const of = (id) => costOf(promo, id), food")
sub("export function forecastOf(seed, lesson = false) {","export function forecastOf(seed, lesson = false, level = 10) {")
sub("return lesson ? [{ id: 'sun', seconds: 1e9 }] : [first, ...kinds].map((id, i) => ({ id, seconds","const open = (id) => (level < OPENS.drizzle ? 'sun' : id === 'storm' && level < OPENS.storm ? 'drizzle' : id);\n  return lesson ? [{ id: 'sun', seconds: 1e9 }] : [first, ...kinds].map((id, i) => ({ id: open(id), seconds")
sub("const skies = forecastOf(seed, lesson);","const skies = forecastOf(seed, lesson, rank);")
sub("  const level = centre.commission +","  const rank = centre.level ?? 10, easy = EASY[rank - 1] ?? 1, far = FAR[rank - 1] ?? 2;\n  const level = centre.commission +")
sub("const plan = lesson ? [] : shuffled(Object.keys(EVENTS)).slice(0, 1)","const plan = lesson ? [] : shuffled(Object.keys(EVENTS).filter((id) => rank >= OPENS[id])).slice(0, 1)")
sub("&& (!near || far === 0));","&& places(near ? 0 : reach, far));")
sub("({ id, far }) => !busy.has(id)","({ id, far }) => !busy.has(id)")
sub("  function offer({","  const reach = far, places = (most, one) => one <= most;\n  function offer({")
sub("n = count ?? (x < one ? 1 : x < one + two ? 2 : 3)","n = count ?? (x < one || rank < 2 ? 1 : x < one + two || rank < 4 ? 2 : 3)")
sub("DELIVERY.limit.way * way / DELIVERY.speed;","DELIVERY.limit.way * way / DELIVERY.speed, limit = seconds * easy;")
sub("limit: seconds, left: seconds,","limit, left: limit,")
open(p,'w',encoding='utf-8').write(s)
