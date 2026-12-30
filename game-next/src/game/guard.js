// 外卖守店 and the save: which stages are open, who is on duty with what he has learned, the three 守店技能 that go along,
// the fees and their goals, and what a run leaves behind. Pure functions on the Save object. The run itself is guard-run.js,
// every number guard-data.js; tickets, the level that opens it and the prices of the dishes are those of delivery.js.
//   save.guard { stage: the highest one won, lost: runs lost on the next one, stars: { 5: 3 }, fed, best, clean, bosses: what the fees go by, take: [face] the
//                skills the player chose, menu: [id] the dishes he chose, team: [id] whom he put on duty (0: whoever is best), posts: { hawker: { id, at } } }
//   save.staff.list[…] { gx: exp, gp: [力量 敏捷 手艺 精力 魅力] points he was given }  both only once there is something in them
// What a stored save may hold is cleaned by readGuard and readLearned in guard-data.js, which save.js uses.
import { ATTR_ORDER, incomeShare, heroLevel } from './hero.js';
import { SS_SHOWN, DISH_SHOWN, MORE_SHOWN, FOES_SHOWN, GROW_SHOWN, SELF_SHOWN, LANE_SHOWN } from '../upcoming.js';
import { dishLevel, colourOf, helpOf, aidShare, COLOUR, GREEN, BLUE, PURPLE, GOLD, DISH } from './dishup.js';
import { whereabouts, addStock, STARS, starPlus, isHidden, recruit, PERKS } from './staff.js';
import { strengthOf, hitOf } from './strength.js';
import { learnedDishes } from './foodcourt.js';
import { dishesFor, DELIVERY } from './delivery.js';
import { CARD_IDS, canUse } from './cards.js';
import { AIDS, HERO, KIN, LANE, PLATES, leadIn, schooled, strikes } from './lane-data.js';
import {
  EVEN, GUARD, RAGE, rageOf, SPEEDS, priceOf, leadOf, RANK, FORCE, PER_LEVEL, STAR_LIFT, HIGH_LIFT, LATE, HIGH, takesAt, SIGNS, TOKENS, COMES, LEVEL, EXP, TALENT, TYPES, SKILLS, FOOD, BASE, attacks, MARKUP, TAX, FEES, FEE_ORDER, FIRST, TICKETS, SPRINT, placesAt, stageAt, bossOf, isFirm, traitAt, FOES, foesAt, shareAt, flyingAt, roundsAt, learned,
} from './guard-data.js';

export { createGuard } from './guard-run.js';
export { createLane } from './lane-run.js';
export { hitOf } from './strength.js';

const HOUR = 3600000;

/* ----------------------------------------------------------------- staff */

