// Stage 3: 大炒 (dai chow). Same table shapes as data.js, which merges these in.
//
// With the coffee shop running itself, the player opens 一锅端大炒: an open-air restaurant
// under a zinc roof, at night. Two big woks again, and two things that reward planning:
//   claypot  slow and forgiving: put it on early
//   steamer  slower still, and a steamed fish hardly ever spoils: start it first
import { seatBosses } from './boss.js';
import { laterLevels } from './rounds.js';
import { doublesAt } from './balance.js';

export const INGREDIENTS = {
  // tag: see data.js. Pale food takes the colour of the basket it lies in (art/dairaw.js).
  rice: { name: '白饭', tag: '#1F6FD1' },
  kangkung: { name: '蕹菜', tag: '#1F8A45' },
  pork: { name: '炸肉块', tag: '#5F7390' },
  pineapple: { name: '黄梨青椒', tag: '#FFC832' },
  sweetsour: { name: '酸甜酱', tag: '#7440C4' },
  ribs: { name: '排骨', tag: '#E0559B' },
  herbs: { name: '药材汤', tag: '#3A2012' },
  fish: { name: '鲜鱼', tag: '#0E9A94' },
  ginger: { name: '姜葱', tag: '#A9CF3C' },
  // 'egg', 'prawn' and 'sambal' are shared with stage 1
};

export const STATIONS = {
  claypot: { name: '瓦煲', heat: true, addTime: 0.2, doneWindow: 9, perfectWindow: 2.4, cleanTime: 0.9, cookVerb: '上炉', serveVerb: '上桌', burnText: '煲干了！', lateText: '快干了！' },
  steamer: { name: '蒸笼', heat: true, addTime: 0.2, doneWindow: 14, perfectWindow: 3, cleanTime: 0.6, cookVerb: '开蒸', serveVerb: '出笼', burnText: '蒸老了！', lateText: '快老了！' },
  // 'wok' is shared with stage 1
};

export const RECIPES = {
  friedrice: {
    name: '蛋炒饭', latin: 'Egg Fried Rice', station: 'wok', price: 9, cook: 3,
    steps: ['egg', 'rice'],
    mods: { prawn: { label: '加虾', add: 'prawn', price: 3 } },
  },
  kangkung: {
    name: '马来风光', latin: 'Kangkung Belacan', station: 'wok', price: 10, cook: 2.6,
    steps: ['sambal', 'kangkung'],
    mods: {},
  },
  gulurou: {
    name: '咕噜肉', latin: 'Sweet & Sour Pork', station: 'wok', price: 14, cook: 3.4,
    steps: ['pork', 'pineapple', 'sweetsour'],
    mods: {},
  },
  sambalprawn: {
    name: '参巴虾', latin: 'Sambal Prawns', station: 'wok', price: 16, cook: 3,
    steps: ['sambal', 'prawn'],
    mods: {},
  },
  bkt: {
    name: '肉骨茶', latin: 'Bak Kut Teh', station: 'claypot', price: 15, cook: 6,
    steps: ['ribs', 'herbs'],
    mods: {},
  },
  steamfish: {
    name: '清蒸鱼', latin: 'Steamed Fish', station: 'steamer', price: 24, cook: 8,
    steps: ['fish', 'ginger'],
    mods: {},
  },
};

const EVENING = ['uncle', 'auntie', 'office', 'student', 'rider'];
const EVERYONE = ['uncle', 'auntie', 'grandma', 'office', 'student', 'kid', 'tourist', 'rider'];

