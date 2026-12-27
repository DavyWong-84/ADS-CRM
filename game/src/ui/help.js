// 怎么玩: the whole game as a page of small pictures with their names; a tap says the rest in one or two lines.
// The pictures are the HUD's own parts (hudparts.js) and the game's dish icons, frozen in the state the step talks
// about; the wording takes the station's name and verbs from the data tables, so it reads right in every venue.
import { h, glyph } from './dom.js';
import { page, win, top, btn } from './neat.js';
import { dishIcon, plainDish } from './dishes.js';
import { slipPaper, ringNode, ringOffset, holdTag, flameMeter, burnText } from './hudparts.js';
import { t } from '../lang/lang.js';

const picture = (name) => h('img', { src: `assets/ui/${name}.webp`, alt: '', draggable: 'false' });

/** The steps { picture, title, text } as tiles; `open(step)` shows what one has to say. */
export const helpTiles = (steps, open) => h('div', { class: 'no-tiles' }, steps.map((step) => h('button', { class: 'nt-card no-tile tk-on', type: 'button', onclick: () => open(step) }, h('i', { class: 'no-pic' }, step.picture), h('b', null, step.title))));
export const helpWindow = (step, close) => win(step.title, close, h('p', { class: 'no-text' }, step.text), { wide: 312, foot: btn(t('明白了'), { kind: 'red', cls: 'is-big', go: close }) });

/**
 * @param {{ data: object, icons: object, closeSheet: () => void, stageIdOr: (stageId?: string) => string }} ctx
 *   stageIdOr(id) returns id if it names a venue, else the venue the menus are on
 *   moreSteps() gives the steps about skills, bags and the rest
 */
export function createHelp({ data, icons, closeSheet, stageIdOr, moreSteps = () => [] }) {
  const { el, put } = page('no-help');

  // An order chit halfway through: the first ingredient is in, the second is the one to tap.
  function slipPicture(dish, guide) {
    const slip = slipPaper(data, icons, [{ ...dish, served: false }], 1, guide), [first, second] = slip.items[0].hints;
    first.el.classList.add('is-in');
    if (second) { second.el.classList.add('is-next'); slip.items[0].showNext(second.id); slip.items[0].el.classList.add('is-now'); }
    slip.patienceFill.style.transform = 'scaleX(0.7)';
    return slip.paper;
  }
  // The dish in its pan with the cooking ring over it, in one of the ring's views.
  function ringPicture(station, dish, view, { phase = '', fraction = 0, pips = 0 } = {}) {
    const ring = ringNode(station);
    ring.inner.dataset.view = view;
    ring.inner.dataset.phase = phase;
    ring.prompt.textContent = ring.prompts[view];
    ring.arc.setAttribute('stroke-dashoffset', ringOffset(fraction));
    ring.pips.replaceChildren(...Array.from({ length: pips }, () => h('i', { class: 'tk-pip' })));
    return h('div', { class: 'tk-help__pan' + (view === 'burnt' ? ' is-burnt' : '') }, dishIcon(data, icons, dish), ring.inner);
  }
  // A kept dish somebody has just ordered: the plate with its tag and the pill that serves it.
  function holdPicture(dish, name) {
    const tag = holdTag();
    tag.label.textContent = name;
    tag.el.hidden = false;
    tag.el.classList.add('is-wanted');
    return h('div', { class: 'tk-help__hold' }, dishIcon(data, icons, dish), tag.el);
  }

  function stepsOf(stage) {
    // The guide walks through the venue's first station that cooks (every venue has one)
    // and adds a line when the venue also has one that does not.
    const stations = stage.stations.map(({ type }) => ({ type, ...data.STATIONS[type] })), cooker = stations.find((station) => station.heat), cold = stations.find((station) => !station.heat);
    const recipeId = stage.recipes.find((id) => data.RECIPES[id].station === cooker.type), recipe = data.RECIPES[recipeId], dish = plainDish(recipeId), flame = flameMeter('help');
    flame.fillTo(0.8);
    return [
      { picture: slipPicture(dish, !!stage.nameTags), title: t('照单子下料'), text: stage.nameTags
        ? t('单子上写着客人要吃什么。亮着的那一样，就是现在要放的：点下面同一个名字、同一个颜色的那一盘。')
        : t('客人头上的单子写着要吃什么。照上面的顺序，一样一样点食材。') },
      { picture: ringPicture(cooker, dish, 'ready', { pips: recipe.steps.length }), title: t`料齐了，点${cooker.name}`,
        text: t`材料下完，点一下${cooker.name}就${cooker.cookVerb}。` + (cold ? t`${cold.name}不用等，料齐了点一下就${cold.serveVerb}。` : '') },
      { picture: ringPicture(cooker, dish, 'done', { phase: 'perfect', fraction: 0.7 }), title: t('圈变绿就上菜'), text: t`越快上菜小费越多；圈还绿着就${cooker.serveVerb}，就是「刚刚好」。` },
      { picture: ringPicture(cooker, dish, 'burnt'), title: t`放太久会${burnText(cooker)}`, text: t('点一下倒掉。做错了？长按它，或保温架上的菜，随时能倒掉。') },
      { picture: holdPicture(dish, recipe.name), title: t('先放保温架'), text: t('做好的菜要是没有客人在等，点一下就先放上保温架；等有客人点这道菜，再点保温架上的菜就上菜。') },
      { picture: h('div', { class: 'tk-help__heat' }, flame.svg), title: t('镬气全开'), text: t('上菜又快又准，镬气就会涨。涨满就「镬气全开」！') + t('镬气涨满，小费加倍') + t('。') },
      { picture: glyph('swap'), title: t('食材自己摆'), text: t('开档前或暂停时点「摆食材」，按住一盘拖到顺手的位置，也可以换阵型。每间店会记住你的摆法。') },
      { picture: h('div', { class: 'no-stars' }, glyph('star'), glyph('star'), glyph('star')), title: t('拿星星，换金币'), text: t('赚够钱就有星星；收入换成金币，拿去升级店面。') },
      { picture: picture('shop'), title: t('一家店，越做越大'), text: t('打完一间店就大装修：炒档变茶室，再变大炒，最后开成酒楼。') },
      ...moreSteps(),
    ];
  }

  let stageId = null, open = null;
  function render(params) {
    if (params) stageId = params.stageId;
    const again = (step) => { open = step; render(); };
    put([top(t('怎么玩'), { back: closeSheet }), h('div', { class: 'nt-body' }, helpTiles(stepsOf(data.STAGES[stageIdOr(stageId)]), again))], null, open && helpWindow(open, () => again(null)));
  }
  return { el, render, closed() { open = null; } };
}
