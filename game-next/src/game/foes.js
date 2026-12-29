// 怪 of 外卖守店: every 大关 (ten stages) has a cast of its own, a series or a mixture of those before, up to six of them, all with their own look, life, pace, attack and
// weakness; a stage has four of them at most (the first ten stages two or three), a round two at most. Names and looks are our own.
// guard-data.js puts them among its KINDS, guard-run.js plays them, ui/guardview.js draws them from assets/guard/foes-<n>.webp.

/**
 * life, pace, size, late: as in KINDS (guard-data.js), against an ordinary order; part: how many of them come beside the other one of a round.
 * fears: a feat of a dish (FOOD): what such a dish does to them counts WEAK.foe times; most fear nothing. far: does not come to the door but stands
 * out there and throws (AFAR). What they can do besides goes with how they look and is named as in KINDS, and: hides, is seen only from near; splits, so many small ones
 * when it is done; flies, the dishes that stay on the ground (FOOD `low`) do not reach it until it comes down at the door; bang, blows itself up at the door (FUSE), as hard as
 * so many hits of an ordinary one; steals, does not knock but takes coins of this run and runs off with them (THEFT); freezes, what it throws freezes a dish for a while (ICE); calls, brings so many small ones again and again (CALLS), crew: what they look like. hex: of the sparks when it is done.
 */