// The second and third round (rounds.js): name, theme, dishes, stars.
const LATER = [
  ['calm', ['friedrice', 'kangkung', 'bkt'], [95, 190, 380]],
  ['school', ['friedrice', 'bkt', 'gulurou'], [110, 220, 440]],
  ['rush', ['friedrice', 'kangkung', 'gulurou'], [110, 220, 440]],
  ['wishes', ['friedrice', 'steamfish', 'kangkung'], [145, 290, 580]],
  ['crowd', ['friedrice', 'bkt', 'gulurou', 'kangkung'], [105, 210, 420]],
  ['family', ['steamfish', 'gulurou', 'friedrice'], [155, 310, 620]],
  ['tour', ['sambalprawn', 'steamfish', 'kangkung'], [175, 350, 700]],
  ['crowd', ['friedrice', 'sambalprawn', 'gulurou'], [150, 300, 600]],
  ['school', ['friedrice', 'gulurou', 'kangkung', 'bkt'], [115, 230, 460]],
  ['rush', ['friedrice', 'sambalprawn', 'bkt'], [165, 330, 660]],
  ['calm', ['bkt', 'steamfish', 'gulurou'], [155, 310, 620]],
  ['family', ['steamfish', 'kangkung', 'friedrice', 'sambalprawn'], [155, 310, 620]],
  ['wishes', ['sambalprawn', 'gulurou', 'friedrice'], [145, 290, 580]],
  ['crowd', ['friedrice', 'kangkung', 'steamfish'], [180, 360, 720]],
  ['tour', ['bkt', 'sambalprawn', 'gulurou'], [180, 360, 720]],
  ['rush', ['friedrice', 'kangkung', 'bkt', 'sambalprawn'], [160, 320, 640]],
  ['family', ['friedrice', 'gulurou', 'steamfish'], [175, 350, 700]],
  ['wishes', ['friedrice', 'kangkung', 'bkt', 'gulurou'], [150, 300, 600]],
  ['calm', ['kangkung', 'steamfish', 'sambalprawn'], [170, 340, 680]],
  ['feast', ['friedrice', 'kangkung', 'bkt', 'sambalprawn'], [140, 280, 560]],
  ['calm', ['friedrice', 'kangkung', 'bkt'], [110, 220, 440]],
  ['crowd', ['friedrice', 'gulurou', 'kangkung'], [145, 290, 580]],
  ['rush', ['friedrice', 'gulurou', 'bkt'], [170, 340, 680]],
  ['wishes', ['friedrice', 'sambalprawn', 'kangkung'], [150, 300, 600]],
  ['family', ['friedrice', 'kangkung', 'bkt', 'steamfish'], [170, 340, 680]],
  ['tour', ['bkt', 'steamfish', 'sambalprawn'], [250, 500, 1000]],
  ['school', ['friedrice', 'gulurou', 'bkt'], [140, 280, 560]],
  ['crowd', ['steamfish', 'sambalprawn', 'kangkung'], [250, 500, 1000]],
  ['wishes', ['steamfish', 'friedrice', 'gulurou'], [230, 460, 920]],
  ['rush', ['friedrice', 'kangkung', 'bkt', 'gulurou'], [185, 370, 740]],
  ['family', ['bkt', 'gulurou', 'sambalprawn', 'friedrice'], [165, 330, 660]],
  ['calm', ['kangkung', 'sambalprawn', 'bkt'], [155, 310, 620]],
  ['tour', ['steamfish', 'gulurou', 'kangkung'], [230, 460, 920]],
  ['family', ['friedrice', 'bkt', 'steamfish', 'kangkung'], [195, 390, 780]],
  ['crowd', ['friedrice', 'gulurou', 'bkt', 'sambalprawn'], [180, 360, 720]],
  ['school', ['friedrice', 'kangkung', 'sambalprawn'], [135, 270, 540]],
  ['crowd', ['sambalprawn', 'friedrice', 'steamfish'], [280, 560, 1120]],
  ['family', ['gulurou', 'bkt', 'kangkung', 'friedrice'], [165, 330, 660]],
  ['wishes', ['sambalprawn', 'friedrice', 'bkt'], [200, 400, 800]],
  ['rush', ['friedrice', 'kangkung', 'gulurou', 'sambalprawn'], [185, 370, 740]],
  ['calm', ['bkt', 'friedrice', 'steamfish'], [220, 440, 880]],
  ['tour', ['sambalprawn', 'bkt', 'friedrice'], [210, 420, 840]],
  ['family', ['friedrice', 'steamfish', 'gulurou', 'kangkung'], [210, 420, 840]],
  ['crowd', ['gulurou', 'kangkung', 'bkt'], [230, 460, 920]],
  ['rush', ['friedrice', 'sambalprawn', 'steamfish'], [280, 560, 1120]],
  ['wishes', ['friedrice', 'gulurou', 'sambalprawn', 'kangkung'], [190, 380, 760]],
  ['school', ['friedrice', 'bkt', 'steamfish'], [230, 460, 920]],
  ['family', ['friedrice', 'gulurou', 'steamfish', 'sambalprawn'], [240, 480, 960]],
  ['calm', ['gulurou', 'sambalprawn', 'steamfish'], [250, 500, 1000]],
  ['feast', ['friedrice', 'gulurou', 'bkt', 'steamfish'], [270, 540, 1080]],
  ['calm', ['kangkung', 'bkt', 'gulurou', 'steamfish'], [220, 440, 880]],
  ['crowd', ['friedrice', 'kangkung', 'gulurou', 'sambalprawn'], [210, 420, 840]],
  ['rush', ['bkt', 'friedrice', 'gulurou'], [230, 460, 920]],
  ['wishes', ['friedrice', 'gulurou', 'bkt', 'steamfish'], [280, 560, 1120]],
  ['family', ['friedrice', 'kangkung', 'gulurou', 'steamfish'], [230, 460, 920]],
  ['tour', ['bkt', 'gulurou', 'steamfish', 'sambalprawn'], [310, 620, 1240]],
  ['calm', ['friedrice', 'kangkung', 'bkt', 'gulurou'], [180, 360, 720]],
  ['school', ['friedrice', 'gulurou', 'sambalprawn'], [180, 360, 720]],
  ['crowd', ['friedrice', 'kangkung', 'sambalprawn', 'steamfish'], [300, 600, 1200]],
  ['wishes', ['gulurou', 'sambalprawn', 'bkt', 'friedrice'], [250, 500, 1000]],
  ['rush', ['friedrice', 'kangkung', 'gulurou', 'steamfish'], [270, 540, 1080]],
  ['family', ['steamfish', 'bkt', 'kangkung', 'friedrice'], [260, 520, 1040]],
  ['tour', ['sambalprawn', 'gulurou', 'steamfish', 'kangkung'], [300, 600, 1200]],
  ['crowd', ['friedrice', 'bkt', 'gulurou', 'kangkung'], [260, 520, 1040]],
  ['wishes', ['steamfish', 'sambalprawn', 'bkt', 'friedrice'], [260, 520, 1040]],
  ['calm', ['bkt', 'kangkung', 'steamfish', 'friedrice'], [250, 500, 1000]],
  ['school', ['friedrice', 'kangkung', 'gulurou'], [170, 340, 680]],
  ['crowd', ['friedrice', 'sambalprawn', 'gulurou', 'steamfish'], [360, 720, 1440]],
  ['wishes', ['sambalprawn', 'friedrice', 'kangkung', 'bkt'], [260, 520, 1040]],
  ['rush', ['friedrice', 'gulurou', 'bkt', 'sambalprawn'], [290, 580, 1160]],
  ['crowd', ['friedrice', 'kangkung', 'bkt', 'sambalprawn'], [270, 540, 1080]],
  ['family', ['gulurou', 'steamfish', 'bkt', 'kangkung'], [290, 580, 1160]],
  ['tour', ['steamfish', 'sambalprawn', 'friedrice', 'gulurou'], [330, 660, 1320]],
  ['calm', ['sambalprawn', 'kangkung', 'bkt', 'friedrice'], [220, 440, 880]],
  ['school', ['friedrice', 'gulurou', 'steamfish'], [280, 560, 1120]],
  ['rush', ['friedrice', 'kangkung', 'steamfish', 'sambalprawn'], [340, 680, 1360]],
  ['crowd', ['gulurou', 'bkt', 'sambalprawn', 'kangkung'], [320, 640, 1280]],
  ['wishes', ['friedrice', 'steamfish', 'gulurou', 'bkt'], [360, 720, 1440]],
  ['family', ['friedrice', 'kangkung', 'steamfish', 'sambalprawn'], [300, 600, 1200]],
  ['feast', ['friedrice', 'bkt', 'gulurou', 'sambalprawn'], [280, 560, 1120]],
];

