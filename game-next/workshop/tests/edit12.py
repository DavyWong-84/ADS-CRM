p='src/ui/drawsheet.js'; s=open(p,encoding='utf-8').read()
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
i=s.index("// 抽卡:"); j=s.index("import {",i)
s=s[:i]+"""// 抽卡: the one page where something is drawn for coins. One big row under the other, each for its own thing:
// 福袋 (game/powers.js BAG), 员工 (staff.js HIRE), 建材 (CRATE). Three rows fill the page; a new kind of draw
// is one more entry in DRAWS and KINDS: it becomes one more row, and the list scrolls.
// A draw opens the show over the whole screen: what is drawn bursts out there. Then 「再抽」 goes on at once,
// a tap anywhere else leads back to the rows. Chances and explanations are behind the 「！」 of each row.
// Same shape as the other sheets: { el, render(params) }. The show is built once: a draw changes the
// save, and the shell redraws the sheet while the show has only just begun; render() touches the rows only.
"""+s[j:]
one("const GUARD_MS = 350;            // the tap that skips the show must not press what is under it","const GUARD_MS = 350;            // the tap that skips the show must not close it as well\nconst ROWS_OF_TEN = [3, 4, 3];")
one("""    h('div', { class: 'tkp-stage__floor', 'aria-hidden': 'true' }), idle, field);
  let steps = [], timer = 0, overAt = 0, current = 'bag';""","""    h('div', { class: 'tkp-stage__floor', 'aria-hidden': 'true' }), idle, field);
  const purse = h('div', { class: 'tkd3-purse' }), after = h('div', { class: 'tkd3-after' });
  const showing = h('div', { class: 'tkd3-show', hidden: true }, stage, purse, after);
  let steps = [], timer = 0, overAt = 0, last = null;            // last: { kind, count }, for 「再抽」""")
one("function setIdle(kind) { current = kind; idle","function setIdle(kind) { idle")
one("if (!steps.length) { overAt = performance.now(); el.classList.remove('is-drawing'); drawCards(); }","if (!steps.length) { overAt = performance.now(); showing.classList.remove('is-drawing'); drawAfter(); }")
one("""  function clear() { clearTimeout(timer); steps = []; el.classList.remove('is-drawing'); stage.className = 'tkp-stage tkd3-stage'; field.replaceChildren(); }
""","""  function clear() { clearTimeout(timer); steps = []; showing.classList.remove('is-drawing'); stage.className = 'tkp-stage tkd3-stage'; field.replaceChildren(); after.replaceChildren(); }
  function leave() { clear(); showing.hidden = true; drawRows(); }
  /** Under what came out: once more the same, or back to the rows. */
  function drawAfter() {
    const { kind, count } = last;
    purse.replaceChildren(coins(getSave().coins));
    after.replaceChildren(h('button', { class: 'tk-btn tk-btn--paper tkd3-back tk-on', type: 'button', onclick: leave }, t('返回')), drawButton(kind, count, 'yellow', { again: true }));
  }
""")
one("""  function play(kind, gifts) {
    clear();
    setIdle(kind);""","""  function play(kind, count, gifts) {
    clear();
    last = { kind, count };
    setIdle(kind);
    purse.replaceChildren(coins(getSave().coins));
    showing.hidden = false;""")
one("""    const cards = tiles.map(({ icon, name, prize, tone, letter, food }, i) => h('div', { class: `tkd3-card is-p${prize}`, style: { '--i': String(i), '--tone': tone, '--turn': `${((i * 47) % 30) - 15}deg` } },""","""    // where a card flies to from the middle of the show, in cards: ten lie in three rows
    const place = (i) => { if (tiles.length !== 10) return [0, 0]; let row = 0, at = i; while (at >= ROWS_OF_TEN[row]) at -= ROWS_OF_TEN[row++]; return [(ROWS_OF_TEN[row] - 1) / 2 - at, 1 - row]; };
    const cards = tiles.map(({ icon, name, prize, tone, letter, food }, i) => h('div', { class: `tkd3-card is-p${prize}`, style: { '--i': String(i), '--dx': String(place(i)[0]), '--dy': String(place(i)[1]), '--tone': tone, '--turn': `${((i * 47) % 30) - 15}deg` } },""")
