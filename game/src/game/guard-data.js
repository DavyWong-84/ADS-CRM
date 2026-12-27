// 外卖守店: every number of it in one place. A takeaway shop stands on an altar in another world and orders come walking from
// all sides like monsters; the dishes cook and fly out by themselves, the player points where to. What is here is read by
// guard.js (the save: stages, team, skills, fees), guard-run.js (one run) and the pages. How hard a stage is stands in
// STAGES below, found by tools/guardfit.cjs with pretended hands: change a number up here, run that, and put its table in.
import { t } from '../lang/lang.js';

export const GUARD = {
  name: '外卖守店', stages: 100,
  crowd: 170,                             // on the picture at once, at most
  places: [2, 2, 20], twins: 2,           // on duty: at first, more after every fifth stage, at most; the same person so often at most
  take: 3, attack: 3, aid: 2,             // 守店技能, dishes that attack and dishes that help: so many come along
  needs: 3,                               // it opens when the player has learned so many dishes that attack
  focus: [3, 5, 7, 11],                     // with so many cards of one dish it becomes something else
  combo: { fast: 50, slow: 100, twice: 150, boom: 200 }, boom: 7,      // 连击: what so many without a late order bring; the last one again and again, for so many seconds
  carry: 0.82,                            // of the attack a dish for one had too much, so much goes on to the next one
  // it attacks by itself. A tap on orders helps: those within `reach` of it are marked for `calm` seconds (everything hurts them `aimed` times as much), and a small 飞饼 flies there at once, `by` of its attack, not more often than `every`. A tap where nobody is changes nothing
  calm: 1.2, reach: 3, aimed: 1.2, flick: { every: 0.35, by: 0.5 },
};

/* ---------------------------------------------------------------- stages */

const block = (n) => Math.ceil(n / 10);
/** 回合: so many heaps of orders, one after the other; the next one comes when this one is done, whatever the clock says (about 20 seconds). */
export const roundsAt = (n) => (n <= 10 ? 8 : n <= 20 ? 12 : n < 30 ? 15 : 20);
/** The levels of a run, each with a card: about one a round. */
export const levelsAt = (n) => ({ 8: 11, 12: 14, 15: 17, 20: 20 })[roundsAt(n)];
export const placesAt = (passed) => Math.min(GUARD.places[2], GUARD.places[0] + GUARD.places[1] * Math.floor(passed / 5));
/** The venues whose dishes an ordinary player has by then (tools/guardfit.cjs). */
export const venueAt = (n) => (n <= 10 ? 1 : n <= 45 ? 2 : n <= 75 ? 3 : 4);

/** What most of the orders of a stage are like: another dish is good against each. many: how many come, life: how much they stand, pace: how fast they walk. */
export const TRAITS = {
  plain: { name: '什么都有', many: 1, life: 1, pace: 1, tip: '专心加强一道菜' },
  many: { name: '单子多', many: 1.3, life: 0.76, pace: 1, tip: '范围菜一次扫一片' },
  thick: { name: '血厚', many: 0.62, life: 1.62, pace: 0.95, tip: '单体、暴击打得最痛' },
  quick: { name: '跑得快', many: 0.88, life: 0.82, pace: 1.28, tip: '控制菜拖住他们' },
};
const TURN = ['plain', 'many', 'thick', 'quick', 'thick', 'many', 'quick', 'thick', 'many', 'plain'];
export const traitAt = (n) => (n < 3 ? 'plain' : TURN[(n - 1) % 10]);

/** What is new, one thing at a time: the stage from which it comes. */
export const OPENS = { hurry: 3, gold: 6, double: 11, group: 31, urge: 51, veil: 71 };
/**
 * The orders. life: how much they stand, of an ordinary one; pace: how fast; size: on the picture; late: what one that gets
 * in takes, times that of an ordinary one; pays: how many orders it counts as on the bill; exp: for the levels of a run.
 */
export const KINDS = {
  plain: { name: '普通单', life: 1, pace: 1, size: 1, late: 1, pays: 1, exp: 1 },
  hurry: { name: '急单', text: '跑得快', life: 0.5, pace: 2.2, size: 1, late: 1, pays: 1, exp: 1 },
  gold: { name: '金单', text: '血厚，钱多', life: 3, pace: 0.85, size: 1.25, late: 1.5, pays: 6, exp: 3 },
  double: { name: '大份单', text: '血厚', life: 4.2, pace: 0.78, size: 1.5, late: 2, pays: 3, exp: 4 },
  group: { name: '团购', text: '送到后变三只', life: 2, pace: 0.9, size: 1.35, late: 2, pays: 2, exp: 2 },
  mini: { name: '团购', life: 0.45, pace: 1.15, size: 0.8, late: 0.5, pays: 1, exp: 0 },
  urge: { name: '催单包', text: '旁边的都变快', life: 2.4, pace: 1, size: 1.2, late: 1.5, pays: 2, exp: 2 },
  veil: { name: '隐藏单', text: '走近才看得到', life: 0.9, pace: 1.05, size: 1, late: 1, pays: 1, exp: 1 },
  packet: { name: '红包', harmless: true, life: 0.7, pace: 1.7, size: 1, late: 0, pays: 8, exp: 1 },
  rich: { name: '土豪单', life: 16, pace: 0.62, size: 1.7, late: 1, pays: 60, exp: 5 },
  swift: { name: '精英 · 跑得快', elite: true, life: 8, pace: 1.7, size: 1.55, late: 3, pays: 5, exp: 5 },
  stout: { name: '精英 · 血厚', elite: true, life: 20, pace: 0.75, size: 1.75, late: 3, pays: 6, exp: 6 },
  both: { name: '精英 · 两样都强', elite: true, life: 15, pace: 1.3, size: 1.75, late: 4, pays: 8, exp: 8 },
};
/** How many of a hundred orders are of a kind. */
export const sharesAt = (n) => {
  const b = block(n), from = (id, part) => (n >= OPENS[id] ? part : 0);
  return { hurry: from('hurry', Math.min(0.14, 0.07 + b * 0.008)), gold: from('gold', 0.012), double: from('double', Math.min(0.055, 0.03 + b * 0.003)), group: from('group', 0.03), urge: from('urge', 0.016), veil: from('veil', 0.1) };
};
/** The four bodies an order can have: what each stands. */
export const BODIES = [{ id: 'box', life: 162 }, { id: 'cup', life: 66 }, { id: 'bag', life: 96 }, { id: 'tiffin', life: 126 }];
/**
 * How many come in a round: a few in the first, more with every one, a crowd in the last. bend: how late it gets thick. They take
 * `pour` seconds to come, in the last round `more` longer; so much of them (hole) out of holes in the ground, from the second
 * round on, `heap` at once in the last. rest: seconds between two rounds. few: so much of a round may still walk about when the next begins; alone: so long a boss has the ground to himself before it does.
 */