const foe = (name, text, fears, life, pace, size, late, part, more = {}) => ({ name, text, fears, life, pace, size, late, part, pays: 1, exp: 1, foe: true, ...more });
export const FOES = {
  // 1 抢单骑手
  chick: foe('黄小鸡', '一群一群来', null, 1, 1, 1, 1, 1, { hex: '#FFC21E' }),
  hare: foe('蓝耳兔', '跑得快', null, 0.5, 1.9, 0.95, 0.8, 0.9, { hex: '#3C86DE' }),
  tortoise: foe('绿壳龟', '血厚，走得慢', null, 3.2, 0.72, 1.25, 1.8, 0.45, { hex: '#3FA94A' }),
  monkey: foe('红毛猴', '站远远丢餐盒', null, 0.8, 1.05, 1.05, 1, 0.4, { far: true, throws: 'pack', hex: '#D9402E' }),
  // 2 外卖打包
  box: foe('餐盒怪', '一群一群来', null, 1.1, 1, 1.05, 1.1, 1, { hex: '#EE7A22' }),
  cup: foe('奶茶怪', '跑得快', 'more', 0.55, 1.85, 0.95, 0.8, 0.9, { hex: '#F39BB8' }),
  chilli: foe('辣酱瓶', '到门口就自爆', null, 2.4, 1.2, 1.12, 1, 0.42, { bang: 5, hex: '#E0301E' }),
  sticks: foe('串串桶', '站远远丢竹签', null, 0.9, 1, 1.1, 1, 0.4, { far: true, throws: 'stick', hex: '#3C86DE' }),
  soup: foe('汤袋怪', '倒了变三只', null, 2, 0.88, 1.25, 1.6, 0.5, { splits: 3, hex: '#F4C22F' }),
  floaty: foe('飘飘袋', '会飞', 'more', 0.8, 1.15, 1.05, 1, 0.55, { flies: true, hex: '#23B07C' }),
  // 3 史莱姆
  jelly: foe('蓝莱姆', '一群一群来', null, 1, 1, 1, 1, 1, { hex: '#3F9BFF' }),
  sprout: foe('草莱姆', '会飞，飞得快', null, 0.5, 1.7, 0.95, 0.8, 0.75, { flies: true, hex: '#55C23A' }),
  ironblob: foe('铁莱姆', '血很厚', null, 3.6, 0.7, 1.25, 1.8, 0.45, { hex: '#7F8B9A' }),
  toxin: foe('毒莱姆', '站远远喷毒', null, 0.9, 1, 1.05, 1, 0.4, { far: true, throws: 'venom', hex: '#9A4BE8' }),
  ember: foe('火莱姆', '到门口就自爆', 'frost', 2.4, 1.2, 1.1, 1, 0.42, { bang: 5, hex: '#FF5A2E' }),
  twins: foe('双子莱姆', '倒了变两只', 'frost', 2, 0.9, 1.25, 1.6, 0.5, { splits: 2, hex: '#FF8FC0' }),
  // 4 植物怪
  shroom: foe('毒蘑菇', '一群一群来', null, 1.1, 1, 1.05, 1.1, 1, { hex: '#E8483A' }),
  pip: foe('小豆丁', '又小又快', null, 0.42, 2.05, 0.85, 0.7, 1, { hex: '#A9D93A' }),
  stump: foe('老树桩', '血很厚', 'fire', 4, 0.64, 1.35, 2, 0.42, { hex: '#8A5A34' }),
  cactus: foe('仙人掌', '站远远射针', null, 1, 0.95, 1.1, 1, 0.4, { far: true, throws: 'thorn', hex: '#3FA96A' }),
  dandy: foe('蒲公英', '会飞，散开变三只', 'fire', 0.9, 1.1, 1.1, 1, 0.5, { flies: true, splits: 3, hex: '#8FC4FF' }),
  lotus: foe('莲花仙', '旁边的怪会回血', null, 2, 0.88, 1.12, 1.2, 0.12, { mends: 0.06, hex: '#FF9AC4' }),
  // 5 哥布林
  gob: foe('哥布林', '一群一群来', null, 1.15, 1.02, 1, 1.2, 1, { hex: '#5DBB3A' }),
  gobrun: foe('飞贼', '偷了金币就往外跑', null, 0.55, 2.05, 0.92, 0.9, 0.95, { steals: true, hex: '#A6D93A' }),
  gobshield: foe('盾兵', '盾牌挡掉头 2 下', 'crit', 3, 0.76, 1.2, 1.7, 0.45, { film: 2, hex: '#8A97A8' }),
  rocket: foe('火箭兵', '会飞，到门口自爆', 'crit', 1.1, 1.45, 1.05, 1, 0.4, { flies: true, bang: 5, hex: '#FF7A3C' }),
  ogre: foe('大块头', '血很厚，打店最痛', null, 5, 0.7, 1.5, 3, 0.34, { hex: '#6F8FC8' }),
  gobwitch: foe('巫师', '站远远丢，还叫小兵', null, 1.7, 0.95, 1.1, 1.2, 0.24, { far: true, throws: 'beam', calls: 2, crew: 'gob', hex: '#2FB59A' }),
  // 6 墓地
  bonesword: foe('骷髅兵', '倒了再站起来一次', 'roll', 1.2, 1.05, 1.02, 1.3, 1, { rises: true, hex: '#EFE3C8' }),
  batty: foe('紫蝙蝠', '会飞，飞得很快', null, 0.5, 2, 0.92, 0.9, 0.8, { flies: true, hex: '#7A4BE0' }),
  mummy: foe('木乃伊', '血很厚', 'roll', 4.2, 0.66, 1.25, 2, 0.42, { hex: '#E3CF9A' }),
  bonebow: foe('骷髅弓手', '站远远射骨箭', null, 1, 1.02, 1.05, 1, 0.42, { far: true, throws: 'bone', hex: '#DDE8C0' }),
  pumpkin: foe('南瓜头', '越打越快，打店很痛', null, 2.6, 0.95, 1.2, 2.8, 0.5, { rage: 1, hex: '#FF8A1E' }),
  ghost: foe('白幽灵', '会飞，走近才看得到', null, 1, 1.05, 1.05, 1.3, 0.6, { flies: true, hides: true, hex: '#BFEFFF' }),
  // 7 冰雪
  snowman: foe('雪人', '一群一群来', 'fire', 1.3, 0.98, 1.05, 1.3, 1, { hex: '#EAF6FF' }),
  waddle: foe('滑冰企鹅', '滑得很快', null, 0.55, 2.2, 0.92, 0.9, 0.95, { hex: '#3A5A8A' }),
  tusker: foe('长牙海象', '血很厚', null, 4.6, 0.66, 1.4, 2.2, 0.4, { hex: '#A8765A' }),
  yeti: foe('雪怪', '丢雪球，冻住一道菜', null, 1.3, 0.95, 1.2, 1.2, 0.4, { far: true, throws: 'snow', freezes: true, hex: '#8FD0F5' }),
  icecube: foe('冰块怪', '变慢、晕眩、推开都没用', 'fire', 1.9, 1, 1.15, 1.9, 0.6, { cool: true, hex: '#7FD0FF' }),
  frostfairy: foe('冰仙子', '会飞，一路叫雪人', null, 1.8, 0.85, 1.05, 1.2, 0.2, { flies: true, calls: 2, crew: 'snowman', hex: '#BFEFFF' }),
  // 8 火山
  newt: foe('火蜥蜴', '一群一群来', 'frost', 1.35, 1.08, 1.05, 1.4, 1, { hex: '#FF5A2E' }),
  wisp: foe('小火苗', '跑得很快', 'drag', 0.52, 2.25, 0.92, 0.9, 1, { hex: '#FF9A2E' }),
  golem: foe('岩石巨人', '血最厚', 'crit', 5.4, 0.6, 1.5, 2.6, 0.34, { hex: '#8A7A72' }),
  crater: foe('小火山', '站远远喷岩浆', 'spout', 1.3, 0.92, 1.2, 1.2, 0.4, { far: true, throws: 'lava', hex: '#E8622B' }),
  fuse: foe('大爆竹', '到门口就自爆', 'sides', 1.8, 1.15, 1.15, 1.2, 0.42, { bang: 5, hex: '#E0301E' }),
  coal: foe('黑煤球', '倒了变三只', 'roll', 1.7, 1.1, 1.05, 1.5, 0.6, { splits: 3, hex: '#5A5258' }),
  // 9 海底
  crab: foe('大钳蟹', '一群一群来', 'sides', 1.4, 1.05, 1.1, 1.4, 1, { hex: '#E8402E' }),
  shark: foe('小鲨鱼', '冲得很快', 'drag', 0.7, 2.15, 1, 1.3, 0.85, { hex: '#5A86B0' }),
  hermit: foe('寄居蟹', '血很厚', 'roll', 5, 0.64, 1.38, 2.2, 0.38, { hex: '#3FB5A8' }),
  squid: foe('墨汁章鱼', '站远远喷墨', 'fire', 1.2, 1, 1.15, 1.2, 0.42, { far: true, throws: 'ink', hex: '#8A4BC8' }),
  puffer: foe('胖河豚', '越打越快，打店很痛', 'chase', 2.8, 0.95, 1.2, 3, 0.5, { rage: 1, hex: '#FFC23A' }),
  medusa: foe('粉水母', '旁边的怪会回血', 'crit', 2.3, 0.95, 1.1, 1.3, 0.12, { mends: 0.075, hex: '#FF9ACB' }),
  // 10 魔王城
  imp: foe('小恶魔', '一群一群来', 'sides', 1.45, 1.12, 1.02, 1.5, 1, { hex: '#E0301E' }),
  gargoyle: foe('石像鬼', '会飞，打到就往前闪', 'drag', 0.85, 2, 1.05, 1.4, 0.8, { flies: true, blinks: 2.6, hex: '#9AA6B0' }),
  knight: foe('黑骑士', '一下最多掉一半血', 'crit', 5, 0.72, 1.32, 2.6, 0.38, { skin: 0.5, hex: '#3A3A4E' }),
  gazer: foe('魔眼', '站远远射光', 'chase', 1.3, 1, 1.12, 1.3, 0.42, { far: true, throws: 'beam', hex: '#8A3FD0' }),
  drake: foe('小绿龙', '打店最痛', 'frost', 3, 1.05, 1.3, 3.4, 0.45, { hex: '#2FA35A' }),
  warlock: foe('暗巫师', '旁边的怪会回血', 'fire', 2.4, 0.95, 1.12, 1.4, 0.12, { mends: 0.08, hex: '#6A4AC8' }),
};
/** The series: monsters that belong together, with a picture of their own (assets/guard/foes-<n>.webp). foes: first four who fear nothing, the light ones before the strong ones, then the two with a weakness, both the same one; of the first series nobody fears anything. */
export const SERIES = {
  riders: { name: '抢单骑手', foes: ['chick', 'hare', 'tortoise', 'monkey'] },
  packs: { name: '外卖打包', foes: ['box', 'sticks', 'chilli', 'soup', 'cup', 'floaty'] },
  slimes: { name: '史莱姆', foes: ['jelly', 'sprout', 'ironblob', 'toxin', 'twins', 'ember'] },
  plants: { name: '植物怪', foes: ['shroom', 'pip', 'cactus', 'lotus', 'stump', 'dandy'] },
  goblins: { name: '哥布林', foes: ['gob', 'gobrun', 'gobwitch', 'ogre', 'gobshield', 'rocket'] },
  bones: { name: '墓地', foes: ['batty', 'bonebow', 'pumpkin', 'ghost', 'bonesword', 'mummy'] },
  snow: { name: '冰雪', foes: ['waddle', 'yeti', 'tusker', 'frostfairy', 'snowman', 'icecube'] },
  // for the stages 101 to 200; their pictures wait in tools/draft/guard and go to assets/guard with those stages
  lava: { name: '火山', foes: ['newt', 'wisp', 'golem', 'crater', 'fuse', 'coal'], waits: true },
  sea: { name: '海底', foes: ['crab', 'shark', 'hermit', 'squid', 'puffer', 'medusa'], waits: true },
  castle: { name: '魔王城', foes: ['imp', 'gargoyle', 'knight', 'gazer', 'drake', 'warlock'], waits: true },
};
/** Nobody new, but they come together for the first time: two of each of the three series before it, and at the very end one of six series. Every one another colour. Two of them have a weakness, each that of his own series: these are the only casts with two different ones. */
const mixed = (name, ...foes) => ({ name, foes, mixed: true });
/** One cast for ten stages: three series and all three mixed, three more and those mixed, one that is new, and the great mixture. */
export const CASTS = [
  SERIES.riders, SERIES.packs, SERIES.slimes, mixed('混战', 'chick', 'toxin', 'tortoise', 'chilli', 'floaty', 'twins'),
  SERIES.plants, SERIES.goblins, SERIES.bones, mixed('混战', 'shroom', 'batty', 'gobwitch', 'pumpkin', 'dandy', 'gobshield'),
  SERIES.snow, mixed('大混战', 'soup', 'toxin', 'tusker', 'ogre', 'dandy', 'bonesword'),
];
/** Which of a cast come in the ten stages, in the order in which they come: the first and the second together, then the second and the third, then the third and the fourth.
 * Of the two with a weakness (4 and 5) one comes in the first five stages, the other in the last five; so a stage has one weakness and no more. Only at the very end of a mixture both come. */
