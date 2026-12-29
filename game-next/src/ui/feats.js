// What an attack, a card or a 员工技能 does, as a picture of its own shape: a player tells them apart without reading.
// The words are behind the 「！」 of the page. The pictures are cells of assets/ui/more.webp (tools/kit/icons5.py).
import { moreIcon } from './skillicons.js';
import { clay } from './lifeparts.js';

const FEAT = { back: 'back', chase: 'one', punch: 'push', sides: 'many', more: 'hop', spout: 'line', crack: 'many', blind: 'stun', frost: 'ice', snare: 'slow', fire: 'bomb', smoke: 'twist', crit: 'bolt', pierce: 'line', crowd: 'many', chain: 'bolt', lift: 'push', roll: 'roll', drag: 'twist', pull: 'twist', big: 'crown' };
const AID = { fast: 'fast', heal: 'heal' }, KIND = { 延时: 'slow', 晕眩: 'stun', 推回: 'push', 双份: 'twice', 信誉: 'heal', boss: 'crown' };
/** What a card of a dish makes more of (guard-data.js STEPS, CHANGES), what one for the whole shop does (SHOP). */
const STAT = { hit: 'hit', every: 'fast', crit: 'bolt', hurt: 'bolt', R: 'many', far: 'far', through: 'line', hops: 'hop', burn: 'bomb', long: 'slow', stay: 'slow', most: 'bomb', slows: 'ice', stuns: 'stun', blinds: 'stun', lifts: 'push', n: 'twice', burst: 'twice', split: 'many', flips: 'again', rise: 'hop', drops: 'bomb', swell: 'roll', jolt: 'bolt' };
const SHOPS = { hit: 'hit', every: 'fast', crit: 'bolt', thick: 'shield', mend: 'heal', life: 'crown' };

/** How a dish attacks or helps. @param {{ feat?: string, aid?: string }} food  of guard-data.js */
export const wayIcon = (food) => (food.aid === 'money' ? clay('coin') : moreIcon(food.aid ? AID[food.aid] : FEAT[food.feat]));
export const statIcon = (stat) => moreIcon(STAT[stat] ?? 'star');
export const kindIcon = (kind) => moreIcon(KIND[kind] ?? 'star');
export const shopIcon = (id) => moreIcon(SHOPS[id] ?? 'star');