export const FLOW = { first: 12, last: { 8: 90, 12: 130, 15: 160, 20: 200 }, bend: 1.15, pour: 11, more: 3, hole: 0.4, heap: 8, rest: 0.9, few: 0.06, alone: 10 };
export const PACE = 1.15, HARDER = 1.8;      // steps a second; so much more they stand at the end of a run than at its beginning

/* ---------------------------------------------------------------- events */

/** One or two in a run, each for so many seconds. good: it helps. */
export const EVENTS = {
  light: { name: '红绿灯', text: '全部停下 5 秒，绿灯就冲', from: 1, long: 8, good: true },
  rider: { name: '骑手大哥', text: '顺手带走一圈单', from: 1, long: 4, good: true },
  rain: { name: '大雨', text: '大家都慢，做菜也慢', from: 2, long: 12, good: false },
  football: { name: '足球决赛', text: '单子暴增，每单多赚五成', from: 4, long: 10, good: false },
  packets: { name: '新年红包', text: '红包满地跑，不会扣信誉', from: 5, long: 8, good: true },
  gas: { name: '瓦斯用完', text: '一道菜停火 8 秒', from: 7, long: 8, good: false },
  market: { name: '夜市开张', text: '全店手快三成', from: 9, long: 10, good: true },
  rich: { name: '土豪顾客', text: '送到土豪单，大把小费', from: 12, long: 14, good: true },
  lorry: { name: '罗里挡路', text: '一大群从同一边来', from: 16, long: 6, good: false },
  live: { name: '网红直播', text: '攻击多三成，单子也多', from: 20, long: 10, good: true },
};

/* ---------------------------------------------------------------- bosses */

export const BOSS = {
  every: 7, warn: 2.6, hits: 3, falls: 3.4,       // seconds between two of its tricks; to point at it in time; so many hits break it off; seconds it lies on the ground
  life: [4500, 12600], pace: 1.25, stop: 6.9,      // what it stands, small and big; steps a second; how near it comes
  miss: [0.08, 0.13], bite: 5, twice: 2.2, crack: 0.12,      // of the usual 信誉, when nobody broke it off; seconds between two bites at the altar; what counts more while it lies there; of its life when it falls
  held: 3, burnt: 0.15,                           // seconds staff can hold it up in all; of its life that the fire of the staff can take in all (dishes: `most` layers)
};
const small = (stage, id, name, skill, does, act, hit, body, hex) => ({ stage, size: 1, id, name, skill, does, act, hit, body, hex }), big = (...rest) => ({ ...small(...rest), size: 2 });
/**
 * One in every fifth stage. Each has one trick: `does` says what it is, `act` is what guard-run.js plays when nobody broke it
 * off. hit: what it takes with one bite at the altar, a share of the 信誉 an ordinary player has. body, hex: how it looks.
 */
export const BOSSES = [
  small(5, 'tiffin2', '双层饭盒', '瞪眼', '一道菜停火 4 秒', { lock: 4 }, 0.05, 'king', '#E8A21C'),
  big(10, 'tiffin3', '三层饭盒王', '跺脚', '快煮好的菜全部重来', { spill: 1 }, 0.07, 'king', '#E23A2E'),
  small(15, 'raincoat', '雨衣包', '泼水', '全部菜煮慢 5 秒', { slow: 5 }, 0.05, 'bag', '#F4B81E'),
  big(20, 'thunder', '打雷汤锅', '跳电', '全部停火 3 秒', { stop: 3 }, 0.07, 'cup', '#7A4BE0'),
  small(25, 'soupbag', '胖汤包', '封菜', '一道菜停火 5 秒', { lock: 5 }, 0.06, 'cup', '#E8622B'),
  big(30, 'barrel', '大货桶', '叫人', '叫来 12 张单', { call: 12 }, 0.08, 'box', '#2E8BE0'),
  small(35, 'lorry', '喇叭罗里', '按喇叭', '叫来 8 张单', { call: 8 }, 0.05, 'box', '#F0A020'),
  big(40, 'convoy', '车队队长', '开路', '全部单快跑 4 秒', { rush: 4 }, 0.07, 'hurry', '#2FA35A'),
  small(45, 'editor', '改单纸', '改单', '旁边的单回满血', { mend: 1 }, 0.05, 'bag', '#8A97A8'),
  big(50, 'bowl', '加料碗王', '回血', '自己回血 8%', { heal: 0.08 }, 0.08, 'cup', '#D9306B'),
  small(55, 'trio', '团购包', '拉队友', '旁边的单血多一倍', { buff: 1 }, 0.05, 'bag', '#B04BD6'),
  big(60, 'carton', '团购箱王', '分身', '分出 10 只小单', { split: 10 }, 0.08, 'box', '#C98A3E'),
  small(65, 'helmet', '罢工头盔', '罢工', '员工技能慢 8 秒', { strike: 8 }, 0.06, 'hurry', '#E5342B'),
  big(70, 'badreview', '差评王', '差评', '信誉再掉一截', { roar: 0.12 }, 0.08, 'box', '#3A2A4E'),
  small(75, 'ninja', '蒙面包', '隐身', '3 秒打不到', { hide: 3 }, 0.06, 'bag', '#3E4A6B'),
  big(80, 'shadow', '黑影饭盒王', '瞬移', '一步跳到祭坛边', { jump: 1 }, 0.09, 'king', '#5A3AA8'),
  small(85, 'phone', '催命电话', '响铃', '大招慢 10 秒', { ring: 10 }, 0.06, 'cup', '#23B5C9'),
  big(90, 'clock', '催单王', '掀桌', '菜全部重来，员工技能也重来', { spill: 1, strike: 6 }, 0.09, 'hurry', '#F0742A'),
  small(95, 'tin', '铁皮饭盒', '盖盖子', '挡掉 6 下', { shield: 6 }, 0.06, 'king', '#8FA6B8'),
  big(100, 'overlord', '外卖大魔王', '回血＋差评＋掀桌', '三招轮流来', { heal: 0.06, roar: 0.12, spill: 1, turns: 1 }, 0.1, 'king', '#B01E5A'),
];
/** From this stage on a boss, and the small ones he brings, cannot be controlled: he is not stunned, slowed, blinded, held or pushed. What hurts, burns or breaks off his trick works as before. */
export const FIRM = 50;
export const isFirm = (boss) => !!boss && boss.stage >= FIRM;
export const bossOf = (n) => BOSSES.find(({ stage }) => stage === n) ?? null;
/** The bosses, who are no part of the rounds: [{ at: after which round, size }]; each comes as soon as all orders of that round are on the ground, however many are still walking. The small ones of a big stage are those from fifteen and from five stages before; a small one beaten brings three cards more to choose from. */
export const bossesAt = (n) => {
  const own = bossOf(n), last = roundsAt(n), at = [Math.round(last * 0.35), Math.round(last * 0.7 - 0.01)];      // of 20 rounds the 7th and the 14th
  if (!own) return [];
  return own.size === 1 ? [{ ...own, at: at[1] }] : [{ ...(bossOf(n - 15) ?? bossOf(n - 5)), at: at[0] }, { ...bossOf(n - 5), at: at[1] }, { ...own, at: last }];
};
/** Élites: no tricks, but quicker, or stronger, or both. How many in a stage, and of what kind. */
export const elitesAt = (n) => (n % 10 === 0 ? 4 + Math.floor(block(n) / 2) : n % 5 === 0 ? 2 + Math.floor(block(n) / 3) : 0);
export const eliteKinds = (n) => (n < 15 ? ['swift'] : n < 45 ? ['swift', 'stout'] : ['swift', 'stout', 'both']);

