// Stage 4: 酒楼 (the banquet restaurant). Same table shapes as data.js, which merges these in.
//
// The top of the ladder: 一锅端酒楼, red pillars and round tables. One wok only, because the
// head chef now runs four different stations at once:
//   wok      fast, needs watching (butter prawns, kam heong crab)
//   roaster  one spit, slow, and it burns: the station everything queues for
//   steamer  slow and forgiving (the bamboo steamer of stage 3)
//   platter  cold: yee sang is arranged and handed out, nothing cooks
// No level sells more than two roast dishes among five or six, or the single spit could
// never keep up.
import { seatBosses } from './boss.js';
import { laterLevels } from './rounds.js';
import { doublesAt } from './balance.js';

export const INGREDIENTS = {
  // tag: see data.js. These take the colour of what they lie in (art/restoraw.js): the duck's blue
  // basin, the salmon's teal plate, the crackers' black lacquer, the vegetables' purple basket.
  curryleaf: { name: '咖喱叶', tag: '#2E7D1F' },
  crab: { name: '肉蟹', tag: '#5A606A' },
  kamheong: { name: '甘香酱', tag: '#7A3F12' },
  duck: { name: '光鸭', tag: '#1B6BD6' },
  porkstrip: { name: '梅头肉', tag: '#C21A2C' },
  glaze: { name: '麦芽糖', tag: '#F49E12' },
  buns: { name: '寿桃包', tag: '#E04A9C' },
  veg: { name: '彩丝', tag: '#7440C4' },
  salmon: { name: '鱼生', tag: '#0A9396' },
  crackers: { name: '薄脆', tag: '#2A2028' },
  // 'butter' is shared with stage 2, 'prawn' with stage 1
};

export const STATIONS = {
  roaster: { name: '烧腊炉', heat: true, addTime: 0.45, doneWindow: 8, perfectWindow: 2.4, cleanTime: 0.9, cookVerb: '开烤', serveVerb: '斩件', burnText: '烤焦了！' },
  platter: { name: '冷盘台', heat: false, addTime: 0.4, cleanTime: 0, cookVerb: '', serveVerb: '上桌' },
  // 'wok' is shared with stage 1, 'steamer' with stage 3
};

export const RECIPES = {
  butterprawn: {
    name: '奶油虾', latin: 'Butter Prawns', station: 'wok', price: 22, cook: 3.2,
    steps: ['butter', 'prawn', 'curryleaf'],
    mods: { noleaf: { label: '不要咖喱叶', skip: 'curryleaf', price: 0 } },
  },
  kamheongcrab: {
    name: '甘香蟹', latin: 'Kam Heong Crab', station: 'wok', price: 38, cook: 4.2,
    steps: ['crab', 'kamheong'],
    mods: {},
  },
  roastduck: {
    name: '烧鸭', latin: 'Roast Duck', station: 'roaster', price: 30, cook: 6.5,
    steps: ['duck', 'glaze'],
    mods: {},
  },
  bbqpork: {
    name: '蜜汁叉烧', latin: 'Char Siew', station: 'roaster', price: 24, cook: 5,
    steps: ['porkstrip', 'glaze'],
    mods: {},
  },
  roastcombo: {
    name: '烧味双拼', latin: 'Roast Duck & Char Siew', station: 'roaster', price: 44, cook: 7,
    steps: ['duck', 'porkstrip', 'glaze'],
    mods: {},
  },
  peachbuns: {
    name: '寿桃包', latin: 'Longevity Peach Buns', station: 'steamer', price: 16, cook: 6,
    steps: ['buns'],
    mods: {},
  },
  yeesang: {
    name: '捞生', latin: 'Yee Sang', station: 'platter', price: 36,
    steps: ['veg', 'salmon', 'crackers'],
    mods: { nosalmon: { label: '不要鱼生', skip: 'salmon', price: -6 } },
  },
};

const EVERYONE = ['uncle', 'auntie', 'grandma', 'office', 'student', 'kid', 'tourist', 'rider'];
const BANQUET = ['uncle', 'auntie', 'grandma', 'office', 'tourist', 'kid'];
const MODS = ['butterprawn.noleaf', 'yeesang.nosalmon'];

