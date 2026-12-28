// The pages between the levels, put together: title, road, the window before a level, pause, bill, the shop's
// decorations, the guide and everything that comes on top of cooking. Each is { el, render(params) }; render()
// rebuilds the page from the current save, so the shell (ui.js) can simply call it again whenever the save changes.
//
// The game has several venues (stages). The road remembers which one it is showing; the kitchen page and the
// guide open on that venue unless they are given another.
import { h } from './dom.js';
import { btn, main } from './neat.js';
import { builtStageIds, stageOfLevel, stageAccess, levelOpen, homeStageId } from './venues.js';
import { levelNumber } from '../game/growth.js';
import { createMyShop } from './myshop.js';
import { createHelp } from './help.js';
import { createSettings } from './settings.js';
import { createRoad } from './road.js';
import { createLevelStart } from './levelstart.js';
import { createPauseMenu } from './pausemenu.js';
import { createBill } from './bill.js';
import { titleScene, titleSign } from './titlescene.js';
import { clay } from './lifeparts.js';
import { TRIAL } from '../flags.js';
import { MORE_SHOWN } from '../upcoming.js';
import { t, LANGUAGES, otherLanguages } from '../lang/lang.js';

/**
 * @param {object} ctx
 *   data, icons, on            as given to createUI
 *   getSave() / getSettings()  current save and settings
 *   setSetting(key, value)     change a setting (updates the UI and tells main.js)
 *   show(screen, params)       the shell's show()
 *   closeSheet()               close the sheet on top
 *   toast(text)
 *   sfx(name)                  play a UI sound if audio is available
 *   plus                       what comes on top of cooking (src/plus.js)
 */
export function createMenus(given) {
  const ctx = { ...given, adKey: given.plus.createAdKey(given) };
  const { data, icons, on, plus, getSave } = ctx, { collection } = plus, stageIds = builtStageIds(data);
  const extra = plus.createPlusMenus(ctx), passCard = plus.createPass(ctx);

  // The venue the road shows: the one it was opened on last, or that of the level played since.
  // Before either (a fresh page load): the furthest venue the player has opened.
  let mapStageId = null, playing = { endless: false, court: null };
  const unlockAll = () => ctx.getSettings().unlockAll === true;
  const starsOf = (levelId) => getSave().stars[levelId] ?? 0;
  const accessOf = (stageId) => stageAccess(data, getSave(), unlockAll(), stageId);
  const isLevelOpen = (stage, index) => levelOpen(getSave(), unlockAll(), stage, index, data);
  const nextIn = (stage) => stage.levels.findIndex((level, i) => isLevelOpen(stage, i) && starsOf(level.id) === 0);
  const knownStage = (stageId) => {
    if (stageId && data.STAGES[stageId]) return stageId;
    mapStageId ??= homeStageId(data, getSave());   // the first venue is always open
    return mapStageId;
  };
  const endless = (id) => (collection.endlessOpen(getSave(), id, data) ? collection.endlessLevel(id, data, on.now()) : null);
  // Leaves the level screens for the road of one venue. main.js owns the way back to the menus (it stops the
  // level), so this goes through its callback.
  const goTo = (stageId) => { mapStageId = stageId; on.toMap(stageId); };

  /* The first page: the 头家 at the cart (titlescene.js) and one button. */
  const title = {
    el: h('section', { class: 'nt tk-title is-bright', hidden: true }),
    render() {
      const save = getSave(), next = more.home.next(), { stageId, stage, index } = stageOfLevel(data, next.id), begun = Object.values(save.stars).some((count) => count > 0);
      this.el.replaceChildren(...[titleScene(plus.hero.figureOf(save), stageId), titleSign(t('头家来一碟')),
        h('div', { class: 'nt-top nt-title__top' }, h('i', { class: 'nt-gap' }), !begun && otherLanguages().map((id) => h('button', { class: 'nt-btn tk-on', type: 'button', lang: id, onclick: () => on.language(id) }, LANGUAGES[id])), h('button', { class: 'nh-gear tk-on', type: 'button', 'aria-label': t('设置'), onclick: () => ctx.show('settings') }, clay('gear'))),
        h('div', { class: 'nt-title__go' }, main(begun ? t('继续开档') : t('开档'), () => on.toHome()),
          h('p', null, TRIAL ? t('试玩版') + ' · ' : '', begun ? stage.name + (next.endless ? '' : ` ${levelNumber(data, stageId, index)}`) : t('从路边炒档到酒楼')),
          ctx.keepsProgress === false && h('p', { class: 'nt-title__warn' }, t('这个浏览器存不了进度，关掉页面就要从头玩')))].filter(Boolean));
    },
  };

  const map = createRoad({ ...ctx, sweeps: passCard }, { stageIds, starsOf, isLevelOpen, nextIn, accessOf, endless, chestOf: extra.chestOf, knownStage: (stageId) => (mapStageId = knownStage(stageId)) });
  const start = createLevelStart({ ...ctx, sweepRow: passCard.sweepRow });
  const myShop = createMyShop({ ...ctx, stageIds, accessOf, knownStage: () => knownStage(null), isLevelOpen: (level) => { const { stage, index } = stageOfLevel(data, level.id); return isLevelOpen(stage, index); } });
  const result = createBill(ctx, { stageIds, accessOf, starsOf, goTo, played: (stageId) => { mapStageId = stageId; } });
  const help = createHelp({ data, icons, closeSheet: ctx.closeSheet, stageIdOr: knownStage, moreSteps: extra.helpSteps });

  /** The shell calls this when a level starts. */
  function levelStarted(level) {
    playing = { endless: !!level.endless, court: level.court ? level : null };
    if (!level.court) mapStageId = stageOfLevel(data, level.id).stageId;
  }

  // the pages of what comes on top of cooking
  const more = { ...plus.createCourt({ ...ctx, start }), delivery: plus.createGuardSheet(ctx), ...plus.createKitchen(ctx), news: plus.createNews({ ...ctx, steps: extra.helpSteps }), ...plus.createHome({ ...ctx, extra }), ...plus.createBuilding(ctx), ...plus.createHeroPanel(ctx), who: plus.createWhoScreen(ctx),
    ...plus.createDaily(ctx), pass: passCard.pass, journey: plus.createJourney({ ...ctx, accessOf }), ...plus.createStaff(ctx), ...plus.createDraw(ctx), ...plus.createMail(ctx), ...plus.createStarter(ctx), ...plus.createLogin(ctx), ...plus.createFest(ctx), ...plus.createNameCard(ctx), tryout: extra.tryout,
    // Davy's second batch: pages of their own in place of the window 体力, 钻石, 邮箱 and the page 领奖, and three new ones
    ...(MORE_SHOWN && { ...plus.createTasks(ctx), ...plus.createMeals(ctx), ...plus.createGemShop(ctx), ...plus.createLetters(ctx), ...plus.createBest(ctx), ...plus.createDailies(ctx) }) };
  return { title, map, guests: map.guests, ...myShop.screens, intro: start.intro, ...createPauseMenu(ctx, () => playing), result, help, ...createSettings(ctx), ...more, takeBought: start.takeBought, levelStarted };
}
