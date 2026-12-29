// While a level stands still: the small window of the pause, and the board on which the trays are arranged.
import { h, glyph } from './dom.js';
import { win, btn, main, goBack } from './neat.js';
import { layoutPicker } from './layouts.js';
import { dishIcon, plainDish, nameTag, variantIngredients } from './dishes.js';
import { clay } from './lifeparts.js';
import { moreIcon } from './skillicons.js';
import { LOOK_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

/** @param {object} ctx see createMenus (menus.js);  @param {() => object} playing  { endless, court }: the level in play */
export function createPauseMenu(ctx, playing) {
  const { data, icons, on, sfx, getSettings, setSetting } = ctx;
  const resume = () => { ctx.show('hud'); on.resume(); };       // the window goes at once; main.js un-freezes the level
  // in the look of a game these are clay things, not line drawings
  const CLAY = { retry: () => moreIcon('again'), swap: () => moreIcon('board'), star: () => clay('cash'), home: () => clay('home'), sound: () => moreIcon('sound'), music: () => moreIcon('music'), bulb: () => moreIcon('bulb') };
  const sign = (icon) => (LOOK_SHOWN ? CLAY[icon]() : glyph(icon));
  const one = (icon, label, go) => h('button', { class: 'nu-one tk-on', type: 'button', onclick: go }, h('i', null, sign(icon)), h('span', null, label));
  const setting = (key, icon, label) => { const value = getSettings()[key] === true; return h('button', { class: 'nu-set tk-on' + (value ? ' is-on' : ''), type: 'button', role: 'switch', 'aria-checked': String(value), 'aria-label': label, onclick: () => setSetting(key, !value) }, sign(icon), h('span', null, label)); };

  let asking = false;
  const pause = {
    el: h('section', { class: 'nt is-over nu-pause', hidden: true }),
    render() {
      const { endless, court } = playing(), leave = endless || court;
      if (asking) {      // the 体力 is spent: asked once, as on the way out of 外卖
        const back = () => { asking = false; this.render(); };
        this.el.replaceChildren(win(t('现在收档？'), back, h('p', { class: 'np-say' }, t('这一关的体力已经用掉了')), { wide: 280, foot: [btn(t('收档'), { cls: 'is-big', go: () => { asking = false; on.toHome(); } }), main(t('继续'), () => { asking = false; resume(); })] }));
        return;
      }
      this.el.replaceChildren(win(t('休息一下'), resume, [
        h('div', { class: 'nu-row' }, one('retry', t('重来'), () => on.retry()), one('swap', t('摆食材'), () => on.arrange()),
          // a run without a last customer ends with its bill
          leave ? one('star', t('收档算账'), () => on.closeShop()) : one('home', t('回主页'), () => { if (!LOOK_SHOWN) { on.toHome(); return; } sfx('tap'); asking = true; this.render(); })),
        h('div', { class: 'nu-sets' }, setting('sfx', 'sound', t('音效')), setting('music', 'music', t('音乐')), setting('hints', 'bulb', t('提示'))),
      ], { wide: 280, foot: main(t('继续'), resume), still: LOOK_SHOWN }));      // still: the kitchen goes on with its keys only, never by a finger that falls beside the window
    },
  };

  /* ------------------------------------------------------- arranging the trays */
  // How a tray is moved, shown by a hand that goes from one tray to the next, over and over, until the
  // player puts a finger down. It lies over the canvas and takes no touches.
  function dragHand(screen, { from, to }) {
    const hand = h('i', { class: 'tk-arrange__hand', 'aria-hidden': 'true', style: { '--x0': from.x + 'px', '--y0': from.y + 'px', '--x1': to.x + 'px', '--y1': to.y + 'px' } }, glyph('hand'));
    const away = (event) => {
      if (hand.isConnected && event.target.closest && event.target.closest('button')) return;
      hand.remove();
      window.removeEventListener('pointerdown', away, true);
    };
    window.addEventListener('pointerdown', away, true);
    return hand;
  }
  // The dishes of this level: the chosen one says what goes in, in order, and the trays it needs carry the same
  // numbers (hud.js markTrays), so that they can be put within reach.
  function dishes(level, chosen, choose) {
    const recipe = data.RECIPES[chosen], mods = level.mods.filter((mod) => mod.startsWith(chosen + '.')).map((mod) => mod.slice(chosen.length + 1));
    // what a customer may want left out is still a step; what may come on top is marked with a plus
    const steps = variantIngredients(data, { recipe: chosen, mods: mods.filter((mod) => recipe.mods[mod].add) }).map((step, i) => ({ ...step, mark: step.extra ? '+' : String(i + 1) }));
    ctx.markTrays(steps);
    return [
      h('div', { class: 'nu-dishes', role: 'radiogroup', 'aria-label': t('这一关的菜') }, level.recipes.map((id) => h('button', { class: 'tk-on' + (id === chosen ? ' is-on' : ''), type: 'button', role: 'radio', 'aria-checked': String(id === chosen), 'aria-label': data.RECIPES[id].name, onclick: () => choose(id) }, dishIcon(data, icons, plainDish(id))))),
      h('div', { class: 'nu-steps' }, h('b', null, recipe.name), steps.map(({ id, mark, extra }) => h('span', { class: 'tk-traymark' + (extra ? ' is-extra' : '') }, h('i', null, mark), nameTag(data, id)))),
    ];
  }

  // A board over the customers; the trays below it are moved on the canvas (src/arrange.js).
  const arrange = {
    el: h('section', { class: 'nt is-over tk-arrange nu-arrange', hidden: true }),
    render({ start = false, demo = null, stageId, level, stageDef, chosen = level?.recipes[0] } = {}) {
      const again = (more) => this.render({ start, stageId, level, stageDef, chosen, ...more });
      this.el.replaceChildren(...[demo && dragHand(this.el, demo), h('div', { class: 'nu-board' },
        h('header', null, h('h2', null, t('摆食材'))),
        level && dishes(level, chosen, (id) => { sfx('tap'); again({ chosen: id }); }),
        layoutPicker(ctx.getSave(), stageId, data, (id) => { if (on.layOut(id)) again(); }, stageDef)),
        // the two that end it: at the foot like everywhere; in the look of a game right under the board, for at the foot they lie on the trays
        h('div', { class: 'nu-done' + (LOOK_SHOWN ? ' is-high' : '') }, LOOK_SHOWN && start && goBack(() => on.arrangeLeave(), { icon: 'cross', label: t('不开了') }), btn(t('恢复原样'), { cls: 'is-big', go: () => on.arrangeReset() }), main(start ? t('摆好，开档') : t('摆好了'), () => on.arrangeDone()))].filter(Boolean));
    },
  };
  return { pause, arrange };
}
