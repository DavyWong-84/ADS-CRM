// 礼包码: a word that is typed in once and brings a pack. There is no server: the check is made here, on
// the phone, and a code that was used is remembered in the save.
//   save.seen['code:<id>']  this code was taken
//
// The codes themselves are not written here, only what hashOf() makes of them, so that reading the
// shipped source does not give them away at a glance. That is all it does: whoever changes the page
// can give himself anything, with or without a code.
//
// One more code:
//   1. node tools/codehash.cjs THECODE      prints the code as it is compared, and its hash
//   2. add a line to CODES with that hash and an `id` of its own (the id is what the save remembers:
//      never give an old id to a new code, and do not name it after the code)
//   3. a test in tools/simtest.cjs beside those of the first code
import { giveReward, staminaState } from './daily.js';
import { keepGift, openIngredients } from './collection.js';
import { DISH_SHOWN } from '../upcoming.js';
import { openShops } from './business.js';
import { recruit, STAFF_NAMES } from './staff.js';
import { heroLevel, addXp, xpFor, topLevel } from './hero.js';
import { SKILL_ORDER } from './powers.js';
import { CARD_IDS, turnOn } from './cards.js';
import { SS_SHOWN } from '../upcoming.js';

/**
 * What a code brings, all of it optional:
 *   reward      a reward table of daily.js giveReward: gems, stamina (up to STAMINA.most), bag (福袋券) ...
 *   coins       coins as a plain number (`coins` of a reward table would be counted in lucky bags)
 *   everySkill  shards for each skill of the game, open or not
 *   everyCard   cards for each ingredient of the venues that are open; manyCards: so many since the dishes have levels
 *   pieces      { slot: count } of powers.js LOOK_SLOTS
 *   stock       { material: count } of staff.js MATERIALS
 *   staff       [grade, perk, face] of each who comes to work (staff.js GRADES, PERKS); without a face they go round by turns
 *   heroLevel   the 头家 is brought up to this level, if he is below it
 *   cards       the 终身卡 and a 月卡 (cards.js); what they give at once is in the pack anyway
 *   unlockAll   the switch 全部解锁 of the settings is turned on
 *   allTrade    every venue trades from now on, its levels done or not: without a shop, staff and stock are of no use
 */
const CODES = [
  // for the testers: everything the game has, enough to bring skills, ingredients and gear to their top
  // and four shops to the level a 头家 of 60 can build
  {
    id: 'tester1', hash: '1j0g12u4rai',
    reward: { gems: 30000, stamina: 500 },
    coins: 1000000,
    everySkill: 23900,
    everyCard: 40, manyCards: 2000,
    pieces: { wok: 800, outfit: 800 },
    stock: { brick: 250, wood: 120, tile: 60, neon: 20, nest: 30, jokerA: 3, jokerS: 2, hire: 50, hireTop: 30, shardTicket: 30, bagTicket: 50, hammer: 60, scroll: 60, ...(SS_SHOWN && { token: 30, ember: 30 }) },
    staff: [
      [4, 'keeper'], [4, 'buyer'], [3, 'keeper'], [3, 'runner'], [3, 'buyer'], [2, 'keeper'], [2, 'runner'], [2, 'buyer'],
      [1, 'keeper'], [1, 'runner'], [0, 'runner'], [0, 'buyer'],
      // with two of the 名厨 above and a 小丑卡: one more 厨神 to make
      [3, 'keeper', 2], [3, 'runner', 6], [3, 'buyer', 9],
      // two of the hidden ones, and one who is an SS already
      ...(SS_SHOWN ? [[4, 'keeper', 12], [4, 'runner', 17], [5, 'keeper', 0]] : []),
    ],
    heroLevel: 60,
    unlockAll: true,
    allTrade: true,
    cards: true,
  },
];

/** A code as it is compared: capitals, without spaces and dashes (" ab-12 cd " is "AB12CD"); full-width letters count as plain ones. */
export const normalize = (text) => String(text ?? '').normalize('NFKC').toUpperCase().replace(/[\s\-_\u2010-\u2015]/g, '');

