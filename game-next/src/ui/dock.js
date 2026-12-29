// The five places at the foot of the main pages: 头家, 员工, 主页 in the middle, 厨房, 建筑. Five and no more. What one of them does is done
// nowhere else; the way to the levels starts on 主页.
// What opens each of them and when it carries a red dot is asked from the rules; a tap goes there from any of the others.
import { h, glyph } from './dom.js';
import { goBack } from './neat.js';
import { clay } from './lifeparts.js';
import { stageOfLevel, builtStageIds, canAffordUpgrade } from './venues.js';
import { levelNumber, stageOpen } from '../game/growth.js';
import { cameTo } from '../game/save.js';
import { DISH_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

const HERO_FROM = 'hawker-3';           // the level from which on the 头家's page is there

export function createDock({ data, plus, on, getSave, toast, sfx, turnTo, wayBack = null }) {
  const { collection, hero, staff, balance, business, fitout } = plus, first = builtStageIds(data)[0];
  const numberOf = (levelId) => { const { stageId, index } = stageOfLevel(data, levelId); return levelNumber(data, stageId, index); };
  const from = (levelId) => ({ open: (save) => cameTo(save, levelId, data), when: () => t`打到 ${numberOf(levelId)} 就开` });
  const kitReady = (save) => collection.openSkills(save, data).some((id) => collection.skillInfo(save, id).ready);
  const foodReady = (save) => (DISH_SHOWN ? Object.keys(save.kit.dishes ?? {}).some((id) => plus.dishup.DISH[id] && plus.dishup.dishInfo(save, id, data).ready) : collection.craftOpen(save, data) && collection.openIngredients(save, data).some((id) => collection.materialInfo(save, id).ready));
  const begun = { open: (save) => Object.values(save.stars).some((count) => count > 0), when: () => t`打赢 ${numberOf(data.STAGES[first].levels[0].id)} 就开` };
  const PLACES = [
    { id: 'hero', icon: 'hat', name: t('头家'), ...from(HERO_FROM), dot: (save) => (hero.freePoints(save) > 0 ? t('有点数可以加') : (hero.gearReady(save) || kitReady(save)) && t('有东西可以升级')) },
    { id: 'staff', icon: 'staff', name: t('员工'), open: staff.hireOpen, when: () => t`打赢第 ${numberOf(staff.HIRE_FROM)} 关就开`, dot: (save) => (staff.staffWaiting(save, on.now()) ? t('有人回来了') : staff.mergeable(save).length > 0 && t('可以升级')) },
    { id: 'home', icon: 'home', name: t('主页'), open: () => true, dot: () => false },
    { id: 'kitchen', icon: 'kitchen', name: t('厨房'), ...begun, dot: (save) => (foodReady(save) || builtStageIds(data).some((id) => stageOpen(save, id, data) && canAffordUpgrade(data, save, id))) && t('有东西可以升级') },
{ id: 'building', icon: 'shop', name: t('建筑'), ...begun, dot: (save) => {
      const shops = Object.keys(save.shops).map((id) => [business.shopState(save, id, on.now()), fitout.fitState(save, id, on.now())]);
      return shops.some(([shop]) => shop?.full) ? t('钱箱满了') : shops.some(([shop, fit]) => fit?.ready || (shop?.next?.ready && shop.next.staff.ok && save.coins >= shop.next.cost)) && t('有东西可以升级');
    } },
  ];
  /** The row, with the place `now` lit; null: a page that is none of the five, all of them lead away from it. */
  return function dock(now) {
    const save = getSave(), back = wayBack?.();
    // led here by 「去做」 or 「去用」: the way back stands there instead of the five places
    if (back) return h('nav', { class: 'nt-nav is-led' }, goBack(back));
    return h('nav', { class: 'nt-nav' }, PLACES.map(({ id, icon, name, open, when, dot }) => {
      const isOpen = open(save), waiting = isOpen && id !== now && dot(save);
      return h('button', { class: 'tk-on' + (id === now ? ' is-on' : '') + (isOpen ? '' : ' is-shut'), type: 'button', 'data-place': id, 'aria-label': isOpen ? name : name + t('，') + when(),
        onclick: () => { if (!isOpen) { sfx('error'); toast(t`「${name}」` + when()); return; } if (id !== now) turnTo(id); } },
        h('i', null, clay(icon)), h('span', null, name), waiting && h('i', { class: 'nt-dot', role: 'img', 'aria-label': waiting }));
    }));
  };
}
