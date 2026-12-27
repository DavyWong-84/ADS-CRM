def edit(p,pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
edit('src/ui/levelpages.js',[("const width = (text)","export const width = (text)")])
edit('src/ui/menus.js',[
("yellowButton, fitted } from","yellowButton, fitted, width } from"),
("h('p', { class: 'tk-note__sub' }, `${recipe.latin} · ${rm(","h('p', { class: 'tk-note__sub' }, `${BRIGHT ? '' : recipe.latin + ' · '}${rm("),
("names = level.recipes.map((id) => data.RECIPES[id].name),","names = level.recipes.map((id) => data.RECIPES[id].name), sweeps = passCard.sweepRow(level, () => intro.el),"),
("              passCard.sweepRow(level, () => intro.el))),\n          h('div', { class: 'tkb-foot' }","              sweeps)),\n          h('div', { class: 'tkb-foot' }"),
("this.el.classList.toggle('has-notes', fresh.length > 0);","this.el.classList.toggle('has-notes', fresh.length > 0 || !!sweeps);"),
("sign: names.slice(0, 2).join(' · ') })","sign: width(names.slice(0, 2).join(' · ')) > 13 ? names[0] : names.slice(0, 2).join(' · ') })"),
("level.theme && h('small', { class: 'tk-board__theme' }, THEMES[level.theme].name)),\n              level.story","level.theme ? h('small', { class: 'tk-board__theme' }, THEMES[level.theme].name) : (index + 1) % LEVELS_IN_ROUND === 0 && h('small', { class: 'tk-board__theme is-dare' }, t('挑战关'))),\n              level.story"),
("      this.leave();\n      if (level.court)","      this.leave();\n      this.el.classList.remove('is-bright');\n      if (level.court)"),
])
edit('src/ui/levelpages.css',[
("max-height: 350px; overflow: hidden; background: #6F4BAA","max-height: 47cqh; overflow: hidden; background: #6F4BAA"),
(".tkb-extras .tk-note__tag { position: absolute; top: -5px; right: 10px; left: auto;",".tkb-extras .tk-note__tag { position: absolute; top: -8px; left: 9px; right: auto;"),
("margin: 0; padding: 8px 12px 9px; border: 0; border-radius: 14px; background: #FFF6E2; box-shadow: inset 0 -3px 0 #EAD3A4; rotate: none; }","margin: 5px 0 0; padding: 14px 12px 9px; border: 0; border-radius: 14px; background: #FFF6E2; box-shadow: inset 0 -3px 0 #EAD3A4; rotate: none; }"),
(".tkb-extras .tk-note.tk-note--tip { flex-direction: row; align-items: center; gap: 8px; padding: 7px 12px;",".tkb-extras .tk-note.tk-note--tip { flex-direction: row; align-items: center; gap: 8px; margin: 0; padding: 7px 12px;"),
(".tkb-offer > b { font: 900 22px/1.2 var(--tk-font-display); }",".tkb-offer > b { font: 900 min(22px, 5.4cqw)/1.2 var(--tk-font-display); white-space: nowrap; }\n.is-bright .tk-board__theme.is-dare { padding: 1px 9px 2px; border: 0; border-radius: 8px; background: #E5342B; color: #FFF6E4; }"),
])
p='src/lang/th.js'; s=open(p,encoding='utf-8').read()
if "'挑战关'" not in s: s=s.replace("  '去升级':","  '挑战关': 'ด่านท้าทาย',\n  '去升级':",1); open(p,'w',encoding='utf-8').write(s)
