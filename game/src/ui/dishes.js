// What the UI needs to know about dishes, derived from the data tables: the ingredient
// list of a dish variant (the same rule as "Adding" in game/types.js), which order items
// are already being cooked, and what a half-built slot still needs.
import { iconNode } from './dom.js';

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

/** Dish picture: the exact variant if the art exists, else the plain recipe, else a disc. */
export function dishIcon(data, icons, dish, extraClass) {
  const url = icons.dish(dish.key) ?? icons.dish(dish.recipe);
  return iconNode(url, dish.recipe, data.RECIPES[dish.recipe].name, extraClass);
}

/** A plain (no mods) Dish for a recipe id, for menus that show recipes rather than orders. */
export function plainDish(recipeId) {
  return { recipe: recipeId, mods: [], key: recipeId };
}

// True when everything in `contents` belongs to the dish (counting duplicates).
function fitsDish(contents, ingredients) {
  const left = ingredients.map((i) => i.id);
  for (const id of contents) {
    const at = left.indexOf(id);
    if (at < 0) return false;
    left.splice(at, 1);
  }
  return true;
}

/**
 * For the recipe hints on the order chits: which ingredients of each unserved order item
 * are already in a slot (or the whole dish is cooking / done / on the 保温架).
 * Each slot or hold backs one item only, the most urgent customer first, mirroring how
 * the sim hands dishes out.
 * @returns {Map<string, string[]>}  '<customer uid>:<item index>' -> ingredient ids already in
 */
export function progressByItem(data, state) {
  const waiting = state.customers
    .filter((c) => c && c.state !== 'leaving')
    .sort((a, b) => a.patience - b.patience);
  const usedSlots = new Set();
  const usedHolds = new Set();
  const progress = new Map();

  for (const customer of waiting) {
    for (const [index, item] of customer.items.entries()) {
      if (item.served) continue;
      const key = `${customer.uid}:${index}`;
      const ingredients = variantIngredients(data, item);

      const holdAt = state.holds.findIndex((held, i) => held && held.key === item.key && !usedHolds.has(i));
      if (holdAt >= 0) {
        usedHolds.add(holdAt);
        progress.set(key, ingredients.map((i) => i.id));
        continue;
      }

      let best = null;
      for (const slot of state.slots) {
        if (usedSlots.has(slot.id)) continue;
        const committed = (slot.state === 'cooking' || slot.state === 'done') && slot.dish?.key === item.key;
        const building = slot.state === 'building' && slot.contents.length > 0 && fitsDish(slot.contents, ingredients);
        if (!committed && !building) continue;
        const have = committed ? ingredients.map((i) => i.id) : slot.contents;
        if (!best || have.length > best.have.length) best = { slot, have };
      }
      if (best) {
        usedSlots.add(best.slot.id);
        progress.set(key, best.have);
      }
    }
  }
  return progress;
}

/**
 * What a half-built slot still needs for the order it is closest to finishing. Used when
 * a reject event does not carry the sim's own `missing` list.
 * @returns {string[]} ingredient ids (empty if no waiting order fits the contents)
 */
export function missingForSlot(data, state, slot) {
  let best = null;
  for (const customer of state.customers) {
    if (!customer || customer.state === 'leaving') continue;
    for (const item of customer.items) {
      if (item.served) continue;
      const ingredients = variantIngredients(data, item);
      if (!fitsDish(slot.contents, ingredients)) continue;
      const left = ingredients.map((i) => i.id);
      for (const id of slot.contents) left.splice(left.indexOf(id), 1);
      if (!best || left.length < best.length) best = left;
    }
  }
  return best ?? [];
}
