// CONTRACTS between the game's layers. Documentation only (JSDoc typedefs, no runtime
// code). Every layer is written against this file; if you need something that is not
// here, implement what is described and report the gap instead of inventing a
// different shape.
//
// Layers
//   game/data.js      content tables (ingredients, recipes, stations, customers, stages, levels, upgrades, tutorials)
//   game/sim.js       the rules of one level. PURE LOGIC: no DOM, no three.js, no timers, no Math.random, no Date.
//   game/save.js      player progress (coins, stars, upgrades, settings) and what a level starts with
//   game/tutorial.js  step machine for guided levels (pure logic)
//   stage/            3D presentation of a running sim + picking (what was tapped) + anchors for the UI
//   ui/               DOM overlay: HUD, order chits, cooking rings, menus, tutorial overlay
//   audio/            recorded effects and music (assets/sound, made by tools/sound)
//   main.js           glue: screens, main loop, input routing
//
// How a level plays (the rules sim.js implements)
//   * Customers walk up to the counter (positions 0..counterSlots-1) and order 1 or 2 dishes.
//   * The player taps ingredient trays. Each tap sends that ingredient to a cooking slot:
//     the slot that can accept it next (see "Adding" below).
//   * When a slot's contents form a complete dish, tapping the slot commits it:
//       heat station  -> cooking starts (cook timer), then the slot is DONE; tap again to serve.
//                        A done dish left on the fire burns after doneWindow seconds.
//       cold station  -> served immediately.
//   * Serving sends the dish to the waiting customer who ordered exactly that dish (same
//     recipe, same mods); if several, the least patient. If nobody wants it, it goes to a
//     free 保温架 (hold) place; if there is none, the action is refused.
//   * A customer pays when all items are served: price + tip. Patience runs out -> leaves angry.
//   * 镬气 (heat) rises with good serves; at 1.0 it triggers 镬气全开 (fever) for a few seconds.
//   * The level ends when every scheduled customer has been served or has left.
//
// Adding (the recipe rule)
//   A dish variant = a recipe + a set of mods. Its ingredient list is the recipe's base
//   steps in order, minus `skip` mods, then the `add` mods' ingredients (extras), in the order
//   the card shows them. A slot's contents must always be a
//   prefix of at least one variant of a recipe enabled in the level (for that station);
//   an ingredient that would break this is refused (nothing is ruined). Contents are
//   "complete" when they equal one variant exactly: that is `slot.match`.
//   A tapped ingredient goes in at once, also while the one before it is still settling (addTime):
//   only the cooking waits for the last one.

/**
 * @typedef {Object} ModDef
 * @property {string} label          shown on the order chit, e.g. '加蛋'
 * @property {string} [add]          extra ingredient id
 * @property {string} [skip]         base ingredient id to leave out
 * @property {number} [price]        RM added to the dish price
 *
 * @typedef {Object} RecipeDef
 * @property {string} name
 * @property {string} station        station type id, e.g. 'wok'
 * @property {number} price
 * @property {number} cook           seconds of cooking after commit (heat stations)
 * @property {string[]} steps        base ingredient ids in order
 * @property {Object<string, ModDef>} mods
 *
 * @typedef {Object} LevelDef
 * @property {string} id             e.g. 'hawker-3'
 * @property {string} name
 * @property {string[]} recipes      recipe ids customers may order
 * @property {string[]} mods         allowed mods as 'recipe.mod'
 * @property {number} modChance      chance that each allowed mod of the ordered recipe is requested
 * @property {number} twoItems       chance that an order has two dishes
 * @property {number} customers      how many customers come in total
 * @property {[number, number]} arrive  seconds between arrivals (min, max)
 * @property {number} maxWaiting     counter positions in use (<= stage.counterSlots)
 * @property {number} patience       base seconds a customer waits
 * @property {string[]} types        customer type ids that may appear
 * @property {[number, number, number]} stars  money needed for 1 / 2 / 3 stars
 * @property {string} [tutorial]     TUTORIALS key
 * @property {{dish?: string, mod?: string, tip?: string}} [intro]  what the pre-level card introduces:
 *           a new dish (recipe id), a new request (mod id) and / or a line of advice.
 *           In a level with a `tutorial` the first customer orders that dish (or a dish with
 *           that request): the lesson's bubbles teach it (sim.js lessonFirst)
 *
 * @typedef {Object} Loadout         what the player's upgrades give this level (save.js computeLoadout)
 * @property {Object<string, number>} slots   cooking slots per station type, e.g. { wok: 2 }
 * @property {number} holds          保温架 places
 * @property {number} cookMul        cooking time multiplier (smaller = faster)
 * @property {number} doneWindowMul
 * @property {number} patienceMul
 * @property {number} tipMul
 * @property {Object<string, number>} priceAdd   RM added per recipe id
 * @property {number} feverTime      seconds of 镬气全开 (base 8)
 * @property {number} [priceMul]     what every dish costs more (祖传秘方, and hero.js: 手艺)
 * @property {number} [twice]        chance that a cooked dish comes out as two portions (hero.js: 力量)
 */

