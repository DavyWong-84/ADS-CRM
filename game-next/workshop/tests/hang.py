G='/tmp/claude-0/s/131350770848/scratchpad/next/game/'
def ed(f,pairs):
    s=open(G+f).read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:80]); s=s.replace(a,b)
    open(G+f,'w').write(s)
ed('src/game/save.js',[("    layouts: {},     // per venue","    decor: {},       // the version of a decoration the player hung up instead of the best one (growth.js shownVersion)\n    layouts: {},     // per venue"),
("  save.stars = cleanMap(raw.stars, starCount);","  save.stars = cleanMap(raw.stars, starCount);\n  save.decor = cleanMap(raw.decor, (version) => ([0, 1, 2].includes(version) ? version : undefined));")])
ed('src/game/growth.js',[
("// Pure functions on a Save and the data tables; nothing here is stored, everything follows\n// from save.stars, so a replay with more stars changes the shop at once.","// Pure functions on a Save and the data tables; what the player has is not stored, it follows\n// from save.stars, so a replay with more stars changes the shop at once. Only which of the earned\n// versions hangs there is the player's choice (save.decor)."),
("// The level that is followed by the renovation into this venue;","""/** The version of a decoration that hangs in the shop: the one the player chose, else the best one earned; null = none yet. */
export function shownVersion(save, slot) {
  const { version } = decorState(save, slot), chosen = save.decor?.[slot.id];
  return version === null ? null : Math.min(version, chosen ?? version);
}
/** Every decoration as it hangs in the shop. What it adds to the 头家 goes by the best one earned (ownedDecor), whatever hangs there. */
export function shownDecor(save, data) {
  const owned = ownedDecor(save, data);
  for (const id of Object.keys(owned)) owned[id] = Math.min(owned[id], save.decor?.[id] ?? owned[id]);
  return owned;
}
/** Hangs up an earned version. The best one is no choice of its own, so that a better one earned later comes up by itself. */
export function hangDecor(save, data, id, version) {
  const best = ownedDecor(save, data)[id];
  if (best === undefined || !Number.isInteger(version) || version < 0 || version > best) return false;
  if (version === best) delete save.decor[id]; else save.decor[id] = version;
  return true;
}

// The level that is followed by the renovation into this venue;""")])
ed('src/main.js',[("import { ownedDecor, shopNews,","import { shownDecor, hangDecor, shopNews,"),
("  const owned = { ...ownedDecor(G.save, data), ...decor };","  const owned = { ...shownDecor(G.save, data), ...decor };"),
("  const news = shopNews(starsBefore, G.save, level.id, data);","  const news = shopNews(starsBefore, G.save, level.id, data);\n  if (news?.decor) { news.decor.hung = G.save.decor[news.decor.id]; delete G.save.decor[news.decor.id]; }     // the better one goes up in place of what was chosen"),
("  openShop: (stageId) => ui.show('shop'","  // one of the player's own is chosen, and stays\n  hangDecor: (id, version) => { if (hangDecor(G.save, data, id, version)) { keep(null); on.tryDecor(id, version); } },\n  openShop: (stageId) => ui.show('shop'"),
])
ed('src/ui/myshop.js',[
("decorSlots, decorState, levelNumber }","decorSlots, decorState, shownVersion, levelNumber }"),
("    const state = decorState(ctx.getSave(), slot), got = state.version !== null;\n","    const state = decorState(ctx.getSave(), slot), got = state.version !== null, hung = shownVersion(ctx.getSave(), slot);\n"),
("(got ? ` is-v${state.version}` : ' is-waiting'), type: 'button',\n      'aria-label': t`${DECOR_NAMES[slot.id].kind}，${got ? VERSION_NAMES[state.version] + decorName(slot.id, state.version)","(got ? ` is-v${hung}` : ' is-waiting'), type: 'button',\n      'aria-label': t`${DECOR_NAMES[slot.id].kind}，${got ? VERSION_NAMES[hung] + decorName(slot.id, hung)"),
("      picture(slot.id, state.version ?? 0),\n      h('span', { class: 'tk-decor__body' },","      picture(slot.id, hung ?? 0),\n      h('span', { class: 'tk-decor__body' },"),
("h('span', { class: `tk-grade is-v${state.version}` }, VERSION_NAMES[state.version]) : h('span', { class: 'tk-decor__tag' }","h('span', { class: `tk-grade is-v${hung}` }, VERSION_NAMES[hung]) : h('span', { class: 'tk-decor__tag' }"),
("got ? decorName(slot.id, state.version) + ' · ' : null","got ? decorName(slot.id, hung) + ' · ' : null"),
("            picture(s.id, state.version ?? 0), h('span', null, DECOR_NAMES[s.id].kind));","            picture(s.id, shownVersion(save, s) ?? 0), h('span', null, DECOR_NAMES[s.id].kind));"),
("  // The three versions side by side; a tap hangs that one in the window to look at.","  // The three versions side by side. A tap hangs that one in the window: one of the player's own stays there, the others are only to look at."),
("""    const cards = [0, 1, 2].map((version) => {
      const own = state.version === version, reached = state.version !== null && version <= state.version;
      const el = h('button', { class: `tk-version tk-on is-v${version}` + (own ? ' is-own is-shown' : ''), type: 'button', onclick: () => {
        if (shown === version) return;
        shown = version;
        cards.forEach((card, i) => card.classList.toggle('is-shown', i === version));
""","""    let hung = shownVersion(ctx.getSave(), slot);
    const reached = (version) => state.version !== null && version <= state.version;
    const meta = (version) => (version === hung ? h('b', null, t('现在用的')) : reached(version) ? h('b', { class: 'is-free' }, t('换上')) : [glyph('star'), `${VERSION_STARS[version]}`]);
    const cards = [0, 1, 2].map((version) => {
      const el = h('button', { class: `tk-version tk-on is-v${version}` + (version === hung ? ' is-own is-shown' : ''), type: 'button', onclick: () => {
        if (shown === version) return;
        shown = version;
        cards.forEach((card, i) => card.classList.toggle('is-shown', i === version));
        if (reached(version)) {
          hung = version;
          cards.forEach((card, i) => { card.classList.toggle('is-own', i === hung); card.lastElementChild.replaceChildren(...[meta(i)].flat()); });
          this_chip(slot);
          on.hangDecor(slot.id, version);
          note.replaceChildren(...advice(slot, state));
          return;
        }
"""),
("        note.replaceChildren(...(reached ? advice(slot, state) : [t('先看看样子。'), levelRange(slot), whole(t`拿 ${VERSION_STARS[version]} 颗星就换上`)]));","        note.replaceChildren(t('先看看样子。'), levelRange(slot), whole(t`拿 ${VERSION_STARS[version]} 颗星就换上`));"),
("        h('span', { class: 'tk-version__meta' }, own ? h('b', null, t('现在用的')) : [glyph('star'), `${VERSION_STARS[version]}`]));","        h('span', { class: 'tk-version__meta' }, meta(version)));"),
("    shown = state.version;\n","    shown = hung;\n"),
("decor: { [id]: before } };","decor: { [id]: news.decor.hung ?? before } };"),
])
s=open(G+'src/ui/myshop.js').read()
s=s.replace("          this_chip(slot);\n","          chip.replaceWith(chip = picture(slot.id, hung));\n")
s=s.replace("slot ? versionRow(slot) : summary(id, slots)","slot ? versionRow(slot, chips.querySelector('.is-current img')) : summary(id, slots)")
s=s.replace("  function versionRow(slot) {","  function versionRow(slot, chip) {")
s=s.replace("  // The three versions side by side. A tap hangs that one in the window: one of the player's own stays there, the others are only to look at.","  // The three versions side by side. A tap hangs that one in the window: one of the player's own stays there, the\n  // others are only to look at. chip: the picture on the button of this decoration, which follows.")
open(G+'src/ui/myshop.js','w').write(s)
ed('src/ui/myshop.css',[(".tk-version.is-shown {",".tk-version__meta .is-free { background: none; box-shadow: inset 0 0 0 1.5px var(--tk-jade); color: #0E6B4D; }\n.tk-version.is-shown {")])
