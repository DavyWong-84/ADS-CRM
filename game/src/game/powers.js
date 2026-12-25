// Content of the trial build: skills, customer tempers, red packets, lucky bags, better
// ingredients and looks. Plain tables plus the order in which they appear; what the player
// owns lives in collection.js, how skills act during a level in sim.js.
//
// Pacing rule: the first four levels stay as they are, after that at most one of these
// things is new in a level, and there is a quiet level between two of them.

/* ----------------------------------------------------------------- skills */

// A skill is owned for good from the level it appears in. Every level gives one use of
// each; red packets and coins (`price`, before a level) give more. `values` is what it does
// at level 1, 2, ...; shards of the same skill raise its level.
export const SKILLS = {
  freeze: {
    name: '冻结时间', short: '冻结', from: 'hawker-5', price: 40, values: [6, 7, 8, 10, 12],
    line: (v) => `时间停住 ${v} 秒：客人不会等急，熟了也不会烧焦，你照样可以煮。`, gain: (v) => `${v} 秒`,
  },
  boost: {
    name: '猛火', short: '猛火', from: 'hawker-9', price: 40, values: [6, 7, 8, 10, 12],
    line: (v) => `${v} 秒内火力全开，煮什么都快 3 倍。`, gain: (v) => `${v} 秒`,
  },
  tea: {
    name: '凉茶', short: '凉茶', from: 'kopitiam-5', price: 50, values: [0.4, 0.55, 0.7, 0.85, 1],
    line: (v) => `请每位客人喝一杯，耐心回 ${Math.round(v * 100)}%。`, gain: (v) => `回 ${Math.round(v * 100)}%`,
  },
  double: {
    name: '双倍红包', short: '双倍', from: 'kopitiam-7', price: 60, values: [6, 7, 8, 10, 12],
    line: (v) => `${v} 秒内端上的菜，菜钱和小费都算两倍；点红包拿到的钱也两倍。`, gain: (v) => `${v} 秒`,
  },
  helper: {
    name: '帮手', short: '帮手', from: 'daichow-3', price: 50, values: [1, 2, 3],
    line: (v) => `帮手替你下料，把最急的 ${v} 份做好放上火。`, gain: (v) => `${v} 份`,
  },
};
export const SKILL_ORDER = ['freeze', 'boost', 'tea', 'double', 'helper'];
export const SHARDS_FOR_LEVEL = [3, 6, 10, 16];   // shards to go from level 1 to 2, 2 to 3, ...
export const BOOST_COOK_MUL = 1 / 3;
export const MAX_EXTRA_USES = 2;                  // of one skill, bought before one level

/* ---------------------------------------------------------------- tempers */

// Difficulty by the kind of customer. Which customers have a temper follows from their type.
export const TEMPERS = {
  rush: {
    name: '赶时间', from: 'hawker-7', types: ['office', 'rider'], patienceMul: 0.85, packetPatience: 0.4,
    line: '等得比别人短。趁他还没急就上菜，一定会留红包！',
  },
  picky: {
    name: '嘴刁', from: 'kopitiam-9', types: ['tourist', 'grandma'], perfectTipMul: 2,
    line: '火候「刚刚好」，小费两倍；不够准，一分小费都没有。',
  },
};

/* ------------------------------------------- talking to the customers */

// A tap on a waiting customer: the 头家 calls out, the customer waits a little longer. Once each.
export const GREET = {
  from: 'hawker-8', patience: 0.15, callAt: 0.55,
  name: '打招呼', line: '点一下客人，喊一声「马上来！」，他就肯多等一下。每位客人只能一次。',
  calls: ['马上来！', '就快好了！', '坐先，坐先！', '帮你做快快！'],
  replies: { uncle: '慢慢来～', auntie: '要快手一点哦', office: '拜托，赶时间', student: '好的头家！', grandma: '阿嫲等你', rider: '快快快！', tourist: 'OK，谢谢！', kid: '好香哦！' },
};

