p='src/ui/home.js'; s=open(p,encoding='utf-8').read()
def sub(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]); s=s.replace(a,b)
sub("import { COURT_SHOWN } from '../upcoming.js';","import { BRIGHT, COURT_SHOWN } from '../upcoming.js';\nimport { redButton, fitted } from './levelpages.js';")
sub("import { personPicture, big,","import { personPicture, facePicture, clay, big,")
sub("/** @param {object} ctx as for createMenus","// in the evening look the buttons carry little clay things (assets/ui)\nconst art = (name, drawn) => (BRIGHT ? clay(name) : drawn());\n\n/** @param {object} ctx as for createMenus")
sub("icon: () => homeIcon('hero'), label","icon: () => art('hat', () => homeIcon('hero')), label")
sub("icon: manageIcon, label","icon: () => art('staff', manageIcon), label")
sub("icon: () => homeIcon('map'), label","icon: () => art('map', () => homeIcon('map')), label")
sub("icon: () => homeIcon('album'), label","icon: () => art('kitchen', () => homeIcon('album')), label")
sub("icon: bagIcon, label","icon: () => art('cards', bagIcon), label")
sub("sideButton(homeIcon('daily')","sideButton(art('daily', () => homeIcon('daily'))")
sub("sideButton(presentIcon()","sideButton(art('gift', presentIcon)")
sub("sideButton(mailIcon()","sideButton(art('mail', mailIcon)")
sub("sideButton(courtIcon()","sideButton(art('court', courtIcon)")
sub("sideButton(homeIcon('shop')","sideButton(art('shop', () => homeIcon('shop'))")
sub("sideButton(homeIcon('friends')","sideButton(art('friends', () => homeIcon('friends'))")
sub("sideButton(passIcon()","sideButton(art('pass', passIcon)")
sub("sideButton(cashIcon()","sideButton(art('cash', cashIcon)")
sub("""        : open ? [h('b', null, stage.name), h('span', { class: 'tkh-plate__done' }, bar(have, stage.levels.length), `""","""        : open ? [h('b', null, stage.name), h('span', { class: 'tkh-plate__done' }, !BRIGHT && bar(have, stage.levels.length), `""")
sub(""": [glyph('lock'), h('b', null, t('未开张'))]));""",""": [glyph('lock'), h('b', null, BRIGHT ? stage.name : t('未开张'))]));
      here.hidden = !(BRIGHT && !shop && stageId === currentId);
      if (!here.hidden) here.replaceChildren(h('img', { src: facePicture(heroRules.figureOf(getSave()) ?? 'chen'), alt: '', draggable: 'false' }));""")
sub("const plate = h('span', { class: 'tkh-plate' });","const plate = h('span', { class: 'tkh-plate' }), here = h('i', { class: 'tkh-here', hidden: true });      // here: the 头家's face over the shop they work on")
sub("}, pic, life, plate);","}, pic, life, here, plate);")
sub("return { stageId, el, pic, plate, till,","return { stageId, el, pic, plate, here, till,")
sub("for (const { plan, el, plate, till } of lots) {","for (const { plan, el, plate, here } of lots) {")
sub("      px(plate, { left: (plan.name[0]","      px(here, { left: (plan.top[0] - left) * k, top: (plan.top[1] - up) * k });\n      px(plate, { left: (plan.name[0]")
sub("h('img', { src: personPicture(heroRules.figureOf(getSave()), heroRules.wornLook(getSave(), 'outfit')), alt: '', draggable: 'false' }) : homeIcon('hero'))","h('img', { src: BRIGHT ? facePicture(heroRules.figureOf(getSave())) : personPicture(heroRules.figureOf(getSave()), heroRules.wornLook(getSave(), 'outfit')), alt: '', draggable: 'false' }) : homeIcon('hero'))")
sub("price = h('span', { class: 'tkh-play__price' }, staminaIcon(),","price = h('span', { class: 'tkh-play__price' }, art('bolt', staminaIcon),")
sub("      staminaIcon(), h('span', { class: 'tkh-stamina__text' }","      art('bolt', staminaIcon), h('span', { class: 'tkh-stamina__text' }")
sub("    gemIcon(), h('b', null, big(getSave().gems)));","    art('gem', gemIcon), h('b', null, big(getSave().gems)));")
sub("h('div', { class: 'tkh-purse' }, coinIcon(), text)","h('div', { class: 'tkh-purse' }, art('coin', coinIcon), text)")
sub("    return h('button', { class: 'tkh-play tk-on', type: 'button', onclick: () => show('intro', { level }) },","""    if (BRIGHT) {
      const words = level.endless ? `${level.name} · ${stage.name}` : t`第 ${levelNumber(data, stageId, index)} 关` + ' · ' + level.name, go = redButton(words, () => show('intro', { level }), price);
      go.classList.add('tkh-go');
      go.firstElementChild.style.setProperty('--letters', fitted(words)['--letters']);
      return go;
    }
    return h('button', { class: 'tkh-play tk-on', type: 'button', onclick: () => show('intro', { level }) },""")
sub("h('section', { class: 'tk-screen tkh-home', hidden: true }","h('section', { class: 'tk-screen tkh-home' + (BRIGHT ? ' is-dusk' : ''), hidden: true }")
open(p,'w',encoding='utf-8').write(s)
p='src/ui/lifeparts.js'; s=open(p,encoding='utf-8').read()
sub("/** One of the four (game/hero.js CHARACTERS)","/** The same people as clay figures: standing on their platform, and head and shoulders. */\nexport const standPicture = (who) => `assets/who/${who}.webp`;\nexport const facePicture = (who) => `assets/who/${who}-face.webp`;\n/** A little clay thing for a button (assets/ui). */\nexport const clay = (name) => h('img', { class: 'tk-icon tkl-clay', src: `assets/ui/${name}.webp`, alt: '', draggable: 'false' });\n/** One of the four (game/hero.js CHARACTERS)")
open(p,'w',encoding='utf-8').write(s)
p='src/plus.js'; s=open(p,encoding='utf-8').read(); sub("'./ui/home.css', './ui/who.css',","'./ui/home.css', './ui/who.css', './ui/dusk.css',"); open(p,'w',encoding='utf-8').write(s)
