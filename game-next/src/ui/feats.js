// What an attack, a card or a 员工技能 does, as a picture of its own shape: a player tells them apart without reading.
// The words are behind the 「！」 of the page. The pictures are cells of assets/ui/more.webp (tools/kit/icons5.py).
import { moreIcon } from './skillicons.js';
import { clay } from './lifeparts.js';

const FEAT = { back: 'back', chase: 'one', punch: 'push', sides: 'many', more: 'hop', spout: 'line', crack: 'many', blind: 'stun', frost: 'ice', snare: 'slow', fire: 'bomb', smoke: 'twist', crit: 'bolt', pierce: 'line', crowd: 'many', chain: 'bolt', lift: 'push', roll: 'roll', drag: 'twist', pull: 'twist', big: 'crown' };
const AID = { fast: 'fast', heal: 'heal' }, KIND = { slow: 'slow', count: 'slow', sea: 'slow', stun: 'stun', spark: 'stun', freeze: 'stun', howl: 'stun', scatter: 'stun', night: 'stun', back: 'push', lure: 'push', twice: 'twice', hall: 'twice', heal: 'heal', fire: 'crown', chat: 'crown', durian: 'crown', whirl: 'crown' };
/** What a card of a dish makes more of (guard-data.js STEPS, CHANGES), what one for the whole shop does (SHOP). */
const STAT = { hit: 'hit', every: 'fast', crit: 'bolt', hurt: 'bolt', R: 'many', far: 'far', through: 'line', hops: 'hop', burn: 'bomb', long: 'slow', stay: 'slow', most: 'bomb', slows: 'ice', stuns: 'stun', blinds: 'stun', lifts: 'push', n: 'twice', burst: 'twice', split: 'many', flips: 'again', rise: 'hop', drops: 'bomb', swell: 'roll', jolt: 'bolt', shove: 'push', mud: 'slow' };
const SHOPS = { hit: 'hit', every: 'fast', crit: 'bolt', thick: 'shield', mend: 'heal', life: 'crown' };

/** How a dish attacks or helps. @param {{ feat?: string, aid?: string }} food  of guard-data.js */
export const wayIcon = (food) => (food.aid === 'money' ? clay('coin') : moreIcon(food.aid ? AID[food.aid] : FEAT[food.feat]));
/** The picture of an attack by its feat: beside a monster it says what that one fears. */
export const featIcon = (feat) => moreIcon(FEAT[feat] ?? 'star');
/** What a monster can do besides walking up and knocking, the most telling first, as pictures: { flies, bang, calls, … } of game/foes.js. */
const SIGNS = [['flies', 'wing'], ['bang', 'boom'], ['calls', 'call'], ['far', 'far'], ['splits', 'split'], ['rises', 'rise'], ['hides', 'hide'], ['mends', 'heal'], ['film', 'film'], ['skin', 'shield'], ['cool', 'shield'], ['blinks', 'leap'], ['rage', 'fast']];
export const signsOf = (can) => { const all = SIGNS.filter(([what]) => can[what]).map(([, icon]) => icon); return all.length ? all : can.pace >= 1.6 ? ['fast'] : can.life >= 2.8 ? ['shield'] : []; };
export const statIcon = (stat) => moreIcon(STAT[stat] ?? 'star');
/** By what a 员工技能 does (SKILLS[].does), not by its word: that one is in the language of the player. */
export const kindIcon = ({ does }) => moreIcon(KIND[does] ?? 'star');
export const shopIcon = (id) => moreIcon(SHOPS[id] ?? 'star');
