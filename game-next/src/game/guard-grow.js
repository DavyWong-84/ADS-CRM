// What a dish of 外卖守店 can grow into beyond its cards (Davy: 「3 样都做」, waits for his nod: GROW_SHOWN in ../upcoming.js):
//  CHAINS  有先后的卡: two more for every dish that attacks, the first only once a certain 变化 has been taken, the second only after the first
//  MIXES   飞饼 takes something from one of the dishes that are on: it burns, slows or strikes those beside; only one of them in a run
//  GROWS   本领: what a dish learns on its way from level 1 to 50 (菜升级, dishup.js): it opens the cards of CHAINS and makes them stronger
//  LAST    终极版: at the tenth card of a dish its attack becomes another one altogether, and three red cards say how
// How each works is in guard-run.js, how it looks in ../ui/guardview.js; guard-data.js hands all of it on.

/** after: comes up only when this one has been taken; add: how much of it, as guard-run.js uses it; text: behind the 「！」. Each comes a single time. */
const then = (after, name, add, text) => ({ name, rare: 2, after, add, text });
export const CHAINS = {
  ckt: { bits: then('split', '碎料再飞', 0.4, '分裂出去的，打中后再飞去下一单'), encore: then('bits', '打倒再甩', 0.6, '打倒一单，马上从那里再甩一碟') },
  ohchien: { widen: then('flips', '越翻越大', 0.12, '每翻一面，大一圈'), slam: then('widen', '最后重压', 0.6, '最后一面打得最重') },
  carrotcake: { halves: then('hops', '一粒变两粒', 1, '弹到第 3 下，分出多一粒'), crumbs: then('halves', '弹完爆开', 0.8, '最后一下爆开，旁边的也中') },
  wantan: { soak: then('stay', '越喷越痛', 0.05, '喷得越久，打得越痛'), gush: then('soak', '最后一大口', 2, '收尾喷一大口，又宽又重') },
  cham: { shatter: then('burst', '冰碎溅开', 0.5, '冰块碎掉时，溅到旁边'), relay: then('shatter', '倒下传冻', 2, '冻着的怪倒下，旁边的也冻住') },
  currymee: { embers: then('drops', '火星会烧', 2, '溅出去的火星也会烧'), pops: then('embers', '烧倒会炸', 0.4, '烧着的怪倒下会炸开') },
  kangkung: { swirl: then('long', '越转越大', 0.25, '龙卷风转着转着变大'), whip: then('swirl', '越吸越痛', 0.06, '吸得越久，打得越痛') },
  gulurou: { heavy: then('swell', '越滚越重', 0.15, '每弹一次，打得更重'), juice: then('heavy', '一弹一爆汁', 0.8, '每弹一次，爆汁溅到旁边') },
  sambalprawn: { charge: then('hops', '越传越强', 0.15, '电去下一单时更痛'), thunder: then('charge', '暴击再劈', 0.5, '暴击时，再劈一下') },
};
/** All of them, at nothing. */
export const NONE = Object.fromEntries(Object.values(CHAINS).flatMap((all) => Object.keys(all).map((stat) => [stat, 0])));

/** burn, in the attack of the 飞饼 itself; nip: walks slowly for so many seconds; zap: one beside gets so much of it. cards: so many of the other dish are needed before it can come up. */
export const MIXES = {
  currymee: { name: '咖喱飞饼', feat: 'fire', stat: 'burn', set: { burn: 0.14, long: 3, most: 3, adds: 1 }, text: '打中的会烧' },
  cham: { name: '冰飞饼', feat: 'frost', stat: 'nip', set: { nip: 1.6 }, text: '打中的走得慢' },
  sambalprawn: { name: '雷飞饼', feat: 'crit', stat: 'zap', set: { zap: 0.45 }, text: '打中一单，电到旁边一单' },
};
export const MIX = { cards: 2, lure: 1.8 };

/**
 * base: what the dish gains with it, whichever card is taken; picks: the three cards, a name and what grows (hit, R, burn and every multiply, the others are added, as in EVOLVES).
 * text: what it does now. The other numbers belong to the way it attacks: k, what part of the attack one touch of it does.
 */
