// 怎么玩: the whole game as a page of small pictures with their names; a tap says the rest in one or two lines.
// The pictures are the HUD's own parts (hudparts.js) and the game's dish icons, frozen in the state the step talks
// about; the wording takes the station's name and verbs from the data tables, so it reads right in every venue.
import { moreIcon } from './skillicons.js';
import { LOOK_SHOWN } from '../upcoming.js';
import { h, glyph } from './dom.js';
import { page, win, top, btn } from './neat.js';
import { dishIcon, plainDish, ingredientName, ingredientIcon } from './dishes.js';
import { ringNode, ringOffset, GAUGE, gaugeTurn, holdTag, flameMeter, burnText } from './hudparts.js';
import { lookOf } from '../stage/foodpictures.js';
import { t } from '../lang/lang.js';

const picture = (name) => h('img', { src: `assets/ui/${name}.webp`, alt: '', draggable: 'false' });

/** The steps { picture, title, text } as tiles; `open(step)` shows what one has to say. */
/** A caption of two lines breaks between two words, never within one. */
const cut = typeof Intl.Segmenter === 'function' && new Intl.Segmenter('zh', { granularity: 'word' });
const clause = (text) => text.split(/(?<=，)/);              // two short halves: over at the comma
const inWords = (text) => (/，/.test(text) && clause(text).every((part) => part.length < 7) ? h('span', null, clause(text).map((part) => h('span', { class: 'no-word' }, part))) : cut && /[\u4e00-\u9fff]/.test(text) ? h('span', null, [...cut.segment(text)].reduce((words, { segment }) => { if (words.length && /^[了的着过]$/.test(segment)) words[words.length - 1] += segment; else words.push(segment); return words; }, []).map((segment) => (segment.length > 1 ? h('span', { class: 'no-word' }, segment) : segment))) : text);
export const helpTiles = (steps, open) => h('div', { class: 'no-tiles' }, steps.map((step) => h('button', { class: 'nt-card no-tile tk-on', type: 'button', onclick: () => open(step) }, h('i', { class: 'no-pic' }, step.picture), h('b', null, LOOK_SHOWN ? inWords(step.title) : step.title))));
export const helpWindow = (step, close) => win(step.title, close, h('p', { class: 'no-text' }, step.text), { wide: 312, foot: btn(t('明白了'), { kind: 'red', cls: 'is-big', go: close }) });

/**
 * @param {{ data: object, icons: object, closeSheet: () => void, stageIdOr: (stageId?: string) => string }} ctx
 *   stageIdOr(id) returns id if it names a venue, else the venue the menus are on
 *   moreSteps() gives the steps about skills, bags and the rest
 */
