// All game content as plain tables. Adding a dish means adding rows here (plus its art);
// no rule code changes. Shapes are documented in ./types.js.
//
// Theme: 头家之路. You run a Malaysian Chinese food business, from a roadside wok
// stall up to a restaurant. Currency is RM.

import * as kopitiam from './data-kopitiam.js';
import * as daichow from './data-daichow.js';
import * as restaurant from './data-restaurant.js';
import { seatBosses } from './boss.js';
import { laterLevels, venueTools } from './rounds.js';
import { STORY } from './story.js';
import { LOOK_SHOWN, ORDER_SHOWN } from '../upcoming.js';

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
// addTime: seconds an ingredient needs to settle before the cooking may begin (its picture flies about as long).
// doneWindow: seconds a finished dish survives on the fire. perfectWindow: the first
// seconds of that window, which count as a perfect ("刚刚好") serve.
export const STATIONS = {
  wok: { name: '炒镬', heat: true, addTime: 0.2, doneWindow: 6.5, perfectWindow: 1.8, cleanTime: 0.9, cookVerb: '开炒', serveVerb: '起镬' },
  ...kopitiam.STATIONS,
  ...daichow.STATIONS,
  ...restaurant.STATIONS,
};

/* ---------------------------------------------------------------- recipes */

// steps: base ingredients in the order they go in (the real cooking order, simplified).
// cook: seconds on the fire after the player commits the dish (heat stations).
// mods: what a customer may ask for. add = one extra ingredient (after all the
// steps); skip = leave a base ingredient out.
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

// patience / tip are multipliers on the level's base values. tempers: how likely one of them is in that
// temper (powers.js TEMPERS); what is left over is an ordinary customer.
export const CUSTOMER_TYPES = {
  uncle: { name: '安哥', patience: 1.0, tip: 1.0, tempers: { rush: 0.1, easy: 0.3 } },
  auntie: { name: '安娣', patience: 1.0, tip: 0.8, tempers: { rush: 0.25, easy: 0.15 } },
  office: { name: '上班族', patience: 0.95, tip: 1.4, tempers: { rush: 0.7 } },
  student: { name: '学生', patience: 1.05, tip: 0.6, tempers: { rush: 0.15, easy: 0.3 } },
  grandma: { name: '阿嬷', patience: 1.15, tip: 0.9, tempers: { picky: 0.4, easy: 0.5 } },
  rider: { name: '外卖骑手', patience: 0.95, tip: 1.1, tempers: { rush: 1 } },
  tourist: { name: '游客', patience: 1.1, tip: 1.8, tempers: { picky: 0.5, easy: 0.35 } },
  kid: { name: '小朋友', patience: 0.95, tip: 0.5, tempers: { rush: 0.5 } },
};

/* ----------------------------------------------------------------- stages */