/* ------------------------------------------------------------------ food */

/** By kind of dish; who is good at it (face, staff.js CREW). */
export const TYPES = {
  drink: { name: '饮料点心', good: [8, 1] }, noodle: { name: '粉面饭', good: [11, 7] }, fry: { name: '小炒', good: [0, 2] }, sea: { name: '海鲜', good: [4, 5] }, roast: { name: '烧腊炖品', good: [6, 9] },
};
/**
 * 攻击模式: what a dish is for. Each has one and only one, nothing is mixed: 单体 hits one hard; 范围 hits many softly; 暴击 is slow, but
 * every so often one hit counts for three; 持续伤害 hardly hurts at first and then burns, layer upon layer; 单体控制 holds one for long;
 * 范围控制 slows, blinds, throws back or gathers a whole patch. 普通攻击 is the shop's own, 飞饼: always there, quick and weak. every: seconds to cook one, for all dishes of the kind.
 */
export const ROLES = {
  base: { name: '普通攻击', hex: '#C98A10', every: 1 },
  one: { name: '单体', hex: '#D8402A', every: 3 }, many: { name: '范围', hex: '#E08A12', every: 4 }, crit: { name: '暴击', hex: '#B8860B', every: 5 }, burn: { name: '持续伤害', hex: '#A8328E', every: 4 },
  hold: { name: '单体控制', hex: '#2E8BD8', every: 5 }, holds: { name: '范围控制', hex: '#1F8FA8', every: 5 }, aid: { name: '辅助', hex: '#2C9C74' },
};
/**
 * 特性: besides its way of attacking every dish has something of its own that really does something, not only looks. The colours are fixed:
 * 燃烧 red, 熏 violet (both go on hurting, each heaps up its own layers and both can burn at once), 冰冻 blue (walks slowly), 晕眩 stars (stands still), 看不到路 black (walks about),
 * 暴击 gold. Only a dish of 暴击 ever has a critical hit: never what burns, smokes, freezes or stuns, and no card, staff or 大招 gives one.
 */
export const FEATS = {
  back: { name: '回旋', hex: '#C98A10', text: '去回各打一次' }, chase: { name: '连炒', hex: '#D8402A', text: '同一单连着炒，越打越痛' }, punch: { name: '重拳', hex: '#8A4A28', text: '还满血的单多痛一半；送完还有力，再打旁边那单' },
  sides: { name: '两面煎', hex: '#C98A10', text: '盖下去打一次，翻面再打一次' }, more: { name: '越丢越多', hex: '#C26A1A', text: '第一轮 1 粒，一轮多一粒，到 5 粒再从头来' }, spout: { name: '连喷', hex: '#B08A10', text: '一口气喷四秒，自己转去单子最多的那边' },
  crack: { name: '破壳', hex: '#D99A00', text: '直接砸中的最痛，蛋液溅到旁边的少一点' }, blind: { name: '看不到路', hex: '#4A3024', text: '黑到找不到店，乱走几秒' }, frost: { name: '冰冻', hex: '#2E8BE0', text: '晕一下，醒来还冻到走得很慢' }, snare: { name: '缠绕', hex: '#2F8F3B', text: '缠越久走越慢' },
  fire: { name: '燃烧', hex: '#E0301E', text: '一直扣血，可以叠层' }, smoke: { name: '熏', hex: '#8A3FD0', text: '一直扣血，可以叠层，能跟燃烧一起扣' }, crit: { name: '暴击', hex: '#D98A00', text: '四成机会打出三倍' }, pierce: { name: '穿透', hex: '#B08A10', text: '一条线全中，不会变弱' },
  crowd: { name: '挤爆', hex: '#D9478F', text: '越多单挤在一起越痛' }, chain: { name: '连锁', hex: '#C98A10', text: '一单接一单传过去' }, lift: { name: '捞起', hex: '#E07B1A', text: '整圈捞起来，抛回远处' }, pull: { name: '聚拢', hex: '#D9402E', text: '把散开的吸到一起' }, big: { name: '专砸大只', hex: '#B84A1A', text: '精英怪和 boss 多痛四成' },
};
/**
 * Only whole dishes come along, those the player has learned in the kitchen, and not every dish: here is what each does. No two
 * attack in the same way. mode: how it flies (guard-run.js) and looks (ui/guardview.js).
 *  hit     attack of one touch                    n      how many at once
 *  R       how wide it is, or how far it reaches  hops   jumps to so many
 *  crit    chance of a critical hit, hurt what it counts: only 暴击
 *  burn    attack of one layer in a second, long the seconds it burns, most so many layers at most, adds layers with one touch, stay the seconds it lies or swims there: only 持续伤害
 *  slows   walks slowly for so many seconds, at `chill` of its pace (knots: and slower with every touch); stuns: cannot move for so many; blinds: does not see the way and walks about for so many; lifts: thrown back so many steps; long: pulls them together for so many
 *  aside   what those beside the one it hits get of it
 *  feat    what is its own (FEATS): chase, so much more with every touch of the same order; fresh, so much more while nobody has touched it; crowd, so much more for every other one it hits; big, so much more for élites and bosses
 *  good    the stages it is best in (TRAITS)
 *  tops    the cards it can have, and how often each
 * The first venue has the four plain ones, three for one order and one for many; what stuns, blinds, burns or has critical hits comes with the later venues. What a dish does has to go
 * with what it is: hot ones burn, ice is a drink, black coffee takes the sight, belacan smokes.
 */
