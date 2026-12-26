// All game content as plain tables. Adding a dish means adding rows here (plus its art);
// no rule code changes. Shapes are documented in ./types.js.
//
// Theme: 头家之路. You run a Malaysian Chinese food business, from a roadside wok
// stall up to a restaurant. Currency is RM.

import * as kopitiam from './data-kopitiam.js';
import * as daichow from './data-daichow.js';
import * as restaurant from './data-restaurant.js';
import { laterLevels, houseSecret } from './rounds.js';

export const CURRENCY = 'RM';

/* ------------------------------------------------------------ ingredients */

export const INGREDIENTS = {
  // tag: the colour of the ingredient's name tag, the same on its tray, on the order slip and
  // over the wok. Coloured food takes its own colour, pale food that of its basket (art/food.js).
  prawn: { name: '虾', tag: '#F2693C' },
  kwayteow: { name: '粿条', tag: '#1F7FD1' },
  sprout: { name: '豆芽', tag: '#D83F8C' },
  egg: { name: '鸡蛋', tag: '#A8652F' },
  yellowmee: { name: '大碌面', tag: '#FFC832' },
  darksoy: { name: '黑酱油', tag: '#1C1310' },
  oyster: { name: '鲜蚝', tag: '#5F7390' },
  chive: { name: '韭菜', tag: '#1F8A45' },
  radishcake: { name: '萝卜糕', tag: '#7440C4' },
  sambal: { name: '参巴辣椒', tag: '#C81E1E' },
  ...kopitiam.INGREDIENTS,
  ...daichow.INGREDIENTS,
  ...restaurant.INGREDIENTS,
};

/* --------------------------------------------------------------- stations */

// heat: food cooks after you commit it and BURNS if left too long once done.
// addTime: seconds an ingredient needs to settle before the next one goes in.
// doneWindow: seconds a finished dish survives on the fire. perfectWindow: the first
// seconds of that window, which count as a perfect ("刚刚好") serve.
export const STATIONS = {
  wok: { name: '炒镬', heat: true, addTime: 0.45, doneWindow: 6.5, perfectWindow: 1.8, cleanTime: 0.9, cookVerb: '开炒', serveVerb: '起镬' },
  ...kopitiam.STATIONS,
  ...daichow.STATIONS,
  ...restaurant.STATIONS,
};

/* ---------------------------------------------------------------- recipes */

// steps: base ingredients in the order they go in (the real cooking order, simplified).
// cook: seconds on the fire after the player commits the dish (heat stations).
// mods: what a customer may ask for. add = one extra ingredient (any time after the
// first step); skip = leave a base ingredient out.
const SPICY = { label: '加辣', add: 'sambal', price: 0.5 };

export const RECIPES = {
  ckt: {
    name: '炒粿条', latin: 'Char Kway Teow', station: 'wok', price: 8, cook: 3.0,
    steps: ['prawn', 'kwayteow', 'sprout'],
    mods: { egg: { label: '加蛋', add: 'egg', price: 1.5 }, spicy: SPICY, noSprout: { label: '不要豆芽', skip: 'sprout', price: 0 } },
  },
  hokkien: {
    name: '福建面', latin: 'Hokkien Mee', station: 'wok', price: 9, cook: 3.6,
    steps: ['prawn', 'yellowmee', 'darksoy'],
    mods: { spicy: SPICY },
  },
  ohchien: {
    name: '蚝煎', latin: 'Oh Chien', station: 'wok', price: 10, cook: 3.2,
    steps: ['egg', 'oyster', 'chive'],
    mods: { spicy: SPICY },
  },
  carrotcake: {
    name: '炒萝卜糕', latin: 'Char Koay Kak', station: 'wok', price: 7, cook: 2.8,
    steps: ['radishcake', 'egg', 'sprout'],
    mods: { black: { label: '要黑的', add: 'darksoy', price: 0.5 }, spicy: SPICY },
  },
  ...kopitiam.RECIPES,
  ...daichow.RECIPES,
  ...restaurant.RECIPES,
};

/* -------------------------------------------------------------- customers */

// patience / tip are multipliers on the level's base values.
export const CUSTOMER_TYPES = {
  uncle: { name: '安哥', patience: 1.0, tip: 1.0 },
  auntie: { name: '安娣', patience: 1.05, tip: 0.8 },
  office: { name: '上班族', patience: 0.8, tip: 1.4 },
  student: { name: '学生', patience: 1.1, tip: 0.6 },
  grandma: { name: '阿嫲', patience: 1.35, tip: 0.9 },
  rider: { name: '外卖骑手', patience: 0.65, tip: 1.1 },
  tourist: { name: '游客', patience: 1.2, tip: 1.8 },
  kid: { name: '小朋友', patience: 0.9, tip: 0.5 },
};