/* ------------------------------------------------------------------ sim.js */
/**
 * createSim({ level: LevelDef, stage: StageDef, data, loadout: Loadout, seed: number }) -> Sim
 *   `data` is the data.js module namespace (RECIPES, STATIONS, CUSTOMER_TYPES...).
 *   Same seed + same sequence of (update dt, actions) => identical run.
 *
 * @typedef {Object} Dish
 * @property {string} recipe
 * @property {string[]} mods         sorted
 * @property {string} key            recipe + mods joined with '+', e.g. 'ckt+egg+spicy' ('ckt' if none)
 *
 * @typedef {Dish & {served: boolean}} OrderItem
 *
 * @typedef {Object} Customer
 * @property {number} uid            unique per level, starts at 1
 * @property {string} type           CUSTOMER_TYPES key
 * @property {number} pos            counter position (index into state.customers)
 * @property {'arriving'|'waiting'|'leaving'} state   arriving 0.8 s (no patience loss), leaving 1.0 s
 * @property {boolean} angry         true if leaving unserved
 * @property {number} patience       1 -> 0 (fraction left)
 * @property {OrderItem[]} items
 * @property {number} paid           RM paid (set when leaving happy)
 *
 * @typedef {Object} Slot
 * @property {string} id             station type + index, e.g. 'wok0'
 * @property {string} station        station type id
 * @property {number} index          index among slots of that station
 * @property {'empty'|'building'|'cooking'|'done'|'burnt'|'cleaning'} state
 * @property {string[]} contents     ingredients in the slot, in the order added
 * @property {string[]} pending      what 帮手 still has to put in, one after the other
 * @property {number} addT           0..1 progress of the ingredient that is settling (1 = idle)
 * @property {number} cookT          0..1 cooking progress
 * @property {number} doneT          0..1 how far a done dish is toward burning (heat stations)
 * @property {boolean} perfect       done and still inside the perfect window
 * @property {Dish|null} match       what the contents complete to right now (building state)
 * @property {string[]} next         ingredients that would be accepted right now
 * @property {Dish|null} dish        the committed dish (cooking / done states)
 * @property {number} cleanT         0..1 progress of cleaning
 *
 * @typedef {Dish & {perfect: boolean}} Held
 *
 * @typedef {Object} SimState        sim.state: read it every frame, never write (except flags)
 * @property {'running'|'ended'} phase
 * @property {number} time           seconds since the level started
 * @property {number} money          RM earned so far (rounded to 0.1)
 * @property {[number, number, number]} goal
 * @property {number} customersTotal
 * @property {number} customersDone  served + lost
 * @property {number} served
 * @property {number} lost
 * @property {number} heat           0..1 镬气 meter
 * @property {number} fever          seconds of 镬气全开 left (0 = off)
 * @property {number} combo          consecutive perfect serves
 * @property {(Customer|null)[]} customers   length = stage.counterSlots
 * @property {Slot[]} slots
 * @property {string|null} touched   id of the slot an ingredient went into last
 * @property {(Held|null)[]} holds   length = loadout.holds
 * @property {{noPatience: boolean, noBurn: boolean, noSpawn: boolean}} flags  writable (tutorial)
 *
 * Sim methods
 *   update(dt)                     advance by dt seconds (callers clamp dt to <= 0.1)
 *   tapIngredient(id)  -> { ok: true, slotId } | { ok: false, reason: 'no-slot'|'not-used'|'ended' }
 *   tapSlot(slotId)    -> { ok: true, action: 'cook' } | { ok: true, action: 'serve', uid } |
 *                         { ok: true, action: 'hold', hold } | { ok: true, action: 'trash' } |
 *                         { ok: false, reason: 'empty'|'incomplete'|'cooking'|'no-taker'|'cleaning'|'ended', missing?: string[] }
 *                         building+complete -> cook (heat) or serve/hold (cold); done -> serve/hold; burnt -> trash.
 *                         'incomplete' carries `missing`: ingredients still needed for the nearest dish.
 *   tapHold(i)         -> { ok: true, action: 'serve', uid } | { ok: false, reason: 'empty'|'no-taker' }
 *   dump(slotId)       -> { ok: true, action: 'trash' } | { ok: false, reason }   throw away whatever is in the slot
 *   dumpHold(i)        -> { ok: true } | { ok: false, reason }
 *   hint()             -> { kind: 'ingredient'|'slot'|'hold', id } | null   best next action for the most urgent order
 *   blocked()          -> slotId | null   a station that holds something no open order can use while an order of
 *                      its kind cannot be started: it has to be emptied (dump). null while hint() has an answer
 *   drainEvents()      -> SimEvent[]   everything that happened since the last call, in order
 *   result()           -> { money, stars: 0..3, served, lost, perfects, burnt, bestCombo, dishes: { recipe: count }, time }
 *
 * @typedef {Object} SimEvent        `type` plus fields:
 *   'customerArrive'  { customer }                 (a snapshot of the Customer)
 *   'itemServed'      { uid, pos, index, dish, perfect, from: slotId | 'hold:<i>' }
 *   'customerPaid'    { uid, pos, amount, tip }    all items served; customer starts leaving happy
 *   'customerLost'    { uid, pos }                 patience ran out; customer starts leaving angry
 *   'customerGone'    { uid, pos }                 position is free again
 *   'add'             { slotId, ingredient, index }   ingredient actually entered the slot
 *   'reject'          { kind: 'ingredient'|'slot'|'hold', id, reason }
 *   'cookStart'       { slotId, dish }
 *   'cookDone'        { slotId, dish, twice }    twice: there are two portions in it
 *   'twice'           { slotId, dish, uid | amount }  the second portion went to customer uid, or was packed for `amount`
 *   'burn'            { slotId }
 *   'trash'           { slotId } | { hold }
 *   'toHold'          { slotId, hold, dish }
 *   'heat'            { value, delta }
 *   'feverStart' {} / 'feverEnd' {}
 *   'end'             { result }
 */

