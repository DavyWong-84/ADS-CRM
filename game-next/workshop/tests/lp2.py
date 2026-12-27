import re
def edit(p,pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
edit('src/ui/plusmenus.js',[("  /** The extra uses chosen on the card of this level, and their price;","""  // The bright card of a level: skills and 小抄 as two buttons that show what comes along. A tap opens the choice,
  // so that the card itself stays one page.
  function kit(level, host) {
    const row = h('div', { class: 'tkb-kit' });
    let open = null, content = null;
    const parts = {
      skills: [t('技能'), shelf, () => broughtSkills(getSave(), level, data, on.now()).map((id) => h('span', { class: 'tkb-kit__skill' }, skillIcon(id), h('b', null, `×${(skillInfo(getSave(), id).uses + (bought[id] ?? 0)) * (SKILLS[id].passive ? skillInfo(getSave(), id).value : 1)}`)))],
      sheets: [t('小抄'), sheets, () => plus.cheatsheet.sheetsFor(getSave(), level, on.now(), data).map((id) => h('span', { class: 'tkb-kit__sheet' }, dishIcon(data, icons, { recipe: id, mods: [] }), h('b', null, '123')))],
    };
    const redraw = () => {
      row.replaceChildren(...Object.entries(parts).flatMap(([id, [name, full, small]]) => (full(level, redraw) ? [h('button', { class: `tkb-kit__one is-${id} tk-on`, type: 'button', onclick: () => { sfx('tap'); open = id; content = h('div', { class: 'tkb-kit__in' }, full(level, redraw)); infoWindow(host(), name, content); } }, h('b', null, name), small(), glyph('next'))] : [])));
      if (open && content?.isConnected) content.replaceChildren(parts[open][1](level, redraw) ?? '');
    };
    redraw();
    return row.childElementCount ? row : null;
  }

  /** The extra uses chosen on the card of this level, and their price;"""),
("newNote, shelf, sheets, takeBought","newNote, shelf, sheets, kit, takeBought")])
s=open('src/ui/plusmenus.js',encoding='utf-8').read(); print(re.findall(r"import .*parts\.js.*",s))
edit('src/ui/menus.js',[("""              starsOf(level.id) === 0 && [extra.newNote(level), introNote(level), !offer && tipNote(level)],
              extra.sheets(level, redraw),
              extra.shelf(level, redraw),
""","""              notes,
              extra.kit(level, () => intro.el),
"""),
("offer = wokOffer(level, stageId, redraw);","fresh = starsOf(level.id) === 0 ? [extra.newNote(level), introNote(level)].filter(Boolean) : [];\n        const offer = fresh.length && level.id !== WOK_FROM ? null : wokOffer(level, stageId, redraw), notes = [...fresh, starsOf(level.id) === 0 && !offer && tipNote(level)];"),
("        this.el.classList.add('is-bright');\n        this.el.replaceChildren(\n          topBar(stage.name","        this.el.classList.add('is-bright');\n        this.el.classList.toggle('has-notes', fresh.length > 0);\n        this.el.replaceChildren(\n          topBar(stage.name"),
("""                line(t('上菜'), t`${run.served} 位`), line(t('跑掉'), t`${run.lost} 位`), line(t('烧焦'), t`${run.burnt} 份`)),""","""                h('div', { class: 'tkb-counts' }, line(t('上菜'), t`${run.served} 位`), line(t('跑掉'), t`${run.lost} 位`), line(t('烧焦'), t`${run.burnt} 份`))),"""),
])
edit('src/ui/levelpages.css',[
(".tkb-offer__pic { width: 76px; height: 46px; object-fit: contain; }",".tkb-offer__pic { width: 84px; height: 46px; object-fit: cover; }"),
(".tkb-tip img { width: 58px; height: 38px; object-fit: contain; }",".tkb-tip img { width: 66px; height: 38px; object-fit: cover; }"),
(".tkb-extras .tk-steps { --tk-icon: 36px; gap: 4px 22px; }",""".tkb-extras .tk-steps { --tk-icon: 34px; gap: 4px 19px; }
.tkb-extras .tk-note:not(.tk-note--tip, .tks-note) { flex-flow: row wrap; align-items: center; gap: 4px 12px; }
.tkb-extras .tk-note:not(.tk-note--tip, .tks-note) .tk-note__head { flex: 1 1 132px; }
.tkb-extras .tk-note:not(.tk-note--tip, .tks-note) :is(.tk-note__text, .tk-recipe__cook) { display: none; }      /* the row of pictures says it */
.tkb-extras .tks-note { display: grid; grid-template-columns: 50px minmax(0, 1fr); gap: 0 10px; }
.tkb-extras .tks-note .tk-note__head { display: contents; }
.tkb-extras .tks-note .tks-note__icon { grid-row: 1 / 3; }
.tkb-extras .tks-note .tk-note__sub { font-size: var(--tk-fs-1); line-height: 1.3; }
.tkb-extras .tks-note .tk-note__text { grid-column: 2; }
.tkb-kit { display: flex; gap: 9px; }
.tkb-kit__one { display: flex; flex: 1 1 0; align-items: center; gap: 7px; min-width: 0; min-height: 52px; padding: 3px 8px 5px 12px; border: 2px solid #7C63BD; border-radius: 15px; background: #3A2D68; box-shadow: inset 0 -3px 0 #2A1F52; color: #FFF0D0; font: 700 17px/1.2 var(--tk-font-display); }
.tkb-kit__one > .tk-glyph { margin-left: auto; font-size: 15px; opacity: 0.75; }
.tkb-kit__one > b { white-space: nowrap; }
.tkb-kit__skill, .tkb-kit__sheet { position: relative; display: inline-flex; flex: none; --tk-icon: 38px; }
.tkb-kit__skill svg { width: 36px; height: 36px; }
.tkb-kit__skill b { position: absolute; right: -9px; bottom: -1px; padding: 0 4px; border-radius: 7px; background: #E5342B; color: #fff; font-size: var(--tk-fs-1); line-height: 1.4; }
.tkb-kit__sheet :is(img, .tk-icon) { width: 38px; height: 38px; object-fit: contain; }
.tkb-kit__sheet + .tkb-kit__sheet { margin-left: -12px; }
.tkb-kit__sheet b { position: absolute; right: -4px; bottom: -2px; padding: 0 4px; border-radius: 6px; background: #1E78E6; color: #fff; font-size: 10px; line-height: 1.5; letter-spacing: 0.06em; }
.tkb-kit__in { display: grid; min-width: min(300px, 78vw); }
.tkb-kit__in :is(.tks-shelf, .tks-sheets) { border: 0; background: none; padding: 2px; }
.tkb-kit__in .tks-shelf { color: inherit; }"""),
("  .tkb-sheet { gap: 7px; }","""  .tkb-sheet { gap: 7px; }
  .has-notes .tk-board__story { display: none; }
  .tkb-scene { min-height: 124px; }
  .tkb-scene.is-bill { min-height: 134px; }
  .tkb-counts { display: grid; grid-template-columns: repeat(3, auto); justify-content: space-between; gap: 10px; }
  .tkb-counts .tkb-line { padding: 4px 0 0; border: 0; font-size: 15px; }
  .tkb-receipt { padding: 6px 16px 15px; }
  .is-bright .tk-board__goals { margin-top: 3px; }"""),
])
