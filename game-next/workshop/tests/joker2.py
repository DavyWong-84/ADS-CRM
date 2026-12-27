R='/tmp/claude-0/s/131350770848/scratchpad/next/game/'
def ed(f,*pairs):
    p=R+f; s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
ed('src/ui/lifeicons.js',
("export const stockIcon = (id) => picture('tkl-svg', STOCK_ART[id]());",
"""/** 小丑卡: the jester (assets/staff) on a card of the colour of its grade. */
export function jokerIcon() {
  const pic = document.createElement('img');
  Object.assign(pic, { className: 'tk-icon tkl-joker', src: 'assets/staff/joker.webp', alt: '', draggable: false });
  pic.style.setProperty('--grade', JOKER_COLOUR);
  return pic;
}
export const stockIcon = (id) => (id === 'jokerA' ? jokerIcon() : picture('tkl-svg', STOCK_ART[id]()));"""),
("export const GRADE_COLOURS =","export const JOKER_COLOUR = '#B99BEA';\nexport const GRADE_COLOURS ="),
)
ed('src/ui/packsheet.js',("[...MATERIAL_IDS, 'nest'].map","[...MATERIAL_IDS, 'nest', 'jokerA'].map"),("open: id === 'nest' ?","open: !MATERIAL_IDS.includes(id) ?"))
ed('src/ui/staffsheet.js',
("function mergeRow({ grade, have, need, same, nest, ready }) {","function mergeRow({ grade, have, need, same, nest, joker, ready }) {"),
("t`一样 ${Math.min(same.have, same.need)}/${same.need}`)),","t`一样 ${Math.min(same.have, same.need)}/${same.need}`), joker > 0 && h('i', { class: 'tkm-step__joker', role: 'img', 'aria-label': t`小丑卡 ${joker}` }, stockIcon('jokerA'))),"),
("const save = getSave(), { rise: grade, face } = win, { need, same, nest } = rules.mergeState(save)[grade], { alike, any, pool } = rules.party(save, grade, face, win.picked);",
 """const save = getSave(), { rise: grade, face } = win, { need, same, nest, joker: cards } = rules.mergeState(save)[grade];
    // the 小丑卡 comes along by itself where somebody is missing without it; from then on it is as the player taps it
    const byCard = cards > 0 && (win.card ?? (!rules.party(save, grade, face, win.picked).full && rules.party(save, grade, face, win.picked, true).full));
    const { alike, any, pool, joker, full } = rules.party(save, grade, face, win.picked, byCard);"""),
("full = alike.length === same.need && any.length === need - same.need, enough","enough"),
("      h('span', { class: 'tkm-slot__face' }, one ? staffIcon(one) : '?'), h('small', null, word));\n",
 """      h('span', { class: 'tkm-slot__face' }, one ? staffIcon(one) : '?'), h('small', null, word));
    const playCard = (on) => { win.card = on; sfx(on ? 'star' : 'tap'); render(); };
    const cardSlot = (word) => h('button', { class: 'tkm-slot is-joker tk-on', type: 'button', 'aria-label': t('小丑卡，点一下收回'), onclick: () => playCard(false) }, h('span', { class: 'tkm-slot__face' }, stockIcon('jokerA')), h('small', null, word));
"""),
("onclick: () => { win.face = one.face; win.picked = []; sfx('tap'); render(); }","onclick: () => { win.face = one.face; win.picked = []; delete win.card; sfx('tap'); render(); }"),
("Array.from({ length: same.need }, (_, i) => slot(alike[i], i ? t('一样') : t('自己'))), Array.from({ length: need - same.need }, (_, i) => slot(any[i], t('随意'), () => swap(i)))),",
 """Array.from({ length: same.need }, (_, i) => (joker === 'same' && i === alike.length ? cardSlot(t('一样')) : slot(alike[i], i ? t('一样') : t('自己')))),
          Array.from({ length: need - same.need }, (_, i) => (joker === 'any' && i === need - same.need - 1 ? cardSlot(t('随意')) : slot(any[i], t('随意'), () => swap(i))))),"""),
("`${nest.have}/${nest.need}`)),\n          button(","`${nest.have}/${nest.need}`)),\n          cards !== null && h('button', { class: 'tkm-card tk-on' + (byCard ? ' is-on' : ''), type: 'button', disabled: !cards, 'aria-pressed': String(!!byCard), 'aria-label': t`小丑卡 ${cards}`, onclick: () => playCard(!byCard) }, stockIcon('jokerA'), h('b', null, byCard ? `1/${cards}` : `×${cards}`)),\n          button("),
("onclick: () => merge(grade, face, any.map(({ id }) => id)) }))));","onclick: () => merge(grade, face, any.map(({ id }) => id), !!byCard) }))));"),
("function merge(grade, face, picked) {\n    const res = on.mergeStaff(grade, face, picked);","function merge(grade, face, picked, card) {\n    const res = on.mergeStaff(grade, face, picked, card);"),
("t`燕窝 ${rules.stockOf(save, 'nest')}`)),","t`燕窝 ${rules.stockOf(save, 'nest')}`), rules.stockOf(save, 'jokerA') > 0 && h('span', { class: 'tkm-nest' }, stockIcon('jokerA'), t`小丑卡 ${rules.stockOf(save, 'jokerA')}`)),"),
("和每周最后一个宝箱才有。'))],","和每周最后一个宝箱才有。')),\n      h('p', null, h('b', null, t('A 级小丑卡')), t('：升 S 级时可以当任何一位 A 级员工，每次最多用 1 张。一个大关 90 颗星拿满，就送 1 张。'))],"),
)
s=open(R+'src/ui/staff.css',encoding='utf-8').read()
s+="""
/* 小丑卡: a jester on a card of the colour of its grade; in the window it is laid out and taken back with a tap */
.tkl-joker { display: block; box-sizing: border-box; object-fit: contain; object-position: 50% 100%; border: 2px solid var(--tk-ink); border-radius: 22%; background: linear-gradient(160deg, #fff, var(--grade) 45%); pointer-events: none; }
.tkm-slot.is-joker .tkm-slot__face { border: 0; background: none; }
.tkm-slot.is-joker .tkl-joker { width: 100%; height: 100%; border-color: var(--tk-yellow); border-radius: 12px; }
.tkm-card { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; margin-right: auto; padding: 0 12px 0 4px; border: 2px solid rgba(255, 244, 220, 0.45); border-radius: 14px; background: none; color: var(--tk-paper); --tk-icon: 34px; }
.tkm-card b { font: 700 var(--tk-fs-3)/1 var(--tk-font-display); }
.tkm-card.is-on { border-color: var(--tk-yellow); background: rgba(255, 200, 50, 0.18); }
.tkm-card:disabled { border-style: dashed; opacity: 0.45; }
.tkm-step__joker { position: absolute; top: -6px; left: -6px; --tk-icon: 26px; }
"""
open(R+'src/ui/staff.css','w',encoding='utf-8').write(s)
ed('src/ui/menus.js',("              glyph('star'), `${earned}/${total}`),","              glyph('star'), `${earned}/${total}`, extra.jokerPrize(earned === total)),"))