/* ----------------------------------------------------------------- stages */

// The second and third round (rounds.js): name, theme, dishes (null: everything), stars.
const LATER = [
  ['老地方见', 'calm', ['ckt', 'hokkien', 'ohchien'], [75, 150, 300]],
  ['学生放学', 'school', ['ckt', 'carrotcake'], [70, 140, 280]],
  ['外卖响不停', 'rush', ['ckt', 'hokkien'], [120, 240, 480]],
  ['加蛋又加辣', 'wishes', ['ckt', 'hokkien', 'ohchien'], [120, 240, 480]],
  ['一家四口', 'family', null, [100, 200, 400]],
  ['旅行巴士停下来', 'tour', ['ckt', 'ohchien', 'carrotcake'], [125, 250, 500]],
  ['蚝煎之夜', 'crowd', ['ohchien', 'ckt'], [145, 290, 580]],
  ['打烊前一波', 'rush', null, [145, 290, 580]],
  ['发薪水那天', 'crowd', null, [185, 370, 740]],
  ['排到马路对面', 'feast', null, [210, 420, 840]],
  ['街坊来捧场', 'calm', null, [120, 240, 480]],
  ['球赛散场', 'crowd', ['ckt', 'hokkien', 'carrotcake'], [200, 400, 800]],
  ['黑白都要', 'wishes', ['ckt', 'carrotcake'], [220, 440, 880]],
  ['骑手接力', 'rush', null, [330, 660, 1320]],
  ['阿嫲带孙', 'family', null, [175, 350, 700]],
  ['外地车牌', 'tour', null, [250, 500, 1000]],
  ['辣到流汗', 'wishes', null, [260, 520, 1040]],
  ['补习班下课', 'school', ['ckt', 'hokkien', 'carrotcake'], [180, 360, 720]],
  ['佳节前夕', 'crowd', null, [360, 720, 1440]],
  ['一条街最旺', 'feast', null, [380, 760, 1520]],
];

