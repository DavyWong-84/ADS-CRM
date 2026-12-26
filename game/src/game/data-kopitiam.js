// Stage 2: 茶室 (kopitiam). Same table shapes as data.js, which merges these in.
//
// It is the same shop all along: 一锅端, the wok stall of stage 1, has saved enough to move
// indoors and is now a coffee shop, 一锅端茶室: a charcoal toast grill, a drinks counter
// (水吧) and a soup pot. Morning trade, daylight. Three kinds of station work differently:
//   grill  cooks fast and burns fast
//   pot    cooks slowly and forgives
//   bar    does not cook at all: a drink goes out the moment it is put together
import { laterLevels } from './rounds.js';

export const INGREDIENTS = {
  // tag: see data.js. Pale food takes the colour of what it lies in (art/kopiraw.js): the blue
  // bread basket, the milk's blue tray, the pink and purple baskets, the tofu puffs' green plate.
  bread: { name: '面包', tag: '#2261D0' },
  kaya: { name: '咖椰', tag: '#748F10' },
  butter: { name: '牛油', tag: '#FFD02E' },
  kopi: { name: '咖啡', tag: '#24140C' },
  teh: { name: '茶', tag: '#0B8794' },
  milk: { name: '炼奶', tag: '#54BDF2' },
  noodle: { name: '蛋面', tag: '#D83F8C' },
  wonton: { name: '云吞', tag: '#6B3BC4' },
  charsiu: { name: '叉烧', tag: '#B8201C' },
  curry: { name: '咖喱汤', tag: '#E86C0A' },
  taupok: { name: '豆腐卜', tag: '#17693A' },
  // 'egg' is shared with stage 1
};

// burnText: what the game says when a dish is left on this station too long.
export const STATIONS = {
  grill: { name: '炭炉', heat: true, addTime: 0.4, doneWindow: 4.8, perfectWindow: 1.6, cleanTime: 0.7, cookVerb: '开烤', serveVerb: '上碟', burnText: '烤焦了！' },
  pot: { name: '汤锅', heat: true, addTime: 0.45, doneWindow: 8, perfectWindow: 2.2, cleanTime: 0.9, cookVerb: '下锅', serveVerb: '起锅', burnText: '煮烂了！' },
  bar: { name: '水吧', heat: false, addTime: 0.35, cleanTime: 0, cookVerb: '', serveVerb: '上桌' },
};

export const RECIPES = {
  toast: {
    name: '咖椰吐司', latin: 'Kaya Toast', station: 'grill', price: 4.5, cook: 2.4,
    steps: ['bread', 'kaya'],
    mods: { butter: { label: '加牛油', add: 'butter', price: 0.8 } },
  },
  eggs: {
    name: '生熟蛋', latin: 'Half-boiled Eggs', station: 'pot', price: 3.5, cook: 2.6,
    steps: ['egg'],
    mods: {},
  },
  wantan: {
    name: '云吞面', latin: 'Wantan Mee', station: 'pot', price: 8.5, cook: 3.4,
    steps: ['noodle', 'wonton', 'charsiu'],
    mods: {},
  },
  currymee: {
    name: '咖喱面', latin: 'Curry Mee', station: 'pot', price: 9.5, cook: 3.8,
    steps: ['noodle', 'curry', 'taupok'],
    mods: { charsiu: { label: '加叉烧', add: 'charsiu', price: 2 } },
  },
  kopi: {
    name: '咖啡', latin: 'Kopi', station: 'bar', price: 2.8, cook: 0,
    steps: ['kopi', 'milk'],
    mods: { o: { label: '不要奶', skip: 'milk', price: -0.3 } },
  },
  teh: {
    name: '拉茶', latin: 'Teh Tarik', station: 'bar', price: 3, cook: 0,
    steps: ['teh', 'milk'],
    mods: {},
  },
  cham: {
    name: '鸳鸯', latin: 'Cham', station: 'bar', price: 3.4, cook: 0,
    steps: ['kopi', 'teh', 'milk'],
    mods: {},
  },
};

const REGULARS = ['uncle', 'auntie', 'grandma'];
const MORNING = ['uncle', 'auntie', 'grandma', 'office', 'student'];
const EVERYONE = ['uncle', 'auntie', 'grandma', 'office', 'student', 'kid', 'tourist', 'rider'];
const ALL_MODS = ['toast.butter', 'kopi.o', 'currymee.charsiu'];

