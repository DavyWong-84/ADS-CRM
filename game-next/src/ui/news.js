// 店里添了新东西: shown once to a player who already had stars before there were skills, bags and the rest
// (game/collection.js catchUp). It shows what is open by now, with the tiles of the 怎么玩 page, and which skill
// shards were made up for.
import { h } from './dom.js';
import { page, win, btn } from './neat.js';
import { helpTiles, helpWindow } from './help.js';
import { tiles } from './got.js';
import { shardIcon } from './skillicons.js';
import { t } from '../lang/lang.js';

/** @param {{ getSave: Function, closeSheet: Function, on: object, plus: object, steps: () => object[] }} ctx */
export function createNews({ getSave, closeSheet, on, plus, steps }) {
  const { el, put } = page('is-over');
  let open = null;
  function render() {
    // newsHome: skills and bags were explained to this player before, only the home page is new
    const { kit: { shards }, seen } = getSave(), onlyHome = seen.newsHome === true, again = (step) => { open = step; render(); };
    const given = plus.powers.SKILL_ORDER.filter((id) => !onlyHome && shards[id] > 0);
    put([], null, open ? helpWindow(open, () => again(null)) : win(onlyHome ? t('现在有主页了') : t('店里添了新东西'), closeSheet, [
      given.length > 0 && tiles(given.map((id) => [shardIcon(id), `×${shards[id]}`, plus.powers.SKILLS[id].short])),
      h('div', { class: 'no-news' }, helpTiles(steps().filter((step) => step.home || !onlyHome), again))], { wide: 356, foot: btn(t('明白了'), { kind: 'red', cls: 'is-big', go: closeSheet }) }));
  }
  return { el, render, closed: () => { open = null; on.newsRead(); } };
}
