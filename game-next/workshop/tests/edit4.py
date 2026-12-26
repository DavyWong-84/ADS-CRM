import re
def sub(path, pairs):
    s=open(path,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1, (path, s.count(a), a[:90])
        s=s.replace(a,b)
    open(path,'w',encoding='utf-8').write(s)
s=open('src/game/powers.js',encoding='utf-8').read()
i=s.index("export const BAG = {"); j=s.index("\n};",i)+3
s=s[:i]+"""export const BAG = {
  from: 'hawker-7',
  // What one bag costs, by the round of ten levels the player has come to. Nothing limits how many are
  // drawn but the coins, so a bag costs about what one good level of that round pays (tools/simtest.cjs --life).
  prices: [100, 200, 400, 500, 600, 800, 1000, 1500, 2000, 2500, 3000, 4000],
  odds: { coins: 50, shards: 14, card: 20, pieces: 14, look: 2 },   // percent; look: a whole one, always 普通
  // the coins inside, as shares of the price: a little back most of the time, now and then the big one.
  // On average about two fifths of the price comes back, so bags never pay for themselves
  coinSizes: [{ name: '小包', weight: 70, share: [0.2, 0.6] }, { name: '中包', weight: 25, share: [0.88, 1.28] }, { name: '大奖', weight: 5, share: [3.88, 3.88] }],
  sizes: {
    hawker: { shards: [2, 4], cards: [1, 2] },
    kopitiam: { shards: [2, 4], cards: [1, 2] },
    daichow: { shards: [3, 5], cards: [1, 3] },
    restaurant: { shards: [4, 7], cards: [2, 3] },
  },
  pieces: [2, 5],                              // of a wok or of clothes, whatever the size of the shop
  sameCard: 0.7,
};"""+s[j:]
open('src/game/powers.js','w',encoding='utf-8').write(s)
sub('src/game/collection.js',[
("import { addStock } from './staff.js';","import { addStock, dealOf } from './staff.js';"),
("""/** The bags sold now, by the size of the shop: { price, five, coins, shards, cards }. */
export const bagSize = (save, data) => BAG.sizes[data.STAGE_ORDER.filter((id) => stageOpen(save, id, data)).at(-1)];
""","""const roundOpen = (save, data) => {
  const venues = data.STAGE_ORDER.filter((id) => stageOpen(save, id, data)), { levels } = data.STAGES[venues.at(-1)];
  const rounds = Math.ceil(levels.length / LEVELS_IN_ROUND), open = Array.from({ length: rounds }, (_, i) => i).filter((i) => isUnlocked(save, levels[i * LEVELS_IN_ROUND].id, data)).length;
  return (venues.length - 1) * rounds + Math.max(1, open) - 1;
};
/** What everything that is drawn for coins goes by (bags; staff and materials: staff.js): the price of one bag now. */
export const drawPrice = (save, data) => BAG.prices[Math.min(BAG.prices.length - 1, roundOpen(save, data))];
/** The bags sold now: { price, coins, shards, cards }: the coins inside go with the price, the rest with the venue. */
export function bagSize(save, data) {
  const price = drawPrice(save, data), tens = (share) => Math.max(10, Math.round((price * share) / 10) * 10);
  const coins = BAG.coinSizes.map(({ share: [lo, hi] }) => (lo === hi ? [tens(lo) - 2, tens(lo) - 2] : [tens(lo), tens(hi)]));     // 388, 778: a lucky number
  return { price, coins, ...BAG.sizes[data.STAGE_ORDER.filter((id) => stageOpen(save, id, data)).at(-1)] };
}
"""),
])
sub('src/game/staff.js',[
("day: '', done: [taskId], crates: 0, hires: 0 }      (day, done, crates, hires: of today)","day: '', done: [taskId] }      (done: of that day)"),
("/** 建材包: one thing in each. A few coins come back now and then; it never pays for itself. */\nexport const CRATE = {\n  price: 150,\n  perDay: 10,\n  odds: [[{ id: 'brick', count: 3 }, 38], [{ id: 'wood', count: 2 }, 28], [{ id: 'tile', count: 2 }, 16], [{ id: 'neon', count: 1 }, 8], [{ coins: [60, 120] }, 10]],",
"/**\n * 建材包: one thing in each. `price`: in lucky bags (collection.js drawPrice), as many as he has coins for; so are\n * the few `coins` that come back now and then: it never pays for itself.\n */\nexport const CRATE = {\n  price: 1,\n  odds: [[{ id: 'brick', count: 3 }, 38], [{ id: 'wood', count: 2 }, 28], [{ id: 'tile', count: 2 }, 16], [{ id: 'neon', count: 1 }, 8], [{ coins: [0.4, 0.8] }, 10]],"),
("export const HIRE = { price: 300, perDay: 10, most: 99 };","/** `price`: in lucky bags, like that of a 建材包; `most`: room in the house. */\nexport const HIRE = { price: 2, most: 99 };"),
("{ day, done: [], crates: 0, hires: 0 }","{ day, done: [] }"),
("export const hiresLeft = (save, now) => Math.max(0, HIRE.perDay - staffToday(save, now).hires);\n",""),
("/** Draws `count` of them for coins: mostly 学徒, a 厨神 once in two hundred. @returns {{ ok, price?, list? }} */\nexport function hire(save, now, random, count = 1) {\n  const price = dealOf(HIRE.price, count);\n  if (hiresLeft(save, now) < count) return { ok: false, reason: 'limit' };\n",
 "/** Draws `count` of them for coins (`bag`: the price of a lucky bag now): mostly 学徒, a 厨神 once in two hundred. @returns {{ ok, price?, list? }} */\nexport function hire(save, bag, random, count = 1) {\n  const price = dealOf(HIRE.price * bag, count);\n"),
("  save.staff.hires += count;\n",""),
("export const cratesLeft = (save, now) => Math.max(0, CRATE.perDay - staffToday(save, now).crates);\n/** Draws `count` 建材包. @returns","/** Draws `count` 建材包 for coins (`bag`: as for hire). @returns"),
("export function buyCrates(save, now, random, count = 1) {\n  const price = dealOf(CRATE.price, count);\n  if (cratesLeft(save, now) < count) return { ok: false, reason: 'limit' };\n","export function buyCrates(save, bag, random, count = 1) {\n  const price = dealOf(CRATE.price * bag, count);\n"),
("  save.staff.crates += count;\n",""),
("() => openCrate(save, random)) };","() => openCrate(save, bag, random)) };"),
("function openCrate(save, random) {","function openCrate(save, bag, random) {"),
("coins = Math.round((least + random() * (most - least)) / 10) * 10;","coins = Math.round((bag * (least + random() * (most - least))) / 10) * 10;"),
])
sub('src/life.js',[
("staff.buyCrates(save, now(), random, count)","staff.buyCrates(save, drawPrice(save, data), random, count)"),
("staff.hire(save, now(), random, count)","staff.hire(save, drawPrice(save, data), random, count)"),
("import { roundChest, shardGift, keepGift } from './game/collection.js';","import { roundChest, shardGift, keepGift, drawPrice } from './game/collection.js';"),
])
sub('src/game/daily.js',[
("/** Only so many are sold in a day, so that they stay something to look forward to when coins no longer matter. */\nexport const bagsLeft = (save, now) => Math.max(0, BAG.perDay - today(save, now).bags);\n",""),
("  if (bagsLeft(save, now) < count) return { ok: false, reason: 'limit', left: bagsLeft(save, now) };\n",""),
("  save.daily.bags += count;\n",""),
("gift: true, snacks: 1, bags: 3 }","gift: true, snacks: 1, swaps: 3 }"),
("gift: false, snacks: 0, bags: 0 }","gift: false, snacks: 0, swaps: 0 }"),
("{ at: 600, bag: 5, gems: 20 },","{ at: 600, bag: 5, gems: 20, nest: 3 },"),
("export const rewardOf = (save, data, { stamina = 0, coins = 0, shards = 0, bag = 0, gems = 0 }) => ({ stamina, coins: coins * bagCost(save, 1, data), shards, bag, gems });",
 "// 燕窝 is for the staff: there is none before a venue trades\nexport const rewardOf = (save, data, { stamina = 0, coins = 0, shards = 0, bag = 0, gems = 0, nest = 0 }) => ({ stamina, coins: coins * bagCost(save, 1, data), shards, bag, gems, nest: shopsOpen(save, data).length ? nest : 0 });"),
("  const { stamina, coins, shards, bag, gems } = rewardOf(save, data, reward), got = [];","  const { stamina, coins, shards, bag, gems, nest } = rewardOf(save, data, reward), got = [];"),
("  if (reward.skill) keep({","  if (nest) keep({ kind: 'stock', id: 'nest', count: nest });\n  if (reward.skill) keep({"),
])
sub('src/game/save.js',[
("snacks: 0, bags: 0 },","snacks: 0, swaps: 0 },"),
("day: '', done: [], crates: 0, hires: 0 },      // staff.js","day: '', done: [] },      // staff.js"),
("gift, snacks, bags } = raw.daily;","gift, snacks, swaps } = raw.daily;"),
("snacks: count(snacks) ?? 0, bags: count(bags) ?? 0 };","snacks: count(snacks) ?? 0, swaps: count(swaps) ?? 0 };"),
("jobs, day, done, crates, hires } = raw.staff","jobs, day, done } = raw.staff"),
(", crates: count(crates) ?? 0, hires: count(hires) ?? 0,\n",",\n"),
])
sub('src/game/gems.js',[
("  { id: 'coins', name: '一袋金币', gems: 10, reward: { coins: 6 } },\n",""),
("export const GEM_PACKS","""/**
 * 换金币: `free` times a day for nothing, then `more` times for 钻石. What it gives goes by the level of the
 * 头家: about what three levels pay a player who has come that far.
 */
export const SWAP = { free: 3, more: 10, gems: 5, coins: (level) => Math.round((level * level * 1.2 + level * 20 + 100) / 10) * 10 };
/** { coins, free: how many are left for nothing today, more: how many for 钻石, gems: the price of the next (0: free), short } */
export function swapState(save, now) {
  const used = today(save, now).swaps, free = Math.max(0, SWAP.free - used), more = Math.min(SWAP.more, SWAP.free + SWAP.more - used), gems = free ? 0 : SWAP.gems;
  return { coins: SWAP.coins(heroLevel(save).level), free, more: Math.max(0, more), gems, short: Math.max(0, gems - save.gems) };
}
export function swapCoins(save, now) {
  const { coins, free, more, gems, short } = swapState(save, now);
  if (!free && !more) return { ok: false, reason: 'limit' };
  if (short) return { ok: false, reason: 'gems', missing: short };
  save.gems -= gems;
  save.coins += coins;
  save.daily.swaps++;
  return { ok: true, gems, coins };
}
export const GEM_PACKS"""),
("import { giveReward, rewardOf, buySnack, snacksLeft, STAMINA } from './daily.js';","import { giveReward, rewardOf, buySnack, snacksLeft, today, STAMINA } from './daily.js';"),
("import { gearState } from './hero.js';","import { gearState, heroLevel } from './hero.js';"),
])
# simulated player: greedy
p='tools/simtest.cjs'; s=open(p,encoding='utf-8').read()
a="    if (collection.bagOpen(save, data)) while (dailyOf.buyBags(save, 1, data, evening, random).ok);\n"; assert s.count(a)==1
s=s.replace(a,"    for (let i = 0; i < gemsOf.SWAP.free; i++) gemsOf.swapCoins(save, evening);\n    if (dailyOf.openingState(save, data, evening).ready) dailyOf.takeOpening(save, data, evening, random);\n")
a="      while ((seat() || staffOf.freeStaff(save).length < staffOf.ERRANDS_A_DAY) && staffOf.hire(save, evening, random).ok);\n      for (const grade of staffOf.trainable(save)) if (staffOf.freeStaff(save).length > staffOf.ERRANDS_A_DAY + staffOf.TRAIN) staffOf.train(save, grade);\n"; assert s.count(a)==1
s=s.replace(a,"      while ((seat() || staffOf.freeStaff(save).length < staffOf.ERRANDS_A_DAY) && staffOf.hire(save, price, random).ok);\n      for (const grade of [0, 1, 2, 3]) while (staffOf.merge(save, grade).ok);\n")
s=s.replace("      while (short() && staffOf.buyCrate(save, evening, random).ok);","      while (short() && staffOf.buyCrates(save, price, random).ok);")
s=s.replace("    const open = businessOf.shopsOpen(save, data).filter((id) => save.shops[id]);\n    if (open.length) {","    const open = businessOf.shopsOpen(save, data).filter((id) => save.shops[id]), price = collection.drawPrice(save, data);\n    if (open.length) {")
a="    for (const id of [...data.STAGE_ORDER].reverse()) while (businessOf.improveShop(save, id, evening).ok);\n"; assert s.count(a)==1
s=s.replace(a,a+"""    // what is left goes into bags and staff, but for the next step of a building that only waits for coins
    const waiting = open.map((id) => businessOf.shopState(save, id, evening).next).filter((next) => next?.ready).map(({ cost }) => cost), keep = waiting.length ? Math.min(...waiting) : 0;
    let bags = 0, hires = 0;
    for (let more = true; more;) {
      more = false;
      for (let i = 0; i < 2; i++) if (save.coins - keep >= price * 9 && collection.bagOpen(save, data) && dailyOf.buyBags(save, 10, data, evening, random).ok) { more = true; bags += 10; }
      if (open.length && save.coins - keep >= price * 18 && staffOf.hire(save, price, random, 10).ok) { more = true; hires += 10; for (const grade of [0, 1, 2, 3]) while (staffOf.merge(save, grade).ok); }
    }
""")
s=s.replace("rows.push({ day: day + 1,","rows.push({ bags, hires, day: day + 1,").replace("${row.coins}`","${row.coins}  ${row.bags}+${row.hires}`")
open(p,'w',encoding='utf-8').write(s)
