def edit(p,L):
    s=open(p,encoding='utf-8').read()
    for a,b in L:
        assert s.count(a)==1,(p,a[:80],s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
edit('src/stage/icons.js',[
 ("import { foodPicture } from './foodpictures.js';","import { dishPicture, ingredientPicture } from './foodpictures.js';"),
 ("const drawn = foodPicture(recipe, mods);","const drawn = dishPicture(recipe, mods);"),
 ("const drawn = foodPicture(id);","const drawn = ingredientPicture(id);")])
edit('src/ui/levelpages.js',[
 ("import { foodPicture } from","import { dishPicture } from"),("? foodPicture(dish) : null","? dishPicture(dish) : null")])
edit('src/stage/flatstage.js',[
 ("import { customerSpots } from './people2d.js';","import { customerSpots } from './people2d.js';\nimport { lookOf, trayOf } from './foodpictures.js';"),
 ("""/** The venues that have been drawn this way: how each dish looks in the pan. */
export const DRAWN = {
  hawker: { cooked: ['ckt', 'hokkien', 'ohchien', 'carrotcake', 'carrotcake_black'], woks: ['iron', 'enamel', 'porcelain', 'gold'] },
};
""","""/** The places that have been drawn this way: what is behind the counter, the edge of the roof over it, its top. */
export const DRAWN = {
  hawker: { room: 'street', roof: 'awning', table: 'counter' },
  kopitiam: { room: 'room-kopitiam', roof: 'awning-kopitiam', table: 'counter-kopitiam' },
  daichow: { room: 'room-daichow', roof: 'awning-daichow', table: 'counter' },
  restaurant: { room: 'room-restaurant', roof: 'awning-restaurant', table: 'counter-restaurant' },
  foodcourt: { room: 'room-court', roof: 'awning-court', table: 'counter-court' },
};
const WOKS = ['iron', 'enamel', 'porcelain', 'gold'];

// What the food lies in. heat: 'fire' stands over the burner, 'coal' has embers of its own, none is a cold place;
// move: what the food does while it is being made (see syncSlot).
const STOVES = {
  wok: { heat: 'fire', move: 'toss' }, pot: { heat: 'fire', move: 'boil' }, claypot: { heat: 'fire', move: 'boil' }, steamer: { heat: 'fire', move: 'boil' },
  grill: { heat: 'coal', move: 'turn' }, roaster: { heat: 'coal', move: 'turn' }, bar: { heat: null, move: 'stir', steam: true }, platter: { heat: null, move: 'toss' },
};
// The raw things lie in layers: what is liquid or wide goes under the rest, sauces and greens on top of it.
const LAYER = { curry: 1, herbs: 1, kopi: 1, bread: 1, veg: 1, teh: 2, kaya: 2, kwayteow: 2, yellowmee: 2, radishcake: 2, noodle: 2, rice: 2, fish: 2, crab: 2, crackers: 2, duck: 3, porkstrip: 3, sweetsour: 4, curryleaf: 5, sambal: 5, kamheong: 5, ginger: 5, glaze: 5, salmon: 5, milk: 5, butter: 5 };
const rawOf = (id, type) => `${DIR}in-${id === 'egg' && type === 'pot' ? 'egg_pot' : id}.webp`;      // an egg goes into the pot in its shell
"""),
 ("""const lookOf = (dish) => (dish.recipe === 'carrotcake' && dish.mods?.includes('black') ? 'carrotcake_black' : dish.recipe);
const plateOf = (dish) => `./assets/food/${lookOf(dish)}.webp`;""","""const nameOf = (dish) => lookOf(dish.recipe, dish.mods);
const plateOf = (dish) => `./assets/food/${nameOf(dish)}.webp`;"""),
 ("wok: art.woks.includes(wok) ? wok : 'iron' };","wok: WOKS.includes(wok) ? wok : 'iron', soon: [] };\n    for (const [el, name] of [[street, art.room], [awning, art.roof], [counter, art.table]]) el.style.backgroundImage = `url('${DIR}${name}.webp')`;"),
 ("const src = `./assets/food/${id}.webp`, el = div('fk-tray'","const src = `./assets/food/${trayOf(id)}.webp`, el = div('fk-tray'"),
 ("""    root.hidden = false;
    arrange();
  }
""","""    // everything this level can show is fetched now, so that nothing appears late in the pan
    for (const id of level.recipes) {
      const { station, steps, mods = {} } = data.RECIPES[id], looks = new Set([id, ...Object.keys(mods).map((mod) => lookOf(id, [mod]))]), raw = [...steps, ...Object.entries(mods).filter(([mod, { add }]) => add && level.mods.includes(`${id}.${mod}`)).map(([, { add }]) => add)];
      for (const src of [...raw.map((one) => rawOf(one, station)), ...[...looks].flatMap((look) => [`${DIR}on-${look}.webp`, `./assets/food/${look}.webp`])]) { const one = new Image(); one.src = src; b.soon.push(one); }
    }
    root.hidden = false;
    arrange();
  }
"""),
 ("""    const fires = ['a', 'b'].map((v) => pic(`${DIR}fire-${v}.webp`, 'fk-fire'));
    const food = div('fk-food'), pan = div('fk-pan', pic(`${DIR}wok-${b.wok}.webp`), food), el = div('fk-stove', pic(DIR + 'stove.webp'), ...fires, pan);
    stoves.append(el);
    const slot = { id, type, el, pan, food, fires,""","""    const kind = STOVES[type] ?? STOVES.wok, over = kind.heat === 'fire';
    const fires = over ? ['a', 'b'].map((v) => pic(`${DIR}fire-${v}.webp`, 'fk-fire')) : [], embers = kind.heat === 'coal' ? div('fk-embers') : null;
    const food = div('fk-food'), pan = div('fk-pan', pic(type === 'wok' ? `${DIR}wok-${b.wok}.webp` : `${DIR}st-${type}.webp`), ...(embers ? [embers] : []), food);
    const el = div(`fk-stove is-${type}`, ...(over ? [pic(DIR + 'stove.webp'), ...fires] : []), pan);
    stoves.append(el);
    const slot = { id, type, kind, el, pan, food, fires, embers,"""),
 ("fly(`${DIR}in-${evt.ingredient}.webp`, WOK.w / WOK.h,","fly(rawOf(evt.ingredient, slot.type), WOK.w / WOK.h,"),
 ("case 'cookStart': if (slot) { slot.flare = 1.4; slot.dip = 1; fx.burst('spark', slot.x, slot.y + slot.u * 0.4, 14, slot.u); fx.burst('steam', slot.x, slot.y - slot.u * 0.2, 5, slot.u); } break;",
  "case 'cookStart': if (slot) { slot.flare = 1.4; slot.dip = 1; if (slot.kind.heat) fx.burst('spark', slot.x, slot.y + slot.u * 0.4, 14, slot.u); if (steams(slot)) fx.burst('steam', slot.x, slot.y - slot.u * 0.2, 5, slot.u); } break;"),
 ("case 'cookDone': if (slot) { fx.burst('star', slot.x, slot.y, 9, slot.u); fx.burst('steam', slot.x, slot.y, 5, slot.u);","case 'cookDone': if (slot) { fx.burst('star', slot.x, slot.y, 9, slot.u); if (steams(slot)) fx.burst('steam', slot.x, slot.y, 5, slot.u);"),
 ("  const inPan = (slot) =>","  const steams = (slot) => !!(slot.kind.heat || slot.kind.steam);\n  const inPan = (slot) =>"),
 ("(dish ? lookOf(dish) + (dish.mods","(dish ? nameOf(dish) + (dish.mods"),
 ("const el = pic(`${DIR}in-${id}.webp`); el.style.zIndex = /kwayteow|yellowmee|radishcake/.test(id) ? 1 : 2; slot.food.append(el);","const el = pic(rawOf(id, slot.type)); el.style.zIndex = String(LAYER[id] ?? 3); slot.food.append(el);"),
 ("pic(`${DIR}on-${lookOf(dish)}.webp`)","pic(`${DIR}on-${nameOf(dish)}.webp`)"),
 ("    // the pan: a dip when something falls in, a toss every second while it cooks\n","    if (slot.embers) slot.embers.style.opacity = clamp(0.25 + heat * 0.6 * lick, 0, 1).toFixed(2);\n    // the pan: a dip when something falls in; while it cooks a toss every second, or what else is done in such a stove\n"),
 ("""      if (k < was) { slot.flare = Math.max(slot.flare, 0.5); fx.burst('drop', slot.x, slot.y - slot.u * 0.1, 5, slot.u); }
      const swing = k < 0.55 ? Math.sin(k / 0.55 * Math.PI) : 0;
      lift = -swing * 0.13; tilt = Math.sin(k * Math.PI * 2) * 3.2; hop = k > 0.12 && k < 0.7 ? -Math.sin((k - 0.12) / 0.58 * Math.PI) * 0.3 : 0;
    }""","""      const { move } = slot.kind;
      if (k < was) { slot.flare = Math.max(slot.flare, 0.5); if (slot.kind.heat !== 'coal' && move !== 'stir') fx.burst('drop', slot.x, slot.y - slot.u * 0.1, move === 'toss' ? 5 : 3, slot.u); }
      if (move === 'toss') {
        const swing = k < 0.55 ? Math.sin(k / 0.55 * Math.PI) : 0;
        if (slot.type === 'wok') { lift = -swing * 0.13; tilt = Math.sin(k * Math.PI * 2) * 3.2; }
        hop = k > 0.12 && k < 0.7 ? -Math.sin((k - 0.12) / 0.58 * Math.PI) * 0.3 : 0;
      } else if (move === 'boil') { lift = Math.sin(time * 26 + slot.x) * 0.006; hop = Math.sin(k * Math.PI * 2) * 0.025; }
      else if (move === 'turn') hop = k < 0.4 ? -Math.sin(k / 0.4 * Math.PI) * 0.12 : 0;
      else spin = Math.sin(k * Math.PI * 2) * 5;
    }"""),
 ("let lift = 0, tilt = 0, hop = 0;","let lift = 0, tilt = 0, hop = 0, spin = 0;"),
 ("scale(${(1 - hop * 0.18).toFixed(3)})`;","scale(${(1 - hop * 0.18).toFixed(3)})${spin ? ` rotate(${spin.toFixed(1)}deg)` : ''}`;"),
 ("    slot.puff -= dt;\n    if (slot.puff > 0) return;","    slot.puff -= dt;\n    if (slot.puff > 0 || (!steams(slot) && state.state !== 'burnt')) return;"),
 ("load(ask) { use(!!ask.level && !ask.level.court && !!DRAWN[ask.stageId]);","load(ask) { use(!!ask.level && !!DRAWN[ask.stageId]);"),
])
s=open('src/ui/flat.css',encoding='utf-8').read()
a=".fk-cooked { z-index: 3; }"; assert s.count(a)==1
s=s.replace(a,".fk-cooked { z-index: 6; }\n.fk-embers { position: absolute; left: 14%; right: 14%; top: 14%; height: 54%; border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 168, 48, 0.85), rgba(255, 96, 20, 0.5) 55%, rgba(255, 80, 10, 0)); mix-blend-mode: screen; opacity: 0.25; }")
open('src/ui/flat.css','w',encoding='utf-8').write(s)
# four stoves: two rows of two where that makes them bigger
edit('src/stage/flatplan.js',[
 ("  const uWide = stacked ? middle / 2.5 : W / woks / WOK_WIDE;\n","  const uWide = stacked ? middle / 2.5 : W / woks / WOK_WIDE, pairs = !stacked && woks > 3;    // four stoves may stand two by two\n"),
 ("    : Math.min(uWide, 86 * s) * WOK_ROOM + rows.length * tall(cell)) + 10 * s;","    : (pairs ? 118 * s : Math.min(uWide, 86 * s)) * WOK_ROOM + rows.length * tall(cell)) + 10 * s;"),
 ("""  } else {
    const u = Math.min(W / woks / WOK_WIDE, area / 1.86, 92 * s), pitch = Math.min(W / woks, u * 3.1);
""","""  } else if (pairs && Math.min(W / 2 / WOK_WIDE, area / 2 / 1.7) > Math.min(W / woks / WOK_WIDE, area / 1.86)) {
    const u = Math.min(W / 2 / WOK_WIDE, area / 2 / 1.7, 92 * s), wide = Math.min(W / 2, u * 3.3), pitch = area / 2;
    for (let i = 0; i < woks; i++) stoves.push({ x: x0 + W / 2 + (i % 2 - 0.5) * wide, y: from + pitch * (i >> 1) + Math.max(pitch * 0.47, u * 0.78), u });
  } else {
    const u = Math.min(W / woks / WOK_WIDE, area / 1.86, 92 * s), pitch = Math.min(W / woks, u * 3.1);
"""),
])