one("    el.classList.add('is-drawing');\n","    showing.classList.add('is-drawing');\n")
one("if (res?.ok) { play(kind, res.gifts); return; }","if (res?.ok) { play(kind, free ? MANY : count, res.gifts); return; }")
one("toast(t('员工住满了，先去合成')); show(","toast(t('员工住满了，先去合成')); leave(); show(")
i=s.index("  const cardsBox = h("); j=s.index("  function render({ kind } = {}) {")
s=s[:i]+"""  const rowsBox = h('ul', { class: 'tkd3-rows' });
  function drawButton(kind, count, variant, { free = false, again = false } = {}) {
    const rule = KINDS[kind], price = free ? 0 : rule.cost(count), short = price > getSave().coins;
    const el = h('button', { class: `tk-btn tk-btn--${free ? 'red' : variant} tkd3-go tk-on` + (short ? ' is-short' : ''), type: 'button', 'aria-label': free ? t`${rule.name}，免费抽 ${count} 个` : t`${rule.name}，抽 ${count} 个，${price} 金币`, onclick: () => draw(kind, count, el, free) },
      h('b', null, again ? t`再抽 ${count}` : t`抽 ${count}`), h('span', null, free ? t('免费') : [coinIcon(), big(price)]));
    return el;
  }
  function kindRow(kind) {
    const rule = KINDS[kind], closed = rule.closed(), free = !closed && rule.free?.();
    return h('li', { class: `tkd3-kind is-${kind}` + (closed ? ' is-closed' : ''), 'data-kind': kind },
      h('div', { class: 'tkd3-kind__pic' }, h('span', { class: 'tkx-rays' }), rule.picture()),
      h('h3', null, rule.name),
      h('button', { class: 'tkd3-info tk-on', type: 'button', 'aria-label': t`${rule.name}：概率和说明`, onclick: () => openInfo(kind) }, '!'),
      closed ? h('p', { class: 'tkd3-kind__when' }, glyph('lock'), closed)
        : h('div', { class: 'tkd3-kind__go' }, drawButton(kind, 1, 'paper'), free ? drawButton(kind, free, 'red', { free: true }) : drawButton(kind, MANY, 'yellow')));
  }
  function drawRows() {
    top.replaceChildren(sheetBar(t('抽卡'), closeSheet, coins(getSave().coins)));
    rowsBox.replaceChildren(...DRAWS.map(kindRow));
  }

  const top = h('div'), el = h('section', { class: 'tk-sheet tkd3', hidden: true }, top, rowsBox, showing);
  // a tap anywhere hurries the show on; once it is over, it leads back
  showing.addEventListener('click', (event) => {
    if (busy()) { event.stopPropagation(); skip(); } else if (!event.target.closest('button') && performance.now() - overAt > GUARD_MS) leave();
  }, { capture: true });

"""+s[j:]
one("""      clear();
      const save = getSave();""","""      clear();
      showing.hidden = true;
      const save = getSave();""")
one("      setIdle(kind ?? 'bag');\n    }\n    drawCards();\n","    }\n    drawRows();\n    if (kind) rowsBox.querySelector(`[data-kind=\"${kind}\"]`)?.scrollIntoView?.({ block: 'nearest' });\n")
open(p,'w',encoding='utf-8').write(s)