export const canGuard = ({ face, grade = 0 }) => !!TALENT[face] && (grade >= HIGH || !LATE.includes(face));
const expFor = (level) => LEVEL.exp * (level / LEVEL.at) ** LEVEL.power;
/** { level, cap, exp, into, need }: into of need on the way to the next level; need 0 at the top of his grade. */
export function levelOf({ grade, gx = 0 }) {
  const cap = RANK.cap[grade], level = Math.min(cap, Math.max(1, Math.floor(LEVEL.at * (gx / LEVEL.exp) ** (1 / LEVEL.power) + 1e-9))), from = level === 1 ? 0 : expFor(level);
  return { level, cap, exp: gx, into: level === cap ? 0 : Math.floor(gx - from), need: level === cap ? 0 : Math.ceil(expFor(level + 1) - from) };
}
/** What he was born with, by his grade: { strength: 12, … }. */
const giftOf = ({ face }) => TALENT[face] ?? [2, 2, 2, 2, 2];
const shared = (points, one) => Object.fromEntries(ATTR_ORDER.map((id, i) => [id, (points * giftOf(one)[i]) / 10]));
const bornWith = (one) => shared(RANK.base[one.grade], one);
export const attrsOf = (one) => { if (SELF_SHOWN) return shared(RANK.base[one.grade] + (levelOf(one).level - 1) * PER_LEVEL, one); const born = bornWith(one); return Object.fromEntries(ATTR_ORDER.map((id, i) => [id, Math.min(RANK.cap[one.grade], born[id] + (one.gp?.[i] ?? 0))])); };
/** The most one of his attributes can come to at the top of his grade: the rim of his figure. */
export const rimOf = (one) => (SELF_SHOWN ? (RANK.base[one.grade] + (RANK.cap[one.grade] - 1) * PER_LEVEL) * Math.max(...giftOf(one)) / 10 : RANK.cap[one.grade]);
/** With what his stars (升星, staff.js) add. */
const liftOf = (one) => (one.grade < HIGH ? 1 + STAR_LIFT * (one.up ?? 0) : 1 + HIGH_LIFT.from + HIGH_LIFT.star * (one.up ?? 0)) * (isHidden(one) ? HIGH_LIFT.hidden : 1);
export const powerOf = (one) => Math.round(ATTR_ORDER.reduce((sum, id) => sum + attrsOf(one)[id], 0) * liftOf(one) * 10);      // 战力 as it is shown
export const freePoints = (one) => (SELF_SHOWN ? 0 : Math.max(0, (levelOf(one).level - 1) * PER_LEVEL - (one.gp ?? []).reduce((sum, n) => sum + n, 0)));
const member = (save, id) => save.staff.list.find((one) => one.id === id) ?? null;
function give(one, i, count) {
  const room = RANK.cap[one.grade] - attrsOf(one)[ATTR_ORDER[i]], by = Math.min(count, Math.floor(room), freePoints(one));
  if (by < 1) return 0;
  one.gp ??= [0, 0, 0, 0, 0];
  one.gp[i] += by;
  return by;
}
export function trainStaff(save, id, attr, count = 1) {
  const one = member(save, id), i = ATTR_ORDER.indexOf(attr);
  if (!one || i < 0) return { ok: false, reason: 'unknown' };
  if (freePoints(one) < 1) return { ok: false, reason: 'points' };
  const by = give(one, i, count);
  return by ? { ok: true, by } : { ok: false, reason: 'full' };
}
/** 一键加点: every free point of these to the lowest attribute, one by one. */
function spendAll(one) {
  let spent = 0;
  while (freePoints(one) > 0) {
    const now = attrsOf(one), i = ATTR_ORDER.map((id, at) => at).filter((at) => now[ATTR_ORDER[at]] + 1 <= RANK.cap[one.grade]).sort((a, b) => now[ATTR_ORDER[a]] - now[ATTR_ORDER[b]] || a - b)[0];
    if (i === undefined || !give(one, i, 1)) break;
    spent++;
  }
  return spent;
}
export function trainTeam(save, ids = teamOf(save).list.map((one) => one?.id)) {
  const spent = ids.map((id) => member(save, id)).filter(Boolean).reduce((sum, one) => sum + spendAll(one), 0);
  return spent ? { ok: true, spent } : { ok: false, reason: 'points' };
}
/** Takes the points back, for nothing: he may be tried out in another way. */
export function untrain(save, id) {
  const one = member(save, id);
  if (!one?.gp?.some((n) => n > 0)) return { ok: false, reason: 'none' };
  delete one.gp;
  return { ok: true };
}

/** One from every shop learns while he minds it: the first of its team. Books the hours since the last look. True when somebody learned. */
export function settlePosts(save, now) {
  const own = save.guard, before = own.posts;
  let learned = false;
  own.posts = {};
  for (const [shop, ids] of Object.entries(save.staff.posts)) {
    const one = ids.map((id) => member(save, id)).find((who) => who && canGuard(who));
    if (!one) continue;
    const last = before[shop], hours = last?.id === one.id ? Math.min(EXP.hours, Math.max(0, now - last.at) / HOUR) : 0, exp = Math.floor(hours * EXP.post);
    if (exp > 0) { one.gx = (one.gx ?? 0) + exp; learned = true; }
    own.posts[shop] = { id: one.id, at: exp > 0 || last?.id !== one.id ? now : Math.min(last.at, now) };
  }
  return learned;
}

/* ------------------------------------------------------------------ team */