const TURNS = {
  4: [[0, 1], [0, 2], [1, 0, 2], [0, 1, 2], [1, 2, 0], [0, 1, 3], [0, 3, 2], [1, 0, 3], [1, 3, 2], [0, 3, 2]],
  6: [[0, 4, 1, 2], [1, 0, 4, 3], [4, 1, 2, 3], [0, 2, 4, 1], [1, 0, 4, 3], [0, 5, 1, 3], [5, 0, 2, 1], [1, 0, 3, 5], [0, 2, 5, 3], [1, 0, 5, 2]],
};
export const STAGES_EACH = 10;
/** 0 to 9: which cast a stage has. */
export const castAt = (n) => Math.min(CASTS.length, Math.max(1, Math.ceil(n / STAGES_EACH))) - 1;
const BOTH = [1, 4, 5, 2];
export const foesAt = (n) => { const { foes, mixed: all } = CASTS[castAt(n)], at = (Math.max(1, n) - 1) % STAGES_EACH; return (all && at === STAGES_EACH - 1 ? BOTH : TURNS[foes.length][at]).map((i) => foes[i]); };
/** 弱点 of a stage: none in the first ten, one after that, two at the end of a mixture. What comes there fears these or nothing, and so do the bosses. */
export const weakAt = (n) => [...new Set(foesAt(n).map((id) => FOES[id].fears).filter(Boolean))];
/** Those that come for the first time in this stage. */
export const newFoes = (n) => { const seen = new Set(); for (let i = 1; i < n; i++) for (const id of foesAt(i)) seen.add(id); return foesAt(n).filter((id) => !seen.has(id)); };
/** Who comes in round w of so many: [[id, share], …], one or two of them. The first alone, the first two until two fifths of the way, then the stronger ones. */
export function pairAt(n, w, waves) {
  const all = foesAt(n), at = w / waves, last = all.length - 1;
  const two = w === 1 ? [0] : all.length === 2 ? [0, 1] : all.length === 3 ? (at <= 0.5 ? [0, 1] : [1, 2]) : at <= 0.4 ? [0, 1] : at <= 0.5 ? [1, 2] : [2, last], parts = two.map((i) => FOES[all[i]].part), sum = parts.reduce((x, y) => x + y, 0);
  return two.map((i, at) => [all[i], parts[at] / sum]);
}
/** 背景: the ground of a run goes with who comes; [from, to, number of the picture assets/guard/bg-<n>.webp]. The slimes (21-30) have the forest of the beginning. */
const GROUNDS = [[1, 10, 1], [11, 20, 2], [31, 40, 4], [41, 50, 5], [51, 60, 6], [61, 70, 7], [71, 80, 8], [81, 90, 9], [91, 100, 10]];
export const groundAt = (n) => GROUNDS.find(([from, to]) => n >= from && n <= to)?.[2] ?? 0;
/** From which round to which each of them comes: { id: [from, to] }. */
export const spansAt = (n, waves) => { const spans = {}; for (let w = 1; w <= waves; w++) for (const [id] of pairAt(n, w, waves)) (spans[id] ??= [w, w])[1] = w; return spans; };