// The second and third round (rounds.js): name, theme, dishes, stars.
const LATER = [
  ['calm', ['butterprawn', 'yeesang', 'peachbuns'], [270, 540, 1080]],
  ['school', ['peachbuns', 'bbqpork', 'butterprawn'], [280, 560, 1120]],
  ['rush', ['butterprawn', 'roastduck', 'yeesang'], [600, 1200, 2400]],
  ['wishes', ['yeesang', 'peachbuns', 'kamheongcrab'], [440, 880, 1760]],
  ['family', ['butterprawn', 'roastduck', 'peachbuns', 'yeesang'], [300, 600, 1200]],
  ['crowd', ['yeesang', 'roastcombo', 'peachbuns'], [550, 1100, 2200]],
  ['tour', ['kamheongcrab', 'yeesang', 'roastduck'], [600, 1200, 2400]],
  ['crowd', ['roastduck', 'bbqpork', 'butterprawn'], [500, 1000, 2000]],
  ['family', ['peachbuns', 'kamheongcrab', 'bbqpork'], [420, 840, 1680]],
  ['rush', ['roastcombo', 'butterprawn', 'yeesang'], [750, 1500, 3000]],
  ['calm', ['roastduck', 'peachbuns', 'yeesang'], [340, 680, 1360]],
  ['wishes', ['kamheongcrab', 'butterprawn', 'bbqpork'], [525, 1050, 2100]],
  ['school', ['peachbuns', 'yeesang', 'roastduck'], [360, 720, 1440]],
  ['family', ['roastcombo', 'kamheongcrab', 'peachbuns', 'butterprawn'], [490, 980, 1960]],
  ['tour', ['yeesang', 'butterprawn', 'roastcombo'], [550, 1100, 2200]],
  ['wishes', ['kamheongcrab', 'roastduck', 'yeesang'], [650, 1300, 2600]],
  ['crowd', ['butterprawn', 'peachbuns', 'roastcombo', 'yeesang'], [575, 1150, 2300]],
  ['calm', ['bbqpork', 'kamheongcrab', 'yeesang'], [470, 940, 1880]],
  ['rush', ['butterprawn', 'roastduck', 'peachbuns', 'yeesang'], [625, 1250, 2500]],
  ['feast', ['kamheongcrab', 'yeesang', 'roastcombo', 'peachbuns'], [625, 1250, 2500]],
  ['calm', ['butterprawn', 'yeesang', 'peachbuns'], [330, 660, 1320]],
  ['crowd', ['roastduck', 'bbqpork', 'roastcombo'], [575, 1150, 2300]],
  ['rush', ['butterprawn', 'roastduck', 'yeesang'], [675, 1350, 2700]],
  ['wishes', ['butterprawn', 'yeesang', 'bbqpork'], [480, 960, 1920]],
  ['family', ['peachbuns', 'roastduck', 'kamheongcrab', 'butterprawn'], [470, 940, 1880]],
  ['tour', ['butterprawn', 'yeesang', 'roastduck', 'kamheongcrab'], [600, 1200, 2400]],
  ['crowd', ['bbqpork', 'butterprawn', 'peachbuns'], [500, 1000, 2000]],
  ['school', ['yeesang', 'peachbuns', 'roastduck'], [410, 820, 1640]],
  ['crowd', ['yeesang', 'peachbuns', 'bbqpork'], [525, 1050, 2100]],
  ['calm', ['kamheongcrab', 'roastduck', 'peachbuns'], [440, 880, 1760]],
  ['rush', ['butterprawn', 'roastduck', 'bbqpork', 'peachbuns'], [575, 1150, 2300]],
  ['wishes', ['kamheongcrab', 'butterprawn', 'peachbuns'], [480, 960, 1920]],
  ['family', ['roastduck', 'peachbuns', 'yeesang', 'kamheongcrab'], [480, 960, 1920]],
  ['tour', ['butterprawn', 'kamheongcrab', 'bbqpork'], [550, 1100, 2200]],
  ['crowd', ['butterprawn', 'kamheongcrab', 'yeesang', 'roastduck'], [525, 1050, 2100]],
  ['family', ['bbqpork', 'peachbuns', 'butterprawn', 'yeesang'], [400, 800, 1600]],
  ['calm', ['roastcombo', 'yeesang', 'butterprawn'], [500, 1000, 2000]],
  ['crowd', ['peachbuns', 'roastduck', 'kamheongcrab'], [700, 1400, 2800]],
  ['rush', ['butterprawn', 'yeesang', 'bbqpork', 'peachbuns'], [675, 1350, 2700]],
  ['wishes', ['yeesang', 'peachbuns', 'roastcombo'], [600, 1200, 2400]],
  ['school', ['butterprawn', 'bbqpork', 'peachbuns'], [350, 700, 1400]],
  ['tour', ['kamheongcrab', 'yeesang', 'roastcombo'], [750, 1500, 3000]],
  ['family', ['yeesang', 'kamheongcrab', 'roastcombo', 'peachbuns'], [600, 1200, 2400]],
  ['crowd', ['yeesang', 'butterprawn', 'roastduck', 'peachbuns'], [600, 1200, 2400]],
  ['rush', ['roastcombo', 'kamheongcrab', 'yeesang'], [1050, 2100, 4200]],
  ['school', ['yeesang', 'bbqpork', 'peachbuns', 'butterprawn'], [420, 840, 1680]],
  ['wishes', ['butterprawn', 'kamheongcrab', 'roastduck', 'yeesang'], [650, 1300, 2600]],
  ['calm', ['bbqpork', 'yeesang', 'peachbuns'], [380, 760, 1520]],
  ['family', ['roastcombo', 'butterprawn', 'peachbuns', 'kamheongcrab'], [600, 1200, 2400]],
  ['feast', ['butterprawn', 'yeesang', 'kamheongcrab', 'roastcombo'], [725, 1450, 2900]],
  ['calm', ['butterprawn', 'yeesang', 'roastduck', 'peachbuns'], [400, 800, 1600]],
  ['crowd', ['kamheongcrab', 'butterprawn', 'yeesang'], [700, 1400, 2800]],
  ['rush', ['bbqpork', 'roastduck', 'roastcombo', 'peachbuns'], [575, 1150, 2300]],
  ['wishes', ['butterprawn', 'yeesang', 'roastcombo', 'kamheongcrab'], [725, 1450, 2900]],
  ['family', ['butterprawn', 'yeesang', 'bbqpork', 'peachbuns'], [460, 920, 1840]],
  ['tour', ['butterprawn', 'yeesang', 'kamheongcrab', 'roastcombo'], [725, 1450, 2900]],
  ['calm', ['roastduck', 'yeesang', 'butterprawn', 'peachbuns'], [430, 860, 1720]],
  ['school', ['peachbuns', 'butterprawn', 'roastduck'], [430, 860, 1720]],
  ['crowd', ['bbqpork', 'yeesang', 'butterprawn', 'peachbuns'], [600, 1200, 2400]],
  ['rush', ['roastcombo', 'butterprawn', 'peachbuns', 'yeesang'], [825, 1650, 3300]],
  ['tour', ['kamheongcrab', 'roastduck', 'butterprawn', 'yeesang'], [675, 1350, 2700]],
  ['family', ['yeesang', 'peachbuns', 'bbqpork', 'kamheongcrab'], [525, 1050, 2100]],
  ['crowd', ['kamheongcrab', 'butterprawn', 'roastcombo'], [900, 1800, 3600]],
  ['wishes', ['roastduck', 'peachbuns', 'yeesang', 'butterprawn'], [575, 1150, 2300]],
  ['tour', ['yeesang', 'roastcombo', 'kamheongcrab', 'peachbuns'], [550, 1100, 2200]],
  ['crowd', ['yeesang', 'roastduck', 'kamheongcrab', 'peachbuns'], [775, 1550, 3100]],
  ['calm', ['roastduck', 'kamheongcrab', 'peachbuns', 'butterprawn'], [500, 1000, 2000]],
  ['school', ['butterprawn', 'yeesang', 'bbqpork', 'peachbuns'], [450, 900, 1800]],
  ['rush', ['bbqpork', 'roastduck', 'butterprawn', 'peachbuns'], [675, 1350, 2700]],
  ['tour', ['butterprawn', 'yeesang', 'roastcombo', 'peachbuns'], [650, 1300, 2600]],
  ['family', ['yeesang', 'bbqpork', 'kamheongcrab', 'butterprawn'], [575, 1150, 2300]],
  ['wishes', ['kamheongcrab', 'yeesang', 'butterprawn', 'roastduck'], [725, 1450, 2900]],
  ['crowd', ['yeesang', 'roastcombo', 'butterprawn', 'kamheongcrab'], [950, 1900, 3800]],
  ['calm', ['peachbuns', 'bbqpork', 'yeesang', 'butterprawn'], [440, 880, 1760]],
  ['school', ['butterprawn', 'peachbuns', 'yeesang', 'roastduck'], [470, 940, 1880]],
  ['wishes', ['roastcombo', 'kamheongcrab', 'yeesang', 'butterprawn'], [800, 1600, 3200]],
  ['rush', ['kamheongcrab', 'butterprawn', 'roastduck', 'peachbuns'], [875, 1750, 3500]],
  ['crowd', ['roastduck', 'yeesang', 'kamheongcrab', 'butterprawn'], [900, 1800, 3600]],
  ['family', ['butterprawn', 'yeesang', 'kamheongcrab', 'roastcombo'], [725, 1450, 2900]],
  ['feast', ['butterprawn', 'yeesang', 'kamheongcrab', 'roastcombo'], [875, 1750, 3500]],
];