export const passed = (save) => save.guard.stage;
/** The level of the 头家 that opens a stage: with every level of his there is one more. */
export const heroFor = (n) => Math.max(1, n - 1);
/** What the stage after the last one won waits for: { stage, need: the level of the 头家 } or null. */
export function waitsFor(save) {
  const stage = Math.min(GUARD.stages, save.guard.stage + 1), need = heroFor(stage);
  return stage > 1 && heroLevel(save).level < need ? { stage, need } : null;
}
/** The furthest stage he can play. */
export const nextStage = (save) => Math.min(GUARD.stages, save.guard.stage + (waitsFor(save) ? 0 : 1));
export const stageOpen = (save, n) => n >= 1 && n <= nextStage(save);
export const starsAt = (save, n) => save.guard.stars[n] ?? 0;
export const threeStars = (save) => Object.values(save.guard.stars).filter((stars) => stars === 3).length;

const TEMPS = [6, 8].map((face, i) => ({ id: -1 - i, temp: true, grade: 0, perk: null, face }));
/** Whoever minds a venue may help here as well: it takes nothing from the venue. Who is on an errand is away. */
export const guards = (save) => save.staff.list.filter((one) => canGuard(one) && whereabouts(save, one.id)?.job === undefined).sort((a, b) => powerOf(b) - powerOf(a) || b.grade - a.grade || a.id - b.id);

/**
 * Who is on duty: { places, list: [one | null], sums, power, good: { drink: 0.12 }, rep }. The places the player filled stay as
 * he left them, the others go to the best there are; nobody comes more than twice; the first two are never empty.
 */
export function teamOf(save) {
  const places = placesAt(passed(save)), free = guards(save), list = Array(places).fill(null), taken = new Set(), faces = {};
  const fits = (one) => !taken.has(one.id) && (faces[one.face] ?? 0) < GUARD.twins, seat = (i, one) => { list[i] = one; taken.add(one.id); faces[one.face] = (faces[one.face] ?? 0) + 1; };
  for (let i = 0; i < places; i++) { const one = free.find(({ id }) => id === save.guard.team[i]); if (one && fits(one)) seat(i, one); }
  for (let i = 0; i < places; i++) { const one = list[i] ? null : free.find(fits); if (one) seat(i, one); }
  for (let i = 0, spare = 0; i < 2; i++) if (!list[i]) list[i] = TEMPS[spare++];
  const here = list.filter(Boolean), sums = Object.fromEntries(ATTR_ORDER.map((id) => [id, here.reduce((sum, one) => sum + attrsOf(one)[id] * liftOf(one), 0)]));
  const good = Object.fromEntries(Object.entries(TYPES).map(([type, { good: faces_ }]) => [type, here.filter((one) => !one.temp && faces_.includes(one.face)).map(({ grade }) => RANK.good[grade]).sort((a, b) => b - a).slice(0, 2).reduce((sum, by) => sum + by, 0)]));
  const force = strengthOf(save, { list, sums });
  return { places, list, sums, power: Math.round(ATTR_ORDER.reduce((sum, id) => sum + sums[id], 0)), good, force, rep: force.trust };
}
/** How much dearer what is delivered is: by the 魅力 of the whole team. */
export const priceNow = (team) => priceOf(team.sums.charm / (SELF_SHOWN ? EVEN[ATTR_ORDER.indexOf('charm')] : 1));
/** What the level of the 头家 does in a run: every attack so many times as strong. */
export const leadNow = (save) => leadOf(heroLevel(save).level);
/** How many of the two cards he can use now: none, one, both. */
export const cardsHeld = (save, now) => CARD_IDS.filter((id) => canUse(save, id, now)).length;
/** 越输越强: how much stronger the attacks are on this stage by now, as a share; only on the one that comes next. */
export const rageNow = (save, stage, now) => (stage === save.guard.stage + 1 ? rageOf(save.guard.lost, cardsHeld(save, now)) : 0);
/** [{ by, open }]: ×1 and ×1.5 for everybody, ×2 with one of the cards, ×3 with both. */
export const speedsOf = (save, now) => { const top = 1 + cardsHeld(save, now); return SPEEDS.map((by, i) => ({ by, open: i <= top })); };
/** Puts somebody on a place (null: whoever is best). Who stands on another place changes with the one who was here. */
export function placeGuard(save, index, id) {
  const { list, places } = teamOf(save), own = save.guard, ids = list.map((one) => (one && !one.temp ? one.id : 0));
  if (index < 0 || index >= places) return { ok: false, reason: 'place' };
  if (id === null) { own.team[index] = 0; return { ok: true }; }
  const one = guards(save).find((who) => who.id === id);
  if (!one) return { ok: false, reason: 'busy' };
  const from = ids.indexOf(id), before = ids[index];
  if (from < 0 && list.filter((who, i) => i !== index && who && !who.temp && who.face === one.face).length >= GUARD.twins) return { ok: false, reason: 'twins' };
  own.team = ids;
  own.team[index] = id;
  if (from >= 0 && from !== index) own.team[from] = before;
  return { ok: true };
}
export function placeBest(save) { save.guard.team = []; return { ok: true }; }

