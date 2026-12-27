// What the UI needs to know about dishes, derived from the data tables: the ingredient
// list of a dish variant (the same rule as "Adding" in game/types.js), which order each
// cooking slot is being filled for, and what a slot still needs.
import { h, iconNode } from './dom.js';
import { isLongName } from '../lang/lang.js';

/**
 * Ingredients of a dish variant in the order to show them: the recipe's base steps minus
 * `skip` mods, then the `add` mods' ingredients, flagged as extras.
 * @returns {{id: string, extra: boolean}[]}
 */
export function variantIngredients(data, dish) {
  const recipe = data.RECIPES[dish.recipe];
  const mods = dish.mods.map((m) => recipe.mods[m]).filter(Boolean);
  const skipped = new Set(mods.filter((m) => m.skip).map((m) => m.skip));
  const base = recipe.steps.filter((id) => !skipped.has(id)).map((id) => ({ id, extra: false }));
  const extras = mods.filter((m) => m.add).map((m) => ({ id: m.add, extra: true }));
  return base.concat(extras);
}

export function modLabels(data, dish) {
  const recipe = data.RECIPES[dish.recipe];
  return dish.mods.map((m) => recipe.mods[m]?.label).filter(Boolean);
}

export function ingredientName(data, id) {
  return data.INGREDIENTS[id]?.name ?? id;
}

export function ingredientIcon(data, icons, id, extraClass) {
  return iconNode(icons.ingredient(id), id, ingredientName(data, id), extraClass);
}

/** The ingredient's name on its own colour: the same tag on the tray, the chit and the card. */
export function nameTag(data, id) {
  const name = ingredientName(data, id), color = data.INGREDIENTS[id]?.tag;
  const el = h('span', { class: 'tk-tag' + (isLongName(name) ? ' is-long' : '') }, name);
  if (color) {
    el.style.setProperty('--tk-tag', color);
    // dark letters on a light tag
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    if (r * 0.299 + g * 0.587 + b * 0.114 > 160) el.classList.add('is-light');
  }
  return el;
}

/** Dish picture: the exact variant if the art exists, else the plain recipe, else a disc. */
export function dishIcon(data, icons, dish, extraClass) {
  const url = icons.dish(dish.key) ?? icons.dish(dish.recipe);
  return iconNode(url, dish.recipe, data.RECIPES[dish.recipe].name, extraClass);
}

/** A plain (no mods) Dish for a recipe id, for menus that show recipes rather than orders. */
export function plainDish(recipeId) {
  return { recipe: recipeId, mods: [], key: recipeId };
}

/**
 * The recipes of a level that an ingredient goes into: as a step, or as the extra of a
 * request the level has switched on.
 * @returns {object[]} RecipeDefs
 */
export function recipesTaking(data, level, id) {
  return level.recipes.filter((recipeId) => {
    const recipe = data.RECIPES[recipeId];
    return recipe.steps.includes(id)
      || Object.keys(recipe.mods).some((mod) => recipe.mods[mod].add === id && level.mods.includes(`${recipeId}.${mod}`));
  }).map((recipeId) => data.RECIPES[recipeId]);
}

/**
 * What a slot holding `contents` still needs to become a dish, or null when it cannot
 * become that dish any more. The "Adding" rule of game/types.js: base ingredients go in in
 * the recipe's order, extras anywhere after the first of them.
 * @param {string[]} contents     ingredient ids in the order they went in
 * @param {{id: string, extra: boolean}[]} ingredients  variantIngredients() of the dish
 * @param {boolean} [anyOrder]   阿嬷 is at the stove: any order will do
 * @returns {string[]|null}  ids still to go in, base steps before extras ([] = complete)
 */
export function stillNeeded(contents, ingredients, anyOrder = false) {
  if (anyOrder) {
    const left = ingredients.map((ing) => ing.id);
    for (const id of contents) { const at = left.indexOf(id); if (at < 0) return null; left.splice(at, 1); }
    return left;
  }
  const base = ingredients.filter((ing) => !ing.extra).map((ing) => ing.id);
  const extras = ingredients.filter((ing) => ing.extra).map((ing) => ing.id);
  let baseIn = 0;
  for (const id of contents) {
    if (base[baseIn] === id) { baseIn++; continue; }
    const at = baseIn > 0 ? extras.indexOf(id) : -1;
    if (at < 0) return null;
    extras.splice(at, 1);
  }
  return base.slice(baseIn).concat(extras);
}