export const FOOD = {
  roti: { name: '飞饼', price: 4.5, type: 'drink', role: 'base', mode: 'disc', feat: 'back', does: '店里一直丢，飞出去再转回来，来回都算', hex: '#FFB01F', hit: 30, n: 1, R: 0.8, tops: { hit: 4, every: 3, n: 3, R: 5 } },
  // 路边炒档
  ckt: { name: '炒粿条', type: 'noodle', role: 'one', mode: 'fling', feat: 'chase', does: '一镬甩过去，一单一单打', hex: '#FF4B2E', hit: 210, chase: 0.15, n: 1, R: 0.6, good: ['thick', 'quick'], tops: { hit: 5, every: 4, n: 3 } },
  hokkien: { name: '福建面', type: 'noodle', role: 'one', every: 5, mode: 'shot', feat: 'punch', does: '一大团黑面直直打过去，慢，但是最重', hex: '#8A4A28', hit: 440, fresh: 0.5, n: 1, R: 0.5, good: ['thick'], tops: { hit: 5, every: 4, n: 3 } },
  ohchien: { name: '蚝煎', type: 'fry', role: 'many', mode: 'flip', feat: 'sides', does: '一大片盖下去，翻面再盖一次', hex: '#E0A030', hit: 78, n: 1, R: 2.3, good: ['many', 'quick'], tops: { hit: 4, every: 3, n: 3, R: 4 } },
  carrotcake: { name: '炒萝卜糕', type: 'fry', role: 'one', mode: 'steps', feat: 'more', does: '一粒打一单，一轮比一轮多一粒', hex: '#F2C14A', hit: 84, n: 1, R: 0.5, good: ['many', 'quick'], tops: { hit: 5, every: 4, n: 3 } },
  // 茶室
  wantan: { name: '云吞面', type: 'noodle', role: 'many', every: 5, mode: 'spout', feat: 'spout', does: '云吞连汤直线喷四秒，喷到的全中', hex: '#E9C98A', hit: 33, stay: 4, n: 1, R: 0.75, good: ['thick'], tops: { hit: 4, every: 3, n: 3, R: 3 } },
  cham: { name: '鸳鸯', type: 'drink', role: 'hold', mode: 'ice', feat: 'frost', does: '一粒大冰块，专砸最壮的', hex: '#5CC4F2', hit: 2100, n: 1, R: 0.6, stuns: 1, slows: 2, chill: 0.45, good: ['thick'], tops: { hit: 4, every: 3, n: 3, stuns: 4 } },
  kopi: { name: '咖啡', type: 'drink', role: 'holds', mode: 'ink', feat: 'blind', does: '泼一团黑咖啡，里面的看不到路', hex: '#4A3024', hit: 96, n: 1, R: 2.6, blinds: 2.7, long: 1.6, good: ['many', 'quick'], tops: { hit: 4, every: 3, n: 3, R: 4, blinds: 4 } },
  eggs: { name: '生熟蛋', type: 'drink', role: 'many', mode: 'shell', feat: 'crack', does: '像大炮一样抛出去，砸中就破壳', hex: '#FFC21E', hit: 280, aside: 0.4, n: 1, R: 2, good: ['thick', 'many'], tops: { hit: 4, every: 3, n: 3, R: 4 } },
  currymee: { name: '咖喱面', type: 'noodle', role: 'burn', mode: 'pool', feat: 'fire', does: '泼一滩咖喱，踩越久烧得越旺', hex: '#F0941C', hit: 12, n: 1, R: 2.5, burn: 18, long: 3, most: 6, adds: 1, stay: 3, good: ['many'], tops: { burn: 5, every: 3, n: 3, R: 4, long: 3, most: 3 } },
  // 大炒
  friedrice: { name: '蛋炒饭', type: 'noodle', role: 'many', mode: 'pierce', feat: 'pierce', does: '一条线穿过去，一路全中', hex: '#F4DE8E', hit: 240, n: 1, R: 0.9, good: ['thick'], tops: { hit: 5, every: 4, n: 3, R: 2 } },
  kangkung: { name: '马来风光', type: 'fry', role: 'holds', mode: 'vine', feat: 'snare', does: '蕹菜缠住一片，缠越久走越慢', hex: '#3FAE46', hit: 96, n: 1, R: 2.6, slows: 1.6, chill: 0.55, knots: 0.1, long: 1.6, good: ['many'], tops: { hit: 4, every: 3, n: 3, R: 4, slows: 4 } },
  gulurou: { name: '咕噜肉', type: 'fry', role: 'crit', mode: 'bounce', feat: 'crit', does: '一粒弹八下，下下可能暴击', hex: '#FF7A3C', hit: 54, n: 1, R: 0, crit: 0.4, hurt: 3, hops: 8, good: ['thick'], tops: { hit: 3, every: 3, n: 3, hops: 4, crit: 4, hurt: 4 } },
  steamfish: { name: '清蒸鱼', type: 'sea', role: 'burn', mode: 'orbit', feat: 'fire', does: '围着店游，碰一下烫一层', hex: '#7FC8D8', hit: 9, n: 2, R: 0.95, burn: 18, long: 3, most: 6, adds: 1, stay: 3.2, good: ['many', 'quick'], tops: { burn: 5, every: 3, n: 4, R: 3, long: 3, most: 3 } },
  sambalprawn: { name: '参巴虾', type: 'sea', role: 'burn', mode: 'flame', feat: 'fire', does: '点着两单，送完再传给旁边', hex: '#F03A22', hit: 78, n: 2, R: 2, burn: 44, long: 6, most: 9, adds: 3, good: ['thick'], tops: { burn: 5, every: 3, n: 3, R: 3, long: 3, most: 3 } },
  // 酒楼
  roastduck: { name: '烧鸭', type: 'roast', role: 'crit', mode: 'dash', feat: 'crit', does: '整只冲出去，再冲回来', hex: '#C8541E', hit: 540, n: 1, R: 2.6, crit: 0.4, hurt: 3, good: ['thick'], tops: { hit: 3, every: 3, n: 3, crit: 4, hurt: 4 } },
  kamheongcrab: { name: '甘香蟹', type: 'sea', role: 'burn', mode: 'crawl', feat: 'smoke', does: '横着爬出去，峇拉煎香到呛，走到哪里熏到哪里', hex: '#8A3FD0', hit: 9, n: 1, R: 1.7, burn: 25, long: 3, most: 7, adds: 1, stay: 3.6, good: ['many', 'thick'], tops: { burn: 5, every: 3, n: 3, R: 4, long: 3, most: 3 } },
  peachbuns: { name: '寿桃包', type: 'drink', role: 'many', mode: 'bomb', feat: 'crowd', does: '丢进最挤的地方炸开，越挤越痛', hex: '#FF8FB4', hit: 114, crowd: 0.06, n: 1, R: 2.4, good: ['quick'], tops: { hit: 4, every: 3, n: 3, R: 4 } },
  butterprawn: { name: '奶油虾', type: 'sea', role: 'many', mode: 'arc', feat: 'chain', does: '两条金丝，一条连七单', hex: '#FFD24A', hit: 138, n: 2, R: 3.4, hops: 7, good: ['many'], tops: { hit: 4, every: 3, n: 2, hops: 5 } },
  yeesang: { name: '捞生', type: 'sea', role: 'holds', mode: 'nova', feat: 'lift', does: '捞啊！一圈全部捞起来抛远', hex: '#E07B1A', hit: 45, n: 1, R: 5.2, lifts: 1.6, good: ['many', 'quick'], tops: { hit: 4, every: 4, R: 4, lifts: 4 } },
  bbqpork: { name: '蜜汁叉烧', type: 'roast', role: 'holds', mode: 'pull', feat: 'pull', does: '香味把一片单吸在一起', hex: '#D9402E', hit: 51, n: 1, R: 3.2, long: 1, good: ['quick'], tops: { hit: 5, every: 3, n: 2, R: 4, long: 3 } },
  roastcombo: { name: '烧味双拼', type: 'roast', role: 'many', mode: 'rain', feat: 'big', does: '一碟烧味从天上掉，专砸大只的', hex: '#E0702A', hit: 120, big: 0.4, n: 5, R: 1.35, good: ['thick'], tops: { hit: 4, every: 3, n: 5, R: 3 } },
  // these do not attack
  teh: { name: '拉茶', type: 'drink', role: 'aid', aid: 'fast', hex: '#3FA7FF', every: 9, by: 0.45, long: 4.5, does: '做菜加快' },
  toast: { name: '咖椰吐司', type: 'drink', role: 'aid', aid: 'money', hex: '#9AB02E', every: 12, by: 0.5, long: 6, does: '多赚五成' },
  bkt: { name: '肉骨茶', type: 'roast', role: 'aid', aid: 'heal', hex: '#22B573', every: 9, by: 0.05, does: '补信誉' },
};
for (const food of Object.values(FOOD)) food.every ??= ROLES[food.role].every;
export const FOOD_IDS = Object.keys(FOOD);
export const attacks = (id) => FOOD[id].role !== 'aid';
export const BASE = 'roti';               // 普通攻击: comes along to every run and takes no place
/** Better ingredients (食材卡 普通, 上等, 极品): more attack, a little wider. */
export const GRADED = { hit: [1, 1.15, 1.32], R: [1, 1.05, 1.1] };        // hit: also what burns
/** With so many cards of one dish (GUARD.focus) it becomes something else, and stays of its kind: a name, and what grows. hit, R and burn multiply; the others are added (again: goes twice; through: goes on through so many). */
export const EVOLVES = {
  roti: [['双面煎', { hit: 1.35 }], ['千层飞饼', { n: 1, again: 1 }], ['满天飞饼', { n: 2, hit: 1.35 }]],
  ckt: [['猛火炒', { hit: 1.4 }], ['双镬齐炒', { n: 1 }], ['镬气冲天', { n: 1, hit: 1.6 }]],
  hokkien: [['弹牙面团', { hit: 1.4 }], ['双股面', { n: 1 }], ['黑酱重拳', { n: 1, hit: 1.6 }]],
  ohchien: [['大颗生蚝', { hit: 1.4 }], ['加蛋加大', { R: 1.2, hit: 1.2 }], ['连环蚝煎', { n: 1, hit: 1.4 }]],
  carrotcake: [['金黄粿', { hit: 1.4 }], ['加料粿', { n: 2 }], ['暴雨粿', { n: 2, hit: 1.4 }]],
  wantan: [['皮薄馅多', { hit: 1.4 }], ['双管云吞', { n: 1 }], ['云吞瀑布', { n: 1, hit: 1.3, R: 1.25 }]],
  cham: [['大冰砖', { hit: 1.4, stuns: 0.3 }], ['双冰鸳鸯', { n: 1 }], ['冰河鸳鸯', { n: 2, hit: 1.4, slows: 1 }]],
  kopi: [['浓黑咖啡', { R: 1.2, hit: 1.4 }], ['黑到没有路', { blinds: 0.6, hit: 1.6 }], ['黑咖啡海', { n: 1, hit: 1.6 }]],
  eggs: [['双黄蛋', { hit: 1.4 }], ['连珠蛋炮', { n: 1 }], ['满天蛋雨', { n: 2, hit: 1.4, R: 1.15 }]],
  currymee: [['浓咖喱', { burn: 1.35 }], ['滚滚咖喱', { n: 1, R: 1.15 }], ['咖喱火海', { n: 1, burn: 1.35, most: 4, R: 1.15 }]],
  friedrice: [['粒粒分明', { hit: 1.4 }], ['三线炒饭', { n: 2 }], ['黄金炒饭', { n: 2, hit: 1.3, R: 1.3 }]],
  kangkung: [['大把蕹菜', { R: 1.25, hit: 1.3 }], ['缠住不放', { slows: 1, hit: 1.5 }], ['蕹菜丛林', { n: 2, hit: 1.3 }]],
  gulurou: [['爆汁肉丸', { hit: 1.4 }], ['连环肉丸', { n: 1, hops: 2 }], ['肉丸雨', { n: 2, crit: 0.15, hurt: 0.5 }]],
  steamfish: [['大火蒸鱼', { burn: 1.35, R: 1.15 }], ['双圈鱼', { n: 1, again: 1 }], ['鱼群', { n: 2, burn: 1.35, most: 4 }]],
  sambalprawn: [['加辣虾', { burn: 1.4 }], ['火烧虾', { n: 1, most: 3 }], ['火龙虾王', { n: 2, burn: 1.4, most: 4 }]],
  roastduck: [['脆皮鸭', { hit: 1.4 }], ['双鸭齐飞', { n: 1 }], ['火凤烧鸭', { n: 1, R: 1.3, crit: 0.15, hurt: 0.6 }]],
  kamheongcrab: [['加料峇拉煎', { burn: 1.35 }], ['双蟹横行', { n: 1 }], ['蟹王出巡', { n: 1, burn: 1.35, most: 4 }]],
  peachbuns: [['流沙包', { hit: 1.4, R: 1.1 }], ['连环寿包', { n: 1, hit: 1.15 }], ['蟠桃大会', { n: 2, hit: 1.3 }]],
  butterprawn: [['多加奶油', { hit: 1.35 }], ['金丝连环', { hops: 4 }], ['金丝满天', { n: 1, hit: 1.35, hops: 2 }]],
  yeesang: [['捞高一点', { R: 1.2, hit: 1.4 }], ['越捞越远', { lifts: 0.5, hit: 1.6 }], ['一路捞到发', { again: 1, hit: 1.6 }]],
  bbqpork: [['蜜汁加厚', { hit: 1.6 }], ['香味四溢', { R: 1.25, long: 0.5 }], ['叉烧漩涡', { n: 1, hit: 1.8 }]],
  roastcombo: [['三拼', { hit: 1.35 }], ['五拼', { n: 3 }], ['满天烧味', { n: 5, hit: 1.25 }]],
};

