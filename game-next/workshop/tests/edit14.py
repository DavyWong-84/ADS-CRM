def edit(p,pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
edit('src/ui/menus.js',[
("""  const arrange = {
    el: h('section', { class: 'tk-arrange', hidden: true }),
    render({ start = false, demo = null, stageId } = {}) {
      const again = () => this.render({ start, stageId });
      this.el.replaceChildren(demo ? dragHand(this.el, demo) : '', h('div', { class: 'tk-panel tk-arrange__board' },
        h('h2', { class: 'tk-panel__title' }, t('摆食材')),
        layoutPicker(ctx.getSave(), stageId, data, (id) => { if (on.layOut(id)) again(); }) ?? h('p', null, t('按住一盘，拖到你顺手的位置，两盘就会对调。')),
""","""  // On it stand the dishes of this level: the chosen one says what goes in, in order, and the trays it needs
  // carry the same numbers (hud.js markTrays), so that they can be put within reach.
  const arrange = {
    el: h('section', { class: 'tk-arrange', hidden: true }),
    render({ start = false, demo = null, stageId, level, chosen = level?.recipes[0] } = {}) {
      const again = (more) => this.render({ start, stageId, level, chosen, ...more });
      this.el.replaceChildren(demo ? dragHand(this.el, demo) : '', h('div', { class: 'tk-panel tk-arrange__board' },
        h('h2', { class: 'tk-panel__title' }, t('摆食材')),
        level && dishRow(level, chosen, (id) => { ctx.sfx('tap'); again({ chosen: id }); }),
        layoutPicker(ctx.getSave(), stageId, data, (id) => { if (on.layOut(id)) again(); }),
"""),
("  // A board over the customers; the trays below it are moved on the canvas (src/arrange.js).\n","""  function dishRow(level, chosen, choose) {
    const recipe = data.RECIPES[chosen], mods = level.mods.filter((mod) => mod.startsWith(chosen + '.')).map((mod) => mod.slice(chosen.length + 1));
    // what a customer may want left out is still a step; what may come on top is marked with a plus
    const steps = variantIngredients(data, { recipe: chosen, mods: mods.filter((mod) => recipe.mods[mod].add) }).map((step, i) => ({ ...step, mark: step.extra ? '+' : String(i + 1) }));
    ctx.markTrays(steps);
    return h('div', { class: 'tk-dishrow' },
      h('div', { class: 'tk-dishrow__all', role: 'radiogroup', 'aria-label': t('这一关的菜') }, level.recipes.map((id) => h('button', { class: 'tk-dishrow__one tk-on' + (id === chosen ? ' is-on' : ''), type: 'button', role: 'radio', 'aria-checked': String(id === chosen), 'aria-label': data.RECIPES[id].name, onclick: () => choose(id) },
        dishIcon(data, icons, plainDish(id))))),
      h('div', { class: 'tk-dishrow__steps' }, h('b', null, recipe.name), steps.map(({ id, mark, extra }) => h('span', { class: 'tk-traymark' + (extra ? ' is-extra' : '') }, h('i', null, mark), nameTag(data, id)))));
  }

  // A board over the customers; the trays below it are moved on the canvas (src/arrange.js).
"""),
])
edit('src/ui/hud.js',[
("    trayTags = (stage?.nameTags ? stage.trays : []).map((id) => ({ id, el: h('div', { class: 'tk-traytag' + (inUse(id) ? '' : ' is-idle') }, nameTag(data, id)), shown: true }));\n    tagLayer.replaceChildren(...trayTags.map((rec) => rec.el));\n  }\n",
"""    trayTags = (stage?.nameTags ? stage.trays : []).map((id) => ({ id, el: h('div', { class: 'tk-traytag' + (inUse(id) ? '' : ' is-idle') }, nameTag(data, id)), shown: true }));
    tagLayer.replaceChildren(...trayTags.map((rec) => rec.el));
  }

  // On the arranging board one dish is looked at: its trays carry the number of their step (menus.js dishRow).
  // steps: [{ id, mark, extra }], or null when the board goes.
  function markTrays(steps) {
    for (const rec of trayTags) {
      const step = steps?.find(({ id }) => id === rec.id);
      rec.el.classList.toggle('is-marked', !!step);
      rec.el.classList.toggle('is-other', !!steps && !step);
      rec.el.querySelector('.tk-traytag__mark')?.remove();
      if (step) rec.el.append(h('i', { class: 'tk-traytag__mark' + (step.extra ? ' is-extra' : '') }, step.mark));
    }
  }
"""),
("  return { el: root, start, frame, event, anchorOf };","  return { el: root, start, frame, event, anchorOf, markTrays };"),
])
edit('src/ui/ui.js',[
("    menus.arrange.el.hidden = !value;\n","    menus.arrange.el.hidden = !value;\n    if (!value) hud.markTrays(null);\n"),
("    holdTaps: (ms) => holdTaps(ms),\n","    holdTaps: (ms) => holdTaps(ms),\n    markTrays: (steps) => hud.markTrays(steps),\n"),
])
edit('src/main.js',[("ui.show('arrange', { start: then === 'start', demo, stageId });","ui.show('arrange', { start: then === 'start', demo, stageId, level: G.entry.level });")])
edit('src/ui/ui.css',[
(".is-arranging .tk-hud > :not(.tk-tags) { visibility: hidden; }\n",""".is-arranging .tk-hud > :not(.tk-tags) { visibility: hidden; }
/* one dish of the level is looked at: its trays carry the numbers of its steps */
.tk-traytag.is-marked { z-index: 2; }
.tk-traytag.is-marked.is-marked { visibility: visible; opacity: 1; }
.is-arranging .tk-traytag.is-other.is-other { opacity: 0.45; }
.tk-traytag.is-marked .tk-tag { border-color: var(--tk-yellow); box-shadow: 0 0 0 2px var(--tk-yellow), 0 0 14px 5px rgba(255, 200, 50, 0.85); }
.tk-traytag__mark, .tk-traymark i { display: grid; place-items: center; min-width: 30px; height: 30px; border: 2px solid var(--tk-ink); border-radius: 50%; background: var(--tk-yellow); color: var(--tk-ink); font: 700 var(--tk-fs-4)/1 var(--tk-font-body); font-style: normal; }
.tk-traytag__mark { position: absolute; translate: -50% -150%; box-shadow: 0 2px 5px rgba(0, 0, 0, 0.5); animation: tk-mark-in 0.24s ease-out both; }
.tk-traytag__mark.is-extra, .tk-traymark.is-extra i { background: #fff; }
@keyframes tk-mark-in { from { scale: 0.2; opacity: 0; } }
.tk-dishrow { display: grid; gap: 7px; }
.tk-dishrow__all { display: flex; justify-content: center; gap: 5px; }
.tk-dishrow__one { flex: 0 1 58px; min-width: 0; display: grid; place-items: center; aspect-ratio: 1; max-height: 54px; padding: 2px; border: 2px solid transparent; border-radius: 12px; background: rgba(42, 26, 20, 0.08); --tk-icon: min(44px, 100%); }
.tk-dishrow__one .tk-icon { width: min(44px, 100%); height: auto; aspect-ratio: 1; }
.tk-dishrow__one.is-on { border-color: var(--tk-ink); background: var(--tk-yellow); }
.tk-dishrow__steps { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 5px 9px; min-height: 28px; }
.tk-dishrow__steps > b { font: 700 var(--tk-fs-3)/1.2 var(--tk-font-body); }
.tk-traymark { display: inline-flex; align-items: center; gap: 3px; }
.tk-traymark i { min-width: 20px; height: 20px; border-width: 1.5px; font-size: var(--tk-fs-2); }
"""),
])