// `stars` are measured with tools/simtest.cjs.
export const STAGE = {
  name: '大炒', sub: '夜市大炒 · 镬气十足', style: 'night', sign: '一锅端大炒', set: 'daichow',
  unlock: { stage: 'kopitiam' },
  counterSlots: 3,
  baseHolds: 1,
  stations: [{ type: 'wok', base: 2, max: 2 }, { type: 'claypot', base: 1, max: 1 }, { type: 'steamer', base: 1, max: 1 }],
  trayCols: 6,
  nameTags: true,   // see data.js
  // far row: what the woks use most; near row: sauces, then the claypot's and the steamer's things
  trays: ['egg', 'rice', 'prawn', 'kangkung', 'pork', 'pineapple', 'sambal', 'sweetsour', 'ribs', 'herbs', 'fish', 'ginger'],
  recipes: ['friedrice', 'kangkung', 'bkt', 'gulurou', 'steamfish', 'sambalprawn'],
  levels: [
    { id: 'daichow-1', name: '大炒开张', recipes: ['friedrice', 'kangkung'], mods: [], modChance: 0, twoItems: doublesAt(3),
      customers: 10, arrive: [3, 4.3], maxWaiting: 3, patience: 44, types: EVENING,
      stars: [34, 68, 136], intro: { dish: 'kangkung', tip: '今晚也卖蛋炒饭：鸡蛋、白饭依次下镬。有的客人会一次点两样，两样都上齐才收钱。' } },
    { id: 'daichow-2', name: '肉骨茶', recipes: ['friedrice', 'kangkung', 'bkt'], mods: [], modChance: 0, twoItems: doublesAt(3),
      customers: 13, arrive: [2.6, 3.9], maxWaiting: 3, patience: 44, types: EVENING,
      stars: [50, 100, 200], tutorial: 'claypot', intro: { dish: 'bkt' } },
    { id: 'daichow-3', name: '炒饭加虾', recipes: ['friedrice', 'kangkung', 'bkt'], mods: ['friedrice.prawn'], modChance: 0.5, twoItems: doublesAt(3),
      customers: 16, arrive: [2.5, 3.7], maxWaiting: 3, patience: 42, types: EVENING,
      stars: [65, 130, 260], intro: { mod: 'friedrice.prawn' } },
    { id: 'daichow-4', name: '咕噜肉', recipes: ['friedrice', 'kangkung', 'bkt', 'gulurou'], mods: ['friedrice.prawn'], modChance: 0.4, twoItems: doublesAt(3),
      customers: 18, arrive: [2.3, 3.5], maxWaiting: 3, patience: 42, types: EVERYONE,
      stars: [80, 160, 320], intro: { dish: 'gulurou' } },
    { id: 'daichow-5', name: '清蒸鱼', recipes: ['friedrice', 'kangkung', 'gulurou', 'steamfish'], mods: ['friedrice.prawn'], modChance: 0.4, twoItems: doublesAt(3),
      customers: 18, arrive: [2.3, 3.5], maxWaiting: 3, patience: 44, types: EVERYONE,
      stars: [90, 180, 360], tutorial: 'steamer', intro: { dish: 'steamfish' } },
    { id: 'daichow-6', name: '一家大小', recipes: ['friedrice', 'kangkung', 'bkt', 'steamfish'], mods: ['friedrice.prawn'], modChance: 0.4, twoItems: doublesAt(3),
      customers: 21, arrive: [2, 3.1], maxWaiting: 3, patience: 42, types: EVERYONE,
      stars: [100, 200, 400] },
    { id: 'daichow-7', name: '参巴虾', recipes: ['friedrice', 'bkt', 'gulurou', 'sambalprawn'], mods: ['friedrice.prawn'], modChance: 0.4, twoItems: doublesAt(3),
      customers: 25, arrive: [2, 3], maxWaiting: 3, patience: 40, types: EVERYONE,
      stars: [125, 250, 500], intro: { dish: 'sambalprawn' } },
    { id: 'daichow-8', name: '周末夜', recipes: ['friedrice', 'gulurou', 'steamfish', 'sambalprawn'], mods: ['friedrice.prawn'], modChance: 0.45, twoItems: doublesAt(3),
      customers: 25, arrive: [1.9, 2.8], maxWaiting: 3, patience: 36, types: EVERYONE,
      stars: [145, 290, 580] },
    { id: 'daichow-9', name: '喜酒外卖', recipes: ['friedrice', 'kangkung', 'gulurou', 'sambalprawn'], mods: ['friedrice.prawn'], modChance: 0.5, twoItems: doublesAt(3),
      customers: 30, arrive: [1.6, 2.5], maxWaiting: 3, patience: 34, types: EVERYONE,
      stars: [130, 260, 520] },
    { id: 'daichow-10', name: '满堂红', recipes: ['friedrice', 'bkt', 'steamfish', 'sambalprawn'], mods: ['friedrice.prawn'], modChance: 0.5, twoItems: doublesAt(3),
      customers: 35, arrive: [1.5, 2.4], maxWaiting: 3, patience: 34, types: EVERYONE,
      stars: [210, 420, 840] },
  ],
};