// Regulars come back in every venue, the same person each time. Once they know the 头家 well
// enough they only say 老样子, and the player has to remember what that is. Asking (a tap)
// or a long wait gives it away, without harm but also without the big red packet.
export const REGULARS = {
  from: 'kopitiam-3', perLevel: 2, knowsAt: 2, maxHearts: 5, tellAt: 0.45, packetTimes: 2,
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

// A customer who is served while still in a good mood may leave one on the counter.
export const PACKET = {
  from: 'hawker-5',
  minPatience: 0.5, chance: 0.28, perfectBonus: 0.14,
  every: 4,               // at the latest every 4th customer who qualifies leaves one
  perLevel: 5, seconds: 9,
  billShare: 0.5,         // a packet with money holds this share of the bill
  // what is inside, by weight; a kind that is not open yet is left out
  inside: { use: 30, shards: 32, card: 24, money: 14 },
  shards: [1, 2],
};

/* ------------------------------------------------- better ingredients */

export const CRAFT_FROM = 'hawker-10';
// Three cards of an ingredient make it 上等, six more 极品. Every dish made with it then
// costs that share more (the shares of a dish's ingredients add up).
export const GRADES = [
  { name: '普通', need: 0, share: 0 },
  { name: '上等', need: 3, share: 0.1 },
  { name: '极品', need: 6, share: 0.25 },
];

/* ------------------------------------------------------------------ looks */

export const LOOKS = {
  // `rarity` 1 普通, 2 稀有, 3 传说. `effect` joins the loadout like an upgrade.
  iron: { slot: 'wok', name: '老铁镬', rarity: 0, line: '一开档就跟着你的镬。', effect: {} },
  enamel: { slot: 'wok', name: '红珐琅镬', rarity: 1, line: '熟了之后，多一成时间才烧焦。', effect: { doneWindowMul: 1.1 } },
  porcelain: { slot: 'wok', name: '青花镬', rarity: 2, line: '小费多 8%。', effect: { tipMul: 1.08 } },
  gold: { slot: 'wok', name: '黄金镬', rarity: 3, line: '小费多 15%。', effect: { tipMul: 1.15 } },
  singlet: { slot: 'outfit', name: '白背心', rarity: 0, line: '头家的老行头，凉快。', effect: {} },
  apron: { slot: 'outfit', name: '红围裙', rarity: 1, line: '客人多等 5%。', effect: { patienceMul: 1.05 } },
  batik: { slot: 'outfit', name: '峇迪衫', rarity: 2, line: '客人多等 8%。', effect: { patienceMul: 1.08 } },
  fortune: { slot: 'outfit', name: '财神装', rarity: 3, line: '客人多等 12%。', effect: { patienceMul: 1.12 } },
};
export const LOOK_SLOTS = { wok: { name: '镬', start: 'iron' }, outfit: { name: '头家的衣服', start: 'singlet' } };
export const RARITY_NAMES = ['', '普通', '稀有', '传说'];

/* ------------------------------------------------------------- lucky bags */

// Bought with the coins of the game only. The odds are shown to the player as they are here.
export const BAG = {
  from: 'hawker-6',
  price: 80, five: 360,
  odds: { shards: 50, card: 38, look: 12 },   // percent
  shards: [2, 4], cards: [1, 2],
  rarityWeights: { 1: 60, 2: 30, 3: 10 },
  lookEvery: 10,                               // at the latest the 10th bag holds a look
  shardsForDouble: 4, sameCard: 0.7,                          // a look the player already has becomes shards
};

/* ---------------------------------------------------------------- targets */

// With skills and better ingredients a level earns more, so the star targets go up with
// them. Worked out with the test players (tools/simtest.cjs --trial --suggest).
export const TARGETS = {
  'hawker-5': [103, 154, 172], 'hawker-6': [118, 173, 193],
  'hawker-7': [154, 228, 257], 'hawker-8': [148, 210, 234],
  'hawker-9': [187, 264, 301], 'hawker-10': [283, 403, 478],
  'kopitiam-1': [20, 31, 35], 'kopitiam-2': [36, 53, 59],
  'kopitiam-3': [45, 70, 78], 'kopitiam-4': [53, 77, 86],
  'kopitiam-5': [63, 86, 96], 'kopitiam-6': [86, 119, 133],
  'kopitiam-7': [98, 148, 165], 'kopitiam-8': [144, 217, 253],
  'kopitiam-9': [180, 251, 279], 'kopitiam-10': [230, 330, 385],
  'daichow-1': [85, 141, 157], 'daichow-2': [151, 248, 276],
  'daichow-3': [193, 313, 348], 'daichow-4': [234, 402, 479],
  'daichow-5': [300, 503, 564], 'daichow-6': [407, 656, 729],
  'daichow-7': [450, 693, 770], 'daichow-8': [570, 843, 937],
  'daichow-9': [645, 895, 995], 'daichow-10': [791, 1184, 1577],
  'restaurant-1': [266, 412, 458], 'restaurant-2': [398, 667, 742],
  'restaurant-3': [467, 783, 870], 'restaurant-4': [531, 806, 896],
  'restaurant-5': [649, 1072, 1245], 'restaurant-6': [771, 1220, 1443],
  'restaurant-7': [989, 1519, 1726], 'restaurant-8': [1192, 1804, 2136],
  'restaurant-9': [1466, 2145, 2812], 'restaurant-10': [1668, 2540, 3384],
};

/* ----------------------------------------------------------------- lesson */

// Shown the first time a level with skills is played (tutorial.js runs it).
export const LESSON = {
  level: 'hawker-5',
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
