// The 熟客 sheet of the trial build: who the regulars are, how well they know the 头家 and what
// each of them always orders, to look up before a level.
import { h, iconNode } from './dom.js';
import { levelNumber } from '../game/growth.js';
import { dishIcon, plainDish } from './dishes.js';
import { sheetBar } from './parts.js';
import { t } from '../lang/lang.js';

/**
 * @param {{ data: object, icons: object, getSave: Function, closeSheet: Function, trial: object }} ctx
 */
export function createFriends({ data, icons, getSave, closeSheet, trial }) {
  const { people, knowsAt, maxHearts } = trial.powers.REGULARS;
  const el = h('section', { class: 'tk-sheet tks-friends', hidden: true });

  // The dish of a regular in every venue they come to: the first of his favourites that is sold there.
  const venues = data.STAGE_ORDER.slice(data.STAGE_ORDER.findIndex((id) => data.STAGES[id].levels.some((level) => level.id === trial.powers.REGULARS.from)));
  const favourites = (person) => venues.map((id) => ({ venue: data.STAGES[id].name, dish: person.likes.find((dish) => data.STAGES[id].recipes.includes(dish)) }));

  function portrait(id, { type, seed, name }) {
    const url = icons.portrait('regular:' + id, () => {
      const figure = trial.customer(type, seed);
      figure.position.y = -1.12;
      const shot = trial.group([figure]);
      shot.userData.photo = { fov: 28, distance: 2.5, elevation: 8 };
      return shot;
    });
    return url ? iconNode(url, '', name) : null;
  }

  function card([id, person]) {
    const hearts = trial.collection.hearts(getSave(), id);
    const met = hearts > 0;
    return h('li', { class: 'tks-friend' + (met ? '' : ' is-stranger') },
      h('div', { class: 'tks-friend__face' }, portrait(id, person)),
      h('div', { class: 'tks-friend__body' },
        h('h3', null, met ? person.name : t('还没见过')),
        h('div', { class: 'tks-lives' }, Array.from({ length: maxHearts }, (_, i) => h('i', { class: 'tks-heart' + (i < hearts ? '' : ' is-gone') }))),
        h('p', null, !met ? t('第一次来，会好好点菜。') : hearts < knowsAt ? t`再来 ${knowsAt - hearts} 次，就只说「老样子」。` : t('已经只说「老样子」了，要记住：'))),
      met && h('ul', { class: 'tks-friend__likes' }, favourites(person).map(({ venue, dish }) =>
        h('li', null, dishIcon(data, icons, plainDish(dish)), h('b', null, data.RECIPES[dish].name), h('small', null, venue)))));
  }

  function render() {
    el.replaceChildren(
      sheetBar(t('熟客'), closeSheet),
      h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },
        h('p', { class: 'tks-friends__lead' }, t`熟客从${data.STAGES[venues[0]].name}第 ${levelNumber(data, venues[0], data.STAGES[venues[0]].levels.findIndex((level) => level.id === trial.powers.REGULARS.from))} 关开始上门。每个人在每家店都有一道最爱，不会变。记得住，就有大红包。`),
        h('ul', { class: 'tks-friends__list' }, Object.entries(people).map(card)))));
    icons.release?.();
  }

  return { el, render };
}