/* ---------------------------------------------------------------- skills */

/** The skills of those on duty (in 2.0 only from S on), by face, each as good as the best one who has it: [{ id, grade, more, one, sign: the dish that is his (SIGNS), only of an SS }]. */
export function skillsOf(save) {
  const best = new Map();
  for (const one of teamOf(save).list) if (one && !one.temp && SKILLS[one.face] && (!LANE_SHOWN || one.grade >= HIGH - 1) && !(best.get(one.face)?.worth >= one.grade * 100 + (one.up ?? 0))) best.set(one.face, { id: one.face, grade: one.grade, more: starPlus(one.up, one.grade), worth: one.grade * 100 + (one.up ?? 0), one, sign: one.grade >= HIGH ? SIGNS[one.face]?.dish ?? null : null });
  return [...best.values()];
}
/** What is good for a stage: those against bosses when one comes, and one who can be held for 拉着聊天. */
export const skillFits = (id, stage) => SKILLS[id].kind !== 'boss' || (!!bossOf(stage) && !(SKILLS[id].does === 'chat' && isFirm(bossOf(stage))));
/** Of the skills of an SS one a run: the first of them stays, and whatever is not one. */
const oneHigh = (list) => { const first = list.find(({ grade }) => grade >= HIGH); return list.filter((one) => one.grade < HIGH || one === first); };
/** So many skills he takes along by now. */
export const takesNow = (save) => (LANE_SHOWN ? Math.min(2, takesAt(save.guard.stage)) : takesAt(save.guard.stage));
/** Those that go along, takesNow of them: those the player chose, as long as they are on duty; the best for the stage for the rest. No more than one of an SS. */
export function takenSkills(save, stage = nextStage(save)) {
  const all = skillsOf(save), most = takesNow(save), own = oneHigh(save.guard.take.map((id) => all.find((one) => one.id === id)).filter(Boolean)).slice(0, most);
  const worth = ({ id, grade }) => SKILLS[id].good + grade * 0.6 + (skillFits(id, stage) ? 0 : -20) + (SKILLS[id].kind === 'boss' ? 1.5 : 0);
  return oneHigh([...own, ...all.filter((one) => !own.includes(one)).sort((a, b) => worth(b) - worth(a))]).slice(0, most);
}
/** Takes a skill along or leaves it at home; with as many as he may the first one makes room, and for the one of an SS the other SS. `instead`: who made room. */
export function chooseSkill(save, id, stage) {
  const one = skillsOf(save).find((who) => who.id === id);
  if (!one) return { ok: false, reason: 'away' };
  const now = takenSkills(save, stage), ids = now.map((who) => who.id), high = one.grade >= HIGH ? now.find(({ grade }) => grade >= HIGH) : null;
  if (ids.includes(id)) { save.guard.take = ids.filter((who) => who !== id); return { ok: true, taken: false }; }
  save.guard.take = [...ids.filter((who) => who !== high?.id), id].slice(-takesNow(save));
  return { ok: true, taken: true, instead: high?.id ?? null };
}

/* -------------------------------------------------------------- dishes */

