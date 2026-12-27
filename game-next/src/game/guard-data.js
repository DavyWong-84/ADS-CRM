// 外卖守店: every number of it in one place. Orders walk up to the shop from all sides like monsters; a dish that is sent
// out in time serves one, a late one costs 信誉. What is here is read by guard.js (the save: stages, team, skills, fees),
// guard-run.js (one run) and the pages. How hard a stage is stands in STAGES below, found by tools/guardfit.cjs with
// pretended hands: change a number up here, run that, and put its table in.
import { t } from '../lang/lang.js';

export const GUARD = {
  name: '外卖守店', stages: 100,
  layer: 17, slack: 1.2,                  // seconds in which the orders of a layer come (about 20 with the walk of the last one)
  stock: 3, hold: 0.45, wrong: 2,         // portions kept ready; seconds between two while the finger stays down; seconds a dish rests after it went to nobody
  fly: 0.35, grace: 0.4,                  // seconds a dish is in the air; an order at the door waits so long for what is on its way
  fast: 0.34,                             // 神速: served before this much of the way
  rush: 6, rushOrders: 5, rushDose: 2,    // 全店出动: so many 神速 fill it; it serves so many orders with so many portions each
  clean: 0.05,                            // of the usual 信誉 comes back after a layer without a late order
  places: [2, 2, 20], twins: 2,           // on duty: at first, more after every fifth stage, at most; the same person so often at most
  take: 3,                                // 守店技能 brought along
  tips: { fast: 0.1, hurry: 0.15, gold: 0.2 },     // of the app price, on top
};

/* ---------------------------------------------------------------- stages */

const block = (n) => Math.ceil(n / 10);
export const layersAt = (n) => Math.min(10, 4 + block(n));
export const dishesAt = (n) => (n <= 10 ? 3 : n <= 40 ? 4 : 5);
export const placesAt = (passed) => Math.min(GUARD.places[2], GUARD.places[0] + GUARD.places[1] * Math.floor(passed / 5));
/** Seconds an ordinary order walks, and how many come in the last layer (times `crowd` of the stage). */
export const walkAt = (n) => 14 - (n - 1) * 0.03;
export const ordersAt = (n) => (n < 11 ? 5 + n * 0.6 : 11 + (n - 10) * 0.045);
/** Dishes come from the venues up to this one, however far the player is: a slow roast in the first stages would only punish those who are quick. */
export const venueAt = (n) => (n <= 10 ? 1 : n <= 45 ? 2 : n <= 75 ? 3 : 4);
/** Portions an ordinary order takes from a team of the recommended strength. */
export const portionsAt = (n) => Math.min(1.9, 1.1 + n * 0.02);

/** What is new, one thing at a time: the stage from which it comes. */
export const OPENS = { hurry: 3, gold: 6, rain: 11, double: 21, jam: 31, swap: 41, group: 51, short: 61, veil: 71, urge: 81, crush: 91 };
export const NEWS = {
  hurry: { name: '急单', text: '跑得快' }, gold: { name: '金单', text: '要送三倍，钱多' }, rain: { name: '下雨', text: '菜飞得慢' }, double: { name: '大份单', text: '要送两倍' },
  jam: { name: '塞车', text: '一条路涌出一群' }, swap: { name: '改单', text: '走到一半换菜' }, group: { name: '团购', text: '一只变三只' }, short: { name: '找不到骑手', text: '运费涨，菜飞得慢' },
  veil: { name: '隐藏单', text: '走近才看到菜' }, urge: { name: '催单包', text: '旁边的都变快' }, crush: { name: 'boss 全到', text: '全挤在最后一层' },
};

/**
 * The orders. need: portions, of those of an ordinary one; hit: 信誉 when late, of a hundred an ordinary player has at that
 * stage; w: how long it walks; count: dishes on the bill; exp: for the levels inside a run.
 */