// The second and third round (rounds.js): name, theme, dishes (null: everything), stars.
const LATER = [
  ['熟面孔', 'calm', ['toast', 'kopi', 'eggs', 'teh'], [60, 120, 240]],
  ['校车到站', 'school', ['toast', 'eggs', 'teh'], [65, 130, 260]],
  ['上班前一杯', 'rush', ['toast', 'kopi', 'teh'], [120, 240, 480]],
  ['牛油多一点', 'wishes', ['toast', 'kopi', 'currymee'], [170, 340, 680]],
  ['阿嫲早餐会', 'family', null, [105, 210, 420]],
  ['老街导览', 'tour', ['kopi', 'teh', 'wantan', 'currymee'], [195, 390, 780]],
  ['十点茶歇', 'crowd', ['kopi', 'teh', 'cham', 'toast'], [115, 230, 460]],
  ['打包十份', 'rush', ['wantan', 'currymee', 'kopi'], [300, 600, 1200]],
  ['公假早市', 'crowd', null, [195, 390, 780]],
  ['坐到五脚基', 'feast', null, [230, 460, 920]],
  ['雨天热咖喱', 'calm', ['currymee', 'kopi', 'teh', 'toast'], [135, 270, 540]],
  ['考试周', 'school', ['toast', 'eggs', 'kopi', 'wantan'], [115, 230, 460]],
  ['加叉烧', 'wishes', ['currymee', 'toast', 'kopi', 'cham'], [230, 460, 920]],
  ['清晨五点半', 'rush', null, [280, 560, 1120]],
  ['星期天一家人', 'family', null, [165, 330, 660]],
  ['游客来找老味道', 'tour', null, [250, 500, 1000]],
  ['午饭一小时', 'rush', ['wantan', 'currymee', 'teh', 'cham'], [380, 760, 1520]],
  ['拉茶比赛', 'crowd', ['teh', 'cham', 'kopi', 'eggs'], [160, 320, 640]],
  ['开学第一天', 'school', null, [155, 310, 620]],
  ['整条街的早餐', 'feast', null, [320, 640, 1280]],
];

// `stars` are measured with tools/simtest.cjs.
export const STAGE = {
  name: '茶室', sub: '早市 · 炭烤吐司配咖啡', style: 'day', sign: '一锅端茶室', set: 'kopitiam',
  // opens once the player holds this many stars in the stage before it
  unlock: { stage: 'hawker' },
  counterSlots: 3,
  baseHolds: 1,
  // left to right along the cooking row
  stations: [{ type: 'grill', base: 1, max: 1 }, { type: 'bar', base: 1, max: 1 }, { type: 'pot', base: 1, max: 2 }],
  // two rows of six, far row first: toast and drinks on the left, the pot's things on the right
  trayCols: 6,
  nameTags: true,   // see data.js
  trays: ['bread', 'kaya', 'butter', 'noodle', 'wonton', 'charsiu', 'kopi', 'teh', 'milk', 'egg', 'curry', 'taupok'],
  recipes: ['toast', 'kopi', 'eggs', 'teh', 'wantan', 'currymee', 'cham'],
  levels: [
    { id: 'kopitiam-1', name: '茶室开张', recipes: ['toast'], mods: [], modChance: 0, twoItems: 0,
      customers: 6, arrive: [4.5, 6.5], maxWaiting: 2, patience: 45, types: REGULARS,
      stars: [10, 20, 40], tutorial: 'grill', intro: { dish: 'toast' } },
    { id: 'kopitiam-2', name: '来杯咖啡', recipes: ['toast', 'kopi'], mods: [], modChance: 0, twoItems: 0.3,
      customers: 9, arrive: [4, 6], maxWaiting: 2, patience: 42, types: [...REGULARS, 'office'],
      stars: [22, 44, 88], tutorial: 'bar', intro: { dish: 'kopi' } },
    { id: 'kopitiam-3', name: '咖啡乌加牛油', recipes: ['toast', 'kopi'], mods: ['toast.butter', 'kopi.o'], modChance: 0.45, twoItems: 0.35,
      customers: 11, arrive: [3.6, 5.4], maxWaiting: 3, patience: 40, types: MORNING,
      stars: [28, 56, 112], intro: { mod: 'toast.butter', tip: '单子上盖「不要奶」的咖啡就是咖啡乌：只下咖啡，别放炼奶。' } },
    { id: 'kopitiam-4', name: '生熟蛋', recipes: ['toast', 'kopi', 'eggs'], mods: ['toast.butter', 'kopi.o'], modChance: 0.35, twoItems: 0.45,
      customers: 12, arrive: [2.8, 4.2], maxWaiting: 3, patience: 40, types: MORNING,
      stars: [34, 68, 136], tutorial: 'pot', intro: { dish: 'eggs' } },
    { id: 'kopitiam-5', name: '拉茶', recipes: ['toast', 'kopi', 'eggs', 'teh'], mods: ['toast.butter', 'kopi.o'], modChance: 0.35, twoItems: 0.45,
      customers: 14, arrive: [3.2, 4.8], maxWaiting: 3, patience: 38, types: MORNING,
      stars: [42, 84, 168], intro: { dish: 'teh' } },
    { id: 'kopitiam-6', name: '云吞面', recipes: ['toast', 'kopi', 'teh', 'wantan'], mods: ['toast.butter', 'kopi.o'], modChance: 0.3, twoItems: 0.4,
      customers: 14, arrive: [3.2, 4.8], maxWaiting: 3, patience: 38, types: [...MORNING, 'kid'],
      stars: [55, 110, 220], intro: { dish: 'wantan' } },
    { id: 'kopitiam-7', name: '午市人潮', recipes: ['toast', 'kopi', 'teh', 'eggs', 'wantan'], mods: ['toast.butter', 'kopi.o'], modChance: 0.4, twoItems: 0.45,
      customers: 16, arrive: [2.8, 4.2], maxWaiting: 3, patience: 36, types: EVERYONE,
      stars: [80, 160, 320] },
    { id: 'kopitiam-8', name: '咖喱面', recipes: ['toast', 'kopi', 'teh', 'wantan', 'currymee'], mods: ALL_MODS, modChance: 0.4, twoItems: 0.45,
      customers: 18, arrive: [2.8, 4.2], maxWaiting: 3, patience: 36, types: EVERYONE,
      stars: [110, 220, 440], intro: { dish: 'currymee', tip: '单子上写「加叉烧」的咖喱面，多下一份叉烧。' } },
    { id: 'kopitiam-9', name: '鸳鸯', recipes: ['toast', 'kopi', 'eggs', 'teh', 'wantan', 'currymee', 'cham'], mods: ALL_MODS, modChance: 0.45, twoItems: 0.45,
      customers: 22, arrive: [2.4, 3.8], maxWaiting: 3, patience: 34, types: EVERYONE,
      stars: [125, 250, 500], intro: { dish: 'cham' } },
    { id: 'kopitiam-10', name: '座无虚席', recipes: ['toast', 'kopi', 'eggs', 'teh', 'wantan', 'currymee', 'cham'], mods: ALL_MODS, modChance: 0.5, twoItems: 0.5,
      customers: 26, arrive: [2.2, 3.4], maxWaiting: 3, patience: 34, types: EVERYONE,
      stars: [160, 320, 640] },
  ],
};