/* ----------------------------------------------------------------- save.js */
/**
 * @typedef {Object} Save
 * @property {number} v              schema version (1)
 * @property {number} coins
 * @property {Object<string, number>} stars    levelId -> 0..3 (best)
 * @property {Object<string, number>} best     levelId -> best money
 * @property {Object<string, Object<string, number>>} upgrades   stageId -> upgradeId -> levels bought
 * @property {{sfx: boolean, music: boolean, hints: boolean}} settings
 * @property {Object<string, boolean>} seen    one-time tips / tutorials already shown
 *
 * createStore(storage?) -> { load(): Save, save(Save): void, persistent: boolean }
 *                           storage = { getItem, setItem, removeItem } (defaults to localStorage wrapped
 *                           in try/catch; falls back to memory). Never throws. persistent = false when
 *                           nothing can be written: progress then lasts until the page closes.
 * computeLoadout(save, stageId, data) -> Loadout
 * applyResult(save, levelId, result) -> { coins: number (earned now), stars, newBest: boolean, firstClear: boolean }
 *                           coins earned = result.money rounded; replaying still pays.
 * upgradeState(save, stageId, upgradeId, data) -> { level, max, nextCost: number|null, affordable: boolean }
 * buyUpgrade(save, stageId, upgradeId, data) -> { ok: boolean, reason?: 'max'|'coins' }
 * isUnlocked(save, levelId, data) -> boolean   first level always; others need >= 1 star on the previous one
 * nextLevelId(levelId, data) -> string|null
 */