// The second and third round (rounds.js): name, theme, dishes, stars.
const LATER = [
  ['calm', ['ckt', 'hokkien'], [50, 100, 200]],
  ['school', ['ckt', 'carrotcake'], [48, 96, 192]],
  ['rush', ['hokkien', 'ohchien'], [70, 140, 280]],
  ['wishes', ['ckt', 'ohchien'], [70, 140, 280]],
  ['family', ['hokkien', 'carrotcake'], [55, 110, 220]],
  ['tour', ['ckt', 'ohchien'], [75, 150, 300]],
  ['crowd', ['ohchien', 'hokkien'], [85, 170, 340]],
  ['wishes', ['hokkien', 'carrotcake'], [60, 120, 240]],
  ['calm', ['ckt', 'carrotcake'], [60, 120, 240]],
  ['rush', ['ckt', 'ohchien'], [95, 190, 380]],
  ['crowd', ['hokkien', 'ohchien'], [95, 190, 380]],
  ['family', ['ckt', 'hokkien'], [80, 160, 320]],
  ['wishes', ['ckt', 'carrotcake'], [75, 150, 300]],
  ['crowd', ['ohchien', 'carrotcake'], [85, 170, 340]],
  ['feast', ['ckt', 'hokkien'], [105, 210, 420]],
  ['calm', ['hokkien', 'carrotcake'], [70, 140, 280]],
  ['crowd', ['ckt', 'hokkien'], [115, 230, 460]],
  ['wishes', ['ckt', 'carrotcake'], [90, 180, 360]],
  ['rush', ['hokkien', 'ohchien'], [115, 230, 460]],
  ['family', ['ohchien', 'carrotcake'], [85, 170, 340]],
  ['tour', ['ckt', 'ohchien'], [110, 220, 440]],
  ['calm', ['hokkien', 'ohchien'], [95, 190, 380]],
  ['crowd', ['ckt', 'hokkien'], [110, 220, 440]],
  ['wishes', ['ckt', 'hokkien'], [130, 260, 520]],
  ['school', ['hokkien', 'carrotcake'], [90, 180, 360]],
  ['tour', ['ohchien', 'carrotcake'], [105, 210, 420]],
  ['rush', ['ckt', 'hokkien'], [155, 310, 620]],
  ['family', ['hokkien', 'carrotcake'], [110, 220, 440]],
  ['crowd', ['ckt', 'ohchien'], [150, 300, 600]],
  ['feast', ['ckt', 'hokkien'], [170, 340, 680]],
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
    // the first dish of the game goes into the wok from left to right
    trays: ORDER_SHOWN ? ['prawn', 'kwayteow', 'yellowmee', 'radishcake', 'oyster', 'egg', 'sprout', 'chive', 'darksoy', 'sambal'] : ['kwayteow', 'yellowmee', 'radishcake', 'prawn', 'oyster', 'egg', 'sprout', 'chive', 'darksoy', 'sambal'],
    recipes: ['ckt', 'hokkien', 'ohchien', 'carrotcake'],
    levels: [
      { id: 'hawker-1', name: '第一晚', recipes: ['ckt'], mods: [], modChance: 0, twoItems: 0,
        customers: 5, arrive: [5, 7], maxWaiting: 1, patience: 60, types: ['uncle', 'auntie'],
        stars: [10, 20, 40], tutorial: 'basics' },
      { id: 'hawker-2', name: '熟客上门', recipes: ['ckt'], mods: [], modChance: 0, twoItems: 0,
        customers: 8, arrive: [4, 6], maxWaiting: 2, patience: 40, types: ['uncle', 'auntie', 'student'],
        stars: [18, 36, 72], tutorial: 'timing' },
      { id: 'hawker-3', name: '黑黑的福建面', recipes: ['ckt', 'hokkien'], mods: [], modChance: 0, twoItems: 0,
        customers: 10, arrive: [3.4, 5], maxWaiting: 2, patience: 38, types: ['uncle', 'auntie', 'student', 'office'],
        stars: [26, 52, 104], intro: { dish: 'hokkien' } },
      { id: 'hawker-4', name: '加蛋！', recipes: ['ckt', 'hokkien'], mods: ['ckt.egg'], modChance: 0.5, twoItems: 0,
        customers: 12, arrive: [2.6, 4], maxWaiting: 3, patience: 34, types: ['uncle', 'auntie', 'student', 'office', 'kid'],
        stars: [30, 60, 120], intro: { mod: 'ckt.egg' } },
      { id: 'hawker-5', name: '两口镬', recipes: ['ckt', 'hokkien'], mods: ['ckt.egg'], modChance: 0.35, twoItems: 0,
        customers: 14, arrive: [2.6, 4], maxWaiting: 3, patience: 34, types: ['uncle', 'auntie', 'student', 'office', 'kid', 'grandma'],
        stars: [36, 72, 144], intro: { tip: '客人越来越多，一口镬快不够用了。回地图点「升级」加炉头，就能两碟一起炒。' } },
      { id: 'hawker-6', name: '蚝煎香', recipes: ['ckt', 'ohchien'], mods: ['ckt.egg'], modChance: 0.3, twoItems: 0,
        customers: 14, arrive: [2.6, 4], maxWaiting: 3, patience: 34, types: ['uncle', 'auntie', 'student', 'office', 'grandma', 'tourist'],
        stars: [40, 80, 160], intro: { dish: 'ohchien' } },
      { id: 'hawker-7', name: '辣不辣', recipes: ['ckt', 'ohchien'], mods: ['ckt.egg', 'ckt.spicy', 'ohchien.spicy'], modChance: 0.4, twoItems: 0,
        customers: 16, arrive: [2.5, 3.7], maxWaiting: 3, patience: 32, types: ['uncle', 'auntie', 'student', 'office', 'grandma', 'tourist'],
        stars: [48, 96, 192], intro: { mod: 'ckt.spicy' } },
      { id: 'hawker-8', name: '黑的还是白的', recipes: ['hokkien', 'carrotcake'], mods: ['hokkien.spicy', 'carrotcake.black'], modChance: 0.4, twoItems: 0,
        customers: 16, arrive: [2.5, 3.7], maxWaiting: 3, patience: 32, types: ['uncle', 'auntie', 'student', 'office', 'grandma', 'tourist', 'rider', 'kid'],
        stars: [42, 84, 168], intro: { dish: 'carrotcake', tip: '单子上写「要黑的」，就多下一份黑酱油。' } },
      { id: 'hawker-9', name: '夜市高峰', recipes: ['ckt', 'carrotcake'], mods: ['ckt.egg', 'ckt.spicy', 'ckt.noSprout', 'carrotcake.black', 'carrotcake.spicy'], modChance: 0.45, twoItems: 0,
        customers: 20, arrive: [2.2, 3.6], maxWaiting: 3, patience: 30, types: ['uncle', 'auntie', 'student', 'office', 'grandma', 'tourist', 'rider', 'kid'],
        stars: [50, 100, 200], intro: { mod: 'ckt.noSprout' } },
      { id: 'hawker-10', name: '一档难求', recipes: ['ckt', 'ohchien'], mods: ['ckt.egg', 'ckt.spicy', 'ckt.noSprout', 'ohchien.spicy'], modChance: 0.35, twoItems: 0,
        customers: 22, arrive: [2.3, 3.5], maxWaiting: 3, patience: 36, later: { customers: 27, arrive: [1.8, 2.8], patience: 34 }, types: ['uncle', 'auntie', 'student', 'office', 'grandma', 'tourist', 'rider', 'kid'],
        stars: [60, 120, 240], intro: { tip: '今晚客人特别多：谁等得最久，就先做谁的。' } },
    ],
  },
  kopitiam: kopitiam.STAGE,
  daichow: daichow.STAGE,
  restaurant: restaurant.STAGE,
};