export const KINDS = {
  plain: { name: '普通单', need: 1, hit: 6, w: 1, count: 1, exp: 1 },
  hurry: { name: '急单', need: 1, hit: 8, w: 0.7, count: 1, exp: 2 },
  gold: { name: '金单', need: 3, hit: 12, w: 1.35, count: 3, exp: 2 },
  double: { name: '大份单', need: 2, hit: 8, w: 1.15, count: 2, exp: 2 },
  group: { name: '团购', need: 1, hit: 8, w: 1.1, count: 1, exp: 1 },
  mini: { name: '团购', need: 0.55, hit: 4, w: 1, count: 1, exp: 1 },
  urge: { name: '催单包', need: 1.2, hit: 8, w: 1, count: 1, exp: 2 },
  quick: { name: '跑得快', elite: true, need: 1.2, hit: 8, w: 0.62, count: 2, exp: 3 },
  thick: { name: '血厚', elite: true, need: 3, hit: 10, w: 1.15, count: 3, exp: 3 },
  both: { name: '两样都强', elite: true, need: 2, hit: 10, w: 0.85, count: 3, exp: 3 },
  small: { name: '小 boss', boss: 1, w: 1.8, count: 5, exp: 5 },
  big: { name: '大 boss', boss: 2, w: 2.2, count: 10, exp: 12 },
};
/** How many of a hundred orders are of a kind, by the ten stages they are in. */
export const sharesAt = (n) => {
  const b = block(n), from = (id, part) => (n >= OPENS[id] ? part : 0);
  return { gold: from('gold', 0.07), hurry: from('hurry', Math.min(0.22, 0.1 + b * 0.012)), double: from('double', 0.17), group: from('group', 0.05), urge: from('urge', 0.05) };
};
export const EXTRA = {
  swap: 0.12, swapAt: 0.45,                // of the orders change their mind, so far on their way
  veil: 0.14, veilTill: 0.5,               // of the orders hide what they want, till then
  urge: 1.25, near: 0.25,                  // how much faster the others of its road are, not further away than this
  jam: 5, jamGap: 0.55,                    // so many come out of one road, so many seconds apart
  rainFly: 0.85, shortFly: 0.7, shortRide: 1.5,     // seconds a dish flies; RM more for the ride
};
/** Which layers are special: rain and too few riders never in the first or the last one. */
export const skyOf = (n, roll) => {
  const layers = layersAt(n), free = Array.from({ length: layers - 2 }, (_, i) => i + 2), take = () => free.splice(Math.floor(roll() * free.length), 1)[0], of = (id, count) => (n >= OPENS[id] ? Array.from({ length: count }, take) : []);
  return { rain: of('rain', n > 40 ? 2 : 1), short: of('short', 1), jam: n >= OPENS.jam ? Array.from({ length: n > 60 ? 2 : 1 }, (_, i) => 2 + Math.floor(((i + roll()) * (layers - 2)) / (n > 60 ? 2 : 1))) : [] };
};

/* ---------------------------------------------------------------- bosses */

