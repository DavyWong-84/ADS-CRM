# Plan A – from the famous games

Pictures: `all-1.jpg`, `all-2.jpg`, `all-3.jpg` (18 pages), `before-after-1.jpg`, `before-after-2.jpg` (8 pages next to today's). One `.html` + `.png` (412×860, ×2) per page; colours, sizes and parts all sit in `a.css`.

## 1. The idea
1. **One thing in the middle.** The home shows only the shop he is cooking in now, his 头家 beside it, the next four steps of the road and one red button. Shops that earn, and the two side modes, are small buildings below, each with a name and what is waiting in it.
2. **Up: the places. Down: what you own.** Staff, 头家 and kitchen share the "equipment page" every capsule/roguelite hit uses: slots on top, small cells sorted by grade below, tap one → a window from the bottom. Nobody has to learn a second page.
3. **A picture stays only if it is a button, a person or a thing you get.** All scene pictures over pages go away. So text can stay readable while everything else halves.

## 2. What the famous games do
What I could check: web search excerpts only. Store pages, UI libraries and the articles themselves were blocked here, so **the screen descriptions are from my own knowledge of these games, not measured from screenshots**; linked lines are what the search showed.

| Game (played alone) | What stands in the middle / what we take |
|---|---|
| **Archero 2** | Home = one chapter picture, name, start button; five tabs below. Gear = figure with slots left/right, grid below. → home, 头家. Its predecessor's gear page is praised as [easy to understand, with little text on the fuse screen](https://gamedeveloper.com/design/finding-the-fun-archero-part-2---progression); Archero 2 itself is criticised for a [home screen cluttered with notifications](https://www.androidauthority.com/archero-2-3517511/) → max. 3 icons a side |
| **Survivor.io** | [Merge: same grade + same thing → next grade](https://www.appgamer.com/survivorio/what-does-merging-equipment-do), one result on top, material slots, own things below. → 升阶 |
| **Capybara Go!** | One small scene, one button to go on ([review](https://m-s-y.com/en/app/review/capybara-go/)); cream panels, small dense cells. → light look |
| **Royal Match** | [A single home screen as the only starting point](https://www.deconstructoroffun.com/blog/2021/3/21/royal-match-the-new-king-from-turkey), [everything is moved on by the one Play button](https://thisweekinliveops.substack.com/p/5-simple-ux-lessons-from-royal-match). Level start = a small window over the home: goal, boosters, play. → 开档前 |
| **Gossip Harbor / Travel Town** | What a customer wants = a small picture beside the face, no words. [UI clarity, not amount of content, is what limits such a game](https://www.pocketgamer.biz/how-gossip-harbor-builds-live-ops-from-day-one). → order slips |
| **Eatventure** | The middle is your own working shop; [tap a station → bar + price](https://www.levelwinner.com/eatventure-beginners-guide-tips-tricks-strategies/). → shop window, 厨具 |
| **My Perfect Hotel / Burger Please!** | An empty place is marked on the floor; you see at once what is missing. [Never overwhelming](https://martinjurasek.substack.com/p/900-seconds-with-my-perfect-hotel). → the dashed 「+」 |
| **Cooking Madness / Cooking Fever** | [Goals shown before the level, so you can pick boosts](https://www.levelwinner.com/cooking-madness-tips-cheats-strategy-guide-become-master-chef/); upgrades = list with steps and price. → 开档前, 厨具 |
| **Good Pizza, Great Pizza** | Guest's face large, thin status line on top. → faces are visible again when cooking |
| **Legend of Mushroom** | Like his own first screenshot: scene above, dense useful cells below, five entries. [Ultra-simple gear loop](https://deconstructoroffun.com/blog/2024/4/15/the-magic-of-legend-of-mushroom). → home |
| **Balatro** (paid) | One big number, the rest quiet; [perfectly legible though dense](https://www.engadget.com/gaming/balatro-is-an-almost-perfect-mobile-port-163050971.html), yet some players find it too small → nothing under 11 px. → bill |
| **BALL x PIT** ([iPhone Game of the Year 2026](https://gamesbeat.com/ball-x-pit-wins-iphone-game-of-the-year-at-the-2026-app-store-awards/)) | [After every level you are back in the town, and what you build there makes you stronger](https://m-s-y.com/en/app/review/ball-x-pit/). → buildings = functions |

Trend 2026: casual games get [cleaner, brighter, quicker to read](https://www.speakrj.com/games-ui-trends-in-2026-why-minimalism-is-becoming-the-new-standard/) (weak source).

**What stands in the middle, and why is it understood?** One object, never a map: "here you go on now". It works because name, progress and button touch the object, and nothing else in the middle asks for a tap. Our town map had four shops, two building sites, two stamps, confetti and eight brown boxes of equal weight – so nobody could say what it was for.

## 3. Size system (px at 412 wide)
| | now | new | area |
|---|---|---|---|
| page title | 25–32 | **17** bold, left | 28–46 % |
| section title | 18–22 | **14** bold | 40–60 % |
| name in focus (window) | 20–35 | **15–17** | |
| body, names, buttons | 15–19 | **13** (names 13 bold) | |
| small text | 12–15 | **11** (Thai 12) | |
| the one big number of a page | 35–52 | **22–26**, only bill and daily | |
| main button | 388–392×64–72 | **200–212×44**, text 16 | 33–35 % |
| second button beside it | 133×66 | **96–110×44**, text 14 | 50 % |
| small button in a row | 78×44, 124×64 | **30 high**, 52–84 wide | 18–66 % |
| tabs | 48 high, whole width | **34 high, 236 (two) / 272 (three)** | 44–54 % |
| list row | 60–118 | **44 one line, 52–54 two lines** | 50–85 % ¹ |
| draw row | 388×265 | **388×127** | 48 % |
| staff cell | row 384×74 | **62×62** | 14 % |
| icon in a row / slot / bottom bar | 40–60 | **28 / 40 / 28** | |
| side icon | 58×62 box | **36, no box**, label 11 | 36 % |
| road plate | 140×93 | **52×30**, now 66×38 | 12–19 % |
| top bar | 56–62 | **44**, no band | |
| bottom bar | 84 | **60** | 71 % ¹ |
| order slip (2 dishes) | ~130×150 | **112×88** | 50 % |
| cooking top bar | ~70 | **34 + 7** | |
| gaps | 12–24 | **6 / 8 / 12**, page edge 12 | |
| corners | 14–20 | **8 chip, 12 card, 14 button, 20 window** | |

¹ Rows and the bottom bar cannot halve: a finger needs them. Apple asks for [44](https://developer.apple.com/design/tips), Google [48 with 8 between](https://support.google.com/accessibility/android/answer/7101858).
- **Touch**: at least 40×40; 26–34 px high buttons get invisible room around them (whole row height).
- **Pictures**: home building ≤ 25 % of the page (today: all of it); side modes ≤ 5 %; all other pages 0 % scenery. Exceptions: cooking and the road, because there the picture *is* the game.
- **One red button per page**, always at the same height above the bottom bar. Gold = costs or brings coins. White = the rest. Green = chosen / better. Grey–green–blue–purple–gold = D C B A S, nowhere else.
- **Colours**: pale tile `#E9F2ED`, white cards, ink `#22312C`, red `#E8442F`, gold `#FFC942`, jade `#16907A` – taken from the red-white awnings and green tiles of our own stalls. One font. Titles no longer yellow on purple.

## 4. Every page
Bottom bar everywhere on the five main pages: **头家 · 员工 · 开店 · 厨房 · 抽卡**; other pages have a back arrow. "＝" = has a mock-up.

| Today | For what (a child's sentence) | Goes away / moves | New, top to bottom | Seen first → main button |
|---|---|---|---|---|
| 标题 | Start the game. | Second picture layer, `大炒·3-18` line; language + sound into 设置 (language stays on the very first start) | Sign 240 wide, stall, button | sign → **开档** 212×44 |
| 选头家 | Who am I? | Radar chart, large name, blurred street | 4 faces 64 in a row; figure 160 high; name 17, one line "手艺最高", five numbers in one row | figure → **就选陈叔** |
| 主页 ＝ | Cook on, and fetch my money. | Town map, stamps, confetti, brown boxes, 我的店 icon (= tap the building), `17/30` (never show how many) | 44 bar; left 每日 开张礼 邮箱, right 熟客 会员卡 背包; **shop now** 292; road strip 5 steps (tap → road); button; 我的生意: 3 buildings with their coins, 2 side modes | the shop → **开档 5** |
| 员工·看店 + 员工·派工 ＝ | Put people on jobs. | Two scenes, shop arrows, separate 派工 tab: both become **派活** | rows: job left, faces or 「+」 right (看店, then 差事); all staff S→D, 6 in a row, same ones stacked ×n, busy ones grey with where | the 「+」 → **自动安排** |
| – tap 「+」 ＝ | Who goes? | | window: rows S A B C D, each row says what it brings | best on top → **派 … 去** |
| – tap a face ＝ | What does he do? | page 员工 detail | window 236 high: where he is, 3 numbers, 收回来 / 换别人 | face → **升到 A** |
| 员工·合成 (2 pages) ＝ | Make one better. | Purple stage (half a page), four grade tabs | 「+」 → window A–D with how many you have; before → after 84 px; 9 slots 36 px; those that fit below; 自动放 | the two faces → **升阶** |
| 头家 ×4 ＝ | Make my cook stronger. | Four tabs, stage picture, point bar, yellow band | figure 122 with slots 镬 时装 天赋 总加成 (tap → window with upgrade and looks); level bar; five attributes in a line each; 5 skills | figure + slots → **自动加点** |
| 厨房·技能 | – | moves to 头家 (skills belong to the cook); tap → window with bar and 升级 | | |
| 升级店面 ＝ | Buy better kitchen things. | Town picture, second row of tabs | **厨房 · 厨具**: 4 small shop chips, 8 rows: picture 40, name + steps, now → next, price | what is affordable → **一键升级** |
| 厨房·食材 ＝ | Better ingredients, dearer dishes. | coloured name tags | 6 in a row, 3 small steps, arrow where it can rise | green frame → **一键合成** |
| 厨房·菜谱 + 菜谱 (two pages, same thing) | What goes in, in which order? | large cards, English name, "still locked" boxes one by one | shop chips; one row of 60 a dish: plate 44, name, 3 ingredient pictures in order, price; locked: one line at the end | plates → none |
| 厨房·背包 | What do I have? | leaves the kitchen, becomes an icon on the home | window, 6 in a row, cells 58 | – |
| 抽卡 ＝ | Draw something. | Sun rays, three tall buttons, repeated bags | rows from the top: picture 60, what can come out (5 cells), 抽 1 / 抽 10 32 high; odds behind 「！」; room for 2–3 more rows | row with 免费 (red) |
| 每日 任务 + 签到 ＝ | Presents for today. | Two tabs, the large gift card, 开张礼 line (is the 免费 in 抽卡) | 7 days in a row; points with 4 chests; all 12 tasks in one list, ready ones on top | today → **全部领取** |
| 闯关 map ＝ | Walk on to the next level. | Story line, brown boxes, 换店 and 我的店 | road; small plates; chest; two small icons 菜谱 厨具 | red plate with the cook → **3-18 开档** |
| 开档前 ＝ | What do I need tonight? | Whole page → window 348×390 over the road; shop picture, chalk board, sentence; tip behind 「！」 | name, guests; 3 goals side by side; dishes; 带上: skills, 小抄, 摆食材 | goals → **开档 5** |
| 煮菜 ＝ | Cook what they ask for. | Clip, dish name on the slip (the plate says it), "料齐了" text, thick bar | 34 px line over the awning; slips half as large, faces visible; woks and trays **as large as today**, all five formations stay; name tags 12 px; skills 46 below in the middle | slip in gold frame |
| 引导泡泡 | Shows where to tap. | speech bubble 220 → one line 13 px beside the hand | | |
| 休息一下 | Stop for a moment. | 9 buttons → 3 + 3 icons | window 280×230: 重来 / 摆食材 / 回主页 in a row, sound music tips as icons; X | **继续** |
| 摆食材 | Put trays where I like. | Dish pictures, long line | bar on top 96 high: 5 formations 56×48, 还原; trays stay in place below | trays → **好了** |
| 账单 ＝ | How did I do? | Street picture, paper with teeth, three text lines | window 340×385: stars, one number, bar, 3 facts, what you got as cells, one tip | stars → **下一关** |
| 我的店 (venue: 收钱, 看店, 扩建) ＝ | This shop earns for me. | A page → window of 372 | 3 rows: 钱箱, 看店, 扩建; 4 icons 闯关 厨具 菜谱 装饰 | how much is in → **收钱** |
| 我的店 (装饰) | How it looks. | full picture stays (it is the thing you change), tabs → chips | picture 412×380; 3 places as chips; versions 64 px | picture → **换上** |
| 美食中心 ＝ | Choose 4 dishes, go up floors. | tower picture 40 % → 92×70 | floor and next chest; 4 chosen; dishes to choose; skills | the four → **开档 5** |
| 外卖中心 ＝ | Send food to people. | shop picture 45 % → 92×70 | rank + weather; cooks; riders (same 「+」 window as staff); 推广 | empty 「+」 → **开档 1** |
| 会员卡 | More every day. | two posters → two rows of 130: name, 3 things now, 3 daily, 4 extras 24 px | | |
| 钻石 / 体力 | Get more. | two windows on top of each other → one with two tabs; big number → 20 | rows of 48: picture, what, price | **免费** row |
| 邮箱 / 礼包码 | Letters and presents. | large box picture; 礼包码 becomes a line at the bottom of the mail window | rows of 52 | **全部领取** |
| 设置 | Sound and language. | window of 8 cards → one card with rows of 40; 怎么玩 and 重看教学 as two small links | | – |
| 熟客 | Friends of the shop. | dark silhouettes 90 px | 3 in a row: face 64, name, hearts | faces → none |
| 怎么玩 | Rules. | red numbers, sentences of 3 lines | 8 rows of 56, one short line each, detail on tap; no scroll bar: 2 pages of 4 | – |
| 新东西 | What is new. | page → window, at most 3 lines, only once | | **好了** |
| 试玩工具 | For testers. | stays a plain window, buttons 30 high | | |

40 pictures become about 16 pages; the rest are small windows over them.

## 5. What it means for the build
- `a.css` holds the parts: top bar, tabs, row, cell, slot 「+」, window, main button. Staff, delivery, food court and shop window reuse them.
- Shops on the home are cut out of `assets/town/*.webp` with a CSS outline (5 done, by hand). Properly: render the 12 shop pictures again without street around them.
- **终身卡**: 全部收 and sending all on errands are what this card sells today. Without it the gold button shows only the sum (tap the coin bubbles one by one), and 自动安排 fills the shops only (today's free 推荐阵容).
- Order of work: 1. `a.css` + bars, 2. home, staff, 头家, 3. level start, bill, shop window, kitchen, 4. cooking top half, 5. the rest.

## 6. Not sure
1. **Colour**: from evening purple to light tiles is a large step. All colours are one block, so he can still say no; the cooking page keeps its evening.
2. **Order slips without the dish name**: faster to read, but new players may miss the name in the first levels. Test; it could stay for the first 5 levels.
3. **11 px** for older players. If he again says 太小不清晰: small text 12, body 14 still fits all pages except daily.
4. **Thai** is not drawn; side labels and 5-in-a-row names will need two lines.
5. **自动加点 / 一键升级** spend for the player; need a rule (weakest attribute first / cheapest first) and one 「反悔」.
6. Numbers in the pictures are examples (e.g. 27 staff, shop level 7), not his save.
7. The free space at the bottom of 抽卡 and 升阶 is left on purpose for more rows; he may find it empty.
