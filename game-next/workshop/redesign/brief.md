# Brief: every page of a phone cooking game gets smaller, clearer and more useful

## The game
Portrait phone web game (three.js + HTML pages). Malaysian-Chinese street food: cook to order against the clock, 4 shops (路边炒档 → 茶室 → 大炒 → 酒楼), 30 levels each. Between levels: a shop that is finished earns coins by the hour, staff (12 people, grades D C B A S) mind shops / go on errands / are merged upward, the player's own cook (头家) has 5 attributes, a wok and an outfit, bags to draw, skills, ingredients cards, daily tasks, two side modes (美食中心 tower, 外卖中心 delivery). Played by adults and children in Malaysia; Chinese and Thai.

## What the owner said (exact words, newest first) — this is the order to fulfil
- 「要出名的单机手游」 (compare with FAMOUS SINGLE-PLAYER MOBILE games)
- 「全部至少要变小一半，而且不要每一页都很多没用的图片，要功能为主，要一眼就明白的」
- 「你找2个agent以最新款游戏对比画面，找出最好的方案，每一个画面都调整，全方位的」
- 「主页也是，图片中间看不懂中间干嘛」
- 「你把所有的东西放太大了，看起来很旧款的游戏，员工界面我完全看不懂要干嘛」
Earlier, still in force:
- colours: not too dark, not too many colours, not tiring; professional. One ordinary font; attributes in ordinary text. He complained both about "有些太大" and "然后太小不清晰": so big things halve, reading text stays readable.
- explanations hidden behind 「！」; as few prompts as possible; pages fit on one screen, no scroll bar.
- bottom bar at most 5 entries; features may stand at the left/right of the home page; similar functions belong together; a building should BE a function, nothing useless on the picture.
- staff: tap an empty 「+」 → a window with staff sorted by S/A/B/C/D; the player chooses who is raised. Draws: rows from the top down, more rows can be added later.
- cooking page: he likes that it uses the whole page; ingredients and woks in the lower half in reach of the thumb, customers and orders above; every tray at least finger size with gaps; the player's own arrangement (5 formations) is kept. Don't shrink what must be hit in a hurry; shrink the frames, tags, slips, top bar around it.
- level page: a road that goes forward; never shows how many levels there are.
- no scary/real brand/flag/religious things.
He once sent four screenshots of a game whose arrangement he likes (his-likes.jpg: every building on a page is one function with a small name plate; small dense equipment grid; five entries at the bottom). Take the arrangement, not the dark fantasy colours.

## What to look at (Read the pictures)
- now-1.jpg … now-4.jpg in this folder: all 40 pages as they are now at 412×915. Single pictures: ../shots/audit/<name>.png; type and button sizes: ../shots/audit/sizes-{a,b,c,d}.json.
- his-likes.jpg
- pictures you may use in mock-ups: ../game/assets/** (staff faces assets/staff/<face>-<grade 0..4>.webp, shops assets/town/<shop>-open.webp and assets/front/<shop>.webp, icons assets/ui/*.webp, …). Look what is there with ls. Read-only: change NOTHING under ../game or anywhere outside your own folder.

## Your work
1. Compare with famous single-player mobile games, the newest and best-looking included. You know many; check with web search what is current and what reviewers/UI write-ups say about their screens. If a site refuses, do not retry it, use another. Never put the owner's name, the project's name or anything from this brief's private wording into a search query.
2. Decide a size system (px at 412 wide): page title, section title, body, small text, main button, secondary button, tab, list row, card, icon, avatar, top bar, bottom bar, gaps, corner radius; largest share of a page that a picture may take. "至少变小一半": the visible area of titles, main buttons, cards and pictures at least halves. Nothing to be read under 11 px (Thai 12), nothing to be tapped under 40×40 px of touch area (the visible part may be smaller).
3. Go through EVERY page of the contact sheets, one by one: what is this page for (one sentence a child understands); what goes away; what moves together with what (which pages can be merged or become a small window); what is where, top to bottom, with sizes; what the player sees first; what the one main button is. Special care: home, staff, 头家, level road, level start, bill, upgrade shop, cooking.
4. Draw mock-ups as plain HTML/CSS files with the real pictures at 412×860 (one file per page, relative links to ../../game/assets/…): home, staff (whole flow: page, tapped employee, choose for 「+」), 头家, level start, bill, cooking page (top half + trays; a still picture is fine), upgrade shop, draw page. Render them with the pre-installed Playwright (NODE_PATH=$(npm root -g); chromium.launch() needs no options; deviceScaleFactor 2; one browser at a time) and LOOK at your pictures, improve until you would show them to the owner. Chinese text, simplified.
Keep each command under a minute. No sub-agents.

## Hand in (in your own folder)
- plan.md: the size system, page-by-page table for all pages, which games each idea is from (with source links where you used the web), what you are unsure of.
- the mock-up html files and their .png.
Final message: 15 lines at most – the idea in three sentences, the size system, the paths of the pictures, what you are least sure about.