p='src/ui/draw.css'; s=open(p,encoding='utf-8').read()
one("/* 抽卡 (drawsheet.js): the stage over three cards. Prefix tkd3-. The stage itself is the 头家's (heropanel.css). */","/* 抽卡 (drawsheet.js): big rows, one for each kind, and the show over the whole screen. Prefix tkd3-. The stage itself is the 头家's (heropanel.css). */")
one(".tkd3-stage.tkd3-stage { flex: 1 1 0; height: auto; min-height: 210px; width: 100%; max-width: 560px; margin: 0 auto; }\n.tkd3-stage .tkp-stage__floor { bottom: 9%; height: 46px; }",""".tkd3-show { position: absolute; inset: 0; z-index: 5; overflow: hidden; background: var(--tk-night); animation: tkd3-open 0.22s ease-out both; }
@keyframes tkd3-open { from { opacity: 0; scale: 1.06; } }
.tkd3-stage.tkd3-stage { position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; margin: 0; border: 0; border-radius: 0; }
.tkd3-stage .tkp-stage__floor { bottom: 30%; height: 46px; }
.tkd3-purse { position: absolute; top: calc(var(--tk-safe-t) + 10px); right: calc(var(--tk-safe-r) + 12px); }
.tkd3-after { position: absolute; left: 0; right: 0; bottom: calc(var(--tk-safe-b) + 22px); display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; width: min(100% - 36px, 400px); margin: 0 auto; }
.tkd3-after > * { min-height: 58px; animation: tkm-up 0.2s ease-out both; }
.tkd3-back { font: 700 var(--tk-fs-4)/1.2 var(--tk-font-body); }""")
i=s.index(".tkd3-idle { position"); j=s.index(".tkd3-idle > * {",i)
s=s[:i]+".tkd3-idle { position: absolute; left: 50%; bottom: calc(30% + 20px); display: grid; place-items: center; width: 210px; height: 230px; translate: -50% 0; transform-origin: 50% 92%; --tk-icon: 190px; }\n"+s[j:]
one(".tkd3-idle .tkx-rays { inset: auto; width: 270px; height: 270px; }",".tkd3-idle .tkx-rays { inset: auto; width: 420px; height: 420px; }")
one("radial-gradient(circle at 50% 58%, #fff","radial-gradient(circle at 50% 56%, #fff")
one("left: 50%; top: 58%; width: 90px","left: 50%; top: 56%; width: 120px"); one("border: 7px solid #FFE08A","border: 9px solid #FFE08A"); one("height: 90px;","height: 120px;")
one(".is-burst .tkp-stage__floor { opacity: 0.35;",".is-burst .tkp-stage__floor { opacity: 0;")
i=s.index("/* what came out: ten in two rows"); j=s.index(".tkd3-card__turn { display",i)
s=s[:i]+"""/* what came out: ten lie three, four and three; one alone in the middle */
.tkd3-grid { position: relative; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); align-content: center; gap: 14px 8px; width: min(100%, 470px); height: 100%; margin: 0 auto; padding: 56px 12px 104px; visibility: hidden; perspective: 900px; }
.tkd3-grid > * { grid-column: span 2; }
.tkd3-grid > :nth-child(1), .tkd3-grid > :nth-child(8) { grid-column: 2 / span 2; }
.tkd3-grid.is-one { grid-template-columns: 210px; justify-content: center; }
.tkd3-grid.is-one > * { grid-column: 1; }
.is-dealt .tkd3-grid { visibility: visible; }
.tkd3-card { min-width: 0; height: clamp(104px, 17.5vh, 158px); }
.is-one .tkd3-card { height: 262px; }
.is-dealt .tkd3-card { animation: tkd3-deal 0.42s cubic-bezier(0.2, 1.2, 0.4, 1) calc(var(--i) * 32ms) both; }
@keyframes tkd3-deal { from { transform: translate(calc(var(--dx) * 100%), calc(var(--dy) * 100% + 60px)) rotate(var(--turn)) scale(0.2); opacity: 0; } }
"""+s[j:]
one("--tk-icon: 34px; }\n.tkd3-card__front {","--tk-icon: 44px; }\n.is-one .tkd3-card__back { --tk-icon: 110px; }\n.tkd3-card__front {")
one("--tk-icon: clamp(38px, 6.6vh, 54px); }","--tk-icon: clamp(48px, 8vh, 68px); }"); one(".is-one .tkd3-card__pic { --tk-icon: 100px; }",".is-one .tkd3-card__pic { --tk-icon: 150px; }")
one("font: 700 var(--tk-fs-1)/1.3 var(--tk-font-body); text-align: center; text-overflow: clip;","font: 700 var(--tk-fs-2)/1.3 var(--tk-font-body); text-align: center; text-overflow: clip;")
i=s.index(".tkd3-rows { display"); j=s.index("/* the 「！」 of a card",i)
s=s[:i]+"""/* three fill the page; more make it scroll */
.tkd3-rows { display: grid; flex: 1 1 0; min-height: 0; grid-auto-rows: minmax(min(31%, 210px), 1fr); gap: 14px; width: 100%; max-width: 560px; margin: 0 auto; padding: 12px calc(var(--tk-safe-r) + 12px) calc(var(--tk-safe-b) + 18px) calc(var(--tk-safe-l) + 12px); overflow-y: auto; list-style: none; scrollbar-width: none; }
.tkd3-rows::-webkit-scrollbar { display: none; }
.tkd3-kind { position: relative; display: grid; grid-template-columns: 41% minmax(0, 1fr) 34px; grid-template-rows: auto minmax(0, 1fr); align-items: center; gap: 0 8px; min-height: 146px; padding: 10px 12px 12px 0; border: 2px solid var(--tk-ink); border-radius: 18px; background: var(--tk-paper); box-shadow: 0 6px 0 var(--tk-paper-edge); color: var(--tk-ink); }
.tkd3-kind__pic { position: relative; grid-row: 1 / -1; align-self: stretch; display: grid; place-items: center; margin: -10px 0 -12px; border-radius: 16px 0 0 16px; background: #F6DCA0; overflow: hidden; --tk-icon: min(124px, 15vh); }
.tkd3-kind__pic > * { grid-area: 1 / 1; }
.tkd3-kind__pic .tkx-rays { inset: auto; width: 320px; height: 320px; opacity: 0.55; background: repeating-conic-gradient(rgba(255, 255, 255, 0.75) 0 12deg, transparent 12deg 24deg); animation: none; }
.tkd3-kind__pic .tkx-bagpic { position: relative; height: min(142px, 17vh); max-width: 92%; }
.tkd3-kind__pic > :last-child { position: relative; filter: drop-shadow(0 5px 0 rgba(42, 26, 20, 0.22)); }
.tkd3-kind h3 { min-width: 0; margin: 0 0 0 4px; font: 700 var(--tk-fs-6)/1.25 var(--tk-font-body); white-space: nowrap; }
.tkd3-kind:lang(th) h3 { font-size: var(--tk-fs-5); }
.tkd3-kind__when { grid-column: 2 / -1; display: flex; align-items: center; gap: 6px; margin: 0 0 0 4px; font-size: var(--tk-fs-3); color: rgba(255, 244, 220, 0.8); }
.tkd3-kind__go { grid-column: 2 / -1; align-self: end; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
.tkd3-go.tkd3-go { flex-direction: column; gap: 0; width: 100%; min-height: 58px; padding: 3px 4px; }
.tkd3-go b { font: 700 var(--tk-fs-4)/1.25 var(--tk-font-body); }
.tkd3-go span { display: inline-flex; align-items: center; gap: 3px; font: 700 var(--tk-fs-3)/1.25 var(--tk-font-body); font-variant-numeric: tabular-nums; --tk-icon: 16px; }
.tkd3-go.tk-btn--paper { --face: #fff; --edge: #DCC89C; }
.tkd3-go.is-short { --face: #E9D9B4; --edge: #BDA878; }
.tkd3-go.is-short span { color: var(--tk-red); }
.tkd3-kind.is-closed { background: var(--tk-night-up); border-style: dashed; border-color: rgba(255, 244, 220, 0.32); box-shadow: none; color: var(--tk-paper); }
.tkd3-kind.is-closed .tkd3-kind__pic { background: rgba(255, 255, 255, 0.06); }
.tkd3-kind.is-closed .tkd3-kind__pic > :last-child { filter: grayscale(0.9) brightness(0.7); }
.tkd3-kind.is-closed .tkx-rays { display: none; }

"""+s[j:]
i=s.index("@media (max-height: 700px) {"); j=s.index("@media (prefers-reduced-motion",i)
s=s[:i]+"""@media (max-height: 700px) {
  .tkd3-rows { gap: 11px; padding-block: 8px 14px; }
  .tkd3-grid { gap: 10px 7px; padding-top: 50px; padding-bottom: 92px; }
  .tkd3-after { bottom: calc(var(--tk-safe-b) + 14px); }
}
"""+s[j:]
open(p,'w',encoding='utf-8').write(s)