export const LAST = {
  roti: { name: '飞饼旋风', text: '好几张饼绕着店转，转出去再转回来', k: 0.62, more: 2, long: 3, base: { hit: 1.15 }, picks: [['多一张', { n: 1 }], ['饼更大', { R: 1.25 }], ['更痛', { hit: 1.2 }]] },
  ckt: { name: '粿条游龙', text: '一条粿条龙在怪群里钻，一口一单', k: 1, more: 3, base: { hit: 1.15, every: 0.7 }, picks: [['多咬两口', { burst: 2 }], ['更快', { every: 0.8 }], ['更痛', { hit: 1.25 }]] },
  ohchien: { name: '铁板大蚝煎', text: '一整块热铁板压下来，压着一直煎', k: 0.4, wide: 1.45, long: 2.6, base: { hit: 1.15, every: 0.75 }, picks: [['多翻一面', { flips: 1 }], ['铁板更大', { R: 1.2 }], ['更痛', { hit: 1.25 }]] },
  carrotcake: { name: '黄金萝卜糕', text: '一大块黄金糕弹来弹去，落到哪里震到哪里', k: 1, R: 3.2, base: { hit: 1.4, every: 0.55, hops: 5, far: 2.5 }, picks: [['多弹三下', { hops: 3 }], ['更快', { every: 0.75 }], ['更痛', { hit: 1.25 }]] },
  wantan: { name: '云吞大风车', text: '几条云吞一起喷，绕着店转圈', k: 1, more: 2, speed: 1.15, base: { hit: 1.05, every: 1 }, picks: [['多一条', { n: 1 }], ['喷更久', { stay: 1.5 }], ['更痛', { hit: 1.25 }]] },
  cham: { name: '冰山爆发', text: '冰山从店门口一圈圈冒出去，碰到的都冻住', k: 0.95, over: 1, gap: 0.6, base: { hit: 1.3, every: 0.8 }, picks: [['多一圈', { n: 1 }], ['冻更久', { slows: 1.5, hit: 1.1 }], ['更痛', { hit: 1.25 }]] },
  currymee: { name: '咖喱火山', text: '炸开后喷出火山，地上留一滩岩浆，走过去一直烧', k: 0.25, wide: 0.9, base: { hit: 1.1, burn: 1.05, every: 0.8, far: 2.5, lava: 3 }, picks: [['火山更大', { R: 1.2 }], ['留更久', { lava: 1.5, burn: 1.1 }], ['更烫', { burn: 1.3 }]] },
  kangkung: { name: '超级台风', text: '一个大台风，把整片的怪吸进去', k: 1, wide: 1.3, rest: 0.65, base: { hit: 1, every: 0.9, far: 2 }, picks: [['台风更大', { R: 1.15 }], ['吹更久', { long: 1.5 }], ['更痛', { hit: 1.25 }]] },
  gulurou: { name: '霸王肉丸', text: '一粒着火的大肉丸，每弹一次甩出三粒小的', k: 0.8, wide: 1.6, R: 1.25, parts: 3, base: { hit: 1.6, every: 0.72 }, picks: [['多弹两次', { hops: 2 }], ['肉丸更大', { R: 1.2 }], ['更痛', { hit: 1.25 }]] },
  sambalprawn: { name: '参巴雷云', text: '一朵红云跟着怪走，云下面一直打雷', k: 1, R: 5.2, long: 3.2, gap: 0.5, base: { hit: 1.1, every: 0.8, far: 2 }, picks: [['雷更密', { n: 1 }], ['更快', { every: 0.8 }], ['更痛', { hit: 1.25 }]] },
};

/**
 * 本领 (Davy: 「可以跟着概念做，数据你来判断」): with every new colour something new, half way through it a little more of what is there.
 * AT: at which level each comes. GROWS, for a dish: [first 变化, first new card, second new card, second 变化, 终极版, 终极版 again]:
 * the card and how much more of it one brings, or for 终极版 what it adds (as in EVOLVES); then the number the player reads.
 * ease: what flies more often strikes softer (`less`), and of that only half is left.
 */
