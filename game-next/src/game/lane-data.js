// 外卖守店 2.0, the numbers: the shop stands at the foot of the picture, the monsters come down the road in loose heaps. One dish is one
// attack kind; most dishes only make a family stronger (KINS). lane-run.js plays it, ui/laneview.js draws it, ui/lane.js is the page.
// A place on the road is x (0 is the middle) and y (it grows away from the shop); a metre is LANE.metre of y.

export const LANE = {
  door: -23.4, from: 38, metre: 0.403, half: 14, wall: 16.5,       // where they stop, where they come from; so far to each side they walk; where a bread turns back
  pack: { most: 5, wide: 6.4, deep: 1.7, near: 1.5, late: 0.8 },     // they come in heaps of one to so many, so far apart in width and in seconds, never nearer than that; the last heap of a wave after so much of its time
  beat: 15,                                 // a wave comes every so many seconds, whether the last one is beaten or not
  needs: 2, stands: 4, take: 5,             // attacks to have learned before it opens; dishes on the counter at once; dishes that go along
  evolves: [4, 9], gold: 0.5, frame: 3,     // with so many cards a dish evolves; how often the one strong gift stops in the frame; so many of the reel can be chosen from
  pace: 2.25, spread: 0.4, size: 0.88, knock: { first: 0.7, every: 2.6 },     // steps a second: from the top to the door in 27 seconds, everybody of a kind alike; how much of the difference between the kinds is left; how large they are on the picture
  empty: 2.5,                               // when nobody is left the next wave comes after so many seconds
  fires: [-12.1, -5.9, 5.9, 12.1], shelf: -27.5, hero: [0, -36],      // the four fires on the counter and the place of the 头家
  first: 3, last: { 6: 24, 8: 30, 12: 38, 15: 46, 20: 60 }, bend: 1.35, crowd: 64,      // crowd: more never stand on the road at once; monsters in the first and in the last wave, by how many waves there are
  levels: { 6: 5, 8: 7, 12: 10, 15: 12, 20: 15 },
  mark: { reach: 4.6, calm: 1.4, aimed: 1.25, every: 1.1, by: 0.6 },         // a finger: whoever is so near is aimed at for so long and takes so much more, and the 头家 throws one there
  lead: 1.078,                              // what every level of the 头家 does to the attack
  rush: { long: 0.95, by: 2.5 },            // a dish that has just evolved sweeps the whole road once: so many seconds, so many times its attack
  ice: { long: 3, rest: 9 }, whirl: { hold: 2.4, free: 4 },                // a snowball freezes one dish for so many seconds, never two at once, and not the same one again for so long after
  sight: 80,                                // whoever hides is seen, and hit, from here on (m)
  crit: 1.5, thrown: 0.4, broad: 1.6,       // what a critical hit does; what somebody throws from far away is so much of a blow at the door; a boss stands on all of what lies on the ground
};
export const wavesAt = (n) => (n <= 10 ? 8 : n <= 20 ? 12 : n < 30 ? 15 : 20);
export const leadIn = (level) => LANE.lead ** (level - 1);
/** From metres to a place on the road, and back. */
export const outAt = (metres) => LANE.door + metres * LANE.metre;
export const farOf = (y) => (y - LANE.door) / LANE.metre;

/* ---------------------------------------------------------------- families */

