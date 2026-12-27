import re,glob
def sub(path, pairs):
    s=open(path,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1, (path, s.count(a), a[:90])
        s=s.replace(a,b)
    open(path,'w',encoding='utf-8').write(s)
# drawsheet fixes
sub('src/ui/drawsheet.js',[("import { levelNumber } from '../game/growth.js';\nimport { stageOpen } from '../game/save.js';","import { levelNumber, stageOpen } from '../game/growth.js';")])
s=open('src/ui/drawsheet.js',encoding='utf-8').read(); s=s.replace("plus.balance.LEVELS_IN_VENUE ?? 30","plus.balance.LEVELS_IN_VENUE").replace("import { skillIcon, shardIcon","import { shardIcon"); open('src/ui/drawsheet.js','w',encoding='utf-8').write(s)
# collection.js: what only the bags used
s=open('src/ui/collection.js',encoding='utf-8').read()
for a,b in [
 ("import { h, glyph, rm, iconNode, prefersLessMotion, shake } from './dom.js';\nimport { button, coins, sheetBar } from './parts.js';","import { h, glyph, rm, prefersLessMotion } from './dom.js';\nimport { button, sheetBar } from './parts.js';"),
 ("import { ingredientIcon, ingredientName, nameTag, dishIcon, plainDish } from './dishes.js';","import { ingredientIcon, ingredientName, nameTag, dishIcon, plainDish } from './dishes.js';\nimport { kitchenTabs, KITCHEN } from './kitchen.js';"),
 ("import { skillIcon, shardIcon, bagIcon, bagPicture, lookIcon, coinIcon, SKILL_COLOURS } from './skillicons.js';\nimport { pieceIcon } from './lifeicons.js';\nimport { kindText, longTime, everySecond } from './lifeparts.js';\n","import { skillIcon, shardIcon, SKILL_COLOURS } from './skillicons.js';\n"),
 ("LOOK_SLOTS, RARITY_NAMES, WHOLE_PIECES, BAG, FREE_USES }","LOOK_SLOTS, RARITY_NAMES, FREE_USES }"),
 ("import { bagOpen, bagSize, bagCost, craftOpen,","import { craftOpen,"),
 ("import { ATTRS, gearState } from '../game/hero.js';\nimport { bagsLeft, secondsToMidnight, openingState, OPENING, dayOf } from '../game/daily.js';\n",""),
 ("""// The opening of a bag, in ms after the tap. The last card of five has turned at 2.2 s.
const BURST_AT = 560;            // the bag bursts, the cards fly out face down
const FIRST_CARD_AT = 900;
const CARD_EVERY = 240;
const CARD_TURN = 320;           // extras.css, .tkx-gift__turn
""",""),
]:
    assert s.count(a)==1,a[:80]; s=s.replace(a,b)
a=s.index("  function lookPicture(id) {"); b=s.index("  /** An ingredient's picture in the frame of its grade"); s=s[:a]+s[b:]
a=s.index("  function albumTabs(save) {"); b=s.index("  /* ----------------------------------------------------------------- 技能 */"); s=s[:a]+s[b:]
# 技能 and 食材 without their leads; the words wait behind the 「！」
s=s.replace("""  const skillsPage = (save) => [
    h('p', { class: 'tk-sheet__lead' }, words(""","""  const skillsInfo = () => h('p', null, words(""")
i=s.index("  const skillsInfo"); j=s.index("\n",s.index("words(",i)); line=s[i:j]; print(line[-120:])
open('src/ui/collection.js','w',encoding='utf-8').write(s)