export function createHelp({ data, icons, closeSheet, stageIdOr, moreSteps = () => [] }) {
  const { el, put } = page('no-help');

  // An order as it hangs over a customer: the dish and what goes in next.
  const slipPicture = (dish, steps) => h('div', { class: 'no-slip' }, dishIcon(data, icons, dish), h('div', null, steps.slice(0, 2).map((id, i) => h('span', { class: i ? '' : 'is-on' }, ingredientName(data, id)))));
  // The dish in its pan with the cooking ring over it, in one of the ring's views.
  function ringPicture(station, dish, view, { phase = '', fraction = 0, pips = 0 } = {}) {
    const ring = ringNode(station, GAUGE.shown);
    ring.inner.dataset.view = view;
    ring.inner.dataset.phase = phase;
    ring.prompt.textContent = ring.prompts[view];
    ring.arc?.setAttribute('stroke-dashoffset', ringOffset(fraction));
    ring.needle?.setAttribute('transform', `rotate(${gaugeTurn(view === 'done' ? (GAUGE.just + GAUGE.late) / 2 : view === 'burnt' ? 1 : 0)} 50 50)`);
    ring.pips.replaceChildren(...Array.from({ length: pips }, () => h('i', { class: 'tk-pip' })));
    return h('div', { class: 'tk-help__pan' + (view === 'burnt' ? ' is-burnt' : '') }, dishIcon(data, icons, dish), ring.inner);
  }
  // The same out of the kitchen itself (LOOK_SHOWN): its pan with what lies in it, and the gauge at the back.
  const kitchenPic = (name, cls = '') => h('img', { class: cls, src: `assets/kitchen/${name}.webp`, alt: '', draggable: 'false' });
  function panPicture(station, type, recipe, recipeOf, view, needle = 0) {
    const pan = h('div', { class: 'no-pan' + (view === 'burnt' ? ' is-burnt' : '') }, kitchenPic(type === 'wok' ? 'wok-iron' : `st-${type}`), ...(view === 'ready' ? recipe.steps.map((id) => kitchenPic(`in-${id === 'egg' && type === 'pot' ? 'egg_pot' : id}`)) : [kitchenPic(`on-${lookOf(recipeOf, [])}`, 'is-food')]));
    if (view !== 'ready') { const ring = ringNode(station, true); ring.needle.setAttribute('transform', `rotate(${gaugeTurn(needle)} 50 50)`); pan.append(ring.inner.querySelector('.tk-gauge')); }
    return pan;
  }
  const orderPicture = (dish, steps) => h('div', { class: 'no-order' }, dishIcon(data, icons, dish), h('div', null, steps.slice(0, 3).map((id, i) => h('i', { class: i ? '' : 'is-on' }, ingredientIcon(data, icons, id)))));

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
      { picture: LOOK_SHOWN ? orderPicture(dish, recipe.steps) : slipPicture(dish, recipe.steps), title: t('照单子下料'), text: stage.nameTags
        ? t('单子上写着客人要吃什么。亮着的那一样，就是现在要放的：点下面同一个名字、同一个颜色的那一盘。')
        : t('客人头上的单子写着要吃什么。照上面的顺序，一样一样点食材。') },
      { picture: LOOK_SHOWN ? panPicture(cooker, cooker.type, recipe, recipeId, 'ready') : ringPicture(cooker, dish, 'ready', { pips: recipe.steps.length }), title: t`料齐了，点${cooker.name}`,
        text: t`材料下完，点一下${cooker.name}就${cooker.cookVerb}。` + (cold ? t`${cold.name}不用等，料齐了点一下就${cold.serveVerb}。` : '') },
      { picture: LOOK_SHOWN ? panPicture(cooker, cooker.type, recipe, recipeId, 'done', (GAUGE.just + GAUGE.late) / 2) : ringPicture(cooker, dish, 'done', { phase: 'perfect', fraction: 0.7 }), title: GAUGE.shown ? t('针到绿色就上菜') : t('圈变绿就上菜'), text: GAUGE.shown ? t`越快上菜小费越多；针在绿色里就${cooker.serveVerb}，就是「刚刚好」。` : t`越快上菜小费越多；圈还绿着就${cooker.serveVerb}，就是「刚刚好」。` },
      { picture: LOOK_SHOWN ? panPicture(cooker, cooker.type, recipe, recipeId, 'burnt', 0.97) : ringPicture(cooker, dish, 'burnt'), title: LOOK_SHOWN ? t`放太久会${burnText(cooker).replace(/^(ย่าง|ต้ม)|(了|แล้ว)?[！!]$/g, '')}` : t`放太久会${burnText(cooker)}`, text: t('点一下倒掉。做错了？长按它，或保温架上的菜，随时能倒掉。') },
      { picture: LOOK_SHOWN ? h('div', { class: 'no-shelf' }, kitchenPic('shelf'), dishIcon(data, icons, dish)) : holdPicture(dish, recipe.name), title: t('先放保温架'), text: t('做好的菜要是没有客人在等，点一下就先放上保温架；等有客人点这道菜，再点保温架上的菜就上菜。') },
      { picture: h('div', { class: 'tk-help__heat' }, flame.svg), title: t('镬气全开'), text: t('上菜又快又准，镬气就会涨。涨满就「镬气全开」！') + t('镬气涨满，小费加倍') + t('。') },
      { picture: LOOK_SHOWN ? moreIcon('again') : glyph('swap'), title: t('食材自己摆'), text: t('开档前或暂停时点「摆食材」，按住一盘拖到顺手的位置，也可以换阵型。每间店会记住你的摆法。') },
      { picture: h('div', { class: 'no-stars' }, glyph('star'), glyph('star'), glyph('star')), title: t('拿星星，换金币'), text: t('赚够钱就有星星；收入换成金币，拿去升级厨房。') },
      !LOOK_SHOWN && { picture: picture('shop'), title: t('一家店，越做越大'), text: t('打完一间店就大装修：炒档变茶室，再变大炒，最后开成酒楼。') },
      ...moreSteps(),
    ].filter(Boolean);
  }

  let stageId = null, open = null;
  function render(params) {
    if (params) stageId = params.stageId;
    const again = (step) => { open = step; render(); }, steps = stepsOf(data.STAGES[stageIdOr(stageId)]);
    put([top(t('怎么玩'), { back: closeSheet }), h('div', { class: 'nt-body' + (LOOK_SHOWN && steps.length <= 12 ? ' is-few' : '') }, helpTiles(steps, again))], null, open && helpWindow(open, () => again(null)));
  }
  return { el, render, closed() { open = null; } };
}