/** 菜系. hex: its colour everywhere; harm: what its aid dishes add to; own: what it has for itself once two of its aid dishes are blue. */
export const KINS = {
  one: { name: '单体', harm: '单体伤害', hex: '#C98A3A', own: '+1 不扣攻击' }, many: { name: '群体', harm: '群体伤害', hex: '#9A8F2A', own: '把怪推后一点' }, fire: { name: '火', harm: '火系伤害', hex: '#EE5A30', own: '烧的范围大' }, ice: { name: '冰', harm: '冰系伤害', hex: '#3A98E8', own: '冻多 0.5 秒' },
  bolt: { name: '雷', harm: '雷系伤害', hex: '#8A56DB', own: '+1 不扣攻击' }, wind: { name: '风', harm: '风系伤害', hex: '#2FA86E', own: '快 0.2 秒' }, line: { name: '直线', harm: '直线伤害', hex: '#1FA79A' }, hop: { name: '弹射', harm: '弹射伤害', hex: '#D9763A' }, roll: { name: '滚球', harm: '滚球伤害', hex: '#D9558F' }, all: { name: '全部', harm: '全部伤害', hex: '#E0A024', own: '暴击更痛' },
};
/** 弱点: what a monster fears (the word of foes.js) and the family that means here. */
export const FEAR = { more: 'one', frost: 'ice', fire: 'fire', crit: 'bolt', roll: 'wind' };
/** The dishes that help, by family; they need no place in the fight: whoever has learned one has it. */
export const AIDS = {
  hokkien: 'one', wantan: 'one', friedrice: 'one', carrotcake: 'many', eggs: 'many', kamheongcrab: 'many', toast: 'fire', bkt: 'fire', roastduck: 'fire', kopi: 'ice', teh: 'ice', steamfish: 'ice', kangkung: 'bolt', gulurou: 'bolt', peachbuns: 'wind', butterprawn: 'wind', bbqpork: 'all', roastcombo: 'all',
};
/** What a level of an aid dish adds to the attack of its family; those of 全部 to everything; colour: what comes on top with green, blue, purple, gold; so many of them blue give the family its own. */
/** What the skills of the staff burn and hit (S, SS): so many times what the strongest dish of the moment does with one hit, over the whole burn. So a skill weighs as much in stage 90 as in stage 20: about a tenth to a quarter of all; an ordinary monster loses about a third of its blood at most (lane-run.js). boss: so many times that. */
export const HEAT = { 0: { by: [0.3, 0.45], long: 3 }, 6: { by: [0.36, 0.55], long: 4, boss: 2 }, 15: { by: [0.5, 0.75], long: 5 }, 16: { by: [2.4, 3.4] }, 17: { by: [0.36, 0.55], long: 5, boss: 6 } };
/** 拿手菜 of an SS who goes along, by face (what it says: SIGNS in guard-data.js): what his dish does besides, or how much more his family hits if it only helps; his stars add their share to either. */
export const SIGNED = { 0: { dish: 'currymee', add: { burst: 0.35 } }, 1: { dish: 'cham', add: { stun: 0.6 } }, 2: { dish: 'ckt', add: { sure: 4 } }, 3: { kin: 'fire' }, 4: { kin: 'fire' }, 5: { dish: 'ohchien', add: { slap: 0.8 } }, 6: { dish: 'sambalprawn', add: { arcs: 2 } }, 7: { kin: 'many' }, 8: { kin: 'ice' }, 9: { kin: 'bolt' }, 10: { kin: 'one' }, 11: { kin: 'bolt' }, more: 0.25 };
export const KIN = { by: 0.004, all: 0.003, colour: [0, 0.01, 0.01, 0.02, 0.04], blue: 20, two: 2 };
/** What some of the dishes do for the shops besides, a level so much: guests wait longer, 小费, the income of the shops, experience. */
export const BESIDE = { friedrice: ['wait', 0.001], yeesang: ['tip', 0.002], bbqpork: ['shop', 0.001], roastcombo: ['xp', 0.001] };

/* ------------------------------------------------------------------ dishes */

