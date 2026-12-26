import re
def cut(s,a,b,new,inc=False):
    i=s.index(a); j=s.index(b,i); 
    if inc: j+=len(b)
    return s[:i]+new+s[j:]
p='src/ui/staffsheet.js'; s=open(p,encoding='utf-8').read()
s=cut(s,"// 经营:","import { h, glyph }","""// 员工: the staff of the venues that trade (game/staff.js). One sheet with three pages: 看店 (the venues
// and who minds them; whoever is to be chosen or looked at comes up in a window, sorted by grade),
// 派工 (today's errands), 合成 (ten of a grade become one of the next). New ones come from the page of draws.
// Same shape as the other sheets: { el, render(params) }, redrawn by the shell after every change of the save.
""")
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
one("import { staffIcon, stockIcon, crateIcon, staminaIcon,","import { staffIcon, stockIcon, staminaIcon,")
one("const PAGES = ['team', 'errands', 'hire', 'stock'];","const PAGES = ['team', 'errands', 'merge'];")
one("MATERIAL_IDS, CRATE, HIRE, TRAIN, STAFF_NAMES","MERGE, STAFF_NAMES")
one("  let fresh = null;            // what the last purchase brought: { one } (hired or trained) | { gift } (of a crate)","  let fresh = null;            // who came out of the last 合成: { one }")
s=s.replace("onclick: () => turnTo('hire') }","onclick: toDraw }")
one("dot: rules.trainable(save).length > 0 && t('有员工可以进修'), ","")
one("win.all && rules.trainable(getSave()).length ? rules.trainable(getSave()).at(-1) : ","")
one("    const ready = win.all && rules.trainable(save).includes(winGrade);\n","")
s=cut(s,"          win.all && rules.trainable(save).includes(grade)","        }).reverse()),","")
s=s.replace("h('small', null, `×${count}`),\n        }).reverse()),","h('small', null, `×${count}`));\n        }).reverse()),")
i=s.index("        ready && h('div', { class: 'tkm-train' }"); j=s.index("  function trainThree() {"); 
print(repr(s[i-260:j]))
s=s[:i].rstrip().rstrip(',')+"));\n  }\n"+s[j:]
s=cut(s,"  function trainThree() {","  /* ------------------------------------------------------------------- 派工 */","")
s=cut(s,"  /* ------------------------------------------------------------------- 招聘 */","  /* ------------------------------------------------------------------ sheet */","""  /* ------------------------------------------------------------------- 合成 */

  const toDraw = () => { win = null; show('draw', { kind: 'staff' }); };
  // One step: ten of a grade, 燕窝 for the two highest, and who comes out of it.
  function mergeRow({ grade, have, need, nest, times }) {
    const side = (of, line, short) => h('div', { class: 'tkm-step__side', style: { '--grade': GRADE_COLOURS[of] } }, h('span', { class: 'tkm-step__face' }, staffIcon({ grade: of, face: of }), letter(of)), h('b', { class: short ? 'is-short' : '' }, line));
    return h('li', { class: 'tkm-step' + (times ? ' is-ready' : '') },
      side(grade, `${have}/${need}`, have < need),
      nest && [h('i', { class: 'tkm-step__sign' }, '+'), h('div', { class: 'tkm-step__side is-thing' }, h('span', { class: 'tkm-step__face' }, stockIcon('nest')), h('b', { class: nest.have < nest.need ? 'is-short' : '' }, `${nest.have}/${nest.need}`))],
      h('i', { class: 'tkm-step__sign' }, glyph('next')),
      side(grade + 1, GRADES[grade + 1].name),
      h('button', { class: 'tk-btn tk-btn--small tk-btn--yellow tkm-step__go tk-on', type: 'button', disabled: !times, onclick: () => merge(grade) }, t('合成')));
  }
  function merge(grade) {
    const res = on.mergeStaff(grade);
    if (!res.ok) return;
    fresh = { one: res.one };
    sfx(res.one.grade >= 3 ? 'fever' : 'star');
    render();
  }
  function mergePage() {
    const save = getSave(), born = fresh?.one && save.staff.list.includes(fresh.one) && fresh.one;
    return [
      born ? h('ul', { class: 'tkm-list tkm-born' }, card(born, h('i', { class: 'tkm-born__rays' }), 'is-fresh')) : null,
      h('ul', { class: 'tkm-steps' }, rules.mergeState(save).map(mergeRow)),
      h('div', { class: 'tkm-all' }, h('p', null, h('b', null, t`空闲 ${rules.freeStaff(save).length} 位`), h('span', { class: 'tkm-nest' }, stockIcon('nest'), t`燕窝 ${rules.stockOf(save, 'nest')}`)),
        button(t('去招聘'), { variant: 'paper', cls: 'tk-btn--small', onclick: toDraw })),
    ];
  }

  /* --------------------------------------------------------------- what 「！」 says */
  const ABOUT = {
    team: () => [h('p', null, t('员工看店，那间店每小时赚得更多。B 级师傅起还加头家的属性。')),
      h('ul', { class: 'tkm-about' }, GRADES.map(({ income, points }, grade) => h('li', null, letter(grade), h('b', null, gradeName(grade)), h('span', null, `+${percent(income)}` + (points ? t`，属性 +${points}` : ''))))),
      h('p', null, Object.values(PERKS).map(({ name }) => name).join(t('、')) + t('：每位员工有一样专长，点开全部员工就看得到。'))],
    errands: () => h('p', null, t('每件差事一天一次，明天换新的。派出去的员工要到回来才有空。')),
    merge: () => [h('p', null, t`${MERGE.people} 位同一级的空闲员工，合成 1 位高一级的。看店和派工中的不会用到。`), h('p', null, t('升 A 级和 S 级还要燕窝：派工「去燕屋采燕窝」和每周最后一个宝箱才有。'))],
  };

""")
one("  const TABS = { team: t('员工'), errands: t('派工'), hire: t('招聘'), stock: t('建材') };","  const TABS = { team: t('看店'), errands: t('派工'), merge: t('合成') };")
one("const save = getSave(), back = rules.staffWaiting(save, on.now());","const save = getSave(), dots = { errands: rules.staffWaiting(save, on.now()) && t('有人回来了'), merge: rules.mergeable(save).length > 0 && t('可以合成') };")
s=cut(s,"id === 'errands' && back && h(","t('有人回来了') }));","dots[id] && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': dots[id] }));",True)
one("sheetBar(t('经营'), closeSheet, h('div'","sheetBar(t('员工'), closeSheet, h('div'")
one("h('span', null, big(save.coins)))),\n      h('nav', { class: 'tkm-tabs' }","h('span', null, big(save.coins))), ABOUT[page]),\n      h('nav', { class: 'tkm-tabs' }")
one("page === 'errands' ? errandsPage() : page === 'hire' ? hirePage() : stockPage()","page === 'errands' ? errandsPage() : mergePage()")
one("h('h3', { class: 'tkm-head' }, t('今天的差事'), h('small', null, t('每样一天一次，明天换新的'))),","h('h3', { class: 'tkm-head' }, t('今天的差事')),")
open(p,'w',encoding='utf-8').write(s)