STAGES.hawker.levels.push(...laterLevels('hawker', STAGES.hawker.levels, LATER));
seatBosses('hawker', STAGES.hawker.levels);

export const STAGE_ORDER = ['hawker', 'kopitiam', 'daichow', 'restaurant'];
// What comes after them is in coming.js.

/* --------------------------------------------------------------- upgrades */

// Bought with coins between levels, per stage. Each has one or more levels; `effect`
// values are merged into the level's loadout (see save.js computeLoadout):
//   slots: { wok: +1 }   extra cooking slots     holds: +1        extra 保温架 places
//   cookMul: 0.85        cooking time multiplier  doneWindowMul    burn-window multiplier
//   patienceMul, tipMul  multipliers              priceAdd: { ckt: 2 }  RM added to a dish
//   feverTime: +2        seconds added to 镬气全开  priceMul: 0.02       share added to the price of every dish
// Here stands what a tool does; how many steps it has, what they cost and from which level (`from`) each is on sale: rounds.js venueTools.
export const UPGRADES = {
  hawker: [
    // two woks do for the whole venue: the third is for whoever wants it (spare: the stars do not count on it)
    { id: 'wok', name: '加炉头', desc: '多一口镬，同时多炒一碟', levels: [{ cost: 60, effect: { slots: { wok: 1 } } }, { at: 0.625, effect: { slots: { wok: 1 } }, cost: 400, spare: true }] },
    { id: 'fire', name: '猛火炉', desc: '火更猛，炒得更快', grows: { cookMul: 0.72 } },
    { id: 'thick', name: '厚底镬', desc: '起镬慢一点也不容易烧焦', grows: { doneWindowMul: 1.63 } },
    { id: 'rack', name: '保温架', desc: '炒好的菜可以先放着等客人', levels: [{ at: 0.1, effect: { holds: 1 } }, { at: 0.5, effect: { holds: 1 } }] },
    { id: 'stools', name: '红色塑胶凳', desc: '客人有得坐，等得更久', grows: { patienceMul: 1.32 } },
    { id: 'sign', name: '霓虹招牌', desc: '档口够亮，小费更多', grows: { tipMul: 1.5 } },
    { id: 'prawns', name: '大头虾', desc: '用料升级，炒粿条和福建面卖得更贵', each: { priceAdd: { ckt: 0.3, hokkien: 0.3 } } },
    { id: 'hei', name: '镬气心得', desc: '镬气全开的时间更长', each: { feverTime: 0.5 }, steps: 6 },
  ],
  kopitiam: kopitiam.UPGRADES,
  daichow: daichow.UPGRADES,
  restaurant: restaurant.UPGRADES,
};
for (const id of STAGE_ORDER) UPGRADES[id] = venueTools(id, STAGES[id].levels, UPGRADES[id]);

