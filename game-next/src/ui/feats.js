// What an attack, a card or a 员工技能 does, as a picture of its own shape: a player tells them apart without reading.
// The words are behind the 「！」 of the page. The pictures are cells of assets/ui/more.webp (tools/kit/icons5.py).
import { moreIcon } from './skillicons.js';
import { clay } from './lifeparts.js';
import { h } from './dom.js';

const FEAT = { back: 'back', chase: 'one', punch: 'push', sides: 'many', more: 'hop', spout: 'line', crack: 'many', blind: 'stun', frost: 'ice', snare: 'slow', fire: 'bomb', smoke: 'twist', crit: 'bolt', pierce: 'line', crowd: 'many', chain: 'bolt', lift: 'push', roll: 'roll', drag: 'twist', pull: 'twist', big: 'crown' };
const AID = { fast: 'fast', heal: 'heal' }, KIND = { slow: 'slow', count: 'slow', sea: 'slow', stun: 'stun', spark: 'stun', freeze: 'stun', howl: 'stun', scatter: 'stun', night: 'stun', back: 'push', lure: 'push', twice: 'twice', hall: 'twice', heal: 'heal', fire: 'crown', chat: 'crown', durian: 'crown', whirl: 'crown' };
/** What a card of a dish makes more of (guard-data.js STEPS, CHANGES), what one for the whole shop does (SHOP). */
const STAT = { hit: 'hit', every: 'fast', crit: 'bolt', hurt: 'bolt', R: 'many', far: 'far', through: 'line', hops: 'hop', burn: 'bomb', long: 'slow', stay: 'slow', most: 'bomb', slows: 'ice', stuns: 'stun', blinds: 'stun', lifts: 'push', n: 'twice', burst: 'twice', split: 'many', flips: 'again', rise: 'hop', drops: 'bomb', swell: 'roll', jolt: 'bolt', shove: 'push', mud: 'slow',
  // what comes one after the other, what the 飞饼 takes from a dish, what a 终极版 has (guard-grow.js)
  bits: 'split', encore: 'again', widen: 'many', slam: 'hit', halves: 'split', crumbs: 'boom', soak: 'hit', gush: 'boom', shatter: 'split', relay: 'ice', embers: 'bomb', pops: 'boom', swirl: 'many', whip: 'twist', heavy: 'roll', juice: 'boom', charge: 'bolt', thunder: 'bolt', nip: 'ice', zap: 'bolt', lava: 'bomb' };
const SHOPS = { hit: 'hit', every: 'fast', crit: 'bolt', thick: 'shield', mend: 'heal', life: 'crown' };

/** How a dish attacks or helps. @param {{ feat?: string, aid?: string }} food  of guard-data.js */
export const wayIcon = (food) => (food.aid === 'money' ? clay('coin') : moreIcon(food.aid ? AID[food.aid] : FEAT[food.feat]));
/** The picture of an attack by its feat: beside a monster it says what that one fears. */
export const featIcon = (feat) => moreIcon(FEAT[feat] ?? 'star');
/** What a monster can do besides walking up and knocking, the most telling first, as pictures: { flies, bang, calls, … } of game/foes.js. */
const SIGNS = [['flies', 'wing'], ['bang', 'boom'], ['steals', 'loot'], ['freezes', 'ice'], ['calls', 'call'], ['far', 'far'], ['splits', 'split'], ['rises', 'rise'], ['hides', 'hide'], ['mends', 'heal'], ['film', 'film'], ['skin', 'shield'], ['cool', 'shield'], ['blinks', 'leap'], ['rage', 'fast']];
export const signsOf = (can) => { const all = SIGNS.filter(([what]) => can[what]).map(([, icon]) => icon); return all.length ? all : can.pace >= 1.6 ? ['fast'] : can.life >= 2.8 ? ['shield'] : []; };
export const statIcon = (stat) => moreIcon(STAT[stat] ?? 'star');
/** By what a 员工技能 does (SKILLS[].does), not by its word: that one is in the language of the player. */
export const kindIcon = ({ does }) => moreIcon(KIND[does] ?? 'star');
export const shopIcon = (id) => moreIcon(SHOPS[id] ?? 'star');

/** The words that count in an explanation wear a colour of their own: what burns, what slows, what holds, what throws back, what blows up, and every number. In both languages. */
const KEYS = [['is-fire', '燃烧|岩浆|会烧|一直烧|烧着|เผาไหม้|เผา|ลาวา'], ['is-ice', '冰冻|冻住|冻着|走得很慢|走得慢|走慢|越慢|แช่เย็น|แช่แข็ง|เดินช้า|ช้าลง'], ['is-hold', '晕眩|停住|乱走|看不到路|吸进去|吸进|มึน|ดูดเข้า'], ['is-push', '撞退|打退|抛回|กระเด็น|ผลัก'], ['is-boom', '炸开|爆开|自爆|爆汁|暴击|ระเบิด|คริติคอล|คริ'], ['is-num', '[+−×-]?\\d[\\d,.]*%?']];
const ALL = new RegExp(KEYS.map(([, words]) => `(${words})`).join('|'), 'g');
export function keyed(text) {
  const out = [];
  let at = 0;
  for (const hit of text.matchAll(ALL)) { if (hit.index > at) out.push(text.slice(at, hit.index)); out.push(h('b', { class: 'gd-key ' + KEYS[hit.slice(1).findIndex((one) => one !== undefined)][0] }, hit[0])); at = hit.index + hit[0].length; }
  if (at < text.length) out.push(text.slice(at));
  return out;
}