/** The dishes that can come along: those the player has learned. 飞饼 is always there and takes no place. { attack: [id], aid: [id] } */
export function larder(save, data) {
  const known = learnedDishes(save, data).filter((id) => FOOD[id] && !FOOD[id].later && id !== BASE);
  return { attack: known.filter(attacks), aid: known.filter((id) => !attacks(id)) };
}
/** Whether its button is on the home page: from the level that opens it (delivery.js); who has played it before keeps it. */
export const guardShown = (save) => save.settings.unlockAll === true || (save.stars[DELIVERY.after] ?? 0) > 0 || save.guard.fed > 0;
/** Whether it is open: { open, have, need: learned dishes that attack, shown: the level that opens it is passed }. */
export function guardOpen(save, data) {
  const have = LANE_SHOWN ? strikers(save, data).length : larder(save, data).attack.length, need = LANE_SHOWN ? LANE.needs : GUARD.needs, shown = guardShown(save);
  return { open: have >= need && shown, have, need, shown };
}
/** 弱点: how much of a stage a dish gets at the weak point of: of 1 what its monsters are, by what there is of each, and the boss. */
export const hitsWeak = (id, stage) => { if (!attacks(id)) return 0; const { feat } = FOOD[id], share = shareAt(stage, roundsAt(stage)); return foesAt(stage).reduce((sum, one) => sum + (FOES[one].fears === feat ? share[one] ?? 0 : 0), 0) + (bossOf(stage)?.fears.includes(feat) ? 0.4 : 0); };
/** The dishes that get a star: those that hit a weakness of this stage; one of them, two at the end of a mixture, none in the first ten. */
export const starred = (ids, stage) => ids.filter((id) => hitsWeak(id, stage) > 0);
/** The dishes of a stage: those the player chose as long as he has them, and for the rest of the places those that are good against its orders. */
export function menuOf(save, data, stage = nextStage(save)) {
  const { attack, aid } = larder(save, data), trait = traitAt(stage), own = save.guard.menu, worth = (id) => (FOES_SHOWN ? Math.min(4, 8 * hitsWeak(id, stage)) - (FOOD[id].low ? 6 * flyingAt(stage, roundsAt(stage)) : 0) : FOOD[id].good?.includes(trait) ? 4 : 0) + (['one', 'crit'].includes(FOOD[id].role) && bossOf(stage) ? 2 : 0) + (DISH_SHOWN && DISH[id] ? (dishLevel(save, id) - 1) / 8 : gradeOf(save, data, id));
  const holds = (id) => ['hold', 'holds'].includes(FOOD[id].role), fill = (list, most) => { const taken = own.filter((id) => list.includes(id)).slice(0, most); return [...taken, ...list.filter((id) => !taken.includes(id)).map((id, i) => [worth(id) - i * 0.01, id]).sort((a, b) => b[0] - a[0]).map(([, id]) => id)].slice(0, most); };
  // where the orders run (SPRINT) one that holds them back is among them, unless the player has filled all places himself
  const first = fill(attack, GUARD.attack), help = stage >= SPRINT.from && own.filter((id) => first.includes(id)).length < GUARD.attack && !first.some(holds) && attack.filter(holds).sort((a, b) => worth(b) - worth(a))[0];
  if (help) first[first.length - 1] = help;
  return [BASE, ...first, ...fill(aid, GUARD.aid)];
}
/** Puts a dish on the menu in the place of another one (null: a free place), or both change places. */
export function chooseDish(save, data, id, instead, stage) {
  const now = menuOf(save, data, stage), { attack, aid } = larder(save, data), list = attacks(id) ? attack : aid;
  if (!list.includes(id)) return { ok: false, reason: 'unknown' };
  const at = now.indexOf(instead), from = now.indexOf(id);
  if (at < 0 || attacks(instead) !== attacks(id)) return { ok: false, reason: 'place' };
  now[at] = id;
  if (from >= 0) now[from] = instead;
  save.guard.menu = now.filter((one) => one !== BASE);
  return { ok: true };
}
/** How good the ingredients of a dish are (食材卡), 0 to 2: the average of them. */
export function gradeOf(save, data, id) {
  const steps = data.RECIPES[id] ? [...new Set(data.RECIPES[id].steps)] : [];
  return steps.length ? steps.reduce((sum, one) => sum + Math.min(2, save.kit.grades[one] ?? 0), 0) / steps.length : 0;
}

/** What its level gives a dish that fights, for createGuard: more attack; green: crits; blue: its cards come more often; purple: a light of its own; gold: a card for nothing as it comes on.
 *  With GROW_SHOWN also what it has learned on its way (guard-grow.js GROWS), and the card for nothing comes with purple. */
