// Content on top of cooking: skills, customer tempers, red packets, lucky bags, better
// ingredients, looks, regulars. Plain tables plus the order in which they appear; what the
// player owns lives in collection.js, how skills act during a level in sim.js.
//
// Pacing rule (`from`): the first four levels are cooking only. After that at most one of these
// things is new in a level, with a level or two without any between them, and the first two levels
// of a new venue (new dishes, new stations) bring none:
//    5 冻结时间 + 红包   7 福袋   9 打招呼   10 合成食材 (between levels only)
//   13 猛火   15 熟客   17 凉茶   19 赶时间的客人
//   23 双倍红包   26 帮手   28 嘴刁的客人
// 不打烊 waits at the end of each venue's road from its fifth level on.
import { t } from '../lang/lang.js';

/* ----------------------------------------------------------------- skills */

// A skill is owned for good from the level it appears in. Every level gives a free use of each
// (FREE_USES); coins (`price`, before a level) and now and then a red packet give more. `values`
// is what it does at level 1, 2, ... 15; shards of the same skill raise its level.
const SECONDS = [6, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 14];
// No skill makes anything cook faster: only the 头家's own 敏捷 and the stoves of the shop do (hero.js).
const PORTIONS = Array.from({ length: 15 }, (_, i) => i + 1);
const percent = (share) => `${Math.round(share * 100)}%`;
export const SKILLS = {
  freeze: {
    name: '冻结时间', short: '冻结', from: 'hawker-5', price: 40, values: SECONDS,
    line: (v) => t`时间停住 ${v} 秒：客人不会等急，熟了也不会烧焦，你照样可以煮。`, gain: (v) => t`${v} 秒`,
  },
  boost: {
    name: '猛火', short: '猛火', from: 'kopitiam-3', price: 40, values: SECONDS,
    line: (v) => t`${v} 秒内火候全开：熟了的菜，几时端都算「刚刚好」。`, gain: (v) => t`${v} 秒`,
  },
  tea: {
    name: '凉茶', short: '凉茶', from: 'kopitiam-7', price: 50, values: [0.4, 0.45, 0.5, 0.55, 0.6, 0.64, 0.68, 0.72, 0.76, 0.8, 0.84, 0.88, 0.92, 0.96, 1],
    line: (v) => t`请每位客人喝一杯，耐心回 ${percent(v)}。`, gain: (v) => t`回 ${percent(v)}`,
  },
  double: {
    name: '双倍红包', short: '双倍', from: 'daichow-3', price: 60, values: SECONDS,
    line: (v) => t`${v} 秒内端上的菜，菜钱和小费都算两倍；点红包拿到的钱也两倍。`, gain: (v) => t`${v} 秒`,
  },
  helper: {
    name: '帮手', short: '帮手', from: 'daichow-6', price: 50, values: PORTIONS,
    line: (v) => t`帮手替你下料，把最急的 ${v} 份做好放上火。`, gain: (v) => t`${v} 份`,
  },
};
export const SKILL_ORDER = ['freeze', 'boost', 'tea', 'double', 'helper'];
// Shards to go from level 1 to 2, 2 to 3, ... 14 to 15 (363 in all). The first steps come quickly;
// the shards are rare: red packets and bags hold few, a player who only cooks ends near level 2.
export const SHARDS_FOR_LEVEL = [4, 6, 8, 10, 13, 16, 20, 24, 29, 34, 40, 46, 53, 60];
export const FREE_USES = [1, 8, 15];              // the levels at which a skill comes along once, twice, three times
export const MAX_EXTRA_USES = 2;                  // of one skill, bought before one level

/* ---------------------------------------------------------------- tempers */

// Difficulty by the kind of customer. Which customers have a temper follows from their type.
export const TEMPERS = {
  rush: {
    name: '赶时间', from: 'kopitiam-9', types: ['office', 'rider'], patienceMul: 0.85, quickTipMul: 3, quickPatience: 0.4,
    line: '等得比别人短。趁他还没急就上菜，小费给三倍！',
  },
  picky: {
    name: '嘴刁', from: 'daichow-8', types: ['tourist', 'grandma'], perfectTipMul: 2,
    line: '火候「刚刚好」，小费两倍；不够准，一分小费都没有。',
  },
};

/* ------------------------------------------- talking to the customers */

