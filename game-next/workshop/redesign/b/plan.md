# Plan B, player-led: a page is right when three questions are answered in three seconds

Every page was judged as a first-time player would see it: **What is this? What can I do? What do I get?** What answered none of the three was taken out. *This is my own judgement from the pictures; no real person has been timed yet (see 6.1).*

## 1. The idea
1. **One verb per page, one red button for it.** Home = 开档. Staff = put somebody on a 「+」. 头家 = add points. 后厨 = upgrade. 抽卡 = draw.
2. **One picture language everywhere:** picture, name, green text for *what you get*, button. Learned once (upgrade list), it also reads the wok, the bill, the staff, the side games.
3. **Pages that did one job in several places are one page.** 40 screens become 10 pages (主页, 员工, 头家, 后厨, 抽卡, 店, 领奖, 煮, 封面, 选头家) and about 14 windows.
   - 升级店面, 店铺, 我的店, 菜谱, 关卡 and 熟客 (6 screens) become one page 「店」 with 3 tabs. The building on the home page is its door.
   - 看店, 派工, 合成 (3 tabs, each with a picture over half the page) become one staff page without tabs.
   - 属性, 天赋, 镬, 时装 become one 头家 page. 技能, 食材, 背包 become one 后厨 page.
   - 任务, 签到, 开张礼, 邮箱 become one page 「领奖」 with one button 「全部领取」.

Three button colours, one meaning each: **red-orange = go / the main thing; gold = costs coins; white = everything else**. Green text is always what you gain. Grey is not possible yet. Grade colours (D grey, C green, B blue, A purple, S gold) appear only on people.

## 2. Size system (px at 412 wide)
| | now | new | area left |
|---|---|---|---|
| page title | 25–32 | **17** bold | ~30–45 % |
| section title | 20–22 | **14** bold | ~45 % |
| body / row name | 16–18 | **13** (names in windows 16–17) | |
| small text | 12–14 | **11–12** (Thai at least 12) | never smaller |
| one number that is the news (bill) | 44–58 | **30** | |
| main button | 388×64, 392×72 | **200×44** | 35 %, 31 % |
| secondary / price button | 78–94×44 | **≥56×32** seen, 40 high to the finger | ~50 % |
| tabs | 126×48, 94×52 | **34 high**, one strip, at most 3 | ~55 % |
| list row | 76–128 | **44–52** | ~50 % |
| icon in a list / on the home page | 58×62 | **36–42 / 46 round** | ~45 % |
| face | 100+, 330 on the staff stage | **40** seat, **48** list, **84** in a window | |
| top line / bottom bar | 58 / 88 | **48 / 58** | 83 % / 66 % |
| gaps, margins | 8–20 | **8** between cards, **12** page edge, **22** between sections | |
| corners | 16–22 | card 14, button 11–15, window 20 | |
| largest single picture | 38–64 % of the page | **≤ 8 %** on a page of functions | |

- "Now": titles, main buttons, tabs, home icons and picture shares are measured (audit sizes and pictures); rows, faces, corners and gaps are read off the pictures by eye.

- The top line and bottom bar shrink less than half on purpose: they carry the fingers.
- Whole-page pictures stay only where the picture *is* the function: home, road, cooking.
- Checked by script on all 17 mock-ups: no text under 11, none cut by the screen edge, no missing picture. **Small buttons, tabs, ✕ and 「！」 are drawn smaller than 40 px**; grown to 40×40 around their middle none runs into its neighbour (`work/touch.cjs`), but the game must really give them that invisible touch area.

## 3. The three hardest pages
**Home.** *Fails now:* two dozen things of equal weight, building sites that do nothing, plates and stamps over each other; nobody can say what the middle is for. *Now:* the shop you are working on stands in the middle in a pool of light with your face over it; its name and level under it; the button 开档 under that. The other shops are small and carry the only thing they do: a coin bubble to tap. The locked shop is grey, at the end of the road. Side games are the two objects at the top. Left 领奖, right 升级, nothing else. Whichever shop is being played moves to the middle, so the page always answers the same way.