// Level fields (see types.js LevelDef). `stars` are money thresholds for 1/2/3 stars;
// they are calibrated with the test bot (tools/simtest.cjs) and written back here.
export const STAGES = {
  hawker: {
    name: '路边炒档', sub: '夜市 · 从一口镬开始', style: 'night', sign: '炒粿条',
    counterSlots: 3,
    baseHolds: 1,
    nameTags: true,   // trays carry name tags and the order slip shows one big "next ingredient"
    stations: [{ type: 'wok', base: 1, max: 3 }],
    // tray layout: two rows of five, far row first (left to right as seen by the cook)
    trays: ['kwayteow', 'yellowmee', 'radishcake', 'prawn', 'oyster', 'egg', 'sprout', 'chive', 'darksoy', 'sambal'],
    recipes: ['ckt', 'hokkien', 'ohchien', 'carrotcake'],
    levels: [
      { id: 'hawker-1', name: '第一晚', recipes: ['ckt'], mods: [], modChance: 0, twoItems: 0,
        customers: 5, arrive: [5, 7], maxWaiting: 1, patience: 60, types: ['uncle', 'auntie'],
        stars: [10, 20, 40], tutorial: 'basics' },
      { id: 'hawker-2', name: '熟客上门', recipes: ['ckt'], mods: [], modChance: 0, twoItems: 0,
        customers: 8, arrive: [4, 6], maxWaiting: 2, patience: 40, types: ['uncle', 'auntie', 'student'],
        stars: [20, 40, 80], tutorial: 'timing' },
      { id: 'hawker-3', name: '黑黑的福建面', recipes: ['ckt', 'hokkien'], mods: [], modChance: 0, twoItems: 0,
        customers: 10, arrive: [3.4, 5], maxWaiting: 2, patience: 38, types: ['uncle', 'auntie', 'student', 'office'],
        stars: [28, 56, 112], intro: { dish: 'hokkien' } },
      { id: 'hawker-4', name: '加蛋！', recipes: ['ckt', 'hokkien'], mods: ['ckt.egg'], modChance: 0.5, twoItems: 0,
        customers: 12, arrive: [2.6, 4], maxWaiting: 3, patience: 34, types: ['uncle', 'auntie', 'student', 'office', 'kid'],
        stars: [36, 72, 144], intro: { mod: 'ckt.egg' }, tutorial: 'mods' },
      { id: 'hawker-5', name: '两口镬', recipes: ['ckt', 'hokkien'], mods: ['ckt.egg'], modChance: 0.35, twoItems: 0,
        customers: 14, arrive: [2.6, 4], maxWaiting: 3, patience: 34, types: ['uncle', 'auntie', 'student', 'office', 'kid', 'grandma'],
        stars: [44, 88, 176], intro: { tip: '客人越来越多，一口镬快不够用了。到「升级」加炉头，就能两碟一起炒。' } },
      { id: 'hawker-6', name: '蚝煎香', recipes: ['ckt', 'hokkien', 'ohchien'], mods: ['ckt.egg'], modChance: 0.3, twoItems: 0,
        customers: 14, arrive: [2.6, 4], maxWaiting: 3, patience: 34, types: ['uncle', 'auntie', 'student', 'office', 'grandma', 'tourist'],
        stars: [55, 110, 220], intro: { dish: 'ohchien' } },
      { id: 'hawker-7', name: '辣不辣', recipes: ['ckt', 'hokkien', 'ohchien'], mods: ['ckt.egg', 'ckt.spicy', 'hokkien.spicy', 'ohchien.spicy'], modChance: 0.4, twoItems: 0,
        customers: 16, arrive: [2.5, 3.7], maxWaiting: 3, patience: 32, types: ['uncle', 'auntie', 'student', 'office', 'grandma', 'tourist'],
        stars: [65, 130, 260], intro: { mod: 'ckt.spicy' } },
      { id: 'hawker-8', name: '黑的还是白的', recipes: ['ckt', 'hokkien', 'ohchien', 'carrotcake'], mods: ['ckt.egg', 'ckt.spicy', 'carrotcake.black'], modChance: 0.4, twoItems: 0,
        customers: 16, arrive: [2.5, 3.7], maxWaiting: 3, patience: 32, types: ['uncle', 'auntie', 'student', 'office', 'grandma', 'tourist', 'rider', 'kid'],
        stars: [60, 120, 240], intro: { dish: 'carrotcake', tip: '单子上写「要黑的」，就多下一份黑酱油。' } },
      { id: 'hawker-9', name: '夜市高峰', recipes: ['ckt', 'hokkien', 'ohchien', 'carrotcake'], mods: ['ckt.egg', 'ckt.spicy', 'ckt.noSprout', 'hokkien.spicy', 'ohchien.spicy', 'carrotcake.black', 'carrotcake.spicy'], modChance: 0.45, twoItems: 0,
        customers: 20, arrive: [2.2, 3.6], maxWaiting: 3, patience: 30, types: ['uncle', 'auntie', 'student', 'office', 'grandma', 'tourist', 'rider', 'kid'],
        stars: [85, 170, 340], intro: { mod: 'ckt.noSprout' } },
      { id: 'hawker-10', name: '一档难求', recipes: ['ckt', 'hokkien', 'ohchien', 'carrotcake'], mods: ['ckt.egg', 'ckt.spicy', 'ckt.noSprout', 'hokkien.spicy', 'ohchien.spicy', 'carrotcake.black', 'carrotcake.spicy'], modChance: 0.5, twoItems: 0.3,
        customers: 22, arrive: [2.2, 3.4], maxWaiting: 3, patience: 34, types: ['uncle', 'auntie', 'student', 'office', 'grandma', 'tourist', 'rider', 'kid'],
        stars: [125, 250, 500], intro: { tip: '今晚有客人一次点两碟：两碟都上齐才收钱。先上其中一碟，他会愿意多等一会儿。' } },
    ],
  },
  kopitiam: kopitiam.STAGE,
  daichow: daichow.STAGE,
  restaurant: restaurant.STAGE,
};

STAGES.hawker.levels.push(...laterLevels('hawker', STAGES.hawker.levels, LATER, STAGES.hawker.recipes));

export const STAGE_ORDER = ['hawker', 'kopitiam', 'daichow', 'restaurant'];
// What comes after them is in coming.js.

/* --------------------------------------------------------------- upgrades */

