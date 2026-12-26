// The 怎么玩 sheet: the whole game in eight steps (the trial build adds some), one picture and one or two short lines
// each. The pictures are the HUD's own parts (hudparts.js) and the game's dish icons,
// frozen in the state the step talks about; the wording takes the station's name and
// verbs from the data tables, so the guide reads right in every venue.
import { h, glyph } from './dom.js';
import { dishIcon, plainDish } from './dishes.js';
import { button, stars, sheetBar } from './parts.js';
import { slipPaper, ringNode, ringOffset, holdTag, flameMeter, burnText } from './hudparts.js';

const FRONT_PIC = new URL('../../assets/front/kopitiam.webp', import.meta.url).href;

/**
 * @param {{ data: object, icons: object, closeSheet: () => void, stageIdOr: (stageId?: string) => string }} ctx
 *   stageIdOr(id) returns id if it names a venue, else the venue the menus are on
 *   moreSteps() gives further steps { picture, title, text } (trial build)
 */
export function createHelp({ data, icons, closeSheet, stageIdOr, moreSteps = () => [] }) {
  const el = h('section', { class: 'tk-sheet tk-help', hidden: true });

  // An order chit halfway through: the first ingredient is in, the second is the one to tap.
  function slipPicture(dish, guide) {
    const slip = slipPaper(data, icons, [{ ...dish, served: false }], 1, guide);
    const [first, second] = slip.items[0].hints;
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

  function render({ stageId } = {}) {
    const stage = data.STAGES[stageIdOr(stageId)];
    const stations = stage.stations.map(({ type }) => ({ type, ...data.STATIONS[type] }));
    // The guide walks through the venue's first station that cooks (every venue has one)
    // and adds a line when the venue also has one that does not.
    const cooker = stations.find((station) => station.heat);
    const cold = stations.find((station) => !station.heat);
    const recipeId = stage.recipes.find((id) => data.RECIPES[id].station === cooker.type);
    const recipe = data.RECIPES[recipeId];
    const dish = plainDish(recipeId);

    const flame = flameMeter('help');
    flame.fillTo(0.8);

    const steps = [
      {
        picture: slipPicture(dish, !!stage.nameTags),
        title: '看单子，照顺序下料',
        text: stage.nameTags
          ? '单子上写着客人要吃什么。亮着的那一样，就是现在要放的：点下面同一个名字、同一个颜色的那一盘。'
          : '客人头上的单子写着要吃什么。照上面的顺序，一样一样点食材。',
      },
      {
        picture: h('div', { class: 'tk-help__reward' }, glyph('swap')),
        title: '食材位置，自己摆',
        text: '开档前或暂停时点「摆食材」，按住一盘拖到顺手的位置。每间店会记住你的摆法。',
      },
      {
        picture: ringPicture(cooker, dish, 'ready', { pips: recipe.steps.length }),
        title: `料齐了，点${cooker.name}${cooker.cookVerb}`,
        text: `材料下完，点一下${cooker.name}就${cooker.cookVerb}。`
          + (cold ? `${cold.name}不用等，料齐了点一下就${cold.serveVerb}。` : ''),
      },
      {
        picture: ringPicture(cooker, dish, 'done', { phase: 'perfect', fraction: 0.7 }),
        title: `圈变绿，马上${cooker.serveVerb}`,
        text: `越快上菜小费越多；圈还绿着就${cooker.serveVerb}，就是「刚刚好」。`,
      },
      {
        picture: ringPicture(cooker, dish, 'burnt'),
        title: `放太久：${burnText(cooker)}`,
        text: '点一下倒掉。做错了？长按它，或保温架上的菜，随时能倒掉。',
      },
      {
        picture: holdPicture(dish, recipe.name),
        title: '没人等的，先放保温架',
        text: '做好的菜要是没有客人在等，点一下就先放上保温架；等有客人点这道菜，再点保温架上的菜就上菜。',
      },
      {
        picture: h('div', { class: 'tk-help__heat' }, flame.svg, h('span', null, '镬气全开')),
        title: '镬气涨满，小费加倍',
        text: '上菜又快又准，镬气就会涨。涨满就「镬气全开」！',
      },
      {
        picture: h('div', { class: 'tk-help__reward' }, stars(3), h('i', { class: 'tk-coin' })),
        title: '拿星星，换金币',
        text: '赚够钱就有星星；收入换成金币，拿去升级店面。',
      },
      {
        picture: h('div', { class: 'tk-help__shop' }, h('img', { src: FRONT_PIC, alt: '' })),
        title: '一家店，越做越大',
        text: '每过 3 关，店里就添一样装饰；这 3 关的星星越多，装饰越漂亮。过了第 10、20、30 关就大装修：炒档变茶室，再变大炒、酒楼。',
      },
      ...moreSteps(),
    ];

    el.replaceChildren(
      sheetBar('怎么玩', closeSheet),
      h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },
        h('ol', { class: 'tk-helplist' }, steps.map((step, i) =>
          h('li', { class: 'tk-helpstep' },
            h('span', { class: 'tk-helpstep__no' }, String(i + 1)),
            h('div', { class: 'tk-helpstep__pic' }, step.picture),
            h('div', { class: 'tk-helpstep__text' }, h('h3', null, step.title), h('p', null, step.text))))),
        h('div', { class: 'tk-actions' }, button('明白了', { variant: 'red', onclick: closeSheet })))));
  }

  return { el, render };
}