/** The attacks. kin; every: seconds; far: metres, and nothing in a run or outside ever changes that; hit: at an attack of 100. hex: its colour on the field; strong: against one, against many, in holding them back, 0 to 5. */
export const PLATES = {
  roti: { kin: 'one', mode: 'bread', name: '飞饼', every: 2, far: 100, hit: 40, hex: '#FFCB1F', strong: [2, 1, 0], does: '头家一张一张丢，打第一只碰到的' },
  ckt: { kin: 'one', mode: 'fling', name: '炒粿条', every: 3, far: 120, hit: 140, hex: '#FF4B2E', strong: [5, 1, 0], does: '一碟甩过去，专打一只' },
  ohchien: { kin: 'many', mode: 'flip', name: '蚝煎', every: 4, far: 80, hit: 48, R: 3.6, stay: 2.5, hex: '#A9D92B', strong: [1, 5, 1], does: '一大片盖在地上，踩到的一直痛' },
  currymee: { kin: 'fire', mode: 'blast', name: '咖喱面', every: 4, far: 80, hit: 125, R: 3, burn: 22, long: 3, hex: '#FF8A1A', strong: [2, 4, 1], does: '飞过去炸开，中的都着火' },
  cham: { kin: 'ice', mode: 'lance', name: '鸳鸯', every: 4, far: 70, hit: 160, through: 4, fat: 1.6, slow: 3, hex: '#3FA9FF', strong: [2, 3, 5], does: '一块大冰穿过去，中了走很慢' },
  sambalprawn: { kin: 'bolt', mode: 'bolt', name: '参巴虾', every: 5, far: 65, hit: 480, leap: 1, arcs: 1, crit: 0.35, hex: '#A64BFF', strong: [5, 1, 1], does: '一道雷劈下来，打倒了再劈一只' },
  yeesang: { kin: 'wind', mode: 'twist', name: '捞生', every: 6, far: 75, hit: 21, R: 2.8, stay: 4, pull: 2.6, hex: '#2FAE4A', strong: [1, 5, 4], does: '捞成一阵龙卷风，边走边吸' },
};
export const HERO = 'roti';
export const strikes = (id) => Object.hasOwn(PLATES, id);

/* ------------------------------------------------------------------- cards */

/**
 * The cards of a dish. say: the lines on it, [what, how much]; most: how often; after: only when he has that one; less: a price, the attack becomes so much of what it was
 * (+1 cards; the families 单体 and 雷 pay nothing once they have their own); do: what it does to the dish of the run. rare 0 to 2: how it looks and how often it comes up.
 */