// Bought with coins between levels, per stage. Each has one or more levels; `effect`
// values are merged into the level's loadout (see save.js computeLoadout):
//   slots: { wok: +1 }   extra cooking slots     holds: +1        extra 保温架 places
//   cookMul: 0.85        cooking time multiplier  doneWindowMul    burn-window multiplier
//   patienceMul, tipMul  multipliers              priceAdd: { ckt: 2 }  RM added to a dish
//   feverTime: +2        seconds added to 镬气全开  priceMul: 0.02       share added to the price of every dish
// `from`: the level it is on sale from (save.js upgradesOn).
export const UPGRADES = {
  hawker: [
    { id: 'wok', name: '加炉头', desc: '多一口镬，同时多炒一碟', levels: [{ cost: 60, effect: { slots: { wok: 1 } } }, { cost: 240, effect: { slots: { wok: 1 } } }] },
    { id: 'fire', name: '猛火炉', desc: '火更猛，炒得更快', levels: [{ cost: 80, effect: { cookMul: 0.85 } }, { cost: 200, effect: { cookMul: 0.85 } }] },
    { id: 'thick', name: '厚底镬', desc: '起镬慢一点也不容易烧焦', levels: [{ cost: 70, effect: { doneWindowMul: 1.3 } }, { cost: 170, effect: { doneWindowMul: 1.25 } }] },
    { id: 'rack', name: '保温架', desc: '炒好的菜可以先放着等客人', levels: [{ cost: 70, effect: { holds: 1 } }, { cost: 140, effect: { holds: 1 } }] },
    { id: 'stools', name: '红色塑胶凳', desc: '客人有得坐，等得更久', levels: [{ cost: 60, effect: { patienceMul: 1.15 } }, { cost: 160, effect: { patienceMul: 1.15 } }] },
    { id: 'sign', name: '霓虹招牌', desc: '档口够亮，小费更多', levels: [{ cost: 90, effect: { tipMul: 1.25 } }, { cost: 220, effect: { tipMul: 1.2 } }] },
    { id: 'prawns', name: '大头虾', desc: '用料升级，炒粿条和福建面各加 RM2', levels: [{ cost: 120, effect: { priceAdd: { ckt: 2, hokkien: 2 } } }] },
    { id: 'hei', name: '镬气心得', desc: '镬气全开的时间更长', levels: [{ cost: 110, effect: { feverTime: 3 } }] },
  ],
  kopitiam: kopitiam.UPGRADES,
  daichow: daichow.UPGRADES,
  restaurant: restaurant.UPGRADES,
};
for (const id of STAGE_ORDER) UPGRADES[id].push(houseSecret(id, STAGES[id].levels));

/* -------------------------------------------------------------- tutorials */

// Guided steps (see types.js TutorialStep). `target` is a stage anchor key, `until`
// is the sim event that completes the step ('tap' = tap anywhere).
export const TUTORIALS = {
  basics: {
    flags: { noBurn: true, noPatience: true },
    steps: [
      { id: 'hello', text: '头家，开档啦！第一位客人来了，想吃一碟炒粿条。', target: 'customer:0', until: 'tap', waitFor: { type: 'customerArrive' } },
      { id: 'prawn', text: '客人的单子上，亮着的就是下一样要放的：虾。点一下写着「虾」的那一盘。', target: 'ingredient:prawn', until: { type: 'add', ingredient: 'prawn' }, allow: { kind: 'ingredient', id: 'prawn' } },
      { id: 'kwayteow', text: '再下粿条。', target: 'ingredient:kwayteow', until: { type: 'add', ingredient: 'kwayteow' }, allow: { kind: 'ingredient', id: 'kwayteow' } },
      { id: 'sprout', text: '最后是豆芽。', target: 'ingredient:sprout', until: { type: 'add', ingredient: 'sprout' }, allow: { kind: 'ingredient', id: 'sprout' } },
      { id: 'cook', text: '材料齐了！点一下镬，开炒。', target: 'slot:wok0', until: { type: 'cookStart' }, allow: { kind: 'slot', id: 'wok0' } },
      { id: 'wait', text: '看着火候，圈转满就熟了。', target: 'slot:wok0', until: { type: 'cookDone' }, allow: null },
      { id: 'serve', text: '熟了！趁圈还是绿色，点一下镬就能起镬上菜。', target: 'slot:wok0', until: { type: 'serve' }, allow: { kind: 'slot', id: 'wok0' } },
      { id: 'paid', text: '收钱！上菜越快、起镬越准，小费越多。', target: 'hud:money', until: 'tap' },
      { id: 'go', text: '接下来靠你了。忘了菜谱？看客人的单子，亮着的就是下一样要放的。', target: null, until: 'tap' },
    ],
    after: { noBurn: false, noPatience: false },
  },
  // Both bubbles wait for the thing they talk about (`free`: the kitchen stays open meanwhile).
  timing: {
    flags: {},
    steps: [
      { id: 'burn', text: '熟了！圈是绿色的时候起镬最好。放太久会烧焦，烧焦只能倒掉，白白浪费。', target: 'slot:wok0', until: 'tap', waitFor: { type: 'cookDone' }, free: true },
      { id: 'heat', text: '起镬起得准，左上角的「镬气」会涨。涨满就会镬气全开：不会烧焦，小费加倍！', target: 'hud:heat', until: 'tap', waitFor: { type: 'heat' }, free: true },
    ],
  },
  mods: {
    flags: {},
    steps: [
      { id: 'mod', text: '有些客人会加料。单子上写「加蛋」，就在开炒之前多放一个鸡蛋。', target: 'ingredient:egg', until: 'tap', waitFor: { type: 'customerArrive' } },
    ],
  },
  ...kopitiam.TUTORIALS,
  ...daichow.TUTORIALS,
  ...restaurant.TUTORIALS,
};