STAGE.levels.push(...laterLevels('daichow', STAGE.levels, LATER));
seatBosses('daichow', STAGE.levels);

export const UPGRADES = [
  { id: 'fire', name: '猛火炉头', desc: '火力更猛，炒得快也煲得快', grows: { cookMul: 0.72 } },
  { id: 'thick', name: '厚底大镬', desc: '熟了以后慢一点起镬也不容易焦', grows: { doneWindowMul: 1.63 } },
  { id: 'rack', name: '保温架', desc: '做好的菜可以先放着等客人', levels: [{ at: 0.1, effect: { holds: 1 } }, { at: 0.5, effect: { holds: 1 } }] },
  { id: 'cloth', name: '红桌布大圆桌', desc: '客人坐得舒服，等得更久', grows: { patienceMul: 1.32 } },
  { id: 'tank', name: '活鱼缸', desc: '鱼是现捞的，清蒸鱼卖得更贵', each: { priceAdd: { steamfish: 0.8 } }, steps: 10 },
  { id: 'herbs', name: '祖传药材包', desc: '汤头更浓，肉骨茶卖得更贵', each: { priceAdd: { bkt: 0.5 } }, steps: 10 },
  { id: 'fans', name: '大风扇', desc: '凉快了，小费更多', grows: { tipMul: 1.5 } },
  { id: 'hei', name: '镬气心得', desc: '镬气全开的时间更长', each: { feverTime: 0.5 }, steps: 10 },
];

export const TUTORIALS = {
  claypot: {
    flags: {},
    steps: [
      { id: 'claypot', text: '新菜：肉骨茶。排骨和药材汤下瓦煲，点一下瓦煲上炉。它煲得慢，客人一点就先煲上。', target: 'slot:claypot0', until: 'tap', waitFor: { type: 'customerArrive' } },
      { id: 'woks', text: '瓦煲在煲的时候，两口镬可以同时炒别的菜。', target: 'slot:wok1', until: 'tap' },
    ],
  },
  steamer: {
    flags: {},
    steps: [
      { id: 'steamer', text: '清蒸鱼最贵也最慢：鲜鱼加姜葱，点一下蒸笼开蒸。蒸好以后能放比较久，但放太久还是会蒸老。', target: 'slot:steamer0', until: 'tap', waitFor: { type: 'customerArrive' } },
    ],
  },
};