/** 弱点: what a dish they fear does to them counts so many times: ordinary ones and élites, small bosses, big bosses. */
export const WEAK = { foe: 1.5, small: 1.5, big: 2 };
/** What a boss can do besides his trick, as he looks. Every big one falls and stands up once more (RISE). mends: so much of his life a second; blinks: with every third of his life a step nearer. */
export const BOSS_TRAITS = {
  5: { splits: 3, text: '倒了跳出 3 只小的' }, 15: { film: 5, text: '雨衣挡掉头 5 下' }, 25: { splits: 6, text: '倒了跳出 6 只小的' }, 35: { rage: 0.8, text: '血越少，冲得越快' }, 45: { mends: 0.006, text: '慢慢补回自己的血' },
  55: { splits: 8, text: '倒了跳出 8 只小的' }, 65: { film: 8, text: '头盔挡掉头 8 下' }, 75: { blinks: 2.5, text: '掉三成血就闪近一步' }, 85: { rage: 1, text: '血越少，冲得越快' }, 95: { skin: 0.03, text: '一下打不掉很多血' },
  big: { rises: true, text: '倒下后再站起来一次' }, far: { far: true, text: '站远远丢' },
};
export const traitOf = (boss) => (boss.far ? BOSS_TRAITS.far : boss.size === 2 ? BOSS_TRAITS.big : BOSS_TRAITS[boss.stage]);
/** 双 boss: these stages end with two at once, who fear the same; the second (the big one of that stage) stands far out and throws. Not at the end of the mixtures, which are hard enough. part: how much of the life of one each has. */
export const DOUBLE = { 30: 20, 60: 50, 90: 80 }, HALVES = [0.55, 0.45];
/** The far one: where he stands, seconds between two throws, how much of one of his bites each takes, and how many he has before he comes nearer. */
export const LONG = { at: 10.5, every: 4, by: 0.6, most: 8, throws: { 20: 'pack', 50: 'venom', 80: 'beam' } };
/** 怕…: how the game says it, by feat. */
export const FEARS = { chase: '怕单体', sides: '怕范围', more: '怕弹射', spout: '怕直线', frost: '怕冰冻', fire: '怕燃烧', drag: '怕龙卷风', roll: '怕滚球', crit: '怕雷电' };
/**
 * 远程: stands so far out (80 metres, out of reach of the dishes that go only a short way) and throws at the shop: first after so many seconds, then again and again;
 * by: of what a hit at the door takes; fly: seconds it is in the air. After `most` throws it has nothing left and comes to the door like the others.
 */