// A tap on a waiting customer: the 头家 calls out, the customer waits a little longer. Once each.
export const GREET = {
  from: 'hawker-9', patience: 0.15, callAt: 0.55,
  name: '打招呼', line: '点一下客人，喊一声「马上来！」，他就肯多等一下。每位客人只能一次。',
  calls: ['马上来！', '就快好了！', '坐先，坐先！', '帮你做快快！'],
  replies: { uncle: '慢慢来～', auntie: '要快手一点哦', office: '拜托，赶时间', student: '好的头家！', grandma: '阿嫲等你', rider: '快快快！', tourist: 'OK，谢谢！', kid: '好香哦！' },
};

// Regulars come back in every venue, the same person each time. Once they know the 头家 well
// enough they only say 老样子, and the player has to remember what that is. Asking (a tap)
// or a long wait gives it away, without harm but also without the big red packet.
export const REGULARS = {
  from: 'kopitiam-5', perLevel: 2, knowsAt: 2, maxHearts: 5, tellAt: 0.45, packetTimes: 2,
  name: '熟客', line: '单子上有名字的就是熟客。来过两次，就只说「老样子」：记得爱吃什么，就有大红包！忘了就点一下问一问。',
  people: {
    fook: { name: '阿福伯', type: 'uncle', seed: 1003, likes: ['ckt', 'kopi', 'bkt', 'roastduck'] },
    meiling: { name: '美玲姐', type: 'auntie', seed: 2004, likes: ['hokkien', 'toast', 'kangkung', 'yeesang'] },
    kukfa: { name: '菊花嫲', type: 'grandma', seed: 3001, likes: ['ohchien', 'eggs', 'steamfish', 'peachbuns'] },
    ahwei: { name: '阿伟', type: 'student', seed: 4002, likes: ['carrotcake', 'teh', 'friedrice', 'butterprawn'] },
  },
};

/* -------------------------------------------------- 不打烊: no last customer */

// One per venue: everything the venue sells, customers without end, a little faster and less
// patient with every wave. Three customers walk away and the shop closes. No stars: the
// takings are the record to beat.
export const ENDLESS = {
  openAfter: 5,                              // opens when this level of the venue has a star
  strikes: 3, customers: 400, wave: 6,       // customers in a wave
  gapMul: 0.86, gapMin: 0.15, patienceMul: 0.9, patienceMin: 0.2,
  arrive: 1.2, patience: 1.0,                // how much gentler than the venue's level 10 it starts
  twoItems: 0.3, mods: 0.6, coinShare: 0.35, packets: 60, regularsAmong: 40,
  name: '不打烊', line: '客人没有完，而且越来越快。跑掉 3 位就收档，看你撑得了几久！',
};

/* ------------------------------------------------------------ red packets */

// A customer who is served while still in a good mood may leave one on the counter: one or two
// in a level, so that it stays a surprise. What a player can count on comes from the bags.
export const PACKET = {
  from: 'hawker-5',
  minPatience: 0.5, chance: 0.12, perfectBonus: 0.06,
  every: 8,               // at the latest every 8th customer who qualifies leaves one
  perLevel: 3, seconds: 9,
  billShare: 0.4,         // a packet with money holds this share of the bill
  // what is inside, by weight; a kind that is not open yet is left out
  inside: { use: 10, shards: 14, card: 18, money: 58 },
  shards: [1, 2],
};

/* ------------------------------------------------- better ingredients */

export const CRAFT_FROM = 'hawker-10';
// Three cards of an ingredient make it 上等, six more 极品. Every dish made with it then
// costs that share more. The shares of a dish's ingredients add up: with three of them a third more at most.
export const GRADES = [
  { name: '普通', need: 0, share: 0 },
  { name: '上等', need: 3, share: 0.05 },
  { name: '极品', need: 6, share: 0.12 },
];

/* ------------------------------------------------------------------ looks */

