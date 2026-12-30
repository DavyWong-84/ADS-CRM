// How strong the 头家 is in 外卖: six numbers, each 基础 × (1 + %), as in any online game, and what every source gives to them.
//   一下打多少 = the dish's own hit × 攻击力 / 100 × what the level of the 头家 does (leadOf)
//   店挨一下   = (怪攻击 − 防御力) × (1 − 减伤), but never less than FORCE.least of what the order hits with
// 员工 gives only %, and the 信誉 of 敏捷; 菜 the 攻击力 of the dish itself and % for the shop; 建筑 only bases; 技能 % and 防御力. With all of it full an S team
// comes to a quarter, three SS of five stars to about two fifths. Nothing here cooks faster: 攻速 comes from no source at all.
// A new weapon or a new piece of gear is one more line in SOURCES; the stages after it get their numbers in guard-data.js (attackAt, STAGES.tough).
// Pure functions on the Save object.
import { t } from '../lang/lang.js';
import { DISH, dishLevel, hitPoints, helpOf } from './dishup.js';
import { DISH_SHOWN, SELF_SHOWN } from '../upcoming.js';
import { ATTR_ORDER } from './hero.js';
import { SKILL_ORDER } from './powers.js';
import { starPlus, isHidden } from './staff.js';
import { CRIT, HIGH, FORCE, EVEN } from './guard-data.js';

/** What each source gives when it is full. more: a share on top of the base. */
export const FULL = {
  staff: { hitMore: 1.2, guardMore: 0.5, trust: 9000, trustMore: 0.5 },
  dish: { guardMore: 0.5, trustMore: 1.2 },              // and the 攻击力 of each dish for itself (dishup.js hitPoints)
  shop: { hit: 50, guard: 100, trust: 18000 },
  skill: { hitMore: 1.2, guard: 100, trustMore: 1.2 },
};
/** Full means: so many points of one attribute on the whole team; so many of his best dishes at level 50; the steps of the tools of four kitchens, four shops and their 装修 at level 20; so many levels of the skills. */
const AT = { points: 2000, bend: 0.75, dishes: 5, levels: 49, tools: 413, shops: 4, skills: 400 };
/** 建筑: the tools count half, 店铺 and 装修 a quarter each; the first ten levels of those two give seven tenths. */
const PART = { tools: 0.5, shop: 0.25, fit: 0.25 };
const grown = (lv) => (lv <= 10 ? 0.07 * lv : 0.7 + 0.03 * (lv - 10));
/**
 * What an SS does for everybody on duty, the best three of them: lift, so much more of all that the staff give; cut, 减伤. Of the twelve boss, more against a boss;
 * the hidden six 暴击率 and 暴击伤害, as S already. All of it grows by a tenth with each of his stars, that against a boss by a fifth.
 */
export const HIGHS = { most: 3, lift: 0.187, cut: 0.047, boss: 0.1, crit: { 4: [0.03, 0.15], 5: [0.05, 0.3] } };
/** What one of them brings by being on duty: { lift, cut, boss, crit, hurt }, zero for whoever is no SS and not hidden. */
export function giftsOf(one) {
  const high = one.grade >= HIGH, hidden = isHidden(one), more = one.grade >= HIGH - 1 ? starPlus(one.up ?? 0, one.grade) : 0, [crit, hurt] = (hidden && HIGHS.crit[Math.min(HIGH, one.grade)]) || [0, 0];
  return { lift: high ? HIGHS.lift * (1 + more) : 0, cut: high ? HIGHS.cut * (1 + more) : 0, boss: high && !hidden ? HIGHS.boss * (1 + 2 * more) : 0, crit: crit * (1 + more), hurt: hurt * (1 + more) };
}