const c = (id, name, say, most, act, { after = null, less = 1, rare = 0, with: partner = null } = {}) => ({ id, name, say, most, act, after, less, rare, with: partner });
const up = (by) => (d) => { d.up += by; };
export const CARDS = {
  roti: [
    c('quick', '手快', [['速度', '+10%']], 3, (d) => { d.every *= 0.91; }),
    c('row', '连丢', [['连丢', '+1']], 2, (d) => { d.again++; }, { less: 0.8, rare: 1 }),
    c('fan', '多一张', [['数量', '+1']], 2, (d) => { d.n++; }, { less: 0.8, rare: 1 }),
    c('hit', '加厚', [['伤害', '+80%']], 3, up(0.8)),
    c('pop', '爆香', [['打中爆开', '50%']], 1, (d) => { d.pop = 0.5; d.popR = 2.1; }, { rare: 1 }),
    c('popR', '爆大点', [['爆炸范围', '+60%']], 1, (d) => { d.popR *= 1.27; }, { after: 'pop', rare: 1 }),
    c('popHit', '爆香加料', [['爆炸伤害', '+80%']], 1, (d) => { d.pop *= 1.8; }, { after: 'pop', rare: 1 }),
    c('split', '撕开', [['打中变', '2 片']], 1, (d) => { d.split = 2; }, { rare: 1 }),
    c('split4', '撕碎', [['打中变', '4 片']], 1, (d) => { d.split = 4; }, { after: 'split', rare: 2 }),
    c('pierce', '穿过去', [['穿透', '+1'], ['伤害', '+30%']], 2, (d) => { d.through++; d.up += 0.3; }),
    c('wall', '弹墙', [['碰墙弹回', '+1']], 2, (d) => { d.walls++; }),
    c('hot', '咖喱飞饼', [['点燃', '2 秒']], 1, (d) => { d.light = 0.35; d.lit = 2; }, { rare: 2, with: 'currymee' }),
    c('cold', '冰飞饼', [['走慢', '2 秒']], 1, (d) => { d.slow = Math.max(d.slow, 2); d.chill = 0.6; }, { rare: 2, with: 'cham' }),
    c('zap', '雷飞饼', [['电到旁边', '40%']], 1, (d) => { d.zap = 0.4; }, { rare: 2, with: 'sambalprawn' }),
  ],
  ckt: [
    c('hit', '加大份量', [['伤害', '+80%']], 3, up(0.8)),
    c('direct', '猛火', [['伤害', '+200%']], 1, up(2), { after: 'hit', rare: 2 }),
    c('again', '再来一碟', [['多打', '+1 次']], 3, (d) => { d.again++; }, { less: 0.8, rare: 1 }),
    c('pop', '镬气爆开', [['炸到旁边', '50%']], 1, (d) => { d.pop = 0.5; d.popR = 2.6; }, { rare: 1 }),
    c('popR', '镬气更大', [['爆炸范围', '+80%']], 1, (d) => { d.popR *= 1.34; }, { after: 'pop', rare: 1 }),
    c('popHit', '镬气更香', [['爆炸伤害', '+80%']], 1, (d) => { d.pop *= 1.8; }, { after: 'pop', rare: 1 }),
    c('stun', '炒到冒烟', [['晕', '1 秒'], ['伤害', '+40%']], 1, (d) => { d.stun = 1; d.up += 0.4; }, { rare: 1 }),
    c('quick', '大火快炒', [['速度', '+10%'], ['伤害', '+30%']], 2, (d) => { d.every *= 0.9; d.up += 0.3; }),
    c('on', '一路甩', [['打倒了', '再打一只']], 1, (d) => { d.on = 1; }, { rare: 2 }),
  ],
  ohchien: [
    c('hit', '加蚝', [['伤害', '+60%']], 3, up(0.6)),
    c('cool', '煎快点', [['速度', '+20%']], 1, (d) => { d.every *= 0.8; }, { less: 0.8 }),
    c('wide', '大块蚝煎', [['范围', '+100%']], 1, (d) => { d.R *= 1.41; }, { less: 0.8, rare: 1 }),
    c('n', '多一块', [['数量', '+1']], 2, (d) => { d.n++; }, { less: 0.8, rare: 1 }),
    c('stay', '煎久点', [['时间', '+1.5 秒']], 1, (d) => { d.stay += 1.5; }, { after: 'hit', rare: 1 }),
    c('mud', '粘脚', [['踩到走慢', '50%']], 1, (d) => { d.slow = 0.8; d.chill = 0.5; }, { after: 'hit', rare: 1 }),
    c('burst', '脆边', [['倒下会溅', '80%']], 1, (d) => { d.burst = 0.8; }, { after: 'hit', rare: 2 }),
    c('hot', '热油', [['第一下', '+300%']], 1, (d) => { d.slap = 3; }, { rare: 1 }),
  ],
  currymee: [
    c('push', '大碗咖喱', [['伤害', '+80%'], ['撞退', '+1 步']], 2, (d) => { d.up += 0.8; d.push += 1; }),
    c('quick', '快手咖喱', [['速度', '+10%'], ['伤害', '+30%']], 2, (d) => { d.every *= 0.9; d.up += 0.3; }, { after: 'push' }),
    c('blast', '浓汤', [['爆炸伤害', '+80%']], 2, up(0.8)),
    c('sparks', '溅火星', [['火星', '3 粒']], 1, (d) => { d.sparks = 3; }, { after: 'blast', rare: 1 }),
    c('bloom', '烧着倒下会爆', [['爆开', '60%']], 1, (d) => { d.burst = 0.6; }, { after: 'blast', rare: 2 }),
    c('again', '再来一碗', [['多', '+1 碗']], 2, (d) => { d.again++; }, { less: 0.85, rare: 1 }),
    c('wide', '炸大点', [['爆炸范围', '+80%']], 1, (d) => { d.R *= 1.34; }, { rare: 1 }),
    c('pool', '满地咖喱', [['地上烧', '3 秒']], 1, (d) => { d.pool = 3; }, { after: 'wide', rare: 2 }),
    c('burn', '辣油', [['燃烧', '+100%']], 2, (d) => { d.burn *= 2; }),
  ],
  cham: [
    c('hit', '加冰', [['伤害', '+60%']], 3, up(0.6)),
    c('pierce', '穿多一只', [['穿透', '+1'], ['伤害', '+30%']], 3, (d) => { d.through++; d.up += 0.3; }),
    c('heavy', '大冰砖', [['伤害', '+50%'], ['穿透', '+2']], 1, (d) => { d.up += 0.5; d.through += 2; d.fat *= 1.35; }, { after: 'pierce', rare: 1 }),
    c('again', '再来一杯', [['多发', '+1 次']], 2, (d) => { d.again++; }, { less: 0.85, rare: 1 }),
    c('n', '多一支', [['数量', '+1']], 2, (d) => { d.n++; }, { less: 0.8, rare: 1 }),
    c('wall', '弹回来', [['碰边弹回', '+1'], ['伤害', '+30%']], 1, (d) => { d.walls++; d.up += 0.3; }),
    c('push', '推冰', [['撞退', '+1 步'], ['伤害', '+30%']], 1, (d) => { d.push += 1; d.up += 0.3; }),
    c('freeze', '冻住', [['冻住', '1 秒'], ['伤害', '+30%']], 1, (d) => { d.stun = 1; d.up += 0.3; }, { rare: 1 }),
    c('bite', '冻伤', [['冻住时', '每秒 40%']], 1, (d) => { d.bite = 0.4; }, { after: 'freeze', rare: 2 }),
    c('quick', '冰得快', [['速度', '+15%']], 1, (d) => { d.every *= 0.85; }),
  ],
  sambalprawn: [
    c('hit', '加辣', [['伤害', '+80%']], 2, up(0.8)),
    c('direct', '辣到炸', [['伤害', '+200%']], 1, up(2), { after: 'hit', rare: 2 }),
    c('splash', '小范围雷', [['电到旁边', '60%']], 1, (d) => { d.pop = 0.6; d.popR = 2.5; }, { rare: 1 }),
    c('field', '雷区', [['地上放电', '2 秒']], 1, (d) => { d.pool = 2; }, { after: 'splash', rare: 2 }),
    c('wide', '电大点', [['范围', '+80%']], 1, (d) => { d.popR *= 1.34; }, { after: 'splash', rare: 1 }),
    c('stun', '麻到不能动', [['晕', '1 秒'], ['伤害', '+40%']], 1, (d) => { d.stun = 1; d.up += 0.4; }, { rare: 1 }),
    c('arcs', '乱窜', [['电出去', '+3 道']], 1, (d) => { d.arcs += 3; }, { after: 'stun', rare: 2 }),
    c('again', '多劈一道', [['多劈', '+1 次']], 3, (d) => { d.again++; }, { less: 0.85, rare: 1 }),
    c('crit', '辣椒膏', [['暴击', '+15%']], 2, (d) => { d.crit += 0.15; }),
  ],
  yeesang: [
    c('hit', '捞高点', [['伤害', '+60%']], 3, up(0.6)),
    c('wide', '大风', [['范围', '+60%']], 1, (d) => { d.R *= 1.27; }, { after: 'hit', less: 0.8, rare: 1 }),
    c('pull', '吸力', [['吸力', '+50%']], 2, (d) => { d.pull *= 1.5; }),
    c('stay', '刮久点', [['时间', '+100%']], 1, (d) => { d.stay *= 2; }, { rare: 1 }),
    c('run', '走快点', [['时间', '+30%'], ['伤害', '+20%']], 1, (d) => { d.stay *= 1.3; d.up += 0.2; d.gust = 1.3; }),
    c('twice', '再捞一次', [['散掉再来', '1 个']], 1, (d) => { d.twice = 1; }, { after: 'run', rare: 2 }),
    c('zap', '捞到触电', [['晕', '0.6 秒']], 1, (d) => { d.stun = 0.6; }, { rare: 1 }),
    c('quick', '捞得快', [['速度', '+15%']], 1, (d) => { d.every *= 0.85; }),
  ],
};
/**
 * 本领 (菜升级): what an attack learns on its way to level 50, one after the other: [level, what, how much].
 * hit: it strikes so much harder; card: the next one of its LATE cards comes up from then on; gift: so many cards for nothing as it comes on; gold: the reel stops so much more often at the strong one.
 */