// What the 头家 cooks with and wears. Each slot is one road of GEAR_MAX_LEVEL levels, paid with pieces:
// 普通 1 to 9, then 稀有 0 to 9, then 传说 0 to 10 (ten levels of one kind make the next kind). What
// it gives grows with every level; its look changes with the kind (LOOKS). Nothing worn makes the
// cooking faster.
export const LOOKS = {
  // `rarity` 1 普通, 2 稀有, 3 传说
  iron: { slot: 'wok', name: '老铁镬', rarity: 0, line: '一开档就跟着你的镬。' },
  enamel: { slot: 'wok', name: '红珐琅镬', rarity: 1 },
  porcelain: { slot: 'wok', name: '青花镬', rarity: 2 },
  gold: { slot: 'wok', name: '黄金镬', rarity: 3 },
  singlet: { slot: 'outfit', name: '白背心', rarity: 0, line: '头家的老行头，凉快。' },
  apron: { slot: 'outfit', name: '红围裙', rarity: 1 },
  batik: { slot: 'outfit', name: '峇迪衫', rarity: 2 },
  fortune: { slot: 'outfit', name: '财神装', rarity: 3 },
};
export const RARITY_NAMES = ['', '普通', '稀有', '传说'];
export const LOOK_SLOTS = {
  // `gives`: attribute points and share of coins at a level. The wok adds one point a level, by turns;
  // the clothes bring in more coins, from the levels played and from the shops
  wok: {
    name: '镬', piece: '镬碎片', start: 'iron', attr: 'strength',
    gives: (level) => ({ points: { strength: Math.ceil(level / 3), craft: Math.ceil((level - 1) / 3), energy: Math.floor(level / 3) }, income: 0 }),
  },
  outfit: {
    name: '时装', piece: '时装碎片', start: 'singlet', attr: 'charm',
    gives: (level) => ({ points: { charm: Math.floor(level / 3) }, income: level ? 0.01 + 0.003 * level : 0 }),
  },
};
export const GEAR_MAX_LEVEL = 30;
/** Pieces for level 1, 2, ... 30 (798 in all). A whole ordinary look that is there already is worth WHOLE_PIECES. */
export const GEAR_PIECES = [10, 10, 12, 12, 14, 14, 16, 16, 18, 20, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50];
export const WHOLE_PIECES = 10;
/** What the step into a kind asks of the 头家: his level and points of his own in the slot's `attr`. */
export const GEAR_NEEDS = { 1: { level: 5 }, 10: { level: 30, points: 25 }, 20: { level: 60, points: 50 } };

/* ------------------------------------------------------------- lucky bags */

// Bought with the coins of the game only. The odds are shown to the player as they are here.
// The bags grow with the shop: an evening in the restaurant earns ten times what the stall does,
// so a bag there costs more and holds more (`sizes`, by the venue the shop has grown into).
export const BAG = {
  from: 'hawker-7',
  perDay: 10,                                            // bags sold in a day
  odds: { coins: 50, shards: 14, card: 20, pieces: 14, look: 2 },   // percent; look: a whole one, always 普通
  // the coins inside: a little back most of the time, now and then the big one. On average
  // about two fifths of the price comes back, so bags never pay for themselves
  coinSizes: [{ name: '小包', weight: 70 }, { name: '中包', weight: 25 }, { name: '大奖', weight: 5 }],
  sizes: {
    hawker: { price: 100, five: 450, coins: [[20, 60], [88, 128], [388, 388]], shards: [2, 4], cards: [1, 2] },
    kopitiam: { price: 100, five: 450, coins: [[20, 60], [88, 128], [388, 388]], shards: [2, 4], cards: [1, 2] },
    daichow: { price: 200, five: 900, coins: [[40, 120], [168, 268], [688, 688]], shards: [3, 5], cards: [1, 3] },
    restaurant: { price: 400, five: 1800, coins: [[80, 240], [328, 528], [1388, 1388]], shards: [4, 7], cards: [2, 3] },
  },
  pieces: [2, 5],                              // of a wok or of clothes, whatever the size of the shop
  sameCard: 0.7,
};

/* ----------------------------------------------------------------- lesson */

// Shown in the first level with skills that is played (tutorial.js runs it).
export const LESSON = {
  from: 'hawker-5',
  key: 'skills',
  script: {
    flags: { keepPackets: true },     // the packet waits until the lesson has pointed at it
    after: { keepPackets: false },
    steps: [
      { id: 'freeze', text: '新本事！客人等急了，就点「冻结时间」：时间停住，你照样可以煮。现在点一下试试。', target: 'hud:skill:freeze', until: { type: 'skill', id: 'freeze' }, waitFor: { type: 'customerArrive' }, allow: { kind: 'skill', id: 'freeze' } },
      { id: 'packet', text: '上菜够快，客人会留红包！快点一下，里面可能是技能碎片。', target: 'hud:packet', until: { type: 'packetTaken' }, waitFor: { type: 'packet' }, allow: { kind: 'packet', id: 0 }, free: true },
    ],
  },
};
