// The five places at the foot of the main pages: 头家, 员工, 开店 (the home page), 厨房, 抽卡. Five and no more.
// What opens each of them and when it carries a red dot is asked from the rules; a tap goes there from any of the others.
import { h, glyph } from './dom.js';
import { clay } from './lifeparts.js';
import { stageOfLevel, builtStageIds, canAffordUpgrade } from './venues.js';
import { levelNumber, stageOpen } from '../game/growth.js';
import { cameTo } from '../game/save.js';
import { t } from '../lang/lang.js';

const HERO_FROM = 'hawker-3';           // the level from which on the 头家's page is there

export function createDock({ data, plus, on, getSave, toast, sfx, turnTo }) {
  const { collection, daily, hero, powers, staff, balance } = plus, first = builtStageIds(data)[0];
  const numberOf = (levelId) => { const { stageId, index } = stageOfLevel(data, levelId); return levelNumber(data, stageId, index); };
  const from = (levelId) => ({ open: (save) => cameTo(save, levelId, data), when: () => t`第 ${numberOf(levelId)} 关开` });
  const kitReady = (save) => collection.openSkills(save, data).some((id) => collection.skillInfo(save, id).ready);
  const foodReady = (save) => collection.craftOpen(save, data) && collection.openIngredients(save, data).some((id) => collection.materialInfo(save, id).ready);
  const PLACES = [
    { id: 'hero', icon: 'hat', name: t('头家'), ...from(HERO_FROM), dot: (save) => (hero.freePoints(save) > 0 ? t('有点数可以加') : (hero.gearReady(save) || kitReady(save)) && t('有东西可以升级')) },
    { id: 'staff', icon: 'staff', name: t('员工'), open: (save) => Object.keys(save.shops).length > 0, when: () => t`${data.STAGES[first].name}${balance.LEVELS_IN_VENUE} 关都过了，就能请员工`, dot: (save) => (staff.staffWaiting(save, on.now()) ? t('有人回来了') : staff.mergeable(save).length > 0 && t('可以升级')) },
    { id: 'home', icon: 'shop', name: t('开店'), open: () => true, dot: () => false },
    { id: 'kitchen', icon: 'kitchen', name: t('厨房'), open: (save) => Object.values(save.stars).some((count) => count > 0), when: () => t`第 ${numberOf(data.STAGES[first].levels[1].id)} 关开`, dot: (save) => (foodReady(save) || builtStageIds(data).some((id) => stageOpen(save, id, data) && canAffordUpgrade(data, save, id))) && t('有东西可以升级') },
    { id: 'draw', icon: 'cards', name: t('抽卡'), open: (save) => collection.bagOpen(save, data), when: () => t`第 ${numberOf(powers.BAG.from)} 关开`, dot: (save) => daily.openingState(save, data, on.now()).ready && t('今天的免费福袋还没抽') },
  ];
  /** The row, with the place `now` lit. */
  return function dock(now) {
    const save = getSave();
    return h('nav', { class: 'nt-nav' }, PLACES.map(({ id, icon, name, open, when, dot }) => {
      const isOpen = open(save), waiting = isOpen && id !== now && dot(save);
      return h('button', { class: 'tk-on' + (id === now ? ' is-on' : '') + (isOpen ? '' : ' is-shut'), type: 'button', 'data-place': id, 'aria-label': isOpen ? name : name + t('，') + when(),
        onclick: () => { if (!isOpen) { sfx('error'); toast(t`「${name}」` + when()); return; } if (id !== now) turnTo(id); } },
        h('i', null, clay(icon)), h('span', null, name), waiting && h('i', { class: 'nt-dot', role: 'img', 'aria-label': waiting }));
    }));
  };
}