export const RUNGS = [[5, 'hit', 0.05], [11, 'card', 0], [15, 'hit', 0.05], [21, 'card', 1], [25, 'hit', 0.1], [31, 'gift', 1], [35, 'hit', 0.1], [41, 'gold', 0.05], [45, 'hit', 0.1], [50, 'gold', 0.05]];
export const LATE = { ckt: ['on', 'direct'], ohchien: ['burst', 'hot'], currymee: ['bloom', 'pool'], cham: ['bite', 'heavy'], sambalprawn: ['arcs', 'direct'], yeesang: ['twice', 'zap'] };
/** What a dish of this level has learned: { hit, shut: cards that do not come up yet, gifts, gold }. */
export function schooled(id, level) {
  const out = { hit: 1, shut: [...(LATE[id] ?? [])], gifts: 0, gold: 0 };
  for (const [at, what, by] of RUNGS) { if (at > level) break; if (what === 'hit') out.hit += by; else if (what === 'card') out.shut.shift(); else if (what === 'gift') out.gifts = by; else out.gold += by; }
  return out;
}
/** Cards for the whole shop. */
export const SHOP_CARDS = [
  c('all', '全店加料', [['全部伤害', '+25%']], 3, null, { rare: 1 }),
  c('mend', '补信誉', [['信誉', '+20%']], 2, null, { rare: 1 }),
  c('life', '老招牌', [['倒了再开', '1 次']], 1, null, { rare: 2 }),
];
export const SHOP_BY = { all: 0.25, mend: 0.2, life: 0.35 };
/** How often a card of each rareness comes up against the others; join: that a dish that waits is offered; sure: that one of the three belongs to the dish with the most cards; shop: that one is for the whole shop. */
export const ODDS = { rare: [6, 4, 2.4], join: 0.6, sure: 0.8, shop: 0.28 };