export const BOSS = {
  every: 8, warn: 2, heal: 3,              // seconds between two of its tricks, shown before, without a dish before it mends itself
  slowed: 0.5, held: 3, burnt: 0.15,       // slowed and stunned half as long; seconds it can be held up in all; of its life that fire can take in all
};
const small = (stage, id, name, skill, does, tip, act, hit) => ({ stage, size: 1, id, name, skill, does, tip, act, hit }), big = (...rest) => ({ ...small(...rest), size: 2 });
/** hit: what it takes when it gets to the door, a share of the 信誉 an ordinary player has by then. act: what guard-run.js plays. */
export const BOSSES = [
  small(5, 'tiffin2', '双层饭盒', '瞪眼', '一道菜停煮 3 秒', '先送别的菜', { lock: 3 }, 0.12),
  big(10, 'tiffin3', '三层饭盒王', '跺脚', '打翻 1 份做好的菜', '亮了就先送出去', { spill: 1 }, 0.25),
  small(15, 'raincoat', '雨衣包', '泼水', '全部菜煮慢 3 秒', '先把菜存满', { slow: 3 }, 0.1),
  big(20, 'thunder', '打雷汤锅', '跳电', '全部炉停 2 秒', '先把菜存满', { stop: 2 }, 0.22),
  small(25, 'soupbag', '胖汤包', '封菜', '一道菜 3 秒不能送', '换别的菜送小单', { seal: 3 }, 0.16),
  big(30, 'barrel', '大货桶', '扫光', '一道菜的存货全搬走', '每道菜都存一点', { spill: 9 }, 0.32),
  small(35, 'lorry', '喇叭罗里', '按喇叭', '叫来 2 只普通单', '留一道快菜', { call: 2 }, 0.12),
  big(40, 'convoy', '车队队长', '开路', '全部订单快跑 2 秒', '留「全店出动」', { hurry: 2 }, 0.27),
  small(45, 'editor', '改单纸', '改单', '马上换要的菜', '每道菜都存一点', { swap: 1 }, 0.14),
  big(50, 'bowl', '加料碗王', '回血', '3 秒没送到，就慢慢回血', '连着送，别停', { heal: 0.02 }, 0.3),
  small(55, 'trio', '团购包', '拉队友', '旁边一只普通单变壮', '先送它旁边的', { buff: 1 }, 0.13),
  big(60, 'carton', '团购箱王', '分身', '半血时跑出 4 只小单', '半血时开「全店出动」', { split: 4 }, 0.28),
  small(65, 'helmet', '罢工头盔', '罢工', '菜飞得慢 3 秒', '提早一点送', { fly: 3 }, 0.15),
  big(70, 'badreview', '差评王', '差评', '信誉直接掉一截', '亮了马上送，能打断', { roar: 4 }, 0.26),
  small(75, 'ninja', '蒙面包', '隐身', '躲 2 秒，送不到', '趁空档清小单', { hide: 2 }, 0.18),
  big(80, 'shadow', '黑影饭盒王', '瞬移', '往门口跳一步', '早点开始送', { jump: 0.06 }, 0.36),
  small(85, 'phone', '催命电话', '响铃', '「神速」少 2 格', '集满就马上用', { ring: 2 }, 0.14),
  big(90, 'clock', '催单王', '掀桌', '每道菜各打翻 1 份', '亮了就快送', { flip: 1 }, 0.33),
  small(95, 'tin', '铁皮饭盒', '盖盖子', '挡掉下一份菜', '用最快的菜敲开', { shield: 1 }, 0.2),
  big(100, 'overlord', '外卖大魔王', '回血＋差评＋掀桌', '三招轮流来', '连着送，看到亮就快', { heal: 0.02, roar: 4, flip: 1, turns: 1 }, 0.45),
];
export const bossOf = (n) => BOSSES.find(({ stage }) => stage === n) ?? null;
/** Portions a boss takes: the small ones of a big stage are weaker. */
export const bossNeed = (n, size) => (size === 2 ? 12 + block(n) * 1.1 : (4 + block(n) * 0.65) * (n % 10 === 0 ? 0.7 : 1));
/** Who comes with them: élites without tricks. */
export const elitesAt = (n) => (n % 10 === 0 ? 2 + Math.floor(block(n) / 4) : n % 10 === 5 ? 1 + Math.floor((block(n) - 1) / 4) : 0);
export const eliteKinds = (n) => (n < 15 ? ['quick'] : n < 45 ? ['quick', 'thick'] : ['quick', 'thick', 'both']);

/* ---------------------------------------------------------------- dishes */