export const AFAR = { at: [10.13, 10.35], first: 2.4, every: 4, by: 0.3, fly: 0.8, most: 5 };
/** 会飞: so high above the ground, in steps. */
export const HIGH_UP = 1.7;
/** 自爆: nearer than `r` it runs, so many times its pace, unless something slows it; at the door it stops and flashes for so many seconds; whoever beats it in that time is spared. */
export const FUSE = { r: 10, by: 1.8, long: 1 };
/** 召唤: the first time after so many seconds, then again and again, `most` times in all; never nearer to the shop than `r`. Those that are called bring neither money nor exp. */
export const CALLS = { first: 3, every: 6, most: 2, r: 6.5 };
/** 复活: lies there so long, and stands up with so much of a whole bar; the first bar is so much shorter that both together are what it would stand without. */
export const RISE = { down: 1.3, part: 0.5 };
/**
 * 偷金币: part: how much of what this run has earned one of them grabs at the door; most: all that are away at one time or gone for good are never more than so much of it;
 * by: how fast he is with the sack on his back; back: whoever beats him gets it all back, and so many orders' worth on top. Never from the bag of the player, and the shop is not hurt.
 */
export const THEFT = { part: 0.03, most: 0.15, by: 0.62, back: 1 };
/** 冻住: one dish at a time and never the 飞饼, so long; a finger on it takes off so much; and so many seconds until the next one. */
export const ICE = { long: 4, tap: 1.4, rest: 9 };
/** What an élite does besides, by the series he is of. */
export const ELITES = {
  riders: { blinks: 3, text: '一打到就往前冲' }, packs: { splits: 3, text: '倒了变三只' }, slimes: { splits: 4, text: '倒了变四只' }, plants: { mends: 0.05, text: '旁边的怪会回血' }, goblins: { calls: 2, crew: 'gob', text: '一路叫小兵' },
  bones: { rage: 0.9, text: '血越少，冲得越快' }, snow: { cool: true, text: '变慢、晕眩、推开都没用' }, lava: { bang: 8, text: '到门口就自爆' }, sea: { film: 8, text: '壳挡掉头 8 下' }, castle: { skin: 0.12, text: '一下打不掉很多血' },
};
const HOME = Object.fromEntries(Object.entries(SERIES).flatMap(([key, { foes }]) => foes.map((id) => [id, key])));
export const eliteOf = (look) => ELITES[HOME[look]];
/** Everybody who can be seen in a stage: the cast, and those they or their élites call. */
export const crewAt = (n) => [...new Set(foesAt(n).flatMap((id) => [id, FOES[id].crew, eliteOf(id)?.crew]).filter(Boolean))];
/** How many of all that come in a run are in the air. */
export const flyingAt = (n, waves) => { let sum = 0; for (let w = 1; w <= waves; w++) for (const [id, share] of pairAt(n, w, waves)) if (FOES[id].flies) sum += share / waves; return sum; };
/** Now and then one of gold: stands more, pays more. */
export const GOLDEN = { from: 6, share: 0.012, life: 3, pays: 6, size: 1.2 };
/** How much there is to do in a round is evened out: where the thick ones come there are fewer. */
export const burdenOf = (pair) => pair.reduce((sum, [id, share]) => { const f = FOES[id]; return sum + share * (f.life * (1 + (f.splits ?? 0) * 0.25 + (f.calls ?? 0) * CALLS.most * 0.4 / f.life) * f.pace ** 0.5); }, 0);
const manyOf = (pair) => Math.min(1.25, Math.max(0.6, burdenOf(pair) ** -0.55));
/** Times how many a round has: against the other rounds of its run, so that a run has as many in all as ever. */
export function manyAt(n, waves) {
  const many = Array.from({ length: waves }, (_, i) => manyOf(pairAt(n, i + 1, waves))), weigh = many.map((_, i) => 12 + (90 * i) / waves), all = weigh.reduce((x, y) => x + y, 0);
  const mean = many.reduce((sum, x, i) => sum + (x * weigh[i]) / all, 0);
  return many.map((x) => x / mean);
}

