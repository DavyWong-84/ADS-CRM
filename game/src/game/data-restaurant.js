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
import { laterLevels } from './rounds.js';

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
  ['午间小宴', 'calm', ['butterprawn', 'yeesang', 'peachbuns'], [250, 500, 1000]],
  ['烧味日', 'crowd', ['roastduck', 'bbqpork', 'roastcombo'], [440, 880, 1760]],
  ['商务饭局', 'rush', ['butterprawn', 'roastduck', 'yeesang'], [550, 1100, 2200]],
  ['不要咖喱叶', 'wishes', ['butterprawn', 'yeesang', 'bbqpork'], [440, 880, 1760]],
  ['阿嫲八十大寿', 'family', ['peachbuns', 'roastduck', 'kamheongcrab', 'butterprawn'], [420, 840, 1680]],
  ['海外亲戚', 'tour', ['butterprawn', 'yeesang', 'roastduck', 'kamheongcrab'], [525, 1050, 2100]],
  ['捞起！捞起！', 'crowd', ['yeesang', 'peachbuns', 'bbqpork'], [500, 1000, 2000]],
  ['外烩赶场', 'rush', ['butterprawn', 'roastduck', 'bbqpork', 'peachbuns'], [525, 1050, 2100]],
  ['双喜临门', 'family', ['yeesang', 'kamheongcrab', 'roastcombo', 'peachbuns'], [575, 1150, 2300]],
  ['三十围', 'feast', ['butterprawn', 'yeesang', 'kamheongcrab', 'roastcombo'], [750, 1500, 3000]],
  ['贵客试菜', 'calm', ['butterprawn', 'yeesang', 'roastduck', 'peachbuns'], [410, 820, 1640]],
  ['蟹肥时节', 'crowd', ['kamheongcrab', 'butterprawn', 'yeesang'], [700, 1400, 2800]],
  ['午市赶饭', 'rush', ['bbqpork', 'roastduck', 'roastcombo', 'peachbuns'], [550, 1100, 2200]],
  ['各有忌口', 'wishes', ['butterprawn', 'yeesang', 'roastcombo', 'kamheongcrab'], [825, 1650, 3300]],
  ['满月酒', 'family', ['butterprawn', 'yeesang', 'bbqpork', 'peachbuns'], [500, 1000, 2000]],
  ['美食家坐满', 'tour', ['butterprawn', 'yeesang', 'kamheongcrab', 'roastcombo'], [800, 1600, 3200]],
  ['公司年夜饭', 'crowd', ['yeesang', 'roastduck', 'kamheongcrab', 'peachbuns'], [850, 1700, 3400]],
  ['谢师宴', 'school', ['butterprawn', 'yeesang', 'bbqpork', 'peachbuns'], [500, 1000, 2000]],
  ['团年饭', 'family', ['butterprawn', 'yeesang', 'kamheongcrab', 'roastcombo'], [750, 1500, 3000]],
  ['一锅端名扬全城', 'feast', ['butterprawn', 'yeesang', 'kamheongcrab', 'roastcombo'], [1075, 2150, 4300]],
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
    { id: 'restaurant-1', name: '酒楼开张', recipes: ['butterprawn', 'yeesang'], mods: [], modChance: 0, twoItems: 0.2,
      customers: 10, arrive: [3, 4.4], maxWaiting: 3, patience: 44, types: BANQUET,
      stars: [105, 210, 420], tutorial: 'platter', intro: { dish: 'yeesang' } },
    { id: 'restaurant-2', name: '明炉烧鸭', recipes: ['butterprawn', 'yeesang', 'roastduck'], mods: [], modChance: 0, twoItems: 0.3,
      customers: 12, arrive: [2.9, 4.3], maxWaiting: 3, patience: 46, types: BANQUET,
      stars: [185, 370, 740], tutorial: 'roaster', intro: { dish: 'roastduck' } },
    { id: 'restaurant-3', name: '寿桃包', recipes: ['butterprawn', 'yeesang', 'roastduck', 'peachbuns'], mods: [], modChance: 0, twoItems: 0.35,
      customers: 14, arrive: [2.8, 4.2], maxWaiting: 3, patience: 46, types: BANQUET,
      stars: [200, 400, 800], intro: { dish: 'peachbuns' } },
    { id: 'restaurant-4', name: '蜜汁叉烧', recipes: ['butterprawn', 'yeesang', 'peachbuns', 'bbqpork'], mods: [], modChance: 0, twoItems: 0.4,
      customers: 16, arrive: [2.8, 4.2], maxWaiting: 3, patience: 44, types: EVERYONE,
      stars: [220, 440, 880], intro: { dish: 'bbqpork' } },
    { id: 'restaurant-5', name: '客人有要求', recipes: ['butterprawn', 'yeesang', 'roastduck', 'bbqpork'], mods: ['butterprawn.noleaf'], modChance: 0.45, twoItems: 0.4,
      customers: 17, arrive: [2.8, 4.2], maxWaiting: 3, patience: 44, types: EVERYONE,
      stars: [280, 560, 1120], intro: { mod: 'butterprawn.noleaf' } },
    { id: 'restaurant-6', name: '甘香蟹', recipes: ['butterprawn', 'kamheongcrab', 'yeesang', 'peachbuns'], mods: ['butterprawn.noleaf'], modChance: 0.4, twoItems: 0.5,
      customers: 16, arrive: [2.7, 4.1], maxWaiting: 3, patience: 44, types: EVERYONE,
      stars: [270, 540, 1080], intro: { dish: 'kamheongcrab' } },
    { id: 'restaurant-7', name: '寿宴', recipes: ['kamheongcrab', 'yeesang', 'bbqpork', 'peachbuns'], mods: ['yeesang.nosalmon'], modChance: 0.4, twoItems: 0.55,
      customers: 18, arrive: [2.6, 3.9], maxWaiting: 3, patience: 42, types: EVERYONE,
      stars: [320, 640, 1280], intro: { mod: 'yeesang.nosalmon' } },
    { id: 'restaurant-8', name: '烧味双拼', recipes: ['butterprawn', 'yeesang', 'roastcombo', 'peachbuns'], mods: ['butterprawn.noleaf', 'yeesang.nosalmon'], modChance: 0.45, twoItems: 0.5,
      customers: 20, arrive: [2.4, 3.6], maxWaiting: 3, patience: 38, types: EVERYONE,
      stars: [360, 720, 1440], intro: { dish: 'roastcombo' } },
    { id: 'restaurant-9', name: '喜宴', recipes: ['butterprawn', 'kamheongcrab', 'roastduck', 'peachbuns'], mods: ['butterprawn.noleaf'], modChance: 0.5, twoItems: 0.6,
      customers: 22, arrive: [2.2, 3.4], maxWaiting: 3, patience: 36, types: EVERYONE,
      stars: [460, 920, 1840] },
    { id: 'restaurant-10', name: '金玉满堂', recipes: ['kamheongcrab', 'yeesang', 'roastcombo', 'peachbuns'], mods: ['yeesang.nosalmon'], modChance: 0.5, twoItems: 0.6,
      customers: 26, arrive: [2.0, 3.1], maxWaiting: 3, patience: 34, types: EVERYONE,
      stars: [675, 1350, 2700] },
  ],
};

STAGE.levels.push(...laterLevels('restaurant', STAGE.levels, LATER));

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
