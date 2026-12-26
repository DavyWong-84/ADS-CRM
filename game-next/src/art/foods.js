// One door to every food model, whichever venue it belongs to. The stage and the icon
// renderer ask here by id; each venue's art modules are listed once below.
import * as Hawker from './food.js';
import * as KopiRaw from './kopiraw.js';
import * as KopiDish from './kopidish.js';
import * as DaiRaw from './dairaw.js';
import * as DaiDish from './daidish.js';
import * as RestoRaw from './restoraw.js';
import * as RestoDish from './restodish.js';

// modules that draw raw ingredients: pile(id, { w, d }), bits(id, seed), INGREDIENT_IDS.
// An ingredient shared by several venues is drawn by the first module that knows it.
const RAW = [Hawker, KopiRaw, DaiRaw, RestoRaw];
// modules that draw finished dishes: dish(id, flags, seed), DISH_IDS
const PLATED = [Hawker, KopiDish, DaiDish, RestoDish];
// what is cooking in each kind of station, per venue (two venues have woks with different
// food in them): fn(ingredients, { cooked, burnt, seed })
const COOKING = {
  hawker: { wok: Hawker.wokFood },
  kopitiam: KopiDish.STATION_FOOD,
  daichow: DaiDish.STATION_FOOD,
  restaurant: RestoDish.STATION_FOOD,
};

function owner(modules, list, id, what) {
  const found = modules.find((m) => m[list].includes(id));
  if (!found) throw new Error(`foods: unknown ${what} "${id}"`);
  return found;
}

// Heap of a raw ingredient filling a tray's inner area. Origin on the tray floor.
export const pile = (id, opts) => owner(RAW, 'INGREDIENT_IDS', id, 'ingredient').pile(id, opts);

// The handful that flies from a tray into a station.
export const bits = (id, seed) => owner(RAW, 'INGREDIENT_IDS', id, 'ingredient').bits(id, seed);

// A finished dish or drink as it is handed over. flags = { modId: true }.
export const dish = (id, flags, seed) => owner(PLATED, 'DISH_IDS', id, 'dish').dish(id, flags, seed);

// What a station of this type shows, in this venue, for the ingredients put in so far.
export function stationFood(venue, type, ingredients, opts) {
  const make = COOKING[venue] && COOKING[venue][type];
  if (!make) throw new Error(`foods: no "${type}" station in venue "${venue}"`);
  return make(ingredients, opts);
}
