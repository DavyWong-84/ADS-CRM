// The dishes and ingredients that have been painted (assets/food): the same picture everywhere, big on the order card,
// small in a row. Whatever is not in the list is still drawn from its 3D model (icons.js).
const PAINTED = new Set([
  'ckt', 'hokkien', 'ohchien', 'carrotcake', 'prawn', 'kwayteow', 'sprout', 'yellowmee', 'darksoy', 'egg', 'oyster', 'chive', 'radishcake', 'sambal',
  'toast', 'eggs', 'wantan', 'currymee', 'kopi', 'teh', 'cham', 'bread', 'kaya', 'butter', 'milk', 'noodle', 'wonton', 'charsiu', 'curry', 'taupok',
  'friedrice', 'kangkung', 'gulurou', 'sambalprawn', 'bkt', 'steamfish', 'rice', 'pork', 'pineapple', 'sweetsour', 'ribs', 'herbs', 'fish', 'ginger',
  'butterprawn', 'kamheongcrab', 'roastduck', 'bbqpork', 'roastcombo', 'peachbuns', 'yeesang', 'curryleaf', 'crab', 'kamheong', 'duck', 'porkstrip', 'glaze', 'buns', 'veg', 'salmon', 'crackers',
]);

/** The requests that change how a dish looks: each has a picture of its own (toast_butter). */
const VARIANTS = { carrotcake: 'black', toast: 'butter', currymee: 'charsiu', kopi: 'o', friedrice: 'prawn', butterprawn: 'noleaf', yeesang: 'nosalmon' };

/** kopi and teh, kangkung: the same word is a dish and an ingredient; the ingredient's picture is in_<id>. */
const BOTH = new Set(['kopi', 'teh', 'kangkung']);

/** The name of a dish's picture with its requests. */
export const lookOf = (recipe, mods) => (VARIANTS[recipe] && mods?.includes(VARIANTS[recipe]) ? `${recipe}_${VARIANTS[recipe]}` : recipe);
/** The name of an ingredient's picture. */
export const trayOf = (id) => (BOTH.has(id) ? `in_${id}` : id);

const urlOf = (name) => new URL(`../../assets/food/${name}.webp`, import.meta.url).href;

/** The painted picture of a dish (with its requests), or null. */
export const dishPicture = (recipe, mods = []) => (PAINTED.has(recipe) ? urlOf(lookOf(recipe, mods)) : null);
/** The painted picture of an ingredient, or null. */
export const ingredientPicture = (id) => (PAINTED.has(id) ? urlOf(trayOf(id)) : null);