const total = (list) => list.reduce((sum, n) => sum + n, 0), share = (points) => (points / AT.points) ** AT.bend;
/** So much of what is full each of them has: { hit, guard, trust, trustMore } of the staff by their attributes, dish, tools, shop, fit, skill. */
function having(save, team) {
  const people = team.list.filter((one) => one && !one.temp).map(giftsOf), highs = people.filter(({ lift }) => lift > 0).sort((a, b) => b.lift - a.lift).slice(0, HIGHS.most), lift = 1 + total(highs.map((one) => one.lift)), staff = (id) => share(team.sums[id] / (SELF_SHOWN ? EVEN[ATTR_ORDER.indexOf(id)] : 1)) * lift;
  const levels = Object.keys(save.kit.dishes ?? {}).filter((id) => DISH_SHOWN && DISH[id]).map((id) => dishLevel(save, id) - 1).sort((a, b) => b - a).slice(0, AT.dishes), shops = Object.values(save.shops);
  return {
    people, highs, strength: staff('strength'), craft: staff('craft'), agility: staff('agility'), energy: staff('energy'),
    dish: total(levels) / (AT.dishes * AT.levels), tools: (PART.tools * total(Object.values(save.upgrades).flatMap((bought) => Object.values(bought)))) / AT.tools,
    shop: (PART.shop * total(shops.map(({ lv }) => grown(lv)))) / AT.shops, fit: (PART.fit * total(shops.map(({ fit }) => grown(fit?.lv ?? 0)))) / AT.shops,
    skill: total(SKILL_ORDER.map((id) => save.kit.skillLv?.[id] ?? 0)) / AT.skills,
  };
}

/**
 * The whole of it: { hit, guard, trust: what counts in a run; cut, crit, hurt, boss; rows: { hit: { base: [[name, n]], more: [[name, share]] }, … } }.
 * hit is without the 攻击力 of the dishes: each has its own (hitOf).
 */
export function strengthOf(save, team) {
  const own = having(save, team), help = helpOf(save), { staff, dish, shop, skill } = FULL, tools = t('厨具'), shops = t('店铺等级'), fit = t('装修'), skills = t('技能等级'), first = t('一开始就有');
  const rows = {
    hit: { base: [[first, FORCE.hit], [tools, shop.hit * own.tools], [shops, shop.hit * own.shop], [fit, shop.hit * own.fit]], more: [[t('员工力量'), staff.hitMore * own.strength], [skills, skill.hitMore * own.skill], [t('福建面'), help.hit]] },
    guard: { base: [[tools, shop.guard * own.tools], [shops, shop.guard * own.shop], [fit, shop.guard * own.fit], [skills, skill.guard * own.skill]], more: [[t('员工手艺'), staff.guardMore * own.craft], [t('最高的 5 道菜'), dish.guardMore * own.dish]] },
    trust: { base: [[first, FORCE.trust], [t('员工敏捷'), staff.trust * own.agility], [tools, shop.trust * own.tools], [shops, shop.trust * own.shop], [fit, shop.trust * own.fit]], more: [[t('员工精力'), staff.trustMore * own.energy], [t('最高的 5 道菜'), dish.trustMore * own.dish], [skills, skill.trustMore * own.skill], [t('寿桃包'), help.trust]] },
  };
  const of = ({ base, more }) => total(base.map(([, n]) => n)) * (1 + total(more.map(([, n]) => n))), all = (key) => total(own.people.map((one) => one[key]));
  return {
    hit: of(rows.hit), guard: of(rows.guard), trust: Math.round(of(rows.trust)), rows, moreHit: 1 + total(rows.hit.more.map(([, n]) => n)), base: total(rows.hit.base.map(([, n]) => n)),
    cut: Math.min(FORCE.cut, total(own.highs.map((one) => one.cut))), boss: Math.min(FORCE.boss, total(own.highs.map((one) => one.boss))),
    crit: Math.min(FORCE.crit - CRIT.by, all('crit')), hurt: Math.min(FORCE.hurt - CRIT.hurt, all('hurt')),
  };
}
/** 攻击力 of a dish: with what its own level adds. */
export const hitOf = (force, save, id) => (force.base + (DISH_SHOWN && DISH[id]?.kind === 'attack' ? hitPoints(dishLevel(save, id)) : 0)) * force.moreHit;

/** What one step more of something gives, for the page where it is bought: [[id: hit | guard | trust, n, is it a share]], bases as they are and shares as shares. */
export function stepGives(what, lv = 0) {
  const { dish, shop, skill } = FULL, by = { tool: PART.tools / AT.tools, shop: (PART.shop * (grown(lv + 1) - grown(lv))) / AT.shops, fit: (PART.fit * (grown(lv + 1) - grown(lv))) / AT.shops }[what];
  if (by) return [['hit', shop.hit * by], ['guard', shop.guard * by], ['trust', shop.trust * by]];
  if (what === 'skill') return [['hit', skill.hitMore / AT.skills, true], ['guard', skill.guard / AT.skills], ['trust', skill.trustMore / AT.skills, true]];
  if (what === 'dish') return [['guard', dish.guardMore / (AT.dishes * AT.levels), true], ['trust', dish.trustMore / (AT.dishes * AT.levels), true]];
  return [];
}