/** The fourth time, only in the long runs: the same for all of a kind. */
const LAST = { base: { n: 2, hit: 1.4 }, many: { n: 1, hit: 1.5 }, one: { n: 1, hit: 1.5 }, crit: { crit: 0.1, hurt: 1 }, burn: { burn: 1.3, most: 6 }, hold: { n: 1, hit: 1.4, stuns: 0.5 }, holds: { R: 1.15, hit: 1.8 } };
for (const [id, list] of Object.entries(EVOLVES)) list.push([null, LAST[FOOD[id].role]]);
/** What a dish is called when it has evolved so many times (0: once): the last one is the dish itself, made by a god. */
export const evolvedName = (id, at) => EVOLVES[id][at][0] ?? t`神级${FOOD[id].name}`;

/* ----------------------------------------------------------------- staff */

/** By grade, D C B A S (SS and SSS wait for their day). cap: highest level, and the most points in one attribute; base: points to begin with; good: how much faster their kind of dish is. */
export const RANK = { cap: [20, 35, 50, 70, 100, 100, 100], base: [20, 30, 40, 50, 60, 80, 100], good: [0.03, 0.04, 0.06, 0.08, 0.1, 0.12, 0.15] };
export const STAR_LIFT = 0.03;           // each star of an S: so much more of all five
export const PER_LEVEL = 4;               // points of his own with every level
export const LEVEL = { exp: 240, at: 4.72, power: 1.55 };     // exp for level L: exp * (L / at) ^ power
export const EXP = { post: 10, hours: 12, run: (n) => 60 + 2 * roundsAt(n) };     // an hour in a shop (one from each, for so many hours without a look), a run
/** What everybody brings along, in tenths: 力量 敏捷 手艺 精力 魅力. Who is not here does not work for 外卖. */
export const TALENT = {
  0: [3, 2, 3, 1, 1], 1: [1, 2, 2, 1, 4], 2: [3, 3, 1, 2, 1], 4: [1, 1, 3, 4, 1], 5: [1, 2, 3, 1, 3], 6: [4, 2, 1, 2, 1], 7: [1, 3, 3, 1, 2], 8: [2, 4, 1, 1, 2], 9: [1, 4, 1, 3, 1], 11: [4, 1, 1, 3, 1],
};
/**
 * What the points of the whole team do for every dish: 力量 its attack, 敏捷 how fast it cooks, 手艺 what it is best at (guard-run.js skilled), 精力 the 信誉
 * (REP), 魅力 the money. The first points do most.
 */