export function dishUp(save, id) {
  if (!DISH_SHOWN || DISH[id]?.kind !== 'attack') return null;
  const level = dishLevel(save, id), colour = colourOf(level);
  return { crit: colour >= GREEN ? COLOUR.crit : 0, lure: colour >= BLUE ? COLOUR.lure : 1, shine: colour >= PURPLE ? colour : 0, gift: GROW_SHOWN ? learned(id, level).gifts : colour >= GOLD, ...(GROW_SHOWN && learned(id, level)) };
}

/** 辣椒佬 comes by himself: { stage, fry, best: [have, need], ready, came }. */
export function comesState(save) {
  const own = save.guard, of = (have, need) => [Math.min(have, need), need], list = { stage: of(own.stage, COMES.stage), fry: of(own.fry, COMES.fry), best: of(own.best, COMES.best) };
  return { ...list, ready: Object.values(list).every(([have, need]) => have >= need), came: own.came > 0 };
}
/** Lets him in once all is done and there is a bed; he waits outside when the house is full. */
function letIn(save, random) {
  const { ready, came } = comesState(save);
  if (!SS_SHOWN || !ready || came) return null;
  const perks = Object.keys(PERKS), one = recruit(save, { grade: HIGH - 1, perk: perks[Math.floor(random() * perks.length) % perks.length], face: COMES.face });
  if (one) save.guard.came = 1;
  return one;
}

/* -------------------------------------------------------------- a run */

/** Everything createGuard (guard-run.js) wants to know. */
export function setUp(save, data, stage, seed, now = 0) {
  const team = teamOf(save), prices = new Map(dishesFor(save, data).map(({ id, price }) => [id, price]));
  return {
    stage, seed, menu: menuOf(save, data, stage).map((id) => ({ id, price: prices.get(id) ?? FOOD[id].price, grade: gradeOf(save, data, id), up: dishUp(save, id), hit: hitOf(team.force, save, id) })), help: helpOf(save),
    force: team.force, good: team.good, rep: team.rep, skills: takenSkills(save, stage).map(({ id, grade, more }) => ({ id, grade, more })), hero: save.hero.who, lead: leadNow(save) * (1 + rageNow(save, stage, now)),
  };
}

/* ----------------------------------------------------------- 2.0 (lane) */

