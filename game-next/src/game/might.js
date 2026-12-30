// 战斗力: one number for all that makes the 头家 strong, and where it comes from. It is what the rules really do with his things,
// not points for having them: whatever helps in 外卖 or at the wok makes it go up, whatever does not leaves it alone.
//   total = 外卖 + 煮菜. Both start at a few hundred; every bonus is multiplied in where the game multiplies it.
// Pure functions on the Save object. Nothing here changes a rule, and no rule may ask for the number.
import { ATTR_ORDER, ATTRS, allEffects, attributes, effectOf, heroLevel, incomeShare, gearGives, gearLevel, talentState } from './hero.js';
import { legendPowers } from './staff.js';
import { teamOf, menuOf, leadNow, dishUp, nextStage, priceNow, kinOf, laneMenu, strikeUp } from './guard.js';
import { KINS, PLATES } from './lane-data.js';
import { LANE_SHOWN } from '../upcoming.js';
import { hitOf } from './strength.js';
import { helpOf, dishLevel, bookShare, PRICE_STEP } from './dishup.js';
import { CRIT, FORCE, BASE, FOOD, GUARD } from './guard-data.js';
import { LOOKS } from './powers.js';
import { computeLoadout } from './save.js';
import { DISHES_AT_ONCE } from './balance.js';
import { STAMINA } from './daily.js';
import { t } from '../lang/lang.js';

export const START = { fight: 600, cook: 400 }, GUARDS = 267;      // GUARDS: so much 防御力 lets the shop stand twice as long, against the orders he meets by then
const MENU = DISHES_AT_ONCE.at(-1);                          // his best dishes, as many as come up in one level
const less = (by) => 1 / (1 - Math.min(0.9, by)) - 1;       // so much less time is so much more work
const all = (parts) => parts.reduce((product, by) => product * (1 + by), 1) - 1;

const toolsOf = ({ cookMul, priceMul, patienceMul, tipMul }) => (priceMul / cookMul) * Math.sqrt(patienceMul * tipMul);

/**
 * { total, fight, cook, groups: [{ id, name, rows: [{ id, name, value, unit: '+%' (so much more) | '%' (a chance, a share) | '', from: [{ name, value }] }] }] }
 * `from`: what a value is made of, only what there is of it.
 */