export const teamPowers = ({ strength, agility, craft, charm }) => ({
  hit: (1 + strength / 60) ** 0.5,
  fast: 1 + (0.4 * agility) / (agility + 600),
  craft: (0.4 * craft) / (craft + 600),
  price: 1 + (0.25 * charm) / (charm + 600),
});
/** 信誉 at the start: energy is that of the whole team, levels those of all shops together. */
export const REP = { base: 100, energy: 0.1, shop: 2 };

/* ---------------------------------------------------------------- skills */

const SHARE = [0.3, 0.38, 0.46, 0.55, 0.66, 0.82, 1], of = (top, digits = 1) => SHARE.map((part) => Number((top * part).toFixed(digits)));     // D C B A S SS SSS: from the top down, so that a new grade never breaks the old bosses
const secs = (by) => Math.round(by * 10) / 10, parts = (by) => Math.round(by * 100);
/** 守店技能, by face. They come by themselves. does: guard-run.js; every: seconds; many: orders at once, nearest to the door first; by: how much; good: what pretended hands think of it. */
export const SKILLS = {
  8: { name: '拉茶拉长', does: 'slow', kind: '延时', every: 21, many: [20, 26, 32, 40, 60, 80, 170], by: of(7.5), good: 6, text: (by, n) => t`${n} 单走慢 ${secs(by)} 秒` },
  7: { name: '算盘一响', does: 'count', kind: '延时', every: 24, many: [16, 20, 26, 34, 50, 70, 170], by: of(6), good: 4, text: (by, n) => t`${n} 单走慢 ${secs(by)} 秒，这时多赚三成` },
  1: { name: '甜笑迷人', does: 'stun', kind: '晕眩', every: 26, many: [18, 24, 30, 38, 55, 75, 170], by: of(4), good: 6, text: (by, n) => t`${n} 单晕眩 ${secs(by)} 秒` },
  0: { name: '火花四溅', does: 'spark', kind: '晕眩', every: 23, many: [10, 13, 16, 20, 28, 36, 50], by: of(3), good: 6, text: (by, n) => t`${n} 单晕眩 ${secs(by)} 秒，再烧一下` },
  9: { name: '紧急灭火', does: 'freeze', kind: '晕眩', every: 18, many: [8, 11, 14, 18, 26, 36, 60], by: of(5.5), good: 6, text: (by, n) => t`门口的 ${n} 单晕眩 ${secs(by)} 秒` },
  11: { name: '肚皮一顶', does: 'back', kind: '推回', every: 21, many: [16, 22, 28, 36, 50, 70, 170], by: of(6.5), good: 5, text: (by, n) => t`${n} 单推远 ${secs(by)} 步` },
  2: { name: '双镬齐开', does: 'twice', kind: '双份', every: 18, by: of(3.4), good: 7, text: (by) => t`马上多出 ${Math.max(1, Math.round(by))} 轮菜` },
  4: { name: '十全大补汤', does: 'heal', kind: '信誉', every: 27, by: of(0.15, 3), good: 4, text: (by) => t`信誉补 ${parts(by)}%` },
  6: { name: '龙火超辣', does: 'fire', kind: 'boss', every: 20, by: of(5), long: 4, good: 6, text: (by) => t`喷火：最挤的一边烧 4 秒，烧 boss 也行` },
  5: { name: '拉着聊天', does: 'chat', kind: 'boss', every: 24, many: [8, 10, 12, 16, 22, 30, 50], by: of(4.5), good: 4, text: (by) => t`拉住 boss 和身边的单 ${secs(by)} 秒` },
};
export const SKILL_KINDS = { 延时: '#2E8BE0', 晕眩: '#D9478F', 推回: '#2F8F6B', 双份: '#E07B1A', 信誉: '#23A05B', boss: '#C23B34' };
export const REST = 2.5;                  // seconds after a 晕眩 before the same order can be stunned again
/** A card of somebody who came along makes his skill so much stronger and so much sooner, so often at most. */
export const OWN = { by: 0.2, every: 0.9, most: 2 };

/**
 * 合体技能: both came along and each has had a card of his own; then the next cards offer it. One in a run; it takes the place
 * of both skills, comes every so many seconds and is as strong as the weaker of the two.
 */