/** The dishes that help: { kin: { one: 1.2 }, own: { ice: true }, aids: [{ id, kin, level }] the strongest first }. Whoever has learned one has it, it takes no place. */
export function kinOf(save, data) {
  const aids = learnedDishes(save, data).filter((id) => Object.hasOwn(AIDS, id)).map((id) => ({ id, kin: AIDS[id], level: dishLevel(save, id) })).sort((a, b) => b.level - a.level), kin = {}, own = {};
  for (const { id, kin: one, level } of aids) kin[one] = (kin[one] ?? 1) + aidShare(id, level);
  for (const one of Object.keys(kin)) if (aids.filter((aid) => aid.kin === one && aid.level > KIN.blue).length >= KIN.two) own[one] = true;
  return { kin, own, aids };
}
/** The attacks he has learned, without 飞饼. */
export const strikers = (save, data) => learnedDishes(save, data).filter((id) => strikes(id) && id !== HERO);
/** The attacks that go along: 飞饼, those the player chose, the best of the others. */
export function laneMenu(save, data) {
  const known = strikers(save, data), own = save.guard.menu.filter((id) => known.includes(id));
  return [HERO, ...[...own, ...known.filter((id) => !own.includes(id)).sort((a, b) => dishLevel(save, b) - dishLevel(save, a))].slice(0, LANE.take)];
}
/** So many times what an attack does at the very beginning: his team, its level, its family, the level of the 头家. */
export const strikeHit = (save, data, id) => { const { force } = teamOf(save), { kin } = kinOf(save, data); return (hitOf(force, save, id) / FORCE.hit) * strikeUp(save, id).hit * (kin[PLATES[id].kin] ?? 1) * (kin.all ?? 1) * leadIn(heroLevel(save).level); };
/** One attack takes the place of another that goes along. */
export function chooseStrike(save, data, id, instead) {
  const now = laneMenu(save, data).filter((one) => one !== HERO), at = now.indexOf(instead), from = now.indexOf(id);
  if (at < 0 || !strikers(save, data).includes(id)) return { ok: false, reason: 'place' };
  now[at] = id; if (from >= 0) now[from] = instead;
  save.guard.menu = [...now, ...save.guard.menu.filter((one) => !strikes(one))];
  return { ok: true };
}
/** What its level gives an attack: { hit, crit, lure, shut, gifts, gold }. */
export function strikeUp(save, id) {
  const level = id === HERO ? 1 : dishLevel(save, id), colour = colourOf(level);
  return { ...schooled(id, level), crit: colour >= GREEN ? COLOUR.crit : 0, lure: colour >= BLUE ? COLOUR.lure : 1 };
}
/** Everything createLane (lane-run.js) wants to know; beside: who stands behind the counter without a skill. */
export function laneUp(save, data, stage, seed, now = 0) {
  const { list, force, rep } = teamOf(save), prices = new Map(dishesFor(save, data).map(({ id, price }) => [id, price])), places = takesNow(save), taken = takenSkills(save, stage);
  return {
    stage, seed, ...kinOf(save, data), menu: laneMenu(save, data).map((id) => { const up = strikeUp(save, id); return { id, price: prices.get(id) ?? FOOD[id]?.price ?? 6, hit: (hitOf(force, save, id) / force.hit) * up.hit, up }; }),
    force, rep, skills: taken.map(({ id, grade, more }) => ({ id, grade, more })), beside: list.filter((one) => one && !one.temp && !taken.some(({ id }) => id === one.face)).map(({ face }) => face).filter((face, i, all) => all.indexOf(face) === i).slice(0, 2 - taken.length), places,
    hero: save.hero.who, lead: leadIn(heroLevel(save).level) * (1 + rageNow(save, stage, now)),
  };
}

/* ------------------------------------------------------------------ fees */

const cent = (rm) => Math.round(rm * 100 + 1e-7) / 100;
const counters = (save) => ({ ...save.guard, three: threeStars(save) });
/** How far every fee has come down: { deal: 0, … }. */
export const feeSteps = (save) => { const have = counters(save); return Object.fromEntries(FEE_ORDER.map((id) => [id, FEES[id].goals.filter((goal) => have[FEES[id].by] >= goal).length])); };
/** For the page: [{ id, name, now, rm, next: { value, goal, have, text } | null }] */
export function feesState(save) {
  const steps = feeSteps(save), have = counters(save);
  return FEE_ORDER.map((id) => { const { name, steps: values, goals, by, goal, rm = false } = FEES[id], at = steps[id]; return { id, name, rm, now: values[at], next: at < goals.length ? { value: values[at + 1], goal: goals[at], have: Math.min(have[by], goals[at]), text: goal(goals[at]) } : null }; });
}
export const COSTS = ['deal', 'kept', 'tax', 'ads', 'rank', 'ride', 'boxes'];
/**
 * The bill of a run: what was sold at the prices of the counter, how many orders, what guests gave on top.
 * @returns {{ counter, food, deal, kept, tax, ads, rank, ride, boxes, tips, net, orders }}  RM; net is what stays with the shop
 */
export function billOf({ counter, orders, tips }, steps, more = 1) {
  const at = (id) => FEES[id].steps[steps[id]], food = cent(counter * MARKUP * more), deal = cent(food * at('deal')), kept = cent((food - deal) * at('kept'));
  const bill = { counter: cent(counter), food, deal, kept, tax: cent(kept * TAX), ads: cent(food * at('ads')), rank: cent(food * at('rank')), ride: cent(orders * at('ride')), boxes: cent(orders * at('box')), orders, tips: cent(tips * MARKUP * more) };
  return { ...bill, net: Math.max(0, cent(food - COSTS.reduce((sum, id) => sum + bill[id], 0) + bill.tips)) };
}

/** What a run brings into the purse for what has been sold so far: (sold) => coins. The field shows it while the run goes on. */
export function purseOf(save, stage) {
  const steps = feeSteps(save), more = priceNow(teamOf(save)), { rate } = stageAt(stage), share = incomeShare(save);
  return (sold) => { const base = Math.round(billOf(sold, steps, more).net * rate); return base + Math.round(base * share); };
}

