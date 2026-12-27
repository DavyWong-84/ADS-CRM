// The pictures of the shops (assets/shops, drawn by day on their own piece of ground):
//   site  scaffolding: the player is working on this venue     open, grand, rich, royal  the looks of 装修 (game/fitout.js SHOP_LOOKS)
import { h } from './dom.js';

const LOOKS = { hawker: ['open', 'grand', 'rich', 'royal'], kopitiam: ['open', 'grand'], daichow: ['open', 'grand'], restaurant: ['open', 'grand'] };      // the looks there is a picture of
export const TOWN = { shops: Object.fromEntries(Object.entries(LOOKS).map(([id, looks]) => [id, { site: `assets/shops/${id}-site.webp`, ...Object.fromEntries(looks.map((look) => [look, `assets/shops/${id}-${look}.webp`])) }])) };
/** The building in one of its looks; the best there is a picture of where that one is still to be drawn. */
export const buildingPicture = (stageId, look) => TOWN.shops[stageId][look] ?? TOWN.shops[stageId][LOOKS[stageId].at(-1)];
/** shop: as business.shopState gives it, or null while it does not trade; `lively`: it is the one that is cooked in. */
export const shopPicture = (stageId, shop, lively = false) => (shop ? buildingPicture(stageId, shop.look) : TOWN.shops[stageId][lively ? 'open' : 'site']);