/**
 * Matches what is wanted with what is on its way, the way the sim does when it routes
 * ingredients and gives hints (game/sim.js planKitchen): orders are taken most urgent
 * first; each claims a kept dish, else a committed one, else the open slot that is furthest
 * along and can still become that dish. Each slot or 保温架 place backs one order only.
 * @returns {{have: Map<string, string[]>, targets: Map<string, {key: string, missing: string[]}>,
 *            toMake: object[], uncovered: object[], now: Set<string>, wanted: Set<string>, servable: Set<string>, freeHold: boolean}}
 *   have       '<customer uid>:<item index>' -> ingredient ids already in for that order item
 *   keys       order item of toMake -> its '<customer uid>:<item index>'
 *   targets    slot id -> the order an open slot is being filled for, and what it still needs
 *   toMake     order items no finished or committed dish exists for yet, most urgent first
 *   uncovered  those of them that no slot is being filled for either
 *   wanted     keys of the dishes somebody at the counter, or walking up to it, still waits for
 *   servable   keys of those a customer can take right now (walking up does not count)
 *   serves     slot id -> the place at the counter it is cooking for
 *   freeHold   a 保温架 place is empty
 *   focus      the one order the screen speaks of, { key: '<customer uid>:<item index>', item, missing }, or null: the one
 *              the station touched last is being filled for, else the most urgent one that can be worked on
 */
export function kitchenPlan(data, state) {
  const present = state.customers.filter((c) => c && c.state !== 'leaving');
  present.sort((a, b) => a.patience - b.patience || a.uid - b.uid);
  const usedHolds = new Set(), usedSlots = new Set();
  const plan = {
    have: new Map(), keys: new Map(), targets: new Map(), toMake: [], uncovered: [],
    serves: new Map(), wanted: new Set(), servable: new Set(), freeHold: state.holds.includes(null), focus: null,
  };
  let urgent = null;

  const free = state.slots.filter((slot) => slot.state === 'empty').map((slot) => slot.station);

  for (const customer of present) {
    for (const [index, item] of customer.items.entries()) {
      if (item.served) continue;
      plan.wanted.add(item.key);
      if (customer.state === 'waiting') plan.servable.add(item.key);
      const key = `${customer.uid}:${index}`;
      const ingredients = variantIngredients(data, item);
      const everything = () => ingredients.map((ing) => ing.id);

      const hold = state.holds.findIndex((held, i) => held && held.key === item.key && !usedHolds.has(i));
      if (hold >= 0) {
        usedHolds.add(hold);
        plan.have.set(key, everything());
        continue;
      }
      const committed = state.slots.find((slot) => slot.dish && slot.dish.key === item.key && !usedSlots.has(slot.id));
      if (committed) {
        usedSlots.add(committed.id);
        plan.serves.set(committed.id, customer.pos);
        plan.have.set(key, everything());
        continue;
      }

      plan.toMake.push(item);
      plan.keys.set(item, key);
      let best = null;
      for (const slot of state.slots) {
        if (slot.state !== 'building' || slot.dish || usedSlots.has(slot.id)) continue;
        const queued = slot.contents.concat(slot.pending);   // what it holds once queued taps have landed
        const missing = stillNeeded(queued, ingredients, state.anyOrder);
        if (missing && (!best || queued.length > best.length)) best = { slot, missing, length: queued.length };
      }
      if (!best) {
        plan.uncovered.push(item);
        const at = free.indexOf(data.RECIPES[item.recipe].station);
        if (at >= 0) { free.splice(at, 1); urgent ??= { key, item, missing: everything() }; }
        continue;
      }
      usedSlots.add(best.slot.id);
      plan.serves.set(best.slot.id, customer.pos);
      plan.have.set(key, best.slot.contents.concat(best.slot.pending));
      plan.targets.set(best.slot.id, { key: item.key, missing: best.missing });
      const here = { key, item, missing: best.missing };
      if (best.slot.id === state.touched) plan.focus = here;
      else if (best.missing.length) urgent ??= here;
    }
  }
  plan.focus ??= urgent;
  return plan;
}

/**
 * For a slot whose contents already make a complete dish (slot.match): the extras it
 * should still get before it is committed. That is the case when nobody waits for the
 * dish as it is, while the order the slot is being filled for is the same thing with more
 * in it ("加蛋"). Empty when the dish can go as it is.
 * @returns {string[]} ingredient ids
 */
export function extrasWanted(plan, slot) {
  const target = plan.targets.get(slot.id);
  if (!target || !slot.match || target.key === slot.match.key) return [];
  if (plan.toMake.some((item) => item.key === slot.match.key)) return [];
  return target.missing;
}

/**
 * What a half-built slot still needs for the order it is closest to finishing. Used when
 * a reject event does not carry the sim's own `missing` list.
 * @returns {string[]} ingredient ids (empty if the contents fit no waiting order)
 */
export function missingForSlot(data, state, slot) {
  let best = null;
  for (const customer of state.customers) {
    if (!customer || customer.state === 'leaving') continue;
    for (const item of customer.items) {
      if (item.served) continue;
      const left = stillNeeded(slot.contents, variantIngredients(data, item), state.anyOrder);
      if (left && (!best || left.length < best.length)) best = left;
    }
  }
  return best ?? [];
}
