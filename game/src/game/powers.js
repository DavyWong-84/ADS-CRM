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
import { GEAR_GIVES, GRADE_SHARES } from './balance.js';
import { t } from '../lang/lang.js';

/* ----------------------------------------------------------------- skills */

// A skill is owned for good from the level it appears in. Every level gives a free use of each (FREE_USES); coins (`price`, before a level) and now and
// then a red packet give more. `values` is what it does at level 1, 2, ... 80; shards of the same skill raise its level: a little with every level, and
// at 20, 40, 60 and 80 something more (`turns`; a second and a third free use come at 20 and 60). To the top takes about a year.
export const SKILL_TOP = 80, SKILL_TURN = 20;
/** 技能卷轴 for the step up to 20, 40, 60, 80, where a skill gets its next colour. */
export const SCROLLS = { 20: 1, 40: 3, 60: 8, 80: 16 };
/** The colour of a skill, as of staff: white, from 20 on green, blue, violet, and gold at 80. Red is kept for later levels. */
export const skillGrade = (level) => Math.floor(level / SKILL_TURN);
const grow = (from, to, unit) => Array.from({ length: SKILL_TOP }, (_, i) => Math.round((from + ((to - from) * i) / (SKILL_TOP - 1)) / unit) * unit).map((n) => Number(n.toFixed(3)));
const SECONDS = grow(6, 14, 0.1);
// No skill makes anything cook faster: only the 头家's own 敏捷 and the stoves of the shop do (hero.js).
const percent = (share) => `${Math.round(share * 1000) / 10}%`;
const MORE_TIME = { at: 80, plus: 3, say: () => t`多 ${3} 秒` };
export const SKILLS = {
  freeze: {
    name: '冻结时间', short: '冻结', from: 'hawker-5', price: 40, values: SECONDS,
    line: (v) => t`时间停住 ${v} 秒：客人不会等急，熟了也不会烧焦，你照样可以煮。`, gain: (v) => t`${v} 秒`,
    turns: [{ at: 40, calm: 0.01, say: () => t('停住时，客人的耐心慢慢回来') }, MORE_TIME],
  },
  boost: {
    name: '猛火', short: '猛火', from: 'hawker-13', price: 40, values: SECONDS,
    line: (v) => t`${v} 秒内火候全开：熟了的菜，几时端都算「刚刚好」。`, gain: (v) => t`${v} 秒`,
    turns: [{ at: 40, heat: 1.5, say: () => t('猛火时，镬气涨快一半') }, MORE_TIME],
  },
  tea: {
    name: '凉茶', short: '凉茶', from: 'hawker-17', price: 50, values: grow(0.4, 1, 0.001),
    line: (v) => t`请每位客人喝一杯，耐心回 ${percent(v)}。`, gain: (v) => t`回 ${percent(v)}`,
    turns: [{ at: 40, hold: 4, say: () => t`喝完 ${4} 秒内不会急` }, { at: 80, hold: 8, say: () => t`喝完 ${8} 秒内不会急` }],
  },
  double: {
    name: '双倍红包', short: '双倍', from: 'hawker-23', price: 60, values: SECONDS,
    line: (v) => t`${v} 秒内端上的菜，菜钱和小费都算两倍；点红包拿到的钱也两倍。`, gain: (v) => t`${v} 秒`,
    turns: [{ at: 40, tip: 3, say: () => t('小费算三倍') }, MORE_TIME],
  },
  helper: {
    name: '帮手', short: '帮手', from: 'hawker-26', price: 50, values: grow(3, 17, 1),
    passive: { wait: 2.5, every: grow(7, 4, 0.01) },      // works by itself: on an order nobody has begun for so many seconds, and so many between two (at every level)
    line: (v) => t`带着就会自己帮忙，不用点：看到没人顾的单，替你下料、放上火，一关 ${v} 份。熟了你来端。`, gain: (v, level) => t`${v} 份，每 ${SKILLS.helper.passive.every[level - 1]} 秒 1 份`,
    turns: [{ at: 20, plus: 2, say: () => t`多帮 ${2} 份` }, { at: 40, wait: 1.5, say: () => t('早 1 秒动手') }, { at: 60, plus: 4, say: () => t`多帮 ${4} 份` }, { at: 80, safe: true, say: () => t('他放上火的菜不会焦') }],
  },
};
export const SKILL_ORDER = ['freeze', 'boost', 'tea', 'double', 'helper'];
// Shards to go from level 1 to 2, 2 to 3, ... 79 to 80: about 24000 in all, from level 40 on more and more on top. Whoever plays and sweeps all his stamina has five skills at 20 after a week, at 40
// after six, at 60 after five months, at 80 after a year; without the cards it is 40 after four months and 60 after a year (tools/freeplayer.cjs).
export const SHARDS_FOR_LEVEL = Array.from({ length: SKILL_TOP - 1 }, (_, i) => Math.round((3 + 0.0339 * (i + 1) ** 2.2) * (1 + (1.5 * Math.max(0, i - 39)) / 39)));
export const FREE_USES = [1, 20, 60];             // the levels at which a skill comes along once, twice, three times
export const ONCE_MORE = () => t('每关多带 1 次');
// The level of a save from when 15 was the top: the one that does as much.
export const SKILL_WAS = [1, 11, 16, 21, 26, 31, 36, 41, 45, 50, 55, 60, 65, 70, 80];
export const BRING = 1;                           // so many skills come along into a level, one more with a 月卡 (cards.js)
export const MAX_EXTRA_USES = 2;                  // of one skill, bought before one level