export const AT = [5, 11, 15, 21, 25, 31, 35, 41, 45, 50];
const EASE = 'ease', secs = (n) => [n, 'secs'];
export const GROWS = {
  ckt: [['split', 1, '+1'], ['bits', 0.1, '+10%'], ['encore', 0.15, '+15%'], ['burst', EASE], [{ burst: 1 }, '+1'], [{ hit: 1.1 }, '+10%']],
  ohchien: [['n', EASE], ['widen', 0.04, '+4%'], ['slam', 0.2, '+20%'], ['mud', 0.1, '+10%'], [{ R: 1.08 }, '+8%'], [{ hit: 1.1 }, '+10%']],
  carrotcake: [['hops', 1, '+1'], ['halves', 1, '+1'], ['crumbs', 0.2, '+20%'], ['rise', 0.03, '+3%'], [{ hops: 2 }, '+2'], [{ hit: 1.1 }, '+10%']],
  wantan: [['stay', 0.5, secs(0.5)], ['soak', 0.02, '+2%'], ['gush', 0.5, '+50%'], ['n', EASE], [{ stay: 1 }, secs(1)], [{ hit: 1.1 }, '+10%']],
  cham: [['n', EASE], ['shatter', 0.15, '+15%'], ['relay', 0.5, secs(0.5)], ['burst', EASE], [{ slows: 1 }, secs(1)], [{ hit: 1.1 }, '+10%']],
  currymee: [['drops', 1, '+1'], ['embers', 1, '+1'], ['pops', 0.1, '+10%'], ['R', 0.05, '+5%'], [{ lava: 1 }, secs(1)], [{ burn: 1.1 }, '+10%']],
  kangkung: [['long', 0.5, secs(0.5)], ['swirl', 0.1, '+10%'], ['whip', 0.02, '+2%'], ['n', EASE], [{ R: 1.08 }, '+8%'], [{ hit: 1.1 }, '+10%']],
  gulurou: [['hops', 1, '+1'], ['heavy', 0.03, '+3%'], ['juice', 0.2, '+20%'], ['swell', 0.08, '+8%'], [{ hops: 1 }, '+1'], [{ hit: 1.1 }, '+10%']],
  sambalprawn: [['hops', 1, '+1'], ['charge', 0.05, '+5%'], ['thunder', 0.15, '+15%'], ['jolt', 0.1, '+10%'], [{ long: 1 }, secs(1)], [{ hit: 1.1 }, '+10%']],
};
/** Every step of a dish in its order: [{ level, kind: 'more' | 'card' | 'gift' | 'last', stat, by, show }]. kind card: a new card comes up from then on; gift: so many cards for nothing as it comes on. */
export function rungsOf(id) {
  const own = GROWS[id];
  if (!own) return [];
  const [first, one, two, second, last, end] = own, [a, b] = Object.keys(CHAINS[id]), more = ([stat, by, show]) => ({ kind: 'more', stat, by, show }), final = ([by, show]) => ({ kind: 'last', by, show, stat: Object.keys(by)[0] });
  return [more(first), { kind: 'card', stat: a }, more(one), { kind: 'card', stat: b }, more(two), { kind: 'gift', by: 1 }, more(second), final(last), final(end), { kind: 'gift', by: 2 }].map((rung, i) => ({ level: AT[i], ...rung }));
}
/** What a dish of this level has learned, for createGuard: { opens: cards of CHAINS it may have, plus: { stat: so much more }, ease: [stat], lasts: [by], gifts }. */
export function learned(id, level) {
  const out = { opens: 0, plus: {}, ease: [], lasts: [], gifts: 0 };
  for (const { level: at, kind, stat, by } of rungsOf(id)) {
    if (at > level) break;
    if (kind === 'card') out.opens++; else if (kind === 'gift') out.gifts = by; else if (kind === 'last') out.lasts.push(by); else if (by === EASE) out.ease.push(stat); else out.plus[stat] = by;
  }
  return out;
}

/** With the cards above a dish ends stronger than it did. So that a stage is as hard as it was, its orders stand more by so much — not from the first round, but as the
 * cards come: from the RIPE[0]-th level of a run to the RIPE[1]-th, about where a dish that is strengthened alone has its ten. Found by tools/grownfit.cjs. */
export const RIPE = [0, 9];
export const GROWN = [1, 1.01, 1.01, 1.02, 1.02, 1.03, 1.03, 1.04, 1.07, 1.11, 1.14, 1.18, 1.21, 1.24, 1.26, 1.29, 1.32, 1.36, 1.39, 1.42, 1.51, 1.61, 1.72, 1.85, 2, 2.15, 2.15, 2.15, 2.15, 2.15, 2.21, 2.27, 2.33, 2.39, 2.46, 2.5, 2.54, 2.58, 2.62, 2.66, 2.61, 2.56, 2.51, 2.47, 2.42, 2.61, 2.8, 3.02, 3.25, 3.5, 4.09, 4.77, 5.57, 6.5, 6.6, 6.69, 6.79, 6.89, 7, 7.1, 7.15, 7.2, 7.25, 7.3, 7.35, 7.4, 7.52, 7.65, 7.78, 7.91, 8.04, 8.18, 8.32, 8.46, 8.6, 8.45, 8.29, 8.15, 8, 6.51, 5.29, 4.3, 3.5, 3.15, 2.84, 2.55, 2.3, 2.33, 2.36, 2.39, 2.42, 2.45, 2.48, 2.51, 2.54, 2.57, 2.6, 2.63, 2.67, 2.7];