// `stars` are measured with tools/simtest.cjs.
export const STAGE = {
  name: '酒楼', sub: '宴席大菜 · 金玉满堂', style: 'hall', sign: '一锅端酒楼', set: 'restaurant',
  unlock: { stage: 'daichow' },
  counterSlots: 3,
  baseHolds: 1,
  stations: [{ type: 'wok', base: 1, max: 1 }, { type: 'roaster', base: 1, max: 1 }, { type: 'steamer', base: 1, max: 1 }, { type: 'platter', base: 1, max: 1 }],
  trayCols: 6,
  nameTags: true,   // see STAGES.hawker in data.js
  // far row: what the wok uses, then the buns beside the steamer; near row: the roaster's
  // three, then the platter's three
  trays: ['butter', 'prawn', 'curryleaf', 'crab', 'kamheong', 'buns', 'duck', 'porkstrip', 'glaze', 'veg', 'salmon', 'crackers'],
  recipes: ['butterprawn', 'yeesang', 'roastduck', 'peachbuns', 'bbqpork', 'kamheongcrab', 'roastcombo'],
  levels: [
    { id: 'restaurant-1', name: '酒楼开张', recipes: ['butterprawn', 'yeesang'], mods: [], modChance: 0, twoItems: doublesAt(4),
      customers: 10, arrive: [3.1, 4.5], maxWaiting: 3, patience: 44, types: BANQUET,
      stars: [105, 210, 420], tutorial: 'platter', intro: { dish: 'yeesang' } },
    { id: 'restaurant-2', name: '明炉烧鸭', recipes: ['butterprawn', 'yeesang', 'roastduck'], mods: [], modChance: 0, twoItems: doublesAt(4),
      customers: 13, arrive: [2.8, 4.1], maxWaiting: 3, patience: 46, types: BANQUET,
      stars: [185, 370, 740], tutorial: 'roaster', intro: { dish: 'roastduck' } },
    { id: 'restaurant-3', name: '寿桃包', recipes: ['butterprawn', 'yeesang', 'roastduck', 'peachbuns'], mods: [], modChance: 0, twoItems: doublesAt(4),
      customers: 15, arrive: [2.6, 3.8], maxWaiting: 3, patience: 46, types: BANQUET,
      stars: [180, 360, 720], intro: { dish: 'peachbuns' } },
    { id: 'restaurant-4', name: '蜜汁叉烧', recipes: ['butterprawn', 'yeesang', 'peachbuns', 'bbqpork'], mods: [], modChance: 0, twoItems: doublesAt(4),
      customers: 18, arrive: [2.5, 3.7], maxWaiting: 3, patience: 44, types: EVERYONE,
      stars: [210, 420, 840], intro: { dish: 'bbqpork' } },
    { id: 'restaurant-5', name: '客人有要求', recipes: ['butterprawn', 'yeesang', 'roastduck', 'bbqpork'], mods: ['butterprawn.noleaf'], modChance: 0.45, twoItems: doublesAt(4),
      customers: 19, arrive: [2.5, 3.7], maxWaiting: 3, patience: 44, types: EVERYONE,
      stars: [260, 520, 1040], intro: { mod: 'butterprawn.noleaf' } },
    { id: 'restaurant-6', name: '甘香蟹', recipes: ['butterprawn', 'kamheongcrab', 'yeesang', 'peachbuns'], mods: ['butterprawn.noleaf'], modChance: 0.4, twoItems: doublesAt(4),
      customers: 19, arrive: [2.2, 3.4], maxWaiting: 3, patience: 44, types: EVERYONE,
      stars: [250, 500, 1000], intro: { dish: 'kamheongcrab' } },
    { id: 'restaurant-7', name: '寿宴', recipes: ['kamheongcrab', 'yeesang', 'bbqpork', 'peachbuns'], mods: ['yeesang.nosalmon'], modChance: 0.4, twoItems: doublesAt(4),
      customers: 23, arrive: [2.1, 3.1], maxWaiting: 3, patience: 42, types: EVERYONE,
      stars: [310, 620, 1240], intro: { mod: 'yeesang.nosalmon' } },
    { id: 'restaurant-8', name: '烧味双拼', recipes: ['butterprawn', 'yeesang', 'roastcombo', 'peachbuns'], mods: ['butterprawn.noleaf', 'yeesang.nosalmon'], modChance: 0.45, twoItems: doublesAt(4),
      customers: 24, arrive: [2, 3], maxWaiting: 3, patience: 38, types: EVERYONE,
      stars: [330, 660, 1320], intro: { dish: 'roastcombo' } },
    { id: 'restaurant-9', name: '喜宴', recipes: ['butterprawn', 'kamheongcrab', 'roastduck', 'peachbuns'], mods: ['butterprawn.noleaf'], modChance: 0.5, twoItems: doublesAt(4),
      customers: 28, arrive: [1.7, 2.6], maxWaiting: 3, patience: 36, types: EVERYONE,
      stars: [430, 860, 1720] },
    { id: 'restaurant-10', name: '金玉满堂', recipes: ['kamheongcrab', 'yeesang', 'roastcombo', 'peachbuns'], mods: ['yeesang.nosalmon'], modChance: 0.5, twoItems: doublesAt(4),
      customers: 34, arrive: [1.5, 2.4], maxWaiting: 3, patience: 34, types: EVERYONE,
      stars: [625, 1250, 2500] },
  ],
};