export function mightOf(save, data) {
  const { level } = heroLevel(save), own = attributes(save, data), legend = legendPowers(save), born = talentState(save), eff = allEffects(save, data), help = helpOf(save), team = teamOf(save), price = priceNow(team), stage = nextStage(save);
  // the tools of the shop where there are the best: a new shop with nothing in it yet makes nobody weaker
  const load = Object.keys(data.STAGES).map((id) => computeLoadout(save, id, data)).reduce((best, one) => (toolsOf(one) > toolsOf(best) ? one : best)), talent = (key) => (born?.key === key ? born.by : 0), attr = (id, key) => effectOf(id, own[id].total)[key];
  // in 2.0 the three best attacks, each with what the aid dishes do for its family
  const kin = LANE_SHOWN ? kinOf(save, data).kin : {}, family = (id) => (kin[PLATES[id].kin] ?? 1) * (kin.all ?? 1), fighters = LANE_SHOWN ? laneMenu(save, data).filter((id) => id !== BASE).sort((a, b) => dishLevel(save, b) - dishLevel(save, a)).slice(0, GUARD.attack) : menuOf(save, data, stage).filter((id) => id !== BASE && !FOOD[id].aid);
  const lift = LANE_SHOWN ? fighters.reduce((sum, id) => sum + family(id) * strikeUp(save, id).hit - 1, 0) / GUARD.attack : 0, ups = fighters.map((id) => (LANE_SHOWN ? strikeUp(save, id) : dishUp(save, id))).filter(Boolean), mean = (key) => ups.reduce((sum, up) => sum + (up[key] ?? 0), 0) / GUARD.attack;      // of all the places there are: one dish more never makes him weaker
  const { force } = team, lead = leadNow(save) - 1, base = (id) => force.rows[id].base, more = (id) => force.rows[id].more, sum = (list) => list.reduce((all_, [, n]) => all_ + n, 0);
  const plate = fighters.map((id) => hitOf(force, save, id) / force.moreHit - force.base).reduce((a, n) => a + n, 0) / GUARD.attack, hit = force.base + plate, crit = CRIT.by + help.crit + force.crit + mean('crit'), hurt = CRIT.hurt + force.hurt, plain = 1 + CRIT.by * (CRIT.hurt - 1);
  const stove = 1 / load.cookMul - 1, quick = all([less(eff.quick), stove]), coat = gearGives('outfit', gearLevel(save, 'outfit')).income, looks = Object.keys(save.kit.fancy).reduce((sum, id) => sum + (LOOKS[id]?.income ?? 0), 0), income = incomeShare(save);
  const tools = load.priceMul - 1, wait = all([eff.wait, help.wait, load.patienceMul - 1]), tip = all([eff.tip, help.tip, load.tipMul - 1]);
  const learned = Object.keys(save.kit.dishes ?? {}).map((id) => dishLevel(save, id) - 1).sort((a, b) => b - a), dishes = (learned.slice(0, MENU).reduce((sum, n) => sum + n, 0) / MENU) * PRICE_STEP, worth = all([eff.price + tools, dishes, income]);
  // what the shop can take: more 信誉, and less lost by every hit
  const stands = (force.trust / FORCE.trust) * ((1 + force.guard / GUARDS) / (1 - force.cut)), fight = START.fight * (hit / FORCE.hit) * force.moreHit * (1 + lift) * (1 + lead) * ((1 + Math.min(1, crit) * (hurt - 1)) / plain) * (1 + force.boss / 2) * Math.sqrt(stands);
  const cook = START.cook * ((1 + quick) * (1 + worth) * (1 + eff.twice) * Math.sqrt((1 + wait) * (1 + tip))) ** 2;
  const from = (...list) => list.filter(([, by]) => by > 0).map(([name, value, unit]) => ({ name, value, ...(unit && { unit }) }));
  const row = (id, name, value, unit, ...list) => ({ id, name, value, unit, from: from(...list) });
  return {
    total: Math.round(fight) + Math.round(cook), fight: Math.round(fight), cook: Math.round(cook), level,
    groups: [
      { id: 'base', name: t('基础属性'), rows: ATTR_ORDER.map((id) => row(id, ATTRS[id].name, own[id].total, '', [t('自己的点数'), own[id].own], [t('装备、装饰、员工'), own[id].gear])) },
      { id: 'fight', name: t('外卖加成'), rows: [
        row('hit', t('攻击力'), hit * force.moreHit, '', ...base('hit'), [t('菜的等级'), plate], [t('攻击加成'), sum(more('hit')), '+%']), row('guard', t('防御力'), force.guard, '', ...base('guard'), [t('防御加成'), sum(more('guard')), '+%']), row('trust', t('信誉'), force.trust, '', ...base('trust'), [t('信誉加成'), sum(more('trust')), '+%']),
        row('hitMore', t('攻击加成'), sum(more('hit')), '+%', ...more('hit')), row('guardMore', t('防御加成'), sum(more('guard')), '+%', ...more('guard')), row('trustMore', t('信誉加成'), sum(more('trust')), '+%', ...more('trust')),
        row('crit', t('暴击率'), crit, '%', [t('一开始就有'), CRIT.by], [t('隐藏员工'), force.crit], [t('菜的颜色'), mean('crit')], [t('烧鸭'), help.crit]),
        row('hurt', t('暴击伤害'), hurt, '%', [t('一开始就有'), CRIT.hurt], [t('隐藏员工'), force.hurt]),
        row('cut', t('减伤'), force.cut, '%', [t('SS 级员工'), force.cut]),
        row('lead', t('等级攻击'), lead, '+%', [t('头家等级'), lead]),
        row('boss', t('打 boss'), force.boss, '+%', [t('SS 级员工'), force.boss]),
        ...Object.keys(KINS).filter((id) => kin[id] > 1).map((id) => row('kin-' + id, KINS[id].harm, kin[id] - 1, '+%', [t('辅助菜'), kin[id] - 1])),
        row('heal', t('补信誉'), help.heal, '+%', [t('肉骨茶'), help.heal]),
        row('slow', t('订单走慢'), help.slow, '%', [t('清蒸鱼'), help.slow]),
        row('fog', t('走迷路'), help.fog, '%', [t('咖啡'), help.fog]),
        row('fee', t('卖得贵'), price - 1, '+%', [t('员工魅力'), price - 1])] },
      { id: 'cook', name: t('煮菜加成'), rows: [
        row('quick', t('煮得快'), quick, '+%', [t('头家敏捷'), less(attr('agility', 'quick'))], [t('天赋'), less(talent('quick'))], [t('厨具'), stove]),
        row('worth', t('菜价'), worth, '+%', [t('头家手艺'), attr('craft', 'price')], [t('厨具'), tools], [t('菜的等级'), dishes], [t('衣服'), coat + looks], [t('菜谱总等级'), bookShare(save)]),
        row('twice', t('一次两份'), eff.twice, '%', [t('头家力量'), attr('strength', 'twice')], [t('S 级员工'), legend.twice]),
        row('wait', t('客人多等'), wait, '+%', [t('头家魅力'), attr('charm', 'wait')], [t('天赋'), talent('wait')], [t('S 级员工'), legend.wait], [t('蛋炒饭'), help.wait], [t('厨具'), load.patienceMul - 1]),
        row('tip', t('小费'), tip, '+%', [t('头家魅力'), attr('charm', 'tip')], [t('天赋'), talent('tip')], [t('S 级员工'), legend.tip], [t('捞生'), help.tip], [t('厨具'), load.tipMul - 1]),
        row('stamina', t('体力上限'), Math.round(STAMINA.max + eff.stamina), '', [t('一开始就有'), STAMINA.max], [t('头家精力'), Math.round(eff.stamina)])] },
    ],
  };
}