/* -------------------------------------------------------------- evolutions */

/**
 * 进化: what the reel can stop at. The gold one of the first and of the second evolution is much stronger than the rest; the others are the same both times.
 * act: what it does to the dish; per: what every card of this dish from now on adds.
 */
const g = (id, name, say, act) => ({ id, name, say, act, gold: true }), p = (id, name, say, act) => ({ id, name, say, act });
export const EVOLUTIONS = {
  roti: { gold: [g('storm', '飞饼雨', [['数量', '+2'], ['伤害', '+60%']], (d) => { d.n += 2; d.up += 0.6; }), g('king', '飞饼王', [['打中爆开', '+100%'], ['穿透', '+2']], (d) => { d.pop = Math.max(d.pop, 0) + 1; d.popR = Math.max(d.popR, 2.6); d.through += 2; })],
    rest: [p('hit', '伤害强化', [['伤害', '+80%']], up(0.8)), p('row', '连丢强化', [['连丢', '+1']], (d) => { d.again++; }), p('quick', '手快强化', [['速度', '+15%']], (d) => { d.every *= 0.85; }), p('pierce', '穿透强化', [['穿透', '+1'], ['伤害', '+40%']], (d) => { d.through++; d.up += 0.4; }), p('grow', '越丢越强', [['每张卡', '+12%']], (d) => { d.per += 0.12; })] },
  ckt: { gold: [g('dragon', '镬气冲天', [['多打', '+2 次'], ['炸到旁边', '80%']], (d) => { d.again += 2; d.pop = Math.max(d.pop, 0.8); d.popR = Math.max(d.popR, 2.8); }), g('king', '炒粿条大王', [['伤害', '+300%'], ['打倒了', '再打一只']], (d) => { d.up += 3; d.on = 1; })],
    rest: [p('hit', '伤害强化', [['伤害', '+150%']], up(1.5)), p('again', '多打强化', [['多打', '+1 次']], (d) => { d.again++; }), p('pop', '爆炸强化', [['炸到旁边', '+60%']], (d) => { d.pop += 0.6; d.popR = Math.max(d.popR, 2.6); }), p('crit', '暴击强化', [['暴击', '+20%']], (d) => { d.crit += 0.2; }), p('quick', '快炒强化', [['速度', '+15%']], (d) => { d.every *= 0.85; }), p('grow', '越炒越香', [['每张卡', '+15%']], (d) => { d.per += 0.15; })] },
  ohchien: { gold: [g('feast', '蚝煎满地', [['数量', '+2'], ['范围', '+30%']], (d) => { d.n += 2; d.R *= 1.14; }), g('king', '脆到炸', [['倒下会溅', '150%'], ['伤害', '+100%']], (d) => { d.burst = Math.max(d.burst, 1.5); d.up += 1; })],
    rest: [p('hit', '伤害强化', [['伤害', '+80%']], up(0.8)), p('n', '数量强化', [['数量', '+1']], (d) => { d.n++; }), p('wide', '范围强化', [['范围', '+50%']], (d) => { d.R *= 1.22; }), p('stay', '时间强化', [['时间', '+2 秒']], (d) => { d.stay += 2; }), p('mud', '粘脚强化', [['踩到走慢', '60%']], (d) => { d.slow = 1; d.chill = 0.4; }), p('grow', '越煎越香', [['每张卡', '+12%']], (d) => { d.per += 0.12; })] },
  currymee: { gold: [g('volcano', '咖喱火山', [['多', '+1 碗'], ['火星', '4 粒']], (d) => { d.again++; d.sparks = Math.max(d.sparks, 4); d.up += 0.5; }), g('king', '满街火海', [['地上烧', '5 秒'], ['范围', '+50%']], (d) => { d.pool = Math.max(d.pool, 5); d.R *= 1.22; d.up += 0.8; })],
    rest: [p('hit', '爆炸强化', [['爆炸伤害', '+100%']], up(1)), p('again', '连发强化', [['多', '+1 碗']], (d) => { d.again++; }), p('burn', '燃烧强化', [['燃烧', '+150%']], (d) => { d.burn *= 2.5; }), p('quick', '速度强化', [['速度', '+15%']], (d) => { d.every *= 0.85; }), p('push', '撞退强化', [['撞退', '+2 步'], ['伤害', '+40%']], (d) => { d.push += 2; d.up += 0.4; }), p('grow', '越煮越辣', [['每张卡', '+12%']], (d) => { d.per += 0.12; })] },
  cham: { gold: [g('spears', '冰山鸳鸯', [['穿透', '+5'], ['冻住', '1 秒']], (d) => { d.through += 5; d.stun = Math.max(d.stun, 1); d.up += 0.6; }), g('king', '满天冰', [['数量', '+3']], (d) => { d.n += 3; })],
    rest: [p('hit', '伤害强化', [['伤害', '+80%']], up(0.8)), p('n', '数量强化', [['数量', '+1']], (d) => { d.n++; }), p('again', '连发强化', [['多发', '+1 次']], (d) => { d.again++; }), p('heavy', '大冰强化', [['伤害', '+50%'], ['穿透', '+2']], (d) => { d.up += 0.5; d.through += 2; d.fat *= 1.35; }), p('push', '撞退强化', [['撞退', '+2 步'], ['伤害', '+40%']], (d) => { d.push += 2; d.up += 0.4; }), p('grow', '越冰越强', [['每张卡', '+12%']], (d) => { d.per += 0.12; })] },
  sambalprawn: { gold: [g('storm', '参巴大雷', [['伤害', '+300%'], ['打倒了', '再劈 +2 只']], (d) => { d.up += 3; d.on = 1; }), g('king', '雷公虾', [['多劈', '+2 次'], ['电出去', '+4 道']], (d) => { d.again += 2; d.arcs += 4; })],
    rest: [p('hit', '直击强化', [['伤害', '+200%']], up(2)), p('again', '多劈强化', [['多劈', '+1 次']], (d) => { d.again++; }), p('pop', '溅射强化', [['电到旁边', '+80%']], (d) => { d.pop += 0.8; d.popR = Math.max(d.popR, 2.5); }), p('crit', '暴击强化', [['暴击', '+20%']], (d) => { d.crit += 0.2; }), p('quick', '速度强化', [['速度', '+15%']], (d) => { d.every *= 0.85; }), p('grow', '越劈越响', [['每张卡', '+15%']], (d) => { d.per += 0.15; })] },
  yeesang: { gold: [g('two', '双龙捞生', [['数量', '+1'], ['吸力', '+50%']], (d) => { d.n++; d.pull *= 1.5; }), g('king', '发到飞起', [['时间', '+100%'], ['伤害', '+100%']], (d) => { d.stay *= 2; d.up += 1; })],
    rest: [p('hit', '伤害强化', [['伤害', '+80%']], up(0.8)), p('wide', '范围强化', [['范围', '+50%']], (d) => { d.R *= 1.22; }), p('pull', '吸力强化', [['吸力', '+80%']], (d) => { d.pull *= 1.8; }), p('quick', '速度强化', [['速度', '+20%']], (d) => { d.every *= 0.8; }), p('stay', '时间强化', [['时间', '+50%']], (d) => { d.stay *= 1.5; }), p('grow', '越捞越旺', [['每张卡', '+12%']], (d) => { d.per += 0.12; })] },
};

