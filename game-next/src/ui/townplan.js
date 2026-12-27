// The pictures of the shops on the home page (assets/shops, drawn by day on their own piece of ground):
//   site  scaffolding: the player is working on this venue     open  it trades     grand  the same from building level 11
const at = (id) => ({ site: `assets/shops/${id}-site.webp`, open: `assets/shops/${id}-open.webp`, grand: `assets/shops/${id}-grand.webp` });
export const TOWN = { shops: { hawker: at('hawker'), kopitiam: at('kopitiam'), daichow: at('daichow'), restaurant: at('restaurant') } };
const GRAND_FROM = 11;                 // building level from which the larger picture stands there
/** shop: as business.shopState gives it, or null while it does not trade; `lively`: it is the one that is cooked in. */
export const shopPicture = (stageId, shop, lively = false) => TOWN.shops[stageId][shop ? (shop.level >= GRAND_FROM ? 'grand' : 'open') : lively ? 'open' : 'site'];
export { GRAND_FROM };