/** By kind of dish; who is good at it (face, staff.js CREW). */
export const TYPES = {
  drink: { name: '饮料点心', good: [8, 1] }, noodle: { name: '粉面饭', good: [11, 7] }, fry: { name: '小炒', good: [0, 2] }, sea: { name: '海鲜', good: [4, 5] }, roast: { name: '烧腊炖品', good: [6, 9] },
};
/** [kind, seconds for one portion] with a team that has no 敏捷 yet. */
export const COOKING = {
  kopi: ['drink', 5], teh: ['drink', 6], cham: ['drink', 7], eggs: ['drink', 7], toast: ['drink', 8], peachbuns: ['drink', 15],
  ckt: ['noodle', 10], friedrice: ['noodle', 10], wantan: ['noodle', 11], hokkien: ['noodle', 12], currymee: ['noodle', 13],
  kangkung: ['fry', 9], carrotcake: ['fry', 10], ohchien: ['fry', 12], gulurou: ['fry', 14],
  yeesang: ['sea', 15], sambalprawn: ['sea', 15], butterprawn: ['sea', 17], steamfish: ['sea', 22], kamheongcrab: ['sea', 25],
  bbqpork: ['roast', 18], bkt: ['roast', 22], roastduck: ['roast', 23], roastcombo: ['roast', 26],
};

/* ----------------------------------------------------------------- staff */

/** By grade, D C B A S (SS and SSS wait for their day). cap: highest level, and the most points in one attribute; base: points to begin with; good: how much faster their kind of dish is. */
export const RANK = { cap: [20, 35, 50, 70, 100, 100, 100], base: [20, 30, 40, 50, 60, 80, 100], good: [0.03, 0.04, 0.06, 0.08, 0.1, 0.12, 0.15] };
export const PER_LEVEL = 4;               // points of his own with every level
export const LEVEL = { exp: 240, at: 4.72, power: 1.55 };     // exp for level L: exp * (L / at) ^ power
export const EXP = { post: 10, hours: 12, run: (n) => 45 + 5 * layersAt(n) };     // an hour in a shop (one from each, for so many hours without a look), a run
/** What everybody brings along, in tenths: 力量 敏捷 手艺 精力 魅力. Who is not here does not work for 外卖. */
export const TALENT = {
  0: [3, 2, 3, 1, 1], 1: [1, 2, 2, 1, 4], 2: [3, 3, 1, 2, 1], 4: [1, 1, 3, 4, 1], 5: [1, 2, 3, 1, 3], 6: [4, 2, 1, 2, 1], 7: [1, 3, 3, 1, 2], 8: [2, 4, 1, 1, 2], 9: [1, 4, 1, 3, 1], 11: [4, 1, 1, 3, 1],
};
/** What the points of the whole team do: the first ones most. 力量 and 敏捷 are worth about the same, 魅力 and 精力 a little less, 手艺 only brings money. */
export const teamPowers = ({ strength, agility, craft, energy, charm }) => ({
  feed: (1 + strength / 60) ** 0.4,                  // what one portion serves
  cook: (1 + agility / 60) ** 0.3,                   // all dishes are ready so much faster
  price: 1 + Math.sqrt(craft) / 150,
  tired: 0.07 / (1 + energy / 300),                  // slower with every layer
  walk: (1 + charm / 60) ** 0.15,                    // the orders walk so much longer
});
/** 信誉 at the start: energy is that of the whole team, levels those of all shops together. */
export const REP = { base: 100, energy: 0.1, shop: 2 };

/* ---------------------------------------------------------------- skills */