// The story of each venue (story.js): every level has its name from it and a line that moves its chapter on.
export { STORY };
for (const id of STAGE_ORDER) STORY[id]?.levels.forEach(([name, story], i) => { if (STAGES[id].levels[i]) Object.assign(STAGES[id].levels[i], { name, story }); });

/* -------------------------------------------------------------- tutorials */

// Guided steps (see types.js TutorialStep). `target` is a stage anchor key, `until`
// is the sim event that completes the step ('tap' = tap anywhere).
export const TUTORIALS = {
  basics: {
    flags: { noBurn: true, noPatience: true },
    steps: [
      // three bubbles; the steps between them have the pointing hand and no words
      { id: 'prawn', text: LOOK_SHOWN ? '单子上亮着的先放：虾！点一下这盘。' : '客人的单子上，亮着的就是下一样要放的：虾。点一下写着「虾」的那一盘。', target: 'ingredient:prawn', also: 'hud:slip:0', until: { type: 'add', ingredient: 'prawn' }, allow: { kind: 'ingredient', id: 'prawn' }, waitFor: { type: 'customerArrive' } },
      { id: 'kwayteow', target: 'ingredient:kwayteow', also: 'hud:slip:0', until: { type: 'add', ingredient: 'kwayteow' }, allow: { kind: 'ingredient', id: 'kwayteow' } },
      { id: 'sprout', target: 'ingredient:sprout', also: 'hud:slip:0', until: { type: 'add', ingredient: 'sprout' }, allow: { kind: 'ingredient', id: 'sprout' } },
      { id: 'cook', text: '材料齐了！点一下镬，开炒。', target: 'slot:wok0', until: { type: 'cookStart' }, allow: { kind: 'slot', id: 'wok0' } },
      { id: 'wait', target: 'slot:wok0', until: { type: 'cookDone' }, allow: null },
      { id: 'serve', text: LOOK_SHOWN ? '刚刚好！针到绿色，点镬上菜。' : '熟了！趁圈还是绿色，点一下镬就能起镬上菜。', target: 'slot:wok0', until: { type: 'serve' }, allow: { kind: 'slot', id: 'wok0' } },
    ],
    after: { noBurn: false, noPatience: false },
  },
  // The bubble waits for the thing it talks about (`free`: the kitchen stays open meanwhile). What 镬气 does
  // the player finds out when it is full; the level with the first extra says it on its card.
  timing: {
    flags: {},
    steps: [
      { id: 'burn', text: LOOK_SHOWN ? '熟了！针在绿色里起镬最好，走到红色就快焦了。烧焦只能倒掉。' : '熟了！圈是绿色的时候起镬最好。放太久会烧焦，烧焦只能倒掉，白白浪费。', target: 'slot:wok0', until: 'tap', waitFor: { type: 'cookDone' }, free: true },
    ],
  },
  ...kopitiam.TUTORIALS,
  ...daichow.TUTORIALS,
  ...restaurant.TUTORIALS,
};