export const FUSIONS = [
  { id: 'icetea', faces: [8, 1], name: '冰火拉茶', text: '全场晕一下，再冻到走慢', every: 17, does: 'icetea' },
  { id: 'woks', faces: [0, 2], name: '双镬爆炒', text: '连出三轮菜，攻击多五成', every: 16, does: 'woks' },
  { id: 'returns', faces: [7, 11], name: '退货大行动', text: '全场推回起点', every: 19, does: 'returns' },
  { id: 'hush', faces: [6, 5], name: '辣到讲不出话', text: 'boss 出不了招，还一直烧', every: 18, does: 'hush' },
  { id: 'oldname', faces: [4, 9], name: '老字号保障', text: '补信誉，6 秒内超时不扣', every: 22, does: 'oldname' },
  { id: 'hell', faces: [0, 6], name: '地狱辣椒', text: '祭坛一圈烧 6 秒', every: 17, does: 'hell' },
];

/* ------------------------------------------------------------ 头家大招 */

/** What the player's own 头家 does when the button is pressed: again after `every` seconds. */
export const ULTS = {
  chen: { name: '扇风起火', text: '7 秒疯狂出餐', does: 'fan', long: 7, by: 2.6 },
  lin: { name: '时间管理', text: '全场停住 5 秒', does: 'time', long: 5 },
  mei: { name: '全部加料', text: '8 秒攻击两倍', does: 'more', long: 8, by: 2 },
  hui: { name: '极速外送', text: '身边的单马上送到', does: 'swift', by: 16 },
};
export const ULT = { every: 40, first: 20 };

/* ------------------------------------------------------- cards in a run */

export const RARE = ['普通', '稀有', '史诗', '合体'];
export const ODDS = [6, 3.4, 1.9];                      // how often a card of each comes up, against the others
/** What a card does to one dish: small steps, about a tenth each. add: is added, else it multiplies. */
export const STEPS = {
  hit: { name: '攻击', rare: 0, by: 1.1 }, every: { name: '速度', rare: 0, by: 0.93 }, crit: { name: '暴击', rare: 0, add: 0.06 }, hurt: { name: '暴击伤害', rare: 0, add: 0.25 },
  R: { name: '范围', rare: 1, by: 1.11 }, hops: { name: '弹跳', rare: 1, add: 1 }, burn: { name: '每层伤害', rare: 0, by: 1.12 }, long: { name: '持续时间', rare: 1, add: 0.6 }, most: { name: '最多叠层', rare: 1, add: 1 }, slows: { name: '走慢时间', rare: 1, add: 0.3 }, stuns: { name: '晕眩时间', rare: 1, add: 0.15 }, blinds: { name: '乱走时间', rare: 1, add: 0.3 }, lifts: { name: '抛多远', rare: 1, add: 0.25 }, n: { name: '数量', rare: 2, add: 1 },
};
/** Cards for the whole shop. */
export const SHOP = {
  hit: { name: '全店加料', what: '全部攻击', rare: 1, by: 1.06, most: 3 }, every: { name: '全店手快', what: '全部速度', rare: 1, by: 1.05, most: 3 },
  thick: { name: '老字号', what: '信誉上限', rare: 1, by: 0.12, most: 2 }, mend: { name: '好评', what: '补信誉', rare: 0, by: 0.25, most: 1 }, life: { name: '金招牌', what: '信誉到 0 救一次', rare: 2, by: 0.3, most: 1 },
};
/** Exp for a level is what the orders of that stretch of the run bring (guard-run.js), so that the levels keep step with the rounds, however many come: about one a round. from: rounds until the first card; last: so much of the last round is over when the last one comes. A boss is none of a round's and brings no exp. */
export const LEARN = { from: 0.85, last: 0.2 };

/* ------------------------------------------------------------------ fees */

/** All of them from the first day; each comes down by a goal of its own (`goals`: of `by`, the counters in save.guard). */
export const MARKUP = 1.3, TAX = 0.08;
export const FEES = {
  deal: { name: '优惠', steps: [0.15, 0.12, 0.09, 0.06], by: 'fed', goals: [20000, 120000, 400000], goal: (n) => t`送成 ${n} 单` },
  kept: { name: '平台抽成', steps: [0.3, 0.29, 0.28, 0.27, 0.26, 0.25], by: 'stage', goals: [20, 40, 60, 80, 100], goal: (n) => t`打完第 ${n} 关` },
  ads: { name: '广告', steps: [0.05, 0.035, 0.02, 0.01], by: 'best', goals: [300, 700, 1500], goal: (n) => t`连击 ${n}` },
  rank: { name: '排名', steps: [0.03, 0.02, 0.01, 0], by: 'three', goals: [10, 25, 45], goal: (n) => t`${n} 关拿 3 星` },
  ride: { name: '骑手补贴', rm: true, steps: [1.5, 1, 0.5, 0], by: 'clean', goals: [5, 20, 40], goal: (n) => t`${n} 场零超时` },
  box: { name: '包装盒', rm: true, steps: [0.5, 0.4, 0.3, 0.2], by: 'bosses', goals: [8, 20, 40], goal: (n) => t`打赢 ${n} 只 boss` },
};
export const FEE_ORDER = Object.keys(FEES);

/* --------------------------------------------------------------- rewards */

/** The first time a stage is won, and the first time with three stars. A 员工卡 is a member of staff drawn for nothing. */
export const FIRST = { small: { staff: 1, gems: 30 }, big: { staff: 2, gems: 80 }, three: { gems: 10 }, coins: 1, joker: { 50: 1, 100: 1 } };

/* ---------------------------------------------------------- how hard it is */

/**
 * By stage: power, the 战力 (all attribute points of the team) it is made for; rep, the 信誉 an ordinary player has by then;
 * tough, how much an order stands; crowd, how many come; rate, coins for one ringgit that is left. Found by tools/guardfit.cjs.
 */