const SHARE = [0.3, 0.38, 0.46, 0.55, 0.66, 0.82, 1], of = (top, digits = 1) => SHARE.map((part) => Number((top * part).toFixed(digits)));     // D C B A S SS SSS: from the top down, so that a new grade never breaks the old bosses
const secs = (by) => Math.round(by * 10) / 10, parts = (by) => Math.round(by * 100);
/** 守店技能, by face. does: guard-run.js; every: at every so many portions of his kind of dish; many: orders at once, nearest to the door first; by: how much; more: a card of him. */
export const SKILLS = {
  8: { name: '拉茶拉长', does: 'slow', kind: '延时', type: 'drink', every: 1, many: [1, 1, 2, 2, 2, 3, 3], by: of(3.6), good: 5, text: (by, n) => [t('每送 1 份饮料点心'), t`${n} 单走慢 ${secs(by)} 秒`] },
  7: { name: '算盘一响', does: 'slow', kind: '延时', type: 'noodle', every: 3, many: [2, 2, 3, 3, 4, 4, 5], by: of(7), good: 6, text: (by, n) => [t('每送 3 份粉面饭'), t`${n} 单走慢 ${secs(by)} 秒`] },
  1: { name: '甜笑迷人', does: 'stun', kind: '眩晕', type: 'drink', every: 3, many: [1, 1, 2, 2, 2, 3, 3], by: of(3.6), good: 5, text: (by, n) => [t('每送 3 份饮料点心'), t`${n} 单眩晕 ${secs(by)} 秒`] },
  0: { name: '火花四溅', does: 'stun', kind: '眩晕', type: 'fry', every: 3, many: [1, 2, 2, 3, 3, 4, 4], by: of(3.2), good: 6, text: (by, n) => [t('每送 3 份小炒'), t`${n} 单眩晕 ${secs(by)} 秒`] },
  9: { name: '紧急灭火', does: 'freeze', kind: '眩晕', many: [1, 2, 2, 3, 3, 4, 5], by: of(7), good: 7, text: (by, n) => [t('快到门口（每层 1 次）'), t`${n} 单眩晕 ${secs(by)} 秒`] },
  11: { name: '肚皮一顶', does: 'back', kind: '推回', type: 'noodle', every: 4, many: [1, 1, 1, 2, 2, 2, 3], by: of(0.42, 2), good: 5, text: (by, n) => [t('每送 4 份粉面饭'), t`${n} 单退回 ${parts(by)}% 的路`] },
  2: { name: '双镬齐开', does: 'twice', kind: '双份', type: 'fry', by: of(0.6, 2), good: 5, text: (by) => [t('送小炒'), t`${parts(by)}% 机会变两份`] },
  4: { name: '十全大补汤', does: 'heal', kind: '信誉', every: 10, by: of(4.5), good: 4, text: (by) => [t('每送成 10 单'), t`信誉补 ${secs(by)}%`] },
  6: { name: '龙火超辣', does: 'burn', kind: 'boss', long: [3, 3, 4, 4, 5, 5, 6], by: of(0.3, 2), good: 5, text: (by, n) => [t('送到 boss'), t`${n} 秒烧掉 ${secs(by * n)} 份的血`] },
  5: { name: '拉着聊天', does: 'chat', kind: 'boss', by: of(3), good: 4, text: (by) => [t('boss 每次出招'), t`晚 ${secs(by)} 秒`] },
};
export const SKILL_KINDS = { 延时: '#3E7FC1', 眩晕: '#7A5BC0', 推回: '#2F8F6B', 双份: '#C98B17', 信誉: '#23A05B', boss: '#C23B34' };
export const REST = 3;                    // seconds after a 眩晕 before the same order can be stunned again
export const HOT = { long: 5, by: 0.2 };  // 加辣, for those who have no 龙火超辣

/* ---------------------------------------------------------------- levels in a run */