/** How much of what there is to beat in a stage is the work of each of them: { id: share }, 1 in all. */
export function shareAt(n, waves) {
  const many = manyAt(n, waves), share = {};
  let all = 0;
  for (let w = 1; w <= waves; w++) for (const [id, part] of pairAt(n, w, waves)) { const by = many[w - 1] * (12 + (90 * w) / waves) * part * FOES[id].life; share[id] = (share[id] ?? 0) + by; all += by; }
  for (const id in share) share[id] /= all;
  return share;
}

/** By stage: how much an order of these stands, against one of those they take the place of (STAGES.tough), so that a stage is as hard as it was. Found by tools/foesfit.cjs lines, foesline.py. */
export const STANDS = [0.775, 0.715, 0.69, 0.643, 0.608, 0.563, 0.512, 0.485, 0.422, 0.417, 0.495, 0.494, 0.52, 0.586, 0.622, 0.642, 0.64, 0.613, 0.628, 0.658, 0.616, 0.623, 0.663, 0.702, 0.736, 0.76, 0.747, 0.72, 0.697, 0.664, 1.28, 1.15, 1.09, 1.07, 0.939, 0.866, 0.807, 0.716, 0.684, 0.684, 1.52, 1.44, 1.49, 1.51, 1.47, 1.54, 1.57, 1.56, 1.65, 1.72, 0.828, 0.72, 0.664, 0.659, 0.628, 0.672, 0.784, 0.789, 0.864, 0.957, 0.799, 0.825, 0.825, 0.885, 0.928, 0.854, 0.784, 0.693, 0.574, 0.581, 1.08, 1.03, 1.01, 1.06, 0.925, 0.764, 0.671, 0.557, 0.478, 0.502, 1.19, 1.09, 1.09, 1.12, 1.15, 1.22, 1.2, 1.17, 1.12, 1.08, 1.12, 1.01, 0.935, 0.813, 0.723, 0.685, 0.731, 0.832, 0.938, 1.16];