STAGE.levels.push(...laterLevels('kopitiam', STAGE.levels, LATER, STAGE.recipes));

export const UPGRADES = [
  { id: 'pot', name: '加汤锅', desc: '多一口汤锅，面和蛋可以一起煮', levels: [{ cost: 180, effect: { slots: { pot: 1 } } }] },
  { id: 'charcoal', name: '荔枝木炭', desc: '火力更猛，烤得快也煮得快', levels: [{ cost: 120, effect: { cookMul: 0.85 } }, { cost: 260, effect: { cookMul: 0.85 } }] },
  { id: 'mesh', name: '厚铁网', desc: '烤好煮好慢一点拿，也不容易坏', levels: [{ cost: 100, effect: { doneWindowMul: 1.3 } }, { cost: 220, effect: { doneWindowMul: 1.25 } }] },
  { id: 'rack', name: '保温架', desc: '做好的餐点可以先放着等客人', levels: [{ cost: 80, effect: { holds: 1 } }, { cost: 180, effect: { holds: 1 } }] },
  { id: 'tables', name: '云石桌椅', desc: '客人坐得舒服，等得更久', levels: [{ cost: 90, effect: { patienceMul: 1.15 } }, { cost: 200, effect: { patienceMul: 1.15 } }] },
  { id: 'fan', name: '大吊扇', desc: '店里凉快，小费更多', levels: [{ cost: 120, effect: { tipMul: 1.25 } }, { cost: 260, effect: { tipMul: 1.2 } }] },
  { id: 'beans', name: '炭烧咖啡豆', desc: '用料升级，咖啡、拉茶和鸳鸯各加 RM0.80', levels: [{ cost: 150, effect: { priceAdd: { kopi: 0.8, teh: 0.8, cham: 0.8 } } }] },
  { id: 'homekaya', name: '自家咖椰', desc: '每天现煮的咖椰，吐司加 RM1.50', levels: [{ cost: 150, effect: { priceAdd: { toast: 1.5 } } }] },
  { id: 'hei', name: '手脚麻利', desc: '镬气全开的时间更长', levels: [{ cost: 140, effect: { feverTime: 3 } }] },
];

export const TUTORIALS = {
  grill: {
    flags: {},
    steps: [
      { id: 'grill', text: '搬进茶室啦！招牌是炭烤咖椰吐司：先放面包，再抹咖椰，然后点一下炭炉开烤。', target: 'slot:grill0', until: 'tap', waitFor: { type: 'customerArrive' } },
      { id: 'fast', text: '炭火很猛：烤到金黄就要马上上碟，慢了会烤焦。', target: 'slot:grill0', until: 'tap' },
    ],
  },
  bar: {
    flags: {},
    steps: [
      { id: 'bar', text: '饮料不用煮：下咖啡，再下炼奶，点一下杯子就直接上桌。', target: 'slot:bar0', until: 'tap', waitFor: { type: 'customerArrive' } },
      { id: 'two', text: '有的客人会点两样，两样都上齐才收钱。先上其中一样，他会愿意多等一会儿。', target: null, until: 'tap' },
    ],
  },
  pot: {
    flags: {},
    steps: [
      { id: 'pot', text: '汤锅用来煮蛋和面。生熟蛋最简单：下一粒蛋，点一下汤锅，熟了就捞起。', target: 'slot:pot0', until: 'tap', waitFor: { type: 'customerArrive' } },
    ],
  },
};