export const LEVELS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11], EXP_FOR = 72;     // exp for each of the ten, for a run of so many orders; more orders, more exp
export const ODDS = [0.72, 0.23, 0.05], SURE = { 5: 1, 10: 2 };           // 普通 稀有 传说; at that level at least one card is so rare
export const OWN = { odds: 0.35, more: 0.5, most: 2 };                    // a card of one of the three: how often a 普通 card is one, his skill so much stronger, so often at most
const card = (id, rare, name, text, most, good, does) => ({ id, rare, name, text, most, good, does });
/** Cards for everybody. good: what pretended hands think of it. does: on `boost`, see freshBoost. */
export const CARDS = [
  card('cook', 0, '全店开火', '全部出餐快 8%', 3, 6, (b) => { b.cook *= 1.08; }),
  card('feed', 0, '料加足', '每份送货量多 10%', 3, 7, (b) => { b.feed *= 1.1; }),
  card('stock', 0, '多备一份', '每道菜多存 1 份', 2, 4, (b) => { b.stock++; }),
  card('walk', 0, '红灯', '全部订单走慢 6%', 3, 5, (b) => { b.walk *= 1.06; }),
  card('rush', 0, '集得快', '「全店出动」少集 1 格', 2, 4, (b) => { b.rush--; }),
  card('calm', 0, '安抚 boss', 'boss 隔久 2 秒才出招', 2, 2, (b) => { b.every += 2; }),
  card('price', 0, '卖贵一点', '这一场多赚 10%', 3, 1, (b) => { b.price += 0.1; }),
  card('rep', 0, '好评', '信誉补 30%', 1, 2, (b) => { b.mend = 0.3; }),
  card('thick', 0, '老字号', '信誉上限加 20%，当场补满这一截', 1, 6, (b) => { b.thick = 0.2; }),
  card('again', 1, '双次外送', '送出时 25% 机会再送一次', 1, 8, (b) => { b.again = 0.25; }),
  card('two', 1, '双份出餐', '煮好时 30% 机会出两份', 1, 7.5, (b) => { b.two = 0.3; }),
  card('many', 1, '多管一单', '延时、眩晕、推回多管 1 单', 1, 7, (b) => { b.many = 1; }),
  card('jam', 1, '大塞车', '每层中段，全场走慢 4 秒', 1, 7, (b) => { b.jam = 4; }),
  card('pass', 1, '顺路送', '多出来的，转给下一单', 1, 7.5, (b) => { b.pass = true; }),
  card('hot', 1, '加辣', '送到 boss，5 秒烧掉 1 份的血', 1, 5, (b) => { b.hot = HOT.by; }),
  card('big', 1, '大客户部', '送 boss 和精英怪，每份多算 30%', 1, 6.5, (b) => { b.big = 0.3; }),
  card('every', 2, '双骑手', '每次都送两份，第二份是半份', 1, 11, (b) => { b.second = 0.5; }),
  card('fill', 2, '全店沸腾', '每层开始，全部菜补满', 1, 9, (b) => { b.fill = true; }),
  card('wild', 2, '疯狂出餐', '按下后 10 秒，随便点都对，菜用不完', 1, 10, (b) => { b.wild = 10; }),
  card('life', 2, '金招牌', '信誉掉到 0 时救一次，回 30%', 1, 9, (b) => { b.life = 0.3; }),
];
export const RARE = ['普通', '稀有', '传说'];
export const freshBoost = () => ({ cook: 1, feed: 1, stock: GUARD.stock, walk: 1, rush: GUARD.rush, every: 0, price: 0, mend: 0, thick: 0, again: 0, two: 0, many: 0, jam: 0, pass: false, hot: 0, big: 0, second: 0, fill: false, wild: 0, life: 0 });

/* ------------------------------------------------------------------ fees */

