def edit(p,pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
edit('src/ui/heropanel.js',[
("sheetBar(t('头家'), () => closeSheet(), coins(save.coins)),","sheetBar(t('头家'), () => closeSheet(), coins(save.coins), about),"),
(",\n        h('p', { class: 'tkp-attr__line' }, ATTRS[id].line(effect))),","),"),
(", was && h('small', { class: 'tkp-id__was' }, was), h('p', null, line)),",", was && h('small', { class: 'tkp-id__was' }, was)),"),
("{ name, was, line } = hero.character(save);","{ name, was } = hero.character(save);"),
("""    return [
      talentCard(save), totals(save), skills(save),
      h('div', { class: 'tkp-rule' },
        h('p', null, h('i', { class: 'is-own' }), t`自己的点：每升一级得 ${hero.POINTS_PER_LEVEL} 点，过了 ${hero.HALF_FROM} 点效果减半`),
        h('p', null, h('i', { class: 'is-gear' }), t`镬、时装、店里的装饰和看店的员工加的：每样最多 ${hero.GEAR_MAX} 点。一样属性全部加起来，${hero.ATTR_MAX} 点就满`),
        reset)];
  }""","""    return [talentCard(save), totals(save), skills(save), h('div', { class: 'tkp-rule' }, reset)];
  }
  // Behind the 「！」: what each attribute does as he is now, and how the points work.
  function about() {
    const all = hero.attributes(getSave(), data);
    return [
      h('ul', { class: 'tkp-about' }, ATTR_ORDER.map((id) => h('li', null, attrIcon(id), h('b', null, ATTRS[id].name), h('span', null, ATTRS[id].line(all[id].effect))))),
      h('p', null, t`每升一级得 ${hero.POINTS_PER_LEVEL} 点，过了 ${hero.HALF_FROM} 点效果减半。`),
      h('p', null, t`镬、时装、店里的装饰和看店的员工也会加，每样最多 ${hero.GEAR_MAX} 点；一样属性 ${hero.ATTR_MAX} 点就满。`)];
  }"""),
])
edit('src/ui/friends.js',[
("sheetBar(t('熟客'), closeSheet),\n      h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },\n        h('p', { class: 'tks-friends__lead' }, t`","sheetBar(t('熟客'), closeSheet, null, () => h('p', null, t`"),
("就有大红包。`),\n        h('ul', { class: 'tks-friends__list' }","就有大红包。`)),\n      h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col' },\n        h('ul', { class: 'tks-friends__list' }"),
])
edit('src/ui/menus.js',[
("            h('p', { class: 'tk-upgrade__desc' }, upgrade.desc),\n",""),
("sheetBar(t('升级店面'), () => ctx.closeSheet(), coins(save.coins)),","sheetBar(t('升级店面'), () => ctx.closeSheet(), coins(save.coins), about),"),
("          h('p', { class: 'tk-sheet__lead' }, t`赚到的钱会换成金币，拿来给「${data.STAGES[id].name}」添家当。`,\n            // the level in play keeps the counter it started with\n            midLevel && h('b', { class: 'tk-nowrap' }, t('现在买的，下次开档就用得上。'))),\n",""),
("      // A window on the shop itself, where what was bought drops in.","      const about = () => [h('ul', { class: 'tk-about' }, shown.map(({ name, desc }) => h('li', null, h('b', null, name), h('span', null, desc)))), midLevel && h('p', null, t('现在买的，下次开档就用得上。'))];      // the level in play keeps the counter it started with\n      // A window on the shop itself, where what was bought drops in."),
])
edit('src/ui/myshop.js',[
("const words = got === 0 ? [t('每过 3 关，店里就多一样东西。'), t('星星越多，东西越好。')] : [t`「${data.STAGES[stageId].name}」的装饰 ${got}/${slots.length} 样。`, t('点上面的图，看看不同的款式。')];","const words = [t`装饰 ${got}/${slots.length}`];"),
("h('h2', { class: 'tk-bar__title' }, t('我的店')), h('span'","h('h2', { class: 'tk-bar__title' }, t('我的店')), infoButton(() => this.el, t('我的店'), () => h('p', null, t('每过 3 关，店里就多一样东西。'), t('星星越多，东西越好。'))), h('span'"),
])
edit('src/ui/parts.js',[("export function sheetBar(","""/** The 「！」 of a panel or a bar that is not a sheetBar. */
export const infoButton = (host, title, content) => h('button', { class: 'tk-info tk-on', type: 'button', 'aria-label': t`${title}：说明`, onclick: () => infoWindow(typeof host === 'function' ? host() : host, title, content()) }, '!');

export function sheetBar(""")])
edit('src/ui/dailysheet.js',[
("import { button, sheetBar } from './parts.js';","import { button, sheetBar, infoButton } from './parts.js';"),
("        h('p', { class: 'tkd-list__lead' }, left ? t`做好一样：+${TASK_POINTS} 分，头家经验 +${TASK_XP}` : t('全部做好了，头家厉害！')),\n","        !left && h('p', { class: 'tkd-list__lead' }, t('全部做好了，头家厉害！')),\n"),
("        h('h2', { class: 'tk-panel__title' }, t('钻石')),\n        purse,\n        h('p', { class: 'tkd-gemfrom' }, t('每周宝箱、签到第 7 天、新店开张都会送钻石。')),\n","        h('h2', { class: 'tk-panel__title tkd-mail__title' }, t('钻石'), infoButton(gemsEl, t('钻石'), () => h('p', null, t('每周宝箱、签到第 7 天、新店开张都会送钻石。')))),\n        purse,\n"),
])
edit('src/ui/mailsheet.js',[
("import { button, infoWindow } from './parts.js';","import { button, infoButton } from './parts.js';"),
("  const about = () => infoWindow(el, t('邮箱'), h('p',","  const about = () => h('p',"),
("一天最多 ${plus.mail.MAIL.perDay} 点。`));","一天最多 ${plus.mail.MAIL.perDay} 点。`);"),
("h('button', { class: 'tk-info tk-on', type: 'button', 'aria-label': t`${t('邮箱')}：说明`, onclick: about }, '!'))","infoButton(el, t('邮箱'), about))"),
])
edit('src/ui/collection.js',[
("        h('p', null, words(skill.line(info.value) + (info.uses > 1 ? t`每关送 ${info.uses} 次。` : '')))),\n      grow);","        info.uses > 1 && h('p', null, t`每关送 ${info.uses} 次`)),\n      grow);"),
("  const skillsInfo = () => h('p', null,","  const skillsInfo = () => [h('ul', { class: 'tk-about' }, openSkills(getSave(), data).map((id) => h('li', null, h('b', null, SKILLS[id].name), h('span', null, SKILLS[id].line(skillInfo(getSave(), id).value))))), h('p', null,"),
])
s=open('src/ui/collection.js',encoding='utf-8').read(); i=s.index("  const skillsInfo ="); j=s.index("\n",i); line=s[i:j]; assert line.endswith(");"); s=s[:i]+line[:-1]+"];"+s[j:]; open('src/ui/collection.js','w',encoding='utf-8').write(s)
s=open('src/ui/dailysheet.css',encoding='utf-8').read().replace(".tkd-mail .tk-info { color: var(--tk-ink); }",".tkd-mail__title .tk-info { margin-right: -38px; }"); open('src/ui/dailysheet.css','w',encoding='utf-8').write(s)
s=open('src/ui/draw.css',encoding='utf-8').read()+"""
/* lists in the note behind a 「！」 */
.tk-about, .tkp-about { display: grid; margin: 0; padding: 0; list-style: none; }
.tk-about li { padding: 6px 0; border-top: 1px solid rgba(42, 26, 20, 0.16); }
.tk-about b, .tkp-about b { display: block; font-weight: 700; }
.tk-about span { font-size: var(--tk-fs-2); }
.tkp-about li { display: grid; grid-template-columns: 32px 3.2em 1fr; align-items: center; gap: 8px; min-height: 42px; border-top: 1px solid rgba(42, 26, 20, 0.16); --tk-icon: 28px; }
.tk-about li:first-child, .tkp-about li:first-child { border-top: 0; }
"""
open('src/ui/draw.css','w',encoding='utf-8').write(s)
