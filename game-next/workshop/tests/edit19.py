def edit(p,pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
edit('src/ui/drawsheet.js',[
("  const showing = h('div', { class: 'tkd3-show', hidden: true }, stage, purse, after);","""  // 「跳过动效」: ticked, the result lies there at once; the game remembers it. It stands on both pages.
  const skipping = () => getSave().settings.skipDraw === true;
  const skipBox = () => h('button', { class: 'tkd3-skip tk-on', type: 'button', role: 'checkbox', 'aria-checked': String(skipping()), onclick: () => {
    on.setting('skipDraw', !skipping());
    sfx('tap');
    for (const box of el.querySelectorAll('.tkd3-skip')) box.setAttribute('aria-checked', String(skipping()));
  } }, h('i', null, glyph('check')), t('跳过动效'));
  const corner = h('div', { class: 'tkd3-corner' });
  const showing = h('div', { class: 'tkd3-show', hidden: true }, stage, corner, purse, after);"""),
("    purse.replaceChildren(coins(getSave().coins));\n    after.replaceChildren(h('button'","    purse.replaceChildren(coins(getSave().coins));\n    corner.replaceChildren(skipBox());\n    after.replaceChildren(h('button'"),
("steps = []; showing.classList.remove('is-drawing');","steps = []; showing.classList.remove('is-drawing', 'is-still'); corner.replaceChildren();"),
("    showing.hidden = false;\n    const tiles","    showing.hidden = false;\n    const still = skipping() || prefersLessMotion();\n    const tiles"),
("    stage.classList.add('is-charging', `is-best${best}`);\n    showing.classList.add('is-drawing');\n    sfx('clink');","""    stage.classList.add('is-charging', `is-best${best}`);
    if (still) {        // everything at once and in silence, but for one sound
      showing.classList.add('is-still');
      stage.classList.replace('is-charging', 'is-burst');
      stage.classList.add('is-dealt');
      for (const card of cards) card.classList.add('is-up');
      sfx(best ? 'star' : 'plop');
      overAt = performance.now();
      drawAfter();
      return;
    }
    showing.classList.add('is-drawing');
    sfx('clink');"""),
("          if (prize === 2 && !prefersLessMotion()) stage","          if (prize === 2) stage"),
("    if (prefersLessMotion()) skip();\n    else wait(0);","    wait(0);"),
("sheetBar(t('抽卡'), closeSheet, coins(getSave().coins))","sheetBar(t('抽卡'), closeSheet, h('div', { class: 'tkd3-right' }, skipBox(), coins(getSave().coins)))"),
])
edit('src/game/save.js',[("unlockAll: false, lang: '' },     // lang","unlockAll: false, skipDraw: false, lang: '' },     // lang")])
s=open('tools/simtest.cjs',encoding='utf-8').read(); print(s.count("unlockAll: false, lang: ''")); s=s.replace("unlockAll: false, lang: ''","unlockAll: false, skipDraw: false, lang: ''"); open('tools/simtest.cjs','w',encoding='utf-8').write(s)
s=open('src/ui/draw.css',encoding='utf-8').read()
s=s.replace(".tkd3-after { position: absolute;",""".tkd3-corner { position: absolute; top: calc(var(--tk-safe-t) + 10px); left: calc(var(--tk-safe-l, 0px) + 14px); }
.tkd3-right { display: flex; align-items: center; gap: 10px; }
.tkd3-skip { display: inline-flex; align-items: center; gap: 7px; min-height: 40px; padding: 0 2px; border: 0; background: none; color: var(--tk-paper); font: 500 var(--tk-fs-2)/1.1 var(--tk-font-body); white-space: nowrap; }
.tkd3-skip i { display: grid; place-items: center; width: 22px; height: 22px; border: 2px solid rgba(255, 244, 220, 0.7); border-radius: 6px; }
.tkd3-skip .tk-glyph { font-size: 15px; color: var(--tk-ink); visibility: hidden; }
.tkd3-skip[aria-checked="true"] i { background: var(--tk-yellow); border-color: var(--tk-yellow); }
.tkd3-skip[aria-checked="true"] .tk-glyph { visibility: visible; }
.tkd3-show.is-still *, .tkd3-show.is-still *::before, .tkd3-show.is-still *::after { animation-duration: 0.001s !important; animation-delay: 0s !important; transition: none !important; }
.tkd3-after { position: absolute;""",1)
open('src/ui/draw.css','w',encoding='utf-8').write(s)
s=open('src/lang/th.js',encoding='utf-8').read(); i=s.rindex('};'); s=s[:i]+"  '跳过动效': 'ข้ามเอฟเฟกต์',\n"+s[i:]; open('src/lang/th.js','w',encoding='utf-8').write(s)