/* --------------------------------------------------------------- booking */

/**
 * Books a run that is over.
 * @returns {{ bill, coins, extra, stars, starsBefore, record: boolean, first: boolean, gifts: [{ what, count, list? }], staff: [{ one, exp, from, to }], places: { from, to }, takes: { from, to }, fees: [id] }}
 *   comer: 辣椒佬 when this run was the last he waited for; rage: { from, to } when a run was lost on the stage that comes next (rageNow); first: won for the first time; fees: what has come down by a step
 */
export function applyGuard(save, random, result, now = 0) {
  const own = save.guard, { stage } = result, before = starsAt(save, stage), steps = feeSteps(save), places = placesAt(own.stage), takes = takesNow(save), first = result.won && stage > own.stage, whole = teamOf(save), team = whole.list.filter((one) => one && !one.temp);
  const bill = billOf(result, steps, priceNow(whole)), record = result.best > own.best, base = Math.round(bill.net * stageAt(stage).rate), more = first ? Math.round(base * FIRST.coins) : 0, extra = Math.round((base + more) * incomeShare(save)), gifts = [];
  save.coins += base + more + extra;
  own.fed += result.sent; own.fry += (result.dealt ?? []).reduce((sum, { id, sent = 0 }) => sum + (FOOD[id]?.type === 'fry' ? sent : 0), 0); own.best = Math.max(own.best, result.best); own.bosses += result.bosses;
  if (result.won && result.late === 0) own.clean++;
  // 越输越强; who closed at once has not tried
  const tried = !result.won && stage === own.stage + 1 && (!result.left || result.rounds / result.of >= TICKETS.from), cards = cardsHeld(save, now), rage = tried ? { from: rageOf(own.lost, cards), to: rageOf(own.lost + 1, cards) } : null;
  if (first) own.lost = 0; else if (tried) own.lost = Math.min(RAGE.most.at(-1), own.lost + 1);
  if (result.won) own.stage = Math.max(own.stage, stage);
  if (result.stars > before) own.stars[stage] = result.stars;
  // what everybody on duty has learned: less when the shop had to close early
  const share = Math.min(1, result.rounds / result.of), exp = Math.round(EXP.run(stage) * (result.won ? 1 : share * 0.8));
  const staff = team.map((one) => { const from = levelOf(one).level; one.gx = (one.gx ?? 0) + exp; return { one, exp, from, to: levelOf(one).level }; });
  const boss = bossOf(stage), gems = (first && boss ? FIRST[boss.size === 2 ? 'big' : 'small'].gems : 0) + (result.stars === 3 && before < 3 ? FIRST.three.gems : 0);
  if (gems) { save.gems += gems; gifts.push({ what: 'gems', count: gems }); }
  const served = result.won || share >= TICKETS.from, plain = result.won ? TICKETS.won : served ? TICKETS.lost : 0, top = (served && random() < TICKETS.top ? 1 : 0) + (first && boss ? TICKETS[boss.size === 2 ? 'big' : 'small'] : 0);
  for (const [what, count] of [['hireTop', top], ['hire', plain]]) if (count) { addStock(save, what, count); gifts.push({ what, count }); }
  if (MORE_SHOWN && result.stars >= 2 && before < 2) { addStock(save, FIRST.two.what, FIRST.two.count); gifts.push({ ...FIRST.two }); }
  const card = first ? FIRST.joker[stage] ?? 0 : 0;
  if (card) { addStock(save, STARS.joker, card); gifts.push({ what: STARS.joker, count: card }); }
  if (first && boss?.size === 2 && SS_SHOWN) { addStock(save, 'token', TOKENS); gifts.push({ what: 'token', count: TOKENS }); }
  const comer = letIn(save, random), after = feeSteps(save);
  return { comer, bill, coins: base + more + extra, bonus: more, extra, stars: result.stars, starsBefore: before, record, first, rage, gifts, staff, exp, places: { from: places, to: placesAt(own.stage) }, takes: { from: takes, to: takesNow(save) }, fees: FEE_ORDER.filter((id) => after[id] > steps[id]) };
}