p='src/ui/home.js'; s=open(p,encoding='utf-8').read()
i=s.index("  const DOCK = ["); j=s.index("  ];\n",i)+5
s=s[:i]+"""  // Five and no more: what is done every day, the way into the levels in the middle. What belongs together
  // is one button: 后厨 = 技能, 食材, 菜谱 and 背包 (kitchen.js); 抽卡 = 福袋, 员工 and 建材 (drawsheet.js).
  const DOCK = [
    { id: 'hero', icon: () => homeIcon('hero'), label: t('头家'), from: HERO_FROM, open: unlocked(HERO_FROM), dot: (save) => (heroRules.freePoints(save) > 0 ? t('有点数可以加') : heroRules.gearReady(save) && t('有东西可以升级')), go: () => show('hero') },
    { id: 'staff', icon: manageIcon, label: t('员工'), when: t('30 关后开'), from: null, open: (save) => Object.keys(save.shops).length > 0, closed: () => t`${data.STAGES[stageIds[0]].name}${plus.balance.LEVELS_IN_VENUE} 关都过了，就能请员工`, dot: (save) => (plus.staff.staffWaiting(save, on.now()) ? t('有人回来了') : plus.staff.mergeable(save).length > 0 && t('可以合成')), go: () => show('staff') },
    { id: 'map', icon: () => homeIcon('map'), label: t('闯关'), from: null, open: () => true, dot: () => false, go: () => on.toMap() },
    { id: 'kitchen', icon: () => homeIcon('album'), label: t('后厨'), from: powers.SKILLS.freeze.from, open: unlocked(powers.SKILLS.freeze.from), dot: (save) => kitReady(save) && t('有东西可以升级'), go: () => show('album') },
    { id: 'draw', icon: bagIcon, label: t('抽卡'), from: powers.BAG.from, open: (save) => collection.bagOpen(save, data), dot: (save) => daily.openingState(save, data, on.now()).ready && t('今天的免费福袋还没抽'), go: () => show('draw') },
  ];
"""+s[j:]
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
one("  const enter = ({ open, from, label, go }) => {","  const enter = ({ open, from, label, closed, go }) => {")
one("    toast(t`「${label}」第 ${numberOf(from)} 关起开放`);","    toast(closed ? closed() : t`「${label}」第 ${numberOf(from)} 关起开放`);")
one("when = !isOpenNow && t`第 ${numberOf(from)} 关开`;","when = !isOpenNow && (entry.when ?? t`第 ${numberOf(from)} 关开`);")
one("side = h('nav', { class: 'tkh-side', 'aria-label': t('店里') })","left = h('nav', { class: 'tkh-side is-left', 'aria-label': t('活动') }), right = h('nav', { class: 'tkh-side is-right', 'aria-label': t('店里') })")
one("h('div', { class: 'tkh-street' }, town, side)","h('div', { class: 'tkh-street' }, town, left, right)")
one("    placeSide(from, to, width);\n","    for (const column of [left, right]) column.style.top = `${from + 8}px`;\n")
s=cut(s,"  // The small buttons stand at the edge where they hide least","  /* --------------------------------------------------------------------- home */","")
one("  const sideButton = (icon, label, go) => h('button', { class: 'tkh-side__one tk-on', type: 'button', onclick: go }, h('span', null, icon), h('b', null, label));",
"  const sideButton = (icon, label, go, dot = false) => h('button', { class: 'tkh-side__one tk-on', type: 'button', onclick: go }, h('span', null, icon), h('b', null, label), dot && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': dot }));")
i=s.index("      side.replaceChildren("); j=s.index(" : []));\n",i)+len(" : []));\n")
s=s[:i]+"""      // at the left what goes on today, at the right the house itself
      const opened = daily.openingState(save, data, on.now()), letters = plus.mail.mailState(save, data, on.now()).letters.length;
      left.replaceChildren(...(begun ? [
        daily.dailyOpen(save, data) && sideButton(homeIcon('daily'), t('每日'), () => show('daily'), daily.dailyWaiting(save, data, on.now()) && t('有礼物可以拿')),
        opened.open && sideButton(packPicture(), t('开张礼'), () => show('daily', { tab: 'gift' }), opened.ready && t('今天的免费福袋还没抽')),
        daily.dailyOpen(save, data) && sideButton(mailIcon(), t('邮箱'), () => show('mail'), letters > 0 && t('有信')),
      ].filter(Boolean) : []));
      right.replaceChildren(...(begun ? [
        sideButton(homeIcon('shop'), t('我的店'), () => show('myshop')),
        collection.regularsOpen(save, data) && sideButton(homeIcon('friends'), t('熟客'), () => show('friends')),
      ].filter(Boolean) : []));
"""+s[j:]
one("DOCK.filter(({ hidden }) => !hidden?.(save)).map(dockButton)","DOCK.map(dockButton)")
one("staffIcon, stockIcon, manageIcon, gemIcon, packPicture,","staffIcon, stockIcon, manageIcon, gemIcon, packPicture, mailIcon,")
one("const ROAD_FROM = 'hawker-11';         // the level from which on the road of fifteen venues is offered here\n","")
one("show('staff', { tab: 'stock' })","show('draw', { kind: 'stock' })")
open(p,'w',encoding='utf-8').write(s)