**Staff.** *Fails now:* 54 % of the page is a picture of a cook; what the staff earn is one line of 14 px; the three tabs explain nothing; the biggest thing is a dead button. *Now, top to bottom:* **where people work** (看店: shop, coins per hour, seats) → **what else they can do** (跑腿: what it brings, how long, one seat) → **who I have** (sorted S A B C D, busy ones pale with a badge of where they are) → **ten D make one C** in one line → 自动排班.
- Tap 「+」: people sorted by S/A/B/C/D, each with the gain under the face, the best one marked. One tap and he works; no confirm.
- Tap a person: what he is worth, and the free places as tiles. One tap. (Both directions lead to the same thing, so there is no wrong way in.) A busy person has 「休息」 there instead.
- Tap 升级: the player picks who rises; the others are filled in and shown before he pays. B→A and A→S show the extra needs (the same person 2 or 3 times, 燕窝, 小丑卡) in the row 「用掉」, missing ones as an empty 「+」.
- The green number under an empty 「+」 is what the best free person would add: the reward is visible before the first tap.
- An errand that is done shows 「领取」 in place of the time.
- `staff-full.png` shows the late game (four shops, 64 people): still one page, the people turn by swiping.

**头家.** *Fails now:* four tabs, a stage, and two empty dashed boxes. *Now:* figure left; right the three things that get better (镬, 衣服, 天赋) as the usual rows; five abilities, each saying in words what it does (煮快, 菜贵 …) with one [+] (hold it to go on); looks as one row of eight; 自动加点. ×1/×5/全部 and the page 总加成 go: every row says its own effect.

## 4. Every page
F = fails today, K = one sentence for a child. Mock-up names in *italics*.