/* ------------------------------------------------------------- tutorial.js */
/**
 * @typedef {Object} TutorialStep
 * @property {string} id
 * @property {string} text
 * @property {string|null} target    anchor key to point at (see Anchors) or null
 * @property {'tap'|{type: string, [field: string]: any}} until   'tap' = tap anywhere; object = first sim event whose fields all match
 * @property {{kind: string, id: string}|null} [allow]   the only game action allowed during the step
 *                                    (omitted with until 'tap' = no game action; null = none)
 * @property {{type: string}} [waitFor]   step only appears after this sim event
 *
 * createTutorial(script, sim) -> { current: TutorialStep|null, done: boolean, open: boolean,
 *     onEvent(evt), onTap(), allows({kind, id}) -> boolean, update(dt) }
 *   open = the player cooks unguided (the script is over, or a `free` step waits with the
 *   kitchen open): only then may a long press throw a dish away.
 *   Applies script.flags to sim.state.flags at start and script.after when finished.
 *   While a step with until 'tap' is current, the level is frozen (main.js skips sim.update).
 */

/* ------------------------------------------------------- stage (3D) anchors */
/**
 * The UI positions DOM elements over the 3D scene by asking for anchors:
 *   anchor(key) -> { x, y, s, visible }   x,y in CSS px inside the UI root; s = scale hint
 *                                        (1 on a 390 px wide phone, grows with the viewport)
 * Keys
 *   'customer:<pos>'        above that customer's head (order chit goes here)
 *   'customer:<pos>:body'   chest height (floating +RM text starts here)
 *   'slot:<slotId>'         centre of that cooking slot (cooking ring is centred here)
 *   'hold:<i>'              centre of that 保温架 place
 *   'ingredient:<id>'       centre of that ingredient tray
 *   'ingredient:<id>:tag'   middle of the tray's front edge, where its name tag hangs
 *   'hud:money' / 'hud:heat'   provided by the UI itself (tutorial targets)
 */

/* -------------------------------------------------------------------- ui.js */
/**
 * createUI({ root, data, icons, audio, on, keepsProgress? }) -> UI
 *   keepsProgress  false when the save lasts only until the page closes (createStore().persistent):
 *          the title and the settings then say so
 *   root   an empty full-screen element above the canvas (pointer-events: none; the UI enables
 *          pointer events on its own interactive elements only, so taps reach the 3D scene)
 *   icons  { dish(key) -> url|null, ingredient(id) -> url|null }   rendered from the 3D models
 *   audio  { play(name) } or null
 *   on     callbacks: play(levelId), retry(), next(), toMap(), toTitle(),
 *          buy(stageId, upgradeId), pause(), resume(), setting(key, value), tutorialTap()
 *
 * UI methods
 *   setSave(save)                         menus read coins / stars / upgrades from it
 *   show(screen, params?)                 'title' | 'map' | 'intro' {level} | 'hud' {level, stage} | 'pause' |
 *                                         'result' {level, result, reward} | 'shop' {stageId} | 'recipes' {stageId}
 *   hud.frame(state, anchor, extra?)      every frame during a level. extra: { dump: slotId|null, press: {key, k}|null }:
 *                                         dump = the station that is in the way (sim.blocked()), shown as 长按倒掉;
 *                                         press = a long press under way on anchor `key` ('slot:<id>' | 'hold:<i>'), k = 0..1
 *   hud.event(evt, anchor)                every sim event (floating text, banners, shakes)
 *   tutorial.show(step, anchor) / tutorial.hide()   call show every frame while a step is current
 *   tutorial.nudge()                      the player tapped something the current step does not allow: shake the bubble
 *   toast(text)
 */

/* ----------------------------------------------------------------- audio.js */
/**
 * createAudio() -> { unlock(), play(name, opts?), setLoop(name, key, on), music(on, theme?), setEnabled({sfx, music}) }
 *   play names: tap add reject toss serve coin perfect burn trash arrive happy angry fever feverEnd
 *               star xp levelup win lose click buy error pour plop clink lid
 *   loops: 'sizzle' 'boil' 'coals' 'steam' (one per cooking slot, key = slotId), 'fever'
 *   music themes: 'home' (the menus) and one per stage id ('hawker' | 'kopitiam' | 'daichow' | 'restaurant'); the last
 *               one asked for is remembered, and each goes on from where it was left
 *   Names the engine does not know are ignored.
 *   The files are fetched when they are first needed. unlock() must be called from a user gesture.
 */
export {};
