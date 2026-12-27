import re
p='src/ui/drawsheet.js'; s=open(p,encoding='utf-8').read()
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one(", inside: () => [coinIcon(), cardIcon(), shardIcon('freeze'), pieceIcon('wok'), pieceIcon('outfit')],",",")
one("\n      inside: () => GRADES.map(({ letter }, grade) => h('i', { class: 'tkm-letter', style: { '--grade': GRADE_COLOURS[grade] } }, letter)),","")
one(", inside: () => CRATE.odds.map(([what]) => (what.coins ? coinIcon() : stockIcon(what.id))),",",")
one("[h('div', { class: 'tkd3-kind__in', 'aria-hidden': 'true' }, rule.inside()), h('div', { class: 'tkd3-kind__go' }","h('div', { class: 'tkd3-kind__go' }")
one(": drawButton(kind, MANY, 'yellow'))]);",": drawButton(kind, MANY, 'yellow')));")
one("      h('b', null, again ?","      !again && h('i', { class: 'tkd3-go__pic', 'aria-hidden': 'true' }, Array.from({ length: count > 1 ? 3 : 1 }, () => rule.icon())),\n      h('b', null, again ?")
open(p,'w',encoding='utf-8').write(s)
p='src/ui/draw.css'; s=open(p,encoding='utf-8').read()
i=s.index("/* what may come out, as small pictures */"); j=s.index(".tkd3-kind__go {",i); s=s[:i]+s[j:]
one("grid-template-columns: 41% minmax(0, 1fr) 34px; grid-template-rows: auto minmax(0, 1fr) auto; align-items: center; gap: 0 8px; min-height: 146px; padding: 10px 12px 12px 0;","grid-template-columns: 34% minmax(0, 1fr) 34px; grid-template-rows: auto minmax(0, 1fr); align-items: center; gap: 0 8px; min-height: 146px; padding: 4px 12px 12px 0;")
one("margin: -10px 0 -12px;","margin: -4px 0 -12px;")
one("--tk-icon: min(124px, 15vh); }","--tk-icon: min(108px, 14vh); }")
one("height: min(142px, 17vh); max-width: 92%;","height: min(128px, 16vh); max-width: 94%;")
one("align-self: end; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }","align-self: stretch; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; padding-bottom: 4px; }")
one(".tkd3-go b { font: 700 var(--tk-fs-4)/1.25 var(--tk-font-body); }",".tkd3-go b { font: 700 var(--tk-fs-5)/1.25 var(--tk-font-body); }")
one("font: 700 var(--tk-fs-3)/1.25 var(--tk-font-body); font-variant-numeric: tabular-nums; --tk-icon: 16px; }",""+"font: 700 var(--tk-fs-4)/1.25 var(--tk-font-body); font-variant-numeric: tabular-nums; --tk-icon: 18px; }\n/* the two big ones fill the row: one thing to draw, or a handful of it */\n.tkd3-kind__go .tkd3-go { height: 100%; justify-content: center; gap: 2px; border-radius: 16px; }\n.tkd3-kind__go .tkd3-go b { font-size: var(--tk-fs-6); }\n.tkd3-go__pic { display: flex; justify-content: center; margin-bottom: 3px; --tk-icon: clamp(26px, 5.4vh, 46px); }\n.tkd3-go__pic > * { flex: none; width: var(--tk-icon); height: var(--tk-icon); }\n.tkd3-go__pic > * + * { margin-left: calc(var(--tk-icon) * -0.42); }")
open(p,'w',encoding='utf-8').write(s)