| # | page today | F: what the player cannot tell | K: what it is | what goes / where it moves | new page, top to bottom | seen first · main button |
|---|---|---|---|---|---|---|
| 1 | 主页 | what the middle is for | my street | 8 brown icons → 2; 我的店, 熟客, 会员卡, 邮箱, 开张礼 move (below); traffic, houses, scaffolding, confetti go | *home*: line 48; side games; other shops 105 wide with coin bubbles; current shop 200 wide; button; bar 58 | my shop · **开档 ⚡5** |
| 2 | 员工·看店 | what staff are for | my people work here and bring coins | stage picture goes; till is emptied on the home page only | *staff* | shops with faces and 「+」 · **自动排班** |
| 3 | 员工·派工 | that it is staff at all | send one out, he brings something | stage picture, tab go; three cards 123×98 on the staff page | *staff* | what it brings · tap 「+」 |
| 4 | 员工·合成 | what the ten empty boxes want | ten small ones make one better | stage picture, tab, empty boxes go; one line + window | *staff-raise* | before → after · **升级** |
| 5 | 选员工 | (same) | who shall do it? | sorted by grade, gain under the face | *staff-choose* | the best one · tap a face |
| 6 | 头家·属性 | what a point does | me; I get stronger | tabs, step switch go | *hero* | the figure · **自动加点** |
| 7 | 头家·天赋 | three things in one tab | (same page) | talent = third row; skills stay in 后厨 only; 总加成 behind 「！」 | *hero* | row 人缘好 · 🪙800 |
| 8 | 头家·镬 | upgrade and look mixed up | better wok | row + look tiles 40 | *hero* | row 镬 · 升级 |
| 9 | 头家·时装 | same | better clothes | row + look tiles 40 | *hero* | row 衣服 · 升级 |
| 10 | 抽卡 | what is inside | open bags, get things | sun rays, 114×198 buttons go; 「跳过动效」 → settings | *draw*: rows of 132 (picture 92, five small pictures of what is inside, 抽1 / 抽10 of 40 high); two more rows fit below | the free one · **抽10 免费** (only when free) |
| 11 | 天天有礼·任务 | two tabs, same purpose | things I get today | with 12, 23, 邮箱, 开张礼 → 领奖 | *daily*: 7 days 86, free bags 56, chests 84, 12 tasks in 2 columns of 50 | today's gift · **全部领取** |
| 12 | 天天有礼·签到 | half the page empty | (same page) | the big card goes; today is outlined in the strip | *daily* | (same) |
| 13 | 后厨·技能 | scrolls; 5 cards of 128 | tricks for a busy moment | tabs go; 5 tiles 72×122, a tap opens before → after | *kitchen* | green arrows · **一键升级** |
| 14 | 后厨·食材 | what a better prawn does | better food sells dearer | tab, coloured name tags go; 8 in a row, frame = quality | *kitchen* | green arrows · (same) |
| 15 | 后厨·菜谱 | belongs to a shop | how to cook it | → page 店, tab 菜谱 (see 31) | | |
| 16 | 后厨·背包 | nothing to do there | — | page goes: every count stands where it is used (shards at the skill, bricks at 店面, staff at 员工) | | |
| 17 | 钻石 | 6 rows and a big 「好了」 | swap gems for things | window 340: 5 rows of 48; buying gems hidden until it opens; ✕ instead of 好了 | rows | the free one · 免费 |
| 18 | 体力 | the number is 58 px | energy to play | small window 300×200: bar with 152/122, two rows (gift, 点心) | bar | 领取 |
| 19 | 会员卡 | cannot be bought | — | hidden until it can be bought; then two rows of 72 in the gem window | | |
| 20 | 邮箱 | a window that says 「没有信」 | a letter with a gift | no page: a letter is the first row on 领奖; no letter, no row | | |
| 21 | 礼包码 | its own window | type a code | one input line inside settings | | 领取 |
| 22 | 设置 | — (clear, too big) | sound, language | window 320: rows 44, switches 40×24; 怎么玩, 重看教学 as two small buttons; code line | rows | none (✕) |
| 23 | 熟客 | four shadows | guests who come again | → 店·菜谱: strip of 4 faces 40 with hearts; the dish they always want carries their face | | |
| 24 | 怎么玩 | scrolls 1445 px of text | how to play | 2×4 tiles of 180×150: one picture, at most 8 characters; tap = the old sentence. No scrolling | tiles | none |
| 25 | 关卡 (road) | 4 brown icons, plate names, a story strip | the way forward | icons → tabs 升级 / 菜谱; 换店 = tap a building at home; story only at the first visit | *road*: line, tabs 34, plates 60, current 72 with my face, one locked one ahead, button | me on the road · **3-18 开档 ⚡5** |
| 26 | 开档前 | 45 % picture, a blackboard | tonight's job | a window over the road; tip → 「！」; 小抄 = tap a dish | *level-start*: three goals 58, four dishes 58, five skills 44, tray layout + button | the three goals · **开档 ⚡5** |
| 27 | 煮 | cards with names cover the guests | cook what they ask for | woks, trays, their places stay; bar 58→36, slip 118×172→116×~103, name tags → 12 px on dark, 镬气 = flame + number | *cook* | yellow tray = the next thing to tap |
| 28 | 休息 | 8 buttons of equal weight | a break | window 260×230: 继续 (main), three round 44 buttons (重来, 摆食材, 回主页), three switches; upgrades and recipes cannot be used here and go | | **继续** |
| 29 | 摆食材 | — | put the trays where I like | board halves: five layouts in tiles of 64×48, dish row 36; trays full size below | layouts | **好了** |
| 30 | 升级店面 | home map as decoration, half the list hidden | make this shop better | map, 4 shop tabs go; first row is the building itself (was #33) | *shop-upgrade*: 店面 122, eight rows of 49, three decorations 60 | 店面 › next level · gold button |
| 31 | 菜谱 | scrolls 759 px | how to cook it | tab 3 of 店: tiles 190×96, dish 56, ingredients in order as pictures 28, price; not learnt = grey tile without text; guests' strip on top (#23) | tiles, 2 columns | none |
| 32 | 我的店 | nothing to do | — | page goes; the three decorations are the last row of 店·升级, a tap shows the big picture (or changes the version) | *shop-upgrade* | |
| 33 | 店铺 | half of it exists elsewhere | (same) | staff → 员工; till → coin bubble at home; 扩建 → first row of 店·升级 | *shop-upgrade* | |
| 34 | 封面 | clear | start | picture stays (once per visit); button 200×44; small round buttons 40 | | **开档** |
| 35 | 选头家 | 64 % picture, a card with a net diagram | who am I? | four figures side by side 90×150, the chosen one lit; one line 「菜最贵」 instead of the diagram; **「确定后不能更换」 stays**, it is the one thing he must know | four figures | **就选他** |
| 36 | 美食中心 | 38 % picture | sell four dishes, climb floors | becomes a window; shop tabs go, all dishes in one grid | *court* | the four slots · **开档 ⚡5** |
| 37 | 外卖中心 | 42 % picture | cook and send out | becomes a window; seats look and work like on the staff page. Today a 临时工 fills an empty seat for free: he should show as a pale face with a small 「+」 (the mock-up shows a plain 「+」, still to change). The weather becomes a 20 px icon beside the title (not drawn) | *delivery* | seats and 「+」 · **开档 1** |
| 38 | 收档 | 9 blocks of news | how did I do? | dotted receipt, second title, chest text go; tasks done = red dot on 领奖; tip is a real purchase and only shows under 3 stars | *bill* | stars, then +608 · **下一关** |
| 39 | 店里添了新东西 | 8 cards to read | — | page goes: a new thing has a red dot where it is; first tap shows one sentence | | |
| 40 | 试玩工具 | (testers only) | — | stays in settings of the trial version, window with 3 columns of 40 | | |

Small windows not in the list (level up, shop opens, what was drawn): one card, at most 300×320, picture ≤ 96, one line, one button; what was drawn is a grid of 5×2 tiles of 56.

**What stays on the page at 360×640:** order by importance. Staff: the people become one row that is swiped. 店·升级: decorations move behind the shop picture. 后厨: food in two pages by swiping. No scroll bar anywhere. *This is a rule, not yet drawn.*

## 5. Compared with
Pages could not be opened from here (two sites refused, so I stopped trying): links below were read as **search summaries only**. Lines marked ◦ are my own knowledge of the game, without a source.

| game | same screen there | what we take |
|---|---|---|
| **Royal Match** | the home page has two things to do and one 「Play」 button through which everything else progresses ([Funovus](https://funovus.com/blogs/royal-match-dominates-match-3-what-can-all-designers-learn)) | home: one button. ◦ Goals and boosters in a small window before a level: level start |
| **Dave the Diver** (phones since Aug 2026, finalist iPhone game of the year; restaurant) | hire, then choose a person and a job. The guides describe the PC version; the phone layout is unverified ([PC Gamer](https://pcgamer.com/dave-the-diver-best-staff), [Prima](https://primagames.com/gaming/how-to-hire-staff-in-dave-the-diver), [awards](https://gamesbeat.com/ball-x-pit-wins-iphone-game-of-the-year-at-the-2026-app-store-awards/)) | tapped employee: his worth, then the places |
| **Fallout Shelter** (management) | ◦ people stand in the rooms they work in. Players complain about mixing up tapping a person and tapping a room ([forum](https://www.gamesas.com/post5159025.html)) | faces stand in the shops; no dragging; person → place and place → person both work |
| **Animal Restaurant** (restaurant) | one animal, one job ([review](https://m-s-y.com/en/app/review/animal-restaurant/)) | one face, one seat, one number |
| **Good Coffee, Great Coffee** (restaurant, 2025) | staff are put on a machine and it runs by itself ([Google Play note](https://play.google.com/store/apps/eventdetails/4832062518730183679)) | seats belong to a place |
| **Cats & Soup** (management) | sell, build the next station ([Level Winner](https://www.levelwinner.com/cats-soup-guide-tips-tricks-strategies/)) | the shops on the home page carry their own coin bubble |
| **Eatventure** (restaurant) | one player review asks that bought upgrades be displayed ([App Store](https://apps.apple.com/us/app/-/id1600871388)) | green pips beside every upgrade, 「满级」 stays in the list |
| **Archero / Archero 2** | all equipment on one page; merging explained by pictures, hardly a word ([Game Developer](https://gamedeveloper.com/design/finding-the-fun-archero-part-2---progression)). Warning: the home page of the second is called cluttered ([Android Authority](https://www.androidauthority.com/archero-2-3517511/)) | 头家 on one page; 升级 = before → after; few red dots |
| **Gossip Harbor** (restaurant merge) | calm board, but parallel events make the page heavy for new players ([PocketGamer.biz](https://www.pocketgamer.biz/how-gossip-harbor-builds-live-ops-from-day-one)) | ◦ orders above, hands below; no events on the home page |
| **Balatro** | praised as a port, yet a player thread finds it too small on a phone ([Engadget](https://www.engadget.com/gaming/balatro-is-an-almost-perfect-mobile-port-163050971.html), [forum](https://lr.sudovanilla.org/r/iosgaming/comments/1fvz8fd/how_is_the_small_looking_ui_on_balatro_mobile_on)) | halve frames, not reading text: floor of 11 |
| **the owner's own four pictures** | every building is a function with a small plate; five entries below | home; bar |

## 6. What I am unsure of
1. **The three-second test has not been done with people.** Show home and staff to two or three who do not know the game, three seconds each, and ask the three questions.
2. **Light instead of purple.** He asked for "not too dark, not tiring", not for light pages. All colours are 20 lines at the top of `ui.css`; so a dusk version is easy to try, but white cards on dark purple would bring the old look back.
3. **Order slips without words.** Now picture of the dish, picture of the next ingredient, dots. Someone who learnt the names may miss them. Suggestion: the setting 菜谱提示 brings the name back. To be tried with a stopwatch.
4. **Cut-outs of the buildings.** Made by script from the present pictures (`work/cut.py`); fine at this size, but they should be rendered clean, with the grand versions, and the street picture as a calm ground. The delivery rider has no building of his own yet.
5. **自动排班 for free.** 推荐阵容 is free today, 一键派工 belongs to the card. Here the button fills the shops; whether it also sends errands without the card is his decision. The same goes for 一键收钱, 「全部领取」 and 「一键升级」 (which must not spend coins, only shards and cards).
6. **Hiding 会员卡 and buying gems** until they can be bought: clearer for the player, but he may want them visible.
7. **Thai** (12 px, longer words) and **360×640** are planned, not drawn. Names of people and the bottom bar are the tightest places.
8. The road picture is still the busiest one; here it is only paled. A road without the crowd at the edge would be better.
9. Numbers in the mock-ups follow the rules of the game (seats, prices, percentages); the state of the player is invented. The two "now" pictures in `before-after.jpg` show a player with 2 staff and the moment two shops open (confetti), so they look a little worse than an ordinary day.

## 7. Files
`home staff staff-choose staff-one staff-raise staff-full hero draw road level-start cook bill shop-upgrade kitchen daily delivery court` (.html + .png), `ui.css` (sizes and colours), `overview-1.jpg`, `overview-2.jpg`, `before-after.jpg`, `img/` (cut-outs; drawings taken from the game's own code), `work/` (scripts that write the pages).
