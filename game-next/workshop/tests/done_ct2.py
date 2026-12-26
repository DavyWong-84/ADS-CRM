def edit(p,L):
    s=open(p,encoding='utf-8').read()
    for a,b in L:
        assert s.count(a)==1,(p,a[:90],s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
edit('src/ui/skillbar.js',[
 ("let greets = false, livesLeft = null;","let greets = false, livesLeft = null, way = null, walked = null;      // way: the customers of this floor as blocks (美食中心)"),
 ("import { skillIcon, packetIcon, temperIcon, shardIcon, coinIcon, SKILL_COLOURS } from './skillicons.js';","import { skillIcon, packetIcon, temperIcon, shardIcon, coinIcon, SKILL_COLOURS, picture, disc, line, dot, INK } from './skillicons.js';"),
 ("export const SKILL_BAR_H","// who walked away\nconst crossFace = () => picture('tks-cross', disc(24, 24, 19, '#EF4B3A', 2.4) + line('M12.500 16.500L20 20.500M35.500 16.500L28 20.500', INK, 3) + dot(17.500, 23.500, 2.600, INK) + dot(30.500, 23.500, 2.600, INK) + line('M16.500 35Q24 27.500 31.500 35', INK, 3));\nexport const SKILL_BAR_H"),
])
edit('src/ui/plusmenus.js',[("import { t } from '../lang/lang.js';","import { topBar, billScene, redButton, fitted } from './levelpages.js';\nimport { t } from '../lang/lang.js';")])
s=open('src/ui/skillbar.css',encoding='utf-8').read()
a=s.index("/* 美食中心: the floor over the hearts"); b=s.index(".tks-endless {")
s=s[:a]+""".is-court .has-record :is(.tk-money__row, .tk-goal) { display: none; }
/* 美食中心: which floor, its customers as blocks, who walked away */
.tks-way { display: grid; align-content: center; gap: 5px; width: 100%; height: 100%; }
.tks-way > div:first-child { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; font: 900 19px/1 var(--tk-font-display); color: #FFF6E4; white-space: nowrap; }
.tks-way b { color: #FFD94A; }
.tks-way span { font-size: 16px; }
.tks-way__blocks { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 3px; }
.tks-way__blocks i { height: 11px; border-radius: 3.5px; background: #6E629C; box-shadow: inset 0 -2px 0 rgba(20, 10, 40, 0.35); transition: background 0.2s; }
.tks-way__blocks .is-on { background: #FFC832; box-shadow: inset 0 -2px 0 #D98F12; }
.is-court .tk-served__val { display: flex; align-items: center; gap: 5px; }
.tks-cross { width: 29px; height: 29px; }
.tks-gone { font: 900 18px/1 var(--tk-font-display); }
"""+s[b:]
open('src/ui/skillbar.css','w',encoding='utf-8').write(s)
open('src/ui/court.css','w',encoding='utf-8').write("""/* 美食中心 (court.js): the hall in the evening above, the board below. Prefix tkc-. Bar, buttons and bill are those of levelpages.css. */
.tkc.tkc { background: #241C3F; color: #2F1E1A; }
.tkc-in, .tkc-over { display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0; container-type: size; }
.tkc-over { position: absolute; z-index: 5; inset: 0; background: #241C3F; }
.tkc-stamina { display: flex; align-items: center; gap: 3px; min-height: 42px; padding: 0 12px 0 6px; border: 2px solid #7A64BE; border-radius: 21px; background: #1F1742; color: #FFF6E4; --tk-icon: 26px; }
.tkc-stamina .tk-icon { width: 26px; height: 26px; }
.tkc-stamina b { font: 900 17px/1 var(--tk-font-display); }
.tkc-in .tkb-bar { grid-template-columns: minmax(48px, 1fr) auto minmax(104px, 1fr); }

/* ------------------------------------------------------------------ the hall */
.tkc-hall { position: relative; flex: 1 1 0; min-height: 92px; overflow: hidden; background: #6F4BAA; container-type: size; }
.tkc-hall__pic { position: absolute; left: 50%; bottom: min(0px, calc(100cqh - 72cqw)); width: max(100cqw, 131cqh); aspect-ratio: 13 / 10; translate: -50% 0; container-type: inline-size; }
.tkc-hall__pic img { display: block; width: 100%; height: 100%; }
.tkc-hall__pic b { position: absolute; left: 31%; top: 12.6%; display: grid; place-items: center; width: 31.6%; height: 10.6%; color: #FFE9B0; font: 900 min(calc(28cqw / var(--letters)), 6.6cqw)/1 var(--tk-font-display); letter-spacing: 0.03em; text-shadow: 0 0.06em 0 #6B0F0A, 0 0 0.4em rgba(255, 190, 90, 0.6); white-space: nowrap; }
.tkc-hall::after { content: ''; position: absolute; inset: auto 0 0; height: 64px; background: linear-gradient(180deg, rgba(36, 28, 63, 0), rgba(36, 28, 63, 0.8)); pointer-events: none; }
.tkc-info { position: absolute; z-index: 1; right: 10px; top: 9px; width: 34px; height: 34px; border: 2px solid #A48BE0; border-radius: 50%; background: #4A3787; color: #FFF6E4; font: 900 19px/1 var(--tk-font-display); }
.tkc-info::after { content: ''; position: absolute; inset: -8px; }
.tkc-best, .tkc-next { position: absolute; z-index: 1; bottom: 9px; display: flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 12px; border: 2px solid #7A64BE; border-radius: 13px; background: rgba(31, 23, 66, 0.92); color: #FFF6E4; font: 900 15px/1 var(--tk-font-display); }
.tkc-best { left: 10px; }
.tkc-best b, .tkc-next > b { color: #FFD94A; font-size: 18px; }
.tkc-next { right: 10px; padding-right: 54px; }
.tkc-next > img { position: absolute; right: -3px; bottom: -5px; width: 56px; animation: tkc-hop 2.6s ease-in-out infinite; }
.tkc-prize { display: inline-flex; align-items: center; gap: 2px; font-size: 16px; }
.tkc-prize svg { width: 23px; height: 23px; }
.tkc-prize b + * { margin-left: 5px; }
@keyframes tkc-hop { 0%, 70%, 100% { transform: none; } 78% { transform: translateY(-6px) rotate(-5deg); } 86% { transform: none; } 92% { transform: translateY(-2px); } }

/* ------------------------------------------------------------------ the board */
.tkc-board { position: relative; z-index: 1; flex: none; width: 100%; max-width: 560px; margin: 0 auto; padding: 0 10px; }
.tkc-tabs { display: flex; align-items: end; gap: 5px; padding: 8px 6px 0; }
.tkc-tab { min-width: 104px; min-height: 42px; padding: 4px 13px 5px; border: 2px solid #5E4B9C; border-bottom: 0; border-radius: 14px 14px 0 0; background: #30264F; color: #D9CDF4; font: 900 18px/1.2 var(--tk-font-display); white-space: nowrap; }
.tkc-tab.is-on { border-color: #FFF1B5; background: linear-gradient(180deg, #FFE061, #FFC21C); color: #35200F; }
.tkc-count { margin: 0 6px 9px auto; color: #FFF6E4; font: 900 16px/1.2 var(--tk-font-display); white-space: nowrap; }
.tkc-count b { color: #FFD94A; font-size: 23px; }
.tkc-board__in { display: grid; gap: 8px; padding: 10px 9px; border: 2px solid #5E4B9C; border-radius: 6px 16px 16px; background: #2B2150; }
.tkc-slots { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; margin: 0; padding: 0; list-style: none; }
.tkc-slot { min-width: 0; }
.tkc-card { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; width: 100%; padding: 3px 1px 5px; border: 0; border-radius: 12px; background: linear-gradient(180deg, #FFFBF0, #FBEFD6); box-shadow: inset 0 -3px 0 #E4CFA2, 0 2px 0 #140B2A; color: #2F1E1A; container-type: inline-size; }
.tkc-card:active { translate: 0 2px; }
.tkc-card > .tk-icon { width: min(100%, 13cqh, 80px); height: auto; aspect-ratio: 1.12; margin: 0 auto -2px; object-fit: cover; }
.tkc-slot .tkc-card { min-height: 92px; box-shadow: inset 0 0 0 2px #FFC832, inset 0 -4px 0 #E8A213, 0 2px 0 #140B2A; }
.tkc-slot__name, .tkc-dish__name { overflow: hidden; width: 100%; font: 900 min(calc(94cqw / var(--letters, 4)), 15px)/1.35 var(--tk-font-display); text-align: center; white-space: nowrap; }
.tkc-check { position: absolute; right: -3px; top: -4px; display: grid; place-items: center; width: 23px; height: 23px; border: 2px solid #FFFBF0; border-radius: 50%; background: #2FA53F; color: #fff; font-size: 13px; font-style: normal; }
.tkc-slot.is-empty { display: grid; place-items: center; min-height: 92px; border: 2px dashed #7A64BE; border-radius: 12px; color: #A48BE0; }
.tkc-slot.is-empty i { font: 700 30px/1 var(--tk-font-body); }
.tkc-slot.is-deal .tkc-card { justify-content: center; gap: 5px; border: 2px solid #FFF1B5; background: linear-gradient(180deg, #FFDD4F, #FFC21C); box-shadow: inset 0 -4px 0 #DF9A0B, 0 2px 0 #140B2A; color: #35200F; }
.tkc-slot.is-deal .tk-glyph { font-size: 30px; }
/* one venue at a time */
.tkc-stalls { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 5px; }
.tkc-stall { overflow: hidden; min-height: 36px; padding: 0 3px 2px; border: 2px solid #5E4B9C; border-radius: 10px; background: #3A2D68; color: #D9CDF4; font: 900 15px/1.2 var(--tk-font-display); white-space: nowrap; }
.tkc-stall.is-on { border-color: #FFF6E2; background: #FFF6E2; color: #B3241A; }
.tkc-dishes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: repeat(2, auto); gap: 6px; min-height: 176px; margin: 0; padding: 0; list-style: none; }
.tkc-dish { min-height: 85px; }
.tkc-dish.is-taken { background: linear-gradient(180deg, #FFF3C2, #FFE08A); }
.tkc-dish .tkc-check { right: 2px; top: 2px; width: 20px; height: 20px; font-size: 11px; }
/* the menu of the day */
.tkc-strip { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 42px; margin: 0; border-radius: 11px; background: #FFF6E2; font: 900 18px/1 var(--tk-font-display); }
.tkc-strip svg { width: 28px; height: 28px; }
.tkc-strip b { color: #C4271F; }
.tkc-strip.is-done .tk-glyph { padding: 3px; border-radius: 50%; background: #2FA53F; color: #fff; font-size: 20px; }
.is-today .tkc-slots { grid-template-columns: 1fr 1fr; gap: 8px; }
.is-today .tkc-slot .tkc-card { min-height: 128px; box-shadow: inset 0 -3px 0 #E4CFA2, 0 2px 0 #140B2A; opacity: 1; }
.is-today .tkc-card > .tk-icon { width: min(74%, 124px, 15.5cqh); }
.is-today .tkc-slot__name { font-size: min(calc(94cqw / var(--letters, 4)), 20px); }

.tkc-foot { align-items: center; gap: 12px; padding-top: 10px; }
.tkc-foot .tkc-go { flex: 1; }
.tkc-go:disabled { filter: grayscale(0.85) brightness(0.8); }
.tkc-skill { position: relative; flex: none; display: flex; align-items: center; gap: 2px; height: 62px; padding: 0 9px; border: 2px solid #7C63BD; border-radius: 16px; background: #3A2D68; box-shadow: inset 0 -3px 0 #2A1F52; }
.tkc-skill svg.tkx-svg { width: 42px; height: 42px; }
.tkc-skill i { position: absolute; top: -7px; right: -7px; display: grid; place-items: center; width: 24px; height: 24px; border: 2px solid #FFF1B5; border-radius: 50%; background: #FFC21C; color: #35200F; font-size: 13px; }

/* ------------------------------------------------------------------ 楼层奖励 */
.tkc-tower { position: relative; flex: 1 1 0; min-height: 0; overflow: hidden; background: #6F4BAA; container-type: size; }
.tkc-tower__pic { position: absolute; left: 50%; top: 50%; width: max(100cqw, 104cqh); aspect-ratio: 26 / 25; translate: -50% -50%; container-type: inline-size; }
.tkc-tower__pic > img { display: block; width: 100%; height: 100%; }
.tkc-flag { position: absolute; left: 57%; display: flex; align-items: center; gap: 1.6cqw; height: 11cqw; padding: 0 15cqw 0 3.4cqw; border: 2px solid #7A64BE; border-radius: 3.4cqw; background: rgba(31, 23, 66, 0.95); color: #FFF6E4; font: 900 5.4cqw/1 var(--tk-font-display); translate: 0 -50%; white-space: nowrap; box-shadow: 0 3px 8px rgba(20, 8, 40, 0.45); }
.tkc-flag.is-2 { top: 32%; }
.tkc-flag.is-1 { top: 53.5%; }
.tkc-flag.is-0 { top: 75.500%; }
.tkc-flag .tk-glyph { font-size: 5cqw; color: #C7BCE4; }
.tkc-flag__chest { position: absolute; right: -4cqw; bottom: -1.6cqw; width: 18cqw; filter: saturate(0.55) brightness(0.85); }
.tkc-flag.is-now { border-color: #FFE9A0; background: #3B1D5E; box-shadow: 0 0 0 3px rgba(255, 201, 58, 0.55), 0 0 26px 8px rgba(255, 190, 60, 0.5); }
.tkc-flag.is-now b { color: #FFD94A; font-size: 6.2cqw; }
.is-now .tkc-flag__chest { width: 22cqw; filter: none; animation: tkc-open 0.7s cubic-bezier(0.3, 1.6, 0.5, 1) 0.2s both; }
@keyframes tkc-open { 0% { transform: scale(0.75) rotate(-6deg); } 40% { transform: scale(0.8) rotate(7deg); } 100% { transform: none; } }
.tkc-reward { position: relative; z-index: 1; flex: none; width: calc(100% - 24px); max-width: 536px; margin: -18px auto 4px; padding: 12px 14px 15px; border-radius: 18px; background: linear-gradient(180deg, #FFFBF0, #FBEFD6); box-shadow: inset 0 -4px 0 #E4CFA2, 0 4px 14px rgba(10, 4, 30, 0.5); color: #2F1E1A; }
.tkc-reward h3 { display: flex; align-items: center; justify-content: center; gap: 9px; margin: 0; padding-bottom: 9px; border-bottom: 2px solid #E2D0A8; font: 900 23px/1.25 var(--tk-font-display); }
.tkc-reward h3 .tkc-check { position: static; width: 30px; height: 30px; font-size: 17px; }
.tkc-prizes { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); margin: 11px 0 0; padding: 0; list-style: none; }
.tkc-prizes li { display: grid; justify-items: center; gap: 1px; padding: 0 4px; font: 900 18px/1.3 var(--tk-font-display); text-align: center; animation: tkb-pop 0.45s cubic-bezier(0.3, 1.6, 0.5, 1) both; }
.tkc-prizes li + li { border-left: 2px solid #E2D0A8; animation-delay: 0.12s; }
.tkc-prizes li > :first-child { width: 70px; height: 70px; object-fit: contain; }
.tkc-prizes b { font-size: 22px; }

/* ------------------------------------------------------------------ the bill */
.tkc-floors { display: flex; align-items: baseline; justify-content: center; gap: 9px; margin: 0; color: #FFF6E4; font-family: var(--tk-font-display); }
.tkc-floors b { color: #FFD94A; font-size: 52px; font-weight: 900; line-height: 1; text-shadow: 0 3px 0 #8A5A08; }
.tkc-floors small { font-size: 21px; font-weight: 900; }
.tkc-bill .tkb-counts { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.tkc-bill .tkb-counts .tkb-line { padding: 5px 0 0; border: 0; }

/* short phones */
@media (max-height: 760px) {
  .tkc-slot .tkc-card, .tkc-slot.is-empty { min-height: 78px; }
  .tkc-dish { min-height: 70px; }
  .tkc-dishes { min-height: 146px; }
  .tkc-board__in { gap: 6px; padding: 8px; }
  .tkc-tab { min-height: 38px; }
  .tkc-stall { min-height: 33px; }
  .tkc-foot { padding-top: 7px; }
  .tkc-foot .tkc-go { min-height: 58px; }
  .tkc-skill { height: 54px; }
  .tkc-prizes li > :first-child { width: 56px; height: 56px; }
  .is-today .tkc-slot .tkc-card { min-height: 104px; }
}
:lang(th) .tkc-tab { min-width: 88px; padding-inline: 9px; font-size: 15px; }
:lang(th) .tkc-count { font-size: 13px; }
:lang(th) .tkc-stall { font-size: 13px; }
@media (prefers-reduced-motion: reduce) { .tkc * { animation: none !important; } }
""")