// cyrb53 (public domain): 53 bits of a string, the same on every phone.
function cyrb53(text, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
/** What CODES holds in place of a code: of the normalized code, with the name of the game before it. */
export const hashOf = (code) => cyrb53('towkay:' + code, 2026).toString(36);


/**
 * Takes the pack of a code, once per save.
 * @returns {{ ok: true, id: string, gifts: object[], level?: { from: number, to: number }, unlocked?: true, shops?: string[] }
 *   | { ok: false, reason: 'empty' | 'unknown' | 'used' }}
 *   gifts: every single one as it was booked (collection.js Gift; mergeGifts makes them short to show),
 *   level: the 头家 rose, unlocked: 全部解锁 was off and is on now, shops: venues that trade from now on
 */
export function redeem(save, data, now, random, text) {
  const typed = normalize(text);
  if (!typed) return { ok: false, reason: 'empty' };
  const hash = hashOf(typed), code = CODES.find((one) => one.hash === hash);
  if (!code) return { ok: false, reason: 'unknown' };
  if (save.seen['code:' + code.id]) return { ok: false, reason: 'used' };
  save.seen['code:' + code.id] = true;

  const result = { ok: true, id: code.id, gifts: [] };
  const keep = (gift) => { keepGift(save, gift); result.gifts.push(gift); };
  // first what opens things: the cards below are of all that is open
  if (code.unlockAll && save.settings.unlockAll !== true) { save.settings.unlockAll = true; result.unlocked = true; }
  if (code.allTrade) {
    save.seen.allTrade = true;
    const shops = openShops(save, data, now);
    if (shops.length) result.shops = shops;
  }
  const target = Math.min(topLevel(save), code.heroLevel ?? 0);
  if (heroLevel(save).level < target) {
    const { from, to } = addXp(save, xpFor(target) - save.hero.xp);
    result.level = { from, to };
  }

  const had = staminaState(save, data, now).have;
  const given = giveReward(save, data, now, random, code.reward ?? {}), filled = staminaState(save, data, now).have - had;
  // stamina ends at STAMINA.most: the gift says what was really added
  result.gifts.push(...given.flatMap((gift) => (gift.kind !== 'stamina' ? [gift] : filled > 0 ? [{ ...gift, count: filled }] : [])));
  if (code.cards) for (const id of CARD_IDS) turnOn(save, now, id);
  if (code.coins) keep({ kind: 'coins', amount: code.coins });
  if (code.everySkill) for (const skill of SKILL_ORDER) keep({ kind: 'shards', skill, count: code.everySkill });
  if (code.everyCard) for (const ingredient of openIngredients(save, data)) keep({ kind: 'card', ingredient, count: DISH_SHOWN ? code.manyCards : code.everyCard });
  for (const [slot, count] of Object.entries(code.pieces ?? {})) keep({ kind: 'pieces', slot, count });
  for (const [id, count] of Object.entries(code.stock ?? {})) keep({ kind: 'stock', id, count });
  (code.staff ?? []).forEach(([grade, perk, own], turn) => { if (recruit(save, { grade, perk, face: own ?? turn % STAFF_NAMES.length })) result.gifts.push({ kind: 'staff', grade, count: 1 }); });
  return result;
}

const SHOWN_IN = ['gems', 'coins', 'stamina', 'staff', 'shards', 'pieces', 'stock', 'card', 'cards', 'ticket', 'look'];
const CARDS_SHOWN = 6;           // cards of more ingredients than this are one line together
const itemOf = (gift) => gift.skill ?? gift.slot ?? gift.id ?? gift.ingredient ?? gift.look ?? gift.grade ?? '';

/**
 * A long list of gifts (fifty bags) as few lines: those of one kind and thing become one, their counts
 * added up, in an order that is good to read. For showing only; nothing is booked here.
 */
export function mergeGifts(gifts) {
  const lines = new Map(), many = new Set(gifts.filter(({ kind }) => kind === 'card').map(({ ingredient }) => ingredient)).size > CARDS_SHOWN;
  if (many) gifts = gifts.map((gift) => (gift.kind === 'card' ? { kind: 'cards', count: gift.count } : gift));
  for (const gift of gifts) {
    const key = `${gift.kind}:${itemOf(gift)}`, line = lines.get(key);
    if (!line) { const { size, whole, ...own } = gift; lines.set(key, own); }
    else if (gift.kind === 'coins') line.amount += gift.amount;
    else if (gift.count) line.count += gift.count;
  }
  const place = ({ kind }) => (SHOWN_IN.indexOf(kind) + 1 || SHOWN_IN.length + 1);
  return [...lines.values()].sort((a, b) => place(a) - place(b));
}

/** For the tests: the table as it stands, without the hashes. */
export const codePacks = () => CODES.map(({ hash, ...pack }) => pack);