/* ---------------------------------------------------------- how hard it is */

/** Of the waves of a run: so many times what they stand at the start, at the end of it; how late that comes. */
export const HARDER = { 6: { by: 6, bend: 1.5 }, 8: { by: 9, bend: 1.5 }, 12: { by: 16, bend: 1.7 }, 15: { by: 24, bend: 1.9 }, 20: { by: 34, bend: 2 } };
/** Of an ordinary one: life 60 at `tough` 1. A small and a big boss are so many of them; seconds between two of their bites at the counter. */
export const BIG = { life: [26, 80], pace: [0.62, 0.5], bite: 2.4, warn: 2.6, every: 8, hits: 3, falls: 3.4 };
/** By stage, found by tools/lanefit.cjs: what they stand against somebody who gets there. */
export const TOUGH = [
  0.2, 0.2, 0.2, 0.33, 0.52, 0.42, 0.16, 0.42, 0.33, 1.15,
  0.264, 1.34, 0.794, 1.93, 2.64, 0.15, 1.23, 1.5, 1.67, 4.69,
  6.65, 0.768, 1.63, 8.25, 2.73, 12.5, 13.6, 5.02, 9.75, 9.17,
  11, 46.7, 35.7, 46.5, 78.3, 19.5, 40.2, 76.9, 76.1, 71.2,
  170, 66.5, 75.6, 182, 126, 341, 406, 302, 278, 220,
  479, 191, 161, 293, 241, 621, 1110, 477, 439, 250,
  573, 1130, 790, 1050, 1380, 1210, 1180, 1490, 1370, 893,
  2170, 2120, 995, 3280, 2640, 3140, 3670, 2520, 1900, 1570,
  692, 5670, 2980, 3940, 6570, 867, 1750, 4700, 5790, 4560,
  3730, 9270, 6800, 10500, 9050, 5790, 7900, 11300, 13000, 11200,
];
export const toughAt = (n) => TOUGH[Math.min(TOUGH.length, Math.max(1, n)) - 1];
