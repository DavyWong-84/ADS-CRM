import re,glob
SIZE={10:1,11:1,11.5:1,12:1,12.5:1,13:2,14:2,14.5:3,15:3,16:3,17:4,18:4,19:4,20:5,21:5,22:5,23:5,24:5,26:6,27:6,28:6,30:6,32:6,34:6}
sign=0
for p in sorted(glob.glob('src/ui/*.css')):
    s=open(p,encoding='utf-8').read()
    out=[]
    for line in s.split('\n'):
        if 'var(--tk-fs-sign)' in line or 'title__sign' in line: 
            line=line.replace('var(--tk-font-display)','var(--tk-font-sign)'); sign+=1; out.append(line); continue
        def f(m):
            v=float(m.group(2)); k=SIZE.get(v)
            return m.group(1)+(f'var(--tk-fs-{k})' if k else m.group(2)+'px')
        line=re.sub(r'(font: [0-9]+ |font-size: )([0-9.]+)px',f,line)
        line=re.sub(r'font: 400 ([^;]*?)var\(--tk-font-display\)',r'font: 700 \1var(--tk-font-display)',line)
        out.append(line)
    open(p,'w',encoding='utf-8').write('\n'.join(out))
print('sign lines',sign)
p='src/ui/ui.css'; s=open(p,encoding='utf-8').read()
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
one("  --tk-font-display: 'ZCOOL KuaiLe', 'Noto Sans SC',","  --tk-font-sign: 'ZCOOL KuaiLe', 'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'WenQuanYi Zen Hei', sans-serif;      /* signboards only */\n  --tk-font-display: 'Noto Sans SC',")
one("  --tk-font-display: 'Itim', 'ZCOOL KuaiLe', 'Noto Sans Thai',","  --tk-font-sign: 'Itim', 'ZCOOL KuaiLe', 'Noto Sans Thai', 'Thonburi', 'Leelawadee UI', sans-serif;\n  --tk-font-display: 'Noto Sans Thai',")
for a,b in [("--tk-fs-4: 19px;","--tk-fs-4: 17px;"),("--tk-fs-5: 24px;","--tk-fs-5: 20px;"),("--tk-fs-6: 32px;","--tk-fs-6: 26px;")]: one(a,b)
s+="""
/* a row of tabs under the title of a page */
.tk-tabs { display: flex; flex: none; gap: 6px; width: 100%; max-width: 560px; margin: 0 auto; padding: 2px 12px 8px; }
.tk-tab { position: relative; flex: 1 1 0; min-width: 0; min-height: 44px; padding: 4px 2px; border: 2px solid rgba(255, 244, 220, 0.3); border-radius: 10px; background: rgba(255, 244, 220, 0.08); color: var(--tk-paper); font: 700 var(--tk-fs-3)/1.2 var(--tk-font-display); }
.tk-tab.is-current { border-color: var(--tk-yellow); background: rgba(255, 200, 50, 0.16); color: var(--tk-yellow); }
.tk-tab .tk-btn__dot { position: absolute; top: -4px; right: -4px; }
"""
open(p,'w',encoding='utf-8').write(s)
p='src/ui/skillicons.js'; s=open(p,encoding='utf-8').read(); s=s.replace("font-family: var(--tk-font-display)","font-family: var(--tk-font-sign)"); open(p,'w',encoding='utf-8').write(s)
# icons
p='src/ui/lifeicons.js'; s=open(p,encoding='utf-8').read()
one("""    + line('M25 15H33M25 21H31M25 27H33M25 15V27', '#5BE0E6', 2.8, 'stroke-linecap="round"') + line('M17 34V42M31 34V42', INK, 2.4),
};""","""    + line('M25 15H33M25 21H31M25 27H33M25 15V27', '#5BE0E6', 2.8, 'stroke-linecap="round"') + line('M17 34V42M31 34V42', INK, 2.4),
  // 燕窝: a pale nest of threads in a blue bowl
  nest: () => shape('M9 23C9 13.500 15.500 8 24 8S39 13.500 39 23Z', '#FFF4DC', 2.4) + line('M13 20C17 12.500 23 11.500 28 13M16 22C20 15.500 28 14.500 35 19.500M22 22C26 18.500 31 18.500 35.500 22.500', '#D8B878', 1.9, 'stroke-linecap="round"')
    + shape('M4.500 22.500H43.500C43.500 33 36.500 39.500 24 39.500S4.500 33 4.500 22.500Z', '#3C73C8', 2.4) + flat('M7.500 25H40.500C40.200 26.700 39.700 28.200 39 29.500H9C8.300 28.200 7.800 26.700 7.500 25Z', '#7FAEEE') + shape('M16.500 39H31.500V43.500H16.500Z', '#26508F', 2.2),
};""")
one("/** 食材卡: two cards","""/** 邮箱: a red post box on its foot */
export const mailIcon = () => picture('tkl-svg', shape('M20.500 32H27.500V44H20.500Z', '#8A5A2C', 2.2) + shape('M5 33V18C5 11.500 9.500 8 15 8H33C38.500 8 43 11.500 43 18V33Z', RED, 2.4) + shape('M5 33V18C5 11.500 9.500 8 15 8S25 11.500 25 18V33Z', '#F4685F', 2.4)
  + line('M10.500 20H19.500', INK, 3) + shape('M33 21V12.500H40V17H35.500', GOLD, 2));
/** 开张礼: a red present with a yellow ribbon */
export const presentIcon = () => picture('tkl-svg', shape('M7 22H41V43H7Z', RED, 2.4) + shape('M4 14H44V23H4Z', '#F4685F', 2.4) + shape('M20 14H28V43H20Z', GOLD, 2.2) + shape('M24 14C16 14 11.500 11 13 7S21.500 5.500 24 14C26.500 5.500 33.500 3 35 7S32 14 24 14Z', GOLD, 2.3));
/** 食材卡: two cards""")
open(p,'w',encoding='utf-8').write(s)
p='src/ui/home.js'; s=open(p,encoding='utf-8').read()
one("packPicture, mailIcon,","presentIcon, mailIcon,"); one("sideButton(packPicture(), t('开张礼')","sideButton(presentIcon(), t('开张礼')"); open(p,'w',encoding='utf-8').write(s)
p='src/ui/home.css'; s=open(p,encoding='utf-8').read()
one(".tkh-side.is-row { flex-direction: row; }",".tkh-side { gap: 8px; }\n.tkh-side.is-left { left: 6px; }\n.tkh-side.is-right { right: 6px; }\n.tkh-side__one { position: relative; }\n.tkh-side__one .tk-btn__dot { top: -3px; right: 2px; }")
open(p,'w',encoding='utf-8').write(s)
p='src/ui/staff.css'; s=open(p,encoding='utf-8').read()
one("grid-template-columns: repeat(4, 1fr); gap: 6px; padding: 2px 12px 8px;","grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 2px 12px 8px;")
s+="""
/* 合成: one step in a row */
.tkm-steps { display: grid; gap: 9px; margin: 0; padding: 0; list-style: none; }
.tkm-step { display: flex; align-items: center; gap: 7px; min-height: 84px; padding: 8px 10px 8px 12px; border-radius: var(--tk-r-paper); background: var(--tk-paper); box-shadow: 0 4px 0 var(--tk-paper-edge); color: var(--tk-ink); }
.tkm-step.is-ready { box-shadow: 0 4px 0 var(--tk-paper-edge), 0 0 0 3px var(--tk-yellow); }
.tkm-step__side { display: grid; justify-items: center; gap: 2px; flex: 0 0 56px; }
.tkm-step__side b { font: 700 var(--tk-fs-3)/1.25 var(--tk-font-body); white-space: nowrap; font-variant-numeric: tabular-nums; }
.tkm-step__side b.is-short { color: var(--tk-red); }
.tkm-step__face { position: relative; display: grid; place-items: center; width: 48px; height: 48px; border: 2px solid var(--tk-ink); border-radius: 50%; background: color-mix(in srgb, var(--grade) 45%, #fff); --tk-icon: 40px; }
.tkm-step__face .tkm-letter { position: absolute; top: -6px; right: -7px; }
.tkm-step__side.is-thing .tkm-step__face { background: none; border-color: transparent; --tk-icon: 46px; }
.tkm-step__sign { font: 700 var(--tk-fs-5)/1 var(--tk-font-body); font-style: normal; opacity: 0.7; }
.tkm-step__go { margin-left: auto; flex: none; min-width: 66px; }
.tkm-nest { display: inline-flex; align-items: center; gap: 4px; --tk-icon: 22px; }
.tkm-born { position: relative; }
.tkm-born .tkm-one { animation: tkd3-win 0.6s ease-out both; }
.tkm-about { display: grid; margin: 0; padding: 0; list-style: none; }
.tkm-about li { display: grid; grid-template-columns: 30px 1fr auto; align-items: center; gap: 8px; min-height: 36px; border-top: 1px solid rgba(42, 26, 20, 0.16); }
"""
s=s.replace(".tkm-born .tkm-one { animation: tkd3-win","@keyframes tkm-born { 0% { scale: 0.7; opacity: 0; } 55% { scale: 1.07; opacity: 1; } 100% { scale: 1; } }\n.tkm-born .tkm-one { animation: tkm-born")
open(p,'w',encoding='utf-8').write(s)
p='src/ui/staffsheet.js'; s=open(p,encoding='utf-8').read(); one("card(born, h('i', { class: 'tkm-born__rays' }), 'is-fresh')","card(born, null, 'is-fresh')"); open(p,'w',encoding='utf-8').write(s)
p='src/ui/dailysheet.css'; s=open(p,encoding='utf-8').read()
s+="""
/* 邮箱 */
.tkd-mail__title { display: flex; align-items: center; justify-content: center; }
.tkd-mail .tk-info { color: var(--tk-ink); }
.tkd-mail__much { font: 700 var(--tk-fs-5)/1 var(--tk-font-body); color: var(--tk-jade-dark, #14724F); }
.tkd-mail__none { display: grid; justify-items: center; gap: 6px; margin: 10px 0; --tk-icon: 74px; }
.tkd-mail__over { display: flex; align-items: center; justify-content: center; gap: 5px; margin: 0; font-size: var(--tk-fs-2); --tk-icon: 20px; }
"""
open(p,'w',encoding='utf-8').write(s)
p='src/ui/menus.js'; s=open(p,encoding='utf-8').read()
one("...ctx.plus.createStaff(ctx), tryout","...ctx.plus.createStaff(ctx), ...ctx.plus.createDraw(ctx), ...ctx.plus.createMail(ctx), tryout")
one("import { createMyShop } from './myshop.js';","import { createMyShop } from './myshop.js';\nimport { kitchenTabs } from './kitchen.js';")
open(p,'w',encoding='utf-8').write(s)
p='src/ui/dailysheet.js'; s=open(p,encoding='utf-8').read()
one("import { staminaIcon, chestIcon, homeIcon, gemIcon, pieceIcon } from","import { staminaIcon, chestIcon, homeIcon, gemIcon, pieceIcon, stockIcon } from")
i=s.index("  const daily = {\n    el: dailyEl,\n    render() {"); s=s[:i]+s[i:].replace("render() {\n      if (dailyEl.hidden) {","render(params) {\n      if (dailyEl.hidden) {",1)
one("!rules.dailyOpen(getSave(), data) ? 'gift' : 'tasks';","!rules.dailyOpen(getSave(), data) || params?.tab === 'gift' ? 'gift' : 'tasks';")
open(p,'w',encoding='utf-8').write(s)
