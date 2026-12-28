// The pictures of the shops (assets/shops, drawn by day on their own piece of ground):
//   site  scaffolding: the player is working on this venue     open, grand, rich, royal  the looks of 装修 (game/fitout.js SHOP_LOOKS)
import { h } from './dom.js';

const LOOKS = ['open', 'grand', 'rich', 'royal'];
export const TOWN = { shops: Object.fromEntries(['hawker', 'kopitiam', 'daichow', 'restaurant'].map((id) => [id, Object.fromEntries(['site', ...LOOKS].map((look) => [look, `assets/shops/${id}-${look}.webp`]))])) };
/** The building in one of its looks. */
export const buildingPicture = (stageId, look) => TOWN.shops[stageId][look];
/** shop: as business.shopState gives it, or null while it does not trade; `lively`: it is the one that is cooked in. */
export const shopPicture = (stageId, shop, lively = false) => (shop ? buildingPicture(stageId, shop.look) : TOWN.shops[stageId][lively ? 'open' : 'site']);
