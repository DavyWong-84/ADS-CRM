// 最强榜: who is the strongest of all in four things, for the honour of it; nothing is given for a place. The others are made up until the
// players of the game meet on the net (rankboard.js SAMPLE), and the page says so.
import { h } from './dom.js';
import { page, top } from './neat.js';
import { clay, me } from './lifeparts.js';
import { board, feet, ownRow, podium } from './moreparts.js';
import { levelNumber } from '../game/growth.js';
import { t } from '../lang/lang.js';

const comma = (n) => n.toLocaleString('en-US');

/** @param {object} ctx  see createMenus (menus.js) */
export function createBest({ data, plus, on, getSave, closeSheet, sfx }) {
  const { el, put } = page('mo mo-best');
  let tab = 'might';
  const levels = data.STAGE_ORDER.flatMap((stageId) => data.STAGES[stageId].levels.map((level, i) => ({ id: level.id, code: levelNumber(data, stageId, i) })));
  const KINDS = {
    might: [clay('might'), t('战斗力'), (save) => plus.might.mightOf(save, data).total, (n) => [clay('might'), comma(n)]],
    levels: [clay('map'), t('闯关'), (save) => levels.filter(({ id }) => save.stars[id] > 0).length, (n) => (n ? levels[Math.min(levels.length, n) - 1].code : '–')],
    guard: [clay('delivery'), t('外卖'), (save) => save.guard.stage, (n) => (n ? t`第 ${n} 关` : '–')],
    hero: [clay('hat'), t('等级'), (save) => plus.hero.heroLevel(save).level, (n) => t`${n} 级`],
  };
  function draw() {
    const save = getSave(), [, , mineOf, say] = KINDS[tab], name = plus.shopname.shopName(save, data, 'hawker'), rows = plus.rankboard.strongest(tab, mineOf(save), { name, who: me.who }, { levels: levels.length, might: (n) => plus.guardData.stageAt(n).might }), own = rows.find(({ mine }) => mine);
    const much = ({ value }) => say(value);
    put([top(t('最强榜'), { back: closeSheet, about: () => [h('p', null, t('四种榜，看谁最强。只比荣誉，没有奖励。')), plus.rankboard.SAMPLE && h('p', null, t('现在榜上的其他人是示范，等游戏有自己的网址，才会是真的玩家。'))] }),
      podium(rows, much, plus.rankboard.SAMPLE && h('b', { class: 'mo-sample' }, t('示范'))), board(rows.slice(3, 100), much), ownRow(own.place, name, much(own)),
      feet(Object.entries(KINDS).map(([id, [icon, title]]) => ({ id, icon, name: title })), tab, (id) => { tab = id; sfx('tap'); draw(); el.querySelector('.nt-body').scrollTop = 0; })]);
  }
  return { best: { el, render(params = null) { if (el.hidden) tab = params?.tab ?? 'might'; draw(); } } };
}