/* ---------------------------------------------------------------- tempers */

// The first three venues are for learning to cook: everybody there is an ordinary customer. From the
// fourth on a venue has one kind of temper, two at the most (TEMPERS_AT); how likely it is follows from
// the type (data.js CUSTOMER_TYPES). There nobody waits exactly as long as the next one either (NERVE).
// `news`: in the first venue with this temper, the level whose card says what it pays, and from which
// it does.
export const NERVE = 0.1;
export const TEMPERS = {
  rush: {
    name: '赶时间', news: 9, patienceMul: 0.65, quickTipMul: 3, quickPatience: 0.4,
    line: '等得比别人短。趁他还没急就上菜，小费给三倍！',
  },
  easy: { name: '慢慢来', patienceMul: 1.4 },
  picky: {
    name: '嘴刁', news: 3, perfectTipMul: 2,
    line: '火候「刚刚好」，小费两倍；不够准，一分小费都没有。',
  },
};
// Venue by venue, in the order of the road (the ones after 'restaurant' are still in coming.js).
export const TEMPERS_AT = {
  restaurant: ['rush'], alor: ['easy'], ipoh: ['picky'], penang: ['rush', 'easy'], melaka: ['picky', 'easy'],
  ketam: ['rush'], gaya: ['rush', 'picky'], kuching: ['easy'], ktv: ['rush', 'picky'], genting: ['picky', 'easy'],
  kltower: ['rush', 'easy'], sky118: ['rush', 'picky'],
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
  from: 'hawker-15', perLevel: 2, knowsAt: 2, maxHearts: 5, tellAt: 0.45, packetTimes: 2,
  name: '熟客', line: '单子上有名字的就是熟客。来过两次，就只说「老样子」：记得爱吃什么，就有大红包！忘了就点一下问一问。',
  people: {
    fook: { name: '阿福伯', type: 'uncle', seed: 1003, likes: ['ckt', 'kopi', 'bkt', 'roastduck'] },
    meiling: { name: '秀英姐', type: 'auntie', seed: 2004, likes: ['hokkien', 'toast', 'kangkung', 'yeesang'] },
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
  arrive: 1.2, patience: 1.0,                // how much gentler than the venue's tenth level it starts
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
  inside: { use: 10, shards: 14, money: 76 },
  shards: [1, 2],
};

/* ------------------------------------------------- better ingredients */

export const CRAFT_FROM = 'hawker-6';         // the first big guest has been there (boss.js)
// Three cards of an ingredient make it 上等, six more 极品. Every dish made with it then
// costs that share more. The shares of a dish's ingredients add up: with three of them a third more at most.
export const GRADES = [
  { name: '普通', need: 0, share: GRADE_SHARES[0] },
  { name: '上等', need: 10, share: GRADE_SHARES[1] },
  { name: '极品', need: 30, share: GRADE_SHARES[2] },
];

/* ------------------------------------------------------------------ looks */

// What the 头家 cooks with and wears. Each slot is one road of GEAR_MAX_LEVEL levels, paid with pieces:
// 普通 1 to 9, then 稀有 0 to 9, then 传说 0 to 10 (ten levels of one kind make the next kind). What
// it gives grows with every level; its look changes with the kind (LOOKS). Nothing worn makes the
// cooking faster. The clothes have no look of their own for 传说: 财神装 is kept back (kept/new-year-outfit), to come as a
// limited one that is sold.
export const LOOKS = {
  // `rarity` 1 普通, 2 稀有, 3 传说
  iron: { slot: 'wok', name: '老铁镬', rarity: 0, line: '一开档就跟着你的镬。' },
  enamel: { slot: 'wok', name: '红珐琅镬', rarity: 1 },
  porcelain: { slot: 'wok', name: '青花镬', rarity: 2 },
  gold: { slot: 'wok', name: '黄金镬', rarity: 3 },
  singlet: { slot: 'outfit', name: '家常便服', rarity: 0, line: '自己的衣服，最自在。' },
  apron: { slot: 'outfit', name: '红围裙', rarity: 1 },
  batik: { slot: 'outfit', name: '峇迪衫', rarity: 2 },
  // Limited ones (`from`): no level of the gear brings them, they are given once and stay (save.kit.fancy). `income`: share of coins that comes with owning it, worn or not.
  chefgold: { slot: 'outfit', name: '厨神袍', rarity: 3, from: 'fest', income: 0.05 },
  // the 老板 of each shop, at level 15 of its 装修 (fitout.js; what they bring is counted there)
  'owner-hawker': { slot: 'outfit', name: '夜市炒王装', rarity: 3, from: 'hawker' },
  'owner-kopitiam': { slot: 'outfit', name: '老茶室头手装', rarity: 3, from: 'kopitiam' },
  'owner-daichow': { slot: 'outfit', name: '大炒掌门装', rarity: 3, from: 'daichow' },
  'owner-restaurant': { slot: 'outfit', name: '酒楼东家装', rarity: 3, from: 'restaurant' },
};
export const RARITY_NAMES = ['', '普通', '稀有', '传说'];
export const LOOK_SLOTS = {
  // `gives`: attribute points and share of coins at a level. The wok adds one point a level, by turns;
  // the clothes bring in more coins, from the levels played and from the shops
  wok: {
    name: '镬', piece: '镬碎片', start: 'iron', attr: 'strength',
    gives: GEAR_GIVES.wok,
  },
  outfit: {
    name: '时装', piece: '时装碎片', start: 'singlet', attr: 'charm',
    gives: GEAR_GIVES.outfit,
  },
};
export const GEAR_MAX_LEVEL = 30;
/** Pieces for level 1, 2, ... 30 (798 in all). A whole ordinary look that is there already is worth WHOLE_PIECES. */
export const GEAR_PIECES = [10, 10, 12, 12, 14, 14, 16, 16, 18, 20, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50];
export const WHOLE_PIECES = 10;
/** What the step into a kind asks of the 头家: his level and points of his own in the slot's `attr`. */
export const GEAR_FOUND = { chance: 0.3, upTo: 10 };       // a piece in three levels out of ten, up to level 10 (collection.js findPieces)
export const GEAR_NEEDS = { 1: { level: 5 }, 10: { level: 30, points: 25 }, 20: { level: 60, points: 50 } };

/* ------------------------------------------------------------- lucky bags */

// Bought with the coins of the game only.
// The bags grow with the shop: an evening in the restaurant earns ten times what the stall does,
// so a bag there costs more and holds more coins.
export const BAG = {
  from: 'hawker-7',
  ticket: 'bagTicket',                         // a bag is opened for 福袋券 only, never for coins or 钻石
  // What a draw for coins goes by, and the coins inside a bag, by the round of ten levels the player has come to (collection.js drawPrice).
  prices: [200, 400, 800, 1000, 1500, 2000, 3000, 5000, 7000, 9000, 12000, 15000],
  odds: { coins: 50, pieces: 48, look: 2 },   // percent; look: a whole one, always 普通. Neither staff nor building materials nor shards of skills: each has a draw of its own
  mostCoins: 5,                                // of ten that are drawn together
  // the coins inside, as shares of the price: a little back most of the time, now and then the big one.
  coinSizes: [{ name: '小包', weight: 70, share: [0.2, 0.6] }, { name: '中包', weight: 25, share: [0.88, 1.28] }, { name: '大奖', weight: 5, share: [3.88, 3.88] }],
  pieces: [1, 3],                              // of a wok or of clothes, whatever the size of the shop
};
/**
 * 技能碎片 has a draw of its own, for 技能碎片券 or 钻石: loose shards of one skill that can still grow, or a whole card of it, white or green (`grade`), which
 * turns into shards because he has the skill already. About seven shards a draw.
 */
export const SHARD_DRAW = { gems: 60, ten: 540, ticket: 'shardTicket', sizes: [{ count: 5, weight: 75 }, { count: 10, grade: 0, weight: 20 }, { count: 30, grade: 1, weight: 5 }] };

/* ----------------------------------------------------------------- lesson */

// Shown in the first level with skills that is played (tutorial.js runs it).
export const LESSON = {
  from: 'hawker-5',
  key: 'skills',
  skill: 'freeze',      // only in a level this one came along to
  script: {
    flags: { keepPackets: true },     // the packet waits until the lesson has pointed at it
    after: { keepPackets: false },
    steps: [
      { id: 'freeze', text: '新本事！客人等急了，就点「冻结时间」：时间停住，你照样可以煮。现在点一下试试。', target: 'hud:skill:freeze', until: { type: 'skill', id: 'freeze' }, waitFor: { type: 'customerArrive' }, allow: { kind: 'skill', id: 'freeze' }, still: true },
      { id: 'packet', text: '上菜够快，客人会留红包！快点一下，里面可能是技能碎片。', target: 'hud:packet', until: { type: 'packetTaken' }, waitFor: { type: 'packet' }, allow: { kind: 'packet', id: 0 }, free: true, still: true },
    ],
  },
};
