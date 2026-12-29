// Stage 2: 茶室 (kopitiam). Same table shapes as data.js, which merges these in.
//
// It is the same shop all along: 一锅端, the wok stall of stage 1, has saved enough to move
// indoors and is now a coffee shop, 一锅端茶室: a charcoal toast grill, a drinks counter
// (水吧) and a soup pot. Morning trade, daylight. Three kinds of station work differently:
//   grill  cooks fast and burns fast
//   pot    cooks slowly and forgives
//   bar    does not cook at all: a drink goes out the moment it is put together
import { seatBosses } from './boss.js';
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
  grill: { name: '炭炉', heat: true, addTime: 0.2, doneWindow: 4.8, perfectWindow: 1.6, cleanTime: 0.7, cookVerb: '开烤', serveVerb: '上碟', burnText: '烤焦了！' },
  pot: { name: '汤锅', heat: true, addTime: 0.2, doneWindow: 8, perfectWindow: 2.2, cleanTime: 0.9, cookVerb: '下锅', serveVerb: '起锅', burnText: '煮烂了！', lateText: '快烂了！' },
  bar: { name: '水吧', heat: false, addTime: 0.2, cleanTime: 0, cookVerb: '', serveVerb: '上桌' },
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

// The second and third round (rounds.js): name, theme, dishes, stars.
const LATER = [
  ['calm', ['toast', 'kopi', 'eggs'], [26, 52, 104]],
  ['wishes', ['toast', 'kopi', 'cham'], [34, 68, 136]],
  ['family', ['wantan', 'eggs', 'teh'], [40, 80, 160]],
  ['tour', ['toast', 'cham', 'wantan'], [50, 100, 200]],
  ['crowd', ['eggs', 'kopi', 'teh'], [32, 64, 128]],
  ['rush', ['toast', 'kopi', 'wantan'], [50, 100, 200]],
  ['school', ['toast', 'teh', 'eggs'], [32, 64, 128]],
  ['calm', ['toast', 'currymee', 'cham'], [50, 100, 200]],
  ['family', ['toast', 'wantan', 'kopi'], [50, 100, 200]],
  ['feast', ['toast', 'teh', 'currymee'], [55, 110, 220]],
  ['calm', ['toast', 'kopi', 'eggs'], [32, 64, 128]],
  ['school', ['toast', 'eggs', 'teh'], [34, 68, 136]],
  ['rush', ['toast', 'kopi', 'teh'], [42, 84, 168]],
  ['wishes', ['toast', 'kopi', 'currymee'], [65, 130, 260]],
  ['family', ['toast', 'eggs', 'cham'], [40, 80, 160]],
  ['tour', ['toast', 'kopi', 'wantan'], [55, 110, 220]],
  ['crowd', ['toast', 'kopi', 'cham'], [48, 96, 192]],
  ['school', ['eggs', 'cham', 'toast'], [40, 80, 160]],
  ['rush', ['wantan', 'currymee', 'kopi'], [85, 170, 340]],
  ['wishes', ['kopi', 'teh', 'toast'], [46, 92, 184]],
  ['calm', ['eggs', 'kopi', 'toast'], [38, 76, 152]],
  ['rush', ['toast', 'teh', 'wantan'], [65, 130, 260]],
  ['crowd', ['kopi', 'eggs', 'currymee'], [55, 110, 220]],
  ['rush', ['toast', 'cham', 'wantan'], [70, 140, 280]],
  ['crowd', ['eggs', 'kopi', 'wantan'], [60, 120, 240]],
  ['family', ['toast', 'eggs', 'teh'], [46, 92, 184]],
  ['wishes', ['wantan', 'toast', 'cham'], [75, 150, 300]],
  ['tour', ['toast', 'teh', 'currymee'], [75, 150, 300]],
  ['calm', ['wantan', 'kopi', 'eggs'], [50, 100, 200]],
  ['school', ['toast', 'eggs', 'cham'], [48, 96, 192]],
  ['rush', ['teh', 'toast', 'currymee'], [80, 160, 320]],
  ['family', ['eggs', 'wantan', 'kopi'], [55, 110, 220]],
  ['crowd', ['toast', 'currymee', 'cham'], [95, 190, 380]],
  ['calm', ['toast', 'teh', 'eggs'], [48, 96, 192]],
  ['feast', ['toast', 'cham', 'currymee'], [85, 170, 340]],
  ['calm', ['currymee', 'teh', 'eggs'], [60, 120, 240]],
  ['school', ['toast', 'kopi', 'wantan'], [65, 130, 260]],
  ['wishes', ['currymee', 'toast', 'kopi'], [90, 180, 360]],
  ['rush', ['toast', 'wantan', 'teh'], [90, 180, 360]],
  ['calm', ['currymee', 'kopi', 'toast'], [75, 150, 300]],
  ['family', ['currymee', 'eggs', 'cham'], [70, 140, 280]],
  ['tour', ['toast', 'kopi', 'eggs'], [60, 120, 240]],
  ['crowd', ['currymee', 'eggs', 'teh'], [85, 170, 340]],
  ['rush', ['wantan', 'currymee', 'teh'], [115, 230, 460]],
  ['crowd', ['kopi', 'cham', 'toast'], [70, 140, 280]],
  ['tour', ['toast', 'wantan', 'teh'], [90, 180, 360]],
  ['family', ['currymee', 'toast', 'eggs'], [90, 180, 360]],
  ['calm', ['wantan', 'cham', 'toast'], [80, 160, 320]],
  ['school', ['toast', 'kopi', 'currymee'], [85, 170, 340]],
  ['wishes', ['toast', 'cham', 'currymee'], [85, 170, 340]],
  ['tour', ['eggs', 'teh', 'wantan'], [75, 150, 300]],
  ['crowd', ['teh', 'cham', 'eggs'], [60, 120, 240]],
  ['rush', ['wantan', 'kopi', 'eggs'], [85, 170, 340]],
  ['wishes', ['kopi', 'teh', 'currymee'], [90, 180, 360]],
  ['school', ['toast', 'cham', 'wantan'], [80, 160, 320]],
  ['calm', ['toast', 'eggs', 'kopi'], [60, 120, 240]],
  ['family', ['wantan', 'teh', 'toast'], [95, 190, 380]],
  ['rush', ['currymee', 'wantan', 'cham'], [135, 270, 540]],
  ['tour', ['toast', 'teh', 'eggs'], [85, 170, 340]],
  ['crowd', ['currymee', 'toast', 'kopi'], [130, 260, 520]],
  ['family', ['currymee', 'eggs', 'cham'], [90, 180, 360]],
  ['wishes', ['toast', 'wantan', 'kopi'], [105, 210, 420]],
  ['calm', ['wantan', 'currymee', 'teh'], [105, 210, 420]],
  ['school', ['toast', 'teh', 'wantan'], [85, 170, 340]],
  ['feast', ['toast', 'kopi', 'currymee'], [120, 240, 480]],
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
      stars: [8, 16, 32], tutorial: 'grill', intro: { dish: 'toast' } },
    { id: 'kopitiam-2', name: '来杯咖啡', recipes: ['toast', 'kopi'], mods: [], modChance: 0, twoItems: 0,
      customers: 11, arrive: [3.3, 5], maxWaiting: 2, patience: 42, types: [...REGULARS, 'office'],
      stars: [13, 26, 52], tutorial: 'bar', intro: { dish: 'kopi' } },
    { id: 'kopitiam-3', name: '咖啡乌加牛油', recipes: ['toast', 'kopi'], mods: ['toast.butter', 'kopi.o'], modChance: 0.45, twoItems: 0,
      customers: 14, arrive: [2.9, 4.3], maxWaiting: 3, patience: 40, types: MORNING,
      stars: [16, 32, 64], intro: { mod: 'toast.butter', tip: '单子上盖「不要奶」的咖啡就是咖啡乌：只下咖啡，别放炼奶。' } },
    { id: 'kopitiam-4', name: '生熟蛋', recipes: ['toast', 'kopi', 'eggs'], mods: ['toast.butter', 'kopi.o'], modChance: 0.35, twoItems: 0,
      customers: 16, arrive: [2.1, 3.1], maxWaiting: 3, patience: 40, types: MORNING,
      stars: [19, 38, 76], tutorial: 'pot', intro: { dish: 'eggs' } },
    { id: 'kopitiam-5', name: '拉茶', recipes: ['toast', 'eggs', 'teh'], mods: ['toast.butter'], modChance: 0.35, twoItems: 0,
      customers: 19, arrive: [2.4, 3.6], maxWaiting: 3, patience: 38, types: MORNING,
      stars: [22, 44, 88], intro: { dish: 'teh' } },
    { id: 'kopitiam-6', name: '云吞面', recipes: ['toast', 'kopi', 'wantan'], mods: ['toast.butter', 'kopi.o'], modChance: 0.3, twoItems: 0,
      customers: 18, arrive: [2.5, 3.7], maxWaiting: 3, patience: 38, types: [...MORNING, 'kid'],
      stars: [28, 56, 112], intro: { dish: 'wantan' } },
    { id: 'kopitiam-7', name: '午市人潮', recipes: ['toast', 'teh', 'wantan'], mods: ['toast.butter'], modChance: 0.4, twoItems: 0,
      customers: 22, arrive: [2.1, 3.1], maxWaiting: 3, patience: 36, types: EVERYONE,
      stars: [36, 72, 144] },
    { id: 'kopitiam-8', name: '咖喱面', recipes: ['toast', 'kopi', 'currymee'], mods: ['toast.butter', 'kopi.o', 'currymee.charsiu'], modChance: 0.4, twoItems: 0,
      customers: 24, arrive: [2.1, 3.1], maxWaiting: 3, patience: 36, types: EVERYONE,
      stars: [44, 88, 176], intro: { dish: 'currymee', tip: '单子上写「加叉烧」的咖喱面，多下一份叉烧。' } },
    { id: 'kopitiam-9', name: '鸳鸯', recipes: ['toast', 'wantan', 'cham'], mods: ['toast.butter'], modChance: 0.45, twoItems: 0,
      customers: 30, arrive: [1.8, 2.8], maxWaiting: 3, patience: 34, types: EVERYONE,
      stars: [50, 100, 200], intro: { dish: 'cham' } },
    { id: 'kopitiam-10', name: '座无虚席', recipes: ['toast', 'teh', 'currymee'], mods: ['toast.butter', 'currymee.charsiu'], modChance: 0.5, twoItems: 0,
      customers: 36, arrive: [1.6, 2.4], maxWaiting: 3, patience: 34, types: EVERYONE,
      stars: [50, 100, 200] },
  ],
};