/** All of them from the first day; each comes down by a goal of its own (`goals`: of `by`, the counters in save.guard). */
export const MARKUP = 1.3, TAX = 0.08;
export const FEES = {
  deal: { name: '优惠', steps: [0.15, 0.12, 0.09, 0.06], by: 'fed', goals: [2000, 10000, 30000], goal: (n) => t`送成 ${n} 单` },
  kept: { name: '平台抽成', steps: [0.3, 0.29, 0.28, 0.27, 0.26, 0.25], by: 'stage', goals: [20, 40, 60, 80, 100], goal: (n) => t`打完第 ${n} 关` },
  ads: { name: '广告', steps: [0.05, 0.035, 0.02, 0.01], by: 'fast', goals: [1000, 6000, 20000], goal: (n) => t`${n} 次神速` },
  rank: { name: '排名', steps: [0.03, 0.02, 0.01, 0], by: 'three', goals: [10, 25, 45], goal: (n) => t`${n} 关拿 3 星` },
  ride: { name: '骑手补贴', rm: true, steps: [1.5, 1, 0.5, 0], by: 'clean', goals: [5, 20, 40], goal: (n) => t`${n} 场零超时` },
  box: { name: '包装盒', rm: true, steps: [0.5, 0.4, 0.3, 0.2], by: 'bosses', goals: [8, 20, 40], goal: (n) => t`打赢 ${n} 只 boss` },
};
export const FEE_ORDER = Object.keys(FEES);

/* --------------------------------------------------------------- rewards */

/** The first time a stage is won, and the first time with three stars. A 员工卡 is a member of staff drawn for nothing. */
export const FIRST = { small: { staff: 1, gems: 5 }, big: { staff: 2, gems: 15 }, three: { gems: 2 }, coins: 1 };     // coins: so much of what the run paid once more

/* ---------------------------------------------------------- how hard it is */

/**
 * By stage: power, the 战力 (all attribute points of the team) it is made for; rep, the 信誉 an ordinary player has by then;
 * crowd, how many orders come, times ordersAt; rate, coins for one ringgit that is left. Found by tools/guardfit.cjs.
 */
export const STAGES = {
  power: [],
  rep: [],
  crowd: [],
  rate: [],
};
export const stageAt = (n) => { const i = Math.min(GUARD.stages, Math.max(1, n)) - 1; return { n: i + 1, power: STAGES.power[i], rep: STAGES.rep[i], crowd: STAGES.crowd[i], rate: STAGES.rate[i] }; };

/* ----------------------------------------------------- what a save may hold */

const plainRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const whole = (value, most = Infinity) => (Number.isFinite(value) && value >= 0 ? Math.min(most, Math.floor(value)) : 0);
export const freshGuard = () => ({ stage: 0, stars: {}, fed: 0, fast: 0, clean: 0, bosses: 0, take: [], team: [], posts: {} });
/** save.guard (guard.js) out of what was stored, whatever that is. */
export function readGuard(raw) {
  const own = freshGuard();
  if (!plainRecord(raw)) return own;
  own.stage = whole(raw.stage, GUARD.stages);
  for (const key of ['fed', 'fast', 'clean', 'bosses']) own[key] = whole(raw[key]);
  if (plainRecord(raw.stars)) for (const [n, stars] of Object.entries(raw.stars)) if (Number.isInteger(Number(n)) && Number(n) >= 1 && Number(n) <= own.stage && whole(stars, 3) > 0) own.stars[Number(n)] = whole(stars, 3);
  own.take = [...new Set((Array.isArray(raw.take) ? raw.take : []).filter((id) => Number.isInteger(id) && SKILLS[id]))].slice(0, GUARD.take);
  own.team = (Array.isArray(raw.team) ? raw.team : []).slice(0, GUARD.places[2]).map((id) => whole(id));
  if (plainRecord(raw.posts)) for (const [shop, last] of Object.entries(raw.posts)) if (plainRecord(last) && Number.isFinite(last.at) && whole(last.id) > 0) own.posts[shop] = { id: whole(last.id), at: last.at };
  return own;
}
/** What a member of staff has learned, out of what was stored: { gx?, gp? }. */
export function readLearned({ gx, gp }) {
  const points = Array.isArray(gp) && gp.length === 5 ? gp.map((n) => whole(n, 100)) : null;
  return { ...(whole(gx) > 0 && { gx: whole(gx) }), ...(points?.some((n) => n > 0) && { gp: points }) };
}
