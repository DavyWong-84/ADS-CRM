p='src/ui/drawsheet.js'; s=open(p,encoding='utf-8').read()
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("      name: t('福袋'), picture: bagPicture, icon: bagIcon,","      name: t('福袋'), picture: bagPicture, icon: bagIcon, inside: () => [coinIcon(), cardIcon(), shardIcon('freeze'), pieceIcon('wok'), pieceIcon('outfit')],")
one("icon: () => staffIcon({ grade: 0, face: 0 }),","icon: () => staffIcon({ grade: 0, face: 0 }),\n      inside: () => GRADES.map(({ letter }, grade) => h('i', { class: 'tkm-letter', style: { '--grade': GRADE_COLOURS[grade] } }, letter)),")
one("      name: t('建材'), picture: crateIcon, icon: crateIcon,","      name: t('建材'), picture: crateIcon, icon: crateIcon, inside: () => CRATE.odds.map(([what]) => (what.coins ? coinIcon() : stockIcon(what.id))),")
one("        : h('div', { class: 'tkd3-kind__go' }","        : [h('div', { class: 'tkd3-kind__in', 'aria-hidden': 'true' }, rule.inside()), h('div', { class: 'tkd3-kind__go' }")
one("drawButton(kind, free, 'red', { free: true }) : drawButton(kind, MANY, 'yellow')));","drawButton(kind, free, 'red', { free: true }) : drawButton(kind, MANY, 'yellow'))]);")
open(p,'w',encoding='utf-8').write(s)
p='src/ui/draw.css'; s=open(p,encoding='utf-8').read()
one("grid-template-rows: auto minmax(0, 1fr); align-items: center; gap: 0 8px;","grid-template-rows: auto minmax(0, 1fr) auto; align-items: center; gap: 0 8px;")
one(".tkd3-kind__go { grid-column","/* what may come out, as small pictures */\n.tkd3-kind__in { grid-column: 2 / -1; display: flex; align-items: center; gap: 7px; margin-left: 4px; --tk-icon: 26px; }\n.tkd3-kind__in .tkm-letter { position: static; min-width: 26px; height: 26px; }\n.tkd3-kind__go { grid-column")
open(p,'w',encoding='utf-8').write(s)
