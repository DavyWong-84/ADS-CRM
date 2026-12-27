p='src/ui/menus.js'; s=open(p,encoding='utf-8').read()
def sub(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
sub("import { titleScene, titleSign } from './titlescene.js';","import { titleScene, titleSign } from './titlescene.js';\nimport { topBar, stallScene, billScene, redButton, creamButton, yellowButton, fitted } from './levelpages.js';\nimport { computeLoadout } from '../game/save.js';")
sub("""  const intro = {
    el: h('section', { class: 'tk-screen tk-intro', hidden: true }),""","""  // 「加炉头」 on the board of a level: one tap buys the second wok where it is needed, and the stall above shows it.
  const woksOf = (stageId, stage) => stage.stations.reduce((sum, { type, slots = 1 }) => sum + (type === 'wok' ? slots : 0), 0) + (computeLoadout(ctx.getSave(), stageId, data).slots?.wok ?? 0);
  const WOK_FROM = 'hawker-5';           // the level whose story asks for it
  let wokJustBought = null;
  function wokOffer(level, stageId, rerender) {
    const save = ctx.getSave(), upgrade = upgradesOn(save, stageId, data).find((one) => one.levels.some(({ effect }) => effect.slots?.wok)), has = save.upgrades[stageId]?.[upgrade?.id] ?? 0, next = upgrade?.levels[has];
    const ready = wokJustBought === level.id;
    if (!upgrade || level.endless || (!ready && (!next || (level.id === WOK_FROM ? has > 0 : save.coins < next.cost || !starsOf(WOK_FROM))))) return null;
    const pic = h('img', { class: 'tkb-offer__pic', src: 'assets/kitchen/wok-iron.webp', alt: '' });
    if (ready) return h('div', { class: 'tkb-offer is-ready' }, pic, h('b', null, has > 1 ? t('三镬已就绪') : t('双镬已就绪')), glyph('check'));
    return h('div', { class: 'tkb-offer' }, h('b', null, upgrade.name), pic, h('button', { class: 'tkb-yellow tk-on' + (save.coins < next.cost ? ' is-poor' : ''), type: 'button', 'aria-label': t`买${upgrade.name}，${next.cost} 金币`,
      onclick: () => {
        if (save.coins < next.cost) { ctx.sfx('error'); ctx.toast(t`金币不够，还差 ${next.cost - save.coins}`); return; }
        wokJustBought = level.id;
        on.buy(stageId, upgrade.id);
        rerender();
      } }, '+1', h('i', { class: 'tk-coin' }), String(next.cost)));
  }

  const intro = {
    el: h('section', { class: 'tk-screen tk-intro', hidden: true }),""")
sub("""      const { stageId, stage, index } = stageOfLevel(data, level.id);
      mapStageId = stageId;        // "back to the map" returns to this level's venue
      const menu""","""      const { stageId, stage, index } = stageOfLevel(data, level.id);
      mapStageId = stageId;        // "back to the map" returns to this level's venue
      if (!again) wokJustBought = null;
      const menu""")
sub("""      const startButton = button(t('开档'), { variant: 'red', cls: 'tk-btn--big', onclick: begin() });
      startButton.append(extra.levelPrice());""","""      const startButton = BRIGHT ? redButton(t('开档'), begin(), extra.levelPrice()) : button(t('开档'), { variant: 'red', cls: 'tk-btn--big', onclick: begin() });
      if (!BRIGHT) startButton.append(extra.levelPrice());""")
sub("""      const played = Object.values(ctx.getSave().stars).some((count) => count > 0);
      this.el.replaceChildren(h('div', { class: 'tk-scroll' }""","""      const played = Object.values(ctx.getSave().stars).some((count) => count > 0);
      if (BRIGHT) {
        const back = () => (level.endless ? on.toMap() : on.toMap(stageId, roundOf(index))), redraw = () => rerenderIntro(level), names = level.recipes.map((id) => data.RECIPES[id].name);
        this.el.classList.add('is-bright');
        this.el.replaceChildren(
          topBar(stage.name, { label: t('回地图'), go: back }, coins(ctx.getSave().coins)),
          h('div', { class: 'tk-scroll' },
            stallScene({ who: ctx.plus.hero.figureOf(ctx.getSave()), stageId, woks: woksOf(stageId, stage), sign: names.slice(0, 2).join(' · ') }),
            level.endless ? extra.endlessBoard(level, stage) : h('div', { class: 'tk-board' },
              h('h2', { class: 'tk-board__name', style: fitted(`${levelNumber(data, stageId, index)} · ${level.name}`) }, h('b', null, levelNumber(data, stageId, index)), ' · ', level.name),
              h('p', { class: 'tkb-chalk' }, t`${shiftWord(stage)} ${level.customers} 位客人`, level.theme && h('small', { class: 'tk-board__theme' }, THEMES[level.theme].name)),
              level.story && h('p', { class: 'tk-board__story' }, level.story),
              h('ul', { class: 'tk-board__goals' }, level.stars.map((goal, i) => h('li', null, h('span', { class: 'tkb-goal' }, Array.from({ length: i + 1 }, () => glyph('star'))), h('i', { class: 'tk-board__dots' }), h('b', null, rm(goal, 0))))),
              wokOffer(level, stageId, redraw)),
            h('div', { class: 'tkb-extras' },
              starsOf(level.id) === 0 && [extra.newNote(level), introNote(level), tipNote(level)],
              extra.sheets(level, redraw),
              extra.shelf(level, redraw),
              passCard.sweepRow(level, () => intro.el))),
          h('div', { class: 'tkb-foot' }, startButton, played && creamButton(t('摆食材'), begin({ arrange: true }))));
        return;
      }
      this.el.replaceChildren(h('div', { class: 'tk-scroll' }""")
sub("""      const went = [`${t('上菜')}""","""      if (BRIGHT) {
        const goal = level.stars[run.stars], best = Object.entries(run.dishes ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0] ?? level.recipes[0], save = ctx.getSave();
        const line = (name, value) => h('div', { class: 'tkb-line' }, h('span', null, name), h('b', null, value));
        // One thing that would help, and only while a star is missing and it can be paid for.
        const help = goal === undefined ? null : upgradesOn(save, stageId, data).map((one) => ({ ...one, next: one.levels[save.upgrades[stageId]?.[one.id] ?? 0] })).find(({ next }) => next && next.cost <= save.coins);
        this.el.classList.add('is-bright');
        this.el.replaceChildren(
          topBar(t('收档啦'), { label: t('主页'), icon: 'home', go: () => on.toHome() }),
          h('div', { class: 'tk-scroll' },
            billScene({ who: ctx.plus.hero.figureOf(save), dish: best, stars: run.stars }),
            h('div', { class: 'tkb-sheet' },
              h('div', { class: 'tk-bill__stars' }, stamps),
              h('div', { class: 'tkb-receipt' },
                h('h3', { style: fitted(`${levelNumber(data, stageId, index)} · ${level.name}`) }, `${levelNumber(data, stageId, index)} · ${level.name}`),
                h('div', { class: 'tkb-line is-sum' }, h('span', null, t('营业额')), reward.newBest && reward.hadBest && h('em', { class: 'tkb-best' }, t('新纪录')), h('b', null, rm(run.money, 0))),
                goal !== undefined && h('div', { class: 'tkb-near' }, h('span', null, [t('距离一星还差'), t('距离二星还差'), t('距离三星还差')][run.stars], ' ', h('b', null, rm(Math.max(1, Math.ceil(goal - run.money)), 0))), h('div', { class: 'tkb-near__bar' }, h('i', { style: { '--share': Math.min(99, Math.floor((run.money / goal) * 100)) + '%' } }), h('b', null, Math.min(99, Math.floor((run.money / goal) * 100)) + '%'))),
                line(t('上菜'), t`${run.served} 位`), line(t('跑掉'), t`${run.lost} 位`), line(t('烧焦'), t`${run.burnt} 份`)),
              h('div', { class: 'tkb-got' }, h('div', { class: 'tkb-got__coins' }, h('i', { class: 'tk-coin' }), coinsGot), extra.billLife(reward, gained, later)),
              extra.billGifts(gifts),
              help && h('div', { class: 'tkb-tip' }, h('img', { src: 'assets/kitchen/wok-iron.webp', alt: '' }), h('span', null, t`试试升级「${help.name}」`), yellowButton(t('去升级'), () => ctx.show('shop', { stageId }))))),
          h('div', { class: 'tkb-foot is-bill' }, (canGoOn || moveOn) && creamButton(t('再来一次'), () => on.retry()),
            redButton(onward.label, news ? () => ctx.show('reward', { news, onward: { ...onward, map: () => on.toMap() } }) : onward.go)));
        return;
      }
      // how the shift went, in one quiet line
      const went = [`${t('上菜')}""")
s=s.replace("      // how the shift went, in one quiet line\n      if (BRIGHT)","      if (BRIGHT)")
open(p,'w',encoding='utf-8').write(s)