export const STAGES = {
  power: [60, 90, 120, 150, 180, 214, 248, 282, 316, 350, 405, 460, 515, 570, 625, 680, 735, 790, 845, 900, 980, 1060, 1140, 1220, 1300, 1380, 1460, 1540, 1620, 1700, 1790, 1880, 1970, 2060, 2150, 2240, 2330, 2420, 2510, 2600, 2700, 2800, 2900, 3000, 3100, 3200, 3300, 3400, 3500, 3600, 3660, 3720, 3780, 3840, 3900, 3960, 4020, 4080, 4140, 4200, 4250, 4300, 4350, 4400, 4450, 4500, 4550, 4600, 4650, 4700, 4760, 4820, 4880, 4940, 5000, 5060, 5120, 5180, 5240, 5300, 5340, 5380, 5420, 5460, 5500, 5540, 5580, 5620, 5660, 5700, 5720, 5740, 5760, 5780, 5800, 5820, 5840, 5860, 5880, 5900],
  rep: [102, 103, 104, 105, 106, 106, 107, 108, 109, 110, 112, 113, 115, 116, 118, 119, 121, 122, 124, 125, 128, 130, 133, 135, 138, 140, 143, 145, 148, 150, 153, 155, 158, 160, 163, 165, 168, 170, 173, 175, 178, 181, 184, 187, 190, 193, 196, 199, 202, 205, 207, 208, 210, 211, 213, 214, 216, 217, 219, 220, 222, 224, 226, 228, 230, 232, 234, 236, 238, 240, 244, 247, 251, 254, 258, 261, 265, 268, 272, 275, 276, 277, 278, 279, 280, 281, 282, 283, 284, 285, 288, 290, 293, 295, 298, 300, 303, 305, 308, 310],
  tough: [0.8, 0.9, 1.25, 1.3, 1.7, 1.5, 1.5, 1.85, 1.6, 2.05, 1.41, 1.88, 2.37, 2.03, 3.1, 2.1, 2.26, 3.06, 2.28, 3.57, 2.42, 2.58, 4.07, 2.93, 4.3, 3.08, 3.2, 4.87, 3.55, 5, 3.84, 4.12, 5.76, 3.94, 5.79, 4.96, 4.77, 6.63, 5.62, 5.87, 5.48, 6.24, 7.23, 6.34, 7.74, 6.84, 6.51, 7.48, 7.21, 8, 7.12, 7.53, 7.71, 7.11, 9.27, 7.96, 7.73, 8.28, 8.35, 8.44, 8.35, 8.72, 8.72, 8.7, 9.83, 9.13, 8.7, 8.75, 9.3, 8.82, 8.98, 9.41, 8.64, 8.55, 10.7, 9.34, 7.9, 8.77, 9.41, 8.63, 9.62, 9.64, 9.21, 8.21, 10.8, 10.1, 8.14, 9.75, 10.5, 9.09, 9.62, 10.9, 10.2, 8.14, 11.2, 11.3, 8.14, 10.3, 11.5, 9.61],
  crowd: [0.8, 0.82, 0.83, 0.85, 0.87, 0.88, 0.9, 0.92, 0.93, 0.95, 0.95, 0.96, 0.96, 0.96, 0.97, 0.97, 0.97, 0.98, 0.98, 0.98, 0.99, 0.99, 0.99, 1, 1, 1, 1.01, 1.01, 1.01, 1.02, 1.02, 1.02, 1.03, 1.03, 1.03, 1.04, 1.04, 1.04, 1.05, 1.05, 1.05, 1.05, 1.06, 1.06, 1.06, 1.06, 1.07, 1.07, 1.07, 1.07, 1.08, 1.08, 1.08, 1.08, 1.09, 1.09, 1.09, 1.09, 1.1, 1.1, 1.1, 1.1, 1.11, 1.11, 1.11, 1.11, 1.12, 1.12, 1.12, 1.13, 1.13, 1.13, 1.13, 1.14, 1.14, 1.14, 1.14, 1.15, 1.15, 1.15, 1.15, 1.16, 1.16, 1.16, 1.16, 1.17, 1.17, 1.17, 1.17, 1.18, 1.18, 1.18, 1.18, 1.19, 1.19, 1.19, 1.19, 1.2, 1.2, 1.2],
  rate: [0.437, 0.431, 0.79, 0.571, 0.969, 0.332, 0.525, 0.613, 0.269, 0.478, 0.119, 0.2, 0.359, 0.19, 0.342, 0.156, 0.172, 0.278, 0.144, 0.199, 0.1, 0.133, 0.246, 0.148, 0.262, 0.12, 0.144, 0.246, 0.106, 0.0921, 0.0944, 0.0954, 0.214, 0.144, 0.179, 0.0967, 0.131, 0.212, 0.0999, 0.0986, 0.0891, 0.101, 0.27, 0.12, 0.263, 0.102, 0.12, 0.278, 0.106, 0.113, 0.0981, 0.111, 0.294, 0.12, 0.191, 0.112, 0.136, 0.378, 0.114, 0.13, 0.108, 0.118, 0.36, 0.154, 0.182, 0.124, 0.154, 0.292, 0.128, 0.146, 0.115, 0.132, 0.295, 0.154, 0.181, 0.136, 0.152, 0.289, 0.136, 0.143, 0.123, 0.136, 0.288, 0.151, 0.174, 0.141, 0.151, 0.321, 0.153, 0.145, 0.123, 0.164, 0.337, 0.151, 0.194, 0.164, 0.151, 0.339, 0.161, 0.146],
};
export const stageAt = (n) => { const i = Math.min(GUARD.stages, Math.max(1, n)) - 1; return { n: i + 1, power: STAGES.power[i], rep: STAGES.rep[i], tough: STAGES.tough[i], crowd: STAGES.crowd[i], rate: STAGES.rate[i] }; };

/* ----------------------------------------------------- what a save may hold */

const plainRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const whole = (value, most = Infinity) => (Number.isFinite(value) && value >= 0 ? Math.min(most, Math.floor(value)) : 0);
export const freshGuard = () => ({ stage: 0, stars: {}, fed: 0, best: 0, clean: 0, bosses: 0, take: [], menu: [], team: [], posts: {} });
/** save.guard (guard.js) out of what was stored, whatever that is. */
export function readGuard(raw) {
  const own = freshGuard();
  if (!plainRecord(raw)) return own;
  own.stage = whole(raw.stage, GUARD.stages);
  for (const key of ['fed', 'best', 'clean', 'bosses']) own[key] = whole(raw[key]);
  if (plainRecord(raw.stars)) for (const [n, stars] of Object.entries(raw.stars)) if (Number.isInteger(Number(n)) && Number(n) >= 1 && Number(n) <= own.stage && whole(stars, 3) > 0) own.stars[Number(n)] = whole(stars, 3);
  own.take = [...new Set((Array.isArray(raw.take) ? raw.take : []).filter((id) => Number.isInteger(id) && SKILLS[id]))].slice(0, GUARD.take);
  own.menu = [...new Set((Array.isArray(raw.menu) ? raw.menu : []).filter((id) => typeof id === 'string' && Object.hasOwn(FOOD, id)))].slice(0, GUARD.attack + GUARD.aid);
  own.team = (Array.isArray(raw.team) ? raw.team : []).slice(0, GUARD.places[2]).map((id) => whole(id));
  if (plainRecord(raw.posts)) for (const [shop, last] of Object.entries(raw.posts)) if (plainRecord(last) && Number.isFinite(last.at) && whole(last.id) > 0) own.posts[shop] = { id: whole(last.id), at: last.at };
  return own;
}
/** What a member of staff has learned, out of what was stored: { gx?, gp? }. */
export function readLearned({ gx, gp }) {
  const points = Array.isArray(gp) && gp.length === 5 ? gp.map((n) => whole(n, 100)) : null;
  return { ...(whole(gx) > 0 && { gx: whole(gx) }), ...(points?.some((n) => n > 0) && { gp: points }) };
}