STAGE.levels.push(...laterLevels('restaurant', STAGE.levels, LATER));
seatBosses('restaurant', STAGE.levels);

export const UPGRADES = [
  { id: 'fire', name: '猛火炉头', desc: '火力更猛，炒、烤、蒸都更快', levels: [{ cost: 520, effect: { cookMul: 0.85 } }, { cost: 1500, effect: { cookMul: 0.85 } }] },
  { id: 'steady', name: '恒温炉', desc: '做好以后慢一点拿也不容易过火', levels: [{ cost: 420, effect: { doneWindowMul: 1.3 } }, { cost: 1250, effect: { doneWindowMul: 1.25 } }] },
  { id: 'rack', name: '保温架', desc: '做好的菜可以先放着等客人', levels: [{ cost: 380, effect: { holds: 1 } }, { cost: 840, effect: { holds: 1 } }] },
  { id: 'carpet', name: '红地毯', desc: '客人坐得体面，等得更久', levels: [{ cost: 300, effect: { patienceMul: 1.15 } }, { cost: 900, effect: { patienceMul: 1.15 } }] },
  { id: 'window', name: '明炉烧腊窗', desc: '烧味挂出来卖相好：烧鸭、叉烧各加 RM5，双拼加 RM8', levels: [{ cost: 900, effect: { priceAdd: { roastduck: 5, bbqpork: 5, roastcombo: 8 } } }] },
  { id: 'tank', name: '活海鲜池', desc: '海鲜现捞：甘香蟹加 RM8，奶油虾加 RM4', levels: [{ cost: 1000, effect: { priceAdd: { kamheongcrab: 8, butterprawn: 4 } } }] },
  { id: 'lantern', name: '大红宫灯', desc: '场面够气派，小费更多', levels: [{ cost: 720, effect: { tipMul: 1.25 } }, { cost: 1700, effect: { tipMul: 1.2 } }] },
  { id: 'hei', name: '镬气心得', desc: '镬气全开的时间更长', levels: [{ cost: 1500, effect: { feverTime: 5 } }] },
];

export const TUTORIALS = {
  platter: {
    flags: {},
    steps: [
      { id: 'platter', text: '酒楼开张啦！捞生是冷盘，不用开火：彩丝、鱼生、薄脆依次摆上去，点一下冷盘台就上桌。', target: 'slot:platter0', until: 'tap', waitFor: { type: 'customerArrive' } },
      { id: 'wok', text: '奶油虾还是用镬炒。单子上亮着的，就是下一样要放的：先牛油，再虾，最后咖喱叶。', target: 'slot:wok0', until: 'tap' },
    ],
  },
  roaster: {
    flags: {},
    steps: [
      { id: 'roaster', text: '新菜：烧鸭。光鸭上叉、刷上麦芽糖，点一下烧腊炉开烤。它烤得慢，客人一点就先烤上；烤好要快点拿，放久会烤焦。', target: 'slot:roaster0', until: 'tap', waitFor: { type: 'customerArrive' } },
    ],
  },
};