STAGE.levels.push(...laterLevels('kopitiam', STAGE.levels, LATER));
seatBosses('kopitiam', STAGE.levels);

export const UPGRADES = [
  { id: 'pot', name: '加汤锅', desc: '多一口汤锅，面和蛋可以一起煮', levels: [{ cost: 180, effect: { slots: { pot: 1 } } }] },
  { id: 'charcoal', name: '荔枝木炭', desc: '火力更猛，烤得快也煮得快', grows: { cookMul: 0.72 } },
  { id: 'mesh', name: '厚铁网', desc: '烤好煮好慢一点拿，也不容易坏', grows: { doneWindowMul: 1.63 } },
  { id: 'rack', name: '保温架', desc: '做好的餐点可以先放着等客人', levels: [{ at: 0.1, effect: { holds: 1 } }, { at: 0.5, effect: { holds: 1 } }] },
  { id: 'tables', name: '云石桌椅', desc: '客人坐得舒服，等得更久', grows: { patienceMul: 1.32 } },
  { id: 'fan', name: '大吊扇', desc: '店里凉快，小费更多', grows: { tipMul: 1.5 } },
  { id: 'beans', name: '炭烧咖啡豆', desc: '用料升级，咖啡、拉茶和鸳鸯卖得更贵', each: { priceAdd: { kopi: 0.1, teh: 0.1, cham: 0.1 } }, steps: 10 },
  { id: 'homekaya', name: '自家咖椰', desc: '每天现煮的咖椰，吐司卖得更贵', each: { priceAdd: { toast: 0.2 } }, steps: 10 },
  { id: 'hei', name: '手脚麻利', desc: '镬气全开的时间更长', each: { feverTime: 0.5 }, steps: 6 },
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
    ],
  },
  pot: {
    flags: {},
    steps: [
      { id: 'pot', text: '汤锅用来煮蛋和面。生熟蛋最简单：下一粒蛋，点一下汤锅，熟了就捞起。', target: 'slot:pot0', until: 'tap', waitFor: { type: 'customerArrive' } },
    ],
  },
};
